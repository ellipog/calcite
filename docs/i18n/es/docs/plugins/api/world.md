---
title: Mundos
description: Crea, copia, guarda y restaura mundos, define su hora, clima, borde y dificultad, y reproduce sonidos y partículas.
---

# Mundos

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Mundos, mapas de altura, sonidos, partículas y mundos creados en tiempo de ejecución.

## world_by_name

Obtiene un mundo cargado por el ID de su dimensión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | La dimensión, por ejemplo `minecraft:the_nether`. |

Resultado: [`handle:world`](README.md#handles). El mundo.

## world_name

El ID de dimensión de un mundo. Uno cerrado todavía lo tiene en su `world_unload` y en el `player_change_world` de los jugadores que tuvieron que salir de él.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 52 | 1.0 | region, global, worldgen, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_name(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |

Resultado: `str`. El identificador.

## world_create

Crea o carga un mundo durante la ejecución. El identificador se devuelve en estado pendiente. Consulta su estado con `world_open_state`. El mundo se publica en la primera barrera de tick después de abrirse correctamente. El mundo puede seguir pendiente después del siguiente tick mientras se prepara la apertura.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 53 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El ID de la nueva dimensión en el espacio de nombres del plugin. |
| `settings` | `bytes` | Un compuesto NBT: las cadenas `dimension_type` y `generator` (ID de ajustes de ruido de vanilla o `minecraft:flat`), el entero largo `seed`, la cadena opcional `storage` (`anvil` por defecto, o el nombre del `storage_claim` de un plugin) y la cadena opcional `source` (nombre de la plantilla Anvil, solo con `anvil` y si el destino no existe). Desde la API 1.11, la cadena `like` puede nombrar un mundo cargado en lugar de `dimension_type`, `generator` y `seed`. El mundo nuevo se genera entonces como aquel, sin revelar su semilla al plugin. Desde la API 1.186, `source_area`, un array de enteros con la x y la z menores y la x y la z mayores en bloques, copia solo los archivos de región de la plantilla que contienen algún bloque de esa zona. El resto se genera, y los chunks forzados de la plantilla no se copian. Se ignora si el mundo ya existe, igual que `source`. Desde la API 1.188, la cadena opcional `snapshot` copia una instantánea en un mundo Anvil nuevo del mismo espacio de nombres con ajustes coincidentes y sin fijaciones de proveedor (como `vault:arena`); los servidores anteriores la ignoran. Con `minecraft:flat` se requiere `flat` con `biome` y `layers`. Con ruido, `biome` fija el bioma. Ambos admiten `structures` (`0b` o `1b`). Omite estas opciones con `like` y mantenlas al volver a abrir el mundo. |

Resultado: [`handle:world`](README.md#handles). El mundo pendiente.

## world_unload

Encola la descarga de un mundo creado por el plugin en la barrera de tick y devuelve `pending`. Repite la llamada para consultar el resultado. `conflict` significa que el mundo está ocupado o en uso; el plugin puede teletransportar a los jugadores fuera y volver a intentarlo. No se mueve a ningún jugador y la descarga solo se completa tras guardar los datos de forma duradera.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_unload(uint64_t ctx, uint64_t world, uint32_t save);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `save` | `bool` | Debe ser `true`; no se admite descargar sin guardar. |

Devuelve 0 si la operación se completa correctamente.

## world_top_y

Obtiene la parte superior de una columna según uno de los mapas de altura de vanilla, leyendo el mundo durante la llamada como lo hace `block_get`. Un chunk conserva cuatro mapas, así que `world_surface_wg` y `ocean_floor_wg`, disponibles solo durante la generación, devuelven `bad_argument`. Devuelve `out_of_region` para otro mundo o una columna fuera de la región, `not_found` si el chunk no se ha cargado del todo y `wrong_phase` en una llamada de un proveedor de permisos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 55 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | La coordenada X del bloque en esta región. |
| `z` | `i32` | La coordenada Z del bloque en esta región. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | El mapa de altura. |

Resultado: `i32`. La coordenada Y encima del bloque coincidente más alto.

## world_play_sound

Reproduce un sonido en el mundo de la región que hace la llamada, para los jugadores dentro del alcance que usa vanilla. La posición debe estar en esa región.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 56 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_play_sound(uint64_t ctx, uint64_t world, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `sound` | [`handle:registry_entry`](README.md#handles) | El evento de sonido. |
| `at` | [`layout:Vec3`](types.md#vec3) | La posición del sonido. |
| `volume` | `f32` | El volumen, con 1 como valor normal. |
| `pitch` | `f32` | El tono, con 1 como valor normal. |

Devuelve 0 si la operación se completa correctamente.

## world_particles

Muestra partículas en el alcance habitual de 32 bloques de vanilla. La posición debe estar en la región que hace la llamada. Los tipos de partículas con opciones devuelven `unsupported`: muéstralos con `particle_show`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 57 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_particles(uint64_t ctx, uint64_t world, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `particle` | [`handle:registry_entry`](README.md#handles) | El tipo de partícula. |
| `at` | [`layout:Vec3`](types.md#vec3) | El centro. |
| `spread` | [`layout:Vec3`](types.md#vec3) | La dispersión a lo largo de cada eje. |
| `count` | `i32` | La cantidad de partículas. |
| `speed` | `f32` | La velocidad de las partículas. |

Devuelve 0 si la operación se completa correctamente.

## world_open_state

Indica si el mundo solicitado está pendiente, publicado o si su apertura falló. No se puede buscar por nombre un mundo pendiente o cuya apertura falló.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 170 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_open_state(uint64_t ctx, uint64_t world, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Identificador devuelto por `world_create`. |

Resultado: [`enum:WorldOpenState`](types.md#worldopenstate). Resultado en la última barrera de tick.

## world_border

Lee el borde real de un mundo cargado, incluidos los cambios encolados en esta llamada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 190 | 1.1 | global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_border(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |

Resultado: [`layout:WorldBorderState`](types.md#worldborderstate). El estado del borde.

## world_set_border_size

Encola un cambio del diámetro del borde real para aplicarlo en la barrera del tick tras una llamada exitosa.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 191 | 1.1 | global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_set_border_size(uint64_t ctx, uint64_t world, double diameter, int32_t ticks);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |
| `diameter` | `f64` | Diámetro objetivo en bloques, de 1 a 59999968. |
| `ticks` | `i32` | Duración en ticks, o cero para un cambio inmediato. |

Devuelve 0 si la operación se completa correctamente.

## world_set_border_center

Encola un cambio del centro del borde real para aplicarlo en la barrera del tick tras una llamada exitosa.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 192 | 1.1 | global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_set_border_center(uint64_t ctx, uint64_t world, double x, double z);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |
| `x` | `f64` | Centro X en bloques, entre -29999984 y 29999984. |
| `z` | `f64` | Centro Z en bloques, entre -29999984 y 29999984. |

Devuelve 0 si la operación se completa correctamente.

## world_set_pvp

Encola el ajuste de combate entre jugadores del mundo seleccionado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 193 | 1.1 | global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_set_pvp(uint64_t ctx, uint64_t world, uint32_t enabled);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |
| `enabled` | `bool` | Si está activado. |

Devuelve 0 si la operación se completa correctamente.

## world_set_spawning

Encola el ajuste de aparición de criaturas del mundo seleccionado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 194 | 1.1 | global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_set_spawning(uint64_t ctx, uint64_t world, uint32_t enabled);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |
| `enabled` | `bool` | Si está activado. |

Devuelve 0 si la operación se completa correctamente.

## world_set_difficulty

Establece la dificultad del mundo seleccionado. Se aplica en la barrera del tick.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 195 | 1.1 | global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_set_difficulty(uint64_t ctx, uint64_t world, int32_t difficulty);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |
| `difficulty` | `i32` | 0 pacífico, 1 fácil, 2 normal o 3 difícil. |

Devuelve 0 si la operación se completa correctamente.

## world_set_time

Establece el reloj predeterminado del mundo seleccionado. Se aplica en la barrera del tick.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 196 | 1.1 | global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_set_time(uint64_t ctx, uint64_t world, int32_t ticks);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |
| `ticks` | `i32` | Ticks transcurridos no negativos. |

Devuelve 0 si la operación se completa correctamente.

## world_set_weather

Establece el clima del mundo seleccionado. Se aplica en la barrera del tick.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 197 | 1.1 | global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_set_weather(uint64_t ctx, uint64_t world, int32_t weather, int32_t ticks);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |
| `weather` | `i32` | 0 despejado, 1 lluvia o 2 tormenta. |
| `ticks` | `i32` | Duración positiva en ticks. |

Devuelve 0 si la operación se completa correctamente.

## world_snapshot

Descarga y guarda de forma duradera un mundo Anvil dinámico vacío, y reemplaza su única instantánea fuera del tick. Repite la llamada tras `pending`. Vuelve a abrir el mundo por nombre al terminar.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 199 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_snapshot(uint64_t ctx, uint64_t world);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo Anvil dinámico del plugin. |

Devuelve 0 si la operación se completa correctamente.

## world_rollback

Descarga un mundo Anvil dinámico vacío y restaura su instantánea fuera del tick. Repite la llamada tras `pending`. Vuelve a abrir el mundo por nombre al terminar. Tras `io_error`, los archivos del mundo siguen como estaban.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 200 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_rollback(uint64_t ctx, uint64_t world);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo Anvil dinámico del plugin. |

Devuelve 0 si la operación se completa correctamente.

## world_delete

Descarga y elimina un mundo Anvil dinámico vacío y su instantánea fuera del tick. Repite la llamada tras `pending`. La plantilla no cambia. Tras `io_error`, los archivos del mundo siguen como estaban.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 201 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_delete(uint64_t ctx, uint64_t world);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo Anvil dinámico del plugin. |

Devuelve 0 si la operación se completa correctamente.

## terrain_top_y

Lee una columna de un mapa de alturas de un chunk completo de un mundo publicado, incluso fuera de la región de la llamada. Devuelve `pending` si el chunk no está completo. No carga terreno ni acepta mapas de alturas de generación.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 225 | 1.5 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_terrain_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo de destino. |
| `x` | `i32` | X del bloque, dentro de los límites del mundo. |
| `z` | `i32` | Z del bloque, dentro de los límites del mundo. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | El mapa de alturas actual. |

Resultado: `i32`. La Y por encima del bloque válido más alto.

## terrain_request

Encola un ticket temporal de carga para un chunk de destino tras una llamada correcta. Se aplica en un tick posterior sin mover al jugador. Comprueba si está listo con `terrain_top_y` o `terrain_block_get`. Devuelve `budget_exceeded` cuando el total de tickets pendientes y activos del servidor alcanza el límite de `plugin-terrain-tickets`, que por defecto es 16.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 226 | 1.5 | region, global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_terrain_request(uint64_t ctx, uint64_t world, int32_t x, int32_t z);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo de destino. |
| `x` | `i32` | X del bloque, dentro de los límites del mundo. |
| `z` | `i32` | Z del bloque, dentro de los límites del mundo. |

Devuelve 0 si la operación se completa correctamente.

## world_restore

Encola una restauración condicional de bloques, objetos del suelo y ranuras de jugadores relacionados. También requiere `action_audit` y una suscripción a `world_restore_result`. Al empezar el siguiente tick, el servidor compara con el mundo cada bloque, objeto y ranura que espera el plan, y entonces lo cambia todo o nada. Devuelve `conflict` si el plan dejaría más de algún objeto del que encuentra, `bad_argument` si el plan está mal formado o sus flags dejarían que un contenedor suelte su contenido, `out_of_region` si un bloque queda fuera de la región que llama, `budget_exceeded` si una llamada supera las 4.096 entradas o 1 MiB o ya esperan 256 restauraciones, y `wrong_phase` donde `block_set` también lo devolvería.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 230 | 1.5 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_restore(uint64_t ctx, uint64_t world, const uint8_t* plan_ptr, size_t plan_len, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo de la región que llama. |
| `plan` | `bytes` | El plan como compuesto NBT. Consulta la guía de mundos y bloques. |

Resultado: `i64`. Un número de solicitud local al plugin. Solo `world_restore_result` indica si cambió algo.

## world_changes_watch

Define qué cambios de un mundo observa este plugin. Mientras algún plugin observe, el servidor guarda todos los cambios de bloques y, si se pide, de lo que contienen los contenedores y otras entidades de bloque y de lo que pasa con cada objeto suelto, los cause lo que los cause y en el orden en que ocurren. Empieza en el tick siguiente, sustituye lo que el plugin observaba allí, se conserva al recargarlo y acaba cuando se descarga o se desactiva. Los cambios se leen con `world_changes_read`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 258 | 1.11 | region, global, server, live | `action_audit` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_changes_watch(uint64_t ctx, uint64_t world, uint32_t kinds);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `kinds` | `u32` | 1 para bloques, más 2 para ranuras de contenedores y datos de entidades de bloque, 4 para objetos sueltos y 8 para marcos, cuadros, soportes para armaduras, barcas, vagonetas y cristales del End, o 0 para parar. Desde la API 1.42, suma 16 para cada ranura de lo que contienen los marcos, los soportes para armaduras, las barcas con cofre, las vagonetas con cofre y con tolva y los cofres de ender, lo que incluye 8. Un servidor anterior rechaza 16 con `bad_argument`. |

Devuelve 0 si la operación se completa correctamente.

## world_changes_read

Lee una página de los cambios guardados de un mundo observado, del más antiguo al más nuevo, sin gastarlos para otros plugins. Pedir cambios desde un número indica que este plugin ya terminó con los anteriores; el servidor los olvida cuando todos los plugins que observan el mundo han terminado con ellos. Guarda como máximo 262.144 cambios o 32 MiB de datos y descarta los más antiguos al pasarse, que la página cuenta como perdidos. Un registro nuevo empieza cuando arranca el servidor, cuando se vuelve a cargar el mundo y cuando un plugin empieza a observar un mundo que ninguno observaba. Un número de un registro anterior da una página desde el cambio más antiguo guardado y 9.223.372.036.854.775.807 perdidos, porque nadie contó lo que cambió entre medias. Devuelve `not_found` para un mundo que este plugin aún no observa y `wrong_phase` en una llamada que no puede leer el mundo. Una página también trae las clases de cambio que solo pidió otro plugin, y los servidores futuros pueden añadir más, así que omite las que no conozcas.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 259 | 1.11 | region, global, server, live | `action_audit` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_changes_read(uint64_t ctx, uint64_t world, int64_t from, int32_t most, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `from` | `i64` | El número del primer cambio que leer, tomado de la última página, o 0 para el más antiguo guardado, sin nada perdido. |
| `most` | `i32` | El máximo de cambios que leer, de 1 a 16.384. Una página ocupa como máximo 1 MiB, o un solo cambio mayor. |

Resultado: `bytes`. En little-endian: el número `i64` desde el que seguir leyendo, el número `i64` del primer cambio de la página, los perdidos (`i64`), los que aún esperan (`i64`) y las cantidades `i32` de cambios y de causas. Cada cambio ocupa 56 bytes: tiempo de juego `i64`, x, y, z `i32`, estados de bloque anterior y nuevo `u32`, ranura `i32` o -1, clase `i32` (0 un bloque, 1 datos de una entidad de bloque, 2 una ranura, 3 un objeto que cae al mundo, 4 recogido por un jugador, criatura o tolva, 5 unido a otro, 6 perdido, 7 un marco, cuadro, soporte para armaduras, barca, vagoneta o cristal del End colocado, 8 uno desaparecido, 9 una ranura de lo que contiene una entidad o un cofre de ender), índice `i32` de su causa, longitudes `i32` de sus datos antes y después, y 8 bytes a cero. Cada causa es la causa `i32`, indicadores `i32` (1 tiene autor, 2 tiene lugar), el UUID del autor en dos `i64`, x, y, z `i32` de origen y luego el tipo de entidad y el ID del plugin, cada uno con longitud `i32` y UTF-8. Después van, en orden, los datos de cada cambio antes y después, como NBT. En un objeto, los datos de después son la pila, y los de antes, dos UUID, cada uno en dos `i64`: primero el suyo y luego el del jugador o la criatura que lo lanzó en la clase 3 y el del objeto al que se unió en la clase 5, o ceros. Las causas son las de `world_guards_set`, además de 0 otra cosa, 1 un jugador, 2 un plugin, 3 un comando, con el jugador que lo ejecutó como autor, 19 una tolva, 28 redstone, 29 un portal y 30 un objeto que estuvo demasiado tiempo en el suelo. Las clases 7 y 8 dan el UUID de la entidad como el de un objeto y, como datos de después, los de la entidad. La clase 9 tiene como datos de antes el UUID de quien lo contiene en dos `i64`, su tipo de entidad como longitud `i32` y UTF-8 y después la pila en NBT, vacía si no hay, y como datos de después la pila. Quien contiene un cofre de ender es su jugador, donde esté, como `minecraft:player`. Un marco tiene la ranura 0, y sus estados de bloque son cuánto estaba y está girado su objeto, de 0 a 7. Las ranuras de un soporte para armaduras son 0 mano principal, 1 mano secundaria, 2 pies, 3 piernas, 4 pecho y 5 cabeza. Si se pidió 16, lo que contenía una entidad al romperse está en los datos de su clase 8 y no tiene cambios propios.

## world_guards_set

Sustituye las cajas de un mundo que protege este plugin. El servidor rechaza por sí mismo lo que una caja deniega, sin llamar al plugin y en todos los hilos que procesan el mundo, incluso si el plugin queda desactivado por un fallo o por su presupuesto. Las cajas valen desde el tick siguiente hasta que se sustituyen o el plugin se descarga. Una recarga las conserva, y también un reinicio: se guardan con el mundo y valen antes de su primer tick. Las de un plugin ausente esperan a que vuelva. Entre las cajas de un plugin decide la de mayor prioridad que diga algo de una causa, y en un empate gana el rechazo; ninguna caja permite lo que rechaza la de otro plugin. Las causas posibles son 2 lo que cambia otro plugin, 3 lo que cambia un comando, 4 dinamita, 5 creepers, 6 bolas de fuego, 7 el wither, 8 otras explosiones, 9 propagación del fuego, 10 bloques consumidos por el fuego, 11 lava que prende fuego, 12 rayos, 13 agua, 14 lava, 15 lava o agua que se vuelve piedra o hielo, 16 pistones, 17 bloques que caen, 18 dispensadores, 20 criaturas, 21 crecimiento, también con polvo de hueso, 22 hierba, setas y sculk que se extienden, 23 hojas, coral, hierba y necelio que mueren, 24 formación de nieve y hielo, 25 deshielo, 26 tierra de cultivo que se seca y 27 oxidación del cobre. El código 29 controla el encendido de un portal del Nether. Basta con prohibirlo en una celda del interior del marco para impedir que se encienda todo el portal. El origen es el fuego. Otras cuatro no son cambios de bloques: 32 un jugador que daña a otro si cualquiera de los dos está en la caja, 33 criaturas que aparecen solas o de un generador, 34 cualquier daño a un jugador y 35 marcos, cuadros, soportes para armaduras, vehículos y cristales del End dañados por un proyectil, una criatura o una explosión. Las demás son acciones de jugadores, que una caja rechaza a todos menos a sus miembros: 36 romper bloques, objetos colgados, soportes y vehículos, 37 colocarlos o modificarlos, 38 usar puertas, botones, palancas, camas y mesas de trabajo, 39 abrir lo que contiene objetos, aunque el libro de un atril se puede leer, 40 usar criaturas y vehículos, 41 dañar animales, 42 dañar monstruos, 43 pisotear tierra de cultivo, huevos de tortuga y hielo, 44 placas de presión, cuerdas trampa y foliogotas grandes, 45 entrar en la caja y 46 salir de ella, a pie, montado, por un portal o movido por otro plugin, 47 soltar objetos, 48 recogerlos y 49 una perla de ender o fruta coral desde allí o hacia allí. También 53, llegar a la caja por el teletransporte de un comando, al entrar al servidor o al reaparecer. Quien fuera a entrar o reaparecer allí va al punto de aparición del mundo, aunque una caja también lo rechace. El disparo de un jugador contra un bloque cuenta como acto suyo, aunque ya se haya ido, y también el paso de su montura o vehículo por algo de 44. El disparo de un dispensador o de una criatura y un objeto soltado no son de nadie. Los miembros también se libran de 2 y 3, y ninguna caja detiene a su propio plugin. Las últimas son 50 un jugador dañado por una caída, 51 un jugador dañado por una criatura, 52 monstruos que aparecen donde otras criaturas sí pueden, 54 curarse con la comida o en pacífico y 55 pasar hambre, estas dos también para los miembros. Tanto 2 como 3 incluyen añadir, mover, dañar y quitar entidades que no sean jugadores, y cambiar sus datos y objetos. Una explosión rechazada por una caja también respeta los marcos, cuadros, soportes, vehículos y objetos sueltos que hay en ella. En una caja con una lista de tipos, todo lo que dice se refiere solo a ellos, o a todos menos a ellos, y el resto queda para las cajas de menor prioridad. Puede nombrar de 4 a 8, que se juzgan por la entidad que explota, aunque una cama o un nexo de reaparición no la tienen; 20, por la criatura; 21, 22, 23 y 25, por el bloque que crece, se propaga, muere o se derrite, o por aquello en lo que se convierte su lugar; 24, por lo que se forma; 33 y 52, por la criatura; 35 y de 40 a 42, por la entidad; 36, por el bloque o la entidad que se rompe; 37, por el bloque colocado o modificado, por la entidad colocada o modificada, o por el objeto usado cuando interviene, lo que no ocurre al ajustar un repetidor, recoger bayas o girar lo que hay en un marco; 38, 39, 43 y 44, por el bloque o por la entidad que se abre; y 49, por el objeto. Un nombre vale en todos los registros que lo tienen, uno que no está en ninguno no trata de nada, y una etiqueta es lo que contiene en cada momento, también después de `/reload`. Las cajas con el mismo número son un solo lugar para lo que viene de fuera. Devuelve `bad_argument` para una caja mal formada, un mensaje demasiado largo para mostrarlo o listas más largas de lo permitido, y para cualquier otra causa o una que no trate de ningún tipo en una caja con una lista de tipos. Un mensaje que es un componente de texto falla igual que en `player_send`: con `bad_layout` si los bytes no son NBT, `bad_argument` si no es un componente y `wrong_phase` antes de que el servidor pueda leerlo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 260 | 1.11 | region, global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_guards_set(uint64_t ctx, uint64_t world, const uint8_t* boxes_ptr, size_t boxes_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `boxes` | `bytes` | En little-endian, como máximo 65.536 cajas y 8 MiB, o nada para no proteger nada. Primero, las cantidades `u32` de cajas, grupos, esquinas y mensajes, el grupo `u32` al que ninguna caja rechaza y la cantidad `u32` de listas. Luego, 80 bytes por caja: x, y, z mínimos `i32`; x, y, z máximos `i32`, ambos dentro de la caja; la prioridad `i32`; el grupo `u32` de sus miembros; el índice `u32` de la primera esquina del polígono al que se recorta y su número `u32` de esquinas, de 3 a 1.024, o 0 para toda la caja; el mensaje `u32` que ve un jugador rechazado; la etiqueta `u32` de la que avisa `player_boxes_changed`, o 0, y tres máscaras `u64` con un bit por causa, `1 << cause`: las denegadas, las permitidas y las denegadas solo si vienen de fuera de la caja, que no pueden ser 2, 3, ni 36 o más; la lista `u32` de criaturas a las que se refieren sus 33 y 52, o 0 para todas; la lista `u16` de los tipos a los que se refiere todo lo que dice, una de las primeras 4.096, más 32.768 para todos menos esos, o 0 para todo; y el número `u16` de las cajas con las que forma un solo lugar, o 0. Estos dos últimos eran 4 bytes a cero antes de la 1.40. Después, cada grupo: una cantidad `u32`, 4 bytes a cero y los UUID de sus jugadores en dos `i64`; cada esquina: x, z `i32`; cada mensaje: una longitud `u32` y UTF-8, como máximo 65.535 bytes en Modified UTF-8, o desde la 1.40, con el bit más alto de la longitud activado, como máximo 64 KiB del NBT de un componente de texto como lo recibe `player_send`; y cada lista: una cantidad `u32` e ID escritos como los mensajes, de tipos de entidad para las criaturas, y de bloques, tipos de entidad y objetos, o sus etiquetas después de un `#`, para los tipos. Usa `types` para proteger a las criaturas de un plugin de los ataques de jugadores. Como en 1.0, las cajas sin `types` siguen protegiendo los objetos con `pickable` de golpes directos y proyectiles mediante `ACT_BREAK` y `ACT_PLACED_HURT`. Las etiquetas y los nombres como `:bat` solo funcionan en `types`. La lista antigua `mobs` sigue usando ID de tipos de entidad solo para la aparición de criaturas. Solo las listas usadas por `types` cuentan para el límite de 65.536 nombres por llamada, y cada lista compartida cuenta una sola vez. Los grupos, mensajes y listas se cuentan desde 1, y 0 es ninguno. |

Devuelve 0 si la operación se completa correctamente.

## world_edit

Pone en cola una edición de cualquier número de bloques, biomas y entidades en cualquier parte de un mundo. Empieza en el tick siguiente, cambia los bloques en el orden dado, como máximo `rate` por tick, carga los chunks que necesita al llegar a ellos y sigue aunque el plugin se descargue. Los bloques sustituidos no sueltan nada, contengan lo que contengan. Un bloque que no es el esperado, o que rechaza la caja de otro plugin, se deja como está y cuenta como conflicto. Su avance y las filas que la deshacen se leen con `world_edit_read`. En los cambios del servidor aparecen el plugin y `actor` como causa. Una edición en curso cuando el servidor se detiene no se termina después, y una cuyas filas para deshacer ya no caben se detiene ahí. Activa el bit 30 de `flags` para poder deshacer cualquiera de las dos hasta donde llegó. Una edición con ese bit también se detiene si se desactiva su plugin. Si sus filas ya no caben, espera hasta un minuto a que el plugin siga leyendo. Si se guardan filas para deshacer y no se puede escribir el NBT de una entidad de bloque, el bloque queda intacto y se cuenta un fallo. Solo con el bit 30 se omite también el bloque o la entidad y se cuenta un fallo si la fila para deshacer y la cabecera de página de 64 bytes superarían 1 MiB. Devuelve `budget_exceeded` con 64 MiB de ediciones y filas para deshacer de este plugin retenidos en el mundo, y `bad_argument` para filas mal formadas, un estado de bloque desconocido o una altura fuera del mundo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 261 | 1.11 | region, global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_edit(uint64_t ctx, uint64_t world, uint32_t flags, int32_t rate, int64_t actor_most, int64_t actor_least, const uint8_t* rows_ptr, size_t rows_len, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `flags` | `u32` | Indicadores `BLOCK_UPDATE_*` para cada bloque, como en `block_set`. Con el bit 31 no se guardan filas para deshacer. El bit 30, desde la API 1.31, permite que `world_edit_read` las dé mientras la edición está en curso, y no puede ir con el bit 31. Un servidor anterior lo rechaza con `bad_argument`. |
| `rate` | `i32` | El máximo de bloques que cambiar por tick, de 1 a 65.536. Las ediciones de un mundo comparten 65.536. Cada ocho bloques que quedan como estaban cuentan como uno. |
| `actor_most` | `i64` | La mitad más significativa del UUID del jugador para quien se hace, o 0. |
| `actor_least` | `i64` | La mitad menos significativa, o 0. |
| `rows` | `bytes` | Los bloques, en little-endian: x, y, z `i32`, el estado `u32` que se espera allí o 0xFFFFFFFF para cualquiera, el estado `u32` que poner y luego la longitud `i32` de los datos de su entidad de bloque y esos datos como compuesto NBT. Una longitud negativa indica otro tipo de fila: -1 pone una línea de bloques, cuyo número `i32` hacia el este va a continuación; -2 pone un bioma, cuyo ID de registro es el estado, en tantas celdas de 4 por 4 por 4 hacia arriba como indica el `i32` siguiente; -3 añade una entidad, seguida de la longitud `i32` de su NBT y el propio NBT; y -4 quita una entidad y todo lo que la monta salvo jugadores, seguida de su UUID en dos `i64`. -6 pone una caja: 12 y después tres tamaños `i32`, hacia el este, hacia arriba y hacia el sur, de 268.435.456 bloques en total como máximo. Va chunk por chunk y, en cada uno, hacia el este, hacia el sur y luego hacia arriba. -7 nombra un conjunto de estados y -8 una mezcla de ellos, para las filas que van detrás en esta llamada: un número de 0 a 63 como x, 0 como y y z, la longitud `i32` del resto y después de 1 a 4.096 pares de `u32`. Los de un conjunto son el primer y el último estado de cada intervalo; su estado esperado es 0 para esos o 1 para todos menos esos, y su estado, 0. Los de una mezcla son un estado y cuánto pesa, 1 como mínimo y 2.147.483.647 en total, y su estado esperado y su estado son la mitad baja y la mitad alta de una semilla. Un bloque, una línea o una caja lleva entonces 0xC0000000 más el número de un conjunto como estado esperado, o más el de una mezcla como estado que poner, pero no con los datos de una entidad de bloque. Un bloque que un conjunto deja fuera se recorre y no es un conflicto. Una mezcla elige solo por el lugar del bloque y la semilla, igual en todas las versiones. Nombrar uno cuenta para `rate` tantos bloques como pares tiene. Desde la API 1.33, -9 pone ranuras del contenedor que hay ahí y deja las demás y el bloque, aunque una estantería tallada, un tocadiscos y un atril muestran entonces en su estado lo que contienen: 0 como estado que poner, la longitud `i32` del resto y, para cada una de entre 1 y 256 ranuras, ninguna repetida, su número `i32`, la longitud `i32` de la pila que se espera en ella o -1 para cualquiera, la longitud `i32` de la pila que poner ahí, y ambas como compuestos NBT sin ranura, tal como las da `world_changes_read`, o vacías si no hay nada. La ranura -1 es lo que la entidad de bloque guarda además de objetos, como el texto de un cartel o el disco de un tocadiscos. Cada ranura cuenta como un bloque. Una tabla de botín en la ranura -1 falla, porque el botín ocuparía el lugar de todo lo que tiene el contenedor. Una ranura que no contiene lo esperado es un conflicto, como lo son todas si ahí no hay una entidad de bloque o el botín aún no se ha generado, y una que no conservaría la pila falla. Una pila no es un objeto creado ni perdido, así que ningún evento pregunta por ella. -5 coloca las filas que van detrás, hasta el siguiente -5: 0 como longitud, y como estado esperado un `BlockMirror` y como estado un `BlockRotation`. Se reflejan, luego se giran alrededor del bloque en 0, 0, 0 y luego se desplazan según su x, y y z. Eso vale también para los estados de los bloques y para las entidades, y una entidad boca abajo sigue de pie, salvo los marcos y los cuadros. Los biomas van a la celda donde cae la esquina de la suya. Un estado esperado se compara tal como se dio, y -4 no cambia. Una fila así puede ir además de 1 MiB. Un servidor anterior rechaza con `bad_argument` una edición que tenga cualquiera de estas. |

Resultado: `i64`. El número de la edición.

## world_edit_read

Indica cuánto ha avanzado una edición de este plugin y, cuando termina, da las filas que la deshacen, empezando por el último bloque cambiado. Pasa esas filas a `world_edit` para deshacerla; cada una espera el bloque que dejó la edición, así que lo cambiado después se queda. Una edición puesta en cola con el bit 30 de sus `flags`, o una copia con 4 en sus `kinds`, da sus filas también mientras está en curso, en el orden en que las hizo, así que lo que la deshace son esas filas de la última a la primera. Una fila no cambia nunca una vez que se puede leer, y las de un tick se pueden leer desde la fase de paquetes de ese tick. Leer una edición así desde un número mayor que 0 dice que este plugin ya tiene las filas anteriores, que el servidor olvida si la llamada tiene éxito y que dejan de contar para los 64 MiB. Leer desde antes de la primera fila que aún se conserva no da filas, solo el número desde el que seguir. Mientras el servidor está en pausa sin jugadores, una edición así espera, porque no se llama a ningún plugin. Una edición terminada se conserva 12.000 ticks. Devuelve `not_found` para cualquier otra edición y en el tick en que se pone en cola. Para una copia de `world_copy` da lo copiado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 262 | 1.11 | region, global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_edit_read(uint64_t ctx, uint64_t world, int64_t edit, int64_t from, int32_t most, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `edit` | `i64` | El número de la edición. |
| `from` | `i64` | Cuántas filas saltar, tomado de la última página, o 0. |
| `most` | `i32` | El máximo de filas para deshacer que leer, de 0 a 65.536. Una página ocupa como máximo 1 MiB. Solo las ediciones y copias que se leen al terminar pueden devolver una fila mayor por separado. |

Resultado: `bytes`. En little-endian: el estado `i32` (0 en espera, 1 en curso, 2 terminada, 3 detenida), el número `u32` de conflictos que rechazó la caja de otro plugin, que se detiene en su máximo y vale 0 en los bytes 4 a 7 salvo que la edición active el bit 30 (API 1.31 o posterior), y, como `i64`, los bloques recorridos, el total, los cambiados, los conflictos, los fallidos, cuántas filas saltar la próxima vez y cuántas hay en total, contando las olvidadas. Siguen las filas para deshacer, tal como las recibe `world_edit`.

## world_edit_end

Detiene una edición de este plugin donde esté al empezar el tick siguiente, conservando las filas que deshacen lo hecho, u olvida una que ya terminó.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 263 | 1.11 | region, global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_edit_end(uint64_t ctx, uint64_t world, int64_t edit);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `edit` | `i64` | El número de la edición. |

Devuelve 0 si la operación se completa correctamente.

## world_copy

Pone en cola la copia de una caja de cualquier parte de un mundo en filas que acepta `world_edit`. Empieza en el tick siguiente, lee como máximo `rate` bloques por tick y carga los chunks necesarios al llegar a ellos, uno tras otro. Síguela con `world_edit_read`, que da las filas cuando termina, empezando por lo primero copiado, y olvídala con `world_edit_end`. No incluye lo que cambie detrás de ella mientras avanza. Para pegarlas en otro sitio, suma el mismo desplazamiento a la posición de cada fila o, desde la API 1.34, pon delante una fila -5, que también puede reflejarlas y girarlas. Una copia que ocuparía más de 64 MiB junto con las ediciones de este plugin se detiene ahí, así que lee una mayor mientras está en curso, con 4 en `kinds`. Con 4 en `kinds`, la copia se detiene antes de una fila que con la cabecera de página de 64 bytes superaría 1 MiB. Devuelve `budget_exceeded` para más de 268.435.456 bloques o si no queda sitio, y `bad_argument` para una caja con las esquinas invertidas o fuera del mundo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 264 | 1.11 | region, global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_copy(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint32_t kinds, int32_t rate, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | La caja, con ambas esquinas dentro. |
| `kinds` | `u32` | Qué copiar además de los bloques y los datos de entidades de bloque: 1 para biomas, 2 para entidades salvo jugadores. Suma 4, desde la API 1.31, para leer las filas mientras está en curso, como explica `world_edit_read`. Un servidor anterior lo rechaza con `bad_argument`. |
| `rate` | `i32` | El máximo de bloques que leer por tick, de 1 a 65.536. Las ediciones y copias de un mundo comparten 65.536. |

Resultado: `i64`. El número de la copia, como el de una edición.

## particle_show

Muestra partículas de cualquier tipo de vanilla, con las opciones que acepta `/particle`, como el color de `minecraft:dust` o el bloque de `minecraft:block`. La posición debe estar en la región que hace la llamada, salvo que se indique `player`. Devuelve `bad_argument` si vanilla no puede leer el tipo o las opciones o si un objeto no se puede enviar, y `unsupported` para un tipo de partícula registrado por un plugin.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 276 | 1.18 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_particle_show(uint64_t ctx, uint64_t world, const uint8_t* particle_ptr, size_t particle_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed, uint32_t flags, uint64_t player);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `particle` | `bytes` | Un compuesto NBT binario sin nombre: `type` y las opciones del tipo, como en `/particle`. Desde 1.193 también `speeds`, tres números de coma flotante para los ejes en lugar de `speed`, y `randomization`, que es `default`, `alternative` o `alternative_with_speed`. |
| `at` | [`layout:Vec3`](types.md#vec3) | El centro. |
| `spread` | [`layout:Vec3`](types.md#vec3) | La dispersión a lo largo de cada eje. |
| `count` | `i32` | La cantidad de partículas. Con 0, una sola partícula que se mueve en la dirección de `spread` a la velocidad `speed`. |
| `speed` | `f32` | La velocidad de las partículas. |
| `flags` | [`enum:ParticleFlag`](types.md#particleflag) | Bits de `ParticleFlag`, o 0. Otros bits devuelven `bad_argument`. |
| `player` | [`handle:player`](README.md#handles) | El único jugador que las recibe. Debe estar en esta región y en `world`. Nulo para todos los jugadores a menos de 32 bloques, o de 512 con `force`. Puede ser un identificador nulo. |

Devuelve 0 si la operación se completa correctamente.

## chunk_loaded

Indica si un chunk de cualquier mundo cargado está cargado, de modo que se puedan leer sus bloques. No carga nada: pide un chunk con `terrain_request`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 279 | 1.20 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_chunk_loaded(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `chunk_x` | `i32` | La X del chunk. |
| `chunk_z` | `i32` | La Z del chunk. |

Devuelve 1 si se cumple la condición y 0 si no.

## chunk_load

Carga un chunk antes de volver, y lo genera si no existe, para poder leer sus bloques. El servidor lo espera, como hace Paper, y ese tiempo no cuenta para los presupuestos del plugin. Devuelve 0 cuando el servidor no puede esperar, como en un evento en medio del tick de una entidad o mientras un chunk se carga o descarga, o cuando un tick ya ha esperado 15 segundos por los archivos y chunks de los plugins, menos si `crash-hang-seconds` o `max-tick-time` equivale a menos de 25 segundos: el chunk puede estar en un tick posterior. El chunk no se retiene: puede descargarse unos ticks después. Solo los plugins WebAssembly pueden esperarlo: uno nativo recibe `unsupported` para un chunk que no está cargado, y lo pide con `terrain_request`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 291 | 1.20 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_chunk_load(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `chunk_x` | `i32` | La X del chunk. |
| `chunk_z` | `i32` | La Z del chunk. |

Devuelve 1 si se cumple la condición y 0 si no.

## world_uuid

El UUID propio de un mundo, el mismo tras un reinicio: el que Bukkit dejó en `uid.dat` en la carpeta del mundo, o uno creado a partir de la semilla y la dimensión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 295 | 1.20 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_uuid(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |

Resultado: [`layout:Uuid`](types.md#uuid). El UUID.

## world_sound

Reproduce un sonido para todos los jugadores que estén lo bastante cerca para oírlo, con el mismo tipo de nombre que `player_sound`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 298 | 1.20 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_sound(uint64_t ctx, uint64_t world, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo, el de esta región. |
| `sound` | `str` | El ID del sonido. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | El control de volumen con el que suena. |
| `at` | [`layout:Vec3`](types.md#vec3) | Dónde. |
| `volume` | `f32` | Volumen, 1 para el normal. Por encima de 1 llega más lejos. |
| `pitch` | `f32` | Tono, 1 para el normal. |

Devuelve 0 si la operación se completa correctamente.

## world_state

Lee la hora, el clima, la dificultad y los ajustes de un mundo cargado, contando lo que esta llamada haya fijado con `world_set_*`. La luna sigue una hora fijada en esta llamada una vez aplicada. `server_tick` da el tiempo de juego, que comparten todos los mundos. Da `stale_handle` para un mundo que no está cargado, `pending` para uno que aún se está abriendo, `io_error` para uno que no se pudo abrir, `bad_handle` para un handle que no es de un mundo y `wrong_phase` mientras el plugin se carga.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 422 | 1.23 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_state(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |

Resultado: [`layout:WorldState`](types.md#worldstate). El estado del mundo.

## world_game_rule

Lee una regla de juego en un mundo cargado. Los mundos comparten sus reglas, pero `pvp` y `spawn_mobs` dan lo que `world_set_pvp` y `world_set_spawning`, o `/gamerule` en un mundo creado por un plugin, hayan fijado para este mundo. Da `not_found` para una regla que el servidor no tiene, o una cuyo experimento está desactivado, `stale_handle` para un mundo que no está cargado, `pending` para uno que aún se está abriendo, `io_error` para uno que no se pudo abrir, `bad_handle` para un handle que no es de un mundo y `wrong_phase` mientras el plugin se carga.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 423 | 1.23 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_game_rule(uint64_t ctx, uint64_t world, const uint8_t* rule_ptr, size_t rule_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |
| `rule` | `str` | El ID de la regla, como `minecraft:keep_inventory`. Se puede omitir `minecraft:`. |

Resultado: `str`. `true`, `false` o un número entero, como lo muestra `/gamerule`.

## world_guards_read

Las cajas que este plugin protege en un mundo, como las que encuentra allí tras un reinicio. Da lo que rige ahora, así que no lo que haya puesto esta misma llamada, y nunca las de otro plugin. Junta las páginas y `world_guards_set` las acepta tal cual. Las cajas vienen de mayor a menor prioridad y, a igual prioridad, en el orden en que se dieron, los miembros de cada grupo por su UUID, y los nombres con su espacio de nombres. Un plugin que no tiene ninguna allí lee un conjunto sin cajas.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 437 | 1.40 | region, global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_guards_read(uint64_t ctx, uint64_t world, int64_t from, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `from` | `i64` | Cuántos bytes saltar: 0 y después tantos como se hayan leído. Lee todas las páginas en una sola llamada, porque cada una es de las cajas que rigen en ese momento. |

Resultado: `bytes`. En little-endian: el número `i64` de bytes que hay en total y luego hasta 1 MiB de ellos desde `from`, como los toma `world_guards_set`, y ninguno pasado el final.

## chunk_entities_loaded

Indica si el chunk está completamente cargado y sus entidades están listas. Un chunk pausado o vacío también puede estar listo. La consulta no carga el chunk ni inicia una lectura. Sigue siendo falso para un chunk cuyas entidades guardadas no se pueden leer. Las entidades también pueden irse y volver a leerse mientras el chunk sigue cargado, así que comprueba y busca en la misma llamada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 482 | 1.94 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_chunk_entities_loaded(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `chunk_x` | `i32` | La X del chunk. |
| `chunk_z` | `i32` | La Z del chunk. |

Devuelve 1 si se cumple la condición y 0 si no.

## world_game_features

Enumera las funciones del juego activadas en un mundo cargado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 507 | 1.135 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_game_features(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |

Resultado: `bytes`. Una lista NBT de los ID de las funciones como cadenas. El orden puede cambiar.

## world_void_damage

Lee la regla con los cambios encolados durante esta llamada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 527 | 1.148 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_void_damage(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |

Resultado: [`layout:WorldVoid`](types.md#worldvoid). Daño del vacío a los seres vivos de un mundo cargado.

## world_set_void_damage

Encola la regla para la barrera del tick. Dura hasta que se descarga el mundo. El daño negativo y los valores no finitos dan `bad_argument`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 528 | 1.148 | global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_set_void_damage(uint64_t ctx, uint64_t world, uint32_t enabled, float amount, double offset);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |
| `enabled` | `bool` | Si se aplica el daño del vacío. |
| `amount` | `f32` | Daño por golpe antes de aplicar las reglas habituales. Con cero se omite el golpe. |
| `offset` | `f64` | Altura relativa al límite inferior de construcción. Los valores negativos sitúan el umbral por debajo de ese límite. El valor predeterminado es -64. Solo se recibe daño por debajo del umbral. |

Devuelve 0 si la operación se completa correctamente.

## world_sound_with

Como `world_sound` con ajustes opcionales. Un alcance fijo, o el que registró el plugin para ese sonido, sustituye al radio basado en el volumen. Solo los jugadores a una distancia menor que ese radio reciben el sonido, y el cliente lo sigue atenuando según el volumen.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 533 | 1.151 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_sound_with(uint64_t ctx, uint64_t world, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, const uint8_t* options_ptr, size_t options_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo, el de esta región. |
| `sound` | `str` | El ID del sonido. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | El control de volumen con el que suena. |
| `at` | [`layout:Vec3`](types.md#vec3) | Dónde. |
| `volume` | `f32` | Volumen, 1 para el normal. Por encima de 1 llega más lejos. |
| `pitch` | `f32` | Tono, 1 para el normal. |
| `options` | [`layout:SoundOptions`](types.md#soundoptions) | Ajustes opcionales de variante, codificación y alcance del sonido. Deja en cero los campos que no uses. |

Devuelve 0 si la operación se completa correctamente.

## world_clock

Lee un reloj en marcha o en pausa en este mundo. Incluye los cambios de hora pendientes de esta llamada. Una clave inválida da `bad_argument` y una desconocida da `not_found`. `paused` es la pausa del propio reloj y sigue siendo falso mientras `/tick freeze` detiene los relojes. Un mundo eliminado da `stale_handle` y uno que aún se está abriendo da `pending`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 535 | 1.153 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_clock(uint64_t ctx, uint64_t world, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `name` | `str` | Una clave de `world_clock` o la cadena vacía para el reloj predeterminado. |

Resultado: `bytes`. Un compuesto NBT con `name` (cadena), `ticks` (long), `fraction` y la `rate` configurada (float), y los indicadores de un byte `paused`, `advance_time`, `is_default` y `own_clocks`. Vacío si no se indicó un reloj y el mundo carece de reloj predeterminado.

## terrain_request_batch

Solicita tickets de carga temporales para todos los chunks o ninguno. La carga puede generar terreno. Suscríbete primero a `terrain_result`. Comparte el límite de tickets con `terrain_request`. El límite es de todo el servidor. Un chunk listo sigue cargado hasta que se entrega el resultado. Si el plugin se recarga, el resultado se pierde.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 537 | 1.154 | region, global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_terrain_request_batch(uint64_t ctx, uint64_t world, const uint8_t* chunks_ptr, size_t chunks_len, uint32_t flags, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo de destino. |
| `chunks` | `bytes` | De uno a dieciséis pares de coordenadas de chunk. Cada par contiene X y luego Z como `i32` en orden little-endian entre -1875000 y 1874999, ambos incluidos. |
| `flags` | `u32` | El bit 0 renueva los tickets listos dentro del límite del servidor. Los demás bits devuelven `bad_argument`. |

Resultado: `i64`. Un número positivo para esta petición, que su `terrain_result` repite.

## region_owns_chunks

Comprueba si la llamada actual controla un rectángulo de chunks, incluidas ambas esquinas. Los límites deben estar ordenados, caber en coordenadas de bloque de 32 bits con signo y abarcar como máximo 1024 chunks. No carga ni reserva chunks.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 538 | 1.154 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_region_owns_chunks(uint64_t ctx, uint64_t world, int32_t min_x, int32_t min_z, int32_t max_x, int32_t max_z, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `min_x` | `i32` | X mínima de chunk. |
| `min_z` | `i32` | Z mínima de chunk. |
| `max_x` | `i32` | X máxima de chunk. |
| `max_z` | `i32` | Z máxima de chunk. |

Resultado: `bool`. Verdadero en el ámbito del servidor o si la región controla todos los chunks, incluidos los prestados temporalmente. Falso en llamadas globales y en vivo.

## world_drop_item

Pone en cola la creación de una entidad de objeto con la pila indicada sin modificar el inventario. Antes de reservar un ID, comprueba las vinculaciones de la pila y su contenido y si se puede guardar. Aplica las reglas de ámbito, protección y cancelación de `entity_spawn`. No se generan eventos de lanzamiento de objetos por parte de un jugador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 584 | 1.169 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_drop_item(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, const uint8_t* stack_ptr, size_t stack_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `at` | [`layout:Vec3`](types.md#vec3) | La posición dentro de la región de la llamada. |
| `stack` | `bytes` | Una pila no vacía en NBT, de hasta 262144 bytes. |
| `settings` | `bytes` | Un compuesto NBT opcional de hasta 1024 bytes. Acepta `Health`, `Age` y `PickupDelay` como enteros cortos y `Owner` y `Thrower` como UUID. La espera predeterminada antes de recoger el objeto es de diez ticks. |

Resultado: [`handle:entity`](README.md#handles). La entidad reservada. Si más tarde se rechaza la creación, el handle puede quedar obsoleto.

## world_set_biome_remap

Muestra a los jugadores otros biomas en el mundo seleccionado, cambiando los ID de biomas solo en los paquetes. La tabla se aplica en la barrera de tick y se envía con `chunks_biomes` a los jugadores que tienen chunks allí. Todos los pares se aplican a la vez, así que se pueden intercambiar dos biomas. Si un `from_id` aparece varias veces, cuenta el último. Cada mundo tiene una sola tabla: una nueva sustituye a la anterior, también a la de otro plugin, que no recibe ningún aviso y cuya tabla no vuelve. Los chunks guardados nunca cambian, y la tabla se borra cuando su plugin se descarga o se desactiva. Un búfer vacío, o uno que no cambia nada, borra la tabla de este plugin. Cada cambio envía a cada jugador de allí los biomas de todos sus chunks, así que no lo hagas en cada tick. Los chunks a más de 33 chunks del jugador pueden conservar los biomas con los que se enviaron hasta que se envíen de nuevo. Devuelve `bad_argument` cuando `pairs` supera los 65 536 bytes, no es múltiplo de 8 bytes o indica un ID de bioma fuera de rango.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 611 | 1.178 | global, server, live | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_set_biome_remap(uint64_t ctx, uint64_t world, const uint8_t* pairs_ptr, size_t pairs_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |
| `pairs` | `bytes` | Pares little-endian empaquetados `[u32 from_id, u32 to_id]` de ID de biomas en tiempo de ejecución, 8192 como máximo. Un ID son los 32 bits bajos del handle que da `id_resolve`. |

Devuelve 0 si la operación se completa correctamente.

## world_clear_biome_remap

Borra en la barrera de tick la tabla de biomas que este plugin puso con `world_set_biome_remap` en el mundo seleccionado y vuelve a enviar los biomas reales a los jugadores que tienen chunks allí. La tabla de otro plugin se queda.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 612 | 1.178 | global, server, live | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_clear_biome_remap(uint64_t ctx, uint64_t world);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |

Devuelve 0 si la operación se completa correctamente.

## world_feature_preview

Pone en cola la prueba de una feature, como `minecraft:oak`, en cualquier posición de un mundo, sin cambiar el mundo. Carga los nueve chunks que rodean la posición, y cada mundo prueba una feature por tick. Síguela con `world_edit_read`, que da los bloques y los datos de entidades de bloque que pondría como filas que acepta `world_edit`, y olvídala con `world_edit_end`. Cada fila espera el bloque que había, así que al pasarlas por `world_edit` respetan las cajas de otros plugins, se pueden deshacer y no tocan lo que haya cambiado desde entonces. También sirven las features de los paquetes de datos y los tipos de feature de los plugins. La misma semilla en un mundo sin cambios da las mismas filas. Las filas no son todo lo que hace `/place feature`: no incluyen las entidades, que se cuentan como fallidas, ni los ticks de bloque ni las actualizaciones de vecinos. Una feature desconocida termina detenida con -1 en `failed`, y una que falla a medias, con -2, ambas sin filas. Si una detenida tiene 0 o más, se quedó sin sitio y sus filas no están completas. Una que no encuentra sitio termina como hecha, normalmente sin filas. Devuelve `bad_argument` para un ID sin espacio de nombres o una posición fuera del mundo, y `budget_exceeded` si no queda sitio o ya esperan 64 vistas previas del plugin en ese mundo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 615 | 1.186 | region, global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_feature_preview(uint64_t ctx, uint64_t world, const uint8_t* feature_ptr, size_t feature_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `feature` | `str` | El ID de la feature, como lo acepta `/place feature`. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Dónde probarla. |
| `seed` | `i64` | La semilla de sus decisiones al azar. |

Resultado: `i64`. El número de la vista previa, como el de una edición.

## world_template_list

Las plantillas de mundo que el dueño del servidor puso en `world-templates`, que `world_create` acepta como `source`. Cada una es una línea con su nombre, un espacio y cuándo cambió por última vez su carpeta `region` en milisegundos Unix, la más reciente primero. Las versiones futuras pueden añadir más datos a la línea tras otro espacio, así que lee la fecha solo hasta el siguiente. La fecha indica cuándo se añadieron o quitaron archivos de esa carpeta por última vez, así que una copia actualizada en el mismo sitio conserva la antigua. El dueño puede guardar ahí copias de seguridad para que un plugin restaure desde ellas. Lee el disco cada vez, así que no la llames en cada tick. Da como máximo 4.096, que no siempre son las más recientes si hay más, y omite las carpetas sin una carpeta `region` o con un nombre que `source` no acepta. Devuelve `unsupported` si el dueño no configuró una carpeta, `io_error` si no se puede leer y `budget_exceeded` si los plugins esperaron demasiado por archivos en este tick.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.186 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_template_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. Las líneas, vacío si no hay ninguna.

## world_regenerate

Sustituye la instantánea antes de regenerar el mundo vacío con los mismos ajustes. Consulta como en `world_snapshot`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.188 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_regenerate(uint64_t ctx, uint64_t world);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo Anvil dinámico del plugin. |

Devuelve 0 si la operación se completa correctamente.

## world_set_game_rule

Guarda la regla al final del tick solo en esta dimensión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 619 | 1.189 | global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_set_game_rule(uint64_t ctx, uint64_t world, const uint8_t* rule_ptr, size_t rule_len, const uint8_t* value_ptr, size_t value_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Mundo cargado. |
| `rule` | `str` | Solo `minecraft:natural_health_regeneration`. |
| `value` | `str` | `true`, `false` o vacío para heredar. |

Devuelve 0 si la operación se completa correctamente.

## world_set_border_effects

Aplica avisos y daño juntos. Los valores deben ser finitos y no negativos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 620 | 1.189 | global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_set_border_effects(uint64_t ctx, uint64_t world, int32_t distance, int32_t ticks, double buffer, double damage);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Mundo cargado. |
| `distance` | `i32` | Distancia de aviso en bloques. |
| `ticks` | `i32` | Aviso en ticks. |
| `buffer` | `f64` | Margen seguro exterior en bloques. |
| `damage` | `f64` | Daño por bloque adicional. |

Devuelve 0 si la operación se completa correctamente.

## recovery_watch

Inicia o detiene el registro del historial de recuperación para este plugin.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 639 | 1.192 | region, global, server, live | `recovery_history` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_recovery_watch(uint64_t ctx, uint32_t enabled);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `enabled` | `bool` | true para iniciar el seguimiento, false para detenerlo. |

Devuelve 0 si la operación se completa correctamente.

## recovery_query

Encola una consulta de recuperación. Lee la respuesta con `recovery_result`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 640 | 1.192 | region, global, server, live | `recovery_read` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_recovery_query(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `request` | `bytes` | Un compuesto NBT sin nombre con `kind` y `body` de la consulta. |

Resultado: `i64`. Un número de solicitud para este plugin.

## recovery_apply

Encola una recuperación con comprobación del estado actual. También requiere `world_write` y `action_audit`. Para compensar hace falta además `recovery_compensate`. Consulta el resultado con `recovery_result`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 641 | 1.192 | region, global, server, live | `recovery_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_recovery_apply(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `request` | `bytes` | Un compuesto NBT sin nombre con `kind` y `body` de la operación. |

Resultado: `i64`. Un número de solicitud para este plugin. Que se acepte la solicitud aún no confirma que haya cambiado algo.

## recovery_result

Lee un intervalo de bytes de una respuesta NBT inmutable. Devuelve `not_found` mientras la respuesta está pendiente y `stale_handle` si el número de solicitud ha caducado o pertenece a otro plugin.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 642 | 1.192 | region, global, server, live | `recovery_read` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_recovery_result(uint64_t ctx, int64_t ticket, int32_t offset, int32_t limit, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `ticket` | `i64` | El número de solicitud que obtuvo este plugin de `recovery_query` o `recovery_apply`. |
| `offset` | `i32` | El primer byte que se lee, contando desde cero. |
| `limit` | `i32` | El número de bytes que se deben leer, de 1 a 1.048.576. |

Resultado: `bytes`. Los bytes solicitados hasta el final de la respuesta. Una página más corta de lo solicitado, incluso de cero bytes, marca el final.

## world_look

Lee una parte de un mundo cargado, contando lo que esta llamada y las anteriores le hicieron. `time` tiene `clock`, el reloj por el que se rige, si lo hay, `time`, los ticks de ese reloj, o 0 si no lo hay, `paused` si está parado, `rate`, lo rápido que va, `game_time`, `fixed` donde el día no avanza, `bright` donde el cielo tiene tanta luz que nadie puede dormir, y `burns` donde el sol prende fuego a los monstruos. `weather` tiene `raining`, `thundering` y cuántos ticks duran aún el buen tiempo, `clear`, la lluvia, `rain`, y la tormenta, `thunder`. `rules` tiene las reglas de juego del servidor, con las de sí o no como byte. `settings` tiene `dimension_type`, `seed`, `difficulty`, `hardcore`, `pvp`, `spawning`, `sea_level`, `logical_height`, `scale`, `ambient_light`, `sky_light`, `ceiling`, `flat`, `autosave`, `view_distance`, `simulation_distance`, `structures`, que es 1 donde se generan estructuras, `weather`, que es 1 donde puede llover, y `made` y `without` tal como los recibió `world_open`, o 0. `spawning` tiene `monsters` y `animals`, 1 si aparecen solos, y `limits` y `every`, cuántos puede haber por jugador y cada cuántos ticks salen más, para `monster`, `creature`, `ambient`, `axolotls`, `underground_water_creature`, `water_creature` y `water_ambient`, en ese orden. `ticks` tiene el `rate` de ticks del servidor, si está `frozen` o `sprinting`, cuántos `steps` y cuánto `sprint` le quedan, cuánto tardaron los últimos ticks, `times`, y su media, `average`, en nanosegundos. `raids` tiene `raids`, cada una con su número `raid`, `started`, su `status`, que es `ongoing`, `victory`, `loss` o `stopped`, `ticks`, `omen`, cuántas de sus oleadas, `waves`, han salido, `spawned`, `pos`, los UUID de sus `heroes`, los handles de sus `raiders` y la vida de todos juntos, `health`. `battle` tiene, en un mundo con una pelea contra el dragón, `killed`, `previously_killed`, el UUID del `dragon`, dónde está su portal de salida, `portal`, la fase de su regreso, `stage`, de 0 a 4, cuántos `gateways` quedan por salir y los UUID de los `crystals` que lo traen de vuelta. Los dos tienen `bar`, la barra de jefe en las pantallas de los jugadores: su `title`, su `color` y su `style`, un número cada uno, `flags`, 1 para oscurecer el cielo, 2 para la música y 4 para la niebla, sumados, `visible`, `progress` y los UUID de los `players` que la ven. `border` tiene `damage` por cada bloque más allá de `buffer`, `warning_distance` y `warning_time` en ticks. `spawn` tiene `pos`, `yaw` y `pitch`, o solo `height`, la Y donde lo pondría su generador, si no se le dio ninguno al mundo. `spawn` dice además con `first` si los jugadores llegan primero a este mundo. `generator` tiene `stem`, el `type` y el `generator` del mundo como los tiene una dimensión en un paquete de datos, `seed`, `structures` y `server`, que es 1 para un mundo que el servidor crea por sí mismo. `chunks` tiene los chunks cargados, `loaded`, y los que se mantienen cargados, `forced`, empaquetados como `x & 0xFFFFFFFF | z << 32`. Devuelve `bad_argument` para otra parte.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 702 | 1.193 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_look(uint64_t ctx, uint64_t world, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |
| `part` | `str` | Qué parte. |

Resultado: `bytes`. La parte, como un compound NBT.

## world_change

Cambia algo de un mundo cargado en la barrera del tick, tras una llamada correcta. `world_look` lo muestra enseguida. Devuelve `not_found` para una regla de juego que no existe, `unsupported` para un reloj o un tiempo que el mundo no tiene, y `bad_argument` para cualquier otra cosa imposible.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 703 | 1.193 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_change(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |
| `act` | `bytes` | Un compound NBT cuyo `act` dice qué. `rule` da a la regla de juego `rule` del servidor el valor `value`, 1 o 0 para las de sí o no, o a la propia del mundo si es `pvp` o `spawn_mobs` y lo creó un plugin. `time` pone el reloj del mundo en `time` ticks. `weather` cambia `raining`, `thundering` y cuántos ticks duran aún el buen tiempo, `clear`, la lluvia, `rain`, y la tormenta, `thunder`. `spawn` cambia el punto de aparición: `pos`, `yaw` y `pitch`. Los jugadores solo aparecen ahí en el mundo superior. Con `first` a 1, los jugadores llegan primero a ese mundo desde ahora. `border` cambia `damage`, `buffer`, `warning_distance` y `warning_time`. `clock` para el reloj del mundo, `paused`, o le da otro `rate`. `autosave` dice si el mundo se guarda solo. `distances` pone hasta dónde ven en él los jugadores, `view`, y hasta qué distancia de ellos avanza, `simulation`, de 2 a 32 chunks, o -1 para lo del servidor. `spawning` dice si aparecen solos `monsters` y `animals`, y da el `limit` y el `every` de una `category`, como `minecraft:monster`, o -1 para los del juego. `ticks` pone el `rate` de ticks del servidor, lo congela con `frozen`, y le hace dar `steps` mientras está congelado o un `sprint` de tantos ticks, 0 para parar cualquiera de los dos. `raid` pone el `omen` y las `waves` de la invasión con el número `raid`. `battle` pone `previously_killed`, hace volver al dragón con `respawn`, con los `crystals` de esos UUID o los que rodean su portal, lo lleva a una fase `stage`, de 0 a 4, o lo termina con -1, repone los cristales de las torres con `reset`, crea un `gateway`, en `pos` si está, y crea el `portal` de salida, abierto si es 1. `bar` cambia la barra de jefe de la invasión con el número `raid` o, sin él, la de la pelea contra el dragón: cualquiera de las cosas que tiene la barra, y a quién se muestra con `add` y `remove`, listas de UUID de jugadores. `game_event` produce el evento de juego `event`, como `minecraft:step`, en los tres doubles de `at`, hecho por la entidad con el identificador `by` si lo lleva, para que lo oiga el sculk. `force` mantiene cargado el chunk `x`, `z` si `forced` es 1, y lo suelta si es 0. `ticket` lo hace para el plugin, con `held`, hasta que se suelte o el plugin se detenga. `load` carga el chunk `x`, `z` en ticks posteriores y lo suelta poco después: `chunk_loaded` dice cuándo está. `inhabited` cambia cuántos ticks, `ticks`, han estado cerca los jugadores. `resend` lo envía otra vez a los jugadores que lo tienen. `save` guarda los mundos. Lo que se omite en `weather` y `border` queda como está. |

Devuelve 0 si la operación se completa correctamente.

## feature_look

Lo que una feature, como un árbol, colocaría en un lugar, sin colocarlo. Sale distinto cada vez. Los chunks de alrededor que no están cargados cuentan como aire. Devuelve lo mismo que `block_get` donde no puede leer el bloque, `not_found` para una feature que no existe, y `budget_exceeded` para una con más bloques de los que caben. Solo pueden preguntarlo los plugins WebAssembly: uno nativo recibe `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 704 | 1.193 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_feature_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* feature_ptr, size_t feature_len, uint32_t is_placed, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición. |
| `feature` | `str` | El ID de la feature. |
| `is_placed` | `bool` | Si es el ID de una feature colocada, que elige ella misma sus lugares alrededor de la posición. |

Resultado: `bytes`. Un compound NBT: `placed`, 1 si se colocaría ahí, `blocks`, la X, la Y, la Z y el estado de cada bloque, uno tras otro, `data`, una lista de las entidades de bloque, cada una con `pos` y `data`, y `entities`, los datos de las entidades.

## chunk_look

Lee una parte de cómo está un chunk ahora mismo, sin cargarlo. `state` tiene `loaded`, `generated`, `forced`, `inhabited`, los ticks que los jugadores han estado cerca, `ticking`, cuánto de él hace ticks: 0 nada, 1 sus bloques, 2 también sus entidades, y `tickets`, los ID de los plugins que lo mantienen cargado. Los chunks de un mundo plano en los que no se puso nada no se guardan, así que solo cuentan como `generated` desde que arrancó el servidor. `contents` tiene `block_entities`, la X, la Y y la Z de cada entidad de bloque, una tras otra. `viewers` tiene `players`, los identificadores de los jugadores cuyos clientes lo tienen. `structures` tiene `structures`, una lista de las estructuras que llegan a él, cada una con su `id`, el chunk `x`, `z` en el que empieza y `pieces`, la esquina más baja y la más alta de cada pieza, seis números cada una. Devuelve `bad_argument` para otra parte. Un plugin nativo recibe `unsupported` para el `state` de un chunk que no está cargado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 705 | 1.193 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_chunk_look(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `chunk_x` | `i32` | La X del chunk. |
| `chunk_z` | `i32` | La Z del chunk. |
| `part` | `str` | Qué parte. |

Resultado: `bytes`. La parte, como un compound NBT.

## chunk_layer

Los bloques, los biomas o la luz de todo un chunk cargado en una sola llamada. Devuelve `not_found` donde el chunk no está cargado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 706 | 1.193 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_chunk_layer(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint32_t layer, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `chunk_x` | `i32` | La X del chunk. |
| `chunk_z` | `i32` | La Z del chunk. |
| `layer` | [`enum:ChunkLayer`](types.md#chunklayer) | Cuál de ellos. |

Resultado: `bytes`. Las secciones del chunk desde la más baja. Cada una empieza con un byte: 1 donde sigue un solo valor para toda la sección, 0 donde hay uno para cada bloque, en el índice `(y * 16 + z) * 16 + x`. Un bloque es un `u32` little-endian, su estado, un bioma también, su número en el registro, y un nivel de luz un byte.

## world_open

Abre un mundo mientras la llamada espera, y lo crea si no hay ninguno con ese nombre. Está disponible durante el resto de la llamada. Un mundo que ya se abrió antes conserva los ajustes con los que se creó, sin importar los que se den ahora: los de su `data/minecraft/world_gen_settings.dat`, así que cuenta lo que un plugin haya cambiado ahí mientras estaba cerrado. Uno nuevo recibe su punto de aparición donde vanilla pondría el de un mundo nuevo, a menos que el plugin genere parte del terreno. Devuelve `conflict` si hay un mundo abierto con ese nombre, `io_error` si no se puede crear o leer, con el motivo en el registro, y `wrong_phase` en medio de otro trabajo con los mundos, como en un evento de un bloque que cambia por sí solo. Los plugins nativos, las grabaciones y las reproducciones reciben `unsupported`: para ellos, `world_create` abre un mundo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 708 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_open(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El ID del mundo, en cualquier espacio de nombres. |
| `settings` | `bytes` | Un compuesto NBT: la cadena `dimension_type`, la cadena `generator` (un ID de ajustes de ruido, `minecraft:flat` o `minecraft:debug`, el mundo con todos los estados de bloque), el entero largo `seed`, el compuesto `flat` con los ajustes de un mundo plano, tal como los tiene `generator_settings` en `server.properties`, la cadena opcional `biome`, el único bioma de un mundo con ajustes de ruido, y el byte opcional `structures`, que es 0 para un mundo sin estructuras. La cadena `like` puede nombrar un mundo cargado en lugar de `dimension_type`, `generator`, `seed` y `flat`. El compuesto `stem` puede ir en lugar de `dimension_type`, `generator` y `flat`, pero no junto a `like`: el `type` y el `generator` del mundo, como los tiene una dimensión en un paquete de datos. El byte `temporary` es 1 para un mundo que se borra al cerrarse, o en el siguiente arranque tras un fallo del servidor: con él, un mundo ya guardado con ese nombre da `io_error`, y ni `world_load` ni `world_unload` avisan de él. El entero `made` es lo que el propio plugin genera del mundo, `1 << stage` para las etapas `biomes`, `terrain` y `surface_and_carvers` de `WorldgenStage`: `terrain_wanted` avisa de los chunks que lo esperan. El entero `without` es lo que vanilla no genera: 1 para el ruido, 2 para la superficie, 4 para las cuevas, 8 para las features y aquello de lo que se construyen las estructuras, y 16 para los mobs con los que viene un chunk. Ninguno se guarda con el mundo, que es el de vanilla cuando se abre sin ellos. `rules` es un compuesto con un byte, 1 o 0, para `pvp`, `spawn_mobs` o ambas, que un mundo nuevo tiene entonces como propias. Uno que ya existe o copiado de uno anterior conserva las que tiene. La cadena `older` es el nombre de un mundo que un plugin creó en un servidor Bukkit anterior a 26.1 y cuya carpeta está junto al mundo del servidor. Si `name` aún no tiene carpeta, el servidor copia esa, con la estructura actual y la semilla, el punto de aparición, la hora, el tiempo, la dificultad, el borde y los tickets de chunks que tenía, y abre la copia. La carpeta antigua no cambia nunca. Si no se puede copiar se devuelve `io_error`, y también si tarda más de diez segundos con jugadores conectados. Requiere `whole_world`, y sin él se devuelve `denied`. |

Resultado: [`handle:world`](README.md#handles). El mundo.

## world_close

Cierra un mundo que abrió un plugin mientras la llamada espera. Con `whole_world` también cierra el Nether o el End del servidor, que vuelven a abrirse como estaban con `world_open` o en el próximo arranque. Después, su identificador deja de existir. Lo que la llamada hizo antes va primero: los jugadores que envió a otro mundo ya están fuera y, con `save`, también se guarda lo que cambió en él. Los plugins reciben el `player_change_world` de esos jugadores cuando termina la llamada. Devuelve `conflict` si hay un jugador en él, `denied` para el Overworld, y para el Nether o el End sin esa capacidad, `io_error` si no se puede guardar y, en los demás casos, lo mismo que `world_open`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 709 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_close(uint64_t ctx, uint64_t world, uint32_t save);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `save` | `bool` | Indica si se guarda lo que cambió en él. Sin eso, al volver a abrirlo está como se guardó por última vez, y el servidor guarda los mundos por sí solo cada pocos minutos. |

Devuelve 0 si la operación se completa correctamente.

## terrain_next

El siguiente chunk que espera a este plugin, de un mundo que abrió con `made`. Un hilo de chunks espera con él hasta que `terrain_make` da la respuesta. Devuelve `not_found` cuando no espera ninguno. El evento `terrain_wanted` avisa cuando hay alguno. `chunk_load` no puede esperar un chunk así y devuelve 0: entonces el plugin genera lo que espera y vuelve a cargarlo. Los plugins nativos reciben `unsupported`: para ellos genera el terreno un proveedor `worldgen`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 710 | 1.193 | region, global, server, live | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_terrain_next(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Un compuesto NBT: el entero largo `id`, la cadena `name` con el ID del mundo, los enteros `x` y `z`, el entero `stage`, un `WorldgenStage`, los enteros `min_y` y `height`, el array de bytes `biomes` y, cuando vanilla ya ha generado algo de él, el array de bytes `blocks`, ambos como los recibe `terrain_make`.

## terrain_make

Da a un chunk de `terrain_next` sus bloques y biomas, y deja que siga su generación. Devuelve `not_found` cuando el chunk ya no espera, y `bad_argument` para bloques o biomas que no son los de un chunk de este mundo, y entonces sigue esperando.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 711 | 1.193 | region, global, server, live | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_terrain_make(uint64_t ctx, uint64_t id, const uint8_t* blocks_ptr, size_t blocks_len, const uint8_t* biomes_ptr, size_t biomes_len, uint32_t again);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `id` | `u64` | El `id` del chunk. |
| `blocks` | `bytes` | Los bloques del chunk, una sección tras otra desde la más baja, o nada para dejarlos. Cada una empieza con un byte: 1 cuando sigue un solo estado para toda la sección, 0 cuando sigue uno por bloque, en el índice `(y * 16 + z) * 16 + x`. Un estado es un `u32` little-endian. |
| `biomes` | `bytes` | Sus biomas en la misma forma, con 64 por sección, uno por cada 4 bloques en cada dirección, en el índice `(y * 4 + z) * 4 + x`, o nada para dejarlos. |
| `again` | `bool` | Si hay que pedirle al plugin esta etapa de los demás chunks del mundo. Si no, se quedan como están a partir de ahora. |

Devuelve 0 si la operación se completa correctamente.

## loot_look

Lo que da una tabla de botín, sacado de un azar del plugin, sin ponerlo en ningún sitio. Devuelve `not_found` para una tabla que no existe. Solo pueden preguntarlo los plugins WebAssembly: uno nativo recibe `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 712 | 1.193 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_loot_look(uint64_t ctx, uint64_t world, const uint8_t* roll_ptr, size_t roll_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo en el que se saca. |
| `roll` | `bytes` | Un compound NBT con el ID de la `table`, y con `pos`, tres doubles, el lugar donde se saca. Sin `pos` solo vuelve el `type` de la tabla. `random` es el estado del azar del que se saca, un long, `luck` un float, `this` el identificador de la entidad de la que es el botín y `killer` el del jugador que la mató. `filled` lo reparte por las ranuras de un contenedor: un byte por cada una, 1 donde la ranura tiene algo. |

Resultado: `bytes`. Un compound NBT: `type`, el de la tabla, `items`, los objetos, `slots`, a qué ranura va cada uno donde se dio `filled`, y `over`, 1 donde eran más de los que caben, y `random`, el estado en que queda el azar.

## template_read

Lee una plantilla de estructura como la tiene su archivo: una de los paquetes de datos o de la carpeta `generated` del mundo. Devuelve `not_found` para una que no existe. Solo pueden preguntarlo los plugins WebAssembly: uno nativo recibe `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 713 | 1.193 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_template_read(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El ID de la plantilla, como `minecraft:igloo/top`. |

Resultado: `bytes`. La plantilla, como un compound NBT.

## template_look

Lo que una plantilla de estructura colocaría en un lugar, sin colocarlo. Los chunks que no están cargados cuentan como aire. Devuelve `bad_argument` para una plantilla que no tiene sentido. Solo pueden preguntarlo los plugins WebAssembly: uno nativo recibe `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 714 | 1.193 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_template_look(uint64_t ctx, uint64_t world, const uint8_t* template_ptr, size_t template_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `template` | `bytes` | Un compound NBT con la plantilla y cómo colocarla. `size` tiene cuántos bloques ocupa en X, Y y Z, como mucho 96 en cada uno, y `states` sus estados a lo largo de X, luego Z, luego Y, -1 donde deja el bloque como está. `data` enumera sus entidades de bloque, cada una con `at`, su puesto en `states`, y `data`, y `entities` sus entidades, cada una con `pos`, tres doubles, `block`, tres enteros, y `data`. `pos` dice dónde va su primera esquina, `rotation` es `none`, `clockwise_90`, `180` o `counterclockwise_90`, `mirror` es `none`, `left_right` o `front_back`, `integrity` es la parte de sus bloques que se conserva, de 0 a 1, elegida con el long `seed`, y `with_entities` es 0 para dejar fuera sus entidades. |

Resultado: `bytes`. Un compound NBT: `placed`, 1 si se colocaría, `from` y `size`, la caja que ocupa, `states`, lo que sería cada bloque de la caja, en el mismo orden, -1 donde nada cambia, `beside`, la X, la Y, la Z y el estado de cada bloque de alrededor que cambia con ella, `data`, una lista de entidades de bloque, cada una con `pos` y `data`, `entities`, los datos de las entidades con su `Pos`, y `random`, el estado en que queda el azar con el que se eligió.

## map_look

Lee una parte de un mapa. `view` tiene el centro, `x` y `z`, `scale`, de 0 a 4, `dimension`, el ID del mundo del que es, `tracking` y `unlimited`, si muestra a los jugadores y también a los que están lejos, `locked`, y `drawn`, el ID del plugin que lo dibuja, donde lo hace uno. `picture` tiene `colors`, un byte por cada uno de sus 128 por 128 píxeles, fila por fila, e `icons`, lo que hay en él, cada uno con su `type`, un ID en `minecraft:map_decoration_type`, `x` e `y` de -128 a 127, `rotation`, de 0 a 15, y `name`, donde tiene uno. Devuelve `not_found` para un mapa que no existe. Solo pueden preguntarlo los plugins WebAssembly: uno nativo recibe `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 715 | 1.193 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_map_look(uint64_t ctx, int32_t map, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `map` | `i32` | El número del mapa, como lo tiene un objeto en `minecraft:map_id`. |
| `part` | `str` | Qué parte. |

Resultado: `bytes`. La parte, como un compound NBT.

## map_change

Hace un mapa o cambia uno, al momento. Devuelve `not_found` para un mapa que no existe. Solo pueden hacerlo los plugins WebAssembly: uno nativo recibe `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 716 | 1.193 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_map_change(uint64_t ctx, const uint8_t* act_ptr, size_t act_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `act` | `bytes` | Un compound NBT cuyo `act` dice qué. `make` hace un mapa de `world`, un identificador, alrededor de `x`, `z`, con su `scale`, `tracking` y `unlimited`, como los tiene `map_look`. `explore` crea uno que muestra los contornos del terreno, como un mapa de explorador, de `world` alrededor de `x`, `z` con `scale`. `set` da al `map` los de `x`, `z`, `scale`, `world`, `tracking`, `unlimited` y `locked` que estén. `draw` dice si el plugin dibuja el `map` él mismo, `drawn`. El servidor no envía a nadie un mapa así: `map_wanted` se lo pide al plugin, que lo muestra con `show_map` de `entity_act`. |

Resultado: `bytes`. Un compound NBT con el número del `map`.

## structure_look

Lo que una estructura hecha en un lugar colocaría en un chunk, sin colocarlo. Es la estructura que la semilla del mundo da a ese lugar, en cualquier bioma. Si se pregunta por sus chunks uno tras otro dentro de un tick, es siempre la misma, y sus partes conservan la altura que les dio el primer chunk. Los chunks que no están cargados cuentan como aire. Devuelve `not_found` para una estructura que no existe, `bad_argument` para un lugar fuera del mundo, y `budget_exceeded` para un chunk con más bloques de los que caben. Solo pueden preguntarlo los plugins WebAssembly: uno nativo recibe `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 735 | 1.193 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_structure_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* structure_ptr, size_t structure_len, int32_t chunk_x, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición. La estructura empieza en el chunk de la posición. |
| `structure` | `str` | El ID de la estructura. |
| `chunk_x` | `i32` | La X del chunk. La respuesta tiene `box` para cualquier chunk, también para uno en el que no está la estructura. |
| `chunk_z` | `i32` | La Z del chunk. |

Resultado: `bytes`. Un compound NBT: `placed`, 1 si la estructura puede estar ahí, `box`, la esquina más baja y la más alta de toda ella, y lo que colocaría en el chunk: `blocks`, `data` y `entities` como los tiene `feature_look`.

## data_upgrade

Una pieza de un mundo que guardó una versión anterior de Minecraft, tal como la guarda esta. `kind` es `block_state`, `block_entity`, `entity`, `chunk`, `player` o `structure`, o bien `item_name` o `biome`, que tienen su ID en `id`. Un chunk puede llevar su dimensión como `dimension` en `__context`, donde la pone Minecraft. Una pieza igual de nueva vuelve como está. Devuelve `bad_argument` para una clase que no existe y para una pieza que Minecraft no puede actualizar. `item_upgrade` lo hace para una pila de objetos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 736 | 1.193 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_upgrade(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* data_ptr, size_t data_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `kind` | `str` | Qué es. |
| `data` | `bytes` | La pieza, un compound NBT con la forma que tenía en esa versión. |
| `version` | `i32` | La versión de datos de esa versión, como 3700 para 1.20.4. |

Resultado: `bytes`. La pieza, como compound NBT.

## chunks_load

Carga varios chunks antes de volver, igual que `chunk_load` carga uno, y genera los nuevos en paralelo. Devuelve `budget_exceeded` para más de 4096.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 737 | 1.193 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_chunks_load(uint64_t ctx, uint64_t world, const uint8_t* chunks_ptr, size_t chunks_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `chunks` | `bytes` | La X y la Z de cada chunk como `i32` little-endian. |

Resultado: `u32`. Cuántos de ellos están cargados ahora. Menos de los pedidos cuando el servidor no puede esperar, o ya ha esperado todo lo que puede en este tick.

## world_move_out

Mueve la carpeta de un mundo que no está abierto a la carpeta de datos del plugin, mientras la llamada espera. Es para un plugin que conserva el mundo antiguo cuando crea uno nuevo con ese nombre. Es un solo paso, así que un servidor que se detenga entretanto deja el mundo en un sitio o en el otro. Si la carpeta de datos está en otro disco, primero se copia y después se elimina, y una parada entre ambas cosas deja las dos. Para una carpeta que no creó el servidor, el plugin también necesita `whole_world`. Devuelve `conflict` si ya hay algo en la ruta, `not_found` si no existe ese mundo o falta la carpeta que contiene la ruta y, en los demás casos, lo mismo que `world_remove` y `data_folder_make`. `last_error` da el motivo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 762 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_move_out(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* path_ptr, size_t path_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El ID del mundo, en cualquier espacio de nombres. |
| `path` | `str` | Dónde va la carpeta dentro de la carpeta de datos, según las reglas de `data_folder_make`. |

Devuelve 0 si la operación se completa correctamente.

## world_remove

Elimina la carpeta de un mundo que no está abierto, mientras la llamada espera. El nombre puede usarse después para un mundo nuevo. Primero se aparta en un solo paso, así que un servidor que se detenga entretanto deja el mundo entero o eliminado. Para una carpeta que no creó el servidor, como una copiada a mano, el plugin también necesita `whole_world`. Devuelve `not_found` si no existe esa carpeta, `denied` sin esa capacidad o para el Overworld, `conflict` si el mundo está abierto o en camino, lo guarda un proveedor de almacenamiento o hay otro mundo o un enlace en su carpeta, `io_error` si falla el disco y, en los demás casos, lo mismo que `world_open`. `last_error` da el motivo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 767 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El ID del mundo, en cualquier espacio de nombres. |

Devuelve 0 si la operación se completa correctamente.

## world_clone

Copia la carpeta de un mundo con un nombre nuevo, mientras la llamada espera. Se copian sus chunks, criaturas, puntos de interés y datos, y los ajustes con que se creó, y `world_open` abre la copia. Un mundo abierto se guarda antes. La copia se hace junto a su sitio y se mueve entera, así que un servidor que se detenga entretanto no deja ninguna. Para una carpeta que no creó el servidor, el plugin también necesita `whole_world`. Devuelve `not_found` si no existe ese mundo, `conflict` si el nombre nuevo está ocupado o un proveedor de almacenamiento guarda el mundo, `io_error` si no se puede guardar o falla el disco y, en los demás casos, lo mismo que `world_remove`. `last_error` da el motivo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 768 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_clone(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `from` | `str` | El ID del mundo que se copia, abierto o no. |
| `to` | `str` | El ID de la copia, en cualquier espacio de nombres. |

Devuelve 0 si la operación se completa correctamente.
