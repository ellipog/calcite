---
title: Capacidades y presupuestos
description: Las capacidades que pide un plugin, el tiempo y la memoria que recibe cada una de sus llamadas, y qué pasa cuando una llamada falla.
---

# Capacidades y presupuestos

Un plugin pide capacidades en su `plugin.toml`. Cada llamada al plugin se ejecuta con un presupuesto de tiempo y dentro de un límite de memoria. Una llamada que entra en pánico o supera su presupuesto es un fallo, y un plugin que falla demasiado a menudo se desactiva hasta que lo recargues o el servidor se reinicie.

## Capacidades {#capabilities}

Una capacidad es algo que el plugin tiene permitido, como `files` o `net_http`. El plugin indica las que necesita en `plugin.toml`:

```toml
id = "notes"
version = "0.1.0"
api_version = "1.0"
capabilities = ["files", "net_http"]
```

Por defecto (`require-trusted-plugins=false`), Calcite concede las capacidades conocidas de `plugin.toml` salvo [`ore_settings`](data-and-config.md#server-ore-settings), `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` y las que figuran en `deny` de `plugins/capabilities.toml`. El propietario debe conceder estas seis capacidades explícitamente incluso a los plugins de confianza. En estas capacidades, `deny` prevalece sobre `grant`. Cuando un plugin recibe automáticamente capacidades elevadas (fuera de las 9 básicas y sin concesión explícita), Calcite las registra al arrancar.

Configura `require-trusted-plugins=true` en `calcite.properties` para el modo estricto. En modo estricto, 9 de las 44 capacidades se conceden solo con pedirlas, y las otras 35 requieren que el operador las conceda en `plugins/capabilities.toml`, donde `deny` revoca una capacidad:

```toml
[plugins.notes]
grant = ["net_http"]
deny = ["files"]
```

En modo estricto, un plugin cuyo ID figura en `trusted-plugins` recibe todas las capacidades que pide salvo `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate`, `mine_as_player` y `protect_mining`, que siguen requiriendo `grant`. Estas concesiones no aíslan el código nativo. La [referencia](../../../../../docs/plugins/api/README.md#capabilities) indica qué capacidades se conceden al pedirlas. Con `require-trusted-plugins=true`, el sí de un proveedor de permisos a un comando de Minecraft solo cuenta si el plugin también tiene `session_op`, y su no cuenta siempre.

Un plugin que pide una capacidad que no se le concede se carga igualmente. La consola nombra lo que no se le concedió, `has_capability` devuelve false para ello, y cada función que lo necesita devuelve `missing_capability`. Se rechaza una [recarga](reloading.md) cuya nueva versión recibiría otras capacidades, así que el cambio requiere reiniciar. Si una configuración válida revoca permisos de recuperación, el plugin los pierde en su próxima recarga aunque falle la carga de la nueva versión.

Para [leer instantáneas del inventario](inventories.md#inventory-recovery), solicita `recovery_read` en `plugin.toml`. El propietario puede conceder este permiso al plugin `records` en `plugins/capabilities.toml`.

```toml
[plugins.records]
grant = ["recovery_read"]
```

Si un fallo desactiva un plugin, sus reglas de `reserved_loot` siguen vigentes. Si el plugin no está instalado, no se carga o carece de permiso, sus contenedores quedan sin protección.

### Mantener los ticks sin jugadores {#keeping-an-empty-server-ticking}

Solicita `pause_hold` y pide al propietario que la conceda en `plugins/capabilities.toml`. Para que un trabajo continúe cuando se vaya el último jugador, llama a `server_pause_hold(PAUSE_HOLD_UNTIL_RELEASED)` en `on_load`, un comando global o una tarea global. Al terminar llama a `server_pause_hold(PAUSE_HOLD_RELEASE)`. Repetir la petición no la duplica. Si el servidor ya estaba en pausa, los mundos se reanudan en el siguiente tick. Cuando se retira la última petición y no hay jugadores, se reinicia la cuenta de `pause-when-empty-seconds`.

En lugar de `PAUSE_HOLD_UNTIL_RELEASED` puedes indicar un número de ticks del servidor. La petición termina entonces por sí sola. Cada plugin tiene una sola petición, así que cada llamada reemplaza lo que quede de la anterior. El servidor registra cuándo empieza y cuándo termina. Todo esto requiere la API 1.123.

Un mundo sin jugadores sigue la regla del propio juego: tras 300 ticks, sus entidades y entidades de bloque se detienen y deja de recibir `level_tick`. Si tu trabajo las necesita, mantén cargado un chunk de ese mundo con `/forceload`.

`server_paused()` indica la última decisión de pausa por falta de jugadores. La consulta no altera la cuenta atrás. Una solicitud surte efecto en la siguiente decisión. Este valor es independiente de `/tick freeze`.

```toml
[plugins.nightwatch]
grant = ["pause_hold"]
```

Al desactivar un plugin se retira su petición. Tras una recarga correcta o un reinicio, el plugin debe volver a pedirlo. Si falla, se mantiene la versión anterior. Reinicia para aplicar cambios de permisos. La petición no anula `/tick freeze` ni impide el apagado. Mientras dura, el servidor no entra en [suspensión profunda](../hosting.md#deep-sleep).

### Qué puertos puede abrir un plugin {#which-ports-a-plugin-may-open}

Un plugin con `tcp_listen` puede abrir puertos TCP a partir del 1024, para una página web o una API propia. La consola nombra cada puerto que abre, en qué dirección, y si otras máquinas pueden acceder a él. `listen` en `plugins/capabilities.toml` limita el plugin a los puertos que indiques:

```toml
[plugins.map]
grant = ["tcp_listen"]
listen = ["127.0.0.1:8100"]
```

Cada entrada es una dirección y un puerto. `127.0.0.1:8100` solo deja conectarse a programas de la misma máquina. `*:8100` abre el puerto en todas las direcciones, y entonces otras máquinas pueden acceder a él si no lo impide un cortafuegos. `listen = []` no permite ningún puerto. Un puerto por debajo de 1024 siempre tiene que figurar en la lista.

`listen` no concede la capacidad: con `require-trusted-plugins=true` el plugin también necesita `tcp_listen` en `grant`. Si un plugin pide un puerto que no puede abrir, la llamada falla con `denied` y la consola dice qué añadir para permitirlo.

### Un servidor con un certificado que nadie ha firmado {#a-server-whose-certificate-nobody-signed}

Calcite comprueba el certificado de cada servidor al que un plugin se conecta con TLS. Una base de datos suele crear su propio certificado al instalarse, y nadie de confianza lo ha firmado. En la misma máquina o en una red privada, un plugin puede prescindir de la comprobación. Para un servidor en cualquier otro lugar, `certificates` permite un certificado por su SHA-256:

```toml
[plugins.homes]
certificates = ["db.example.net:3306 9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"]
```

Calcite puede averiguar el SHA-256 por ti. Escribe solo el host, tal como el plugin lo tiene en su configuración, y el puerto: `certificates = ["db.example.net:3306"]`. La conexión falla entonces, y el error incluye la línea completa para copiarla. Antes, asegúrate de que el certificado es el de tu servidor. `openssl x509 -in server-cert.pem -noout -fingerprint -sha256` muestra su SHA-256 en el propio servidor.

A partir de ahí, el plugin acepta este certificado de ese host y puerto, y ningún otro. Si un día el servidor muestra otro certificado, la conexión falla y el error dice que ha cambiado. Puede ser un ataque. Permite el nuevo solo cuando hayas visto en el propio servidor que su SHA-256 es correcto. Un plugin no puede cambiar nada de esto por sí mismo.

## Presupuestos {#budgets}

| Llamada | Presupuesto |
|---|---|
| La mayoría de llamadas en un tick: eventos, comandos, tareas | El presupuesto de tick, 10 ms por defecto, compartido por las llamadas del plugin en el tick. Cada llamada recibe lo que le queda al tick. |
| Las mismas llamadas de un plugin con [`hold_tick`](#plugins-that-may-be-slow), y las que responden a lo que envía un cliente | 5 s, o una quinta parte de `crash-hang-seconds` o de `max-tick-time` si es menos. Un plugin hecho para Paper tiene la mitad del menor de los dos: 12,5 s por defecto |
| Una llamada por lo que envió un cliente, como un manejador de `"player_move"`, o la llamada de un cliente de gestión a un [método RPC](services.md#management-rpc-methods) de un plugin | El presupuesto de tick para cada llamada, con las llamadas de cada cliente limitadas a una parte de otro presupuesto de tick ([avalanchas](events.md#floods)) |
| Una etapa de generación del mundo | El presupuesto de generación del mundo, 500 ms por defecto, para cada etapa de un chunk |
| La llamada a un plugin de almacenamiento por el mundo que guarda | El presupuesto de generación del mundo para cada llamada, y al menos 10 s de tiempo real ([qué mide un presupuesto](#what-a-budget-measures)) |
| La llamada de un hook de red en bruto por un paquete que envía el servidor | El presupuesto de tick, compartido por las llamadas del plugin por paquetes que envía el servidor en el tick, aparte de sus demás llamadas ([paquetes sin procesar](raw-packets.md#budget)) |
| La llamada de otro plugin a uno de sus [servicios](services.md#time), o su manejador de un [evento de otro plugin](events.md#a-plugins-own-events) | El presupuesto de tick para cada llamada, aparte de sus propias llamadas en el tick, y nunca más de lo que le queda a quien llama menos 1 ms |
| Una [capa](providers.md#wraps) de `"mob_ai"` a la que la capa anterior le pasa una llamada | Lo que le queda al presupuesto de tick del plugin, como en sus otras llamadas del tick, y nunca más de lo que le queda a quien llama menos 1 ms. Su tiempo no se cobra a quien llama. |
| Cada llamada de un plugin con una [instancia live](live-instance.md#limits), salvo las de las dos filas anteriores, las de generación de mundos, las tramas de paquetes sin procesar, `on_load` y `on_unload` | 5 s para cada llamada, o una quinta parte de `crash-hang-seconds` o `max-tick-time` si es menos, aparte del presupuesto de tick. El doble para el `start` de la instancia. |
| `on_load`, `on_unload`, `on_reload` y los manejadores de `"server_started"`, `"server_stopping"` y `"restart_handoff"` | 5 s, o el `load-budget-ms` del plugin |
| Las mismas llamadas de un plugin con [`hold_tick`](#plugins-that-may-be-slow) | 60 s al arrancar y al detener el servidor, por cada plugin de Java del archivo, y 5 minutos como máximo. En una recarga comparten 15 s, o menos, mientras haya jugadores conectados. |

Cuando las llamadas de un plugin en un tick han gastado su presupuesto de tick, sus llamadas siguientes en ese tick se omiten, sin fallo. Los mensajes, las tareas que se ejecutan una vez y los resultados de las [operaciones asíncronas](async-io.md) no se pierden: [esperan al tick siguiente](tasks-and-messages.md#messages).

El plazo del tick del servidor es independiente del presupuesto del plugin. No se aplica a un comando dado en la consola o por RCON, que se ejecuta incluso en un tick retrasado. Si el plazo interrumpe una llamada antes de que el plugin agote su presupuesto, el servidor descarta los efectos pendientes de la llamada. Un mensaje o una tarea que se ejecuta una vez tiene entonces [un intento más](tasks-and-messages.md#messages) en el tick siguiente. La interrupción no cuenta como fallo ni desactiva el plugin, y la reproducción detiene la llamada en el punto registrado. El registro nombra el plugin y el manejador, como máximo una vez por minuto para cada uno. Un plugin que necesite más tiempo puede pedir `hold_tick`. En un servidor que no da abasto, los plugins siguen teniendo la primera décima parte de cada tick, 5 ms a 20 ticks por segundo. El plazo no se aplica a un manejador de un evento que puede cancelar, al que se llama también en un tick retrasado, pero sí a uno `Observe`. El presupuesto del propio plugin sigue contando: una vez gastado, sus manejadores se omiten y lo que habrían podido cancelar ocurre, salvo que lo haya causado un paquete de un jugador.

El operador fija los valores por defecto con `plugin-tick-budget-ms` (de 1 a 1000), `plugin-call-wait-ms` (de 50 a 10000) y `plugin-worldgen-budget-ms` (de 1 a 60000) en `calcite.properties`, y los de un plugin en `plugins/capabilities.toml`, donde `tick-budget-ms` llega hasta 60000, `wait-ms` va de 50 a 10000 y `worldgen-budget-ms` y `load-budget-ms` llegan hasta 600000:

```toml
[plugins.notes]
tick-budget-ms = 20
wait-ms = 250
worldgen-budget-ms = 1000
load-budget-ms = 20000
heap-mb = 512
```

En un traductor de protocolos, `frame-budget-ms` limita cada trama entrante o saliente y el aviso de cierre (de 1 a 60000 ms). Una instalación nueva permite 20 ms por trama y 10 ms para el trabajo normal del tick. Si se omite `frame-budget-ms`, se conserva el `tick-budget-ms` explícito del plugin o, en su defecto, el límite de tick personalizado del servidor. Las tramas entrantes siguen consumiendo la cuota del cliente que las envía. Un fallo del traductor desconecta al cliente.

### Plugins que pueden ser lentos {#plugins-that-may-be-slow}

El código escrito para Paper detiene el servidor mientras trabaja, y nada lo interrumpe. Por eso un plugin convertido de Java pide `hold_tick`. El servidor espera entonces a cada una de sus llamadas en vez de detenerla a los 10 ms, y el límite del tick tampoco las detiene. Una llamada puede durar la mitad de `crash-hang-seconds`, o de `max-tick-time` si es menor: 12,5 segundos por defecto. Un plugin con `hold_tick` que no se hizo para Paper tiene 5 segundos. Un `tick-budget-ms` que le des al plugin por su nombre cuenta en lugar de eso. Si es menor de 5 segundos, lo comparten todas las llamadas del plugin en un tick. Los demás plugins conservan el presupuesto que tenían.

Cuando un plugin así detiene el servidor 50 ms o más en un tick, el registro dice cuánto y en qué manejador, como mucho una vez cada 10 segundos. Cuando una llamada de un plugin hecho para Paper lleva 5 segundos, el registro dice a qué plugin y a qué manejador espera el servidor. Una llamada de un plugin convertido que tarda demasiado recibe un error de Java, que muestra el registro, y el plugin sigue. Si no termina ni así, el plugin se detiene para siempre. Todas las llamadas juntas terminan antes de que `crash-hang-seconds` reinicie el servidor, así que una que empieza tarde en un tick lento tiene menos tiempo. Cuando estos plugins han detenido un tick un segundo en total, algunas de sus llamadas esperan al siguiente: `player_move`, `mob_move`, `vehicle_tick`, `tab_complete`, `tick_start`, `tick_end`, los mensajes y las tareas que se ejecutan una vez. Vuelven por sí solas o no se pierden. Las demás llamadas siguen empezando, como en Paper, hasta que los plugins han trabajado y esperado 15 segundos en ese tick. Las que vienen después se omiten, y lo que un manejador podría haber cancelado se rechaza. El registro dice entonces cuál fue la primera y cuántas más hubo, como mucho una vez por minuto y plugin.

Un plugin así tiene un minuto para cargar cuando arranca el servidor y un minuto para guardar cuando se detiene. Un archivo con varios plugins de Java tiene un minuto por cada uno, y 5 minutos como máximo. A los 5 segundos el registro dice a qué plugin espera el servidor, y lo repite cada 15 segundos. Si recargas uno con jugadores conectados, todos se quedan parados, así que sus `on_unload`, `on_load` y `on_reload` comparten 15 segundos, o tres quintas partes de `crash-hang-seconds` o de `max-tick-time` si es menos. Sin nadie conectado comparten un minuto, o tres quintas partes de `max-tick-time`. El `load-budget-ms` que le des al plugin cuenta en lugar del minuto, pero no da a una recarga más que el tiempo que comparte.

Los plugins se detienen antes de que se guarden los mundos. Si tu contenedor o panel mata el servidor un rato después de pedirle que se detenga, como hace Docker tras `--stop-timeout`, pon ese tiempo por encima de lo que necesite tu plugin más lento. En un [reinicio en caliente](../hosting.md), los plugins del proceso nuevo tienen que cargar dentro de `restart-timeout`; si no, sigue el servidor antiguo.

Un plugin así también puede esperar a la web, a una base de datos o a otro servidor en medio de una llamada, con [`async_wait`](async-io.md#the-calls), como hace el hilo principal de Paper. Mientras tanto, todo el servidor está parado. Ese tiempo no sale del presupuesto del plugin. En un tick, cada plugin puede esperar 5 segundos, y todos los plugins juntos 15 segundos con los archivos y chunks que esperan, menos si `crash-hang-seconds` o `max-tick-time` equivale a menos de 25 segundos. Lo que han trabajado en el tick después del primer segundo se descuenta de esos 15. Mientras el servidor arranca, antes del primer tick, cada uno tiene un minuto.

Con `require-trusted-plugins=true`, `hold_tick` necesita tu concesión o un plugin de confianza. Sin él, el plugin se carga igualmente, con los 10 ms de siempre, y la consola avisa de que puede dejar de funcionar.

### Qué mide un presupuesto {#what-a-budget-measures}

Un presupuesto cuenta el tiempo de CPU que el hilo del plugin dedica a la llamada, incluidas las funciones del host a las que llama. El tiempo que el hilo pasa esperando para ejecutarse, como cuando la máquina está sobrecargada o usando swap, no cuenta. Una llamada que tarda más del cuádruple de su presupuesto en tiempo real, y al menos su margen de espera, supera su presupuesto sea cual sea su tiempo de CPU. Así que una que duerme o espera un bloqueo o E/S puede retener el tick hasta su margen de espera, pero no más. El margen de espera es de un segundo por defecto: `plugin-call-wait-ms` (de 50 a 10000 ms) en `calcite.properties` y `wait-ms` bajo `[plugins.<id>]` en `plugins/capabilities.toml` lo fijan. El margen de espera puede ser mayor que `crash-hang-seconds` o `max-tick-time`; el reinicio por cuelgue igualmente detiene el servidor primero. Los plugins que pueden retener el tick y las instancias vivas conservan su margen mayor de una vez y media el presupuesto. En Linux y Windows, ese tiempo real no incluye el tiempo que la máquina retuvo el hilo, como cuando todos los procesadores están ocupados o se ha agotado el límite de CPU de un contenedor. En Windows sí cuenta si el hilo también durmió o esperó algo más o menos en ese momento, y en macOS cuenta siempre, porque no dicen cuánto fue. Una trama de un traductor tiene al menos 1 segundo de tiempo real, porque cada una que supera su presupuesto desconecta a un jugador. El tiempo de las llamadas de la [carpeta de datos](data-and-config.md#the-data-folder) no cuenta para ninguno de los dos límites.

La llamada a un plugin de almacenamiento por el mundo que guarda tiene al menos 10 segundos de tiempo real, porque espera al disco. Durante los `plugin-fault-window-seconds` segundos siguientes a un fallo del plugin, el límite vuelve a ser el cuádruple del presupuesto, así que uno que se cuelga cada vez no retiene `save-all flush` mucho tiempo.

### Cómo se detiene una llamada {#how-a-call-is-stopped}

- **Nativo.** El código compilado con `--plugin` cuenta combustible en los saltos hacia atrás de los bucles y en la entrada de cada función, 1.000.000 por cada milisegundo de presupuesto, y una llamada que se queda sin él se detiene donde está. Una llamada que supera su presupuesto sin quedarse sin combustible, como una que pasa su tiempo en el host o durmiendo, se detiene en la siguiente función del host a la que llama, o se ejecuta hasta el final si no llama a ninguna, y en ambos casos cuenta como fallo.
- **WebAssembly.** El combustible cuenta instrucciones, 2.000.000 por cada milisegundo de presupuesto, así que un bucle sin fin se detiene en la misma instrucción en cualquier máquina. El motor también comprueba el tiempo cada milisegundo y detiene una llamada aproximadamente 1 ms después de que supere todo su presupuesto o su límite en tiempo real (16 ms en Windows). Una llamada que termina por encima de lo que le quedaba a su tick falla al volver. Un plugin con [`hold_tick`](#plugins-that-may-be-slow) no cuenta combustible, porque contarlo se lleva entre un tercio y la mitad de su tiempo. Solo lo detiene su tiempo, y sus llamadas `sense` de `mob_ai` se ejecutan cuando les toca, no por adelantado en un worker. Sí lo cuenta mientras el servidor graba sus entradas (`record-inputs`) o reproduce un registro.

Un plugin formado por varios, como un paquete de plugins convertidos, puede indicar con `part_running(name)` cuál de ellos se ejecuta a partir de ese punto de la llamada. Si la llamada se detiene o falla, el registro y el informe nombran esa parte, y también la que ocupó la mayor parte del tiempo de la llamada si es otra.

Un plugin que comprueba quién puede jugar, como uno que pide una contraseña a los jugadores, lo indica con `guards_logins(name, on)`. Si deja de funcionar, por sus fallos o porque lo indica él mismo, el registro y los operadores reciben el aviso de que no se comprueba el inicio de sesión de nadie, o de qué otro plugin sigue haciéndolo. Sin un proxy que reenvíe a los jugadores, un servidor en modo sin conexión deja entrar entonces a cualquiera con cualquier nombre, y la línea también lo dice.

## Memoria {#memory}

`plugin-heap-mb` en `calcite.properties` (256 MiB por defecto, de 1 a 1024) o el `heap-mb` propio de un plugin, hasta 2048, limita su memoria. Mientras `plugin-heap-mb` sea 256, un plugin con `hold_tick` y sin `heap-mb` propio tiene 512. Un archivo con varios plugins de Java tiene 256 más por cada plugin después del primero, hasta 2048. Si un plugin convertido sigue usando cuatro quintas partes de su memoria después de limpiarla, el registro lo dice.

- **Nativo.** Cada llamada se ejecuta en un heap propio del plugin que admite hasta el límite y se vacía cuando la llamada vuelve. Una llamada que lo llena entra en pánico, lo que es un fallo. Lo que un plugin conserva entre llamadas vive en el host, como sus [datos y configuración](data-and-config.md), y en los handles de registro que fija en `on_load`. Un plugin con la capacidad `live` tiene además una [instancia live](live-instance.md), cuya memoria no se vacía.
- **WebAssembly.** El límite se aplica a la memoria lineal de cada instancia, que se conserva entre llamadas y nunca se reduce. Las llamadas del plugin comparten una instancia, y un plugin de terreno tiene hasta 16 más para sus etapas de generación del mundo. El módulo no puede ampliar su memoria por encima del límite: un plugin en Calx entra en pánico, lo que es un fallo.

Un plugin nativo escrito en otro lenguaje, como C o Rust, no tiene ninguno de estos límites. Sus llamadas se ejecutan en la memoria del propio servidor: no se cuenta combustible, no hay tope de memoria y lo que una llamada reserva no se libera cuando vuelve o falla. Una llamada que supera su presupuesto sí se detiene en la siguiente función del host a la que llama, pero deja como estaba lo que tenía abierto o bloqueado. Si no llama a ninguna, se ejecuta hasta el final, así que un bucle sin fin retiene el servidor hasta que `crash-hang-seconds` lo reinicia. Instala un plugin así solo si confías en su autor, o compílalo para WebAssembly, donde los límites valen para cualquier lenguaje.

## Fallos {#faults}

Una llamada falla cuando:

- entra en pánico, o una llamada WebAssembly produce un trap,
- se queda sin combustible o supera su presupuesto,
- su `on_call` devuelve un estado negativo, salvo el de un servicio o el de un manejador de un evento de otro plugin, cuyo estado vuelve a quien llamó.

Todos salvo un estado negativo escriben `crash-reports/plugin-<time>-<id>.txt`, con la estructura de los informes de fallo de vanilla.

Un fallo le cuesta a un plugin solo esa llamada, y la siguiente se ejecuta con normalidad. Tras un pánico, un trap o una llamada detenida por superar su presupuesto, un plugin WebAssembly recibe una instancia nueva para la siguiente:

- Lo que guarda el host se conserva: los registros, las tareas, los manejadores, los comandos, las reclamaciones, los servicios y los handles del plugin, y todo lo que esté esperando, como un archivo.
- Lo que el módulo guardaba en su propia memoria entre llamadas se pierde. Un plugin en Calx solo guarda algo ahí si usa `Global` de `std.memory`, que entonces queda vacío. En un plugin en C o Rust, todas las variables estáticas vuelven a su valor inicial, y `on_load` no se ejecuta otra vez para asignarles un valor. Guarda en un [registro](data-and-config.md) lo que tenga que perdurar, y haz que el código que necesita un valor en caché lo vuelva a leer cuando falte. `on_unload` también se ejecuta en la instancia nueva, así que, si guarda variables estáticas, antes tiene que comprobar que se cargaron. Si no, sobrescribe el registro con los valores iniciales.

Un plugin que pide [`hold_tick`](#plugins-that-may-be-slow) se inicia de nuevo desde el principio. Uno convertido de Java tiene todo lo que sabe en esa memoria, así que en una instancia nueva no haría nada ni registraría ningún fallo. No se le llama durante el resto del tick. Después se [recarga](reloading.md) a partir del código en ejecución, con su `on_load` pero sin `on_unload`, así que se pierde lo que no había guardado. El fallo cuenta para el límite como cualquier otro, y un plugin que no se puede iniciar de nuevo se desactiva. Esto no ocurre mientras el servidor graba sus entradas, ni con un plugin que tiene `reloadable = false`, que genera terreno o que añade archivos a su paquete de datos. Sus llamadas siguientes fallan hasta que reinicies el servidor o el límite de fallos los desactive.

Un plugin que [guarda mundos](../../../../../docs/plugins/STORAGE.md) (en inglés) lo hace en una instancia aparte de la de sus demás llamadas. Un fallo en una llamada de almacenamiento cierra esa instancia, sea nativa o WebAssembly, y el servidor abre otra nueva.

Una [instancia live](live-instance.md#faults) que se detiene pierde su memoria y vuelve a empezar.

Cuando un traductor de protocolo falla con una trama, la línea del registro y el informe también dicen en qué trabajaba: el paquete, el jugador y el tamaño del cuerpo del paquete, por ejemplo `in play/minecraft:container_set_content to Steve, 214312 bytes`. Un paquete de un cliente más antiguo se indica con su número en el protocolo de ese cliente.

Tras `plugin-fault-limit` fallos (5 por defecto) en `plugin-fault-window-seconds` (60 por defecto), el plugin se desactiva: ya no se le llama, se libera su heap y se avisa en la terminal, en el registro y a los operadores en el chat. Si había impedido algo para protegerlo, el registro dice que ahora está abierto. `/plugin reload <id>` [lo inicia de nuevo](reloading.md), como tras un reinicio. Un plugin con generación del mundo en curso se desactiva cuando esta termina. Si se desactiva el proveedor de permisos, solo los operadores de nivel 4 conservan los permisos de los plugins que estaban disponibles hasta que se cargue de nuevo u otro plugin se haga cargo. Con `plugin-permission-fallback=true` se aplica el valor predeterminado de cada permiso. Los jugadores podrían obtener permisos que se les habían denegado. Lo mismo ocurre si `permissions` en `plugins/overrides.toml` indica un ID de plugin válido y ningún plugin se encarga de los permisos. Si esto ocurre al arrancar, Calcite deja una advertencia en el log. Reinicia el servidor después de corregir el identificador. Calcite comprueba esta opción al arrancar y cuando el plugin que se recarga asume, mantiene o deja esa función.

Un traductor de protocolos que da a cada conexión un montón propio (`TRANSLATE_FLAG_CONNECTION_HEAP`) puede entrar en pánico o devolver un error en una llamada para un cliente. Ese cliente se desconecta y el fallo no cuenta para el límite, así que los demás jugadores con una versión anterior siguen conectados. En cada ventana, solo los 5 primeros fallos de este tipo dejan una línea en el registro y un informe. Después, una sola línea dice cuántos más hubo. Una llamada que supera su presupuesto sí cuenta, porque retrasa el servidor para todos.

Pon `plugin-fault-limit=0` para no desactivar nunca un plugin por sus fallos, por ejemplo un traductor del que dependen todos los jugadores con una versión anterior. Para un solo plugin, pon `fault-limit` (de 0 a 1000) en `[plugins.<id>]` de `plugins/capabilities.toml`. Para ese plugin sustituye al límite del servidor.

Con un límite de 0, una llamada que falla se sigue deteniendo, y se sigue desconectando al cliente cuya trama hizo fallar al traductor. En cada ventana, solo los 5 primeros fallos dejan una línea en el registro y un informe. Después, una sola línea dice cuántos más hubo.

## Cuarentena {#quarantine}

El aislamiento no puede contener todo lo que hace un plugin nativo de confianza: un fallo en su código `unsafe`, como una violación de segmento, termina el servidor. Cada llamada se ejecuta bajo el contexto `plugin:<id>:<handler>`, así que el informe de fallo nombra al plugin, y el servidor lo pone en [cuarentena](../hosting.md#the-crash-report-and-the-quarantine). No se carga en el siguiente arranque hasta que un operador quita su entrada con `quarantine release`, por el número que le da `quarantine list`.
