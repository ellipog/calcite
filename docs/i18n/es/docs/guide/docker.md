---
title: Servidor de Minecraft en Docker
description: Ejecuta un servidor de Minecraft en Docker o Docker Compose con la imagen de Calcite. Ajustes, datos, actualizaciones, consola y límites de CPU, y las variables de los eggs para paneles.
---

# Servidor de Minecraft en Docker

La imagen Docker de Calcite ejecuta un servidor de Minecraft: Java Edition en un solo contenedor. Para Pterodactyl o Pelican, empieza por [la guía del egg](pterodactyl.md).

## Docker {#docker}

La imagen es `ghcr.io/ellipog/calcite`, para x86-64 y ARM64:

```sh
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

Esa es la nightly más reciente. Para la última versión estable, usa `ghcr.io/ellipog/calcite:latest`. Es para ti si prefieres una compilación que lleva un tiempo recibiendo solo correcciones a tener las últimas novedades ([Nightlies y versiones estables](start.md#nightlies-and-stable-releases)).

`EULA=true` acepta el [EULA de Minecraft](https://aka.ms/MinecraftEULA). Sin `EULA=true`, el servidor lee `eula.txt`. Si no has aceptado el EULA ahí, te pide que lo aceptes y se detiene. El primer arranque descarga los datos de vanilla desde Mojang, así que tarda más que los siguientes.

Para detenerlo:

```sh
docker stop -t 60 calcite
```

`docker stop` envía SIGTERM, que detiene el servidor igual que `stop`: guarda el mundo y los jugadores y sale. Si no se indica otra cosa, Docker lo mata a los 10 segundos, y guardar un mundo grande puede tardar más, así que dale 60 (`-t 60`, o `--stop-timeout 60` en `docker run`, como arriba).

### Etiquetas {#tags}

| Etiqueta | Qué es |
| --- | --- |
| `nightly` | Sigue la nightly publicada más reciente de `main` |
| `nightly-2026-12-13`, `nightly-2026-12-17` | Una nightly concreta |
| `latest` | Sigue la última versión estable |
| `1.0` | Sigue la última versión estable que empieza por 1.0 |
| `1.0.0` | Una versión estable concreta |
| `sha-<commit>` | La compilación de un commit de Calcite, por sus 7 primeros dígitos hexadecimales, como `sha-fb7e603` |

En equipos x86-64 sin compatibilidad con x86-64-v3 (incluido AVX2), añade `-legacy` a la etiqueta, como en `ghcr.io/ellipog/calcite:nightly-legacy`, `latest-legacy` o `nightly-2026-12-16-legacy`. Las variantes `-legacy` son solo para AMD64 y se publican únicamente para versiones con un archivo Legacy (`x86-64-v2`).

En un servidor donde juega gente, usa una etiqueta que se quede en una sola compilación, como una con fecha o `1.0.0`, y así decides tú cuándo cambia. Fija el digest de la imagen, como en `ghcr.io/ellipog/calcite@sha256:<digest>`, si necesitas exactamente la misma imagen. Haz una copia de seguridad del mundo antes de pasar a una compilación nueva. Una versión estable puede ser más antigua que la nightly que usabas antes, y entonces puede que no lea todo lo que esa nightly guardó. El servidor avisa si el mundo se abrió la última vez con una compilación más nueva.

Para actualizar, detén y elimina el contenedor, y vuelve a crearlo con la nueva etiqueta y el mismo volumen:

```sh
docker pull ghcr.io/ellipog/calcite:nightly-2026-12-13
docker stop -t 60 calcite
docker rm calcite
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly-2026-12-13
```

### Ajustes {#settings}

Estas variables de entorno se aplican a `server.properties` en cada arranque y tienen prioridad sobre lo que diga el archivo:

| Variable | Clave de `server.properties` |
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

`EULA=true` escribe `eula=true` en `eula.txt`. Si no se define, `eula.txt` queda como está.

Cualquier otra clave se define con `SERVER_PROPERTY_<CLAVE>` para `server.properties` y `CALCITE_PROPERTY_<CLAVE>` para `calcite.properties`. La clave pasa a minúsculas, `__` se convierte en `.` y `_` en `-`:

| Variable | Define |
| --- | --- |
| `SERVER_PROPERTY_ENABLE_QUERY=true` | `enable-query=true` en `server.properties` |
| `SERVER_PROPERTY_QUERY__PORT=25565` | `query.port=25565` en `server.properties` |
| `CALCITE_PROPERTY_CHUNK_WORKERS=4` | `chunk-workers=4` en `calcite.properties` |
| `CALCITE_PROPERTY_HOT_RESTART=false` | `hot-restart=false` en `calcite.properties` |

Las claves que ninguna variable define conservan lo que hay en los archivos, así que también puedes editarlas en el volumen. [Configuración](configuration.md) las enumera.

Si cambias `SERVER_PORT`, publica ese puerto: `-e SERVER_PORT=25570 -p 25570:25570`.

`SERVER_PROPERTY_*` y `CALCITE_PROPERTY_*` se aplican después de las variables anteriores, así que `SERVER_PROPERTY_SERVER_PORT` prevalece sobre `SERVER_PORT`.

### Datos {#data}

Los archivos del servidor están en `/data`: el mundo, `server.properties`, `calcite.properties`, `eula.txt`, las listas de jugadores y `logs/`. El servidor se ejecuta como el usuario `calcite`, uid 1000 y gid 1000. Un volumen con nombre, como arriba, no necesita nada más. Una carpeta propia montada ahí debe poder escribirla el uid 1000:

```sh
mkdir data
sudo chown 1000:1000 data
docker run -d -it --name calcite -p 25565:25565 -v "$PWD/data:/data" -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

El servidor solo escribe en `/data`, así que el contenedor también funciona con `--read-only`.

### Estado de salud {#health}

El healthcheck de la imagen se conecta al puerto del servidor en `127.0.0.1`. `docker ps` muestra `health: starting` hasta que el servidor acepta conexiones, y después `healthy`. Si no acepta conexiones cinco minutos después de arrancar, o deja de aceptarlas más tarde, `docker ps` muestra `unhealthy`.

### La consola {#the-console}

`docker attach calcite` abre la consola del servidor si el contenedor se inició con `-it`, como en los comandos de arriba. Escribe ahí los comandos, como `op <jugador>` o `stop`. Ctrl+P y luego Ctrl+Q sale dejando el servidor en marcha, y Ctrl+C detiene el servidor. Sin `-it`, `docker logs -f calcite` muestra la salida y no puedes escribir comandos. `docker exec` inicia un proceso nuevo en el contenedor, no la consola del servidor.

Con `-it`, la consola y `docker logs` muestran el aspecto propio de Calcite. Sin TTY, Calcite usa las líneas de log de vanilla. `CALCITE_PROPERTY_CONSOLE_STYLE=vanilla` muestra las líneas de vanilla también con `-it`.

RCON también funciona. La imagen no trae cliente RCON, así que usa uno en el host y publica el puerto solo en la dirección de loopback del host:

```sh
docker run -d -it --name calcite -p 25565:25565 -p 127.0.0.1:25575:25575 -v calcite-data:/data \
  -e EULA=true -e SERVER_PROPERTY_ENABLE_RCON=true -e SERVER_PROPERTY_RCON__PASSWORD=change-me \
  --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

## Docker Compose {#docker-compose}

Guarda esto como `compose.yaml`. Es [`docker/compose.yaml`](https://github.com/ellipog/calcite/blob/main/docker/compose.yaml) en el repositorio.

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

En la carpeta donde está `compose.yaml`:

```sh
docker compose up -d
docker compose attach calcite
docker compose down
```

Para actualizar, cambia la etiqueta en `image:` y ejecuta `docker compose pull` y `docker compose up -d`. Los ajustes van en `environment:`, como en [Ajustes](#settings).

## Pterodactyl y Pelican {#pterodactyl-and-pelican}

Cada panel tiene su propio egg:

- Pterodactyl: [`docker/eggs/pterodactyl/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json)
- Pelican: [`docker/eggs/pelican/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json)

[Egg para Pterodactyl y Pelican](pterodactyl.md) explica paso a paso cómo importarlo y crear un servidor. Los servidores se ejecutan en `ghcr.io/ellipog/calcite-runtime:bookworm`, y la instalación descarga Calcite desde GitHub Releases.

Un egg importado antes de la 1.0 no conoce las versiones estables, y una instalación con `CALCITE_BUILD=release` falla. Importa antes el egg nuevo encima.

| Variable | Por defecto | Qué hace |
| --- | --- | --- |
| `MINECRAFT_VERSION` | `latest` | `latest` instala la nightly más reciente de `main`. Una versión de Minecraft para la que Calcite tiene compilaciones, como `26.3`, instala la compilación más reciente de esa versión. Con una versión sin compilaciones, la instalación falla y lista las versiones que hay |
| `CALCITE_BUILD` | `latest` | Una etiqueta, como `1.0.0`, `nightly-2026-12-13` o `nightly-26.3`, instala esa compilación, diga lo que diga `MINECRAFT_VERSION`. `release` instala la última versión estable. `latest` deja la elección a `MINECRAFT_VERSION` |
| `CALCITE_CPU` | `auto` | En x86-64, `auto` comprueba si el procesador admite x86-64-v3 y elige Legacy si no lo admite. `standard` fuerza x86-64-v3 y `legacy` fuerza x86-64-v2. En ARM64 no tiene efecto |

Reinstala el servidor después de cambiar `CALCITE_CPU`. Si la versión elegida no tiene un archivo Legacy, como algunas compilaciones antiguas de 26.3, elige una versión que lo incluya o usa `standard` solo en un equipo compatible con x86-64-v3.

En cada arranque, el egg pone en `server.properties` `server-ip` a `0.0.0.0`, y `server-port` y `query.port` al puerto asignado al servidor.

Para actualizar, reinstala el servidor desde sus ajustes. La reinstalación instala la versión que indica `CALCITE_BUILD` o, si no, la compilación más reciente de `MINECRAFT_VERSION`. Reemplaza el programa del servidor y conserva el mundo y los archivos de configuración. Si una reinstalación falla, el servidor conserva el Calcite que tenía. Haz una copia de seguridad del mundo antes de cambiar `MINECRAFT_VERSION`: Minecraft no admite abrir un mundo en una versión más antigua que la que lo guardó por última vez. Las compilaciones de 26.3 no tienen `libwasmtime.so`, que necesitan los plugins WASM, así que una reinstalación a 26.3 lo quita.

En el primer arranque, el panel te pide aceptar el EULA. La primera instalación escribe `calcite.properties`, si no existe, con:

```properties
console-style=vanilla
auto-update=off
```

Puedes cambiarlos en el gestor de archivos del panel. Una reinstalación los conserva. Los [reinicios en caliente](../hosting.md#hot-restarts), el heartbeat y la subida de perfiles mantienen los valores por defecto de Calcite (activados).

Los servidores instalados con una versión anterior del egg tienen `heartbeat=false`, `profile-upload=false` y `hot-restart=false` en `calcite.properties`, y una reinstalación los conserva. El registro de la instalación nombra los que hay. Para activarlos, quita esas líneas y reinicia el servidor.

### Reinicios en caliente en un panel {#hot-restarts-on-a-panel}

`restart` en la consola reinicia el servidor en caliente: el contenedor sigue en marcha, los jugadores siguen conectados, y la consola y el botón de parar del panel llegan al proceso nuevo. Para usar una compilación nueva, súbela con otro nombre, renómbrala a `calcite` en el gestor de archivos y ejecuta `restart`. Sobrescribir el `calcite` en ejecución falla con "Text file busy". Si la subida le quitó al archivo el permiso de ejecución, el reinicio se lo devuelve. Las compilaciones anteriores fallan en ese reinicio y siguen funcionando.

### Actualización automática en un panel {#auto-update-on-a-panel}

La actualización automática empieza desactivada en un panel, porque el egg se actualiza reinstalando. Para activarla, pon `auto-update=apply` en `calcite.properties` y reinicia el servidor. Calcite descarga entonces la nightly más reciente de su versión de Minecraft, o la última versión estable si usa una, comprueba su SHA-256, guarda el programa y el `libwasmtime.so` anteriores como `calcite.prev` y `libwasmtime.so.prev` y se reinicia en caliente con el nuevo. `auto-update=check` solo avisa en la consola de que hay una compilación nueva. Las compilaciones de 26.3 no tienen actualización automática.

- `update check` en la consola muestra la compilación que está en marcha. `.calcite-build` conserva la etiqueta que escribió la instalación, así que tras una actualización nombra una compilación anterior.
- Una actualización reemplaza `calcite` y `libwasmtime.so`. Una reinstalación reemplaza también los avisos.
- Una reinstalación instala lo que eligen `MINECRAFT_VERSION` y `CALCITE_BUILD`. Deja `CALCITE_BUILD` en `latest` o `release`, o una reinstalación vuelve a la compilación que indica.

## Límites {#limits}

### Reinicio en caliente y actualización automática {#hot-restart-and-auto-update}

Los [reinicios en caliente](../hosting.md#hot-restarts) están activados en la imagen y en los eggs. En la imagen, Calcite está en `/opt/calcite` y pertenece a root, así que el servidor no puede reemplazarlo: `restart`, o `docker kill --signal USR2 calcite`, arranca el mismo programa otra vez. Para reiniciar con una compilación nueva sin un contenedor nuevo, ponla en el volumen y define `CALCITE_PROPERTY_RESTART_BINARY=/data/calcite`. Las imágenes anteriores escribían `hot-restart=false` en `calcite.properties`, y un volumen existente conserva esa línea. Para activar ahí los reinicios en caliente, quita la línea o arranca el contenedor con `-e CALCITE_PROPERTY_HOT_RESTART=true`.

La actualización automática está desactivada en la imagen y en los eggs: la versión la eligen la etiqueta de la imagen o las variables del egg. La imagen escribe `auto-update=off` solo donde `calcite.properties` no lo define, así que un valor que pongas ahí se mantiene. Las compilaciones de 26.3 no tienen actualización automática. En la imagen, `auto-update=apply` por sí solo falla con "binary folder /opt/calcite isn't writable". Para que se actualice solo, copia el programa al volumen una vez y apunta los reinicios a él:

```sh
docker exec calcite cp /opt/calcite/calcite /opt/calcite/libwasmtime.so /data/
```

Luego arranca el contenedor con `-e CALCITE_PROPERTY_RESTART_BINARY=/data/calcite -e CALCITE_PROPERTY_AUTO_UPDATE=apply`. Cada arranque del contenedor ejecuta primero el programa de la imagen. Cuando hay una compilación más nueva, descarga su programa y su `libwasmtime.so` en `/data` y se reinicia en caliente con ella. Los reinicios siguientes arrancan `/data/calcite`, así que una etiqueta de imagen nueva solo cambia el programa que arranca primero. En un panel, consulta [Actualización automática en un panel](#auto-update-on-a-panel).

### Límites de CPU {#cpu-limits}

Calcite dimensiona sus grupos de hilos según los procesadores que puede usar: los del host, o menos con un límite de CPU del contenedor (`--cpus 4`, o 400 % en un panel) o con CPU pinning (`--cpuset-cpus 0-3`). Un límite no entero se redondea hacia arriba: `--cpus 2.5` cuenta como 3. El límite se lee una sola vez al arrancar, así que cambiar el límite de CPU de un contenedor en marcha requiere reiniciar el servidor para que surta efecto. Con un límite de cuatro CPU, Calcite usa 3 workers de generación, hasta 3 hilos de lectura y 3 de guardado de chunks por dimensión, y hasta 3 hilos de codificación de paquetes en total (1 para lotes pequeños y hasta 2 para los grandes; con un límite de 1 o 2 CPU, 1 hilo compartido). Al arrancar registra lo que eligió:

```
Hilos para 4 procesadores: por dimensión, 3 de generación de mundo y hasta 3 de lectura y 3 de guardado de chunks; hasta 3 de codificación de paquetes; 4 para trabajo en paralelo
```

Con un límite de CPU, los workers de generación esperan cuando el contenedor está cerca de ese límite, lo que deja más CPU para los ticks mientras los jugadores llegan a terreno nuevo. Si el servidor da abasto, el terreno nuevo llega igual de rápido que antes. Si no, llega más despacio: con 20 jugadores en 4 CPU, 12 de ellos volando, se generó cerca de una cuarta parte menos, y el servidor hizo unos 17 ticks por segundo en vez de 13. Sin límite los workers nunca esperan. A diferencia de los grupos de hilos, esto se adapta a un límite que cambies con el servidor en marcha.

Para dar prioridad al terreno nuevo, pon `leave-cpu-for-ticks=false` en `calcite.properties`, o `CALCITE_PROPERTY_LEAVE_CPU_FOR_TICKS=false`.

`chunk-workers` sigue fijando los workers de generación, y los hilos de lectura y guardado lo siguen hasta 10. Las compilaciones anteriores dimensionaban sus grupos según los procesadores del host y no registran esa línea. En ellas, pon `chunk-workers` a uno menos que el límite de CPU: `CALCITE_PROPERTY_CHUNK_WORKERS=3` para 4 CPU, o `chunk-workers=3` en `calcite.properties` en un panel.

Con tres procesadores o más, el servidor también reparte entre varios hilos la aparición natural, los ticks aleatorios, la lluvia y la nieve si los jugadores están lejos unos de otros, y registra `parallel-regions (regiones en paralelo): activado`. Para decidirlo tú, pon `parallel-regions` a `true` o `false`, o usa `CALCITE_PROPERTY_PARALLEL_REGIONS`.

### Tu propia imagen {#your-own-image}

Las imágenes se basan en Debian 12 (glibc 2.36). Sobre otra imagen base, los tarballs de las versiones necesitan glibc 2.34 o posterior, libcurl y los certificados CA. [Primeros pasos](start.md#docker) tiene un `Dockerfile` que los instala.
