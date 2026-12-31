---
title: Varios servidores en un mismo puerto
description: Ten un lobby y otros servidores de Minecraft en un solo Calcite con network.toml. Perfiles, servidores que se detienen cuando están vacíos, cómo cambian de servidor los jugadores, la consola y qué hacer si algo falla.
---

# Varios servidores en un mismo puerto

Un solo Calcite puede tener varios servidores detrás de un mismo puerto, como un lobby y un mundo de supervivencia. Los nombras en un archivo, `network.toml`, y un solo comando los inicia todos. Los jugadores pasan de uno a otro sin desconectarse, y no necesitan mods ni un proxy.

Funciona en Linux y macOS.

## Crear una red {#make-a-network}

1. Pon el programa `calcite` en una carpeta nueva y vacía.
2. Junto a él, crea un archivo llamado `network.toml`:

   ```toml
   entry = "lobby"

   [servers.lobby]
   [servers.survival]
   ```

3. Inícialo con `./calcite nogui`. La primera vez se detiene y te pide que aceptes el EULA de Minecraft: léelo, pon `eula=true` en `eula.txt` y vuelve a iniciarlo.
4. Entra con la dirección del ordenador. Estás en `lobby`. A `survival` lleva a los jugadores [un plugin](#let-players-change-server).

Cada servidor tiene su propia carpeta, con su mundo, sus jugadores y sus ajustes:

```text
calcite
eula.txt
network.toml
servers/
  lobby/
  survival/
```

Si ya tienes un servidor, mueve sus archivos a `servers/survival/`, o al nombre que le des.

## Cómo funciona el archivo {#how-the-file-works}

| Parte | Para qué sirve |
| --- | --- |
| El principio del archivo | La red en sí: el puerto, quién recibe a los jugadores nuevos, qué muestra la lista de servidores |
| `[defaults]` | Ajustes para todos los servidores |
| `[profiles.NAME]` | Ajustes para los servidores que los pidan. El nombre lo eliges tú, y cualquier número de servidores puede usar el mismo perfil |
| `[servers.ID]` | Un servidor. El ID es el nombre de su carpeta y el que usan los comandos y los plugins |

Un ajuste del servidor tiene prioridad sobre el de su perfil, y el del perfil sobre `[defaults]`. Cada ajuste se decide por separado, así que un servidor puede cambiar uno de los de su perfil y conservar el resto.

Un ID tiene de 1 a 32 caracteres entre `a-z`, `0-9`, `_` y `-`, y no puede ser `network`.

## Un ejemplo {#an-example}

```toml
entry = "lobby"
motd = "Nuestra red"
icon = "icon.png"

[defaults]
view-distance = 10

[profiles.hub]
idle = true
tick-rate = 10
gamemode = "adventure"
difficulty = "peaceful"
rules = { pvp = false, fall_damage = false }

[servers.lobby]
name = "Lobby"
profile = "hub"

[servers.lobby2]
name = "Segundo lobby"
profile = "hub"
max-players = 50

[servers.survival]
name = "Supervivencia"
difficulty = "hard"
rules = { keep_inventory = true }
deep-sleep = true
deep-sleep-after-seconds = 300
```

## Los ajustes de la red {#the-networks-settings}

Van al principio del archivo, antes de la primera línea entre `[corchetes]`.

| Ajuste | Qué hace |
| --- | --- |
| `entry` | El servidor de entrada: recibe a los jugadores nuevos y a los que otro servidor echa. Es obligatorio indicarlo |
| `port` | El puerto por el que entran los jugadores. 25565 por defecto |
| `ip` | La dirección en la que escucha. Todas por defecto |
| `online-mode` | Verifica las cuentas de los jugadores con Mojang, para todos los servidores. Activado por defecto |
| `motd` | El texto de la lista de servidores. Por defecto, el `motd` del servidor de entrada |
| `icon` | La imagen de la lista de servidores, un PNG de 64 × 64 píxeles, con su ruta desde `network.toml`. Por defecto, el `server-icon.png` del servidor de entrada |

## Los ajustes de un servidor {#a-servers-settings}

Estos funcionan en `[defaults]`, en un perfil y en un servidor:

| Ajuste | Qué hace |
| --- | --- |
| Cualquiera de `server.properties` | Como `gamemode`, `difficulty`, `max-players` o `level-seed`, con el mismo nombre. Consulta [la lista](configuration.md#serverproperties) |
| Cualquiera de `calcite.properties` | Como `heartbeat` o `hide-ores`, con el mismo nombre. Consulta [el archivo](configuration.md#calciteproperties) |
| `rules` | Reglas del juego, como en `rules = { keep_inventory = true, random_tick_speed = 3 }` |
| `idle` | `true` detiene el mundo, igual que `/tick freeze`: los mobs, el crecimiento, la hora y el clima se paran. Los jugadores pueden seguir moviéndose, chateando y usando comandos |
| `tick-rate` | Cuántos ticks por segundo ejecuta el servidor, de 1 a 10000. 20 por defecto |

Estos son para un solo servidor:

| Ajuste | Qué hace |
| --- | --- |
| `name` | Lo que ven los jugadores. El ID por defecto |
| `profile` | El perfil que usa |

`server-port`, `server-ip` y `online-mode` son de la red, así que un servidor no puede tener los suyos. Tampoco puede tener `velocity-forwarding`, `velocity-secret`, `crash-guard`, `crash-keep-players` ni `record-inputs`.

## Dejar que los jugadores cambien de servidor {#let-players-change-server}

Un plugin lleva a los jugadores de un servidor a otro. El [ejemplo Servers](../../plugins/samples/README.md#servers) tiene una lista y un comando para ello. Compílalo, ponlo en una carpeta `plugins` junto a `network.toml` y vuelve a iniciar la red:

```text
network.toml
plugins/
  servers.toml
  servers.so
  servers/
    config.toml
servers/
```

En macOS el programa se llama `servers.dylib`.

| Qué hacen los jugadores | Qué pasa |
| --- | --- |
| Pulsar Esc y elegir **Servidores** | Muestra los demás servidores. Al elegir uno, van allí |
| Escribir `/server` | Muestra la misma lista |
| Escribir `/server survival` | Los lleva a `survival` |

Sus ajustes van en `plugins/servers/config.toml`:

```toml
button = "Cambiar de servidor"
title = "¿Adónde vas?"
icon = "compass"
icons = ["lobby=nether_star", "survival=iron_sword"]
hidden = ["lobby2"]
```

`button` es el texto de la pantalla de Esc, `title` el que va sobre la lista, e `icon` acompaña a los dos. Un icono es un objeto, una cara de un bloque como `block/grass_block_side` o la cabeza de un jugador como `player:Notch`. `hidden` deja servidores fuera de la lista, y `/server` sigue llevando a esos.

Para escribir tu propio plugin, consulta `player_change_server` en [Jugadores](../plugins/players.md).

## Plugins para todos los servidores {#plugins-for-every-server}

Lo que hay en la carpeta `plugins` junto a `network.toml` es para todos los servidores. Calcite lo copia en la carpeta `plugins` de cada servidor cuando se inicia la red.

- **Un plugin para un solo servidor** va en `servers/ID/plugins/`. Un servidor que tiene su propia copia de un plugin conserva esa, con sus ajustes.
- **Un cambio** en un plugin o en sus ajustes en la carpeta compartida llega a todos los servidores en el siguiente inicio. Si la copia de un servidor también se había cambiado, se conserva junto a la nueva como `config.toml.old`.
- **Al quitar un plugin** de la carpeta compartida, desaparece de todos los servidores en el siguiente inicio. Lo que guardó se queda.
- **Lo que guarda un plugin**, como los hogares de los jugadores, es de cada servidor.
- **El `capabilities.toml`** de la carpeta compartida es para los servidores que no tienen uno propio. No se combinan, así que un `deny` nuevo en el compartido no llega a un servidor que tiene el suyo. Añádelo también allí.

## Configuraciones habituales {#common-setups}

### Un lobby que consume poco {#a-lobby-that-costs-little}

`idle` detiene el mundo, y con `tick-rate` y `simulation-distance` más bajos hay menos que hacer:

```toml
[profiles.hub]
idle = true
tick-rate = 10
view-distance = 6
simulation-distance = 3
gamemode = "adventure"
spawn-protection = 0

[servers.lobby]
profile = "hub"
```

### Servidores que se detienen cuando están vacíos {#servers-that-stop-while-empty}

Con `deep-sleep`, un servidor que lleva un rato vacío guarda, se detiene y libera su memoria:

```toml
[servers.survival]
deep-sleep = true
deep-sleep-after-seconds = 300
```

Vuelve a arrancar cuando un jugador quiere ir a él. Se le avisa de que está arrancando, y sigue jugando donde está hasta que esté listo. El servidor de entrada siempre arranca con la red. RCON, el query y el servidor de gestión mantienen despierto un servidor. Consulta [Suspensión profunda](../hosting.md#deep-sleep).

### Tu propio mundo {#your-own-world}

Detén la red y pon el mundo en `servers/ID/world/`, con su `level.dat` directamente dentro de `world`. Sin un `level.dat`, Calcite crea ahí un mundo nuevo. [Pasar de vanilla o Paper a Calcite](vanilla.md) explica más sobre los mundos de otros servidores.

### RCON en más de un servidor {#rcon-on-more-than-one-server}

Cada uno necesita su propio puerto:

```toml
[defaults]
enable-rcon = true
rcon.password = "elige una larga"

[servers.lobby]
rcon.port = 25575

[servers.survival]
rcon.port = 25576
```

## Qué ven los jugadores {#what-players-see}

- **Cambiar de servidor.** Usan [un plugin](#let-players-change-server) y ven un momento la pantalla de carga del juego. Si el otro servidor está lleno o no los deja entrar, se quedan donde están y se les dice por qué.
- **Volver al servidor de entrada.** Un jugador al que expulsan o vetan de un servidor, o cuyo servidor se detiene o se cierra por un fallo, pasa al servidor de entrada y se le dice por qué. Si lo expulsan del de entrada, se desconecta.
- **La lista de servidores.** Muestra los jugadores de todos los servidores y, como máximo, la suma de los `max-players` de todos.
- **Una sola sesión por cuenta.** Si un jugador vuelve a entrar con la misma cuenta, se cierra su primera conexión, esté en el servidor que esté.

Los servidores no comparten nada más: los inventarios, los operadores, los vetos y las whitelists son de cada servidor.

## La consola {#the-console}

Cada línea empieza con el servidor del que viene, como `[survival]`. Lo que escribes va a la red hasta que eliges un servidor.

| Comando | Qué hace |
| --- | --- |
| `servers` | Lista los servidores y dice cómo está cada uno |
| `use survival` | Desde ese momento envía a `survival` lo que escribes |
| `use network` | Vuelve a la red |
| `start survival`, `stop survival` | Inicia o detiene un servidor. El que detienes sigue detenido hasta que lo inicies |
| `restart survival`, `restart` | Reinicia un servidor, o todos de uno en uno. Los jugadores siguen en él |
| `update` | Instala la versión más reciente de Calcite. Primero la usa un servidor y luego se reinician también los demás, uno tras otro. Los jugadores siguen en ellos |
| `stop` | Lo detiene todo |

Para hacerte operador en `survival`, escribe `use survival` y después `op TuNombre`.

`update` hace lo mismo si lo escribes en un servidor o como `/update` en el juego. Si la nueva compilación no arranca, los demás servidores siguen con la que tienen. La red en sí, que mantiene el puerto, pasa a la nueva compilación en último lugar, y nadie se desconecta. El resto, como `update check` y `update rollback`, está en [Actualizaciones y cambios de versión](configuration.md#updates-and-upgrades).

`upgrade`, que pasa a una versión más nueva de Minecraft, y `update --plugins` son para un solo servidor, así que elígelo antes con `use`. `upgrade` también cambia el programa para todos: haz antes una copia de seguridad de los demás servidores y, después, detén la red con `stop` e iníciala de nuevo.

## Cambiar el archivo {#changing-the-file}

Calcite lee `network.toml` cuando arranca la red, así que escribe `stop` y vuelve a iniciarla. `restart` no lo lee.

- **Quitar un ajuste** del archivo no lo deshace: el servidor conserva el último valor. En su lugar, escribe el valor que quieras.
- **Quitar un servidor** del archivo nunca borra su carpeta.

## Cuando no arranca {#when-it-doesnt-start}

Calcite comprueba primero todo el archivo. Si algo está mal, no cambia nada, no inicia nada y enumera todos los errores, con el lugar donde está cada uno:

```text
network.toml: servers.lobby.idel: there's no such setting here.
```

| Mensaje | Qué hacer |
| --- | --- |
| `there's no such setting here` | Revisa cómo está escrito. La línea sigue con los que hay |
| `it's a game rule. Put it in rules` | Escríbela como `rules = { pvp = false }` |
| `it's the network's` | Muévelo al principio del archivo, con el nombre que indica |
| `there's no [servers.lobby]` | `entry` nombra un servidor que no está en el archivo |
| `port 25575 is lobby's rcon.port already` | Da a cada servidor su propio puerto |
| `icon.png has to be a PNG of 64 by 64 pixels` | Cambia el tamaño de la imagen o guárdala como PNG |
