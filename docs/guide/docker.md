---
title: Docker and hosting panels
description: Calcite's Docker image, Docker Compose, the Pterodactyl and Pelican eggs, and their limits.
---

# Docker and hosting panels

## Docker

The image is `ghcr.io/ellipog/calcite`, for x86-64 and ARM64:

```sh
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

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
| `nightly-2026-12-13`, `nightly-2026-12-11.2` | A particular Calcite release |
| `sha-<commit>` | The build of one Calcite commit, by its first 7 hex digits, such as `sha-5bd20d2` |
| `26.3` | Follows the newest published build of a maintenance branch, for an older Minecraft version |
| `26.3-2026-12-13` | One release of a maintenance branch |

There's no `latest` tag. On a server people play on, use a dated tag. Pin the image digest, as in `ghcr.io/ellipog/calcite@sha256:<digest>`, if you need the exact same image. Nightlies have passed Calcite's tests and nothing more, so back up the world before you move to a new one.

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
| `CALCITE_PROPERTY_HOT_RESTART=true` | `hot-restart=true` in `calcite.properties` |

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

Import it in the panel's admin area (Pterodactyl: Nests, Import Egg; Pelican: Eggs, Import), then create a server with it. Servers run in `ghcr.io/ellipog/calcite-runtime:bookworm`, and the install downloads Calcite from GitHub Releases.

| Variable | Default | What it does |
| --- | --- | --- |
| `CALCITE_BUILD` | `latest` | `latest` installs the newest nightly from `main`. A release tag, such as `nightly-2026-12-13`, installs that release |

On each start the egg sets `server-ip` to `0.0.0.0`, and `server-port` and `query.port` to the server's port allocation, in `server.properties`.

To update, set `CALCITE_BUILD` if you want a particular release, and reinstall the server from its settings. A reinstall replaces the server program and keeps the world and the config files. If a reinstall fails, the server keeps the Calcite it had.

On the first start the panel asks you to accept the EULA. The first install writes `calcite.properties`, if there's none, with:

```properties
console-style=vanilla
heartbeat=false
profile-upload=false
auto-update=off
hot-restart=false
```

Change them in the panel's file manager. A reinstall keeps them.

## Limits

### Hot restart and auto-update

The image and the eggs turn [hot restarts](../hosting.md#hot-restarts) and auto-update off: the image tag or `CALCITE_BUILD` is the version. In the image, Calcite in `/opt/calcite` is owned by root, so the server can't replace it. The image writes `auto-update=off` and `hot-restart=false` only where `calcite.properties` doesn't set them, so a value you set there stays.

If you turn hot restart back on outside the image and upload a new `calcite` (through a panel's file manager, SFTP, or a copy onto a volume), the upload can lose the file's execute bit and the restart then fails. Run `chmod +x calcite` after each upload.

### CPU limits

Calcite sizes its thread pools from the processors it may use: the host's, or fewer under a container's CPU limit (`--cpus 4`, or 400% in a panel) or CPU pinning (`--cpuset-cpus 0-3`). A limit that isn't whole counts up, so `--cpus 2.5` is 3. The limit is read once at start, so changing a running container's CPU limit needs a server restart to take effect. Under a four-CPU limit, Calcite runs 3 generation workers, up to 3 chunk readers and 3 savers per dimension, and up to 3 packet encoders in total (1 for small batches and up to 2 for larger ones; under a 1-CPU or 2-CPU limit, 1 shared encoder). It logs what it chose at start:

```
Threads for 4 processors: per dimension 3 world generators and up to 3 chunk readers and 3 savers; up to 3 packet encoders; 4 for parallel work
```

`chunk-workers` still sets the generation workers, and the chunk readers and savers follow it up to 10. Older builds sized their pools from the host's processors and don't log that line. On those, set `chunk-workers` to one fewer than the CPU limit: `CALCITE_PROPERTY_CHUNK_WORKERS=3` for 4 CPUs, or `chunk-workers=3` in `calcite.properties` on a panel.

### Your own image

The images are based on Debian 12 (glibc 2.36). On another base image, the release tarballs need glibc 2.34 or later, libcurl and the CA certificates. [Getting started](start.md#docker) has a `Dockerfile` that installs them.
