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

Añade una entidad al chunk en generación. No está disponible en `structure_starts` ni en `biomes`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | El tipo de entidad. |
| `at` | [`layout:Vec3`](types.md#vec3) | La posición dentro del chunk. En `features` también se admiten los ocho chunks de alrededor. |
| `nbt` | `bytes` | NBT adicional de la entidad o un valor vacío. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_add_block_entity

Añade una entidad de bloque al chunk en generación. No está disponible en `structure_starts`, `biomes` ni `initial_mobs`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición dentro del chunk. En `features` también se admiten los ocho chunks de alrededor. |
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

Envuelve o reemplaza etapas seleccionadas de la generación de chunks en una dimensión. El punto de aparición, la búsqueda de estructuras y de biomas y las alturas base solo admiten reemplazo. Una máscara de envoltura que incluya cualquiera de esas operaciones devuelve `bad_argument`. Para abarcar un generador completo en todas las dimensiones, usa la misma máscara y deja el destino vacío o indica `*`. Una declaración de generación antigua solo abarca el terreno.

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
| `stages` | `u32` | Un bit por cada `WorldgenStage`, el bit 7 para el punto de aparición, el bit 8 para la búsqueda de estructuras, el bit 9 para la búsqueda de biomas y el bit 10 para las alturas base. El bit 4 no representa una etapa independiente. El cero y los bits desconocidos no son válidos. Si el mismo plugin vuelve a declarar una etapa u operación ya declarada para el mismo destino, se produce un conflicto. |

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
| 268 | 1.13 | global, solo durante la carga | `providers` | `worldgen` | independiente de la versión del protocolo |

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

Los ajustes con los que funciona el generador de la declaración actual. En un mundo que ya tiene generador, son los guardados con el mundo. Devuelve `unsupported` para una declaración que no se hizo con `worldgen_generator`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 269 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_config(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Los ajustes.

## worldgen_block_get

Un bloque del chunk que se genera, con los cambios de secciones y bloques de la propia llamada. En `features` también se pueden leer los ocho chunks de alrededor, tal como están al empezar la llamada. Su terreno y sus cuevas ya están siempre, pero quizá no sus propios elementos del terreno. Después de `provider_call_vanilla` se lee el resultado de vanilla.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 270 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_block_get(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | El bloque. |

Resultado: `u32`. El ID del estado de bloque.

## worldgen_block_set

Pone un bloque en el chunk que se decora o en uno de los ocho de alrededor, solo en `features`. Los bloques se ponen después de las secciones de la llamada, en el orden en que la llamada los puso. Escribir una sección entera descarta los bloques puestos antes en ella.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 271 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_block_set(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | El bloque. |
| `state` | `u32` | El ID del estado de bloque. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Cómo se hace el cambio, normalmente `clients`. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_section_read_at

Una sección entera, leída igual que `worldgen_block_get` lee los bloques. En `features` también se pueden leer los ocho chunks de alrededor.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 272 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_section_read_at(uint64_t ctx, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `chunk_x` | `i32` | La X del chunk. |
| `section_y` | `i32` | El índice Y de la sección. |
| `chunk_z` | `i32` | La Z del chunk. |

Resultado: [`layout:ChunkSection`](types.md#chunksection). La sección.

## worldgen_schedule_tick

Programa un tick de bloque o de fluido, que se ejecuta cuando el chunk está cargado en el mundo. Funciona en `terrain`, `surface_and_carvers`, `carvers` y `features`. Solo `features` llega a los ocho chunks de alrededor.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 273 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_schedule_tick(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint64_t target, int32_t priority);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | El bloque. |
| `target` | [`handle:registry_entry`](README.md#handles) | El bloque o fluido que recibe el tick. El tick se descarta si allí hay otra cosa cuando se ejecuta. |
| `priority` | `i32` | La prioridad de vanilla para el tick, de -3 (primero) a 3 (último). Cero para los fluidos. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_place_feature

Coloca un elemento del terreno colocado o, si no hay ninguno con ese ID, un elemento del terreno, solo en `features`. Ocurre después de la llamada, en orden con los bloques puestos, así que las lecturas posteriores de la llamada no lo ven. Devuelve `not_found` si los paquetes de datos no tienen ninguno de los dos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 274 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_place_feature(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `id` | `str` | El ID del elemento. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | El origen, en el chunk o en uno de los ocho de alrededor. |
| `seed` | `i64` | La semilla de los números aleatorios. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_place_template

Coloca una plantilla de estructura, solo en `features`, después de la llamada y en orden con los bloques puestos. Se omiten los bloques fuera del chunk y de los ocho de alrededor, así que coloca una plantilla mayor desde cada chunk al que llegue. Una plantilla que no existe deja un aviso en el registro.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 275 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_place_template(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, uint32_t mirror, uint32_t rotation, float integrity, int64_t seed, uint32_t entities);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `id` | `str` | El ID de la plantilla. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La esquina de la plantilla, a un máximo de 512 bloques del chunk. |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | El reflejo, que se aplica primero. |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | La rotación después del reflejo. |
| `integrity` | `f32` | La parte de los bloques que se conserva, de 0 a 1. |
| `seed` | `i64` | La semilla de los números aleatorios. |
| `entities` | `bool` | Si se añaden las entidades de la plantilla. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_place_vanilla

Ejecuta partes del trabajo de vanilla sobre el resultado de la llamada. `structures` y `features` funcionan en `features`, en orden con los bloques puestos. `carvers` funciona en `surface_and_carvers` y no hace nada donde un plugin ha declarado la etapa `carvers`. Otras combinaciones devuelven `wrong_phase`. Una parte ya pedida en la llamada, o que se ejecutó con `provider_call_vanilla`, devuelve `conflict`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 276 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_place_vanilla(uint64_t ctx, uint32_t parts);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `parts` | [`enum:VanillaPart`](types.md#vanillapart) | Qué se ejecuta. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_start_structure

Pide que una estructura empiece en el chunk, solo en `structure_starts`. Vanilla dispone sus piezas, a las alturas que da `base_height` donde un plugin las ha declarado. Se omite una estructura que ya empieza allí o que no cabe.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 277 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_start_structure(uint64_t ctx, uint64_t structure, uint32_t any_biome);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `structure` | [`handle:registry_entry`](README.md#handles) | La estructura. |
| `any_biome` | `bool` | Si se omite la comprobación del bioma de la estructura. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_biome_at

El bioma que el generador de vanilla de la dimensión tiene en un bloque, en cualquier lugar del mundo. No incluye los biomas personalizados. Usa los ajustes propios de la dimensión que definan los paquetes de datos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 278 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_biome_at(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | El bloque. |

Resultado: `u32`. El ID del bioma en ejecución, como en `ChunkSection`.

## worldgen_climate

El clima que el generador de vanilla de la dimensión tiene en un bloque, en cualquier lugar del mundo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 279 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_climate(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | El bloque. |

Resultado: [`layout:ClimatePoint`](types.md#climatepoint). El clima.

## worldgen_height_at

La altura del terreno base de vanilla en una columna, en cualquier lugar del mundo, antes de las reglas de superficie, las cuevas y los elementos del terreno.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 280 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_height_at(uint64_t ctx, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `x` | `i32` | La X del bloque. |
| `z` | `i32` | La Z del bloque. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | El mapa de alturas. |

Resultado: `i32`. La Y por encima del bloque más alto que cuenta.

## worldgen_column_read

Los bloques del terreno base de vanilla en una columna, en cualquier lugar del mundo, antes de las reglas de superficie, las cuevas y los elementos del terreno.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 281 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_column_read(uint64_t ctx, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `x` | `i32` | La X del bloque. |
| `z` | `i32` | La Z del bloque. |

Resultado: `bytes`. Un ID de estado por bloque, como `u32` en little-endian, desde la Y más baja del mundo hacia arriba.

## worldgen_sea_level

El nivel del mar del generador de vanilla de la dimensión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 282 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_sea_level(uint64_t ctx, int32_t* out);
```

Resultado: `i32`. La Y.

## worldgen_data_write

Guarda datos del plugin con el chunk que se genera. Las etapas posteriores los leen con `worldgen_data_read`. Cuando el chunk está en el mundo, antes del evento `chunk_load`, son los datos guardados del chunk, que `data_read` encuentra con la misma clave. No está disponible en `structure_starts` ni en `biomes`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 283 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_data_write(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `key` | `str` | La clave, como en `data_write`. Volver a escribirla reemplaza sus datos. |
| `value` | `bytes` | Un objeto NBT sin nombre, de hasta 65536 bytes. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_data_read

Lee datos que una etapa anterior o esta llamada guardó con un chunk. En `features` también se pueden leer los ocho chunks de alrededor. Devuelve `not_found` si no hay ninguno.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 284 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_data_read(uint64_t ctx, int32_t chunk_x, int32_t chunk_z, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `chunk_x` | `i32` | La X del chunk. |
| `chunk_z` | `i32` | La Z del chunk. |
| `key` | `str` | La clave. |

Resultado: `bytes`. El objeto NBT.

## worldgen_cache_get

Bytes que cualquier hilo de generación guardó con `worldgen_cache_put` para esta declaración y este mundo. Devuelve `not_found` para una clave que nunca se guardó o que se quitó para hacer sitio, así que hay que estar siempre preparado para volver a calcular el valor. La primera llamada que no encuentra una clave es la que debe calcularla: las demás que la piden esperan hasta que se guarde o esa llamada termine.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 285 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_cache_get(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `key` | `bytes` | La clave, de 1 a 64 bytes. |

Resultado: `bytes`. Los bytes.

## worldgen_cache_put

Comparte bytes con todos los hilos que generan para esta declaración y este mundo, hasta que se quiten para hacer sitio o el servidor se detenga. Los bytes solo pueden depender de la clave, la semilla y los ajustes; si no, los chunks cambiarían de una vez a otra. Si la clave ya existe, se conservan los primeros bytes. Devuelve `unsupported` donde no se puede compartir nada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 286 | 1.13 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_cache_put(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `key` | `bytes` | La clave, de 1 a 64 bytes. |
| `value` | `bytes` | Hasta 16777216 bytes. |

Devuelve 0 si la operación se completa correctamente.
