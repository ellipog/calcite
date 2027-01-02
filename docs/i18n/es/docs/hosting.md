---
title: Reinicios, fallos y alojamiento
description: Reinicios en caliente, recuperación ante fallos, diario de rescate y alojamiento.
---

# Alojamiento de Calcite

Calcite es código abierto bajo la [Licencia MIT](../../../../LICENSE). Cualquiera puede ejecutar u ofrecer Calcite, incluidas empresas de alojamiento y paneles de control, sin licencia aparte ni registro. Conserva `LICENSE` y `NOTICE` en las copias que distribuyas, como exige la Licencia MIT.

Para el directorio de plugins y el sitio de publicación, consulta la [guía de operaciones de Store](../../../store-operations.md) (en inglés).

## Reinicios en caliente {#hot-restarts}

Un reinicio en caliente sustituye el servidor en ejecución por un proceso nuevo, con una compilación nueva o la misma, manteniendo conectados a los jugadores. No ven pantalla de carga ni se les vuelven a enviar sus chunks, salvo con las menas falsas (`hide-ores-decoys`) activadas. El mundo se detiene un instante, aproximadamente lo que dura un pico de lag, y luego la partida sigue.

Formas de iniciar uno:

- `restart` en la consola, o `/restart` para un operador de nivel 4;
- `restart into <path>` en la consola, que inicia el programa en esa ruta en lugar de `restart-binary`. RCON solo puede usarlo con `restart-into-from-rcon=true`, y los jugadores no pueden;
- `restart transfer`, que envía a los jugadores al nuevo proceso mediante transferencia, igual que cuando no se pueden trasladar directamente (ver abajo);
- SIGUSR2, como `kill -USR2 <pid>` o `docker kill --signal USR2 <container>`.

SIGTERM, SIGINT y SIGHUP siguen deteniendo el servidor.

Los reinicios en caliente requieren Linux o macOS, y están probados en Linux. En Windows y cuando el servidor graba sus entradas (`record-inputs`), `restart` detiene el servidor y luego lo vuelve a iniciar ([Reinicios que detienen antes el servidor](#restarts-that-stop-first)). Los jugadores conectados a través de un plugin que traduce su versión del protocolo también siguen conectados si el plugin puede volver a hacerse cargo de la conexión. Si no, se les pide volver a entrar.

### Qué ocurre {#what-happens}

1. En un reinicio en caliente directo, el servidor antiguo inicia de inmediato el programa nuevo como proceso hijo con `--prewarm`, mientras el servidor antiguo sigue ejecutando ticks. El hijo hereda el socket de escucha, el socket de cada jugador en el mundo, el canal del retenedor y un canal privado de control. Antes de iniciarlo, el servidor antiguo toma una instantánea de los archivos que el hijo lee y que el servidor en marcha puede escribir (`server.properties`, `calcite.properties`, `ops.json`, `whitelist.json`, `banned-players.json`, `banned-ips.json` y `usercache.json`). El hijo abre la carpeta del mundo sin tomar su bloqueo, deja intacto `server.properties` y retiene sus líneas de registro. Arranca hasta todo lo que no cambia mientras el servidor antiguo sigue en marcha (datapacks, registros, generadores de mundo, datos de bloques y mobs, códecs de objetos y tablas de botín), avisa por el canal de control de que está precalentado y espera. Mientras tanto, el servidor antiguo guarda los chunks que cambiaron desde su último guardado, durante un máximo de 15 segundos, para que quede menos por guardar cuando se congele. Un `stop` mientras se precalienta cancela el precalentamiento y detiene al hijo, y otro `restart` espera.
2. Cuando el hijo avisa de que está precalentado y ese guardado ha terminado, el servidor antiguo se congela. Con `restart-messages` activado, los jugadores ven sobre su barra rápida: "Restarting… back in a moment". Por defecto no se les muestra ningún aviso durante un reinicio en caliente. El servidor deja de ejecutar ticks y deja de leer lo que envían los jugadores, que queda sin leer en los búferes del sistema. Lo que ya había leído y aún no había procesado se procesa primero, igual que habría hecho el siguiente tick, y se envían los bloques cambiados desde el último tick. También deja de aceptar conexiones, así que las nuevas esperan en la cola del sistema para el proceso que continúe. Se cierra la pantalla abierta de cada jugador, devolviendo a su inventario lo que tenía en el cursor o en la cuadrícula de fabricación. A las conexiones que aún están iniciando sesión o configurándose se les pide volver a entrar en un momento.
3. El mundo se guarda igual que con `stop`, pero sin descargar nada: jugadores, chunks, entidades, puntos de interés, datos del mundo y `level.dat`. El servidor espera hasta que todo esté en disco (hasta 30 segundos) y envía la hora a los clientes cada 10 segundos mientras tanto, para que un guardado lento no los desconecte por tiempo de espera. Luego les envía la hora una vez más. A partir de aquí el servidor antiguo no escribe ni lee los archivos del mundo, incluida la generación de mundo, a menos que el reinicio falle y deba continuar, en cuyo caso los lee de nuevo. Su diario de rescate se elimina primero, igual que en una parada limpia, y el proceso nuevo inicia el suyo; si el servidor antiguo continúa, vuelve a iniciar su diario. Después el servidor antiguo libera el bloqueo del mundo.
4. Antes de entregar nada al hijo precalentado, el servidor antiguo comprueba que todos los jugadores presentes ahora en el mundo ya se le hubieran entregado al comenzar el precalentamiento, y que ninguno de los archivos de la instantánea haya cambiado desde entonces. Si un jugador salió durante el precalentamiento, el servidor antiguo indica primero su socket para que el hijo lo cierre. A continuación envía por el canal de control el estado de conexión de cada jugador: el estado de cifrado en ambas direcciones a mitad de flujo, el umbral de compresión, los paquetes llegados y aún no leídos, los bytes ya enviados a la conexión del jugador que el sistema aún no había despachado (que el hijo envía primero), el keep-alive, el ID de entidad del jugador, los chunks que ya tiene su cliente, las confirmaciones pendientes de teletransporte y cambios de bloque, el bloque que está rompiendo, los IDs de contenedores, la sesión de chat y la cadena de firmas, las firmas de chat que conserva su cliente y los enfriamientos de objetos.
5. Al recibir el traspaso, el hijo cierra los sockets de los jugadores que salieron, vuelca las líneas de registro que había retenido, escribe `server.properties`, toma el bloqueo del mundo y vuelve a leer `level.dat` tal como lo dejó el congelamiento. Si cambiaron los datapacks habilitados o deshabilitados, las funciones habilitadas o la configuración del generador del mundo desde que comenzó el precalentamiento, informa el motivo y se detiene para que el servidor antiguo continúe. Solo entonces lee los datos guardados (reglas de juego, marcadores, asaltos y el resto) y los jugadores, de modo que nada de lo guardado durante el congelamiento se lea desactualizado. Prepara los chunks y avances de cada jugador y avisa que está listo. Si no puede continuar, por ejemplo porque los ajustes de su servidor de gestión son incorrectos o tendría que actualizar los archivos del mundo, informa el motivo antes de escribir en los archivos del mundo. Hasta que recibe la orden de continuar, nadie lee ni escribe en el socket de un jugador salvo el servidor antiguo.
6. El servidor antiguo detiene RCON, el puerto de query y el servidor de gestión para que el hijo pueda escuchar en esos puertos, y le indica al hijo que tome el relevo. El hijo toma el control de los sockets y reconecta a cada jugador tal como su cliente ya lo tiene, sin reenviar nada que ya posea. El cliente recibe copias frescas de las entidades a su alrededor, sus barras de jefe, el árbol de comandos, su inventario y todo lo que haya cambiado desde que entró (ver abajo). Lo que envió cada jugador se lee una vez cargados los chunks a su alrededor, de modo que ninguna acción caiga en un chunk que el servidor todavía no tiene. Con `restart-messages` activado, los jugadores ven "Back! (restart took 312 ms)".
7. El hijo confirma que está en marcha tras llevar 3 segundos funcionando. Hasta entonces el servidor antiguo espera sin ejecutar ticks y sigue leyendo la consola, reenviando al hijo lo que se escriba, incluidos los comandos escritos durante el guardado. El hijo pasa a leer la consola por sí mismo cuando el servidor antiguo termina, así que nunca la leen ambos a la vez. Un reinicio pedido durante esos segundos espera a que el servidor antiguo termine. Un `stop` detiene al hijo y el servidor antiguo suelta el control.

Cuando el proceso precalentado no se puede usar:

- Si el hijo en precalentamiento no avisa de que está precalentado en `restart-timeout` segundos, el servidor antiguo lo cancela y lo mata, registra el motivo en una línea que empieza por `**** RESTART FAILED` y continúa con sus jugadores sin llegar a congelarse. Con `restart-messages` activado, los jugadores ven "Restart failed, the server runs on".
- Si el hijo en precalentamiento termina antes o responde algo distinto a precalentado (por ejemplo, una compilación anterior sin `--prewarm`), o si un jugador entra durante el precalentamiento (incluso en un número de socket que usaba un jugador que salió), el servidor antiguo lo cancela y lo mata, y ejecuta el reinicio sin precalentamiento: se congela, guarda y arranca el programa nuevo desde cero tras el congelamiento.
- Si el programa nuevo ni siquiera se puede arrancar para precalentarlo, el servidor antiguo registra una advertencia con el motivo que da el sistema y ejecuta el reinicio sin precalentamiento, que intenta arrancarlo de nuevo tras el congelamiento.
- Si un jugador entra durante el congelamiento, o si alguno de los archivos de la instantánea (`server.properties`, `calcite.properties`, `ops.json`, `whitelist.json`, `banned-players.json`, `banned-ips.json` o `usercache.json`) cambió durante el precalentamiento o el congelamiento, el servidor antiguo cancela y mata al hijo precalentado, arranca de nuevo el programa y le entrega el servidor ya congelado.

Si, después del congelamiento, el hijo indica que no puede continuar, no avisa a tiempo que está listo, termina antes o no puede arrancarse (o si el guardado no termina en 30 segundos), el servidor antiguo lo mata, recupera el bloqueo del mundo y continúa con todos los jugadores conectados. La consola muestra el motivo en una línea que empieza por `**** RESTART FAILED`, y con `restart-messages` activado los jugadores ven "Restart failed, the server runs on". A tiempo significa dentro de `restart-timeout` segundos desde que se envía el traspaso tras terminar el guardado, y nunca más de 27 segundos desde la última vez que se envió la hora a los clientes, para que no se desconecten por tiempo de espera.

Un programa subido sin permiso de ejecución lo recupera antes de que el reinicio lo arranque. Si aun así el sistema no arranca el programa nuevo, la línea `**** RESTART FAILED` indica el nombre del error del sistema y qué hacer:

| Error | Causa habitual |
|---|---|
| `EACCES` | El archivo no tiene un permiso de ejecución que el servidor pueda darle, el usuario del servidor no puede abrir alguna carpeta de la ruta, o su unidad está montada con `noexec` |
| `ENOEXEC` | No es un programa que este sistema ejecute: una compilación para otro sistema o CPU, un script sin línea `#!`, o una subida que no terminó |
| `ENOENT` | El archivo está, pero falta algo que necesita para ejecutarse: el intérprete de la línea `#!` de un script, o el cargador o la biblioteca de C que necesita una compilación para otro sistema |
| `EPERM` | Una política de seguridad como SELinux, AppArmor o el perfil seccomp de un contenedor, o los atributos del archivo, impiden ejecutarlo |
| `ETXTBSY` | El archivo aún está abierto para escritura, como durante una subida |

Si el hijo termina, o no confirma que está en marcha en 60 segundos después de recibir el relevo, el servidor antiguo retoma el servidor: mata al hijo, recupera el bloqueo del mundo, vuelve a escuchar y reinicia RCON y el puerto de query. El servidor de gestión permanece apagado hasta el siguiente reinicio. Como las conexiones de los jugadores ya habían avanzado en el hijo y el servidor antiguo no puede retomar desde ahí, se cierran y los jugadores pueden reconectarse de inmediato. Con el supervisor manteniendo las conexiones ([Jugadores ante un fallo](#players-through-a-crash)), no se cierran: el supervisor retiene a los jugadores igual que ante un fallo, y el servidor antiguo vuelve a configurarlos e iniciar su sesión. Solo se cierran las de los jugadores cuya versión del protocolo traduce un plugin. La consola indica el motivo en una línea que empieza por `**** RESTART FAILED after the new process took over`.

Después de soltar el control, el servidor antiguo termina o, si es el proceso al que espera lo que inició Calcite, se convierte en un retenedor (ver abajo). El proceso nuevo sigue escribiendo en el mismo `logs/latest.log`. Una compilación nueva que falla después de confirmar que está en marcha es un fallo como cualquier otro: consulta [Jugadores ante un fallo](#players-through-a-crash).

### Cuánto tarda {#how-long-it-takes}

El proceso nuevo arranca mientras el servidor antiguo sigue funcionando, y el antiguo solo se detiene cuando el nuevo avisa de que está listo ([D2268](../../../decisions.md)). Así los jugadores esperan al guardado y al relevo, no al arranque de un servidor.

Medido con `src/rig/hot_restart.calx` en la compilación de release, en Linux dentro de Docker bajo WSL 2 con 16 hilos y la máquina sin otra carga: 2 jugadores en línea, cifrados y comprimidos, en un mundo plano nuevo con distancia de visión 4. "Pausa hasta el relevo" va desde que el servidor antiguo dejó de ejecutar ticks hasta que el proceso nuevo recibió a los jugadores, según lo registra el servidor, mediana de 6 ejecuciones.

| Jugadores | Modo | Pausa hasta el relevo |
| --- | --- | --- |
| 2 | `restart` | 142 ms |
| 2 | SIGUSR2 a través del retenedor | 140 ms |
| 2 | un jugador sin leer | 147 ms |
| 2 | tras cambiar `view-distance`, `simulation-distance` y `difficulty`, aplicados en partida | 143 ms |
| 2 | tras cambiar ajustes que los jugadores ya conectados mantienen como estaban | 146 ms |
| 2 | tras cambiar los registros un datapack, ambos jugadores reconfigurados | 140 ms |
| 2 | hacia otra compilación | 143 ms |

Antes de D2268 el proceso nuevo arrancaba solo después de la pausa y los mismos siete casos tardaban de 386 a 871 ms. Un guardado lento sigue alargando la pausa tanto como tarde: con el guardado forzado a tardar 25 s, medido antes de D2268, la pausa fue de 25,3 s y se envió la hora a los clientes cada 10 segundos mientras tanto. Un cliente abandona un servidor del que no recibe nada durante 30 segundos, por lo que la espera al proceso nuevo se cuenta desde la última vez que se envió la hora a los clientes, tras el guardado.

Mientras el proceso nuevo carga el mundo, el antiguo todavía mantiene el suyo, así que durante esos segundos la máquina necesita memoria para dos servidores. En un contenedor con límite de memoria, deja margen para ambos o el OOM killer del kernel podría terminar uno. Si termina el proceso nuevo, el antiguo sigue funcionando con sus jugadores. Si termina primero el antiguo, sus jugadores se desconectan.

### Configuración de los reinicios en caliente {#hot-restart-settings}

En calcite.properties:

| Ajuste | Valor predeterminado | Qué hace |
| --- | --- | --- |
| `hot-restart` | `true` | `false` hace que `restart` envíe a los jugadores al proceso nuevo por transferencia |
| `restart-binary` | vacío | El programa que inicia un reinicio. Se vuelve a leer en cada reinicio. Vacío significa el mismo programa con el que arrancó el servidor, en la misma ruta |
| `restart-into-from-rcon` | `false` | Permite a RCON usar `restart into <path>`, `update` y `upgrade`. Se lee al arrancar el servidor |
| `restart-messages` | `false` | Avisa a los jugadores sobre la barra rápida cuando el servidor reinicia, cuando vuelve con el tiempo que tardó y cuando falla un reinicio, usando los textos de abajo |
| `restart-message-start` | `Restarting… back in a moment` | Se muestra cuando el servidor se congela. Vacío no muestra nada |
| `restart-message-back` | `Back! (restart took {ms} ms)` | Se muestra cuando el proceso nuevo ya tiene a los jugadores. `{ms}` es cuánto tardó el reinicio. Vacío no muestra nada |
| `restart-message-failed` | `Restart failed, the server runs on` | Se muestra cuando falla un reinicio y el servidor sigue en marcha. Vacío no muestra nada |
| `restart-message-missing` | `Restart failed: the new build isn't there` | Se muestra cuando no existe el programa al que reiniciar. Vacío no muestra nada |
| `restart-rejoin-message` | `The server is restarting. Join again in a moment.` | Motivo de desconexión cuando un reinicio no puede mantener conectados a los jugadores y deben volver a entrar. Siempre se muestra; vacío usa el valor predeterminado |
| `restart-timeout` | 15 | Segundos de espera a que el proceso nuevo esté listo antes de recuperar a los jugadores, de 1 a 25 |

La respuesta propia del comando `restart`, "Restarting the server", es retroalimentación de comando, igual que "Stopping the server" de `stop`. El jugador que lo ejecutó la ve si la regla de juego `send_command_feedback` lo permite, y los demás operadores ven "[Name: Restarting the server]" igual que vanilla muestra cualquier comando de operador, o el de la consola cuando `broadcast-console-to-ops` está activado.

### Actualizar {#upgrading}

Coloca la compilación nueva en la ruta desde la que arrancó el servidor, o donde indique `restart-binary`, y ejecuta `restart`. Linux no permite sobrescribir un binario en ejecución ("Text file busy"), así que copia la compilación nueva junto a él y renómbrala encima: `cp calcite-new /srv/mc/calcite.tmp && mv /srv/mc/calcite.tmp /srv/mc/calcite`. Si el archivo nuevo no tiene permiso de ejecución, como tras subirlo por SFTP o con el gestor de archivos de un panel, el reinicio se lo da a su propietario. El proceso en ejecución conserva abierto el archivo anterior, y el reinicio arranca el nuevo. El reinicio ejecuta la ruta en sí, no el destino al que apuntaba un enlace simbólico al arrancar, así que actualizar un enlace hacia la compilación nueva también funciona. Para probar una compilación sin reemplazar nada, usa `restart into /path/to/calcite`. Si falla al iniciar, el servidor antiguo sigue funcionando.

Una compilación que tuviera que actualizar los archivos del mundo en disco no puede tomar el relevo mientras el servidor antiguo los tiene abiertos, así que el servidor antiguo sigue funcionando y lo informa: detén el servidor e inicia la compilación nueva normalmente.

### Qué cambió desde que los jugadores entraron {#what-changed-since-the-players-joined}

Un ajuste modificado antes del reinicio, o una compilación nueva, puede hacer que el proceso nuevo informe a los clientes algo distinto de lo que recibieron al entrar. Registra qué cambió en una línea que empieza por `Changed since the clients joined`, y aplica cada cambio de una de tres maneras. Ninguna desconecta a nadie.

**En partida.** El proceso nuevo envía los mismos paquetes que vanilla envía cuando cambia lo mismo en un servidor en marcha:

| Qué cambió | Qué reciben los jugadores |
| --- | --- |
| `view-distance`, `force-view-distance` | El nuevo radio y los chunks necesarios si es más amplio; si es más estrecho, se descartan los que quedan fuera |
| `simulation-distance` | La nueva distancia de simulación |
| `difficulty` | La nueva dificultad |
| `op-permission-level`, operadores | Su nivel de permisos y el árbol de comandos |
| Las reglas de juego `reduced_debug_info`, `immediate_respawn` y `limited_crafting` | Su evento de entidad y eventos de juego |
| `motd`, `server-icon.png` | Los datos del servidor |
| `bug-report-link` | Los enlaces del servidor |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `resource-pack-prompt`, `require-resource-pack` | Se retira el paquete anterior y se ofrece el nuevo. Rechazar un paquete obligatorio desconecta, igual que al entrar |
| El paquete creado con las carpetas `assets/` de los plugins, `plugin-resource-pack-assets` | Si cambió su contenido, se retira el paquete anterior y se ofrece el nuevo. Si no, los jugadores conservan el que tienen |
| `max-world-size`, el borde del mundo | El borde del mundo |
| `hide-ores`, `hide-ores-decoys`, `hide-ores-raycast`, `hide-ores-extra-blocks` | Sus chunks otra vez, primero los más cercanos: tantos datos como al entrar. Con `hide-ores-decoys` activado pasa en cada reinicio en caliente, porque cada proceso coloca sus propias menas falsas |
| Etiquetas, recetas y avances, de datapacks o una compilación nueva | Las etiquetas, recetas, el libro de recetas y los avances |
| Los canales que registran los plugins | La lista nueva |
| Cualquier otra cosa en partida | Se vuelven a enviar la lista de jugadores, la hora, el clima, el punto de aparición, la frecuencia de ticks, la salud, la experiencia, los efectos, los atributos, las barras de jefe, los comandos y el inventario |

Estos ajustes no notifican nada a los clientes y se aplican desde el arranque del proceso nuevo: `allow-flight`, `allowed-connection-ids`, `broadcast-console-to-ops`, `broadcast-rcon-to-ops`, `chat-spam-threshold-seconds`, `command-spam-threshold-seconds`, `enable-legacy-status`, `enable-status`, `entity-broadcast-range-percentage`, `function-permission-level`, `hide-online-players`, `key-rotation-period-seconds`, `log-ips`, `max-chained-neighbor-updates`, `max-tick-time`, `pause-when-empty-seconds`, `player-idle-timeout`, `rate-limit`, `region-file-compression`, `spawn-protection`, `status-contact-details`, `sync-chunk-writes`, `text-filtering-config`, `text-filtering-version`; los listeners `enable-query`, `query.port`, `enable-rcon`, `rcon.port`, `rcon.password`, `management-server-*`, `status-heartbeat-interval`; y todos los ajustes de calcite.properties que las demás tablas de esta sección no nombran. `crash-guard` y `crash-keep-players` solo se leen cuando arranca el proceso que iniciaste, así que un reinicio no los cambia.

**Se conserva para los jugadores ya conectados.** Cada conexión mantiene lo que se le asignó al iniciar sesión, y el nuevo valor se aplica a los inicios de sesión posteriores:

| Qué cambió | Para los jugadores ya conectados |
| --- | --- |
| `network-compression-threshold` | Cada uno mantiene el umbral que recibió |
| `enforce-secure-profile` | Cada uno mantiene lo acordado al iniciar sesión, y su chat se valida según eso |
| `online-mode`, `prevent-proxy-connections`, `velocity-forwarding`, `velocity-secret`, `login-throttle`, `pending-connections-per-address`, `accepts-transfers` | Nada: ya pasaron la fase de inicio de sesión |
| `max-players` | No se expulsa a nadie ya conectado |
| `white-list`, `enforce-whitelist` | No se expulsa a nadie ya conectado |
| `gamemode`, `force-gamemode` | Nada: se aplican cuando entran los jugadores |
| `enable-code-of-conduct` y sus textos | Nada: se aplican cuando entran los jugadores |
| `server-ip`, `server-port` | Permanecen; las conexiones nuevas van a la dirección y al puerto nuevos |
| El par de claves del servidor, generado en cada arranque | Cada uno mantiene el cifrado ya establecido |
| La marca (brand), que identifica la compilación | Aparece en la pantalla de depuración de los jugadores que entren después o sean reconfigurados |

**Reconfigurados.** Cambios que solo la fase de configuración y un nuevo inicio de sesión comunican al cliente. A cada jugador se le envía de vuelta a la fase de configuración en la misma conexión con los valores del proceso nuevo, y vuelve a entrar a la partida: una breve pantalla de carga, sin desconexión y sin avisos de salida o entrada. Vuelve en la misma posición, con el inventario y sobre la montura o vehículo que tenía, según lo que guardó el servidor antiguo al congelarse. Su pantalla abierta se cerró, como en cualquier reinicio en caliente.

| Qué cambió |
| --- |
| `hardcore` |
| Las dimensiones, por ejemplo un datapack que añade o quita una |
| Los registros, por ejemplo un datapack que cambia una variante de cuadro, un bioma o un tipo de dimensión, o una compilación nueva con otros registros |
| Las funciones habilitadas, como un paquete de características |
| Los bloques, objetos, entidades y demás que registran los plugins, por ejemplo al añadir, quitar o actualizar un plugin |
| Un registro de un datapack que un plugin envía a los clientes con su mod |
| `level-name`, otro mundo |
| Algo que la compilación anterior envió a los clientes y esta compilación no conoce |

`level-seed`, `level-type`, `generator-settings`, `generate-structures`, `initial-enabled-packs` e `initial-disabled-packs` solo se usan al crear un mundo, así que no cambian nada en un mundo existente. `use-native-transport` y `enable-jmx-monitoring` no hacen nada en Calcite.

Los jugadores solo son desconectados cuando el proceso nuevo no puede continuar sus conexiones en absoluto: los clientes hablan un protocolo que no soporta (una versión nueva del juego), no puede leer el formato del traspaso, se pidió `restart transfer`, un mundo guardado por un plugin de almacenamiento todavía tiene una recuperación pendiente, algo de lo guardado podría no estar en el disco, el mundo se guarda sin el diario de rescate, el servidor corre en Windows o está grabando sus entradas (`record-inputs`). La consola indica cuál es el motivo en las líneas del reinicio, y los jugadores se reenvían por transferencia o se les pide reconectar si `accepts-transfers` está desactivado (ver abajo). Una compilación más antigua a menudo no puede leer lo que le traspasa una más nueva, así que volver a una con un reinicio suele desconectar a los jugadores.

### Reinicios que detienen antes el servidor {#restarts-that-stop-first}

A veces ningún proceso nuevo puede relevar a un servidor que sigue en marcha. Entonces `restart` detiene el servidor como lo hace `stop` y lo vuelve a iniciar cuando ha soltado su mundo. Una actualización hace lo mismo. Ocurre así:

- en Windows;
- mientras el servidor graba sus entradas (`record-inputs`);
- cuando un plugin de almacenamiento guarda el mundo del propio servidor;
- mientras sigue pendiente la recuperación de un mundo creado por un plugin;
- con `sync-chunk-writes=false`, desde que el disco no ha podido con un archivo de región;
- mientras el mundo se guarda sin el diario de rescate, porque este no se podía escribir.

A los jugadores se los devuelve por transferencia o se les pide volver a entrar, como en [Reiniciar por transferencia](#restarting-by-transfer).

El proceso que inicias permanece hasta que se detiene el último servidor, así que un contenedor, un servicio, un panel de hosting o una terminal nunca lo ve terminar ni inicia un segundo servidor. Si mientras tanto se pide que el servidor se detenga, con `stop`, Ctrl+C o una señal, se queda detenido. En Linux y macOS es el supervisor quien vuelve a iniciar el servidor, y con `crash-guard=false` el programa nuevo ocupa el lugar del anterior con el mismo ID de proceso.

En Windows, el proceso que inicias ejecuta el servidor en otro `calcite.exe` y lo espera, así que el Administrador de tareas muestra dos. El primero usa unos 5 MB, deja la consola al servidor y termina con el código de salida del servidor, y `--pidFile` recibe su ID de proceso. Si finalizas cualquiera de los dos en el Administrador de tareas, el servidor termina sin guardar. Con `crash-guard=false` hay un solo proceso. Entonces `restart` detiene el servidor sin volver a iniciarlo, y una actualización inicia el nuevo servidor como un proceso aparte.

### El retenedor {#the-holder}

Con `crash-guard` activado, que es el valor predeterminado en Linux y macOS, el supervisor (consulta [Arrancar de nuevo tras un fallo](#starting-again-after-a-crash)) hace de retenedor desde el inicio: reenvía las señales, recolecta procesos hijo y termina junto con el último servidor, así que nada de lo que sigue hace falta.

Con `crash-guard=false`, el servidor antiguo del primer reinicio en caliente no puede simplemente terminar si algo está esperando a su proceso: PID 1 en un contenedor, un servicio de systemd o una shell ejecutándolo en terminal. Por eso se reemplaza a sí mismo por un proceso pequeño con el mismo PID, que:

- reenvía SIGTERM, SIGINT, SIGHUP y SIGUSR2 al servidor actual, de modo que `docker stop`, `systemctl stop` y Ctrl+C lo detienen como antes, y SIGUSR2 lo reinicia;
- reenvía también una señal de parada que llegue durante el traspaso de un reinicio: una recibida primero por el servidor antiguo pasa al nuevo en el traspaso, y una que llega mientras el retenedor toma su sitio queda esperando;
- recolecta procesos terminados, como debe hacer PID 1;
- termina cuando termina el último servidor, con el mismo código de salida.

Usa unos 6 MB, no abre ningún registro y no escribe nada. Los reinicios posteriores lo reutilizan, así que nunca hay más de uno. Si se mata al retenedor, el servidor detecta el cierre de su canal y se detiene de forma limpia.

### Docker {#docker}

No hace falta nada adicional en un contenedor donde Calcite sea PID 1 con `restart: unless-stopped`:

- el retenedor mantiene vivo el PID 1 entre reinicios, y `docker stop` llega al servidor a través de él;
- un reinicio no escribe nada que no escriba un inicio normal, ni nada fuera de la carpeta del servidor, así que un sistema de archivos raíz de solo lectura funciona;
- con el binario en un volumen, por ejemplo `restart-binary=/data/calcite`, copia allí la compilación nueva y ejecuta `docker kill --signal USR2 calcite`;
- dale tiempo a `docker stop` para guardar, como antes: `--stop-timeout 60`.

### Seguridad {#security}

El canal de control es un par de sockets, no un archivo ni un socket con nombre, así que ningún otro proceso puede conectarse a él. El traspaso, incluidas las claves de conexión, nunca toca el disco, y ninguna clave, estado de cifrado ni clave de chat se escribe jamás en los registros. Los sockets de clientes solo están abiertos en el servidor antiguo y en el proceso nuevo. El retenedor solo mantiene su propio canal. `restart into` ejecuta el programa en esa ruta con el usuario del servidor, por lo que solo puede usarlo la consola, y RCON únicamente con `restart-into-from-rcon=true`. Las rutas se resuelven de forma absoluta respecto a la carpeta del servidor antes de comprobarlas, de modo que el archivo comprobado es el mismo que se ejecuta.

### Qué no traslada un reinicio en caliente {#what-a-hot-restart-doesnt-carry-over}

- Los contenedores abiertos se cierran, igual que en cualquier desconexión. Su contenido se guarda.
- Lo que vanilla no guarda se reinicia igual que en una parada y arranque: un objeto en uso, como un arco tensándose o comida consumiéndose, y `/tick freeze`. Se informa a los clientes la frecuencia de ticks del proceso nuevo y que no está congelado.
- Las entidades que no son jugadores reciben IDs nuevos al cargarse el mundo de nuevo, así que se reenvían a los clientes. Pueden reajustarse a su posición exacta.
- A las conexiones que aún están iniciando sesión o configurándose se les pide volver a entrar.
- Quien está conectado a través de un plugin que traduce su versión del protocolo ve cargar el mundo otra vez durante un momento. Lo que el plugin sabía de su conexión está en el proceso antiguo, así que el nuevo vuelve a pasar su cliente por la configuración y lo deja donde estaba. El jugador vuelve a iniciar sesión, así que un cambio en `unsigned-chat-for-older-versions` se le aplica enseguida.
- Para eso hace falta un plugin que pueda empezar en mitad de una conexión. Con uno que no puede, se les pide volver a entrar. Salen cuando el servidor se congela, guardados como en cualquier desconexión, y si después el reinicio falla, igualmente tienen que volver a entrar.

## Reiniciar por transferencia {#restarting-by-transfer}

Cuando un reinicio no puede entregar las conexiones de los jugadores al proceso nuevo, Calcite devuelve a cada jugador al servidor con el paquete de transferencia de vanilla en lugar de desconectarlo. Eso ocurre cuando la compilación nueva de un reinicio en caliente no puede leer el estado de la anterior o hablar el protocolo de los clientes, con `restart transfer`, en Windows y mientras se graban entradas. Todo lo demás que haya cambiado se aplica a los jugadores trasladados (ver arriba). Un proceso nuevo que falla o no puede arrancar no provoca una transferencia: el servidor antiguo recupera a sus jugadores y sigue adelante. En un reinicio en caliente, el servidor antiguo solo transfiere a sus jugadores cuando el proceso nuevo lleva 3 segundos funcionando; si falla antes, el servidor antiguo los conserva. Los jugadores ven brevemente la pantalla "Conectando al servidor" y vuelven al lugar donde estaban. No ven mensajes de entrada ni de salida, y nadie más los ve tampoco.

Qué ocurre:

1. Se cierra la pantalla abierta de cada jugador como si la hubiera cerrado, devolviendo a su inventario lo que tenía en el cursor o en la cuadrícula de fabricación. Los jugadores dormidos se despiertan.
2. El mundo se guarda: por el reinicio en caliente antes de iniciar el proceso nuevo, o por el propio reinicio cuando no hay proceso nuevo.
3. Cada jugador en el mundo, o aún en configuración, recibe una cookie `calcite:restart` y luego una transferencia al host y puerto al que se conectó, o a `restart-transfer-address` si está definido. El servidor mantiene cada conexión abierta hasta que el cliente lee la transferencia y la cierra, durante un máximo de 5 segundos, leyendo y descartando mientras tanto lo que envíe el cliente. Una conexión cerrada con entrada sin leer se reiniciaría con RST, lo que podría hacer perder la transferencia antes de que el cliente la lea.
4. Se conectan de nuevo y se autentican como siempre. El inicio de sesión pide entonces la cookie. Con una cookie válida, el jugador entra en silencio, en la posición y orientación que tenía, de nuevo sobre lo que estaba montando.

Qué necesita:

- `accepts-transfers=true` en server.properties. Si está desactivado, el servidor rechazaría a los jugadores que vuelven por transferencia, así que en su lugar se les pide reconectar con el texto de `restart-rejoin-message`.
- Algo debe estar ya aceptando conexiones en esa dirección cuando sale la transferencia. Un cliente vanilla se conecta una sola vez, de inmediato, y muestra "No se pudo conectar al servidor" si nada responde. El proceso nuevo de un reinicio en caliente ya tiene el socket de escucha en ese momento. Un reinicio que [detiene antes el servidor](#restarts-that-stop-first) solo transfiere jugadores cuando `restart-transfer-address` apunta a un servidor que responde. De lo contrario reciben el mensaje anterior.

Quién recibe el mensaje en lugar de una transferencia:

- los jugadores que aún están iniciando sesión, porque el protocolo de inicio de sesión no tiene paquete de transferencia;
- los jugadores con una versión anterior a 1.20.5, conectados a través de un plugin que la traduce, porque esas versiones no tienen paquete de transferencia;
- los jugadores conectados a través de un plugin que traduce su versión del protocolo y no puede volver a hacerse cargo de la conexión, cuando un proceso nuevo toma el relevo, porque salen cuando el servidor se congela, antes de que se envíe ninguna transferencia;
- todos, cuando `accepts-transfers` está desactivado;
- todos, detrás de un proxy Velocity (`velocity-forwarding=true`), porque una transferencia los sacaría del proxy.

### restart-transfer-address {#restart-transfer-address}

`restart-transfer-address` en calcite.properties indica adónde enviar a los jugadores en lugar de la dirección a la que se conectaron, en formato `host` o `host:port`. El puerto por defecto es 25565, y una dirección IPv6 va entre corchetes: `[2001:db8::1]:25565`. Defínelo cuando los jugadores deban ir a otro servidor mientras este se reinicia, como un lobby, o cuando la dirección que escriben los jugadores no sirva para devolverlos allí. Antes de transferir a nadie, un reinicio que [detiene antes el servidor](#restarts-that-stop-first) deja de escuchar y comprueba que la dirección acepta conexiones, para que una dirección que apunte al mismo servidor falle la comprobación en lugar de responder por un servidor que se está deteniendo. El servidor vuelve a iniciarse aquí, se haya enviado o no a los jugadores a esa dirección. Para trasladar un servidor de forma definitiva, usa `stop`.

El servidor en esa dirección necesita el mismo `calcite-restart.secret` para dejar entrar a los jugadores en silencio. Sin él entran como cualquier jugador normal. Mantén los relojes de ambas máquinas con pocos segundos de diferencia.

### La cookie y el secreto {#the-cookie-and-the-secret}

La cookie contiene un token con:

- el UUID del jugador;
- cuándo se creó y cuándo caduca (60 segundos después);
- un nonce aleatorio;
- dónde estaba el jugador: dimensión, posición, orientación y el UUID de aquello en lo que iba montado.

Está firmada con HMAC-SHA256 usando un secreto de 32 bytes en `calcite-restart.secret` dentro de la carpeta del servidor. Ese archivo se crea la primera vez que un reinicio lo necesita, legible solo por el usuario del servidor (modo 0600), y se conserva desde entonces. Calcite no usa un archivo de secreto que puedan leer otros usuarios. Lo informa en el registro, y si borras el archivo, el siguiente reinicio crea uno nuevo. Ni el secreto ni los tokens se escriben jamás en el registro. Con `record-inputs` activado, la grabación de entradas contiene los tokens enviados, igual que ya contiene la clave privada del servidor, así que protégela tanto como el secreto.

Un inicio de sesión solo pide la cookie cuando el jugador llega por transferencia y el servidor tiene un secreto. Una cookie se rechaza si:

- su firma no coincide;
- caducó, o indica que fue creada más de 5 segundos en el futuro;
- fue creada para otro jugador;
- ya se usó antes (cada token sirve una sola vez, y un reinicio en caliente traslada los ya usados);
- no es un token válido.

Cuando se rechaza una cookie, el registro dice por qué y el jugador entra como cualquier otro. La cookie nunca sustituye la autenticación: en modo online cada jugador sigue verificándose con el servidor de sesiones de Mojang, y el UUID de la cookie debe coincidir con el perfil autenticado. Solo decide si la entrada es silenciosa y dónde aparece un jugador cuyos datos guardados no tengan posición. Su inventario y todo lo demás provienen de sus datos guardados.

## Plugins en cambios de versión y reversiones {#plugins-across-upgrades-and-rollbacks}

Si se interrumpió una actualización o reversión del binario, no sustituyas a mano el ejecutable por una versión anterior. Puede que no entienda el diario del intercambio y se niegue a arrancar. Deja que una versión que entienda el diario termine la recuperación antes de volver a una versión anterior. No borres el diario: el ejecutable y la biblioteca Wasmtime podrían no corresponderse.

`upgrade` copia `plugins/` y `plugins-data/` en `backups/pre-upgrade-<from>-<timestamp>-plugins/` después de la copia del mundo y antes de cambiar el programa. Si hay plugins que se ejecutan en WASM, para entonces la versión ya se ha descargado, para comprobarlos con su biblioteca Wasmtime. Cada archivo se vuelve a leer y se comprueba con su SHA-256 una vez escrito, y `plugin-set.txt` en la carpeta lista cada archivo con su SHA-256 y su tamaño. La copia se hace con el servidor en marcha, igual que la del mundo. La base de datos propia de cada plugin, `plugins/<id>/plugin.sqlite`, y cada base de datos SQLite que un plugin tenga abierta en su carpeta de datos se copian enteras, con todo lo que el plugin había guardado hasta entonces. Cualquier otro archivo que un plugin esté escribiendo en ese momento puede quedar a medias. Si la copia falla, el cambio de versión se detiene y no cambia nada de lo que está en uso.

Nada devuelve por ti las copias de una actualización de versión. Para volver atrás, detén el servidor y devuelve a mano la copia del mundo y la de los plugins, juntas, como un solo conjunto: la carpeta del mundo desde `backups/pre-upgrade-<from>-<timestamp>/`, y `plugins` y `plugins-data` desde `backups/pre-upgrade-<from>-<timestamp>-plugins/` en lugar de `plugins/` y `plugins-data/` (mueve antes las actuales a otro sitio). Si devuelves una sin la otra, los datos de los plugins no coinciden con el mundo. `upgrade` indica las dos carpetas al guardarlas.

Cada instalación, actualización y eliminación con `plugin` (consulta [Instalar plugins](guide/installing-plugins.md)) y cada actualización de plugins con `update --plugins` deja un punto de restauración en `backups/`, en lugar del anterior. `plugin rollback confirm`, y `update rollback` si Calcite no se ha actualizado por separado desde entonces, devuelve `plugins/` y `plugins-data/` como un solo conjunto en el reinicio, antes de que cargue ningún plugin. Primero comprueba la copia con `plugin-set.txt` y rechaza una dañada. En el reinicio copia lo que hay en ese momento en `backups/plugins-replaced-<time>/`, comprueba esa copia y después coloca las dos carpetas. Si el proceso anterior aún tiene abierto un archivo de alguna de las dos carpetas, espera hasta 20 segundos a que lo suelte. Si un arranque se detiene con una carpeta apartada para eso, el registro indica dónde está, y no se carga ningún plugin hasta que vuelva a su sitio. Una reversión nunca sobrescribe una carpeta `plugins-replaced` anterior. El estado de los plugins del proceso anterior no pasa al nuevo. Si algo falla antes de que estén las dos carpetas, devuelve lo que movió, registra por qué y el servidor arranca con los plugins que tenía. Si después no puede quitar su registro de la reversión, en ese arranque no carga ningún plugin, y el siguiente arranque completo lo intenta de nuevo. Si no puede devolverlos, registra dónde está la copia, no carga ningún plugin en ese arranque ni tras un reinicio en caliente hasta un arranque completo, y el siguiente arranque completo termina o deshace la reversión. La compilación que arranca tras la reversión tiene que incluir esta reversión; una anterior la deja para el siguiente arranque de una compilación que la incluya.

Con una reversión de plugins marcada, el reinicio es completo en todos los sistemas: se desconecta a los jugadores y el servidor arranca de nuevo. Durante un reinicio en caliente el proceso anterior podría recuperar el servidor y seguir con las carpetas cambiadas, así que un reinicio en caliente que empiece antes del completo deja la reversión en espera y lo indica. Un cambio de plugins registra su punto de restauración antes de cambiar ningún archivo de plugin, así que si el servidor se detiene a mitad de un cambio, `plugin rollback` vuelve igualmente al conjunto de antes. La copia de la actualización de versión de arriba se devuelve a mano.

Los datos de plugins escritos después de la copia no se fusionan con el conjunto restaurado: se quedan en la carpeta `plugins-replaced`. Para recuperar parte de ellos, detén el servidor, copia los archivos que necesites de `backups/plugins-replaced-<time>/plugins-data/<plugin>/` en `plugins-data/<plugin>/` y arranca el servidor. Copia solo archivos que la versión restaurada del plugin pueda leer, porque un plugin puede guardar sus datos de otra forma de una versión a otra.

## Tras un fallo {#after-a-crash}

### Qué le cuesta un fallo a un jugador {#what-a-crash-costs-a-player}

Con la configuración predeterminada, en Linux o macOS, un jugador que está en el mundo cuando falla el servidor:

1. ve la pantalla "Reconfigurando" del juego. La conexión sigue abierta porque el [supervisor](#the-supervisor-holds-the-connections) la mantiene, y el chat se conserva;
2. vuelve al mundo alrededor de un segundo después, donde el servidor lo tenía un instante antes del fallo;
3. ha perdido como mucho alrededor de un cuarto de segundo de lo que hizo, y ningún objeto se duplica ni desaparece.

Nadie tiene que reconectarse, arrancar el servidor de nuevo ni reparar el mundo. El informe del fallo queda en `crash-reports/`, y aquello que tumbó el servidor queda fuera del mundo hasta que un operador lo libere.

Tarda más si los jugadores acaban de recorrer mucho terreno nuevo, porque antes hay que escribir en el mundo y comprobar cada chunk del diario. Hasta entonces los jugadores siguen conectados y ven "Reconfigurando". En una prueba, restaurar 26.592 chunks y 45.598 chunks de entidades tardó de 18 a 27 segundos. En otra, 25.355 chunks y 50.128 chunks de entidades tardaron de 19 a 37 segundos. Ambas se hicieron con cuatro núcleos de un Core i9-13900K con btrfs. Si hay 500 o más por restaurar, la consola dice cuántos son y luego, cada 5 segundos más o menos, cuánto lleva. Deja que termine: si se mata, el próximo inicio lo hace de nuevo.

Medido con `src/rig/crash_guard.calx --shipped`: tres jugadores colocando bloques, caminando, llenando un cofre, renombrando una mascota y tirando objetos, la consola cambiando un marcador y la hora, y el servidor cayendo entre los 22 y 31 segundos, 10 veces de cada manera. La última columna es un kill -9 con el supervisor y el diario desactivados, guardando igual que vanilla, en 20 ejecuciones con el último guardado entre 20 y 35 segundos antes del kill. Vanilla hace autoguardado cada 5 minutos, así que puede perder hasta ese tiempo. Mediana / peor caso, en segundos:

| | Pánico en el hilo del servidor | Pánico en el tick de un mob | kill -9 del servidor | kill -9, como vanilla |
| --- | --- | --- | --- | --- |
| De vuelta en partida | 0.93 / 1.54 | 1.02 / 1.76 | 0.64 / 0.93 | Desconectado |
| Servidor en marcha de nuevo | 0.55 / 0.95 | 0.63 / 1.12 | 0.26 / 0.45 | Cuando algo lo inicie |
| Mayor tiempo sin paquete | 0.41 / 0.61 | 0.55 / 0.81 | 0.45 / 0.75 | |
| **Retrocedido** | | | | |
| Bloques colocados | 0.0 / 0.2 | 0.1 / 0.2 | 0.0 / 0.1 | 7.5 / 9.4 |
| Un cofre que llena un jugador | 0.0 / 0.2 | 0.0 / 0.2 | 0.0 / 0.0 | 6.5 / 9.7 |
| Posición de un jugador | 0.1 / 0.2 | 0.2 / 0.2 | 0.2 / 0.3 | 28.2 / 34.6 |
| Inventario de un jugador | 0.0 / 0.2 | 0.0 / 0.2 | 0.0 / 0.0 | 27.7 / 34.2 |
| Nombre de una mascota | 0.0 / 0.0 | 0.0 / 0.1 | 0.0 / 0.0 | 27.5 / 34.0 |
| Objetos tirados | 0.0 / 0.0 | 0.0 / 0.0 | 0.0 / 0.0 | 27.3 / 33.8 |
| Un marcador | 0.0 / 0.0 | 0.0 / 0.0 | 0.0 / 0.1 | 28.1 / 34.6 |
| La hora | 0.0 / 0.0 | 0.0 / 0.0 | 0.0 / 0.0 | 25.7 / 32.2 |
| Objetos duplicados o perdidos | Ninguno | Ninguno | Ninguno | 15 a 25 de 36 duplicados |

Un retroceso se mide desde el momento en que el jugador vio surtir efecto la acción (aparecer el bloque, llenarse la ranura del cofre, cambiar el nombre de la mascota, responder la consola) hasta el fallo. Una acción que aún iba de camino al servidor cuando ocurrió el fallo nunca se mostró, así que no cuenta. En todas las ejecuciones los tres jugadores permanecieron conectados, `calcite --check-world` no encontró ningún problema y se escribió un informe de fallo. En las pruebas del mob, el diario restauró el mob y el servidor nuevo lo apartó al cargar.

Qué hace cada parte y cómo desactivarla, en calcite.properties:

| Parte | Qué hace | Cómo se desactiva |
| --- | --- | --- |
| [Supervisor](#starting-again-after-a-crash) | Vuelve a iniciar el servidor tras un fallo y escribe el informe ante un kill o un bloqueo | `crash-guard=false`: un fallo termina el proceso igual que en vanilla, y las partes de abajo que dependen de él también se desactivan |
| [Retener a los jugadores](#players-through-a-crash) | Mantiene la conexión de cada jugador durante el fallo | `crash-keep-players=false`: todos se desconectan y vuelven a entrar cuando el servidor arranca |
| [Diario de rescate](#the-rescue-journal) | Conserva el último cuarto de segundo de partida | `rescue-journal=false`: un fallo pierde lo mismo que en vanilla |
| [Detector de bloqueos](#hangs) | Mata un servidor que dejó de ejecutar ticks y lo inicia de nuevo | `crash-hang-seconds=0` |
| [Protección contra bucles de fallos](#crash-loops) | Deja el servidor detenido tras 3 fallos en 10 minutos | No se puede desactivar. `crash-loop-limit=100` es lo más cercano |
| [Cuarentena](#the-crash-report-and-the-quarantine) | Mantiene fuera del mundo lo que causó el fallo | Sin ajuste. `quarantine release <id>` devuelve un elemento |
| Mensajes | Informa a los jugadores retenidos de que están en espera y por qué volvieron | Desactivado por defecto. `crash-messages=true` lo activa |

A diferencia de vanilla:

| | Vanilla | Calcite |
| --- | --- | --- |
| Tras un fallo | El proceso termina. Algo externo tiene que volver a arrancarlo | El supervisor lo arranca de nuevo en alrededor de un segundo |
| Jugadores | Desconectados. Vuelven a entrar cuando el servidor arranca | Retenidos, y de vuelta en partida en alrededor de un segundo |
| Pérdida ante kill -9 o el OOM killer | Bloques unos 10 segundos; todo lo demás desde el último autoguardado, hasta 5 minutos | Alrededor de un cuarto de segundo |
| Pérdida ante una excepción en el hilo del servidor | Nada: guarda el mundo tras la excepción, en el estado en que la excepción lo dejó | Alrededor de un cuarto de segundo. No se guarda nada del mundo que el hilo fallido estaba modificando |
| Objetos movidos a un cofre antes de un kill -9 | Reaparecen en ambos sitios | Donde estaban, una sola vez |
| Qué causó el fallo | Vuelve a cargarse en el siguiente inicio, fallando a menudo otra vez | En cuarentena |

### El diario de rescate {#the-rescue-journal}

Calcite mantiene un diario de rescate para que un fallo pierda una fracción de segundo de partida en lugar de todo lo ocurrido desde el último autoguardado, y para que los objetos nunca reaparezcan duplicados ni se pierdan. Es una mejora deliberada sobre vanilla.

Cada cuarto de segundo, al final de un tick, el servidor escribe lo que cambió en `rescue/<level-name>/` dentro de la carpeta del servidor, junto al mundo y no dentro de él. Si `level-name` es una ruta, termina en `.` o en un espacio, o contiene un carácter que Windows no permite en un nombre, como `:`, la carpeta es `rescue-paths/<SHA-256 of level-name>/`. Para un mundo así, donde abajo dice `rescue/<level-name>/`, léelo como esa carpeta. Todo lo que se escribe queda tal como lo dejó ese único tick:

- jugadores: posición, inventario, cofre de ender, experiencia, efectos y montura, más sus avances y estadísticas cada 30 segundos;
- `level.dat` y los datos guardados que cambiaron: marcadores, mapas, almacenamiento de comandos, invasiones, borde del mundo, hora y demás;
- cada chunk modificado en partida: bloques colocados o rotos, cofres y otras entidades de bloque modificadas;
- las entidades alrededor de cada jugador, las que pasaron de un chunk a otro y todas las entidades cargadas cada 10 segundos.

Cada escritura es un único lote con suma de verificación, sincronizado a disco. Como un jugador y el cofre o los objetos tirados a los que pasó objetos están en el mismo lote, un fallo los recupera juntos. En un servidor muy ocupado o con un disco lento, una escritura puede llegar unos segundos más tarde, porque espera a que todo lo que necesita quepa en un solo lote. Todo guardado normal de un jugador o de los datos del mundo pasa por el diario antes de llegar a su archivo, y el guardado de entidades de cada dimensión se anota primero en su propio diario, de modo que el diario nunca está más atrasado que el mundo. La carpeta del mundo en sí se escribe exactamente igual que en vanilla. Una parada limpia elimina el diario, y un reinicio en caliente también en cuanto su guardado está en disco. Si algo no se pudo guardar, la parada conserva el diario y lo indica en el registro, y el siguiente arranque lo recupera de ahí. Con `sync-chunk-writes=false`, un chunk sigue en el diario hasta que el archivo de región en el que se guardó está en el disco. Si el disco no puede con ese archivo, el registro lo indica y el diario se conserva. Un reinicio en caliente que lo descubre con el servidor ya congelado falla. En los demás casos, el reinicio [detiene antes el servidor](#restarts-that-stop-first), y al iniciar se recupera lo que hay en el diario. Revisa el disco antes de reiniciar.

El siguiente arranque, antes de leer el mundo, aplica el diario al mundo si cada lote se lee limpiamente: las sumas de verificación, el análisis de cada archivo y chunk, que el archivo de cada jugador sea el suyo, que cada chunk esté en la posición que indica, la versión de datos de este servidor y que el `level.dat` del mundo sea uno que el diario vio, para no sobrescribir un mundo restaurado desde una copia de seguridad. Un último lote cortado por el fallo se descarta. Si un archivo no se puede leer o escribir, por ejemplo porque el disco está lleno, porque otro programa lo tiene abierto en Windows o porque el servidor no tiene permiso, el servidor deja como estaba lo que ya había cambiado y lo vuelve a intentar durante cinco segundos. Si otro programa tiene abierto el archivo en Windows, lo intenta durante un minuto y el registro dice enseguida qué archivo espera: basta con cerrar ese programa. Después se detiene y el diario se conserva. El registro nombra el archivo y el motivo y, si el disco está lleno, indica cuántos MB faltan más o menos. Hay dos formas de continuar. Libera espacio, o corrige lo que lo impide, y arranca el servidor de nuevo: todo se recupera. O, si el registro dice que el mundo está como se guardó por última vez, mueve `rescue/<level-name>/` a otro lugar y arranca sin el diario: en ese caso se pierde lo ocurrido desde el último guardado completo. Un archivo cuyo nombre es demasiado largo para el disco tampoco se pudo guardar nunca en el mundo, así que se omite y se nombra en el registro, y todo lo demás se recupera. Lo mismo pasa con un chunk con más de 128 MiB de datos, porque el servidor no puede leer uno tan grande: se recupera como lo tiene un registro anterior del diario, o queda como se guardó por última vez si no hay tal registro o si lo guardado es más reciente. Las entidades siempre se recuperan del registro, porque lo guardado de ellas no dice de cuándo es. El registro de la consola dice cuál de las dos cosas pasó. Si `level.dat` ya nunca se va a poder leer, pon en su lugar una copia anterior, como la de una copia de seguridad. El diario suele ser más nuevo que esa copia, así que entonces se aparta como se describe a continuación y se pierde lo ocurrido desde el último guardado. Si algo está mal en el propio diario, o algo no se lee tal como se escribió, y ningún arranque anterior había empezado a aplicar el diario (ver abajo), todo el diario se mueve a `rescue/<level-name>/refused-<time>/`, se registra un error y el servidor arranca con el mundo tal como se guardó la última vez. Lo que ya había cambiado se deja antes como estaba. Si algo no se puede dejar como estaba, por ejemplo con el disco lleno, o si el arranque se corta a medias, por ejemplo por otro fallo, el diario se conserva y el siguiente arranque continúa con él. El servidor no arranca hasta que se aplica entero, así que, si el disco está lleno, libera espacio y arranca el servidor de nuevo. En ese caso no muevas la carpeta de rescate: sin ella el mundo puede quedar incompleto. Si la carpeta del mundo está vacía, el diario también se mueve a `refused-<time>/` y el servidor crea un mundo nuevo. Si solo faltaba montar el disco de la carpeta, el mundo anterior sigue en él. Detén el servidor y monta el disco. Si hay archivos `.bin` directamente en `rescue/<level-name>/`, son del mundo nuevo: muévelos antes a otro lugar. Después devuelve los archivos de `refused-<time>/` a `rescue/<level-name>/` e inicia el servidor de nuevo. Los archivos y archivos de región que el diario reemplaza se copian antes a `replaced/` en `rescue/<level-name>/recovering-<id>/`, que pasa a ser `rescue/<level-name>/applied-<time>/` cuando termina la recuperación, y se conservan los últimos 3 diarios aplicados. Los chunks vuelven sin iluminación, que se recalcula al cargarse. El registro indica qué se recuperó:

```
Recuperado tras un cierre inesperado con el diario de rescate: 3 jugadores, level.dat, 7 archivos de datos, 3 archivos de avances y estadísticas, 9 chunks y 105 chunks de entidades, hasta el tick 800. Los archivos anteriores están en ./rescue/world/applied-2026-12-05_16-19-52/replaced
```

Un chunk guardado después del último lote se revierte a ese lote para que coincida con los jugadores. Cuando el [supervisor](#starting-again-after-a-crash) arranca de nuevo el servidor, la línea incluye el nombre del informe de fallo.

Cuando un plugin guarda los chunks o las entidades del mundo en un almacenamiento propio, el diario se escribe de vuelta a través de ese almacenamiento en pasos que un arranque posterior puede terminar. Antes del primer cambio, el servidor escribe `rescue/<level-name>/recovering-<id>/attempt.bin`, que nombra el nivel, el mundo, si cada carpeta de regiones pasa por el almacenamiento del plugin, y cada diario que se aplica con su tamaño y su SHA-256, y lo que reemplaza cada cambio se copia antes a `replaced/`, a su lado. Si el almacenamiento no se puede abrir, o falla una escritura, un volcado o una relectura, no se revierte nada: el diario y las copias se conservan, el registro indica que el diario no se pudo aplicar por completo y por qué, y el servidor no arranca, a propósito, para que nunca se juegue el mundo a medio camino entre su último guardado y el del diario. Comprueba que el plugin está instalado y se carga y que su almacenamiento es accesible, y arranca el servidor de nuevo: el siguiente arranque vuelve a aplicar el diario. Solo continúa a través del mismo almacenamiento, así que un arranque sin ese plugin no cambia nada y tampoco arranca. Un chunk o una entidad que el almacenamiento no puede leer se sobrescribe con lo del diario, igual que uno que se lee, sin guardar copia, y el registro lo indica. Cuando todo se relee bien, `recovering-<id>/` pasa a ser `applied-<time>/`.

No edites los registros de un almacenamiento así mientras el servidor funciona, ni después de que se haya detenido dejando un diario. Si algo ajeno al servidor cambia un registro, como puede hacerlo una edición a mano en una base de datos, el servidor no lo sobrescribe. Los cambios del propio servidor en ese registro quedan en el diario, el registro del servidor (log) nombra el mundo y el registro, y el servidor no puede volver a arrancar mientras sigan ahí. El log de un arranque que se detiene por esto también nombra el registro. Hay dos salidas. Para guardar los cambios del servidor, deja el registro como estaba, incluida su revisión: un servidor en marcha lo intenta de nuevo en unos 30 segundos, y uno detenido, al arrancar. Para conservar el otro cambio, detén el servidor y mueve `rescue/<level-name>/` a otro lugar. Tras una parada limpia, eso solo pierde lo que el almacenamiento no había aceptado. Tras un fallo del servidor, pierde todo desde el último guardado.

Si un almacenamiento así es accesible pero rechaza guardar un registro en cada arranque, el servidor no arranca y no se pierde nada. El registro de la consola indica cuál es, por qué se rechaza y un archivo. Si puedes, haz que el plugin lo acepte y arranca el servidor de nuevo. Si no puedes, crea un archivo vacío `leave-out-refused` en `rescue/<level-name>/` y arranca el servidor. Entonces continúa sin los registros que el plugin rechaza, aplica todo lo demás y nombra en la consola cada uno que omitió. Lo que el diario tiene de ellos se conserva en `rescue/<level-name>/left-out-<time>/`, pero nada lo recupera más tarde. En el mundo, el chunk, las entidades o los puntos de interés de un registro así quedan como el almacenamiento los tenía por última vez, así que faltan sus cambios más recientes. Si el almacenamiento nunca los tuvo, empiezan de cero: el chunk se genera de nuevo, sin nada de lo construido en él. Un chunk puede quedar entonces más antiguo que los jugadores y las entidades a su alrededor, y puede haber objetos duplicados o desaparecidos. El archivo vale para un solo arranque: el servidor lo elimina cuando termina la recuperación, también si no se omitió nada. El servidor sigue sin arrancar, no omite nada y conserva el archivo si el plugin rechaza más de 64 registros, falla o no responde, si otra cosa cambió un registro rechazado o si no se puede escribir la carpeta `left-out-<time>/`.

Si un arranque anterior había empezado a aplicar el diario, así que puede haber cambiado el mundo, y ahora el diario no se puede aplicar, porque uno de sus diarios falta o cambió, el `level.dat` del mundo no es uno que el diario vio, o cambió la versión de datos del servidor, tampoco se mueve ni se aparta nada, y el registro indica qué falla. Para arrancar el servidor, devuelve sin cambios los diarios que ese arranque estaba aplicando, o restaura juntos, desde una misma copia de seguridad, la carpeta del mundo, el almacenamiento del plugin y `rescue/<level-name>/`. Deja `recovering-<id>/` donde está: es lo que indica al siguiente arranque que el mundo puede estar a medio camino del diario. Solo si la copia no contiene `rescue/<level-name>/` y restauras de ella todo el mundo y el almacenamiento del plugin, aparta esa carpeta: así nada en el mundo queda a medias.

Cualquier diario de un conjunto puede contener el registro más reciente de algún chunk, así que los diarios se sueltan juntos. Antes de mover el primero, el servidor escribe `rescue/<level-name>/retiring.bin`, que nombra cada diario con su tamaño y su SHA-256 y adónde van, y borra el archivo cuando ha movido el último. Un arranque que lo encuentra termina de mover esos diarios antes que nada y lo indica en el registro; un diario que cambió desde entonces se conserva y se recupera como cualquier otro. Un diario que no se puede mover se borra, y el registro lo indica. Si `retiring.bin` no se puede leer o es de otro mundo, el servidor no arranca ni mueve nada. Si un diario que nombra no se puede leer, o no se puede mover ni borrar, el servidor no arranca: los diarios ya movidos se quedan donde están, `retiring.bin` se conserva y el siguiente arranque termina el resto. En ambos casos, el registro indica qué hacer.

Para cualquier mundo, con un plugin así o sin él, el servidor no arranca ni cambia nada mientras `rescue/<level-name>/` exista pero no se pueda leer, para que nunca se dé un diario por perdido: haz que sea una carpeta que el servidor pueda leer y arráncalo de nuevo. Tampoco arranca mientras esa carpeta contenga un `recovering-<id>/` empezado para otro mundo, como cuando la carpeta se copió de otro servidor: arranca antes ese mundo para que termine su recuperación, o restaura juntas, desde una misma copia de seguridad, la carpeta de este mundo, con su almacenamiento, y `rescue/<level-name>/`.

Busca «No se pudo aplicar por completo el diario de rescate en …» en el registro de arranque. Antes de reintentar, comprueba que `level-name` y la versión del servidor coinciden con los que se usaron al escribir el diario. Si en cambio dice que todo lo que se puede recuperar del diario ya está en el mundo pero falló el último paso, inicia el servidor de nuevo.

Si el almacenamiento original se ha perdido definitivamente, restaura una copia de seguridad que corresponda al mundo y al almacenamiento, si la tienes. Como último recurso, con el servidor detenido, haz una copia del mundo y del almacenamiento que quede del plugin, y aparta toda la carpeta de rescate que indica el registro (normalmente `rescue/<level-name>/`). Esto omite la recuperación; no hace que se cargue un proveedor que falta. Si el mundo puede abrirse sin el diario, puede arrancar en un estado intermedio entre el último guardado y lo que conservó el diario. Una vez que se empiece a jugar en ese estado, volver a colocar la carpeta no lo deshace.

| Ajuste (calcite.properties) | Valor predeterminado | Qué hace |
| --- | --- | --- |
| `rescue-journal` | `true` | `false` desactiva el diario, y un fallo pierde lo mismo que en vanilla |
| `rescue-interval-ticks` | 5 | Ticks entre escrituras del diario, de 1 a 1200. 5 es un cuarto de segundo |
| `rescue-journal-max-mb` | 256 | Tamaño en MiB a partir del cual el diario se compacta a la última copia de cada archivo y chunk, de 16 a 65536. Hasta que termina puede ocupar alrededor del doble en el disco, y más si falla |

Si el disco no puede escribir el diario durante un rato, por ejemplo porque está lleno, el servidor sigue funcionando y lo dice en el registro, con el motivo. Lo que falta se guarda en memoria y se vuelve a intentar, primero al cabo de un segundo y al final cada 30 segundos, y el registro avisa cuando ya está escrito. Hasta entonces tampoco se escriben en el mundo los chunks ni los archivos de los jugadores, así que un fallo pierde lo ocurrido desde ese momento y `save-all` dice que no pudo guardar. Si no se puede escribir el archivo de un jugador, se reintenta igual y no detiene nada más.

Si detienes el servidor mientras tanto, guarda el mundo sin el diario. Antes deja un archivo vacío en la carpeta del mundo, `rescue-past-…`, que le indica al siguiente arranque que el diario es más antiguo que el mundo. No lo borres: el siguiente arranque lo elimina.

Cuando el diario lleva 5 minutos sin poder escribirse mientras hay cambios esperándolo, o cuando esperan 256 MiB, el servidor deja de esperarlo y guarda el mundo sin él, como con `rescue-journal=false`. Un fallo pierde entonces lo que aún no se ha guardado. El mismo archivo vacío se deja en la carpeta del mundo, y el diario anterior se queda hasta que todo el mundo esté guardado. Después empieza por sí solo un diario nuevo, y el registro indica cada uno de estos pasos. Si tampoco se puede guardar el mundo, por ejemplo con el disco lleno, sus chunks y entidades esperan en memoria y se vuelve a intentar. A partir de 512 MiB en total se pierden los más antiguos, y el registro nombra cada uno, así que libera espacio antes. Si se perdieron chunks y no se volvieron a guardar, el diario nuevo solo empieza después de detener e iniciar el servidor. Hasta que empiece un diario nuevo, un reinicio [detiene antes el servidor](#restarts-that-stop-first).

Qué cuesta, medido con 20 bots caminando y unos cuantos chunks cambiando por segundo: al cuarto de segundo predeterminado, unos 110 KiB/s escritos y 3.5 sincronizaciones por segundo; a un segundo (`rescue-interval-ticks=20`), unos 45 KiB/s y 1 sincronización. Cada escritura le toma al tick del servidor alrededor de un milisegundo con el valor predeterminado y 20 jugadores, y unos 5 ms a un segundo, donde acumula más cambios. Con 100 jugadores en 8 lugares son unos 2.8 MiB/s y 4 sincronizaciones por segundo con el valor predeterminado, y cada escritura ocupa unos 3 ms de un tick. Los chunks se guardan en el mundo cuando los guarda vanilla, y cada uno se escribe a disco una vez que lo hace la siguiente escritura del diario, casi siempre en menos de un cuarto de segundo, para que el mundo nunca vaya por delante del diario.

### Qué se pierde en un fallo {#what-a-crash-loses}

| Qué | Pérdida máxima en un fallo |
| --- | --- |
| Jugadores: posición, inventario, cofre de ender, experiencia, efectos | alrededor de un cuarto de segundo |
| Avances y estadísticas | 30 segundos |
| `level.dat` y datos guardados | alrededor de un cuarto de segundo |
| Bloques y entidades de bloque cambiados en partida, incluido el contenido de cofres | alrededor de un cuarto de segundo |
| Entidades cerca de un jugador o que cambiaron de chunk: mascotas, objetos tirados, marcos de objetos, vagonetas | alrededor de un cuarto de segundo |
| Posición y estado de otras entidades, como un mob deambulando dentro de su chunk | 10 segundos |

Una escritura llega más tarde cuando han cambiado más chunks de los que un tick tiene tiempo de copiar, o cuando las dos anteriores aún no están en el disco. Con 100 jugadores, 99 de cada 100 escrituras llegaron como máximo 6 ticks (0.3 segundos) después de la anterior, y como máximo 8 (0.4 segundos) mientras entraban todos. Los intervalos más largos se deben al disco: en una máquina ocupada con otras tareas, una escritura tardó 3 segundos. Un autoguardado apenas los alarga, ya que el diario sigue escribiendo mientras se guardan sus archivos. Con un tercio del tiempo para copiar, para representar una máquina más lenta, 99 de cada 100 llegaron como máximo a los 7 ticks, y a los 10 mientras entraban todos, y el intervalo más largo fue de 17.

Con `rescue-journal=false` un fallo pierde lo mismo que en vanilla: unos 10 segundos de bloques, todo lo demás desde el último autoguardado (hasta 5 minutos), y los objetos movidos a un cofre en los últimos minutos reaparecen en ambos sitios. Las cifras medidas, con y sin diario, están en [Qué le cuesta un fallo a un jugador](#what-a-crash-costs-a-player).

### El informe de fallo y la cuarentena {#the-crash-report-and-the-quarantine}

Cuando el servidor entra en pánico o falla con una señal como SIGSEGV o SIGABRT, un hilo dedicado corre antes de que termine:

1. Escribe `crash-reports/crash-<time>-server.txt` con el formato de vanilla y registra `This crash report has been saved to: <path>`. La descripción y categoría dicen qué estaba haciendo el servidor: "Ticking entity" con el UUID y posición de la entidad, "Ticking block entity" con su posición, "Executing command block", un tick de bloque, fluido o aleatorio, una función, o un comando y quién lo ejecutó, junto con el nivel. La excepción contiene el mensaje de pánico y la traza de Calx formateada como líneas `at` de Java.
2. Deja que los hilos de guardado terminen lo que el servidor ya les había entregado (jugadores, `level.dat`, datos guardados, chunks, entidades, puntos de interés), hasta un máximo de 7 segundos. No se guarda nada del mundo que el hilo fallido estaba modificando, ya que podría estar a medio cambiar. Vanilla guarda todo el mundo tras un fallo; Calcite no lo hace a propósito.
3. Pone en cuarentena lo que nombra el informe, y el servidor termina con código de salida 101.

Vanilla vuelve a cargar en el siguiente arranque aquello que lo hizo fallar, y vuelve a fallar. Calcite lo mantiene apartado:

| Qué causó el fallo | En el siguiente arranque |
| --- | --- |
| Una entidad | No se carga. Sus datos se guardan en `debug/quarantine/entity-<uuid>.nbt` y se registra su retirada |
| Una entidad de bloque | Se carga, pero no ejecuta ticks |
| Un tick de bloque, fluido o aleatorio | Se omite en esa posición |
| Un bloque de comandos | No se ejecuta |
| Una función | No se ejecuta |

La lista está en `calcite-quarantine.json`, junto a `server.properties`. Permanece entre reinicios y compilaciones nuevas hasta que se libera una entrada:

- `quarantine list` la muestra, con cada entrada numerada.
- `quarantine release <id>` quita una entrada. Una entidad liberada se devuelve al mundo desde sus datos guardados en cuanto se carga su chunk (`forceload add` o un jugador cerca).

Ambos requieren nivel de permisos 4, igual que `stop`. Un comando escrito por un jugador o por la consola no se pone en cuarentena; el informe indica quién lo ejecutó.

Un kill -9, el OOM killer o un fallo antes de que empiece a cargarse el mundo no ejecutan ese hilo. Un servidor iniciado con `--after-crash <report>`, como hace un supervisor, pone en cuarentena lo que nombren las líneas `while:` del informe.

### Comprobar los archivos del mundo {#checking-the-worlds-files}

```
calcite --check-world <folder>
```

lee cada archivo del mundo en `<folder>`, la carpeta que contiene `level.dat`, imprime una línea por cada uno que no se pueda leer y luego un resumen. Termina con código de salida 1 si falló algún archivo, o 0 si se leyeron todos. Comprueba:

- archivos de región, entidades y POI: la cabecera, la ubicación de cada chunk, que no haya dos chunks compartiendo espacio y que cada chunk se lea y corresponda a su posición;
- `level.dat`, datos de jugadores y datos guardados, incluidas las copias `.dat_old`;
- archivos de avances y estadísticas.

No modifica nada ni bloquea el mundo. Ejecútalo con el servidor detenido: un archivo que el servidor esté escribiendo en ese momento puede aparecer como ausente. Los archivos temporales que dejó un guardado (`*.tmp`) se cuentan pero no son problemas.

### Reparar los archivos de región del mundo {#repairing-the-worlds-region-files}

```
calcite --repair-world <folder>
```

repara los archivos de región, entidades y POI del mundo en `<folder>`, la carpeta que contiene `level.dat` o `level.dat_old`. Ejecútalo con el servidor detenido y como el usuario que ejecuta el servidor: los archivos modificados pertenecen a quien ejecuta el comando.

**Qué hace.** Toma el `session.lock` del mundo mientras se ejecuta y se detiene si otro servidor lo tiene. Rechaza una carpeta sin `level.dat` ni `level.dat_old` y un mundo mantenido por un plugin de almacenamiento, indicando qué plugin. Omite `datapacks/`, `storage/`, `dimensions/<namespace>/<name>/storage/anvil/` (donde una conversión de almacenamiento guarda los archivos antiguos), su propia carpeta `repair-backups/`, que `--check-world` también omite, y los archivos y carpetas enlazados, e imprime una línea por cada enlace que omite. Los chunks conservados mantienen su hora de guardado y se reescriben desde el primer sector después de la cabecera, lo que compacta sectores compartidos y espacio no usado. Un chunk cuyos bytes están en su archivo `c.X.Z.mcc` conserva ese archivo y su stub se reescribe; un archivo `c.X.Z.mcc` de la región que ningún chunk conservado utilice se elimina.

**Qué descarta.** Descarta un chunk cuya entrada de cabecera apunta dentro de la cabecera, más allá del archivo o a ningún sector, cuyo flujo está truncado o no se descomprime, cuya compresión es desconocida o que no se lee como NBT de su tipo. Un chunk que dice pertenecer a otro sitio solo se descarta si el chunk que dice ser también está en el archivo con los mismos datos; si los datos difieren, se conserva con una advertencia.

**Qué conserva.** Un chunk legible cuya posición guardada es incorrecta o falta se conserva con una advertencia. Un chunk de más de 128 MiB se conserva con una advertencia.

**Dónde está la copia de seguridad.** Antes de una reescritura que descarte un chunk o elimine un archivo externo, el archivo de región original y cualquier archivo `.mcc` eliminado se copian, se sincronizan y se guardan en una carpeta con fecha dentro de `repair-backups/`, y el comando imprime la ruta de esa carpeta. Los archivos de región modificados se reemplazan en un paso y conservan su modo de archivo.

**Cómo restaurar una copia de seguridad.** Detén el servidor. Copia el archivo de región de `<folder>/repair-backups/<date>/` a su ruta original en `<folder>` (por ejemplo, `dimensions/minecraft/overworld/region/r.0.0.mca`) y copia también los archivos `.mcc` de esa misma carpeta. Restaurar un archivo de región también deshace todo lo construido en esa región desde la reparación. Vuelve a iniciar el servidor.

El comando imprime una línea por cada chunk descartado o conservado con advertencia, archivo eliminado, enlace omitido, carpeta de copia de seguridad, archivo reparado o compactado y fallo, y luego un resumen que cuenta por separado los archivos reparados y compactados. Termina con código 1 si un archivo no se pudo leer, listar o escribir, si no se llama `r.X.Z.mca`, si la carpeta no es un mundo o está bloqueada o si un plugin de almacenamiento mantiene el mundo, y con 0 en caso contrario.

## Arrancar de nuevo tras un fallo {#starting-again-after-a-crash}

Vanilla termina cuando falla, y lo que lo inició tiene que arrancarlo otra vez. Calcite se arranca solo de nuevo. Con `crash-guard=true`, el valor predeterminado en Linux y macOS, el proceso que inicias es un supervisor: ejecuta el servidor en un proceso aparte y lo vuelve a arrancar tras un fallo. Conserva su ID de proceso todo el tiempo, así que PID 1 en un contenedor, un servicio de systemd o una terminal siguen esperando por él, y actúa como [retenedor](#the-holder) en los reinicios en caliente.

En Windows no hay supervisor. Un fallo termina el proceso que iniciaste, y lo que lo inició tiene que arrancarlo otra vez. Allí `crash-guard=true` solo hace que el servidor vuelva a iniciarse [después de un reinicio](#restarts-that-stop-first).

- **Las señales** pasan por él: SIGTERM, SIGINT y SIGHUP detienen el servidor, SIGUSR2 lo reinicia, y el supervisor termina con el código de salida con el que se detuvo el servidor.
- **La consola** sigue siendo la del servidor. El supervisor reenvía la salida de error estándar del servidor a la suya y conserva los últimos 256 KB.
- **`--pidFile`** recibe el ID de proceso del supervisor, ya que es el que permanece.
- **Los reinicios completos** que hacen `upgrade`, `update --plugins` y `plugin rollback` también pasan por él: conserva el puerto, espera a que termine el servidor antiguo y arranca el nuevo, y los jugadores vuelven a entrar.

### Cuando falla el servidor {#when-the-server-crashes}

Un fallo ocurre cuando el servidor termina sin `stop` ni señal de parada: un pánico, un aborto, un kill -9, el OOM killer o el [detector de bloqueos](#hangs). El supervisor entonces:

1. escribe un informe de fallo con el formato de vanilla en `crash-reports/crash-<time>-server.txt` y registra `This crash report has been saved to: <path>`. Para un pánico, el informe incluye el mensaje de pánico y la traza de Calx como líneas `at` de Java, tanto en la excepción como en la sección `-- Head --`. Para una señal, indica cuál fue junto con las últimas 20 líneas que el servidor escribió en la salida de error estándar. Ambos incluyen los detalles que el servidor envió por última vez, cada 5 segundos: cantidad de jugadores, datapacks, banderas de características y semilla. Si el servidor ya escribió un informe propio, se usa tal cual: su gestor de fallos escribe uno ante un pánico o una señal capturada ([El informe de fallo y la cuarentena](#the-crash-report-and-the-quarantine)), y su watchdog escribe uno para `max-tick-time`;
2. registra `**** The server crashed (<how>). The crash report is at <path>`, indicando cuántos fallos lleva;
3. inicia el servidor de nuevo. El nuevo servidor registra que arrancó tras un fallo y dónde está el informe.

Los jugadores permanecen conectados durante el proceso: consulta [Jugadores ante un fallo](#players-through-a-crash). Con `crash-keep-players=false` se desconectan y pueden volver a entrar en cuanto arranca el servidor, y con `crash-messages=true` cada jugador que entra en los 2 minutos posteriores al reinicio recibe `crash-message-back` en el chat. Un fallo mientras el servidor se está deteniendo no va seguido de un nuevo arranque: el supervisor escribe el informe y termina con código de salida 1. Lo mismo ocurre con un fallo o un bloqueo después de escribir `stop` o `/stop` en la consola y antes de que el servidor lo ejecute, como cuando un panel de hosting escribe `stop` mientras el servidor está bloqueado. Tras escribir `stop`, el detector de bloqueos vigila el servidor aunque no haya jugadores en partida. Uno que aún está arrancando se vigila desde que se escribió `stop` o desde el último paso que avanzó su arranque, lo que ocurra más tarde, así que un arranque lento que sigue avanzando termina y luego ejecuta el `stop`. El siguiente arranque recupera el mundo del diario de rescate, como tras cualquier fallo.

El servidor nuevo aplica lo que guardó el [diario de rescate](#the-rescue-journal) antes de leer el mundo, de modo que solo se pierde una fracción de segundo de partida.

### Pánicos que no tumban el servidor {#panics-that-dont-crash-it}

Algunos pánicos solo afectan a la operación concreta en curso, y el servidor sigue adelante. Eso sucede donde el código que entró en pánico no pudo haber alterado nada más:

| Dónde | Qué ocurre |
| --- | --- |
| Al leer un chunk de su archivo de región | Los bytes del chunk se copian a `debug/quarantine/<dimension>/<x>.<z>.chunk` y se conservan en el archivo de región: se genera en su lugar pero nunca se guarda encima mientras el servidor corre. Vanilla guarda el chunk generado encima de un chunk que no puede leer. |
| Al codificar un chunk para guardarlo | No se guarda esta vez, y se vuelve a intentar en el siguiente guardado |
| Al generar un chunk | Los trabajos pequeños se reintentan una vez. Si no, los chunks del trabajo quedan como aire y no se guardan, así que el siguiente arranque los vuelve a generar |
| Al leer un paquete de un jugador | Ese jugador se desconecta con `Internal Exception` |
| Al codificar paquetes para un jugador | Se cierra la conexión de ese jugador |
| Al analizar un comando | Quien lo envió recibe "An unexpected error occurred while trying to execute that command" |
| Al iluminar chunks | La iluminación de la dimensión se reinicia e ilumina de nuevo cada chunk cargado; mientras tanto los chunks conservan la luz que tenían. Los chunks guardados en ese intervalo se guardan sin iluminar y se iluminan al volver a cargarse. |
| Consultar a los plugins sobre un golpe o una curación durante la [llamada live](plugins/live-instance.md) de un plugin | El golpe o la curación sigue como si no se hubiera consultado a ningún plugin |
| Mover al jugador de un agente de IA | El jugador sale del juego y se avisa a su agente. Tras 20 veces, los jugadores de agentes no pueden entrar hasta que se reinicie el servidor |

Cada caso escribe un informe en `crash-reports/contained-<time>-<where>.txt`, o en `debug/` para un chunk, y registra su ubicación. Más de 20 en un minuto en un mismo sitio cuentan como fallo completo, o más de 3 en iluminación. Un pánico en cualquier otro lugar es un fallo completo.

### El supervisor mantiene las conexiones {#the-supervisor-holds-the-connections}

Con `crash-keep-players=true`, el valor predeterminado, el supervisor también mantiene el puerto del servidor y la conexión de cada jugador. Acepta cada conexión y la pasa al servidor por un socket local privado, devolviendo los bytes del servidor. El cifrado y la compresión siguen corriendo en el servidor. El supervisor lee una copia de lo que envía cada cliente, que es poco volumen, para saber dónde termina cada paquete y en qué punto está el cifrado en ambas direcciones. Nunca descifra lo que envía el servidor. RCON, el puerto de query y el servidor de gestión siguen siendo propios del servidor.

Su coste es mínimo. Con 8 jugadores caminando con distancia de visión 10, el supervisor usó alrededor de 0.12 % de un núcleo por jugador, y un ping de lista de servidores tardó entre 13 y 17 µs más.

Los reinicios en caliente también pasan por el supervisor: el servidor antiguo entrega al nuevo sus conexiones locales, igual que antes entregaba sockets. Si un cliente deja de leer durante uno, lo que envía el servidor espera en el supervisor en lugar de en el servidor. Si el proceso nuevo rechaza el traspaso, los jugadores se reenvían por el puerto del supervisor mediante transferencia, o se les pide volver a entrar.

`crash-keep-players=false` hace que el servidor escuche directamente en el puerto, y un fallo desconecta a todos. También queda desactivado mientras el servidor graba sus entradas (`record-inputs`) y cuando `crash-guard` está desactivado.

### Jugadores ante un fallo {#players-through-a-crash}

Como el supervisor mantiene las conexiones, un fallo no se lleva la de nadie. Vanilla no puede hacer esto: un fallo desconecta a todos. Cuando el servidor falla, el supervisor:

1. envía de vuelta a la fase de configuración a cada jugador que estaba en partida, del mismo modo que un servidor envía registros nuevos. El cliente muestra su pantalla "Reconfigurando", limpia su mundo y conserva su chat. Si el servidor está escribiendo un volcado de memoria (core dump), retiene a los jugadores en cuanto empieza el volcado, no al terminar;
2. mantiene vivos esos clientes con keep-alives mientras escribe el informe y arranca el servidor de nuevo, tarde lo que tarde;
3. en cuanto el servidor nuevo ejecuta un tick, le entrega a cada uno. El servidor nuevo los vuelve a configurar e inicia su sesión desde sus datos guardados, sin mensajes de entrada ni de salida.

Los jugadores ven una pantalla de carga durante aproximadamente lo que tarda el servidor en arrancar, y luego vuelven al mundo donde el servidor los guardó por última vez. Con `crash-messages=true` también ven `crash-message-held` sobre la barra rápida mientras esperan, y `crash-message-back` en el chat al volver. Medido con dos jugadores en un mundo plano, volvieron a jugar 0.8 segundos después de un kill -9, 1.3 segundos después de un pánico y 2.2 segundos después de un aborto. Un bloqueo tarda más, porque el SIGQUIT del detector hace que el sistema escriba primero un volcado de memoria: aquí tomó entre 23 y 53 segundos en una máquina cargada, enviando un keep-alive cada 10 segundos mientras tanto.

Algunas conexiones no se pueden retener porque el cliente está a mitad de un proceso que no se puede reiniciar:

| Conexión | Qué ocurre |
| --- | --- |
| En partida | Retenida y reconectada de nuevo |
| Iniciando sesión o configurando, sin respuesta aún del servidor | Entregada al servidor nuevo como conexión nueva |
| Iniciando sesión o configurando, con respuesta ya enviada | Se le muestra `crash-message-rejoin` y se cierra. El jugador puede volver a entrar de inmediato |
| A través de un plugin que traduce la versión del protocolo del cliente, con respuesta ya enviada | Se cierra sin mensaje, porque el supervisor no conoce los paquetes de esa versión. El jugador puede volver a entrar de inmediato |
| Ping de lista de servidores | Respondido con el último estado enviado por el servidor mientras no hay servidor activo |
| Conectándose mientras no hay servidor activo | Espera en la pantalla de inicio de sesión del cliente hasta que arranque el servidor |

Si el servidor falla `crash-loop-limit` veces y queda detenido, todos los retenidos reciben `crash-loop-message` y se desconectan. Un jugador retenido durante 3 fallos sin lograr volver a partida es liberado.

Un bloqueo también cuenta como fallo. El detector de bloqueos mata un servidor colgado tras `crash-hang-seconds`, 25 por defecto. Los clientes llevan ese tiempo sin noticias del servidor y se desconectan a los 30 segundos, así que mantenlo por debajo de 28. Solo una máquina lenta con plugins pesados convertidos de Paper puede necesitar 60, para que el reinicio no corte un guardado largo, aunque mientras tanto los jugadores pueden perder la conexión.

Si el proceso nuevo de un reinicio en caliente muere tras haber tomado el relevo de los jugadores, el supervisor los retiene de la misma forma, y el servidor antiguo, al retomar el servicio, los reconfigura e inicia su sesión. Los jugadores cuya versión del protocolo traduce un plugin se desconectan también en este caso.

### Bucles de fallos {#crash-loops}

Si el servidor falla `crash-loop-limit` veces dentro de `crash-loop-minutes`, 3 en 10 por defecto, el supervisor deja de arrancarlo. Permanece ejecutándose en lugar de terminar, para que un contenedor o gestor de servicios no lo reinicie en bucle. Hace lo siguiente:

- escribe `crash-reports/crash-loop-<time>.txt`, con la lista de los informes;
- escucha en el puerto del servidor, donde la lista de servidores muestra `crash-loop-message` y cada intento de entrada se rechaza con ese texto. Por defecto es "The server crashed 3 times in 10 minutes and has stopped. The crash reports are in crash-reports/." Esto no se puede desactivar, ya que nadie puede entrar, pero el texto se puede cambiar;
- arranca el servidor de nuevo al recibir SIGUSR2 (`kill -USR2 <pid>`, `docker kill --signal USR2 <container>`), reiniciando el contador;
- termina con código de salida 1 al recibir SIGTERM, SIGINT o SIGHUP.

### Bloqueos {#hangs}

Un servidor que no ha ejecutado ningún tick durante `crash-hang-seconds`, 25 por defecto, mientras hay jugadores en partida, es terminado: primero con SIGQUIT para que el sistema pueda guardar un volcado de memoria, y 2 segundos después con SIGKILL, o hasta un minuto después mientras el sistema escribe el volcado. Su informe figura como "Watching Server", igual que el del watchdog, y se vuelve a iniciar como cualquier fallo. Un segundo antes del SIGQUIT, el supervisor pregunta al servidor qué está haciendo, para el informe. Si el SIGQUIT ya toca cuando el supervisor empieza a vigilar, como al escribir `stop` a un servidor bloqueado sin jugadores en partida, pregunta en ese momento, y el SIGQUIT espera la respuesta hasta un segundo. Los clientes abandonan un servidor tras 30 segundos de silencio. Un reinicio en caliente informa al supervisor de que puede tardar hasta 150 segundos, para que un guardado lento no se confunda con un bloqueo. También lo hacen `save-all flush` y el guardado del mundo de un plugin antes de descargarlo o de tomar una instantánea de él, pero un tick que guarda se sigue deteniendo tras `max-tick-time`, 60 segundos por defecto. Sin jugadores en partida, o con `crash-hang-seconds=0`, los bloqueos quedan a cargo de `max-tick-time`, igual que en vanilla. Tras escribir `stop` o `/stop` en la consola, un bloqueo termina el supervisor en su lugar, también sin jugadores en partida: consulta [Cuando falla el servidor](#when-the-server-crashes).

El informe dice dónde se quedó bloqueado el servidor, igual que el que escribe `max-tick-time`:

- Tras la excepción vienen las llamadas en las que estaba el hilo del servidor, la más interna primero, cada una con su archivo y su línea. Las de un plugin también aparecen.
- "Server thread" dice en qué trabajaba, como una entidad, un comando o un plugin, y cuánto tiempo de procesador usó mientras se le observaba. Si es casi nada, estaba esperando.
- "Chunk generator" y "Light and entities" dicen qué les quedaba por hacer a los hilos de cada dimensión y a qué esperaban sus lecturas y guardados de chunks.
- "Calcite" recoge la versión y la compilación, la memoria, los hilos, los ajustes que influyen en la velocidad, las distancias, los chunks modificados, quién jugaba y dónde, y los plugins.
- "Thread Dump" recoge las llamadas de todos los hilos.

Puedes publicar el informe. Calcite no pone en él la dirección de ningún jugador ni rutas fuera de la carpeta del servidor, y de un comando que alguien escribió solo pone el nombre. Sí contiene los nombres de los jugadores y dónde estaban, la semilla del mundo, como los informes de vanilla, y en el del supervisor las últimas líneas que el servidor o un plugin escribió en la salida de error estándar. Si los nombres de las llamadas no llegan en ese segundo, el informe da en su lugar la posición de las del hilo del servidor en los archivos de Calcite, con el ID de compilación que hace falta para buscarlas.

### Configuración ante fallos {#crash-settings}

En calcite.properties, leídos cuando arranca el servidor y de nuevo antes de cada arranque tras un fallo:

| Ajuste | Valor predeterminado | Qué hace |
| --- | --- | --- |
| `crash-guard` | `true` | `false` ejecuta el servidor en el proceso que inicias, como vanilla, sin reinicio tras fallos. En Windows, `restart` detiene entonces el servidor sin volver a iniciarlo. Solo se lee al iniciar el proceso |
| `crash-loop-limit` | 3 | Cuántos fallos dentro de `crash-loop-minutes` detienen el reinicio automático, de 1 a 100 |
| `crash-loop-minutes` | 10 | Minutos sobre los que se cuentan esos fallos, de 1 a 1440 |
| `crash-hang-seconds` | 25 | Tiempo que puede pasar sin un tick mientras hay jugadores en partida antes de matarlo y volver a iniciarlo, de 3 a 600. 0 lo desactiva |
| `crash-messages` | `false` | Avisa a cada jugador que entra en los 2 minutos posteriores a un reinicio por fallo o bloqueo de que el servidor se reinició tras un fallo |
| `crash-message-back` | `The server restarted after a crash.` | Qué muestra `crash-messages` |
| `crash-loop-message` | `The server crashed {count} times in {minutes} minutes and has stopped. The crash reports are in crash-reports/.` | Qué muestran la lista de servidores y los inicios de sesión mientras el servidor queda detenido. Se rellenan `{count}` y `{minutes}` |
| `crash-keep-players` | `true` | El supervisor mantiene el puerto y las conexiones de los jugadores, conservándolos durante un fallo ([arriba](#players-through-a-crash)). Solo se lee al iniciar el proceso |
| `crash-message-held` | `Back in a moment` | Con `crash-messages`, lo que ven los jugadores sobre la barra rápida mientras son retenidos durante un fallo |
| `crash-message-rejoin` | `The server restarted. Join again.` | Qué se muestra a un jugador que aún estaba entrando cuando falló el servidor. Siempre se muestra |

### Docker y systemd {#docker-and-systemd}

Mantén `restart: unless-stopped` o `Restart=on-failure`. El supervisor se encarga por sí mismo de los fallos. Solo termina cuando el servidor se detiene, con el código de salida del servidor, o con código 1 cuando se le ordena detenerse mientras había dejado el servidor parado. Dale tiempo a `docker stop` para guardar, como antes: `--stop-timeout 60`.

Igual que Java, Calcite sube su límite de archivos abiertos hasta donde el sistema lo permite. Si aun así queda por debajo de 4096, el registro lo avisa al arrancar el servidor. Súbelo con `LimitNOFILE=` en la unidad de systemd o con `docker run --ulimit nofile=`.

## Varios servidores tras un solo puerto {#several-servers-behind-one-port}

Con un `network.toml` al lado, el proceso que inicias ejecuta varios servidores tras un solo puerto ([Cómo funciona una red de servidores](../../../network-design.md), en inglés). Mantiene el puerto e inicia un supervisor para cada servidor, así que lo que dice esta página vale para cada uno por separado. Esto es lo que cambia:

- **SIGUSR2** al proceso que iniciaste hace lo mismo que `restart` en su consola: todos los servidores en marcha se reinician, uno tras otro. También inicia los que terminaron por sí solos, como uno que falló demasiadas veces. Uno que detuviste sigue detenido y uno dormido sigue dormido. SIGUSR1 no hace nada.
- **SIGTERM, SIGINT y SIGHUP** detienen todos los servidores. El proceso termina cuando se han detenido.
- **Un servidor que falla demasiadas veces** termina y los demás siguen. `start SERVER`, `restart` o SIGUSR2 lo inicia de nuevo. Hasta entonces, si es el servidor de entrada, a quien entra se le dice que el servidor está cerrado.
- **Un servidor que tiene que [detenerse antes](#restarts-that-stop-first)** para reiniciarse lo vuelve a iniciar su supervisor. Sus jugadores van al servidor de entrada. Si es el propio servidor de entrada, se les dice que vuelvan a entrar, y quien entra mientras tanto espera a que esté en marcha.
- **`update`** instala la nueva compilación para todos los servidores, ya que comparten un programa. Escrito en la consola de la red, va a la entrada o, si no está en marcha, al primer servidor que lo esté. Escrito en un servidor o en el juego, va a ese. Ese servidor se reinicia primero y, cuando ya usa la nueva compilación, se reinician también los demás, uno tras otro. Si la nueva compilación no arranca, siguen con la que tienen. El proceso que iniciaste, que mantiene el puerto, pasa a la nueva compilación en último lugar. Sigue siendo el mismo proceso, y nadie se desconecta. Si la nueva compilación no puede tomar el relevo, el registro lo dice y el proceso sigue con la anterior hasta que detengas la red y la inicies de nuevo.
- **`upgrade`** también cambia el programa para todos los servidores, pero comprueba los plugins y hace la copia de seguridad del mundo solo del servidor en el que lo escribiste. Haz antes una copia de los demás. Después, detén la red e iníciala de nuevo para que todos pasen a la nueva versión de Minecraft.
- **`auto-update=apply`** se rechaza en una red, porque un servidor cambiaría el programa de los demás.
- **El registro.** Lo que dice la propia red, como un fallo o un reinicio, está en `logs/latest.log` junto a `network.toml`. Cada servidor tiene su propio registro en su carpeta.
- **El código de salida** es 0 tras detenerla. Si los servidores terminaron por sí solos, es el del último que lo hizo, y si no se pudo iniciar ninguno, es 1.

## Guardar el mundo en un plugin de almacenamiento {#keeping-the-world-in-a-storage-plugin}

Los chunks, las entidades y los puntos de interés están en los archivos de región de vanilla, salvo que los guarde un plugin de almacenamiento. Pon el plugin en `plugins/` y concédele `providers` y `dynamic_worlds` en `plugins/capabilities.toml`. Después, crea un mundo nuevo con él o traslada el que ya tienes.

| Ajuste (calcite.properties) | Predeterminado | Qué hace |
| --- | --- | --- |
| `world-storage` | `anvil` | Qué guarda un mundo que se crea en este inicio: `anvil` para los archivos de región de vanilla, o el ID de un plugin de almacenamiento. Un mundo que ya existe se queda donde está, y el servidor avisa si es otro sitio |

Para trasladar un mundo, detén el servidor, haz una copia de seguridad e inícialo una vez con `--convert-storage <plugin ID>`. `--convert-storage anvil` lo devuelve. El servidor copia todos los registros, los lee de nuevo y los compara, y solo entonces usa los nuevos. Si se detiene antes, el mundo está como estaba, y el siguiente inicio con la opción empieza otra vez. El registro indica cuánto lleva y cuál fue el resultado.

- Necesitas espacio para el mundo dos veces. Los archivos antiguos quedan en la carpeta `storage/` de cada dimensión, los de Anvil en `storage/anvil/`. Bórralos cuando el mundo esté a tu gusto.
- Los mundos creados por plugins se quedan donde están.
- Esta versión tiene que haber abierto antes el mundo, y `rescue-journal` tiene que seguir activado.
- El registro enumera y cuenta los registros dañados que el servidor omite. Si falla una lectura o no se puede abrir un archivo de región, la conversión se detiene.
- Mientras un plugin guarda el mundo, un reinicio siempre es completo: los jugadores se desconectan, y el plugin tiene que estar presente para que el servidor inicie. Vanilla y las herramientas que leen archivos de región no ven los chunks hasta que los devuelvas.
- Antes de volver a un Calcite más antiguo, detén el servidor de forma normal y comprueba que el registro no diga que quedan guardados en el diario de rescate. Si quedan, una versión anterior a la 1.2 puede detenerse al arrancar e indicar `truncated section value`. En ese caso no hay nada dañado. Conserva la carpeta `rescue/` e inicia de nuevo la versión más reciente.

## Suspensión profunda {#deep-sleep}

Con `deep-sleep=true` en `calcite.properties`, el servidor se apaga mientras no hay nadie conectado y vuelve a arrancar cuando alguien entra. Está desactivado por defecto. Está pensado para máquinas que ejecutan muchos servidores: en un mundo nuevo, un servidor que solo estaba en pausa (`pause-when-empty-seconds`) ocupaba 120 MB de memoria, y uno dormido en Linux, menos de 0,1 MB. En Linux, un servidor dormido no usa nada de procesador hasta que alguien se conecta. Si `execveat` no está disponible, Calcite intenta reiniciarse mediante `/proc/self/exe`. En macOS, o si el sistema impide el reinicio o el uso de `memfd_create`, el supervisor entero sigue en memoria, lo que en Linux ocupa unos 11 MB.

Cuando no ha habido nadie conectado durante `deep-sleep-after-seconds`, el servidor guarda y se detiene, igual que con `stop`. El [supervisor](#when-the-server-crashes) sigue en marcha con el mismo ID de proceso, así que un panel de hosting o un contenedor sigue viendo el servidor como activo. Mientras el servidor duerme, el supervisor:

- responde a la lista de servidores con el último estado del servidor, que aparece en línea y sin nadie conectado;
- arranca el servidor cuando entra un jugador, que espera en la pantalla de inicio de sesión hasta que esté listo: menos de un segundo en un mundo plano pequeño, y lo que el servidor tarde normalmente en arrancar en uno más grande;
- arranca el servidor cuando se escribe algo en la consola, que luego se ejecuta, y con SIGUSR2;
- termina con código 0 al recibir SIGTERM, SIGINT o SIGHUP.

Ver el servidor en la lista de servidores no lo despierta, y tampoco una comprobación de estado que solo se conecta. Cualquier inicio de sesión sí, también el de un bot o el de un jugador que no está en la lista blanca.

Antes de activarlo:

- **El mundo se queda quieto.** Nada crece ni se mueve, igual que cuando el servidor está en pausa.
- **Los plugins también se detienen.** Se descargan cuando el servidor se duerme y se cargan de nuevo cuando despierta, así que entretanto no hacen nada, y el servidor no busca actualizaciones. Si un plugin cambia lo que muestra la lista de servidores, se muestra la última respuesta que dio sin nadie conectado.
- **RCON, el query, el servidor de gestión y `agent-tools` deben estar desactivados**, porque nada les respondería. Con alguno activado, el servidor sigue despierto y lo indica en el registro. Lo mismo ocurre si un plugin tiene abierto un puerto TCP, para un mapa web o para votos.
- **Ningún plugin puede tener [páginas web](plugins/web-pages.md)**, porque nada respondería por ellas. Mientras alguno las tenga, el servidor sigue despierto y lo indica en el registro. `plugin-web=false` las desactiva.
- **Necesita que el supervisor mantenga las conexiones**: Linux o macOS, con `crash-guard` y `crash-keep-players` activados y `record-inputs` desactivado. En otro caso, el servidor sigue despierto y lo indica en el registro.
- Un comando escrito mientras el servidor guarda para dormirse se pierde. `stop` no.
- El servidor no se duerme mientras busca o descarga una actualización. Si 10 minutos después de empezar a detenerse todavía no ha terminado, el supervisor lo cierra a la fuerza y lo vuelve a iniciar, como tras un [fallo](#when-the-server-crashes). `crash-hang-seconds=0` desactiva ese límite.

Los dos ajustes están en calcite.properties y se leen cuando arranca el servidor:

| Ajuste | Valor predeterminado | Qué hace |
| --- | --- | --- |
| `deep-sleep` | `false` | `true` apaga el servidor mientras no hay nadie conectado y lo vuelve a arrancar cuando alguien entra |
| `deep-sleep-after-seconds` | 60 | Cuántos segundos sin nadie conectado pasan antes de que el servidor se duerma, 1 como mínimo |
