---
title: Services
description: The calcite_v1 functions in the service group.
---

# Services

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

Typed services one plugin exports and others call, native or WASM alike.

## service_export

Exports a service for other plugins. Calls to it arrive as `service` calls.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 94 | 1.0 | global, ロード時のみ | `messaging` | `services` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_service_export(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | The service's name. |
| `version` | `str` | Its semantic version, such as `1.2.0`. |

結果: [`handle:service`](README.md#handles). The service.

## service_lookup

Finds another plugin's service by a version requirement.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 95 | 1.0 | region, global, net | `messaging` | `services` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_service_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `plugin` | `str` | The exporting plugin's ID. |
| `name` | `str` | The service's name. |
| `version` | `str` | A requirement, such as `^1.2`. |

結果: [`handle:service`](README.md#handles). The service.

## service_call

Calls a function of another plugin's service, in the caller's scope. What the service does stands only if the caller's own call succeeds.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 96 | 1.0 | region, global, net | `messaging` | `services` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_service_call(uint64_t ctx, uint64_t service, uint32_t function, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `service` | [`handle:service`](README.md#handles) | The service. |
| `function` | `u32` | The function's index in the service. |
| `input` | `bytes` | The arguments, as the service defines them. |

結果: `bytes`. The result, as the service defines it.
