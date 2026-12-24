---
title: Tipos
description: Las enumeraciones de calcite_v1 y las disposiciones de sus registros en bloque.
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

### ChunkLayer

Lo que `chunk_layer` lee de un chunk.

| Valor | Número | Significado |
| --- | --- | --- |
| `biomes` | 0 | Sus biomas. |
| `sky_light` | 1 | Su luz del cielo. |
| `block_light` | 2 | Su luz de los bloques. |
| `blocks` | 3 | Sus bloques. |

### BlockMirror

La dirección en la que se refleja una selección de bloques antes de girarla.

| Valor | Número | Significado |
| --- | --- | --- |
| `none` | 0 | No se refleja la selección. |
| `left_right` | 1 | Invierte el eje Z e intercambia el norte y el sur. |
| `front_back` | 2 | Invierte el eje X e intercambia el este y el oeste. |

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
| `threw` | 1414025815 | Salió una excepción de él. A quien dio el comando más externo que se está ejecutando se le dice que falló, con la salida de la llamada como motivo, y lo que aún espera en su cola se descarta, como cuando un comando del propio juego lanza una excepción. |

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

### AccessList

Una lista que dice quién puede entrar o qué puede hacer.

| Valor | Número | Significado |
| --- | --- | --- |
| `operators` | 0 | Los operadores. |
| `whitelist` | 1 | La lista blanca. |
| `bans` | 2 | Los jugadores bloqueados. |
| `ip_bans` | 3 | Las direcciones IP bloqueadas. |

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

### PackSource

A partir de qué crea el paquete `resource_pack_publish`.

| Valor | Número | Significado |
| --- | --- | --- |
| `file` | 0 | Un zip terminado en `plugins/<id>/files/`, que se sirve exactamente como está. |
| `folder` | 1 | Una carpeta en `plugins/<id>/files/`, que Calcite comprime. Se omiten los nombres que empiezan por un punto. |
| `zip` | 2 | Los bytes de un zip terminado, que se sirven exactamente como están. |
| `entries` | 3 | Archivos que Calcite comprime: un compuesto NBT sin nombre de cada ruta del paquete, como `assets/minecraft/lang/en_us.json`, a sus bytes en un array de bytes. |

### SocketKind

Los tipos de sockets asíncronos.

| Valor | Número | Significado |
| --- | --- | --- |
| `tcp` | 0 | Una conexión TCP. |
| `udp` | 1 | Un socket UDP. |
| `websocket` | 2 | Una conexión WebSocket. |
| `tls` | 3 | Una conexión TCP cifrada con TLS, a un servidor cuyo certificado siempre se comprueba. Los certificados en PEM tras un salto de línea en la dirección sustituyen a los del sistema. |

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
| `callback` | 11 | Una función de retorno de un bloque o tipo de entidad personalizados, según `callbacks`. Se invoca en el plugin que registró el tipo. El objetivo es el identificador de la entrada del registro del tipo. La entrada es el bit `BlockCallback` o `EntityCallback` en un u32 en orden de bytes de menor a mayor, seguido de la disposición que indique la función. Se ejecuta en el hilo del tick, en la región del bloque o la entidad y dentro del presupuesto del tick. `use`, `break` e `interact` se ejecutan al actuar el jugador, el `tick` de una entidad y después su `physics` al acabar su turno, su `hurt` después de la cadena de combate, y `neighbor`, `place`, `tick` y `random_tick` de un bloque al concluir el paso que los provocó, en el orden en que se produjeron. Puede leer y cambiar los bloques de su región. La respuesta puede estar vacía. Para `use` e `interact` puede devolver un byte: 1 indica que el plugin se ocupó de la acción y no se ejecuta el código de la plantilla. Para `hurt` puede devolver un byte: 1 acepta el golpe. Para `physics` puede devolver un `Vec3`. Para `neighbor`, `tick`, `random_tick` y `place` puede devolver un u32 en orden de bytes de menor a mayor con un retraso de 1 a 72000 ticks, para programar un tick en esa posición si el bloque sigue en el mismo estado. Cualquier otra respuesta se considera un fallo. Una llamada fallida no hace nada más. |
| `dialog` | 12 | La primera respuesta válida del jugador a un diálogo virtual se envía solo al plugin propietario y se procesa con el presupuesto de cliente. El objetivo es el identificador del objeto virtual. La entrada es un compuesto NBT con `player` (un Long con el identificador del jugador), `button` (un Int, con índice desde cero) y `fields` (un compuesto con los campos del diálogo por nombre: un String no confiable para un cuadro de texto, el ID elegido como String para una elección, 0 o 1 como Byte para una casilla y un Float para un control deslizante). Devuelve un estado, no un paquete. |
| `service_undo` | 13 | Se deshizo una llamada a un servicio que solicitó el aviso. Se entrega al terminar la llamada exterior, en el ámbito de la llamada original, con su identificador de servicio y su entrada. |
| `frame` | 14 | Una trama de protocolo en bruto en una conexión reclamada por este plugin con `connection_translate`, o su aviso de cierre o de inicio de sesión aceptado. `target` empaqueta el estado del protocolo (`target & 0xFF`), `FrameDirection` (`(target >> 8) & 0xFF`: 0 hacia el servidor, 1 hacia el cliente, 2 cerrada, 3 aceptada) y el ID de paquete en red (`target >> 16`, o 0 en `closed` y `accepted`). La entrada (`packet_read` o `invocation_input`) es el cuerpo del paquete sin longitud ni ID, vacío en `closed`, o el perfil NBT definitivo en `accepted`. Usa `packet_cancel` para descartar, `packet_replace` para mantener el mismo ID con otro cuerpo, `frame_replace` para cambiar ID y cuerpo, y `frame_emit` para emitir tramas extra en cualquier dirección (solo `clientbound` en `accepted`). En `closed`, la llamada es de solo lectura. Si una llamada `frame` falla, Calcite falla en modo cerrado y desconecta al cliente. |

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
| `neighbor` | 1 | `neighborChanged`: cambió un bloque vecino. Se ejecuta después de la lógica de la plantilla, si el bloque sigue en ese estado. La entrada es `BlockNeighborCall`. |
| `tick` | 2 | `tick`: se ejecutó un tick programado en esa posición. Se ejecuta después de la lógica de la plantilla. La entrada es `BlockTickCall`. |
| `random_tick` | 4 | `randomTick`: el bloque recibió un tick aleatorio. Sus estados reciben ticks aleatorios. Se ejecuta después de la lógica de la plantilla. La entrada es `BlockTickCall`. |
| `use` | 8 | `useWithoutItem` y `useItemOn`: un jugador usó el bloque. Se ejecuta antes de la lógica de la plantilla. La entrada es `BlockUseCall`. |
| `break` | 16 | `playerDestroy`: un jugador rompió el bloque. Se ejecuta después de la lógica de la plantilla. La entrada es `BlockBreakCall`. |
| `place` | 32 | `onPlace`: se colocó el bloque. Se ejecuta después de la lógica de la plantilla. La entrada es `BlockPlaceCall`. |

### EntityCallback

Las funciones de retorno de un tipo de entidad personalizado, un bit por función según los nombres de `callbacks` en su definición.

| Valor | Número | Significado |
| --- | --- | --- |
| `tick` | 1 | Su tick, después del de la plantilla. La entrada es `EntityTickCall`. |
| `physics` | 2 | Su movimiento y su física. La entrada es `EntityPhysicsCall`. Se ejecuta después de `tick`; devuelve un `Vec3` para mover la entidad con colisiones o nada para dejarla en su sitio. |
| `collide` | 4 | Su colisión con otras entidades. La entrada es `EntityCollideCall`. Solo notifica solapamientos; no empuja. |
| `interact` | 8 | La interacción de un jugador con la entidad, antes de la lógica de la plantilla. La entrada es `EntityInteractCall`. |
| `hurt` | 16 | El daño que recibe. La entrada es `EntityHurtCall`. Se ejecuta después de la cadena de combate; 1 acepta el golpe y 0 o ninguna respuesta lo ignora. |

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
| `natural` | 0 | Aparición natural. |
| `spawner` | 1 | Un generador o un generador de pruebas. |
| `spawn_egg` | 2 | Un huevo generador. |
| `breeding` | 3 | Reproducción. |
| `command` | 4 | Un comando. |
| `plugin` | 5 | Un plugin. |
| `chunk_generation` | 6 | Generación de chunks. |
| `structure` | 7 | Una estructura. |
| `conversion` | 8 | La conversión de otra entidad, como al curar a un aldeano zombi. |
| `other` | 9 | Cualquier otro caso. |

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

### AsyncWaitEnd

Qué puso fin a un `async_wait`.

| Valor | Número | Significado |
| --- | --- | --- |
| `result` | 0 | Una de las operaciones del plugin tiene un resultado, o un socket un mensaje. |
| `time_up` | 1 | No llegó nada en el tiempo pedido. |
| `limit` | 2 | No llegó nada en el tiempo que el servidor tiene para ello. |
| `nothing` | 3 | El plugin no tiene ninguna operación en curso, así que no puede llegar nada. |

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

### BlockLook

Cómo es un bloque donde está, aparte de su estado. 48 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `biome` | `u64` | 0 | Su bioma, una entrada de registro. |
| `light` | `i32` | 8 | La más fuerte entre la luz del cielo y la de los bloques, de 0 a 15, igual de noche que de día. |
| `sky_light` | `i32` | 12 | La luz que recibe del cielo. |
| `block_light` | `i32` | 16 | La luz que recibe de los bloques. |
| `power` | `u32` | 20 | La señal de redstone que da el bloque hacia cada lado, cuatro bits por lado: abajo, arriba, norte, sur, oeste y este. |
| `around` | `u32` | 24 | La señal que da hacia este bloque el que está junto a cada lado, de la misma forma. |
| `direct_power` | `i32` | 28 | La señal más fuerte que le dan directamente los bloques de alrededor. |
| `temperature` | `f32` | 32 | La temperatura que hace ahí, que baja con la altura. |
| `downfall` | `f32` | 36 | Lo húmedo que es el bioma. |
| `stands` | `u32` | 40 | 1 si el estado por el que se pregunta puede quedarse ahí; si no, 0. |
| `working` | `u32` | 44 | Para un contenedor con tapa, cuántos jugadores lo tienen abierto, y 65536 más mientras un plugin lo mantiene abierto. Para un canalizador, 1 mientras está activo. Para una campana, dos números de 16 bits: en la mitad baja, los ticks que lleva agitándose más 1; en la mitad alta, los ticks que lleva resonando más 1; cada uno 0 mientras no lo hace. 0 para cualquier otro bloque. |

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
| `moved` | `u32` | 28 | 1 si lo movió un pistón, y 0 en otro caso. |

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

La función de retorno `hurt` de una entidad personalizada, después de los 4 bytes que codifican el bit de la función. Se ejecuta después de la cadena de combate; 1 acepta el golpe y 0 o ninguna respuesta lo ignora. 40 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | El identificador de la entidad. |
| `world` | `u64` | 8 | El identificador del mundo. |
| `damage_type` | `u64` | 16 | El identificador `registry_entry` del tipo de daño. |
| `attacker` | `u64` | 24 | El identificador del atacante, o 0 si no hay atacante. |
| `amount` | `f32` | 32 | La cantidad de daño. |
| `reserved` | `u32` | 36 | Cero. |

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

### DataFolderStat

Lo que encontró `data_folder_stat`. 24 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `size` | `u64` | 0 | El tamaño del archivo en bytes, 0 si es una carpeta. |
| `modified` | `i64` | 8 | Cuándo cambió por última vez, en milisegundos desde 1970. |
| `kind` | `u32` | 16 | Un `DataFolderKind`. |
| `reserved` | `u32` | 20 | Cero. |

### AsyncWait

En qué acabó `async_wait`. 16 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `op` | `u64` | 0 | La operación, para `async_result`, o 0 si no llegó nada. |
| `waited_ms` | `u32` | 8 | Cuánto tiempo se detuvo el servidor, en milisegundos, tal como consta en el registro de entradas. `server_now_millis` sigue siendo el que era. |
| `end` | `u32` | 12 | Un `AsyncWaitEnd`. |

### DataFolderSpace

Lo que encontró `data_folder_space`, todo en bytes. 24 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `total` | `u64` | 0 | El tamaño del disco. |
| `free` | `u64` | 8 | Cuánto está libre, incluido lo que el sistema se reserva. |
| `usable` | `u64` | 16 | Cuánto puede llenar el servidor. |
