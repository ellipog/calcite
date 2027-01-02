---
title: 事件函数
description: 订阅服务器事件，更改或取消事件，并定义插件自己的事件。
---

# 事件函数

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

订阅事件、更改和取消当前事件，以及定义插件事件。

## event_subscribe

让插件订阅事件。宿主只分发有插件订阅的事件，因此没有订阅者的事件不产生开销。有些事件除 `events` 外还需要另一项能力，没有时返回 `missing_capability`：`block_break_check`、`block_break_committed`、`item_pickup_committed` 和 `world_restore_result` 需要 `action_audit`，以 `observe` 之前的优先级订阅 `player_break_check` 需要 `protect_mining`，`player_mined` 和 `player_break_result` 需要 `mine_as_player`，`virtual_menu` 需要 `virtual`。 `player_teleport_result`、`player_drop_result` 和 `terrain_result` 还需要 `world_write`。`plugin_broadcast` 需要 `broadcast_filter`。订阅 `service_change` 还需 `messaging`。`player_profile_result` 还需要 `net_http`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 74 | 1.0 | global, 仅加载阶段 | `events` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_event_subscribe(uint64_t ctx, uint32_t event, uint32_t priority, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `event` | `event` | 事件 ID。 |
| `priority` | [`enum:Priority`](types.md#priority) | 处理程序运行的时机。 |

结果： [`handle:subscription`](README.md#handles). 订阅。

## event_cancel

取消当前事件或撤销取消。取消后会保持该状态，除非后续处理程序撤销。在 `observe` 处理程序中，或事件不可取消时（例如不可取消的 `block_break`），返回 `denied`。无论事件最终是否取消，处理程序的操作都会在它返回时提交。`player_break_check`、`block_break_check` 或 `player_sign_command` 中的否决不可撤销，尝试撤销会返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 75 | 1.0 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_event_cancel(uint64_t ctx, uint32_t cancelled);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `cancelled` | `bool` | 是否取消。 |

成功时返回 0。

## event_cancelled

当前事件是否已被取消。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 76 | 1.0 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_event_cancelled(uint64_t ctx);
```

是则返回 1，否则返回 0。

## event_set_field

修改当前事件的一个可变字段。后续处理程序可以看到更改；若是插件事件，触发者也能看到。在 `observe` 处理程序中、对插件事件的只读字段，或对已不能修改的字段（例如已经生成了部分掉落物的 `block_break` 的 `drops`），返回 `denied`。对于内置事件，值的类型错误或超出字段范围，或者物品（单独或在列表中）无效或无法保存（例如缺少 `id`、物品未知或数据嵌套过深）时，返回 `bad_argument`。`block_break`、`entity_death` 和 `player_death` 的 `drops` 也不能包含耐久已耗尽的工具。对于插件事件，模式中不存在的字段返回 `not_found`，NBT 标签类型不符的值返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 77 | 1.0 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_event_set_field(uint64_t ctx, const uint8_t* field_ptr, size_t field_len, const uint8_t* value_ptr, size_t value_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `field` | `str` | 字段名称。 |
| `value` | `bytes` | 采用该类型对应 NBT 标签的新值。传空值可省略可选字段；插件事件的字段不能省略。 |

成功时返回 0。

## event_define

定义可供其他插件订阅的插件事件。实时重载时事件 ID 不变。重新定义事件的新版本可以添加字段；如果删除字段或改变字段类型或可变性，则拒绝重载。名称或模式无效时返回 `bad_argument`，本次加载已定义同名事件时返回 `conflict`，本次运行中插件定义的事件超过 256 个时返回 `budget_exceeded`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 78 | 1.0 | global, 仅加载阶段 | `messaging` | `plugin_events` | 不绑定协议版本 |

```c
int32_t calcite_v1_event_define(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* schema_ptr, size_t schema_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 插件命名空间中的事件名称。与服务同样，可使用 `a-z`、`0-9`、`_`、`-` 和 `.`，长度为 1 至 128 个字符。 |
| `schema` | `bytes` | 每个字段对应一个条目的 NBT 复合标签，最多 64 项。条目是复合标签，包含字符串 `type`（向订阅者声明字段类型）和字节 `mutable`（为 1 时，订阅者可用 `event_set_field` 修改字段）。没有 `mutable` 的字段为只读。 |

结果： `u32`. 事件 ID，不小于 `plugin_event_base`。

## event_fire

触发此插件定义的事件。在返回前，于当前作用域内运行订阅处理程序，使用与内置事件相同的顺序和取消机制。处理程序按服务调用的规则运行：不得超过触发者剩余时间，服务调用与事件触发的总深度最多 4 层，且只在触发者的调用成功时保留其操作。时间不足或其插件已在调用链中的处理程序会被跳过。触发其他插件的事件，或在 `mob_ai`、`on_unload` 或权限提供程序的调用中触发时，返回 `denied`。未知事件返回 `not_found`。负载必须按名称包含模式中的全部字段且不能有其他字段，每个字段只出现一次并采用最短形式，字符串不得含原始零字节，负载不得超过 1 MiB，每个值的 NBT 类型必须与其字段一致；不符合要求时，无论是否有人订阅，都会返回 `bad_argument`。在 `on_load` 中返回 `wrong_phase`。如果字段的类型是模式自行命名的，则不再进一步检查。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 79 | 1.0 | region, global, server, live | `messaging` | `plugin_events` | 不绑定协议版本 |

```c
int32_t calcite_v1_event_fire(uint64_t ctx, uint32_t event, const uint8_t* payload_ptr, size_t payload_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `event` | `u32` | `event_define` 返回的 ID。 |
| `payload` | `bytes` | 包含模式中每个字段的 NBT 复合标签。 |

结果： `bytes`. 先返回一个字节（事件最终取消为 1，否则为 0），随后返回处理完成后以 NBT 复合标签表示的字段。未被任何处理程序设置的字段保留负载中的原始字节。

## event_lookup

按名称查找另一个插件的事件，以便用 `event_subscribe` 订阅。若调用方对定义插件有硬依赖或软依赖，定义插件先加载。插件未加载或未定义该事件时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 156 | 1.0 | global, 仅加载阶段 | `events` | `plugin_events` | 不绑定协议版本 |

```c
int32_t calcite_v1_event_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `plugin` | `str` | 定义该事件的插件 ID。 |
| `name` | `str` | 事件名称。 |

结果： `u32`. 事件 ID。

## event_flags

处理程序可以对当前事件做什么：能否取消它或修改它的某个字段，以及它目前是否已被取消。有些事件并非总能取消，例如 `block_break`，因此在执行以取消事件为前提的操作之前请先读取。`observe` 处理程序不会得到 `cancellable` 或 `writable`。在事件处理程序之外返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 275 | 1.17 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_event_flags(uint64_t ctx, uint32_t* out);
```

结果： [`enum:EventFlag`](types.md#eventflag). `EventFlag` 位。

## event_subscribe_filtered

只针对通过过滤器的实体订阅事件，其他实体不会调用处理器。适用于 `entity_death`、`entity_land`、`mob_block_contact`、`player_attack_entity`、`player_spin_contact`、`player_interact_entity`、`effect_apply`、`entity_effect_tick`、`sulfur_launch`、`projectile_hit`、`projectile_enter_liquid`、`portal_use` 和 `portal_exit`，其他事件返回 `bad_argument`。对于这两个弹射物事件，过滤器都检查弹射物本身。无论是否带过滤器，插件在每个优先级只能订阅同一事件一次，第二次返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 439 | 1.43 | global, 仅加载阶段 | `events` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_event_subscribe_filtered(uint64_t ctx, uint32_t event, uint32_t priority, uint64_t filter, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `event` | `event` | 事件 ID。 |
| `priority` | [`enum:Priority`](types.md#priority) | 处理器何时运行。 |
| `filter` | [`handle:filter`](README.md#handles) | 过滤器，必须是本插件的。 |

结果： [`handle:subscription`](README.md#handles). 订阅。

## event_set_required

设置插件被禁用后，玩家能否在没有该插件优先级为 `priority` 的 `player_break_check` 处理程序的情况下继续破坏方块。除非通过此调用另行设置，否则处理程序是必需的：其插件被禁用期间，所有破坏都会被拒绝，直到服务器重启。`required` 为 false 时，没有它也可以继续破坏。插件运行期间，处理程序的某次调用失败仍会拒绝那一次破坏。对其他事件返回 `unsupported`，对从不阻止破坏的 `observe` 返回 `bad_argument`，若插件未以 `priority` 订阅则返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 443 | 1.47 | global, 仅加载阶段 | `events` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_event_set_required(uint64_t ctx, uint32_t event, uint32_t priority, uint32_t required);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `event` | `event` | `player_break_check` 的 ID。 |
| `priority` | [`enum:Priority`](types.md#priority) | 订阅该处理程序时的优先级。 |
| `required` | `bool` | 没有该处理程序时是否拒绝破坏。 |

成功时返回 0。

## event_mend_plan

在 `item_mend` 中预览本次修补，计入目前对目标、修补量和剩余经验的所有修改。取消修补或目标无效时不消耗经验。在此事件之外返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 514 | 1.137 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_event_mend_plan(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 未命名的 NBT 复合标签，包含 Int 类型的 `target`、`amount`、`spent` 和 `left`，以及 Byte 类型的 `cancelled`。修补量以目标的损伤值为上限。后续处理器仍可修改此方案。

## event_levels

指定插件在 `EventLevel` 的六个级别中的哪些级别接收它订阅的内置事件，取代 `event_subscribe` 的优先级。从本次调用结束起生效，服务器运行期间也可以更改；传入空集合时，该事件不会调用此插件。同一级别内按登记的先后顺序调用。`early`、`normal` 和 `late` 与 `Priority` 中的相同，`observe` 在这六个级别之后。每次调用都会说明对应哪些级别：目标为事件 ID 加上级别集合乘以 2^40。相邻的级别之间如果没有其他监听者，会合并为一次调用。该事件的 `@on` 处理程序每次都会被调用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 754 | 1.193 | region, global, net, server, live | `events` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_event_levels(uint64_t ctx, uint32_t event, uint32_t levels);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `event` | `event` | 事件的 ID。插件自定义的事件返回 `bad_argument`，插件未订阅的事件返回 `not_found`。 |
| `levels` | [`enum:EventLevel`](types.md#eventlevel) | `EventLevel` 的位，0 表示没有。其他位返回 `bad_argument`。 |

成功时返回 0。
