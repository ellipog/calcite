---
title: Custom registries
description: The calcite_v1 functions in the registry group.
---

# Custom registries

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

Append-only custom registry entries registered at load, before the world loads.

## registry_register

Adds an entry to a registry before the world loads. Entries are append-only and saved by namespaced ID, so worlds keep them across plugin updates.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 97 | 1.0 | global, 仅加载阶段 | `registries` | `custom_registries` | 不绑定协议版本 |

```c
int32_t calcite_v1_registry_register(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | The registry. |
| `name` | `str` | The entry's ID, in the plugin's namespace. |
| `definition` | `bytes` | The entry, as an NBT compound in the shape the registry's data pack format or the reference docs give. |

结果： [`handle:registry_entry`](README.md#handles). The entry.

## block_states_register

Gives a custom block its properties, which make its contiguous block-state IDs, with each state's shapes, light and sounds.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 98 | 1.0 | global, 仅加载阶段 | `registries` | `custom_registries` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_states_register(uint64_t ctx, uint64_t block, const uint8_t* properties_ptr, size_t properties_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `block` | [`handle:registry_entry`](README.md#handles) | The custom block. |
| `properties` | `bytes` | An NBT compound of properties and per-state settings. |

结果： `u32`. The block's first state ID. The rest follow in mixed-radix order.
