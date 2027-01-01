---
title: Comandos y permisos
description: Cómo registrar comandos con @command, leer sus argumentos, responder y protegerlos con nodos de permiso.
---

# Comandos y permisos

Un plugin registra sus comandos mientras se carga. El host los añade al árbol de Brigadier de vanilla, así que los clientes completan y comprueban sus argumentos igual que con los de vanilla. Un comando puede requerir un nodo de permiso: a un jugador sin el nodo no se le envía el comando y no puede ejecutarlo. Un plugin también registra sus nodos al cargarse, cada uno con quién lo tiene por defecto.

## Ejemplo {#example}

`/ping` muestra la latencia de un jugador. Cualquiera puede consultar la suya, y los operadores de nivel 2 o superior pueden consultar la de cualquiera. La consola y RCON también pueden ejecutarlo, indicando un jugador.

```calx
import calcite.{GlobalCtx, Player}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "pinger", name: "Pinger", version: "0.1.0")
pub struct Pinger {
    use_ping: UsePing
    others: PingOthers
    ping: Ping
}

@permission("pinger.use")
pub struct UsePing {}

@permission("pinger.others", default: Access.Op, level: 2)
pub struct PingOthers {}

@command("ping", requires: "pinger.use")
pub fn ping(ctx: GlobalCtx, src: Source, target: Player?) -> Text ! Text {
    var who = src.player()
    if let t = target {
        if let me = src.player() {
            if t.raw != me.raw and not (try PingOthers.check(ctx, me)) {
                fail Text.plain("You can only check your own ping.")
            }
        }
        who = some(t)
    }
    let p = who else fail Text.plain("Name a player.")
    let name = try ctx.player_name(p)
    for info in try ctx.server_players() {
        if info.player == p.raw {
            return Text.plain("{name}: {info.ping_ms} ms")
        }
    }
    fail Text.plain("{name} isn't online.")
}
```

El plugin solicita la capacidad `commands` en `plugin.toml`, que se concede al solicitarla.

## Comandos con @command {#commands-with-command}

`@command("name")` se pone en una función y la registra como `/name` cuando se carga el plugin. Sus parámetros indican cómo se ejecuta:

- El primero es el contexto. Con `ctx: RegionCtx`, solo lo ejecutan jugadores, en la región en la que están. Con `ctx: GlobalCtx`, se ejecuta en la instancia global, y la consola y RCON pueden ejecutarlo además de los jugadores. Con `ctx: ServerCtx`, en un plugin al que se concede `whole_world`, se ejecuta en el ámbito del servidor, y los jugadores, la consola y RCON pueden ejecutarlo.
- Después, un `src: Source` opcional indica quién lo ejecutó: `Source.Player(p)`, `Source.Console` o `Source.Rcon`. `src.player()` da el jugador, si lo ejecutó un jugador.
- Los demás son los argumentos del comando, en orden. Un argumento de tipo opcional (`Player?`) o con valor predeterminado se puede omitir, y todos los argumentos que van después también deben ser opcionales.
- `requires: "node"` indica el nodo de permiso que necesita, y `aliases: "a, b"` registra el mismo comando con otros nombres.
- El nombre y cada alias pueden tener hasta ocho palabras. `@command("trip show", aliases: "journey show, routes", help: "Show a trip.")` registra tres rutas con el mismo manejador, argumentos, sugerencias y permiso. `/help trip show` solo muestra el texto si el remitente puede ejecutar el comando.
- `@command` comprueba el texto de ayuda durante la compilación. El servidor lo comprueba al registrar el comando.

La función no devuelve nada o devuelve un `Text`, que el remitente ve como respuesta. Falla con un `Text`, que el remitente ve en rojo. Una llamada al host fallida dentro de ella, propagada con `try`, aparece como "the server refused it" con el nombre del estado.

Cada comando está disponible como `/<plugin>:<name>`, y como `/<name>` salvo que vanilla o Calcite tengan ese nombre o lo haya tomado un plugin anterior en el orden de IDs de plugin.

## Argumentos {#arguments}

El tipo de cada parámetro elige su parser de Brigadier, así que el cliente comprueba el argumento antes de enviarlo:

| Tipo | Parser | Lee |
| --- | --- | --- |
| `bool` | `bool` | `true` o `false` |
| `i32`, `i64` | `integer`, `long` | Un número entero |
| `f32`, `f64` | `float`, `double` | Un número |
| `String` | `word` | Una palabra |
| `Phrase` | `quoted_string` | Una palabra o una frase entre comillas |
| `Greedy` | `greedy_string` | El resto de la línea |
| `Player` | `entity`, un jugador | Un nombre de jugador o un selector, que el plugin recibe como el handle del jugador. Uno que no coincide con ningún jugador falla como los de vanilla |
| `BlockPos`, `Vec3` | `block_pos`, `vec3` | Coordenadas, con las relativas resueltas respecto al remitente |
| `Uuid` | `uuid` | Un UUID |
| Un tipo con `Argument` | `word`, `quoted_string` o `greedy_string` | Texto que analiza el plugin, con las sugerencias que da |

Un tipo propio del plugin implementa `Argument`: `READS` (`"word"`, `"phrase"` o `"greedy"`), `parse_arg(raw)`, que devuelve el valor o por qué el texto no lo es, y `suggest_arg(partial)`, que devuelve completados para lo que el jugador ha escrito hasta ahora. Los clientes piden esos completados al servidor mientras el jugador escribe, y se llama al comando del plugin con la solicitud en lugar de ejecutarlo.

`@command` escribe el código que lee los argumentos. Un plugin que registra sus comandos por su cuenta, como hace el ejemplo Homes para sugerir los homes de cada jugador, los lee con estas funciones auxiliares del SDK:

| Función auxiliar | Hace |
| --- | --- |
| `CommandInput.read(data)` | Lee la entrada de una llamada de comando: `command` (el nombre con el que se registró), `label` (el nombre tal como se escribió, como `shop:balance`), `path` (todas las palabras de su ruta), `sender` (un `Source`), `args` por nombre, y `suggest`, el argumento y el texto parcial de una solicitud de completado. |
| `arg_text(cmd, name)` | Un argumento `String`, o el texto sin procesar de un argumento del plugin. |
| `arg_value<T>(cmd, name)` | Un argumento leído como `T`, como `i32`, `BlockPos` o `Greedy`. |
| `arg_player(cmd, name)` | Un argumento `Player`. |
| `arg_parsed<T>(cmd, name)` | Un argumento del plugin, leído por `T.parse_arg`. |
| `need(value, name)` | El valor, o el fallo "missing argument" para uno obligatorio que falta. |
| `reply(ctx, text, failure)` | Envía `text` al remitente, en rojo cuando `failure` es true. |
| `suggest(ctx, options)` | Responde a una solicitud de completado. Se envían las primeras 1000 opciones, que sustituyen todo el argumento. Para completar una palabra posterior de uno `greedy`, pon como salida un compuesto con `options` y `from`, las unidades UTF-16 anteriores a esa palabra. Ahí, una opción puede ser a su vez un compuesto con su `text`, un `tooltip`, que es un componente de texto, y un `number` por el que ordenarla. |
| `command_spec(path, args, optional_from, permission, scope, replace)` | Construye la especificación que recibe `command_register`; `replace` es opcional y, si es true, toma `/<name>` de vanilla, como la clave de la especificación de abajo. `arg_spec` construye cada argumento. |
| `command_spec(path, args, optional_from, permission, scope, replace, help)` | Construye la especificación que recibe `command_register`; `replace` es opcional y, si es true, toma `/<name>` de vanilla, como la clave de la especificación de abajo. `arg_spec` construye cada argumento. |

Las funciones `arg_` devuelven `none` para un argumento que no se dio, y fallan con un `Text` para uno que no se puede leer como el tipo.

### Elegir un parser {#choosing-a-parser}

Usa `parsers` en `@command` para elegir el parser de cada parámetro por su nombre. Separa los pares `name=parser` con comas. Indica cada parámetro una sola vez y usa el tipo de la tabla. Los alias usan los mismos parsers.

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{DoubleRange, IntRange, Text}

@plugin(id: "surveyor")
pub struct Surveyor {
    measure: Measure
}

@command("measure", aliases: "sample", parsers: "delay=time, levels=int_range, size=float_range, anchor=entity_anchor")
pub fn measure(_ctx: GlobalCtx, delay: i32, levels: IntRange, size: DoubleRange, anchor: String = "feet") -> Text {
    return Text.plain("{delay} ticks {levels.contains(4)} {size.contains(1.125)} {anchor}")
}
```

El comando `/measure 1.25s 2..4 1..2 eyes` responde `25 ticks true true eyes`. El alias `/sample 0 4 ..1.125` usa el valor predeterminado `feet`.

| Tipo | Parser | Entrada y resultado |
| --- | --- | --- |
| `i32` | `time` | Ticks con `t` o sin sufijo, segundos con `s` (20 ticks) y días con `d` (24000 ticks). |
| `IntRange` | `int_range` | Intervalo de enteros con límites inclusivos de tipo `i32?`. |
| `DoubleRange` | `float_range` | Intervalo de decimales con límites inclusivos de tipo `f64?`. |
| `String` | `entity_anchor` | `feet`, `eyes` |
| `String` | `heightmap` | `world_surface`, `ocean_floor`, `motion_blocking`, `motion_blocking_no_leaves` |
| `String` | `template_mirror` | `none`, `left_right`, `front_back` |
| `String` | `template_rotation` | `none`, `clockwise_90`, `180`, `counterclockwise_90` |
| `String` | `objective_criteria` | Un criterio como `dummy` o una estadística válida como `minecraft.mined:minecraft.stone`. |
| `i32` | `team_color` | Nombres de color por orden de ID, del 0 al 15 (`black`, `dark_blue`, `dark_green`, `dark_aqua`, `dark_red`, `dark_purple`, `gold`, `gray`, `dark_gray`, `blue`, `green`, `aqua`, `red`, `light_purple`, `yellow`, `white`) |
| `i32` | `scoreboard_slot` | `list` devuelve 0, `sidebar` 1 y `below_name` 2. Para `sidebar.team.<color>`, suma 3 al ID del color. `sidebar.team.gold` devuelve 9. |

En `CommandInput.args`, `i32` y `String` se representan con `Tag.Int` y `Tag.String`. Cada intervalo es un `Tag.Compound` con `min` y `max` de tipo `Tag.Int` para enteros o `Tag.Double` para decimales. Un solo valor fija ambos límites. `2..` omite el superior y `..4` el inferior. El límite omitido se lee como `none`. Los intervalos sin límites o con los límites invertidos dan error.

### La especificación {#the-spec}

Usa un compuesto NBT para especificar reglas de argumentos más precisas, como límites numéricos.

| Clave | Contiene |
| --- | --- |
| `path` | Una lista con las palabras literales del comando, de 1 a 8. La primera puede empezar con una `/`, lo que da un comando como `//set`. |
| `args` | Una lista con sus argumentos, hasta 16. |
| `optional_from` | El índice del primer argumento que se puede omitir, o el número de argumentos si no hay ninguno. |
| `permission` | El nodo que necesita, o una cadena vacía. |
| `scope` | `"region"` solo para jugadores, en su región, `"global"` para la instancia global, también desde la consola y RCON, o `"live"` para lo mismo en la [instancia live](live-instance.md#the-calls-it-gets) del plugin. |
| `replace` | Un bool para un plugin con `whole_world`: toma `/<name>` aunque lo tenga vanilla, como hace el comando de un plugin de Bukkit. El de vanilla pasa a ser `/minecraft:<name>`, y las funciones lo conservan como estaba. |
| `replace_calcite` | Lo mismo para un nombre propio de Calcite, como `/health`. El de Calcite pasa a ser `/calcite:<name>`, y el registro lo dice una vez. |
| `blocks` | Un bool: los bloques de comandos y las vagonetas con uno también ejecutan el comando, con el ámbito `"global"`. `CommandInput.block` dice cuál fue, y `sender` es `Source.Console`. Si el comando toma el nombre de uno del juego, los bloques de comandos también ejecutan el del plugin con ese nombre, y el del juego tras `minecraft:`. Sin `blocks`, el nombre sigue siendo ahí el del juego. `block.name` es el nombre con el que se le conoce: el que se le ha puesto, `@` si no tiene, o el de la entidad como la que `execute as` ejecuta el comando. |
| `alias` | Un bool: el nombre es solo otro nombre de un comando. Si el comando de otro plugin se llama así, `/<name>` es el de ese plugin, sea cual sea el primero. |
| `qualified_only` | Un bool: el comando es solo `/<plugin>:<name>`. `/<name>` sigue siendo de lo que se llame así, o es un comando desconocido. Con `replace`, el comando de vanilla con ese nombre es solo `/minecraft:<name>`. |
| `namespace` | Una de las [carpetas de datos](data-and-config.md) del plugin en minúsculas, como `shop`: el comando es entonces `/shop:<name>` en lugar de `/<plugin>:<name>`. Los comandos con el mismo `path` y distinto `namespace` son comandos distintos, y el primero tiene el nombre corto. Requiere la capacidad `data_folder`. Con `whole_world` también puede ser cualquier otra palabra, pero no `minecraft`, `calcite` ni el ID o la carpeta de otro plugin. |
| `help` | Texto sin formato opcional para `/help`, de hasta ocho líneas y 2048 bytes en UTF-8. El único carácter de control de los grupos C0 y C1 permitido es LF. Se prohíben los tabuladores, DEL y el signo de sección (`U+00A7`) que introduce los códigos de color. |

Una llamada de comando que devuelve `COMMAND_ANSWER_UNKNOWN` indica que ese comando no existe para quien lo envió, que recibe la respuesta del propio servidor a un comando desconocido.

Cada argumento tiene un `name`, un `parser`, `props` opcionales y, con `suggest: "ask_server"`, completados del plugin. Los parsers son los de vanilla: `angle`, `block_pos`, `block_state`, `bool`, `column_pos`, `component`, `dimension`, `double`, `entity`, `entity_anchor`, `float`, `float_range`, `game_profile`, `gamemode`, `greedy_string`, `heightmap`, `hex_color`, `int_range`, `integer`, `item_stack`, `long`, `message`, `nbt_compound_tag`, `nbt_tag`, `objective`, `objective_criteria`, `pattern`, `quoted_string`, `resource`, `resource_location`, `rotation`, `scoreboard_slot`, `swizzle`, `team`, `team_color`, `template_mirror`, `template_rotation`, `time`, `uuid`, `vec2`, `vec3` y `word`.

`props` depende del parser:

- `integer`, `long`, `float` y `double` aceptan `min` y `max`, del mismo tipo que el parser. Ambos deben ser finitos, y `min` no puede ser mayor que `max`. El cliente rechaza un número fuera de ellos antes de enviarlo.
- `time` convierte la duración a ticks y redondea al entero más cercano. En caso de empate, elige el mayor. Después comprueba los límites inclusivos `min` y `max` de `props`, ambos de tipo `i32` con signo. Deben estar en `-2147483648..2147483647`. El intervalo predeterminado es `0..2147483647`. Para aceptar de −20 a 200 ticks, importa `time_arg` de `calcite.kit` y pasa `[time_arg("delay", -20, some(200))]` como `args` a `command_spec`.
- `entity` acepta los bytes `single` (una sola coincidencia) y `players` (solo jugadores).
- `resource` acepta `registry`, el registro en el que debe estar el ID.
- `pattern` valida `props.pattern` en el cliente y el servidor. El campo opcional `props.error` admite texto con formato de hasta 256 bytes en UTF-8. La función del SDK `pattern_arg(name, pattern, error, ask_server)` acepta un `Text` o `none` y de forma predeterminada no solicita sugerencias. El cliente y el servidor muestran `props.error` cuando nada coincide al principio del argumento. Si solo coincide la primera parte, como en `vault:main!`, muestran el mensaje de Minecraft sobre un espacio que falta. Lee la coincidencia con `arg_text` o conviértela con `arg_parsed<T>`. Responde a las solicitudes de sugerencias antes de analizar una entrada parcial.

  Tanto el patrón como su coincidencia más larga admiten hasta 128 caracteres ASCII. Usa letras, dígitos, `_`, `-`, `:`, `/` y `#`. Una clase `[...]` también admite `.` y rangos ascendentes dentro de `a-z`, `A-Z` o `0-9`. Coloca el guion literal al final de la clase. Repite un carácter o una clase con `{n}` o `{min,max}` usando números decimales positivos sin ceros iniciales, con `min` menor o igual que `max`. Tras una repetición variable, el carácter o la clase siguiente no puede compartir caracteres con ella. Por ejemplo, `[a-z0-9_.-]{1,16}:[a-z0-9_./-]{1,64}` acepta `vault:main/blue-2.0`.

Este componente registra `/kit give <player> <count>`, con una cantidad de 1 a 64:

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.kit.{Part, arg_spec, command_spec}
import std.nbt.{Tag}

pub struct KitCommand {}

impl Part for KitCommand {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        var who = LinkedMap<String, Tag>()
        who.insert(String("single"), Tag.Byte(1))
        who.insert(String("players"), Tag.Byte(1))
        var limits = LinkedMap<String, Tag>()
        limits.insert(String("min"), Tag.Int(1))
        limits.insert(String("max"), Tag.Int(64))
        let args: List<Tag> = [arg_spec("player", String("entity"), who, false), arg_spec("count", String("integer"), limits, false)]
        _ = try ctx.command_register(command_spec(["kit", "give"], args, 2, String("kits.give"), "region"))
    }
}
```

Después, su `part_call` procesa la llamada, como en el ejemplo Homes. `CommandInput.read` da en `path` todas las palabras de la ruta, así que se pueden distinguir los comandos que comparten la primera. `command` es solo la primera palabra. Un servidor más antiguo no envía nada más, y entonces `path` tiene una sola palabra. En ese caso, compara el `target` de la llamada con el handle que devolvió `command_register`.

Un comando registrado con la ruta `["/set"]`, o con `@command("/set")`, es `//set` en el chat y `/<plugin>:/set` con el ID del plugin. La consola y RCON quitan una `/` del principio de la línea, así que allí también es `//set`. Una línea de un archivo de función no puede empezar con `/`, así que ahí escribe `<plugin>:/set`. `command_run_console` usa su línea tal cual, así que en ella es `/set`. Un servidor más antiguo rechaza un nombre así con `bad_layout`.

### Un argumento por separado {#one-argument-by-itself}

Un plugin con `whole_world` que lee sus comandos con código propio puede pedir al servidor que mire un solo argumento. Registra el comando con un `greedy_string` y pregunta a `argument_look` por cada parte de la línea. El servidor responde con los lectores y los completados de sus propios comandos, así que un selector, un bloque o un objeto se lee como en vanilla, con los mismos errores. Esto encuentra a los jugadores que nombra un selector:

```calx
import calcite.{AbiError, Entity, ServerCtx}
import calcite.kit.{to_bytes}
import std.nbt.{Tag, decode_any}

pub fn players_at(ctx: ServerCtx, who: Entity, line: String, at: i32) -> List<Entity> ! AbiError {
    var props = LinkedMap<String, Tag>()
    props.insert(String("players"), Tag.Byte(1))
    var by = LinkedMap<String, Tag>()
    by.insert(String("entity"), Tag.Long(i64.wrap(who.raw)))
    by.insert(String("selectors"), Tag.Byte(1))
    var ask = LinkedMap<String, Tag>()
    ask.insert(String("do"), Tag.String(String("find")))
    ask.insert(String("type"), Tag.String(String("entity")))
    ask.insert(String("props"), Tag.Compound(props))
    ask.insert(String("text"), Tag.String(line.copy()))
    ask.insert(String("at"), Tag.Int(at))
    ask.insert(String("by"), Tag.Compound(by))
    let bytes = try ctx.argument_look(to_bytes(Tag.Compound(ask)))
    var start: usize = 0
    let ok(said) = decode_any(bytes, mut start) else return []
    let Tag.LongArray(found) = said.get("found") ?? Tag.End else return []
    return found.map(|raw| Entity { raw: u64.wrap(raw) })
}
```

La pregunta es un compuesto NBT:

| Clave | Contiene |
| --- | --- |
| `do` | `read`, `suggest`, `find` o `test`. |
| `type` | El tipo del argumento: cualquiera de los de vanilla salvo `score_holder`, como `entity` o `block_predicate`. Los textos de Brigadier son `word`, `quoted_string` y `greedy_string`. |
| `props` | Lo que admite el tipo, como en una especificación. `vec3` y `vec2` también admiten el byte `center`, 0 para dejar los números enteros como están y no moverlos al centro del bloque. `time` admite `min`. |
| `text` | La línea, hasta 32 767 unidades UTF-16. |
| `at` | Dónde empieza el argumento en `text`, 0 si se omite. |
| `by` | Un compuesto con quién pregunta: `entity`, el handle de una entidad; `world`, `pos` y `turn` (yaw y pitch), si no es donde está esa entidad; y el byte `selectors`, 1 si puede usar selectores como `@a`. El servidor no comprueba ningún permiso para eso, así que compruébalo antes. Sin `by` es la consola, sin selectores. |
| `world`, `pos` | El bloque con el que se prueba un `block_predicate`. |
| `item` | El montón con el que se prueba un `item_predicate`. |
| `about` | El handle de la entidad a la que se refiere `*` en las puntuaciones de un `component`. |

La respuesta también es un compuesto:

| `do` | Respuesta |
| --- | --- |
| `read` | `end`, dónde termina el argumento en `text`, y `value`, lo que dice. Un argumento que nombra algo que hay que buscar no tiene `value`. |
| `suggest` | `options`, cada una con su `text`, un `tooltip` si lo tiene y un `number` si es un número, y `start` y `end`, la parte de `text` que sustituyen. Se dan las primeras 16 384. Si hay más, `total` dice cuántas. |
| `find` | `found`: los handles de las entidades que elige un selector, el `uuid` y el `name` de cada jugador de un `game_profile`, el lugar que nombran unas coordenadas, el yaw y el pitch de una `rotation`, el número de un `angle`, el nombre de una `function` o los de todas las de una etiqueta, el texto de un `message` con los nombres que eligen sus selectores, o un `component` con sus selectores, puntuaciones y NBT sustituidos por lo que dicen. |
| `test` | `passed`: 1, 0, o -1 para un bloque en un chunk que no está cargado. |

Si el argumento no se puede leer, o no está la única entidad que debe nombrar, la respuesta solo tiene `error`, el mensaje de vanilla como componente de texto, y `cursor`, su lugar en `text`, o -1 si no tiene. Los lugares se cuentan en unidades UTF-16, como en Brigadier.

### Lo que ve un jugador {#what-a-player-is-shown}

Un cliente completa y comprueba un comando con el árbol de comandos que le envía el servidor. Un plugin que recibe un `greedy_string` y lee la línea por su cuenta puede mostrar igualmente al cliente los argumentos reales de su comando. Cada vez que el cliente de un jugador va a recibir los comandos, `"commands_sent"` se dispara con `trees`, una lista que empieza vacía. Añade un compuesto por cada comando que quieras mostrar de otra forma y conserva lo que hayan añadido otros plugins:

| Clave | Contiene |
| --- | --- |
| `commands` | Una lista con los handles que devolvió `command_register` para los comandos. Un árbol cuyos nodos tienen `names` no la necesita. |
| `nodes` | Una lista con los nodos del árbol, el propio comando primero. Si está vacía, el comando no se muestra al jugador. |

Un nodo es un compuesto:

| Clave | Contiene |
| --- | --- |
| `name` | La palabra, o el nombre del argumento. |
| `parser`, `props` | El tipo de un argumento y lo que admite, como en `argument_look`. `pattern`, `score_holder` y los tipos de botín, fuentes de ranuras y proveedores de números no se pueden mostrar. Un nodo sin `parser` es una palabra. |
| `suggest` | `ask_server` para que el plugin complete el argumento, como en una especificación. |
| `runs` | El byte 1 si el comando puede terminar aquí. |
| `restricted` | El byte 1 si algunos jugadores no pueden usarlo. El cliente pregunta entonces antes de que un clic en el chat lo ejecute. |
| `children` | Los índices en `nodes` de los nodos que pueden seguir. |
| `redirect` | El índice del nodo cuyos hijos siguen a este, o -1 para todos los comandos que hay, como después de `execute run`. |
| `names` | Los nombres de los comandos como los que se muestra una palabra, tal como están en el `commands` del evento. Pueden ser de cualquiera. Un nombre que nadie tiene también se muestra, pero no se puede ejecutar. |
| `adds` | El byte 1 para poner los `children` del nodo junto a lo que esos comandos ya tienen, y no en su lugar. |

El servidor sigue leyendo el comando como se registró, así que esto no decide quién puede ejecutarlo. Un árbol que ningún cliente podría usar, como uno que da vueltas en círculo o tiene un parser que no existe, se omite con un aviso en el registro. El jugador ve entonces los argumentos con los que se registró el comando. Todos los árboles de un jugador pueden tener 8192 nodos en total.

## Nodos de permiso {#permission-nodes}

`@permission("node")` se pone en una struct vacía y registra el nodo al cargar. La struct obtiene `node()` y `check(ctx, player)`, que llama a `permission_check`. Un nodo tiene de 1 a 128 bytes de letras minúsculas, dígitos, `_` y `-`, en partes separadas por puntos, como `homes.use` o `homes.admin.reload`.

Quién tiene un nodo por defecto lo indica un `PermissionDefault`:

| `@permission` | `PermissionDefault` | Quién lo tiene |
| --- | --- | --- |
| `default: Access.Everyone` (el valor predeterminado) | `everyone` | Todos los jugadores. |
| `default: Access.Op, level: n` | de `op_level_1` a `op_level_4` | Los operadores de nivel `n` o superior. `level` es 1 si no se indica. |
| `default: Access.Nobody` | `nobody` | Nadie, hasta que un proveedor de permisos lo concede. |
| Solo `permission_register` | `not_op` | Todos los jugadores que no son operadores. |

Un plugin que reclama el proveedor de permisos puede conceder o denegar cualquier nodo a cualquier jugador. Con `require-trusted-plugins=true`, el sí de un proveedor de permisos a un comando de Minecraft solo cuenta si el plugin también tiene `session_op`, y su no cuenta siempre. Donde no tiene opinión, se aplica el valor predeterminado. Consulta [Proveedores](providers.md). Un nodo que ningún plugin registró solo lo tienen los operadores de nivel 4. Un proveedor que permita los comandos de Minecraft debería pedir `session_op` en su `plugin.toml`.

Un comando con `requires` se omite del árbol que se envía a cada jugador que no tiene el nodo, y ese jugador no puede ejecutarlo. Cuando cambia lo que un jugador puede usar, porque se registra un nodo, un plugin se carga o se descarga, un proveedor de permisos lo indica con `permission_invalidate` o cambia su nivel de operador, el servidor le envía un árbol nuevo. Un proveedor cuyas respuestas dependen de dónde está el jugador o de la hora también debe llamarla cuando cambien. Si no lo hace, el árbol solo se vuelve a calcular pasados 30 segundos. Al ejecutar o completar un comando siempre se vuelve a consultar al proveedor. La consola y RCON pueden ejecutar todos los comandos globales, sea cual sea su nodo, y ningún comando de región.

Las respuestas se guardan en caché en cada región durante el resto del tick, así que volver a comprobar el mismo nodo para el mismo jugador cuesta poco.

### Los comandos de Minecraft {#minecrafts-commands}

Con `player_set_permissions`, un plugin que tiene `player_admin` también puede dar a los jugadores los comandos del propio Minecraft y quitarles los que tiene todo el mundo. Sus nodos se llaman como en Paper: `minecraft.command.` y el comando, por ejemplo `minecraft.command.time`. Eso incluye `minecraft.command.op`: quien lo recibe puede ejecutar `/op` y hacerse operador. Da `player_admin` solo a los plugins en los que confíes hasta ese punto. Por defecto, `player_admin` basta para todos los comandos, como en Paper. Con `require-trusted-plugins=true`, un nodo de un comando de Minecraft, o `minecraft.commandblock`, puesto en true solo cuenta si viene de un plugin que también tiene `session_op`. Para quitar un comando basta `player_admin` también ahí, y el registro dice una vez qué plugin necesita la concesión.

- Un comando que pide un nivel de operador es para quien tiene el nivel o el nodo. Quitar el nodo no le quita nada a un operador.
- `/me`, `/msg`, `/teammsg`, `/random`, `/trigger`, `/help` y `/list` no piden nivel. En cuanto un plugin dice algo de su nodo, decide solo el nodo, también para los operadores. `/tell` y `/w` se rigen por `minecraft.command.msg`, y `/help` por `bukkit.command.help`.
- Después de `execute run`, un comando necesita su propio nodo. Los selectores como `@a` necesitan `minecraft.command.selector`.
- También cuentan algunos otros nodos, para jugadores sin el nivel: `minecraft.commandblock` para cambiar y romper bloques de comandos en modo creativo, `minecraft.debugstick` para el palo de depuración en ese modo, `minecraft.debugstick.always` para usarlo en cualquier modo y `minecraft.nbt.place` para colocar un generador de monstruos con sus datos. `minecraft.nbt.copy` sirve para copiar un bloque con sus datos, algo que todos pueden hacer hasta que se les quita. `minecraft.admin.command_feedback` decide por sí solo a quién se avisa de los comandos que ejecutan los demás.

Un jugador del que ningún plugin dice nada tiene los comandos que le da su nivel de operador. Lo que dice un plugin cuenta desde el siguiente comando que escriba. A su cliente no se le envían de nuevo los comandos por ello: de eso se encarga la [acción](entities.md#acts) `commands`.

## Llamadas {#calls}

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `command_register(spec)` | Registra un comando a partir de una especificación NBT: su ruta literal, sus argumentos con sus parsers, el primer argumento opcional, su nodo de permiso y su ámbito. Devuelve el handle del comando. `@command` la llama. Instancia global, solo durante la carga. Requiere `commands`. | `bad_layout` para una especificación que no se puede leer, con el motivo en el log del servidor: una ruta de más de 8 palabras, una palabra que no tenga de 1 a 64 bytes o que contenga un espacio, un carácter de control, un `:` o una letra de la `A` a la `Z`, más de 16 argumentos, dos argumentos con el mismo nombre, un argumento `message` cuyo nombre pasa de 16 caracteres, límites que no encajan con el parser, o un parser que el comando de un plugin no puede usar. `conflict` para una ruta que el plugin ya registró, o un literal y un argumento con el mismo nombre en el mismo lugar. `bad_argument` para un ID de plugin con un `.`, que no puede servir de prefijo de un comando. `missing_capability` cuando `replace` es true en un plugin sin `whole_world`. `wrong_phase` después de la carga. |
| `command_reply(text, failure)` | Responde a quien ejecutó el comando actual, en rojo cuando `failure` es true. `text` es un componente de texto NBT. Las respuestas se envían en orden cuando la llamada termina, y se descartan si falla. En una región, en la instancia global y en los ámbitos server y live. | `bad_argument` si `text` no es un componente de texto o pasa de 1 MiB. `budget_exceeded` cuando los cambios en cola de la llamada pasan de 8 MiB. |
| `command_run_console(line)` | Encola un comando sin la `/` para ejecutarlo como la consola en la barrera. Se descartan los comandos de una llamada fallida. Si se pide en `"player_quit"`, se ejecuta mientras el jugador sigue ahí, y lo que le hace se guarda. En la instancia global y en los ámbitos server y live. Requiere `console`, que ejecuta cualquier comando que exista, así que con `require-trusted-plugins=true` un operador tiene que [concederla](capabilities-and-budgets.md#capabilities) o confiar en el plugin. | `bad_argument` si la línea está vacía o contiene un salto de línea; `budget_exceeded` si la llamada agota su presupuesto de efectos. |
| `command_add(spec)` | Registra un comando cuando el plugin ya se ha cargado, con la especificación que recibe `command_register`. Los jugadores lo tienen en el siguiente tick como tarde. Una llamada fallida no registra ninguno. Instancia global. | Como `command_register`, y `budget_exceeded` al superar 4096 comandos. |
| `command_remove(command)` | Retira un comando que registró el plugin. Instancia global. | `stale_handle` si no lo tiene. |
| `argument_look(ask)` | Lee, completa, busca o prueba [un argumento por separado](#one-argument-by-itself), como lo hacen los comandos del propio servidor. No cambia nada. Solo en el ámbito del servidor. | `bad_argument` para una pregunta o un tipo que no existe, o un `at` que no está en el texto. `stale_handle` para una entidad o un mundo que ya no está. `budget_exceeded` para un texto de más de 32 767 unidades UTF-16, o un selector que elige más de 65 536 entidades. `wrong_phase` cuando el servidor está en medio de algo y no puede mirar alrededor. `unsupported` para un plugin nativo que pide `find` de un `game_profile`, ya que puede haber que preguntar a Mojang. |
| `command_names()` | Los nombres de todos los comandos, los del servidor y los de los plugins, como una lista NBT de cadenas. Los de un plugin están también tras su espacio de nombres, `<espacio>:<nombre>`. Región, instancia global y net. | `wrong_phase` durante la carga. |
| `player_run_command(player, line)` | Encola un comando sin la `/` para ejecutarlo como el jugador en la barrera, como si lo hubiera escrito, pero sin `"command_preprocess"`. Tiene los permisos que tenía cuando se pidió, aunque la misma llamada los retire. Región o instancia global. Requiere `player_admin`. | `bad_argument` para una línea vacía o con un salto de línea. `stale_handle` para un jugador que ya no está. |
| `command_run_now(from, line)` | Ejecuta un comando antes de volver, como la consola, una entidad o un bloque de comandos, y devuelve lo que ha resultado. Mientras se ejecuta un comando, como en un manejador de `@command` o de un evento que el comando provocó, entra en la cola de ese comando, como en el juego, y se ejecuta cuando termina la llamada: la respuesta lleva entonces `later` con `command`. Donde no se puede, como cuando un plugin escucha algo que el comando provoca, queda en cola como arriba y la respuesta lleva `later` con el motivo. Una línea que no se puede leer no se ejecuta, y la respuesta lleva `fault` con lo que tiene mal. Solo en el ámbito del servidor. | Como `command_run_console`, y `stale_handle` si quien lo ejecuta ya no está. |
| `player_run_command_now(player, line)` | Lo mismo como un jugador. | Como `player_run_command`. |
| `command_turn(number)` | Mientras se ejecuta un comando, hace que su cola vuelva a llamar al plugin cuando le toque: una llamada de comando cuyo `CommandInput.turn` es el número. Falso si no se ejecuta ningún comando. Solo en el ámbito del servidor. | |
| `command_check(from, line)` | Si quien indica `from` tiene el comando con el que empieza la línea, en `known`, y qué tiene mal la línea, en `fault`, si no se puede leer. `from` es como en `command_run_now`, o lleva `player`. Solo en el ámbito del servidor. | `stale_handle` si ya no está. |
| `permission_register(node, granted_to)` | Registra un nodo con su `PermissionDefault`. Registrarlo otra vez cambia su valor predeterminado. `@permission` la llama. Instancia global, solo durante la carga. | `bad_argument` para un nodo no válido o un valor predeterminado mayor que 6. `conflict` para un nodo que registró otro plugin. `wrong_phase` después de la carga. |
| `permission_set_default(node, granted_to)` | Lo mismo cuando el plugin ya se ha cargado. Cuenta de inmediato, también para los comandos que ven los jugadores, y se deshace si la llamada falla. Región, instancia global y red. | Como `permission_register`, pero nunca `wrong_phase`. `budget_exceeded` cuando el servidor tiene 65536 nodos. |
| `permission_register_namespace(prefix, granted_to)` | Fija el valor predeterminado de todos los nodos que están bajo `prefix`, incluidos los que se usan por primera vez más tarde, como `homes.warp.spawn` bajo `homes.warp`. El prefijo en sí no queda cubierto. Dura hasta que se descarga el plugin. Instancia global, solo durante la carga. | `bad_argument` para un prefijo que no es el ID del plugin ni está bajo él, uno de más de 126 bytes o un valor predeterminado mayor que 6. `wrong_phase` después de la carga. |
| `permission_list(in_namespaces, after, limit)` | Enumera primero los nodos registrados y luego los espacios de nombres, con el ID del plugin y el valor predeterminado declarado en cada caso. La función `calcite.permissions.registrations` del SDK lee hasta 128 filas por llamada en una llamada global, de servidor o live. Empieza con `false` y un nombre vacío. Después, pasa los valores de `is_namespace` y `name` de la última fila hasta que recibas una página vacía. Mientras se cargan los plugins, la lista solo contiene lo registrado hasta ese momento. | `bad_argument` si el límite está fuera del intervalo de 1 a 128 o si el nombre no está vacío y no es válido. |
| `permission_check(player, node)` | Si el jugador tiene el nodo: 1 para sí, 0 para no. Pregunta al proveedor de permisos, si hay uno reclamado, y si no se guía por el valor predeterminado y el nivel de operador del jugador. En una región, en la instancia global y en los ámbitos net, server y live. | `bad_handle` para un handle que no es de un jugador. `stale_handle` para un jugador que el servidor no conoce. `denied` dentro de la propia comprobación de un proveedor de permisos. |
| `player_set_permissions(player, nodes)` | Da nodos a un jugador o se los quita, diga lo que diga lo demás. `nodes` es un compuesto NBT con un byte por cada uno, 1 o 0. Sustituye todo lo que el plugin había dicho del jugador, así que un compuesto vacío lo retira. Si los plugins no coinciden, decide el último en llamar. Dura hasta que el jugador se va o el plugin se recarga. Región o instancia global. Necesita `player_admin`. | `bad_argument` para un nodo no válido. `budget_exceeded` con más de 4096 nodos. `stale_handle` para un jugador que se ha ido. |
| `permission_answers(on)` | Hace que el servidor pregunte al plugin por los nodos de los que no dijo nada con `player_set_permissions`, o que deje de hacerlo. El `permission_check` de otro plugin en el ámbito global o server espera entonces la respuesta, que el plugin da en una llamada de tipo `provider` con destino 0, igual que un proveedor de permisos. Una comprobación en una región nunca espera. La respuesta se guarda hasta que el plugin vuelve a decir algo de ese jugador. Si lo llaman varios plugins, se pregunta al último. Región o instancia global. Necesita `player_admin`. | |
| `permission_nodes(seen)` | Los nodos que registraron los plugins y los que necesitan sus comandos, cada uno con su `PermissionDefault`, y una `version`. Si se pasa como `seen` la próxima vez, los nodos se omiten cuando nada ha cambiado. En una región, en la instancia global y en el ámbito net. | |

Cuando se aplican varios, tiene prioridad lo que `player_set_permissions` dice del jugador, después la respuesta del plugin que llamó a `permission_answers`, después la del proveedor de permisos, después el registro del propio nodo y, por último, el prefijo más largo.

Para buscar la declaración de `homes.edit`, importa `PermissionLookup` de `calcite.permissions` y empieza con `var lookup = try PermissionLookup.new("homes.edit")`. Los nombres no válidos, incluidos los que contienen mayúsculas, producen `bad_argument`. Llama a `lookup.add(page)` por cada página de registros dentro de la misma función de retorno. Tras la última página, `lookup.found()` devuelve el registro correspondiente o `none`. Un espacio de nombres solo se aplica si el prefijo va seguido de un punto. El valor predeterminado declarado puede diferir del permiso efectivo del jugador. Usa `permission_check` para decidir si le das acceso.

Referencia (en inglés): [comando](../../../../../docs/plugins/api/command.md), [permiso](../../../../../docs/plugins/api/permission.md).
