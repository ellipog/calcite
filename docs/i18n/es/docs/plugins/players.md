---
title: Jugadores
description: Cómo encontrar jugadores, leer dónde están, y enviarles mensajes, teletransportarlos y cambiarlos.
---

# Jugadores

Un plugin identifica a un jugador con un handle `Player`. Los manejadores obtienen uno del evento (`e.player("player")`), y `server_players`, `player_by_name` y `player_by_uuid` buscan jugadores. Un handle representa una sesión: cuando el jugador se va, `player_online` dice que no y las demás llamadas fallan con `stale_handle`.

Un jugador en la pantalla de muerte sigue conectado. Se pueden leer su inventario, comida, experiencia y progresos, pero las llamadas que los cambian o usan la entidad del jugador fallan con `stale_handle` hasta que reaparece. Las versiones anteriores de Calcite también rechazan las lecturas.

Para consultar los datos de un jugador vivo, importa `calcite.player_history.{PlayerHistory}` y llama a `try PlayerHistory.read(ctx, player)` desde un manejador de región, de servidor o en vivo. Obtienes la puntuación de la pantalla de muerte, el tiempo de sueño, el agotamiento, el modo de juego anterior si se conoce, si ya vio los créditos y las advertencias de los chilladores de sculk. Pueden faltar tanto la última ubicación de muerte como el punto de reaparición elegido. La dimensión y la posición del bloque no indican si es seguro reaparecer allí.

Se lee el compuesto completo de la entidad una vez, con los mismos límites de región y de 1 MiB que `entity_nbt_read`. Reutiliza el resultado durante la llamada. Si ya tienes el compuesto, usa `PlayerHistory.from_nbt(tag)`.

```calx
import calcite.{AbiError, GAME_MODE_ADVENTURE, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell, to_bytes}
import std.nbt.{Tag}

@plugin(id: "lobby", name: "Lobby", version: "0.1.0")
pub struct Lobby {
    join: Join
}

// Everyone joins in adventure mode, on the lobby team, with bread in the
// first hotbar slot if it's empty.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    if try ctx.player_game_mode(player) != GAME_MODE_ADVENTURE {
        try ctx.player_set_game_mode(player, GAME_MODE_ADVENTURE)
    }
    try ctx.team_create(String("lobby"))
    try ctx.player_set_team(player, String("lobby"))
    let bag = try ctx.player_inventory(player)
    if (try ctx.inventory_get(bag, 0)).is_empty() {
        var bread = LinkedMap<String, Tag>()
        bread.insert(String("id"), Tag.String(String("minecraft:bread")))
        bread.insert(String("count"), Tag.Int(3))
        try ctx.inventory_set(bag, 0, to_bytes(Tag.Compound(bread)))
    }
    let name = try ctx.player_name(player)
    try tell(ctx, player, Text.plain("Welcome, {name}"))
}
```

El plugin solicita `events`, `player_admin` y `world_write` en `plugin.toml`, que se conceden al solicitarlas.

Los cambios se ponen en cola y se aplican en orden cuando el manejador termina. Las lecturas posteriores en la misma llamada ya ven la mayoría de ellos, así que `player_game_mode` devuelve el nuevo modo justo después de `player_set_game_mode`. Las excepciones, como la experiencia, los prefijos, los sufijos y los aspectos, se indican más abajo.

## Regiones {#regions}

La mayoría de las llamadas solo funcionan con un jugador de la región que llama, y fallan con `out_of_region` para un jugador que está en otra. Un manejador de un evento sobre un jugador se ejecuta en la región de ese jugador. Las búsquedas (`player_by_name`, `player_by_uuid`, `player_online`, `player_name`, `player_uuid`) funcionan en cualquier región, en la instancia global y en el hilo de red.

## Encontrar jugadores {#finding-players}

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `player_by_uuid(uuid)` | El jugador conectado con ese UUID o, si no lo hay, un jugador que el servidor ya ha visto antes. | `not_found`. `wrong_phase` durante la carga. |
| `player_by_name(name)` | Lo mismo, por nombre, sin distinguir mayúsculas de minúsculas. | `not_found`. `wrong_phase` durante la carga. |
| `player_online(player)` | Si el jugador está conectado, según el inicio del tick. Un handle de una sesión anterior está desconectado. | `wrong_phase` durante la carga. |
| `player_name(player)` | El nombre del jugador. | `stale_handle` para un jugador que el servidor no conoce. |
| `player_uuid(player)` | El UUID del jugador. | `stale_handle`. |
| `player_locale(player)` | El idioma que tiene configurado el cliente, como `en_us`. También funciona en el hilo de red, con cualquier jugador conectado. | `stale_handle`. `out_of_region` en una región o en la instancia global para un jugador de otra región. |

Un handle de un jugador desconectado que ya se ha visto antes solo funciona con `player_name`, `player_uuid` y `player_online`.

## Perfiles de cuenta {#account-profiles}

Desde la API 1.160, solo puedes poner en cola consultas de `player_profile_by_name` o `player_profile_by_uuid` desde `GlobalCtx` o desde `ServerCtx` con `whole_world`. Primero solicita `events` y `net_http` y suscríbete a `"player_profile_result"`. Los nombres admiten de 1 a 16 letras ASCII, dígitos o guiones bajos.

No se admiten consultas desde proveedores, manejadores de servicios, autocompletado de comandos, instancias live o `server_stopping`, ni al retirar el plugin de la memoria. Si un comando responde con un error, el servidor descarta las consultas que ese comando encoló.

Cada solicitud aceptada devuelve un `i64` positivo que coincide con `request` en el evento. El servidor saca de la cola hasta 4 solicitudes por tick y envía como máximo 1 a los servicios de cuentas. Cada solicitud cuenta para los límites de 8 por plugin y 64 en todo el servidor hasta que termina la entrega. Si la cola está llena, la llamada devuelve `budget_exceeded`.

Recargar o desactivar el plugin detiene la entrega. Las llamadas en curso conservan su plaza hasta que el servidor recoge las respuestas.

Las consultas comparten con `/fetchprofile` una caché de perfiles de tamaño limitado. La consulta por nombre puede leer un vínculo vigente con un UUID. No crea usuarios sin conexión ni modifica los usuarios guardados o su orden de uso reciente. Usa `cache_only: true` para evitar solicitudes de red.

Lee el evento con `ProfileResult.read(e)`. Con `ok`, `profile` contiene el UUID, el nombre y las propiedades con firmas opcionales. Las propiedades siguen el orden del evento, que puede diferir del de la respuesta del servicio. `cached` incluye respuestas negativas guardadas. `not_found` indica que ninguna cuenta coincide o, con `cache_only`, que no está en la caché. `io_error` indica que los servicios de cuentas fallaron, lo que no dice nada de la cuenta. Si rechazan una solicitud porque hubo demasiadas, el servidor no les envía consultas durante 60 segundos, y tras tres fallos seguidos, durante 30 segundos. En ese tiempo, una consulta que los necesite recibe `io_error` al momento. En el evento, `budget_exceeded` indica que el perfil era demasiado grande para enviarlo.

Este ejemplo también necesita `commands`. Quien ejecuta el comando recibe el número de solicitud. El servidor registra el número de propiedades o el estado del resultado.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Text}
import calcite.profiles.{ProfileResult}

@plugin(id: "profilecheck", api: "1.160")
pub struct ProfileCheck {
    lookup: Lookup
    ready: Ready
}

@command("cachedprofile")
pub fn lookup(ctx: GlobalCtx, name: String) -> Text ! Text {
    let request = try ctx.player_profile_by_name(name, cache_only: true)
    return Text.plain("Queued request {request}")
}

@on("player_profile_result")
pub fn ready(ctx: GlobalCtx, e: Event) ! AbiError {
    let result = try ProfileResult.read(e)
    if let profile = result.profile {
        let count = profile.properties.len()
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned {count} properties")
    } else {
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned status {result.status}")
    }
}
```

## Leer un jugador {#reading-a-player}

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `player_location(player)` | Una `Location`: el handle del mundo, `x`, `y`, `z`, `yaw` y `pitch`. | `out_of_region`, `stale_handle`. |
| `player_game_mode(player)` | `GAME_MODE_SURVIVAL`, `GAME_MODE_CREATIVE`, `GAME_MODE_ADVENTURE` o `GAME_MODE_SPECTATOR`. | `out_of_region`, `stale_handle`. |
| `player_abilities(player)` | Un `Abilities`: `flags` (1 invulnerable, 2 volando, 4 puede volar, 8 creativo: rompe bloques al instante y no gasta objetos), `fly_speed` y `walk_speed`. | `out_of_region`, `stale_handle`. |
| `player_experience(player)` | Un `ExperienceStatus` con el nivel `level`, la fracción de la barra `progress` y el total guardado `total` (`XpTotal`) al inicio de la llamada. Excluye los cambios pendientes de `player_give_experience`. | `wrong_phase` si no hay una instantánea disponible. `out_of_region`, `stale_handle`. |
| `player_enchantment_seed(player)` | La semilla con la que una mesa de encantamientos crea las ofertas de este jugador, tal como era al inicio de la llamada. | `wrong_phase` si no hay una instantánea disponible. `out_of_region`, `stale_handle`. |
| `player_advancement_done(player, id)` | Si el jugador ha completado un progreso como `minecraft:story/root`. Solo devuelve `false` si el progreso existe y está incompleto. | `bad_argument` si el ID no es válido y `not_found` si el progreso no existe. `wrong_phase` si no hay una instantánea disponible. `out_of_region`, `stale_handle`. |
| `player_advancement(player, id)` | El estado del jugador en un progreso, con el momento de cada criterio. `AdvancementProgress.read` lo interpreta: consulta [Progresos](#advancements). | `bad_argument`, `not_found`, `budget_exceeded`, `unsupported`, `out_of_region`, `stale_handle`. |
| `player_entity(player)` | La `Entity` del jugador, para `entity_snapshot`. Reaparecer, cambiar de mundo o irse la invalida. | `unsupported` antes de que exista la entidad del jugador. `out_of_region`, `stale_handle`. |
| `player_inventory(player)` | El inventario del jugador, para esta llamada. Consulta [Inventarios](inventories.md). | `out_of_region`, `stale_handle`. |
| `player_selected_slot(player)` | La ranura de la barra rápida seleccionada por el jugador, de `0` a `8` (las mismas ranuras que en `player_inventory`). | `out_of_region`, `stale_handle`. |
| `player_merchant(player)` | Un `Merchant` para el menú de comercio que el jugador tiene abierto: la `entity` del comerciante, la experiencia de comercio (`xp`) y el nivel (`level`) de un aldeano, y `flags` (1 es un aldeano y no un comerciante ambulante; 2 tiene puesto de trabajo). Para un comerciante ambulante, `xp` y `level` valen 0. | `not_found` si no hay ningún menú de comercio abierto. `out_of_region`, `stale_handle`. |

Para un chunk usa `player_chunk_sent(player, chunk_x, chunk_z)`. Para varios llama una vez a `player_sent_chunks(player)` y usa `contains(x, z)`, `contains_key(key)` o `next()`. Un chunk que espera su primer envío no aparece, aunque el servidor ya siga sus entidades. Ninguna llamada carga chunks ni espera al cliente. La instantánea se conserva sin cambios. Un chunk que debe enviarse de nuevo no cuenta como enviado mientras espera. En `chunk_watch` de una instancia en vivo, los chunks que están a punto de salir aún no cuentan.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.sent_chunks.{SentChunks}

pub fn visible(ctx: RegionCtx, p: Player) -> i32 ! AbiError {
    var chunks = try SentChunks.read(try ctx.player_sent_chunks(p))
    var count = 0
    while let chunk = chunks.next() {
        if chunk.z < 0 { count += 1 }
    }
    return count
}
```

Cada resultado de `next()` tiene un mundo, X y Z. `key()` guarda X en los 32 bits bajos y Z en los 32 altos. `rewind()` vuelve al principio. Devuelve `stale_handle` para un jugador que se ha ido o que murió y no está en ningún mundo, `out_of_region` para uno en otra región, `wrong_phase` mientras su cliente se reconfigura o cambia de mundo, `not_found` mientras su vista se oculta al grabar o reproducir, y `unsupported` en una llamada que no puede acceder a su conexión.

## Libro de recetas {#recipe-book}

Usa `RecipeBook.read(ctx, player)` en una llamada de región, de servidor o en vivo con acceso de lectura a la entidad del jugador. Lee el compuesto completo una vez, con el límite de 1 MiB de `entity_nbt_read`. Si ya lo tienes, usa `RecipeBook.from_nbt(tag)`.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.recipe_book.{RecipeBook}

pub fn highlighted(ctx: RegionCtx, player: Player, id: String) -> bool? ! AbiError {
    let book = (try RecipeBook.read(ctx, player)) else return none
    return some(book.highlighted.contains(id))
}
```

Si falta `recipeBook`, el resultado es `none`. Un libro vacío tiene dos conjuntos vacíos. `known` contiene las recetas que el jugador ha aprendido y `highlighted` las que siguen marcadas para mostrarse. Cada conjunto conserva el orden guardado de los identificadores con espacio de nombres. Tras una recarga, ambos pueden conservar identificadores de recetas eliminadas. Conocer una receta no significa que el jugador pueda elaborarla.

En `crafting`, `furnace`, `blast_furnace` y `smoker`, `open` y `filtering` indican si la pestaña está abierta y si el jugador ha activado el filtro de recetas que puede elaborar.

## Progresos {#advancements}

`calcite.advancements` lee los progresos que el servidor ha cargado, una vez aplicados todos los paquetes de datos, y el estado de un jugador en uno de ellos. Úsalo en una llamada de región, de servidor o en vivo con la API 1.171.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.advancements.{Advancement, AdvancementProgress}

pub fn to_go(ctx: RegionCtx, player: Player) -> String ! AbiError {
    let goal = try Advancement.read(ctx, "minecraft:adventure/adventuring_time")
    let progress = try AdvancementProgress.read(ctx, player, goal.id)
    if progress.done { return String("Done") }
    return "{progress.remaining().len()} of {goal.criteria.len()} criteria to go"
}
```

`Advancement.ids(ctx)` enumera los ID de todos los progresos cargados, también los de las recetas. `Advancement.read` da el `name` de un progreso tal como lo muestra el chat, sus `criteria` y su lugar en el árbol con `parent`, `root` y los `children` directos. `requirements` contiene grupos de criterios, y el jugador necesita uno de cada grupo. `display` es `none` si el progreso nunca se muestra. `root` es `none` si algún antecesor no está cargado.

`AdvancementProgress.read` indica en `done` si el jugador ha terminado. `awarded()` y `remaining()` separan los criterios, y `obtained(criterion)` da el momento en milisegundos desde 1970 UTC. El juego guarda segundos enteros, así que los milisegundos se pierden cuando el jugador vuelve a entrar o se recargan los paquetes de datos. Ambos resultados son copias. Vuelve a leerlos después de un cambio.

Un progreso desconocido devuelve `not_found` y un ID no válido, `bad_argument`. Un resultado de más de 1 MiB devuelve `budget_exceeded`, y una llamada sin acceso a los datos del servidor o a la conexión del jugador devuelve `unsupported`. Las llamadas que hay detrás son `advancement_list`, `advancement_info` y `player_advancement`.

Un plugin nativo también puede cambiar el estado en su [instancia live](live-instance.md#players). En ella, `progress.award(ctx, criterion)` da al jugador un criterio y `progress.revoke(ctx, criterion)` se lo retira. Ambas devuelven si algo ha cambiado. Al retirarlo, las recompensas se conservan.

## Cambiar un jugador {#changing-a-player}

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `player_send(player, text, overlay)` | Envía un mensaje del sistema, o una línea sobre la barra rápida cuando `overlay` es true. `text` es un componente de texto NBT, que crea `Text.component`. `tell` la envuelve. | `bad_layout` si `text` no es NBT, `bad_argument` si no es un componente de texto o pasa de 1 MiB. `stale_handle` para un jugador que se está yendo. |
| `player_teleport(player, to)` | Mueve al jugador a una `Location`. Dentro de la región ocurre al momento. Si no, el jugador pasa a la región del destino cuando se cargan sus chunks. Requiere `world_write`. | `bad_argument` si una coordenada, el yaw o el pitch no es finito, si X o Z no está entre -30.000.000 y 30.000.000 (este último excluido), o si Y no está entre -20.000.000 y 20.000.000 (este último excluido). `bad_handle` si `to.world` no es un mundo. `stale_handle` para un mundo que no está cargado, o para un jugador que está muerto, reapareciendo o yéndose. `denied` en un manejador de `"player_teleport"`, donde se cambia en su lugar el `to` del propio evento. |
| `player_teleport_request(player, to)` | Solicita teletransportar al jugador cuando estén listos los chunks de destino. Requiere una suscripción a `player_teleport_result`. Espera a la barrera incluso dentro de una región. Devuelve `wrong_phase` fuera de la llamada propia o sin suscripción y `budget_exceeded` con 8 viajes en espera para este jugador o 256 en el servidor, contando todos los plugins. | Usa las mismas comprobaciones de jugador y destino que `player_teleport`. Requiere `world_write`. |
| `player_move_by(player, by)` | Mueve al jugador una distancia en el mundo en el que está, como hace `/tp @s ~100 ~ ~`. Su juego la suma al punto en el que esté en ese momento, así que sigue andando y mirando a su alrededor, algo que `player_teleport` interrumpe. Úsala entre dos lugares que se ven iguales. Requiere `world_write`. | Los errores de `player_teleport`, con `bad_argument` si alguna parte de la distancia no es finita o si lleva fuera de esos límites. |
| `player_teleport_cost(player, to, levels)` | Encola un teletransporte por `levels` niveles de experiencia. Requiere `world_write`. Con cero funciona como `player_teleport`. Si hay coste, comprueba de nuevo el saldo y cobra solo al llegar. Se permiten cambios de coordenadas en el mundo solicitado. No cobra si se cancela el viaje, se cambia el mundo de destino, el chunk de destino no está cargado o faltan niveles al viajar. | Los errores de `player_teleport`, además de `bad_argument` por coste negativo, `denied` si faltan niveles al solicitar el viaje y `wrong_phase` si no hay una instantánea de la experiencia. |
| `player_teleport_cost_points(player, to, points)` | Encola un teletransporte por `points` puntos de experiencia, que valen lo mismo en cualquier nivel. Cuentan los puntos hasta el nivel del jugador y los de su barra, no `total`. Por lo demás funciona como `player_teleport_cost`: solo cobra al llegar y necesita `world_write`. | Los errores de `player_teleport_cost`, con `denied` si faltan puntos al solicitar el viaje. |
| `player_set_game_mode(player, mode)` | Cambia el modo de juego, como hace `/gamemode`. Requiere `player_admin`. | `bad_argument` para un modo desconocido. |
| `player_heal(player, amount)` | Cura a un jugador vivo de esta región tras una llamada exitosa, hasta su máximo actual. Requiere `world_write`. El paquete normal de salud notifica el cambio. Se puede llamar desde `item_consumed`. | `bad_argument` si la cantidad es negativa o no es finita. No revive a un jugador muerto. |
| `player_spin_attack(player, ticks, damage, item)` | Inicia un ataque giratorio de 1 a 1200 ticks para un jugador vivo al completarse la llamada. Un giro nuevo sustituye al anterior, también al de un tridente, y 0 ticks lo termina. Usa un daño base finito y no negativo. Envía una pila NBT o una secuencia vacía de bytes para girar sin arma. La copia no desgasta los objetos de las manos. Un hacha enviada así no desactiva un escudo, y en un giro sin arma una espada en la mano principal aún puede hacer un barrido. La llamada no produce impulso, elevación ni sonido. El giro termina al chocar, al agotarse el tiempo o cuando el jugador pasa a ser espectador. Requiere `world_write`. | `denied` si el jugador es espectador o va montado, salvo con 0 ticks. `bad_argument` si hay valores inválidos, `bad_layout` si los bytes no son NBT. `stale_handle` si el jugador está muerto o se está yendo, `out_of_region` si no está aquí, `unsupported` si no tiene entidad. `wrong_phase` si el servidor aún no puede leer una pila. La petición se descarta si la llamada falla o el jugador reaparece o cambia de mundo. |
| `player_give_experience(player, points)` | Da puntos de experiencia a un jugador vivo de esta región tras una llamada exitosa, como hace `/xp add <jugador> <puntos> points`: se actualizan su nivel, su barra y su total, y se le vuelven a enviar al cliente. Un `points` negativo quita puntos, hasta 0. Requiere `world_write`. | `stale_handle` o `out_of_region` para un jugador que no está aquí o no tiene entidad. |
| `player_give_levels(player, levels)` | Da niveles completos tras una llamada exitosa, como `/xp add <jugador> <niveles> levels`. La barra sigue igual de llena. Un `levels` negativo quita niveles, hasta el nivel 0 con la barra vacía. Requiere `world_write`. | `stale_handle` o `out_of_region` para un jugador que no está aquí o no tiene entidad. |
| `player_set_experience(player, experience)` | Sustituye el nivel, la barra y el total guardado. Pasa un `ExperienceStatus` leído antes para restaurarlo con exactitud, por ejemplo al volver de un minijuego. No suena ninguna subida de nivel. Requiere `world_write`. | `bad_argument` para un nivel fuera de 0 a 238609311, un progreso fuera de 0 y menor que 1 o un total negativo. |
| `player_show_experience(player, level, progress)` | Muestra otro nivel y otra barra solo en el cliente del jugador, por ejemplo una cuenta atrás. Su experiencia no cambia. Permanece hasta el siguiente envío de su experiencia real. Muestra lo que lee `player_experience` para restaurarla. | `bad_argument` para un nivel negativo o un progreso fuera de 0 a 1. |
| `player_set_enchantment_seed(player, seed)` | Asigna esa semilla tras una llamada exitosa. Una mesa que tenga abierta vuelve a crear sus ofertas en el siguiente tick. El mismo objeto, la misma semilla y las mismas librerías dan siempre las mismas ofertas. Requiere `world_write`. | `stale_handle` o `out_of_region` para un jugador que no está aquí o no tiene entidad. |
| `player_merchant_reset(player)` | Genera ofertas nuevas para el aldeano cuyo menú de comercio tiene abierto el jugador, igual que vanilla genera las primeras ofertas de un aldeano según su profesión y nivel, y se las muestra al jugador con sus precios. Se aplica cuando la llamada termina, si el menú sigue abierto. Necesita `world_write`. Qué aldeanos se pueden reiniciar lo decide el plugin: lee antes `player_merchant`. | `not_found` si no hay ningún menú de comercio abierto. `bad_argument` para el de un comerciante ambulante. |
| `player_merchant_preview(player, channel)` | `world_write`, `modded_clients`. Reserva ofertas futuras y envía la vista previa si sigue abierto el menú del mismo aldeano y el cliente anunció el canal. La carga contiene 0 si está vacía o 1 seguido de las ofertas en formato vanilla. Las ofertas se guardan y se desbloquean al subir de nivel. Sin `protocol` en `plugin.toml` devuelve `unsupported`. Las ofertas se generan en la posición del aldeano al solicitar la vista previa, sin ajustes por reputación ni Héroe de la aldea. Al reiniciar se pueden volver a sortear los mapas de exploración de vanilla hasta que se desbloquee su nivel. Entonces el servidor busca destinos en segundo plano desde la posición actual del aldeano. Las ofertas aparecen cuando los mapas están listos. Si no encuentra destino, el servidor prueba otra oferta sin usar del mismo conjunto. Solo se aplaza el modificador de mapa de exploración seguido del filtro de descarte de vanilla. Otros formatos de paquetes de datos pueden buscar durante el tick. Se conservan los lotes con mapas ya creados. Las cargas demasiado grandes se omiten sin error. Vuelve a solicitar la vista previa tras cada reinicio o subida de nivel. | `not_found` sin menú abierto o con un canal sin registrar. `bad_argument` para un comerciante ambulante. `denied` si el plugin no puede usar el canal. |
| `player_set_abilities(player, abilities)` | Cambia las habilidades y las envía al cliente. Requiere `player_admin`. | `bad_argument` para flags por encima de 15, volar sin poder volar o una velocidad fuera de 0 a 1. |
| `player_kick(player, reason)` | Desconecta a un jugador indicando el motivo, como hace `/kick`. La desconexión se pone en cola: cuando el manejador o callback que hizo la llamada regresa, `player_kick` se dispara como en `/kick`, y una cancelación mantiene al jugador aquí. Quien llamó ve el resultado en su propio manejador de `player_kick`. Necesita `player_admin`. | `bad_argument` o `bad_layout` si el motivo no es un componente de texto NBT. `denied` en un manejador de `"player_kick"` o `"player_transfer"`. `stale_handle` si el jugador se está yendo. |
| `player_transfer(player, server, port)` | Envía al jugador a otro servidor, como hace `/transfer`. El envío queda en cola: cuando vuelve el manejador o callback que hizo la llamada, `"player_transfer"` se dispara como con `/transfer`, y una cancelación descarta el envío. Quien llama ve el resultado en su propio manejador de `"player_transfer"`. Requiere `player_admin`. | `bad_argument` si `server` está vacío o pasa de 32767 bytes, o si el puerto no está entre 1 y 65535. `denied` dentro de un manejador de `"player_transfer"`. `stale_handle` para un jugador que se está yendo. |
| `player_change_server(player, server)` | Envía al jugador a otro servidor de la [red](../guide/network.md), por su ID en `network.toml`, con la conexión que ya tiene. El envío queda en cola: cuando vuelve el manejador o callback que hizo la llamada, se dispara `"player_change_server"`, y una cancelación descarta el envío. El jugador sigue jugando aquí hasta que el otro servidor tenga sitio para él. Si no lo tiene, se queda y el chat le dice por qué. Requiere `player_admin`. | `not_found` para un servidor que no está en la red. `bad_argument` para este mismo. `denied` dentro de un manejador de `"player_change_server"` o `"player_transfer"`. `stale_handle` para un jugador que se está yendo. |
| `player_connection(player)` | La conexión del jugador, para [payloads personalizados y paquetes sin procesar](raw-packets.md). En los handlers de `player_login` y `configuration_start`, también la del jugador del evento, que aún no está conectado. | `stale_handle` para un jugador que no está conectado o se está yendo. |
| `connection_player(connection)` | Lo contrario, en el hilo de red: el jugador de la conexión de la que trata la llamada actual, como el que envió un payload personalizado. | `wrong_phase` fuera de una llamada net, o antes de que la conexión esté en el juego. |

`calcite.experience` hace las cuentas. `spendable(xp)` da los puntos que un jugador puede gastar, `to_reach(level)` los que cuesta llegar a un nivel, `needed(level)` los que faltan de un nivel al siguiente y `from_points(points)` el `ExperienceStatus` que forman. `spend(ctx, player, points)` cobra los puntos solo si el jugador puede pagarlos y dice si lo hizo. Llámala una sola vez por jugador en cada llamada, porque no ve los cambios aún pendientes. `drop_points(ctx, world, at, points)` suelta orbes por ese valor.

Un teletransporte dispara `"player_teleport"` con su `cause`: un comando, una perla de ender, una fruta coral, un portal o un plugin.

## Contadores y última muerte {#counters-and-last-death}

`player_counters(player)` lee de una vez lo que el servidor cuenta de un jugador. Un `CounterEdit` de `calcite.player_counters` lo cambia. Ambos requieren la API 1.177.

| Campo | Qué cuenta | A qué se puede cambiar |
| --- | --- | --- |
| `idle_ms` | Milisegundos desde que el jugador hizo algo por última vez, como los cuenta `player-idle-timeout`. | 0, con `mark_active`. |
| `attack_ticks`, `attack_period` | Ticks desde que la fuerza del ataque volvió a empezar y ticks hasta un ataque completo con su velocidad de ataque. `attack_strength(counters)` da la parte que tendrá el próximo ataque, de 0 a 1. | 0 ticks, con `restart_attack`. |
| `experience_cooldown` | Ticks hasta que pueda recoger otro orbe de experiencia. | Un valor negativo impide recoger orbes hasta que se cambie. Vuelve a 0 al reaparecer (también tras los créditos del End), al entrar y tras un reinicio en caliente. |
| `exhaustion` | Agotamiento por hambre. Por encima de 4, el siguiente tick resta 4 y gasta un punto de saturación, o de alimento si ya no queda. | De 0 a 40. |
| `food_timer` | Ticks hacia la próxima vez que la comida lo cure o el hambre lo dañe. | Solo lectura. |
| `warning_level`, `since_warning`, `warning_cooldown` | Advertencias de chilladores de sculk, ticks desde la última y ticks hasta que la siguiente pueda contar. Tras 12 000 ticks sin ninguna, el nivel baja en 1. | De 0 a 4 para el nivel, 0 o más para los ticks. `warn` añade una advertencia como lo hace un chillador. |

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_counters.{CounterEdit, attack_strength}

// In `player_attack_entity`, a parry costs the attacker their attack strength and leaves them hungrier.
pub fn parried(ctx: RegionCtx, attacker: Player) -> bool ! AbiError {
    let now = try ctx.player_counters(attacker)
    if attack_strength(now) < 0.9f32 { return false }
    let tired = (now.exhaustion + 2.0f32).min(40.0f32)
    try CounterEdit { restart_attack: true, exhaustion: some(tired) }.apply(ctx, attacker)
    return true
}
```

Llama a `parried` desde `"player_attack_entity"`, que se dispara antes del golpe. En `"entity_damage"`, el golpe ya ha reiniciado la fuerza del ataque y `parried` devuelve `false`. El cambio también se aplica antes del golpe, así que `restart_attack` debilita ese mismo golpe.

Un cambio requiere `world_write`. Si la llamada termina con éxito, el servidor lo aplica entero cuando acaba el evento o el [paso](worlds-and-blocks.md#when-blocks-are-set). Hasta entonces, la misma llamada y los manejadores posteriores siguen leyendo los valores anteriores, así que si dos de ellos suman al mismo contador, solo cuenta el último cambio. Un cambio vacío o con un valor fuera de rango falla con `bad_argument`. Un jugador de otra región da `out_of_region`, y uno que se ha ido, o que murió y no está en ningún mundo, da `stale_handle`. El cliente no se entera, y su indicador de ataque lleva su propia cuenta. Sin el SDK, `player_counters_edit` recibe los mismos cambios como un registro con un bit para cada uno.

`player_food_rates(player)` lee con qué frecuencia la comida cura a un jugador y el hambre lo daña. `player_set_food_rates(player, rates)` la cambia solo para ese jugador.

| Campo | Ticks entre | Normalmente |
| --- | --- | --- |
| `saturated_heal_period` | Curaciones con 20 de alimento mientras quede saturación. | 10 |
| `heal_period` | Las demás curaciones, que requieren 18 de alimento o más. | 80 |
| `starve_period` | Daños con 0 de alimento. | 80 |

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_counters.{normal_food_rates}

// Food heals someone resting at an inn twice as often, until they leave it.
pub fn rest(ctx: RegionCtx, player: Player, resting: bool) ! AbiError {
    var rates = normal_food_rates()
    if resting { rates.heal_period = 40 }
    try ctx.player_set_food_rates(player, rates)
}
```

Cambiarlas requiere `world_write`. Si la llamada termina con éxito, las tres cambian juntas cuando acaba el evento o el paso. La misma llamada y los manejadores posteriores leen enseguida las nuevas, así que léelas primero para cambiar una y conservar las demás. Una menor que 1 falla con `bad_argument` y no cambia nada. Lo que `food_timer` ha contado se conserva, así que un periodo más corto puede cumplirse en el siguiente tick. Por corto que sea `starve_period`, el hambre daña a un jugador como mucho cada 10 ticks. La curación propia de la dificultad pacífica y la regla de juego `natural_health_regeneration` funcionan como antes.

Las frecuencias se conservan cuando el jugador cambia de mundo, sale del End o vuelve a la configuración, y cuando se desactiva el plugin. Tras una muerte, al entrar y tras un reinicio en caliente, el jugador vuelve a tener las normales, que da `normal_food_rates()`. Nunca se guardan.

Para volver a fijar las frecuencias o un `experience_cooldown` negativo, usa `"player_join"` y `"hot_restart_adopt"`. `"player_respawn"` se dispara antes de que exista el nuevo jugador, así que lo que fijes ahí falla con `stale_handle` o se pierde. En su lugar, programa ahí una [tarea para el jugador](tasks-and-messages.md#tasks) con un `delay` de 1.

`player_set_last_death(player, world, pos)` cambia el lugar de `PlayerHistory` donde murió por última vez un jugador. Pasa `none` y `BlockPos {}` para olvidarlo. Su cliente lo sabe la próxima vez que entre, reaparezca o cambie de mundo, y desde entonces una brújula de recuperación apunta allí. El mundo debe estar cargado e Y debe ir de -2048 a 2047. Requiere `world_write`.

## Bloqueos de jugadores {#player-bans}

Requieren `moderation` y solo se ejecutan en los comandos y los callbacks programados de la instancia global (`wrong_phase` en cualquier otro sitio). Leen y cambian los mismos bloqueos que `/ban` y `/pardon`, por UUID, así que el jugador puede estar desconectado.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `player_ban_create(uuid, name, expires, reason)` | Bloquea a un jugador cuando la llamada termina. `expires` son milisegundos Unix, redondeados hacia arriba a un segundo entero, o 0 para siempre. Un `reason` vacío usa el del servidor. | `bad_argument` para un nombre que no es un nombre de jugador, un motivo de más de 4096 bytes, o un `expires` que ya ha pasado o es posterior al año 9999. `conflict` cuando el jugador ya está bloqueado u otro cambio de su bloqueo está pendiente. |
| `player_ban_read(uuid)` | El bloqueo activo como compuesto NBT: `entry`, `name`, `source`, `created`, y `expires` y `reason` cuando los tiene. No incluye los cambios hechos en esta llamada. | `not_found` cuando no está bloqueado. |
| `player_ban_pardon(uuid, entry)` | Retira el bloqueo cuyo token `entry` devolvió `player_ban_read`, así que un plugin no puede retirar un bloqueo que no ha visto. Un token vale hasta que se reinicia el servidor. | `not_found` cuando no está bloqueado. `conflict` para otra entrada, o cuando otro cambio está pendiente. |

El primer inicio de sesión tras vencer un bloqueo temporal pasa a las demás comprobaciones, como la lista blanca.

`/tempban` bloquea a alguien durante una cantidad de minutos:

```calx
import calcite.{GlobalCtx, Player}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text, now_millis}

@plugin(id: "tempban", name: "Temporary bans", version: "0.1.0")
pub struct TempBan {
    use_tempban: UseTempBan
    tempban: Tempban
}

@permission("tempban.use", default: Access.Op, level: 3)
pub struct UseTempBan {}

@command("tempban", requires: "tempban.use")
pub fn tempban(ctx: GlobalCtx, who: Player, minutes: i32) -> Text ! Text {
    if minutes < 1 { fail Text.plain("Give at least one minute.") }
    let name = try ctx.player_name(who)
    let until = (try now_millis(ctx)) + i64(minutes) * 60000
    try ctx.player_ban_create(try ctx.player_uuid(who), name.copy(), until, String("Take a break."))
    return Text.plain("Banned {name} for {minutes} minutes.")
}
```

Un jugador que está conectado se desconecta con el mensaje de bloqueo de vanilla.

## Equipos, prefijos y niveles de operador {#teams-prefixes-and-operator-levels}

Funcionan en una región o en la instancia global, con cualquier jugador conectado.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `team_create(team)` | Crea un equipo del marcador, que se guarda con el mundo, si no existe. Requiere `world_write`. | `bad_argument` salvo que el nombre tenga de 1 a 16 letras ASCII, dígitos, puntos, guiones bajos o guiones. |
| `team_remove(team)` | Elimina un equipo y sus membresías. Requiere `world_write`. | `bad_argument` para un nombre no válido. |
| `team_format(team, color, prefix, suffix)` | Fija el color de un equipo (de 0 a 15, o -1 para restablecerlo) y el marcado antes y después de los nombres de sus miembros. Las demás opciones del equipo se mantienen. Un equipo inexistente se ignora. Requiere `world_write`. | `bad_argument` para un nombre no válido, un color fuera de rango o un prefijo o sufijo de más de 256 bytes. |
| `player_set_team(player, team)` | Pasa al jugador a un equipo, o lo saca de su equipo con `""`. Un equipo inexistente se ignora. Requiere `world_write`. | `bad_argument` para un nombre no válido. `stale_handle` para un jugador que no está conectado. |
| `player_set_prefix(player, prefix)` | Muestra marcado antes del nombre del jugador en el chat, en la lista de jugadores y en una etiqueta sobre su cabeza, hasta que se borra con `""`. No cambia los equipos ni el chat firmado. Requiere `virtual`. | `bad_argument` por encima de 256 bytes. `stale_handle`. |
| `player_set_prefix_layer(player, prefix)` | Lo mismo para un prefijo temporal como `[AFK]`, que se guarda aparte del prefijo base. La capa más nueva va antes que las anteriores y el prefijo base. Actualizar una capa conserva su posición, y `""` borra solo la de este plugin. Las capas se quitan cuando el jugador se desconecta o el plugin se descarga o se recarga. Requiere `virtual`. | `bad_argument` por encima de 256 bytes. `stale_handle`. |
| `player_prefix(player)` | El prefijo que los plugins dan al jugador, capas incluidas, como componente de texto NBT. No incluye los equipos ni los cambios que siguen en cola. | `stale_handle`. |
| `player_set_suffix(player, suffix)` | Muestra marcado detrás del nombre del jugador en el chat y en la lista de jugadores, después de lo que añade su equipo. La etiqueta sobre la cabeza es una línea propia encima del nombre, así que ahí va después del prefijo. No cambia los equipos ni el chat firmado. Se muestra el sufijo de un solo plugin a la vez: el último que pone uno reemplaza el de otro plugin, y `""` solo quita el de este plugin. Requiere `virtual`. | `bad_argument` si pasa de 256 bytes o tiene un carácter de control, como un salto de línea. `stale_handle`. |
| `player_suffix(player)` | El sufijo que los plugins dieron al jugador, como componente de texto NBT. No incluye los equipos ni los cambios que siguen en cola. | `stale_handle`. |
| `player_set_op_level(player, level)` | Da al jugador un nivel de operador de 0 a 4 hasta que se borra, se desconecta o el plugin se descarga. `ops.json` no cambia. Requiere `session_op`. | `bad_argument` fuera de 0 a 4. `stale_handle`. |
| `player_clear_op_level(player)` | Quita el nivel de operador del plugin y vuelve al guardado del jugador. Requiere `session_op`. | `stale_handle`. |

`session_op` se concede cuando el manifiesto la pide, salvo que el operador la deniegue. Con `require-trusted-plugins=true` necesita un `grant` en `plugins/capabilities.toml`, incluso para un plugin que está en `trusted-plugins`. Consulta [capacidades](capabilities-and-budgets.md#capabilities).

Un prefijo y un sufijo duran hasta que se quitan, el jugador se va o el plugin se desactiva, y se conservan al recargar el plugin. Un reinicio en caliente también los quita, y `"player_join"` no se dispara después de uno. Así que pon ambos cuando un jugador entra, en `"hot_restart_adopt"` y cada vez que cambie su rango. Poner lo que ya está no envía nada.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.attrs.{Access, on, permission, plugin}
import calcite.kit.{Event, has_permission}

@plugin(id: "badges", name: "Badges", version: "0.1.0", api: "1.26")
pub struct Badges {
    staff: Staff
    member: Member
    join: Join
    back: Back
}

@permission("badges.staff", default: Access.Op)
pub struct Staff {}

@permission("badges.member", default: Access.Everyone)
pub struct Member {}

// `[Staff] Steve *` in chat and the tab list. Call it again when a rank changes.
fn show(ctx: RegionCtx, player: Player) ! AbiError {
    let staff = try has_permission(ctx, player, "badges.staff")
    let member = try has_permission(ctx, player, "badges.member")
    try ctx.player_set_prefix(player, if staff { "<red>[Staff]</red> " } else { "" })
    try ctx.player_set_suffix(player, if member { " <gold>*</gold>" } else { "" })
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}

// A hot restart brought them along without a join.
@on("hot_restart_adopt")
pub fn back(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}
```

## Aliados temporales {#temporary-allies}

Desde la API 1.112, un plugin con `world_write` puede dar a un jugador de su región una tregua con un equipo del marcador. Por ejemplo, con `ctx.player_set_ally_rule(player, "camp:visit", "keepers")` los guardias dejan pasar a un visitante. Las criaturas y los soportes para armaduras del equipo cuentan como aliados en las comprobaciones del juego, como la selección de objetivos y los ataques de barrido. La mayoría de los mobs que ya persiguen al jugador desisten. No contraatacan si el jugador los hiere, y las mascotas del jugador no comparten la tregua. El equipo del jugador, el PvP y las reglas de daño directo siguen igual. Si el equipo no existe, la regla solo se aplica cuando haya un equipo con ese nombre.

Usa una clave del espacio de nombres del plugin de hasta 128 bytes. Reutilizarla sustituye la regla. Un jugador puede tener cuatro reglas a la vez, contando las de todos los plugins. La quinta devuelve `budget_exceeded`. Versiones posteriores pueden permitir más. `player_ally_rules(player)` devuelve las reglas de tu plugin como un compuesto NBT en formato de red, por ejemplo `{"camp:visit": {team: "keepers"}}`, incluidos los cambios pendientes de esta llamada. Versiones posteriores pueden añadir campos. `player_remove_ally_rule(player, key)` elimina una regla. Si falla la llamada, se descartan sus cambios. Las reglas caducan cuando el jugador se desconecta, se detiene o recarga el plugin o se reinicia el servidor.

## Ocultar jugadores y entidades {#hiding-players-and-entities}

Desde la API 1.177, un plugin puede establecer lo que el cliente de un jugador muestra de otro jugador o de una entidad. No cambia nada más. Un jugador oculto se sigue moviendo, choca, golpea y recibe golpes, y los comandos y selectores lo siguen encontrando.

| Llamada | Efecto | Falla con |
| --- | --- | --- |
| `player_set_view(player, target, view)` | Establece un `PlayerView` para el handle de un jugador o de una entidad. `hidden` no muestra nada, y un jugador tampoco está en la lista Tab ni en la barra localizadora. `unlisted` solo saca a un jugador de la lista Tab. `shown` termina la vista de este plugin. Requiere `virtual`. | `bad_argument` para el propio jugador o para `unlisted` con una entidad. `out_of_region` si el jugador o la entidad no están en esta región. `budget_exceeded` con más de 1024 objetivos. |
| `player_view(player, target)` | Lee la vista que recibe el jugador en los bits 0 a 7 y la de este plugin en los bits 8 a 15. Requiere `virtual`. | `out_of_region`. `stale_handle`. |
| `player_set_list_order(player, order)` | Pone a un jugador en un lugar de la lista Tab de todos. Los números más altos van primero y todos empiezan en 0. Requiere `virtual`. | `bad_argument` por debajo de 0. `out_of_region`. |
| `player_list_order(player)` | Lee ese lugar. | `out_of_region`. `stale_handle`. |

`calcite.visibility` envuelve estas llamadas. Esta función oculta a alguien o lo vuelve a mostrar, y devuelve si el espectador puede verlo ahora:

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.visibility.{hide_player, show_player, view_of_player}

pub fn toggle(ctx: RegionCtx, viewer: Player, other: Player) -> bool ! AbiError {
    if (try view_of_player(ctx, viewer, other)).can_see() {
        try hide_player(ctx, viewer, other)
    } else {
        try show_player(ctx, viewer, other)
    }
    return (try view_of_player(ctx, viewer, other)).can_see()
}
```

En `calcite.visibility`, `hide_player` y `show_player` cambian la visibilidad en el mundo. `unlist_player` y `list_player` controlan la lista por separado. Con ambas restricciones, `ours` vale `HiddenUnlisted` y el cliente ve `Hidden`. Al volver a mostrar al jugador, sigue fuera de la lista.

Cada plugin tiene su propia vista y el jugador recibe la que menos muestra. Si terminas la tuya, alguien sigue oculto mientras otro plugin lo oculte. Un objeto `HiddenPlayers` también cuenta y deja a un jugador fuera de la lista Tab sea cual sea su vista. Una lectura incluye lo que ha puesto la misma llamada.

Ocultar prevalece sobre [mostrar algo una sola vez](virtual-objects.md#showing-something-once). Mientras un jugador o una entidad está oculto, el equipo, los efectos, los eventos y las grietas que cualquier plugin muestre de él no llegan al espectador, y el cliente del espectador no puede actuar sobre él con su ID. Cuando vuelve a mostrarse, el espectador lo recibe tal como está en ese momento.

El espectador debe estar en la región que llama, igual que una entidad. Otro jugador puede estar en cualquier sitio. Para ocultar a alguien de todos, hazlo para cada espectador desde la región en la que esté.

Una vista termina cuando el plugin se detiene o se recarga, cuando uno de los dos jugadores se va o cuando la entidad desaparece o se descarga. Un reinicio en caliente también vuelve a mostrar a todos. Quien entra se ve hasta que un plugin lo oculta, así que ocúltalo de nuevo en `"player_join"`. Lo que monta el espectador sigue a la vista hasta que se baja.

Lo que un jugador oculto dice en el chat sigue llegando, pero sin su perfil firmado. Sus sonidos, partículas, proyectiles, cambios en los bloques y marcas en mapas compartidos se pueden seguir notando. No confíes solo en ocultar para guardar un secreto.

## Títulos, alimento y libros {#titles-food-and-books}

Requieren un manifiesto de la API 1.1 y funcionan con un jugador de la región que llama.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `player_send_title(player, title, subtitle, fade_in, stay, fade_out)` | Envía los tiempos, en ticks, y después el subtítulo y el título. Las líneas son componentes de texto NBT. Los bytes vacíos dejan una línea como estaba. | `bad_argument` para un tiempo negativo, tiempos que suman más de 2.147.483.647 o una línea que no es un componente de texto. |
| `player_clear_title(player, reset)` | Borra ambas líneas, y devuelve los tiempos a los propios del cliente cuando `reset` es true. | `out_of_region`, `stale_handle`. |
| `player_set_time(player, mode, ticks)` | Muestra a este jugador su propia hora del día: 1 la fija en `ticks`, 2 la mantiene `ticks` por delante de la del mundo y 0 vuelve a la del mundo. Dura hasta que se va, el servidor se reinicia o el plugin se recarga. | `bad_argument` para otro modo, o `ticks` menor que 0 en el modo 1. `out_of_region`, `stale_handle`. |
| `player_set_weather(player, weather)` | Muestra a este jugador su propio clima: 0 despejado, 1 lluvia, 2 tormenta o -1 para el del mundo. Dura lo mismo. | `bad_argument` para cualquier otro. `out_of_region`, `stale_handle`. |
| `player_food(player)` | Un `FoodStatus`: `food` (de 0 a 20) y `saturation` (de 0 hasta `food`), con los cambios hechos antes en esta llamada. | `out_of_region`, `stale_handle`. |
| `player_set_food(player, food, saturation)` | Fija ambos y avisa al cliente. El agotamiento se mantiene. Requiere `world_write`. | `bad_argument` fuera de esos rangos. |
| `player_open_book(player, book)` | Abre un libro escrito en la pantalla del jugador sin dárselo. `book` es una pila de objetos NBT. El cliente no avisa cuando se pasa una página ni cuando se cierra el libro, así que usa un [diálogo](virtual-objects.md) para confirmar algo. Requiere `virtual`. | `bad_argument` salvo que la pila sea un `minecraft:written_book` con `written_book_content`, o por encima de 1 MiB. |

Con `WritableBook` y `WrittenBook` de `calcite.books` editas una copia independiente. Aquí `.signed` crea una copia firmada. El borrador conserva una página y el jugador ve dos. Abrir el libro requiere `virtual`. El cliente no avisa al pasar de página.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.books.{BookPage, BookText, WritableBook}
import calcite.kit.{Text}

pub fn show_guide(ctx: RegionCtx, player: Player) ! AbiError {
    var draft = WritableBook {}
    try draft.add_page(BookText.plain("Welcome"))
    var guide = try draft.signed(BookText.plain("Guide"), "Ridge")
    try guide.add_page(try BookPage.from_text(ctx, Text.parse("<gold>Follow the trail"), none))
    try ctx.player_open_book(player, try guide.build(ctx))
}
```

Ambos tipos usan `.read(ctx, item)` para copiar los datos del libro desde un `ItemEdit`. `.write(ctx, mut item)` valida el libro antes de modificar el editor. `.build(ctx)` crea una pila nueva de libros. Para firmar el libro y pluma de un jugador, llama a `.sign(ctx, mut item)` en el `WrittenBook`. El objeto pasa a ser un libro escrito y conserva su nombre, su descripción y los demás datos. `.write` sobre un libro y pluma devuelve `bad_argument`. La numeración de páginas de `.set_page` empieza en 1.

`BookText` contiene la cadena original `raw` y la cadena filtrada opcional `filtered`. `BookPage` usa componentes de texto NBT para ambas. Un libro sin firmar admite hasta 100 páginas, con un máximo de 1024 unidades de código UTF-16 por página. El título de un libro firmado admite hasta 32 unidades y `generation` va de 0 a 3. El servidor valida las páginas con formato de los libros firmados.

`player_post_effects` lee la lista ordenada de sombreadores que el cliente aplica al mundo. `player_set_post_effects` recibe una lista de identificadores y `player_change_post_effect` uno solo y un indicador. Ambas devuelven si cambió la lista. Una lista vacía elimina todos los efectos. Los cambios suelen llegar al cliente al final del tick. `player_resend_post_effects` solicita otro paquete si la llamada tiene éxito. Cambiar o reenviar requiere `world_write`.

Usa una lista NBT sin nombre de cadenas con un máximo de 1024 identificadores y 1 MiB antes y después de completar los espacios de nombres. Cada identificador completo admite 32 767 bytes ASCII. Un NBT mal formado da `bad_layout`, un identificador no válido o una lista demasiado grande da `bad_argument`. Si una lista guardada supera estos límites, leerla, cambiar una entrada o reenviarla da `budget_exceeded`. Aún puedes reemplazarla o vaciarla.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "titles", name: "Titles", version: "0.1.0")
pub struct Titles {
    arrive: Arrive
}

// Half a second in, three seconds on screen, one second out.
@on("player_join")
pub fn arrive(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let title = try Text.parse("<gold>Welcome</gold>").component(ctx)
    let below = try Text.plain("Type /help to get started").component(ctx)
    try ctx.player_send_title(player, title, below, 10, 60, 20)
}
```

## Sonidos y partículas para un solo jugador {#sounds-and-particles-for-one-player}

`player_play_sound(player, sound, at, volume, pitch)` y `player_particles(player, particle, at, spread, count, speed)` se envían solo a ese jugador, en un punto de su mundo, por lejos que esté. `world_play_sound` y `world_particles`, en [Mundos y bloques](worlds-and-blocks.md#sounds-and-particles), se envían a todos los que están cerca de un punto, y allí se enumeran los errores. Para una partícula con opciones, como el polvo de color, pasa el jugador a `particle_show`.

## Bonificaciones de equipo {#gear-bonuses}

`player_equipment_effects(player, revision, rows)` da efectos a un jugador por lo que lleva puesto. Solo funciona en un manejador de `"player_equipment_changed"` y requiere `world_write`. `rows` es un compuesto NBT de ID de efectos y amplificadores de 0 a 255, y reemplaza lo que el plugin dio antes. Uno vacío quita las bonificaciones.

- Ocho efectos como máximo, de `speed`, `haste`, `strength`, `jump_boost`, `resistance`, `fire_resistance`, `water_breathing`, `night_vision`, `slow_falling` y `dolphins_grace`, cada uno con `minecraft:` delante.
- Terminan cuando cambia el equipo, al morir o desconectarse, y cuando se recarga el plugin. Nunca se guardan.
- `wrong_phase` en otro manejador, `denied` para un jugador distinto del del evento, `conflict` para una `revision` antigua o cuando el evento tiene `unavailable`, `bad_argument` para otro efecto o amplificador.

Las [utilidades de equipo](inventories.md#equipment-sets-and-stats) del SDK crean `rows` a partir de las bonificaciones de conjunto.

## Aspectos temporales {#temporary-skins}

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `player_skin(player)` | El aspecto que ven los demás, como un compuesto NBT con una cadena `value` y quizá una `signature`, o uno vacío para el aspecto predeterminado. No incluye los cambios que siguen en cola. | `stale_handle`. |
| `player_set_skin(player, skin)` | Muestra otro aspecto, dado de la misma forma. Cada plugin tiene una capa, y la más nueva queda encima. Requiere `virtual`. | `bad_argument` para un `value` de más de 8192 bytes o una `signature` de más de 1024, uno que no es una propiedad de texturas en base64 con un `SKIN`, o una textura que no está en `textures.minecraft.net`. |
| `player_reset_skin(player)` | Quita solo la capa de este plugin. Requiere `virtual`. | `stale_handle`. |

La cuenta no cambia, y una capa se quita cuando el jugador se desconecta o el plugin se descarga o se recarga. Los demás ven un aspecto nuevo un momento después, porque el servidor limita cada cuánto lo reenvía. El jugador lo ve después de reaparecer o cambiar de dimensión. Un cliente puede rechazar una textura cuya firma no es válida.

`kit.player_head(ctx, player)` devuelve una cabeza de jugador con el aspecto que ven los demás, como el NBT de una pila de objetos.

En una [instancia live](live-instance.md#players) estas llamadas funcionan para todos los jugadores, y `live_player` y otras actúan al instante.

## Texturas y cabezas {#textures-and-heads}

`ProfileTextures`, de `calcite.profiles`, lee el aspecto, la capa y los élitros de una lista de propiedades de perfil, como las de un `PlayerProfile`. Cambia sus campos y escríbelos de vuelta con `write`. Las demás propiedades quedan como están. `read` falla con `bad_layout` si las texturas están mal formadas.

Una `Texture` es el hash que le da nombre en el servidor de texturas del juego, de 40 a 64 dígitos hexadecimales en minúsculas. `Texture.at` acepta la dirección completa y rechaza cualquier otro servidor. No se descarga nada, así que un hash sin textura pasa inadvertido.

Una firma solo cubre las texturas con las que llegó. Tras un cambio, `write` crea una propiedad sin firma ni fecha. Los clientes muestran entonces el aspecto predeterminado en un jugador, mientras que las cabezas no necesitan firma. Con las mismas texturas, la propiedad queda como estaba. El servidor transmite las firmas sin comprobarlas, así que tener una no demuestra nada.

`HeadProfile` es el perfil de una cabeza de jugador. `of_item` lo lee de una pila y `put_on` lo pone, también con lo que añade un paquete de recursos. Si solo tiene un nombre o un ID, el juego busca al jugador. Así se hace una cabeza a partir de un hash:

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{new_item}
import calcite.profiles.{HeadProfile, ProfileTextures, Skin, Texture}

fn trophy(ctx: RegionCtx, hash: String) -> List<u8> ! AbiError {
    var head = HeadProfile {}
    ProfileTextures { skin: some(Skin { texture: try Texture.of(hash) }) }.write(mut head.properties)
    var item = try new_item("player_head")
    try head.put_on(mut item)
    return try item.build(ctx)
}
```

`text()` da la cabeza para una línea de texto, e `item_hover(ctx, item)` el `hover_event` que muestra una pila. `visible_skin(ctx, player)` lee como propiedad el aspecto que ven los demás, y `skin()` convierte una propiedad en los bytes para `player_set_skin`.

Referencia (en inglés): [jugador](../../../../../docs/plugins/api/player.md).
