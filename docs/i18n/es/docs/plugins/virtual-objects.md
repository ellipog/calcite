---
title: Objetos virtuales
description: Objetos que solo existen en paquetes, como hologramas, barras de jefe y bloques falsos, que se muestran a los jugadores que elige un plugin.
---

# Objetos virtuales

Un objeto virtual solo existe en los paquetes que se envían a algunos jugadores: bloques que se muestran en lugar de los reales, entidades, texto flotante, barras de jefe, etc. El servidor no guarda ningún bloque ni entidad para él, y solo lo ven los jugadores a los que se muestra.

Funcionan los bloques y entidades falsos, hologramas, barras de jefe, barras laterales, equipos, entradas de lista, diálogos, cámaras y bordes por jugador. Consulta la tabla de [tipos](#kinds). Comprueba `has_feature(FEATURE_VIRTUAL)` antes de depender de cualquiera.

## Llamadas {#calls}

Un objeto se crea oculto, se muestra a los jugadores de uno en uno y se destruye para todos a la vez. Las llamadas requieren la capacidad `virtual`, que se concede al solicitarla.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `virtual_create(kind, spec)` | Crea un objeto de un tipo `VIRTUAL_KIND_*` a partir de un compuesto NBT, aún sin mostrar a nadie. En una región o en la instancia global. | `unsupported` para un tipo que no está hecho, `bad_layout` si `spec` no se decodifica, `bad_argument` si incumple las reglas del tipo, `denied` pasados los 4096 objetos del plugin o los 128 MiB que comparten los objetos de todos los plugins, `not_found` para un mundo que el servidor no tiene, `wrong_phase` en una llamada `mob_ai`. |
| `virtual_update(object, spec)` | Cambia los campos que da `spec` y vuelve a enviar el objeto a los jugadores que lo ven. En una región o en la instancia global. | `bad_layout`, `bad_argument`, `not_found` para un mundo que el servidor no tiene, `denied` pasado el límite de un jugador o los 128 MiB que comparten los objetos de todos los plugins. |
| `virtual_show(object, player)` | Muestra el objeto a un jugador de la región que llama. Mostrarlo otra vez no hace nada. | `stale_handle` si el jugador se fue, `out_of_region` para un jugador de otra región, `denied` pasado su límite o los 128 MiB que comparten los objetos de todos los plugins, o para un diálogo que está viendo otro jugador. |
| `virtual_hide(object, player)` | Oculta el objeto a un jugador de la región que llama. Ocultarlo otra vez no hace nada. | `stale_handle` si el jugador se fue, `out_of_region` para un jugador de otra región. |
| `virtual_destroy(object)` | Quita el objeto a todos los jugadores que lo ven. En una región o en la instancia global. | |

Todas las llamadas fallan además con `bad_handle` para un handle que no es uno de los objetos del plugin, y con `stale_handle` para uno ya destruido.

Una llamada al plugin (un manejador, una tarea o un comando) puede hacer como mucho 16384 cambios en sus objetos, y entre todos pueden tocar como mucho 1048576 bloques falsos: los bloques de un spec cuentan una vez, y otra más por cada jugador al que se envían al mostrar, ocultar, cambiar o destruir un objeto. Un cambio que pase cualquiera de los dos límites falla con `denied`, salvo el primer cambio de una llamada, que se hace toque los bloques que toque, así que un objeto mostrado a muchos jugadores siempre se puede cambiar o destruir.

Los objetos de todos los plugins comparten un total de 128 MiB, así que los objetos de un plugin pueden dejar sin sitio a los de otro. Un objeto cuenta lo que de él lleva un reinicio en caliente: 16 bytes por cada bloque falso, los campos de una entidad falsa o un holograma (los mismos bytes que cuenta su límite de 256 KiB), los campos de una barra de jefe, un marcador, una entrada de lista o un diálogo, 64 bytes por un borde, 16 bytes por cada jugador al que se muestra, y 32 bytes más los nombres de su mundo y su plugin. Una creación, una muestra o una actualización que haga ocupar más a un objeto falla con `denied` si pasa el total, y el servidor registra un aviso que nombra al plugin, como mucho una vez por minuto para cada plugin. Destruir u ocultar un objeto, o una actualización que lo haga ocupar menos, devuelve el sitio.

Los cambios de una llamada surten efecto cuando vuelve, y se envían a los jugadores al final del tick. Las llamadas posteriores de la misma invocación ya los ven, así que un objeto se puede crear, mostrar y destruir en un solo comando. Si la invocación falla, no queda ninguno de sus cambios.

## Tipos {#kinds}

| Tipo | Es |
| --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | [Bloques](#fake-blocks) que se muestran en lugar de los reales. |
| `VIRTUAL_KIND_FAKE_ENTITY` | Una [entidad](#fake-entities-and-holograms), incluidas las entidades de visualización y los [jugadores falsos](#fake-players). |
| `VIRTUAL_KIND_HOLOGRAM` | [Líneas de texto](#fake-entities-and-holograms) flotando en una posición. |
| `VIRTUAL_KIND_BOSS_BAR` | Una [barra de jefe](#virtual-hud). |
| `VIRTUAL_KIND_SCOREBOARD` | Una [barra lateral, un equipo o puntuaciones](#virtual-hud) en la lista de jugadores o debajo de los nombres. |
| `VIRTUAL_KIND_TAB_LIST` | Una entrada de la [lista de jugadores](#virtual-hud), su encabezado y pie, o jugadores ocultos. |
| `VIRTUAL_KIND_DIALOG` | Una pantalla de [diálogo](#dialogs). |
| `VIRTUAL_KIND_CAMERA` | Una posición de [cámara](#camera-and-border) desde la que ve el jugador. |
| `VIRTUAL_KIND_WORLD_BORDER` | Un [borde del mundo](#camera-and-border) que solo ve ese jugador. |

## Diálogos {#dialogs}

Crea un diálogo con `calcite.kit.Dialog.notice`, `Dialog.confirmation` o un `Dialog` con hasta ocho botones. Pasa `dialog.spec()` a `virtual_create(VIRTUAL_KIND_DIALOG, ...)` y llama a `virtual_show` para un jugador. Usa `virtual_hide` antes de mostrar el mismo objeto a otro jugador. La actualización reemplaza toda la especificación.

El título y todas las etiquetas son de 1 a 1024 bytes de texto plano. `kind` es `notice` (un botón), `confirmation` (dos) o `multi_action`.

Un diálogo tiene hasta 16 campos, que se muestran en el orden en que los añades:

| Método | Campo | En la respuesta |
| --- | --- | --- |
| `text(name, label, max_length: 32, lines: 1, initial: "")` | Un cuadro de texto. | Su texto, en `fields`. |
| `checkbox(name, label, initial: false)` | Una casilla. | Si está marcada, en `flags`. |
| `choice(name, label, options, initial: "")` | Un botón que alterna entre hasta 64 opciones. `options` asocia el ID de cada opción con su etiqueta. Empieza en `initial` o en la primera opción. | El ID elegido, en `fields`. |
| `number(name, label, start, end, step: 0.0, initial: none)` | Un control deslizante de `start` a `end`. Empieza en `initial` o en `start`, y con `step` solo se detiene en pasos enteros desde ahí. | Su número, en `numbers`. |

Los nombres y los ID son de 1 a 32 letras minúsculas, dígitos y `_`, y dos campos no pueden tener el mismo nombre. Un cuadro de texto tiene hasta 64 líneas, y los cuadros de texto de un diálogo admiten hasta 8192 caracteres en total. En un cuadro de varias líneas, el texto que pasa a la línea siguiente también cuenta, a unos 32 caracteres por línea, y un texto `initial` que necesita más líneas de las que hay lo deja vacío. `fields` es una forma más corta de añadir hasta ocho cuadros de texto de 32 caracteres: asocia cada nombre con su etiqueta, y van antes que los demás campos.

El `start` de un control deslizante es menor que su `end`, `initial` está entre ambos y `step` no supera la distancia entre ellos. El control solo se detiene en `end` si está a un número entero de pasos.

`paragraph(text)` e `item(stack, description: "", tooltip: true, decorations: true)` añaden hasta 16 textos y objetos debajo del mensaje. `stack` es lo que devuelve `item_make`, `description` se muestra al lado y `decorations` es la cantidad y la barra de durabilidad.

Un plugin que escribe por sí mismo el NBT de la especificación usa `inputs`, una lista de compuestos con `kind` (`text`, `checkbox`, `choice` o `number`), `name`, `label` y los argumentos de arriba con los mismos nombres, donde `options` es una lista de `{id, label}`. `body` es una lista de `{text}` y `{item, description, tooltip, decorations}`. `max_length` y `lines` son int, los valores de un control deslizante float, y lo que está activado o no, byte. Un servidor anterior a `inputs` y `body` devuelve `bad_argument` para una especificación que tenga cualquiera de los dos. Todos los servidores cuyo `abi_version` es 1.18 o posterior aceptan ambos.

Añade el manejador `@on_dialog fn answered(ctx: GlobalCtx, answer: DialogAnswer) ! AbiError` e incluye su parte en `@plugin`. La respuesta contiene el objeto, el jugador, el índice del botón desde cero y los valores por nombre de campo. Los valores vienen del cliente, así que no te fíes de su texto: puede tener caracteres que nadie puede escribir en el cuadro, como `§`. Una respuesta que el diálogo no puede haber dado, por ejemplo con una opción que no tiene o un texto demasiado largo, nunca llega al plugin. Un diálogo nuevo reemplaza al anterior y cada presentación admite como máximo una respuesta. La recarga invalida el diálogo anterior y los diálogos no sobreviven al reinicio en caliente.

`/nick` pide un apodo y lo muestra delante del nombre del jugador:

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx, VIRTUAL_KIND_DIALOG}
import calcite.attrs.{command, on_dialog, permission, plugin}
import calcite.kit.{Dialog, DialogAnswer, Source, Text}

@plugin(id: "nick", name: "Nicknames", version: "0.1.0")
pub struct Nicknames {
    use_nick: UseNick
    nick: Nick
    answered: Answered
}

@permission("nick.use")
pub struct UseNick {}

@command("nick", requires: "nick.use")
pub fn nick(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    var ask = Dialog { title: "Nickname", buttons: ["Save", "Cancel"] }
    ask.fields.insert("nickname", "What should people call you?")
    try ctx.virtual_show(try ctx.virtual_create(VIRTUAL_KIND_DIALOG, ask.spec()), player)
}

@on_dialog
pub fn answered(ctx: GlobalCtx, answer: DialogAnswer) ! AbiError {
    try ctx.virtual_destroy(answer.object)
    if answer.button != 0 { return }
    let given = if let text = answer.fields.find("nickname") { text.copy() } else { String() }
    // The text comes from the client, so nothing but letters gets into the markup.
    var clean = String()
    for b in given.to_bytes() {
        if (b >= 65 and b <= 90) or (b >= 97 and b <= 122) { clean.push_str(String.from_utf8([b]) ?? String()) }
    }
    try ctx.player_set_prefix(answer.player, if clean.is_empty() { String() } else { "[{clean}] " })
}
```

Este formulario pide un color y un número:

```calx
var form = Dialog { title: "Order wool", buttons: ["Order", "Cancel"] }
let wool = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:white_wool")
try form.item(try ctx.item_make(wool, 1, []), description: "Sheared today")
var colours = LinkedMap<String, String>()
colours.insert("white", "White")
colours.insert("red", "Red")
form.choice("colour", "Colour", colours)
form.number("count", "How many", 1.0, 64.0, step: 1.0)
form.checkbox("gift", "Wrap it")
```

### Diálogos en la pantalla de pausa {#pause-screen-dialogs}

`pause_dialog_set(dialog)` pone en la pantalla de Esc de los jugadores un botón que abre un diálogo de tu plugin, y `dialog_show(player, dialog)` le muestra uno a un jugador al momento. Las dos reciben el diálogo como está en un paquete de datos, en NBT, y necesitan `virtual`. El cliente hace por sí solo lo que dicen los botones, como ejecutar un comando en nombre del jugador, así que no se llama a ningún manejador `@on_dialog`.

- `pause_dialog_set` vale para los jugadores que entren a partir de entonces. Llámala en `"server_started"`, antes de que nadie pueda entrar, y en `@on_reload`, ya que una recarga en vivo quita el diálogo. Uno vacío también lo quita.
- El texto del botón es el `external_title` del diálogo. Su `title` va encima del diálogo.
- Las dos devuelven `bad_argument` para un diálogo que vanilla no puede leer. `pause_dialog_set` devuelve `wrong_phase` mientras el servidor arranca.

El [ejemplo Servers](../../plugins/samples/README.md#servers) usa las dos.

## Cámara y borde {#camera-and-border}

La cámara recibe `world`, `pos` (tres doubles) y `rotation` opcional (giro e inclinación, dos floats). Funciona en el mundo del jugador, dentro del alcance y en un chunk ya enviado. El borde admite `center` (dos doubles), `size` (double), `warning_blocks` y `warning_time` (enteros no negativos, tiempo en segundos). Por defecto usa los valores de vanilla. Gana el identificador más alto; al ocultarlo se restaura la vista anterior o la del juego. El borde real no cambia.

## Interfaz virtual {#virtual-hud}

Las vistas solo llegan a sus destinatarios. Salir elimina la vista del jugador y recargar el plugin elimina sus objetos. Si coinciden barras laterales o miembros de equipo, prevalece el identificador mayor. Al quitarlo reaparece la siguiente vista o el marcador del mundo.

Los textos aceptan cadenas o componentes. Una actualización puede omitir campos sin cambios, pero no cambiar el modo del marcador.

- `VIRTUAL_KIND_BOSS_BAR`: Requiere `title`. `progress` es un flotante de 0 a 1 (predeterminado 1). Los enteros `color`, `overlay` y `flags` valen 0 por defecto y admiten de 0 a 6, de 0 a 4 y de 0 a 7, respectivamente.
- `VIRTUAL_KIND_SCOREBOARD`: `mode: sidebar` (predeterminado) acepta `title` y hasta 15 `lines` de texto. `mode: team` acepta `title`, `prefix` y `suffix` opcionales, el entero `color` (-1 sin color, o de 0 a 15) y hasta 64 nombres distintos en `members` (40 bytes cada uno). `mode: list` y `mode: below_name` aceptan `title` y un compuesto `scores` con hasta 64 nombres (hasta 40 bytes cada uno) asociados a enteros NBT. En cada ranura gana el identificador más alto. Al retirarlo se restaura la siguiente superposición o el objetivo actual del mundo.
- Al crear una entrada (`mode: entry`) de `VIRTUAL_KIND_TAB_LIST` se requiere `label`. Los enteros `latency` (milisegundos) y `order` no pueden ser negativos y valen 0 por defecto. Las entradas con un `order` mayor van primero. `mode: header_footer` acepta `header` y `footer`. Gana el identificador más alto. Al retirarlo se restaura la siguiente superposición o se borran ambos campos.

`mode: sidebar` también admite hasta 15 `entries` en lugar de `lines`. Cada compuesto incluye un `label` de texto, un `score` entero NBT (puede ser negativo) y un `number_format` opcional: `{mode:"blank"}` oculta el número, `{mode:"styled",style:{bold:1b}}` le da estilo y `{mode:"fixed",text:"Points"}` lo sustituye por texto. Sin formato se muestra el entero sin estilo. Una actualización que define `entries` sustituye a `lines`, y viceversa.

`mode: team` también admite `name_tag_visibility` (`always`, `never`, `hideForOtherTeams`, `hideForOwnTeam`), `collision_rule` (`always`, `never`, `pushOtherTeams`, `pushOwnTeam`) y los booleanos de tipo byte NBT `friendly_fire` y `see_friendly_invisibles` (`0b` o `1b`). Los valores predeterminados son `always` para las reglas y `0b` para ambos indicadores. Solo se envían al espectador y no cambian las colisiones ni el combate en el servidor.

Con el permiso `virtual`, usa `calcite.boss_bars` para mostrar una barra de jefe a los jugadores que elijas. Indica el título con `BossBar.named` o asigna un componente de texto a `title`. Por defecto la barra está llena, es rosa y no tiene divisiones ni efectos activos.

```calx
import calcite.{AbiError, Player, RegionCtx, VIRTUAL_KIND_BOSS_BAR, VirtualObject}
import calcite.boss_bars.{BarColor, BarFlags, BarOverlay, BossBar}

pub fn charge(ctx: RegionCtx, player: Player) -> VirtualObject ! AbiError {
    var bar = BossBar.named("Charge")
    bar.color = some(BarColor.Blue)
    bar.overlay = some(BarOverlay.Notched10)
    bar.flags = some(BarFlags { darken_screen: true })
    let handle = try ctx.virtual_create(VIRTUAL_KIND_BOSS_BAR, try bar.spec())
    try ctx.virtual_show(handle, player)
    return handle
}

pub fn halfway(ctx: RegionCtx, handle: VirtualObject) ! AbiError {
    let patch = BossBar { progress: some(0.5f32) }
    try ctx.virtual_update(handle, try patch.spec())
}
```

Al actualizar se conservan los campos omitidos. `progress` debe ser un número finito entre 0 y 1, ambos incluidos. Al indicar `flags` se sustituyen a la vez `darken_screen`, `play_music` y `create_fog`. Usa `some(BarFlags {})` para desactivar los tres efectos. `virtual_hide` oculta la barra a un jugador y `virtual_destroy` la elimina para todos.

Usa `calcite.scoreboards` para crear un marcador. Elige `Sidebar.plain` para líneas sencillas o `SidebarRows.Entries` para dar a cada entrada su propia puntuación y formato numérico. Usa `ScoreView` con `ScoreSlot.PlayerList` o `ScoreSlot.BelowName` para mostrar puntuaciones junto a los nombres de los jugadores.

Para crear un equipo, empieza con `var team = TeamView.named("Blue")` y asigna `team.members = some(["Alex"])`. Pasa `VIRTUAL_KIND_SCOREBOARD` y `try team.spec()` a `virtual_create`. Muestra el equipo a un jugador con `virtual_show`. Para ocultar las etiquetas de nombre, define `let patch = TeamView { name_tag_visibility: some(NameTagVisibility.Never) }` y pasa el identificador y `try patch.spec()` a `virtual_update`. Si omites `members`, Alex sigue en el equipo. Con `members: some(List<String>())` se eliminan todos los miembros del equipo virtual.

Con el permiso `virtual`, usa `calcite.tab_list` para personalizar la lista que ve un jugador. Crea un objeto por modo con `VIRTUAL_KIND_TAB_LIST` y `.spec()`. Usa `TabEntry` para una entrada, `TabHeader` para el encabezado y el pie, y `HiddenPlayers` para los jugadores que quieras ocultar. Al actualizar un objeto debes conservar su modo.

```calx
import calcite.{AbiError, Player, RegionCtx, Uuid, VIRTUAL_KIND_TAB_LIST, VirtualObject}
import calcite.tab_list.{HiddenPlayers, TabEntry, TabHeader}
import std.nbt.{Tag}

pub fn show_tab_entry(ctx: RegionCtx, viewer: Player) -> VirtualObject ! AbiError {
    var entry = TabEntry.named("Blue team")
    entry.latency = some(35)
    entry.order = some(2)
    let handle = try ctx.virtual_create(VIRTUAL_KIND_TAB_LIST, try entry.spec())
    try ctx.virtual_show(handle, viewer)
    return handle
}

pub fn clear_tab_footer(ctx: RegionCtx, handle: VirtualObject) ! AbiError {
    let patch = TabHeader { footer: some(Tag.String("")) }
    try ctx.virtual_update(handle, try patch.spec())
}

pub fn set_hidden_players(ctx: RegionCtx, handle: VirtualObject, players: own List<Uuid>) ! AbiError {
    let hidden = HiddenPlayers { players: players }
    try ctx.virtual_update(handle, try hidden.spec())
}
```

Pasa a `clear_tab_footer` el identificador de un objeto `TabHeader`. Si omites `header`, el encabezado se conserva. Asigna `some(Tag.String(""))` al campo que quieras borrar. Pasa a `set_hidden_players` el identificador de un objeto `HiddenPlayers` y hasta 64 valores `calcite.Uuid` distintos (`most` y `least`). Cada actualización reemplaza la lista. Una lista vacía vuelve a mostrar a los jugadores que solo ocultaba este objeto. `hidden.spec()` codifica cada UUID como una cadena.

`mode: hidden_players` recibe `players`, una lista de hasta 64 UUID distintos de jugadores como cadenas. Cada UUID queda fuera de la lista para ese espectador mientras algún objeto mostrado lo oculte, incluso si el jugador vuelve a entrar. No se elimina el perfil ni se cambia la entidad o su aspecto. La entrada vuelve al ocultar o destruir el último objeto que la oculta o al recargar su plugin. Un reinicio en caliente conserva las ocultaciones de los plugins que se cargan y restaura las entradas ocultas solo por plugins que no se cargaron.

## Bloques falsos {#fake-blocks}

Un objeto de bloques falsos es un conjunto de estados de bloque en un mundo:

| Campo | Tipo | Es |
| --- | --- | --- |
| `world` | String | El mundo, como `"overworld"` o `"minecraft:the_nether"`. Obligatorio al crear. |
| `blocks` | Lista de compuestos | Cada uno con un `pos`, un `IntArray` de x, y y z, y un `state`, un `Int` con el ID del estado de bloque. |

Una actualización puede dar cualquiera de los dos campos, y conserva el que no da. No se permiten otros campos, una posición puede aparecer una sola vez y un estado debe ser uno que tenga el servidor. Un objeto tiene como mucho 4096 bloques, un spec como mucho 256 KiB, y cada jugador ve como mucho 65536 bloques falsos entre los objetos de todos los plugins.

```calx
import calcite.{AbiError, RegionCtx, VIRTUAL_KIND_FAKE_BLOCK, VirtualObject}
import calcite.kit.{Source, to_bytes}
import std.nbt.{Tag}

// Shows the player who ran the command a row of `state` blocks only they see.
fn row_for(ctx: RegionCtx, src: Source, x: i32, y: i32, z: i32, state: i32) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var blocks = List<Tag>()
    for i in 0..5 {
        var b = LinkedMap<String, Tag>()
        b.insert(String("pos"), Tag.IntArray([x + i, y, z]))
        b.insert(String("state"), Tag.Int(state))
        blocks.push(Tag.Compound(b))
    }
    var spec = LinkedMap<String, Tag>()
    spec.insert(String("world"), Tag.String(String("overworld")))
    spec.insert(String("blocks"), Tag.List(blocks))
    let o = try ctx.virtual_create(VIRTUAL_KIND_FAKE_BLOCK, to_bytes(Tag.Compound(spec)))
    try ctx.virtual_show(o, player)
    return o
}
```

Cuando dos objetos mostrados a un jugador cubren la misma posición, gana el último creado. Ocultarlo o destruirlo vuelve a mostrar el otro, o el bloque real si no queda ninguno.

Solo el cliente ve un bloque falso. El servidor sigue usando el real para todo lo que decide:

- La luz viene del bloque real. El cliente ilumina el falso como cualquier bloque que recibe.
- El cliente choca con el bloque falso y el servidor no. Un jugador de pie sobre un suelo falso encima de aire está flotando para el servidor, que lo expulsa por volar tras 80 ticks, como haría con un jugador sobre un bloque que solo tiene su cliente. Cuando el cliente dice que está en el suelo sin nada debajo, el servidor vuelve a enviar los bloques bajo el jugador, y estos muestran el suelo falso.
- Un bloque falso oculta la entidad de bloque del bloque real: sus datos no se envían mientras se muestra el bloque falso, y se vuelven a enviar cuando se oculta. Un cofre o cartel falso no tiene entidad de bloque, así que se ve vacío o en blanco.

## Entidades falsas y hologramas {#fake-entities-and-holograms}

Un objeto de entidad falsa es una entidad de cualquier tipo que se pueda enviar a un cliente, salvo un dragón del End. Un holograma es una entidad de visualización de texto que mira a quien la observa, con su texto hecho de líneas.

| Campo | Tipo | Es |
| --- | --- | --- |
| `world` | String | El mundo. Obligatorio al crear. |
| `pos` | Lista de 3 doubles | Dónde está: x, y y z. Obligatorio al crear. |
| `rotation` | Lista de 2 floats | Su giro horizontal y vertical, en grados. 0 y 0 si no se da. |
| `range` | Int | Desde cuántos bloques de distancia en horizontal lo ve un jugador, de 1 hasta el alcance propio de su tipo, que es también el valor por defecto. |
| `type` | String | Solo entidad falsa. Su tipo de entidad, como `"zombie"` o `"minecraft:block_display"`. Obligatorio al crear. |
| `data` | Int | Solo entidad falsa. El dato del paquete de aparición, como el ID de estado de un bloque que cae, que cada cliente recibe con el número que ese cliente da a ese estado, como con un bloque que cae real. 0 si no se da. |
| `invisible` | Byte | Solo entidad falsa. 1 para invisible, 0 si no. |
| `pose` | String | Solo entidad falsa. Su postura, por su nombre en minúsculas, como `"crouching"` o `"sleeping"`. |
| `name` | String | Solo [jugador falso](#fake-players). Su nombre, de 1 a 16 caracteres. Un jugador falso debe tener uno. |
| `skin` | Compuesto | Solo [jugador falso](#fake-players). Su aspecto, tal como lo da `player_skin`. Uno vacío es el aspecto predeterminado, que también se usa si no se da. |
| `equipment` | Compuesto | Solo entidad falsa, de un tipo vivo. Los stacks que sostiene y lleva puestos, tal como los da `item_make`, por ranura: `mainhand`, `offhand`, `head`, `chest`, `legs`, `feet`, `body` y `saddle`. Un compuesto vacío vacía su ranura. Necesita la API 1.65. |
| `look_range` | Int | Solo entidad falsa, de un tipo vivo. A cuántos bloques puede estar un jugador para que lo mire, de 0 a 64. Cada jugador ve que lo mira a él, y los que están más lejos la ven orientada según su `rotation`. Si no se da es 0, es decir, nunca. Necesita la API 1.65. |
| `lines` | Lista | Solo holograma. Cada línea es un string o un componente de texto, como mucho 256. |
| `nbt` | Compuesto | Valores tal como los tienen los datos guardados de la entidad, de la lista de abajo. |

`nbt` puede dar `CustomName`, `CustomNameVisible`, `Silent`, `NoGravity`, `Glowing` y `TicksFrozen` para cualquier tipo. Una entidad de visualización de bloque, objeto o texto puede dar además sus campos de visualización (`transformation`, `billboard`, `brightness`, `view_range`, `shadow_radius`, `shadow_strength`, `width`, `height`, `glow_color_override`, `interpolation_duration`, `start_interpolation`, `teleport_duration`) y los suyos propios: `block_state`; `item` e `item_display`; o `text`, `line_width`, `text_opacity`, `background`, `shadow`, `see_through`, `default_background` y `alignment`. Una interacción puede dar `width`, `height` y `response`. Un valor se lee como lo lee la carga propia de la entidad, así que uno que no puede leer se queda con su valor por defecto. El texto de un holograma sale de sus `lines`, no de `nbt`.

Una actualización puede dar cualquiera de estos campos y conserva el resto. Los valores de `nbt` se añaden a los dados antes. Un `type` nuevo toma el alcance de ese tipo salvo que se dé `range`, y conserva solo los valores de `nbt` que puede tener cualquier tipo. También se pierden el `name` y el `skin` de un jugador falso, el `equipment` y el `look_range`. En una actualización, `equipment` cambia solo las ranuras que da. Cada jugador ve como mucho 4096 entidades falsas entre los objetos de todos los plugins. Los campos de un objeto, con sus líneas y los valores de `nbt` de todas sus actualizaciones, ocupan como mucho 256 KiB, sus cadenas como mucho 65535 bytes cada una en Modified UTF-8, y sus listas y compuestos como mucho 512 niveles de profundidad tal como los lleva un reinicio en caliente, donde una línea está cuatro niveles dentro y un valor de `nbt` dos. Cuentan para los 1048576 bloques falsos de una invocación como uno, más uno por cada 16 bytes. Una actualización que solo da `pos`, `rotation` o ambos cuenta como uno, más uno por cada jugador al que se muestra, así que omite los demás campos al mover una entidad. Las entidades falsas y los hologramas de un plugin ocupan como mucho 32 MiB en total, y una creación o actualización que lo pase da `denied`.

Una actualización también puede dar `animation`, que una entidad falsa de un tipo vivo hace una vez: `swing_main_hand`, `swing_off_hand` o `hurt`. La mano se mueve como corresponde al objeto que sostiene, y `hurt` no suena. Solo la ven los jugadores que tienen la entidad dentro del alcance en ese momento, y no se guarda nada de ella. Dala sola o con `pos` y `rotation`, que juntos no cuentan más que un movimiento. Necesita la API 1.65.

```calx
import calcite.{AbiError, RegionCtx, VIRTUAL_KIND_HOLOGRAM, VirtualObject}
import calcite.kit.{Source, to_bytes}
import std.nbt.{Tag}

// Shows the player who ran the command two lines of text only they see.
fn sign_for(ctx: RegionCtx, src: Source, x: f64, y: f64, z: f64) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var spec = LinkedMap<String, Tag>()
    spec.insert(String("world"), Tag.String(String("overworld")))
    spec.insert(String("pos"), Tag.List([Tag.Double(x), Tag.Double(y), Tag.Double(z)]))
    spec.insert(String("lines"), Tag.List([Tag.String(String("Welcome")), Tag.String(String("to the shop"))]))
    let o = try ctx.virtual_create(VIRTUAL_KIND_HOLOGRAM, to_bytes(Tag.Compound(spec)))
    try ctx.virtual_show(o, player)
    return o
}
```

A un jugador se le envía una entidad falsa que se le muestra en cuanto está en un chunk que tiene su cliente y a no más distancia en horizontal que su alcance o la distancia de visión del jugador, la que sea menor, como con una entidad real. Se quita cuando sale de ahí y se vuelve a enviar cuando vuelve. Un movimiento o un cambio de sus valores se envía como tal, y un cambio de tipo, mundo, nombre o aspecto la quita y la vuelve a enviar.

Solo el cliente ve una entidad falsa. No se mueve, no cae ni hace sonidos por sí misma. Su ID de red es negativo, así que nunca toma ni comparte uno con una entidad real. Si un paquete crudo de un plugin hace aparecer en un cliente una entidad real con el ID de una entidad falsa, la falsa pasa a otro ID en ese cliente.

Suscríbete a `virtual_interact` para recibir los ataques y usos sobre tus propias entidades falsas que se hayan mostrado al jugador. El evento incluye al jugador, el identificador del objeto virtual y la acción. Si es un uso, también indica la mano, el punto de impacto relativo a la entidad y si el jugador mantenía pulsada la tecla de agacharse. Estos tres valores vienen del cliente. No se ejecuta ninguna acción de vanilla y se ignoran los clics sobre entidades falsas retiradas al recargar un plugin.

## Jugadores falsos {#fake-players}

Una entidad falsa de tipo `player` es un jugador falso, por ejemplo un tendero. Necesita la API 1.65. Un servidor más antiguo responde con `bad_argument`.

`calcite.kit.FakeEntity` construye la especificación. Para una actualización, empieza con uno vacío y dale solo lo que cambia.

```calx
import calcite.{AbiError, REGISTRY_ITEM, RegionCtx, VIRTUAL_KIND_FAKE_ENTITY, VirtualObject}
import calcite.kit.{FakeEntity, Source}

// Shows the player who ran the command a guard only they see, with their own skin and a sword.
fn guard_for(ctx: RegionCtx, src: Source, x: f64, y: f64, z: f64) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var guard = FakeEntity.player("Guard")
    guard.place(x, y, z, "overworld")
    guard.look(16)
    try guard.skin(try ctx.player_skin(player))
    let sword = try ctx.item_make(try ctx.id_resolve(REGISTRY_ITEM, "minecraft:iron_sword"), 1, [])
    try guard.wear("mainhand", sword)
    let o = try ctx.virtual_create(VIRTUAL_KIND_FAKE_ENTITY, guard.bytes())
    try ctx.virtual_show(o, player)
    return o
}

// Has the guard step to a place and swing its sword.
fn strike(ctx: RegionCtx, guard: VirtualObject, x: f64, y: f64, z: f64) ! AbiError {
    var step = FakeEntity {}
    step.place(x, y, z)
    step.animate("swing_main_hand")
    try ctx.virtual_update(guard, step.bytes())
}
```

Funciona como cualquier otra entidad falsa, también con los clics. No aparece en la lista de jugadores y el servidor no lo cuenta como jugador. Aun así, el cliente sugiere su nombre al escribir en el chat.

El texto sobre su cabeza es su `name`, no `CustomName`. Para darle color, ocultarlo o añadirle algo, crea un [equipo](#virtual-hud) con el nombre en `members` y muéstralo a los mismos jugadores. Un jugador falso con el mismo nombre que uno real comparte su equipo, así que el prefijo o el color de uno se ve también en el otro.

Los clientes solo muestran un aspecto firmado por Mojang, así que da también su `signature`. Sin ella muestran el aspecto predeterminado.

## Mostrar algo una sola vez {#showing-something-once}

Seis llamadas cambian lo que ve un solo jugador y no dejan nada que ocultar o destruir después. El mundo, la entidad y lo que ven los demás siguen como están. También requieren la capacidad `virtual`.

| Llamada | Muestra | Dura hasta que |
| --- | --- | --- |
| `player_show_blocks` | Hasta 4096 bloques distintos. | El cliente vuelve a recibir el bloque. |
| `player_show_block_entity` | Otros datos en una entidad de bloque, como el texto de un cartel. | El cliente recibe otros datos u otro bloque en ese lugar, o el jugador lo rompe. |
| `player_show_destroy_progress` | Grietas en un bloque. | Las quitas o pasan 20 segundos. |
| `player_show_equipment` | Otro equipo en un jugador, un mob o un soporte para armadura. | Cambia lo que hay de verdad en la ranura o el cliente pierde de vista a la entidad. |
| `player_show_effect` | Un efecto de estado en una entidad viva. | Muestras que ha desaparecido. |
| `player_show_entity_event` | Un evento de una entidad, como el uso de un tótem. | Termina de reproducirse. |

El servidor no guarda nada de lo que mostró. Vuelve a enviar un bloque cuando este cambia, se reenvía su chunk o el jugador lo usa, y también en cuanto el jugador está de pie sobre él sin que haya nada en realidad, así que un suelo mostrado de esta forma desaparece bajo sus pies. Romper un bloque mostrado donde en realidad no hay nada no lo elimina, porque el cliente lo vuelve a poner. Para todo lo que deba permanecer, usa un [bloque falso](#fake-blocks) o una [entidad falsa](#fake-entities-and-holograms).

`calcite.illusions` prepara lo que reciben las llamadas y deja todo como estaba. En este ejemplo, el arma de un jefe se rompe contra un bloque que solo ve `viewer`, hasta que `mend` le muestra lo que hay de verdad:

```calx
import calcite.{AbiError, BlockPos, Entity, Player, RegionCtx}
import calcite.equipment.{Slot}
import calcite.illusions.{ShownBlocks, ShownGear, break_event, crack_stage, restore_gear}

fn shatter(ctx: RegionCtx, viewer: Player, boss: Entity, at: BlockPos, state: u32) ! AbiError {
    var block = ShownBlocks {}
    block.put(at, state)
    try block.send(ctx, viewer)
    try ctx.player_show_destroy_progress(viewer, some(boss), 0, at, try crack_stage(0.5f32))
    var gear = ShownGear {}
    try gear.wear(Slot.MainHand, [])
    try gear.send(ctx, viewer, boss)
    try ctx.player_show_entity_event(viewer, boss, break_event(Slot.MainHand))
}

fn mend(ctx: RegionCtx, viewer: Player, boss: Entity, at: BlockPos) ! AbiError {
    var block = ShownBlocks {}
    block.restore(at)
    try block.send(ctx, viewer)
    try ctx.player_show_destroy_progress(viewer, some(boss), 0, at, -1)
    try restore_gear(ctx, viewer, boss)
}
```

Lo que el cliente no tiene se omite sin error: los bloques de chunks que no ha recibido y las entidades que están demasiado lejos para él o que [se le ocultan](players.md#hiding-players-and-entities). Conviene saber algunas cosas:

- Un efecto que un jugador ve en sí mismo actúa en su propio cliente. La levitación lo eleva, y el servidor lo expulsa por volar.
- Un cliente nunca termina un efecto por su cuenta. `hide_effect` muestra que ha desaparecido, y `restore_effect` muestra a los jugadores lo que tienen en realidad.
- Las grietas pertenecen a quien las causa y solo se ven en un bloque a la vez. Para grietas que no causa nadie, pasa un número por debajo de 0 en lugar de la entidad. Todos los plugins comparten esos números.
- Una instancia live puede hacer las tres primeras llamadas, con un número para las grietas. Las demás buscan una entidad en una región y ahí fallan con `unsupported`.

## Recargas y reinicios {#reloads-and-restarts}

Una recarga quita los objetos de la versión antigua a todos los jugadores en cuanto la nueva versión ha cargado, y desde entonces los handles antiguos están caducados. Si la recarga falla, la versión antigua conserva sus objetos. Descargar un plugin, o desactivarlo tras un fallo, quita sus objetos.

Un reinicio en caliente conserva cada objeto salvo los diálogos, con su handle y quién lo ve. Un jugador que sigue en juego sigue viendo lo que veía, y a uno que vuelve a pasar por la configuración se le envían sus chunks con los bloques falsos dentro. Las entidades falsas se quitan y se vuelven a enviar cuando se toma el control del jugador. Si un plugin no se carga en el nuevo proceso, sus objetos se quitan y se vuelven a enviar los bloques reales. Si lo que se conserva pasa algún límite, como el total de 128 MiB, los objetos que no caben, en el orden en que se crearon, se quitan de la misma manera.

Un jugador que se va no ve nada al volver a entrar. Muéstrale los objetos otra vez.

Una pantalla de contenedor sin ningún bloque detrás es `inventory_open_virtual`, en [Inventarios](inventories.md). `player_set_prefix` y `player_set_suffix`, en [Jugadores](players.md), también usan la capacidad `virtual`.

Referencia (en inglés): [virtual](../../../../../docs/plugins/api/virtual.md).
