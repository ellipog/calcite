---
title: Mundos y bloques
description: Cómo encontrar mundos, leer y fijar bloques y entidades de bloque, secciones de chunk enteras, sonidos y partículas.
---

# Mundos y bloques

Un plugin identifica a un mundo con un handle `World`, uno por cada dimensión cargada. Las llamadas de bloques reciben un mundo y una `BlockPos` de la región que llama, y los bloques son IDs en tiempo de ejecución de estados de bloque, como en [Generación de mundos](worldgen.md).

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell}

@plugin(id: "where", name: "Where", version: "0.1.0")
pub struct Where {
    join: Join
}

// Players who log in inside the Nether are told so.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let here = try ctx.player_location(player)
    let nether = try ctx.world_by_name(String("minecraft:the_nether"))
    if here.world == nether.raw {
        let name = try ctx.world_name(nether)
        try tell(ctx, player, Text.plain("You are in {name}"))
    }
}
```

El host busca mundos, lee bloques y mapas de altura en las llamadas de región, y fija bloques en las llamadas de región que no son de un proveedor de [IA de mobs](providers.md#mob-ai), de [combate](providers.md#combat) o de [reglas de bloques](providers.md#block-rules). Una [comprobación de permisos](providers.md#permission-checks) no hace ninguna de las dos cosas, y ahí esas llamadas devuelven `wrong_phase`.

## Mundos {#worlds}

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `world_by_name(name)` | El mundo cargado de un ID de dimensión, como `minecraft:the_nether`. | `not_found`. `wrong_phase` donde el host no tiene lista de mundos. |
| `world_name(world)` | El ID de dimensión del mundo. También funciona en llamadas de worldgen. | `stale_handle` para un mundo que no está cargado. |
| `world_top_y(world, x, z, heightmap)` | La Y por encima del bloque más alto de una columna según uno de los mapas de altura de vanilla, `HEIGHTMAP_WORLD_SURFACE` y los demás, a partir de los mismos bloques que lee `block_get`. | `bad_argument` para `HEIGHTMAP_WORLD_SURFACE_WG` y `HEIGHTMAP_OCEAN_FLOOR_WG`, que solo guarda un chunk mientras se genera. `out_of_region` para otro mundo o una columna fuera de la región que llama. `not_found` donde el chunk de la columna no está cargado del todo. `stale_handle` para un mundo que no está cargado. `wrong_phase` en la llamada de un proveedor de permisos. |
| `world_play_sound(world, sound, at, volume, pitch)` | Reproduce un evento de sonido para los jugadores que están al alcance. El volumen y el tono normales son 1. | |
| `world_particles(world, particle, at, spread, count, speed)` | Muestra partículas a los jugadores que están al alcance, como hace `/particle`. | |
| `world_create(name, settings)` | Crea o carga un mundo en el espacio de nombres del plugin, listo a partir del siguiente tick. `settings` es un compuesto NBT: `dimension_type`, `generator`, `storage` y `seed`. Solo en la instancia global. Requiere la característica y la capacidad `dynamic_worlds`. Consulta el identificador devuelto con `world_name`: `pending`, el nombre del mundo listo o `io_error`. | `conflict` si el nombre ya está cargado o pendiente. |
| `world_open_state(world)` | Devuelve `pending`, `ready` o `failed`. El mundo se publica en el primer límite de tick tras una apertura correcta; antes no se encuentra por nombre. El identificador puede seguir pendiente después del siguiente tick mientras se prepara la apertura. | `stale_handle` |
| `world_unload(world, save)` | Descarga un mundo que creó el plugin. Se rechaza si hay algún jugador dentro, sin moverlo. Teletransporta a los jugadores fuera y vuelve a intentarlo. Solo informa de éxito cuando las escrituras se han guardado de forma duradera. Requiere `dynamic_worlds`. Pasa `true` en `save` y repite la llamada para consultar el resultado tras `pending`. | `conflict` si está ocupado o tiene trabajo pendiente. |

Un plugin que no es de confianza solo recibe la capacidad `dynamic_worlds` si el operador se la concede en `plugins/capabilities.toml`. Uno de confianza la recibe al pedirla. El registro de entradas guarda los resultados de apertura y descarga. La reproducción usa esos resultados sin abrir el almacenamiento ni guardar cambios. Con `rescue-journal=true` (el valor predeterminado), el servidor registra los mundos dinámicos de Anvil en el diario de rescate y recupera su almacenamiento antes de que los plugins puedan volver a abrirlos.

`storage_claim(target, format)` registra al cargar una oferta de almacenamiento con nombre y una versión de formato distinta de cero. `anvil` y `memory` son nombres reservados. La selección negociada de proveedores sigue desactivada; registrar una oferta no abre el almacenamiento.

En un callback de un proveedor fijado, `storage_file_read`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove` y `storage_file_sync` usan el identificador opaco de la solicitud de apertura. Solo funcionan en el worker de almacenamiento con el identificador activo de la instancia. Los nombres son relativos al directorio del almacén y siguen las reglas del entorno aislado de archivos del plugin.

Para clonar una plantilla, configura `world-templates` en `calcite.properties` con un directorio absoluto o relativo al universo del servidor. Coloca un mundo Anvil sin abrir en una subcarpeta y pasa su nombre como cadena NBT opcional `source` a `world_create`. Usa letras ASCII minúsculas, dígitos, `_` y `-`. Calcite copia `region`, `entities`, `poi` y `data` fuera del tick y publica el mundo en una barrera. Si el destino ya existe, lo abre sin sobrescribirlo. No copia `level.dat` ni los archivos de jugadores; la configuración de creación determina la dimensión y el generador.

`world_snapshot(world)` guarda y descarga un mundo vacío y reemplaza su única instantánea. `world_rollback(world)` descarga el mundo y restaura la instantánea. `world_delete(world)` descarga y elimina la instancia y la instantánea, no la plantilla. Estas operaciones requieren un mundo Anvil dinámico y `rescue-journal=false`. Solo se pueden realizar en mundos que el servidor haya creado desde cero o clonado a partir de una plantilla. Repite la llamada tras `pending`. Una carpeta preexistente sin la marca de propiedad del servidor devuelve `conflict`. También se devuelve `conflict` si el mundo está ocupado o tiene trabajo pendiente; no se mueve a nadie. Una vez cerrado, vuelve a abrirlo por nombre con `world_create` para obtener un identificador nuevo. La reproducción usa los resultados registrados sin efectuar operaciones de archivos.

## Bordes reales del mundo {#real-world-borders}

Desde un contexto global, usa `world_border(world)` para leer el centro, los diámetros actual y objetivo y los ticks restantes del borde real. Con `world_write`, usa `world_set_border_center(world, x, z)` y `world_set_border_size(world, diameter, ticks)`. Para reducirlo a 40 bloques en 30 segundos, pasa `40.0, 600`; usa cero ticks para cambiar el tamaño de inmediato. Ninguna llamada necesita `console`. Las funciones validan y encolan el cambio; se aplica en la barrera del tick tras una llamada exitosa y se descarta si la llamada falla. Solo cambia ese mundo. A diferencia del borde virtual, el real afecta al juego.

Con `world_write`, un plugin global también puede cambiar el combate entre jugadores (`world_set_pvp`), la regla de aparición de criaturas (`world_set_spawning`), la dificultad (`world_set_difficulty`), el reloj predeterminado (`world_set_time`) y el clima (`world_set_weather`) del mundo seleccionado. Los cambios también se aplican en la barrera del tick tras una llamada exitosa.

`terrain_block_get` y `terrain_top_y` pueden consultar un destino fuera de la región de la llamada. Devuelven `pending` hasta que el chunk esté completo, sin cargarlo. Con `world_write`, `terrain_request` encola un ticket temporal sin mover al jugador. Vuelve a consultar en un tick posterior.

## Bloques {#blocks}

Las escrituras reciben flags [`BlockUpdate`](../../../../../docs/plugins/api/types.md#blockupdate), como `setBlock` de vanilla. El valor habitual es `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`. Las escrituras requieren `world_write`.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `block_get(world, pos)` | El estado de bloque en una posición, del mundo tal como está mientras corre la llamada. En `sense` de `mob_ai` es tal como estaba antes de que se moviera ninguna entidad en este tick, en `act` tal como está al empezar el turno del mob, con lo que cambiaron los turnos anteriores, y en una llamada `combat` tal como está en el momento del golpe. Por encima y por debajo del mundo es `minecraft:void_air`. | `out_of_region` para otro mundo o una posición fuera de la región que llama. `not_found` donde su chunk no está cargado del todo. `stale_handle` para un mundo que no está cargado. `wrong_phase` en la llamada de un proveedor de permisos. |
| `block_set(world, pos, state, flags)` | Fija el estado de bloque en una posición, como `setBlock` de vanilla con `flags`, una vez que la llamada ha tenido éxito. Consulta [Cuándo se fijan los bloques](#when-blocks-are-set). | `bad_argument` para una posición por encima o por debajo del mundo, un estado que no existe o un flag desconocido. `out_of_region` para otro mundo o una posición fuera de la región que llama. `not_found` donde su chunk no está cargado del todo. `budget_exceeded` al pasar de 32.768 bloques en una llamada, incluidos los de sus servicios. `stale_handle` para un mundo que no está cargado. `wrong_phase` en una llamada `mob_ai`, `combat` o `block_rules` o en la llamada de un proveedor de permisos. |
| `blocks_read(world, box)` | Todos los estados de un `BlockBox`, con las dos esquinas incluidas, como `u32` en little-endian en orden Y, luego Z, luego X, de modo que X cambia más rápido. Como mucho 4.096 bloques, por ejemplo un cubo de 16 por 16 por 16. Cada bloque como lo lee `block_get`. | `bad_argument` para más de 4.096 bloques o un lado al revés. `out_of_region` para otro mundo o una caja que llega a un chunk fuera de la región que llama. `not_found`, sin leer nada, donde un chunk de la caja no está cargado del todo. `stale_handle` para un mundo que no está cargado. `wrong_phase` en la llamada de un proveedor de permisos. |
| `blocks_write(world, box, states, flags)` | Fija todos los estados de una caja, en el mismo orden, cada uno como lo fija `block_set`. Como mucho 4.096 bloques. | `bad_argument` para más de 4.096 bloques, un lado al revés o estados que no ocupan 4 bytes por bloque. Cualquier rechazo que `block_set` daría a uno de los bloques rechaza la caja entera, y no se fija nada. |
| `block_entity_nbt_read(world, pos)` | El NBT de una entidad de bloque, tal como lo muestra `/data get block`. | `out_of_region`, `not_found`. |
| `block_entity_nbt_merge(world, pos, nbt)` | Combina NBT con el de una entidad de bloque, como hace `/data merge block`, y la envía a los clientes. | `out_of_region`, `not_found`. |
| `container_set_loot_table(world, pos, table, seed)` | Establece la tabla de botín aún sin generar y la semilla de un contenedor cargado de esta región, como `/data merge block`. Requiere `world_write`. Llámala después de `block_set` para preparar un contenedor recién colocado en la misma llamada. Cero usa la fuente aleatoria normal. | `bad_argument` si el ID no es válido o el bloque no admite una tabla de botín. |

## Cuándo se fijan los bloques {#when-blocks-are-set}

Las escrituras de una llamada no se fijan mientras corre. El host comprueba cada una cuando la llamada la hace y la guarda con la llamada. Solo una llamada que tiene éxito fija sus bloques: una que devuelve un error, falla o se queda sin tiempo no fija ninguno, mientras que una llamada anterior en el mismo paso sigue fijando los suyos.

Los bloques se fijan cuando termina el paso que hizo la llamada. Un paso es un comando, un paquete y los eventos que desencadena, la respuesta a una sugerencia, la salida de un jugador, o el tick de un bloque o una entidad. La entrada de un jugador es un paso propio cuando entra al juego. Un tick ejecuta los callbacks de sus jugadores en tres pasos, en este orden: la E/S terminada, los mensajes entregados al empezar el tick, las entradas cuyos callbacks aún no se ejecutaron y `tick_start`; el tick global con sus mensajes y tareas globales; y luego los demás mensajes y tareas que vencen en ese tick. Un paso posterior ve los bloques que fijó uno anterior, pero una tarea no ve los bloques que fijó otra tarea que vence en el mismo paso. Los bloques se fijan en el orden en que las llamadas los hicieron, después de lo que el paso puso en cola antes que ellos. Lo que desencadena fijarlos viene después, ronda a ronda: actualizaciones de vecinos, callbacks de bloques y las escrituras que estos hacen. Una cadena de más de 512 rondas se detiene ahí, y el servidor registra cuántos bloques se saltó. Fijar un bloque y el callback que desencadena ocupan una ronda cada uno, así que un callback que fija un bloque que vuelve a llamarlo se repite unas 256 veces.

Los manejadores de `tick_end` forman un paso aparte después de procesar los mundos y las conexiones. Las escrituras en cola se aplican juntas al terminar el manejador global.

Así que ni la llamada ni los manejadores que vienen después en el mismo paso leen sus escrituras: `block_get` justo después de `block_set` da el estado anterior. El host no puede mostrar una escritura antes de fijarla, porque lo que deja `setBlock` puede diferir del estado pedido. La arena fijada en el aire cae, una antorcha sin nada debajo salta, y el `onPlace` de un bloque puede cambiarlo. Fijar los bloques solo después de que la llamada tenga éxito también significa que una llamada que falla a medias deja el mundo como estaba.

## Restaurar cambios {#restoring-changes}

La API 1.5 añade `world_restore(world, plan)`, que deshace un grupo de cambios relacionados, como un cofre roto, los objetos que soltó y lo que los jugadores recogieron de ellos. Solo los cambia si los bloques, los objetos y las ranuras siguen teniendo lo que el plan espera. Si no, informa de un conflicto y no cambia nada.

La llamada requiere `world_write` y `action_audit`, que el operador concede en `plugins/capabilities.toml`, y un manejador de `"world_restore_result"`, el único lugar al que llega el resultado. Hazla desde una llamada de región, como un comando o una tarea. Los manejadores de los [eventos de registro de acciones](events.md#blocks-items-and-inventories) no pueden hacerla, así que guarda sus registros con `data_write` y construye el plan a partir de ellos más tarde.

El plan es un compuesto NBT:

| Clave | Contiene |
| --- | --- |
| `key` | Un Long opcional, que se devuelve en el resultado. |
| `flags` | Flags `BlockUpdate` opcionales para los bloques, un Int. Deben incluir `BLOCK_UPDATE_SUPPRESS_DROPS` y `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`, así que un contenedor que el plan sustituye no suelta nada. El valor por defecto añade `BLOCK_UPDATE_NEIGHBORS \| BLOCK_UPDATE_CLIENTS`. |
| `blocks` | Los bloques que fijar. Cada uno tiene `pos` (tres enteros), `expect` (el estado que debe haber, tal como lo escribe el `after` de un registro de rotura), `state` (el estado que fijar, tal como lo escribe su `before`), un `expect_entity` opcional (la entidad de bloque que debe haber; si falta, ninguna) y un `entity` opcional (los datos de la nueva entidad de bloque, en lugar de los que tenía, así que un contenedor solo guarda los `Items` que da; un `minecraft:vault` conserva su `server_data` si este no trae uno). Sin `entity`, la entidad de bloque queda como la deja fijar el bloque. |
| `items` | Objetos soltados que recuperar. Cada uno tiene `uuid` (la cadena UUID de la entidad de objeto, como la dan `spills` y los registros de recogida), `expect` (la pila que debe tener, cantidad incluida) y un `take` opcional (cuántos, de 1 a la cantidad de la pila; por defecto, todos). |
| `slots` | Ranuras de jugador que fijar. Cada una tiene `player` (una cadena UUID), `slot` (una ranura de menú de 9 a 45, numerada como la numeran los registros de recogida), un `expect` opcional (la pila que debe haber; omítelo para una ranura vacía) y un `set` opcional (la pila que poner; omítelo para vaciarla). |

Un plan nombra como mucho 4.096 entradas, y ninguna dos veces. El host comprueba el plan al hacerse la llamada:

* `bad_argument` para un plan vacío o mal formado, un estado que no se puede interpretar, una pila que no lo es, un `take` fuera de rango, una ranura cuyo `set` es su `expect` o unos `flags` sin `BLOCK_UPDATE_SUPPRESS_DROPS` y `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`. También para un `entity` cuyos `Items` no son cada uno una pila con un `Slot` propio y una cantidad de 1 o más, o que se llenaría solo: uno con `LootTable` o `ejecting_loot_table`, o con un componente `container` o `container_loot`, con o sin `minecraft:`.
* `conflict` para un plan que dejaría más de algún objeto de lo que encuentra. Para cada tipo de objeto (su ID y sus componentes), lo que las etiquetas `entity` del plan tienen por encima de su `expect_entity`, más lo que sus pilas `set` tienen por encima de su `expect`, no puede pasar de lo que recuperan sus `items`. Un `entity` tiene las pilas de sus `Items`, `Book`, `RecordItem` e `item`, y las del `server_data.items_to_eject` de un `minecraft:vault`; un bloque sin él no cuenta, ni el `server_data` de un `expect_entity` si el `entity` no trae uno, porque el `minecraft:vault` lo conserva. Los bloques en sí no cuentan, ni aquello de lo que están hechos, como los `sherds` de una vasija decorada, ni los objetos dentro de otros objetos, como el contenido de una caja de shulker. Así que recupera también el objeto que suelta el propio contenedor roto, además de su contenido. La comprobación evita que deshacer copie objetos; no limita lo que `world_write` puede crear de otro modo.
* `out_of_region` para un bloque fuera de la región que llama, y `wrong_phase` y `stale_handle` donde `block_set` los daría. Los objetos pueden estar en cualquier parte del mundo, y las ranuras pueden ser de cualquier jugador conectado. Un plugin sin suscripción a `"world_restore_result"`, o una llamada que no puede hacerla, también recibe `wrong_phase`.
* `budget_exceeded` para un plan de más de 4.096 entradas o 1 MiB, o cuando ya esperan 256 restauraciones.

El plan se ejecuta al empezar el siguiente tick, como mucho 16 por tick en el orden en que se hicieron, y como mucho 256 esperan entre todos los plugins, contando los que tocan en este tick y los resultados aún no entregados. Entonces el servidor compara cada entrada con el mundo:

* Un bloque entra en conflicto si su chunk no está cargado del todo (`unloaded`), si su estado o su entidad de bloque no son los que el plan espera (`changed`), si tiene un `entity` y su `state` no tiene una entidad de bloque que lo reciba (`no_block_entity`), o si lo rechaza la caja de otro plugin (`guarded`).
* Un objeto entra en conflicto si no hay ningún objeto soltado con su UUID en ese mundo (`missing`), o si su pila no es `expect` (`changed`). Un objeto que se fusionó con otro, entró en una tolva o desapareció falta.
* Una ranura entra en conflicto si su jugador no está conectado (`offline`), o si la ranura no tiene `expect` (`changed`).

Si algo entra en conflicto, el servidor no cambia nada. Si no, recupera los objetos, fija las ranuras y después fija los bloques en orden, cada uno con su `entity`. Solo cuando todos están fijados, y si los `flags` tienen `BLOCK_UPDATE_NEIGHBORS`, se avisa a sus vecinos, en el mismo orden, para que la desaparición de un bloque no rompa otro que el plan fija, como la base de un pistón después de su cabeza. Las actualizaciones de forma siguen ocurriendo al fijar cada bloque, así que un plan que quita un bloque y lo que se apoya en él debe enumerar primero lo que se apoya. En ambos casos cada manejador de `"world_restore_result"` del plugin recibe un `record` una vez, un tick después el manejador para el que al presupuesto del plugin no le quedaba tiempo, con:

| Clave | Contiene |
| --- | --- |
| `schema` | Int 1. |
| `key` | El `key` del plan, si tenía uno. |
| `tick`, `time` | El tick del servidor y la hora Unix en milisegundos. |
| `world` | El ID de la dimensión. Se omite si el mundo se descargó. |
| `outcome` | `"applied"` o `"conflict"`. |
| `conflicts` | Un compuesto por conflicto: `kind` (`"block"`, `"item"`, `"slot"` o `"world"`), `index` (su lugar en la lista del plan), `reason` (`"unloaded"`, `"changed"`, `"missing"`, `"offline"` o `"no_block_entity"`) y, para `changed`, `found`: el estado como texto, o la entidad de bloque, la pila o la ranura encontradas, un compuesto vacío si no hay nada. Vacío cuando se aplicó. |
| `op` | Cuando se aplicó, el número de acción local de la sesión, del mismo contador que el `op` de los registros. |
| `failed` | Cuando se aplicó, un compuesto por cada entrada que no surtió efecto, con `kind`, `index` y `reason` `"failed"`: un objeto cuya cantidad no se pudo fijar, o un bloque que no era su `state` una vez fijados todos, como una dinamita que se enciende al colocarse, o cuyo `entity` no se cargó o perdió una pila que daba, como una en una ranura que el contenedor no tiene. Falta cuando todas las entradas surtieron efecto. |
| `trimmed` | Byte 1 cuando el registro pasaría del límite de 1 MiB de los eventos, así que falta el `found` de cada conflicto. |

```calx
@on("world_restore_result")
pub fn restored(ctx: GlobalCtx, e: Event) ! AbiError {
    let Tag.Compound(record) = e.fields["record"] else fail AbiError { code: -1 }
    let Tag.String(outcome) = record["outcome"] else fail AbiError { code: -1 }
    try ctx.log(LOG_LEVEL_INFO, "restore {outcome}")
}
```

## Proteger, registrar y editar un mundo {#protect-log-and-edit}

La API 1.8 da llamadas propias a la protección de regiones, el registro de cambios y las ediciones grandes. `calcite.world_tools` las ofrece con tipos. Pide `action_audit` para leer los cambios y `world_write` para lo demás. Las llamadas directas son `world_changes_watch`, `world_changes_read`, `world_guards_set`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_copy`.

`set_guards` sustituye las cajas que este plugin protege en un mundo. El servidor las aplica por sí mismo, sin llamar al plugin, a explosiones, fuego, fluidos, pistones, criaturas, crecimiento y las demás causas de [`world_guards_set`](api/world.md#world_guards_set). Usa `deny_from_outside` para detener el agua o un pistón en el límite sin afectar a los de dentro. Si varias cajas se solapan, vale la de mayor prioridad que mencione la causa. Las cajas sobreviven a una recarga y a un fallo que desactive el plugin, así que vuelve a fijarlas solo cuando cambien. Se guardan con el mundo, así que valen desde el primer tick tras un reinicio, y las de un plugin ausente esperan a que vuelva.

Las mismas cajas impiden a los jugadores romper, construir, abrir contenedores, usar puertas, dañar animales y las demás acciones, de `ACT_BREAK` a `ACT_WARP`; `all_player_acts` reúne las habituales. `members` elige cuál de las listas dadas a `set_guards` puede hacerlas, `exempt` enumera jugadores a los que ninguna caja rechaza, `message` se muestra a quien es rechazado y `corners` recorta la caja a un polígono.

Las cajas también pueden impedir entrar (`ACT_ENTER`) y salir (`ACT_LEAVE`), soltar y recoger objetos, las perlas de ender y la fruta coral y, con `all_commanded`, lo que cambian los comandos y otros plugins. Las cajas de un plugin nunca lo detienen a él, y se permite el comando o la edición hechos para un miembro. El teletransporte de un comando, entrar al servidor y reaparecer siempre pueden meter a un jugador, y `/summon` y `/kill` no se rechazan. Con `mobs`, lo que una caja dice de la aparición se refiere solo a esos tipos de entidad. Da un `tag` a una caja y `"player_boxes_changed"` avisa a este plugin cuando un jugador entra o sale, vaya como vaya. Para decidir tú una acción concreta, cancela `"block_break"`, `"block_place"`, `"player_interact_block"`, `"player_interact_entity"` o [`"player_attack_entity"`](events.md).

`watch_changes` guarda cada cambio posterior de un bloque del mundo, y de las ranuras de contenedores y los datos de entidades de bloque salvo que `data` sea false. Cada cambio indica su causa y, si el servidor los conoce, el jugador o la entidad, el plugin y el bloque de origen. La generación del mundo no se registra. Con `items` guarda también el recorrido de cada objeto suelto: soltado, recogido, unido a otro o perdido, con su UUID en `ItemIds.of`. Uno que cruza un portal se pierde en un mundo y aparece en el otro. Con `entities` guarda los marcos, cuadros, soportes para armaduras, barcas, vagonetas y cristales del End que se colocan y se pierden, con los datos para reponerlos.

Lee las páginas con `read_changes` y guarda cada una antes de seguir desde su `next`, que permite al servidor olvidar las anteriores. Si `missed` no es 0, el plugin leyó demasiado despacio y se perdieron esos cambios.

`Edit` reúne bloques para `queue`, que los reparte entre ticks y carga los chunks necesarios. Pon cada bloque una sola vez, pues las partes de una edición grande avanzan a la par. `read_edit` da el progreso y, al final, las filas que la deshacen. `queue_rows` las aplica y respeta los bloques que hayan cambiado después. Una edición no sobrevive a la parada del servidor. Las cajas de otro plugin pueden detener bloques de una edición, que cuentan como conflictos. `set_line` y `fill` ocupan lo mismo que un bloque por cada fila hacia el este, `set_biome` pone biomas, y `add_entity` y `remove_entity` añaden y quitan entidades; todo ello vuelve al deshacer.

`copy_area` copia una caja de hasta 268.435.456 bloques, cerca o lejos, con los datos de sus entidades de bloque y, si se pide, sus biomas y entidades. Lee sus filas con `read_edit` cuando termine y pega cada página con `paste` a la distancia que quieras, o pásalas por `rows_in` para girarlas o filtrarlas antes. Las copias, ediciones y filas para deshacer de un plugin ocupan como máximo 64 MiB en un mundo. Consultar las cajas cuesta mucho menos de un microsegundo por muchas que haya, observar añade algo a cada cambio de bloque, y nada se registra en un mundo que ningún plugin observa.

```calx
import calcite.{AbiError, BlockPos, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_PVP, Edit, Guard, all_explosions, all_fire, all_fluids, all_player_acts, mask_of, read_changes, set_guards, watch_changes}

@plugin(id: "keeper")
pub struct Keeper {
    keep: Keep
    floor: Floor
    recent: Recent
}

@command("keep")
pub fn keep(ctx: RegionCtx) ! Text {
    match protect(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn protect(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    try watch_changes(ctx, world)
    try set_guards(ctx, world, [Guard {
        min: BlockPos { x: -64, y: -64, z: -64 },
        max: BlockPos { x: 63, y: 319, z: 63 },
        deny: all_player_acts() | all_explosions() | all_fire() | mask_of([ACT_PVP]),
        deny_from_outside: all_fluids(),
        message: "This is spawn",
    }])
}

@command("floor")
pub fn floor(ctx: RegionCtx) ! Text {
    match lay(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:stone"))
    var edit = Edit.new()
    edit.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 63, y: 80, z: 63 }, stone)
    _ = try edit.queue(ctx, world, rate: 2048)
}

@command("recent")
pub fn recent(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let page = try read_changes(ctx, world, most: 256)
    for change in page.changes {
        let cause = page.causes[change.cause].copy()
        try ctx.log(LOG_LEVEL_INFO, "{change.pos.x} {change.pos.y} {change.pos.z}: cause {cause.kind}")
    }
}
```

## Chunks {#chunks}

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | Los estados y biomas de una sección entera, como una `ChunkSection`. | `out_of_region`, `not_found`. |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | Reemplaza una sección entera, recalcula su iluminación y la envía a los clientes. Requiere `world_write`. | `out_of_region`, `not_found`. |
| `chunk_at(world, chunk_x, chunk_z)` | El chunk en unas coordenadas de chunk, para leer su NBT. | `out_of_region`, `not_found`. |
| `chunk_nbt_read(chunk)` | El NBT del chunk tal como lo guarda Anvil, en un búfer temporal para `scratch_read`. | `out_of_region`, `not_found`. |

`player_play_sound` y `player_particles` envían solo al jugador elegido sin comprobar la distancia en el servidor. Ambas funciones de partículas solo aceptan tipos sin opciones.

Las llamadas de datos de entidades de bloque y chunks requieren una llamada normal de región y un chunk completo en ella. Las escrituras se aplican si la llamada termina bien; las lecturas ven los datos confirmados. El identificador devuelto por `chunk_at` se puede conservar entre llamadas. El de un evento de chunk solo es válido durante su callback. Cada lectura comprueba que el chunk siga completamente cargado en la región de quien llama. Lee el NBT de Anvil sin comprimir con `scratch_read` y libéralo con `scratch_free`.

## Reflejar y girar una selección

Usa `blocks_transform` para reflejar un volumen de estados de bloque y luego girarlo. Revisa el búfer resultante antes de escribirlo en el mundo. Procesa los datos de las entidades de bloque por separado.

Referencia (en inglés): [mundo](../../../../../docs/plugins/api/world.md), [bloque](../../../../../docs/plugins/api/block.md).
