---
title: Tipos
description: Todas las enumeraciones y estructuras de registros de la API de plugins, con sus valores, campos y tamaños.
---

# Tipos

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

## Enumeraciones {#enums}

Las enumeraciones cruzan la ABI como `u32`. Una enumeración de marcas es un conjunto de bits de sus valores.

### LogLevel

La gravedad de una línea de registro.

| Valor | Número | Significado |
| --- | --- | --- |
| `trace` | 0 | Detalles para rastrear un problema. |
| `debug` | 1 | Detalles de depuración. |
| `info` | 2 | Funcionamiento normal. |
| `warn` | 3 | Algo que debería revisar un operador. |
| `error` | 4 | Algo falló. |

### GameMode

El modo de juego de un jugador.

| Valor | Número | Significado |
| --- | --- | --- |
| `survival` | 0 | Modo supervivencia. |
| `creative` | 1 | Modo creativo. |
| `adventure` | 2 | Modo aventura. |
| `spectator` | 3 | Modo espectador. |

### Registry

Los registros en los que se resuelve o se registra un ID con espacio de nombres.

| Valor | Número | Significado |
| --- | --- | --- |
| `block` | 0 | Bloques. |
| `item` | 1 | Objetos. |
| `entity_type` | 2 | Tipos de entidades. |
| `block_entity_type` | 3 | Tipos de entidades de bloque. |
| `fluid` | 4 | Fluidos. |
| `biome` | 5 | Biomas. |
| `dimension_type` | 6 | Tipos de dimensiones. |
| `sound_event` | 7 | Eventos de sonido. |
| `particle_type` | 8 | Tipos de partículas. |
| `mob_effect` | 9 | Efectos de criaturas. |
| `enchantment` | 10 | Encantamientos. |
| `data_component_type` | 11 | Tipos de componentes de datos, con sus códecs de red y NBT. |
| `menu` | 12 | Tipos de menús (pantallas). |
| `recipe_type` | 13 | Tipos de recetas. |
| `recipe_serializer` | 14 | Serializadores de recetas. |
| `command_argument_type` | 15 | Tipos de argumentos de comandos. |
| `damage_type` | 16 | Tipos de daño. |
| `potion` | 17 | Pociones. |
| `attribute` | 18 | Atributos de entidades. |
| `game_event` | 19 | Eventos del juego, como las vibraciones de sculk. |
| `density_function` | 20 | Funciones de densidad de la generación del mundo. |
| `structure` | 21 | Estructuras de la generación del mundo. |
| `loot_table` | 22 | Tablas de botín. |
| `dimension` | 23 | Dimensiones (level stems). |
| `villager_profession` | 24 | Profesiones de aldeanos. |
| `map_decoration_type` | 25 | El aspecto de las marcas en los mapas, para `live_map_mark`. |

### Heightmap

Los tipos de mapas de altura del juego original.

| Valor | Número | Significado |
| --- | --- | --- |
| `world_surface_wg` | 0 | El bloque no vacío más alto durante la generación. |
| `world_surface` | 1 | El bloque más alto que no sea aire. |
| `ocean_floor_wg` | 2 | El bloque más alto que impide el movimiento durante la generación. |
| `ocean_floor` | 3 | El bloque más alto que impide el movimiento. |
| `motion_blocking` | 4 | El bloque más alto que impide el movimiento o contiene un fluido. |
| `motion_blocking_no_leaves` | 5 | Como `motion_blocking`, sin contar las hojas. |

### BlockMirror

La dirección en la que se refleja una selección de bloques antes de girarla.

| Valor | Número | Significado |
| --- | --- | --- |
| `none` | 0 | No se refleja la selección. |
| `left_right` | 1 | Invierte el eje Z e intercambia el norte y el sur. |
| `front_back` | 2 | Invierte el eje X e intercambia el este y el oeste. |
| `upside_down` | 4 | Invierte el eje Y y da la vuelta a cada bloque que puede estar boca abajo. |
| `upside_down_left_right` | 5 | Invierte Y y Z, como `upside_down` y `left_right` juntos. |
| `upside_down_front_back` | 6 | Invierte Y y X, como `upside_down` y `front_back` juntos. |

### BlockRotation

El giro alrededor del eje Y, visto desde arriba.

| Valor | Número | Significado |
| --- | --- | --- |
| `none` | 0 | Sin giro. |
| `clockwise_90` | 1 | Gira 90° en sentido horario, del norte al este. |
| `clockwise_180` | 2 | Gira 180°. |
| `counterclockwise_90` | 3 | Gira 90° en sentido antihorario, del norte al oeste. |

### BlockUpdate

Cómo aplicar un cambio de bloque, según los indicadores de `setBlock` del juego original. Lo habitual es combinar `neighbors` y `clients`. Un conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `neighbors` | 1 | Actualiza los bloques vecinos. |
| `clients` | 2 | Envía el cambio a los clientes. |
| `invisible` | 4 | No vuelve a renderizar en los clientes. |
| `immediate` | 8 | Vuelve a renderizar de inmediato en los clientes. |
| `known_shape` | 16 | Omite las actualizaciones de forma de los bloques vecinos. |
| `suppress_drops` | 32 | El bloque reemplazado no deja caer nada. |
| `move_by_piston` | 64 | Un pistón está moviendo el bloque. |
| `skip_shape_update_on_wire` | 128 | Omite las actualizaciones de forma del cable de redstone alrededor del bloque. |
| `skip_block_entity_sideeffects` | 256 | La entidad de bloque que se retira no ejecuta su lógica de eliminación: un contenedor no deja caer su contenido. |
| `skip_on_place` | 512 | No ejecuta `onPlace` del bloque nuevo. |

### BlockPlaceFlag

Cómo se colocó o se quitó un bloque personalizado, en `moved` de `BlockPlaceCall`. Un conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `piston` | 1 | Lo movió un pistón. |
| `skip_side_effects` | 2 | Para `remove`: se quitó con `skip_block_entity_sideeffects` de `BlockUpdate`, como hacen `/setblock`, `/fill`, `/clone` y los pistones, así que no se suelta lo que guarda su entidad de bloque. |

### Priority

Cuándo se ejecuta un manejador respecto a los demás para el mismo evento o paquete. A igual prioridad, se ejecutan primero las dependencias y luego los plugins por orden de ID.

| Valor | Número | Significado |
| --- | --- | --- |
| `early` | 0 | Se ejecuta primero. Puede cambiar y cancelar el resultado. |
| `normal` | 1 | La prioridad predeterminada. Puede cambiar y cancelar el resultado. |
| `late` | 2 | Después de `normal`. Puede cambiar y cancelar el resultado. |
| `observe` | 3 | Se ejecuta al final y ve el resultado definitivo. No puede cambiarlo. |

### CommandAnswer

Lo que devuelve la llamada a un comando de un plugin cuando no falla.

| Valor | Número | Significado |
| --- | --- | --- |
| `done` | 0 | Se ejecutó, como indica cualquier otro valor de cero o más. |
| `unknown` | 1313820229 | Ese comando no existe para quien lo escribió, que recibe la respuesta del propio servidor a un comando desconocido. Es un número que nadie devuelve por accidente. |

### PermissionDefault

Quién tiene un nodo de permiso si ningún proveedor de permisos indica lo contrario.

| Valor | Número | Significado |
| --- | --- | --- |
| `everyone` | 0 | Todos los jugadores. |
| `op_level_1` | 1 | Operadores de nivel 1 o superior. |
| `op_level_2` | 2 | Operadores de nivel 2 o superior. |
| `op_level_3` | 3 | Operadores de nivel 3 o superior. |
| `op_level_4` | 4 | Operadores de nivel 4. |
| `nobody` | 5 | Nadie hasta que se conceda el permiso. |
| `not_op` | 6 | Todos los jugadores que no son operadores. |

### DataOwner

A qué pertenece un registro almacenado y con qué se desplaza (D36).

| Valor | Número | Significado |
| --- | --- | --- |
| `global` | 0 | La instancia global del plugin. La clave es 0. |
| `player` | 1 | Un jugador, identificado por su identificador y almacenado por UUID. |
| `entity` | 2 | Una entidad, identificada por su identificador y almacenada por UUID. La entidad de un jugador es el jugador. Sus registros guardados se eliminan cuando muere, desaparece por despawn o se descarta, y se conservan cuando se descarga. |
| `chunk` | 3 | Un chunk identificado por su identificador, que se desplaza con las divisiones y fusiones de regiones. |
| `world` | 4 | Un mundo, identificado por su identificador. |

### Lifetime

Cuánto dura un registro almacenado.

| Valor | Número | Significado |
| --- | --- | --- |
| `saved` | 0 | Se guarda junto al mundo al guardar automáticamente y al apagar el servidor, y también en el diario de rescate. |
| `session` | 1 | Se conserva en memoria hasta que se va su jugador, desaparece o se descarga su entidad, se descarga su chunk o su mundo, o se detiene el servidor, y se mantiene durante los reinicios en caliente. |

### TaskOwner

A qué sigue una tarea programada. Al dispararse, se ejecuta en la región en la que esté su dueño.

| Valor | Número | Significado |
| --- | --- | --- |
| `global` | 0 | La instancia global. La clave es 0. |
| `player` | 1 | Un jugador, que se descarta al cerrar sesión. |
| `entity` | 2 | Una entidad; la tarea se descarta cuando la entidad desaparece o se descarga. La entidad de un jugador es el jugador. |
| `chunk` | 3 | Un chunk; la tarea se descarta cuando el chunk se descarga. Una ejecución que toca mientras el chunk no está cargado del todo se omite. |

### MessageTarget

El destino de un mensaje. Los mensajes se entregan en la barrera, en orden ascendente de ID del remitente y luego por orden de envío (D50).

| Valor | Número | Significado |
| --- | --- | --- |
| `global` | 0 | La instancia global del plugin. La clave es 0. |
| `player` | 1 | La región en la que está un jugador. |
| `entity` | 2 | La región en la que está una entidad. El mensaje se descarta si para entonces la entidad ha desaparecido o se ha descargado. |
| `chunk` | 3 | La región que contiene un chunk. El mensaje se descarta si para entonces el chunk no está cargado, salvo que sus flags pidan cargarlo. |

### ProviderMode

Cómo un proveedor reclama un sistema del juego.

| Valor | Número | Significado |
| --- | --- | --- |
| `wrap` | 0 | Envuelve al siguiente proveedor, al que puede llamar con `provider_call_next`. Las envolturas se componen en orden de prioridad. |
| `replace` | 1 | Reemplaza por completo el sistema para su objetivo. Solo un plugin gana por objetivo. Los conflictos quedan en el registro y se notifican a los operadores por el chat. |

### WorldOpenState

Estado de la apertura de un mundo dinámico en la última barrera de tick.

| Valor | Número | Significado |
| --- | --- | --- |
| `pending` | 0 | Todavía no se ha publicado. |
| `ready` | 1 | Publicado y disponible. |
| `failed` | 2 | El mundo no se abrió. |

### VirtualKind

Los tipos de objetos que solo existen en paquetes.

| Valor | Número | Significado |
| --- | --- | --- |
| `fake_block` | 0 | Bloques mostrados en lugar de los reales. |
| `fake_entity` | 1 | Una entidad que solo existe en paquetes, incluidas las entidades de exhibición. |
| `hologram` | 2 | Líneas de texto que flotan en una posición. |
| `boss_bar` | 3 | Una barra de jefe. |
| `scoreboard` | 4 | Un objetivo de barra lateral con puntuaciones configurables, de lista o bajo el nombre, o un equipo con reglas para el espectador, sin modificar el marcador del mundo. |
| `tab_list` | 5 | Una entrada sintética, la cabecera y el pie, o una lista de jugadores ocultos para ese espectador. |
| `dialog` | 6 | Una pantalla de diálogo. |
| `camera` | 7 | Una posición de cámara desde la que ve el jugador. |
| `world_border` | 8 | Un borde del mundo que solo ve ese jugador. |

### FileOp

Lo que hace una operación asíncrona de archivo dentro de la carpeta del plugin.

| Valor | Número | Significado |
| --- | --- | --- |
| `read` | 0 | Lee todo el archivo. |
| `write` | 1 | Reemplaza el archivo de forma atómica. |
| `append` | 2 | Añade datos al final del archivo. |
| `delete` | 3 | Elimina el archivo. |
| `list` | 4 | Enumera los nombres de una carpeta, uno por línea. |
| `entries` | 5 | Enumera lo que hay en una carpeta por nombre, uno por línea: su tamaño en bytes, -1 si es una carpeta, cuándo cambió por última vez en milisegundos desde 1970 y su nombre, separados por un espacio. Los enlaces se omiten. Desde 1.22. |

### PackSource

A partir de qué crea el paquete `resource_pack_publish`.

| Valor | Número | Significado |
| --- | --- | --- |
| `file` | 0 | Un zip terminado en `plugins/<id>/files/`, que se sirve exactamente como está. |
| `folder` | 1 | Una carpeta en `plugins/<id>/files/`, que Calcite comprime. Se omiten los nombres que empiezan por un punto. |
| `zip` | 2 | Los bytes de un zip terminado, que se sirven exactamente como están. |
| `entries` | 3 | Archivos que Calcite comprime: un compuesto NBT sin nombre de cada ruta del paquete, como `assets/minecraft/lang/en_us.json`, a sus bytes en un array de bytes. |
| `bundle` | 4 | Un zip terminado en la carpeta `assets/` del propio plugin, que se sirve exactamente como está: en su archivo `.calcite` o en la carpeta de un plugin que compila el servidor. Un servidor anterior a 1.35 responde `bad_argument`. |

### SocketKind

Los tipos de sockets asíncronos.

| Valor | Número | Significado |
| --- | --- | --- |
| `tcp` | 0 | Una conexión TCP. |
| `udp` | 1 | Un socket UDP. |
| `websocket` | 2 | Una conexión WebSocket. |

### ProtocolState

Los estados de conexión del protocolo.

| Valor | Número | Significado |
| --- | --- | --- |
| `handshake` | 0 | El saludo inicial. |
| `status` | 1 | Consultas de estado. |
| `login` | 2 | Inicio de sesión. |
| `configuration` | 3 | Configuración. |
| `play` | 4 | Juego. |

### Direction

En qué dirección viaja un paquete.

| Valor | Número | Significado |
| --- | --- | --- |
| `serverbound` | 0 | Del cliente al servidor. |
| `clientbound` | 1 | Del servidor al cliente. |

### FrameDirection

Valores de dirección empaquetados en `(target >> 8) & 0xFF` para llamadas `CallKind.frame`.

| Valor | Número | Significado |
| --- | --- | --- |
| `serverbound` | 0 | Del cliente al servidor. |
| `clientbound` | 1 | Del servidor al cliente. |
| `closed` | 2 | La conexión se cerró. La invocación es de solo lectura; las llamadas net mutables devuelven `wrong_phase`. |
| `accepted` | 3 | Inicio de sesión aceptado antes de la configuración o de esperar la confirmación. El ID de paquete es cero. La entrada es el perfil NBT definitivo con `name`, `uuid` (IntArray) y `properties` opcionales. Usa `frame_emit` con `clientbound` para responder; `frame_emit` con `serverbound`, `packet_cancel`, `packet_replace`, `frame_replace`, `connection_protocol_set`, `registry_remap_fallback`, `async_http` y `async_sql` devuelven `wrong_phase`. |

### CallKind

Por qué el host llama a `calcite_v1_on_call` de un plugin. Si hay entrada, se lee con `invocation_input`.

| Valor | Número | Significado |
| --- | --- | --- |
| `event` | 0 | Un evento. El objetivo es su ID. Solo cuando este plugin se suscribe al mismo evento con varias prioridades, los 32 bits altos contienen la prioridad más uno. La entrada es un compuesto NBT con los campos del evento. |
| `command` | 1 | Un comando. El objetivo es su identificador y la entrada son sus argumentos en un compuesto NBT. |
| `task` | 2 | Se ejecutó una tarea. El objetivo es el número de función de retorno indicado en `task_schedule` y la entrada son sus datos capturados. |
| `message` | 3 | Llegó un mensaje. El objetivo es su canal y la entrada es su carga útil. |
| `provider` | 4 | Una operación de proveedor. El objetivo es el identificador del proveedor o, en la operación `goal` de `mob_ai`, el que devolvió `goal_add`. La operación y la entrada siguen la definición de la operación del proveedor. |
| `service` | 5 | Otro plugin llamó a un servicio exportado. El objetivo es el identificador del servicio. La entrada contiene el índice de función como u32 en orden de bytes de menor a mayor, un byte con la longitud del ID del plugin que llama, los bytes de ese ID y la entrada que proporciona el llamante. El servicio verifica el ID del llamante antes de actuar en su nombre. |
| `async` | 6 | Terminó una operación asíncrona. El objetivo es el número de función de retorno. Lee el resultado con `async_result`. |
| `packet` | 7 | Un paquete interceptado. El objetivo es el identificador de la suscripción. Lee el paquete con `packet_read`. |
| `config_task` | 8 | Un paso de una tarea de configuración. El objetivo es el identificador de la tarea. Al empezar, la entrada es la lista de canales del cliente, separada por NUL y posiblemente vacía. Al responder, es el canal como cadena del protocolo seguido de la carga útil. |
| `reload` | 9 | El plugin se recargó en caliente tras ejecutarse correctamente `calcite_v1_on_load` y tomar el control la nueva versión. El objetivo es 0 y la entrada es la versión que se reemplazó, en UTF-8. |
| `rpc` | 10 | Un cliente del servidor de administración llamó a un método registrado con `rpc_register`. El objetivo es el identificador del método y la entrada es el texto JSON de `params` de la solicitud, vacío si no hay parámetros. El resultado se fija con `invocation_output` como texto JSON. Si no se fija, se devuelve `null`. Un estado negativo devuelve el error -32603 con el texto de salida, de hasta 1 KiB, como `data`. Al igual que un fallo de servicio, no se considera un fallo del plugin. Un pánico o un agotamiento del presupuesto devuelve el mismo error sin `data`. |
| `callback` | 11 | Una función de retorno de un bloque, objeto o tipo de entidad personalizado, una de las que indica su `callbacks`, llamada en el plugin que registró el tipo. El destino es el identificador de la entrada de registro del tipo. La entrada es el bit de la función, un `BlockCallback`, `ItemCallback` o `EntityCallback`, como u32 little-endian, seguido de la estructura que indica esa función. Se ejecuta en el hilo de ticks, en la región del bloque o de la entidad, con el presupuesto de tick: `use`, `before_break`, `break` e `interact` cuando actúa el jugador; `tick` y luego `physics` de una entidad al terminar su turno; su `hurt` después de la cadena de combate; y `neighbor`, `place`, `tick` y `random_tick` de un bloque al terminar el paso que los provocó, en el orden en que se provocaron. Puede leer y cambiar los bloques de su región. La respuesta está vacía, o bien es, para `use`, `fall_on`, `before_break`, `interact`, `finish` y `release`, un byte, 1 cuando el plugin se encargó y la lógica de la plantilla no se ejecuta; para `drops`, `pick`, `stacked_on` y `stacked_on_me`, pilas; para `hurt`, un byte, 1 para aceptar el golpe; para `physics`, un `Vec3`; o para `neighbor`, `tick`, `random_tick` y `place`, un retraso de 1 a 72000 ticks como u32 little-endian, que programa un tick en la posición del bloque si este sigue en ese estado. Cualquier otra respuesta es un fallo, y una llamada que falla no hace nada más. |
| `dialog` | 12 | La primera respuesta válida del jugador a un diálogo virtual se envía solo al plugin propietario y se procesa con el presupuesto de cliente. El objetivo es el identificador del objeto virtual. La entrada es un compuesto NBT con `player` (un Long con el identificador del jugador), `button` (un Int, con índice desde cero) y `fields` (un compuesto con los campos del diálogo por nombre: un String no confiable para un cuadro de texto, el ID elegido como String para una elección, 0 o 1 como Byte para una casilla y un Float para un control deslizante). Devuelve un estado, no un paquete. |
| `service_undo` | 13 | Se deshizo una llamada a un servicio que solicitó el aviso. Se entrega al terminar la llamada exterior, en el ámbito de la llamada original, con su identificador de servicio y su entrada. |
| `frame` | 14 | Una trama de protocolo en bruto en una conexión reclamada por este plugin con `connection_translate`, o su aviso de cierre o de inicio de sesión aceptado. `target` empaqueta el estado del protocolo (`target & 0xFF`), `FrameDirection` (`(target >> 8) & 0xFF`: 0 hacia el servidor, 1 hacia el cliente, 2 cerrada, 3 aceptada) y el ID de paquete en red (`target >> 16`, o 0 en `closed` y `accepted`). La entrada (`packet_read` o `invocation_input`) es el cuerpo del paquete sin longitud ni ID, vacío en `closed`, o el perfil NBT definitivo en `accepted`. Usa `packet_cancel` para descartar, `packet_replace` para mantener el mismo ID con otro cuerpo, `frame_replace` para cambiar ID y cuerpo, y `frame_emit` para emitir tramas extra en cualquier dirección (solo `clientbound` en `accepted`). En `closed`, la llamada es de solo lectura. Si una llamada `frame` falla, Calcite falla en modo cerrado y desconecta al cliente. |
| `live` | 15 | Una llamada a la instancia live del plugin. El destino es un `LiveCall` y la entrada es lo que indique esa llamada. |

### LiveCall

Para qué llama el servidor a una instancia live, además de las llamadas que recibe todo plugin.

| Valor | Número | Significado |
| --- | --- | --- |
| `start` | 1 | Los mundos están abiertos. Es la primera llamada de la instancia y vuelve a llegar tras un fallo o una recarga, antes que ninguna otra. Después de una llamada que entró en pánico o se quedó sin tiempo o memoria es una instancia nueva, porque la memoria de la anterior se libera. Después de una que devolvió un estado negativo es la misma instancia con su memoria, que empieza de nuevo: `chunk_load`, `entity_load` y `player_join` vuelven a llegar para todo lo que hay. Lo que una llamada fallida cambió con las funciones `live_*` se queda, y lo que pidió a las demás, también `data_write`, se descarta. Sin entrada. |
| `stop` | 2 | La última llamada de la instancia, después de `save`: el servidor se detiene, antes de su último guardado, o se está recargando el plugin. Si después se rechaza la versión nueva, la anterior continúa y la misma instancia vuelve a recibir `start`. Sin entrada. |
| `level_tick` | 3 | Las entidades de bloque de un mundo han recibido su tick. Entrada: el identificador del mundo como `u64` little-endian. |
| `tick_end` | 4 | Todos los mundos han recibido su tick. Sin entrada. |
| `chunk_load` | 5 | Un chunk con entidades de bloque del plugin está completamente cargado. Entrada: el identificador del mundo como `u64` little-endian, X y Z del chunk como `i32` little-endian y luego, por cada una de esas entidades de bloque, sus X, Y y Z como `i32` little-endian y su estado de bloque como `u32` little-endian. |
| `save` | 6 | El servidor está a punto de guardarlo todo, o lo siguiente es `stop`: escribe lo que haya cambiado. Sin entrada. |
| `chunk_unload` | 7 | Un chunk con entidades de bloque del plugin ya no está completamente cargado: escribe lo que haya cambiado en él. La entrada es como en `chunk_load`. |
| `use_block` | 8 | Un jugador usa un bloque, cualquiera y con cualquier cosa en la mano, antes de que el bloque y lo que sostiene hagan nada. La entrada es `BlockUseCall`. Responde con el byte 1 si está atendido, 2 si el bloque se usa aunque el jugador esté agachado con algo en una mano, caso en el que normalmente solo se usa lo que sostiene, o 0. |
| `item_use_on` | 9 | Un jugador usa uno de los objetos del plugin en un bloque que no lo atendió. La entrada es `BlockUseCall`. Responde con el byte 1 si está atendido, o 0. |
| `item_use` | 10 | Un jugador usa en el aire lo que sostiene. La entrada es `EntityInteractCall`, sin entidad. Responde con el byte 1 si está atendido, o 0. |
| `use_entity` | 11 | Un jugador usa una entidad, cualquiera y con cualquier cosa en la mano, antes de que la entidad haga nada. La entrada es `EntityInteractCall`. Responde con el byte 1 si está atendido, o 0. |
| `attack_block` | 12 | Un jugador empieza a romper un bloque. La entrada es `BlockUseCall`. Responde con el byte 1 si está atendido y el bloque se queda, o 0. |
| `attack_entity` | 13 | Un jugador ataca a una entidad. La entrada es `EntityInteractCall`. Responde con el byte 1 si está atendido y la entidad no recibe daño, o 0. |
| `menu_click` | 14 | Un jugador hizo clic en un menú que abrió `live_menu_open`. La entrada es `LiveMenuCall`. El plugin mueve las pilas y vuelve a enviar el menú. |
| `menu_button` | 15 | Un jugador pulsó un botón de un menú que abrió `live_menu_open`. La entrada es `LiveMenuCall`. |
| `menu_close` | 16 | Un jugador cerró un menú que abrió `live_menu_open`, se fue, murió o se le abrió otro en su lugar. La entrada es `LiveMenuCall`. Llega después de que termine la llamada que lo hizo. |
| `entity_load` | 17 | Una entidad de uno de los tipos del plugin llegó a un mundo, nueva o con su chunk, o ya estaba ahí al empezar la instancia. O bien se escribieron sus datos mientras estaba ahí, por `/data` o por algo que no sean las llamadas live del propio plugin, así que vuelve a leer lo que se guarda con ella. La entrada es `LiveEntityCall`, seguida de un `u32` little-endian: 1 si ya estaba ahí y se escribieron sus datos, y si no 0. Para una que generó una llamada live, llega después de esa llamada. |
| `entity_unload` | 18 | Una entidad de uno de los tipos del plugin dejó un mundo: se guardó su chunk, pasó a otro mundo o desapareció para siempre. La entrada es `LiveEntityCall`, seguida de 1 como `u32` little-endian si desapareció para siempre, y si no 0. Entonces ya es tarde para guardar algo con ella: guarda con `live_entity_keep` lo que deba durar cuando cambie. |
| `living_drops` | 19 | Murió una criatura, antes de que aparezca lo que suelta. Si la mató una llamada live, después de esa llamada. No se pregunta por jugadores ni soportes para armaduras. La entrada es `LiveEntityCall`, el ID del tipo de daño precedido de su longitud como `u32` little-endian y, del mismo modo, cada pila. Responde con nada para dejar lo que suelta como está, o con el byte 1 y luego, del mismo modo, cada pila que suelta en su lugar. |
| `reload` | 20 | Se volvieron a leer los paquetes de datos: las etiquetas, las recetas y lo demás pueden ser distintos. Sin entrada. |
| `player_join` | 21 | Un jugador entró y está en el mundo, o ya estaba ahí al empezar la instancia. Entrada: su identificador como `u64` little-endian. |
| `player_leave` | 22 | Un jugador está a punto de irse, antes de que se guarde: todavía se puede leer y cambiar. Entrada: su identificador como `u64` little-endian. |
| `payload` | 23 | El cliente de un jugador envió una carga útil personalizada por un canal cuyo espacio de nombres es el ID del plugin, esté registrado o no. Entrada: el identificador del jugador como `u64` little-endian, el canal precedido de su longitud como `u32` little-endian y luego los datos de la carga útil. |
| `block_entity_data` | 24 | El servidor puso NBT en una de las entidades de bloque del plugin: `/data`, `/setblock`, `/fill` y `/clone`, una estructura o el objeto con el que se colocó. O bien llegó al mundo sin el `place` de su bloque, con NBT o sin él, ya que `strict` de `/setblock`, `/fill`, `/clone` y `/place template` lo omite. Llega después del `place` del bloque, si lo hay, al terminar el paso que lo hizo. Lo que puso una estructura tiene `calcite:placed`, un byte con valor 1, también en un chunk generado, hasta que `live_block_entity_write` pone otra cosa. De lo que pone el propio plugin con `live_block_entity_write` no se avisa; de lo que pone otro plugin sí, desde la 1.173. Entrada: el identificador del mundo como `u64` little-endian, X, Y y Z como `i32` little-endian y el estado de bloque como `u32` little-endian, seguidos de lo que contiene ahora, tal como lo da `live_block_entity_read`. |
| `container_read` | 25 | Una tolva, una vagoneta con tolva, un soltador o un fabricador quiere meter una pila en uno de los bloques del plugin cuya definición tiene `container`, o sacar una, o la instancia de otro plugin accede al bloque con `live_container` y similares, lo que exige `container_shared`. Entrada: el identificador del mundo como `u64` little-endian, X, Y y Z como `i32` little-endian, el estado de bloque como `u32` little-endian y el lado por el que se accede como `u32` little-endian. Responde con nada si ahora no hay contenedor. Si lo hay, con el byte 1 y luego, por cada ranura que alcanza ese lado, en orden, su número y la longitud de su pila como `u32` little-endian y la pila. Si no indica ningún lado, el lado es 6, que abarca todas las ranuras. |
| `container_may` | 26 | Si una pila puede entrar en una ranura que dio `container_read`, `canPlaceItem` y `canPlaceItemThroughFace`, o sacarse de ella, `canTakeItem` y `canTakeItemThroughFace`. La entrada es como en `container_read`, seguida de la ranura y de 1 para sacar o 0 para meter como `u32` little-endian, y la pila: la que se mete, o toda la de la ranura. Responde con el byte 1 si puede, o 0. A un plugin que responde a `container_fits` solo se le pregunta esto por una pila que se saca. |
| `container_set` | 27 | Una ranura que dio `container_read` contiene ahora otra pila. La entrada es como en `container_read`, seguida de la ranura como `u32` little-endian y la pila. |
| `chunk_watch` | 28 | El cliente de un jugador está a punto de recibir un chunk con entidades de bloque del plugin: escribe con `live_block_entity_write` lo que haya cambiado en ellas desde entonces y el cliente lo recibirá. Entrada: el identificador del jugador como `u64` little-endian, y luego como en `chunk_load`. |
| `block_fit` | 29 | `/setblock` o `/fill` está a punto de colocar uno de los bloques del plugin cuya definición tiene la función de retorno `shape`, o acaba de hacerlo una estructura, `updateFromNeighbourShapes`. Entrada: el identificador del mundo como `u64` little-endian, X, Y y Z como `i32` little-endian y el estado de bloque como `u32` little-endian. Responde con el estado que tiene entre los bloques que lo rodean como `u32` little-endian, o nada para dejarlo. Las propiedades que nombra el comando conservan sus valores. |
| `projectile_hit` | 30 | Un proyectil golpeó un bloque, cualquiera, si alguno de los del plugin tiene la función de retorno `projectile`. Llega al terminar el paso que lo hizo: un objeto lanzado ya no existe entonces y lo que provocó ya ocurrió, aunque no provoca nada si la definición del bloque lo tiene en `absorbs`. Entrada: los identificadores del mundo, del proyectil y de su dueño como `u64` little-endian, el último 0 si no es un jugador de aquí, X, Y y Z del bloque como `i32` little-endian, su estado y el lado como `u32` little-endian, dónde golpeó como tres `f64` little-endian, el tipo del proyectil precedido de su longitud como `u32` little-endian y luego la pila que es un objeto lanzado o una flecha, si la hay. |
| `block_entity_read` | 31 | El servidor está a punto de leer una de las entidades de bloque del plugin: `/data`, `/clone`, `/loot`, `/execute if`, o un jugador que guarda un bloque de estructura, toma el bloque con sus datos o lo copia con F3+I. Escribe con `live_block_entity_write` lo que haya cambiado en ella. Desde la 1.173, también antes del `live_block_entity_read` de otro plugin, que puede llegar en mitad de un tick. Un bloque de estructura que guarda por redstone encuentra lo último que se escribió. La entrada es como en `block_fit`. Sin respuesta. |
| `block_mined` | 32 | Un jugador rompió un bloque, justo después de que `mineBlock` desgastara lo que sostiene y antes de que el bloque suelte nada. Entrada: los identificadores del jugador y del mundo como `u64` little-endian, X, Y y Z como `i32` little-endian, el estado que tenía el bloque como `u32` little-endian, 1 como `u32` little-endian si se llamó a `mineBlock` o 0 en creativo, y luego la pila que tiene ahora en la mano principal. Sin respuesta. |
| `entity_hit` | 33 | El ataque de un jugador alcanzó a una entidad viva, o lo hizo la estocada de una lanza, justo antes de `hurtEnemy` del arma: el daño ya está hecho y el arma aún no se ha desgastado. La mano es la del arma. Un soporte para armaduras no se puede leer ni cambiar durante la llamada. La entrada es `EntityInteractCall`. Sin respuesta. |
| `entity_seen` | 40 | Un jugador empieza a ver una entidad cuyo `live_entity_spawn_data` lo pidió. La entrada es `LiveEntityCall`, seguida del identificador del jugador como `u64` little-endian. Responde con la carga útil que recibe junto con ella, o nada si no recibe más que los paquetes de cualquier entidad. |
| `entity_dismount` | 41 | Un jinete dejó una entidad de uno de los tipos del plugin: por sí mismo, por el plugin o porque se quitó una de las dos. La entrada es `LiveEntityCall` para el vehículo, el identificador del jinete como `u64` little-endian y luego dónde lo pone el servidor, como `Vec3`. Responde con nada, o con un `Vec3` para ponerlo ahí en su lugar, también a un jugador. La respuesta no se usa si para entonces ya no existe el vehículo o el jinete. Si lo provocó una llamada live del plugin, `live_event` puede tomarlo antes de que termine esa llamada, y si no se llama después. |
| `entity_save` | 42 | Una entidad de uno de los tipos del plugin está a punto de guardarse, con su chunk, el mundo, el jugador que la monta o en una estructura, o de pasar a otra dimensión. O bien están a punto de leerse sus datos, por `/data`, `nbt=` en un selector y similares, lo que pregunta como mucho una vez por tick. No se puede hacer una llamada live dentro de otra, así que lo que lee o ejecuta una llamada live es lo último que se guardó. La entrada es `LiveEntityCall`. Responde con lo que se guarda con ella desde ahora, tal como lo toma `live_entity_keep`, o nada para dejarlo como está. |
| `entity_tick` | 43 | Una entidad de un tipo que pidió `live_entity_watch` está a punto de recibir su tick, montada o no. La entrada es `LiveEntityCall`. Sin respuesta. |
| `item_come` | 44 | Una entidad de objeto con uno de los objetos del plugin llegó a un mundo, nueva o con su chunk, donde `live_entity_watch` lo pidió, y ningún cliente la tiene aún: el plugin puede quitarla con `live_entity_remove` y poner ahí una entidad propia. La entrada es `LiveEntityCall`. Sin respuesta. |
| `craft` | 45 | Lo que produce una cuadrícula de fabricación con una receta de uno de los `recipe_serializer` del plugin cuya definición tiene `crafting`, `matches` y `assemble` de `CustomRecipe`: en una mesa de trabajo, en la cuadrícula de un jugador o en un fabricador, antes que las recetas que le siguen en el orden del gestor de recetas. Entrada: el ancho y el alto de la cuadrícula como `u32` little-endian, recortada a lo que contiene como `CraftingInput`, el ID de la receta precedido de su longitud como `u32` little-endian y, del mismo modo, la pila de cada ranura, fila a fila, con cantidad 1. Responde con la pila que produce, o nada si no coincide. La respuesta se conserva para la misma cuadrícula hasta que se vuelven a leer las recetas o la instancia empieza de nuevo, así que no puede depender de nada más. |
| `map_mark_check` | 46 | Se redibujó un mapa que alguien lleva en la mano donde está una de las marcas del plugin, `checkBanners`: el plugin puede cambiarla con `live_map_mark` o quitarla con `live_map_unmark` si ya no está ahí lo que representaba. Llega con la columna de bloques en la que se puso la marca, poco después de que se dibuje, para un mapa que no esté bloqueado y en una dimensión sin techo. Entrada: el identificador del mundo como `u64` little-endian, el ID del mapa como `i32` little-endian, la clave de la marca precedida de su longitud como `u32` little-endian y luego sus datos. Sin respuesta. |
| `container_fits` | 60 | `container_may` para una pila que se quiere meter, preguntado una sola vez para todas las ranuras: en cuáles de las que da `container_read` puede entrar la pila, según `canPlaceItem` y `canPlaceItemThroughFace`. La entrada es como en `container_read`, seguida de la pila. Responde con el byte 1 y luego los números de esas ranuras como `u32` little-endian en cualquier orden, ninguno si no entra en ninguna. Omite una ranura que ahora no tenga sitio para ella, en la que de todos modos no entraría nada: una tolva pregunta esto primero y solo lee el contenedor si hay alguna ranura. Si el bloque no es un contenedor por ese lado, responde solo con el byte 1. A un plugin que responde con nada o con 0 se le pregunta desde entonces `container_may` por cada ranura, hasta que su instancia empiece de nuevo, así que respóndelo para todos los contenedores del plugin o para ninguno. |
| `storage_read` | 61 | La instancia de otro plugin lee con `live_storage_read` el almacenamiento de recursos de un bloque del plugin cuya definición tiene `storage`. Entrada: el identificador del mundo como `u64` little-endian, X, Y y Z como `i32` little-endian, el estado del bloque como `u32` little-endian, el lado como `u32` little-endian (6 si no se indica ninguno) y el tipo de recurso como `u32` little-endian (`StorageKind`). No respondas nada si el bloque no tiene almacenamiento de ese tipo en ese lado; si lo tiene, responde el byte 1 y después cada vista precedida de su longitud como `u32` little-endian: la longitud de su variante como `u32` little-endian, la variante, y su cantidad y capacidad como `i64` little-endian. Una variante está vacía si no hay recurso, y siempre para la energía; en los demás casos es el ID en tiempo de ejecución del recurso como `u32` little-endian seguido, si tiene componentes, de un compuesto NBT binario sin nombre. |
| `storage_move` | 62 | La instancia de otro plugin pone o saca un recurso con `live_storage_move` en un bloque del plugin cuya definición tiene `storage`. Entrada como en `storage_read`, y después la cantidad máxima que se mueve como `i64` little-endian, 1 para sacar o 0 para poner como `u32` little-endian, 1 para solo simular o 0 para mover como `u32` little-endian, y la variante. Solo se mueve el mismo recurso con los mismos componentes. Responde la cantidad movida, o la que se movería, como `i64` little-endian. Al simular no cambies nada. Comprueba primero y escribe al final: quien llama recibe `service_failed` si esta llamada falla, aunque el recurso ya se haya movido. Compara los componentes como NBT y no byte a byte, porque sus claves pueden venir en cualquier orden. Sin componentes no hay compuesto, y uno vacío no es válido. Responde 0 si no se mueve nada: no responder a un movimiento real cuenta como fallo. |
| `storage_slot_move` | 63 | La instancia de otro plugin pone o saca un recurso con `live_storage_slot_move` en una sola ranura o un solo tanque de un bloque del plugin cuya definición tiene `storage`. Entrada como en `storage_move`, con la ranura como `u32` little-endian antes de la variante. Las ranuras se cuentan desde 0 en el orden en que el plugin enumera sus vistas en `storage_read` para el mismo lado, así que incluye también las vacías: una ranura debe conservar su número. Responde solo el byte 0, sin mover nada, si no se puede llegar al almacenamiento por ranuras; si se puede, responde el byte 1 y la cantidad movida, o la que se movería, como `i64` little-endian: 0 para una ranura que no tiene. Lo demás es como en `storage_move`. |
| `item_storage_read` | 64 | La instancia de otro plugin lee con `live_item_storage_read` lo que contiene un objeto del plugin cuya definición tiene `storage`. Entrada: el tipo como `u32` little-endian (`StorageKind`) y después una pila de uno, como en las llamadas live. Responde como en `storage_read`: nada si el objeto no contiene nada de ese tipo; si no, el byte 1 y sus vistas. |
| `item_storage_move` | 65 | La instancia de otro plugin pregunta con `live_item_storage_move` en qué se convierte un objeto del plugin cuya definición tiene `storage` al poner o sacar un recurso. Entrada: el tipo como `u32` little-endian (`StorageKind`), la cantidad máxima como `i64` little-endian, 1 para sacar o 0 para poner como `u32` little-endian, la pila de uno precedida de su longitud como `u32` little-endian y la variante como en `storage_move`. No respondas nada si el objeto no contiene nada de ese tipo; si no, responde el byte 1, la cantidad movida como `i64` little-endian y la pila tal como queda, de uno o vacía. No cambies nada más: quien llama puede descartar la respuesta, y entonces no ha pasado nada. |

### LiveWatch

Lo que pide `live_entity_watch`, bits que se combinan.

| Valor | Número | Significado |
| --- | --- | --- |
| `come` | 1 | `entity_load` y `entity_unload` para ellas, como para las propias del plugin. |
| `tick` | 2 | `entity_tick` antes de cada uno de sus ticks. |
| `items` | 4 | Para `minecraft:item`, y solo: `item_come` para cada una con uno de los objetos del plugin. |

### StorageKind

Lo que contiene un almacenamiento, para `live_storage_read` y `live_storage_move`, y para las llamadas `storage_read` y `storage_move` del propietario.

| Valor | Número | Significado |
| --- | --- | --- |
| `item` | 1 | Objetos: una variante es el ID en tiempo de ejecución del objeto con componentes opcionales, y las cantidades son unidades. |
| `fluid` | 2 | Fluidos: una variante es el ID en tiempo de ejecución del fluido con componentes opcionales, y las cantidades son droplets, 81000 por cubo. |
| `energy` | 3 | Energía: las variantes están vacías, y las cantidades y capacidades son unidades de energía. |

### LiveUpdate

De qué avisa `live_block_update`.

| Valor | Número | Significado |
| --- | --- | --- |
| `neighbors` | 0 | `updateNeighborsAt`: los seis bloques que lo rodean. |
| `neighbors_except` | 1 | `updateNeighborsAtExceptFromFacing`: los bloques que lo rodean menos el de `side`. |
| `comparators` | 2 | `updateNeighbourForOutputSignal`: los comparadores que lo leen. |
| `one` | 3 | `neighborChanged` para el propio bloque. |
| `clients` | 4 | `sendBlockUpdated`: el bloque y su entidad de bloque se envían de nuevo. |
| `shapes` | 5 | `updateNeighbourShapes`: los bloques que lo rodean se ajustan al estado `source` de ahí. |
| `indirect` | 6 | `updateIndirectNeighbourShapes`: los bloques más lejanos a los que llega ahí el estado `source`, como hace el polvo de redstone. |

### LiveSignal

Qué señal de redstone lee `live_signal`.

| Valor | Número | Significado |
| --- | --- | --- |
| `best` | 0 | `getBestNeighborSignal`: la señal más fuerte que le dan los bloques que lo rodean. |
| `from` | 1 | `getSignal`: lo que el bloque de la posición da a un bloque situado al otro lado de él desde `side`. |
| `direct_from` | 2 | `getDirectSignal`, como `from`. |
| `direct_to` | 3 | `getDirectSignalTo`: la señal directa más fuerte que le dan los bloques que lo rodean. |
| `analog` | 4 | `getAnalogOutputSignal`: lo que lee de él un comparador situado en `side`. |

### TranslateFlag

Opciones pasadas a `connection_translate` al reclamar una conexión para traducción de tramas en bruto. Un conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `own_login` | 1 | El plugin controla el intercambio de inicio de sesión en lugar del flujo X25519 de 26.4.1 de Calcite. Calcite reenvía todas las tramas entrantes de login a llamadas `frame` y espera `connection_login_complete` o `connection_disconnect`. |
| `connection_heap` | 2 | Solo para el SDK nativo de Calx. `calcite.abi.connection_frame` conserva el estado en un montón privado por conexión (con un límite de 256 montones de conexión activos en el servidor), limitado por el presupuesto de memoria del plugin. Se libera al cerrar, fallar o descargar el plugin. Los demás entornos devuelven unsupported. |
| `notify_accepted` | 4 | Requiere `own_login`. Solicita un aviso `accepted` tras todos los controles de acceso y la espera por otra conexión. No se envía si se deniega el acceso. |
| `legacy_login` | 8 | Calcite autentica a los clientes traducidos de las versiones estables de 1.8 a 26.3 con el intercambio de claves de cada protocolo. Incompatible con `own_login`. |
| `resume` | 16 | El plugin puede volver a hacerse cargo de la conexión en play tras un reinicio en caliente, así que el jugador sigue conectado. El proceso nuevo vuelve a mostrar a los plugins el handshake del cliente. El que la reclama con esta opción recibe tramas de `play` hacia el cliente que le quitan las barras de jefe y la lista de jugadores, y luego `start_configuration`, la configuración y `login` como con un jugador nuevo. `connection_state_read` le da lo último que guardó en el proceso antiguo el plugin con el mismo ID. Sin esta opción el jugador tiene que volver a entrar. |

### EventFlag

Lo que `event_flags` indica sobre el evento actual. Un conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `cancellable` | 1 | El manejador puede cancelarlo. Sin este bit, `event_cancel` devuelve `denied`. Aun así, un veto de `player_break_check` o `block_break_check` no se puede retirar. |
| `writable` | 2 | El manejador puede cambiar al menos uno de sus campos. `event_set_field` aún puede rechazar otro, como `drops` de `block_break` una vez aparecido algún objeto. |
| `cancelled` | 4 | Está cancelado hasta el momento, como indica `event_cancelled`. |

### ParticleFlag

Cómo muestra `particle_show` una partícula. Un conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `force` | 1 | Como `/particle` con `force`: hasta a 512 bloques, y también a los jugadores que han reducido las partículas. Sin este bit, un cliente no muestra las que están a más de 32 bloques. |

### BlockCallback

Las funciones de retorno de un bloque personalizado, un bit por función según los nombres que indica `callbacks` en su definición. Determinan qué métodos del bloque original gestiona el plugin.

| Valor | Número | Significado |
| --- | --- | --- |
| `neighbor` | 1 | `neighborChanged`: cambió un bloque vecino. Se ejecuta después de la lógica de la plantilla, si el bloque sigue en ese estado. La entrada es `BlockNeighborCall` y, para una instancia live, le sigue el `BlockPos` del cambio. |
| `tick` | 2 | `tick`: se ejecutó un tick programado en esa posición. Se ejecuta después de la lógica de la plantilla. La entrada es `BlockTickCall`. |
| `random_tick` | 4 | `randomTick`: el bloque recibió un tick aleatorio. Sus estados reciben ticks aleatorios. Se ejecuta después de la lógica de la plantilla. La entrada es `BlockTickCall`. |
| `use` | 8 | `useWithoutItem` y `useItemOn`: un jugador usó el bloque. Se ejecuta antes de la lógica de la plantilla. La entrada es `BlockUseCall`. |
| `break` | 16 | `playerDestroy`: un jugador rompió el bloque. Se ejecuta después de la lógica de la plantilla. La entrada es `BlockBreakCall`. |
| `place` | 32 | `onPlace`: se colocó el bloque. Se ejecuta después de la lógica de la plantilla. La entrada es `BlockPlaceCall`. |
| `remove` | 64 | El bloque fue sustituido por otro distinto. La entrada es `BlockPlaceCall`, donde `state` es el estado que tenía y `old` el que hay ahora. Si `moved` contiene `skip_side_effects`, no debe soltar nada de lo que guarda. |
| `shape` | 128 | `updateShape`: un bloque vecino cambió de forma. Se ejecuta después de la lógica de la plantilla. La entrada es `BlockNeighborCall`, donde `source` es el bloque de ahí y `orientation` el lado en el que está: 0 abajo, 1 arriba, 2 norte, 3 sur, 4 oeste, 5 este. |
| `inside` | 256 | `entityInside`: la caja de una entidad entró en el espacio del bloque durante sus movimientos de un tick, sea cual sea la forma del bloque. Una vez por bloque y tick, después del tick de las entidades de su mundo y, para un jugador, después de su propio tick. La entrada es `BlockEntityCall`. |
| `land` | 512 | Una entidad se movió y este es el bloque sobre el que está, `getOnPosLegacy`, haya caído o no: cada movimiento propio mientras está ahí. Después de los mismos ticks que `inside`. La entrada es `BlockEntityCall`. |
| `step_on` | 1024 | `stepOn`: una entidad está de pie sobre el bloque cuando los bloques actúan sobre ella, en cada tick. Después de los mismos ticks que `inside`. La entrada es `BlockEntityCall`. |
| `fall_on` | 2048 | `fallOn`: una entidad cayó sobre el bloque. La entrada es `BlockEntityCall`, donde `amount` es la distancia de la caída. Se pregunta antes de que la caída haga daño, para todo menos los jugadores después de los mismos ticks que `inside`, y una respuesta de 1 evita el daño, en una vagoneta el de sus pasajeros. Si no, `fall_damage` del bloque, o aquello como lo que cuenta según `counts_as`, dice qué queda de la caída. La respuesta no cambia nada para un bloque que cae ni para una vagoneta con dinamita que explota. |
| `projectile` | 4096 | `onProjectileHit`: un proyectil golpeó el bloque. La entrada es `BlockEntityCall`, donde `side` y `at` indican dónde y `by` es el jugador que lo disparó. Puede que el proyectil ya no exista. |
| `minecart` | 8192 | Una vagoneta avanzó por el bloque, si es un raíl: en cada tick, y en el primer raíl de un tick con `minecart_improvements`. Después de los mismos ticks que `inside`. La entrada es `BlockEntityCall`. |
| `neighbor_changed_entity` | 16384 | Cambió lo que un comparador lee del bloque vecino, al norte, sur, oeste o este, como ocurre con las pilas de un contenedor. La entrada es `BlockNeighborCall`, donde `source` es el bloque de ahí, seguida, para una instancia live, de su `BlockPos`. |
| `before_break` | 32768 | `playerWillDestroy`: un jugador está rompiendo el bloque, que sigue ahí junto con su entidad de bloque. La entrada es `BlockBreakCall`. Si la respuesta es 1, el bloque se queda como lo dejó el plugin y no suelta nada, igual que cuando `removeBlock` no cambia nada. |
| `drops` | 65536 | `getDrops`: el bloque está a punto de soltar lo suyo, en lugar de su tabla de botín, si `block_drops` está activado. La entrada es `BlockEntityCall`, donde `entity` es quien lo rompió o 0 y `amount` es el radio de la explosión que lo rompió o 0, seguida de la herramienta, una pila como la toman las funciones live, o nada. Cuando lo rompe un jugador, el bloque y su entidad de bloque siguen ahí. En los demás casos se pregunta al terminar el paso, antes del `remove` del propio bloque. Responde con cada pila que se suelta, precedida de su longitud como `u32` little-endian. Una llamada que falla suelta lo que diga la tabla de botín. Si se toma con `live_event` no se responde: el plugin suelta las pilas por su cuenta. |
| `pick` | 131072 | `getCloneItemStack`: un jugador lo toma con el botón central. La entrada es `BlockEntityCall`, donde `entity` es el jugador y `amount` es 1 si sus datos también van en la pila, y si no 0. Responde con la pila precedida de su longitud como `u32` little-endian, o nada para ninguna. Una llamada que falla da el objeto `picked` del estado o, si no hay, el del propio bloque. |
| `open` | 262144 | `DoorBlock.setOpen`: una criatura o una carga de viento abre o cierra el bloque, si su definición tiene `door`. La entrada es `BlockEntityCall`, donde `entity` es la criatura o 0 y `amount` es 1 para abrir y 0 para cerrar. El plugin coloca el bloque, reproduce su sonido y emite su evento de juego. Sin esta función de retorno solo se cambia su `open`. |

### EntityCallback

Las funciones de retorno de un tipo de entidad personalizado, un bit por función según los nombres de `callbacks` en su definición.

| Valor | Número | Significado |
| --- | --- | --- |
| `tick` | 1 | Su tick, después del de la plantilla. La entrada es `EntityTickCall`. |
| `physics` | 2 | Su movimiento y su física. La entrada es `EntityPhysicsCall`. Se ejecuta después de `tick`; devuelve un `Vec3` para mover la entidad con colisiones o nada para dejarla en su sitio. |
| `collide` | 4 | Su colisión con otras entidades, también las que la montan. La entrada es `EntityCollideCall`. Solo informa de los solapamientos, sin empujar. |
| `interact` | 8 | La interacción de un jugador con la entidad, antes de la lógica de la plantilla. La entrada es `EntityInteractCall`. |
| `hurt` | 16 | El daño que recibe. La entrada es `EntityHurtCall`. Se ejecuta después de la cadena de combate; 1 acepta el golpe y 0 o ninguna respuesta lo ignora. |

### ItemCallback

Las funciones de retorno de un objeto personalizado, un bit por función según los nombres que indica `callbacks` en su definición. Cada una se llama cuando actúa un jugador, y `dispense` al terminar el tick de un dispensador, con el presupuesto de tick.

| Valor | Número | Significado |
| --- | --- | --- |
| `use_tick` | 1 | `onUseTick`: un jugador siguió usándolo durante un tick, antes de que ese tick se descuente de lo que queda. Las partículas y el sonido de un consumible van antes, y una pila con `minecraft:kinetic_weapon` no recibe la llamada. La entrada es `ItemUseCall`. |
| `finish` | 2 | `finishUsingItem`: su uso duró todos sus ticks. La entrada es `ItemUseCall`. Responde 1 si el plugin hizo lo que hace el objeto, y entonces lo que la mano sostiene tras la llamada se queda ahí. Si no, se gasta como diga su `minecraft:consumable`. En ambos casos siguen su enfriamiento y `minecraft:use_remainder`. |
| `release` | 4 | `releaseUsing`: el jugador lo soltó antes de que terminara su uso y sigue sosteniendo el mismo objeto. La entrada es `ItemUseCall`. Responde 1 si hizo algo, y entonces siguen su enfriamiento y `minecraft:use_remainder`. |
| `stacked_on` | 8 | `overrideStackedOnOther`: un jugador hizo clic en una ranura con el objeto en el cursor. La entrada es `ItemClickCall`. Responde con nada para el efecto propio del clic, o con lo que contendrán en su lugar la ranura y luego el cursor, cada uno una pila precedida de su longitud como `u32` little-endian. Un cambio que la ranura no permite no se hace, y el clic no hace nada. |
| `stacked_on_me` | 16 | `overrideOtherStackedOnMe`: un jugador hizo clic en una ranura donde está el objeto, con otra pila o nada en el cursor, y esa pila no tomó el clic. Entrada y respuesta como en `stacked_on`. |
| `dispense` | 32 | `DispenseBehavior.execute`: un dispensador eligió el objeto para soltarlo. La entrada es `ItemDispenseCall`. Responde 1 si se gasta uno de la pila, con el sonido y el humo de un dispensador. Si no, ocurre lo que diga su `minecraft:dispense_behavior`. |

### GoalSelector

A qué selector de objetivos de una criatura se aplica una modificación de objetivos.

| Valor | Número | Significado |
| --- | --- | --- |
| `goals` | 0 | Sus objetivos de comportamiento, `goalSelector`. |
| `targets` | 1 | Sus objetivos de selección de blancos, `targetSelector`. |

### GoalPhase

Lo que el selector de objetivos de una criatura pide a un objetivo del plugin en la operación `goal` de `mob_ai`.

| Valor | Número | Significado |
| --- | --- | --- |
| `can_use` | 0 | Si puede empezar, `canUse`. |
| `can_continue` | 1 | Si puede seguir ejecutándose, `canContinueToUse`. |
| `start` | 2 | Empieza, `start`. |
| `stop` | 3 | Se detiene, `stop`. |
| `tick` | 4 | Se ejecuta en este tick, `tick`. |

### MoveCause

Por qué se movió un jugador. Hoy `player_move_block` solo informa de `walk`.

| Valor | Número | Significado |
| --- | --- | --- |
| `walk` | 0 | El movimiento del propio jugador. |
| `teleport` | 1 | Un teletransporte. |
| `vehicle` | 2 | Un vehículo que monta el jugador. |
| `pushed` | 3 | Por el empuje de una entidad, un pistón o el agua. |

### TeleportRelative

Qué partes del teletransporte son relativas al empezar el evento. Un conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `x` | 1 | Desplazarse con respecto a la coordenada X actual del jugador. |
| `y` | 2 | Desplazarse con respecto a la coordenada Y actual del jugador. |
| `z` | 4 | Desplazarse con respecto a la coordenada Z actual del jugador. |
| `yaw` | 8 | Girar con respecto a la orientación horizontal actual del jugador. |
| `pitch` | 16 | Girar con respecto a la inclinación vertical actual del jugador. |
| `velocity_x` | 32 | Conservar la velocidad en el eje X. |
| `velocity_y` | 64 | Conservar la velocidad en el eje Y. |
| `velocity_z` | 128 | Conservar la velocidad en el eje Z. |
| `rotate_velocity` | 256 | Rotar el vector de velocidad según el cambio de orientación horizontal y vertical antes de conservar sus componentes. |

### TeleportCause

Por qué se teletransporta a un jugador fuera de la reaparición.

| Valor | Número | Significado |
| --- | --- | --- |
| `command` | 0 | Un comando del servidor. |
| `plugin` | 1 | Una llamada de teletransporte de un plugin. |
| `portal` | 2 | Viaje por un portal. |
| `ender_pearl` | 3 | El aterrizaje de una perla de ender. |
| `chorus_fruit` | 4 | Comer una fruta coral. |

### Adoption

Cómo se transfirió al jugador durante un reinicio en caliente.

| Valor | Número | Significado |
| --- | --- | --- |
| `kept` | 0 | Sigue en juego en la misma conexión. |
| `reconfigured` | 1 | Conserva la conexión y vuelve a pasar por la configuración. |
| `transferred` | 2 | Se envía mediante una transferencia y vuelve por una conexión nueva. |

### Hand

Qué mano se usa en una interacción.

| Valor | Número | Significado |
| --- | --- | --- |
| `main` | 0 | La mano principal. |
| `off` | 1 | La mano secundaria. |

### ResourcePackAction

Estado del paquete de recursos comunicado por el cliente.

| Valor | Número | Significado |
| --- | --- | --- |
| `successfully_loaded` | 0 | Se cargó el paquete. |
| `declined` | 1 | Rechazó el paquete. |
| `failed_download` | 2 | Falló la descarga. |
| `accepted` | 3 | Aceptó la oferta. |
| `downloaded` | 4 | Terminó la descarga. |
| `invalid_url` | 5 | La URL no era válida. |
| `failed_reload` | 6 | Falló la carga del paquete descargado. |
| `discarded` | 7 | Descartó el paquete. |

### VirtualInteractAction

Lo que el jugador intentó hacer con una entidad falsa.

| Valor | Número | Significado |
| --- | --- | --- |
| `attack` | 0 | Un ataque. |
| `interact` | 1 | Un uso con cualquiera de las manos. |

### Face

Una cara de un bloque.

| Valor | Número | Significado |
| --- | --- | --- |
| `down` | 0 | -Y. |
| `up` | 1 | +Y. |
| `north` | 2 | -Z. |
| `south` | 3 | +Z. |
| `west` | 4 | -X. |
| `east` | 5 | +X. |

### LootAction

Qué solicita el plugin que reservó el contenedor cuando un jugador lo abre.

| Valor | Número | Significado |
| --- | --- | --- |
| `none` | 0 | Denegar la apertura o retirar una solicitud anterior. |
| `resume` | 1 | Retomar una vista guardada sin volver a generar el botín. |
| `roll` | 2 | Generar el botín para este jugador según la tabla. |

### ClickAction

Lo que hace un clic de inventario, según los tipos de clic del juego original.

| Valor | Número | Significado |
| --- | --- | --- |
| `pickup` | 0 | Recoger o depositar. |
| `quick_move` | 1 | Clic con Mayús. |
| `swap` | 2 | Intercambiar con una ranura de la barra rápida o con la mano secundaria. |
| `clone` | 3 | Clonar con el botón central en modo creativo. |
| `throw` | 4 | Tirar. |
| `quick_craft` | 5 | Arrastrar por varias ranuras. |
| `pickup_all` | 6 | Doble clic para recoger. |

### SpawnReason

Por qué apareció una entidad.

| Valor | Número | Significado |
| --- | --- | --- |
| `natural` | 0 | Aparición natural, incluidos patrullas, phantoms, asedios, gatos y vendedores ambulantes. |
| `spawner` | 1 | Un generador o un generador de pruebas. |
| `spawn_egg` | 2 | Un huevo generador. |
| `breeding` | 3 | Reproducción, eclosión, o un shulker o un allay que crea otro. |
| `command` | 4 | Un comando. |
| `plugin` | 5 | Un plugin. |
| `chunk_generation` | 6 | Generación de chunks, incluidas sus estructuras. |
| `structure` | 7 | Una estructura colocada en el mundo, por ejemplo con `/place`. |
| `conversion` | 8 | La conversión de otra entidad, como al curar a un aldeano zombi. |
| `other` | 9 | Cualquier otro caso, como un objeto soltado, un proyectil, un bloque que cae, un gólem construido o una invasión. |

### OrbSource

La recompensa que creó un orbe de experiencia. Versiones posteriores pueden añadir más.

| Valor | Número | Significado |
| --- | --- | --- |
| `bottle` | 0 | Se rompió una botella de experiencia. |
| `trade` | 1 | Un comerciante recompensó un intercambio. |
| `breeding` | 2 | Se reprodujeron animales. |
| `fishing` | 3 | Un jugador recogió una captura al pescar. |

### WorldgenStage

Las etapas de generación de chunks que un proveedor de generación del mundo puede reemplazar o envolver.

| Valor | Número | Significado |
| --- | --- | --- |
| `structure_starts` | 0 | Coloca los puntos de inicio de estructuras. |
| `biomes` | 1 | Rellena los búferes de biomas. |
| `terrain` | 2 | Rellena los búferes de estados de bloque con el terreno base. |
| `surface_and_carvers` | 3 | Aplica las reglas de superficie combinadas y excava cuevas y cañones. El valor 4 no representa una etapa independiente. |
| `features` | 5 | Coloca elementos del terreno y piezas de estructuras. |
| `initial_mobs` | 6 | Genera las primeras criaturas del chunk. Un envoltorio puede conservar o suprimir la aparición de criaturas de vanilla y añadir entidades, pero no puede inspeccionar ni modificar las criaturas de vanilla. |
| `complete` | 9 | Genera un chunk independiente a partir de aire, con sus biomas y elementos del terreno. Calcite calcula los mapas de altura. Las herramientas omiten la aparición inicial de mobs de vanilla y comparan las entidades que proporciona el generador. Solo en las herramientas del generador. |

### PathType

Cómo interpreta un bloque la búsqueda de caminos, en el mismo orden que `PathType` en el juego original. La penalización predeterminada de cada valor figura entre paréntesis.

| Valor | Número | Significado |
| --- | --- | --- |
| `blocked` | 0 | `BLOCKED`, un bloque que la criatura no puede atravesar (-1). |
| `open` | 1 | `OPEN`, aire o un bloque que la criatura puede atravesar (0). |
| `walkable` | 2 | `WALKABLE`, un bloque abierto sobre uno sólido en el que puede pararse la criatura (0). |
| `walkable_door` | 3 | `WALKABLE_DOOR` (0). |
| `drop_down` | 4 | `DROP_DOWN`, una trampilla, un nenúfar o una foliogota grande (0). |
| `powder_snow` | 5 | `POWDER_SNOW` (-1). |
| `on_top_of_powder_snow` | 6 | `ON_TOP_OF_POWDER_SNOW`, un bloque abierto encima de nieve en polvo (0). |
| `fence` | 7 | `FENCE`, una valla, un muro o una puerta de valla cerrada (-1). |
| `lava` | 8 | `LAVA` (-1). |
| `water` | 9 | `WATER` (8). |
| `water_border` | 10 | `WATER_BORDER`, un bloque abierto junto al agua (8). |
| `rail` | 11 | `RAIL` (0). |
| `unpassable_rail` | 12 | `UNPASSABLE_RAIL` (-1). |
| `fire_in_neighbor` | 13 | `FIRE_IN_NEIGHBOR`, un bloque abierto junto a fuego o lava (8). |
| `fire` | 14 | `FIRE`, fuego, lava, un bloque de magma, un caldero con lava o una hoguera encendida (16). |
| `damaging_in_neighbor` | 15 | `DAMAGING_IN_NEIGHBOR`, un bloque abierto junto a uno que hace daño (8). |
| `damaging` | 16 | `DAMAGING`, un cactus o un arbusto de bayas dulces (-1). |
| `door_open` | 17 | `DOOR_OPEN` (0). |
| `door_wood_closed` | 18 | `DOOR_WOOD_CLOSED`, una puerta cerrada que se puede abrir a mano (-1). |
| `door_iron_closed` | 19 | `DOOR_IRON_CLOSED`, una puerta cerrada que no se puede abrir a mano (-1). |
| `breach` | 20 | `BREACH`, aire sobre el agua por donde puede saltar un delfín (4). |
| `leaves` | 21 | `LEAVES` (-1). |
| `sticky` | 22 | `STICKY`, un bloque de miel (8). |
| `avoid_in_air` | 23 | `AVOID_IN_AIR`, cacao (0). |
| `damage_cautious` | 24 | `DAMAGE_CAUTIOUS`, una rosa del Wither o una espeleotema puntiaguda (0). |
| `on_top_of_drop_down` | 25 | `ON_TOP_OF_DROP_DOWN`, un bloque abierto encima de uno por el que se puede caer (0). |
| `big_mobs_close_to_danger` | 26 | `BIG_MOBS_CLOSE_TO_DANGER` (4). |

### HitCooldown

Cómo actúa un golpe frente al tiempo de espera de daño de la víctima. Es la respuesta a la operación `invulnerability` de `combat`.

| Valor | Número | Significado |
| --- | --- | --- |
| `ignore` | 0 | Ninguno: se descarta el golpe. |
| `excess` | 1 | Solo el daño que supera al del golpe que inició el tiempo de espera, sin empuje, animación de daño ni un nuevo tiempo de espera. |
| `full` | 2 | Aplica todo el daño, con empuje y animación de daño, e inicia un nuevo tiempo de espera. |

### KnockbackKind

Qué empuja a la víctima en la operación `knockback` de `combat`.

| Valor | Número | Significado |
| --- | --- | --- |
| `hurt` | 0 | El empuje causado por el daño en sí, de 0,4 en sentido contrario a su origen o en la trayectoria del proyectil. Una estocada de lanza causa el mismo empuje. |
| `attack` | 1 | El empuje adicional de un ataque cuerpo a cuerpo, provocado por `attack_knockback`, el arma o el esprint del atacante, o por la embestida de una cabra o un nautilo. |
| `sweep` | 2 | El empuje que aplica un ataque de barrido a cada entidad que alcanza. |
| `shield` | 3 | El empuje que recibe un jugador de un golpe que su escudo bloquea en parte. |
| `projectile` | 4 | El empuje de una flecha o un tridente que proviene del arma. |
| `explosion` | 5 | El empuje de una explosión. |

### BlockRuleAction

Lo que hace un bloque en lugar de ejecutar su propio código, la `action` de una `BlockRuleAnswer`.

| Valor | Número | Significado |
| --- | --- | --- |
| `vanilla` | 0 | Se ejecuta el código del propio sistema, como si ningún proveedor lo reclamara. |
| `keep` | 1 | No se ejecuta nada y el bloque queda como está. |
| `set` | 2 | El bloque adopta el estado indicado en la respuesta y no se ejecuta nada más. |

### VirtualMenuPhase

Qué ha ocurrido con un menú virtual en seguimiento.

| Valor | Número | Significado |
| --- | --- | --- |
| `opened` | 0 | El menú se abrió. |
| `click` | 1 | El menú actual recibió un clic que no se canceló. |
| `closed` | 2 | La vista se cerró y ya no es válida. |
| `rejected` | 3 | El menú solicitado no se abrió. |

### VisibilityProfile

Cuánto muestra `hide-ores-raycast` a un jugador, para `player_set_visibility_profile`. Un perfil siempre muestra menos que los ajustes del operador, nunca más. Versiones posteriores pueden añadir otros.

| Valor | Número | Significado |
| --- | --- | --- |
| `ordinary` | 0 | Los ajustes del operador. |
| `strict_rays` | 1 | Las líneas salen de donde están los ojos del jugador, no de donde estarán en breve. |

### WorldFlag

Lo que se cumple en un mundo, como bits de `WorldState.flags`. Un conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `raining` | 1 | Llueve, tal como lo da `weather_change`. Los jugadores ven crecer la lluvia durante unos cinco segundos. |
| `thundering` | 2 | El trueno está activado, tal como lo da `weather_change`. Solo se nota mientras también llueve. |
| `has_weather` | 4 | El mundo puede tener clima. Sin este bit, ni llueve ni truena. |
| `has_clock` | 8 | El mundo tiene un reloj que marca su hora. |
| `fixed_time` | 16 | El tipo del mundo mantiene su cielo a una hora fija, como los del Nether y el End. El reloj del End sigue avanzando. |
| `time_running` | 32 | El reloj avanza: no está en pausa y la regla de juego `advance_time` está activada. `/tick freeze` no cuenta, aunque entonces el reloj esté parado. |
| `hardcore` | 64 | El mundo del servidor es extremo. |
| `pvp` | 128 | Los jugadores pueden hacerse daño entre sí. |
| `spawning` | 256 | Los mobs aparecen por sí solos. |

### WorldStateField

De qué trata un evento `world_state_change`, y por tanto qué contienen su `before` y su `after`. Versiones posteriores pueden añadir más.

| Valor | Número | Significado |
| --- | --- | --- |
| `time` | 0 | `WorldState.time`, movido de otra forma que por el paso del tiempo. |
| `weather` | 1 | Los bits `raining` y `thundering` de `WorldFlag`: 0 despejado, 1 lluvia, 3 tormenta, 2 trueno sin lluvia, que los jugadores ven como despejado. |
| `difficulty` | 2 | `WorldState.difficulty`. |
| `pvp` | 3 | Si los jugadores pueden hacerse daño entre sí, 0 o 1. |
| `spawning` | 4 | Si los mobs aparecen por sí solos, 0 o 1. |
| `time_running` | 5 | Si el reloj avanza, 0 o 1, algo que `/tick freeze` no cambia. |

### StateCause

Qué cambió el estado de un mundo o una regla de juego. Versiones posteriores pueden añadir más.

| Valor | Número | Significado |
| --- | --- | --- |
| `command` | 0 | Un comando, sea quien sea quien lo ejecutó. |
| `sleep` | 1 | Los jugadores durmieron toda la noche. |
| `cycle` | 2 | El propio ciclo del clima. |
| `plugin` | 3 | Una llamada `world_set_*` de un plugin. |
| `client` | 4 | Un operador, desde los menús de su juego. |
| `management` | 5 | El servidor de administración. |
| `test` | 6 | El entorno de una prueba del juego. |

### BlockFlag

Lo que se cumple para un estado de bloque, como los bits de `BlockInfo.flags`. Comprueba los bits que necesites, ya que versiones posteriores pueden añadir otros. Un conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `air` | 1 | Aire, aire de cueva o aire del vacío. |
| `solid` | 2 | Sólido según las reglas del propio juego, sobre todo por el tamaño de su forma de colisión: una losa lo es y una alfombra no. |
| `replaceable` | 4 | Un bloque colocado allí ocupa su lugar, como con la hierba corta y el agua. |
| `liquid` | 8 | Agua, lava o una columna de burbujas. Un bloque anegado no lo es, aunque tenga un `fluid`. |
| `fluid_source` | 16 | El fluido que contiene es una fuente. |
| `full_cube` | 32 | Sus seis caras de colisión coinciden con las de un cubo de un bloque. |
| `opaque` | 64 | Un cubo entero que oculta lo que hay detrás, como la piedra y a diferencia del cristal. |
| `conductor` | 128 | La energía de redstone lo atraviesa. |
| `needs_tool` | 256 | No deja caer nada si no se rompe con la herramienta adecuada. |
| `lava_burns` | 512 | La lava cercana puede prenderle fuego. |
| `random_ticks` | 1024 | Recibe ticks aleatorios, como los cultivos. |
| `collides` | 2048 | Algo puede chocar con él: su forma de colisión no está vacía. |
| `falls` | 4096 | Cae cuando nada lo sostiene, como la arena, un yunque, un andamio y la espeleotema puntiaguda que cuelga. |
| `held_by_block_entity` | 8192 | Solo su entidad de bloque impide que un pistón lo mueva, así que `BlockInfo.push` es `blocked` aunque el bloque en sí se movería, como un cofre. Lo que mueve bloques con sus datos puede llevárselo; la obsidiana o un bloque que dice ser `immoveable`, no. |

### PushReaction

Lo que un pistón le hace a un bloque, para `BlockInfo.push`.

| Valor | Número | Significado |
| --- | --- | --- |
| `moves` | 0 | Lo empuja y tira de él. |
| `pushes` | 1 | Lo empuja y nunca tira de él, como con la terracota esmaltada. |
| `breaks` | 2 | Lo rompe. |
| `blocked` | 3 | No puede moverlo, como con la obsidiana, la piedra base, un pistón extendido y la mayoría de los bloques con entidad de bloque. |

### BlockShapeKind

Cuál de las formas de un bloque da `block_shape`.

| Valor | Número | Significado |
| --- | --- | --- |
| `collision` | 0 | Con lo que chocan las entidades. El agua y la lava no tienen. |
| `outline` | 1 | A lo que apunta un jugador, dibujado alrededor del bloque que mira. |

### SoundSource

Qué ajuste de volumen sigue un sonido.

| Valor | Número | Significado |
| --- | --- | --- |
| `master` | 0 | General. |
| `music` | 1 | Música. |
| `records` | 2 | Tocadiscos y bloques musicales. |
| `weather` | 3 | Clima. |
| `blocks` | 4 | Bloques. |
| `hostile` | 5 | Criaturas hostiles. |
| `neutral` | 6 | Criaturas amistosas. |
| `players` | 7 | Jugadores. |
| `ambient` | 8 | Ambiente. |
| `voice` | 9 | Voz. |
| `ui` | 10 | La interfaz. |

### LiveClip

Con qué forma de un bloque se encuentra una línea, `ClipContext.Block`.

| Valor | Número | Significado |
| --- | --- | --- |
| `collider` | 0 | Su forma de colisión. |
| `outline` | 1 | Su contorno. |
| `visual` | 2 | Su forma visual. |
| `fall_damage` | 3 | Su forma de colisión, o el bloque entero si reinicia las caídas. |

### LiveClipFluid

Con qué fluidos se encuentra una línea, `ClipContext.Fluid`.

| Valor | Número | Significado |
| --- | --- | --- |
| `none` | 0 | Ninguno. |
| `source` | 1 | Fuentes. |
| `any` | 2 | Todos. |
| `water` | 3 | Agua. |

### LiveExplosion

Lo que hace una explosión con los bloques, `Level.ExplosionInteraction`.

| Valor | Número | Significado |
| --- | --- | --- |
| `none` | 0 | Nada. |
| `block` | 1 | Los rompe, como una cama. |
| `mob` | 2 | Los rompe donde pueden las criaturas. |
| `tnt` | 3 | Los rompe, como la dinamita. |
| `trigger` | 4 | Los activa, como una carga de viento. |

### LiveLight

Qué luz lee `live_light`.

| Valor | Número | Significado |
| --- | --- | --- |
| `sky` | 0 | La del cielo, que no es menor de noche. |
| `block` | 1 | La que dan los bloques. |
| `both` | 2 | `getMaxLocalRawBrightness`: la más intensa de las dos, con la del cielo tan oscura como está ahora. |

### LiveEntities

Qué entidades da `live_entities`. Un conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `players` | 1 | Jugadores. |
| `items` | 2 | Entidades de objeto. |
| `living` | 4 | Otras entidades vivas. |
| `own` | 8 | Entidades de los tipos del plugin. |
| `others` | 16 | Las demás. |

### LiveRemove

Cómo quita `live_entity_remove` a una entidad.

| Valor | Número | Significado |
| --- | --- | --- |
| `discard` | 0 | Desaparece, como con `discard`. |
| `kill` | 1 | Muere, como con `kill`, y suelta lo que suelta. |

### LivePlace

Cómo mueve `live_entity_place` a una entidad.

| Valor | Número | Significado |
| --- | --- | --- |
| `set` | 0 | `setPos` y su rotación: los clientes la ven moverse hasta ahí. Para un jugador solo cambia el lado del servidor. |
| `teleport` | 1 | `teleportTo`: los clientes la ven ahí al instante. |

### LiveMover

Lo que mueve a una entidad, `MoverType`.

| Valor | Número | Significado |
| --- | --- | --- |
| `self` | 0 | Ella misma. |
| `player` | 1 | Un jugador. |
| `piston` | 2 | Un pistón. |
| `shulker_box` | 3 | Una caja de shulker. |
| `shulker` | 4 | Un shulker. |

### LiveField

Campo numérico de una entidad. Los indicadores valen 0 o 1. Las distancias se miden en bloques.

| Valor | Número | Significado |
| --- | --- | --- |
| `on_ground` | 0 | Si está en el suelo. |
| `fall_distance` | 1 | Cuánto ha caído, en bloques. |
| `fire_ticks` | 2 | Durante cuántos ticks arde. |
| `no_gravity` | 3 | Si la gravedad no tira de ella. |
| `air` | 4 | Su aire, en ticks. |
| `invulnerable` | 5 | Si no puede recibir daño. |
| `silent` | 6 | Si no hace ruido. |
| `glowing` | 7 | Si brilla. |
| `invisible` | 8 | Si es invisible. |
| `head_yaw` | 9 | El giro horizontal de su cabeza, en grados. Una entidad propia del plugin lo tiene desde que se establece por primera vez, y se envía como el de una entidad viva. No se guarda. |
| `body_yaw` | 10 | El giro horizontal de su cuerpo, en grados. No se envía, porque los clientes lo calculan solos, y no hace nada en una entidad propia del plugin. |
| `health` | 11 | Su salud, en medios corazones. |
| `item_age` | 12 | La edad de una entidad de objeto, en ticks. |
| `pickup_delay` | 13 | Durante cuántos ticks no se puede recoger una entidad de objeto. |
| `portal_cooldown` | 14 | Durante cuántos ticks no puede usar un portal. |
| `exhaustion` | 15 | Lo que se suma al agotamiento de comida de un jugador, del que 4 quitan un punto de saturación o de comida. |
| `no_physics` | 16 | Si atraviesa los bloques. |
| `sneaking` | 17 | Si está agachada. |
| `fire_immune` | 18 | Si el fuego no hace daño a una entidad de objeto, a un jugador o a una entidad propia del plugin. En un jugador y en una entidad propia del plugin no se guarda. |
| `gliding` | 64 | Si una entidad viva planea, con élitros o sin ellos. El servidor detiene en su siguiente tick a un jugador que no puede planear. |
| `closed` | 65 | Si nada puede montarse en ella salvo con `live_entity_ride` con `force` o `/ride`. Las entidades propias del plugin siempre son así. No se guarda. |
| `shaken` | 66 | Un barco o una vagoneta se sacude como al recibir un golpe, con este daño acumulado, que baja 1 por tick: se rompe cuando el siguiente golpe lo hace pasar de 40. |
| `sitting` | 67 | Si un lobo, un gato, un loro o un nautilo está en su postura sentada. Desde la 1.175, también si un zorro o un panda está sentado. |
| `float_ticks` | 68 | Cuántos ticks lleva un jugador flotando en el aire, por sí mismo y sobre lo que dirige: el servidor expulsa a quien flota más de 80. Pon 0 en cada tick para alguien a quien se sostiene. |
| `furnace_fuel` | 69 | El combustible de una vagoneta con horno, en ticks. |
| `step_height` | 70 | El valor base del atributo de altura de paso de una entidad viva, en bloques. Se guarda. |
| `xxa` | 71 | Cómo camina una criatura hacia su izquierda por sí misma, `xxa`, por debajo de 0 hacia su derecha, hasta que decide su siguiente movimiento. |
| `zza` | 72 | Cómo camina una criatura hacia delante por sí misma, `zza`, por debajo de 0 hacia atrás, hasta que decide su siguiente movimiento. |
| `no_action_time` | 73 | Durante cuántos ticks una entidad viva no ha hecho nada: una criatura que pasa de 100 no pasea, y en las demás no tiene efecto. |
| `breathes` | 74 | Cómo respira un jugador: 0 como en vanilla, 1 también bajo el agua, como con respiración acuática, 2 nada en absoluto, como con los ojos bajo el agua, esté donde esté. No se guarda. |
| `unseen` | 75 | Si las criaturas solo ven a un jugador a 2 bloques de distancia como mucho, `getVisibilityPercent` 0. Las que lo persiguen o están enfadadas con él lo dejan en uno de cada 16 de sus ticks. No se guarda. |
| `box_width` | 76 | El ancho de la caja de un jugador, en bloques, en lugar del de su postura, o 0 para volver a él. No se guarda. |
| `box_height` | 77 | La altura de la caja de un jugador, en bloques, en lugar de la de su postura, o 0 para volver a ella. No se guarda. |
| `box_eyes` | 78 | A cuántos bloques sobre los pies están los ojos de un jugador en lugar de los de su postura, o 0 para volver a ella. No se guarda. |
| `heavy` | 79 | Si un jugador bajo el agua cuenta como que no lo está, `isUnderWater`, de modo que camina por ahí y no empieza a nadar. Su respiración y la velocidad a la que excava no dependen de esto. No se guarda. |
| `damage_cooldown` | 80 | Durante cuántos ticks más una entidad viva solo recibe el daño que supere al último, `damageCooldownTime`: cuenta mientras pasa de 10. |
| `needs_sync` | 81 | Si su lugar y movimiento se envían en su próxima actualización, `needsSync`, aunque no le toque todavía. |
| `fishing_max_distance` | 82 | Lo lejos que puede estar este anzuelo de quien lo lanzó, en bloques, más de 0 y hasta 512. Empieza en 32. El nuevo límite se comprueba en el siguiente tick o al recoger el sedal. |
| `air_drag` | 83 | Solo lectura. Fracción de la velocidad vertical que se conserva en el aire, incluido el modificador de resistencia actual de los seres vivos. |
| `default_gravity` | 84 | Solo lectura. Gravedad en bloques por tick al cuadrado, aunque esté desactivada. Incluye los modificadores actuales de los atributos y la gravedad menor de una vagoneta en el agua. |
| `gravity` | 85 | Solo lectura. El mismo número, o 0 mientras la gravedad está desactivada. No incluye efectos como la caída lenta. |
| `interested` | 86 | Si un zorro o un lobo ladea la cabeza. Un zorro con IA y sin un objetivo vivo deja de hacerlo en su siguiente tick. |
| `crouching` | 87 | Si un zorro está agazapado. Con IA y sin un objetivo vivo deja de estarlo en su siguiente tick. |
| `sleeping` | 88 | Si un zorro duerme. Con IA lo despiertan el agua, una tormenta o un objetivo. |
| `pouncing` | 89 | Si un zorro se abalanza sobre una presa. Solo cambia su postura y no lo hace saltar. |
| `faceplanted` | 90 | Si un zorro tiene la cabeza clavada en la nieve. Con IA la saca al cabo de unos 2 segundos. |
| `defending` | 91 | Si un zorro defiende a alguien en quien confía. Termina cuando pierde su objetivo. |
| `rolling` | 92 | Si un panda rueda. Dura 32 ticks y luego termina. |
| `on_back` | 93 | Si un panda está tumbado boca arriba. |
| `sneezing` | 94 | Si un panda está a punto de estornudar. Escribir 0 lo detiene y pone `sneeze_ticks` a 0. |
| `sneeze_ticks` | 95 | Cuántos ticks lleva un panda a punto de estornudar, de 0 a 20. Mientras `sneezing` esté activado, estornuda en el tick posterior al 20. |
| `eating_ticks` | 96 | Cuántos ticks lleva comiendo un panda, de 0 a 32767, o 0 si no come. Si no está sentado o no sostiene nada, deja de comer en su siguiente tick. |
| `unhappy_ticks` | 97 | Durante cuántos ticks más sacude la cabeza un panda, de 0 a 32767. |
| `lying` | 98 | Si un gato está tumbado. |
| `head_up` | 99 | Si un gato está relajado con la cabeza levantada, como justo antes de tumbarse en una cama. |
| `rearing` | 100 | Si un caballo, un burro, una mula, un caballo no muerto o un oso polar está erguido sobre las patas traseras. Un caballo sigue así hasta que escribes 0, alguien lo monta o se encabrita por sí solo. |
| `dashing` | 101 | Si un camello o un nautilo se lanza hacia delante. Escribir 1 inicia el tiempo de espera hasta el siguiente impulso, pero no lo empuja. |
| `dancing` | 102 | Si un allay o un piglin baila. Escribir 0 lo detiene. Con 1, un piglin baila hasta que lo detengas. `live_mob_spot_set` con un tocadiscos hace empezar a un allay. |
| `playing_dead` | 103 | Si un ajolote se hace el muerto. Con IA, escribir 1 dura 200 ticks, como tras un golpe. |
| `shivering` | 104 | Si un lavagante tirita y va más lento. Con IA comprueba de nuevo en cada tick dónde está. |
| `resting` | 105 | Si un murciélago descansa colgado. Con IA echa a volar si no tiene un bloque sólido encima. |
| `sniffer_state` | 106 | Qué hace un sniffer: 0 nada, 1 se deleita, 2 huele, 3 olfatea, 4 busca, 5 cava, 6 se levanta. Al pasar a 1, 2, 3 o 6 se oye. Al cavar suelta una semilla a los 120 ticks. |
| `golem_state` | 107 | Qué hace un gólem de cobre en un cofre: 0 nada, 1 saca un objeto, 2 no encuentra ninguno, 3 guarda uno, 4 no tiene sitio para él. |
| `wet` | 108 | Solo lectura. Si un lobo está mojado, hasta que se sacude el agua. |
| `max_temper` | 109 | Solo lectura. El temperamento más alto que puede tener un caballo, camello o llama de su tipo. Cuanto más se acerca a ese valor, más fácil es que se deje domar. |
| `going_home` | 110 | Solo lectura. Si una tortuga va de camino a su playa natal. |
| `laying_egg` | 111 | Solo lectura. Si una tortuga está cavando para poner sus huevos. |
| `school_size` | 112 | Solo lectura. Cuántos peces hay en el banco que lidera este bacalao, salmón o pez tropical, contándolo a él, o 1. |
| `max_school_size` | 113 | Solo lectura. Cuántos peces de su tipo puede tener un banco. |
| `shearable` | 114 | Solo lectura. Si unas tijeras harían algo ahora con una oveja, un mooshroom, un ciénago, un gólem de nieve, un cubo de azufre o un gólem de cobre. |
| `can_explode` | 115 | Solo lectura. Si un cubo de azufre contiene un bloque que explota y aún no está encendido. |
| `aggressive` | 116 | Si un mob está agresivo, como mientras ataca: un zombi levanta los brazos y un esqueleto apunta. Con IA, su ataque vuelve a cambiarlo. |
| `screaming` | 117 | Si un enderman tiene la boca abierta y grita en lugar de hacer sus sonidos habituales. Con IA cambia al encontrar o perder un objetivo. |
| `stared_at` | 118 | Si un enderman ha notado la mirada de un jugador. Con IA termina cuando pierde su objetivo. |
| `charging` | 119 | Si un vex embiste, un ghast está a punto de disparar, o un piglin o un saqueador carga su ballesta. Activarlo cambia el aspecto del mob y no inicia ningún ataque. |
| `spell` | 120 | El hechizo que muestra un evocador o un ilusionista: 0 ninguno, 1 invocar vex, 2 colmillos, 3 volver roja a una oveja, 4 desaparecer, 5 cegar. No lanza nada. Con IA, el final de su próximo hechizo lo pone a 0. |
| `celebrating` | 121 | Si una bruja, un illager o un devastador celebra, como hacen los asaltantes cuando cae una aldea. |
| `laser` | 122 | Si el láser de un guardián está encendido. Escribir 1 lo dirige al objetivo del guardián, o da `conflict` mientras no tenga ninguno. |
| `portals` | 123 | Si un wither puede atravesar portales. No puede a menos que lo actives, y no se guarda. |
| `drinking_ticks` | 124 | Durante cuántos ticks más bebe una bruja su poción, de 0 a 32767, o 0 mientras no bebe. Escribirlo da `conflict` mientras la bruja no bebe. |
| `laser_ticks` | 125 | Cuántos ticks lleva atacando un guardián, empezando en -10, y -10 mientras no ataca. Su láser se enciende en 0 y golpea en 80, o en 60 si es un guardián anciano. Escribirlo da `conflict` mientras no ataca. |
| `dance_ticks` | 126 | Durante cuántos ticks más baila un piglin. Escribir 0 lo detiene, y con 2147483647 baila hasta que lo detengas. |
| `ticks_outside_raid` | 127 | La cuenta de un asaltante para dejar su incursión, de 0 a 32767. Su incursión la aumenta mientras el asaltante está inactivo fuera de una aldea, y lo deja ir al llegar a 30. |
| `gone_in_peaceful` | 128 | Solo lectura. Si la dificultad pacífica elimina a un mob de su tipo. |
| `moving` | 129 | Solo lectura. Si un guardián está nadando hacia algún sitio. |
| `active` | 130 | Solo lectura. Si un crepitante está activo, como lo está desde que lo mira un jugador cercano. |
| `drinking` | 131 | Solo lectura. Si una bruja está bebiendo una poción, incluido el último tick, cuando la cuenta ya está a cero. |

### LiveSlot

Dónde tiene una pila una entidad.

| Valor | Número | Significado |
| --- | --- | --- |
| `main_hand` | 0 | Su mano principal. |
| `off_hand` | 1 | Su mano secundaria. |
| `feet` | 2 | Sus pies. |
| `legs` | 3 | Sus piernas. |
| `chest` | 4 | Su pecho. |
| `head` | 5 | Su cabeza. |
| `body` | 6 | Su cuerpo, como la armadura de un caballo. |
| `saddle` | 7 | Su silla de montar. |
| `item` | 8 | Un objeto tirado, el de un visualizador o marco, la pila que se recoge de una flecha o un tridente, la de una bola de fuego pequeña o grande o el primer campo `item` de un tipo del plugin. Antes de 1.93, solo el objeto tirado y el tipo del plugin: los demás daban `bad_argument`. |

### LiveActKind

Lo que hace `live_act`.

| Valor | Número | Significado |
| --- | --- | --- |
| `use_item_on` | 0 | Usa el bloque de la posición y luego la pila en él, como un clic derecho. |
| `use_item` | 1 | Usa la pila en el aire. |
| `use_entity` | 2 | Usa la entidad y luego la pila en ella. |
| `attack_entity` | 3 | Golpea a la entidad. |
| `hit_block` | 4 | Empieza a romper el bloque, como un clic izquierdo, sin llegar a romperlo. |
| `break_block` | 5 | Rompe el bloque con la pila, `ServerPlayerGameMode.destroyBlock`. |
| `place_only` | 6 | Usa la pila en el bloque sin usar antes el bloque. |
| `use_block` | 7 | Usa el bloque con la pila, `useItemOn` y luego `useWithoutItem`, y nada más después, esté agachado el jugador o no. |
| `eat` | 8 | Hace que el jugador `entity` coma o beba al instante uno de la pila, `finishUsingItem`. No hace nada con comida que no pueda comer ni con una pila que no sea ni comida ni bebida. Solo se leen `entity` y el tipo de acción, y lo que sobra y no cabe en la pila es para el jugador. |

### LiveMenuInput

Lo que hizo un jugador en un menú del plugin, `ContainerInput`.

| Valor | Número | Significado |
| --- | --- | --- |
| `pickup` | 0 | Hizo clic en una ranura. |
| `quick_move` | 1 | Hizo clic en una ranura con mayúsculas. |
| `swap` | 2 | Pulsó una tecla numérica o la de la mano secundaria sobre una ranura. |
| `clone` | 3 | Hizo clic en una ranura con el botón central. |
| `throw` | 4 | Pulsó la tecla de soltar sobre una ranura. |
| `quick_craft` | 5 | Arrastró sobre ranuras. |
| `pickup_all` | 6 | Hizo doble clic en una ranura. |

### DataFolderKind

Qué es una ruta de la carpeta de datos del plugin.

| Valor | Número | Significado |
| --- | --- | --- |
| `file` | 0 | Un archivo. |
| `folder` | 1 | Una carpeta. |

### SoundCategory

El control de volumen con el que el cliente reproduce un sonido.

| Valor | Número | Significado |
| --- | --- | --- |
| `master` | 0 | Solo el volumen general. |
| `music` | 1 | Música. |
| `record` | 2 | Tocadiscos y bloques musicales. |
| `weather` | 3 | Clima. |
| `block` | 4 | Bloques. |
| `hostile` | 5 | Criaturas hostiles. |
| `neutral` | 6 | Criaturas amistosas. |
| `player` | 7 | Jugadores. |
| `ambient` | 8 | Ambiente y entorno. |
| `voice` | 9 | Voz y diálogo. |
| `ui` | 10 | La interfaz. |

### ProjectilePhase

Qué va a hacer el jugador con el objeto.

| Valor | Número | Significado |
| --- | --- | --- |
| `load` | 0 | Cargar una ballesta. |
| `launch` | 1 | Disparar una salva o lanzar un solo proyectil. |

### FishingHookState

Lo que hace el anzuelo.

| Valor | Número | Significado |
| --- | --- | --- |
| `flying` | 0 | El anzuelo está en vuelo. |
| `hooked` | 1 | El anzuelo se ha enganchado a una entidad. |
| `bobbing` | 2 | El anzuelo está flotando. |

### LiveRaidStatus

En qué ha quedado la incursión de un asaltante.

| Valor | Número | Significado |
| --- | --- | --- |
| `none` | 0 | No participa en ninguna incursión. |
| `ongoing` | 1 | Sigue en curso. |
| `victory` | 2 | Ganaron los jugadores. |
| `loss` | 3 | Ganaron los asaltantes. |
| `stopped` | 4 | Se canceló. |

### QuitCause

Por qué se fue un jugador.

| Valor | Número | Significado |
| --- | --- | --- |
| `disconnected` | 0 | El otro extremo cerró la conexión o se desconoce la causa exacta. |
| `kicked` | 1 | Una expulsión, un bloqueo o la exclusión de la lista de admitidos puso fin a la sesión. |
| `timed_out` | 2 | Se agotó el tiempo de espera de lectura o de respuesta a un keep-alive. |
| `fault` | 3 | Falló la lectura, el procesamiento o la codificación de un paquete. |
| `server` | 4 | El servidor terminó la sesión por otro motivo, como el envío de demasiados mensajes. |
| `transferred` | 5 | La pasarela liberó al jugador para pasar a otro servidor. |
| `replaced` | 6 | La misma cuenta volvió a iniciar sesión, aquí o en otro servidor de la red. |
| `idle` | 7 | El jugador estuvo inactivo más tiempo del que permite el servidor. |

### FishingHookProgress

Un cambio mientras el anzuelo flota en el agua. Versiones posteriores pueden añadir más.

| Valor | Número | Significado |
| --- | --- | --- |
| `lured` | 0 | Un pez comienza a acercarse al anzuelo. |
| `bite` | 1 | Un pez pica. El jugador puede recoger el sedal. |
| `missed` | 2 | El pez escapó antes de que el jugador recogiera el sedal. |

### HealSource

Qué restaura la salud en `entity_heal`. Versiones posteriores pueden añadir más.

| Valor | Número | Significado |
| --- | --- | --- |
| `regeneration` | 0 | El efecto de regeneración cura a la entidad. |
| `passive` | 1 | Una criatura recupera salud por sí sola. |
| `wither_spawn` | 2 | Un wither se cura al aparecer. |
| `instant_effect` | 3 | Un efecto instantáneo restaura la salud. |
| `peaceful` | 4 | Un jugador recupera salud gracias a la dificultad pacífica. |
| `food` | 5 | Un jugador se cura gracias a la comida o la saturación. |
| `interaction` | 6 | Un jugador alimenta o repara a una criatura. |
| `wither_skull` | 7 | Una calavera de wither mata a una entidad y cura a quien la disparó. |

### LiveExplodeFlag

De qué se componen los `flags` de `live_explode_with_source`. Las versiones posteriores pueden añadir más.

| Valor | Número | Significado |
| --- | --- | --- |
| `include_source` | 1 | La explosión también puede dañar y empujar a la entidad que la causó. Se aplican las protecciones habituales. |
| `require_owner` | 2 | Atribuye el daño de la TNT activada o de un proyectil a su propietario cargado en el mismo mundo. Si falta el propietario, impide la explosión. |

### PauseHold

Los dos valores especiales de `ticks` en `server_pause_hold`.

| Valor | Número | Significado |
| --- | --- | --- |
| `release` | 0 | Retira la petición de este plugin. |
| `until_released` | 4294967295 | Se mantiene hasta que el plugin la retire. |

### NetPayloadKind

Motivo de la llamada de red. Las versiones posteriores pueden añadir más casos, pero una entrada que ya tiene uno de ellos lo conserva.

| Valor | Número | Significado |
| --- | --- | --- |
| `task_start` | 1 | Empieza una tarea de configuración. La entrada enumera los canales anunciados por el cliente, separados por bytes NUL. |
| `task_reply` | 2 | Una tarea de configuración recibe el canal como cadena del protocolo seguida de los datos. |
| `login_declined` | 3 | El cliente rechazó una consulta de inicio de sesión. La entrada está vacía. |
| `login_reply` | 4 | El cliente respondió a una consulta de inicio de sesión. La respuesta puede estar vacía. |
| `config_payload` | 5 | Un canal recibió datos durante la configuración fuera de la tarea en curso de su propietario. |
| `play_payload` | 6 | Un canal recibió datos durante el juego. |

### SoundFlag

De qué se compone `flags` de `SoundOptions`. Un conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `seed` | 1 | Usa `seed`, incluido el cero. |
| `inline` | 2 | Envía la definición completa, incluso si el cliente conoce el sonido por un ID. |
| `range` | 4 | Usa `range`. Requiere `inline`. |

### StatisticEdit

Cambio directo de una estadística de un jugador.

| Valor | Número | Significado |
| --- | --- | --- |
| `set` | 1 | Sustituye el contador por un valor no negativo. |
| `increase` | 2 | Suma una cantidad positiva. |
| `decrease` | 3 | Resta una cantidad positiva. |

### LootAdd

De qué se compone `flags` en `loot_table_add`. Un conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `data_packs` | 1 | Añade los grupos también donde la tabla viene de uno de los paquetes de datos del mundo. |

### LiveMobLink

Otra entidad a la que un mob está unido o a la que persigue, para `live_mob_link`.

| Valor | Número | Significado |
| --- | --- | --- |
| `tongue_target` | 0 | A qué apunta la lengua de una rana. |
| `caravan_head` | 1 | La llama a la que sigue esta llama. |
| `caravan_tail` | 2 | Solo lectura. La llama que sigue a esta llama. |
| `school_leader` | 3 | Solo lectura. El pez al que sigue este bacalao, salmón o pez tropical. |
| `target` | 4 | Solo lectura. A quién persigue un mob. |
| `wololo_target` | 5 | La oveja que un evocador vuelve roja con su hechizo. |
| `head_target` | 6 | A quién persigue la cabeza central de un wither. Con IA, su siguiente tick la devuelve al objetivo propio del wither. |
| `left_head_target` | 7 | A quién persigue la cabeza izquierda de un wither. Con IA, la cabeza le dispara mientras esté a la vista y a 30 bloques como máximo, y si no lo deja. |
| `right_head_target` | 8 | Lo mismo para la cabeza derecha de un wither. |

### LiveMobSpot

Un bloque que un mob tiene en mente, para `live_mob_spot`.

| Valor | Número | Significado |
| --- | --- | --- |
| `jukebox` | 0 | El tocadiscos con el que baila un allay. |
| `flight` | 1 | El bloque hacia el que vuela un murciélago. A menudo elige otro por sí solo. |
| `treasure` | 2 | El tesoro al que guía un delfín. Cuando le dan de comer y se pone en marcha, busca uno nuevo. |

### LiveRaidCount

Qué cambia `live_raid_set` de una incursión.

| Valor | Número | Significado |
| --- | --- | --- |
| `omen` | 0 | Su nivel de presagio, de 0 a 5. Por encima de 1 tiene una oleada extra y, cuando esta ya ha llegado, el nivel sigue por encima de 1. |
| `waves` | 1 | Cuántas oleadas tiene antes de la extra, de 1 a 32767 y no menos de las que ya han llegado. Una oleada posterior a la séptima tiene pocos asaltantes o ninguno, igual que la extra que venga después. |

### BlockCheck

Cómo quedaría un estado de bloque en una posición, como los bits de `block_check`. Comprueba solo los bits que necesites, ya que otras versiones pueden añadir más. Un conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `survives` | 1 | Puede quedarse ahí, como una antorcha sobre piedra. No cuenta que haya otra cosa en ese lugar. |
| `suffocates` | 2 | Quien tenga la cabeza dentro se asfixia. Una caja de shulker tiene que estar cerrada. |

### RecipeStation

Qué recetas probar con `live_station_preview`.

| Valor | Número | Significado |
| --- | --- | --- |
| `furnace` | 0 | Fundición en un horno. |
| `blast_furnace` | 1 | Fundición en un alto horno. |
| `smoker` | 2 | Ahumado en un ahumador. |
| `campfire` | 3 | Cocción en una hoguera. |
| `stonecutter` | 4 | Todas las recetas de corte de piedra que coincidan, en el orden del menú. |
| `smithing` | 5 | La primera receta de transformación o de adorno de armadura que coincida en la mesa de herrería. |
| `brewing` | 6 | La primera receta de pociones que coincida con el frasco y el reactivo. |

### FishingHookTimer

La cuenta atrás de un anzuelo que flota. Solo corre una a la vez, y solo mientras el anzuelo está en el agua.

| Valor | Número | Significado |
| --- | --- | --- |
| `none` | 0 | No corre ninguna cuenta atrás. Un anzuelo que flota recibe su siguiente espera en su próximo tick en el agua. |
| `wait` | 1 | Hasta que un pez empieza a acercarse. |
| `approach` | 2 | Hasta que pica el pez que se acerca. |
| `bite` | 3 | Hasta que el pez se escapa. Mientras tanto, el pescador puede recogerlo. |

### PlayerView

Lo que se cuenta al cliente de un jugador sobre otro jugador o una entidad, para `player_set_view`. Las versiones posteriores pueden añadir más valores.

| Valor | Número | Significado |
| --- | --- | --- |
| `shown` | 0 | Como sin el plugin. |
| `unlisted` | 1 | Un jugador que no está en la lista Tab, pero que se sigue viendo en el mundo. |
| `hidden` | 2 | No se muestra en absoluto. Un jugador tampoco está en la lista Tab ni en la barra localizadora. |
| `hidden_unlisted` | 3 | Oculto y además fuera de la lista de jugadores. Solo para jugadores. |

## Disposiciones {#layouts}

Las disposiciones son registros fijos little-endian, iguales en C, Calx y WASM. Los desplazamientos y tamaños se expresan en bytes.

### Uuid

Un UUID en dos mitades, como lo almacena `UUID` de Java. 16 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `most` | `u64` | 0 | Los 64 bits más significativos. |
| `least` | `u64` | 8 | Los 64 bits menos significativos. |

### BlockPos

Una posición de bloque. 12 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `x` | `i32` | 0 | Coordenada X. |
| `y` | `i32` | 4 | Coordenada Y. |
| `z` | `i32` | 8 | Coordenada Z. |

### Vec3

Una posición o un vector. 24 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | Coordenada X. |
| `y` | `f64` | 8 | Coordenada Y. |
| `z` | `f64` | 16 | Coordenada Z. |

### Location

Un mundo, una posición y una rotación. 40 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | El identificador del mundo. |
| `x` | `f64` | 8 | Coordenada X. |
| `y` | `f64` | 16 | Coordenada Y. |
| `z` | `f64` | 24 | Coordenada Z. |
| `yaw` | `f32` | 32 | Ángulo de giro horizontal, en grados. |
| `pitch` | `f32` | 36 | Ángulo de inclinación vertical, en grados. |

### BlockBox

Un volumen rectangular de bloques que incluye ambas esquinas. Los búferes de bloques en lote contienen un estado `u32` por bloque, en orden Y, Z y X. 24 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `min_x` | `i32` | 0 | El valor mínimo de X. |
| `min_y` | `i32` | 4 | El valor mínimo de Y. |
| `min_z` | `i32` | 8 | El valor mínimo de Z. |
| `max_x` | `i32` | 12 | El valor máximo de X. |
| `max_y` | `i32` | 16 | El valor máximo de Y. |
| `max_z` | `i32` | 20 | El valor máximo de Z. |

### EntitySnapshot

Una entidad tal como estaba en el momento de la llamada. 96 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | El identificador de la entidad. |
| `kind` | `u64` | 8 | El identificador `registry_entry` del tipo de entidad. |
| `uuid_most` | `u64` | 16 | La mitad más significativa del UUID de la entidad. |
| `uuid_least` | `u64` | 24 | La mitad menos significativa del UUID de la entidad. |
| `x` | `f64` | 32 | Coordenada X. |
| `y` | `f64` | 40 | Coordenada Y. |
| `z` | `f64` | 48 | Coordenada Z. |
| `vx` | `f64` | 56 | Velocidad en X, en bloques por tick. |
| `vy` | `f64` | 64 | Velocidad en Y, en bloques por tick. |
| `vz` | `f64` | 72 | Velocidad en Z, en bloques por tick. |
| `yaw` | `f32` | 80 | Ángulo de giro horizontal, en grados. |
| `pitch` | `f32` | 84 | Ángulo de inclinación vertical, en grados. |
| `health` | `f32` | 88 | Salud, o 0 si no es una entidad viva. |
| `flags` | `u32` | 92 | Bits: 1 en el suelo, 2 agachado, 4 esprintando, 8 en llamas, 16 invisible, 32 brillando, 64 entidad viva, 128 jugador. |

### PlayerInfo

Un jugador en el directorio al comienzo del tick. 88 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | El identificador del jugador. |
| `world` | `u64` | 8 | El mundo en el que está el jugador. |
| `uuid_most` | `u64` | 16 | La mitad más significativa del UUID del jugador. |
| `uuid_least` | `u64` | 24 | La mitad menos significativa del UUID del jugador. |
| `x` | `f64` | 32 | Coordenada X. |
| `y` | `f64` | 40 | Coordenada Y. |
| `z` | `f64` | 48 | Coordenada Z. |
| `game_mode` | `u32` | 56 | El `GameMode` del jugador. |
| `ping_ms` | `u32` | 60 | La latencia del jugador en milisegundos. |
| `name_len` | `u32` | 64 | Cuántos bytes de `name` se usan. |
| `name` | `u8[16]` | 68 | Vacío si el nombre no cabe en 16 bytes ASCII. Usa `player_name` para obtener el nombre completo. |
| `reserved` | `u32` | 84 | Cero. |

### ChunkSection

Una sección de chunk de 16×16×16 transferida en bloque: los ID de estado de bloque en tiempo de ejecución y los índices de bioma cruzan la ABI una vez por sección. 16648 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `states` | `u32[4096]` | 0 | ID de estado de bloque, en el índice `(y * 16 + z) * 16 + x`. |
| `biomes` | `u32[64]` | 16384 | ID de bioma en tiempo de ejecución para cada celda de 4×4×4, en el índice `(y * 4 + z) * 4 + x`. |
| `non_air` | `u32` | 16640 | Cuántos estados no son aire. El host los vuelve a contar al escribir. |
| `reserved` | `u32` | 16644 | Cero. |

### StageInfo

La etapa del chunk que procesa una llamada de generación del mundo. 40 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | El identificador del mundo. |
| `dimension` | `u64` | 8 | El identificador `registry_entry` del tipo de dimensión. |
| `chunk_x` | `i32` | 16 | La coordenada X del chunk. |
| `chunk_z` | `i32` | 20 | La coordenada Z del chunk. |
| `min_y` | `i32` | 24 | La coordenada Y de bloque más baja del mundo. |
| `height` | `i32` | 28 | La altura del mundo en bloques. |
| `stage` | `u32` | 32 | El valor de `WorldgenStage`. |
| `reserved` | `u32` | 36 | Cero. |

### Abilities

Las habilidades de un jugador, tal como las almacena el juego original y las envía en el paquete de habilidades. 12 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bits: 1 invulnerable, 2 en vuelo, 4 puede volar, 8 construye al instante (modo creativo). |
| `fly_speed` | `f32` | 4 | Velocidad de vuelo; el valor predeterminado del juego original es 0,05. |
| `walk_speed` | `f32` | 8 | Velocidad al caminar; el valor predeterminado del juego original es 0,1. |

### BlockTickCall

Los datos de `tick` o `random_tick` de un bloque personalizado, tras los 4 bytes del bit de la función de retorno, o la entrada de la operación `random_tick` del proveedor, tras el ID de la operación. 24 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | El identificador del mundo. |
| `x` | `i32` | 8 | Coordenada X. |
| `y` | `i32` | 12 | Coordenada Y. |
| `z` | `i32` | 16 | Coordenada Z. |
| `state` | `u32` | 20 | El ID de estado de bloque en tiempo de ejecución. |

### BlockNeighborCall

La función de retorno `neighbor` de un bloque personalizado, después de los 4 bytes que codifican el bit de la función. 40 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | El identificador del mundo. |
| `x` | `i32` | 8 | Coordenada X. |
| `y` | `i32` | 12 | Coordenada Y. |
| `z` | `i32` | 16 | Coordenada Z. |
| `state` | `u32` | 20 | El ID de estado de bloque en tiempo de ejecución. |
| `source` | `u64` | 24 | El identificador `registry_entry` del bloque que cambió, tal como lo recibe `neighborChanged` en el juego original. |
| `moved` | `u32` | 32 | 1 si lo movió un pistón, y 0 en otro caso. |
| `orientation` | `u32` | 36 | El índice `getIndex` de la `Orientation` del juego original que acompaña a la actualización, de 0 a 47 si el mundo tiene `redstone_experiments`. Si no, 4294967295, el máximo de `u32`. |

### BlockEntityCall

Lo que una entidad le hizo a un bloque personalizado, después del bit de 4 bytes de la función de retorno. 80 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | El identificador del mundo. |
| `x` | `i32` | 8 | Coordenada X. |
| `y` | `i32` | 12 | Coordenada Y. |
| `z` | `i32` | 16 | Coordenada Z. |
| `state` | `u32` | 20 | El ID de estado de bloque en tiempo de ejecución. |
| `entity` | `u64` | 24 | El identificador de la entidad, también la de un jugador. |
| `by` | `u64` | 32 | El identificador del jugador que es la entidad, o que está detrás de ella, o 0. |
| `side` | `u32` | 40 | El lado con el que se topó: 0 abajo, 1 arriba, 2 norte, 3 sur, 4 oeste, 5 este. |
| `reserved` | `u32` | 44 | Cero. |
| `amount` | `f64` | 48 | Cuánto, según la función de retorno. |
| `at_x` | `f64` | 56 | Dónde estaba la entidad, o dónde golpeó, X. |
| `at_y` | `f64` | 64 | Dónde estaba la entidad, o dónde golpeó, Y. |
| `at_z` | `f64` | 72 | Dónde estaba la entidad, o dónde golpeó, Z. |

### ItemUseCall

El uso de un objeto personalizado, después del bit de 4 bytes de la función de retorno. Le sigue la pila en uso, como la toman las funciones live. 32 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | El identificador del mundo. |
| `player` | `u64` | 8 | El identificador del jugador. |
| `hand` | `u32` | 16 | 0 para la mano principal y 1 para la secundaria. |
| `remaining` | `i32` | 20 | Cuántos ticks de uso quedan. |
| `duration` | `i32` | 24 | Cuántos ticks dura el uso. |
| `reserved` | `u32` | 28 | Cero. |

### ItemClickCall

Un clic en un menú por el que se pregunta a un objeto personalizado, después del bit de 4 bytes de la función de retorno. Le siguen lo que contiene la ranura y después lo que lleva el cursor, cada uno una pila precedida de su longitud como `u32` little-endian. 32 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | El identificador del mundo. |
| `player` | `u64` | 8 | El identificador del jugador. |
| `slot` | `u32` | 16 | La ranura del menú en la que se hizo clic. |
| `button` | `u32` | 20 | 0 para el botón principal, 1 para el secundario. |
| `changeable` | `u32` | 24 | 1 si el jugador puede sacar lo que hay en la ranura y volver a ponerlo, `allowModification`; si no, 0. |
| `reserved` | `u32` | 28 | Cero. |

### ItemDispenseCall

Un dispensador a punto de soltar un objeto personalizado, después del bit de 4 bytes de la función de retorno. Le sigue la pila completa de su ranura. 32 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | El identificador del mundo. |
| `x` | `i32` | 8 | La X del dispensador. |
| `y` | `i32` | 12 | La Y del dispensador. |
| `z` | `i32` | 16 | La Z del dispensador. |
| `side` | `u32` | 20 | El lado al que mira, en el orden de `Direction`. |
| `slot` | `u32` | 24 | La ranura del dispensador. |
| `reserved` | `u32` | 28 | Cero. |

### BlockUseCall

La función de retorno `use` de un bloque personalizado, después de los 4 bytes que codifican el bit de la función. 72 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | El identificador del mundo. |
| `x` | `i32` | 8 | Coordenada X. |
| `y` | `i32` | 12 | Coordenada Y. |
| `z` | `i32` | 16 | Coordenada Z. |
| `state` | `u32` | 20 | El ID de estado de bloque en tiempo de ejecución. |
| `player` | `u64` | 24 | El identificador del jugador. |
| `hand` | `u32` | 32 | 0 para la mano principal y 1 para la secundaria. |
| `face` | `u32` | 36 | La cara pulsada: 0 abajo, 1 arriba, 2 norte, 3 sur, 4 oeste, 5 este. |
| `flags` | `u32` | 40 | Bits: 1 agachado, 2 lleva un objeto en esa mano. |
| `reserved` | `u32` | 44 | Cero. |
| `hit_x` | `f64` | 48 | Coordenada X del punto donde impactó el clic. |
| `hit_y` | `f64` | 56 | Coordenada Y del punto donde impactó el clic. |
| `hit_z` | `f64` | 64 | Coordenada Z del punto donde impactó el clic. |

### BlockBreakCall

La función de retorno `break` de un bloque personalizado, después de los 4 bytes que codifican el bit de la función. 32 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | El identificador del mundo. |
| `x` | `i32` | 8 | Coordenada X. |
| `y` | `i32` | 12 | Coordenada Y. |
| `z` | `i32` | 16 | Coordenada Z. |
| `state` | `u32` | 20 | El ID de estado de bloque en tiempo de ejecución que tenía. |
| `player` | `u64` | 24 | El identificador del jugador. |

### BlockPlaceCall

La función de retorno `place` de un bloque personalizado, después de los 4 bytes que codifican el bit de la función. 32 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | El identificador del mundo. |
| `x` | `i32` | 8 | Coordenada X. |
| `y` | `i32` | 12 | Coordenada Y. |
| `z` | `i32` | 16 | Coordenada Z. |
| `state` | `u32` | 20 | El ID de estado de bloque en tiempo de ejecución. |
| `old` | `u32` | 24 | El ID de estado de bloque en tiempo de ejecución que reemplazó. |
| `moved` | `u32` | 28 | Cómo apareció o desapareció, en bits: `BlockPlaceFlag`. |

### EntityTickCall

La función de retorno `tick` de una entidad personalizada, después de los 4 bytes que codifican el bit de la función. 48 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | El identificador de la entidad. |
| `world` | `u64` | 8 | El identificador del mundo. |
| `x` | `f64` | 16 | Coordenada X. |
| `y` | `f64` | 24 | Coordenada Y. |
| `z` | `f64` | 32 | Coordenada Z. |
| `ticks` | `u32` | 40 | Cuántos ticks lleva existiendo, incluido el actual. |
| `reserved` | `u32` | 44 | Cero. |

### EntityInteractCall

La función de retorno `interact` de una entidad personalizada, después de los 4 bytes que codifican el bit de la función. 56 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | El identificador de la entidad. |
| `world` | `u64` | 8 | El identificador del mundo. |
| `player` | `u64` | 16 | El identificador del jugador. |
| `hand` | `u32` | 24 | 0 para la mano principal y 1 para la secundaria. |
| `flags` | `u32` | 28 | Bits: 1 el punto indicado abajo está definido, 2 agachado. |
| `x` | `f64` | 32 | Coordenada X del punto donde hizo clic el jugador, relativa a la posición de la entidad. |
| `y` | `f64` | 40 | Coordenada Y del punto donde hizo clic el jugador, relativa a la posición de la entidad. |
| `z` | `f64` | 48 | Coordenada Z del punto donde hizo clic el jugador, relativa a la posición de la entidad. |

### EntityPhysicsCall

La función de retorno `physics` de una entidad personalizada, después de los 4 bytes que codifican el bit de la función. Se ejecuta después de `tick`; devuelve un `Vec3` para mover la entidad con colisiones o nada para dejarla en su sitio. 72 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | El identificador de la entidad. |
| `world` | `u64` | 8 | El identificador del mundo. |
| `x` | `f64` | 16 | Coordenada X. |
| `y` | `f64` | 24 | Coordenada Y. |
| `z` | `f64` | 32 | Coordenada Z. |
| `vx` | `f64` | 40 | Movimiento en X, en bloques por tick. |
| `vy` | `f64` | 48 | Movimiento en Y, en bloques por tick. |
| `vz` | `f64` | 56 | Movimiento en Z, en bloques por tick. |
| `flags` | `u32` | 64 | Bits: 1 en el suelo. |
| `reserved` | `u32` | 68 | Cero. |

### EntityCollideCall

La función de retorno `collide` de una entidad personalizada, después de los 4 bytes que codifican el bit de la función. Solo notifica solapamientos; no empuja. 32 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | El identificador de la entidad. |
| `world` | `u64` | 8 | El identificador del mundo. |
| `other` | `u64` | 16 | El identificador de la otra entidad. |
| `other_kind` | `u64` | 24 | El tipo de la otra entidad, expresado como su identificador `registry_entry`. |

### EntityHurtCall

La función de retorno `hurt` de una entidad personalizada, después de los 4 bytes que codifican el bit de la función. Se ejecuta después de la cadena de combate; 1 acepta el golpe y 0 o ninguna respuesta lo ignora. 48 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | El identificador de la entidad. |
| `world` | `u64` | 8 | El identificador del mundo. |
| `damage_type` | `u64` | 16 | El identificador `registry_entry` del tipo de daño. |
| `attacker` | `u64` | 24 | El identificador del atacante, o 0 si no hay atacante. |
| `amount` | `f32` | 32 | La cantidad de daño. |
| `reserved` | `u32` | 36 | Cero. |
| `direct` | `u64` | 40 | El identificador de la entidad que lo causó, `getDirectEntity`, como la flecha del atacante, o 0 para ninguna. |

### WorldBorderState

El borde real de un mundo cargado. 40 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `center_x` | `f64` | 0 | Centro X en bloques. |
| `center_z` | `f64` | 8 | Centro Z en bloques. |
| `diameter` | `f64` | 16 | Diámetro actual en bloques. |
| `target` | `f64` | 24 | Diámetro objetivo en bloques. |
| `remaining_ticks` | `i64` | 32 | Ticks restantes de la transición, o cero. |

### DamageSource

El origen del daño de un golpe, tal como lo reciben las operaciones de `combat`. 56 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `damage_type` | `u64` | 0 | El identificador `registry_entry` del tipo de daño. |
| `attacker` | `u64` | 8 | La entidad a la que se atribuye el daño, `getEntity`, como identificador de entidad. 0 si no hay ninguna. |
| `direct` | `u64` | 16 | La entidad que causó el daño directamente, `getDirectEntity`, como una flecha, expresada como identificador de entidad. 0 si no hay ninguna. |
| `x` | `f64` | 24 | Coordenada X del origen, `getSourcePosition`, si está activo el bit 512 de `flags`. |
| `y` | `f64` | 32 | Coordenada Y del origen. |
| `z` | `f64` | 40 | Coordenada Z del origen. |
| `flags` | `u32` | 48 | Bits derivados de las etiquetas del tipo de daño: 1 ignora la armadura, 2 ignora los efectos, 4 ignora la resistencia, 8 ignora los encantamientos, 16 ignora el tiempo de espera de daño, 32 indica proyectil, 64 explosión, 128 ausencia de empuje, 256 ajuste por dificultad y 512 presencia de una posición de origen. |
| `reserved` | `u32` | 52 | Cero. |

### DamageIn

La entrada de la operación `damage` de `combat`: los datos que usa el juego original para las reducciones por armadura, resistencia, protección y bruja, con los valores aleatorios ya sorteados. 28 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | El daño que llega a la armadura, tras los ajustes del propio daño y el tiempo de espera de daño. |
| `armor` | `f32` | 4 | La armadura de la víctima tras el desgaste del golpe, su atributo `armor` redondeado hacia abajo. Se incluye aunque el daño ignore la armadura. |
| `toughness` | `f32` | 8 | Su atributo `armor_toughness` tras el desgaste del golpe. |
| `armor_share` | `f32` | 12 | Si está activo el bit 1 de `flags`, la proporción de daño que absorbe la armadura tras aplicar los efectos de `armor_effectiveness` del arma, ya calculada, de 0 a 1. En otro caso se aplica la fórmula de armadura del juego original. |
| `protection` | `f32` | 16 | El valor calculado de protección del equipo encantado contra el daño. Es 0 cuando el juego original no lo calcula, por ejemplo si la resistencia absorbió todo el daño. |
| `resistance` | `i32` | 20 | El amplificador de su efecto de resistencia, o -1 si no lo tiene. |
| `flags` | `u32` | 24 | Bits: 1 indica que `armor_share` contiene la eficacia de la armadura frente al arma, 2 que la víctima es una bruja, 4 que se hizo daño a sí misma y 8 que el tipo de daño está en `#witch_resistant_to`. |

### CooldownIn

La entrada de la operación `invulnerability` de `combat`: un golpe y el tiempo de espera de daño de la víctima. 12 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | El daño del golpe, tras los ajustes del propio daño. |
| `last_hurt` | `f32` | 4 | El daño del golpe que inició el tiempo de espera, `lastHurt`. |
| `cooldown` | `i32` | 8 | Los ticks restantes del tiempo de espera, `invulnerableTime`. |

### CooldownOut

La respuesta de la operación `invulnerability` de `combat`. 8 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `outcome` | `u32` | 0 | El valor de `HitCooldown`. |
| `cooldown` | `i32` | 4 | Con `full`, el tiempo de espera que se inicia, de 0 a 1200 ticks. En el juego original es de 20. En otro caso se ignora. |

### KnockbackIn

La entrada de la operación `knockback` de `combat`: los datos con los que el juego original calcula el empuje, con la dirección aleatoria ya sorteada. 48 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `strength` | `f64` | 0 | La fuerza de empuje del juego original antes de aplicar la resistencia de la víctima: 0,4 para `hurt` y `sweep`, la del ataque para `attack`, 0,5 para `shield`, seis décimos del empuje del arma para `projectile` y, para `explosion`, la cercanía de la víctima al centro, multiplicada por la proporción de la víctima visible desde ahí y por el multiplicador de empuje, como el que fija una carga de viento. |
| `resistance` | `f64` | 8 | La parte del empuje que resiste la víctima: su atributo `knockback_resistance` o, para `explosion`, su `explosion_knockback_resistance` tras el daño de la explosión. |
| `x` | `f64` | 16 | Componente X de la dirección. Para `hurt`, `attack`, `sweep` y `shield`, es el vector horizontal que apunta hacia el origen del empuje, tal como lo recibe `knockback` en el juego original, sin normalizar. Para `projectile`, es el movimiento horizontal de la flecha. Para `explosion`, es un vector unitario que se aleja del centro, o cero. |
| `y` | `f64` | 24 | Componente Y de la dirección: se usa para `explosion`; en otro caso es 0. |
| `z` | `f64` | 32 | Componente Z de la dirección. |
| `kind` | `u32` | 40 | El valor de `KnockbackKind`. |
| `flags` | `u32` | 44 | Bits: 1 indica que el juego original sorteó la dirección con el generador aleatorio de la víctima. Lo hace si `x * x + z * z` de la dirección recibida es menor que 1.0E-5 y queda empuje tras aplicar la resistencia. |

### BlockPowerCall

Entrada de `redstone_power` de un bloque, después del ID de operación de 4 bytes. 32 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | El identificador del mundo. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | El ID de ejecución del estado del bloque. |
| `face` | `u32` | 24 | Índice de dirección de vanilla, desde quien lee hacia el bloque: abajo, arriba, norte, sur, oeste y este. |
| `direct` | `u32` | 28 | 0 para señal débil (`getSignal`), 1 para señal directa (`getDirectSignal`). |

### BlockRuleAnswer

La respuesta de las operaciones `neighbor_changed` y `random_tick` de `block_rules`. 8 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | El valor de `BlockRuleAction`. |
| `state` | `u32` | 4 | Con `set`, el ID de estado de bloque en tiempo de ejecución que adopta el bloque. En otro caso se ignora. |

### FluidTickCall

Tick programado que coincide con el fluido actual. 40 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Identificador del mundo. |
| `x` | `i32` | 8 | Coordenada X del bloque. |
| `y` | `i32` | 12 | Coordenada Y del bloque. |
| `z` | `i32` | 16 | Coordenada Z del bloque. |
| `state` | `u32` | 20 | ID de estado de bloque en ejecución. |
| `fluid` | `u32` | 24 | ID en el registro de fluidos. |
| `amount` | `i32` | 28 | Cantidad de 1 a 8. |
| `flags` | `u32` | 32 | Bit 0: fuente. Sin fuente, 8 indica caída. |
| `reserved` | `u32` | 36 | Cero. |

### FluidSpreadCall

Destino elegido durante un tick de fluido programado. 56 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Identificador del mundo. |
| `x` | `i32` | 8 | Coordenada X de origen. |
| `y` | `i32` | 12 | Coordenada Y de origen. |
| `z` | `i32` | 16 | Coordenada Z de origen. |
| `to_x` | `i32` | 20 | Coordenada X de destino. |
| `to_y` | `i32` | 24 | Coordenada Y de destino. |
| `to_z` | `i32` | 28 | Coordenada Z de destino. |
| `state` | `u32` | 32 | ID de estado de bloque de origen. |
| `to_state` | `u32` | 36 | ID de estado de bloque de destino. |
| `fluid` | `u32` | 40 | ID del fluido propuesto. |
| `amount` | `i32` | 44 | Cantidad propuesta. |
| `flags` | `u32` | 48 | Bit 0: fuente propuesta. |
| `direction` | `u32` | 52 | 0 abajo, 2 norte, 3 sur, 4 oeste, 5 este. |

### FluidTickAnswer

Decisión de un tick de fluido programado. 20 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | 0 vanilla, 1 conservar, 2 modificar. Solo 2 usa los demás campos. |
| `drop_off` | `i32` | 4 | Cantidad perdida por bloque, de 1 a 8. |
| `slope` | `i32` | 8 | Distancia máxima de búsqueda, de 1 a 4. |
| `delay` | `i32` | 12 | Demora base de 1 a 1200 ticks. Se aplica el multiplicador de lava. |
| `converts` | `u32` | 16 | 0 o 1: dos fuentes vecinas pueden formar una fuente. |

### Merchant

El comerciante cuyo menú de comercio tiene abierto un jugador, tal como estaba al hacerse la llamada. 24 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | El identificador de entidad del comerciante. |
| `xp` | `i32` | 8 | La experiencia de comercio de un aldeano, 0 para un comerciante ambulante. |
| `level` | `i32` | 12 | El nivel de un aldeano, de 1 a 5, 0 para un comerciante ambulante. |
| `flags` | `u32` | 16 | Bits: 1 es un aldeano y no un comerciante ambulante; 2 tiene puesto de trabajo. |
| `reserved` | `u32` | 20 | Cero. |

### FoodStatus

El nivel de alimento y la saturación del jugador. 8 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `food` | `i32` | 0 | Nivel de alimento de 0 a 20. |
| `saturation` | `f32` | 4 | Saturación de 0 al nivel de alimento. |

### Aabb

Una caja entre dos esquinas. 48 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `min_x` | `f64` | 0 | El valor mínimo de X. |
| `min_y` | `f64` | 8 | El valor mínimo de Y. |
| `min_z` | `f64` | 16 | El valor mínimo de Z. |
| `max_x` | `f64` | 24 | El valor máximo de X. |
| `max_y` | `f64` | 32 | El valor máximo de Y. |
| `max_z` | `f64` | 40 | El valor máximo de Z. |

### LiveWorld

La hora, el tiempo y la altura de un mundo. 64 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `game_time` | `i64` | 0 | Cuántos ticks lleva funcionando, `getGameTime`. |
| `day_time` | `i64` | 8 | La hora de su reloj, `getOverworldClockTime` en el overworld, en ticks. |
| `seed` | `i64` | 16 | Su semilla. |
| `rain` | `f32` | 24 | Con cuánta fuerza llueve, de 0 a 1. |
| `thunder` | `f32` | 28 | Con cuánta fuerza truena, de 0 a 1. |
| `min_y` | `i32` | 32 | Su bloque más bajo. |
| `height` | `i32` | 36 | Cuántos bloques mide de alto. |
| `sea_level` | `i32` | 40 | Su nivel del mar. |
| `sky_darken` | `i32` | 44 | Cuánto más oscuro que a mediodía está su cielo, `getSkyDarken`. |
| `difficulty` | `u32` | 48 | Su dificultad: 0 pacífica, 1 fácil, 2 normal, 3 difícil. |
| `flags` | `u32` | 52 | Bits: 1 llueve, 2 hay tormenta, 4 tiene cielo, 8 tiene techo, 16 el agua se evapora en él, 32 su hora avanza, 64 los ticks del servidor están congelados, y las reglas de juego 128 `block_drops`, 256 `water_source_conversion`, 512 `lava_source_conversion`, 1024 `entity_drops` y 2048 `mob_griefing`, y 4096 el experimento `minecart_improvements`, `useExperimentalMovement`. |
| `tick_rate` | `f32` | 56 | Ticks por segundo, 20 normalmente. |
| `max_entity_cramming` | `i32` | 60 | La regla de juego `max_entity_cramming`. |

### LiveMap

Lo que tiene un mapa. 32 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | El identificador del mundo del que es, o 0 si no está abierto. |
| `center_x` | `i32` | 8 | La X de su centro. |
| `center_z` | `i32` | 12 | La Z de su centro. |
| `scale` | `u32` | 16 | Su escala, de 0 a 4: cada píxel mide de lado 1 desplazado a la izquierda ese número de bits, en bloques. |
| `counted` | `i32` | 20 | Cuántas de sus decoraciones cuentan para su límite, `trackCount`. Vanilla no añade ningún estandarte por encima de 256, `isTrackedCountOverLimit`. |
| `flags` | `u32` | 24 | Bits: 1 está bloqueado, 2 muestra quién lo lleva y sus marcos, 4 los muestra por lejos que estén. |
| `reserved` | `u32` | 28 | Cero. |

### LivePortalExit

A dónde lleva un portal. 40 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | El identificador del mundo. |
| `x` | `f64` | 8 | Coordenada X. |
| `y` | `f64` | 16 | Coordenada Y. |
| `z` | `f64` | 24 | Coordenada Z. |
| `yaw` | `f32` | 32 | Cuánto gira, en grados. |
| `reserved` | `u32` | 36 | Cero. |

### LiveHit

Dónde se topó una línea con un bloque. 48 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | Dónde se topó con él, X, o el final de la línea. |
| `y` | `f64` | 8 | Dónde se topó con él, Y, o el final de la línea. |
| `z` | `f64` | 16 | Dónde se topó con él, Z, o el final de la línea. |
| `block_x` | `i32` | 24 | La X del bloque. |
| `block_y` | `i32` | 28 | La Y del bloque. |
| `block_z` | `i32` | 32 | La Z del bloque. |
| `side` | `u32` | 36 | El lado con el que se topó: 0 abajo, 1 arriba, 2 norte, 3 sur, 4 oeste, 5 este. |
| `hit` | `u32` | 40 | 1 si se topó con un bloque; si no, 0. |
| `inside` | `u32` | 44 | 1 si la línea empieza dentro del bloque; si no, 0. |

### LiveEntity

Una entidad tal como está ahora. 248 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | El identificador de la entidad. |
| `kind` | `u64` | 8 | El identificador `registry_entry` del tipo de entidad. |
| `uuid_most` | `u64` | 16 | La mitad más significativa del UUID de la entidad. |
| `uuid_least` | `u64` | 24 | La mitad menos significativa del UUID de la entidad. |
| `world` | `u64` | 32 | El mundo en el que está. |
| `vehicle` | `u64` | 40 | Lo que monta, el dragón del End del que es parte, o 0. |
| `x` | `f64` | 48 | Coordenada X. |
| `y` | `f64` | 56 | La Y, de sus pies. |
| `z` | `f64` | 64 | Coordenada Z. |
| `vx` | `f64` | 72 | La velocidad en X, en bloques por tick. La de un jugador es lo último que se movió. |
| `vy` | `f64` | 80 | Velocidad en Y, en bloques por tick. |
| `vz` | `f64` | 88 | Velocidad en Z, en bloques por tick. |
| `min_x` | `f64` | 96 | La X más baja de su caja. |
| `min_y` | `f64` | 104 | La Y más baja de su caja. |
| `min_z` | `f64` | 112 | La Z más baja de su caja. |
| `max_x` | `f64` | 120 | La X más alta de su caja. |
| `max_y` | `f64` | 128 | La Y más alta de su caja. |
| `max_z` | `f64` | 136 | La Z más alta de su caja. |
| `fall_distance` | `f64` | 144 | Cuánto ha caído, en bloques. |
| `yaw` | `f32` | 152 | Ángulo de giro horizontal, en grados. |
| `pitch` | `f32` | 156 | Ángulo de inclinación vertical, en grados. |
| `head_yaw` | `f32` | 160 | El giro de su cabeza, en grados. |
| `eye_height` | `f32` | 164 | A qué altura sobre sus pies están sus ojos. |
| `health` | `f32` | 168 | Salud, o 0 si no es una entidad viva. |
| `step_height` | `f32` | 172 | Qué altura puede subir de un paso, `maxUpStep`. |
| `age` | `i32` | 176 | Cuántos ticks ha vivido, o la edad de una entidad de objeto. |
| `id` | `i32` | 180 | Su ID de red. |
| `flags` | `u32` | 184 | Bits: 1 en el suelo, 2 agachada, 4 esprintando, 8 en llamas, 16 invisible, 32 brillando, 64 viva, 128 un jugador, 256 muerta o desaparecida, 512 una entidad de objeto, 1024 en el agua, 2048 una cría, 4096 sin gravedad, 8192 lleva pasajeros, 16384 otras chocan con ella, 32768 otras la empujan, 65536 un espectador, 131072 el fuego no le hace daño, 262144 los pistones la ignoran (`PushReaction.IGNORE_ENTITY`; empujan a todas las demás), 524288 atraviesa los bloques (`noPhysics`), 1048576 planea, 2097152 sus ojos están en el agua, 4194304 está en lava, 8388608 una parte de un dragón del End. Una que está agachada tampoco rebota. |
| `item` | `u32` | 188 | El objeto de una entidad de objeto, su ID en ejecución; si no, 0. |
| `xo` | `f64` | 192 | La X al empezar su último tick. |
| `yo` | `f64` | 200 | La Y al empezar su último tick. |
| `zo` | `f64` | 208 | La Z al empezar su último tick. |
| `leash_holder` | `u64` | 216 | La entidad que sujeta su rienda, o 0. |
| `xxa` | `f32` | 224 | Cómo camina hacia su izquierda por sí misma, `xxa`: 0 para una que no lo hace y para los jugadores, a los que mueven sus clientes. |
| `zza` | `f32` | 228 | Cómo camina hacia delante por sí misma, `zza`, igual que `xxa`. |
| `step_base` | `f32` | 232 | El valor base de su atributo de altura de paso, que cambia `live_entity_set`, o `step_height` para una sin atributos. |
| `air` | `i32` | 236 | Su aire, en ticks. |
| `no_action_time` | `i32` | 240 | Durante cuántos ticks no ha hecho nada una criatura, `getNoActionTime`. |
| `category` | `u32` | 244 | La categoría de criatura de su tipo: 0 monstruo, 1 animal, 2 ambiental, 3 ajolotes, 4 acuática subterránea, 5 acuática, 6 ambiental acuática, 7 otras. Todas menos la primera son amistosas. |

### LivePlayer

Un jugador tal como está ahora. 112 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | El identificador del jugador. |
| `entity` | `u64` | 8 | El identificador de su entidad. |
| `connection` | `u64` | 16 | El identificador de su conexión. |
| `world` | `u64` | 24 | El mundo en el que está el jugador. |
| `x` | `f64` | 32 | Coordenada X. |
| `y` | `f64` | 40 | La Y, de sus pies. |
| `z` | `f64` | 48 | Coordenada Z. |
| `eye_y` | `f64` | 56 | La Y, de sus ojos. |
| `block_reach` | `f64` | 64 | Hasta qué distancia alcanza bloques. |
| `entity_reach` | `f64` | 72 | Hasta qué distancia alcanza entidades. |
| `yaw` | `f32` | 80 | Ángulo de giro horizontal, en grados. |
| `pitch` | `f32` | 84 | Ángulo de inclinación vertical, en grados. |
| `game_mode` | `u32` | 88 | El `GameMode` del jugador. |
| `selected` | `u32` | 92 | La ranura de la barra rápida que tiene en la mano, de 0 a 8. |
| `flags` | `u32` | 96 | Bits: 1 agachado, 2 esprintando, 4 en el suelo, 8 volando, 16 puede construir, 32 no gasta lo que coloca, 64 no puede recibir daño, 128 nadando, 256 zurdo, 512 muerto, 1024 usando un objeto, 2048 en el agua. |
| `food` | `i32` | 100 | Comida, de 0 a 20. |
| `levels` | `i32` | 104 | Niveles de experiencia. |
| `using_ticks` | `i32` | 108 | Durante cuántos ticks más usará lo que sostiene. |

### LiveAct

Lo que hace `live_act`, dónde y por quién. 104 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | La mitad más significativa del UUID del jugador para quien se hace, o 0. |
| `owner_least` | `u64` | 8 | Su mitad menos significativa. |
| `entity` | `u64` | 16 | La entidad que se usa o se golpea, o 0. |
| `x` | `f64` | 24 | Dónde está quien lo hace, X. |
| `y` | `f64` | 32 | Dónde está quien lo hace, Y, la de sus pies. |
| `z` | `f64` | 40 | Dónde está quien lo hace, Z. |
| `hit_x` | `f64` | 48 | Dónde golpea el clic, X. |
| `hit_y` | `f64` | 56 | Dónde golpea el clic, Y. |
| `hit_z` | `f64` | 64 | Dónde golpea el clic, Z. |
| `yaw` | `f32` | 72 | Hacia dónde mira, en grados. |
| `pitch` | `f32` | 76 | Cuánto mira hacia abajo, en grados. |
| `block_x` | `i32` | 80 | La X del bloque. |
| `block_y` | `i32` | 84 | La Y del bloque. |
| `block_z` | `i32` | 88 | La Z del bloque. |
| `kind` | `u32` | 92 | Un `LiveActKind`. |
| `side` | `u32` | 96 | El lado del bloque: 0 abajo, 1 arriba, 2 norte, 3 sur, 4 oeste, 5 este. |
| `flags` | `u32` | 100 | Bits: 1 agachado, 2 como en modo creativo. |

### LiveMenuCall

La entrada de las llamadas live `menu_click`, `menu_button` y `menu_close`. 24 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | El identificador del jugador. |
| `window` | `u32` | 8 | El número de la ventana, el que dio `live_menu_open`. |
| `slot` | `i32` | 12 | La ranura en la que se hizo clic, o -999 fuera. El botón de `menu_button`. |
| `button` | `i32` | 16 | El botón del ratón, la ranura de la barra rápida o la fase de un arrastre, como lo envía el cliente. |
| `input` | `u32` | 20 | Un `LiveMenuInput`. |

### LiveEntityCall

El principio de la entrada de las llamadas live sobre una entidad. 32 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | El identificador de la entidad. |
| `world` | `u64` | 8 | El identificador del mundo. |
| `kind` | `u64` | 16 | El identificador `registry_entry` del tipo de entidad. |
| `source` | `u64` | 24 | Quién está detrás, para `living_drops`, o 0. |

### ExperienceStatus

La experiencia del jugador al inicio de la llamada. 12 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `level` | `i32` | 0 | Nivel actual. |
| `progress` | `f32` | 4 | Fracción de la barra completada hacia el siguiente nivel. |
| `total` | `i32` | 8 | El contador `XpTotal` guardado, independiente del nivel y del progreso. |

### WorldInfo

Un mundo cargado y su altura de construcción. 16 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | El identificador del mundo. |
| `min_y` | `i32` | 8 | La Y más baja de un bloque. |
| `height` | `i32` | 12 | Su altura en bloques: la Y más alta de un bloque es `min_y + height - 1`. |

### PluginLimits

Lo que el código de un plugin puede usar en este servidor. 16 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `memory_bytes` | `u64` | 0 | La memoria máxima que puede tener, en bytes. Si necesita más, se detiene. |
| `stack_bytes` | `u64` | 8 | Cuánta pila puede usar una llamada, en bytes; 0 para un plugin nativo, cuyas llamadas usan la del servidor. Una llamada que baje más se detiene. |

### WorldState

La hora, el clima y los ajustes de un mundo cargado. 48 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `time` | `i64` | 0 | Cuántos ticks ha avanzado su reloj, 0 si no tiene reloj. |
| `day` | `i64` | 8 | Los días que hay en `time`, 0 si `day_length` es 0. |
| `dimension_type` | `u64` | 16 | El handle `registry_entry` de su tipo de dimensión. |
| `day_length` | `u32` | 24 | Los ticks de un día en su reloj, 24000 para el reloj del Overworld de vanilla, 0 para un reloj sin días. |
| `moon_phase` | `u32` | 28 | 0 luna llena, 1 gibosa menguante, 2 cuarto menguante, 3 luna menguante, 4 luna nueva, 5 luna creciente, 6 cuarto creciente, 7 gibosa creciente. |
| `difficulty` | `u32` | 32 | 0 pacífico, 1 fácil, 2 normal, 3 difícil. |
| `flags` | `u32` | 36 | Bits de `WorldFlag`. |
| `reserved` | `u32[2]` | 40 | Cero. |

### BlockInfo

Cómo es un estado de bloque, igual dondequiera que se coloque. 96 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `block` | `u64` | 0 | El handle `registry_entry` del bloque. |
| `block_entity` | `u64` | 8 | El handle `registry_entry` del tipo de su entidad de bloque, 0 para un bloque sin ella. |
| `fluid` | `u64` | 16 | El handle `registry_entry` del fluido que contiene, como el agua en un bloque anegado, 0 si no hay. |
| `state` | `u32` | 24 | El ID del estado de bloque en ejecución por el que se preguntó. |
| `default_state` | `u32` | 28 | El estado por defecto del bloque. |
| `flags` | `u32` | 32 | Bits de `BlockFlag`. |
| `push` | `u32` | 36 | El valor de `PushReaction`. |
| `hardness` | `f32` | 40 | Cuánto cuesta romperlo: 1.5 para la piedra, 0 para un bloque que se rompe al instante, -1 para uno que no se puede romper. |
| `blast_resistance` | `f32` | 44 | Cuánto resiste una explosión, 6 para la piedra. |
| `light` | `u32` | 48 | La luz que emite, de 0 a 15. |
| `opacity` | `u32` | 52 | La luz que quita a la que lo atraviesa, de 0 a 15. |
| `fluid_amount` | `u32` | 56 | Cuánto fluido contiene: 0 si no hay, 8 para una fuente o un fluido que cae. |
| `ignite_odds` | `u32` | 60 | Con qué facilidad se le propaga el fuego de al lado, 0 si nunca. 5 para los tablones, 60 para la hierba corta. |
| `burn_odds` | `u32` | 64 | Con qué facilidad lo consume el fuego de al lado, 0 si nunca. 20 para los tablones. |
| `sturdy` | `u32` | 68 | Las caras que sostienen un bloque que necesita una cara entera, como una palanca, una escalera de mano o una antorcha de pared, un bit cada una: 1 abajo, 2 arriba, 4 norte, 8 sur, 16 oeste, 32 este. Una antorcha de pie o un farol solo necesitan el centro de una cara, así que también pueden ir en una valla, que no tiene ninguna de estas. |
| `item` | `u64` | 72 | El handle `registry_entry` del objeto que lo coloca, como una antorcha para una antorcha de pared y semillas de trigo para el trigo, 0 si no hay, como con el fuego y el agua. |
| `slipperiness` | `f32` | 80 | Cuánto resbalan las cosas sobre él: 0.6 para la mayoría de los bloques, 0.98 para el hielo, 0.989 para el hielo azul. |
| `map_color` | `u32` | 84 | El color base con el que lo muestran los mapas, 0 si no tiene, 1 para la hierba y 12 para el agua. Un mapa guarda este número por 4, más su tono de 0 a 3. |
| `reserved` | `u32[2]` | 88 | Cero. |

### TaskInfo

Una tarea pendiente del plugin que hace la llamada. 56 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `task` | `u64` | 0 | El identificador de la tarea. |
| `delay` | `u32` | 8 | Ticks hasta la ejecución, 0 si ya le toca. |
| `period` | `u32` | 12 | Ticks entre ejecuciones, 0 si solo se ejecuta una vez. |
| `callback` | `u32` | 16 | El número de la función de retorno. |
| `owner` | `u32` | 20 | El tipo de propietario, un `TaskOwner`. |
| `uuid_most` | `u64` | 24 | La mitad más significativa del UUID del jugador o de la entidad, o 0 con otro propietario. |
| `uuid_least` | `u64` | 32 | La mitad menos significativa del UUID del jugador o de la entidad, o 0 con otro propietario. |
| `world` | `u64` | 40 | El identificador del mundo del chunk, o 0 con otro propietario y si el mundo no está cargado. |
| `chunk_x` | `i32` | 48 | La coordenada X del chunk, o 0 con otro propietario. |
| `chunk_z` | `i32` | 52 | La coordenada Z del chunk, o 0 con otro propietario. |

### DataFolderStat

Lo que encontró `data_folder_stat`. 24 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `size` | `u64` | 0 | El tamaño del archivo en bytes, 0 si es una carpeta. |
| `modified` | `i64` | 8 | Cuándo cambió por última vez, en milisegundos desde 1970. |
| `kind` | `u32` | 16 | Un `DataFolderKind`. |
| `reserved` | `u32` | 20 | Cero. |

### GameEventInfo

Cómo avisa el servidor a los oyentes de un evento de juego. 8 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `range` | `i32` | 0 | Radio en bloques para buscar secciones con receptores. Cada receptor también comprueba su propio alcance. |
| `frequency` | `i32` | 4 | Frecuencia de vibración de 1 a 15, o 0 si el evento carece de frecuencia de vibración. |

### LiveRaider

Participación de un asaltante en las incursiones de su mundo. 32 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | El identificador del mundo en el que se interpreta el ID de incursión. |
| `raid` | `i32` | 8 | El ID de la incursión. Comprueba primero `raid_status`, ya que cero también puede ser un ID. |
| `wave` | `i32` | 12 | La oleada a la que se unió el asaltante, o cero si no participa en una incursión. |
| `raid_status` | `u32` | 16 | Un `LiveRaidStatus`. Es `none` si ninguna incursión cuenta a este asaltante. |
| `leader` | `u32` | 20 | 1 si dirige esta oleada. Un capitán de patrulla no siempre dirige una oleada. |
| `active` | `u32` | 24 | 1 si su incursión está en marcha. Sigue siendo 1 un rato después de terminar, y es 0 mientras el centro de la incursión no está cargado. |
| `can_join` | `u32` | 28 | 1 si la criatura admite el reclutamiento. También cuentan la salud, el tiempo de inactividad y la posición. |

### BlockConditions

Estado, bioma y clima de un bloque cargado. 24 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `biome` | `u64` | 0 | Identificador de la entrada del registro del bioma determinado para este bloque exacto. |
| `temperature` | `f32` | 8 | Temperatura tras aplicar el modificador del bioma y el ajuste de altura según el nivel del mar de este mundo. |
| `downfall` | `f32` | 12 | Precipitación propia del mismo bioma, independiente del tiempo actual. |
| `state` | `u32` | 16 | El ID del estado del bloque en tiempo de ejecución. |
| `suffocating` | `u32` | 20 | 1 si el bloque causa asfixia aquí, 0 en caso contrario. Una caja de shulker debe tener la tapa cerrada. |

### LiveRayHit

Un impacto del segmento con un bloque o un fluido. 48 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | Coordenada X del impacto. |
| `y` | `f64` | 8 | Coordenada Y del impacto. |
| `z` | `f64` | 16 | Coordenada Z del impacto. |
| `block_x` | `i32` | 24 | Coordenada X de la celda. |
| `block_y` | `i32` | 28 | Coordenada Y de la celda. |
| `block_z` | `i32` | 32 | Coordenada Z de la celda. |
| `side` | `u32` | 36 | El lado con el que se topó (0 abajo, 1 arriba, 2 norte, 3 sur, 4 oeste, 5 este). |
| `fluid` | `u32` | 40 | 1 para un fluido, 0 para un bloque. |
| `inside` | `u32` | 44 | 1 si el punto situado a una milésima del recorrido original está dentro de la forma, y 0 en caso contrario. Con 1, ese punto es el impacto devuelto. |

### WorldVoid

Daño del vacío a los seres vivos de un mundo cargado. 16 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `offset` | `f64` | 0 | Altura relativa al límite inferior de construcción. Los valores negativos sitúan el umbral por debajo de ese límite. El valor predeterminado es -64. Solo se recibe daño por debajo del umbral. |
| `amount` | `f32` | 8 | Daño por golpe antes de aplicar las reglas habituales. Con cero se omite el golpe. |
| `enabled` | `u32` | 12 | 1 si la regla está activa, 0 en caso contrario. |

### SoundOptions

Ajustes opcionales de variante, codificación y alcance del sonido. Deja en cero los campos que no uses. 16 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `seed` | `i64` | 0 | Con el bit 1, usa esta semilla, incluso si vale cero, sin consumir la secuencia aleatoria del mundo. |
| `range` | `f32` | 8 | Con el bit 4, radio finito y no negativo en bloques. Requiere el bit 2. |
| `flags` | `u32` | 12 | Bits de `SoundFlag`: 1 para la semilla, 2 para enviar la definición completa incluso con un ID conocido y 4 para un alcance fijo. Los demás bits no son válidos. |

### LiveProjectile

Estado actual del proyectil. Los campos sin uso valen cero. Los valores con signo se devuelven tal como están guardados, incluso los contadores inusuales. 48 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | 64 bits superiores del UUID del dueño. `flags & 1` indica que hay dueño incluso si el UUID es todo ceros. |
| `owner_least` | `u64` | 8 | 64 bits inferiores del UUID del dueño. |
| `base_damage` | `f64` | 16 | Daño base de flechas normales y espectrales. |
| `grounded_ticks` | `i32` | 24 | Contador de desaparición de las flechas y los tridentes clavados. Puede reiniciarse y no mide la edad. |
| `glow_ticks` | `i32` | 28 | Duración del brillo de una flecha espectral en ticks. |
| `family` | `u32` | 32 | 1 flecha, 2 flecha espectral, 3 tridente, 4 objeto lanzado (incluidos anzuelos y cohetes), 5 bola de fuego (incluidas balas). Las versiones posteriores pueden añadir familias. |
| `flags` | `u32` | 36 | 1 tiene dueño, 2 se alejó del dueño, 4 disparado, 8 clavado (flechas y tridentes), 16 crítico (solo flechas). |
| `pickup` | `i32` | 40 | Recogida de flechas y tridentes. 0 nunca, 1 permitida, 2 solo en creativo. |
| `pierce` | `i32` | 44 | Nivel de perforación de flechas normales y espectrales. |

### LiveArrowEdit

Cambios seleccionados en una flecha normal o espectral. Los valores sin seleccionar se ignoran. 32 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `base_damage` | `f64` | 0 | Valor finito entre 0 y 2147483647, ambos incluidos. |
| `fields` | `u32` | 8 | Combina 1 recogida, 2 crítico, 4 perforación, 8 daño base y 16 duración del brillo. Selecciona al menos uno y no actives otros bits. |
| `pickup` | `i32` | 12 | 0 nunca, 1 permitida, 2 solo en creativo. |
| `critical` | `u32` | 16 | 0 desactivado, 1 activado. |
| `pierce` | `i32` | 20 | Nivel de perforación de 0 a 127. |
| `glow_ticks` | `i32` | 24 | Duración en ticks mayor o igual que cero, solo en flechas espectrales. |
| `reserved` | `u32` | 28 | Debe valer cero aunque se ignoren otros campos. |

### LiveConversion

Estado de una forma de conversión de una criatura viva. Una cuenta atrás activa puede tener cero ticks pendientes. 32 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `player_most` | `u64` | 0 | Mitad superior del UUID del jugador que cura al aldeano, o cero. |
| `player_least` | `u64` | 8 | Mitad inferior del UUID del jugador que cura al aldeano, o cero. |
| `elapsed` | `i32` | 16 | Ticks de exposición al agua, a la nieve en polvo o a la zombificación. Vale cero durante una cura y puede valer -1 al restablecer la exposición. |
| `remaining` | `i32` | 20 | Ticks restantes de la cuenta atrás, o -1 si está inactiva o se trata de zombificación. |
| `flags` | `u32` | 24 | Bits 1 en curso, 2 inmune a la zombificación, 4 IA desactivada, 8 jugador de la cura asignado, 16 en exposición. Para la zombificación, en curso indica que la criatura cumple las condiciones aquí y ahora. |
| `reserved` | `u32` | 28 | Cero. |

### LiveConversionEdit

Cambia los campos seleccionados de una forma de conversión. Los demás deben valer cero. 24 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `player_most` | `u64` | 0 | Mitad superior del UUID del jugador que cura al aldeano. |
| `player_least` | `u64` | 8 | Mitad inferior del UUID del jugador que cura al aldeano. |
| `ticks` | `i32` | 16 | Ticks de la cuenta atrás, -1 para detenerla y borrar la exposición, o de 0 a 300 ticks transcurridos para la zombificación. |
| `fields` | `u32` | 20 | Bits 1 fijar ticks, 2 asignar o quitar el jugador de la cura, 4 jugador asignado, 8 fijar inmunidad, 16 inmune, 32 iniciar la cura en silencio. Solo una cura con la cuenta atrás activa puede conservar al jugador asignado. |

### LiveMobTimer

Un temporizador de una criatura. El significado de los ticks depende del tipo de temporizador. 8 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `ticks` | `i32` | 0 | Ticks de vida que le quedan a un vex, ticks que ha vivido un endermite o tiempo de espera de un allay para duplicarse. |
| `flags` | `u32` | 4 | Bits 1 hay temporizador, 2 se requiere persistencia, 4 el allay puede duplicarse, 8 IA desactivada. Un vex sin límite devuelve cero ticks y deja el bit 1 a cero. |

### LiveCreeperFuse

Estado de la mecha de un creeper antes del siguiente tick. 24 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `elapsed` | `i32` | 0 | Ticks que el creeper lleva hinchándose. Una caída puede dejar un valor negativo si la mecha es corta. |
| `duration` | `i32` | 4 | Número de ticks al que explota el creeper. |
| `radius` | `i32` | 8 | Radio base de la explosión antes de que la carga lo duplique. |
| `direction` | `i32` | 12 | Sentido en el que cambia la hinchazón. |
| `flags` | `u32` | 16 | Bits 1 mecha encendida, 2 creeper cargado, 4 IA desactivada. |
| `reserved` | `u32` | 20 | Cero. |

### LiveCreeperEdit

Modifica la mecha del creeper al instante. Los campos que se omitan deben valer cero. 16 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `elapsed` | `i32` | 0 | Ticks transcurridos, desde cero hasta la duración resultante, ambos incluidos. |
| `duration` | `i32` | 4 | Duración de la mecha, de 1 a 32767 ticks. |
| `radius` | `i32` | 8 | Radio base de 0 a 64. |
| `fields` | `u32` | 12 | Bits 1 fijar tiempo transcurrido, 2 fijar duración, 4 fijar radio, 8 fijar encendido, 16 mecha encendida, 32 fijar carga, 64 cargado. Al apagar la mecha, el creeper empieza a deshincharse. |

### LiveBeeTimers

Contadores e indicadores de una abeja antes del siguiente tick. 24 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `without_nectar` | `i32` | 0 | Ticks sin néctar desde la polinización. |
| `hive_delay` | `i32` | 4 | Ticks que faltan para que pueda entrar en una colmena. |
| `crops` | `i32` | 8 | Número de cultivos que ha hecho crecer desde la polinización. |
| `since_sting` | `i32` | 12 | Ticks desde que picó la abeja. |
| `anger_ticks` | `i32` | 16 | Ticks de enfado restantes, hasta 2147483647. |
| `flags` | `u32` | 20 | Bits 1 lleva néctar, 2 ya ha picado, 4 está girando, 8 está polinizando, 16 IA desactivada. |

### LiveBeeEdit

Cambia a la vez los contadores e indicadores de una abeja. Los campos sin seleccionar deben valer cero. 24 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `without_nectar` | `i32` | 0 | Ticks sin néctar, de cero en adelante. Usa cero si la abeja va a llevar néctar. |
| `hive_delay` | `i32` | 4 | Espera de cero o más ticks antes de entrar en una colmena. |
| `crops` | `i32` | 8 | Cantidad de cultivos igual o superior a cero. |
| `since_sting` | `i32` | 12 | Ticks desde la picadura, de 0 a 1200. |
| `anger_ticks` | `i32` | 16 | Ticks de enfado, de cero en adelante. Cero acaba con el enfado, y una abeja con IA abandona su objetivo en el siguiente tick. |
| `fields` | `u32` | 20 | Bits 1 fijar ticks sin néctar, 2 fijar espera para la colmena, 4 fijar cultivos, 8 fijar ticks desde la picadura, 16 fijar enfado, 32 fijar néctar, 64 lleva néctar, 128 fijar si ha picado, 256 ya ha picado. |

### LiveRaid

Una incursión de un mundo. 64 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `ticks` | `i64` | 0 | Cuántos ticks lleva en marcha. |
| `id` | `i32` | 8 | Su ID en su mundo. Puede ser cero. |
| `raid_status` | `u32` | 12 | Un `LiveRaidStatus`. |
| `x` | `i32` | 16 | La x de su centro. |
| `y` | `i32` | 20 | La y de su centro. |
| `z` | `i32` | 24 | La z de su centro. |
| `omen` | `i32` | 28 | Su nivel de presagio, de 0 a 5. |
| `waves` | `i32` | 32 | Cuántas oleadas tiene antes de la extra. |
| `spawned` | `i32` | 36 | Cuántas oleadas han llegado, incluida la extra. |
| `raiders` | `i32` | 40 | Cuántos asaltantes tiene. |
| `heroes` | `i32` | 44 | Cuántos jugadores da `live_raid_heroes`. |
| `health` | `f32` | 48 | La salud de sus asaltantes cargados, en total. |
| `started` | `u32` | 52 | 1 cuando ya ha empezado a generar oleadas. |
| `active` | `u32` | 56 | 1 mientras su centro está cargado. |
| `bonus` | `u32` | 60 | 1 si tiene una oleada extra. |

### BlockSignals

Las señales de redstone en un bloque. Cada campo tiene 4 bits por lado, de 0 a 15: abajo en los 4 más bajos, y luego arriba, norte, sur, oeste y este. 16 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `received` | `u32` | 0 | Lo que el bloque de cada lado le da a este. |
| `direct` | `u32` | 4 | La energía directa que este recibe del bloque de cada lado, como la que un repetidor da al bloque que tiene delante. |
| `given` | `u32` | 8 | Lo que este bloque le da al de cada lado. |
| `dust` | `u32` | 12 | La energía del polvo de redstone de cada lado, 0 para cualquier otro bloque. |

### ServerPlaySettings

Ajustes de juego del servidor. Cada opción vale 1 si está activada y 0 si está desactivada. 88 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `view_distance` | `i32` | 0 | Distancia de visión configurada, en chunks. |
| `active_view_distance` | `i32` | 4 | Distancia de visión que usa el servidor, incluido el radio forzado. |
| `simulation_distance` | `i32` | 8 | Distancia de simulación en chunks. |
| `idle_minutes` | `i32` | 12 | Tiempo de inactividad en minutos. |
| `pause_seconds` | `i32` | 16 | Segundos que tarda en pausarse un servidor vacío. |
| `spawn_radius` | `i32` | 20 | Radio de protección del punto de aparición en bloques. |
| `max_world_size` | `i32` | 24 | Límite absoluto del borde del mundo en bloques. |
| `max_chained_updates` | `i32` | 28 | Límite de actualizaciones encadenadas de bloques vecinos. |
| `entity_range_percent` | `i32` | 32 | Alcance de envío de entidades en porcentaje. |
| `game_mode` | `i32` | 36 | `GameMode` predeterminado actual. |
| `difficulty` | `i32` | 40 | Dificultad de 0 (pacífica) a 3 (difícil). |
| `allow_flight` | `u32` | 44 | Permitir el vuelo. |
| `force_game_mode` | `u32` | 48 | Forzar el modo de juego predeterminado al entrar. |
| `hardcore` | `u32` | 52 | Modo extremo. |
| `generate_structures` | `u32` | 56 | Generar estructuras. |
| `hide_online_players` | `u32` | 60 | Ocultar los jugadores conectados en las respuestas de estado. |
| `accept_transfers` | `u32` | 64 | Aceptar transferencias. |
| `use_allowlist` | `u32` | 68 | Usar la lista de admitidos. |
| `enforce_allowlist` | `u32` | 72 | Volver a comprobar a los jugadores cuando cambie la lista de admitidos. |
| `secure_profiles` | `u32` | 76 | Valor configurado de `enforce-secure-profile`. |
| `status_replies` | `u32` | 80 | Responder a las solicitudes de estado. |
| `log_ips` | `u32` | 84 | Registrar las direcciones de red. |

### LoadedChunkCounts

Recuentos de los chunks completamente cargados de un mundo. 20 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `chunks` | `u32` | 0 | Número de chunks completamente cargados. |
| `block_entities` | `u32` | 4 | Posiciones distintas de entidades de bloque, incluidas las pendientes de carga. |
| `pending` | `u32` | 8 | Cuántas de esas posiciones siguen a la espera. |
| `tickers` | `u32` | 12 | Cuántas tienen asignada una función de actualización por tick. |
| `eligible` | `u32` | 16 | Cuántas funciones asignadas pasan las comprobaciones del chunk, del borde del mundo y de cuarentena. Una función puede seguir en reposo. |

### MiningPreview

Cómo se mina un bloque con el objeto en la mano. No comprueba los permisos, el alcance ni el botín. 32 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `state` | `u32` | 0 | El estado de bloque usado para el cálculo. |
| `base_speed` | `f32` | 4 | La velocidad que fijan las reglas de la herramienta antes de aplicar los modificadores del jugador. |
| `speed` | `f32` | 8 | La velocidad tras tener en cuenta los atributos, los efectos y si el jugador está en el agua o toca el suelo. |
| `progress` | `f32` | 12 | El avance de la rotura en un tick en modo supervivencia, de cero a uno. Es cero si el bloque es irrompible. |
| `damage_per_block` | `i32` | 16 | El coste de durabilidad que indica el componente de herramienta, o -1 si falta. |
| `needs_tool` | `u32` | 20 | Vale uno si el bloque requiere una herramienta adecuada para soltar objetos. |
| `correct_for_drops` | `u32` | 24 | Vale uno si la primera regla coincidente que indica si la herramienta es adecuada permite obtener objetos. |
| `creative` | `u32` | 28 | Vale uno si el componente de herramienta permite romper bloques en modo creativo. |

### LivingRecovery

Flechas, aguijones y protección contra golpes sucesivos de una entidad viva. Los tiempos disminuyen con cada tick de esa entidad. 24 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `arrows` | `i32` | 0 | El número de flechas clavadas en el cuerpo. |
| `arrow_ticks` | `i32` | 4 | Ticks hasta que se desprenda una flecha. Si hay flechas, cero inicia una nueva cuenta atrás. |
| `stingers` | `i32` | 8 | El número de aguijones de abeja clavados en el cuerpo. |
| `stinger_ticks` | `i32` | 12 | Ticks hasta que se desprenda un aguijón. Si hay aguijones, cero inicia una nueva cuenta atrás. |
| `damage_cooldown` | `i32` | 16 | Los ticks que quedan de espera entre daños. |
| `last_hurt` | `f32` | 20 | El umbral de daño de un golpe sucesivo. Puede diferir de la salud perdida. |

### RecoveryPatch

Cambios en la recuperación de una entidad viva que se aplican juntos. Deja a cero los valores sin seleccionar. 28 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `fields` | `u32` | 0 | Activa los bits 1 para las flechas, 2 para su temporizador, 4 para los aguijones, 8 para su temporizador, 16 para la espera entre daños y 32 para el umbral de los golpes sucesivos. Selecciona al menos un campo. |
| `arrows` | `i32` | 4 | El nuevo número de flechas, de 0 a 30. Cambiar solo el número conserva el temporizador. |
| `arrow_ticks` | `i32` | 8 | El nuevo temporizador de las flechas en ticks, mayor o igual a cero. |
| `stingers` | `i32` | 12 | El nuevo número de aguijones, de 0 a 30. Cambiar solo el número conserva el temporizador. |
| `stinger_ticks` | `i32` | 16 | El nuevo temporizador de los aguijones en ticks, mayor o igual a cero. |
| `damage_cooldown` | `i32` | 20 | La nueva espera entre daños en ticks, mayor o igual a cero. |
| `last_hurt` | `f32` | 24 | El nuevo umbral, finito y no negativo. |

### HitSource

Las reglas y la posición de la fuente de daño del golpe que produjo este evento. 32 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | La coordenada X, o cero si la posición de la fuente no es visible. |
| `y` | `f64` | 8 | La coordenada Y, o cero si la posición de la fuente no es visible. |
| `z` | `f64` | 16 | La coordenada Z, o cero si la posición de la fuente no es visible. |
| `flags` | `u32` | 24 | Los diez bits inferiores siguen a `DamageSource`. El bit 1024 indica una posición explícita. El bit 2048 indica que la entidad directa no es la causante. |
| `exhaustion` | `f32` | 28 | El agotamiento asociado al hambre que produce este tipo de daño antes de aplicar las reglas del jugador. |

### FishingHook

Un anzuelo de pesca tal como está ahora. Los contadores van en ticks y se dan tal como los tiene el anzuelo, así que uno que no corre puede ser cero o negativo. 88 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | Los 64 bits altos del UUID del pescador, que se conserva aunque no esté. `flags & 1` indica que está presente, aunque sea todo ceros. |
| `owner_least` | `u64` | 8 | Los 64 bits bajos del UUID del pescador. |
| `caught` | `u64` | 16 | El handle de la entidad enganchada, o 0. Con `flags & 2` activo, 0 significa que está en otra región o que ya no existe. El anzuelo suelta lo que ya no existe en su siguiente tick. |
| `state` | `u32` | 24 | Qué hace el anzuelo, un `FishingHookState`. |
| `timer` | `u32` | 28 | La cuenta atrás en marcha, un `FishingHookTimer`. |
| `wait` | `i32` | 32 | Ticks hasta que un pez empieza a acercarse. |
| `approach` | `i32` | 36 | Ticks hasta que pica el pez que se acerca. |
| `bite` | `i32` | 40 | Ticks hasta que el pez se escapa. |
| `out_of_water` | `i32` | 44 | Ticks que el anzuelo que flota ha pasado hace poco fuera del agua, hasta 10. Cada tick de vuelta en el agua resta uno. |
| `luck` | `i32` | 48 | La bonificación de suerte de la caña al lanzarla. |
| `lure` | `i32` | 52 | Ticks que la caña resta a cada espera, según estaba al lanzarla. |
| `fish_angle` | `f32` | 56 | Dónde está un pez que se acerca, en grados que pueden pasar de 360 en ambos sentidos. Está a `approach / 10` bloques del anzuelo, por el seno en X y el coseno en Z. |
| `flags` | `u32` | 60 | Bits: 1 UUID del pescador presente, 2 una entidad enganchada, 4 una picada, como la ven los clientes, 8 agua abierta, 16 Atracción acorta las esperas, 32 la lluvia acelera a un pez, 64 un techo lo frena. El juego solo comprueba el agua mientras un pez se acerca o pica. Si falla, el bit 8 queda desactivado hasta que ese pez se va. |
| `wait_min` | `i32` | 64 | La siguiente espera más corta posible, en ticks antes de restar `lure`. El valor del juego es 100. |
| `wait_max` | `i32` | 68 | La siguiente espera más larga posible. El valor del juego es 600. |
| `approach_min` | `i32` | 72 | El siguiente acercamiento más corto posible, en ticks. El valor del juego es 20. |
| `approach_max` | `i32` | 76 | El siguiente acercamiento más largo posible. El valor del juego es 80. |
| `angle_min` | `f32` | 80 | El primer ángulo desde el que puede partir el siguiente pez, en grados como en `fish_angle`. El valor del juego es 0. |
| `angle_max` | `f32` | 84 | El último ángulo desde el que puede partir el siguiente pez. El valor del juego es 360. |

### LiveHookEdit

Elige de dónde sortea un lance sus esperas y acercamientos posteriores. Los campos no seleccionados deben ser cero. 28 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `wait_min` | `i32` | 0 | La espera más corta en ticks antes de restar Atracción, al menos 1. |
| `wait_max` | `i32` | 4 | La espera más larga, al menos `wait_min`. Si Atracción acorta las esperas, debe ser mayor que el `lure` de la caña. |
| `approach_min` | `i32` | 8 | El acercamiento más corto en ticks, al menos 1. |
| `approach_max` | `i32` | 12 | El acercamiento más largo, de `approach_min` a 80. |
| `angle_min` | `f32` | 16 | El primer ángulo desde el que puede partir un pez, en grados, al menos -360. 0 es el sur y 90 es el este. |
| `angle_max` | `f32` | 20 | El último ángulo desde el que puede partir un pez, de `angle_min` a 360. |
| `fields` | `u32` | 24 | Bits 1 fijar las esperas, 2 fijar los acercamientos, 4 fijar los ángulos, 8 fijar Atracción, 16 Atracción acorta las esperas, 32 fijar la lluvia, 64 la lluvia acelera a un pez, 128 fijar el cielo, 256 un techo frena a un pez. |

### PlayerCounters

Lo que el servidor cuenta de un jugador. 40 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `idle_ms` | `i64` | 0 | Milisegundos desde que el jugador hizo algo por última vez, como los cuenta `player-idle-timeout`. |
| `attack_ticks` | `i32` | 8 | Ticks desde que la fuerza de su ataque volvió a empezar. |
| `attack_period` | `f32` | 12 | Ticks hasta un ataque completo con su velocidad de ataque. Infinito con una velocidad de 0. |
| `experience_cooldown` | `i32` | 16 | Ticks hasta que pueda recoger otro orbe de experiencia. Un valor negativo impide recoger orbes hasta que se cambie. Vuelve a 0 al reaparecer, al entrar y tras un reinicio en caliente. |
| `exhaustion` | `f32` | 20 | Agotamiento por hambre. Por encima de 4, el siguiente tick resta 4 y gasta un punto de saturación, o de alimento si ya no queda. |
| `food_timer` | `i32` | 24 | Ticks contados hasta la próxima vez que la comida lo cure o el hambre lo dañe. Solo lectura. |
| `warning_level` | `i32` | 28 | Advertencias de chilladores de sculk, de 0 a 4. |
| `since_warning` | `i32` | 32 | Ticks desde la última advertencia. Al llegar a 12000 el nivel baja en 1 y esto vuelve a empezar. |
| `warning_cooldown` | `i32` | 36 | Ticks hasta que un chillador pueda volver a advertirle. |

### PlayerCountersEdit

Cambia a la vez varios contadores de un jugador. Los campos no seleccionados deben ser cero. 24 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `experience_cooldown` | `i32` | 0 | Ticks hasta que pueda recoger otro orbe de experiencia. Un valor negativo impide recoger orbes hasta que se cambie. Vuelve a 0 al reaparecer, al entrar y tras un reinicio en caliente. |
| `exhaustion` | `f32` | 4 | Agotamiento por hambre, de 0 a 40. |
| `warning_level` | `i32` | 8 | Advertencias de chilladores, de 0 a 4. |
| `since_warning` | `i32` | 12 | Ticks desde la última advertencia, 0 o más. |
| `warning_cooldown` | `i32` | 16 | Ticks hasta que un chillador pueda volver a advertirle, 0 o más. |
| `fields` | `u32` | 20 | Bits 1 reinicia el ataque, 2 cuenta como activo ahora, 4 fija la espera de experiencia, 8 fija el agotamiento, 16 fija el nivel de advertencia, 32 fija los ticks desde la advertencia, 64 fija la espera de advertencias, 128 después advierte como un chillador, salvo durante la espera. |

### FoodRates

Con qué frecuencia la comida cura a un jugador y el hambre lo daña, en ticks. 12 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `saturated_heal_period` | `i32` | 0 | Ticks entre curaciones con 20 de alimento mientras quede saturación. Al menos 1, normalmente 10. |
| `heal_period` | `i32` | 4 | Ticks entre las demás curaciones, que requieren 18 de alimento o más. Al menos 1, normalmente 80. |
| `starve_period` | `i32` | 8 | Ticks entre daños con 0 de alimento. Al menos 1, normalmente 80. Un daño menos de 10 ticks después del último no hace nada. |

### MobNavigation

Cómo encuentra y sigue sus rutas un mob. 24 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bits: 1 puede flotar, 2 puede abrir puertas, 4 puede pasar por puertas abiertas, 8 está en una ruta. |
| `way` | `u32` | 4 | Cómo se desplaza: 0 camina, 1 camina y trepa, 2 camina y nada, 3 vuela, 4 nada. |
| `most_nodes` | `i32` | 8 | El máximo de nodos que visita una búsqueda. |
| `length` | `f32` | 12 | Hasta dónde puede llegar una ruta, en bloques. |
| `speed` | `f64` | 16 | El multiplicador de velocidad con el que siguió una ruta por última vez. 1 es la velocidad normal al andar. |

### MobBehavior

Cómo se comporta un mob por su cuenta. 16 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bits: 1 actúa por su cuenta, salvo que tenga `NoAI`, 2 está a una luz del día que le prendería fuego si ardiera, 4 desaparece en pacífico. |
| `peaceful` | `u32` | 4 | Lo que un plugin eligió para él en pacífico: 0 nada, así que decide su tipo, 1 desaparece, 2 se queda. |
| `head_turn` | `f32` | 8 | Cuántos grados gira la cabeza por tick cuando mira algo. |
| `head_tilt` | `f32` | 12 | Cuántos grados mira hacia arriba o hacia abajo como máximo. |
