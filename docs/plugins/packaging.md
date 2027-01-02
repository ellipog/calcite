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

## Directory listing

A directory release also needs a `[directory]` table in `plugin.toml`. The loader doesn't read it. The directory builds the release's public entry from this table and the rest of the archive, never from anything sent beside the upload. It adds you as the creator, by your GitHub account ID, your login and the name on your store profile. An entry keeps the names it was published with. If you change yours, only later releases have the new one, and a new login only once you sign in to the store again.

```toml
[directory]
summary = "Set homes and go back to them"
category = "utility"
tags = ["homes", "teleport"]
homepage = "https://example.org/homes"
source = "https://example.org/homes/src"
issues = "https://example.org/homes/issues"
license = "MIT"
notes = "Homes can have names."
description_file = "assets/description.md"
commands = ["/home set <name>", "/home <name>"]
trailer = "https://example.org/homes/trailer"

[[directory.compatibility]]
mc_version = "26.4.1"
protocol = 779
calcite_version = "0.1.0"
players = "no_client_install"
```

- `summary` (required): text of at most 256 characters.
- `category` (required): one of `admin`, `chat`, `economy`, `gameplay`, `library`, `minigames`, `protection`, `utility`, `world` and `other`.
- `tags`: at most 5, each 1 to 24 of `a` to `z`, `0` to `9` and `-`, none twice.
- `homepage`, `source`, `issues`: `https://` links of at most 256 bytes, to a domain name such as `example.org` with an optional path, and no port, user, query or fragment.
- `license`: the release's license, as an SPDX license expression of at most 256 bytes, such as `MIT` or `Apache-2.0 OR MIT`. A port's upstream license stays in `license_or_permission`.
- `notes`: what changed in this release, at most 2000 characters. It can run over several lines.
- `description_file`: a Markdown file in the archive's `assets/` directory, such as `assets/description.md`, that describes the plugin on its directory page. It's UTF-8, at most 20000 characters, and follows the same character rules as the other text, apart from tabs and line breaks. The directory checks it at upload and shows it beside the entry, but it isn't part of the signed entry.
- `translations_file`: an optional UTF-8 JSON file in `assets/`, such as `assets/translations.json`. Studio can export it with the listing table. Use locale keys `en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de` or `pl`, for example `{"es":{"summary":"Guarda tus hogares"}}`. Each locale may override `name`, `summary` and Markdown `description` independently. A field left out for a language shows the default listing text when that's in the reader's language, and otherwise the English text from `en`, or the default when there's no `en`. A reader whose browser has a translator, such as Chrome or Edge on a computer, can have it translate a summary, description or release notes that aren't in their language. Your own translation always comes first. The directory checks and reviews these overrides with the bundle and serves them separately from the signed entry.
- `commands`: how the plugin's commands are used, for its directory page: at most 16, none twice, each at most 128 characters and starting with `/` and the command's name, such as `/home set <name>`.
- `trailer`: an `https://` link to a page with a video of the plugin, with a path, under the same rules as `homepage`. The directory page links to it and doesn't play it. Like the description, `commands` and `trailer` aren't part of the signed entry.
- `[[directory.compatibility]]` (at least one): a Minecraft version and protocol the release supports, and the Calcite version it runs on. If `plugin.toml` sets `mc_version` or `protocol`, every row must match it. `players` is `no_client_install`, or a `[directory.compatibility.players]` table naming the mod players install: `mod`, `mod_version`, `loader`, `loader_version` and an optional `dependencies` table of mod names and versions. The entry gives each row the hard dependencies from `[dependencies]`.

A mod port adds a `[directory.port]` table with `upstream`, `project_page` (an `https://` page with a path, not a `.jar` or `.zip` download), `authors`, `maintainers` and `license_or_permission`, and every row of a port gives `players`.

Text in the table and the manifest's `name` can't contain a control, invisible or direction-changing character. The table has no publisher, port status, submission route, badge or media: the directory takes the publisher from the account that uploads the release, and sets the rest itself.

## Create and inspect the archive

Lay the files out in a new `package/` directory as the archive holds them, then pack it with the Calcite binary's `--pack-plugin` option, which writes `package.calcite` beside the directory and exits. If `mkdir` fails, stop and choose a fresh directory.

```sh
mkdir package && mkdir package/native &&
cp plugin.toml package/ &&
cp libhello.so package/native/linux-x64.so &&
path/to/calcite --pack-plugin package &&
unzip -Z1 package.calcite
```

The listing should contain exactly these two paths, with no `package/` prefix:

```text
plugin.toml
native/linux-x64.so
```

## Choose the target

Calcite looks for the exact path for the server's OS and CPU. For a multi-platform bundle, copy a separate build to each applicable path under `package/native/` before packing. Renaming a library does not change its target.

| OS | x86-64 | ARM64 |
| --- | --- | --- |
| Linux | `native/linux-x64.so` | `native/linux-arm64.so` |
| Windows | `native/windows-x64.dll` | `native/windows-arm64.dll` |
| macOS | `native/macos-x64.dylib` | `native/macos-arm64.dylib` |

## Accepted form and names

`--pack-plugin` packs `plugin.toml`, `plugin.wasm`, `pack.mcmeta` and the `native/`, `src/`, `data/` and `assets/` directories, skipping names that start with `.`, such as `.gitkeep`, `.DS_Store` or `.git/`. It stops at a link or other special file that isn't skipped, at a file in `native/` other than a `.so`, `.dll` or `.dylib` directly in it, and at a `plugin.toml` that isn't UTF-8. Leave the directory unchanged until packing ends: a file swapped for a link meanwhile can be packed as the file the link leads to.

Calcite loads a bundle only if every path in it follows these rules:

- Each part between `/` has only ASCII letters, digits, `.`, `_` and `-`, and doesn't start or end with `.`.
- No part is a Windows device name (`CON`, `PRN`, `AUX`, `NUL`, `COM0` to `COM9`, `LPT0` to `LPT9`), with or without an extension.
- A part is at most 100 bytes and a path at most 200.
- No two paths or directories differ only in case, and no file has the name of a directory in any case.

The plugin directory accepts only archives in the form `--pack-plugin` writes. It refuses an archive made with another zip tool, even one holding the same files. The `version` in `plugin.toml` can be at most 128 bytes there. It takes at most 8,192 files, 128 MiB (134,217,728 bytes) both packed and unpacked, and a `plugin.toml` and a `pack.mcmeta` of at most 16 KiB (16,384 bytes) each. `--pack-plugin` packs up to 65,534 files, 128 MiB (134,217,728 bytes) a file, a `plugin.toml` and a `pack.mcmeta` of at most 1 MiB (1,048,576 bytes) each and 512 MiB both packed and unpacked, and prints a warning for each of these directory limits a bundle is over.

## Install and check trust

A plugin in the store installs with `/plugin install` ([Installing plugins](../guide/installing-plugins.md)). To test a package of your own, with the server stopped, copy only `package.calcite` to `plugins/hello.calcite` in the server directory. Do not unpack it. Keep loose libraries, source directories and older bundles with the same ID outside `plugins/` to avoid duplicate discovery.

Start the server. By default, an unlisted bundle runs `plugin.wasm` if present, or its native library otherwise. With `require-trusted-plugins=true`, add its manifest ID to `trusted-plugins` to allow the native library, or select its WASM build with `wasm-plugins`. `trusted-source-plugins` only authorizes local `--safe-only` source builds. See [calcite.properties](../guide/configuration.md#plugins).

Native code runs without a sandbox and can run as soon as the library opens. By default a plugin gets the capabilities it requests except `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` and those listed under `deny` in `plugins/capabilities.toml`. With `require-trusted-plugins=true`, `trusted-plugins` grants every requested capability except `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate`, `mine_as_player`, and `protect_mining`. It trusts the ID, not a specific file. Verify any native binary before installing it, including replacements.

## Player ranks

Native and WASM plugins can use `player_join` or global `tick_start`. Changes from successful callbacks apply in order before the tick runs. Use the player handle from the event or `server_players`. The last writer owns each override and only that plugin can clear it.

- Request `virtual` for `player_set_prefix(player, "[Mod] ")`. It decorates the signed chat sender and tab name and shows a separate label above the name. It changes neither the signed body nor team rules. Pass `""` to clear. `player_set_suffix(player, " *")` does the same after the name, and follows the prefix in the label.
- Request `world_write` for persistent teams: `team_create("blue")`, `team_format("blue", 9, "[B] ", "!")`, `player_set_team(player, "blue")`. This replaces membership. Pass `""` to leave. `team_remove("blue")` deletes the team. Colors are 0 to 15 or -1 to reset.
- Request `session_op` for `player_set_op_level`. `player_admin` is not enough. With `require-trusted-plugins=true`, a plugin named `ranks` also needs `grant = ["session_op"]` under `[plugins.ranks]` in `plugins/capabilities.toml`. `player_set_op_level(player, 0)` suppresses operator access. Levels 1 to 4 grant real command authority, including commands that can make persistent changes. `player_clear_op_level(player)`, disconnect or unload restores the current level from `ops.json`. The override itself is never saved.

## Publish through MCP

[Plugin store API](store-api.md) shows how to connect an agent, publish from GitHub Actions and read the store.

Issue a creator key from a signed-in directory account. HTTP clients send it as a bearer token to `POST /mcp`. For stdio, build the agent with `calx build src/directory/agent.calx -o build/directory-agent`. Give it the full MCP URL, an absolute key-file path and an absolute path to a dedicated, trusted bundle directory. Use HTTPS except on local loopback.

Create a private draft with `create_project`. Read the current revision with `get_project` before editing or uploading. Use `upload_release` with a base64 archive, or `upload_file` in stdio with a `.calcite` basename. An archive sent over MCP can be at most 50 MiB (52,428,800 bytes). Upload a larger one in Creator Studio. The draft does not reserve the plugin ID or change its signed listing.

Use `update_project` for the listing name, summary, Markdown description, category, tags, links, and translations (`en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de`, `pl`). Until a release is approved, it can also change `kind`, from `plugin` to `port` or back. `delete_project` removes your draft and withdraws the project's submissions in review. Once a release is approved, it removes only the draft. `withdraw_release` withdraws one submission in review by its `sha256`, and you can submit the same archive again. Its listing stays as a draft if you have none and no release is approved. In Creator Studio, do the same with **Withdraw** beside the release and, until a release is approved, **Remove project**. `take_out_of_store` takes a published release out of the store by its `sha256`, or the whole plugin without one, with your submissions of it in review. Without `confirm` set to `true`, it changes nothing and says which versions it would take out, which plugins need them and which version the store offers then. In Creator Studio, use **Take out of the store** beside the release or at the top of the project. Servers that have it can keep using it. You can't undo it or use the version number again for another archive, but you can publish a higher version later. The type and category of a release come from its archive, so after changing them, submit an archive with the new `plugin.toml`. `list_releases`, `get_release`, and `list_events` show review status and feedback. Only a Store admin can approve or publish a release.

After the first release is approved, use `list_media` to see media digests and review states. Submit an `icon`, `gallery` image, or `trailer` with `upload_media`: give one direct public HTTPS `url` (no redirects) or a `base64` string. Gallery images need `alt` text. Media still goes through review, and releases and media from an account a Store admin has verified are approved and published as they upload. Pixel art sent as a PNG is scaled up by whole numbers, so it stays sharp. A new icon or trailer replaces the old one after approval. For a gallery replacement, upload the new image, then use `delete_media` on the old one. If the gallery is full, remove an image first. Set the gallery order with `order_media` using its digests, and set the banner crop with `focus_media`.
