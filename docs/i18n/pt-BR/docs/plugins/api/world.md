---
title: Worlds
description: The calcite_v1 functions in the world group.
---

# Worlds

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Worlds, heightmaps, sounds and particles, and worlds made at run time.

## world_by_name

A loaded world by its dimension's ID.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | The dimension, such as `minecraft:the_nether`. |

Resultado: [`handle:world`](README.md#handles). The world.

## world_name

A world's dimension ID.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 52 | 1.0 | region, global, worldgen | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_name(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |

Resultado: `str`. The ID.

## world_create

Cria ou carrega um mundo durante a execução. O identificador retornado começa pendente. Consulte seu estado com `world_open_state`. O mundo é publicado na primeira barreira de tick após a abertura bem-sucedida.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 53 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | The new dimension's ID, in the plugin's namespace. |
| `settings` | `bytes` | An NBT compound: `dimension_type`, `generator` (a vanilla generator or a plugin's worldgen provider target), `storage` (`anvil`, `memory` or a plugin's chunk storage target) and `seed`. |

Resultado: [`handle:world`](README.md#handles). The world.

## world_unload

Unloads a world the plugin created, moving its players to the overworld's spawn first.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_unload(uint64_t ctx, uint64_t world, uint32_t save);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `save` | `bool` | Save it first. |

Retorna 0 se a operação for bem-sucedida.

## world_top_y

The top of a column by one of vanilla's heightmaps, from the world as it is while the call runs, as `block_get` reads it. A chunk keeps four heightmaps, so `world_surface_wg` and `ocean_floor_wg`, which only a generating chunk has, return `bad_argument`. Returns `out_of_region` for another world or a column outside the calling region, `not_found` where the column's chunk isn't fully loaded, and `wrong_phase` in a permission provider's call.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 55 | 1.0 | region | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `x` | `i32` | Block X, in this region. |
| `z` | `i32` | Block Z, in this region. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | The heightmap. |

Resultado: `i32`. The Y above the highest matching block.

## world_play_sound

Reproduz um som no mundo da região que faz a chamada, para os jogadores dentro do alcance do jogo base. A posição deve estar nessa região.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 56 | 1.0 | region | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_play_sound(uint64_t ctx, uint64_t world, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `sound` | [`handle:registry_entry`](README.md#handles) | The sound event. |
| `at` | [`layout:Vec3`](types.md#vec3) | Where. |
| `volume` | `f32` | Volume, 1 for normal. |
| `pitch` | `f32` | Pitch, 1 for normal. |

Retorna 0 se a operação for bem-sucedida.

## world_particles

Mostra partículas no alcance normal de 32 blocos do jogo base. A posição deve estar na região que faz a chamada. Tipos de partícula que exigem opções retornam `unsupported`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 57 | 1.0 | region | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_particles(uint64_t ctx, uint64_t world, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `particle` | [`handle:registry_entry`](README.md#handles) | The particle type. |
| `at` | [`layout:Vec3`](types.md#vec3) | The center. |
| `spread` | [`layout:Vec3`](types.md#vec3) | The spread along each axis. |
| `count` | `i32` | How many. |
| `speed` | `f32` | Their speed. |

Retorna 0 se a operação for bem-sucedida.

## world_open_state

Informa se o mundo solicitado está pendente, publicado ou se sua abertura falhou. Um mundo pendente ou cuja abertura falhou não pode ser consultado pelo nome.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 170 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_open_state(uint64_t ctx, uint64_t world, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Identificador retornado por `world_create`. |

Resultado: [`enum:WorldOpenState`](types.md#worldopenstate). Resultado na última barreira de tick.
