<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/logo/calcite-banner-dark.png">
    <img alt="Calcite" src="../../assets/logo/calcite-banner.png" width="100%">
  </picture>
</p>

Calcite es un servidor para Minecraft: Java Edition 26.4.1 con paridad completa con vanilla, escrito desde cero en [Calx](https://calxlang.com). Los jugadores entran con el juego normal, y se juega como el servidor de Mojang mientras lee y escribe los mismos mundos, datapacks y `server.properties`.

[Descargar](https://calcitemc.com/es/download) · [Documentación](https://calcitemc.com/es/docs) · [Plugins](https://calcitemc.com/es/plugins) · [Estadísticas](https://calcitemc.com/es/github) · [Discord](https://calcitemc.com/discord)

[English](../../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · Español · [Português](README.pt-BR.md) · [Norsk](README.nb.md) · [Svenska](README.sv.md) · [Deutsch](README.de.md) · [Polski](README.pl.md) · [Русский](README.ru.md)

## Características

- **Supervivencia:** criaturas, combate, redstone, cultivos, comercio, encantamientos, invasiones, el Nether, el End y los jefes, como en vanilla.
- **Mundos:** el mismo terreno que vanilla con la misma semilla. Un mundo puede [pasar de vanilla a Calcite y volver](https://calcitemc.com/es/docs/vanilla#moving-a-world). Haz antes una copia de seguridad.
- **Comandos y datapacks:** los comandos de vanilla, y datapacks con funciones, recetas, tablas de botín y generación de mundo.
- **Cuentas y chat:** modo online con cuentas de Mojang, chat firmado y proxies Velocity.
- **Reinicios:** los jugadores siguen conectados mientras el servidor se reinicia o cambia a una compilación nueva, en Linux y macOS.
- **Fallos:** el servidor vuelve a arrancar solo, y los jugadores están de nuevo en el mundo [alrededor de un segundo después](https://calcitemc.com/es/docs/hosting#what-a-crash-costs-a-player) sin tener que volver a entrar, en Linux y macOS.
- **Plugins:** plugins nativos y plugins de WebAssembly en un entorno aislado, mediante la API propia de Calcite. Pueden añadir bloques, objetos y mundos, y [sustituir el terreno, la IA de los mobs, el combate y más](es/docs/plugins/providers.md). Se pueden recargar con el servidor en marcha, y uno hecho para Calcite 1.0 sigue funcionando en todas las versiones 1.x.
- **Alojamiento:** compilaciones para Windows, Linux y macOS, una imagen de Docker, eggs para Pterodactyl y Pelican, pregeneración de chunks y un profiler.

## Límites

- **Un solo hilo ejecuta el tick de todas las entidades**, como en vanilla. Generar, iluminar, cargar y guardar chunks, y codificar y comprimir paquetes, se hace en otros hilos. Con tres procesadores o más, también la aparición natural, los ticks aleatorios, la lluvia y la nieve, si los jugadores están lejos unos de otros. Con [`parallel-regions=false`](https://calcitemc.com/es/docs/configuration#multithreading), eso también se hace en un solo hilo.
- **Los plugins y mods de otros servidores no funcionan en Calcite tal como están.** Eso incluye los plugins de Bukkit, Spigot y Paper, y los mods de Fabric, Forge y NeoForge. Se está creando un [conversor](../../tools/jar2calcite.calx) para plugins de Bukkit y Paper. Todavía funcionan pocos plugins con él, y con `--inspect` dice qué le falta a cada uno.
- **En Windows**, un reinicio obliga a todos los jugadores a volver a conectarse, y un servidor que falla se queda parado hasta que lo vuelves a iniciar.

## Pon en marcha un servidor

Un solo comando descarga la nightly más reciente, la comprueba y la configura con unas pocas preguntas en inglés, la del EULA de Minecraft incluida.

En Windows, en PowerShell:

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

En Linux:

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

El instalador usa las nightlies si no eliges las versiones estables. Una nightly se compila cada noche con los cambios más recientes. Una versión estable es para ti si prefieres una compilación que lleva un tiempo recibiendo solo correcciones a tener las últimas novedades. Instálala con el primero de estos comandos en Windows o con el segundo en Linux:

```powershell
irm https://calcitemc.com/install-stable.ps1 | iex
```

```sh
curl -fsSL https://calcitemc.com/install-stable.sh | sh
```

Más adelante puedes [cambiar de una a otra](https://calcitemc.com/es/docs/start#nightlies-and-stable-releases).

[Servidor de Minecraft para jugar con amigos](es/docs/guide/friends.md) explica cómo entran los demás. Los pasos siguientes hacen lo mismo a mano.

En estos comandos, `eula=true` significa que aceptas el [EULA de Minecraft](https://aka.ms/MinecraftEULA).

**Linux y macOS**

```sh
curl -fsSL https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz | tar -xz
cd calcite
echo "eula=true" > eula.txt
./calcite
```

En Linux ARM64 el archivo es `calcite-linux-arm64.tar.gz`, y en un Mac con Apple Silicon, `calcite-macos-arm64.tar.gz`. En un sistema Linux mínimo puede que antes tengas que instalar [libcurl y los certificados CA](https://calcitemc.com/es/docs/start#download-a-nightly).

**Windows** (PowerShell)

```powershell
curl.exe -LO https://calcitemc.com/download/archive/calcite-windows-x64.zip
Expand-Archive calcite-windows-x64.zip .
cd calcite
Set-Content eula.txt "eula=true"
.\start.cmd
```

**Docker**

```sh
docker run -d -it --name calcite -p 25565:25565 \
  -v calcite-data:/data -e EULA=true --stop-timeout 60 \
  ghcr.io/ellipog/calcite:nightly
```

Estos comandos descargan la nightly más reciente. Para la última versión estable, descarga desde `https://calcitemc.com/download/archive/release/` en lugar de `https://calcitemc.com/download/archive/`, o usa la imagen de Docker `ghcr.io/ellipog/calcite:latest`.

La primera vez, el servidor descarga de Mojang unos pocos megabytes de datos del juego y crea un mundo nuevo. Cuando está listo muestra esto, y puedes entrar en `localhost`:

```text
   calcite   Minecraft 26.4.1 · listo en 1567.1 ms

  ›  Dirección  localhost:25565
  ›  Cuentas    verificadas con Mojang
  ›  Mundo      Default, 10 chunks de visión, 10 simulados
  ›  Jugadores  hasta 20
```

La [página de descargas](https://calcitemc.com/es/download) tiene todas las compilaciones, incluida una para procesadores sin AVX2, y puede incluir en el archivo tus ajustes, tu lista blanca y tus operadores. [Primeros pasos](es/docs/guide/start.md) explica cada paso y cómo compilar Calcite desde el código fuente.

Una vez por hora, el servidor avisa a calcitemc.com de que está en marcha, con [un ID aleatorio y nada más](https://calcitemc.com/es/docs/configuration#heartbeat). Se desactiva con `heartbeat=false` en `calcite.properties`.

## Benchmarks

<p>
  <picture>
    <source media="(min-width: 700px) and (prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-dark.png">
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-phone-dark.png">
    <source media="(max-width: 699px)" srcset="../../assets/readme/worldgen-phone.png">
    <img alt="Gráfico de barras de los chunks del terreno de vanilla generados por segundo con 32 hilos. Los números están en la tabla de abajo." src="../../assets/readme/worldgen.png" width="100%">
  </picture>
</p>

Chunks del terreno de vanilla generados por segundo, según el número de hilos:

<!-- worldgen: written by `bun run readme` in site/ from bench/results -->

| Servidor | 1 hilo | 8 hilos | 32 hilos |
| --- | ---: | ---: | ---: |
| **Calcite** | **599** | **3721** | **5539** |
| Pumpkin | 129 | 519 | 1346 |
| C2ME | 83 | 665 | 1265 |
| Paper | 90 | 668 | 797 |
| Vanilla | 63 | 230 | 253 |

<!-- /worldgen -->

Medido en un i9-13900K con Linux, la mediana de 3 pasadas. Calcite usó Minecraft 26.4.1, Pumpkin 26.4 y los demás 26.3. Con 1 y 8 hilos, todo el proceso de Pumpkin está limitado a esa cantidad de hilos, mientras que en los demás solo lo están los hilos que generan.

Más mediciones de la misma máquina:

| Medición | Resultado |
| --- | --- |
| El cliente de Mojang entra en un mundo nuevo con distancia de renderizado 32 (Minecraft 26.4) | Tiene los 3725 chunks a los 3,2 s |
| Ese cliente vuela a 269 bloques por segundo, 25 veces la velocidad normal | Tiene de media el 98,4 % de los chunks a la vista, y nunca menos del 93,6 % |
| Memoria del servidor sin nadie conectado, con ese jugador quieto y, como máximo, mientras vuela | 176 MiB, 791 MiB y 1365 MiB |
| Iluminar terreno, frente al motor de luz de vanilla (Minecraft 26.4.1) | 4,6 veces más rápido, con la misma luz |

Todavía no se ha comparado con otros servidores cuánto tarda un tick. [La página de benchmarks](../../bench/README.md) tiene todos los resultados y explica cómo ejecutar cada uno.

## Plugins

Un plugin se escribe en Calx, y el mismo código se compila como biblioteca nativa o como módulo de WebAssembly que se ejecuta en un entorno aislado. Este cambia el mensaje que aparece cuando entra un jugador:

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    let message = try Text.plain("{name} is here").component(ctx)
    try ctx.event_set_field(String("message"), message)
}
```

Empieza por [tu primer plugin](es/docs/plugins/first-plugin.md), o lee los [plugins de ejemplo](es/plugins/samples/README.md).

## Cómo se comprueba frente a vanilla

El [banco de pruebas](../../rig/README.md) da a vanilla y a Calcite la misma entrada y compara bit a bit lo que sale: terreno, luz, paquetes, criaturas, redstone, fluidos, combate, objetos, datapacks y comandos en más de mil sesiones de juego y suites de comprobación. Cada pull request ejecuta las partes a las que podría afectar.

Calcite tiene paridad completa con vanilla en todo lo que un jugador, una granja o un datapack pueda notar. Ninguna de las diferencias deliberadas cambia la redstone, el combate ni la IA de los mobs; cada punto en el que se diferencia a propósito, como errores y exploits corregidos, está [en una lista](../../rig/differences/README.md), y cualquier otra diferencia es un error.

## Documentación

**Lleva un servidor:** [Primeros pasos](es/docs/guide/start.md) · [Servidor de Minecraft para jugar con amigos](es/docs/guide/friends.md) · [Pasar de vanilla o Paper a Calcite](es/docs/guide/vanilla.md) · [Configuración](es/docs/guide/configuration.md) · [Servidor de Minecraft en Docker](es/docs/guide/docker.md) · [Egg para Pterodactyl y Pelican](es/docs/guide/pterodactyl.md) · [Reinicios, fallos y alojamiento](es/docs/hosting.md) · [Cómo quitar el lag del servidor](es/docs/guide/lag.md) · [Analizar el lag del servidor](es/docs/guide/profiling.md) · [Cómo pregenerar chunks](es/docs/pregen.md) · [Detrás de un proxy](es/docs/guide/proxies.md) · [La consola](es/docs/guide/console.md) · [Grabación y reproducción](es/docs/guide/recording.md) · [Mapas de mundos y generadores](es/docs/guide/maps.md)

**Escribe plugins:** [Tu primer plugin](es/docs/plugins/first-plugin.md) · [API de plugins, con todas las guías](es/plugins/api/HOST_API.md) · [Referencia de la API](es/docs/plugins/api/README.md) · [Empaquetado](es/docs/plugins/packaging.md) · [WebAssembly](es/docs/plugins/wasm.md) · [Pruebas](es/docs/plugins/testing.md) · [Ejemplos](es/plugins/samples/README.md)

**Trabaja en Calcite** (en inglés): [Contribuir](../../CONTRIBUTING.md) · [Código fuente](../../src/README.md) · [Banco de pruebas](../../rig/README.md) · [Benchmarks](../../bench/README.md) · [Generador de datos](../../oracle/datagen/README.md) · [Sitio web](../../site/README.md) · [Plan de desarrollo](../PLAN.md) · [Registro de decisiones](../decisions.md)

## Ayuda y contribuciones

Avisa de errores y pide funciones en las [issues de GitHub](https://github.com/ellipog/calcite/issues), y haz preguntas en [Discord](https://calcitemc.com/discord). [CONTRIBUTING](../../CONTRIBUTING.md) explica cómo enviar un cambio. Los números como CAL-163 y CLX-580 de la documentación y los commits son números de tarea internos.

## Licencia

Calcite es código abierto bajo la [Licencia MIT](../../LICENSE), y [NOTICE](../../NOTICE) enumera lo que tiene otras licencias. Un plugin puede tener cualquier licencia.

Calcite no contiene código ni recursos de Mojang. Lee los datos de vanilla del JAR del cliente de Mojang, ya sea de una copia instalada del juego o descargando solo esa parte del JAR.

No es un producto oficial de Minecraft. No está aprobado ni asociado con Mojang o Microsoft.
