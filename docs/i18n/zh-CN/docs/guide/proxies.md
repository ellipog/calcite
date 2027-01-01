---
title: 在代理后运行
description: 使用 modern 转发模式在 Velocity 代理后运行 Calcite，配置方式与 Paper 相同。
---

# 在代理后运行

Calcite 支持接收来自 [Velocity](https://papermc.io/software/velocity) 代理的现代转发（modern forwarding）连接，方式与 Paper 相同。代理负责校验玩家账号，并使用双方共享的密钥对玩家信息签名后转发给服务端。

## 配置步骤 {#set-it-up}

在 Velocity 的 `velocity.toml` 中设置：

```toml
player-info-forwarding-mode = "modern"
```

在 Calcite 的 `calcite.properties` 中填入 Velocity 的 `forwarding.secret` 文件内容：

```properties
velocity-forwarding=true
velocity-secret=the text of forwarding.secret
```

然后像添加其他后端服一样将该服务端加入 Velocity 的 `[servers]`。请确保 Calcite 的端口仅对代理开放，拒绝外部直接访问：启用转发后，服务端只允许通过代理进入的连接。

玩家无法通过代理下载插件的资源包。如果你的插件带有资源包，请将 `plugin-resource-pack-url` 设为玩家能够访问的地址。请参阅[插件资源包](configuration.md#plugin-resource-packs)。

插件的网页也是如此。请将 `plugin-web-url` 设为浏览器能够访问的地址。请参阅[插件网页](configuration.md#plugin-web-pages)。

## 工作方式 {#what-it-does}

- 玩家发起登录握手后，Calcite 会通过 `velocity:player_info`（版本 4）向代理请求玩家信息，并使用共享密钥验证其签名。
- 玩家将获得代理转发的地址、UUID、名称与皮肤，日志中记录的也是代理转发的真实地址。
- 由于代理已完成账号验证，`online-mode` 会被忽略，且不会输出离线模式警告。
- 由于所有连接均来自代理地址，`login-throttle` 和 `pending-connections-per-address` 也会被忽略。
- 无论 `resource-pack-load-seconds` 设为多少，Velocity 都会断开 30 秒没有任何消息的玩家。如果 1.12.2 及更早版本的玩家在加载资源包时掉线，请同时调高 `velocity.toml` 中的 `read-timeout`。

绕过代理直连服务端的客户端会被拒绝，并收到 `This server only lets players in through its Velocity proxy`。签名不匹配或数据无法解析的连接同样会被拒绝，日志会写明具体原因。

如果设置了 `velocity-forwarding=true` 但未配置 `velocity-secret`，服务端会在启动时退出并输出相应错误日志。

## 旧版本 {#older-versions}

协议转换插件可以让旧版本的玩家加入服务器。在 Velocity 后面，这些玩家需要与其他玩家相同的凭证：由 Calcite 自己向代理请求玩家数据，并用密钥验证签名。插件只负责转换数据包的格式。

与 Velocity 的现代转发一样，这需要 Minecraft 1.13 或更高版本。更早的版本没有可用于询问的数据包，这些玩家会收到 `This server only lets players in through its Velocity proxy, and that needs Minecraft 1.13 or newer`，日志中也会记录一行。Velocity 的 `legacy` 和 `bungeeguard` 模式支持这些旧版本，但 Calcite 不接受：`legacy` 完全没有凭证，而 `bungeeguard` 只是附带一个令牌，并不对代理提供的玩家信息签名。
