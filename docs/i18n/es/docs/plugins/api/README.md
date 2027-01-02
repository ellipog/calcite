---
title: Referencia de calcite_v1
description: Cómo funciona la API de plugins de Calcite, con la convención de llamada, versiones, capacidades y estados, y una página para cada grupo de funciones.
---

# Referencia de calcite_v1

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Versión 1.193, a partir de [`plugins/api/v1/calcite_v1.toml`](../../../../../../plugins/api/v1/calcite_v1.toml). El diseño está en [`docs/plugins/DESIGN.md`](../../../../../plugins/DESIGN.md) (D2274).

La ABI estable y plana entre Calcite y sus plugins. Los plugins nativos usan la tabla del host que reciben en `calcite_v1_bind`; los de WASM importan las mismas funciones del módulo `calcite_v1`. Los argumentos son valores simples de C y WASM: enteros, flotantes, identificadores de 64 bits, un token de contexto y pares de puntero y longitud en la memoria del propio plugin.

## Convención de llamada {#calling-convention}

- Toda función recibe primero el token de contexto y devuelve un `i32`. Un valor negativo es un [estado](#statuses). Cero o más indica éxito: 0, un recuento, un booleano o la longitud del resultado en bytes, según la función.
- Un `bool` es un `u32` de valor 0 o 1, una enumeración es un `u32` y los identificadores y tokens de contexto son `u64`.
- Un argumento `str`, `bytes` o de disposición de registro consta de un puntero y una longitud en la memoria del plugin. Un `str` usa UTF-8. La disposición son los bytes little-endian del registro, y `layouts:` concatena varios registros.
- Un resultado escalar se escribe en el puntero de salida pasado al final. Un resultado `str`, `bytes` o de disposición se escribe en el búfer pasado al final como puntero y capacidad. La función devuelve la longitud total. Si supera la capacidad, no escribe nada y el host guarda los bytes hasta el final de la invocación; el llamador amplía el búfer y los lee con `take_result` sin repetir la llamada. El SDK lo hace automáticamente.
- Los plugins nativos llaman a través de la tabla `CalciteHostV1` entregada a `calcite_v1_bind`. Sus slots siguen el orden de ID de función y reciben primero el puntero `host` de la tabla. Los plugins WASM importan por nombre cada función de `calcite_v1`. El módulo `calcite.abi` del SDK llama a `calcite_v1_<name>` en ambos casos: el adaptador nativo las define sobre la tabla y, en `wasm32`, son las importaciones.
- El host solo llama al plugin a través de sus [exportaciones](#exports). El plugin obtiene la entrada con `invocation_input`, por lo que el host no escribe en su memoria sin que se lo pidan.
- Se aplican las mismas comprobaciones a plugins nativos y WASM: que el token coincida exactamente con el emitido para una invocación activa, que la función acepte su ámbito, que esté en la fase de carga si la necesita, que su funcionalidad esté disponible y que tenga la capacidad requerida.

## Versiones {#versioning}

- Un plugin compilado para la versión mayor N se carga en cualquier host de esa versión mayor (D35). El host lee primero `calcite_v1_plugin_abi` y rechaza con un mensaje claro otras versiones mayores.
- Una versión menor solo añade funciones, eventos, proveedores, valores de enumeración, estados, funcionalidades y capacidades. Cada elemento indica la versión que lo añadió. Los ID de función son consecutivos y no se reutilizan.
- El plugin comprueba `has_feature` antes de depender de cualquier funcionalidad salvo `core`. Una función de una versión menor más reciente devuelve `unsupported` en un host antiguo: el adaptador nativo comprueba `fn_count`, `struct_size` y que los punteros no sean NULL. El host enlaza una importación WASM desconocida con una función auxiliar que devuelve ese estado.
- Las funciones marcadas como ligadas al protocolo leen o escriben paquetes sin procesar. El plugin que las use declara su intervalo de `protocol` en `plugin.toml`. Si el protocolo del servidor está fuera, el host rechaza la carga y `/upgrade` no continúa de forma predeterminada. Las demás toleran cambios de versión: los ID se resuelven por nombre al cargar y no se fijan en el plugin.

## Páginas {#pages}

| Página | Contenido |
| --- | --- |
| [Núcleo](core.md) | Versión de la ABI, funciones, capacidades, errores, registros y entrada y salida de la invocación actual. |
| [Servidor, tiempo y números aleatorios](server.md) | Tiempo de juego, hora real del tick, directorio de jugadores, mensajes generales y flujos aleatorios deterministas del plugin (D44). |
| [ID con espacio de nombres](id.md) | Los ID con espacio de nombres se resuelven a identificadores de ejecución durante la carga. Así, los plugins compilados no incorporan los ID numéricos de vanilla y siguen funcionando tras actualizar Minecraft sin recompilarlos. |
| [Texto](text.md) | Los componentes de texto cruzan la ABI en NBT, el mismo formato que utiliza el protocolo. |
| [Jugadores](player.md) | Jugadores accesibles por identificador: nombres, ubicaciones, mensajes, teletransportes, modos de juego y conexiones. |
| [Entidades](entity.md) | Entidades accesibles por identificador e instantáneas de entidades en bloque. |
| [Mundos](world.md) | Mundos, mapas de altura, sonidos, partículas y mundos creados en tiempo de ejecución. |
| [Bloques y chunks](block.md) | Estados de bloque individuales, por cajas y por secciones de chunk, y NBT de entidades de bloque. |
| [Inventarios y objetos](inventory.md) | Inventarios accesibles por identificador, contenedores virtuales y pilas de objetos en NBT. |
| [Funciones de eventos](event.md) | Suscripción a eventos, modificación y cancelación del evento actual y eventos definidos por plugins. |
| [Comandos](command.md) | Árboles de comandos Brigadier registrados al cargar, respuestas a los emisores y comandos de consola. |
| [Permisos](permission.md) | Nodos de permiso con valores predeterminados según el nivel de operador y comprobación de permisos. |
| [Datos persistentes y de sesión](data.md) | Registros NBT del anfitrión por jugador, entidad, chunk, mundo o instancia global; se guardan junto al mundo y en el diario de rescate (D36). |
| [Configuración](config.md) | El archivo `config.toml` del plugin. |
| [Tareas](task.md) | Tareas diferidas y recurrentes que siguen a su propietario entre regiones. |
| [Mensajes](message.md) | Mensajes entre instancias del mismo plugin y hacia otros plugins, entregados en la barrera en un orden fijo (D16, D50). |
| [Servicios](service.md) | Servicios tipados que un plugin exporta y otros llaman, tanto nativos como WASM. |
| [Registros personalizados](registry.md) | Los plugins registran sus entradas al cargarse. Los identificadores nuevos se añaden al final de los registros sincronizados. Consulta las reglas de recarga en `registry_register` y `recipe_register`. |
| [Funciones de proveedores](provider.md) | Reclamar sistemas de juego para envolverlos o reemplazarlos, y llamar al siguiente proveedor o a vanilla. |
| [Generación de mundos](worldgen.md) | Secciones, mapas de altura, entidades y entidades de bloque de una etapa del chunk en un contexto de generación. |
| [Objetos virtuales](virtual.md) | Objetos que solo se representan mediante paquetes y se muestran a jugadores seleccionados. |
| [E/S asíncrona](async.md) | E/S fuera del tick. Sus resultados entran en el tick como entradas registradas, de modo que `--replay` los reproduce sin depender del exterior (D21). |
| [Protocolo y conexiones](net.md) | Paquetes sin procesar, saludo inicial, canales de cargas personalizadas, tareas de configuración, reasignación de registros y decisiones de inicio de sesión. Las funciones de paquetes sin procesar se fijan a una versión de protocolo. |
| [RPC de administración](rpc.md) | Métodos que un plugin añade a la API JSON-RPC del servidor de administración para que sus clientes los llamen. |
| [Paquetes de recursos](resource_pack.md) | Paquetes que un plugin publica con el servidor en marcha y la dirección desde la que un jugador descarga cada uno. |
| [Instancia live](live.md) | Lo que llama la instancia live de un plugin. Cada función actúa al instante y ve lo que hicieron las anteriores. Las posiciones pueden estar en cualquier chunk cargado de cualquier mundo. Cuando una de ellas recibe o da una pila, es el ID en ejecución de su objeto como `u32` little-endian, su cantidad como `i32` little-endian y después, si tiene alguno, sus cambios de componentes como compuesto NBT binario sin nombre, uno quitado como `!` y su ID; ningún byte es una pila vacía. Un componente que no se puede codificar se omite de una pila que se da, y un objeto que no está registrado la convierte en una vacía. Una posición a más de 30 000 000 bloques en x o z, o 20 000 000 en y, y NBT con más de 496 niveles son `bad_argument`. Lo que otro plugin protege contra plugins con `world_guards_set` da `conflict`, o false si la función indica si algo cambió. Las entidades y los bloques propios del plugin que hay ahí sí se pueden cambiar, pero no se pueden poner nuevos. |
| [Carpeta de datos](data_folder.md) | Una carpeta de `plugins/` que se lee y se escribe al momento. Las rutas son relativas a ella, con `/` entre los nombres. Si `data_folder` es una lista en `plugin.toml`, una ruta empieza por el nombre de su carpeta. Una llamada fallida devuelve `not_found` si no existe el archivo o una carpeta del camino, `denied` si la ruta sale de la carpeta o el sistema la rechaza, `budget_exceeded` al superar los límites de llamadas y bytes, e `io_error` en cualquier otro caso. Después, `last_error` explica el motivo. El tiempo de estas llamadas no cuenta para los presupuestos del plugin. |
| [Bases de datos en la carpeta de datos](database.md) | Bases de datos SQLite en la carpeta de datos del plugin, manejadas llamada a llamada como la propia interfaz de SQLite. Sirven para código que trae su propio controlador de base de datos, como un plugin convertido de Java. `async_sql` es más sencilla y no retrasa el tick. SQL no llega a ningún archivo fuera de la carpeta: un `ATTACH` que `database_run` recibe solo acepta una ruta de ella, y cualquier otro, igual que `VACUUM INTO`, solo una base de datos en memoria. Cada llamada devuelve una respuesta que empieza con 33 bytes en little-endian: el código de resultado de SQLite (`i32`), indicadores (`u8`: 1 si hay una transacción abierta, 2 si la llamada falló porque SQLite habría esperado un bloqueo, que puede tener otra conexión del plugin, 4 si la llamada sigue fuera del tick), `changes()`, `total_changes()` y el ID de la última fila insertada (`i64` cada uno), y la longitud de lo que dice SQLite de un error (`u32`), que va al final de la respuesta. Un error de SQLite también es una respuesta así. Una llamada fallida devuelve `bad_handle` si la base de datos o la sentencia no existe, `denied` si la ruta sale de la carpeta y `budget_exceeded` al superar los límites de la carpeta de datos. El tiempo de estas llamadas no cuenta para los presupuestos del plugin. |
| [Páginas web](web.md) | Rutas en el propio puerto del servidor cuyas solicitudes van a un programa de esta máquina, y la dirección en la que las encuentra el navegador de un jugador. |
| [Eventos](events.md) | Todos los eventos, sus ámbitos y sus campos. |
| [Proveedores](providers.md) | Todos los sistemas de juego reemplazables y sus operaciones. |
| [Tipos](types.md) | Enumeraciones y disposiciones de registros en bloque. |

## Estados {#statuses}

| Estado | Código | Significado |
| --- | --- | --- |
| `ok` | 0 | La llamada tuvo éxito. |
| `bad_argument` | -1 | Un argumento está fuera de rango, el valor de enumeración no está definido o el puntero y la longitud no caben en la memoria del plugin. |
| `bad_handle` | -2 | Un identificador es nulo donde se requiere uno, o es del tipo incorrecto. |
| `stale_handle` | -3 | La generación del identificador ya no coincide con la de su slot: el jugador salió, se eliminó la entidad o finalizó la tarea. |
| `unsupported` | -4 | El host no ofrece la función o su funcionalidad, o la función se añadió en una versión menor más reciente. Comprueba primero `has_feature`. |
| `wrong_scope` | -5 | No se puede invocar la función desde el ámbito de este token de contexto, por ejemplo una función de región desde un hilo de generación de mundos. |
| `wrong_phase` | -6 | La función no es válida en este momento: solo se permite durante la carga del plugin, antes del mundo, y la carga terminó; o modifica algo en una llamada de solo lectura, como `sense` de `mob_ai`; o intenta delegar fuera de la llamada de proveedor o por segunda vez en la misma. |
| `missing_capability` | -7 | El plugin no tiene concedida la capacidad que necesita la función. |
| `stale_context` | -8 | El token no coincide con una invocación activa o se refiere a una que ya terminó y cuyas vistas caducaron. |
| `not_found` | -9 | Lo indicado por nombre no existe: un ID, mundo, jugador, servicio o registro almacenado. |
| `denied` | -10 | El host rechazó la petición, por ejemplo porque otro plugin canceló el teletransporte o al jugador le falta un permiso. |
| `out_of_region` | -11 | La posición o la entidad está fuera de los chunks de la región que hizo la llamada. Usa un mensaje para llegar a ella. |
| `conflict` | -12 | Otro plugin ya ocupa el nombre, el ID o el objetivo del proveedor exclusivo. |
| `bad_utf8` | -13 | Un argumento de cadena no es UTF-8 válido. |
| `bad_layout` | -14 | La longitud del búfer masivo no coincide con su disposición o no se pueden decodificar los bytes NBT. |
| `budget_exceeded` | -15 | El plugin agotó su presupuesto de tick o de generación de mundos y el host detuvo la invocación. También la da una llamada para el contenedor o el almacenamiento de otro plugin si se agotó el tiempo del tick para eso: no se preguntó al otro plugin y quien llama continúa. |
| `protocol_mismatch` | -16 | Una llamada ligada al protocolo no coincide con la versión del servidor o con el intervalo de `protocol` declarado por el plugin. |
| `io_error` | -17 | Una operación asíncrona falló fuera del plugin: en la red, el disco o la base de datos. |
| `pending` | -18 | Una operación asíncrona aún no ha concluido. |
| `internal` | -19 | El host falló de una forma que el plugin no puede corregir. El host registra los detalles. |
| `service_failed` | -20 | El servicio al que llegó `service_call` o el proveedor al que llegó `provider_call_next` sufrió un pánico o una trampa, agotó su propio presupuesto o respondió con más de 1 MiB. Nada de lo que hizo surte efecto. También si falló el plugin por cuyo contenedor o almacenamiento se preguntó, que puede haber cambiado algo antes. |

## Ámbitos {#scopes}

| Ámbito | Valor del token | Tipo del SDK | Contenido |
| --- | --- | --- | --- |
| `region` | 1 | `RegionCtx` | El tick de una región: eventos, comandos de jugadores, tareas sobre jugadores, entidades y chunks, y mensajes a una posición. Las vistas de la región son válidas hasta que el manejador vuelve (D16, D50). |
| `global` | 2 | `GlobalCtx` | La fase global en un solo hilo: carga y descarga, temporizadores `@every`, mensajes a la instancia global y comandos de consola. Solo llega a las regiones mediante mensajes. |
| `worldgen` | 3 | `WorldgenCtx` | Un hilo de chunks: una etapa de generación o una llamada de almacenamiento. No tiene estado y deriva la semilla de la del mundo, el plugin, el chunk y la etapa, así que las llamadas pueden ejecutarse en cualquier orden y en paralelo. |
| `net` | 4 | `NetCtx` | Procesamiento de red de una conexión: consultas de estado, inicio de sesión, configuración, paquetes sin procesar y cargas personalizadas, antes o fuera del tick de región. |
| `storage` | 5 | `StorageCtx` | Hilo de almacenamiento de una instancia de proveedor fijada al mundo. Su identificador de almacén no es válido en otras llamadas. |
| `server` | 6 | `ServerCtx` | Todo el servidor, en un solo hilo mientras no se procesa ninguna región: cada evento, comando, tarea, mensaje y resultado asíncrono de un plugin con `whole_world`, en lugar del ámbito de región o global. Cualquier jugador conectado, bloque y entidad, de cualquier región y mundo, cuenta como si estuviera en esta región. Los cambios de una llamada se ven en sus lecturas posteriores y se aplican cuando vuelve, si termina bien. La carga, la descarga, los proveedores y los servicios conservan sus ámbitos habituales. Desde 1.20. |
| `live` | 7 | `LiveCtx` | La instancia live del plugin, en el hilo del servidor, entre los pasos del propio servidor: una `LiveCall`, o una función de retorno del plugin. Lo que cambia en el mundo cambia al instante. Necesita la capacidad `live`. |

## Tokens de contexto {#context-tokens}

El token de contexto es un `u64` que el host emite por invocación: el slot en los bits 0 a 31, su número de serie en los bits 32 a 55, el ámbito (1 región, 2 global, 3 generación de mundos, 4 red, 5 almacenamiento, 6 servidor, 7 live) en los bits 56 a 59 y las marcas en los bits 60 a 63, con el bit 60 para la fase de carga. Toda función lo recibe primero. Un token que no coincide exactamente con el emitido para una invocación activa da `stale_context`.

## Identificadores {#handles}

Un identificador es un `u64`: el índice del slot en los bits 0 a 31, su generación en los bits 32 a 55 y el tipo de identificador en los bits 56 a 63. Cero es el identificador nulo. Si su generación ya no coincide con la del slot, da `stale_handle`. En un identificador `registry_entry`, el índice es el ID numérico de la entrada en tiempo de ejecución dentro de su registro, que los búferes masivos llevan como `u32`, salvo al descubrir paquetes. Entonces una entrada personalizada de un registro respaldado por paquetes tiene activado el bit 31 del índice. Su identificador sigue siendo válido para `id_name`; resuelve de nuevo el nombre tras la carga para obtener el ID numérico.

| Tipo | Código | Almacenable | Significado |
| --- | --- | --- | --- |
| `player` | 1 | sí | Un jugador conectado o conocido. |
| `entity` | 2 | sí | Una entidad en un chunk cargado. |
| `world` | 3 | sí | Un mundo cargado (una dimensión). |
| `chunk` | 4 | sí | Una columna de chunk, para datos y tareas de chunk. |
| `inventory` | 5 | no | El inventario de un contenedor o jugador, o un contenedor virtual. |
| `registry_entry` | 6 | sí | Una entrada válida durante esta ejecución del servidor. El índice es el ID en tiempo de ejecución, salvo si el bit 31 está activo durante el descubrimiento de paquetes. Resuelve el nombre tras la carga para obtener el ID definitivo. |
| `task` | 7 | sí | Una tarea programada. |
| `scratch` | 8 | no | Un búfer temporal del host con un resultado grande. Se lee por tramos desde un desplazamiento con `scratch_read` y se libera con `scratch_free` o al acabar la invocación. |
| `connection` | 9 | no | Una conexión de cliente desde el saludo inicial. En una llamada de red, `0x0900000000000000` (tipo 9, generación y slot cero) identifica la conexión actual. Las llamadas de región y globales requieren un identificador activo. |
| `config_task` | 10 | sí | Una tarea de configuración registrada por el plugin. |
| `virtual_object` | 11 | sí | Un objeto que se muestra solo mediante paquetes a los jugadores elegidos. |
| `async_op` | 12 | sí | Una operación de E/S asíncrona en curso o completada. |
| `service` | 13 | sí | Un servicio que un plugin exporta para otros. |
| `subscription` | 14 | sí | Una suscripción a eventos o paquetes. |
| `provider` | 15 | sí | Una reclamación sobre un sistema de juego. |
| `command` | 16 | sí | Un comando registrado. |
| `rpc_method` | 17 | sí | Un método registrado en la API JSON-RPC del servidor de administración. |
| `filter` | 18 | no | Qué entidades quiere un plugin, creado durante su carga. |

## Funcionalidades {#features}

| Funcionalidad | Bit | Desde | Contenido |
| --- | --- | --- | --- |
| `core` | 0 | 1.0 | Registros, tiempo, IDs, texto, jugadores, entidades, mundos, bloques, inventarios, eventos, comandos, permisos, datos, configuración, tareas y mensajes. Todos los hosts lo tienen. |
| `worldgen` | 1 | 1.0 | Proveedores de generación de mundos y funciones que leen y escriben las secciones de una etapa del chunk. |
| `dynamic_worlds` | 2 | 1.0 | Crea y descarga mundos en tiempo de ejecución, con generadores y almacenamiento de chunks personalizados. |
| `custom_registries` | 3 | 1.0 | Registra bloques, estados de bloque, objetos, componentes de datos, entidades, entidades de bloque, fluidos, menús, recetas, partículas y sonidos personalizados antes de cargar el mundo. |
| `providers` | 4 | 1.0 | Reclama sistemas de juego reemplazables: IA de criaturas, rutas, generación, combate, física, reglas de bloques, botín, recetas, intercambios, almacenamiento de chunks, autenticación, permisos y vistas por jugador. |
| `virtual` | 5 | 1.0 | Objetos visibles solo mediante paquetes para los jugadores elegidos: bloques y entidades ficticios, hologramas, barras de jefe, marcadores laterales, equipos, entradas de la lista de la tecla Tab, cámaras y bordes del mundo individuales. Los demás tipos devuelven `unsupported`. |
| `async_io` | 6 | 1.0 | HTTP fuera del tick, archivos en la carpeta del plugin, una base de datos SQLite por plugin y sockets. Sus resultados llegan al tick como entradas registradas (D21). |
| `raw_packets` | 7 | 1.0 | Acceso a paquetes sin procesar y al saludo, ligado a la versión del protocolo. El plugin que lo usa declara su intervalo de `protocol` en `plugin.toml`. |
| `modded_clients` | 8 | 1.0 | Tareas de configuración, canales de cargas personalizadas y reasignación de registros por conexión para portar al servidor mods del cliente. |
| `services` | 9 | 1.0 | Servicios que un plugin exporta y otros llaman, entre plugins nativos y WASM. |
| `plugin_events` | 10 | 1.0 | Eventos que un plugin define y dispara y a los que se suscriben otros. Están disponibles para plugins nativos y WebAssembly, no para los de otros entornos de ejecución. |
| `management_rpc` | 11 | 1.0 | Métodos que un plugin añade a la API JSON-RPC del servidor de administración. |
| `resource_packs` | 12 | 1.8 | Paquetes de recursos que un plugin publica con el servidor en marcha y que los jugadores descargan desde el propio puerto del servidor o desde la dirección del operador. |
| `live` | 14 | 1.22 | Una instancia live: memoria que dura entre las llamadas del plugin, salvo las de generación de mundos y paquetes sin procesar, y funciones que leen y cambian el mundo al instante. Solo para plugins nativos. |
| `feature_types` | 15 | 1.22 | Tipos de feature del plugin para que los paquetes de datos los usen en la generación de mundos. Una biblioteca nativa precompilada también la tiene. |
| `storage_jobs` | 17 | 1.44 | Trabajos para un proveedor de `storage_claim`: el servidor le dice qué registros leerá pronto, ejecuta en otros hilos el trabajo que reparte y le pide mantenimiento mientras no se le pide nada más. La guía de proveedores de almacenamiento describe las operaciones. |
| `data_folder` | 13 | 1.20 | Una carpeta de `plugins/` que un plugin lee y escribe al momento, como la que tenía cuando era un plugin de Java. |
| `web` | 16 | 1.28 | Páginas web en el propio puerto del servidor, o en uno que configure el operador, a las que responde un programa de esta máquina. Un servidor con `plugin-web=false` no la tiene. |
| `complete_worldgen` | 18 | 1.132 | Solo se ofrece en --render-generator y --check-generator con un único plugin. No está disponible en el servidor. |

## Capacidades {#capabilities}

El plugin solicita capacidades en `plugin.toml`. Por defecto recibe las que el administrador no deniegue en `plugins/capabilities.toml`, salvo `ore_settings`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` y `pause_hold`, que siempre requieren una concesión explícita allí. Con `require-trusted-plugins=true`, las que se conceden al solicitarlas no requieren nada más. Para las demás, concédelas allí o, si la capacidad lo permite, incluye el plugin en `trusted-plugins` (D15, D2514).

| Capacidad | Bit | Concedida al solicitarla | Permite |
| --- | --- | --- | --- |
| `events` | 0 | sí | Se suscribe a eventos y cambia su resultado. |
| `commands` | 1 | sí | Registra comandos y responde a quien los envía. |
| `world_write` | 2 | sí | Modifica bloques, entidades de bloque, entidades e inventarios. |
| `player_admin` | 3 | sí | Expulsa y transfiere jugadores, cambia su modo de juego o sus habilidades y les da permisos, también los de todos los comandos de Minecraft, como `/op`. Con `require-trusted-plugins=true`, un nodo de un comando de Minecraft, o `minecraft.commandblock`, puesto en true solo cuenta si viene de un plugin que también tiene `session_op`. |
| `persistence` | 4 | sí | Guarda datos persistentes y de sesión junto al mundo (D36). |
| `messaging` | 5 | sí | Envía mensajes a otros plugins, define eventos de plugin y exporta y llama a servicios. |
| `virtual` | 6 | sí | Muestra a los jugadores objetos que solo existen en paquetes y contenedores virtuales. |
| `files` | 7 | sí | Lee y escribe archivos en la carpeta del plugin. |
| `sqlite` | 8 | sí | Usa la base de datos SQLite del propio plugin. |
| `registries` | 9 | no | Registra contenido personalizado, lo que modifica los mundos guardados y lo que deben conocer los clientes, y añade un paquete de datos que cambia los datos del juego mientras el plugin esté cargado. |
| `providers` | 10 | no | Envuelve o reemplaza un sistema de juego. Con `require-trusted-plugins=true`, el sí de un proveedor de permisos a un comando de Minecraft solo cuenta si el plugin también tiene `session_op`, y su no cuenta siempre. |
| `dynamic_worlds` | 11 | no | Crea y descarga mundos. |
| `console` | 12 | no | Ejecuta comandos como la consola, y pone funciones, estructuras y generación de mundos, que pueden ejecutar comandos, en un paquete de datos que crea el plugin. |
| `net_http` | 13 | no | Envía solicitudes HTTP y HTTPS a otros hosts. |
| `sockets` | 14 | no | Abre conexiones TCP, UDP y WebSocket. |
| `raw_packets` | 15 | no | Lee, cambia y cancela los paquetes sin procesar que envían y reciben los clientes, envía esos paquetes y cambia los saludos de conexión. |
| `auth` | 16 | no | Decide el acceso como proveedor de autenticación, o deja entrar a un jugador con otro nombre o UUID. |
| `modded_clients` | 17 | no | Registra canales de cargas personalizadas y tareas de configuración, envía cargas personalizadas, reasigna IDs de registro por conexión, registra objetos sin `base` que solo muestra un cliente con mods, registra bloques que se muestran de forma distinta en un cliente vanilla que en el servidor y registra entidades cuyas dimensiones difieren de su `template` vanilla. |
| `session_op` | 18 | no | Anula los niveles de operador de los jugadores conectados hasta la desconexión. También lo necesita un plugin para dar a los jugadores los comandos de Minecraft con `player_set_permissions` donde `require-trusted-plugins=true`. Con `require-trusted-plugins=true` requiere una concesión explícita, incluso para los plugins de confianza. En ese caso, un proveedor de permisos también la necesita para que cuente su sí a un comando de Minecraft. |
| `management_rpc` | 19 | no | Registra métodos en la API JSON-RPC del servidor de administración. Sus clientes los llaman con el secreto de administración. |
| `moderation` | 20 | no | Lee, crea y elimina condicionalmente vetos de jugadores. |
| `mine_as_player` | 21 | no | Solicita más acciones de minería en supervivencia después de que un jugador mine un bloque. Con `require-trusted-plugins=true` requiere una concesión explícita, incluso para los plugins de confianza. |
| `protect_mining` | 22 | no | Veta la extracción antes de retirar el bloque. Con `require-trusted-plugins=true` requiere una concesión explícita, incluso para los plugins de confianza. |
| `action_audit` | 23 | no | Consultar datos de entidades de bloque e inventarios en los registros de acciones y vetar la minería antes de simularla. Con `require-trusted-plugins=true` requiere una concesión explícita, incluso para los plugins de confianza. |
| `udp_listen` | 24 | no | Recibir datagramas UDP en vivo y responder a remitentes recientes. Con `require-trusted-plugins=true` requiere una concesión explícita, incluso para los plugins de confianza. |
| `mine_from_origin` | 25 | no | Permite que `try_break_as_player` alcance bloques fuera del alcance normal a un máximo de 16 bloques de la extracción original, o hasta la distancia que el operador fije para el plugin. También requiere `mine_as_player`. Con `require-trusted-plugins=true`, ambas requieren una concesión explícita, incluso para los plugins de confianza. |
| `mining_observer` | 26 | no | Lee observaciones limitadas de extracciones y bloques mostrados cerca del jugador. En modo estricto, incluso los plugins de confianza necesitan permiso explícito. |
| `visibility_control` | 27 | no | Controla temporalmente una visibilidad más estricta para un jugador de la región. En modo estricto, incluso los plugins de confianza necesitan permiso explícito. |
| `whole_world` | 28 | no | Alcanza a todos los jugadores, bloques y entidades del servidor desde cualquier llamada. Los eventos, comandos, tareas, mensajes y resultados asíncronos del plugin se ejecutan en el ámbito `server`, en un solo hilo mientras no se procesa ninguna región. |
| `live` | 31 | no | Conserva memoria entre llamadas y cambia al instante cualquier mundo, entidad y jugador, en el hilo del servidor y sin presupuesto de tick. Un plugin que la recibe y no es nativo, o está compilado con un SDK anterior a 1.22, no se carga. |
| `hold_tick` | 30 | no | Tardar hasta 5 segundos en un tick, como puede hacer el código escrito para Paper, donde otro plugin se detendría al agotar su presupuesto de tick. El servidor lo espera, y el registro dice cuándo ocurrió. Con `require-trusted-plugins=true`, necesita la concesión del operador o un plugin de confianza. |
| `data_folder` | 29 | no | Lee y escribe la carpeta que `data_folder` indica en `plugin.toml`, `plugins/<data_folder>/`, con llamadas que responden al momento. Con `require-trusted-plugins=true` hace falta el permiso del operador o que el plugin sea de confianza. |
| `world_files` | 61 | no | Lee los archivos de todos los mundos del servidor con `world_file_open`. Eso incluye el inventario, el cofre de ender y la posición de cada jugador. Con `require-trusted-plugins=true` hace falta el permiso del operador o que el plugin sea de confianza. |
| `server_log` | 62 | no | Recibe cada línea que el servidor escribe en el registro, con el evento `log_lines`. El registro puede contener datos privados: las direcciones IP de los jugadores, lo que dicen y los comandos que ejecutan, con las contraseñas que lleven. Con `require-trusted-plugins=true` hace falta el permiso del operador o que el plugin sea de confianza. |
| `tcp_listen` | 60 | no | Abrir puertos TCP y aceptar las conexiones que lleguen, en lo que permita `listen` en `plugins/capabilities.toml`. Con `require-trusted-plugins=true` requiere una concesión explícita, incluso para los plugins de confianza. |
| `web` | 32 | no | Pasar solicitudes web de fuera a un programa de esta máquina al que antes solo se llegaba desde ella. |
| `reserved_loot` | 33 | no | Reserva cofres y barriles sin abrir según su tabla de botín. En modo estricto, incluso los plugins de confianza necesitan permiso explícito. |
| `ore_settings` | 34 | no | Cambia cuatro ajustes de minerales en `calcite.properties` para el próximo inicio. El propietario debe conceder este permiso explícitamente, incluso para plugins de confianza con `require-trusted-plugins=false`. |
| `pause_hold` | 35 | no | Permite que el servidor siga procesando ticks sin jugadores. El propietario debe conceder esta capacidad de forma explícita incluso a los plugins de confianza. La denegación tiene prioridad. |
| `broadcast_filter` | 36 | no | Lee y filtra los mensajes del sistema enviados con `server_broadcast`, incluidos el permiso y los destinatarios. En modo estricto se requiere una autorización explícita incluso para los plugins de confianza. |
| `recovery_read` | 37 | no | Leer instantáneas y resultados de recuperación. En ambos modos, el propietario debe conceder este permiso explícitamente incluso a los plugins de confianza. Una denegación tiene prioridad. |
| `recovery_history` | 38 | no | Observar cambios de inventario confirmados y muertes. En ambos modos, el propietario debe conceder este permiso explícitamente incluso a los plugins de confianza. Una denegación tiene prioridad. |
| `recovery_write` | 39 | no | Solicitar una recuperación con comprobación del estado actual. En ambos modos, el propietario debe conceder este permiso explícitamente incluso a los plugins de confianza. Una denegación tiene prioridad. |
| `recovery_compensate` | 40 | no | Permitir que un plugin con permiso de escritura para la recuperación otorgue compensaciones. En ambos modos, el propietario debe conceder este permiso explícitamente incluso a los plugins de confianza. Una denegación tiene prioridad. |

### Importaciones por capacidad {#imports-by-capability}

Un `plugin.wasm` que importe alguna de estas funciones de `calcite_v1` debe solicitar su capacidad en `plugin.toml`. El directorio de plugins contrasta las importaciones de una subida con esta tabla antes de la revisión. Las funciones que no figuran no necesitan capacidad.

| Capacidad | Importaciones |
| --- | --- |
| `events` | `event_subscribe`, `event_lookup`, `event_subscribe_filtered`, `event_set_required`, `event_levels` |
| `commands` | `command_register`, `command_add`, `command_remove` |
| `world_write` | `player_teleport`, `entity_spawn`, `entity_remove`, `entity_teleport`, `entity_set_velocity`, `entity_damage`, `entity_heal`, `entity_add_effect`, `entity_nbt_merge`, `block_set`, `blocks_write`, `block_entity_nbt_merge`, `chunk_section_write`, `inventory_set`, `team_create`, `team_remove`, `team_format`, `player_set_team`, `entity_remove_effect`, `player_heal`, `container_set_loot_table`, `player_merchant_reset`, `player_give_experience`, `player_set_food`, `world_set_border_size`, `world_set_border_center`, `world_set_pvp`, `world_set_spawning`, `world_set_difficulty`, `world_set_time`, `world_set_weather`, `terrain_request`, `world_restore`, `player_grant_sequence`, `player_grant_items`, `player_teleport_cost`, `player_equipment_effects`, `world_guards_set`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_copy`, `player_teleport_cost_points`, `player_give_levels`, `player_set_experience`, `block_decay_leaves`, `chunk_load`, `player_move_by`, `crafting_transfer`, `world_guards_read`, `player_merchant_preview`, `player_item_sequence`, `player_item_transaction`, `player_set_enchantment_seed`, `player_set_post_effects`, `player_change_post_effect`, `player_resend_post_effects`, `entity_swing`, `entity_hurt_animation`, `player_spin_attack`, `projectile_hit_entity`, `player_teleport_request`, `entity_nbt_remove`, `player_ally_rules`, `player_set_ally_rule`, `player_remove_ally_rule`, `entity_damage_with`, `world_set_void_damage`, `terrain_request_batch`, `entity_display_update`, `player_drop_slot`, `player_drop_stack`, `world_drop_item`, `world_feature_preview`, `world_set_game_rule`, `world_set_border_effects`, `scoreboard_change`, `player_advancement_change`, `menu_open`, `menu_close`, `menu_set_title`, `menu_set_property`, `player_select_slot`, `player_set_cooldown`, `recipe_add`, `recipe_remove`, `recipe_reset`, `recipe_book_change`, `menu_set_offers`, `entity_act`, `world_act`, `block_act`, `world_change`, `map_change`, `menu_leave`, `block_update`, `chunks_load`, `connection_go_on`, `connection_act`, `advancement_load`, `advancement_remove`, `player_add`, `brew_mix_add`, `brew_mix_remove`, `brew_mix_reset` |
| `player_admin` | `player_set_game_mode`, `player_kick`, `player_transfer`, `player_set_abilities`, `player_reconfigure`, `player_change_server`, `player_run_command`, `player_set_permissions`, `player_run_command_now`, `permission_answers` |
| `persistence` | `data_read`, `data_write`, `data_remove`, `player_data_read`, `player_data_write` |
| `messaging` | `event_define`, `event_fire`, `message_send_plugin`, `service_export`, `service_lookup`, `service_call`, `server_plugins`, `plugin_services`, `plugin_description` |
| `virtual` | `inventory_open_virtual`, `virtual_create`, `virtual_update`, `virtual_show`, `virtual_hide`, `virtual_destroy`, `player_set_prefix`, `player_set_prefix_layer`, `player_open_book`, `inventory_track_virtual`, `inventory_edit_virtual`, `inventory_close_virtual`, `inventory_set_virtual_title`, `player_set_skin`, `player_reset_skin`, `inventory_set_virtual_interactive`, `player_set_suffix`, `pause_dialog_set`, `dialog_show`, `world_set_biome_remap`, `world_clear_biome_remap` |
| `files` | `async_file` |
| `sqlite` | `async_sql` |
| `registries` | `registry_register`, `block_states_register`, `recipe_register`, `data_pack_file`, `loot_table_add`, `data_pack_put`, `data_pack_read` |
| `providers` | `provider_claim`, `permission_invalidate`, `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target`, `mob_attack`, `goal_remove`, `goal_move`, `goal_add`, `path_malus_set`, `path_block_type_set`, `provider_claim_ops`, `worldgen_claim`, `brain_sensor_edit`, `brain_behavior_edit`, `worldgen_generator` |
| `dynamic_worlds` | `world_create`, `world_unload`, `storage_claim`, `world_open_state`, `storage_file_read`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove`, `storage_file_sync`, `world_snapshot`, `world_rollback`, `world_delete`, `storage_file_read_at`, `storage_file_write_at`, `storage_file_size`, `storage_current_handle`, `world_template_list`, `world_regenerate`, `world_open`, `world_close`, `terrain_next`, `terrain_make`, `world_move_out`, `world_remove`, `world_clone` |
| `console` | `command_run_console`, `server_set_setting`, `command_run_now` |
| `net_http` | `async_http`, `player_profile_by_name`, `player_profile_by_uuid` |
| `sockets` | `async_socket`, `async_start_tls` |
| `raw_packets` | `packet_intercept`, `packet_read`, `packet_replace`, `packet_cancel`, `packet_send`, `handshake_read`, `handshake_replace`, `packet_intercept_for`, `connection_translate`, `frame_replace`, `frame_emit`, `connection_protocol_set`, `connection_disconnect`, `connection_set_encryption`, `connection_set_compression`, `connection_login_complete`, `registry_remap_fallback`, `connection_server_steers`, `connection_clicks_by_item`, `connection_use_once`, `connection_resend`, `connection_resend_chunk`, `connection_resend_light`, `frame_next`, `connection_loads_pack` |
| `auth` | `auth_complete` |
| `modded_clients` | `channel_register`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `custom_payload_channel`, `pack_registry_send`, `recipe_stream`, `recipe_holders_stream`, `net_payload_kind`, `channel_open`, `channel_close`, `player_send_payload`, `channel_open_quietly` |
| `session_op` | `player_set_op_level`, `player_clear_op_level` |
| `management_rpc` | `rpc_register` |
| `moderation` | `player_ban_create`, `player_ban_read`, `player_ban_pardon`, `access_read`, `access_change` |
| `mine_as_player` | `try_break_as_player`, `break_blocks_as_player`, `break_batch_result` |
| `action_audit` | `world_changes_watch`, `world_changes_read` |
| `udp_listen` | `async_udp_listen` |
| `mining_observer` | `player_mining_views`, `mining_visibility_settings`, `mining_visibility_stats` |
| `visibility_control` | `player_visibility_profile`, `player_set_visibility_profile` |
| `whole_world` | `argument_look` |
| `live` | `live_event`, `live_block_get`, `live_blocks_read`, `live_block_set`, `live_block_break`, `live_block_update`, `live_signal`, `live_signal_set`, `live_tick_schedule`, `live_block_entity_read`, `live_block_entity_write`, `live_chunk_state`, `live_worlds`, `live_world`, `live_clip`, `live_collide`, `live_level_event`, `live_destroy_progress`, `live_sound`, `live_particles`, `live_game_event`, `live_explode`, `live_drops`, `live_loot`, `live_light`, `live_biome`, `live_survives`, `live_entities`, `live_entity`, `live_entity_by_uuid`, `live_entity_spawn`, `live_item_spawn`, `live_entity_remove`, `live_entity_place`, `live_entity_move`, `live_entity_motion`, `live_entity_set`, `live_entity_read`, `live_entity_write`, `live_entity_kept`, `live_entity_keep`, `live_entity_client`, `live_entity_slot`, `live_entity_hurt`, `live_entity_ride`, `live_entity_riders`, `live_entity_stack`, `live_entity_stack_set`, `live_watchers`, `live_chunk_watchers`, `live_player`, `live_player_stack`, `live_player_stack_set`, `live_player_give`, `live_player_cooldown`, `live_player_grant`, `live_player_stat_add`, `live_player_using`, `live_menu_open`, `live_menu_slots`, `live_menu_slot`, `live_menu_number`, `live_menu_close`, `live_container`, `live_container_read`, `live_container_set`, `live_container_side`, `live_container_may`, `live_tag`, `live_resources`, `live_resource`, `live_item`, `live_burn_time`, `live_act`, `live_stack_encode`, `live_stack_decode`, `live_stack_json`, `live_may_build`, `live_craft`, `live_player_stacks`, `live_block_shape`, `live_block_entity_client`, `live_portal_exit`, `live_entity_effect`, `live_fluid_tick`, `live_scores`, `live_objective_add`, `live_score_set`, `live_player_stat_value`, `live_text_resolve`, `live_entity_level`, `live_entity_box`, `live_entity_seat`, `live_entity_held`, `live_entity_spawn_data`, `live_entity_numbered`, `live_entity_extra`, `live_entity_watch`, `live_block_projectile`, `live_entity_attacked`, `live_entity_event`, `live_tree`, `live_entity_through`, `live_dispense`, `live_entity_block_effects`, `live_may_build_as`, `live_block_boxes`, `live_may_use`, `live_entity_swing`, `live_map`, `live_map_mark`, `live_map_unmark`, `live_map_mark_data`, `live_data_fix`, `live_block_placed`, `live_guarded`, `live_chunk_pause`, `live_storage_read`, `live_storage_move`, `live_entity_swing_animation`, `live_entity_get`, `live_entity_hurt_animation`, `live_minecart_explode`, `live_raider`, `live_raider_join`, `live_raider_leave`, `live_player_hook`, `live_hook_pull`, `live_hook_retrieve`, `live_craft_preview`, `live_item_info`, `live_fluid_info`, `live_sign_editor`, `live_sign_editor_set`, `live_explode_with_source`, `live_score_triggerable`, `live_score_set_triggerable`, `live_player_stack_cooldown`, `live_environment`, `live_environment_at`, `live_entity_sounds`, `live_clip_hits`, `live_entity_weapon`, `live_player_stat_edit`, `live_team`, `live_team_of`, `live_team_entry`, `live_team_members`, `live_team_edit`, `live_team_move`, `live_spawner`, `live_cart_spawner`, `live_spawner_edit`, `live_cart_spawner_edit`, `live_spawner_reset`, `live_cart_spawner_reset`, `live_trial_spawner`, `live_entity_active_item`, `live_actor_controls`, `live_projectile_state`, `live_arrow_edit`, `live_projectile_can_hit`, `live_objective`, `live_objective_edit`, `live_score`, `live_score_edit`, `live_score_reset`, `live_equipment_apply`, `live_conversion_state`, `live_conversion_edit`, `live_mob_timer`, `live_mob_timer_set`, `live_creeper_fuse`, `live_creeper_fuse_edit`, `live_bee_timers`, `live_bee_timers_edit`, `live_explode_at`, `live_storage_slot_move`, `live_player_revoke`, `live_scoreboard_names`, `live_display_slot`, `live_objective_remove`, `live_team_page`, `live_entry_reset`, `live_item_storage_read`, `live_item_storage_move`, `live_mob_link`, `live_mob_link_set`, `live_mob_spot`, `live_mob_spot_set`, `live_raids`, `live_raid_heroes`, `live_raid_set` |
| `hold_tick` | `async_wait` |
| `data_folder` | `data_folder_read`, `data_folder_write`, `data_folder_append`, `data_folder_stat`, `data_folder_list`, `data_folder_make`, `data_folder_remove`, `data_folder_rename`, `database_open`, `database_close`, `database_run`, `database_prepare`, `database_step`, `database_reset`, `database_set`, `database_columns`, `database_copy`, `database_result`, `data_folder_space`, `data_folder_set_modified`, `world_folder_stat`, `world_folder_list`, `data_folder_read_part` |
| `world_files` | `world_file_open`, `world_file_read`, `world_file_close` |
| `tcp_listen` | `async_tcp_listen` |
| `web` | `web_route`, `web_url` |
| `ore_settings` | `ore_setting` |
| `pause_hold` | `server_pause_hold` |
| `recovery_read` | `recovery_query`, `recovery_result` |
| `recovery_history` | `recovery_watch` |
| `recovery_write` | `recovery_apply` |

## Exportaciones {#exports}

| Símbolo | Firma C | Devuelve | Propósito |
| --- | --- | --- | --- |
| `calcite_v1_plugin_abi` | `uint32_t calcite_v1_plugin_abi(void)` | La versión de ABI para la que se compiló el plugin, como `major << 16 \| minor`. | Se lee antes que nada. Un plugin con una versión mayor distinta a la del host se rechaza con un mensaje claro (D35). |
| `calcite_v1_bind` | `uint32_t calcite_v1_bind(const CalciteHostV1* host)` | La versión de ABI del plugin si tiene éxito, o 0 si la tabla no es válida o su versión mayor difiere. | Solo plugins nativos. Entrega al plugin la tabla del host, que el adaptador nativo del SDK guarda y usa para llamar. El host lo llama una vez, después de `calx_init` y antes de `on_load`. Solo nativo. |
| `calcite_v1_on_load` | `int32_t calcite_v1_on_load(uint64_t ctx)` | Cero o más si tiene éxito. Un estado negativo hace fallar la carga y el host lo registra. | Carga el plugin en un contexto global durante la fase de carga. Aquí se registran comandos, permisos, eventos, registros, proveedores y servicios. |
| `calcite_v1_on_unload` | `int32_t calcite_v1_on_unload(uint64_t ctx)` | Cero o más si tiene éxito. | Descarga el plugin en un contexto global, antes de una recarga, un traspaso de reinicio en caliente o una parada. Los datos del host permanecen en el host. |
| `calcite_v1_on_call` | `int32_t calcite_v1_on_call(uint64_t ctx, uint32_t kind, uint64_t target, uint32_t input_len)` | Cero o más si tiene éxito. Un estado negativo cuenta como fallo para la desactivación automática (D25). | Todas las demás llamadas del host al plugin: eventos, comandos, tareas, mensajes, operaciones de proveedor, servicios, finalizaciones asíncronas, paquetes y tareas de configuración. |
