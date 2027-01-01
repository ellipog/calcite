---
title: 配置
description: 与原版一致的 server.properties、Calcite 专用的 calcite.properties、服务器图标以及访问控制列表。
---

# 配置

Calcite 服务端目录结构与原版服务端一致，且按原版方式解析原版配置文件，因此可以直接迁入现有原版服务端目录而无需修改。Calcite 自身的专用配置存放在独立的 `calcite.properties` 文件中。

## server.properties {#serverproperties}

原版配置文件，按原版规则解析：优先按 UTF-8 读取，非合法 UTF-8 时回退至 ISO-8859-1，遵循 Java 的转义、续行与注释规则。缺失或解析失败的配置项会使用默认值。

服务端启动时会按原版行为回写该文件，因此新建服务端会生成包含全部原版配置项的文件，各项均为原版默认值。唯一的例外是 `white-list`：原版默认为 `true`，Calcite 默认为 `false`（[原因](../../../../../rig/differences/properties-whitelist-default.md)）。原版不读取的自定义键会被原样保留。

[server.properties 生成器](https://calcitemc.com/zh/server-properties-generator)可以为新服务器生成该文件，[MOTD 编辑器](https://calcitemc.com/zh/minecraft-motd-editor)可以生成 `motd` 行和图标。

各配置项的作用如下：

| 配置项 | 说明 |
| --- | --- |
| `server-ip`, `server-port` | 监听地址与端口。`server-ip` 留空则监听所有 IPv4 和 IPv6 地址。默认端口为 25565 |
| `online-mode` | 通过 Mojang 验证玩家账号，默认开启 |
| `motd`, `max-players`, `enable-status`, `hide-online-players` | 服务器列表中展示的状态信息 |
| `enable-legacy-status`, `status-contact-details` | 是否响应 1.7 之前版本客户端的服务器列表查询（默认开启），以及随状态信息一并发送的联系方式 |
| `white-list` | 仅允许 `whitelist.json` 中的玩家与管理员加入，默认关闭 |
| `enforce-whitelist` | 开启或重新加载白名单、或有人被移出白名单时，同时踢出已在线但不在白名单中的玩家。默认关闭 |
| `level-name`, `level-seed`, `level-type`, `generate-structures` | 世界目录名以及新世界的生成参数 |
| `generator-settings` | 新建超平坦世界的层与生物群系，JSON 格式，配合 `level-type=minecraft:flat` 使用 |
| `initial-enabled-packs`, `initial-disabled-packs` | 新世界创建时启用和禁用的数据包，按 ID 列出，用逗号分隔 |
| `max-world-size` | 世界边界距 0, 0 的最远距离（单位：方块），默认 29999984，这也是最大值 |
| `gamemode`, `difficulty`, `hardcore` | 支持名称（如 `creative`）或原版数字编号 |
| `force-gamemode` | 玩家每次加入时都切换为 `gamemode` 指定的模式，默认关闭 |
| `spawn-protection` | 服务端有管理员时，距出生点多少格以内只有管理员可以建造，默认 16，设为 0 关闭 |
| `allow-flight` | 不因玩家在生存模式中飞行而将其踢出，默认关闭 |
| `player-idle-timeout` | 踢出连续这么多分钟没有任何操作的玩家。默认 0，即从不踢出 |
| `op-permission-level`, `function-permission-level` | 新管理员的权限等级（默认 4）与数据包函数的权限等级（默认 2） |
| `broadcast-console-to-ops`, `broadcast-rcon-to-ops` | 向管理员告知控制台和 RCON 命令的执行结果，默认开启 |
| `pause-when-empty-seconds` | 无人在线达到该秒数后暂停世界，默认 60，设为 0 或更小则从不暂停。[深度休眠](../hosting.md#deep-sleep)则会关闭服务端 |
| `max-chained-neighbor-updates` | 一次变更最多可引发多少次方块更新，默认 1000000，小于 0 则不限制 |
| `view-distance`, `simulation-distance` | 玩家的视距与世界模拟距离（单位：区块） |
| `network-compression-threshold`, `rate-limit` | 超过阈值的网络包会被压缩；每秒发包数超过 `rate-limit` 的玩家会被踢出 |
| `enforce-secure-profile`, `prevent-proxy-connections`, `accepts-transfers` | 与原版一致的签名聊天、代理检测与跨服转移设置 |
| `chat-spam-threshold-seconds`, `command-spam-threshold-seconds` | 限制玩家短时间内连续发送聊天消息与命令的速率 |
| `log-ips` | 设为 `false` 时日志中的所有地址均记录为 `IP hidden` |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `require-resource-pack`, `resource-pack-prompt` | 向玩家推送的资源包配置 |
| `enable-code-of-conduct` | 玩家加入前按其客户端语言展示 `codeofconduct/` 目录下的 `.txt` 行为准则并要求确认 |
| `bug-report-link` | 游戏暂停菜单中“报告漏洞”按钮指向的链接 |
| `region-file-compression`, `sync-chunk-writes` | 区域文件的压缩与写入同步方式 |
| `entity-broadcast-range-percentage` | 玩家可见实体的距离百分比（相对于各类实体的默认广播距离） |
| `max-tick-time` | 单个游戏刻超时达到该毫秒数时停止服务端并向 `crash-reports/` 写入崩溃报告。只是落后的服务端会继续运行。默认 60000，设为 `-1` 可关闭 |
| `enable-rcon`, `rcon.port`, `rcon.password` | 远程控制台。默认关闭，密码为空时也保持关闭。端口为 25575 |
| `enable-query`, `query.port` | 通过 UDP 响应 GameSpy 4 查询。默认关闭。端口为 25565。是否列出插件由 `calcite.properties` 中的 `query-plugins` 决定 |
| `management-server-enabled`, `management-server-host`, `management-server-port`, `management-server-secret`, `management-server-allowed-origins`, `status-heartbeat-interval` | 管理服务器：监听地址（默认 `localhost`）、端口（0 表示自动选择空闲端口）、客户端登录用的 40 位字母和数字（首次写入该文件时生成）、允许的 Web 来源，以及发送状态通知的间隔秒数（0 表示不发送）。默认关闭 |
| `management-server-tls-enabled`, `management-server-tls-keystore`, `management-server-tls-keystore-password` | 管理服务器的 TLS，默认开启，使用 PKCS #12 密钥库。密码也可以改放在环境变量 `MINECRAFT_MANAGEMENT_TLS_KEYSTORE_PASSWORD` 中。仅支持 TLS 1.3（[原因](../../../../../rig/differences/management-server-tls.md)） |
| `text-filtering-config`, `text-filtering-version` | 用于聊天、告示牌和书的文本过滤服务。版本 0（默认）可用。版本 1，即 Player Safety Service，目前还无法登录 |
| `allowed-connection-ids` | 仅允许地址带有其中某个 `_id` 值的连接，多个值用逗号分隔。留空则允许所有连接 |
| `key-rotation-period-seconds` | 登录加密所用密钥的更换间隔（秒），默认 60，设为 0 则每次登录都更换 |
| `use-native-transport`, `enable-jmx-monitoring` | 在 Calcite 中不起作用：它们用于设置原版的 JVM |

为防范洪水攻击，Calcite 同时最多保持 `max-players` + 256 个游戏连接、32 个 RCON 连接和 32 个管理客户端，超出的连接会被关闭。

## calcite.properties {#calciteproperties}

Calcite 专用配置文件，格式与解析规则与 `server.properties` 相同。若文件不存在，服务端会自动生成一份，所有项均设为默认值并附带注释说明：

<!-- calcite.properties -->

导致服务端无法启动的错误配置（例如启用了转发但未提供密钥）会记录为 `Failed to start the minecraft server: ...`。

## 服务器图标 {#the-server-icon}

放置在 `server.properties` 同级的 `server-icon.png` 会作为图标显示在服务器列表中。与原版校验规则一致，图片必须为 64 × 64 像素的 PNG 格式。

## 访问控制列表 {#who-may-join}

Calcite 启动时会按原版格式读取以下名单文件；若文件不存在，则创建空文件：

| 文件 | 内容 |
| --- | --- |
| `whitelist.json` | 开启 `white-list=true` 时允许加入的玩家（按 UUID 与名称） |
| `ops.json` | 管理员列表，包含权限等级 `level` 以及是否可无视人数上限加入的 `bypassesPlayerLimit` |
| `banned-players.json` | 封禁玩家列表，包含封禁原因及到期时间（如有） |
| `banned-ips.json` | 封禁 IP 地址列表 |

被拒玩家的提示文案与原版一致：告知已被封禁及原因与期限、不在白名单中或服务器已满。`ban`、`pardon`、`whitelist`、`op` 和 `deop` 命令会像原版一样更新并保存这些文件。手动修改名单文件后需重启服务端才会重新加载（白名单也可通过 `whitelist reload` 重新加载）。

## 登录频率限制 {#tries-to-log-in}

原版不对单个地址的登录尝试频率设限。在公开服务器上，可以在 `calcite.properties` 中设置 `login-throttle=4000`，拒绝距离上次尝试不足 4 秒的同一地址登录请求，并提示玩家稍候重试。

此外，每个地址最多可以有 32 个玩家尚未加入游戏的连接，服务器列表的状态查询也计算在内。超出的连接会立即关闭，日志中每个地址每分钟最多记录一次。IPv6 地址按整个 /48 网段合并计算。已加入游戏的玩家不计入，因此同一地址可以有任意数量的玩家在线。上限由 `pending-connections-per-address` 设置，`0` 表示不限制，与原版一致。

`127.0.0.1` 和私有网络的地址（包括 Tailscale 的 `100.64.0.0/10`）不受限制，因为自行运行的代理或隧道可能会让所有玩家都使用这样的地址。开启 `velocity-forwarding` 后，所有地址都不受限制。如果外部的代理或隧道让所有玩家共用一个公网地址，请调高上限。

## 加载缓慢的资源包 {#slow-resource-packs}

通过 [Refract](older-versions.md#calcite) 等插件加入的 1.12.2 及更早版本，在加载资源包时会停住，直到加载完才会响应。在较慢的电脑上，这可能超过原版等待响应的 15 至 30 秒。因此，对于使用这些版本并收到资源包的玩家，Calcite 会多等一段时间。

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `resource-pack-load-seconds` | `120` | 由插件放行的 Minecraft 1.12.2 及更早版本，在加载资源包时可以不响应的秒数，范围 0 至 600。其他玩家的时间与原版相同，设为 `0` 时它们也一样 |

如果连接在此期间中断，玩家最多可能在这段时间内仍显示为在线。从 1.13 起，游戏在加载期间仍会响应，因此没有额外的时间。

## 延迟到达的移动 {#late-moves}

服务端或玩家的连接短暂卡顿时，该玩家的多次移动会同时到达。原版会把移动较快的玩家拉回，例如使用激流三叉戟或鞘翅时。只要次数不超过玩家在这段时间内能完成的次数，且每次都不超过单次移动允许的距离，Calcite 就会接受这些移动。

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `late-move-ticks` | `10` | 一次最多接受多少 tick 的延迟移动，范围 0 至 20。数值越大，对网络较差的玩家越友好，但改装客户端一次也能移动得更远。设为 `0` 时，移动检查与原版完全一致 |

## 未签名的聊天 {#unsigned-chat}

在 `enforce-secure-profile=true` 下，每条聊天消息都必须由玩家的游戏签名。通过 [Refract](older-versions.md#calcite) 等插件加入的 1.19.2 及更早版本玩家，无法以可验证的方式签名，因此他们的消息会被拒绝。

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `unsigned-chat-for-older-versions` | `false` | 允许 1.19.2 及更早版本的玩家不签名就聊天。其他玩家仍须签名 |

代价：

- 任何玩家只要用旧版本加入，或用自称旧版本的修改版游戏加入，就能不签名聊天。开启后，是否签名由玩家自己决定。
- 这些消息无法向 Mojang 举报，玩家也不能在游戏的社交界面中将其隐藏。选择了“仅显示安全的聊天”的玩家，以及账户只允许与好友聊天的玩家，也会看到这些消息。封禁、`/msg` 和聊天插件对他们的作用与其他玩家相同。
- 只有服务器自身的登录验证能说明消息是谁写的。日志会为他们的聊天和 `/me` 标上 `[Not Secure]`。私聊和队伍消息不会记入日志。

在 `enforce-secure-profile=false` 或 `online-mode=false` 下，所有人都无需签名，此设置不起作用。

## 反矿透 {#anti-xray}

矿透客户端绘制世界时会去掉石头，于是服务器发给它的每一块矿石和每一个埋着的箱子都一览无余。Calcite 的反矿透不再发送任何玩家都看不到的东西。它默认关闭，分为几层，各自在 `calcite.properties` 中开启；其他几层都需要 `hide-ores=true`。

- `hide-ores=true`：值得寻找的方块（矿石、箱子等容器、刷怪笼之类）若六面都被完整的不透明方块围住，就以该维度自己的石头发送：花岗岩里的矿石发成石头，主世界 y 0 以下的发成深板岩。没被围住的方块照原样发送。隐藏方块旁边的方块被破坏、烧掉、炸掉或推走时，隐藏的方块会在同一刻以原样发送，所以玩家不会看到任何异样。被隐藏的箱子的方块实体也不会发送，区段的调色板也从不列出被隐藏的方块种类。
- `hide-ores-decoys=veins`：在深处的岩石里各处加入小股假矿脉，种类都是该高度会生成的矿石；`full` 把足够深的每块岩石都以矿石发送（真矿也在其中），矿透客户端只能看到一堵矿墙。离空气、流体或可透视方块 5 格以内的方块从不造假；挖掘接近的假矿会在玩家挖到之前恢复原样发送，所以挖矿时永远看不到假矿。
- `hide-ores-raycast=true`：洞穴墙上天空光照不到的同类方块也会隐藏。玩家所在区段 3 个区段（48 格）以内的，只在他们视线能到达时才发送给他们；更远处直到视距边缘的，则按与他们所在洞穴相连的洞穴发送。它每刻都要为每位玩家在两个后台线程上计算，是开销最大的一层。
- `hide-ores-extra-blocks`：额外要隐藏的方块，按 ID 列出，用逗号分隔。

区块隐藏什么只取决于它的方块，与谁在看无关，因此区块数据包只在编码数据包的线程上计算一次，所有收到它的玩家共用。关闭反矿透时，每个数据包与之前逐字节相同。

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `hide-ores` | `false` | 把被围住的矿石、箱子、刷怪笼等以周围的石头发送 |
| `hide-ores-decoys` | `false` | `false`、`veins` 或 `full`：深处岩石里的假矿石。`true` 视为 `veins` |
| `hide-ores-raycast` | `false` | 洞穴墙上黑暗处的也隐藏，直到玩家能看到 |
| `hide-ores-extra-blocks` | 空 | 额外要隐藏的方块，按 ID 列出，用逗号分隔，例如 `vault,trial_spawner` |

修改在下次启动时生效，服务器启动时会说明开启了哪些。反矿透开启时，`/mspt` 会多一行显示它的耗时。

插件只能更改 `calcite.properties` 中的这四项设置。插件必须在 `plugin.toml` 中申请 `ore_settings`，你还必须在 `plugins/capabilities.toml` 中显式授予此能力，即使设置了 `require-trusted-plugins=false` 或插件已受信任。请将 `oretools` 换成插件的 ID。

```toml
[plugins.oretools]
grant = ["ore_settings"]
```

若同时列在 `deny` 中，则拒绝优先。重启后新授权生效。日志会记录插件 ID 和新旧值，或写入错误。已保存的更改在下次启动时生效。请使用已有且可写的 UTF-8 文件 `calcite.properties`，大小最多 256 KiB。每个要修改的键只能定义一次，并且必须写在一行内。

## 种子破解 {#seed-cracking}

世界的种子决定了矿石、结构和战利品的位置。只要知道种子，或者根据游戏客户端看到的内容把它推算出来，就能离线绘制整个世界的地图，直奔钻石、要塞和远古城市。Calcite 是开源的，它如何由种子生成世界也不是秘密。

在 `calcite.properties` 中设置 `seed-protection=true` 后，Calcite 会用一把密钥而不是种子来放置矿石（包括大型铁矿脉和铜矿脉）、其他地物、结构、结构内部的房间与宝藏，以及没有自己种子的战利品（例如宝库奖励、钓鱼和掉落物）。地形、生物群系和洞穴仍然由种子决定，所以世界的样子和玩法都不变，玩家也察觉不到任何区别。这样一来，已知或被破解的种子只能说明山在哪里，却说明不了任何贵重物品在哪里。它不能阻止透视（x-ray）。

- 密钥在服务器首次以此设置开启启动时生成，并立即保存到世界文件夹中的 `data/calcite/worldgen_secret.dat`。它永远不会发送给玩家，也不会被写入日志或显示出来。请把它和世界一起备份，分享世界副本时不要包含它：拿到它的人可以重新推算出所有位置。
- 只有在开启期间生成的区块才按密钥放置。在已经游玩过的世界中开启时，已生成的内容保持不变。新区块与旧区块相邻处可能会截断矿脉或树木，就像更换种子时一样。`/locate` 和末影之眼只会找到按密钥放置的结构，因此此前在已探索区域生成的村庄将不再被它们找到。
- 再次关闭后，新区块重新按种子生成；再次开启后，继续使用同一把密钥。
- 如果密钥文件丢失，下次开启此设置启动时会生成新密钥，之后的新区块会与旧区块的放置方式不同。如果文件存在但无法读取，服务器不会启动，并提示放回备份或删除该文件。
- 世界仍是普通的世界：原版可以打开它，会忽略密钥文件，并按种子生成新区块。
- `/seed` 仍会向管理员显示种子。
- 开销为每个区块几微秒，且只在生成区块时产生。

## 大规模 TNT 爆炸 {#big-tnt-explosions}

成千上万个 TNT 同时爆炸时，原版会在各自到期的那个 tick 内算完所有爆炸，期间服务端完全停住。在 `calcite.properties` 中设置 `tnt-max-tick-time=20` 可让服务端继续运行：一个 tick 用时达到 20 毫秒后，还没轮到的 TNT 会等到下一个 tick。

- 所有 TNT 最终都会爆炸，爆炸也仍会推动等待中的 TNT。只是最后一个爆炸得更晚，玩家会看到等待中的 TNT 停在空中。
- 每个 TNT 等待的 tick 数相同，并且每个 tick 至少留给 TNT 5 毫秒。
- TNT 之后还有该 tick 的其他处理，所以 tick 的实际用时会比设置值长。因此多数服务器适合设为 20，而不是 50。
- 只要所有 TNT 都能在限定时间内处理完，爆炸发生的 tick 就与原版一致。处理不完时，TNT 大炮可能会打偏。如果这比卡顿更重要，请保持关闭。

默认关闭。服务端录制输入期间，此设置不起作用。

## 卡服机器 {#lag-machines}

有些机器专门用来拖慢服务端，有些农场则会无意中造成同样的后果。`calcite.properties` 中有两项设置，可限制原版没有上限的内容。两者默认都关闭。

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `vehicle-crowd-limit` | `0` | 每辆矿车或每艘船在一个 tick 内最多推动多少其他矿车和船。在原版中，堆在一起的矿车和船会互相推动，数量翻倍，耗时就变为四倍。多数服务器适合设为 `24`。`0` 表示不限制 |
| `falling-block-limit` | `0` | 一个维度中最多可同时下落多少沙子、沙砾、铁砧等方块。超出的方块会留在原处，等其他方块落地后再下落。多数服务器适合设为 `5000`。`0` 表示不限制 |

- 设置 `vehicle-crowd-limit` 后，超出上限的矿车和船在该 tick 内会互相穿过。同一处数量较少时，表现与原版一致。
- 设置 `falling-block-limit` 后，所有沙子最终仍会落下，只是更晚。达到上限前，方块的下落与原版一致。达到上限时掉落的钟乳石可能碎成几段，每段都会掉落一个物品。

## 多线程 {#multithreading}

区块的生成、光照计算、加载和保存，以及数据包的编码和压缩，都在各自的线程上进行。有三个或更多处理器时，如果某个维度中的玩家相距较远（约 30 个区块以上），服务端还会把每个 tick 的一部分工作分给多个线程：自然生成、随机刻（例如作物生长）以及雨雪。实体的 tick 始终由一个线程执行，因此所有玩家都在同一处时没有变化。

这时生物生成和作物生长仍遵循原版的规则和速率，但位置不会与原版选出的完全相同。

要关闭它，请在 `calcite.properties` 中设置 `parallel-regions=false` 并重启服务端。默认值 `auto` 取决于服务端可用的处理器数量；设为 `true` 则在只有一个或两个处理器时也会开启。服务端启动时会在日志中输出 `parallel-regions（多线程区域）：已开启` 或 `parallel-regions（多线程区域）：已关闭`。

## 语言 {#language}

Calcite 自身的命令、游戏内提示（热重启与崩溃快捷栏提示、重连与升级通知、预生成进度）以及 Calcite 样式控制台和服务端日志支持英语（`en`）、简体中文（`zh`）、日语（`ja`）、西班牙语（`es`）、巴西葡萄牙语（`pt`）、挪威书面语（`nb`）、瑞典语（`sv`）、德语（`de`）和波兰语（`pl`）。

`calcite.properties` 默认设置为 `language=auto`：

- 游戏内每位玩家会自动按其 Minecraft 客户端语言接收 Calcite 提示，暂未覆盖的语言回退至英语。
- 交互式终端会自动识别系统语言环境变量（`LC_ALL`、`LC_MESSAGES`、`LANG`）；输出至管道、托管面板和 `logs/latest.log` 时继续保持原版格式兼容。
- 显式设为 `language=zh`、`ja`、`es`、`pt`、`nb`、`sv`、`de`、`pl` 或 `en`（也支持 `zh-CN`、`pt-BR`、`nb-NO`、`sv-SE` 等标准标签）即可固定服务端语言。
- 管理员与控制台可通过 `/language [auto|en|zh|ja|es|pt|nb|sv|de|pl]` 实时查看或切换语言。
- 若在 `calcite.properties` 中自定义修改了重启或崩溃提示文案，服务端会原样保留自定义文本而不会覆盖。

## 心跳检测 {#heartbeat}

为了在不收集任何指标的情况下统计活跃的 Calcite 服务端数量，服务端会在启动 3 分钟后及之后每小时向 `https://calcitemc.com/api/heartbeat` 发送一次极小的 HTTPS POST 请求。请求体仅包含保存在 `cache/heartbeat-id` 中的随机实例 UUID：

```json
{"id":"123e4567-e89b-42d3-a456-426614174000"}
```

不会发送其他任何信息：不包含操作系统或硬件信息、玩家数量或名称、世界名、MOTD 或端口地址。接收端已关闭 HTTP 访问日志并移除转发 IP 请求头，仅记录 `(id, last_seen)` 用于统计 90 分钟窗口内的活跃服务端数。此外还会保存每天的最高数量。[首页](https://calcitemc.com/zh)会显示这两个数字。

心跳在后台线程中运行并设有短超时，离线时静默失败，且不会在 `--replay` 或测试套件中运行。如需关闭，可在 `calcite.properties` 中设置 `heartbeat=false`。

## 更新与跨版本升级 {#updates-and-upgrades}

Calcite 将同版本更新与跨 Minecraft 大版本升级分开处理：

- `update` 会下载当前 Minecraft 版本对应的最新每夜构建（如果服务端跟随稳定版，则为最新的稳定版），直接根据 `https://github.com/ellipog/calcite/releases/download/<tag>/SHA256SUMS` 校验 SHA-256 哈希，将当前二进制及其旁边的 Wasmtime 库备份为 `calcite.prev` 和 `libwasmtime.so.prev`（Windows 上为 `wasmtime.dll.prev` 和 `calcite.pdb.prev`，macOS 上为 `libwasmtime.dylib.prev`），一并替换为新文件并执行热重启而不踢出玩家（支持 Linux 和 macOS；Windows 会重命名正在运行的 `.exe` 并正常重启）。不带 Wasmtime 库的构建（例如 26.3 的构建）不会改动服务器旁边的库。使用 `update check` 仅检查不安装，`update <tag>` 指定构建（例如 `update 1.0.0`），`update rollback` 恢复之前的二进制和库。如果某次更新被中断并已撤销，正在运行的二进制和库已经是更新前的版本，`update rollback` 会提示没有可回滚的更新并保持不变。如果上一次变更包含插件，`update rollback` 还会在重启时恢复 `plugins/` 和 `plugins-data/`；如果只变更了插件，则不改动服务端程序（见[升级与回滚中的插件](../hosting.md#plugins-across-upgrades-and-rollbacks)）。`update --plugins` 还会更新已安装的插件。它会先检查 `calcite.properties` 选定的插件目录（见[插件目录](#the-plugin-directory)），检查失败则停止更新。
- `update channel` 会显示服务端跟随每夜构建还是稳定版，`update channel release` 和 `update channel nightly` 用于切换。它们修改的是 `calcite.properties` 中的 `update-channel`，默认值为 `auto`：运行每夜构建时跟随每夜构建，运行稳定版时跟随稳定版。切换本身不会安装任何内容。如果服务端运行的每夜构建含有最新稳定版没有的改动，`update` 会说明情况而不安装任何内容，除非加上 `--force`（[每夜构建与稳定版](start.md#nightlies-and-stable-releases)）。
- `upgrade`（或 `upgrade <version>`）用于升级到更新的 Minecraft 版本（不允许降级）。在备份或下载任何内容之前，它会将 `plugins/` 中的每个插件与目标版本对照：`api_version` 中的插件 API 主版本、固定的 `mc_version` 以及固定的 `protocol` 编号。它会列出每个不兼容的插件及原因，并把因目标的插件 API 版本或协议未知而无法检查的插件单独列为一行，然后停止。在 `releases.json` 提供协议之前发布的版本没有协议，因此升级到这类版本时，固定了 `protocol` 的插件总会让升级停止。`upgrade <version> --force` 可强制继续；`--no-plugins` 不会跳过检查。如果有插件以 WASM 运行，它接着会下载要升级到的版本，并检查这些插件能否都用该版本的 Wasmtime 库编译。只要有一个不能，升级就会停止，`--force` 也不会跳过这项检查。之后默认会将世界目录备份至 `backups/pre-upgrade-<from>-<timestamp>/`，有插件时还会将 `plugins/` 和 `plugins-data/` 备份至 `backups/pre-upgrade-<from>-<timestamp>-plugins/`（`--no-backup` 可同时跳过两者），随后向玩家发送新版本提示并启动升级后的二进制。插件更新目前还不包含在升级中。执行 `upgrade check` 可列出更新的 Minecraft 版本。

Legacy x86-64-v2 构建（见[下载每夜构建](start.md#download-a-nightly)）只会更新或升级到 Legacy 构建。若要安装的版本没有 Legacy 归档，`update` 和 `upgrade` 会在备份或下载任何内容之前停止并给出提示，绝不会安装需要 AVX2 的 Standard x86-64-v3 构建。

版本发现通过 `https://calcitemc.com/api/releases.json` 读取，避免共享托管 IP 触发 GitHub API 速率限制；所有归档与校验文件仍直接从 GitHub Releases 下载。

只有 `upgrade` 会升级到更新的 Minecraft 版本。`update` 可以自动运行，由 `calcite.properties` 中的两项设置控制：

- `auto-update` 默认为 `check`，有更新的构建时在控制台提示。`apply` 会安装它，`off` 则既不提示也不安装。启动 15 秒后检查一次，此后每 6 小时检查一次。设置了环境变量 `CI` 或 `GITHUB_ACTIONS` 时，自动更新处于关闭状态。
- `auto-update-when` 默认为 `anytime`。设为 `empty` 时，`apply` 会等到无人在线再进行。

通过 RCON 执行 `update` 和 `upgrade` 需要 `restart-into-from-rcon=true`；`update check`、`upgrade check` 和不带参数的 `update channel` 则不需要。

## 插件 {#plugins}

插件可以向选定的玩家显示虚拟界面，而不更改世界记分板。

默认设置 `plugin-reload-registry-policy=refuse` 要求使用 `/restart` 才能应用同步注册表的变更。设为 `reconfigure` 后，可以在不让玩家断线的情况下追加条目或对物品进行[兼容的修改](../plugins/registries.md#items-on-vanilla-clients)。现有 ID、方块状态范围和句柄保持不变。插件还可以替换、停用或恢复自己注册的以原版物品为基础的物品。除了插件自身的配方外，对现有条目的其他修改以及对网络钩子的更改仍需 `/restart`。录制或回放期间不允许重载。

使用 `reconfigure` 时，插件可以在执行 `/plugin reload` 时新增、修改或移除自己的[配方](../plugins/registries.md#recipes)。如果只有配方发生变化，玩家可继续游戏，客户端无需重新配置。

[在线重载](../plugins/reloading.md#services)导出服务的插件时，服务器还会检查新版本能否保留调用方正在使用的句柄。

`/plugin install <id>` 可以安装商店中的插件，见[安装插件](installing-plugins.md)。如果要自己添加，请把插件放在 `server.properties` 旁边的 `plugins/` 中：

| 内容 | 加载方式 |
| --- | --- |
| `name.calcite` | zip 包，包含 `plugin.toml` 和以下至少一项：`plugin.wasm`、`native/` 下的原生库或 `src/` 下的源码。`data/` 和 `assets/` 可选 |
| `name.wasm` | 独立的 WASM 模块，可在同一目录下放置清单 `name.toml` |
| `name.so`、`name.dll`、`name.dylib` | 原生库；如有 `plugin.toml`，以 `name.toml` 的形式放在旁边 |
| 含 `plugin.toml` 和 `calx.toml` 的文件夹 | 受信任的源码；开启 `compile-source-plugins` 或以 `--dev` 启动时构建，并缓存到 `cache/plugins/` |

安装 WASM 插件时**二选一**：使用 `plugins/hello.calcite`，zip 根目录只放 `plugin.toml` 和 `plugin.wasm`；或将 `plugins/hello.wasm` 和 `plugins/hello.toml` 放在一起。

默认情况下，未列入 `trusted-plugins` 的插件优先运行包内的 `plugin.wasm`，没有时使用匹配的原生库。已列入的插件优先使用与服务端操作系统和 CPU 匹配的原生库（例如 `native/linux-x64.so`）。没有匹配的原生库时，如果包内有 `plugin.wasm`，则使用它。

设为 `require-trusted-plugins=true` 会启用严格模式：服务端拒绝加载未列入的预编译原生库，要求在 `plugins/capabilities.toml` 中为高权限能力显式授权，并且只加载受信任原生插件自带的 `data/` 包。此模式下，即使包内有 `plugin.wasm`，未列入名单且带匹配原生构建的插件包也会被拒绝，除非通过 `wasm-plugins` 选择 WASM。

若要改用插件的 `plugin.wasm`，把它的 ID 加入 `wasm-plugins`（以逗号分隔）。这样即使它有原生构建或不在 `trusted-plugins` 中，也会以 WASM 运行；列出的插件若没有 `plugin.wasm`，则不会加载。`wasm-plugins=*` 对所有带 `plugin.wasm` 的插件生效。没有它的插件按没有此设置时的方式加载，控制台会提及一次（“以原生方式运行：它没有可供 wasm-plugins=* 使用的 WASM 构建”）。`*` 和 ID 可以同时使用：列出但没有 `plugin.wasm` 的 ID 仍会被拒绝。

强制以 WASM 运行的插件保留其权限：在 `require-trusted-plugins=true` 下，与原生方式相同，受信任的插件仍获得它请求的除 `session_op`、`action_audit`、`udp_listen`、`tcp_listen`、`mine_from_origin`、`mining_observer`、`visibility_control`、`reserved_loot`、`ore_settings`、`pause_hold`、`mine_as_player` 和 `protect_mining` 外的全部权限，且每项权限在 WASM 下都可用。它的 `data/` 包不会加载，因为只有原生插件才会加载包内的 `data/` 包。它的运行方式还有以下不同：

- `usize` 和 `isize` 是 32 位，而不是 64 位。
- `plugin-heap-mb` 限制的是它每个实例的内存，而不是单次调用占用的内存。这部分内存在调用之间保留，且不会缩小。它的调用共用一个实例，地形插件另有最多 16 个实例用于世界生成阶段。
- 超出时间预算的调用会在当前位置被停止，大约超出 1 ms（Windows 上为 16 ms）。原生调用只有在带燃料构建时才会在燃料耗尽时被停止，返回过晚的调用计为一次故障。
- 发生 panic、陷阱或调用因超出预算被停止后，插件的下一次调用会在新的实例中运行，因此它保留在自己内存中的内容会丢失。服务器替它保管的内容（例如数据和任务）会保留。请求 `hold_tick` 的插件（例如从 Java 转换来的插件）会在该刻结束时从头重新启动，并丢失未保存的内容。

回放会用当前的 `calcite.properties` 运行 `plugins/` 中的插件，而不管录制时运行的是什么。用不同的 `wasm-plugins` 回放录制，只有在两种构建行为相同时才会一致。

Wasmtime 是共享库，与插件清单无关。加载首个 WASM 插件时，服务器先检查 `CALCITE_WASMTIME` 指定的文件，再到服务器可执行文件所在目录查找 `libwasmtime.so`、`wasmtime.dll` 或 `libwasmtime.dylib`，不会自动下载 Wasmtime。

插件包内的条目名称不能重复。插件包在磁盘上的大小和解压后的总大小均不得超过 512 MiB。解压后每个条目不得超过 128 MiB，其中 `plugin.wasm` 不得超过 256 MiB，`plugin.toml` 不得超过 1 MiB。原生插件每次调用最多可写入 128 行、64 KiB 的日志，消息内的换行也计入行数。

服务端启动时会并行读取插件，并按依赖关系所需的顺序加载，控制台会显示每个插件的耗时。插件的某次调用发生 panic 或超出 `plugin-tick-budget-ms` 时，只会停止这次调用，不会停止服务端，并在 `crash-reports/plugin-<time>-<id>.txt` 中留下报告。在 `plugin-fault-window-seconds` 内出现 `plugin-fault-limit` 次此类故障后，插件会被停用，并在聊天中通知管理员。设为 `plugin-fault-limit=0` 时不会停用任何插件，`plugins/capabilities.toml` 中的 `fault-limit` 则为单个插件设置上限（[故障](../plugins/capabilities-and-budgets.md#faults)）。负责权限的插件被停用后，在它重新加载或其他插件接管之前，只有 4 级管理员保留原本开放的插件权限。设为 `plugin-permission-fallback=true` 可改用各项权限的默认值，玩家可能因此获得原本被拒绝的权限。如果 `plugins/overrides.toml` 中的 `permissions` 指定了有效的插件 ID，但没有插件接管权限，也适用这条规则。如果启动时出现这种情况，Calcite 会在日志中记录警告。更正指定的插件 ID 后，请重启服务器。Calcite 在启动时检查此设置，重载的插件接管、继续管理或放弃权限管理时也会检查。

预算计算的是插件的调用在其线程上占用的 CPU 时间，因此机器忙于其他工作的时间（例如过载或使用交换空间时）不算在插件头上。实际耗时超过预算的四倍（且不少于等待限额）时，无论 CPU 时间多少，插件都算超出预算，这样休眠或等待锁、I/O 的插件也会被发现。等待限额由 `calcite.properties` 中的 `plugin-call-wait-ms`（默认 1000 ms，50 到 10000）设置，`plugins/capabilities.toml` 中 `[plugins.<id>]` 下的 `wait-ms` 可为单个插件单独设置。可占用 tick 的插件和 live 实例保留原有的较长限额。在 Linux 和 Windows 上，实际耗时不包括机器让线程等待的时间，例如所有处理器都在忙或容器的 CPU 限额已用完时。由于系统不提供这段时间的长短，在 Windows 上，如果线程在差不多同一时间也休眠过或等待过别的东西，这段时间会计入；在 macOS 上则始终计入。如果服务端为守住自身的 tick 截止时间而中止某次调用，而插件的预算尚未用完，该调用的效果会被丢弃，但不计为故障。`plugin-worldgen-budget-ms`（默认 500）是插件生成的区块在每个阶段的预算。

`plugin-terrain-tickets` 限制所有插件共享的待处理和生效中的[地形请求](../plugins/api/world.md#terrain_request)总数，默认值为 16，最小值为 1。每张票据最多等待 100 刻让目标区块完全加载。区块完全加载后，`plugin-terrain-ready-ticks`（默认 100，最小 1）控制票据的保留时长：设为 100 或更小时，会缩短剩余时间但不会延长；设为大于 100 时，会将已加载的区块保持对应刻数。较短的保留时间适合后台生成，但也可能导致插件尚未读取区块，区块就已卸载。调高这两项设置会允许同时生成或保留更多区块，也可能增加内存占用和世界存档大小。

默认情况下（`require-trusted-plugins=false`），Calcite 会授予 `plugin.toml` 中声明的已知能力，但 `ore_settings`、`pause_hold` 和 `deny` 中列出的能力除外。Calcite 会在启动时记录授予的高权限能力。设为 `require-trusted-plugins=true` 时，高权限能力在 `plugins/capabilities.toml` 中授予；该文件也可用于收回权限或为插件单独设置预算（如果该文件存在但无法读取或解析，在修复之前不会加载任何插件）：

```toml
[plugins.homes]
grant = ["console"]
deny = ["files"]
tick-budget-ms = 20
heap-mb = 512
```

导出服务的插件在其他插件的调用中运行，任何插件都可以调用它。对服务的每次调用都在上限处被停止，上限是该服务的 tick 预算与调用方剩余量减去 1 ms 两者中较小的那个，调用方最多为此付出这么多。CPU 时间超过上限 2 ms 以上（Windows 上的 WebAssembly 服务为 18 ms）才结束的服务算服务出错，而不是调用方出错；实际耗时超过上限四倍（且不少于等待限额）的服务也是如此。这个实际耗时（包括该服务自己调用的服务的实际耗时）的上限不会超过调用方自身实际耗时限额（预算四倍与等待限额中较大者）中剩余的部分（调用方此前调用的服务的实际耗时也计入其中），也不会少于超过上限 2 ms；这部分用完后，调用方的服务调用会被拒绝。不过 tick 会等到服务停止：WebAssembly 服务在超过上限约 1 ms 内被停止，在系统计时器以 15.6 ms 为步长的 Windows 上为 16 ms 内；原生服务在燃料耗尽时被停止，其代码相对燃料运行得越慢，停止得越晚。像休眠的原生服务那样超过上限更多而出错的服务，每次都会让 tick 停顿更久，直到它的出错次数使其插件被禁用：按默认设置，一分钟内 5 次即被禁用。

打开预编译原生库时，代码可能在 Calcite 检查之前就已执行。未列入信任列表的原生插件也在没有沙箱的情况下运行，Calcite 会在加载未列入的原生库时记录警告，并在 `require-trusted-plugins=false` 自动授予高权限能力时在启动日志中列出它们。无论原生库是单独提供还是包含在 `.calcite` 包中，都只应在信任该二进制文件时将插件 ID 加入 `trusted-plugins`。在严格模式（`require-trusted-plugins=true`）下，未列入的插件只获得 9 项基础权限或 `plugins/capabilities.toml` 中显式授予的权限，受信任的插件则获得除 `session_op`、`action_audit`、`udp_listen`、`tcp_listen`、`mine_from_origin`、`mining_observer`、`visibility_control`、`reserved_loot`、`ore_settings`、`pause_hold`、`mine_as_player` 和 `protect_mining` 外的所有请求权限，这 11 项必须在 `plugins/capabilities.toml` 中显式授予。

开发时，只将源码可信的插件 ID 加入 `trusted-source-plugins`，用逗号分隔。这允许使用 `--safe-only` 构建，不会授予额外的宿主权限，也不允许加载预编译库。它不是沙箱：即使是辅助模块也能写入文件或停止服务端。使用 `unsafe`、`extern`、C（`[c]`）或额外依赖的插件需要改用 `trusted-plugins`。

`--dev` 和 `compile-source-plugins` 都不会自动信任插件。对于文件夹、包内源码和缓存的构建，Calcite 都会检查信任设置，并根据构建记录校验缓存的库。请确保 `plugins/` 和 `cache/plugins/` 由服务端控制。`cache/plugins/compiled/` 保存 WebAssembly 插件编译后的代码，这样启动时无需重新编译。它占用的空间最多约为 `.wasm` 文件的三倍，可以在服务端停止时删除。导致服务端崩溃的插件会被隔离，直到执行 `quarantine release <id>`。

[相机和边界](../plugins/virtual-objects.md#camera-and-border)按玩家设置。[声音和粒子](../plugins/worlds-and-blocks.md)可以发送给单个玩家或附近玩家。

### 插件资源包 {#plugin-resource-packs}

插件可以通过两种方式向玩家提供资源包。玩家都从游戏端口下载，因此无需任何设置。

**由插件的 `assets/` 目录生成的资源包**会提供给每位加入的玩家，与服务端的 `resource-pack` 分开。玩家可以拒绝。Calcite 会合并已启用插件的包或源码目录中的 `assets/`。如果两个插件提供相同路径，最后加载的插件优先，冲突会记入日志。插件重载或热重启后，只有内容有变化时，在线玩家才会收到新的资源包。原版 `/reload` 不会重新生成它。如果不需要这个资源包，请将 `plugin-resource-pack-assets` 设为 `false`。

**插件发布的资源包**在服务端运行期间提供给插件告知了地址的玩家。插件作者请参阅[资源包](../plugins/resource-packs.md)。

Calcite 在 `cache/plugins/packs/` 中为每个由游戏端口提供的资源包保留一份副本，并在资源包被替换或撤回、插件停止运行或服务端停止时将其删除，因此移除插件后不会留下副本。`calcite.properties` 中有以下相关设置：

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `plugin-resource-pack-assets` | `true` | 是否向玩家提供由插件的 `assets/` 目录生成的资源包 |
| `plugin-resource-pack-url` | 空 | 所有资源包地址的开头部分，用于玩家无法从加入服务器时所用的地址下载的情况。由游戏端口响应该 URL 下的请求；如果设置了 `plugin-resource-pack-bind`，则由该监听地址响应 |
| `plugin-resource-pack-bind` | 空 | 供资源包单独使用的监听地址和端口，例如 `127.0.0.1:8660`，适用于会将请求转发到此处的 Web 服务器或反向代理。请同时将 `plugin-resource-pack-url` 设为玩家能访问的地址。代理必须原样转发 URL 路径 |
| `plugin-resource-pack-downloads-per-address` | `16` | 同一 IP 地址可同时从游戏端口下载的资源包数量。`0` 表示不限制 |

- **Velocity：**客户端连接的是代理，而代理无法分发资源包。在设置 `plugin-resource-pack-url` 之前，玩家不会收到由 `assets/` 目录生成的资源包，插件也得不到自己资源包的地址。请填写能直接访问此服务端的地址，例如 `http://203.0.113.5:25566/`，或填写会将请求转发到此服务端的 Web 服务器。
- **隧道和其他 TCP 代理：**如果它们原样转发连接，则无需设置。如果它们使所有玩家看起来都来自同一 IP 地址，请调高 `plugin-resource-pack-downloads-per-address`，或将其设为 `0`。如果它们只允许 Minecraft 流量通过，下载会失败，此时需要设置 `plugin-resource-pack-url`。
- **带宽：**下载与游戏共用服务端的网络连接。所有下载合计每秒最多 80 MiB，同时最多 256 个。真正保护服务端的是这一限制。按地址的限制只是防止单个客户端占满所有名额。
- **重启：**启用 `crash-keep-players` 时，下载会在热重启期间继续。否则下载会中断，玩家需要重新开始。
- **访问：**游戏端口通过未加密的 HTTP 发送资源包，任何拥有地址的人都能下载。

### 从 Java 转换来的插件 {#plugins-converted-from-java}

由 Paper 的 Java 插件转换而成的插件，其 `plugin.toml` 中有转换器写入的 `follows = "paper"`。只要有这样的插件在运行，服务器就会按 Paper 的方式处理以下事项：

| 事项 | 游戏本来的方式 | Paper 的方式 |
| --- | --- | --- |
| 玩家被踢出时告知其他人的内容 | 名称可以点击 | 名称是纯文本 |
| 在聊天中发言的玩家的名称 | 名称可以点击 | 名称是纯文本 |
| 玩家首次加入和最近一次登录的时间 | 不保存 | 保存在玩家的文件中，位于 `bukkit` 和 `Paper` |
| 玩家死亡并重生后选中的快捷栏格子 | 第一格 | 死亡时选中的格子 |
| 玩家死亡并重生后，自上一次脚步声以来走过的距离 | 从零开始计算 | 继续累计 |
| 玩家重生或切换世界后，客户端随物品栏一起收到的内容 | 不含属性 | 还包括玩家的属性 |
| 开启 `keepInventory` 时玩家死亡后保留的物品，用于判定与物品栏物品有关的进度 | 重生后算作新获得 | 不算作新获得 |
| 打开书或将书放上讲台时，书中的选择器、分数和数据 | 替换为实际的值，并将书标记为已处理 | 书保持原样 |
| 在插件设置了独立时间的世界中，`/time` 和睡觉所改变的内容 | 该世界的时间，以及其他所有世界共用的时间 | 只改变该世界的时间 |
| 骑乘玩家 | 任何东西都不能 | 插件可以让玩家或实体骑乘 |
| 这类插件在和平难度下生成的怪物 | 无法生成 | 会生成，并在 1 刻后消失 |
| 玩家离开坐骑后所在的位置 | 插件不会得知 | 插件会将其作为传送事件得知，并可以拒绝或选择其他位置 |
| 命令无法解析时玩家收到的提示 | 两条消息 | 一条包含两行内容的消息 |
| 没有可用建议时的命令建议 | 空回复 | 不回复 |
| 已死亡且尚未重生的玩家 | 可以聊天和执行命令 | 不可以 |
| 生物死亡时最先出现在世界中的东西 | 它的物品 | 它的经验 |
| 玩家死亡时最先发生的事 | 先显示消息，再掉落物品 | 先掉落物品，再显示消息 |
| 玩家死亡时仍打开的菜单 | 保持打开，直到一秒后尸体消失 | 立即关闭，光标上或合成格中的物品会被扔出 |
| 保存有自定义 `damage` 的已投掷三叉戟所造成的伤害 | 8（附魔加成前） | 保存的数值（附魔加成前） |
| 在不验证账户的服务器上，用 `/op` 指定尚未加入过的人时，获得权限的人 | 名字为全小写形式的人 | 名字与输入完全一致的人 |
| 其他玩家听到放置方块声音的位置 | 新方块处 | 被点击的方块处 |
| 此类插件创建的新世界的 UUID | 同名世界始终相同 | 随机生成，保存在世界文件夹中 |
| 已打开世界的文件夹副本，且仍带有该世界的 UUID | 插件可以打开它 | 不会打开，控制台会说明原因 |
| 方块即将被破坏时，插件放入玩家手中或从中取走的物品 | 方块破坏之后才改变 | 先改变：方块按此时手中的物品掉落，并且磨损的是该物品 |
| 玩家的物品磨损或修复时，插件放入其物品栏的内容 | 此时无法放入任何内容 | 在物品磨损或修复之前就已到位 |
| 此类插件取消命中后，投掷物、火球、潜影弹或烟花火箭在方块处的表现 | 消失而不产生效果，烟花火箭继续飞行 | 照常产生效果，只有方块保持原样 |
| 插件通过玩家打开的菜单设置的熔炉或酿造台时间 | 仅显示，一个 tick 后方块会发送自己的数值 | 设置到方块中，方块由此继续 |
| 其他玩家收到的潜影盒、箱子、收纳袋或已装填的弩的内容（被人手持或穿戴、掉落在地上或放在物品展示框中时） | 其中的全部内容 | 空的盒子、按装满程度放有纸的收纳袋，以及装有普通箭或烟花火箭的弩。物品栏里有该物品的玩家能看到全部内容 |
| 菜单打开时盔甲或副手发生变化，玩家的客户端会收到什么 | 关闭菜单前什么也收不到 | 每次变化，在一个 tick 后收到 |
| 玩家显示的名称 | 加入时的名称 | 插件可以更改，直到玩家离开。权限和保存的数据仍属于玩家自己的账号 |

其他一切都与游戏本来的方式相同；没有这类插件的服务器上，以上事项也是如此。如果希望以上事项也始终保持游戏本来的方式，请在 `calcite.properties` 中设置 `follow-paper=false`。默认值为 `true`。这样一来，依赖其中某一项的转换插件可能会与在 Paper 上的表现不同。

有些插件彼此需要：有的会使用其他插件的类，有的在自行执行某些操作前会先询问其他插件。例如，砍倒整棵树的插件会逐个方块询问，让保护领地的插件可以拒绝。在 Calcite 上，这两种情况都只在同一个包内有效，因此如果分开转换，前者就会破坏受保护领地中的方块。要转换服务器上的所有插件，请把它们的 jar 放进一个文件夹，然后运行 `calx tools/jar2calcite.calx 文件夹 --each plugins`。彼此需要的插件会放进同一个包，其余每个插件各有自己的包。转换器会说明哪些插件放在一起以及原因，还会说明哪些插件仍然不会被询问。服务器日志也会列出这些插件。

要更新与其他插件同在一个包里的插件，请用新的 jar 替换旧的，然后再次运行同一条命令，因为一个包里的所有插件必须一起转换。耗时过长的调用会以日志中的一条错误结束，插件继续运行。默认在 12.5 秒后，即 `crash-hang-seconds` 的一半。如果机器较慢且插件较重，请在 `calcite.properties` 中设置 `crash-hang-seconds=60`，这样一次调用最多可用 30 秒。客户端 30 秒内收不到任何数据的玩家仍会断开连接。如果其中一个崩溃，或者它的调用这样仍不结束，这个包里的所有插件都会停止，直到重新加载这个包。一个包最多只能容纳 256 MiB 代码。如果会互相询问的插件放不下，会优先把询问方块的插件放在一起，其次是询问伤害和传送的插件。加上 `--apart` 后，只有需要彼此的类的插件才会共用一个包。要把所有插件放进一个包，请运行 `calx tools/jar2calcite.calx 文件夹 plugins/converted.calcite`。这样会占用更多内存，加载时间也更长。

使用新插件或更新过的插件首次启动时，服务器会编译它，比之后的启动耗时更长，需要的内存也更多。在使用 8 个线程的 i9-13900K 上，六个插件各自一个包时，用了约 30 秒，内存最多占用 0.8 GiB。放进同一个包时，用了约 40 秒，内存占用 2 GiB。之后的启动不到一秒，内存最多占用 0.4 GiB。如果编译某个插件所需的内存超过空闲内存，服务器会在编译前在日志中发出警告。

如果日志提示某个插件是用旧版转换器转换的，请重新转换它的 jar。

### 插件网页 {#plugin-web-pages}

拥有 `web` 能力的插件可以在玩家加入服务器所用的地址上提供网页，例如地图：`http://play.example.com:25565`。网页使用游戏自身的端口，因此无需开放其他端口。如果你是插件作者，请参阅[网页](../plugins/web-pages.md)。

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `plugin-web` | `true` | 插件是否可以提供网页 |
| `plugin-web-url` | 空 | 浏览器打开网页所用的地址，用于浏览器无法使用玩家加入地址的情况。插件给出的链接都以它开头。如果其中带有路径，转发请求的一方必须去掉该路径 |
| `plugin-web-bind` | 空 | 网页单独使用的地址和端口，例如 `0.0.0.0:8100`。留空时使用游戏端口。如果只有本机能访问该地址，还需设置 `plugin-web-url` |
| `plugin-web-connections-per-address` | `32` | 同一公网 IP 地址可同时与网页建立的连接数。`0` 表示不限制 |

- **HTTPS：** 网页通过未加密的 HTTP 发送，途中的任何人都能读取，包括登录信息。如需 HTTPS，请在前面放置 Caddy 或 nginx 等 Web 服务器，让它把请求转发到游戏端口或 `plugin-web-bind`，并保持 `Host` 标头不变，再将 `plugin-web-url` 设为它的 `https://` 地址。此后所有访客看起来都来自该 Web 服务器。
- **Velocity：** 浏览器无法通过代理访问网页。请将 `plugin-web-url` 设为能直接到达此服务端的地址，或设为会把请求转发过来的 Web 服务器。
- **安全：** 拥有 `web` 的插件可以选择本机上的一个程序，访客随后便能访问它。设为 `require-trusted-plugins=true` 时，只有 `trusted-plugins` 中的插件和由你授权的插件才能获得该能力。
- **负载：** 网页有自己的线程，访客不会拖慢游戏，但会共用服务器的带宽。所有网页合计最多有 1,000 个连接，等待发送的数据最多占用 64 MiB 内存。在 Linux 和 macOS 上，每个连接占用两个文件描述符。Calcite 会为此提高自身的上限，但如果 `ulimit -Hn` 低于 2,512，可容纳的连接会更少。
- **重启：** 在 Linux 和 macOS 上启用 `crash-keep-players` 时，网页在崩溃和热重启期间保持可用。否则已打开的网页会断开，浏览器需要重新连接。
- **Windows：** 游戏端口上的网页可能要等待耗时较长的刻。使用 `plugin-web-bind` 则不会。

### AI 智能体 {#ai-agents}

设置 `agent-tools=true` 后，Claude Code、Codex 等 AI 智能体可以通过 MCP 使用服务端，每个智能体都有自己的密钥。该功能默认关闭。

1. 设置 `agent-tools=true` 并重启。日志会给出智能体的连接地址：`http://localhost:25585/mcp`；如果设置了 `management-server-port`，则使用该端口。
2. 在控制台输入 `agents add <name> <level>`。密钥会写入 `agents/<name>.key`。
3. 将地址和密钥交给智能体，密钥以 bearer token 的形式发送：`Authorization: Bearer <key>`。

级别为 `look`、`play` 或 `full`。每个级别都包含前面级别的工具。

- **`look`**：查看服务端状态和在线玩家、tick 耗时、内存和每个插件的开销、日志和设置，以及某个区域的方块、实体和地图。不会改动任何内容。
- **`play`**：还有一个自己的玩家，名为 `AI-<name>`，可以加入、环顾四周、行走、聊天、破坏和放置方块、使用物品、战斗、打开容器和合成。它不需要 Minecraft 账号，也不检查白名单，但你可以踢出或封禁它。它不占用玩家名额，睡觉时也不必等它。最多 8 个同时在线。每个智能体只有一个玩家，需要第二个玩家时，请再添加一个智能体。智能体 10 分钟没有使用它，或者服务器重启、回到存档点时，它会离开。这个玩家看不到墙后的东西，但 `look` 的工具可以。
- **`full`**：像控制台一样执行命令、更改设置并运行 tick。只应授予你愿意交出控制台的智能体。管理员会收到其命令执行结果的通知。它不能使用 `/agents`。与 RCON 一样，只有设置 `restart-into-from-rcon=true` 后，它才能更新 Calcite 和更改插件。它还可以[保存服务器的存档点](#moments)并返回该存档点。
- **插件：** 拥有 `full` 的智能体还可以用 Calx 编写插件、构建插件并放到服务器上。这需要在服务器所在的计算机上安装 [Calx](https://calxlang.com)。插件可以更改游戏中的任何内容，因此只应把 `full` 授予你愿意托付整个服务器的智能体。智能体的插件以 WebAssembly 形式在沙盒中运行，源代码位于 `agents/plugins/`。新插件会在下次重启时启动。这些工具不会改动你的其他插件。这些操作不需要 `restart-into-from-rcon`。

- **谁可以连接：** 只有本机上的程序。如需让其他计算机连接，请将 `management-server-host` 设为它们能访问的地址，并将 `management-server-tls-keystore` 设为你的证书。没有 TLS 时，智能体无法通过该地址连接。
- **启用管理服务器时：** 智能体使用管理服务器的地址和端口。请设置 `management-server-port`，因为 0 会在每次启动时另选端口。
- **日志：** 每个智能体的操作都记录在 `logs/agents/<name>.log` 中。
- **机密信息：** 智能体看不到任何密码或密钥。玩家写的文字会标明来自玩家，智能体可以将其与你的指示区分开。日志和设置的其余内容它们都能看到，例如玩家的 IP 地址和世界种子。
- **移除：** `agents remove <name>`。密钥立即失效。

### 存档点 {#moments}

`/moment save <name>` 会保存服务器此刻的全部状态：所有维度、玩家以及插件保存的内容。`/moment back <name>` 让服务器回到那一刻，玩家保持连接，只会看到加载画面。它适合尝试改动后再撤销，需要 4 级权限或控制台。

- **返回之后：** 游戏会冻结，直到执行 `/tick unfreeze`。要立即继续运行，请使用 `/moment back <name> run`。
- **保持现状的内容：** Calcite、插件及其 `config.toml`、设置、管理员、白名单、封禁和智能体。
- **撤销返回：** 返回之前的服务器会保存为存档点 `before-going-back`，下次返回时会被替换。
- **无法撤销的内容：** 插件通过网络做过的事，以及原生插件自行保存的文件。`save_moment` 和 `list_moments` 会告诉智能体哪些插件可能做过这些事。
- **重新开始的内容：** 生物的目标、打开的箱子、挖到一半的方块，与重启后相同。
- **空间：** 存档点位于 `moments` 文件夹，最多 10 个，`before-going-back` 不计入其中。磁盘支持时，未更改的文件会在存档点之间共享。必须保留 1 GB 可用空间。
- **被拒绝的情况：** 服务器的世界由存储插件保存、正在录制输入、磁盘空间不足，或者需要移动的文件夹中有链接或本身是独立的磁盘。如果存档点来自其他世界或其他 Minecraft 版本，或者缺少生成其地形的插件，也无法返回。
- **在 Windows 上，以及设置 `hot-restart=false` 时：** 服务器需要停止并重新启动才能返回，因此玩家必须重新加入。设置 `crash-guard=false` 时无法返回。

存档点不是备份，因为它们与世界在同一块磁盘上。

### 插件目录 {#the-plugin-directory}

`update --plugins` 会从插件目录获取签名的密钥列表和索引。即使服务端程序已是最新版本，它也会把索引中已知的已安装 `.calcite` 包更新到获批的较新版本。安装前会验证获批的确切 ID、版本和 SHA-256。`--force` 不会绕过审批。如果已安装的版本之后被目录撤下，它会提示并保留该版本不变。正在运行的插件会尽可能立即热重载，否则旧版本会运行到下次重启。只有 Calcite 本身也更新时，服务器才会自动重启。定时更新不会安装插件。[`/plugin`](installing-plugins.md) 只从官方目录安装。

`calcite.properties` 中的三个设置决定使用哪个目录：

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `plugin-directory-url` | `https://plugins.calcitemc.com/` | 获取 `keys.json`、`index.json` 和 `blobs/` 的地址：须为 `https://` 并以 `/` 结尾，`http://` 仅限本机 |
| `plugin-directory-id` | `official` | 目录签名中写明的 ID |
| `plugin-directory-root-keys` | 空 | 官方目录以外的目录的根密钥：每个写成密钥 ID、一个空格和 64 位小写十六进制公钥，用逗号分隔 |

官方目录 `official` 只通过 Calcite 内置的根密钥来信任。任何设置都不能为它添加根密钥：与它一起设置根密钥会让 `update --plugins` 停止。换一个地址时它就是镜像，仍用同样的内置密钥校验。

自己的目录需要自己的 ID、地址和至少一个根密钥。`calx src/directory/keys.calx public ROOT.pem` 会打印根密钥的公钥。只是大小写不同的 `official`（如 `Official`）会被拒绝。

无法使用的设置不会阻止服务器启动：服务器启动时会记录问题所在，在修正之前 `update --plugins` 会以同样的原因停止，也不会更新 Calcite。每个目录已见过的内容按 ID 保存在世界旁边的 `plugin-directory/` 中。

#### 签名静态目录 {#signing-a-static-directory}

自己的目录可以只是静态托管上的普通文件，用 `keys.calx sign-index` 从一个 `.calcite` 包文件夹签名生成：

1. 生成密钥。`calx src/directory/keys.calx dev --dir DIR` 会在 `DIR` 中生成测试用的一次性密钥（根密钥、在线密钥和密钥列表），并打印目录 ID `dev` 以及要填入 `plugin-directory-root-keys` 的根密钥。正式目录则用 `keys.calx new` 生成两个密钥，把根密钥离线保存，再用 `keys.calx sign-keys` 签名密钥列表。这些命令的选项写在 `src/directory/keys.calx` 开头。
2. 签名索引：

   ```sh
   calx src/directory/keys.calx sign-index --online ONLINE.pem --online-id ID --keys keys.json \
       --directory ID --bundles BUNDLES --state STATE --out OUT
   ```

   `BUNDLES` 中的每个新包都会像官方目录检查上传那样被检查，然后列入索引。`OUT` 中会生成 `keys.json`、`index.json` 和 `blobs/`。
3. 原样上传 `OUT`，把 `plugin-directory-url` 设为它的地址，`plugin-directory-id` 设为 ID，`plugin-directory-root-keys` 设为根密钥。

请保留 `STATE`，不要对外提供：每个索引都从它上次签名的编号往后编号，而 Calcite 会拒绝比已见过的更旧的索引，以及编号相同的另一个索引。如果丢失了 `STATE`，请用根密钥签名一个 `--index-floor` 大于上一个索引编号的密钥列表。索引有效期为 7 天（可用 `--days` 缩短），且不会超过密钥列表中在线密钥的截止时间，请在到期前重新签名。新包按文件名顺序列入索引，Calcite 把每个插件最后列入的版本当作其最新版本。包离开 `BUNDLES` 后，其版本仍会保留在索引中，直到用 `--withdraw SHA256` 永久撤下。`--reason TEXT` 会把撤下原因与每个被撤下的版本一起记录在 `STATE` 中。当有包被拒绝或已被 `OUT` 中的索引撤下、密钥列表比 `OUT` 中的旧、索引编号不大于 `OUT` 中的编号，或 `OUT` 中有目录文件以外的内容时，`sign-index` 不会向 `OUT` 写入任何内容。

### 迁移插件文件 {#migrating-plugin-files}

如果旧版插件文件 API 直接以 `plugins/<id>/` 为根目录，升级时 Calcite 不会自动迁移已有文件。

1. 停止服务端并备份 `plugins/`。
2. 只将插件通过文件 API 访问的数据文件移到 `plugins/<id>/files/`。清单（`plugin.toml`）、二进制文件、配置（`config.toml`）和 SQLite 数据库（`plugin.sqlite`）都保留在原处。
3. 保持相对路径不变。例如，先按需创建 `plugins/maps/files/tiles/`，再将 `plugins/maps/tiles/spawn.json` 移到 `plugins/maps/files/tiles/spawn.json`。如果目标文件已存在，请勿覆盖。先比较两个文件并解决冲突，再重启服务端。
