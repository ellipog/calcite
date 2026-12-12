---
title: Packaging a native plugin
description: Create, inspect and install a .calcite archive from a native Calx library and its manifest.
---

# Packaging a native plugin

Start outside `plugins/` with a built Linux x86-64 Calx plugin (`libhello.so`) and its UTF-8 `plugin.toml` in the same directory. This example uses the following manifest. Keep your own plugin's ID, version, API version, dependencies and capabilities.

```toml
id = "hello"
version = "1.0.0"
api_version = "1.0"
```

## Plugin directory versions

For a directory release, use `version = "1.2.3"` in `plugin.toml`, not `version = "v1.2.3"`. The manifest parser ignores a leading `v` when comparing versions, but the directory schema requires `approval.version` to start with a digit.

Approval covers the exact plugin ID, manifest version string (including any `+build` suffix) and SHA-256 of the `.calcite` archive. If the manifest says `v1.2.3`, change it before packaging. If the archive was already approved, repackage it and get fresh approval. Do not strip `v` only from the directory entry.

## Create and inspect the archive

Run these commands with Info-ZIP `zip` and `unzip`. Use a new `package/` directory each time: updating an existing ZIP can leave old binaries in it. If `mkdir` fails, stop and choose a fresh directory.

```sh
mkdir package && mkdir package/native &&
cp plugin.toml package/ &&
cp libhello.so package/native/linux-x64.so &&
(cd package && zip hello.calcite plugin.toml native/linux-x64.so) &&
unzip -t package/hello.calcite &&
unzip -Z1 package/hello.calcite &&
unzip -p package/hello.calcite plugin.toml
```

Check that the integrity test passes and the printed manifest matches the original. The listing should contain exactly these two paths, with no `package/` prefix:

```text
plugin.toml
native/linux-x64.so
```

## Choose the target

Calcite looks for the exact path for the server's OS and CPU. For a multi-platform bundle, copy a separate build to each applicable path and list each file in the `zip` command. Renaming a library does not change its target.

| OS | x86-64 | ARM64 |
| --- | --- | --- |
| Linux | `native/linux-x64.so` | `native/linux-arm64.so` |
| Windows | `native/windows-x64.dll` | `native/windows-arm64.dll` |
| macOS | `native/macos-x64.dylib` | `native/macos-arm64.dylib` |

## Install and check trust

With the server stopped, copy only `package/hello.calcite` to `plugins/hello.calcite` in the server directory. Do not unpack it. Keep loose libraries, source directories and older bundles with the same ID outside `plugins/` to avoid duplicate discovery.

If Calcite refuses the prebuilt library, check the manifest ID in [calcite.properties](../guide/configuration.md). `trusted-source-plugins` permits local `--safe-only` builds when source compilation is enabled. It does not authorize prebuilt libraries, even with `--dev`.

Native code can run as soon as the library opens. `trusted-plugins` grants every requested capability except `session_op` and trusts the ID, not a specific file. Only if you trust this binary, add its ID to the comma-separated list (`trusted-plugins=hello` for an otherwise empty list). Verify each replacement before restarting. Check the startup log for `hello` and the native runtime.

## Player ranks

Native and WASM plugins can use `player_join` or global `tick_start`. Changes from successful callbacks apply in order before the tick runs. Use the player handle from the event or `server_players`. The last writer owns each override and only that plugin can clear it.

- Request `virtual` for `player_set_prefix(player, "[Mod] ")`. It decorates the signed chat sender and tab name and shows a separate label above the name. It changes neither the signed body nor team rules. Pass `""` to clear.
- Request `world_write` for persistent teams: `team_create("blue")`, `team_format("blue", 9, "[B] ", "!")`, `player_set_team(player, "blue")`. This replaces membership. Pass `""` to leave. `team_remove("blue")` deletes the team. Colors are 0 to 15 or -1 to reset.
- Request `session_op` and set `grant = ["session_op"]` under `[plugins.ranks]` in `plugins/capabilities.toml` for a plugin named `ranks`. `player_admin` is not enough. `player_set_op_level(player, 0)` suppresses operator access. Levels 1 to 4 grant real command authority, including commands that can make persistent changes. `player_clear_op_level(player)`, disconnect or unload restores the current level from `ops.json`. The override itself is never saved.
