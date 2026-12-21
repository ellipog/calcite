---
title: 插件宿主 API
description: 插件如何通过 calcite_v1 调用 Calcite，基于它的 SDK，以及按领域划分的指南页面。
---

# 插件宿主 API

Calcite 插件可以是原生 Calx 库，也可以是 WebAssembly 模块。两者都通过同一个扁平 ABI `calcite_v1` 调用服务器，该 ABI 定义在 [`plugins/api/v1/calcite_v1.toml`](../../../../../plugins/api/v1/calcite_v1.toml) 中。[参考文档](../../../../../docs/plugins/api/README.md)（英文）由该文件生成，列出了所有函数、事件、提供者、状态码和数据布局。本组页面说明如何使用它们。

## SDK {#the-sdk}

用 Calx 编写的插件使用 [`plugins/sdk/`](../../../../../plugins/sdk/) 中的 SDK，它包含三个模块：

| 模块 | 内容 |
| --- | --- |
| `calcite` | 由架构生成：常量（如 `LOG_LEVEL_INFO` 和 `CAP_FILES`）、记录（如 `PlayerInfo`）、每种句柄对应的类型（如 `Player`），以及每个作用域对应的上下文类型，其方法即该作用域可以调用的函数。 |
| `calcite.attrs` | 属性：`@plugin`、`@on`、`@command`、`@every`、`@override` 等。它们生成插件的导出函数，并在加载时注册各个组件。 |
| `calcite.kit` | 属性所用、插件也会调用的手写辅助功能：`Text`、`Event`、`tell`、`reply`、存储的记录、任务、消息和异步 I/O。 |

插件在一个 `@plugin` 结构体中列出其组件。每个带属性的函数都会成为一个以其名称的大驼峰形式命名的组件，例如 `count` 对应 `Count`：

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{every, plugin}

@plugin(id: "census", name: "Census", version: "0.1.0")
pub struct Census {
    count: Count
}

@every(ticks: 1200)
pub fn count(ctx: GlobalCtx) ! AbiError {
    let players = try ctx.server_players()
    try ctx.log(LOG_LEVEL_INFO, "{players.len()} players online")
}
```

结构体没有列出的组件永远不会运行。除非插件在别处用到它的名字（例如安排任务时会用到任务组件的名字），否则构建会在它的属性处失败：

```text
`count` is an `@every` timer that no `@plugin` struct lists, so it never runs: add `count: Count` to the plugin's `@plugin` struct
```

[编写第一个原生 Calx 插件](../../docs/plugins/first-plugin.md)演示了如何构建并加载插件。

## 上下文与作用域 {#contexts-and-scopes}

每次调用都在宿主为其创建的上下文中运行，每个函数的第一个参数都是该上下文。SDK 以四种类型之一将上下文交给处理函数，每种类型只有其作用域可以调用的方法，因此从错误的作用域发起调用无法通过编译。

| 作用域 | 上下文 | 运行内容 |
| --- | --- | --- |
| region | `RegionCtx` | 事件、玩家命令，以及针对玩家、实体或区块的任务和消息，在拥有它们的区域中运行。区域内任何对象的视图在处理函数返回前一直有效。 |
| global | `GlobalCtx` | 加载和卸载、`@every` 定时器、发给全局实例的消息以及控制台命令。 |
| worldgen | `WorldgenCtx` | 世界生成提供者的区块阶段，在区块工作线程上运行。 |
| net | `NetCtx` | 游戏阶段之外的连接：状态查询、登录、配置和原始数据包。 |

上下文的有效期与其处理函数相同。句柄（如 `Player` 或 `Task`）可以存储，也可以在区域之间传递。如果句柄对应的玩家已离开或实体已消失，会得到 `stale_handle`。

## 错误 {#errors}

调用失败时返回 `AbiError`。其 `code` 是一个负数状态码，`name()` 是状态的名称，如 `not_found`。`last_error` 以文字给出原因，便于写入日志。任何调用都可能以下列状态失败：

| 状态 | 何时出现 |
| --- | --- |
| `unsupported` | 宿主不提供该函数或其功能。 |
| `missing_capability` | 插件未获授予该函数所需的能力。 |
| `wrong_phase` | 该函数只能在插件加载期间使用，而加载已经结束。 |
| `stale_context` | 上下文在其处理函数结束后仍被保留。 |
| `budget_exceeded` | 插件超出了其游戏刻预算，或在一次调用中写入了过多日志。 |

每个指南页面列出其中调用会返回的状态。所有状态见[参考文档](../../../../../docs/plugins/api/README.md#statuses)。

## 功能与能力 {#features-and-capabilities}

功能是宿主提供的东西，用 `has_feature` 查询，如 `FEATURE_ASYNC_IO`。能力是插件获准使用的东西，用 `has_capability` 查询。插件在 `plugin.toml` 中申请能力：

```toml
id = "notes"
version = "0.1.0"
api_version = "1.0"
capabilities = ["files", "net_http"]
```

21 种能力中有 9 种在申请后即授予，例如 `files`。另外 12 种（如 `providers`、`console` 或 `net_http`）还需要管理员在 `plugins/capabilities.toml` 中授予：

```toml
[plugins.notes]
grant = ["net_http"]
```

[参考文档](../../../../../docs/plugins/api/README.md#capabilities)列出了各能力属于哪一类。

## 版本 {#versions}

为 `calcite_v1` 构建的插件可以在 ABI 主版本为 1 的任何 Calcite 上加载。次版本只会新增函数、事件和提供者，因此插件在依赖比自身构建版本更新的内容之前，应先用 `has_feature` 检查。ID 在加载时按名称解析，从不编译进插件，因此插件在 Minecraft 更新后仍能正常工作。

## 状态 {#status}

这些页面描述的是当前的 1.0 架构，在 1.0 发布前仍可能增加内容。宿主尚未实现所有函数，也尚未触发所有事件。未实现的函数返回 `unsupported`，每个页面都会用一行说明其中哪些调用、事件和提供者尚不可用。

## 页面 {#pages}

1. [编写第一个原生 Calx 插件](../../docs/plugins/first-plugin.md)
2. [调用宿主](../../docs/plugins/calling-the-host.md)
3. [事件](../../docs/plugins/events.md)
4. [玩家](../../docs/plugins/players.md)
5. [实体](../../docs/plugins/entities.md)
6. [世界和方块](../../docs/plugins/worlds-and-blocks.md)
7. [物品栏](../../docs/plugins/inventories.md)
8. [虚拟对象](../../docs/plugins/virtual-objects.md)
9. [命令和权限](../../docs/plugins/commands-and-permissions.md)
10. [数据和配置](../../docs/plugins/data-and-config.md)
11. [任务和消息](../../docs/plugins/tasks-and-messages.md)
12. [服务](../../docs/plugins/services.md)
13. [注册表](../../docs/plugins/registries.md)
14. [提供者](../../docs/plugins/providers.md)
15. [世界生成](../../docs/plugins/worldgen.md)
16. [原始数据包和模组客户端](../../docs/plugins/raw-packets.md)
17. [异步 I/O](../../docs/plugins/async-io.md)
18. [资源包](../../docs/plugins/resource-packs.md)
19. [打包原生插件](../../docs/plugins/packaging.md)
20. [构建 WASM 插件](../../docs/plugins/wasm.md)
21. [热重载](../../docs/plugins/reloading.md)
22. [能力与预算](../../docs/plugins/capabilities-and-budgets.md)
23. [测试插件](../../docs/plugins/testing.md)
