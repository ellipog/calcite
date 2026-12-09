---
title: 重启、崩溃与托管
description: 保持全体玩家在线的热重启、崩溃后一秒内恢复游玩、救援日志以及托管 Calcite。
---

# 托管 Calcite

Calcite 基于 [MIT 许可证](../LICENSE)开源。任何个人、服务商或控制面板都可以自由运行或提供 Calcite 托管服务，无需额外授权或登记。分发副本时请按照 MIT 许可证要求随附 `LICENSE` 与 `NOTICE` 文件。

## 热重启 {#hot-restarts}

热重启会用一个新的服务端进程（可以是新版本构建，也可以是同一份可执行文件）替换正在运行的进程，同时保持所有玩家不断线。玩家不会看到加载界面，也无需重新接收已加载的区块——世界只会短暂暂停片刻，体感类似一次轻微卡顿，随后游戏继续。

触发热重启的方式：

- 在控制台输入 `restart`，或由 4 级权限管理员执行 `/restart`；
- 在控制台输入 `restart into <path>`，临时启动指定路径的程序以替代 `restart-binary`。RCON 仅在 `restart-into-from-rcon=true` 时允许使用该命令，游戏内玩家不可使用；
- `restart transfer`，改为通过跨服转移数据包将玩家转入新进程（与无法直接移交连接时的回退行为一致，见下文）；
- 发送 SIGUSR2 信号，例如 `kill -USR2 <pid>` 或 `docker kill --signal USR2 <container>`。

SIGTERM、SIGINT 与 SIGHUP 仍用于停止服务端。

热重启需要 Linux 或 macOS，目前在 Linux 上经过完整测试。在 Windows 上，或当服务端开启输入录制（`record-inputs`）时，`restart` 会改为执行转移重启（见下文）。

### 执行过程 {#what-happens}

1. 若开启了 `restart-messages`，玩家快捷栏上方会提示 `"Restarting… back in a moment"`。默认情况下不会向玩家提示热重启。
2. 服务端停止推进游戏刻并停止读取玩家发来的数据，客户端随后发送的数据会暂留在操作系统缓冲区中。已读入但尚未处理的数据包会先像下一刻那样处理完毕，自上一刻以来的方块变动也会发出。同时服务端停止接收新连接，新连接会在系统监听队列中等待接手的进程处理。所有玩家当前打开的容器界面会被关闭，光标上或合成格中的物品自动退回背包。尚处于登录阶段的连接会被告知稍后重新加入。
3. 服务端按 `stop` 的标准保存整个世界，但不卸载数据：包括玩家、区块、实体、兴趣点、世界数据及 `level.dat`。服务端会等待所有数据落盘，期间每隔 10 秒向客户端发送一次时间同步包，防止缓慢存盘导致客户端超时断线；存盘完成后再发送一次时间包。此后旧服务端不再读写任何世界文件（包括世界生成），除非重启失败恢复运行，届时会重新读取。旧服务端的救援日志会像正常停机一样先被清除，新进程则启动自己的救援日志；若旧服务端恢复运行，也会重新开启其救援日志。
4. 旧服务端将新程序作为子进程启动。子进程继承监听套接字、每个玩家的连接套接字以及一条私有控制通道。旧服务端通过该通道传送每位玩家的完整连接状态：双向传输中的实时加密状态、压缩阈值、已到达但未读的数据包、已写入但操作系统尚未取走的待发字节（由子进程优先发出）、心跳（keep-alive）状态、玩家实体 ID、客户端已持有的区块列表、待确认的传送与方块更改、正在挖掘的方块、容器 ID、聊天会话与签名链、客户端保存的聊天签名以及物品冷却时间。
5. 子进程按正常流程加载世界、为每位玩家准备好周边区块，然后宣告就绪。如果子进程无法继续启动（例如管理服务器配置有误，或需要升级世界存档格式），会在写入任何文件前报告失败原因。在此之前，除旧服务端外没有任何进程读写玩家套接字。
6. 旧服务端关闭 RCON、Query 监听与管理服务器，让出端口给子进程，并通知子进程接管。子进程接管套接字，以客户端当前所处状态无缝接入每位玩家，不重发客户端已有的数据；客户端仅重新接收周边实体、Boss 血条、命令树、背包内容以及玩家加入后发生过变化的项（见下文）。待玩家周围区块加载完毕后，子进程才开始读取玩家在切换期间发来的数据，确保玩家的操作不会落入尚未加载的区块。若开启了 `restart-messages`，玩家会看到 `"Back! (restart took 312 ms)"`。
7. 子进程稳定运行满 3 秒后报告进入正常运行状态。在此期间旧服务端保持等待（不推进游戏刻），继续读取控制台输入并将其转交给子进程执行（包括存盘期间输入的命令）。待旧服务端退出后，子进程接管控制台读取，避免两个进程争抢控制台。若在这 3 秒内收到新的重启请求，会等到旧服务端退出后再执行；若收到停机请求，则会停止子进程并由旧服务端收尾退出。

如果子进程报告无法继续、超时未就绪、提前退出或无法启动，旧服务端会终止子进程、重新获取世界锁并继续运行，所有玩家全程保持连接。控制台会输出以 `**** RESTART FAILED` 开头的失败原因，玩家会看到 `"Restart failed, the server runs on"`。所谓“按时就绪”是指在存盘完成后的 `restart-timeout` 秒内，且距上次向客户端发送时间包不超过 27 秒，以免客户端超时断开。

如果子进程在获准接管之后终止，或在 60 秒内未报告稳定运行，旧服务端会接回服务：终止子进程、重新获取世界锁、恢复监听并重新启动 RCON 与 Query 监听（管理服务器在下次重启前保持关闭）。由于玩家连接已在子进程中继续推进，旧服务端无法从旧状态直接接续，因此会关闭连接让玩家立即重连；若启用了守护进程托管连接（见[崩溃期间保持玩家在线](#players-through-a-crash)），则连接不会断开，守护进程会像应对崩溃一样保持玩家连接，由旧服务端重新配置并登入他们。控制台会输出以 `**** RESTART FAILED after the new process took over` 开头的日志。

旧服务端交出控制权后，要么直接退出，要么在外部进程正等待其 PID 时转为进程保持器（见下文）。新进程继续写入同一份 `logs/latest.log`。若新构建在报告稳定运行之后才崩溃，则按常规崩溃处理：见[崩溃期间保持玩家在线](#players-through-a-crash)。

### 耗时 {#how-long-it-takes}

以下数据在运行 Linux 的 i9-13900K 机器上测得（测试期间还有其他构建任务运行），世界为新建超平坦世界、视距 4。“冻结至交接”指服务端日志记录的从旧服务端停止刻循环到新进程接管玩家的耗时；“客户端最长无包间隔”指客户端期间未收到任何数据包的最长时长。

| 玩家数 | 场景 | 冻结至交接 | 客户端最长无包间隔 |
| --- | --- | --- | --- |
| 2 | 正版、加密、压缩（`src/rig/hot_restart.calx`），执行 `restart` | 347 ms | 296 ms |
| 2 | 同上，经由进程保持器发送 SIGUSR2 | 254 ms | 184 ms |
| 2 | 同上，其中一名玩家停止读取且发送队列积压 11 MB（服务端最多等待 1 秒排空） | 1280 ms | |
| 2 | 同上，修改 `view-distance`、`simulation-distance` 与 `difficulty` 后游戏内热生效 | 427 ms | |
| 2 | 同上，数据包修改注册表后两名玩家重新配置 | 400 ms | |
| 1 | 作为 PID 1 运行，人为将存盘耗时拉长至 25 秒 | 25297 ms | 10002 ms |
| 8 | 离线、压缩、行走中（`src/rig/swarm.calx`），首次 `restart` | 446 ms | |
| 8 | 同上，10 秒后第二次 `restart` | 366 ms | |

绝大部分时间花在新进程启动本身：解析数据包、构建注册表和加载世界。世界更大、数据包更多或需加载的玩家区块更多，耗时也会相应增加。客户端在 30 秒收不到服务端任何消息后会断开连接，因此等待新进程的计时是从存盘结束后最后一次向客户端发送时间包算起的。

在新进程加载世界期间，旧进程仍持有其内存中的世界数据，因此在这几秒内系统需要同时容纳两个服务端的内存开销。在设置了内存上限的容器中，请为两者留出足够余量，否则内核的 OOM killer 可能会终止其中一个进程：若被终止的是新进程，旧进程会带着玩家继续运行；若先被终止的是旧进程，玩家就会掉线。

### 配置项 {#settings}

在 `calcite.properties` 中：

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `hot-restart` | `true` | 设为 `false` 时，`restart` 会改为通过转移数据包将玩家送往新进程 |
| `restart-binary` | 空 | 重启时启动的程序路径，每次重启都会重新读取。留空则使用服务端启动时的原路径 |
| `restart-into-from-rcon` | `false` | 是否允许 RCON 执行 `restart into <path>`，仅在启动时读取 |
| `restart-messages` | `false` | 是否在快捷栏上方提示玩家正在重启、已恢复及耗时、或重启失败（文案见下方配置） |
| `restart-message-start` | `Restarting… back in a moment` | 服务端冻结时显示的提示，留空则不显示 |
| `restart-message-back` | `Back! (restart took {ms} ms)` | 新进程接管后显示的提示，`{ms}` 会替换为实际耗时，留空则不显示 |
| `restart-message-failed` | `Restart failed, the server runs on` | 重启失败、旧服务端继续运行时显示的提示，留空则不显示 |
| `restart-message-missing` | `Restart failed: the new build isn't there` | 目标重启程序不存在时显示的提示，留空则不显示 |
| `restart-rejoin-message` | `The server is restarting. Join again in a moment.` | 当重启无法保持连接、必须请玩家重连时显示的断开原因。该文案始终显示，留空则使用默认值 |
| `restart-timeout` | 15 | 存盘完成后等待新进程就绪的最大秒数，范围 1 至 25 |

`restart` 命令自身的回复 `"Restarting the server"` 属于命令反馈，与 `stop` 的 `"Stopping the server"` 一致。执行命令的玩家在 `send_command_feedback` 游戏规则允许时会看到该回复；其他管理员会按原版规则看到 `"[Name: Restarting the server]"`（或当 `broadcast-console-to-ops` 开启时看到控制台发出的重启提示）。

### 升级版本 {#upgrading}

将新构建放到服务端最初启动的路径（或 `restart-binary` 指定的路径），然后执行 `restart`。Linux 不允许直接覆盖正在运行的可执行文件（会报 `"Text file busy"`），因此应先复制到同目录再重命名替换：`cp calcite-new /srv/mc/calcite.tmp && mv /srv/mc/calcite.tmp /srv/mc/calcite`。运行中的进程会继续持有旧文件句柄，而重启会启动替换后的新文件。重启时启动的是路径本身而非启动时符号链接曾指向的旧目标，因此更新符号链接指向新构建同样有效。如果想在不替换现有文件的情况下试运行新构建，可以使用 `restart into /path/to/calcite`；若新构建启动失败，旧服务端会继续运行。

如果新构建需要对磁盘上的世界文件进行格式升级，在旧服务端仍打开这些文件时无法直接接管，旧服务端会继续运行并提示原因：此时请先停止服务端，再启动新构建。

### 玩家加入后的配置变更 {#what-changed-since-the-players-joined}

重启前修改了配置或切换了新构建，都可能导致新进程要告知客户端的内容与玩家最初加入时不同。新进程会在日志中输出以 `Changed since the clients joined` 开头的变更清单，并按以下三种方式之一应用变更，全程不踢出任何玩家。

**游戏内直接生效。** 新进程发送原版在运行期修改对应项时会发送的数据包：

| 变更项 | 玩家端效果 |
| --- | --- |
| `view-distance`, `force-view-distance` | 更新视距半径，扩大时补发新增区块，缩小时丢弃超出范围的区块 |
| `simulation-distance` | 更新模拟距离 |
| `difficulty` | 更新游戏难度 |
| `op-permission-level`, 管理员名单 | 更新权限等级与命令树 |
| `reduced_debug_info`、`immediate_respawn` 与 `limited_crafting` 游戏规则 | 发送对应的实体事件与游戏事件 |
| `motd`, `server-icon.png` | 更新服务器信息 |
| `bug-report-link` | 更新服务器链接 |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `resource-pack-prompt`, `require-resource-pack` | 移除旧资源包并推送新资源包。拒绝必选资源包会像登录时一样断开连接 |
| `max-world-size`, 世界边界 | 更新世界边界 |
| 数据包或新构建带来的标签、配方与进度变化 | 重新下发标签、配方、配方书与进度 |
| 其他游戏内状态 | 重新同步玩家列表（Tab 栏）、时间、天气、出生点、刻速率、生命值、经验、状态效果、属性、Boss 血条、命令与背包 |

以下配置项不涉及通知客户端，直接在新进程启动时生效：`allow-flight`、`broadcast-console-to-ops`、`broadcast-rcon-to-ops`、`chat-spam-threshold-seconds`、`command-spam-threshold-seconds`、`enable-status`、`entity-broadcast-range-percentage`、`function-permission-level`、`hide-online-players`、`log-ips`、`max-chained-neighbor-updates`、`max-tick-time`、`pause-when-empty-seconds`、`player-idle-timeout`、`rate-limit`、`region-file-compression`、`spawn-protection`、`sync-chunk-writes`、`text-filtering-config`、`text-filtering-version`；监听器配置 `enable-query`、`query.port`、`enable-rcon`、`rcon.port`、`rcon.password`、`management-server-*`、`status-heartbeat-interval`；以及 `calcite.properties` 中的所有设置：`console-style`、`console-dashboard`、`chunk-send-cap`、`chunk-send-multiplier`、`chunk-send-boost`、`chunk-send-batches`、`player-chunk-loads`、`chunk-workers`、`hot-restart`、`restart-binary`、`restart-messages` 及其提示文本、`restart-rejoin-message`、`restart-timeout`、`restart-into-from-rcon`、`restart-transfer-address`、`level-random-seed`、`rig-gate`、`rescue-journal`、`rescue-interval-ticks`、`rescue-journal-max-mb`。

**对已在线玩家保持原状。** 已有连接沿用登录时协商的值，新值仅对之后新登录的玩家生效：

| 变更项 | 对已在线玩家的影响 |
| --- | --- |
| `network-compression-threshold` | 沿用各自登录时协商的压缩阈值 |
| `enforce-secure-profile` | 沿用各自登录时的设置并按此校验聊天 |
| `online-mode`, `prevent-proxy-connections`, `velocity-forwarding`, `velocity-secret`, `login-throttle`, `accepts-transfers` | 无影响，已完成登录 |
| `max-players` | 不会踢出已在线玩家 |
| `white-list`, `enforce-whitelist` | 不会踢出已在线玩家 |
| `gamemode`, `force-gamemode` | 无影响，仅在玩家加入时生效 |
| `enable-code-of-conduct` 及其文本 | 无影响，仅在玩家加入时生效 |
| `server-port` | 已在线玩家保持连接；新连接使用新端口 |
| `server-ip` | 已在线玩家保持连接；新进程继续在继承的套接字上监听，新地址在下次彻底停止并启动后生效 |
| 每次启动生成的服务端密钥对 | 各自沿用已建立的加密会话 |
| 标识构建版本的服务端品牌名（brand） | 对之后加入或经历重新配置的玩家显示在调试界面中 |

**重新进入配置阶段。** 适用于只能通过配置阶段与重新登录才能告知客户端的改动。服务端会请每位玩家在同一连接上回到配置阶段，按新进程的数据重新配置后重新登入：客户端仅闪现片刻加载界面，不会断线，也不会广播离开或加入消息。玩家将依据旧服务端冻结时保存的数据回到原先的位置、保持原有背包并继续骑乘原载具。与所有热重启一样，先前打开的容器界面会被关闭。

| 变更项 |
| --- |
| `hardcore` |
| 维度变更（如数据包新增或移除维度） |
| 注册表变更（如数据包修改画作变种、生物群系或维度类型，或新构建带有不同注册表） |
| 启用的特性包（feature pack） |
| `level-name`（切换为另一个世界） |
| 旧构建曾发送给客户端但当前构建不识别的未知变更 |

`level-seed`、`level-type`、`generator-settings`、`generate-structures`、`initial-enabled-packs` 和 `initial-disabled-packs` 仅在创建新世界时生效，对已有世界没有影响。`use-native-transport` 和 `enable-jmx-monitoring` 在 Calcite 中不起作用。

只有在进程间完全无法移交连接时，服务端才会送走玩家：客户端协议版本不兼容（例如升级到新的游戏版本）、新进程无法解析交接数据格式、手动执行了 `restart transfer`、运行在 Windows 平台，或开启了输入录制（`record-inputs`）。控制台会在重启日志中写明原因，随后玩家会通过转移数据包自动重连，或在 `accepts-transfers` 关闭时收到重连提示（见下文）。

### 进程保持器 {#the-holder}

在 Linux 和 macOS 上默认开启 `crash-guard` 时，守护进程（见[崩溃后自动重启](#starting-again-after-a-crash)）自启动起就充当进程保持器：负责转发信号、回收僵尸进程并随最后一个服务端退出，因此无需下述机制。

当 `crash-guard=false` 时，首次热重启的旧服务端如果正被外部进程等待（例如容器内的 PID 1、systemd 服务或终端中的 Shell），就不能直接退出。此时它会以同一个 PID 将自身替换为一个轻量的保持器进程，负责：

- 将 SIGTERM、SIGINT、SIGHUP 与 SIGUSR2 转发给当前运行的服务端，使 `docker stop`、`systemctl stop`、Ctrl+C 以及 SIGUSR2 重启行为保持不变；
- 处理在热重启交接期间到达的停机信号：旧服务端先收到的停机信号会随交接数据传给新进程，在保持器就位瞬间到达的信号也会被保留并转交；
- 像 PID 1 必须做的那样回收已退出的子进程；
- 在最后一个服务端退出时，以相同的退出码退出。

保持器仅占用约 6 MB 内存，不打开日志文件，也不执行任何写入。后续热重启会复用同一个保持器，始终只会存在一个。如果保持器被杀死，服务端检测到通道关闭后会自动优雅停机。

### Docker {#docker}

当 Calcite 作为容器内的 PID 1 运行并配合 `restart: unless-stopped` 时，无需额外脚本：

- 保持器会在多次热重启期间维持 PID 1 存活，`docker stop` 仍可通过它传递给服务端；
- 热重启不写入任何普通启动之外的文件，也不写入服务端目录之外的路径，因此兼容只读根文件系统；
- 将可执行文件放在挂载卷中（例如 `restart-binary=/data/calcite`），只需将新构建复制到该位置并执行 `docker kill --signal USR2 calcite`；
- 与常规运行一样，通过 `--stop-timeout 60` 给 `docker stop` 留足存盘时间。

### 安全性 {#security}

控制通道是一对匿名套接字（socket pair），而非普通文件或命名套接字，其他进程无法接入。包含连接密钥在内的交接数据全程不落盘，任何加密密钥、密码器状态或聊天密钥都不会写入日志。客户端套接字仅在旧服务端与新进程中打开，保持器只持有自己的控制通道。`restart into` 会以服务端用户身份执行指定路径的程序，因此默认仅限控制台调用，RCON 只有在显式设置 `restart-into-from-rcon=true` 后才可使用。目标路径会在校验前相对服务端目录解析为绝对路径，确保校验的文件就是实际启动的文件。

### 热重启不会保留的状态 {#what-a-hot-restart-doesnt-carry-over}

- 打开的容器界面会被关闭（与玩家断线时相同），容器内物品会正常保存。
- 原版不持久化的瞬态状态会像停机重启一样重置，例如正在使用的物品（拉弓、进食）或 `/tick freeze`。客户端会收到新进程的刻速率以及未冻结状态。
- 除玩家外的其他实体因世界重新加载而获得新的实体 ID，服务端会向客户端重新发送它们，视觉上可能会轻微校正回精确坐标。
- 尚在登录或配置阶段的连接会被要求重新加入。

## 通过转移重启 {#restarting-by-transfer}

当重启无法将玩家连接直接移交给新进程时，Calcite 会使用原版的转移（transfer）数据包将每位玩家引导回服务器，而非直接踢出。这种情况发生在：热重启的新构建无法读取旧版本状态或协议版本不匹配、执行了 `restart transfer`、在 Windows 上运行，或开启了输入录制。其他一切配置变更均由热重启直接应用于在线玩家（见上文）。新进程启动失败不会触发转移——旧服务端会接回玩家继续运行。在热重启过程中，旧服务端会等到新进程稳定运行 3 秒后才送走玩家；如果新进程提前失败，玩家仍在旧服务端中。转移时玩家只会短暂看到“正在连接至服务器”界面，随后回到原位，玩家本人和其他人都不会看到加入或离开提示。

执行流程：

1. 关闭每位玩家打开的界面（如同玩家手动关闭），光标或合成格中的物品退回背包；正在睡觉的玩家会被唤醒。
2. 保存世界：在热重启场景下由热重启在启动新进程前完成；在无新进程场景下由本次重启自行完成。
3. 向每位处于游戏中或配置阶段的玩家下发 `calcite:restart` Cookie，随后发送指向其原连接地址（或 `restart-transfer-address`，若已配置）的转移数据包。服务端会保持连接打开直至客户端读取转移包并主动关闭（最长等待 5 秒），期间读取并丢弃客户端继续发来的数据。若在存在未读输入时直接关闭连接，TCP 会发送复位（RST），可能导致客户端还没来得及读取转移包就断线。
4. 客户端自动重新连接并完成常规身份验证，登录流程随后向客户端索取该 Cookie。校验通过后，玩家会静默进入游戏，回到原先的位置与视角，并重新坐回原载具。

前提条件：

- `server.properties` 中必须开启 `accepts-transfers=true`。若关闭，服务端会拒绝通过转移返回的连接，因此重启时会直接断开连接并显示 `restart-rejoin-message` 请玩家手动重连。
- 发送转移数据包时，目标地址必须已经处于可接受连接状态。原版客户端收到转移包后会立即尝试连接一次，若无响应则会直接报错“连接服务器失败”。热重启时新进程此时已持有监听套接字。若本次重启没有启动新进程（例如新进程无法启动），只有在 `restart-transfer-address` 指向一个当前可响应的服务器时才会执行转移；否则服务端会输出上述提示后停机，交由外部管理器（如 Docker 的 `restart: unless-stopped` 或 systemd 的 `Restart=always`）重新拉起。

以下情况会收到重连提示而非转移包：

- 尚处于登录阶段的连接（登录协议中没有转移数据包）；
- 关闭了 `accepts-transfers` 时的所有玩家；
- 运行在 Velocity 代理后（`velocity-forwarding=true`）的所有玩家，因为转移会让客户端绕过代理直连。

### restart-transfer-address {#restart-transfer-address}

`calcite.properties` 中的 `restart-transfer-address` 用于指定转移的目标地址，替代玩家原本连接的地址，格式为 `host` 或 `host:port`（默认端口 25565；IPv6 地址需加方括号，如 `[2001:db8::1]:25565`）。当服务端将在另一处地址恢复，或玩家输入的域名不适合作为回连目标时可配置此项。对于不启动新进程的重启，服务端在发送转移前会先停止监听再探测目标地址是否可连，从而避免目标指回自身时误判为可用。

目标地址上的服务端需要拥有相同的 `calcite-restart.secret` 才能让玩家静默重入；否则玩家会像普通重连一样进入。请确保两台机器的系统时钟误差在几秒以内。

### Cookie 与密钥 {#the-cookie-and-the-secret}

Cookie 内携带的令牌包含：

- 玩家 UUID；
- 签发时间与过期时间（60 秒后过期）；
- 随机一次性数值（nonce）；
- 玩家状态：所在维度、坐标、视角以及所骑乘载具的 UUID。

令牌使用存放在服务端目录 `calcite-restart.secret` 中的 32 字节密钥以 HMAC-SHA256 签名。该文件在首次重启需要时自动生成，权限仅限服务端用户可读（模式 0600），此后持续复用。Calcite 拒绝使用对其他用户可读的密钥文件并在日志中提示；删除该文件后，下次重启会重新生成一份。密钥和令牌绝不会写入日志。若开启了 `record-inputs`，输入录制文件会包含发出的令牌（如同它已包含服务端私钥），请同样严格保密。

只有在玩家经由转移连接且服务端存在密钥时，登录阶段才会请求 Cookie。遇到以下情况 Cookie 会被拒绝：

- 签名校验不通过；
- 令牌已过期，或签发时间超前当前时间 5 秒以上；
- 令牌签发给另一名玩家；
- 令牌已被使用过（每个令牌仅限使用一次，热重启会将已用集合移交给新进程）；
- 内容不是合法令牌。

Cookie 被拒绝时，日志会记录原因，玩家将按普通流程进入游戏。Cookie 绝不替代身份验证：正版模式下仍需经由 Mojang 会话服务器验证，且 Cookie 中的 UUID 必须与认证身份一致。Cookie 仅决定此次加入是否静默，以及当存档缺失位置信息时玩家的落点；背包及其他游戏数据始终来自玩家存档。

## 崩溃之后 {#after-a-crash}

### 崩溃对玩家的影响 {#what-a-crash-costs-a-player}

在 Linux 或 macOS 上使用默认配置时，若服务端发生崩溃，身处世界中的玩家会经历：

1. 看到游戏的“正在重新配置”界面。连接不会断开，因为[守护进程](#the-supervisor-holds-the-connections)托管着连接，聊天记录也会完整保留；
2. 约一秒后重新回到世界，位于崩溃前一瞬间的位置；
3. 最多仅回档约四分之一秒的操作，且绝不会出现物品复制或丢失。

无需任何人手动重连、重启服务端或修复世界。崩溃报告保存在 `crash-reports/` 中，而引发崩溃的对象会被隔离在世界之外，直至管理员手动放行。

以下数据使用 `src/rig/crash_guard.calx --shipped` 测得：三名玩家同时放置方块、移动、往箱子放物品、给宠物改名并丢弃物品，控制台同步修改计分板分数与时间，运行 22 至 31 秒后触发崩溃，每种方式重复 10 次。最后一列是在关闭守护进程与救援日志（即按原版方式存盘）下执行 `kill -9` 的 20 次运行结果，其上一次存盘距离被杀为 20 至 35 秒（原版每 5 分钟自动保存一次，因此实际最多可损失 5 分钟）。表中数值为“中位数 / 最差值”（单位：秒）：

| | 服务端主线程 Panic | 生物刻中 Panic | 对服务端执行 kill -9 | kill -9（原版存盘行为） |
| --- | --- | --- | --- | --- |
| 恢复游玩耗时 | 0.93 / 1.54 | 1.02 / 1.76 | 0.64 / 0.93 | 掉线 |
| 服务端恢复运行 | 0.55 / 0.95 | 0.63 / 1.12 | 0.26 / 0.45 | 取决于外部重启 |
| 客户端最长无包间隔 | 0.41 / 0.61 | 0.55 / 0.81 | 0.45 / 0.75 | |
| **回档时长** | | | | |
| 放置方块 | 0.0 / 0.2 | 0.1 / 0.2 | 0.0 / 0.1 | 7.5 / 9.4 |
| 向箱子放入物品 | 0.0 / 0.2 | 0.0 / 0.2 | 0.0 / 0.0 | 6.5 / 9.7 |
| 玩家位置 | 0.1 / 0.2 | 0.2 / 0.2 | 0.2 / 0.3 | 28.2 / 34.6 |
| 玩家背包 | 0.0 / 0.2 | 0.0 / 0.2 | 0.0 / 0.0 | 27.7 / 34.2 |
| 宠物名称 | 0.0 / 0.0 | 0.0 / 0.1 | 0.0 / 0.0 | 27.5 / 34.0 |
| 掉落物 | 0.0 / 0.0 | 0.0 / 0.0 | 0.0 / 0.0 | 27.3 / 33.8 |
| 计分板分数 | 0.0 / 0.0 | 0.0 / 0.0 | 0.0 / 0.1 | 28.1 / 34.6 |
| 世界时间 | 0.0 / 0.0 | 0.0 / 0.0 | 0.0 / 0.0 | 25.7 / 32.2 |
| 物品复制或丢失 | 无 | 无 | 无 | 36 件中复制了 15 至 25 件 |

回档时长从玩家在客户端看到操作生效（方块出现、箱子槽位填入、宠物改名、控制台回复）起算，至崩溃时刻为止；崩溃时尚在传输途中的操作本就未生效，不计入回档。在所有测试轮次中，三名玩家均保持在线，`calcite --check-world` 均未发现任何存档损坏，且均生成了崩溃报告。在生物刻崩溃测试中，救援日志先恢复了该生物，随后新服务端在加载时将其隔离移除。

各组成部分的作用及在 `calcite.properties` 中的关闭方式：

| 组件 | 作用 | 关闭方式 |
| --- | --- | --- |
| [守护进程](#starting-again-after-a-crash) | 崩溃后自动拉起服务端，并在被强杀或卡死时生成崩溃报告 | `crash-guard=false`：崩溃后进程像原版一样直接退出，下方依赖它的组件也会一并关闭 |
| [保持玩家连接](#players-through-a-crash) | 崩溃期间维持每位玩家的连接 | `crash-keep-players=false`：所有人掉线，待服务端恢复后重新加入 |
| [救援日志](#the-rescue-journal) | 保留最后四分之一秒内的游戏进度 | `rescue-journal=false`：崩溃时的进度损失与原版相同 |
| [卡死保护](#hangs) | 强杀停止推进游戏刻的服务端并重新启动 | `crash-hang-seconds=0` |
| [崩溃循环保护](#crash-loops) | 10 分钟内崩溃 3 次后停止拉起服务端 | 无法关闭。最接近的设置为 `crash-loop-limit=100` |
| [隔离机制](#the-crash-report-and-the-quarantine) | 将导致崩溃的对象隔离在世界之外 | 无开关。执行 `quarantine release <id>` 可释放指定条目 |
| 提示消息 | 告知被保持连接的玩家当前状态及恢复原因 | 默认关闭。`crash-messages=true` 开启 |

与原版的对比：

| | 原版 | Calcite |
| --- | --- | --- |
| 崩溃后 | 进程退出，需外部工具重新启动 | 守护进程约一秒内自动拉起 |
| 在线玩家 | 全部掉线，待恢复后手动重连 | 保持在线，约一秒后回到游戏 |
| 遭遇 kill -9 或 OOM killer 时的损失 | 方块约 10 秒，其余数据自上次自动保存起最多损失 5 分钟 | 约四分之一秒 |
| 主线程异常崩溃时的损失 | 不回档，但会在异常后将可能已残缺的世界状态直接存盘 | 约四分之一秒；绝不从崩溃线程正在修改的世界状态存盘 |
| kill -9 前移入箱子的物品 | 背包和箱子里同时出现（刷物品） | 保持原状，仅存在一份 |
| 触发崩溃的对象 | 下次启动重新加载，常常导致反复崩溃 | 自动隔离 |

### 救援日志 {#the-rescue-journal}

Calcite 维护了一份救援日志（rescue journal），使崩溃时仅损失极短时间内的操作而非自上次自动保存以来的全部进度，并彻底杜绝物品复制或凭空消失。这是相对原版的一项刻意改进。

每隔四分之一秒，在某个游戏刻结束时，服务端会将该刻产生的所有变更作为一个一致性快照写入服务端目录下的 `rescue/<level-name>/`（位于世界目录旁而非世界目录内）：

- 玩家数据：位置、背包、末影箱、经验、状态效果与骑乘状态，外加每 30 秒记录一次进度与统计信息；
- `level.dat` 及发生变动的已保存数据：计分板、地图、命令存储、袭击、世界边界、时间等；
- 游玩期间发生变动的每个区块：放置或破坏的方块、发生改动的箱子及其他方块实体；
- 玩家周边的实体、跨区块移动的实体，以及每 10 秒记录一次的全部已加载实体。

每次写入都是带校验和的单个原子批次并同步落盘（fsync）。由于玩家与其交互的箱子或掉落物位于同一批次中，崩溃恢复时它们始终保持一致。正常的玩家存档与世界数据存盘在落入正式文件前都会先记入救援日志，各维度的实体保存也会先写入各自的日志，保证救援日志永远不会落后于世界存档。世界目录本身仍完全按原版格式写入。正常停机或热重启完成存盘后，救援日志会被自动清理。

下次启动读取世界之前，服务端会先检验救援日志中的每一个批次：校验和、所有文件与区块的解析完整性、玩家文件归属、区块坐标匹配、当前服务端数据版本，以及世界的 `level.dat` 确实为日志记录过的版本（防止覆盖用户从备份恢复的世界）。若最后一个批次因崩溃被截断，则仅跳过该批次。一旦任何校验失败，整份日志会被移至 `rescue/<level-name>/refused-<time>/`，记录错误日志，服务端按世界最后一次正式存档启动。应用日志前，被替换的正式文件与区域文件会先备份至 `rescue/<level-name>/applied-<time>/replaced/`，默认保留最近 3 次应用的日志。恢复后的区块不含光照数据，会在加载时重新计算。控制台会输出恢复摘要：

```
Recovered from an unclean stop with the rescue journal: 3 players, level.dat, 7 saved data files, 3 advancements and stats files, 9 chunks and 105 entity chunks, as of tick 800, 3 of the chunks put back from a save after the last batch. What they replaced is in ./rescue/world/applied-2026-12-05_16-19-52/replaced
```

如果在最后一个完整批次之后已有区块提前落盘，这些区块会被回退到该批次的状态，以与玩家数据保持一致。由[守护进程](#starting-again-after-a-crash)拉起时，该行日志还会附带崩溃报告路径。

| 配置项（`calcite.properties`） | 默认值 | 说明 |
| --- | --- | --- |
| `rescue-journal` | `true` | 设为 `false` 关闭救援日志，崩溃损失与原版一致 |
| `rescue-interval-ticks` | 5 | 写入救援日志的间隔刻数，范围 1 至 1200。5 刻即四分之一秒 |
| `rescue-journal-max-mb` | 256 | 日志体积上限（MiB），超过后压缩为各文件与区块的最新副本，范围 16 至 65536 |

性能开销（20 个机器人行走且每秒有若干区块变动的实测）：在默认的四分之一秒间隔下，写入量约 110 KiB/s、每秒约 3.5 次落盘同步；在 1 秒间隔（`rescue-interval-ticks=20`）下，约 45 KiB/s、每秒 1 次同步。20 名玩家在线时，默认间隔每次写入占用主线程约 1 毫秒；1 秒间隔因单次累积数据更多，约占 5 毫秒。区块仍按原版节奏保存至世界目录，但每次写盘都会等到下一批救援日志落盘后（最多延迟四分之一秒）再执行，确保世界文件绝不超前于救援日志。

### 崩溃会损失什么 {#what-a-crash-loses}

| 数据类别 | 崩溃时最多损失 |
| --- | --- |
| 玩家：位置、背包、末影箱、经验、状态效果 | 约四分之一秒 |
| 进度与统计信息 | 30 秒 |
| `level.dat` 与世界已保存数据 | 约四分之一秒 |
| 游玩中变动的方块与方块实体（含箱子内容） | 约四分之一秒 |
| 玩家周边或跨区块移动的实体：宠物、掉落物、物品展示框、矿车 | 约四分之一秒 |
| 其他实体的位置与状态（例如在单个区块内徘徊的生物） | 10 秒 |

若设置 `rescue-journal=false`，崩溃损失与原版一致：方块约 10 秒，其余数据最多损失至上次自动保存（最长 5 分钟），且在最后几分钟内放入箱子的物品会同时出现在箱子与背包中。开启与关闭救援日志的实测对比见[崩溃对玩家的影响](#what-a-crash-costs-a-player)。

### 崩溃报告与隔离机制 {#the-crash-report-and-the-quarantine}

当服务端发生 panic 或捕获到 SIGSEGV、SIGABRT 等致命信号时，一条独立线程会在进程退出前执行收尾：

1. 按原版格式写入 `crash-reports/crash-<time>-server.txt` 并输出日志 `This crash report has been saved to: <path>`。报告的描述与分类会标明崩溃时正在执行的操作：`"Ticking entity"`（附实体 UUID 与坐标）、`"Ticking block entity"`（附坐标）、`"Executing command block"`、方块/流体/随机刻、数据包函数，或具体命令及其执行者与所在维度。异常部分包含 panic 信息及按 Java `at` 行格式排版的 Calx 调用栈。
2. 允许存盘线程在最多 7 秒内完成此前已提交的写入任务（玩家、`level.dat`、已保存数据、区块、实体、兴趣点）。服务端刻意不保存崩溃线程正在修改的世界状态，因为其可能已处于半修改状态（原版会在崩溃后强行保存整个世界，Calcite 刻意避免这样做）。
3. 将报告中指明的崩溃源加入隔离列表，然后服务端以退出码 101 退出。

原版在下次启动时会再次加载导致崩溃的对象并再次崩溃。Calcite 会将其隔离在外：

| 引发崩溃的对象 | 下次启动时的处理 |
| --- | --- |
| 实体 | 不予加载。其 NBT 数据保存至 `debug/quarantine/entity-<uuid>.nbt` 并记录移除日志 |
| 方块实体 | 照常加载，但不再执行刻更新 |
| 方块刻、流体刻或随机刻 | 丢弃该位置的对应计划刻 |
| 命令方块 | 不执行 |
| 函数 | 不执行 |

隔离名单保存在 `server.properties` 同级的 `calcite-quarantine.json` 中，跨重启与版本升级持久保留，直至管理员手动释放：

- `quarantine list`：列出当前所有隔离项及其编号。
- `quarantine release <id>`：解除指定编号的隔离。被释放的实体会在其所在区块加载后（通过 `forceload add` 或玩家靠近）从保存的 NBT 数据中恢复。

这两条命令与 `stop` 一样需要 4 级权限。玩家或控制台手动输入的命令不会被隔离，报告中会写明执行者。

遭遇 `kill -9`、OOM killer，或在世界开始加载前发生的崩溃不会触发上述收尾线程。当服务端带 `--after-crash <report>` 参数启动（守护进程拉起时即使用此参数）时，会自动根据报告中的 `while:` 行加入隔离。

### 检查世界文件 {#checking-the-worlds-files}

```
calcite --check-world <folder>
```

会读取 `<folder>`（包含 `level.dat` 的世界目录）下的每一个文件，打印所有无法读取的文件列表并输出汇总结果。若有任意文件异常则以退出码 1 退出，全部正常则返回 0。检查内容包括：

- 区域文件、实体文件与 POI 文件：文件头、各区块偏移位置、是否存在空间重叠，以及每个区块能否正常解析且坐标与所在位置一致；
- `level.dat`、玩家数据与世界已保存数据（含 `.dat_old` 备份）；
- 进度与统计文件。

该检查不修改任何文件，也不锁定世界。请在服务端停止时运行，否则正在写入的文件可能会被误报缺失。保存过程遗留的临时文件（`*.tmp`）会被计入统计但不视为错误。

## 崩溃后自动重启 {#starting-again-after-a-crash}

原版崩溃后进程直接结束，必须依赖外部工具重新拉起。Calcite 会自行拉起。在 Linux 和 macOS 上默认开启 `crash-guard=true` 时，你启动的进程是一个守护进程（supervisor）：它以独立子进程运行服务端，并在服务端崩溃后自动重启。守护进程全程保持自身 PID 不变，因此容器的 PID 1、systemd 服务或终端都会持续等待它；同时它也兼任热重启的[进程保持器](#the-holder)。

- **信号** 均经由它传递：SIGTERM、SIGINT 与 SIGHUP 停止服务端，SIGUSR2 触发热重启，守护进程最终以服务端的退出码退出。
- **控制台** 仍归服务端所有。守护进程将服务端的标准错误原样转发至自身标准错误，并在内存中保留最后 256 KB。
- **`--pidFile`** 写入的是守护进程的 PID，因为它才是持续存活的进程。

### 服务端崩溃时 {#when-the-server-crashes}

凡非 `stop` 或停机信号引起的服务端退出均视为崩溃：包括 panic、abort、`kill -9`、OOM killer 或[卡死保护](#hangs)。此时守护进程会：

1. 按原版格式写入崩溃报告至 `crash-reports/crash-<time>-server.txt` 并输出 `This crash report has been saved to: <path>`。若为 panic，报告包含 panic 信息及 Java `at` 行风格的 Calx 调用栈（位于异常段与 `-- Head --` 段）；若为信号终止，则注明信号名称并附带服务端最后 20 行标准错误输出。两类报告均包含服务端最近每 5 秒上报一次的状态摘要（玩家数、数据包、特性开关、世界种子）。如果服务端自身已生成报告，则直接沿用：崩溃收尾线程会为 panic 或捕获到的信号生成报告（见[崩溃报告与隔离机制](#the-crash-report-and-the-quarantine)），看门狗则会为 `max-tick-time` 超时生成报告；
2. 记录日志 `**** The server crashed (<how>). The crash report is at <path>`，并注明累计崩溃次数；
3. 重新启动服务端。新服务端会输出日志表明此次为崩溃后重启并给出报告路径。

玩家在整个过程中保持在线：见[崩溃期间保持玩家在线](#players-through-a-crash)。若设置了 `crash-keep-players=false`，玩家会断线并在服务端恢复后立即重连；若开启了 `crash-messages=true`，重启后 2 分钟内加入的玩家会在聊天栏看到 `crash-message-back`。若服务端是在正常停机过程中崩溃的，守护进程不会再次拉起，而是写出崩溃报告后以退出码 1 退出。

新服务端在读取世界前会自动应用[救援日志](#the-rescue-journal)，因此仅损失极短时间的游戏进度。

### 不会导致崩溃的 panic {#panics-that-dont-crash-it}

部分场景下发生的 panic 只会影响当前操作本身，服务端会继续运行（前提是触发 panic 的代码不可能污染其他状态）：

| 发生位置 | 处理方式 |
| --- | --- |
| 从区域文件读取区块 | 将该区块原始字节复制到 `debug/quarantine/<dimension>/<x>.<z>.chunk`，区域文件本身保持不变；内存中重新生成该区块替代，但在本次运行期间不再覆盖写回（原版会直接用重新生成的区块覆盖损坏的区块） |
| 编码区块准备保存 | 跳过本次保存，待下次存盘时再试 |
| 生成区块 | 小型任务会重试一次；否则该任务涉及的区块置为空气且不保存，留待下次启动重新生成 |
| 读取玩家数据包 | 以 `Internal Exception` 断开该玩家连接 |
| 为玩家编码数据包 | 关闭该玩家连接 |
| 解析命令 | 向发送者返回 `"An unexpected error occurred while trying to execute that command"` |
| 计算区块光照 | 重置该维度的光照引擎并对所有已加载区块重新计算光照；在此之前区块保持原有光照。期间保存的区块按未光照状态落盘，下次加载时重新计算 |

上述每次受控异常都会将报告写入 `crash-reports/contained-<time>-<where>.txt`（区块问题写入 `debug/`）并在日志中指出路径。同一位置一分钟内触发超过 20 次（光照引擎超过 3 次）将升级为完整崩溃。其他任何位置的 panic 均直接视为崩溃。

### 由守护进程托管连接 {#the-supervisor-holds-the-connections}

在默认的 `crash-keep-players=true` 下，守护进程还会持有服务端监听端口以及每位玩家的 TCP 连接。它接受客户端连接后，通过私有本地套接字转发给服务端，再将服务端发回的字节送回客户端。加密与压缩仍完全由服务端负责。守护进程仅窥视客户端发来数据的一小部分副本，以追踪数据包边界及双向加密状态，从不解密服务端发出的数据。RCON、Query 端口与管理服务器仍由服务端自行监听。

这层代理的开销极低。在 8 名玩家以视距 10 行走的测试中，守护进程每名玩家仅占用约 0.12% 单核 CPU，服务器列表 ping 延迟仅增加 13 至 17 微秒。

热重启同样经由守护进程：旧服务端将本地连接移交给新进程，方式与移交普通套接字一致。热重启期间若有客户端停止读取，服务端发出的数据会暂存于守护进程而非旧服务端中。如果新进程拒绝交接，玩家会通过守护进程监听的端口经由转移返回，或收到重连提示。

设置 `crash-keep-players=false` 后由服务端直接监听端口，崩溃时全体玩家掉线。开启输入录制（`record-inputs`）或关闭 `crash-guard` 时该功能同样不启用。

### 崩溃期间保持玩家在线 {#players-through-a-crash}

由于守护进程持有玩家连接，服务端崩溃不会带走任何人的连接（原版无法做到，崩溃必定导致全员掉线）。服务端崩溃时，守护进程会：

1. 通知每位游戏中的玩家回到配置阶段，方式与服务端下发新注册表时相同。客户端显示“正在重新配置”界面，清空本地世界视图但保留聊天栏内容。如果崩溃的服务端正在写入核心转储（core dump），守护进程会在转储开始时立刻接管玩家，无需等转储写完；
2. 在写入崩溃报告并重启服务端期间，持续向客户端发送心跳包维持连接，无论重启耗时多久；
3. 待新服务端开始推进游戏刻后，将所有连接交还新服务端。新服务端重新配置各客户端并按其存档数据登入，不广播加入或离开消息。

玩家看到加载界面的时长大约等于服务端启动耗时，随后即可回到最后一次保存时的世界状态。若开启了 `crash-messages=true`，被保持连接期间快捷栏上方会显示 `crash-message-held`，回到游戏后聊天栏会显示 `crash-message-back`。在超平坦世界两名玩家的实测中，遭遇 `kill -9` 后 0.8 秒恢复游玩，panic 后 1.3 秒恢复，abort 后 2.2 秒恢复。卡死场景耗时较长，因为卡死保护发送的 SIGQUIT 会先触发系统写入核心转储：在繁忙的测试机上耗时 23 至 53 秒，期间每 10 秒发送一次心跳维持连接。

部分处于中途状态的连接无法重启流程，因此不能保持：

| 连接状态 | 处理方式 |
| --- | --- |
| 游戏中 | 保持连接，随后重新登入 |
| 登录或配置中，且服务端尚未响应 | 作为新连接交给新服务端 |
| 登录或配置中，且服务端已响应 | 发送 `crash-message-rejoin` 并关闭连接，玩家可立即重连 |
| 服务器列表 ping | 无服务端运行时使用最后一次收到的状态直接回复 |
| 无服务端运行时发起的新连接 | 在客户端登录界面等待，直至新服务端就绪 |

如果服务端触发 `crash-loop-limit` 停止拉起，所有被保持的玩家会收到 `crash-loop-message` 并断开连接。连续经历 3 次崩溃仍未能回到游戏的玩家也会被释放断开。

卡死同样计入崩溃。卡死保护默认在 `crash-hang-seconds`（25 秒）后杀死卡死的服务端。客户端在 30 秒收不到响应后会主动超时断线，因此请将该值保持在 28 以下。

如果热重启的新进程在接管玩家后崩溃，守护进程同样会保持这些连接，并由接回服务的旧服务端重新配置并登入他们。

### 崩溃循环保护 {#crash-loops}

如果服务端在 `crash-loop-minutes` 分钟内崩溃达到 `crash-loop-limit` 次（默认 10 分钟内 3 次），守护进程将停止继续拉起服务端。此时守护进程本身保持运行而不退出，避免容器编排或系统服务管理器陷入无限重启循环。它会：

- 写入列出历次崩溃报告的 `crash-reports/crash-loop-<time>.txt`；
- 在服务端端口上继续监听，向服务器列表展示 `crash-loop-message` 并以此消息拒绝所有登录（默认文案为 `"The server crashed 3 times in 10 minutes and has stopped. The crash reports are in crash-reports/."`；由于此时无人能进入游戏，该提示无法关闭，但文案可自定义）；
- 收到 SIGUSR2 信号（`kill -USR2 <pid>`、`docker kill --signal USR2 <container>`）时重置计数并重新启动服务端；
- 收到 SIGTERM、SIGINT 或 SIGHUP 时以退出码 1 退出。

### 卡死检测 {#hangs}

有玩家在线时，若服务端连续 `crash-hang-seconds` 秒（默认 25 秒）未推进游戏刻，守护进程会先发送 SIGQUIT 让系统有机会保留核心转储，2 秒后再发送 SIGKILL 强制终止。崩溃报告记为 `"Watching Server"`（与原版看门狗一致），随后按常规崩溃流程重启。客户端在无响应 30 秒后会断开连接。热重启期间旧服务端会告知守护进程本次操作最多可能需要 150 秒，以免缓慢存盘被误判为卡死。无人在线或 `crash-hang-seconds=0` 时，卡死交由原版的 `max-tick-time` 处理。

### 配置项 {#settings}

以下配置位于 `calcite.properties`，在服务端启动时以及每次崩溃重启前都会重新读取：

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `crash-guard` | `true` | 设为 `false` 时在当前进程直接运行服务端（与原版一致），崩溃后不自动重启。仅在进程启动时读取 |
| `crash-loop-limit` | 3 | 在 `crash-loop-minutes` 内触发停止拉起的崩溃次数上限，范围 1 至 100 |
| `crash-loop-minutes` | 10 | 统计崩溃次数的时间窗口（分钟），范围 1 至 1440 |
| `crash-hang-seconds` | 25 | 有玩家在线时允许停止推进游戏刻的最长秒数，超时则强杀重启，范围 3 至 600；设为 0 关闭 |
| `crash-messages` | `false` | 崩溃或卡死重启后的 2 分钟内，向加入的玩家提示服务端曾经历崩溃重启 |
| `crash-message-back` | `The server restarted after a crash.` | 开启 `crash-messages` 时发送的提示文案 |
| `crash-loop-message` | `The server crashed {count} times in {minutes} minutes and has stopped. The crash reports are in crash-reports/.` | 服务端因崩溃循环停止期间在服务器列表与登录拒绝界面展示的文案，`{count}` 与 `{minutes}` 会自动替换 |
| `crash-keep-players` | `true` | 由守护进程持有端口与玩家连接，崩溃时保持玩家在线（见[上文](#players-through-a-crash)）。仅在进程启动时读取 |
| `crash-message-held` | `Back in a moment` | 开启 `crash-messages` 时，崩溃保持期间在玩家快捷栏上方显示的文案 |
| `crash-message-rejoin` | `The server restarted. Join again.` | 崩溃时尚在加入过程中的玩家收到的提示，始终显示 |

### Docker 与 systemd {#docker-and-systemd}

请保持使用 `restart: unless-stopped` 或 `Restart=on-failure`。常规崩溃均由守护进程自行处理；守护进程仅在服务端正常停止时以相同退出码退出，或在处于崩溃循环停机状态并收到停机信号时以退出码 1 退出。与之前一样，请为 `docker stop` 设置 `--stop-timeout 60` 以预留存盘时间。
