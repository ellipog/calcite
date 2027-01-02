---
title: Tareas y mensajes
description: Cómo ejecutar código más tarde o con un temporizador, y enviar datos entre las instancias de un plugin y a otros plugins.
---

# Tareas y mensajes

Una tarea ejecuta un callback del plugin tras un retraso, una vez o repetidamente, allí donde esté lo que sigue cuando llega su momento. Un mensaje lleva bytes de una instancia de un plugin a otra, o a otro plugin, y llega en una fase posterior, nunca durante la llamada que lo envió. Lo que necesita una tarea o un mensaje viaja con él como bytes.

Un manejador que falla no programa tareas ni envía mensajes: lo que programó y envió se descarta junto con el resto de sus cambios.

## Ejemplo {#example}

Cada cinco minutos la instancia global envía un consejo a cada jugador conectado. El mensaje se procesa en la región que tiene al jugador cuando llega.

```calx
import calcite.{AbiError, GlobalCtx, Player, RegionCtx, Uuid}
import calcite.attrs.{every, message, plugin}
import calcite.kit.{Delivery, Text, To, tell}

@plugin(id: "tips", name: "Tips", version: "0.1.0")
pub struct Tips {
    round: Round
    tip: Tip
}

@message(region: "show")
pub struct Tip {
    player: Uuid
    text: String
}

@every(ticks: 6000)
pub fn round(ctx: GlobalCtx) ! AbiError {
    for info in try ctx.server_players() {
        let tip = Tip { player: Uuid { most: info.uuid_most, least: info.uuid_least }, text: String("Sneak to stand on the edge of a block.") }
        try tip.send(ctx, To.Player(Player { raw: info.player }), Delivery())
    }
}

pub fn show(ctx: RegionCtx, m: Tip) ! AbiError {
    let player = try ctx.player_by_uuid(m.player)
    try tell(ctx, player, Text.plain(m.text))
}
```

`@every` programa una tarea repetida en la instancia global al cargarse el plugin. Ni las tareas ni los mensajes entre las instancias de un mismo plugin necesitan una capacidad.

## Tareas {#tasks}

`task_schedule` sigue al propietario que indiques con `TaskOn`. Usa `TaskOn.Global` para la instancia global o `TaskOn.Player(p)` para un jugador. Una tarea global se ejecuta en la fase global con un `GlobalCtx`. La tarea de un jugador se ejecuta en la fase de mundo, en la región que tenga al jugador en ese momento, con un `RegionCtx`, y desaparece cuando el jugador se va. La de un chunk, en `TaskOn.Chunk(c)` con un handle de [`chunk_at`](worlds-and-blocks.md#chunks), se ejecuta en la misma fase en la región del chunk. Si le toca ejecutarse mientras el chunk no está cargado del todo, esa ejecución se omite, así que una tarea que se ejecuta una vez se pierde entonces. Desaparece cuando el chunk se descarga. La de una entidad, en `TaskOn.Entity(e)`, se ejecuta en la misma fase en la región que tenga a la entidad, y desaparece cuando la entidad desaparece o se descarga. La entidad de un jugador cuenta como el jugador.

`delay` y `period` van en ticks. Una tarea programada en el tick T se ejecuta por primera vez en el tick T + `delay`, y un `delay` de 0 cuenta como 1, así que una tarea nunca se ejecuta en el tick que la programó. Con un `period` mayor que 0 se vuelve a ejecutar cada `period` ticks a partir de entonces, hasta que se cancela o su dueño desaparece; con 0 se ejecuta una vez. Si a un tick no le queda tiempo para una tarea que se ejecuta una vez, la tarea se ejecuta en el tick siguiente. Lo mismo pasa con una que el servidor [detiene a medias](#messages) porque el tick se ha acabado. Una que se repite se salta ese turno y espera al próximo.

El callback es un número que elige el plugin, y el host lo devuelve con las capturas: los bytes que se dieron al programar la tarea. `@task` en `fn(ctx: RegionCtx, captures: List<u8>)`, o lo mismo con `GlobalCtx`, elige el número y crea el `after(ctx, on, delay, period, captures)` del componente, que la programa. Usa `RegionCtx` para una tarea de un jugador, de una entidad o de un chunk y `GlobalCtx` para una global. `@every(ticks:, delay:)` en `fn(ctx: GlobalCtx)` es un temporizador global sin capturas. Las capturas pueden ocupar hasta 64 KiB. Pon en ellas lo que la tarea necesite para volver a encontrar su objetivo, como el UUID de un jugador, como hace la espera previa del [ejemplo Homes](../../../../../plugins/samples/homes/homes.calx).

Un plugin puede tener hasta 65.536 tareas. Una tarea programada en una región se confirma en la barrera del final del tick. Si varias regiones ocupan los últimos huecos libres del plugin en un mismo tick, ganan los IDs de región más bajos y, después, el orden en que se programaron las tareas; el host escribe en el log cada tarea que rechaza, y su handle queda caducado.

Desde la API `1.159`, usa `calcite.kit.schedule_until_leave` para recibir un callback si un jugador se desconecta, una entidad desaparece o se descarga, o se descarga un chunk. Con dos componentes `@task`, `schedule_until_leave(ctx, TaskOn.Player(p), 20, 0, Ready.callback(), Left.callback(), captures)` programa `Ready` para que se ejecute tras 20 ticks con un `RegionCtx`. También puedes gestionar los números de callback en `on_call`.

Si el propietario se va antes de que una tarea ya confirmada se ejecute por única vez o mientras espera su próxima repetición, la tarea conserva su identificador y pasa a ejecutarse una sola vez en la instancia global. La limpieza no ejecuta código del plugin. `on_leave` (aquí, `Left`) queda programado para el siguiente tick de tareas con los `captures` originales y un `GlobalCtx` sin acceso a la región. Se aplica el presupuesto habitual por tick y aún puedes cancelar la tarea. Para entonces los datos de sesión del jugador ya no existen, un handle de jugador guardado da `stale_handle` y el mismo jugador puede haber vuelto. Guarda todo lo necesario en `captures`, con una marca propia para cada reserva y no solo el UUID.

Un propietario recién vinculado tiene 600 ticks para aparecer. Si una entidad provisional nunca aparece, una tarea confirmada la da por desaparecida al vencer ese plazo. Cambiar de región, quedarse temporalmente sin región o esperar a que termine la configuración del cliente no cuenta como salida. No se invoca `on_leave` si falla la programación, si una tarea de una sola ejecución termina normalmente, si se cancela la tarea, se revierten los cambios, la barrera rechaza la tarea o se descarga o sustituye el plugin. Al detener el servidor no se ejecuta ninguno de los dos callbacks, así que limpia lo que hayas guardado en `on_unload` o en la siguiente carga. Un reinicio en caliente conserva la tarea.

Una tarea de una sola ejecución cuyo chunk no está cargado del todo cuando le toca queda pendiente y se ejecuta más tarde. Con `task_schedule` se pierde.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `task_schedule(owner, key, delay, period, callback, captures)` | Programa una tarea y devuelve su handle. `owner` es un `TASK_OWNER_*` y `key` su handle, o 0 para la instancia global. `schedule(ctx, on, delay, period, callback, captures)` y el `after` de `@task` la envuelven. En una región o en la instancia global. | `bad_argument` para un dueño desconocido, capturas de más de 64 KiB o un plugin con 65.536 tareas. `bad_handle` para una clave que no es un handle del tipo del dueño. `stale_handle` para un jugador que no está conectado al inicio del tick, una entidad que no está y un handle de chunk que ya no es válido. |
| `task_schedule_until_leave(owner, key, delay, period, callback, on_leave, captures)` | Devuelve el identificador de una tarea para un jugador, una entidad o un chunk. El identificador regional es provisional hasta la barrera. Disponible en `RegionCtx`, `GlobalCtx` y `ServerCtx`. | Se aplican los errores de `task_schedule`. `TaskOn.Global` también da `bad_argument`. |
| `task_cancel(task)` | Cancela una tarea, incluida una que toca en este tick y aún no se ha ejecutado. `cancel_task(ctx, task)` la envuelve. En una región o en la instancia global. | `bad_handle` para un handle que no es una tarea. `stale_handle` si la tarea ya no está pendiente o pertenece a otro plugin. |

Dentro de una tarea, `task_current` devuelve su identificador. Una tarea de una sola ejecución ya salió de la cola. Si se repite, `task_queued` sigue viendo la siguiente ejecución hasta que se cancele. `task_pending` y `task_cancel_all` ven las mismas tareas que `task_cancel`, incluidos los cambios de esta llamada y los identificadores provisionales de la región. Un jugador puede llevar una tarea a otra región en la misma sesión. Los cambios de otras regiones se ven en la barrera. Las tareas programadas después de una cancelación en grupo se conservan. `task_cancel_all` cancela todas las tareas que ve el plugin en todas las regiones y para todos los jugadores, incluidos los temporizadores de `@every`. Para cancelar solo algunas, mira el propietario de cada fila de `task_pending` y cancélalas con `task_cancel`. Lo que programa o cancela una llamada a un servicio solo se ve cuando termina la llamada más externa. Tras un reinicio en caliente, una tarea de una sola ejecución programada con `task_schedule` que ya había vencido se ejecuta, aunque ya no puedes verla ni cancelarla. Una tarea ya vencida de `task_schedule_until_leave` sigue programada, visible y disponible para su cancelación durante el traspaso hasta que se ejecuta o el nuevo host confirma la salida del propietario.

## Mensajes {#messages}

Un mensaje va a un `To`: `To.Global`, la instancia global del plugin, o `To.Player(p)`, `To.Entity(e)` o `To.Chunk(c)`, la región que tiene al jugador, la entidad o el chunk cuando llega el mensaje. Un mensaje a una entidad se descarta si para entonces la entidad ha desaparecido o se ha descargado, y uno a un chunk si el chunk no está cargado. Cuando el envío tiene éxito, el mensaje se ha aceptado, no entregado: su objetivo aún puede desaparecer antes de que llegue.

El receptor distingue los mensajes por canal, un número. Una struct con `@message(channel:, region:, global:)` se envía con su `send(ctx, to, how)`, que la codifica como NBT, y se vuelve a leer en el canal, que por defecto es un número derivado del nombre de la struct. `region` y `global` indican las funciones, `fn(ctx: RegionCtx, m: Self) ! AbiError` y lo mismo con `GlobalCtx`, que la procesan donde llega. Un mensaje sin manejador donde llega se descarta. El manejador no sabe quién envió el mensaje ni a qué jugador iba, así que ponlo en el mensaje.

`Delivery` indica qué hacer con un mensaje para un jugador que ya se ha ido cuando se entrega. Por defecto se descarta. Con `Delivery { offline_keep: true }` se guarda hasta que el jugador vuelve a entrar, hasta 1.024 mensajes guardados y 8 MiB de ellos en el servidor; por encima de eso, se descarta. Con `Delivery { load: true }`, un mensaje a un chunk que no está cargado se guarda dentro de los mismos límites mientras el servidor carga el chunk. El chunk ocupa uno de los [`plugin-terrain-tickets`](../guide/configuration.md) que comparten todos los plugins, así que el mensaje espera mientras estén todos ocupados. El chunk puede volver a descargarse cuando el mensaje se ha entregado.

Un mensaje también puede llegar en un tick al que no le queda tiempo para el plugin. Entonces espera al tick siguiente y va por delante de los más nuevos. Lo mismo hacen los demás mensajes de un tick cuando al plugin ya le ha llegado uno y le queda menos de una décima parte de su presupuesto de tick, de modo que muchos mensajes pequeños no suman un fallo. En el servidor pueden esperar así hasta 1.024 mensajes y 8 MiB de ellos; por encima de eso, se descartan y el log lo indica. Cuando la mitad de eso está ocupada, un plugin que aún tenía mensajes en espera los recibe hasta agotar su presupuesto, y sobrepasarlo vuelve a ser un fallo.

En un servidor con retraso, el tick puede acabar mientras se ejecuta un manejador. El servidor detiene entonces la llamada, y [nada de lo que puso en cola ocurre](capabilities-and-budgets.md#budgets). El mensaje se procesa una vez más desde el principio en el tick siguiente, antes que los más nuevos, y esa vez solo puede detenerlo el presupuesto de tick del plugin. Los archivos que escribió en la [carpeta de datos](data-and-config.md#the-data-folder) se quedan, así que un manejador que los escribe tiene que poder hacerlo dos veces. Lo mismo vale para una tarea que se ejecuta una vez.

El host enruta los mensajes en la barrera del final de cada tick y otra vez al empezar las fases global y de mundo. Cada uno va, en un orden fijo, a la siguiente fase que ejecuta su objetivo: primero los mensajes guardados, después los de la instancia global y después los de cada región en orden ascendente de ID de región, y los de cada remitente en el orden en que los envió. Un mensaje de la instancia global llega a la región de un jugador en la fase de mundo del mismo tick. Un mensaje de una región a la instancia global llega en la siguiente fase global, que es más tarde en el mismo tick si se envió en la fase de paquetes. Un mensaje de una región a un jugador llega en la fase de paquetes del tick siguiente. Hoy el servidor ejecuta el mundo como una sola región.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `message_send(target, key, channel, payload, flags)` | Envía un payload por un canal a una de las instancias del propio plugin. `target` es un `MESSAGE_TARGET_*` y `key` su handle, o 0 para la instancia global. `flags` son los de `Delivery`: 1 para guardarlo para un jugador desconectado, y 2 para cargar un chunk. `send(ctx, to, channel, payload, how)` y el `send` de una struct `@message` la envuelven. En una región, en la instancia global o en una llamada de red. Desde una llamada de red solo sale cuando la llamada termina con éxito. | `bad_argument` para un objetivo desconocido, `flags` mayor que 3 o un payload de más de 1 MiB. `bad_handle` y `stale_handle` como los da `task_schedule`. `unsupported` para una entidad en una llamada de red. |
| `message_send_plugin(plugin, channel, payload)` | Envía un payload por un canal a la instancia global de otro plugin, por su ID. Requiere `messaging`, que se concede al solicitarla. `send_plugin(ctx, plugin, channel, payload)` la envuelve. En una región o en la instancia global. | `missing_capability` sin `messaging`. `not_found` para un plugin que no está cargado. `bad_argument` para un payload de más de 1 MiB. |

El plugin receptor recibe el payload en el canal en su instancia global, igual que recibe sus propios mensajes. Allí lo lee una struct `@message` con un `channel:` explícito y un manejador `global`, así que el remitente pasa ese canal y el NBT de una struct con los mismos campos: `send_plugin(ctx, String("other"), 7, to_bytes(m.to_nbt()))`.

Cuando un plugin se descarga, se descartan sus tareas y los mensajes que envió o que iban a él.

En un plugin con una [instancia live](live-instance.md#later), las tareas y los mensajes ven su memoria, pero no pueden usar las funciones `live_*`.

Referencia (en inglés): [tarea](../../../../../docs/plugins/api/task.md), [mensaje](../../../../../docs/plugins/api/message.md).
