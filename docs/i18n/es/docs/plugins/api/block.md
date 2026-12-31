---
title: Bloques y chunks
description: Lee y coloca bloques de uno en uno o en grupo, cambia entidades de bloque como los cofres y rompe bloques como lo haría un jugador.
---

# Bloques y chunks

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Estados de bloque individuales, por cajas y por secciones de chunk, y NBT de entidades de bloque.

## block_get

Lee el estado de bloque de una posición tal como está el mundo al ejecutarse la llamada. En `sense` de `mob_ai`, es el estado anterior al movimiento de cualquier entidad en el tick; en `act`, el del inicio del turno del mob con los cambios de los turnos anteriores; en `goal`, el de ese punto del turno; y en `combat`, el del golpe. Los cambios de `block_set` y `blocks_write` no se ven hasta que acaba el paso que los llamó. Por encima o debajo del mundo se obtiene `minecraft:void_air`, como en vanilla. Devuelve `out_of_region` para otro mundo o fuera de la región, `not_found` si el chunk no se ha cargado del todo y `wrong_phase` en llamadas de un proveedor de permisos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 58 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición, en esta región. |

Resultado: `u32`. El ID del estado de bloque en ejecución.

## block_set

Fija el estado de bloque de una posición al terminar el paso que hizo la llamada, como `setBlock` de vanilla con `flags`, y solo si la llamada tiene éxito. Si devuelve un error, falla o agota el tiempo, no se cambia nada. Los bloques se escriben en el orden de las llamadas del paso; ni la propia llamada ni los manejadores posteriores del paso pueden leer los cambios. Devuelve `out_of_region` para otro mundo o fuera de la región, `bad_argument` para una posición por encima o debajo del mundo, un estado inválido o una bandera desconocida, `not_found` si el chunk no está cargado del todo, `budget_exceeded` por encima de 32.768 bloques en una llamada, incluidos sus servicios, o de 262.144 en el ámbito `server`, y `wrong_phase` en llamadas `mob_ai`, `combat`, `block_rules` o de un proveedor de permisos. Donde la caja de otro plugin rechaza el cambio (`world_guards_set`), el bloque se queda como está.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 59 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_set(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición, en esta región. |
| `state` | `u32` | El ID del estado de bloque en ejecución. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Cómo se aplica. |

Devuelve 0 si la operación se completa correctamente.

## blocks_read

Lee todos los estados de bloque de una caja en una llamada, cada uno como lo lee `block_get`. El máximo es de 4096 bloques, por ejemplo un cubo de 16 × 16 × 16. Una caja mayor o con algún lado invertido devuelve `bad_argument`. Devuelve `out_of_region` si es otro mundo o si abarca un chunk fuera de la región, `not_found` sin leer nada si algún chunk no está del todo cargado y `wrong_phase` en llamadas de un proveedor de permisos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 60 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_blocks_read(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | La caja, en esta región. |

Resultado: `bytes`. Un estado `u32` little-endian por bloque, en orden Y, después Z y por último X.

## blocks_write

Fija todos los estados de bloque de una caja en una llamada, como `block_set`, en orden Y, Z y X. Como en `blocks_read`, caben hasta 4096 bloques. Si hay más, algún lado está invertido o los estados no ocupan 4 bytes por bloque, devuelve `bad_argument`. Si `block_set` rechazaría un bloque, se rechaza toda la caja sin cambiar nada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 61 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_blocks_write(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, const uint8_t* states_ptr, size_t states_len, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | La caja, en esta región. |
| `states` | `bytes` | Un estado `u32` little-endian por bloque, en orden Y, después Z y por último X. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Cómo se aplican. |

Devuelve 0 si la operación se completa correctamente.

## block_entity_nbt_read

El NBT de una entidad de bloque, tal como lo muestra `/data get block`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 62 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_entity_nbt_read(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición, en esta región. |

Resultado: `bytes`. El compuesto NBT.

## block_entity_nbt_merge

Combina NBT con una entidad de bloque, como `/data merge block`, y lo sincroniza con los clientes. Sin `console`, devuelve `denied` para bloques de comandos, atriles, carteles, carteles colgantes, generadores de monstruos y generadores de desafíos, cuyos datos vanilla solo deja fijar a los operadores. Devuelve `budget_exceeded` por encima de 1 MiB.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 63 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_entity_nbt_merge(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición, en esta región. |
| `nbt` | `bytes` | El compuesto NBT que se combinará. |

Devuelve 0 si la operación se completa correctamente.

## chunk_section_read

Los estados de bloque y biomas de una sección completa de un chunk.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 64 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_chunk_section_read(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `chunk_x` | `i32` | La coordenada X del chunk, en esta región. |
| `section_y` | `i32` | El índice Y de la sección. |
| `chunk_z` | `i32` | La coordenada Z del chunk, en esta región. |

Resultado: [`layout:ChunkSection`](types.md#chunksection). La sección.

## chunk_section_write

Sustituye los estados de bloque y biomas de una sección completa del chunk, recalcula su iluminación y la vuelve a enviar a los clientes.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 65 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_chunk_section_write(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, const uint8_t* section_ptr, size_t section_len, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `chunk_x` | `i32` | La coordenada X del chunk, en esta región. |
| `section_y` | `i32` | El índice Y de la sección. |
| `chunk_z` | `i32` | La coordenada Z del chunk, en esta región. |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | El contenido nuevo. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Cómo se aplica. |

Devuelve 0 si la operación se completa correctamente.

## chunk_at

Obtiene un chunk por sus coordenadas, para datos y tareas del chunk.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 66 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_chunk_at(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `chunk_x` | `i32` | La coordenada X del chunk, en esta región. |
| `chunk_z` | `i32` | La coordenada Z del chunk, en esta región. |

Resultado: [`handle:chunk`](README.md#handles). El chunk.

## chunk_nbt_read

El NBT del chunk en formato de archivo Anvil sin comprimir, en un búfer temporal.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 67 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_chunk_nbt_read(uint64_t ctx, uint64_t chunk, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | El chunk, en esta región. |

Resultado: [`handle:scratch`](README.md#handles). El búfer que contiene el compuesto NBT.

## container_set_loot_table

Establece la tabla de botín aún sin sortear y la semilla de un bloque contenedor cargado en esta región. Tras una llamada exitosa, cambia los datos de la entidad de bloque en el orden de escritura de bloques y reemplaza los objetos almacenados. El botín se genera normalmente en el primer acceso. En la misma llamada se puede colocar primero el contenedor con `block_set`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 165 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_container_set_loot_table(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* table_ptr, size_t table_len, int64_t seed);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo de esta región. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición del bloque contenedor que admite botín. |
| `table` | `str` | El ID de recurso de la tabla de botín. Si se omite el espacio de nombres, se usa `minecraft`. |
| `seed` | `i64` | La semilla, o cero para usar la fuente aleatoria normal. |

Devuelve 0 si la operación se completa correctamente.

## try_break_as_player

Pone un bloque en cola para un tick posterior. Suscríbete primero a `player_mined` y `player_break_result`. La última rotura directa con éxito en supervivencia autoriza solicitudes durante un máximo de 200 ticks. Antes de minar, el servidor vuelve a comprobar el jugador conectado, el mundo, la región, el alcance, el bloque y la herramienta. Si rechaza la solicitud, el bloque queda intacto. Con `mine_from_origin`, también se admiten objetivos fuera del alcance normal a un máximo de 16 bloques de la extracción original en tres dimensiones, o hasta la distancia que el operador fije para el plugin. Las roturas adicionales no desplazan el centro ni renuevan el plazo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 205 | 1.2 | region, server, live | `mine_as_player` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_try_break_as_player(uint64_t ctx, uint64_t player, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t expected, int64_t origin, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador que extrajo el bloque original. |
| `world` | [`handle:world`](README.md#handles) | El mundo de ese jugador. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | El destino en esta región. |
| `expected` | `u32` | El estado exacto del bloque que se espera en el destino en tiempo de ejecución. |
| `origin` | `i64` | La operación original de un evento `player_mined` directo. |

Resultado: `i64`. Un número de solicitud local al plugin. Solo `player_break_result` confirma si se extrajo el bloque.

## terrain_block_get

Lee un bloque en un chunk completo de un mundo publicado, incluso fuera de la región de la llamada. Devuelve `pending` si el chunk no está completo. No carga terreno. X y Z deben estar dentro de los límites del mundo, e Y dentro de la altura de construcción.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 224 | 1.5 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_terrain_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo de destino. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición del bloque. |

Resultado: `u32`. El ID de ejecución del estado del bloque.

## blocks_transform

Refleja una caja de estados de bloque y luego la gira. Las posiciones y los estados siguen las reglas de colocación de estructuras de vanilla, que no tiene nada boca abajo. Al dar la vuelta, un estado intercambia arriba y abajo, suelo y techo, y hacia arriba y hacia abajo si el bloque tiene ambos, y los demás quedan como están. Los bloques de un plugin giran como indican sus definiciones o se quedan como están. No se leen ni se escriben bloques. El búfer no incluye datos de entidades de bloque ni entidades. Devuelve `wrong_phase` si el registro activo de la región no está disponible y `bad_argument` si la caja, la longitud del búfer, un ID de estado, el reflejo o el giro no son válidos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 239 | 1.6 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_blocks_transform(uint64_t ctx, const uint8_t* box_ptr, size_t box_len, const uint8_t* states_ptr, size_t states_len, uint32_t mirror, uint32_t rotation, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Solo importan las dimensiones, incluidos ambos extremos. El límite es de 4096 bloques. |
| `states` | `bytes` | Los bytes de `blocks_read`, un `u32` little-endian por bloque en orden Y, Z, X. |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | El reflejo que se aplica primero. |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | El giro que sigue al reflejo. |

Resultado: `bytes`. El mismo formato para `blocks_write`, desde la nueva esquina de coordenadas mínimas. Un cuarto de vuelta intercambia las longitudes en X y Z. La longitud en Y no cambia.

## break_blocks_as_player

Tras extraer directamente un bloque en supervivencia, pon en cola de 1 a 1024 bloques distintos en orden. Suscríbete a `player_mined`. El servidor valida toda la lista antes de aceptarla y vuelve a comprobar cada bloque al procesarlo. Si falla un bloque padre, se bloquean sus descendientes. Consulta `break_batch_result` en vez de esperar `player_break_result`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 244 | 1.6 | region, server, live | `mine_as_player` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_break_blocks_as_player(uint64_t ctx, uint64_t player, uint64_t world, int64_t origin, const uint8_t* targets_ptr, size_t targets_len, int32_t reserve, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador que extrajo el bloque original. |
| `world` | [`handle:world`](README.md#handles) | El mundo de ese jugador. |
| `origin` | `i64` | La operación original de un evento `player_mined` directo. |
| `targets` | `bytes` | Registros consecutivos de 20 bytes en orden little-endian con `x:i32`, `y:i32`, `z:i32`, `expected:u32` (estado exacto en tiempo de ejecución) y `parent:u32`. Usa cero para un bloque independiente o el índice, empezando por uno, de un bloque anterior que comparta una cara, arista o esquina. |
| `reserve` | `i32` | Durabilidad mínima que debe conservar la herramienta. Cero aplica el desgaste normal. No se admiten valores negativos. |

Resultado: `i64`. Un identificador para esta instancia del plugin. La aceptación en la cola no confirma la extracción.

## break_batch_result

Desde el siguiente tick, lee hasta 64 resultados ya resueltos en orden. Avanza tantos como hayas recibido hasta alcanzar el total `count`. Los identificadores duran 200 ticks tras completar el lote. Los desconocidos, caducados, de otra instancia o anteriores a una recarga devuelven `not_found`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 245 | 1.6 | region, global, server, live | `mine_as_player` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_break_batch_result(uint64_t ctx, int64_t ticket, int32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `ticket` | `i64` | El identificador que devolvió `break_blocks_as_player`. |
| `offset` | `i32` | Índice inicial desde cero. Los valores inferiores a cero o superiores a `count` devuelven `bad_argument`. Al llegar al final de los resultados disponibles o superarlo, la página está vacía. |

Resultado: `bytes`. Un compuesto NBT sin nombre con `origin:Long`, `count:Int`, `offset:Int` y `results:List<Compound>`. Cada entrada incluye `pos:IntArray`, `op:Long` y `reason:String`. A los motivos de `player_break_result` se añaden `blocked` si falló el padre y `tool_reserve` para conservar la durabilidad mínima.

## block_decay_leaves

Encola un tick natural para hojas no persistentes a distancia 7. Usa las comprobaciones, el presupuesto y el orden de `block_set`. El éxito solo confirma la puesta en cola. Se omiten los estados modificados, otros bloques, las hojas con soporte o persistentes y las posiciones protegidas. Se aplican las reglas y el botín habituales.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 277 | 1.19 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_decay_leaves(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición, en esta región. |
| `state` | `u32` | El ID del estado de bloque en ejecución. |

Devuelve 0 si la operación se completa correctamente.

## block_info

Cómo es un estado de bloque, sea de vanilla o de un plugin: su bloque, dureza, luz, fluido, cómo arde y más. No necesita ningún mundo, y la respuesta para un estado es la misma mientras el servidor esté en marcha. Devuelve `bad_argument` para un número que no es un estado y `wrong_phase` durante la carga, cuando aún no están todos los bloques personalizados, y en una llamada de almacenamiento o en `init` o `shutdown` de un proveedor de generación del mundo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 435 | 1.39 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_info(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `state` | `u32` | El ID del estado de bloque en ejecución. |

Resultado: [`layout:BlockInfo`](types.md#blockinfo). Cómo es.

## block_shape

Las cajas que componen la forma de un estado de bloque, sin ninguna entidad en mente y antes de desplazarla según su posición. En el mundo puede cambiar: las flores, el bambú, la espeleotema puntiaguda y algunos más quedan algo descentrados, los andamios y la nieve polvo dependen de quién pregunta, y una caja de shulker abierta y un pistón en movimiento, de su entidad de bloque. Devuelve `bad_argument` para un número que no es un estado o un `BlockShapeKind`, y `wrong_phase` donde lo devuelve `block_info`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 436 | 1.39 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_shape(uint64_t ctx, uint32_t state, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `state` | `u32` | El ID del estado de bloque en ejecución. |
| `kind` | [`enum:BlockShapeKind`](types.md#blockshapekind) | Qué forma. |

Resultado: `bytes`. 48 bytes por caja: X, Y y Z de su esquina menor y luego de la mayor, como `f64` en little-endian, en bloques desde la esquina menor del bloque. Nada para una forma vacía. Una caja puede salirse del bloque, como la colisión de una valla.

## block_fluid_current

Calcula en qué dirección fluye el fluido de un estado en un lugar, a partir de los bloques ya aplicados en las cuatro columnas vecinas. Un bloque puesto antes en la misma llamada no cuenta. El resultado es una dirección y no dice nada de la fuerza del empuje. Devuelve `bad_argument` para un estado o una altura no válidos, `out_of_region` si se cruza el límite de una región, `not_found` si un chunk vecino no está cargado o se está descargando, y `wrong_phase` en la llamada de un proveedor o en una comprobación de permisos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 497 | 1.119 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_fluid_current(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | El bloque central y sus cuatro vecinos deben estar en chunks cargados de esta región. |
| `state` | `u32` | El ID de estado que se prueba en el centro. |

Resultado: [`layout:Vec3`](types.md#vec3). Un vector unitario o cero si el bloque está seco o el fluido está quieto.

## block_poi

El punto de interés de este estado de bloque. Está disponible en las mismas condiciones que `block_info` y no lee ningún chunk. Devuelve `not_found` para un estado válido sin punto de interés, `bad_argument` para un estado no válido y `wrong_phase` durante la carga o si faltan los registros.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 498 | 1.120 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_poi(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `state` | `u32` | El ID del estado de bloque en ejecución. |

Resultado: `bytes`. Un compuesto NBT sin nombre con `type` (cadena con espacio de nombres), `max_tickets` (Int, capacidad del tipo) y `valid_range` (Int, distancia en bloques a la que debe acercarse un mob). Las versiones posteriores pueden añadir claves, y tipos que no conozcas.

## chunk_structure_starts

Copia en el orden guardado los inicios de estructuras indexados que pertenecen a un chunk completo. Omite los inicios sin cajas de piezas, no sigue referencias ni carga chunks. Devuelve `not_found` si el chunk ya no está completo y `budget_exceeded` si supera los 65536 bytes, sin resultados parciales.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 516 | 1.141 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_chunk_structure_starts(uint64_t ctx, uint64_t chunk, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | Un chunk de esta región obtenido con `chunk_at` o del evento `chunk_load` actual. |

Resultado: `bytes`. X y Z del chunk como `i32` en little-endian, seguidos de los inicios hasta el final. Cada inicio y cada pieza comienzan con la longitud de sus datos como `u32`, sin contar el propio campo de longitud. Un inicio contiene la longitud del ID en UTF-8 como `u32`, el número de referencias como `i32`, el número de piezas como `u32`, el ID y las piezas en el orden guardado. Cada pieza contiene la longitud del tipo en UTF-8 como `u32`, una `BlockBox` con límites inclusivos y el tipo, vacío si se desconoce. Omite los bytes que sobren al final de cada registro.

## block_conditions

Lee un chunk completamente cargado sin cargar ni generar terreno. Devuelve `bad_argument` fuera de los límites de altura, `not_found` si faltan datos del bloque, del bioma o del clima, `out_of_region` fuera de la región que llama y `conflict` si la llamada de servidor ve un cambio de bloque pendiente. Una consulta de permisos o una llamada de `mob_ai` recibe `wrong_phase`. Sin acceso a los mundos devuelve `unsupported`. Un identificador de mundo no válido devuelve `stale_handle`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 522 | 1.144 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_conditions(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo que se consulta. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición del bloque en ese mundo. |

Resultado: [`layout:BlockConditions`](types.md#blockconditions). Las condiciones en este bloque.

## block_traits

Lo que `block_info` no dice de un estado de bloque: sus sonidos, qué más sostienen sus caras y lo que el bloque le pide a un pistón. No lee ningún mundo. Los sonidos proceden de los paquetes cargados al iniciar el servidor. Devuelve `bad_argument` para un número que no es un estado, y `wrong_phase` donde lo hace `block_info` o antes de que se lean los paquetes de datos. El soporte de cada cara solo tiene en cuenta la forma. Se siguen aplicando reglas de colocación como `unstable_bottom_center`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 604 | 1.176 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_traits(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `state` | `u32` | El ID del estado de bloque en ejecución. |

Resultado: `bytes`. Un compuesto NBT sin nombre. `push` es lo que el bloque le pide a un pistón: `push_pull`, `push`, `popped`, `immoveable` o `ignore_entity`. `BlockInfo.push` es lo que hace entonces un pistón. `occludes` (Byte) es 1 si puede ocultar las caras de los bloques contiguos. `center` y `rigid` (Int) tienen un bit por cada cara que sostiene un farol o un raíl, numerados como en `BlockInfo.sturdy`. `sounds` es su conjunto de sonidos, escrito como en un paquete de datos. `sound_set` es la clave de ese conjunto y falta en el conjunto silencioso del juego. Otras versiones pueden añadir claves y reacciones que no conozcas.

## block_shape_at

Las cajas de la forma de un estado tal como son en una posición, sin ninguna entidad en mente. Las flores y el bambú quedan descentrados, una caja de shulker está tan abierta como la de ahí y un pistón en movimiento está donde lo tiene su entidad de bloque. Se puede probar cualquier estado, haya lo que haya ahí. Nunca carga un chunk. Devuelve `bad_argument` para un estado, un tipo o una altura que no existe, `not_found` si el chunk no está completo o se está descargando, `out_of_region` fuera de la región que llama y `wrong_phase` en una consulta de permisos o una llamada de `mob_ai`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 605 | 1.176 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_shape_at(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición en ese mundo. |
| `state` | `u32` | El ID del estado de bloque en ejecución, como el que da `block_get`. |
| `kind` | [`enum:BlockShapeKind`](types.md#blockshapekind) | Qué forma. |

Resultado: `bytes`. Cajas como las de `block_shape`, en bloques desde la esquina menor del bloque. Nada para una forma vacía.

## block_ray

Lo que una línea toca del bloque de una posición, vaya adonde vaya. Los bloques que haya en medio no la detienen. Si toca el bloque y su fluido, da ambos, primero el más cercano y, en caso de empate, el bloque. Nunca carga un chunk. Devuelve `bad_argument` para un punto o una altura fuera del mundo, `conflict` si ahí espera todavía un cambio de bloque de esta llamada del servidor y, por lo demás, lo mismo que `block_shape_at`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 606 | 1.176 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_ray(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | El único bloque que se comprueba. |
| `from` | [`layout:Vec3`](types.md#vec3) | Dónde empieza la línea. |
| `to` | [`layout:Vec3`](types.md#vec3) | Dónde termina. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Qué forma del bloque cuenta. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Qué fluidos cuentan. |

Resultado: [`layouts:LiveRayHit`](types.md#liverayhit). Un `LiveRayHit` por contacto. Si la línea no toca nada o no tiene longitud, la lista queda vacía.

## block_signals

Las señales de redstone en una posición. El polvo apunta hacia donde se lo permiten los bloques que lo rodean, así que todos los chunks a 3 bloques o menos tienen que estar completos, no estar descargándose y, en una llamada de región, ser de la región. Si no, devuelve `not_found` o `out_of_region`, nunca una suposición. Los cambios pendientes de la misma llamada aún no cuentan. Devuelve `conflict` si las `block_rules` de un plugin deciden la energía de este bloque o de uno a 2 bloques como máximo, `unsupported` para un bloque cuya señal el servidor no conoce, `bad_argument` para una altura fuera del mundo y `wrong_phase` en una consulta de permisos o una llamada de `mob_ai`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 607 | 1.176 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_signals(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición en ese mundo. |

Resultado: [`layout:BlockSignals`](types.md#blocksignals). Las señales en sus seis lados.

## block_check

Si un estado de bloque podría mantenerse en una posición y si asfixiaría a alguien ahí. No coloca nada. Todos los chunks a 1 bloque o menos tienen que estar completos y, en una llamada de región, ser de la región. Los cambios pendientes de la misma llamada aún no cuentan. Devuelve `unsupported` para un bloque cuya regla el servidor no conoce y, por lo demás, lo mismo que `block_shape_at`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 608 | 1.176 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_check(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición en ese mundo. |
| `state` | `u32` | El ID en ejecución del estado de bloque que se prueba. |

Resultado: `u32`. Bits de `BlockCheck`.

## block_look

El bioma, la luz, las señales de redstone y el clima de un bloque, y si un estado podría quedarse ahí. Es como está el mundo mientras se ejecuta la llamada, así que no incluye lo que la propia llamada les hizo a los bloques. Devuelve lo mismo que `block_get` cuando no puede leer el bloque, y también por encima y por debajo del mundo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1582 | 1.900 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición, en esta región. |
| `state` | `u32` | El estado al que se refiere `stands`. |

Resultado: [`layout:BlockLook`](types.md#blocklook). Cómo es el bloque.

## block_act

Le hace algo a un bloque como lo hace el juego, cuando termina el paso que hizo la llamada, por orden con los bloques que coloca la llamada. Devuelve lo mismo que `block_set`, y `bad_argument` para algo distinto de lo que se indica aquí. Sin `console`, `data` devuelve `denied` para los mismos bloques que `block_entity_nbt_merge`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1583 | 1.900 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_act(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* act_ptr, size_t act_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición, en esta región. |
| `act` | `bytes` | Un compound NBT cuyo `act` dice qué. `break` lo rompe con el objeto `tool`, que se puede omitir, y deja el fluido que contenía: con lo que suelta para esa herramienta si `drop` es 1, sus partículas y su sonido si lo es `effect`, y su experiencia si lo es `experience`. `drops` y `contents`, que se pueden omitir, son listas de objetos que caen en lugar de lo que suelta y de lo que contiene, para un plugin que ya ha avisado de ellos a sus propios manejadores. `drop_data` y `contents_data` tienen lo que recibe cada uno, como `drop_data` de `block_break`. Si al romperse el bloque es otro o contiene otra cosa, se ignoran los cuatro. `meal` usa polvo de hueso en el lado `face`: 0 abajo, 1 arriba, 2 norte, 3 sur, 4 oeste, 5 este. `tick`, `random_tick` y `fluid_tick` le hacen un tick. `data` da a su entidad de bloque todos los datos de `data` en lugar de los que tiene. `event` muestra ahí el evento de nivel `event`, con `data` como su dato, o con la canción del disco `record`. `biome` le da el bioma cuya entrada de registro es `biome`. `work` hace que haga aquello para lo que sirve, según `what`: `ring` toca una campana por su lado `face`, `play` y `stop` inician y detienen el disco de un tocadiscos, `eject` lo expulsa, `bloom` hace que un catalizador de sculk extienda `charge` de sculk, 32000 como máximo, desde el lugar `at`, un array de int con x, y y z, `shriek` hace que un chillador de sculk avise al jugador `by`, y `wobble` hace que una vasija decorada se tambalee como cuando entra algo, o con `face` 1 como cuando no entra nada. `by` es el identificador de una entidad y puede omitirse para una campana. `lid` mantiene abierta la tapa de un cofre, un barril o una caja de shulker si `open` es 1, como si un jugador más lo tuviera abierto, y la suelta si es 0. `neighbor` le avisa de que el bloque de al lado, que estaba en el estado `state`, ha cambiado. `place` hace lo que hace al ponerse en lugar del estado `state`. `placed` hace lo que hace una vez colocado con el objeto `item`, que se puede omitir: poner la otra mitad de una cama o una puerta, o que un repetidor mire su entrada. |

Devuelve 0 si la operación se completa correctamente.

## block_drops

Lo que soltaría un bloque si se rompiera, sin romperlo. Lo que depende del azar se sortea de nuevo cada vez. Devuelve lo mismo que `block_get` cuando no puede leer el bloque, `budget_exceeded` si hay más de lo que cabe y `bad_argument` para un estado que no existe.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1584 | 1.900 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_drops(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, const uint8_t* how_ptr, size_t how_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición, en esta región. |
| `state` | `u32` | El estado del bloque. |
| `how` | `bytes` | Un compound NBT: `tool`, el objeto con el que se rompe; `entity`, el identificador de quien lo rompe; `data`, los datos de la entidad de bloque; y `contents`, 1 para saber también lo que contiene. Todos se pueden omitir, y entonces los datos son los que hay ahí, si está el bloque. |

Resultado: `bytes`. Un compound NBT cuyo `items` son los objetos. Si se pide, `contents` son los objetos que un contenedor soltaría ahí al romperse, en el orden y las partes en que caerían. Se omite con cualquier otro bloque, con un botín aún sin generar y si dentro hay un objeto vinculado a un jugador.

## block_outline

El contorno de un estado de bloque, tal como lo ve un jugador que lo mira. `block_facts` tiene aquello con lo que se choca.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1590 | 1.900 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_outline(uint64_t ctx, uint32_t state, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `state` | `u32` | El estado. |
| `x` | `i32` | La X del bloque, que desplaza algunas plantas. |
| `z` | `i32` | La Z del bloque. |

Resultado: `bytes`. La esquina más baja y la más alta de cada una de sus cajas dentro del bloque, seis `f64` little-endian cada una.

## block_update

Hace lo que haría fijar con `flags` el bloque que ya está ahí, sin fijarlo, al terminar el paso que hizo la llamada: los vecinos se enteran del cambio, los jugadores que tienen el chunk reciben el bloque y, sin `known_shape`, los bloques de alrededor ajustan su forma. Justo después de que `block_set` fije ese bloque, es este el que toma las banderas, así que se fija una sola vez con todas, aunque el bloque que reemplaza no hace lo que haría al irse. Devuelve lo mismo que `block_set`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1623 | 1.900 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_update(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición, en esta región. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Qué se hace. |

Devuelve 0 si la operación se completa correctamente.
