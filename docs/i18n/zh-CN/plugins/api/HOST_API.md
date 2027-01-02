---
title: 插件宿主 API
description: Calcite 插件能做什么：从新方块、新世界到自定义生物 AI 和战斗，以及它们使用的 API 和 SDK。
---

# 插件宿主 API

Calcite 插件可以是原生 Calx 库，也可以是 WebAssembly 模块。两者都通过同一个扁平 ABI `calcite_v1` 调用服务器，该 ABI 定义在 [`plugins/api/v1/calcite_v1.toml`](../../../../../plugins/api/v1/calcite_v1.toml) 中。[参考文档](../../../../../docs/plugins/api/README.md)（英文）由该文件生成，列出了所有函数、事件、提供者、状态码和数据布局。本组页面说明如何使用它们。

## 插件能做什么 {#what-plugins-can-do}

- **为游戏添加内容：** 插件自己的[方块、物品、生物、流体和配方](../../docs/plugins/registries.md)。
- **创建世界：** 在玩家游戏时[创建世界](../../docs/plugins/worlds-and-blocks.md)，并[生成地形](../../docs/plugins/worldgen.md)，可以生成全部，也可以只替换其中一步。
- **改变玩法：** [替换或调整](../../docs/plugins/providers.md)战斗、生物 AI、寻路、生物生成、方块行为、流体、战利品、交易和权限。
- **响应游戏中发生的事：** [事件](../../docs/plugins/events.md)会通知插件，其中许多可以修改或取消。
- **只向部分玩家显示内容：** 不存在于世界中的[全息文字、Boss 栏和假方块](../../docs/plugins/virtual-objects.md)。
- **与玩家的模组通信：** 使用[自定义负载和原始数据包](../../docs/plugins/raw-packets.md)。
- **提供网页：** [使用玩家加入服务器的同一地址](../../docs/plugins/web-pages.md)。
- **在玩家游戏时重新加载：** [新版本直接接替旧版本](../../docs/plugins/reloading.md)，插件保存的数据会保留。

[Create Onward](https://calcitemc.com/zh/plugins/create)（机械动力的机器、列车和装置）和 [Sunstone](https://calcitemc.com/zh/plugins/sunstone)（浏览器中的实时 3D 地图）都是插件。

## SDK {#the-sdk}

用 Calx 编写的插件使用 [`plugins/sdk/`](../../../../../plugins/sdk/) 中的 SDK。大多数插件需要其中的三个模块：

| 模块 | 内容 |
| --- | --- |
| `calcite` | 由架构生成：常量（如 `LOG_LEVEL_INFO` 和 `CAP_FILES`）、记录（如 `PlayerInfo`）、每种句柄对应的类型（如 `Player`），以及每个作用域对应的上下文类型，其方法即该作用域可以调用的函数。 |
| `calcite.attrs` | 属性：`@plugin`、`@on`、`@command`、`@every`、`@override` 等。它们生成插件的导出函数，并在加载时注册各个组件。 |
| `calcite.kit` | 属性所用、插件也会调用的手写辅助功能：`Text`、`Event`、`tell`、`reply`、存储的记录、任务、消息和异步 I/O。 |

物品模块用于编辑和构建物品，例如 `calcite.items`、`calcite.item_types`、`calcite.item_models` 和 `calcite.equipment`，见[物品栏](../../docs/plugins/inventories.md)和[事件](../../docs/plugins/events.md)。`calcite.abi` 包含其他模块所调用的原始函数。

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

每次调用都在宿主为其创建的上下文中运行，每个函数的第一个参数都是该上下文。SDK 以六种类型之一将上下文交给处理函数，每种类型只有其作用域可以调用的方法，因此从错误的作用域发起调用无法通过编译。

| 作用域 | 上下文 | 运行内容 |
| --- | --- | --- |
| region | `RegionCtx` | 事件、玩家命令、发给玩家的消息，以及针对玩家或区块的任务，在拥有它们的区域中运行。区域内任何对象的视图在处理函数返回前一直有效。 |
| global | `GlobalCtx` | 加载和卸载、`@every` 定时器、发给全局实例的消息以及控制台命令。 |
| worldgen | `WorldgenCtx` | 世界生成提供者的调用：在区块工作线程上运行的区块阶段、出生点和结构查找。 |
| net | `NetCtx` | 连接的网络处理：状态查询、登录、配置、原始数据包和自定义负载。 |
| live | `LiveCtx` | [live 实例](../../docs/plugins/live-instance.md)的调用，在服务器线程上运行，供具有 `live` 能力的原生插件使用。其 `live_*` 函数所做的更改在服务器任何地方都立即生效。 |
| storage | `StorageCtx` | 世界存储提供者的调用，在它自己的工作线程上运行。见[世界存储](../../../../../docs/plugins/STORAGE.md)。 |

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

默认情况下，插件会获得它申请的能力，但 `ore_settings`、`pause_hold`、`recovery_read`、`recovery_history`、`recovery_write`、`recovery_compensate` 和 `plugins/capabilities.toml` 中 `deny` 列出的能力除外。这六项能力都必须由服主显式授予，即使插件受信任也不例外。对这些能力，`deny` 优先于 `grant`。

在 `calcite.properties` 中设置 `require-trusted-plugins=true` 时，41 种能力中只有 9 种在申请后即授予，例如 `files`。另外 32 种（如 `providers`、`console` 或 `net_http`）还需要管理员在 `plugins/capabilities.toml` 中授予。

```toml
[plugins.notes]
grant = ["net_http"]
```

在该模式下，`trusted-plugins` 中的 ID 无需授予即可获得这些能力，但始终需要授予的能力除外。[参考文档](../../../../../docs/plugins/api/README.md#capabilities)列出了哪些能力在申请后即授予，规则见[能力与预算](../../docs/plugins/capabilities-and-budgets.md)。未启用严格设置时，服务器会在启动时记录插件未经授予就获得了其中哪些能力。

## 版本 {#versions}

ABI 的当前版本为 1.193。为 `calcite_v1` 构建的插件可以在 ABI 主版本为 1 的任何 Calcite 上加载：服务器只检查 `api_version` 的主版本。如果 WASM 插件调用的函数比其 `api_version` 更新，插件商店会拒绝该插件，因此请填写所用最新函数开始提供的版本。次版本只会新增函数、事件和提供者，参考文档会注明各项从哪个版本开始提供。在较旧的服务器上，较新的函数返回 `unsupported`，因此插件在依赖这类函数之前，应先用 `has_feature` 或 `abi_version` 检查。ID 在加载时按名称解析，从不编译进插件，因此插件在 Minecraft 更新后仍能正常工作。

从 Calcite 1.0 起，插件 API 只会新增内容，因此为 1.0 编写的插件在所有 Calcite 1.x 中都能继续使用。如果插件用 `mc_version` 指定了 Minecraft 版本，或用 `protocol` 指定了协议号，则仍需要与之相符的服务器。

## 状态 {#status}

这些页面描述的是 ABI 1.193，宿主已实现其中的所有函数和事件。插件目前还不能接管[配方匹配，也不能接管发送给每个玩家的内容](../../docs/plugins/providers.md#providers)：申请其中任何一项都会返回 `unsupported`。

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
17. [live 实例](../../docs/plugins/live-instance.md)
18. [异步 I/O](../../docs/plugins/async-io.md)
19. [资源包](../../docs/plugins/resource-packs.md)
20. [网页](../../docs/plugins/web-pages.md)
21. [打包原生插件](../../docs/plugins/packaging.md)
22. [构建 WASM 插件](../../docs/plugins/wasm.md)
23. [热重载](../../docs/plugins/reloading.md)
24. [能力与预算](../../docs/plugins/capabilities-and-budgets.md)
25. [测试插件](../../docs/plugins/testing.md)
26. [插件商店 API](../../docs/plugins/store-api.md)
27. [移植 Fabric 模组](../../docs/plugins/porting-fabric.md)
28. [移植 NeoForge 或 Forge 模组](../../docs/plugins/porting-neoforge.md)
