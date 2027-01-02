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

Un cliente consultó el estado del servidor desde la lista. Cambiar los campos cambia la respuesta.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | net | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | no | La conexión que consultó el estado. |
| `protocol` | `u32` | sí | La versión del protocolo que el cliente dice usar. |
| `motd` | `text` | sí | El mensaje del día. |
| `online` | `i32` | sí | El número de jugadores mostrado. |
| `max_players` | `i32` | sí | El máximo de jugadores mostrado. |
| `version_name` | `str` | sí | El nombre de versión mostrado. |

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

## player_kick

Se está expulsando a un jugador. Cancelar hace que se quede.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `reason` | `text` | sí | El motivo que verá el jugador. |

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

## command_preprocess

Un comando está por ejecutarse: el de un jugador en su región, o el de la consola en la barrera de sincronización. Cambiar el `command` de la consola requiere `console`, y sin ella devuelve `missing_capability`.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que envió el comando. Se omite cuando viene de la consola. Opcional. |
| `command` | `str` | sí | El comando, sin la `/` que teclea un jugador. Uno cambiado para que empiece con `/` solo se ejecuta si el comando de un plugin tiene ese nombre, como `//set`. Si no, se descarta. |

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

## block_place

Un jugador está colocando un bloque. Se dispara antes de que el servidor escriba el bloque o gaste el objeto, así que cancelar deja sin cambios el mundo y la pila que tiene en la mano.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 15 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `pos` | `block_pos` | no | La posición donde se colocó. |
| `state` | `u32` | sí | Su ID de estado de bloque en tiempo de ejecución. |
| `against` | `block_pos` | no | El bloque contra el que se colocó. |

## item_drop

Un jugador está soltando un objeto. Cancelar lo deja donde estaba. Cuando un jugador en creativo suelta algo se crea un objeto nuevo, así que cancelarlo no añade nada a su inventario.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `item` | `item` | sí | La pila que se soltó. |

## item_pickup

Un jugador está a punto de recoger una entidad de objeto.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 17 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad de objeto. |
| `item` | `item` | no | Su pila de objetos. |
| `remaining` | `i32` | no | Cuántos objetos quedarían en el suelo con el inventario que había antes de ejecutar los manejadores. Desde 1.108. |
| `show_pickup` | `bool` | sí | Indica si se envía la animación de recogida a quienes ven el objeto cuando se recoge la pila entera. Empieza en true. Los clientes reproducen con ella el sonido de recogida. Desde 1.108. |

## item_consumed

Un jugador terminó de comer o beber un objeto. Cancelar conserva el objeto y no aplica el efecto.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `item` | `item` | no | La pila de objetos. |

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

## container_close

Un jugador cerró un contenedor.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `inventory` | [`handle:inventory`](README.md#handles) | no | El inventario del contenedor. |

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

## entity_death

Murió una criatura.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 26 | 1.0 | region | no | `core` |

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

## entity_heal

Un jugador o una criatura está a punto de recuperar salud.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 27 | 1.0 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La entidad. |
| `amount` | `f32` | sí | Puntos de salud, finitos y como mínimo 0. |
| `reason` | `str` | no | El motivo: `eating`, `peaceful`, `regen`, `magic` o `wither`. |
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
| `cause` | `str` | no | Cómo se aplicó. Puede ser `drink`, `consume`, `splash`, `cloud` o `arrow`. |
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

## explosion

Una explosión está a punto de romper bloques y dañar entidades. Cancelarla lo detiene todo, también su sonido. Un manejador puede quitar bloques de `blocks`; los que añada se ignoran. Al cambiar `power` se vuelven a calcular los bloques, y entonces `blocks` se ignora. Para mantener las explosiones fuera de un lugar, `world_guards_set` lo hace sin una llamada.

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
| `to` | [`handle:world`](README.md#handles) | no | El mundo al que va. |
| `entry` | `block_pos` | no | El bloque del portal en `from` que inició el viaje. Para un espectador es el bloque en el que hizo clic. Desde 1.115. |
| `gateway_exact` | `bool` | no | Solo para una puerta del End. Indica si usa el bloque exacto del enlace. Opcional. |
| `gateway_link` | `block_pos` | no | El bloque de salida guardado, si existe. La búsqueda puede elegir otro punto de llegada. Opcional. |
| `gateway_destination` | `vec3` | sí | Llegada exacta en el mismo mundo para este viaje. Requiere `world_write`. Opcional. |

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

## chunk_unload

Un chunk está a punto de descargarse.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | no | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | El mundo. |
| `chunk` | [`handle:chunk`](README.md#handles) | no | El chunk. |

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

Un cliente inició sesión y el servidor comprobó el veto, la lista blanca y si quedaban plazas. Si el servidor rechaza el acceso, el evento empieza cancelado con el motivo. Cancelar rechaza el acceso con el motivo. Deshacer la cancelación permite pasar la comprobación que lo rechazó; las demás siguen aplicándose.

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

Un jugador murió, después de que desaparecieran los objetos con maldición de desaparición y antes de que cayera nada. Con `keepInventory` activado (o para un espectador), `drops` está vacío y `xp` es 0. Las otras tablas de botín no están en `drops`.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 53 | 1.0 | region | no | `core` |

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
| `reason` | `str` | no | `dropped` si se lanzó el objeto, `denied` si se rechazó el lanzamiento o `changed` si ya no se cumplen las condiciones previas. |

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

## entity_leash

Un jugador está a punto de atar una entidad a algo nuevo que la sujete: con una rienda usada en una criatura o una barca, al atar lo que lleva a una valla o a otra entidad, o al recuperarlo de una valla. Se dispara una vez por cada entidad, antes de que se gaste una rienda, aparezca un nudo o se suelte la rienda que ya tiene. Al cancelar, esa entidad queda como estaba, y el uso termina ahí si no queda ninguna que atar. No se puede cambiar ningún campo. No se ata nada si un manejador elimina o mueve a una de ellas o a quien la sujetaría, cambia su equipo, o cambia el objeto en la mano, la ranura seleccionada de la barra de acceso rápido, el menú, el mundo, el modo de juego o la posición del jugador. No lo disparan las llamas de un vendedor ambulante, una criatura que se convierte en otra y conserva su rienda, una rienda que se carga con su chunk, los comandos ni lo que hacen los plugins.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 140 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La criatura o la barca que se ata. |
| `holder` | [`handle:entity`](README.md#handles) | no | Lo que la sujetaría: un jugador, una criatura, una barca o el nudo de una valla. No está si la valla aún no tiene nudo. Opcional. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que lo hace. |
| `pos` | `block_pos` | no | La valla, en el mundo de la entidad. No está si no se ata a una. Opcional. |

## entity_unleash

Una entidad está a punto de soltarse de su rienda y quedar libre. Se dispara una vez por cada entidad, antes de que caiga una rienda y de que se gasten las tijeras. Al cancelar sigue atada, salvo con la causa `holder_gone`, en la que no queda nada que la sujete y cancelar no hace nada. Con `distance`, después se tira de ella de vuelta, y solo se dispara otra vez cuando la entidad ha vuelto a estar al alcance. Con `boarding` se dispara en el siguiente tick de la criatura, cuando ya va montada, y al cancelar viaja con la rienda puesta. Si se conservan todas las riendas, las tijeras no se gastan y el dispensador suena como cuando falla, pero un cohete se usa como siempre. No se puede cambiar ningún campo. Cuando lo hace un jugador o un dispensador, no se suelta nada si un manejador elimina o mueve a una de las entidades, cambia su equipo, o cambia el objeto en la mano, la ranura seleccionada de la barra de acceso rápido, el menú, el mundo, el modo de juego o la posición del jugador. No lo disparan una entidad que pasa a estar sujeta por otra cosa, que es `entity_leash`, una que muere, es eliminada, entra en un cubo o una colmena, cambia de mundo o se convierte en otra, los comandos ni lo que hacen los plugins.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 141 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La criatura o la barca atada. |
| `holder` | [`handle:entity`](README.md#handles) | no | Lo que la sujeta: un jugador, una criatura, una barca o el nudo de una valla. No está con la causa `holder_gone`. Opcional. |
| `cause` | [`enum:UnleashCause`](types.md#unleashcause) | no | El motivo. Las versiones posteriores pueden añadir más. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que lo hace. No está si no lo hace un jugador. Opcional. |
| `pos` | `block_pos` | no | El dispensador que la corta, en el mundo de la entidad. Opcional. |

## entity_equip

Una criatura está a punto de llevar un objeto nuevo o de tomarlo en la mano: uno que recoge del suelo, uno que le da un jugador o uno de un dispensador. Se dispara antes de que nada cambie de manos. El mismo objeto con otro desgaste también es uno nuevo. Al cancelar, la criatura queda como estaba. Un objeto en el suelo sigue ahí, y la criatura lo ignora durante 30 segundos. Un jugador conserva el objeto, y un dispensador suena como cuando falla. No se puede cambiar ningún campo. Ocurre lo mismo si un manejador elimina o mueve a la criatura, cambia su equipo, elimina el objeto del suelo, o cambia el objeto en la mano, el inventario, la ranura seleccionada de la barra de acceso rápido, el menú, el mundo, el modo de juego o la posición del jugador. No lo disparan lo que una criatura lleva al aparecer o al cargarse, una cantidad nueva del mismo objeto, lo que se quita, ni lo que una criatura fabrica, mueve o gasta por su cuenta. Tampoco lo que entra en el inventario de un aldeano o un allay, los jugadores, los soportes para armaduras y los maniquíes, los comandos ni lo que hacen los plugins. Un bloque que un jugador da a un cubo de azufre dispara `sulfur_cube_swallow` en su lugar.

| ID | Desde | Ámbitos | Cancelable | Funcionalidad |
| --- | --- | --- | --- | --- |
| 142 | 1.193 | region | sí | `core` |

| Campo | Tipo | Mutable | Descripción |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | La criatura. |
| `slot` | `str` | no | La ranura de equipo, como mainhand o chest. |
| `old` | `item` | no | Lo que hay ahora en la ranura. No está si está vacía. Opcional. |
| `item` | `item` | no | Lo que va a la ranura. |
| `source` | [`enum:EquipSource`](types.md#equipsource) | no | Cómo lo consigue la criatura. Las versiones posteriores pueden añadir más. |
| `player` | [`handle:player`](README.md#handles) | no | El jugador que se lo da. No está si no lo hace un jugador. Opcional. |
| `pos` | `block_pos` | no | El dispensador, en el mundo de la criatura. Opcional. |
