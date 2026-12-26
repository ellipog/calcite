---
title: Mundos y bloques
description: Cómo encontrar y crear mundos, cambiar sus bordes y reglas, leer y fijar bloques, secciones de chunk enteras, sonidos y partículas.
---

# Mundos y bloques

Un plugin identifica a un mundo con un handle `World`, uno por cada dimensión cargada. Las llamadas de bloques reciben un mundo y una `BlockPos` de la región que llama, y los bloques son IDs en tiempo de ejecución de estados de bloque, como en [Generación de mundos](worldgen.md). Para máquinas cuyos cambios dependen unos de otros dentro de un tick, un plugin nativo puede tener una [instancia live](live-instance.md), que cambia bloques de cualquier mundo al instante.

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

## Crear mundos {#creating-worlds}

Un plugin puede crear mundos mientras funciona el servidor, clonarlos de una plantilla, y guardarlos, restablecerlos o eliminarlos. Estas llamadas se ejecutan en la instancia global y requieren la capacidad `dynamic_worlds`, que se concede cuando el manifiesto la pide salvo que el operador la deniegue. Con `require-trusted-plugins=true` necesita un `grant`, o el plugin en `trusted-plugins` ([capacidades](capabilities-and-budgets.md#capabilities)).

Cada llamada solo pone en cola el trabajo, que se hace fuera del tick. Conserva el handle `World` y vuelve a preguntar en un tick posterior.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `world_create(name, settings)` | Crea un mundo en el espacio de nombres del plugin, o abre el que ya está guardado con ese nombre. Devuelve un handle que empieza pendiente. | `denied` para el espacio de nombres de otro plugin. `bad_argument` para un nombre de más de 255 bytes o que no puede ser una carpeta, o para unos ajustes a los que les falta una clave o que tienen una del tipo equivocado. `conflict` para un mundo que está cargado o en camino. `unsupported` para un `source` con otro `storage`. `wrong_phase` durante la carga, en una llamada de servicio o en un manejador de eventos que se ejecuta durante una [llamada live](live-instance.md). |
| `world_open_state(world)` | `WORLD_OPEN_STATE_PENDING`, `WORLD_OPEN_STATE_READY` o `WORLD_OPEN_STATE_FAILED`, según el último límite de tick. El motivo de un fallo está en el registro del servidor. Un mundo que no está listo no se encuentra por nombre. | `stale_handle` para un handle que no es de estos o un mundo que ya no existe. |
| `world_unload(world, save)` | Guarda y descarga un mundo que creó el plugin. `save` debe ser true. Falla con `pending` hasta que termina: vuelve a llamarla en ticks posteriores. | `conflict` mientras hay un jugador en el mundo o el mundo sigue cargando o guardando chunks. No se mueve a nadie, así que teletransporta a los jugadores fuera y vuelve a llamarla. `bad_argument` cuando `save` es false. `denied` para el mundo de otro plugin. `io_error` cuando no se pudo guardar. |
| `world_snapshot(world)` | Guarda y descarga el mundo, y luego conserva una copia de él en lugar de la anterior. | Como `world_unload`, y consulta más abajo. |
| `world_rollback(world)` | Descarga el mundo y restaura la instantánea. | Lo mismo. |
| `world_delete(world)` | Descarga el mundo y lo elimina junto con su instantánea. La plantilla se conserva. | Lo mismo. |
| `world_open(name, settings)` | Abre un mundo en cualquier espacio de nombres mientras la llamada espera, y lo crea si no existe. El identificador sirve de inmediato. | `conflict` para un mundo abierto o que se está abriendo. `bad_argument` como en `world_create`. `io_error` si no se pudo crear o leer. `wrong_phase` durante la carga, en una llamada de servicio y en medio de otro trabajo con los mundos, como en un evento de un bloque que cambia por sí solo. `unsupported` en un plugin nativo y mientras se graba o se reproduce la entrada. |
| `world_close(world, save)` | Cierra un mundo que abrió un plugin mientras la llamada espera. Sin `save`, se descarta lo que cambió en él desde la última vez que se guardó. Los jugadores que la misma llamada envió a otro mundo salen antes. | `conflict` mientras haya un jugador en el mundo. `denied` para el Overworld, y para el Nether o el End del servidor si el plugin no tiene `whole_world`. `io_error` si no se pudo guardar. Por lo demás, como `world_open`. |
| `world_remove(name)` | Elimina la carpeta de un mundo que no está abierto, mientras la llamada espera. | `conflict` para un mundo abierto o en camino, o con otro mundo o un enlace en su carpeta. `denied` para el Overworld, y para una carpeta que no creó el servidor si el plugin no tiene `whole_world`. `not_found` si no existe. `io_error` si falla el disco. En los demás casos, como `world_open`. |
| `world_move_out(name, path)` | Mueve la carpeta de un mundo que no está abierto a la carpeta de datos del plugin mientras la llamada espera, para un plugin que conserva el mundo antiguo cuando crea uno nuevo. | `conflict` si ya hay algo en la ruta. `not_found` si no existe ese mundo o falta la carpeta que contiene la ruta. En los demás casos, como `world_remove` y `data_folder_make`. |
| `world_clone(from, to)` | Copia un mundo con un nombre nuevo mientras la llamada espera, con sus chunks, criaturas, datos y ajustes. `world_open` abre la copia. Un mundo abierto se guarda antes. | `conflict` si el nombre nuevo está ocupado. En los demás casos, como `world_remove`. |

`settings` es un compuesto NBT:

| Clave | Contiene |
| --- | --- |
| `dimension_type` | El ID de un tipo de dimensión, como `minecraft:overworld`. |
| `generator` | El ID de unos ajustes de ruido, como `minecraft:overworld`. |
| `seed` | Un long. |
| `like` | Desde la API 1.11, en lugar de las tres anteriores. El nombre de un mundo cargado. El nuevo se genera como aquel, sin revelar la semilla al plugin. |
| `storage` | Opcional. `anvil`, el valor por defecto, o el nombre de la [reclamación de almacenamiento](../../../../../docs/plugins/STORAGE.md) de un plugin. |
| `source` | Opcional, solo con `anvil`. El nombre de una plantilla que copiar cuando el mundo aún no existe. |
| `seamless` | Opcional. El byte 1 deja que los jugadores entren y salgan sin pantalla de carga cuando ambos mundos tienen el mismo tipo de dimensión: su cliente no se entera de que es otro mundo y solo recibe otros chunks y entidades. No se guarda con el mundo, así que indícalo cada vez. Un servidor que aún no lo conoce lo ignora, y los jugadores ven la pantalla de carga. |

`world_open` es para código que necesita el mundo en la misma llamada, como un plugin convertido desde Java, y mientras tanto detiene el tick. No acepta `storage` ni `source`, un mundo ya guardado conserva sus ajustes sin importar los que se den, y conoce ocho claves más. Esos ajustes están en `data/minecraft/world_gen_settings.dat` del mundo, así que cuenta lo que un plugin cambie ahí mientras el mundo está cerrado. Con `minecraft:flat` como `generator`, el compuesto `flat` contiene lo mismo que `generator_settings` en `server.properties`, y `minecraft:debug` crea el mundo con todos los estados de bloque. `biome` es el ID del único bioma de un mundo con ajustes de ruido. `stem` es un compuesto con el `type` y el `generator` del mundo como los tiene una dimensión en un paquete de datos, en lugar de `dimension_type`, `generator` y `flat`. `structures` es un byte, 0 para un mundo sin estructuras. `temporary` es un byte, 1 para un mundo que se borra al cerrarse, o en el siguiente arranque tras un fallo del servidor, y del que `world_load` y `world_unload` no avisan. `made` y `without` son para un mundo cuyo terreno [genera el propio plugin](worldgen.md#in-the-running-plugin). `rules` es un compuesto con un byte, 1 o 0, para `pvp`, `spawn_mobs` o ambas, que un mundo nuevo tiene entonces como propias. Uno que ya existe o copiado de uno anterior conserva las que tiene. `older` es el nombre de un mundo que un plugin creó en un servidor Bukkit anterior a 26.1 y cuya carpeta está junto al mundo del servidor. Si `name` aún no tiene carpeta, el servidor copia primero esa, sin cambiarla nunca. Requiere `whole_world`. Un mundo nuevo recibe su punto de aparición donde vanilla pondría el de un mundo nuevo, a menos que el plugin genere parte del terreno, y `world_look` lo tiene como `spawn`.

Un mundo que ya está guardado solo se abre con los `dimension_type`, `generator`, `seed` y `storage` con los que se creó. Los jugadores y el terreno de un mundo creado funcionan como en cualquier otro. Tras un reinicio, el mundo desaparece de la lista hasta que el plugin lo crea otra vez, con sus chunks guardados.

`/duel` abre una copia de la plantilla `duel`, y cuando está lista el plugin le da un borde pequeño:

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN, WORLD_OPEN_STATE_FAILED, WORLD_OPEN_STATE_READY, World}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, session}
import calcite.kit.{Text, to_bytes}
import std.nbt.{Tag}

@plugin(id: "arenas", name: "Arenas", version: "0.1.0")
pub struct Arenas {
    open_arena: OpenArena
    opening: Opening
    duel: Duel
    watch: Watch
}

@permission("arenas.open", default: Access.Op, level: 2)
pub struct OpenArena {}

// The world on its way, or 0.
@session(per: Owner.Global)
pub struct Opening {
    pub world: u64 = 0
}

@command("duel", requires: "arenas.open")
pub fn duel(ctx: GlobalCtx) -> Text ! Text {
    var settings = LinkedMap<String, Tag>()
    settings.insert(String("dimension_type"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("generator"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("seed"), Tag.Long(0))
    settings.insert(String("source"), Tag.String(String("duel")))
    let world = try ctx.world_create(String("arenas:duel"), to_bytes(Tag.Compound(settings)))
    try (Opening { world: world.raw }).put(ctx)
    return Text.plain("Opening the arena.")
}

@every(ticks: 10)
pub fn watch(ctx: GlobalCtx) ! AbiError {
    let opening = try Opening.of(ctx)
    if opening.world == 0 { return }
    let world = World { raw: opening.world }
    let state = try ctx.world_open_state(world)
    if state == WORLD_OPEN_STATE_READY {
        try ctx.world_set_border_size(world, 60.0, 0)
        try ctx.log(LOG_LEVEL_INFO, String("The arena is ready."))
        try Opening.clear(ctx)
    } else if state == WORLD_OPEN_STATE_FAILED {
        try ctx.log(LOG_LEVEL_WARN, String("The arena didn't open."))
        try Opening.clear(ctx)
    }
}
```

Solicita `commands`, `dynamic_worlds`, `persistence` y `world_write`.

### Plantillas {#templates}

Para clonar una plantilla, configura `world-templates` en `calcite.properties` con un directorio absoluto o relativo al universo del servidor. Coloca un mundo Anvil sin abrir en una subcarpeta y pasa su nombre como cadena NBT opcional `source` a `world_create`. Usa letras ASCII minúsculas, dígitos, `_` y `-`. Calcite copia `region`, `entities`, `poi` y `data` fuera del tick y publica el mundo en una barrera. Si el destino ya existe, lo abre sin sobrescribirlo. No copia `level.dat` ni los archivos de jugadores; la configuración de creación determina la dimensión y el generador.

### Instantáneas, restauración y eliminación {#snapshots-rollback-and-deletion}

`world_snapshot`, `world_rollback` y `world_delete` fallan con `unsupported` para un mundo en el almacenamiento de un plugin. El mundo tiene que ser uno que haya creado el servidor, desde cero o a partir de una plantilla: una carpeta que ya estaba ahí falla con `conflict`. También falla así un mundo con jugadores o con trabajo en curso, o uno que tiene en espera otra de estas operaciones o una descarga.

Cada una falla con `pending` hasta que termina, así que vuelve a llamar a la misma en ticks posteriores. Después, el handle ya no sirve. Abre otra vez el mundo por nombre con `world_create` para obtener uno nuevo.

Con `io_error` no se pierde nada. Un mundo que no se pudo guardar sigue abierto. Uno cuyos archivos no se pudieron cambiar está como estaba, pero cerrado, así que ábrelo por nombre para seguir usándolo. El motivo está en el registro del servidor. Mientras el servidor no pueda escribir algo que guardó antes, como con el disco lleno, estas llamadas dan `io_error`, hasta que pueda. También lo dan mientras un [plugin de almacenamiento](../../../../../docs/plugins/STORAGE.md) rechace un guardado, hasta que lo acepte.

Son seguras con `rescue-journal=true`, el valor por defecto. Antes de eliminar o restaurar un mundo, el diario descarta lo que guarda de él, así que un cierre inesperado posterior no puede traerlo de vuelta ni escribir en él chunks más recientes. Si el cierre inesperado ocurre antes de que cambien los archivos del mundo, este queda como estaba al cerrarse. Si el servidor no pudo eliminar un archivo más antiguo del diario, `world_delete` y `world_rollback` fallan con `conflict` y dejan el mundo abierto. El siguiente guardado completo vuelve a intentar eliminar ese archivo.

Para ello, el servidor vuelve a escribir el diario sin ese mundo, fuera del tick. En la máquina donde se midió, tardó hasta un cuarto de segundo con un diario de 32 MiB, alrededor de un segundo con uno de 256 MiB, el tamaño a partir del cual se fusionan sus archivos por defecto, y de dos a tres segundos con uno de 500 MiB, más o menos lo máximo que ocupa. Con la CPU y el disco ocupados puede tardar varias veces más. Hasta que termina, descargar otro mundo o hacer una de estas llamadas para él hace esperar al tick. Si vas a eliminar o restaurar varios mundos, espera a que termine uno antes de empezar con el siguiente.

Los [registros guardados](data-and-config.md) del propio plugin no se eliminan ni se restauran con el mundo. Los del mundo y sus chunks se conservan bajo el nombre del mundo, así que un mundo nuevo con el mismo nombre los tiene. Elimina los que no quieras antes de eliminar el mundo, o cuando el nuevo ya esté abierto.

### Almacenamiento {#storage}

Con `rescue-journal=true`, el servidor registra los mundos dinámicos de Anvil en el diario de rescate y, tras un cierre inesperado, recupera sus archivos antes de que un plugin pueda volver a abrirlos. Un mundo en el almacenamiento de un plugin necesita el diario y no se abre sin él. El registro de entradas guarda lo que dio cada apertura, descarga y operación de archivos, y una reproducción usa esos resultados sin tocar los archivos.

Un plugin que guarda mundos por su cuenta llama a `storage_claim(target, format)` mientras se carga, con un nombre y una versión de formato mayor que 0. `anvil` y `memory` ya están ocupados. Un `world_create` cuyo `storage` es ese nombre lo usa. Mientras el servidor ejecuta una de las llamadas de almacenamiento del plugin, `storage_current_handle` da el almacén abierto, y `storage_file_read`, `storage_file_read_at`, `storage_file_write_at`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove`, `storage_file_size` y `storage_file_sync` trabajan con archivos de su carpeta y de ningún otro sitio. [Proveedores de almacenamiento de mundos](../../../../../docs/plugins/STORAGE.md) tiene el contrato.

## Bordes reales del mundo {#real-world-borders}

Estas llamadas se ejecutan en la instancia global sobre cualquier mundo cargado, y solo cambian ese mundo. Los cambios requieren `world_write`. Se comprueban al momento, se aplican en la barrera del tick después de que la llamada termine con éxito, y se descartan si falla.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `world_border(world)` | Un `WorldBorderState`: el centro, el diámetro actual, el `target` hacia el que se mueve y los `remaining_ticks`. Incluye los cambios que la llamada puso en cola antes. | `stale_handle` para un mundo que no está cargado. |
| `world_set_border_center(world, x, z)` | Mueve el centro. | `bad_argument` más allá de 29.999.984 en cualquier sentido. |
| `world_set_border_size(world, diameter, ticks)` | Cambia el tamaño del borde a lo largo de `ticks`, o de inmediato con 0. `40.0, 600` lo reduce a 40 bloques en 30 segundos. | `bad_argument` para un diámetro fuera de 1 a 59.999.968 o unos ticks negativos. |

A diferencia del [borde virtual](virtual-objects.md#camera-and-border), el real detiene a los jugadores y les hace daño.

## Reglas, hora y clima {#rules-time-and-weather}

Estas leen cualquier mundo cargado, desde una región o la instancia global, y no requieren ninguna capacidad. Llegaron con la API 1.23.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `world_state(world)` | Un `WorldState`: la hora (`time`) del reloj, el día (`day`), la duración del día (`day_length`), la fase lunar (`moon_phase`), la dificultad (`difficulty`) y bits `WORLD_FLAG_` para lluvia, tormenta, PvP, aparición de mobs y más. | `stale_handle` para un mundo que no está cargado, `pending` para uno que aún se está abriendo e `io_error` para uno que no se pudo abrir. `bad_handle` para un handle que no es de un mundo. `wrong_phase` mientras el plugin se carga. |
| `world_game_rule(world, rule)` | El valor de la regla como lo muestra `/gamerule`: `true`, `false` o un número. `pvp` y `spawn_mobs` son los propios del mundo donde los haya fijado un plugin, o `/gamerule` en un mundo creado por un plugin. | Lo mismo, y `not_found` para una regla que el servidor no tiene. |

Ambas muestran ya lo que la misma llamada cambió con las de abajo, salvo la luna, que sigue la nueva hora una vez aplicada. `WORLD_FLAG_TIME_RUNNING` sigue activo durante `/tick freeze`. `calcite.worlds` responde con ellas a las preguntas habituales:

```calx
import calcite.{AbiError, GlobalCtx, World}
import calcite.worlds.{is_night, rule_on}

fn dark_and_dangerous(ctx: GlobalCtx, world: World) -> bool ! AbiError {
    let state = try ctx.world_state(world)
    return is_night(state) and state.difficulty != 0 and try rule_on(ctx, world, "spawn_mobs")
}
```

[`"world_state_change"` y `"game_rule_change"`](events.md#world) avisan a un plugin cuando algo de esto cambia.

Las llamadas que los cambian se ejecutan en la instancia global sobre cualquier mundo cargado, requieren `world_write` y se aplican en la barrera del tick después de que la llamada termine con éxito:

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `world_set_pvp(world, enabled)` | Si los jugadores pueden hacerse daño entre sí allí. | `stale_handle`. |
| `world_set_spawning(world, enabled)` | Si aparecen mobs allí. | `stale_handle`. |
| `world_set_difficulty(world, difficulty)` | 0 pacífico, 1 fácil, 2 normal o 3 difícil. | `bad_argument` para otro número. |
| `world_set_time(world, ticks)` | Fija el reloj predeterminado del mundo. Desde entonces el mundo tiene su propia hora, que `/time` ejecutado en él también cambia. | `bad_argument` para unos ticks negativos. `unsupported` para un mundo sin reloj. |
| `world_set_weather(world, weather, ticks)` | 0 despejado, 1 lluvia o 2 tormenta, durante ese tiempo. Dispara `"weather_change"`. | `bad_argument` para otro número o una duración menor que 1. `unsupported` para un mundo sin clima. |

## Mirar un lugar antes de teletransportar {#looking-at-a-place-before-a-teleport}

`block_get` solo ve la región que llama. Estas ven cualquier mundo cargado, desde una región o desde la instancia global, así que un plugin puede encontrar un sitio seguro antes de teletransportar a alguien:

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `terrain_request(world, x, z)` | Pide al servidor que cargue el chunk con el bloque `x`, `z`, cuando la llamada termine con éxito. No se mueve a nadie. Pedir otra vez el mismo chunk no cuesta nada. Requiere `world_write`. | `budget_exceeded` cuando los plugins ya retienen entre todos `plugin-terrain-tickets` chunks (16 por defecto). `wrong_phase` durante la carga o en una llamada de servicio. |
| `terrain_top_y(world, x, z, heightmap)` | La Y por encima del bloque más alto de la columna. | `pending` hasta que el chunk está cargado del todo. `bad_argument` para los dos mapas de altura que solo tiene un chunk mientras se genera. |
| `terrain_block_get(world, pos)` | El estado de bloque que hay allí. | `pending` hasta que el chunk está cargado del todo. `bad_argument` por encima o por debajo del mundo. |

Pide en un tick y lee en uno posterior. Nunca esperes dentro de una llamada. El servidor suelta un chunk `plugin-terrain-ready-ticks` ticks después de cargarlo (100 por defecto). Ambos ajustes están en `calcite.properties`. X y Z van de -30.000.000 a 30.000.000, sin incluir 30.000.000.

## Bloques {#blocks}

Las escrituras reciben flags [`BlockUpdate`](../../../../../docs/plugins/api/types.md#blockupdate), como `setBlock` de vanilla. El valor habitual es `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`. Las escrituras requieren `world_write`.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `block_get(world, pos)` | El estado de bloque en una posición, del mundo tal como está mientras corre la llamada. En `sense` de `mob_ai` es tal como estaba antes de que se moviera ninguna entidad en este tick, en `act` tal como está al empezar el turno del mob, con lo que cambiaron los turnos anteriores, y en una llamada `combat` tal como está en el momento del golpe. Por encima y por debajo del mundo es `minecraft:void_air`. | `out_of_region` para otro mundo o una posición fuera de la región que llama. `not_found` donde su chunk no está cargado del todo. `stale_handle` para un mundo que no está cargado. `wrong_phase` en la llamada de un proveedor de permisos. |
| `block_set(world, pos, state, flags)` | Fija el estado de bloque en una posición, como `setBlock` de vanilla con `flags`, una vez que la llamada ha tenido éxito. Consulta [Cuándo se fijan los bloques](#when-blocks-are-set). | `bad_argument` para una posición por encima o por debajo del mundo, un estado que no existe o un flag desconocido. `out_of_region` para otro mundo o una posición fuera de la región que llama. `not_found` donde su chunk no está cargado del todo. `budget_exceeded` al pasar de 32.768 bloques en una llamada, incluidos los de sus servicios, o de 262.144 en el ámbito `server`. `stale_handle` para un mundo que no está cargado. `wrong_phase` en una llamada `mob_ai`, `combat` o `block_rules` o en la llamada de un proveedor de permisos. |
| `block_decay_leaves(world, pos, state)` | Encola un tick natural para hojas no persistentes a distancia 7. Usa las comprobaciones, el presupuesto y el orden de `block_set`. El éxito solo confirma la puesta en cola. Se omiten los estados modificados, otros bloques, las hojas con soporte o persistentes y las posiciones protegidas. Se aplican las reglas y el botín habituales. Si se pide mientras los chunks reciben sus ticks aleatorios, se ejecuta después de ellos. | Lo mismo que `block_set`. |
| `blocks_read(world, box)` | Todos los estados de un `BlockBox`, con las dos esquinas incluidas, como `u32` en little-endian en orden Y, luego Z, luego X, de modo que X cambia más rápido. Como mucho 4.096 bloques, por ejemplo un cubo de 16 por 16 por 16. Cada bloque como lo lee `block_get`. | `bad_argument` para más de 4.096 bloques o un lado al revés. `out_of_region` para otro mundo o una caja que llega a un chunk fuera de la región que llama. `not_found`, sin leer nada, donde un chunk de la caja no está cargado del todo. `stale_handle` para un mundo que no está cargado. `wrong_phase` en la llamada de un proveedor de permisos. |
| `blocks_write(world, box, states, flags)` | Fija todos los estados de una caja, en el mismo orden, cada uno como lo fija `block_set`. Como mucho 4.096 bloques. | `bad_argument` para más de 4.096 bloques, un lado al revés o estados que no ocupan 4 bytes por bloque. Cualquier rechazo que `block_set` daría a uno de los bloques rechaza la caja entera, y no se fija nada. |
| `block_entity_nbt_read(world, pos)` | El NBT de una entidad de bloque, tal como lo muestra `/data get block`. | `out_of_region`, `not_found`. |
| `block_entity_nbt_merge(world, pos, nbt)` | Combina NBT con el de una entidad de bloque, como hace `/data merge block`, y la envía a los clientes. | `out_of_region`. `not_found` donde no hay ninguna entidad de bloque. `bad_layout` para unos bytes que no son una sola etiqueta NBT, `bad_argument` para una que no es un compuesto. `denied` sin `console` para los bloques cuyos datos vanilla solo deja cambiar a los operadores: bloques de comandos, atriles, carteles, carteles colgantes, spawners y spawners de desafío. `budget_exceeded` al pasar de 1 MiB. |
| `container_set_loot_table(world, pos, table, seed)` | Establece la tabla de botín aún sin generar y la semilla de un contenedor cargado de esta región, como `/data merge block`. Requiere `world_write`. Llámala después de `block_set` para preparar un contenedor recién colocado en la misma llamada. Cero usa la fuente aleatoria normal. | `bad_argument` si el ID no es válido o el bloque no admite una tabla de botín. |

## Cuándo se fijan los bloques {#when-blocks-are-set}

Las escrituras de una llamada no se fijan mientras corre. El host comprueba cada una cuando la llamada la hace y la guarda con la llamada. Solo una llamada que tiene éxito fija sus bloques: una que devuelve un error, falla o se queda sin tiempo no fija ninguno, mientras que una llamada anterior en el mismo paso sigue fijando los suyos.

Los bloques se fijan cuando termina el paso que hizo la llamada. Un paso es un comando, un paquete y los eventos que desencadena, la respuesta a una sugerencia, la salida de un jugador, o el tick de un bloque o una entidad. La entrada de un jugador es un paso propio cuando entra al juego. Un tick ejecuta los callbacks de sus jugadores en tres pasos, en este orden: la E/S terminada, los mensajes entregados al empezar el tick, las entradas cuyos callbacks aún no se ejecutaron y `tick_start`; el tick global con sus mensajes y tareas globales; y luego los demás mensajes y tareas que vencen en ese tick. Un paso posterior ve los bloques que fijó uno anterior, pero una tarea no ve los bloques que fijó otra tarea que vence en el mismo paso. Los bloques se fijan en el orden en que las llamadas los hicieron, después de lo que el paso puso en cola antes que ellos. Lo que desencadena fijarlos viene después, ronda a ronda: actualizaciones de vecinos, callbacks de bloques y las escrituras que estos hacen. Una cadena de más de 512 rondas se detiene ahí, y el servidor registra cuántos bloques se saltó. Fijar un bloque y el callback que desencadena ocupan una ronda cada uno, así que un callback que fija un bloque que vuelve a llamarlo se repite unas 256 veces.

Los manejadores de `tick_end` forman un paso aparte después de procesar los mundos y las conexiones. Las escrituras en cola se aplican juntas al terminar el manejador global.

Lo que los manejadores de un evento sobre un bloque hacen con los bloques ya está hecho cuando el servidor continúa con el evento. Son `block_break`, `explosion_blocks`, `sign_change`, `player_interact_block`, `player_hit_block`, `bucket_use` y `block_harvest`. Si un manejador de `block_break` coloca otro bloque en lugar del que se rompe, es ese el que se rompe y suelta sus objetos. Si coloca aire, no cae nada.

Así que ni la llamada ni los manejadores que vienen después en el mismo paso leen sus escrituras: `block_get` justo después de `block_set` da el estado anterior. El host no puede mostrar una escritura antes de fijarla, porque lo que deja `setBlock` puede diferir del estado pedido. La arena fijada en el aire cae, una antorcha sin nada debajo salta, y el `onPlace` de un bloque puede cambiarlo. Fijar los bloques solo después de que la llamada tenga éxito también significa que una llamada que falla a medias deja el mundo como estaba.

## Restaurar cambios {#restoring-changes}

La API 1.5 añade `world_restore(world, plan)`, que deshace un grupo de cambios relacionados, como un cofre roto, los objetos que soltó y lo que los jugadores recogieron de ellos. Solo los cambia si los bloques, los objetos y las ranuras siguen teniendo lo que el plan espera. Si no, informa de un conflicto y no cambia nada.

La llamada requiere `world_write` y `action_audit`, que con `require-trusted-plugins=true` necesita una [concesión](events.md#events-that-need-another-capability) del operador, y un manejador de `"world_restore_result"`, el único lugar al que llega el resultado. Hazla desde una llamada de región, como un comando o una tarea. Los manejadores de los [eventos de registro de acciones](events.md#blocks-items-and-inventories) no pueden hacerla, así que guarda sus registros con `data_write` y construye el plan a partir de ellos más tarde.

El plan es un compuesto NBT:

| Clave | Contiene |
| --- | --- |
| `key` | Un Long opcional, que se devuelve en el resultado. |
| `flags` | Flags `BlockUpdate` opcionales para los bloques, un Int. Deben incluir `BLOCK_UPDATE_SUPPRESS_DROPS` y `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`, así que un contenedor que el plan sustituye no suelta nada. El valor por defecto añade `BLOCK_UPDATE_NEIGHBORS \| BLOCK_UPDATE_CLIENTS`. |
| `blocks` | Los bloques que fijar. Cada uno tiene `pos` (tres enteros), `expect` (el estado que debe haber, tal como lo escribe el `after` de un registro de rotura), `state` (el estado que fijar, tal como lo escribe su `before`), un `expect_entity` opcional (la entidad de bloque que debe haber; si falta, ninguna) y un `entity` opcional (los datos de la nueva entidad de bloque, en lugar de los que tenía, así que un contenedor solo guarda los `Items` que da; un `minecraft:vault` conserva su `server_data` si este no trae uno). Sin `entity`, la entidad de bloque queda como la deja fijar el bloque. |
| `items` | Objetos soltados que recuperar. Cada uno tiene `uuid` (la cadena UUID de la entidad de objeto, como la dan `spills` y los registros de recogida), `expect` (la pila que debe tener, cantidad incluida) y un `take` opcional (cuántos, de 1 a la cantidad de la pila; por defecto, todos). |
| `slots` | Ranuras de jugador que fijar. Cada una tiene `player` (una cadena UUID), `slot` (una ranura de menú de 9 a 45, numerada como la numeran los registros de recogida), un `expect` opcional (la pila que debe haber; omítelo para una ranura vacía) y un `set` opcional (la pila que poner; omítelo para vaciarla). |

Un plan nombra como mucho 4.096 entradas, y ninguna dos veces. El host comprueba el plan al hacerse la llamada:

- `bad_argument` para un plan vacío o mal formado, un estado que no se puede interpretar, una pila que no lo es, un `take` fuera de rango, una ranura cuyo `set` es su `expect` o unos `flags` sin `BLOCK_UPDATE_SUPPRESS_DROPS` y `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`. También para un `entity` cuyos `Items` no son cada uno una pila con un `Slot` propio y una cantidad de 1 o más, o que se llenaría solo: uno con `LootTable` o `ejecting_loot_table`, o con un componente `container` o `container_loot`, con o sin `minecraft:`.
- `conflict` para un plan que dejaría más de algún objeto de lo que encuentra. Para cada tipo de objeto (su ID y sus componentes), lo que las etiquetas `entity` del plan tienen por encima de su `expect_entity`, más lo que sus pilas `set` tienen por encima de su `expect`, no puede pasar de lo que recuperan sus `items`. Un `entity` tiene las pilas de sus `Items`, `Book`, `RecordItem` e `item`, y las del `server_data.items_to_eject` de un `minecraft:vault`; un bloque sin él no cuenta, ni el `server_data` de un `expect_entity` si el `entity` no trae uno, porque el `minecraft:vault` lo conserva. Los bloques en sí no cuentan, ni aquello de lo que están hechos, como los `sherds` de una vasija decorada, ni los objetos dentro de otros objetos, como el contenido de una caja de shulker. Así que recupera también el objeto que suelta el propio contenedor roto, además de su contenido. La comprobación evita que deshacer copie objetos; no limita lo que `world_write` puede crear de otro modo.
- `out_of_region` para un bloque fuera de la región que llama, y `wrong_phase` y `stale_handle` donde `block_set` los daría. Los objetos pueden estar en cualquier parte del mundo, y las ranuras pueden ser de cualquier jugador conectado. Un plugin sin suscripción a `"world_restore_result"`, o una llamada que no puede hacerla, también recibe `wrong_phase`.
- `budget_exceeded` para un plan de más de 4.096 entradas o 1 MiB, o cuando ya esperan 256 restauraciones.

El plan se ejecuta al empezar el siguiente tick, como mucho 16 por tick en el orden en que se hicieron, y como mucho 256 esperan entre todos los plugins, contando los que tocan en este tick y los resultados aún no entregados. Entonces el servidor compara cada entrada con el mundo:

- Un bloque entra en conflicto si su chunk no está cargado del todo (`unloaded`), si su estado o su entidad de bloque no son los que el plan espera (`changed`), si tiene un `entity` y su `state` no tiene una entidad de bloque que lo reciba (`no_block_entity`), o si lo rechaza la caja de otro plugin (`guarded`).
- Un objeto entra en conflicto si no hay ningún objeto soltado con su UUID en ese mundo (`missing`), si su pila no es `expect` (`changed`), o si lo rechaza la caja de otro plugin (`guarded`). Un objeto que se fusionó con otro, entró en una tolva o desapareció falta.
- Una ranura entra en conflicto si su jugador no está conectado (`offline`), o si la ranura no tiene `expect` (`changed`).

Si algo entra en conflicto, el servidor no cambia nada. Si no, recupera los objetos, fija las ranuras y después fija los bloques en orden, cada uno con su `entity`. Solo cuando todos están fijados, y si los `flags` tienen `BLOCK_UPDATE_NEIGHBORS`, se avisa a sus vecinos, en el mismo orden, para que la desaparición de un bloque no rompa otro que el plan fija, como la base de un pistón después de su cabeza. Las actualizaciones de forma siguen ocurriendo al fijar cada bloque, así que un plan que quita un bloque y lo que se apoya en él debe enumerar primero lo que se apoya. En ambos casos cada manejador de `"world_restore_result"` del plugin recibe un `record` una vez, un tick después el manejador para el que al presupuesto del plugin no le quedaba tiempo, con:

| Clave | Contiene |
| --- | --- |
| `schema` | Int 1. |
| `key` | El `key` del plan, si tenía uno. |
| `tick`, `time` | El tick del servidor y la hora Unix en milisegundos. |
| `world` | El ID de la dimensión. Se omite si el mundo se descargó. |
| `outcome` | `"applied"` o `"conflict"`. |
| `conflicts` | Un compuesto por conflicto: `kind` (`"block"`, `"item"`, `"slot"` o `"world"`), `index` (su lugar en la lista del plan), `reason` (`"unloaded"`, `"changed"`, `"missing"`, `"offline"`, `"no_block_entity"` o `"guarded"`) y, para `changed`, `found`: el estado como texto, o la entidad de bloque, la pila o la ranura encontradas, un compuesto vacío si no hay nada. Vacío cuando se aplicó. |
| `op` | Cuando se aplicó, el número de acción local de la sesión, del mismo contador que el `op` de los registros. |
| `failed` | Cuando se aplicó, un compuesto por cada entrada que no surtió efecto, con `kind`, `index` y `reason` `"failed"`: un objeto cuya cantidad no se pudo fijar, o un bloque que no era su `state` una vez fijados todos, como una dinamita que se enciende al colocarse, o cuyo `entity` no se cargó o perdió una pila que daba, como una en una ranura que el contenedor no tiene. Falta cuando todas las entradas surtieron efecto. |
| `trimmed` | Byte 1 cuando el registro pasaría del límite de 1 MiB de los eventos, así que falta el `found` de cada conflicto. |

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "undo", name: "Undo", version: "0.1.0")
pub struct Undo {
    restored: Restored
}

@on("world_restore_result")
pub fn restored(ctx: GlobalCtx, e: Event) ! AbiError {
    let Tag.Compound(record) = e.fields.find("record") else return
    let Tag.String(outcome) = record.find("outcome") else return
    let request: i64? = e.get("request")
    try ctx.log(LOG_LEVEL_INFO, "Restore {request ?? 0}: {outcome}")
}
```

## Proteger, registrar y editar un mundo {#protect-log-and-edit-a-world}

La API 1.11 da llamadas propias a la protección de regiones, el registro de cambios y las ediciones grandes. `calcite.world_tools` las ofrece con tipos. Pide `action_audit` para leer los cambios y `world_write` para lo demás. Las llamadas directas son `world_changes_watch`, `world_changes_read`, `world_guards_set`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_copy`.

`set_guards` sustituye las cajas que este plugin protege en un mundo. El servidor las aplica por sí mismo, sin llamar al plugin, a explosiones, fuego, fluidos, pistones, criaturas, crecimiento y las demás causas de [`world_guards_set`](api/world.md#world_guards_set). Usa `deny_from_outside` para detener el agua o un pistón en el límite sin afectar a los de dentro. Si varias cajas se solapan, vale la de mayor prioridad que mencione la causa. Las cajas sobreviven a una recarga y a un fallo que desactive el plugin, así que vuelve a fijarlas solo cuando cambien. Se guardan con el mundo, así que valen desde el primer tick tras un reinicio, y las de un plugin ausente esperan a que vuelva. Si el archivo donde están, `data/calcite/guards.dat` en la carpeta de la dimensión, se daña, no protegen nada hasta que el plugin las vuelva a fijar. El registro del servidor indica entonces el mundo, y el archivo se conserva como `guards.dat_old`.

Las mismas cajas impiden a los jugadores romper, construir, abrir contenedores, usar puertas, dañar animales y las demás acciones, de `ACT_BREAK` a `ACT_WARP`; `all_player_acts` reúne las habituales. `members` elige cuál de las listas dadas a `set_guards` puede hacerlas, `exempt` enumera jugadores a los que ninguna caja rechaza, `message`, de 65.535 bytes como máximo, se muestra a quien es rechazado y `corners` recorta la caja a un polígono.

Las cajas también pueden impedir entrar (`ACT_ENTER`) y salir (`ACT_LEAVE`), soltar y recoger objetos, las perlas de ender y la fruta coral y, con `all_commanded`, lo que cambian los comandos y otros plugins. Las cajas de un plugin nunca lo detienen a él, y se permite el comando o la edición hechos para un miembro. Eso incluye las entidades que añaden, cambian o quitan, como hacen `/summon` y `/kill`. `ACT_ARRIVE` rechaza llegar por el teletransporte de un comando, al entrar al servidor o al reaparecer, y quien fuera a entrar o reaparecer allí va al punto de aparición del mundo. `ACT_HEAL` y `ACT_HUNGER` detienen la curación natural y el hambre, también para los miembros. Con `mobs`, lo que una caja dice de la aparición se refiere solo a esos tipos de entidad. Da un `tag` a una caja y `"player_boxes_changed"` avisa a este plugin cuando un jugador entra o sale, vaya como vaya. Para decidir tú una acción concreta, cancela `"block_break"`, `"block_place"`, `"player_interact_block"`, `"player_interact_entity"` o [`"player_attack_entity"`](events.md).

`watch_changes` guarda cada cambio posterior de un bloque del mundo, y de las ranuras de contenedores y los datos de entidades de bloque salvo que `data` sea false. Cada cambio indica su causa y, si el servidor los conoce, el jugador o la entidad, el plugin y el bloque de origen. El de un comando indica el jugador que lo ejecutó. La generación del mundo no se registra. Con `items` guarda también el recorrido de cada objeto suelto: soltado, recogido, unido a otro o perdido, con su UUID en `ItemIds.of`. Lo que lanza un jugador lo tiene a él como causa, igual que lo que suelta un bloque que pica o una criatura que mata cuerpo a cuerpo. Solo un objeto lanzado tiene `thrower` en su `ItemIds`: el jugador o la criatura que lo lanzó. Si la causa es un jugador distinto del `thrower`, lo lanzó una criatura a raíz de ese jugador, como puede hacer un allay o un gólem de cobre. Uno que cruza un portal se pierde en un mundo y aparece en el otro, ambas cosas con `CAUSE_PORTAL`, y conserva su `thrower`. Si lo lleva allí un comando o un plugin, esa es la causa. Con `entities` guarda los marcos, cuadros, soportes para armaduras, barcas, vagonetas y cristales del End que se colocan y se pierden, con los datos para reponerlos.

Lee las páginas con `read_changes` y guarda cada una antes de seguir desde su `next`, que permite al servidor olvidar las anteriores. Si `missed` no es 0, el plugin leyó demasiado despacio y se perdieron esos cambios. `MISSED_UNKNOWN` no es una cantidad, sino que indica un número de un registro anterior.

Cada mundo tiene su propio registro de cambios, con sus propios números, y ese registro no se guarda en disco. Empieza uno nuevo cuando arranca el servidor, también en un reinicio en caliente, cuando se vuelve a cargar el mundo y cuando un plugin empieza a observar un mundo que ninguno observaba. Un `next` de un registro anterior da una página desde el cambio más antiguo guardado, con `missed` igual a `MISSED_UNKNOWN`, aunque el plugin lo hubiera leído todo. Recargar un plugin no empieza un registro nuevo. `on_unload` no puede leer el registro, y `"server_stopping"` solo puede para un plugin con `whole_world`, así que, si no se puede perder nada, lee hasta el final en `"tick_end"` y guarda con cada página si su `waiting` era 0. Tras un reinicio, eso dice si el plugin iba con retraso. Lo que cambió después de su última lectura, mientras salían los jugadores y se detenía el servidor, no se conserva para ningún plugin.

`Edit` reúne bloques para `queue`, que los reparte entre ticks y carga los chunks necesarios. Pon cada bloque una sola vez, pues las partes de una edición grande avanzan a la par. `read_edit` da el progreso y, al final, las filas que la deshacen. `queue_rows` las aplica y respeta los bloques que hayan cambiado después. Una edición no sobrevive a la parada del servidor. Las cajas de otro plugin pueden detener bloques de una edición, que cuentan como conflictos. `set_line` y `fill` ocupan lo mismo que un bloque por cada fila hacia el este, `set_biome` pone biomas, y `add_entity` y `remove_entity` añaden y quitan entidades; todo ello vuelve al deshacer.

`copy_area` copia una caja de hasta 268.435.456 bloques, cerca o lejos, con los datos de sus entidades de bloque y, si se pide, sus biomas y entidades. Lee sus filas con `read_edit` cuando termine y pega cada página con `paste` a la distancia que quieras, o pásalas por `rows_in` para girarlas o filtrarlas antes. Mientras haya una edición o una copia en marcha en un mundo, sus cuadros y marcos no se caen aunque les falte la pared, así que pueden pegarse antes que ella. Las copias, ediciones y filas para deshacer de un plugin ocupan como máximo 64 MiB en un mundo, y la que ya no encuentra sitio se detiene ahí con `EDIT_STOPPED`. Consultar las cajas cuesta mucho menos de un microsegundo por muchas que haya, observar añade algo a cada cambio de bloque, y nada se registra en un mundo que ningún plugin observa.

Para devolver una zona a como se generó, abre un mundo temporal con `world_like`, que pone `like` en los ajustes de arriba, y usa `copy_area` en él con la misma caja. Pega las filas en el mundo real sin moverlas y elimina el mundo temporal con `world_delete`. Necesita la capacidad `dynamic_worlds`.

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
| `chunk_at(world, chunk_x, chunk_z)` | El chunk en unas coordenadas de chunk, para su NBT, sus [registros](data-and-config.md#owners-and-lifetimes) y sus tareas. | `out_of_region`, `not_found`. `budget_exceeded` cuando al servidor no le quedan handles de chunk. |
| `chunk_nbt_read(chunk)` | El NBT del chunk tal como lo guarda Anvil, en un búfer temporal para `scratch_read`. | `out_of_region`, `not_found`. `stale_handle` para un handle de chunk que ya no sirve. `budget_exceeded` con demasiados búferes temporales. |

Las llamadas de datos de entidades de bloque y chunks requieren una llamada normal de región y un chunk completo en ella. Las escrituras se aplican si la llamada termina bien; las lecturas ven los datos confirmados. El identificador devuelto por `chunk_at` se puede conservar entre llamadas. El de un evento de chunk solo es válido durante su callback. Cada lectura comprueba que el chunk siga completamente cargado en la región de quien llama. Lee el NBT de Anvil sin comprimir con `scratch_read` y libéralo con `scratch_free`.

## Más sobre bloques, chunks y mundos {#more-about-blocks-chunks-and-worlds}

Desde la API 1.21. La referencia de cada llamada dice qué recibe, qué devuelve y con qué falla.

| Llamada | Hace |
| --- | --- |
| [`block_table()`](api/id.md#block_table) | Todos los bloques con sus estados y las propiedades de estos, para leerlos una vez: con ellos un plugin puede trabajar por su cuenta con números de estado. |
| [`block_facts()`](api/id.md#block_facts) | Cómo es cada estado de bloque, esté donde esté, para leerlo una vez. |
| [`block_look(world, pos, state)`](api/block.md#block_look) | El bioma, la luz, las señales de redstone y el clima de un bloque, y si un estado podría quedarse ahí. |
| [`block_outline(state, x, z)`](api/block.md#block_outline) | El contorno de un estado de bloque, tal como lo ve un jugador que lo mira. |
| [`block_drops(world, pos, state, how)`](api/block.md#block_drops) | Lo que soltaría un bloque si se rompiera, sin romperlo. |
| [`block_act(world, pos, act)`](api/block.md#block_act) | Le hace algo a un bloque como lo hace el juego, cuando termina el paso que hizo la llamada, por orden con los bloques que coloca la llamada. |
| [`block_update(world, pos, flags)`](api/block.md#block_update) | Hace lo que haría fijar un bloque que ya está ahí, sin fijarlo: se enteran los vecinos, los clientes o ambos. |
| [`feature_look(world, pos, feature, is_placed)`](api/world.md#feature_look) | Lo que una feature, como un árbol, colocaría en un lugar, sin colocarlo. |
| [`structure_look(world, pos, structure, chunk_x, chunk_z)`](api/world.md#structure_look) | Lo que una estructura hecha en un lugar colocaría en un chunk, sin colocarlo. |
| [`loot_look(world, roll)`](api/world.md#loot_look) | Lo que da una tabla de botín, sacado de un azar del plugin, sin ponerlo en ningún sitio. |
| [`template_read(name)`](api/world.md#template_read) | Lee una plantilla de estructura como la tiene su archivo: una de los paquetes de datos o de la carpeta `generated` del mundo. |
| [`template_look(world, template)`](api/world.md#template_look) | Lo que una plantilla de estructura colocaría en un lugar, sin colocarlo. |
| [`data_upgrade(kind, data, version)`](api/world.md#data_upgrade) | Una pieza de un mundo antiguo, como un estado de bloque o una entidad, tal como la guarda esta versión. |
| [`map_look(map, part)`](api/world.md#map_look) | Lee una parte de un mapa. |
| [`map_change(act)`](api/world.md#map_change) | Hace un mapa o cambia uno, al momento. |
| [`chunk_look(world, chunk_x, chunk_z, part)`](api/world.md#chunk_look) | Lee una parte de cómo está un chunk ahora mismo, sin cargarlo. |
| [`chunk_layer(world, chunk_x, chunk_z, layer)`](api/world.md#chunk_layer) | Los bloques, los biomas o la luz de todo un chunk cargado en una sola llamada. |
| [`world_look(world, part)`](api/world.md#world_look) | Lee una parte de un mundo cargado, contando lo que esta llamada y las anteriores le hicieron. |
| [`world_change(world, act)`](api/world.md#world_change) | Cambia algo de un mundo cargado en la barrera del tick, tras una llamada correcta. |

## Reflejar y girar una selección {#mirror-and-rotate-a-selection}

`blocks_transform(box, states, mirror, rotation)` toma los bytes que dio `blocks_read` para una caja, los refleja, luego los gira y devuelve bytes para `blocks_write`. Las escaleras, las puertas y similares giran con la caja, como en las estructuras de vanilla. No cambia ningún bloque. Las entidades de bloque y las entidades no están en los bytes, así que un cofre sale vacío.

- `mirror` es `BLOCK_MIRROR_NONE`, `BLOCK_MIRROR_LEFT_RIGHT` o `BLOCK_MIRROR_FRONT_BACK`, y `rotation` es `BLOCK_ROTATION_NONE`, `BLOCK_ROTATION_CLOCKWISE_90`, `BLOCK_ROTATION_CLOCKWISE_180` o `BLOCK_ROTATION_COUNTERCLOCKWISE_90`.
- Solo cuenta el tamaño de `box`, de 4.096 bloques como mucho. Un cuarto de vuelta intercambia sus tamaños en X y Z, así que la caja que escribas también debe tenerlos intercambiados.
- Falla con `bad_argument` para una caja, un número de bytes, un estado, un reflejo o un giro que no es correcto, y con `wrong_phase` fuera de una región.

`/turned` copia los bloques de alrededor del jugador, 5 por 5 por 5, a un sitio 8 bloques al este, girados un cuarto de vuelta:

```calx
import calcite.{BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockBox, RegionCtx, World}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "turner", name: "Turner", version: "0.1.0")
pub struct Turner {
    use_turned: UseTurned
    turned: Turned
}

@permission("turner.use", default: Access.Op, level: 2)
pub struct UseTurned {}

@command("turned", requires: "turner.use")
pub fn turned(ctx: RegionCtx, src: Source) -> Text ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let at = try ctx.player_location(player)
    let world = World { raw: at.world }
    let (x, y, z) = (i32.saturate(at.x.floor()), i32.saturate(at.y.floor()), i32.saturate(at.z.floor()))
    let from = BlockBox { min_x: x - 2, min_y: y, min_z: z - 2, max_x: x + 2, max_y: y + 4, max_z: z + 2 }
    let to = BlockBox { min_x: x + 6, min_y: y, min_z: z - 2, max_x: x + 10, max_y: y + 4, max_z: z + 2 }
    let states = try ctx.blocks_transform(from, try ctx.blocks_read(world, from), BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90)
    try ctx.blocks_write(world, to, states, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS)
    return Text.plain("Copied.")
}
```

## Sonidos y partículas {#sounds-and-particles}

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `world_play_sound(world, sound, at, volume, pitch)` | Reproduce un evento de sonido para los jugadores que están dentro del alcance que le da vanilla. El volumen y el tono normales son 1. | `bad_argument` para un volumen o un tono negativo o no finito, o una posición fuera del mundo. `bad_handle` para algo que no es un evento de sonido. `out_of_region`. |
| `world_particles(world, particle, at, spread, count, speed)` | Muestra partículas a los jugadores que están a 32 bloques o menos. | `bad_argument` para una cantidad o una velocidad negativa, o una posición fuera del mundo. `bad_handle` para algo que no es un tipo de partícula. `out_of_region`. `unsupported` para una partícula que necesita opciones. |
| `particle_show(world, particle, at, spread, count, speed, flags, player)` | Muestra una partícula con sus opciones a los jugadores que están a 32 bloques o menos, o a un solo `player`. Con `PARTICLE_FLAG_FORCE` en `flags`, se ve hasta a 512 bloques y también la ven quienes han reducido las partículas, como con `/particle` y `force`. Sin él, un cliente no muestra las que están a más de 32 bloques. | `bad_argument` para un tipo o unas opciones que vanilla no lee, un objeto que no se puede enviar, una partícula de más de 1 MiB, un indicador desconocido, una cantidad o una velocidad negativa, una posición fuera del mundo o un `world` que no es el del `player`. `bad_layout` para un NBT roto. `out_of_region`, también para un `player` de otra región u otro mundo. `stale_handle` para un `player` que se fue o murió. `unsupported` para un tipo de partícula que registró un plugin. |

`player_play_sound(player, sound, at, volume, pitch)` y `player_particles(player, particle, at, spread, count, speed)` envían a un solo jugador, por lejos que esté el punto, y fallan igual. La posición está en el mundo del jugador.

Las partículas con opciones son `block`, `block_marker`, `falling_dust`, `dust_pillar`, `block_crumble`, `dust`, `dust_color_transition`, `effect`, `instant_effect`, `entity_effect`, `tinted_leaves`, `flash`, `item`, `vibration`, `trail`, `shriek`, `sculk_charge`, `dragon_breath`, `current_down`, `bubble_column_up` y las cuatro `geyser`. Solo `particle_show` puede mostrarlas. `particle` es un compuesto NBT con el `type` y sus opciones, con los nombres de `/particle`, y lo crea `calcite.kit.Particle`:

| Método | Partícula |
| --- | --- |
| `Particle.dust(color, scale: 1.0)` | Polvo del color `0xRRGGBB`, con una escala de 0.01 a 4. |
| `Particle.dust_transition(from, to, scale: 1.0)` | Polvo que pasa de un color a otro. |
| `Particle.block(state, name: "minecraft:block")` | Trozos de un bloque, con su estado escrito como lo da `block_state_name`. `name` elige otra de las partículas hechas de un bloque. |
| `Particle.item(stack)` | Trozos de un ítem, como lo da `item_make`. |
| `Particle.of(name)` | Cualquier tipo. `set(option, value)` le da una opción. |

Esto muestra polvo naranja alrededor del jugador a todos los que están cerca:

```calx
@command("glow")
pub fn glow(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let here = try ctx.player_location(player)
    let at = Vec3 { x: here.x, y: here.y + 1.0, z: here.z }
    let spread = Vec3 { x: 0.3, y: 0.5, z: 0.3 }
    let dust = Particle.dust(0xff8000)
    try ctx.particle_show(World { raw: here.world }, dust.bytes(), at, spread, 20, 0.0, 0, none)
}
```

`particle_show` es de la API 1.18. Un servidor anterior carga el plugin igualmente, sea nativo o WASM, pero allí la llamada devuelve `unsupported` y no muestra nada. `unsupported` es también lo que devuelve un tipo de partícula propio de un plugin, así que comprueba antes que `ctx.abi_version()` sea al menos `0x10012`, que es 1.18.

Referencia (en inglés): [mundo](../../../../../docs/plugins/api/world.md), [bloque](../../../../../docs/plugins/api/block.md).
