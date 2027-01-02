---
title: Async I/O
description: HTTP requests, files, SQLite and sockets off the tick, with results recorded for replay.
---

# Async I/O

At the start of each gameplay tick, the server collects completed operations and calls `@io` in handle order, before `tick_start`. Enable `record-inputs` to replay the results.

Request `capabilities = ["files"]` in `plugin.toml`. The ABI requires `files` (`CAP_FILES`). Put `hello` in `plugins/notes/files/note.txt`. Paths are relative to `plugins/<id>/files/`. A read sends no bytes, hence `[]`.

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

## Submission and completion

Every 1,200 ticks, `refresh` requests a read. `try` propagates an immediate `AbiError` if the capability is missing or the path is invalid (for example, `../note.txt`). No callback follows a rejected request.

Success at submission gives you an `AsyncOp`, not the bytes. `@io` generates `Loaded.callback()` from `loaded`. Include both parts in `Notes`. Use `GlobalCtx` for both functions here, or pair a region request with a `RegionCtx` handler. Region requests queue until the barrier.

The worker reads off the tick thread. On completion, check `r.ok` before using `r.data`. A missing file or one larger than 16 MiB gives `r.ok == false` and a reason in `r.error`. An empty file can succeed.

A regional callback follows the initiating player's session. If the player leaves, the callback still receives the result but has no local player access.

To cancel, keep the handle instead of discarding it and call `try kit.cancel_io(ctx, op)` from the same plugin. Once cancellation takes effect, the host drops late results. It cannot undo work already done. A completed read's handle expires at the next collection.

## The calls

Each call that starts work takes a callback number, such as `Loaded.callback()`, and returns an `AsyncOp` at once. The result comes back as a call to that `@io` handler at the start of a later tick, as an NBT compound: `ok`, and then `status`, `headers` and `body` for HTTP, `data` for files and socket messages, `rows` for SQL, or `error` when `ok` is false. `IoResult` reads it, with the body in `data`. Results that come in a tick with no time left for the plugin wait for the next tick and go ahead of newer ones. For sockets, up to 1,024 messages and 8 MiB of them can wait on the server. Past that they're dropped, and the log says so. The table names the `kit` function that wraps each call.

Only the global instance can start `async_udp_listen` and `async_tcp_listen`. The other calls work in both global and region callbacks. Starting one fails with `missing_capability` without its capability, and with `denied` while the plugin has 256 operations in flight. With `require-trusted-plugins=true`, `files` and `sqlite` are still granted on request, but `net_http`, `sockets`, `udp_listen` and `tcp_listen` need the operator's grant in `plugins/capabilities.toml`.

| Call | Does | Fails with |
| --- | --- | --- |
| `async_http(request, callback)` | Sends an HTTP or HTTPS request: an NBT compound of `method` (`GET` when left out), `url`, `headers`, each a compound of `name` and `value`, and `body`. `kit.http` builds it from a `Request`. `redirects`, 10 when left out, is the most it follows, and with 0 the answer is the redirect itself. The request has 30 seconds, or `timeout_ms` where that's less, and a response body over 16 MiB fails. Needs `net_http`. | `bad_argument` for a URL that isn't `http://` or `https://` or has a space, a `CONNECT`, a body on a `GET` or `HEAD`, or a `Host`, `Content-Length`, `Transfer-Encoding` or `Connection` header, which the host sets. |
| `async_file(op, path, data, callback)` | Reads, writes, appends to, deletes or lists (`FileOp`) a path under `plugins/<id>/files/`. A write replaces the whole file. A write or append makes the folders it needs. A list gives the names, sorted, one per line. `entries` gives a line for each too, with its size in bytes, or -1 for a folder, and when it last changed, in milliseconds since 1970, before the name: `1532 1766390400000 house.nbt`. It leaves links out. `kit.file` wraps it. Needs `files`. | `bad_argument` for an unknown op or data over 16 MiB. `denied` for a path that's empty, absolute or over 512 bytes, or has an empty part, a part ending in `.` or a space, a `.` or `..` part, a Windows device name such as `NUL`, a NUL character, a `\` or a `:`. A path through a symbolic link fails in the result. So does a path with a name made of `.calcite-write-` and 32 lowercase hex digits. The server writes to such a file first, and a list leaves it out. |
| `async_sql(sql, params, callback)` | Runs one statement with `?` parameters on the plugin's own database, `plugins/<id>/plugin.sqlite`. `params` is an NBT list of compounds holding one of `int`, `real`, `text` or `blob`, or nothing for null. Empty bytes or an NBT end tag mean no parameters. `rows` holds the same compounds, and `last_insert_id` the last inserted row's ID. `kit.sql` takes `SqlValue`s. Needs `sqlite`. | `bad_argument` for an empty statement, one over 1 MiB, `params` over 16 MiB, or over 1,024 parameters. `bad_layout` when `params` isn't empty, an NBT list or an end tag. |
| `async_hash(request, callback)` | Hashes a password with Argon2, BCrypt or PBKDF2: an NBT compound of `algorithm` (`argon2id`, `bcrypt`, `pbkdf2_sha256` and so on), `password`, `salt`, `rounds` and `length`, and for Argon2 `memory` in KiB, `lanes`, `secret` and `data`. The bytes come in `data`. `rounds` is Argon2's passes, PBKDF2's iterations, and for BCrypt 2 to the power of its cost. BCrypt gives 24 bytes, of which a saved hash keeps 23. At most 4 run at the same time, with 256 MiB together, and the others wait. Waiting for one with `async_wait` holds the server up until it's done. Needs no capability. | `bad_argument` for a request that can't be read, a salt under 8 bytes for Argon2 or other than 16 for BCrypt, more than 256 MiB, 16 lanes or 8 GiB over all passes, a BCrypt cost over 18, or more than 10 million iterations. |
| `async_socket(kind, address, callback)` | Opens a TCP, UDP, TLS or WebSocket connection (`kit.Socket`) to `host:port`, or to a `ws://` or `wss://` URL. Each message it receives completes the operation again: TCP data in pieces of up to 16 MiB, each UDP datagram from the address it was opened to, and each WebSocket message whole. A WebSocket message over 16 MiB ends the socket with a failure. A TCP socket also completes once when it connects, with no data but `address`, the IP address it connected to. A TLS socket is a TCP one that's encrypted, and the server's certificate, name and dates are always checked. Its first result has `version`, `cipher` and `certificates`, the server's in DER. To trust certificates of your own in place of the system's, put them in PEM after a line break in the address. When it closes or fails, its last result has `ok` false. `kit.socket` wraps it. Needs `sockets`. | `bad_argument` for an address that doesn't parse, or a UDP host that isn't an IP address or `localhost`. |
| `async_udp_listen(address, callback)` | Listens for UDP datagrams, from a global callback on a live server. Needs `udp_listen`. The first success confirms the bind. Decode later batches with `kit.udp_messages` and reply with `kit.udp_reply`. To know the address each datagram is from, put `from` after a line break in `address` and read the batches with `kit.udp_messages_from`. A sender can make that address up. A peer expires after about 1200 collections without a datagram. Authenticate players separately. Each listener keeps up to 1024 recent peers. A datagram can carry up to 4096 bytes. Each collection accepts up to 256 messages and 262144 bytes including 10 bytes per message. Excess datagrams are dropped without a callback. | `denied` when recording or replaying, or past 4 listeners for one plugin. `bad_argument` unless the address is a local IP literal or `localhost` and the port is 1024 to 65535. |
| `async_tcp_listen(address, callback)` | Listens for TCP connections, from a global callback on a live server. Needs `tcp_listen`, and an address the operator [allows](capabilities-and-budgets.md#which-ports-a-plugin-may-open). `address` is `host:port`, with `*` for every address of the machine and port 0 for one the system picks. The first result says that the port is open, with its `address` and `port`. Each connection that comes completes the listener again with `connection`, an `AsyncOp` of its own with the same callback, and the `address` and `port` it's from. What it sends and its end are that operation's results, as a TCP socket's are. A plugin can have 128 of them open, and more wait. Cancelling the listener closes the port, and its connections stay open. A [reload](reloading.md) hands the port to the new version without closing it. | `denied` for an address the operator doesn't allow, and when recording or replaying. `bad_argument` unless the address is an IP address, `localhost` or `*` with a port. A port that's taken fails in the result, and so does a fifth one. |
| `async_send(op, data)` | Sends bytes on an open socket. `kit.send_bytes` wraps it. | `bad_handle` for an operation that isn't an open socket. `stale_handle` once it's gone. `not_found` for another plugin's operation. `bad_argument` on a UDP listener for data that isn't a reply `kit.udp_reply` could have written. `denied` while 2 MiB still wait to be sent on a connection that came to a TCP listener: send the rest in a later tick. |
| `async_start_tls(op, server, own_check)` | Goes on under TLS over a TCP connection the plugin has open, for a protocol that begins in the clear and switches, such as MySQL's or mail's `STARTTLS`. Call it once the server's answer to the switch has been read. The socket keeps its handle, and its next result says that it's open again, with `version`, `cipher`, `certificates` and `checked`, or why not, and then it's closed. It never goes back to the clear. `server` is the name the certificate has to be for, with certificates to trust in place of the system's after a line break. `own_check` says that the plugin does without Calcite's check, since it checks the certificate itself or takes any. That only holds for a server on the same machine or at a private address, by where the socket is really connected to. Then `checked` is 0 and `address` says where that is. Needs `sockets`. | `pending` before the socket is open, and while it's on its way already: `async_send` gives that too, and sends nothing. `conflict` while something the server sent hasn't been given to the plugin. `bad_handle` for anything but a TCP connection the plugin opened. `bad_argument` for a host that can't be one, or certificates that can't be read. If the server says more before the handshake, the connection fails, as that came unencrypted. |
| `async_result(op)` | The result the input log recorded. `@io` reads it for you. A one-off's lasts until the next collection, a socket's until its next message. `kit.result` wraps it. | `pending` before it completes. `stale_handle` once it's gone. `not_found` for another plugin's operation. |
| `async_cancel(op)` | Cancels an operation or closes a socket. A result that arrives afterwards is dropped. `kit.cancel_io` wraps it. | `stale_handle` once it's gone. `not_found` for another plugin's operation. |
| `async_wait(timeout_ms)` | Holds the server up until one of the plugin's operations has a result or one of its sockets a message, or the time is over, and says which. `async_result` then reads it, until the plugin waits again or the next collection. `@io` isn't called for it. A result for another plugin stays for the collection. Only a WebAssembly plugin's global instance, whole-server calls and handlers of `"player_login"` can wait. Needs [`hold_tick`](capabilities-and-budgets.md#plugins-that-may-be-slow), which limits how long. | `unsupported` in a native plugin. Time that runs out isn't a failure: `end` says so. |
| `between_ask()` | Asks for an `@on_between` call as soon as there's time [between two ticks](#between-two-ticks). Asking again before it comes changes nothing. | `unsupported` without `between_ticks = true` in `plugin.toml`. |
| `between_left()` | How many microseconds the turn between two ticks may still take. In a tick, how long the plugin may go on with [work that can wait](#work-that-can-wait). | |

All plugins share the thread that runs statements, so each statement can use 500 ms of CPU time and take 5 seconds in all. One that goes over either limit fails with `interrupted`. In a transaction, send `ROLLBACK` next. If SQLite has rolled it back already, that fails and does no harm.

A plugin's database is confined to its file, so `ATTACH`, `VACUUM` and pragmas fail. Only `PRAGMA journal_mode = WAL`, sent alone and without parameters, is let through. It gives the database a write-ahead log, which makes small writes much quicker, and answers with one row, `wal`. The file keeps the log from then on, so asking once is enough. Asking again does no harm, and a plugin can't turn it off. A power cut can then lose the last writes, though it doesn't damage the database. The statement fails in a transaction and while another program uses the file, and the database then goes on as it was. An older server always refuses it.

With the log, the newest writes are in `plugin.sqlite-wal` until SQLite moves them into `plugin.sqlite`. After one large transaction the log stays that large until the plugin is unloaded or the server stops. Stop the server before you copy the database by hand or open it in another program. Copies of the two files from different moments don't fit together, and another program can take the log away while the server still writes to it. After a crash the log can hold the last writes, so copy both files.

`async_send`, `async_result` and `async_cancel` give these errors at once, in a region too, and all three give `bad_handle` for a handle that isn't an operation's. What a region asks for happens at the barrier, but the plugin's calls see it before that: the call itself does, and every later one once it succeeds. An operation started this tick is `pending`, a socket opened this tick takes sends, and a cancelled operation is `stale_handle`. If a socket has closed by the barrier, the sends waiting for it are dropped and the server logs a warning.

## Between two ticks

A result normally waits for the start of the next tick, so ten questions that each need the answer before them take ten ticks. With `between_ticks = true` in its `plugin.toml`, a plugin gets results between two ticks too, as soon as they come, and what it asks for then goes out at once.

After its `@io` handlers the server calls the plugin's `@on_between` function, `fn name(ctx: GlobalCtx)`, if it has one. The plugin can also ask for that call with `between_ask`.

- One turn, the `@io` handlers and `@on_between` together, may take 10 ms, and `between_left` says how much of that is left. All plugins together have 30 ms between two ticks. What a turn takes beyond its time comes off the next ones.
- The server handles players' packets between two turns, so the world can have changed since the last one. Tasks, datagrams to a UDP listener, and a connection to a TCP port that has no other open still come with the tick.
- A server whose ticks take all of their 50 ms has no time between them. Results then come at the start of the next tick, as they do without the key.

### Work that can wait

A plugin with a lot to work out can do it in steps, and look at `between_left` after each. Between two ticks that's what's left of the turn. In a tick it's what's left of the 5 ms that all plugins together have for such work, so it goes on a little even on a server that has no time between ticks. At 0, keep the rest for later and ask for a turn with `between_ask`. Before the first tick, and while the plugin is loaded, reloaded or put away, it's up to 10 seconds instead. In a tick that has gone on for a second it's 0.

## Recording and replay

At each collection (`ServiceHost.cut`) with operations in flight, a recording `Link` stores a `PLUGIN_IO` batch, even if empty. Entries contain the operation handle, encoded result and end flag, in handle order. Replay matches the same operations by handle and returns the batches at the same points without reading the file again.

Keep recordings private. They can contain the full file contents and error messages, even if the plugin logs only a byte count.

Reference: [async](api/async.md).
