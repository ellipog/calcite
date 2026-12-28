---
title: 用 Docker 运行 Minecraft 服务器
description: 用 Calcite 的镜像在 Docker 或 Docker Compose 中运行 Minecraft 服务器。包括设置、数据、更新、控制台、CPU 限制，以及面板 egg 的变量。
---

# 用 Docker 运行 Minecraft 服务器

Calcite 的 Docker 镜像在一个容器中运行 Minecraft: Java Edition 服务器。使用 Pterodactyl 或 Pelican 时，请先看 [egg 的指南](pterodactyl.md)。

## Docker {#docker}

镜像为 `ghcr.io/ellipog/calcite`，支持 x86-64 与 ARM64：

```sh
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

这是最新的每夜构建。要使用最新的稳定版，请改用 `ghcr.io/ellipog/calcite:latest`。如果比起最新功能，你更想要一个一段时间以来只做过修复的版本，稳定版更适合你（[每夜构建与稳定版](start.md#nightlies-and-stable-releases)）。

`EULA=true` 表示接受 [Minecraft EULA](https://aka.ms/MinecraftEULA)。不设置 `EULA=true` 时，服务端会读取 `eula.txt`。如果你还没有在其中接受 EULA，服务端会提示你接受并停止。首次启动会从 Mojang 下载原版数据，因此比之后的启动更慢。

停止服务端：

```sh
docker stop -t 60 calcite
```

`docker stop` 发送 SIGTERM，效果与 `stop` 相同：保存世界和玩家后退出。Docker 默认 10 秒后强制结束进程，而大型世界的保存可能需要更久，所以给它 60 秒（`-t 60`，或像上面那样在 `docker run` 中加 `--stop-timeout 60`）。

### 标签 {#tags}

| 标签 | 含义 |
| --- | --- |
| `nightly` | 跟随 `main` 上最新发布的每夜构建 |
| `nightly-2026-12-13`、`nightly-2026-12-17` | 某一个每夜构建 |
| `latest` | 跟随最新的稳定版 |
| `1.0` | 跟随版本号以 1.0 开头的最新稳定版 |
| `1.0.0` | 某一个稳定版 |
| `sha-<commit>` | 某个 Calcite 提交的构建，取提交的前 7 位十六进制，如 `sha-fb7e603` |

在不支持 x86-64-v3（包括 AVX2）的 x86-64 主机上，请在标签后加上 `-legacy`，例如 `ghcr.io/ellipog/calcite:nightly-legacy`、`latest-legacy` 或 `nightly-2026-12-16-legacy`。`-legacy` 变体仅支持 AMD64，并且只为提供 Legacy（`x86-64-v2`）归档的版本发布。

在有玩家的服务器上，请使用固定指向某个构建的标签，例如带日期的标签或 `1.0.0`，这样由你决定何时更换。如果需要完全相同的镜像，请固定镜像摘要，例如 `ghcr.io/ellipog/calcite@sha256:<digest>`。换用新构建前请先备份世界。稳定版可能比你之前运行的每夜构建更旧，因而可能无法读取该每夜构建保存的全部内容。如果世界上次是用更新的构建打开的，服务端会发出警告。

更新时，停止并删除容器，再用新标签和同一个卷重新创建：

```sh
docker pull ghcr.io/ellipog/calcite:nightly-2026-12-13
docker stop -t 60 calcite
docker rm calcite
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly-2026-12-13
```

### 设置 {#settings}

以下环境变量在每次启动时写入 `server.properties`，并覆盖文件中的值：

| 变量 | `server.properties` 键 |
| --- | --- |
| `MOTD` | `motd` |
| `MAX_PLAYERS` | `max-players` |
| `DIFFICULTY` | `difficulty` |
| `GAMEMODE` | `gamemode` |
| `ONLINE_MODE` | `online-mode` |
| `LEVEL_NAME` | `level-name` |
| `LEVEL_SEED` | `level-seed` |
| `VIEW_DISTANCE` | `view-distance` |
| `SIMULATION_DISTANCE` | `simulation-distance` |
| `SERVER_PORT` | `server-port` |

`EULA=true` 会把 `eula=true` 写入 `eula.txt`。不设置时，`eula.txt` 保持不变。

其他键通过 `SERVER_PROPERTY_<KEY>` 写入 `server.properties`，通过 `CALCITE_PROPERTY_<KEY>` 写入 `calcite.properties`。键名转为小写，`__` 变为 `.`，`_` 变为 `-`：

| 变量 | 效果 |
| --- | --- |
| `SERVER_PROPERTY_ENABLE_QUERY=true` | `server.properties` 中的 `enable-query=true` |
| `SERVER_PROPERTY_QUERY__PORT=25565` | `server.properties` 中的 `query.port=25565` |
| `CALCITE_PROPERTY_CHUNK_WORKERS=4` | `calcite.properties` 中的 `chunk-workers=4` |
| `CALCITE_PROPERTY_HOT_RESTART=false` | `calcite.properties` 中的 `hot-restart=false` |

没有被任何变量设置的键保留文件中的值，因此也可以直接在卷里编辑。[配置](configuration.md)列出了所有键。

修改 `SERVER_PORT` 时，请发布对应的端口：`-e SERVER_PORT=25570 -p 25570:25570`。

`SERVER_PROPERTY_*` 和 `CALCITE_PROPERTY_*` 在上面的变量之后应用，因此 `SERVER_PROPERTY_SERVER_PORT` 优先于 `SERVER_PORT`。

### 数据 {#data}

服务端的文件都在 `/data`：世界、`server.properties`、`calcite.properties`、`eula.txt`、玩家列表和 `logs/`。服务端以用户 `calcite`（uid 1000、gid 1000）运行。像上面那样使用命名卷无需额外操作。挂载自己的目录时，该目录必须对 uid 1000 可写：

```sh
mkdir data
sudo chown 1000:1000 data
docker run -d -it --name calcite -p 25565:25565 -v "$PWD/data:/data" -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

服务端只写入 `/data`，因此容器也可以使用 `--read-only` 运行。

### 健康检查 {#health}

镜像的健康检查会连接 `127.0.0.1` 上的服务端端口。服务端开始接受连接之前，`docker ps` 显示 `health: starting`，之后显示 `healthy`。如果启动五分钟后仍未接受连接，或之后不再接受连接，`docker ps` 会显示 `unhealthy`。

### 控制台 {#the-console}

容器以 `-it` 启动时（如上面的命令），`docker attach calcite` 会打开服务端控制台，可以在其中输入 `op <玩家>`、`stop` 等命令。先按 Ctrl+P 再按 Ctrl+Q 可以退出而不停止服务端，Ctrl+C 会停止服务端。没有 `-it` 时，`docker logs -f calcite` 只能查看输出，无法输入命令。`docker exec` 会在容器里启动一个新进程，不是服务端的控制台。

使用 `-it` 启动时，控制台和 `docker logs` 显示 Calcite 自己的样式。没有 TTY 时，Calcite 使用原版的日志行。设置 `CALCITE_PROPERTY_CONSOLE_STYLE=vanilla` 后，使用 `-it` 时也显示原版的输出行。

也可以使用 RCON。镜像中没有 RCON 客户端，请在宿主机上使用客户端，并且只在宿主机的回环地址上发布端口：

```sh
docker run -d -it --name calcite -p 25565:25565 -p 127.0.0.1:25575:25575 -v calcite-data:/data \
  -e EULA=true -e SERVER_PROPERTY_ENABLE_RCON=true -e SERVER_PROPERTY_RCON__PASSWORD=change-me \
  --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

## Docker Compose {#docker-compose}

将以下内容保存为 `compose.yaml`。它就是仓库中的 [`docker/compose.yaml`](https://github.com/ellipog/calcite/blob/main/docker/compose.yaml)。

```yaml
services:
  calcite:
    image: ghcr.io/ellipog/calcite:nightly
    container_name: calcite
    restart: unless-stopped
    ports:
      - "25565:25565"
    volumes:
      - calcite-data:/data
    environment:
      EULA: "true"
    stop_grace_period: 60s
    stdin_open: true
    tty: true

volumes:
  calcite-data:
```

在 `compose.yaml` 所在的文件夹中运行：

```sh
docker compose up -d
docker compose attach calcite
docker compose down
```

更新时，修改 `image:` 中的标签，然后运行 `docker compose pull` 和 `docker compose up -d`。设置写在 `environment:` 下，见[设置](#settings)。

## Pterodactyl 与 Pelican {#pterodactyl-and-pelican}

每个面板有各自的 egg：

- Pterodactyl：[`docker/eggs/pterodactyl/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json)
- Pelican：[`docker/eggs/pelican/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json)

[Pterodactyl 与 Pelican 的 egg](pterodactyl.md) 逐步说明如何导入并用它创建服务器。服务器运行在 `ghcr.io/ellipog/calcite-runtime:bookworm` 中，安装时从 GitHub Releases 下载 Calcite。

1.0 之前导入的 egg 不认识稳定版，用 `CALCITE_BUILD=release` 安装会失败。请先导入新的 egg 覆盖它。

| 变量 | 默认值 | 作用 |
| --- | --- | --- |
| `MINECRAFT_VERSION` | `latest` | `latest` 安装 `main` 上最新的每夜构建。填写 Calcite 有构建的 Minecraft 版本（如 `26.3`）则安装该版本最新的构建。填写没有构建的版本时，安装会失败并列出现有的版本 |
| `CALCITE_BUILD` | `latest` | 填写标签（如 `1.0.0`、`nightly-2026-12-13` 或 `nightly-26.3`）则安装该构建，不论 `MINECRAFT_VERSION` 是什么。`release` 安装最新的稳定版。`latest` 表示由 `MINECRAFT_VERSION` 决定 |
| `CALCITE_CPU` | `auto` | 在 x86-64 上，`auto` 检查是否支持 x86-64-v3，不支持时选择 Legacy。`standard` 强制使用 x86-64-v3，`legacy` 强制使用 x86-64-v2。此设置不影响 ARM64 |

修改 `CALCITE_CPU` 后请重新安装。如果所选版本没有 Legacy 归档（如较旧的 26.3 构建），请选择提供该归档的版本，或仅在支持 x86-64-v3 的主机上使用 `standard`。

每次启动时，egg 会把 `server.properties` 中的 `server-ip` 设为 `0.0.0.0`，并把 `server-port` 和 `query.port` 设为分配给服务器的端口。

更新时，在服务器设置中重新安装。重新安装会安装 `CALCITE_BUILD` 指定的版本，否则安装 `MINECRAFT_VERSION` 最新的构建。它会替换服务端程序，保留世界和配置文件。重新安装失败时，服务器会保留原来的 Calcite。修改 `MINECRAFT_VERSION` 前请先备份世界：Minecraft 不支持用比上次保存该世界时更旧的版本打开它。26.3 的构建没有 WASM 插件所需的 `libwasmtime.so`，因此重新安装为 26.3 时会把它移除。

首次启动时，面板会询问是否接受 EULA。首次安装时，如果没有 `calcite.properties`，会写入如下内容：

```properties
console-style=vanilla
auto-update=off
```

可在面板的文件管理器中修改。重新安装会保留这些值。[热重启](../hosting.md#hot-restarts)、心跳和性能分析上传保持 Calcite 的默认值（开启）。

用旧版 egg 安装的服务器，`calcite.properties` 中有 `heartbeat=false`、`profile-upload=false` 和 `hot-restart=false`，重新安装会保留它们。安装日志会列出存在的那几行。要开启这些功能，删除这几行并重启服务器。

### 面板上的热重启 {#hot-restarts-on-a-panel}

在控制台输入 `restart` 会热重启服务器：容器保持运行，玩家保持连接，控制台和面板的停止按钮会作用于新进程。要运行新构建，先用另一个文件名上传，再在文件管理器中重命名为 `calcite`，然后执行 `restart`。直接覆盖正在运行的 `calcite` 会报 "Text file busy"。如果上传后文件丢失了可执行权限，重启会把它加回来。较旧的构建会在这次重启时失败并继续运行。

### 面板上的自动更新 {#auto-update-on-a-panel}

面板上的自动更新默认关闭，因为 egg 通过重新安装来更新。要开启它，在 `calcite.properties` 中设置 `auto-update=apply` 并重启服务器。之后 Calcite 会下载其 Minecraft 版本最新的每夜构建（如果运行的是稳定版，则为最新的稳定版），校验 SHA-256，把旧程序和 `libwasmtime.so` 保存为 `calcite.prev` 和 `libwasmtime.so.prev`，并热重启到新程序。`auto-update=check` 只会在控制台提示有新构建。26.3 的构建没有自动更新。

- 在控制台输入 `update check` 可查看正在运行的构建。`.calcite-build` 保留安装时写入的标签，因此更新后它记录的是较旧的构建。
- 更新会替换 `calcite` 和 `libwasmtime.so`。重新安装还会替换声明文件。
- 重新安装会安装 `MINECRAFT_VERSION` 和 `CALCITE_BUILD` 选定的版本。请让 `CALCITE_BUILD` 保持为 `latest` 或 `release`，否则重新安装会回到它指定的构建。

## 限制 {#limits}

### 热重启与自动更新 {#hot-restart-and-auto-update}

镜像和 egg 中[热重启](../hosting.md#hot-restarts)是开启的。在镜像中，Calcite 位于 `/opt/calcite`，归 root 所有，服务端无法替换它：`restart` 或 `docker kill --signal USR2 calcite` 会再次启动同一个程序。若想不换容器就重启到新构建，把它放到卷上并设置 `CALCITE_PROPERTY_RESTART_BINARY=/data/calcite`。早期的镜像会把 `hot-restart=false` 写入 `calcite.properties`，已有的卷会保留这一行。要在那里开启热重启，删掉这一行，或用 `-e CALCITE_PROPERTY_HOT_RESTART=true` 启动容器。

镜像和 egg 中自动更新是关闭的：版本由镜像标签或 egg 的变量决定。只有当 `calcite.properties` 中没有设置时，镜像才会写入 `auto-update=off`，因此你在那里设置的值会保留。26.3 的构建没有自动更新。在镜像中，只设置 `auto-update=apply` 会失败，并报 "binary folder /opt/calcite isn't writable"。要让它自行更新，先把程序复制到卷上一次，再让重启指向它：

```sh
docker exec calcite cp /opt/calcite/calcite /opt/calcite/libwasmtime.so /data/
```

然后用 `-e CALCITE_PROPERTY_RESTART_BINARY=/data/calcite -e CALCITE_PROPERTY_AUTO_UPDATE=apply` 启动容器。每次容器启动时，先运行的是镜像自带的程序。有更新的构建时，它会把该构建的程序和 `libwasmtime.so` 下载到 `/data` 并热重启到它。之后的重启都启动 `/data/calcite`，因此新的镜像标签只改变最先启动的那个程序。面板上的做法见[面板上的自动更新](#auto-update-on-a-panel)。

### CPU 限制 {#cpu-limits}

Calcite 按它可用的处理器数量设定线程池大小：默认是宿主机的处理器数量；有容器 CPU 限制（`--cpus 4`，或面板中的 400%）或 CPU 绑定（`--cpuset-cpus 0-3`）时则更少。非整数的限制向上取整，`--cpus 2.5` 按 3 计。该限制仅在启动时读取一次，因此修改运行中容器的 CPU 限制后需要重启服务端才能生效。在 4 个 CPU 的限制下，Calcite 使用 3 个生成工作线程，每个维度最多 3 个区块读取线程和 3 个保存线程，以及总共最多 3 个数据包编码线程（1 个处理小批次，最多 2 个处理较大批次；在 1 或 2 个 CPU 的限制下共用 1 个编码线程）。启动时会记录所选的数量：

```
按 4 个处理器分配线程：每个维度 3 个世界生成线程，最多 3 个区块读取线程和 3 个保存线程；最多 3 个数据包编码线程；4 个并行线程
```

在 CPU 限制下，当容器接近该限制时，生成工作线程会等待，这样玩家前往新地形时能给刻留出更多 CPU。如果服务端跟得上，新地形的生成速度与之前相同。如果跟不上，新地形会生成得更慢：在 4 个 CPU 上有 20 名玩家、其中 12 名在飞行时，生成的新地形少了约四分之一，服务端每秒运行约 17 刻，而不是 13 刻。没有限制时工作线程从不等待。与线程池不同，这会跟随你在服务端运行时更改的限制。

若要优先生成新地形，请在 `calcite.properties` 中设置 `leave-cpu-for-ticks=false`，或使用 `CALCITE_PROPERTY_LEAVE_CPU_FOR_TICKS=false`。

`chunk-workers` 仍然设定生成工作线程数，区块读取和保存线程随之变化，最多 10 个。较早的构建按宿主机的处理器数量设定线程池，也不会输出这一行。在这些构建上，请把 `chunk-workers` 设为比 CPU 限制少一：4 个 CPU 时用 `CALCITE_PROPERTY_CHUNK_WORKERS=3`，面板上则在 `calcite.properties` 中写 `chunk-workers=3`。

有三个或更多处理器时，如果玩家相距较远，服务端还会用多个线程处理自然生成、随机刻以及雨雪，并在日志中输出 `parallel-regions（多线程区域）：已开启`。如需自行决定，请将 `parallel-regions` 或 `CALCITE_PROPERTY_PARALLEL_REGIONS` 设为 `true` 或 `false`。

### 自建镜像 {#your-own-image}

这些镜像基于 Debian 12（glibc 2.36）。如果使用其他基础镜像，发布的 tar 包需要 glibc 2.34 或更新版本、libcurl 以及 CA 证书。[快速开始](start.md#docker)中有安装它们的 `Dockerfile`。
