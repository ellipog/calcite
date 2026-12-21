---
title: Generación de mundos
description: Funciones de calcite_v1 del grupo de generación de mundos.
---

# Generación de mundos

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Secciones, mapas de altura, entidades y entidades de bloque de una etapa del chunk en un contexto de generación.

## worldgen_stage

El chunk y la etapa que procesa esta invocación de generación.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 102 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_stage(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: [`layout:StageInfo`](types.md#stageinfo). La etapa.

## worldgen_seed

La semilla de esta etapa del chunk, derivada de la semilla del mundo, el ID del plugin, el chunk y la etapa.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 103 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_seed(uint64_t ctx, uint64_t* out);
```

Resultado: `u64`. La semilla.

## worldgen_section_read

Una sección del chunk en generación.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 104 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_section_read(uint64_t ctx, int32_t section_y, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `section_y` | `i32` | El índice Y de la sección. |

Resultado: [`layout:ChunkSection`](types.md#chunksection). La sección tal como la dejaron las etapas anteriores.

## worldgen_section_write

Sustituye una sección del chunk en generación.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 105 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_section_write(uint64_t ctx, int32_t section_y, const uint8_t* section_ptr, size_t section_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `section_y` | `i32` | El índice Y de la sección. |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | El contenido nuevo. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_heightmap_write

Sustituye uno de los mapas de altura del chunk, para generadores que ya conocen las alturas.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 106 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_heightmap_write(uint64_t ctx, uint32_t heightmap, const uint8_t* heights_ptr, size_t heights_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | El mapa de altura. |
| `heights` | `bytes` | 256 alturas `i32` en orden de bytes little-endian, en el índice `z * 16 + x`. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_add_entity

Añade una entidad al chunk en generación.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | El tipo de entidad. |
| `at` | [`layout:Vec3`](types.md#vec3) | La posición dentro del chunk. |
| `nbt` | `bytes` | NBT adicional de la entidad o un valor vacío. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_add_block_entity

Añade una entidad de bloque al chunk en generación.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición dentro del chunk. |
| `nbt` | `bytes` | El NBT de la entidad de bloque. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_density

Muestrea una función de densidad de vanilla o de un paquete de datos en un bloque con el muestreador inicializado con la semilla de la dimensión que se está generando. No avanza la secuencia aleatoria de la etapa.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 109 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_density(uint64_t ctx, uint64_t function, int32_t x, int32_t y, int32_t z, double* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `function` | [`handle:registry_entry`](README.md#handles) | La función de densidad. |
| `x` | `i32` | La coordenada X del bloque. |
| `y` | `i32` | La coordenada Y del bloque. |
| `z` | `i32` | La coordenada Z del bloque. |

Resultado: `f64`. La densidad.

## worldgen_sections_read

Lee todas las secciones de la etapa del chunk en una llamada, incluidas las escrituras pendientes de esa etapa.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 162 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_sections_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Registros `ChunkSection` consecutivos en orden de bytes little-endian, desde la sección más baja del mundo hasta la más alta.

## worldgen_sections_write

Prepara el reemplazo de todas las secciones en una llamada. Un registro no válido deja intactas todas las escrituras pendientes.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 163 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_sections_write(uint64_t ctx, const uint8_t* sections_ptr, size_t sections_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `sections` | `bytes` | Exactamente `height / 16` registros `ChunkSection` consecutivos en orden de bytes little-endian, con la sección más baja primero. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_claim

Envuelve o reemplaza etapas seleccionadas de la generación de chunks en una dimensión. El punto de aparición y la búsqueda de estructuras solo admiten reemplazo. Una máscara de envoltura que incluya cualquiera de esas operaciones devuelve `bad_argument`. Para abarcar un generador completo en todas las dimensiones, usa la misma máscara y deja el destino vacío o indica `*`. Una declaración de generación antigua solo abarca el terreno.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 168 | 1.0 | global, solo durante la carga | `providers` | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint32_t stages, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `target` | `str` | Identificador de dimensión. Déjalo vacío o usa `*` para todas las dimensiones. |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | Envolver o reemplazar. |
| `priority` | `i32` | Una prioridad más alta se ejecuta antes al envolver y prevalece al reemplazar. |
| `stages` | `u32` | Un bit por cada `WorldgenStage`, el bit 7 para el punto de aparición y el bit 8 para la búsqueda de estructuras. El bit 4 no representa una etapa independiente. El cero y los bits desconocidos no son válidos. Si el mismo plugin vuelve a declarar una etapa u operación ya declarada para el mismo destino, se produce un conflicto. |

Resultado: [`handle:provider`](README.md#handles). El identificador de la declaración.

## worldgen_raw_seed

La semilla original del mundo que se está generando. Las dimensiones de Vanilla comparten la semilla del mundo; los mundos dinámicos usan su propia semilla configurada. A diferencia de `worldgen_seed`, no depende del plugin, del chunk ni de la etapa.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 227 | 1.5 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_raw_seed(uint64_t ctx, int64_t* out);
```

Resultado: `i64`. La semilla del mundo, un entero con signo de 64 bits.

## worldgen_generator

Declara las etapas seleccionadas para un generador completo. Vanilla nunca se genera en ellas, así que `provider_call_vanilla` devuelve `unsupported`. Las envolturas de otros plugins se ejecutan alrededor del resultado del generador. Si el generador falla o se desactiva, los chunks nuevos de la dimensión esperan y ni Vanilla ni otro plugin ocupan su lugar. El ID del plugin, `version` y `config` identifican al generador en cada dimensión donde crea chunks.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 248 | 1.8 | global, solo durante la carga | `providers` | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_generator(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, int32_t priority, uint32_t stages, const uint8_t* version_ptr, size_t version_len, const uint8_t* config_ptr, size_t config_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `target` | `str` | Identificador de dimensión. Déjalo vacío o usa `*` para todas las dimensiones. |
| `priority` | `i32` | La prioridad más alta prevalece entre los reemplazos. |
| `stages` | `u32` | La misma máscara que `worldgen_claim`, con al menos una etapa de chunk. |
| `version` | `str` | La versión del resultado del generador, de 1 a 64 bytes. Cámbiala solo cuando la misma semilla y configuración produzcan chunks distintos. |
| `config` | `bytes` | Los ajustes del generador para este destino en cualquier formato, hasta 65536 bytes. Puede estar vacío. |

Resultado: [`handle:provider`](README.md#handles). El identificador de la declaración.

## worldgen_config

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 249 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_config(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. TODO

## worldgen_block_get

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 250 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_block_get(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |

Resultado: `u32`. TODO

## worldgen_block_set

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 251 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_block_set(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `state` | `u32` | TODO |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | TODO |

Devuelve 0 si la operación se completa correctamente.

## worldgen_section_read_at

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 252 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_section_read_at(uint64_t ctx, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `chunk_x` | `i32` | TODO |
| `section_y` | `i32` | TODO |
| `chunk_z` | `i32` | TODO |

Resultado: [`layout:ChunkSection`](types.md#chunksection). TODO

## worldgen_schedule_tick

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 253 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_schedule_tick(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint64_t target, int32_t priority);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `target` | [`handle:registry_entry`](README.md#handles) | TODO |
| `priority` | `i32` | TODO |

Devuelve 0 si la operación se completa correctamente.

## worldgen_place_feature

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 254 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_place_feature(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `id` | `str` | TODO |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `seed` | `i64` | TODO |

Devuelve 0 si la operación se completa correctamente.

## worldgen_place_template

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 255 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_place_template(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, uint32_t mirror, uint32_t rotation, float integrity, int64_t seed, uint32_t entities);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `id` | `str` | TODO |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | TODO |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | TODO |
| `integrity` | `f32` | TODO |
| `seed` | `i64` | TODO |
| `entities` | `bool` | TODO |

Devuelve 0 si la operación se completa correctamente.

## worldgen_place_vanilla

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 256 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_place_vanilla(uint64_t ctx, uint32_t parts);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `parts` | [`enum:VanillaPart`](types.md#vanillapart) | TODO |

Devuelve 0 si la operación se completa correctamente.

## worldgen_start_structure

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 257 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_start_structure(uint64_t ctx, uint64_t structure, uint32_t any_biome);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `structure` | [`handle:registry_entry`](README.md#handles) | TODO |
| `any_biome` | `bool` | TODO |

Devuelve 0 si la operación se completa correctamente.

## worldgen_biome_at

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 258 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_biome_at(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |

Resultado: `u32`. TODO

## worldgen_climate

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 259 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_climate(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |

Resultado: [`layout:ClimatePoint`](types.md#climatepoint). TODO

## worldgen_height_at

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 260 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_height_at(uint64_t ctx, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `x` | `i32` | TODO |
| `z` | `i32` | TODO |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | TODO |

Resultado: `i32`. TODO

## worldgen_column_read

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 261 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_column_read(uint64_t ctx, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `x` | `i32` | TODO |
| `z` | `i32` | TODO |

Resultado: `bytes`. TODO

## worldgen_sea_level

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 262 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_sea_level(uint64_t ctx, int32_t* out);
```

Resultado: `i32`. TODO

## worldgen_data_write

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 263 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_data_write(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `key` | `str` | TODO |
| `value` | `bytes` | TODO |

Devuelve 0 si la operación se completa correctamente.

## worldgen_data_read

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 264 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_data_read(uint64_t ctx, int32_t chunk_x, int32_t chunk_z, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `chunk_x` | `i32` | TODO |
| `chunk_z` | `i32` | TODO |
| `key` | `str` | TODO |

Resultado: `bytes`. TODO

## worldgen_cache_get

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 265 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_cache_get(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `key` | `bytes` | TODO |

Resultado: `bytes`. TODO

## worldgen_cache_put

TODO

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 266 | 1.8 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_cache_put(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `key` | `bytes` | TODO |
| `value` | `bytes` | TODO |

Devuelve 0 si la operación se completa correctamente.
