---
title: Varios servidores en un mismo puerto
description: Ten un lobby y otros servidores de Minecraft en un solo Calcite con network.toml. Perfiles, servidores que se detienen cuando están vacíos, un menú de servidores, la consola y qué hacer si algo falla.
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
4. Entra con la dirección del ordenador. Estás en `lobby`. Escribe `/server survival`, o pulsa Esc y elige **Servidores**.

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
| `[menu]` | Qué aspecto tiene el menú de los servidores, que los jugadores abren desde Esc |
| `[defaults]` | Ajustes para todos los servidores |
| `[profiles.NAME]` | Ajustes para los servidores que los pidan. El nombre lo eliges tú, y cualquier número de servidores puede usar el mismo perfil |
| `[servers.ID]` | Un servidor. El ID es el nombre de su carpeta y lo que los jugadores escriben después de `/server` |

Un ajuste del servidor tiene prioridad sobre el de su perfil, y el del perfil sobre `[defaults]`. Cada ajuste se decide por separado, así que un servidor puede cambiar uno de los de su perfil y conservar el resto.

Un ID tiene de 1 a 32 caracteres entre `a-z`, `0-9`, `_` y `-`, y no puede ser `network`.

## Un ejemplo {#an-example}

```toml
entry = "lobby"
motd = "Nuestra red"
icon = "icon.png"

[menu]
icon = "compass"
button = "Cambiar de servidor"
title = "¿Adónde vamos?"

[defaults]
view-distance = 10

[profiles.hub]
idle = true
tick-rate = 10
gamemode = "adventure"
difficulty = "peaceful"
menu-icon = "nether_star"
rules = { pvp = false, fall_damage = false }

[servers.lobby]
name = "Lobby"
profile = "hub"

[servers.lobby2]
name = "Segundo lobby"
profile = "hub"
max-players = 50
menu = false

[servers.survival]
name = "Supervivencia"
difficulty = "hard"
menu-icon = "iron_sword"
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
| `menu` | `false` deja el servidor fuera del menú. Con `/server` se sigue pudiendo ir |
| `menu-icon` | El [icono](#icons) que va delante del nombre del servidor en el menú. Ninguno por defecto |

Estos son para un solo servidor:

| Ajuste | Qué hace |
| --- | --- |
| `name` | Lo que ven los jugadores. El ID por defecto |
| `profile` | El perfil que usa |

`server-port`, `server-ip` y `online-mode` son de la red, así que un servidor no puede tener los suyos. Tampoco puede tener `velocity-forwarding`, `velocity-secret`, `crash-guard`, `crash-keep-players` ni `record-inputs`.

## El menú {#the-menu}

Los jugadores lo abren desde Esc. Tiene un botón para cada servidor menos para el que están. Estos ajustes van en `[menu]`, y puedes omitir cualquiera:

| Ajuste | Qué hace |
| --- | --- |
| `button` | El texto del botón en la pantalla de Esc |
| `title` | El texto en la parte superior del menú |
| `icon` | El [icono](#icons) que va delante de los dos textos |

Sin `button` o `title`, los jugadores ven **Servidores** en su propio idioma. Un texto que escribas tú es igual para todos.

Si hay otros botones de este tipo en la pantalla de Esc, de un paquete de datos o de `bug-report-link`, el juego muestra un solo botón que abre una lista con todos.

### Iconos {#icons}

Un icono es tan alto como el texto que tiene al lado. Es una de las imágenes del propio juego, así que los jugadores no descargan nada. Tanto `icon` en `[menu]` como `menu-icon` aceptan:

| Tú escribes | Los jugadores ven |
| --- | --- |
| `"iron_sword"` | Un objeto, por su nombre en comandos como `/give` |
| `"block/grass_block_side"` | Una cara de un bloque, por el nombre de su imagen |
| `"player:Notch"` | La cabeza de un jugador |
| `""` | Ningún icono, para un servidor cuyo perfil tiene uno |

- **La mayoría de los bloques no tienen una imagen plana**, solo la 3D del inventario. Calcite lo avisa al iniciarse, y puedes usar en su lugar una de las caras del bloque.
- **Los nombres que siguen a `block/` o `item/` no se comprueban**, porque solo el juego tiene las imágenes. Si ves un cuadrado morado y negro, el nombre está mal.

El `icon` del principio del archivo es otra cosa: tu propia imagen en la lista de servidores.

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

- **Cambiar de servidor.** Escriben `/server survival` o abren el menú desde Esc. `/server` a secas dice dónde están y qué servidores hay.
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
| `stop` | Lo detiene todo |

Para hacerte operador en `survival`, escribe `use survival` y después `op TuNombre`.

`update` y `upgrade` sustituyen el programa que usan todos los servidores, pero solo reinician el servidor en el que los escribes. Después, escribe `stop` y vuelve a iniciar la red para que toda ella use el nuevo.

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
| `stone is a block, which has no flat picture` | Usa una de sus caras, como `block/stone`, o un objeto |
