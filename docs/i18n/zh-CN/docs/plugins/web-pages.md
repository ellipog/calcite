---
title: 网页
description: 把服务器所在机器上某个程序的网页放到玩家加入服务器所用的地址上。
---

# 网页

插件可以在玩家加入服务器所用的地址上提供网页，例如 `http://play.example.org:25565/`，服主无需再开放其他端口。Calcite 把每个请求转交给同一台机器上的程序，再把它的响应发回去。该程序可以由插件启动，也可以是服主已经在运行的程序。

插件自身的调用时间太短，无法响应请求，因此网页总是来自一个独立的程序。服主可以关闭此功能，所以使用前请检查 `has_feature(FEATURE_WEB)`。

下面的插件把某个程序的网页放在 `/stats/` 下，并告诉玩家地址：

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Part, Source, Text}

@plugin(id: "stats", name: "Stats", version: "0.1.0")
pub struct Stats {
    pages: Pages
    stats: StatsLink
}

pub struct Pages {}

impl Part for Pages {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.web_route(String("/stats/"), String("127.0.0.1:8000"))
    }
}

@command("stats")
pub fn stats_link(ctx: RegionCtx, src: Source) -> Text ! Text {
    let p = src.player() else fail Text.plain("Only players can get a link.")
    let url = try ctx.web_url(try ctx.player_connection(p), String("/stats/"))
    return Text.plain("Your stats: {url}")
}
```

此示例需要 `commands` 和 `web` 能力。设为 `require-trusted-plugins=true` 时，插件必须列在 `trusted-plugins` 中或获得授权才能使用 `web`，因为它会让所有能访问服务器的人都能访问一个原本只有本机才能访问的程序。

[Web link 示例](../../plugins/samples/README.md#web-link)从配置中读取路径和地址，并以玩家可以点击的形式显示链接。

## 路由 {#routes}

`ctx.web_route(path, address)` 从调用时起把 `path` 下的请求发送到 `address`。它可在全局回调中使用，包括 `part_load`。

- **路径**以 `/` 开头和结尾，例如 `/` 或 `/stats/`。如果有多条路由匹配同一请求，以最长的路径为准。程序会收到完整路径，包括 `/stats/`。
- **地址**为 `127.0.0.1:<port>` 或 `[::1]:<port>`。不接受本机以外的任何地址，也不接受 `localhost` 这样的名称。
- **路由之外的请求进不来**：如果路径的某一部分是 `.` 或 `..`，请求会收到 400，不会到达程序。用 `\` 代替 `/`，写成 `%2e`、`%2f`、`%5c` 或 `%3b`，或在 `;` 之后带有内容，也同样处理。像 `%252e` 这样转义了两次的内容会原样转发，因为解码一次后它只是一个带 `%` 的名称。因此请不要对路径解码超过一次。
- **其他插件可以占用你的路径之下的路径**：即使你拥有 `/` 或 `/map/`，其他插件仍可设置 `/map/admin/`，其下的请求会发送到它的程序。只有完全相同的路径才会被拒绝，并返回 `conflict`。
- **再次设置同一路径**会更改其地址。地址留空则放弃该路径。
- **路由的结束**：插件被禁用或卸载时，其路由随之结束。重载后的新版本需要自行设置，因此请在 `part_load` 中设置。如果路径和地址不变，已打开的网页会保持打开。

| 错误 | 原因 |
| --- | --- |
| `bad_argument` | 路径或地址无效 |
| `conflict` | 该路径已被其他插件占用 |
| `budget_exceeded` | 插件已有 32 条路由 |

如果地址没有响应，Calcite 会在 2 秒内反复重试。之后，访客会收到 503 和一行说明网页尚未就绪的文字。如果是浏览器打开网页，则会收到一个说明同样内容并自动重试的小页面。因此插件可以在程序就绪之前就设置路由，程序快速重启也不会被人察觉。只有不会改变任何内容的请求才会重新发送：不带正文的 `GET`、`HEAD` 和 `OPTIONS`。

如果程序接受了请求却不作响应就关闭连接，说明程序仍在运行，因此只有这位访客需要等待。Calcite 会在约 1.5 秒内最多再发送该请求 3 次。之后访客会收到 502；如果程序自上次无法连接以来还没有响应过任何人，则收到与上文相同的内容。

连接数已达上限时到来的访客也是如此。网页中的 `EventSource` 收到 503 后会彻底放弃，因此请让网页在几秒后重新打开一个。

如果程序响应的状态码不在 100 到 599 之间，访客收到的是 502。

[资源包](resource-packs.md)使用同一端口，并且优先处理。它们按 SHA-1 请求，因此不会互相干扰。

## 程序会收到什么 {#what-the-program-gets}

程序使用普通的 HTTP/1.1。同一连接上可以有多个请求，请求正文、事件流和 WebSocket 都可以使用。这些都不在服务器的刻中进行，程序响应慢也不会拖慢游戏。

Calcite 会保持与程序的连接，并由访客共用，因此程序不能把任何信息绑定到连接上，例如登录者的身份。请让程序也保持连接。每个新连接都会占用机器的一个出站端口一段时间，而游戏同样需要这些端口，所以 Calcite 在最初的 64 个连接之后，每秒最多新建 100 个。超出的请求会排队等待。如果程序每次响应后都关闭连接，每秒最多只能响应约 100 个请求。

Calcite 会去掉客户端声称的来源信息，并加上自己的标头：

| 标头 | 内容 |
| --- | --- |
| `X-Forwarded-For`、`X-Real-IP` | 访客连接时所用的地址 |
| `X-Forwarded-Host` | 访客地址栏中的主机和端口 |
| `X-Forwarded-Proto` | `http`；如果 `plugin-web-url` 是 `https://` 地址且访客使用了其中的主机，则为 `https` |
| `Forwarded` | 同样的信息，采用 RFC 7239 的写法 |

所有经过 Calcite 的请求都带有这些标头，访客无法伪造，也无法省略。不带这些标头的请求来自本机，例如插件自己发送的请求。程序可以据此把某些路径只留给自己的插件。请同时使用密钥，因为本机上的其他程序也能发送请求。

其他标头会按访客发送的原样转发。切勿信任某些代理用来表示访客地址的标头，例如 `True-Client-IP`、`CF-Connecting-IP` 或 `X-Client-IP`，因为任何人都可以在其中随意填写。请确认你使用的框架读取的是哪个标头。

Calcite 会拒绝可能有多种解读方式的请求，例如带有两个长度的请求。它不会转发 `Trailer` 字段、`Expect`，以及除 WebSocket 以外的任何 `Upgrade`。带正文的请求会附带 `Connection: close`，这样正文的任何部分都不会被当成另一个请求。

## 地址 {#the-address}

`ctx.web_url(connection, path)` 给出某位玩家打开某个网页所用的地址。它使用该玩家加入时输入的主机，因为已知该主机可以到达服务器。请为每位玩家重新获取，不要保存。路径末尾可以带查询和片段，例如 `/stats/me?tab=kills#top`。它可在区域、全局和网络回调中使用。

如果服主设置了 `plugin-web-url`，所有地址都改以它开头。

| 错误 | 原因 |
| --- | --- |
| `bad_argument` | 路径不能作为页面路径：不以 `/` 开头、以 `//` 开头、路径中含有 `.` 或 `..` 部分（即使是转义形式）、超过 2048 字节，或含有控制字符、非 ASCII 字符，或空格、反斜杠等禁用字符 |
| `not_found` | 该路径不在插件的任何路由之下 |
| `denied` | 无法得知地址：服务器位于 Velocity 转发之后，客户端发送的主机既不是普通名称也不是 IP 地址，或 `plugin-web-bind` 是只有本机才能访问的地址。服主需要设置 `plugin-web-url` |

游戏端口上的网页通过未加密的 HTTP 发送，途中的任何人都能读取，包括 Cookie。请把某位玩家的密钥放在 `#` 之后，浏览器不会发送这部分内容，并让它只能使用一次。

## 限制 {#limits}

| 项目 | 限制 |
| --- | --- |
| 同时连接数 | 合计 1,000 个，同一公网地址最多 `plugin-web-connections-per-address` 个 |
| 与程序的新连接 | 所有插件合计每秒 100 个，最初的 64 个除外。请求最多等待 15 秒 |
| 请求头 | 16 KiB，须在 10 秒内发完 |
| 请求正文 | 按一分钟平均，每秒至少 1 KiB |
| 提前发送的请求 | 在响应之前的请求期间，单个连接最多 64 KiB |
| 响应开始 | 2 分钟内 |
| 事件流或 WebSocket 无数据 | 1 小时。请不时发送一些内容 |
| 访客不接收任何数据 | 1 分钟 |
| 接收落后的访客 | 同时最多 256 个有数据等待超过一秒的访客。落后最久的最先被断开 |
| 等待发送的数据所占内存 | 所有网页合计 64 MiB，同一公网地址 16 MiB，单个连接 8 MiB |

访客读取较慢时，程序需要等待，大文件仍能完整送达。在 Windows 上，Calcite 无法让程序等待：落后超过 8 MiB 的访客会被断开。在 Windows 上，游戏端口上的网页还可能要等待正在运行的刻，使用 `plugin-web-bind` 则不会。

服主可用的设置请参阅[插件网页](../guide/configuration.md#plugin-web-pages)。

参考：[网页](api/web.md)。
