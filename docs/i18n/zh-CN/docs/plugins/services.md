---
title: 服务
description: 一个插件以名称和版本导出、供其他插件调用的函数。
---

# 服务

服务是一个插件导出、供其他插件调用的一组函数，输入和输出都是字节，无论各插件是原生插件还是 WebAssembly 插件。插件在加载时以名称和语义化版本导出服务，另一个插件通过导出方的插件 ID、服务名称和版本要求查找它，然后按索引调用其函数。

这些目前都还不可用。这些调用需要 `services` 功能，而宿主尚未提供该功能，每个调用都返回 `unsupported`。因此本页没有示例。依赖它之前，请先检查 `has_feature(FEATURE_SERVICES)`。

## 导出 {#exporting}

`@export_service(name:, version:)` 用于 `fn(ctx, input: List<u8>) -> List<u8>`，该函数也可以以 `AbiError` 失败。它在插件加载时导出服务，并在每次调用时运行该函数，在调用方的作用域中运行，参数作为 `input` 传入；函数的返回值即调用方得到的结果。`version` 默认为 `1.0.0`。在这些调用可用之前，带有 `@export_service` 组件的插件会以 `unsupported` 加载失败。

对已导出服务的调用以 `service` 调用的形式到达：其目标是服务的句柄，其输入以 4 字节的函数索引开头，后面是参数。

## 调用 {#calls}

这些调用需要 `messaging` 能力，该能力在申请后即授予。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `service_export(name, version)` | 导出一个服务并返回其句柄。全局实例，仅在插件加载期间。 | `unsupported`。 |
| `service_lookup(plugin, name, version)` | 查找另一个插件中版本满足某个要求（如 `^1.2`）的服务，并返回其句柄。区域、全局实例、世界生成和网络线程。 | `unsupported`。 |
| `service_call(service, function, input)` | 按索引调用服务的某个函数，在调用方的作用域中运行，并返回其结果。`input` 和结果的内容由服务定义。区域、全局实例、世界生成和网络线程。 | `unsupported`。 |

宿主尚未实现：`service_export`、`service_lookup`、`service_call`。它们返回 `unsupported`。

参考文档（英文）：[service](../../../../../docs/plugins/api/service.md)。
