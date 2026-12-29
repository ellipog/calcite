---
title: Generación de mundos
description: Genera terreno y coloca bloques, mapas de altura, entidades y entidades de bloque mientras se crea un chunk.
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

Sustituye uno de los mapas de altura del chunk, para generadores que ya conocen las alturas. Devuelve `wrong_phase` durante `complete` e `initial_mobs`.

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

Envuelve o reemplaza etapas seleccionadas de la generación de chunks en una dimensión. El punto de aparición y la búsqueda de estructuras solo admiten reemplazo. Una máscara de envoltura que incluya cualquiera de esas operaciones devuelve `bad_argument`. Para abarcar un generador completo en todas las dimensiones, usa la misma máscara y deja el destino vacío o indica `*`. Una declaración de generación antigua solo abarca el terreno. `complete` requiere `complete_worldgen`, el modo de sustitución, una dimensión concreta y la máscara 512 sin otros bits. Las solicitudes de otras etapas de chunk para esa dimensión, incluidos los comodines, y de tipos de característica devuelven `conflict`. La posición de aparición (128) y la búsqueda de estructuras (256) se pueden solicitar aparte, cada una con su propia solicitud.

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

## worldgen_random_next

Los siguientes bits del azar con el que se coloca una característica, `BitRandomSource.next`. Lo que coloca características después continúa donde este se detiene. Solo en una llamada del proveedor `feature`: `wrong_phase` en cualquier otra. `bad_argument` para un número de bits que no esté entre 1 y 32.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 414 | 1.22 | worldgen | ninguna | `feature_types` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_random_next(uint64_t ctx, uint32_t bits, int32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `bits` | `u32` | Cuántos bits, de 1 a 32. |

Resultado: `i32`. Los bits, como un número desde 0, o con 32 de ellos cualquier `i32`.

## worldgen_height

`getHeight` donde se está colocando una característica: uno por encima del bloque más alto que cuenta un mapa de alturas en una columna, o la Y más baja del mundo si no cuenta ninguno. Solo en una llamada del proveedor `feature`: `wrong_phase` en cualquier otra. `bad_argument` para un mapa de alturas que no existe, y `out_of_region` más allá de los chunks en los que puede escribir la característica, 3 por 3 alrededor del que se decora.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 415 | 1.22 | worldgen | ninguna | `feature_types` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_height(uint64_t ctx, uint32_t heightmap, int32_t x, int32_t z, int32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `heightmap` | `u32` | El número del mapa de alturas en `Heightmap.Types`: 0 `WORLD_SURFACE_WG`, 1 `WORLD_SURFACE`, 2 `OCEAN_FLOOR_WG`, 3 `OCEAN_FLOOR`, 4 `MOTION_BLOCKING`, 5 `MOTION_BLOCKING_NO_LEAVES`. Los dos `_WG` están como los dejó el terreno. |
| `x` | `i32` | Coordenada X. |
| `z` | `i32` | Coordenada Z. |

Resultado: `i32`. La altura.

## worldgen_blocks_read

Los estados de bloque de una caja donde se está colocando una característica, también lo que ella misma ha escrito. Solo en una llamada del proveedor `feature`: `wrong_phase` en cualquier otra. `bad_argument` para una caja cuya segunda esquina está por debajo de la primera, o con más de 33 bloques por lado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 416 | 1.22 | worldgen | ninguna | `feature_types` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_blocks_read(uint64_t ctx, int32_t x0, int32_t y0, int32_t z0, int32_t x1, int32_t y1, int32_t z1, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `x0` | `i32` | La X de su esquina más baja. |
| `y0` | `i32` | Su Y. |
| `z0` | `i32` | Su Z. |
| `x1` | `i32` | La X de su esquina más alta, que está dentro de la caja. |
| `y1` | `i32` | Su Y. |
| `z1` | `i32` | Su Z. |

Resultado: `bytes`. Un estado `u32` little-endian por bloque, por Y, después Z, después X. El mayor `u32` donde la característica no puede escribir, `ensureCanWrite`, o fuera del mundo.

## worldgen_blocks_write

Pone estados de bloque donde se está colocando una característica, en sus secciones como las menas, `BulkSectionAccess`: no cambia ningún mapa de alturas, ningún bloque vecino cambia de forma y no se crea ninguna entidad de bloque. Solo en una llamada del proveedor `feature`: `wrong_phase` en cualquier otra. `bad_argument` para un estado que no existe, `bad_layout` para una fila incompleta y `out_of_region` donde la característica no puede escribir o fuera del mundo. En esos casos no se pone ninguno.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 417 | 1.22 | worldgen | ninguna | `feature_types` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_blocks_write(uint64_t ctx, const uint8_t* blocks_ptr, size_t blocks_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `blocks` | `bytes` | Una fila por bloque: X, Y y Z como `i32` little-endian, y después el estado como `u32`. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_config_offer

Ofrece la configuración de este plugin para una dimensión en la que genera. El mundo conserva la configuración con la que el plugin genera por primera vez parte de esa dimensión y sigue con ella, se ofrezca lo que se ofrezca después. Llama a la función para cada dimensión, o con `*` para las que no nombres. Una segunda oferta para la misma dimensión reemplaza la primera. Una configuración vacía no se conserva.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 441 | 1.46 | global, solo durante la carga | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_config_offer(uint64_t ctx, const uint8_t* dimension_ptr, size_t dimension_len, const uint8_t* config_ptr, size_t config_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `dimension` | `str` | Identificador de dimensión. Vacío o `*` abarca todas las dimensiones sin una oferta propia. |
| `config` | `bytes` | Hasta 64 KiB en cualquier formato, con los mismos bytes para los mismos ajustes. Una más grande devuelve `bad_argument`. |

Resultado: `bytes`. La configuración que el mundo conserva para la dimensión, o la ofrecida si no conserva ninguna. Con `*` siempre es la ofrecida, porque cada dimensión puede conservar otra.

## worldgen_config

La configuración de este plugin para el mundo que se está generando: la que el mundo conserva o, si no conserva ninguna, la ofrecida con `worldgen_config_offer`. Léela en cada llamada de generación en lugar de guardarla al cargar, porque cada dimensión puede tener otra.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 442 | 1.46 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_config(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. La configuración, vacía si no hay ninguna.
