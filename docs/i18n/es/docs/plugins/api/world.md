---
title: Mundos
description: Funciones de calcite_v1 del grupo de mundos.
---

# Mundos

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Mundos, mapas de altura, sonidos, partículas y mundos creados en tiempo de ejecución.

## world_by_name

Obtiene un mundo cargado por el ID de su dimensión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | La dimensión, por ejemplo `minecraft:the_nether`. |

Resultado: [`handle:world`](README.md#handles). El mundo.

## world_name

El ID de dimensión de un mundo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 52 | 1.0 | region, global, worldgen | ninguna | `core` | independiente de la versión del protocolo |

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
| 53 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El ID de la nueva dimensión en el espacio de nombres del plugin. |
| `settings` | `bytes` | Un compuesto NBT: las cadenas `dimension_type` y `generator` (ID de ajustes de ruido de vanilla), el entero largo `seed`, la cadena opcional `storage` (`anvil` por defecto, o el nombre del `storage_claim` de un plugin) y la cadena opcional `source` (nombre de la plantilla Anvil, solo con `anvil` y si el destino no existe). |

Resultado: [`handle:world`](README.md#handles). El mundo pendiente.

## world_unload

Encola la descarga de un mundo creado por el plugin en la barrera de tick y devuelve `pending`. Repite la llamada para consultar el resultado. `conflict` significa que el mundo está ocupado o en uso; el plugin puede teletransportar a los jugadores fuera y volver a intentarlo. No se mueve a ningún jugador y la descarga solo se completa tras guardar los datos de forma duradera.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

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
| 55 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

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
| 56 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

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

Muestra partículas en el alcance habitual de 32 bloques de vanilla. La posición debe estar en la región que hace la llamada. Los tipos de partículas que requieren opciones devuelven `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 57 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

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
| 170 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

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
| 190 | 1.1 | global | ninguna | `core` | independiente de la versión del protocolo |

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
| 191 | 1.1 | global | `world_write` | `core` | independiente de la versión del protocolo |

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
| 192 | 1.1 | global | `world_write` | `core` | independiente de la versión del protocolo |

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
| 193 | 1.1 | global | `world_write` | `core` | independiente de la versión del protocolo |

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
| 194 | 1.1 | global | `world_write` | `core` | independiente de la versión del protocolo |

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
| 195 | 1.1 | global | `world_write` | `core` | independiente de la versión del protocolo |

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
| 196 | 1.1 | global | `world_write` | `core` | independiente de la versión del protocolo |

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
| 197 | 1.1 | global | `world_write` | `core` | independiente de la versión del protocolo |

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

Descarga y guarda de forma duradera un mundo Anvil dinámico vacío, y reemplaza su única instantánea fuera del tick. Repite la llamada tras `pending`. Vuelve a abrir el mundo por nombre al terminar. Devuelve `unsupported` mientras `rescue-journal` está activado, que es el valor predeterminado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 199 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_snapshot(uint64_t ctx, uint64_t world);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo Anvil dinámico del plugin. |

Devuelve 0 si la operación se completa correctamente.

## world_rollback

Descarga un mundo Anvil dinámico vacío y restaura su instantánea fuera del tick. Repite la llamada tras `pending`. Vuelve a abrir el mundo por nombre al terminar. Devuelve `unsupported` mientras `rescue-journal` está activado, que es el valor predeterminado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 200 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_rollback(uint64_t ctx, uint64_t world);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo Anvil dinámico del plugin. |

Devuelve 0 si la operación se completa correctamente.

## world_delete

Descarga y elimina un mundo Anvil dinámico vacío y su instantánea fuera del tick. Repite la llamada tras `pending`. La plantilla no cambia. Devuelve `unsupported` mientras `rescue-journal` está activado, que es el valor predeterminado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 201 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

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
| 225 | 1.5 | region, global | ninguna | `core` | independiente de la versión del protocolo |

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
| 226 | 1.5 | region, global | `world_write` | `core` | independiente de la versión del protocolo |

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
| 230 | 1.5 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_restore(uint64_t ctx, uint64_t world, const uint8_t* plan_ptr, size_t plan_len, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo de la región que llama. |
| `plan` | `bytes` | El plan como compuesto NBT. Consulta la guía de mundos y bloques. |

Resultado: `i64`. Un número de solicitud local al plugin. Solo `world_restore_result` indica si cambió algo.
