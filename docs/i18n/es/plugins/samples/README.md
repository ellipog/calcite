---
title: Complementos de ejemplo
description: Hogares, Filtro de chat, Solicitudes de teletransporte, Corazón de zombi, Suministros aéreos y Keeper compilan con el SDK de plugins.
---

# Complementos de ejemplo

Estos seis plugins se compilan como bibliotecas nativas o como WebAssembly con el SDK de plugins. Calcite prueba ambas versiones en un servidor de pruebas. La [API del host para plugins](../api/HOST_API.md) y sus guías explican los atributos y las llamadas que usan.

| Complemento | Qué pone a prueba | Archivo |
| --- | --- | --- |
| Hogares | Comandos, datos persistentes por jugador, teletransporte | [`homes/homes.calx`](../../../../../plugins/samples/homes/homes.calx) |
| Filtro de chat | Eventos que pueden cancelar o modificar lo que ocurre, manejo de cadenas | [`chatfilter/chatfilter.calx`](../../../../../plugins/samples/chatfilter/chatfilter.calx) |
| Corazón de zombi (botín de mob personalizado) | Eventos de entidades y botín, creación de un objeto | [`zombieheart/zombieheart.calx`](../../../../../plugins/samples/zombieheart/zombieheart.calx) |
| Solicitudes de teletransporte (teletransporte entre regiones) | Mensajes entre instancias de región, traspaso de un jugador a otra región | [`tpa/tpa.calx`](../../../../../plugins/samples/tpa/tpa.calx) |
| Suministros aéreos (evento temporal del mundo) | Planificador, instancia global, difusión a todas las regiones | [`supplydrop/supplydrop.calx`](../../../../../plugins/samples/supplydrop/supplydrop.calx) |
| Keeper (protección, registro y edición) | Zonas protegidas, registro de cambios, ediciones del mundo en cola y cómo deshacerlas | [`keeper/keeper.calx`](../../../../../plugins/samples/keeper/keeper.calx) |

Por defecto, un plugin recibe las capacidades que solicita su manifiesto. Cuando un ejemplo de abajo necesita una concesión, es solo con `require-trusted-plugins=true`. Consulta [Capacidades y presupuestos](../../docs/plugins/capabilities-and-budgets.md).

Hogares compila con el SDK, con su manifiesto en [`homes/homes.toml`](../../../../../plugins/samples/homes/homes.toml) y su paquete en [`homes/calx.toml`](../../../../../plugins/samples/homes/calx.toml).

Filtro de chat usa [`chatfilter/chatfilter.toml`](../../../../../plugins/samples/chatfilter/chatfilter.toml) y [`chatfilter/calx.toml`](../../../../../plugins/samples/chatfilter/calx.toml). Desde `chatfilter/`, ejecuta `calx build --plugin chatfilter.calx` o `calx build --target wasm32 chatfilter.calx`. Instala el binario junto a `chatfilter.toml` y configura `words`, `action` (`mask`, `block` o `strike`), `strikes_to_mute` y `mute_minutes` en `plugins/chatfilter/config.toml`. Por defecto, la lista de palabras está vacía. La máscara cambia lo que ven los destinatarios, no el texto firmado que reciben. Los operadores pueden usar `/chatfilter mute <player> [minutes]` y `/chatfilter unmute <player>`.

## Solicitudes de teletransporte {#teleport-requests}

`/tpa <jugador>` solicita teletransportarse hasta otro jugador. El destinatario puede pulsar Aceptar o Rechazar, o usar `/tpaccept [jugador]` y `/tpdeny [jugador]`. Sin nombre, se usa la solicitud pendiente más reciente. Los tres comandos usan `tpa.use`. Las solicitudes caducan tras `expire_ticks` (1200 ticks del servidor, unos 60 segundos, por defecto). El teletransporte usa la posición más reciente del destinatario al entregarse la aceptación. Si cualquiera de los jugadores se ha desconectado, no se realiza.

[Manifiesto](../../../../../plugins/samples/tpa/tpa.toml) · [`calx.toml`](../../../../../plugins/samples/tpa/calx.toml)

Corazón de zombi añade un objeto comestible, hecho con tinte rojo, al botín de los zombis abatidos por jugadores. Saqueo en el arma que se empuñaba al morir el zombi aumenta la probabilidad. Desde `zombieheart/`, ejecuta `calx build --plugin zombieheart.calx` o `calx build --target wasm32 zombieheart.calx`, y luego instala el binario junto a [`zombieheart.toml`](../../../../../plugins/samples/zombieheart/zombieheart.toml). Necesita una concesión de `registries`. Configura `chance`, `looting_bonus` y `heal` en `plugins/zombieheart/config.toml`.

Suministros aéreos coloca cofres con botín cerca de jugadores conectados y retira los que caducan sin abrirse. Desde `supplydrop/`, ejecuta `calx build --plugin supplydrop.calx` o `calx build --target wasm32 supplydrop.calx`. [Empaqueta el binario](../../docs/plugins/packaging.md) con [`supplydrop.toml`](../../../../../plugins/samples/supplydrop/supplydrop.toml) como `plugin.toml`. Incluye el directorio `data/` del ejemplo en un paquete nativo, o cópialo a `plugins/supplydrop/data/` para cualquiera de las dos versiones. Con `require-trusted-plugins=true`, el `data/` propio de un paquete solo se carga si el plugin está en `trusted-plugins`. Configura `every` y `lifetime` en ticks, `min_players`, `radius` en bloques y `loot` en `plugins/supplydrop/config.toml`. Si la columna elegida no está disponible, el suministro prueba con la del jugador. Un cofre caducado espera hasta que haya un jugador en una región que pueda editarlo.

## Keeper {#keeper}

Keeper protege una zona rectangular con `world_guards_set`. Con `world_changes_watch` y `world_changes_read`, anota en el registro del servidor cada cambio de bloque de ese mundo, incluido el contenido de los contenedores y las entidades de bloque. Pone en cola una edición de un bloque con `world_edit`. El comando `/keeper undo` usa los registros de deshacer para revertirla. Desde `keeper/`, ejecuta `calx build --plugin keeper.calx` o `calx build --target wasm32 keeper.calx`, instala el binario junto a [`keeper.toml`](../../../../../plugins/samples/keeper/keeper.toml) y define la zona en `plugins/keeper/config.toml`. Si usas `require-trusted-plugins=true`, concede `action_audit` y `world_write` en la sección `[plugins.keeper]` de `plugins/capabilities.toml`. Los comandos usan `keeper.admin`. Consulta [`keeper/README.md`](../../../../../plugins/samples/keeper/README.md) para ver la zona, el formato del registro y las acciones que la protección permite o bloquea.

## Pack links {#pack-links}

Pack links publica paquetes de recursos y da a los jugadores enlaces para descargarlos. `/pack` muestra los paquetes, y al hacer clic en uno se descarga en el navegador. El comando usa `packlink.use`.

Compila [`packlink.calx`](../../../../../plugins/samples/packlink/packlink.calx) desde `packlink/` con `calx build --plugin packlink.calx` o `calx build --target wasm32 packlink.calx`. Instala el binario junto a [`packlink.toml`](../../../../../plugins/samples/packlink/packlink.toml). Pon zips terminados, o carpetas con un `pack.mcmeta`, en `plugins/packlink/files/`, y escribe sus nombres en `plugins/packlink/config.toml`, por ejemplo `packs = ["blocks.zip", "sounds"]`. Los jugadores descargan desde el propio puerto del juego. Consulta [Paquetes de recursos](../../docs/plugins/resource-packs.md).

## Web link {#web-link}

Web link publica las páginas de un programa de esta máquina en la dirección con la que entran los jugadores y les da un enlace. `/web` muestra el enlace, y al hacer clic se abre en el navegador. El comando usa `weblink.use`.

Compila [`weblink.calx`](../../../../../plugins/samples/weblink/weblink.calx) desde `weblink/` con `calx build --plugin weblink.calx` o `calx build --target wasm32 weblink.calx`. Instala el binario junto a [`weblink.toml`](../../../../../plugins/samples/weblink/weblink.toml). En `plugins/weblink/config.toml`, define `path`, por ejemplo `"/"`, y la dirección del programa en `address`, por ejemplo `"127.0.0.1:8000"`. Con `require-trusted-plugins=true` hay que concederle `web`. Consulta [Páginas web](../../docs/plugins/web-pages.md).

## Servers {#servers}

Servers lleva a los jugadores de un servidor de una [red](../../docs/guide/network.md) a otro. La pantalla de Esc tiene un botón que muestra los demás servidores, `/server` muestra la misma lista y `/server <id>` va directo a uno. Los comandos usan `servers.use`.

Compila [`servers.calx`](../../../../../plugins/samples/servers/servers.calx) desde `servers/` con `calx build --plugin servers.calx` o `calx build --target wasm32 servers.calx`. Pon el binario y [`servers.toml`](../../../../../plugins/samples/servers/servers.toml) en el `plugins/` de la red, junto a `network.toml`: todos los servidores los reciben de ahí. En `plugins/servers/config.toml`, `button`, `title` e `icon` fijan los textos y el icono que los acompaña, `icons` da un icono a los servidores, por ejemplo `["survival=iron_sword"]`, y `hidden` deja servidores fuera de la lista. Con `require-trusted-plugins=true` necesita permisos para `player_admin` y `virtual`.

## Demostración para clientes con mods {#modded-client-showcase}

Compila [`modded_showcase.calx`](../../../../../plugins/samples/modded_showcase/modded_showcase.calx) desde `modded_showcase/` con `calx build --plugin modded_showcase.calx` o `calx build --target wasm32 modded_showcase.calx`. Instala el binario junto a [`modded_showcase.toml`](../../../../../plugins/samples/modded_showcase/modded_showcase.toml). Necesita concesiones de `registries` y `modded_clients`, en `[plugins.modded_showcase]` de `plugins/capabilities.toml`.

Usa un servidor de pruebas: los clientes que no anuncien `modded_showcase:version` en `minecraft:register` antes de responder a Select Known Packs no pueden entrar. El servidor sincroniza el tipo de daño `modded_showcase:resonance` y envía un reto de versión de un byte (`1`) por `modded_showcase:version`. El cliente comprueba la entrada del registro y responde por el mismo canal con un byte que indica la versión que admite. Solo la versión `1` permite terminar la configuración. La prueba TCP simula este cliente; no se incluye un mod de cliente para Fabric ni para NeoForge.

## Demostración de instancia live {#live-showcase}

[`live_showcase.calx`](../../../../../plugins/samples/live_showcase/live_showcase.calx) añade un medidor con una [instancia live](../../docs/plugins/live-instance.md) detrás. Al usar uno, él y todos los medidores unidos a él suben uno, hasta 15, y luego vuelven a 0. Se iluminan, bajan uno cada segundo y un comparador los lee. Lo que muestran se guarda en sus entidades de bloque. Consigue uno con `/give @s live_showcase:gauge`.

Compila desde `live_showcase/` con `calx build --plugin --release live_showcase.calx`. Solo es nativo. Instala la biblioteca junto a [`live_showcase.toml`](../../../../../plugins/samples/live_showcase/live_showcase.toml) y copia `data/` en `plugins/live_showcase/data/` para su tabla de botín. Con `require-trusted-plugins=true` necesita concesiones de `live` y `registries`.

## Demostraciones de generación de mundo e IA y combate de criaturas {#world-generation-and-mob-aicombat-showcases}

- [Generación de mundo](../../../../../plugins/samples/worldgen_showcase/README.md): Sustituye el terreno de la superficie por crestas de granito con vetas de diorita determinadas por la semilla.
- [Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md): Genera toda la superficie, con montañas erosionadas, cuevas, biomas y aldeas.
- [IA y combate de criaturas](../../../../../plugins/samples/mob_ai_showcase/README.md): Hace que los zombis cacen cerdos y reciban la mitad del daño.

## Lo que definieron los borradores {#what-the-drafts-found}

Los cinco ejemplos se escribieron primero como borradores en una sintaxis imaginada de Calx (`P0.1`), antes de que existieran el compilador y el host. Estos son los resultados de diseño. Los nombres y la sintaxis que aparecen en ellos son los de los borradores, no los del SDK. Los que se convirtieron en decisiones están registrados en [`../../docs/decisions.md`](../../../../decisions.md).

1. **Las regiones no guardan estado de plugins (D42).** Las regiones se dividen y fusionan (D22), así que el estado guardado por región obligaría al código del plugin a dividirlo y fusionarlo. Ninguno de los cinco ejemplos lo necesitó. El estado vive en jugadores, chunks y entidades (y se mueve con ellos), en la instancia global o en la configuración, cuyos valores derivados se comparten en solo lectura.
2. **Vistas y handles (D43).** `Player`, `Region`, los datos de chunk y otros objetos vivos son *vistas*: referencias que no pueden almacenarse, capturarse en una clausura ni enviarse. Solo son válidas en el manejador que las recibió, lo que convierte el aislamiento por región en una comprobación en tiempo de compilación. `PlayerRef` y otros handles (D24) sí pueden almacenarse y enviarse, y resolver uno devuelve una vista únicamente en la región donde está el objeto. El código de un plugin nunca escribe tiempos de vida.
3. **Las clausuras que corren después solo capturan valores enviables.** Una tarea o callback puede dispararse después de que el jugador pase a otra región, así que vuelve a recibir al jugador como una vista nueva (`p.after(...) |p| { ... }`) en lugar de capturar la anterior. El compilador comprueba las capturas.
4. **La aleatoriedad y el tiempo vienen del host (D44).** Cada plugin tiene su propio flujo aleatorio por región y uno en la instancia global, nunca el de vanilla, de modo que instalar un plugin no altera las tiradas siguientes de vanilla. `server.now()` es la hora del reloj de pared capturada una vez al inicio del tick y guardada en el registro de entradas, para que las reproducciones coincidan (D21).
5. **El chat se filtra mediante máscara (D45).** Modificar un mensaje de chat firmado rompe su firma. El filtro enmascara rangos usando la propia máscara de filtro de vanilla, que el cliente muestra como `####`. El host convierte rangos de bytes UTF-8 a las posiciones UTF-16 que usa el protocolo.
6. **Los mensajes tienen reglas explícitas de entrega (D46, D50).** Un mensaje se procesa la siguiente vez que corre su destino: un mensaje de una región a `global` enviado durante el manejo de paquetes se procesa más tarde en el mismo tick, un mensaje de la instancia global a una región se procesa en la fase de mundo de esa región en el mismo tick, y un mensaje entre regiones se procesa en el tick siguiente. A un jugador le llega esté donde esté, y si está desconectado se descarta, o se guarda hasta que entre con `offline: keep`. A una posición llega a la región que sea dueña de ese chunk al entregarse, y si el chunk no está cargado el emisor elige `load: true` (cargarlo y entregar) o `load: false` (entregar la próxima vez que se cargue).
7. **Los eventos llevan instantáneas de hechos de otras regiones.** Un zombi puede morir por una flecha disparada desde otra región, así que `EntityDeath` lleva al atacante como `PlayerRef` y una copia del arma, en lugar de que el manejador cruce regiones.
8. **El teletransporte es una solicitud resuelta en la barrera del tick.** `p.teleport(location)` y `p.teleport_to(player_ref)` traspasan al jugador a otra región o dimensión si hace falta, cargando primero los chunks. `teleport_to` usa la posición del objetivo en la barrera. Los fallos vuelven a un callback en la región del jugador.
9. **Cada región puede leer un directorio de jugadores.** Nombres, handles, mundos y posiciones, tomados en instantánea al inicio de cada tick en orden fijo. Los comandos lo usan para resolver argumentos de jugador, y la instancia global lo usa para elegir jugadores.
10. **Los eventos de grano grueso mantienen baratos los manejadores.** `PlayerMoveBlock` se dispara solo cuando un jugador entra en un bloque nuevo. Los manejadores de movimiento son la fuente más común de lag de plugins en otros servidores.
11. **Los atributos necesitan un mecanismo de generación de código en Calx.** Casi toda funcionalidad de la API del host aquí es un atributo (`@command`, `@save`, `@message` y el resto). Calx necesitaba una forma de que una biblioteca definiera atributos que generaran código en tiempo de compilación, para que la API del host no quedara fija en el compilador. Ya la tiene, y los atributos del SDK están escritos con ella.
12. **Puntos de paridad con vanilla para el inventario de sistemas globales (`P0.4`).** Los selectores de entidades (`@a[distance=..10]`, `@p`) y los argumentos de nombre de jugador deben ver a los jugadores de todas las regiones, y las difusiones deben llegar a todas las regiones en el mismo tick.
