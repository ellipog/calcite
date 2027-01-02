---
title: 异步 I/O
description: 在游戏刻之外进行 HTTP 请求、文件、SQLite 和套接字操作，并录制结果以供回放。
---

# 异步 I/O

每个游戏刻开始时，服务器会收集已完成的操作，并在 `tick_start` 之前按句柄顺序调用 `@io`。开启 `record-inputs` 即可在回放时重现这些结果。

在 `plugin.toml` 中用 `capabilities = ["files"]` 申请 ABI 要求的 `files`（`CAP_FILES`）权限。将 `hello` 写入 `plugins/notes/files/note.txt`。路径相对于 `plugins/<id>/files/`，读取时无需发送数据，因此传入 `[]`。

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN}
import calcite.attrs.{every, io, plugin}
import calcite.kit
import calcite.kit.{FileOp, IoResult}

@plugin(id: "notes", name: "Notes", version: "0.1.0")
pub struct Notes {
    refresh: Refresh
    loaded: Loaded
}

@every(ticks: 1200)
pub fn refresh(ctx: GlobalCtx) ! AbiError {
    _ = try kit.file(ctx, FileOp.Read, String("note.txt"), [], Loaded.callback())
}

@io
pub fn loaded(ctx: GlobalCtx, r: IoResult) ! AbiError {
    if r.ok {
        try kit.log(ctx, LOG_LEVEL_INFO, "Read {r.data.len()} bytes")
    } else {
        try kit.log(ctx, LOG_LEVEL_WARN, String("Read failed"))
    }
}
```

## 提交请求与接收结果 {#submission-and-completion}

`refresh` 每 1,200 个游戏刻请求读取一次。如果缺少权限或路径无效（如 `../note.txt`），`try` 会立即向上传递 `AbiError`。请求被拒绝后不会触发回调。

提交成功只会返回 `AsyncOp`，而非文件内容。`@io` 根据 `loaded` 生成 `Loaded.callback()`。在 `Notes` 中注册这两个函数对应的组件。示例中的两个函数都使用 `GlobalCtx`。若从区域发起请求，回调应使用 `RegionCtx`。区域请求会排队等到同步屏障再处理。

工作线程负责读取文件，不占用游戏刻线程。操作完成后，先检查 `r.ok` 再使用 `r.data`。文件不存在或大于 16 MiB 时，`r.ok == false`，原因见 `r.error`。空文件也可以读取成功。

区域回调跟随发起请求的玩家会话。玩家离线后，回调仍会收到结果，但不能再访问该区域内的玩家。

如需取消，请保留句柄，在同一插件中调用 `try kit.cancel_io(ctx, op)`。取消生效后，宿主会丢弃迟到的结果，但无法撤销已完成的工作。读取完成后，句柄在下次收集结果时失效。

## 调用 {#the-calls}

每个发起工作的调用都接受一个回调编号（如 `Loaded.callback()`），并立即返回一个 `AsyncOp`。结果在之后某个游戏刻开始时，以调用该 `@io` 处理函数的形式返回，格式为 NBT 复合标签：`ok`，然后是 HTTP 的 `status`、`headers` 和 `body`，文件和套接字消息的 `data`，SQL 的 `rows`，或 `ok` 为 false 时的 `error`。`IoResult` 会读取它，正文放在 `data` 中。如果结果到达时插件在该 tick 中已没有时间，它会等到下一个 tick，并排在较新的结果之前。套接字消息在整个服务器上最多可有 1,024 条、共 8 MiB 这样等待。超出的会被丢弃，并记入日志。表中列出了封装每个调用的 `kit` 函数。

只有全局实例可以启动 `async_udp_listen` 和 `async_tcp_listen`。其余调用在全局回调和区域回调中都可以使用。缺少相应能力时，发起调用以 `missing_capability` 失败；插件有 256 个操作正在进行时，以 `denied` 失败。设为 `require-trusted-plugins=true` 时，`files` 和 `sqlite` 仍在申请后即授予，但 `net_http`、`sockets`、`udp_listen` 和 `tcp_listen` 需要管理员在 `plugins/capabilities.toml` 中授予。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `async_http(request, callback)` | 发送 HTTP 或 HTTPS 请求：一个 NBT 复合标签，包含 `method`（省略时为 `GET`）、`url`、`headers`（每项是包含 `name` 和 `value` 的复合标签）以及 `body`。`kit.http` 根据 `Request` 构建它。`redirects` 是最多跟随的重定向次数，省略时为 10，为 0 时得到的就是重定向本身。请求有 30 秒时限，`timeout_ms` 更短时以它为准，响应正文超过 16 MiB 时失败。需要 `net_http`。 | URL 不是 `http://` 或 `https://` 或包含空格、使用 `CONNECT`、`GET` 或 `HEAD` 带有正文，或带有由宿主设置的 `Host`、`Content-Length`、`Transfer-Encoding` 或 `Connection` 头时返回 `bad_argument`。 |
| `async_file(op, path, data, callback)` | 读取、写入、追加、删除或列出（`FileOp`）`plugins/<id>/files/` 下的某个路径。写入会替换整个文件。写入或追加会创建所需的文件夹。列出会给出排好序的名称，每行一个。`entries` 同样为每项给出一行，名称之前是以字节为单位的大小（文件夹为 -1）和自 1970 年以来以毫秒计的最后修改时间：`1532 1766390400000 house.nbt`。它不列出链接。`kit.file` 对其进行了封装。需要 `files`。 | 操作未知或数据超过 16 MiB 时返回 `bad_argument`。路径为空、是绝对路径、超过 512 字节，或含有空部分、以 `.` 或空格结尾的部分、`.` 或 `..` 部分、`NUL` 之类的 Windows 设备名、NUL 字符、`\` 或 `:` 时返回 `denied`。经过符号链接的路径会在结果中失败。路径中含有由 `.calcite-write-` 加 32 位小写十六进制数字组成的名称时也一样：服务器写入时会先写到这样的文件，列出时也会略去它。 |
| `async_sql(sql, params, callback)` | 在插件自己的数据库 `plugins/<id>/plugin.sqlite` 上运行一条带 `?` 参数的语句。`params` 是一个由复合标签组成的 NBT 列表，每个复合标签包含 `int`、`real`、`text` 或 `blob` 之一，不含任何键时表示 null。空字节或 NBT 结束标签表示没有参数。`rows` 包含同样的复合标签，`last_insert_id` 是最后插入的行的 ID。`kit.sql` 接受 `SqlValue`。需要 `sqlite`。 | 语句为空、超过 1 MiB，`params` 超过 16 MiB，或参数超过 1,024 个时返回 `bad_argument`。`params` 既不为空，也不是 NBT 列表或结束标签时返回 `bad_layout`。 |
| `async_hash(request, callback)` | 用 Argon2、BCrypt 或 PBKDF2 计算密码的哈希。请求是 NBT 复合标签，包含 `algorithm`（`argon2id`、`bcrypt`、`pbkdf2_sha256` 等）、`password`、`salt`、`rounds` 和 `length`，Argon2 还有以 KiB 为单位的 `memory`、`lanes`、`secret` 和 `data`。字节在 `data` 中返回。`rounds` 是 Argon2 的遍数、PBKDF2 的迭代次数，对 BCrypt 则是 2 的成本次方。BCrypt 返回 24 字节，保存的哈希只保留其中 23 字节。最多同时运行 4 个，总共使用 256 MiB，其余的等待。用 `async_wait` 等待时，服务器会停到哈希算完为止。不需要任何能力。 | 以下情况返回 `bad_argument`：无法读取的请求，Argon2 的盐少于 8 字节或 BCrypt 的盐不是 16 字节，超过 256 MiB、16 条通道或所有遍数合计 8 GiB，BCrypt 成本超过 18，或迭代超过 1000 万次。 |
| `async_socket(kind, address, callback)` | 打开到 `host:port` 或到 `ws://`、`wss://` URL 的 TCP、UDP、TLS 或 WebSocket 连接（`kit.Socket`）。它每收到一条消息，操作就再完成一次：TCP 数据每块最多 16 MiB，UDP 的每个数据报都来自打开时指定的地址，WebSocket 的每条消息完整送达。WebSocket 消息超过 16 MiB 时，套接字以失败结束。TCP 套接字在连接建立时还会完成一次，不带数据，但 `address` 给出所连接的 IP 地址。TLS 套接字是加密的 TCP 套接字，始终会检查服务器的证书、名称和有效期。它的第一个结果带有 `version`、`cipher` 和 `certificates`（服务器的证书，DER 格式）。要信任自己的证书而不是系统的证书，请把它们以 PEM 格式放在地址的换行之后。关闭或失败时，其最后一个结果的 `ok` 为 false。`kit.socket` 对其进行了封装。需要 `sockets`。 | 地址无法解析，或 UDP 主机不是 IP 地址或 `localhost` 时返回 `bad_argument`。 |
| `async_udp_listen(address, callback)` | 在实时服务器的全局回调中监听 UDP 数据报。需要 `udp_listen`。首次成功表示绑定完成。后续批次用 `kit.udp_messages` 读取，用 `kit.udp_reply` 回复。如需知道每个数据报的来源地址，请在 `address` 中换行后写上 `from`，并用 `kit.udp_messages_from` 读取各批次。来源地址可以伪造。约 1200 次收集未收到数据报时路由失效。玩家身份需另行验证。每个监听器最多保留 1024 个近期通信端点。每个数据报最多 4096 字节。每次收集最多接收 256 条消息和 262144 字节，其中每条消息的附加信息占 10 字节。超出的数据报直接丢弃，不会触发回调。 | 录制或回放期间，或者一个插件超过 4 个监听器时返回 `denied`。未指定本地 IP 或 `localhost` 以及 1024 至 65535 的端口时返回 `bad_argument`。 |
| `async_tcp_listen(address, callback)` | 在实时服务器的全局回调中监听 TCP 连接。需要 `tcp_listen`，以及管理员[允许](capabilities-and-budgets.md#which-ports-a-plugin-may-open)的地址。`address` 为 `host:port`，`*` 表示本机的所有地址，端口 0 由系统选择。第一个结果说明端口已打开，并给出其 `address` 和 `port`。每个到来的连接都会让监听再次完成，结果带有 `connection`，它是使用同一回调的独立 `AsyncOp`，并附有来源的 `address` 和 `port`。连接发来的数据和它的结束都是该操作的结果，与 TCP 套接字相同。一个插件最多可以同时打开 128 个连接，更多的需要等待。取消监听会关闭端口，但其连接保持打开。[重新加载](reloading.md)会把端口交给新版本，中途不会关闭。 | 管理员不允许的地址，以及录制或回放期间返回 `denied`。地址不是带端口的 IP 地址、`localhost` 或 `*` 时返回 `bad_argument`。端口被占用时在结果中失败，第五个端口也一样。 |
| `async_send(op, data)` | 在已打开的套接字上发送字节。`kit.send_bytes` 对其进行了封装。 | 操作不是已打开的套接字时返回 `bad_handle`。操作已不存在时返回 `stale_handle`。操作属于其他插件时返回 `not_found`。对于 UDP 监听器，数据不是 `kit.udp_reply` 能写出的回复时返回 `bad_argument`。对于到达 TCP 监听的连接，还有 2 MiB 等待发送时返回 `denied`，请在之后的游戏刻发送剩余部分。 |
| `async_start_tls(op, server, own_check)` | 在插件已打开的 TCP 连接上转入 TLS，用于先以明文开始、随后切换的协议，例如 MySQL 的协议或邮件的 `STARTTLS`。请在读完服务器对切换的答复之后调用。套接字的句柄保持不变，它的下一个结果说明已重新打开，并附上 `version`、`cipher`、`certificates` 和 `checked`，或说明未能打开的原因；若未能打开，套接字随即关闭，绝不会退回明文。`server` 是证书必须对应的名称，换行之后可以给出代替系统证书受到信任的证书。`own_check` 表示插件不需要 Calcite 的检查，因为它自行检查证书或接受任何证书。只有当套接字实际连接到本机或私有地址上的服务器时才有效。此时 `checked` 为 0，并由 `address` 说明所在位置。需要 `sockets`。 | 套接字打开之前，以及已在转入途中时返回 `pending`；此时 `async_send` 也返回 `pending`，且不发送任何内容。服务器发来的内容尚有未交给插件的部分时返回 `conflict`。不是由插件打开的 TCP 连接时返回 `bad_handle`。主机无效或证书无法读取时返回 `bad_argument`。如果服务器在握手之前又发来内容，由于它未经加密，连接将失败。 |
| `async_result(op)` | 输入日志录制的结果。`@io` 会替你读取。一次性操作的结果保留到下次收集，套接字的结果保留到其下一条消息。`kit.result` 对其进行了封装。 | 完成之前返回 `pending`。操作已不存在时返回 `stale_handle`。操作属于其他插件时返回 `not_found`。 |
| `async_cancel(op)` | 取消一个操作或关闭一个套接字。之后到达的结果会被丢弃。`kit.cancel_io` 对其进行了封装。 | 操作已不存在时返回 `stale_handle`。操作属于其他插件时返回 `not_found`。 |
| `async_wait(timeout_ms)` | 让服务器停下等待，直到插件的某个操作有了结果、某个套接字收到消息，或时间已到，并说明是哪一种。之后可用 `async_result` 读取，直到插件再次等待或下一次收集。不会为它调用 `@io`。其他插件的结果留到收集时。只有 WebAssembly 插件的全局实例、可触及整个服务器的调用以及 `"player_login"` 的处理函数才能等待。需要 [`hold_tick`](capabilities-and-budgets.md#plugins-that-may-be-slow)，它也限制等待多久。 | 原生插件中返回 `unsupported`。时间用尽不算失败：`end` 会说明。 |
| `between_ask()` | 请求在[两个游戏刻之间](#between-two-ticks)一有时间就调用 `@on_between`。在调用到来之前再次请求不会有任何变化。 | `plugin.toml` 中没有 `between_ticks = true` 时返回 `unsupported`。 |
| `between_left()` | 两个游戏刻之间的这一轮还能用多少微秒。在游戏刻中，表示插件还能用多久来做[可以等待的工作](#work-that-can-wait)。 | |

所有插件共用执行语句的线程，因此每条语句最多可使用 500 毫秒的 CPU 时间，总耗时最多 5 秒。超过任一限制的语句会以 `interrupted` 失败。如果当时在事务中，接下来请发送 `ROLLBACK`。若 SQLite 已经回滚了该事务，这条语句会失败，但没有害处。

插件的数据库被限制在它自己的文件内，因此 `ATTACH`、`VACUUM` 和各种 pragma 都会失败。只有单独发送且不带参数的 `PRAGMA journal_mode = WAL` 会被放行。它为数据库启用预写日志（WAL），让小规模写入快得多，并返回一行 `wal`。此后文件会一直使用该日志，因此请求一次即可。再次请求没有害处，而插件无法将其关闭。代价是断电时可能丢失最后的写入，但不会损坏数据库。在事务中，或其他程序正在使用该文件时，这条语句会失败，数据库则保持原样。旧版服务器始终会拒绝它。

启用日志后，最新的写入会先保存在 `plugin.sqlite-wal` 中，直到 SQLite 将其移入 `plugin.sqlite`。执行一次大型事务后，日志会保持那个大小，直到插件卸载或服务器停止。手动复制数据库或用其他程序打开它之前，请先停止服务器。在不同时刻复制的这两个文件无法相互匹配，而且其他程序可能会在服务器仍在写入时移除日志。崩溃后，日志中可能还有最后的写入，因此请同时复制这两个文件。

`async_send`、`async_result` 和 `async_cancel` 会立即返回这些错误，在区域中也是如此；如果句柄不是操作的句柄，三者都返回 `bad_handle`。区域请求的内容在同步屏障处执行，但插件的调用在那之前就能看到：提出请求的调用自己马上能看到，之后的所有调用在它成功后也能看到。本游戏刻发起的操作处于 `pending`，本游戏刻打开的套接字可以接收发送请求，已取消的操作返回 `stale_handle`。如果到同步屏障时套接字已经关闭，等待它的发送会被丢弃，服务器会记录一条警告。

## 两个游戏刻之间 {#between-two-ticks}

结果通常要等到下一个游戏刻开始，因此十个各自依赖上一个答案的查询需要十个游戏刻。插件的 `plugin.toml` 中有 `between_ticks = true` 时，在两个游戏刻之间也能在结果到达后立即收到，此时请求的内容会马上发出。

在 `@io` 处理函数之后，如果插件有 `@on_between` 函数（`fn name(ctx: GlobalCtx)`），服务器会调用它。插件也可以用 `between_ask` 请求这次调用。

- 一轮（`@io` 处理函数加上 `@on_between`）最多可用 10 ms，`between_left` 会说明还剩多少。所有插件在两个游戏刻之间共有 30 ms。一轮超出的时间会从之后的轮次中扣除。
- 服务器在两轮之间处理玩家的数据包，因此世界可能与上一轮时不同。任务、发给 UDP 监听器的数据报，以及连到没有其他连接的 TCP 端口的连接，仍随游戏刻到来。
- 如果服务器的游戏刻用满了 50 ms，两刻之间就没有时间。这时结果会在下一个游戏刻开始时到达，与没有此键时相同。

### 可以等待的工作 {#work-that-can-wait}

需要大量计算的插件可以分步进行，并在每一步之后查看 `between_left`。在两个游戏刻之间，它是这一轮剩余的时间。在游戏刻中，它是所有插件每刻共有的 5 ms 中剩余的时间，因此即使服务器在两刻之间没有空闲，工作也能推进一点。为 0 时，把剩下的留到以后，并用 `between_ask` 请求一轮。第一刻之前，以及插件加载、重新加载或关闭期间，则最多为 10 秒。如果一刻已经持续了一秒，则为 0。

## 录制与回放 {#recording-and-replay}

只要还有进行中的操作，每次收集结果（`ServiceHost.cut`）时，处于录制模式的 `Link` 都会保存一批 `PLUGIN_IO` 数据，即使该批为空。每条记录包含操作句柄、编码后的结果和结束标志，按句柄排序。回放时按句柄匹配相同的操作，在相同的收集时点返回对应批次，无需重新读取文件。

请勿公开录制文件。即使插件只输出字节数，录制文件也可能包含完整的文件内容和错误信息。

参考文档（英文）：[async](../../../../../docs/plugins/api/async.md)。
