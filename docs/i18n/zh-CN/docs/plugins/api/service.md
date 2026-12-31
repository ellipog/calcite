---
title: 服务
description: 以名称和版本向其他插件提供函数，并调用其他插件提供的函数。
---

# 服务

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

由一个插件导出、其他插件调用的有类型服务，原生插件和 WASM 插件均可使用。

## service_export

导出服务供其他插件使用。对它的调用以 `service` 调用的形式到达。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 94 | 1.0 | global, 仅加载阶段 | `messaging` | `services` | 不绑定协议版本 |

```c
int32_t calcite_v1_service_export(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 服务名称。 |
| `version` | `str` | 服务的语义化版本号，例如 `1.2.0`。 |

结果： [`handle:service`](README.md#handles). 服务。

## service_lookup

按版本要求查找另一个插件的服务。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 95 | 1.0 | region, global, net, server, live | `messaging` | `services` | 不绑定协议版本 |

```c
int32_t calcite_v1_service_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `plugin` | `str` | 导出服务的插件 ID。 |
| `name` | `str` | 服务名称。 |
| `version` | `str` | 版本要求，例如 `^1.2`。 |

结果： [`handle:service`](README.md#handles). 服务。

## service_call

在调用方的作用域中调用另一个插件服务的函数。只有调用方自身的调用成功，服务执行的操作才会生效。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 96 | 1.0 | region, global, net, server, live | `messaging` | `services` | 不绑定协议版本 |

```c
int32_t calcite_v1_service_call(uint64_t ctx, uint64_t service, uint32_t function, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `service` | [`handle:service`](README.md#handles) | 服务。 |
| `function` | `u32` | 函数在服务中的索引。 |
| `input` | `bytes` | 服务定义的参数。 |

结果： `bytes`. 服务定义的结果。

## plugin_services

按导出顺序列出已启用插件的服务。读取列表不会获取句柄，也不会登记版本要求。重新加载期间，在新版本接管之前仍显示原有服务。ID 格式有误时返回 `bad_argument`，插件未启用时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 488 | 1.103 | region, global, net, server, live | `messaging` | `services` | 不绑定协议版本 |

```c
int32_t calcite_v1_plugin_services(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `plugin` | `str` | 导出服务的插件 ID。 |

结果： `str`. 每行一组 `name version`，省略构建元数据。请跳过一行中在此之后的内容，后续版本可能会增加。插件未导出服务时为空。
