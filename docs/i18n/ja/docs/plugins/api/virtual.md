---
title: Virtual objects
description: The calcite_v1 functions in the virtual group.
---

# Virtual objects

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

Packet-only objects shown to chosen players.

## virtual_create

Creates a packet-only object, shown to no one yet.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 110 | 1.0 | region, global | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_virtual_create(uint64_t ctx, uint32_t kind, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `kind` | [`enum:VirtualKind`](types.md#virtualkind) | What it is. |
| `spec` | `bytes` | Its contents as an NBT compound, in the shape the virtual objects guide gives for its kind. |

結果: [`handle:virtual_object`](README.md#handles). The object.

## virtual_update

Changes a packet-only object, resending it to the players who see it.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 111 | 1.0 | region, global | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_virtual_update(uint64_t ctx, uint64_t object, const uint8_t* spec_ptr, size_t spec_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | The object. |
| `spec` | `bytes` | The changed fields, as an NBT compound. |

成功時は 0 を返します。

## virtual_show

Shows a packet-only object to a player.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 112 | 1.0 | region | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_virtual_show(uint64_t ctx, uint64_t object, uint64_t player);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | The object. |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

成功時は 0 を返します。

## virtual_hide

Hides a packet-only object from a player.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 113 | 1.0 | region | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_virtual_hide(uint64_t ctx, uint64_t object, uint64_t player);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | The object. |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

成功時は 0 を返します。

## virtual_destroy

Destroys a packet-only object, removing it from every player who sees it.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 114 | 1.0 | region, global | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_virtual_destroy(uint64_t ctx, uint64_t object);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | The object. |

成功時は 0 を返します。
