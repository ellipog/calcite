---
title: Configuración
description: server.properties, calcite.properties, icono del servidor y listas de acceso.
---

# Configuración

La carpeta de un servidor Calcite tiene el mismo aspecto que la de un servidor vanilla, y Calcite lee los archivos de vanilla igual que vanilla, así que puedes mover la carpeta de un servidor sin cambios. Los ajustes propios de Calcite van en su propio archivo, `calcite.properties`.

## server.properties {#serverproperties}

El archivo de vanilla, leído igual que lo lee vanilla: en UTF-8, o ISO-8859-1 si no lo es, con las reglas de Java para escapes, continuación de líneas y comentarios. Un ajuste que falta o no se puede analizar toma su valor predeterminado.

Al iniciar, el servidor vuelve a escribir el archivo igual que vanilla, de modo que un servidor nuevo recibe todos los ajustes de vanilla con el valor predeterminado de vanilla. La única excepción es `white-list`, que es `true` en el de vanilla y `false` en el de Calcite ([por qué](../../../../../rig/differences/properties-whitelist-default.md)). Las claves que vanilla no lee se conservan tal cual.

El [generador de server.properties](https://calcitemc.com/es/server-properties-generator) crea el archivo para un servidor nuevo, y el [editor de MOTD](https://calcitemc.com/es/minecraft-motd-editor) crea la línea `motd` y el icono.

Qué hace cada ajuste:

| Ajuste | Qué hace |
| --- | --- |
| `server-ip`, `server-port` | Dónde escucha. Deja `server-ip` vacío para todas las direcciones IPv4 e IPv6. El puerto es 25565 por defecto |
| `online-mode` | Verifica las cuentas de los jugadores con Mojang. Activado por defecto |
| `motd`, `max-players`, `enable-status`, `hide-online-players` | Qué muestra la lista de servidores |
| `enable-legacy-status`, `status-contact-details` | Si responde a la lista de servidores de clientes anteriores a 1.7, activado por defecto, y los datos de contacto que se envían con el estado |
| `white-list` | Deja entrar solo a los jugadores de `whitelist.json` y a los operadores. Desactivado por defecto |
| `enforce-whitelist` | Expulsa también a los jugadores que ya están en el servidor y no están en la whitelist, cuando la whitelist se activa o se recarga, o cuando se quita a alguien de ella. Desactivado por defecto |
| `level-name`, `level-seed`, `level-type`, `generate-structures` | La carpeta del mundo y cómo se crea uno nuevo |
| `generator-settings` | Las capas y el bioma de un mundo plano nuevo, en JSON, con `level-type=minecraft:flat` |
| `initial-enabled-packs`, `initial-disabled-packs` | Los datapacks con los que empieza un mundo nuevo y los que deja fuera, por ID, separados por comas |
| `max-world-size` | Hasta qué distancia de 0, 0 puede llegar el borde del mundo, en bloques. 29999984 por defecto, que es el máximo |
| `gamemode`, `difficulty`, `hardcore` | Un nombre, como `creative`, o el número de vanilla |
| `force-gamemode` | Pone a los jugadores en `gamemode` cada vez que entran. Desactivado por defecto |
| `spawn-protection` | Hasta qué distancia del spawn solo pueden construir los operadores, en bloques, mientras haya algún operador. 16 por defecto, 0 la desactiva |
| `allow-flight` | No expulsa a los jugadores por volar en supervivencia. Desactivado por defecto |
| `player-idle-timeout` | Expulsa a los jugadores que no hacen nada durante este número de minutos. Con 0, el valor predeterminado, no lo hace nunca |
| `op-permission-level`, `function-permission-level` | El nivel de permisos de los operadores nuevos, 4 por defecto, y el de las funciones de los datapacks, 2 por defecto |
| `broadcast-console-to-ops`, `broadcast-rcon-to-ops` | Avisa a los operadores de lo que hicieron los comandos de la consola y de RCON. Activado por defecto |
| `pause-when-empty-seconds` | Pausa el mundo tras este número de segundos sin nadie conectado. 60 por defecto; con 0 o menos no se pausa nunca. La [suspensión profunda](../hosting.md#deep-sleep) apaga el servidor en su lugar |
| `max-chained-neighbor-updates` | Cuántas actualizaciones de bloques puede desencadenar un solo cambio. 1000000 por defecto; por debajo de 0 no hay límite |
| `view-distance`, `simulation-distance` | Hasta dónde ven los jugadores y hasta dónde se simula el mundo, en chunks |
| `network-compression-threshold`, `rate-limit` | Los paquetes mayores a este tamaño se comprimen; un jugador que envía más paquetes por segundo que `rate-limit` es expulsado |
| `enforce-secure-profile`, `prevent-proxy-connections`, `accepts-transfers` | Chat firmado, comprobaciones de proxy y transferencias, como en vanilla |
| `chat-spam-threshold-seconds`, `command-spam-threshold-seconds` | La ráfaga de mensajes de chat y comandos que puede enviar un jugador |
| `log-ips` | `false` registra `IP hidden` para todas las direcciones |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `require-resource-pack`, `resource-pack-prompt` | El paquete de recursos que se ofrece a los jugadores |
| `enable-code-of-conduct` | Muestra los archivos `.txt` de `codeofconduct/` a cada jugador en su idioma para que los acepte antes de entrar |
| `bug-report-link` | El enlace que ofrece el menú de pausa del juego para reportar un error |
| `region-file-compression`, `sync-chunk-writes` | Cómo se escriben los archivos de región |
| `entity-broadcast-range-percentage` | A qué distancia ven los jugadores las entidades, como porcentaje del alcance de cada tipo |
| `max-tick-time` | Un tick que tarda tantos milisegundos de más detiene el servidor y guarda un informe de fallo en `crash-reports/`. Un servidor que solo va con retraso sigue en marcha. 60000 por defecto, `-1` lo desactiva |
| `enable-rcon`, `rcon.port`, `rcon.password` | Consola remota. Desactivada por defecto, y también mientras la contraseña esté vacía. Puerto 25575 |
| `enable-query`, `query.port` | Responde a consultas GameSpy 4, por UDP. Desactivado por defecto. Puerto 25565. `query-plugins` en `calcite.properties` decide si incluye los plugins |
| `management-server-enabled`, `management-server-host`, `management-server-port`, `management-server-secret`, `management-server-allowed-origins`, `status-heartbeat-interval` | El servidor de gestión: su dirección, `localhost` por defecto; su puerto, donde 0 elige uno libre; las 40 letras y dígitos con que se identifica un cliente, que se crean al escribir el archivo por primera vez; los orígenes web que se admiten; y los segundos entre los avisos de estado que envía, 0 para no enviar ninguno. Desactivado por defecto |
| `management-server-tls-enabled`, `management-server-tls-keystore`, `management-server-tls-keystore-password` | TLS para el servidor de gestión, activado por defecto, con un almacén de claves PKCS #12. La contraseña puede ir en su lugar en la variable de entorno `MINECRAFT_MANAGEMENT_TLS_KEYSTORE_PASSWORD`. Solo TLS 1.3 ([por qué](../../../../../rig/differences/management-server-tls.md)) |
| `text-filtering-config`, `text-filtering-version` | Un servicio de filtrado de texto para el chat, los carteles y los libros. La versión 0, la predeterminada, funciona. La versión 1, el Player Safety Service, todavía no puede iniciar sesión |
| `allowed-connection-ids` | Deja entrar solo las conexiones cuya dirección tiene uno de estos valores de `_id`, separados por comas. Vacío las deja entrar todas |
| `key-rotation-period-seconds` | Cada cuánto se cambia la clave con la que se cifran los inicios de sesión. 60 por defecto; con 0 se cambia en cada inicio de sesión |
| `use-native-transport`, `enable-jmx-monitoring` | Nada en Calcite: configuran la JVM de vanilla |

Como protección contra avalanchas de conexiones, Calcite mantiene como máximo `max-players` + 256 conexiones de juego, 32 conexiones RCON y 32 clientes de gestión a la vez, y cierra las que pasen de ahí.

## calcite.properties {#calciteproperties}

Los ajustes propios de Calcite, en el mismo formato y leídos de la misma manera. Un servidor que no tiene este archivo crea uno, con cada ajuste en su valor predeterminado y un comentario sobre lo que hace:

<!-- calcite.properties -->

Un ajuste que impide arrancar el servidor, como el reenvío de proxy sin secreto, se registra como `Failed to start the minecraft server: ...`.

## El icono del servidor {#the-server-icon}

`server-icon.png`, junto a `server.properties`, es la imagen en la lista de servidores. Debe ser un PNG de 64 × 64, igual que lo valida vanilla.

## Quién puede entrar {#who-may-join}

Calcite lee las listas de vanilla al arrancar, en el formato en que vanilla las escribe, y crea una vacía cuando falta alguna:

| Archivo | Qué contiene |
| --- | --- |
| `whitelist.json` | Los jugadores a los que `white-list=true` permite entrar, por UUID y nombre |
| `ops.json` | Operadores, con su `level` y si pueden entrar con el servidor lleno (`bypassesPlayerLimit`) |
| `banned-players.json` | Jugadores vetados, con el motivo y cuándo termina el veto, si caduca |
| `banned-ips.json` | Direcciones vetadas |

A los jugadores se les muestra el mismo mensaje que en vanilla: que están vetados, por qué y hasta cuándo, que no están en la whitelist o que el servidor está lleno. `ban`, `pardon`, `whitelist`, `op` y `deop` modifican las listas y las guardan, igual que en vanilla. Una lista editada a mano se vuelve a leer al iniciar el servidor, o para la whitelist con `whitelist reload`.

## Intentos de inicio de sesión {#tries-to-log-in}

Vanilla permite que una dirección intente iniciar sesión tantas veces como quiera. En un servidor público, `login-throttle=4000` en `calcite.properties` rechaza un intento desde una dirección que probó hace menos de 4 segundos, e indica al jugador que espere un momento.

Además, una dirección puede tener como máximo 32 conexiones abiertas cuyos jugadores aún no han entrado, incluidas las consultas de la lista de servidores. Las demás se cierran al momento, y el registro lo indica como mucho una vez por minuto para cada dirección. Una dirección IPv6 cuenta junto con el resto de su /48. Los jugadores que ya han entrado no cuentan, así que puede jugar cualquier número de ellos desde una misma dirección. `pending-connections-per-address` fija el límite, y `0` lo quita, como en vanilla.

`127.0.0.1` y las direcciones de redes privadas, incluidas las `100.64.0.0/10` de Tailscale, no tienen límite, ya que un proxy o túnel propio puede dar una de ellas a todos los jugadores. Con `velocity-forwarding` activado, no lo tiene ninguna. Si un proxy o túnel externo da a todos los jugadores una sola dirección pública, sube el límite.

## Paquetes de recursos lentos {#slow-resource-packs}

Un juego de hasta la 1.12.2, al que deja entrar un plugin como [Refract](older-versions.md#calcite), se queda parado mientras carga un paquete de recursos y no responde nada hasta que termina. En un ordenador lento eso puede tardar más que los 15 a 30 segundos que vanilla espera una respuesta. Por eso Calcite espera más a los jugadores de esas versiones a los que se ha ofrecido un paquete.

| Ajuste | Por defecto | Qué define |
| --- | --- | --- |
| `resource-pack-load-seconds` | `120` | Cuántos segundos pueden estar sin responder Minecraft 1.12.2 y anteriores, si un plugin los deja entrar, mientras cargan un paquete de recursos, de 0 a 600. Para los demás vale el tiempo de vanilla, y con `0` también para ellos |

Si la conexión se corta mientras tanto, el jugador puede seguir apareciendo como conectado durante ese tiempo. Desde la 1.13, los juegos responden mientras cargan, así que no tienen tiempo extra.

## Movimientos con retraso {#late-moves}

Cuando el servidor o la conexión de un jugador se atasca un momento, varios de sus movimientos llegan a la vez. Vanilla devuelve entonces a quien va rápido, por ejemplo con un tridente con Propulsión acuática o con élitros. Calcite acepta esos movimientos si no son más de los que el jugador tuvo tiempo de hacer y ninguno es más largo de lo que puede ser uno solo.

| Ajuste | Por defecto | Qué define |
| --- | --- | --- |
| `late-move-ticks` | `10` | Cuántos ticks de movimientos con retraso se aceptan a la vez, de 0 a 20. Un número mayor ayuda a los jugadores con mala conexión, pero permite a los clientes modificados avanzar más de una vez. `0` comprueba los movimientos exactamente como vanilla |

## Chat sin firmar {#unsigned-chat}

Con `enforce-secure-profile=true`, el juego de cada jugador tiene que firmar todos sus mensajes de chat. Los jugadores con 1.19.2 y anteriores, a los que deja entrar un plugin como [Refract](older-versions.md#calcite), no pueden firmar de una forma que se pueda comprobar, así que sus mensajes se rechazan.

| Ajuste | Por defecto | Qué define |
| --- | --- | --- |
| `unsigned-chat-for-older-versions` | `false` | Permite chatear sin firmar a los jugadores con 1.19.2 y anteriores. Los demás tienen que seguir firmando |

A qué renuncias:

- Cualquier jugador puede conseguirlo si entra con una versión anterior, o con un juego modificado que diga serlo. Con esto activado, firmar es decisión de cada jugador.
- Sus mensajes no se pueden denunciar a Mojang, ni ocultar en la pantalla de interacciones sociales del juego. También les llegan a quienes eligieron «Solo mensajes seguros» o tienen una cuenta que solo permite chatear con amigos. Los baneos, `/msg` y los plugins de chat funcionan como con los demás.
- Solo el inicio de sesión del propio servidor muestra quién los escribió. El registro marca su chat y `/me` con `[Not Secure]`. Los susurros y los mensajes de equipo no se registran.

Con `enforce-secure-profile=false` u `online-mode=false`, nadie tiene que firmar y este ajuste no hace nada.

## Anti-xray {#anti-xray}

Un cliente de x-ray dibuja el mundo sin su piedra, así que muestra cada mena y cada cofre enterrado que el servidor le envía. El anti-xray de Calcite deja de enviar lo que ningún jugador puede ver. Viene desactivado y funciona por capas, cada una activada en `calcite.properties`; las demás necesitan `hide-ores=true`.

- `hide-ores=true` envía cada bloque que vale la pena encontrar (una mena, un cofre u otro contenedor, un generador y similares) rodeado por sus seis lados de bloques opacos completos como la piedra propia de la dimensión: una mena en granito como piedra, una por debajo de y 0 en el Overworld como pizarra profunda. Lo que no está rodeado se envía tal cual. Cuando se rompe, se quema, explota o se empuja un bloque junto a uno oculto, el oculto se envía tal cual en el mismo tick, así que los jugadores nunca ven nada raro. Tampoco se envía la entidad de bloque de un cofre oculto, y la paleta de una sección nunca nombra un tipo oculto.
- `hide-ores-decoys=veins` añade pequeñas vetas de menas falsas aquí y allá en lo hondo de la roca, de los tipos que se generan a esa altura; `full` envía como mena cada bloque de roca lo bastante profundo, las reales entre ellas, así que un cliente de x-ray ve un muro de menas. Nunca hay una falsa a menos de 5 bloques de aire, un fluido o un bloque que deje ver a través, y las falsas a las que se acerca una excavación se envían como lo que son antes de que el jugador llegue, así que minar nunca muestra una.
- `hide-ores-raycast=true` oculta también los mismos bloques en las paredes de las cuevas a las que no llega la luz del día. A cada jugador se le envían los que están a menos de 3 secciones (48 bloques) de la suya solo mientras una línea desde sus ojos llega a ellos, y más allá, hasta su distancia de visión, los de las cuevas unidas a la suya. Trabaja para cada jugador en cada tick, en dos hilos en segundo plano, así que es la capa costosa.
- `hide-ores-extra-blocks` nombra más bloques que ocultar, por ID, separados por comas.

Lo que oculta un chunk depende solo de sus bloques, nunca de quién mira, así que su paquete se calcula una vez, en los hilos que codifican paquetes, y lo comparten todos los jugadores a los que se envía. Con el anti-xray desactivado, cada paquete es byte a byte el de antes.

| Ajuste | Por defecto | Qué hace |
| --- | --- | --- |
| `hide-ores` | `false` | Envía las menas, cofres, generadores y similares rodeados como la piedra que los rodea |
| `hide-ores-decoys` | `false` | `false`, `veins` o `full`: menas falsas en lo hondo de la roca. `true` se lee como `veins` |
| `hide-ores-raycast` | `false` | Los oculta también en paredes de cuevas oscuras, hasta que un jugador puede verlos |
| `hide-ores-extra-blocks` | vacío | Más bloques que ocultar, por ID, separados por comas, como `vault,trial_spawner` |

Un cambio se aplica en el siguiente arranque, y el servidor dice al arrancar qué está activado. Mientras el anti-xray está activado, `/mspt` tiene una línea con su tiempo.

Un plugin solo puede cambiar estos cuatro ajustes de `calcite.properties`. Debe pedir `ore_settings` en `plugin.toml` y debes concedérsela en `plugins/capabilities.toml` incluso con `require-trusted-plugins=false` o si el plugin es de confianza. Sustituye `oretools` por su ID.

```toml
[plugins.oretools]
grant = ["ore_settings"]
```

Si también figura en `deny`, se deniega. Reinicia para aplicar la nueva concesión. Consulta el registro para ver el ID del plugin y los valores anteriores y nuevos o un error de escritura. Los cambios guardados se aplican en el siguiente arranque. El archivo `calcite.properties` debe existir, estar en UTF-8, permitir la escritura y ocupar como máximo 256 KiB. Define cada clave que vayas a cambiar una sola vez y en una sola línea.

## Crackeo de la semilla {#seed-cracking}

La semilla de un mundo decide dónde están sus minerales, estructuras y botines. Quien conoce la semilla, o la deduce a partir de lo que ve su cliente del juego, puede trazar el mapa de todo el mundo sin conectarse e ir directo a los diamantes, las fortalezas y las ciudades antiguas. Calcite es de código abierto, así que cómo convierte una semilla en un mundo tampoco es un secreto.

Con `seed-protection=true` en `calcite.properties`, Calcite coloca los minerales (también las grandes vetas de hierro y cobre), los demás elementos del terreno, las estructuras, las salas y tesoros que hay dentro, y el botín que se tira sin semilla propia, como las recompensas de las bóvedas, la pesca y lo que sueltan bloques y criaturas, a partir de una clave secreta en vez de la semilla. El terreno, los biomas y las cuevas siguen la semilla, así que el mundo se ve y se juega igual y los jugadores no notan nada. Una semilla conocida o crackeada dice dónde están las colinas, pero no dónde hay nada de valor. No impide el x-ray.

- La clave se crea la primera vez que el servidor arranca con el ajuste activado y se guarda enseguida en la carpeta del mundo, en `data/calcite/worldgen_secret.dat`. Nunca se envía a los jugadores, ni se escribe en el registro, ni se muestra. Haz copia de seguridad de ella junto con el mundo y no la incluyas en las copias del mundo que compartas: con ella, cualquiera puede volver a deducir dónde está todo.
- Solo los chunks generados mientras está activado se colocan así. Si lo activas en un mundo ya jugado, lo que ya está generado se queda como está. Los chunks nuevos junto a los viejos pueden cortar una veta o un árbol en el borde, como haría cualquier cambio de semilla. `/locate` y los ojos de ender solo encuentran estructuras colocadas con la clave, así que una aldea generada antes, en terreno ya explorado, deja de aparecer con ellos.
- Si lo vuelves a desactivar, los chunks nuevos siguen otra vez la semilla. Si lo activas de nuevo, continúa con la misma clave.
- Si se pierde el archivo de la clave, el siguiente arranque con el ajuste activado crea una clave nueva, y los chunks nuevos se colocan de forma distinta a los viejos. Si el archivo está pero no se puede leer, el servidor no arranca y pide restaurar una copia o borrarlo.
- El mundo sigue siendo un mundo normal: vanilla lo abre, ignora el archivo de la clave y genera los chunks nuevos a partir de la semilla.
- `/seed` sigue mostrando la semilla a los operadores.
- Cuesta unos pocos microsegundos por chunk, y solo al generar chunks.

## Grandes explosiones de TNT {#big-tnt-explosions}

Cuando miles de bloques de TNT explotan a la vez, vanilla calcula cada explosión en el tick que le toca, y el servidor se queda parado hasta que termina. `tnt-max-tick-time=20` en `calcite.properties` lo mantiene en marcha: cuando un tick lleva 20 milisegundos, la TNT que aún no ha tenido su turno espera al siguiente.

- Toda la TNT acaba explotando, y las explosiones siguen empujando a la que espera. Pasa más tiempo hasta que explota la última, y los jugadores ven la TNT que espera suspendida en el aire.
- Cada TNT espera tantos ticks como las demás, y la TNT siempre dispone de al menos 5 milisegundos de cada tick.
- El resto del tick viene después de la TNT, así que los ticks duran más de lo que dice el ajuste. Por eso a la mayoría de los servidores les va bien 20 y no 50.
- Mientras toda la TNT quepa en su tiempo, todo explota en el mismo tick que en vanilla. Si no cabe, un cañón de TNT puede fallar. Deja el ajuste desactivado donde eso importe más que el lag.

Está desactivado por defecto y no hace nada mientras el servidor graba sus entradas.

## Máquinas de lag {#lag-machines}

Algunas máquinas se construyen para ralentizar un servidor, y algunas granjas lo hacen sin querer. Dos ajustes de `calcite.properties` limitan lo que vanilla no limita. Ambos están desactivados por defecto.

| Ajuste | Por defecto | Qué define |
| --- | --- | --- |
| `vehicle-crowd-limit` | `0` | A cuántas otras vagonetas y barcas empuja cada una en un tick. En vanilla, en un montón cada una empuja a todas las demás, así que el doble tarda cuatro veces más. `24` va bien en la mayoría de los servidores. `0` significa sin límite |
| `falling-block-limit` | `0` | Cuántos bloques, como arena, grava y yunques, pueden estar cayendo a la vez en una dimensión. Los demás se quedan donde están hasta que otros hayan aterrizado. `5000` va bien en la mayoría de los servidores. `0` significa sin límite |

- Con `vehicle-crowd-limit`, las vagonetas y barcas que superan el límite se atraviesan durante ese tick. Si hay menos en un mismo sitio, se comportan como en vanilla.
- Con `falling-block-limit`, toda la arena acaba cayendo, solo que más tarde. Hasta llegar al límite, los bloques caen como en vanilla. Una estalactita que cae con el límite alcanzado puede romperse en trozos, y cada uno suelta un objeto.

## Varios hilos {#multithreading}

Generar, iluminar, cargar y guardar chunks, y codificar y comprimir paquetes, se hace en hilos propios. Con tres procesadores o más, el servidor también reparte entre varios hilos una parte de cada tick en las dimensiones cuyos jugadores están lejos unos de otros, a unos 30 chunks o más: la aparición natural, los ticks aleatorios, como el crecimiento de los cultivos, la lluvia y la nieve. Las entidades siguen siempre en un solo hilo, así que nada cambia mientras todos estén en el mismo sitio.

En ese caso los mobs aparecen y los cultivos crecen con las reglas y al ritmo de vanilla, pero no exactamente en los sitios que elegiría vanilla.

Para desactivarlo, pon `parallel-regions=false` en `calcite.properties` y reinicia el servidor. El valor por defecto, `auto`, depende de cuántos procesadores puede usar el servidor, y `true` lo activa también con uno o dos. Al arrancar, el servidor registra `parallel-regions (regiones en paralelo): activado` o `parallel-regions (regiones en paralelo): desactivado`.

## Idioma {#language}

Los comandos propios de Calcite, los avisos en el juego (mensajes de reinicio y fallo en la barra rápida, motivos de reconexión y actualización, progreso de pregeneración) y la consola y registros propios de Calcite están disponibles en inglés (`en`), chino simplificado (`zh`), japonés (`ja`), español (`es`), portugués de Brasil (`pt`), noruego bokmål (`nb`), sueco (`sv`), alemán (`de`) y polaco (`pl`).

Por defecto `calcite.properties` usa `language=auto`:

- En el juego, cada jugador recibe los mensajes de Calcite en el idioma de su cliente de Minecraft (con respaldo en inglés para idiomas aún no traducidos).
- Las terminales interactivas detectan la configuración regional del sistema (`LC_ALL`, `LC_MESSAGES`, `LANG`); las tuberías, los paneles de alojamiento y `logs/latest.log` conservan la compatibilidad con vanilla.
- Configurar `language=es`, `zh`, `ja`, `pt`, `nb`, `sv`, `de`, `pl` o `en` (o etiquetas como `es-ES`, `pt-BR`, `nb-NO` y `sv-SE`) fija el idioma del servidor.
- Los operadores y la consola pueden cambiar de idioma en vivo con `/language [auto|en|zh|ja|es|pt|nb|sv|de|pl]`.
- Cualquier mensaje de reinicio o fallo personalizado en `calcite.properties` se respeta tal cual sin traducirse.

## Heartbeat {#heartbeat}

Para contar servidores Calcite activos sin recopilar métricas, el servidor envía una pequeña petición HTTPS POST a `https://calcitemc.com/api/heartbeat` 3 minutos después de iniciarse y una vez por hora después. El cuerpo contiene únicamente un UUID aleatorio por instalación guardado en `cache/heartbeat-id`:

```json
{"id":"123e4567-e89b-42d3-a456-426614174000"}
```

No se envía nada más: sin datos de sistema o hardware, sin recuento ni nombres de jugadores, sin nombre de mundo, MOTD ni puerto. El receptor desactiva los registros de acceso HTTP, elimina las cabeceras de IP reenviadas y solo guarda `(id, last_seen)` para contar servidores únicos activos en una ventana de 90 minutos. También guarda el máximo de cada día. La [página de inicio](https://calcitemc.com/es) muestra ambos números.

Se ejecuta en un hilo en segundo plano con tiempos de espera cortos, falla en silencio sin conexión y no se ejecuta en sesiones `--replay` ni del test rig. Para desactivarlo, configura `heartbeat=false` en `calcite.properties`.

## Actualizaciones y cambios de versión {#updates-and-upgrades}

Calcite separa las actualizaciones dentro de la misma versión de los saltos a una versión más nueva de Minecraft:

- `update` descarga la nightly más reciente para tu versión actual de Minecraft, o la última versión estable si el servidor sigue esas, verifica su SHA-256 directamente contra `https://github.com/ellipog/calcite/releases/download/<tag>/SHA256SUMS`, guarda el binario actual y la biblioteca Wasmtime que tiene al lado como `calcite.prev` y `libwasmtime.so.prev` (en Windows `wasmtime.dll.prev` y `calcite.pdb.prev`, en macOS `libwasmtime.dylib.prev`), coloca los nuevos a la vez y hace un reinicio en caliente sin desconectar jugadores (en Linux y macOS; en Windows renombra el `.exe` en ejecución y reinicia limpiamente). Una compilación sin biblioteca Wasmtime, como las de 26.3, deja la biblioteca junto al servidor como está. Usa `update check` para solo comprobar, `update <tag>` para una compilación concreta, como `update 1.0.0`, y `update rollback` para restaurar el binario y la biblioteca anteriores. Tras una actualización interrumpida y deshecha, el binario y la biblioteca en ejecución ya son los de antes, así que `update rollback` indica que no hay actualización que revertir y los deja como están. Si el último cambio incluyó plugins, `update rollback` también devuelve `plugins/` y `plugins-data/` en el reinicio, y si fue solo de plugins, deja el binario como está (consulta [Plugins en cambios de versión y reversiones](../hosting.md#plugins-across-upgrades-and-rollbacks)). `update --plugins` actualiza también los plugins instalados. Primero comprueba el directorio de plugins que elige `calcite.properties` (consulta [El directorio de plugins](#the-plugin-directory)) y detiene la actualización si esa comprobación falla.
- `update channel` dice si el servidor sigue las nightlies o las versiones estables, y `update channel release` y `update channel nightly` lo cambian. Lo que cambian es `update-channel` en `calcite.properties`, que por defecto es `auto`: nightlies en una nightly y versiones estables en una versión estable. El cambio por sí solo no instala nada. Si el servidor usa una nightly con cambios que la última versión estable no tiene, `update` lo dice y no instala nada, salvo que añadas `--force` ([Nightlies y versiones estables](start.md#nightlies-and-stable-releases)).
- `upgrade` (o `upgrade <version>`) sube a una versión más reciente de Minecraft (rechaza retrocesos). Antes de hacer copias o descargar nada, comprueba cada plugin de `plugins/` contra el destino: la versión mayor de la API de plugins en `api_version`, un `mc_version` fijado y los números de `protocol` fijados. Lista cada plugin que no encaja y por qué y, en una línea aparte, cada plugin que no puede comprobar porque no se conoce la versión de la API de plugins o el protocolo del destino, y se detiene. Las versiones publicadas antes de que `releases.json` diera el protocolo no lo tienen, así que con una de ellas un plugin que fija `protocol` siempre lo detiene. `upgrade <version> --force` continúa de todos modos; `--no-plugins` no omite la comprobación. Si hay plugins que se ejecutan en WASM, después descarga la versión y comprueba que cada uno sigue compilando con la biblioteca Wasmtime de esa versión. Si alguno no compila, el cambio de versión se detiene, y `--force` no omite esto. Por defecto guarda entonces una copia del mundo en `backups/pre-upgrade-<from>-<timestamp>/` y, si hay plugins, de `plugins/` y `plugins-data/` en `backups/pre-upgrade-<from>-<timestamp>-plugins/` (`--no-backup` omite ambas), desconecta a los jugadores indicando la nueva versión y arranca el binario actualizado. Las actualizaciones de plugins aún no forman parte de un cambio de versión. Usa `upgrade check` para listar versiones más recientes de Minecraft.

Una compilación Legacy x86-64-v2 (consulta [Descargar una compilación nightly](start.md#download-a-nightly)) solo se actualiza y cambia de versión a compilaciones Legacy. Si la versión que instalaría no tiene archivo Legacy, `update` y `upgrade` se detienen con un mensaje antes de hacer copias o descargar nada, y nunca instalan la compilación Standard x86-64-v3, que necesita AVX2.

El descubrimiento de versiones consulta `https://calcitemc.com/api/releases.json` para evitar el límite de la API de GitHub en IPs de hosting compartido, mientras que los archivos y sumas SHA-256 se descargan directamente desde GitHub Releases.

Solo `upgrade` pasa a una versión más reciente de Minecraft. `update` puede ejecutarse por sí solo, con dos ajustes de `calcite.properties`:

- `auto-update` es `check` por defecto, que avisa en la consola cuando hay una compilación más reciente. `apply` la instala, y `off` no hace ninguna de las dos cosas. Lo comprueba 15 segundos después del arranque y cada 6 horas a partir de ahí. Si la variable de entorno `CI` o `GITHUB_ACTIONS` está definida, queda desactivado.
- `auto-update-when` es `anytime` por defecto. Con `empty`, `apply` espera a que no haya nadie conectado.

Desde RCON, `update` y `upgrade` necesitan `restart-into-from-rcon=true`; `update check`, `upgrade check` y `update channel` a secas, no.

## Plugins {#plugins}

Los plugins pueden mostrar elementos virtuales a jugadores concretos sin cambiar el marcador del mundo.

El valor predeterminado `plugin-reload-registry-policy=refuse` exige `/restart` para cambiar los registros sincronizados. Con `reconfigure` puedes añadir entradas y hacer [cambios compatibles en los objetos](../plugins/registries.md#items-on-vanilla-clients) sin desconectar a los jugadores. Los ID, los rangos de estados de bloques y los identificadores de referencia existentes no cambian. El plugin también puede sustituir, retirar o restaurar sus propios objetos con base de vanilla. Los demás cambios en las entradas existentes, salvo las recetas del propio plugin, y los cambios en los hooks de red siguen requiriendo `/restart`. No se permiten recargas durante la grabación ni la reproducción.

Con `reconfigure`, `/plugin reload` permite al plugin añadir, cambiar o eliminar sus propias [recetas](../plugins/registries.md#recipes). Si solo cambian las recetas, los jugadores siguen jugando sin pasar por la configuración del cliente.

Al [recargar en directo](../plugins/reloading.md#services) un plugin que exporta servicios, el servidor también comprueba si la nueva versión puede conservar los handles que usan los plugins que lo llaman.

`/plugin install <id>` instala un plugin de la tienda: consulta [Instalar plugins](installing-plugins.md). Para añadir uno a mano, ponlo en `plugins/`, junto a `server.properties`:

| Qué | Se carga como |
| --- | --- |
| `name.calcite` | Un zip con `plugin.toml` y al menos una de estas opciones: `plugin.wasm`, bibliotecas nativas en `native/` o código fuente en `src/`. `data/` y `assets/` son opcionales |
| `name.wasm` | Un módulo WASM suelto con un manifiesto opcional `name.toml` a su lado |
| `name.so`, `name.dll`, `name.dylib` | Una biblioteca nativa, con su `plugin.toml` como `name.toml` al lado si lo tiene |
| Una carpeta con `plugin.toml` y `calx.toml` | Código fuente de confianza, que se compila si `compile-source-plugins` está activado o el servidor arranca con `--dev`, y se guarda en `cache/plugins/` |

Para instalar un plugin WASM, elige **una sola opción**: coloca `plugins/hello.calcite` con solo `plugin.toml` y `plugin.wasm` en la raíz del zip, o coloca juntos `plugins/hello.wasm` y `plugins/hello.toml`.

Por defecto, un plugin que no figura en `trusted-plugins` ejecuta su `plugin.wasm` si lo incluye y, si no, la versión nativa compatible. Un plugin que figura en la lista prefiere la versión nativa que corresponde al sistema operativo y la CPU del servidor (por ejemplo, `native/linux-x64.so`). Si no hay ninguna versión nativa compatible, usa `plugin.wasm` si lo incluye.

Con `require-trusted-plugins=true` se activa el modo estricto: se rechazan las bibliotecas nativas precompiladas que no figuren en la lista, las capacidades elevadas requieren concesiones explícitas en `plugins/capabilities.toml` y solo los plugins nativos de confianza cargan paquetes `data/` incluidos. En este modo, un paquete no listado con una versión nativa compatible se rechaza aunque incluya `plugin.wasm`, salvo que `wasm-plugins` seleccione WASM.

Para usar en su lugar el `plugin.wasm` de un plugin, añade su ID a `wasm-plugins` (separados por comas). Así se ejecuta en WASM aunque tenga una versión nativa o no figure en `trusted-plugins`, y un plugin de la lista sin `plugin.wasm` no se carga. `wasm-plugins=*` hace lo mismo con todos los plugins que tengan `plugin.wasm`. Uno que no lo tenga se carga como lo haría sin el ajuste, y la consola lo nombra una vez ("se ejecuta de forma nativa: no tiene una versión WASM para wasm-plugins=*"). Se pueden combinar `*` e IDs: un ID de la lista sin `plugin.wasm` se sigue rechazando.

Un plugin forzado a WASM conserva sus capacidades: con `require-trusted-plugins=true`, uno de confianza sigue recibiendo todas las que pide salvo `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `ore_settings`, `pause_hold`, `mine_as_player` y `protect_mining`, igual que en nativo, y todas funcionan en WASM. Su paquete `data/` no se carga, porque solo los plugins nativos cargan paquetes `data/` incluidos. Además, se ejecuta de otra manera:

- `usize` e `isize` tienen 32 bits, no 64.
- `plugin-heap-mb` limita la memoria de cada una de sus instancias, y no lo que ocupa una sola llamada, y esa memoria se conserva entre llamadas y nunca se reduce. Sus llamadas comparten una instancia, y un plugin de terreno tiene hasta 16 más para sus etapas de generación del mundo.
- Una llamada que supera su presupuesto de tiempo se detiene donde esté, alrededor de 1 ms después (16 ms en Windows). Una llamada nativa solo se detiene al agotar su combustible, si se compiló con él, y una que termina tarde cuenta como fallo.
- Tras un pánico, un trap o una llamada detenida por exceder su presupuesto, la siguiente llamada del plugin se ejecuta en una instancia nueva, así que se pierde lo que guardaba en su propia memoria. Lo que el servidor guarda por él, como sus datos y sus tareas, se conserva. Un plugin que pide `hold_tick`, como los convertidos de Java, se inicia de nuevo desde el principio al acabar el tick y pierde lo que no había guardado.

Una repetición ejecuta los plugins de `plugins/` con el `calcite.properties` actual, sin importar lo que ejecutó la grabación. Repetir una grabación con otro `wasm-plugins` solo coincide si ambas versiones se comportan igual.

Wasmtime es una biblioteca compartida, independiente del manifiesto del plugin. Al cargar el primer plugin WASM, el servidor busca primero el archivo indicado por `CALCITE_WASMTIME` y después `libwasmtime.so`, `wasmtime.dll` o `libwasmtime.dylib` junto al ejecutable del servidor. No descarga Wasmtime automáticamente.

Los nombres de las entradas del paquete no pueden repetirse. El límite es de 512 MiB tanto en disco como una vez descomprimido, con un máximo de 128 MiB por entrada, 256 MiB para `plugin.wasm` y 1 MiB para `plugin.toml`. Un plugin nativo puede registrar hasta 128 líneas y 64 KiB por llamada, contando los saltos de línea dentro de los mensajes.

Se leen en paralelo al arrancar el servidor y se cargan en el orden que piden sus dependencias, y la consola indica cuánto tardó cada uno. Una llamada de un plugin que entra en pánico o supera `plugin-tick-budget-ms` se detiene sin detener el servidor y deja un informe en `crash-reports/plugin-<time>-<id>.txt`. Tras `plugin-fault-limit` fallos así en `plugin-fault-window-seconds`, el plugin se desactiva y se avisa a los operadores en el chat. Con `plugin-fault-limit=0` no se desactiva ninguno, y `fault-limit` en `plugins/capabilities.toml` fija el límite de un solo plugin ([Fallos](../plugins/capabilities-and-budgets.md#faults)). Si se desactiva el proveedor de permisos, solo los operadores de nivel 4 conservan los permisos de los plugins que estaban disponibles hasta que se cargue de nuevo u otro plugin se haga cargo. Con `plugin-permission-fallback=true` se aplica el valor predeterminado de cada permiso. Los jugadores podrían obtener permisos que se les habían denegado. Lo mismo ocurre si `permissions` en `plugins/overrides.toml` indica un ID de plugin válido y ningún plugin se encarga de los permisos. Si esto ocurre al arrancar, Calcite deja una advertencia en el log. Reinicia el servidor después de corregir el identificador. Calcite comprueba esta opción al arrancar y cuando el plugin que se recarga asume, mantiene o deja esa función.

Los presupuestos cuentan el tiempo de CPU que las llamadas de un plugin usan en su hilo, así que el tiempo que la máquina dedica a otras cosas, como cuando está sobrecargada o usando swap, no cuenta en contra del plugin. Pasado el cuádruple de un presupuesto en tiempo real, y nunca menos que su margen de espera, un plugin lo supera sea cual sea su tiempo de CPU, lo que detecta a uno que duerme o espera un bloqueo o E/S. El margen de espera es `plugin-call-wait-ms` en `calcite.properties` (1000 ms por defecto, de 50 a 10000), y `wait-ms` bajo `[plugins.<id>]` en `plugins/capabilities.toml` lo fija para un plugin. Los plugins que pueden retener el tick y las instancias vivas conservan su margen mayor. En Linux y Windows, ese tiempo real no incluye el tiempo que la máquina retuvo el hilo, como cuando todos los procesadores están ocupados o se ha agotado el límite de CPU de un contenedor. En Windows sí cuenta si el hilo también durmió o esperó algo más o menos en ese momento, y en macOS cuenta siempre, porque no dicen cuánto fue. Cuando el servidor detiene una llamada para cumplir su propio límite de tick, antes de que se agote el presupuesto del plugin, los efectos de la llamada se descartan, pero no cuenta como fallo. `plugin-worldgen-budget-ms` (500 por defecto) es el presupuesto de cada etapa de un chunk que genera un plugin.

`plugin-terrain-tickets` limita el total de [solicitudes de terreno](../plugins/api/world.md#terrain_request) pendientes y activas de todos los plugins. El valor por defecto es 16 y el mínimo es 1. Cada ticket espera hasta 100 ticks a que su chunk termine de cargarse. Una vez cargado el chunk, `plugin-terrain-ready-ticks` (por defecto 100, mínimo 1) controla cuánto tiempo sigue activo el ticket: los valores de 100 o menos limitan el tiempo restante sin ampliarlo, mientras que los valores superiores a 100 mantienen el chunk cargado durante ese número de ticks. Un plazo corto es adecuado para la generación en segundo plano, pero el chunk puede descargarse antes de que el plugin lo lea. Aumentar cualquiera de estos ajustes permite mantener cargados o generar más chunks a la vez y puede aumentar el uso de memoria y el tamaño del mundo.

Por defecto (`require-trusted-plugins=false`), Calcite concede las capacidades conocidas de `plugin.toml` salvo `ore_settings`, `pause_hold` y las que figuran en `deny`. Calcite registra las capacidades elevadas concedidas al arrancar. Con `require-trusted-plugins=true`, las capacidades elevadas se conceden en `plugins/capabilities.toml`, donde también se pueden revocar capacidades o dar presupuestos propios a un plugin (si el archivo existe pero no se puede leer o analizar, no se carga ningún plugin hasta corregirlo):

```toml
[plugins.homes]
grant = ["console"]
deny = ["files"]
tick-budget-ms = 20
heap-mb = 512
```

Un plugin que exporta servicios se ejecuta en las llamadas de otros plugins, y cualquier plugin puede llamarlo. Cada llamada a un servicio se detiene en su tope, el menor entre el presupuesto de tick del servicio y lo que le queda a quien llama menos 1 ms, y a quien llama se le cobra como mucho eso. Un servicio cuyo tiempo de CPU termina más de 2 ms después de su tope tiene la culpa, no quien lo llama (18 ms para un servicio WebAssembly en Windows), y también uno que tarda en tiempo real más del cuádruple de su tope, y al menos su margen de espera. Ese límite en tiempo real cuenta también el tiempo real de los servicios que llama el propio servicio, y nunca es mayor que lo que le queda a quien llama de su propio margen de tiempo real (el cuádruple de su presupuesto de tick o su margen de espera, el mayor), al que cuenta el tiempo real de los servicios que llamó antes, ni menor que 2 ms después del tope, y a quien llama sin nada de eso se le rechazan las llamadas a servicios. Aun así, el tick espera a que el servicio se detenga: uno WebAssembly se detiene como mucho alrededor de 1 ms después de su tope, o 16 ms en Windows, donde el temporizador del sistema avanza en pasos de 15,6 ms, y uno nativo cuando se le acaba el combustible, más tarde cuanto más lento corre su código para su combustible. Un servicio que da un fallo grave por pasarse aún más de su tope, como uno nativo que duerme, retiene el tick más tiempo cada vez, hasta que sus fallos graves lo desactiven: con los valores por defecto, tras 5 en un minuto.

Abrir una biblioteca nativa precompilada puede ejecutar código antes de que Calcite la inspeccione. Un plugin nativo que no figure en la lista también se ejecuta sin aislamiento. Calcite avisa al cargar una biblioteca nativa no listada y registra las capacidades elevadas concedidas automáticamente cuando `require-trusted-plugins=false`. Añade el ID del plugin a `trusted-plugins` solo si confías en el binario, tanto si viene suelto como en un paquete `.calcite`. En modo estricto (`require-trusted-plugins=true`), los plugins no listados solo reciben las 9 capacidades básicas o lo concedido en `plugins/capabilities.toml`, mientras que los de confianza reciben todas las que solicitan salvo `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `ore_settings`, `pause_hold`, `mine_as_player` y `protect_mining`, que debes conceder explícitamente en `plugins/capabilities.toml`.

Durante el desarrollo, añade a `trusted-source-plugins` solo los ID de los plugins cuyo código fuente sea de confianza, separados por comas. Esto permite compilar con `--safe-only` sin conceder permisos adicionales ni autorizar bibliotecas precompiladas. No es un entorno aislado: incluso un módulo auxiliar puede escribir archivos o detener el servidor. Si el código usa `unsafe`, `extern`, C (`[c]`) o dependencias adicionales, requiere `trusted-plugins` en su lugar.

Ni `--dev` ni `compile-source-plugins` cambian la lista de confianza. Calcite la comprueba para las carpetas, el código de los paquetes y las compilaciones en caché, y coteja las bibliotecas en caché con el registro de compilación. Mantén `plugins/` y `cache/plugins/` bajo el control del servidor. `cache/plugins/compiled/` guarda el código compilado de los plugins de WebAssembly para no volver a compilarlos en cada inicio. Ocupa hasta tres veces el tamaño de sus archivos `.wasm` y puedes borrarla con el servidor detenido. Si un plugin provoca la caída del servidor, queda en cuarentena hasta que ejecutes `quarantine release <id>`.

Las [cámaras y los bordes](../plugins/virtual-objects.md#camera-and-border) son por jugador. Los [sonidos y partículas](../plugins/worlds-and-blocks.md) se pueden enviar a un jugador o a los jugadores cercanos.

### Paquetes de recursos de plugins {#plugin-resource-packs}

Los plugins pueden dar paquetes de recursos a los jugadores de dos maneras. En ambos casos se descargan desde el propio puerto del juego, así que no hay que configurar nada.

**El paquete creado con las carpetas `assets/` de los plugins** se ofrece a cada jugador que entra, aparte del `resource-pack` del servidor. El jugador puede rechazarlo. Calcite combina `assets/` de los paquetes o carpetas de código fuente de los plugins activos. Si dos plugins proporcionan la misma ruta, prevalece el último en cargarse y Calcite registra el conflicto. Tras una recarga de plugins o un reinicio en caliente, los jugadores conectados solo reciben un paquete nuevo si cambió su contenido. El comando original `/reload` no vuelve a generarlo. Para prescindir de este paquete, pon `plugin-resource-pack-assets` en `false`.

**Los paquetes que publica un plugin** con el servidor en marcha llegan a los jugadores a los que el plugin da la dirección. Si escribes plugins, consulta [Paquetes de recursos](../plugins/resource-packs.md).

Calcite guarda en `cache/plugins/packs/` una copia de cada paquete que sirve el puerto del juego y la borra cuando el paquete se sustituye o se retira, su plugin deja de ejecutarse o el servidor se detiene, por lo que al quitar un plugin no queda ninguna. Estos ajustes de `calcite.properties` son para estos paquetes:

| Ajuste | Por defecto | Qué define |
| --- | --- | --- |
| `plugin-resource-pack-assets` | `true` | Si se ofrece a los jugadores el paquete creado con las carpetas `assets/` de los plugins |
| `plugin-resource-pack-url` | vacío | El principio de la dirección de todos los paquetes, para cuando los jugadores no pueden descargar desde la dirección con la que entran. El puerto del juego responde a las peticiones que empiezan por ella, o la dirección de `plugin-resource-pack-bind` si está configurada |
| `plugin-resource-pack-bind` | vacío | Una dirección y un puerto propios para los paquetes, como `127.0.0.1:8660`, para un servidor web o proxy inverso que le reenvíe las peticiones. Configura también `plugin-resource-pack-url` con la dirección a la que llegan los jugadores. El proxy no debe cambiar la ruta de la URL |
| `plugin-resource-pack-downloads-per-address` | `16` | Cuántos paquetes puede descargar a la vez una dirección IP desde el puerto del juego. `0` significa sin límite |

- **Velocity:** Los clientes se conectan al proxy, que no puede entregar paquetes. Hasta que configures `plugin-resource-pack-url`, no se ofrece a los jugadores el paquete creado con las carpetas `assets/`, y los plugins no obtienen ninguna dirección para los suyos. Usa una dirección que llegue directamente a este servidor, como `http://203.0.113.5:25566/`, o un servidor web que le reenvíe las peticiones.
- **Túneles y otros proxies TCP:** No hay que configurar nada si reenvían las conexiones sin cambiarlas. Si hacen que todos los jugadores parezcan venir de una misma dirección IP, aumenta `plugin-resource-pack-downloads-per-address` o ponlo en `0`. Si solo dejan pasar tráfico de Minecraft, las descargas fallan y necesitas `plugin-resource-pack-url`.
- **Ancho de banda:** Las descargas comparten la conexión del servidor con el juego. Entre todas reciben como máximo 80 MiB por segundo, y puede haber hasta 256 a la vez. Este es el límite que protege al servidor. El límite por dirección solo evita que un cliente ocupe todos los puestos.
- **Reinicios:** Con `crash-keep-players` activado, una descarga continúa durante un reinicio en caliente. Sin él se corta, y el jugador tiene que empezarla de nuevo.
- **Acceso:** El puerto del juego envía los paquetes por HTTP sin cifrar, y cualquiera que tenga la dirección de un paquete puede descargarlo.

### Plugins convertidos de Java {#plugins-converted-from-java}

Un plugin hecho a partir de un plugin de Java para Paper tiene `follows = "paper"` en su `plugin.toml`, que escribe el conversor. Mientras hay uno en marcha, el servidor hace estas cosas como Paper:

| Qué | En el juego | Como en Paper |
| --- | --- | --- |
| Lo que se dice a los demás cuando se expulsa a un jugador | Se puede hacer clic en el nombre | El nombre es texto simple |
| El nombre de quien escribe en el chat | Se puede hacer clic en el nombre | El nombre es texto simple |
| Cuándo entró un jugador por primera vez y cuándo inició sesión por última vez | No se guarda | Se guarda en el archivo del jugador, en `bukkit` y `Paper` |
| La ranura de la barra rápida que tiene seleccionada un jugador al morir y reaparecer | La primera | La que tenía |
| La distancia recorrida desde el último sonido de paso de un jugador, tras morir y reaparecer | Se cuenta desde cero | Se sigue contando |
| Lo que recibe el cliente de un jugador con el inventario al reaparecer o cambiar de mundo | Sin atributos | También los atributos del jugador |
| Lo que un jugador conserva al morir con `keepInventory`, para los progresos sobre objetos del inventario | Cuenta como nuevo al reaparecer | No cuenta como nuevo |
| Selectores, puntuaciones y datos de un libro al abrirlo o ponerlo en un atril | Se sustituyen por sus valores y el libro queda marcado como resuelto | El libro se queda como está |
| Lo que cambian `/time` y dormir en un mundo al que un plugin dio su propia hora | La hora de ese mundo y la que comparten todos los demás | Solo la hora de ese mundo |
| Montar sobre un jugador | Nada puede | Un plugin puede hacer que lo haga un jugador o una entidad |
| Un monstruo que un plugin así genera en dificultad pacífica | No se puede generar | Se genera y desaparece un tick después |
| Dónde queda un jugador al bajarse de lo que monta | Los plugins no se enteran | Los plugins lo reciben como un teletransporte, y pueden rechazarlo o elegir otro sitio |
| Lo que se le dice a un jugador sobre un comando que no se puede leer | Dos mensajes | Un mensaje con las dos líneas |
| Las sugerencias para un comando cuando no hay ninguna | Una respuesta vacía | Ninguna respuesta |
| Un jugador muerto que aún no ha reaparecido | Puede chatear y ejecutar comandos | No puede |
| Lo primero que aparece en el mundo cuando muere un mob | Sus objetos | Su experiencia |
| Lo primero que ocurre cuando muere un jugador | El mensaje, y después caen sus objetos | Caen sus objetos, y después el mensaje |
| Un menú abierto cuando muere su jugador | Sigue abierto hasta que desaparece el cuerpo, un segundo después | Se cierra en el momento, y lo que hay en el cursor o en una cuadrícula de fabricación se tira |
| El daño de un tridente lanzado que tiene guardado un `damage` propio | 8, antes de los encantamientos | Lo guardado, antes de los encantamientos |
| Quién recibe los permisos cuando `/op` nombra a alguien que aún no ha entrado, en un servidor que no comprueba cuentas | Quien tenga ese nombre en minúsculas | Quien tenga el nombre tal como se escribe |
| Dónde oyen los demás que se coloca un bloque | En el bloque nuevo | En el bloque en el que se hizo clic |
| El UUID de un mundo nuevo que crea un plugin así | Siempre el mismo para un mundo con ese nombre | Uno aleatorio, guardado en la carpeta del mundo |
| Una copia de la carpeta de un mundo abierto que aún tiene el UUID de ese mundo | Un plugin puede abrirla | No se abre, y la consola dice por qué |
| Lo que un plugin pone en la mano de un jugador, o le quita, cuando un bloque está a punto de romperse | Cambia después de que el bloque se rompa | Cambia antes: el bloque suelta según lo que haya entonces en la mano, y eso se desgasta |
| Lo que un plugin pone en el inventario de un jugador cuando uno de sus objetos se desgasta o se repara | En ese momento no puede poner nada | Ya está ahí antes de que el objeto se desgaste o se repare |
| Lo que hace en un bloque un objeto lanzado, una bola de fuego, un proyectil de shulker o un cohete cuando un plugin así cancela el impacto | Desaparece sin su efecto, y un cohete sigue volando | Tiene su efecto, y solo el bloque queda como estaba |
| Los tiempos de un horno o un soporte para pociones que un plugin cambia desde el menú que un jugador tiene abierto | Solo se muestran, hasta que el bloque envía los suyos un tick después | Se cambian en el bloque, que sigue desde ahí |
| Lo que reciben los demás de una caja de shulker, un cofre, un saco o una ballesta cargada que alguien lleva en la mano o puesta, o que está en el suelo o en un marco | Todo lo que contiene | Una caja vacía, un saco con papel según lo lleno que esté y una ballesta con una flecha o un cohete normal. Quien lo tiene en el inventario lo ve todo |
| Lo que se le envía al cliente de un jugador cuando su armadura o su mano secundaria cambian con un menú abierto | Nada hasta que se cierra el menú | Cada cambio, un tick después |
| El nombre con el que se ve a un jugador | El nombre con el que entró | Un plugin puede cambiarlo hasta que el jugador sale. Los permisos y los datos guardados siguen siendo los de su propia cuenta |

Todo lo demás sigue como en el juego, y en un servidor sin un plugin así también sigue así todo esto. Para mantener también estas cosas como en el juego, pon `follow-paper=false` en `calcite.properties`. El valor predeterminado es `true`. Un plugin convertido que cuente con alguna de ellas puede funcionar entonces de otra forma que en Paper.

Algunos plugins se necesitan entre sí. Unos usan las clases de otro plugin, y otros consultan a los demás antes de hacer algunas cosas por sí mismos. Uno que tala árboles enteros consulta por cada bloque, para que un plugin que protege terrenos pueda negarse. En Calcite ambas cosas solo funcionan dentro de un mismo paquete, así que, si se convierten por separado, el primero rompe bloques en terrenos protegidos. Para convertir todos los plugins de un servidor, pon sus jar en una carpeta y ejecuta `calx tools/jar2calcite.calx CARPETA --each plugins`. Los plugins que se necesitan quedan entonces en un mismo paquete, y cada uno de los demás recibe el suyo. El conversor dice cuáles van juntos y por qué, y a qué plugins se sigue sin consultar sobre algo. El registro del servidor también los nombra.

Para actualizar un plugin que comparte paquete con otros, sustituye su jar por el nuevo y ejecuta de nuevo el mismo comando, ya que todos los plugins de un paquete deben convertirse juntos. Una llamada que tarda demasiado termina con un error en el registro, y los plugins siguen. Por defecto ocurre a los 12,5 segundos, la mitad de `crash-hang-seconds`. En una máquina lenta con plugins pesados, pon `crash-hang-seconds=60` en `calcite.properties`, y una llamada podrá durar 30 segundos. Los jugadores cuyo cliente no recibe nada durante 30 segundos pierden la conexión de todos modos. Si uno de ellos falla, o su llamada no termina ni así, se detienen todos los de ese paquete hasta que lo recargues. Un paquete admite como máximo 256 MiB de código. Si no caben todos los plugins que se consultan entre sí, se mantienen juntos primero los que consultan sobre bloques y luego los que consultan sobre daño y teletransportes. Si añades `--apart`, solo comparten paquete los plugins que necesitan las clases de otro. Para poner todos los plugins en un solo paquete, ejecuta `calx tools/jar2calcite.calx CARPETA plugins/converted.calcite`. Ocupa más memoria y tarda más en cargarse.

El primer inicio con un plugin nuevo o actualizado lo compila, y eso tarda más y necesita más memoria que los inicios posteriores. Seis plugins tardaron unos 30 segundos en un i9-13900K con 8 hilos, y usaron como máximo 0,8 GiB con un paquete cada uno. En un solo paquete tardaron unos 40 segundos y usaron 2 GiB. Los inicios posteriores tardaron menos de un segundo y usaron como máximo 0,4 GiB. El registro avisa antes de que el servidor compile un plugin que necesita más memoria de la que hay libre.

Si el registro dice que un plugin se convirtió con un conversor antiguo, convierte de nuevo su jar.

### Páginas web de plugins {#plugin-web-pages}

Los plugins con la capacidad `web` pueden tener páginas web, como un mapa, en la dirección con la que entran los jugadores: `http://play.example.com:25565`. Las páginas están en el propio puerto del juego, así que no hay que abrir ningún otro. Si creas plugins, consulta [Páginas web](../plugins/web-pages.md).

| Ajuste | Por defecto | Qué define |
| --- | --- | --- |
| `plugin-web` | `true` | Si los plugins pueden tener páginas web |
| `plugin-web-url` | vacío | Dónde encuentran las páginas los navegadores, para cuando no pueden usar la dirección con la que entran los jugadores. Los enlaces que dan los plugins empiezan por ella. Si tiene una ruta, lo que reenvíe las solicitudes debe quitarla |
| `plugin-web-bind` | vacío | Dirección y puerto propios para las páginas, como `0.0.0.0:8100`. Si está vacío, están en el puerto del juego. Si solo esta máquina llega a esa dirección, configura también `plugin-web-url` |
| `plugin-web-connections-per-address` | `32` | Cuántas conexiones a las páginas puede tener a la vez una misma IP pública. `0` significa sin límite |

- **HTTPS:** Las páginas se envían por HTTP sin cifrar, así que cualquiera que esté en el camino puede leerlas, incluidos los inicios de sesión. Para tener HTTPS, pon delante un servidor web como Caddy o nginx. Haz que reenvíe las solicitudes al puerto del juego o a `plugin-web-bind` sin cambiar la cabecera `Host`, y pon su dirección `https://` en `plugin-web-url`. Entonces todas las visitas parecen venir del servidor web.
- **Velocity:** Los navegadores no llegan a las páginas a través del proxy. Pon en `plugin-web-url` una dirección que llegue directamente a este servidor, o un servidor web que le reenvíe las solicitudes.
- **Seguridad:** Un plugin con `web` elige un programa de esta máquina al que podrán llegar las visitas. Con `require-trusted-plugins=true`, solo la reciben los plugins de `trusted-plugins` y los que tú autorices.
- **Carga:** Las páginas tienen su propio hilo, así que las visitas no ralentizan el juego, pero comparten el ancho de banda del servidor. Entre todas tienen como máximo 1000 conexiones y 64 MiB de memoria para lo que espera a enviarse. En Linux y macOS, cada conexión usa dos descriptores de archivo. Calcite sube su propio límite para ellos, pero caben menos conexiones si `ulimit -Hn` es inferior a 2512.
- **Reinicios:** Con `crash-keep-players` activado, las páginas siguen en pie tras un fallo y un reinicio en caliente en Linux y macOS. Sin él, las páginas abiertas se cortan y los navegadores tienen que volver a conectarse.
- **Windows:** Las páginas del puerto del juego pueden tener que esperar a un tick largo. Con `plugin-web-bind`, no.

### Agentes de IA {#ai-agents}

Con `agent-tools=true`, agentes de IA como Claude Code y Codex pueden usar el servidor por MCP, cada uno con su propia clave. Está desactivado por defecto.

1. Pon `agent-tools=true` y reinicia. El registro indica dónde se conectan los agentes: `http://localhost:25585/mcp`, o en `management-server-port` si has puesto uno.
2. Escribe `agents add <name> <level>` en la consola. La clave se guarda en `agents/<name>.key`.
3. Dale al agente la dirección, y la clave como bearer token: `Authorization: Bearer <key>`.

El nivel es `look`, `play` o `full`. Cada uno tiene también las herramientas de los anteriores.

- **`look`** muestra cómo va el servidor y quién está conectado, los tiempos de tick, la memoria y lo que cuesta cada plugin, el registro y la configuración, y los bloques, las entidades y un mapa de una zona. No cambia nada.
- **`play`** tiene además un jugador propio, llamado `AI-<name>`, que entra, mira a su alrededor, camina, chatea, rompe y coloca bloques, usa objetos, lucha, abre contenedores y fabrica. No necesita cuenta de Minecraft ni se comprueba en la lista blanca, pero puedes expulsarlo y banearlo. No ocupa la plaza de ningún jugador y no hace falta que duerma. Juegan 8 a la vez como máximo. Cada agente tiene un solo jugador, así que para tener otro hay que añadir otro agente. Sale cuando su agente lleva 10 minutos sin usarlo y cuando el servidor se reinicia o vuelve a un momento. El jugador no ve a través de las paredes, pero las herramientas de `look` sí.
- **`full`** ejecuta comandos como la consola, cambia la configuración y hace correr ticks. Dáselo solo a un agente al que confiarías la consola. Los operadores ven lo que hacen sus comandos. No puede usar `/agents`. Como por RCON, solo puede actualizar Calcite y cambiar plugins con `restart-into-from-rcon=true`. También puede [guardar un momento](#moments) del servidor y volver a él.
- **Plugins:** Con `full`, un agente también puede escribir plugins en Calx, compilarlos y ponerlos en el servidor. Para eso hace falta [Calx](https://calxlang.com) en el ordenador del servidor. Un plugin puede cambiar cualquier cosa del juego, así que da `full` solo a un agente al que confiarías todo el servidor. Los plugins de los agentes se ejecutan como WebAssembly en un entorno aislado, y su código está en `agents/plugins/`. Uno nuevo se inicia en el próximo reinicio. Estas herramientas no tocan tus demás plugins. Nada de esto necesita `restart-into-from-rcon`.

- **Quién puede conectarse:** Solo los programas de este equipo. Para otros, pon en `management-server-host` una dirección a la que lleguen y en `management-server-tls-keystore` tu certificado. Sin TLS, los agentes no pueden conectarse ahí.
- **Con el servidor de gestión activado:** Los agentes usan su dirección y su puerto. Configura `management-server-port`, porque 0 elige uno nuevo en cada arranque.
- **Registro:** Lo que hace cada agente queda en `logs/agents/<name>.log`.
- **Secretos:** Los agentes nunca ven contraseñas ni claves. El texto que escribieron los jugadores va marcado como suyo, para que un agente lo distinga del tuyo. Sí ven el resto del registro y de la configuración, como las direcciones IP de los jugadores y la semilla del mundo.
- **Eliminar uno:** `agents remove <name>`. Su clave deja de funcionar al instante.

### Momentos {#moments}

`/moment save <name>` guarda el servidor entero tal como está: todas las dimensiones, los jugadores y lo que guardan los plugins. `/moment back <name>` lo devuelve a ese punto con los jugadores conectados, que ven una pantalla de carga. Sirve para probar algo y deshacerlo, y requiere nivel de permisos 4 o la consola.

- **Después de volver:** El juego queda congelado hasta `/tick unfreeze`. Para que siga al instante, usa `/moment back <name> run`.
- **Lo que se queda como está:** Calcite, los plugins y su `config.toml`, la configuración, los operadores, la lista blanca, los baneos y los agentes.
- **Deshacerlo:** El servidor de antes se guarda como el momento `before-going-back`. La siguiente vuelta lo reemplaza.
- **Lo que no se puede deshacer:** Lo que un plugin hizo por la red y los archivos que un plugin nativo guarda por su cuenta. `save_moment` y `list_moments` le dicen a un agente qué plugins pueden haberlo hecho.
- **Lo que empieza de nuevo:** Lo que perseguía un mob, un cofre abierto o un bloque a medio romper, como tras un reinicio.
- **Espacio:** Los momentos están en la carpeta `moments`, 10 como máximo, más `before-going-back`. Los archivos que no cambiaron se comparten entre ellos si el disco lo permite. Tiene que quedar 1 GB libre.
- **Cuándo se rechaza:** Un plugin de almacenamiento guarda el mundo del servidor, se están grabando las entradas, el disco está demasiado lleno, o una carpeta que hay que mover contiene un enlace o es un disco aparte. Volver también se rechaza si el momento es de otro mundo o de otra versión de Minecraft, o si falta un plugin que generó su terreno.
- **En Windows y con `hot-restart=false`:** El servidor se detiene y arranca de nuevo para volver, así que los jugadores tienen que entrar otra vez. Con `crash-guard=false` no puede.

Los momentos no son copias de seguridad, porque están en el mismo disco que el mundo.

### El directorio de plugins {#the-plugin-directory}

`update --plugins` descarga una lista de claves y un índice firmados de un directorio de plugins. Actualiza los paquetes `.calcite` instalados que figuran en ese índice a versiones posteriores aprobadas, aunque el binario del servidor ya esté al día. Antes de instalar, comprueba el ID, la versión y el SHA-256 exactos que se aprobaron. `--force` no omite la aprobación. Si el directorio retiró después una versión instalada, lo avisa y la deja como está. Un plugin en ejecución se recarga al momento si se puede; si no, su versión anterior sigue hasta el próximo reinicio. El servidor solo se reinicia por sí mismo cuando también se actualiza Calcite. Las actualizaciones programadas no instalan plugins. [`/plugin`](installing-plugins.md) solo instala desde el directorio oficial.

Tres ajustes de `calcite.properties` eligen el directorio:

| Ajuste | Por defecto | Qué indica |
| --- | --- | --- |
| `plugin-directory-url` | `https://plugins.calcitemc.com/` | De dónde se descargan `keys.json`, `index.json` y `blobs/`: `https://` y terminada en `/`, o `http://` solo en esta máquina |
| `plugin-directory-id` | `official` | El ID que nombran las firmas del directorio |
| `plugin-directory-root-keys` | vacío | Las claves raíz de un directorio que no sea el oficial: cada una un ID de clave, un espacio y la clave pública en 64 dígitos hexadecimales en minúsculas, separadas por comas |

El directorio oficial, `official`, solo se verifica con las claves raíz incluidas en Calcite. Ningún ajuste le añade una: poner claves raíz junto a él detiene `update --plugins`. Con otra dirección es un espejo, comprobado con esas mismas claves.

Un directorio propio necesita su propio ID, su dirección y al menos una clave raíz. `calx src/directory/keys.calx public ROOT.pem` muestra la clave pública de una clave raíz. Un ID que sea `official` con otras mayúsculas, como `Official`, se rechaza.

Unos ajustes que no se pueden usar no detienen el servidor: al arrancar registra qué falla, y `update --plugins` se detiene con ese motivo, sin actualizar Calcite, hasta que se corrijan. Lo que se vio de cada directorio se guarda en `plugin-directory/` junto al mundo, por su ID.

#### Firmar un directorio estático {#signing-a-static-directory}

Un directorio propio puede ser archivos simples en un alojamiento estático, firmados a partir de una carpeta de paquetes `.calcite` con `keys.calx sign-index`:

1. Crea las claves. `calx src/directory/keys.calx dev --dir DIR` crea unas desechables para pruebas en `DIR` (una clave raíz, una clave en línea y una lista de claves) y muestra el ID del directorio, `dev`, y la clave raíz para `plugin-directory-root-keys`. Para un directorio real, crea las dos claves con `keys.calx new`, guarda la clave raíz sin conexión y firma la lista de claves con `keys.calx sign-keys`. Sus opciones están al principio de `src/directory/keys.calx`.
2. Firma el índice:

   ```sh
   calx src/directory/keys.calx sign-index --online ONLINE.pem --online-id ID --keys keys.json \
       --directory ID --bundles BUNDLES --state STATE --out OUT
   ```

   Cada paquete nuevo de `BUNDLES` se comprueba como el directorio oficial comprueba una subida, y se lista. `OUT` recibe `keys.json`, `index.json` y `blobs/`.
3. Sube `OUT` tal cual y pon en `plugin-directory-url` su dirección, en `plugin-directory-id` el ID y en `plugin-directory-root-keys` la clave raíz.

Guarda `STATE` y no lo sirvas: cada índice se numera a partir del último que firmó, y Calcite rechaza un índice más antiguo, u otro con el mismo número. Si pierdes `STATE`, haz que la raíz firme una lista de claves con `--index-floor` por encima del último índice. Un índice vale 7 días, o menos con `--days`, y nunca más allá del fin de la clave en línea en la lista de claves, así que vuelve a firmar antes de que caduque. Los paquetes nuevos se listan por orden de nombre de archivo, y Calcite toma el último listado de un plugin como su versión más reciente. Una versión sigue listada después de que su paquete salga de `BUNDLES`, hasta que `--withdraw SHA256` la retira para siempre. `--reason TEXT` guarda el motivo en `STATE` con cada versión que retira. `sign-index` no escribe nada en `OUT` cuando se rechaza un paquete o el índice de allí lo retiró, la lista de claves es más antigua que la que hay allí, el índice tendría un número igual o menor que el de allí, u `OUT` contiene algo que no sean los archivos del directorio.

### Migración de archivos de plugins {#migrating-plugin-files}

Si actualizas desde una versión en la que la API de archivos de los plugins usaba directamente `plugins/<id>/`, Calcite no moverá los archivos existentes de forma automática.

1. Detén el servidor y haz una copia de seguridad de `plugins/`.
2. Mueve a `plugins/<id>/files/` solo los archivos de datos a los que el plugin accede mediante la API de archivos. Deja en su sitio los manifiestos (`plugin.toml`), los binarios, la configuración (`config.toml`) y las bases de datos SQLite (`plugin.sqlite`).
3. Conserva cada ruta relativa. Por ejemplo, crea `plugins/maps/files/tiles/` si hace falta y mueve `plugins/maps/tiles/spawn.json` a `plugins/maps/files/tiles/spawn.json`. Si el archivo de destino ya existe, no lo sobrescribas. Compara ambas copias y resuelve las diferencias antes de reiniciar el servidor.
