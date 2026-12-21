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

- El primero es el contexto. Con `ctx: RegionCtx`, solo lo ejecutan jugadores, en la región en la que están. Con `ctx: GlobalCtx`, se ejecuta en la instancia global, y la consola y RCON pueden ejecutarlo además de los jugadores.
- Después, un `src: Source` opcional indica quién lo ejecutó: `Source.Player(p)`, `Source.Console` o `Source.Rcon`. `src.player()` da el jugador, si lo ejecutó un jugador.
- Los demás son los argumentos del comando, en orden. Un argumento de tipo opcional (`Player?`) o con valor predeterminado se puede omitir, y todos los argumentos que van después también deben ser opcionales.
- `requires: "node"` indica el nodo de permiso que necesita, y `aliases: "a, b"` registra el mismo comando con otros nombres.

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
| `CommandInput.read(data)` | Lee la entrada de una llamada de comando: `command` (el nombre con el que se registró), `sender` (un `Source`), `args` por nombre, y `suggest`, el argumento y el texto parcial de una solicitud de completado. |
| `arg_text(cmd, name)` | Un argumento `String`, o el texto sin procesar de un argumento del plugin. |
| `arg_value<T>(cmd, name)` | Un argumento leído como `T`, como `i32`, `BlockPos` o `Greedy`. |
| `arg_player(cmd, name)` | Un argumento `Player`. |
| `arg_parsed<T>(cmd, name)` | Un argumento del plugin, leído por `T.parse_arg`. |
| `need(value, name)` | El valor, o el fallo "missing argument" para uno obligatorio que falta. |
| `reply(ctx, text, failure)` | Envía `text` al remitente, en rojo cuando `failure` es true. |
| `suggest(ctx, options)` | Responde a una solicitud de completado. Se envían las primeras 256 opciones. |
| `command_spec(path, args, optional_from, permission, scope)` | Construye la especificación que recibe `command_register`. `arg_spec` construye cada argumento. |

Las funciones `arg_` devuelven `none` para un argumento que no se dio, y fallan con un `Text` para uno que no se puede leer como el tipo.

## Nodos de permiso {#permission-nodes}

`@permission("node")` se pone en una struct vacía y registra el nodo al cargar. La struct obtiene `node()` y `check(ctx, player)`, que llama a `permission_check`. Un nodo tiene de 1 a 128 bytes de letras minúsculas, dígitos, `_` y `-`, en partes separadas por puntos, como `homes.use` o `homes.admin.reload`.

Quién tiene un nodo por defecto lo indica un `PermissionDefault`:

| `@permission` | `PermissionDefault` | Quién lo tiene |
| --- | --- | --- |
| `default: Access.Everyone` (el valor predeterminado) | `everyone` | Todos los jugadores. |
| `default: Access.Op, level: n` | de `op_level_1` a `op_level_4` | Los operadores de nivel `n` o superior. `level` es 1 si no se indica. |
| `default: Access.Nobody` | `nobody` | Nadie, hasta que un proveedor de permisos lo concede. |

Un plugin que reclama el proveedor de permisos puede conceder o denegar cualquier nodo a cualquier jugador. Donde no tiene opinión, se aplica el valor predeterminado. Consulta [Proveedores](providers.md). Un nodo que ningún plugin registró solo lo tienen los operadores de nivel 4.

Un comando con `requires` se omite del árbol que se envía a cada jugador que no tiene el nodo, y ese jugador no puede ejecutarlo. Cuando cambia lo que un jugador puede usar, porque se registra un nodo, un plugin se carga o se descarga, un proveedor de permisos lo indica con `permission_invalidate` o cambia su nivel de operador, el servidor le envía un árbol nuevo. La consola y RCON pueden ejecutar todos los comandos globales, sea cual sea su nodo, y ningún comando de región.

Las respuestas se guardan en caché en cada región durante el resto del tick, así que volver a comprobar el mismo nodo para el mismo jugador cuesta poco.

## Llamadas {#calls}

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `command_register(spec)` | Registra un comando a partir de una especificación NBT: su ruta literal, sus argumentos con sus parsers, el primer argumento opcional, su nodo de permiso y su ámbito. Devuelve el handle del comando. `@command` la llama. Instancia global, solo durante la carga. Requiere `commands`. | `bad_layout` para una especificación que no se puede leer, con el motivo en el log del servidor: una ruta de más de 8 palabras, una palabra que no tenga de 1 a 64 letras minúsculas, dígitos, `_`, `-` o `.`, más de 16 argumentos, dos argumentos con el mismo nombre, o un parser que el comando de un plugin no puede usar. `conflict` para una ruta que el plugin ya registró, o un literal y un argumento con el mismo nombre en el mismo lugar. `bad_argument` para un ID de plugin con un `.`, que no puede servir de prefijo de un comando. `wrong_phase` después de la carga. |
| `command_reply(text, failure)` | Responde a quien ejecutó el comando actual, en rojo cuando `failure` es true. `text` es un componente de texto NBT. Las respuestas se envían en orden cuando la llamada termina, y se descartan si falla. En una región o en la instancia global. | `bad_argument` si `text` no es un componente de texto o pasa de 1 MiB. `budget_exceeded` cuando los cambios en cola de la llamada pasan de 8 MiB. |
| `command_run_console(line)` | Encola un comando sin la `/` para ejecutarlo como la consola en la barrera. Se descartan los comandos de una llamada fallida. Instancia global. Requiere `console`, que solo concede el operador. | `bad_argument` si la línea está vacía o contiene un salto de línea; `budget_exceeded` si la llamada agota su presupuesto de efectos. |
| `permission_register(node, granted_to)` | Registra un nodo con su `PermissionDefault`. Registrarlo otra vez cambia su valor predeterminado. `@permission` la llama. Instancia global, solo durante la carga. | `bad_argument` para un nodo no válido o un valor predeterminado mayor que 5. `conflict` para un nodo que registró otro plugin. `wrong_phase` después de la carga. |
| `permission_check(player, node)` | Si el jugador tiene el nodo: 1 para sí, 0 para no. Pregunta al proveedor de permisos, si hay uno reclamado, y si no se guía por el valor predeterminado y el nivel de operador del jugador. En una región, en la instancia global y en el ámbito net. | `bad_handle` para un handle que no es de un jugador. `stale_handle` para un jugador que el servidor no conoce. `denied` dentro de la propia comprobación de un proveedor de permisos. |

Durante la carga, llama a `permission_register_namespace("homes.warp", granted_to)` para dar un valor predeterminado a los nodos de destinos que se creen después, como `homes.warp.spawn`. Usa el ID de tu plugin o un nodo dentro de él, separado por puntos. El prefijo en sí no se concede. Tiene prioridad una respuesta explícita del proveedor, después un registro exacto y, por último, el espacio de nombres coincidente más largo.

Referencia (en inglés): [comando](../../../../../docs/plugins/api/command.md), [permiso](../../../../../docs/plugins/api/permission.md).
