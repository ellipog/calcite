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

`@override("name", target:, replace:, priority:, ops:, stages:)` se pone en `fn(ctx, op: u32, input: List<u8>) -> List<u8>`, que también puede fallar con `AbiError`. `op` es el ID de la operación según la tabla de abajo e `input` es el resto de su entrada. `target` es lo que cubre la reclamación, como `minecraft:overworld`, y por defecto es `*`, todo. `replace: true` reemplaza el sistema. Sin él, la reclamación es un envoltorio, que se ejecuta antes que el sistema y pasa cada operación adelante con `provider_call_next`. `"permissions"` y `"auth"` no aceptan envoltorios, y `"worldgen"` solo los acepta para las etapas de chunk indicadas en `stages:`, como dice [Generación de mundos](worldgen.md). Un envoltorio que no está permitido falla, así que el plugin no carga. `ops:` limita una reclamación de `"combat"`, `"block_rules"`, `"fluid_rules"`, `"loot"`, `"pathfinding"`, `"spawning"` o `"trades"` a algunas ops, como dice [Combate](#combat).

Reclamar un proveedor requiere la capacidad `providers`. Con `require-trusted-plugins=true`, el operador tiene que confiar en el plugin o concederla:

```toml
# plugins/capabilities.toml
[plugins.ranks]
grant = ["providers"]
```

## Quién gana {#who-wins}

Cuando varios plugins reclaman el mismo sistema y objetivo, gana la `priority` más alta y, después, el plugin que se cargó primero. Para `"permissions"`, `"worldgen"`, `"mob_ai"`, `"combat"` y `"block_rules"`, el operador puede elegir el ganador en `plugins/overrides.toml`:

```toml
permissions = "ranks"

[worldgen]
"*" = "terrain"
"minecraft:overworld" = "alpine"
```

La fijación de una dimensión tiene preferencia sobre la fijación `*`. Una fijación que nombra un plugin sin reclamación se registra en el log y se ignora. Hay una excepción. Si el identificador de `permissions` es válido y ningún plugin se encarga de los permisos, Calcite aplica las mismas restricciones que si el proveedor estuviera desactivado. Si esto ocurre al arrancar, Calcite deja una advertencia en el log. Reinicia el servidor después de corregir el identificador. Si hay otros candidatos, se elige por prioridad. Calcite comprueba esta opción al arrancar y cuando el plugin que se recarga asume, mantiene o deja esa función.

Una reclamación de `"worldgen"` que ya reemplazó parte de los chunks de un mundo sigue por delante de otra con mayor prioridad. Si una fijación elige otro plugin ahí, el servidor no arranca hasta que se borre la lista de generadores del mundo. Consulta [Generación de mundos](worldgen.md).

## Llamadas {#calls}

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `provider_claim(provider, target, mode, priority)` | La reclamación. `@override` la hace por ti mientras se carga el plugin. | `missing_capability` sin `providers`. `unsupported` para un proveedor que el host no enruta, para `"worldgen"` sin la característica `worldgen`, para `"feature"` sin la característica `feature_types`, para una reclamación de `"feature"` sobre uno de los tipos de vanilla, para una reclamación de `"mob_ai"` sobre `*` o sobre un tipo sin selector de metas ni Brain, para una reclamación de `"pathfinding"` o `"physics"` sobre `*` o sobre un tipo que no sea un mob, para una reclamación de `"combat"` sobre un objetivo que no sea `*`, `minecraft:player` ni un tipo de mob, para una reclamación de `"block_rules"` sobre `*`, para una reclamación de `"loot"` sobre `*` o sobre una tabla por la que el servidor nunca pregunta, o para una reclamación de `"spawning"`, `"fluid_rules"`, `"recipes"` o `"trades"` sobre un objetivo que su sección no nombra. `denied` para `"auth"` sin la capacidad `auth`, o para `local:identity` de un plugin que el operador no ha configurado para ello. `bad_argument` para un envoltorio de `"permissions"`, `"auth"`, `"worldgen"` o `"feature"`, un objetivo de `"feature"` que no sea un ID con espacio de nombres, un objetivo de `"permissions"` que no sea todo, un objetivo de `"auth"` que no sea todo ni `local:identity`, un objetivo de `"worldgen"` o `"combat"` que no sea `*` ni un ID con espacio de nombres, o un objetivo de `"mob_ai"`, `"pathfinding"`, `"physics"`, `"block_rules"`, `"loot"` o `"recipes"` que no sea un ID con espacio de nombres. `conflict` para una segunda reclamación sobre el mismo objetivo, o para `"auth"` cuando ya lo tiene un plugin. `wrong_phase` después de la carga. |
| `worldgen_claim(target, mode, priority, stages)` | La reclamación. Envuelve o reemplaza las etapas de worldgen de la máscara `stages`. `stages:` en `@override` la hace por ti. | Consulta [Generación de mundos](worldgen.md#when-it-runs). |
| `provider_call_next(provider, input)` | La salida de la siguiente capa para la operación actual, ejecutada con `input`. `provider` es la reclamación para la que llegó la llamada. Consulta [Envoltorios](#wraps). | `wrong_phase` fuera de las llamadas propias de la reclamación, en una llamada `goal` de `"mob_ai"`, o para una segunda llamada dentro de una op. En las ops de `"mob_ai"` y `"block_rules"`, `provider_call_next` y `provider_call_vanilla` se ejecutan una vez cada una. En las ops de los demás proveedores solo se ejecuta una de las dos, una vez. `stale_handle` en una llamada para cualquier reclamación que no sea la suya, o para una siguiente capa cuyo plugin se desactivó. `unsupported` para una reclamación de `"permissions"`, `"auth"` o de almacenamiento. `bad_layout` para una entrada que no sea una entrada entera de la op. `"loot"`, `"pathfinding"`, `"recipes"`, `"spawning"`, `"trades"` y `"worldgen"` solo aceptan la entrada propia de la op, sin cambios. `denied` más allá del límite de profundidad. `budget_exceeded` o `service_failed` como dice [Envoltorios](#wraps), y el propio error de la siguiente capa. |
| `provider_call_vanilla(provider, input)` | La salida de vanilla para la operación actual, saltándose el resto de la cadena. | Como `provider_call_next`, sin los errores de una siguiente capa. |
| `provider_claim_ops(provider, ops)` | Nada. Limita una reclamación de `"combat"`, `"block_rules"`, `"fluid_rules"`, `"loot"`, `"pathfinding"`, `"recipes"`, `"spawning"`, `"trades"` o `"worldgen"` a las ops que nombra `ops`, `1 << op` por cada una, como dice [Combate](#combat). `ops:` en `@override` hace la llamada por ti, salvo para `"worldgen"`, donde la haces tú. | `unsupported` para la reclamación de otro proveedor. `bad_handle` para un handle que no sea una reclamación. `bad_argument` para 0 o para un bit de una op que el proveedor no tiene. `stale_handle` para la reclamación de otro plugin. `wrong_phase` después de la carga. |
| `permission_invalidate()` | Nada. Caducan todas las respuestas de permisos en caché y los jugadores conectados reciben árboles de comandos nuevos. Llámala después de que cambien los rangos de un jugador. | `denied` salvo que este plugin sea el proveedor de permisos en uso, o cuando se llama durante una comprobación de permisos. |
| `goal_remove(target, selector, goal, priority)` | Nada. Quita una meta de las metas de un tipo de mob, como dice [Metas de mobs](#mob-goals). | `missing_capability` sin `providers`. `not_found` para un nombre que ninguna meta de vanilla tiene. `unsupported` para un tipo que no sea un mob guiado por metas, como un aldeano. `bad_argument` para un selector distinto de 0 o 1, `*` o un objetivo que no sea un ID con espacio de nombres, o una prioridad menor que -1. `conflict` para una meta que cubre un cambio anterior. `wrong_phase` después de la carga. |
| `goal_move(target, selector, goal, priority, to)` | Nada. Da a la meta la prioridad `to`. | Como `goal_remove`, y `bad_argument` para un `to` menor que 0. |
| `goal_add(target, selector, priority, flags, every_tick)` | El handle de la meta, el objetivo de sus llamadas `goal`. `@goal` lo crea por ti mientras se carga el plugin. | Como `goal_remove` sin `not_found`, y `bad_argument` para una prioridad menor que 0 o unos flags que no sean 1, 2, 4 y 8 sumados. |
| `path_malus_set(target, path_type, malus)` | Nada. Fija el malus de un tipo de mob para un tipo de ruta, como dice [Costes de rutas](#path-costs). | `missing_capability` sin `providers`. `unsupported` para un tipo que no sea un mob. `bad_argument` para `*` o un objetivo que no sea un ID con espacio de nombres, un tipo de ruta que no exista, o un malus que no sea finito o sea menor que -1. `conflict` para un malus que fijó un cambio anterior. `wrong_phase` después de la carga. |
| `path_block_type_set(state, path_type)` | Nada. Da un tipo de ruta a un estado de bloque. | `missing_capability` sin `providers`. `bad_argument` para un estado que ningún bloque tenga, o un tipo de ruta que un bloque no pueda tener por sí mismo. `conflict` para un estado al que un cambio anterior dio tipo. `wrong_phase` después de la carga. |

## Autenticación {#authentication}

Un solo plugin con `providers` y `auth` puede reclamar `auth` en modo de reemplazo. Un objetivo vacío o `*` solo cubre los inicios de sesión directos en modo sin conexión. Usa `local:identity` para un puente que autentica a los jugadores en la misma máquina.

Para activarlo, añade el ID del plugin a `trusted-plugins` y asigna ese ID a `local-identity-provider` en `calcite.properties`. Si dejas el valor vacío, el puente queda desactivado. Mantén `velocity-forwarding=false` en `calcite.properties`. Configura `online-mode=true` en `server.properties`. Deja `server-ip` vacío o usa `127.0.0.1` o `0.0.0.0`. Calcite debe abrir el puerto directamente, sin proxy, pasarela ni traspaso de la conexión de escucha. Cuando el proveedor está activo y se conoce el puerto TCP de Java, `server_started` lo incluye en `game_port`.

Esta vía solo admite nombres que empiezan por un punto (`.`) desde `127.0.0.1` o su dirección IPv4 mapeada en IPv6, con un puerto de origen distinto de cero. Los jugadores habituales de Java siguen autenticándose con Mojang. Para un inicio de sesión local, `login` añade `bridge=1`, `bridge_id` y `peer_port`. Comprueba el `bridge_id` de un solo uso, el nombre y el puerto de origen con una sesión autenticada por el puente. La dirección local por sí sola no acredita la identidad.

Llama a [`auth_complete`](api/net.md#auth_complete) con `connection` antes de retornar, o devuelve 1 y usa `token` en una llamada global posterior. Para aceptar, entrega un compuesto NBT sin nombre con `name`, `uuid` (cuatro enteros) y la lista `properties`. El perfil local debe conservar el nombre de inicio de sesión exacto. Los 64 bits superiores del UUID deben valer cero y los 64 inferiores deben tener un valor distinto de cero. Un rechazo envía el `reason` indicado. Si falta la decisión, hay un fallo o se agota el plazo, se deniega el acceso en ambos casos. El acceso local también falla si el proveedor no está disponible. Siguen aplicándose las comprobaciones de bloqueos, lista blanca, aforo y duplicados.

`plugin-auth-timeout-ticks` en `calcite.properties` vale 100 ticks por defecto (cinco segundos a 20 TPS). Aplazar la decisión no amplía el plazo normal de inicio de sesión.

Si la lista blanca impide el acceso a un jugador local verificado, Calcite puede sugerir `/whitelist add .Guest#0123456789abcdef` en la consola y a quienes tengan permiso para añadir nombres. Haz clic para rellenar el comando, comprueba el nombre y envíalo. Se aplican los permisos habituales y `command_preprocess`. Una vez aprobada la solicitud, pide al jugador que vuelva a conectarse.

Las solicitudes requieren un punto (`.`) seguido de entre 1 y 15 letras ASCII, dígitos, guiones bajos o guiones. Se guardan hasta 64 solicitudes en memoria durante cinco minutos cada una. El sufijo identifica una sola solicitud. `/whitelist add .Guest` también acepta una solicitud vigente e inequívoca o un invitado verificado y conectado. Un nombre en caché no basta. `/whitelist remove .Guest` busca el nombre completo en la lista, sin distinguir mayúsculas y minúsculas y respetando los signos de puntuación. Si hay varias coincidencias, la operación falla.

Solo un puente local autenticado sin sesión de chat de Java puede enviar texto literal en UTF-8 que no esté en blanco por `calcite:local_chat_v1` (1–256 unidades de código UTF-16). No puede indicar un comando, remitente ni firma. Se aplican las comprobaciones habituales de rechazo de mensajes, filtrado, `player_chat` y prevención de spam. El chat traducido lleva la etiqueta `[Puente]` por defecto (pon `local-identity-chat-tag=false` en `calcite.properties` para ocultarla) y carece de firma de jugador de Java.

## Comprobaciones de permisos {#permission-checks}

Un proveedor `"permissions"` responde a cada `permission_check`, tanto de los plugins como de los comandos de vanilla. La op 0, `check`, recibe el handle del jugador como un `u64` little-endian y después el nodo en UTF-8. Devuelve un byte: 1 concedido, 0 denegado, 2 sin opinión, de modo que se aplica el valor predeterminado del nodo.

Durante una comprobación, el proveedor solo puede leer al jugador que se comprueba: `player_location` y `player_game_mode` responden para ese jugador, y los handles de otros jugadores dan `stale_handle`. El resultado de una comprobación se guarda en caché en la región durante el resto del tick. Si el proveedor ya ha gastado el 90 % de su presupuesto del tick, o si su comprobación falla, el nodo se deniega en lugar de usar su valor predeterminado. Si se desactiva el proveedor o hay un ID válido sin candidatos, solo los operadores de nivel 4 conservan los permisos disponibles hasta que se reinicie el servidor u otro plugin se haga cargo. Con `plugin-permission-fallback=true` en `calcite.properties` se aplica el valor predeterminado de cada nodo. Nadie recibe un nodo cuyo valor predeterminado es `nobody`.

## IA de mobs {#mob-ai}

Un proveedor `"mob_ai"` reemplaza la IA de un tipo de mob, o la envuelve como dice [Envoltorios](#wraps). El objetivo es el ID del tipo, como `minecraft:zombie`. En un mob guiado por metas, esa IA son sus metas, y en un mob con Brain, como un aldeano o un piglin, el tick de su Brain. Donde esta página dice que se ejecutan las metas de un mob, en un mob con Brain se ejecuta su Brain. Vanilla sigue moviendo al mob, dirigiendo su vehículo y ejecutando los sensores de un mob guiado por metas. El dragón del End no se puede reclamar.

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

- `sense`, op 0, antes de que se mueva ninguna entidad, con el `EntitySnapshot` del mob. Solo lee: los mobs que ve están como estaban cuando empezaron las llamadas `sense` del tick, y las funciones que cambian algo devuelven `wrong_phase`. Lo que devuelve, hasta 4 KiB, se pasa a `act`. En Wasmtime, o compilado desde el código fuente en el entorno aislado, `sense` puede ejecutarse en un worker, en una instancia o un heap propios creados con los registros de la carga, no en la memoria en uso del plugin, así que todo lo que `act` necesite de él debe estar en lo que devuelve, y su aleatoriedad debe venir de `random_u64`, no de la del propio lenguaje.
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

Las órdenes que se aplican al volver la llamada van en el orden de sus últimas llamadas, y cuando una mata al mob, ninguna de sus otras órdenes se aplica. Un objetivo o atacante es un mob o jugador de la región: uno de otra región da `out_of_region`, uno que ya no está da `stale_handle`, y el propio mob como objetivo da `bad_argument`. A ningún jugador se le atribuye el daño de un plugin ni un golpe que ordene: un atacante que sea un jugador, o un animal domesticado o caballo con dueño, da `bad_argument`, y un lobo domesticado cuyo tipo reemplaza un plugin no le da nada a su dueño por lo que cause. Con solo envoltorios, únicamente los golpes que causan sus órdenes no le dan nada a su dueño. Un mob al que un jugador hirió en los últimos 100 ticks sigue contando como muerte de ese jugador, como con `/damage` en vanilla.

Los eventos, las tareas y los comandos también pueden dar `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target` y `mob_attack` a un mob aunque un plugin reemplace su IA. Si ambas órdenes son del mismo tipo, prevalece la del proveedor. Consulta [Órdenes a mobs](entities.md#mob-orders).

Cuando ningún plugin reemplaza ya un tipo, u otro plugin se queda con él, sus mobs sueltan el objetivo que el plugin les dio al empezar el siguiente tick; hasta entonces, un plugin desactivado durante el tick conserva su reclamación, sin órdenes. Un cambio solo en los envoltorios de un tipo no suelta nada, porque sus metas siguen ejecutándose. Los efectos que dio un plugin persisten, como los deja `/effect give`.

`sense` puede llamar a [servicios de solo lectura](services.md). `act` también puede llamar a los servicios de `act_services`, cuyos registros y órdenes se preparan hasta que `act` termina con éxito.

### Envoltorios {#wraps}

Una reclamación de `"mob_ai"` sin `replace: true` envuelve la IA del tipo en lugar de reemplazarla. En cada tick, las reclamaciones de un tipo se ejecutan como una sola cadena: sus envoltorios, primero la `priority` más alta y después el plugin que se cargó primero, luego el reemplazo que gana como dice [Quién gana](#who-wins), y luego la IA de vanilla. Una fijación `[mob_ai]` elige el reemplazo y no toca los envoltorios. El host llama a la primera capa, y el `sense` y el `act` de cada capa pueden pasar la llamada adelante:

- `provider_call_next(claim, input)` ejecuta la misma op de la siguiente capa con `input` y devuelve su salida. `claim` es la reclamación para la que llegó la llamada, e `input` es la entrada entera, con su op primero, tal como la recibió la capa o como la cambió.
- `provider_call_vanilla(claim, input)` se salta el resto de la cadena y ejecuta la de vanilla.
- El `sense` de vanilla no devuelve nada, y el `act` de vanilla ejecuta las metas del mob.

El host pasa la entrada y la salida tal como están. Cada una de las dos funciones se ejecuta una vez en una op: una segunda llamada devuelve `wrong_phase`. Una capa que no llama a ninguna termina la cadena ahí.

Con `@override`, el componente de la reclamación tiene ambas como funciones que toman la op y el resto de la entrada tal como los recibió la función:

```calx
import calcite.{AbiError, ENTITY_SNAPSHOT_SIZE, Entity, EntitySnapshot, RegionCtx, Vec3}
import calcite.attrs.{override, plugin}

@plugin(id: "watchers")
pub struct Watchers {
    zombies: Zombies
}

// Zombies keep their goals, but look at the middle of the world.
@override("mob_ai", target: "minecraft:zombie")
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let out = try Zombies.call_next(ctx, op, input)
    if op == 1 and input.len() >= ENTITY_SNAPSHOT_SIZE {
        let me = EntitySnapshot.read(input, 0)
        try ctx.mob_look_at(Entity { raw: me.entity }, Vec3 { x: 0.5, y: me.y + 1.5, z: 0.5 })
    }
    return out
}
```

Las metas se ejecutan donde la cadena llegó a vanilla entre las órdenes de las capas. Las órdenes dadas antes se aplican antes de que se ejecuten las metas, y las dadas después se aplican después de ellas: un `mob_set_target` antes de `provider_call_next` es el objetivo con el que sigue la meta cuerpo a cuerpo de vanilla, y un `mob_look_at` después se impone a `LookAtPlayerGoal`. Solo cuenta la última de cada tipo a cada lado. El daño, la curación y los efectos se aplican al volver el `act` de la primera capa, vengan de donde vengan. Donde la cadena nunca llega a vanilla, no se ejecutan metas en ese tick, y las metas en marcha se quedan como estaban, sin ejecutar su tick ni detenerse. Las metas que los plugins añadieron con `goal_add` se ejecutan con las metas del tipo.

La llamada de una capa corre con el tiempo de quien llama, como la llamada a un servicio, según las reglas de [Servicios](services.md#time): solo empieza mientras a quien llama le queda más que su reserva de 1 ms, su tope es lo menor entre su propio presupuesto y lo que le queda a quien llama menos esa reserva, y una que se detiene o termina tarde se deshace con `budget_exceeded` o `service_failed`. La diferencia es que el tiempo de una capa es suyo, sale de su propio presupuesto de tick y no se cobra a quien llama. Solo tiene la culpa la capa que se pasó de tiempo: una capa interior que terminó dentro de su tiempo no tiene la culpa cuando una exterior se pasa después.

Una capa cuya llamada falla, da un fallo grave o se queda sin tiempo pasa ese estado a la capa que la llamó, y sus órdenes se descartan. Esa capa puede seguir, por ejemplo con `provider_call_vanilla`. Una cadena de llamadas llega como mucho a 4 de profundidad, como la de los servicios: en una cadena de más de 5 capas, la llamada de la quinta a la siguiente devuelve `denied`.

Cuando el plugin de una capa se desactiva durante un tick, las llamadas que llegan a ella devuelven `stale_handle`. Desde el siguiente tick, la cadena se ejecuta sin ella, como con un reemplazo.

Un proveedor de permisos también puede ser una capa. Una comprobación que no puede responder en ese momento, porque se está ejecutando más arriba en la cadena o es el plugin que pregunta desde dentro de su propio `act`, recibe el valor predeterminado del nodo, que se guarda en caché durante el tick como cualquier respuesta. Un proveedor que necesite sus propias respuestas ahí debería guardarlas en su propio estado, no preguntarle al host.

## Planificación de Brain {#brain-schedules}

Usa `brain_sensor_edit` y `brain_behavior_edit` durante la carga para quitar o reordenar entradas nativas de criaturas con Brain, como los aldeanos. No hace falta reclamar su IA. La posición de un comportamiento es relativa a su actividad.

## Metas de mobs {#mob-goals}

Un plugin puede cambiar las metas de un tipo de mob guiado por metas sin quedarse con su IA: quitar una meta de vanilla con `goal_remove`, darle otra prioridad con `goal_move`, o añadir una meta propia con `goal_add`, que `@goal` llama por ti. Necesitan la capacidad `providers` y solo funcionan mientras el plugin se carga. Cada una se aplica a todos los mobs del tipo: a los creados desde entonces, y a los ya cargados desde el siguiente tick.

```calx
import calcite.{AbiError, Entity, EntitySnapshot, GOAL_PHASE_CAN_CONTINUE, GOAL_PHASE_CAN_USE, GOAL_PHASE_START, GOAL_SELECTOR_GOALS, GlobalCtx, RegionCtx, Vec3}
import calcite.attrs.{goal, plugin}
import calcite.kit.{Part}

@plugin(id: "homebound")
pub struct Homebound {
    edits: Edits
    go_home: GoHome
}

// Zombies don't break doors, and look around before they stroll.
pub struct Edits {}

impl Part for Edits {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.goal_remove(String("minecraft:zombie"), GOAL_SELECTOR_GOALS, String("BreakDoorGoal"), -1)
        try ctx.goal_move(String("minecraft:zombie"), GOAL_SELECTOR_GOALS, String("RandomLookAroundGoal"), 8, 6)
    }
}

// A zombie more than 32 blocks from the middle of the world walks back, unless a goal
// with a lower number, such as its attack at 2, holds its legs.
@goal("minecraft:zombie", priority: 4, flags: 1)
pub fn go_home(ctx: RegionCtx, phase: u32, me: EntitySnapshot) -> bool ! AbiError {
    let far = me.x * me.x + me.z * me.z > 1024.0
    if phase == GOAL_PHASE_CAN_USE or phase == GOAL_PHASE_CAN_CONTINUE {
        return far
    }
    if phase == GOAL_PHASE_START {
        try ctx.mob_navigate(Entity { raw: me.entity }, Vec3 { x: 0.5, y: me.y, z: 0.5 }, 1.0)
    }
    return false
}
```

Las metas se nombran por su nombre de clase de vanilla sin el paquete, como `RandomStrollGoal`, en las metas del tipo (`GOAL_SELECTOR_GOALS`, 0) o en sus metas de objetivo (`GOAL_SELECTOR_TARGETS`, 1), con la prioridad con la que el tipo las añade, o -1 para todas las prioridades.

- Un nombre que ninguna meta de vanilla tiene devuelve `not_found`, porque es una errata.
- Un nombre que el tipo no añade, o que solo añade en algunos estados, como `BreakDoorGoal`, que un zombi solo añade cuando puede romper puertas, se acepta. Se aplica dondequiera que el tipo añada la meta, también más tarde, cuando cambian un arma o la dificultad y el mob vuelve a añadirla.
- Un cambio de una meta que ya cubre un cambio anterior, de este plugin o de otro, con la misma prioridad o con alguna de las dos en -1, devuelve `conflict`, así que el plugin que se cargó primero se queda con la meta. Dos cambios de una misma meta nunca se combinan.
- Una meta que se mueve a una prioridad que tiene otra meta conserva su lugar en el orden en que el tipo añade sus metas, que es el orden en que el selector las consulta: de dos metas con la misma prioridad, se consulta primero la que el tipo añade primero. Como en vanilla, una meta toma los controles de una meta en marcha solo cuando su número de prioridad es menor, así que las metas de igual prioridad no se reemplazan entre sí.

Una meta quitada sigue en la lista pero nunca empieza, y no saca valores aleatorios, así que las demás metas se ejecutan como lo harían sin ella. Una que está en marcha cuando se aplica el cambio se detiene en el siguiente tick completo de metas del mob, con su propio `stop`.

`@goal(target, priority:, flags:, targets:, every_tick:)` se pone en `fn(ctx: RegionCtx, phase: u32, me: EntitySnapshot) -> bool`, que también puede fallar con `AbiError`. Añade la meta después de las del tipo, con `priority`, 0 o más. `flags` son los controles que toma, sumados: 1 movimiento, 2 mirada, 4 salto, 8 objetivo. `targets: true` la añade a las metas de objetivo. `every_tick: true` la ejecuta en cada tick, mientras que la mayoría de las metas de vanilla se ejecutan cada dos ticks. Las metas que varios plugins añaden a un tipo van en orden de carga.

El selector de la meta llama a la función mediante la op 2 de `"mob_ai"`, `goal`, con el handle de la meta como objetivo. No hace falta reclamar `"mob_ai"`. `phase` es una de estas, y `me` es el mob tal como está en la llamada:

| Fase | Valor | Se consulta | Respuesta |
| --- | --- | --- | --- |
| `GOAL_PHASE_CAN_USE` | 0 | En cada tick completo de metas, cada dos ticks, mientras no está en marcha y cada uno de sus controles está libre o lo tiene una meta en marcha con un número mayor. | Si empieza. |
| `GOAL_PHASE_CAN_CONTINUE` | 1 | En cada tick completo de metas mientras está en marcha. | Si sigue. |
| `GOAL_PHASE_START` | 2 | Al empezar. | No se lee. |
| `GOAL_PHASE_STOP` | 3 | Al detenerse: dijo que no, otra meta tomó sus controles, o sus controles se desactivaron, como cuando el mob va montado. | No se lee. |
| `GOAL_PHASE_TICK` | 4 | Mientras está en marcha, cada dos ticks, o en cada tick con `every_tick`. | No se lee. |

Las llamadas se ejecutan en el hilo del servidor en mitad del turno del mob, y lo que pueden hacer depende de la fase:

- `can_use` y `can_continue` solo leen, como `sense`. Funcionan `block_get`, `blocks_read`, `world_top_y`, `entities_in_box`, `entity_snapshot` y `random_u64`. Las funciones que cambian algo devuelven `wrong_phase`.
- `start`, `stop` y `tick` también pueden dirigir al mob con `mob_navigate`, `mob_stop`, `mob_look_at`, `entity_set_velocity`, `mob_set_target` y `mob_attack`. Se aplican al volver la llamada, solo la última de cada tipo, como las órdenes de un `act`. `entity_damage`, `entity_heal`, `entity_add_effect` y `entity_remove_effect` devuelven `wrong_phase`.
- `mob_set_target` y `mob_attack` pueden nombrar cualquier mob dentro del rango de seguimiento del mob. Un mob que no sea su objetivo, el mob que lo hirió ni uno de los mobs que su tipo caza se lee como estaba antes de que se moviera ninguna entidad en este tick, como lo muestra `entities_in_box`. `mob_set_target` con un mob fuera de rango le quita el objetivo, y `mob_attack` con uno así no hace nada.
- En todas las fases, los bloques se leen como están en la llamada, con lo que cambiaron los turnos anteriores de este tick, mientras que `entities_in_box` y los handles de otros mobs ven los mobs como estaban antes de que se moviera ninguna entidad en este tick. `goal_remove`, `goal_move` y `goal_add` devuelven `wrong_scope`, las funciones que cambian jugadores o envían payloads devuelven `wrong_phase`, y `service_call` devuelve `denied`.

Una llamada que falla, se queda sin tiempo o devuelve un error responde que no en `can_use` y `can_continue`, y no hace nada en las demás fases. Un `stop` que su plugin no puede responder suelta la ruta del mob donde la meta tiene el control de movimiento, y su objetivo donde tiene el control de objetivo. A un plugin desactivado durante un tick no se le consulta nada más y responde que no hasta el siguiente tick. Entonces se deshacen sus cambios: las metas quitadas vuelven, las movidas vuelven a sus prioridades, y sus propias metas se retiran sin llamar a `stop`, y un mob en el que una estaba en marcha suelta su ruta y su objetivo como arriba. Un tipo con reclamaciones de `"mob_ai"` ejecuta sus metas, incluidas las de los plugins, solo donde su cadena de reclamaciones llega a vanilla, como dice [Envoltorios](#wraps), así que nunca bajo un reemplazo que no llame a vanilla.

Un tipo con una meta de plugin solo se ejecuta en el hilo del servidor, nunca en hilos de trabajo, porque sus metas llaman al plugin en mitad del turno de cada mob. Una meta de plugin cuesta tiempo de tick: 200 zombis con una que responde al instante, junto a otros 400 mobs, añadieron 3,7 ms por tick en una región y 1,9 ms repartidos en cuatro. Quitar o mover metas no saca a un tipo de los hilos de trabajo.

## Costes de rutas {#path-costs}

Un plugin puede cambiar lo que cuestan las rutas de los mobs sin quedarse con la búsqueda de rutas. `path_malus_set` fija el malus de un tipo de mob para un [tipo de ruta](../../../../../docs/plugins/api/types.md#pathtype), el `setPathfindingMalus` de vanilla, y `path_block_type_set` da a un estado de bloque el tipo de ruta que le da la búsqueda de rutas. Necesitan la capacidad `providers` y solo funcionan mientras el plugin se carga.

```calx
import calcite.{AbiError, GlobalCtx, PATH_TYPE_DAMAGING, PATH_TYPE_WATER, REGISTRY_BLOCK, STATUS_BAD_ARGUMENT}
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "thorns")
pub struct Thorns {
    paths: Paths
}

// Zombies keep out of water, and every mob's paths keep a block away from thorns.
pub struct Paths {}

impl Part for Paths {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.path_malus_set(String("minecraft:zombie"), PATH_TYPE_WATER, -1.0f32)
        let thorns = try ctx.registry_register(REGISTRY_BLOCK, String("thorns"), try nbt(#"{template: "minecraft:dead_bush"}"#))
        let state = try ctx.block_states_register(thorns, try nbt(#"{}"#))
        try ctx.path_block_type_set(state, PATH_TYPE_DAMAGING)
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

Registrar el bloque también necesita la capacidad `registries`.

- Un malus se aplica a todos los mobs del tipo: a los creados desde entonces, y a los ya cargados desde el siguiente tick. Prevalece sobre el malus propio del tipo y sobre cualquier cambio que las metas o la navegación del mob le hagan después, como el malus de agua de un lobo mientras sigue a su dueño. -1 mantiene las rutas fuera de los bloques de ese tipo de ruta, 0 no añade nada, y un valor mayor añade eso a cada paso hacia uno de ellos.
- El tipo de ruta de un estado de bloque se aplica a todos los mobs desde el siguiente tick. Los bloques abiertos de alrededor toman su tipo de él como en vanilla: junto a un estado `damaging` son `damaging_in_neighbor`, que cuesta 8 salvo que un malus lo cambie. A un estado solo se le puede dar un tipo que un bloque pueda tener por sí mismo: `blocked`, `open`, `drop_down`, `powder_snow`, `fence`, `lava`, `water`, `rail`, `fire`, `damaging`, `door_open`, `door_wood_closed`, `door_iron_closed`, `leaves`, `sticky`, `avoid_in_air` o `damage_cautious`.
- El ID de un estado de vanilla se obtiene con `block_state_resolve`, como `minecraft:short_grass`, y los ID de los estados de los bloques propios del plugin, con `block_states_register`.
- Un segundo malus para el mismo tipo y tipo de ruta, o un segundo tipo de ruta para el mismo estado, de este plugin o de otro, devuelve `conflict`, así que lo conserva el plugin que se cargó primero.
- Ninguna búsqueda de rutas llama al plugin, así que los mobs siguen buscando en hilos de trabajo, y una grabación se reproduce igual.
- Un mob conserva la ruta que ya encontró hasta que busca otra, así que un cambio, y también deshacerlo, solo afecta a las rutas que los mobs encuentran desde entonces.

Cuando el plugin se desactiva, o se recarga a una versión que ya no hace un cambio, el cambio se deshace en el siguiente tick: los mobs vuelven a los malus de su tipo, con lo que hayan cambiado sus metas, y los estados a sus propios tipos de ruta.

## Combate {#combat}

Un proveedor de `"combat"` calcula los números de un golpe: lo que la armadura, Resistencia, los encantamientos y la resistencia de una bruja dejan de su daño, lo que hace frente al enfriamiento de daño de su víctima, y cómo empuja a su víctima. El objetivo es el tipo de la entidad golpeada, como `minecraft:zombie` o `minecraft:player`, o `*` para todos los tipos. La reclamación de un plugin sobre un tipo ocupa el lugar de su propia reclamación `*` para ese tipo.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{override, plugin}
import std.bytes.{f32_le, put_f32_le}

@plugin(id: "tough")
pub struct Tough {
    zombies: Zombies
}

// Zombies take half the damage vanilla leaves them.
@override("combat", target: "minecraft:zombie", replace: true, ops: 1)
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let vanilla = try Zombies.call_vanilla(ctx, op, input)
    var out = List<u8>()
    put_f32_le(mut out, f32_le(vanilla, 0) / 2.0f32)
    return out
}
```

Un golpe pide tres ops:

- `invulnerability`, la op 2, cuando el golpe se encuentra con el enfriamiento de daño de su víctima. Responde con un `CooldownOut`: el golpe se ignora, cuenta por el daño que supera al del último golpe, o cuenta entero e inicia un nuevo enfriamiento.
- `damage`, la op 0, una vez que el golpe cuenta. Responde con el daño que queda para la absorción y la salud, como un `f32` little-endian.
- `knockback`, la op 3, cada vez que el golpe empuja a su víctima: el empujón propio de la herida, el empujón extra de un ataque, el de un barrido, el de un proyectil por su arma, y el empujón que recibe un jugador por un golpe que su escudo bloquea en parte. Una explosión también la pide, por cada entidad viva que empuja. El `KnockbackIn` de la entrada dice qué empujón es, con qué fuerza, cuánto resiste la víctima y su dirección, con cualquier dirección que vanilla sortea ya sorteada. Responde con la nueva velocidad de la víctima, como un `Vec3`.

La operación 1, `attack_strength`, se ejecuta en los ataques cuerpo a cuerpo de jugadores y criaturas antes del procesamiento del daño del objetivo. Usa la cadena del tipo del atacante, no la de la víctima. `damage` sustituye el daño base calculado; el aporte separado de los encantamientos no cambia. En jugadores, `sweep` y `critical` reemplazan las decisiones de barrido y golpe crítico, y el barrido usa el daño base sustituido. Las criaturas no toman esas decisiones: ambos campos llegan a cero y se ignoran en la respuesta. La [referencia de proveedores](../../../../../docs/plugins/api/providers.md#combat) indica los bytes de entrada y salida de cada op.

`sweep`, op 5, puede omitir cada objetivo secundario o cambiar su daño base antes de encantamientos y escalado, sin añadir objetivos ni eludir las reglas de equipos o PvP.

La operación 4, `shield`, usa la cadena del jugador que bloquea tras las comprobaciones de elegibilidad y antes del desgaste. Puede cambiar el daño bloqueado y la duración base de la desactivación. El servidor sigue aplicando el desgaste, las respuestas, los empujes, el enfriamiento y los sonidos.

Cada op ejecuta la cadena del tipo golpeado: sus envoltorios, sobre el tipo y sobre `*`, primero la `priority` más alta y después el plugin que se cargó primero; luego un reemplazo, una reclamación sobre el propio tipo donde alguna cubra la op y, si no, una reclamación `*`, elegido como dice [Quién gana](#who-wins); y luego vanilla. `[combat]` en `plugins/overrides.toml` fija el reemplazo para un tipo o para `*`, como `"minecraft:zombie" = "tough"`. La fijación de un tipo elige entre las reclamaciones `*` donde ningún plugin reclama el propio tipo, y una fijación `*` no se aplica a un tipo que su plugin reclama por separado. Una capa pasa la op adelante una vez, con `call_next` o con `call_vanilla` de su componente pero no con ambos, y con la entrada entera de la op, cambiada o no. Una segunda llamada recibe `wrong_phase`. La respuesta de vanilla se calcula solo a partir de esa entrada, así que un envoltorio puede cambiar un golpe cambiando lo que pasa adelante. `ops:` en `@override`, o `provider_claim_ops`, limita una reclamación a algunas ops, `1 << op` por cada una. Para las demás, la cadena se ejecuta como si la reclamación no estuviera.

Las ops se ejecutan en el hilo del servidor en mitad del golpe, y solo leen: las funciones que cambian algo devuelven `wrong_phase`, y `service_call` y `event_fire` devuelven `denied`. El `EntitySnapshot` de la víctima y el `DamageSource` de la entrada son los del propio golpe, en vivo. Las demás lecturas de entidades no son en vivo. `entity_snapshot`, `entities_in_box` y las lecturas de jugadores ven el mundo de la víctima como estaba al empezar el tick, antes de sus paquetes, o, para un golpe en una tarea entre ticks, como la de un comando RCON, como estaba al empezar esa tarea, o, para uno que provocan cambios de plugins entre ticks fuera de una tarea, como estaba al aplicarse esos cambios. Un atacante que se movió antes en el tick se lee donde estaba entonces, y un proyectil no se encuentra. Un atacante que reapareció, cambió de dimensión o entró desde entonces aparece en el `DamageSource` con el handle que tiene ahora, que `entity_snapshot` aún no conoce, así que da `stale_handle`. Tras una recarga en el tick, las entidades se leen como estaban al terminar la recarga. Las lecturas de bloques son en vivo en el momento del golpe, como en [Metas de mobs](#mob-goals). `random_u64` saca valores de un flujo propio del plugin, aparte de los aleatorios de vanilla, así que una grabación se reproduce igual.

Cuando una llamada da un fallo grave, se queda sin tiempo, devuelve un error o responde fuera de rango, ese golpe usa la respuesta de vanilla, igual que la op cuando el plugin de su primera capa se desactivó durante el tick. Cuando falla una capa posterior, la capa que le pasó la op no recibe respuesta, sino un estado: `service_failed` si dio un fallo grave, respondió fuera de rango o se pasó de su propio tiempo, `budget_exceeded` si se acabó el tiempo de la capa que se la pasó, `stale_handle` si su plugin se desactivó durante el tick, o si no el error que devolvió. Luego la capa que se la pasó responde o falla por su cuenta. Fuera de rango es una respuesta de `damage` que no tenga 4 bytes, o que sea negativa, NaN o infinita; o una respuesta de `invulnerability` que no sea un `CooldownOut`, tenga un resultado desconocido, sea `full` con un enfriamiento fuera de 0 a 1200 ticks, o sea `excess` para un daño no mayor que `last_hurt`; o una respuesta de `knockback` que no sea un `Vec3`, o que tenga una parte NaN, infinita o de más de 10 en cualquier sentido.

Un mob cuyo tipo cubre una reclamación para `damage`, `invulnerability` o `knockback` solo se ejecuta en el hilo del servidor, nunca en un hilo de trabajo, porque sus heridas llaman al plugin en mitad de su turno. Por eso una reclamación `*` que cubre esas ops mantiene a todos los mobs vivos en el hilo del servidor, salvo los de los tipos que su plugin reclama aparte sin ninguna de esas ops, y el servidor registra una línea al cargar por cada plugin que hace una. Reclama en su lugar los tipos que cambias, o limita una reclamación `*` con `ops:` a ops que no mantienen a los mobs ahí. Una reclamación de `minecraft:player` no mantiene ningún mob ahí.

Mover mobs al hilo del servidor puede ordenar sus efectos, como los IDs y las semillas de lo que sueltan, de otra forma frente a los mobs de otras regiones, así que los paquetes pueden diferir de una ejecución sin plugin, aunque cada capa pase cada op sin cambios y cada golpe reciba la respuesta de vanilla. Son los mismos con uno o varios hilos de trabajo y en una reproducción. Las reclamaciones de `mob_ai` mueven los mobs de la misma forma.

## Reglas de bloques {#block-rules}

Un proveedor de `"block_rules"` se encarga de lo que hace un bloque, de vanilla o personalizado. El objetivo es el ID del bloque, como `minecraft:redstone_lamp`, o el de un bloque personalizado. `*` falla con `unsupported`, porque una reclamación sobre todos los bloques convertiría cada actualización de vecinos en una llamada a un plugin. Un plugin puede reclamar un bloque personalizado que añade otro plugin, aunque ese plugin cargue después. Un objetivo que no nombra ningún bloque una vez cargados todos los plugins no reclama nada.

```calx
import calcite.{AbiError, BLOCK_RULE_ACTION_KEEP, BlockRuleAnswer, RegionCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "steady")
pub struct Steady {
    lamps: Lamps
}

// Redstone lamps stay as they are when a block beside them changes.
@override("block_rules", target: "minecraft:redstone_lamp", replace: true, ops: 1)
pub fn lamps(_ctx: RegionCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    return BlockRuleAnswer { action: BLOCK_RULE_ACTION_KEEP }.encode()
}
```

`neighbor_changed`, la op 0, se ejecuta donde se ejecutaría `neighborChanged` de vanilla: cuando cambia un bloque junto al bloque reclamado, en cualquier tipo de actualización de vecinos, y también en bloques como la piedra que los caminos rápidos de vanilla se saltan. Su entrada es un `BlockNeighborCall`, y responde con un `BlockRuleAnswer`:

- `vanilla`: se ejecuta el código propio del bloque, como sin reclamación. En un bloque personalizado, es el código de su plantilla y luego su callback `neighbor`.
- `keep`: no se ejecuta nada y el bloque se queda como está. El callback `neighbor` de un bloque personalizado tampoco se ejecuta.
- `set`: el bloque pasa al estado de la respuesta, como hace `setBlock` con las banderas 3, y no se ejecuta nada más, tampoco el callback.

`random_tick`, la op 1, recibe un `BlockTickCall` y devuelve el mismo `BlockRuleAnswer`. Solo se ejecuta para estados que ya reciben ticks aleatorios. Para un bloque personalizado, solo `vanilla` ejecuta su plantilla y luego su callback `random_tick`. El fluido conserva su tick aleatorio independiente, según el estado al que le tocó el tick.

`redstone_power`, la op 2, lee la señal débil o directa de un bloque reclamado. Recibe un `BlockPowerCall`: `face` apunta desde quien lee hacia el bloque, y `direct` es 0 para señal débil o 1 para directa. Devuelve un `i32` en formato little-endian de 0 a 15. Una respuesta inválida usa vanilla, que lee la señal sin volver a entrar en la cadena. La reclamación no cambia si el bloque es fuente o conductor y no se ejecuta durante la generación del mundo. Para reclamar solo esta op, pasa `ops: 4` o llama a `provider_claim_ops` con la máscara 4 durante la carga.

La [referencia de proveedores](../../../../../docs/plugins/api/providers.md#block_rules) indica los bytes de entrada y salida de cada op.

Cada op ejecuta la cadena del bloque: sus envoltorios, primero la `priority` más alta y después el plugin que se cargó primero; luego un reemplazo, elegido como dice [Quién gana](#who-wins); y luego vanilla. `[block_rules]` en `plugins/overrides.toml` fija el reemplazo para un bloque, como `"minecraft:redstone_lamp" = "steady"`. Una capa puede llamar a `call_next` y a `call_vanilla` de su componente como mucho una vez cada una. Para los vecinos, la respuesta de vanilla es `vanilla`, y el código de vanilla se ejecuta cuando la cadena vuelve, así que una cadena que pasa adelante todas las ops no cambia nada. Un tick ejecuta las reclamaciones de los plugins activados al empezar.

Las ops se ejecutan en el hilo del servidor en mitad de la actualización, y solo leen: las funciones que cambian algo devuelven `wrong_phase`, y `service_call` y `event_fire` devuelven `denied`. Las lecturas de bloques son en vivo, como está el mundo en la actualización. `random_u64` saca valores de un flujo propio del plugin, aparte de los aleatorios de vanilla, así que una grabación se reproduce igual.

Cuando una llamada da un fallo grave, se queda sin tiempo, devuelve un error o responde fuera de rango, esa actualización usa la respuesta de vanilla. Fuera de rango es una respuesta que no sea un `BlockRuleAnswer`, tenga una acción desconocida, o sea `set` con un estado que el servidor no tiene.

## Reglas de fluidos {#fluid-rules}

Reclama `minecraft:water` o `minecraft:lava`, incluida el agua de los bloques anegados. Puedes envolver o reemplazar operaciones con la máscara `1` para `scheduled_tick`, `2` para `spread` o `3` para ambas. Las llamadas pueden leer el mundo activo, pero no modificarlo.

`scheduled_tick` solo se ejecuta si el fluido actual coincide con el del tick programado. La respuesta puede delegar en vanilla, dejar la celda intacta durante ese tick o cambiar la pérdida por bloque, la distancia de búsqueda de pendientes, el retraso base y la formación de fuentes. `spread` se ejecuta antes de cada colocación elegida. Un veto omite la colocación sin buscar otro destino.

Delegar en vanilla devuelve un marcador sin tocar el mundo. El servidor aplica la respuesta final una sola vez y usa vanilla si la respuesta falla o no es válida. El posprocesado de chunks, las columnas de burbujas, los ticks aleatorios de lava y las corrientes de entidades no llaman a este proveedor.

## Búsqueda de rutas {#pathfinding}

Reclama `pathfinding` para un tipo de criatura en modo de reemplazo o envoltorio. Usa `provider_claim_ops` para elegir `find_path`, `node_cost` o ambos. `find_path` recibe uno o varios objetivos como registros `BlockPos` consecutivos sin contador; el formato con un solo objetivo no cambia. La ruta de sustitución se asocia al objetivo más cercano a su último punto por distancia Manhattan; en caso de empate se elige el primero. `node_cost` sigue limitado a búsquedas de un solo objetivo.

`find_path` devuelve puntos `BlockPos` en orden o una respuesta vacía si no hay ruta. Para delegar en la siguiente reclamación, llama a `provider_call_next` con la entrada original. `provider_call_vanilla`, y `provider_call_next` después de la última reclamación, devuelven un único byte cero como marcador de vanilla, no una ruta. El plugin puede reenviar o reemplazar el marcador, pero no inspeccionar ni modificar la ruta vanilla. Cuando termina la cadena, el servidor ejecuta una sola búsqueda vanilla sin costes personalizados si la respuesta final es el marcador, la llamada falla o la respuesta no es válida. Una sustitución válida no ejecuta ninguna búsqueda. `node_cost` solo interviene en búsquedas que `find_path` no intercepta. Sustituye la penalización vanilla de un candidato; un valor negativo bloquea el nodo.

## Proveedores {#providers}

Cada proveedor indica la característica que necesita. Un plugin puede comprobar una característica con `has_feature` antes de depender de ella.

| Proveedor | Característica | Ops | Qué cubre |
| --- | --- | --- | --- |
| `"worldgen"` | `worldgen` | 0 `stage`, 1 `spawn_position`, 2 `locate_structure`, 3 `init`, 4 `shutdown`, 5 `locate_biome`, 6 `base_height` | La generación de chunks de una dimensión, entera o por etapas. Consulta [Generación de mundos](worldgen.md). |
| `"chunk_storage"` | `dynamic_worlds` | 0 `load`, 1 `save`, 2 `flush` | Las ops antiguas de almacenamiento de chunks enteros, que no se pueden reclamar. En su lugar, un plugin ofrece el almacenamiento de un mundo con `storage_claim`. Los archivos de su almacén admiten `storage_file_read_at`, `storage_file_write_at` y `storage_file_size`. `storage_current_handle` devuelve el handle del almacén en cualquier llamada de almacenamiento. Consulta [almacenamiento de chunks](../../../../../docs/plugins/STORAGE.md). |
| `"mob_ai"` | `providers` | 0 `sense`, 1 `act`, 2 `goal` | La IA de un tipo de mob, en una fase de solo lectura y otra que modifica, y las metas que añaden los plugins. |
| `"pathfinding"` | `providers` | 0 `find_path`, 1 `node_cost` | Búsquedas de rutas y costes de nodos para mobs. |
| `"spawning"` | `providers` | 0 `natural`, 1 `special`, 2 `spawner_block`, 3 `trial_spawner`, 4 `caps`, 5 `raid_wave`, 6 `spawner_minecart` | Los spawners naturales y especiales. |
| `"combat"` | `providers` | 0 `damage`, 1 `attack_strength`, 2 `invulnerability`, 3 `knockback`, 4 `shield`, 5 `sweep` | Daño, armadura, encantamientos, retroceso, ataques de barrido, escudos y el enfriamiento de daño. Consulta [Combate](#combat). |
| `"physics"` | `providers` | 0 `move` | Desplazamiento antes de la colisión de las criaturas controladas por el servidor y reclamadas por el proveedor. |
| `"block_rules"` | `providers` | 0 `neighbor_changed`, 1 `random_tick`, 2 `redstone_power` | El comportamiento de los bloques, tanto personalizados como de vanilla. Consulta [Reglas de bloques](#block-rules). |
| `"fluid_rules"` | `providers` | 0 `scheduled_tick`, 1 `spread` | Propagación programada de agua y lava. Consulta [Reglas de fluidos](#fluid-rules). |
| `"loot"` | `providers` | 0 `roll` | Tiradas de tablas de botín. Consulta [Botín](#loot). |
| `"recipes"` | `providers` | 0 `match` | Coincidencia de recetas y sus resultados. Consulta [Recetas](#recipes). |
| `"trades"` | `providers` | 0 `offers` | Ofertas de los aldeanos y del comerciante errante. |
| `"auth"` | `providers`, `auth` | 0 `login` | [Inicios de sesión directos en modo sin conexión e identidades locales de confianza](#authentication). |
| `"permissions"` | `providers` | 0 `check` | Comprobaciones de permisos. |
| `"view"` | `providers` | 0 `chunk`, 1 `entity` | Lo que se envía a cada jugador, para bloques por jugador y disfraces. |
| `"feature"` | `feature_types` | 0 `place` | Un tipo de característica del plugin, para las características de los paquetes de datos. Consulta [Tipos de característica](worldgen.md#feature-types). |

La [referencia de proveedores](../../../../../docs/plugins/api/providers.md) indica los bytes de entrada y salida de cada op.

Se enrutan hoy: `"auth"`, `"block_rules"`, `"combat"`, `"feature"`, `"fluid_rules"`, `"loot"`, `"mob_ai"`, `"pathfinding"`, `"permissions"`, `"physics"`, `"recipes"`, `"spawning"`, `"trades"`, `"worldgen"`. Reclamar cualquier otro proveedor falla con `unsupported`, así que un plugin con un `@override` para él no carga. Se llama a todas las ops de estos proveedores. Una reclamación de `"worldgen"` hecha sin `stages:` solo cubre la etapa `terrain`.

Reclama una categoría como `minecraft:monster` para `natural`, o `minecraft:phantom`, `minecraft:patrol`, `minecraft:cat`, `minecraft:zombie_siege` o `minecraft:wandering_trader` para `special`. Ambas operaciones devuelven una lista NBT binaria (vacía para suprimir) o el byte `0` para vanilla. Usa `provider_claim_ops` para activar `caps` y cambiar los límites globales, regionales o locales de una categoría. Reclama `minecraft:spawner` o `minecraft:trial_spawner` para delegar, omitir o sustituir SpawnData en un ciclo o intento. Se excluye la generación al crear chunks.

Reclama `minecraft:spawner_minecart` por separado para `spawner_minecart` (operación 6, API 1.126). El servidor consulta una vez antes de los intentos de `SpawnCount` de cada ciclo que toca ejecutar. Usa `cart` para distinguir las vagonetas durante la llamada aunque compartan un bloque. El identificador no concede acceso a la entidad. No lo guardes. `world` indica la dimensión y `pos` el bloque que ocupa la vagoneta. Devuelve el byte `0` para usar `spawn_data`, el byte `1` para omitir todos los intentos sin reiniciar la espera o un compuesto SpawnData de reemplazo para este ciclo. Si la respuesta es incorrecta, el tipo es desconocido o se trata de un jugador, se usan los datos originales.

Reclama `minecraft:raid` para `raid_wave`. Se llama una vez tras elegir el bloque y antes de sortear la composición. Delegar devuelve el marcador de vanilla, no las criaturas. Omitir cuenta una oleada y conserva la cuenta atrás normal. El servidor valida toda la lista con los máximos por tipo, dificultad, oleada y bonificación, incluidos los jinetes que añade y monta. Las posiciones quedan dentro del bloque a la altura de vanilla. El servidor conserva el estado, la barra, el presagio, los capitanes y el seguimiento de criaturas y oleadas.

Al reemplazar una patrulla, el primer saqueador aceptado la lidera y el servidor aplica a los saqueadores la configuración original de la patrulla. Por cada vendedor ambulante aceptado en un reemplazo de vendedor, el servidor fija su hogar, busca lugares para sus dos llamas atadas y restablece la probabilidad de aparición del vendedor.

`"physics"` llama a `move` antes de la colisión durante el desplazamiento propio de una criatura controlada por el servidor cuyo tipo se haya reclamado. Reclama un tipo concreto de criatura de vanilla. Las capas se ejecutan por prioridad y orden de carga, seguidas por el reemplazo elegido. La llamada de solo lectura recibe el estado actual de la criatura y su desplazamiento previsto. Devuelve un vector finito de hasta 10 bloques por eje o delega sin cambiar el movimiento original. Las respuestas no válidas usan vanilla. Las colisiones, el daño por caída, los efectos de los bloques y el movimiento de jugadores, vehículos y proyectiles no cambian.

## Botín {#loot}

El proveedor 8, operación 0 (`roll`), se ejecuta después de que el servidor tire una tabla de botín reclamada por un plugin. Reclama una tabla por su ID completo, como `minecraft:gameplay/piglin_bartering` o `minecraft:entities/blaze`. Las capas se ejecutan por prioridad descendente y orden de carga, antes del reemplazo elegido.

El servidor tira la tabla antes de preguntar, así que una reclamación nunca cambia los sorteos de vanilla. Delega una sola vez con la entrada original. `provider_call_next` pasa a la siguiente capa o a vanilla, y `provider_call_vanilla` devuelve las pilas que ya salieron.

Con `import calcite.loot_roll.{LootRoll}`, usa `try LootRoll.read(op, input)` en un manejador `@override` o `try LootRoll.from_input(input)` para el búfer completo de `invocation_input`. La instantánea puede omitir la herramienta guardada en `tool` y las entidades que intervienen en la tirada. Por ejemplo, puede faltar `attacking_player` y también su perfil `player`. Se ignoran los campos desconocidos. Una operación incorrecta, campos mal formados o bytes sobrantes al final producen `bad_layout`. Al delegar, conserva los bytes originales sin cambios.

La entrada es el ID `u32` en little-endian y luego un compuesto NBT sin nombre. Los campos que la tirada no tiene se omiten.

| Campo | Tipo | Qué es |
| --- | --- | --- |
| `table` | cadena | El ID de la tabla. |
| `seed` | long | La semilla propia de la tirada, o 0 si usa la secuencia aleatoria de la tabla o el azar del mundo. |
| `world` | long | El identificador del mundo. |
| `luck` | float | La suerte usada en la tirada. |
| `origin` | lista de tres doubles | Dónde ocurre la tirada. |
| `tool` | compuesto | La herramienta, como pila de objetos guardada. |
| `state` | int | El ID del estado del bloque, como lo da `block_get`. |
| `damage_type` | cadena | Qué mató a la entidad, como `minecraft:player_attack`. |
| `this`, `attacker`, `direct_attacker`, `attacking_player`, `interacting_entity`, `target_entity` | compuesto | Las entidades, con los nombres que les da vanilla. |

Cada entidad tiene una cadena `type` y, si se conocen, `pos` (tres doubles) y `entity`, su identificador como long. Un jugador tiene además `player`, su identificador como long, y las cadenas `uuid` y `name`. Cuando muere un mob, `this` es el mob y `attacking_player` es el jugador al que se atribuye la muerte.

Devuelve una lista NBT sin nombre de pilas de objetos guardadas (`id`, `count`, `components`). Una lista vacía no suelta nada. El servidor usa las pilas de vanilla si la llamada falla, si alguna pila no se puede leer o supera el máximo de su objeto, o si la lista tiene más de 1024 pilas. Las llamadas no pueden cambiar el mundo, y la entrada es todo lo que pueden leer de la tirada. Usa los identificadores para reconocer entidades y jugadores de los eventos, o guárdalos para una llamada posterior. `random_u64` usa una secuencia propia del plugin.

El servidor pregunta por las muertes de mobs, jugadores y soportes para armaduras, el trueque con piglins, la pesca, el esquilado, el cepillado, la recogida de bayas, el tallado de calabazas, el arado, los regalos y objetos que dejan los mobs, el equipo de los mobs, los generadores de desafío, las bóvedas, las recompensas de progresos y `/loot` con una tabla con nombre.

No pregunta por estas tiradas:

- Lo que sueltan los bloques, incluido `/loot mine`. Cámbialo con `drops` en el evento `block_break`.
- Los cofres, otros contenedores y los vehículos con cofre.
- Lo que obtiene un dispensador al usar un objeto en un bloque, como esquilar una colmena.
- Una tabla dentro de otra. Reclama la exterior.
- Una tabla escrita en línea y el objeto que muestra una bóveda.
- Lo que una [instancia live](live-instance.md) tira o mata en sus propias llamadas.

Para añadir grupos a una tabla, incluidas estas, usa [`loot_table_add`](registries.md#loot-tables).

Reclamar una tabla de vanilla de `blocks/`, `chests/`, `barrels/`, `dispensers/` o `pots/` falla con `unsupported`, salvo las recompensas de bóveda `minecraft:chests/trial_chambers/reward` y `minecraft:chests/trial_chambers/reward_ominous`. El servidor no puede saber dónde tira un paquete de datos sus propias tablas, así que una reclamación sobre una de ellas carga aunque nunca se pregunte por ella.

## Recetas {#recipes}

El proveedor 9, operación 0 (`match`), se ejecuta cuando el servidor busca la receta que corresponde a unos objetos. Reclama un tipo de receta: `minecraft:crafting`, `minecraft:smithing`, `minecraft:smelting`, `minecraft:blasting`, `minecraft:smoking` o `minecraft:campfire_cooking`. Cualquier otro tipo falla con `unsupported`. Las capas se ejecutan por prioridad descendente y orden de carga, antes del reemplazo elegido.

El servidor busca la receta de vanilla antes de preguntar. Delega una sola vez con la entrada original. `provider_call_next` pasa a la siguiente capa o a vanilla, y `provider_call_vanilla` devuelve la receta ya encontrada.

La entrada es el ID `u32` en little-endian y luego un compuesto NBT sin nombre.

| Campo | Tipo | Qué es |
| --- | --- | --- |
| `type` | cadena | El tipo de receta. |
| `world` | cadena | El ID del mundo en el que ocurre, como `minecraft:the_nether`. |
| `inputs` | lista de compuestos | Una pila de objetos guardada por cada hueco, siempre con cantidad 1, o un compuesto vacío si el hueco está vacío. En la herrería son la plantilla, la base y el añadido. Al cocinar hay un solo objeto. |
| `width`, `height` | int | Solo en la fabricación: el tamaño de la cuadrícula, sin las filas y columnas vacías de los bordes. |
| `crafter` | byte | Solo en la fabricación: 1 si pregunta un fabricador. |

No devuelvas ningún byte si ninguna receta corresponde. Si no, devuelve un compuesto NBT sin nombre.

| Campo | Tipo | Qué es |
| --- | --- | --- |
| `recipe` | cadena | El ID de una receta que existe y es de este tipo. |
| `result` | compuesto | Opcional. La pila de objetos que hace, con cualquier componente. Sin él, lo que la propia receta hace con estos objetos. |
| `remaining` | lista de compuestos | Opcional, solo en la fabricación: lo que queda en cada hueco, en el orden de `inputs`, o un compuesto vacío si no queda nada. Sin este campo, cada objeto deja lo mismo que en vanilla. |

Responde solo según la entrada. El servidor guarda cada respuesta por mundo hasta que cambian las recetas o las reclamaciones, y no dice quién fabrica. Un horno o una hoguera vuelve a preguntar después de 20 ticks.

Una receta añadida con `recipe_add` que tiene `calcite:by_claim` en verdadero solo corresponde donde la nombra una reclamación.

Si una llamada se bloquea, agota su tiempo, devuelve un error o da una respuesta que no se puede leer, el registro lo dice y cuenta la receta de vanilla. Una receta con `calcite:by_claim` no corresponde en ese caso. El siguiente cambio en los objetos vuelve a preguntar.

`recipe_match` y las tablas de botín que funden un objeto no preguntan.

## Comercio {#trades}

El proveedor 10, operación 0 (`offers`), solo se ejecuta al generar ofertas. Reclama `minecraft:villager` o `minecraft:wandering_trader`. Las capas se ejecutan por prioridad descendente y orden de carga, antes del reemplazo elegido. Delega una sola vez con la entrada original: `provider_call_next` llama a la siguiente capa o devuelve las ofertas de vanilla; `provider_call_vanilla` devuelve ese mismo lote sin volver a generarlo.

Tras el ID `u32` en little-endian viene un compuesto NBT sin nombre con `trader` y `profession` como cadenas y `level` como entero. El comerciante ambulante usa `minecraft:none` y nivel 1. Devuelve una lista NBT sin nombre de ofertas guardadas (`buy`, `sell`, `buyB` opcional y los campos de precio, existencias y XP). Una lista vacía suprime el lote; un fallo o una lista inválida conserva vanilla. La reposición, los precios, el pago y la XP siguen a cargo del servidor.

En un `@override`, pasa `op` e `input` a `TradeDraw.read`. Para una llamada directa usa `TradeDraw.from_input` con el identificador de la operación incluido. Esta función añade un libro a las ofertas de un bibliotecario de nivel 2 a partir de la respuesta de `call_next`.

```calx
import calcite.{AbiError}
import calcite.trade_offers.{TradeDraw, TradeItem, TradeOffer, read_offers, write_offers}

fn add_book(op: u32, input: List<u8>, delegated: List<u8>) -> List<u8> ! AbiError {
    let draw = try TradeDraw.read(op, input)
    if draw.profession != "minecraft:librarian" or draw.level != 2 { return delegated.copy() }
    var offers = try read_offers(delegated)
    var book = TradeOffer.new(TradeItem.new("minecraft:emerald"), TradeItem.new("minecraft:book"))
    book.buy_b = some(TradeItem.new("minecraft:leather", 2))
    book.xp = 3
    offers.push(book)
    return try write_offers(offers)
}
```

`read_offers` devuelve copias independientes en el orden del sorteo. Cada `TradeItem` admite de 1 a 99 unidades. Los componentes indicados para el pago deben coincidir exactamente. Solo en el resultado puedes eliminar un componente con un compuesto vacío bajo una clave que empiece por `!`. `write_offers` comprueba los valores numéricos guardados y limita a 1 MiB tanto el tamaño codificado como la memoria contabilizada. El servidor valida los nombres de los objetos y componentes y calcula el precio para el cliente.

En esta oferta, el cliente paga cuatro esmeraldas por una brújula con nombre propio y brillo de encantamiento.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{ItemEdit, new_item}
import calcite.trade_offers.{TradeCosts, TradeItem, TradeOffer}

pub fn custom_trade(ctx: RegionCtx) -> TradeOffer ! AbiError {
    var compass: ItemEdit = try new_item("minecraft:compass")
    try compass.named("North Star")
    try compass.glint(true)
    let emeralds = try new_item("minecraft:emerald", 4)
    var costs = TradeCosts.new()
    try costs.add(try TradeItem.cost(ctx, emeralds))
    return try costs.offer(try TradeItem.result(ctx, compass))
}
```

El coste exige que coincida el valor de cada componente que hayas fijado explícitamente, aunque sea el valor predeterminado del objeto. Usa `reset` para excluir ese componente del precio. Usa `item.edit(ctx)` para volver a obtener un `ItemEdit` del coste o del resultado. Falla si la cantidad de un coste supera el límite de la pila. Los costes no admiten eliminaciones de componentes. Después de `remove_data`, llama también a `reset("custom_data")`. Las conversiones rechazan `calcite:inactive_enchantments` en la raíz y los campos guardados adicionales.

`TradeCosts.new()` empieza con una lista vacía. Usa `offer.costs()` para partir de los costes de una oferta. `add` añade un coste al final y `replace` sustituye la lista. `items()` devuelve una copia en el mismo orden. `remove(0)` quita el primero y lo devuelve. `costs.offer(sell)` y `offer.with_costs(costs)` necesitan uno o dos costes.

`offer.adjust_item(ctx, item)` copia una pila válida y solo cambia la cantidad según las condiciones guardadas de la oferta y el límite de esa pila. Las existencias y los datos del cliente quedan intactos. Llama a `trade_price`, disponible desde la API 1.140.

Usa `offer.adjusted_buy(ctx)` para el primer coste con el ajuste guardado o `offer.villager_buy(ctx, 10, some(0))` para un cliente con reputación 10 y Héroe de la aldea I. Omite el último argumento si no hay efecto. Ambos devuelven una copia con la demanda y el límite de la pila aplicados. No cambian el segundo coste, comprueban las existencias ni abren un menú. Ambos llaman a `trade_price` con una sola oferta.

Con `offer.keep_special_price = true` se conserva `special_price` al cambiar de cliente y reponer existencias. Se omiten las bonificaciones y los recargos por reputación y Héroe de la aldea. La demanda aún puede cambiar el precio. Usa un multiplicador cero para ignorarla también.

Antes de usar `keep_special_price` o `trade_price`, comprueba que `ctx.abi_version()` devuelva al menos `0x1008c` (API `1.140`). Los servidores anteriores aceptan un valor de `api_version` con la misma versión principal. Descartan la marca en el momento de sortear la oferta, por lo que el siguiente cliente puede cambiar el precio especial sin previo aviso. Vanilla también ignora la marca.

Para consultar un precio en una región, pasa el valor `i64` de `weighted()` directamente a `villager_buy`. Este ejemplo supone que el cliente no tiene el efecto Héroe de la aldea. Si faltan los rumores o la entrada del cliente, la reputación es cero. Los errores de lectura se propagan.

```calx
import calcite.{AbiError, Entity, RegionCtx, STATUS_UNSUPPORTED, Uuid}
import calcite.gossip.{VillagerGossip}
import calcite.trade_offers.{TradeItem, TradeOffer}

pub fn customer_quote(ctx: RegionCtx, villager: Entity, customer: Uuid, offer: TradeOffer) -> TradeItem ! AbiError {
    if (try ctx.abi_version()) < 0x1008c { fail AbiError { code: STATUS_UNSUPPORTED } }
    var reputation: i64 = 0
    if let saved = try VillagerGossip.read(ctx, villager) {
        if let points = saved.by_target.get(customer) { reputation = points.weighted() }
    }
    return try offer.villager_buy(ctx, reputation)
}
```

Referencia (en inglés): [proveedor](../../../../../docs/plugins/api/provider.md), [proveedores](../../../../../docs/plugins/api/providers.md).
