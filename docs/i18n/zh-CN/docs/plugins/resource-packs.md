---
title: 资源包
description: 从插件发布资源包，并向每位玩家提供下载地址。
---

# 资源包

插件可以在服务端运行期间发布资源包。玩家从游戏所用的同一端口下载，因此插件和服主都无需运行 Web 服务器。使用前请先检查 `has_feature(FEATURE_RESOURCE_PACKS)`。

下面的插件在服务端启动时发布一个目录，并告诉玩家从哪里下载：

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_WARN, RegionCtx}
import calcite.attrs.{command, io, on, plugin}
import calcite.kit.{Event, IoResult, PackSource, Source, Text, log, publish_pack}

@plugin(id: "lobby", name: "Lobby", version: "0.1.0")
pub struct Lobby {
    started: Started
    published: Published
    textures: Textures
}

@on("server_started")
pub fn started(ctx: GlobalCtx, _e: Event) ! AbiError {
    _ = try publish_pack(ctx, String("lobby"), PackSource.Folder(String("textures")), Published.callback())
}

@io
pub fn published(ctx: GlobalCtx, r: IoResult) ! AbiError {
    if not r.ok { try log(ctx, LOG_LEVEL_WARN, "{r.pack_name}: {r.error}") }
}

@command("textures")
pub fn textures(ctx: RegionCtx, src: Source) -> Text ! Text {
    let p = src.player() else fail Text.plain("Only players can download the pack.")
    let url = try ctx.resource_pack_url(try ctx.player_connection(p), String("lobby"))
    return Text.plain("Download: {url}")
}
```

将资源包放在 `plugins/lobby/files/textures/` 中，`pack.mcmeta` 直接位于该目录下。此示例需要 `commands` 和 `events` 能力。发布本身不需要任何能力。

[Pack links 示例](../../../../../plugins/samples/packlink/packlink.calx)会发布多个资源包，并将每个显示为玩家可点击的链接。

## 发布 {#publishing}

`kit.publish_pack(ctx, name, source, callback)` 封装了 `resource_pack_publish`，可在全局回调和区域回调中使用。来源为以下之一：

| 来源 | 资源包内容 |
| --- | --- |
| `PackSource.File(path)` | `plugins/<id>/files/` 下已打包好的 zip，原样提供 |
| `PackSource.Folder(path)` | 同一位置下的目录，由 Calcite 打包。名称以点开头的文件和目录不会包含在内 |
| `PackSource.Zip(bytes)` | 插件内存中已打包好的 zip |
| `PackSource.Files(files)` | 插件内存中的文件，每个包含其在资源包中的路径和字节内容，由 Calcite 打包 |
| `PackSource.Bundle(path)` | 随插件附带的成品 zip：`PackSource.Bundle(String("lobby.zip"))` 即其 `.calcite` 文件中的 `assets/lobby.zip`。请直接放在 `assets/` 下：其中文件夹里的内容会提供给所有玩家。需要 Calcite 1.2 |

这项工作在游戏刻之外完成，资源包可供下载后会运行 [`@io`](async-io.md) 回调。此时 `r.pack` 包含其 SHA-1、大小以及地址末尾的路径。如果失败，`r.ok` 为 false，`r.error` 说明原因。无论成功与否，`r.pack_name` 都是资源包的名称。

- 名称由插件自定：1 至 64 个字符，可用 `a` 至 `z`、`0` 至 `9`、`_`、`-` 和 `.`。两个插件可以使用相同的名称。
- 再次发布同一名称时，新资源包就绪后会替换旧的。如果新的失败，旧的会保留。
- 单个资源包最大 250 MiB (来自插件自身 `assets/` 的为 128 MiB)。每个插件最多 128 个资源包，合计 1 GiB。
- 浏览器将资源包保存为 `<name>.zip`。如需其他名称，请指定 `file_name`。
- 插件重载和热重启会保留资源包。普通启动后需要重新发布。

Calcite 提供的是自己的副本，因此插件之后可以修改或删除自己的文件。副本位于 `cache/plugins/packs/`。资源包被替换或撤回，或插件被卸载时，对应的副本会被删除；服务端停止时会删除全部副本。移除插件后不会留下任何副本。

`kit.packs(ctx)` 列出插件已发布的资源包（`resource_pack_list`）。`ctx.resource_pack_withdraw(name)` 撤回一个资源包，名称为空则撤回全部。已经开始的下载会继续完成。已加载资源包的玩家会保留它。

## 地址 {#the-address}

`ctx.resource_pack_url(connection, name)` 给出某位玩家的下载地址，例如 `http://play.example.org:25565/<sha1>.zip`。其中的主机和端口是该玩家加入时输入的，因为已知它们可以到达服务端。请为每位玩家重新获取，不要保存。它可在区域、全局和网络回调中使用，也可在[协议转换插件](raw-packets.md#protocol-translation-and-connection-state)的 `frame` 调用中使用。

如果服主设置了 `plugin-resource-pack-url`，则所有地址都以它开头。

| 错误 | 原因 |
| --- | --- |
| `not_found` | 插件没有该名称的资源包，或尚未发布完成 |
| `denied` | 无法得知地址，因为服务端位于 Velocity 转发之后，或客户端发送的主机既不是普通名称也不是 IP 地址。服主需要设置 `plugin-resource-pack-url` |

地址包含资源包的 SHA-1，因此修改后的资源包会得到新地址，客户端绝不会把旧副本当作新的。带有 HTTP `Range` 标头的请求会得到资源包的相应部分。地址并非秘密。任何拥有地址的人都能下载资源包，因此不要放入玩家不应看到的内容。

Calcite 不会主动向任何人提供已发布的资源包。由插件决定谁能得到地址以及以何种方式得到。

## 面向所有玩家的资源包 {#a-pack-for-every-player}

如果所有玩家都应得到该资源包，插件无需编写任何代码。把文件放进插件的 `assets/` 目录，并像普通资源包一样放在各自命名空间的文件夹中，例如 `assets/lobby/textures/item/wand.png`。不需要 `pack.mcmeta`。Calcite 会将所有插件的 `assets/` 合并为一个资源包，提供给每位加入的玩家，玩家可以拒绝。直接放在 `assets/` 下的文件，以及 `description_file` 和 `translations_file` 为[插件目录](packaging.md)指定的文件，不会包含在内。

服主可以关闭这个资源包，或从其他地址提供资源包：请参阅[插件资源包](../guide/configuration.md#plugin-resource-packs)。

参考文档：[资源包](api/resource_pack.md)。
