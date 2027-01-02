---
title: Eventos
description: Todos los eventos que puede gestionar un plugin, como la entrada de un jugador o la rotura de un bloque, con sus campos y si se pueden cancelar.
---

# Eventos

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Suscríbete una vez por evento y prioridad con `event_subscribe`. En `CallKind.event`, el destino de la devolución de llamada es el ID del evento. Si el plugin se suscribe al mismo evento con varias prioridades, los 32 bits bajos siguen siendo el ID y los 32 altos contienen la prioridad más uno. Dentro de una prioridad, los plugins se ejecutan en orden de dependencia y luego por ID. El SDK ejecuta los manejadores que coinciden en el orden de los campos del plugin.

El manejador lee con `invocation_input` un compuesto NBT cuyas claves son los nombres de campo. Cambia los campos mutables con `event_set_field` y cancela los eventos que lo permiten con `event_cancel`. Cancelar no detiene el despacho. Los manejadores posteriores pueden deshacer la cancelación hasta `observe`, que es de solo lectura.

Los tipos de campo se asignan a etiquetas NBT: enteros, flotantes y booleanos a sus etiquetas (un booleano se guarda como byte), los identificadores a enteros largos, `str` a una cadena, `text` a un componente de texto, `item` a un compuesto de pila de objetos, `nbt` a un compuesto, `block_pos` a un arreglo de 3 enteros, `vec3` a una lista de 3 valores de doble precisión y `list:` a una lista. Los campos opcionales sin valor se omiten.

## status_ping

Un cliente consultó el estado del servidor desde la lista. Cambiar los campos cambia la respuesta y, desde 1.193, cancelarlo cierra la conexión sin responder.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | net | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | no | La conexión que consultó el estado. |
| `protocol` | `u32` | sí | La versión del protocolo que el cliente dice usar. |
| `motd` | `text` | sí | El mensaje del día. |
| `online` | `i32` | sí | El número de jugadores mostrado. |
| `max_players` | `i32` | sí | El máximo de jugadores mostrado. |
| `version_name` | `str` | sí | El nombre de versión mostrado. |
| `sample` | `list:str` | sí | Los nombres que un cliente muestra al pasar el puntero sobre el número de jugadores. Se envían los primeros 100, de hasta 256 bytes cada uno. |
| `hide_players` | `bool` | sí | Si se omiten los números y los nombres, de modo que los clientes muestran `???`. |
| `icon` | `str` | sí | Un icono que se muestra en lugar del del servidor: un PNG de 64 por 64 en base64. Se omite hasta que un manejador da uno. Uno vacío no muestra ninguno, y uno que no sea base64 o supere 64 KiB no cambia nada. Opcional. |
| `contact` | `str` | sí | Cómo contactar con quien lleva el servidor, `status-contact-details` en `server.properties`. Vacío si no hay, y uno de más de 1 KiB no cambia nada. Añadido en Calcite 1.193. |

## pre_auth

Un cliente empezó a iniciar sesión, antes de autenticarse. Cancelar rechaza el acceso con el motivo.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | net | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | no | La conexión. |
| `name` | `str` | no | El nombre que indicó el cliente. |
| `address` | `str` | no | La dirección del cliente, o la que reenvió el proxy. |
| `reason` | `text` | sí | El motivo por el que se rechaza el acceso si se cancela. |

## configuration_start

Una conexión entró en el estado de configuración, después de iniciar sesión o al volver a él.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 2 | 1.0 | net | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | no | La conexión. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |

## player_join

Un jugador se unió y ya está en el mundo. Para los jugadores traspasados en un reinicio en caliente, se dispara `hot_restart_adopt` en su lugar.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 3 | 1.0 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `message` | `text` | sí | El mensaje de entrada. Si se omite, no se envía ninguno. Opcional. |
| `to_player` | `bool` | sí | Nunca se envía. Ponlo en true para que el mensaje llegue también al jugador que se unió, a quien si no, como en vanilla, no se le envía. Desde la 1.193. Opcional. |

## player_quit

Un jugador salió.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `message` | `text` | sí | El mensaje de salida. Si se omite, no se envía ninguno. Opcional. |
| `cause` | [`enum:QuitCause`](types.md#quitcause) | no | Por qué terminó esta sesión. Desde 1.99. |
| `kicked` | `bool` | no | Si se va porque fue expulsado. Se omite en los demás casos. Desde 1.193. Opcional. |

## player_kick

Se está expulsando a un jugador. Cancelar hace que se quede.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `reason` | `text` | sí | El motivo que verá el jugador. |
| `by_plugin` | `bool` | no | Si lo pidió un plugin con `player_kick`, y no `/kick`. Desde 1.193. |
| `leave_message` | `text` | sí | Lo que se dice a los demás cuando se va. Mientras hay en marcha un plugin que sigue a Paper, el nombre no lleva nada en lo que hacer clic, como allí. Si se omite, no se avisa a nadie. Desde 1.193. Opcional. |
| `cause` | `str` | no | Por qué: `command` por `/kick`, `plugin`, `ban` por `/ban`, `ip_ban` por `/ban-ip`, `whitelist` cuando no está en una lista blanca que se aplica, `idle` cuando lleva demasiado tiempo sin hacer nada, o `flying`, cuando el servidor expulsa a quien flota demasiado tiempo. Todos menos los dos primeros solo llegan mientras hay cargado un plugin con `whole_world`. Desde 1.193. Opcional. |

## player_move_block

Un jugador se desplazó a otro bloque. Solo se consulta a los escuchadores sobre movimientos que acepta el servidor. Cancelar hace que el servidor rechace el movimiento como cualquier otro: corrige la posición del jugador y pone la velocidad a cero. Los efectos anteriores al rechazo se mantienen: reenvío del bloque de apoyo, pasos, eventos del juego, salto, reinicio de la caída y chunks cargados para comprobar el movimiento.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 6 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `from` | `block_pos` | no | El bloque del que salió. |
| `to` | `block_pos` | no | El bloque al que entró. |
| `cause` | [`enum:MoveCause`](types.md#movecause) | no | El motivo del movimiento del jugador. |

## player_teleport

Un jugador está a punto de teletransportarse.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 7 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `from` | `vec3` | no | La posición actual del jugador. |
| `to` | `vec3` | sí | La posición a la que va el jugador. |
| `to_world` | [`handle:world`](README.md#handles) | sí | El mundo al que va el jugador. |
| `cause` | [`enum:TeleportCause`](types.md#teleportcause) | no | Por qué se teletransporta. |
| `relatives` | [`enum:TeleportRelative`](types.md#teleportrelative) | no | Los indicadores originales de valores relativos. Las coordenadas de `to` siempre son absolutas. |
| `gateway` | `block_pos` | no | La puerta de enlace del End que lo lleva, en el mundo en el que está. Lo envían los servidores desde la 1.193. Opcional. |
| `yaw` | `f32` | sí | Hacia dónde mirará, en grados. Con `facing` en `/tp` gira cuando ya ha llegado, así que es hacia donde mira antes de eso. Lo envían los servidores desde la 1.193. Opcional. |
| `pitch` | `f32` | sí | Cuánto hacia arriba o hacia abajo mirará, en grados. Lo envían los servidores desde la 1.193. Opcional. |

## player_change_world

Un jugador llegó a otro mundo.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 8 | 1.0 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `from` | [`handle:world`](README.md#handles) | no | El mundo del que salió el jugador. |
| `to` | [`handle:world`](README.md#handles) | no | El mundo en el que está el jugador. |

## player_respawn

Un jugador está reapareciendo.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 9 | 1.0 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `world` | [`handle:world`](README.md#handles) | sí | El mundo en el que reaparece el jugador. |
| `at` | `vec3` | sí | La posición de reaparición del jugador. |
| `reason` | `str` | no | Motivo inicial (`bed`, `anchor`, `forced`, `default`, `end`). |
| `yaw` | `f32` | sí | Hacia dónde mirará. Desde la 1.193. |
| `pitch` | `f32` | sí | Cuánto hacia arriba o hacia abajo. Desde la 1.193. |
| `kind` | `str` | no | Dónde reaparece: `bed`, `anchor`, `forced` para un lugar que le dio un comando o un plugin, o `world`. Desde la 1.193. |
| `missing` | `bool` | no | Si su cama o su nexo ya no está. Desde la 1.193. |
| `ends` | `bool` | no | Si viene de los créditos del End y no de morir. Desde la 1.193. |
| `asked` | `bool` | no | Si es un plugin quien hace que reaparezca, y no su cliente. Desde la 1.193. |

## player_chat

Un jugador envió un mensaje de chat firmado. Se puede cancelar u ocultar con la máscara de filtro de vanilla, pero no modificar, para conservar la validez de la firma (D45).

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 10 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `message` | `str` | no | El mensaje. |
| `filter_mask` | `nbt` | sí | La máscara de filtro de vanilla: `type` y, si es parcial, `mask` como arreglo de enteros largos. Opcional. |
| `excluded_recipients` | [`list:handle:player`](README.md#handles) | sí | Identificadores de jugadores que no deben recibir el mensaje. Una lista ausente o vacía no excluye a nadie. Reemplazarla sustituye las exclusiones anteriores. Se puede excluir al remitente. Los identificadores duplicados, caducados o que no correspondan a jugadores no tienen efecto. Opcional. |
| `shown` | `nbt` | sí | Lo que se muestra en lugar del texto, que se sigue enviando tal como lo firmó su remitente. `lines` es una lista de compounds con `to`, una lista de identificadores de jugadores, y `text`, un componente de texto. Con `whole` en 1, `text` es la línea entera; si no, lo que va después del nombre del remitente. `console` es el componente de texto que recibe la consola. Si está vacío, no se registra nada. Quien no esté en ninguna línea recibe el mensaje tal cual. Desde 1.193. Opcional. |
| `by_plugin` | `bool` | no | Si un plugin hizo que lo dijera. Se omite si lo escribió él mismo. Opcional. |

## command_preprocess

Un comando está por ejecutarse: el de un jugador en su región, o el de la consola en la barrera de sincronización. Cambiar el `command` de la consola requiere `console`, y sin ella devuelve `missing_capability`.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que envió el comando. Se omite cuando viene de la consola. Opcional. |
| `command` | `str` | sí | El comando, sin la `/` que teclea un jugador. Uno cambiado para que empiece con `/` solo se ejecuta si el comando de un plugin tiene ese nombre, como `//set`. Si no, se descarta. |
| `rcon` | `bool` | no | Si llegó por RCON. Se omite en los demás casos. Opcional. |

## player_interact_block

Un jugador usó un objeto en un bloque o hizo clic en él con la mano vacía.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 12 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | El bloque. |
| `face` | [`enum:Face`](types.md#face) | no | La cara del bloque en la que se hizo clic. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que se usó. |
| `item` | `item` | no | El objeto de esa mano. Se omite si está vacía. Opcional. |
| `use_block` | `bool` | sí | Permite que el bloque pulsado responda, por ejemplo abriendo un menú. El valor inicial es `true`. Si el clic continúa, una instancia en vivo aún puede atenderlo y abrir su propio menú. |
| `use_item` | `bool` | sí | Permite que el bloque use el objeto de la mano y que este actúe o se coloque. El valor inicial es `true`. |
| `at` | `vec3` | no | En qué parte del bloque hizo clic, como un lugar del mundo. Desde la 1.193. |

## player_interact_entity

Un jugador usó un objeto en una entidad o hizo clic en ella con la mano vacía.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 13 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que se usó. |
| `drop_leads` | `bool` | sí | Indica si las riendas que se sueltan con este clic caen como objetos. El valor inicial es `true`. Usa `false` para evitar que caigan sin cancelar el clic. Desde 1.110. |
| `at` | `vec3` | no | En qué parte de la entidad hizo clic, desde sus pies. Desde la 1.193. |

## block_break

Un jugador rompió un bloque. Cancelar conserva el bloque. No se puede cancelar una rotura que actualiza un bloque que un plugin reclama con `block_rules`. Tampoco se puede si las recompensas de progreso que activa hacen algo que el servidor no puede deshacer, como ejecutar un comando de un plugin o cambiar a otro jugador u otra entidad. Para entonces ya no está el bloque, la función de recompensa se ha ejecutado y `event_cancel` devuelve `denied`. Aún se pueden cambiar `drops` y `xp`, excepto si ya se generó algo de esa clase, como el contenido de un cofre o la experiencia de un horno: `event_set_field` devuelve `denied` para esa clase.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 14 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | El bloque. |
| `state` | `u32` | no | Su ID de estado de bloque en tiempo de ejecución. |
| `drops` | `list:item` | sí | Los objetos que suelta. |
| `xp` | `i32` | sí | La experiencia que suelta. |
| `input_flags` | `i32` | no | Últimos controles de movimiento del cliente en el tick de ejecución de la rotura (incluidas las roturas secundarias): adelante 1, atrás 2, izquierda 4, derecha 8, saltar 16, agacharse 32, esprintar 64. Los bits superiores no definidos se ponen a cero. No indican teclas físicas ni prueban el movimiento. Opcional. |
| `drop_data` | `list:nbt` | sí | Lo que un plugin dio a las entidades de objeto que caen, un compound por cada elemento de `drops`, en el mismo orden. Cada uno se combina con su objeto cuando aparece, como `nbt` de `item_drop`, y el objeto recibe su `UUID`. Falta hasta que un plugin lo establece. Una lista de longitud distinta a la de `drops` no hace nada. Añadido en Calcite 1.193. Opcional. |
| `stays` | `bool` | no | Si el bloque se queda pase lo que pase con el evento, como un bloque de comandos con un jugador sin permiso. Solo lo reciben los plugins hechos para Paper; si no, se omite. Desde 1.193. Opcional. |
| `told` | `bool` | no | Si solo se trata de lo que cae, porque el plugin ya sabe que el bloque se rompe: hizo que el jugador lo rompiera con `break_block`, o el evento llega por segunda vez como pidió `drops_later`. Si no, se omite. Desde 1.193. Opcional. |
| `drops_later` | `i32` | sí | Vale 1 cuando los plugins con `follows = "paper"` pueden saber más tarde qué cae. Si uno pone 2, todos ellos reciben otra vez el evento, con `told`, cuando el bloque ya no está y la herramienta se ha desgastado. Entonces `drops` es lo que está a punto de caer. Con 0 no se avisa a nadie y, junto con `told`, 0 hace que no caiga ningún objeto. Si no, se omite. Desde 1.193. Opcional. |
| `data` | `nbt` | no | La entidad de bloque como era, cuando el evento llega otra vez como pidió `drops_later`. Si no, se omite. Desde 1.193. Opcional. |

## block_place

Un jugador está colocando un bloque. Se dispara antes de que el servidor escriba el bloque o gaste el objeto, así que cancelar deja sin cambios el mundo y la pila que tiene en la mano. Un plugin con `follows = "paper"` también lo recibe cuando un jugador cambia un bloque al usar un objeto en él, como al encender una vela. Ningún otro plugin lo recibe entonces.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 15 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | La posición donde se colocó. |
| `state` | `u32` | sí | Su ID de estado de bloque en tiempo de ejecución. |
| `against` | `block_pos` | no | El bloque contra el que se colocó. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que sostiene el bloque. Desde la 1.193. |
| `data` | `nbt` | sí | Lo que tendrá su entidad de bloque, tal como se lo da el objeto y como lo mostraría `block_entity_nbt_read`. Falta en un bloque que no tiene una. Lo que pone un manejador se le da cuando el bloque está colocado. Su `id`, `x`, `y` y `z` no se pueden cambiar. Desde la 1.193. Opcional. |

## item_drop

Un jugador está soltando un objeto. Cancelar lo deja donde estaba. Cuando un jugador en creativo suelta algo se crea un objeto nuevo, así que cancelarlo no añade nada a su inventario. Cuando lo suelta de la mano, un plugin con `follows = "paper"` encuentra el objeto ya fuera de su ranura. Lo que ponga ahí se queda, y el objeto cae igualmente o va a otra ranura si se cancela. Los demás plugins encuentran la ranura como estaba. Al soltar algo desde una ventana ocurre lo mismo, pero solo mientras ningún otro plugin escuche este evento.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `item` | `item` | sí | La pila que se soltó. |
| `uuid` | `str` | no | El UUID que tendrá la entidad del objeto. Aún no está en el mundo. Opcional. |
| `entity_id` | `i32` | no | El número con el que la conocerán los clientes. Opcional. |
| `nbt` | `nbt` | sí | Lo que guardará esa entidad, como lo daría `entity_nbt_read` pero sin la pila. Los cambios se combinan con ella al aparecer. Su `id`, `UUID` y `Pos` no se pueden cambiar. Opcional. |
| `spawns` | `bool` | sí | Ponlo a falso para que la pila desaparezca: sale del inventario y no aparece nada. Cancelar tiene prioridad. Opcional. |

## item_pickup

Un jugador está a punto de recoger una entidad de objeto.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 17 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad de objeto. |
| `item` | `item` | sí | Su pila de objetos. Otra puesta aquí se recoge en su lugar. Se puede cambiar desde 1.193. |
| `remaining` | `i32` | no | Cuántos objetos quedarían en el suelo con el inventario que había antes de ejecutar los manejadores. Desde 1.108. |
| `show_pickup` | `bool` | sí | Indica si se envía la animación de recogida a quienes ven el objeto cuando se recoge la pila entera. Empieza en true. Los clientes reproducen con ella el sonido de recogida. Desde 1.108. |

## item_consumed

Un jugador terminó de comer o beber un objeto. Cancelar conserva el objeto y no aplica el efecto. Un plugin con `follows = "paper"` también lo recibe cuando un jugador ha usado un pincel, un catalejo, un cuerno de cabra o un saco todo el tiempo que se puede de una vez. Ningún otro plugin lo recibe entonces.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `item` | `item` | sí | La pila. Si se pone otra, se consume esa en su lugar y lo que quede de ella pasa a la mano. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano en la que está. Opcional. |
| `replacement` | `item` | sí | Lo que habrá después en esa mano, si ha de ser algo distinto de lo habitual. Opcional. |

## inventory_click

Un jugador hizo clic en un contenedor abierto o en su inventario, incluidos los contenedores virtuales.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 19 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `inventory` | [`handle:inventory`](README.md#handles) | no | El inventario abierto. |
| `slot` | `i32` | no | La ranura, o -999 si se hizo clic fuera de la ventana. |
| `button` | `i32` | no | El botón del ratón o la tecla de la barra rápida. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | no | La acción del clic. |
| `carried` | `item` | no | La pila en el cursor, omitida si está vacía. Opcional. |
| `reserved_view` | `i64` | no | El número de vista del menú reservado. Desde la versión 1.62. Opcional. |
| `reserved_by` | `str` | no | El plugin propietario de esta vista reservada. Desde la versión 1.62. Opcional. |
| `loot_prepare` | `bool` | no | Vale `true` en la segunda llamada, que solo recibe el propietario una vez superadas las demás comprobaciones. Desde la versión 1.62. Opcional. |
| `loot_approve` | `bool` | sí | Solo el propietario puede aprobar el clic. Debe indicar `true` en ambas llamadas y puede retirar la aprobación con `false`. Desde la versión 1.62. Opcional. |
| `menu` | `i64` | no | El número del menú, como lo da `menu_info`. Opcional. |
| `accepts` | `bool` | no | Si la ranura acepta lo que el clic pondría en ella: lo que hay en el cursor o, en un intercambio, en la otra ranura. Se omite fuera de la ventana. Opcional. |
| `gives` | `bool` | no | Si el jugador puede tomar lo que hay en la ranura. Opcional. |
| `most` | `i32` | no | Cuántos de lo que el clic pondría ahí caben en la ranura. Opcional. |
| `clicked` | `item` | no | Lo que había en la ranura al hacer clic, omitido si estaba vacía. Un manejador anterior puede haber puesto otra cosa desde entonces. Añadido en Calcite 1.193. Opcional. |
| `info` | `nbt` | no | Lo que `menu_info` decía del menú al hacer clic. Un manejador anterior puede haberlo cerrado desde entonces. Añadido en Calcite 1.193. Opcional. |

## container_open

Un jugador está abriendo un contenedor.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 20 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | El bloque del contenedor. Se omite si no tiene bloque, como el contenedor de una entidad. Opcional. |
| `inventory` | [`handle:inventory`](README.md#handles) | no | El inventario del contenedor. |
| `reserved_by` | `str` | no | El plugin que reservó este contenedor aún sin abrir. Desde la versión 1.62. Opcional. |
| `loot_action` | [`enum:LootAction`](types.md#lootaction) | sí | Solo el propietario puede solicitar `roll` (botín nuevo) o `resume` (retomar una vista guardada). Con `none` retira la solicitud. Desde la versión 1.62. Opcional. |
| `loot_result` | [`enum:LootAction`](types.md#lootaction) | no | Solo el propietario recibe el resultado. Con `resume` el inventario está vacío y con `roll` contiene el nuevo botín. Desde la versión 1.62. Opcional. |
| `info` | `nbt` | no | Lo que `menu_info` dirá del menú; se omite para uno virtual. Opcional. |
| `title` | `text` | sí | El título que ve el jugador. Solo puede cambiarlo un plugin cuya `api_version` sea 1.193 o posterior. Opcional. |

## container_close

Un jugador cerró un contenedor.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `inventory` | [`handle:inventory`](README.md#handles) | no | El inventario del contenedor. |
| `info` | `nbt` | no | Lo que `menu_info` decía del menú. Opcional. |
| `reason` | `str` | no | Por qué se cerró: `player`, `open_new` por otro menú, `plugin`, `cant_use`, `death`, `teleport`, `disconnect` o `unknown`. Opcional. |

## craft_item

Un jugador está recogiendo el resultado de una fabricación.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 22 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `recipe` | `str` | no | El ID de la receta. |
| `result` | `item` | sí | El resultado. |
| `grid` | `nbt` | no | Pilas al inicio de esta tanda por índice de casilla, desde cero y por filas. Se omiten las casillas vacías. |
| `width` | `i32` | no | Ancho de la cuadrícula, 2 para el inventario o 3 para la mesa. |
| `batch` | `i32` | no | Número de tanda en este clic, empezando en uno. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | no | La acción del clic. |
| `button` | `i32` | no | El botón del ratón o la tecla de la barra de acceso rápido. |

## entity_spawn

Una entidad está a punto de llegar a un mundo, sea cual sea su origen. Cancelar impide que llegue. Todavía no está allí: solo los manejadores del evento pueden leerla, y lo que pidan se hace cuando ya está. No lo disparan lo que vuelve con un chunk guardado o con un jugador, lo que pasa por un portal ni los jugadores.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 23 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | no | El motivo por el que aparece la entidad. |
| `parent` | [`handle:entity`](README.md#handles) | no | Presente al duplicarse un shulker: el shulker original, que ya se ha teletransportado. Cancelar impide la aparición del duplicado y deja al original en su destino. Es posible que versiones posteriores lo incluyan en otras apariciones, así que comprueba el tipo de la entidad. Opcional. |
| `orb_source` | [`enum:OrbSource`](types.md#orbsource) | no | Qué dio lugar a este nuevo orbe de experiencia, si se conoce. Desde 1.114. Versiones posteriores pueden incluirlo en otros orbes, así que si falta trátalo como desconocido. Opcional. |

## entity_remove

Una entidad desapareció para siempre: murió, se descartó o desapareció por sí sola. Se dispara después de los turnos de los mobs de ese tick, y solo sus manejadores pueden leer aún la entidad, tal como era al irse. No lo disparan lo que se descarga con su chunk o con su jugador, lo que pasa por un portal ni los jugadores.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 24 | 1.0 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. |
| `reason` | `str` | no | El motivo de eliminación de vanilla: `killed`, también con `/kill`, o `discarded` para todo lo demás. |

## entity_damage

Un jugador o una criatura está a punto de recibir daño. Si lo cancelas, es como si el golpe nunca hubiera llegado.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 25 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. |
| `source` | [`handle:registry_entry`](README.md#handles) | no | El tipo de daño. |
| `attacker` | [`handle:entity`](README.md#handles) | no | La entidad atacante, si la hay. Opcional. |
| `amount` | `f32` | sí | El daño antes del escudo y la armadura. Durante el enfriamiento de daño es solo lo que supera al golpe anterior. Finito y como mínimo 0. |
| `knockback` | `f64` | sí | La intensidad del empujón que acompaña al daño. Finita y como mínimo 0. |
| `context_owner` | `str` | no | ID del plugin que aportó el contexto. Opcional. |
| `context` | `nbt` | no | El compuesto que el plugin aportó para este golpe. Opcional. |
| `gone` | `nbt` | no | Lo que nombra el evento y ya no está, como una bola de nieve que dio en algo o una TNT que estalló. Una lista de compounds: los handles `entity` y `world`, y `body`, sus datos guardados con `id` y `UUID`. Lo envían los servidores desde la 1.193. Opcional. |
| `guards` | `nbt` | no | Lo que lo protege, cada parte un double, que falta si no hace nada. Lo que aún se quitará de `amount`, en este orden: `shield`, la parte que para un escudo levantado; `armor` y `toughness`, sus puntos; `resistance` y `enchantments`, la parte que quita cada uno; y `absorption`, sus puntos. Lo que `amount` ya incluye: `last`, lo que cubre el golpe anterior; `cold`, cuánto más daño le hace el frío; y `hat`, la parte que quita su casco. Añadido en Calcite 1.193. Opcional. |
| `final` | `f32` | sí | No se envía nunca. Indícalo para que se quite exactamente esa cantidad, lo proteja lo que lo proteja, aunque la absorción toma antes su parte. Finito y como mínimo 0. Añadido en Calcite 1.193. Opcional. |
| `critical` | `bool` | no | Si es el golpe crítico de un jugador. Añadido en Calcite 1.193. Opcional. |
| `sweep` | `bool` | no | Si el ataque de barrido de un jugador la alcanza junto a quien recibió el golpe. Añadido en Calcite 1.193. Opcional. |
| `direct` | [`handle:entity`](README.md#handles) | no | Lo que le dio, si no es `attacker`, como la flecha. Lo envían los servidores desde la 1.193. Opcional. |

## entity_death

Una criatura está a punto de morir. Si se cancela, sigue viva con `revive` de salud y no cae nada (añadido en Calcite 1.193). Para entonces, a quien la mató ya se le ha atribuido la baja y un asaltante ya ha dejado su invasión.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 26 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. |
| `killer` | [`handle:player`](README.md#handles) | no | El jugador que le hizo daño en los últimos 100 ticks, si lo hay. Opcional. |
| `weapon` | `item` | no | Una instantánea del arma de quien mató a la criatura, en el momento de su muerte. Opcional. |
| `drops` | `list:item` | sí | Los objetos que suelta. |
| `xp` | `i32` | sí | La experiencia que suelta. |
| `source` | [`handle:registry_entry`](README.md#handles) | no | Tipo de daño que mató a la víctima, si se conoce. Opcional. |
| `attacker` | [`handle:player`](README.md#handles) | no | Jugador conectado que causó el daño mortal, si se conoce. La baja puede atribuirse a otro. Opcional. |
| `direct` | `bool` | no | Indica si la entidad causante infligió el daño directamente, cuando se conocen ambas entidades. Opcional. |
| `revive` | `f32` | sí | La salud con la que se queda si se cancela la muerte, mayor que 0 y como mucho su salud máxima. Si falta, es su salud máxima. Añadido en Calcite 1.193. Opcional. |
| `sound` | `str` | sí | El ID del sonido con el que muere, como `minecraft:entity.zombie.death`. Si falta, no se oye nada. Añadido en Calcite 1.193. Opcional. |
| `sound_category` | `str` | sí | Como qué suena, con el nombre que le da `/playsound`, como `hostile`. Añadido en Calcite 1.193. Opcional. |
| `sound_volume` | `f32` | sí | Su volumen, 1 es lo normal. Añadido en Calcite 1.193. Opcional. |
| `sound_pitch` | `f32` | sí | Su tono, 1 es lo normal. Añadido en Calcite 1.193. Opcional. |
| `by` | [`handle:entity`](README.md#handles) | no | Quien causó el daño mortal, sea un jugador o no, si se conoce. Añadido en Calcite 1.193. Opcional. |
| `dealt_by` | [`handle:entity`](README.md#handles) | no | Lo que lo infligió, como la flecha o la TNT, si se conoce. Es lo mismo que `by` si lo hizo por sí mismo. Añadido en Calcite 1.193. Opcional. |
| `gone` | `nbt` | no | Lo que nombra el evento y ya no está, como una bola de nieve que dio en algo o una TNT que estalló. Una lista de compounds: los handles `entity` y `world`, y `body`, sus datos guardados con `id` y `UUID`. Lo envían los servidores desde la 1.193. Opcional. |

## entity_heal

Un jugador o una criatura está a punto de recuperar salud.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 27 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. |
| `amount` | `f32` | sí | Puntos de salud, finitos y como mínimo 0. |
| `reason` | `str` | no | El motivo: `eating`, `peaceful`, `regen`, `magic`, `wither` o `plugin`. |
| `source` | [`enum:HealSource`](types.md#healsource) | no | La acción que restaura la salud. Desde la versión 1.111. Los servidores anteriores solo indican la causa en `reason`. Opcional. |

## effect_apply

Antes de aplicar un efecto de poción o de un objeto consumible a un objetivo. Cancelar omite solo esa dosis.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 28 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. |
| `effect` | [`handle:registry_entry`](README.md#handles) | no | El efecto de estado. |
| `duration` | `i32` | sí | Duración en ticks tras el ajuste del juego, o -1 para una duración infinita. Admite valores positivos o -1. Solo lectura cuando `instant` es true. |
| `amplifier` | `i32` | sí | El nivel menos uno, de 0 a 255. |
| `cause` | `str` | no | Cómo se aplicó. Puede ser `drink`, `consume`, `splash`, `cloud`, `arrow` o `plugin`, este último para lo que un plugin da a una criatura con `told` en su `entity_act`. |
| `instant` | `bool` | no | Indica si esta dosis se aplica de inmediato en lugar de añadirse como efecto activo. Cuando es true, `duration` y `flags` son de solo lectura. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que recibe el efecto. Se omite para las criaturas. Opcional. |
| `potion` | `str` | no | ID de la poción base con su espacio de nombres y el prefijo `long_` o `strong_`, si lo lleva. Se omite si no hay poción base. Opcional. |
| `source_uuid` | `str` | no | UUID de quien consumió el objeto, lanzó la poción o disparó la flecha, o del dueño de la nube, si se conoce. Opcional. |
| `flags` | `u32` | sí | Los mismos bits que en entity_add_effect. Suma 1 para ambiente, 2 para partículas y 4 para el icono. Solo lectura cuando `instant` es true. |
| `current_duration` | `i32` | no | Ticks restantes del efecto activo de este tipo al enviar el evento, o -1 si es infinito. Se omite si no hay ninguno. Opcional. |
| `current_amplifier` | `i32` | no | Amplificador del efecto activo. No incluye efectos ocultos. Opcional. |
| `current_flags` | `u32` | no | Indicadores de presentación del efecto activo, con los mismos bits que flags. Opcional. |
| `cloud_uuid` | `str` | no | UUID de la nube de efecto de área. Se mantiene entre dosis de la misma nube. Solo aparece para esas dosis. Opcional. |

## projectile_hit

Un proyectil va a impactar en una entidad o un bloque. Al cancelar un impacto en una entidad, el proyectil sigue volando y la deja atrás. Al cancelar un impacto en un bloque, el bloque queda como estaba y el proyectil no hace allí lo que haría.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 29 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | no | El proyectil. |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad alcanzada, si la hay. Opcional. |
| `pos` | `block_pos` | no | El bloque alcanzado, si lo hay. Opcional. |
| `face` | [`enum:Face`](types.md#face) | no | La cara de ese bloque. Añadido en Calcite 1.193. Opcional. |

## explosion

Una explosión está a punto de romper bloques y dañar entidades. Cancelarla lo detiene todo, también su sonido. Un creeper cuya explosión se cancela se queda, sin encender. Un manejador puede quitar bloques de `blocks`; los que añada se ignoran. Al cambiar `power` se vuelven a calcular los bloques, y entonces `blocks` se ignora. Para mantener las explosiones fuera de un lugar, `world_guards_set` lo hace sin una llamada.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 30 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `center` | `vec3` | no | Su centro. |
| `power` | `f32` | sí | La potencia de la explosión. |
| `blocks` | `list:block_pos` | sí | Los bloques que rompe la explosión. |
| `entities` | [`list:handle:entity`](README.md#handles) | no | Las entidades que alcanza la explosión. |
| `cause` | `i32` | no | Qué tipo de explosión es, con los números de causa de `world_guards_set`: 4 dinamita, 5 creeper, 6 bola de fuego, 7 wither y 8 cualquier otra. Lo envían los servidores desde la 1.11. Opcional. |
| `source` | `str` | no | El tipo de la entidad que explotó, como `minecraft:tnt`, o vacío si no la hay, como con una cama. Lo envían los servidores desde la 1.11. Opcional. |
| `actor` | `nbt` | no | Quien la provocó, como compuesto con el `uuid` en cuatro enteros, si el servidor lo sabe. Lo envían los servidores desde la 1.11. Opcional. |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad que explotó, si sigue en el mundo. La dinamita encendida y los cristales del End ya no están entonces. Lo envían los servidores desde la 1.193. Opcional. |
| `uuid` | `str` | no | El UUID de la entidad que explotó, siga o no, si el servidor lo sabe. Lo envían los servidores desde la 1.193. Opcional. |
| `fire` | `bool` | sí | Si deja fuego donde rompe bloques. Lo envían los servidores desde la 1.193. Opcional. |
| `gone` | `nbt` | no | Lo que nombra el evento y ya no está, como una bola de nieve que dio en algo o una TNT que estalló. Una lista de compounds: los handles `entity` y `world`, y `body`, sus datos guardados con `id` y `UUID`. Lo envían los servidores desde la 1.193. Opcional. |

## entity_target

Una criatura está eligiendo un nuevo objetivo.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 31 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La criatura. |
| `target` | [`handle:entity`](README.md#handles) | sí | El nuevo objetivo. Se omite si no hay ninguno. Opcional. |

## portal_use

Un jugador u otra entidad va a atravesar un portal, antes de que se construya la salida.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 32 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. |
| `from` | [`handle:world`](README.md#handles) | no | El mundo del que sale la entidad. |
| `to` | [`handle:world`](README.md#handles) | sí | El mundo al que va. Se puede cambiar en un portal del Nether, y cuando un jugador cruza uno del End. En los demás casos el cambio devuelve `denied`. Solo a un jugador se lo puede llevar dentro del mundo en el que está: otra entidad se queda donde está. |
| `entry` | `block_pos` | no | El bloque del portal en `from` que inició el viaje. Para un espectador es el bloque en el que hizo clic. Desde 1.115. |
| `gateway_exact` | `bool` | no | Solo para una puerta del End. Indica si usa el bloque exacto del enlace. Opcional. |
| `gateway_link` | `block_pos` | no | El bloque de salida guardado, si existe. La búsqueda puede elegir otro punto de llegada. Opcional. |
| `gateway_destination` | `vec3` | sí | Llegada exacta en el mismo mundo para este viaje. Requiere `world_write`. Opcional. |
| `kind` | `str` | no | De qué tipo: `nether`, `end` o `gateway`. Lo envían los servidores desde la 1.193. Opcional. |
| `at` | `vec3` | sí | Adónde lo lleva, antes de buscar allí una salida. Se puede cambiar en un portal del Nether, y cuando un jugador cruza uno del End, que entonces lo lleva a ese lugar exacto. Lo envían los servidores desde la 1.193. Opcional. |
| `search_radius` | `i32` | sí | A qué distancia busca allí un portal, en bloques, 256 como mucho. Solo para un portal del Nether, desde la 1.193. Opcional. |
| `creates` | `bool` | sí | Si se construye un portal cuando no hay ninguno. Sin él no va a ninguna parte. Solo para un portal del Nether, desde la 1.193. Opcional. |
| `creation_radius` | `i32` | sí | A qué distancia busca sitio para construir uno, 64 como mucho. Solo para un portal del Nether, desde la 1.193. Opcional. |

## chunk_load

Se cargó un chunk en la región.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 33 | 1.0 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `chunk` | [`handle:chunk`](README.md#handles) | no | El chunk. |
| `generated` | `bool` | no | Si acaba de generarse. |
| `x` | `i32` | no | Su X, en chunks. Lo envían los servidores desde la 1.193. Opcional. |
| `z` | `i32` | no | Su Z, en chunks. Lo envían los servidores desde la 1.193. Opcional. |

## chunk_unload

Un chunk está a punto de descargarse.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `chunk` | [`handle:chunk`](README.md#handles) | no | El chunk. |
| `x` | `i32` | no | Su X, en chunks. Lo envían los servidores desde la 1.193. Opcional. |
| `z` | `i32` | no | Su Z, en chunks. Lo envían los servidores desde la 1.193. Opcional. |

## block_physics

Un bloque va a reaccionar al cambio de un vecino. Cancelar omite la actualización.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 35 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque que se actualizó. |
| `state` | `u32` | no | Su ID de estado de bloque en tiempo de ejecución. |
| `source` | `block_pos` | no | El bloque vecino que cambió. |

## redstone_change

Está cambiando la potencia del polvo de redstone. Los demás componentes no disparan este evento. Un `new_power` modificado se limita a valores de 0 a 15.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 36 | 1.0 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El componente de redstone. |
| `old_power` | `i32` | no | Su potencia antes del cambio. |
| `new_power` | `i32` | sí | Su potencia después del cambio. |

## piston_move

Un pistón va a extenderse o retraerse.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 37 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El pistón. |
| `extending` | `bool` | no | Si el pistón se extiende. |
| `blocks` | `list:block_pos` | no | Los bloques que mueve el pistón. |
| `destroyed` | `list:block_pos` | no | Los bloques que rompe. Desde 1.5. |
| `affected` | `list:block_pos` | no | Cada posición que cambiaría el movimiento, una sola vez: el pistón, su cabeza, las posiciones de origen y destino de los bloques movidos, los bloques rotos y dónde la retracción de un pistón pegajoso detiene un bloque que aún se mueve. Desde 1.5. |

## weather_change

Está cambiando el clima de un mundo.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 38 | 1.0 | global | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `raining` | `bool` | sí | Si llueve. |
| `thundering` | `bool` | sí | Si hay truenos. |
| `was_raining` | `bool` | no | Si llovía antes. Lo envían los servidores desde la 1.193. Opcional. |
| `was_thundering` | `bool` | no | Si había truenos antes. Lo envían los servidores desde la 1.193. Opcional. |
| `cause` | `i32` | no | Qué lo cambia: 0 el propio tiempo, 1 una noche pasada durmiendo, 2 un plugin y 3 un comando. Lo envían los servidores desde la 1.193. Opcional. |

## tick_start

Comienza un tick.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 39 | 1.0 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `tick` | `i64` | no | El tiempo de juego. |

## tick_end

Terminó la fase de procesamiento del mundo de un tick, en cada región y en la fase global.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 40 | 1.0 | region, global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `tick` | `i64` | no | El tiempo de juego. |
| `took` | `i64` | no | Cuánto ha durado el tick hasta ahora, en nanosegundos. Añadido en Calcite 1.193. |
| `left` | `i64` | no | Cuánto falta para el siguiente tick, en nanosegundos. Menos de 0 si ya va con retraso. Añadido en Calcite 1.193. |

## datapack_reload

Se recargaron los paquetes de datos, con `/reload` o al cambiar qué paquetes están seleccionados. Las etiquetas resueltas pueden haber cambiado.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 41 | 1.0 | global | no | `core` |

## server_started

El servidor terminó de iniciarse y ya admite conexiones de jugadores.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 42 | 1.0 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `game_port` | `i32` | no | El puerto TCP de Java al arrancar. Solo aparece si se conoce el puerto y está activo el proveedor de identidad local configurado. Opcional. |

## server_stopping

El servidor se está deteniendo, antes de guardar.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 43 | 1.0 | global | no | `core` |

## autosave

Comienza un guardado automático. Los datos de los plugins se guardan junto con él.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 44 | 1.0 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo, cuando un plugin hecho para Paper hizo guardar solo este. Solo se avisa a otros plugins con `follows = "paper"`. Se omite cuando son todos los mundos. Opcional. |

## plugin_enabled

Otro plugin terminó de cargarse.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 45 | 1.0 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `plugin` | `str` | no | Su ID. |

## plugin_disabled

Se desactivó o descargó otro plugin.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 46 | 1.0 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `plugin` | `str` | no | Su ID. |
| `reason` | `str` | no | El motivo: `unload`, `reload`, `faults` o `budget`. |

## player_login

Un cliente inició sesión y el servidor comprobó el veto, la lista blanca y si quedaban plazas. Si el servidor rechaza el acceso, el evento empieza cancelado con el motivo. Cancelar rechaza el acceso con el motivo. Deshacer la cancelación permite pasar la comprobación que lo rechazó; las demás siguen aplicándose. El servidor se detiene mientras se ejecutan sus controladores, así que pueden consultar una base de datos o la web y esperar la respuesta con `async_wait`. Ningún otro evento de un inicio de sesión lo permite.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 47 | 1.0 | net | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | no | La conexión. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `address` | `str` | no | La dirección del cliente, o la que reenvió el proxy. |
| `transferred` | `bool` | no | Si la conexión se inició por una transferencia. |
| `reason` | `text` | sí | El motivo por el que se rechaza el acceso si se cancela. |

## player_transfer

Un jugador va a ser transferido a otro servidor mediante `/transfer` o `player_transfer`. Cancelar hace que se quede aquí. Los traslados del propio reinicio en caliente no disparan este evento.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 48 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `host` | `str` | sí | El nombre de host o la dirección del servidor. Si está vacío, se conserva el valor anterior. |
| `port` | `i32` | sí | El puerto del servidor. Si está fuera del intervalo de 1 a 65535, se conserva el valor anterior. |

## hot_restart_adopt

Un reinicio en caliente traspasó un jugador a este proceso. Este evento sustituye a `player_join` y no envía un mensaje de entrada.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 49 | 1.0 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `how` | [`enum:Adoption`](types.md#adoption) | no | Cómo se realizó el traspaso. |
| `connection` | [`handle:connection`](README.md#handles) | no | La conexión. |
| `address` | `str` | no | La dirección del cliente, o la que reenvió el proxy. |
| `transferred` | `bool` | no | Si la conexión se inició por una transferencia. |

## player_move

Un jugador se movió o giró por su cuenta, antes de `player_move_block`. Cancelar lo devuelve a la posición y orientación anteriores.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 50 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `from` | `vec3` | no | La posición anterior del jugador. |
| `to` | `vec3` | no | La posición a la que va el jugador. |
| `from_yaw` | `f32` | no | El ángulo horizontal antes del cambio. |
| `from_pitch` | `f32` | no | El ángulo vertical antes del cambio. |
| `to_yaw` | `f32` | no | El ángulo horizontal después del cambio. |
| `to_pitch` | `f32` | no | El ángulo vertical después del cambio. |

## tab_complete

Un jugador solicitó sugerencias para un comando. El host envía las primeras 1000 que queden tras los manejadores.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 51 | 1.0 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `command` | `str` | no | Lo que escribió el jugador, sin la barra inicial. |
| `suggestions` | `list:str` | sí | Las sugerencias, cada una para reemplazar el mismo tramo del comando. |
| `from` | `i32` | sí | Dónde empieza esa parte en `command`, en unidades UTF-16. Se mantiene dentro del comando. Añadido en Calcite 1.193. |
| `length` | `i32` | sí | La longitud de esa parte, en unidades UTF-16. Añadido en Calcite 1.193. |
| `tooltips` | `list:nbt` | sí | Lo que el cliente muestra sobre la sugerencia bajo el puntero: una lista de compounds, cada uno con la sugerencia en `text` y un componente de texto en `tooltip`. Las que no tienen descripción no aparecen. Añadido en Calcite 1.193. |

## virtual_interact

Un jugador atacó o usó una entidad falsa visible. Solo el plugin propietario recibe este evento, con cargo al presupuesto del cliente. No se ejecuta ninguna acción de entidad de vanilla. El cliente proporciona los campos `hand`, `hit` y `secondary`.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 52 | 1.0 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `object` | [`handle:virtual_object`](README.md#handles) | no | El objeto virtual de la entidad falsa activa, no su ID de red. |
| `action` | [`enum:VirtualInteractAction`](types.md#virtualinteractaction) | no | Atacar o interactuar. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano utilizada. Se omite en los ataques. Opcional. |
| `hit` | `vec3` | no | La posición del impacto relativa a la entidad. Se omite en los ataques. Opcional. |
| `secondary` | `bool` | no | Si el jugador mantenía pulsado el control para agacharse. Se omite en los ataques. Opcional. |

## player_death

Un jugador está a punto de morir, antes de que se avise a nadie y antes de que caiga nada. Si se cancela, sigue vivo con `revive` de salud y no ocurre nada más de su muerte (añadido en Calcite 1.193). Con `keepInventory` activado (o para un espectador), `drops` está vacío y `xp` es 0. Los objetos con maldición de desaparición y las otras tablas de botín no están en `drops`.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 53 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | Dónde murió. |
| `drops` | `list:item` | sí | Las pilas del inventario y del equipo que suelta, en orden de ranura. |
| `xp` | `i32` | sí | La experiencia que suelta. |
| `source` | [`handle:registry_entry`](README.md#handles) | no | Tipo de daño que mató a la víctima, si se conoce. Opcional. |
| `attacker` | [`handle:player`](README.md#handles) | no | Jugador conectado que causó el daño mortal, si se conoce. La baja puede atribuirse a otro. Opcional. |
| `direct` | `bool` | no | Indica si la entidad causante infligió el daño directamente, cuando se conocen ambas entidades. Opcional. |
| `killer` | [`handle:player`](README.md#handles) | no | Jugador conectado al que se atribuye la baja, si lo hay. Opcional. |
| `weapon` | `item` | no | Instantánea del arma del jugador al que se atribuye la baja en el momento de la muerte. Opcional. |
| `message` | `text` | sí | Lo que se dice a todos y muestra la pantalla de muerte. Si falta, no se avisa a nadie y la pantalla no da ningún motivo. Añadido en Calcite 1.193. Opcional. |
| `screen_message` | `text` | sí | Lo que muestra la pantalla de muerte en lugar de `message`. Añadido en Calcite 1.193. Opcional. |
| `show_messages` | `bool` | sí | Si se muestra `message`, como diga `showDeathMessages` salvo que un manejador lo cambie. Añadido en Calcite 1.193. Opcional. |
| `keep_inventory` | `bool` | sí | Si conserva lo que lleva, como diga `keepInventory` salvo que un manejador lo cambie. `drops` cae en cualquier caso. Añadido en Calcite 1.193. Opcional. |
| `keep_level` | `bool` | sí | Si conserva su experiencia, como diga `keepInventory` salvo que un manejador lo cambie. `xp` cae en cualquier caso. Añadido en Calcite 1.193. Opcional. |
| `keep_items` | `list:item` | sí | Objetos que conserva cuando pierde el resto. Quítalos de `drops` o habrá dos de cada uno. Añadido en Calcite 1.193. Opcional. |
| `respawn_xp` | `i32` | sí | Puntos de experiencia que recibe al reaparecer, salvo que `keep_level` esté activado. Añadido en Calcite 1.193. Opcional. |
| `respawn_level` | `i32` | sí | El nivel con el que reaparece, antes de sumar `respawn_xp`, salvo que `keep_level` esté activado. Añadido en Calcite 1.193. Opcional. |
| `respawn_total_xp` | `i32` | sí | La experiencia total con la que reaparece, antes de sumar `respawn_xp`, salvo que `keep_level` esté activado. Añadido en Calcite 1.193. Opcional. |
| `revive` | `f32` | sí | La salud con la que se queda si se cancela la muerte, mayor que 0 y como mucho su salud máxima. Si falta, es su salud máxima. Añadido en Calcite 1.193. Opcional. |
| `sound` | `str` | sí | El ID del sonido que los demás oyen cuando muere, como `minecraft:entity.player.death`. Si falta, no se oye nada. Añadido en Calcite 1.193. Opcional. |
| `sound_category` | `str` | sí | Como qué suena, con el nombre que le da `/playsound`, como `player`. Añadido en Calcite 1.193. Opcional. |
| `sound_volume` | `f32` | sí | Su volumen, 1 es lo normal. Añadido en Calcite 1.193. Opcional. |
| `sound_pitch` | `f32` | sí | Su tono, 1 es lo normal. Añadido en Calcite 1.193. Opcional. |
| `by` | [`handle:entity`](README.md#handles) | no | Quien causó el daño mortal, sea un jugador o no, si se conoce. Añadido en Calcite 1.193. Opcional. |
| `dealt_by` | [`handle:entity`](README.md#handles) | no | Lo que lo infligió, como la flecha o la TNT, si se conoce. Es lo mismo que `by` si lo hizo por sí mismo. Añadido en Calcite 1.193. Opcional. |
| `gone` | `nbt` | no | Lo que nombra el evento y ya no está, como una bola de nieve que dio en algo o una TNT que estalló. Una lista de compounds: los handles `entity` y `world`, y `body`, sus datos guardados con `id` y `UUID`. Lo envían los servidores desde la 1.193. Opcional. |

## player_swing

El cliente pidió una animación de la mano principal. Al cancelarla, los demás jugadores no la ven. La fuerza del ataque se reinicia igualmente. Se puede cancelar desde 1.113.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 54 | 1.1 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano principal. |
| `item` | `item` | no | El objeto de la mano principal, si no está vacía. Opcional. |
| `sneaking` | `bool` | no | Si el servidor considera que el jugador está agachado. |
| `block` | `block_pos` | no | El bloque al que mira, si hay uno a su alcance y ninguna entidad delante. Desde la 1.193. Opcional. |
| `face` | [`enum:Face`](types.md#face) | no | La cara de ese bloque a la que mira. Desde la 1.193. Opcional. |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad que mira, si hay una a su alcance y ningún bloque delante. Desde la 1.193. Opcional. |

## player_slot_change

El cliente pidió otra ranura. Cancelarlo mantiene y reenvía la anterior sin interrumpir el uso del objeto.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 55 | 1.1 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `old_slot` | `i32` | no | La ranura actual, de 0 a 8. |
| `new_slot` | `i32` | no | La ranura solicitada, de 0 a 8. |

## falling_block_land

Un bloque en caída se asentó o soltará un objeto. No se emite si se aplaza el aterrizaje o caduca la entidad.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 56 | 1.1 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad, consultable durante el evento. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo donde aterrizó. |
| `pos` | `block_pos` | no | La posición de aterrizaje. |
| `state` | `u32` | no | El estado del bloque que se asentó o cayó. |
| `dropped` | `bool` | no | Si suelta un objeto en lugar de asentarse. |

## resource_pack_status

El cliente comunicó un estado del paquete. En configuración se usa el ámbito de red y en juego el de región. No cambia el manejo de paquetes obligatorios.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 57 | 1.1 | net, region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | no | La conexión en configuración. Opcional. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador en juego. Opcional. |
| `pack` | `str` | no | El UUID del paquete con guiones. |
| `action` | [`enum:ResourcePackAction`](types.md#resourcepackaction) | no | El estado comunicado. |

## player_break_check

Un jugador está a punto de minar un bloque. Cancelar evita la rotura antes de que cambien el bloque, la herramienta, los objetos que se sueltan o las recompensas de los progresos.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 58 | 1.2 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque. |
| `state` | `u32` | no | El ID del estado del bloque en tiempo de ejecución antes de la extracción. |
| `op` | `i64` | no | El número de operación en esta sesión del servidor. |
| `origin` | `i64` | no | El número de operación de la rotura directa. Coincide con `op` si la rotura es directa. |
| `secondary` | `bool` | no | Indica si un plugin solicitó esta rotura. |
| `input_flags` | `i32` | no | Últimos controles de movimiento del cliente en el tick de ejecución de la rotura (incluidas las roturas secundarias): adelante 1, atrás 2, izquierda 4, derecha 8, saltar 16, agacharse 32, esprintar 64. Los bits superiores no definidos se ponen a cero. No indican teclas físicas ni prueban el movimiento. Opcional. |

## player_mined

Un jugador en supervivencia extrajo un bloque. Solo una rotura directa puede iniciar otra serie de solicitudes. Requiere `mine_as_player`.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 59 | 1.2 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque. |
| `state` | `u32` | no | El ID del estado del bloque en tiempo de ejecución antes de la extracción. |
| `op` | `i64` | no | El número de operación en esta sesión del servidor. |
| `origin` | `i64` | no | El número de operación de la rotura directa. Coincide con `op` si la rotura es directa. |
| `secondary` | `bool` | no | Indica si un plugin solicitó esta rotura. |
| `xp` | `i32` | no | Experiencia directa que sigue en la cola tras los cambios en las recompensas. Vale cero si no está disponible. |
| `instant_xp` | `bool` | sí | Usa true para solicitar la recogida inmediata de esta recompensa. Por defecto vale false. El servidor repara el equipo apto y entrega el resto al jugador. |
| `input_flags` | `i32` | no | Últimos controles de movimiento del cliente en el tick de ejecución de la rotura (incluidas las roturas secundarias): adelante 1, atrás 2, izquierda 4, derecha 8, saltar 16, agacharse 32, esprintar 64. Los bits superiores no definidos se ponen a cero. No indican teclas físicas ni prueban el movimiento. Opcional. |

## player_break_result

El resultado de `try_break_as_player`. Solo lo recibe el plugin que lo solicitó si sigue activo. Requiere `mine_as_player`.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 60 | 1.2 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `request` | `i64` | no | El número de solicitud. |
| `origin` | `i64` | no | El número de operación de la rotura directa original. |
| `op` | `i64` | no | El número de operación del intento o cero si se rechazó antes de comprobar la rotura. |
| `pos` | `block_pos` | no | El bloque solicitado. |
| `reason` | `str` | no | `mined` si se extrajo el bloque. En caso contrario, `denied`, `offline`, `interrupted`, `wrong_world`, `wrong_region`, `out_of_reach`, `unloaded`, `stale`, `tool_changed` o `not_harvestable`. |
| `check_failed` | `bool` | no | Verdadero solo si una comprobación obligatoria de minería falló o no se pudo ejecutar. El motivo sigue siendo `denied`. Un veto por sí solo no activa este campo. Opcional. |

## virtual_menu

Notificación de solo lectura para el propietario del menú en seguimiento. Los manejadores habituales de `container_open` e `inventory_click` pueden seguir cancelando la acción.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 61 | 1.4 | region | no | `virtual` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `uuid` | `str` | no | El UUID del jugador en minúsculas y con guiones, incluso después de que se desconecte. |
| `view` | `i64` | no | El número de vista que devolvió `inventory_track_virtual`. |
| `key` | `i64` | no | El número que el plugin proporcionó al iniciar el seguimiento del menú. |
| `phase` | [`enum:VirtualMenuPhase`](types.md#virtualmenuphase) | no | Qué ha ocurrido con esta vista. |
| `size` | `i32` | no | El número de ranuras del menú situadas encima del inventario del jugador. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador, solo mientras esté conectado. Opcional. |
| `slot` | `i32` | no | La ranura, o -999 si se hizo clic fuera de la ventana. Opcional. |
| `button` | `i32` | no | El botón del ratón o la tecla de la barra rápida. Opcional. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | no | La acción del clic. Opcional. |
| `carried` | `item` | no | La pila en el cursor, omitida si está vacía. Opcional. |
| `inventory` | [`handle:inventory`](README.md#handles) | no | Una instantánea de solo lectura en el orden de las ranuras del menú. Solo es válida durante esta llamada. Con `click`, las ranuras del menú y después las del jugador. Con `closed`, solo las del menú, y únicamente si los jugadores podían mover objetos en él. Opcional. |

## block_break_check

Antes de simular la rotura del bloque por un jugador, con los datos de la entidad de bloque. Requiere `action_audit`. El veto es irrevocable. Solo se permiten lecturas, mensajes de registro y la cancelación.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 62 | 1.4 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `record` | `nbt` | no | Registro inmutable de la acción. La guía de eventos describe sus campos. |

## block_break_committed

Tras retirar un bloque, indica el objetivo y los objetos que se pudieron rastrear hasta su contenedor. Requiere `action_audit`. El registro no abarca todo el tick.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 63 | 1.4 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `record` | `nbt` | no | Registro inmutable de la acción. La guía de eventos describe sus campos. |

## item_pickup_committed

Cuando la recogida de un objeto del suelo cambia el inventario del jugador, aunque solo recoja una parte. Requiere `action_audit`. Un UUID coincidente no basta para descartar una fusión de pilas.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 64 | 1.4 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `record` | `nbt` | no | Registro inmutable de la acción. La guía de eventos describe sus campos. |

## world_restore_result

El resultado de `world_restore`. Solo lo recibe el plugin que lo solicitó si sigue activo. Requiere `action_audit`. Un conflicto no cambia nada.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 65 | 1.5 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `request` | `i64` | no | El número de solicitud. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `record` | `nbt` | no | El resultado, la `key` del plan y los conflictos, si los hay. La guía de mundos y bloques describe sus campos. |

## brew

En el último tick de una preparación válida, antes de consumir el ingrediente. Cancelar conserva los objetos y pausa la preparación.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 66 | 1.6 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo del soporte. |
| `pos` | `block_pos` | no | El soporte para pociones. |
| `ingredient` | `item` | no | La pila del ingrediente antes de que el soporte tome una unidad. |
| `bottles` | `nbt` | no | Pilas de entrada por ranura ocupada (`0`, `1`, `2`). |
| `recipes` | `nbt` | no | Identificadores de las recetas aplicables por ranura de botella. |
| `results` | `nbt` | sí | Pilas de salida por ranura. Sustituye el compuesto de una sola vez, con las mismas claves y un objeto por ranura modificada. |
| `ticks` | `i32` | no | Tiempo total de preparación en ticks. |
| `fuel` | `i32` | no | Para cuántas tandas más alcanza su combustible. |

## brew_start

Cuando el soporte gasta una carga de combustible para comenzar una preparación. Una preparación guardada no vuelve a iniciarse al cargarla.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 67 | 1.6 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo del soporte. |
| `pos` | `block_pos` | no | El soporte para pociones. |
| `ingredient` | `item` | no | La pila del ingrediente antes de que el soporte tome una unidad. |
| `bottles` | `nbt` | no | Pilas de entrada por ranura ocupada (`0`, `1`, `2`). |
| `recipes` | `nbt` | no | Identificadores de las recetas aplicables por ranura de botella. |
| `ticks` | `i32` | sí | Tiempo de preparación calculado. Usa de 1 a 32767 ticks para cambiar el tiempo total y el restante. |

## player_use_item

Antes de usar un objeto sin dirigir la acción a un bloque o entidad. El cliente también puede pedirlo tras una interacción no atendida. Cancelar impide tanto el uso normal como la recarga del reemplazo.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 68 | 1.6 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que se usó. |
| `item` | `item` | no | La pila de objetos. |
| `sneaking` | `bool` | no | Si el servidor considera que el jugador está agachado. |
| `handled` | `bool` | sí | Usa true para reemplazar el uso normal. El tiempo de reutilización solicitado se aplica al objeto original. El objeto se queda en la mano salvo que lo cambie `after_use` o una transacción. |
| `cooldown_ticks` | `i32` | sí | De 1 a 72000 para iniciar una recarga de esos ticks en el grupo normal del objeto, se reemplace o no el uso. Empieza con el uso y reemplaza la recarga propia del objeto. Con 0 no se inicia ninguna, y un uso normal conserva la del objeto. |
| `after_use` | `item` | sí | Pila propuesta. Requiere `world_write`. Un compuesto vacío deja la mano vacía. Una secuencia de bytes vacía retira la propuesta. Las pilas no válidas o que no se pueden guardar, los aumentos de cantidad y los cambios de ID del objeto o de `use_cooldown` efectivo dan `bad_argument`. Después de una transacción en el mismo uso da `conflict`. La propuesta se descarta si `handled` vale false al terminar el manejador. `Observe` ve la propuesta antes de que se aplique. Si se cancela el uso o cambia el contenido de la mano, se descartan la modificación y el enfriamiento. Opcional. |
| `block` | `block_pos` | no | El bloque a su alcance que mira, detrás de cualquier entidad. Desde la 1.193. Opcional. |
| `face` | [`enum:Face`](types.md#face) | no | La cara de él que mira. Desde la 1.193. Opcional. |
| `at` | `vec3` | no | A qué parte de él mira, como un lugar del mundo. Desde la 1.193. Opcional. |

## player_crafted

Una tanda de fabricación, en orden tras confirmarse todo el clic. Un clic rechazado no genera avisos.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 69 | 1.6 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `recipe` | `str` | no | El ID de la receta. |
| `result` | `item` | no | El resultado aprobado antes de procesar mapas o cambiar objetos arrojados. |
| `grid` | `nbt` | no | Pilas al inicio de esta tanda por índice de casilla, desde cero y por filas. Se omiten las casillas vacías. |
| `width` | `i32` | no | Ancho de la cuadrícula, 2 para el inventario o 3 para la mesa. |
| `batch` | `i32` | no | Número de tanda en este clic, empezando en uno. |
| `batches` | `i32` | no | Número total de tandas confirmadas en este clic. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | no | La acción del clic. |
| `button` | `i32` | no | El botón del ratón o la tecla de la barra de acceso rápido. |

## player_effect_removed

Se ha quitado un efecto de la lista activa de un jugador conectado. El aviso se entrega en orden en la siguiente barrera de plugins. Recuperar un efecto oculto es una actualización. La muerte sin aviso y la desconexión no generan este evento.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 70 | 1.6 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `effect` | [`handle:registry_entry`](README.md#handles) | no | El efecto eliminado. |
| `active_again` | `bool` | no | Indica si el mismo tipo de efecto vuelve a estar activo al enviar el aviso. |

## player_item_wear

Pérdida neta de durabilidad tras aplicar encantamientos y reparaciones del mismo tick como Reparación, agrupada por jugador en el siguiente tick con una entrada por ranura desgastada.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 71 | 1.6 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `changes` | `nbt` | no | Lista de compuestos con slot (índice del menú del jugador 0-45, o 46 para el cursor del menú abierto), item (pila antes del primer cambio de durabilidad de ese objeto en el tick), max y left (durabilidad restante, 0 si se rompió). |

## player_equipment_changed

Estado final del equipo en la barrera de plugins. La primera observación, la reaparición y la recarga del plugin generan una instantánea nueva. Después se agrupan los cambios, incluidos los de cantidad y componentes. Se omiten las ranuras vacías.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 72 | 1.7 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que lleva o sostiene los objetos. |
| `revision` | `i64` | no | Número positivo de observación en esta conexión. Cada revisión nueva sustituye por completo la anterior. |
| `initial` | `bool` | no | Verdadero para una instantánea nueva, incluso sin equipo. |
| `before` | `nbt` | no | Equipo anterior por ranura o un compuesto vacío en una instantánea nueva. |
| `after` | `nbt` | no | Objetos actuales por ranura (mainhand, offhand, feet, legs, chest, head, body, saddle). |
| `unavailable` | `bool` | no | Si el equipo no cabe en el evento, ambos compuestos están vacíos. Descarta las bonificaciones anteriores y espera una instantánea nueva. Opcional. |

## player_action

Acción del jugador ya realizada. No se puede cancelar. Los datos opcionales solo describen esta acción.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 73 | 1.10 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | Jugador que actuó. |
| `world` | [`handle:world`](README.md#handles) | no | Mundo de la acción. |
| `action` | `str` | no | Clave de la acción. Consulta la guía de eventos. |
| `tick` | `i64` | no | Tick del servidor. |
| `x` | `f64` | no | Coordenada x del jugador. |
| `y` | `f64` | no | Coordenada y del jugador. |
| `z` | `f64` | no | Coordenada z del jugador. |
| `target` | `i32` | no | ID temporal de la entidad en ese mundo, no un identificador persistente. Opcional. |
| `item` | `str` | no | Clave del objeto asociado. Opcional. |
| `weapon` | `str` | no | Clave del arco o la ballesta que disparó el proyectil, si se conoce. Opcional. |
| `slot` | `str` | no | Ranura del objeto reparado. Opcional. |
| `amount` | `i32` | no | Puntos de durabilidad recuperados. Opcional. |
| `block` | `block_pos` | no | El bloque objetivo, si la acción tiene uno. Opcional. |
| `mend_slot` | `i32` | no | Índice del objeto en el inventario al repararlo, o -1 fuera del inventario. Solo para `mending`. Opcional. |
| `xp_spent` | `i32` | no | Experiencia gastada en este paso de `mending`. Vale cero si la reparación sale gratis. Opcional. |
| `xp_left` | `i32` | no | Experiencia restante justo después de este paso de `mending`, antes de otra reparación o del evento de obtención de experiencia. Opcional. |
| `xp_source` | `str` | no | Origen de la experiencia para `mending`, ya sea `orb` o `mining`. Opcional. |

## block_placed

Colocación confirmada del bloque principal tras las actualizaciones. Para cancelar usa block_place.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 74 | 1.10 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | Jugador que actuó. |
| `world` | [`handle:world`](README.md#handles) | no | Mundo de la acción. |
| `pos` | `block_pos` | no | Posición del bloque principal. |
| `state` | `u32` | no | ID del estado final. |
| `against` | `block_pos` | no | Bloque pulsado. |
| `hand` | [`enum:Hand`](types.md#hand) | no | Mano utilizada. |
| `item` | `str` | no | Clave del objeto original. |
| `tick` | `i64` | no | Tick del servidor. |

## piston_committed

El pistón inició el movimiento. Comprueba el estado de destino cuando termine antes de activar un dispositivo.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 75 | 1.10 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | Mundo de la acción. |
| `pos` | `block_pos` | no | Posición del pistón. |
| `extending` | `bool` | no | Indica si se extiende. |
| `blocks` | `list:block_pos` | no | Orígenes en orden de movimiento. |
| `destinations` | `list:block_pos` | no | Destino de cada origen. |
| `states` | `nbt` | no | Matriz de enteros con los ID de estado originales en el mismo orden. |
| `destroyed` | `list:block_pos` | no | Posiciones destruidas. |

## player_attack_entity

Un jugador está a punto de golpear con su propia mano a una entidad a su alcance: una criatura, otro jugador, un marco, un cuadro, un soporte para armaduras, un vehículo o cualquier otra que se pueda golpear. Un barrido y una estocada preguntan una vez por cada entidad que alcanzan. Al cancelarlo la entidad queda como está, sin daño, empuje ni fuego. Los proyectiles no lo disparan.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 76 | 1.11 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad, que puede ser un jugador. |
| `aimed` | `bool` | no | Si es el golpe en sí, y no un barrido que también alcanza a la entidad. La estocada de una lanza lo es para cada entidad que alcanza, justo antes de herirla. Añadido en Calcite 1.193. Opcional. |

## player_boxes_changed

Un jugador está en otras cajas etiquetadas del `world_guards_set` de este plugin que un tick antes: caminó, iba montado, fue teletransportado, cambió de mundo o entró al servidor, o cambiaron las propias cajas. Solo se avisa al plugin dueño de las cajas, como mucho una vez por tick y después del movimiento. De quien deja el servidor no se avisa que sale de cajas, sino con `player_quit`. Para impedirle entrar o salir, rechaza 45 o 46 en la caja.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 77 | 1.11 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo en el que está ahora, donde están las cajas en las que entró. |
| `change` | `nbt` | no | Un compuesto con dos arrays de enteros de etiquetas: `entered` (en las que entró) y `left` (de las que salió). Estas últimas pueden ser del mundo en el que estaba antes. |

## player_experience_gain

Un jugador está a punto de ganar experiencia de un orbe o de una cosecha recogida con `instant_xp`, una vez que Reparación tomó su parte. Si se cancela no gana nada y el orbe se consume igualmente. Los comandos, los avances y los plugins no lo disparan.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 78 | 1.15 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `amount` | `i32` | sí | Puntos de experiencia, como mínimo 0. |
| `reason` | `str` | no | De dónde vienen: `orb` o `mining`. |
| `entity` | [`handle:entity`](README.md#handles) | no | El orbe, si los puntos vienen de uno. Añadido en Calcite 1.193. Opcional. |

## player_level_change

El nivel de un jugador ya no es el último que conocían los plugins, sea cual sea la causa: experiencia, encantamientos, un yunque, un comando, un plugin o reaparecer sin él. Llega en la siguiente barrera de plugins y une en uno solo los cambios intermedios. Entrar al servidor no lo dispara.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 79 | 1.15 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `old_level` | `i32` | no | El nivel anterior. |
| `new_level` | `i32` | no | El nivel actual. |

## world_state_change

Se movió la hora de un mundo, su reloj arrancó o se detuvo, o su clima, dificultad, PvP o aparición de mobs ya no es lo que era, sea cual sea la causa. El paso del tiempo no lo dispara. Se entrega en la siguiente barrera de plugins, en el orden en que cambiaron las cosas, un evento por cada mundo y campo, con los cambios intermedios unidos en uno. `weather_change` puede rechazar el clima de antemano.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 80 | 1.23 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `what` | [`enum:WorldStateField`](types.md#worldstatefield) | no | Qué cambió. |
| `cause` | [`enum:StateCause`](types.md#statecause) | no | Qué lo cambió, lo último si fueron varias cosas. |
| `before` | `i64` | no | El valor anterior, según diga `what`. |
| `after` | `i64` | no | El valor al que se cambió. Un reloj en marcha puede haber avanzado desde entonces. |

## game_rule_change

Una regla de juego tiene un valor nuevo. Se entrega en la siguiente barrera de plugins, en orden junto con `world_state_change`, con los cambios intermedios unidos en uno. Fijar una regla al valor que ya tiene no lo dispara.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 81 | 1.23 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `rule` | `str` | no | El ID de la regla, como `minecraft:keep_inventory`. |
| `cause` | [`enum:StateCause`](types.md#statecause) | no | Qué la cambió, lo último si fueron varias cosas. |
| `before` | `str` | no | El valor anterior: `true`, `false` o un número entero. |
| `after` | `str` | no | El valor actual. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo del que es la regla, uno creado por un plugin. Falta si es una regla del servidor, que comparten los demás mundos. Los servidores lo envían desde la versión 1.193. Opcional. |

## player_advancement_awarded

Este evento indica qué criterio completó un avance. Se dispara antes de las recompensas y los anuncios, que pueden retrasarse. Si se revoca el avance y se vuelve a completar, se envía otra notificación. Conceder dos veces el mismo criterio no tiene efecto. El evento no se dispara si el avance se completa durante una llamada en vivo de un plugin, incluso mediante `live_player_grant`.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 82 | 1.27 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que completó el avance. |
| `advancement` | `str` | no | El ID del avance en el registro, como `minecraft:story/root`. |
| `criterion` | `str` | no | El criterio cuya concesión completó el avance. |

## projectile_launch

Este evento se dispara antes de que un jugador lance una flecha, un cohete con ballesta, una poción arrojadiza, una perla de ender, una bola de nieve, una bola de hielo, un huevo, un frasco de experiencia, una carga de viento o un anzuelo. Cada disparo se puede cancelar por separado. Al cancelarlo, el proyectil no aparece ni se activan los encantamientos asociados a su aparición. El uso del objeto sigue contando, incluidos el consumo y el desgaste del arma. Solo se puede modificar `velocity`. El identificador `projectile` no tiene una instantánea hasta que la entidad entra en el mundo. Los anzuelos carecen de `item`. Lanzar un tridente no dispara este evento y conserva el comportamiento habitual del inventario y del proyectil. Tampoco lo disparan los disparos de criaturas, los dispensadores, los cohetes usados con la mano, las entidades invocadas, los traslados ni las cargas de entidades.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 83 | 1.27 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que lanza el proyectil. |
| `projectile` | [`handle:entity`](README.md#handles) | no | El proyectil que está a punto de salir. Su identificador se asigna antes de que entre en el mundo. |
| `shooter` | [`handle:entity`](README.md#handles) | no | El identificador de entidad del jugador que lanza el proyectil. |
| `item` | `str` | no | El ID de registro del objeto que sirve de proyectil o de la pila de la que se creó, como `minecraft:arrow`. Se omite para los anzuelos. Opcional. |
| `pos` | `vec3` | no | La posición de lanzamiento, en bloques. |
| `velocity` | `vec3` | sí | La velocidad inicial, en bloques por tick. Cada componente modificado debe ser finito y estar entre -10 y 10, ambos incluidos. |
| `fishing_max_distance` | `f64` | sí | Solo al lanzar la caña. Lo más lejos que puede estar el anzuelo de su dueño, en bloques, 32 al principio. Un handler puede ponerlo a más de 0 y hasta 512, y no puede borrarlo. Opcional. |

## recipe_book_place

Un jugador eligió una receta en el libro de recetas, así que el servidor está a punto de mover sus objetos a la cuadrícula de fabricación o al horno que tiene abierto. Llega incluso cuando tiene muy pocos objetos y solo vería lo que falta. Cancelarlo no mueve nada. No llega ningún `inventory_click` por ello. También llega con `crafting_transfer`, cuando el jugador tiene los objetos y forman una receta.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 84 | 1.30 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `inventory` | [`handle:inventory`](README.md#handles) | no | El inventario abierto. |
| `recipe` | `str` | no | El ID de la receta. |
| `all` | `bool` | no | Si pidió tantos como quepan, con mayús-clic. |

## player_attack_block

Un jugador hizo clic izquierdo en un bloque: empieza a picarlo, o lo rompe al instante en modo creativo o cuando se rompe de un golpe. Se pregunta antes de que le pase nada, es decir, antes de que suene un bloque musical, se encienda una mena de redstone o se ejecuten los efectos de golpe de una herramienta, y antes de `player_break_check`. Si se cancela, el bloque queda como está y se deja de picar, así que mantener pulsado el botón tampoco lo rompe; el bloque y lo que contiene, como el texto de un cartel, se vuelven a enviar al jugador. No se pregunta por un bloque fuera del alcance, en la protección del punto de aparición o más allá del borde del mundo, por uno que una caja protectora le impide romper o que está oculto para él, ni cuando el modo aventura no le deja romperlo.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 85 | 1.41 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo en el que está el jugador. |
| `pos` | `block_pos` | no | El bloque. |
| `face` | [`enum:Face`](types.md#face) | no | La cara del bloque en la que se hizo clic. |
| `state` | `u32` | no | Su ID de estado de bloque en tiempo de ejecución. |
| `item` | `item` | no | El objeto de la mano principal, omitido si está vacía. Opcional. |

## projectile_prepare

Se dispara una vez antes de que un jugador cargue una ballesta, dispare una salva, lance un objeto, eche la caña, lance un ojo de ender o use un cohete. Al cancelar se conservan la munición, la carga y la durabilidad. Cargar y disparar son usos distintos. Recoger el sedal y usar Propulsión acuática omiten este evento. Si se omite la consulta, también se rechaza el uso. El ojo de ender consulta antes de buscar una fortaleza.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 86 | 1.59 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que usa el objeto. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano utilizada. |
| `item` | `item` | no | La pila completa en la mano antes del uso, con todos los proyectiles cargados. |
| `ammo` | `item` | no | La pila de munición elegida antes de extraerla o el primer proyectil cargado al disparar una ballesta. Se omite si no hay munición aparte. Opcional. |
| `phase` | [`enum:ProjectilePhase`](types.md#projectilephase) | no | Indica si el jugador está cargando o disparando. |
| `power` | `f32` | no | Potencia del disparo del arco, de 0,1 a 1. Se omite para otros objetos. Opcional. |

## projectile_fired

Se dispara una vez por cada proyectil de un jugador que el mundo acepta, incluidos tridentes arrojados, cohetes lanzados a mano y ojos de ender. Si se cancela el lanzamiento o se rechaza la aparición, no hay evento. Se ejecuta antes de los encantamientos de aparición. El aviso puede omitirse si se agota el presupuesto del jugador o si el evento es demasiado grande. No lo uses para contar munición.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 87 | 1.59 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que usa el objeto. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano utilizada. |
| `item` | `item` | no | La pila completa en la mano antes del uso, con todos los proyectiles cargados. |
| `ammo` | `item` | no | La flecha o el cohete exactos que disparó el arma. Se omite si no hay munición aparte. Opcional. |
| `projectile` | [`handle:entity`](README.md#handles) | no | El proyectil aceptado. Usa este identificador para reconocerlo en `projectile_hit`. |
| `shot` | `i64` | no | Número positivo del disparo en esta conexión del jugador. Lo comparten todos los proyectiles de una salva. |
| `index` | `i32` | no | Posición en la salva a partir de 0. Vale 0 para un disparo individual. Los proyectiles cancelados, rechazados u omitidos dejan huecos. |

## item_damage

Un objeto que usa o lleva equipado un jugador va a perder durabilidad. Cancelar evita el desgaste y la acción sigue su curso.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 88 | 1.60 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `item` | `item` | no | La pila antes del cambio. |
| `slot` | `i32` | no | Ranura original del inventario o -1 para un objeto en el cursor o fuera del inventario. |
| `amount` | `i32` | sí | Durabilidad que se pierde tras aplicar los encantamientos. Pon cero para evitar la pérdida. |
| `asked` | `i32` | no | Coste de durabilidad antes de los encantamientos. |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad que usa o lleva equipado el objeto. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo de la entidad. |
| `equipment` | `str` | no | La ranura de equipo, como mainhand o chest. |
| `left` | `i32` | no | Durabilidad restante antes del cambio. |
| `max` | `i32` | no | Durabilidad máxima. |
| `can_break` | `bool` | no | Indica si este uso puede romper el objeto. |

## mob_item_damage

El equipo de una criatura va a perder durabilidad. Cancelar evita el desgaste.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 89 | 1.60 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad que usa o lleva equipado el objeto. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo de la entidad. |
| `equipment` | `str` | no | La ranura de equipo, como mainhand o chest. |
| `item` | `item` | no | La pila antes del cambio. |
| `amount` | `i32` | sí | Durabilidad que se pierde tras aplicar los encantamientos. Pon cero para evitar la pérdida. |
| `asked` | `i32` | no | Coste de durabilidad antes de los encantamientos. |
| `left` | `i32` | no | Durabilidad restante antes del cambio. |
| `max` | `i32` | no | Durabilidad máxima. |

## item_mend

La experiencia va a reparar un objeto. Cancelar lo deja intacto y da al jugador la experiencia restante.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 90 | 1.60 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `item` | `item` | no | La pila antes del cambio. |
| `slot` | `i32` | no | Ranura original del inventario o -1 para un objeto en el cursor o fuera del inventario. |
| `orb` | [`handle:entity`](README.md#handles) | no | El orbe de experiencia. Se omite para la experiencia de minería. Opcional. |
| `points` | `i32` | no | Experiencia aún disponible. |
| `amount` | `i32` | sí | Durabilidad que se restaura. Puede superar worth hasta el límite del daño del objeto de destino. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo de la entidad. |
| `equipment` | `str` | no | La ranura de equipo, como mainhand o chest. |
| `target` | `i32` | sí | La ranura que se va a reparar. Admite índices de inventario del 0 al 40. |
| `worth` | `i32` | no | Durabilidad que podría recuperar la experiencia disponible. |
| `left` | `i32` | sí | Experiencia que se conserva, de cero a points. El coste habitual se redondea hacia abajo y puede ser cero. Opcional. |

## anvil_prepare

Un yunque calcula lo que dan sus pilas después de que cambie una de ellas o el nombre. No se dispara con la primera ranura vacía. Lo que dejan los manejadores es lo que muestra el menú, lo que se obtiene al recoger el resultado y lo que cuesta. Al cancelarlo no queda nada que recoger. Recoger el resultado vacía la primera ranura, usa `materials` unidades de la segunda y `cost` niveles, y puede dañar el yunque. Un jugador en creativo no paga nada y no tiene `limit`. Si el evento es demasiado grande, el servidor registra una advertencia y usa el resultado del juego base.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 91 | 1.61 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | El yunque; se omite si se abrió sin un bloque. Opcional. |
| `first` | `item` | no | La pila de la primera ranura. |
| `second` | `item` | no | La pila de la segunda ranura; se omite si está vacía. Opcional. |
| `name` | `str` | no | El nombre escrito, de 50 caracteres como máximo, vacío si no hay. El cliente envía uno por cada tecla pulsada. |
| `result` | `item` | sí | Lo que se obtiene; se omite si no hay nada. Está presente aunque sea demasiado caro para ofrecerse. Asígnalo para fabricar algo que vanilla no hace. Opcional. |
| `cost` | `i32` | sí | Los niveles que cuesta, de 0 a 32767. Con 0 es gratis. |
| `materials` | `i32` | sí | Cuántas unidades de la segunda pila usa, como máximo las que hay. |
| `limit` | `i32` | sí | El coste a partir del cual es demasiado caro: 40 en vanilla, 1 como mínimo. Solo cambiar el nombre nunca lo es. El cliente muestra «¡Demasiado caro!» desde 40, sea cual sea este valor, pero el resultado se puede recoger. |
| `uncapped` | `item` | no | Lo que se obtendría sin limitar ningún encantamiento a su nivel máximo; se omite si no cambia nada. Opcional. |
| `uncapped_cost` | `i32` | no | Lo que costaría `uncapped`. Puede superar 32767. El manejador puede asignar a `cost` un máximo de 32767. Opcional. |

## grindstone_prepare

Una afiladora calcula lo que dan sus pilas después de que cambie una de ellas. No se dispara con ambas ranuras vacías. Lo que dejan los manejadores es lo que muestra el menú y lo que se obtiene al recoger el resultado. Al cancelarlo no queda nada que recoger. Recoger el resultado vacía ambas ranuras. Las dos ranuras de entrada solo admiten los objetos que acepta el juego base, es decir, los que pueden desgastarse o tienen encantamientos. Si el evento es demasiado grande, el servidor registra una advertencia y usa el resultado del juego base.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 92 | 1.61 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | La afiladora; se omite si se abrió sin un bloque. Opcional. |
| `first` | `item` | no | La pila de la ranura superior; se omite si está vacía. Opcional. |
| `second` | `item` | no | La pila de la ranura inferior; se omite si está vacía. Opcional. |
| `result` | `item` | sí | Lo que se obtiene; se omite si no hay nada. Asígnalo para fabricar algo que vanilla no hace. Opcional. |
| `xp_min` | `i32` | sí | La experiencia mínima que suelta, de 0 a 1000000. |
| `xp_max` | `i32` | sí | La experiencia máxima que suelta, de 0 a 1000000. La cantidad se sortea entre ambas al recoger el resultado. Por debajo de `xp_min` cuenta como `xp_min`. |

## enchanting_prepare

Una mesa de encantamientos calcula sus tres ofertas después de que cambie su objeto o su lapislázuli. Se dispara con cualquier objeto, y nunca sin él. Lo que dejan los manejadores es lo que muestra el menú y lo que da cada botón. Al cancelarlo no hay ofertas. La semilla no cambia.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 93 | 1.61 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | La mesa; se omite si se abrió sin un bloque. Opcional. |
| `item` | `item` | no | El objeto. |
| `enchantable` | `bool` | no | Si vanilla lo encanta en una mesa. Para lo que no encanta no crea ofertas, pero un manejador puede hacerlo. |
| `shelves` | `i32` | no | Librerías que alcanzan la mesa, de 0 a 32. Vanilla cuenta 15 como máximo. |
| `lapis` | `i32` | no | Lapislázuli que hay en la mesa. |
| `seed` | `i32` | no | La semilla con la que se crean las ofertas. |
| `offers` | `list:nbt` | sí | Las tres ofertas de arriba abajo, cada una un compuesto con `required_level`, el nivel que pide, de 0 a 32767, 0 si no hay oferta; `enchantments`, todo lo que da, como niveles de 1 a 255 por ID; y `clue` y `clue_level`, el que se muestra al jugador. Si falta `clue`, el servidor elige uno de los que da la oferta, y si está vacío no se muestra ninguno. La primera cuesta 1 nivel y 1 lapislázuli, la segunda 2 y la tercera 3. Al cambiar lo que da una oferta, su pista pasa a algo que todavía da, salvo que se cambie también. |

## enchanting_apply

Un jugador está a punto de encantar un objeto en una mesa de encantamientos. Tiene el nivel y el lapislázuli que pide la oferta, salvo en creativo. Al cancelarlo no se gasta nada y las ofertas y la semilla siguen igual. No se dispara con una oferta que no da nada.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 94 | 1.61 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | La mesa; se omite si se abrió sin un bloque. Opcional. |
| `button` | `i32` | no | La oferta, de 0 a 2 de arriba abajo. |
| `item` | `item` | sí | El objeto antes de encantarlo. Asígnalo para encantar otro en su lugar. Un libro se convierte después en un libro encantado. |
| `enchantments` | `nbt` | sí | Lo que está a punto de recibir, como niveles de 1 a 255 por ID. Un encantamiento que el objeto tenga a un nivel mayor se queda en ese nivel. Un compuesto vacío no añade ninguno, pero lo demás ocurre igualmente. |
| `clue` | `str` | no | El encantamiento que se mostró al jugador; se omite si no se mostró ninguno. Opcional. |
| `clue_level` | `i32` | no | El nivel de `clue`. Opcional. |
| `required_level` | `i32` | no | El nivel que pide la oferta. |
| `levels` | `i32` | sí | Niveles que gasta, de 1 a 3 en vanilla, 0 como mínimo. Un jugador en creativo también los paga. Si otro jugador tiene menos, no ocurre nada. |
| `lapis` | `i32` | sí | Lapislázuli que gasta, de 1 a 3 en vanilla, 0 como mínimo. Un jugador en creativo no paga ninguno. Si en la mesa hay menos, no ocurre nada. |

## smithing_prepare

La mesa de herrería tiene un resultado para los ingredientes actuales. Los manejadores pueden cambiarlo y fijar cuántas plantillas y adiciones se consumen. Siempre se gasta un objeto base. Cancelar deja la casilla de resultado vacía. Cada nuevo resultado requiere una decisión, incluso con ingredientes apilados. Si el evento es demasiado grande, el servidor registra una advertencia y usa el resultado del juego base.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 95 | 1.61 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | La mesa, salvo si se abrió sin un bloque. Opcional. |
| `recipe` | `str` | no | El ID de la receta coincidente, si la hay. Por ahora el evento solo se dispara cuando se encuentra una receta. Opcional. |
| `template` | `item` | no | La pila de plantillas, si la hay. Opcional. |
| `base` | `item` | no | La pila base. |
| `addition` | `item` | no | La pila de adiciones, si la hay. Opcional. |
| `result` | `item` | sí | El resultado, si lo hay. Para borrarlo, asigna una secuencia de bytes vacía. Opcional. |
| `template_cost` | `i32` | sí | Cuántas plantillas usar, desde cero hasta la cantidad de la casilla. |
| `addition_cost` | `i32` | sí | Cuántas adiciones usar, desde cero hasta la cantidad de la casilla. |

## projectile_enter_liquid

Un proyectil entró en agua o lava. El servidor registra cada entrada a lo largo de la trayectoria, incluso en bloques anegados, y examina hasta 256 celdas por tramo. Aparecer o permanecer en un líquido no cuenta como entrada. Este evento no se puede cancelar.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 96 | 1.71 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | no | El proyectil. Compara su identificador con el de `projectile_fired` para saber qué objeto lo lanzó. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo del proyectil. |
| `pos` | `block_pos` | no | El primer bloque del tramo de líquido en el que ha entrado el proyectil. |
| `fluid` | `str` | no | `minecraft:water` o `minecraft:lava`. |
| `shooter` | [`handle:entity`](README.md#handles) | no | La entidad viva a la que pertenece el proyectil, si está disponible en este mundo. Opcional. |

## jukebox_playlist_advance

Un tocadiscos va a intercambiar un disco con el contenedor de encima. Cancelar deja las dos pilas en su sitio. El cursor permanece en la casilla elegida. Si se iba a repetir el disco anterior, se repite. Un tocadiscos vacío puede volver a intentarlo en el siguiente tick.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 97 | 1.73 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El tocadiscos. |
| `playlist` | `block_pos` | no | El contenedor de encima. |
| `inventory` | [`handle:inventory`](README.md#handles) | no | Una copia de solo lectura de la lista, válida solo en este manejador. En un cofre doble, solo la mitad sobre el tocadiscos. |
| `slot` | `i32` | no | La casilla elegida de la lista, empezando en cero. |
| `next_disc` | `item` | no | El disco de esa casilla. |
| `current_disc` | `item` | no | El disco del tocadiscos. Se omite si está vacío. Opcional. |

## experience_orb_rules

Define cómo se fusionan y recogen los orbes de experiencia en todos los mundos durante este tick. Cada tick empieza con los valores de Vanilla.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 98 | 1.75 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `merge_distance` | `f64` | sí | A cuántos bloques, más allá de cada lado de su caja, busca un orbe otros con los que fusionarse, de 0 a 8. Por defecto, 0,5. |
| `combine_values` | `bool` | sí | Si los orbes de cualquier valor se fusionan en uno con el total, hasta 32 767 puntos de experiencia. Por defecto es false y solo se fusionan los mismos que en Vanilla. |
| `pickup_limit` | `i32` | sí | Cuántos orbes recoge un jugador a la vez, de 1 a 1024. Por defecto, 1. Con una espera de 0 pueden ser de varias pilas. Si no, solo de la primera. |
| `pickup_delay` | `i32` | sí | Ticks hasta la próxima recogida, de 0 a 20. Por defecto son 2. |

## player_client_tick_end

El servidor procesa un paquete `client_tick_end` antes de restablecer los indicadores de movimiento del jugador. El cliente puede enviar varios en un tick del servidor o ninguno.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 99 | 1.76 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |

## player_sign_command

Se dispara antes de cada comando de la cara pulsada de un cartel con comandos habilitados. Al cancelar se omiten el comando y el resto de las acciones de ese clic. Solo un plugin con `console` puede cambiar el comando.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 100 | 1.76 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que hizo clic en el cartel. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo del cartel. |
| `pos` | `block_pos` | no | La posición del bloque del cartel. |
| `front` | `bool` | no | Verdadero para el anverso del cartel y falso para el reverso. |
| `command` | `str` | sí | El comando sin la primera `/` inicial, si la hay. |

## player_natural_spawning

Se llama como máximo una vez por tick para cada jugador que no sea espectador, antes de la aparición natural y solo si algún tipo de criatura está por debajo de su límite. No se consulta a un jugador que se está desconectando, que cuenta con el radio por defecto. Cancelar excluye la contribución de ese jugador durante ese tick. Otro jugador puede seguir permitiendo el mismo chunk.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 101 | 1.82 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador, incluso en modo creativo. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo del jugador. |
| `radius` | `i32` | sí | El radio en chunks, inicialmente 8. Admite enteros de 0 a 8. Con 0 no se aporta ningún chunk. Un grupo solo puede comenzar en un chunk apto cuyo centro esté a una distancia horizontal en bloques estrictamente inferior a 16 veces el radio. |

## fishing_hook_state

Un anzuelo está a punto de cambiar de estado. El cambio no se puede cancelar. Lanzar o retirar el anzuelo no provoca este aviso.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 102 | 1.87 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | no | El anzuelo. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo del anzuelo. |
| `before` | [`enum:FishingHookState`](types.md#fishinghookstate) | no | El estado actual. |
| `after` | [`enum:FishingHookState`](types.md#fishinghookstate) | no | El estado siguiente. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que pesca, si sigue en este mundo. Opcional. |

## entity_land

Un jugador o una entidad viva ha caído sobre un bloque. Cancelar evita la reacción del bloque a la caída y el daño.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 103 | 1.88 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad que aterrizó. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque bajo la entidad. |
| `state` | `u32` | no | El identificador de ejecución del estado del bloque. |
| `distance` | `f64` | sí | La distancia de caída en bloques, finita y no negativa. |

## player_teleport_result

Solo la instancia del plugin que llamó a `player_teleport_request` recibe el resultado. Requiere `world_write`. Solo incluye el destino si se completó el movimiento.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 104 | 1.89 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `request` | `i64` | no | El número que devolvió la llamada. |
| `reason` | `str` | no | `moved` si se completó, `unavailable` si el jugador se ha ido, está muerto o está reapareciendo, o si falta el mundo, `unloaded` si faltan chunks o `denied` si se rechazó. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo tras el viaje. Opcional. |
| `position` | `vec3` | no | La posición de los pies tras las redirecciones. Opcional. |
| `yaw` | `f32` | no | El giro horizontal final en grados. Opcional. |
| `pitch` | `f32` | no | La inclinación final en grados. Opcional. |

## phantom_spawn

El generador de fantasmas por insomnio ha encontrado un sitio para un grupo. Consulta una vez por miembro antes de crear el grupo. Cancelar omite un miembro. Cada fantasma creado sigue pasando por entity_spawn.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 105 | 1.91 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador cuya falta de descanso provocó la aparición del grupo. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque propuesto para todo el grupo. |
| `index` | `i32` | no | La posición del miembro en el grupo original, a partir de cero. |
| `count` | `i32` | no | El número de fantasmas elegido al azar antes de las cancelaciones. |
| `abort_group` | `bool` | sí | Ponlo en true y cancela para omitir el resto del grupo de este jugador. Por defecto vale false. Los demás jugadores conservan su turno. |

## entity_effect_tick

Un efecto activo está a punto de actuar. Al cancelar se omite solo esta acción. El tiempo sigue corriendo.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 106 | 1.95 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | El jugador, la criatura o el soporte para armaduras afectado. |
| `effect` | [`handle:registry_entry`](README.md#handles) | no | El efecto de estado activo. |
| `duration` | `i32` | no | Ticks restantes antes de esta acción, o -1 si el efecto es infinito. |
| `amplifier` | `i32` | no | El nivel del efecto menos uno. |
| `flags` | `u32` | no | Suma 1 para un efecto ambiental, 2 para las partículas y 4 para el icono. |
| `player` | [`handle:player`](README.md#handles) | no | Solo aparece si la entidad afectada es un jugador. Opcional. |

## fishing_hook_progress

Un pez ha empezado a acercarse, ha picado o se ha escapado. Este aviso no se puede cancelar.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 107 | 1.109 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | no | El anzuelo. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo del anzuelo. |
| `phase` | [`enum:FishingHookProgress`](types.md#fishinghookprogress) | no | Lo que acaba de ocurrir en el anzuelo. |
| `ticks` | `i32` | no | El nuevo contador de acercamiento o picada, o cero si el pez escapó. La lluvia y la cubierta afectan al ritmo de acercamiento. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que pesca, si sigue en este mundo. Opcional. |

## player_block_contact

Un jugador toca uno de los bloques integrados que enumera la guía de eventos, como el fuego o una telaraña. Las versiones posteriores pueden añadir más. Cancelar omite solo la reacción de ese bloque a ese contacto. El mismo bloque puede volver a preguntar en el siguiente tick.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 108 | 1.116 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque que tocó el jugador. |
| `state` | `u32` | no | El identificador de ejecución del estado del bloque. |

## player_spin_contact

Antes de que un jugador que gira golpee a otro jugador, una criatura o un soporte para armaduras. Cancela para omitir ese objetivo. El giro puede alcanzar al siguiente en el mismo tick. Un golpe permitido termina el giro e invierte el movimiento como de costumbre. El cliente aún puede predecir un rebote.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 109 | 1.117 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad, que puede ser un jugador. |

## thrown_egg_hatch

Un huevo lanzado ha impactado. Al cancelar, no nace nada de este huevo. No incluye los huevos que eclosionan como bloques, como los de tortuga.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 110 | 1.127 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | no | El huevo en el momento del impacto. Puedes consultar su estado durante esta llamada. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo donde impactó. |
| `item` | `item` | no | La pila de objetos que llevaba el huevo. |
| `shooter` | [`handle:entity`](README.md#handles) | no | La entidad viva que lo lanzó, si sigue disponible en este mundo. Opcional. |
| `rolled` | `i32` | no | Cuántos pollos salieron en el sorteo del huevo, de 0 a 4. No cambia al modificar `count`. |
| `count` | `i32` | sí | Número de mobs que se intentará hacer nacer, de 0 a 4. Cambiarlo requiere `world_write`. |
| `kind` | [`handle:registry_entry`](README.md#handles) | sí | Tipo de mob que se puede invocar, inicialmente `minecraft:chicken`. Cambiarlo requiere `world_write`. |

## entity_construct

Un patrón completo está a punto de convertirse en un gólem o un wither. Al cancelar, el patrón queda intacto.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 111 | 1.131 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad propuesta. Lee su instantánea durante esta llamada. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo que contiene el patrón. |
| `blocks` | `list:block_pos` | no | Posiciones del patrón en orden de eliminación, incluidos los espacios que deben ser aire. |
| `states` | `nbt` | no | Matriz de enteros con los identificadores de estado de bloque en tiempo de ejecución, en el orden de `blocks`. |

## sulfur_cube_swallow

Un cubo de azufre ha aceptado un bloque de la mano de un jugador. Al cancelar, ambas pilas quedan en su sitio. Cambiar el objeto propuesto requiere `world_write` y deja intacta la pila del jugador.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 112 | 1.133 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `entity` | [`handle:entity`](README.md#handles) | no | El cubo de azufre. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que se usó. |
| `old` | `item` | no | El bloque que expulsaría el cubo, si lo hay. Opcional. |
| `item` | `item` | sí | Un bloque para tragar. El bloque final debe ser válido y de un tipo distinto al anterior. |

## sulfur_launch

Un géiser de azufre potente ha impulsado a una entidad hacia arriba. Se informa de cada impulso aplicado, incluidos los de los jugadores. El filtro selecciona la entidad impulsada. La llamada se omite si a los plugins no les queda tiempo en ese tick.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 113 | 1.133 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque de azufre potente. |
| `source` | `block_pos` | no | El punto donde el géiser emerge sobre el agua. |
| `velocity` | `vec3` | no | Velocidad añadida por el impulso en bloques por tick. |
| `motion` | `vec3` | no | Velocidad justo después del impulso en bloques por tick. |

## dragon_cloud

El aliento del dragón o una bola de fuego de dragón está a punto de crear una nube. Cancelar impide que se forme y, si se trata de una bola de fuego, evita el efecto visual del impacto. El evento `entity_spawn` aún puede rechazar la nube después.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 114 | 1.133 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `entity` | [`handle:entity`](README.md#handles) | no | La nube antes de que se forme. Consulta su centro con `entity_snapshot`. |
| `source` | [`handle:entity`](README.md#handles) | no | El dragón o la bola de fuego. Puedes comparar esta última con `projectile` en `projectile_hit` aunque ya haya desaparecido. |
| `cause` | `str` | no | `breath` para el aliento de un dragón posado, `fireball` para el impacto de una bola de fuego. |
| `radius` | `f32` | no | Radio inicial en bloques. |
| `wait_ticks` | `i32` | no | Tiempo en ticks hasta que la nube empieza a aplicar efectos. |
| `duration` | `i32` | no | Duración en ticks después de la espera, salvo que la nube se retire antes. |
| `targets` | [`list:handle:entity`](README.md#handles) | no | Para una bola de fuego, hasta 1024 candidatos al centro en orden de búsqueda. La lista puede estar vacía. Los candidatos no tienen por qué recibir daño. Opcional. |
| `more` | `bool` | no | Para una bola de fuego, verdadero si se omitió algún candidato. Opcional. |

## player_change_server

Un jugador va a ser enviado a otro servidor de la red mediante `player_change_server`. Cancelar hace que se quede aquí. No se dispara cuando la red devuelve a un jugador a su servidor de entrada, por ejemplo tras una expulsión.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 115 | 1.136 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `server` | `str` | sí | El ID del otro servidor. Si no es otro servidor de la red, se conserva el valor anterior. |

## mob_block_contact

Un mob ha tocado un bloque que puede afectarle. Cancela para omitir el efecto de ese bloque en esta pasada. Los demás bloques y los fluidos siguen actuando. El filtro selecciona al mob.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 116 | 1.139 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | El mob. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque que ha tocado el mob. |
| `state` | `u32` | no | El identificador de ejecución del estado del bloque en el momento del contacto. |

## structure_placed

Un comando `/place structure` terminó de colocar la estructura en todos los chunks sin errores. Se emite una vez en la región de la posición solicitada. Se excluyen la generación natural y otros comandos de colocación.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 117 | 1.141 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo del comando. |
| `structure` | `str` | no | El ID de la estructura con su espacio de nombres. |
| `pos` | `block_pos` | no | La posición de bloque solicitada. |
| `min` | `block_pos` | no | Las coordenadas mínimas de las piezas tras la colocación, incluidas. |
| `max` | `block_pos` | no | Las coordenadas máximas de las piezas tras la colocación, incluidas. |
| `piece_count` | `i32` | no | La cantidad de piezas del inicio de estructura final. |

## plugin_broadcast

Un mensaje del sistema de un plugin está listo en la barrera. Requiere `broadcast_filter`. Cancelarlo impide el envío a los jugadores y a la consola.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 118 | 1.146 | global | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `plugin` | `str` | no | ID del plugin que envió el anuncio. Un plugin también recibe sus propios anuncios. |
| `message` | `text` | sí | El componente de texto que se enviará. |
| `permission` | `str` | no | El nodo de permiso original o una cadena vacía para todos. |
| `players` | [`list:handle:player`](README.md#handles) | no | Jugadores conectados con permiso en orden de entrada. Ningún manejador puede añadir jugadores. |
| `excluded_recipients` | [`list:handle:player`](README.md#handles) | sí | Omite a estos jugadores. La lista nueva sustituye las exclusiones anteriores. Los identificadores desconocidos o duplicados no tienen efecto. Opcional. |
| `console` | `bool` | sí | Indica si la consola recibe una copia. El valor inicial es verdadero. |

## service_change

Otro plugin empezó o dejó de exportar un servicio. Requiere `events` y `messaging`.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 119 | 1.149 | global | no | `services` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `plugin` | `str` | no | El ID del plugin que exporta el servicio. |
| `name` | `str` | no | El nombre público del servicio, sin el prefijo `live:`. |
| `version` | `str` | no | La versión exportada, sin metadatos de compilación. |
| `reason` | `str` | no | `export` da de alta un registro. Los avisos `reload`, `unload`, `faults` y `budget` lo dan de baja. |

## terrain_result

Envía los resultados a la instancia del plugin que los pidió. Cada fila describe una comprobación anterior. Vuelve a comprobar el chunk antes de usarlo.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 120 | 1.154 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `request` | `i64` | no | El número positivo que devuelve `terrain_request_batch`. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo solicitado. Su identificador puede haber caducado. |
| `chunks` | `nbt` | no | En el orden de la solicitud, con duplicados. Cada compuesto incluye las coordenadas de chunk `x` y `z`, el `tick` del servidor y un `status` de `ready`, `expired` o `closed`. `tick` es el momento de la comprobación según `server_tick`. Las versiones posteriores pueden añadir más estados. |

## player_profile_result

Resultado para la instancia del plugin que hizo la consulta. Requiere `net_http`. Recargar o desactivar el plugin detiene la entrega. Las llamadas en curso conservan su plaza hasta que el servidor recoge las respuestas.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 121 | 1.160 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `request` | `i64` | no | El número positivo que devuelve la consulta. Si un comando responde con un error, el servidor descarta las consultas que ese comando encoló. |
| `cached` | `bool` | no | Acierto en la caché de perfiles compartida y de tamaño limitado, incluso si la respuesta guardada era negativa. |
| `status` | `i32` | no | `ok` si hay un perfil, `not_found` si ninguna cuenta coincide o si no está en la caché al consultar solo la caché, `io_error` si los servicios de cuentas fallaron o están en pausa tras varios fallos, `budget_exceeded` si el perfil es demasiado grande. |
| `profile` | `nbt` | no | UUID, nombre y propiedades con firmas opcionales. El servidor puede agrupar las propiedades por nombre al preparar el evento. Opcional. |

## portal_exit

Se dispara una vez para la entidad que atraviesa el portal cuando ya se conocen el destino y la velocidad, tras `portal_use` y los cambios de `player_teleport`. El filtro selecciona esa entidad. El viaje aún puede fallar. Para fijar o borrar `velocity` hace falta `world_write`. El evento no se puede cancelar. Cancela `portal_use` para detener un viaje.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 122 | 1.164 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad que viaja, en el mundo de origen. Si no es un jugador, léela con `entity_snapshot`. Aquí no se puede leer su NBT y, de camino a otro mundo, las demás llamadas devuelven `stale_handle`. |
| `from` | [`handle:world`](README.md#handles) | no | El mundo del que sale. |
| `to` | [`handle:world`](README.md#handles) | no | El mundo de destino tras los cambios. |
| `portal` | `str` | no | La ruta original, `nether`, `end` o `gateway`. |
| `destination` | `vec3` | no | Las coordenadas finales de llegada en `to`. |
| `before` | `vec3` | no | El movimiento que se usa en el cálculo. Para un jugador es el último que conoce el servidor. Un vehículo puede usar el de quien lo conduce. Puede diferir de la velocidad guardada. |
| `proposed` | `vec3` | no | La velocidad absoluta predeterminada tras el giro o el reinicio de la velocidad, en bloques por tick. Puede superar lo que admite `velocity`. |
| `velocity` | `vec3` | sí | Velocidad absoluta para este viaje. Al principio se omite. Cada componente debe ser finito y estar entre -10 y 10 bloques por tick, ambos incluidos. Incluso si se fija el valor de `proposed`, la velocidad pasa a ser absoluta. Borra el campo para conservar los indicadores relativos habituales. Opcional. |

## player_drop_result

Resultado del lanzamiento solicitado. Requiere `world_write`. Solo lo recibe la instancia del plugin que lo solicitó, mientras sigan activos esa instancia y la sesión del jugador. Si el comando falla, se descarta la solicitud.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 123 | 1.169 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que ejecutó el comando. |
| `request` | `i64` | no | El número pasado en la llamada. |
| `slot` | `i32` | no | La ranura de origen o -1 si el plugin proporcionó la pila. |
| `removed` | `i32` | no | Cantidad retirada del inventario. Es cero si se rechazó el lanzamiento o si el plugin proporcionó la pila. |
| `emitted` | `i32` | no | Cantidad que apareció en el mundo tras aplicar los cambios. Es cero si se rechazó el lanzamiento. |
| `entity` | [`handle:entity`](README.md#handles) | no | La nueva entidad de objeto, solo si el lanzamiento tuvo éxito. Opcional. |
| `reason` | `str` | no | `dropped` si se lanzó el objeto, `denied` si se rechazó el lanzamiento o `changed` si ya no se cumplen las condiciones previas. `vanished` si un manejador de `item_drop` puso `spawns` en false: la pila ya no está en el inventario y no apareció ningún objeto. |

## player_bed_enter

Un jugador está a punto de dormirse en una cama, superadas todas las comprobaciones. Su punto de reaparición ya está fijado. Cancelar lo deja despierto y no le muestra ningún mensaje.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 124 | 1.180 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo de la cama. |
| `pos` | `block_pos` | no | La cabecera de la cama. |

## player_bed_leave

Un jugador se ha levantado de la cama por la mañana, con el botón, por un golpe o por un teletransporte. Si sale del servidor mientras duerme, solo se dispara `player_quit`. Si lo despierta una llamada en vivo de un plugin, no se dispara nada.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 125 | 1.180 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo de la cama. |
| `pos` | `block_pos` | no | La cabecera de la cama. Una cama de paja ya ha desaparecido. |

## player_game_mode_change

El modo de juego de un jugador está a punto de cambiar a otro. Cancelar mantiene el que tiene. Un cambio hecho por un controlador de este evento no lo vuelve a disparar.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 126 | 1.180 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `old` | [`enum:GameMode`](types.md#gamemode) | no | El modo en el que está. |
| `new` | [`enum:GameMode`](types.md#gamemode) | no | El modo en el que estaría. |
| `cause` | [`enum:GameModeCause`](types.md#gamemodecause) | no | Por qué cambia. Versiones posteriores pueden añadir más motivos. |

## player_sign_change

Un jugador ha terminado de escribir en un cartel que puede editar. Cancelar deja el cartel como estaba, y para escribir tiene que abrirlo de nuevo.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 127 | 1.180 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo del cartel. |
| `pos` | `block_pos` | no | La posición del bloque del cartel. |
| `front` | `bool` | no | Verdadero para el anverso del cartel y falso para el reverso. |
| `lines` | `list:str` | sí | Las cuatro líneas como texto sin formato, antes del filtro de texto. Una lista asignada aquí debe tener cuatro, cada una de 384 unidades UTF-16 como máximo y sin caracteres de control ni `§`. Una línea cambiada no se filtra. |

## player_book_edit

Un jugador guarda o firma un libro y pluma que lleva. Cancelar deja el libro como estaba y se lo muestra así. Lo que un controlador cambie en su inventario ocurre después de guardar el libro.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 128 | 1.180 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `slot` | `i32` | no | La ranura del inventario donde está el libro, de 0 a 8 o 40 para la mano secundaria. |
| `pages` | `list:str` | sí | Las páginas como texto sin formato, antes del filtro de texto. Como máximo 100, cada una de 1024 unidades UTF-16 como máximo. Una página cambiada no se filtra. |
| `title` | `str` | sí | El título, solo al firmarlo. Se puede cambiar por otro de 1 a 32 unidades UTF-16, pero no añadirlo ni quitarlo. Opcional. |

## player_custom_click

El cliente de un jugador envió una acción de clic personalizada, de un evento de clic `custom` en un texto o de un botón de un diálogo. Un cliente puede enviar cualquier ID y contenido en cualquier momento, así que comprueba ambos. Los botones de un `dialog` de `virtual_create` no lo disparan, porque la respuesta llega a su propio controlador.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 129 | 1.180 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `action` | `str` | no | El ID de la acción, como `shop:buy`. |
| `payload` | `nbt` | no | Lo que venía con ella. Puede ser cualquier etiqueta NBT, no solo un compound. Opcional. |

## player_trade

Un jugador está a punto de completar un intercambio con un aldeano o un vendedor ambulante. Se dispara una vez por intercambio, antes de pagar nada, y solo si el intercambio llegaría a hacerse. Mayús+clic o Ctrl+Q hacen los intercambios de uno en uno. Cancelar uno detiene el clic, y los anteriores se mantienen. No se puede cambiar ningún campo. El intercambio también se descarta si un manejador cambia las ofertas del comerciante o el inventario, el cursor, la casilla seleccionada de la barra de acceso rápido, el menú, el mundo, el modo de juego o la posición del jugador. Matar al jugador o eliminar al comerciante no surte efecto hasta que termina todo el clic, así que cancela también.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 130 | 1.182 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `entity` | [`handle:entity`](README.md#handles) | no | El aldeano o el vendedor ambulante. |
| `offer` | `i32` | no | La posición de la oferta en la lista del comerciante, empezando en cero. |
| `cost` | `item` | no | Lo que este intercambio cobra del primer objeto que pide, con los descuentos. |
| `second_cost` | `item` | no | Lo que cobra del segundo objeto, si pide uno. Opcional. |
| `result` | `item` | no | Lo que da el intercambio. |
| `batch` | `i32` | no | Número del intercambio en este clic, empezando en uno. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | no | La acción del clic. |
| `button` | `i32` | no | El botón del ratón o la tecla de la barra de acceso rápido. |

## player_station_take

Un jugador está a punto de recoger el resultado de un cortapiedras, un telar o una mesa de cartografía. Se dispara una vez por recogida, antes de gastar nada, y solo si la recogida llegaría a hacerse. Mayús+clic, Ctrl+Q o el doble clic recogen los resultados de uno en uno. Cancelar una recogida detiene el clic, y las anteriores se mantienen. No se puede cambiar ningún campo. La recogida también se descarta si un manejador cambia lo seleccionado en el menú o el inventario, el cursor, la casilla seleccionada de la barra de acceso rápido, el menú, el mundo, el modo de juego o la posición del jugador. Matar al jugador o eliminar el bloque no surte efecto hasta que termina todo el clic, así que cancela también. Los menús de `inventory_open_virtual` no lo disparan.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 131 | 1.182 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | El bloque, en el mundo del jugador. Se omite si el menú se abrió sin un bloque. Opcional. |
| `station` | [`enum:Station`](types.md#station) | no | Qué bloque es. Las versiones posteriores pueden añadir más. |
| `recipe` | `str` | no | El ID de la receta, solo en un cortapiedras. Opcional. |
| `inputs` | `nbt` | no | Las pilas de entrada completas antes de esta recogida, por casilla. Un cortapiedras solo tiene `0`. Un telar tiene el estandarte en `0`, el tinte en `1` y el diseño, si lo hay, en `2`. Una mesa de cartografía tiene el mapa en `0` y lo que se le añade en `1`. Se omiten las casillas vacías. |
| `result` | `item` | no | El resultado tal como lo muestra el menú. Un mapa ampliado o bloqueado recibe su nuevo ID después del evento. |
| `batch` | `i32` | no | Número de la recogida en este clic, empezando en uno. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | no | La acción del clic. |
| `button` | `i32` | no | El botón del ratón o la tecla de la barra de acceso rápido. |

## entity_tame

Una criatura está a punto de tener a un jugador como dueño, porque le dio de comer o porque el caballo que monta cede. Se dispara antes de que ocurra nada de eso, y nunca por un intento fallido. Al cancelar, pasa a ser un intento fallido: la comida se gasta y el caballo tira al jugador. No se puede cambiar ningún campo. Al dar de comer, no ocurre nada y la comida se conserva si un manejador elimina o mueve a la criatura, cambia su equipo, o cambia el objeto en la mano, la ranura seleccionada de la barra de acceso rápido, el menú, el mundo, el modo de juego o la posición del jugador. Con un caballo montado, mover al jugador o al caballo, eliminar al caballo o cambiar su equipo cuenta como cancelar. No lo disparan un zorro u ocelote que empieza a confiar en un jugador, las crías que nacen domesticadas, los comandos ni lo que hacen los plugins.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 132 | 1.184 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La criatura. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que sería su dueño. |

## entity_breed

Dos criaturas están a punto de tener una cría. Se dispara antes de que exista la cría y de que cambie ninguno de los padres, también con aldeanos que han encontrado una cama libre y con tortugas, ranas y sniffers, que ponen huevos. Al cancelar no hay cría, huevo, experiencia ni progreso. Los animales dejan de estar en celo y se les puede volver a alimentar enseguida. Los aldeanos actúan como si no hubieran encontrado cama, y la comida que gastaron no vuelve. Eliminar o mover a uno de los padres, o cambiar su equipo, cuenta como cancelar. No se puede cambiar ningún campo. Después llega `entity_spawn` con el motivo `breeding` para la cría. Si solo se cancela ese, los padres quedan como si la hubieran tenido. No lo disparan un huevo generador usado sobre una criatura, los huevos que eclosionan, ni un allay o un shulker que se duplica.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 133 | 1.184 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | El progenitor al que le toca. |
| `partner` | [`handle:entity`](README.md#handles) | no | El otro progenitor. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que alimentó a `entity` o, si no, el que alimentó a `partner`. No está si ninguno está conectado, ni con aldeanos. Opcional. |
| `kind` | [`handle:registry_entry`](README.md#handles) | no | El tipo de entidad de la cría, o de lo que sale de los huevos. |
| `egg` | `bool` | no | Si en su lugar ponen huevos. |

## entity_shear

Unas tijeras están a punto de quitarle algo a una criatura: lana, setas, una calabaza, la flor de un gólem de cobre, el bloque de un cubo de azufre, o una silla de montar, alfombra, arnés o armadura de lobo. Se dispara con jugadores y con dispensadores, antes de que caiga nada y de que se gasten las tijeras. Al cancelar, la criatura y las tijeras quedan como estaban, y el dispensador suena como cuando falla. No se puede cambiar ningún campo. Ocurre lo mismo si un manejador elimina o mueve a la criatura, cambia su equipo, o cambia el objeto en la mano, la ranura seleccionada de la barra de acceso rápido, el menú, el mundo, el modo de juego o la posición del jugador. Con una champivaca, `entity_convert` llega después y antes de que caiga nada. No lo disparan una rienda cortada, una colmena ni lo que hacen los plugins.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 134 | 1.184 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La criatura. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que usa las tijeras. Opcional. |
| `pos` | `block_pos` | no | El dispensador, en el mundo de la criatura. Opcional. |
| `tool` | `item` | no | Las tijeras. |
| `equipment` | `item` | no | Lo que la criatura lleva o sostiene y perdería. No está con la lana, las setas ni la calabaza. Opcional. |

## entity_convert

Una criatura está a punto de convertirse en otra. De la nueva todavía no existe nada. Al cancelar se queda como está, y una espera que se agotó vuelve a empezar completa, así que por un zombi en el agua solo se pregunta de nuevo después de ella. A un aldeano zombi hay que curarlo otra vez, y un renacuajo vuelve a crecer desde el principio. Un aldeano al que mata un zombi muere como con cualquier otro golpe, un rayo daña a un cerdo o a un aldeano como a los demás, y la champivaca no se esquila. Eliminar o mover a la criatura, o cambiar su equipo, cuenta como cancelar. Lo demás que un manejador le haga a la criatura, como daño o un efecto, puede llegar después de la conversión y perderse, así que cancela también si tiene que contar. No se puede cambiar ningún campo. Después llega `entity_spawn` con el motivo `conversion` para la nueva. No lo disparan los slimes que se dividen, un gólem de cobre que se vuelve estatua, las criaturas de un chunk que se carga ni lo que hacen los plugins.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 135 | 1.184 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La criatura tal como es ahora. |
| `kind` | [`handle:registry_entry`](README.md#handles) | no | El tipo de entidad en el que se convierte. |
| `cause` | [`enum:ConversionCause`](types.md#conversioncause) | no | El motivo. Versiones posteriores pueden añadir más. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que esquila una champivaca. No está en los demás casos. Opcional. |

## block_form

Un bloque va a formarse por sí solo: roca, obsidiana, basalto o piedra donde la lava toca algo, hielo quebradizo o hielo a partir de agua, una capa de nieve, u hormigón a partir de su polvo. Se dispara antes de que el bloque cambie, y no por un cambio que rechaza una zona protegida. Si se cancela, el bloque queda como está y el servidor puede volver a preguntar la próxima vez que el bloque se actualice. Lo que coloca un jugador, un mob, un comando o un plugin no lo dispara.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 136 | 1.185 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque. |
| `state` | `u32` | no | El ID de estado de bloque en tiempo de ejecución que tiene ahora. |
| `result` | `u32` | sí | El ID de estado de bloque en tiempo de ejecución que recibe. Puede ser cualquier bloque menos un líquido o, si `state` es un polvo de hormigón, un polvo de hormigón. |

## player_initial_spawn

Antes de cargar los chunks de entrada. Cambia el mundo y la posición juntos a un destino seguro. El servidor no comprueba el suelo. Cancelar desconecta al jugador. No se aplica al reinicio en caliente ni a la reaparición.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 137 | 1.187 | global | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | Jugador aún sin conectar, solo para consultar permisos. |
| `uuid` | `str` | no | UUID en minúsculas con guiones. |
| `name` | `str` | no | Nombre del perfil. |
| `first_join` | `bool` | no | No hay datos guardados ni visitas anteriores. |
| `world` | [`handle:world`](README.md#handles) | sí | Mundo de destino cargado. |
| `at` | `vec3` | sí | Posición de destino. |
| `reason` | `text` | sí | Mensaje al cancelar. |

## player_admission

Tras configurar el cliente, justo antes de entrar. El destino es fijo. Cancela para denegar el acceso.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 138 | 1.187 | global | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | Jugador aún sin conectar, solo para consultar permisos. |
| `uuid` | `str` | no | UUID en minúsculas con guiones. |
| `name` | `str` | no | Nombre del perfil. |
| `first_join` | `bool` | no | No hay datos guardados ni visitas anteriores. |
| `world` | [`handle:world`](README.md#handles) | no | Mundo de destino cargado. |
| `at` | `vec3` | no | Posición de destino. |
| `reason` | `text` | sí | Mensaje al cancelar. |

## player_advancement_criterion

Antes de conceder un criterio nuevo fuera de una llamada en vivo. Cancelar mantiene el progreso.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 139 | 1.191 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | Jugador. |
| `advancement` | `str` | no | ID del avance. |
| `criterion` | `str` | no | Nombre del criterio. |

## entity_change_block

Una entidad está a punto de cambiar un bloque: un enderman coge o deja uno, un bloque que cae se asienta, una oveja pasta, un zombi rompe una puerta, una criatura o un jugador pisotea tierra de cultivo, un jugador come de una tarta, le pone una vela, llena un compostador, trabaja un bloque con una azada, una pala o un hacha, encera cobre, pone un ojo de ender en un marco, vierte agua sobre tierra, cepilla arena o grava sospechosa, recoge bayas luminosas, ilumina mena de redstone, derrite nieve polvo o inclina una foliogota grande, una flecha en llamas prende dinamita, una botella de agua arrojada apaga un fuego, un devastador o un wither rompe lo que le estorba, o una barca un nenúfar. Cancelar deja el bloque como está. Un bloque que cae y se rechaza desaparece y no suelta nada.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 140 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque. |
| `from` | `u32` | no | Su estado actual. |
| `state` | `u32` | no | El estado que recibe. |
| `gone` | `nbt` | no | Lo que nombra el evento y ya no está, como una bola de nieve que dio en algo o una TNT que estalló. Una lista de compounds: los handles `entity` y `world`, y `body`, sus datos guardados con `id` y `UUID`. Opcional. |

## entity_shoot

Un jugador o una criatura está a punto de disparar un arco o una ballesta. Se dispara antes de `entity_coming` para lo que se lanza. Cancelar impide que el proyectil entre en el mundo. La munición se gasta de todos modos. `entity_coming` no llega para un proyectil que un plugin elimina aquí.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 141 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | Quien dispara. |
| `projectile` | [`handle:entity`](README.md#handles) | no | Lo que se dispara. Se puede leer y cambiar como cualquier otra entidad. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `weapon` | `item` | no | El arco o la ballesta. |
| `ammo` | `item` | no | Lo que dispara. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que sostiene el arma. |
| `force` | `f32` | no | Cuánto se tensó el arco, de 0 a 1, o un tercio de la velocidad a la que dispara una ballesta o una criatura. |

## player_toggle

Un jugador está a punto de empezar o dejar de agacharse, esprintar, volar, planear o nadar, según su cliente o su movimiento. Cancelar lo deja como está, y se avisa a su cliente.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 142 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `what` | `str` | no | `sneak`, `sprint`, `fly`, `glide` o `swim`. |
| `on` | `bool` | no | Si empieza. |

## player_food

La comida de un jugador está a punto de cambiar porque come, le entra hambre o tiene un efecto de saturación. Cancelar deja su comida y su saturación como están.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 143 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `food` | `i32` | sí | Su comida después. Un valor cambiado se mantiene entre 0 y 20. |
| `item` | `item` | no | Lo que come. Opcional. |
| `why` | `str` | no | `eat`, `hunger` o `effect`. |
| `whole` | `i32` | no | Lo que sería `food` si nada lo limitara a 20. |

## entity_combust

Una criatura, un jugador, un objeto en el suelo o un orbe de experiencia ha empezado a arder, antes de que el fuego haga nada. Cancelar le devuelve el fuego que tenía antes, que casi siempre es ninguno. En un servidor con un plugin hecho para Paper llega también para botes, vagonetas, soportes para armadura, proyectiles y bolas de fuego, cada vez que el fuego los enciende.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 144 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | Quien arde. |
| `seconds` | `f32` | sí | Durante cuánto tiempo, antes de que su armadura lo acorte. |
| `by` | [`handle:entity`](README.md#handles) | no | La entidad que lo causó, como un zombi en llamas, una flecha o un rayo. Opcional. |
| `why` | `str` | no | `entity`, `fire`, `lava` o `sun`. `other` es el fuego propio de una bola de fuego, o un soporte para armadura que enciende lo que lo daña. |
| `gone` | `nbt` | no | Lo que nombra el evento y ya no está, como una bola de nieve que dio en algo o una TNT que estalló. Una lista de compounds: los handles `entity` y `world`, y `body`, sus datos guardados con `id` y `UUID`. Opcional. |

## player_fish

Un jugador lanza una caña de pescar o la recoge, o un pez se acerca, pica o se escapa. Cancelar un lanzamiento impide que el anzuelo entre en el mundo, cancelar una picada hace que el pez se vaya antes de que nadie lo vea ni lo oiga, y cancelar lo demás deja el anzuelo donde está. Que un pez se acerque o se escape no se puede cancelar.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 145 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `hook` | [`handle:entity`](README.md#handles) | no | El anzuelo. |
| `state` | `str` | no | `fishing` al lanzar, `caught_fish`, `caught_entity`, `in_ground`, `reel_in`, o `bite` cuando pica un pez, `lured` cuando se acerca uno y `failed_attempt` cuando uno se ha escapado. |
| `caught` | [`handle:entity`](README.md#handles) | no | La entidad que arrastra, o el objeto que ha pescado, que aún no está en el mundo y se puede cambiar. Opcional. |
| `xp` | `i32` | sí | La experiencia que da una captura. No menos de 0. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que sostiene la caña. |

## player_shear

Un jugador está a punto de esquilar a una criatura, y ya está decidido qué se le quita. Cancelar deja a la criatura y las tijeras como están. `entity_shear` pregunta antes de eso y llega primero. También es el evento para una silla de montar y otras cosas que lleva una criatura.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 146 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `entity` | [`handle:entity`](README.md#handles) | no | La criatura. |
| `item` | `item` | no | Las tijeras. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que las sostiene. |
| `items` | `list:item` | sí | Lo que se le quita. |

## player_bed

Un jugador está a punto de acostarse en una cama, lo intentó en una que no sirve, o se levanta de una. Cancelar lo deja en pie y, en una cama que no sirve, evita también el mensaje y la explosión. Que se levante no se puede cancelar.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 147 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | La cama. |
| `what` | `str` | no | `enter` o `leave`. |
| `result` | `str` | no | Si dormiría: `ok`, `not_possible_now`, `not_possible_here`, `not_safe`, `too_far_away`, `obstructed` o `explosion`. |
| `allows` | `bool` | sí | Si se acuesta. True para `ok` y false para los demás, salvo que un manejador lo cambie. |
| `explodes` | `bool` | sí | Si la cama explota, o si una cama de paja se rompe. Falta donde no lo haría. Opcional. |
| `message` | `text` | sí | Lo que se le dice de una cama que no sirve. Opcional. |
| `may_sleep` | `bool` | no | Con `enter`, si ahora se puede dormir allí en una cama así, sin contar lo que lo impida. Una cama también puede estar demasiado lejos de día. Opcional. |
| `sets_spawn` | `str` | no | Con `enter`, si la cama fija ahora allí el punto de reaparición: `yes`, `too_light` si tiene que estar oscuro o `never`. Opcional. |

## player_hide

Un plugin ocultó un jugador o una entidad a un jugador, o se lo vuelve a mostrar. Se avisa al final de ese tick. Mientras un plugin escuche esto, quien se une no se muestra a nadie, ni nadie a esa persona, hasta que los plugins hayan recibido `player_join`, así que quien se oculta ahí nunca llegó a verse.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 148 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador al que se le oculta. |
| `uuid` | `str` | no | El UUID de quien o lo que se oculta, en minúsculas y con guiones. |
| `hidden` | `bool` | no | Si ya no puede verlo. |

## entity_interact

Una entidad que no es un jugador está a punto de activar un bloque al estar encima, dentro o al lado. Cancelar deja el bloque como está.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 149 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque. |
| `how` | `str` | no | Qué hace: pisar una placa de presión (`plate`) o pulsar un botón de madera (`button`), tirar de un cable trampa (`tripwire`), inclinar una hoja de plantaforma (`dripleaf`), encender una mena (`ore`), abrir una puerta (`door`), pisotear tierra de cultivo (`trample`) o pisar un huevo (`egg`). |

## entity_mount

Una entidad o un jugador se sube a otra entidad o se baja de ella. Cancelar lo impide si `asked` es verdadero. Si no, ocurre de todos modos o ya ha ocurrido.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 150 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | Quien monta. |
| `vehicle` | [`handle:entity`](README.md#handles) | no | Lo que monta. |
| `on` | `bool` | no | Si se sube. |
| `asked` | `bool` | no | Si cancelar lo impide. |
| `gone` | `nbt` | no | Lo que montaba, si ya no está, como una vagoneta que se quitó. Una lista de compounds: los handles `entity` y `world`, y `body`, sus datos guardados con `id` y `UUID`. Opcional. |

## vehicle_damage

Una barca o una vagoneta está a punto de recibir daño de un ataque, un proyectil o una explosión. Si eso la rompe, el evento llega una segunda vez con `breaks`, y cancelar ese la deja entera.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 151 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La barca o la vagoneta. |
| `source` | [`handle:registry_entry`](README.md#handles) | no | El tipo de daño. |
| `attacker` | [`handle:entity`](README.md#handles) | no | Quien lo causó. Opcional. |
| `direct` | [`handle:entity`](README.md#handles) | no | Lo que le dio, si no es `attacker`, como la flecha. Opcional. |
| `amount` | `f32` | sí | El daño. Un cambio no cuenta si `breaks` es verdadero. |
| `breaks` | `bool` | no | Si está a punto de romperse. |
| `gone` | `nbt` | no | Lo que nombra el evento y ya no está, como una bola de nieve que dio en algo o una TNT que estalló. Una lista de compounds: los handles `entity` y `world`, y `body`, sus datos guardados con `id` y `UUID`. Opcional. |

## hanging_break

Un cuadro, un marco, el nudo de una correa o un cojín está a punto de romperse, o el objeto de un marco a punto de caer. Cancelar lo deja como está.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 152 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | Lo que cuelga ahí. |
| `cause` | `str` | no | `physics` si ya nada lo sostiene, `obstruction` si hay algo en su sitio, `entity`, `explosion` o `default`. |
| `by` | [`handle:entity`](README.md#handles) | no | Quién o qué lo rompe. Opcional. |
| `direct` | [`handle:entity`](README.md#handles) | no | Lo que le dio, si no es `by`, como la flecha. Opcional. |
| `source` | [`handle:registry_entry`](README.md#handles) | no | El tipo de daño, si recibe daño. Opcional. |
| `item` | `bool` | no | Si solo cae el objeto del marco y el marco se queda. |
| `gone` | `nbt` | no | Lo que nombra el evento y ya no está, como una bola de nieve que dio en algo o una TNT que estalló. Una lista de compounds: los handles `entity` y `world`, y `body`, sus datos guardados con `id` y `UUID`. Opcional. |

## entity_air

El aire de un jugador o de una criatura está a punto de cambiar: menos bajo el agua, más fuera de ella, o lo que un plugin fije con el acto `air`. Cancelar lo deja como está.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 153 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | El jugador o la criatura. |
| `had` | `i32` | no | Lo que tiene ahora, en ticks. |
| `air` | `i32` | sí | Lo que está a punto de tener. A -20 recibe daño y vuelve a tener 0. |

## entity_leash

La correa de una entidad está a punto de atarse a algo, o se suelta. Cancelar lo impide si lo hace un jugador. Si no, ya ha ocurrido.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 154 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad que lleva la correa. |
| `holder` | [`handle:entity`](README.md#handles) | no | A quién o a qué queda atada: un jugador o el nudo de una valla. Se omite cuando la correa se suelta. Opcional. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que lo hace. Opcional. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que usa. Opcional. |
| `why` | `str` | no | `tie`, o `player`, `distance` o `holder_gone` cuando se suelta. |

## entity_tamed

Un jugador está a punto de domar a una criatura. Sigue siendo salvaje cuando un manejador se entera. Cancelar la mantiene salvaje, como si el intento hubiera fallado. `entity_tame` pregunta primero y, si se cancela, este no se dispara.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 155 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La criatura. |
| `owner` | [`handle:player`](README.md#handles) | no | El jugador. |

## creeper_charge

Un rayo está a punto de cargar un creeper. Cancelar lo deja como está, pero igualmente recibe daño.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 156 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | El creeper. |
| `bolt` | [`handle:entity`](README.md#handles) | no | El rayo. Opcional. |

## entity_knockback

Un golpe o una explosión está a punto de empujar a una criatura o a un jugador. Cancelar deja su movimiento como está. No se dispara si el empujón no cambia nada, como cuando se resiste, ni para los soportes para armaduras.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 157 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | Quien recibe el empujón. |
| `by` | [`handle:entity`](README.md#handles) | no | Quien lo causó: quien golpeó o quien disparó lo que le dio. Opcional. |
| `direct` | [`handle:entity`](README.md#handles) | no | Lo que le dio, si no es `by`, como la flecha. Opcional. |
| `source` | [`handle:registry_entry`](README.md#handles) | no | El tipo de daño del golpe del que forma parte. Opcional. |
| `why` | `str` | no | `hurt` para el empujón que da cualquier golpe, `attack` para el que añade correr o un encantamiento, `sweep`, `shield`, `projectile` para el propio de una flecha, o `explosion`. |
| `strength` | `f64` | no | Su fuerza, antes de la resistencia. |
| `push` | `vec3` | sí | Lo que añade a su movimiento, en bloques por tick. |
| `gone` | `nbt` | no | Lo que nombra el evento y ya no está, como una bola de nieve que dio en algo o una TNT que estalló. Una lista de compounds: los handles `entity` y `world`, y `body`, sus datos guardados con `id` y `UUID`. Opcional. |

## client_payload

Un cliente en juego envió datos personalizados por un canal que los plugins abrieron con `channel_open` o `channel_open_quietly`. Lo oyen todos los plugins, sin importar quién lo abrió.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 158 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `channel` | `str` | no | El ID del canal. |
| `payload` | `nbt` | no | Los datos, una matriz de bytes. |

## client_channels

Un cliente en juego anunció canales de datos personalizados que no tenía, o retiró algunos.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 159 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `channels` | `list:str` | no | Los ID de los canales, en el orden en que los nombró el cliente. |
| `added` | `bool` | no | Si ahora los tiene. |

## unknown_command

Un jugador, la consola, RCON, un bloque de comandos o una vagoneta con uno dio un comando que nadie conoce, o solo el principio de uno, y está a punto de saberlo. Si se cambia el mensaje, recibe ese en lugar del propio del servidor, y si se omite, no recibe nada.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 160 | 1.193 | region, global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador, omitido para todos los demás. Opcional. |
| `command` | `str` | no | El comando, sin la `/`. |
| `message` | `text` | sí | Lo que se le dice. Opcional. |
| `rcon` | `bool` | no | Si llegó por RCON. Se omite en otro caso. Opcional. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo del bloque de comandos o de la vagoneta. Se omite para todos los demás. Opcional. |
| `pos` | `block_pos` | no | El bloque de comandos. Opcional. |
| `minecart` | [`handle:entity`](README.md#handles) | no | La vagoneta con bloque de comandos. Opcional. |
| `name` | `str` | no | El nombre con el que se le conoce: el que se le ha puesto, o `@`. Opcional. |

## commands_sent

El cliente de un jugador está a punto de recibir los comandos que muestra y completa. Un nombre que se quita de la lista no se muestra, pero sigue funcionando para quien lo escriba y tenga permiso. Los nombres que no estaban no se añaden.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 161 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `commands` | `list:str` | sí | Los nombres de los comandos, sin la `/`. |
| `trees` | `list:nbt` | sí | Los argumentos que el cliente muestra de tus comandos en lugar de aquellos con los que se registraron: una lista, vacía al principio, a la que se añaden compuestos de `commands`, sus identificadores, y `nodes`. Sin nodos, el cliente no muestra ninguno de ellos. Un nodo con `names` se muestra como los comandos de esos nombres, sean de quien sean y existan o no. El servidor sigue leyendo cada comando como se registró. |

## client_options

Un jugador en el juego cambió las opciones de su cliente.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 162 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `options` | `nbt` | no | Las opciones, como las da `connection_info`. |
| `before` | `nbt` | no | Las que había antes. |

## bucket_use

Un jugador está a punto de llenar un cubo con un bloque, o de vaciar uno.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 163 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque que se vacía, o donde se vierte. |
| `clicked` | `block_pos` | no | El bloque en el que hizo clic. |
| `face` | [`enum:Face`](types.md#face) | no | La cara en la que hizo clic. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano en la que está. |
| `fills` | `bool` | no | Si se llena, y no se vacía. |
| `item` | `item` | no | El cubo. |
| `result` | `item` | sí | Lo que recibe a cambio. Un jugador en modo creativo conserva el que vacía. |
| `entity` | [`handle:entity`](README.md#handles) | no | La vaca, champiñaca o cabra que se ordeña. Solo está en ese caso, que se da en un servidor con un plugin hecho para Paper. `pos` y `clicked` son entonces el lugar donde está. Opcional. |

## player_hit_block

Un jugador hizo clic en un bloque para picarlo. Ocurre una vez por clic, antes de que el bloque se entere y antes de `player_break_check`. Al cancelarlo, el bloque se queda. No se avisa de los bloques que no puede picar, como los de la protección del spawn.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 164 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | El bloque. |
| `face` | [`enum:Face`](types.md#face) | no | La cara en la que hizo clic. |
| `item` | `item` | no | El objeto de la mano principal. Se omite si está vacía. Opcional. |
| `instant` | `bool` | sí | Si el bloque se rompe al instante, como la hierba, y todos en modo creativo. Ponlo en true para romper uno que no lo haría. False no tiene efecto. |
| `stays` | `bool` | no | Si no puede romperlo, como en el modo aventura, de modo que es solo un clic. Solo lo reciben los plugins hechos para Paper; si no, se omite. Opcional. |

## player_dig_abort

Un jugador soltó un bloque a su alcance antes de romperlo, también uno que no se le dejaba picar.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 165 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | El bloque. |
| `item` | `item` | no | El objeto en su mano principal; se omite si está vacía. Opcional. |

## player_release_item

Un jugador soltó un objeto que estaba usando, como un arco o un escudo, antes de que haga lo que hace entonces. Un objeto que se consume, como la comida, no se suelta.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 166 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano en la que está. |
| `item` | `item` | no | El objeto. |
| `ticks` | `i32` | no | Cuántos ticks se usó. |

## player_step

El paso de un jugador está a punto de hundir una placa de presión, pisotear tierra de cultivo, romper un huevo de tortuga o inclinar una foliogota grande, o cae sobre mena de redstone. Si se cancela, el bloque queda como está, y por una placa sobre la que siga se vuelve a preguntar cada tick. No se avisa de un paso sobre un cable trampa.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 167 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | El bloque. |

## restart_handoff

Un reinicio en caliente está a punto de guardar el mundo y entregar sus jugadores al proceso nuevo. `on_unload` llega después del manejador del último plugin. Lo que cambia un manejador se guarda y pasa al proceso nuevo. Los manejadores se ejecutan desde el último plugin cargado hasta el primero. Si el reinicio falla, este proceso continúa y un plugin que tiene `whole_world` recibe `on_reload` con su propia versión.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 168 | 1.193 | global | no | `core` |

## item_despawn

Un objeto lleva cinco minutos ahí y está a punto de desaparecer. Cancelar lo deja el mismo tiempo otra vez.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 169 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | El objeto. |
| `at` | `vec3` | no | Dónde está. |

## potion_splash

Una poción arrojada se rompió, antes de que le haga nada a nadie. Cancelar evita sus efectos y su agua, y que una persistente deje una nube. El fuego del lugar donde cayó ya está apagado.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 170 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La poción. |
| `world` | [`handle:world`](README.md#handles) | no | Su mundo. |
| `at` | `vec3` | no | Dónde está. |
| `hit` | [`handle:entity`](README.md#handles) | no | La entidad a la que dio. Opcional. |
| `pos` | `block_pos` | no | El bloque en el que dio. Opcional. |
| `face` | [`enum:Face`](types.md#face) | no | La cara de ese bloque. Opcional. |
| `lingering` | `bool` | no | Si es una poción persistente. |
| `targets` | [`list:handle:entity`](README.md#handles) | sí | Quienes reciben sus efectos, si los tiene: criaturas y jugadores cercanos. Un manejador puede añadir otros del mismo mundo. Vacía para una poción persistente. |
| `strengths` | `list:f64` | sí | Una lista de números decimales, uno por cada uno de `targets`: con qué fuerza les llega, hasta 1. Los que tienen 0 no reciben nada. |
| `hurt` | [`list:handle:entity`](README.md#handles) | sí | A quienes daña su agua. Un manejador puede quitar algunos y añadir otras criaturas. Opcional. |
| `put_out` | [`list:handle:entity`](README.md#handles) | sí | Quienes arden y su agua apaga. Opcional. |
| `refreshed` | [`list:handle:entity`](README.md#handles) | sí | Los ajolotes a los que su agua da aire. Opcional. |
| `cloud` | [`handle:entity`](README.md#handles) | no | La nube que deja una poción persistente. Aún no está en el mundo, y un manejador puede cambiarla. Opcional. |
| `gone` | `nbt` | no | Lo que nombra el evento y ya no está, como una bola de nieve que dio en algo o una TNT que estalló. Una lista de compounds: los handles `entity` y `world`, y `body`, sus datos guardados con `id` y `UUID`. Opcional. |

## entity_birth

Dos animales o aldeanos están a punto de tener una cría, que ya está hecha, con todo lo que recibe de ellos. Cancelar impide que nazca. `entity_breed` pregunta antes de que exista y llega primero. `entity_coming` llega después. No se envía para los que ponen huevos o desovan: tortugas, ranas y olfateadores.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 171 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La cría. Aún no está en el mundo, y un manejador puede cambiarla. |
| `mother` | [`handle:entity`](README.md#handles) | no | Quien la tiene. |
| `father` | [`handle:entity`](README.md#handles) | no | El otro. |
| `breeder` | [`handle:player`](README.md#handles) | no | El jugador que les dio de comer. Opcional. |
| `xp` | `i32` | sí | La experiencia que da, 0 si no da ninguna. |

## player_totem

Un jugador está a punto de morir si no lo salva un tótem de la inmortalidad. Se envía tanto si tiene uno en la mano como si no, pero no para aquello de lo que un tótem nunca salva, como el vacío y `/kill`.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 172 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que tiene el tótem. Se omite si no lo tiene ninguna. Opcional. |
| `saves` | `bool` | sí | Si sobrevive, lo que gasta el tótem. Un manejador también puede salvarlo sin tenerlo. |

## slime_split

Un slime, un cubo de magma o un cubo de azufre murió y está a punto de dividirse en otros más pequeños. Cancelar hace que no quede ninguno.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 173 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `body` | `nbt` | no | Lo que era, tal como lo da `entity_body`, sin todo lo que llevaba o hacía. Ya no está. |
| `world` | [`handle:world`](README.md#handles) | no | Su mundo. |
| `count` | `i32` | sí | En cuántos se divide, hasta 1024. |

## stand_swap

Un jugador está a punto de darle algo a un soporte para armaduras, quitarle algo, o ambas cosas. Cancelar deja a los dos como están.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 174 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `entity` | [`handle:entity`](README.md#handles) | no | El soporte para armaduras. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que usa. |
| `slot` | `str` | no | En qué parte del soporte: `mainhand`, `offhand`, `feet`, `legs`, `chest` o `head`. |
| `held` | `item` | no | Lo que sostiene el jugador. Opcional. |
| `has` | `item` | no | Lo que el soporte tiene ahí. Opcional. |

## vehicle_move

Una barca o una vagoneta se movió o giró. Se dispara una vez al acabar el tick.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 175 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La barca o la vagoneta. |
| `world` | [`handle:world`](README.md#handles) | no | Su mundo. |
| `from` | `vec3` | no | Dónde estaba. |
| `to` | `vec3` | no | Dónde está. |
| `from_yaw` | `f32` | no | Hacia dónde miraba. |
| `from_pitch` | `f32` | no | Cuánto apuntaba hacia arriba o hacia abajo. |
| `yaw` | `f32` | no | Hacia dónde mira. |
| `pitch` | `f32` | no | Cuánto apunta hacia arriba o hacia abajo. |

## menu_drag

Un jugador soltó tras arrastrar una pila por las ranuras de un menú, antes de que se ponga en ellas. También cuenta con una sola ranura.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 176 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `menu` | `i64` | no | El número del menú, como lo da `menu_info`. |
| `kind` | `i32` | no | 0 para repartirla por igual, 1 para una en cada ranura, 2 para una pila llena en cada una en modo creativo. |
| `slots` | `nbt` | no | Lo que tendría cada ranura, por su número en el menú. |
| `carried` | `item` | no | La pila del cursor. Opcional. |
| `left` | `item` | sí | Lo que queda en el cursor; se omite si no queda nada. Opcional. |

## creative_slot

Un jugador en modo creativo pone una pila en su inventario, o suelta una, desde el menú creativo.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 177 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `slot` | `i32` | no | La ranura del menú de su inventario, o -1 para soltarla. |
| `item` | `item` | sí | La pila; se omite para vaciar la ranura. Opcional. |

## inventory_close

Un jugador cerró su propio inventario, antes de que vuelva lo que hay en su cuadrícula de fabricación.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 178 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |

## swap_hands

Un jugador intercambia lo que sostiene con lo de su otra mano.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 179 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `main` | `item` | sí | Lo que quedará en la mano principal; se omite si no hay nada. Opcional. |
| `off` | `item` | sí | Lo que quedará en la otra mano; se omite si no hay nada. Opcional. |

## item_break

Un objeto que un jugador usa o lleva puesto está gastado y a punto de romperse.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 180 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `item` | `item` | no | La pila. |
| `slot` | `i32` | no | Su ranura en el inventario del jugador, o -1 para el cursor. |

## menu_result

Ha cambiado lo que hay en una cuadrícula de fabricación, un yunque, una mesa de herrería, una piedra de afilar, una mesa de cartografía, un telar o un cortapiedras, o el nombre de un yunque, y su resultado se calcula de nuevo. Cuando un clic fabrica varios, llega antes de cada uno. `menu_info` y las casillas del menú lo muestran como está ahora.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 181 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `info` | `nbt` | no | Lo que `menu_info` dice del menú. |
| `slot` | `i32` | no | La casilla del resultado en el menú. |
| `result` | `item` | sí | Lo que hace, omitido si no hace nada. Opcional. |
| `recipe` | `str` | no | El ID de la receta, para una cuadrícula de fabricación o una mesa de herrería que hace algo. Opcional. |

## item_move

Una tolva, una vagoneta con tolva, un soltador o un fabricador está a punto de mover un objeto de un contenedor a otro. Si se cancela, se queda donde está, y una tolva espera antes de volver a intentarlo.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 182 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `from` | `nbt` | no | El contenedor que deja: `pos` para un bloque, la primera mitad si es un cofre grande, o una `entity`. |
| `to` | `nbt` | no | El contenedor al que va, de la misma forma. |
| `item` | `item` | sí | Lo que se mueve. Otra cosa puesta aquí entra en su lugar, y el contenedor que habría dejado conserva lo suyo. En un servidor con un plugin hecho para Paper, una tolva gasta igualmente lo suyo, como allí. |
| `pushes` | `bool` | no | Si lo mueve el contenedor que deja, y no el que lo recibe. |

## hopper_pickup

Una tolva, o una vagoneta con una, está a punto de recoger un objeto que está sobre ella o encima de ella. Si se cancela, el objeto se queda, y la tolva vuelve a preguntar la próxima vez que lo intenta.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 183 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | La tolva, o el bloque en el que está la vagoneta. |
| `minecart` | [`handle:entity`](README.md#handles) | no | La vagoneta con tolva, cuando no es un bloque. Opcional. |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad de objeto. |
| `item` | `item` | no | Su pila. |

## furnace_burn

Un horno, un alto horno o un ahumador está a punto de quemar combustible. Si se cancela, el combustible se queda, y el horno vuelve a preguntar en su siguiente tick.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 184 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El horno. |
| `item` | `item` | no | El combustible, antes de tomar uno. |
| `burn_time` | `i32` | sí | Cuántos ticks arde. |
| `consume` | `bool` | sí | Si toma uno del combustible. |

## furnace_start

Un horno, un alto horno o un ahumador empieza a cocinar un objeto.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 185 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El horno. |
| `item` | `item` | no | Lo que cocina. |
| `recipe` | `str` | no | El ID de la receta. |
| `ticks` | `i32` | sí | Cuántos ticks tarda. |

## furnace_smelt

Un horno, un alto horno o un ahumador ha terminado de cocinar un objeto. Si se cancela, el objeto se queda, y el horno empieza de nuevo con él.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 186 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El horno. |
| `item` | `item` | no | Lo que cocinó, antes de tomar uno. |
| `result` | `item` | sí | Lo que sale de ello. Si no cabe con lo que ya hay en el horno, no sale nada. |
| `recipe` | `str` | no | El ID de la receta. |

## furnace_extract

Un jugador tomó lo que hizo un horno y recibe la experiencia por ello. Llega una vez por cada receta que se usó.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 187 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El horno. |
| `recipe` | `str` | no | El ID de la receta. |
| `item` | `item` | no | Lo que se tomó, todo. |
| `amount` | `i32` | no | Cuántos se tomaron. |
| `xp` | `i32` | sí | La experiencia. |

## brew_fuel

Un soporte para pociones está a punto de tomar combustible. Si se cancela, el combustible se queda, y el soporte vuelve a preguntar en su siguiente tick.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 188 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El soporte para pociones. |
| `item` | `item` | no | El combustible, antes de tomar uno. |
| `power` | `i32` | sí | Para cuántas pociones alcanza. |
| `consume` | `bool` | sí | Si toma uno del combustible. |

## enchant_offers

Una mesa de encantamientos está a punto de mostrar a un jugador lo que puede hacerle a un objeto. Si se cancela, no muestra ofertas.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 189 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `info` | `nbt` | no | Lo que `menu_info` dice del menú. |
| `item` | `item` | no | El objeto en la mesa. |
| `offers` | `nbt` | sí | `offers`, una lista de tres compuestos con `enchantment`, su ID, `level` y `cost`, el nivel de experiencia que pide. Un compuesto vacío no es ninguna oferta. |
| `shelves` | `i32` | no | Cuántas estanterías tiene la mesa. |
| `allowed` | `bool` | sí | Si la mesa ofrece algo para el objeto. Solo llega en un servidor con un plugin hecho para Paper, y solo para un objeto que la mesa no acepta, como uno ya encantado. Entonces es falso: `offers` son las ofertas que haría, y no muestra ninguna hasta que un manejador lo ponga en verdadero. Opcional. |

## enchant_item

Un jugador está encantando un objeto en una mesa de encantamientos. Si se cancela, el objeto, sus niveles y el lapislázuli se quedan como estaban.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 190 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `info` | `nbt` | no | Lo que `menu_info` dice del menú. |
| `item` | `item` | no | El objeto. |
| `cost` | `i32` | sí | El nivel de experiencia que pide. Se gastan menos. |
| `button` | `i32` | no | La oferta que eligió, de 0 a 2. |
| `enchantments` | `nbt` | sí | El nivel de cada encantamiento que recibe, por su ID. |
| `hint` | `str` | no | El encantamiento que mostraba la oferta. Opcional. |
| `hint_level` | `i32` | no | El nivel que mostraba. Opcional. |

## trade_select

Un jugador está eligiendo una oferta en el menú de un comerciante, lo que mueve el pago desde su inventario. Si se cancela, se queda allí.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 191 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `info` | `nbt` | no | Lo que `menu_info` dice del menú. |
| `index` | `i32` | no | El lugar de la oferta, desde 0. Puede ser una que no existe. |

## entity_add

Una entidad entró en su mundo: apareció, se cargó con su chunk o vino de otro mundo. Se dispara al acabar el tick, para las que siguen ahí.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 192 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. |
| `world` | [`handle:world`](README.md#handles) | no | Su mundo. |

## merchant_offer

Un aldeano o un vendedor ambulante está a punto de tener una cosa más con la que comerciar. Cancelar la deja fuera.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 193 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | El aldeano o el vendedor. |
| `offer` | `nbt` | sí | La oferta, tal como la guarda el juego: `buy`, `buyB`, `sell` y lo demás. |

## xp_bottle

Un frasco con experiencia se rompió y está a punto de dar su experiencia.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 194 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | El frasco. |
| `hit` | [`handle:entity`](README.md#handles) | no | La entidad a la que alcanzó. Opcional. |
| `pos` | `block_pos` | no | El bloque al que alcanzó. Opcional. |
| `face` | [`enum:Face`](types.md#face) | no | La cara de ese bloque. Opcional. |
| `xp` | `i32` | sí | La experiencia, 0 si no da nada. |
| `shows` | `bool` | sí | Si se ve y se oye su salpicadura. |
| `gone` | `nbt` | no | Lo que nombra el evento y ya no está, como una bola de nieve que dio en algo o una TNT que estalló. Una lista de compounds: los handles `entity` y `world`, y `body`, sus datos guardados con `id` y `UUID`. Opcional. |

## item_merge

Un objeto que está en el suelo está a punto de unirse a otro igual. Cancelar los mantiene separados, y se vuelve a preguntar mientras estén cerca uno del otro.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 195 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | El objeto que se une al otro. |
| `target` | [`handle:entity`](README.md#handles) | no | El otro objeto. |

## cloud_apply

Una nube de efectos, como la de una poción persistente, está a punto de dárselos a quienes están en ella.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 196 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La nube. |
| `targets` | [`list:handle:entity`](README.md#handles) | sí | Quienes reciben sus efectos. Un manejador puede quitar algunos y añadir otros del mismo mundo. Vacía si ninguno de los que están dentro los recibe. |

## entity_moved

Una entidad que no es un jugador está a punto de estar en otro sitio de golpe: con `/teleport`, o porque un enderman, un shulker o una mascota lo hace por su cuenta. No se dispara con portales ni con lo que teletransportan los plugins.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 197 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo en el que está. |
| `from` | `vec3` | no | Dónde está. |
| `to_world` | [`handle:world`](README.md#handles) | sí | El mundo al que va. |
| `to` | `vec3` | sí | En qué lugar de él. |

## portal_touch

Un jugador u otra entidad está en un portal. Se dispara al acabar cada tick mientras siga ahí, con uno de sus bloques. Cancelar evita que ese tiempo cuente para atravesarlo.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 198 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | El jugador o la entidad. |
| `world` | [`handle:world`](README.md#handles) | no | Su mundo. |
| `pos` | `block_pos` | no | El bloque del portal. |
| `kind` | `str` | no | `nether`, `end` o `gateway`. |

## arrow_pickup

Un jugador está a punto de recoger una flecha o un tridente. Cancelar lo deja donde está.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 199 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `entity` | [`handle:entity`](README.md#handles) | no | La flecha o el tridente. |
| `item` | `item` | sí | Lo que recibe. |

## player_exhaustion

Algo que hizo un jugador, o que le ocurrió, está a punto de darle más hambre.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 200 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `why` | `str` | no | `mined`, `hunger`, `hurt`, `attack`, `jump`, `sprint_jump`, `swim`, `under_water`, `on_water`, `sprint`, `sneak`, `walk`, `healing`, `enchantment` o `unknown`. |
| `amount` | `f32` | sí | Cuánto. Al llegar a 4 pierde un punto de saturación o de comida. |

## orb_pickup

Un jugador está a punto de tomar un orbe de experiencia. Cancelar lo deja donde está.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 201 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `entity` | [`handle:entity`](README.md#handles) | no | El orbe. |

## block_ignite

El fuego está a punto de encenderse donde no lo había, o un jugador está a punto de encender una vela o una hoguera. Lo que ponen un plugin o un comando no lo dispara.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 202 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque que cambia. |
| `state` | `u32` | sí | El ID de estado de bloque en ejecución que pasa a tener. |
| `was` | `u32` | no | El ID de estado de bloque en ejecución que tiene ahora. |
| `cause` | `i32` | no | Qué lo hace, con los números de causa de `world_guards_set`. |
| `source` | `str` | no | El tipo de la entidad que lo causa, como `minecraft:player`, o vacío si no la hay. |
| `actor` | `nbt` | no | Quien lo causa, como compuesto con el `uuid` en cuatro enteros. Opcional. |
| `from` | `block_pos` | no | El bloque del que viene, si lo hay. Opcional. |
| `item` | `str` | no | Con qué lo enciende un jugador, como `minecraft:flint_and_steel`. Opcional. |

## block_burn

El fuego está a punto de consumir un bloque.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 203 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque que cambia. |
| `was` | `u32` | no | El ID de estado de bloque en ejecución que tiene ahora. |
| `cause` | `i32` | no | Qué lo hace, con los números de causa de `world_guards_set`. |
| `source` | `str` | no | El tipo de la entidad que lo causa, como `minecraft:player`, o vacío si no la hay. |
| `actor` | `nbt` | no | Quien lo causa, como compuesto con el `uuid` en cuatro enteros. Opcional. |
| `from` | `block_pos` | no | El bloque del que viene, si lo hay. Opcional. |

## block_spread

Un bloque está a punto de extenderse a otro lugar, como hacen el fuego, la hierba y las setas.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 204 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque que cambia. |
| `state` | `u32` | sí | El ID de estado de bloque en ejecución que pasa a tener. |
| `was` | `u32` | no | El ID de estado de bloque en ejecución que tiene ahora. |
| `cause` | `i32` | no | Qué lo hace, con los números de causa de `world_guards_set`. |
| `source` | `str` | no | El tipo de la entidad que lo causa, como `minecraft:player`, o vacío si no la hay. |
| `actor` | `nbt` | no | Quien lo causa, como compuesto con el `uuid` en cuatro enteros. Opcional. |
| `from` | `block_pos` | no | El bloque del que viene, si lo hay. Opcional. |

## block_formed

Un bloque está a punto de formarse: nieve y hielo con el frío, piedra donde se juntan lava y agua, hormigón, cobre más viejo, y lo que dejan un gólem de nieve o el paso helado.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 205 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque que cambia. |
| `state` | `u32` | sí | El ID de estado de bloque en ejecución que pasa a tener. |
| `was` | `u32` | no | El ID de estado de bloque en ejecución que tiene ahora. |
| `cause` | `i32` | no | Qué lo hace, con los números de causa de `world_guards_set`. |
| `source` | `str` | no | El tipo de la entidad que lo causa, como `minecraft:player`, o vacío si no la hay. |
| `actor` | `nbt` | no | Quien lo causa, como compuesto con el `uuid` en cuatro enteros. Opcional. |
| `from` | `block_pos` | no | El bloque del que viene, si lo hay. Opcional. |

## block_fade

Un bloque está a punto de derretirse, morir, secarse o apagarse: hielo y nieve, hierba, coral, tierra de cultivo, hojas y fuego.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 206 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque que cambia. |
| `state` | `u32` | sí | El ID de estado de bloque en ejecución que pasa a tener. |
| `was` | `u32` | no | El ID de estado de bloque en ejecución que tiene ahora. |
| `cause` | `i32` | no | Qué lo hace, con los números de causa de `world_guards_set`. |
| `source` | `str` | no | El tipo de la entidad que lo causa, como `minecraft:player`, o vacío si no la hay. |
| `actor` | `nbt` | no | Quien lo causa, como compuesto con el `uuid` en cuatro enteros. Opcional. |
| `from` | `block_pos` | no | El bloque del que viene, si lo hay. Opcional. |

## block_grow

Una planta está a punto de crecer una etapa o un bloque. Los árboles y lo demás que crece en muchos bloques a la vez no lo disparan.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 207 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque que cambia. |
| `state` | `u32` | sí | El ID de estado de bloque en ejecución que pasa a tener. |
| `was` | `u32` | no | El ID de estado de bloque en ejecución que tiene ahora. |
| `cause` | `i32` | no | Qué lo hace, con los números de causa de `world_guards_set`. |
| `source` | `str` | no | El tipo de la entidad que lo causa, como `minecraft:player`, o vacío si no la hay. |
| `actor` | `nbt` | no | Quien lo causa, como compuesto con el `uuid` en cuatro enteros. Opcional. |
| `from` | `block_pos` | no | El bloque del que viene, si lo hay. Opcional. |

## fluid_flow

El agua o la lava está a punto de fluir de un bloque al siguiente.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 208 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque que cambia. |
| `was` | `u32` | no | El ID de estado de bloque en ejecución que tiene ahora. |
| `cause` | `i32` | no | Qué lo hace, con los números de causa de `world_guards_set`. |
| `source` | `str` | no | El tipo de la entidad que lo causa, como `minecraft:player`, o vacío si no la hay. |
| `actor` | `nbt` | no | Quien lo causa, como compuesto con el `uuid` en cuatro enteros. Opcional. |
| `from` | `block_pos` | no | El bloque del que viene, si lo hay. Opcional. |

## structure_grow

Algo está a punto de crecer en muchos bloques a la vez: un árbol, una seta o un hongo gigante, o lo que hace la harina de hueso. Ninguno está ahí todavía.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 209 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque que crece. |
| `feature` | `str` | no | La feature que es, como `minecraft:fancy_oak`, o vacío si no es ninguna. |
| `meal` | `bool` | no | Si lo hace la harina de hueso. |
| `states` | `nbt` | sí | `blocks`, cuatro enteros por cada bloque que cambia: su x, y y z y el ID de estado de bloque en ejecución que pasa a tener. Lo que un manejador quita se queda como está. |
| `source` | `str` | no | El tipo de la entidad que lo causa, como `minecraft:player`, o vacío si no la hay. |
| `actor` | `nbt` | no | Quien lo causa, como compuesto con el `uuid` en cuatro enteros. Opcional. |

## block_dispense

Un dispensador o un soltador está a punto de hacer algo con un objeto. Cancelarlo deja el objeto dentro. Lo que un soltador mueve a un contenedor dispara `item_move` en su lugar.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 210 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El dispensador o soltador. |
| `item` | `item` | sí | Uno del objeto que sacó. Otro que hace lo mismo se dispensa en su lugar, a cambio de uno del que sacó. Uno que hace otra cosa se dispensa por sí mismo: el evento se dispara de nuevo para él y no se gasta nada. |
| `slot` | `i32` | no | La ranura en la que está, de 0 a 8. |
| `count` | `i32` | no | Cuántos hay en la ranura. |
| `behavior` | `str` | no | Lo que se hace con él, como `minecraft:shoot_projectile` o `minecraft:drop_item`. |
| `to` | `block_pos` | no | El bloque que tiene delante. |
| `dropper` | `bool` | no | Si es un soltador. |
| `velocity` | `vec3` | sí | A qué velocidad sale el objeto, solo cuando se suelta. Opcional. |
| `wearer` | `nbt` | no | Quien se lo pondría, solo si hay alguien, como compuesto con el `uuid` en cuatro enteros. Opcional. |

## sign_change

Un jugador está a punto de escribir en un cartel. Cancelarlo deja el texto que tenía.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 211 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El cartel. |
| `front` | `bool` | no | Si es la cara delantera del cartel. |
| `lines` | `nbt` | sí | `lines`, sus cuatro líneas desde arriba, cada una un componente de texto en NBT. |

## portal_create

Un portal está a punto de formarse: encendido en su marco, construido donde lleva otro, o la plataforma del End. Quien habría cruzado uno que no se construye se queda donde está.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 212 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | La esquina más baja del interior de un portal del Nether, o el centro de la plataforma. |
| `reason` | `str` | no | `fire`, `nether_pair` o `end_platform`. |
| `states` | `nbt` | sí | `blocks`, cuatro enteros por cada bloque que cambia: su x, y y z y el ID de estado de bloque en ejecución que pasa a tener. Lo que un manejador quita se queda como está. |
| `source` | `str` | no | El tipo de la entidad que lo causa, como `minecraft:player`, o vacío si no la hay. |
| `actor` | `nbt` | no | Quien lo causa, como compuesto con el `uuid` en cuatro enteros. Opcional. |

## sponge_absorb

Una esponja está a punto de absorber el agua que la rodea. Cancelarlo deja el agua, y la esponja seca.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 213 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | La esponja. |
| `states` | `nbt` | sí | `blocks`, cuatro enteros por cada bloque que cambia: su x, y y z y el ID de estado de bloque en ejecución que pasa a tener. Lo que un manejador quita se queda como está. |
| `source` | `str` | no | El tipo de la entidad que lo causa, como `minecraft:player`, o vacío si no la hay. |
| `actor` | `nbt` | no | Quien lo causa, como compuesto con el `uuid` en cuatro enteros. Opcional. |

## cauldron_change

Un caldero está a punto de llenarse o vaciarse. Cancelarlo lo deja como está, y también el objeto usado en él.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 214 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El caldero. |
| `was` | `u32` | no | El ID de estado de bloque en ejecución que tiene ahora. |
| `state` | `u32` | sí | El ID de estado de bloque en ejecución que pasa a tener. |
| `reason` | `str` | no | `bucket_fill`, `bucket_empty`, `bottle_fill`, `bottle_empty`, `banner_wash`, `armor_wash`, `shulker_wash`, `extinguish` por quien ardía en él, o `natural_fill`. Lo que se llena o se vacía es el cubo o la botella, no el caldero. |
| `source` | `str` | no | El tipo de la entidad que lo causa, como `minecraft:player`, o vacío si no la hay. |
| `actor` | `nbt` | no | Quien lo causa, como compuesto con el `uuid` en cuatro enteros. Opcional. |

## tnt_prime

Un bloque de TNT está a punto de encenderse. Cancelarlo deja el bloque, también si un fuego o una explosión se lo hubiera llevado. El fuego vuelve a intentarlo y dispara el evento cada vez. Si un jugador rompe el bloque, desaparece igualmente, y solo la TNT queda sin encender.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 215 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El TNT. |
| `reason` | `str` | no | `fire`, `redstone`, `player`, `explosion`, `projectile`, `block_break` o `dispenser`. |
| `source` | `str` | no | El tipo de la entidad que lo causa, como `minecraft:player`, o vacío si no la hay. |
| `actor` | `nbt` | no | Quien lo causa, como compuesto con el `uuid` en cuatro enteros. Opcional. |
| `from` | `block_pos` | no | El dispensador o el fuego que lo encendió, si fue uno. Opcional. |
| `direct` | [`handle:entity`](README.md#handles) | no | La entidad que lo encendió directamente, como una flecha u otra TNT que estalló. Opcional. |
| `gone` | `nbt` | no | Lo que nombra el evento y ya no está, como una bola de nieve que dio en algo o una TNT que estalló. Una lista de compounds: los handles `entity` y `world`, y `body`, sus datos guardados con `id` y `UUID`. Opcional. |

## chunk_view

A un jugador se le enviaron chunks, o dejó atrás algunos que su cliente olvida. Llega al final del tick, así que lo que un plugin envíe entonces por su cuenta llega después de ellos.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 216 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo de los chunks. |
| `sent` | `bool` | no | Si se enviaron, y no se dejaron atrás. |
| `chunks` | `nbt` | no | `chunks`, con dos enteros por cada uno: su X y su Z, en chunks. |

## game_event

Pasó algo que los sensores de sculk, los wardens y los allays pueden oír, como un paso o un bloque que se coloca. Cancelarlo evita que cualquiera de ellos lo oiga, y lo que pasó queda como está. Llega muy a menudo: conviene hacer poco en él.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 217 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque en el que ocurre. |
| `at` | `vec3` | no | El lugar exacto. |
| `event` | `str` | no | El evento de juego, como `minecraft:step`. |
| `radius` | `i32` | sí | Hasta dónde se oye, en bloques. Como máximo 128. |
| `actor` | `nbt` | no | Quien lo causa, como compuesto con el `uuid` en cuatro enteros. Opcional. |

## rule_change

Un comando, un jugador o un plugin está a punto de cambiar una regla de juego. Cancelarlo la deja como está. Lo que cambian los plugins se dispara al terminar el tick.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 218 | 1.193 | global | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo de quien la cambia. La regla cambia en todos los mundos, pero `pvp` y `spawn_mobs` solo en ese si lo creó un plugin. |
| `rule` | `str` | no | La regla, como `keep_inventory`. |
| `was` | `i32` | no | Lo que vale ahora. Una regla de sí o no es 1 o 0. |
| `value` | `i32` | sí | Lo que va a valer. Un valor que la regla no admite pasa a ser el más cercano que admite. |
| `reason` | `str` | no | `command`, `screen` si es desde la pantalla de reglas de un cliente, o `plugin`. |
| `actor` | `nbt` | no | El jugador o la entidad que la cambia, como compuesto con el `uuid` en cuatro enteros. Opcional. |

## time_skip

El reloj de un mundo está a punto de saltar, por un comando, por un plugin o porque todos durmieron. Cancelarlo deja el reloj como está. Lo que cambian los plugins se dispara al terminar el tick.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 219 | 1.193 | global | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo cuyos jugadores durmieron o que cambia un plugin, o el de quien ejecutó el comando. |
| `clock` | `str` | no | El reloj, como `minecraft:overworld`. |
| `reason` | `str` | no | `command`, `sleep` o `plugin`. |
| `time` | `i64` | no | Los ticks que tiene ahora el reloj. |
| `amount` | `i64` | sí | Cuántos ticks salta, hacia atrás si es menor que 0. |

## chunk_entities

Las entidades de un chunk entraron en el mundo, o están a punto de guardarse y salir de él con su chunk. Pueden llegar unos ticks después de `chunk_load`, y también se dispara para un chunk sin ninguna.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 220 | 1.193 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `x` | `i32` | no | La X del chunk, en chunks. |
| `z` | `i32` | no | La Z del chunk, en chunks. |
| `loaded` | `bool` | no | Si entraron, y no salen. |
| `entities` | [`list:handle:entity`](README.md#handles) | no | Las entidades que hay en él. |

## fluid_change

Agua o lava que ya no recibe más está a punto de bajar o secarse. Cancelarlo la mantiene a la altura que tiene.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 221 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El fluido. |
| `was` | `u32` | no | Su ID de estado de bloque en ejecución. |
| `state` | `u32` | sí | El ID de estado de bloque en ejecución que pasa a tener. |
| `cause` | `i32` | no | Qué lo hace, con los números de causa de `world_guards_set`. |
| `source` | `str` | no | El tipo de la entidad que lo causa, como `minecraft:player`, o vacío si no la hay. |
| `actor` | `nbt` | no | Quien lo causa, como compuesto con el `uuid` en cuatro enteros. Opcional. |

## world_load

Se abrió un mundo mientras el servidor funciona. Se dispara cuando termina la llamada que lo abrió, también para el plugin que lo hizo. Si para entonces el mundo ya se ha cerrado, no se dispara ni este evento ni `world_unload`.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 222 | 1.193 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `name` | `str` | no | Su ID. |
| `plugin` | `str` | no | El ID del plugin que lo abrió. |

## world_unload

Se cerró un mundo mientras el servidor funciona, y ya no existe. Se dispara cuando termina la llamada que lo cerró, también para el plugin que lo hizo.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 223 | 1.193 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El identificador que tenía. |
| `name` | `str` | no | Su ID. |
| `plugin` | `str` | no | El ID del plugin que lo cerró. |

## terrain_wanted

Hay chunks de mundos que un plugin abrió con `made` esperándolo. El plugin los toma con `terrain_next` y responde a cada uno con `terrain_make`. Se dispara entre ticks, y en medio de uno cuando el servidor no puede seguir sin el chunk. A un plugin que deja chunks esperando se le vuelven a pedir un segundo después.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 224 | 1.193 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `plugin` | `str` | no | El ID del plugin al que esperan. |

## map_ready

Se hizo un mapa, o se leyó por primera vez desde que arrancó el servidor. Se lanza al final del tick.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 225 | 1.193 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `map` | `i32` | no | El número del mapa. |

## map_wanted

Un jugador tiene un mapa que dibuja un plugin, en su inventario o en un marco cercano. Se lanza al final de cada tick para cada uno de ellos, y de cada décimo para uno en un marco.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 226 | 1.193 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `map` | `i32` | no | El número del mapa. |
| `whole` | `bool` | no | Si nunca lo ha recibido. |
| `due` | `bool` | no | Si le toca recibir lo que hay en él, una de cada cinco veces. |

## loot_generate

El botín de un cofre, otro contenedor o un vehículo con cofre se ha sacado de su tabla de botín, porque alguien lo abre o algo mira dentro, y está a punto de ponerse en él. Cancelarlo lo deja vacío.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 227 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El contenedor, o el bloque en el que está un vehículo. |
| `at` | `vec3` | no | El lugar para el que se hace el botín: el centro del contenedor, o donde está el vehículo. |
| `table` | `str` | no | La tabla de botín, como `minecraft:chests/simple_dungeon`. |
| `items` | `list:item` | sí | Lo que salió, antes de dividirlo y repartirlo por las ranuras. |
| `luck` | `f32` | no | La suerte con la que se sacó. |
| `entity` | [`handle:entity`](README.md#handles) | no | El vehículo, donde es uno. Opcional. |
| `source` | `str` | no | El tipo de la entidad que lo causa, como `minecraft:player`, o vacío si no la hay. |
| `actor` | `nbt` | no | Quien lo causa, como compuesto con el `uuid` en cuatro enteros. Opcional. |

## crafter_craft

Un fabricador está a punto de fabricar. Cancelarlo deja lo que tiene dentro.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 228 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El fabricador. |
| `recipe` | `str` | no | La receta. |
| `result` | `item` | sí | Lo que hace. |

## block_cook

La comida empieza a cocinarse en una hoguera o ya está hecha en ella, o un soporte para pociones empieza a preparar. Si se cancela, la comida que está hecha se queda en la hoguera, donde se vuelve a preguntar por ella en el tick siguiente, y no pasa nada con lo que empieza. Los hornos tienen `furnace_start` y `furnace_smelt`.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 229 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | La hoguera o el soporte para pociones. |
| `what` | `str` | no | `campfire_start`, `campfire` para la comida que está hecha, o `brewing_start`. |
| `item` | `item` | no | La comida, o el ingrediente de lo que se prepara. |
| `result` | `item` | sí | En qué se convierte la comida que está hecha. Opcional. |
| `recipe` | `str` | no | La receta, o vacío para un soporte para pociones. |
| `slot` | `i32` | no | La ranura de la hoguera o del soporte para pociones en la que está. |
| `ticks` | `i32` | sí | Cuántos ticks tarda desde ahora, para lo que empieza. |
| `total` | `i32` | sí | Cuántos ticks cuenta como el total la flecha de un soporte para pociones. |
| `source` | `str` | no | El tipo de la entidad que puso comida en una hoguera, como `minecraft:player`, o vacío si no la hay. |
| `actor` | `nbt` | no | Quien la puso ahí, como compuesto con el `uuid` en cuatro enteros. Opcional. |

## block_destroy

Un bloque está a punto de romperse sin que nadie lo pique, como una antorcha que se queda sin pared, una planta a la que llega el agua, o uno que destruye un comando. Cancelarlo lo deja como está.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 230 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque. |
| `was` | `u32` | no | El ID de estado de bloque en ejecución que tiene ahora. |
| `state` | `u32` | no | El ID de estado de bloque en ejecución que deja: aire, o el agua en la que estaba. |
| `effect` | `u32` | sí | El ID de estado de bloque en ejecución del bloque cuyas partículas y sonido se reproducen. El aire no tiene. |
| `drops` | `bool` | sí | Si suelta sus objetos. |
| `source` | `str` | no | El tipo de la entidad que lo causa, como `minecraft:player`, o vacío si no la hay. |
| `actor` | `nbt` | no | Quien lo causa, como compuesto con el `uuid` en cuatro enteros. Opcional. |

## block_ring

Un bloque musical está a punto de sonar o una campana de tocar, o una campana que ha tocado muestra a los saqueadores cercanos. Cancelarlo deja a los dos primeros en silencio.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 231 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque. |
| `what` | `str` | no | `note`, `bell`, o `resonate` para los saqueadores. |
| `instrument` | `str` | sí | El instrumento de un bloque musical, como lo llama su estado de bloque, por ejemplo `harp`. Opcional. |
| `note` | `i32` | sí | Su nota, de 0 a 24. Opcional. |
| `side` | [`enum:Face`](types.md#face) | no | El lado por el que se golpea una campana. Opcional. |
| `entities` | [`list:handle:entity`](README.md#handles) | sí | Los saqueadores que van a brillar. Solo se quedan los que ya estaban en la lista. Opcional. |
| `source` | `str` | no | El tipo de la entidad que toca una campana, como `minecraft:player`, o vacío si no la hay. |
| `actor` | `nbt` | no | Quien la toca, como compuesto con el `uuid` en cuatro enteros. Opcional. |

## lectern_take

Un jugador está sacando el libro de un atril. Si se cancela, se queda ahí.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 232 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | El atril. |
| `item` | `item` | no | El libro. |

## book_edit

Un jugador ha escrito en un libro o lo ha firmado, y el servidor está a punto de guardarlo. Si se cancela, el libro queda como estaba.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 233 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `slot` | `i32` | no | La ranura de la barra rápida donde está el libro, desde 0, o 40 para la mano secundaria. |
| `before` | `item` | no | El libro tal como está. |
| `after` | `item` | sí | El libro tal como quedará. |
| `signing` | `bool` | no | Si lo firmó, lo que lo convierte en un libro escrito. |

## player_game_mode

El modo de juego de un jugador está a punto de cambiar. Si se cancela, se queda en el que está.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 234 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `from` | [`enum:GameMode`](types.md#gamemode) | no | El modo de juego en el que está. |
| `to` | [`enum:GameMode`](types.md#gamemode) | no | El modo de juego en el que va a estar. |
| `cause` | `str` | no | Por qué: `command`, `switcher` para el menú del propio cliente, `default` para un modo de juego en el que el servidor pone a todos, `hardcore` para una muerte en modo extremo, o `plugin`. |
| `message` | `text` | sí | Lo que se le dice a quien dio el comando si se cancela. Sin él no se le dice nada. Opcional. |

## player_jump

Un jugador ha saltado, antes del `player_move` del mismo movimiento. Si se cancela, vuelve a donde estaba, mirando hacia donde miraba.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 235 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `from` | `vec3` | no | La posición anterior del jugador. |
| `to` | `vec3` | no | La posición a la que va el jugador. |
| `from_yaw` | `f32` | no | El ángulo horizontal antes del cambio. |
| `from_pitch` | `f32` | no | El ángulo vertical antes del cambio. |
| `to_yaw` | `f32` | no | El ángulo horizontal después del cambio. |
| `to_pitch` | `f32` | no | El ángulo vertical después del cambio. |

## elytra_boost

Un jugador que planea está a punto de usar un cohete para ir más rápido. Si se cancela, sigue como estaba, con el cohete en la mano.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 236 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `item` | `item` | no | La pila de la que sale el cohete. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que la sostiene. |
| `uuid` | `str` | no | El UUID que tendrá el cohete como entidad. Todavía no está en el mundo. |
| `entity_id` | `i32` | no | El número con el que la conocerán los clientes. |
| `nbt` | `nbt` | no | Lo que guardará el cohete. |
| `spends` | `bool` | sí | Si el cohete se quita de la pila. |

## egg_throw

Un huevo que lanzó un jugador ha dado en algo, salga algo de él o no.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 237 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | Quien lo lanzó. |
| `uuid` | `str` | no | El UUID del huevo como entidad. |
| `entity_id` | `i32` | no | El número con el que lo conocían los clientes. |
| `nbt` | `nbt` | no | Lo que guarda el huevo. |
| `hatches` | `bool` | sí | Si sale algo de él. |
| `count` | `i32` | sí | Cuántos salen, 127 como mucho. |

## sign_open

Un jugador está a punto de editar un cartel, y su cliente de abrir el editor. Si se cancela, no se abre.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 238 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | El cartel. |
| `front` | `bool` | no | Si se escribe en la parte delantera. |
| `cause` | `str` | no | Por qué: `place` para un cartel que acaba de colocar, `use` para uno en el que hizo clic, o `plugin` para uno que abrió un plugin. |

## deep_sleep

Un jugador ha dormido lo suficiente para ayudar a que pase la noche. Si se cancela, no cuenta hasta que se levante y vuelva a acostarse.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 239 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |

## flower_pot

Un jugador está a punto de poner una planta en una maceta o de sacarla. Si se cancela, la maceta y lo que lleva en la mano quedan como están.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 240 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | La maceta. |
| `item` | `item` | no | La planta. |
| `places` | `bool` | no | Si se pone, y no se saca. |

## move_failed

El servidor está a punto de rechazar un movimiento de un jugador y devolverlo a donde estaba.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 241 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `from` | `vec3` | no | La posición anterior del jugador. |
| `to` | `vec3` | no | La posición a la que va el jugador. |
| `from_yaw` | `f32` | no | El ángulo horizontal antes del cambio. |
| `from_pitch` | `f32` | no | El ángulo vertical antes del cambio. |
| `to_yaw` | `f32` | no | El ángulo horizontal después del cambio. |
| `to_pitch` | `f32` | no | El ángulo vertical después del cambio. |
| `reason` | `str` | no | Por qué: `too_quickly`, `wrongly` si el servidor acaba en otro sitio que el cliente, o `into_block`. |
| `allowed` | `bool` | sí | Ponlo en true para aceptar el movimiento de todos modos. |
| `logged` | `bool` | sí | Si el servidor registra su aviso. No tiene ninguno para `into_block`. |

## player_velocity

El servidor está a punto de decirle al cliente de un jugador cómo se mueve, como tras un golpe, una explosión o un empujón de un plugin. Si se cancela, su cliente no se entera y sigue como estaba. El servidor conserva el movimiento y vuelve a preguntar en cada tick con lo que queda de él, hasta que no se cancele.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 242 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `velocity` | `vec3` | sí | Su movimiento, en bloques por tick. |
| `before` | `vec3` | no | Lo que era antes del golpe del que se trata. Se omite para todo lo demás. Opcional. |

## player_riptide

Un jugador suelta un tridente con Propulsión acuática y está a punto de salir impulsado. Su cliente ya ha empezado por su cuenta, así que cancelarlo solo lo evita en el servidor.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 243 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `item` | `item` | no | El tridente. |
| `velocity` | `vec3` | no | Lo que se suma a su movimiento, en bloques por tick. |

## advancement_done

Un jugador ha completado un progreso. A continuación recibe sus recompensas y después se avisa a todos. Los progresos que solo dan recetas también llegan aquí.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 244 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `advancement` | `str` | no | El ID del progreso. |
| `message` | `text` | sí | Lo que se dice a todos. Se omite si el progreso no se anuncia. También está cuando la regla del juego `show_advancement_messages` está desactivada, y entonces no se avisa a nadie. Opcional. |

## advancement_criterion

Un jugador ha obtenido uno de los criterios de un progreso, o lo ha perdido. Si se cancela, se deshace antes de que se complete el progreso que ese criterio completaría.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 245 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `advancement` | `str` | no | El ID del progreso. |
| `criterion` | `str` | no | El nombre del criterio. |
| `granted` | `bool` | no | Si lo ha obtenido. Falso cuando se le quita. |

## block_harvest

Un jugador está a punto de recoger las bayas de un arbusto de bayas dulces o de unas enredaderas de cueva, que siguen ahí. Si se cancela, las bayas se quedan.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 246 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | El arbusto o la enredadera. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que usa. |
| `items` | `list:item` | sí | Lo que se recoge. |

## bucket_entity

Un jugador está a punto de meter un pez, un ajolote, un renacuajo o un cubo de azufre en un cubo. Si se cancela, se queda donde está y el cubo no cambia.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 247 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `entity` | [`handle:entity`](README.md#handles) | no | El mob. |
| `item` | `item` | no | El cubo que lleva en la mano. |
| `result` | `item` | no | El cubo con el mob dentro. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que sostiene el cubo. |

## recipe_discover

Un jugador está a punto de recibir en su libro de recetas una receta que no tenía. Si se cancela, no se añade.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 248 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `recipe` | `str` | no | El ID de la receta. |
| `notify` | `bool` | sí | Si el cliente se lo muestra al jugador. |

## inventory_slot_change

Ha cambiado lo que contiene una casilla del inventario de un jugador, sea cual sea la causa. El servidor se da cuenta al poner al día el cliente del jugador, así que una casilla que cambia dos veces antes de eso llega una sola vez.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 249 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `slot` | `i32` | no | La casilla, tal como las cuentan las llamadas de inventario. |
| `raw_slot` | `i32` | no | La casilla en el menú que tiene abierto, o en el de su propio inventario. |
| `old` | `item` | no | Lo que contenía. Se omite si estaba vacía. Opcional. |
| `item` | `item` | no | Lo que contiene ahora. Se omite si está vacía. Opcional. |
| `triggers` | `bool` | sí | Si los progresos que miran el inventario se enteran. |

## container_closing

El menú que un jugador tiene abierto está a punto de cerrarse, con todo aún en sus ranuras y en el cursor. Lo que un manejador saque de él no vuelve al jugador.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 250 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `info` | `nbt` | no | Lo que `menu_info` dice del menú. |
| `reason` | `str` | no | Por qué se cierra, como en `container_close`. |

## player_op_change

El nivel de operador de un jugador conectado es otro, sea cual sea la causa. El servidor ha olvidado lo que se le respondió sobre sus permisos, y lo que un controlador diga con `player_set_permissions` cuenta para los comandos que se le envían ahora y para si se le avisa del comando que lo cambió. Si ese comando lo ejecutó la llamada de un plugin, el evento llega cuando la llamada termina.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 251 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `old_level` | `i32` | no | El nivel que tenía, 0 si no tenía ninguno. |
| `new_level` | `i32` | no | El nivel que tiene ahora, 0 si no tiene ninguno. |

## player_arriving

Un jugador que está entrando está a punto de recibir su primera lista de comandos. Ya está en línea, pero nadie más sabe todavía de él, y `player_join` llega después. Lo que un controlador diga con `player_set_permissions` cuenta para esa lista, que se envía una sola vez. También se dispara para un jugador que se conservó en un reinicio en caliente.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 252 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |

## entity_act

Una criatura, un jugador u otra entidad está a punto de hacer algo o acaba de empezar. `act` dice qué, y la guía de eventos los enumera todos con lo que significan los demás campos. Cancelar evita que ocurra.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 253 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo en el que está. |
| `act` | `str` | no | Lo que hace, como `fall_in_love` o `cast_spell`. |
| `other` | [`handle:entity`](README.md#handles) | no | La otra entidad que participa, como el jugador que le dio de comer. Opcional. |
| `at` | `vec3` | no | Dónde, si tiene un lugar. Opcional. |
| `word` | `str` | sí | Una palabra propia de lo que hace, como la nueva profesión de un aldeano. Vacía si no hay ninguna. |
| `amount` | `f64` | sí | Un número propio de lo que hace, como durante cuántos ticks. 0 si no hay ninguno. |
| `was` | `f64` | no | Cuál era el número antes, si cambia, como el enfado de un warden. Opcional. |
| `data` | `nbt` | sí | El objeto, el intercambio o el texto del que se trata, tal como se guarda. Opcional. |

## entity_go

Una criatura está a punto de moverse. `act` dice cómo: `find_path`, `jump`, o `wander`, `swim`, `chase` o `turn` de un slime. Cancelar lo impide. Las criaturas hacen esto todo el tiempo, así que escucha solo donde lo necesites.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 254 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La criatura. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo en el que está. |
| `act` | `str` | no | Lo que hace. |
| `other` | [`handle:entity`](README.md#handles) | no | A quién persigue, para un camino o un slime. Opcional. |
| `at` | `vec3` | no | Adónde lleva un camino. Opcional. |
| `amount` | `f64` | sí | La dirección a la que se vuelve un slime, en grados. 0 para los demás. |

## player_statistic

Una de las estadísticas de un jugador subió en el último tick. Los tiempos y las distancias, que suben todo el tiempo, no lo disparan. Cancelar lo deshace.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 255 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `kind` | `str` | no | El tipo de estadística, como `minecraft:mined` o `minecraft:custom`. |
| `value` | `str` | no | Lo que se cuenta, como `minecraft:stone` o `minecraft:jump`. |
| `was` | `i32` | no | Cuántos había. |
| `now` | `i32` | no | Cuántos hay. |

## piglin_barter

Un piglin está a punto de lanzar lo que da en un trueque. Al cancelar no da nada, y el objeto que recibió se pierde.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 256 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | El piglin. |
| `world` | [`handle:world`](README.md#handles) | no | Su mundo. |
| `item` | `item` | no | Lo que recibió. |
| `items` | `list:item` | sí | Lo que da a cambio. |

## merchant_trade

Un jugador está a punto de coger lo que da un intercambio en el menú de un comerciante. Con mayúsculas y clic se dispara una vez por cada intercambio. Cancelar deja el intercambio y lo que paga como están. A diferencia de `player_trade`, también se dispara con un comerciante creado por un plugin, y un manejador puede cambiar el intercambio. Va primero.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 257 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `merchant` | [`handle:entity`](README.md#handles) | no | El aldeano o el vendedor ambulante. Falta para un comerciante creado por un plugin. Opcional. |
| `offer` | `nbt` | sí | El intercambio, tal como lo guarda un aldeano. Cambiarlo cambia lo que se paga, no lo que se da. |
| `gives_xp` | `bool` | sí | Si da experiencia, también al comerciante. |
| `counts` | `bool` | sí | Si el intercambio cuenta como usado. |

## player_spawn_set

El punto de reaparición de un jugador está a punto de fijarse, por una cama, un nexo de reaparición, `/spawnpoint` u otro plugin. Cancelar lo deja donde estaba.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 258 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `why` | `str` | no | Qué lo fija: `bed`, `anchor`, `command` o `plugin`. |
| `world` | [`handle:world`](README.md#handles) | sí | El mundo en el que está. |
| `to` | `vec3` | sí | El bloque. |
| `yaw` | `f32` | sí | El yaw con el que reaparece. |
| `pitch` | `f32` | sí | El pitch con el que reaparece. |
| `forced` | `bool` | sí | Si reaparece allí sin una cama ni un nexo. |
| `tells` | `bool` | sí | Si se le avisa. |
| `message` | `text` | sí | Lo que se le dice. |

## vehicle_meet

Un bote o una vagoneta chocó con una entidad o un bloque en el último tick, o una entidad chocó con él. Se dispara en cada tick en que se tocan. Cancelar evita que los dos se empujen en el tick siguiente, y que una criatura suba a una vagoneta. No deja que un vehículo atraviese un bloque.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 259 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | El bote o la vagoneta. |
| `world` | [`handle:world`](README.md#handles) | no | Su mundo. |
| `other` | [`handle:entity`](README.md#handles) | no | La otra entidad, que puede ser un jugador. Opcional. |
| `pos` | `block_pos` | no | El bloque, si es uno. Opcional. |
| `motion` | `vec3` | no | Cómo se movía al chocar con el bloque. Opcional. |
| `boards` | `bool` | no | Si la otra entidad subiría. |

## mob_move

Una criatura o un soporte para armadura se movió o se giró en el último tick. Cancelar lo devuelve a donde estaba. Se dispara en cada tick por cada criatura que se mueve, así que escucha solo donde lo necesites.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 260 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La criatura o el soporte para armadura. |
| `world` | [`handle:world`](README.md#handles) | no | Su mundo. |
| `from` | `vec3` | no | Dónde estaba. |
| `to` | `vec3` | sí | Dónde está ahora. |
| `from_yaw` | `f32` | no | El yaw que tenía. |
| `from_pitch` | `f32` | no | El pitch que tenía. |
| `yaw` | `f32` | sí | El yaw que tiene ahora. |
| `pitch` | `f32` | sí | El pitch que tiene ahora. |

## vehicle_tick

Un bote o una vagoneta tuvo su tick, se moviera o no. Se dispara en cada tick por cada uno, así que escucha solo donde lo necesites.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 261 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | El bote o la vagoneta. |
| `world` | [`handle:world`](README.md#handles) | no | Su mundo. |

## entity_track

Una entidad se acercó lo bastante para que un jugador la vea, o salió de su vista. Se dispara al terminar el tick, y es entonces cuando se le muestra. Cancelar lo primero se la oculta hasta que haya estado fuera de su alcance. Lo segundo no se puede cancelar. También se dispara por la que se ocultó así y por la que ya no está en el mundo, pero no cuando es el propio jugador quien se va.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 262 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad, que puede ser un jugador. |
| `on` | `bool` | no | True cuando está a punto de verla, false cuando deja de verla. |
| `gone` | `nbt` | no | Lo que era la entidad, si ya no está en el mundo: una lista con un compound, con `entity`, `world` y `body`, sus datos guardados. Opcional. |

## equipment_change

Lo que una criatura, un soporte para armadura o un jugador sostiene o lleva puesto cambió en el último tick, o llegó al mundo con algo. El desgaste de un objeto también es un cambio.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 263 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | De quién es, que puede ser un jugador. |
| `world` | [`handle:world`](README.md#handles) | no | Su mundo. |
| `changes` | `nbt` | no | Una lista de lo que cambió. Cada uno tiene `slot`, como `mainhand` o `chest`, el objeto `from` y el objeto `to`. Falta un objeto donde la ranura estaba o está vacía. |

## player_input

Un jugador pulsó o soltó una tecla de movimiento. `player_state` aún da lo que pulsaba antes.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 264 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `input` | `i32` | no | Lo que pulsa ahora, un bit por tecla: 1 adelante, 2 atrás, 4 izquierda, 8 derecha, 16 saltar, 32 agacharse, 64 correr. |

## player_use_unknown

Un jugador hizo clic en una entidad que el servidor no tiene, como una que un plugin solo envió en paquetes. Los objetos virtuales disparan `virtual_interact` en su lugar.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 265 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `entity_id` | `i32` | no | El número con el que la conoce su cliente. |
| `attack` | `bool` | no | Si la golpeó en lugar de usarla. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que usó. Falta para un golpe. Opcional. |
| `at` | `vec3` | no | Dónde hizo clic, respecto a la entidad. Falta para un golpe. Opcional. |

## mob_totem

Una criatura está a punto de morir, salvo que la salve un tótem de la inmortalidad. Se activa tanto si lleva uno como si no, pero no con aquello de lo que un tótem nunca salva, como el vacío y `/kill`.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 266 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La criatura. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que sostiene el tótem. Falta si no lo lleva en ninguna. Opcional. |
| `saves` | `bool` | sí | Si sobrevive, lo que gasta el tótem. Un manejador también puede salvarla sin tener uno. |

## object_damage

Una entidad que no está viva, como un objeto en el suelo, un orbe de experiencia, un cristal del End, un proyectil de shulker o un soporte para armaduras, está a punto de recibir daño. Las barcas y vagonetas disparan `vehicle_damage`, lo que cuelga dispara `hanging_break`, y los mobs y jugadores disparan `entity_damage`. Un soporte para armaduras lo dispara también con el daño que no le hace nada, pero no con `/kill` ni con el vacío. Cancelar la deja sin daño.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 267 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | Lo que recibe el daño. |
| `source` | [`handle:registry_entry`](README.md#handles) | no | El tipo de daño. |
| `attacker` | [`handle:entity`](README.md#handles) | no | Quien lo causó. Opcional. |
| `direct` | [`handle:entity`](README.md#handles) | no | Lo que le dio, si no es `attacker`, como la flecha. Opcional. |
| `amount` | `f32` | sí | El daño. Un cristal del End o un proyectil de shulker desaparece sea cual sea. En un soporte para armaduras solo importa si es 0, que no le hace nada. |
| `gone` | `nbt` | no | Lo que nombra el evento y ya no está, como una bola de nieve que dio en algo o una TNT que estalló. Una lista de compounds: los handles `entity` y `world`, y `body`, sus datos guardados con `id` y `UUID`. Opcional. |

## slime_pieces

Los más pequeños en los que se divide un slime, un cubo de magma o un cubo de azufre ya están hechos y a punto de llegar al mundo, después de `slime_split`. Lo que un manejador cambie de ellos, lo traen al llegar. Cancelar hace que no quede ninguno.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 268 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `body` | `nbt` | no | Lo que se dividió, tal como lo da `entity_body`, sin todo lo que llevaba o hacía. Ya no está. |
| `world` | [`handle:world`](README.md#handles) | no | Su mundo. |
| `pieces` | [`list:handle:entity`](README.md#handles) | no | Los más pequeños. |

## item_spill

Un objeto está a punto de caérsele a un jugador que ha muerto, sin que lo suelte él: lo que tenía en el cursor o en una cuadrícula de fabricación cuando se le saca del mundo, o una pila que un manejador añadió a los `drops` de `player_death`. Cancelar se lo devuelve.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 269 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `item` | `item` | sí | La pila. |
| `uuid` | `str` | no | El UUID que tendrá la entidad del objeto. Aún no está en el mundo. Opcional. |
| `entity_id` | `i32` | no | El número con el que la conocerán los clientes. Opcional. |
| `nbt` | `nbt` | sí | Lo que guardará esa entidad, igual que en `item_drop`. Opcional. |
| `spawns` | `bool` | sí | Ponlo a falso para que la pila desaparezca. Cancelar tiene prioridad. Opcional. |

## armor_stand_death

Un soporte para armaduras está a punto de romperse o de que lo maten. Aún lleva lo que tiene puesto. Cancelar lo deja como estaba.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 270 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | El soporte para armaduras. |
| `source` | [`handle:registry_entry`](README.md#handles) | no | El tipo de daño. |
| `attacker` | [`handle:entity`](README.md#handles) | no | Quien lo causó. Opcional. |
| `direct` | [`handle:entity`](README.md#handles) | no | Lo que le dio, si no es `attacker`, como la flecha. Opcional. |
| `drops` | `list:item` | sí | Lo que cae: el propio soporte si lo rompe un jugador o una flecha, y luego lo que lleva. Vacío si lo matan o si lo rompe un jugador en modo Creativo. Lo que tenga su tabla de botín cae aparte. |
| `xp` | `i32` | sí | La experiencia que deja, 0 salvo que un manejador la cambie. |
| `gone` | `nbt` | no | Lo que nombra el evento y ya no está, como una bola de nieve que dio en algo o una TNT que estalló. Una lista de compounds: los handles `entity` y `world`, y `body`, sus datos guardados con `id` y `UUID`. Opcional. |

## block_fall

Un bloque está a punto de caer: arena, grava, un yunque, un andamio, una estalactita y similares. El bloque que cae y que sale de él aún no existe, y `entity_coming` avisa de él. Cancelarlo deja el bloque como está, hasta que cambie algo junto a él. `entity_change_block` avisa de cuando aterriza.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 271 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque. |
| `state` | `u32` | no | El ID de estado de bloque en ejecución que cae. |
| `left` | `u32` | no | El ID de estado de bloque en ejecución que deja, aire o agua. |

## player_respawned

Un jugador ha reaparecido y está donde le corresponde. En un mundo extremo pasa al modo espectador justo después.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 272 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |

## player_join_place

Dónde entra en el juego un jugador que se está conectando, antes de que se carguen los chunks de ese lugar. Todavía no está en línea, pero su identificador ya da su nombre y su UUID. No se dispara para un jugador que se conservó en un reinicio en caliente.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 273 | 1.193 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | no | Su conexión. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `world` | [`handle:world`](README.md#handles) | sí | El mundo en el que entra. |
| `at` | `vec3` | sí | En qué lugar de él. Uno fuera de los límites del mundo no cambia nada. |
| `yaw` | `f32` | sí | Hacia dónde mirará. |
| `pitch` | `f32` | sí | Cuánto hacia arriba o hacia abajo. |
| `first` | `bool` | no | Si no tiene datos guardados aquí, por lo que es un lugar junto al punto de aparición del mundo. |

## login_profile

Ya se sabe quién es un cliente, por el servidor de sesiones, el proveedor de autenticación, un proxy o, sin conexión, su propio nombre, y no se ha comprobado nada más. Si se cancela, se rechaza con el motivo. El perfil se puede cambiar, y entonces las expulsiones permanentes, la lista blanca, el espacio, la lista de operadores, el archivo del jugador y `player_login` se guían por el nuevo. También se rechaza a un cliente si un controlador falla o deja un nombre o UUID que ningún jugador puede tener. Un controlador que tiene que esperar algo, como una base de datos, activa `hold`: este inicio de sesión espera, y nada más, hasta que el plugin llama a `connection_go_on`. Entonces el mismo controlador recibe el evento otra vez, con lo que dejó la primera vez, y los siguientes van detrás. Puede retenerlo de nuevo. Un inicio de sesión dura como mucho 30 segundos, y después se rechaza al cliente, igual que si el plugin que lo retiene se desactiva o se recarga.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 274 | 1.193 | net | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | no | La conexión. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. El identificador da el nombre y el UUID con los que llegó. |
| `address` | `str` | no | La dirección del cliente, o la reenviada detrás de un proxy. |
| `transferred` | `bool` | no | Si llegó por una transferencia. |
| `name` | `str` | sí | El nombre, de 1 a 16 caracteres ASCII imprimibles sin espacios. Solo un plugin con `auth` puede cambiarlo. |
| `uuid` | `str` | sí | El UUID como texto. Solo un plugin con `auth` puede cambiarlo. |
| `properties` | `list:nbt` | sí | Lo que dice de él el servidor de sesiones, una lista de compuestos con `name`, `value` y, si está firmada, `signature`. La skin está en la llamada `textures`. |
| `reason` | `text` | sí | Por qué se rechaza, si se cancela. |
| `hold` | `bool` | sí | Si este plugin retiene el inicio de sesión. Cada llamada empieza con false. |
| `left` | `bool` | no | Si el cliente se fue mientras un plugin retenía su inicio de sesión. Los controladores reciben igualmente el evento hasta el final, hasta un minuto después de empezar el inicio de sesión, y lo que dejan no tiene ningún efecto. |

## sign_written

Un cliente envió lo que su jugador escribió en el editor de un cartel. Se dispara antes de comprobar nada, así que puede que allí no haya ningún cartel, como cuando solo se le mostró al cliente. Si se cancela, no se hace nada más con el texto y `sign_change` no se dispara.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 275 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo en el que está. |
| `pos` | `block_pos` | no | Dónde está el cartel, según su cliente. |
| `front` | `bool` | no | Si es la cara delantera del cartel. |
| `lines` | `nbt` | no | `lines`, las cuatro líneas desde arriba, cada una un componente de texto en NBT. |

## player_entering

La configuración de un jugador ha terminado y está a punto de entrar. El evento empieza cancelado, con el motivo del servidor, si el servidor lo rechaza ahora: por un baneo o una plaza ocupada desde que inició sesión. Cancelar lo rechaza con el motivo; quitar la cancelación le deja pasar la comprobación que lo rechazó, y las demás comprobaciones del servidor siguen valiendo. También se le rechaza si un manejador no llegó a ejecutarse. No se dispara para un jugador que conservó un reinicio en caliente.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 276 | 1.193 | net | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | no | La conexión. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `address` | `str` | no | La dirección del cliente, o la que reenvió el proxy. |
| `transferred` | `bool` | no | Si la conexión se inició por una transferencia. |
| `reason` | `text` | sí | Por qué se le rechaza, si se cancela. |
| `waived` | `text` | no | Por qué lo habría rechazado el servidor si un plugin no le hubiera dejado pasar esa comprobación en `player_login`. Opcional. |

## block_command

Un bloque de comandos, o una vagoneta con uno, está a punto de ejecutar su comando. Cancelar impide que se ejecute, con 0 éxitos. Cambiar `command` requiere `console`, y sin él devuelve `missing_capability`.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 277 | 1.193 | global | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo en el que está. |
| `pos` | `block_pos` | no | El bloque de comandos. Opcional. |
| `minecart` | [`handle:entity`](README.md#handles) | no | La vagoneta con bloque de comandos. Opcional. |
| `name` | `str` | no | El nombre con el que se le conoce: el que se le ha puesto, o `@`. |
| `command` | `str` | sí | El comando tal como está escrito, con o sin una `/` delante. |

## player_lunge

Un jugador está a punto de hacer una embestida con su lanza, después de lo que hizo la estocada en sí. Al cancelar se queda donde está, sin el desgaste, el agotamiento ni el sonido de la embestida.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 278 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `power` | `i32` | sí | Lo fuerte que es: el nivel del encantamiento de la lanza. El empuje y el agotamiento crecen con él. Vale cualquier número: 0 no lo empuja, y uno menor lo empuja hacia atrás. |

## player_effect_end

Un jugador ya no tiene un efecto. Con su muerte llega cuando se le saca del mundo, antes de que caiga lo que lleva en el cursor y en la cuadrícula de fabricación, y en los demás casos en la siguiente barrera de plugins. Una bonificación de lo que lleva puesto no cuenta.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 279 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `effect` | [`handle:registry_entry`](README.md#handles) | no | El efecto. |
| `duration` | `i32` | no | Los ticks que le quedaban, -1 si era infinito. |
| `amplifier` | `i32` | no | Su amplificador, 0 para el primer nivel. |
| `flags` | `i32` | no | 1 para ambiente, 2 para partículas y 4 para el icono, sumados. |
| `cause` | `str` | no | Por qué se fue: `expired`, `death`, `totem`, `consume`, `command`, `plugin` u `other`. |
| `all` | `bool` | no | Si se fueron todos sus efectos a la vez, como con la leche. |

## player_effect_give

El servidor está a punto de dar un efecto a un jugador: por un comando, un faro, un canalizador, un tótem o una criatura. Si se cancela, sus efectos quedan como están. Las pociones, la comida, las nubes y las flechas con poción tienen `effect_apply` en su lugar, y lo que da un plugin solo tiene este con `told` en su `entity_act`.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 280 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `effect` | [`handle:registry_entry`](README.md#handles) | no | El efecto. |
| `duration` | `i32` | no | Sus ticks, -1 si es infinito. |
| `amplifier` | `i32` | no | Su amplificador, 0 para el primer nivel. |
| `flags` | `i32` | no | 1 para ambiental, 2 para partículas y 4 para el icono, sumados. |
| `cause` | `str` | no | Qué lo da: `command`, `beacon`, `conduit`, `totem`, `attack`, `arrow` (una espectral), `axolotl`, `dolphin`, `illusioner`, `nautilus`, `turtle_helmet`, `warden`, `wither_rose`, `plugin` u `other`. |
| `replaces` | `bool` | no | Si cambia lo que tiene. Falso cuando el efecto que tiene de este tipo es más fuerte o dura más. |
| `source` | [`handle:entity`](README.md#handles) | no | La entidad de la que viene, si hay una. Opcional. |
| `current_duration` | `i32` | no | Los ticks que quedan del efecto que tiene de este tipo. Opcional. |
| `current_amplifier` | `i32` | no | El amplificador del efecto que tiene de este tipo. Opcional. |
| `current_flags` | `i32` | no | Las opciones del efecto que tiene de este tipo. Opcional. |

## player_effect_expire

Un efecto de un jugador se ha agotado y está a punto de irse. Si se cancela, se queda sin ticks y no hace nada, y el evento vuelve en el siguiente tick hasta que pueda irse. Un efecto que oculta otro más largo de su tipo le cede el sitio sin este evento.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 281 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `effect` | [`handle:registry_entry`](README.md#handles) | no | El efecto. |
| `duration` | `i32` | no | Los ticks que le quedan: 0, o más si termina antes, como la absorción cuando se gasta. |
| `amplifier` | `i32` | no | Su amplificador, 0 para el primer nivel. |
| `flags` | `i32` | no | 1 para ambiental, 2 para partículas y 4 para el icono, sumados. |

## block_shear

Un jugador está a punto de usar tijeras en un bloque: para tallar una calabaza, sacar panal de una colmena o detener el crecimiento de una planta.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 282 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | El bloque. |
| `item` | `item` | no | Las tijeras. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que las sostiene. |
| `items` | `list:item` | sí | Lo que cae. |

## structure_locate

El servidor está a punto de buscar la estructura más cercana, por un comando, un delfín o un ojo de ender. Cancelar no encuentra nada.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 283 | 1.193 | global | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `from` | `block_pos` | no | Desde dónde busca. |
| `structures` | `list:str` | sí | Las estructuras que busca, como lista de ID. |
| `radius` | `i32` | sí | Hasta dónde busca, en celdas de la colocación de las estructuras, cada una tan ancha como su `spacing`. Un comando sigue más allá si no se cambia. |
| `found` | `nbt` | sí | Una respuesta que se acepta sin buscar: `structure`, y `pos` como tres enteros. Opcional. |

## difficulty_change

La dificultad cambió. Se lanza para cada mundo.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 284 | 1.193 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `difficulty` | `i32` | no | La dificultad: 0 pacífico, 1 fácil, 2 normal, 3 difícil. |
| `reason` | `str` | no | `command`, `player` por el menú de un operador, o `plugin`. |
| `actor` | `nbt` | no | Quien la cambió, como compuesto con el `uuid` en cuatro enteros. Opcional. |

## beacon_change

Un jugador está a punto de pagar a un faro por los efectos que da. Cancelar deja el faro y el pago como están.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 285 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | El faro. |
| `primary` | `str` | sí | El primer efecto, como `minecraft:speed`, o vacío si no hay. |
| `secondary` | `str` | sí | El segundo efecto, o vacío si no hay. |
| `consume` | `bool` | sí | Si se gasta el pago. |

## raid_change

Una invasión está a punto de empezar o de empeorar, envió una oleada o terminó. Cancelar solo sirve para lo primero, y deja al jugador sin el presagio de invasión.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 286 | 1.193 | global | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `what` | `str` | no | `trigger` por el presagio de invasión de un jugador, `wave`, `finish` para una que se gana o se pierde, o `stop` para una que terminó y desaparece. |
| `raid` | `nbt` | no | La invasión, como la da `raids` de `world_look`. |
| `reason` | `str` | no | Por qué termina: `peace`, `timeout`, `finished`, `unspawnable`, `not_in_village` o `rule` por la regla del juego. Vacío en los demás casos. |
| `actor` | `nbt` | no | El jugador con el presagio, como compuesto con el `uuid` en cuatro enteros. Opcional. |
| `raiders` | [`list:handle:entity`](README.md#handles) | no | Los invasores de la oleada. Opcional. |
| `leader` | [`handle:entity`](README.md#handles) | no | Cuál de ellos lleva el estandarte. Opcional. |
| `winners` | `nbt` | no | Los jugadores que la ganaron, como lista de UUID, cada uno en cuatro enteros. Vacía si se perdió. Opcional. |

## border_change

Un comando o un plugin está a punto de cambiar el borde de un mundo, o el borde terminó de crecer o encoger. Cancelar los dos primeros lo deja como está.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 287 | 1.193 | global | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `what` | `str` | no | `size`, `center`, o `finish` cuando termina. |
| `was` | `f64` | no | Lo ancho que es ahora, o que era antes de moverse. |
| `size` | `f64` | sí | Lo ancho que será. Se mantiene entre 1 y 59999968. |
| `ticks` | `i64` | sí | En cuántos ticks, o 0 si es de golpe. |
| `from` | `vec3` | no | Su centro ahora, con `y` en 0. |
| `to` | `vec3` | sí | El centro que tendrá. |

## beacon_effect

Un faro está a punto de dar un efecto a un jugador, como hace cada cuatro segundos.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 288 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El faro. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `effect` | `nbt` | sí | El efecto, como lo guarda una entidad: `id`, `amplifier`, `duration`, `ambient`, `show_particles` y `show_icon`. |
| `primary` | `bool` | no | Si es el primer efecto del faro y no el segundo. |

## anvil_damage

Lo que hizo un jugador en un yunque está a punto de desgastarlo. Cancelar lo deja como está.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 289 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El yunque. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `was` | `u32` | no | El ID de estado de bloque en tiempo de ejecución que tiene ahora. |
| `state` | `u32` | sí | El ID de estado de bloque en tiempo de ejecución que tendrá. Aire si se rompe. |

## target_hit

Algo lanzado o disparado dio en una diana, que está a punto de dar su señal. Cancelar la deja sin señal.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 290 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | La diana. |
| `entity` | [`handle:entity`](README.md#handles) | no | Lo que le dio. |
| `side` | [`enum:Face`](types.md#face) | no | El lado en el que dio. |
| `signal` | `i32` | sí | La fuerza de la señal, de 0 a 15. |

## vault_change

Una bóveda está a punto de cambiar de estado o de mostrar otro objeto. Cancelar la deja como está.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 291 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | La bóveda. |
| `what` | `str` | no | `state` o `display`. |
| `was` | `str` | no | Su estado ahora, como `inactive`. |
| `state` | `str` | no | El estado que tendrá. |
| `item` | `item` | sí | El objeto que está a punto de mostrar. Opcional. |
| `actor` | `nbt` | no | El jugador que metió su llave, como compuesto con el `uuid` en cuatro enteros. Opcional. |

## block_loot

Se sorteó el botín que da una bóveda o un generador de desafío, y está a punto de salir. Cancelar no deja nada de él.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 292 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque. |
| `table` | `str` | no | La tabla de botín, como `minecraft:chests/trial_chambers/reward`. |
| `items` | `list:item` | sí | Lo que salió de ella. |
| `actor` | `nbt` | no | El jugador que abrió una bóveda, como compuesto con el `uuid` en cuatro enteros. Opcional. |

## block_hears

Un evento del juego llega a un sensor de sculk, un chillador, un warden o un allay que no está ocupado con otro. Se lanza antes de buscar una pared entre ambos.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 293 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El sensor o el chillador, o el bloque en el que están los ojos de un warden o un allay. |
| `event` | `str` | no | El evento del juego, como `minecraft:step`. |
| `hears` | `bool` | sí | Si lo oye. |
| `actor` | `nbt` | no | Quien lo causó, como compuesto con el `uuid` en cuatro enteros. Opcional. |

## lock_check

Un jugador está a punto de abrir un bloque que puede tener cerradura, como un cofre, un horno o un faro. Se lanza antes de mirar su cerradura y el objeto que lleva, una vez por cada mitad de un cofre grande.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 294 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El contenedor. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `item` | `item` | sí | Lo que se prueba como llave, si tiene cerradura. Opcional. |
| `result` | `i32` | sí | Si se abre: 0 según su cerradura y la llave, 1 en cualquier caso, 2 de ninguna manera. |
| `message` | `text` | sí | El texto que reciben si sigue cerrado, o nada. Opcional. |
| `sound` | `str` | sí | El sonido que oyen entonces, o vacío si no hay. |

## egg_form

El huevo de dragón está a punto de aparecer, al morir el primer dragón.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 295 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El lugar. |
| `was` | `u32` | no | El ID de estado de bloque en tiempo de ejecución que tiene ahora. |
| `state` | `u32` | sí | El ID de estado de bloque en tiempo de ejecución que tendrá. |

## block_break_block

El agua que entra o un pistón rompe un bloque, y lo que suelta está a punto de salir.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 296 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque que se rompe. |
| `state` | `u32` | no | Su ID de estado de bloque en tiempo de ejecución. |
| `from` | `block_pos` | no | El agua o el pistón que lo rompe. |
| `items` | `list:item` | sí | Lo que suelta. |

## block_act

Un bloque hace por sí solo algo de lo que ningún otro evento avisa. Solo se puede cancelar `bloom`.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 297 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque, o en `bloom` el lugar del que parte la carga. |
| `what` | `str` | no | `beacon_on` y `beacon_off` cuando un faro empieza y deja de funcionar, `dispense_fail` para un dispensador o soltador vacío, o `bloom` para un catalizador de sculk que absorbe una carga. |
| `effect` | `bool` | sí | Si se oye el clic de `dispense_fail`. Opcional. |
| `from` | `block_pos` | no | El catalizador de `bloom`. Opcional. |
| `charge` | `i32` | sí | La carga de `bloom`, 1000 como máximo. Opcional. |

## block_can_build

Un jugador intenta colocar un bloque y el servidor ya sabe si cabe. Se dispara antes que `block_place`, y también cuando el bloque no cabe.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 298 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | Dónde va. |
| `state` | `u32` | no | Su ID de estado de bloque en ejecución. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que sostiene el bloque. |
| `allowed` | `bool` | sí | Si puede ir ahí. |

## block_crack

Cambian las grietas de un bloque que alguien pica, o de una puerta que rompe un zombi.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 299 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque. |
| `stage` | `i32` | no | Cuánto lleva, de 0 a 10, o -1 cuando las grietas desaparecen. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que lo pica. Opcional. |
| `entity` | [`handle:entity`](README.md#handles) | no | La criatura que lo rompe. Opcional. |

## spawn_change

El punto de aparición de un mundo se ha movido, o un plugin lo ha puesto donde ya estaba.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 300 | 1.193 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo en el que está ahora. |
| `was_world` | [`handle:world`](README.md#handles) | no | El mundo en el que estaba. |
| `was` | `block_pos` | no | Dónde estaba. |
| `was_yaw` | `f32` | no | Hacia dónde miraba. |
| `was_pitch` | `f32` | no | Cuánto miraba hacia arriba o hacia abajo. |

## brew_mix

Pregunta por una pila en un soporte para pociones, para una mezcla que `brew_mix_add` recibió con `calcite:asks`. Una respuesta vale un segundo para ese tipo de pila en ese soporte.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 301 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El soporte para pociones. |
| `mix` | `str` | no | El ID de la mezcla. Deja sin tocar las de otros plugins. |
| `ingredient` | `bool` | no | Si está en la casilla del ingrediente y no en una de las botellas. |
| `item` | `item` | no | La pila. Falta para un sitio sin botella, que una preparación que termina también llena si la mezcla lo acepta. Opcional. |
| `takes` | `bool` | sí | Si la mezcla la acepta. Al principio es falso. |

## custom_click

Un cliente en juego hizo clic en un texto o en un botón de un diálogo cuyo clic es de tipo `custom`. El propio cliente envía el ID y los datos, así que ninguno prueba lo que se le mostró al jugador. No se avisa de los clics en diálogos virtuales, ni de los que envía un cliente mientras se configura, antes de que entre el jugador.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 302 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `id` | `str` | no | El ID del clic. |
| `payload` | `nbt` | no | Lo que lleva el clic, una etiqueta de cualquier tipo. Los campos de un diálogo llegan como un compuesto. Opcional. |

## whitelist_toggled

La lista blanca está a punto de activarse o desactivarse, con `/whitelist`, desde el servidor de administración o por un plugin.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 303 | 1.193 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `on` | `bool` | no | Si después está activada. |

## whitelist_change

Un jugador está a punto de entrar en la lista blanca o de salir de ella, con `/whitelist`, desde el servidor de administración o por un plugin. Si se cancela, la lista queda como está. No se dispara al volver a leer el archivo ni al vaciar toda la lista.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 304 | 1.193 | global | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `name` | `str` | no | Su nombre, vacío si no se conoce. |
| `uuid` | `str` | no | Su UUID, en minúsculas y con guiones. |
| `add` | `bool` | no | True si entra en ella, false si sale. |

## query

Un programa pidió el estado del servidor por la consulta GameSpy4, que se activa con `enable-query`. Cambiar los campos cambia la respuesta. Un tick dispara 16 como mucho, y una petición de más recibe la respuesta del propio servidor. El estado completo se guarda 5 segundos, como hace Minecraft, y se vuelve a enviar sin preguntar.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 305 | 1.193 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `address` | `str` | no | La dirección de la que vino. |
| `full` | `bool` | no | Si pidió el estado completo. El básico no incluye `game_version`, `server_version`, `players` ni `plugins`. |
| `motd` | `str` | sí | El mensaje del día. |
| `game_version` | `str` | sí | La versión de Minecraft. |
| `map` | `str` | sí | El nombre del mundo. |
| `online` | `i32` | sí | El número de jugadores. |
| `max_players` | `i32` | sí | Cuántos jugadores caben. |
| `port` | `i32` | sí | El puerto del servidor. |
| `host` | `str` | sí | La dirección del servidor. |
| `server_version` | `str` | sí | El programa del servidor y su versión. Vacío si `query-plugins` está desactivado o no hay plugins. |
| `players` | `list:str` | sí | Los nombres de los jugadores. |
| `plugins` | `list:str` | sí | Los plugins, cada uno con su nombre, un espacio y su versión. |

## connection_configured

Un cliente ha terminado la configuración, salvo el lugar del jugador en el mundo, que se prepara a continuación. Un plugin que activa `hold` retiene aquí al cliente hasta que llama a `connection_go_on`. Si lo retienen varios plugins, sigue cuando todos lo han soltado. Un plugin que se desactiva o se recarga suelta todas las conexiones que retenía. El servidor sigue enviando keep-alives y desconecta al cliente que no responde. Un cliente retenido no está en línea ni cuenta para `max-players`, que se comprueba al iniciar sesión y otra vez cuando entra el jugador. Si se retiene a un cliente durante 5 minutos, el registro lo dice una vez.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 306 | 1.193 | net | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | no | La conexión, en configuración. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que inicia sesión. Aún no está en línea. |
| `hold` | `bool` | sí | Si este plugin retiene la conexión. Cada plugin recibe false al principio. |

## configuration_click

Un cliente en configuración hizo clic en un botón de un diálogo cuyo clic es de tipo `custom`. En juego es `custom_click`. El propio cliente envía el ID y los datos, así que ninguno prueba lo que se le mostró al jugador.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 307 | 1.193 | net | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | no | La conexión, en configuración. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que inicia sesión. Aún no está en línea. |
| `id` | `str` | no | El ID del clic. |
| `payload` | `nbt` | no | Lo que lleva el clic, una etiqueta de cualquier tipo. Los campos de un diálogo llegan como un compuesto. Opcional. |

## cookie_answer

Un cliente respondió por una cookie que este plugin pidió con `connection_act`. Ningún otro plugin lo oye.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 308 | 1.193 | net | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | no | La conexión, en configuración o en juego. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador de la conexión. En configuración aún no está en línea. |
| `key` | `str` | no | La clave de la cookie. |
| `value` | `nbt` | no | Lo que contiene la cookie, una matriz de bytes. Falta si el cliente no la tiene. Opcional. |

## code_of_conduct

Un cliente en configuración está a punto de recibir el código de conducta, que el jugador debe aceptar para entrar. También se dispara si el servidor no tiene ninguno, para que un manejador pueda dar uno.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 309 | 1.193 | net | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | no | La conexión, en configuración. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que inicia sesión. Aún no está en línea. |
| `text` | `str` | sí | El texto, en el idioma del cliente si el servidor lo tiene. Falta si el servidor no tiene ninguno. Uno vacío no pide nada, y uno de más de 32767 caracteres no cambia nada. Opcional. |

## player_loaded

El cliente de un jugador dice que ha cargado el mundo a su alrededor, o no lo ha dicho en los 60 ticks siguientes a entrar o reaparecer. Hasta entonces el servidor no tiene en cuenta cómo se mueve ni qué hace. También llega cuando el cliente ha cargado otro mundo al que ha ido el jugador, y a eso el servidor no espera.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 310 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `timeout` | `bool` | no | Si han pasado los 60 ticks sin que el cliente lo diga. |

## bundle_select

Un jugador pasó a otro objeto de un saco en el menú que tiene abierto o en su inventario. Ese sale primero.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 311 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `info` | `nbt` | no | Lo que `menu_info` dice del menú. |
| `slot` | `i32` | no | La casilla del saco en el menú. |
| `item` | `item` | no | El saco. |
| `from` | `i32` | no | El lugar del objeto elegido antes, desde 0, o -1 si no había ninguno. |
| `to` | `i32` | no | El lugar del elegido ahora, de la misma forma. |

## trade_result

Se calculó de nuevo lo que un mercader da por los pagos de su menú, porque cambió un pago o la oferta elegida.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 312 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que comercia. |
| `info` | `nbt` | no | Lo que `menu_info` dice del menú. |
| `index` | `i32` | no | El lugar de la oferta que compran los pagos, desde 0, o -1 si no compran ninguna. |
| `result` | `item` | no | Lo que da. Falta si los pagos no compran nada. Opcional. |

## hopper_transfer

Una tolva o una vagoneta con tolva está a punto de buscar en un contenedor un objeto que mover. Llega antes que `item_move`, una vez para todas las casillas del contenedor.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 313 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | La tolva, o el bloque en el que está la vagoneta. |
| `from` | `nbt` | no | El contenedor en el que busca, como en `item_move`. |
| `to` | `nbt` | no | El contenedor al que iría el objeto, de la misma forma. |
| `pushes` | `bool` | no | Si lo mueve el primer contenedor, y no el segundo. |
| `blocked` | `list:i32` | sí | Las casillas del primer contenedor de las que nada puede salir. Al principio está vacío. |

## hopper_search

Una tolva o una vagoneta con tolva busca un contenedor del que sacar o en el que meter. Llega en cada intento, así que haz poco aquí.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 314 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | La tolva, o el bloque en el que está la vagoneta. |
| `pushes` | `bool` | no | Si busca uno en el que meter, y no uno del que sacar. |
| `search` | `block_pos` | no | Dónde busca. |
| `found` | `nbt` | sí | El contenedor que hay ahí, como en `item_move`, o un compuesto vacío si no hay ninguno. Si se pone aquí un bloque de este mundo, se usa ese. |

## item_cooldown

Unos objetos de un jugador están a punto de enfriarse. Si se cancela, siguen listos para usarse.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 315 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `group` | `str` | no | El grupo de objetos que se enfría: el ID que nombran los objetos, o el del propio objeto. |
| `item` | `str` | no | El objeto que se usó. Falta si solo se nombró un grupo. Opcional. |
| `ticks` | `i32` | sí | Durante cuántos ticks. |

## loom_select

Un jugador está eligiendo un patrón en un telar. Si se cancela, queda el que estaba elegido.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 316 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `info` | `nbt` | no | Lo que `menu_info` dice del menú. |
| `pattern` | `str` | sí | El ID del patrón. Si se pone otro aquí, se teje ese. |

## stonecutter_select

Un jugador está eligiendo una receta en un cortapiedras. Si se cancela, queda la que estaba elegida.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 317 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `info` | `nbt` | no | Lo que `menu_info` dice del menú. |
| `recipe` | `str` | sí | El ID de la receta. Si se pone aquí otra para la misma entrada, se elige esa. |

## lectern_page

Un jugador está pasando la página de un libro en un atril. Si se cancela, la página se queda.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 318 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | El atril. |
| `item` | `item` | no | El libro. |
| `from` | `i32` | no | La página por la que está abierto, desde 0. |
| `to` | `i32` | sí | La página por la que quedará abierto. |
| `jump` | `bool` | no | Si el jugador eligió la página, y no pasó a la siguiente o a la anterior. |

## lectern_insert

Un jugador está poniendo un libro en un atril. Si se cancela, se queda en su mano.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 319 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | El atril. |
| `item` | `item` | sí | El libro. Si se pone otro aquí, va ese al atril. |

## map_fill

Un jugador usó un mapa vacío, y se le hizo un mapa nuevo.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 320 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `item` | `item` | no | El mapa vacío, como estaba. |
| `map` | `item` | sí | El mapa nuevo. Si se pone otro objeto aquí, el jugador recibe ese. |

## item_pick

Un jugador está escogiendo un bloque o una entidad con el botón central del ratón, para tener su objeto. Si se cancela, el inventario se queda como está.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 321 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | El bloque. Opcional. |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. Opcional. |
| `item` | `item` | no | El objeto con el que se escoge. |
| `data` | `bool` | no | Si el jugador pidió también lo que guarda el bloque. |
| `to` | `i32` | sí | La casilla de la barra rápida a la que va, de 0 a 8. |
| `from` | `i32` | sí | La casilla del inventario de la que viene, o -1 si el jugador no lo tiene. |

## equipment_swap

Un jugador se está poniendo lo que tiene en la mano al usarlo. Si se cancela, se queda en su mano.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 322 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `item` | `item` | no | Lo que tiene en la mano. |
| `slot` | `str` | no | Dónde va: `head`, `chest`, `legs`, `feet`, `body`, `saddle` u `offhand`. |
| `worn` | `item` | no | Lo que lleva puesto ahí. Opcional. |

## recipe_place

Un jugador hizo clic en una receta del libro de recetas, lo que pone sus ingredientes en la cuadrícula. Si se cancela, la cuadrícula se queda como está.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 323 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `info` | `nbt` | no | Lo que `menu_info` dice del menú. |
| `recipe` | `str` | sí | El ID de la receta. Si se pone otra aquí, se usa esa. |
| `all` | `bool` | sí | Si entran todos los que caben, y no uno más de cada uno. |

## recipe_book_settings

Un jugador abrió o cerró un libro de recetas, o cambió si muestra solo lo que puede fabricar.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 324 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `book` | `str` | no | Cuál: `crafting`, `furnace`, `blast_furnace` o `smoker`. |
| `open` | `bool` | no | Si está abierto. |
| `filtering` | `bool` | no | Si muestra solo lo que puede fabricar. |

## compost

Un objeto está a punto de entrar en un compostador, de un jugador o una tolva. Si se cancela, el objeto y el compostador se quedan como están. El de una tolva no se puede cancelar, porque el objeto ya ha salido de ella. Lo que echa un granjero no se avisa.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 325 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El compostador. |
| `item` | `item` | no | El objeto. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador del que viene. Opcional. |
| `levels` | `i32` | sí | Cuántas capas añade. Con 0 el objeto desaparece y el compostador se queda como está. |

## dispenser_shear

Un dispensador está a punto de esquilar a una criatura que tiene delante. Cancelar deja a la criatura y las tijeras como están.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 326 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La criatura. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El dispensador. |
| `item` | `item` | no | Las tijeras. |
| `items` | `list:item` | sí | Lo que se le quita. |

## entity_coming

Una entidad está a punto de entrar en su mundo. Cancelar lo impide, y quitarla también. Un manejador puede leerla y cambiarla por su identificador como cualquier otra entidad, y nadie la ve hasta que todos han terminado. No se dispara para lo que se guarda o se genera con un chunk o un jugador, para lo que viene de otra dimensión ni para lo que un plugin hace aparecer en medio de su propia llamada.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 327 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | no | El motivo por el que aparece la entidad. |
| `why` | `str` | no | Por qué aparece, con más detalle que `reason`: una palabra como `natural`, `spawner`, `trial_spawner`, `spawner_egg`, `breeding`, `raid`, `slime_split`, `reinforcements`, `build_wither`, `lightning`, `command`, `custom` si es de un plugin, o `default` si no es ninguna de ellas. Puede haber más. Opcional. |
| `kind` | `str` | no | Su tipo, como `minecraft:zombie`. Opcional. |
| `world` | [`handle:world`](README.md#handles) | no | Su mundo. Opcional. |
| `at` | `vec3` | no | Dónde aparece. Opcional. |
| `placer` | [`handle:player`](README.md#handles) | no | El jugador que lo coloca, para lo que se coloca desde un objeto: un cuadro, un marco, el nudo de una correa, una barca, una vagoneta, un soporte para armaduras, un cristal del End o un cojín. Opcional. |
| `on` | `block_pos` | no | El bloque en el que `placer` lo coloca. Opcional. |
| `face` | [`enum:Face`](types.md#face) | no | La cara de ese bloque. Opcional. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano que usa `placer`. Opcional. |
| `stack` | `item` | no | El objeto que sostiene `placer`. Opcional. |
| `made_of` | [`handle:entity`](README.md#handles) | no | La entidad que se convierte en esta. `why` dice cómo: `infection`, `cured`, `drowned`, `frozen`, `piglin_zombified`, `lightning`, `metamorphosis` o `sheared`. Sigue ahí, y se queda si se cancela. Opcional. |
| `old_goes` | `bool` | sí | Si `made_of` desaparece igualmente al cancelar, de modo que no queda ninguna de las dos. Al principio es falso, y solo está junto con `made_of`. Opcional. |
| `dropper` | [`handle:entity`](README.md#handles) | no | La entidad que lo suelta, si es un objeto. Opcional. |
| `bolt` | [`handle:entity`](README.md#handles) | no | El rayo que hace que `made_of` se convierta en esta. Opcional. |
| `spawner` | `block_pos` | no | El generador o el generador de desafío del que sale, cuando es un bloque. Opcional. |
| `thrower` | [`handle:player`](README.md#handles) | no | El jugador que lo lanza, para lo que se lanza desde un objeto: una bola de nieve, un huevo, una perla de ender, una poción, un frasco con experiencia, una carga de viento, un tridente o un cohete de fuegos artificiales. `hand` y `stack` son entonces los suyos. Opcional. |
| `spends` | `bool` | sí | Si lanzarlo gasta uno de `stack`. Opcional. |
| `gone` | `nbt` | no | Lo que nombra el evento y ya no está, como una bola de nieve que dio en algo o una TNT que estalló. Una lista de compounds: los handles `entity` y `world`, y `body`, sus datos guardados con `id` y `UUID`. Opcional. |

## entity_left

Una entidad salió de su mundo: murió, se descartó, desapareció, se descargó o se fue a otro mundo. Se dispara al acabar el tick.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 328 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. Ya no está, así que solo `body` dice lo que era. |
| `reason` | `str` | no | El motivo de eliminación de vanilla: `killed`, `discarded`, `unloaded_to_chunk` o `changed_dimension`. |
| `why` | `str` | no | Por qué se fue, con más detalle que `reason`: `death`, `despawn`, `drop`, `explode`, `hit`, `merge`, `out_of_world`, `pickup`, `plugin`, `transformation`, `unload`, `world` o `discard`. Opcional. |
| `body` | `nbt` | no | Lo que era: sus datos guardados con `id` y `UUID`. Opcional. |
| `world` | [`handle:world`](README.md#handles) | no | El mundo en el que estaba. Opcional. |
| `at` | `vec3` | no | Dónde estaba. Opcional. |

## mob_target

Una criatura está a punto de tomar un objetivo o suelta el que tiene. Cancelar la deja como estaba, y un manejador puede darle otro. No se avisa de las criaturas que se guían por recuerdos, como los piglins o los aldeanos. También llega antes de que una criatura siga la comida que un jugador tiene en la mano, cada vez que la busca, un tick sí y otro no o, si se guía por recuerdos, cada veinte, y antes de que un orbe de experiencia vaya hacia un jugador y cuando lo ha perdido. Una criatura con recuerdos que ya sigue continúa si se cancela, y cualquier otra se detiene.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 329 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La criatura o el orbe de experiencia. |
| `target` | [`handle:entity`](README.md#handles) | sí | El nuevo objetivo. Se omite si no hay ninguno. Opcional. |
| `was` | [`handle:entity`](README.md#handles) | no | El objetivo que tiene. Se omite si no hay ninguno. Opcional. |
| `why` | `str` | no | Por qué: `closest_player`, `closest_entity`, `target_attacked_entity`, `target_attacked_nearby_entity`, `target_attacked_owner`, `owner_attacked_target`, `defend_village`, `collision`, `reinforcement_target` o `tempt`, por comida, o bien `forgot_target` o `target_died` si suelta el que tiene. Opcional. |

## explosion_blocks

Una explosión ha dañado y empujado lo que alcanzó y está a punto de romper bloques. Cancelar los conserva, y la explosión no se ve ni se oye. Para detenerla del todo, cancela `explosion`, que llega antes de que nadie reciba daño.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 330 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `center` | `vec3` | no | Su centro. |
| `power` | `f32` | no | Su potencia. |
| `blocks` | `list:block_pos` | sí | Los bloques que rompe, sin aire. Un manejador puede quitar algunos y poner otros. |
| `effect` | `str` | no | Lo que les hace: `destroy`, `destroy_with_decay`, en el que se pierde parte de lo que sueltan, o `trigger`, como una carga de viento que abre puertas. |
| `yield` | `f32` | sí | Cuánto se conserva de lo que sueltan los bloques, de 0 para nada a 1 para todo. Con `destroy_with_decay` es 1 dividido por la potencia. Finito y como mínimo 0. |
| `source` | `str` | no | El tipo de la entidad que explotó, o vacío si no la hay. |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad que explotó, si sigue en el mundo. Opcional. |
| `uuid` | `str` | no | El UUID de la entidad que explotó, siga o no, si el servidor lo sabe. Opcional. |
| `actor` | `nbt` | no | Quien la provocó, como compuesto con el `uuid` en cuatro enteros, si el servidor lo sabe. Opcional. |
| `gone` | `nbt` | no | Lo que nombra el evento y ya no está, como una bola de nieve que dio en algo o una TNT que estalló. Una lista de compounds: los handles `entity` y `world`, y `body`, sus datos guardados con `id` y `UUID`. Opcional. |

## log_lines

El servidor ha escrito algo en el registro: líneas suyas, como quién ha entrado, lo que se dice en el chat y las advertencias, y las de los plugins. Necesita la capacidad `server_log`. Llega cuando termina una vuelta del bucle del servidor, con todas las líneas que escribió, así que un poco después de aquello de lo que hablan. Las líneas que surgen de este evento, como la que escribe un manejador, no se comunican a su vez. Si ningún plugin lo escucha, no cuesta nada.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 331 | 1.193 | global | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `lines` | `list:nbt` | no | Las líneas, de la más antigua a la más reciente. Cada una es un compound con `level`, el número de un `LogLevel`, `text`, `thread`, el nombre del hilo, y `time`, en milisegundos desde 1970. La línea de un plugin tiene además `plugin`, su ID, y `name`, lo que aparece entre corchetes antes del texto en el registro. Un plugin también recibe sus propias líneas. Cada comando que ejecuta un jugador es una línea como `Alex issued server command: /home`, que no está en el propio registro. Un texto de más de 32.000 bytes se recorta. |

## redstone_switch

La redstone está a punto de activar o desactivar un bloque, o de darle otra corriente. El polvo tiene `redstone_change` en su lugar. Llega para palancas, botones, placas de presión, ganchos de cuerda, repetidores, comparadores, observadores, lámparas, antorchas, raíles, bloques de comandos, dianas, sensores de luz solar, campanas, puertas, trampillas, puertas de valla, bloques musicales, bombillas de cobre, estantes, cabezas de dragón, cofres trampa, pararrayos, atriles y sensores de sculk. No llega para dispensadores, soltadores, tolvas, pistones, crafters ni tocadiscos.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 332 | 1.193 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `pos` | `block_pos` | no | El bloque. |
| `old_power` | `i32` | no | La corriente que tiene ahora: 0 o 15 para un bloque que solo está encendido o apagado. |
| `new_power` | `i32` | sí | La corriente que va a tener, de 0 a 15. Las placas de presión, las dianas, los sensores de luz solar y los sensores de sculk toman lo que se ponga aquí. Cualquier otro bloque se queda como está en cuanto esta ya no es la corriente que iba a tener. Un cofre trampa da cuántos lo tienen abierto, se ponga lo que se ponga. |

## block_uncover

El pincel de un jugador está a punto de sacar a la luz el objeto que hay en arena o grava sospechosa, que después se convierte en arena o grava normal. No llega para un bloque que no tiene nada dentro. Al cancelarlo, el objeto no cae y se pierde.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 333 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | El bloque. |
| `state` | `u32` | no | El ID de estado de bloque en ejecución que tiene ahora. |
| `item` | `item` | sí | Lo que cae. Con una pila vacía no cae nada. |
| `item_data` | `nbt` | sí | Lo que un plugin dio a la entidad de objeto que cae. Se combina con el objeto cuando aparece, como `nbt` de `item_drop`, y el objeto recibe su `UUID`. Falta hasta que un plugin lo establece. Opcional. |

## mob_pickup

Una criatura está a punto de recoger una entidad de objeto. Todavía tiene lo que tenía y el objeto sigue entero en el suelo. Al cancelarlo, el objeto se queda y la criatura lo intenta de nuevo en el siguiente tick mientras esté a su alcance, cada vez con este evento. No llega mientras la regla de juego `mob_griefing` está desactivada, porque entonces las criaturas no recogen nada.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 334 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `mob` | [`handle:entity`](README.md#handles) | no | La criatura. |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad de objeto. |
| `item` | `item` | no | Su pila. |
| `remaining` | `i32` | no | Cuántos se quedan en el suelo. |
| `takes` | `bool` | sí | Si la criatura lo recoge por sí misma. Es falso para algo que dejaría, como una espada peor que la suya o lo que un panda no come. El evento también llega en cada tick para eso, y la criatura recoge el objeto si lo pones en verdadero. |

## mob_effect_end

Un efecto de una criatura o de un soporte para armaduras está a punto de irse: se ha agotado, un comando lo quita o se va con la muerte. Si se cancela, se queda. Uno agotado se queda entonces sin ticks y no hace nada, y el evento vuelve en el siguiente tick hasta que pueda irse. Con una muerte, el evento llega cuando se saca el cuerpo del mundo, y cancelarlo no hace nada. Un efecto que oculta otro más largo de su tipo le cede el sitio sin este evento.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 335 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La criatura o el soporte para armaduras. |
| `effect` | [`handle:registry_entry`](README.md#handles) | no | El efecto. |
| `duration` | `i32` | no | Los ticks que le quedan, 0 si se ha agotado y -1 si es infinito. |
| `amplifier` | `i32` | no | Su amplificador, 0 para el primer nivel. |
| `flags` | `i32` | no | 1 para ambiental, 2 para partículas y 4 para el icono, sumados. |
| `cause` | `str` | no | Por qué se va: `expired`, `command` o `death`. |
| `all` | `bool` | no | Si se van todos sus efectos a la vez, como con una muerte. |
| `gone` | `nbt` | no | Lo que era, si una muerte ya lo ha sacado del mundo: una lista de un compound, con `entity`, `world` y `body`, sus datos guardados. Opcional. |

## mob_effect_give

Un comando está a punto de dar un efecto a una criatura o a un soporte para armaduras. Si se cancela, sus efectos quedan como están. Las pociones, las nubes y las flechas con poción tienen `effect_apply` en su lugar.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 336 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La criatura o el soporte para armaduras. |
| `effect` | [`handle:registry_entry`](README.md#handles) | no | El efecto. |
| `duration` | `i32` | no | Sus ticks, -1 si es infinito. |
| `amplifier` | `i32` | no | Su amplificador, 0 para el primer nivel. |
| `flags` | `i32` | no | 1 para ambiental, 2 para partículas y 4 para el icono, sumados. |
| `cause` | `str` | no | Qué lo da. Por ahora es siempre `command`. |
| `replaces` | `bool` | no | Si cambia lo que tiene la entidad. Falso cuando el efecto que tiene de este tipo es más fuerte o dura más. |
| `current_duration` | `i32` | no | Los ticks que quedan del efecto que tiene de este tipo. Opcional. |
| `current_amplifier` | `i32` | no | El amplificador del efecto que tiene de este tipo. Opcional. |
| `current_flags` | `i32` | no | Las opciones del efecto que tiene de este tipo. Opcional. |
