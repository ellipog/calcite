---
title: Instancias live
description: Cómo conservar la memoria de un plugin nativo desde el inicio hasta la descarga, cambiar mundos, entidades y jugadores al momento en el hilo del servidor, y en qué fijarse.
---

# Instancias live

Un plugin con la capacidad `live` tiene una instancia live: un valor propio del plugin que se queda en memoria entre llamadas. El servidor la llama en el hilo del servidor, y lo que cambia con las funciones `live_*` cambia al momento, así que la línea siguiente ya lee el bloque, la entidad o la pila nuevos. Está pensada para mods con máquinas, redes o vehículos propios, donde un cambio lleva a otro dentro del mismo tick.

Solo pueden tener una los plugins nativos compilados con el SDK 1.22 o posterior: `abi.live_call` necesita la parte nativa del SDK. El servidor no carga ningún otro plugin al que se le haya concedido `live`.

## Cuándo usar una {#when-to-use-one}

| Usa una instancia live para | Usa la API normal para |
| --- | --- |
| Bloques y entidades cuyo estado guardas como structs y calculas en cada tick. | Comandos, chat, permisos, economía, protección y otros plugins que reaccionan a un evento y terminan. |
| Cambios que dependen de lo que hizo el cambio anterior, como mover una pila por cinco contenedores en un tick. | Cambios que pueden esperar al final de la llamada, con `block_set` o `blocks_write`. |
| Puntos de enganche que los eventos no tienen, como cualquier uso de cualquier bloque antes de que el bloque haga nada. | Cancelar o cambiar lo que hacen los jugadores, con los [eventos](events.md) y sus prioridades. |
| Menús con ranuras propias, y clientes con tu mod. | Menús de cofre y diálogos en clientes de vanilla, con los [inventarios](inventories.md). |

La API normal también hace mejor esto:

- Un manejador que falla no cambia nada. Una llamada live que falla ya ha cambiado lo que ha cambiado.
- Un manejador tiene un presupuesto de tick, así que un plugin lento se detiene. Una llamada live puede retener el servidor un minuto.
- Los registros guardados con [`@save`](data-and-config.md) se guardan por ti. Lo que una instancia live tiene en memoria se pierde si no lo escribe.
- Alrededor de los manejadores sigue el resto del trabajo del tick donde es posible. Durante una llamada live, el resto del tick espera.
- El plugin también se puede compilar como [WebAssembly](wasm.md).

Un plugin con una instancia live puede seguir usando la mayor parte de la API normal: consulta [las llamadas normales](#the-ordinary-api).

## Ejemplo {#example}

Usar un cristal hace crecer sobre él una columna de vidrio de hasta 8 bloques de alto, en una sola llamada. La instancia recuerda cuántos bloques ha hecho crecer desde que empezó.

```calx
import calcite.{AbiError, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockUseCall, CALL_KIND_CALLBACK, CALL_KIND_LIVE, GlobalCtx, LIVE_CALL_START, LOG_LEVEL_ERROR, LOG_LEVEL_INFO, LiveCtx, REGISTRY_BLOCK, REGISTRY_ITEM, STATUS_BAD_ARGUMENT, World}
import calcite.abi
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "crystals", name: "Crystals", version: "0.1.0", api: "1.22")
pub struct Crystals {
    crystal: Crystal
}

pub struct Crystal {}

impl Part for Crystal {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try ctx.registry_register(REGISTRY_BLOCK, String("crystal"), try nbt(#"{shown: "minecraft:amethyst_block", hardness: 1.5f, item: "crystals:crystal", callbacks: ["use"]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("crystal"), try nbt(#"{block: "crystals:crystal", base: "minecraft:amethyst_block"}"#))
    }

    fn part_call(token: u64, kind: u32, target: u64, data: List<u8>) -> i32? {
        if kind != CALL_KIND_LIVE and kind != CALL_KIND_CALLBACK { return none }
        return some(abi.live_call(token, kind, target, u32.wrap(data.len()), create))
    }
}

fn create() -> dyn abi.LiveInstance { return Grower {} }

/// Stays in memory between calls.
struct Grower {
    air: u32 = 0
    glass: u32 = 0
    grown: i32 = 0
}

impl abi.LiveInstance for Grower {
    fn call(mut self, ctx: u64, kind: u32, target: u64, input_len: u32) -> i32 {
        let c = LiveCtx { token: ctx }
        var input = List<u8>()
        if input_len > 0 {
            let n = abi.invocation_input(ctx, mut input)
            if n < 0 { return n }
        }
        match self.run(c, kind, target, input) {
            ok(handled) => if handled { return abi.invocation_output(ctx, [1]) },
            // A negative status is a fault, so a failed call is only logged.
            err(e) => if let err(_) = c.log(LOG_LEVEL_ERROR, "call {kind} {target}: {e.name()}") {},
        }
        return 0
    }
}

impl Grower {
    fn run(mut self, c: LiveCtx, kind: u32, target: u64, input: List<u8>) -> bool ! AbiError {
        if kind == CALL_KIND_LIVE {
            if u32.wrap(target) == LIVE_CALL_START {
                self.air = try c.block_state_resolve("minecraft:air")
                self.glass = try c.block_state_resolve("minecraft:glass")
            }
            return false
        }
        // The crystal lists one callback, `use`. The input starts with the callback's bit.
        let u = BlockUseCall.read(input, 4)
        let world = World { raw: u.world }
        for y in u.y + 1..u.y + 9 {
            if (try c.live_block_get(world, u.x, y, u.z)) != self.air { break }
            if try c.live_block_set(world, u.x, y, u.z, self.glass, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS) { self.grown += 1 }
        }
        try c.log(LOG_LEVEL_INFO, "{self.grown} blocks grown")
        return true
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

El [ejemplo live showcase](../../../../../plugins/samples/live_showcase/live_showcase.calx) va más allá: un bloque con una entidad de bloque que hace ticks, guarda su número, lo pasa a sus vecinos y lo muestra a los comparadores.

## Capacidad y manifiesto {#capability-and-manifest}

`plugins/<id>.toml`, o `plugin.toml` en un paquete, pide `live`:

```toml
id = "crystals"
version = "0.1.0"
api_version = "1.22"
capabilities = ["live", "registries"]
```

`live` cubre todas las funciones `live_*`. Las demás funciones necesitan sus propias capacidades, como siempre: `registries` para registrar bloques y objetos, `modded_clients` para los bloques y menús que solo conoce un cliente con tu mod y para enviarle cargas útiles, `files` para `async_file`.

Con `require-trusted-plugins=true`, el operador tiene que incluir el plugin en `trusted-plugins` o conceder `live` ([capacidades](capabilities-and-budgets.md#capabilities)). Sin la capacidad, el plugin se carga igualmente, pero el servidor nunca llama a una instancia live. Para avisar al operador, consulta `has_capability(CAP_LIVE)` en `part_load`. `has_feature(FEATURE_LIVE)` dice si el servidor tiene instancias live, que llegaron con la ABI 1.22.

`calx.toml` permite que el paquete use el módulo `calcite.abi`, que contiene `LiveInstance` y `live_call`:

```toml
[package]
name = "crystals"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]
```

## Las llamadas que recibe {#the-calls-it-gets}

`abi.live_call` pasa una llamada a la instancia, y en la primera crea la instancia con `create`. No hay atributos para las llamadas live, así que el `part_call` de una parte elige qué tipos de llamada van ahí. Devuelve `none` para el resto, que llega entonces a las demás partes del plugin.

| Tipo | Llega por | Funciones `live_*` |
| --- | --- | --- |
| `CALL_KIND_LIVE` | Lo que el servidor comunica a cada instancia live, con un número `LIVE_CALL_*` como destino. | Sí |
| `CALL_KIND_CALLBACK` | Los [callbacks](registries.md#callbacks) de los bloques, objetos y tipos de entidad del plugin, con la entrada de registro del tipo como destino. La entrada es el bit del callback como `u32` little-endian, seguido de su layout. | Sí |
| `CALL_KIND_COMMAND` | Un comando registrado con el ámbito `live`. | Sí |
| `CALL_KIND_EVENT`, `CALL_KIND_TASK`, `CALL_KIND_MESSAGE`, `CALL_KIND_ASYNC` y los demás | Como en cualquier plugin. La memoria de la instancia está ahí, pero la llamada es del ámbito de región o global. | No, `wrong_scope` |

Las llamadas de worldgen y los frames de paquetes sin procesar (`CALL_KIND_FRAME`) se ejecutan en otro sitio y no tienen acceso a la instancia. No los pases.

Un comando va a la instancia live con el ámbito `"live"` en su [`command_spec`](commands-and-permissions.md): `command_spec([String("crystals")], [], -1, "", "live")`. Pueden ejecutarlo la consola y los jugadores. `@command` no puede hacer esto.

### Llamadas live {#live-calls}

| Llamada | Cuándo | Respuesta |
| --- | --- | --- |
| `LIVE_CALL_START` | Los mundos están abiertos, o la instancia empieza de nuevo. Siempre es la primera llamada. | |
| `LIVE_CALL_RELOAD` | Se han vuelto a leer los paquetes de datos. Lee de nuevo las etiquetas y las recetas. | |
| `LIVE_CALL_LEVEL_TICK` | Las entidades de bloque de un mundo han hecho su tick. | |
| `LIVE_CALL_TICK_END` | Todos los mundos han hecho su tick. | |
| `LIVE_CALL_CHUNK_LOAD`, `LIVE_CALL_CHUNK_UNLOAD` | Un chunk con entidades de bloque del plugin está cargado por completo, o deja de estarlo. | |
| `LIVE_CALL_CHUNK_WATCH` | El cliente de un jugador está a punto de recibir un chunk así. | |
| `LIVE_CALL_SAVE`, `LIVE_CALL_STOP` | El servidor está a punto de guardarlo todo. Después viene `stop`, si el servidor se detiene o el plugin se recarga. | |
| `LIVE_CALL_BLOCK_ENTITY_DATA` | El servidor puso NBT en una de las entidades de bloque del plugin. | |
| `LIVE_CALL_BLOCK_ENTITY_READ` | El servidor está a punto de leer una. | |
| `LIVE_CALL_BLOCK_FIT` | `/setblock`, `/fill` o una estructura pone un bloque con el callback `shape`. | El estado que tiene ahí. |
| `LIVE_CALL_USE_BLOCK`, `LIVE_CALL_ITEM_USE_ON`, `LIVE_CALL_ITEM_USE`, `LIVE_CALL_USE_ENTITY`, `LIVE_CALL_ATTACK_BLOCK`, `LIVE_CALL_ATTACK_ENTITY` | El clic de un jugador, antes de que tenga efecto. `use_block`, `item_use`, `use_entity` y los ataques llegan para cualquier bloque, objeto y entidad. `item_use_on` llega para los objetos del propio plugin. | El byte 1 si se manejó. `use_block` también admite 2, consulta la referencia. |
| `LIVE_CALL_BLOCK_MINED`, `LIVE_CALL_ENTITY_HIT` | Un jugador rompió un bloque, o golpeó a una entidad viva. | |
| `LIVE_CALL_PROJECTILE_HIT` | Un proyectil golpeó un bloque. Solo si uno de los bloques del plugin tiene el callback `projectile`. | |
| `LIVE_CALL_MENU_CLICK`, `LIVE_CALL_MENU_BUTTON`, `LIVE_CALL_MENU_CLOSE` | Un jugador usó un menú del plugin. | |
| `LIVE_CALL_PLAYER_JOIN`, `LIVE_CALL_PLAYER_LEAVE` | Un jugador está en el mundo, o a punto de salir. | |
| `LIVE_CALL_PAYLOAD` | Un cliente envió una carga útil por un canal del espacio de nombres del plugin. | |
| `LIVE_CALL_ENTITY_LOAD`, `LIVE_CALL_ENTITY_UNLOAD`, `LIVE_CALL_ENTITY_SAVE`, `LIVE_CALL_ENTITY_SEEN`, `LIVE_CALL_ENTITY_DISMOUNT` | Una entidad de uno de los tipos del plugin llegó, se fue, está a punto de guardarse, entró en la vista de un jugador o perdió a quien la montaba. | Para las tres últimas, consulta [entidades](#entities). |
| `LIVE_CALL_ENTITY_TICK`, `LIVE_CALL_ITEM_COME` | Lo que pidió `live_entity_watch`. | |
| `LIVE_CALL_LIVING_DROPS` | Murió un mob. | El byte 1, y después las pilas que suelta en lugar de las suyas. |
| `LIVE_CALL_CONTAINER_READ`, `LIVE_CALL_CONTAINER_MAY`, `LIVE_CALL_CONTAINER_FITS`, `LIVE_CALL_CONTAINER_SET` | Una tolva, un soltador o un fabricador accede a uno de los bloques del plugin. | Consulta [contenedores](#containers-and-stacks). |
| `LIVE_CALL_MAP_MARK_CHECK` | Un mapa se volvió a dibujar donde está una de las marcas del plugin. | Consulta [marcas en los mapas](#marks-on-maps). |
| `LIVE_CALL_CRAFT` | Se prueba una cuadrícula de fabricación con un tipo de receta del plugin. | Consulta [paquetes de datos](registries.md#in-a-data-pack). |

La entrada de cada llamada está en la [referencia](../../../../../docs/plugins/api/types.md#livecall). Las entradas que tienen un registro en el SDK, como `BlockUseCall` o `LiveMenuCall`, se leen con su `read(input, at)`. Lee las demás con `u32_le` y `u64_le` de `std.bytes`. Donde un plugin no responde nada, el servidor sigue como si no estuviera, así que llama a `invocation_output` solo donde haya una respuesta. Donde la respuesta empieza con si el plugin manejó la llamada, eso es un byte.

La entrada de un chunk tiene 16 bytes para el mundo y el chunk, y después 16 por cada entidad de bloque:

```calx
fn places(input: List<u8>) -> List<(i32, i32, i32)> {
    var all = List<(i32, i32, i32)>()
    var at = 16usize
    while at + 16 <= input.len() {
        all.push((i32.wrap(u32_le(input, at)), i32.wrap(u32_le(input, at + 4)), i32.wrap(u32_le(input, at + 8))))
        at += 16
    }
    return all
}
```

## La vida de una instancia {#the-life-of-an-instance}

1. **Carga.** `part_load` se ejecuta en el heap normal, antes de que se abra ningún mundo. Registra aquí los bloques, objetos, comandos y canales. Nada de lo que guarda en memoria llega a la instancia.
2. **Inicio.** Cuando los mundos están abiertos se crea la instancia y recibe `start`. Después llegan `chunk_load` por cada chunk cargado con entidades de bloque del plugin, `entity_load` por cada entidad de sus tipos y `player_join` por cada jugador.
3. **Funcionamiento.** Ticks, callbacks y lo demás.
4. **Parada.** Los menús abiertos del plugin se cierran, con `menu_close` para cada uno, así que lo que el cursor tiene ahí puede volver a su jugador. Después llegan `save` y luego `stop`, antes del último guardado. La memoria se libera con el servidor.

Un `/restart` precalentado entrega el mundo a un proceso nuevo. La instancia antigua recibe `save` antes de eso, pero no `stop`, y el proceso nuevo inicia la suya. Si el reinicio falla, la instancia antigua sigue con todo lo que tiene en memoria. Los jugadores siguen en la partida, y los que tienen el mod del plugin conservan sus canales e IDs. Todos se configuran de nuevo, con una breve pantalla de carga, si ha cambiado lo que registran los plugins o lo que envió `pack_registry_send`.

`/plugin reload` sustituye la instancia. La antigua recibe `menu_close` por sus menús abiertos, `entity_save` por sus entidades, `save` y `stop`, como cuando se detiene el servidor. Después se ejecuta `on_unload` en el heap normal, sin la instancia. La nueva recibe la llamada de tipo `CALL_KIND_RELOAD` en el ámbito global si la parte la pasa, luego `start`, y `chunk_load`, `entity_load` y `player_join` por todo lo que hay, como tras un reinicio.  Si la versión nueva se rechaza después de que la antigua se haya detenido, la memoria de la antigua sigue ahí, y vuelve a recibir `start` y lo demás. Así que vacíalo todo en `start`. Un plugin que registra bloques solo se puede recargar donde lo permiten las [reglas de recarga](reloading.md#when-its-refused).

### Ticks {#ticks}

`level_tick` llega por cada mundo, uno tras otro, justo después del tick de sus entidades de bloque. No llega mientras los ticks están congelados con `/tick freeze`, ni en un mundo que lleva 300 ticks sin nadie dentro y sin nada que fuerce chunks. `tick_end` llega una vez en cada tick, congelado o no. Las máquinas van en `level_tick`. El envío de lo que cambió y la recogida de resultados de lecturas de archivos van en `tick_end`.

No todos los chunks cargados hacen ticks. `live_chunk_state` da bits: 1 cargado por completo, 2 sus bloques hacen ticks, 4 sus entidades hacen ticks. Pregunta por el 2 antes de que una entidad de bloque haga su trabajo, como hace vanilla.

`live_chunk_pause` detiene un chunk, por ejemplo una arena en espera o una parcela en la que no hay nadie. Los jugadores siguen viéndolo, pueden recorrerlo y modificarlo, y bajarse de lo que está detenido debajo de ellos. Sus entidades, entidades de bloque, ticks programados y ticks aleatorios se paran. No aparecen mobs, ni de forma natural ni como patrullas, phantoms, gatos, asedios o comerciantes ambulantes. Los mobs que ya están en él no desaparecen, pero siguen contando para los límites de mobs. Se aplica desde el siguiente tick del mundo y, mientras dura, `live_chunk_state` incluye el bit 8, sea cual sea el plugin que lo pausó. Ese bit puede estar activo en un chunk que no está cargado, así que para saber si lo está mira el bit 1, no si el resultado es 0. Para que nada en él llegue a hacer ticks, pausa el chunk antes de que se cargue.

Nada de lo que hay en un chunk en pausa, salvo los jugadores, recibe empujones, ni de lo que choca con ello ni de explosiones. Un mob conserva su tiempo de invulnerabilidad tras un golpe, así que después de uno, los siguientes de la misma fuerza no hacen nada hasta que el chunk continúa. Un objeto que se suelta allí no se puede recoger hasta entonces. Los clientes siguen moviendo por su cuenta los objetos que caen y las flechas, así que los jugadores pueden verlos seguir volando. Un plugin puede tener en pausa hasta 65.536 chunks de cada mundo, cargados o no. Con uno más, `live_chunk_pause` da `budget_exceeded`.

Cuando un chunk continúa, a sus ticks programados y a sus tolvas les queda el mismo tiempo que antes, así que la redstone conserva su orden y sus intervalos. Lo que se guarda como hora del juego sigue corriendo entretanto, como los enfriamientos de los generadores de desafío y las bóvedas. Las protecciones de otros plugins no impiden una pausa. Las pausas se mantienen cuando una llamada falla y la instancia empieza de nuevo, y también tras una recarga, así que reanuda en `stop` lo que la versión nueva quizá no quiera en pausa. No se guardan, así que ponlas otra vez en `start`.

### Chunks {#chunks}

`chunk_load` y `chunk_unload` solo llegan para los chunks que tienen entidades de bloque del plugin. En `chunk_load`, lee cada una con `live_block_entity_read`. Vuelve a fijar lo que no se guarda: las señales de `live_signal_set` y las cajas de `live_block_boxes`. En `chunk_unload`, escribe lo que cambió y olvida las entidades de bloque. Durante la llamada, las entidades de bloque todavía se pueden leer y escribir, pero los bloques del chunk ya dan `not_found`.

Una estructura o máquina más larga que un chunk puede estar cargada solo en parte. `live_block_get` y `live_blocks_read` dan `not_found` para un chunk que no está cargado por completo. Eso no es aire: vuelve a preguntar cuando se cargue el chunk.

### Guardado {#saving}

La memoria no se guarda. Esto sí:

| Qué | Dónde |
| --- | --- |
| El estado de un bloque | En su entidad de bloque, con `live_block_entity_write` |
| El estado de una entidad | En la entidad, con `live_entity_keep` |
| Una marca en un mapa | En el mapa, con `live_map_mark` |
| Lo propio del plugin | En un registro con `data_write`, o en un archivo con `async_file` |

Escribir una entidad de bloque en cada tick es lento. Márcala como cambiada y escríbela cuando se pida: en `save`, `stop`, `chunk_unload`, `chunk_watch` y `block_entity_read`. Esta última es la que hace que `/data get block` y `/clone` vean el estado tal como está ahora.

Un `data_write` solo cuenta si la llamada en la que está no falla. El servidor cancela al detenerse las operaciones de archivo que siguen en curso, así que no dejes un archivo para escribirlo en `stop`.

### Fallos {#faults}

Una llamada que entra en pánico o agota su presupuesto se detiene, y se libera la memoria de la instancia. Lo que había cambiado en el mundo con funciones `live_*` se queda. Lo que había pedido a la API normal se descarta. Sus menús abiertos se cierran. La llamada siguiente crea una instancia nueva y la inicia como arriba, normalmente dentro del mismo tick, o en el siguiente tick tras una llamada que agotó su presupuesto. Los eventos y las tareas también se ejecutan en la instancia, así que uno de ellos que falle la termina del mismo modo, y lo que tenía se pierde sin un `save`.

Una llamada que devuelve un estado negativo también es un fallo, pero la memoria no se libera: la misma instancia vuelve a recibir `start`, `chunk_load` y lo demás. Así que vacíalo todo en `start`, o cada entidad de bloque estará dos veces. Mejor aún, no devuelvas nunca un estado negativo. Registra el error y devuelve 0, como hace el ejemplo.

Tras 5 fallos en 60 segundos, el plugin queda [desactivado](capabilities-and-budgets.md#faults) hasta que se reinicie el servidor. Su instancia no recibe entonces `save` ni `stop`, porque sus llamadas ya no se ejecutan: se pierde lo que no había escrito en entidades de bloque, entidades o registros. Sus bloques se quedan y no hacen nada. Sus entidades también se quedan, pero las de un tipo con el que se usó `live_entity_spawn_data` ya no se envían a los clientes que tienen su mod, salvo que ya las tengan o que su contenido se diera sin `when_seen` desde que se cargó la entidad.

## Lo que desencadena un cambio {#what-a-change-sets-off}

El servidor pone en cola los callbacks de los bloques del plugin y los llama en orden al terminar el paso que los provocó: un paquete de un jugador, un comando, un tick programado. En una función, cada comando es un paso. No se puede hacer una llamada live dentro de otra, así que también espera lo que desencadenan los cambios del propio plugin. Hay dos formas de recibirlo:

- Tomarlo con `live_event` durante la llamada, justo después del cambio. Da el primero que espera: 8 bytes de destino, luego la entrada tal como la tendría el callback, y nada cuando no queda ninguno. Los mundos llegan en su orden, y dentro de uno, lo más antiguo primero. Con 0 como destino es alguien que se bajó de una de las entidades del plugin, `LIVE_CALL_ENTITY_DISMOUNT`, seguido de su entrada.
- Dejarlo. Lo que no se tomó llega como llamadas propias cuando termina la llamada. Un `fall_on` por una caída que hace daño siempre llega así, porque el servidor espera su respuesta.

`drops` llega antes del `remove` del bloque, así que la instancia aún tiene lo que guardaba de la entidad de bloque, aunque la del servidor ya no está. Tomado con `live_event` no se responde: suelta tú las pilas con `live_item_spawn`. Como llamada propia, se responde con ellas.

Tomarlos mantiene el orden de vanilla: después de `setBlock` en vanilla, los vecinos ya han sido avisados.

```calx
/// Sets a block, then deals with what that set off among the plugin's blocks.
fn set_block(c: LiveCtx, world: World, x: i32, y: i32, z: i32, state: u32) ! AbiError {
    _ = try c.live_block_set(world, x, y, z, state, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS)
    var due = List<(u64, List<u8>)>()
    loop {
        let one = try c.live_event()
        if one.is_empty() { break }
        due.push((u64_le(one, 0), one[8..].copy()))
    }
    // Take them all before acting on any, since acting sets off more.
    for (target, input) in due { try happened(c, target, input) }
}
```

En ambos casos el bloque puede ser ya otro, o no estar, así que mira antes de actuar sobre él. Una entidad que nombra un callback puede haberse ido en el mismo tick, y entonces no se puede leer.

Una cadena de callbacks que se provocan unos a otros se detiene tras 512 en un mundo, con una advertencia en el registro.

Solo llegan los callbacks que la definición del bloque lista en `callbacks`. A un bloque sin `neighbor` ahí nunca se le avisa de sus vecinos.

También llegan después de la llamada que los provocó: `entity_load` y `entity_unload` de entidades que añadió o quitó, `menu_close` de un menú que cerró otra cosa, y `living_drops` de un mob que mató. De `live_menu_close` y de lo que escribe `live_block_entity_write` no se avisa al plugin.

## Bloques {#blocks}

Las posiciones son tres `i32` después del handle del mundo. Los mundos vienen con la mayoría de las llamadas. `live_worlds` los lista, y `world_by_name("minecraft:overworld")` encuentra uno.

| Función | Qué hace |
| --- | --- |
| `live_block_get`, `live_blocks_read` | Leen un estado, o una caja de hasta 4.096. |
| `live_block_set` | Fija un estado como el `setBlock` de vanilla, con indicadores `BLOCK_UPDATE_*`. Da false donde no cambió nada. |
| `live_block_break` | Rompe un bloque con sus partículas, su sonido y, si se pide, lo que suelta. |
| `live_block_update` | Avisa a los vecinos, a los comparadores o a los clientes de que un bloque cambió, según un `LIVE_UPDATE_*`. |
| `live_block_shape`, `live_survives` | En qué se convertiría un estado junto a otro, y si podría estar en un lugar. |
| `live_block_boxes` | Da a un bloque cajas de colisión y de contorno propias, si su definición tiene `own_shape`. Donde la `collision` de su estado está vacía solo son su contorno, y las cosas siguen atravesándolo. |
| `live_signal`, `live_signal_set` | Leen una señal de redstone, y fijan las que da uno de los bloques del plugin. |
| `live_tick_schedule`, `live_fluid_tick` | Programan un tick del bloque o del fluido de un lugar, el de un bloque con 72.000 ticks de antelación como mucho. |
| `live_block_entity_read`, `live_block_entity_write`, `live_block_entity_client` | Los datos guardados de una entidad de bloque, y lo que reciben de ella los clientes. |
| `live_sign_editor`, `live_sign_editor_set` | Consulta, reserva o libera un cartel cargado para editarlo. La reserva no abre una pantalla y solo se mantiene en memoria. El servidor sigue comprobando el texto enviado. El editor se abre cuando el jugador hace clic en el cartel o cuando el plugin envía el paquete con `raw_packets`. |
| `live_chunk_state`, `live_chunk_watchers` | Hasta qué punto está cargado un chunk, y quién lo ve. |
| `live_chunk_pause` | Detiene un chunk, o hace que continúe. |
| `live_drops`, `live_tree` | Lo que soltaría un bloque, y en qué crecería un brote. |
| `live_block_projectile` | Hace que un bloque de vanilla reaccione a un proyectil. |
| `live_block_placed` | Hace lo que hace un bloque una vez colocado, como la otra mitad de una cama. Llámala después de `live_block_set`. |

`live_block_set` con el estado que ya está ahí no hace nada. Otro estado del mismo bloque conserva la entidad de bloque y no llama a `remove`, pero sí llega `place`, igual que el `onPlace` de vanilla. Así que comprueba en `place` si ya conoces el bloque, o pasa `BLOCK_UPDATE_SKIP_ON_PLACE`.

Cuando `remove` llega con `BLOCK_PLACE_FLAG_SKIP_SIDE_EFFECTS` en el `moved` de su llamada, no sueltes nada de lo que contenía la entidad de bloque. `/setblock`, `/fill`, `/clone` y los pistones quitan así los bloques, salvo con `destroy`, y también `live_block_set` con `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`.

Las señales de `live_signal_set` sustituyen a las del estado del bloque. `weak` y `strong` tienen 4 bits por cada lado, con el lado 0 (abajo) en los más bajos, y `analog` es lo que lee un comparador, de 0 a 15 o -1 para nada. Para que el comparador llegue a mirar el bloque, su definición necesita `analog: 1b`. La función no avisa a nadie: llama después a `live_block_update` con `LIVE_UPDATE_NEIGHBORS` o `LIVE_UPDATE_COMPARATORS`.

### Entidades de bloque {#block-entities}

Un bloque nombra su tipo de entidad de bloque en `block_entity`, y el tipo nombra el bloque en `blocks`. El servidor crea y quita la entidad de bloque con el bloque, así que no hay nada que crear. La instancia guarda su propio struct para cada una, por mundo y posición.

`live_block_entity_write` recibe los datos guardados y lo que reciben los clientes, cada uno un compuesto NBT binario sin nombre. Unos bytes vacíos dejan esa parte como estaba. Cada escritura sustituye el compuesto entero, así que escríbelo completo. Con `send`, todos los que ven el chunk reciben ahora la parte de los clientes.

```calx
/// Saves a machine, and shows it to those who see it.
fn write_machine(c: LiveCtx, world: World, x: i32, y: i32, z: i32, heat: i32, lit: bool) ! AbiError {
    try c.live_block_entity_write(world, x, y, z, try nbt("\{heat: {heat}\}"), try nbt("\{lit: {lit}\}"), true)
}
```

Los comandos, las estructuras y los objetos ponen NBT en una entidad de bloque sin preguntar. `block_entity_data` lo comunica, con los datos después de 24 bytes de mundo, posición y estado. Llega después de `place`, pero `/setblock` y `/fill` con `strict` omiten `place`, así que acepta también ahí una entidad de bloque que no conozcas. Desde la API 1.173 también avisa el `live_block_entity_write` de otro plugin, y su `live_block_entity_read` pregunta antes con `block_entity_read`. Así, un plugin que mueve bloques se lleva también lo que guardas en memoria.

### Generadores de criaturas {#spawners}

Desde la API 1.158, usa `LiveSpawner.read` (`live_spawner`) para leer un generador cargado o `read_cart` (`live_cart_spawner`) para una vagoneta con generador cargada. `player_in_range` comprueba si hay un jugador que cumpla los requisitos. `spawner_blocks_work` indica por separado el valor de la regla de juego. El ejemplo amplía a 200 ticks una cuenta atrás más corta y respeta los reinicios pendientes.

```calx
import calcite.{AbiError, BlockPos, LiveCtx, World}
import calcite.spawners.{LiveSpawner}

pub fn slow_spawner(ctx: LiveCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    var spawner = try LiveSpawner.read(ctx, world, pos)
    if spawner.settings.delay >= 0 and spawner.settings.delay < 200 {
        spawner.settings.delay = 200
    }
    return try spawner.edit(ctx, world, pos)
}
```

Aplica `edit` (`live_spawner_edit`) o `edit_cart` (`live_cart_spawner_edit`) al mismo objetivo. Ambos envían solo los valores numéricos modificados y devuelven false si nada cambia. Si cambiaste `next_spawn` o `potentials`, `edit` falla con `bad_argument`.

`LiveSpawner.reset` (`live_spawner_reset`) y `reset_cart` (`live_cart_spawner_reset`) fijan la demora de inmediato. Si hay algún peso positivo, el reinicio sortea la próxima criatura. Envía el evento 1 sin intentar generarla. Si una protección impide la edición o el reinicio, la llamada devuelve `conflict`. Una vagoneta que procesa otra región también da `conflict`, incluso al leerla. Si el objetivo no está cargado o no es un generador, la llamada da `not_found`.

`LiveTrialSpawner.read` (`live_trial_spawner`) solo permite leer el generador de pruebas. Tanto `normal` como `ominous` indican las reglas vigentes en `rules`, su origen en `source` y la clave guardada en `key`, si la hay. `TrialSource.Missing` indica que una recarga quitó la entrada con el bloque cargado, así que se aplican las reglas de reserva. Un nombre que no existía al cargar el bloque aparece como `Default`. Versiones posteriores pueden añadir orígenes, que aparecen como `Other`. `can_spawn` solo comprueba la dificultad y las reglas de juego. Las tres lecturas dan `budget_exceeded` con más de 1 MiB de datos.

## Entidades {#entities}

| Función | Qué hace |
| --- | --- |
| `live_entities`, `live_entity` | Las entidades de una caja, por tipos `LIVE_ENTITIES_*`, o una sola, como `LiveEntity`. |
| `live_entity_by_uuid`, `live_entity_numbered` | Encuentran una por su UUID, o por el ID de red que nombra el paquete de un cliente. |
| `live_player_hook`, `live_hook_pull` | Busca el anzuelo del jugador y tira del sedal sin recogerlo. Si no hay captura, devuelve false. |
| `live_hook_retrieve` | Recoge este lance con la caña de la mano 0 o 1. La llamada procesa la captura y devuelve el coste en durabilidad. Aplica tú el desgaste si hace falta. Nunca vuelve a lanzar la caña. No reproduce ningún sonido. |
| `live_hook_state`, `live_hook_timer_set`, `live_hook_restart`, `live_hook_edit` | Lee un lance, cambia cuánto falta para que un pez se acerque, pique o se escape, haz que vuelva a esperar un pez o elige de dónde se sortean sus esperas posteriores. Consulta [los lances de pesca](entities.md#fishing-casts). |
| `live_projectile_state`, `live_arrow_edit`, `live_projectile_can_hit` | Lee un proyectil, modifica una flecha directamente o comprueba un posible objetivo. |
| `live_entity_spawn`, `live_item_spawn`, `live_entity_remove` | Añaden una, sueltan una pila, quitan una. |
| `live_entity_place`, `live_entity_move`, `live_entity_motion`, `live_entity_level` | La ponen en un sitio, la mueven hasta donde dejan los bloques, fijan su velocidad, la llevan a otro mundo. |
| `live_entity_set` | Fija un número suyo, según un `LIVE_FIELD_*`: la salud en medios corazones, el fuego en ticks, la distancia de caída en bloques, etc. |
| `live_entity_get` | Lee `LIVE_FIELD_FISHING_MAX_DISTANCE` de un anzuelo, uno de los siguientes campos de movimiento o [lo que hace un mob](entities.md#mob-states). Para otros valores, consulta `live_entity` y `live_entity_read`. |
| `live_mob_link`, `live_mob_link_set` | La entidad a la que un mob está unido o a la que persigue: a qué apunta la lengua de una rana, la llama de delante o de detrás en una caravana, el pez al que sigue un banco, el objetivo de un mob, a quién persigue cada cabeza de un wither. |
| `live_mob_spot`, `live_mob_spot_set` | El bloque que un mob tiene en mente: el tocadiscos de un allay, adónde vuela un murciélago, el tesoro de un delfín. En [Estados de los mobs](entities.md#mob-states) hay tipos para ellos. |
| `live_entity_read`, `live_entity_write` | Sus datos guardados, leídos y combinados como hace `/data`. Más lentas que las demás. |
| `live_entity_kept`, `live_entity_keep` | Los datos propios del plugin en una entidad, cualquiera, guardados con ella. |
| `live_entity_hurt`, `live_entity_attacked`, `live_entity_effect`, `live_entity_event`, `live_entity_swing` | Le hacen daño, hacen lo que sigue a un ataque, le dan o quitan un efecto, envían su evento a los clientes, mueven su brazo. |
| `live_entity_sounds` | `EntitySounds.read(ctx, who)` de `calcite.sounds` lee la configuración incluso si la entidad está silenciada. Pasa el tipo de daño como último argumento para consultar el sonido al recibir daño. `fall(5)` elige el sonido de caída fuerte. |
| `live_entity_hurt_animation` | Muestra el impacto de inmediato sin causar daño. Recibe los mismos argumentos que `entity_hurt_animation`. |
| `live_entity_ride`, `live_entity_riders`, `live_entity_seat`, `live_entity_held` | Montar, quién monta, dónde se sienta. |
| `live_raider`, `live_raider_join`, `live_raider_leave` | Comprueba `raid_status` antes de usar el ID de incursión. Sal de una incursión antes de unirte a otra. Pasa false a `live_raider_leave` para que una incursión cercana no recupere al asaltante. Una regla de protección en la posición del asaltante o en el centro de la incursión puede impedir el cambio. |
| `live_raids`, `live_raid_heroes`, `live_raid_set` | Las incursiones de un mundo, quién ha luchado en una, y su nivel de presagio o su número de oleadas. `Raids` en `calcite.raids` encuentra una por ID o por lugar. Una regla de protección en el centro de la incursión puede rechazar un cambio. |
| `live_entity_stack`, `live_entity_stack_set` | Lo que sostiene, lleva puesto o es, según un `LIVE_SLOT_*`. `LIVE_SLOT_ITEM` lee o sustituye la pila completa con sus componentes. Los marcos y las bolas de fuego pequeñas o grandes toman una unidad. Al vaciar una bola de fuego se restablece la carga ígnea. Al borrar la pila que se recoge de una flecha o tridente se recupera la predeterminada. El visualizador de objetos conserva sus demás ajustes. Esta ranura nunca abre el inventario de un vehículo. Antes de 1.93 solo llegaba a los objetos tirados y a los tipos de plugin. Los demás dan `bad_argument`, también otros objetos lanzados. Un tridente en vuelo conserva la lealtad y el brillo con los que se lanzó. |
| `live_entity_slot`, `live_entity_client`, `live_entity_spawn_data`, `live_entity_extra` | Lo que se dice de ella a los clientes: valores sincronizados, datos cuando empiezan a verla, un paquete de aparición propio del mod, valores sincronizados en entidades que no son del plugin. |
| `live_entity_box`, `live_entity_through`, `live_entity_block_effects` | Su caja, un bloque que atraviesa, y lo que le hacen los bloques en los que está. |
| `live_entity_watch` | Pide `entity_load`, `entity_unload` y `entity_tick` de las entidades de vanilla de un tipo, o `item_come`. |
| `live_watchers` | Los jugadores que la ven. |
| `live_collide`, `live_clip`, `live_clip_hits` | Hasta dónde puede moverse una caja, y con qué se encuentra una línea. |

`live_clip` sigue devolviendo un solo `LiveHit`. `live_clip_hits` devuelve un `LiveRayHit` por impacto, con `fluid` igual a 0 para un bloque o 1 para un fluido. Una celda puede dar ambos impactos, primero el más cercano. En un empate exacto va primero el bloque. Al desactivar los fluidos se mantienen los mismos impactos con bloques. Los extremos no cambian y se omiten las celdas no disponibles.

`Ray.directed` recibe un inicio, una dirección no nula y un alcance finito en bloques. `Ray.first_block` pasa cada impacto con un bloque o fluido a tu filtro como `LiveRayHit` y devuelve la primera coincidencia como `LiveRayHit?`. El ejemplo `first_water` ignora los bloques, incluso las paredes.

`Ray.first` también prueba las cajas que devuelve `live_entities` para la máscara indicada. Lee ambas listas antes de aplicar los filtros. Si la línea empieza dentro de una caja de entidad, devuelve el inicio sin cara. Una línea de longitud cero no tiene objetivo. Usa `padding` de 0 a 4096 para ampliar solo las cajas de las entidades.

El resultado puede ser `RayTarget.Block(LiveRayHit)`, `RayTarget.Fluid(LiveRayHit)` o `RayTarget.Entity`. La entidad solo tiene prioridad si está más de `1e-7` bloques por delante del impacto aceptado con el bloque o fluido. Si el rayo parte de los ojos de un jugador, excluye a ese jugador como en `aim`.

`inside` vale 1 cuando la forma contiene el punto a una milésima del recorrido original. El resultado conserva ese punto. Solo al comparar distancias, `Ray.first` cuenta este impacto a distancia cero si el inicio está en la celda alcanzada. La celda incluye los límites inferiores y excluye los superiores.

```calx
import calcite.{AbiError, LIVE_CLIP_FLUID_WATER, LIVE_ENTITIES_LIVING, LIVE_ENTITIES_PLAYERS, LiveCtx, LiveRayHit, Player, Vec3, World}
import calcite.rays.{Ray, RayTarget}

pub fn first_water(ctx: LiveCtx, world: World, eye: Vec3, look: Vec3) -> LiveRayHit? ! AbiError {
    var ray = try Ray.directed(eye, look, 24.0)
    ray.fluids = LIVE_CLIP_FLUID_WATER
    return try ray.first_block(ctx, world, |hit| hit.fluid == 1)
}

pub fn aim(ctx: LiveCtx, player: Player, look: Vec3) -> RayTarget? ! AbiError {
    let me = try ctx.live_player(player)
    let eye = Vec3 { x: me.x, y: me.eye_y, z: me.z }
    var ray = try Ray.directed(eye, look, 24.0)
    ray.fluids = LIVE_CLIP_FLUID_WATER
    let kinds = LIVE_ENTITIES_LIVING | LIVE_ENTITIES_PLAYERS
    return try ray.first(ctx, World { raw: me.world }, kinds, |_| true, |other| other.entity != me.entity)
}
```

`source` identifica el control de volumen de `SoundSource`. Un zombi tiene su propio sonido en `step`. Si falta `step`, consulta `step_from_block`. Para un jugador vale `true` y el bloque bajo los pies determina el sonido. Para una abeja vale `false` y no hay sonido de pasos habitual. Solo los mobs tienen `volume` y `ambient_interval`. El intervalo se mide en ticks. Un maniquí no tiene ninguno de los dos campos.

`ambient` refleja el estado actual de la entidad. Un ahogado en el agua devuelve `minecraft:entity.drowned.ambient_water`. Si el juego eligiera al azar, la consulta devuelve el sonido habitual. No modifica el estado ni consume números aleatorios. Un caballo esqueleto devuelve `minecraft:entity.skeleton_horse.swim` en `swim`. Una parte válida del dragón tiene los sonidos básicos de natación y salpicadura, sin los rugidos del dragón.

Desde la API 1.130, `ctx.live_entity_get(e, LIVE_FIELD_AIR_DRAG)` da la fracción de la velocidad vertical que se conserva en el aire. `LIVE_FIELD_DEFAULT_GRAVITY` se mide en bloques por tick al cuadrado e incluye los modificadores actuales de los atributos. Una vagoneta tiene 0,04, o 0,005 en el agua, y los calamares siempre tienen 0,08. `LIVE_FIELD_GRAVITY` es el mismo número, o 0 mientras la gravedad está desactivada. Estos valores de solo lectura preceden a efectos como la caída lenta y no bastan para predecir la velocidad siguiente.

Los tres campos se aplican a mobs, soportes para armaduras, objetos soltados, orbes de experiencia, TNT activada, bloques que caen, barcas, vagonetas, flechas, tridentes y proyectiles arrojados normales, incluida la saliva de llama. Otras entidades, como jugadores, bolas de fuego, cohetes, anzuelos y tipos personalizados, devuelven `unsupported`. Tras eliminar una entidad, comprueba si recibes `stale_handle`.

`live_entity_swing_animation(entity, hand, kind, duration, to_self)` usa los mismos argumentos que `entity_swing` y actúa al instante. La primera mitad de un movimiento impide iniciar otro. El objeto en la mano del jugador también puede impedirlo. `live_entity_swing` sigue dando un golpe de seis ticks.

Un tipo de entidad del plugin se [registra](registries.md#what-can-be-registered) durante la carga. Su estado se guarda como el de una entidad de bloque: un struct en memoria, y `live_entity_keep` para lo que debe durar. En `entity_unload` ya es tarde para conservar nada. O lo conservas cuando cambia, o respondes a `entity_save` con el NBT que conservar, que llega justo antes de que la entidad se guarde o se lea.

```calx
/// Puts a cart of the plugin's at a place, with what it carries kept on it.
fn add_cart(c: LiveCtx, kind: RegistryEntry, world: World, x: f64, y: f64, z: f64, load: i32) -> Entity ! AbiError {
    let cart = try c.live_entity_spawn(world, kind, Location { world: world.raw, x: x, y: y, z: z, yaw: 0.0f32, pitch: 0.0f32 }, [])
    try c.live_entity_keep(cart, try nbt("\{load: {load}\}"))
    return cart
}
```

Los handles siguen siendo válidos mientras la entidad está en su mundo. Una que pasa a otro mundo es allí otra entidad con otro handle, el que da `live_entity_level`. Los jugadores conservan el suyo. Cuando una entidad ya no está, `live_entity` devuelve `not_found` y `live_entity_get` devuelve `stale_handle`. No es un error, solo algo que comprobar cada vez.

`entity_dismount` permite al plugin elegir dónde queda quien se baja: responde un `Vec3`, o nada para usar el lugar del servidor. `entity_seen` solo llega para las entidades cuyo `live_entity_spawn_data` lo pidió con `when_seen`, y se responde con la carga útil para ese jugador. A los clientes solo se les envía una entidad de los tipos del plugin después de su `entity_load`, así que lo que se fija ahí les llega a tiempo, también para una añadida con `/summon`.

### Proyectiles {#projectiles}

Usa `calcite.projectiles` en una instancia nativa con el permiso `live`. `ProjectileState.read` devuelve la familia, el UUID opcional del dueño y los indicadores de vuelo. Una familia que añada un servidor posterior llega como `Other` con su número. El UUID del dueño puede ser todo ceros. Los campos que no se aplican valen `none`. Los contadores con signo conservan el valor guardado. En flechas y tridentes, `grounded_ticks` cuenta los ticks para la desaparición y puede reiniciarse.

Este ejemplo aumenta a 120 ticks la duración del brillo de una flecha espectral si ahora puede alcanzar al objetivo. El cambio se mantiene en la flecha aunque acabe impactando en otro objetivo.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.projectiles.{ArrowEdit, ProjectileState}

pub fn prepare_spectral_arrow(ctx: LiveCtx, projectile: Entity, target: Entity) -> bool ! AbiError {
    let state = try ProjectileState.read(ctx, projectile)
    let ticks = state.glow_ticks else return false
    if ticks >= 120 { return false }
    let allowed = try ProjectileState.can_hit(ctx, projectile, target)
    if not allowed { return false }
    let edit = ArrowEdit { glow_ticks: some(120) }
    return try edit.apply(ctx, projectile)
}
```

`ProjectileState.can_hit` comprueba el dueño, el vehículo, el equipo, los contactos anteriores y las partes del dragón. No provoca impactos ni eventos y tampoco concede permisos. El alcance, la protección y el daño se evalúan aparte. `projectile_hit_entity` sigue poniendo en cola una solicitud de impacto.

Usa `ArrowEdit` con flechas normales y espectrales. Define al menos un campo. `pickup` admite 0 (nunca), 1 (permitida) o 2 (solo en creativo). `critical` es un booleano, `pierce` va de 0 a 127 y `base_damage` debe ser finito y estar entre 0 y 2147483647, ambos incluidos. Solo las flechas espectrales admiten `glow_ticks`, con un mínimo de 0.

`apply` valida todos los cambios y conserva el movimiento y el historial de contactos. Devuelve true si algo cambia y false si los valores son equivalentes. Un fallo posterior del plugin no revierte el cambio. Un identificador inválido da `bad_handle`, una entidad que ya no existe da `stale_handle` y una entidad remota o de otro mundo da `out_of_region`. Un tipo o cambio incorrecto da `bad_argument` y un contacto en pausa da `conflict`.

## Jugadores {#players}

| Función | Qué hace |
| --- | --- |
| `live_player` | Posición, alcance, modo de juego, ranura elegida, comida, niveles e indicadores, como `LivePlayer`. |
| `live_player_stack`, `live_player_stacks`, `live_player_stack_set`, `live_player_give` | Su inventario, ranuras de 0 a 40. |
| `live_player_cooldown`, `live_player_using` | El enfriamiento de un objeto, y mantener pulsado el uso. |
| `live_player_stack_cooldown` | El grupo de `use_cooldown` de la pila o, si no tiene grupo, el ID del objeto. |
| `live_player_grant`, `live_player_stat_add`, `live_player_stat_value` | Dan un criterio de un avance, suman a una estadística, leen una. |
| `live_player_revoke` | Retira un criterio de un avance, o todos. [`calcite.advancements`](players.md#advancements) los lee con sus momentos. |
| `live_player_stat_edit` | Corrige una estadística sin cambiar la puntuación. |
| `live_may_build`, `live_may_build_as`, `live_may_use` | Si la protección del punto de aparición, el borde del mundo y las protecciones de otros plugins les dejan cambiar un bloque, a ellos o a alguien que no está conectado, y si su modo de juego lo permite. |
| `live_guarded` | Si las protecciones de otros plugins dejan que el propio plugin cambie lo que hay en una posición. |

Un jugador tiene dos handles: el suyo, que recibe `live_player`, y el de su entidad, `LivePlayer.entity`, que reciben las funciones de entidades. Antes de que el plugin cambie un bloque en nombre de un jugador donde vanilla no lo habría comprobado ya, llama a `live_may_build` y `live_may_use`. El servidor no comprueba ninguno de los dos para `live_block_set`. Lo que otro plugin protege frente a los plugins con `world_guards_set` sí se queda como está: cambiar ahí un bloque, una entidad o un contenedor da `conflict`, o false en `live_block_set` y `live_block_break`, y `live_act` no hace nada. Las entidades y entidades de bloque del propio plugin que están ahí se pueden seguir cambiando, pero no añadir.

Un plugin que mueve algo lo quita en una llamada y lo da en otra, y puede que solo se niegue la primera: una máquina en el borde de un lugar protegido copiaría un cofre de allí con todo lo que contiene, o en cada tick un objeto que está allí en el suelo. Por eso, pregunta con `live_guarded` por cada posición antes de quitar o dar nada, y trata lo protegido como si no estuviera. Da 2 donde el plugin no puede cambiar nada, 1 donde solo están protegidas otras posiciones, y 0 donde no hay nada protegido en el mundo, y entonces basta con una pregunta.

De los eventos de otros plugins, durante una llamada live se disparan `"entity_damage"` y `"entity_heal"`, y sus manejadores pueden cambiar o cancelar lo que la llamada le hace a un jugador o a una criatura. Si cancelan un golpe, `live_entity_hurt` da false y no hay empujón, ni `entity_hit`, ni botín. Las protecciones van primero: un golpe que rechazan no se consulta a nadie. Los manejadores del propio plugin para esos dos eventos no se ejecutan durante sus llamadas live, ni tampoco los de un plugin cuyo servicio esté atendiendo la llamada o cuyo manejador esté respondiendo a un evento que ella disparó. Una entidad del tipo de un plugin nunca los dispara, y recibe su callback `hurt` como siempre. Lo que cambian los manejadores se aplica después de la llamada live, salvo lo que le dan al jugador golpeado. En ese momento no pueden cargar chunks ni crear mundos, y su tiempo cuenta como el de la llamada live. `live_explode_with_source` y `live_explode_at` disparan `"explosion"` durante una llamada live. Los manejadores del plugin que hace la llamada no se ejecutan. El tiempo de los demás se suma al de la llamada live.

Las llamadas de clic llegan antes de que el servidor haya hecho nada con el clic. Responder 1 significa que ya está hecho: no se usa ningún bloque, no se coloca ningún objeto y no se pregunta a la instancia live de ningún otro plugin. Respóndelo solo para los clics que son tuyos.

### Estadísticas del jugador {#player-statistics}

`StatisticKind.Mined` cuenta bloques. `Crafted`, `Used`, `Broken`, `PickedUp` y `Dropped` cuentan objetos. `Killed` y `KilledBy` cuentan tipos de entidad. `from_entry` comprueba el registro aunque un bloque y un objeto tengan el mismo nombre.

```calx
import calcite.{AbiError, LiveCtx, Player, RegistryEntry}
import calcite.statistics.{StatisticKind}

pub fn award_uses(ctx: LiveCtx, player: Player, item: RegistryEntry) -> i32 ! AbiError {
    let uses = try StatisticKind.Used.from_entry(ctx, item)
    try uses.award(ctx, player, 2)
    return try uses.value(ctx, player)
}
```

`named` acepta un ID corto o con espacio de nombres. Los contadores integrados solo se seleccionan por nombre, como en `StatisticKind.Custom.named("jump")`. El servidor comprueba el nombre al leer el valor o incrementarlo. Un nombre desconocido devuelve `not_found`. Las estadísticas conocidas empiezan en cero.

`award` suma uno de forma predeterminada. Si la cantidad es cero o negativa, devuelve `bad_argument`. El servidor limita el contador a `2147483647` y actualiza los objetivos correspondientes del marcador como de costumbre.

`set_count`, `increase` y `decrease` corrigen el contador y devuelven el nuevo valor. El valor esperado opcional incluye lo ganado en este tick. Si difiere, se obtiene `conflict`. Para sumar o restar se necesita una cantidad positiva. Un resultado fuera del intervalo de 0 a 2147483647 da `bad_argument`. Ambos errores dejan el contador intacto.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.statistics.{StatisticKind}

pub fn undo_jump(ctx: LiveCtx, player: Player, displayed: i32) -> i32 ! AbiError {
    let jumps = StatisticKind.Custom.named("jump")
    return try jumps.decrease(ctx, player, expected: some(displayed))
}
```

`add_objective` crea un objetivo en el marcador para una estadística integrada. Usa `none` para el título predeterminado. Si el objetivo existe, queda intacto y la llamada devuelve `false`. Otorgar o reiniciar afecta a la puntuación. Las correcciones la conservan. Puede seguir otra estadística. Un objetivo nuevo permanece aunque se quite el plugin, así que incluye el ID del plugin en el nombre.

## Contenedores y pilas {#containers-and-stacks}

Una pila es el ID de ejecución de su objeto como `u32` little-endian, la cantidad como `i32` little-endian y después sus componentes como NBT sin nombre, si los tiene. Ningún byte es una pila vacía. El ID de ejecución de un objeto son los 32 bits bajos del handle que da `id_resolve(REGISTRY_ITEM, ...)`.

| Función | Qué hace |
| --- | --- |
| `live_container`, `live_container_read`, `live_container_set` | Un cofre, un horno u otro contenedor en una posición: cuántas ranuras tiene, qué hay en ellas, fijar una. |
| `live_container_side`, `live_container_may` | Las ranuras a las que llega un lado, y si una pila puede entrar o salir. |
| `live_storage_read`, `live_storage_move` | El almacenamiento de recursos de otro plugin a través de un lado, como lo lee `Storage<T>` de la Transfer API de Fabric: vistas de objetos, fluidos o energía, y poner o sacar hasta una cantidad, o solo averiguar cuánto se movería. |
| `live_stack_encode`, `live_stack_decode`, `live_stack_json` | Una pila tal como la escriben los paquetes, leída de un paquete o leída del JSON de una receta. |
| `live_item`, `live_item_info`, `live_burn_time` | Los componentes predeterminados de un objeto, el bloque que coloca y si cabe en objetos contenedores, y cuánto arde. |
| `live_fluid_info` | Cómo es un fluido en un mundo, como `calcite.fluids.FluidInfo`: su clave de traducción, bloque, cubo, flujo y física. |
| `live_craft` | Lo que da una cuadrícula de fabricación. |
| `live_craft_preview` | Con las pilas live ordenadas por filas, `calcite.crafting.preview(ctx, world, width, height, grid)` devuelve `recipe`, `result`, la cuadrícula `matrix` tras una fabricación y `overflow` con los objetos que no caben en sus casillas, cada uno con su `slot`. No mueve objetos ni activa eventos de jugador. Es una fabricación en la cuadrícula de un jugador o en una mesa de trabajo: un fabricador expulsa todo lo que devuelve una receta y nunca fabrica una receta marcada con `player_only`. |
| `live_station_preview` | En `calcite.stations`, usa `cooking` con un `Cooker` de `calcite.recipes`, `brewing` para un frasco y un reactivo, `stonecutting` para obtener todas las opciones en el orden del menú o `smithing` para probar una plantilla, una base y una adición. Pasa los bytes de cada pila en formato Live. Usa `[]` si falta la plantilla o la adición. En la cocción, la preparación de pociones y la herrería, si no coincide ninguna receta, se devuelve `none`. Comprueba también el campo `result` de la coincidencia. Al aplicar dos veces el mismo adorno de armadura, la receta coincide pero no se obtiene ningún objeto. |
| `live_act`, `live_dispense` | Usan una pila como lo haría un jugador, sin jugador, o como lo haría un dispensador. |

Para que las tolvas, los soltadores y los fabricadores accedan a un bloque del propio plugin, su definición tiene `container: 1b` y la instancia responde a tres llamadas: `container_read` con el byte 1 y las ranuras a las que llega el lado, `container_may` con si una pila puede entrar o salir, y `container_set` recibe la nueva pila de la ranura. Responde también a `container_fits`, con el byte 1 y todas las ranuras en las que puede entrar una pila y que tienen sitio para ella: es una sola llamada para todas las ranuras en vez de un `container_may` por cada una, y la única que hace una tolva sobre un contenedor lleno. La instancia live de otro plugin también llega a él solo si la definición tiene además `container_shared: 1b`; sin esa clave sus llamadas dan `not_found` y su instancia no se consulta, mientras las tolvas siguen funcionando.

Las instancias de otros plugins también acceden al bloque con las funciones `live_container`. Sus llamadas llegan como las de una tolva, con 6 como lado cuando no preguntan por ninguno. Mientras responde, la instancia no puede mirar en los contenedores de un tercer plugin: eso da `not_found`, igual que un contenedor del propio plugin. `budget_exceeded` significa que se agotó el tiempo del tick para otros plugins y no se preguntó al propietario, así que inténtalo de nuevo en un tick posterior. `service_failed` significa que se le preguntó y falló. Un plugin con una `api_version` inferior a 1.138 recibe `not_found` en ambos casos. Los propietarios deben comprobar primero y escribir al final: tras un `service_failed` de `live_container_set`, la pila puede haberse guardado igualmente. El margen para poner algo cuando se acabó el tiempo del tick es solo para almacenamientos, no para contenedores. Llegar a los contenedores de otro plugin está disponible desde la API de plugin 1.64; un servidor anterior da `not_found` ahí, así que quien llame y admita servidores anteriores debe comprobar primero que `ctx.abi_version()` sea al menos `0x10040` (1.64).

Para que la instancia de otro plugin acceda al almacenamiento de recursos del plugin, la definición del bloque tiene `storage: 1b` y la instancia responde dos llamadas, `storage_read` y `storage_move`, tal como la Transfer API de Fabric lee un `Storage<T>` e inserta o extrae. El tipo es un `StorageKind`: objeto, fluido o energía. Una variante está vacía si no hay recurso, y siempre para la energía; en los demás casos es el ID en tiempo de ejecución del recurso como `u32` little-endian seguido, si tiene componentes, de un compuesto NBT binario sin nombre. Una vista es la longitud de su variante como `u32` little-endian, la variante, y su cantidad y capacidad como `i64` little-endian. Las cantidades son unidades de objetos, droplets de fluido (81000 por cubo) o unidades de energía. `storage_read` no responde nada si el bloque no tiene almacenamiento de ese tipo en ese lado; si lo tiene, responde el byte 1 y cada vista a la que llega el lado, precedida de su longitud como `u32` little-endian. `storage_move` recibe el tipo, la cantidad máxima, `take`, `simulate` y la variante, y responde la cantidad movida, o la que se movería, como `i64` little-endian; con `simulate` no cambia nada. Un bloque sin `storage` da `not_found` y no se le pregunta. Compara los componentes como NBT y no byte a byte, porque sus claves pueden venir en cualquier orden. Sin componentes no hay compuesto, y uno vacío no es válido.

Las instancias de otros plugins acceden al almacenamiento con `live_storage_read` y `live_storage_move`, con 6 como lado cuando no indican ninguno y con un `StorageKind`. Un movimiento real (`simulate` falso) en un bloque protegido da `conflict` antes de preguntar al propietario; las lecturas y simulaciones no. Mientras responde, la instancia no puede mirar en el almacenamiento de un tercer plugin: eso da `not_found`, igual que un almacenamiento del propio plugin. `budget_exceeded` significa que se agotó el tiempo del tick para otros plugins y no se preguntó al propietario, así que inténtalo de nuevo en un tick posterior. `service_failed` significa que se le preguntó y falló. Los propietarios deben comprobar primero y escribir al final: tras un `service_failed` de un movimiento real con `live_storage_move`, el recurso puede haberse movido igualmente, y no hay transacción que lo deshaga. Se puede acceder al almacenamiento de otro plugin desde la API de plugins 1.69; quien admita servidores más antiguos debe comprobar antes que `abi_version()` sea al menos `0x10045` (1.69).

Un plugin que accede al almacenamiento de otro puede usar `calcite.transfer` en lugar de los bytes. `ItemStorage`, `FluidStorage` y `EnergyStorage` indican un bloque y un lado, y `views`, `insert` y `extract` trabajan con valores con tipo. Compara las variantes con `same`, ya que sus componentes llegan en cualquier orden. Para mover algo de un almacenamiento a otro, `move_to` lo prueba primero en ambos extremos y devuelve lo que el otro no acepta:

```calx
import calcite.{AbiError, LiveCtx}
import calcite.transfer.{FluidStorage, FluidVariant}

fn pour(ctx: LiveCtx, tank: FluidStorage, into: FluidStorage, fluid: FluidVariant, most: i64) -> i64 ! AbiError {
    let moved = try tank.move_to(ctx, into, fluid, most)
    return moved.amount
}
```

`amount` es lo que llegó. `unconfirmed` es lo que ningún extremo confirma: si falla el plugin del destino, puede haber guardado el recurso, así que no se devuelve, porque podría duplicarse. El recurso se pierde si sacarlo consumió casi todo el tiempo que deja el watchdog de bloqueos, pues entonces ya no se puede preguntar a ningún extremo. Es más probable en `start` o con un `crash-hang-seconds` bajo. Da `conflict` si otro plugin protege alguno de los extremos, antes de mover nada. La simulación por sí sola no comprueba las protecciones, así que consulta `guarded` si usas `extract` e `insert` directamente. `calcite.energy` ofrece lo mismo para la energía con la forma de Team Reborn Energy.

`slot(n)` limita un almacenamiento a una de sus ranuras o tanques, contando desde 0 como los enumera `views`: `tank.slot(1).move_to(...)`. Sin `calcite.transfer` es `live_storage_slot_move`. Para ello, el propietario responde además `storage_slot_move`, o el byte 0 si su almacenamiento no tiene ranuras a las que llegar. Entonces el resultado es `unsupported`, igual que al simular si el propietario no responde nada. Lo que el destino no acepta al final vuelve a la misma ranura, así que, si en ella no se puede poner nada, queda en `unconfirmed`.

Los objetos también pueden contener algo, como un tanque o una batería. Entonces su definición tiene `storage: 1b` y la instancia responde `item_storage_read` e `item_storage_move`. Otro plugin usa `HeldItems`, `HeldFluids` o `HeldEnergy` de `calcite.transfer` con una pila de uno: `fill_from(ctx, tank, ...)` lo llena desde el almacenamiento de un bloque y `empty_into(ctx, tank, ...)` lo vacía en él. Cuando terminan, el bloque ya ha cambiado, pero el objeto solo en `stack`. Úsalos solo con un objeto que el plugin pueda cambiar y devuelve `stack` a su ranura justo después: si no, lo movido queda duplicado o se pierde. `stack` puede ser entonces otro objeto o estar vacía, así que ten dónde poner lo que vuelva. Los objetos de una pila de varios se tratan uno a uno. Disponible desde la API de plugins 1.172.

## Menús {#menus}

`live_menu_open(player, menu, title)` abre un menú y da su número de ventana. `menu` es cualquier tipo de menú: los de vanilla, como `generic_9x1` de `REGISTRY_MENU`, funcionan en todos los clientes. Un tipo del propio plugin necesita un cliente con el mod, y da `unsupported` para los demás. Con un título vacío el servidor no envía nada, para un plugin que abre la pantalla con una carga útil propia.

El servidor muestra lo que se le dice y no guarda ninguna ranura:

| Función | Qué hace |
| --- | --- |
| `live_menu_slots` | Dice qué hay en cada ranura, incluidas las 36 del propio jugador, y en el cursor. El cliente recibe lo que difiere. |
| `live_menu_slot` | Envía una ranura. |
| `live_menu_number` | Envía uno de los números del menú, como el de una barra de progreso. |
| `live_menu_close` | Lo cierra, sin `menu_close`. |

Cada clic llega como `menu_click` con un `LiveMenuCall`: la ranura, el botón y el tipo de clic, un `LIVE_MENU_INPUT_*`. El plugin mueve las pilas, pone las del jugador en su inventario con `live_player_stack_set` y vuelve a enviar `live_menu_slots`. El servidor ya ha comprobado que el menú es el que tiene abierto y que está vivo y no es espectador. Comprueba el resto: que la ranura existe, que el botón encaja, que sigue cerca y que el bloque sigue ahí. Envía `live_menu_slots` también después de un clic que rechazas, porque el cliente ya ha movido la pila por su lado.

## Clientes con el mod {#clients-with-the-mod}

Un cliente dice qué canales conoce. Lo que envía por un canal del espacio de nombres del plugin, como `crystals:grow` para el plugin `crystals`, llega como `LIVE_CALL_PAYLOAD` sin registrar el canal: el handle del jugador, el canal precedido de su longitud, y después los datos. Los bytes vienen del cliente, así que comprueba cada longitud y cada número que contienen, y que el jugador puede hacer lo que piden.

Para enviar una, registra el canal durante la carga con `channel_register`, y después:

```calx
/// Sends a payload to a player's client.
fn send(c: LiveCtx, player: Player, channel: String, data: List<u8>) ! AbiError {
    let now = try c.live_player(player)
    try c.custom_payload_send(Connection { raw: now.connection }, channel, data)
}
```

Ambas cosas necesitan `modded_clients`. Sale cuando termina la llamada. Si la llamada quita una entidad después de enviarla, sale antes, para que el cliente aún tenga la entidad. Para todos los que ven un bloque o una entidad, usa `live_chunk_watchers` y `live_watchers`. En [Paquetes sin procesar y clientes con mods](raw-packets.md) están los ID de registro que necesita un cliente con el mod, y lo que se muestra en su lugar a los clientes de vanilla.

## El mundo alrededor {#the-world-around}

| Función | Qué hace |
| --- | --- |
| `live_worlds`, `live_world` | Los mundos abiertos, y la hora, el tiempo, la altura, la dificultad y los indicadores de uno. |
| `live_light`, `live_biome` | La luz y el bioma en una posición. |
| `live_environment`, `live_environment_at` | `calcite.environment.dimension(ctx, world)`, `calcite.environment.at(ctx, world, pos)`. Lee las reglas de la dimensión o incluye el bioma de un bloque. Para una cama usa la cabecera. Dormir y fijar la reaparición pueden tener condiciones distintas. La consulta no consume números aleatorios ni carga chunks. |
| `live_sound`, `live_particles`, `live_level_event`, `live_destroy_progress` | Sonidos, partículas, eventos de nivel y grietas, para los jugadores cercanos. |
| `live_game_event`, `live_explode` | Avisan a los sensores de sculk, provocan una explosión. |
| `live_minecart_explode` | Hace explotar una vagoneta con TNT. El daño se atribuye a `igniter` o, con `none`, a quien encendió la mecha. `speed` se da en bloques por tick, y `-1.0` usa la velocidad horizontal de la propia vagoneta. Con `tnt_explodes` desactivado, devuelve false y solo retira las vagonetas con la mecha encendida. Los controladores de daño pueden ejecutarse, pero no se emite un evento `explosion` anidado. |
| `live_explode_with_source` | Exige una entidad de origen y que el chunk del centro esté cargado. Con `LIVE_EXPLODE_FLAG_INCLUDE_SOURCE` en `flags` también puede dañarla y empujarla. En ambos casos, otros plugins pueden cambiar la potencia, salvar bloques o cancelar la explosión en `explosion`. `entities` en el evento incluye el origen si la explosión puede alcanzarlo, pero no a otros jugadores. Devuelve false si no hubo explosión, normalmente porque se canceló. `live_explode` deja a salvo el origen y no dispara `explosion` durante la llamada. |
| `live_explode_at` | Provoca una explosión sin entidad de origen. El chunk del centro debe estar cargado. En `explosion`, `source` es una cadena vacía y no hay campo `actor`. Otros plugins pueden cambiar la potencia, salvar bloques o cancelar la explosión. Devuelve `false` si se cancela y `true` si hubo explosión, aunque no alcanzara nada. |
| `live_loot` | Tira una tabla de botín. |
| `live_portal_exit` | Adónde lleva un portal del Nether. |
| `live_scores`, `live_score_set`, `live_objective_add` | Objetivos del marcador. |
| `live_score_triggerable`, `live_score_set_triggerable` | Consulta o permite un uso de `/trigger`. Desbloquear crea la puntuación a cero si falta. Si ya existe, conserva su valor, nombre visible y formato numérico. Al ejecutar el comando con éxito, vuelve a bloquearse. |
| `live_team`, `live_team_of`, `live_team_entry` | Consulta un equipo por nombre o entrada, u obtiene la entrada de una entidad. |
| `live_team_members`, `live_team_edit`, `live_team_move` | Lista los miembros, modifica los ajustes o mueve varias entradas a la vez. |
| `live_objective`, `live_objective_edit` | Lee o edita un objetivo del marcador principal. |
| `live_score`, `live_score_edit`, `live_score_reset` | Lee, edita o elimina la puntuación de una entrada. |
| `live_text_resolve` | Rellena las puntuaciones, los selectores y el NBT de un texto. |
| `live_map`, `live_map_mark`, `live_map_unmark`, `live_map_mark_data` | El lugar y la escala de un mapa, y las marcas del plugin en él. |

En una llamada live, `calcite.explosions.explode(ctx, at, power, blocks)` recibe una `Location`, una potencia de 0 a 128 como `f32` y un modo `LIVE_EXPLOSION_*` como `u32`. Devuelve si hubo explosión. Los demás argumentos tienen los valores predeterminados `fire = false, source = none, include_source = false, damage = ""`. Pasa `some(entity)` en `source` para usar `live_explode_with_source`. Si `include_source` es `true` y omites la entidad de origen, obtienes `bad_argument`.

Si el origen es TNT activada, una flecha, un proyectil arrojado o una bola de fuego, pasa `require_owner: true` como último argumento de `explode`. El propietario actual debe ser un jugador, un mob o un soporte para armaduras que siga con vida y esté cargado en el mismo mundo. Se le atribuye el daño y se conserva el origen directo. Un tipo de entidad o un mundo incorrectos dan `bad_argument`. Si falta el propietario, se devuelve `not_found`. En ambos casos se impide la explosión sin recurrir a otro responsable. `include_source` controla por separado si la explosión puede afectar al origen.

En un manejador de región de `explosion`, pasa una `List<BlockPos>` a `calcite.explosions.spare_blocks(ctx, mut event, spared)`. Quita de la lista actual de `blocks` las posiciones que coincidan y devuelve la cantidad eliminada como `usize`. Cambiar `power` vuelve a calcular los bloques afectados y descarta los cambios en la lista. Otro plugin puede hacerlo antes o después de tu manejador, así que la cantidad no garantiza que los bloques sobrevivan. Para un lugar que deba quedar intacto, usa [`world_guards_set`](api/world.md#world_guards_set).

Desde la API 1.97, con `live_particles` una vibración puede seguir a una entidad en movimiento. Usa `{type:'minecraft:entity',source_entity:[I;1,2,3,4]}` con su UUID en `destination` y un entero positivo en `arrival_in_ticks`. Va a los pies del destino. Con `y_offset` en `destination` puedes dar una altura desde los pies, como 1.62 para los ojos de un jugador de pie. El destino debe estar en este mundo. Incluso con `far` u `only`, solo pueden verla los jugadores que siguen a la entidad y el propio jugador de destino.

`live_portal_exit` puede tener que cargar chunks, y eso no puede ocurrir durante una llamada. La primera vez da `conflict`, y la misma llamada da la respuesta desde el final de ese tick, durante 100 ticks. Así que guarda lo que querías y vuelve a preguntar en el tick siguiente.

### Equipos del marcador {#scoreboard-teams}

Las llamadas en vivo actúan sobre equipos existentes. Puedes leer los cambios de inmediato. Las llamadas habituales para crear, eliminar o dar formato a un equipo o asignar un jugador siguen en la cola.

`LiveTeam.named` busca el nombre exacto. `LiveTeam.of` da `none` si la entrada no tiene equipo. En ese caso, la llamada directa `live_team_of` devuelve cero bytes. La clave `key` combina el nombre con un número de serie positivo. Pide otra clave si se reinicia el servidor o se vuelve a crear el equipo.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.teams.{LiveTeam, TeamEdit, move_members}

pub fn move_to_team(ctx: LiveCtx, holder: String, name: String) -> i32 ! AbiError {
    let target = try LiveTeam.named(ctx, name)
    let current = try LiveTeam.of(ctx, holder)
    let source = if let team = current { some(team.key.copy()) } else { none }
    return try move_members(ctx, [holder.copy()], source, some(target.key.copy()))
}

pub fn disable_friendly_fire(ctx: LiveCtx, name: String) -> bool ! AbiError {
    let team = try LiveTeam.named(ctx, name)
    return try team.key.edit(ctx, TeamEdit { friendly_fire: some(false) })
}
```

`key.members(ctx)` lee la lista completa. `key.edit` conserva los ajustes omitidos y solo devuelve true si cambia algún valor.

`move_members` comprueba todas las entradas antes de moverlas. Admite entre 1 y 256 entradas distintas. Pasa `none` como origen para entradas sin equipo o como destino para salir del equipo. Si cambia la pertenencia o el número de serie, devuelve `conflict`.

`LiveTeam.names(ctx)` enumera todos los equipos con la API 1.171. `LiveTeam.all(ctx)` lee los equipos cuyos nombres no están vacíos y respetan el límite de 128 bytes UTF-8 de `live_team`. `key.add(ctx, holders)` pone cualquier número de entradas en el equipo y las saca de los que tenían. Si alguna está en un equipo con un nombre más largo, no mueve ninguna y devuelve `budget_exceeded`. `key.take_off(ctx, holders)` quita las que están en él y no toca las demás. Ambas devuelven cuántas entradas se han movido. Mueven hasta 256 a la vez, así que un error puede dejar algunas ya movidas. `key.all_members(ctx)` lee un equipo de cualquier tamaño, más allá de los límites de `members`.

El nombre admite 128 bytes en UTF-8 y cada entrada 1.024. Una instantánea o modificación admite 256 KiB. La lista de miembros admite hasta 4.096 entradas. Cada lista admite 1 MiB. Superar un límite da `budget_exceeded`. Un equipo mayor se puede seguir modificando y admite más miembros mientras su nombre, sus ajustes y sus miembros no superen 1 MiB en total.

### Efectos de bloques {#block-effects}

Un `BlockCue` usa `live_level_event` para mostrar un efecto sin cambiar el mundo. Su `BlockData` puede ser distinto del bloque que hay en `pos`.

```calx
import calcite.{AbiError, BlockPos, LiveCtx, Player, World}
import calcite.block_cues.{BlockCue}
import calcite.block_data.{BlockData}

pub fn preview_log(ctx: LiveCtx, world: World, pos: BlockPos, player: Player) ! AbiError {
    let state = try BlockData.parse(ctx, "minecraft:oak_log[axis=x]")
    try BlockCue.broken(state, silent: true).send(ctx, world, pos, some(player))
}
```

Los jugadores del mismo mundo a menos de 64 bloques de distancia ven las partículas de rotura, salvo `player`. Omite `silent` para incluir el sonido. Omite `some(player)` para incluir a todos los jugadores cercanos. Envía `BlockCue.brush_complete(state)` y `BlockCue.bone_meal()` de la misma forma. Ambos incluyen también un sonido. Las partículas del polvo de hueso dependen del bloque que el cliente tiene en `pos`: debe ser agua o un bloque en el que funcione el polvo de hueso. El paquete admite valores de `pos.y` de -2048 a 2047.

### Objetivos y puntuaciones {#objectives-and-scores}

Usa `calcite.live_scores` desde un `LiveCtx` nativo con la capacidad `live` para acceder al marcador principal persistente. `LiveObjective.named` devuelve una instantánea, cuya `key` lee y cambia el objetivo y sus puntuaciones. `score` lee una sola entrada y devuelve `none` si falta la puntuación. Vuelve a leerla para ver los cambios. El número positivo `serial` solo es válido durante la ejecución actual del servidor. Si falta el objetivo, se obtiene `not_found`. Si se sustituyó por otro con el mismo nombre, se obtiene `conflict`.

Este ejemplo oculta el número en el objetivo modificable `points`. `edit_score` compara antes el valor y `create_score` exige que falte la puntuación. Si el número ya está en blanco, el ejemplo devuelve false.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.live_scores.{LiveObjective, ScoreEdit}
import calcite.scoreboards.{ScoreFormat}

pub fn blank_score(ctx: LiveCtx, holder: String) -> bool ! AbiError {
    let points = (try LiveObjective.named(ctx, "points")).key
    let blank = ScoreEdit { format: some(ScoreFormat.Blank) }
    if let current = try points.score(ctx, holder) {
        return try points.edit_score(ctx, holder, current.value, blank)
    }
    return try points.create_score(ctx, holder, 0, blank)
}
```

`edit` recibe un `ObjectiveEdit`. `edit_score` y `create_score` reciben un `ScoreEdit`. Todos validan la edición completa antes de aplicarla y solo devuelven true si hubo cambios. Los cambios son inmediatos y se conservan aunque falle una operación posterior de la misma función de respuesta. Los campos omitidos conservan su valor. Cada edición de un objetivo o puntuación en seguimiento envía a lo sumo una actualización. `reset` elimina una puntuación y devuelve false si falta. Solo se compara el valor con `expected`. Si difiere o se intenta escribir un valor de solo lectura, se obtiene `conflict`. Una puntuación de solo lectura se puede eliminar, como hace `/scoreboard players reset`. Una puntuación nueva no tiene etiqueta si no le das una. En un objetivo con `auto_update`, cuando un comando, un disparador o un criterio cambia la puntuación, la etiqueta pasa a ser el nombre visible de su titular. Aún puedes editar la etiqueta y el formato numérico de una puntuación existente. Las puntuaciones nuevas nacen bloqueadas. Los cambios de presentación conservan el bloqueo de `/trigger`.

Las llamadas directas usan compuestos NBT sin nombre. Si falta la puntuación, se reciben cero bytes. `serial`, `value` y `expected` son campos `Int`. `criterion` es una cadena. `slots` enumera los nombres de las posiciones de visualización por ID. `hearts`, `auto_update`, `read_only` y `locked` son indicadores `Byte` de valor 0 o 1. `title` y `label` son componentes de texto en su formato guardado. El campo `type` de `format` admite `minecraft:blank`, `minecraft:fixed` con un componente en `value` o `minecraft:styled` con campos de estilo. Las versiones posteriores pueden añadir campos, posiciones y formatos. El SDK entrega en `other_format` un formato que no conoce.

Asigna el valor `Byte` 1 a `clear_label` o `clear_format` y omite el campo correspondiente. Las ediciones vacías, las claves desconocidas o repetidas, los campos contradictorios y los tipos incorrectos dan `bad_argument`. Los nombres del objetivo y de la entrada deben tener contenido y respetar ambos límites por nombre, 32.767 unidades UTF-16 y 65.535 bytes en UTF-8 modificado. Una respuesta o edición NBT de más de 256 KiB o con más de 64 niveles de anidamiento da `budget_exceeded`.

La API 1.171 permite enumerar el marcador, cambiar lo que muestran sus ranuras de visualización y eliminar un objetivo. Este ejemplo deja los puntos solo en la lista de jugadores, vacía la barra lateral y elimina los objetivos de la última ronda:

```calx
import calcite.{AbiError, LiveCtx}
import calcite.live_scores.{DisplaySlot, LiveObjective, clear_slot}

pub fn end_round(ctx: LiveCtx) ! AbiError {
    let points = (try LiveObjective.named(ctx, "points")).key
    _ = try points.show_only(ctx, some(DisplaySlot.PlayerList))
    _ = try clear_slot(ctx, DisplaySlot.Sidebar)
    for o in try LiveObjective.all(ctx, some(String("dummy"))) {
        if o.key.name.starts_with("round.") { try o.key.remove(ctx) }
    }
}
```

`LiveObjective.names` y `LiveObjective.all` abarcan todos los objetivos o solo los de un criterio, como el que da `Statistic.criterion()`. `shown_in` busca el objetivo de una ranura. `show` pone un objetivo en una ranura en lugar del que había, y `show_only` además lo quita de las demás. `DisplaySlot.TeamSidebar(color)` es la barra lateral de los jugadores de un equipo de ese color. Estas llamadas devuelven false si nada ha cambiado. `remove` elimina también las puntuaciones del objetivo. El juego permite un objetivo con el nombre vacío, pero ninguna otra llamada puede leerlo, así que solo `names` lo incluye.

`score_entries` enumera todas las entradas, `scores_of` lee todas las puntuaciones de una y `reset_scores` quita la entrada con todas ellas. Una entrada cuyo último objetivo se eliminó sigue en la lista hasta que se restablece. Las llamadas directas son `live_scoreboard_names` y `live_team_page`, con hasta 4.096 nombres por página, `live_display_slot`, `live_objective_remove` y `live_entry_reset`.

### Marcas en los mapas {#marks-on-maps}

`live_map_mark` pone una marca en un mapa, por el ID del mapa, el `minecraft:map_id` de su pila, y una clave del plugin. La misma clave otra vez cambia esa marca. Tiene el aspecto de un `minecraft:map_decoration_type`, de vanilla o uno que el plugin [registró](registries.md#what-can-be-registered). Se muestra a menos de 63 píxeles del centro del mapa, y la función dice si es así. Los bytes de `data` son del propio plugin, como dónde está el bloque que representa la marca. A un cliente con el mod del plugin solo se le envía una marca de un tipo registrado por el plugin cuando este ha llamado a `registry_remap` para `REGISTRY_MAP_DECORATION_TYPE`.

Las marcas se guardan con el mapa. Mientras el plugin no está cargado se conservan y no se muestran. Las marcas de otro plugin pueden tener las mismas claves, y ningún plugin ve ni cambia las del otro. Una copia bloqueada del mapa también tiene las marcas.

Vanilla quita un estandarte de un mapa cuando el mapa se vuelve a dibujar ahí y el estandarte ya no está. `map_mark_check` es lo mismo para una marca: llega con el ID del mapa, la clave y `data` cuando se ha dibujado la columna de bloques en la que se puso la marca. Mira el bloque en el mundo, y llama a `live_map_unmark` o `live_map_mark` si no está como estaba. La entrada:

| Bytes | |
| --- | --- |
| De 0 a 7 | El handle del mundo, un `u64` |
| De 8 a 11 | El ID del mapa, un `i32` |
| De 12 a 15 | Cuántos bytes tiene la clave, un `u32` |
| Desde 16 | La clave, y después `data` |

Para que un clic con un mapa ponga o quite una marca, como con un estandarte, responde a `use_block` para `minecraft:filled_map`: `live_map_unmark` si `live_map_mark_data` da lo mismo que tendría la marca, y si no `live_map_mark`, salvo que `live_map` diga que hay más de 256 en `counted`.

## Paquetes de datos {#data-packs}

La carpeta `data/` de un plugin es un [paquete de datos](registries.md#in-a-data-pack) con sus recetas, etiquetas, tablas de botín y avances. Un `pack.mcmeta` a su lado con `below_world` permite que los paquetes de un mundo los cambien.

| Función | Qué da |
| --- | --- |
| `live_resources` | Los archivos de una carpeta en todos los paquetes, como `recipe` o `recipe/crafting`: el ID de cada uno, como `create:recipe/crafting/shaft.json`. |
| `live_resource` | Un archivo, del paquete más alto que lo tiene. |
| `live_tag` | Lo que hay en una etiqueta, como ID de ejecución. |
| `live_data_fix` | Lleva una estructura, un texto, un estado de bloque o una pila de una versión anterior del juego a la de esta. |

Lee lo que necesites en `start` y de nuevo en `reload`, no en cada tick. Las dos primeras pueden leer archivos propios del plugin que vanilla no usa, como las recetas de sus propias máquinas. Un nombre que no tiene nada da `not_found`, y es fácil registrarlo y no mirarlo nunca, así que haz que una prueba busque cada etiqueta, sonido y avance que nombra el código.

En `calcite.pack_entries`, `pack_files(ctx, "recipe")` enumera cada archivo seleccionado una sola vez, en orden de ID, incluidas las subcarpetas. Pasa un ID completo como `probe:recipe/turning/cog.json` a `ctx.live_resource` para leer el archivo del paquete de mayor prioridad que lo contenga.

`pack_keys(ctx, "recipe")` enumera las claves válidas de las entradas JSON en el mismo orden sin leer el contenido. En el ejemplo se obtiene `probe:turning/cog`. Con `pack_keys(ctx, "recipe/turning")` se obtiene `probe:cog`. Usa esa clave en `pack_value(ctx, "recipe/turning", "probe:cog")`. Solo se quita el sufijo `.json` final. Una carpeta vacía devuelve una lista vacía.

### Variantes de animales {#animal-variants}

Usa `calcite.variants` para gatos, gallinas, vacas, ranas, cerdos, lobos y nautilos zombis. Las ranas y los nautilos zombis solo tienen variantes de aspecto. Los lobos usan `Assets.Wolf` con texturas para los estados salvaje, domesticado y enfadado. Guarda el primer valor JSON en `Animal.Pig.skin_path("farm:reed")` y el segundo en `Animal.Pig.sound_path("farm:reed")`. Incluye la textura en el paquete de recursos.

```calx
import calcite.{AbiError}
import calcite.sounds.{SoundEvent}
import calcite.variants.{Animal, Assets, Cue, Model, SkinVariant, SoundVariant}
import std.json.{Json}

pub fn pig_files() -> (Json, Json) ! AbiError {
    let skin = SkinVariant {
        animal: Animal.Pig,
        assets: Assets.Skin("farm:entity/reed"),
        model: Model.Cold,
    }
    let voice = SoundVariant {
        animal: Animal.Pig,
        adult: [(Cue.Ambient, SoundEvent.Named("minecraft:entity.pig.ambient"))],
    }
    return (try skin.json(), try voice.json())
}
```

Añade entradas `SpawnRule` a `spawn_conditions` para la aparición natural. Una regla sin condición se aplica en todas partes. Al generar el JSON, si omites un conjunto obligatorio para las crías se copian los valores de los adultos. Un conjunto de sonidos vacío explícito se conserva vacío. Las vacas comparten un solo conjunto de sonidos. `SkinVariant.read` y `SoundVariant.read` leen JSON. Sus métodos `live` leen el archivo del paquete seleccionado de mayor prioridad que lo contiene. La lectura exige ambos conjuntos cuando el formato lo requiere.

## La API normal {#the-ordinary-api}

En una llamada live también funcionan las funciones del ámbito de región y global que no dependen de una región: `log`, `id_resolve`, `player_send`, `data_read` y `data_write`, `task_schedule`, `message_send`, `async_file`, `custom_payload_send`, etc. Funcionan para cualquier jugador, esté donde esté, y necesitan las mismas capacidades que en otros sitios. Lo que cambian ocurre cuando la llamada ha terminado, y no ocurre si falla.

Estas funciones ordinarias no están disponibles en una llamada live.

| En lugar de | Que da | Alternativa |
| --- | --- | --- |
| `block_get`, `block_set`, `blocks_read`, `blocks_write` | `out_of_region` | `live_block_get`, `live_block_set`, `live_blocks_read` |
| `block_conditions` | `out_of_region` | Úsala en el ámbito de región o de servidor. |
| `entity_spawn` y otras llamadas sobre las entidades de una región | `wrong_phase` o `unsupported` | `live_entity_spawn` y las demás |
| `entity_by_uuid` | `wrong_scope` | `live_entity_by_uuid` |
| `player_teleport_request` | `wrong_phase` | `live_entity_place` |

Un comando que ejecuta `command_run_console` también llega después de la llamada, así que su efecto no se puede leer en la misma llamada.

Lo que se registra durante la carga, como `registry_register`, `command_register` y `event_subscribe`, no tiene método en `LiveCtx`.

Un plugin puede tener además [`whole_world`](calling-the-host.md#the-whole-world). Sus eventos, comandos y tareas llegan entonces a todo el mundo con las funciones normales, y tienen la memoria de la instancia. Sus llamadas live siguen igual, y en ellas `chunk_load` y `player_has_played` dan `wrong_scope`. Cuando el `chunk_load` de otro plugin hace que se carguen o descarguen chunks, la instancia se entera al terminar la llamada de ese plugin.

## Más tarde {#later}

- **Para un bloque**: `live_tick_schedule`, que llama a su callback `tick`.
- **Para cualquier cosa de la instancia**: un número de ticks en el struct, que se descuenta en `level_tick` o `tick_end`. Es la forma habitual.
- **Con `task_schedule`**: la llamada de la tarea tiene la memoria de la instancia pero no el ámbito live, así que solo puede dejar una nota. Lo mismo vale para los eventos, los mensajes y los resultados de `async_file` y `async_http`.

```calx
struct Notes {
    /// Results that came in and wait for the end of the tick.
    arrived: List<List<u8>> = List<List<u8>>()
}

impl Notes {
    fn run(mut self, c: LiveCtx, kind: u32, target: u64, input: List<u8>) ! AbiError {
        if kind == CALL_KIND_ASYNC {
            // No `live_*` function works here.
            self.arrived.push(try c.async_result(AsyncOp { raw: u64_le(input, 0) }))
        } else if kind == CALL_KIND_LIVE and u32.wrap(target) == LIVE_CALL_TICK_END {
            for one in self.arrived.copy() { try use_result(c, one) }
            self.arrived.clear()
        }
    }
}
```

Para esto `part_call` tiene que pasar `CALL_KIND_ASYNC`, y un plugin que también usa `@io` o `kit.file` necesita entonces distinguir sus propias operaciones de esas.

## Límites {#limits}

| Límite | |
| --- | --- |
| Tiempo | 5 segundos por llamada, o una quinta parte de `crash-hang-seconds` o `max-tick-time` si es menos, aparte del presupuesto de tick del plugin. El `start` tiene el doble. Si el `tick-budget-ms` en `plugins/capabilities.toml` es mayor, se aplica ese. Eso solo detiene una llamada que se cuelga. Un tick tiene 50 ms para todo, así que intenta que sean pocos. Vale para todas las llamadas que tienen la memoria de la instancia, también eventos y tareas, pero no para sus servicios ni sus manejadores de eventos de otros plugins, que tienen el [presupuesto de tick](capabilities-and-budgets.md#budgets) para cada llamada. `hold_tick` no cambia nada de esto, y las llamadas live no cuentan para los plugins que lo tienen. |
| Memoria | `plugin-heap-mb`, 256 MiB por defecto, o el `heap-mb` propio del plugin en `plugins/capabilities.toml`, hasta 1024. Contiene todo lo que guarda la instancia, mientras esté en marcha. |
| Registro | 128 líneas o 64 KiB en una llamada. |
| `live_blocks_read` | 4.096 bloques. |
| `live_clip`, `live_clip_hits` | 4.096 bloques en cada eje. |
| `live_collide`, `live_entity_move`, `live_entity_box` | 33.554.432 bloques que abarquen la caja y su recorrido, y un recorrido de 1.000 en cada eje. |
| `live_tick_schedule` | 72.000 ticks. |
| Posiciones | 30.000.000 de bloques desde el centro en x y z, y 20.000.000 en y. |
| NBT | 496 niveles de profundidad. |

Lo que pasa de uno de los seis últimos da `bad_argument`.

Compila con `calx build --plugin --release`. El plugin de Create va así unas cinco veces más rápido que en una compilación de depuración.

## Hilos {#threads}

Todo lo que recibe la instancia se ejecuta en el hilo del servidor, una llamada cada vez, y el resto del servidor espera. No necesita bloqueos. Fuera de ese hilo están:

- las etapas de worldgen, que se ejecutan en hilos de trabajo sin la memoria de la instancia,
- los frames de paquetes sin procesar, que tienen la suya,
- el trabajo de archivos, HTTP, SQL y sockets, cuyos resultados vuelven como llamadas.

Tampoco puede colarse en medio una llamada live de otro plugin. Dos plugins con instancias live se turnan, en el orden de carga.

## Errores frecuentes {#pitfalls}

La mayoría de estos salieron al convertir el mod Create en un plugin.

- **Un callback que nunca llega.** Su nombre no está en `callbacks` de la definición. Nada lo avisa.
- **Redstone o cajas que desaparecen tras un reinicio.** `live_signal_set` y `live_block_boxes` duran hasta que se va el bloque o su chunk. Vuelve a fijarlos en `chunk_load`.
- **Todo dos veces tras un fallo.** `start` no vació lo que había. Consulta [fallos](#faults).
- **Una lista que cambia durante un bucle.** Fijar un bloque puede traer callbacks que añaden y quitan entidades de bloque. Recorre una copia, y comprueba que cada una sigue ahí.
- **Actuar sobre el primer `live_event` antes de tomar el segundo.** Lo que haces entonces desencadena más, y se pierde el orden. Tómalos todos y después actúa.
- **Una máquina cortada por la mitad por un chunk sin cargar.** Su otro extremo se lee como `not_found`. Déjala como está, y arréglala en el `chunk_load` de ese chunk.
- **Datos enviados demasiado a menudo.** Un cliente recibe los datos de una entidad de bloque con el chunk, y `chunk_watch` llega justo antes. Escribe ahí lo que avanza solo, como un ángulo, y usa `send` solo para los cambios que un cliente no puede deducir.
- **Lo que los clientes pueden hacer que recuerde el plugin.** Una carga útil puede nombrar cualquier posición, jugador o número. Limita cuánto se guarda por cada jugador, y descártalo en `player_leave`.
- **Un handle antiguo.** Una entidad en otro mundo tiene otro handle. Guarda los UUID para lo que tiene que durar, y búscalos con `live_entity_by_uuid`.
- **Una respuesta a `craft` que depende de algo más que la cuadrícula.** El servidor guarda cada respuesta.
- **Recetas con un manejador `craft`.** Ambas llamadas usan las respuestas guardadas por el servidor. `live_craft` omite las recetas sin respuesta. `live_craft_preview` se detiene en la primera y devuelve `pending`. La fabricación normal aporta la respuesta, así que puede seguir en `pending` hasta que alguien pruebe esa cuadrícula. No se pueden anidar llamadas live. Por la misma razón, `entity_save` no llega durante una llamada: `live_entity_read` da lo último que se conservó.
- **Una compilación de depuración en uso.** Consulta [límites](#limits).

## Pruebas {#testing}

Una instancia live necesita un servidor con mundos, así que [una prueba solo del host](testing.md#test-the-host-alone) no basta. Inicia un servidor de pruebas en una carpeta de mundo propia, nunca en una que te importe, y comprueba con comandos: `/setblock`, `/data get block`, `/execute if block`, `/tick step` y `/forceload`. Lo que muestra `data get block` es lo que se guarda, así que también prueba `block_entity_read`.

Pruebas que vale la pena tener para cada entidad de bloque:

1. Colócala, úsala y compara `/data get block` con lo que esperas.
2. Descarga su chunk y vuelve a cargarlo. `/forceload remove` solo descarga un chunk si no hay ningún chunk forzado a tres o menos y nadie está cerca.
3. Detén el servidor, inícialo y mira otra vez.
4. `/setblock` con NBT, `/setblock` con `strict`, y `/clone`.
5. Un pánico a propósito, y que todo siga después.

En el repositorio de Calcite, `src/test/plugin_live*.calx` prueban las funciones live con un plugin pequeño y un servidor en un solo proceso, y `src/test/support/live_probe.calx` lo prepara. `src/test/plugin_live_showcase.calx` ejecuta el ejemplo.

Referencia (en inglés): [live](../../../../../docs/plugins/api/live.md), [layouts y constantes](../../../../../docs/plugins/api/types.md).
