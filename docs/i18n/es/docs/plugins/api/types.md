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

### DataOwner

A qué pertenece un registro almacenado y con qué se desplaza (D36).

| Valor | Número | Significado |
| --- | --- | --- |
| `global` | 0 | La instancia global del plugin. La clave es 0. |
| `player` | 1 | Un jugador, identificado por su identificador y almacenado por UUID. |
| `entity` | 2 | Una entidad, identificada por su identificador y almacenada por UUID. |
| `chunk` | 3 | Un chunk identificado por su identificador, que se desplaza con las divisiones y fusiones de regiones. |
| `world` | 4 | Un mundo, identificado por su identificador. |

### Lifetime

Cuánto dura un registro almacenado.

| Valor | Número | Significado |
| --- | --- | --- |
| `saved` | 0 | Se guarda junto al mundo al guardar automáticamente y al apagar el servidor, y también en el diario de rescate. |
| `session` | 1 | Se conserva en memoria hasta que desaparece su dueño o se detiene el servidor, y se mantiene durante los reinicios en caliente. |

### TaskOwner

A qué sigue una tarea programada. Al dispararse, se ejecuta en la región en la que esté su dueño.

| Valor | Número | Significado |
| --- | --- | --- |
| `global` | 0 | La instancia global. La clave es 0. |
| `player` | 1 | Un jugador, que se descarta al cerrar sesión. |
| `entity` | 2 | Una entidad, que se descarta al eliminarse. |
| `chunk` | 3 | Un chunk, que se descarta al descargarse. |

### MessageTarget

El destino de un mensaje. Los mensajes se entregan en la barrera, en orden ascendente de ID del remitente y luego por orden de envío (D50).

| Valor | Número | Significado |
| --- | --- | --- |
| `global` | 0 | La instancia global del plugin. La clave es 0. |
| `player` | 1 | La región en la que está un jugador. |
| `entity` | 2 | La región en la que está una entidad. |
| `chunk` | 3 | La región que contiene un chunk. |

### ProviderMode

Cómo un proveedor reclama un sistema del juego.

| Valor | Número | Significado |
| --- | --- | --- |
| `wrap` | 0 | Envuelve al siguiente proveedor, al que puede llamar con `provider_call_next`. Las envolturas se componen en orden de prioridad. |
| `replace` | 1 | Reemplaza por completo el sistema para su objetivo. Solo un plugin gana por objetivo. Los conflictos quedan en el registro y se notifican a los operadores por el chat. |

### VirtualKind

Los tipos de objetos que solo existen en paquetes.

| Valor | Número | Significado |
| --- | --- | --- |
| `fake_block` | 0 | Bloques mostrados en lugar de los reales. |
| `fake_entity` | 1 | Una entidad que solo existe en paquetes, incluidas las entidades de exhibición. |
| `hologram` | 2 | Líneas de texto que flotan en una posición. |
| `boss_bar` | 3 | Una barra de jefe. |
| `scoreboard` | 4 | Un objetivo de la barra lateral o un equipo mostrado sin modificar el marcador del mundo. |
| `tab_list` | 5 | Una entrada sintética en la lista de la tecla Tab del jugador. |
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
| `callback` | 11 | Una función de retorno de un bloque o tipo de entidad personalizados, según `callbacks`. Se invoca en el plugin que registró el tipo. El objetivo es el identificador de la entrada del registro del tipo. La entrada es el bit `BlockCallback` o `EntityCallback` en un u32 en orden de bytes de menor a mayor, seguido de la disposición que indique la función. Se ejecuta en el hilo del tick, en la región del bloque o la entidad y dentro del presupuesto del tick. `use`, `break` e `interact` se ejecutan al actuar el jugador, el `tick` de una entidad al acabar su turno, y `neighbor`, `place`, `tick` y `random_tick` de un bloque al concluir el paso que los provocó, en el orden en que se produjeron. Puede leer los bloques de su región con `block_get`, `blocks_read` y `world_top_y`. La respuesta puede estar vacía. Para `use` e `interact` puede devolver un byte: 1 indica que el plugin se ocupó de la acción y no se ejecuta el código de la plantilla. Para `neighbor`, `tick`, `random_tick` y `place` puede devolver un u32 en orden de bytes de menor a mayor con un retraso de 1 a 72000 ticks, para programar un tick en esa posición si el bloque sigue en el mismo estado. Cualquier otra respuesta se considera un fallo. Una llamada fallida no hace nada más. |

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
| `physics` | 2 | Su movimiento y su física. La entrada es `EntityPhysicsCall`. Todavía no se invoca. |
| `collide` | 4 | Su colisión con otras entidades. La entrada es `EntityCollideCall`. Todavía no se invoca. |
| `interact` | 8 | La interacción de un jugador con la entidad, antes de la lógica de la plantilla. La entrada es `EntityInteractCall`. |
| `hurt` | 16 | El daño que recibe. La entrada es `EntityHurtCall`. Todavía no se invoca. |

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

Por qué se movió un jugador.

| Valor | Número | Significado |
| --- | --- | --- |
| `walk` | 0 | El movimiento del propio jugador. |
| `teleport` | 1 | Un teletransporte. |
| `vehicle` | 2 | Un vehículo que monta el jugador. |
| `pushed` | 3 | Por el empuje de una entidad, un pistón o el agua. |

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
| `surface` | 3 | Aplica las reglas de superficie. |
| `carvers` | 4 | Excava cuevas y cañones. |
| `features` | 5 | Coloca elementos del terreno y piezas de estructuras. |
| `initial_mobs` | 6 | Genera las primeras criaturas del chunk. |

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

## Disposiciones {#layouts}

Las disposiciones son registros fijos little-endian, iguales en C, Calx y WASM. Los desplazamientos y tamaños se expresan en bytes.

### Uuid

A UUID as its two halves, as Java's `UUID` holds it. 16 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `most` | `u64` | 0 | The most significant 64 bits. |
| `least` | `u64` | 8 | The least significant 64 bits. |

### BlockPos

A block position. 12 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `x` | `i32` | 0 | X. |
| `y` | `i32` | 4 | Y. |
| `z` | `i32` | 8 | Z. |

### Vec3

A position or vector. 24 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | X. |
| `y` | `f64` | 8 | Y. |
| `z` | `f64` | 16 | Z. |

### Location

A world, a position and a rotation. 40 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `f64` | 8 | X. |
| `y` | `f64` | 16 | Y. |
| `z` | `f64` | 24 | Z. |
| `yaw` | `f32` | 32 | Yaw, in degrees. |
| `pitch` | `f32` | 36 | Pitch, in degrees. |

### BlockBox

A box of blocks, both corners inclusive. Bulk block buffers hold one `u32` state per block, in Y, then Z, then X order. 24 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `min_x` | `i32` | 0 | The lowest X. |
| `min_y` | `i32` | 4 | The lowest Y. |
| `min_z` | `i32` | 8 | The lowest Z. |
| `max_x` | `i32` | 12 | The highest X. |
| `max_y` | `i32` | 16 | The highest Y. |
| `max_z` | `i32` | 20 | The highest Z. |

### EntitySnapshot

An entity as it was when the call was made. 96 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `kind` | `u64` | 8 | The entity type's `registry_entry` handle. |
| `uuid_most` | `u64` | 16 | The most significant half of its UUID. |
| `uuid_least` | `u64` | 24 | The least significant half of its UUID. |
| `x` | `f64` | 32 | X. |
| `y` | `f64` | 40 | Y. |
| `z` | `f64` | 48 | Z. |
| `vx` | `f64` | 56 | Velocity along X, in blocks per tick. |
| `vy` | `f64` | 64 | Velocity along Y, in blocks per tick. |
| `vz` | `f64` | 72 | Velocity along Z, in blocks per tick. |
| `yaw` | `f32` | 80 | Yaw, in degrees. |
| `pitch` | `f32` | 84 | Pitch, in degrees. |
| `health` | `f32` | 88 | Health, or 0 for an entity that isn't living. |
| `flags` | `u32` | 92 | Bits: 1 on ground, 2 sneaking, 4 sprinting, 8 on fire, 16 invisible, 32 glowing, 64 living, 128 a player. |

### PlayerInfo

A player in the directory, as of the start of the tick. 88 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | The player's handle. |
| `world` | `u64` | 8 | The world they're in. |
| `uuid_most` | `u64` | 16 | The most significant half of their UUID. |
| `uuid_least` | `u64` | 24 | The least significant half of their UUID. |
| `x` | `f64` | 32 | X. |
| `y` | `f64` | 40 | Y. |
| `z` | `f64` | 48 | Z. |
| `game_mode` | `u32` | 56 | Their `GameMode`. |
| `ping_ms` | `u32` | 60 | Their latency, in milliseconds. |
| `name_len` | `u32` | 64 | How many bytes of `name` are used. |
| `name` | `u8[16]` | 68 | Empty if the name does not fit in 16 ASCII bytes. Use `player_name` for the full name. |
| `reserved` | `u32` | 84 | Zero. |

### ChunkSection

A 16x16x16 chunk section in bulk: runtime block-state IDs and biome indexes, as they cross the ABI once per section. 16648 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `states` | `u32[4096]` | 0 | Block-state IDs, at index `(y * 16 + z) * 16 + x`. |
| `biomes` | `u32[64]` | 16384 | Biome runtime IDs per 4x4x4 cell, at index `(y * 4 + z) * 4 + x`. |
| `non_air` | `u32` | 16640 | How many states aren't air. The host recounts it on write. |
| `reserved` | `u32` | 16644 | Zero. |

### StageInfo

The chunk stage a worldgen invocation works on. 40 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `dimension` | `u64` | 8 | The dimension type's `registry_entry` handle. |
| `chunk_x` | `i32` | 16 | The chunk's X. |
| `chunk_z` | `i32` | 20 | The chunk's Z. |
| `min_y` | `i32` | 24 | The world's lowest block Y. |
| `height` | `i32` | 28 | The world's height in blocks. |
| `stage` | `u32` | 32 | The `WorldgenStage`. |
| `reserved` | `u32` | 36 | Zero. |

### Abilities

A player's abilities, as vanilla keeps them and sends them in its player abilities packet. 12 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bits: 1 invulnerable, 2 flying, 4 may fly, 8 builds instantly (creative). |
| `fly_speed` | `f32` | 4 | Flying speed; vanilla's default is 0.05. |
| `walk_speed` | `f32` | 8 | Walking speed; vanilla's default is 0.1. |

### BlockTickCall

A custom block's `tick` or `random_tick` callback, after the 4-byte callback bit. 24 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |

### BlockNeighborCall

A custom block's `neighbor` callback, after the 4-byte callback bit. 40 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |
| `source` | `u64` | 24 | The `registry_entry` handle of the block whose change this is, as vanilla's `neighborChanged` gets it. |
| `moved` | `u32` | 32 | 1 where a piston moved it, else 0. |
| `orientation` | `u32` | 36 | The index of the vanilla `Orientation` the update came with, `getIndex`, from 0 to 47, where the world has `redstone_experiments`; else 4294967295, `u32` max. |

### BlockUseCall

A custom block's `use` callback, after the 4-byte callback bit. 72 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |
| `player` | `u64` | 24 | The player's handle. |
| `hand` | `u32` | 32 | 0 for the main hand, 1 for the off hand. |
| `face` | `u32` | 36 | The face clicked: 0 down, 1 up, 2 north, 3 south, 4 west, 5 east. |
| `flags` | `u32` | 40 | Bits: 1 sneaking, 2 an item in that hand. |
| `reserved` | `u32` | 44 | Zero. |
| `hit_x` | `f64` | 48 | Where the click hit, X. |
| `hit_y` | `f64` | 56 | Where the click hit, Y. |
| `hit_z` | `f64` | 64 | Where the click hit, Z. |

### BlockBreakCall

A custom block's `break` callback, after the 4-byte callback bit. 32 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The runtime block-state ID it had. |
| `player` | `u64` | 24 | The player's handle. |

### BlockPlaceCall

A custom block's `place` callback, after the 4-byte callback bit. 32 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |
| `old` | `u32` | 24 | The runtime block-state ID it replaced. |
| `moved` | `u32` | 28 | 1 where a piston moved it, else 0. |

### EntityTickCall

A custom entity's `tick` callback, after the 4-byte callback bit. 48 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `x` | `f64` | 16 | X. |
| `y` | `f64` | 24 | Y. |
| `z` | `f64` | 32 | Z. |
| `ticks` | `u32` | 40 | How many ticks it has lived, this one included. |
| `reserved` | `u32` | 44 | Zero. |

### EntityInteractCall

A custom entity's `interact` callback, after the 4-byte callback bit. 56 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `player` | `u64` | 16 | The player's handle. |
| `hand` | `u32` | 24 | 0 for the main hand, 1 for the off hand. |
| `flags` | `u32` | 28 | Bits: 1 the point below is set, 2 sneaking. |
| `x` | `f64` | 32 | Where the player clicked on it, from its position, X. |
| `y` | `f64` | 40 | Where the player clicked on it, from its position, Y. |
| `z` | `f64` | 48 | Where the player clicked on it, from its position, Z. |

### EntityPhysicsCall

A custom entity's `physics` callback, after the 4-byte callback bit. Not called yet. 72 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `x` | `f64` | 16 | X. |
| `y` | `f64` | 24 | Y. |
| `z` | `f64` | 32 | Z. |
| `vx` | `f64` | 40 | Motion along X, in blocks per tick. |
| `vy` | `f64` | 48 | Motion along Y, in blocks per tick. |
| `vz` | `f64` | 56 | Motion along Z, in blocks per tick. |
| `flags` | `u32` | 64 | Bits: 1 on ground. |
| `reserved` | `u32` | 68 | Zero. |

### EntityCollideCall

A custom entity's `collide` callback, after the 4-byte callback bit. Not called yet. 32 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `other` | `u64` | 16 | The other entity's handle. |
| `other_kind` | `u64` | 24 | The other entity's type, its `registry_entry` handle. |

### EntityHurtCall

A custom entity's `hurt` callback, after the 4-byte callback bit. Not called yet. 40 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `damage_type` | `u64` | 16 | The damage type's `registry_entry` handle. |
| `attacker` | `u64` | 24 | The attacker's handle, or 0 for none. |
| `amount` | `f32` | 32 | The damage. |
| `reserved` | `u32` | 36 | Zero. |

### DamageSource

What a hit's damage came from, as `combat` ops get it. 56 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `damage_type` | `u64` | 0 | The damage type's `registry_entry` handle. |
| `attacker` | `u64` | 8 | The entity it's credited to, `getEntity`, as an entity handle; 0 for none. |
| `direct` | `u64` | 16 | The entity that dealt it, `getDirectEntity`, such as an arrow, as an entity handle; 0 for none. |
| `x` | `f64` | 24 | X of where it came from, `getSourcePosition`, where `flags` has 512. |
| `y` | `f64` | 32 | Y of where it came from. |
| `z` | `f64` | 40 | Z of where it came from. |
| `flags` | `u32` | 48 | Bits, from its damage type's tags: 1 bypasses armor, 2 bypasses effects, 4 bypasses resistance, 8 bypasses enchantments, 16 bypasses the damage cooldown, 32 a projectile, 64 an explosion, 128 no knockback, 256 scales with difficulty; and 512 it has a source position. |
| `reserved` | `u32` | 52 | Zero. |

### DamageIn

What `combat`'s `damage` op works from: vanilla's inputs to its armor, Resistance, protection and witch reductions, with what vanilla draws for them already drawn. 28 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | The damage reaching armor, after the hurt's own changes and the damage cooldown. |
| `armor` | `f32` | 4 | The victim's armor after the hit's wear, its `armor` attribute rounded down, also where the damage bypasses armor. |
| `toughness` | `f32` | 8 | Its `armor_toughness` attribute after the hit's wear. |
| `armor_share` | `f32` | 12 | Where `flags` has 1, the share of the damage armor takes after the weapon's `armor_effectiveness` effects, from 0 to 1, as drawn; vanilla's armor formula applies otherwise. |
| `protection` | `f32` | 16 | The protection its enchanted equipment gives against the damage, as drawn; 0 where vanilla draws none, as where Resistance took all of it. |
| `resistance` | `i32` | 20 | The amplifier of its Resistance effect, -1 for none. |
| `flags` | `u32` | 24 | Bits: 1 `armor_share` holds the weapon's armor effectiveness, 2 the victim is a witch, 4 it hurt itself, 8 the damage type is in `#witch_resistant_to`. |

### CooldownIn

What `combat`'s `invulnerability` op works from: a hit and its victim's damage cooldown. 12 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | The hit's damage, after the hurt's own changes. |
| `last_hurt` | `f32` | 4 | The damage of the hit that began the cooldown, `lastHurt`. |
| `cooldown` | `i32` | 8 | The ticks of cooldown left, `invulnerableTime`. |

### CooldownOut

What `combat`'s `invulnerability` op answers. 8 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `outcome` | `u32` | 0 | The `HitCooldown`. |
| `cooldown` | `i32` | 4 | For `full`, the cooldown to start, from 0 to 1200 ticks; vanilla's is 20. Ignored otherwise. |

### KnockbackIn

What `combat`'s `knockback` op works from: vanilla's inputs to its push, with the way vanilla draws for it already drawn. 48 bytes, con alineación de 8.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `strength` | `f64` | 0 | How hard vanilla pushes before the victim's resistance: 0.4 for `hurt` and `sweep`, the attack's for `attack`, 0.5 for `shield`, six tenths of the weapon's knockback for `projectile`, and for `explosion`, how near its middle the victim is, times how much of the victim it sees, times its knockback multiplier, as a wind charge sets it. |
| `resistance` | `f64` | 8 | What the victim resists of it: its `knockback_resistance` attribute, or for `explosion` its `explosion_knockback_resistance` as the explosion's hurt left it. |
| `x` | `f64` | 16 | X of the way. For `hurt`, `attack`, `sweep` and `shield`, the way across it's pushed back from, as vanilla's `knockback` takes it, not a unit long; for `projectile`, the arrow's motion across; for `explosion`, a unit long away from the middle, or zero. |
| `y` | `f64` | 24 | Y of the way: for `explosion`, else 0. |
| `z` | `f64` | 32 | Z of the way. |
| `kind` | `u32` | 40 | The `KnockbackKind`. |
| `flags` | `u32` | 44 | Bits: 1 vanilla drew the way from the victim's random, as it does where the way it was given has `x * x + z * z` under 1.0E-5 and resistance leaves a push. |

### BlockRuleAnswer

What `block_rules`' `neighbor_changed` op answers. 8 bytes, con alineación de 4.

| Campo | Tipo | Desplazamiento | Significado |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | The `BlockRuleAction`. |
| `state` | `u32` | 4 | For `set`, the runtime block-state ID the block becomes. Ignored otherwise. |
