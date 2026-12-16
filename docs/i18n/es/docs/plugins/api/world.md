---
title: Worlds
description: The calcite_v1 functions in the world group.
---

# Worlds

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Worlds, heightmaps, sounds and particles, and worlds made at run time.

## world_by_name

A loaded world by its dimension's ID.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | The dimension, such as `minecraft:the_nether`. |

Resultado: [`handle:world`](README.md#handles). The world.

## world_name

A world's dimension ID.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 52 | 1.0 | region, global, worldgen | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_name(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |

Resultado: `str`. The ID.

## world_create

Crea o carga un mundo durante la ejecución. El identificador se devuelve en estado pendiente. Consulta su estado con `world_open_state`. El mundo se publica en la primera barrera de tick después de abrirse correctamente.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 53 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | The new dimension's ID, in the plugin's namespace. |
| `settings` | `bytes` | An NBT compound: `dimension_type`, `generator` (a vanilla generator or a plugin's worldgen provider target), `storage` (`anvil`, `memory` or a plugin's chunk storage target) and `seed`. |

Resultado: [`handle:world`](README.md#handles). The world.

## world_unload

Unloads a world the plugin created, moving its players to the overworld's spawn first.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_unload(uint64_t ctx, uint64_t world, uint32_t save);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `save` | `bool` | Save it first. |

Devuelve 0 si la operación se completa correctamente.

## world_top_y

The top of a column by one of vanilla's heightmaps, from the world as it is while the call runs, as `block_get` reads it. A chunk keeps four heightmaps, so `world_surface_wg` and `ocean_floor_wg`, which only a generating chunk has, return `bad_argument`. Returns `out_of_region` for another world or a column outside the calling region, `not_found` where the column's chunk isn't fully loaded, and `wrong_phase` in a permission provider's call.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 55 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `x` | `i32` | Block X, in this region. |
| `z` | `i32` | Block Z, in this region. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | The heightmap. |

Resultado: `i32`. The Y above the highest matching block.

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
| `world` | [`handle:world`](README.md#handles) | The world. |
| `sound` | [`handle:registry_entry`](README.md#handles) | The sound event. |
| `at` | [`layout:Vec3`](types.md#vec3) | Where. |
| `volume` | `f32` | Volume, 1 for normal. |
| `pitch` | `f32` | Pitch, 1 for normal. |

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
| `world` | [`handle:world`](README.md#handles) | The world. |
| `particle` | [`handle:registry_entry`](README.md#handles) | The particle type. |
| `at` | [`layout:Vec3`](types.md#vec3) | The center. |
| `spread` | [`layout:Vec3`](types.md#vec3) | The spread along each axis. |
| `count` | `i32` | How many. |
| `speed` | `f32` | Their speed. |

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
