---
title: Persistent and session data
description: The calcite_v1 functions in the data group.
---

# Persistent and session data

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

Host-owned NBT records per player, entity, chunk, world or the global instance, saved beside the world and in the rescue journal (D36).

## data_read

Reads a stored record. The host owns the bytes, so they move with their owner across regions and survive reloads.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 85 | 1.0 | region, global | `persistence` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_read(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | What it belongs to. |
| `key` | `u64` | The owner's handle, or 0 for the global instance. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Saved or session data. |
| `name` | `str` | The record's name, such as the type that holds it. |

結果: `bytes`. The record as an NBT compound, empty if there's none yet.

## data_write

Writes a stored record, saved with the world's autosave and journaled in the rescue journal.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 86 | 1.0 | region, global | `persistence` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_write(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | What it belongs to. |
| `key` | `u64` | The owner's handle, or 0 for the global instance. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Saved or session data. |
| `name` | `str` | The record's name. |
| `nbt` | `bytes` | The record as an NBT compound. |

成功時は 0 を返します。

## data_remove

Removes a stored record.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 87 | 1.0 | region, global | `persistence` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_remove(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | What it belongs to. |
| `key` | `u64` | The owner's handle, or 0 for the global instance. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Saved or session data. |
| `name` | `str` | The record's name. |

成功時は 0 を返します。
