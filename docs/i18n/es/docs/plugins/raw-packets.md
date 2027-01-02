---
title: Paquetes sin procesar y clientes con mods
description: Cómo interceptar los paquetes que envía y recibe un cliente, y usar canales de payloads personalizados, tareas de configuración y la reasignación de registros para clientes con mods.
---

# Paquetes sin procesar y clientes con mods

Estas llamadas trabajan sobre la conexión de un cliente antes del tick y fuera de él: los paquetes que envía el cliente y los que se le envían, los payloads personalizados, las tareas de configuración que se ejecutan antes de que un jugador entre y los IDs que se envían a un cliente. Los ports de mods de cliente al lado del servidor las usan para detectar un mod, comprobar su versión y sincronizar sus registros. Las llamadas de paquetes sin procesar nombran los paquetes por su número en una versión del protocolo, así que un plugin que las usa queda atado a esa versión. Si no hay nada registrado, la red se comporta exactamente igual que la de vanilla.

## Ejemplo {#example}

Un cliente que anuncie `hello_mod:version` debe devolver el byte de versión del servidor por el mismo canal. Los demás pueden entrar directamente.

```calx
import calcite.{AbiError, CALL_KIND_CONFIG_TASK, ConfigTask, GlobalCtx, NetCtx, PROTOCOL_STATE_CONFIGURATION}
import calcite.attrs.{plugin}
import calcite.kit.{Part}
import calcite.negotiation.{NetPayload, current_connection}

@plugin(id: "hello_mod", api: "1.150", name: "Hello mod", version: "0.1.0")
pub struct HelloMod {
    hello: Hello
}

pub struct Hello {}

impl Part for Hello {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.channel_register(String("hello_mod:version"), 1u32 << PROTOCOL_STATE_CONFIGURATION)
        _ = try ctx.config_task_register(String("greet"))
    }

    fn part_call(token: u64, kind: u32, target: u64, data: List<u8>) -> i32? {
        if kind != CALL_KIND_CONFIG_TASK { return none }
        let ctx = NetCtx { token: token }
        let payload = match NetPayload.from_input(ctx, data) {
            ok(step) => step,
            err(e) => return some(e.code),
        }
        let current = current_connection()
        let accept = match payload {
            NetPayload.TaskStart(names) => {
                if names.any(|name| name == "hello_mod:version") {
                    if let err(e) = ctx.custom_payload_send(current, String("hello_mod:version"), [1]) {
                        return some(e.code)
                    }
                    // Leave the task open for the client's reply.
                    return some(0)
                }
                true
            },
            NetPayload.TaskReply(channel, body) => channel == "hello_mod:version" and body == [1u8],
            _ => return none,
        }
        if let err(e) = ctx.config_task_finish(current, ConfigTask { raw: target }, accept, []) {
            return some(e.code)
        }
        return some(0)
    }
}
```

El plugin solicita `modded_clients` en `plugin.toml`. Con `require-trusted-plugins=true`, el operador también tiene que concederla en `plugins/capabilities.toml`.

Pasa los bytes originales de `Part.part_call` a `NetPayload.from_input(ctx, data)` o léelos del host con `NetPayload.read(ctx)`. Los mismos bytes pueden representar una lista de canales o una respuesta. Usa `current_connection()` solo durante la llamada de red.

## El ámbito net {#the-net-scope}

Las llamadas de paquetes, de tareas de configuración y de payloads personalizados se ejecutan en el ámbito net, con un `NetCtx`, en el hilo de red mientras procesa la conexión. Están fuera de todas las regiones: una llamada cuya referencia no incluye el ámbito net, como cualquier llamada de bloques o de inventario, falla con `wrong_scope`. Las búsquedas de jugadores funcionan, sobre los jugadores conectados al inicio del tick.

Una llamada de paquete de un plugin con `whole_world` también puede leer las entidades de todos los mundos: `entity_by_uuid`, `entity_snapshot`, `entity_world`, `entity_body`, `entity_attribute`, `entity_nbt_read`, `world_entities`, `player_entity`, y `entity_act` con `get_data`, `get_state` o `get_synced`. Para cualquier otro plugin fallan con `wrong_scope`. La llamada lee una entidad tal como está cuando se ejecuta, aunque la instantánea de un jugador es la del inicio del tick, y no puede cambiar nada. Para que todas las entidades estén entonces en su sitio, un paquete que el servidor envía en el estado play espera, si un plugin así lo intercepta, hasta que el servidor vuelva a vaciar sus conexiones, en el mismo tick. Todo lo que se envía después a esa conexión espera detrás de él. La entidad puede haber cambiado desde que se creó el paquete, o ya no existir.

En una llamada net, el handle `Connection { raw: 0x0900000000000000 }` indica la conexión a la que corresponde la llamada. Su propio handle activo también funciona. Cualquier otra conexión falla con `stale_handle`.

Los reemplazos, los envíos, las tareas terminadas y las reasignaciones se reúnen durante la llamada y se aplican a la conexión cuando termina. Si la llamada devuelve un estado negativo o falla de forma inesperada, no se aplica ninguno, y se rechaza al cliente de una tarea de configuración.

Una llamada net se ejecuta por cada paquete que envía su cliente. Usa el presupuesto para clientes del plugin en lugar de su presupuesto del tick, y solo es un fallo si ella sola se pasa del presupuesto del tick. Su tiempo cuenta para lo que puede tardar ese cliente en el tick, y en cuanto sus llamadas lo superan, los demás paquetes del cliente esperan, en orden, a un tick posterior: consulta [Avalanchas](events.md#floods). Una llamada por un paquete que envía el servidor tiene un [presupuesto](#budget) propio.

## Capacidades y características {#capabilities-and-features}

| Llamadas | Capacidad | Característica |
| --- | --- | --- |
| `packet_intercept`, `packet_intercept_for`, `packet_read`, `packet_replace`, `packet_cancel`, `packet_send`, `handshake_read`, `handshake_replace` | `raw_packets` | `raw_packets` |
| `channel_register`, `channel_open`, `channel_close`, `player_send_payload`, `custom_payload_channel`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`, `custom_payload_channel`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`, `custom_payload_channel`, `net_payload_kind`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `player_reconfigure` | `player_admin`, `modded_clients` | `modded_clients` |

`connection_player` no necesita ninguna capacidad. La [referencia](../../../../../docs/plugins/api/net.md) indica la capacidad de cada llamada de conexión y de trama que usa un traductor de protocolo.

Con `require-trusted-plugins=true`, ninguna de las dos capacidades se concede al solicitarla. Una llamada sin su capacidad falla con `missing_capability`. El host solo ofrece la característica `raw_packets` a un plugin cuyo `plugin.toml` enumera los protocolos para los que está hecho, así que sin esa lista las llamadas de paquetes sin procesar fallan con `unsupported`.

## IDs de paquete y versiones del protocolo {#packet-ids-and-protocol-versions}

Un ID de paquete es el número del paquete en la lista de paquetes de su estado del protocolo, y los números cambian entre versiones de Minecraft: el mismo ID indica otro paquete en otra versión. Calcite habla el protocolo 779, Minecraft 26.4.1. Un plugin que lee, reemplaza o construye paquetes enumera los protocolos que maneja:

```toml
protocol = [779]
```

El host comprueba esa lista al cargar: un plugin cuya lista no incluye 779 se rechaza y no se carga. Un plugin sin lista se carga, pero sin la característica `raw_packets`. Los canales, las tareas de configuración y la reasignación de registros nombran las cosas por su ID con espacio de nombres, así que no necesitan una lista `protocol` y siguen funcionando entre versiones.

## Interceptar paquetes {#intercepting-packets}

`packet_intercept(state, direction, packet, priority)` se suscribe al cargar a un tipo de paquete, en un estado del protocolo: el handshake (`PROTOCOL_STATE_HANDSHAKE` y el paquete 0, cuyo ID es el mismo en todas las versiones), o un paquete que envía un cliente o que se le envía en estado, configuración o juego, por su ID en esta versión del protocolo. El login, donde están los paquetes del inicio de sesión, falla con `unsupported`. Los paquetes que envía el servidor se tratan en [Paquetes que envía el servidor](#packets-the-server-sends). Algunos paquetes que envía el cliente siguen siendo de Calcite:

| Paquetes | Interceptarlos |
| --- | --- |
| `finish_configuration` de configuración y `configuration_acknowledged` de juego | Falla con `denied`. Llevan al cliente a otro estado, lo que cambia cómo se lee el resto de lo que envía. |
| `keep_alive` y `pong` en configuración y juego, y `ping_request` en estado y juego | Solo funciona en `PRIORITY_OBSERVE`, y falla con `denied` en cualquier otra prioridad. El servidor mide la conexión con ellos. |

Cada paquete que envía un cliente pasa por todas las intercepciones de su tipo como una llamada `CALL_KIND_PACKET` en el ámbito net, cuyo objetivo es la suscripción. Las llamadas se ejecutan en el hilo de red, en el orden en que el cliente envió sus paquetes, antes de que Calcite lea el paquete, y en el mismo orden sin importar cuántos trabajadores de región tenga el servidor. Se ejecutan por prioridad y después en el orden de carga de los plugins, y cada una ve el paquete tal como lo dejó la anterior. Una cancelación descarta el paquete: Calcite nunca lo lee y ninguna intercepción posterior lo ve. Una intercepción en `PRIORITY_OBSERVE` ve el paquete pero no puede cambiarlo. Lo que envía una llamada sale cuando termina, antes de que Calcite responda al paquete.

Un reemplazo de un paquete que envía un cliente debe leerse como exactamente un paquete de su tipo, tal como lo lee Calcite. Uno que no se lee así se ignora, el paquete sigue como estaba, y el registro del servidor lo indica la primera vez que lo hace cada intercepción. Un paquete de juego que Calcite aún no lee acepta cualquier cuerpo.

Los reemplazos de paquetes de juego también pasan las comprobaciones normales del códec, incluidas las de los clics en contenedores y las pilas del inventario creativo. Las intercepciones posteriores ven el último cuerpo aceptado.

Para el handshake, Calcite divide después el nombre de host en los bytes NUL, donde los clientes de Forge y NeoForge añaden marcadores como `FML3`, y quita las propiedades de conexión que los clientes desde la 26.4 ponen tras un `?`. `connection_info` da el resto como `host`, y el host que escribió el jugador como `typed_host`. `packet_read` da el nombre de host tal como lo envió el cliente. Un cliente puede enviar cualquier nombre, así que no lo uses para decidir quién puede entrar. El reenvío moderno de Velocity llega más tarde, en el inicio de sesión, y estas llamadas no lo tocan.

Las intercepciones de lo que envía un cliente usan el presupuesto para clientes del plugin, como toda llamada net para un cliente. Su tiempo cuenta para lo que puede tardar su cliente en el tick, así que una intercepción lenta hace que los paquetes posteriores de ese cliente esperen a un tick posterior, todavía en el orden en que los envió, y no afecta a los paquetes de los demás clientes.

Si un plugin intercepta handshakes, Calcite ejecuta la cadena de intercepciones para un máximo de 16 handshakes por tick de juego entre todos los clientes. Al alcanzar el límite, los handshakes restantes y los paquetes que los siguen esperan. En ticks posteriores, los handshakes pendientes se procesan en el orden de aceptación de sus conexiones. Sin intercepciones de handshakes, este límite no se aplica.

Para seleccionar un host virtual, usa `calcite.handshake` al interceptar el saludo inicial con `raw_packets` y la versión de protocolo correspondiente fijada. `server_hostname(ctx)` lee el nombre antes de la consulta o del primer marcador. `set_server_hostname(ctx, name)` cambia solo ese nombre y conserva la consulta, los marcadores, el protocolo, el puerto y la intención. No altera la dirección del cliente, su identidad ni su sesión. Los observadores no pueden cambiar el nombre.

`server_hostname` da la dirección a la que se conectó el cliente. Si el dominio tiene un registro SRV, es el destino de ese registro, y `typed_host` de `connection_info` es el nombre que escribió el jugador. Cambiar el nombre no cambia `typed_host`. Los nombres conservan las mayúsculas y el punto final que envió el cliente, así que ignora ambas cosas al compararlos. `set_server_hostname` parte del saludo tal como lo recibió la llamada y sustituye a un `handshake_replace` anterior de la misma llamada.

Usa un nombre que no esté vacío y solo contenga letras y números Unicode, `.`, `-` o `_`. El campo entero, incluido el sufijo existente, admite hasta 1024 unidades de código UTF-16. Un nombre de reemplazo no válido devuelve `bad_argument` y un saludo mal formado devuelve `bad_layout`.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `packet_intercept(state, direction, packet, priority)` | Se suscribe a un tipo de paquete, al cargar. Devuelve la suscripción. | `unsupported` en el login. `bad_argument` para un estado o una dirección que no existe, un ID más allá de los paquetes del estado en esa dirección, o una prioridad más allá de `PRIORITY_OBSERVE`. `denied` para los paquetes de arriba, y para los paquetes que envía el servidor que [siguen siendo de Calcite](#what-an-interception-may-change). `wrong_phase` después de la carga. |
| `packet_intercept_for(subscription, connection, on)` | Activa o desactiva una intercepción de un paquete que envía el servidor para una conexión o, con `connection` 0, para todas las conexiones, lo que también borra lo establecido para conexiones concretas. Al cargar, solo para todas las conexiones. | `bad_handle` para una suscripción que no es una de las intercepciones del plugin de un paquete que envía el servidor, o una clave que no es un handle de conexión. `stale_handle` para una conexión concreta al cargar, otra conexión en una llamada net, y desde una región o la instancia global, una conexión que no es la de un jugador conectado. `wrong_phase` en una llamada de un proveedor de IA de mobs. |
| `handshake_read()` | El cuerpo del handshake, sin su longitud ni su ID: la versión del protocolo, el nombre de host, el puerto y la intención, tal como los escribió el cliente o los dejó la última intercepción. | `wrong_phase` fuera de una llamada de paquete del handshake. |
| `handshake_replace(data)` | Reemplaza el cuerpo del handshake, como hace el reenvío de un proxy. Un cuerpo que no se lee como exactamente un handshake se ignora, igual que cualquier reemplazo en `PRIORITY_OBSERVE`. | `wrong_phase` fuera de una llamada de paquete del handshake. `budget_exceeded` cuando los cambios en cola de la llamada pasan de 8 MiB. |
| `packet_read()` | El cuerpo del paquete interceptado, sin su longitud ni su ID, tal como lo escribió el cliente o lo construyó Calcite, o como lo dejó la última intercepción. | `wrong_phase` fuera de una llamada de paquete. |
| `packet_replace(data)` | Reemplaza el cuerpo del paquete interceptado. Para un paquete que envía un cliente, un cuerpo que no se lee como exactamente un paquete de su tipo se ignora. Cualquier reemplazo en `PRIORITY_OBSERVE` se ignora. | `wrong_phase` fuera de una llamada de paquete. `budget_exceeded` cuando los cambios en cola de la llamada pasan de 8 MiB. Para un paquete que envía el servidor, `bad_argument` para un cuerpo de más de 1 MiB, y `denied` donde [no admite reemplazo](#what-an-interception-may-change). |
| `packet_cancel()` | Descarta el paquete interceptado. Se ignora en `PRIORITY_OBSERVE`. | `wrong_phase` fuera de una llamada de paquete. `denied` para el handshake, y para un paquete que envía el servidor que [no se puede descartar](#what-an-interception-may-change). |
| `packet_send(connection, state, packet, data)` | Envía un paquete que construyó el plugin: ver [Enviar paquetes](#sending-packets). | Ver abajo. |

## Paquetes que envía el servidor {#packets-the-server-sends}

Una intercepción de un paquete que envía el servidor ve cada paquete de su tipo que Calcite envía a una conexión en estado, configuración o juego: respuestas, el mundo y sus chunks, entidades, bloques falsos y lo que Calcite vuelve a enviar cuando algo se oculta o se muestra. Solo lo que un plugin envía por sí mismo, con `packet_send` o `custom_payload_send`, se salta las intercepciones.

Cada paquete pasa por todas las intercepciones de su tipo que están activadas para la conexión, como una llamada `CALL_KIND_PACKET` en el ámbito net para esa conexión, cuyo objetivo es la suscripción. Las llamadas se ejecutan en el hilo de red mientras se envía el paquete, en el orden en que Calcite envía sus paquetes a esa conexión, y en el mismo orden sin importar cuántos trabajadores de región tenga el servidor. Se ejecutan por prioridad y después en el orden de carga de los plugins, y cada una ve el paquete tal como lo dejó la anterior. Una cancelación descarta el paquete y ninguna intercepción posterior lo ve. Una intercepción en `PRIORITY_OBSERVE` ve el paquete pero no puede cambiarlo. Lo que envía una llamada sale justo después del paquete, o en su lugar si la llamada lo descartó. Si en ese momento hay en curso una llamada de un plugin, el paquete espera a que termine, y todo lo que se envía después a esa conexión espera detrás de él.

Primero se colocan sobre el paquete los bloques falsos de los plugins, después se ejecutan las intercepciones y luego la [reasignación de registros](#registry-remapping) de la conexión pone los IDs del cliente, así que una intercepción lee y escribe los IDs del servidor. Un reemplazo sale tal como se da, hasta 1 MiB. Calcite no lo lee, así que un cuerpo que el cliente no puede leer desconecta a ese cliente, igual que con `packet_send`. En una conexión con reasignación de registros, en lugar de un reemplazo que la reasignación no puede leer sale el paquete tal como estaba antes de él, y el registro del servidor lo indica la primera vez que lo hace cada intercepción.

Hay tres excepciones que ya usan los IDs del cliente cuando se ejecuta la intercepción: las partículas y el sonido en `explode`, el estado del bloque que cae en `add_entity` y los IDs de encantamientos y efectos del faro en `container_set_data`. Usa los IDs del cliente al reemplazar esos campos.

Toda intercepción de un paquete que envía el servidor empieza activada para todas las conexiones. `packet_intercept_for` la desactiva o la activa para todas las conexiones o para una, así que un plugin puede interceptar solo las conexiones que necesita. Desde una llamada net, el cambio se aplica a los paquetes enviados después de que la llamada termine; desde el [ámbito del servidor](calling-the-host.md), a lo que se envía después en el orden de la llamada; y desde una región o la instancia global, desde el inicio del siguiente tick. Una recarga vuelve a empezar cada intercepción tal como la establece la carga de la nueva versión, para todas las conexiones.

Calcite prepara los chunks en otros hilos por adelantado, pero a una conexión con una intercepción de `level_chunk_with_light` activada se le preparan los chunks en el hilo de red a medida que se envían, así que cuesta más enviarlos.

### Qué puede cambiar una intercepción {#what-an-interception-may-change}

Algunos paquetes que envía el servidor siguen siendo de Calcite, o conservan los campos de los que dependen tanto Calcite como el cliente:

| Paquetes | Intercepción |
| --- | --- |
| `bundle_delimiter`, `start_configuration`, `chunk_batch_start` y `chunk_batch_finished` de juego, y `finish_configuration` de configuración | `packet_intercept` falla con `denied`. Delimitan los paquetes que los rodean, o llevan al cliente a otro estado. |
| `pong_response` de estado. `keep_alive`, `ping`, `registry_data`, `update_tags` y `update_enabled_features` de configuración. `keep_alive`, `ping`, `pong_response`, `respawn`, `player_position`, `set_chunk_cache_center`, `set_chunk_cache_radius`, `forget_level_chunk`, `block_changed_ack`, `set_held_slot`, `player_abilities`, `set_camera`, `commands`, `update_tags`, `game_event`, `mount_screen_open`, `container_close`, `open_sign_editor`, `set_passengers` y `move_vehicle` de juego | Solo en `PRIORITY_OBSERVE`. `packet_intercept` falla con `denied` en cualquier otra prioridad. El servidor mide la conexión con ellos, espera a que el cliente los responda, o guarda una copia de lo que le dicen al cliente, que una cancelación o un cambio dejaría desincronizada: el mundo y la dimensión, el lugar del jugador, su vista, su ranura seleccionada, sus habilidades y su cámara, las confirmaciones de bloques, el árbol de comandos, las pantallas propias de Calcite y el vehículo. Los registros, las etiquetas y las características indican cómo lee el cliente cada ID de registro que se envía después de ellos. |
| `select_known_packs` y `code_of_conduct` de configuración. `set_cursor_item`, `player_info_update`, `set_time`, `map_item_data`, `set_health`, `set_experience`, `container_set_data`, `player_rotation` y `player_look_at` de juego | `packet_cancel` falla con `denied`. El servidor espera a que el cliente los responda, o guarda lo que le dicen. |
| `login` de juego | Sin cancelación, y un reemplazo conserva el ID de entidad del jugador, la lista de mundos en cualquier orden, el tipo y el ID del mundo en el que está, y sus modos de juego actual y anterior. |
| `player_chat` de juego | Un mensaje cancelado cuenta como nunca enviado a ese cliente. Un reemplazo conserva lo que está firmado y contado: el lugar del mensaje, su remitente, su firma, su texto, su hora, su sal y las últimas firmas vistas. Pueden cambiar el contenido que se muestra en lugar del texto, la máscara del filtro y el tipo de chat. |
| `level_chunk_with_light` de juego | Sin cancelación, y un reemplazo conserva las coordenadas del chunk, que el servidor marca como enviado. |
| `resource_pack_push` de configuración | Sin cancelación, y un reemplazo conserva el UUID del paquete de recursos, con el que responde el cliente. |
| `open_screen` y `container_set_content` de juego | Sin cancelación, y un reemplazo conserva sus dos primeros campos: el ID del contenedor y después el tipo de menú o el ID de estado. El cliente los devuelve con cada clic. |
| `container_set_slot` de juego | Sin cancelación, y un reemplazo conserva el ID del contenedor, el ID de estado y la ranura. |
| `set_player_inventory` y `player_combat_kill` de juego | Sin cancelación, y un reemplazo conserva la ranura, o el ID de entidad del jugador. |
| `boss_event` de juego | Sin cancelación, y un reemplazo conserva el UUID de la barra y la operación. |
| `set_player_team` y `set_objective` de juego | Sin cancelación, y un reemplazo conserva el nombre y el método. |
| `add_entity` de juego | Un reemplazo conserva el ID de la entidad, su UUID y su tipo. |
| `merchant_offers`, `update_recipes`, `recipe_book_add` y `recipe_book_remove` de juego | `packet_replace` falla con `denied`. El cliente responde con posiciones en sus listas, que el servidor lee contra las suyas. |

Un reemplazo que cambia un campo que debe conservar se ignora, el paquete sigue como estaba, y el registro del servidor lo indica la primera vez que lo hace cada intercepción.

### Presupuesto {#budget}

Las llamadas de un plugin por paquetes que envía el servidor comparten un presupuesto propio en cada tick, tan largo como su presupuesto del tick (`plugin-tick-budget-ms`), aparte de sus demás llamadas, así que no pueden agotar el tiempo de sus manejadores del tick. Cuenta el tiempo de CPU, con el mismo límite de tiempo real que todo presupuesto ([qué mide un presupuesto](capabilities-and-budgets.md#what-a-budget-measures)). La llamada que se pasa de él es un fallo, y las intercepciones del plugin se saltan durante el resto del tick, y sus paquetes salen como estaban. El registro del servidor lo indica la primera vez. Sin importar cuántos paquetes envíe un tick, las intercepciones de un plugin añaden como mucho su presupuesto del tick, o el límite de tiempo real, y una llamada al tick, y suficientes fallos (`plugin-fault-limit`, 5 en 60 segundos por defecto) deshabilitan el plugin, lo que termina sus intercepciones. De una llamada nativa que pasa su tiempo en las llamadas del host solo se detecta que se pasó de él cuando termina ([cómo se detiene una llamada](capabilities-and-budgets.md#how-a-call-is-stopped)).

## Enviar paquetes {#sending-packets}

`packet_send(connection, state, packet, data)` envía al cliente un paquete que construyó el plugin. `packet` es su ID en `state` en esta versión del protocolo, y `data` es su cuerpo, sin su longitud ni su ID. Calcite no lee el cuerpo, así que un cuerpo que el cliente no puede leer desconecta a ese cliente, como cualquier paquete erróneo. Sale igual que los paquetes propios de Calcite, comprimido y cifrado con ellos, y la reasignación de registros de la conexión también se le aplica. Tres partes llegan al cliente tal como se escribieron: las partículas y el sonido de `explode`, el estado de bloque en el `add_entity` de un bloque que cae y los valores de `container_set_data`.

Desde una llamada net, va a la propia conexión de la llamada, en el estado actual de la conexión, cuando la llamada termina, en orden con los payloads personalizados de la llamada. Desde una región o la instancia global, va a una conexión en juego, mediante el handle activo que da `player_connection`. El éxito significa que está en cola: la red lo envía al empezar el siguiente tick, o lo descarta si para entonces la conexión ya no existe o ha salido del juego. Desde el [ámbito del servidor](calling-the-host.md) no espera al siguiente tick. Lo que esa llamada envía a un jugador, sus mensajes, títulos, menús, paquetes y payloads, sale al terminar la llamada, en el orden en que lo pidió.

| Falla con | Cuándo |
| --- | --- |
| `unsupported` | `state` es login. |
| `bad_argument` | `state` no tiene ningún paquete hacia el cliente con ese ID (aquí el handshake y el estado no tienen ninguno), o el cuerpo pasa de 1 MiB. |
| `denied` | El paquete es `bundle_delimiter` o `start_configuration` de juego, o `finish_configuration` de configuración. Cambian cómo lee el cliente lo que sigue, así que solo los envía Calcite. |
| `wrong_phase` | En una llamada net, `state` no es el estado de la conexión. Desde una región o la instancia global, `state` no es juego. En una llamada de un proveedor de IA de mobs. |
| `stale_handle` | En una llamada net, otra conexión. Desde una región o la instancia global, el handle de la conexión actual, o un jugador que se ha ido o se está yendo. |
| `bad_handle` | `connection` no es un handle de conexión. |
| `budget_exceeded` | Los cambios en cola de la llamada pasan de 8 MiB. |

### Dibujar en un mapa {#drawing-on-a-map}

Usa `calcite.maps` para enviar un rectángulo de píxeles a una conexión. El envío requiere `raw_packets` y el protocolo 779. `Patch.send` siempre conserva los marcadores. El mapa guardado queda intacto. Las siguientes actualizaciones del servidor pueden tapar el dibujo. `filled_map(id)` crea un objeto para un ID existente. `map_id(ctx, item)` lo lee. Obtén la escala y el estado de bloqueo con `live_map` en una instancia en vivo.

Usa `send_markers` para enviar solo marcadores. Para enviar también los píxeles en la misma actualización, pasa `markers: list` a `Patch.send_with_markers`. Ambas listas reemplazan todos los marcadores que ese jugador ve en el mapa, incluidos los del servidor. Una lista vacía los borra. Otra actualización del mapa puede volver a cambiarlos. Usa `live_map_mark` para guardar una marca.

`MarkerKind.named` acepta las 40 claves de vanilla que `marker_names()` devuelve como `List<String>`. Las coordenadas `x` e `y` de un `Marker` se miden en medios píxeles desde el centro y van de -128 a 127. Los valores positivos de `x` apuntan a la derecha y los de `y` hacia abajo. En cada eje, el píxel `p` del lienzo corresponde a la coordenada `2 * p - 128` del marcador. `rotation` va de 0 a 15 en dieciseisavos de vuelta. La etiqueta opcional `label` es texto sin formato. El SDK admite hasta 256 marcadores y un total de 65.535 bytes en UTF-8 modificado entre todas las etiquetas. Una entrada no válida devuelve `bad_argument` sin enviar ninguna parte de la actualización.

Usa un `Canvas` para cada vista distinta. `Canvas.new()` empieza transparente. `Canvas.new(base)` acepta 16.384 bytes por filas. En `put` y `fill`, `none` revela el fondo. Los bytes 0–3 dibujan píxeles transparentes y 248–255 no son válidos. `draw` comprueba todo el origen antes de recortar a las coordenadas 0–127. `packed` combina el `map_color` de un bloque con un tono de 0 a 3. Pasa a `Palette.from_rgb` tus 244 colores en el orden de los bytes 4–247. `nearest` compara hasta 244 colores y devuelve 0 si el alfa es menor que 128.

Si tienes el tono alto de cada color base, pasa a `Palette.from_bases` 61 valores en formato `0xRRGGBB`, en orden de la base 1 a la 61. Así se obtienen los cuatro tonos. Para píxeles `0xAARRGGBB`, `nearest_argb`, `pack_argb` y `draw_argb` usan por defecto los mismos pesos RGB fijos que `nearest` (`ColorMatch.Fixed`). Elige `ColorMatch.RedMean` para ajustar los pesos del rojo y el azul según el valor medio del rojo de cada par. En caso de empate se elige el byte menor.

Incluso con caché, convertir una imagen detallada de 128 por 128 píxeles con muchos colores distintos puede superar el presupuesto del plugin para un tick. Conviértela en `on_load` si puedes conservar el resultado o hazlo por franjas a lo largo de varios ticks.

Ambas operaciones con listas aceptan hasta 16.384 píxeles. Para dibujar se necesitan dimensiones positivas y exactamente un píxel por posición en orden de filas, incluso fuera del lienzo. Un alfa inferior a 128 oculta el fondo con el byte 0. `Palette.argb` y `Patch.argb` exportan los bytes 0–3 como cero y los colores opacos con alfa 255. La vista previa de abajo coloca un icono de 8 × 8 en el centro de un mapa completo.

```calx
import calcite.{AbiError, LiveCtx, LiveMap, Player}
import calcite.maps.{Canvas, ColorMatch, HIGH, Marker, MarkerKind, Palette, packed, send_markers}

pub fn preview(bases: List<u32>, icon: List<u32>) -> List<u32> ! AbiError {
    let palette = try Palette.from_bases(bases)
    var canvas = try Canvas.new()
    _ = try canvas.draw_argb(60, 60, 8, 8, icon, palette, ColorMatch.RedMean)
    return try canvas.snapshot().argb(palette)
}

pub fn highlight(ctx: LiveCtx, viewer: Player, id: i32, view: LiveMap, canvas: mut Canvas) ! AbiError {
    _ = try canvas.fill(60, 60, 8, 8, some(try packed(4, HIGH)))
    let patch = canvas.changes() else return
    try patch.send(ctx, try ctx.player_connection(viewer), id, view.scale, (view.flags & 1) != 0)
    canvas.acknowledge(patch)
}

pub fn guidepost(ctx: LiveCtx, viewer: Player, id: i32, view: LiveMap, canvas: mut Canvas) ! AbiError {
    let connection = try ctx.player_connection(viewer)
    let locked = (view.flags & 1) != 0
    let kind = try MarkerKind.named("minecraft:red_x")
    let pins: List<Marker> = [Marker { kind: kind, x: -8, y: 24, rotation: 4, label: some(String("Depot")) }]
    if let patch = canvas.changes() {
        try patch.send_with_markers(ctx, connection, id, view.scale, locked, markers: pins)
        canvas.acknowledge(patch)
    } else {
        try send_markers(ctx, connection, id, view.scale, locked, pins)
    }
}
```

`snapshot()` devuelve la vista completa. Envíala primero, también cuando el canvas tiene un fondo. `changes()` devuelve un rectángulo que incluye los píxeles entre los cambios. El canvas no conoce los píxeles del mapa guardado, así que sin un fondo son transparentes. Llama a `acknowledge(patch)` una vez encolados todos los envíos previstos de ese rectángulo. Los píxeles que cambian después de `changes()` siguen pendientes.

Un canvas solo permanece en memoria en una instancia en vivo o en un `Global` de un plugin Wasm. La memoria de un plugin nativo corriente se vacía después de cada llamada. Allí, vuelve a crear el canvas y envía `snapshot()`.

## Canales de payloads personalizados {#custom-payload-channels}

`channel_register(channel, states)` registra un canal al cargar, abierto en los estados del protocolo que indica `states`, un bit por estado: `1u32 << PROTOCOL_STATE_LOGIN`, `PROTOCOL_STATE_CONFIGURATION` o `PROTOCOL_STATE_PLAY`. Calcite anuncia a cada cliente en `minecraft:register` los canales abiertos en configuración y en juego cuando entra en esos estados, y guarda los canales que anuncia cada cliente (hasta 256, de hasta 128 bytes cada uno).

Un payload que el cliente envía por el canal del plugin, en un estado en el que el canal está abierto, llega como una llamada `CALL_KIND_MESSAGE` en el ámbito net con el payload como entrada. Mientras se ejecuta la propia tarea de configuración del plugin, va a la tarea (ver más abajo). Los payloads de canales que nadie registró se descartan, igual que los descarta vanilla.

Al iniciar sesión, el servidor envía los datos como consulta. Si el cliente la rechaza, obtienes `NetPayload.LoginDeclined`. Una respuesta, incluso de cero bytes, da `NetPayload.LoginReply`. Ambos incluyen el nombre del canal.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `channel_register(channel, states)` | Registra un canal, al cargar. Un nombre sin espacio de nombres recibe `minecraft:`. Registrar el mismo canal otra vez con los mismos estados no hace nada. | `bad_argument` para un nombre que no es un ID con espacio de nombres, ningún estado, o un estado distinto de inicio de sesión, configuración y juego. `conflict` para el canal de otro plugin, el mismo canal con otros estados, `minecraft:register`, `minecraft:unregister`, `minecraft:brand` y `velocity:player_info`. `wrong_phase` después de la carga. |
| `custom_payload_channel()` | Lee el nombre completo del canal del mensaje entrante. El destino numérico y los bytes no cambian. | `wrong_phase` fuera de un mensaje de red de un canal de este plugin. |
| `net_payload_kind()` | Distingue el inicio y la respuesta de una tarea, el resultado de una consulta al iniciar sesión y los mensajes de configuración o juego sin cambiar la entrada. | `wrong_phase` fuera de una tarea o mensaje del propio plugin. |
| `custom_payload_send(connection, channel, payload)` | Envía un payload por uno de los canales del plugin. En una llamada net sale cuando la llamada termina. | `bad_argument` por encima de 1 MiB. `not_found` para un canal que ningún plugin registró. `denied` para el canal de otro plugin. En una llamada net, `wrong_phase` para un canal que no está abierto en el estado de la conexión, y `stale_handle` para otra conexión. |
| `connection_player(connection)` | Devuelve el jugador de la conexión actual durante el juego, por ejemplo quien envió un payload. | `wrong_phase` fuera del juego. `stale_handle` para otra conexión. |
| `channel_open(channel)` | Abre un canal en juego en cualquier momento, como hacen los mensajes de plugins de Bukkit. Cualquier número de plugins puede tener abierto el mismo. Los clientes se enteran, y lo que envían dispara `"client_payload"` en la región del jugador. Un plugin que se desactiva o se recarga suelta sus canales. | `bad_argument` para un nombre que no es un ID. `conflict` para un canal que un plugin registró al cargar, `minecraft:register`, `minecraft:unregister` y `velocity:player_info`. |
| `channel_close(channel)` | Suelta un canal que el plugin abrió. Los clientes se enteran cuando nadie lo tiene abierto. Uno de `channel_open_quietly` se cierra sin avisar a nadie. | Como `channel_open`. |
| `channel_open_quietly(channel, at_join)` | Abre un canal como `channel_open`, pero los clientes solo se enteran como en Paper, para un plugin que sigue a Paper. Nadie se entera cuando se abre o se cierra. Con `at_join`, cada cliente se entera al entrar: en un `minecraft:register` justo después de la marca en la configuración y en otro justo después del inicio de sesión en juego, con un byte NUL detrás de cada ID. Sin él no se entera ningún cliente. | Como `channel_open`. |
| `player_send_payload(player, channel, payload)` | Envía datos a un jugador por un canal que el plugin abrió, al terminar la llamada. Se descartan si el cliente no ha anunciado el canal. | `bad_argument` por encima de 1 MiB. `stale_handle` para un jugador que se fue. |

Desde una región o la instancia global, el éxito significa que el payload está en cola. La red lo envía después de la llamada, o lo descarta si la conexión ya no existe, si su estado no es uno en el que el canal está abierto o, en juego, si el cliente no ha anunciado el canal. Esas llamadas necesitan el handle activo de la conexión, que `player_connection` da para un jugador conectado. El handle de la conexión actual falla allí con `stale_handle`.

Una llamada de red no puede tocar el mundo. Para actuar en el juego a partir de un payload, el manejador obtiene quién lo envió con `connection_player` y manda un mensaje a la región de ese jugador con `message_send` (consulta [Tareas y mensajes](tasks-and-messages.md)). El mensaje solo sale si la llamada termina con éxito, y la región lo recibe en la siguiente barrera. El NBT y el canal de una struct `@message` sirven como payload: `ctx.message_send(MESSAGE_TARGET_PLAYER, player.raw, M.channel(), to_bytes(m.to_nbt()), 0)`.

### Leer y escribir campos {#reading-and-writing-fields}

`calcite.payloads` lee y escribe los campos de un payload igual que `FriendlyByteBuf` de Minecraft (`PacketByteBuf` en los nombres de Yarn), para que un plugin pueda comunicarse con la parte cliente de un mod. Usa los campos en el mismo orden que el códec del mod.

```calx
import calcite.{AbiError}
import calcite.payloads.{PayloadReader, PayloadWriter}

// Reads what the client's mod sent: a mode, a name and a list of numbers.
fn read_settings(data: own List<u8>) -> (i32, String, List<i32>) ! AbiError {
    var r = PayloadReader.new(data)
    let mode = try r.var_int()
    let name = try r.text(64)
    var numbers = List<i32>()
    for _ in 0..try r.count() {
        numbers.push(try r.var_int())
    }
    try r.finish()
    return (mode, name, numbers)
}

// Makes the answer: whether it was accepted, and why.
fn answer(accepted: bool, why: String) -> List<u8> ! AbiError {
    var w = PayloadWriter.new()
    w.bool(accepted)
    try w.text(why)
    return w.bytes
}
```

Un campo que falta o está mal formado falla con `bad_layout`, y un texto que no es UTF-8, con `bad_utf8`. Un cliente puede enviar cualquier cosa, así que captura estos errores en el manejador, descarta el payload y devuelve 0. Un estado negativo cuenta como fallo, y demasiados fallos desactivan el plugin. `count` rechaza una lista más larga de lo que cabe en los bytes restantes; pásale el mínimo de bytes que ocupa un elemento, como `count(8)` para valores long. `finish` falla si sobran bytes. La entrada sin procesar de las llamadas posteriores de una tarea de configuración empieza por el nombre del canal, que se lee con `text`. `NetPayload.TaskReply` ya da el canal y el contenido por separado. Aquí no hay lectura de pilas de objetos, componentes de texto ni entradas de registro.

Lee una etiqueta NBT sin nombre con `try r.nbt()` y escríbela con `try w.nbt(value)`. El valor es de tipo `std.nbt.Tag?`, y `none` es un cero aislado. En el mod, `FriendlyByteBuf.readNbt()` solo acepta un compuesto o `none`, y `ByteBufCodecs.TAG` acepta cualquier etiqueta, pero no `none`. Cada campo admite 65536 bytes, 4096 etiquetas y 32 contenedores anidados, incluidos los envoltorios de las listas mixtas. Si una etiqueta está mal formada o supera estos límites, `r.nbt()` falla con `bad_layout` y el lector se queda donde estaba. Si una etiqueta no se puede escribir, `w.nbt` falla con `bad_argument` y no añade nada.

## Tareas de configuración {#configuration-tasks}

`config_task_register(name)` registra una tarea al cargar. Al iniciar sesión, la conexión ejecuta todas las tareas en orden de registro tras sincronizar los registros y espera a que termine cada una.

Para repetir una tarea de un jugador que ya está en partida, llama a `player_reconfigure(player, task)` desde el ámbito de su región o del servidor con `player_admin` y `modded_clients`. Usa una tarea registrada por tu plugin. El éxito indica que la solicitud se ha encolado, y la propia llamada de la tarea indica que se ha atendido. Un jugador ocupado da `conflict`: si duerme, tiene un menú abierto u objetos en el cursor o la cuadrícula de fabricación, o acaba de entrar o de teletransportarse. Vuelve a pedirlo un poco después. Un cliente que traduce un plugin o que llega por una pasarela da `unsupported`, igual que cualquier solicitud mientras el servidor graba o reproduce. La barrera del tick aún puede descartar una solicitud si el jugador se ocupó en el mismo tick, si otro plugin la hizo antes o si el servidor se está apagando, reiniciando o cambiando de registros.

El jugador permanece en el mundo y otros pueden entrar. Tras la confirmación del cambio por parte del cliente y la sincronización de los registros, solo se ejecuta la tarea elegida. Puedes recordar una ejecución previa con `connection_state_write` y `connection_state_read`. Responde con `config_task_finish` en el callback de la tarea. La aceptación inicia la confirmación final del cliente. El rechazo, un fallo, la desactivación o sustitución del plugin responsable o una duración total superior a 30 segundos desconectan al jugador. Se siguen aplicando los plazos normales de confirmación del cliente. Mientras tanto, el jugador no puede actuar pero sí recibir daño, así que elige un momento seguro.

Una tarea empieza como una llamada `CALL_KIND_CONFIG_TASK` en el ámbito net, cuyo objetivo es el handle de la tarea y cuya entrada son los canales que el cliente ha anunciado hasta entonces, unidos por bytes NUL. La tarea puede terminar en esa llamada o esperar al cliente: mientras espera, cada payload que el cliente envía por uno de los canales del plugin llega a la tarea como otra llamada, cuya entrada es el nombre del canal como cadena del protocolo (su longitud como VarInt y después UTF-8) y después el payload.

Una tarea que no termina en 30 segundos, o cuyo plugin se desactiva mientras espera, desconecta al cliente con el mensaje de cliente incompatible de vanilla.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `config_task_register(name)` | Registra una tarea, al cargar, y devuelve su handle. Un nombre sin espacio de nombres recibe como tal el ID del plugin. | `bad_argument` para un nombre en otro espacio de nombres o que no es un ID. `conflict` para un nombre que ya está ocupado. `wrong_phase` después de la carga. |
| `config_task_finish(connection, task, accept, reason)` | Termina la tarea para la conexión. `accept` deja que la configuración pase a la siguiente tarea. Si no, se desconecta al cliente con `reason`, un componente de texto NBT, o con el mensaje de cliente incompatible de vanilla cuando `reason` está vacío. | `bad_handle` para un `connection` o un `task` que no es un handle de ese tipo. `wrong_phase` fuera de la propia llamada de esta tarea, para cualquier tarea que no sea la de la llamada, o para un segundo final en la misma llamada. `stale_handle` para otra conexión. `budget_exceeded` cuando los cambios en cola de la llamada pasan de 8 MiB. |

## Reasignación de registros {#registry-remapping}

Un cliente cuyos mods añaden entradas de registro puede numerarlas de forma distinta al servidor. `registry_remap(connection, registry, mapping)` indica a Calcite cómo numera un registro el cliente de esa conexión, y a partir de entonces se traducen los IDs que el servidor envía a ese cliente. `mapping` son pares de `u32` little-endian, primero el ID del servidor y después el del cliente. Los IDs que no incluye salen sin cambios. Un `mapping` vacío elimina la reasignación de la conexión para ese registro. Si una tarea de configuración reasigna un registro que tiene etiquetas, el cliente recibe las etiquetas una vez más al terminar las tareas, con los bloques de los propios plugins si ahora los conoce.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `registry_remap(connection, registry, mapping)` | Reasigna los IDs de red de un registro para una conexión. Funciona en cualquier llamada net salvo en una llamada de paquete. | `bad_argument` para un registro desconocido, una longitud que no es múltiplo de 8, un ID del servidor que aparece dos veces, dos IDs del servidor asignados a un mismo ID del cliente, un ID del cliente fuera de rango, o un registro basado en datos cuyos pares no intercambian IDs entre sí. Para bloques, también `bad_argument` para un ID que no es un bloque, un bloque distinto del aire asignado al aire (0), o un bloque asignado a uno con un número distinto de estados, salvo que los bloques intercambien IDs en un ciclo. `wrong_phase` en una llamada de paquete. `stale_handle` para otra conexión. |
| `registry_remap_fallback(connection, registry, mapping)` | Configura una reasignación saliente de muchos a uno para una conexión (por ejemplo, asignar estados de bloques más nuevos a piedra). Requiere `raw_packets`. Para `block`, los pares son `(server_block_state_id, client_block_state_id)`; para otros registros, `(server_id, client_id)`. Un valor vacío la elimina. | `bad_argument` para un registro desconocido, una longitud no divisible por 8, un ID del servidor duplicado o un ID del cliente fuera de rango. `stale_handle` para otra conexión. |

## Registros de paquetes de datos {#data-pack-registries}

Un mod puede añadir un registro de paquetes de datos propio que el servidor envía a cada cliente, como hace vanilla con los biomas y los encantamientos: en Fabric y NeoForge, uno que el mod sincroniza. Un cliente así espera el registro de cualquier servidor y falla con el primer ID que busca en uno que nunca recibió. `pack_registry_send(connection, registry, folder)` lo envía a partir de los paquetes de datos activados, entre ellos la [carpeta `data`](packaging.md) del propio plugin. Llámala en una tarea de configuración, para un cliente cuyos canales indiquen que tiene el mod.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `pack_registry_send(connection, registry, folder)` | Envía el registro `registry`, como `mymod:gem_type`, cuando la llamada termina, en orden con sus payloads personalizados. Sus entradas son los archivos `.json` de `data/<namespace>/<folder>/` y de las carpetas que contiene. Volver a llamarla para el mismo registro en una misma configuración no hace nada. | `bad_argument` para un registro o una carpeta que no puede ser un nombre. `denied` para un registro que envía el propio servidor. `wrong_phase` fuera de la configuración. `stale_handle` para otra conexión. `budget_exceeded` cuando los cambios en cola de la llamada superan 8 MiB. |

El ID de una entrada es `<namespace>:<path>`, sin la carpeta ni `.json`. Si más de un paquete tiene un archivo, cuenta el del último paquete. Las entradas se ordenan por ID, que es también el orden en que el cliente las numera. Cada una es el JSON del archivo como NBT: los números enteros en el tipo más pequeño que los admite, `true` y `false` como bytes, y sin los campos nulos. El códec de un mod lo lee como leería el archivo. Un archivo que no es JSON, tiene un nulo en una lista o supera 1 MiB se omite, y el registro del servidor dice por qué. Un registro sin archivos se envía vacío.

El servidor lee los archivos para el primer cliente y otra vez en cada `/reload`. Los clientes conectados conservan lo que recibieron hasta que vuelven a pasar por la configuración.

## Traducción de protocolo y estado de conexión {#protocol-translation-and-connection-state}

Un plugin traductor de protocolo puede reclamar una conexión durante la llamada de paquete de handshake con `connection_translate(connection, client_protocol, flags)` (requiere `raw_packets`). Una vez reclamada:

- Cada trama entrante en status, login, configuration y play llega como una llamada `CALL_KIND_FRAME` antes de que Calcite la decodifique, y cada trama saliente que envía Calcite llega como `CALL_KIND_FRAME` tras codificarse (incluidos los paquetes solo de observación y de transición de estado).
- `target` empaqueta `state = target & 0xFF`, `direction = (target >> 8) & 0xFF` (`FrameDirection`: 0 serverbound, 1 clientbound, 2 cerrada, 3 aceptada; las llamadas `closed` son de solo lectura) y `packet_id = target >> 16`. Si falla una llamada `CALL_KIND_FRAME`, Calcite falla en modo cerrado y desconecta al cliente.
- `packet_read()` devuelve el cuerpo del paquete; `packet_cancel()` descarta la trama; `packet_replace(data)` sustituye el cuerpo manteniendo el ID; `frame_replace(packet, data)` sustituye ID y cuerpo; `frame_emit(connection, direction, packet, data)` emite tramas adicionales en cualquier dirección (también desde el ámbito global).
- Un traductor que reclama la conexión con `TRANSLATE_FLAG_BATCH_FRAMES` recibe juntos los paquetes al cliente en play (versión menor 181): al terminar el tick, o antes si algo tiene que ir detrás de ellos, como un paquete del cliente. Una llamada puede responder a muchos. `frame_next()` pasa al siguiente paquete y devuelve su destino, y lo que la llamada hizo antes queda como respuesta al paquete anterior. Devuelve 0 cuando no queda ninguno y cuando se ha gastado una décima parte del tiempo de una llamada, de modo que el resto llega en una llamada propia. Los plugins de Calx despachan con `calcite.abi.connection_frames`, que lo hace por un manejador `ConnectionFrames`. Lo que una llamada hace además de responder cuenta más tarde que sin la opción. `registry_remap` y `packet_intercept_for` no alcanzan a los paquetes que ya esperan, lo que envía `packet_send` va detrás de ellos, y las demás llamadas leen lo que guarda `connection_state_write` cuando ya se han entregado. Un servidor más antiguo responde `bad_argument` a la opción, así que comprueba `abi_version()` antes de usarla.
- La derivación de claves de sesión X25519 en modo online usa el protocolo original del handshake del cliente (o el valor fijado con `connection_translate` / `connection_protocol_set`), de modo que los clientes 26.4 (778) pueden entrar en modo online tras reescribir el handshake.
- Durante las llamadas `CALL_KIND_FRAME` de login (salvo `closed` y `accepted`), un plugin traductor puede iniciar operaciones `async_http` y `async_sql`. Pasar `TRANSLATE_FLAG_OWN_LOGIN` entrega todo el intercambio de red del login al plugin: Calcite reenvía las tramas de login a `CALL_KIND_FRAME` y deja que el plugin controle `connection_set_encryption`, `connection_set_compression` (aplicadas en el orden exacto de llamada junto con `frame_emit`) y `connection_login_complete`.
- Combina `TRANSLATE_FLAG_OWN_LOGIN` y `TRANSLATE_FLAG_NOTIFY_ACCEPTED` para aplazar la respuesta. Tras `connection_login_complete`, los controles de acceso y la espera por la sesión anterior, el plugin recibe una llamada `FRAME_DIRECTION_ACCEPTED` en login con ID de paquete cero. Lee el perfil definitivo con `packet_read()` (NBT sin nombre con `name`, `uuid` como cuatro enteros y `properties` opcionales). Usa `frame_emit` con `clientbound` antes de la configuración o la espera de confirmación. El aviso no tiene paquete asociado (`frame_emit` con `serverbound`, `packet_cancel`, `packet_replace` y `frame_replace` devuelven `wrong_phase`) y no se envía si se rechaza o se interrumpe el acceso.
- Para las versiones estables de 1.8 a 26.3, el traductor puede solicitar `TRANSLATE_FLAG_LEGACY_LOGIN` al iniciar sesión. El protocolo debe coincidir con el que anunció el cliente al conectarse. En modo en línea, Calcite se encarga del intercambio de claves, del cifrado y de la verificación de la sesión. Deja pasar ambos paquetes `key` sin cambios. De 1.19 a 1.19.2, Calcite lee las credenciales antes de traducir `hello` y verifica los desafíos firmados y los certificados. El traductor sigue adaptando la compresión y la respuesta de inicio de sesión correcto. No se puede combinar con `own_login`. Con `velocity-forwarding=true` no hay intercambio de claves: Calcite pregunta al proxy por el jugador con un `custom_query` en `velocity:player_info`, como con un cliente nativo, así que deja pasar ese paquete y su respuesta sin cambios. Los clientes anteriores a 1.13 no tienen ese paquete y se rechazan en la conexión inicial.
- Con `TRANSLATE_FLAG_RESUME` el jugador sigue conectado durante un reinicio en caliente (versión menor 21). El plugin antiguo sigue traduciendo hasta que el proceso nuevo toma el relevo, también después de su `on_unload`. El proceso nuevo muestra entonces a sus propios plugins el handshake original del cliente, y se hace cargo el que reclama la conexión con esta opción. Sus primeras tramas van hacia el cliente en `play` y le quitan las barras de jefe (`boss_event`) y la lista de jugadores (`player_info_remove`); después llega `start_configuration`. De lo anterior solo conoce lo último que el plugin con el mismo ID guardó con `connection_state_write` en el proceso antiguo: `connection_state_read` lo devuelve desde la llamada `handshake`. Puede venir de otra versión del plugin. Después llegan la configuración, `login` y el mundo como con un jugador que entra. Con un cliente anterior a 1.20.2, que no tiene configuración, el plugin responde él mismo a `start_configuration` y a lo que sigue, y tiene que hacer que el cliente empiece de nuevo con el nuevo `login`. Si ningún plugin reclama la conexión, se cierra. Sin la opción, se pide al jugador que vuelva a entrar cuando el servidor se congela. Un fallo del servidor cierra una conexión reclamada en ambos casos, y el jugador puede volver a entrar.
- `connection_state_read` y `connection_state_write` guardan hasta 256 KiB de estado privado del plugin por conexión entre llamadas (liberado al desconectar), `connection_info` devuelve metadatos de la conexión y del protocolo del servidor (incluido el handle activo de conexión), `connection_mods` devuelve los mods que el cliente dice tener, `connection_disconnect` envía un paquete de desconexión adecuado al estado (incluidos rechazos personalizados en el handshake), `config_read` funciona en el ámbito net y `status_ping` puede modificar su campo `protocol`.
- Algunos clientes antiguos, como 1.8, dejan que el servidor mueva lo que montan, mientras que un cliente actual lo mueve él mismo y envía `move_vehicle`. `connection_server_steers(connection, true)` hace que Calcite lo mueva para una conexión reclamada: el caballo, camello, cerdo, lavagante, nautilo, ghast feliz, barco o balsa que conduce su jugador se mueve según las teclas de su último `player_input`, su mirada y sus saltos de montura (`player_command`), como lo habría movido un cliente actual. El jugador recibe sus movimientos como cualquiera que lo vea, y se ignora su `move_vehicle` para ello. Llámala en play, por ejemplo desde la trama del `login` clientbound. Está desactivado hasta que se establece, y se mantiene hasta que se vuelve a establecer o se cierra la conexión. No afecta a ninguna otra conexión.
- `connection_clicks_by_item(connection, true)` es para un cliente reclamado cuyos componentes de objetos no se pueden describir como los del servidor. Un `container_click` dice qué tiene el cliente en cada ranura que ha cambiado, y Calcite vuelve a enviar cada ranura que difiere. Con esto activado, un stack de un clic sin componentes, ni puestos ni quitados, se compara solo por su objeto y cantidad, de modo que un stack encantado o con nombre no se envía de nuevo tras cada clic. Pasa los hashes de los componentes de un stack donde sean correctos y omítelos todos donde no puedan serlo: uno que tenga alguno se sigue comparando por completo. En ambos casos el servidor mueve sus propios stacks, y un clic con un ID de estado antiguo sigue recibiendo el menú entero. Llámala en play. Está desactivado hasta que se establece, y se mantiene hasta que se vuelve a establecer o se cierra la conexión.
- `connection_use_once(connection, true)` es para un cliente reclamado al que se le muestra otro bloque u objeto en lugar de uno que no conoce. Un clic son hasta cuatro usos: la mano principal sobre el bloque o la entidad, la mano principal por sí sola y después la otra mano de la misma forma. Un cliente de la versión del servidor se detiene en el primero que se acepta. Uno más antiguo, que cree que no ha pasado nada, continúa, así que tras meter una perla en una vasija decorada se lanza otra, y tras encerar cobre con un panal se coloca la antorcha de la otra mano. Con esto activado, los usos que siguen al aceptado no hacen nada, y el cliente recibe de nuevo su inventario y los bloques en los que hizo clic. Mientras hay un menú abierto, la ranura de la otra mano llega como `set_player_inventory`. Si no se aceptó nada, le toca al siguiente uso. Pasa todo tal como lo envía el cliente, también sus movimientos y finales de tick: cualquier cosa que no sea un movimiento del brazo o una respuesta al servidor termina el clic, y también más de un tick, o más de 10 si tras un uso sobre un bloque o una entidad no hubo ni un movimiento del brazo y tu plugin está compilado para la API 1.179 o una posterior. La única excepción es un movimiento que solo repite la posición, o que da cualquiera si el jugador va montado en algo, justo antes de un `use_item`, como lo envían los clientes de la 1.17 a la 1.20.6. Si omites un movimiento del brazo, envía en su lugar un `client_tick_end`, porque es lo que indica que el propio juego del cliente aceptó el clic. Llámala en play. Está desactivado hasta que se establece, y se mantiene hasta que se vuelve a establecer o se cierra la conexión.
- `connection_loads_pack(connection, on)` es para un cliente reclamado que carga un paquete de recursos que Calcite no ofrece él mismo. Un juego hasta 1.12.2 se queda parado mientras carga uno y no responde a los keep-alive. Actívalo cuando el cliente diga que acepta el paquete y otra vez cuando diga que lo ha descargado, y podrá no responder nada durante `resource-pack-load-seconds`. Desactívalo en cuanto vuelva a responder. No hace falta para los paquetes que Calcite ofrece a esos juegos.
- `connection_resend(connection)` es para un cliente reclamado al que se le muestran los mismos bloques y objetos de otra forma a partir de ahora, por ejemplo cuando ha aceptado un paquete de recursos mientras jugaba. Calcite le vuelve a enviar los chunks que ya tiene, del más cercano al más lejano, al ritmo al que los acepta y después de los que aún le faltan. Cada uno llega como un frame igual que cualquier otro, así que tradúcelo como corresponda ahora. Mientras tanto el cliente conserva sus chunks, y lo que cambia y se mueve en ellos se envía como antes, así que hasta que llega un chunk el cliente puede ver en él bloques traducidos de las dos formas. Los objetos de su inventario y los de un menú que tenga abierto salen enseguida. Las entidades no se vuelven a enviar. Llámala en play, una vez por cada cambio, ya que una llamada mientras aún quedan algunos empieza de nuevo.
- `connection_resend_chunk(connection, chunk_x, chunk_z)` es para un cliente reclamado al que le conviene más un chunk entero que la lista de lo que cambió en él. Un juego hasta 1.13.2 calcula por su cuenta la luz de cada bloque de un `section_blocks_update`, así que un suelo grande muy por encima del terreno lo deja parado durante segundos, mientras que un chunk trae su luz. Cancela el cambio, llama a esta función y traduce el chunk cuando llegue, casi siempre en unos pocos ticks, pues espera la luz de lo que cambió antes de la llamada. Contiene todo lo que cambió hasta que se envía.
- `connection_resend_light(connection, chunk_x, chunk_z, lowest_section, highest_section)` es para un cliente reclamado al que se le muestra otro bloque en lugar de uno que no conoce. Un cliente calcula por su cuenta la luz alrededor de un bloque que cambia, así que una lámpara mostrada como un bloque que no da luz se queda a oscuras hasta que el chunk vuelve a llegar. Llama a esta función cuando traduzcas un cambio así, para cada chunk al que llega la luz, también los de al lado, con las secciones a las que llega la luz, y al cliente se le envía un `light_update` con la luz del servidor en cuanto está calculada, casi siempre en el tick siguiente. No hay nada que cancelar.
- Pasar `TRANSLATE_FLAG_CONNECTION_HEAP` (solo plugins nativos del SDK de Calx; otros entornos y plugins en C sin `calcite_sdk_frame_root` reciben `unsupported`) ejecuta las llamadas `CALL_KIND_FRAME` de cada conexión reclamada en un montón persistente por conexión limitado por el presupuesto `heap-mb` del plugin. Despacha las tramas con `calcite.abi.connection_frame` y un manejador `ConnectionFrames`: el SDK crea el manejador en la primera trama, lo reutiliza entre tramas y libera el montón de esa conexión al cerrar, fallar o descargar o desactivar el plugin. Cerrar una conexión que nunca ejecutó una trama no reserva un montón de conexión. Puede haber tantos montones de conexión persistentes activos en todo el servidor como conexiones admite el puerto de juego, `max-players` + 256, pero como máximo 768, para que queden montones para la generación del mundo y otros plugins; las conexiones sobrantes fallan en modo cerrado con una advertencia en el registro, sin sumar fallos ni desactivar el plugin. La primera se registra al momento, y las del minuto siguiente, en una sola línea con su número.

El lado del servidor de un mod con bloques, menús y cargas útiles propios suele necesitar una [instancia live](live-instance.md#clients-with-the-mod), que también recibe lo que envían los clientes por cualquier canal del espacio de nombres del plugin.

Referencia (en inglés): [red](../../../../../docs/plugins/api/net.md).
