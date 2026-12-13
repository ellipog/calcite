---
title: Async file reads
description: Submitting a read and replaying its result in the plugin host.
---

# Async file reads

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

## Recording and replay

At each collection (`ServiceHost.cut`) with operations in flight, a recording `Link` stores a `PLUGIN_IO` batch, even if empty. Entries contain the operation handle, encoded result and end flag, in handle order. Replay matches the same operations by handle and returns the batches at the same points without reading the file again.

Keep recordings private. They can contain the full file contents and error messages, even if the plugin logs only a byte count.
