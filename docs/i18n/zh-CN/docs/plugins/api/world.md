---
title: Worlds
description: The calcite_v1 functions in the world group.
---

# Worlds

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

Worlds, heightmaps, sounds and particles, and worlds made at run time.

## world_by_name

A loaded world by its dimension's ID.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | The dimension, such as `minecraft:the_nether`. |

结果： [`handle:world`](README.md#handles). The world.

## world_name

A world's dimension ID.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 52 | 1.0 | region, global, worldgen | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_name(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |

结果： `str`. The ID.

## world_create

在运行时创建或加载世界。返回的句柄初始状态为等待中，可用 `world_open_state` 查询。打开成功后，世界在下一次 tick 屏障处发布。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 53 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | The new dimension's ID, in the plugin's namespace. |
| `settings` | `bytes` | An NBT compound: `dimension_type`, `generator` (a vanilla generator or a plugin's worldgen provider target), `storage` (`anvil`, `memory` or a plugin's chunk storage target) and `seed`. |

结果： [`handle:world`](README.md#handles). The world.

## world_unload

Unloads a world the plugin created, moving its players to the overworld's spawn first.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_unload(uint64_t ctx, uint64_t world, uint32_t save);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `save` | `bool` | Save it first. |

成功时返回 0。

## world_top_y

The top of a column by one of vanilla's heightmaps, from the world as it is while the call runs, as `block_get` reads it. A chunk keeps four heightmaps, so `world_surface_wg` and `ocean_floor_wg`, which only a generating chunk has, return `bad_argument`. Returns `out_of_region` for another world or a column outside the calling region, `not_found` where the column's chunk isn't fully loaded, and `wrong_phase` in a permission provider's call.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 55 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `x` | `i32` | Block X, in this region. |
| `z` | `i32` | Block Z, in this region. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | The heightmap. |

结果： `i32`. The Y above the highest matching block.

## world_play_sound

在调用区域所在的世界中，向原版声音范围内的玩家播放声音。位置必须在调用区域内。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 56 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_play_sound(uint64_t ctx, uint64_t world, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `sound` | [`handle:registry_entry`](README.md#handles) | The sound event. |
| `at` | [`layout:Vec3`](types.md#vec3) | Where. |
| `volume` | `f32` | Volume, 1 for normal. |
| `pitch` | `f32` | Pitch, 1 for normal. |

成功时返回 0。

## world_particles

在原版通常的 32 格范围内显示粒子。位置必须在调用区域内。需要选项的粒子类型返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 57 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_particles(uint64_t ctx, uint64_t world, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `particle` | [`handle:registry_entry`](README.md#handles) | The particle type. |
| `at` | [`layout:Vec3`](types.md#vec3) | The center. |
| `spread` | [`layout:Vec3`](types.md#vec3) | The spread along each axis. |
| `count` | `i32` | How many. |
| `speed` | `f32` | Their speed. |

成功时返回 0。

## world_open_state

报告请求的世界正在等待、已发布，还是打开失败。等待中或打开失败的世界无法按名称查找。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 170 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_open_state(uint64_t ctx, uint64_t world, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | `world_create` 返回的句柄。 |

结果： [`enum:WorldOpenState`](types.md#worldopenstate). 最近一次 tick 屏障处的结果。
