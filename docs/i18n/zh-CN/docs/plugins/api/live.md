---
title: live 实例
description: 由原生插件在服务器线程上立即更改方块、实体和世界。
---

# live 实例

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

插件的 live 实例所调用的函数。每个函数立即生效，并能看到之前函数的结果。位置可以在任何世界的任何已加载区块中。函数接受或给出物品堆时，其格式为物品的运行时 ID（小端序 `u32`）、数量（小端序 `i32`），以及（如有）其组件补丁，即一个无名二进制 NBT 复合标签，被移除的组件写作 `!` 加其 ID；没有字节即为空物品堆。给出的物品堆会略去无法编码的组件，物品未注册时则为空物品堆。沿 x 或 z 超过 30,000,000 格、沿 y 超过 20,000,000 格的位置，以及嵌套超过 496 层的 NBT，均为 `bad_argument`。其他插件用 `world_guards_set` 针对插件加以保护之处返回 `conflict`；若函数返回是否有改变，则返回 false。那里的本插件自有实体和方块仍可更改，但不能放入新的。

## live_event

取出一个因插件自己的更改而引发、等待插件方块处理的回调：目标为小端序 `u64`，其后是输入。各世界按其顺序，同一世界中最早的在前。此时该处可能已是另一个方块。没有等待的则返回 0 字节。未取出的在调用结束时调用，服务器等待其回答的 `fall_on` 也是如此。`drops` 早于方块的 `remove`，在这里不需要回答：由插件自己掉落物品堆。离开插件实体的乘客排在最前，目标为 0，其后是 `LiveCall` 的 `entity_dismount`（小端序 `u32`）及其输入：可用 `live_entity_place` 把它放到别处。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 301 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_event(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 回调，或没有内容。

## live_block_get

某位置的方块状态。所在区块未完全加载时返回 `not_found`；在世界上方或下方返回空气的状态。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 302 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_block_get(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |

结果： `u32`. 运行时方块状态 ID。

## live_blocks_read

一个区域中的所有方块状态，最多 4,096 个方块。其中有区块未完全加载时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 303 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_blocks_read(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `box` | [`layout:BlockBox`](types.md#blockbox) | 该区域。 |

结果： `bytes`. 每个方块的状态是一个小端序 `u32`，依次按 Y、Z、X 顺序排列。

## live_block_set

像原版的 `setBlock` 那样以 `flags` 设置某位置的方块状态。由此为插件自己的方块引发的回调在 `live_event` 中等待。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 304 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_block_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint32_t flags);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `state` | `u32` | 运行时方块状态 ID。 |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | 应用方式。 |

是则返回 1，否则返回 0。

## live_block_break

像原版的 `destroyBlock` 那样破坏某位置的方块，带有粒子和声音。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 305 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_block_break(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t drop);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `drop` | `bool` | 是否掉落不用工具破坏时的掉落物。 |

是则返回 1，否则返回 0。

## live_block_update

通知某位置周围的方块或客户端该处已改变。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 306 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_block_update(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t what, uint32_t side, uint32_t source);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `what` | [`enum:LiveUpdate`](types.md#liveupdate) | 通知谁。 |
| `side` | `u32` | `what` 所指的面：0 下、1 上、2 北、3 南、4 西、5 东。 |
| `source` | `u32` | 发生变化的方块的方块状态。 |

成功时返回 0。

## live_signal

某位置的红石信号，0 至 15。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 307 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_signal(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t what, uint32_t side);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `what` | [`enum:LiveSignal`](types.md#livesignal) | 哪种信号。 |
| `side` | `u32` | `what` 所指的面：0 下、1 上、2 北、3 南、4 西、5 东。 |

返回数量。 信号。

## live_signal_set

设置插件的一个方块从现在起给出的红石信号，代替其状态的信号，直到方块消失。对其他任何方块返回 `bad_argument`。之后请更新其周围的方块。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 308 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_signal_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t weak, uint32_t strong, int32_t analog);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `weak` | `u32` | 每一面的 `getSignal`，各占 4 位，面 0 在最低位。 |
| `strong` | `u32` | 每一面的 `getDirectSignal`，格式相同。 |
| `analog` | `i32` | 比较器从它读到的值，0 至 15，-1 为无。 |

成功时返回 0。

## live_tick_schedule

为某位置的方块安排一次刻，与 `scheduleTick` 相同。那里已有为该方块等待的刻时保持不变。如果有其他插件保护该位置，则返回 `conflict`，除非方块属于本插件。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 309 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_tick_schedule(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t delay, int32_t priority);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `delay` | `u32` | 多少刻之后，最多 72,000。 |
| `priority` | `i32` | 其优先级，-3 至 3，数值低的在前。0 为普通。 |

成功时返回 0。

## live_block_entity_read

某位置方块实体的存档数据。没有方块实体时返回 `not_found`。自 1.173 起，若属于其他插件，会先用 `block_entity_read` 询问它，因此结果包含它只保存在内存中的内容。正处于调用中途或实例未运行的插件不会被询问；当本插件自己正在被其他插件询问时，也不会询问任何插件：此时得到的是最后写入的内容。当其他插件在一个刻中占用的时间达到看门狗允许的上限时，返回 `budget_exceeded`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 310 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_block_entity_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |

结果： `bytes`. 一个无名二进制 NBT 复合标签。

## live_block_entity_write

设置某位置方块实体的数据。其类型和位置保持不变。对插件的方块实体，`client` 是客户端现在以及随区块收到的内容；对其他方块实体则由原版决定。自 1.173 起，若方块实体属于其他插件，该插件会在方块的 `place` 之后通过 `block_entity_data` 得知。在此之前，对该方块的容器和存储调用会返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 311 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_block_entity_write(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* saved_ptr, size_t saved_len, const uint8_t* client_ptr, size_t client_len, uint32_t send);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `saved` | `bytes` | 要保存的内容，一个无名二进制 NBT 复合标签；没有内容则保持不变。 |
| `client` | `bytes` | 客户端收到的内容，一个无名二进制 NBT 复合标签；没有内容则保持不变。 |
| `send` | `bool` | 是否立即发送给能看到该区块的玩家。 |

成功时返回 0。

## live_chunk_state

区块的加载程度。各位：1 完全加载，2 其方块执行刻，4 其实体执行刻。8 表示有任意插件用 `live_chunk_pause` 暂停了它（自 1.63 起），区块未加载时也可能置位，所以请用位 1 判断区块是否已加载，而不要看结果是否为 0。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 312 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_chunk_state(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `chunk_x` | `i32` | 区块的 X 坐标。 |
| `chunk_z` | `i32` | 区块的 Z 坐标。 |

返回数量。 各位的值。

## live_worlds

所有打开的世界，主世界在最前。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 313 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_worlds(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 他们的句柄，每个为一个小端序 `u64`。

## live_world

世界的时间、天气和高度。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 314 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_world(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |

结果： [`layout:LiveWorld`](types.md#liveworld). 世界的当前情况。

## live_clip

射线遇到的第一个方块或流体，与 `Level.clip` 相同。射线沿每条轴最长 4,096 格。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 315 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_clip(uint64_t ctx, uint64_t world, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `from` | [`layout:Vec3`](types.md#vec3) | 起点。 |
| `to` | [`layout:Vec3`](types.md#vec3) | 终点。 |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | 采用每个方块的哪种形状。 |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | 哪些流体算数。 |

结果： [`layout:LiveHit`](types.md#livehit). 遇到了什么。

## live_collide

一个箱体能移动多远，按 `Entity.collideBoundingBox` 计算：考虑方块、世界边界和实心实体，不会迈上台阶。沿每条轴最多移动 1,000 格，箱体及其路径最多覆盖 33,554,432 个方块。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 316 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_collide(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, const uint8_t* motion_ptr, size_t motion_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `box` | [`layout:Aabb`](types.md#aabb) | 该区域。 |
| `motion` | [`layout:Vec3`](types.md#vec3) | 要移动的距离。 |
| `entity` | [`handle:entity`](README.md#handles) | 正在移动的实体，箱体不会被它挡住，或 0。 可以是空句柄。 |

结果： [`layout:Vec3`](types.md#vec3). 实际移动的距离。

## live_level_event

向某位置附近的玩家发送世界事件，`levelEvent`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 317 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_level_event(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, int32_t event, int32_t data, uint64_t except);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `event` | `i32` | 事件编号。 |
| `data` | `i32` | 其数据。 |
| `except` | [`handle:player`](README.md#handles) | 不向其发送的玩家，或 0。 可以是空句柄。 |

成功时返回 0。

## live_destroy_progress

显示方块被破坏的程度，`destroyBlockProgress`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 318 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_destroy_progress(uint64_t ctx, uint64_t world, int32_t breaker, int32_t x, int32_t y, int32_t z, int32_t progress);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `breaker` | `i32` | 进度属于谁：实体的网络 ID，或插件自定的小于 0 的数。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `progress` | `i32` | 0 至 9，-1 为清除。 |

成功时返回 0。

## live_sound

在某位置为附近玩家播放声音，与 `Level.playSound` 相同。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 319 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_sound(uint64_t ctx, uint64_t world, uint64_t sound, uint32_t source, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, uint64_t except);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `sound` | [`handle:registry_entry`](README.md#handles) | 声音事件。 |
| `source` | [`enum:SoundSource`](types.md#soundsource) | 遵循哪个音量设置。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 播放位置。 |
| `volume` | `f32` | 音量，1 为正常值。 |
| `pitch` | `f32` | 音高，1 为正常值。 |
| `except` | [`handle:player`](README.md#handles) | 不向其发送的玩家，或 0。 可以是空句柄。 |

成功时返回 0。

## live_particles

显示粒子，与 `ServerLevel.sendParticles` 相同。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 320 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_particles(uint64_t ctx, uint64_t world, const uint8_t* particle_ptr, size_t particle_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, float speed, int32_t count, uint32_t far, uint64_t only);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `particle` | `bytes` | 粒子，一个无名二进制 NBT 复合标签：其 `type` 和选项，与 `/particle` 读取的相同。从 API 1.97 起，振动粒子的 `destination` 也可以是实体。较旧的服务器会以 `bad_argument` 拒绝。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 中心位置。 |
| `spread` | [`layout:Vec3`](types.md#vec3) | 在各坐标轴上的散布范围。 |
| `speed` | `f32` | 粒子速度。 |
| `count` | `i32` | 数量，0 表示一个沿 `spread` 移动的粒子。 |
| `far` | `bool` | 是否让 512 格以内的玩家看到，而不是 32 格。 |
| `only` | [`handle:player`](README.md#handles) | 只向其显示的玩家，0 为附近所有人。 可以是空句柄。 |

成功时返回 0。

## live_game_event

把游戏或插件的游戏事件通知幽匿感测体和其他监听者。事件不为服务器所知或没有通知设置时返回 `not_found`，世界的方块数据就绪之前返回 `wrong_phase`。所在区块未加载时调用成功，但没有监听者能听到。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 321 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_game_event(uint64_t ctx, uint64_t world, const uint8_t* event_ptr, size_t event_len, const uint8_t* at_ptr, size_t at_len, uint64_t entity);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `event` | `str` | 游戏事件的 ID。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 播放位置。 |
| `entity` | [`handle:entity`](README.md#handles) | 引发者，或 0。 可以是空句柄。 |

成功时返回 0。

## live_explode

引发爆炸，与 `Level.explode` 相同。未加载的区块视为空气。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 322 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_explode(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, uint64_t source, const uint8_t* damage_ptr, size_t damage_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 中心位置。 |
| `power` | `f32` | 其威力，TNT 为 4。 |
| `fire` | `bool` | 是否留下火焰。 |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | 对方块的作用。 |
| `source` | [`handle:entity`](README.md#handles) | 引发者，或 0。 可以是空句柄。 |
| `damage` | `str` | 伤害类型的 ID；没有内容则为爆炸自身的类型。 |

成功时返回 0。

## live_drops

方块会掉落什么，`Block.getDrops`，但不破坏它。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 323 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_drops(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, const uint8_t* tool_ptr, size_t tool_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `state` | `u32` | 在那里要破坏的方块状态的运行时 ID。 |
| `tool` | `bytes` | 用来破坏它的物品堆，或没有内容。 |
| `entity` | [`handle:entity`](README.md#handles) | 破坏者，或 0。 可以是空句柄。 |

结果： `bytes`. 各物品堆，每个前面加上其长度（小端序 `u32`）。

## live_loot

从战利品表抽取战利品。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 324 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_loot(uint64_t ctx, uint64_t world, const uint8_t* table_ptr, size_t table_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* tool_ptr, size_t tool_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `table` | `str` | 战利品表的 ID。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 播放位置。 |
| `tool` | `bytes` | 抽取所用的工具，一个物品堆，或没有内容。 |
| `entity` | [`handle:entity`](README.md#handles) | 抽取所用的实体，或 0。 可以是空句柄。 |

结果： `bytes`. 各物品堆，每个前面加上其长度（小端序 `u32`）。

## live_light

某位置的光照。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 325 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_light(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t kind);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `kind` | [`enum:LiveLight`](types.md#livelight) | 哪种光照。 |

返回数量。 光照，0 至 15。

## live_biome

某位置的生物群系。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 326 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_biome(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |

结果： `bytes`. 生物群系的 ID。

## live_survives

方块状态能否在某位置存在，`canSurvive`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 327 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_survives(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `state` | `u32` | 运行时方块状态 ID。 |

是则返回 1，否则返回 0。

## live_entities

碰撞箱与某个箱体相接触的实体，与 `Level.getEntities` 找到的相同，不含旁观者。末影龙的各部位排在其余实体之后，归入 `others`：`live_entity`、`live_entity_hurt`、`live_entity_attacked` 和 `live_explode` 接受它们，对其他所有函数来说它们已不存在。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 328 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entities(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint32_t what, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `box` | [`layout:Aabb`](types.md#aabb) | 该区域。 |
| `what` | [`enum:LiveEntities`](types.md#liveentities) | 哪些种类，一个或多个位。 |

结果： [`layouts:LiveEntity`](types.md#liveentity). 这些实体。

## live_entity

实体的当前情况。已不存在时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 329 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体，也可以是玩家的实体。 |

结果： [`layout:LiveEntity`](types.md#liveentity). 实体。

## live_entity_by_uuid

具有某个 UUID 的实体，也可以是玩家的实体。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 330 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID 值。 |

结果： [`handle:entity`](README.md#handles). 实体。

## live_entity_spawn

立即向世界添加一个实体，与 `addFreshEntity` 相同。插件的实体类型不需要 NBT。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 331 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_spawn(uint64_t ctx, uint64_t world, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `kind` | [`handle:registry_entry`](README.md#handles) | 实体类型。 |
| `at` | [`layout:Location`](types.md#location) | 目的地。不读取其中的 `world`。 |
| `nbt` | `bytes` | `/summon` 所接受的内容，一个无名二进制 NBT 复合标签，或没有内容。 |

结果： [`handle:entity`](README.md#handles). 实体。

## live_item_spawn

把物品堆作为物品实体丢下。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 332 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_item_spawn(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, const uint8_t* motion_ptr, size_t motion_len, const uint8_t* stack_ptr, size_t stack_len, int32_t delay, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 播放位置。 |
| `motion` | [`layout:Vec3`](types.md#vec3) | 其速度。 |
| `stack` | `bytes` | 物品堆叠。 |
| `delay` | `i32` | 多少刻内不能被捡起，32767 为永远不能。 |

结果： [`handle:entity`](README.md#handles). 物品实体。

## live_entity_remove

把实体从世界中移除。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 333 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_remove(uint64_t ctx, uint64_t entity, uint32_t how);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体，不能是玩家的实体。 |
| `how` | [`enum:LiveRemove`](types.md#liveremove) | 如何消失。 |

成功时返回 0。

## live_entity_place

把实体移动到某个位置，不考虑途中有什么。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 334 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_place(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len, uint32_t how);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体，也可以是玩家的实体。 |
| `at` | [`layout:Location`](types.md#location) | 目的地及朝向。其 `world` 必须是实体所在的世界，或为 0。 |
| `how` | [`enum:LivePlace`](types.md#liveplace) | 如何到达。 |

成功时返回 0。

## live_entity_move

把实体移动一段距离，与 `Entity.move` 相同：会被遇到的东西挡住，并产生方块和摔落效果。沿每条轴最多移动 1,000 格，其碰撞箱和路径最多覆盖 33,554,432 个方块。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 335 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_move(uint64_t ctx, uint64_t entity, uint32_t mover, const uint8_t* motion_ptr, size_t motion_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体，不能是玩家的实体。 |
| `mover` | [`enum:LiveMover`](types.md#livemover) | 使它移动的是什么。 |
| `motion` | [`layout:Vec3`](types.md#vec3) | 距离。 |

结果： [`layout:Vec3`](types.md#vec3). 实际移动的距离。

## live_entity_motion

设置实体的速度。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 336 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_motion(uint64_t ctx, uint64_t entity, const uint8_t* motion_ptr, size_t motion_len, uint32_t sync);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体，也可以是玩家的实体。 |
| `motion` | [`layout:Vec3`](types.md#vec3) | 速度，以格每刻为单位。 |
| `sync` | `bool` | 是否立即发送给客户端，`hurtMarked`。 |

成功时返回 0。

## live_entity_set

设置实体的可写数值。写入只读字段会返回 `unsupported`。从 `interested` 起的字段接受 0 或 1，或其范围内的整数。效果与生物自身的 AI 所做的相同，因此 AI 可能在下一刻再次更改它们。错误与 `live_entity_get` 相同。生物受其他插件保护，或必须先做某件事（例如喝药水）时，返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 337 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_set(uint64_t ctx, uint64_t entity, uint32_t what, double value);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体，也可以是玩家的实体。 |
| `what` | [`enum:LiveField`](types.md#livefield) | 哪一个。 |
| `value` | `f64` | 设置为多少；表示是否的数值为 0 或 1。 |

成功时返回 0。

## live_entity_read

实体的存档数据，与 `/data get entity` 显示的相同。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 338 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_read(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体，也可以是玩家的实体。 |

结果： `bytes`. 一个无名二进制 NBT 复合标签。

## live_entity_write

把数据合并到实体的数据中，与 `/data merge entity` 相同。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 339 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_write(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体，不能是玩家的实体。 |
| `nbt` | `bytes` | 一个无名二进制 NBT 复合标签。 |

成功时返回 0。

## live_entity_kept

插件保存在实体上的内容。对自己类型的实体，这是实体 NBT 顶层的内容，也包括来自 `/summon`、结构和已保存区块的内容，但不含每个实体都会保存的内容及其同步数据的值。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 340 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_kept(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体，也可以是玩家的实体。 |

结果： `bytes`. `live_entity_keep` 设置的无名二进制 NBT 复合标签，或没有内容。

## live_entity_keep

在实体上保存插件自己的数据。随实体一同保存：若它是插件自己类型的实体，则在其 NBT 的顶层，否则在其自定义数据 `data` 中，键为 `calcite:` 加插件 ID。在自己的实体中，每个实体都会保存的键也放在 `data` 下，与其同步数据同名的键会被略去，因为它们由 `live_entity_slot` 设置。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 341 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_keep(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体，也可以是玩家的实体。 |
| `nbt` | `bytes` | 一个无名二进制 NBT 复合标签；没有内容则不保存任何东西。 |

成功时返回 0。

## live_entity_client

从现在起，客户端开始看到插件类型的实体时，在实体自身的数据包之后收到的内容。不会保存。新实体附近的玩家在 `live_entity_spawn` 添加它时就会看到它：请自行向这些玩家（`live_watchers`）发送该载荷。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 342 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_client(uint64_t ctx, uint64_t entity, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体。 |
| `channel` | `str` | 发送它所用的自定义载荷频道。 |
| `payload` | `bytes` | 负载。 |

成功时返回 0。

## live_entity_slot

设置插件类型实体的一个同步数据槽。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 343 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_slot(uint64_t ctx, uint64_t entity, uint32_t slot, const uint8_t* value_ptr, size_t value_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体。 |
| `slot` | `u32` | 该槽在实体类型的 `data` 中的位置，从 0 开始。 |
| `value` | `bytes` | 该值，按该槽的编解码器写入网络的格式。 |

成功时返回 0。

## live_entity_hurt

伤害实体，与 `hurtServer` 相同。如果其他插件的防护没有先拒绝，它们的 `entity_damage` 处理函数可以更改或取消它。插件类型的实体则改为收到其 `hurt` 回调。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 344 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_hurt(uint64_t ctx, uint64_t entity, const uint8_t* damage_ptr, size_t damage_len, float amount, uint64_t source, uint64_t direct);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体，也可以是玩家的实体。 |
| `damage` | `str` | 伤害类型的 ID。 |
| `amount` | `f32` | 伤害量。 |
| `source` | [`handle:entity`](README.md#handles) | 幕后的实体，或 0。 可以是空句柄。 |
| `direct` | [`handle:entity`](README.md#handles) | 击中它的东西，或 0。 可以是空句柄。 |

是则返回 1，否则返回 0。

## live_entity_ride

让一个实体乘坐另一个，与 `startRiding` 相同。没有乘坐时返回 false，其中任一实体受其他插件保护时也是如此。在那里仍可离开坐骑。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 345 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_ride(uint64_t ctx, uint64_t entity, uint64_t vehicle, uint32_t force);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体，也可以是玩家的实体。 |
| `vehicle` | [`handle:entity`](README.md#handles) | 乘坐的对象，0 为离开。 可以是空句柄。 |
| `force` | `bool` | 它自己无法乘坐时是否也允许。 |

是则返回 1，否则返回 0。

## live_entity_riders

乘坐某个实体的实体，按其顺序。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 346 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_riders(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体。 |

结果： `bytes`. 他们的句柄，每个为一个小端序 `u64`。

## live_entity_stack

实体所持或所穿的物品堆，或它本身就是或展示的物品堆。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 347 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_stack(uint64_t ctx, uint64_t entity, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体。 |
| `slot` | [`enum:LiveSlot`](types.md#liveslot) | 在何处。 |

结果： `bytes`. 物品堆，或没有内容。

## live_entity_stack_set

设置实体所持或所穿的物品堆，或它本身就是或展示的物品堆。能看到它的玩家会立即收到。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 348 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_stack_set(uint64_t ctx, uint64_t entity, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体。 |
| `slot` | [`enum:LiveSlot`](types.md#liveslot) | 在何处。 |
| `stack` | `bytes` | 物品堆，或没有内容。 |

成功时返回 0。

## live_watchers

能看到某个实体的玩家。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 349 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_watchers(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体。玩家能看到自己。 |

结果： `bytes`. 他们的句柄，每个为一个小端序 `u64`。

## live_chunk_watchers

能看到某个区块的玩家。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 350 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_chunk_watchers(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `chunk_x` | `i32` | 区块的 X 坐标。 |
| `chunk_z` | `i32` | 区块的 Z 坐标。 |

结果： `bytes`. 他们的句柄，每个为一个小端序 `u64`。

## live_player

玩家的当前情况。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 351 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_player(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |

结果： [`layout:LivePlayer`](types.md#liveplayer). 玩家。

## live_player_stack

玩家物品栏中的一个物品堆。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 352 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_player_stack(uint64_t ctx, uint64_t player, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `slot` | `u32` | 槽位：0 至 35 为物品栏，快捷栏在前，36 至 39 为脚、腿、胸、头，40 为副手。 |

结果： `bytes`. 物品堆，或没有内容。

## live_player_stack_set

设置玩家物品栏中的一个物品堆。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 353 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_player_stack_set(uint64_t ctx, uint64_t player, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `slot` | `u32` | 槽位，与 `live_player_stack` 相同。 |
| `stack` | `bytes` | 物品堆，或没有内容。 |

成功时返回 0。

## live_player_give

把物品堆放入玩家的物品栏，`Inventory.add`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 354 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_player_give(uint64_t ctx, uint64_t player, const uint8_t* stack_ptr, size_t stack_len, uint32_t drop, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `stack` | `bytes` | 物品堆叠。 |
| `drop` | `bool` | 放不下的是否丢在其脚边。 |

结果： `bytes`. 放不下且未丢出的部分，一个物品堆，或没有内容。

## live_player_cooldown

读取并设置玩家在多长时间内不能使用某物品。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 355 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_player_cooldown(uint64_t ctx, uint64_t player, uint32_t item, int32_t ticks);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `item` | `u32` | 物品的运行时 ID。 |
| `ticks` | `i32` | 从现在起多少刻，-1 为保持不变。如果结束时间超出时钟范围，返回 `bad_argument`。 |

返回数量。 调用前剩余的刻数。

## live_player_grant

授予玩家某个进度的一项条件。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 356 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_player_grant(uint64_t ctx, uint64_t player, const uint8_t* advancement_ptr, size_t advancement_len, const uint8_t* criterion_ptr, size_t criterion_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `advancement` | `str` | 进度的 ID。 |
| `criterion` | `str` | 条件；没有内容则为全部。 |

是则返回 1，否则返回 0。

## live_player_stat_add

增加玩家的一项统计。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 357 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_player_stat_add(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len, int32_t amount);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `kind` | `str` | 统计的类型，例如 `minecraft:used`。 |
| `name` | `str` | 统计的对象，例如 `minecraft:stick`。 |
| `amount` | `i32` | 增加多少。 |

成功时返回 0。

## live_player_using

让玩家开始或停止使用手持物品，持续时间为该物品的使用时间；若物品没有自己的时间，则直到插件停止为止。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 358 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_player_using(uint64_t ctx, uint64_t player, uint32_t hand, uint32_t on);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `hand` | `u32` | 0 为主手，1 为副手。 |
| `on` | `bool` | 是否开始。 |

成功时返回 0。

## live_menu_open

为玩家打开插件的菜单，并关闭其已打开的菜单。给出标题而其客户端不认识该菜单类型时返回 `unsupported`。玩家在其中的操作以 live 调用 `menu_click`、`menu_button` 和 `menu_close` 到来。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 359 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_menu_open(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `menu` | [`handle:registry_entry`](README.md#handles) | 菜单类型。 |
| `title` | `bytes` | 标题，一个无名二进制 NBT 文本组件。没有内容则不发送数据包，用于自行发送的插件。 |

返回数量。 窗口编号。

## live_menu_slots

给出玩家打开的插件菜单中的全部内容。只向客户端发送它没有的部分。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 360 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_menu_slots(uint64_t ctx, uint64_t player, const uint8_t* stacks_ptr, size_t stacks_len, const uint8_t* carried_ptr, size_t carried_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `stacks` | `bytes` | 每个槽位的物品堆，前面加上其长度（小端序 `u32`）。 |
| `carried` | `bytes` | 光标上的物品堆，或没有内容。 |

成功时返回 0。

## live_menu_slot

发送玩家打开的插件菜单中的一个物品堆。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 361 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_menu_slot(uint64_t ctx, uint64_t player, int32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `slot` | `i32` | 槽位，-1 为光标。 |
| `stack` | `bytes` | 物品堆，或没有内容。 |

成功时返回 0。

## live_menu_number

发送玩家打开的插件菜单中的一个数值，`ContainerData`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 362 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_menu_number(uint64_t ctx, uint64_t player, uint32_t index, int32_t value);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `index` | `u32` | 哪一个。 |
| `value` | `i32` | 数值，-32768 至 32767。 |

成功时返回 0。

## live_menu_close

关闭玩家打开的插件菜单，不触发 live 调用 `menu_close`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 363 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_menu_close(uint64_t ctx, uint64_t player);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |

成功时返回 0。

## live_container

某位置方块的容器，例如箱子，大箱子则包含两半。没有容器时返回 `not_found`。也适用于其他插件的、定义中带有 `container` 和 `container_shared` 的方块：由该插件的实例应答，与应答漏斗时相同。给出槽位数量。对本插件自己的容器，以及在本插件自己正应答此类调用时对其他插件的容器，给出 `not_found`。访问其他插件的容器从插件 API 1.64 开始提供；需要兼容旧服务器的调用方应先检查 `abi_version()` 至少为 `0x10040`（即 1.64）。本刻中用于其他插件的时间已用完、因而没有询问对方插件时，此调用和其他容器调用返回 `budget_exceeded`；询问了但对方失败时返回 `service_failed`。`api_version` 低于 1.138 的插件在这两种情况下都得到 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 364 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_container(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |

返回数量。 槽位数。

## live_container_read

容器各槽位中的内容。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 365 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_container_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |

结果： `bytes`. 对每个有物品堆的槽位，给出其编号和物品堆长度（均为小端序 `u32`），然后是物品堆。

## live_container_set

设置容器的一个槽位，并通知观察它的对象。容器或大型箱子的任一半受其他插件保护时返回 `conflict`。容器所属的插件没能接收物品堆时，给出 `service_failed`，不过它可能在失败前已经存入了物品堆。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 366 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_container_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `slot` | `u32` | 槽位。 |
| `stack` | `bytes` | 物品堆，或没有内容。 |

成功时返回 0。

## live_container_side

从某一面可以访问的容器槽位。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 367 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_container_side(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `side` | `u32` | 面：0 下、1 上、2 北、3 南、4 西、5 东。 |

结果： `bytes`. 每个槽位的编号，小端序 `u32`。

## live_container_may

物品堆能否放入容器的某个槽位，或从中取出。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 368 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_container_may(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len, uint32_t side, uint32_t take);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `slot` | `u32` | 槽位。 |
| `stack` | `bytes` | 物品堆叠。 |
| `side` | `u32` | 经过的面，6 表示不经过任何面。 |
| `take` | `bool` | 是否为取出。 |

是则返回 1，否则返回 0。

## live_tag

标签的内容。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 369 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_tag(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `registry` | `str` | 注册表，例如 `minecraft:item`。 |
| `tag` | `str` | 标签的 ID，不带 `#`。 |

结果： `bytes`. 每个条目的运行时 ID（小端序 `u32`），按标签中的顺序。

## live_resources

各数据包在某个文件夹及其子文件夹中的文件。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 370 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_resources(uint64_t ctx, const uint8_t* folder_ptr, size_t folder_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `folder` | `str` | 每个命名空间中的文件夹，例如 `recipe` 或 `recipe/crafting`。 |

结果： `bytes`. 每个文件的 ID，包含文件夹和扩展名，例如 `create:recipe/crafting/shaft.json`，各以一个零字节结尾，已排序。

## live_resource

一个数据包文件，取自拥有它的优先级最高的数据包。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 371 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_resource(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `str` | 文件，名称与 `live_resources` 给出的相同。 |

结果： `bytes`. 其内容。

## live_item

物品的默认组件。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 372 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_item(uint64_t ctx, uint32_t item, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `item` | `u32` | 物品的运行时 ID。 |

结果： `bytes`. 一个无名二进制 NBT 复合标签，以 ID 为键列出每个组件，格式与数据包中的写法相同。

## live_burn_time

物品作为熔炉燃料能燃烧多久，不能燃烧则为 0。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 373 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_burn_time(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `stack` | `bytes` | 物品堆叠。 |

返回数量。 刻数。

## live_act

在没有玩家的情况下，做玩家手持物品堆会做的事：使用它、用它破坏方块或攻击实体。其他插件中只询问 `entity_damage` 和 `entity_heal` 的处理函数；其他插件的防护不允许插件更改的内容保持原样，此时回答 0 和原样的物品堆。不产生统计或进度，击杀不给予经验，也不会阻挡它所放置的方块。它使用或破坏的插件方块不会收到 `use`、`before_break` 或 `break`。需要时间的使用，例如进食或拉弓，只会开始：回答 1 和原样的物品堆。破坏方块或击杀生物的掉落物留在世界中；`living_drops` 在该调用之后到来。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 374 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_act(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `act` | [`layout:LiveAct`](types.md#liveact) | 做什么、在哪里以及由谁来做。 |
| `stack` | `bytes` | 主手中的物品堆，或没有内容。 |

结果： `bytes`. 结果：做成了某事为 1，否则为 0（小端序 `u32`），之后是手中剩下的物品堆，前面加上其长度，再以同样方式给出每个本应进入玩家物品栏的物品堆。

## live_stack_encode

按游戏数据包的格式写出物品堆，`ItemStack.OPTIONAL_STREAM_CODEC`，用于包含物品堆的载荷。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 375 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_stack_encode(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `stack` | `bytes` | 物品堆叠。 |

结果： `bytes`. 物品堆在数据包中的字节。

## live_stack_decode

读取游戏数据包格式的物品堆。字节不以物品堆开头时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 376 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_stack_decode(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `data` | `bytes` | 字节，物品堆之后可以还有内容。 |

结果： `bytes`. 物品堆占用的字节数（小端序 `u32`），然后是物品堆。

## live_stack_json

从 JSON 读取物品堆，格式与数据包中的写法相同，例如配方的产物：`id`、`count` 和 `components`。无法读取时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 377 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_stack_json(uint64_t ctx, const uint8_t* json_ptr, size_t json_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `json` | `str` | JSON。 |

结果： `bytes`. 物品堆叠。

## live_may_build

玩家能否更改其所在世界中某位置的方块，`mayInteract`：位置在出生点保护之外或玩家是管理员，在世界边界之内，且没有插件的 `world_guards_set` 禁止其在那里建造或破坏。不考虑其游戏模式：这由 `live_may_use` 判断。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 378 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_may_build(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |

是则返回 1，否则返回 0。

## live_craft

查找合成网格能做出什么，也包括游戏的特殊配方：烟花、染色、修复等。做不出东西时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 379 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_craft(uint64_t ctx, uint64_t world, uint32_t width, uint32_t height, const uint8_t* grid_ptr, size_t grid_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界，地图的配方会读取其中的地图。 |
| `width` | `u32` | 网格的宽度，1 至 16。 |
| `height` | `u32` | 其高度，1 至 16。 |
| `grid` | `bytes` | 逐行给出其中的物品堆，每个前面加上其长度（小端序 `u32`）。 |

结果： `bytes`. 配方 ID，前面加上其长度（小端序 `u32`），然后以同样方式给出产物，再给出一次合成在网格每个槽位中留下、代替所取物品的东西，若物品只是被消耗则没有内容。

## live_player_stacks

玩家物品栏中的所有物品堆。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 380 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_player_stacks(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |

结果： `bytes`. 槽位 0 至 40 的物品堆，编号与 `live_player_stack` 相同，每个前面加上其长度（小端序 `u32`）。

## live_block_shape

当某一面的方块改变形状时，某个方块状态在该位置会变成什么，`updateShape`。不会设置任何东西，但该状态可能像实际发生时那样在那里安排一次刻。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 381 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_block_shape(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint32_t side);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `state` | `u32` | 方块状态。 |
| `side` | `u32` | 旁边的方块所在的面：0 下、1 上、2 北、3 南、4 西、5 东。 |

返回数量。 它变成的方块状态。

## live_block_entity_client

向客户端发送的任意方块实体内容，`getUpdateTag`，带有其 `id`。没有方块实体时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 382 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_block_entity_client(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |

结果： `bytes`. 一个无名 NBT 复合标签。

## live_portal_exit

下界传送门的方块把进入其中的东西带到哪里。服务器为此会加载区块，另一侧没有传送门时会创建，而这在调用期间无法进行：第一次调用回答 `conflict`，并在刻结束时、`tick_end` 之前进行查找，此后 100 刻内同样的调用会给出答案。不通向任何地方时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 383 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_portal_exit(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 传送门所在的世界。 |
| `x` | `i32` | 传送门方块的 X。 |
| `y` | `i32` | 其 Y。 |
| `z` | `i32` | 其 Z。 |
| `side` | `u32` | 进入者的朝向：2 北、3 南、4 西、5 东。 |

结果： [`layout:LivePortalExit`](types.md#liveportalexit). 出来的位置。

## live_entity_effect

立即给予活体实体一个效果，玩家也可以，`addEffect`；或移除一个或全部，`removeEffect` 和 `removeAllEffects`：返回其效果是否因此改变。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 384 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_effect(uint64_t ctx, uint64_t entity, const uint8_t* effect_ptr, size_t effect_len, int32_t ticks, int32_t amplifier, uint32_t flags);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体。 |
| `effect` | `str` | 效果的 ID；当 `ticks` 为 0 时，没有内容表示全部效果。 |
| `ticks` | `i32` | 持续时间，-1 为永久，0 为移除。 |
| `amplifier` | `i32` | 其等级减一，0 至 255。 |
| `flags` | `u32` | 各位：1 环境效果，如信标所给，2 粒子，4 图标。 |

是则返回 1，否则返回 0。

## live_fluid_tick

为某位置的流体安排一次刻，或取消在那里等待的流体刻。没有可执行刻的流体时不起作用。如果有其他插件保护该位置，则返回 `conflict`，除非那里的方块属于本插件。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 385 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_fluid_tick(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, int32_t delay);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `delay` | `i32` | 多少刻之后，-1 为取消等待中的刻。 |

成功时返回 0。

## live_scores

记分板目标的各项分数。没有该目标时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 386 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_scores(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `objective` | `str` | 目标的名称。 |

结果： `bytes`. 其标题，一个无名 NBT 文本组件，前面加上其长度（小端序 `u32`）；然后对每项分数给出其所有者，即玩家的名称或实体的 UUID，以同样方式在前面加上长度，再给出分数（小端序 `i32`）。

## live_objective_add

添加记分板目标：已有同名目标时返回 false，且其保持不变。准则未知时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 387 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_objective_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* criterion_ptr, size_t criterion_len, const uint8_t* title_ptr, size_t title_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 其名称。 |
| `criterion` | `str` | 它统计什么，仅手动设置的用 `dummy`。 |
| `title` | `bytes` | 其标题，一个无名 NBT 文本组件；没有内容则用其名称。 |

是则返回 1，否则返回 0。

## live_score_set

设置分数。没有该目标时返回 `not_found`；准则由游戏自行统计的目标，例如 `health`，返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 388 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_score_set(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len, int32_t value);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `objective` | `str` | 目标的名称。 |
| `holder` | `str` | 分数属于谁：玩家的名称，或任何其他文本。 |
| `value` | `i32` | 分数。 |

成功时返回 0。

## live_player_stat_value

读取玩家的一项统计，从未计数的为 0。未知的统计返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 389 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_player_stat_value(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `kind` | `str` | 统计的类型，例如 `minecraft:custom` 或 `minecraft:used`。 |
| `name` | `str` | 统计的对象。 |

返回数量。 统计的数值。

## live_text_resolve

把文本组件中的分数、选择器和 NBT 替换为其所代表的内容，`ComponentUtils.resolve`，如同某位置的命令方块所做。其中有无法读取的则返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 390 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_text_resolve(uint64_t ctx, uint64_t world, const uint8_t* text_ptr, size_t text_len, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `text` | `bytes` | 文本，一个无名 NBT 文本组件。 |
| `x` | `i32` | 所针对的方块的 X。 |
| `y` | `i32` | 其 Y。 |
| `z` | `i32` | 其 Z。 |

结果： `bytes`. 文本，一个无名 NBT 文本组件。

## live_entity_level

把实体带到另一个世界的某个位置，`teleportTo`，玩家也可以，使其离开所乘之物，并带上所有乘坐它的实体。之后一段时间内它不能使用传送门，`setPortalCooldown`。那里的区块未完全加载时返回 `not_found`；插件拒绝玩家的传送，或实体已在该世界时返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 391 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_level(uint64_t ctx, uint64_t entity, uint64_t world, const uint8_t* at_ptr, size_t at_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体。 |
| `world` | [`handle:world`](README.md#handles) | 另一个世界。 |
| `at` | [`layout:Location`](types.md#location) | 目的地。不读取其中的 `world`。 |

结果： [`handle:entity`](README.md#handles). 那里的实体。不要再使用它原来的句柄：它已失效，玩家的除外。

## live_entity_box

设置插件类型实体的碰撞箱，`setBoundingBox`。它随实体移动，相对实体位置保持不变，直到再次设置。在某个箱体内查找实体时，只有当实体位置距该箱体所接触的 16 格分段不超过 2 格时才能找到它，与原版相同。不会保存。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 392 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_box(uint64_t ctx, uint64_t entity, const uint8_t* box_ptr, size_t box_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体。 |
| `box` | [`layout:Aabb`](types.md#aabb) | 世界坐标中的箱体，最多覆盖 33,554,432 个方块。 |

成功时返回 0。

## live_entity_seat

设置乘客的脚部在插件类型实体上的位置，代替其座位。已在乘坐的会立即移到那里，此后每刻都在那里，直到再次设置或乘客离开。对即将乘坐的，请在 `live_entity_ride` 之前设置。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 393 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_seat(uint64_t ctx, uint64_t vehicle, uint64_t rider, const uint8_t* offset_ptr, size_t offset_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `vehicle` | [`handle:entity`](README.md#handles) | 它正在乘坐或即将乘坐的东西。 |
| `rider` | [`handle:entity`](README.md#handles) | 乘客，也可以是玩家的实体。 |
| `offset` | [`layout:Vec3`](types.md#vec3) | 从载具的位置到乘客脚部，不随载具旋转，也不减去乘客被托住的高度。 |

成功时返回 0。

## live_entity_held

实体被其所乘之物托在脚部上方多高处，`getVehicleAttachmentPoint`，随其朝向旋转：座位减去此值即为其脚部位置。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 394 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_held(uint64_t ctx, uint64_t rider, uint64_t vehicle, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `rider` | [`handle:entity`](README.md#handles) | 乘客，也可以是玩家的实体。 |
| `vehicle` | [`handle:entity`](README.md#handles) | 它正在乘坐或将要乘坐的东西。 |

结果： [`layout:Vec3`](types.md#vec3). 距离。

## live_entity_spawn_data

认识该类型的客户端开始看到插件类型的实体时，代替 `add_entity` 收到的内容：一个自定义载荷，主体与 `add_entity` 相同，实体 ID 在最前，其后是此处给出的载荷。不会保存。由 `live_entity_spawn` 添加的实体，附近玩家会在 live 调用结束时收到其数据包，早于该调用发送的任何载荷，因此请紧接其后设置。已看到它的客户端不会收到任何东西。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 395 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_spawn_data(uint64_t ctx, uint64_t entity, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len, uint32_t when_seen);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体。 |
| `channel` | `str` | 自定义载荷频道；没有内容则恢复使用 `add_entity`。 |
| `payload` | `bytes` | 接在 `add_entity` 主体之后的内容。 |
| `when_seen` | `bool` | 是否在每次有玩家开始看到它时，通过 live 调用 `entity_seen` 询问载荷。此时这里给出的载荷只用于在本次 live 调用结束前开始看到它的玩家，可以没有内容。 |

成功时返回 0。

## live_entity_numbered

世界中具有某个网络 ID 的实体，也可以是玩家的实体，`Level.getEntity`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 396 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_numbered(uint64_t ctx, uint64_t world, int32_t id, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `id` | `i32` | 网络 ID。 |

结果： [`handle:entity`](README.md#handles). 实体。

## live_entity_extra

为不属于插件的实体添加一个同步值，排在原版类已有的之后，如同模组自己的 `defineId`，或再次设置它。若值改变，会在刻结束时以单独的数据包发送给能看到该实体的玩家（包括该实体所属的玩家）以及之后看到它的玩家。只有拥有插件的实体类型、物品或方块的客户端会收到。不会保存，去往另一个世界的实体是另一个实体。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 397 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_extra(uint64_t ctx, uint64_t entity, uint32_t place, uint32_t serializer, const uint8_t* value_ptr, size_t value_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体，也可以是玩家的实体。 |
| `place` | `u32` | 哪一个：0 是原版类的最后一个之后的第一个。 |
| `serializer` | `u32` | 其序列化器的网络 ID，按客户端的编号。 |
| `value` | `bytes` | 由其序列化器写出的值；没有内容则不再发送。已收到的客户端会保留它。 |

成功时返回 0。

## live_entity_watch

请求关于原版某类实体的更多 live 调用：某种生物、矿车或船的，或物品的。持续到实例结束。对已存在的实体，也会在本次调用结束后收到 `entity_load`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 398 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_watch(uint64_t ctx, uint64_t kind, uint32_t what);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | 实体类型，必须是原版的。 |
| `what` | `u32` | `LiveWatch` 的各位，0 表示无。 |

成功时返回 0。

## live_block_projectile

让原版方块对击中它的弹射物作出反应，`onProjectileHit`，例如钟敲响、紫颂花碎裂：返回该方块是否会对弹射物作出反应。会读取弹射物的速度、是否着火以及类型。不会通知任何插件，既不通过 `projectile_hit`，也不通过回调。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 399 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_block_projectile(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, const uint8_t* at_ptr, size_t at_len, uint64_t projectile, uint64_t owner);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | 方块的 X。 |
| `y` | `i32` | 其 Y。 |
| `z` | `i32` | 其 Z。 |
| `side` | `u32` | 击中的面：0 下、1 上、2 北、3 南、4 西、5 东。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 击中的位置。 |
| `projectile` | [`handle:entity`](README.md#handles) | 该世界中的弹射物。 |
| `owner` | [`handle:entity`](README.md#handles) | 它的所有者，`getOwner`，或 0。 可以是空句柄。 |

是则返回 1，否则返回 0。

## live_entity_attacked

执行活体实体伤害另一个实体之后除伤害以外的事：攻击者成为最后伤害它的一方，`setLastHurtMob`，因此其驯服的狼会去攻击它；受害者所穿的和攻击者所持的物品触发其魔咒的效果，`EnchantmentHelper.doPostAttackEffects`，例如荆棘反伤。请在 `live_entity_hurt` 回答 1 之后调用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 400 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_attacked(uint64_t ctx, uint64_t victim, uint64_t attacker, uint64_t direct, const uint8_t* damage_ptr, size_t damage_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `victim` | [`handle:entity`](README.md#handles) | 受伤的实体。 |
| `attacker` | [`handle:entity`](README.md#handles) | 幕后的实体，或 0。 可以是空句柄。 |
| `direct` | [`handle:entity`](README.md#handles) | 直接造成伤害的实体，例如弹射物，位于受害者所在的世界；若就是攻击者则为 0。 可以是空句柄。 |
| `damage` | `str` | 伤害类型的 ID。 |

成功时返回 0。

## live_entity_event

把实体的事件发送给能看到它的玩家，也包括该实体所属的玩家，`broadcastEntityEvent`：例如 46 是传送的粒子。只有客户端会对其作出反应。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 401 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_event(uint64_t ctx, uint64_t entity, uint32_t event);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体。 |
| `event` | `u32` | 事件编号，0 至 127。 |

成功时返回 0。

## live_tree

树苗在那里会长成什么，但不使其生长：其树在独立的世界中生长，树苗下方处处是其下面的方块（属于 `#minecraft:dirt` 的都用泥土），周围 8 格中同类的树苗也在旁边，其余为空气；使用该世界的随机数，之后的随机数如同它真的生长过一样继续。任何地方都不会放置灰化土。某个世界中的第一次调用耗时较长，因为要建立使树生长的东西。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 402 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_tree(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | 树苗的 X。 |
| `y` | `i32` | 其 Y。 |
| `z` | `i32` | 其 Z。 |
| `state` | `u32` | 其方块状态的运行时 ID。 |

结果： `bytes`. 树所设置的每个方块的最终情况：相对树苗的 X、Y 和 Z（各为小端序 `i32`）及其状态（小端序 `u32`）。原来的树苗处为空气。没有长出树则没有内容。

## live_entity_through

让实体穿过一个方块，此后不与其碰撞。每次只能有一个方块，不会保存。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 403 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_through(uint64_t ctx, uint64_t entity, int32_t x, int32_t y, int32_t z, uint32_t on);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体，也可以是玩家的实体。 |
| `x` | `i32` | 方块的 X。 |
| `y` | `i32` | 其 Y。 |
| `z` | `i32` | 其 Z。 |
| `on` | `bool` | 为 false 表示没有方块，无论之前的在哪里。 |

成功时返回 0。

## live_dispense

像那里的发射器那样发射物品堆中的一个，按物品的 `minecraft:dispense_behavior` 处理，无需发射器：带有声音和烟雾。周围区块未加载时返回 `not_found`，前方位置受其他插件保护时返回 `conflict`。不会询问插件自己的物品。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 404 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_dispense(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | 发射器的 X。 |
| `y` | `i32` | 其 Y。 |
| `z` | `i32` | 其 Z。 |
| `state` | `u32` | 其方块状态的运行时 ID，由其中的 `facing` 决定方向。 |
| `stack` | `bytes` | 物品堆叠。 |

结果： `bytes`. 剩下的物品堆：少一个、磨损、变成的东西，或在没有效果时保持原样。除此之外留下的东西，例如多个中的一个空桶，会从前方抛出。

## live_entity_block_effects

让方块对插件自己的实体起作用，`applyEffectsFromBlocks`，从它上一刻开始时的位置到现在的位置：传送门、蜘蛛网、气泡柱、细雪、蜂蜜块、压力板、绊线、火和水，以及各插件的 `inside` 和 `step_on`。由插件移动的实体，每刻在移动之后调用一次。传送门会在它的下一刻将其传送。没有物理效果的实体不受任何影响。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 405 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_block_effects(uint64_t ctx, uint64_t entity, uint32_t alive, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体。 |
| `alive` | `bool` | 它是否算作活体实体，石质压力板、甜浆果丛、营火和岩浆块会对其起作用。 |

结果： `bytes`. 会伤害它的东西，按顺序给出：每项为伤害类型的运行时 ID（小端序 `u32`）和伤害量（小端序 `f32`）。它不会因此受伤，其 `fire_ticks` 会被设置和熄灭，但不会倒数：两者都由插件处理。

## live_may_build_as

按 UUID 对不必在服务器上的人判断 `live_may_build`：是否是管理员或位置在出生点保护之外，且在世界边界和世界高度之内，并且没有插件的 `world_guards_set` 禁止其建造或破坏。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 406 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_may_build_as(uint64_t ctx, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, int32_t x, int32_t y, int32_t z);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `uuid` | [`layout:Uuid`](types.md#uuid) | 其 UUID。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |

是则返回 1，否则返回 0。

## live_block_boxes

为插件的一个方块在其所在处设置专用的箱体，代替其状态的 `collision` 和 `outline`：移动的东西会被挡住，弹射物会击中，按轮廓检测的射线（包括 `live_clip` 的）也会与之相交。若状态的 `collision` 为空，它们仅作为其 `outline`，不会挡住任何移动的东西，包括弹射物。仅适用于定义带有 `own_shape` 的方块，否则返回 `unsupported`。方块、其方块实体或区块消失时，它们也随之消失，不会保存，也不会发送给客户端：请在方块实体加载时以及决定形状的内容改变时设置。站在方块上或悬挂于其下的东西仍以其 `support` 为准。区块未加载时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 407 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_block_boxes(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* boxes_ptr, size_t boxes_len, uint32_t set);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `boxes` | `bytes` | 最多 64 个箱体，每个为 `x0`、`y0`、`z0`、`x1`、`y1`、`z1`（小端序 `f32`），以十六分之一方块为单位，范围 -16 至 32。没有箱体表示任何东西都碰不到该方块。 |
| `set` | `bool` | 为 false 时恢复其状态的形状，不带箱体。 |

成功时返回 0。

## live_may_use

玩家的游戏模式是否允许其对方块使用物品堆或用它破坏方块，`mayUseItemAt` 和 `blockActionRestricted`：可以建造时总是允许；否则在冒险模式下，物品堆的 `can_place_on` 或 `can_break` 包含该方块时允许。旁观者不能破坏任何东西。出生点保护和世界边界由 `live_may_build` 判断。区块未加载时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 408 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_may_use(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z, const uint8_t* stack_ptr, size_t stack_len, uint32_t breaks);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `x` | `i32` | 方块自身的 X，而非其旁边位置的。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `stack` | `bytes` | 物品堆；空手则没有内容。 |
| `breaks` | `bool` | 是否为破坏方块，否则为对其使用物品堆。 |

是则返回 1，否则返回 0。

## live_entity_swing

让能看到的玩家看到某个玩家、生物或盔甲架挥动手臂，使用 `SwingAnimation.DEFAULT` 的 `swing`。与原版相同，前一次挥动尚在前半段时不发送，玩家该手中的物品 `swings` 为 false 时也不发送。玩家的攻击强度保持不变。非活体返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 409 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_swing(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t to_self);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 谁的手臂。 |
| `hand` | `u32` | 手：0 主手，1 副手。 |
| `to_self` | `bool` | 是否也通知玩家自己的客户端，用于并非由其自身发起的挥动。对其他实体不读取。 |

成功时返回 0。

## live_map

地图的内容。没有数据的地图返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 410 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_map(uint64_t ctx, int32_t map, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `map` | `i32` | 其 ID，即物品堆的 `minecraft:map_id`。 |

结果： [`layout:LiveMap`](types.md#livemap). 地图。

## live_map_mark

在地图上放置标记，或更改插件具有该键的标记：返回它是否显示，距地图中心 63 像素以内才显示。更远的也会保留。随地图保存，插件不在时也保留，并在插件加载期间显示。制图台锁定的副本也有该标记，缩小后的则没有。没有插件类型条目的客户端不会收到。没有数据的地图返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 411 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_map_mark(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len, uint64_t kind, double x, double z, const uint8_t* label_ptr, size_t label_len, const uint8_t* data_ptr, size_t data_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `map` | `i32` | 地图的 ID。 |
| `key` | `str` | 标记的键，1 至 256 字节。与其他插件的键互不相干。 |
| `kind` | [`handle:registry_entry`](README.md#handles) | 其外观，`map_decoration_type` 的一个条目，插件的或原版的。 |
| `x` | `f64` | 世界中的 X。 |
| `z` | `f64` | 世界中的 Z。 |
| `label` | `bytes` | 其下方的名称，一个无名 NBT 文本组件，或没有内容。 |
| `data` | `bytes` | 最多 32,768 字节的插件自有数据，由 `map_mark_check` 和 `live_map_mark_data` 返回。 |

是则返回 1，否则返回 0。

## live_map_unmark

从地图上取下插件的一个标记：返回是否有具有该键的标记。没有数据的地图返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 412 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_map_unmark(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `map` | `i32` | 地图的 ID。 |
| `key` | `str` | 标记的键。 |

是则返回 1，否则返回 0。

## live_map_mark_data

插件某个标记的自有字节。地图没有该标记或没有数据时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 413 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_map_mark_data(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `map` | `i32` | 地图的 ID。 |
| `key` | `str` | 标记的键。 |

结果： `bytes`. 最近一次传给 `live_map_mark` 的内容。

## live_data_fix

把一个来自旧版游戏的值升级到本版本，与服务器处理自己的存档相同。`kind` 为 `structure` 时是整个结构模板，`DataFixTypes.STRUCTURE`；`text_component` 是一段文本；`block_state` 是一个方块状态，含 `Name` 和 `Properties`；`item_stack` 是一个物品堆及其中的内容。与本版本一样新的值原样返回，只有模组认识的内容也原样返回。其他种类返回 `not_found`，字节不是 NBT 时返回 `bad_layout`，值无法按该种类读取时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 418 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_data_fix(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* nbt_ptr, size_t nbt_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `kind` | `str` | `structure`、`text_component`、`block_state` 或 `item_stack`。 |
| `nbt` | `bytes` | 该值，无名 NBT。 |
| `version` | `i32` | 保存它时的数据版本，`DataVersion`。 |

结果： `bytes`. 该值在本版本中的形式，无名 NBT。

## live_block_placed

执行某位置的方块在放置后所做的事，`Block.setPlacedBy`，没有放置者：床和门的另一半、完成图案后生成的凋灵、绊线的连线、命令方块的通电状态。请在 `live_block_set` 之后调用。没有后续动作的方块不起作用。该位置受其他插件保护时返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 419 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_block_placed(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* stack_ptr, size_t stack_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `stack` | `bytes` | 放置它所用的物品堆，或没有内容。 |

成功时返回 0。

## live_guarded

其他插件用 `world_guards_set` 设防的内容是否阻止本插件更改某位置：方块、其中存放的内容以及其中的实体，`live_block_set`、`live_container_set`、`live_entity_remove` 等在那里都会被拒绝。用两次调用移动东西的插件应先询问，否则没能取走的东西仍会被给出。大型箱子只要有一半受保护，两半都算受保护。插件自己的防护不计。即使此处返回 2，插件仍可更改自己的实体以及自己方块中存放的内容。区块不必已加载。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 421 | 1.22 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_guarded(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |

结果： `u32`. 0 表示该世界中没有任何防护阻止插件更改，因此在下一次被调用之前无需再询问其他位置；1 表示别处有，但此处没有；2 表示此处有。

## live_chunk_pause

从该世界的下一个游戏刻开始时起，暂停或恢复一个区块。暂停的区块仍保持加载，玩家仍能看到它、在其中行走并修改它，但其中的实体、方块实体、计划刻和随机刻都会停住，与模拟距离之外一样。除玩家外，其中的任何东西都不会被推动，无论是撞上它的东西还是爆炸。骑乘者会随承载它的实体一起继续或停住，但玩家始终正常运行，并且可以下来。其中不会自然生成生物，也不会出现灾厄巡逻队、幻翼、猫、僵尸围城或流浪商人。已有的生物不会消失，但仍计入生物数量上限。恢复后，计划刻和漏斗的冷却仍剩下暂停时的时间，即使区块在此期间被保存或卸载也一样；暂停期间安排的计划刻会等满全部延迟。对尚未加载的区块同样有效。每个插件在每个世界中最多可暂停 65,536 个区块，未加载的也计算在内，再多一个就返回 `budget_exceeded`。当没有任何插件暂停某个区块时，它就会继续运行。`world_guards_set` 设置的保护不会阻止暂停。暂停状态不会保存。插件的某次调用失败或插件重新加载时，暂停仍然有效，所以请在 `stop` 时恢复新版本可能不想暂停的区块。插件被禁用或移除时，暂停即结束。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 449 | 1.63 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_chunk_pause(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint32_t on);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `chunk_x` | `i32` | 区块的 X 坐标。 |
| `chunk_z` | `i32` | 区块的 Z 坐标。 |
| `on` | `bool` | `true` 为暂停，`false` 为恢复。 |

成功时返回 0。

## live_storage_read

从某个面读取某位置上其他插件的资源存储，方式与 Fabric 的 Transfer API 读取 `Storage<T>` 相同。只有定义中带有 `storage: 1b` 的方块可以访问，由其实例应答 `storage_read`。那里没有这种存储或会访问到第三个插件的存储时返回 `not_found`；本刻中用于其他插件的时间已用完、因而没有询问方块的实例时返回 `budget_exceeded`；询问了但实例失败或给出不可能的应答时返回 `service_failed`。插件自己的存储和原版方块也返回 `not_found`。从插件 API 1.69 开始提供；需要兼容旧服务器的调用方应先检查 `abi_version()` 至少为 `0x10045`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 451 | 1.69 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_storage_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | 面：0 下、1 上、2 北、3 南、4 西、5 东，6 表示不指定。 |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | 存储中存放的内容。 |

结果： `bytes`. 依次给出该面可访问的各个视图：视图的长度（小端序 `u32`）、变体的长度（小端序 `u32`）、变体，以及数量和容量（小端序 `i64`）。

## live_storage_move

向某位置上其他插件的存储放入资源或从中取出资源，与 Fabric 的 Transfer API 的 `Storage.insert` 和 `Storage.extract` 相同。只有定义中带有 `storage: 1b` 的方块可以访问，由其实例应答 `storage_move`。只移动资源和组件都相同的内容。`simulate` 为真时不改变任何内容，只返回将会移动的数量。数量为负、面大于 6、类型或资源未知、变体格式错误，或物品和流体的变体为空时返回 `bad_argument`；要求实际移动而方块受其他插件保护时返回 `conflict`；没有这种存储或会访问到第三个插件的存储时返回 `not_found`；本刻中用于其他插件的时间已用完、因而没有移动任何内容时返回 `budget_exceeded`；询问了方块的实例但它失败时返回 `service_failed`：它可能在失败前已经移动了资源，没有事务可以撤销。在取出了内容的调用之后，接下来两次放入的调用不会因本刻的时间而被拒绝，以便放到别处或放回。插件自己的存储和原版方块返回 `not_found`。从插件 API 1.69 开始提供；需要兼容旧服务器的调用方应先检查 `abi_version()` 至少为 `0x10045`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 452 | 1.69 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_storage_move(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint32_t simulate, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | 面：0 下、1 上、2 北、3 南、4 西、5 东，6 表示不指定。 |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | 存储中存放的内容。 |
| `variant` | `bytes` | 资源变体：能量为空；物品或流体为运行时 ID（小端序 `u32`），有组件时后接无名的二进制 NBT 复合标签。 |
| `amount` | `i64` | 最多移动的数量：物品个数、流体 droplet 数或能量单位。 |
| `take` | `bool` | 是否为取出，否则为放入。 |
| `simulate` | `bool` | 是否只报告将会移动的数量。 |

结果： `i64`. 已移动的数量，使用 `simulate` 时为将会移动的数量：物品个数、流体 droplet 数或能量单位。

## live_entity_swing_animation

立即让生物挥臂。遵循 `live_entity_swing` 的规则，可指定动作和基础时长。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 462 | 1.74 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_swing_animation(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t kind, int32_t duration, uint32_t to_self);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 玩家、生物或盔甲架。 |
| `hand` | `u32` | 主手为 0，副手为 1。 |
| `kind` | `u32` | 0 表示无动作，1 表示挥击，2 表示刺击。 |
| `duration` | `i32` | 基础时长，以游戏刻为单位，不能为负。 |
| `to_self` | `bool` | 也向挥臂的玩家本人发送动作。 |

成功时返回 0。

## live_entity_get

读取 `fishing_max_distance`、`air_drag`、`default_gravity` 和 `gravity`；自 1.175 起还可读取 `sitting` 以及生物正在做什么，即 `interested` 及其后的字段。其他字段、无法获取的运动值，或不能坐下的实体的 `sitting` 返回 `unsupported`，未知字段或该类实体没有的字段返回 `bad_argument`，实体已不存在时返回 `stale_handle`。读取生物正在做什么时，所在区块未完全加载还会返回 `not_found`，某个区域正在处理它时返回 `conflict` 或 `out_of_region`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 465 | 1.78 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_get(uint64_t ctx, uint64_t entity, uint32_t what, double* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体。 |
| `what` | [`enum:LiveField`](types.md#livefield) | 哪一个。 |

结果： `f64`. 该数值；表示是否的数值为 0 或 1。

## live_entity_hurt_animation

立即显示受伤动画。观看者和方向的规则与 `entity_hurt_animation` 相同，不造成伤害或击退。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 467 | 1.79 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_hurt_animation(uint64_t ctx, uint64_t entity, float yaw, uint64_t viewer, uint32_t to_self);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 显示受伤动画的玩家、生物或盔甲架。 |
| `yaw` | `f32` | 受击方向，以正前方为零度，顺时针计量。必须为有限数值。只影响受击玩家自己的视角。 |
| `viewer` | [`handle:player`](README.md#handles) | 指定一名观看者，可以是玩家自己。省略时，除实体本身外，所有追踪该实体的玩家都能看到。 可以是空句柄。 |
| `to_self` | `bool` | 除观看者或正在追踪的玩家外，也向受击玩家本人显示。对其他实体忽略此参数。 |

成功时返回 0。

## live_minecart_explode

立即引爆 TNT 矿车。发生爆炸时返回 true。爆炸威力由矿车决定。已点燃的矿车不会炸毁铁轨和支撑铁轨的方块。关闭 `tnt_explodes` 时不会发生爆炸，且只移除已点燃的矿车。如果保护规则拒绝、矿车正在爆炸、矿车在当前刻属于其他区域，或矿车自身的运动或威力不是有限值，则返回 `conflict`。如果所在区块未完全加载，则返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 470 | 1.83 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_minecart_explode(uint64_t ctx, uint64_t cart, uint64_t igniter, double speed);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | TNT 矿车。 |
| `igniter` | [`handle:entity`](README.md#handles) | 伤害归于谁，或传入 0 表示点燃矿车者。 可以是空句柄。 |
| `speed` | `f64` | 以格每刻为单位的速度。速度越快爆炸越强，最高按 5 计算。传入 -1 可使用矿车自身的水平速度。其他负值或非有限值会返回 `bad_argument`。 |

是则返回 1，否则返回 0。

## live_raider

读取已加载袭击者当前参与的袭击。若有待处理的更改，可能返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 471 | 1.84 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_raider(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 女巫、灾厄村民或劫掠兽。 |

结果： [`layout:LiveRaider`](types.md#liveraider). 袭击者的世界和参与情况。

## live_raider_join

将袭击者加入袭击的最后一波，与游戏自行招募时相同。它不会成为该波的队长。袭击已将其计入队伍时返回 false。找不到袭击，或袭击者或袭击中心所在区块未完全加载时返回 `not_found`。以下情况返回 `conflict`：保护规则拒绝；另一场袭击已将其计入队伍；袭击已结束、未处于活动状态或不是 96 格内最近的袭击；`raids` 规则已关闭；袭击者在其他世界、不允许加入袭击或已闲置超过 2400 刻；某个区域正在处理它。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 472 | 1.84 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_raider_join(uint64_t ctx, uint64_t entity, uint64_t world, int32_t raid);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 活着的袭击者。 |
| `world` | [`handle:world`](README.md#handles) | 该袭击者和袭击共同所在的世界。 |
| `raid` | `i32` | 袭击 ID。 |

是则返回 1，否则返回 0。

## live_raider_leave

让袭击者退出所属袭击，不计入任何人的功劳。没有袭击将其计入队伍时返回 false。所在区块未完全加载时返回 `not_found`。袭击者所在位置或袭击中心的保护规则拒绝，或某个区域正在处理它时返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 473 | 1.84 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_raider_leave(uint64_t ctx, uint64_t entity, uint32_t may_rejoin);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 活着的袭击者。 |
| `may_rejoin` | `bool` | 今后是否可以再次加入袭击。传入 true 时，附近的袭击可能在一秒内重新招募它。对未参与袭击的袭击者同样有效。 |

是则返回 1，否则返回 0。

## live_player_hook

查找玩家在这个世界中当前使用的浮漂。玩家未抛竿时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 476 | 1.87 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_player_hook(uint64_t ctx, uint64_t player, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 钓鱼的玩家。 |

结果： [`handle:entity`](README.md#handles). 本次抛竿的浮漂。

## live_hook_pull

将钩住的实体拉向玩家，但不收竿。未钩住实体时返回 false。鱼线超过最大长度时返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 477 | 1.87 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_hook_pull(uint64_t ctx, uint64_t hook);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | 仍与玩家相连的浮漂。受保护或无法访问钩住的实体时返回 `conflict`。浮漂已不存在时返回 `stale_handle`，传入其他实体时返回 `bad_argument`。 |

是则返回 1，否则返回 0。

## live_hook_retrieve

收回浮漂并返回应消耗的耐久度，不会磨损钓鱼竿。没有钓鱼竿时返回 `conflict`。鱼线超过最大长度时会直接收回，没有渔获，并返回 0。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 478 | 1.87 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_hook_retrieve(uint64_t ctx, uint64_t hook, uint32_t hand);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | 仍与玩家相连的浮漂。受保护或无法访问钩住的实体时返回 `conflict`。浮漂已不存在时返回 `stale_handle`，传入其他实体时返回 `bad_argument`。 |
| `hand` | `u32` | 拿着钓鱼竿的手，0 为主手，1 为副手。 |

返回数量。 应消耗的耐久度点数。

## live_craft_preview

预览一次合成，不改变物品栏。按配方顺序查找，没有结果时返回 `not_found`，遇到尚未得到所属插件答复的配方时返回 `pending`。不会触发回调。这是在玩家合成栏或工作台中的合成，而不是在合成器中的合成。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 481 | 1.92 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_craft_preview(uint64_t ctx, uint64_t world, uint32_t width, uint32_t height, const uint8_t* grid_ptr, size_t grid_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界，地图的配方会读取其中的地图。 |
| `width` | `u32` | 网格的宽度，1 至 16。 |
| `height` | `u32` | 其高度，1 至 16。 |
| `grid` | `bytes` | 逐行给出其中的物品堆，每个前面加上其长度（小端序 `u32`）。 |

结果： `bytes`. 依次为 UTF-8 编码的配方 ID、产物堆、合成后原网格每个格子的物品堆。随后是放不下的返还物品的数量（小端序 `u32`），以及按槽位顺序排列的每一项：其槽位（小端序 `u32`）和物品堆。ID 和每个物品堆都以小端序 `u32` 表示的字节长度开头。以后的版本可能会在末尾添加内容，因此请忽略其后的数据。

## live_item_info

读取物品默认组件没有说明的信息，原版物品和插件物品都适用：它放置的方块，以及能否放入容器物品。潜影盒不能放入；插件物品的定义用 `can_fit_inside_container` 说明不能，或其方块以潜影盒为 `template` 时，也不能。合成后留下的物品由 `item_crafting_remainder` 给出。空气返回 `bad_argument`，未知或已停用的物品返回 `not_found`，服务器尚未就绪时返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 485 | 1.101 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_item_info(uint64_t ctx, uint32_t item, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `item` | `u32` | 物品的运行时 ID。 |

结果： `bytes`. 无名二进制 NBT 复合标签：`block`（Long），它放置的方块的 `registry_entry` 句柄，不放置方块时没有此键；`can_fit_inside_container`（Byte，0 或 1），能否放入潜影盒或收纳袋。以后的版本可能增加键。

## live_fluid_info

读取流体的特性：水、熔岩或插件的流体。传入 `world` 时，返回它在该世界中的流动方式。在启用快速熔岩的维度（例如下界）中，熔岩流得更快更远；两个水源或熔岩源是否生成第三个由游戏规则决定。传入 0 时，按主世界和默认游戏规则返回。插件的流体在所有世界中都相同。`minecraft:empty` 返回 `bad_argument`，未知或已停用的流体返回 `not_found`，未加载的世界返回 `stale_handle`，服务器尚未就绪时返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 486 | 1.102 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_fluid_info(uint64_t ctx, uint64_t world, uint32_t fluid, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 它所在的世界，0 表示默认值。 可以是空句柄。 |
| `fluid` | `u32` | 流体的运行时 ID。 |

结果： `bytes`. 无名称的二进制 NBT 复合标签：`translation_key`（String），客户端用来翻译其名称的键；`block` 和 `bucket`（Long），其方块和桶物品的 `registry_entry` 句柄，没有时省略；`tick_rate`（Int），两步之间的刻数；`spread`（Int），在平地上流动的方块数；`slope_distance`（Int），寻找向下的路的范围；`source_conversion`（Byte，0 或 1），两个源是否生成第三个；`physics`（String），`none`、`water` 或 `lava`；以及 `fall_distance`（Float），每次在其中移动后剩余的下落距离比例。以后的版本可能增加键和新的 `physics` 值。

## live_sign_editor

持有已加载告示牌编辑权的玩家。服务器仍会检查其提交的文本。没有编辑者或未加载告示牌时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 490 | 1.105 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_sign_editor(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 告示牌所在的世界。 |
| `x` | `i32` | 方块的 X 坐标。 |
| `y` | `i32` | 方块的 Y 坐标。 |
| `z` | `i32` | 方块的 Z 坐标。 |

结果： [`layout:Uuid`](types.md#uuid). 编辑者的 UUID。

## live_sign_editor_set

为附近有建造权限的玩家预留告示牌，或解除预留。预留时两面均须可编辑且未涂蜡。有保护或其他编辑者时返回 `conflict`，拒绝时返回 `denied`。传入 0 会解除任何人的预留，因此请先用 `live_sign_editor` 确认持有者是你的玩家。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 491 | 1.105 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_sign_editor_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint64_t player);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 告示牌所在的世界。 |
| `x` | `i32` | 方块的 X 坐标。 |
| `y` | `i32` | 方块的 Y 坐标。 |
| `z` | `i32` | 方块的 Z 坐标。 |
| `player` | [`handle:player`](README.md#handles) | 此世界中的在线玩家，传入 0 解除预留。 可以是空句柄。 |

成功时返回 0。

## live_explode_with_source

指定来源实体并引发爆炸。其他插件可以取消爆炸、调整威力或保留部分方块。爆心所在的区块必须已加载。爆炸发生时返回 true，没有发生时返回 false，通常是因为被取消。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 496 | 1.118 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_explode_with_source(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, uint64_t source, const uint8_t* damage_ptr, size_t damage_len, uint32_t flags);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 中心位置。 |
| `power` | `f32` | 威力范围为 0 至 128，TNT 的威力为 4。 |
| `fire` | `bool` | 是否留下火焰。 |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | 对方块的作用。 |
| `source` | [`handle:entity`](README.md#handles) | 引发爆炸的实体。 |
| `damage` | `str` | 伤害类型的 ID；没有内容则为爆炸自身的类型。 |
| `flags` | `u32` | `LiveExplodeFlag` 的位。其他任何位都返回 `bad_argument`。 |

是则返回 1，否则返回 0。

## live_score_triggerable

检查分数持有者能否使用 `/trigger`。如果分数不存在、已锁定或目标采用其他准则，则返回 false。目标不存在时返回 `not_found`。持有者名称为空或过长而无法发送或保存时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 502 | 1.124 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_score_triggerable(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `objective` | `str` | 目标的名称。 |
| `holder` | `str` | 玩家或其他分数持有者的名称。 |

是则返回 1，否则返回 0。

## live_score_set_triggerable

持有者能否使用 `/trigger` 因此发生变化时返回 true。如果分数不存在，解锁会创建一条值为 0 的记录，锁定则不做任何事。目标准则不是 `trigger` 时返回 `conflict`，目标不存在时返回 `not_found`，持有者名称为空或过长而无法发送或保存时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 503 | 1.124 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_score_set_triggerable(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len, uint32_t triggerable);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `objective` | `str` | 目标的名称。 |
| `holder` | `str` | 玩家或其他分数持有者的名称。 |
| `triggerable` | `bool` | 设为 true 允许使用一次 `/trigger`，设为 false 锁定该分数。 |

是则返回 1，否则返回 0。

## live_player_stack_cooldown

读取或更改玩家对该物品堆所用组的冷却时间。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 505 | 1.129 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_player_stack_cooldown(uint64_t ctx, uint64_t player, const uint8_t* stack_ptr, size_t stack_len, int32_t ticks);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `stack` | `bytes` | 非空的实时物品堆。为空或无效时返回 `bad_argument`。 |
| `ticks` | `i32` | 从现在起的刻数，0 表示清除，-1 表示只读。如果结束时间超出时钟范围，返回 `bad_argument`。 |

返回数量。 调用前剩余的刻数。

## live_environment

按维度当前的时间和天气读取游戏规则，不含生物群系的覆盖值。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 508 | 1.135 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_environment(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |

结果： `bytes`. NBT 复合标签。标志为字节，概率为浮点数，`infiniburn` 是可选的方块标签名。两种床的规则分别给出睡眠、设置重生点和损坏条件。标志：`dark`, `can_start_raid`, `water_evaporates`, `respawn_anchor_works`, `nether_portal_spawns_piglin`, `fast_lava`, `increased_fire_burnout`, `piglins_zombify`, `snow_golem_melts`, `creaking_active`, `bees_stay_in_hive`, `monsters_burn`, `can_pillager_patrol_spawn`。概率：`surface_slime_spawn_chance`, `turtle_egg_hatch_chance`, `cat_waking_up_gift_chance`。床规则：`bed_rule`, `straw_bed_rule`，各为一个复合标签，含字符串 `can_sleep`, `can_set_spawn`（`always`, `when_dark`, `never`）和字节 `sleep_now`, `set_spawn_now`, `destroy_on_use`, `destroy_on_leave`。以后的版本可能会增加键和条件，请跳过不认识的内容。

## live_environment_at

读取应用此方块所在生物群系后的规则。若没有完整区块则返回 `not_found`。调用不会加载区块。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 509 | 1.135 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_environment_at(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |

结果： `bytes`. 键与 `live_environment` 返回的相同的复合标签。

## live_entity_sounds

即使实体已静音，也能读取其音效。查询不会播放声音、改变状态或消耗随机数。`ambient` 根据当前状态返回环境音效。若播放时需要随机选择，则返回通常使用的音效。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 521 | 1.143 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_sounds(uint64_t ctx, uint64_t entity, const uint8_t* damage_ptr, size_t damage_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实时实体。 |
| `damage` | `str` | 用于选择玩家受伤音效和检查狼铠的伤害类型。未知类型返回 `not_found`。 |

结果： `bytes`. NBT 复合标签始终包含 `source`（Int，取值来自 `SoundSource`）、`step_from_block`（Byte，0 或 1）和音效 ID `swim`、`splash`、`fast_splash`（String）。可选的 String 类型音效 ID 包括 `small_fall`、`big_fall`、`hurt`、`death`、`step`、`ambient`、`celebrate`、`bucket`。不可用或已禁用的音效会省略。若没有 `step`，1 表示脚步声由脚下的方块决定，0 表示没有常规脚步声。仅生物有 `volume`（Float）和 `ambient_interval`（Int，单位为游戏刻）。假人没有这两个字段。请忽略以后新增的未知键。

## live_clip_hits

按 `live_clip` 的顺序遍历各格，保留原始端点，每个轴最多 4096 格。若线段在同一格内同时命中方块和流体，则返回两个命中，较近的在前。距离完全相等时方块在前。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 523 | 1.144 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_clip_hits(uint64_t ctx, uint64_t world, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `from` | [`layout:Vec3`](types.md#vec3) | 起点。 |
| `to` | [`layout:Vec3`](types.md#vec3) | 终点。 |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | 采用每个方块的哪种形状。 |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | 哪些流体算数。 |

结果： [`layouts:LiveRayHit`](types.md#liverayhit). 每次命中返回一个 `LiveRayHit`。禁用流体后只保留方块命中。未命中或线段长度为零时返回空列表。

## live_entity_weapon

读取实时调用时攻击使用的物品堆栈，包含之前的实时更改。若该实体由其他线程处理，则返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 530 | 1.148 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_weapon(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 任意已加载世界中的实体。 |

结果： `bytes`. 复合标签和大小限制与 `entity_weapon` 相同。用 `AttackWeapon.live` 读取。

## live_player_stat_edit

立即修改统计值，不加分也不重置计分项。比较时计入待处理的更改。计数不符或键有歧义时返回 `conflict`，统计项未知时返回 `not_found`，更改无效或结果超出 0 到 2147483647 的范围时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 534 | 1.152 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_player_stat_edit(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len, uint32_t operation, int32_t amount, int32_t expected);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `kind` | `str` | 统计的类型，例如 `minecraft:custom` 或 `minecraft:used`。 |
| `name` | `str` | 统计的对象。 |
| `operation` | [`enum:StatisticEdit`](types.md#statisticedit) | 要执行的更改类型。 |
| `amount` | `i32` | 新计数，或要增加或减去的数量。 |
| `expected` | `i32` | 应匹配的计数。传入 -1 可跳过比较。 |

返回数量。 更改后的计数。

## live_team

读取记分板中已有的队伍。找不到队伍时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 542 | 1.156 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_team(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 准确的队名，不能为空。UTF-8 编码超过 128 字节时返回 `budget_exceeded`。 |

结果： `bytes`. 一个不超过 256 KiB 的无名 NBT 复合标签。`name` 是字符串，`serial` 是正整数，`count` 是表示成员数的整数。`title`、`prefix` 和 `suffix` 是文本组件。整数 `color` 取 0 到 15，-1 表示无颜色。`friendly_fire` 和 `see_friendly_invisibles` 是取 0 或 1 的字节。字符串 `name_tag_visibility` 和 `death_message_visibility` 取 `always`、`never`、`hideForOtherTeams` 或 `hideForOwnTeam`，`collision_rule` 取 `always`、`never`、`pushOtherTeams` 或 `pushOwnTeam`。以后的版本可能增加颜色和规则。

## live_team_of

查找记分板条目所属的队伍。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 543 | 1.156 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_team_of(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `holder` | `str` | 准确的条目，不能为空。UTF-8 编码超过 1,024 字节时返回 `budget_exceeded`。 |

结果： `bytes`. 与 `live_team` 相同的快照。条目不属于任何队伍时返回零字节。

## live_team_entry

获取实体在记分板上的条目。句柄失效时返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 544 | 1.156 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_team_entry(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体，也可以是玩家。 |

结果： `str`. 玩家的名字，或其他实体的 UUID 文本。末影龙的部位返回末影龙的 UUID。

## live_team_members

按游戏内的顺序读取所有成员。找不到队伍时返回 `not_found`，序列号不符时返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 545 | 1.156 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_team_members(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 准确的队名，不能为空。UTF-8 编码超过 128 字节时返回 `budget_exceeded`。 |
| `serial` | `i32` | 快照中的正整数序列号，仅在服务器本次运行期间有效。 |

结果： `bytes`. 一个无名 NBT 字符串列表，最多 4,096 项，总大小不超过 1 MiB。超出限制时返回 `budget_exceeded`。

## live_team_edit

立即修改已有队伍，未指定的设置保持原值。仅在值发生变化时返回 true。找不到队伍时返回 `not_found`，序列号不符时返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 546 | 1.156 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_team_edit(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, const uint8_t* changes_ptr, size_t changes_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 准确的队名，不能为空。UTF-8 编码超过 128 字节时返回 `budget_exceeded`。 |
| `serial` | `i32` | 快照中的正整数序列号，仅在服务器本次运行期间有效。 |
| `changes` | `bytes` | 一个非空的无名 NBT 复合标签，大小不超过 256 KiB。使用 `live_team` 中的设置。`name`、`serial` 和 `count` 为只读字段。字段未知或数据格式有误时返回 `bad_argument`。 |

是则返回 1，否则返回 0。

## live_team_move

移动前先检查两支队伍和所有条目，即使源队伍和目标队伍相同也会检查。找不到队伍时返回 `not_found`，序列号或任一条目的所属队伍不符时返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 547 | 1.156 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_team_move(uint64_t ctx, const uint8_t* source_ptr, size_t source_len, int32_t source_serial, const uint8_t* destination_ptr, size_t destination_len, int32_t destination_serial, const uint8_t* entries_ptr, size_t entries_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `source` | `str` | 准确的源队名。空字符串要求所有条目当前都不属于任何队伍。 |
| `source_serial` | `i32` | 队伍的正整数序列号，队名为空时填 0。 |
| `destination` | `str` | 准确的目标队名。传入空字符串表示退出队伍。 |
| `destination_serial` | `i32` | 队伍的正整数序列号，队名为空时填 0。 |
| `entries` | `bytes` | 一个无名 NBT 列表，含 1 到 256 个互不相同的非空字符串。每项最多 1,024 个 UTF-8 字节，合计不超过 1 MiB。数据无效时返回 `bad_argument`，超出限制时返回 `budget_exceeded`。如果移动后目标队伍的名称、设置和成员合计超过 1 MiB，也返回 `budget_exceeded`。 |

返回数量。 所属队伍发生变化的条目数。

## live_spawner

读取普通刷怪笼的当前值。如果区块未加载，或该处没有这种刷怪笼，则返回 `not_found`。响应超过 1 MiB 时返回 `budget_exceeded`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 549 | 1.158 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_spawner(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |

结果： `bytes`. 最大 1 MiB 的未命名 NBT 复合标签。七个计数器均为 int。包含现有的 `SpawnData` 和 `SpawnPotentials`，以及字节 `player_in_range` 和 `spawner_blocks_work`。读取不消耗随机数。

## live_cart_spawner

读取刷怪笼矿车的当前值。如果它不是已加载的刷怪笼矿车，则返回 `not_found`。由其他区域处理时返回 `conflict`。响应超过 1 MiB 时返回 `budget_exceeded`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 550 | 1.158 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_cart_spawner(uint64_t ctx, uint64_t cart, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | 刷怪笼矿车。 |

结果： `bytes`. 最大 1 MiB 的未命名 NBT 复合标签。七个计数器均为 int。包含现有的 `SpawnData` 和 `SpawnPotentials`，以及字节 `player_in_range` 和 `spawner_blocks_work`。读取不消耗随机数。

## live_spawner_edit

编辑普通刷怪笼。有变化时返回 true。编辑被拒绝时保留所有原值。受保护的更改返回 `conflict`。`Delay` 最低为 -1，`RequiredPlayerRange` 可以为负，其余从 0 开始。其他值，或最小延迟大于最大延迟时，返回 `bad_argument`。超过 512 字节时返回 `budget_exceeded`。如果区块未加载，或该处没有这种刷怪笼，则返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 551 | 1.158 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_spawner_edit(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* changes_ptr, size_t changes_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |
| `changes` | `bytes` | 最大 512 字节的未命名 NBT 复合标签。以 short 类型提供 `Delay`、`MinSpawnDelay`、`MaxSpawnDelay`、`SpawnCount`、`MaxNearbyEntities`、`RequiredPlayerRange` 和 `SpawnRange` 中的一项或多项。 |

是则返回 1，否则返回 0。

## live_cart_spawner_edit

编辑刷怪笼矿车。有变化时返回 true。编辑被拒绝时保留所有原值。受保护的更改返回 `conflict`。`Delay` 最低为 -1，`RequiredPlayerRange` 可以为负，其余从 0 开始。其他值，或最小延迟大于最大延迟时，返回 `bad_argument`。超过 512 字节时返回 `budget_exceeded`。如果它不是已加载的刷怪笼矿车，则返回 `not_found`。由其他区域处理时返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 552 | 1.158 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_cart_spawner_edit(uint64_t ctx, uint64_t cart, const uint8_t* changes_ptr, size_t changes_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | 刷怪笼矿车。 |
| `changes` | `bytes` | 最大 512 字节的未命名 NBT 复合标签。以 short 类型提供 `Delay`、`MinSpawnDelay`、`MaxSpawnDelay`、`SpawnCount`、`MaxNearbyEntities`、`RequiredPlayerRange` 和 `SpawnRange` 中的一项或多项。 |

是则返回 1，否则返回 0。

## live_spawner_reset

立即重置普通刷怪笼。设置延迟，有候选项时抽取下次生成内容，并发送事件 1。不会尝试生成。受保护的更改返回 `conflict`。如果延迟或权重过大而无法抽取，则返回 `bad_argument`。如果区块未加载，或该处没有这种刷怪笼，则返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 553 | 1.158 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_spawner_reset(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |

成功时返回 0。

## live_cart_spawner_reset

立即重置刷怪笼矿车。设置延迟，有候选项时抽取下次生成内容，并发送事件 1。不会尝试生成。受保护的更改返回 `conflict`。如果延迟或权重过大而无法抽取，则返回 `bad_argument`。如果它不是已加载的刷怪笼矿车，则返回 `not_found`。由其他区域处理时返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 554 | 1.158 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_cart_spawner_reset(uint64_t ctx, uint64_t cart);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | 刷怪笼矿车。 |

成功时返回 0。

## live_trial_spawner

按该世界当前的数据包读取试炼刷怪笼的两套规则。如果区块未加载，或该处没有这种刷怪笼，则返回 `not_found`。响应超过 1 MiB 时返回 `budget_exceeded`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 555 | 1.158 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_trial_spawner(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X 坐标。 |
| `y` | `i32` | Y 坐标。 |
| `z` | `i32` | Z 坐标。 |

结果： `bytes`. 最大 1 MiB 的未命名 NBT 复合标签。每种模式给出有效设置、来源和已保存的键（如有）。还包括 `target_cooldown_length`、`required_player_range` 和 `can_spawn`。来源为 `named`、`inline`、`default` 或 `missing`，后续版本可能增加其他来源。

## live_entity_active_item

读取实时实例中上次更新时正在使用的物品。尚未生效的槽位改动不影响本次读取。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 560 | 1.161 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_active_item(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 玩家、有生命的生物或盔甲架。 |

结果： `bytes`. 无名 NBT 复合标签，最多 1 MiB。未使用物品或没有可用物品堆时为空。否则包含 `hand`（Int，0 为主手，1 为副手）、`item`（Compound）、`duration` 和 `remaining`（Int），还可能包含 `block_delay`（Int，仅玩家）。时间以有符号的游戏刻数表示。`remaining` 可以为负。

## live_actor_controls

需要 `live` 权限。读取当前控制输入和碰撞标志。数据不足时省略 `climbing`，不会请求区块。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 561 | 1.161 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_actor_controls(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 玩家、有生命的生物或盔甲架。 |

结果： `bytes`. 无名 NBT 复合标签，最多 1024 字节。`horizontal_collision`、`vertical_collision` 和可选的 `climbing` 均为 Byte（0 或 1）。玩家有 `input_flags`（Int，0–127）。生物和盔甲架有 `body_yaw`、`sideways`、`upward`、`forward`（Float）和 `jumping`（Byte，0 或 1）。

## live_projectile_state

读取实时实例中的弹射物，不会造成命中或触发事件。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 562 | 1.162 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_projectile_state(uint64_t ctx, uint64_t projectile, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | 本地弹射物。 |

结果： [`layout:LiveProjectile`](types.md#liveprojectile). 弹射物类别、所有者、标志和适用字段的快照。

## live_arrow_edit

先验证全部修改，再直接更新箭。发生变化时返回 true，值相同时返回 false。插件随后出错也不会撤销修改。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 563 | 1.162 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_arrow_edit(uint64_t ctx, uint64_t projectile, const uint8_t* patch_ptr, size_t patch_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | 本地的普通箭或光灵箭。 |
| `patch` | [`layout:LiveArrowEdit`](types.md#livearrowedit) | 要修改的字段。命中处理暂停时返回 `conflict`。 |

是则返回 1，否则返回 0。

## live_projectile_can_hit

检查飞行中当前能否命中目标，考虑所有者、载具、队伍、先前接触和龙的身体部位。不会造成命中或授予权限。距离、保护和伤害另行判断。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 564 | 1.162 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_projectile_can_hit(uint64_t ctx, uint64_t projectile, uint64_t target);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | 本地弹射物。 |
| `target` | [`handle:entity`](README.md#handles) | 同一世界中的候选目标实体。 |

是则返回 1，否则返回 0。

## live_objective

读取主记分板上的一个目标，不列出分数。找不到目标时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 565 | 1.163 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_objective(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `objective` | `str` | 目标的名称。 |

结果： `bytes`. 未命名的 NBT 复合标签，包含 `serial`、`criterion`、`title`、`hearts`、`auto_update`、`read_only`、`slots` 和可选的 `format`。类型和上限见 live 实例指南。以后的版本可能新增字段、显示槽和格式。

## live_objective_edit

修改目标的标题、显示方式、自动更新设置或数字格式。发生变化时返回 true。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 566 | 1.163 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_objective_edit(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* changes_ptr, size_t changes_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `objective` | `str` | 目标的名称。 |
| `serial` | `i32` | `live_objective` 在本次服务器运行期间返回的序列号。目标被替换时返回 `conflict`。 |
| `changes` | `bytes` | 未命名的 NBT 复合标签，可包含 `title`、`hearts`、`auto_update`、`format` 和 `clear_format` 中的任意项。 |

是则返回 1，否则返回 0。

## live_score

读取一个条目的分数。没有分数时不会创建。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 567 | 1.163 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_score(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `objective` | `str` | 目标的名称。 |
| `serial` | `i32` | `live_objective` 返回的序列号。 |
| `holder` | `str` | 分数所属条目的准确名称。 |

结果： `bytes`. 分数不存在时返回零字节。否则返回未命名的 NBT 复合标签，包含 `value`、`locked` 和可选的 `label`、`format`。

## live_score_edit

仅在分数值仍匹配时修改分数。发生变化时返回 true。值不符或尝试写入只读值时返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 568 | 1.163 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_score_edit(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, const uint8_t* changes_ptr, size_t changes_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `objective` | `str` | 目标的名称。 |
| `serial` | `i32` | `live_objective` 返回的序列号。 |
| `holder` | `str` | 分数所属条目的准确名称。 |
| `changes` | `bytes` | 未命名的 NBT 复合标签，包含当前值 `expected` 和 `value`、`label`、`clear_label`、`format`、`clear_format` 中的任意项。要创建缺失的分数，请省略 `expected` 并提供 `value`。 |

是则返回 1，否则返回 0。

## live_score_reset

仅在值仍匹配时移除一个分数，只读分数也可以移除。分数不存在时返回 false。值不符时返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 569 | 1.163 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_score_reset(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, int32_t expected);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `objective` | `str` | 目标的名称。 |
| `serial` | `i32` | `live_objective` 返回的序列号。 |
| `holder` | `str` | 分数所属条目的准确名称。 |
| `expected` | `i32` | 要匹配的分数值。锁定状态、标签和数字格式不参与比较。 |

是则返回 1，否则返回 0。

## live_equipment_apply

一次为生物或盔甲架更换装备。世界、UUID、类型及所有涉及的槽位必须仍然匹配。槽位已变化、保护规则拒绝，或某个区域正在处理该实体时返回 `conflict`。实体已不存在或不是所指的实体时返回 `stale_handle`，区块未完全加载时返回 `not_found`，目标是玩家或非生物实体，或物品不适合该槽位时返回 `bad_argument`。返回值表示是否做了改动。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 570 | 1.165 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_equipment_apply(uint64_t ctx, uint64_t entity, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t kind, const uint8_t* changes_ptr, size_t changes_len, uint32_t quiet);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体，不能是玩家的实体。 |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID。 |
| `kind` | [`handle:registry_entry`](README.md#handles) | 实体类型。 |
| `changes` | `bytes` | 包含 1 到 8 个复合标签的 NBT 列表，发送时和读入内存后都不超过 1 MiB，嵌套不超过 64 层，超出时返回 `budget_exceeded`。每个标签都有不重复的 `slot`（整数形式的 `LiveSlot`）以及保存的物品堆 `before` 和 `after`。空槽用空复合标签表示。 |
| `quiet` | `bool` | 不播放此次更换装备的声音。 |

是则返回 1，否则返回 0。

## live_conversion_state

读取本地生物的一种转化状态。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 573 | 1.167 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_conversion_state(uint64_t ctx, uint64_t entity, uint32_t track, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 已加载区块中活着的原版生物。 |
| `track` | `u32` | 1 水，2 细雪，3 治疗僵尸村民，4 僵尸化。 |

结果： [`layout:LiveConversion`](types.md#liveconversion). 当前计时、暴露情况和标志位。

## live_conversion_edit

直接修改本地生物的转化状态。返回状态是否发生变化。生物是否转化仍由正常的游戏刻决定。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 574 | 1.167 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_conversion_edit(uint64_t ctx, uint64_t entity, uint32_t track, const uint8_t* patch_ptr, size_t patch_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 已加载区块中活着的原版生物。 |
| `track` | `u32` | 1 水，2 细雪，3 治疗僵尸村民，4 僵尸化。 |
| `patch` | [`layout:LiveConversionEdit`](types.md#liveconversionedit) | 对这种转化执行的一次经过校验的修改。 |

是则返回 1，否则返回 0。

## live_mob_timer

读取本地生物的一项计时。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 575 | 1.167 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_mob_timer(uint64_t ctx, uint64_t entity, uint32_t timer, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 已加载区块中仍存活的原版生物。 |
| `timer` | `u32` | 1 恼鬼的生存时限，2 末影螨已存活的时间，3 悦灵的复制冷却时间。 |

结果： [`layout:LiveMobTimer`](types.md#livemobtimer). 计时和生物的标志。

## live_mob_timer_set

设置本地生物的一项计时。返回计时是否发生变化。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 576 | 1.167 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_mob_timer_set(uint64_t ctx, uint64_t entity, uint32_t timer, int32_t ticks);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 已加载区块中仍存活的原版生物。 |
| `timer` | `u32` | 1 恼鬼的生存时限，2 末影螨已存活的时间，3 悦灵的复制冷却时间。 |
| `ticks` | `i32` | 刻数不能为负，末影螨最多为 2400 刻。用 -1 取消恼鬼的生存时限或暂停悦灵的冷却计时。 |

是则返回 1，否则返回 0。

## live_creeper_fuse

读取本地苦力怕的引信。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 577 | 1.167 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_creeper_fuse(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 已加载区块中仍存活的原版苦力怕。 |

结果： [`layout:LiveCreeperFuse`](types.md#livecreeperfuse). 当前的引信状态和标志。

## live_creeper_fuse_edit

修改苦力怕的引信。返回是否有变化。下一刻会推进倒计时，若已到期则爆炸。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 578 | 1.167 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_creeper_fuse_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 已加载区块中仍存活的原版苦力怕。 |
| `patch` | [`layout:LiveCreeperEdit`](types.md#livecreeperedit) | 一次经过校验的引信修改。 |

是则返回 1，否则返回 0。

## live_bee_timers

读取本地蜜蜂的计时。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 579 | 1.167 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_bee_timers(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 已加载区块中仍存活的原版蜜蜂。 |

结果： [`layout:LiveBeeTimers`](types.md#livebeetimers). 蜜蜂当前的计数器和标志。

## live_bee_timers_edit

直接修改蜜蜂的计时。返回是否有变化。给予花蜜会将没有花蜜的时间清零。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 580 | 1.167 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_bee_timers_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 已加载区块中仍存活的原版蜜蜂。 |
| `patch` | [`layout:LiveBeeEdit`](types.md#livebeeedit) | 一次经过校验的蜜蜂状态修改。 |

是则返回 1，否则返回 0。

## live_explode_at

引发一次没有来源实体的爆炸。其他插件可以取消爆炸、调整威力或保留部分方块。爆心所在的区块必须已加载。只要发生了爆炸，即使没有波及任何方块或实体，也返回 true。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 581 | 1.168 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_explode_at(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, const uint8_t* damage_ptr, size_t damage_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 中心位置。 |
| `power` | `f32` | 威力范围为 0 至 128，TNT 的威力为 4。 |
| `fire` | `bool` | 是否留下火焰。 |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | 对方块的作用。 |
| `damage` | `str` | 伤害类型的 ID；没有内容则为爆炸自身的类型。 |

是则返回 1，否则返回 0。

## live_storage_slot_move

向某位置上其他插件存储中的单个槽位或储罐放入资源，或从中取出资源，与 Fabric 的 `SlottedStorage.getSlot` 以及 NeoForge 和 Forge 的物品与流体处理器相同。槽位从 0 开始计数，顺序与 `live_storage_read` 对同一面列出的视图相同。其余均与 `live_storage_move` 相同，包括返回的结果。存储不能按槽位访问时返回 `unsupported`，槽位不存在时返回 `0`。使用 `simulate` 时，如果存储所属的插件不应答 `storage_slot_move`，也返回 `unsupported`，包括方块在该面没有这种存储的情况，这一点可用 `live_storage_read` 查明。实际移动没有得到应答时返回 `service_failed`，因为移动可能已经发生，所以请先模拟。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 585 | 1.170 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_storage_slot_move(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, uint32_t slot, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint32_t simulate, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | 面：0 下、1 上、2 北、3 南、4 西、5 东，6 表示不指定。 |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | 存储中存放的内容。 |
| `slot` | `u32` | 槽位或储罐，从 0 开始，按 `live_storage_read` 对该面列出的顺序计数。 |
| `variant` | `bytes` | 资源变体：能量为空；物品或流体为运行时 ID（小端序 `u32`），有组件时后接无名的二进制 NBT 复合标签。 |
| `amount` | `i64` | 最多移动的数量：物品个数、流体 droplet 数或能量单位。 |
| `take` | `bool` | 是否为取出，否则为放入。 |
| `simulate` | `bool` | 是否只报告将会移动的数量。 |

结果： `i64`. 已移动的数量，使用 `simulate` 时为将会移动的数量：物品个数、流体 droplet 数或能量单位。

## live_player_revoke

撤销玩家某个进度的一项条件。返回玩家此前是否已满足该条件。进度给予的奖励保留不变。ID 格式无效时返回 `bad_argument`，进度或条件不存在时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 589 | 1.171 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_player_revoke(uint64_t ctx, uint64_t player, const uint8_t* advancement_ptr, size_t advancement_len, const uint8_t* criterion_ptr, size_t criterion_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `advancement` | `str` | 进度的 ID。 |
| `criterion` | `str` | 条件；没有内容则为全部。 |

是则返回 1，否则返回 0。

## live_scoreboard_names

按游戏顺序列出主记分板上的名称。请在一次调用中读完所有页。类型未知时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 590 | 1.171 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_scoreboard_names(uint64_t ctx, uint32_t kind, uint32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `kind` | `u32` | 1 为目标，2 为队伍，3 为记分板保存其分数的条目。 |
| `offset` | `u32` | 要跳过的名称数。从 0 开始，每次加上该页的长度。 |

结果： `bytes`. 一个无名 NBT 字符串列表，最多 4,096 项，总大小不超过 1 MiB。到达末尾时为零字节。

## live_display_slot

在显示位置显示一个目标，或清空该位置。位置发生变化时返回 true。位置未知时返回 `bad_argument`，目标不存在时返回 `not_found`，目标已被替换时返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 591 | 1.171 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_display_slot(uint64_t ctx, const uint8_t* slot_ptr, size_t slot_len, const uint8_t* objective_ptr, size_t objective_len, int32_t serial);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `slot` | `str` | `list`、`sidebar`、`below_name`，或 `sidebar.team.` 加队伍颜色，例如 `sidebar.team.red`。 |
| `objective` | `str` | 目标的名称；传入空字符串可清空该位置。 |
| `serial` | `i32` | `live_objective` 返回的序列号；名称为空时为 0。 |

是则返回 1，否则返回 0。

## live_objective_remove

移除一个目标及其分数，并将它从所有显示位置移除。目标不存在时返回 `not_found`，已被替换时返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 592 | 1.171 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_objective_remove(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `objective` | `str` | 目标的名称。 |
| `serial` | `i32` | `live_objective` 返回的序列号。 |

成功时返回 0。

## live_team_page

读取队伍成员的一页，超出 `live_team_members` 限制的队伍也可以读取。队伍不存在时返回 `not_found`，序列号不同时返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 593 | 1.171 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_team_page(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, uint32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 准确的队名，不能为空。UTF-8 编码超过 128 字节时返回 `budget_exceeded`。 |
| `serial` | `i32` | 快照中的正整数序列号，仅在服务器本次运行期间有效。 |
| `offset` | `u32` | 要跳过的名称数。从 0 开始，每次加上该页的长度。 |

结果： `bytes`. 一个无名 NBT 字符串列表，最多 4,096 项，总大小不超过 1 MiB。到达末尾时为零字节。

## live_entry_reset

从主记分板移除一个条目及其所有分数，包括只读分数。记分板中原有该条目时返回 true。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 594 | 1.171 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entry_reset(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `holder` | `str` | 分数所属条目的准确名称。 |

是则返回 1，否则返回 0。

## live_item_storage_read

其他插件的物品所含的内容，例如随身携带的储罐或电池，与 Fabric 的 `ItemStorage.ITEM` 等以及 NeoForge 和 Forge 的物品能力读取的内容相同。物品的定义带有 `storage: 1b`，由其插件的实例应答 `item_storage_read`。应答和失败情况与 `live_storage_read` 相同：原版物品、插件自己的物品以及没有此类存储的物品返回 `not_found`。物品堆不是恰好一个物品时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 595 | 1.172 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_item_storage_read(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `stack` | `bytes` | 只有一个物品的物品堆。 |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | 存储中存放的内容。 |

结果： `bytes`. 各视图，与 `live_storage_read` 给出的相同。

## live_item_storage_move

向其他插件的物品放入资源或从中取出资源后，它会变成什么。**调用本身不改变任何内容**：它给出将会移动的数量和变化后的物品堆，由插件用它替换原来的物品堆；如果丢弃它，就等于什么都没有发生。因此没有 `simulate`。物品的定义带有 `storage: 1b`，由其插件的实例应答 `item_storage_move`。失败情况与 `live_storage_move` 相同，但不会返回 `conflict`；其插件不作应答时返回 `not_found`；物品堆不是恰好一个物品时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 596 | 1.172 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_item_storage_move(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t kind, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `stack` | `bytes` | 只有一个物品的物品堆。 |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | 存储中存放的内容。 |
| `variant` | `bytes` | 资源变体：能量为空；物品或流体为运行时 ID（小端序 `u32`），有组件时后接无名的二进制 NBT 复合标签。 |
| `amount` | `i64` | 最多移动的数量：物品个数、流体 droplet 数或能量单位。 |
| `take` | `bool` | 是否为取出，否则为放入。 |

结果： `bytes`. 数量（小端序 `i64`），然后是变化后的物品堆，为空时没有内容。

## live_mob_link

读取与生物相关联的实体。没有关联或对方已不存在时返回 `not_found`，生物没有此类关联时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 597 | 1.175 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_mob_link(uint64_t ctx, uint64_t entity, uint32_t link, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 已加载区块中仍存活的生物。 |
| `link` | [`enum:LiveMobLink`](types.md#livemoblink) | 哪一种关联。 |

结果： [`handle:entity`](README.md#handles). 另一个实体。

## live_mob_link_set

更改与生物相关联的实体。青蛙的舌头可以瞄准它所在世界中的任何其他实体。羊驼会离开原来的商队，跟到另一只尚无羊驼跟随的羊驼后面。那只羊驼已有跟随者，或其他插件保护着会因此改变的羊驼时，返回 `conflict`。对方已经排在这只羊驼后面时返回 `bad_argument`。唤魔者的法术只接受存活的绵羊，凋灵的头颅接受存活的生物或玩家。只能读取的关联返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 598 | 1.175 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_mob_link_set(uint64_t ctx, uint64_t entity, uint32_t link, uint64_t other);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 已加载区块中仍存活的生物。 |
| `link` | [`enum:LiveMobLink`](types.md#livemoblink) | 哪一种关联。 |
| `other` | [`handle:entity`](README.md#handles) | 另一个实体；0 表示没有。 可以是空句柄。 |

成功时返回 0。

## live_mob_spot

读取生物记住的一个方块。没有记住时返回 `not_found`，从不记住此类方块的生物返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 599 | 1.175 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_mob_spot(uint64_t ctx, uint64_t entity, uint32_t spot, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 已加载区块中仍存活的生物。 |
| `spot` | [`enum:LiveMobSpot`](types.md#livemobspot) | 哪一个。 |

结果： [`layout:BlockPos`](types.md#blockpos). 方块的位置。

## live_mob_spot_set

更改生物记住的一个方块。悦灵会随着距离不到 10 格的唱片机开始跳舞。其他方块返回 `bad_argument`，禁用 AI 或处于恐慌中的悦灵返回 `conflict`。清除它的唱片机会让它停下。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 600 | 1.175 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_mob_spot_set(uint64_t ctx, uint64_t entity, uint32_t spot, const uint8_t* pos_ptr, size_t pos_len, uint32_t present);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 已加载区块中仍存活的生物。 |
| `spot` | [`enum:LiveMobSpot`](types.md#livemobspot) | 哪一个。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 生物所在世界中的方块。 |
| `present` | `bool` | 为 true 时使用 `pos`，为 false 时清除。 |

成功时返回 0。

## live_raids

读取某个世界中的袭击。自身刻正在运行的袭击不包括在内。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 601 | 1.175 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_raids(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |

结果： [`layouts:LiveRaid`](types.md#liveraid). 袭击。

## live_raid_heroes

读取谁在袭击中战斗过，并会在玩家获胜时成为英雄。`live_raids` 未给出的袭击返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 602 | 1.175 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_raid_heroes(uint64_t ctx, uint64_t world, int32_t raid, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 袭击所在的世界。 |
| `raid` | `i32` | 袭击 ID。 |

结果： [`layouts:Uuid`](types.md#uuid). 玩家。

## live_raid_set

更改袭击的袭击之兆等级或波数。`live_raids` 未给出的袭击返回 `not_found`，不允许的数值返回 `bad_argument`。袭击已经结束、额外一波出现后等级低于 2，或其他插件保护其中心时返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 603 | 1.175 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_raid_set(uint64_t ctx, uint64_t world, int32_t raid, uint32_t what, int32_t value);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 袭击所在的世界。 |
| `raid` | `i32` | 袭击 ID。 |
| `what` | [`enum:LiveRaidCount`](types.md#liveraidcount) | 哪一项。 |
| `value` | `i32` | 新的数值。 |

成功时返回 0。

## live_player_mining

用当前选中的物品测试玩家所在世界的方块。如果区块尚未完全加载，则返回 `not_found`。不会开始挖掘。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.177 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_player_mining(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `x` | `i32` | 方块的 X 坐标。 |
| `y` | `i32` | 方块的 Y 坐标。 |
| `z` | `i32` | 方块的 Z 坐标。 |

结果： [`layout:MiningPreview`](types.md#miningpreview). 工具规则以及计入玩家当前属性和效果后的挖掘速度。

## live_station_preview

用传入的物品堆匹配当前配方，不打开菜单、不改动物品、不发放经验，也不调用插件。没有匹配的配方时返回空列表。匹配到配方也可能没有产物，例如重复应用同一种盔甲纹饰。请求和响应各限 1 MiB，最多匹配 256 个配方。预览超出限制时返回 `budget_exceeded`，不返回部分列表。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.177 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_station_preview(uint64_t ctx, uint64_t world, uint32_t station, const uint8_t* inputs_ptr, size_t inputs_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |
| `station` | [`enum:RecipeStation`](types.md#recipestation) | 要尝试的工作站。 |
| `inputs` | `bytes` | 烹饪或切石时，传入一个 Live 格式的物品堆。酿造时，先传入瓶子，再传入酿造原料。锻造时，依次传入模板、基础物品和附加材料。只有模板和附加材料可以为空。每个物品堆前都要加上以小端序 `u32` 表示的字节长度。 |

结果： `bytes`. 先给出匹配的配方数量，再依次给出每个配方的 UTF-8 编码 ID、无名 NBT 复合标签和按配方生成的 Live 格式物品堆（没有产物时为空）。每个字段前都有其字节长度。所有长度和配方数量均为小端序 `u32`。复合标签包含 `type`、配方声明的 `ingredient` 或锻造配方中存在的输入项 `template`、`base`、`addition`，以及 `result` 或 `pattern`。酿造配方用 `input`、`reagent` 和 `output` 取代锻造或烹饪的专用字段。烹饪配方还包含以游戏刻为单位的 `cookingtime` 和浮点数 `experience`。请忽略列表之后的所有字段。

## live_entity_recovery

立即读取扎在身上的弹射物和连续受击保护。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 623 | 1.177 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_recovery(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 已加载的玩家、生物或盔甲架。 |

结果： [`layout:LivingRecovery`](types.md#livingrecovery). 当前数量、计时和伤害阈值。

## live_entity_recovery_edit

立即更新恢复状态，不会造成命中、中毒或生成弹射物。有变化时返回 true。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 624 | 1.177 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_entity_recovery_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 已加载的玩家、生物或盔甲架。 |
| `patch` | [`layout:RecoveryPatch`](types.md#recoverypatch) | 要修改的字段。 |

是则返回 1，否则返回 0。

## live_hook_state

在 live 实例中读取鱼钩，包含此前所做的 live 修改。不抽取随机数，也不查看任何方块。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 627 | 1.177 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_hook_state(uint64_t ctx, uint64_t hook, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | 本地的鱼钩。已不存在时返回 `stale_handle`，由其他区域处理时返回 `out_of_region`，传入其他实体时返回 `bad_argument`。 |

结果： [`layout:FishingHook`](types.md#fishinghook). 鱼钩当前的状态。

## live_hook_timer_set

如果浮在水中的鱼钩仍处于插件读取时的倒计时，则修改该倒计时。剩余刻数已经相同时返回 false。鱼钩自身的各刻会从新的值继续。此调用不抽取随机数，也不发出进度通知。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 628 | 1.177 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_hook_timer_set(uint64_t ctx, uint64_t hook, uint32_t timer, int32_t expected, int32_t ticks);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | 钓鱼玩家当前仍能用来钓鱼的抛竿，必须位于已加载的区块中。抛竿已不存在或不再属于该玩家时返回 `stale_handle`，由其他区域处理时返回 `out_of_region`，区块未加载时返回 `not_found`，传入其他实体时返回 `bad_argument`。受保护、没有钓鱼竿、鱼线超过最大长度，或鱼钩的一刻尚未处理完时返回 `conflict`。 |
| `timer` | [`enum:FishingHookTimer`](types.md#fishinghooktimer) | 正在进行的倒计时。`none` 返回 `bad_argument`。 |
| `expected` | `i32` | 它剩余的刻数。如果进行的是另一个倒计时或剩余刻数不同，则返回 `conflict`。 |
| `ticks` | `i32` | 要设为的剩余刻数：`wait` 至少为 1，`approach` 为 1 到 80，`bite` 为 1 到 `expected`。 |

是则返回 1，否则返回 0。

## live_hook_restart

结束浮在水中的鱼钩正在进行的倒计时，连同靠近或咬钩，并用鱼钩自身的随机数从这次抛竿的范围中抽取新的等待时间，如果饵钓有效则减去钓鱼竿的 `lure`。结果为零或更小时没有倒计时在进行，鱼钩下一次处于水中的刻会重新抽取。不会报告错过咬钩。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 629 | 1.177 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_hook_restart(uint64_t ctx, uint64_t hook, uint32_t timer, int32_t expected);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | 当前的抛竿，规则与 `live_hook_timer_set` 相同。 |
| `timer` | [`enum:FishingHookTimer`](types.md#fishinghooktimer) | 正在进行的倒计时，或 `none`。 |
| `expected` | `i32` | 它剩余的刻数，`none` 时为 0。如果已发生变化，则返回 `conflict`。 |

成功时返回 0。

## live_hook_edit

选择一次抛竿在鱼线收回之前，之后的等待时间和靠近时间从什么范围抽取。修改任何内容前会先检查整个修改。没有变化时返回 false。正在进行的倒计时会继续，此调用不抽取随机数。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 630 | 1.177 | live | `live` | `live` | 不绑定协议版本 |

```c
int32_t calcite_v1_live_hook_edit(uint64_t ctx, uint64_t hook, const uint8_t* patch_ptr, size_t patch_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | 当前的抛竿，规则与 `live_hook_timer_set` 相同。鱼钩也可以在飞行中或钩住了实体。 |
| `patch` | [`layout:LiveHookEdit`](types.md#livehookedit) | 要修改的设置。超出限制的值返回 `bad_argument`。 |

是则返回 1，否则返回 0。
