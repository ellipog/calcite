---
title: 快速开始
description: 安装每夜构建或稳定版，或从源码构建，启动服务端并使用 Minecraft 加入。
---

# 快速开始

你可以安装[每夜构建或稳定版](#nightlies-and-stable-releases)，也可以从源码自行构建：安装好 Calx 后只需一条命令即可完成构建。

## 一条命令完成安装 {#install-it-with-one-command}

在 Windows 上，从“开始”菜单打开 PowerShell 并粘贴：

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

在 Linux 上，打开终端运行：

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

这会获取最新的每夜构建。要获取最新的稳定版，请在 Windows 上加上 `-Release`，在 Linux 上加上 `--release`：

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Release
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --release
```

如果比起最新功能，你更想要一个一段时间以来只做过修复的版本，请选择稳定版。之后如何更换见[每夜构建与稳定版](#nightlies-and-stable-releases)。

安装程序会下载适合你处理器的构建，校验 SHA-256，然后询问安装文件夹、使用每夜构建还是稳定版、服务器名称、你的 Minecraft 名称、允许谁加入，以及是否同意 Minecraft 的 EULA。按回车即采用建议的答案；如果选择更改更多设置，还可以设定游戏模式、难度、世界类型、种子、人数上限、视距和端口。如果 25565 端口已被其他服务器占用，它会建议下一个空闲端口。最后会显示用于加入的地址；如果服务器无法启动，则会说明原因。服务器窗口底部的状态栏由 [`console-dashboard`](console.md#the-dashboard) 控制。其他人如何连接见[开 Minecraft 服务器与好友联机](friends.md)。提问为英文。

- 在 Windows 上，服务端安装在用户文件夹下的 `calcite` 中，并在桌面和“开始”菜单创建快捷方式，不需要管理员权限。
- 在 Linux 上，服务端安装在 `~/calcite`，可以通过 systemd 在后台运行并随系统启动。`~/calcite/manage` 用于启动和停止、查看日志以及执行控制台命令。以 root 身份安装时，会创建专用用户 `calcite` 和系统服务，文件位于 `/opt/calcite`，命令为 `sudo /usr/local/bin/calcite`。

再次运行同一条命令即可更新程序。在 Windows 上，请先停止服务端。你的世界、设置、玩家名单和插件绝不会被替换。也可以在服务端控制台输入 `update`。如果选择自动更新，适用于同一 Minecraft 版本的新构建会在无人在线时安装。由于插件和数据包可能不兼容，绝不会自动切换到新的 Minecraft 版本：需要时请使用 `upgrade`（[更新与跨版本升级](configuration.md#updates-and-upgrades)）。

如需跳过提问，或指定 `server.properties` 中的任意设置，可以传入选项。`-AcceptEula` 和 `--accept-eula` 表示你同意 [Minecraft 的 EULA](https://aka.ms/MinecraftEULA)。在 Linux 上用 `--help` 查看，在 Windows 上见[脚本](https://calcitemc.com/install.ps1)开头：

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Yes -AcceptEula -Dir D:\server -Set max-players=8,gamemode=creative
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --yes --accept-eula --dir ~/server --set max-players=8 --set gamemode=creative
```

卸载时，在 Linux 上运行 `~/calcite/manage uninstall`；如果是以 root 身份安装的，则运行 `sudo /usr/local/bin/calcite uninstall`。在 Windows 上，先停止服务端，再打开其文件夹中的 `uninstall.cmd`，或运行以下命令；如果选择了其他文件夹，请用 `-Dir` 指定：

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Uninstall
```

之后两者都会询问是否同时删除世界、设置和插件；除非输入 `delete`，否则都会保留。

## 每夜构建与稳定版 {#nightlies-and-stable-releases}

- **每夜构建**每晚根据 `main` 分支上最新通过测试的提交生成，因此包含最新的功能和修复。它以日期命名，例如 `nightly-2026-12-24`，保留 30 天。
- **稳定版**有版本号，例如 Calcite 1.0.0。前两个数字相同的后续版本（例如 1.0.1）只在它的基础上增加修复。

新的稳定版在每周六发布。它提前一周从 `main` 分出，这一周里只加入修复。像 1.0.1 这样的版本只在出现崩溃、数据丢失或安全漏洞时才会在两次发布之间推出，而且只针对最新的稳定版。

Minecraft 出新版本时，会先有对应的每夜构建，通常在几小时之内。稳定版在几天后跟上，不一定是周六：要等到 Calcite 与新版本一致、旧世界能顺利升级，并且大家已经用每夜构建运行了两三天，没有崩溃，也没有丢失世界。旧 Minecraft 版本的最后一个稳定版仍可下载，但不再更新。

运行每夜构建的服务端，`update` 和自动更新会安装更新的每夜构建；运行稳定版的服务端则会安装更新的稳定版。要从每夜构建换到稳定版，请先备份世界，然后在控制台中输入以下命令，或以 4 级管理员身份在游戏中输入：

```text
update channel release
update
```

`update channel nightly` 可以换回每夜构建，`update channel` 会显示服务端当前跟随哪一种。切换本身不会安装任何内容，安装由 `update` 完成。对应的设置是 `calcite.properties` 中的 `update-channel`（[更新与跨版本升级](configuration.md#updates-and-upgrades)）。

- 1.0 之前的每夜构建还不认识稳定版。请先输入 `update`，换到较新的每夜构建。
- 每夜构建中常有稳定版尚未包含的改动。这时 `update` 会说明情况而不安装任何内容，等到第一个包含全部这些改动的稳定版发布后，服务端再更新到该版本。
- `update --force` 仍会安装最新的稳定版。该版本比每夜构建旧，可能无法读取每夜构建保存的全部内容。如果世界上次是用更新的构建打开的，服务端会发出警告。

要指定某个构建，请使用 `update 1.0.0` 或 `update nightly-2026-12-24`。安装程序的对应选项是 `--build 1.0.0` 和 `-Build 1.0.0`。Docker 和托管面板则通过[标签](docker.md#tags)和[变量](docker.md#pterodactyl-and-pelican)指定。

## 下载每夜构建 {#download-a-nightly}

每晚系统都会将 `main` 分支上最新通过测试的提交构建为 Windows、Linux 与 macOS（x86-64 与 ARM64）带日期预发布版本（`nightly-YYYY-MM-DD`，保留 30 天）并附带自动生成的变更日志。可在 [calcitemc.com/download](https://calcitemc.com/download) 查看近期的每夜构建与稳定版，或在 [GitHub Releases](https://github.com/ellipog/calcite/releases) 查看每个构建的提交记录、变更日志与校验和。最新每夜构建的固定下载地址保持不变：

- [Windows (x86-64)](https://calcitemc.com/download/archive/calcite-windows-x64.zip)
- [Windows (ARM64)](https://calcitemc.com/download/archive/calcite-windows-arm64.zip)
- [Linux (x86-64)](https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz)
- [Linux (ARM64)](https://calcitemc.com/download/archive/calcite-linux-arm64.tar.gz)
- [macOS (Apple Silicon)](https://calcitemc.com/download/archive/calcite-macos-arm64.tar.gz)

最新的稳定版位于 `release/` 下，例如 <https://calcitemc.com/download/archive/release/calcite-linux-x64.tar.gz>；某个特定构建位于其标签下，例如 <https://calcitemc.com/download/archive/v1.0.0/calcite-linux-x64.tar.gz>。文件名相同。

上面的 x86-64 构建需要支持 AVX2 的处理器（x86-64-v3：2013 年起的 Intel Haswell、2015 年起的 AMD Excavator 及更新的型号）。在更老的处理器上（例如 Ivy Bridge 笔记本），它们会因非法指令（illegal instruction）立即停止。这种情况下请使用 Legacy x86-64-v2 构建：

- [Windows (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-windows-x64-v2.zip)
- [Linux (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-linux-x64-v2.tar.gz)

在 Linux 上，处理器不支持 AVX2 时 `grep -c avx2 /proc/cpuinfo` 会输出 `0`。Legacy 服务端的 `update` 和 `upgrade` 只会安装 Legacy 构建。

用新的构建打开世界前，请先做好备份。每个压缩包解压后会得到一个 `calcite` 目录，内含服务端可执行文件、WASM 插件运行所需的 Wasmtime 库（`libwasmtime.so`、`wasmtime.dll` 或 `libwasmtime.dylib`）、`LICENSE`、`NOTICE`、`THIRD_PARTY.txt` 及简短说明，Windows 上还有 `start.cmd`。请将 Wasmtime 库与服务端放在同一目录。26.3 的构建不能运行 WASM 插件，也不附带该库。可直接在该目录中启动，或将其复制到你希望存放服务端文件的目录，然后继续阅读[启动服务端](#start-it)。

你也可以在下载页[预先配置服务端](/zh/download#setup)。选择预设（如好友生存服或超平坦创造世界），按需调整配置项并列出允许加入的玩家，生成的压缩包会自动包含 `server.properties`、`whitelist.json`、`ops.json`、`calcite.properties` 和 `server-icon.png`，解压后的目录名即为你设定的服务器名称。整个打包过程均在浏览器本地完成。

在 Linux 上运行该构建需要：

- 不低于发布说明中所列版本的 glibc；
- libcurl (`libcurl.so.4`) 及系统 CA 证书。Calcite 通过 libcurl 发起 HTTPS 请求，包括首次启动时下载原版数据以及正版验证模式下连接 Mojang 会话服务器。若缺少该库，首次启动会报错退出，提示 `"there's no HTTP client on this system for the request; on Linux, install libcurl"`。

| 系统 | 安装命令 |
| --- | --- |
| Ubuntu 24.04 及更高版本、Debian 13 | `apt install libcurl4t64 ca-certificates` |
| Ubuntu 22.04、Debian 12 | `apt install libcurl4 ca-certificates` |
| Fedora、RHEL、Rocky、Alma | `dnf install libcurl ca-certificates` |
| Arch | `pacman -S curl ca-certificates` |

桌面系统及大多数服务器镜像默认已预装这两项。`ubuntu`、`debian` 等精简容器镜像默认不含它们，请参阅 [Docker](#docker)。

在 macOS (Apple Silicon) 上，构建产物采用临时签名（ad hoc）。如果通过浏览器下载了压缩包，启动前需清除其隔离属性：

```sh
xattr -dr com.apple.quarantine calcite
```

## 构建所需环境 {#what-you-need-to-build-it}

- Windows 或 Linux（x86-64 或 ARM64），或搭载 Apple Silicon 的 macOS。
- [Calx](https://calxlang.com)，以及 LLVM 18 或更高版本的 clang 与 lld（Calx 安装程序会自带工具链；在 macOS 上还会使用 Apple Command Line Tools）。安装方法见[安装 Calx](https://calxlang.com/guide/install/)。
- Git。
- 用于加入游戏的 Minecraft: Java Edition 客户端。

## 安装 Calx {#install-calx}

在 Windows 的 PowerShell 中运行：

```powershell
irm https://calxlang.com/install.ps1 | iex
```

在 Linux 或 macOS 上运行：

```sh
curl -fsSL https://calxlang.com/install.sh | sh
```

## 构建 Calcite {#build-calcite}

```sh
git clone https://github.com/ellipog/calcite
cd calcite
calx build --release src/calcite.calx -o server/calcite
```

在 Windows 上请将输出文件命名为 `server/calcite.exe`。日常运行请务必使用 release 构建，debug 构建的运行速度会慢上数倍。

想了解构建过程，可以加上 `--verbose` 来输出 clang 和链接器命令，或加上 `--timings` 来输出每个步骤的耗时。

## 启动服务端 {#start-it}

与原版相同，Calcite 会在启动时的当前工作目录中读写所有文件：

```sh
cd server
./calcite
```

在 Windows 上，请运行压缩包中的 `.\start.cmd`，不要直接运行 `calcite.exe`。将两个文件放在同一目录，以便脚本在更新中断后恢复可执行文件。如果服务或面板要求指定可执行程序，请通过 `cmd.exe /c` 运行脚本。已有安装需从较新的 Windows 压缩包复制该脚本，服务端内置更新程序不会安装它。

对于新服务端，`start.cmd` 会先提出与安装程序相同的问题（包括 EULA），然后启动。带参数运行时，或像服务和面板那样没有键盘输入时，不会提问。双击打开时，窗口会在服务端停止后保留一分钟，方便查看原因。

以其他方式首次启动时，服务端会生成 `server.properties` 和 `eula.txt`，随后退出（与原版行为一致）。`server.properties` 包含全部原版配置项，除 `white-list` 为关闭外均为原版默认值。同意 [Minecraft EULA](https://aka.ms/MinecraftEULA) 后，在 `eula.txt` 中设置 `eula=true` 并再次启动。此时服务端会：

- 生成包含 Calcite 专用配置项的 `calcite.properties`（见[配置](configuration.md)）；
- 从 Minecraft 客户端 jar 读取原版数据：若本机已通过 Mojang 官方启动器、Prism Launcher 或 Modrinth App 安装了对应版本，则直接读取；否则仅从 Mojang 服务器下载 jar 中存放数据的 5.6 MB 部分，按固定哈希校验后缓存在 `cache/` 目录中；
- 生成空的 `banned-players.json`、`banned-ips.json`、`ops.json` 和 `whitelist.json`；
- 根据 `level-seed` 与 `level-type` 在 `world/`（或 `level-name` 指定的目录）中创建世界。

就绪后，终端会显示如下状态卡片（此处为非首次启动的示例）：

```text
   calcite   Minecraft 26.4.1 · 就绪耗时 4.8 ms

  ›  监听地址   localhost:25565
  ›  账号验证   通过 Mojang 正版验证
  ›  世界       Default，视距 10 区块，模拟距离 10 区块
  ›  玩家       最多 20 人
```

若输出重定向至文件或管道（常见于面板托管环境），服务端会改为输出与原版完全一致的日志行（见[控制台](console.md)）。首次启动需要生成启动缓存 `cache/boot.bin`，耗时多出约 0.1 秒（如需下载数据则约为半秒）。此后的启动会直接读取该缓存，0.1 秒内即可开始监听端口。

## 允许玩家加入 {#let-players-in}

白名单默认关闭（`white-list=false`），玩家可以直接加入。如需仅允许指定玩家进入，可通过以下任一方式设置：

- 在服务端控制台执行 `whitelist on` 和 `whitelist add <玩家名>`（使用 `op <玩家名>` 可设为管理员）；
- 在下载页[预先配置服务端](/zh/download#setup)时填写玩家名，页面会自动向 Mojang 查询并生成 `whitelist.json`，以及将设为管理员的玩家写入 `ops.json`；或
- 在 `server.properties` 中设置 `white-list=true`，并按原版格式手动将玩家添加到 `whitelist.json`：

  ```json
  [{ "uuid": "069a79f4-44e9-4726-a5be-fca90e38aaf5", "name": "Notch" }]
  ```

控制台命令会立即保存列表；如果手动编辑了 `whitelist.json`，可执行 `whitelist reload` 或重启服务端生效。管理员名单以同样方式写入 `ops.json` 并附带 `level` 权限等级；使用 `pregen` 命令需要 4 级权限或在控制台中执行。

家中其他电脑以及互联网上的好友如何加入，见[开 Minecraft 服务器与好友联机](friends.md)。

## 加入服务器 {#join}

在 Minecraft 中打开“多人游戏”→“添加服务器”，输入 `localhost`（或另一台设备的服务器地址）。除非修改了 `server-port`，否则 Calcite 默认监听 25565 端口。

如需关闭服务端，可在控制台输入 `stop` 或按下 Ctrl+C。`docker stop`、`systemctl stop` 与 `kill` 发送的 SIGTERM 信号，以及 SIGINT 和 SIGHUP 都会触发相同的优雅停机流程：保存世界与玩家数据后以退出码 0 退出。停机过程中再次收到信号不会打断保存，确保存盘完整完成。

## Docker {#docker}

Calcite 有官方镜像 `ghcr.io/ellipog/calcite`，以及 Pterodactyl 和 Pelican 的 egg：见 [用 Docker 运行 Minecraft 服务器](docker.md)和[Pterodactyl 与 Pelican 的 egg](pterodactyl.md)。如果要基于其他基础镜像自行构建：

精简镜像需要额外安装 libcurl 与 CA 证书。以下 `Dockerfile` 会在 `/data` 目录运行最新的每夜构建（在文件名前加上 `release/` 则为最新的稳定版），并根据 Docker 的 `TARGETARCH` 自动选择 `calcite-linux-x64.tar.gz` 或 `calcite-linux-arm64.tar.gz`，同一份文件可同时在 x86-64 与 ARM64 架构下构建：

```dockerfile
FROM ubuntu:26.04
ARG TARGETARCH
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl libcurl4t64 \
 && rm -rf /var/lib/apt/lists/* \
 && arch=$([ "$TARGETARCH" = "arm64" ] && echo arm64 || echo x64) \
 && curl -fsSL "https://calcitemc.com/download/archive/calcite-linux-$arch.tar.gz" \
    | tar -xz -C /opt
WORKDIR /data
EXPOSE 25565
CMD ["/opt/calcite/calcite"]
```

```sh
docker build -t calcite .
docker run -d --name calcite -p 25565:25565 -v "$PWD/data:/data" --stop-timeout 60 calcite
```

与其他平台一样，首次启动会因未同意 EULA 而退出：在 `data/eula.txt` 中设置 `eula=true` 后重新启动容器即可。`docker stop` 发送 SIGTERM 后默认仅等待 10 秒就会强制杀死进程。大型世界的存盘时间可能超过 10 秒，因此建议通过 `--stop-timeout` 给予 1 分钟的宽限时间。

## 接下来 {#next}

- [配置](configuration.md)：可调整的配置项及说明。
- [如何预生成区块](../pregen.md)：在玩家探索前提前生成世界区块。
- [在代理后运行](proxies.md)：在 Velocity 代理后运行 Calcite。
- [从原版或 Paper 迁移](vanilla.md)：带上你已有的世界。
- [用 Docker 运行 Minecraft 服务器](docker.md)：镜像、Docker Compose 与设置。
- [Pterodactyl 与 Pelican 的 egg](pterodactyl.md)：在托管面板上运行。
