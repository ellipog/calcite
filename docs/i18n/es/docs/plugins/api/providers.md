---
title: Proveedores
description: Todos los sistemas del juego que puede sustituir un plugin, como la generación de mundos, el combate y el botín, con las llamadas que recibe cada uno.
---

# Proveedores

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Un plugin reclama un proveedor con `provider_claim`, para un objetivo o para todos, y lo envuelve o reemplaza. El host invoca `calcite_v1_on_call` con `CallKind.provider` y el identificador de la reclamación. La entrada empieza con el ID de operación como `u32` little-endian y el plugin establece la salida con `invocation_output`. Una envoltura llama a `provider_call_next`; un reemplazo puede llamar a `provider_call_vanilla`. Si dos plugins reemplazan un objetivo de un proveedor exclusivo, gana el de mayor prioridad, salvo que `plugins/overrides.toml` indique otra cosa. Se registra el conflicto y se avisa a los operadores por chat.

## worldgen

Genera chunks de una dimensión en los hilos de chunks, de forma completa o por etapas. Reemplazar una etapa deja las demás a vanilla.

| ID | Desde | Ámbito | Funcionalidad | Exclusivo |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | worldgen | `worldgen` | sí |

| Operación | ID | Descripción | Entrada | Salida |
| --- | --- | --- | --- | --- |
| `stage` | 0 | Ejecuta una etapa `WorldgenStage` para un chunk. | ID de operación. Lee el chunk con `worldgen_stage` y sus secciones con `worldgen_section_read`. | Para `structure_starts`, devuelve con `invocation_output` una lista NBT de compuestos de inicio en el formato de guardado. Un inicio no válido invalida el resultado entero. Para `complete`, devuelve 16 IDs de bioma (u32 little-endian, X varía antes que Z) para las secciones de aire omitidas. Las secciones escritas usan 64 IDs propios (X, luego Z, luego Y), uno por cubo de 4 × 4 × 4 bloques. Las demás etapas no devuelven nada: usa las funciones de generación de mundos para escribir secciones, mapas de altura, entidades y entidades de bloque. |
| `spawn_position` | 1 | Elige el punto de aparición del mundo. | ID de operación, seguido del identificador del mundo como `u64` little-endian. | Un `BlockPos`. |
| `locate_structure` | 2 | Busca la estructura más cercana para `/locate`. | El ID de la operación, después un objeto NBT: `structure`, el ID o la etiqueta con `#` que se pidió, `structures`, una lista de los ID que representa, y `from` como matriz de enteros con X, Y y Z. | Un `BlockPos`, o nada si no hay ninguna en el alcance. |
| `init` | 3 | Opta con `provider_claim_ops`. Se ejecuta la primera vez que la copia del trabajador usa la reclamación. La entrada de etapa añade los bytes de caché tras el ID de operación. | ID de operación, semilla bruta (`i64`), Y mínima y altura (`i32`), todos en orden little-endian, seguidos del ID del mundo en UTF-8. | Hasta 64 KiB de caché inmutable mediante `invocation_output`. |
| `shutdown` | 4 | Opta junto con `init`. Se ejecuta al retirar una copia inicializada correctamente, salvo si se deshabilitó el proveedor. | ID de operación seguido de los bytes de caché. | Nada. |
| `locate_biome` | 5 | Busca el más cercano de los biomas para `/locate biome`. | El ID de la operación, después un objeto NBT: `biomes` como lista de ID y `from` como matriz de enteros con X, Y y Z. | Una `BlockPos`, o nada si no hay ninguno al alcance. |
| `base_height` | 6 | Da la altura del terreno del generador en cualquier columna, a la que vanilla ajusta sus estructuras. Se ejecuta en los hilos de trabajo de chunks y solo puede depender de la semilla, los ajustes y la posición. | El ID de la operación, después el identificador del mundo como `u64`, la X y la Z del bloque como `i32` y el `Heightmap` como `u32`, todo en little-endian, y al final los bytes de la caché para una declaración con `init`. | La Y por encima del bloque más alto que cuenta, como `i32` en little-endian. |

## chunk_storage

ABI anterior para chunks completos. No puede abrir un mundo fijado a un proveedor. Usa `storage_claim` para ofrecer un formato negociado.

| ID | Desde | Ámbito | Funcionalidad | Exclusivo |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | worldgen | `dynamic_worlds` | sí |

| Operación | ID | Descripción | Entrada | Salida |
| --- | --- | --- | --- | --- |
| `load` | 0 | Carga un chunk. | El ID de la operación, seguido de X y Z del chunk como `i32` little-endian. | El NBT del chunk tal como lo guarda Anvil, o nada si no existe. |
| `save` | 1 | Guarda un chunk. | El ID de la operación, X y Z del chunk como `i32` little-endian y luego su NBT. | Nada. |
| `flush` | 2 | Persiste todo lo guardado hasta el momento antes de informar que se completó el guardado del mundo. | El ID de la operación. | Nada. |

## mob_ai

IA de un tipo de criatura, en dos fases para que las regiones concurridas ejecuten la primera en paralelo (CAL-1561). Reemplazar un tipo de criatura ejecuta `sense` y `act` en lugar de sus objetivos o del tick de Brain en cada tick; vanilla sigue encargándose del movimiento y los vehículos. Una reclamación `wrap` envuelve su IA; cada capa delega con `provider_call_next` o `provider_call_vanilla`, como se explica en la sección de envolturas de la guía de proveedores. Las criaturas con Brain usan `brain_sensor_edit` y `brain_behavior_edit` para editar las planificaciones nativas sin reclamar el tipo. `*`, los tipos que no son criaturas y las criaturas sin un planificador compatible devuelven `unsupported`. `[mob_ai]` en `plugins/overrides.toml` elige entre plugins que reclaman el mismo tipo. `goal` ejecuta, sin reclamación, los objetivos que los plugins añaden al tipo con `goal_add`.

| ID | Desde | Ámbito | Funcionalidad | Exclusivo |
| --- | --- | --- | --- | --- |
| 2 | 1.0 | region | `providers` | sí |

| Operación | ID | Descripción | Entrada | Salida |
| --- | --- | --- | --- | --- |
| `sense` | 0 | Lee el mundo sin cambiarlo antes de que se mueva ninguna entidad en el tick, para cada criatura reclamada de la región en orden de tick. Puede ejecutarse en varios hilos a la vez. `block_get`, `blocks_read` y `world_top_y` leen los bloques antes de que se mueva ninguna entidad. Las funciones que cambian algo devuelven `wrong_phase`. `random_u64` y `random_bytes` usan un flujo separado de toda aleatoriedad de vanilla, con semilla derivada de la del mundo, el plugin, la criatura, el tiempo de juego y la operación. | ID de operación, seguido del `EntitySnapshot` de la criatura. | Hasta 4 KiB de estado. El host lo guarda y lo pasa a `act` en este tick. |
| `act` | 1 | Da órdenes al comienzo del turno de la criatura, en orden de entidad en el hilo del tick. `block_get`, `blocks_read` y `world_top_y` leen los bloques tal como están entonces, incluidos cambios de turnos anteriores. Solo se aplican órdenes si la llamada tiene éxito, y solo la última de cada clase: la última `mob_navigate` o `mob_stop`, la última de cada una de `mob_look_at`, `entity_set_velocity`, `mob_set_target`, `mob_attack`, `entity_damage` y `entity_heal`, y para cada efecto la última `entity_add_effect` o `entity_remove_effect`. El daño, la curación y los efectos se aplican al volver de la llamada, en el orden de esas últimas llamadas; el resto, donde se ejecutarían los objetivos. Si el daño mata a la criatura, no se aplica lo que queda. Cuando ningún plugin reclama el tipo o lo toma otro plugin, las criaturas olvidan el objetivo que les dio el plugin anterior. Los efectos se mantienen, como con `/effect give`. Las funciones que cambian jugadores o envían cargas devuelven `wrong_phase`. Si `sense` falla, se omite, devuelve más de 4 KiB o la criatura muere después, no hay `act` ni órdenes ese tick. | ID de operación, `EntitySnapshot` actual de la criatura y luego el estado devuelto por `sense`. | Nada. Dirige a la criatura con `mob_navigate`, `mob_stop`, `mob_look_at` y `entity_set_velocity`; combate con `mob_set_target` y `mob_attack`; cambia su estado con `entity_damage`, `entity_heal`, `entity_add_effect` y `entity_remove_effect`. |
| `goal` | 2 | Ejecuta, para una criatura, un objetivo añadido con `goal_add` cuando lo pide su selector de objetivos, en el hilo del tick y en mitad de su turno. El destino es el identificador del objetivo. `can_use` y `can_continue` son de solo lectura, como `sense`: las funciones que cambian algo devuelven `wrong_phase`. `start`, `stop` y `tick` dirigen la criatura con `mob_navigate`, `mob_stop`, `mob_look_at`, `entity_set_velocity`, `mob_set_target` y `mob_attack`, aplicando al volver solo la última orden de cada clase. `entity_damage`, `entity_heal`, `entity_add_effect` y `entity_remove_effect` devuelven `wrong_phase`. `block_get`, `blocks_read` y `world_top_y` leen los bloques actuales; `entities_in_box` y los identificadores de otras criaturas las ven como estaban antes de que se moviera ninguna entidad ese tick. Si la llamada falla, agota el tiempo o devuelve un error, responde que no en `can_use` y `can_continue` y no hace nada en las demás fases. Si `stop` no se ejecuta, se descartan la ruta y el objetivo de ataque en la medida en que ese objetivo los controlaba. Los objetivos de un plugin deshabilitado no se consultan y responden que no hasta que se retiran en el siguiente tick. Un tipo cuya IA reemplaza `mob_ai` no ejecuta objetivos, ni siquiera los de plugins. Las funciones que cambian jugadores o envían cargas devuelven `wrong_phase`. | ID de operación, `GoalPhase` como `u32` little-endian y luego el `EntitySnapshot` actual de la criatura. | En `can_use` y `can_continue`, un byte: 1 para sí, otro valor para no. Nada en las demás fases. |

## pathfinding

Búsquedas de rutas y costes de nodos para criaturas.

| ID | Desde | Ámbito | Funcionalidad | Exclusivo |
| --- | --- | --- | --- | --- |
| 3 | 1.0 | region | `providers` | no |

| Operación | ID | Descripción | Entrada | Salida |
| --- | --- | --- | --- | --- |
| `find_path` | 0 | Reemplaza una búsqueda con uno o varios objetivos. Delegar en vanilla devuelve un marcador, no una ruta que el plugin pueda inspeccionar o modificar. Al terminar la cadena, el servidor ejecuta una sola búsqueda vanilla sin costes personalizados ante el marcador, un fallo o una respuesta inválida. Una sustitución válida evita la búsqueda. | ID de operación, identificador de la criatura como `u64` little-endian y uno o varios registros `BlockPos` consecutivos sin contador. | Registros `BlockPos` en orden, una respuesta vacía si no hay ruta o un único byte cero para delegar en vanilla. |
| `node_cost` | 1 | Reemplaza la penalización vanilla de un nodo candidato en una búsqueda de un solo objetivo de una criatura reclamada. Solo interviene si `find_path` no intercepta la búsqueda. | ID de operación, identificador de la criatura como `u64` little-endian y luego un `BlockPos`. | Coste finito como `f32` little-endian. Un valor negativo bloquea el nodo. |

## spawning

Generación natural y especial: qué aparece, dónde y cuándo.

| ID | Desde | Ámbito | Funcionalidad | Exclusivo |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | `providers` | no |

| Operación | ID | Descripción | Entrada | Salida |
| --- | --- | --- | --- | --- |
| `natural` | 0 | Elige qué aparece de forma natural en el chunk durante un tick. `regional` es 1 cuando `count` y `limit` son los de la propia región del chunk: la categoría tiene un límite regional de `caps` y el nivel tiene varias regiones. Si no, es 0 y son los del nivel. | ID de operación seguido de un compuesto NBT: `world` (long), `chunk` (arreglo int X/Z), `category` (cadena) y `caps` (enteros `count`, `limit` y bytes `regional`, `local_eligible`). | Byte `0` para el comportamiento original o una lista NBT de hasta 16 compuestos con `type` (cadena), `pos` (lista double XYZ) y `nbt` (compuesto). Una lista vacía suprime el intento. |
| `special` | 1 | Ejecuta un generador especial. | ID de operación seguido de un compuesto NBT: `world` (long), `spawner` (cadena con espacio de nombres) y `origin` opcional (lista double XYZ). | Byte `0` para el comportamiento original o una lista NBT de hasta 16 compuestos con `type` (cadena), `pos` (lista double XYZ) y `nbt` (compuesto). Una lista vacía suprime el intento. |
| `spawner_block` | 2 | Se ejecuta una vez por ciclo de un bloque `minecraft:spawner`, no de una vagoneta. Se conservan los tiempos, los límites de proximidad y los efectos. Omitir cuenta como intentos fallidos. | ID de operación little-endian seguido de un compuesto NBT sin nombre: `world` (long), `pos` (arreglo int XYZ) y `spawn_data` (compuesto). | Byte `0` para vanilla, byte `1` para omitir o un compuesto NBT SpawnData sin nombre de hasta 16384 bytes, solo para este ciclo. |
| `trial_spawner` | 3 | Se ejecuta una vez por intento de un bloque `minecraft:trial_spawner`. Se conservan los efectos, los tiempos y el seguimiento de UUID. Omitir cuenta como intento fallido. | Igual que `spawner_block`, con `ominous` (byte). | Byte `0` para vanilla, byte `1` para omitir o un compuesto NBT SpawnData sin nombre de hasta 16384 bytes, solo para este intento. |
| `caps` | 4 | Fija los límites de la categoría reclamada una vez por tick del nivel, antes de filtrar los chunks. `regional` es 1 mientras el nivel tenga varias regiones. Solo entonces se aplica el límite regional, a los mobs de la categoría de cada región por separado. Los jugadores muy alejados entre sí están en regiones distintas, y también es una región aparte una zona que sigue activa lejos de todos los jugadores, como la que `/forceload` mantiene cargada. Selecciona esta operación con `provider_claim_ops`. | ID de operación little-endian seguido de un compuesto NBT sin nombre: `world` (long), `category` (cadena con espacio de nombres), `count`, `global`, `region` y `local` (int) y `regional` (byte). | Byte `0` para vanilla o un compuesto NBT sin nombre con límites int opcionales `global`, `region` y `local` de 0 a 1024. Los límites omitidos se conservan. |
| `raid_wave` | 5 | Reclama `minecraft:raid`. Se llama una vez por oleada, antes de sortear su composición. La delegación devuelve el marcador de vanilla. Omitir cuenta una oleada y conserva la espera normal. El servidor valida toda la lista, incluidos los jinetes que añade, y conserva el estado de la incursión y sus capitanes. | ID de operación little-endian y compuesto NBT sin nombre: `world` (long), `raid`, `wave` (desde uno), `difficulty` y `omen` (int), `bonus` (byte), `pos` (array int XYZ) y `limits` (array int en orden vindicador, evocador, saqueador, bruja, devastador, incluidos los jinetes). | Byte `0` para vanilla, `1` para omitir o `2` seguido de registros de nueve bytes: índice de tipo y desplazamientos X y Z f32 little-endian en [0, 1) respecto al bloque. La altura no cambia. |
| `spawner_minecart` | 6 | Reclama `minecraft:spawner_minecart` por separado. Se llama una vez al inicio de cada ciclo, antes de los intentos. Si se omite, el ciclo sigue pendiente. El reemplazo solo vale para ese ciclo. | ID de operación en little-endian seguido de un compuesto NBT binario sin nombre con `world` y `cart` (identificadores long), `pos` (arreglo int con las coordenadas XYZ del bloque) y `spawn_data` (compuesto). | Byte `0` para vanilla, byte `1` para omitir o un compuesto NBT SpawnData sin nombre de hasta 16384 bytes, solo para este ciclo. |

## combat

Fórmulas de daño, armadura, encantamientos, retroceso, barrido, escudo e invulnerabilidad. El objetivo de una reclamación es el tipo del sujeto de la operación, incluido `minecraft:player`, o `*` para todos los tipos. Una reclamación por tipo sustituye a la de `*` del mismo plugin para ese tipo. Cada operación ejecuta la cadena del sujeto: primero las envolturas de su tipo y de `*`, por prioridad descendente y, en caso de empate, por orden de carga. Después se ejecuta el reemplazo, elegido entre las reclamaciones del tipo que cubren la operación o, si no las hay, entre las de `*`. `[combat]` en `plugins/overrides.toml` elige entre plugins; la selección fija de un tipo se aplica entre las reclamaciones de `*` si ningún plugin reclama el tipo en sí. Por último actúa vanilla. Una capa delega una sola vez, con `provider_call_next` o `provider_call_vanilla`, nunca ambos. `provider_claim_ops` limita la reclamación a ciertas operaciones. Se ejecutan en el hilo del tick en pleno golpe y son de solo lectura: las funciones que modifican algo devuelven `wrong_phase`, y `service_call` y `event_fire` devuelven `denied`. Las lecturas ven las entidades del mundo del sujeto y los jugadores conectados al comenzar el tick, antes de sus paquetes. En un golpe causado por una tarea entre ticks, como un comando RCON, los ven al comenzar la tarea; si el golpe procede de cambios de plugins entre ticks fuera de una tarea, al aplicar esos cambios. No son valores en vivo: un atacante o una entidad directa que ya se movió en el tick se lee en su posición anterior. Si no es criatura ni jugador, como un proyectil, no se encuentra. Si el atacante reapareció, cambió de dimensión o se unió después, `DamageSource` lo identifica con el identificador actual, que `entity_snapshot` aún no conoce, y devuelve `stale_handle`. Tras una recarga en el tick se leen las entidades al final de la recarga. Los bloques se leen en vivo al producirse el golpe, como en las operaciones de objetivos. El `EntitySnapshot` del sujeto y los campos de `DamageSource` también son datos en vivo del golpe. `random_u64` y `random_bytes` usan un flujo separado de toda aleatoriedad de vanilla, con semilla derivada de la del mundo, el plugin, la operación, el sujeto, el tiempo de juego y las llamadas previas a `combat` en ese tiempo. Los datos aleatorios de vanilla ya se eligieron, por lo que una cadena que delega sin alterar nada obtiene la respuesta de vanilla en cada golpe. Si la llamada falla, agota el tiempo, devuelve un error o responde fuera de rango, se usa la respuesta de vanilla para ese golpe, igual que si el primer plugin de la operación se deshabilitó durante el tick. Si falla una capa posterior, la que delegó no obtiene respuesta sino un estado: `service_failed` si la posterior falló, respondió fuera de rango o excedió su propio tiempo; `budget_exceeded` si se agotó el tiempo de la capa que delegó; `stale_handle` si se deshabilitó durante el tick el plugin de la capa posterior; o el error que esta devolvió. Las criaturas de un tipo cubierto por una reclamación de `damage`, `invulnerability` o `knockback` se procesan en el hilo del tick y no en un hilo de trabajo. Una reclamación de `*` para esas operaciones mantiene allí a todas salvo las de los tipos que ese mismo plugin reclama aparte sin ninguna de ellas. Esto puede cambiar el orden de sus efectos respecto a criaturas de otras regiones, por ejemplo los ID y semillas de los objetos que sueltan. Los paquetes pueden diferir de una ejecución sin plugin, pero coinciden con uno o varios hilos de trabajo y en una reproducción.

| ID | Desde | Ámbito | Funcionalidad | Exclusivo |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | `providers` | no |

| Operación | ID | Descripción | Entrada | Salida |
| --- | --- | --- | --- | --- |
| `damage` | 0 | Calcula el daño que queda tras la armadura, Resistencia, los encantamientos y la resistencia de una bruja, después del desgaste de la armadura. La absorción, la salud, el registro de combate y las estadísticas usan la respuesta como en vanilla. | El ID de la operación como `u32` little-endian, el `EntitySnapshot` de la víctima, el `DamageSource` y luego un `DamageIn`. | El daño que queda para la absorción y la salud: un `f32` little-endian no negativo. Vanilla aplica las reducciones en el orden de `DamageIn`: armadura, Resistencia, Protección y resistencia de bruja. |
| `attack_strength` | 1 | Sustituye el daño base preparado del atacante antes de que el objetivo reciba el golpe cuerpo a cuerpo. El aporte separado de los encantamientos no cambia. En jugadores también sustituye las decisiones de barrido y golpe crítico; el barrido usa el daño base sustituido. En criaturas, esos dos campos llegan a cero y se ignoran en la respuesta. | ID de operación como `u32` little-endian, seguido de un compuesto NBT sin nombre con `attacker` (identificador Long), `weapon` (compuesto del objeto, vacío si no lleva nada) y `vanilla` (compuesto con la respuesta original). Los ataques de jugadores también incluyen `sprint_knockback` (Byte, 0 o 1), solo de entrada. | Compuesto NBT sin nombre de hasta 128 bytes: `damage` (Float finito y no negativo), `sweep` y `critical` (Byte 0 o 1). |
| `invulnerability` | 2 | Decide cómo se resuelve el golpe durante el enfriamiento de daño de la víctima, antes de `damage`. Tanto `excess` como `full` asignan a `last_hurt` el daño del golpe. La protección de aparición y otras inmunidades ajenas a ese enfriamiento se mantienen como en vanilla y se comprueban primero. | ID de operación como `u32` little-endian, `EntitySnapshot` de la víctima, `DamageSource` y luego `CooldownIn`. | Un `CooldownOut`. En vanilla, si el tipo de daño no elude el enfriamiento y quedan más de 10 ticks, devuelve `ignore` si el daño no supera `last_hurt` o `excess` si lo supera; en otro caso, `full` con 20 ticks. Quedan fuera de rango un resultado desconocido, `full` con un enfriamiento fuera de 0 a 1200 ticks o `excess` si el daño no supera `last_hurt`. |
| `knockback` | 3 | Calcula el empuje de un golpe o una explosión sobre una víctima viva donde vanilla la empujaría, incluso si la resistencia lo reduce a cero. Si la explosión empuja a un jugador o a una criatura que este dirige, se envía el cambio de velocidad que produce la respuesta para que el cliente los mueva. Si un golpe empuja al jugador, la respuesta se envía cuando el daño le comunica su movimiento, como en vanilla. Siguen a cargo de vanilla la ralentización del atacante tras atacar y los soportes para armadura. Un golpe no empuja a un dragón del End posado y, en un cubo de azufre que lleva un bloque, sigue la dirección a la que se apuntó; una explosión empuja a ambos y consulta al proveedor, al igual que una flecha para el cubo. Nada empuja a un crujidor inmóvil. Las explosiones no empujan a jugadores montados, espectadores o que vuelan en creativo. Los empujes que no son retroceso, como el del golpe de maza a quienes están cerca, siguen a cargo de vanilla. | ID de operación como `u32` little-endian, `EntitySnapshot` de la víctima (velocidad y marca de suelo previas al empuje), `DamageSource` y luego `KnockbackIn`. | La nueva velocidad de la víctima, como `Vec3`, con componentes finitos de valor absoluto no mayor de 10. En vanilla, `p` es `strength` por (1 menos `resistance`). Para `hurt`, `attack`, `sweep` y `shield`, si `p` no supera 0 la velocidad no cambia; si lo supera, en horizontal se toma la mitad de la velocidad anterior menos la dirección normalizada por `p`; en el suelo, la velocidad vertical es la mitad de la anterior más `p` con un máximo de 0.4. Para `projectile`, con `p` no inferior a 0 y dirección horizontal no nula, se suma a la velocidad la dirección normalizada por `p` y 0.1 hacia arriba. Para `explosion`, se suma a la velocidad la dirección por `p` si el resultado es finito. |
| `shield` | 4 | Se ejecuta para el jugador que bloquea, antes del desgaste. El orden de los demás efectos no cambia. | ID de operación como `u32` little-endian y compuesto NBT sin nombre con `victim`, `damage`, `angle` (radianes), `reductions`, `blocked` y `disable_seconds`. | Dos `f32` little-endian finitos: daño bloqueado entre cero y el daño entrante, y segundos de desactivación entre 0 y 60 o el valor original sin cambios. |
| `sweep` | 5 | Se ejecuta para cada objetivo secundario elegible, en orden vanilla y en la cadena del atacante. No añade ni reordena objetivos. Para soportes de armadura solo se usa la decisión de golpear. | Little-endian: ID de operación (`u32`), identificadores del atacante y del objetivo (dos `u64`), y daño de barrido antes de encantamientos y escalado (`f32`). | Little-endian: `u32` (0 omite el objetivo, 1 lo golpea) y daño base finito y no negativo (`f32`). Vanilla conserva el objetivo y el daño de entrada. |

## physics

Desplazamiento de criaturas reclamadas y controladas por el servidor. La gravedad, el rozamiento, el empuje de fluidos y el vuelo de proyectiles no tienen puntos de extensión propios aquí.

| ID | Desde | Ámbito | Funcionalidad | Exclusivo |
| --- | --- | --- | --- | --- |
| 6 | 1.0 | region | `providers` | no |

| Operación | ID | Descripción | Entrada | Salida |
| --- | --- | --- | --- | --- |
| `move` | 0 | Se ejecuta antes de la colisión durante el desplazamiento propio de una criatura reclamada. Vanilla devuelve el movimiento previsto y el anfitrión conserva la colisión y los efectos de caída. | ID de operación, seguido del `EntitySnapshot` de la entidad y el movimiento deseado como `Vec3`. | El desplazamiento que se intentará, como un `Vec3` finito de hasta 10 bloques por eje, salvo si no cambia. |

## block_rules

Comportamiento de bloques de vanilla y personalizados. El objetivo es el ID de un solo bloque, nunca `*`. Se puede reclamar un bloque personalizado antes de que su plugin lo registre; si el objetivo no es un bloque cuando terminan todos los registros, la reclamación no surte efecto. Cada operación ejecuta la cadena donde se ejecutaría el código de vanilla: primero las envolturas por prioridad descendente y, en caso de empate, por orden de carga; luego el reemplazo que `[block_rules]` en `plugins/overrides.toml` elige entre plugins; por último, vanilla. Se usan las reclamaciones de los plugins habilitados al comenzar el tick o, entre ticks, al comenzar la tarea. Este servidor ejecuta las tres operaciones. La respuesta de vanilla no ejecuta nada dentro de la llamada. El código del bloque se ejecuta al volver de la cadena, por lo que delegar todas las operaciones no cambia nada. Un fallo, un tiempo agotado, un error o un resultado fuera de rango usa la respuesta de vanilla.

| ID | Desde | Ámbito | Funcionalidad | Exclusivo |
| --- | --- | --- | --- | --- |
| 7 | 1.0 | region | `providers` | no |

| Operación | ID | Descripción | Entrada | Salida |
| --- | --- | --- | --- | --- |
| `neighbor_changed` | 0 | Cambió un vecino del bloque: el `neighborChanged` de vanilla, para cada actualización de vecinos. `set` coloca el bloque como `setBlock` con los indicadores 3. La plantilla del bloque personalizado y luego su callback `neighbor` solo se ejecutan con `vanilla`; con `keep` o `set` no se ejecuta ninguno. | El ID de la operación como `u32` little-endian, seguido de un `BlockNeighborCall`. | Un `BlockRuleAnswer`. La respuesta de vanilla es `vanilla`. Una acción desconocida o un `set` a un estado inexistente en el servidor queda fuera de rango. |
| `random_tick` | 1 | Un estado que ya recibe ticks aleatorios recibió uno. Una reclamación no hace que un estado reciba ticks. `set` coloca el bloque con los indicadores 3. En un bloque personalizado, la plantilla y la función de retorno `random_tick` solo se ejecutan con `vanilla`. El fluido conserva su tick aleatorio independiente, según el estado seleccionado para el tick. | El ID de la operación como `u32` little-endian, seguido de un `BlockTickCall`. | Un `BlockRuleAnswer`. La respuesta de vanilla es `vanilla`. Una acción desconocida o un `set` a un estado inexistente en el servidor queda fuera de rango. |
| `redstone_power` | 2 | La señal débil o directa que un bloque emite por una cara. La reclamación no cambia si el bloque es una fuente de señal o conduce redstone, y nunca se ejecuta durante la generación del mundo. | El ID de operación como `u32` en orden little-endian, seguido de un `BlockPowerCall`. | Un `i32` en orden little-endian de 0 a 15. La respuesta de vanilla lee la señal del propio bloque sin volver a entrar en la cadena. |

## loot

Tiradas de la tabla de botín que nombra la reclamación.

| ID | Desde | Ámbito | Funcionalidad | Exclusivo |
| --- | --- | --- | --- | --- |
| 8 | 1.0 | region | `providers` | no |

| Operación | ID | Descripción | Entrada | Salida |
| --- | --- | --- | --- | --- |
| `roll` | 0 | Se llama después de que vanilla tire la tabla. Si falla, se usan las pilas de vanilla. | El ID de operación seguido de un compuesto NBT sin campo de nombre: `table` (cadena), `seed` y `world` (longs), `luck` (float) y, si la tirada los tiene, `origin`, `tool`, `state`, `damage_type` y las entidades del contexto del botín con sus nombres de vanilla. | Una lista NBT sin campo de nombre de pilas de objetos guardadas. Una lista vacía no suelta nada. |

## recipes

Coincidencias y resultados de recetas. Reclama `minecraft:crafting`, `minecraft:smithing`, `minecraft:smelting`, `minecraft:blasting`, `minecraft:smoking` o `minecraft:campfire_cooking`.

| ID | Desde | Ámbito | Funcionalidad | Exclusivo |
| --- | --- | --- | --- | --- |
| 9 | 1.0 | region | `providers` | no |

| Operación | ID | Descripción | Entrada | Salida |
| --- | --- | --- | --- | --- |
| `match` | 0 | Se llama después de que vanilla busque la receta. La respuesta se guarda para su mundo hasta que cambian las recetas o las reclamaciones, aunque un horno o una hoguera vuelve a preguntar tras 20 ticks. Si falla, el host usa la coincidencia de vanilla, y una receta con `calcite:by_claim` no corresponde. | El ID de operación en little-endian, seguido de un compuesto NBT binario sin nombre: `type` (cadena), `world`, el ID del mundo en el que ocurre (cadena), e `inputs`, una lista con una pila de objetos guardada para cada hueco, siempre con cantidad 1, o un compuesto vacío para un hueco vacío. La fabricación tiene la cuadrícula sin sus bordes vacíos, y `width` y `height` (enteros) y `crafter` (byte, 1 si pregunta un fabricador). La herrería tiene la plantilla, la base y la adición. La cocción tiene un objeto. | Nada si no hay coincidencia, o un compuesto NBT binario sin nombre: `recipe`, el ID de una receta de este tipo (cadena), un `result` opcional, la pila de objetos que hace, y para la fabricación un `remaining` opcional, una lista de lo que queda en cada hueco, con un compuesto vacío para nada. Sin `result` es lo que la propia receta hace con estos objetos, y sin `remaining` cada objeto deja lo mismo que en vanilla. |

## trades

Ofertas de aldeanos y comerciantes ambulantes.

| ID | Desde | Ámbito | Funcionalidad | Exclusivo |
| --- | --- | --- | --- | --- |
| 10 | 1.0 | region | `providers` | no |

| Operación | ID | Descripción | Entrada | Salida |
| --- | --- | --- | --- | --- |
| `offers` | 0 | Genera un lote cuando el comerciante necesita ofertas nuevas. Si falla, se usa vanilla. | El ID de operación seguido de un compuesto NBT sin campo de nombre: las cadenas `trader` y `profession` y el entero `level`. | Una lista NBT sin campo de nombre de ofertas guardadas. Una lista vacía omite el lote. El byte opcional `calcite:keep_special_price` con valor 1 conserva `specialPrice` cuando el aldeano calcula el precio para un cliente. La demanda sigue contando. |

## auth

Un solo complemento con `providers` y `auth` puede reclamar este proveedor en modo de sustitución. Un destino vacío o `*` solo cubre inicios directos sin conexión. Para las identidades locales, reclama `local:identity`. El servidor debe funcionar en modo en línea sin reenvío de Velocity, confiar en el complemento e indicar su ID en `local-identity-provider`. Los inicios normales de Java en línea siguen usando la autenticación de Mojang. Se aplican las comprobaciones de admisión habituales.

| ID | Desde | Ámbito | Funcionalidad | Exclusivo |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | net | `providers` | sí |

| Operación | ID | Descripción | Entrada | Salida |
| --- | --- | --- | --- | --- |
| `login` | 0 | Inicio de sesión directo sin conexión o solicitud de identidad local. Esta última requiere un nombre que empiece por un punto y una conexión desde `127.0.0.1` o su forma IPv4 mapeada en IPv6. | ID de operación `u32` little-endian, seguido de un compuesto NBT sin nombre: `connection` y `token` (long), `name` y `address` (cadenas). Una solicitud local añade `bridge` (byte 1), `bridge_id` (UUID del saludo como cadena) y `peer_port` (puerto TCP de origen, int). | Decide con `auth_complete` en esta llamada o devuelve 1 y completa el inicio de sesión más tarde desde un callback global con el token. Volver sin hacer ninguna de las dos cosas rechaza el inicio de sesión. Para una identidad local, comprueba el nombre, el ID de solicitud y el puerto una sola vez con una sesión activa. Devuelve el mismo nombre y un UUID estable con los 64 bits superiores a cero y un ID de cuenta distinto de cero en los 64 bits inferiores. |

## permissions

Resuelve las comprobaciones de permisos, con caché por región durante el tick.

| ID | Desde | Ámbito | Funcionalidad | Exclusivo |
| --- | --- | --- | --- | --- |
| 12 | 1.0 | region | `providers` | sí |

| Operación | ID | Descripción | Entrada | Salida |
| --- | --- | --- | --- | --- |
| `check` | 0 | Responde a una comprobación de permisos. | ID de operación, identificador del jugador como `u64` little-endian y nodo en UTF-8. | Un byte: 1 concede, 0 deniega y 2 no decide, por lo que se aplica el valor predeterminado del nodo. |

## view

Lo que recibe cada jugador: bloques y entidades se reescriben individualmente para crear mundos virtuales y disfraces por jugador.

| ID | Desde | Ámbito | Funcionalidad | Exclusivo |
| --- | --- | --- | --- | --- |
| 13 | 1.0 | region | `providers` | no |

| Operación | ID | Descripción | Entrada | Salida |
| --- | --- | --- | --- | --- |
| `chunk` | 0 | Reescribe un chunk antes de enviarlo al jugador. | ID de operación, identificador del jugador como `u64` little-endian y X y Z del chunk como `i32` little-endian. | Nada, o la Y de la sección más baja como `i32` little-endian, seguida de los registros `ChunkSection` que sustituyen a los reales. |
| `entity` | 1 | Decide cómo ve una entidad el jugador. | ID de operación, seguido del identificador del jugador y del de la entidad, ambos como `u64` little-endian. | Un byte: 0 muestra y 1 oculta. Puede seguir un identificador opcional del tipo de entidad con el que se mostrará. |

## fluid_rules

Propagación programada de agua y lava. Reclama `minecraft:water` o `minecraft:lava`. Las envolturas van por prioridad y orden de carga, antes del reemplazo y vanilla. Las llamadas son de solo lectura. Los fallos usan vanilla.

| ID | Desde | Ámbito | Funcionalidad | Exclusivo |
| --- | --- | --- | --- | --- |
| 14 | 1.0 | region | `providers` | no |

| Operación | ID | Descripción | Entrada | Salida |
| --- | --- | --- | --- | --- |
| `scheduled_tick` | 0 | Tras comprobar el fluido actual, antes de mutaciones o sorteos. | ID de operación `u32` little-endian, seguido de `FluidTickCall`. | Un `FluidTickAnswer`. Vanilla devuelve la acción 0 sin ejecutar el tick. |
| `spread` | 1 | Antes de colocar el fluido. Omitir el destino no repite la búsqueda de pendiente. | ID de operación `u32` little-endian, seguido de `FluidSpreadCall`. | `u32` little-endian: 0 coloca como vanilla, 1 omite el destino. |

## feature

Un tipo de característica del plugin. El destino de la reclamación es el ID del tipo, como `create:layered_ore`, nunca uno de los de vanilla. Los archivos `worldgen/feature` de los paquetes de datos pueden tener entonces ese `type`, y la colocan `/place feature`, las características colocadas y los biomas. Se ejecuta en el hilo que coloca la característica, varias a la vez, y nunca en la instancia live del plugin.

| ID | Desde | Ámbito | Funcionalidad | Exclusivo |
| --- | --- | --- | --- | --- |
| 15 | 1.22 | worldgen | `feature_types` | sí |

| Operación | ID | Descripción | Entrada | Salida |
| --- | --- | --- | --- | --- |
| `place` | 0 | Coloca una característica, `Feature.place`. Lee y escribe el mundo con `worldgen_height`, `worldgen_blocks_read` y `worldgen_blocks_write`, y saca valores al azar con `worldgen_random_next`. Una llamada que falla no coloca nada más, y lo que ya había puesto se queda. | El ID de la operación, después la X, Y y Z del origen, la Y más baja del mundo y su altura, todos números little-endian de 4 bytes, y después el JSON de la característica en UTF-8 como lo tiene su paquete. | Un byte, 1 si colocó algo. Nada o 0 si no. |
