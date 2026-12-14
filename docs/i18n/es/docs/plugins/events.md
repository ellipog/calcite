---
title: Eventos
description: Cómo gestionar los eventos del servidor con @on, modificarlos y cancelarlos, y definir eventos propios de un plugin.
---

# Eventos

Un manejador es una función con `@on` y el nombre del evento. Se ejecuta en el ámbito del evento, en la región donde ocurrió, en la instancia global o, para los eventos de una conexión, en el hilo de red, y recibe el evento como un `Event`: `e.get` y `e.player` leen sus campos, `ctx.event_set_field` cambia uno modificable, y `Event.cancel` cancela uno que sea cancelable. El host solo despacha los eventos que gestiona algún plugin activado: un evento sin usar cuesta la comprobación de un bit.

## Ejemplo {#example}

Los jugadores cuyo nombre empieza por `A` entran y salen sin mensaje. Los demás reciben el mensaje propio del plugin.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
    quit: Quit
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    try announce(ctx, e, "arrived")
}

@on("player_quit")
pub fn quit(ctx: RegionCtx, e: Event) ! AbiError {
    try announce(ctx, e, "left")
}

fn announce(ctx: RegionCtx, e: Event, what: str) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    if name.starts_with("A") {
        try ctx.event_set_field(String("message"), [])
    } else {
        let message = try Text.plain("{name} {what}").component(ctx)
        try ctx.event_set_field(String("message"), message)
    }
}
```

El plugin solicita la capacidad `events` en `plugin.toml`, que se concede al solicitarla.

## Orden y cancelación {#order-and-cancelling}

`@on` recibe una prioridad: `Priority.Early`, `Priority.Normal` (la predeterminada), `Priority.Late` o `Priority.Observe`. Los manejadores se ejecutan en ese orden; dentro de una misma prioridad, los plugins se ejecutan en orden de dependencias y después por ID. Un evento cancelado sigue pasando a los manejadores posteriores, que pueden anular la cancelación. Los manejadores `Observe` ven el resultado y no pueden cambiarlo.

Lo que hace un manejador, como un teletransporte o un cambio de inventario, queda confirmado cuando retorna, aunque un manejador posterior cancele el evento. Un plugin que solo debe actuar sobre lo que de verdad ocurrió lo hace en un manejador `Observe`, que ve el resultado.

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{Priority, on, plugin}
import calcite.kit.{Event}

@plugin(id: "floor", name: "Floor", version: "0.1.0")
pub struct Floor {
    guard: Guard
}

// Nobody walks down below y 0.
@on("player_move_block", priority: Priority.Early)
pub fn guard(ctx: RegionCtx, e: Event) ! AbiError {
    let to = e.get<BlockPos>("to") else return
    if to.y < 0 {
        try Event.cancel(ctx, true)
    }
}
```

Cancelar `"player_move_block"` rechaza el movimiento igual que el servidor rechaza uno por su cuenta: el jugador vuelve a donde estaba y su velocidad queda a cero. Lo que el movimiento ya causó antes, como los sonidos de pasos o el reinicio de la caída, se mantiene.

## Llamadas {#calls}

Los atributos hacen estas llamadas; un plugin sin el SDK las hace por su cuenta.

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `event_subscribe` | Suscribe a un evento con una prioridad, al cargar. `@on` la llama. | `conflict` para una segunda suscripción con la misma prioridad, `wrong_phase` después de la carga. |
| `event_cancel` | Cancela el evento actual o anula su cancelación. | `denied` en un manejador `Observe` o donde el evento no se puede cancelar, `wrong_phase` fuera de un manejador de eventos. |
| `event_cancelled` | Si el evento actual está cancelado hasta el momento. | `wrong_phase` fuera de un manejador de eventos. |
| `event_set_field` | Cambia uno de los campos modificables del evento actual, como NBT. Con bytes vacíos se omite un campo opcional. | `not_found` para un campo que el evento no tiene, `denied` para uno que no es modificable o que ya no se puede cambiar, o en un manejador `Observe`, `bad_argument` para un valor de tipo incorrecto. |
| `event_define` | Define un evento propio del plugin, al cargar, a partir de una struct `@event`. | |
| `event_fire` | Dispara uno de los eventos del plugin y ejecuta sus suscriptores en este ámbito. | |

Aún no están en el host: `event_define`, `event_fire`. Un plugin con un componente `@event` no carga y da `unsupported` hasta que lo estén.

## Eventos {#events}

Cada campo es una etiqueta NBT: un handle como `player` es un long, y una posición, un int array de 3 elementos. Los campos marcados con un asterisco se pueden cambiar. Todos los campos están en la [referencia de eventos](../../../../../docs/plugins/api/events.md) (en inglés).

### Conexiones {#connections}

Se ejecutan en el ámbito net, con un `NetCtx`.

| Evento | Cancelable | Campos |
| --- | --- | --- |
| `"status_ping"` | no | `connection`, `protocol`, `motd`*, `online`*, `max_players`*, `version_name`* |
| `"pre_auth"` | sí | `connection`, `name`, `address`, `reason`* |
| `"configuration_start"` | no | `connection`, `player` |

Un tick dispara como mucho 16 eventos `"status_ping"` y 16 `"pre_auth"`, así que un cliente que abre una conexión tras otra no puede hacer que se llame a los manejadores por cada una. Los ticks que el servidor ejecuta antes de tiempo, como cuando se pone al día, solo empiezan una cuenta nueva si ha pasado al menos medio tick desde la anterior, así que en el tiempo de un tick se disparan como mucho el doble. Un ping que pasa de ahí recibe el estado propio del servidor, como sin plugins. Un inicio de sesión que pasa de ahí espera a un tick posterior, en el orden en que llegaron las conexiones, y se consulta entonces. Uno cuyo manejador no se ejecutó porque su plugin agotó el presupuesto del tick también espera, y se vuelve a consultar a todos los manejadores, así que un manejador de `"pre_auth"` puede ver el mismo inicio de sesión más de una vez. Solo espera un inicio de sesión por dirección a la vez: una dirección IPv4, o los primeros 48 bits de una dirección IPv6, y detrás de Velocity la dirección que reenvía el proxy. Otro inicio de sesión desde esa dirección mientras uno espera se rechaza por intentarlo demasiado pronto, sin consultar a los manejadores. Un cliente con muchas direcciones aún puede retrasar los inicios de sesión así: cada uno espera un tick por cada 16 que tiene delante, y un inicio de sesión caduca a los 30 segundos. Ningún inicio de sesión sigue antes de que se haya ejecutado el manejador de cada plugin habilitado. El manejador de un plugin deshabilitado ya no se ejecuta, así que cuando los fallos deshabilitan un plugin, por ejemplo un manejador de `"status_ping"` lento que se pasa de su presupuesto, su manejador de `"pre_auth"` deja de comprobar los inicios de sesión.

### Jugadores {#players}

| Evento | Cancelable | Campos |
| --- | --- | --- |
| `"player_join"` | no | `player`, `message`* |
| `"player_quit"` | no | `player`, `message`* |
| `"player_kick"` | sí | `player`, `reason`* |
| `"player_move_block"` | sí | `player`, `from`, `to`, `cause` |
| `"player_teleport"` | sí | `player`, `from`, `to`*, `to_world`* |
| `"player_change_world"` | no | `player`, `from`, `to` |
| `"player_respawn"` | no | `player`, `world`*, `at`* |
| `"player_chat"` | sí | `player`, `message`, `filter_mask`* |
| `"command_preprocess"` | sí | `player`, `command`* |
| `"player_interact_block"` | sí | `player`, `pos`, `face`, `hand`, `item` |
| `"player_interact_entity"` | sí | `player`, `entity`, `hand` |

Un mensaje de chat se puede cancelar o enmascarar, pero nunca cambiar, para que su firma siga siendo válida. `"command_preprocess"` también se ejecuta en la instancia global para los comandos de consola.

### Bloques, objetos e inventarios {#blocks-items-and-inventories}

| Evento | Cancelable | Campos |
| --- | --- | --- |
| `"block_break"` | sí | `player`, `pos`, `state`, `drops`*, `xp`* |
| `"block_place"` | sí | `player`, `pos`, `state`*, `against` |
| `"item_drop"` | sí | `player`, `item`* |
| `"item_pickup"` | sí | `player`, `entity`, `item` |
| `"item_consumed"` | sí | `player`, `item` |
| `"inventory_click"` | sí | `player`, `inventory`, `slot`, `button`, `action` |
| `"container_open"` | sí | `player`, `pos`, `inventory` |
| `"container_close"` | no | `player`, `inventory` |
| `"craft_item"` | sí | `player`, `recipe`, `result`* |

Un `"block_break"` no se puede cancelar una vez que las recompensas de progresos que provoca ejecutan algo que el servidor no puede deshacer, como un comando de un plugin o un cambio en otro jugador: para entonces el bloque ya no está y la recompensa se ha ejecutado, así que `Event.cancel` devuelve `denied`. Sus `drops` y `xp` aún se pueden cambiar, salvo un tipo del que ya ha aparecido algo, como el contenido de un cofre o la XP de un horno.

### Entidades {#entities}

| Evento | Cancelable | Campos |
| --- | --- | --- |
| `"entity_spawn"` | sí | `entity`, `reason` |
| `"entity_remove"` | no | `entity`, `reason` |
| `"entity_damage"` | sí | `entity`, `source`, `attacker`, `amount`*, `knockback`* |
| `"entity_death"` | no | `entity`, `killer`, `weapon`, `drops`*, `xp`* |
| `"entity_heal"` | sí | `entity`, `amount`*, `reason` |
| `"effect_apply"` | sí | `entity`, `effect`, `duration`*, `amplifier`* |
| `"projectile_hit"` | sí | `projectile`, `entity`, `pos` |
| `"explosion"` | sí | `world`, `center`, `power`*, `blocks`*, `entities` |
| `"entity_target"` | sí | `entity`, `target`* |
| `"portal_use"` | sí | `entity`, `from`, `to`* |

### Mundo {#world}

| Evento | Cancelable | Campos |
| --- | --- | --- |
| `"chunk_load"` | no | `world`, `chunk`, `generated` |
| `"chunk_unload"` | no | `world`, `chunk` |
| `"block_physics"` | sí | `world`, `pos`, `state`, `source` |
| `"redstone_change"` | no | `world`, `pos`, `old_power`, `new_power`* |
| `"piston_move"` | sí | `world`, `pos`, `extending`, `blocks` |
| `"weather_change"` | sí | `world`, `raining`*, `thundering`* |

`"weather_change"` se ejecuta en la instancia global.

### Servidor {#server}

| Evento | Cancelable | Campos |
| --- | --- | --- |
| `"tick_start"` | no | `tick` |
| `"tick_end"` | no | `tick` |
| `"datapack_reload"` | no | |
| `"server_started"` | no | |
| `"server_stopping"` | no | |
| `"autosave"` | no | |
| `"plugin_enabled"` | no | `plugin` |
| `"plugin_disabled"` | no | `plugin`, `reason` |

`"tick_start"` y `"tick_end"` están definidos para cada región y para la instancia global. Los demás se ejecutan en la instancia global.

Se disparan hoy: `"block_break"`, `"configuration_start"`, `"player_join"`, `"player_move_block"`, `"player_quit"`, `"pre_auth"`, `"status_ping"`, `"tick_start"`. El servidor aún no dispara los demás eventos, y dispara `"tick_start"` solo en la instancia global.
