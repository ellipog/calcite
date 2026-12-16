---
title: Persistent and session data
description: The calcite_v1 functions in the data group.
---

# Persistent and session data

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Host-owned NBT records per player, entity, chunk, world or the global instance, saved beside the world and in the rescue journal (D36).

## data_read

Reads a stored record. The host owns the bytes, so they move with their owner across regions and survive reloads.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 85 | 1.0 | region, global | `persistence` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_read(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | What it belongs to. |
| `key` | `u64` | The owner's handle, or 0 for the global instance. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Saved or session data. |
| `name` | `str` | The record's name, such as the type that holds it. |

Resultado: `bytes`. The record as an NBT compound, empty if there's none yet.

## data_write

Writes a stored record, saved with the world's autosave and journaled in the rescue journal.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 86 | 1.0 | region, global | `persistence` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_write(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | What it belongs to. |
| `key` | `u64` | The owner's handle, or 0 for the global instance. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Saved or session data. |
| `name` | `str` | The record's name. |
| `nbt` | `bytes` | The record as an NBT compound. |

Retorna 0 se a operação for bem-sucedida.

## data_remove

Removes a stored record.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 87 | 1.0 | region, global | `persistence` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_remove(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | What it belongs to. |
| `key` | `u64` | The owner's handle, or 0 for the global instance. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Saved or session data. |
| `name` | `str` | The record's name. |

Retorna 0 se a operação for bem-sucedida.
