---
title: 安装插件
description: 用 /plugin 查找、安装、更新、删除和回滚插件。
---

# 安装插件

`/plugin` 从[插件商店](https://calcitemc.com/plugins)安装插件并保持更新。只有服务器所有者（权限等级 4）和控制台可以使用。如果你的服务器提示 `/plugin list` 是未知命令，请先运行 `/update`。

## 命令 {#commands}

| 命令 | 作用 |
| --- | --- |
| `/plugin list` 或 `/plugin` | 列出已安装的插件：版本、哪些有更新、哪些已不在商店中，以及哪些在等待重启 |
| `/plugin browse [<page>]` | 列出商店中的插件 |
| `/plugin search <words>` | 搜索商店。在末尾加上 `--page 2` 查看下一页 |
| `/plugin info <id>` | 显示插件的创作者、版本、适用环境、依赖和所需权限 |
| `/plugin install <id>[@<version>]` | 安装插件。不指定版本时，安装适合你服务器的最新版本 |
| `/plugin update check` | 列出可用的更新 |
| `/plugin update <id>`、`/plugin update all` | 更新一个或全部插件 |
| `/plugin remove <id> [--data]` | 删除插件。不加 `--data` 时保留它的数据 |
| `/plugin rollback` | 说明撤销上一次变更会发生什么。`/plugin rollback confirm` 执行撤销 |
| `/plugin reload <id>`、`/plugin reload all` | 在服务器运行时重新加载插件文件（见[重载](../plugins/reloading.md)） |

在聊天栏中，点击插件名称可查看它的详情，点击该回复的标题会打开它在商店中的页面。右侧的按钮用于下一步操作。会改动服务器的按钮只会把命令填入聊天框，在你发送之前什么都不会发生。

通过 RCON 运行时，结果会写入服务器日志。只有设置了 `restart-into-from-rcon=true`，才能通过 RCON 安装、更新、删除或回滚插件。

## 哪些操作需要重启 {#what-needs-a-restart}

| 变更 | 何时生效 |
| --- | --- |
| 安装 | 下次重启时 |
| 更新 | 插件可以热重载时立即生效。否则旧版本会运行到下次重启，服务器会说明原因 |
| 删除 | 下次重启时。在此之前插件继续运行 |
| 回滚 | 立即生效。服务器会重启并断开所有人的连接 |

只有回滚会自动重启服务器。其他变更请在合适的时候使用 `/restart`。在 Linux 和 macOS 上，玩家会保持连接。

## 安装之前 {#before-you-install}

- **它依赖的其他插件**会一起安装，使用能相互配合的版本，并会先列出名称。如果没有既适合你的服务器又能相互配合的版本，则什么都不会安装。
- **它所需的权限**会在放入文件之前列出。更新时只列出当前版本没有要求过的权限。
- **需要更高版本 Calcite 的插件版本**不会被安装。服务器会告诉你，如果有当前 Calcite 能用的版本，就使用其中最新的一个。使用 `/update` 可以升级 Calcite。
- **设置了 `require-trusted-plugins=true` 时**，如果插件要等你把它加入 `trusted-plugins` 才会加载，或需要你授予某些权限，服务器会告诉你。见[插件](configuration.md#plugins)。

所有内容都来自官方商店。服务器在放入插件之前会校验商店的签名和文件的 SHA-256，这一步无法跳过。如果你设置了自己的[插件目录](configuration.md#the-plugin-directory)，`/plugin` 不会从中安装，请改用 `/update --plugins`。

下载时间较长时，控制台每 10 秒显示一次进度，执行命令的玩家会在快捷栏上方看到进度。如果你在此期间使用 `/restart`，服务器会说明它正在等待插件，并在变更完成后重启。

## 删除插件 {#removing-a-plugin}

如果有其他插件依赖某个插件，必须先删除那个依赖它的插件。

`/plugin remove <id>` 会保留 `plugins/<id>/` 中的设置和 `plugins-data/<id>/` 中的数据，重新安装后仍可使用。加上 `--data` 会一并删除它们。正在运行的插件会重新写入数据，因此请在重启后再运行一次带 `--data` 的命令。有些插件（例如由 Java 插件转换而来的插件）在 `plugins/` 中还有另一个文件夹，插件得到它时控制台会显示名称。`--data` 也会删除该文件夹，除非有其他插件在使用。如果文件夹名称不是插件的 ID（不区分大小写），且其中原本就有文件，它也会保留。

`/plugin` 只删除 `.calcite` 文件。如果插件是文件夹、链接或独立的库文件，请自行删除。

## 备份与回滚 {#backups-and-rollback}

每次安装、更新和删除之前，服务器会把 `plugins/` 和 `plugins-data/` 复制到 `backups/` 中的新文件夹，并告诉你位置。如果复制失败，则不做任何改动。

`/plugin rollback confirm` 会把两个文件夹恢复到上一次变更之前的状态，因此插件在那之后保存的数据也会一起回退。原有内容保留在 `backups/plugins-replaced-<time>/` 中。这种方式只能撤销最近一次变更。如果你最后做的是插件变更，`/update rollback` 的效果相同，并且不改动 Calcite 的版本。如果之后只更新了 Calcite，它会恢复 Calcite，而不改动插件。

如果重启后某个插件没有加载，服务器会在没有它的情况下启动，并在日志中说明原因。使用 `/plugin rollback` 可以恢复旧版本。

如果某个插件生成了你的世界的一部分，那么没有该插件，或其版本不能继续旧版本时，服务端不会启动。日志会说明如何继续。参见[世界生成](../plugins/worldgen.md)。

服务器不会删除旧备份。

## 同时更新 Calcite 和插件 {#updating-calcite-and-plugins-together}

`/update --plugins` 会更新 Calcite 和所有插件。如果有新的 Calcite 构建，服务器会用它重启。如果只有插件有更新，效果与 `/plugin update all` 相同，不会重启。自动更新不会改动插件。
