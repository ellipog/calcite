---
title: 提供器
description: calcite_v1 中所有可替换的游戏系统及其操作。
---

# 提供器

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

插件用 `provider_claim` 声明一个目标或全部目标的提供器，用于包装或替换。宿主以 `CallKind.provider` 和声明的句柄调用插件的 `calcite_v1_on_call`。输入以小端序 `u32` 操作 ID 开头，插件用 `invocation_output` 设置输出。包装层调用 `provider_call_next`，替换层可以调用 `provider_call_vanilla`。两个插件替换同一独占提供器的目标时，优先级较高者胜出，`plugins/overrides.toml` 可覆盖此选择。冲突会写入日志，并通过聊天通知管理员。

## worldgen

在区块工作线程中为维度生成区块，可替换整个流程或单个阶段。替换单一阶段时，其余阶段保留原版行为。

| ID | 引入版本 | 作用域 | 特性 | 独占 |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | worldgen | `worldgen` | 是 |

| 操作 | ID | 说明 | 输入 | 输出 |
| --- | --- | --- | --- | --- |
| `stage` | 0 | 对区块运行一个 `WorldgenStage`。 | 操作 ID。用 `worldgen_stage` 读取区块，用 `worldgen_section_read` 读取区段。 | 对于 `structure_starts`，通过 `invocation_output` 返回一个 NBT 列表，其中的复合标签采用结构起点的保存格式。任何无效起点都会使整个结果被拒绝。其他阶段不需要返回值，可使用世界生成函数写入区段、高度图、实体和方块实体。 |
| `spawn_position` | 1 | 选择世界的出生位置。 | 操作 ID，后跟小端序 `u64` 的世界句柄。 | 一个 `BlockPos`。 |
| `locate_structure` | 2 | 为 `/locate` 查找最近的结构。 | 操作 ID，后跟包含 `structure` 和方块坐标 `from` 的 NBT 复合标签。 | 一个 `BlockPos`；范围内找不到时无返回。 |

## chunk_storage

处理整个区块的旧版 ABI，不能打开绑定了提供者的世界。使用 `storage_claim` 提供可协商的格式。

| ID | 引入版本 | 作用域 | 特性 | 独占 |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | worldgen | `dynamic_worlds` | 是 |

| 操作 | ID | 说明 | 输入 | 输出 |
| --- | --- | --- | --- | --- |
| `load` | 0 | 加载一个区块。 | 操作 ID，后跟小端序 `i32` 区块坐标 X 和 Z。 | 按 Anvil 格式保存的区块 NBT；区块不存在时无返回。 |
| `save` | 1 | 保存一个区块。 | 操作 ID、小端序 `i32` 区块坐标 X 和 Z，最后是区块 NBT。 | 无。 |
| `flush` | 2 | 在报告世界保存完成之前，确保此前的所有保存均已持久化。 | 操作 ID。 | 无。 |

## mob_ai

某类生物的 AI 分为两个阶段，以便拥挤的区域能并行执行第一阶段（CAL-1561）。替换基于目标的类型（如 `minecraft:zombie`）时，每刻以 `sense` 和 `act` 代替原有目标；原版仍负责移动、操纵载具和感知。`wrap` 声明包装该类型的 AI，各层用 `provider_call_next` 或 `provider_call_vanilla` 转交操作，详见提供器指南的包装部分。`*`、非生物类型及村民、猪灵等由大脑驱动的类型返回 `unsupported`。`plugins/overrides.toml` 的 `[mob_ai]` 在声明同一类型的插件中作选择。`goal` 无需声明即可运行插件通过 `goal_add` 为该类型添加的目标。

| ID | 引入版本 | 作用域 | 特性 | 独占 |
| --- | --- | --- | --- | --- |
| 2 | 1.0 | region | `providers` | 是 |

| 操作 | ID | 说明 | 输入 | 输出 |
| --- | --- | --- | --- | --- |
| `sense` | 0 | 在本刻任何实体移动前只读地查看世界，按刻内顺序处理区域内每个被声明的生物。可以同时在多个线程中运行。`block_get`、`blocks_read` 和 `world_top_y` 读取任何实体移动前的方块。修改状态的函数返回 `wrong_phase`；`random_u64` 和 `random_bytes` 使用独立于原版随机数的流，以世界种子、插件、生物、游戏时间和操作为种子来源。 | 操作 ID，后跟生物的 `EntitySnapshot`。 | 最多 4 KiB 的状态，由宿主保存，并在本刻交给 `act`。 |
| `act` | 1 | 在生物自己的回合开始时下达指令，在刻线程上按实体顺序执行。`block_get`、`blocks_read` 和 `world_top_y` 读取当时的方块，包括前面回合的更改。仅调用成功才应用指令，每类只采用最后一条：最后一次 `mob_navigate` 或 `mob_stop`，最后一次 `mob_look_at`、`entity_set_velocity`、`mob_set_target`、`mob_attack`、`entity_damage`、`entity_heal`，以及每种效果最后一次 `entity_add_effect` 或 `entity_remove_effect`。伤害、治疗和效果在调用返回时按这些末次调用的顺序应用；其他指令在原本运行目标逻辑的位置应用。一旦伤害使生物死亡，后续指令不再应用。没有插件再声明此类型或由另一插件接管时，生物清除原插件指定的目标；施加的效果仍保留，和 `/effect give` 一样。修改玩家或发送载荷的函数返回 `wrong_phase`。若 `sense` 失败、被跳过、返回超过 4 KiB，或生物在其后死亡，本刻不运行 `act`，也不下达指令。 | 操作 ID、生物当前的 `EntitySnapshot`，最后是 `sense` 返回的状态。 | 无。用 `mob_navigate`、`mob_stop`、`mob_look_at` 和 `entity_set_velocity` 控制生物，用 `mob_set_target` 和 `mob_attack` 战斗，用 `entity_damage`、`entity_heal`、`entity_add_effect` 和 `entity_remove_effect` 改变其状态。 |
| `goal` | 2 | 在生物自己回合中，由目标选择器请求时，在刻线程运行 `goal_add` 添加的单个生物目标。目标是该目标逻辑的句柄。`can_use` 和 `can_continue` 像 `sense` 一样只读；修改函数返回 `wrong_phase`。`start`、`stop` 和 `tick` 可用 `mob_navigate`、`mob_stop`、`mob_look_at`、`entity_set_velocity`、`mob_set_target` 和 `mob_attack` 控制生物，在调用返回时应用，每类只用最后一次；`entity_damage`、`entity_heal`、`entity_add_effect` 和 `entity_remove_effect` 返回 `wrong_phase`。`block_get`、`blocks_read` 和 `world_top_y` 读取当时的方块，`entities_in_box` 和其他生物句柄读取本刻任何实体移动前的生物状态。故障、超时或返回错误时，`can_use` 和 `can_continue` 返回否，其他阶段无操作。若没有执行 `stop`，则在目标逻辑控制路径或攻击目标时清除对应项。插件禁用后不再询问其目标逻辑，一律视为否，直至下刻移除。若插件以 `mob_ai` 替换某类型的 AI，该类型不运行任何目标逻辑，包括插件添加的。修改玩家或发送载荷的函数返回 `wrong_phase`。 | 操作 ID、小端序 `u32` 的 `GoalPhase`，最后是生物当前的 `EntitySnapshot`。 | 在 `can_use` 和 `can_continue` 中返回一个字节：1 表示是，其他值表示否。其他阶段无返回。 |

## pathfinding

生物的路径搜索和节点代价。

| ID | 引入版本 | 作用域 | 特性 | 独占 |
| --- | --- | --- | --- | --- |
| 3 | 1.0 | region | `providers` | 否 |

| 操作 | ID | 说明 | 输入 | 输出 |
| --- | --- | --- | --- | --- |
| `find_path` | 0 | 查找路径。 | 操作 ID、小端序 `u64` 的生物句柄，最后是 `BlockPos` 形式的目标。 | 由 `BlockPos` 记录组成的路径；找不到时无返回。 |
| `node_cost` | 1 | 计算搜索中一个节点的代价。 | 操作 ID、小端序 `u64` 的生物句柄，最后是一个 `BlockPos`。 | 小端序 `f32` 代价；负值表示禁止经过该节点。 |

## spawning

自然与特殊生成：何时何地生成哪些实体。

| ID | 引入版本 | 作用域 | 特性 | 独占 |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | `providers` | 否 |

| 操作 | ID | 说明 | 输入 | 输出 |
| --- | --- | --- | --- | --- |
| `natural` | 0 | 选出区块在本刻自然生成的实体。 | 操作 ID，后跟 NBT 复合标签：`world`（long）、`chunk`（X/Z 整型数组）、`category`（字符串）和 `caps`（整型 `count`、`limit` 及字节型 `regional`、`local_eligible`）。 | 字节 `0` 委托给原版，或包含最多 16 个复合标签的 NBT 列表，每项含 `type`（字符串）、`pos`（XYZ double 列表）和 `nbt`（复合标签）。空列表阻止此次生成。 |
| `special` | 1 | 运行一种特殊生成逻辑。 | 操作 ID，后跟 NBT 复合标签：`world`（long）、`spawner`（带命名空间的字符串）和可选的 `origin`（XYZ double 列表）。 | 字节 `0` 委托给原版，或包含最多 16 个复合标签的 NBT 列表，每项含 `type`（字符串）、`pos`（XYZ double 列表）和 `nbt`（复合标签）。空列表阻止此次生成。 |

## combat

伤害、护甲、附魔、击退、横扫、盾牌和无敌判定的公式。声明的目标是操作主体的类型（包括 `minecraft:player`），或用 `*` 表示所有类型；指定类型的声明取代同一插件对该类型的 `*` 声明。每个操作运行主体的调用链：先运行类型和 `*` 的包装层，按优先级从高到低，同级先加载者优先；再从覆盖该操作的类型声明中选替换层，没有时从 `*` 声明中选。`plugins/overrides.toml` 的 `[combat]` 在插件间作选择，无插件声明类型本身时，类型的固定选择可用于 `*` 声明。最后运行原版。每层只转交一次，使用 `provider_call_next` 或 `provider_call_vanilla`，不能同时使用。`provider_claim_ops` 可将声明限制在部分操作。操作在命中期间的刻线程上运行，只能读取：修改函数返回 `wrong_phase`，`service_call` 和 `event_fire` 返回 `denied`。实体读取看到主体所在世界的实体及在线玩家：通常取本刻开始、处理数据包之前的状态；刻间任务（如 RCON 命令）导致命中时取任务开始的状态；刻间任务之外由插件更改导致命中时取应用更改时的状态。读取不是实时的：本刻较早移动的攻击者或直接实体仍在旧位置；既非生物也非玩家的实体（如弹射物）找不到。此后重生、换维度或加入的攻击者在 `DamageSource` 中使用当前句柄，`entity_snapshot` 尚不认识它，返回 `stale_handle`。本刻重载后，实体读取采用重载结束时的状态。方块与生物目标操作一样，读取命中当时的实时值。主体自己的 `EntitySnapshot` 及 `DamageSource` 的字段也是实时输入。`random_u64` 和 `random_bytes` 使用独立于原版随机数的流，种子取决于世界种子、插件、操作、主体、游戏时间以及该时点先前的 `combat` 调用次数。原版输入在调用前已完成随机抽取，因此原样转交每个操作可得到每次命中的原版答案。调用故障、超时、返回错误或答案超出范围时使用该次命中的原版答案；首个插件在本刻被禁用时也一样。后续层失败时，转交操作的层收不到答案，只收到状态：后续层故障、答案超出范围或超过自身时限时为 `service_failed`；转交层时间耗尽时为 `budget_exceeded`；后续层的插件本刻被禁用时为 `stale_handle`；否则返回该层给出的错误。类型被 `damage`、`invulnerability` 或 `knockback` 声明覆盖的生物在刻线程更新，不在工作线程。对这些操作的 `*` 声明使所有生物留在刻线程，但同一插件单独声明且不涵盖任一这些操作的类型除外。这可能改变它们与其他区域生物的效果顺序，例如掉落物的 ID 和种子。数据包可能与未加载插件时不同，但单工作线程、多工作线程和回放一致。

| ID | 引入版本 | 作用域 | 特性 | 独占 |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | `providers` | 否 |

| 操作 | ID | 说明 | 输入 | 输出 |
| --- | --- | --- | --- | --- |
| `damage` | 0 | 在护甲消耗耐久后，计算护甲、抗性提升、附魔和女巫抗性减免后的伤害。吸收值、生命值、战斗追踪器和统计信息按原版规则应用结果。 | 小端序 `u32` 操作 ID、受击者的 `EntitySnapshot`、`DamageSource`，最后是 `DamageIn`。 | 由吸收值和生命值承受的剩余伤害，为非负的小端序 `f32`。原版按 `DamageIn` 的顺序减免：护甲、抗性提升、保护附魔，最后是女巫抗性。 |
| `attack_strength` | 1 | 计算近战攻击的强度。 | 操作 ID，后跟包含 `attacker` 和 `weapon` 的 NBT 复合标签。 | 包含 `damage`、`sweep` 和 `critical` 的 NBT 复合标签。 |
| `invulnerability` | 2 | 在 `damage` 之前，决定受击者处于伤害冷却时如何处理此次命中。`excess` 和 `full` 均将 `last_hurt` 设为此次伤害。出生保护等不属于伤害冷却的无敌状态仍按原版处理，并先检查。 | 小端序 `u32` 操作 ID、受击者的 `EntitySnapshot`、`DamageSource`，最后是 `CooldownIn`。 | 一个 `CooldownOut`。原版在伤害类型不绕过冷却且剩余冷却超过 10 刻时，若伤害不超过 `last_hurt` 则返回 `ignore`，否则返回 `excess`；其他情况返回 `full`，冷却为 20 刻。未知结果、冷却不在 0 至 1200 刻的 `full` 或伤害不超过 `last_hurt` 的 `excess` 均超出范围。 |
| `knockback` | 3 | 计算命中或爆炸对生物受击者的推动，适用于原版会推动的位置，即使抗击退使推动量为零。爆炸推动玩家或玩家操控的生物时，会把答案造成的速度变化量发送给客户端，以便客户端移动它们。命中推动玩家时，在受伤处理发送运动数据的原版时点发送答案。攻击者攻击后的减速以及盔甲架仍按原版处理。命中不推动栖息的末影龙；持有方块的硫磺立方体受击后沿瞄准方向移动。爆炸会推动两者并询问提供器，箭命中硫磺立方体时也会询问。无法移动的嘎枝不受任何推动；骑乘、旁观或创造模式飞行的玩家不受爆炸推动。非击退的推动（如重锤重击对周围的推动）仍由原版处理。 | 小端序 `u32` 操作 ID、受击者的 `EntitySnapshot`（速度和着地标志取击退前的值）、`DamageSource`，最后是 `KnockbackIn`。 | 受击者的新速度，以 `Vec3` 表示，各分量必须有限且绝对值不超过 10。原版令 `p` 为 `strength` 乘以 (1 减 `resistance`)。对 `hurt`、`attack`、`sweep` 和 `shield`，若 `p` 不大于 0 则保持原速度；否则水平速度取原值的一半减去归一化方向乘以 `p`，着地时竖直速度取原值的一半加 `p`，上限 0.4。对 `projectile`，令 `p` 至少为 0；若水平方向非零，则在原速度上加归一化方向乘以 `p`，并向上加 0.1。对 `explosion`，若结果有限，则在原速度上加方向乘以 `p`。 |

## physics

已声明类型且由服务器控制的生物的移动位移。重力、阻力、流体推动和弹射物飞行在此没有独立的钩子。

| ID | 引入版本 | 作用域 | 特性 | 独占 |
| --- | --- | --- | --- | --- |
| 6 | 1.0 | region | `providers` | 否 |

| 操作 | ID | 说明 | 输入 | 输出 |
| --- | --- | --- | --- | --- |
| `move` | 0 | 在已声明类型的生物自行移动时，于碰撞检测前运行。原版返回预期位移，碰撞和坠落效果仍由宿主处理。 | 操作 ID，后跟实体的 `EntitySnapshot` 和 `Vec3` 形式的期望位移。 | 要尝试的位移，以有限的 `Vec3` 表示；除非与原值相同，否则每轴最多 10 格。 |

## block_rules

原版和自定义方块的行为。声明的目标是单个方块 ID，不能是 `*`。插件可以在注册自定义方块前声明它；所有插件完成注册后仍不是方块的目标不产生声明。操作在原版执行该方块逻辑的位置运行调用链：先运行包装层，按优先级从高到低，同级先加载者优先；再运行由 `plugins/overrides.toml` 的 `[block_rules]` 在插件间选出的替换层；最后是原版。游戏刻使用开始时已启用的插件声明；刻间任务使用任务开始时的声明。服务器执行 `neighbor_changed` 和 `random_tick`，保留 `redstone_power` 的声明但不会调用。原版答案在调用中不执行任何逻辑；调用链返回后才执行方块原有逻辑，因此一条始终转交的链不改变行为。调用出现故障、超时、返回错误或超出范围时采用原版答案。

| ID | 引入版本 | 作用域 | 特性 | 独占 |
| --- | --- | --- | --- | --- |
| 7 | 1.0 | region | `providers` | 否 |

| 操作 | ID | 说明 | 输入 | 输出 |
| --- | --- | --- | --- | --- |
| `neighbor_changed` | 0 | 方块的相邻方块发生变化，对应原版每次邻居更新时的 `neighborChanged`。`set` 像使用标志 3 的 `setBlock` 一样设置方块。自定义方块的模板及其后的 `neighbor` 回调只在返回 `vanilla` 时执行；`keep` 或 `set` 时均不执行。 | 小端序 `u32` 操作 ID，后跟 `BlockNeighborCall`。 | 一个 `BlockRuleAnswer`。原版答案为 `vanilla`。未知动作或用 `set` 设置服务器不存在的状态均超出有效范围。 |
| `random_tick` | 1 | 原本就会收到随机刻的状态收到一个随机刻。声明不会让其他状态收到随机刻。`set` 以标志 3 设置方块。对于自定义方块，只有 `vanilla` 会执行模板和 `random_tick` 回调。流体仍会根据随机刻命中时的状态单独执行随机刻。 | 小端序 `u32` 操作 ID，后跟 `BlockTickCall`。 | 一个 `BlockRuleAnswer`。原版答案是 `vanilla`。未知动作或 `set` 使用服务器没有的状态均视为超出范围。 |
| `redstone_power` | 2 | 方块在某一面的输出信号强度。 | 操作 ID，后跟包含 `pos`、`state` 和 `face` 的 NBT 复合标签。 | 小端序 `i32` 信号强度。 |

## loot

战利品表的随机抽取。

| ID | 引入版本 | 作用域 | 特性 | 独占 |
| --- | --- | --- | --- | --- |
| 8 | 1.0 | region | `providers` | 否 |

| 操作 | ID | 说明 | 输入 | 输出 |
| --- | --- | --- | --- | --- |
| `roll` | 0 | 从战利品表抽取战利品。 | 操作 ID，后跟包含 `table`、`seed` 和战利品上下文的 NBT 复合标签。 | 物品堆叠的 NBT 列表。 |

## recipes

合成、烧炼、锻造、切石和自定义配方类型的匹配及结果。

| ID | 引入版本 | 作用域 | 特性 | 独占 |
| --- | --- | --- | --- | --- |
| 9 | 1.0 | region | `providers` | 否 |

| 操作 | ID | 说明 | 输入 | 输出 |
| --- | --- | --- | --- | --- |
| `match` | 0 | 为给定输入查找配方。 | 操作 ID，后跟包含 `type` 和 `inputs` 的 NBT 复合标签。 | 包含 `recipe` 和 `result` 的 NBT 复合标签；不匹配时无返回。 |

## trades

村民和流浪商人的交易。

| ID | 引入版本 | 作用域 | 特性 | 独占 |
| --- | --- | --- | --- | --- |
| 10 | 1.0 | region | `providers` | 否 |

| 操作 | ID | 说明 | 输入 | 输出 |
| --- | --- | --- | --- | --- |
| `offers` | 0 | 在商人需要新报价时生成一批报价。失败时使用原版报价。 | 操作 ID 后跟不含名称字段的 NBT 复合标签，其中 `trader` 和 `profession` 为字符串，`level` 为整数。 | 不含名称字段的存档格式报价 NBT 列表。空列表取消本批报价。 |

## auth

仅为直接离线模式登录提供自定义身份，需要同时具备 `providers` 和 `auth` 能力。只有一个插件可以在替换模式下认领整个提供程序。Mojang 认证和 Velocity 转发均不会调用它。所得资料仍须通过常规准入检查。

| ID | 引入版本 | 作用域 | 特性 | 独占 |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | net | `providers` | 是 |

| 操作 | ID | 说明 | 输入 | 输出 |
| --- | --- | --- | --- | --- |
| `login` | 0 | 客户端正在直接以离线模式登录。 | 小端序 `u32` 操作 ID，后跟无名 NBT 复合标签：`connection`（long）、`name` 和 `address`（字符串）。 | 无。在本次调用中使用 `auth_complete` 作出决定。 |

## permissions

处理权限检查，结果在当前刻按区域缓存。

| ID | 引入版本 | 作用域 | 特性 | 独占 |
| --- | --- | --- | --- | --- |
| 12 | 1.0 | region | `providers` | 是 |

| 操作 | ID | 说明 | 输入 | 输出 |
| --- | --- | --- | --- | --- |
| `check` | 0 | 响应一次权限检查。 | 操作 ID、小端序 `u64` 的玩家句柄，最后是 UTF-8 权限节点。 | 一个字节：1 为允许，0 为拒绝，2 为不作决定，使用节点默认值。 |

## view

控制发送给每位玩家的数据：按玩家改写方块和实体，以实现独立的虚拟世界与伪装。

| ID | 引入版本 | 作用域 | 特性 | 独占 |
| --- | --- | --- | --- | --- |
| 13 | 1.0 | region | `providers` | 否 |

| 操作 | ID | 说明 | 输入 | 输出 |
| --- | --- | --- | --- | --- |
| `chunk` | 0 | 在向玩家发送区块之前改写区块。 | 操作 ID、小端序 `u64` 的玩家句柄，然后是小端序 `i32` 的区块坐标 X 和 Z。 | 无返回，或返回小端序 `i32` 的最低区段 Y，后跟用来替代真实区段的 `ChunkSection` 记录。 |
| `entity` | 1 | 决定玩家如何看到实体。 | 操作 ID，后跟玩家句柄和实体句柄，两个句柄均为小端序 `u64`。 | 一个字节：0 显示，1 隐藏；之后可附上替代外观的实体类型句柄。 |

## fluid_rules

水和熔岩的计划扩散。目标为 `minecraft:water` 或 `minecraft:lava`。包装层依优先级和加载顺序运行，然后是替换层和原版。调用为只读，故障时回退到原版。

| ID | 引入版本 | 作用域 | 特性 | 独占 |
| --- | --- | --- | --- | --- |
| 14 | 1.0 | region | `providers` | 否 |

| 操作 | ID | 说明 | 输入 | 输出 |
| --- | --- | --- | --- | --- |
| `scheduled_tick` | 0 | 在确认当前流体之后、修改或抽取随机数之前调用。 | 小端 `u32` 操作 ID，后接 `FluidTickCall`。 | `FluidTickAnswer`。原版返回动作 0，不执行流体刻。 |
| `spread` | 1 | 放置之前调用。跳过目标不会重新搜索坡度。 | 小端 `u32` 操作 ID，后接 `FluidSpreadCall`。 | 小端 `u32`：0 按原版放置，1 跳过目标。 |
