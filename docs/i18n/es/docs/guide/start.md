---
title: Primeros pasos
description: Instala una nightly o una versión estable, o compila desde el código fuente, inicia el servidor y entra con Minecraft.
---

# Primeros pasos

Instala una [nightly o una versión estable](#nightlies-and-stable-releases), o compila Calcite desde el código fuente, lo cual es un solo comando una vez instalado Calx.

## Instalarlo con un solo comando {#install-it-with-one-command}

En Windows, abre PowerShell desde el menú Inicio y pega:

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

En Linux, en una terminal:

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

Así obtienes la nightly más reciente. Para la última versión estable, añade `-Release` en Windows o `--release` en Linux:

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Release
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --release
```

Una versión estable es para ti si prefieres una compilación que lleva un tiempo recibiendo solo correcciones a tener las últimas novedades. [Nightlies y versiones estables](#nightlies-and-stable-releases) explica cómo cambiar más adelante.

El instalador descarga la compilación para tu procesador, comprueba su SHA-256 y pregunta la carpeta, si quieres nightlies o versiones estables, el nombre del servidor, tu nombre de Minecraft, quién puede entrar y si aceptas el EULA de Minecraft. Intro mantiene la respuesta sugerida, y si quieres cambiar más ajustes pregunta también el modo de juego, la dificultad, el tipo de mundo, la semilla, el límite de jugadores, la distancia de visión y el puerto. Si otro servidor ya usa el puerto 25565, propone el siguiente libre. Al final muestra la dirección para entrar, o dice por qué el servidor no pudo arrancar. La barra de la parte inferior de la ventana del servidor viene de [`console-dashboard`](console.md#the-dashboard). [Servidor de Minecraft para jugar con amigos](friends.md) explica cómo llegan los demás. Las preguntas están en inglés.

- En Windows, el servidor va en `calcite`, dentro de tu carpeta de usuario, con un acceso directo en el escritorio y en el menú Inicio. No necesita permisos de administrador.
- En Linux va en `~/calcite`, y puede funcionar en segundo plano con systemd y arrancar con la máquina. `~/calcite/manage` lo inicia y lo detiene, sigue su registro y ejecuta comandos de consola. Como root, el servidor recibe un usuario propio, `calcite`, y un servicio del sistema con sus archivos en `/opt/calcite`, y el comando es `sudo /usr/local/bin/calcite`.

Ejecuta el mismo comando otra vez para actualizar el programa. En Windows, detén antes el servidor. Tu mundo, los ajustes, las listas de jugadores y los plugins nunca se reemplazan. También puedes escribir `update` en la consola del servidor. Si aceptas las actualizaciones automáticas, las nuevas compilaciones para la misma versión de Minecraft se instalan cuando no hay nadie conectado. Una versión nueva de Minecraft nunca se instala sola, porque los plugins y los paquetes de datos podrían no funcionar con ella: para cambiar se usa `upgrade` ([Actualizaciones y cambios de versión](configuration.md#updates-and-upgrades)).

Para configurarlo sin preguntas, o con cualquier ajuste de `server.properties`, pásale opciones. `-AcceptEula` y `--accept-eula` significan que aceptas el [EULA de Minecraft](https://aka.ms/MinecraftEULA). `--help` en Linux, o el principio [del script de Windows](https://calcitemc.com/install.ps1), las enumera:

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Yes -AcceptEula -Dir D:\server -Set max-players=8,gamemode=creative
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --yes --accept-eula --dir ~/server --set max-players=8 --set gamemode=creative
```

Para desinstalarlo, ejecuta `~/calcite/manage uninstall` en Linux, o `sudo /usr/local/bin/calcite uninstall` si lo instalaste como root. En Windows, detén el servidor y abre `uninstall.cmd` en su carpeta, o ejecuta esto, con `-Dir` y la carpeta si elegiste otra:

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Uninstall
```

Después ambos preguntan si quieres borrar también el mundo, los ajustes y los plugins, y los conservan salvo que escribas `delete`.

## Nightlies y versiones estables {#nightlies-and-stable-releases}

- **Una nightly** se compila cada noche a partir del commit más reciente de `main` cuyas pruebas pasaron, así que tiene las últimas novedades y correcciones. Su nombre lleva la fecha, como `nightly-2026-12-24`, y se conserva 30 días.
- **Una versión estable** tiene un número, como Calcite 1.0.0. Las que empiezan por los mismos dos números, como 1.0.1, solo le añaden correcciones.

Los sábados sale una nueva versión estable. Se separa de `main` una semana antes y durante esa semana solo recibe correcciones. Entre medias, una versión como la 1.0.1 sale solo si hay un cierre inesperado, una pérdida de datos o un fallo de seguridad, y solo para la versión estable más reciente.

Una versión nueva de Minecraft tiene primero una nightly, normalmente en cuestión de horas. Su versión estable llega unos días después, cualquier día de la semana: cuando Calcite coincide con la nueva versión, los mundos antiguos se actualizan sin problemas y la gente ha usado la nightly dos o tres días sin que se cierre ni se pierda un mundo. La última versión estable para la versión anterior de Minecraft se puede seguir descargando, pero ya no recibe actualizaciones.

En una nightly, `update` y las actualizaciones automáticas instalan nightlies más nuevas, y en una versión estable, versiones estables más nuevas. Para pasar un servidor de las nightlies a las versiones estables, haz una copia de seguridad del mundo y escribe esto en la consola, o en el juego como operador de nivel 4:

```text
update channel release
update
```

`update channel nightly` vuelve a las nightlies, y `update channel` dice cuáles sigue el servidor. El cambio por sí solo no instala nada: de eso se encarga `update`. El ajuste es `update-channel`, en `calcite.properties` ([Actualizaciones y cambios de versión](configuration.md#updates-and-upgrades)).

- Una nightly anterior a la 1.0 todavía no conoce las versiones estables. Escribe antes `update` para pasar a una nightly más nueva.
- Una nightly suele tener cambios que aún no están en ninguna versión estable. En ese caso `update` lo dice y no instala nada, y el servidor recibe la primera versión estable que los tenga todos.
- `update --force` instala la última versión estable de todos modos. Esa compilación es más antigua que la nightly, y puede que no lea todo lo que la nightly guardó. El servidor avisa si el mundo se abrió la última vez con una compilación más nueva.

Para elegir una compilación concreta, usa `update 1.0.0` o `update nightly-2026-12-24`. En el instalador es `--build 1.0.0` y `-Build 1.0.0`. En Docker y en los paneles de alojamiento se elige con [etiquetas](docker.md#tags) y [variables](docker.md#pterodactyl-and-pelican).

## Descargar una compilación nightly {#download-a-nightly}

Cada noche se compila el commit más reciente de `main` cuyas pruebas pasaron, para Windows, Linux y macOS (x86-64 y ARM64), como prelanzamiento con fecha (`nightly-YYYY-MM-DD`, conservado 30 días) y registro de cambios automático. [calcitemc.com/download](https://calcitemc.com/download) tiene las nightlies recientes y las versiones estables, y [GitHub Releases](https://github.com/ellipog/calcite/releases) guarda el commit, los cambios y las sumas de verificación de cada compilación. Las direcciones de la nightly más reciente no cambian de una noche a otra:

- [Windows (x86-64)](https://calcitemc.com/download/archive/calcite-windows-x64.zip)
- [Windows (ARM64)](https://calcitemc.com/download/archive/calcite-windows-arm64.zip)
- [Linux (x86-64)](https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz)
- [Linux (ARM64)](https://calcitemc.com/download/archive/calcite-linux-arm64.tar.gz)
- [macOS (Apple Silicon)](https://calcitemc.com/download/archive/calcite-macos-arm64.tar.gz)

La última versión estable está en `release/`, como en <https://calcitemc.com/download/archive/release/calcite-linux-x64.tar.gz>, y una compilación concreta, bajo su etiqueta, como en <https://calcitemc.com/download/archive/v1.0.0/calcite-linux-x64.tar.gz>. Los archivos se llaman igual.

Las compilaciones x86-64 de arriba necesitan un procesador con AVX2 (x86-64-v3: Intel Haswell de 2013, AMD Excavator de 2015 y posteriores). En un procesador más antiguo, como un portátil Ivy Bridge, se detienen al instante con una instrucción ilegal (illegal instruction). Usa ahí la compilación Legacy x86-64-v2:

- [Windows (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-windows-x64-v2.zip)
- [Linux (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-linux-x64-v2.tar.gz)

En Linux, `grep -c avx2 /proc/cpuinfo` imprime `0` en un procesador sin AVX2. `update` y `upgrade` en un servidor Legacy solo instalan compilaciones Legacy.

Haz una copia de seguridad del mundo antes de abrirlo con una compilación nueva. Cada archivo comprimido se descomprime en una carpeta `calcite`, con el servidor, la biblioteca Wasmtime en la que se ejecutan los plugins WASM (`libwasmtime.so`, `wasmtime.dll` o `libwasmtime.dylib`), `LICENSE`, `NOTICE`, `THIRD_PARTY.txt` y un breve archivo léeme, y en Windows `start.cmd`. Mantén la biblioteca Wasmtime junto al servidor. Las compilaciones de 26.3 no ejecutan plugins WASM y vienen sin ella. Inicia el servidor en esa carpeta o cópialo a la carpeta donde quieras los archivos del servidor, y continúa en [Iniciarlo](#start-it).

La página de descarga también puede [configurar el servidor primero](/es/download#setup). Elige un ajuste preestablecido, como supervivencia con amigos o un mundo plano creativo, cambia lo que quieras, indica los jugadores que pueden entrar, y el archivo descargado vendrá con `server.properties`, `whitelist.json`, `ops.json`, `calcite.properties` y un `server-icon.png`, descomprimiéndose en una carpeta con el nombre del servidor. Todo se arma en tu navegador.

En Linux la compilación necesita:

- una versión de glibc al menos tan reciente como la indicada en las notas del lanzamiento;
- libcurl (`libcurl.so.4`) y los certificados CA del sistema. Calcite realiza sus peticiones HTTPS mediante libcurl: la descarga inicial de los datos de vanilla y los servidores de sesión de Mojang en modo online. Sin libcurl, el primer inicio falla con "there's no HTTP client on this system for the request; on Linux, install libcurl".

| Sistema | Instalación |
| --- | --- |
| Ubuntu 24.04 y posteriores, Debian 13 | `apt install libcurl4t64 ca-certificates` |
| Ubuntu 22.04, Debian 12 | `apt install libcurl4 ca-certificates` |
| Fedora, RHEL, Rocky, Alma | `dnf install libcurl ca-certificates` |
| Arch | `pacman -S curl ca-certificates` |

Las instalaciones de escritorio y la mayoría de las imágenes de servidor ya incluyen ambos paquetes. Las imágenes mínimas de contenedor como `ubuntu` y `debian` no: consulta [Docker](#docker).

En macOS (Apple Silicon), la compilación tiene firma ad hoc. Si descargaste el archivo con un navegador, quita su atributo de cuarentena antes de iniciarlo:

```sh
xattr -dr com.apple.quarantine calcite
```

## Qué necesitas para compilarlo {#what-you-need-to-build-it}

- Windows o Linux (x86-64 o ARM64), o macOS en Apple Silicon.
- [Calx](https://calxlang.com), con clang y lld de LLVM 18 o posterior (el instalador de Calx trae los suyos; en macOS también usa las Command Line Tools de Apple). [Instalar Calx](https://calxlang.com/guide/install/) explica cómo obtenerlos.
- Git.
- Minecraft: Java Edition, para conectarte.

## Instalar Calx {#install-calx}

En Windows, en PowerShell:

```powershell
irm https://calxlang.com/install.ps1 | iex
```

En Linux o macOS:

```sh
curl -fsSL https://calxlang.com/install.sh | sh
```

## Compilar Calcite {#build-calcite}

```sh
git clone https://github.com/ellipog/calcite
cd calcite
calx build --release src/calcite.calx -o server/calcite
```

En Windows, nómbralo `server/calcite.exe`. La compilación release es la que debes ejecutar: una compilación de depuración es muchas veces más lenta.

Para ver qué hace la compilación, añade `--verbose`, que muestra los comandos de clang y del enlazador, o `--timings`, que muestra cuánto tardó cada paso.

## Iniciarlo {#start-it}

Calcite lee y escribe sus archivos en la carpeta desde la que se inicia, igual que vanilla:

```sh
cd server
./calcite
```

En Windows, ejecuta `.\start.cmd` del archivo en vez de `calcite.exe`. Mantén ambos archivos juntos para que el script pueda restaurar el ejecutable tras una actualización interrumpida. Si tu servicio o panel requiere un ejecutable, inicia el script con `cmd.exe /c`. Para una instalación existente, copia el script de un archivo de Windows más reciente: el actualizador del servidor no lo instala.

En un servidor nuevo, `start.cmd` hace primero las preguntas del instalador, la del EULA incluida, y después lo inicia. Con argumentos, o sin teclado, como en un servicio o un panel, no pregunta nada. Si lo abres con doble clic, la ventana sigue abierta un minuto después de que el servidor se detenga, para que puedas leer el motivo.

Si se inicia de otra forma, la primera vez escribe `server.properties` con cada ajuste que tiene vanilla, con el valor predeterminado de vanilla salvo `white-list`, que está desactivado, y `eula.txt`, y se detiene, igual que vanilla. Para aceptar el [EULA de Minecraft](https://aka.ms/MinecraftEULA), establece `eula=true` en `eula.txt` e inícialo de nuevo. Entonces:

- escribe `calcite.properties` con los ajustes propios de Calcite ([Configuración](configuration.md));
- lee los datos de vanilla del jar del cliente de Minecraft: desde el juego instalado si el lanzador de Mojang, Prism Launcher o la app de Modrinth lo instalaron, o si no descargando de Mojang únicamente los 5.6 MB del jar que los contienen, verificados contra su hash fijado y guardados en `cache/`;
- escribe `banned-players.json`, `banned-ips.json`, `ops.json` y `whitelist.json`, todos vacíos;
- crea el mundo en `world/`, o en la carpeta que indique `level-name`, a partir de `level-seed` y `level-type`.

Cuando está listo, una terminal muestra su tarjeta, aquí en un inicio posterior:

```text
   calcite   Minecraft 26.4.1 · listo en 4.8 ms

  ›  Dirección  localhost:25565
  ›  Cuentas    verificadas con Mojang
  ›  Mundo      Default, 10 chunks de visión, 10 simulados
  ›  Jugadores  hasta 20
```

Un archivo o una tubería, que es como los paneles de alojamiento ejecutan un servidor, reciben en su lugar las líneas exactas de vanilla ([La consola](console.md)). El primer inicio crea la caché de arranque, `cache/boot.bin`, lo que toma cerca de una décima de segundo más, o medio segundo con la descarga. Los inicios posteriores la leen y quedan escuchando en menos de una décima de segundo.

## Permitir la entrada de jugadores {#let-players-in}

La whitelist está desactivada por defecto (`white-list=false`), así que cualquiera puede entrar de inmediato. Para limitar el servidor a jugadores concretos:

- ejecuta `whitelist on` y `whitelist add <nombre>` en la consola del servidor (y `op <nombre>` para dar permisos de operador);
- indica los jugadores al [configurarlo en la página de descarga](/es/download#setup), que consulta cada nombre con Mojang y escribe `whitelist.json`, y `ops.json` para los que marques como op; o
- pon `white-list=true` en `server.properties` y añade cada jugador a `whitelist.json`, igual que lo escribe vanilla:

  ```json
  [{ "uuid": "069a79f4-44e9-4726-a5be-fca90e38aaf5", "name": "Notch" }]
  ```

Los comandos de consola guardan las listas al instante; si editas `whitelist.json` a mano, ejecuta `whitelist reload` o reinicia el servidor. Los operadores se añaden a `ops.json` de la misma manera, con un campo `level`; `pregen` requiere nivel 4 o la consola.

[Servidor de Minecraft para jugar con amigos](friends.md) trata los demás equipos de casa y los amigos por internet.

## Conectarse {#join}

En Minecraft, abre Multijugador, Añadir servidor, e introduce `localhost`, o la dirección de la máquina desde otro equipo. Calcite escucha en el puerto 25565 a menos que `server-port` indique otro.

Para detener el servidor, escribe `stop` en su consola o pulsa Ctrl+C. SIGTERM, que envían `docker stop`, `systemctl stop` y `kill`, además de SIGINT y SIGHUP, lo detienen de la misma forma: guarda el mundo y los jugadores, y termina con código de salida 0. Otra señal mientras se detiene no cambia nada, de modo que el guardado siempre termina.

## Docker {#docker}

Calcite tiene su propia imagen, `ghcr.io/ellipog/calcite`, y eggs para Pterodactyl y Pelican: consulta [Servidor de Minecraft en Docker](docker.md) y [Egg para Pterodactyl y Pelican](pterodactyl.md). Para construir tu propia imagen sobre otra base:

Una imagen mínima necesita añadir libcurl y los certificados CA. Este `Dockerfile` ejecuta la nightly más reciente con sus archivos en `/data`, o la última versión estable si pones `release/` delante del nombre del archivo, eligiendo `calcite-linux-x64.tar.gz` o `calcite-linux-arm64.tar.gz` según `TARGETARCH` de Docker, de modo que el mismo archivo sirve para compilar en x86-64 y ARM64:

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

El primer inicio se detiene en el EULA, como en cualquier sistema: pon `eula=true` en `data/eula.txt` y vuelve a iniciar el contenedor. `docker stop` envía SIGTERM y espera 10 segundos por defecto antes de matar el servidor. Un mundo grande puede tardar más en guardarse, por lo que `--stop-timeout` le da un minuto.

## Siguiente {#next}

- [Configuración](configuration.md): qué puedes ajustar y cómo.
- [Cómo pregenerar chunks](../pregen.md): genera los chunks de un mundo antes de que alguien camine por ahí.
- [Detrás de un proxy](proxies.md): ejecútalo detrás de Velocity.
- [Pasar de vanilla o Paper a Calcite](vanilla.md): trae un mundo que ya tienes.
- [Servidor de Minecraft en Docker](docker.md): la imagen, Docker Compose y los ajustes.
- [Egg para Pterodactyl y Pelican](pterodactyl.md): ejecútalo en un panel de alojamiento.
