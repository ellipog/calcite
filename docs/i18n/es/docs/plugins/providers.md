---
title: Proveedores
description: Cómo un plugin toma el control de un sistema del juego, como las comprobaciones de permisos o el terreno, para un objetivo.
---

# Proveedores

Un proveedor es un sistema del juego del que un plugin puede tomar el control: comprobaciones de permisos, generación de terreno, IA de mobs, etc. Un plugin reclama uno con una función `@override`. Entonces el servidor llama a esa función para cada operación que hace el sistema, con el ID de la operación y su entrada como bytes, y usa los bytes que devuelve.

```calx
import calcite.{RegionCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "ranks")
pub struct Ranks {
    check: Check
}

// Builders may use builders.* nodes and nobody may use /gamemode. Every other
// node keeps its default.
@override("permissions", replace: true)
pub fn check(_ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> {
    if op != 0 or input.len() < 8 { return [2] }
    let node = String.from_utf8(input[8..]) else return [2]
    if node.starts_with("builders.") { return [1] }
    if node == "minecraft.command.gamemode" { return [0] }
    return [2]
}
```

`@override("name", target:, replace:, priority:)` se pone en `fn(ctx, op: u32, input: List<u8>) -> List<u8>`, que también puede fallar con `AbiError`. `op` es el ID de la operación según la tabla de abajo e `input` es el resto de su entrada. `target` es lo que cubre la reclamación, como `minecraft:overworld`, y por defecto es `*`, todo. `replace: true` reemplaza el sistema. Hoy el host solo acepta reemplazos: sin `replace: true` la reclamación es un envoltorio, que falla, así que el plugin no carga.

Reclamar un proveedor requiere la capacidad `providers`, que solo concede el operador:

```toml
# plugins/capabilities.toml
[plugins.ranks]
grant = ["providers"]
```

## Quién gana {#who-wins}

Cuando varios plugins reclaman el mismo sistema y objetivo, gana la `priority` más alta y, después, el plugin que se cargó primero. El operador puede elegir el ganador en `plugins/overrides.toml`:

```toml
permissions = "ranks"

[worldgen]
"*" = "terrain"
"minecraft:overworld" = "alpine"
```

La fijación de una dimensión tiene preferencia sobre la fijación `*`. Una fijación que nombra un plugin sin reclamación se registra en el log y se ignora.

## Llamadas {#calls}

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `provider_claim(provider, target, mode, priority)` | La reclamación. `@override` la hace por ti mientras se carga el plugin. | `missing_capability` sin `providers`. `unsupported` para un proveedor que el host no enruta, para `"worldgen"` sin la característica `worldgen`, o para un envoltorio de `"mob_ai"`, `*` o un tipo que no sea un mob guiado por metas. `bad_argument` para un envoltorio de `"permissions"` o `"worldgen"`, un objetivo de `"permissions"` que no sea todo, un objetivo de `"worldgen"` que no sea `*` ni un ID con espacio de nombres, o un objetivo de `"mob_ai"` que no sea un ID con espacio de nombres. `conflict` para una segunda reclamación sobre el mismo objetivo. `wrong_phase` después de la carga. |
| `provider_call_next(provider, input)` | La salida del siguiente proveedor para la operación actual. | `unsupported`. |
| `provider_call_vanilla(provider, input)` | La salida de vanilla para la operación actual. | `unsupported`. |
| `permission_invalidate()` | Nada. Caducan todas las respuestas de permisos en caché y los jugadores conectados reciben árboles de comandos nuevos. Llámala después de que cambien los rangos de un jugador. | `denied` salvo que este plugin sea el proveedor de permisos en uso, o cuando se llama durante una comprobación de permisos. |

Aún no están en el host: `provider_call_next`, `provider_call_vanilla`, `auth_complete`. Devuelven `unsupported`.

## Comprobaciones de permisos {#permission-checks}

Un proveedor `"permissions"` responde a cada `permission_check`, tanto de los plugins como de los comandos de vanilla. La op 0, `check`, recibe el handle del jugador como un `u64` little-endian y después el nodo en UTF-8. Devuelve un byte: 1 concedido, 0 denegado, 2 sin opinión, de modo que se aplica el valor predeterminado del nodo.

Durante una comprobación, el proveedor solo puede leer al jugador que se comprueba: `player_location` y `player_game_mode` responden para ese jugador, y los handles de otros jugadores dan `stale_handle`. El resultado de una comprobación se guarda en caché en la región durante el resto del tick.

## IA de mobs {#mob-ai}

Un proveedor `"mob_ai"` reemplaza las metas de IA de un tipo de mob. El objetivo es el ID del tipo, como `minecraft:zombie`. Vanilla sigue moviendo al mob, dirigiendo su vehículo y ejecutando sus sensores. Los tipos cuya IA no son metas, como los aldeanos, los piglins y el dragón del End, aún no se pueden reclamar.

```calx
import calcite.{AbiError, ENTITY_SNAPSHOT_SIZE, Entity, EntitySnapshot, RegionCtx, Vec3}
import calcite.attrs.{override, plugin}

@plugin(id: "homing")
pub struct Homing {
    zombies: Zombies
}

// Zombies walk to the middle of the world and wait there, looking at it.
@override("mob_ai", target: "minecraft:zombie", replace: true)
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    if op != 1 or input.len() < ENTITY_SNAPSHOT_SIZE { return [] }
    let me = EntitySnapshot.read(input, 0)
    let mob = Entity { raw: me.entity }
    let dx = me.x - 0.5
    let dz = me.z - 0.5
    if dx * dx + dz * dz < 4.0 {
        try ctx.mob_stop(mob)
    } else {
        try ctx.mob_navigate(mob, Vec3 { x: 0.5, y: me.y, z: 0.5 }, 1.0)
    }
    try ctx.mob_look_at(mob, Vec3 { x: 0.5, y: me.y + 1.5, z: 0.5 })
    return []
}
```

En cada tick el proveedor recibe dos llamadas por cada mob que reclama:

- `sense`, op 0, antes de que se mueva ninguna entidad, con el `EntitySnapshot` del mob. Solo lee: los mobs que ve están como estaban cuando empezaron las llamadas `sense` del tick, y las funciones que cambian algo devuelven `wrong_phase`. Lo que devuelve, hasta 4 KiB, se pasa a `act`.
- `act`, op 1, al comienzo del turno del propio mob, con su snapshot tal como está entonces, seguido de lo que devolvió `sense`. Sus órdenes, abajo, solo se aplican si la llamada tiene éxito, y solo cuenta la última de cada tipo, así que un `mob_stop` seguido de un `mob_navigate` en un mismo `act` cuenta como el `mob_navigate`.

Un mob cuyo `sense` falla, se omite o devuelve más de 4 KiB, o que muere después, no recibe `act` en ese tick. En ambas llamadas `entity_snapshot` y `entities_in_box` leen mobs, y `random_u64` saca valores de un flujo propio del plugin, aparte de los aleatorios de vanilla, así que una grabación se reproduce igual. `[mob_ai]` en `plugins/overrides.toml` fija un tipo a un plugin, como `"minecraft:zombie" = "homing"`. Las reclamaciones solo cambian entre ticks: cuando se desactiva el plugin en uso, sus mobs siguen reclamados por él, sin órdenes, hasta el siguiente tick, y entonces la siguiente reclamación se queda con el tipo, o vuelven a sus metas.

Ambas llamadas leen bloques con `block_get`, `blocks_read` y `world_top_y`, en la región que llama del mundo del mob. En `sense` los bloques están como estaban antes de que se moviera ninguna entidad; en `act`, como están al empezar el turno del mob, con lo que cambiaron los turnos anteriores. `blocks_read` toma como mucho 4.096 bloques, por ejemplo un cubo de 16 por 16 por 16. Fuera de la región devuelven `out_of_region`, y donde un chunk no está cargado del todo, `not_found`. Consulta [Mundos y bloques](worlds-and-blocks.md#blocks).

Las órdenes, todas sobre el propio mob:

| Orden | Hace | Se aplica |
| --- | --- | --- |
| `mob_navigate` o `mob_stop` | Camina hasta un punto, o abandona su ruta. | Donde se habrían ejecutado sus metas. |
| `mob_look_at` | Gira la cabeza hacia un punto. | Donde se habrían ejecutado sus metas. |
| `entity_set_velocity` | Fija su movimiento. | Donde se habrían ejecutado sus metas. |
| `mob_set_target` | Toma un objetivo, o lo suelta. Un objetivo al que no puede atacar lo deja sin ninguno: una entidad muerta, un jugador en modo creativo o espectador, un ghast, uno al que un gólem de hierro no ataca, o el dueño de un mob domesticado. Un mob con dueño solo toma lo que un lobo domesticado tomaría por su dueño: ni a su dueño, ni un creeper, ni un ghast, ni un lobo domesticado del mismo dueño, ni ningún otro animal domesticado o caballo domado, ni un jugador al que su dueño no pueda dañar, y ningún jugador mientras su dueño no esté conectado. Un objetivo que no puede tomar devuelve igualmente `ok`, y lo deja sin ninguno. Un creeper al que se ordena tomar una cabra conserva el objetivo que tenía, como en vanilla. | Donde se habrían ejecutado sus metas. |
| `mob_attack` | Golpea a una entidad que podría tomar como objetivo, a su alcance y a la vista, como hace una meta cuerpo a cuerpo. Una entidad que no puede tomar, o fuera de su alcance o de su vista, devuelve igualmente `ok`, y no golpea nada. El host no añade espera entre golpes. Un mob cuyo tipo no tiene daño de ataque, como una vaca o un caballo, recibe `unsupported`, igual que un slime diminuto, que no hace daño. Un mob con daño de ataque pero sin ataque cuerpo a cuerpo en vanilla, como un guardián, un invocador, un ilusionista, una bruja, un wither, un loro o un conejo, golpea con ese daño, y un slime o un cubo de magma con su tamaño; un creeper hace el gesto y no causa daño. El golpe ordenado de un cubo de magma causa su tamaño, sin los 2 que suma su contacto. | Donde se habrían ejecutado sus metas. |
| `entity_damage` | Lo daña como hace `/damage`, por el mob atacante si se indica uno. | Al volver la llamada. |
| `entity_heal` | Lo cura. | Al volver la llamada. |
| `entity_add_effect` o `entity_remove_effect` | Le da un efecto como hace `/effect give`, o se lo quita. Cada efecto es un tipo propio. | Al volver la llamada. |

Las órdenes que se aplican al volver la llamada van en el orden de sus últimas llamadas, y cuando una mata al mob, ninguna de sus otras órdenes se aplica. Un objetivo o atacante es un mob o jugador de la región: uno de otra región da `out_of_region`, uno que ya no está da `stale_handle`, y el propio mob como objetivo da `bad_argument`. A ningún jugador se le atribuye el daño de un plugin ni un golpe que ordene: un atacante que sea un jugador, o un animal domesticado o caballo con dueño, da `bad_argument`, y un lobo domesticado cuyo tipo reclama un plugin no le da nada a su dueño por lo que cause. Un mob al que un jugador hirió en los últimos 100 ticks sigue contando como muerte de ese jugador, como con `/damage` en vanilla.

Cuando ningún plugin reclama ya un tipo, u otro plugin se queda con él, sus mobs sueltan el objetivo que el plugin les dio al empezar el siguiente tick; hasta entonces, un plugin desactivado durante el tick conserva su reclamación, sin órdenes. Los efectos que dio un plugin persisten, como los deja `/effect give`.

Ninguna de las dos llamadas puede llamar a un servicio: `service_call` devuelve `denied`.

## Proveedores {#providers}

Cada proveedor indica la característica que necesita. Un plugin puede comprobar una característica con `has_feature` antes de depender de ella.

| Proveedor | Característica | Ops | Qué cubre |
| --- | --- | --- | --- |
| `"worldgen"` | `worldgen` | 0 `stage`, 1 `spawn_position`, 2 `locate_structure` | La generación de chunks de una dimensión, entera o por etapas. Consulta [Generación de mundos](worldgen.md). |
| `"chunk_storage"` | `dynamic_worlds` | 0 `load`, 1 `save`, 2 `flush` | Dónde se guardan los chunks de un mundo. Consulta [almacenamiento de chunks](../../../../../docs/plugins/STORAGE.md). |
| `"mob_ai"` | `providers` | 0 `sense`, 1 `act` | La IA de un tipo de mob, en una fase de solo lectura y otra que modifica. |
| `"pathfinding"` | `providers` | 0 `find_path`, 1 `node_cost` | Búsquedas de rutas y costes de nodos para mobs. |
| `"spawning"` | `providers` | 0 `natural`, 1 `special` | Los spawners naturales y especiales. |
| `"combat"` | `providers` | 0 `damage`, 1 `attack_strength` | Daño, armadura, retroceso y fuerza de ataque. |
| `"physics"` | `providers` | 0 `move` | Movimiento de entidades, gravedad, rozamiento y vuelo de proyectiles. |
| `"block_rules"` | `providers` | 0 `neighbor_changed`, 1 `random_tick`, 2 `redstone_power` | El comportamiento de los bloques, tanto personalizados como de vanilla. |
| `"loot"` | `providers` | 0 `roll` | Tiradas de tablas de botín. |
| `"recipes"` | `providers` | 0 `match` | Coincidencia de recetas y sus resultados. |
| `"trades"` | `providers` | 0 `offers` | Ofertas de los aldeanos y del comerciante errante. |
| `"auth"` | `providers` | 0 `login` | Decisiones de inicio de sesión en lugar de los servidores de sesión de Mojang. El proveedor decide con `auth_complete`. |
| `"permissions"` | `providers` | 0 `check` | Comprobaciones de permisos. |
| `"view"` | `providers` | 0 `chunk`, 1 `entity` | Lo que se envía a cada jugador, para bloques por jugador y disfraces. |

La [referencia de proveedores](../../../../../docs/plugins/api/providers.md) indica los bytes de entrada y salida de cada op.

Se enrutan hoy: `"mob_ai"`, `"permissions"`, `"worldgen"`. Reclamar cualquier otro proveedor falla con `unsupported`, así que un plugin con un `@override` para él no carga. De las ops de `"worldgen"` solo se llama a `stage`, y solo para la etapa `terrain`.

Referencia (en inglés): [proveedor](../../../../../docs/plugins/api/provider.md), [proveedores](../../../../../docs/plugins/api/providers.md).
