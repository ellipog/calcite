---
title: Recargar en vivo
description: Poner la nueva versión de un plugin en un servidor en marcha con /plugin reload, qué conserva y cuándo el servidor se niega.
---

# Recargar en vivo

`/plugin reload <id>` pone la nueva versión de un plugin en marcha, tal como está ahora su archivo en `plugins/`, en lugar de la versión que se ejecuta, con los jugadores conectados. `/plugin reload <id> --cascade` recarga después de él los plugins que dependen de él, como explica [servicios](#services). `/plugin reload all` lo hace con cada plugin en marcha, en orden de carga. Pueden ejecutarlo los dueños del servidor (nivel de permiso 4) y la consola.

También inicia de nuevo un plugin que se [desactivó por sus fallos](capabilities-and-budgets.md#faults), con su archivo tal como está ahora. Queda como tras un reinicio: sus fallos se cuentan desde cero, y ya no están sus comandos, nodos de permisos, tareas, barras de jefe ni menús abiertos de antes. Sus registros guardados se conservan. Los handles que otros tenían de sus servicios dan `stale_handle`, así que un plugin que los llama tiene que buscarlos otra vez. El `/plugin reload` de la consola no dispara `command_preprocess` para el plugin que nombra, para que uno averiado no lo cuente como otro fallo.

## Qué pasa {#what-happens}

1. El comando responde al momento. La nueva versión se prepara fuera del tick: el host encuentra el archivo del plugin por su ID, lo comprueba y decide sus capacidades como hace un arranque, y extrae, compila o copia su biblioteca nativa, o compila su módulo WASM.
2. Al final de un tick, la [instancia live](live-instance.md#the-life-of-an-instance) de la versión antigua, si tiene una, recibe `save` y `stop`. Después se ejecuta su `on_unload`, y luego el `on_load` de la nueva. En un plugin con `follows = "paper"` y `whole_world`, `on_unload` va antes que todo eso, con los mundos y jugadores del servidor prestados. Lo que hace ahí queda hecho antes de que cargue la versión nueva.
3. Si sale bien, la nueva versión ocupa el lugar de la antigua en el orden de carga. Su función `@on_reload` se ejecuta con la versión a la que sustituyó, y los jugadores reciben el nuevo árbol de comandos.
4. Se avisa a los operadores de que se recargó, de qué versión a cuál y cuánto tardó el cambio, o de por qué no se recargó.

Si la nueva versión no llega a estar lista, o su `on_load` falla o da un fallo, la versión antigua sigue como estaba: se le devuelven sus comandos, nodos de permiso, tareas, eventos, reclamos de mobs y configuración, y se descarta lo que la nueva versión guardó o envió, y los números aleatorios que sacó. Para entonces su `on_unload` ya se ejecutó, y no se vuelve a cargar, igual que cuando falla un reinicio en caliente. Su instancia live recibe `start` de nuevo.

## Qué conserva la nueva versión {#what-the-new-version-keeps}

| Se conserva | No se conserva |
| --- | --- |
| Los registros guardados y de sesión. Un registro guardado con una `version` anterior pasa por `@migrate` al leerse. | Los comandos y nodos de permiso. La nueva versión registra los suyos en `on_load`. |
| Los mensajes que esperan por él. | Las tareas programadas. La nueva versión programa las suyas. |
| Sus flujos aleatorios. | La E/S asíncrona que inició la versión antigua, que se cancela como la cancela una descarga. |
| Su lugar en el orden de carga, y los tipos de mob que vuelve a reclamar en `on_load`. | Los eventos a los que se suscribió. La nueva versión se suscribe en `on_load`. |
| Las metas que vuelve a añadir en `on_load` como las añadió la versión antigua, con la misma prioridad y los mismos controles y en el mismo orden. Conservan su lugar en los mobs, estén en marcha o no, y la nueva versión responde a sus llamadas. | Los cambios de metas y de rutas. La nueva versión hace los suyos en `on_load`. Una meta que ya no añade, o que añade de otra forma, se quita de sus mobs en el siguiente tick sin una llamada a `stop`, y un malus o un tipo de ruta que ya no fija vuelve al de vanilla en el siguiente tick. |
| Los handles que otros plugins tienen de los servicios que vuelve a exportar, en una versión que pidieron. | Sus propias búsquedas de servicios de otros plugins. La nueva versión los vuelve a buscar. |
| | La memoria de su [instancia live](live-instance.md#the-life-of-an-instance), a la que antes se avisa para que guarde. |
| | Sus objetos virtuales. Se quitan a cada jugador en cuanto la nueva versión ha cargado. |

La configuración se vuelve a leer antes del `on_load` de la nueva versión, así que `Config.get` devuelve lo que tiene ahora el archivo. Los valores por defecto que la nueva versión escribe en él se guardan cuando toma el relevo, así que una versión rechazada después de su `on_load` deja el archivo como estaba.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{on_reload}
import calcite.kit.{log}

@on_reload
pub fn reloaded(ctx: GlobalCtx, previous: String) ! AbiError {
    try log(ctx, LOG_LEVEL_INFO, "replaced {previous}")
}
```

El struct de la función, con su nombre en `CamelCase` (`Reloaded` aquí), va en el struct `@plugin` con las demás partes del plugin.

## Servicios {#services}

Un plugin que exporta [servicios](services.md) se recarga con los plugins que lo llaman en marcha. El host guarda el requisito de versión con el que cada plugin buscó un servicio. A un plugin que busca un servicio con más de 16 requisitos distintos solo le sirve la versión exacta que encontró. Un servicio que la nueva versión vuelve a exportar con el mismo nombre, en una versión que cumple el requisito de cada plugin que lo llama, mantiene su handle: quienes lo llaman siguen llamándolo con el handle que tienen, y sus llamadas llegan a la versión antigua hasta el cambio y a la nueva desde el tick siguiente.

Una nueva versión que no vuelve a exportar un servicio, o lo exporta en una versión que el requisito de quien lo llama no acepta, rompe a ese plugin: su handle quedaría obsoleto y sus llamadas recibirían `stale_handle`. La recarga se niega, y la negativa nombra a quien llama y el servicio, salvo que quien llama se recargue después en la misma recarga, para que su nueva versión vuelva a buscar el servicio en `on_load`. No cuenta quien llama si su nueva versión se va a negar por un motivo propio, como capacidades cambiadas.

`--cascade` recarga, después del plugin, cada plugin en marcha que depende de él en `[dependencies]` o buscó uno de sus servicios, y luego los plugins que dependen de esos, todos en el orden de carga. Cada uno se pone en su lugar por turno, como una recarga propia. Un dependiente recargado así se comprueba con las `[dependencies]` de su nueva versión, así que un plugin y los plugins que lo necesitan pueden pasar juntos a una nueva versión mayor. Un dependiente cuya nueva versión no carga sigue funcionando como estaba, y sus llamadas a un servicio que la nueva versión rompió reciben `stale_handle`. `/plugin reload all` recarga todos los plugins de todos modos, así que un plugin que llama y va después en el orden de carga no la detiene.

Si la recarga de un plugin que llama falla después de buscar un servicio, el host restaura sus requisitos de versión anteriores. Esos requisitos se siguen aplicando en recargas posteriores del proveedor.

## Cuándo se niega {#when-its-refused}

El servidor se niega a recargar, y la versión antigua sigue funcionando, cuando:

- se están grabando o reproduciendo las entradas, porque una grabación no puede guardar el código nuevo de un plugin;
- el servidor se está deteniendo o reiniciando;
- ya se está preparando otra recarga;
- el plugin ni está en marcha ni se desactivó por sus fallos, su archivo ya no está, o dos archivos tienen su ID;
- la versión en marcha o la nueva pone `reloadable = false` en `plugin.toml`;
- el plugin es el proveedor de identidad local en uso, o está traduciendo una conexión activa;
- los fallos del servidor han puesto el plugin en cuarentena, o un plugin nativo ya se ha recargado 32 veces en esta ejecución;
- la nueva versión no pasa las comprobaciones de un arranque: su versión de API o de protocolo, su confianza o su compilación;
- el plugin genera terreno, cambia hooks de red o modifica el registro de una forma que no permite la política del operador.
- a la nueva versión se le conceden otras capacidades o no tiene la misma confianza, indica otra carpeta de datos, o su paquete trae otro paquete de datos;
- un plugin que depende de él necesita una versión que la nueva no es, y no se recarga después con una nueva versión que la acepte, o la nueva necesita un plugin que no está en marcha en la versión que pide;
- la nueva versión rompe a un plugin que llama a uno de sus servicios, y ese plugin no se recarga después;
- la nueva versión quita un campo de un evento que define el plugin, o cambia el tipo de un campo o si es modificable;
- no se puede leer su archivo de configuración.

Cada negativa que necesita un reinicio dice que se use `/restart`, y cada una que `--cascade` dejaría pasar lo dice.

Con `reconfigure`, `/plugin reload` permite al plugin añadir, cambiar o eliminar sus propias [recetas](registries.md#recipes). Si solo cambian las recetas, los jugadores siguen jugando sin pasar por la configuración del cliente.

La versión antigua ejecuta `on_unload` antes de que la nueva ejecute `on_load`. Si los registros o los servicios exportados no son compatibles, o los procesos de trabajo no pueden cambiar a los registros nuevos, la versión antigua reanuda su ejecución con sus registros y servicios.

El valor predeterminado `plugin-reload-registry-policy=refuse` exige `/restart` para cambiar los registros sincronizados. Con `reconfigure` puedes añadir entradas y hacer [cambios compatibles en los objetos](registries.md#items-on-vanilla-clients) sin desconectar a los jugadores. Los ID, los rangos de estados de bloques y los identificadores de referencia existentes no cambian. El plugin también puede sustituir, retirar o restaurar sus propios objetos con base de vanilla. Los demás cambios en las entradas existentes, salvo las recetas del propio plugin, y los cambios en los hooks de red siguen requiriendo `/restart`. No se permiten recargas durante la grabación ni la reproducción.

## Bibliotecas nativas {#native-libraries}

Una biblioteca nativa no se puede descargar, así que cada recarga nativa mapea una copia propia, en `cache/plugins/reload/<run>/`. La copia se escribe junto a su nombre y se renombra a su sitio, así que un fallo no deja una biblioteca a medio escribir que mapear. Cada copia se mapea al final de un tick, al ponerla en su sitio, así que los constructores de la biblioteca se ejecutan ahí y nunca fuera del tick. Las versiones antiguas siguen en memoria hasta que el servidor se detiene, por eso un plugin nativo se puede recargar como mucho 32 veces en una ejecución; una versión rechazada después de mapear su copia también cuenta. Un arranque borra las copias de los servidores que se detuvieron, y conserva las de un servidor que sigue en marcha y comparte la carpeta de caché. El host no detiene los hilos que un plugin nativo inicia por su cuenta: termínalos en `on_unload`, o seguirán ejecutando el código de la versión antigua.

Al arrancar, una biblioteca nativa suelta (`plugins/<id>.so`, `.dylib` o `.dll`) se mapea desde la carpeta de plugins. Windows no deja reemplazar ni borrar un archivo mapeado, así que primero renómbrala a un nombre que no termine en la extensión de la biblioteca, como `<id>.dll.old`, y luego pon la nueva versión en su lugar. Los paquetes y los plugins de código fuente se mapean desde la caché y se pueden reemplazar tal cual.

## Reinicios en caliente {#hot-restarts}

Durante un `/restart` con arranque anticipado, el nuevo proceso prepara las bibliotecas nativas, compila los módulos WASM y llena la caché de paquetes de datos. No ejecuta código de plugins hasta que el proceso anterior guarda y entrega el mundo. El nuevo proceso ejecuta `on_load` con los datos de sesión restaurados y solo carga paquetes de plugins que se iniciaron correctamente.

- Los datos guardados quedan en disco. Los datos de sesión, las tareas programadas, los mensajes en cola y las secuencias aleatorias del juego se conservan para los plugins que se cargan y, en el caso del estado de un jugador, para las conexiones que se traspasan. La memoria del plugin no se conserva.
- Las operaciones asíncronas en curso no se traspasan. El nuevo proceso solo inicia sus propias operaciones y ejecuta las tareas heredadas cuando el proceso anterior le cede el control.
- Si solo cambian los comandos, los clientes pueden seguir jugando y recibir el nuevo árbol de comandos. Otros cambios del contrato pueden requerir una reconfiguración o una transferencia. Si el proceso nuevo falla durante el periodo de prueba, el anterior reanuda la ejecución con sus plugins.
