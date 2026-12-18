---
title: 自定义注册表
description: calcite_v1 注册表组中的函数。
---

# 自定义注册表

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

插件加载时注册、只能追加的自定义注册表条目；此时世界尚未加载。

## registry_register

在世界加载前向注册表添加条目。条目只能追加，并按带命名空间的 ID 保存，因此更新插件后世界仍保留这些条目。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 97 | 1.0 | global, 仅加载阶段 | `registries` | `custom_registries` | 不绑定协议版本 |

```c
int32_t calcite_v1_registry_register(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | 注册表。 |
| `name` | `str` | 条目的 ID，位于插件的命名空间中。 |
| `definition` | `bytes` | 条目，采用 NBT 复合标签，结构遵循该注册表的数据包格式或参考文档。 方块或实体的 `display` 可以指定其插件所提供资源包中的物品模型 ID。实体还需要指定 `template`。 |

结果： [`handle:registry_entry`](README.md#handles). 条目。

## block_states_register

为自定义方块设置属性。属性组合对应连续的方块状态 ID，每种状态都有自己的形状、光照和声音。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 98 | 1.0 | global, 仅加载阶段 | `registries` | `custom_registries` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_states_register(uint64_t ctx, uint64_t block, const uint8_t* properties_ptr, size_t properties_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `block` | [`handle:registry_entry`](README.md#handles) | 自定义方块。 |
| `properties` | `bytes` | 包含属性和各状态设置的 NBT 复合标签。 |

结果： `u32`. 方块的第一个状态 ID。其余 ID 按混合进制顺序排列。
