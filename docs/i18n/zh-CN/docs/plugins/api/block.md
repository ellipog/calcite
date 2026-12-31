---
title: 方块和区块
description: 逐个或批量读取和设置方块，更改箱子等方块实体，并像玩家一样破坏方块。
---

# 方块和区块

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

单个、方框批量及区块区段的方块状态，以及方块实体 NBT。

## block_get

读取当前位置在调用执行时的方块状态。在 `mob_ai` 的 `sense` 中，读取本刻任何实体移动前的状态；在 `act` 中，读取生物轮次开始时的状态，含之前轮次的改动；在 `goal` 中，读取该生物轮次执行到此处的状态；在 `combat` 中，读取命中时的状态。`block_set` 和 `blocks_write` 的写入要到发起调用的步骤结束才生效。世界上方或下方与原版一样是 `minecraft:void_air`。其他世界或调用区域外的位置返回 `out_of_region`，区块未完全加载返回 `not_found`，权限提供程序调用中返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 58 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 本区域内的位置。 |

结果： `u32`. 运行时方块状态 ID。

## block_set

像原版的 `setBlock` 一样，用 `flags` 设置指定位置的方块状态。写入在发起调用的步骤结束时生效，且调用必须成功；若返回错误、异常终止或超时，不会设置任何方块。同一步骤按调用顺序写入，因此调用本身及该步骤中后续处理程序都读不到改动。其他世界或调用区域外的位置返回 `out_of_region`；超出世界高度、无效状态或未知标志返回 `bad_argument`；区块未完全加载返回 `not_found`；一次调用（含其服务）超过 32,768 个方块（在 `server` 作用域中为 262,144 个）返回 `budget_exceeded`；在 `mob_ai`、`combat`、`block_rules` 或权限提供程序调用中返回 `wrong_phase`。如果其他插件的区域框（`world_guards_set`）拒绝该更改，方块保持原样。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 59 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_set(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 本区域内的位置。 |
| `state` | `u32` | 运行时方块状态 ID。 |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | 应用方式。 |

成功时返回 0。

## blocks_read

一次调用读取方框中的所有方块状态，每个方块的读取规则同 `block_get`。方框最多包含 4,096 个方块，例如 16 × 16 × 16 的立方体。体积超限或某边坐标顺序颠倒时返回 `bad_argument`。其他世界或方框占用的区块超出区域时返回 `out_of_region`；若任何区块未完全加载，则不读取任何数据并返回 `not_found`；在权限提供程序调用中返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 60 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_blocks_read(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `box` | [`layout:BlockBox`](types.md#blockbox) | 本区域内的方框。 |

结果： `bytes`. 每个方块的状态是一个小端序 `u32`，依次按 Y、Z、X 顺序排列。

## blocks_write

一次调用按 Y、Z、X 顺序设置方框中的所有方块状态，每个方块的规则同 `block_set`。与 `blocks_read` 一样，方框最多包含 4,096 个方块；若超限、某边端点颠倒，或状态数据并非每方块 4 字节，返回 `bad_argument`。任何方块若会被 `block_set` 拒绝，则整个方框不做任何更改。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 61 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_blocks_write(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, const uint8_t* states_ptr, size_t states_len, uint32_t flags);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `box` | [`layout:BlockBox`](types.md#blockbox) | 本区域内的方框。 |
| `states` | `bytes` | 每个方块的状态是一个小端序 `u32`，依次按 Y、Z、X 顺序排列。 |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | 应用方式。 |

成功时返回 0。

## block_entity_nbt_read

方块实体的 NBT，与 `/data get block` 显示的一致。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 62 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_entity_nbt_read(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 本区域内的位置。 |

结果： `bytes`. NBT 复合标签。

## block_entity_nbt_merge

像 `/data merge block` 一样将 NBT 合并到方块实体，并同步到客户端。没有 `console` 时，对命令方块、讲台、告示牌、悬挂式告示牌、刷怪笼和试炼刷怪笼返回 `denied`，因为原版只允许管理员设置它们的数据。超过 1 MiB 时返回 `budget_exceeded`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 63 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_entity_nbt_merge(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 本区域内的位置。 |
| `nbt` | `bytes` | 要合并的 NBT 复合标签。 |

成功时返回 0。

## chunk_section_read

区块整个区段的方块状态和生物群系。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 64 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_chunk_section_read(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `chunk_x` | `i32` | 本区域内的区块 X 坐标。 |
| `section_y` | `i32` | 区段的 Y 索引。 |
| `chunk_z` | `i32` | 本区域内的区块 Z 坐标。 |

结果： [`layout:ChunkSection`](types.md#chunksection). 区段。

## chunk_section_write

替换区块整个区段的方块状态和生物群系，重新计算光照并将区段发给客户端。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 65 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_chunk_section_write(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, const uint8_t* section_ptr, size_t section_len, uint32_t flags);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `chunk_x` | `i32` | 本区域内的区块 X 坐标。 |
| `section_y` | `i32` | 区段的 Y 索引。 |
| `chunk_z` | `i32` | 本区域内的区块 Z 坐标。 |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | 新内容。 |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | 应用方式。 |

成功时返回 0。

## chunk_at

按区块坐标获取区块，用于区块数据和区块任务。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 66 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_chunk_at(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `chunk_x` | `i32` | 本区域内的区块 X 坐标。 |
| `chunk_z` | `i32` | 本区域内的区块 Z 坐标。 |

结果： [`handle:chunk`](README.md#handles). 区块。

## chunk_nbt_read

在临时缓冲区中返回未压缩的 Anvil 文件格式区块 NBT。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 67 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_chunk_nbt_read(uint64_t ctx, uint64_t chunk, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | 本区域内的区块。 |

结果： [`handle:scratch`](README.md#handles). 持有 NBT 复合标签的缓冲区。

## container_set_loot_table

为本区域内已加载的容器方块设置尚未抽取的战利品表和种子。调用成功后，按方块写入顺序更新方块实体数据，替换原有物品。首次访问容器时按常规方式生成战利品。也可以在同一次调用中先用 `block_set` 放置容器。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 165 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_container_set_loot_table(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* table_ptr, size_t table_len, int64_t seed);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 本区域所在的世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 可生成战利品的容器方块的位置。 |
| `table` | `str` | 战利品表的资源 ID。省略命名空间时使用 `minecraft`。 |
| `seed` | `i64` | 种子。设为零时使用常规随机源。 |

成功时返回 0。

## try_break_as_player

将一个方块加入队列，留待之后的游戏刻处理。请先订阅 `player_mined` 和 `player_break_result`。玩家在生存模式下最近一次成功的直接挖掘可授权最多 200 个游戏刻内的请求。服务器会在挖掘前重新检查在线玩家、世界、区域、触及距离、方块和工具。被拒绝的请求不会挖掘方块。拥有 `mine_from_origin` 时，也可以选择正常触及范围外与最初采掘位置的三维距离不超过 16 格，或不超过管理员为该插件设置的距离的目标。后续采掘不会移动中心或延长期限。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 205 | 1.2 | region, server, live | `mine_as_player` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_try_break_as_player(uint64_t ctx, uint64_t player, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t expected, int64_t origin, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 挖掘原方块的玩家。 |
| `world` | [`handle:world`](README.md#handles) | 该玩家所在的世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 本区域中的目标位置。 |
| `expected` | `u32` | 预期目标位置上的确切运行时方块状态。 |
| `origin` | `i64` | 来自直接挖掘的 `player_mined` 事件的原始操作编号。 |

结果： `i64`. 插件内的请求编号。只有 `player_break_result` 能确认方块是否已被挖掘。

## terrain_block_get

读取已发布世界中完整区块的一个方块，即使目标不在调用者的区域内。区块尚不完整时返回 `pending`。不会加载地形。X 和 Z 必须在世界边界内，Y 必须在建造高度范围内。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 224 | 1.5 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_terrain_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 目标世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 方块位置。 |

结果： `u32`. 方块状态的运行时 ID。

## blocks_transform

先镜像再旋转长方体区域内的方块状态。位置和状态遵循原版结构放置规则，而原版没有上下颠倒。翻转时，对于上下两种形式都有的方块，其状态会互换顶部与底部、地面与天花板、朝上与朝下，其他方块保持不变。插件的方块按其定义旋转，否则保持不变。此操作不会读写世界中的方块。缓冲区不含方块实体数据或实体。无法访问区域当前的注册表时返回 `wrong_phase`。范围、缓冲区长度、状态 ID、镜像或旋转参数无效时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 239 | 1.6 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_blocks_transform(uint64_t ctx, const uint8_t* box_ptr, size_t box_len, const uint8_t* states_ptr, size_t states_len, uint32_t mirror, uint32_t rotation, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `box` | [`layout:BlockBox`](types.md#blockbox) | 只使用各边长度，包含两端，最多 4,096 个方块。 |
| `states` | `bytes` | `blocks_read` 返回的字节，按 Y、Z、X 的顺序排列，每个方块用一个小端序 `u32` 表示。 |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | 首先应用的镜像。 |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | 镜像后应用的旋转。 |

结果： `bytes`. 与 `blocks_write` 格式相同，从变换后各坐标最小的角开始。旋转 90° 时交换 X 和 Z 轴的长度。Y 轴长度不变。

## break_blocks_as_player

玩家在生存模式下直接挖掘成功后，按顺序将 1 至 1024 个不同的方块加入队列。请订阅 `player_mined`。服务器在入队前验证整个列表，执行时再逐个检查。父方块挖掘失败会阻止所有后代方块的挖掘。请查询 `break_batch_result`，无需等待 `player_break_result`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 244 | 1.6 | region, server, live | `mine_as_player` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_break_blocks_as_player(uint64_t ctx, uint64_t player, uint64_t world, int64_t origin, const uint8_t* targets_ptr, size_t targets_len, int32_t reserve, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 挖掘原方块的玩家。 |
| `world` | [`handle:world`](README.md#handles) | 该玩家所在的世界。 |
| `origin` | `i64` | 来自直接挖掘的 `player_mined` 事件的原始操作编号。 |
| `targets` | `bytes` | 连续排列的 20 字节小端记录，依次包含 `x:i32`、`y:i32`、`z:i32`、`expected:u32`（精确的运行时状态）和 `parent:u32`。独立的目标填零，否则填写先前与目标共面、共边或共顶点的方块序号，从 1 开始。 |
| `reserve` | `i32` | 工具须保留的最低耐久度。零表示正常损耗。负值无效。 |

结果： `i64`. 当前插件实例的票据。入队成功不代表挖掘成功。

## break_batch_result

从下一刻起，按顺序读取最多 64 条已确定的结果。每次按实际返回的条数前进，直到达到总数 `count`。票据在全部处理完毕后保留 200 刻。未知、已过期、属于其他实例或重载前的票据会返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 245 | 1.6 | region, global, server, live | `mine_as_player` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_break_batch_result(uint64_t ctx, int64_t ticket, int32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `ticket` | `i64` | `break_blocks_as_player` 返回的票据。 |
| `offset` | `i32` | 起始索引从零开始。负值或超过 `count` 的值返回 `bad_argument`。若有效索引大于或等于已确定的结果数，则返回空页。 |

结果： `bytes`. 未命名的 NBT 复合标签，包含 `origin:Long`、`count:Int`、`offset:Int` 和 `results:List<Compound>`。每条结果包含 `pos:IntArray`、`op:Long` 和 `reason:String`。除 `player_break_result` 的原因外，还包括父方块挖掘失败时的 `blocked` 和保留最低耐久度时的 `tool_reserve`。

## block_decay_leaves

为距离为 7 的非持久树叶安排一次自然刻。检查、预算和顺序与 `block_set` 相同。成功仅表示请求入队。执行时跳过状态已变的位置、其他方块、有支撑或持久的树叶以及受保护的位置。遵循正常的刻和掉落规则。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 277 | 1.19 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_decay_leaves(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 本区域内的位置。 |
| `state` | `u32` | 运行时方块状态 ID。 |

成功时返回 0。

## block_info

获取原版或插件方块状态的性质：所属方块、硬度、光照、流体、燃烧特性等。不需要世界，且服务器运行期间同一状态的结果始终相同。数字不是方块状态时返回 `bad_argument`；加载期间自定义方块尚未齐全，返回 `wrong_phase`；存储调用以及世界生成提供者的 `init` 和 `shutdown` 中同样如此。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 435 | 1.39 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_info(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `state` | `u32` | 运行时方块状态 ID。 |

结果： [`layout:BlockInfo`](types.md#blockinfo). 该状态的信息。

## block_shape

获取组成方块状态形状的框，不针对特定实体，也不含随位置产生的偏移。在世界中可能有所不同：花、竹子、滴水石锥等少数方块会稍微偏离中心，脚手架和细雪取决于查询者，打开的潜影盒和移动中的活塞取决于其方块实体。数字不是方块状态或 `BlockShapeKind` 时返回 `bad_argument`；`block_info` 返回 `wrong_phase` 的情况下也返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 436 | 1.39 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_shape(uint64_t ctx, uint32_t state, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `state` | `u32` | 运行时方块状态 ID。 |
| `kind` | [`enum:BlockShapeKind`](types.md#blockshapekind) | 哪种形状。 |

结果： `bytes`. 每个框 48 字节：依次为最小角的 X、Y、Z 和最大角的 X、Y、Z，均为小端序 `f64`，以方块为单位，从方块的最小角算起。形状为空时不返回任何内容。框可能超出方块，例如栅栏的碰撞箱。

## block_fluid_current

根据周围四列中已生效的方块，计算某个状态的流体在该处流向哪边。同一次调用中先前放置的方块不计入。结果只是方向，不表示推力的大小。状态或高度无效时返回 `bad_argument`，跨越区域边界时返回 `out_of_region`，相邻区块未加载或正在卸载时返回 `not_found`，在提供者的调用或权限检查中返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 497 | 1.119 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_fluid_current(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 中心方块及其东南西北四个相邻方块必须位于本区域已加载的区块中。 |
| `state` | `u32` | 要在中心位置测试的运行时状态 ID。 |

结果： [`layout:Vec3`](types.md#vec3). 单位向量。方块没有流体或流体静止时返回零向量。

## block_poi

此方块状态对应的兴趣点。调用条件与 `block_info` 相同，不读取区块。有效状态没有兴趣点时返回 `not_found`，状态无效时返回 `bad_argument`，加载期间或缺少注册表时返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 498 | 1.120 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_poi(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `state` | `u32` | 运行时方块状态 ID。 |

结果： `bytes`. 未命名的 NBT 复合标签，包含 `type`（带命名空间的字符串）、`max_tickets`（Int，该类型的容量）和 `valid_range`（Int，生物到达该点所需接近的距离，单位为方块）。以后的版本可能会增加键，以及你不认识的类型。

## chunk_structure_starts

按保存顺序复制完全加载的区块自身索引中的结构起点。跳过没有部件包围盒的起点，不沿引用查找，也不加载区块。区块不再完全加载时返回 `not_found`，超过 65536 字节时返回 `budget_exceeded`，不返回部分结果。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 516 | 1.141 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_chunk_structure_starts(uint64_t ctx, uint64_t chunk, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | 通过 `chunk_at` 或当前 `chunk_load` 事件取得的本区域区块。 |

结果： `bytes`. 区块的 X 和 Z 坐标以小端序的 `i32` 存储，随后是结构起点记录，直至数据末尾。每个起点和每个部件都以 `u32` 类型的有效载荷长度开头，长度不含长度字段本身。每个起点依次包含 UTF-8 编码的 ID 长度（`u32`）、引用计数（`i32`）、部件数量（`u32`）、ID 和按保存顺序排列的部件。每个部件依次包含 UTF-8 编码的类型名称长度（`u32`）、包含边界的 `BlockBox` 和类型名称。类型未知时名称为空。跳过每条记录末尾的剩余字节。

## block_conditions

读取已完整加载的区块，不会加载或生成地形。超出建筑高度范围时返回 `bad_argument`，缺少方块、生物群系或气候数据时返回 `not_found`，超出调用方所在区域时返回 `out_of_region`。如果服务器调用能看到待生效的方块写入，则返回 `conflict`。权限判定和 `mob_ai` 调用会收到 `wrong_phase`，无法访问世界的调用会收到 `unsupported`。世界句柄无效时返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 522 | 1.144 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_conditions(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 要读取的世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 方块在该世界中的位置。 |

结果： [`layout:BlockConditions`](types.md#blockconditions). 此方块的状态与环境。

## block_traits

`block_info` 没有给出的方块状态信息：声音、各面还能支撑什么，以及方块对活塞的要求。不读取任何世界。声音由服务器启动时加载的数据包决定。数字不是方块状态时返回 `bad_argument`；在 `block_info` 不可用的阶段或数据包读取之前返回 `wrong_phase`。各面的支撑判定只考虑形状。`unstable_bottom_center` 等放置规则仍然适用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 604 | 1.176 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_traits(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `state` | `u32` | 运行时方块状态 ID。 |

结果： `bytes`. 无名称的 NBT 复合标签。`push` 是方块对活塞的要求：`push_pull`、`push`、`popped`、`immoveable` 或 `ignore_entity`。`BlockInfo.push` 是活塞随后的实际作用。如果方块能遮挡相邻方块的面，`occludes`（Byte）为 1。`center` 和 `rigid`（Int）分别标出能支撑灯笼和铁轨的面，每面一位，编号与 `BlockInfo.sturdy` 相同。`sounds` 是它的声音组，写法与数据包中相同。`sound_set` 是该组的键，游戏的静音组没有此项。以后的版本可能会增加键和未知的反应。

## block_shape_at

方块状态的形状在某位置的各个框，不针对特定实体。花和竹子会偏离中心，潜影盒的开启程度与该处的潜影盒相同，移动中的活塞位于其方块实体所示的位置。无论该处是什么方块，都可以试用任何状态。从不加载区块。状态、种类或高度不存在时返回 `bad_argument`，区块未完全加载或正在卸载时返回 `not_found`，超出调用方所在区域时返回 `out_of_region`，在权限判定或 `mob_ai` 调用中返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 605 | 1.176 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_shape_at(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 该世界中的位置。 |
| `state` | `u32` | 运行时方块状态 ID，例如 `block_get` 返回的 ID。 |
| `kind` | [`enum:BlockShapeKind`](types.md#blockshapekind) | 哪种形状。 |

结果： `bytes`. 与 `block_shape` 格式相同的框，以方块为单位，从方块的最小角算起。形状为空时不返回任何内容。

## block_ray

线段与某一位置的方块相交的情况，不管它还经过哪里。中间的方块不会阻挡它。如果同时命中方块及其流体，则两者都返回，较近的在前，距离相同时方块在前。从不加载区块。点或高度在世界之外时返回 `bad_argument`，本次服务器调用在该处的方块更改尚未生效时返回 `conflict`，其他错误与 `block_shape_at` 相同。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 606 | 1.176 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_ray(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 要检查的那个方块。 |
| `from` | [`layout:Vec3`](types.md#vec3) | 线段的起点。 |
| `to` | [`layout:Vec3`](types.md#vec3) | 线段的终点。 |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | 使用方块的哪种形状。 |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | 计入哪些流体。 |

结果： [`layouts:LiveRayHit`](types.md#liverayhit). 每次相交对应一个 `LiveRayHit`。没有命中或线段没有长度时返回空列表。

## block_signals

某位置的红石信号。红石粉的指向取决于周围的方块，因此 3 格内的所有区块都必须完全加载且不在卸载中，在区域调用中还必须属于该区域，否则返回 `not_found` 或 `out_of_region`，绝不猜测。同一次调用中尚未生效的更改还不算在内。如果插件的 `block_rules` 决定此方块或 2 格以内某个方块的能量，则返回 `conflict`；服务器不了解某个方块的信号时返回 `unsupported`；高度在世界之外时返回 `bad_argument`；在权限判定或 `mob_ai` 调用中返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 607 | 1.176 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_signals(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 该世界中的位置。 |

结果： [`layout:BlockSignals`](types.md#blocksignals). 六个面上的信号。

## block_check

方块状态能否留在某位置，以及是否会使那里的实体窒息。不放置任何方块。1 格内的所有区块都必须完全加载，在区域调用中还必须属于该区域。同一次调用中尚未生效的更改还不算在内。服务器不了解某个方块的规则时返回 `unsupported`，其他错误与 `block_shape_at` 相同。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 608 | 1.176 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_check(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 该世界中的位置。 |
| `state` | `u32` | 要试用的方块状态的运行时 ID。 |

结果： `u32`. `BlockCheck` 的位。

## block_look

方块的生物群系、光照、红石信号和气候，以及某个状态能否留在那里。读取的是调用执行时的世界，因此不含该调用自己对方块所做的改动。无法读取方块时返回与 `block_get` 相同的值，世界上方和下方也是如此。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1582 | 1.900 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 本区域内的位置。 |
| `state` | `u32` | `stands` 所指的状态。 |

结果： [`layout:BlockLook`](types.md#blocklook). 方块的情况。

## block_act

像游戏那样对方块做某件事，在发起调用的步骤结束时执行，与该调用设置的方块按顺序进行。返回值与 `block_set` 相同，对此处没有的内容返回 `bad_argument`。没有 `console` 时，`data` 对与 `block_entity_nbt_merge` 相同的方块返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1583 | 1.900 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_act(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* act_ptr, size_t act_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 本区域内的位置。 |
| `act` | `bytes` | 一个 NBT compound，其中 `act` 说明做什么。`break` 用物品 `tool`（可省略）破坏方块，并留下它所含的流体：`drop` 为 1 时按该工具掉落物品，`effect` 为 1 时有粒子和声音，`experience` 为 1 时掉落经验。`drops` 和 `contents`（可省略）是物品列表，分别代替方块的掉落物和其中所装的物品落下，供已将其告知自身处理程序的插件使用。`drop_data` 和 `contents_data` 是赋予每个物品的数据，与 `block_break` 的 `drop_data` 相同。若破坏时方块已变成别的方块，或所装物品有变，则四者均被忽略。`meal` 对 `face` 面使用骨粉：0 下、1 上、2 北、3 南、4 西、5 东。`tick`、`random_tick` 和 `fluid_tick` 使其进行一次刻。`data` 用 `data` 中的全部数据替换方块实体现有的数据。`event` 在该处显示世界事件 `event`，并以 `data` 或音乐唱片 `record` 的曲目作为其数据。`biome` 把它设为注册表条目为 `biome` 的生物群系。`work` 按 `what` 让方块做它本来的事：`ring` 从 `face` 面敲响钟，`play` 和 `stop` 开始和停止唱片机里的唱片，`eject` 把它弹出，`bloom` 让幽匿催发体从位置 `at`（x、y、z 的 int 数组）蔓延 `charge` 份幽匿，最多 32000，`shriek` 让幽匿尖啸体警告玩家 `by`，`wobble` 让饰纹陶罐像放入物品时那样晃动，`face` 为 1 时则像没放入物品时那样。`by` 是实体的句柄，敲钟时可以省略。`lid` 在 `open` 为 1 时使箱子、木桶或潜影盒的盖子保持打开，如同又有一名玩家打开了它，为 0 时则放开。`neighbor` 告知该方块：它旁边原先处于状态 `state` 的方块已改变。`place` 让它执行取代状态 `state` 放置时的行为。`placed` 让它执行用物品 `item`（可省略）放置之后的行为：放上床或门的另一半，或让中继器检查其输入。 |

成功时返回 0。

## block_drops

方块被破坏时会掉落什么，但不破坏它。随机的部分每次重新抽取。无法读取方块时返回与 `block_get` 相同的值，放不下时返回 `budget_exceeded`，状态不存在时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1584 | 1.900 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_drops(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, const uint8_t* how_ptr, size_t how_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 本区域内的位置。 |
| `state` | `u32` | 方块的状态。 |
| `how` | `bytes` | 一个 NBT compound：`tool` 是用来破坏的物品，`entity` 是破坏者的句柄，`data` 是方块实体的数据，`contents` 为 1 时还返回其中所装的物品。均可省略；若该方块就在那里，数据即为那里现有的数据。 |

结果： `bytes`. 一个 NBT compound，其 `items` 为物品。如有要求，`contents` 为该处容器被破坏时会散落的物品，按落下的顺序和分份排列。其他方块、尚未抽取的战利品以及其中有绑定到玩家的物品时省略。

## block_outline

方块状态的轮廓，即注视它的玩家所看到的样子。会碰撞的部分在 `block_facts` 中。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1590 | 1.900 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_outline(uint64_t ctx, uint32_t state, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `state` | `u32` | 状态。 |
| `x` | `i32` | 方块的 X，它会使某些植物偏移。 |
| `z` | `i32` | 方块的 Z。 |

结果： `bytes`. 方块内每个箱体的最低角和最高角，每个箱体六个小端 `f64`。

## block_update

在发起调用的步骤结束时，执行以 `flags` 设置原处方块所引起的一切，但不设置它：相邻方块得知变化，拥有该区块的玩家收到该方块；没有 `known_shape` 时，周围的方块重新调整形状。如果紧接在 `block_set` 设置该方块之后调用，则由那次设置接收这些标志，因此只以全部标志设置一次，但被替换的方块不会执行它消失时的行为。返回值与 `block_set` 相同。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1623 | 1.900 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_update(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t flags);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 本区域内的位置。 |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | 要做什么。 |

成功时返回 0。
