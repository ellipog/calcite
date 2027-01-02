---
title: Eventos
description: Cómo gestionar los eventos del servidor con @on, modificarlos y cancelarlos, y definir eventos propios de un plugin.
---

# Eventos

Un manejador es una función con `@on` y el nombre del evento. Se ejecuta en el ámbito del evento, en la región donde ocurrió, en la instancia global o, para los eventos de una conexión, en el hilo de red, y recibe el evento como un `Event`: `e.get` y `e.player` leen sus campos, `ctx.event_set_field` cambia uno modificable, y `Event.cancel` cancela uno que sea cancelable. El host solo despacha los eventos que gestiona algún plugin activado: un evento sin usar cuesta la comprobación de un bit.

El primer parámetro es el contexto del ámbito en el que se ejecuta el evento, `RegionCtx`, `GlobalCtx` o `NetCtx`, o bien `u64`, el token de contexto sin procesar. Con el contexto de un ámbito en el que el evento no se ejecuta, el plugin no se compila. Tres eventos se ejecutan en dos ámbitos. Un manejador de `"tick_end"` o `"resource_pack_status"` con un contexto recibe solo las llamadas de su propio ámbito, y uno con `u64` las recibe todas. Un manejador de `"command_preprocess"` tiene que recibir `u64`, para que a un plugin que bloquea comandos no se le escape ninguno. El SDK aplica estas reglas al compilar el plugin. En un plugin compilado con un SDK anterior, un manejador recibe todas las llamadas sea cual sea su contexto, así que uno de `"tick_end"` con `GlobalCtx` se ejecuta también una vez por región activa. Cuando se vuelve a compilar el plugin, se ejecuta una vez por tick.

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

`@on` recibe una prioridad: `Priority.Early`, `Priority.Normal` (la predeterminada), `Priority.Late` o `Priority.Observe`. Los manejadores se ejecutan en ese orden; dentro de una misma prioridad, los plugins se ejecutan en orden de dependencias y después por ID. Un evento cancelado sigue pasando a los manejadores posteriores, que pueden anular la cancelación. Los manejadores `Observe` ven el resultado y no pueden cambiarlo. El veto de `player_break_check` o `block_break_check` es definitivo.

Lo que hace un manejador, como un teletransporte o un cambio de inventario, queda confirmado cuando retorna, aunque un manejador posterior cancele el evento. Un plugin que solo debe actuar sobre lo que de verdad ocurrió lo hace en un manejador `Observe`, que ve el resultado.

`ctx.event_flags()` le dice a un manejador lo que puede hacer antes de que haga nada: `EVENT_FLAG_CANCELLABLE` si puede cancelar el evento, `EVENT_FLAG_WRITABLE` si puede cambiar un campo y `EVENT_FLAG_CANCELLED` si el evento está cancelado hasta el momento. Léelo antes de un efecto que requiera cancelar el evento, porque algunos no siempre se pueden cancelar, como un `"block_break"`.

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

Cancelar `"player_move"` o `"player_move_block"` rechaza el movimiento igual que el servidor rechaza uno por su cuenta: el jugador vuelve a donde estaba y su velocidad queda a cero. Cancelar `"player_move"` también lo vuelve a girar hacia donde miraba. Los dos se disparan solo con el movimiento propio de un jugador, así que hoy `cause` en `"player_move_block"` es siempre `MOVE_CAUSE_WALK`. Lo que el movimiento ya causó antes, como los sonidos de pasos o el reinicio de la caída, se mantiene.

## Avalanchas {#floods}

Un cliente puede disparar algunos eventos tan a menudo como quiera: `"status_ping"`, `"pre_auth"`, `"player_login"`, `"configuration_start"`, `"code_of_conduct"` y `"connection_configured"` al conectarse, y `"player_move"`, `"player_move_block"`, `"player_client_tick_end"`, `"tab_complete"` y `"block_break"` en el juego. Sus manejadores, los comandos de plugin de un jugador y sus sugerencias, y los hooks de red en bruto a los que llegan los paquetes de un cliente se ejecutan con el presupuesto para clientes del plugin, aparte de su presupuesto del tick, así que un cliente que envía tan rápido como puede nunca deshabilita un plugin cuyos manejadores son rápidos. También usan ese presupuesto `"configuration_click"`, `"cookie_answer"` y `"query"`, este último por la dirección de la que vino.

- Cada llamada recibe el presupuesto del tick entero para ella sola, y solo es un fallo si ella sola se pasa de él. Un manejador lento en cada llamada se sigue deshabilitando tras `plugin-fault-limit` fallos.
- En un tick, las llamadas que no son de hooks de red en bruto comparten otro presupuesto del tick, y las de un cliente usan como mucho una cuarta parte. Un cliente es un jugador en cuanto su conexión está en configuración y, antes, la dirección de la que vienen sus conexiones, como para los inicios de sesión que esperan.
- Una llamada a un manejador de eventos que empezaría pasada la cuarta parte de su cliente, o pasado el presupuesto compartido, no se ejecuta y no es un fallo. Un ping recibe el estado propio del servidor, un inicio de sesión espera a un tick posterior, las sugerencias quedan como estaban y un comando falla. Un movimiento o una rotura se rechaza, como si se cancelara, cuando no se ejecutó un manejador que podía cancelarlo, así que una avalancha no puede saltarse una comprobación: un movimiento rechazado devuelve al jugador a donde estaba.
- Lo que las llamadas de un cliente se pasan de su cuarta parte se descuenta de sus cuartas partes de los ticks siguientes, así que un cliente cuya única llamada usa casi todo el presupuesto espera varios ticks antes de la siguiente. La primera llamada de un jugador en un tick se ejecuta aunque el presupuesto compartido esté agotado, salvo que aún deba tiempo así, de modo que las avalanchas de otros no impiden que se atienda el primer evento de un jugador en un tick. Una dirección no tiene esa llamada.
- La llamada de un hook de red en bruto, para un paquete que envía el cliente, una tarea de configuración, un payload personalizado o una respuesta de inicio de sesión, se ejecuta siempre, porque saltarla rechazaría al cliente, lo dejaría atascado o dejaría pasar lo que envió sin la comprobación del hook. Su tiempo cuenta para la cuarta parte de su cliente, así que un cliente que satura un hook ve saltadas las llamadas de sus propios manejadores de eventos, pero no para el presupuesto compartido, así que no salta las de ningún otro cliente. En cuanto las llamadas de un hook llevan a un cliente más allá de su cuarta parte, el servidor no procesa ningún otro paquete de ese cliente hasta el tick siguiente, y luego sigue donde se detuvo: cada paquete sigue llegando a los hooks, en orden, unos ticks más tarde en una avalancha, y el tick sigue acotado. Lo que el cliente envía mientras tanto espera en la memoria del servidor, así que donde clientes no fiables pueden llegar al canal de un plugin, configura también `rate-limit` en `server.properties`.

Un manejador que debe ver cada evento de un cliente, como la comprobación de movimiento de un anticheat, tiene que tardar bastante menos de una cuarta parte del presupuesto del tick con todos los eventos de ese cliente en un tick: pasado eso, los movimientos del cliente se rechazan hasta un tick posterior. El servidor responde una petición de sugerencias por jugador y tick, como vanilla.

## Eventos propios de un plugin {#a-plugins-own-events}

Una struct con `@event` y un nombre es un evento que el plugin define al cargar. Cada campo se envía a los suscriptores; uno con `@mutable` lo pueden cambiar ellos, y el resto es de solo lectura. Un campo no puede ser opcional. `fire` ejecuta los suscriptores antes de volver, con el orden y la cancelación de arriba, y devuelve si el evento terminó cancelado y sus campos tal como los dejaron.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{event, plugin}

@plugin(id: "homes", name: "Homes", version: "1.0.0")
pub struct Homes {
    teleport: Teleport
}

@event("teleport")
pub struct Teleport {
    pub player: u64 = 0
    pub home: String = ""
    @mutable
    pub delay: i32 = 0
}

// The ticks to wait before the teleport, or none where a subscriber cancelled it.
pub fn delay(ctx: GlobalCtx, player: u64, home: own String) -> i32? ! AbiError {
    let sent = Teleport { player: player, home: home, delay: 60 }
    let fired = try sent.fire(ctx)
    if fired.cancelled {
        return none
    }
    return some(fired.event.delay)
}
```

Otro plugin se suscribe con `@on` y el plugin y el nombre del evento, y depende de ese plugin para que cargue antes. La carga falla si el evento no está; con `optional: true`, en cambio, el manejador se deja fuera. Lo mismo vale para un evento integrado que un servidor más antiguo no tiene.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{Priority, on, plugin}
import calcite.kit.{Event, to_bytes}
import std.nbt.{Tag}

@plugin(id: "quick", name: "Quick", version: "1.0.0")
pub struct Quick {
    faster: Faster
}

// Nobody waits more than a second.
@on("homes:teleport", priority: Priority.Early, optional: true)
pub fn faster(ctx: GlobalCtx, e: Event) ! AbiError {
    let delay: i32? = e.get("delay")
    if (delay ?? 0) > 20 {
        try ctx.event_set_field(String("delay"), to_bytes(Tag.Int(20)))
    }
}
```

Los manejadores se ejecutan en el ámbito de quien dispara el evento, y solo los que tienen un contexto que encaja: `RegionCtx` en una región, `GlobalCtx` en la fase global y `u64` en cualquiera de los dos. Cada uno se ejecuta como una llamada a un servicio, con lo que le queda a la llamada de quien dispara, y junto con los servicios a los que llaman llegan como mucho a 4 llamadas de profundidad. Un manejador que falla no cambia nada, y el siguiente se ejecuta. Uno detenido por falta de tiempo tampoco cambia nada y, como cuando una llamada a un servicio agota el presupuesto de enrutamiento, ningún manejador posterior se ejecuta en ese disparo; su siguiente llamada se ejecuta como antes. Un plugin no recibe sus propios eventos. El host comprueba los nombres y los tipos NBT conocidos al disparar un evento, incluso sin suscriptores, y comprueba los tipos conocidos al cambiar un campo. Un tipo incorrecto, incluso en un elemento de lista, devuelve `bad_argument`. Los nombres de tipos personalizados no describen su estructura NBT. Si ningún manejador asigna un campo, quien dispara recibe los mismos bytes que envió.

Una recarga en vivo mantiene el ID del evento y sus suscriptores. La nueva versión puede añadir campos, pero una que quita un campo o cambia su tipo o si es modificable no se recarga.

## Filtros de entidades {#entity-filters}

Algunos eventos tratan de entidades, y a un plugin suelen importarle solo unos pocos tipos. `@entity_filter` en una struct vacía dice cuáles, y `@on` recibe el nombre de la struct como su `filter`. El manejador se ejecuta entonces para las entidades que pasan, y las demás no le cuestan nada al plugin.

```calx
import calcite.{AbiError, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{entity_filter, on, plugin}
import calcite.kit.{Event}

@plugin(id: "ledger", name: "Ledger", version: "0.1.0", api: "1.43")
pub struct Ledger {
    livestock: Livestock
    lost: Lost
}

@entity_filter(types: "cow, sheep, pig")
pub struct Livestock {}

@on("entity_death", filter: "Livestock")
pub fn lost(ctx: RegionCtx, e: Event) ! AbiError {
    let animal = e.entity("entity") else return
    let at = try ctx.entity_snapshot(animal)
    try ctx.log(LOG_LEVEL_INFO, "livestock died at {at.x} {at.y} {at.z}")
}
```

Una entidad debe cumplir cada argumento dado. `types` es uno o varios ID de tipos de entidad, de los que basta uno. `type_tag` es una etiqueta de tipos de entidad, sin su `#`. `category` es una categoría de criaturas, como `monster` o `creature`; `misc` es para lo que no aparece por sí solo, como objetos, botes, aldeanos y jugadores. Los ID sin espacio de nombres son los de vanilla, y también valen los tipos de entidad propios de un plugin. Un tipo o una etiqueta que el servidor no tiene no coincide con nada, y se registra. Las etiquetas se vuelven a leer tras `/reload`. `Livestock.has(ctx, entity)` pregunta por una entidad en cualquier llamada de región.

`filter` funciona con `"entity_death"`, `"entity_land"`, `"mob_block_contact"`, `"player_attack_entity"`, `"player_spin_contact"`, `"player_interact_entity"`, `"effect_apply"`, `"entity_effect_tick"`, `"sulfur_launch"`, `"projectile_enter_liquid"`, `"projectile_hit"`, `"portal_use"` y `"portal_exit"`. Con `"projectile_hit"` y `"projectile_enter_liquid"` mira el proyectil, no aquello contra lo que choca. Dentro de un plugin, un manejador con filtro tiene su evento y su prioridad para él solo, así que dale otra prioridad al segundo. Un plugin puede crear hasta 64 filtros.

## Llamadas {#calls}

Los atributos hacen estas llamadas; un plugin sin el SDK las hace por su cuenta.

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `event_subscribe` | Suscribe a un evento con una prioridad, al cargar. `@on` la llama. | `missing_capability` para un evento que [necesita otra capacidad](#events-that-need-another-capability) que el plugin no tiene, `conflict` para una segunda suscripción con la misma prioridad, `denied` para un evento del propio plugin, `not_found` para un evento de plugin que nadie ha definido, `bad_argument` para un evento integrado que este servidor no tiene o una prioridad posterior a `Observe`, `wrong_phase` después de la carga. |
| `event_subscribe_filtered` | Suscribe a un evento para las entidades que acepta un [filtro](#entity-filters), al cargar. `@on` la llama cuando hay un `filter`. | Como `event_subscribe`, y `bad_argument` para un evento que no admite filtro, `bad_handle` o `stale_handle` para un filtro que no es del plugin. |
| `event_cancel` | Cancela el evento actual o anula su cancelación. | `denied` en un manejador `Observe`, si el evento no se puede cancelar o al intentar retirar el veto de un `"player_break_check"` o `"block_break_check"`, `wrong_phase` fuera de un manejador de eventos. |
| `event_levels` | Indica en cuáles de seis niveles oye el plugin un evento integrado al que está suscrito, en cualquier momento. | `bad_argument` para un nivel que no existe o un evento propio de un plugin. `not_found` para un evento al que el plugin no está suscrito. |
| `event_cancelled` | Si el evento actual está cancelado hasta el momento. | `wrong_phase` fuera de un manejador de eventos. |
| `event_flags` | Lo que el manejador puede hacer con el evento actual, como bits `EVENT_FLAG_`: si puede cancelarlo o cambiar un campo, y si está cancelado hasta el momento. | `wrong_phase` fuera de un manejador de eventos. |
| `event_set_field` | Cambia uno de los campos modificables del evento actual, como NBT. Con bytes vacíos se omite un campo opcional. | `not_found` para un campo que el evento no tiene, `denied` para uno que no es modificable o que ya no se puede cambiar, o en un manejador `Observe`, `bad_argument` para un valor de tipo incorrecto o fuera de rango, o para un objeto que no es válido o no se puede guardar, como uno desconocido, `missing_capability` para el comando de un `"command_preprocess"` de la consola o de un `"player_sign_command"` sin `console`. Fijar o borrar `velocity` en `portal_exit` sin `world_write` devuelve `missing_capability`. |
| `event_define` | Define un evento propio del plugin, al cargar, a partir de una struct `@event`, y devuelve su ID. | `bad_argument` para un nombre o un esquema incorrecto, `conflict` para un nombre definido dos veces en una carga, `budget_exceeded` pasados 256 eventos. |
| `event_lookup` | Busca un evento de otro plugin por el ID del plugin y el nombre del evento, al cargar. `@on` la llama. | `not_found` si el plugin no está cargado o no tiene ese evento. |
| `event_fire` | Dispara uno de los eventos del plugin, ejecuta sus suscriptores en este ámbito y devuelve si terminó cancelado y sus campos. | `denied` para un evento de otro plugin y en `on_unload`, la llamada de un proveedor de permisos o una llamada `mob_ai`, `not_found` para uno desconocido, `bad_argument` para una carga útil sin exactamente los campos del evento, con un valor de tipo incorrecto, con el nombre de un campo repetido o escrito de una forma más larga de lo necesario o con un byte cero sin codificar en una cadena, o para una que pase de 1 MiB, haya suscriptores o no, `wrong_phase` al cargar. |

## Eventos que necesitan otra capacidad {#events-that-need-another-capability}

Todo manejador necesita `events`. Estos necesitan una más, y suscribirse sin ella devuelve `missing_capability`:

| Evento | También necesita |
| --- | --- |
| `"block_break_check"`, `"block_break_committed"`, `"item_pickup_committed"`, `"world_restore_result"` | `action_audit`, incluso para observar |
| `"player_break_check"`, salvo en `Observe` | `protect_mining` |
| `"player_mined"`, `"player_break_result"` | `mine_as_player` |
| `"service_change"` | `messaging` |
| `"virtual_menu"` | `virtual` |
| `"player_teleport_result"` | `world_write` |
| `"terrain_result"` | `world_write` |
| `"plugin_broadcast"` | `broadcast_filter` |
| `"player_profile_result"` | `net_http` |

Por defecto, el servidor concede las capacidades solicitadas para estos eventos salvo que el operador las deniegue. Con `require-trusted-plugins=true`, `action_audit`, `protect_mining`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `mine_as_player` y `mine_from_origin` necesitan cada una un `grant` en `plugins/capabilities.toml`, incluso para un plugin que está en `trusted-plugins`. Consulta [capacidades](capabilities-and-budgets.md#capabilities).

Importa `calcite.broadcasts.{Broadcast}` y usa `var notice = try Broadcast.read(event)` en un manejador global de `plugin_broadcast`. El servidor comprueba primero el permiso. Solo pueden recibir el mensaje los jugadores de `notice.players`. El campo de solo lectura `notice.plugin` identifica al remitente. El plugin también recibe sus propios anuncios.

`Broadcast.replace` cambia el mensaje y `Broadcast.to_console` controla la copia para la consola. Usa `try notice.exclude(ctx, players)` para añadir jugadores a las exclusiones de los filtros anteriores. Escribir `excluded_recipients` directamente con `event_set_field` sustituye la lista. Un filtro posterior puede anular una cancelación. El servidor registra qué plugin hizo cada cambio sin incluir el texto ni los destinatarios en esa entrada.

Si un filtro falla o agota su tiempo, el envío continúa sin sus cambios. Si el mensaje y la lista de destinatarios superan el límite del evento, el servidor avisa y envía el original a la consola y a los jugadores con permiso. Durante el evento, `server_broadcast` devuelve `denied` incluso a través de un servicio. Una tarea programada o un comando de consola en cola puede enviar otro anuncio más tarde. El chat firmado, los mensajes directos, `/say`, `/tellraw` y los avisos de entrada, salida, muerte y avances no pasan por este evento.

## Eventos {#events}

Cada campo es una etiqueta NBT: un handle como `player` es un long, y una posición, un int array de 3 elementos. Un campo marcado con `*` se puede cambiar. Uno marcado con `?` puede faltar, así que léelo con un valor alternativo. Todos los campos están en la [referencia de eventos](../../../../../docs/plugins/api/events.md) (en inglés).

### Conexiones {#connections}

Se ejecutan en el ámbito net, con un `NetCtx`, salvo `"resource_pack_status"` en el juego.

| Evento | Cancelable | Campos |
| --- | --- | --- |
| `"status_ping"` | sí | `connection`, `protocol`*, `motd`*, `online`*, `max_players`*, `version_name`*, `sample`*, `hide_players`*, `icon`*?, `contact`* |
| `"pre_auth"` | sí | `connection`, `name`, `address`, `reason`* |
| `"configuration_start"` | no | `connection`, `player` |
| `"login_profile"` | sí | `connection`, `player`, `address`, `transferred`, `name`*, `uuid`*, `properties`*, `reason`*, `hold`*, `left` |
| `"player_login"` | sí | `connection`, `player`, `address`, `transferred`, `reason`* |
| `"player_entering"` | sí | `connection`, `player`, `address`, `transferred`, `reason`*, `waived`? |
| `"resource_pack_status"` | no | `connection`?, `player`?, `pack`, `action` |
| `"code_of_conduct"` | no | `connection`, `player`, `text`*? |
| `"connection_configured"` | no | `connection`, `player`, `hold`* |
| `"configuration_click"` | no | `connection`, `player`, `id`, `payload`? |
| `"cookie_answer"` | no | `connection`, `player`, `key`, `value`? |

En `"status_ping"`, `protocol` empieza siendo la versión que el cliente dijo que usa. Cambiarlo cambia el número de la respuesta, que decide si el cliente muestra el servidor como compatible. Solo puede cancelarlo un plugin con `api_version` 1.193 o posterior, o uno hecho a partir de uno de Java. Los demás reciben `denied`.

`"resource_pack_status"` informa de lo que un cliente dice que hizo con un paquete de recursos: `pack` es el UUID del paquete y `action` el estado. Mientras el jugador está en configuración, tiene `connection` y se ejecuta en el ámbito net. En el juego tiene `player` y se ejecuta en la región del jugador. Un manejador con `NetCtx` recibe solo el primer caso, y uno con `RegionCtx`, solo el segundo. Uno con `u64` recibe ambos y mira qué campo está presente. No cambia lo que hace el servidor con un paquete obligatorio.

`"connection_configured"` se dispara cuando el servidor ya no tiene nada que preguntar a un cliente en configuración y solo falta preparar el lugar del jugador en el mundo. Un manejador que activa `hold` retiene ahí al cliente, por ejemplo para mostrarle un diálogo con `connection_act` y esperar su `"configuration_click"`, hasta que el plugin llama a `connection_go_on`. Un plugin solo puede soltar lo que retiene él mismo, y el cliente sigue cuando ningún plugin lo retiene. Un plugin que se desactiva o se recarga suelta todo lo que retenía. Un cliente retenido tiene que seguir respondiendo a los keep-alives, no está en línea y no cuenta para `max-players`, que se comprueba al iniciar sesión y otra vez cuando entra el jugador. A los 5 minutos, el registro dice una vez a quién se retiene y qué plugins lo hacen. Un reinicio en caliente pide a un cliente retenido que vuelva a entrar, como a cualquier cliente en configuración, y mientras haya uno se rechaza una recarga que cambie registros sincronizados. Si un manejador no se ejecutó porque se agotó el presupuesto para clientes, se pregunta a todos otra vez un tick después.

`"player_login"` se dispara cuando el servidor ya comprobó el baneo del jugador, la lista blanca y si queda sitio. Si el servidor rechaza el inicio de sesión, el evento empieza cancelado con el motivo del servidor, y quitar la cancelación deja pasar al jugador la comprobación que lo rechazó, aunque las demás comprobaciones del servidor siguen valiendo. Cancelar un inicio de sesión que el servidor aceptó lo rechaza con `reason`. El jugador aún no está conectado, pero un manejador puede preguntar por él con `player_op_level` y `permission_check_default`. El servidor se detiene durante este evento, así que un plugin que puede retenerlo puede consultar aquí una base de datos o la web y esperar la respuesta con [`async_wait`](async-io.md#the-calls).

`"player_entering"` es la última oportunidad de rechazar a un jugador. Se dispara cuando termina su configuración, justo antes de que entre, y funciona como `"player_login"`: empieza cancelado si el servidor lo rechaza ahora, por un baneo o una plaza ocupada desde que inició sesión. Si un plugin le dejó pasar una de las comprobaciones del servidor en `"player_login"`, esa comprobación no lo rechaza otra vez, y `waived` tiene el motivo que habría dado. El evento llega después de los paquetes de recursos y las demás tareas de configuración, así que un plugin que espera a una de ellas puede decidir aquí.

`"login_profile"` se dispara antes, cuando ya se sabe quién es un cliente y no se ha comprobado nada más. Un controlador puede cambiar `name`, `uuid` y `properties`, y todo lo posterior se guía por lo que dejó el último: `"player_login"`, las expulsiones permanentes, la lista blanca, la lista de operadores, quién está ya en línea y el archivo del jugador. Cualquier plugin puede cambiar `properties`, donde está la skin. Cambiar `name` o `uuid` requiere `auth`, y el registro dice qué plugin dejó entrar a quién y como quién. Se rechaza a un cliente si queda con un nombre o UUID que ningún jugador puede tener, o si un controlador falla. Si el servidor tiene un proveedor de autenticación, este responde primero. Un cliente avalado por un proveedor de identidad local conserva su nombre y su UUID. Un jugador con un UUID distinto al de su cliente no tiene chat firmado, porque la clave del cliente es para el suyo. Un manejador que tiene que esperar algo, como una base de datos, activa `hold`. Entonces solo espera este inicio de sesión, hasta que el plugin llama a `connection_go_on`, y el mismo manejador recibe el evento otra vez con lo que dejó. Los siguientes van detrás. Un inicio de sesión dura como mucho 30 segundos, y después se rechaza al cliente, igual que si el plugin que lo retiene se desactiva o se recarga. Si el cliente se va mientras se retiene su inicio de sesión, los controladores reciben igualmente el evento hasta el final, con `left` activado, y lo que dejan no tiene ningún efecto. Eso acaba como mucho un minuto después de empezar el inicio de sesión.

Un tick dispara como mucho 16 eventos `"player_login"`. Un inicio de sesión que pasa de ahí, o uno cuyo manejador no se ejecutó, espera a un tick posterior como en `"pre_auth"` más abajo, con un solo inicio de sesión esperando por dirección a la vez.

Un tick dispara como mucho 16 eventos `"status_ping"` y 16 `"pre_auth"`, así que un cliente que abre una conexión tras otra no puede hacer que se llame a los manejadores por cada una. Los ticks que el servidor ejecuta antes de tiempo, como cuando se pone al día, solo empiezan una cuenta nueva si ha pasado al menos medio tick desde la anterior, así que en el tiempo de un tick se disparan como mucho el doble. Un ping que pasa de ahí recibe el estado propio del servidor, como sin plugins. Un inicio de sesión que pasa de ahí espera a un tick posterior, en el orden en que llegaron las conexiones, y se consulta entonces. Uno cuyo manejador no se ejecutó, como cuando se agotó el presupuesto para clientes del plugin o la parte de su dirección, también espera, y se vuelve a consultar a todos los manejadores, así que un manejador de `"pre_auth"` puede ver el mismo inicio de sesión más de una vez. Solo espera un inicio de sesión por dirección a la vez: una dirección IPv4, o los primeros 48 bits de una dirección IPv6, y detrás de Velocity la dirección que reenvía el proxy. Otro inicio de sesión desde esa dirección mientras uno espera se rechaza por intentarlo demasiado pronto, sin consultar a los manejadores. Un cliente con muchas direcciones aún puede retrasar los inicios de sesión así: cada uno espera un tick por cada 16 que tiene delante, y un inicio de sesión caduca a los 30 segundos. Ningún inicio de sesión sigue antes de que se haya ejecutado el manejador de cada plugin habilitado. El manejador de un plugin deshabilitado ya no se ejecuta, así que cuando los fallos deshabilitan un plugin, por ejemplo un manejador de `"status_ping"` que se pasa de su presupuesto en cada llamada, su manejador de `"pre_auth"` deja de comprobar los inicios de sesión. Los pings solos, por muchos que sean, no deshabilitan un plugin cuyo manejador es rápido: consulta [Avalanchas](#floods).

### Jugadores {#players}

| Evento | Cancelable | Campos |
| --- | --- | --- |
| `"player_join_place"` | no | `connection`, `player`, `world`*, `at`*, `yaw`*, `pitch`*, `first` |
| `"player_arriving"` | no | `player` |
| `"player_join"` | no | `player`, `message`*?, `to_player`*? |
| `"hot_restart_adopt"` | no | `player`, `how`, `connection`, `address`, `transferred` |
| `"player_quit"` | no | `player`, `message`*?, `cause`, `kicked`? |
| `"player_kick"` | sí | `player`, `reason`*, `by_plugin`, `leave_message`*?, `cause`? |
| `"player_transfer"` | sí | `player`, `host`*, `port`* |
| `"player_change_server"` | sí | `player`, `server`* |
| `"player_move"` | sí | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch` |
| `"player_move_block"` | sí | `player`, `from`, `to`, `cause` |
| `"tab_complete"` | no | `player`, `command`, `suggestions`*, `from`*, `length`*, `tooltips`* |
| `"player_teleport"` | sí | `player`, `from`, `to`*, `to_world`*, `cause`, `relatives`, `gateway`?, `yaw`*?, `pitch`*? |
| `"player_change_world"` | no | `player`, `from`, `to` |
| `"player_respawn"` | no | `player`, `world`*, `at`*, `reason`, `yaw`*, `pitch`*, `kind`, `missing`, `ends`, `asked` |
| `"player_death"` | sí | `player`, `pos`, `drops`*, `xp`*, `source`?, `attacker`?, `direct`?, `killer`?, `weapon`?, `message`*?, `screen_message`*?, `show_messages`*?, `keep_inventory`*?, `keep_level`*?, `keep_items`*?, `respawn_xp`*?, `respawn_level`*?, `respawn_total_xp`*?, `revive`*?, `sound`*?, `sound_category`*?, `sound_volume`*?, `sound_pitch`*?, `by`?, `dealt_by`?, `gone`? |
| `"player_chat"` | sí | `player`, `message`, `filter_mask`*?, `excluded_recipients`*?, `shown`*?, `by_plugin`? |
| `"command_preprocess"` | sí | `player`?, `command`*, `rcon`? |
| `"block_command"` | sí | `world`, `pos`?, `minecart`?, `name`, `command`* |
| `"unknown_command"` | no | `player`?, `command`, `message`*?, `rcon`?, `world`?, `pos`?, `minecart`?, `name`? |
| `"commands_sent"` | no | `player`, `commands`*, `trees`* |
| `"player_interact_block"` | sí | `player`, `pos`, `face`, `hand`, `at`, `item`?, `use_block`*, `use_item`* |
| `"player_interact_entity"` | sí | `player`, `entity`, `hand`, `drop_leads`*, `at` |
| `"player_sign_command"` | sí | `player`, `world`, `pos`, `front`, `command`* |
| `"player_sign_change"` | sí | `player`, `world`, `pos`, `front`, `lines`* |
| `"player_book_edit"` | sí | `player`, `slot`, `pages`*, `title`*? |
| `"player_custom_click"` | no | `player`, `action`, `payload`? |
| `"player_game_mode_change"` | sí | `player`, `old`, `new`, `cause` |
| `"player_bed_enter"` | sí | `player`, `world`, `pos` |
| `"player_bed_leave"` | no | `player`, `world`, `pos` |
| `"player_attack_block"` | sí | `player`, `world`, `pos`, `face`, `state`, `item`? |
| `"player_attack_entity"` | sí | `player`, `entity`, `aimed`? |
| `"player_block_contact"` | sí | `player`, `world`, `pos`, `state` |
| `"player_spin_contact"` | sí | `player`, `entity` |
| `"player_boxes_changed"` | no | `player`, `world`, `change` |
| `"player_experience_gain"` | sí | `player`, `amount`*, `reason`, `entity`? |
| `"player_level_change"` | no | `player`, `old_level`, `new_level` |
| `"player_advancement_criterion"` | sí | `player`, `advancement`, `criterion` |
| `"player_advancement_awarded"` | no | `player`, `advancement`, `criterion` |
| `"player_use_item"` | sí | `player`, `hand`, `item`, `sneaking`, `handled`*, `cooldown_ticks`*, `after_use`*?, `block`?, `face`?, `at`? |
| `"bucket_use"` | sí | `player`, `world`, `pos`, `clicked`, `face`, `hand`, `fills`, `item`, `result`*, `entity`? |
| `"player_swing"` | sí | `player`, `hand`, `item`?, `sneaking`, `block`?, `face`?, `entity`? |
| `"player_hit_block"` | sí | `player`, `pos`, `face`, `item`?, `instant`*, `stays`? |
| `"player_dig_abort"` | no | `player`, `pos`, `item`? |
| `"player_release_item"` | no | `player`, `hand`, `item`, `ticks` |
| `"item_cooldown"` | sí | `player`, `group`, `item`?, `ticks`* |
| `"map_fill"` | no | `player`, `item`, `map`* |
| `"item_pick"` | sí | `player`, `pos`?, `entity`?, `item`, `data`, `to`*, `from`* |
| `"equipment_swap"` | sí | `player`, `item`, `slot`, `worn`? |
| `"player_step"` | sí | `player`, `pos` |
| `"lectern_take"` | sí | `player`, `pos`, `item` |
| `"lectern_page"` | sí | `player`, `pos`, `item`, `from`, `to`*, `jump` |
| `"lectern_insert"` | sí | `player`, `pos`, `item`* |
| `"book_edit"` | sí | `player`, `slot`, `before`, `after`*, `signing` |
| `"player_game_mode"` | sí | `player`, `from`, `to`, `cause`, `message`*? |
| `"player_jump"` | sí | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch` |
| `"elytra_boost"` | sí | `player`, `item`, `hand`, `uuid`, `entity_id`, `nbt`, `spends`* |
| `"egg_throw"` | no | `player`, `uuid`, `entity_id`, `nbt`, `hatches`*, `count`* |
| `"sign_open"` | sí | `player`, `pos`, `front`, `cause` |
| `"sign_written"` | sí | `player`, `world`, `pos`, `front`, `lines` |
| `"deep_sleep"` | sí | `player` |
| `"flower_pot"` | sí | `player`, `pos`, `item`, `places` |
| `"move_failed"` | no | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch`, `reason`, `allowed`*, `logged`* |
| `"player_velocity"` | sí | `player`, `velocity`*, `before`? |
| `"player_riptide"` | sí | `player`, `item`, `velocity` |
| `"advancement_criterion"` | sí | `player`, `advancement`, `criterion`, `granted` |
| `"advancement_done"` | no | `player`, `advancement`, `message`*? |
| `"block_harvest"` | sí | `player`, `pos`, `hand`, `items`* |
| `"bucket_entity"` | sí | `player`, `entity`, `item`, `result`, `hand` |
| `"recipe_discover"` | sí | `player`, `recipe`, `notify`* |
| `"inventory_slot_change"` | no | `player`, `slot`, `raw_slot`, `old`?, `item`?, `triggers`* |
| `"player_hide"` | no | `player`, `uuid`, `hidden` |
| `"player_bed"` | sí | `player`, `world`, `pos`, `what`, `result`, `allows`*, `explodes`*?, `message`*?, `may_sleep`?, `sets_spawn`? |
| `"player_fish"` | sí | `player`, `hook`, `state`, `caught`?, `xp`*, `hand` |
| `"player_food"` | sí | `player`, `food`*, `item`?, `why`, `whole` |
| `"player_exhaustion"` | sí | `player`, `why`, `amount`* |
| `"player_lunge"` | sí | `player`, `power`* |
| `"player_statistic"` | sí | `player`, `kind`, `value`, `was`, `now` |
| `"merchant_trade"` | sí | `player`, `merchant`?, `offer`*, `gives_xp`*, `counts`* |
| `"player_spawn_set"` | sí | `player`, `why`, `world`*, `to`*, `yaw`*, `pitch`*, `forced`*, `tells`*, `message`* |
| `"player_input"` | no | `player`, `input` |
| `"player_use_unknown"` | no | `player`, `entity_id`, `attack`, `hand`?, `at`? |
| `"player_toggle"` | sí | `player`, `what`, `on` |
| `"client_payload"` | no | `player`, `channel`, `payload` |
| `"client_channels"` | no | `player`, `channels`, `added` |
| `"client_options"` | no | `player`, `options`, `before` |
| `"player_op_change"` | no | `player`, `old_level`, `new_level` |
| `"player_loaded"` | no | `player`, `timeout` |
| `"custom_click"` | no | `player`, `id`, `payload`? |
| `"player_client_tick_end"` | no | `player` |
| `"player_slot_change"` | sí | `player`, `old_slot`, `new_slot` |
| `"virtual_interact"` | no | `player`, `object`, `action`, `hand`?, `hit`?, `secondary`? |
| `"player_respawned"` | no | `player` |

Un jugador que un reinicio en caliente trajo consigo recibe `"hot_restart_adopt"` en lugar de `"player_join"`, nunca los dos. `how` dice si se quedó jugando, si pasó otra vez por la configuración o si se fue con una transferencia y volvió. A nadie se le avisa de que entró, así que no hay mensaje.

Cada manejador de `"player_join"`, `"player_kick"`, `"player_quit"`, `"player_transfer"`, `"player_change_server"` y `"hot_restart_adopt"` recibe un presupuesto de tick completo. El tiempo se carga solo a ese jugador y el manejador no se omite si se agota la parte del jugador. Si un manejador supera su propio límite, aún puede provocar un fallo del plugin.

En `"player_quit"` aún puedes cambiar al jugador que se va con `entity_act` y a través de su inventario, y se guarda con él. Si muere ahí, estará muerto cuando vuelva, y lo que llevaba cae. Los teletransportes, `entity_damage`, `entity_add_effect` y las demás funciones `entity_` que esperan al final de la llamada ya no le llegan.

`"player_kick"` se dispara una vez por cada jugador conectado al que apunta `/kick`, antes de desconectarlo, y para el `player_kick` de un plugin al terminar su llamada, con `by_plugin` activado. Cancelarlo mantiene al jugador conectado y lo excluye del resultado del comando. El `reason` modificado aparece tanto en la pantalla de desconexión como en la respuesta del comando. Los bloqueos, los errores de protocolo, las desconexiones de la API de administración y las pérdidas de conexión no disparan este evento.

Desde 1.99, el campo de solo lectura `cause` contiene un `QuitCause`. Léelo con `let cause: u32? = e.get("cause")`. Si el otro extremo cierra la conexión o se desconoce la causa, el valor es `disconnected`. Una expulsión o un bloqueo da `kicked`, un plazo vencido `timed_out`, un fallo de paquete `fault` y otra decisión del servidor `server`. Solo se indica `transferred` cuando la pasarela libera al jugador. Solicitar un traslado, cancelar una expulsión o iniciar una reconfiguración no provoca por sí solo una salida. Cambiar u omitir `message` deja intacto `cause`.

Un jugador inactivo durante demasiado tiempo da `idle`, y uno cuya cuenta volvió a iniciar sesión da `replaced`. El `connection_disconnect` de un plugin cuenta como expulsión. Después de `/transfer` o `player_transfer` es el cliente quien cierra la conexión, así que el valor es `disconnected`. En un servidor anterior, `e.get` da `none`. Puede haber más causas en versiones posteriores: trata como `server` las que no conozcas.

`"player_transfer"` se dispara antes de que `/transfer` o una llamada `player_transfer` de un plugin envíe a un jugador a otro servidor. Cancelarlo deja al jugador aquí, y `/transfer` no lo cuenta. Un manejador puede cambiar `host` y `port`; un host vacío, o un puerto fuera de 1 a 65535, mantiene el anterior. Las transferencias propias de un reinicio en caliente no lo disparan.

`"player_change_server"` se dispara antes de que una llamada `player_change_server` de un plugin envíe a un jugador a otro servidor de la [red](../guide/network.md). Cancelarlo deja al jugador aquí. Un manejador puede cambiar `server`; un ID que no sea otro servidor de la red mantiene el anterior. No se dispara cuando la red devuelve a un jugador a su servidor de entrada, por ejemplo tras una expulsión. Sus manejadores no pueden llamar a `player_change_server`, `player_transfer` ni `player_kick`.

En el ámbito `net`, `player_kick` pone la solicitud en cola. El evento se dispara cuando termina el callback y la conexión vuelve a su lugar. El manejador de expulsión puede cancelarla y llamar a `player_transfer` para enviar al jugador a otro servidor. Ambos manejadores rechazan `player_kick`. Solo el de transferencia rechaza `player_transfer`.

`"player_move"` se dispara por cada paquete de movimiento que cambia dónde está el jugador o hacia dónde mira, una vez que el servidor aceptó el movimiento, y antes de `"player_move_block"`, que no se dispara si se cancela. `to_yaw` y `to_pitch` son como los guarda el servidor, la guiñada de -180 a 180 y el cabeceo de -90 a 90. Los movimientos montado o durmiendo, o mientras el servidor espera la respuesta a un teletransporte, no lo disparan.

Desde la API 1.96, `"player_teleport"` devuelve los indicadores `TeleportRelative` originales en `e.get<u32>("relatives")`. Por ejemplo, `TELEPORT_RELATIVE_X` indica que el cliente suma un desplazamiento a su coordenada X actual. `player_move_by` activa los nueve indicadores. Una perla de ender activa `yaw` y `pitch`. Los portales del Nether, los portales de paso del End y la fruta coral activan además los cuatro indicadores de velocidad. Al entrar en el End se activan los mismos, salvo `yaw`. Al salir del End, con `/tp` hacia una entidad y en los demás teletransportes de plugins no se activa ninguno. Un `/tp` a otro mundo nunca activa los indicadores de posición, y uno con `facing` gira al jugador después de moverlo. Lee y escribe siempre `to` con coordenadas absolutas. Si al terminar los controladores `to_world` difiere del mundo solicitado, el servidor desactiva los tres indicadores de posición en el paquete de salida. Todos los controladores siguen viendo los indicadores originales.

`"tab_complete"` se dispara cuando un jugador pide las sugerencias de un comando. Un manejador puede añadir, quitar o reordenar `suggestions`. Una que ya estaba conserva su descripción emergente; una nueva no tiene. Después el servidor envía las primeras 1000, cada una reemplazando la misma parte del comando. Un manejador que asigna `tooltips` las decide todas, y `from` y `length` cambian qué parte del comando reemplazan las sugerencias.

`"player_chat"` se ejecuta con el presupuesto del cliente, después del filtro de texto del servidor y antes de difundir el chat normal del jugador. Si se cancela, nadie recibe el mensaje. Una máscara del plugin se aplica a todos los destinatarios salvo el remitente, sin importar su configuración de filtrado. Si el plugin no establece una máscara válida, la de vanilla sigue respetando esa configuración. El texto firmado nunca cambia. `shown` añade junto a él otras palabras, distintas para cada jugador si quieres, que el cliente muestra en su lugar (D3009).

El campo opcional `filter_mask` es un compuesto con un `type` que puede ser `pass_through`, `fully_filtered` o `partially_filtered`. En una máscara parcial, `mask` es un arreglo de enteros largos cuyos bits marcan unidades de código UTF-16, empezando por el bit menos significativo. El servidor ignora las máscaras no válidas.

Para ocultar un mensaje a algunos jugadores, pon en `excluded_recipients` una lista de handles de jugadores, como todos los que ignoran al remitente. El remitente también puede estar en ella. Un manejador que fija la lista reemplaza la anterior, así que léela antes y añade a ella. Los handles caducados, repetidos o que no son de un jugador no hacen nada.

`"command_preprocess"` se ejecuta antes del comando de un jugador, en su región. También se ejecuta en la instancia global para los comandos de consola, donde falta `player`. Su manejador recibe `u64` y ambos casos. Crea el contexto para sus llamadas a partir de ese token: `RegionCtx { token: token }` cuando `player` está presente y `GlobalCtx { token: token }` cuando falta. Cancelarlo omite el comando. Cambiar `command` para la consola requiere la capacidad `console`. Escríbelo sin la `/` que teclea un jugador. Un `command` cambiado para que empiece con `/` solo se ejecuta si el comando de un plugin tiene ese nombre, como `//set`. Si no, se omite.

`"player_sign_command"` se ejecuta en la región del jugador antes de cada acción `run_command` de la cara del cartel en la que hizo clic. `front` es verdadero para el anverso. El cartel debe permitir funciones de operador. El comando se ejecuta desde el centro del cartel con el nivel de permisos de maestro de juego. Solo un plugin con `console` puede cambiar `command`. La barra inicial sigue las mismas reglas que en `"command_preprocess"`. Al cancelar se omiten esa línea y las demás acciones del clic. Ocurre lo mismo si un manejador falla, agota su presupuesto o deja un comando que el servidor rechaza. Un manejador posterior no puede revertir la cancelación, e intentarlo devuelve `denied`. Se conservan los efectos de las líneas anteriores y el tinte o la cera ya aplicados. Escribir en el inventario del jugador durante la llamada devuelve `conflict`.

`"block_command"` se ejecuta en la instancia global antes de que un bloque de comandos, o una vagoneta con uno, ejecute su comando. `pos` o `minecart` dice cuál es. Llega una vez por toda la línea, no otra vez por lo que ejecuta `execute`. Cancelar impide que el comando se ejecute, y el bloque queda con 0 éxitos. Cambiar `command` requiere `console`, como con los de la propia consola. Se dispara cada vez que se ejecuta un bloque, que puede ser en cada tick, así que el manejador debe ser breve.

`"player_bed_enter"` se dispara cuando ya nada más impide dormir al jugador. Cancélalo para que siga despierto. El juego no le dice por qué, así que envíale un mensaje. `"player_game_mode_change"` se dispara antes de que cambie un modo de juego, y `cause` indica qué lo cambia. Un controlador que quiera otro modo cancela el evento y pone ese. No se pregunta a nadie por un modo que un controlador de este evento pone con `player_set_game_mode`.

`"player_sign_change"` y `"player_book_edit"` se disparan antes de guardar lo que escribió un jugador. Cambia `lines`, `pages` o `title` para guardar otra cosa. El texto que pongas no pasa por el filtro de texto del servidor. Estos dos y `"player_bed_enter"` usan el presupuesto del cliente, y si por eso se omite tu controlador, no ocurre nada. Lo mismo vale para `"player_game_mode_change"` cuando `cause` es `client`.

`"player_custom_click"` permite que un texto o un botón de un diálogo llame a tu plugin. Dale un evento de clic `custom` con un ID en el espacio de nombres de tu plugin. Un cliente puede enviar cualquier ID y contenido cuando quiera, así que comprueba qué puede hacer el jugador antes de actuar.

Las interacciones con bloques, objetos y entidades usan el presupuesto del cliente. Al cancelar una interacción con un bloque o una entidad, se omite la acción habitual. En un manejador de `"player_interact_entity"`, `entity_snapshot` lee la entidad en la que se hizo clic.

Desde la API 1.110, `drop_leads` empieza en `true` en cada `"player_interact_entity"`. Usa `try ctx.event_set_field("drop_leads", to_bytes(Tag.Byte(0)))` para soltar las riendas sin que caigan como objetos. Cortar varias riendas del mismo nudo en una valla sigue desgastando las tijeras una sola vez. Con `true` se aplican las reglas habituales. Si sueltas tu propia rienda en modo creativo, sigue sin caer nada. Los dispensadores y las riendas que se rompen por la distancia no se ven afectados. Golpear el nudo es un ataque y no este evento, así que sus riendas sí caen. También las de quien usa un cohete mientras planea.

`"player_attack_block"` es un clic izquierdo en un bloque, antes de que le pase nada: antes de que suene un bloque musical, se ilumine una mena de redstone o aparezca la primera grieta. Llega una vez cada vez que un jugador empieza con un bloque, no en cada tick que pica, y en creativo por cada bloque que rompe. Úsalo para una herramienta que marca o inspecciona bloques, o para que un bloque musical no suene. Para que un bloque no se rompa, cancela `"player_break_check"` o usa una [caja](worlds-and-blocks.md#protect-log-and-edit-a-world), porque un cliente modificado puede terminar una excavación que nunca empezó. En creativo también llega con una espada en la mano, que ahí no rompe nada. Cancelarlo termina la excavación. El jugador vuelve a recibir el bloque y lo que contiene, y nadie más ve una grieta. Su propio cliente dibuja grietas mientras mantiene pulsado el botón, cosa que un servidor no puede impedir, y cuando cree que el bloque está roto empieza de nuevo, así que el evento vuelve a llegar. Un espectador, o un jugador en modo aventura cuya herramienta no puede romper el bloque, no envía más que un `"player_swing"`.

Si mueves al jugador fuera del alcance del bloque en el mismo mundo, se detiene el golpe. El cambio a otro mundo se aplica después del clic. Si quieres evitar el golpe, cancela también el evento.

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, str_field}
import std.nbt.{Tag}

@plugin(id: "wand", name: "Wand", version: "0.1.0", api: "1.41")
pub struct Wand {
    corner: Corner
}

// A golden axe marks blocks and breaks none.
@on("player_attack_block")
pub fn corner(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let at = e.get<BlockPos>("pos") else return
    let Tag.Compound(item) = e.fields.find("item") else return
    let ok(id) = str_field(item, ["id"]) else return
    if id != some(String("minecraft:golden_axe")) { return }
    try Event.cancel(ctx, true)
    try ctx.player_send(player, try Text.plain("Corner at {at.x} {at.y} {at.z}").component(ctx), true)
}
```

El cliente puede enviar `"player_use_item"` con cualquiera de las manos, incluso después de una interacción sin efecto con un bloque o una entidad. No significa que se apuntara al aire. Comprueba `hand`, `item` y `sneaking`. Para una acción propia, marca `handled` como true. Ajusta `cooldown_ticks` (0 a 72000), con o sin `handled`, para iniciar una recarga en el grupo normal de la pila. Empieza con el uso y reemplaza la recarga propia del objeto. La cancelación tiene prioridad y no inicia la recarga. Con la mano vacía, en modo espectador o con una pila que ya está en recarga no hay evento. Las [habilidades de objetos](inventories.md#item-abilities) del SDK hacen estas comprobaciones.

Desde la versión 1.57, un manejador con `world_write` puede usar `after_use` para gastar una carga al encargarse del uso. Conserva el ID del objeto y `use_cooldown` y no aumentes la cantidad. Un compuesto vacío deja la mano vacía. Una secuencia de bytes vacía retira la propuesta. `handled` debe valer true cuando termine ese mismo manejador. `Observe` ve la propuesta antes de que el servidor compruebe la mano. Si se cancela el uso o cambia el contenido de la mano, se descartan la modificación y el enfriamiento. Si el manejador teletransporta al jugador, se gasta la carga igualmente.
Con `handled` a secas, el objeto sigue en la mano del jugador. Para gastarlo y dar una recompensa a la vez, consulta [Transacciones de objetos](inventories.md#spending-items-and-giving-rewards).

`"player_client_tick_end"` se dispara en la región del jugador cuando el servidor procesa un paquete `client_tick_end`, antes de restablecer los indicadores de movimiento del jugador. En un tick del servidor, el cliente puede enviar varios de estos paquetes o ninguno. Si se agota el presupuesto del cliente, el manejador puede perderse una notificación. Para detectar el final de la fase del mundo del servidor, usa `"tick_end"`.

`"player_swing"` observa la petición de un cliente de mover el brazo antes de que la procese el servidor. Informa de la mano principal, su objeto si lo hay y el estado de agacharse del servidor. Desde la API 1.113 puedes cancelarlo, y los demás jugadores no ven el movimiento. La fuerza del ataque se reinicia igualmente. Si un presupuesto omite tu manejador, el movimiento se ve. La estocada de una lanza y el movimiento al usar un objeto o un bloque no disparan este evento. `"player_slot_change"` puede rechazar el cambio a otra ranura de la barra rápida: el servidor reenvía la anterior sin interrumpir el uso del objeto. Las ranuras van de 0 a 8.

`"virtual_interact"` avisa al plugin que generó una [entidad que solo existe en paquetes](virtual-objects.md) de que un jugador la atacó o la usó. `object` es el handle del objeto virtual. `hand`, `hit` (relativo a la entidad) y `secondary` (agachado) faltan en un ataque, y los tres son lo que afirma el cliente, así que comprueba todo lo que importe.

`"player_respawn"` se dispara antes de que el servidor envíe el paquete de reaparición, incluso después de los créditos del End. Un manejador puede cambiar `world` y `at` para esa reaparición sin cambiar el punto guardado. `"player_change_world"` se dispara después de que el jugador entra en otro mundo, también al reaparecer.

`"player_bed"` se dispara cuando un jugador se levanta de una cama y antes de que se acueste en una, también en una cama que no sirve. En ese caso `result` dice por qué. Pon `allows` en true para dejar que se acueste de todos modos, o en false para que siga en pie. Una cama explota en el Nether salvo que un manejador ponga `explodes` en false. `message` es lo que se le dice. Cancelar lo deja en pie, sin mensaje y sin explosión.

`"player_death"` se dispara cuando un jugador está a punto de morir, antes de que se avise a nadie y antes de que caiga nada, en la región donde está. `source` es el tipo de daño. `attacker` es el jugador conectado que causó el daño mortal, y `killer`, aquel a quien el servidor atribuye la muerte, que puede ser otro: un jugador empujado a la lava tiene `killer` y no `attacker`. `weapon` es una instantánea del arma del `killer` en ese momento. `direct` dice si quien causó el daño también lo infligió, así que es falso para una flecha. Los cinco pueden faltar.

Cancelarlo mantiene vivo al jugador con `revive` de salud, o con toda si falta, y no ocurre nada más de la muerte. Si no, `message` es lo que se dice a todos y lo que muestra la pantalla de muerte, salvo que se defina `screen_message`. `keep_inventory` y `keep_level` empiezan como los tenga la regla `keepInventory`, y no cambian `drops` ni `xp`. Así que, para que un jugador lo conserve todo, activa ambos, vacía `drops` y pon `xp` a 0. Para que conserve algunos objetos, pásalos de `drops` a `keep_items`. Los demás oyen `sound`, y nada si cancelas el evento o quitas el campo. Lo que tenía en el cursor o en una cuadrícula de fabricación no está en `drops`: cae cuando reaparece o se va, y `"item_spill"` pregunta por cada pila, igual que por una pila que hayas añadido a `drops`. Cuando se ejecuta un manejador, el inventario del jugador ya no tiene lo que cae, y lo que pongas en él desaparece cuando reaparece. Un plugin hecho a partir de uno de Java aún lo encuentra todo ahí. Solo puede cancelarlo un plugin con `api_version` 1.193 o posterior, o uno hecho a partir de uno de Java. Los demás reciben `denied`.

Se dispara después de que desaparezcan los objetos con maldición de desaparición y antes de que caiga nada. `drops` son las pilas del inventario y del equipo que van a caer, en orden de ranura, y `xp` es la experiencia que va a soltar; con `keepInventory` activado (o para un espectador), `drops` está vacío y `xp` es 0. Si reemplazas `drops`, cambia lo que cae al suelo: con una lista vacía no cae nada, algo que un plugin de tumbas puede usar después de guardar los objetos. Los objetos de otras tablas de botín no están en `drops`. La muerte no se puede cancelar. El servidor puede enviar su propio mensaje de muerte antes o después de este evento, así que no cuentes con el orden.

### Bloques, objetos e inventarios {#blocks-items-and-inventories}

| Evento | Cancelable | Campos |
| --- | --- | --- |
| `"player_break_check"` | sí | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `input_flags`? |
| `"block_break"` | sí | `player`, `pos`, `state`, `drops`*, `xp`*, `input_flags`?, `drop_data`*?, `stays`?, `told`?, `drops_later`*?, `data`? |
| `"player_mined"` | no | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `xp`, `instant_xp`*, `input_flags`? |
| `"block_place"` | sí | `player`, `pos`, `state`*, `against`, `hand`, `data`*? |
| `"item_drop"` | sí | `player`, `item`*, `uuid`?, `entity_id`?, `nbt`*?, `spawns`*? |
| `"player_drop_result"` | no | `player`, `request`, `slot`, `removed`, `emitted`, `entity`?, `reason` |
| `"item_pickup"` | sí | `player`, `entity`, `item`*, `remaining`, `show_pickup`* |
| `"arrow_pickup"` | sí | `player`, `entity`, `item`* |
| `"orb_pickup"` | sí | `player`, `entity` |
| `"block_break_check"` | sí | `player`, `record` |
| `"block_break_committed"` | no | `player`, `record` |
| `"item_pickup_committed"` | no | `player`, `record` |
| `"world_restore_result"` | no | `request`, `world`, `record` |
| `"item_consumed"` | sí | `player`, `item`*, `hand`?, `replacement`*? |
| `"inventory_click"` | sí | `player`, `inventory`, `slot`, `button`, `action`, `carried`?, `reserved_view`?, `reserved_by`?, `loot_prepare`?, `loot_approve`*?, `menu`?, `accepts`?, `gives`?, `most`?, `clicked`?, `info`? |
| `"player_teleport_result"` | no | `request`, `reason`, `world`?, `position`?, `yaw`?, `pitch`? |
| `"player_profile_result"` | no | `request`, `cached`, `status`, `profile`? |
| `"recipe_book_place"` | sí | `player`, `inventory`, `recipe`, `all` |
| `"virtual_menu"` | no | `uuid`, `view`, `key`, `phase`, `size`, `player`?, `slot`?, `button`?, `action`?, `carried`?, `inventory`? |
| `"container_open"` | sí | `player`, `pos`?, `inventory`, `reserved_by`?, `loot_action`*?, `loot_result`?, `info`?, `title`*? |
| `"container_closing"` | no | `player`, `info`, `reason` |
| `"container_close"` | no | `player`, `inventory`, `info`?, `reason`? |
| `"craft_item"` | sí | `player`, `recipe`, `result`*, `grid`, `width`, `batch`, `action`, `button` |
| `"player_crafted"` | no | `player`, `recipe`, `result`, `grid`, `width`, `batch`, `batches`, `action`, `button` |
| `"player_trade"` | sí | `player`, `entity`, `offer`, `cost`, `second_cost`?, `result`, `batch`, `action`, `button` |
| `"player_station_take"` | sí | `player`, `pos`?, `station`, `recipe`?, `inputs`, `result`, `batch`, `action`, `button` |
| `"item_damage"` | sí | `player`, `item`, `slot`, `amount`*, `asked`, `entity`, `world`, `equipment`, `left`, `max`, `can_break` |
| `"mob_item_damage"` | sí | `entity`, `world`, `equipment`, `item`, `amount`*, `asked`, `left`, `max` |
| `"item_mend"` | sí | `player`, `item`, `slot`, `orb`?, `points`, `amount`*, `world`, `equipment`, `target`*, `worth`, `left`*? |
| `"anvil_prepare"` | sí | `player`, `pos`?, `first`, `second`?, `name`, `result`*?, `cost`*, `materials`*, `limit`*, `uncapped`?, `uncapped_cost`? |
| `"grindstone_prepare"` | sí | `player`, `pos`?, `first`?, `second`?, `result`*?, `xp_min`*, `xp_max`* |
| `"smithing_prepare"` | sí | `player`, `pos`?, `recipe`?, `template`?, `base`, `addition`?, `result`*?, `template_cost`*, `addition_cost`* |
| `"jukebox_playlist_advance"` | sí | `world`, `pos`, `playlist`, `inventory`, `slot`, `next_disc`, `current_disc`? |
| `"sulfur_cube_swallow"` | sí | `player`, `entity`, `hand`, `old`?, `item`* |
| `"sulfur_launch"` | no | `entity`, `world`, `pos`, `source`, `velocity`, `motion` |
| `"enchanting_prepare"` | sí | `player`, `pos`?, `item`, `enchantable`, `shelves`, `lapis`, `seed`, `offers`* |
| `"enchanting_apply"` | sí | `player`, `pos`?, `button`, `item`*, `enchantments`*, `clue`?, `clue_level`?, `required_level`, `levels`*, `lapis`* |
| `"player_item_wear"` | no | `player`, `changes` |
| `"menu_drag"` | sí | `player`, `menu`, `kind`, `slots`, `carried`?, `left`*? |
| `"creative_slot"` | sí | `player`, `slot`, `item`*? |
| `"inventory_close"` | no | `player` |
| `"swap_hands"` | sí | `player`, `main`*?, `off`*? |
| `"item_break"` | no | `player`, `item`, `slot` |
| `"menu_result"` | no | `player`, `info`, `slot`, `result`*?, `recipe`? |
| `"enchant_offers"` | sí | `player`, `info`, `item`, `offers`*, `shelves`, `allowed`*? |
| `"enchant_item"` | sí | `player`, `info`, `item`, `cost`*, `button`, `enchantments`*, `hint`?, `hint_level`? |
| `"trade_select"` | sí | `player`, `info`, `index` |
| `"trade_result"` | no | `player`, `info`, `index`, `result`? |
| `"bundle_select"` | no | `player`, `info`, `slot`, `item`, `from`, `to` |
| `"loom_select"` | sí | `player`, `info`, `pattern`* |
| `"stonecutter_select"` | sí | `player`, `info`, `recipe`* |
| `"recipe_place"` | sí | `player`, `info`, `recipe`*, `all`* |
| `"recipe_book_settings"` | no | `player`, `book`, `open`, `filtering` |
| `"item_spill"` | sí | `player`, `item`*, `uuid`?, `entity_id`?, `nbt`*?, `spawns`*? |

`"sulfur_cube_swallow"` (1.133) Un cubo de azufre ha aceptado un bloque de la mano de un jugador. Al cancelar, ambas pilas quedan en su sitio. Cambiar el objeto propuesto requiere `world_write` y deja intacta la pila del jugador. Si el cubo está vacío, no hay `old`. `item` es un bloque. Si no cambia, se consume uno como de costumbre, salvo en creativo. El sustituto debe estar libre de vínculos, caber en la ranura de equipo, pertenecer a `#minecraft:sulfur_cube_swallowable` y ser de un tipo distinto al de `old`. Si falla una comprobación o un controlador con permiso para cancelar, ambas pilas quedan en su sitio. El inventario del jugador se reserva durante la llamada. Los objetos del suelo y los dispensadores se procesan por separado.

`"sulfur_launch"` (1.133) Un géiser de azufre potente ha impulsado a una entidad hacia arriba. Se informa de cada impulso aplicado, incluidos los de los jugadores. El filtro selecciona la entidad impulsada. `pos` indica el bloque y `source` la salida sobre el agua. `velocity` es la velocidad añadida y `motion` la resultante, ambas en bloques por tick. Un cambio de la distancia de caída por sí solo no genera avisos. La llamada se omite si a los plugins no les queda tiempo en ese tick.

`"jukebox_playlist_advance"` (1.73) Un tocadiscos va a intercambiar un disco con el contenedor de encima. Cancelar deja las dos pilas en su sitio. El cursor permanece en la casilla elegida. Si se iba a repetir el disco anterior, se repite. Un tocadiscos vacío puede volver a intentarlo en el siguiente tick. El inventario es una copia de solo lectura para este manejador. Si falla un manejador que puede cancelar el intercambio, el intercambio también se detiene. Los observadores no pueden cancelarlo. Lo que un manejador cambia en el contenedor o en el tocadiscos ocurre después del intercambio, así que cancela primero si quieres mover los discos tú mismo y pasa un `expect` a `Edit.set_slot`. Si no puedes decidir, cancela en lugar de fallar: un plugin que falla una y otra vez se desactiva, y los intercambios siguen sin él. Un tocadiscos vacío pregunta hasta 20 veces por segundo. En un cofre doble, `inventory` y `slot` abarcan solo la mitad que está sobre el tocadiscos. Los discos con demasiados datos para un evento (más de 1 MiB) se quedan en su sitio mientras escuche un manejador que puede cancelar, y a este no se le llama.

`"player_break_check"`, `"block_break"` y `"player_mined"` incluyen `input_flags` cuando el cliente ha comunicado sus controles de movimiento. Son los últimos que comunicó, leídos en el tick en que se rompe el bloque (incluidas las roturas secundarias): adelante 1, atrás 2, izquierda 4, derecha 8, saltar 16, agacharse 32, esprintar 64. Los bits superiores no definidos se ponen a cero.

`"item_damage"` se dispara justo antes de que un objeto del jugador pierda durabilidad. `"mob_item_damage"` hace lo mismo para una criatura. `asked` indica el coste original y `amount` el que queda tras aplicar los encantamientos. El evento se omite en creativo, con objetos irrompibles o si el coste se reduce a cero. Cancela el evento o pon `amount` a cero para evitar el desgaste. La acción sigue su curso. En Multidisparo cada proyectil tiene su propio coste. Un tridente lanzado conserva al menos un punto aunque un plugin aumente el coste.

Los dispensadores y la copia del arma que lleva el proyectil no disparan estos eventos. Durante una llamada en vivo de un plugin no se disparan los dos eventos de desgaste ni `item_mend`. Ni siquiera con `whole_world` se puede cargar un chunk que falta durante estos tres eventos.

`slot` sigue la numeración de `inventory_get` (0–40) y vale -1 para el objeto del cursor y cualquier otro fuera del inventario. `equipment` identifica la ranura de equipo. Durante `item_damage` e `item_mend`, `inventory_set` devuelve por ahora `STATUS_CONFLICT` para el inventario del jugador. Usa los campos del evento. Solo funciona mientras está activo un plugin con `follows = "paper"`. Entonces la pila ya está ahí antes de que el objeto se desgaste o se repare, y una que pongas en la ranura de ese objeto se queda como la diste. Incluso así, la llamada devuelve `STATUS_CONFLICT` mientras el jugador termina de comer o beber. Este ejemplo protege el último punto de una pila cuando `heirloom:keep` tiene el valor entero 1 en `minecraft:custom_data`.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.durability.{ItemWear}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "heirloom", api: "1.60")
pub struct Heirloom {
    spare: Spare
}

@on("item_damage")
pub fn spare(ctx: RegionCtx, e: Event) ! AbiError {
    var wear = try ItemWear.read(e)
    if not wear.breaks() { return }
    let item = try wear.item(ctx)
    if let Tag.Int(1) = (try item.data_tag(ctx, "keep")) ?? Tag.End {
        let last = wear.left - 1
        try wear.set_amount(ctx, last)
    }
}
```

`"item_mend"` se dispara por cada reparación pagada con experiencia. Se omite `orb` para la experiencia de minería. Al cancelar, el jugador recibe los `points` restantes. Asigna otra ranura del inventario a `target` para reparar otro objeto dañado. Si la ranura está vacía o el objeto está intacto, el jugador recibe todos los puntos. El servidor limita `amount` al daño del objeto de destino. Para cambiar el coste habitual, fija `left` entre cero y `points`. La experiencia sobrante puede reparar otro objeto. La cadena termina si un cambio hace que la reparación sea gratuita o al llegar al evento 64.

`send_to` cambia el destino. Hasta que fijes una cantidad, `Mend.amount()` sigue indicando la reparación del objeto original. Por defecto el servidor aplica todo el valor de `worth` al nuevo objeto, hasta el límite de su daño. Si fijas `amount` puedes reparar más de lo que cubre la experiencia. El coste se redondea hacia abajo, así que una reparación que cuesta menos de un punto es gratuita.

Durante `item_mend`, `Mend.proposal(ctx)` llama a `event_mend_plan` y lee el destino `target`, la cantidad limitada por el daño `amount`, el gasto `spent`, el resto `left` y el estado de cancelación `cancelled` tras los cambios realizados hasta el momento. Si `points` vale 7 y `worth` vale 21, reparar 11 cuesta 3 y deja 4. En un destino válido tiene prioridad el resto fijado explícitamente. Si se cancela o el destino no sirve, quedan todos los puntos. Otro controlador puede cambiar la propuesta.

Para una acción `mending` ya realizada, `MendSettlement.read(e)` lee `mend_slot`, `xp_spent`, `xp_left` y `xp_source` de `player_action`. La ranura indica el índice en el inventario al reparar el objeto, o -1 fuera del inventario. El origen es `orb` o `mining`. El resto se registra antes de la próxima reparación o de `player_experience_gain`. Solo se avisa si se restaura durabilidad. Con servidores antiguos u otras acciones se obtiene `none`.

Este plugin devuelve la mitad del coste, redondeada hacia abajo, cuando `tinker:discount` tiene el valor entero 1 en la pila.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.durability.{Mend}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "tinker", api: "1.137")
pub struct Tinker {
    save: Save
}

@on("item_mend")
pub fn save(ctx: RegionCtx, e: Event) ! AbiError {
    var mend = try Mend.read(e)
    let item = try mend.item(ctx)
    if let Tag.Int(1) = (try item.data_tag(ctx, "discount")) ?? Tag.End {
        let plan = try Mend.proposal(ctx)
        if plan.spent > 1 { try mend.set_left(ctx, plan.left + plan.spent / 2) }
    }
}
```

Si hay un manejador para uno de estos tres eventos, el evento completo, incluida la pila y todos los demás campos, debe caber en 1 MiB (1.048.576 bytes). El decodificador de NBT admite hasta 2 MiB de memoria. Si el servidor no puede codificar el evento o volver a leerlo, el manejador no recibe nada y el cambio se considera cancelado. La acción sigue su curso, el objeto queda intacto y el jugador recibe la experiencia restante. Sin un manejador para ese evento, se aplica el coste habitual.

`"player_item_wear"` dice a un plugin qué objetos de un jugador perdieron durabilidad en un tick. Se dispara en el siguiente tick de juego del jugador, tras aplicar los encantamientos y las reparaciones del mismo tick como Reparación, y omite las ranuras sin pérdida neta. `changes` es una lista con un compuesto por ranura: `slot` (de 0 a 45 en el menú propio del jugador, o 46 para el cursor), `item` (la pila antes de su primer cambio en el tick), `max` y `left` (la durabilidad que queda, 0 si se rompió). Este plugin avisa cuando una herramienta está casi gastada:

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, compound, field, tell}
import std.nbt.{Tag}

@plugin(id: "lastuses", name: "Last uses", version: "0.1.0")
pub struct LastUses {
    warn: Warn
}

@on("player_item_wear")
pub fn warn(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let Tag.List(changes) = e.fields.find("changes") else return
    for change in changes {
        let ok(row) = compound(change) else continue
        let ok(left) = field<i32>(row, ["left"]) else continue
        let uses = left ?? 0
        if uses > 0 and uses <= 10 {
            try tell(ctx, player, Text.plain("{uses} uses left"))
        }
    }
}
```

`"craft_item"` se dispara después de `"inventory_click"` cuando un jugador puede recoger el resultado en la cuadrícula del inventario o en una mesa de trabajo. No se dispara al previsualizar ni al hacer clic sin sacar nada. Con Mayús+clic o Ctrl+Q se consulta cada lote en orden. `recipe` contiene el ID de la receta. Editar `result` cambia lo que recibe el jugador sin cambiar los ingredientes ni sus restos. Los lanzamientos explícitos pasan después por `"item_drop"`. Cancelar un lote o lanzamiento, sustituir el menú o escribir en el inventario del jugador descarta todo el clic pendiente. Se conservan los cambios del manejador. Al pulsar Mayús y hacer clic, si la pila mostrada ya no cabe, el servidor comprueba si aún cabe el último resultado aprobado. Cada lote necesita una nueva aprobación.

Para contar fabricaciones completadas, usa `"player_crafted"`. Informa de cada tanda en orden una vez confirmado todo el clic, incluidas las comprobaciones de objetos arrojados. Si se cancela la segunda tanda, no se informa de ninguna. Los campos son de solo lectura. `batch` empieza en 1 y `batches` es el total del clic. `result` incluye cambios de `"craft_item"` y precede al procesamiento de mapas y cambios en los objetos arrojados. No garantiza que el objeto llegue al inventario.

`"player_trade"` y `"player_station_take"` se ejecutan después de `"inventory_click"`, antes de que un jugador complete un intercambio con un aldeano o un vendedor ambulante, o recoja el resultado de un cortapiedras, un telar o una mesa de cartografía. Se disparan una vez por recogida, antes de que gaste nada. Si Mayús+clic, Ctrl+Q o un doble clic hacen varias, `batch` las cuenta desde 1. Con el inventario lleno, un cursor que no admite el resultado o una oferta agotada no se dispara nada. No se puede cambiar ningún campo. Cancelar detiene el clic en ese punto: lo que ya recogió se mantiene, y se vuelve a enviar el menú al jugador. Lo mismo ocurre si un manejador cambia las ofertas del comerciante, lo seleccionado en el menú del bloque o el inventario, el cursor, la casilla seleccionada de la barra de acceso rápido, el menú, el mundo, el modo de juego o la posición del jugador, y lo que hizo el manejador se mantiene. Matar al jugador o eliminar al comerciante o el bloque no surte efecto hasta que termina todo el clic, así que un manejador que lo haga también debe cancelar. Un resultado arrojado pasa después por `"item_drop"`. Ambos usan el presupuesto del cliente, y la recogida se rechaza si por eso se omite tu manejador. Los menús de `inventory_open_virtual` no disparan ninguno de los dos.

`"item_pickup"` se ejecuta cuando el jugador puede recoger al menos un objeto. `item` contiene la pila entera. Desde 1.193, un manejador puede poner ahí otra pila, que se recoge en su lugar. Al cancelar, la pila queda en el suelo para otro intento. Los cambios de inventario se aplican antes de la transferencia, así que un intento permitido puede mover menos objetos o ninguno. Si el manejador solicita eliminar la entidad, también debe cancelar la recogida.

Desde la API 1.108, `remaining` estima cuántos objetos quedarían en el suelo antes de ejecutar el primer manejador. Los cambios en el inventario pueden alterar el resultado. Consulta `"item_pickup_committed"` para saber cuántos entraron en el inventario. Pon `show_pickup` en `false` para ocultar la animación de recogida a quienes ven el objeto, incluido quien lo recoge. El valor inicial es `true` en cada intento. Normalmente solo se envía la animación al recoger la pila entera. La entidad recogida se elimina aunque se oculte la animación. Al ocultarla tampoco suena la recogida, porque los clientes reproducen el sonido con la animación.

La API 1.4 añade tres eventos con un registro de la acción: `"block_break_check"`, `"block_break_committed"` e `"item_pickup_committed"`. Necesitan `events` y `action_audit`. Los registros pueden revelar el contenido de los contenedores y datos privados del inventario, así que un operador que no confíe esos datos a un plugin debería denegarle `action_audit`.

`"block_break_check"` se ejecuta después de superar `"player_break_check"` y antes de la simulación, tanto para roturas directas como para las solicitadas por un plugin. Un veto o un fallo impide retirar el bloque. El veto es irrevocable. Si se desactiva el manejador, la minería sigue bloqueada hasta corregir o quitar el plugin y reiniciar. Comprueba al arrancar que se haya cargado. Sin un manejador no hay protección.

Los tres eventos incluyen `player` y un compuesto NBT `record` inmutable. Se pueden consultar los metadatos de la llamada, `event_flags`, `event_cancelled`, el nombre y el UUID del jugador, la configuración y los datos propios, y escribir en el registro. Las comprobaciones pueden cancelar. En un evento confirmado, `event_cancel` devuelve `denied`. Solo los eventos confirmados pueden escribir datos del plugin con `persistence`. Las demás llamadas devuelven `STATUS_WRONG_PHASE`.

- Cada registro contiene `schema` (Int 1), `op` (Long de la sesión), `actor` (UUID en texto), `name`, `world` (ID de dimensión), `tick` y `time` (milisegundos Unix). Solo las acciones confirmadas incluyen `sequence`, contador de la sesión compartido por roturas y recogidas. Los avisos omitidos o demasiado grandes pueden dejar huecos. El contador no garantiza un historial completo.
- Las roturas comparten `op`, `origin` y `secondary` con la comprobación normal e incluyen `pos` (tres enteros), `before` (estado) y, si existe, `before_entity`. La comprobación precede a la generación del botín. `"block_break_committed"` describe la retirada con `after` y, si existe, `after_entity`. En `spills`, cada `slot` del contenedor se vincula con el `uuid` y la pila `stack` del objeto generado. `complete` solo cubre el contenido rastreado al generarlo. Excluye el objeto del bloque, los vecinos y fusiones posteriores.
- `"item_pickup_committed"` solo se dispara si el inventario gana objetos. Incluye `uuid`, la pila ofrecida `stack`, la cantidad recibida `gained`, la que queda en el suelo `remaining` y los cambios `slots`. Cada fila contiene `slot` del menú del jugador, `before` opcional y `after`. En creativo se puede retirar un objeto sin recibirlo.

La API 1.5 añade `"world_restore_result"`, el resultado de una llamada a `world_restore`. Se dispara solo en la instancia global del plugin que hizo la llamada, con el número `request` de la llamada, el handle `world` y un compuesto NBT `record`. Suscribirse requiere `action_audit`. [Restaurar cambios](worlds-and-blocks.md#restoring-changes) describe el plan y el registro.

Usa `player_teleport_request` para saber cómo terminó el viaje. Busca su número en `request` de `"player_teleport_result"`. Un error o un comando fallido descarta el viaje. El servidor procesa hasta 16 solicitudes por tick después de los traspasos ordinarios. Pide los chunks que faltan a la cola de terreno y reintenta hasta 100 veces. Una redirección exige que los chunks estén listos de inmediato. El resultado llega en una llamada global posterior. Recargar o desactivar el plugin termina la entrega a la instancia antigua. `moved` confirma que el servidor fijó la posición, incluso en el mismo lugar. No espera al cliente. Con más de 16 solicitudes en espera, cada una se intenta menos de una vez por tick. Un intento que encuentra llena la cola de terreno no cuenta, hasta 1200 de ellos. Una solicitud puede esperar segundos, así que puede sacar al jugador del lugar donde lo dejó un teletransporte más reciente. Un jugador puede tener 8 solicitudes en espera y el servidor 256, contando todos los plugins. `unavailable` también abarca a un jugador muerto o que está reapareciendo. Si el servidor se detiene, las que esperan terminan sin resultado. Es posible que versiones posteriores añadan motivos, así que trata uno desconocido como no movido.

El servidor envía `"player_profile_result"` en una llamada global posterior solo a la instancia del plugin que hizo la [consulta de perfil](players.md#account-profiles), incluso si el resultado estaba en caché. Asocia `request` con el valor `i64` positivo que devolvió la llamada. Al desactivar o recargar el plugin, esa instancia deja de recibir resultados.

Usa `"player_break_check"` para proteger un bloque antes de que se elimine, incluso si un plugin pidió la rotura. El primer golpe ya puede haber activado un efecto del bloque. Un manejador puede consultar, registrar o cancelar. Los manejadores posteriores no pueden anular un veto.

Un observador solo necesita `events`. Un manejador con derecho a veto también necesita `protect_mining`. Si el manejador falla, el servidor rechaza la rotura. Si el plugin se desactiva por fallos repetidos, la minería queda bloqueada hasta que se repare o retire el plugin y se reinicie el servidor.

Desde la API 1.47, un plugin que no protege nada puede dejar que se siga minando sin su manejador cuando queda desactivado, con `required: false`:

```calx
@on("player_break_check", required: false)
```

Mientras el plugin está en marcha, una llamada que falla sigue denegando esa rotura. El valor por defecto es `true`, y un plugin que protege bloques debería mantenerlo. Si un plugin tiene dos manejadores con la misma prioridad, ambos necesitan `required: false`. En un servidor anterior a la API 1.47, sin el manejador se sigue sin poder minar. Sin los atributos del SDK, llama a `event_set_required` durante la carga.

Para comprobar la acción, usa el UUID del jugador y una regla local. Puedes leer datos o la configuración del plugin. Aquí no se permite llamar a `permission_check`, funciones de inventario ni otros servicios.

Para solicitar otro bloque, declara `events` y `mine_as_player` en el manifiesto de la API 1.2. Suscríbete a `"player_mined"` en la región y a `"player_break_result"` en la instancia global.

Desde la API 1.4, activa `instant_xp` en cada llamada a `player_mined` para entregar directamente la `xp` en cola. Reparación se aplica a cada orbe por separado. Los demás orbes siguen en el mundo. Si no hay decisión, cambia la herramienta o la cola no está disponible, se mantienen las recompensas normales. Reparar la misma herramienta en la mano conserva el plazo original.

Espera a que el jugador extraiga un bloque en supervivencia con `secondary = false`. Llama a `try_break_as_player(player, world, pos, expected, origin)` en la región con el estado exacto del bloque de destino y el número de operación original. Solo la última extracción directa autoriza solicitudes, durante un máximo de 200 ticks. El plugin elige los objetivos y el ritmo. En un tick posterior el servidor vuelve a comprobar el jugador, el mundo, la región, el alcance, el bloque y la herramienta.

El alcance normal sigue vigente al moverse. Para terminar un grupo fuera de ese alcance, solicita `mine_as_player` y `mine_from_origin` junto con `events` en el manifiesto de la API 1.6. Entonces el servidor también acepta objetivos a un máximo de 16 bloques del bloque original, medidos entre centros en tres dimensiones. El operador puede cambiar la distancia para un plugin con `mining-origin-radius` (de 1 a 64) en `[plugins.<id>]` de `plugins/capabilities.toml`, por ejemplo `mining-origin-radius = 32`. Este ajuste no concede capacidades. Cualquier otro valor se anota en el registro y se usa 16. Las roturas adicionales no mueven el centro ni extienden los 200 ticks. Teletransportarse interrumpe la serie. Se siguen comprobando la carga, la región, la herramienta y la protección.

En la API 1.6, `player_break_result` con `reason = "denied"` y `check_failed = true` indica que un controlador obligatorio de `player_break_check` o `block_break_check` falló o no pudo ejecutarse. Un veto por sí solo deja el campo ausente. Omitir un observador no lo activa. El campo no identifica un presupuesto concreto.

Envía la solicitud desde el evento directo, un comando de región o una tarea programada para ese jugador. Si se rompe la herramienta, caduca el origen o cambia el bloque, puedes recibir `STATUS_CONFLICT` de inmediato. Si el bloque cambia después de entrar en la cola, recibes `stale`. El servidor admite 256 solicitudes en la cola y procesa hasta 16 por tick.

Conserva el número de solicitud devuelto. Solo el plugin solicitante recibe el resultado. Cuenta la extracción solo cuando `reason` sea `mined`. Cada rotura solicitada lleva su propio `op` y el mismo `origin`. Al iniciar una serie, ignora los eventos con `secondary = true`. Descarta los identificadores pendientes al recargar o desactivar el plugin. Puedes perder un resultado si agotas el presupuesto de ejecución. La falta de respuesta no garantiza que el bloque siga ahí.

**Observaciones de minería (API 1.9).** Solicita `mining_observer` en el manifiesto. Con `require-trusted-plugins=true`, el operador debe concederlo expresamente incluso a los plugins de confianza; sin ese modo se concede salvo que figure en `deny`. Solo permite lecturas. El servidor guarda un historial solo mientras un plugin en ejecución la tenga, y lo olvida cuando ninguno la tiene. En la región del jugador, llama a `player_mining_views(player, after)` primero con cero y luego con `next` para esa sesión y ese mundo. Cada página NBT incluye hasta 32 de las últimas 128 entradas. Detente si está vacía. Descarta las conclusiones previas si hay lagunas, invalidaciones o cambios de sesión o mundo.

Cada entrada registra una acción de minería o una actualización cercana en cola, a un máximo de 6 bloques en cada eje de la última excavación del jugador y como mucho 3 ticks después. Un paquete que un plugin tradujo, interceptó o cubrió con bloques falsos no se lee y crea una entrada `invalidated`. Un paquete no demuestra recepción, visión ni intención. Los datos desconocidos siguen siendo desconocidos. Un señuelo puede cubrir una mena real. Solo los señuelos dispersos tienen un identificador de grupo local. Ignora el modo completo, los grupos ambiguos y las correcciones de causa desconocida. Consulta `mining_visibility_settings()` y `mining_visibility_stats()` globalmente o en una región. Las muestras se actualizan cada 20 ticks. No hay estadísticas durante la grabación o la reproducción. Con anti-xray activado, `player_mining_views` y las dos llamadas del perfil también devuelven `not_found` en esos casos, porque lo que se mostró a un jugador depende de tiempos que la grabación no guarda. Los cambios de configuración requieren reiniciar.

Los campos de una entrada son `tick`, `type`, `pos`, `actor`, `op`, `prior`, `current`, `cause`, `cause_pos`, y cada uno aparece solo si el servidor lo conoce. `prior` y `current` describen una imagen como `real`, `concealed`, `fake` o `unknown`. `cause` es uno de `direct`, `other_player`, `secondary`, `explosion`, `piston`, `ray`, `proximity`, `refresh`, `unknown`. Al retirarse un señuelo, `prior` da su `state`, el `group` de su veta, `underlay = "ground_only"` si debajo no había nada valioso, y el `tick` en que se encoló su chunk. `kit.read_mining_views` decodifica una página. `type` es uno de `start`, `stop`, `abort`, `mined`, `update`, `invalidated`. Las entradas también llevan `seq`, `gamemode`, `secondary`, `origin` y `restored`, que vale 1 cuando lo oculto pasa a mostrarse tal como es. Una imagen también tiene `packet`, `tick` y `source`, que es `single`, `section`, `chunk` o `chunk_repair`, y `chunk_packet` si se anotó el paquete de su chunk. Una falsa tiene `mode`, `veins` o `full`, y `underlay`, que es `mixed_or_unknown` cuando no es `ground_only`. Tras una invalidación, su `kind` y el `cause` de la entrada son `invalidated`.

**Perfil estricto de rayos (API 1.9).** La capacidad independiente `visibility_control`, que se concede igual, permite usar `player_visibility_profile(player)` y `player_set_visibility_profile(player, revision, profile, ticks)` en la región del jugador. Usa la revisión recién leída. Si `strict_supported` está activo, `strict_rays` desactiva la predicción durante 1 a 1200 ticks. Comprueba el resultado tras el siguiente cálculo. El titular puede retirarlo con `ordinary` y cero ticks. El perfil también termina cuando el jugador cambia de mundo o pasa a espectador, cuando su plugin se desactiva o pierde la capacidad y cuando se recargan los plugins. La codificación compartida de señuelos no cambia. Si coinciden varios cambios o faltan datos, `cause` es desconocida. No deduzcas el autor por el momento del cambio.

**Lotes ordenados (API 1.6).** Declara `events` y `mine_as_player`. Suscríbete a `player_mined` en la región. Los lotes no envían `player_break_result`. Tras una extracción directa, usa `queue_breaks(ctx, player, world, origin, targets, reserve)` de `calcite.kit` o llama directamente a `break_blocks_as_player`. Guarda el identificador devuelto.

Envía de 1 a 1024 entradas `BreakTarget` distintas con una posición `pos` y el estado exacto en tiempo de ejecución `expected`. En `parent`, usa cero para un bloque independiente o el índice, empezando por uno, de un vecino anterior que comparta una cara, arista o esquina. Si ese vecino falla, el hijo recibe `blocked`. Usa `reserve` para conservar una durabilidad mínima de la herramienta. Cero permite el desgaste normal. Si se rechaza una extracción para conservar ese mínimo, el resultado es `tool_reserve`.

El servidor admite en total 4096 objetivos en la cola de lotes. Una lista no válida se rechaza entera. Una válida puede tardar varios ticks y completarse solo en parte. Para cada objetivo se siguen comprobando el plazo original de 200 ticks, la carga de chunks, la región, el alcance, la herramienta y la protección.

Los plugins comparten la cola. Cada jugador puede tener hasta 2048 objetivos en espera. El servidor alterna entre jugadores de bloque en bloque y respeta el orden de sus lotes. Enviar varios lotes no da turnos adicionales. Si la cola está llena, espera antes de enviar una lista más corta. Una solicitud rechazada devuelve `budget_exceeded` sin ticket. La espera no amplía el plazo original. Los lotes de un jugador también esperan mientras ese jugador pica otro bloque, y terminan si rompe uno directamente. Las solicitudes individuales no esperan.

El servidor procesa hasta 32 solicitudes de rotura por tick entre todos los jugadores, incluidas hasta 16 individuales. Divide los trabajos grandes en varios lotes. Los índices de los padres solo valen dentro de un lote. Espera a que el resultado sea `mined` antes de continuar una rama en otro lote. Enviar más solicitudes no reinicia el plazo de 200 ticks. El plugin elige qué vecinos incluir.

A partir del siguiente tick, llama a `poll_breaks(ctx, ticket, offset)` en una región o en el ámbito global, o consulta `break_batch_result` directamente. Empieza con `offset` en cero. Cada página contiene hasta 64 entradas resueltas en `results`, en orden de envío. Solo `mined` indica éxito, pero avanza en `results.len()` posiciones, incluidos los fallos. Si la página está vacía, conserva la posición y espera al siguiente tick. Detente cuando `complete()` sea verdadero, es decir, cuando la página termine en `count`, el número total de objetivos enviados. Los identificadores pertenecen a la instancia del plugin y caducan 200 ticks después de finalizar el lote. Tras una recarga o al caducar pueden devolver `not_found`. Nunca repitas una extracción solo porque falte el resultado.

`"inventory_click"` usa el presupuesto del cliente. Al cancelarlo, todo se queda donde estaba. El cliente ya ha movido los objetos, así que el servidor le devuelve cada ranura que dice haber cambiado y el objeto del cursor, o el menú entero cuando el ID de estado del clic es antiguo. Su inventario es una instantánea de solo lectura en el orden de las ranuras del menú, válida solo durante el manejador. `slot` es -999 para un clic fuera de la ventana, y `carried` es la pila del cursor, que falta cuando no hay ninguna.

`"recipe_book_place"` se ejecuta antes de que el libro de recetas mueva los objetos de un jugador a la cuadrícula de fabricación o al horno que tiene abierto, algo de lo que `"inventory_click"` no se entera. Cancelarlo no mueve nada. Llega incluso cuando el jugador tiene muy pocos objetos, ya que entonces el libro solo muestra lo que falta. `all` es true con mayús-clic, que pide tantos como quepan. `inventory` tiene las ranuras del menú abierto, como en `"inventory_click"`. Un plugin que mantiene los objetos de un jugador en su sitio necesita ambos eventos. También se ejecuta antes de que el `crafting_transfer` de un plugin mueva algo, con la receta que formarían los objetos.

`"player_attack_entity"` se dispara antes de que un jugador golpee con su mano a cualquier entidad a su alcance, incluidos jugadores, marcos, soportes para armaduras y vehículos. No se dispara con proyectiles.

`"player_block_contact"` Un jugador toca uno de los bloques integrados que enumera la guía de eventos, como el fuego o una telaraña. Las versiones posteriores pueden añadir más. Cancelar omite solo la reacción de ese bloque a ese contacto. El mismo bloque puede volver a preguntar en el siguiente tick. Se aplica al fuego, hogueras encendidas, cactus, calderos con contenido, telarañas, nieve en polvo, bloques de miel, columnas de burbujas, arbustos de bayas dulces y rosas del Wither. La lista solo incluye bloques integrados, no los de los plugins, y las versiones posteriores pueden ampliarla. Si un presupuesto omite tu controlador, el bloque actúa igualmente. Lo que un controlador le haga al jugador, como teletransportarlo, ocurre después de que hayan actuado todos los bloques del paso. El servidor pregunta en el orden del movimiento antes de combinar efectos. Se mantienen el contacto con fluidos, las reglas de caída de las etiquetas y la entrada al bloque para los progresos. El cliente puede predecir el movimiento localmente.
`"player_spin_contact"` Antes de que un jugador que gira golpee a otro jugador, una criatura o un soporte para armaduras. Cancela para omitir ese objetivo. El giro puede alcanzar al siguiente en el mismo tick. Un golpe permitido termina el giro e invierte el movimiento como de costumbre. El cliente aún puede predecir un rebote. Mientras un objetivo omitido siga al alcance, el evento se dispara de nuevo para él en cada tick. Si un presupuesto omite tu controlador, se omite el objetivo. Los giros iniciados con `player_spin_attack` también lo disparan. El golpe del propio giro no dispara `"player_attack_entity"`, así que un plugin que protege entidades necesita ambos eventos.

`"player_boxes_changed"` se dispara cuando un jugador entra o sale, de cualquier forma, de una caja a la que este plugin puso etiqueta en `set_guards`, como mucho una vez por tick y después del movimiento. `BoxesChanged.of(e)` de `calcite.world_tools` lee las etiquetas. Las cajas con la misma etiqueta son un solo lugar. No se puede cancelar: para eso rechaza `ACT_ENTER` o `ACT_LEAVE` en la caja.

`"player_experience_gain"` se dispara cuando un jugador recoge un orbe (`reason` es `orb`) o recibe la experiencia de una cosecha con `instant_xp` (`mining`), después de que Reparación tome su parte. Cambia `amount` a un número entero de al menos 0, por ejemplo el doble para un potenciador. Si se cancela no gana nada, pero el orbe se consume igualmente. Lo que piden los controladores se aplica después del paso actual. La experiencia de comandos, avances y plugins no lo dispara, así que un controlador puede dar experiencia sin volver a llamarse.

`"player_level_change"` se dispara cuando cambia el nivel de un jugador por cualquier causa, en la siguiente barrera de plugins. Varios cambios intermedios llegan como uno solo, de `old_level` a `new_level`, así que una subida puede saltarse niveles. Morir y perder los niveles lo dispara al reaparecer. Entrar al servidor no.

`"anvil_prepare"` se dispara cuando cambia una de las pilas de un yunque o el nombre escrito en él, siempre que haya algo en la primera ranura. Al escribir un nombre se dispara una vez por tecla. `result` es lo que hace vanilla, y falta cuando no hace nada. `cost` son sus niveles, `materials` cuántas unidades de la segunda pila usa y `limit` el coste a partir del cual es demasiado caro. Un manejador puede cambiar los cuatro, y puede asignar un `result` donde vanilla no tiene ninguno. Lo que deja el último manejador es lo que muestra el menú, lo que se obtiene al recoger el resultado y lo que cuesta, lo recoja como lo recoja el jugador. Con un `cost` de 0 es gratis. La primera pila siempre se gasta entera. Donde vanilla no hace nada, `materials` empieza como toda la segunda pila. Al cancelarlo no queda nada que recoger.

Si el juego limita el nivel de un encantamiento, `uncapped` y `uncapped_cost` indican el objeto sin ese límite y su precio. `uncapped_cost` puede superar 32767. El método `lift_caps` de `AnvilWork` en `calcite.enchanting` elige ese objeto y limita `cost` a 32767. Este ejemplo duplica el precio y fija el máximo que se puede pagar en 60 niveles.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchanting.{AnvilWork}
import calcite.kit.{Event}

@plugin(id: "forge", name: "Forge", version: "0.1.0", api: "1.61")
pub struct Forge {
    anvil: Anvil
}

@on("anvil_prepare")
pub fn anvil(ctx: RegionCtx, e: Event) ! AbiError {
    var work = try AnvilWork.read(e)
    try work.set_limit(ctx, 61)
    if try work.lift_caps(ctx) {
        let cost = (work.cost() * 2).min(32767)
        try work.set_cost(ctx, cost)
    }
}
```

A partir de 40 niveles, el cliente escribe «¡Demasiado caro!» en lugar del coste, sea cual sea `limit`, salvo en creativo. Los plugins no pueden cambiar ese texto. Un jugador con niveles suficientes puede recoger el resultado de todos modos, así que uno que cueste 40 o más lleva una línea gris con su coste al final de su descripción, solo mientras está en el menú. Si ese texto no te sirve, mantén el coste por debajo de 40.

`"grindstone_prepare"` se dispara cuando cambia una de las pilas de una afiladora, siempre que haya alguna. `xp_min` y `xp_max` son la experiencia mínima y máxima que suelta, y la cantidad se sortea entre ambas al recoger el resultado. Pon el mismo número en las dos para una cantidad exacta, o 0 para ninguna. Ambas pilas se gastan siempre enteras. `GrindstoneWork`, de `calcite.enchanting`, lee este evento. Las dos ranuras de entrada solo admiten los objetos que acepta el juego base, es decir, los que pueden desgastarse o tienen encantamientos.

El cliente calcula el resultado del juego base. Un clic enviado antes de recibir un resultado modificado no recoge nada. Si al hacer Mayús y clic solo cabe parte de la pila, el jugador suelta el resto únicamente cuando un plugin ha cambiado el objeto de salida o la cantidad. Un cambio de precio por sí solo conserva el comportamiento del juego base. Si un manejador falla, pierde sus cambios. Si no tiene tiempo para empezar, el menú espera a otro tick para ofrecer un resultado. Recargar o desactivar plugins actualiza los menús abiertos. Los menús virtuales no disparan estos eventos.

`"smithing_prepare"` solo se dispara por ahora si una receta de herrería coincide y produce un objeto. `recipe` y `result` son opcionales. Con `SmithingWork` de `calcite.enchanting`, el manejador puede reemplazar el resultado o borrarlo con `clear_result(ctx)`. Ajusta `template_cost` y `addition_cost` entre cero y la cantidad de cada ranura. Cada retirada consume un objeto base y las cantidades acordadas. Con un manejador, Mayús y clic retira un resultado y el siguiente requiere otra decisión. El cliente no muestra una etiqueta para los costes personalizados.

En el yunque, la afiladora y la mesa de herrería puede aparecer varias veces la misma pila grande en el evento de preparación. Estos tres eventos tienen más espacio para esas copias. Si el evento sigue siendo demasiado grande, el servidor omite los manejadores, registra una advertencia y usa el resultado y los costes del juego base. El servidor registra la advertencia una vez por tipo de evento.

`"enchanting_prepare"` se dispara cuando cambia el objeto o el lapislázuli de una mesa de encantamientos, siempre que haya un objeto. `offers` contiene las tres ofertas. Cada una tiene el nivel que pide (`required_level`), todo lo que da (`enchantments`) y el único encantamiento que se muestra al jugador (`clue` y `clue_level`). Lo que deja el último manejador es lo que muestra la mesa y lo que da cada botón. Un objeto que vanilla no encanta tiene `enchantable` en false y ninguna oferta, pero un manejador puede crearlas. Al cancelarlo no queda ninguna. El cliente envía el número del botón. Si cambian las ofertas mientras la pulsación está en camino, el servidor usa la nueva oferta de ese botón.

La pista siempre es algo que la oferta da. Si un manejador cambia `enchantments` y no toca la pista, el servidor la cambia. Un manejador puede mostrar otro encantamiento a propósito, o dejar `clue` como una cadena vacía para no mostrar ninguno. El cliente no muestra entonces ninguna descripción de esa oferta. El cliente también comprueba por su cuenta que el jugador tenga 1, 2 o 3 niveles y otro tanto de lapislázuli, así que una oferta no se puede pulsar con menos.

`"enchanting_apply"` se dispara cuando el jugador elige una oferta que puede pagar. `required_level` indica el nivel necesario para seleccionarla y `clue` y `clue_level` indican el encantamiento mostrado, si lo hay. El manejador puede cambiar el objeto, los `enchantments`, los niveles que se cobran (`levels`) y el lapislázuli que se consume (`lapis`). El servidor vuelve a comprobar el jugador, el menú abierto y el pago antes de gastar nada. Si se cancela o falla una comprobación, no se aplica el encantamiento. `TableOffers` y `TableEnchant` de `calcite.enchanting` leen ambos eventos. Este plugin añade Reparación a la última oferta si al menos 30 librerías llegan a la mesa y cobra 5 niveles por esa oferta.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchanting.{TableEnchant, TableOffers}
import calcite.kit.{Event}

@plugin(id: "arcane", name: "Arcane", version: "0.1.0", api: "1.61")
pub struct Arcane {
    offers: Offers
    enchant: Enchant
}

@on("enchanting_prepare")
pub fn offers(ctx: RegionCtx, e: Event) ! AbiError {
    var table = try TableOffers.read(e)
    if not table.enchantable or table.shelves < 30 { return }
    var best = try table.offer(2)
    best.enchant("minecraft:mending", 1)
    try table.set_offer(ctx, 2, best)
}

@on("enchanting_apply")
pub fn enchant(ctx: RegionCtx, e: Event) ! AbiError {
    var work = try TableEnchant.read(e)
    if work.button != 2 { return }
    for (id, _) in work.enchantments() {
        if id == "minecraft:mending" { try work.set_levels(ctx, 5) }
    }
}
```

Las ofertas se crean con una semilla que cambia cada vez que el jugador encanta. `player_enchantment_seed` la lee, y `player_set_enchantment_seed` la asigna y hace que una mesa abierta vuelva a crear sus ofertas. Si la asigna un manejador de `"enchanting_apply"`, esa semilla se queda en lugar de una nueva. Un manejador que falla pierde sus cambios. Si la parte del tick del jugador no deja tiempo para un manejador, la mesa no tiene ofertas hasta que se ejecute en un tick posterior, y pulsar una no hace nada. Cuando se recarga un plugin, o el servidor lo desactiva, se vuelve a preguntar por cada mesa abierta.

`"player_advancement_criterion"` se dispara antes de que el servidor registre un nuevo criterio, salvo durante las llamadas de plugins en vivo. Al cancelarlo se omite solo ese criterio. El jugador conserva su progreso y puede cumplirlo más tarde. Al conceder un progreso completo, `/advancement` intenta conceder todos los criterios pendientes y cuenta el progreso una sola vez si concede al menos uno.

`"player_advancement_awarded"` se dispara cuando un criterio completa un progreso, antes de las recompensas y los anuncios, que pueden retrasarse. `advancement` es el ID de registro y `criterion` indica el último criterio. Si se revoca el progreso y se vuelve a completar, el evento vuelve a dispararse. No se dispara al conceder el mismo criterio dos veces ni al completar un progreso durante una llamada en vivo de un plugin, incluida `live_player_grant`.

Se aplican los presupuestos de tiempo habituales por cliente. Si se agotan, un manejador puede perderse la notificación. Durante este evento, `inventory_set` devuelve `STATUS_CONFLICT` para el inventario del jugador del evento. Programa los cambios de inventario para después de la acción.

La API 1.4 permite cambiar botones sin volver a abrir la pantalla. Suscríbete a `"virtual_menu"` con `events` y `virtual`. En la llamada que ejecuta `inventory_open_virtual`, usa `inventory_track_virtual(inventory, key)` una sola vez. Guarda `view` junto con el UUID del jugador. Varios jugadores pueden usar la misma `key`.

Espera a `opened`. En `click`, la instantánea sigue siendo de solo lectura. En una llamada regional del mismo jugador, usa `inventory_edit_virtual(player, view)` e `inventory_set` con `world_write` para cambiar solo las `size` casillas superiores. El servidor aplica los cambios juntos y conserva la ventana y la pila del cursor. Si falla la escritura o la llamada, se descarta la edición. Cancelar `inventory_click` evita que el propietario reciba el aviso del clic. En un menú en el que `inventory_set_virtual_interactive` permite mover objetos, `click` llega cuando ya se han movido, y `closed` también trae un `inventory`, con lo que había en las casillas del menú. Cada vista admite una sola edición o cierre pendiente. Los demás controladores reciben `STATUS_CONFLICT` hasta que el servidor aplique la operación. Si el controlador falla o se descarta su edición, el siguiente puede volver a intentarlo.

Cierra el menú con `inventory_close_virtual(player, view)`. Olvida la vista al recibir `closed` o `rejected` o al recargar. Si el jugador se desconecta, quizá solo tengas el `uuid`. No guardes identificadores de inventario entre llamadas. Descarta los identificadores de vista guardados al desconectarse el jugador o al recibir `"hot_restart_adopt"`. Solo son válidos durante una ejecución del servidor.

Un `"block_break"` no se puede cancelar una vez que las recompensas de progresos que provoca ejecutan algo que el servidor no puede deshacer, como un comando de un plugin o un cambio en otro jugador: para entonces el bloque ya no está y la recompensa se ha ejecutado, así que `Event.cancel` devuelve `denied`. Tampoco se puede cancelar uno cuya rotura actualiza un bloque que un plugin reclama con `"block_rules"`, porque el servidor no puede preguntar a ese plugin antes de la rotura. Sus `drops` y `xp` aún se pueden cambiar, salvo un tipo del que ya ha aparecido algo, como el contenido de un cofre o la XP de un horno. `ctx.event_flags()` se lo dice al manejador de antemano. Los plugins hechos para Paper también se enteran de un bloque que no va a romperse: cancelado desde el principio si lo que sostiene un jugador en creativo no puede romperlo, como una espada, y con `stays` si solo pueden los maestros del juego. Si uno de ellos retira la cancelación, el primero sí se rompe, y entonces los demás plugins se enteran como de cualquier otro. De uno que no se rompe no se avisa a ningún otro plugin.

`"block_place"` se emite después de las comprobaciones de interacción y colocación, antes de escribir el bloque o consumir el objeto. `pos` es el destino y `against` es el bloque que el jugador pulsó o al que apuntó sobre el agua. Cancelar evita que la colocación cambie el mundo o el objeto en la mano. Un `state` de reemplazo válido sustituye al del objeto; los estados no válidos y las ediciones de colocaciones de varios bloques, como camas y puertas, conservan el estado original. En un bloque con entidad de bloque, `data` es lo que esta tendrá, tal como se lo da el objeto. Un manejador puede cambiarlo, y el bloque lo recibe cuando está colocado.

`"item_drop"` se emite antes de que un jugador tire una pila desde la mano, un saco, el cursor o una casilla del menú, también en creativo. Si hay un clic, primero debe permitirlo `"inventory_click"`. Al cancelar, se conserva el contenido original y se vuelve a enviar el menú. Si el objeto se iba a crear en creativo, cancelar no añade nada al inventario. Editar `item` cambia lo que cae al suelo. Del origen se retira la cantidad original. Las muertes y las devoluciones al cerrar un menú se procesan por separado. Si un controlador vuelve a escribir la casilla de origen, aunque sea con un objeto idéntico, el servidor rechaza el lanzamiento pendiente. En un clic de menú se comprueban todas las casillas del jugador que se volverían a escribir.

En un contenedor normal, `"container_open"` se dispara después de generar el botín, si lo hay, y antes de abrir el menú. `pos` falta para un contenedor que no es un bloque, como una vagoneta con cofre. Su handle `inventory` solo es válido durante ese manejador. Se lee con `inventory_size` e `inventory_get`. En contenedores de bloques, cofres de ender y vehículos con inventario, los manejadores que no sean de observación también pueden usar `inventory_set` si el jugador no es espectador. Los manejadores posteriores ven las escrituras pendientes, pero solo se aplican si se abre el menú. Cancelar impide que se abra el menú y resincroniza el inventario del jugador sin deshacer la generación del botín.

**Reserva de botín (API 1.62).** Solicita `reserved_loot` en el nivel superior de `plugin.toml` y declara entre 1 y 32 reglas. Cada regla asocia un ID de entidad de bloque a un directorio de tablas de botín terminado en `/`.

```toml
api_version = "1.62"
capabilities = ["events", "virtual", "world_write", "persistence", "reserved_loot"]
reserved_loot = ["minecraft:chest=minecraft:chests/", "minecraft:barrel=minecraft:chests/"]
```

La reserva se aplica a los cofres y barriles que cumplan la regla y no tengan objetos almacenados. Las tolvas y las vagonetas con tolva no pueden introducir ni extraer objetos. Si ambas mitades de un cofre doble están cargadas y solo una cumple la regla, el cofre sigue siendo compartido. Al cargar los plugins, Calcite avisa si dos de ellos reservan directorios de tablas de botín que se solapan para el mismo tipo de bloque o si el propietario no tiene un manejador de `"container_open"` que pueda aprobar la apertura. Un manejador con prioridad `Observe` solo puede observar. En ambos casos, los contenedores afectados permanecen cerrados.

**Protege el bloque.** Si alguien rompe un cofre o barril reservado o una explosión lo destruye, no cae nada del botín y se pierde la tabla de ese bloque para todos. Cancela `"block_break"` cuando sea posible. Para impedir la rotura de antemano, usa `"player_break_check"` con `protect_mining`. En `"explosion"`, quita el bloque de `blocks` sin cambiar `power`.

Desde la API 1.62, `"container_open"` incluye `pos` y el ID del plugin propietario en `reserved_by` cuando el bloque está reservado. Todos los manejadores ven un inventario vacío de solo lectura. Solo el propietario puede definir `loot_action`. Elige `LOOT_ACTION_RESUME` (1) para recuperar una vista guardada o `LOOT_ACTION_ROLL` (2) para sortear el botín de este jugador. Para retirar la solicitud, usa `LOOT_ACTION_NONE` (0).

Solo el propietario recibe una segunda llamada. Tanto `loot_action` como `loot_result` usan la enumeración `LootAction`. En la segunda llamada, `loot_result` indica la acción aprobada. El inventario de solo lectura está vacío si se recupera una vista o contiene el nuevo botín si se realiza el sorteo. El bloque conserva su tabla. Abre un menú virtual con seguimiento en una tarea del jugador. El propietario nunca recibe `"container_open"` para su propio menú reservado. Para confirmar que el menú se abrió, espera a recibir `"virtual_menu"` con el valor `opened` en el campo `phase`. Otros plugins aún pueden vetar la apertura del menú en `"container_open"`. Esa llamada omite `pos` y no requiere `loot_action`.

Por defecto, la comprobación se aplica a todos los menús virtuales con seguimiento del propietario que solo permiten retirar objetos (`take` distinto de cero y `put` a cero). Para limitarla a determinadas claves que pasas a `inventory_track_virtual`, define `reserved_loot_view = 7` o `reserved_loot_view = [7, 9]` en el nivel superior de `plugin.toml`. Puedes especificar de 1 a 32 claves enteras no negativas.

Para proteger tanto los depósitos como las retiradas en el mismo menú, define `reserved_loot_deposits = true` en el nivel superior de `plugin.toml` e indica las claves en `reserved_loot_view`. Las mismas comprobaciones se aplicarán a los menús con seguimiento que usen una de esas claves y cuyas máscaras `put` y `take` sean ambas distintas de cero. El valor predeterminado es `false`. La clave requiere `api_version = "1.70"`. Un servidor anterior carga el plugin igualmente, pero ignora la clave y permite los depósitos sin preguntar. Para evitarlo, haz que el plugin falle al cargar si `ctx.abi_version()` es menor que `0x10046`, que es 1.70.

En la llamada privada con `loot_prepare` de un menú bidireccional, `inventory` muestra en modo de solo lectura cómo quedarían las casillas superiores tras el clic. Rechaza el clic si no puedes guardarlas. La vista previa no confirma la transferencia.

Desde la API 1.62, comprueba `reserved_by` y `reserved_view` en `"inventory_click"` para estos menús. Solo el propietario puede establecer `loot_approve = true` y debe hacerlo en ambas llamadas. Solo él recibe la segunda llamada, con `loot_prepare = true`, una vez superadas las demás comprobaciones. Registra la transferencia pendiente antes de aprobarla en esa llamada. En cualquiera de las dos puedes revocar la aprobación con `loot_approve = false` antes de devolver el control. Guarda el contenido real de las ranuras que indica la notificación `"virtual_menu"` correspondiente antes de permitir otra transferencia. Si esa notificación no llega, por ejemplo porque un teletransporte se llevó al jugador, la primera llamada de `"inventory_click"` del siguiente clic tiene las ranuras actuales en `inventory`. La fase `closed` tiene las definitivas.

Tanto al abrir un contenedor reservado como al hacer clic, un veto, la falta de aprobación o un error de cualquier manejador con derecho a veto impiden la acción.

Si un tick tiene mucha carga, Calcite puede aplazar la apertura de contenedores reservados, los clics en sus menús y las tareas de jugador de una sola ejecución del plugin propietario. Las acciones en cola mantienen su orden en cada conexión. Calcite rechaza los clics con Mayús basados en un estado desactualizado si sirven para depositar objetos del inventario del jugador o retirarlos de una ranura del menú que haya cambiado.

Activa `inventory_events_actor_only = true` en `plugin.toml` solo si `container_open`, `inventory_click` y `virtual_menu` funcionan aunque en la lista de jugadores solo aparezca quien realiza la acción. Para los eventos de difusión, solo tienen que activar la opción los plugins habilitados que escuchen ese evento.

`"container_close"` se dispara una vez al cerrar o sustituir un menú abierto, incluidos los menús virtuales. Al desconectarse el jugador, se dispara antes de `"player_quit"`. La instantánea de solo lectura `inventory` contiene solo los espacios del contenedor en el momento del cierre y caduca al terminar el manejador. Desde este manejador no se puede cancelar el cierre ni abrir un menú virtual. El evento no se dispara si se rechaza la apertura o se cierra el inventario propio del jugador.

`"container_closing"` se dispara antes, mientras el menú sigue abierto con todo en sus ranuras y en el cursor. `menu_info` e `inventory_find` lo muestran tal como está, e `inventory_set` lo cambia. Lo que un manejador saca no vuelve al jugador, tampoco cuando está saliendo del servidor. No se puede cancelar el cierre, y un menú que abra el manejador viene después.

### Entidades {#entities}

| Evento | Cancelable | Campos |
| --- | --- | --- |
| `"player_natural_spawning"` | sí | `player`, `world`, `radius`* |
| `"entity_construct"` | sí | `entity`, `world`, `blocks`, `states` |
| `"entity_spawn"` | sí | `entity`, `reason`, `parent`?, `orb_source`? |
| `"entity_coming"` | sí | `entity`, `reason`, `why`?, `kind`?, `world`?, `at`?, `placer`?, `on`?, `face`?, `hand`?, `stack`?, `made_of`?, `old_goes`*?, `dropper`?, `bolt`?, `spawner`?, `thrower`?, `spends`*?, `gone`? |
| `"entity_add"` | no | `entity`, `world` |
| `"player_shear"` | sí | `player`, `entity`, `item`, `hand`, `items`* |
| `"entity_shoot"` | sí | `entity`, `projectile`, `world`, `weapon`, `ammo`, `hand`, `force` |
| `"entity_change_block"` | sí | `entity`, `world`, `pos`, `from`, `state`, `gone`? |
| `"phantom_spawn"` | sí | `player`, `world`, `pos`, `index`, `count`, `abort_group`* |
| `"entity_tame"` | sí | `entity`, `player` |
| `"entity_breed"` | sí | `entity`, `partner`, `player`?, `kind`, `egg` |
| `"entity_shear"` | sí | `entity`, `player`?, `pos`?, `tool`, `equipment`? |
| `"entity_convert"` | sí | `entity`, `kind`, `cause`, `player`? |
| `"entity_remove"` | no | `entity`, `reason` |
| `"entity_left"` | no | `entity`, `reason`, `why`?, `body`?, `world`?, `at`? |
| `"entity_damage"` | sí | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `knockback`*, `gone`?, `guards`?, `final`*?, `critical`?, `sweep`?, `context_owner`?, `context`? |
| `"entity_death"` | sí | `entity`, `killer`?, `weapon`?, `drops`*, `xp`*, `source`?, `attacker`?, `direct`?, `revive`*?, `sound`*?, `sound_category`*?, `sound_volume`*?, `sound_pitch`*?, `by`?, `dealt_by`?, `gone`? |
| `"entity_heal"` | sí | `entity`, `amount`*, `reason`, `source`? |
| `"entity_land"` | sí | `entity`, `world`, `pos`, `state`, `distance`* |
| `"mob_block_contact"` | sí | `entity`, `world`, `pos`, `state` |
| `"entity_effect_tick"` | sí | `entity`, `effect`, `duration`, `amplifier`, `flags`, `player`? |
| `"effect_apply"` | sí | `entity`, `effect`, `duration`*, `amplifier`*, `cause`, `instant`, `player`?, `potion`?, `source_uuid`?, `flags`*, `current_duration`?, `current_amplifier`?, `current_flags`?, `cloud_uuid`? |
| `"player_effect_removed"` | no | `player`, `effect`, `active_again` |
| `"player_action"` | no | `player`, `world`, `tick`, `x`, `y`, `z`, `action`, `target`?, `item`?, `weapon`?, `slot`?, `amount`?, `block`?, `mend_slot`?, `xp_spent`?, `xp_left`?, `xp_source`? |
| `"block_placed"` | no | `player`, `world`, `tick`, `pos`, `against`, `state`, `hand`, `item` |
| `"piston_committed"` | no | `world`, `pos`, `extending`, `blocks`, `destinations`, `states`, `destroyed` |
| `"player_equipment_changed"` | no | `player`, `revision`, `initial`, `before`, `after`, `unavailable`? |
| `"falling_block_land"` | no | `entity`, `world`, `pos`, `state`, `dropped` |
| `"projectile_fired"` | no | `player`, `hand`, `item`, `ammo`?, `projectile`, `shot`, `index` |
| `"projectile_hit"` | sí | `projectile`, `entity`?, `pos`?, `face`? |
| `"projectile_launch"` | sí | `player`, `projectile`, `shooter`, `item`?, `pos`, `velocity`*, `fishing_max_distance`*? |
| `"projectile_enter_liquid"` | no | `projectile`, `world`, `pos`, `fluid`, `shooter`? |
| `"fishing_hook_state"` | no | `hook`, `world`, `before`, `after`, `player`? |
| `"fishing_hook_progress"` | no | `hook`, `world`, `phase`, `ticks`, `player`? |
| `"thrown_egg_hatch"` | sí | `projectile`, `world`, `item`, `shooter`?, `rolled`, `count`*, `kind`* |
| `"dragon_cloud"` | sí | `world`, `entity`, `source`, `cause`, `radius`, `wait_ticks`, `duration`, `targets`?, `more`? |
| `"projectile_prepare"` | sí | `player`, `hand`, `item`, `ammo`?, `phase`, `power`? |
| `"explosion"` | sí | `world`, `center`, `power`*, `blocks`*, `entities`, `cause`?, `source`?, `actor`?, `entity`?, `uuid`?, `fire`*?, `gone`? |
| `"explosion_blocks"` | sí | `world`, `center`, `power`, `blocks`*, `effect`, `yield`*, `source`, `entity`?, `uuid`?, `actor`?, `gone`? |
| `"entity_target"` | sí | `entity`, `target`*? |
| `"entity_combust"` | sí | `entity`, `seconds`*, `by`?, `why`, `gone`? |
| `"entity_interact"` | sí | `entity`, `world`, `pos`, `how` |
| `"entity_mount"` | sí | `entity`, `vehicle`, `on`, `asked`, `gone`? |
| `"vehicle_damage"` | sí | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `breaks`, `gone`? |
| `"vehicle_move"` | no | `entity`, `world`, `from`, `to`, `from_yaw`, `from_pitch`, `yaw`, `pitch` |
| `"hanging_break"` | sí | `entity`, `cause`, `by`?, `direct`?, `source`?, `item`, `gone`? |
| `"entity_leash"` | sí | `entity`, `holder`?, `player`?, `hand`?, `why` |
| `"entity_tamed"` | sí | `entity`, `owner` |
| `"creeper_charge"` | sí | `entity`, `bolt`? |
| `"entity_knockback"` | sí | `entity`, `by`?, `direct`?, `source`?, `why`, `strength`, `push`*, `gone`? |
| `"item_despawn"` | sí | `entity`, `at` |
| `"item_merge"` | sí | `entity`, `target` |
| `"potion_splash"` | sí | `entity`, `world`, `at`, `hit`?, `pos`?, `face`?, `lingering`, `targets`*, `strengths`*, `hurt`*?, `put_out`*?, `refreshed`*?, `cloud`?, `gone`? |
| `"entity_birth"` | sí | `entity`, `mother`, `father`, `breeder`?, `xp`* |
| `"player_totem"` | no | `player`, `hand`?, `saves`* |
| `"slime_split"` | sí | `body`, `world`, `count`* |
| `"stand_swap"` | sí | `player`, `entity`, `hand`, `slot`, `held`?, `has`? |
| `"entity_air"` | sí | `entity`, `had`, `air`* |
| `"merchant_offer"` | sí | `entity`, `offer`* |
| `"xp_bottle"` | no | `entity`, `hit`?, `pos`?, `face`?, `xp`*, `shows`*, `gone`? |
| `"cloud_apply"` | sí | `entity`, `targets`* |
| `"entity_moved"` | sí | `entity`, `world`, `from`, `to_world`*, `to`* |
| `"portal_touch"` | sí | `entity`, `world`, `pos`, `kind` |
| `"mob_totem"` | no | `entity`, `hand`?, `saves`* |
| `"object_damage"` | sí | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `gone`? |
| `"slime_pieces"` | sí | `body`, `world`, `pieces` |
| `"armor_stand_death"` | sí | `entity`, `source`, `attacker`?, `direct`?, `drops`*, `xp`*, `gone`? |
| `"block_fall"` | sí | `world`, `pos`, `state`, `left` |
| `"player_effect_end"` | no | `player`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `all` |
| `"player_effect_give"` | sí | `player`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `replaces`, `source`?, `current_duration`?, `current_amplifier`?, `current_flags`? |
| `"player_effect_expire"` | sí | `player`, `effect`, `duration`, `amplifier`, `flags` |
| `"portal_use"` | sí | `entity`, `from`, `to`*, `entry`, `kind`?, `at`*?, `search_radius`*?, `creates`*?, `creation_radius`*?, `gateway_exact`?, `gateway_link`?, `gateway_destination`*? |
| `"portal_exit"` | no | `entity`, `from`, `to`, `portal`, `destination`, `before`, `proposed`, `velocity`*? |
| `"entity_act"` | sí | `entity`, `world`, `act`, `other`?, `at`?, `word`*, `amount`*, `was`?, `data`*? |
| `"entity_go"` | sí | `entity`, `world`, `act`, `other`?, `at`?, `amount`* |
| `"piglin_barter"` | sí | `entity`, `world`, `item`, `items`* |
| `"vehicle_meet"` | sí | `entity`, `world`, `other`?, `pos`?, `motion`?, `boards` |
| `"mob_move"` | sí | `entity`, `world`, `from`, `to`*, `from_yaw`, `from_pitch`, `yaw`*, `pitch`* |
| `"mob_pickup"` | sí | `mob`, `entity`, `item`, `remaining`, `takes`* |
| `"mob_effect_end"` | sí | `entity`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `all`, `gone`? |
| `"mob_effect_give"` | sí | `entity`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `replaces`, `current_duration`?, `current_amplifier`?, `current_flags`? |
| `"mob_target"` | sí | `entity`, `target`*?, `was`?, `why`? |
| `"vehicle_tick"` | no | `entity`, `world` |
| `"entity_track"` | sí | `player`, `entity`, `on`, `gone`? |
| `"equipment_change"` | no | `entity`, `world`, `changes` |

`"entity_add"`, `"entity_left"`, `"vehicle_move"` y `"portal_touch"` se disparan al acabar el tick, por lo que ocurrió en él. La entidad de `"entity_left"` ya no está entonces, así que lee `body`. A diferencia de `"entity_coming"`, `"entity_add"` también se dispara para lo que se carga con su chunk o viene de otra dimensión.

En la siguiente barrera de plugins, `"entity_target"` compara el objetivo anterior al primer cambio del turno de la criatura con el actual. Si coinciden, no se dispara. Cancelarlo restaura el objetivo anterior si sigue disponible o lo borra en caso contrario. No puede deshacer un ataque ya realizado.

Lo que hizo el daño puede no estar ya cuando un evento lo nombra: una bola de nieve que dio en algo, una poción que se rompió, una TNT que estalló. Entonces las llamadas no encuentran nada para su handle, así que lee en `gone` lo que era.

`"player_lunge"` se dispara cuando la lanza de un jugador está a punto de empujarlo, después de lo que hizo la estocada en sí y antes de que se desgaste, le dé hambre o suene. Una estocada que no empuja a nadie, como con poca comida, no lo dispara, y la de un mob tampoco.

`"entity_air"`, `"vehicle_move"`, `"portal_touch"` y `"player_exhaustion"` pueden dispararse en cada tick por cada entidad a la que afectan. Haz que estos manejadores sean rápidos.

`"entity_go"`, `"mob_move"`, `"vehicle_meet"` y `"vehicle_tick"` pueden dispararse en cada tick por cada criatura o vehículo que haya, así que suscríbete solo donde los necesites. Todos menos el primero se disparan al acabar el tick, igual que `"entity_track"`, `"equipment_change"` y `"player_statistic"`. Cancelar uno de estos deshace lo que ocurrió, o cuenta a partir del tick siguiente.

`"entity_act"` cubre lo que hacen criaturas, jugadores y otras entidades y que no tiene un evento propio. `act` dice qué hacen, y los demás campos dependen de ello. Los campos marcados con `*` en esta tabla se pueden cambiar.

| `act` | Qué ocurre | Campos |
| --- | --- | --- |
| `fall_in_love` | Un jugador da de comer a un animal, y este queda listo para criar. | `other`: el jugador. `amount`*: durante cuántos ticks. |
| `fertilize_egg` | Una tortuga, una rana o un sniffer se aparea y va a poner huevos. | `other`: su pareja. `amount`*: la experiencia que da. `data`: `breeder`, el UUID del jugador que le dio de comer. |
| `go_home` | Una tortuga sale hacia la playa donde pone los huevos. | |
| `dig` | Una tortuga empieza a cavar un nido. | `at`: dónde. |
| `lay_eggs` | Una tortuga pone sus huevos. | `at`: dónde. `amount`*: cuántos. |
| `regrow_wool` | Una oveja que comió hierba recupera la lana. | |
| `dye` | Un jugador tiñe una oveja o el collar de una mascota. | `other`: el jugador. `word`*: el color. |
| `sit_down`, `stand_up` | Una mascota, un zorro o un panda se sienta o se levanta. | |
| `tell_death` | Murió una mascota, y su dueño está a punto de saberlo. | `other`: el dueño. `data`*: `message`, lo que se le dice. |
| `enter_block` | Una abeja entra en su colmena. | `at`: la colmena. |
| `change_career` | Un aldeano consigue una profesión o la pierde. | `word`*: la profesión, `minecraft:none` si la pierde. |
| `restock_trade` | Un aldeano repone un intercambio. | `data`: el intercambio. |
| `get_angry` | Un piglin zombificado se enfada. | `other`: con quién. `amount`*: durante cuántos ticks. |
| `fall_asleep`, `wake_up` | Un murciélago se duerme o se despierta. | |
| `shiver`, `warm_up` | Un lavagante se enfría o entra en calor. | |
| `ready_potion`, `drink_potion` | Una bruja saca una poción o se la ha bebido. | `data`*: la poción. |
| `throw_potion` | Una bruja lanza una poción. | `other`: a quién. `data`*: la poción. |
| `notice_stare` | Un enderman comprueba si un jugador lo mira fijamente. | `other`: el jugador. `amount`*: 1 si le molesta, si no 0. |
| `escape` | Un enderman se ha teletransportado por sí mismo. | `at`: dónde estaba. `word`: por qué, uno de `runaway`, `stare`, `indirect` y `critical_hit`. |
| `cast_spell` | Un evocador o un ilusionista lanza un hechizo. | `word`: el hechizo. |
| `ignite` | Un jugador enciende un creeper. | `other`: el jugador. `amount`*: cuántos ticks faltan para que explote. |
| `puff` | Un pez globo se infla o se desinfla. | `amount`: cuánto, de 0 a 2. `was`: cuánto antes. |
| `choose_container` | Un gólem de cobre elige un contenedor al que ir. | `at`: el contenedor. |
| `judge_item` | Un gólem de cobre comprueba si su objeto va en un contenedor. | `at`: el contenedor. `data`: el objeto. `word`*: `yes` o `no`. |
| `suspect` | Cambia el enfado de un warden con alguien. | `other`: con quién. `amount`*: cuánto se enfada. `was`: cuánto antes. |
| `appear` | Un guardián anciano aparece en la pantalla de un jugador. | `other`: el jugador. |
| `spring_trap` | Salta la trampa de un caballo esqueleto. | |
| `phase` | El enderdragón pasa a otra fase. | `amount`*: el número de la fase. `was`: el de la anterior. |
| `load_crossbow` | Una criatura o un jugador ha cargado una ballesta. | `word`: `mainhand` u `offhand`. `amount`*: con 0 conserva la munición. `data`: la ballesta. |
| `pose` | Una criatura o un jugador ha cambiado de postura. No se puede cancelar. | `word`: la postura. `amount`: su número. `was`: el de la anterior. |
| `stick_arrows` | Cambia el número de flechas clavadas en una criatura o un jugador. | `amount`*: cuántas. `was`: cuántas antes. |
| `damage_item` | Algo que lleva puesto una criatura se desgasta. | `word`: la ranura. `amount`*: cuánto. `data`: el objeto. |
| `ride_jump` | Un caballo o un camello salta con su jinete. | `other`: el jinete. `amount`: con cuánta fuerza. |
| `merge_orb` | Un orbe de experiencia absorbe otro. | `other`: el otro orbe. |
| `explode` | Explota un cohete de fuegos artificiales. | `at`: dónde. |
| `name` | Un jugador pone nombre a una entidad con una etiqueta. | `other`: la entidad. `data`*: `name`. `amount`*: con 0 puede desaparecer igualmente. |
| `lock_age` | Un jugador impide que una cría crezca, o la deja crecer de nuevo. | `other`: el animal. `amount`: 1 o 0. `word`: la mano. `data`: el objeto. |
| `change_frame` | Un jugador pone algo en un marco, lo gira o lo saca. | `other`: el marco. `word`: `place`, `rotate` o `remove`. `data`*: el objeto. |
| `smash` | Un jugador golpea a una entidad con una maza tras caer. | `other`: la entidad. `amount`*: 1 si es un ataque aplastante, si no 0. `data`: la maza. |
| `lower_shield` | Un golpe inutiliza el escudo de un jugador. | `other`: quién golpeó. `amount`*: durante cuántos ticks. |
| `ready_arrow` | Un arco o una ballesta elige una flecha que lleva el jugador. | `data`: la flecha. Cancelar pasa a la siguiente. |
| `reset_cooldown` | El ataque de un jugador vuelve a cargarse tras un golpe. | `other`: a quién golpeó. `amount`: cuánto estaba cargado, de 0 a 1. |
| `wait_for_xp` | Un jugador espera antes de recoger otro orbe. | `amount`*: cuántos ticks. |
| `spectate`, `stop_spectating` | Un espectador empieza o deja de mirar por los ojos de una entidad. | `other`: la entidad. |

`"entity_go"` es lo mismo para cómo se mueven las criaturas. `act` es `find_path` (`at` es adónde lleva, `other` a quién persigue), `jump`, o lo que hace un slime: `wander`, `swim`, `chase` (`other` es a quién) y `turn` (`amount`* es la dirección en grados).

Las criaturas preguntan algunas de estas cosas una y otra vez, como una mirada, un hechizo o el camino de un slime. Entonces la respuesta cuenta a partir de su tick siguiente.

`"entity_coming"` se dispara cuando una entidad llega a un mundo, antes de que la vea ningún jugador y a tiempo de cambiarla mediante su identificador. Cancelarlo la deja fuera. En ese caso, una criatura que iba a convertirse en otra se queda como está, y el objeto usado para colocar o lanzar la entidad no se gasta. Pon `spends` en false para que el jugador conserve lo que lanza. Lo que se guarda o se genera con su chunk o viene de otra dimensión no lo dispara. Lo que la llamada de un plugin genera en el momento lo dispara cuando la llamada ha terminado. Entonces ya está en el mundo, y cancelarlo lo saca de él.

`"mob_target"`, `"mob_pickup"`, `"entity_combust"`, `"entity_interact"`, `"creeper_charge"`, `"vehicle_damage"` y `"hanging_break"` se disparan antes de que ocurra, así que cancelarlos lo deja todo como está. Lo mismo puede volver enseguida: una criatura que está en el fuego arde más tiempo en cada tick, y una que no puede tener un objetivo vuelve a buscar otro. Un jugador pasa un segundo en el fuego antes de arder, y `"entity_combust"` solo se dispara a partir de entonces. Haz que estos manejadores sean rápidos.

`"entity_mount"` y `"entity_leash"` se disparan tanto al empezar como al terminar. Si impides que un jinete se baje, tampoco se teletransporta. Un jugador que muere se baja al volver. Una criatura que muere, un jinete cuyo vehículo ya no está y una correa demasiado estirada se sueltan diga lo que diga un manejador.

`"entity_knockback"` se dispara antes de que un golpe o una explosión empuje a una criatura o a un jugador. Un golpe puede empujar dos veces, una por sí mismo y otra por correr o por un encantamiento, y lo dispara cada vez. Asigna `push` para cambiar lo que se suma a su movimiento.

`"entity_damage"` se dispara cuando un jugador o una criatura está a punto de recibir daño. No es inmune al golpe, y su escudo, su armadura y su enfriamiento de daño aún no han hecho nada. Si lo cancelas, es como si el golpe nunca hubiera llegado: sin daño, empujón, sonido ni enfriamiento. `amount` es el daño del golpe antes del escudo y la armadura. `knockback` es el empujón que acompaña al daño, 0.4 o 0, sin el empujón extra de un esprint, un encantamiento o una explosión. En ambos, indica un número finito, como mínimo 0. `guards` es lo que su escudo, su armadura, sus efectos y sus encantamientos quitarán de `amount`. Indica `final` para que se quite exactamente esa cantidad. Un golpe que el enfriamiento ignora no lo dispara, así que estar en lava no lo dispara en cada tick. Con un golpe más fuerte durante el enfriamiento, `amount` es solo lo que supera al golpe anterior. Los golpes siguientes se miden con el golpe tal como llegó, haga lo que haga un manejador. El daño que un plugin causa con `entity_damage` también lo dispara, y también el que causa una [instancia live](live-instance.md), salvo para el propio plugin de esa instancia. `/kill` y el vacío también lo disparan, así que un manejador que cancela todos los golpes también los detiene. `attacker` es la entidad que causó el golpe, como el arquero en el caso de una flecha, y los manejadores pueden leerla. Una flecha que nadie disparó es su propio `attacker`. El campo falta cuando nada causó el golpe o cuando quien lo causó ya no existe. Si un plugin reclama `invulnerability`, un golpe a un jugador lo dispara también durante el enfriamiento, porque la reclamación decide después. No lo disparan los soportes para armaduras, las barcas, las vagonetas, las entidades colgantes, los cristales del End, los objetos ni las entidades personalizadas. Una entidad personalizada tiene su propio [callback `hurt`](registries.md). Para cambiar la armadura, los escudos o el enfriamiento, reclama el [proveedor `"combat"`](providers.md#combat).

Un golpe de `entity_damage_with` incluye también `context_owner`, el ID del plugin fijado por el servidor, y `context`, su compuesto NBT. Todos los oyentes pueden leerlos. No se pueden cambiar ni se transfieren a otro golpe.

`"entity_death"` se dispara cuando una criatura está a punto de morir. `killer` es el jugador que la hirió en los últimos 100 ticks, y `weapon`, lo que ese jugador tenía en la mano cuando murió la criatura. `source`, `attacker` y `direct` se leen como en `"player_death"`. Cambiar `drops` y `xp` cambia lo que cae. El servidor puede enviar su propio mensaje de muerte, como el que recibe el dueño de una mascota, antes o después de este evento, así que no cuentes con el orden. La muerte de un jugador dispara `"player_death"` en su lugar. Cancelarlo mantiene viva a la criatura con `revive` de salud y no cae nada, pero a quien la mató ya se le ha atribuido la baja y un asaltante ya ha dejado su invasión. `sound` es lo que se oye de la muerte, y no se oye nada si la cancelas. Antes de una muerte, `"player_totem"` o `"mob_totem"` pregunta si la evita un tótem de la inmortalidad. Pon `saves` a true para salvarlos sin tener uno. Solo puede cancelarlo un plugin con `api_version` 1.193 o posterior, o uno hecho a partir de uno de Java. Los demás reciben `denied`.

Dos pares de eventos avisan de lo que llega y se va:

- `"entity_spawn"`: algo nuevo está a punto de llegar y aún no está. Úsalo para impedir que aparezca.
- `"entity_coming"`: el mismo momento, pero puedes usar la entidad como cualquier otra y sabes quién la colocó, la lanzó o la soltó. Úsalo si lo necesitas.
- `"entity_remove"`: algo se ha ido para siempre. Úsalo para limpiar lo que guardabas de una entidad.
- `"entity_left"`: algo ha dejado su mundo de cualquier forma, también al descargarse o al pasar a otro mundo, con sus datos guardados. Úsalo si guardas algo por cada entidad cargada.

`"player_natural_spawning"` se ejecuta en `RegionCtx` como máximo una vez por tick para cada jugador que no sea espectador, antes de la aparición natural y solo si algún tipo de criatura está por debajo de su límite. Asigna a `radius` un entero de 0 a 8 (por defecto, 8). Un grupo puede comenzar en un chunk apto si su centro está a menos de `16 * radius` bloques en horizontal de al menos un participante. Cancelar o asignar cero solo excluye la contribución de ese jugador durante ese tick. Los grupos pueden cruzar el límite. Se mantienen los límites de criaturas, las distancias mínimas a los jugadores, el tiempo habitado, los generadores especiales y los bloques generadores. Lee `radius` en lugar de suponer que vale 8, ya que una versión posterior puede partir de otro valor. Un manejador que falla, o que el servidor omite porque el plugin ha agotado su tiempo, deja el radio como lo dejaron los manejadores anteriores. No se consulta a un jugador que se está desconectando, que cuenta con el radio por defecto.

`"entity_construct"` se dispara para los gólems de nieve, hierro y cobre y los withers cuando las protecciones permiten modificar el patrón. Lee `entity` con `entity_snapshot`. Cada posición de `blocks` corresponde al identificador de estado en tiempo de ejecución con el mismo índice en `states`. La lista recorre cada columna de arriba abajo, incluidos los espacios que deben ser aire. Las posiciones de otra región no conceden acceso adicional. Cancelar conserva los bloques y omite `"entity_spawn"`. De lo contrario, ese evento aún puede rechazar la misma entidad antes de eliminar ningún bloque. Durante el evento, la entidad nueva solo se puede leer con `entity_snapshot`. Las llamadas que la cambian, leen su NBT o la buscan en una caja devuelven `unsupported`. Si una llamada de una instancia live completa el patrón, el evento no se dispara.

`"entity_spawn"` se dispara antes de que una entidad llegue a un mundo, sea cual sea su origen: una criatura, un objeto que cae, una flecha, una barca, un bloque que cae o un rayo. `reason` es un [`SpawnReason`](api/types.md#spawnreason). La entidad aún no está allí: solo los manejadores del evento pueden leerla, con `entity_snapshot`, y `entities_in_box` no la encuentra. Pueden cambiarla como a cualquier otra, y eso se hace cuando ya está. Para un bloque que cae, la TNT, un gólem o un wither, `entities_in_box` devuelve `unsupported`. Una montura y su jinete disparan uno cada uno. No lo disparan los jugadores, lo que vuelve con un chunk guardado o con un jugador, ni lo que pasa por un portal. Tampoco se dispara durante una llamada de una [instancia live](live-instance.md) ni para un chunk que carga la llamada de un plugin.

Desde 1.114 puedes leer el campo opcional `orb_source` con `let source: u32? = e.get("orb_source")`. Este valor de solo lectura de tipo [`OrbSource`](api/types.md#orbsource) indica si un nuevo orbe de experiencia procede de una botella (`bottle`), un intercambio (`trade`), la cría de animales (`breeding`) o una captura al pescar (`fishing`). `reason` no cambia. El campo se omite en los demás casos, incluidos los orbes invocados y las recompensas de origen desconocido. Cancelar impide que aparezca solo ese orbe. Si la recompensa se suma directamente a un orbe existente, no se dispara el evento de aparición. Versiones posteriores pueden añadir orígenes e incluir el campo en más orbes, como los de muertes y bloques minados. Si falta o no conoces el valor, trátalo como desconocido.

Si lo cancelas, la entidad no llega. Lo que la trajo no se devuelve: el huevo, la barca o la flecha se gastan, los padres ya se han reproducido, un generador espera su tiempo habitual, y un objeto o su experiencia se pierden. Para cambiar lo que cae, usa `"item_drop"` y los `drops` de `"block_break"` y `"entity_death"`. Aquello de lo que saldría la entidad se queda: una criatura a punto de convertirse en otra sigue como está y empieza su espera de nuevo, y los bloques de un bloque que cae, de la TNT, de un gólem o de un wither se quedan donde están. `/summon` falla. La TNT `unstable` que rompe un jugador desaparece igualmente, un piglin suelta de todos modos lo que lleva, y un asaltante rechazado cuenta como derrotado.

Desde la versión 1.91, `"entity_spawn"` incluye `parent` cuando se duplica un shulker. Es posible que versiones posteriores lo incluyan en otras apariciones, así que comprueba el tipo de la entidad. El nuevo shulker conserva el motivo `breeding`. Si cancelas, el original permanece en el destino del teletransporte. Para consultar sus datos sigues necesitando acceso a su región.

`"entity_tame"`, `"entity_breed"`, `"entity_shear"` y `"entity_convert"` (1.184) preguntan antes de que una criatura tenga dueño, tenga una cría, pierda algo por unas tijeras o se convierta en otra. Vanilla ya lo ha decidido y todavía no se ha hecho nada. No se puede cambiar ningún campo. Al cancelar queda esto:

- `"entity_tame"`: un intento fallido. La comida se gasta, y un caballo montado tira al jugador.
- `"entity_breed"`: ni cría, ni huevo, ni experiencia, ni progreso. Los animales dejan de estar en celo y se les puede alimentar de nuevo enseguida. Los aldeanos actúan como si no hubiera una cama libre.
- `"entity_shear"`: la criatura y las tijeras como estaban. Un dispensador suena como cuando falla.
- `"entity_convert"`: la criatura como está. Una espera que se agotó, como la de un zombi bajo el agua, vuelve a empezar completa. Un aldeano al que mata un zombi muere, y un rayo daña a un cerdo o a un aldeano.

La acción también se descarta si un manejador elimina o mueve a la criatura o al otro progenitor, o cambia su equipo. Cuando un jugador da de comer o esquila, ocurre lo mismo con el objeto en su mano, la ranura seleccionada de la barra de acceso rápido, el menú, el mundo, el modo de juego y la posición, y entonces la comida se conserva. Esos dos casos usan el presupuesto del cliente, y cuentan como cancelados si por eso se omite tu manejador. La cría o la nueva criatura pasa después por `"entity_spawn"`. Si solo se cancela ese, los padres quedan como si la hubieran tenido. Una champivaca dispara `"entity_shear"` y después `"entity_convert"` antes de que caiga nada. Lo que hacen los propios plugins no dispara ninguno.

`"phantom_spawn"` (1.91) consulta por cada miembro de un grupo generado por insomnio antes de crear el primero. `player` identifica al jugador que lleva tiempo sin dormir. Todos los miembros comparten `pos`. `index` empieza en cero y `count` conserva el tamaño original del grupo. Cancela para omitir un miembro. Si además pones `abort_group` en `true`, se omite el resto de ese grupo. Los demás jugadores conservan su turno. Cada fantasma creado sigue pasando por `"entity_spawn"` con el motivo `natural`. Si un proveedor `spawning` responde por `minecraft:phantom`, crea su propio grupo y `"phantom_spawn"` no se ejecuta.

Una entidad que genera un manejador también dispara el evento. Lo que los manejadores de cualquier evento pidan a causa de ella espera al siguiente tick, que hace como mucho 256 de esas apariciones en cada mundo, así que los manejadores que generan algo por cada aparición no retienen un tick. Después de 16 seguidas, o con 4096 en espera, el resto se omite y se registra. Lo que ocurre por sí solo en un tick posterior cuenta de nuevo, como la arena que cae, y también lo que genera un manejador de `"entity_remove"`, así que limítalo tú.

`"entity_remove"` se dispara cuando una entidad ha desaparecido para siempre. `reason` es `killed` si la mataron, también con `/kill`, y `discarded` para todo lo demás, como una criatura que desaparece por sí sola, un objeto recogido o una criatura que se convirtió en otra. Se dispara después de los turnos de las criaturas de ese tick, y solo sus manejadores pueden leer aún la entidad, tal como era al irse. No lo disparan los jugadores, lo que se descarga con su chunk o con su jugador, ni lo que pasa por un portal.

`"explosion"` se dispara antes de que una explosión rompa bloques y dañe entidades. Quita bloques de `blocks` para salvarlos; los que añadas se ignoran. Al cambiar `power` se vuelven a calcular los bloques, y entonces `blocks` se ignora. Cancelarlo lo detiene todo, también el sonido. Si una explosión rompe tantos bloques que el evento no cabe en 1 MiB, o en el límite de 2 MiB del decodificador NBT, no se produce mientras algún plugin escuche. `cause` usa los números de [`world_guards_set`](api/world.md#world_guards_set), que mantiene las explosiones fuera de un lugar sin llamar al plugin.

`"falling_block_land"` se dispara cuando un bloque que cae se asienta, o se convierte en un objeto si `dropped` es verdadero. `state` es el bloque que cayó. La entidad que cae todavía se puede leer en el manejador. Un aterrizaje aplazado a un tick posterior o un bloque que cayó durante demasiado tiempo no lo disparan.

En la siguiente barrera, `player_action` comunica acciones realizadas en orden, hasta 64 por jugador. Para impedirlas, cancela la interacción original. El ID de destino es temporal y local al mundo. Puede haber pérdidas por recarga, muerte, viaje, desconexión o límites de ejecución. Evita duplicar recompensas. Usa `item_triggers.Filter.Action` para filtrar las claves. Cada proyectil y cada pila de botín de pesca cuentan por separado.

- `sprint_start`, `sprint_stop`, `sneak_start`, `sneak_stop`, `swim_start`, `swim_stop`, `glide_start`, `glide_stop`, `jump`, `mount`, `dismount`
- `projectile_release`, `riptide`, `shield_block`, `shield_push`, `shield_break`, `shield_disable`
- `fishing_cast`, `fishing_empty`, `fishing_ground`, `fishing_hook_item`, `fishing_hook_entity`, `fishing_loot`, `fishing_no_loot`
- `bucket_fill`, `bucket_empty`, `bucket_capture`, `bucket_milk`, `bucket_evaporate`, `plate_press`, `fertilize`, `brush_complete`, `mending`

Usa `block_placed` para identificar el bloque principal tras colocarlo con éxito. El estado puede diferir del objeto. `piston_committed` comunica orígenes, destinos y estados en listas paralelas al comenzar el movimiento. Usa `block_instances.Blocks` para mover los registros juntos y confirmarlos tras comprobar el destino. Invalídalos al retirar el bloque, descargar la zona, cambiar de responsable o perder eventos. La caché no prueba la propiedad si se reemplaza el bloque por otro idéntico.

Usa `BlockIdentity` para guardar un número de serie en una entidad de bloque propia. Es preferible desactivar la sincronización del tipo. Tras `initialize`, compruébalo con `read` en otra llamada. Al sustituir el bloque normalmente se pierde el número. Una copia o un comando pueden restaurarlo. Verifica la propiedad por separado.

Para guardar el progreso, configura `progression.Track` con una clave estable y umbrales acumulados crecientes. Pasa la revisión de `read` a `change`. Se rechazan las revisiones repetidas y los gastos superiores al saldo. `unlocked` solo señala niveles nuevos. Evita duplicar recompensas externas al reintentar.

`"entity_heal"` se dispara cuando un jugador herido o una criatura herida está a punto de recuperar salud. `reason` vale `eating` por la comida, la saturación y lo que un jugador da a una criatura, como el lingote a un gólem de hierro, `peaceful` por la dificultad Pacífico, `regen` por Regeneración y por una criatura que se cura sola, como un Wither, un allay, un caballo o un ghast feliz, `magic` por la curación instantánea o `wither` cuando un cráneo de Wither que ha lanzado mata a algo. En `amount`, indica un número finito de puntos de salud, como mínimo 0. La salud no supera el máximo. Cancelar solo impide la curación: la bebida o la comida se gasta igualmente y la curación natural sigue consumiendo saturación o comida. Los cambios que pide un manejador se aplican al terminar el paso actual. No se dispara con las llamadas de un plugin a `entity_heal` ni con jugadores y criaturas que tienen toda la salud. Tampoco lo disparan los soportes para armaduras ni un dragón del End al que curan sus cristales. La acción `heal` sí lo dispara para los demás plugins, con `plugin` como `reason` si el plugin no indica ninguno.

Desde la versión 1.111, `e.get<u32>("source")` devuelve el valor de solo lectura `HealSource`. Cuando `reason` vale `regen`, distingue el efecto de regeneración (`regeneration`), una criatura que se cura por sí sola (`passive`) y un wither que aparece (`wither_spawn`). Para `eating`, `food` indica que el jugador recupera salud e `interaction` que alimenta o repara a una criatura. Los servidores anteriores omiten `source`. Versiones posteriores pueden añadir otros valores, así que guíate por `reason` con los que no conozcas.

`"entity_land"` se ejecuta una vez por caída de distancia positiva antes de que reaccione el bloque, incluso si es personalizado. Cambia `distance` para ajustar la distancia usada por el bloque y el daño de caída. Con cero el bloque aún puede reaccionar. Cancela para evitar la reacción y el daño. El aterrizaje, el movimiento, el polvo y la vibración del suelo se mantienen. Un pasajero que solo comparte el daño no genera otro evento. Los demás cambios que pide el manejador se aplican después del aterrizaje, así que cancela para evitar la reacción. El manejador no puede leer el NBT de un mob: `entity_nbt_read` devuelve `unsupported`. Sin un filtro de entidades recibe todos los tipos de seres vivos. Cualquier tipo de mob que reciba mantiene a los mobs en el hilo principal del servidor, así que indica solo los tipos que necesites. Un filtro solo con jugadores no tiene coste para los mobs.

`"mob_block_contact"` se ejecuta antes de que un bloque de vanilla actúe sobre un mob, incluso si es inmune. Abarca el fuego, las hogueras encendidas, los cactus, los calderos con contenido, las telarañas, la nieve en polvo, los bloques de miel, las columnas de burbujas, los arbustos de bayas dulces, las rosas del Wither y las flores de ojos. En versiones posteriores podrían añadirse más bloques a la lista.

El servidor dispara el evento bloque por bloque. Si el primer cactus mata al mob, el evento no se dispara para el siguiente cactus. Cancela para omitir el efecto de ese bloque en esta pasada. Si un cerdo toca dos fuegos y cancelas uno, el otro aún puede quemarlo. Un pistón puede hacer que vuelva a pasar por el mismo bloque en un tick.

Si el servidor omite un manejador porque el plugin ha agotado su presupuesto, el bloque sigue surtiendo efecto salvo que otro manejador cancele el evento. Los fluidos, el reinicio de la distancia de caída, los aterrizajes, las señales y los portales siguen sus propias reglas.

`filter` selecciona al mob. Solo los tipos que coinciden requieren el hilo principal del servidor para este evento. Basta con que un plugin se suscriba sin filtro para que el servidor procese a todos los mobs en el hilo principal. Lee la instantánea con `entity_snapshot`. Durante el turno, `entity_nbt_read` devuelve `unsupported` y los demás cambios esperan al final del turno.

`"projectile_hit"` se dispara cuando una flecha, un tridente, un objeto lanzado, una bola de fuego, una carga de viento, un proyectil de shulker, un escupitajo de llama, un anzuelo o un cohete de fuegos artificiales alcanza una entidad o un bloque, antes de que tenga ningún efecto. `entity` es lo que alcanzó, que puede ser un jugador; en el caso del enderdragón es el propio dragón, sea cual sea la parte alcanzada. Si no, `pos` es el bloque. Al cancelar un impacto en una entidad, el proyectil sigue volando y ya no vuelve a chocar con ella. Al cancelar un impacto en un bloque, el bloque queda como estaba. Un objeto lanzado, una bola de fuego, un proyectil de shulker o un escupitajo desaparece entonces sin su efecto; una flecha, un tridente o un anzuelo se detiene allí de todos modos, y un cohete sigue volando. Si lo cancela un plugin hecho para Paper, como uno convertido, solo el bloque queda como estaba, y el proyectil tiene su efecto de siempre. Una flecha que alcanza varias entidades dispara el evento por cada una. Un anzuelo apoyado en un bloque o un cohete que empuja contra uno lo dispara en cada tick. El borde del mundo no lo dispara. Lo que un manejador cambia en el mundo se aplica después del impacto. Lo que un plugin hecho para Paper hace ahí con entidades y jugadores ocurre antes del impacto, así que una entidad que quita no sufre daño. Lo que hace con el proyectil se aplica después.

`"dragon_cloud"` (1.133) El aliento del dragón o una bola de fuego de dragón está a punto de crear una nube. Cancelar impide que se forme y, si se trata de una bola de fuego, evita el efecto visual del impacto. El evento `entity_spawn` aún puede rechazar la nube después. En la región de la nube, consulta el centro de `entity` con `entity_snapshot`. Si `cause` es `breath`, `source` es el dragón posado. Para `fireball`, compara `source` con `projectile` en `"projectile_hit"`. El impacto ya ocurrió y la bola de fuego puede haber desaparecido. Cancelar la nube mantiene tanto el impacto como la eliminación de la bola de fuego.

Solo una bola de fuego informa de `targets`. La lista contiene hasta 1024 candidatos al centro en orden de búsqueda y puede estar vacía. El primero a menos de cuatro bloques determina el centro, incluso cuando `more` indica que la lista está incompleta. Los identificadores no dan acceso a otras regiones. La nube aplica sus efectos más tarde.

`"projectile_enter_liquid"` indica que uno de los proyectiles de `"projectile_hit"` ha entrado en agua o lava. Busca el mismo `projectile` en `"projectile_fired"` para identificar el objeto usado. Llega antes que un impacto al final del mismo movimiento, pero el anzuelo y el escupitajo de llama impactan primero. Un anzuelo que flota no lo vuelve a disparar, ni tampoco un proyectil que solo sigue a aquello a lo que está unido. No se avisa de un proyectil que ya no existe, como un cohete que estalló en el mismo tick. Lo que un manejador cambia en el mundo se aplica después del impacto. La llamada se omite si a los plugins no les queda tiempo en ese tick.

`"fishing_hook_state"` se ejecuta en la región del anzuelo justo antes del cambio de estado. Relaciona `hook` con `projectile` de `"projectile_fired"`. Lee `before` y `after` como `FishingHookState`. El anzuelo en vuelo (`flying`) pasa a `hooked` al engancharse a una entidad o a `bobbing` al llegar al agua. Si se suelta de la entidad, vuelve a volar. `player` solo está presente si el jugador que pesca sigue en ese mundo. Lanzar el anzuelo, recoger el sedal y seguir flotando no generan avisos. Todos los campos son de solo lectura y el cambio no se puede cancelar. La llamada se omite si a los plugins no les queda tiempo en ese tick, y el cambio no se vuelve a avisar.

`"fishing_hook_progress"` informa de un cambio mientras `hook` flota. Lee `phase` como `FishingHookProgress`. En `lured` se acerca un pez, en `bite` el jugador puede recoger el sedal y en `missed` el pez se ha escapado. `ticks` es el nuevo contador, de 20 a 80 en `lured`, de 20 a 40 en `bite` y cero en `missed`. La lluvia y los bloques que tapan el cielo pueden cambiar el ritmo de acercamiento. Los contadores se detienen fuera del agua. La región del anzuelo recibe un aviso de solo lectura por cambio, con `player` solo si quien pesca sigue en ese mundo. Recoger el sedal o retirar el anzuelo no provoca `missed`. Versiones posteriores pueden añadir fases, así que ignora los valores que no conozcas.

`"thrown_egg_hatch"` (API 1.127) se dispara una vez después de que un huevo lanzado impacte, también si sale de un dispensador o si el sorteo dio cero. No se dispara si se cancela el impacto o si un bloque absorbe el huevo. No incluye los huevos que eclosionan como bloques, como los de tortuga y los de sniffer. Llama a `entity_snapshot` con `projectile` para leer el huevo en el momento del impacto. `shooter` puede faltar. `rolled` es cuántos pollos salieron en el sorteo, de 0 a 4. Con `world_write` puedes fijar `count` entre 0 y 4, también si el sorteo dio cero, y `kind` en un tipo de mob que se pueda invocar allí. Los mobs son crías si su tipo tiene edad. Cancelar impide todos los nacimientos. Cada mob sigue necesitando espacio y pasa por `"entity_spawn"` con `SPAWN_REASON_OTHER` como `reason`.

Cancela `"projectile_prepare"` para detener toda la salva antes de que se gasten munición o durabilidad. Si el servidor omite una comprobación a la que se ha suscrito un plugin, también rechaza el uso. En una ballesta, `phase` vale `load` antes de tomar la munición y `launch` antes de disparar. Los demás proyectiles usan `launch`. Si cancelas `launch`, la ballesta sigue cargada. Solo los arcos indican la potencia del disparo en `power`, de 0,1 a 1. El ojo de ender consulta antes de buscar una fortaleza, aunque luego no encuentre ninguna. Recoger el sedal y usar Propulsión acuática omiten este evento.

`"projectile_fired"` informa de cada proyectil que el mundo acepta antes de los encantamientos de aparición. Compara `projectile` en `"projectile_hit"`. Ambos eventos solo se aplican a usos de jugadores, incluidos los tridentes arrojados, los cohetes lanzados a mano y los ojos de ender.

Todos los proyectiles de la salva comparten un número positivo `shot` en la conexión actual del jugador. `index` empieza en 0, incluso en un disparo individual. Los proyectiles cancelados o rechazados dejan huecos. El aviso puede omitirse si se agota el presupuesto del jugador o si el evento es demasiado grande. No lo uses para contar munición.

Ambos eventos indican la mano en `hand` y la pila completa antes del uso en `item`, con los datos personalizados y toda la carga de la ballesta. Si el jugador lanza un objeto, se trata del que tenía en la mano. Cuando se incluye, `ammo` contiene la pila elegida antes de extraer munición, el primer proyectil cargado antes de disparar la ballesta o la flecha o el cohete que salió disparado. Usa `Filter.Weapon` para el objeto en la mano y `Filter.Stack` para la munición aparte. En ambos manejadores, `inventory_set` sobre el inventario del jugador devuelve `STATUS_CONFLICT`. Esto también se aplica a los servicios y eventos personalizados que invoque cualquiera de los dos manejadores.

`"projectile_launch"` se dispara antes de que un jugador lance una flecha, un cohete con ballesta, una poción arrojadiza, una perla de ender, una bola de nieve, una bola de hielo, un huevo, un frasco de experiencia, una carga de viento o un anzuelo. Puedes cancelar cada disparo por separado. Al cancelarlo, se impide que aparezca el proyectil y se omiten los efectos de encantamientos que se activan al aparecer. El uso del objeto sigue contando, incluidos el consumo del objeto y el desgaste del arma. Con un arco o una ballesta, `"entity_shoot"` va primero. Si cancelas ese evento, el proyectil no sale y el arma no se desgasta, y no le siguen ni `"projectile_launch"` ni `"projectile_fired"`.

Al lanzar una caña, `fishing_max_distance` indica lo más lejos que puede estar el anzuelo de su dueño, en bloques. Empieza en 32. Un handler solo puede cambiarlo al lanzar la caña, a un valor mayor que 0 y de hasta 512, y no puede borrarlo. Justo en el límite el anzuelo sigue sujeto. La distancia se vuelve a comprobar en el siguiente tick o al recoger el sedal. Los clientes solo muestran un anzuelo a unos 64 bloques del jugador como máximo, y el sedal se acaba cuando se descarga el chunk del anzuelo. Para un sedal más largo, mantén ese chunk cargado.

`shooter` es el identificador del jugador como entidad. El identificador `projectile` no tiene instantánea hasta que la entidad entra en el mundo. El anzuelo no tiene `item`. Se puede cambiar `velocity`, en bloques por tick, con cada componente entre -10 y 10, y desde la API 1.78 también `fishing_max_distance`. Los tridentes lanzados, los ojos de ender, los disparos de criaturas, los dispensadores, los cohetes usados a mano, las invocaciones, los traslados y las cargas de entidades no disparan este evento.

Se aplican los presupuestos de tiempo habituales por cliente. Si se agotan y se omite un manejador que podría cancelar el disparo, el servidor puede impedir el lanzamiento. El uso del objeto sigue contando. Durante este evento, `inventory_set` devuelve `STATUS_CONFLICT` para el inventario del jugador del evento. Programa los cambios de inventario para después de la acción.

`"portal_use"` se dispara una vez cuando un jugador u otra entidad está a punto de atravesar un portal del Nether, un portal del End o una puerta de enlace del End, o cuando un jugador hace clic en uno en modo espectador. Ocurre antes de construir la salida, así que al cancelarlo no se crea ningún portal, plataforma del End ni salida de la puerta de enlace. Tras cancelarlo, un jugador que entró caminando debe salir del portal y esperar 10 ticks para volver a intentarlo. Las demás entidades deben quedarse fuera 300 ticks; las barcas, las vagonetas y los mobs que monta un jugador, 10, y los proyectiles, 2. Lo que monta una entidad viaja con ella sin un evento propio, también los jugadores. Para enviar al jugador a otro lugar, cancela y llama a `player_teleport`, que pone fin al viaje. Para otra entidad, cancela y llama a `entity_teleport`. Usa `"player_teleport"` con la causa `portal` si necesitas la salida exacta. No lo disparan los créditos finales ni los viajes que bloquea la regla `allow_entering_nether_using_portals`.

Un controlador también puede cambiar `to` y `at` cuando un jugador u otra entidad cruza un portal del Nether, y cuando un jugador cruza uno del End. Un portal del Nether busca entonces allí una salida, y uno del End lleva al jugador a ese lugar exacto. En los demás casos el cambio devuelve `denied`. A una entidad que no sea un jugador no se la puede llevar dentro del mundo en el que está, y se queda donde está.

Desde la API 1.115, `entry` (un `BlockPos`) es el bloque del portal en `from` que inició el viaje. Para un espectador es el bloque en el que hizo clic.

Desde la API 1.125, un viaje por una puerta del End tiene tres campos más. `gateway_exact` indica si la puerta lleva directamente al bloque de salida guardado, y `gateway_link` es ese bloque, si existe. Sin `gateway_exact`, el viajero puede llegar a un punto cercano. Con `world_write`, asigna a `gateway_destination` las coordenadas exactas del mismo mundo donde debe terminar este viaje. El servidor no busca ni construye entonces una salida y conserva el enlace. El lugar debe estar en la misma región que el viaje, o la llamada devuelve `out_of_region`, y en un chunk cargado con sus entidades, o devuelve `not_found`. Para un lugar más lejano, cancela y llama a `player_teleport` o `entity_teleport`. Borra el campo para usar la llegada habitual. La cancelación sigue teniendo prioridad, y para un jugador sigue `player_teleport` como de costumbre.

Desde la API 1.164, `"portal_exit"` se dispara una vez para la entidad que atraviesa un portal del Nether, un portal del End o una puerta del End. Ocurre tras `"portal_use"` y los cambios de `"player_teleport"`, cuando ya se conocen el punto de llegada y la velocidad, antes de aplicarlos. El viaje aún puede fallar. Los pasajeros, las entidades que la siguen y los jugadores que la observan no reciben otro evento. Tampoco se dispara por un comando ni cuando se teletransporta después el dueño de una perla de ender.

`entity` es la entidad que viaja en el mundo `from`. El filtro selecciona esa entidad. Si no es un jugador, léela con `entity_snapshot`. Aquí no se puede leer su NBT y, de camino a otro mundo, las demás llamadas devuelven `stale_handle`. Para leer o cambiar la propia entidad usa `portal_use`. Lo que va montado en ella sigue en `from`. `portal` conserva la ruta original (`nether`, `end` o `gateway`). `to` y `destination` indican el mundo y las coordenadas finales. `before` es el movimiento usado en el cálculo. Para un jugador, el servidor usa el último movimiento que conoce. Un vehículo puede usar el de quien lo conduce. Puede diferir de la velocidad guardada. `proposed` es la velocidad absoluta habitual tras un giro o un reinicio de la velocidad. Puede superar lo que admite `velocity`.

Con `world_write`, fija `velocity` para este viaje en bloques por tick. Cada componente debe ser finito y estar entre -10 y 10, ambos incluidos. El campo se omite al principio. Incluso si le asignas `proposed`, la velocidad pasa a ser absoluta. Si borras el campo, el servidor y el cliente conservan el movimiento habitual y los indicadores relativos. El evento no se puede cancelar. Para detener el viaje antes de construir la salida, cancela `portal_use`. La velocidad se aplica solo al cruzar. Las entidades que deben permanecer inmóviles siguen sujetas a esa regla. La física puede cambiar la velocidad después.

Los impactos, los daños, las curaciones y los viajes de entidades se disparan en el hilo del servidor, de uno en uno. Dentro de una región siguen el orden en que sus entidades ejecutan su tick. No dependas del orden entre regiones.

Los manejadores de `"entity_damage"` y `"entity_heal"` se ejecutan en mitad del tick, así que los lentos lo alargan. En el turno de una criatura, los manejadores leen a los jugadores como estaban al empezar el tick, pero sus inventarios y su NBT, y las demás entidades de su mundo, como están ahora. Ese NBT no incluye lo que monta un jugador ni sus perlas de ender. La criatura es la única cuyo NBT pueden leer. Lo que cambia un manejador se aplica después del turno. Hasta entonces, los demás manejadores ven el cambio en el inventario de un jugador, pero no en su NBT. El jugador que recibe el golpe tiene lo que le da un manejador durante el resto del golpe, así que un tótem puesto en su mano lo salva.

`"entity_effect_tick"` se dispara justo antes de que un efecto activo actúe sobre un jugador, un mob o un soporte para armaduras, aunque la acción no cambie nada, como una curación con la salud completa. `regeneration`, `poison` y `wither` actúan según su intervalo. `hunger`, `absorption`, `bad_omen` y `freezing` actúan en cada tick, y `raid_omen` una sola vez, cuando queda un tick. `instant_health`, `instant_damage` y `saturation` actúan en cada tick mientras estén activos. Los demás efectos nunca lo disparan, ni tampoco la dosis inmediata de una poción. Cancela para evitar la acción. El tiempo sigue corriendo, así que el efecto puede expirar o dar paso a uno más débil. Sin su acción, `absorption` permanece aunque se agoten sus corazones, `bad_omen` no se convierte en `raid_omen` y `raid_omen` termina sin invasión. `duration` indica los ticks restantes antes de la acción, o -1 si el efecto es infinito. `player` solo aparece para jugadores. Los demás cambios que pide el manejador se aplican después de la acción. En el turno de un mob, los manejadores leen a los jugadores como estaban al empezar el tick. El manejador no puede leer el NBT de un soporte para armaduras: `entity_nbt_read` devuelve `unsupported`. Mantén breves los manejadores. Sin un filtro de entidades recibe todos los tipos de seres vivos. Cualquier tipo de mob que reciba mantiene a los mobs en el hilo principal del servidor, así que indica solo los tipos que necesites. Un filtro solo con jugadores no tiene coste para los mobs.

`"effect_apply"` se dispara una vez por efecto y objetivo al consumir objetos, con pociones arrojadizas, con nubes de efecto de área (incluidas las de pociones persistentes) y cuando una flecha con efecto alcanza a un jugador o una criatura. `cause` vale `drink`, `consume`, `splash`, `cloud` o `arrow`. `potion` distingue `minecraft:swiftness`, `minecraft:long_swiftness` y `minecraft:strong_swiftness`, aunque las tres dan velocidad. Una mezcla personalizada puede carecer de poción base. Para las dosis de tipo `cloud`, `cloud_uuid` identifica la nube y `source_uuid` a su dueño, si se conoce. Para aplicar una bonificación una sola vez por nube, registra juntos la nube, el objetivo y el efecto. Dos nubes pueden tener el mismo dueño.

`"player_effect_removed"` se dispara cuando termina un efecto de un jugador: expiró su última capa, un comando lo borró o un objeto lo quitó. Llega en la siguiente barrera de plugins, en el orden de los paquetes, y no se puede cancelar. Una capa oculta que pasa a ser la visible sigue activa. Los reinicios silenciosos al morir y las desconexiones no envían el aviso. Comprueba `active_again` antes de detener un temporizador, por si se pudo aplicar de nuevo el mismo tipo.

`"player_effect_end"` cuenta lo mismo con lo que le quedaba al efecto y por qué se fue, y también avisa de los efectos que se van con la muerte de un jugador.

Usa `"player_effect_give"` para proteger a los jugadores de los efectos de un faro, un comando o una criatura. Un faro y un canalizador dan los suyos una y otra vez a todos los que alcanzan, y un casco de tortuga en cada tick, así que el manejador debe ser corto. Con `"player_effect_expire"` puedes conservar un efecto que se ha agotado. Para las criaturas y los soportes para armaduras, `"mob_effect_give"` llega antes de que un comando les dé un efecto, y `"mob_effect_end"` antes de que uno se agote o un comando lo quite, y cuando mueren con él.

En `"player_equipment_changed"`, vuelve a calcular las bonificaciones a partir de `after`, también cuando `initial` sea verdadero. Las ranuras omitidas están vacías. Si `unavailable` es verdadero, descarta las bonificaciones guardadas en caché y espera una instantánea nueva. Con `world_write`, llama a `ctx.player_equipment_effects(player, revision, rows)` en ese mismo controlador. Si el casco de `head` cumple los requisitos, codifica `{"minecraft:night_vision":0}` como compuesto NBT. Envía el conjunto completo de hasta ocho efectos admitidos o un compuesto vacío para borrarlo. Los efectos normales del mismo tipo tienen prioridad.

Con `calcite.item_stats` puedes combinar hasta 64 fuentes por estadística. Usa una clave por ranura y por bonificación de conjunto. El plugin implementa el comportamiento sin crear atributos de Minecraft. Para otras acciones, `calcite.item_triggers.first_trigger` devuelve el índice de la primera regla que coincida en un evento. No ejecuta la acción ni combina eventos distintos.

Usa `calcite.equipment.set_count` con ranuras distintas para contar piezas. Combina las bonificaciones con `Bonuses.offer` y llama a `apply` una vez. Una llamada omitida puede provocar otra captura inicial. Reconstruye el estado sin conceder premios. Usa los datos del jugador y las ranuras aquí y programa por separado las consultas a otras entidades. Mantén una tabla `calcite.item_cooldowns.Cooldowns` por jugador en su región, con hasta 64 grupos en recarga. Descártala al desconectarse o reiniciar el reloj.

`drink` identifica los efectos de `minecraft:potion_contents`. `consume` identifica los efectos de tipo `minecraft:apply_effects` en `minecraft:consumable.on_consume_effects` cuando se cumple la condición de probabilidad del grupo. Un objeto puede activar ambos. Cancelar un efecto no afecta al resto del grupo. Los tótems se procesan por separado. `consume` también cubre el estofado sospechoso y las botellas ominosas. Cancelar un efecto no impide consumir el objeto.

`flags` tiene los mismos bits que `entity_add_effect`: 1 para ambiente, 2 para partículas y 4 para el icono. En un efecto instantáneo no se puede cambiar.

Antes de alargar una dosis, consulta `current_duration`, `current_amplifier` y `current_flags`. Estos campos de solo lectura describen el efecto activo del mismo tipo sin las capas ocultas. Si el objetivo no lo tiene, se omiten los tres. Una duración de -1 es infinita. Todas las dosis de una flecha con efecto ven los mismos efectos iniciales.

Establece `duration` tras el ajuste del juego en ticks positivos o `-1` para que dure indefinidamente. Si `instant` es verdadero, solo se puede cambiar `amplifier`. Cancelar omite únicamente esa dosis. El juego sigue gestionando el frasco, la nube y los demás objetivos. Para impedir que se beba la poción, cancela antes `"item_consumed"`. Se mantienen las reglas de combinación e inmunidad. Cancelar conserva el daño y el empuje de la flecha. Los comandos y las flechas espectrales no disparan este evento.

### Mundo {#world}

| Evento | Cancelable | Campos |
| --- | --- | --- |
| `"chunk_load"` | no | `world`, `chunk`, `generated`, `x`?, `z`? |
| `"chunk_unload"` | no | `world`, `chunk`, `x`?, `z`? |
| `"terrain_result"` | no | `request`, `world`, `chunks` |
| `"structure_placed"` | no | `world`, `structure`, `pos`, `min`, `max`, `piece_count` |
| `"brew_start"` | no | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `ticks`* |
| `"brew"` | sí | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `results`*, `ticks`, `fuel` |
| `"item_move"` | sí | `world`, `from`, `to`, `item`*, `pushes` |
| `"hopper_transfer"` | no | `world`, `pos`, `from`, `to`, `pushes`, `blocked`* |
| `"hopper_search"` | no | `world`, `pos`, `pushes`, `search`, `found`* |
| `"hopper_pickup"` | sí | `world`, `pos`, `minecart`?, `entity`, `item` |
| `"furnace_burn"` | sí | `world`, `pos`, `item`, `burn_time`*, `consume`* |
| `"furnace_start"` | no | `world`, `pos`, `item`, `recipe`, `ticks`* |
| `"furnace_smelt"` | sí | `world`, `pos`, `item`, `result`*, `recipe` |
| `"furnace_extract"` | no | `player`, `world`, `pos`, `recipe`, `item`, `amount`, `xp`* |
| `"brew_fuel"` | sí | `world`, `pos`, `item`, `power`*, `consume`* |
| `"brew_mix"` | no | `world`, `pos`, `mix`, `ingredient`, `item`?, `takes`* |
| `"compost"` | sí | `world`, `pos`, `item`, `player`?, `levels`* |
| `"block_form"` | sí | `world`, `pos`, `state`, `result`* |
| `"block_physics"` | sí | `world`, `pos`, `state`, `source` |
| `"block_ignite"` | sí | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`?, `item`? |
| `"block_burn"` | sí | `world`, `pos`, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_spread"` | sí | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_formed"` | sí | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_fade"` | sí | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_grow"` | sí | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"fluid_flow"` | sí | `world`, `pos`, `was`, `cause`, `source`, `actor`?, `from`? |
| `"structure_grow"` | sí | `world`, `pos`, `feature`, `meal`, `states`*, `source`, `actor`? |
| `"block_dispense"` | sí | `world`, `pos`, `item`*, `slot`, `count`, `behavior`, `to`, `dropper`, `velocity`*?, `wearer`? |
| `"sign_change"` | sí | `player`, `world`, `pos`, `front`, `lines`* |
| `"portal_create"` | sí | `world`, `pos`, `reason`, `states`*, `source`, `actor`? |
| `"sponge_absorb"` | sí | `world`, `pos`, `states`*, `source`, `actor`? |
| `"cauldron_change"` | sí | `world`, `pos`, `was`, `state`*, `reason`, `source`, `actor`? |
| `"tnt_prime"` | sí | `world`, `pos`, `reason`, `source`, `actor`?, `from`?, `direct`?, `gone`? |
| `"redstone_change"` | no | `world`, `pos`, `old_power`, `new_power`* |
| `"redstone_switch"` | no | `world`, `pos`, `old_power`, `new_power`* |
| `"piston_move"` | sí | `world`, `pos`, `extending`, `blocks`, `destroyed`, `affected` |
| `"weather_change"` | sí | `world`, `raining`*, `thundering`*, `was_raining`?, `was_thundering`?, `cause`? |
| `"chunk_view"` | no | `player`, `world`, `sent`, `chunks` |
| `"game_event"` | sí | `world`, `pos`, `at`, `event`, `radius`*, `actor`? |
| `"rule_change"` | sí | `world`, `rule`, `was`, `value`*, `reason`, `actor`? |
| `"time_skip"` | sí | `world`, `clock`, `reason`, `time`, `amount`* |
| `"raid_change"` | sí | `world`, `what`, `raid`, `reason`, `actor`?, `raiders`?, `leader`?, `winners`? |
| `"border_change"` | sí | `world`, `what`, `was`, `size`*, `ticks`*, `from`, `to`* |
| `"structure_locate"` | sí | `world`, `from`, `structures`*, `radius`*, `found`*? |
| `"difficulty_change"` | no | `world`, `difficulty`, `reason`, `actor`? |
| `"world_load"` | no | `world`, `name`, `plugin` |
| `"world_unload"` | no | `world`, `name`, `plugin` |
| `"terrain_wanted"` | no | `plugin` |
| `"chunk_entities"` | no | `world`, `x`, `z`, `loaded`, `entities` |
| `"fluid_change"` | sí | `world`, `pos`, `was`, `state`*, `cause`, `source`, `actor`? |
| `"map_ready"` | no | `map` |
| `"map_wanted"` | no | `player`, `map`, `whole`, `due` |
| `"loot_generate"` | sí | `world`, `pos`, `at`, `table`, `items`*, `luck`, `entity`?, `source`, `actor`? |
| `"crafter_craft"` | sí | `world`, `pos`, `recipe`, `result`* |
| `"block_cook"` | sí | `world`, `pos`, `what`, `item`, `result`*?, `recipe`, `slot`, `ticks`*, `total`*, `source`, `actor`? |
| `"block_destroy"` | sí | `world`, `pos`, `was`, `state`, `effect`*, `drops`*, `source`, `actor`? |
| `"block_ring"` | sí | `world`, `pos`, `what`, `instrument`*?, `note`*?, `side`?, `entities`*?, `source`, `actor`? |
| `"beacon_effect"` | sí | `world`, `pos`, `player`, `effect`*, `primary` |
| `"anvil_damage"` | sí | `world`, `pos`, `player`, `was`, `state`* |
| `"target_hit"` | sí | `world`, `pos`, `entity`, `side`, `signal`* |
| `"vault_change"` | sí | `world`, `pos`, `what`, `was`, `state`, `item`*?, `actor`? |
| `"block_loot"` | sí | `world`, `pos`, `table`, `items`*, `actor`? |
| `"block_hears"` | no | `world`, `pos`, `event`, `hears`*, `actor`? |
| `"lock_check"` | no | `world`, `pos`, `player`, `item`*?, `result`*, `message`*?, `sound`* |
| `"egg_form"` | sí | `world`, `pos`, `was`, `state`* |
| `"block_break_block"` | no | `world`, `pos`, `state`, `from`, `items`* |
| `"block_act"` | sí | `world`, `pos`, `what`, `effect`*?, `from`?, `charge`*? |
| `"block_can_build"` | no | `player`, `pos`, `state`, `hand`, `allowed`* |
| `"block_crack"` | no | `world`, `pos`, `stage`, `player`?, `entity`? |
| `"spawn_change"` | no | `world`, `was_world`, `was`, `was_yaw`, `was_pitch` |
| `"block_shear"` | sí | `player`, `pos`, `item`, `hand`, `items`* |
| `"dispenser_shear"` | sí | `entity`, `world`, `pos`, `item`, `items`* |
| `"block_uncover"` | sí | `player`, `pos`, `state`, `item`*, `item_data`*? |
| `"beacon_change"` | sí | `player`, `pos`, `primary`*, `secondary`*, `consume`* |
| `"world_state_change"` | no | `world`, `what`, `cause`, `before`, `after` |
| `"game_rule_change"` | no | `rule`, `cause`, `before`, `after`, `world`? |

Solo la instancia del plugin que llamó a [`terrain_request_batch`](worlds-and-blocks.md#looking-at-a-place-before-a-teleport) recibe `"terrain_result"` en una llamada global posterior. Usa `TerrainResult.read(e)` de `calcite.terrain`. Compara `request` con el número que guardaste. El identificador `world` puede haber caducado. Cada `TerrainReport` de `chunks` contiene `x`, `z`, el `tick` del servidor en que se hizo la comprobación y un `status`. Las filas conservan el orden de la petición y los duplicados. `tick` es el mismo tiempo que `ctx.server_tick()`.

`ready` (`TerrainStatus.Ready`) indica que el terreno estaba disponible en ese tick. `expired` (`TerrainStatus.Expired`) indica que se agotó el tiempo de espera. `closed` (`TerrainStatus.Closed`) indica que se cerró el mundo. Aunque todas las filas indiquen `ready`, cada chunk puede haber estado listo en un momento distinto. Vuelve a comprobarlo antes de usarlo. El informe no mantiene el chunk cargado ni garantiza que pertenezca a tu región o que sus entidades estén listas. Las versiones posteriores pueden añadir más estados, que llegan como `TerrainStatus.Other`.

`"structure_placed"` se emite una vez en la región de `pos` cuando `/place structure` termina todos los chunks. Lee `calcite.structure_starts.StructurePlacement` con `StructurePlacement.read(e)`. La caja de `min` a `max`, ambos incluidos, abarca las piezas finales. Puede incluir huecos y dejar fuera cambios realizados más allá de las piezas. Los fallos, las colocaciones incompletas, otros comandos y la generación natural no emiten el evento. El comando no guarda un inicio de estructura.

`"brew_start"` se ejecuta una vez cuando el soporte gasta combustible para comenzar una preparación. El valor inicial de `ticks` refleja la velocidad del combustible. Usa un entero entre 1 y 32767 para actualizar el tiempo y la barra de progreso a la vez. Una preparación guardada continúa sin volver a iniciarse. El soporte vuelve a comprobar las recetas antes de `"brew"`.

`"brew"` se ejecuta una vez en la región del soporte cuando termina una preparación. Busca la misma ranura en `bottles`, `recipes` y `results`. Envía todo el compuesto `results` en una sola llamada. Las ranuras vacías y las botellas sin resultado no admiten salidas. Un cambio rechazado conserva los últimos resultados válidos.

Cancelar conserva las botellas y el ingrediente sin generar residuos. La preparación ya gastó su combustible. El soporte espera para reiniciar la preparación o reponer combustible hasta que cambie una botella o el ingrediente, se recarguen las recetas o el soporte, o se retire el último oyente. Cambiar solo el combustible no reinicia la preparación.

Para un plugin nativo o Wasm llamado `kettle` y habilitado, guarda este archivo en `plugins/kettle/data/kettle/recipe/infusion.json` antes de iniciar el servidor. La receta usa cualquier `minecraft:potion` y un fragmento de amatista. Si la botella de la ranura 0 coincide, `recipes["0"]` contiene el identificador `kettle:infusion`.

```json
{
  "type": "minecraft:brewing",
  "input": { "item": "minecraft:potion" },
  "reagent": { "item": "minecraft:amethyst_shard" },
  "output": {
    "id": "minecraft:potion",
    "components": { "minecraft:potion_contents": { "potion": "minecraft:healing" } }
  }
}
```

Ejecuta `/reload` tras editar el archivo. Si la recarga se completa, una preparación en curso conserva su temporizador y comprueba la receta actual al terminar. Un soporte en pausa puede iniciar una nueva preparación si los ingredientes siguen siendo válidos y tiene combustible. La recarga no modifica las botellas ya preparadas.

`"block_form"` usa el presupuesto del tick en la región del bloque cuando un bloque va a formarse por sí solo: roca, obsidiana, basalto y piedra a partir de lava, hielo quebradizo, hielo y capas de nieve por el frío, y hormigón a partir de su polvo. Pon en `result` el ID de otro estado de bloque para cambiar lo que se forma, como una mena en un generador de roca. Admite cualquier estado menos el de un líquido o, cuando se endurece polvo de hormigón, el de un polvo de hormigón; esos fallan con `bad_argument`. Cancelarlo deja el bloque como está, sin el siseo, y el servidor puede volver a preguntar la próxima vez que el bloque se actualice. El rechazo de una zona protegida va primero y no dispara nada. Los bloques que coloca un jugador, un mob, un comando o un plugin no lo disparan, así que tampoco lo hacen Paso helado, los gólems de nieve ni el polvo colocado directamente en agua. Tampoco los bloques que el servidor termina al cargar un chunk. Por el polvo que ha empujado un pistón se pregunta antes de colocarlo, así que `block_get` todavía encuentra allí el pistón en movimiento.

`"block_physics"` usa el presupuesto del tick en la región del bloque que reacciona, antes de su manejador de cambios de vecinos. `source` es la posición que originó el aviso, incluso si se retransmitió. Cancelarlo omite esa reacción, no el cambio de origen ni las actualizaciones de forma independientes.

`"block_ignite"`, `"block_burn"`, `"block_spread"`, `"block_formed"`, `"block_fade"`, `"block_grow"` y `"fluid_flow"` usan el presupuesto del tick en la región del bloque, antes de que cambie por sí solo. Cancelarlos deja el bloque como está y no suelta nada. Si cambias `state`, pasa a ser ese estado. `cause` usa los números de [`world_guards_set`](api/world.md#world_guards_set). El fuego que se extiende dispara `"block_ignite"` y después `"block_spread"`. Un cambio hecho por un plugin o un comando no dispara ninguno, ni tampoco lo que se deriva de un cambio en un bloque vecino. Mientras un plugin escuche alguno de ellos, los ticks aleatorios se ejecutan en un solo hilo.

`"structure_grow"`, `"portal_create"` y `"sponge_absorb"` se ejecutan con el presupuesto del tick en la región del bloque, antes de que cambie ningún bloque de `states`. Un manejador puede quitar bloques, cambiar sus estados o añadir otros, y lo que queda es lo que cambia. `"block_dispense"`, `"cauldron_change"`, `"tnt_prime"` y `"sign_change"` también se ejecutan ahí, antes de que cambie el bloque o el objeto. Mientras un plugin escucha alguno de los tres primeros, los ticks aleatorios se ejecutan en un solo hilo.

Cancelar `"tnt_prime"` conserva el bloque, así que la TNT de una zona protegida sobrevive a un fuego o una explosión a su lado. El fuego vuelve a intentarlo, y el evento se dispara cada vez. La TNT que rompe un jugador desaparece igualmente. En ese caso, cancelar solo evita que se encienda.

`"redstone_change"` usa el presupuesto del tick en la región del polvo de redstone, antes de que cualquiera de los dos evaluadores aplique un cambio de potencia. Las modificaciones de `new_power` se limitan a valores de 0 a 15 y afectan al polvo que recibe la señal. Todo lo demás que activa la redstone dispara `"redstone_switch"` en la región del bloque, antes de cambiar. Un bloque que solo está encendido o apagado se queda como está salvo que `new_power` siga siendo el que iba a tener, y las placas de presión, las dianas, los sensores de luz solar y los sensores de sculk toman lo que se ponga. Un cofre trampa da igualmente cuántos lo tienen abierto. No llega para dispensadores, soltadores, tolvas, pistones, crafters ni tocadiscos.

Un plugin con `whole_world` accede en ambos a los bloques y entidades de todos los mundos, y al NBT y los inventarios de los jugadores. Cuando una entidad provoca uno de ellos de otra forma que con una placa de presión o una cuerda trampa, como una flecha en un botón de madera o una oveja que come hierba, puede que los jugadores sean las únicas entidades que puede leer. Entonces `entities_in_box` devuelve `wrong_phase` y leer una por su identificador, `stale_handle`, y el NBT de los jugadores no incluye lo que montan ni sus perlas de ender.

`"weather_change"` se ejecuta en la instancia global con el presupuesto de tick del servidor antes de que cambie la lluvia o el trueno por el ciclo meteorológico, un comando, la configuración de mundo de un plugin o el sueño. Cancelar conserva los indicadores anteriores; el ciclo natural sigue avanzando sus temporizadores y consume los mismos valores aleatorios. Se pueden editar `raining` y `thundering`. Los cambios solo de temporizador no disparan el evento.

`"rule_change"` y `"time_skip"` se ejecutan en la instancia global con el presupuesto de tick del servidor, antes de que cambie la regla o el reloj. Lo que cambia un plugin por su cuenta se dispara al terminar el tick. `"game_event"` y `"fluid_change"` se ejecutan con el presupuesto del tick en la región del bloque. `"game_event"` se dispara con casi cada paso y cada bloque que cambia, así que conviene mirar primero `event`. `"chunk_view"` se dispara al final de un tick para cada jugador cuyos chunks cambiaron en él. `"chunk_entities"` se dispara cuando las entidades guardadas de un chunk están en el mundo, y de nuevo antes de que se guarden y salgan de él.

`"raid_change"`, `"border_change"`, `"structure_locate"` y `"difficulty_change"` se ejecutan en la instancia global con el presupuesto de tick del servidor. Una invasión solo se puede detener en su `trigger`, y un borde en `size` y `center`. Lo que un plugin cambia por su cuenta, de un borde o de la dificultad, se dispara cuando termina su llamada, así que el borde que consulte justo después sigue siendo el que puso. `"structure_locate"` es para comandos, delfines y ojos de ender, no para lo que un plugin busca por su cuenta. La búsqueda detiene el servidor, y `found` la responde sin hacerla.

`"loot_generate"`, `"crafter_craft"`, `"block_cook"`, `"block_destroy"` y `"block_ring"` se ejecutan con el presupuesto del tick en la región del bloque, antes de que pase nada. `"block_destroy"` es para los bloques que se rompen solos o por un comando; un jugador que pica uno lanza `"block_break"`. `"map_ready"` y `"map_wanted"` se ejecutan en la instancia global al final de un tick. `"map_wanted"` solo se dispara para los mapas que un plugin dijo que dibuja, con `map_change`.

`"beacon_effect"`, `"beacon_change"`, `"anvil_damage"`, `"target_hit"`, `"vault_change"`, `"block_loot"`, `"block_hears"`, `"lock_check"`, `"egg_form"`, `"block_break_block"`, `"dispenser_shear"`, `"block_uncover"` y `"block_shear"` se ejecutan con el presupuesto de tick en la región del bloque, antes de que pase nada. `"block_hears"` puede llegar muchas veces por tick cerca de un sensor, así que haz poco en él. Empieza con si el bloque oiría el evento, y `hears` lo cambia en ambos sentidos, pero una pared de lana lo sigue tapando. `"beacon_effect"` se dispara para cada jugador al alcance y cada efecto. `"lock_check"` no se dispara para lo que abre un plugin.

`"block_act"` y `"block_crack"` se ejecutan con el presupuesto del tick en la región del bloque. `"block_can_build"` se dispara cada vez que alguien intenta colocar un bloque, antes de `"block_place"`, y con `allowed` un gestor puede dejarlo donde el servidor dice que no cabe, o al revés. `"block_crack"` llega varias veces mientras se pica un bloque, así que haz poco en él. `"spawn_change"` se ejecuta en la instancia global una vez que el punto se ha movido.

`"world_load"` y `"world_unload"` se ejecutan en la instancia global con el presupuesto de tick del servidor, cuando termina la llamada que abrió o cerró el mundo, también para el plugin que lo hizo. Se disparan para los mundos que los plugins abren y cierran mientras el servidor funciona, no para los propios del servidor cuando arranca y se detiene. Si un mundo se cierra antes de que pueda dispararse `"world_load"`, no se dispara ninguno de los dos. En `"world_unload"` el mundo ya no existe, así que guíate por `name`: `world_name` todavía responde para `world`, y nada más lo hace.

`/weather` cambia el clima compartido e identifica el Overworld. Si se cancela, el comando falla sin mensaje de éxito y `execute store success` guarda `0`. Si un manejador cambia un despeje temporizado a lluvia o trueno, el nuevo clima usa la duración solicitada.

La API 1.23 añade `"world_state_change"` y `"game_rule_change"`, que cuentan a un plugin lo que ya cambió en vez de consultarle antes. `"world_state_change"` se dispara cuando se mueve la hora de un mundo, su reloj arranca o se detiene, o cambia su clima, dificultad, PvP o aparición de mobs, por el motivo que sea. `what` es una constante `WORLD_STATE_FIELD_` e indica cómo leer `before` y `after`. `cause` es una constante `STATE_CAUSE_`: un comando, el sueño, el ciclo del clima, un plugin, los menús de un operador, el servidor de administración o una prueba del juego. Un comando que afecta a varios mundos da un evento por cada uno.

Ambos se ejecutan en la instancia global en la siguiente barrera de plugins, en el orden en que cambiaron las cosas. Un plugin que ya agotó su presupuesto del tick los recibe en un tick posterior. Los cambios a lo mismo que ocurran entremedias llegan como un solo evento, o como ninguno si todo acaba como estaba. El paso del tiempo, fijar una regla al valor que ya tiene y la carga o descarga de un mundo no los disparan. `/gamerule pvp false` dispara `"game_rule_change"` por la regla y `"world_state_change"` por cada mundo sin un ajuste de PvP propio. Un manejador puede devolver un valor a como estaba, lo que llega como otro evento un tick después. Un mundo creado por un plugin tiene sus propios `pvp` y `spawn_mobs`, que se fijan con `/gamerule` en él. Desde la API 1.193 el evento lleva entonces ese mundo en `world`. El campo falta cuando la regla es del servidor. Un plugin que no lee `world` toma ese cambio por uno del servidor, aunque los demás mundos conservan su valor: `world_game_rule` dice lo que tiene cada mundo.

El evento `"piston_move"` se ejecuta en la región del pistón antes de que se extienda o se retraiga. `blocks` enumera las posiciones originales de los bloques que el pistón empujaría o arrastraría, no las de los que rompería. La API 1.5 añade `destroyed`, los bloques que el movimiento rompería, y `affected`, cada posición que el movimiento cambiaría: el pistón, su cabeza, dónde empieza y termina cada bloque movido y cada bloque roto, una vez cada una. Cuando un pistón pegajoso se retrae mientras un bloque dos por delante aún está siendo empujado en la misma dirección, por él o por otro pistón, `affected` también tiene esa posición, donde el bloque se detiene. Si lo que el pistón arrastraría cambia entre el evento y el movimiento, de modo que el movimiento cambiaría una posición que `affected` no enumera, solo vuelve la cabeza. No se enumeran los bloques que las actualizaciones de bloques del movimiento cambian después, como una antorcha que se queda sin soporte. Un plugin de protección comprueba `affected`, para que un pistón fuera de una zona protegida no pueda empujar un bloque dentro de ella. Cancelarlo impide el movimiento.

### Servidor {#server}

| Evento | Cancelable | Campos |
| --- | --- | --- |
| `"player_initial_spawn"` | sí | `player`, `uuid`, `name`, `first_join`, `world`*, `at`*, `reason`* |
| `"player_admission"` | sí | `player`, `uuid`, `name`, `first_join`, `world`, `at`, `reason`* |
| `"tick_start"` | no | `tick` |
| `"tick_end"` | no | `tick`, `took`, `left` |
| `"experience_orb_rules"` | no | `merge_distance`*, `combine_values`*, `pickup_limit`*, `pickup_delay`* |
| `"player_break_result"` | no | `request`, `origin`, `op`, `pos`, `reason`, `check_failed`? |
| `"datapack_reload"` | no | |
| `"server_started"` | no | `game_port`? |
| `"server_stopping"` | no | |
| `"restart_handoff"` | no | |
| `"autosave"` | no | `world`? |
| `"whitelist_toggled"` | no | `on` |
| `"whitelist_change"` | sí | `name`, `uuid`, `add` |
| `"query"` | no | `address`, `full`, `motd`*, `game_version`*, `map`*, `online`*, `max_players`*, `port`*, `host`*, `server_version`*, `players`*, `plugins`* |
| `"log_lines"` | no | `lines` |
| `"plugin_enabled"` | no | `plugin` |
| `"plugin_broadcast"` | sí | `plugin`, `message`*, `permission`, `players`, `excluded_recipients`*?, `console`* |
| `"plugin_disabled"` | no | `plugin`, `reason` |
| `"service_change"` | no | `plugin`, `name`, `version`, `reason` |

Ambos eventos se ejecutan en la instancia global antes de que el jugador aparezca en línea. Usa `player` solo para consultar permisos. En `"player_initial_spawn"`, elige un lugar seguro con `world` y `at` antes de que se carguen los chunks. El servidor comprueba las protecciones de acceso del nuevo destino, pero no el suelo. En `"player_admission"` el destino ya es fijo. Consulta `server_players` para comprobar si queda sitio. Cancelar cualquiera de los dos eventos desconecta al jugador con `reason`.

Se ejecutan en la instancia global. `"tick_end"` se ejecuta también en cada región: un manejador con `GlobalCtx` recibe una llamada por tick, uno con `RegionCtx`, una por región activa, y uno con `u64`, todas.

Tras la fase de mundo y antes de la barrera, `"tick_end"` se ejecuta una vez por región activa, en orden de dimensión y luego por ID de región. Al final se ejecuta una vez en la instancia global. Los tickets de simulación pueden mantener activa una región sin jugadores. Si no hay regiones, solo se hace la llamada global. El tiempo de juego puede repetirse cuando la simulación está congelada. No se dispara este evento durante la preparación de los mundos ni cuando el servidor vacío está en pausa. Las llamadas comparten el presupuesto restante del tick. Un manejador no puede cambiar `tick`, cancelar este evento ni dispararlo de forma recursiva. `took` y `left` se leen una vez, antes de la primera llamada del tick.

Desde la API 1.121, `ctx.server_ticking_worlds()` devuelve `true` mientras el servidor está en medio del tick de un mundo, incluso en los servicios que se llaman en ese momento. Puede ser un mundo distinto del de tu llamada. También cuentan los ticks congelados y los mundos sin jugadores. En `tick_start` y `tick_end` devuelve `false`, y también siempre que un servidor vacío está en pausa. El resultado puede variar incluso para el mismo evento, así que consúltalo en cada llamada. Para un mob, `entity_effect_tick` se ejecuta durante el tick del mundo. Para un jugador, se ejecuta después, cuando el servidor procesa las conexiones. Lo que afecta a otra región también se ejecuta después y ve `false`. La consulta no requiere permisos ni altera el acceso a las regiones.

`"experience_orb_rules"` se dispara una vez por tick en la instancia global, antes de `"tick_start"`, y vale para todos los mundos. Los cuatro campos modificables empiezan cada tick con los valores de Vanilla. Un valor fuera de rango da `bad_argument` y no cambia nada. `merge_distance` es la distancia en bloques, más allá de cada lado de su caja, a la que un orbe busca otros con los que fusionarse (de 0 a 8, por defecto 0,5). Busca cada 20 ticks, también a través de las paredes. Con `combine_values`, los orbes de cualquier valor se fusionan en uno con el total, hasta 32 767 puntos de experiencia. Reparación y `"player_experience_gain"` ven entonces ese total como un solo orbe. Si el total es mayor, se siguen aplicando las reglas de Vanilla. `pickup_limit` es cuántos de los orbes que toca recoge un jugador a la vez (de 1 a 1024, por defecto 1). Cada orbe de una pila cuenta y pasa por Reparación por separado. `pickup_delay` es la espera en ticks hasta la siguiente recogida (de 0 a 20, por defecto 2). Con 0, el jugador puede recoger de varias pilas hasta el límite. Con una espera mayor solo recoge de la primera pila.

`"server_started"` se dispara una vez al completar el arranque. `"server_stopping"` se dispara antes de descargar los plugins y antes del guardado final al detener el servidor o cerrarlo con transferencia de jugadores. Un reinicio en caliente dispara en su lugar `"restart_handoff"`, cuando el servidor ya no ejecuta ticks y antes de guardar, así que lo que un manejador cambia en mundos e inventarios se guarda y pasa al proceso nuevo. Si después el reinicio falla, el servidor sigue en marcha, y a un plugin con `whole_world` se le llama a su función `@on_reload` con su propia versión. Los manejadores de estos dos eventos se ejecutan desde el último plugin cargado hasta el primero. `"player_quit"` no se dispara para los jugadores conectados cuando el servidor se detiene, con transferencia o sin ella, así que guarda también en `"server_stopping"` o en `on_unload` lo que conserves de ellos. En `"server_stopping"`, un plugin puede leer bloques, las últimas filas de sus ediciones y los últimos cambios que observa, pero una edición que ponga en cola ahí nunca empieza. Los tres eventos usan la instancia global, y cada manejador tiene los mismos 5 segundos que `on_load`. `game_port` es el puerto al que se conectan los clientes de Java, y solo está presente cuando el servidor usa su proveedor de identidad local y conoce el puerto.

`"chunk_load"` se dispara cuando un chunk con región propietaria alcanza por primera vez el estado completo. `generated` es verdadero para terreno recién generado y falso para un chunk leído del disco. `"chunk_unload"` se dispara justo antes de descargar un chunk que estuvo completo durante el juego, no al perder ese estado ni al apagar el servidor. Ambos manejadores reciben `world` y `chunk`, pueden consultar el chunk durante la llamada y usan el presupuesto de tick de su región. Los chunks sin región (`GLOBAL`) no disparan ninguno de los dos eventos. Sin suscriptores no cambia el procesamiento; la reproducción conserva el orden de las llamadas. En ambos se puede buscar a los jugadores, pero la mayoría de las demás llamadas sobre un jugador fallan con `out_of_region`, aunque esté en la región del chunk.

Los chunks cargados antes de la primera asignación de regiones, incluidos los de carga forzada guardados, no disparan `chunk_load`. El handle `chunk` del evento solo es válido durante la llamada; los que devuelve `chunk_at` siguen siendo válidos entre llamadas. Durante `chunk_unload` se puede consultar el chunk que se descarga, pero las escrituras en él devuelven `not_found`.

`"autosave"` se dispara antes de un guardado programado y cuando el servidor se pausa por estar vacío. No se dispara al guardar manualmente ni al apagar el servidor. Un plugin con `follows = "paper"` también lo recibe con `/save-all`, y con `world` para un solo mundo que guarda otro plugin de ese tipo. Los registros persistentes escritos con la capacidad `persistence` se incluyen en ese guardado. `"datapack_reload"` se dispara tras un `/reload` o un cambio de selección de paquetes que se haya completado correctamente. Son notificaciones globales. Permiten consultar mundos y jugadores, comparten el presupuesto del tick actual y no se pueden cancelar.

`"whitelist_toggled"` y `"whitelist_change"` solo se disparan cuando algo cambia: no por un jugador que ya está en la lista blanca, ni cuando se activa dos veces.

`"log_lines"` comunica a un plugin con la capacidad `server_log` lo que dice el registro del servidor, como necesita uno que muestra la consola en un chat fuera del juego. `lines` tiene todo lo que escribió una vuelta del bucle del servidor, así que llega un poco después de aquello de lo que habla. `plugin` dice de quién es una línea, y un plugin también recibe las suyas. Las líneas que surgen de este evento no se comunican a su vez, ni al plugin que las escribió ni a ningún otro. El registro puede contener datos privados, como las direcciones de los jugadores y contraseñas en los comandos, así que pide la capacidad solo si la necesitas.

Un plugin recibe `"plugin_enabled"` cuando otro termina de cargarse después de él. El manejador global recibe su ID en `plugin`. No se repiten avisos anteriores. Declara las dependencias obligatorias en el manifiesto. Si una dependencia exporta un servicio, usa [`service_lookup`](services.md) con `messaging` durante la carga para comprobar la versión requerida.

Una recarga confirmada envía `"plugin_disabled"` con `reload` en `reason` y después `"plugin_enabled"`. Una carga o sustitución rechazada no genera avisos de activación ni de recarga. Si un fallo desactiva un plugin, `budget` indica que agotó el tiempo o el combustible y `faults` indica un pánico o un estado de error. El aviso se entrega fuera de la llamada fallida, en el siguiente tick o antes de una recarga o del cierre. Los fallos de los oyentes esperan a que termine el aviso actual. El cierre definitivo sigue el orden inverso y solo notifica `unload` a quienes siguen activos. Una transferencia reversible no envía avisos de descarga.

Con `events` y `messaging`, el plugin recibe `"service_change"` una vez por servicio en el orden de exportación tras el aviso del plugin correspondiente. Solo recibe cambios de otros plugins posteriores a la suscripción. `export` da de alta un registro. Los demás motivos lo dan de baja. Una recarga correcta anuncia primero las exportaciones anteriores con `reload` y después las nuevas con `export`, aunque se conserve el identificador. Si falla la sustitución, no hay aviso. Si se agota el tiempo de un oyente, en el siguiente tick el servidor vuelve a intentar solo las prioridades pendientes antes de enviar cambios más recientes. Al apagar el servidor, el servicio ya no está disponible cuando llega `unload`.

Se disparan hoy: `"advancement_criterion"`, `"advancement_done"`, `"anvil_damage"`, `"anvil_prepare"`, `"armor_stand_death"`, `"arrow_pickup"`, `"autosave"`, `"beacon_change"`, `"beacon_effect"`, `"block_act"`, `"block_break"`, `"block_break_block"`, `"block_break_check"`, `"block_break_committed"`, `"block_burn"`, `"block_can_build"`, `"block_command"`, `"block_cook"`, `"block_crack"`, `"block_destroy"`, `"block_dispense"`, `"block_fade"`, `"block_fall"`, `"block_form"`, `"block_formed"`, `"block_grow"`, `"block_harvest"`, `"block_hears"`, `"block_ignite"`, `"block_loot"`, `"block_physics"`, `"block_place"`, `"block_placed"`, `"block_ring"`, `"block_shear"`, `"block_spread"`, `"block_uncover"`, `"book_edit"`, `"border_change"`, `"brew"`, `"brew_fuel"`, `"brew_mix"`, `"brew_start"`, `"bucket_entity"`, `"bucket_use"`, `"bundle_select"`, `"cauldron_change"`, `"chunk_entities"`, `"chunk_load"`, `"chunk_unload"`, `"chunk_view"`, `"client_channels"`, `"client_options"`, `"client_payload"`, `"cloud_apply"`, `"code_of_conduct"`, `"command_preprocess"`, `"commands_sent"`, `"compost"`, `"configuration_click"`, `"configuration_start"`, `"connection_configured"`, `"container_close"`, `"container_closing"`, `"container_open"`, `"cookie_answer"`, `"craft_item"`, `"crafter_craft"`, `"creative_slot"`, `"creeper_charge"`, `"custom_click"`, `"datapack_reload"`, `"deep_sleep"`, `"difficulty_change"`, `"dispenser_shear"`, `"dragon_cloud"`, `"effect_apply"`, `"egg_form"`, `"egg_throw"`, `"elytra_boost"`, `"enchant_item"`, `"enchant_offers"`, `"enchanting_apply"`, `"enchanting_prepare"`, `"entity_act"`, `"entity_add"`, `"entity_air"`, `"entity_birth"`, `"entity_breed"`, `"entity_change_block"`, `"entity_combust"`, `"entity_coming"`, `"entity_construct"`, `"entity_convert"`, `"entity_damage"`, `"entity_death"`, `"entity_effect_tick"`, `"entity_go"`, `"entity_heal"`, `"entity_interact"`, `"entity_knockback"`, `"entity_land"`, `"entity_leash"`, `"entity_left"`, `"entity_mount"`, `"entity_moved"`, `"entity_remove"`, `"entity_shear"`, `"entity_shoot"`, `"entity_spawn"`, `"entity_tame"`, `"entity_tamed"`, `"entity_target"`, `"entity_track"`, `"equipment_change"`, `"equipment_swap"`, `"experience_orb_rules"`, `"explosion"`, `"explosion_blocks"`, `"falling_block_land"`, `"fishing_hook_progress"`, `"fishing_hook_state"`, `"flower_pot"`, `"fluid_change"`, `"fluid_flow"`, `"furnace_burn"`, `"furnace_extract"`, `"furnace_smelt"`, `"furnace_start"`, `"game_event"`, `"game_rule_change"`, `"grindstone_prepare"`, `"hanging_break"`, `"hopper_pickup"`, `"hopper_search"`, `"hopper_transfer"`, `"hot_restart_adopt"`, `"inventory_click"`, `"inventory_close"`, `"inventory_slot_change"`, `"item_break"`, `"item_consumed"`, `"item_cooldown"`, `"item_damage"`, `"item_despawn"`, `"item_drop"`, `"item_mend"`, `"item_merge"`, `"item_move"`, `"item_pick"`, `"item_pickup"`, `"item_pickup_committed"`, `"item_spill"`, `"jukebox_playlist_advance"`, `"lectern_insert"`, `"lectern_page"`, `"lectern_take"`, `"lock_check"`, `"log_lines"`, `"login_profile"`, `"loom_select"`, `"loot_generate"`, `"map_fill"`, `"map_ready"`, `"map_wanted"`, `"menu_drag"`, `"menu_result"`, `"merchant_offer"`, `"merchant_trade"`, `"mob_block_contact"`, `"mob_effect_end"`, `"mob_effect_give"`, `"mob_item_damage"`, `"mob_move"`, `"mob_pickup"`, `"mob_target"`, `"mob_totem"`, `"move_failed"`, `"object_damage"`, `"orb_pickup"`, `"phantom_spawn"`, `"piglin_barter"`, `"piston_committed"`, `"piston_move"`, `"player_action"`, `"player_admission"`, `"player_advancement_awarded"`, `"player_advancement_criterion"`, `"player_arriving"`, `"player_attack_block"`, `"player_attack_entity"`, `"player_bed"`, `"player_bed_enter"`, `"player_bed_leave"`, `"player_block_contact"`, `"player_book_edit"`, `"player_boxes_changed"`, `"player_break_check"`, `"player_break_result"`, `"player_change_server"`, `"player_change_world"`, `"player_chat"`, `"player_client_tick_end"`, `"player_crafted"`, `"player_custom_click"`, `"player_death"`, `"player_dig_abort"`, `"player_drop_result"`, `"player_effect_end"`, `"player_effect_expire"`, `"player_effect_give"`, `"player_effect_removed"`, `"player_entering"`, `"player_equipment_changed"`, `"player_exhaustion"`, `"player_experience_gain"`, `"player_fish"`, `"player_food"`, `"player_game_mode"`, `"player_game_mode_change"`, `"player_hide"`, `"player_hit_block"`, `"player_input"`, `"player_interact_block"`, `"player_interact_entity"`, `"player_item_wear"`, `"player_initial_spawn"`, `"player_join"`, `"player_join_place"`, `"player_jump"`, `"player_kick"`, `"player_level_change"`, `"player_loaded"`, `"player_login"`, `"player_lunge"`, `"player_mined"`, `"player_move"`, `"player_move_block"`, `"player_natural_spawning"`, `"player_op_change"`, `"player_profile_result"`, `"player_quit"`, `"player_release_item"`, `"player_respawn"`, `"player_respawned"`, `"player_riptide"`, `"player_shear"`, `"player_sign_change"`, `"player_sign_command"`, `"player_slot_change"`, `"player_spawn_set"`, `"player_spin_contact"`, `"player_station_take"`, `"player_statistic"`, `"player_step"`, `"player_swing"`, `"player_teleport"`, `"player_teleport_result"`, `"player_toggle"`, `"player_totem"`, `"player_trade"`, `"player_transfer"`, `"player_use_item"`, `"player_use_unknown"`, `"player_velocity"`, `"plugin_broadcast"`, `"plugin_disabled"`, `"plugin_enabled"`, `"portal_create"`, `"portal_exit"`, `"portal_touch"`, `"portal_use"`, `"potion_splash"`, `"pre_auth"`, `"projectile_enter_liquid"`, `"projectile_fired"`, `"projectile_hit"`, `"projectile_launch"`, `"projectile_prepare"`, `"query"`, `"raid_change"`, `"recipe_book_place"`, `"recipe_book_settings"`, `"recipe_discover"`, `"recipe_place"`, `"redstone_change"`, `"redstone_switch"`, `"resource_pack_status"`, `"restart_handoff"`, `"rule_change"`, `"server_started"`, `"server_stopping"`, `"service_change"`, `"sign_change"`, `"sign_open"`, `"sign_written"`, `"slime_pieces"`, `"slime_split"`, `"smithing_prepare"`, `"spawn_change"`, `"sponge_absorb"`, `"stand_swap"`, `"status_ping"`, `"stonecutter_select"`, `"structure_grow"`, `"structure_locate"`, `"structure_placed"`, `"sulfur_cube_swallow"`, `"sulfur_launch"`, `"swap_hands"`, `"tab_complete"`, `"target_hit"`, `"terrain_result"`, `"terrain_wanted"`, `"thrown_egg_hatch"`, `"tick_end"`, `"tick_start"`, `"time_skip"`, `"tnt_prime"`, `"trade_result"`, `"trade_select"`, `"unknown_command"`, `"vault_change"`, `"vehicle_damage"`, `"vehicle_meet"`, `"vehicle_move"`, `"vehicle_tick"`, `"virtual_interact"`, `"virtual_menu"`, `"weather_change"`, `"whitelist_change"`, `"whitelist_toggled"`, `"world_load"`, `"world_restore_result"`, `"world_state_change"`, `"world_unload"`, `"xp_bottle"`. El servidor aún no dispara los demás eventos.
