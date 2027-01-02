---
title: Datos y configuración
description: Cómo guardar registros por jugador, entidad, chunk, mundo o para el plugin con @save y @session, y leer el config.toml del plugin con @config.
---

# Datos y configuración

El host guarda los datos de un plugin por él: registros NBT que pertenecen a un jugador, una entidad, un chunk, un mundo o la instancia global del plugin. Un registro se mueve con su dueño de una región a otra, y los registros guardados se escriben junto al mundo cuando este se guarda. Un plugin nativo no conserva estado propio entre llamadas, salvo en una [instancia live](live-instance.md), así que todo lo que deba recordar va aquí. Sus ajustes van en `plugins/<id>/config.toml`, que el host lee y el plugin rellena con sus valores predeterminados.

## Ejemplo {#example}

Cada jugador recibe un saludo con el número de veces que ha entrado. El saludo sale de la configuración.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{Owner, config, on, plugin, save}
import calcite.kit.{Event, Text, tell}

@plugin(id: "visits", name: "Visits", version: "0.1.0")
pub struct Visits {
    config: Config
    tally: Tally
    join: Join
}

@config
pub struct Config {
    /// Shown before the number of visits.
    pub greeting: String = "Welcome back"
}

@save(per: Owner.Player)
pub struct Tally {
    pub visits: i64 = 0
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    var tally = try Tally.of(ctx, player)
    tally.visits += 1
    try tally.put(ctx, player)
    let cfg = try Config.get(ctx)
    try tell(ctx, player, Text.plain("{cfg.greeting}, visit {tally.visits}"))
}
```

El plugin solicita `events` y `persistence` en `plugin.toml`, que se conceden al solicitarlas. En la primera ejecución el host escribe `plugins/visits/config.toml` con el valor predeterminado:

```toml
# Shown before the number of visits.
greeting = "Welcome back"
```

## Dueños y duración {#owners-and-lifetimes}

Un registro se encuentra por su dueño, su duración y su nombre. El dueño es un `DataOwner` y una clave:

| Dueño | Clave | Se identifica por |
| --- | --- | --- |
| `global` | 0 | El plugin. |
| `player` | Un handle de jugador | El UUID del jugador, así que vuelve a estar ahí cuando el jugador entra de nuevo. |
| `entity` | Un handle de entidad | El UUID de la entidad. |
| `chunk` | Un handle de chunk | El mundo y la posición del chunk. Se mueve con el chunk cuando las regiones se dividen y se unen. |
| `world` | Un handle de mundo | El nombre del mundo. |

Una clave `entity` es el handle de una entidad de cualquier mundo, o de una que la misma llamada acaba de generar. La entidad de un jugador cuenta como el jugador, y una parte de un dragón del End como el dragón. Los registros guardados de una entidad se eliminan cuando desaparece para siempre: muerta, desaparecida por despawn o descartada, esté o no cargado el plugin en ese momento. Si el mundo rechaza una entidad generada por una llamada, sus registros guardados se eliminan a los 30 segundos. Se conservan cuando se descarga con su chunk o cambia de dimensión. Un loro que se posa en el hombro de un jugador se descarta, así que sus registros se eliminan. Una clave de chunk es un handle de [`chunk_at`](worlds-and-blocks.md#chunks) o de un evento de chunk.

La duración es un `Lifetime`:

| Duración | Dura |
| --- | --- |
| `saved` | Hasta que se elimina. Se escribe junto al mundo en cada autoguardado y al apagar el servidor, y a través del diario de rescate, así que un fallo nunca lo deja desfasado respecto al mundo. |
| `session` | En memoria hasta que su dueño desaparece (un jugador se desconecta, una entidad desaparece o se descarga, o un chunk o un mundo se descarga) o el servidor se detiene. Un reinicio en caliente lo conserva. El de una entidad o un chunk que no está cargado en ese momento desaparece a los 30 segundos si sigue sin estarlo. |

Los registros guardados están en `plugins-data/<id>/` junto a la carpeta del mundo, nunca dentro, así que los archivos propios del mundo quedan como los escribe vanilla.

## Cuándo se ven las escrituras {#when-writes-are-seen}

Las lecturas de una llamada ven sus propias escrituras al momento. En una región, las llamadas posteriores en esa región las ven durante el resto del tick. Otra región las ve antes de la barrera solo en dos casos: el registro de sesión de un jugador, escrito en una llamada para ese jugador, sigue al handle del jugador, y los registros guardados de un jugador lo siguen de uno de sus comandos al siguiente. La barrera del final del tick aplica las escrituras de cada región en orden ascendente de región, tras lo cual las ven todas las regiones y la instancia global. Por ahora el servidor ejecuta el mundo como una sola región. Las escrituras de la instancia global se aplican cuando su llamada termina. Una llamada que falla descarta sus escrituras.

## Registros con @save y @session {#records-with-save-and-session}

`@save(per: Owner.Player)` se pone en una struct y la convierte en un registro guardado, uno por dueño. `@session` crea un registro de sesión. `per` es `Owner.Global`, `Owner.Player`, `Owner.Entity`, `Owner.Chunk` u `Owner.World`. Cada campo necesita un valor predeterminado, ya que un registro que aún no existe se lee como uno en blanco.

La struct obtiene tres métodos. El parámetro del dueño se omite para `Owner.Global`:

| Método | Hace |
| --- | --- |
| `of(ctx, owner)` | El registro, o uno en blanco si no hay ninguno. |
| `put(ctx, owner)` | Guarda el registro. |
| `clear(ctx, owner)` | Lo elimina. |

Envuelven `load`, `save` y `forget` del SDK, que aceptan cualquier tipo que implemente `Stored` y un `Per`, como `load<RegionCtx, Tally>(ctx, Per.Player(player))`. El nombre de un registro es el nombre de su tipo, así que renombrar la struct empieza un registro nuevo.

Cuando cambian los campos, sube `version`: `@save(per: Owner.Player, version: 2, migrator: "upgrade")`. Un registro guardado con una versión anterior se pasa a la función `@migrate` `upgrade(from: i32, m: mut LinkedMap<String, Tag>) ! String` antes de leerlo. Un campo renombrado puede seguir leyendo su nombre anterior con `@was("old")`. Un registro guardado con una versión más nueva que la del plugin no se lee: `of` escribe el motivo en el log y falla con `bad_layout`.

## Datos persistentes por clave {#persistent-data-by-key}

Usa `calcite.persistent_data` cuando las claves varíen en tiempo de ejecución. `PersistentData.new()` crea un contenedor vacío. `load(ctx, per)` y `save(ctx, per)` usan un registro guardado por plugin y propietario, independiente de `@save`. Pasa un `Per` de `calcite.kit`. Se requiere la capacidad `persistence` y el límite es de 1 MiB por registro. En la instancia global, `load_player` y `save_player` usan un UUID y también funcionan con jugadores desconectados.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.items.{ItemEdit}
import calcite.kit.{Per}
import calcite.persistent_data.{PersistentData}

pub fn mark_rank(ctx: RegionCtx, player: Player, item: mut ItemEdit) ! AbiError {
    let profile = try PersistentData.load(ctx, Per.Player(player))
    let rank = try profile.get_or("craft/rank", 0i32)
    var data = try PersistentData.from_item(ctx, item)
    try data.set("made_at_rank", rank)
    try data.write_item(ctx, mut item)
}
```

Usa rutas como `craft/rank` con letras ASCII minúsculas, dígitos, `_`, `-`, `.` o `/`. En los objetos, `write_item` reemplaza las rutas válidas del espacio de nombres de tu plugin en `custom_data`. Las demás claves se conservan. Se eliminan las claves que tu plugin haya puesto en el objeto después de `from_item`, también con `put_data`. Construye el [objeto editado](inventories.md) antes de escribirlo en una ranura. Los clientes pueden ver estos datos. Conserva los valores de referencia en el servidor.

`set` y `get<T>` usan `Nbt`, que admite listas y contenedores anidados. Usa `set_string` y `get_string` para cadenas, `set_tag` y `tag` para arreglos y otras etiquetas sin procesar. `keys()` devuelve una instantánea. `has` comprueba si existe la ruta y `has_type` comprueba el `DataKind` almacenado. Una ruta ausente devuelve `none` o el valor predeterminado que se pasó a `get_or`. Si el tipo es incorrecto, incluso si solo cambia el ancho de un entero, se obtiene `bad_layout`. Dentro de un registro `@nbt`, un entero más pequeño se amplía, como en el resto de la API.

`copy_to(mut target, false)` conserva los valores existentes. Pasa `true` para sobrescribir los que coincidan. `bytes()` codifica un único compuesto NBT sin nombre con rutas relativas. `read_bytes(bytes)` sustituye el contenido y `read_bytes(bytes, false)` lo combina dando prioridad a los valores entrantes en caso de conflicto. El límite es de 64 contenedores anidados y 2 MiB tanto para los datos codificados como para la memoria contabilizada. Si la importación falla, el contenido queda intacto.

### Datos de una entidad de bloque propia {#data-on-a-custom-block-entity}

Usa `BlockIdentity` con un tipo registrado por tu plugin. Al colocar el bloque, llama a `initialize` con un número de serie positivo nuevo. En una llamada de región posterior, `load_data(ctx, serial)` comprueba el tipo, el mundo, la posición y el número de serie. Devuelve un `PersistentData` vacío si aún no hay registro.

`save_data` requiere `world_write` y sustituye el registro completo cuando la llamada termina bien. Hasta entonces `load_data` devuelve el anterior, así que carga una vez, modifica el registro y guárdalo. Si guardas varias veces en una llamada, vale la última. Usa `remove` o `clear` para quitar claves. La entidad de bloque completa debe caber en 1 MiB; si no, el guardado falla con `budget_exceeded`. Un bloque que ocupe el lugar de este empieza con un registro vacío. Uno que no se puede leer falla con `bad_layout`, y guardar un `PersistentData` vacío lo restablece.

La sincronización está activada por defecto. Registra el tipo con `sync:0b` para excluir el registro de las actualizaciones normales del cliente. Los comandos y las copias de seguridad pueden copiar los datos. Guarda los secretos y verifica la propiedad por separado.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.block_instances.{BlockIdentity}

pub fn set_enabled(ctx: RegionCtx, machine: BlockIdentity, serial: i64, enabled: bool) ! AbiError {
    var data = try machine.load_data(ctx, serial)
    if enabled { try data.set("enabled", true) } else { try data.remove("enabled") }
    try machine.save_data(ctx, serial, data)
}
```

## Llamadas de datos {#data-calls}

Funcionan en una región y en la instancia global, y requieren `persistence`.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `data_read(owner, key, lifetime, name)` | El registro como un compuesto NBT, o bytes vacíos si no hay ninguno. | `bad_argument` para un dueño desconocido, o una clave `global` distinta de 0. `bad_handle` para una clave que no es un handle del tipo del dueño. `stale_handle` para un jugador, una entidad, un chunk o un mundo que el servidor no conoce. |
| `data_write(owner, key, lifetime, name, nbt)` | Guarda el registro. | Como `data_read`, y `bad_argument` para un nombre vacío o de más de 256 bytes, un registro de más de 1 MiB o una duración desconocida. `bad_layout` si `nbt` no es un único compuesto NBT, si al volver a escribirlo una clave o un texto pasaría de 65535 bytes o el registro de 1 MiB, o si uno guardado está anidado demasiado para guardarlo. `io_error` si el archivo guardado del dueño existe pero no se puede leer. |
| `data_remove(owner, key, lifetime, name)` | Elimina el registro. | Como `data_read`, y `bad_argument` para una duración desconocida. `io_error` como en `data_write`. Desde la instancia global, `not_found` si no hay registro. En una región, eliminar un registro que no existe tiene éxito. |

`player_data_read(uuid, name)` y `player_data_write(uuid, name, nbt)` acceden por UUID a los registros guardados de un jugador, aunque no esté conectado, y solo desde la instancia global. Son los mismos registros que da `Owner.Player` con `saved`, y fallan como `data_read` y `data_write`. La lectura de un registro inexistente devuelve bytes vacíos. Escribir para un jugador que nunca ha entrado no crea un perfil ni una sesión. Los registros de sesión necesitan que el jugador esté conectado.

## Configuración {#config}

`@config` se pone en una struct cuyos campos son los ajustes del plugin, cada uno con su valor predeterminado. El comentario `///` de un campo se escribe encima de su clave. Los campos pueden ser `bool`, enteros, `f32`, `f64`, `String`, `List<String>` y `List<i64>`. Un campo marcado con `@derived` no está en el archivo, y el propio `derive(mut self)` de la struct lo fija después de leer el resto.

Al cargar, la struct llama a `write_default_config`: la primera vez escribe los valores predeterminados en `plugins/<id>/config.toml`, y después añade las claves que le falten al archivo, conservando los valores y comentarios del operador. `Config.get(ctx)` devuelve la configuración tal como está en este tick. Las claves que le faltan al archivo tienen su valor predeterminado. Si el archivo tiene un valor del tipo equivocado, `get` escribe el motivo en el log y devuelve todos los valores predeterminados. Una struct que implemente `Configured` se puede leer con `config<C, T>(ctx)` del SDK.

El host lee el archivo cuando se carga el plugin, y de nuevo cuando una [recarga en vivo](reloading.md) carga su nueva versión. Puede preparar una recarga solo del archivo, que surte efecto en la barrera para que todas las regiones y la instancia global vean la misma configuración durante un tick entero, pero nada en el servidor inicia una todavía: fuera de eso, un cambio en el archivo surte efecto cuando el servidor se reinicia.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `config_read()` | El texto de `config.toml` tal como está en este tick. En una región o en la instancia global. | |
| `config_write_default(toml)` | Escribe `toml` como configuración si aún no hay archivo, o añade las claves de él que le faltan al archivo. El archivo se escribe cuando la carga tiene éxito. `@config` la llama. Instancia global, solo durante la carga. | `bad_argument` si `toml` no es TOML. `io_error` si el archivo existente no se puede leer. Un archivo que no se puede escribir se registra en el log. `wrong_phase` después de la carga. |

## Secciones de configuración {#config-sections}

Usa `calcite.configuration` para ajustes anidados o claves que solo se conocen en tiempo de ejecución. Las rutas siguen las reglas de comillas de TOML. `quote` convierte cualquier nombre en una sola parte de la ruta, aunque contenga un punto o una comilla. El valor 3 solo se usa si falta el ajuste. Una ruta no válida, un tipo incorrecto o un valor fuera de rango producen un error.

```calx
import calcite.{AbiError, LOG_LEVEL_WARN, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.configuration.{Section, quote}

fn home_limit(ctx: RegionCtx, world: String) -> i64 ! AbiError {
    let settings = try Section.read(ctx)
    match settings.get_int("worlds.{quote(world)}.homes", 1, 32) {
        ok(limit) => return limit ?? 3,
        err(e) => {
            try ctx.log(LOG_LEVEL_WARN, "config.toml: {e}")
            fail AbiError { code: STATUS_BAD_ARGUMENT }
        },
    }
}
```

`keys()` enumera los nombres de una sección y `paths()`, la ruta de cada clave en todos los niveles. `set_defaults` y `add_default` aportan valores de reserva. `is_set` los ignora y `has` los incluye. `section` devuelve una copia independiente. `set` y `remove` modifican la copia en memoria. `encode()` genera TOML validado sin comentarios ni valores de reserva. Durante la carga, `write_defaults` añade a `config.toml` los valores de la sección que falten en el archivo, incluidos los de reserva.

Conserva un `SectionPath` entre recargas y pasa los ajustes actuales a `read` o `defaults`. Empieza por `SectionPath.root()` o analiza una ruta TOML. `child` añade una clave literal, así que `north.east` nombra un solo grupo en este ejemplo. Usa `parent` para subir un nivel o `relative_to` para obtener la ruta desde una sección superior. `install` pone en la ruta una tabla con una copia de los valores explícitos y reemplaza cualquier valor local que haya allí, aunque no sea una tabla. Conserva los valores predeterminados del destino y deja el archivo intacto.

```calx
import calcite.configuration.{Section, SectionPath}

fn store_group(settings: mut Section, name: String, values: Section) -> String ! String {
    let groups = try SectionPath.parse("groups")
    let target = try groups.child(name)
    try target.install(mut settings, values)
    return target.path()
}
```

Un `SectionPath` también trabaja directamente sobre tus ajustes. `section(settings, path)` busca una sección por debajo y, si no existe, devuelve `none`. `create` crea una con una copia de los valores de otra, o una vacía con `Section.new()`. `set` y `remove` cambian un ajuste de la sección, y `at` da la ruta completa del ajuste para los demás métodos de `settings`, como `get_int`, `set_typed` o `add_default`. La sección superior y todas las demás rutas ven el cambio al instante. Todas estas llamadas fallan si la ruta ya no lleva a una sección. Cuando `create` reemplaza una, las rutas anteriores llevan a la nueva.

```calx
import calcite.configuration.{SavedLocation, Section, SectionPath, quote}
import std.toml.{Toml}

fn add_arena(settings: mut Section, name: String, exit: SavedLocation) -> SectionPath ! String {
    let arena = try SectionPath.root().create(mut settings, "arenas.{quote(name)}", try Section.parse("players = 8"))
    try arena.set(mut settings, "open", Toml.Bool(true))
    let key = try arena.at(settings, "exit")
    try settings.set_typed(key, exit)
    return arena
}
```

Para rutas con otro separador, como `groups/north.east` de un comando, `SectionPath.split(text, '/')` toma cada nombre tal como está escrito. `join('/')` los vuelve a unir y falla si un nombre contiene `/`.

`get_bools` lee un arreglo de booleanos y `get_numbers` uno de enteros o números de coma flotante. Basta un valor del tipo incorrecto para que falle la lectura. `fill_defaults` completa los valores predeterminados que faltan, incluso dentro de las tablas. Conserva intactos los arreglos existentes. Para combinar capas, llama a `set_defaults` con los valores que deben prevalecer y luego a `fill_defaults` con los siguientes. `get_defaults()` devuelve una copia independiente de los valores predeterminados, incluidos los que ocultan los ajustes actuales.

Un valor incorrecto no tiene por qué afectar a los demás. Define los valores predeterminados y llama después a `drop_mistyped()`. Quita cada ajuste cuyo tipo no coincide con el de su valor predeterminado, para que se aplique este último, y devuelve un mensaje sobre cada uno. Un entero sirve donde el valor predeterminado es de coma flotante, y un arreglo debe contener el mismo tipo que el arreglo predeterminado. `set_vector` y `set_location` escriben números de coma flotante, así que pon un punto decimal en sus valores predeterminados, como en `y = 64.0`. Los [ajustes con tipo](#typed-settings) no se comprueban. Los ajustes sin valor predeterminado se conservan y el archivo no cambia. Un valor puede ser del tipo correcto y aun así dar error, como un número fuera de rango. En ese caso, quítalo con `remove` y vuelve a leer para obtener el valor predeterminado.

```calx
import calcite.{AbiError, LOG_LEVEL_WARN, RegionCtx}
import calcite.configuration.{Section}

fn checked_settings(ctx: RegionCtx, defaults: Section) -> Section ! AbiError {
    var settings = try Section.read(ctx)
    settings.set_defaults(defaults)
    for problem in settings.drop_mistyped() {
        try ctx.log(LOG_LEVEL_WARN, "config.toml: {problem}")
    }
    return settings
}
```

Para un arreglo mixto, `array(path)` elige el arreglo completo del archivo, aunque esté vacío. Si falta la clave o el valor es de otro tipo, elige el arreglo predeterminado o devuelve `none` si no lo hay. `array_or(path, fallback)` usa la lista indicada en lugar de los valores predeterminados. Si la omites, usa `[]`. `is_array(path)` solo consulta los valores predeterminados si falta la clave en el archivo. Las rutas no válidas o que atraviesan un escalar siguen dando error.

Este ejemplo conserva los tamaños de oleada de 1 a 64. Con `waves.sizes = [4, "8", false, 0, 4]` devuelve `[4, 8, 4]`.

```calx
import calcite.configuration.{Section}

fn wave_sizes(settings: Section) -> List<i64> ! String {
    let values = try settings.array("waves.sizes") else return []
    return values.i64s().filter(|n| n >= 1 and n <= 64)
}
```

Los métodos de `ConfigArray` omiten las entradas incompatibles, conservan el orden y los duplicados y no vuelven a consultar los valores predeterminados. `strings()` acepta cadenas, números y booleanos. `bools()` acepta booleanos y las cadenas exactas `"true"` y `"false"`. `sections()` solo toma tablas.

`i8s()`, `i16s()`, `i32s()` e `i64s()` comprueban el rango del texto decimal, incluidos los dígitos del plano multilingüe básico (BMP). Al reducir el ancho de un entero se conservan los bits bajos. Para `i8s()`, 128 pasa a −128 y `"128"` se omite. Los números de coma flotante se truncan hacia cero y se limitan a los extremos del rango. NaN da cero. Para obtener 8 o 16 bits, se convierte primero el valor de coma flotante a `i32` y se toman los bits bajos. `f32s()` y `f64s()` aceptan texto numérico, NaN e infinitos. Comprueba que los valores sean finitos si lo necesitas.

`utf16_units()` toma cadenas de una sola unidad UTF-16 y los 16 bits bajos de los números convertidos a `i32`. Devuelve valores `u16`. Edita la lista independiente `items` y guárdala en la instantánea con `settings.set(path, Toml.Array(values.items))`.

Usa `get_rgb` para leer un color de 24 bits como entero. En una tabla con `x`, `y` y `z`, `get_block_pos` exige enteros de 32 bits con signo y `get_vector` acepta números finitos. `get_location` también exige un nombre de mundo en `world`. Los ángulos `yaw` y `pitch` se expresan en grados y valen cero por defecto. Los valores predeterminados pueden completar campos individuales. Si falta el ajuste, recibes `none`. Un ajuste incompleto o de tipo incorrecto produce un error.

```toml
tint = 0x34abde
origin = { x = 2, y = 64, z = -8 }
offset = { x = -0.5, y = 1, z = 0 }
reward = '{id:"minecraft:emerald",count:3}'

[gates.'north.east']
world = "minecraft:overworld"
x = -2
y = 64.25
z = 0.5
yaw = 90
```

Guarda el ID completo de la dimensión en `world`. La búsqueda exige una coincidencia exacta. Para el mundo normal usa `minecraft:overworld`. El nombre abreviado `overworld` no se reconoce. Usa `NamedLocation.capture(ctx, at)` para obtenerlo y `resolve(ctx)` para buscar el mundo cargado cuando necesites la ubicación. La búsqueda nunca carga un mundo. En la misma instantánea, `set_rgb`, `set_block_pos`, `set_vector` y `set_location` reemplazan cada uno el ajuste completo en memoria.

```calx
import calcite.configuration.{NamedLocation, Section, quote}

fn destination(settings: Section, name: String) -> NamedLocation? ! String {
    return try settings.get_location("gates.{quote(name)}")
}
```

`get_argb` lee un color con la opacidad al principio, así que `0x80ff0000` es un rojo semitransparente. `get_uuid` lee un UUID con o sin guiones. `get_timestamp` lee una fecha y hora con desfase respecto a UTC, como `2027-01-05T18:00:00Z`, y devuelve los milisegundos desde 1970, igual que `now_millis` en `calcite.kit`. Si falta el desfase, da error. Para escribirlos están `set_argb`, `set_uuid` y `set_timestamp`.

Cuando estén disponibles los registros de objetos, `settings.get_item(ctx, "reward")` lee una pila completa de una cadena SNBT. Antes de cambiar la instantánea, `settings.set_item(ctx, "reward", item)` comprueba que la pila se conserve al escribirla y volver a leerla. Ambas llamadas usan las comprobaciones de objetos del servidor y limitan el texto SNBT a 2 MiB. Ninguna modifica el inventario.

Si falta el objeto, la lectura devuelve `none`. Los errores de tipo `String` indican la ruta y el problema de análisis o validación. El límite de 64 niveles de anidamiento de contenedores abarca toda la pila, incluida la raíz y sus componentes.

```calx
import calcite.{RegionCtx}
import calcite.configuration.{Section}

fn set_reward_count(ctx: RegionCtx, settings: mut Section, path: String, count: i32) ! String {
    var item = try settings.get_item(ctx, path) else return
    item.set_amount(count)
    try settings.set_item(ctx, path, item)
}
```

`get_text` lee un componente de texto de una cadena SNBT, escrita como para `/tellraw`. `set_text` guarda el componente completo, con sus acciones al hacer clic o pasar el puntero. En ambos casos, el servidor comprueba que sea un componente, y los límites son los mismos que para una pila. El resultado es NBT para llamadas como `player_send`. El texto plano necesita sus propias comillas, como muestra `goodbye`. Para texto con [marcado](calling-the-host.md#ids-and-text) como `<gold>Hello`, lee una cadena y pásala a `Text.parse`.

```toml
welcome = '{text:"Welcome back",color:"gold",hover_event:{action:"show_text",value:"Type /help"}}'
goodbye = '"See you soon"'
starter = ['{id:"minecraft:bread",count:16}', '{id:"minecraft:stone_pickaxe"}']
```

`get_items` y `get_texts` leen un arreglo de cadenas de este tipo, y `set_items` y `set_texts` lo escriben. Una sola entrada no válida hace fallar toda la llamada. El error indica cuál es, por ejemplo `starter[1]` para la segunda. `sections(path)` devuelve cada tabla de un arreglo de tablas como una sección, y `set_sections` las vuelve a escribir sin sus valores predeterminados.

`copy_to(mut target, replace)` combina los valores de una sección con los de otra, tabla por tabla. Con `false`, el destino conserva los suyos y, con `true`, prevalecen los copiados. Un ajuste con tipo siempre se conserva o se reemplaza entero. Los valores predeterminados no se copian. Para hacerlos explícitos, copia la sección que devuelve `get_defaults()`.

Para un registro guardado o un mensaje, `snapshot()` devuelve un `SectionSnapshot` con los valores definidos. Falla si alguno no se conservaría en TOML, como el 30 de febrero, y el registro queda como estaba. `section()` los devuelve para leerlos y editarlos, sin sus valores predeterminados. Aquí, lo que elige cada jugador tiene prioridad sobre los ajustes del archivo.

```calx
import calcite.{AbiError, Player, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.attrs.{Owner, save}
import calcite.configuration.{Section, SectionSnapshot}

@save(per: Owner.Player)
pub struct Preferences {
    pub chosen: SectionSnapshot = SectionSnapshot {}
}

fn preferences(ctx: RegionCtx, player: Player) -> Section ! AbiError {
    let saved = try Preferences.of(ctx, player)
    var settings = saved.chosen.section()
    settings.set_defaults(try Section.read(ctx))
    return settings
}

fn choose(ctx: RegionCtx, player: Player, settings: Section) ! AbiError {
    let ok(chosen) = settings.snapshot() else fail AbiError { code: STATUS_BAD_ARGUMENT }
    try Preferences { chosen: chosen }.put(ctx, player)
}
```

## Ajustes con tipo {#typed-settings}

Cuando un ajuste puede contener cosas distintas, guarda el tipo con él. `set_typed` escribe una tabla con el nombre de su tipo y `typed` lee un valor solo como ese tipo. Si el archivo tiene otro tipo o nada, recibes el valor predeterminado si es del tipo correcto y, si no, `none`. `typed_or(path, fallback)` usa el valor indicado en lugar del predeterminado de la configuración. Un valor siempre se toma entero, así que los predeterminados no completan campos sueltos. `write_defaults` sí lo hace, porque añade cada clave que falta en el archivo. Un `type` correcto con un campo no válido da error.

| Tipo | `type` en el archivo | Campos |
| --- | --- | --- |
| `SavedLocation` | `location` | `x`, `y` y `z` y, si hacen falta, `world`, `yaw` y `pitch` |
| `Direction` | `direction` | `yaw` y `pitch` |
| `Vec3` | `vector` | `x`, `y` y `z` |
| `Color` | `color` | `argb` |
| `PlayerRef` | `player` | `uuid` |
| `SavedItem` | `item` | `snbt` |

```toml
[arena.exit]
type = "location"
world = ""
x = 0.5
y = 64
z = -8.5
yaw = 90

[arena.owner]
type = "player"
uuid = "069a79f4-44e9-4726-a5be-fca90e38aaf5"
```

`capture(ctx, value)` crea un `SavedLocation`, un `PlayerRef` o un `SavedItem`, y `resolve(ctx)` vuelve a encontrar el original: un mundo cargado, un jugador que el servidor ya ha visto o un objeto de los registros. Si no existe, `resolve` falla. `Direction.toward(vector)` y `vector()` convierten vectores en direcciones y viceversa. Un `world` vacío significa que no hay mundo, así que la ubicación de arriba se resuelve con el mundo 0. Conserva la línea, porque `write_defaults` completa un `world` que falte con el valor predeterminado. El ejemplo sitúa la ubicación en el mundo de la arena.

```calx
import calcite.{AbiError, Location, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.configuration.{SavedLocation, Section}

fn arena_exit(ctx: RegionCtx, settings: Section, arena: Location) -> Location ! AbiError {
    let ok(saved) = settings.typed<SavedLocation>("arena.exit") else fail AbiError { code: STATUS_BAD_ARGUMENT }
    let place = saved else return arena
    var at = try place.resolve(ctx)
    if at.world == 0 { at.world = arena.world }
    return at
}
```

Para un tipo propio, implementa `Setting` con un nombre que empiece por el ID de tu plugin. `@toml`, de `std.toml`, escribe la conversión. `set_typed` vuelve a leer la tabla y falla si se ha perdido algo.

```calx
import calcite.configuration.{Setting}
import std.toml.{Toml, toml}

@toml
pub struct Kit {
    pub cooldown: i64 = 300
    pub items: List<String> = []
}

impl Setting for Kit {
    const TYPE = "kits:kit"

    fn to_setting(self) -> Toml ! String {
        return self.to_toml()
    }

    fn from_setting(value: Toml, path: String) -> Kit ! String {
        return match Kit.from_toml_at(value, path) {
            ok(kit) => kit,
            err(e) => fail e.message,
        }
    }
}
```

## Ajustes de ocultación de minerales del servidor {#server-ore-settings}

Solicita `commands` y `ore_settings` en `plugin.toml` (`api_version = "1.68"`) y pide al propietario que [conceda el permiso explícitamente](../guide/configuration.md#anti-xray). Restringe el comando a los administradores. En el manejador de un comando de región, global o de servidor, usa `try ctx.ore_setting("hide-ores", "true")`. Pasa cada clave como máximo una vez por comando.

`hide-ores` y `hide-ores-raycast` admiten `true` o `false`. `hide-ores-decoys` admite `false`, `veins`, `true` (equivale a `veins`) o `full`. `hide-ores-extra-blocks` admite hasta 64 ID de bloques registrados separados por comas, como `vault,trial_spawner`. Una cadena vacía borra la lista. El límite es de 4096 bytes con los espacios de nombres incluidos.

La llamada pone el cambio en cola. Si el manejador termina correctamente sin responder con un error, Calcite guarda los cambios juntos fuera del hilo del tick para el próximo arranque. Consulta el registro para ver los valores anteriores y nuevos o un error de escritura.

Una clave repetida o una escritura pendiente devuelven `conflict`. Una clave o un valor no válidos devuelven `bad_argument`, un bloque desconocido devuelve `not_found` y una llamada fuera de un comando, incluido el autocompletado, devuelve `wrong_phase`. Durante la grabación, la reproducción o el apagado o si la escritura está desactivada, se devuelve `denied`. Se rechazan los ajustes controlados por variables de entorno y las entradas ambiguas del archivo.

## La carpeta de datos {#the-data-folder}

Un plugin que antes era de Java tiene sus archivos en `plugins/<Name>/`, y los lee y escribe en medio de su código. Puede seguir haciendo ambas cosas. `data_folder`, en `plugin.toml`, indica una carpeta de `plugins/`, y las llamadas siguientes trabajan en ella y responden al momento, también en `on_load`:

```toml
id = "sethome"
version = "1.0.0"
api_version = "1.0"
capabilities = ["data_folder"]
data_folder = "SetHome"
```

A un plugin escrito para Calcite le convienen más los registros y la configuración de arriba, o [`async_file`](async-io.md), que no retiene el tick.

El nombre tiene de 1 a 64 letras, dígitos, `_`, `-` y `.`, escrito igual que la carpeta. Un plugin no se carga si su carpeta es la de otro plugin o la del código fuente de alguno, sin distinguir mayúsculas de minúsculas. Si dos plugins indican la misma carpeta, no se carga ninguno: quita uno o pon `data_folder` en `deny` para uno de ellos en `plugins/capabilities.toml`. Con `require-trusted-plugins=true`, el operador debe conceder la capacidad o confiar en el plugin. Calcite pone en la carpeta un archivo llamado `.calcite-owner` con el ID del plugin, que este no puede ver ni cambiar. La consola dice una vez qué carpeta recibe un plugin.

Un plugin tampoco se carga si `plugins/<id>/` tiene el `.calcite-owner` de otro plugin, porque tomaría los archivos de ese plugin por su propia configuración y su paquete de datos. Mueve o borra la carpeta. Para dejar los archivos al plugin nuevo, borra solo `.calcite-owner`.

`data_folder` también puede ser una lista, como `["Vault", "Shop"]`, para un plugin que era varios plugins de Java. Cada nombre sigue las mismas reglas, y entonces una ruta empieza por el nombre de su carpeta: `Vault/config.yml`. `data_folder_rename` puede mover un archivo de una carpeta a otra. Una línea del registro que empieza por `[Vault] ` se muestra con ese nombre en lugar del ID del plugin, y un comando puede llevar delante el nombre de una carpeta: consulta [comandos](commands-and-permissions.md).

| Llamada | Qué hace |
| --- | --- |
| `data_folder_read(path)` | Lee un archivo entero, de hasta 16 MiB. |
| `data_folder_read_part(path, from, length)` | Desde la 1.193, lee hasta 16 MiB de un archivo a partir de un byte. Al final son menos o ninguno. Para archivos de más de 16 MiB. |
| `data_folder_write(path, data)` | Reemplaza o crea un archivo, de hasta 16 MiB. Se escribe junto al archivo y se renombra sobre él, así que un fallo del servidor deja el archivo antiguo o el nuevo. |
| `data_folder_append(path, data)` | Añade datos al final de un archivo, o lo crea. |
| `data_folder_stat(path)` | Un `DataFolderStat`: archivo o carpeta, tamaño y cuándo cambió por última vez. |
| `data_folder_list(path)` | Los nombres de una carpeta, ordenados y separados por un byte cero. |
| `data_folder_make(path)` | Crea una carpeta y las que falten en el camino. 1 si la creó, 0 si ya estaba. |
| `data_folder_remove(path)` | Elimina un archivo o una carpeta vacía. |
| `data_folder_rename(from, to)` | Mueve un archivo o una carpeta. Un archivo reemplaza a otro archivo. |
| `data_folder_space(path)` | Un `DataFolderSpace`: el tamaño del disco, cuánto está libre y cuánto puede llenar el servidor. |
| `data_folder_set_modified(path, modified)` | Establece cuándo cambió por última vez un archivo o una carpeta, en milisegundos desde 1970. |

Funcionan en una región, en la instancia global y en `NetCtx`. Una ruta es relativa a la carpeta, lleva `/` entre los nombres y ocupa como máximo 512 bytes. Una ruta vacía es la propia carpeta, para `stat`, `list`, `make` y `space`. `write`, `append` y `rename` no crean la carpeta donde va el archivo. Cuando una llamada falla, `last_error` dice por qué, por ejemplo `plugins/SetHome/homes.yml: not found`:

| Estado | Cuándo |
| --- | --- |
| `not_found` | No existe el archivo o una carpeta del camino. |
| `denied` | La ruta sale de la carpeta o pasa por un enlace, el sistema la rechaza, el archivo es de solo lectura o es `plugin.toml` directamente en la carpeta. |
| `io_error` | Cualquier otra cosa: un disco lleno, una carpeta donde se espera un archivo, una carpeta que no está vacía o un archivo de más de 16 MiB leído entero. |
| `budget_exceeded` | El plugin ha hecho 4096 llamadas o movido 64 MiB en este tick, o este tick ha esperado 15 segundos por los archivos y [chunks](calling-the-host.md) de los plugins, todos juntos. Es menos si `crash-hang-seconds` o `max-tick-time` equivale a menos de 25 segundos. En `on_load` y `on_unload`, y en cada tick de un plugin con [`hold_tick`](capabilities-and-budgets.md), son 65 536 llamadas y 1 GiB. La carga y la descarga no tienen límite de tiempo mientras el servidor arranca y se detiene. |

Desde la 1.193, `world_folder_stat(path)` y `world_folder_list(path)` dicen lo mismo de la carpeta del mundo del servidor, para un plugin que busca mundos ahí: `dimensions/minecraft/the_nether` es la carpeta del Nether. Un mundo abierto tiene sus carpetas `region`, `entities`, `poi` y `data` antes de que se guarde algo en ellas. Dan nombres, tamaños y fechas, nunca el contenido de un archivo, y fuera de `dimensions` solo lo que hay directamente en la carpeta del mundo.

Con la capacidad `world_files`, un plugin, como uno que hace copias de seguridad, ve toda la carpeta del mundo y puede leerla: `world_file_open(path)` da un número, `world_file_read(file, from, length, wait)` partes del archivo y `world_file_close(file)` lo suelta. Lo que lee es una copia que hace el servidor, así que un archivo de región está entero por mucho que tarde el plugin y se guarde lo que se guarde mientras tanto ([D3000](../../../../decisions/D3000.md)). Hasta que la copia está lista, una lectura devuelve `pending`, o la espera con `wait`, que retiene el tick. Cada archivo está entero por sí mismo. Para una copia de seguridad cuyos archivos sean todos del mismo momento, usa `save-off` y `save-all flush` antes y `save-on` después. Un plugin tiene como mucho 16 archivos abiertos. Las copias ocupan juntas como mucho 1 GiB, salvo una que esté abierta sola, y siempre dejan 1 GiB libre en el disco. El secreto del mundo para `seed-protection`, `worldgen_secret.dat`, no se muestra: quien lo tiene puede calcular dónde están las menas. Guarda tú una copia junto a tus copias de seguridad. Una grabación guarda cuántos bytes se leyeron y su suma de verificación, no lo que contenían, así que una reproducción que llega a una lectura deja de ser igual desde ahí.

El servidor espera al disco, como hace Paper, así que un disco lento produce un tick lento. Ese tiempo no se le cobra al plugin: no cuenta para sus [presupuestos](capabilities-and-budgets.md#what-a-budget-measures) ni puede hacer fallar una llamada.

Lo que escribe una llamada se conserva aunque la llamada falle después. Mientras una [recarga](reloading.md) carga una versión nueva, o el proceso nuevo de un reinicio en caliente está a prueba, los cambios se guardan en memoria, donde las llamadas del propio plugin los ven, y se escriben cuando toma el relevo. Una grabación guarda el resultado de cada llamada, incluido el contenido de los archivos salvo los de un mundo, y una reproducción no lee ni escribe nada.

Si la carpeta se llama igual que el ID del plugin, sin distinguir mayúsculas, no se lee ningún paquete de datos de `plugins/<id>/data/`.

Desde la 1.193, la misma capacidad da a un plugin bases de datos SQLite en su carpeta de datos, como el `homes.db` que tenía en Paper, con las [llamadas de base de datos](api/database.md). Son para código que trae su propio controlador de base de datos: a un plugin escrito para Calcite le conviene más [`async_sql`](async-io.md). Siguen las reglas de la carpeta para las rutas y sus límites de bytes y de tiempo, pero no cuentan entre sus llamadas. Una sentencia que sigue en marcha cuando se agota el tiempo del tick termina con el `interrupted` de SQLite, y una en `on_load` o `on_unload` mientras el servidor arranca o se detiene tiene 10 minutos. Una llamada con `later` retrasa el tick 5 ms como máximo, que comparten todos los plugins, y después sigue fuera de él. SQLite escribe el archivo por sí mismo, así que lo que una versión nueva cambia mientras se carga o está a prueba no se guarda en memoria: está en el archivo enseguida, también si esa versión no toma el relevo. Las bases de datos de la versión antigua se cierran cuando la nueva lo toma.

| Llamada | Qué hace |
| --- | --- |
| `database_open(path, flags)` | Abre un archivo, o una base de datos en memoria si la ruta está vacía. |
| `database_run(database, sql, later)` | Ejecuta todas las sentencias del texto, sin devolver sus filas. |
| `database_prepare(database, sql)` | Compila una sentencia e indica qué parámetros y columnas tiene. |
| `database_step(statement, start, values, most, later)` | Continúa una sentencia y devuelve sus siguientes filas. |
| `database_result(call, wait)` | Devuelve la respuesta de una llamada que siguió fuera del tick. |
| `database_columns(statement)` | Indica la tabla y el tipo de cada columna. |
| `database_reset(statement, drop)` | Hace que una sentencia empiece de nuevo, o la descarta. |
| `database_set(database, setting, value)` | Fija cuánto espera un bloqueo o uno de los límites de SQLite, o detiene lo que está en marcha. |
| `database_copy(database, name, path, restore)` | Copia una base de datos a un archivo, o un archivo sobre ella. |
| `database_close(database)` | Cierra una base de datos. |

Los datos de los plugins son independientes de dónde se guardan los chunks del mundo. Un plugin también puede guardar los chunks de los mundos creados con `world_create`: consulta [cómo crear mundos](worlds-and-blocks.md#storage) y el [contrato del proveedor de almacenamiento del mundo](../../../../../docs/plugins/STORAGE.md) (en inglés).

Referencia (en inglés): [datos](../../../../../docs/plugins/api/data.md), [configuración](../../../../../docs/plugins/api/config.md), [carpeta de datos](../../../../../docs/plugins/api/data_folder.md).
