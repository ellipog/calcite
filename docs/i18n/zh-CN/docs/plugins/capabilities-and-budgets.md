---
title: 能力与预算
description: 插件申请的能力、每次调用获得的时间和内存，以及调用发生故障时会怎样。
---

# 能力与预算

插件在 `plugin.toml` 中申请能力。对插件的每次调用都在时间预算和内存上限之内运行。发生 panic 或超出预算的调用算作故障，故障过于频繁的插件会被禁用，直到你重载它或服务器重启。

## 能力 {#capabilities}

能力是插件被允许做的事，例如 `files` 或 `net_http`。插件在 `plugin.toml` 中列出它需要的能力：

```toml
id = "notes"
version = "0.1.0"
api_version = "1.0"
capabilities = ["files", "net_http"]
```

默认情况下（`require-trusted-plugins=false`），Calcite 会授予 `plugin.toml` 中声明的已知能力，但 [`ore_settings`](data-and-config.md#server-ore-settings)、`pause_hold`、`recovery_read`、`recovery_history`、`recovery_write`、`recovery_compensate` 和 `plugins/capabilities.toml` 的 `deny` 中列出的能力除外。这六项能力都必须由服主显式授予，即使插件受信任也不例外。对这些能力，`deny` 优先于 `grant`。如果插件自动获得了高权限能力（不在 9 项基础能力内且未由管理员显式授予），Calcite 会在启动日志中列出它们。

在 `calcite.properties` 中设置 `require-trusted-plugins=true` 可开启严格模式。严格模式下，44 项能力中有 9 项申请即授予，其余 35 项需要管理员在 `plugins/capabilities.toml` 中授予，`deny` 可以收回任意能力：

```toml
[plugins.notes]
grant = ["net_http"]
deny = ["files"]
```

严格模式下，ID 在 `trusted-plugins` 中的插件会获得它申请的所有能力，`session_op`、`action_audit`、`udp_listen`、`mine_from_origin`、`mining_observer`、`visibility_control`、`reserved_loot`、`broadcast_filter`、`ore_settings`、`pause_hold`、`recovery_read`、`recovery_history`、`recovery_write`、`recovery_compensate`、`mine_as_player` 和 `protect_mining` 除外，这些能力仍需使用 `grant` 显式授予。这些授权不会为原生代码提供沙箱。哪些能力申请即授予，见[参考](../../../../../docs/plugins/api/README.md#capabilities)。设为 `require-trusted-plugins=true` 时，权限提供者对 Minecraft 命令的授予只有在插件同时拥有 `session_op` 时才有效，拒绝则始终有效。

申请了未被授予的能力的插件仍会加载。控制台会列出它未获授予的能力，`has_capability` 对这些能力返回 false，每个需要它们的函数都返回 `missing_capability`。新版本会获得不同能力的[重新加载](reloading.md)会被拒绝，因此这种变更需要重启。如果有效的配置撤销了恢复权限，插件会在下次重新加载时失去这些权限，即使新版本加载失败也是如此。

如果只需[读取物品栏快照](inventories.md#inventory-recovery)，请在 `plugin.toml` 中申请 `recovery_read`。服主可以在 `plugins/capabilities.toml` 中为插件 `records` 授予此权限。

```toml
[plugins.records]
grant = ["recovery_read"]
```

插件因故障被停用后，其 `reserved_loot` 规则仍然有效。如果插件缺失、加载失败或未获授权，相应的容器将失去保护。

### 空服时继续运行 {#keeping-an-empty-server-ticking}

申请 `pause_hold`，并请服主在 `plugins/capabilities.toml` 中授权。要在所有玩家离开后继续工作，在 `on_load`、全局命令或全局任务中调用 `server_pause_hold(PAUSE_HOLD_UNTIL_RELEASED)`，完成后调用 `server_pause_hold(PAUSE_HOLD_RELEASE)`。重复请求只计算一次。如果服务器已暂停，世界将从下一刻恢复运行。撤销最后一个请求且没有玩家在线时，`pause-when-empty-seconds` 会重新开始计时。

也可以不用 `PAUSE_HOLD_UNTIL_RELEASED`，而是传入服务器刻数，到时请求会自动结束。每个插件只有一个请求，因此每次调用都会替换上一个请求的剩余部分。请求开始和结束时，服务器都会写入日志。以上功能需要 API 1.123。

没有玩家的世界仍遵循游戏自身的规则：300 刻之后，其中的实体和方块实体会停止运行，也不再收到 `level_tick`。如果任务需要它们，请用 `/forceload` 让该世界的一个区块保持加载。

`server_paused()` 返回服务器最近一次判断是否因无人在线而暂停的结果。读取该值不会改变倒计时。保持运行的请求从下一次判断起生效。该值与 `/tick freeze` 无关。

```toml
[plugins.nightwatch]
grant = ["pause_hold"]
```

停用插件将撤销其请求。重载成功或重启服务器后，插件必须重新请求。重载失败则保留旧版本。更改授权后需重启服务器。该请求不会取消 `/tick freeze`，也不会阻止服务器关闭。请求有效期间，服务器不会进入[深度休眠](../hosting.md#deep-sleep)。

### 插件可以打开哪些端口 {#which-ports-a-plugin-may-open}

拥有 `tcp_listen` 的插件可以打开 1024 及以上的 TCP 端口，用于自己的网页或 API。控制台会列出它打开的每个端口、所在地址，以及其他机器能否访问。`plugins/capabilities.toml` 中的 `listen` 可以把插件限制在你指定的端口上：

```toml
[plugins.map]
grant = ["tcp_listen"]
listen = ["127.0.0.1:8100"]
```

每一项是一个地址和一个端口。`127.0.0.1:8100` 只允许同一台机器上的程序连接。`*:8100` 在所有地址上打开该端口，除非被防火墙阻止，否则其他机器也可以访问。`listen = []` 不允许任何端口。低于 1024 的端口必须列出。

`listen` 并不授予能力本身：设为 `require-trusted-plugins=true` 时，插件还需要 `grant` 中的 `tcp_listen`。插件请求不允许打开的端口时，调用以 `denied` 失败，控制台会说明添加什么才能允许。

### 证书无人签名的服务器 {#a-server-whose-certificate-nobody-signed}

插件通过 TLS 连接的每台服务器，Calcite 都会检查其证书。数据库在安装时往往会自己生成证书，而这种证书没有受信任的签名。在同一台机器上或专用网络中，插件可以不做这项检查。对于其他位置的服务器，`certificates` 可以通过 SHA-256 允许一个证书：

```toml
[plugins.homes]
certificates = ["db.example.net:3306 9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"]
```

可以让 Calcite 查出 SHA-256。只写主机（与插件设置中的写法一致）和端口：`certificates = ["db.example.net:3306"]`。此时连接会失败，错误信息中有可以直接复制的整行内容。使用之前，请先确认该证书属于你的服务器。在服务器上运行 `openssl x509 -in server-cert.pem -noout -fingerprint -sha256` 可以看到它的 SHA-256。

此后，插件只接受来自该主机和端口的这个证书，不接受其他证书。如果服务器有一天出示了另一个证书，连接会失败，错误信息会说明证书已更改。这可能是攻击。请先在服务器上确认新证书的 SHA-256 正确，再允许它。插件自己无法更改这些设置。

## 预算 {#budgets}

| 调用 | 预算 |
|---|---|
| tick 中的大多数调用：事件、命令、任务 | tick 预算，默认 10 ms，由插件在该 tick 中的调用共享。每次调用获得该 tick 剩下的预算。 |
| 拥有 [`hold_tick`](#plugins-that-may-be-slow) 的插件的上述调用，以及针对客户端发送内容的调用 | 5 秒；若 `crash-hang-seconds` 或 `max-tick-time` 的五分之一更短，则以它为准。为 Paper 制作的插件可用两者中较小值的一半，默认为 12.5 秒 |
| 针对客户端发送内容的调用，例如 `"player_move"` 处理函数，或管理客户端对插件 [RPC 方法](services.md#management-rpc-methods)的调用 | 每次调用一个 tick 预算，每个客户端的调用限制在另一个 tick 预算中的一份之内（[洪泛](events.md#floods)） |
| 世界生成阶段 | 世界生成预算，默认 500 ms，每个区块阶段一份 |
| 针对存储插件所保存世界的调用 | 每次调用一份世界生成预算，实际时间至少 10 秒（[预算计量的是什么](#what-a-budget-measures)） |
| 原始网络钩子针对服务器发送的数据包的调用 | tick 预算，由插件在该 tick 中针对服务器发送的数据包的调用共享，与其他调用分开（[原始数据包](raw-packets.md#budget)） |
| 其他插件对它的[服务](services.md#time)的调用，或它对[其他插件的事件](events.md#a-plugins-own-events)的处理函数 | 每次调用一个 tick 预算，与它自己在该 tick 中的调用分开计算，且不超过调用方剩余量减去 1 ms |
| 上一层把调用交给它的 `"mob_ai"` [层](providers.md#wraps) | 插件 tick 预算的剩余部分，与它在该 tick 中的其他调用一样，且不超过调用方剩余量减去 1 ms。它的时间不计入调用方。 |
| 带有 [live 实例](live-instance.md#limits)的插件的每次调用，上面两行的调用、世界生成、原始数据包帧、`on_load` 和 `on_unload` 除外 | 除 tick 预算外，每次调用 5 秒，或 `crash-hang-seconds` 或 `max-tick-time` 的五分之一（取较短者）。实例的 `start` 有双倍时间。 |
| `on_load`、`on_unload`、`on_reload`，以及 `"server_started"`、`"server_stopping"` 和 `"restart_handoff"` 处理函数 | 5 秒，或该插件的 `load-budget-ms` |
| 拥有 [`hold_tick`](#plugins-that-may-be-slow) 的插件的上述调用 | 服务器启动和停止时，文件中每个 Java 插件 60 秒，最多 5 分钟。重载时，若有玩家在线，它们合计 15 秒或更短 |

插件在某个 tick 中的调用用完 tick 预算后，它在该 tick 中之后的调用会被跳过，不算故障。消息、只运行一次的任务和[异步操作](async-io.md)的结果不会丢失：它们会[等到下一个 tick](tasks-and-messages.md#messages)。

服务器的 tick 截止时间与插件预算是两回事。它不适用于在控制台输入或通过 RCON 发送的命令，这些命令即使在延迟的 tick 中也会执行。如果插件尚未用完预算，调用就因 tick 截止而中止，宿主会丢弃该调用尚未应用的效果。消息或只运行一次的任务随后会在下一个 tick 中[再运行一次](tasks-and-messages.md#messages)。中止不计为故障，也不会禁用插件；回放会在记录的位置中止调用。日志会写明插件和处理函数，每个处理函数最多每分钟一次。需要更长时间的插件可以申请 `hold_tick`。在跟不上进度的服务器上，插件仍可使用每个 tick 最初的十分之一，即每秒 20 tick 时为 5 毫秒。可以取消事件的处理函数不受此截止时间限制，在延迟的 tick 中也会被调用；`Observe` 处理函数则受限制。插件自己的预算仍然有效：用完后，它的处理函数会被跳过，它们本可取消的事情就会发生，除非起因是玩家发来的数据包。

管理员在 `calcite.properties` 中用 `plugin-tick-budget-ms`（1 到 1000）、`plugin-call-wait-ms`（50 到 10000）和 `plugin-worldgen-budget-ms`（1 到 60000）设置默认值，并在 `plugins/capabilities.toml` 中设置单个插件的值，其中 `tick-budget-ms` 最高为 60000，`wait-ms` 为 50 到 10000，`worldgen-budget-ms` 和 `load-budget-ms` 最高为 600000：

```toml
[plugins.notes]
tick-budget-ms = 20
wait-ms = 250
worldgen-budget-ms = 1000
load-budget-ms = 20000
heap-mb = 512
```

对于协议转换插件，`frame-budget-ms` 单独限制每个接收帧、发送帧和关闭通知的处理时间（1 到 60000 毫秒）。全新安装时每个转换帧的预算为 20 毫秒，常规刻任务的预算为 10 毫秒。未设置 `frame-budget-ms` 时，优先沿用该插件明确设置的 `tick-budget-ms`，其次沿用服务器自定义的刻预算。接收帧仍占用发送客户端的配额。转换插件发生故障时，客户端仍会断开连接。

### 可能较慢的插件 {#plugins-that-may-be-slow}

为 Paper 编写的代码在运行时会让服务器等待，没有什么会终止它。因此，从 Java 转换来的插件会请求 `hold_tick`。这样服务器会等待它的每次调用，而不是在 10 毫秒时终止，刻的截止时间也不会终止它们。一次调用最多可用 `crash-hang-seconds` 的一半；如果 `max-tick-time` 更小，则为它的一半。默认为 12.5 秒。拥有 `hold_tick` 但不是为 Paper 制作的插件有 5 秒。如果按名称为该插件设置了 `tick-budget-ms`，则以它代替上述时间。如果它小于 5 秒，该插件在一刻内的所有调用共用这段时间。其他插件的预算保持不变。

当这类插件在一刻内让服务器停顿 50 毫秒或更久时，日志会说明停顿了多久、发生在哪个处理函数中，每 10 秒最多一次。为 Paper 制作的插件的一次调用满 5 秒时，日志会说明服务器正在等待哪个插件的哪个处理函数。转换后的插件的调用如果耗时过长，会收到一个 Java 错误，日志会显示它，插件继续运行。如果这样仍不结束，插件会被彻底终止。所有调用合计会在 `crash-hang-seconds` 重启服务器之前结束，因此在缓慢的一刻中较晚开始的调用可用时间更少。这些插件在一刻内总共停顿满一秒后，它们的少数调用会等到下一刻：`player_move`、`mob_move`、`vehicle_tick`、`tab_complete`、`tick_start`、`tick_end`、消息，以及只运行一次的任务。这些调用会自行再次到来，或者不会丢失。其他调用仍会像在 Paper 上一样开始，直到插件在该刻内运行和等待的时间合计满 15 秒。此后的调用会被跳过，处理函数本可取消的操作会被拒绝。这时日志会说明第一个被跳过的是哪次调用、另外还有多少次，每个插件每分钟最多一次。

服务器启动时，这类插件有一分钟用于加载；停止时，有一分钟用于保存。包含多个 Java 插件的文件，每个插件各有一分钟，最多 5 分钟。5 秒后，日志会说明服务器在等待哪个插件，之后每 15 秒再说一次。有玩家在线时重载插件，所有人都会停住，因此它的 `on_unload`、`on_load` 和 `on_reload` 合计只有 15 秒；若 `crash-hang-seconds` 或 `max-tick-time` 的五分之三更短，则以它为准。没有人在线时，它们合计有一分钟，或 `max-tick-time` 的五分之三。你为插件设置的 `load-budget-ms` 会代替那一分钟，但不会延长重载时共用的时间。

插件会在保存世界之前停止。如果你的容器或面板在要求服务器停止一段时间后会强制结束它，例如 Docker 在 `--stop-timeout` 之后，请把这段时间设得比最慢的插件所需的更长。[热重启](../hosting.md)时，新进程的插件必须在 `restart-timeout` 之内加载完，否则旧服务器会继续运行。

这类插件还可以像 Paper 的主线程那样，在一次调用中途用 [`async_wait`](async-io.md#the-calls) 等待网络、数据库或另一台服务器。在此期间整个服务器停住不动。这段时间不计入插件的预算。在一刻内，每个插件最多可以等待 5 秒；所有插件连同它们等待的文件和区块合计 15 秒，`crash-hang-seconds` 或 `max-tick-time` 低于 25 秒时更短。插件在该刻第一秒之后运行的时间会从这 15 秒中扣除。服务器启动期间、第一刻之前，每个插件各有一分钟。

`require-trusted-plugins=true` 时，`hold_tick` 需要你授予，或该插件受信任。没有它，插件仍会加载，但使用通常的 10 毫秒，控制台会警告它可能停止工作。

### 预算计量的是什么 {#what-a-budget-measures}

预算计量的是插件线程在这次调用上花费的 CPU 时间，包括它调用的主机函数。线程等待运行的时间不计入，例如机器过载或在交换内存时。实际耗时超过预算四倍且至少达到等待限额的调用，无论 CPU 时间多少都算超出预算。因此，休眠或等待锁或 I/O 的调用最多可以拖住 tick 到其等待限额，但不能更久。等待限额默认为 1 秒，由 `calcite.properties` 中的 `plugin-call-wait-ms`（50 至 10000 毫秒）和 `plugins/capabilities.toml` 中 `[plugins.<id>]` 下的 `wait-ms` 设置。等待限额可以长于 `crash-hang-seconds` 或 `max-tick-time`，但挂起重启仍会先停止服务器。可占用 tick 的插件和 live 实例保留其预算 1.5 倍的较长限额。在 Linux 和 Windows 上，实际耗时不包括机器让线程等待的时间，例如所有处理器都在忙或容器的 CPU 限额已用完时。由于系统不提供这段时间的长短，在 Windows 上，如果线程在差不多同一时间也休眠过或等待过别的东西，这段时间会计入；在 macOS 上则始终计入。协议转换插件的每个帧至少有 1 秒的实际时间，因为每次超出预算都会断开一名玩家的连接。[数据文件夹](data-and-config.md#the-data-folder)调用花费的时间不计入上述任何一项。

针对存储插件所保存世界的调用至少有 10 秒的实际时间，因为它要等待磁盘。插件发生故障后的 `plugin-fault-window-seconds` 秒内，上限恢复为预算的四倍，因此每次都卡住的插件不会长时间拖住 `save-all flush`。

### 调用如何被停止 {#how-a-call-is-stopped}

- **原生。** 用 `--plugin` 构建的代码在循环回边和函数入口处计算燃料，每毫秒预算 1,000,000，燃料用完的调用会在当前位置停止。超出预算但燃料没有用完的调用，例如把时间花在主机中或在休眠的调用，会在它调用的下一个宿主函数处停止，如果不再调用宿主函数则运行到结束，两种情况都算作故障。
- **WebAssembly。** 燃料计算的是指令数，每毫秒预算 2,000,000，因此失控的循环在每台机器上都停在同一条指令。引擎还会每毫秒检查一次时间，在调用超过整个预算或实际耗时上限约 1 ms 后停止它（Windows 上为 16 ms）。结束时超出该 tick 剩余预算的调用，会在返回时算作故障。拥有 [`hold_tick`](#plugins-that-may-be-slow) 的插件不计燃料，因为计数会占用它三分之一到一半的运行时间。此时只有时间会让调用停止，它的 `mob_ai` `sense` 调用也都按顺序执行，不会提前在工作线程上运行。服务器记录输入（`record-inputs`）或回放日志时，它仍会计燃料。

由多个插件组成的插件（例如一组转换来的插件）可以用 `part_running(name)` 说明调用中从这一刻起运行的是哪一个。如果调用被停止或失败，日志和报告会写出这一部分的名称；如果占用调用时间最多的是另一部分，也会写出它的名称。

检查谁可以进入游戏的插件（例如要求玩家输入密码的插件）用 `guards_logins(name, on)` 说明这一点。如果它因故障或自己声明而停止，日志和管理员会得知没有人的登录受到检查，或者还有哪个插件仍在检查。如果没有转发玩家的代理，处于离线模式的服务端此时会让任何人用任何名称进入，这一行也会写明。

## 内存 {#memory}

`calcite.properties` 中的 `plugin-heap-mb`（默认 256 MiB，1 到 1024）或单个插件的 `heap-mb`（最多 2048）限制它的内存。当 `plugin-heap-mb` 为 256 时，拥有 `hold_tick` 且没有自己的 `heap-mb` 的插件上限为 512 MiB。包含多个 Java 插件的文件，从第二个插件起每个增加 256 MiB，最多 2048 MiB。如果转换后的插件在清理之后仍占用五分之四的内存，日志会说明。

- **原生。** 每次调用都在插件自己的堆中运行，这个堆最多容纳到上限，并在调用返回时重置。把堆用满的调用会 panic，算作故障。插件在调用之间保留的内容存放在主机中，例如它的[数据和配置](data-and-config.md)，以及它在 `on_load` 中设置的注册句柄。具有 `live` 能力的插件还有一个 [live 实例](live-instance.md)，其内存不会重置。
- **WebAssembly。** 上限作用于每个实例的线性内存，这块内存在调用之间保留，并且不会缩小。插件的调用共用一个实例，地形插件还为世界生成阶段另有最多 16 个实例。模块无法让内存增长到超过上限：Calx 插件会 panic，算作故障。

用 C 或 Rust 等其他语言编写的原生插件不受这些限制。它的调用直接在服务器自己的内存中运行：不计燃料，没有内存上限，调用分配的内存在返回或失败时也不会释放。超出预算的调用仍会在它调用的下一个宿主函数处停止，但它打开或锁定的内容会保持原样。如果不调用任何宿主函数，它会运行到结束，因此永不结束的循环会让服务器一直停顿，直到 `crash-hang-seconds` 重启服务器。只有在信任作者时才安装这样的插件，或者把它构建为 WebAssembly，在那里这些限制对任何语言都有效。

## 故障 {#faults}

调用在以下情况算作故障：

- 它发生 panic，或 WebAssembly 调用陷入 trap；
- 它用完燃料或超出预算；
- 它的 `on_call` 返回负状态码，但服务的调用和其他插件事件的处理函数除外，它们的状态码会返回给调用方。

除负状态码外，其余情况都会写入 `crash-reports/plugin-<time>-<id>.txt`，格式与原版的崩溃报告相同。

故障只影响插件的那一次调用，它的下一次调用照常运行。在 panic、trap 或因超出预算被停止的调用之后，WebAssembly 插件的下一次调用会使用新的实例：

- 主机保管的内容会保留：插件的记录、任务、处理函数、命令、声明接管的提供者、服务和句柄，以及它正在等待的操作，例如读取文件。
- 模块在调用之间保留在自己内存中的内容会丢失。Calx 插件只有使用 `std.memory` 的 `Global` 时才会在那里保留内容，而它此时会是空的。在 C 或 Rust 插件中，所有静态变量都会恢复为初始值，`on_load` 也不会再次运行来设置它们。需要长期保留的内容应存入[记录](data-and-config.md)；用到缓存值的代码，应在缓存值不存在时重新读取。`on_unload` 也会在新的实例中运行，因此，如果它要保存静态变量，必须先确认这些变量已经加载，否则会用初始值覆盖记录。

请求 [`hold_tick`](#plugins-that-may-be-slow) 的插件则会从头重新启动。从 Java 转换来的插件把它所知道的一切都放在那块内存中，因此在新的实例里它什么也不会做，也不会报告故障。在该刻剩余的时间里，它不会再被调用。之后，服务器用正在运行的代码[重新加载](reloading.md)它，会执行 `on_load`，但不执行 `on_unload`，因此它未保存的内容会丢失。这次故障与其他故障一样计入上限，无法重新启动的插件会被停用。服务器录制输入时不会这样做，对于设置了 `reloadable = false`、生成地形或向自己的数据包添加文件的插件也不会。它们之后的调用都会出现故障，直到你重启服务器，或故障次数达到上限而将它们停用。

[存储世界](../../../../../docs/plugins/STORAGE.md)的插件用一个单独的实例处理存储调用，与它的其他调用分开。存储调用发生故障时，无论插件是原生的还是 WebAssembly 的，这个实例都会被关闭，服务器会打开一个新的实例。

被停止的 [live 实例](live-instance.md#faults)会失去内存并重新开始。

当协议转换插件在处理某一帧时发生故障，日志行和报告还会说明它当时在处理什么：数据包、玩家以及数据包正文的大小，例如 `in play/minecraft:container_set_content to Steve, 214312 bytes`。来自旧版客户端的数据包以其在该客户端协议中的编号表示。

在 `plugin-fault-window-seconds`（默认 60）之内发生 `plugin-fault-limit` 次故障（默认 5）后，插件会被禁用：它不再被调用，它的堆被释放，终端、日志和聊天中的管理员都会收到通知。如果它曾为保护某些内容而阻止过操作，日志会说明这些内容现在已不设防。`/plugin reload <id>` 可以[重新启动它](reloading.md)，效果与服务器重启后一样。有世界生成正在进行的插件会在其完成后被禁用。负责权限的插件被停用后，在它重新加载或其他插件接管之前，只有 4 级管理员保留原本开放的插件权限。设为 `plugin-permission-fallback=true` 可改用各项权限的默认值，玩家可能因此获得原本被拒绝的权限。如果 `plugins/overrides.toml` 中的 `permissions` 指定了有效的插件 ID，但没有插件接管权限，也适用这条规则。如果启动时出现这种情况，Calcite 会在日志中记录警告。更正指定的插件 ID 后，请重启服务器。Calcite 在启动时检查此设置，重载的插件接管、继续管理或放弃权限管理时也会检查。

为每个连接分配独立堆的协议转换插件（`TRANSLATE_FLAG_CONNECTION_HEAP`）在处理某个客户端的调用时，可能会崩溃或返回错误。此时只有该客户端会断开连接，这次故障不计入上限，其他旧版本玩家不受影响。在每个时间窗口内，只有前 5 次此类故障会各自留下一行日志和一份崩溃报告，其余的次数随后汇总成一行。超出预算的调用仍会计入上限，因为它会拖慢整个服务器。

将 `plugin-fault-limit` 设为 `0`，插件就不会因故障而被禁用，例如所有旧版本玩家都依赖的协议转换插件。若只针对一个插件，请在 `plugins/capabilities.toml` 的 `[plugins.<id>]` 下设置 `fault-limit`（0 到 1000）。对该插件而言，它会取代服务器的上限。

上限为 0 时，出现故障的调用仍会被停止；转换插件在处理某个客户端的帧时发生故障，该客户端仍会断开连接。每个时间窗口内，只有前 5 次故障会各自写入一行日志并生成崩溃报告，其余故障的次数随后汇总为一行。

## 隔离 {#quarantine}

沙箱无法拦住受信任的原生插件所做的一切：它的 `unsafe` 代码中的崩溃，例如段错误，会让服务器终止。每次调用都在上下文 `plugin:<id>:<handler>` 下运行，因此崩溃报告会写明插件，服务器会[隔离](../hosting.md#the-crash-report-and-the-quarantine)它。在管理员用 `quarantine release` 按 `quarantine list` 给出的编号移除它的条目之前，它在下次启动时不会加载。
