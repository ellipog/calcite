---
title: 异步读取文件
description: 在插件宿主中提交读取请求并回放结果。
---

# 异步读取文件

每个游戏刻开始时，服务器会收集已完成的操作，并在 `tick_start` 之前按句柄顺序调用 `@io`。开启 `record-inputs` 即可在回放时重现这些结果。

区域回调跟随发起请求的玩家会话。玩家离线后，回调仍会收到结果，但不能再访问该区域内的玩家。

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

如需取消，请保留句柄，在同一插件中调用 `try kit.cancel_io(ctx, op)`。取消生效后，宿主会丢弃迟到的结果，但无法撤销已完成的工作。读取完成后，句柄在下次收集结果时失效。

## 录制与回放 {#recording-and-replay}

只要还有进行中的操作，每次收集结果（`ServiceHost.cut`）时，处于录制模式的 `Link` 都会保存一批 `PLUGIN_IO` 数据，即使该批为空。每条记录包含操作句柄、编码后的结果和结束标志，按句柄排序。回放时按句柄匹配相同的操作，在相同的收集时点返回对应批次，无需重新读取文件。

请勿公开录制文件。即使插件只输出字节数，录制文件也可能包含完整的文件内容和错误信息。
