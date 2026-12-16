---
title: Custom registries
description: The calcite_v1 functions in the registry group.
---

# Custom registries

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Append-only custom registry entries registered at load, before the world loads.

## registry_register

Adds an entry to a registry before the world loads. Entries are append-only and saved by namespaced ID, so worlds keep them across plugin updates.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 97 | 1.0 | global, solo durante la carga | `registries` | `custom_registries` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_registry_register(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | The registry. |
| `name` | `str` | The entry's ID, in the plugin's namespace. |
| `definition` | `bytes` | The entry, as an NBT compound in the shape the registry's data pack format or the reference docs give. |

Resultado: [`handle:registry_entry`](README.md#handles). The entry.

## block_states_register

Gives a custom block its properties, which make its contiguous block-state IDs, with each state's shapes, light and sounds.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 98 | 1.0 | global, solo durante la carga | `registries` | `custom_registries` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_states_register(uint64_t ctx, uint64_t block, const uint8_t* properties_ptr, size_t properties_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `block` | [`handle:registry_entry`](README.md#handles) | The custom block. |
| `properties` | `bytes` | An NBT compound of properties and per-state settings. |

Resultado: `u32`. The block's first state ID. The rest follow in mixed-radix order.
