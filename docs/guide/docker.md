---
title: Minecraft server in Docker
description: Run a Minecraft server in Docker or Docker Compose with Calcite's image. Settings, data, updates, the console and CPU limits, and the variables of the panel eggs.
---

# Minecraft server in Docker

Calcite's Docker image runs a Minecraft: Java Edition server in one container. For Pterodactyl or Pelican, start with [the guide to the egg](pterodactyl.md).

## Docker

The image is `ghcr.io/ellipog/calcite`, for x86-64 and ARM64:

```sh
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

That's the newest nightly. For the newest stable release, use `ghcr.io/ellipog/calcite:latest` instead. It's for you if you'd rather have a build that has only had fixes for a while than the newest features ([Nightlies and stable releases](start.md#nightlies-and-stable-releases)).

`EULA=true` accepts the [Minecraft EULA](https://aka.ms/MinecraftEULA). Without `EULA=true`, the server reads `eula.txt`. If you haven't accepted the EULA there, it asks you to accept it and stops. The first start downloads vanilla's data from Mojang, so it takes longer than the next ones.

To stop it:

```sh
docker stop -t 60 calcite
```

`docker stop` sends SIGTERM, which stops the server as `stop` does: it saves the world and the players, then exits. Docker kills it after 10 seconds unless told otherwise, and a large world can take longer than that to save, so give it 60 (`-t 60`, or `--stop-timeout 60` on `docker run` as above).

### Tags

| Tag | What it is |
| --- | --- |
| `nightly` | Follows the newest published nightly from `main` |
| `nightly-2026-12-13`, `nightly-2026-12-17` | One nightly |
| `latest` | Follows the newest stable release |
| `1.0` | Follows the newest stable release whose version starts with 1.0 |
| `1.0.0` | One stable release |
| `sha-<commit>` | The build of one Calcite commit, by its first 7 hex digits, such as `sha-fb7e603` |

On x86-64 hosts without x86-64-v3 support (including AVX2), put `-legacy` after the tag, as in `ghcr.io/ellipog/calcite:nightly-legacy`, `latest-legacy` or `nightly-2026-12-16-legacy`. The `-legacy` variants are AMD64-only and are available only for releases with a Legacy (`x86-64-v2`) archive.

On a server people play on, use a tag that stays on one build, such as a dated one or `1.0.0`, so you choose when it changes. Pin the image digest, as in `ghcr.io/ellipog/calcite@sha256:<digest>`, if you need the exact same image. Back up the world before you move to a new build. A stable release can be older than a nightly you ran before it, and may then not read everything that nightly saved. The server warns when a world was last opened with a newer build.

To update, stop and remove the container and start it again from the new tag with the same volume:

```sh
docker pull ghcr.io/ellipog/calcite:nightly-2026-12-13
docker stop -t 60 calcite
docker rm calcite
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly-2026-12-13
```

### Settings

These environment variables are applied to `server.properties` on every start, and win over what the file says:

| Variable | `server.properties` key |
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

`EULA=true` writes `eula=true` to `eula.txt`. Left unset, `eula.txt` stays as it is.

Any other key goes through `SERVER_PROPERTY_<KEY>` for `server.properties` and `CALCITE_PROPERTY_<KEY>` for `calcite.properties`. The key is lowercased, `__` becomes `.` and `_` becomes `-`:

| Variable | Sets |
| --- | --- |
| `SERVER_PROPERTY_ENABLE_QUERY=true` | `enable-query=true` in `server.properties` |
| `SERVER_PROPERTY_QUERY__PORT=25565` | `query.port=25565` in `server.properties` |
| `CALCITE_PROPERTY_CHUNK_WORKERS=4` | `chunk-workers=4` in `calcite.properties` |
| `CALCITE_PROPERTY_HOT_RESTART=false` | `hot-restart=false` in `calcite.properties` |

Keys set by no variable keep what's in the files, so you can also edit them in the volume. [Configuration](configuration.md) lists them.

If you change `SERVER_PORT`, publish that port instead: `-e SERVER_PORT=25570 -p 25570:25570`.

`SERVER_PROPERTY_*` and `CALCITE_PROPERTY_*` are applied after the variables above, so `SERVER_PROPERTY_SERVER_PORT` wins over `SERVER_PORT`.

### Data

The server's files are in `/data`: the world, `server.properties`, `calcite.properties`, `eula.txt`, the player lists and `logs/`. The server runs as the user `calcite`, uid 1000 and gid 1000. A named volume, as above, needs nothing more. A folder of your own mounted there must be writable by uid 1000:

```sh
mkdir data
sudo chown 1000:1000 data
docker run -d -it --name calcite -p 25565:25565 -v "$PWD/data:/data" -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

The server writes only to `/data`, so the container also runs with `--read-only`.

### Health

The image's healthcheck connects to the server's port on `127.0.0.1`. `docker ps` shows `health: starting` until the server accepts connections, then `healthy`. If it isn't accepting connections five minutes after the start, or stops accepting them later, `docker ps` shows `unhealthy`.

### The console

`docker attach calcite` opens the server's console when the container was started with `-it`, as in the commands above. Type commands there, such as `op <player>` or `stop`. Ctrl+P then Ctrl+Q leaves it with the server running, and Ctrl+C stops the server. Without `-it`, `docker logs -f calcite` shows the output and you can't type commands. `docker exec` starts a new process in the container, not the server's console.

With `-it` the console and `docker logs` show Calcite's own look. Without a TTY, Calcite uses vanilla's log lines. `CALCITE_PROPERTY_CONSOLE_STYLE=vanilla` gives vanilla's lines with `-it` too.

RCON works too. The image has no RCON client, so use one on the host, and publish the port only on the host's loopback address:

```sh
docker run -d -it --name calcite -p 25565:25565 -p 127.0.0.1:25575:25575 -v calcite-data:/data \
  -e EULA=true -e SERVER_PROPERTY_ENABLE_RCON=true -e SERVER_PROPERTY_RCON__PASSWORD=change-me \
  --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

## Docker Compose

Save this as `compose.yaml`. It's [`docker/compose.yaml`](https://github.com/ellipog/calcite/blob/main/docker/compose.yaml) in the repository.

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

In the folder with `compose.yaml`:

```sh
docker compose up -d
docker compose attach calcite
docker compose down
```

To update, change the tag in `image:`, then run `docker compose pull` and `docker compose up -d`. Settings go under `environment:` as in [Settings](#settings).

## Pterodactyl and Pelican

Each panel has its own egg:

- Pterodactyl: [`docker/eggs/pterodactyl/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json)
- Pelican: [`docker/eggs/pelican/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json)

[Pterodactyl and Pelican egg](pterodactyl.md) goes through importing it and creating a server, step by step. Servers run in `ghcr.io/ellipog/calcite-runtime:bookworm`, and the install downloads Calcite from GitHub Releases.

An egg imported before 1.0 doesn't know stable releases, and an install with `CALCITE_BUILD=release` fails. Import the new egg over it first.

| Variable | Default | What it does |
| --- | --- | --- |
| `MINECRAFT_VERSION` | `latest` | `latest` installs the newest nightly from `main`. A Minecraft version Calcite has builds for, such as `26.3`, installs that version's newest build. For a version with no builds, the install fails and lists the versions there are |
| `CALCITE_BUILD` | `latest` | A tag, such as `1.0.0`, `nightly-2026-12-13` or `nightly-26.3`, installs that build, whatever `MINECRAFT_VERSION` says. `release` installs the newest stable release. `latest` leaves the choice to `MINECRAFT_VERSION` |
| `CALCITE_CPU` | `auto` | On x86-64, `auto` checks for x86-64-v3 support and selects Legacy if it is unavailable. `standard` forces x86-64-v3; `legacy` forces x86-64-v2. This does not affect ARM64 |

Reinstall after changing `CALCITE_CPU`. If an older release such as 26.3 has no Legacy archive, choose a release that provides one, or use `standard` only on an x86-64-v3 host.

On each start the egg sets `server-ip` to `0.0.0.0`, and `server-port` and `query.port` to the server's port allocation, in `server.properties`.

To update, reinstall the server from its settings. A reinstall installs the release `CALCITE_BUILD` names, or else the newest build for `MINECRAFT_VERSION`. It replaces the server program and keeps the world and the config files. If a reinstall fails, the server keeps the Calcite it had. Back up the world before you change `MINECRAFT_VERSION`: Minecraft doesn't support opening a world in an older version than the one that last saved it. The 26.3 builds have no `libwasmtime.so`, which WASM plugins need, so a reinstall to 26.3 removes it.

On the first start the panel asks you to accept the EULA. The first install writes `calcite.properties`, if there's none, with:

```properties
console-style=vanilla
auto-update=off
```

Change them in the panel's file manager. A reinstall keeps them. [Hot restarts](../hosting.md#hot-restarts), the heartbeat and profile upload keep Calcite's defaults (on).

Servers installed with an earlier version of the egg have `heartbeat=false`, `profile-upload=false` and `hot-restart=false` in `calcite.properties`, and a reinstall keeps them. The install log names the ones that are there. To turn them on, remove those lines and restart the server.

### Hot restarts on a panel

`restart` in the console hot-restarts the server: the container stays up, players stay connected, and the console and the panel's stop button reach the new process. To run a new build, upload it under another name and rename it to `calcite` in the file manager, then `restart`. Writing over the running `calcite` fails with "Text file busy". If the upload lost the file's execute bit, the restart gives it back. Older builds fail that restart and keep running.

### Auto-update on a panel

Auto-update starts off on a panel, since a reinstall is how the egg updates. To turn it on, set `auto-update=apply` in `calcite.properties` and restart the server. Calcite then downloads the newest nightly for its Minecraft version, or the newest stable release if it runs one, checks its SHA-256, keeps the old program and `libwasmtime.so` as `calcite.prev` and `libwasmtime.so.prev`, and hot-restarts into the new one. `auto-update=check` only says in the console that a new build is out. The 26.3 builds have no auto-update.

- `update check` in the console shows the build that's running. `.calcite-build` keeps the tag the install wrote, so after an update it names an older build.
- An update replaces `calcite` and `libwasmtime.so`. A reinstall also replaces the notices.
- A reinstall installs what `MINECRAFT_VERSION` and `CALCITE_BUILD` pick. Keep `CALCITE_BUILD` at `latest` or `release`, or a reinstall goes back to the build it names.

## Limits

### Hot restart and auto-update

[Hot restarts](../hosting.md#hot-restarts) are on in the image and the eggs. In the image, Calcite in `/opt/calcite` is owned by root, so the server can't replace it: `restart`, or `docker kill --signal USR2 calcite`, starts the same program again. To restart into a new build without a new container, put it on the volume and set `CALCITE_PROPERTY_RESTART_BINARY=/data/calcite`. Earlier images wrote `hot-restart=false` into `calcite.properties`, and an existing volume keeps that line. To turn hot restarts on there, remove the line or start the container with `-e CALCITE_PROPERTY_HOT_RESTART=true`.

Auto-update is off in the image and the eggs: the image tag or the egg's variables pick the version. The image writes `auto-update=off` only where `calcite.properties` doesn't set it, so a value you set there stays. The 26.3 builds have no auto-update. In the image, `auto-update=apply` alone fails with "binary folder /opt/calcite isn't writable". To let it update itself, copy the program to the volume once and point restarts at it:

```sh
docker exec calcite cp /opt/calcite/calcite /opt/calcite/libwasmtime.so /data/
```

Then start the container with `-e CALCITE_PROPERTY_RESTART_BINARY=/data/calcite -e CALCITE_PROPERTY_AUTO_UPDATE=apply`. Each container start runs the image's program first. When a newer build is out, it downloads that build's program and `libwasmtime.so` to `/data` and hot-restarts into it. Later restarts start `/data/calcite`, so a new image tag changes only the program that starts first. On a panel, see [Auto-update on a panel](#auto-update-on-a-panel).

### CPU limits

Calcite sizes its thread pools from the processors it may use: the host's, or fewer under a container's CPU limit (`--cpus 4`, or 400% in a panel) or CPU pinning (`--cpuset-cpus 0-3`). A limit that isn't whole counts up, so `--cpus 2.5` is 3. The limit is read once at start, so changing a running container's CPU limit needs a server restart to take effect. Under a four-CPU limit, Calcite runs 3 generation workers, up to 3 chunk readers and 3 savers per dimension, and up to 3 packet encoders in total (1 for small batches and up to 2 for larger ones; under a 1-CPU or 2-CPU limit, 1 shared encoder). It logs what it chose at start:

```
Threads for 4 processors: per dimension 3 world generators and up to 3 chunk readers and 3 savers; up to 3 packet encoders; 4 for parallel work
```

Under a CPU limit, the generation workers wait while the container is close to that limit, which leaves more of it for ticks as players reach new land. Where the server keeps up, new land comes as fast as before. Where it can't, new land comes more slowly: with 20 players on 4 CPUs, 12 of them flying, about a quarter less of it was made, and the server ran about 17 ticks a second, not 13. Without a limit the workers never wait. Unlike the pools, this follows a limit you change while the server runs.

To put new land first, set `leave-cpu-for-ticks=false` in `calcite.properties`, or `CALCITE_PROPERTY_LEAVE_CPU_FOR_TICKS=false`.

`chunk-workers` still sets the generation workers, and the chunk readers and savers follow it up to 10. Older builds sized their pools from the host's processors and don't log that line. On those, set `chunk-workers` to one fewer than the CPU limit: `CALCITE_PROPERTY_CHUNK_WORKERS=3` for 4 CPUs, or `chunk-workers=3` in `calcite.properties` on a panel.

With three processors or more, the server also spawns mobs, runs random ticks and handles rain and snow on several threads where players are far apart, and logs `Parallel regions: on`. To decide it yourself, set `parallel-regions` to `true` or `false`, or `CALCITE_PROPERTY_PARALLEL_REGIONS`.

### Your own image

The images are based on Debian 12 (glibc 2.36). On another base image, the release tarballs need glibc 2.34 or later, libcurl and the CA certificates. [Getting started](start.md#docker) has a `Dockerfile` that installs them.
