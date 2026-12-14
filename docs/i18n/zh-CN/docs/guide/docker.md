---
title: Docker 与托管面板
description: Calcite 的 Docker 镜像、Docker Compose、Pterodactyl 与 Pelican 的 egg，以及它们的限制。
---

# Docker 与托管面板

## Docker {#docker}

镜像为 `ghcr.io/ellipog/calcite`，支持 x86-64 与 ARM64：

```sh
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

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
| `nightly-2026-12-13`、`nightly-2026-12-11.2` | 某个特定的 Calcite 版本 |
| `sha-<commit>` | 某个 Calcite 提交的构建，取提交的前 7 位十六进制，如 `sha-5bd20d2` |
| `26.3` | 跟随维护分支最新发布的构建，对应较旧的 Minecraft 版本 |
| `26.3-2026-12-13` | 维护分支的某一个版本 |

没有 `latest` 标签。在有玩家的服务器上请使用带日期的标签。如果需要完全相同的镜像，请固定镜像摘要，例如 `ghcr.io/ellipog/calcite@sha256:<digest>`。每夜构建只通过了 Calcite 自己的测试，换用新构建前请先备份世界。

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
| `CALCITE_PROPERTY_HOT_RESTART=true` | `calcite.properties` 中的 `hot-restart=true` |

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

在面板的管理区导入（Pterodactyl：Nests、Import Egg；Pelican：Eggs、Import），然后用它创建服务器。服务器运行在 `ghcr.io/ellipog/calcite-runtime:bookworm` 中，安装时从 GitHub Releases 下载 Calcite。

| 变量 | 默认值 | 作用 |
| --- | --- | --- |
| `CALCITE_BUILD` | `latest` | `latest` 安装 `main` 上最新的每夜构建。填写版本标签（如 `nightly-2026-12-13`）则安装该版本 |

每次启动时，egg 会把 `server.properties` 中的 `server-ip` 设为 `0.0.0.0`，并把 `server-port` 和 `query.port` 设为分配给服务器的端口。

更新时，如需指定版本就设置 `CALCITE_BUILD`，然后在服务器设置中重新安装。重新安装会替换服务端程序，保留世界和配置文件。重新安装失败时，服务器会保留原来的 Calcite。

首次启动时，面板会询问是否接受 EULA。首次安装时，如果没有 `calcite.properties`，会写入如下内容：

```properties
console-style=vanilla
heartbeat=false
profile-upload=false
auto-update=off
hot-restart=false
```

可在面板的文件管理器中修改。重新安装会保留这些值。

## 限制 {#limits}

### 热重启与自动更新 {#hot-restart-and-auto-update}

镜像和 egg 关闭了[热重启](../hosting.md#hot-restarts)和自动更新：版本由镜像标签或 `CALCITE_BUILD` 决定。在镜像中，Calcite 位于 `/opt/calcite`，归 root 所有，服务端无法替换它。 只有当 `calcite.properties` 中没有设置时，镜像才会写入 `auto-update=off` 和 `hot-restart=false`，因此你在那里设置的值会保留。

如果在镜像之外重新开启热重启，并上传新的 `calcite`（通过面板的文件管理器、SFTP 或复制到卷中），文件可能会丢失可执行权限，热重启随之失败。每次上传后请运行 `chmod +x calcite`。

### CPU 限制 {#cpu-limits}

Calcite 按它可用的处理器数量设定线程池大小：默认是宿主机的处理器数量；有容器 CPU 限制（`--cpus 4`，或面板中的 400%）或 CPU 绑定（`--cpuset-cpus 0-3`）时则更少。非整数的限制向上取整，`--cpus 2.5` 按 3 计。该限制仅在启动时读取一次，因此修改运行中容器的 CPU 限制后需要重启服务端才能生效。在 4 个 CPU 的限制下，Calcite 使用 3 个生成工作线程，每个维度最多 3 个区块读取线程和 3 个保存线程，以及总共最多 3 个数据包编码线程（1 个处理小批次，最多 2 个处理较大批次；在 1 或 2 个 CPU 的限制下共用 1 个编码线程）。启动时会记录所选的数量：

```
按 4 个处理器分配线程：每个维度 3 个世界生成线程，最多 3 个区块读取线程和 3 个保存线程；最多 3 个数据包编码线程；4 个并行线程
```

`chunk-workers` 仍然设定生成工作线程数，区块读取和保存线程随之变化，最多 10 个。较早的构建按宿主机的处理器数量设定线程池，也不会输出这一行。在这些构建上，请把 `chunk-workers` 设为比 CPU 限制少一：4 个 CPU 时用 `CALCITE_PROPERTY_CHUNK_WORKERS=3`，面板上则在 `calcite.properties` 中写 `chunk-workers=3`。

### 自建镜像 {#your-own-image}

这些镜像基于 Debian 12（glibc 2.36）。如果使用其他基础镜像，发布的 tar 包需要 glibc 2.34 或更新版本、libcurl 以及 CA 证书。[快速开始](start.md#docker)中有安装它们的 `Dockerfile`。
