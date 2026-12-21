---
title: Jugadores
description: Cómo encontrar jugadores, leer dónde están, y enviarles mensajes, teletransportarlos y cambiarlos.
---

# Jugadores

Un plugin identifica a un jugador con un handle `Player`. Los manejadores obtienen uno del evento (`e.player("player")`), y `server_players`, `player_by_name` y `player_by_uuid` buscan jugadores. Un handle representa una sesión: cuando el jugador se va, `player_online` dice que no y las demás llamadas fallan con `stale_handle`.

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

Los cambios se ponen en cola y se aplican en orden cuando el manejador termina. Las lecturas posteriores en la misma llamada ya los ven, así que `player_game_mode` devuelve el nuevo modo justo después de `player_set_game_mode`.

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

## Leer un jugador {#reading-a-player}

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `player_location(player)` | Una `Location`: el handle del mundo, `x`, `y`, `z`, `yaw` y `pitch`. | `out_of_region`, `stale_handle`. |
| `player_game_mode(player)` | `GAME_MODE_SURVIVAL`, `GAME_MODE_CREATIVE`, `GAME_MODE_ADVENTURE` o `GAME_MODE_SPECTATOR`. | `out_of_region`, `stale_handle`. |
| `player_abilities(player)` | Un `Abilities`: `flags` (1 invulnerable, 2 volando, 4 puede volar, 8 creativo: rompe bloques al instante y no gasta objetos), `fly_speed` y `walk_speed`. | `out_of_region`, `stale_handle`. |
| `player_experience(player)` | Un `ExperienceStatus` con el nivel `level`, la fracción de la barra `progress` y el total guardado `total` (`XpTotal`) al inicio de la llamada. Excluye los cambios pendientes de `player_give_experience`. | `wrong_phase` si no hay una instantánea disponible. `out_of_region`, `stale_handle`. |
| `player_advancement_done(player, id)` | Si el jugador ha completado un progreso como `minecraft:story/root`. Solo devuelve `false` si el progreso existe y está incompleto. | `bad_argument` si el ID no es válido y `not_found` si el progreso no existe. `wrong_phase` si no hay una instantánea disponible. `out_of_region`, `stale_handle`. |
| `player_entity(player)` | La `Entity` del jugador, para `entity_snapshot`. Reaparecer, cambiar de mundo o irse la invalida. | `unsupported` antes de que exista la entidad del jugador. `out_of_region`, `stale_handle`. |
| `player_inventory(player)` | El inventario del jugador, para esta llamada. Consulta [Inventarios](inventories.md). | `out_of_region`, `stale_handle`. |
| `player_selected_slot(player)` | La ranura de la barra rápida seleccionada por el jugador, de `0` a `8` (las mismas ranuras que en `player_inventory`). | `out_of_region`, `stale_handle`. |
| `player_merchant(player)` | Un `Merchant` para el menú de comercio que el jugador tiene abierto: la `entity` del comerciante, la experiencia de comercio (`xp`) y el nivel (`level`) de un aldeano, y `flags` (1 es un aldeano y no un comerciante ambulante; 2 tiene puesto de trabajo). Para un comerciante ambulante, `xp` y `level` valen 0. | `not_found` si no hay ningún menú de comercio abierto. `out_of_region`, `stale_handle`. |

## Cambiar un jugador {#changing-a-player}

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `player_send(player, text, overlay)` | Envía un mensaje del sistema, o una línea sobre la barra rápida cuando `overlay` es true. `text` es un componente de texto NBT, que crea `Text.component`. `tell` la envuelve. | `bad_layout` si `text` no es NBT, `bad_argument` si no es un componente de texto o pasa de 1 MiB. `stale_handle` para un jugador que se está yendo. |
| `player_teleport(player, to)` | Mueve al jugador a una `Location`. Dentro de la región ocurre al momento. Si no, el jugador pasa a la región del destino cuando se cargan sus chunks. Requiere `world_write`. | `bad_argument` si una coordenada, el yaw o el pitch no es finito, si X o Z no está entre -30.000.000 y 30.000.000 (este último excluido), o si Y no está entre -20.000.000 y 20.000.000 (este último excluido). `bad_handle` si `to.world` no es un mundo. `stale_handle` para un mundo que no está cargado. |
| `player_teleport_cost(player, to, levels)` | Encola un teletransporte por `levels` niveles de experiencia. Requiere `world_write`. Con cero funciona como `player_teleport`. Si hay coste, comprueba de nuevo el saldo y cobra solo al llegar. Se permiten cambios de coordenadas en el mundo solicitado. No cobra si se cancela el viaje, se cambia el mundo de destino, el chunk de destino no está cargado o faltan niveles al viajar. | Los errores de `player_teleport`, además de `bad_argument` por coste negativo, `denied` si faltan niveles al solicitar el viaje y `wrong_phase` si no hay una instantánea de la experiencia. |
| `player_set_game_mode(player, mode)` | Cambia el modo de juego, como hace `/gamemode`. Requiere `player_admin`. | `bad_argument` para un modo desconocido. |
| `player_heal(player, amount)` | Cura a un jugador vivo de esta región tras una llamada exitosa, hasta su máximo actual. Requiere `world_write`. El paquete normal de salud notifica el cambio. Se puede llamar desde `item_consumed`. | `bad_argument` si la cantidad es negativa o no es finita. No revive a un jugador muerto. |
| `player_give_experience(player, points)` | Da puntos de experiencia a un jugador vivo de esta región tras una llamada exitosa, como hace `/xp add <jugador> <puntos> points`: se actualizan su nivel, su barra y su total, y se le vuelven a enviar al cliente. Un `points` negativo quita puntos, hasta 0. Requiere `world_write`. | `stale_handle` o `not_found` para un jugador que no está aquí o no tiene entidad. |
| `player_merchant_reset(player)` | Genera ofertas nuevas para el aldeano cuyo menú de comercio tiene abierto el jugador, igual que vanilla genera las primeras ofertas de un aldeano según su profesión y nivel, y se las muestra al jugador con sus precios. Se aplica cuando la llamada termina, si el menú sigue abierto. Necesita `world_write`. Qué aldeanos se pueden reiniciar lo decide el plugin: lee antes `player_merchant`. | `not_found` si no hay ningún menú de comercio abierto. `bad_argument` para el de un comerciante ambulante. |
| `player_set_abilities(player, abilities)` | Cambia las habilidades y las envía al cliente. Requiere `player_admin`. | `bad_argument` para flags por encima de 15, volar sin poder volar o una velocidad fuera de 0 a 1. |
| `player_kick(player, reason)` | Desconecta al jugador con un motivo. | `unsupported`. |
| `player_transfer(player, server, port)` | Envía al jugador a otro servidor, como hace `/transfer`. El envío queda en cola: cuando vuelve el manejador o callback que hizo la llamada, `"player_transfer"` se dispara como con `/transfer`, y una cancelación descarta el envío. Quien llama ve el resultado en su propio manejador de `"player_transfer"`. Requiere `player_admin`. | `bad_argument` si `server` está vacío o pasa de 32767 bytes, o si el puerto no está entre 1 y 65535. `denied` dentro de un manejador de `"player_transfer"`. `stale_handle` para un jugador que se está yendo. |
| `player_connection(player)` | La conexión del jugador, para [payloads personalizados y paquetes sin procesar](raw-packets.md). En los handlers de `player_login` y `configuration_start`, también la del jugador del evento, que aún no está conectado. | `stale_handle` para un jugador que no está conectado o se está yendo. |

Aún no están en el host: `player_kick`. Devuelve `unsupported`.

## Bloqueos de jugadores {#player-bans}

En comandos globales y callbacks programados, `moderation` permite usar `player_ban_create` para bloquear a un jugador por UUID. Tras vencer un bloqueo temporal, el primer intento de conexión pasa a las demás comprobaciones de acceso. Usa `player_ban_read` para consultar el bloqueo activo y `player_ban_pardon` con su identificador de entrada para retirarlo solo si sigue siendo el mismo.

## Equipos, prefijos y niveles de operador {#teams-prefixes-and-operator-levels}

Funcionan en una región o en la instancia global, con cualquier jugador conectado.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `team_create(team)` | Crea un equipo del marcador, que se guarda con el mundo, si no existe. Requiere `world_write`. | `bad_argument` salvo que el nombre tenga de 1 a 16 letras ASCII, dígitos, puntos, guiones bajos o guiones. |
| `team_remove(team)` | Elimina un equipo y sus membresías. Requiere `world_write`. | `bad_argument` para un nombre no válido. |
| `team_format(team, color, prefix, suffix)` | Fija el color de un equipo (de 0 a 15, o -1 para restablecerlo) y el marcado antes y después de los nombres de sus miembros. Las demás opciones del equipo se mantienen. Un equipo inexistente se ignora. Requiere `world_write`. | `bad_argument` para un nombre no válido, un color fuera de rango o un prefijo o sufijo de más de 256 bytes. |
| `player_set_team(player, team)` | Pasa al jugador a un equipo, o lo saca de su equipo con `""`. Un equipo inexistente se ignora. Requiere `world_write`. | `bad_argument` para un nombre no válido. `stale_handle` para un jugador que no está conectado. |
| `player_set_prefix(player, prefix)` | Muestra marcado antes del nombre del jugador en el chat, en la lista de jugadores y en una etiqueta sobre su cabeza, hasta que se borra con `""`. No cambia los equipos ni el chat firmado. Requiere `virtual`. | `bad_argument` por encima de 256 bytes. `stale_handle`. |

Usa `player_prefix(player)` para leer el prefijo efectivo de plugins del jugador como componente de texto NBT. La instantánea no incluye los equipos del marcador ni los cambios en cola. Para un prefijo temporal como `[AFK]`, usa `player_set_prefix_layer(player, prefix)` con `virtual`. La capa más nueva va antes que las anteriores y el prefijo base. Actualizarla conserva su posición; `""` borra solo tu capa. Las capas se quitan al desconectarse el jugador, al descargar el plugin o tras una recarga correcta.
| `player_set_op_level(player, level)` | Da al jugador un nivel de operador de 0 a 4 hasta que se borra, se desconecta o el plugin se descarga. `ops.json` no cambia. Requiere `session_op`. | `bad_argument` fuera de 0 a 4. `stale_handle`. |
| `player_clear_op_level(player)` | Quita el nivel de operador del plugin y vuelve al guardado del jugador. Requiere `session_op`. | `stale_handle`. |

`session_op` nunca se concede al solicitarla, ni siquiera a un plugin de confianza. La concede el operador en `plugins/capabilities.toml`.

## Títulos, alimento y libros

Con la ABI 1.1, `player_send_title` envía los tiempos en ticks, el subtítulo y el título. Usa componentes de texto NBT; los bytes vacíos dejan esa línea sin cambios. `player_clear_title` borra ambas líneas y puede restablecer los tiempos.

`player_food` devuelve el alimento (0 a 20) y la saturación (0 hasta el nivel de alimento), incluidos los cambios de la llamada actual. `player_set_food` requiere `world_write`, sincroniza el cliente y no cambia el agotamiento.

Con `virtual`, `player_open_book` abre un libro escrito codificado como un objeto NBT sin cambiar el inventario. El cliente no notifica el cambio de página ni el cierre. Usa un [diálogo](virtual-objects.md) si necesitas confirmar una acción.

## Aspectos temporales

Usa `player_skin` para leer la textura visible en la última instantánea y `player_set_skin` para cambiarla temporalmente. Puede que el jugador tenga que reaparecer o cambiar de dimensión para ver el cambio. `player_reset_skin` solo quita la capa de tu plugin.

Referencia (en inglés): [jugador](../../../../../docs/plugins/api/player.md).
