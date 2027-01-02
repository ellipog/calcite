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
| `world_create(name, settings)` | Crea un mundo en el espacio de nombres del plugin, o abre el que ya está guardado con ese nombre. Devuelve un handle que empieza pendiente. | `denied` para el espacio de nombres de otro plugin. `bad_argument` para un nombre de más de 255 bytes o que no puede ser una carpeta, unos ajustes que no son un compuesto, unos ajustes a los que les falta una clave o que tienen una del tipo equivocado, o un `like` junto con `dimension_type`, `generator` o `seed`. `bad_layout` para unos ajustes que no son una única etiqueta NBT. `not_found` para un `like` que no nombra ningún mundo cargado. `conflict` para un mundo que está cargado o en camino. `unsupported` para un `source` con otro `storage`. `wrong_phase` durante la carga, en una llamada de servicio o en un manejador de eventos que se ejecuta durante una [llamada live](live-instance.md). |
| `world_open_state(world)` | `WORLD_OPEN_STATE_PENDING`, `WORLD_OPEN_STATE_READY` o `WORLD_OPEN_STATE_FAILED`, según el último límite de tick. El motivo de un fallo está en el registro del servidor. Un mundo que no está listo no se encuentra por nombre. | `stale_handle` para un handle que no es de estos o un mundo que ya no existe. |
| `world_unload(world, save)` | Guarda y descarga un mundo que creó el plugin. `save` debe ser true. Falla con `pending` hasta que termina: vuelve a llamarla en ticks posteriores. | `conflict` mientras hay un jugador en el mundo o el mundo sigue cargando o guardando chunks. No se mueve a nadie, así que teletransporta a los jugadores fuera y vuelve a llamarla. `bad_argument` cuando `save` es false. `denied` para el mundo de otro plugin. `io_error` cuando no se pudo guardar. |
| `world_snapshot(world)` | Guarda y descarga el mundo, y luego conserva una copia de él en lugar de la anterior. | Como `world_unload`, y consulta más abajo. |
| `world_regenerate(world)` | Sustituye la instantánea antes de regenerar el mundo vacío con los mismos ajustes. Consulta como en `world_snapshot`. | Como en `world_snapshot`. Un segundo diario de rescate causa `conflict`. Si el reinicio falla después de guardar la nueva instantánea, esta se conserva. |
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
| `dimension_type` | El ID de un tipo de dimensión, como `minecraft:overworld` o [uno del propio plugin](registries.md#biomes-and-dimension-types). |
| `generator` | Un ID de ajustes de ruido (como `minecraft:overworld`) o `minecraft:flat`. |
| `seed` | Un long. |
| `like` | Desde la API 1.11, en lugar de las tres anteriores. El nombre de un mundo cargado. El nuevo se genera como aquel, sin revelar la semilla al plugin. |
| `flat` | Obligatorio para `minecraft:flat`, por ejemplo `{biome:"minecraft:desert",layers:[{block:"minecraft:sandstone",height:4}]}` |
| `biome` | Bioma fijo opcional para la generación por ruido, como `minecraft:desert`. |
| `structures` | Opcional. `0b` desactiva las estructuras y `1b` las activa. |
| `storage` | Opcional. `anvil`, el valor por defecto, o el nombre de la [reclamación de almacenamiento](../../../../../docs/plugins/STORAGE.md) de un plugin. |
| `source` | Opcional, solo con `anvil`. El nombre de una plantilla que copiar cuando el mundo aún no existe. |
| `snapshot` | Requiere la API 1.188. Los servidores anteriores ignoran este campo. Copia una instantánea a un mundo Anvil nuevo del mismo espacio de nombres con ajustes idénticos y sin proveedores fijados. `snapshot:"vault:arena"` |
| `seamless` | Opcional. El byte 1 deja que los jugadores entren y salgan sin pantalla de carga cuando ambos mundos tienen el mismo tipo de dimensión: su cliente no se entera de que es otro mundo y solo recibe otros chunks y entidades. No se guarda con el mundo, así que indícalo cada vez. Un servidor que aún no lo conoce lo ignora, y los jugadores ven la pantalla de carga. |

Omite `flat`, `biome` y `structures` con `like`. En los demás casos, usa los mismos valores cada vez que abras el mundo.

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

Para restaurar desde una copia de seguridad, el dueño puede guardar ahí copias con fecha de la carpeta de una dimensión, como `daily-2026-12-30`. Desde la API 1.186, `world_template_list` da sus nombres y fechas, y `source_area` en los ajustes copia solo los archivos de región de la zona que se quiere, así que una copia grande se abre rápido. Abre la copia con `like` y `source`, lee la zona con `copy_area`, pégala en el mundo real como una edición que se puede deshacer y elimina la copia con `world_delete`. Un chunk que la copia no tiene se genera, así que comprueba que la zona ya estaba explorada. Copia primero con otro nombre y renombra la carpeta cuando esté completa, porque una que aún se está copiando también aparece en la lista. La fecha indica cuándo se añadieron o quitaron archivos de la carpeta `region` por última vez, así que una copia actualizada en el mismo sitio conserva la antigua. Si el mundo ya existe, `source` y `source_area` se ignoran, así que borra antes la copia vieja o abre la nueva con otro nombre.

### Instantáneas, restauración y eliminación {#snapshots-rollback-and-deletion}

`world_snapshot`, `world_rollback` y `world_delete` fallan con `unsupported` para un mundo en el almacenamiento de un plugin. El mundo tiene que ser uno que haya creado el servidor, desde cero o a partir de una plantilla: una carpeta que ya estaba ahí falla con `conflict`. También falla así un mundo con jugadores o con trabajo en curso, o uno que tiene en espera otra de estas operaciones o una descarga.

Cada una falla con `pending` hasta que termina, así que vuelve a llamar a la misma en ticks posteriores. Después, el handle ya no sirve. Abre otra vez el mundo por nombre con `world_create` para obtener uno nuevo.

Con `io_error` no se pierde nada. Un mundo que no se pudo guardar sigue abierto. Uno cuyos archivos no se pudieron cambiar está como estaba, pero cerrado, así que ábrelo por nombre para seguir usándolo. El motivo está en el registro del servidor. Mientras el servidor no pueda escribir algo que guardó antes, como con el disco lleno, estas llamadas dan `io_error`, hasta que pueda. También lo dan mientras un [plugin de almacenamiento](../../../../../docs/plugins/STORAGE.md) rechace un guardado, hasta que lo acepte.

Son seguras con `rescue-journal=true`, el valor por defecto. Antes de eliminar o restaurar un mundo, el diario descarta lo que guarda de él, así que un cierre inesperado posterior no puede traerlo de vuelta ni escribir en él chunks más recientes. Si el cierre inesperado ocurre antes de que cambien los archivos del mundo, este queda como estaba al cerrarse. Si el servidor no pudo eliminar un archivo más antiguo del diario, `world_delete` y `world_rollback` fallan con `conflict` y dejan el mundo abierto. El siguiente guardado completo vuelve a intentar eliminar ese archivo.

Para ello, el servidor vuelve a escribir el diario sin ese mundo, fuera del tick. En la máquina donde se midió, tardó hasta un cuarto de segundo con un diario de 32 MiB, alrededor de un segundo con uno de 256 MiB, el tamaño a partir del cual se fusionan sus archivos por defecto, y de dos a tres segundos con uno de 500 MiB, más o menos lo máximo que ocupa. Con la CPU y el disco ocupados puede tardar varias veces más. Hasta que termina, descargar otro mundo o hacer una de estas llamadas para él hace esperar al tick. Si vas a eliminar o restaurar varios mundos, espera a que termine uno antes de empezar con el siguiente.

Una instantánea también guarda qué plugins generaron el mundo, y tras restaurarla siguen con él. Si alguno ya no encaja, por ejemplo porque no está o porque su versión no continúa la antigua, `world_rollback` falla con `conflict` y deja el mundo abierto. El motivo está en el registro del servidor. Consulta [Generación de mundos](worldgen.md#when-it-runs).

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

## Funciones del juego {#game-features}

`world_game_features(world)` (API 1.135)

Enumera las funciones del juego activadas en un mundo cargado. Usa `calcite.worlds.game_features(ctx, world)` para comprobar si está activo un experimento como `minecraft:minecart_improvements`. `has_feature` consulta las capacidades del host. Los ámbitos y errores son los mismos que los de `world_state`.

## Reglas, hora y clima {#rules-time-and-weather}

Estas leen cualquier mundo cargado, desde una región o la instancia global, y no requieren ninguna capacidad. Llegaron con la API 1.23.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `world_state(world)` | Un `WorldState`: la hora (`time`) del reloj, el día (`day`), la duración del día (`day_length`), la fase lunar (`moon_phase`), la dificultad (`difficulty`) y bits `WORLD_FLAG_` para lluvia, tormenta, PvP, aparición de mobs y más. | `stale_handle` para un mundo que no está cargado, `pending` para uno que aún se está abriendo e `io_error` para uno que no se pudo abrir. `bad_handle` para un handle que no es de un mundo. `wrong_phase` mientras el plugin se carga. |
| `world_game_rule(world, rule)` | El valor de la regla como lo muestra `/gamerule`: `true`, `false` o un número. Para `pvp`, `spawn_mobs` y `natural_health_regeneration`, son los propios del mundo donde los haya fijado un plugin, o `/gamerule` en un mundo creado por un plugin. | Lo mismo, y `not_found` para una regla que el servidor no tiene. |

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
| `world_set_game_rule(world, "natural_health_regeneration", value)` | Cambia la regeneración natural. Un valor vacío restaura la herencia. | `not_found`, `bad_argument` |
| `world_set_border_effects(world, distance, ticks, buffer, damage)` | Fija distancia y tiempo de aviso, margen y daño por bloque. | `bad_argument` |
| `world_set_spawning(world, enabled)` | Si aparecen mobs allí. | `stale_handle`. |
| `world_set_difficulty(world, difficulty)` | 0 pacífico, 1 fácil, 2 normal o 3 difícil. | `bad_argument` para otro número. |
| `world_set_time(world, ticks)` | Fija el reloj predeterminado del mundo. Desde entonces el mundo tiene su propia hora, que `/time` ejecutado en él también cambia. | `bad_argument` para unos ticks negativos. `unsupported` para un mundo sin reloj. |
| `world_set_weather(world, weather, ticks)` | 0 despejado, 1 lluvia o 2 tormenta, durante ese tiempo. Dispara `"weather_change"`. | `bad_argument` para otro número o una duración menor que 1. `unsupported` para un mundo sin clima. |
| `world_set_biome_remap(world, pairs)` | Desde la API 1.178, muestra a los jugadores otros biomas sin cambiar los chunks guardados. `pairs` contiene pares `u32` little-endian, el ID de un bioma y el que se muestra en su lugar, hasta 65 536 bytes. Una tabla nueva sustituye a la anterior del mundo, también a la de otro plugin. Necesita `virtual`, no `world_write`. | `bad_argument` para una longitud incorrecta, demasiados bytes o un ID fuera de rango. |
| `world_clear_biome_remap(world)` | Desde la API 1.178, vuelve a mostrar los biomas reales si la tabla la puso este plugin. Necesita `virtual`, no `world_write`. | |

### Daño del vacío {#void-damage}

La API 1.148 añade `world_void_damage(world)` para leer y `world_set_void_damage(world, enabled, amount, offset)` para escribir. Solo la instancia global o la que abarca todo el mundo con `world_write` puede cambiar la regla. Se aplica en la barrera del tick y dura hasta que se descarga el mundo.

El umbral de daño es la altura mínima de construcción más `offset`. Un valor negativo sitúa el umbral por debajo de esa altura. El valor predeterminado es `-64`. Por defecto, los seres vivos sufren 4 puntos de daño al caer por debajo del umbral. Un golpe positivo sigue destruyendo el soporte para armaduras. Usa valores finitos y un daño de al menos cero. Desactivar el daño conserva los otros valores. No cambia cuándo desaparecen los objetos ni los proyectiles.

```calx
import calcite.{AbiError, GlobalCtx, World, WorldInfo}
import calcite.worlds.{void_damage_at}

fn suspend_void(ctx: GlobalCtx, world: World) ! AbiError {
    let rule = try ctx.world_void_damage(world)
    try ctx.world_set_void_damage(world, false, rule.amount, rule.offset)
}

fn base_damage(ctx: GlobalCtx, info: WorldInfo, y: f64) -> f32 ! AbiError {
    let rule = try ctx.world_void_damage(World { raw: info.world })
    return void_damage_at(rule, info, y)
}
```

### Relojes y líneas de tiempo {#clocks-and-timelines}

Usa `calcite.clocks` para preparar los archivos de un paquete de datos. Guarda el primer valor JSON en `data/market/world_clock/bell.json` y el segundo en `data/market/timeline/day.json`. El archivo del reloj contiene un objeto vacío. El servidor lleva la cuenta del tiempo. El último argumento de `add_marker` hace que `market:open` aparezca en las sugerencias de comandos.

```calx
import calcite.{AbiError}
import calcite.clocks.{Timeline, WorldClock}
import std.json.{Json}

pub fn market_day() -> (Json, Json) ! AbiError {
    let clock = WorldClock { id: "market:bell" }
    var day = Timeline { clock: clock.id.copy(), period_ticks: some(1200) }
    try day.add_marker("market:open", 100, true)
    try day.add_marker("market:close", 900)
    return (try clock.json(), try day.json())
}
```

`WorldClock.live` y `Timeline.live` leen los archivos de los paquetes seleccionados. Usa `Timeline.read` si ya tienes el JSON. Las claves de los marcadores deben ser únicas por reloj. Los marcadores deben ir antes del final del período, aunque el último fotograma clave de una pista puede coincidir con ese límite. Usa `period_ticks` con valor `none` para marcadores sin repetición. Pasa a `occurs_at` y `resolve_to` los ticks del reloj correspondiente. Usa `WorldState.time` solo para el reloj predeterminado del mundo. En un marcador periódico, `resolve_to` avanza un período completo.

Una vez cargado el paquete, pasa el segundo valor JSON de `market_day()` como `file`. `Timeline.sample` lee `market:bell` en este mundo aunque otro reloj sea el predeterminado. En el tick 100 el ejemplo devuelve 1300, el tick absoluto de la próxima apertura. Las pausas y los cambios de velocidad afectan al tiempo que falta para llegar a él.

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.clocks.{Timeline}
import std.json.{Json}

pub fn next_market_open(ctx: RegionCtx, world: World, file: Json) -> i64 ! AbiError {
    let day = try Timeline.read(file)
    let bell = try day.sample(ctx, world)
    return try day.resolve_to("market:open", bell.ticks)
}
```

En `RegionCtx`, `ServerCtx`, `GlobalCtx` o `LiveCtx`, `default_clock(ctx, world)` (ABI `world_clock`) devuelve `none` si el mundo carece de reloj predeterminado. `WorldClock.state` y `Timeline.sample` devuelven el error `not_found` si falta el reloj indicado. `ClockState` incluye `name`, los ticks enteros (`ticks`) y la fracción de tick (`fraction`). `is_default` identifica el reloj predeterminado y `own_clocks` indica si el mundo tiene su propio conjunto de relojes. `rate` es la velocidad configurada. `shown_rate()` devuelve cero si `paused` es verdadero o `advance_time` es falso.

Usa `PlayerSky.read(ctx, player)` (ABI `player_sky`) en `RegionCtx` para un jugador de la región, o en `ServerCtx` o `LiveCtx`. Incluye los ajustes ya aplicados y los cambios que esta función de retorno haya puesto en cola. `mode` y `ticks` solo permiten fijar o desplazar la hora del reloj predeterminado. `clock` contiene los valores que enviaría el servidor, o `none` si no hay reloj predeterminado. El cliente decide cómo mostrarlos. `weather` indica el clima asignado (`-1` sigue el del mundo) y `has_weather` indica si el mundo admite cambios de clima.

## Mirar un lugar antes de teletransportar {#looking-at-a-place-before-a-teleport}

`block_get` solo ve la región que llama. Estas ven cualquier mundo cargado, desde una región o desde la instancia global, así que un plugin puede encontrar un sitio seguro antes de teletransportar a alguien:

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `terrain_request(world, x, z)` | Pide al servidor que cargue el chunk con el bloque `x`, `z`, cuando la llamada termine con éxito. No se mueve a nadie. Pedir otra vez el mismo chunk no cuesta nada. Requiere `world_write`. | `budget_exceeded` cuando los plugins ya retienen entre todos `plugin-terrain-tickets` chunks (16 por defecto). `wrong_phase` durante la carga o en una llamada de servicio. |
| `terrain_request_batch(world, chunks)` | Pide de 1 a 16 chunks, incluidos los repetidos. El servidor acepta el lote entero o lo rechaza. La carga puede generar terreno. | `bad_argument` si la cantidad o alguna coordenada no es válida. `budget_exceeded` si los nuevos tickets o el lote superan el límite. |
| `terrain_top_y(world, x, z, heightmap)` | La Y por encima del bloque más alto de la columna. | `pending` hasta que el chunk está cargado del todo. `bad_argument` para los dos mapas de altura que solo tiene un chunk mientras se genera. |
| `terrain_block_get(world, pos)` | El estado de bloque que hay allí. | `pending` hasta que el chunk está cargado del todo. `bad_argument` por encima o por debajo del mundo. |

Pide en un tick y lee en uno posterior. Nunca esperes dentro de una llamada. El servidor suelta un chunk `plugin-terrain-ready-ticks` ticks después de cargarlo (100 por defecto). Ambos ajustes están en `calcite.properties`. X y Z van de -30.000.000 a 30.000.000, sin incluir 30.000.000.

A partir de la API 1.154, declara `world_write` y `events` y suscríbete primero a [`"terrain_result"`](events.md#world). Haz la petición durante un tick en una llamada de región, global o de servidor. Usa **coordenadas de chunk** entre `-1875000` y `1874999`, ambos incluidos, en los dos ejes. En `calcite.terrain`, `request` recibe una lista de pares de coordenadas de tipo `TerrainChunk`. `request_area` incluye ambas esquinas y recorre cada fila en orden creciente de X antes de avanzar en Z. Así pides los nueve chunks alrededor del origen.

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.terrain.{request_area}

pub fn request_square(ctx: RegionCtx, world: World) -> i64 ! AbiError {
    return try request_area(ctx, world, -1, -1, 1, 1)
}
```

Guarda el número positivo de la petición. Los tickets comparten el límite con `terrain_request`. Para un ticket nuevo, el servidor comprueba el terreno hasta 101 veces. Con el mundo en pausa, varias comprobaciones pueden tener el mismo número de tick. Por defecto se usa el tiempo restante del ticket. Pasa `renew: true` a `request` o `request_area` para reiniciar `plugin-terrain-ready-ticks` en los chunks listos. El plazo de carga no cambia. Si se supera el límite de tickets, no se renuevan. Los servidores anteriores devuelven `bad_argument` para esta opción. Puede haber hasta 8 lotes pendientes de entrega por plugin y 256 en todo el servidor. Si el mundo aún se está abriendo, la llamada devuelve `pending`. Si no se pudo abrir, devuelve `io_error`. El límite de tickets es de todo el servidor, así que un solo plugin puede agotarlo. Pide pocos chunks a la vez y vuelve a intentarlo tras `budget_exceeded`. Un chunk listo sigue cargado hasta que se entrega el resultado y, normalmente, 20 ticks más. Si el plugin se recarga antes, el resultado no llega y hay que pedirlo de nuevo.

Sin la suscripción, durante la carga o el apagado y en llamadas en vivo, de proveedor, de servicio o de sugerencias, recibes `wrong_phase`. Si el comando indica que falló, se descarta el lote aunque la petición ya haya devuelto un número.

## Bloques {#blocks}

Las escrituras reciben flags [`BlockUpdate`](../../../../../docs/plugins/api/types.md#blockupdate), como `setBlock` de vanilla. El valor habitual es `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`. Las escrituras requieren `world_write`.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `block_get(world, pos)` | El estado de bloque en una posición, del mundo tal como está mientras corre la llamada. En `sense` de `mob_ai` es tal como estaba antes de que se moviera ninguna entidad en este tick, en `act` tal como está al empezar el turno del mob, con lo que cambiaron los turnos anteriores, y en una llamada `combat` tal como está en el momento del golpe. Por encima y por debajo del mundo es `minecraft:void_air`. | `out_of_region` para otro mundo o una posición fuera de la región que llama. `not_found` donde su chunk no está cargado del todo. `stale_handle` para un mundo que no está cargado. `wrong_phase` en la llamada de un proveedor de permisos. |
| `block_set(world, pos, state, flags)` | Fija el estado de bloque en una posición, como `setBlock` de vanilla con `flags`, una vez que la llamada ha tenido éxito. Consulta [Cuándo se fijan los bloques](#when-blocks-are-set). | `bad_argument` para una posición por encima o por debajo del mundo, un estado que no existe o un flag desconocido. `out_of_region` para otro mundo o una posición fuera de la región que llama. `not_found` donde su chunk no está cargado del todo. `budget_exceeded` al pasar de 32.768 bloques en una llamada, incluidos los de sus servicios, o de 262.144 en el ámbito `server`. `stale_handle` para un mundo que no está cargado. `wrong_phase` en una llamada `mob_ai`, `combat` o `block_rules` o en la llamada de un proveedor de permisos. |
| `block_conditions(world, pos)` | Estado, bioma, temperatura, precipitación y regla de asfixia del bloque en esta posición. | `bad_argument`, `out_of_region`, `not_found`, `conflict`, `wrong_phase`, `stale_handle`, `unsupported`. |
| `block_decay_leaves(world, pos, state)` | Encola un tick natural para hojas no persistentes a distancia 7. Usa las comprobaciones, el presupuesto y el orden de `block_set`. El éxito solo confirma la puesta en cola. Se omiten los estados modificados, otros bloques, las hojas con soporte o persistentes y las posiciones protegidas. Se aplican las reglas y el botín habituales. Si se pide mientras los chunks reciben sus ticks aleatorios, se ejecuta después de ellos. | Lo mismo que `block_set`. |
| `blocks_read(world, box)` | Todos los estados de un `BlockBox`, con las dos esquinas incluidas, como `u32` en little-endian en orden Y, luego Z, luego X, de modo que X cambia más rápido. Como mucho 4.096 bloques, por ejemplo un cubo de 16 por 16 por 16. Cada bloque como lo lee `block_get`. | `bad_argument` para más de 4.096 bloques o un lado al revés. `out_of_region` para otro mundo o una caja que llega a un chunk fuera de la región que llama. `not_found`, sin leer nada, donde un chunk de la caja no está cargado del todo. `stale_handle` para un mundo que no está cargado. `wrong_phase` en la llamada de un proveedor de permisos. |
| `blocks_write(world, box, states, flags)` | Fija todos los estados de una caja, en el mismo orden, cada uno como lo fija `block_set`. Como mucho 4.096 bloques. | `bad_argument` para más de 4.096 bloques, un lado al revés o estados que no ocupan 4 bytes por bloque. Cualquier rechazo que `block_set` daría a uno de los bloques rechaza la caja entera, y no se fija nada. |
| `block_entity_nbt_read(world, pos)` | El NBT de una entidad de bloque, tal como lo muestra `/data get block`. | `out_of_region`, `not_found`. |
| `block_entity_nbt_merge(world, pos, nbt)` | Combina NBT con el de una entidad de bloque, como hace `/data merge block`, y la envía a los clientes. | `out_of_region`. `not_found` donde no hay ninguna entidad de bloque. `bad_layout` para unos bytes que no son una sola etiqueta NBT, `bad_argument` para una que no es un compuesto. `denied` sin `console` para los bloques cuyos datos vanilla solo deja cambiar a los operadores: bloques de comandos, atriles, carteles, carteles colgantes, spawners y spawners de desafío. `budget_exceeded` al pasar de 1 MiB. |
| `container_set_loot_table(world, pos, table, seed)` | Establece la tabla de botín aún sin generar y la semilla de un contenedor cargado de esta región, como `/data merge block`. Requiere `world_write`. Llámala después de `block_set` para preparar un contenedor recién colocado en la misma llamada. Cero usa la fuente aleatoria normal. | `bad_argument` si el ID no es válido o el bloque no admite una tabla de botín. |

### Bioma, clima y asfixia en un bloque {#biome-climate-and-suffocation-at-a-block}

Desde la API 1.144, `RegionCtx` y `ServerCtx` pueden leer [`BlockConditions`](api/types.md#blockconditions) de un chunk completamente cargado. `ChunkView.biome` toma una muestra cada cuatro bloques en cada eje. `block_conditions` lee el bioma determinado para las coordenadas exactas, incluidos los cambios de `fillbiome`. Una llamada de región ve el bloque actual hasta que se apliquen los cambios pendientes.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, RegistryEntry, World}

fn biome_name(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let here = try ctx.block_conditions(world, pos)
    return try ctx.id_name(RegistryEntry { raw: here.biome })
}
```

`temperature` tiene en cuenta el nivel del mar de este mundo. `downfall` puede valer cero aunque la consulta tenga éxito. Si faltan datos del clima, se obtiene `not_found`. `suffocating` sigue la regla actual del bloque, incluida la posición de la tapa de una caja de shulker. El daño también depende de la posición y la inmunidad de la entidad. Si una llamada de servidor recibe `conflict` tras una escritura, repite la consulta cuando el cambio surta efecto.

### Estandartes colocados {#placed-banners}

`placed_banner_layers` lee en orden la lista de `BannerLayer` de un estandarte colocado en el suelo o en una pared. Un estandarte sin dibujos devuelve una lista vacía. `set_placed_banner_layers` requiere `world_write` y solo sustituye los diseños. Pasa `[]` para borrarlos. Se conservan el nombre, el color de fondo y la orientación.

Antes de poner `block_entity_nbt_merge` en la cola, el SDK comprueba la lista completa si contiene capas. Usa el códec de objetos para validar también los diseños con nombre de los paquetes de datos. El inventario no cambia. El estandarte completo debe caber en el límite de lectura de 1 MiB. En una llamada de región sigues leyendo las capas anteriores hasta que termina correctamente. Otra sustitución puede sobrescribir la tuya. Un estandarte colocado con `block_set` se puede pintar a partir de la siguiente llamada. Si no hay entidad de bloque, obtienes `not_found`; si es de otro tipo, `bad_argument`. Si otro estandarte ocupa su lugar antes de la escritura, recibe los patrones.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.artwork.{BannerLayer, BannerPatternRef, placed_banner_layers, set_placed_banner_layers}

pub fn add_border(ctx: RegionCtx, world: World, pos: BlockPos) ! AbiError {
    var layers = try placed_banner_layers(ctx, world, pos)
    layers.push(BannerLayer { pattern: BannerPatternRef.Named("border"), color: "cyan" })
    try set_placed_banner_layers(ctx, world, pos, layers)
}
```

## Datos y caras de los bloques {#block-data-and-faces}

`BlockFace.relative` cuenta pasos en la cuadrícula y devuelve `none` si una coordenada se sale del rango. Solo las seis caras del bloque tienen un eje (`axis()`) y un identificador (`id()`). Este ejemplo llena de agua la escalera de roble situada sobre un bloque y conserva su forma y orientación.

```calx
import calcite.{AbiError, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockPos, RegionCtx, World}
import calcite.block_data.{BlockData}
import calcite.blocks.{BlockFace}

fn waterlog(ctx: RegionCtx, world: World, at: BlockPos) ! AbiError {
    let above = BlockFace.Up.relative(at) else return
    let stairs = try BlockData.at(ctx, world, above)
    let dry = try BlockData.parse(ctx, "oak_stairs[waterlogged=false]")
    if not stairs.matches(dry) { return }
    let wet = try stairs.with_property(ctx, "waterlogged", "true")
    try wet.place(ctx, world, above, BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_NEIGHBORS)
}
```

Con `BlockData.parse`, el servidor completa los valores predeterminados. `matches` solo comprueba las propiedades indicadas en el patrón. `merge` aplica solo esas propiedades y requiere un patrón leído con el analizador para el mismo tipo de bloque. `text(true)` omite los valores predeterminados que no especificaste. Un bloque leído del mundo, editado, combinado o transformado deja de ser un patrón: solo coincide con su estado exacto y `merge` lo rechaza. `transform` usa `blocks_transform` en un solo estado. Solo `place` modifica el mundo y, como `block_set`, requiere `world_write`.

## Faros {#beacons}

`Beacon.read` toma una sola instantánea en la región actual o en el servidor con `whole_world`. El menú y el pago quedan intactos. `tier` es el último nivel medido de la pirámide, de 0 a 4. Un faro recién cargado empieza en cero. Si se bloquea el haz, puede conservar el nivel anterior. `primary` y `secondary` contienen los valores de `BeaconPower` elegidos, aunque la pirámide haya perdido niveles. Si falta la entidad de bloque se obtiene `not_found` y si es de otro tipo, `bad_argument`.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.beacons.{Beacon}

pub fn beacon_label(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let beacon = try Beacon.read(ctx, world, pos)
    var label = "{beacon.tier}"
    for effect in beacon.pulse_effects() {
        label.push_str(" {effect.power.id()} {effect.amplifier + 1} ({effect.ticks})")
    }
    return label
}
```

`pulse_effects()` muestra qué efectos otorgaría un pulso. No indica si el haz está libre ni quién recibió un efecto. Con nivel cero o sin efecto primario, la lista está vacía. Solo se usa la segunda elección en el nivel cuatro. Repetir el efecto primario sube su `amplifier` de 0 a 1. Un efecto secundario distinto aparece después del primario. Cada efecto dura `ticks` ticks de juego. `Beacon.decode(bytes)` lee un solo compuesto guardado de tipo `minecraft:beacon` de hasta 1 MiB. Los poderes ausentes o no admitidos dan `none`. Si falta `Levels`, se usa cero. Un nivel con formato o valor incorrecto da `bad_layout`.

## Estado guardado de las máquinas {#saved-machine-state}

`Machine.read` lee una vez los datos guardados de una entidad de bloque en esta región o en el servidor con `whole_world`. El menú y el inventario quedan intactos.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.machines.{FurnaceProgress, Machine}

pub fn furnace_progress(ctx: RegionCtx, world: World, pos: BlockPos) -> FurnaceProgress? ! AbiError {
    let Machine.Furnace(furnace) = try Machine.read(ctx, world, pos) else return none
    return some(furnace.progress)
}
```

- `Furnace` abarca hornos, altos hornos y ahumadores. `progress` contiene los ticks de combustible restantes, los de cocción transcurridos y ambos totales. `fuel_speed` corresponde al combustible actual. `recipes_used` guarda los usos por ID de receta hasta que se retira el resultado. Un cero guardado se distingue de una clave ausente.
- `HopperState.cooldown` retrasa las transferencias mientras sea positivo. Una tolva nueva puede tener −1. `Crafter` indica los ticks de animación restantes, el estado de activación y qué casillas de las nueve están deshabilitadas, por filas. Solo el valor 1 activa `triggered`. Los índices repetidos o fuera de rango en `disabled_slots` no tienen efecto. Las ranuras ocupadas siguen habilitadas.
- `Jukebox` guarda el ID del disco y la posición en la lista de reproducción (−1 si falta). `elapsed` es el número de ticks guardado. El cero indica el inicio de la canción. Al parar, el disco puede quedarse sin temporizador. Si no hay disco, se ignora `ticks_since_song_started`.
- `Hive` incluye a todos los ocupantes guardados de una colmena o un nido, sus ID de entidad y tiempos, y la posición opcional de la flor. La estancia mínima por sí sola no predice cuándo saldrá una abeja. `flower_pos` admite una lista o un arreglo de números.

`Machine.decode(bytes)` lee un compuesto NBT guardado de hasta 1 MiB. Una entidad de bloque no admitida produce `bad_argument`, los campos incorrectos producen `bad_layout` y el exceso de tamaño produce `budget_exceeded`. Las versiones posteriores pueden añadir más variantes de `Machine`.

## Cómo es un bloque {#what-a-block-is-like}

Estas dicen cómo es un estado de bloque dondequiera que se coloque, tanto para los bloques de vanilla como para los de los plugins. Llegaron con la API 1.39, no necesitan ningún mundo ni ninguna capacidad y funcionan en todos los ámbitos una vez cargados los plugins. Solo una llamada de almacenamiento, las operaciones `init` y `shutdown` de un proveedor de generación del mundo y los manejadores de los [eventos de registro de acciones](events.md#blocks-items-and-inventories) reciben `wrong_phase`.

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `block_info(state)` | Un [`BlockInfo`](api/types.md#blockinfo): el bloque, su dureza y su resistencia a explosiones, la luz que emite y la que quita, su fluido y su entidad de bloque, cómo arde, sus caras firmes, qué le hace un pistón, el objeto que lo coloca, cuánto resbala, su color en un mapa y bits `BLOCK_FLAG_` como sólido, reemplazable, que cae o que necesita herramienta. | `bad_argument` para un número que no es un estado. `wrong_phase` durante la carga. |
| `block_shape(state, kind)` | Las cajas de su colisión, con `BLOCK_SHAPE_KIND_COLLISION`, o del contorno al que apunta un jugador, con `BLOCK_SHAPE_KIND_OUTLINE`. 48 bytes cada una, y ninguna para una forma vacía. | Lo mismo, y `bad_argument` para otro tipo de forma. |
| `block_traits(state)` | Desde la API 1.176, lo que un bloque le pide a un pistón, sus sonidos y qué caras sostienen un farol o un raíl. | Lo mismo que `block_info`, y `wrong_phase` hasta que se leen los paquetes de datos. |

`calcite.blocks` lee las respuestas por ti. `breakable`, `burns`, `waterlogged`, `pushable`, `has(info, flags)` y `sturdy(info, face)` reciben un `BlockInfo`. `collision(ctx, state)` y `outline(ctx, state)` dan una lista de `ShapeBox`, y `top(boxes)`, hasta qué altura llegan.

El fuego y la lava son preguntas distintas. `catches_fire(info)` dice si el fuego puede propagarse a un bloque, y `burns_away(info)`, si puede destruirlo. A un bloque anegado no le ocurre ninguna de las dos cosas. `lit_by_lava(info)` dice si la lava cercana puede prenderle fuego. La lava prende un cofre, al que el fuego no se propaga, pero no una bala de heno, que sí arde.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.blocks.{breakable, collision, top}

fn drills(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    let state = try ctx.block_get(world, pos)
    let info = try ctx.block_info(state)
    return breakable(info) and info.hardness <= 1.5f32
}

// How high someone stands on the block there, none for one they'd fall through.
fn floor_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f64? ! AbiError {
    let high = top(try collision(ctx, try ctx.block_get(world, pos))) else return none
    return some(f64(pos.y) + high)
}
```

`BlockTraits.read(ctx, state)` lee `block_info` y `block_traits` a la vez. `reaction` es lo que el bloque le pide a un pistón e `info.push` lo que un pistón hace con él. Un cofre no pide nada especial y aun así no se mueve, por su entidad de bloque. `supports(face, support)` dice si una cara sostiene una palanca, un farol o un raíl. `sounds` tiene los sonidos del bloque según los paquetes de datos cargados.

La forma es la del propio bloque, sin contar nada de lo que lo rodea. En el mundo, las flores, el bambú, la espeleotema puntiaguda y algunos más quedan algo descentrados, y las cajas de shulker, los pistones en movimiento, los andamios y la nieve polvo cambian de forma según lo que contienen o quién pregunta. Para la forma que tiene en su lugar, consulta [Un bloque en su sitio](#a-block-where-it-stands).

La primera de estas llamadas hace que el servidor calcule todos los estados, una sola vez. Ese tiempo no cuenta para el presupuesto de tick de ningún plugin.

### Nombres de bloques {#block-names}

`block_name(ctx, state)`, de `calcite.item_names`, da el nombre con el que los jugadores conocen un bloque, como un texto que cada cliente muestra en su idioma. Necesita la API 1.176.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_names.{block_name}
import calcite.kit.{to_bytes}

pub fn show_block(ctx: RegionCtx, player: Player, state: u32) ! AbiError {
    try ctx.player_send(player, to_bytes(try block_name(ctx, state)), true)
}
```

No construyas la clave de traducción a partir del ID del bloque. Una antorcha, un cartel, una cabeza o un estandarte en una pared lleva el nombre del que está de pie, y los clientes no tienen ningún texto para un estandarte de pared. [`id_translation_key`](api/id.md#id_translation_key) da la clave correcta de un bloque, un objeto o un tipo de entidad.

El bloque de un plugin recibe una clave en el espacio de nombres del plugin, `block.smith.deco.lamp` para `smith:deco/lamp`, que tu paquete de recursos puede traducir. Sin traducción, los jugadores ven la ruta con mayúsculas iniciales, `Deco Lamp`.

### Puntos de interés {#points-of-interest}

Desde la API 1.120, `point_of_interest(ctx, state)` de `calcite.blocks` devuelve un `PointOfInterest` o `none`. En la cabecera de una cama roja, `kind` vale `minecraft:home`. Los pies de la cama y las camas de paja carecen de punto de interés. El bloque de un plugin no tiene ninguno por ahora, tenga lo que tenga su plantilla. Las versiones posteriores pueden permitirlo.

Para una campana, `kind` vale `minecraft:meeting`, `max_tickets` vale 32 y `valid_range` es de 6 bloques. El límite se mantiene aunque las criaturas ocupen plazas. Una colmena tiene un punto de interés con límite cero. La función convierte `not_found` de `block_poi(state)` en `none` y propaga los demás errores. Como `block_info`, no requiere un mundo ni permisos.

### Altura del fluido {#fluid-height}

`FluidState.of(info)` lee un `BlockInfo` sin llamar al servidor. En un bloque seco, `entry` vale `none` y `amount` vale 0. Tanto una fuente (`source`) como un fluido que cae tienen una cantidad de 8. Usa `is_falling()` para comprobar si el fluido cae.

`own_height()` expresa la cantidad en novenos de bloque. `height(above)` devuelve 1 si el bloque justo encima contiene el mismo fluido. En los demás casos devuelve la altura propia del fluido en el bloque. La fuente y sus estados en movimiento comparten una entrada del registro. El agua de un bloque anegado también cuenta como agua.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, STATUS_BAD_ARGUMENT, World}
import calcite.blocks.{BlockFace, FluidState}

pub fn fluid_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f32 ! AbiError {
    let here = FluidState.of(try ctx.block_info(try ctx.block_get(world, pos)))
    if here.entry == none { return 0.0f32 }
    let up = BlockFace.Up.relative(pos) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    let above = FluidState.of(try ctx.block_info(try ctx.block_get(world, up)))
    return here.height(above)
}
```

### Corriente de un fluido {#fluid-current}

Desde la API 1.119, `block_fluid_current(world, pos, state)` da la dirección en la que fluye un fluido en un lugar, que es hacia donde empuja a las entidades. Es un vector de longitud 1, o cero si el bloque está seco o el fluido está quieto, y no dice nada de la fuerza del empuje. Pasa el resultado de `block_get` para la corriente actual, u otro estado para probarlo. Un borde puede desviar la corriente y una pared puede dirigir hacia abajo el agua que cae.

Solo cuentan los vecinos cuyos cambios ya se aplicaron. En el ámbito del servidor, `block_get` muestra un bloque que la llamada acaba de poner, pero la corriente sigue siendo la de antes.

Devuelve `bad_argument` para un estado o una altura no válidos, `out_of_region` si se cruza el límite de una región, `not_found` si un chunk vecino no está cargado o se está descargando, y `wrong_phase` en la llamada de un proveedor o en una comprobación de permisos.

### Un bloque en su sitio {#a-block-where-it-stands}

Desde la API 1.176, estas llamadas leen un bloque en su posición, en una región o en el ámbito del servidor. Nunca cargan un chunk ni toman por aire uno que falta. En una comprobación de permisos o una llamada de `mob_ai` devuelven `wrong_phase`.

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `block_shape_at(world, pos, state, kind)` | Las cajas que tendría `state` ahí, en el formato de `block_shape`. Las flores quedan descentradas y una caja de shulker está tan abierta como la de ahí. | `bad_argument` para un estado, un tipo o una altura que no existe. `not_found` si el chunk no está completo o se está descargando. `out_of_region` fuera de la región que llama. |
| `block_ray(world, pos, from, to, blocks, fluids)` | Dónde toca una línea este único bloque y su fluido, primero lo más cercano, y por qué lado. Los bloques que haya en medio no la detienen. | Lo mismo, y `conflict` para un bloque que esta llamada del servidor acaba de poner. |
| `block_signals(world, pos)` | Las señales de redstone en sus seis lados, como [`BlockSignals`](api/types.md#blocksignals). | `not_found` u `out_of_region` para cualquier chunk a 3 bloques o menos. `conflict` donde las `block_rules` de un plugin deciden la energía cercana. |
| `block_check(world, pos, state)` | Bits de [`BlockCheck`](api/types.md#blockcheck): si `state` podría mantenerse ahí y si asfixiaría a alguien. | `not_found` u `out_of_region` para cualquier chunk a 1 bloque o menos. |

```calx
import calcite.{AbiError, BlockPos, LIVE_CLIP_OUTLINE, LiveRayHit, RegionCtx, Vec3, World}
import calcite.placed_blocks.{Signals, fit, passable}
import calcite.rays.{Ray}

pub fn has_room(ctx: RegionCtx, world: World, pos: BlockPos, state: u32) -> bool ! AbiError {
    return (try passable(ctx, world, pos)) and (try fit(ctx, world, pos, state)).survives
}

pub fn looked_at(ctx: RegionCtx, world: World, eye: Vec3, look: Vec3) -> LiveRayHit? ! AbiError {
    var ray = try Ray.directed(eye, look, 5.0)
    ray.blocks = LIVE_CLIP_OUTLINE
    return try ray.first_loaded(ctx, world, |_hit| true)
}

pub fn would_light(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    return (try Signals.read(ctx, world, pos)).powered()
}
```

`passable` se guía por la colisión y `bounding_box` por el contorno. Una puerta de valla abierta tiene caja, pero no detiene a nadie. `collision_at` y `outline_at` dan todas las cajas en coordenadas del mundo.

Para cada lado, `Signals` tiene lo que el bloque de ahí le da a este (`received`), la energía que le da directamente (`direct`), lo que este da hacia ese lado (`given`) y la energía del polvo de ahí (`dust`). `power()` es el polvo más fuerte que le da una señal, o 15 si solo se la da otra cosa. Los bloques puestos antes en la misma llamada aún no cuentan, tampoco para `block_check`.

`Ray.on_block` comprueba un bloque. `Ray.first_loaded` recorre como máximo `limit` bloques, 256 por defecto, y falla en el primero que no puede leer, así que un impacto nunca queda detrás de un hueco. Una línea que cruza más de `limit` bloques falla con `bad_argument` antes de leer ninguno. Las instancias live usan `Ray.first_block` y `Signals.live` en su lugar. En el ámbito del servidor, el rayo atraviesa los bloques que se han quitado en esta llamada. Si la llamada ha puesto un bloque distinto de aire, la búsqueda se detiene en él con `conflict` hasta que se aplique el cambio.

## Leer carteles {#reading-signs}

`Sign.read(ctx, world, pos)` lee un cartel normal o colgante ya cargado en esta región. En el ámbito del servidor requiere `whole_world`. `Sign.decode(ctx, bytes)` lee una sola etiqueta compuesta guardada de hasta 1 MiB en cualquier `Ctx`. La instantánea incluye `hanging`, `waxed` y `allow_op_features`. Tanto el anverso `front` como el reverso `back` indican el tinte `color`, el brillo `glowing`, las cuatro líneas de `messages` y, si existen, las de `filtered_messages`. Cada línea conserva el componente original `component` y el texto sin formato `plain`.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.kit.{Event}
import calcite.signs.{SignView}

pub fn filtered_first_line(ctx: RegionCtx, e: Event) -> String? ! AbiError {
    let side = (try SignView.for_command(ctx, e)) else return none
    return some(side.filtered_lines[0].copy())
}
```

En `player_sign_command`, `SignView.for_command` vuelve a leer la cara pulsada antes de cada comando. Un comando anterior puede haber cambiado el cartel. Si lo ha eliminado, la llamada devuelve `none` y los demás comandos aún pueden ejecutarse. El evento omite la preferencia de filtrado del jugador. Los indicadores guardados no conceden permisos. Para cambiar el comando sigue haciendo falta `console`.

`Sign.filtered_side(front)` da la misma vista a partir de una instantánea. `filtered_lines` siempre contiene cuatro líneas. `has_filtered_copy` solo es verdadero si esta cara tiene una lista `filtered_messages` válida. Si falta la lista o tiene un formato incorrecto, las cuatro líneas se toman de `messages` de esa misma cara.

## Hogueras {#campfires}

`Campfire.read` lee una sola vez una hoguera normal o de almas en la región actual o en el servidor con `whole_world`. El códec de objetos comprueba cada pila. Usa `slots` para consultar las cuatro posiciones o `slot(index)` para validar un índice de 0 a 3. Una posición vacía tiene `item == none` y puede conservar los ticks de `elapsed` y `total`. Editar un `ItemEdit` de la instantánea deja el bloque intacto.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.campfires.{Campfire}

pub fn cooking(ctx: RegionCtx, world: World, pos: BlockPos, index: i32) -> String? ! AbiError {
    let fire = try Campfire.read(ctx, world, pos)
    let part = try fire.slot(index)
    let stack = part.item else return none
    return some("{stack.item_id()} {part.elapsed}/{part.total}")
}
```

`Campfire.decode(ctx, bytes)` acepta un solo compuesto guardado de tipo `minecraft:campfire` de hasta 1 MiB. `Items` puede faltar o tener huecos. Cada pila requiere un `Slot` distinto de tipo byte entre 0 y 3. Los valores que falten en `CookingTimes` o `CookingTotalTimes` empiezan en cero. Solo cuentan los cuatro primeros enteros de cada arreglo. Otro tipo de entidad de bloque produce `bad_argument`. Los errores de formato en posiciones o tiempos producen `bad_layout`. Se propagan los errores del bloque y de los objetos.

## Soportes para pociones {#brewing-stands}

`BrewingStand.read(ctx, world, pos)` lee de una vez los cuatro contadores del menú en la región actual o en el servidor con `whole_world`. El primer par muestra el tiempo restante y el total en ticks. El segundo indica las cargas restantes y el total que aportó la última recarga. En la ranura de combustible aún puede haber un objeto sin usar.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.brewing_stands.{BrewingStand}
import calcite.kit.{Event}

pub fn brew_status(ctx: RegionCtx, event: Event) -> String ! AbiError {
    let stand = try BrewingStand.from_event(ctx, event)
    return "{stand.ticks_left}/{stand.total_ticks} {stand.fuel}/{stand.total_fuel}"
}
```

En `brew_start` el soporte ya ha gastado una carga. Los cambios en la duración propuesta se aplican al terminar los manejadores. En `brew` queda un tick, antes de cualquier recarga de ese tick y del consumo del ingrediente.

`BrewingStand.decode(bytes)` acepta un único compuesto guardado de `minecraft:brewing_stand` de hasta 1 MiB. Si faltan valores de `ticks_left` (`BrewTime`), `total_ticks` (`total_brew_time`), `fuel` (`Fuel`) o `total_fuel`, se usan 0, 400, 0 y 20 respectivamente. Un soporte nuevo guarda 0 en los dos totales hasta su primera poción y su primera recarga, así que compruébalos antes de dividir. Un contador no numérico da `bad_layout` y otra entidad de bloque da `bad_argument`.

## Cuándo se fijan los bloques {#when-blocks-are-set}

Las escrituras de una llamada no se fijan mientras corre. El host comprueba cada una cuando la llamada la hace y la guarda con la llamada. Solo una llamada que tiene éxito fija sus bloques: una que devuelve un error, falla o se queda sin tiempo no fija ninguno, mientras que una llamada anterior en el mismo paso sigue fijando los suyos.

Los bloques se fijan cuando termina el paso que hizo la llamada. Un paso es un comando, un paquete y los eventos que desencadena, la respuesta a una sugerencia, la salida de un jugador, o el tick de un bloque o una entidad. La entrada de un jugador es un paso propio cuando entra al juego. Un tick ejecuta los callbacks de sus jugadores en tres pasos, en este orden: la E/S terminada, los mensajes entregados al empezar el tick, las entradas cuyos callbacks aún no se ejecutaron y `tick_start`; el tick global con sus mensajes y tareas globales; y luego los demás mensajes y tareas que vencen en ese tick. Un paso posterior ve los bloques que fijó uno anterior, pero una tarea no ve los bloques que fijó otra tarea que vence en el mismo paso. Los bloques se fijan en el orden en que las llamadas los hicieron, después de lo que el paso puso en cola antes que ellos. Lo que desencadena fijarlos viene después, ronda a ronda: actualizaciones de vecinos, callbacks de bloques y las escrituras que estos hacen. Una cadena de más de 512 rondas se detiene ahí, y el servidor registra cuántos bloques se saltó. Fijar un bloque y el callback que desencadena ocupan una ronda cada uno, así que un callback que fija un bloque que vuelve a llamarlo se repite unas 256 veces.

Los manejadores de `tick_end` forman un paso aparte después de procesar los mundos y las conexiones. Las escrituras en cola se aplican juntas al terminar el manejador global.

Lo que los manejadores de un evento sobre un bloque hacen con los bloques ya está hecho cuando el servidor continúa con el evento. Son `block_break`, `explosion_blocks`, `sign_change`, `player_interact_block`, `player_hit_block`, `bucket_use` y `block_harvest`. Si un manejador de `block_break` coloca otro bloque en lugar del que se rompe, es ese el que se rompe y suelta sus objetos. Si coloca aire, no cae nada.

Así que ni la llamada ni los manejadores que vienen después en el mismo paso leen sus escrituras: `block_get` justo después de `block_set` da el estado anterior. El host no puede mostrar una escritura antes de fijarla, porque lo que deja `setBlock` puede diferir del estado pedido. La arena fijada en el aire cae, una antorcha sin nada debajo salta, y el `onPlace` de un bloque puede cambiarlo. Fijar los bloques solo después de que la llamada tenga éxito también significa que una llamada que falla a medias deja el mundo como estaba.

## Spawners de desafío y bóvedas {#trial-spawners-and-vaults}

`TrialSpawner.read` y `Vault.read` leen cada uno un bloque cargado y su entidad de bloque guardada en la región actual o en el servidor con `whole_world`. El bloque aporta `phase` y `ominous`. Las instantáneas solo contienen estos valores, los tiempos y los alcances. Se omiten las listas de jugadores y las recompensas.

`cooldown_ends_at`, `next_mob_spawns_at` y `state_updating_resumes_at` de la bóveda son ticks absolutos de juego. Cero indica que no hay plazo. Pasa el mismo valor de `server_tick()` a `ticks_until` para todos los plazos. Si el plazo ya venció, devuelve cero. La fecha por sí sola no permite predecir una aparición ni una recompensa.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.trials.{TrialPhase, TrialSpawner, Vault, ticks_until}

pub fn timers(ctx: RegionCtx, world: World, spawner: BlockPos, vault: BlockPos) -> (i64, i64) ! AbiError {
    let trial = try TrialSpawner.read(ctx, world, spawner)
    let lock = try Vault.read(ctx, world, vault)
    let now = try ctx.server_tick()
    let cooldown = if trial.phase == TrialPhase.Cooldown { ticks_until(now, trial.cooldown_ends_at) } else { 0i64 }
    return (cooldown, ticks_until(now, lock.state_updating_resumes_at))
}
```

En el spawner, `target_cooldown_length` vale 36 000 ticks y `required_player_range` 14 bloques (1–128) de forma predeterminada. En la bóveda, `activation_range` y `deactivation_range` valen 4 y 4,5 bloques. Para `decode(state, bytes)` usa los `BlockData` correspondientes y la etiqueta guardada completa del mismo tick, de hasta 1 MiB. Si los tipos no coinciden se obtiene `bad_argument`. Los tiempos o alcances no válidos dan `bad_layout`.

### Ajustes del spawner {#spawner-settings}

Usa `calcite.spawners` para editar una instantánea. `SpawnerSettings.read` lee un spawner de criaturas. `decode(bytes)` espera la etiqueta guardada completa con el ID `minecraft:mob_spawner`. Un retraso de `-1` solicita un nuevo sorteo. Un alcance de jugador de `0` impide la activación y un valor negativo omite la comprobación de distancia.

`TrialSettings.read` mantiene separados `normal` y `ominous`. `TrialConfig.Named` conserva la clave del registro. `TrialConfig.Inline` contiene las reglas de aparición y las recompensas con sus pesos. `targets(additional_players)` redondea hacia abajo después de contar a los jugadores que se suman al primero. El ejemplo prepara un cambio solo para la configuración ominosa incluida directamente.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.spawners.{TrialConfig, TrialSettings}

pub fn wave_delay(ctx: RegionCtx, world: World, pos: BlockPos) -> List<u8>? ! AbiError {
    var settings = try TrialSettings.read(ctx, world, pos)
    let TrialConfig.Inline(current) = settings.ominous.copy() else return none
    var wave = current
    wave.ticks_between_spawn = 80
    settings.ominous = TrialConfig.Inline(wave)
    return some(try settings.patch())
}
```

Al leer se comprueban los tipos de los campos para que puedas corregir valores guardados inusuales. `patch()` valida y devuelve solo los campos que difieren de la lectura original. Si nada cambió, devuelve una etiqueta compuesta vacía. Una lista modificada sustituye a la lista completa y conserva los campos adicionales de las entradas que mantengas.

Llama a `block_entity_nbt_merge` en la misma función de retorno y sobre el bloque que leíste. Así pones el cambio en cola. Necesitas tanto `world_write` como `console`. El servidor comprueba el bloque y aplica sus propias reglas de guardado. Vuelve a leer el bloque después de cada combinación antes de editarlo de nuevo.

En ambos tipos de spawner, cambiar `potentials` conserva la criatura ya elegida. La combinación no puede borrar claves. Si al sustituir `next_spawn` en un spawner de criaturas se perderían reglas, equipamiento u otros datos, `patch()` devuelve `bad_argument`. Sustituye `potentials` y establece `delay = -1` para que se haga otro sorteo al activarse. `SpawnPotential.of` valida la sintaxis del ID sin buscar la criatura. En los spawners de desafío, el tiempo de recarga y el alcance de detección de jugadores son de solo lectura.

## Restaurar cambios {#restoring-changes}

La API 1.5 añade `world_restore(world, plan)`, que deshace un grupo de cambios relacionados, como un cofre roto, los objetos que soltó y lo que los jugadores recogieron de ellos. Solo los cambia si los bloques, los objetos y las ranuras siguen teniendo lo que el plan espera. Si no, informa de un conflicto y no cambia nada.

Para una [recuperación con comprobación del estado](inventories.md#inventory-recovery), combina `Recovery.world` con `Recovery.set_block`, `Recovery.held` con `Recovery.set_held` o `Recovery.entity` con `Recovery.invert_entity`. Pasa la instantánea completa. El servidor puede rechazar destinos sin cargar o una operación inversa insegura. Comprueba `status` y `durability` en cada recibo de bloque. Las filas de mundos distintos se confirman por separado.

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
- Una ranura entra en conflicto si su jugador no está conectado (`offline`), o si la ranura no tiene `expect` (`changed`). Un UUID de jugador duplicado da `ambiguous`.

Si algo entra en conflicto, el servidor no cambia nada. Si no, recupera los objetos, fija las ranuras y después fija los bloques en orden, cada uno con su `entity`. Solo cuando todos están fijados, y si los `flags` tienen `BLOCK_UPDATE_NEIGHBORS`, se avisa a sus vecinos, en el mismo orden, para que la desaparición de un bloque no rompa otro que el plan fija, como la base de un pistón después de su cabeza. Las actualizaciones de forma siguen ocurriendo al fijar cada bloque, así que un plan que quita un bloque y lo que se apoya en él debe enumerar primero lo que se apoya. En ambos casos cada manejador de `"world_restore_result"` del plugin recibe un `record` una vez, un tick después el manejador para el que al presupuesto del plugin no le quedaba tiempo, con:

| Clave | Contiene |
| --- | --- |
| `schema` | Int 1. |
| `key` | El `key` del plan, si tenía uno. |
| `tick`, `time` | El tick del servidor y la hora Unix en milisegundos. |
| `world` | El ID de la dimensión. Se omite si el mundo se descargó. |
| `outcome` | `"applied"` o `"conflict"`. |
| `status` | Desde 1.192, `applied`, `partial`, `failed` o `conflict`. El campo anterior `outcome` puede seguir indicando `applied` cuando fallan filas. |
| `entries`, `failed_count`, `complete` | Entradas totales y entradas sin éxito, ambas de tipo Int. `complete` vale Byte 1 solo si todo se aplicó. |
| `conflicts` | Un compuesto por conflicto: `kind` (`"block"`, `"item"`, `"slot"` o `"world"`), `index` (su lugar en la lista del plan), `reason` (`"unloaded"`, `"changed"`, `"missing"`, `"offline"`, `"ambiguous"`, `"no_block_entity"` o `"guarded"`) y, para `changed`, `found`: el estado como texto, o la entidad de bloque, la pila o la ranura encontradas, un compuesto vacío si no hay nada. Vacío cuando se aplicó. |
| `op` | Cuando se aplicó, el número de acción local de la sesión, del mismo contador que el `op` de los registros. |
| `failed` | Cuando se aplicó, un compuesto por cada entrada que no surtió efecto, con `kind`, `index` y `reason` `"failed"` o `"not_applied"`: un objeto cuya cantidad no se pudo fijar, o un bloque que no era su `state` una vez fijados todos, como una dinamita que se enciende al colocarse, o cuyo `entity` no se cargó o perdió una pila que daba, como una en una ranura que el contenedor no tiene. Falta cuando todas las entradas surtieron efecto. Si falla la retirada de objetos, las filas omitidas llevan el motivo `not_applied`. |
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
    let Tag.String(status) = record.find("status") else return
    let Tag.Byte(complete) = record.find("complete") else return
    let Tag.Int(failures) = record.find("failed_count") else return
    let request: i64? = e.get("request")
    try ctx.log(LOG_LEVEL_INFO, "Restore {request ?? 0} {status}, complete={complete}, failed={failures}")
}
```

## Proteger, registrar y editar un mundo {#protect-log-and-edit-a-world}

La API 1.11 da llamadas propias a la protección de regiones, el registro de cambios y las ediciones grandes. `calcite.world_tools` las ofrece con tipos. Pide `action_audit` para leer los cambios y `world_write` para lo demás. Las llamadas directas son `world_changes_watch`, `world_changes_read`, `world_guards_set`, `world_guards_read`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_feature_preview`, `world_copy`.

`set_guards` sustituye las cajas que este plugin protege en un mundo. El servidor las aplica por sí mismo, sin llamar al plugin, a explosiones, fuego, fluidos, pistones, criaturas, crecimiento y las demás causas de [`world_guards_set`](api/world.md#world_guards_set). Usa `deny_from_outside` para detener el agua o un pistón en el límite sin afectar a los de dentro. Si varias cajas se solapan, vale la de mayor prioridad que mencione la causa. Las cajas sobreviven a una recarga y a un fallo que desactive el plugin, así que vuelve a fijarlas solo cuando cambien. Se guardan con el mundo, así que valen desde el primer tick tras un reinicio, y las de un plugin ausente esperan a que vuelva. Si el archivo donde están, `data/calcite/guards.dat` en la carpeta de la dimensión, se daña, no protegen nada hasta que el plugin las vuelva a fijar. El registro del servidor indica entonces el mundo, y el archivo se conserva como `guards.dat_old`.

Las mismas cajas impiden a los jugadores romper, construir, abrir contenedores, usar puertas, dañar animales y las demás acciones, de `ACT_BREAK` a `ACT_WARP`; `all_player_acts` reúne las habituales. `members` elige cuál de las listas dadas a `set_guards` puede hacerlas, `exempt` enumera jugadores a los que ninguna caja rechaza, `message`, de 65.535 bytes como máximo, se muestra a quien es rechazado y `corners` recorta la caja a un polígono.

Las cajas también pueden impedir entrar (`ACT_ENTER`) y salir (`ACT_LEAVE`), soltar y recoger objetos, las perlas de ender y la fruta coral y, con `all_commanded`, lo que cambian los comandos y otros plugins. Las cajas de un plugin nunca lo detienen a él, y se permite el comando o la edición hechos para un miembro. Eso incluye las entidades que añaden, cambian o quitan, como hacen `/summon` y `/kill`. `ACT_ARRIVE` rechaza llegar por el teletransporte de un comando, al entrar al servidor o al reaparecer, y quien fuera a entrar o reaparecer allí va al punto de aparición del mundo. `ACT_HEAL` y `ACT_HUNGER` detienen la curación natural y el hambre, también para los miembros. Con `mobs`, lo que una caja dice de la aparición se refiere solo a esos tipos de entidad. Da un `tag` a una caja y `"player_boxes_changed"` avisa a este plugin cuando un jugador entra o sale, vaya como vaya. Para decidir tú una acción concreta, cancela `"block_break"`, `"block_place"`, `"player_interact_block"`, `"player_interact_entity"` o [`"player_attack_entity"`](events.md).

Desde la API 1.40, una caja puede tratar solo de algunas cosas. `types` nombra bloques, tipos de entidad y objetos, o etiquetas de ellos después de un `#`, también las del propio plugin, y todo lo que dice la caja se refiere entonces a esas cosas o, con `all_but`, a todo lo demás. Las cajas de menor prioridad deciden el resto. Así, una parcela que impide construir puede dejar que cualquiera ponga antorchas, con una segunda caja encima, que `Guard.about` crea a partir de la primera. Lo que hace un mob o una explosión se juzga por la entidad que hay detrás. Lo que hace el mundo, por el bloque que crece, se propaga, se descompone o se derrite, o por aquello en lo que se convierte su lugar. Lo que un jugador usa para construir, coloca o cambia se juzga por el objeto y por el bloque o la entidad, y basta con que uno de ellos esté en `types`. Donde el objeto no interviene, como al ajustar un repetidor, girar lo que hay en un marco o sentarse en un cojín, cuenta solo el bloque o la entidad, y lo mismo al romper, golpear, abrir y usar. Una lista vacía no trata de nada. `all_typed` tiene las causas que una caja así puede nombrar, y `set_guards` falla con `bad_argument` para cualquier otra. Un nombre que el servidor no tiene no trata de nada, y una etiqueta sigue a `/reload`.

Usa `types` para proteger a las criaturas de un plugin de los ataques de jugadores. Como en 1.0, las cajas sin `types` siguen protegiendo los objetos con `pickable` de golpes directos y proyectiles mediante `ACT_BREAK` y `ACT_PLACED_HURT`. Las etiquetas y los nombres como `:bat` solo funcionan en `types`. La lista antigua `mobs` sigue usando ID de tipos de entidad solo para la aparición de criaturas. Solo las listas usadas por `types` cuentan para el límite de 65.536 nombres por llamada, y cada lista compartida cuenta una sola vez.

Algunas de las flags que suele tener un plugin de regiones, como cajas:

| Flag | Causa | `types` |
| --- | --- | --- |
| `enderman-grief` | `CAUSE_MOB` | `minecraft:enderman` |
| `snowman-trails` | `CAUSE_MOB` | `minecraft:snow_golem` |
| `snow-fall` | `CAUSE_FREEZE` | `minecraft:snow`, `minecraft:powder_snow_cauldron` |
| `ice-form` | `CAUSE_FREEZE` | `minecraft:ice` |
| `leaf-decay` | `CAUSE_DECAY` | `#minecraft:leaves` |
| `crop-growth` | `CAUSE_GROWTH` | `#minecraft:crops` |
| `sleep` | `ACT_USE` | `#minecraft:beds` |
| `lighter` | `ACT_BUILD` | `minecraft:flint_and_steel`, `minecraft:fire_charge` |
| `item-frame-rotation` | `ACT_BUILD` | `minecraft:item_frame`, `minecraft:glow_item_frame` |
| `enderpearl` | `ACT_WARP` | `minecraft:ender_pearl` |
| `chorus-fruit-teleport` | `ACT_WARP` | `minecraft:chorus_fruit` |

A una caja se le pregunta por el bloque que un jugador rompe o coloca, con su otra mitad, y no por lo que va con él. Una que conserva carteles, antorchas o raíles deja que alguien pique el bloque en el que están, lo que los suelta, y una que conserva la hierba corta, la nieve o el agua deja construir en ellas. Nombra también aquello sobre lo que están, o cancela `"block_break"` y `"block_place"`. No se vuelve a preguntar por lo que otro plugin haga de un bloque en `"block_place"`. Encender un creeper es `ACT_USE_ENTITY`, sobre el creeper, así que `lighter` no lo impide. Los gólems y los withers son la excepción: si una caja rechaza el cambio de un bloque del patrón, o el cofre que deja un gólem de cobre, no se construye nada y todos los bloques se quedan.

Poner un objeto en un marco y girarlo allí son la misma acción, y también lo son montar un mob y darle de comer. Una caja que impide que crezca `#minecraft:logs` deja un árbol sin tronco, así que nombra el brote para impedirlo entero. Las camas y los nexos de reaparición explotan sin una entidad detrás, así que solo los detiene una caja con `all_but` o sin `types`.

`joined` hace de las cajas con el mismo número un solo lugar para `deny_from_outside`: el agua, la lava y los pistones pasan de una a otra, pero siguen sin entrar desde ningún otro sitio. Es para terrenos hechos de varias cajas. Las cajas de otro plugin con ese número son ajenas a las tuyas.

`message` es texto plano. Para colores, traducciones o texto al pasar el cursor, da a `text` un componente, como `try Text.parse("<red>This plot is taken").component(ctx)`. Un `translate` con un `fallback` muestra a cada jugador su propio idioma si un paquete de recursos lo tiene. Se envía de nuevo con cada clic rechazado, así que hazlo corto. `set_guards` falla con `bad_argument` para un `text` de más de 64 KiB.

`read_guards` devuelve las cajas de este plugin tal como las recibe `set_guards`, con la prioridad más alta primero. Sirve para comprobar qué tiene aún un mundo tras un reinicio, o para un plugin que no guarda nada propio. Da lo que rige ahora, es decir, no lo que acaba de poner la misma llamada, y lee todas las cajas cada vez, así que no lo llames en cada tick.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{read_guards, set_guards}

@plugin(id: "signs", name: "Signs", version: "0.1.0", api: "1.40")
pub struct Signs {
    sign: Sign
}

@command("sign")
pub fn sign(ctx: RegionCtx) -> Text ! Text {
    let count = match repaint(ctx) { ok(n) => n, err(e) => fail Text.plain("failed {e.code}") }
    return Text.plain("{count} boxes")
}

// Puts one message on every box this plugin has in the world.
fn repaint(ctx: RegionCtx) -> usize ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    var mine = try read_guards(ctx, world)
    let text = try Text.parse("<red>This plot is taken").component(ctx)
    for i in 0..mine.guards.len() { mine.guards[i].text = text.copy() }
    try set_guards(ctx, world, mine.guards, mine.members, mine.exempt)
    return mine.guards.len()
}
```

Las cajas no distinguen los tipos de daño. [`"entity_damage"`](events.md) sí, así que cancela ese evento en su lugar. Este ejemplo crea una parcela con dos cajas y dos excepciones:

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_BUILD, ACT_USE, CAUSE_MOB, Guard, all_fluids, all_player_acts, mask_of, set_guards}

@plugin(id: "plots", name: "Plots", version: "0.1.0", api: "1.40")
pub struct Plots {
    plot: Plot
}

@command("plot")
pub fn plot(ctx: RegionCtx) ! Text {
    match lay_out(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay_out(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let house = Guard {
        min: BlockPos { x: 0, y: -64, z: 0 },
        max: BlockPos { x: 31, y: 319, z: 31 },
        deny: all_player_acts(),
        deny_from_outside: all_fluids(),
        message: "This plot is taken",
        joined: 1,
    }
    // Water may run from the house into the garden, but not in from the street.
    var garden = house.copy()
    garden.min.x = 32
    garden.max.x = 47
    // Anyone may put down torches and beds in the house, and sleep there.
    var guests = house.about(["minecraft:torch", "#minecraft:beds"], allow: mask_of([ACT_BUILD, ACT_USE]))
    guests.priority = 1
    // Endermen leave the garden alone. A snow golem still leaves its trail.
    let endermen = garden.about(["minecraft:enderman"], deny: mask_of([CAUSE_MOB]))
    try set_guards(ctx, world, [house, garden, guests, endermen])
}
```

`watch_changes` guarda cada cambio posterior de un bloque del mundo, y de las ranuras de contenedores y los datos de entidades de bloque salvo que `data` sea false. Cada cambio indica su causa y, si el servidor los conoce, el jugador o la entidad, el plugin y el bloque de origen. El de un comando indica el jugador que lo ejecutó. La generación del mundo no se registra. Con `items` guarda también el recorrido de cada objeto suelto: soltado, recogido, unido a otro o perdido, con su UUID en `ItemIds.of`. Lo que lanza un jugador lo tiene a él como causa, igual que lo que suelta un bloque que pica o una criatura que mata cuerpo a cuerpo. Solo un objeto lanzado tiene `thrower` en su `ItemIds`: el jugador o la criatura que lo lanzó. Si la causa es un jugador distinto del `thrower`, lo lanzó una criatura a raíz de ese jugador, como puede hacer un allay o un gólem de cobre. Uno que cruza un portal se pierde en un mundo y aparece en el otro, ambas cosas con `CAUSE_PORTAL`, y conserva su `thrower`. Si lo lleva allí un comando o un plugin, esa es la causa. Con `entities` guarda los marcos, cuadros, soportes para armaduras, barcas, vagonetas y cristales del End que se colocan y se pierden, con los datos para reponerlos.

Con `held`, desde la API 1.42, guarda también cada ranura que cambia en un marco, un soporte para armadura, una barca con cofre, una vagoneta con cofre o con tolva y el cofre de ender de un jugador. `HeldChange.of` lee un cambio así: el UUID de la entidad o el dueño del cofre de ender, la ranura, la pila antes y después y cuánto está girado el objeto de un marco. Activa también `entities`, porque una entidad colocada o perdida con objetos dentro da un solo cambio, con todo lo que contiene en sus datos. Un chunk que se carga o se descarga no cambia nada. Cuando una pila pasa entre una entidad y un bloque o un objeto suelto, el cambio de la entidad puede llegar después del otro. El cambio de un cofre de ender está en el lugar de su dueño, en el mundo donde se encuentra. No se guardan los burros ni otros animales con cofres, ni lo que llevan puesto los mobs. Un servidor anterior rechaza `held` con `bad_argument`.

Para reponer una pila así, mira primero si la ranura todavía tiene lo que el cambio dejó en ella, porque ninguna de estas llamadas lo hace.

- Un marco: `entity_nbt_merge` con `Item` e `ItemRotation`. Un `Item` de `minecraft:air` lo vacía.
- Una barca con cofre o una vagoneta: `entity_nbt_merge` con `Items`, que reemplaza la lista entera. Toma la lista de `entity_nbt_read` y cambia la ranura en ella.
- Una que ya no existe: `Edit.add_entity` con los datos de su `CHANGE_ENTITY_GONE`, que tiene todo lo que contenía.
- Un cofre de ender, mientras su dueño está conectado: `item replace entity <name> enderchest.<slot> with <item>`, ejecutado con `command_run_console`.

Lee las páginas con `read_changes` y guarda cada una antes de seguir desde su `next`, que permite al servidor olvidar las anteriores. Si `missed` no es 0, el plugin leyó demasiado despacio y se perdieron esos cambios. `MISSED_UNKNOWN` no es una cantidad, sino que indica un número de un registro anterior.

Cada mundo tiene su propio registro de cambios, con sus propios números, y ese registro no se guarda en disco. Empieza uno nuevo cuando arranca el servidor, también en un reinicio en caliente, cuando se vuelve a cargar el mundo y cuando un plugin empieza a observar un mundo que ninguno observaba. Un `next` de un registro anterior da una página desde el cambio más antiguo guardado, con `missed` igual a `MISSED_UNKNOWN`, aunque el plugin lo hubiera leído todo. Recargar un plugin no empieza un registro nuevo. `"server_stopping"` todavía puede leer el registro, así que léelo ahí hasta el final, y también en `"tick_end"` si un fallo no puede perder nada. `on_unload` no puede. Guarda con cada página si su `waiting` era 0. Tras un reinicio, eso dice si el plugin iba con retraso. Lo que cambió después de su última lectura, mientras salían los jugadores y se detenía el servidor, no se conserva para ningún plugin.

`Edit` reúne bloques para `queue`, que los reparte entre ticks y carga los chunks necesarios. Pon cada bloque una sola vez, pues las partes de una edición grande avanzan a la par. `read_edit` da el progreso y, al final, las filas que la deshacen. `queue_rows` las aplica y respeta los bloques que hayan cambiado después. Si una edición puso algunos bloques dos veces y deshacerla ocupa más de una página, pon en cola cada página cuando haya terminado la edición de la anterior, o algunos de esos bloques se quedan como están. Una edición no sobrevive a la parada del servidor. Los bloques protegidos por la caja de otro plugin cuentan como conflictos. Desde la API 1.31, `refused` solo los cuenta con `stream: true` y en los demás casos queda en cero. `set_line` y `fill` ocupan lo mismo que un bloque por cada fila hacia el este, `set_biome` pone biomas, y `add_entity` y `remove_entity` añaden y quitan entidades; todo ello vuelve al deshacer. Una celda con varios biomas solo recupera el de su esquina más baja. Si se guardan filas para deshacer y no se puede escribir el NBT de una entidad de bloque, el bloque queda intacto y se cuenta un fallo en `failed`. Solo con `stream: true` se omite también el bloque o la entidad y se cuenta un fallo si la fila para deshacer y la cabecera de página de 64 bytes superarían 1 MiB. Lo que se rompe junto a una edición no está en lo que se deshace, como una antorcha en una pared que quitó o la otra mitad de una puerta. Pasa `flags: BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_KNOWN_SHAPE` y se quedan como están.

`copy_area` copia una caja de hasta 268.435.456 bloques, cerca o lejos, con los datos de sus entidades de bloque y, si se pide, sus biomas y entidades. Lee sus filas con `read_edit` cuando termine y pega cada página con `paste` a la distancia que quieras, o pásalas por `rows_in` para girarlas o filtrarlas antes. Mientras haya una edición o una copia en marcha en un mundo, sus cuadros y marcos no se caen aunque les falte la pared, así que pueden pegarse antes que ella. Las copias, ediciones y filas para deshacer de un plugin ocupan como máximo 64 MiB en un mundo, y la que ya no encuentra sitio se detiene ahí con `EDIT_STOPPED` o, con `stream: true`, espera a que se lean sus filas. Con `stream: true`, la copia se detiene antes de una fila que con la cabecera de página de 64 bytes superaría 1 MiB. Consultar las cajas cuesta mucho menos de un microsegundo por muchas que haya, observar añade algo a cada cambio de bloque, y nada se registra en un mundo que ningún plugin observa.

Desde la API 1.186, `preview_feature` prueba una feature como `minecraft:oak` en una posición sin cambiar el mundo, también las de paquetes de datos y plugins. Síguela con `read_edit`, cuyas filas son los bloques que pondría, y colócalas con `queue_rows`, o con `paste` para moverlas o girarlas. Respetan las cajas de otros plugins y se deshacen como cualquier edición, y la misma semilla da las mismas filas mientras el mundo no cambie ahí. `failed` cuenta las entidades que añadiría la feature, que no están en las filas, como tampoco los ticks de bloque ni las actualizaciones de vecinos. Una vista previa que termina con `EDIT_STOPPED` tiene -1 en `failed` si no existe esa feature y -2 si falló a medias. Con 0 o más, se quedó sin sitio y sus filas no están completas. Un plugin puede tener 64 vistas previas esperando en un mundo.

Conserva cada fila de `rows_in` con `edit.row(row)` u omítela. Omite `ROW_ADD_ENTITY` para excluir una entidad copiada. En una fila de al menos cinco bloques, `edit.row(try row.block_span(3, 2))` conserva el cuarto y el quinto, contando hacia el este antes de girar. Usa `edit.row(try row.block_span(3, 1, some(stone)))` para sustituir el cuarto. Un bloque suelto tiene desplazamiento 0. El resultado conserva `expect` y solo descarta los datos de la entidad de bloque si cambia el estado. Para girar un cofre y conservar sus objetos, vuelve a poner los datos con `data: row.data.copy()`.

`tree_rows(bytes, origin)` de `calcite.world_tools` lee en orden un resultado anterior de `live_tree`, incluido el aire. Pasa la posición del brote como `origin` para obtener coordenadas del mundo u omítela para obtener desplazamientos. Llamar a `live_tree` avanza el generador de números aleatorios del mundo. Leer las filas deja su estado intacto. Las filas solo contienen estados de bloque, así que un nido de abejas sale vacío.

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

Este dice quién sacó qué de barcas con cofre, vagonetas, marcos, soportes y cofres de ender:

```calx
import calcite.{AbiError, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{HeldChange, read_changes, watch_changes}

@plugin(id: "carts")
pub struct Carts {
    watch: Watch
    held: Held
}

@command("cartwatch")
pub fn watch(ctx: RegionCtx) ! Text {
    match start(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn start(ctx: RegionCtx) ! AbiError {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), held: true)
}

@command("carts")
pub fn held(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let page = try read_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), most: 100)
    for change in page.changes {
        let was = HeldChange.of(change) else continue
        if was.before.is_empty() { continue }
        let who = page.causes[change.cause].actor else continue
        try ctx.log(LOG_LEVEL_INFO, "{who.most} {who.least} changed slot {was.slot} of a {was.entity}")
    }
}
```

### Devolver objetos a un contenedor {#put-items-back-into-a-container}

`Edit.set_slot`, desde la API 1.33, pone una ranura de un contenedor, cerca o lejos, y deja el resto como está. Dale en `expect` lo que debería haber en la ranura para entonces, o `none` para cualquier cosa, y una ranura que alguien haya usado desde entonces se queda como está y cuenta como conflicto. `undo_slot` hace esto para un cambio que dio `read_changes`: repone lo que había en la ranura, o el texto de un cartel y el disco de un tocadiscos, si lo que lo reemplazó sigue ahí.

- Una pila es NBT sin ranura, como la tiene un cambio registrado, y vacío para nada.
- Las ranuras son las de la entidad de bloque, así que cada mitad de un cofre doble tiene de la 0 a la 26.
- El servidor lee y escribe todo lo que tiene un contenedor, aunque sea para una sola ranura. Por eso cada fila cuenta para `rate` como un bloque por cada ranura, y uno más por cada 8 bytes de los datos del contenedor. Lo mismo ocurre al quitar o poner un bloque entero con datos, o una entidad. Un cofre lleno de cajas de shulker llenas puede contar como más de 10.000 bloques.
- El bloque en sí se queda como está, salvo una estantería tallada, un tocadiscos y un atril, que muestran en su estado si tienen algo dentro.
- Un contenedor cuyo botín aún no se ha generado lo rechaza todo como conflictos. Un objeto que el servidor no puede leer, una ranura que el contenedor no tiene o una tabla de botín cuentan en `failed`, y lo que había se queda. Así, un cofre cuyo botín ya se ha generado se puede volver a vaciar, pero no devolver a como estaba antes de generarlo.
- Un menú abierto muestra la pila nueva en el mismo tick. Un jugador que tomó la pila antes se la queda, y la edición encuentra entonces un conflicto, así que nada se duplica.
- Lo necesario para deshacer una edición así se lee y se pone en cola como cualquier otro.

Para revisar los cambios antes de deshacerlos, llama a `row.slots()` en cada fila de `rows_in`. Cada `SlotEdit` indica la ranura, la pila que se va a restaurar y el contenido esperado. La ranura `-1` contiene los demás datos de la entidad de bloque. Si `stack` está vacío, se vacía la ranura. En `expect`, `none` acepta cualquier contenido y `some([])` exige una ranura vacía. Las filas de otros tipos devuelven una lista vacía.

Conserva cada fila de deshacer completa, incluida la comprobación opcional de la entidad de bloque. `rows_in` separa la comprobación de `EditRow.data`. Pasa la fila a `Edit.row` para conservar ambas partes.

`/guard_chests` empieza a registrar, y `/give_back` deshace lo que se movió desde entonces. Una ranura que cambió varias veces se pone una sola vez, porque las partes de una edición grande se ejecutan a la vez:

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{CHANGE_DATA, CHANGE_SLOT, Change, Edit, read_changes, watch_changes}

@plugin(id: "give_back", name: "Give back", version: "0.1.0")
pub struct GiveBack {
    use_it: UseIt
    guard_chests: GuardChests
    give_back: GiveBackCommand
}

@permission("give_back.use", default: Access.Op, level: 2)
pub struct UseIt {}

@command("guard_chests", requires: "give_back.use")
pub fn guard_chests(ctx: GlobalCtx) -> Text ! Text {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")))
    return Text.plain("Logging.")
}

@command("give_back", requires: "give_back.use")
pub fn give_back_command(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    // What each slot held before the first of its changes and after the last.
    var slots = LinkedMap<String, Change>()
    var from = 0i64
    loop {
        // Reading on lets the server forget the page before.
        let page = try read_changes(ctx, world, from: from)
        if page.changes.is_empty() { break }
        for change in page.changes {
            // Not what this command put back earlier, or it would take that out again.
            if page.causes[change.cause].plugin == "give_back" { continue }
            if change.kind != CHANGE_SLOT and change.kind != CHANGE_DATA { continue }
            let key = "{change.pos.x} {change.pos.y} {change.pos.z} {change.slot}"
            var whole = change.copy()
            if let first = slots.find(key) { whole.before = first.before.copy() }
            slots.insert(key, whole)
        }
        from = page.next
    }
    var edit = Edit.new()
    for (_, change) in slots { _ = try edit.undo_slot(change) }
    if edit.len() > 0 { _ = try edit.queue(ctx, world) }
    return Text.plain("Putting back {edit.len()} changes.")
}
```

Pide `action_audit`, `commands`, `permissions` y `world_write`.

### Pegar una copia reflejada o girada {#paste-a-copy-mirrored-or-turned}

Da un `turn` a `paste`, desde la API 1.34, y el servidor coloca las filas: reflejadas, luego giradas alrededor del bloque `about` y luego movidas según `by`. El plugin pasa cada página tal como la leyó, contenga lo que contenga.

- `mirror` y `rotation` son los de [`blocks_transform`](#mirror-and-rotate-a-selection), incluido `BLOCK_MIRROR_UPSIDE_DOWN`, y los bloques giran como allí. Los cofres conservan sus objetos y los carteles su texto.
- Los marcos y los cuadros giran con su pared, y las demás entidades, con lo que llevan montado. Boca abajo, estas siguen derechas, a la misma altura dentro de su bloque.
- Las referencias a otros lugares en los datos, como `hive_pos` de una abeja o `exit_portal` de una puerta de enlace del End, conservan sus coordenadas originales.
- `Turn {}` solo mueve las filas. Es más rápido que `paste` sin él, que recorre cada fila en el plugin.
- `Turn.place` dice adónde va un bloque, para hallar las esquinas de la zona que cubrirá un pegado.
- Los biomas van en celdas de 4 bloques por lado. Encajan cuando la esquina de una celda girada cae en la esquina de otra, y si no, van a la celda en la que cae.
- `Edit.turn` hace lo mismo con las filas que añades a un `Edit` después de él. Un estado que esperan se compara tal como lo diste, sin girar.
- Una edición que pondría un bloque por encima o por debajo del mundo se rechaza entera, con `bad_argument`.

`/copy_house` copia una zona, y `/paste_house` la coloca girada un cuarto de vuelta, con su esquina donde digas:

```calx
import calcite.{BLOCK_ROTATION_CLOCKWISE_90, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, permission, plugin, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Turn, copy_area, paste, read_edit}

@plugin(id: "house", name: "House", version: "0.1.0")
pub struct House {
    use_it: UseHouse
    copied: Copied
    copy_house: CopyHouse
    paste_house: PasteHouse
}

@permission("house.use", default: Access.Op, level: 2)
pub struct UseHouse {}

@session(per: Owner.Global)
pub struct Copied {
    pub number: i64 = 0
}

@command("copy_house", requires: "house.use")
pub fn copy_house(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = try copy_area(ctx, world, BlockPos { x: 0, y: 64, z: 0 }, BlockPos { x: 15, y: 79, z: 15 }, entities: true)
    try (Copied { number: number }).put(ctx)
    return Text.plain("Copying.")
}

@command("paste_house", requires: "house.use")
pub fn paste_house(ctx: GlobalCtx, x: i32, y: i32, z: i32) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = (try Copied.of(ctx)).number
    if (try read_edit(ctx, world, number)).phase != EDIT_DONE { return Text.plain("Copy it first, and wait until that's done.") }
    let turn = Turn { rotation: BLOCK_ROTATION_CLOCKWISE_90, about: BlockPos { x: 0, y: 64, z: 0 } }
    // The corner of the house then is where its south-west one goes.
    let corner = turn.place(BlockPos { x: 0, y: 64, z: 15 })
    var next = 0i64
    loop {
        let page = try read_edit(ctx, world, number, next, 65536)
        if page.undo.is_empty() { break }
        _ = try paste(ctx, world, page.undo, BlockPos { x: x - corner.x, y: y - corner.y, z: z - corner.z }, turn: some(turn))
        next = page.next
    }
    return Text.plain("Pasting.")
}
```

Pide `commands`, `permissions`, `persistence` y `world_write`.

### Reemplazar y mezclar bloques en una zona grande {#replace-and-mix-blocks-in-a-large-area}

`Edit.fill_box`, desde la API 1.32, es una sola fila de una edición sea cual sea su tamaño, así que el plugin hace el mismo trabajo para diez bloques que para diez millones. `states` nombra los bloques que puede reemplazar y `mix` los que pone allí, y el servidor elige para cada bloque.

- `states` recibe rangos de ID de estado. `states_of` da los de un bloque, esté girado como esté. Con `except: true` son todos los estados menos esos.
- Los bloques que el conjunto deja fuera se quedan y no son conflictos. Entre todas, las ediciones de un mundo cambian como máximo 65.536 bloques por tick, y cada ocho bloques que una edición deja como estaban cuentan como uno de ellos, también para su `rate`. Una caja de 100 por 100 por 100 bloques tarda al menos 16 ticks si cambia entera, y 2 si no cambia nada.
- `mix` recibe estados con el peso de cada uno. La misma mezcla y la misma semilla dan a un lugar el mismo bloque cada vez, así que una zona se puede hacer por partes, o de nuevo.
- Lo que dan `states` y `mix` solo vale en el `Edit` en el que se llamaron, para los bloques, líneas y cajas que se añadan después. Una edición tiene como máximo 64 de cada uno.
- Una caja tiene como máximo 268.435.456 bloques en una fila, y `fill_box` divide una más grande.
- Deshacer una mezcla ocupa unos 24 bytes por bloque, así que una de más de 2,8 millones de bloques llega a los 64 MiB. Ponla en cola con `stream: true` y lee sus filas mientras se ejecuta, como se muestra más abajo, o con `undo: false`.

`/weather_walls` convierte la piedra de una zona en una mezcla que parece antigua, y deja todo lo demás:

```calx
import calcite.{BlockPos, GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{Edit, states_of}

@plugin(id: "weathering", name: "Weathering", version: "0.1.0")
pub struct Weathering {
    use_it: UseWeathering
    weather: WeatherWalls
}

@permission("weathering.use", default: Access.Op, level: 2)
pub struct UseWeathering {}

@command("weather_walls", requires: "weathering.use")
pub fn weather_walls(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let whole = try ctx.block_state_resolve(String("minecraft:stone_bricks"))
    let cracked = try ctx.block_state_resolve(String("minecraft:cracked_stone_bricks"))
    let mossy = try ctx.block_state_resolve(String("minecraft:mossy_stone_bricks"))
    var edit = Edit.new()
    let stone = try edit.states([try states_of(ctx, String("minecraft:stone")), try states_of(ctx, String("minecraft:stone_bricks"))])
    let old = try edit.mix([(whole, 6), (cracked, 3), (mossy, 1)], seed: 42)
    edit.fill_box(BlockPos { x: 0, y: 60, z: 0 }, BlockPos { x: 199, y: 99, z: 199 }, old, expect: some(stone))
    _ = try edit.queue(ctx, world, rate: 16384)
    return Text.plain("Weathering {edit.len()} blocks.")
}
```

Pide `commands`, `permissions` y `world_write`.

### Conservar tras un fallo cómo deshacer una edición {#keep-an-edits-undo-through-a-crash}

Las filas que se leen cuando una edición ha terminado se pierden si el servidor se detiene o falla antes, mientras que los bloques que ya había cambiado se quedan. Pon la edición en cola con `stream: true`, desde la API 1.31, y `read_edit` da las filas mientras se ejecuta. Léelas en cada tick y guarda cada página con `save_rows` en la misma llamada. Los bloques cambian antes de que se ejecuten `@every` y `tick_start`, y el diario de rescate guarda juntos los bloques y los registros de un tick, así que un servidor terminado a la fuerza vuelve con ambos o con ninguno. Una parada también guarda ambos.

- Las filas de `stream` llegan en el orden en que cambiaron los bloques. Deshaz empezando por la última página, cada una invertida con `last_first` y puesta en cola cuando haya terminado la edición anterior.
- Seguir leyendo desde `next` le dice al servidor que ya tienes las filas anteriores, y entonces las olvida. Eso libera su parte de los 64 MiB, así que lo que deshace una edición puede tener cualquier tamaño. Las filas con las que se puso en cola siguen contando hasta que se hacen. Una lectura desde antes de las que aún tiene no da filas, y `next` es entonces la primera que tiene.
- Las filas que un plugin no ha guardado se pierden si el servidor falla. También las del último tick si su llamada en él falló, o si se omitió o se detuvo porque [se le acabó el tiempo](capabilities-and-budgets.md). Antes de una parada, `"server_stopping"` puede leer y guardar las últimas.
- Si el plugin se queda atrás y los 64 MiB están llenos, la edición espera a que siga leyendo, y se detiene tras 1.200 ticks sin sitio. Se detiene enseguida si al plugin no le quedan filas de ese tipo por leer, y cuando se desactiva. Mientras una edición o copia con `stream: true` de un plugin sigue en un mundo, las que puso en cola después esperan en cuanto dejan libres menos de 32 MiB, para que pueda leerlas una tras otra.
- Leer y guardar una página consume tiempo de tu plugin, 10 ms por tick salvo que el dueño del servidor le dé más. Un plugin que lo supera cinco veces en un minuto se desactiva, y sus ediciones con `stream` se detienen donde están. Los bloques distintos de los que tienen al lado ocupan cada uno su propia fila, así que mantén una edición así en un `rate` de 8192 o menos.
- Una edición con `stream` espera mientras el servidor está en pausa sin nadie conectado, porque entonces no se ejecuta ningún plugin.
- El orden de los dos guardados se cumple con el diario de rescate, que está activado de forma predeterminada. Con `rescue-journal=false`, un fallo puede dejar bloques sin sus filas.
- Todos los registros de un mundo son un solo archivo, que se escribe de nuevo cada vez que cambia uno. Para más de unos pocos MiB de filas, escribe también cada página en un [archivo](async-io.md), de una en una, y usa `forget_rows` cuando `@io` diga que está escrita, nunca antes.

El número de una edición solo vale hasta que el servidor se detiene. Guárdalo en un registro `@session`, y lo necesario para deshacerla en registros guardados.

`/pave` pone un suelo y guarda lo que había, y `/unpave` lo repone, también después de un fallo en mitad de `/pave`:

```calx
import calcite.{AbiError, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, save, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Edit, forget_rows, last_first, queue_rows, read_edit, save_rows, saved_rows}

@plugin(id: "paver", name: "Paver", version: "0.1.0")
pub struct Paver {
    use_paver: UsePaver
    kept: Kept
    work: Work
    pave: Pave
    unpave: Unpave
    go_on: GoOn
}

@permission("paver.use", default: Access.Op, level: 2)
pub struct UsePaver {}

// How many pages undo the floor.
@save(per: Owner.Global)
pub struct Kept {
    pub pages: i32 = 0
}

// The edit that's running, and the next of its rows to keep.
@session(per: Owner.Global)
pub struct Work {
    pub edit: i64 = 0
    pub next: i64 = 0
    pub undoing: bool = false
}

@command("pave", requires: "paver.use")
pub fn pave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).undoing or (try Work.of(ctx)).edit != 0 or (try Kept.of(ctx)).pages > 0 { fail Text.plain("Use /unpave first.") }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:smooth_stone"))
    var floor = Edit.new()
    floor.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 255, y: 80, z: 255 }, stone)
    let numbers = try floor.queue(ctx, world, rate: 2048, stream: true)
    try (Work { edit: numbers[0] }).put(ctx)
    return Text.plain("Paving.")
}

@command("unpave", requires: "paver.use")
pub fn unpave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).edit != 0 { fail Text.plain("Wait until it's done.") }
    try (Work { undoing: true }).put(ctx)
    return Text.plain("Putting it back.")
}

@every(ticks: 1)
pub fn go_on(ctx: GlobalCtx) ! AbiError {
    var work = try Work.of(ctx)
    var kept = try Kept.of(ctx)
    if work.edit == 0 and not work.undoing { return }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    if work.undoing {
        if work.edit != 0 and (try read_edit(ctx, world, work.edit)).phase < EDIT_DONE { return }
        if work.edit != 0 {
            kept.pages -= 1
            try forget_rows(ctx, world, "floor {kept.pages}")
            try kept.put(ctx)
        }
        work.edit = 0
        if kept.pages == 0 {
            work.undoing = false
        } else {
            let rows = try saved_rows(ctx, world, "floor {kept.pages - 1}")
            work.edit = try queue_rows(ctx, world, try last_first(rows))
        }
    } else {
        let page = try read_edit(ctx, world, work.edit, work.next, 65536)
        if not page.undo.is_empty() {
            try save_rows(ctx, world, "floor {kept.pages}", page.undo)
            kept.pages += 1
            try kept.put(ctx)
            work.next = page.next
        } else if page.phase >= EDIT_DONE {
            work.edit = 0
        }
    }
    try work.put(ctx)
}
```

Pide `commands`, `permissions`, `persistence` y `world_write`.

## Chunks {#chunks}

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | Los estados y biomas de una sección entera, como una `ChunkSection`. | `bad_argument` para una coordenada de chunk fuera de -134217728 a 134217727 o una sección por encima o por debajo del mundo. `out_of_region`, `not_found`. |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | Reemplaza una sección entera, recalcula su iluminación y la envía a los clientes. Requiere `world_write`. | `bad_argument` para una coordenada de chunk fuera de -134217728 a 134217727, una sección por encima o por debajo del mundo, o un número de estado de bloque o de bioma que no existe. `bad_layout` si `states` o `biomes` tienen una longitud incorrecta o `reserved` no es 0. `out_of_region`, `not_found`. |
| `chunk_at(world, chunk_x, chunk_z)` | El chunk en unas coordenadas de chunk, para su NBT, sus [registros](data-and-config.md#owners-and-lifetimes) y sus tareas. | `bad_argument` para una coordenada de chunk fuera de -134217728 a 134217727. `out_of_region`, `not_found`. `budget_exceeded` cuando al servidor no le quedan handles de chunk. |
| `chunk_nbt_read(chunk)` | El NBT del chunk tal como lo guarda Anvil, en un búfer temporal para `scratch_read`. | `out_of_region`, `not_found`. `stale_handle` para un handle de chunk que ya no sirve. `budget_exceeded` con demasiados búferes temporales. |
| `chunk_structure_starts(chunk)` | Estructuras indexadas que comienzan en este chunk. | `out_of_region`, `not_found`, `stale_handle`, `budget_exceeded` si se superan los 65536 bytes. |

Importa `ChunkStarts` de `calcite.structure_starts`. Pasa el identificador obtenido con `chunk_at` o en el evento `"chunk_load"` actual a `ChunkStarts.read(try ctx.chunk_structure_starts(chunk))`. La instantánea contiene las coordenadas `chunk_x` y `chunk_z` del chunk y la lista `starts` en el orden guardado. Cada inicio tiene un ID `structure`, un contador `references`, los límites inclusivos `bounds` y un campo `pieces` de tipo `List<StartPiece>`. Cada pieza tiene un identificador `kind`, vacío si falta, y sus límites inclusivos `bounds` en una `BlockBox`. La llamada omite los inicios sin cajas, no carga chunks ni sigue referencias. Las piezas pueden extenderse a otros chunks. El índice por sí solo no indica qué bloques se colocaron.

Al escribir `ChunkSection`, cada bloque usa su propia entrada de `states`. Cada una de las 64 entradas de `biomes` toma el bioma de la esquina con los valores más bajos de X, Y y Z de una celda de 4×4×4. `/fillbiome` puede cambiar un solo bloque y dejar varios biomas en la misma celda. Al escribir una sección o aplicar una edición de biomas en cola, solo se rellena la celda entera si cambia esa muestra. En las celdas sin cambios o protegidas, cada bloque conserva su bioma. La fila para deshacer la edición en cola solo guarda la muestra anterior y no puede restaurar la mezcla.

Las llamadas de datos de entidades de bloque y chunks requieren una llamada normal de región y un chunk completo en ella. Las escrituras se aplican si la llamada termina bien; las lecturas ven los datos confirmados. El identificador devuelto por `chunk_at` se puede conservar entre llamadas. El de un evento de chunk solo es válido durante su callback. Cada lectura comprueba que el chunk siga completamente cargado en la región de quien llama. Lee el NBT de Anvil sin comprimir con `scratch_read` y libéralo con `scratch_free`.

En una llamada de región o de `whole_world`, `calcite.chunk_view.ChunkView` guarda una copia de un chunk cargado. Usa `ChunkView.section(ctx, world, cx, sy, cz)` para una sección con `sy = y >> 4`. `ChunkView.capture(ctx, world, cx, cz)` lee todas las secciones en orden. Ninguna de las dos llamadas carga terreno. Si falla una lectura, se cancela la captura.

`state(x, y, z)` y `biome(x, y, z)` usan X y Z locales de 0 a 15 y la Y del mundo. Devuelven `none` fuera de la copia. `section_non_air(sy)` cuenta los bloques que no son aire en la sección. `contains_state` y `contains_biome` buscan en la copia. Estas consultas no vuelven a leer el mundo.

Para obtener las alturas de las columnas, pasa `some(HEIGHTMAP_WORLD_SURFACE)` como último argumento de `capture`. Esto añade 256 lecturas. `top_y(x, z)` devuelve la Y justo encima del bloque más alto que cumple la condición, o `none` si falta el mapa o la columna queda fuera del chunk.

## Más sobre bloques, chunks y mundos {#more-about-blocks-chunks-and-worlds}

Desde la API 1.193. La referencia de cada llamada dice qué recibe, qué devuelve y con qué falla.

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
- `BLOCK_MIRROR_UPSIDE_DOWN` pone la caja boca abajo, y `BLOCK_MIRROR_UPSIDE_DOWN_LEFT_RIGHT` y `BLOCK_MIRROR_UPSIDE_DOWN_FRONT_BACK` la reflejan además de lado. Las losas, escaleras, trampillas, puertas y plantas altas, la caliza puntiaguda, las campanas, los faroles, los fabricadores, los bloques rompecabezas, los botones, las palancas y las afiladoras, y lo que mira hacia arriba o hacia abajo se dan la vuelta con ella, y también las caras de arriba y de abajo de los bloques de champiñón, las plantas chorus y cosas como el liquen luminoso. Un bloque sin un estado así, como un raíl, una enredadera, una antorcha o una tolva, conserva el suyo, y uno que no puede quedarse donde acaba se rompe como siempre si lo escribes con actualizaciones de bloque. Los tres son de la API 1.34. Un servidor anterior devuelve `bad_argument` para ellos.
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
