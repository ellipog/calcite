---
title: Registros
description: Cómo añadir bloques, objetos, tipos de entidad, recetas y otras entradas de registro al cargarse un plugin, y cómo los ven los clientes.
---

# Registros

Un plugin añade entradas a los registros del juego mientras se carga, antes de que se cargue el mundo: bloques con sus estados, objetos, tipos de entidad y demás. Las entradas nuevas se añaden al final de cada registro. El ID numérico de una entrada personalizada va después de todas las entradas de vanilla de su registro, así que ningún ID de vanilla se mueve, y las partidas guardadas nombran las entradas por su ID con espacio de nombres, así que un mundo conserva sus bloques y objetos personalizados cuando una actualización del plugin los numera de otra forma. Una vez cargados los plugins, los registros quedan congelados, salvo que una [recarga en vivo](reloading.md) puede añadir o actualizar ciertas entradas como se indica más abajo si el operador configuró `plugin-reload-registry-policy=reconfigure`.

## Ejemplo {#example}

Un bloque de lámpara que se comporta como una lámpara de redstone, con una propiedad `lit`, y el objeto que lo coloca.

```calx
import calcite.attrs.{block, item, plugin}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    lamp: Lamp
    lamp_item: LampItem
}

@block("lamps:lamp", template: "minecraft:redstone_lamp")
pub struct Lamp {
    pub lit: bool = false
}

@item("lamps:lamp", base: "minecraft:redstone_lamp")
pub struct LampItem {
    pub block: String = "lamps:lamp"
}
```

| Atributo | Registra |
| --- | --- |
| `@block(id, template:)` | Un bloque que se comporta como `template` (por defecto `minecraft:stone`). Cada campo es una de sus propiedades: un `bool` tiene los valores `false` y `true`, un entero los de `@range(min, max)`, que caben en su tipo y, si empiezan dentro de un `i32`, no pasan de 2.147.483.647, y un `String` los de `@values("a", "b")`, escritos con minúsculas, dígitos y `_`. El valor por defecto de cada campo es un literal, y esos valores forman su estado por defecto. Un bloque tiene como máximo 65.536 estados. |
| `@item(id, base:)` | Un objeto cuyas claves de definición son sus campos con sus valores por defecto: `max_stack` (`i32`), `components` (un `String` con el SNBT de un compuesto, como `#"{'minecraft:rarity': 'rare'}"#`), `block`, `base` y `crafting_remainder` (`String`), `can_fit_inside_container` (`bool`), `creative`, `swings` y `breaks_blocks` (`bool`), `use_duration` (`i32`), `callbacks` (una `List<String>` de literales), `storage`, `reloadable` y `retired` (`bool`). `base` puede ser el argumento en lugar de un campo. Un campo con otro nombre u otro tipo, o un valor que el servidor rechaza, como un `max_stack` fuera de 1 a 99 o un `block` o `base` que no es un ID, hace fallar la compilación. |
| `@entity(id)` | Un tipo de entidad, de la misma forma, con `template` y `display` (`String`), `width`, `height` y `eye_height` (`f32`), `category` (`String`), `tracking_range` y `update_interval` (`i32`), `fire_immune`, `summonable`, `sync_velocity`, `no_gravity`, `no_physics`, `saved`, `solo_rider`, `attached`, `pickable` e `ignore_rider_moves` (`bool`), `pick_item` (`String`), `held` (un `String` con el SNBT de una lista de 3 números), `mob` (un `String` con el SNBT de un compuesto), `data` (un `String` con el SNBT de una lista de compuestos de ranuras) y `callbacks` (`List<String>`). El servidor comprueba el `codec` de una ranura de `data`, y que su `default` encaje en él, al cargar el plugin. |
| `@fluid(id)` | Un fluido cuyas claves de definición son sus campos con sus valores por defecto: `block` y `bucket` (`String`), `tick_rate`, `spread` y `slope_distance` (`i32`), `source_conversion` (`bool`), `turns_lava` (`List<String>`), `physics` (`String`: `none`, `water` o `lava`), `fall_distance` (`f32`) y `translation_key` (`String`, la clave que el cliente traduce para su nombre, por defecto la de su bloque). Las definiciones de `REGISTRY_FLUID` toman las mismas claves. |

Las claves que un campo no puede dar, como la `resistance` de un bloque o su señal de redstone en algunos estados, se registran con `registry_register` y `block_states_register` en una parte propia. La misma lámpara, tan resistente a las explosiones como la piedra y con una señal de redstone de 15 cuando está encendida:

```calx
import calcite.{AbiError, GlobalCtx, REGISTRY_BLOCK, REGISTRY_ITEM, STATUS_BAD_ARGUMENT}
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    content: Content
}

pub struct Content {}

impl Part for Content {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        let lamp = try ctx.registry_register(REGISTRY_BLOCK, String("lamp"), try nbt(#"{template: "minecraft:redstone_lamp", resistance: 6.0f, item: "lamps:lamp"}"#))
        _ = try ctx.block_states_register(lamp, try nbt(#"{properties: {lit: ["false", "true"]}, states: [{when: {lit: "true"}, weak: 15}]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("lamp"), try nbt(#"{block: "lamps:lamp", base: "minecraft:redstone_lamp"}"#))
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

Registrar requiere la capacidad `registries`, que el servidor concede cuando `plugin.toml` la pide, salvo que el operador la deniegue. Con `require-trusted-plugins=true`, el operador tiene que añadir el plugin a `trusted-plugins` o concedérsela ([capacidades](capabilities-and-budgets.md#capabilities)):

```toml
# plugins/capabilities.toml
[plugins.lamps]
grant = ["registries"]
```

## Llamadas {#calls}

Estas llamadas solo funcionan en la instancia global mientras se carga el plugin. `recipe_register` y `loot_table_add` tienen secciones propias: [recetas](#recipes) y [tablas de botín](#loot-tables).

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `registry_register(registry, name, definition)` | Añade una entrada a un registro `REGISTRY_*` y devuelve su handle. `name` está en el espacio de nombres del plugin, su ID: `lamp` y `lamps:lamp` son lo mismo. `definition` es un compuesto NBT con las claves de abajo. | `missing_capability` sin `registries`. `wrong_phase` después de la carga. `bad_argument` para un registro que no existe, un nombre que no es un ID, está en otro espacio de nombres o está reservado (en `minecraft` o `calcite`, o una entrada que vanilla tiene), o una definición que no es un compuesto NBT o no se puede leer, para un objeto sin `base` sin `modded_clients`, para un bloque con un `shown` que no es un estado de bloque de vanilla, y para un bloque que un cliente de vanilla predeciría de otra forma de como lo tiene el servidor sin `modded_clients`. `last_error` dice qué falla en una definición. `conflict` para un nombre que ya está ocupado. `budget_exceeded` para una definición demasiado grande para la llamada. |
| `block_states_register(block, properties)` | Da a un bloque personalizado sus estados y devuelve el ID del primer estado. Los demás siguen en orden de base mixta, con las propiedades en orden de nombre y la última cambiando más rápido. | `missing_capability`. `wrong_phase` después de la carga, para un bloque cuyos estados ya se dieron, o cuando ya se registró el bloque siguiente. `bad_handle` para un handle que no es un bloque personalizado. `denied` para el bloque de otro plugin. `bad_argument` para propiedades que no se pueden leer, un `shown` que no es un estado de bloque de vanilla o, sin `modded_clients`, un estado que un cliente de vanilla predeciría de otra forma de como lo tiene el servidor. `budget_exceeded`. |

`properties` es un compuesto con `properties`, la lista de valores de cada propiedad; `default`, los valores del estado predeterminado; y `states`, una lista de compuestos, cada uno con `when`, los valores de propiedad con los que coincide, y las claves de bloque de luz, forma y señales que esos estados tienen propias. Los nombres y valores de las propiedades son letras ASCII, dígitos, `_`, `-`, `.` y `+`, que un comando lee sin comillas. Un bloque puede tener hasta 65.536 estados. Los valores que suben de uno en uno desde un `i32`, como `0`, `1` y `2`, forman una propiedad entera, que guarda un `i32`, así que los valores que empiezan en 2.147.483.647 o antes y lo pasan se rechazan con `bad_argument`. Los estados de un bloque también pueden ir en su definición con las mismas claves. Dalos antes de que se registre el bloque siguiente: un bloque al que no se le dan tiene un solo estado.

`id_resolve` encuentra las entradas personalizadas por nombre, igual que encuentra las de vanilla.

Un `calcite.registry_sets.RegistrySet` guarda entradas de un registro en el orden en que las añadiste. `add` y `add_entry` devuelven false si la entrada ya existe. `names` da una copia de los nombres. `entries` los resuelve para la llamada actual.

Usa `from_nbt` y `to_nbt` para predicados que aceptan un nombre, una lista de nombres o una etiqueta como `#minecraft:logs`. La etiqueta se conserva. `contains` consulta los paquetes actuales con `id_in_tag`. Puede fallar durante la carga o si la etiqueta es desconocida. Para una etiqueta, `names` devuelve `none` y `entries` devuelve `unsupported`. `entries` da `not_found` si una recarga quitó uno de los nombres. `contains` sigue funcionando con los demás. En una [instancia live](live-instance.md), `live_tag` enumera el contenido de una etiqueta. En una llamada `"feature"` solo se pueden comprobar etiquetas de bloques, y una etiqueta que no existe no contiene nada.

```calx
import calcite.{AbiError, REGISTRY_BLOCK, RegionCtx, RegistryEntry}
import calcite.registry_sets.{RegistrySet}

fn accepts(ctx: RegionCtx, block: RegistryEntry) -> bool ! AbiError {
    let logs = try RegistrySet.tag(REGISTRY_BLOCK, "minecraft:logs")
    return try logs.contains(ctx, block)
}
```

En una instancia live de un plugin nativo, `set.snapshot(ctx)` expande una etiqueta en el orden de los paquetes o comprueba una lista explícita en el orden de inserción. El `RegistrySnapshot` resultante conserva cada nombre una sola vez. Una etiqueta vacía es válida. Si falta la etiqueta, se obtiene `not_found`. Las tablas de botín y las dimensiones devuelven `unsupported`. La instantánea de una etiqueta omite los objetos retirados y conserva el orden de las demás entradas. Para listas explícitas, `set.explicit_snapshot(ctx)` funciona en cualquier ámbito, también en WebAssembly.

Consulta el tamaño con `len()`, recorre `names()` o busca un nombre guardado con `contains_name`. Usa `contains(ctx, entry)` para comprobar un identificador de la llamada actual y `entries(ctx)` para volver a resolver todos los nombres. Si falla uno, no se devuelve una lista parcial. Una instantánea guardada en la instancia live conserva sus nombres tras `/reload`. Toma otra instantánea del conjunto original para ver los cambios. `/plugin reload` sustituye la instancia live y descarta sus instantáneas.

`intersection` y `difference` mantienen el orden del conjunto de la izquierda. `union` añade los nombres nuevos en el orden en que aparecen a la derecha. Mezclar registros devuelve `bad_argument`, incluso con instantáneas vacías.

```calx
import calcite.{AbiError, LiveCtx, REGISTRY_BLOCK}
import calcite.registry_sets.{RegistrySet}

fn available_logs(ctx: LiveCtx, excluded: RegistrySet) -> List<String> ! AbiError {
    let logs = try RegistrySet.tag(REGISTRY_BLOCK, "logs")
    let all = try logs.snapshot(ctx)
    let skip = try excluded.snapshot(ctx)
    return (try all.difference(skip)).names()
}
```

## Elegir variantes de animales {#choosing-animal-variants}

Una vez cargado el plugin, `ctx.synced_entry_name("cat_variant", "black")` devuelve `minecraft:black` si la entrada está activa. La consulta usa el registro sincronizado vinculado a la llamada. Tener un archivo en disco no basta para activar una entrada. Un nombre que falta o un registro ajeno a este conjunto devuelve `not_found`.

Usa `calcite.variants` en una región o con `whole_world` para elegir [variantes registradas](live-instance.md#animal-variants) de un gato, una gallina, una vaca, una rana, un cerdo, un lobo o un nautilo zombi existente. `AnimalVariants.read` lee todo el NBT de la entidad. `VariantEdit` comprueba cada valor de `skin` y `sound` según la especie antes de poner en cola una única modificación con `world_write`. Las ranas y los nautilos zombis solo admiten la apariencia.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.variants.{Animal, AnimalVariants, VariantEdit}

pub fn black_cat(ctx: RegionCtx, cat: Entity) ! AbiError {
    let current = try AnimalVariants.read(ctx, cat)
    if current.animal != Animal.Cat or current.skin == "minecraft:black" { return }
    try (VariantEdit { skin: some(String("black")) }).apply(ctx, cat)
}
```

Los campos omitidos conservan su valor. Si la llamada tiene éxito, el cambio queda en cola. Vuelve a leer el animal en una llamada posterior para confirmar el resultado. Un animal generado antes en la misma llamada todavía no se puede leer ni cambiar y da `stale_handle`. En ese caso, indica su `variant` en el NBT de `entity_spawn`.

## Eventos de juego {#game-events}

En cualquier ámbito, usa `ctx.id_resolve(REGISTRY_GAME_EVENT, "minecraft:step")` para obtener el identificador de un paso. Pásalo a `ctx.game_event_info` para leer su alcance (`range`) de 16 bloques y su frecuencia (`frequency`) de 1. La consulta no requiere permisos adicionales. Un plugin en vivo puede enviar el evento con `live_game_event`.

El alcance determina en qué secciones de chunk busca el servidor. Cada receptor también comprueba su propia distancia. Usa `id_in_tag` para consultar las etiquetas actuales de los paquetes de datos. Una frecuencia de 0 indica que el evento carece de frecuencia de vibración.

Desde la API 1.122 un plugin puede dar alcance y frecuencia a sus propios eventos. Al cargar, pasa a `registry_register` el registro `REGISTRY_GAME_EVENT`, el nombre `bell` y este compuesto NBT.

```snbt
{notification:{radius:8,frequency:4}}
```

Con el espacio de nombres `camp` el ID es `camp:bell`. Para que los sensores oigan la campana, añade ese ID a `data/minecraft/tags/game_event/vibrations.json` en un paquete de datos. Un plugin en vivo puede llamar a `live_game_event` con ese ID. Al recargar, se usan las etiquetas de los nuevos paquetes.

Un `radius` de 16 basta para todos los oyentes del juego. Un sensor de sculk oye hasta 8 bloques de distancia, y un sensor calibrado, un warden o un allay hasta 16. Uno mayor solo da al servidor más secciones de chunk que recorrer. En un plugin hecho para una API anterior, ese `notification` se queda en simples datos y el servidor registra un aviso.

Las versiones anteriores de la API y las definiciones sin `notification` solo reservan el nombre. Leer los ajustes devuelve `unsupported` y enviar el evento devuelve `not_found`.

## Efectos y pociones {#effects-and-potions}

Usa `calcite.status_effects` en cualquier ámbito. `EffectType.read(ctx, speed, 1)` (`effect_info`) devuelve el color y la categoría de Velocidad II. La lista `modifiers` indica cuánto cambia la velocidad de movimiento. `potion_effects(ctx, potion, 0.5f32)` devuelve una `List<ItemEffect>` con las duraciones reducidas a la mitad y redondeadas hacia abajo, con un mínimo de un tick. Usa `effect(ctx, dose)` para consultar la definición del efecto con la intensidad de esa dosis. Las llamadas usan identificadores del registro. No aplican efectos ni incluyen los efectos personalizados del frasco.

## Archivos de etiquetas {#tag-files}

Usa `calcite.tag_files` para escribir una etiqueta en un paquete de datos. Guarda el JSON de `tools_file` en la ruta devuelta, `data/garden/tags/item/tools.json`. Escribe `TagEntry.id` sin el prefijo `#`. Usa `tag: true` para incluir otra etiqueta del mismo registro y `required: false` para omitir una referencia que no exista.

```calx
import calcite.{AbiError}
import calcite.pack_entries.{pack_path}
import calcite.tag_files.{TagEntry, TagFile}
import std.json.{Json}

pub fn tools_file() -> (String, Json) ! AbiError {
    let tools = TagFile {
        values: [
            TagEntry { id: "minecraft:shears" },
            TagEntry { id: "minecraft:hoes", tag: true },
            TagEntry { id: "orchard:pruner", required: false },
        ],
    }
    return (try pack_path("tags/item", "garden:tools"), try tools.json())
}
```

`TagFile.read` y `TagFile.json` conservan el orden y las referencias repetidas de cada archivo. Si se omite el espacio de nombres, se usa `minecraft`. El servidor combina los paquetes en orden, expande las etiquetas anidadas y conserva la primera aparición de cada entrada. Usa `replace: true` para descartar las aportaciones de paquetes anteriores y `live_tag` para consultar los miembros actuales.

## Listas de diálogos {#dialog-lists}

Usa `calcite.dialog_lists` para crear un menú de un paquete de datos. Guarda el JSON devuelto en `data/garden/dialog/guide.json` y define la etiqueta en `data/garden/tags/dialog/trails.json`. Para recibir la respuesta en tu plugin, consulta los [diálogos virtuales](virtual-objects.md#dialogs).

```calx
import calcite.{AbiError}
import calcite.dialog_lists.{DialogList, DialogRef, Dialogs}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn guide_file() -> (String, Json) ! AbiError {
    let trails = DialogList { title: Json.Str("Trails"), dialogs: Dialogs.Tag("garden:trails") }
    let guide = DialogList {
        title: Json.Str("Guide"),
        dialogs: Dialogs.Entries([
            DialogRef.Named("minecraft:server_links"),
            DialogRef.Inline(try trails.json()),
        ]),
        columns: 1,
    }
    return (try pack_path("dialog", "garden:guide"), try guide.json())
}
```

`Dialogs.Tag` acepta el ID de una etiqueta para toda la lista sin el `#`. `Dialogs.Entries` conserva el orden y las repeticiones de los diálogos nombrados y los definidos en línea. `DialogList.read` también admite una lista vacía o un único destino. `json` escribe un destino único sin envolverlo en una lista. Los nombres y las etiquetas sin espacio de nombres usan `minecraft`.

`columns` vale 2 por defecto y debe ser positivo. `button_width` vale 150 por defecto y admite valores de 1 a 1024. Para usar `after_action` con el valor `none`, pon `pause` en false. `DialogList.live` lee por ID el archivo seleccionado del paquete. Al cargar los paquetes, el servidor resuelve los ID y las etiquetas y valida el texto enriquecido, las acciones, los elementos del cuerpo y las entradas.

`/reload` vuelve a leer las etiquetas y conserva las definiciones de diálogo cargadas al iniciar el servidor. Si editas un archivo de diálogo, `DialogList.live` puede leer la nueva versión. Los jugadores seguirán recibiendo la anterior hasta que se reinicie el servidor.

Para mostrar una lista con [`dialog_show`](virtual-objects.md#pause-screen-dialogs) o abrirla desde la pantalla de Esc, convierte su JSON en NBT con `to_bytes(parse_snbt("{json}")!)`. `to_bytes` está en `calcite.kit` y `parse_snbt` en `std.nbt`. Ambas llamadas aceptan hasta 64 niveles de anidamiento. Un archivo de paquete de datos puede tener más.

## Qué se puede registrar {#what-can-be-registered}

| Registro | Claves de la definición |
| --- | --- |
| `REGISTRY_BLOCK` | `template`, el bloque de vanilla cuyo comportamiento tiene (por defecto `minecraft:stone`); `shown`, el estado de vanilla que ven en su lugar los clientes de vanilla, como `minecraft:oak_slab[type=top]`; `hardness`, `resistance`, `sound`; `light` y `opacity`, de 0 a 15; `collision` y `outline`, listas de cajas `[x0, y0, z0, x1, y1, z1]` en dieciseisavos de bloque; `support`, también cajas, la forma por la que se guía lo que se apoya en él o cuelga de él (por defecto la de su colisión); `ignite` y `burn`, de 0 a 255, la probabilidad de que el fuego de al lado lo prenda y lo consuma (por defecto la de su plantilla); `weak`, `strong` y `conductor`, su señal de redstone; `analog`, si un comparador lo lee (por defecto lo de su plantilla); `loot_table`, lo que suelta (por defecto la de su propio ID, `<namespace>:blocks/<path>`, si la tiene el paquete de datos del plugin o el de un mundo, y si no la de su plantilla; `minecraft:empty` para nada), y `tool`, si solo suelta algo con la herramienta adecuada; `push`, lo que le hace un pistón: `push_pull`, `push`, `popped`, `immoveable` o `ignore_entity`; `bounce`, qué parte de una caída devuelve, de 0 a 1; `replaceable`, `random_ticks`; `solid`, si impide el movimiento, de modo que la lluvia se detiene en él y los mobs lo cuentan como la cima de una columna (por defecto, si tiene `collision`); `suffocates`, si se asfixia quien tiene la cabeza dentro, `burns`, si la lava lo prende, y `map_color`, el número de su color en los mapas (cada uno, por defecto, el de su plantilla); `skylight`, si la luz del cielo lo atraviesa entera, `occludes`, `shape_occludes` y `occlusion`, las caras que cubre como bits en el orden de las direcciones, que son la forma en que tapa la luz y a sus vecinos (por defecto lo de su plantilla); `fluid`, el fluido que contiene, y `fluid_level`, 0 para una fuente, de 1 a 7 cada vez menos y 8 para el que cae; `air`; `fall_damage`, la parte de una caída sobre él que queda para hacer daño, de 0 a 1; `landing_particles`, si lo que cae en él levanta su polvo (por defecto true); `friction`, lo resbaladizo que es; `passes_power`, si transmite la energía que lo rodea donde es un `conductor` (por defecto true); `wire`, los lados desde los que se le conecta el cable de redstone, 1 desplazado por la dirección del cable hacia él (0 abajo, 1 arriba, 2 norte, 3 sur, 4 oeste, 5 este) y 64 para el cable un bloque más arriba o más abajo; `pathfindable`, si las rutas de los mobs pasan por él; `picked`, el objeto que se obtiene al seleccionarlo; `absorbs`, los tipos de objetos lanzados, como `minecraft:egg`, que desaparecen al golpearlo sin que ocurra nada más; `no_flow`, el eje, `x` o `z`, por el que no fluye un fluido situado encima, o tres pasos de -1 a 1 hasta el bloque cuyo `no_flow` toma; `plain_rail`, si es un raíl que solo hace lo que hacen todos los raíles, haga lo que haga de más su plantilla; `door`, si es una puerta `wooden`, una `iron` o una `trapdoor` para los mobs, las cargas de viento y las escaleras de mano, que se guían por sus `open`, `half`, `facing` y `powered` y hacen que lo abra su plugin, con su callback `open`; `collision_for`, un compuesto con su colisión para un `player`, un `item` y una `minecart` donde es otra para ellos; `scaffold`, si su colisión es solo para lo que está encima y no baja, como la del andamio, donde agacharse sirve para bajar; `counts_as`, la clave de los datos guardados de su entidad de bloque con el estado de bloque (`{id, properties}`) que cuenta en su lugar para lo resbaladizo, duro, ruidoso y resistente a explosiones que es, qué lo excava, cómo amortigua una caída, qué rompen los jefes y si potencia una mesa de encantamientos; `turned`, `left_right` y `front_back`, [en qué se convierten sus estados](#blocks-that-turn) cuando una estructura los gira o los refleja; `own_shape`, si el plugin da a algunos cajas propias con `live_block_boxes` (por defecto false), que solo son su contorno donde `collision` está vacía; `weathers`, el bloque en el que se convierte al azar con la intemperie, como el cobre, `age`, lo desgastado que está, de 0 a 3, y `waxed`, el bloque en que lo convierte un panal; `block_entity`, y `has_block_entity`, false para los estados que no la tienen; `container`, si las tolvas, los soltadores y los fabricadores meten y sacan pilas de él, según responde la instancia live de su plugin a `container_read`; `item`, el objeto que es, el que recibe un jugador que lo selecciona y el que duplica una losa de él (por defecto el primer objeto personalizado cuyo `block` es; si no hay ninguno, no tiene); y sus estados. |
| `REGISTRY_ITEM` | `max_stack`, de 1 a 99 (por defecto 64); `components`, los componentes de datos que tiene cada pila salvo que indique otra cosa; `block`, el bloque que coloca cuando su plugin no se queda con el uso, según las reglas de la `template` de ese bloque: una losa se duplica, las escaleras giran, un muro se conecta y una puerta recibe su mitad superior; `base`, el objeto de vanilla que ven en su lugar los clientes de vanilla; `creative`, si un jugador en creativo puede crearlo (por defecto true); `use_duration`, cuántos ticks dura un uso, al menos 1 (por defecto lo que digan sus componentes); `crafting_remainder`, el objeto que deja cada uno al fabricar, al destilar o como combustible; `can_fit_inside_container`, si se permite meterlo en un objeto contenedor como una caja de shulker, por defecto falso si su bloque es una caja de shulker y verdadero en caso contrario; `swings`, false si no se mueve el brazo del jugador que lo sostiene; `breaks_blocks`, false si un jugador no rompe ningún bloque con él en la mano principal; `callbacks`, una lista de `use_tick`, `finish`, `release`, `stacked_on`, `stacked_on_me` y `dispense`. |
| `REGISTRY_DATA_COMPONENT_TYPE` | `codec`, `persistent`, `synced`; `predicate`, un predicado de objetos que lo acompaña, para comandos y paquetes: `id`, su nombre en `minecraft:data_component_predicate_type`, `field`, el campo del registro del códec que compara con el valor que recibe, y `default`, el valor de ese campo para una pila sin el componente. |
| `REGISTRY_BLOCK_ENTITY_TYPE` | `blocks`, los bloques en los que puede estar; `ticks`; `sync`, si los cambios se envían a los jugadores del chunk. |
| `REGISTRY_ENTITY_TYPE` | `mob`, que [lo convierte en una criatura](entities.md#mobs); `template`, el tipo de vanilla que se muestra a clientes sin el tipo personalizado; `width` y `height`, cada uno finito y de 0 o más (0 por 0 como el `marker` de vanilla), y `eye_height`; `category`; `tracking_range` en chunks y `update_interval` en ticks; `fire_immune`, `summonable`; `sync_velocity`, si se envía su movimiento cuando cambia (por defecto true); `no_gravity`; `no_physics`, si atraviesa los bloques cuando su plugin la mueve; `held`, `[x, y, z]`, dónde la sujeta lo que monta, desde sus pies; `saved`, si se guarda con su chunk, también lo que la monta (por defecto true); `solo_rider`, si un jugador que va solo en ella se la lleva al salir, como con un caballo, en vez de dejarla en su chunk (por defecto true); `attached`, si cuelga de un bloque como un cuadro: un pistón, un shulker o cualquier otra cosa que la mueva o la empuje llama a su `hurt` con `minecraft:generic_kill` en vez de moverla, y no la alcanza una explosión que deja los bloques intactos o viene de algo que está en el agua (por defecto false); `pickable`, si las flechas y otros proyectiles, los anzuelos y las lanzas la alcanzan, según su caja, y llaman a su `hurt` cuando hacen daño (por defecto false); `ignore_rider_moves`, si no tiene ningún efecto lo que diga el cliente de un jugador que la monta sobre dónde está, para un vehículo que cada cliente mueve por su cuenta mientras es el plugin quien decide dónde está: sin ella, una posición a más de un bloque se registra en el log y se le devuelve la correcta. Con ella, una posición distinta de la del servidor solo cuenta como actividad del jugador, para el tiempo máximo de inactividad (por defecto false); `pick_item`, el objeto que recibe un jugador que la selecciona con el botón central del ratón; `data`, sus propias ranuras de datos sincronizados. |
| `REGISTRY_FLUID` | `block`, su bloque de fluido, cuya propiedad `level` dice cuánto hay, 0 para una fuente, de 1 a 7 cada vez menos y 8 para el que cae (sin ella no fluye); `bucket`, su cubo, que los jugadores y los dispensadores vacían y llenan; `tick_rate`, los ticks entre sus pasos (por defecto 5); `spread`, hasta dónde fluye en terreno llano, de 1 a 8 (por defecto 4; las reglas de vanilla no tienen ninguna de las distancias de 4 a 6, así que quedan en 3; la del agua es 7); `slope_distance`, hasta dónde busca una bajada, de 1 a 8 (por defecto 4); `source_conversion`, si dos fuentes forman una tercera (por defecto true); `turns_lava`, dos estados de bloque, como `minecraft:oak_log[axis=x]`, en los que se convierten una fuente de lava y la lava que fluye a su lado; `physics`, cómo se mueve lo que está dentro: `none`, como en el aire (por defecto), `water`, para que nade, flote y se ahogue como en el agua, o `lava`, para que vaya lento como en lava poco profunda y no arda, y los objetos se hundan; `translation_key`, la clave que el cliente traduce para su nombre (por defecto la de su bloque, `block.<namespace>.<path>`); y `fall_distance`, la parte de una caída que queda después de cada movimiento en él, de 0 a 1 (por defecto 0 con `water`, 0.5 con `lava` y 1 con `none`). Otro fluido solo ocupa su lugar si su bloque está en la etiqueta de bloques `minecraft:washed_away_by_fluids`, como el agua y la lava, que añade el paquete de datos del plugin. Hay sitio para 29 fluidos, entre todos los plugins. |
| `REGISTRY_MENU` | `slots`, `screen`. |
| `REGISTRY_PARTICLE_TYPE` | `always_show`, `codec`. |
| `REGISTRY_GAME_EVENT` | El compuesto opcional `notification` solo admite dos enteros, `radius` de 0 a 128 y `frequency` de 0 a 15. Con estos ajustes el ID completo admite hasta 256 bytes. |
| `REGISTRY_SOUND_EVENT` | `range`, la distancia fija a la que se oye. |
| `REGISTRY_RECIPE_SERIALIZER` | `codec`. |
| `REGISTRY_COMMAND_ARGUMENT_TYPE` | `codec`; `fallback`, un tipo de argumento de vanilla (por defecto `brigadier:string`). |
| `REGISTRY_MOB_EFFECT` | `category`, `beneficial`, `harmful` o `neutral`; `color`, `0xRRGGBB`; `instant`. `modifiers`, una lista de lo que cambia mientras dura, cada entrada con `attribute`, un atributo de vanilla que solo puede aparecer una vez, `amount`, cuánto por nivel, y `operation`, `add_value` (predeterminado), `add_multiplied_base` o `add_multiplied_total`. Todo lo demás que haga corre a cargo del plugin. Los jugadores y las criaturas lo conservan al guardarse, y `/effect` lo da por su ID. Un cliente solo recibe noticia de él si una reasignación lo incluye. |
| `REGISTRY_MAP_DECORATION_TYPE` | `asset_id`, su sprite en el atlas `map_decorations` del cliente (por defecto su propio ID); `show_on_item_frame`, si se dibuja en un mapa puesto en un marco (por defecto false); `track_count`, si cuenta para las 256 decoraciones a partir de las cuales un mapa no acepta más estandartes (por defecto false). Sus marcas se ponen en los mapas con [`live_map_mark`](live-instance.md#marks-on-maps). A un cliente que no lo tiene no se le envían. |

Las claves que una entrada no tiene toman su valor predeterminado, y las que el host no conoce se conservan. Los bloques y los tipos de entidad también aceptan `callbacks`, los métodos que su plugin maneja por ellos, más abajo. Los biomas, tipos de dimensión y tipos de daño conservan la definición tal como se da, que es el contenido de la entrada en un paquete de datos. Pon todas las claves del archivo de vanilla que leen los clientes, o un cliente no podrá entrar. El host comprueba los [encantamientos](#enchantments) con el mismo códec que un paquete de datos.

Los tipos de daño de los plugins van después de los de los paquetes seleccionados. Un paquete puede incluir `frost:chill` en `data/minecraft/tags/damage_type/is_freezing.json`. El combate usa la etiqueta y la definición registrada desde el primer golpe. Un paquete y un plugin no pueden definir el mismo tipo.

Al apilar objetos o comprobar una coincidencia exacta, el servidor compara los componentes de datos de un plugin por sus valores NBT almacenados. Por ejemplo, un plugin puede distinguir entre `"red"` y `"#FF5555"` en un campo llamado `color`. En `minecraft:custom_name`, ambos siguen representando el mismo color de texto.

Un bloque cuya definición tiene `container` solo es accesible para la instancia live de otro plugin cuando la definición tiene también `container_shared: 1b`; sin ella esas llamadas dan `not_found` y la instancia del bloque no se consulta, mientras las tolvas, los soltadores y los fabricadores siguen llegando a él.

Un bloque cuya definición tiene `storage: 1b` permite que las instancias de otros plugins accedan a su almacenamiento de recursos con `live_storage_read` y `live_storage_move`, indicando un `StorageKind`: objeto, fluido o energía. Su instancia responde `storage_read` y `storage_move`; a los tipos que no admite no responde nada. Sin `storage`, esas llamadas dan `not_found` y no se pregunta a la instancia del bloque. La interfaz `container`, basada en ranuras, sigue aparte para tolvas e inventarios. Un plugin que hace las llamadas puede usar los almacenamientos con tipo de [`calcite.transfer`](live-instance.md#containers-and-stacks).

La definición de un objeto también puede tener `storage: 1b`. Entonces las instancias de otros plugins pueden leer y cambiar lo que contiene con `live_item_storage_read` y `live_item_storage_move`. Consulta [Instancias live](live-instance.md#containers-and-stacks).

### Biomas y tipos de dimensión {#biomes-and-dimension-types}

Los mundos conocen las entradas de `REGISTRY_BIOME` y `REGISTRY_DIMENSION_TYPE` de un plugin igual que las de vanilla. [`world_create`](worlds-and-blocks.md) acepta un tipo de dimensión del plugin. Las escrituras de secciones, las ediciones, los proveedores de generación de mundos, `/fillbiome` y `/locate biome` aceptan sus biomas, y se guardan con los chunks por su nombre.

```calx
_ = try ctx.registry_register(REGISTRY_BIOME, String("maze"), try nbt(#"{temperature: 0.8f, downfall: 0.4f, has_precipitation: 0b, effects: {water_color: 4159204}, attributes: {"minecraft:visual/fog_color": "#c8b45a"}}"#))
_ = try ctx.registry_register(REGISTRY_DIMENSION_TYPE, String("level"), try nbt(#"{min_y: 0, height: 128, logical_height: 128, has_skylight: 0b, has_ceiling: 1b, has_fixed_time: 1b, has_ender_dragon_fight: 0b, ambient_light: 0.5f, coordinate_scale: 1.0d, infiniburn: "#minecraft:infiniburn_overworld", monster_spawn_light_level: 0, monster_spawn_block_light_limit: 0, attributes: {}}"#))
```

- `min_y` y `height` tienen que ser múltiplos de 16, y el mundo tiene que estar entre -2032 y 2032. Si no, el mundo no se abre.
- Los generadores de vanilla no colocan el bioma de un plugin. Lo pone en un mundo el propio plugin.
- Sin el plugin, un chunk guardado con su bioma tiene ahí `minecraft:plains`.
- No nombres ninguno en una etiqueta de un paquete de datos. Las etiquetas se cargan antes que estas entradas, así que el servidor no arranca.

### Bloques que giran {#blocks-that-turn}

Una estructura que se coloca girada o reflejada, con `/place`, un bloque estructural, un bloque rompecabezas o la generación del mundo, y `blocks_transform` giran y reflejan los estados de los bloques de vanilla. El bloque de un plugin se queda como está, salvo que su definición diga en cuál de sus estados se convierte cada uno:

| Clave | Después de |
| --- | --- |
| `turned` | Un cuarto de vuelta en sentido horario. Media vuelta son dos, y un cuarto de vuelta en sentido antihorario, tres. |
| `left_right` | Un reflejo de izquierda a derecha: el norte y el sur se intercambian. |
| `front_back` | Un reflejo de delante hacia atrás: el este y el oeste se intercambian. |

Cada una es un array de enteros con un número por cada estado del bloque, en el orden que da `block_states_register`, 0 para el primero. Un bloque que mira hacia `north`, `east`, `south` o `west`, en ese orden:

```
{properties: {facing: ["north", "east", "south", "west"]}, turned: [I; 1, 2, 3, 0], left_right: [I; 2, 1, 0, 3], front_back: [I; 0, 3, 2, 1]}
```

Una lista de otra longitud, o con un número que no es uno de los estados del bloque, se rechaza con `bad_argument`: en `registry_register` si la definición tiene las `properties`, y si no en `block_states_register`. Un bloque al que nunca se le dan estados no gira.

## Encantamientos {#enchantments}

Con `registries`, registra un `Enchantment` al cargar el plugin o pasa sus campos de paquete de datos en NBT a `registry_register(REGISTRY_ENCHANTMENT, ...)`. El servidor ejecuta los `effects` de vanilla que admite. Para aplicar un efecto de estado personalizado, usa un controlador del plugin. Aquí el plugin también usa `events` y `world_write` para dar un punto de experiencia por nivel en cada intento de ataque, aunque el objetivo no sufra daño.

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchantments.{Enchantment, level_on}
import calcite.kit.{Event, Part}

@plugin(id: "runes", api: "1.42")
pub struct Runes {
    start: Start
    study: Study
}

pub struct Start {}

impl Part for Start {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        let edge = Enchantment {
            id: "runes:edge",
            title: "Edge",
            supported: ["#minecraft:swords"],
            slots: ["mainhand"],
            max_level: 3,
            exclusive: ["minecraft:sharpness"],
        }
        _ = try edge.register(ctx)
    }
}

@on("player_attack_entity")
pub fn study(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let slot = try ctx.player_selected_slot(player)
    let held = try ctx.inventory_get(try ctx.player_inventory(player), slot)
    let level = try level_on(ctx, held, "runes:edge")
    if level > 0 { try ctx.player_give_experience(player, level) }
}
```

Prueba `/enchant @s runes:edge 2` con una espada en la mano. `level_on` lee los niveles activos, `stored_in` los almacenados y `book` crea un libro encantado. `Levels.of` elige el componente de un `ItemEdit`. Con `Levels.set`, 0 elimina el encantamiento y de 1 a 255 fija el nivel sin comprobar los límites normales ni los conflictos. Usa `Levels.put` antes de crear la pila.

Tras la carga, usa `supports(ctx, id, edit.item_id())` ([`enchantment_supports`](api/inventory.md#enchantment_supports)) de `calcite.enchantments` para comprobar el tipo de objeto. Añade `primary: true` para comprobar si el objeto es principal. La selección por niveles omite esta comprobación para un libro normal (`minecraft:book`). `conflicts(ctx, a, b)` ([`enchantment_conflicts`](api/inventory.md#enchantment_conflicts)) comprueba las exclusiones en ambos sentidos y considera que un encantamiento entra en conflicto consigo mismo. Usa `levels.conflicts(ctx, id)` para los niveles activos o almacenados. Un nombre desconocido produce un error aunque ya haya otro conflicto.

`preview(ctx, edit, 20, 42)` ([`item_enchantment_preview`](api/inventory.md#item_enchantment_preview)) devuelve una `List` independiente de pares (ID completo del encantamiento, nivel) en orden de selección para un coste de 20 y la semilla 42. Usa el valor `enchantable` de la pila y `minecraft:in_enchanting_table`. Pasa `tag: ""` para incluir todos los encantamientos. Una etiqueta inexistente produce un error. La lista queda vacía si ningún encantamiento cumple los requisitos. En un libro normal, los niveles seleccionados son los que se pueden almacenar. Comprueba por separado los niveles existentes antes de combinarlos. La vista previa deja intactos el objeto, el inventario, la experiencia y la semilla del jugador. La vista previa termina antes de los últimos pasos de la mesa de encantamientos. Si la mesa elige varios encantamientos para un libro normal, descarta uno al azar. Si queda alguno, elige una pista.

Los clientes de vanilla reciben la entrada al configurarse. Añade su ID a `#minecraft:in_enchanting_table` en un paquete de datos para que aparezca en la mesa. Conserva el ID entre reinicios. Un ID duplicado en un paquete impide la carga y una recarga no puede eliminar un encantamiento.

Un encantamiento puede hacer referencia a objetos, bloques, tipos de entidad, sonidos y efectos de estado que los plugins registren más tarde. El servidor omite en la copia para el cliente de vanilla los efectos que este no puede leer. Si al cargar los paquetes aún falta una referencia, Calcite avisa y omite la parte afectada. A partir de la API 1.56, consulta `last_error` tras `bad_argument` si la definición no es válida. Los plugins anteriores, incluidos los de la versión 1.0, pueden seguir enviando cero bytes o cualquier compuesto. Calcite conserva los campos legibles, usa valores predeterminados para el resto y avisa una vez por cada definición afectada.

Si al arrancar falta el plugin o paquete, un objeto conocido conserva los niveles personalizados válidos en `calcite:inactive_enchantments`, en la raíz de la pila, aparte de `custom_data`. Cuando vuelve a estar disponible la definición, el códec habitual restaura los niveles al leer el objeto guardado o recuperar una pila del almacén de un plugin. La eliminación explícita del componente tiene prioridad. En los demás casos, el nivel actual prevalece sobre el guardado con el mismo ID.

A partir de la API 1.56, `ItemEdit` e `inventory_set` pueden conservar el campo al copiar una pila. Una pila nueva lo omite. Para versiones anteriores de la API, Calcite oculta el campo en las lecturas de inventario y en los campos de objeto de los eventos. Puede conservar los niveles si el plugin lee una pila y en la misma llamada escribe una modificación compatible en la misma casilla. Al copiarla a otra casilla se pueden perder. Haz una copia de seguridad antes de quitar tipos de objeto o volver a un servidor más antiguo.

## Callbacks {#callbacks}

El host llama al plugin que registró un bloque o un tipo de entidad personalizado por cada callback que lista su `callbacks`, con el tipo de llamada `callback`. El destino es el handle de la entrada de registro del tipo, y la entrada es el bit del callback como `u32` little-endian, seguido de su layout.

| Callback | Cuándo se llama | Respuesta |
| --- | --- | --- |
| `neighbor` de bloque | Después del de la plantilla, cuando cambia un bloque vecino. | Un retardo, o nada. |
| `tick` de bloque | Después del de la plantilla, cuando llega un tick programado para él. | Un retardo, o nada. |
| `random_tick` de bloque | Después del de la plantilla, cuando recibe un tick aleatorio. Sus estados reciben ticks aleatorios salvo que un estado diga lo contrario. | Un retardo, o nada. |
| `place` de bloque | Después del de la plantilla, cuando se coloca. | Un retardo, o nada. |
| `use` de bloque | Antes del de la plantilla, cuando un jugador lo usa. | 1 si el plugin lo manejó, y entonces el uso de la plantilla no se ejecuta, o nada. |
| `break` de bloque | Después del de la plantilla, cuando un jugador lo rompe fuera del modo creativo con algo que lo recoge, donde se ejecuta el `playerDestroy` de vanilla. | Nada. |
| `tick` de entidad | Después de su propio tick, al terminar su turno. | Nada. |
| `physics` de entidad | Después de `tick`, con la posición de la entidad y su movimiento. | Un `Vec3`, el desplazamiento que darle, con cada eje finito y de 10 bloques como mucho. El servidor la detiene en los bloques. Si no se devuelve nada, se queda quieta. |
| `interact` de entidad | Antes del predeterminado, cuando un jugador la usa. | 1 si el plugin lo manejó, y entonces el predeterminado no se ejecuta, o nada. |
| `collide` de entidad | Cuando otra entidad se solapa con ella. No se empuja a ninguna de las dos. | Nada. |
| `hurt` de entidad | Cuando recibe un golpe, después de cualquier proveedor de combate, con el tipo de daño, el atacante y la cantidad. | 1 para recibir el golpe. Con 0 o sin respuesta se ignora, así que a un tipo sin este callback no se le puede hacer daño. |
| `remove` de bloque | Cuando otro bloque ocupa su lugar. | Nada. |
| `shape` de bloque | Después del de la plantilla, cuando un bloque vecino cambia de forma. | Nada. |
| `inside` de bloque | Cuando la caja de una entidad está en el espacio del bloque, una vez por tick. | Nada. |
| `land` de bloque | Por cada movimiento que hace una entidad mientras está de pie sobre él. | Nada. |
| `step_on` de bloque | En cada tick en que una entidad está en el suelo sobre él. | Nada. |
| `fall_on` de bloque | Cuando una entidad cae sobre él, antes de que la caída le haga daño a ella o, si es una vagoneta, a quienes van en ella. | 1 para que no haga daño, o nada, que lo deja al `fall_damage` del bloque o a lo que indica su `counts_as`. No cambia nada para un bloque que cae ni para una vagoneta con TNT que explota. |
| `projectile` de bloque | Cuando lo golpea un proyectil. | Nada. |
| `minecart` de bloque | Cuando pasa por él una vagoneta, si es un raíl. | Nada. |
| `neighbor_changed_entity` de bloque | Cuando cambia lo que un comparador lee del bloque de al lado, como las pilas de un contenedor. | Nada. |
| `before_break` de bloque | Antes de que un jugador lo rompa, también en modo creativo. El bloque y su entidad de bloque siguen ahí. | 1 para que el bloque se quede, o nada. |
| `pick` de bloque | Cuando un jugador lo selecciona, en lugar de su objeto `picked`. | La pila que se obtiene, precedida de su longitud como `u32` little-endian, o nada para ninguna. |
| `drops` de bloque | En lugar de su tabla de botín, antes de soltarla. Cuando lo rompe un jugador, el bloque y su entidad de bloque siguen ahí. | Las pilas que soltar, cada una precedida de su longitud como `u32` little-endian. |
| `use_tick` de objeto | En cada tick en que un jugador sigue usándolo. | Nada. |
| `finish` de objeto | Cuando su uso ha durado todos sus ticks. | 1 si el plugin hizo lo que hace, o nada para consumirlo como dice su `minecraft:consumable`. |
| `release` de objeto | Cuando el jugador lo suelta antes de eso. | 1 si eso hizo algo, o nada. |
| `stacked_on` de objeto | Cuando un jugador hace clic en una ranura con él en el cursor. Los clics de los jugadores en creativo en su propio inventario ocurren en el cliente. | Lo que pasan a contener la ranura y después el cursor, cada pila precedida de su longitud como `u32` little-endian, o nada para el efecto propio del clic. |
| `stacked_on_me` de objeto | Cuando un jugador hace clic en la ranura donde está, y la pila del cursor no se quedó con el clic. | Como `stacked_on`. |

Un retardo es un `u32` little-endian de 1 a 72000 ticks, tras los cuales el bloque vuelve a recibir un tick si sigue en el mismo estado. Cualquier otra respuesta hace fallar la llamada, y una llamada que falla no cambia nada.

Las llamadas se ejecutan en el hilo de ticks, en la región del bloque o de la entidad, con el presupuesto de tick, y pueden leer los bloques de su región con `block_get`, `blocks_read` y `world_top_y`, fijarlos con `block_set` y `blocks_write`, y usar las [llamadas de entidades](entities.md#calls) sobre lo que hay allí. Lo que fijan se pone en la cola detrás de las llamadas que ya esperan. `use`, `before_break`, `break`, `interact`, y `fall_on` y `drops` cuando un jugador cae y excava, se ejecutan cuando el jugador actúa. Lo que una entidad le hace a un bloque en su tick, `inside`, `land`, `step_on`, `fall_on` y `minecart`, se llama después de los ticks de las entidades de su mundo, en el orden en que los tuvieron. Los demás callbacks de un bloque se ponen en la cola de su nivel y se llaman al terminar el paso que los provocó, como un tick programado o un paquete de un jugador, en el orden en que llegaron, y las llamadas que estos provocan se ponen en la cola detrás de ellos. Una cadena de más de 512 llamadas se detiene ahí, y el servidor registra lo que omitió.

En un plugin con la capacidad `live`, estas llamadas van a su [instancia live](live-instance.md#what-a-change-sets-off), pueden usar las funciones `live_*` y no cuentan para el presupuesto de tick.

Con el SDK, `@block` y `@entity` aceptan un argumento `on_` por cada callback, con el nombre de la función que llama, y añaden el callback a `callbacks`:

```calx
import calcite.{BlockPlaceCall, BlockTickCall, BlockUseCall, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{block}

@block("lamps:lamp", template: "minecraft:redstone_lamp", on_use: "lamp_use", on_place: "lamp_place", on_tick: "lamp_tick")
pub struct Lamp {
    pub lit: bool = false
}

// A use on the lamp's top face is the plugin's; any other is the redstone lamp's.
fn lamp_use(ctx: RegionCtx, call: BlockUseCall) -> bool ! AbiError {
    if call.face != 1 {
        return false
    }
    try ctx.log(LOG_LEVEL_INFO, "lamp used at {call.x} {call.y} {call.z}")
    return true
}

// A placed lamp ticks a second later, and each tick schedules the next.
fn lamp_place(_ctx: RegionCtx, _call: BlockPlaceCall) -> u32 ! AbiError {
    return 20
}

fn lamp_tick(ctx: RegionCtx, call: BlockTickCall) -> u32 ! AbiError {
    try ctx.log(LOG_LEVEL_INFO, "lamp ticked at {call.x} {call.y} {call.z}")
    return 20
}
```

Las funciones `on_neighbor`, `on_tick`, `on_random_tick` y `on_place` de un bloque devuelven un retardo, 0 para ninguno; `on_use` y el `on_interact` de una entidad devuelven si manejaron el uso; `on_break` y el `on_tick` y el `on_collide` de una entidad no devuelven nada. El `on_physics` de una entidad devuelve un `Vec3?`, y su `on_hurt`, si recibe el golpe.

Un fuego fatuo que sube flotando 0,02 bloques por tick y al que no le afecta nada salvo la magia:

```calx
import calcite.{EntityHurtCall, EntityPhysicsCall, RegionCtx, RegistryEntry, Vec3}
import calcite.attrs.{entity, plugin}

@plugin(id: "wisps", name: "Wisps", version: "0.1.0")
pub struct Wisps {
    wisp: Wisp
}

@entity("wisps:wisp", on_physics: "wisp_move", on_hurt: "wisp_hurt")
pub struct Wisp {
    pub template: String = "minecraft:interaction"
    pub width: f32 = 0.0f32
    pub height: f32 = 0.0f32
    pub eye_height: f32 = 0.0f32
    pub summonable: bool = true
    pub data: String = #"[{name: 'width', index: 8, serializer: 3, codec: 'float', default: 1.0f}, {name: 'height', index: 9, serializer: 3, codec: 'float', default: 1.0f}]"#
}

fn wisp_move(_ctx: RegionCtx, call: EntityPhysicsCall) -> Vec3? ! AbiError {
    return some(Vec3 { x: call.vx, y: 0.02, z: call.vz })
}

fn wisp_hurt(ctx: RegionCtx, call: EntityHurtCall) -> bool ! AbiError {
    return (try ctx.id_name(RegistryEntry { raw: call.damage_type })) == "minecraft:magic"
}
```

Un bloque personalizado indica su tipo de entidad de bloque en `block_entity`. Con `ticks: 1b` en ese tipo, el plugin que lo registró recibe una llamada cada tick en el que la entidad puede actualizarse, en el orden de las entidades de bloque. El destino es el identificador de la entrada del tipo; la entrada es `BLOCK_CALLBACK_TICK` seguido de `BlockTickCall`, y la respuesta debe estar vacía. Usa `block_entity_nbt_read` y `block_entity_nbt_merge` para sus datos guardados. Con `sync: 1b` (por defecto), se envían los cambios y los datos iniciales del chunk a los clientes con un remapeo o una vista vanilla para el tipo.

## Arquetipos del cubo de azufre {#sulfur-cube-archetypes}

Usa `calcite.sulfur` para describir el efecto de un bloque cuando lo traga un cubo de azufre. Guarda el JSON de `cube_file` en la ruta que devuelve dentro del paquete de datos. `Archetype.read` acepta JSON directamente. `Archetype.live` usa `live` para leer el archivo del paquete seleccionado de mayor prioridad y devuelve `not_found` si falta.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.pack_entries.{pack_path}
import calcite.sulfur.{Archetype, Items, KnockbackModifiers, SoundSettings}
import std.json.{Json}

pub fn cube_file() -> (String, Json) ! AbiError {
    let cube = Archetype {
        items: Items.Entries(["minecraft:blue_wool"]),
        buoyant: true,
        knockback_modifiers: KnockbackModifiers { horizontal_power: 0.4f32, vertical_power: 0.2f32 },
        sound_settings: SoundSettings { push_sound_impulse_threshold: 0.1f32, push_sound_cooldown: 0.5f32 },
    }
    return (try pack_path("sulfur_cube_archetype", "cubes:blue"), try cube.json())
}

pub fn floats(ctx: LiveCtx) -> bool ! AbiError {
    let cube = try Archetype.live(ctx, "cubes:blue")
    return cube.buoyant
}
```

`Items.Tag` acepta el nombre de una etiqueta sin el prefijo `#`. Otra etiqueta de objetos, `#minecraft:sulfur_cube_swallowable`, determina qué objetos puede tragar el cubo. Un mismo objeto puede corresponder a varios arquetipos.

`ExplosionSettings.fuse` es un número positivo de ticks. `SoundSettings.push_sound_cooldown` se expresa en segundos. Usa `DamageAmount` para aplicar daño por contacto constante o con una distribución uniforme, normal acotada o trapezoidal. `location_based_effects` conserva el JSON de cada efecto y su condición opcional. Al cargar el paquete, el servidor comprueba el contenido y las referencias al registro.

## Tipos de daño {#damage-types}

Usa `calcite.damage_types` para preparar un paquete de datos. Guarda el JSON de `frost_file` en la ruta devuelta, `data/bells/damage_type/frost.json`. Cuando el servidor cargue el paquete, pasa `bells:frost` a `live_entity_hurt`. El campo `message_id` es el sufijo de la clave de traducción del mensaje de muerte.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.damage_types.{DamageEffect, DamageScaling, DamageType}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn frost_file() -> (String, Json) ! AbiError {
    let frost = DamageType {
        message_id: "bells.frost",
        scaling: DamageScaling.Never,
        exhaustion: 0.25f32,
        effects: DamageEffect.Freezing,
    }
    return (try pack_path("damage_type", "bells:frost"), try frost.json())
}

pub fn frost_cost(ctx: LiveCtx) -> f32 ! AbiError {
    let frost = try DamageType.live(ctx, "bells:frost")
    return frost.exhaustion
}
```

`DamageType.read` lee JSON y `DamageType.live` lee el archivo seleccionado del paquete. Ninguna de las dos funciones modifica el registro. `exhaustion` debe poder representarse como un `f32` finito. `DamageType.json` omite `effects` y `death_message_type` cuando tienen sus valores predeterminados, `hurt` y `default`. Las etiquetas de tipos de daño van en archivos separados.

## Clientes {#clients}

Los biomas, los tipos de dimensión, los encantamientos y los tipos de daño son registros sincronizados: el servidor los envía a cada cliente mientras se configura, y las entradas personalizadas se añaden a lo que envía.

Los demás registros no se envían durante la configuración. Los bloques, los objetos con `base` y las entidades con `template` tienen una vista de vanilla. Los árboles de comandos indican el `fallback` del tipo de argumento personalizado. Un cliente con mods puede usar sus propios IDs mediante el [remapeo](raw-packets.md#registry-remapping) de su conexión.

### Bloques en clientes de vanilla {#blocks-on-vanilla-clients}

Cada estado de un bloque personalizado se envía como un estado de vanilla: el que nombra su `shown` o, por defecto, el estado de su plantilla con los mismos valores en las propiedades que tienen ambos. Las propiedades que un `shown` omite toman los valores del estado personalizado donde el bloque mostrado las tiene. Una entidad de bloque de un tipo personalizado se envía como el tipo de vanilla del bloque con que se muestran sus bloques, si todos se muestran con el mismo, y si no, no se envía.

Una propiedad con el mismo nombre que una de la plantilla da a cada estado el comportamiento del estado correspondiente de la plantilla: un bloque con plantilla `minecraft:redstone_lamp` y una propiedad `lit` da luz 15 cuando está encendido, y uno con plantilla `minecraft:oak_door` y las propiedades de la puerta tiene la forma de la puerta en cada estado. Un valor que la propiedad de la plantilla no tiene toma el valor predeterminado de la plantilla. Las claves que da la definición se imponen a las de la plantilla.

Un cliente de vanilla predice parte de lo que hace un bloque: sus formas de colisión y de contorno, su luz y opacidad, su fluido, si es reemplazable, su dureza y lo que hace al usarlo. El servidor rechaza un bloque cuyo estado difiere de su estado mostrado en alguno de estos puntos salvo que el plugin tenga `modded_clients`, ya que un cliente de vanilla chocaría con él, lo iluminaría, lo minaría o lo usaría de otra forma que el servidor. Un bloque con un callback `use` no puede mostrarse como un bloque cuyo uso predice el cliente, como un cofre o una puerta. Un bloque que conserva el uso de su plantilla necesita todas las propiedades de la plantilla, con los valores de la plantilla en el mismo orden. También se rechaza un bloque mostrado como uno cuya forma el cliente mueve según dónde está o qué tiene encima, como una flor, el bambú, el andamio o la nieve en polvo, ya que el servidor no mueve la forma de un bloque personalizado. Los sonidos, las señales de redstone, la resistencia a explosiones y los ticks aleatorios no se predicen y pueden diferir. Un `shown` que no es un estado de bloque de vanilla se rechaza con o sin `modded_clients`.

Las etiquetas de bloques y las estadísticas que se envían a un cliente de vanilla dejan fuera los bloques personalizados. A una conexión con su propia reasignación de bloques, y a todas las conexiones mientras un plugin reasigna bloques para el servidor, se le envían en su lugar los IDs reasignados. Un mundo guarda los bloques personalizados por ID, y un servidor sin el plugin los lee como aire.

Define `display` en un bloque o entidad con un ID de modelo de objeto como `lamps:lamp`. Con `@block`, usa `display: "lamps:lamp"`; con `@entity`, usa un campo `display` y un `template`. Incluye `assets/lamps/items/lamp.json` en el paquete de recursos del plugin. Solo los clientes de vanilla que carguen el paquete ven la representación adicional, centrada en el bloque o siguiendo a la entidad. La plantilla sigue determinando la colisión y las cajas de impacto. La representación no se guarda ni se puede usar.

### Objetos en clientes de vanilla {#items-on-vanilla-clients}

La `base` de un objeto es un objeto de vanilla que no es aire, y a cada cliente se le envía un stack del objeto como un stack de su base: los componentes propios del objeto sobre los de la base, con `custom_data` que tiene `"calcite:item"` con el ID del objeto. Así el stack tiene el nombre, el tamaño de stack y los demás componentes del objeto, y se ve como su base. Un objeto sin `item_name` propio se llama por su clave de traducción, `item.<namespace>.<path>`, que un paquete de recursos puede dar, y si no por su ruta con mayúscula inicial en cada palabra: `lamps:lamp` es `Lamp`. Las recetas, el libro de recetas y los componentes que enumeran objetos, como `repairable`, dan la base donde darían el objeto. Las etiquetas de objetos dejan fuera el objeto, y sus estadísticas no se envían.

**Cambios compatibles.** Con `reconfigure`, el mismo plugin puede volver a declarar el objeto en `on_load` con otros valores para `swings` y `breaks_blocks`. También puede añadir, cambiar o quitar estos componentes predeterminados de `minecraft` (`custom_name`, `item_name`, `lore`, `rarity`, `item_model`, `custom_model_data`, `dyed_color`, `enchantment_glint_override`, `tooltip_display`, `tooltip_style`, `tool`, `weapon`) y cambiar la duración de `use_cooldown`. El grupo de enfriamiento se mantiene. Todos los demás campos deben coincidir, incluidos la base, el límite de la pila, los callbacks y los datos del plugin.

Las pilas existentes usan los nuevos valores predeterminados salvo para los componentes que la propia pila haya sustituido o eliminado. Por ejemplo, cambiar `item_model` actualiza la varita que un jugador ya tiene en la mano y deja intacta una varita con su propio modelo. Si los valores no son válidos o falla el cambio en los hilos de trabajo, se conserva la definición anterior.

**Sustituir un objeto.** Con `reconfigure`, asigna `true` a `ItemType.reloadable` o declara `reloadable:1b` en la definición nueva. Usa el mismo plugin y el mismo nombre. Ambas definiciones necesitan una base de vanilla. Puedes cambiar la base, el límite de la pila, los componentes y los callbacks sin cambiar el ID numérico. En objetos con durabilidad, fija `max_stack` en 1. Al reducir el límite, las pilas mayores se conservan hasta que se dividan. Declara los objetos antes que sus recetas.

**Retirar un objeto.** Omite el objeto recargable al recargar el plugin o declara solo `{retired:1b}`. El nombre y el ID quedan reservados. Las pilas existentes se muestran como barreras y el objeto deja de tener callbacks y de aparecer en las consultas al registro. Mientras queden objetos en las partidas guardadas, llama a `calcite.item_types.retire_item(ctx, name)` en cada arranque. Para restaurar las pilas, vuelve a declarar el nombre original con `reloadable:1b`.

El servidor rechaza un objeto sin `base` salvo que el plugin tenga la capacidad `modded_clients`, ya que solo un cliente con un mod que añada el objeto puede mostrarlo.

Un objeto cuyos `components` lo hacen `enchantable` admite los encantamientos que admite su `base`: en la mesa de encantamientos y el yunque, con `/enchant` y en el botín. Con `base: "minecraft:mace"` y `enchantable: {value: 15}` admite `minecraft:density`, pero no `minecraft:sharpness`. Un paquete de datos que cambia lo que admite la base lo cambia también para el objeto. Un objeto sin `enchantable`, como el botón de un menú que parece una espada, no admite nada por su base. Un encantamiento cuyo `supported_items` nombra un objeto, o una etiqueta en la que está, se le puede poner sea cual sea su base. Solo una `minecraft:mace` hace el ataque demoledor de la maza, así que Densidad, que lo potencia, no hace nada en un objeto que solo se ve como una. Barrido solo funciona en un objeto que está en la etiqueta de objetos `minecraft:swords`, pues solo esos hacen el ataque de barrido.

Un objeto con `max_damage` y un `max_stack` de 1 empieza con un `damage` de 0, como en vanilla, salvo que sus `components` den otro. Así puede desgastarse y romperse, dos de ellos se unen en un yunque, una afiladora o una cuadrícula de fabricación, y funcionan en él Irrompibilidad y Reparación. Lo que lo desgasta está en sus propios `components`, no en los de su base: con `weapon`, lo hace cada golpe. Dale `unbreakable: {}` si nunca debe desgastarse.

Un dispensador suelta el objeto de un plugin, haga lo que haga con la `base`, salvo que sus `components` den un `dispense_behavior`.

Si el objeto indicado en `bucket` no existe o se ha retirado, los jugadores y los dispensadores dejan intacta la fuente del fluido. Al restaurar el objeto, los jugadores pueden volver a vaciar los cubos que tenían guardados.

En el modo creativo `custom_data` lo escribe el cliente, como en vanilla, así que un jugador en creativo puede crear un stack de cualquier objeto personalizado dando la marca a un stack de su base. El servidor lo convierte en el objeto personalizado, sin los componentes propios del plugin, que nunca se envían al cliente. Un objeto con `creative` en false (por defecto true) no se puede crear así. El servidor ignora un slot de creativo que lo llenaría, y en creativo un stack que lo es o lo contiene no se puede mover ni quitar: al cliente se le vuelve a enviar el slot.

`"calcite:item"` en `custom_data` es del servidor: `registry_register` rechaza una definición de objeto cuyos componentes lo ponen, y `item_make` rechaza componentes que lo ponen.

## Patrones y cuadros {#patterns-and-paintings}

Usa `calcite.artwork` para preparar entradas de un paquete de datos. Antes de empaquetarlo, guarda el JSON de `gallery_file` en `data/gallery/painting_variant/dawn.json`. Incluye la textura en un paquete de recursos. Los cuadros miden de 1 a 16 bloques de ancho y de alto. Tanto el título como el autor son opcionales.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.artwork.{PaintingVariant}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn gallery_file() -> (String, Json) ! AbiError {
    let picture = PaintingVariant {
        asset_id: "gallery:dawn",
        width: 3,
        height: 2,
        title: some(Json.Str("Dawn")),
    }
    return (try pack_path("painting_variant", "gallery:dawn"), try picture.json())
}

pub fn gallery_title(ctx: LiveCtx) -> Json? ! AbiError {
    let picture = try PaintingVariant.live(ctx, "gallery:dawn")
    return picture.title
}
```

| Carpeta del paquete de datos | Crear JSON | Leer JSON | Leer con `live` |
| --- | --- | --- | --- |
| `trim_pattern` | `TrimPattern.json` | `TrimPattern.read` | `TrimPattern.live` |
| `trim_material` | `TrimMaterial.json` | `TrimMaterial.read` | `TrimMaterial.live` |
| `banner_pattern` | `BannerPattern.json` | `BannerPattern.read` | `BannerPattern.live` |
| `decorated_pot_pattern` | `DecoratedPotPattern.json` | `DecoratedPotPattern.read` | `DecoratedPotPattern.live` |
| `painting_variant` | `PaintingVariant.json` | `PaintingVariant.read` | `PaintingVariant.live` |

Las llamadas en vivo leen el archivo del paquete seleccionado de mayor prioridad y devuelven `not_found` si falta. Las descripciones de los adornos de armadura, los títulos de los cuadros y los nombres de los autores conservan el formato del texto. Si se omite `decal`, su valor es false.

En un `ItemEdit`, `ArmorTrim.set` y `ArmorTrim.read` admiten entradas por nombre o definidas en el propio objeto, al igual que `set_banner_layers` y `banner_layers`. Las descripciones de adornos incluidas en el objeto usan `Tag`. Usa `TrimMaterialRef.set` para un ingrediente de herrería. `set_painting` y `set_pottery_pattern` requieren claves de registro. Llama a `build` para comprobar las referencias.

### Estandartes y vasijas decoradas en el mundo {#placed-banners-and-decorated-pots}

Lee los bloques cargados de tu región o usa `whole_world` en el servidor. Hazlo antes de poner cambios en cola para el mismo bloque. `PlacedBanner.read` obtiene el color de fondo del estado del bloque y conserva el formato del nombre y el orden de las capas. `DecoratedPot.read` toma una instantánea sin abrir la vasija. Ambos admiten datos guardados mediante `decode(ctx, state, bytes)`.

Los lados `back`, `left`, `right` y `front` dependen de la orientación de la vasija. Cada lado admite una plantilla `ItemEdit` opcional. Un lado sin especificar se distingue de uno con un ladrillo. Usa `pot_decorations(ctx, item)` para leer los mismos lados en un objeto. Las decoraciones conservan los encantamientos inactivos. Tanto las plantillas de los lados como la pila dentro de la vasija conservan las cantidades guardadas de 1 a 99 aunque el límite actual de la pila sea menor. Comprueba cada pila con `build(ctx)` antes de escribirla.

`PotContents.Empty` indica una vasija vacía, `PotContents.Item` una pila guardada y `PotContents.Loot` una tabla de botín pendiente con su semilla. El lector redondea hacia abajo el valor numérico de `LootTableSeed` y usa 0 si falta. Si no hay `LootTable`, ignora la semilla.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.artwork.{DecoratedPot, PlacedBanner}

pub fn describe_pair(ctx: RegionCtx, world: World, flag: BlockPos, vase: BlockPos) -> String ! AbiError {
    let banner = try PlacedBanner.read(ctx, world, flag)
    let pot = try DecoratedPot.read(ctx, world, vase)
    let front = if let side = pot.decorations.front { side.item_id() } else { "-" }
    return "{banner.base_color} {banner.layers.len()} {front}"
}
```

## Recetas {#recipes}

`recipe_register(name, definition)` añade una receta mientras se carga el plugin. `definition` es texto JSON con la forma que tiene una receta de un paquete de datos, con un `type` completo. Requiere `registries`.

Desde la API 1.107, una casilla de una receta con o sin forma puede usar una etiqueta como `"#minecraft:planks"`. Úsala sola. Las listas y las comprobaciones de componentes siguen requiriendo identificadores de objetos. Al crear la tabla de recetas, el servidor resuelve las etiquetas según los paquetes seleccionados. Si falta una etiqueta o está vacía, omite toda la receta y lo indica en el registro. Una etiqueta también puede contener objetos de plugins. Al recargar los paquetes pueden cambiar las opciones o volver a estar disponible una receta omitida.

Un plugin que sincroniza recetas con clientes con mods puede llamar a `recipe_stream` cuando la tabla esté lista. Pasa los identificadores de serializador anunciados por el cliente. La función codifica la tabla activa y las declaraciones de plugins compatibles con los códecs de red vanilla. El plugin decide cuándo y por qué canal enviar los datos. Para el formato de red de referencias de receta vanilla, usa `recipe_holders_stream`.

Registra la receta personalizada y su ejemplo calcite:example mediante recipe_register después del serializador. Las recetas de serializadores personalizados de los datapacks conservan solo el tipo, por lo que los ejemplos deben declararse mediante esta API.

Los serializadores de fabricación personalizados pueden incluir un ejemplo finito en el JSON de la receta como `"calcite:example": {"type":"minecraft:crafting_shapeless","ingredients":["minecraft:feather"],"result":{"id":"minecraft:diamond"}}`. El `type` exterior sigue indicando el serializador del plugin, registrado con `crafting: 1b`. El servidor conserva su lógica de fabricación. La sincronización valida el ejemplo y lo envía con el ID original mediante el serializador shaped o shapeless estándar. El autor debe garantizar que coincida con lo que fabrica el proveedor. Los ejemplos ausentes o inválidos y los ingredientes con condiciones sobre componentes se omiten. Las declaraciones `player_only` se incluyen porque los jugadores pueden fabricarlas.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "forge", name: "Forge", version: "0.1.0")
pub struct Forge {
    recipes: Recipes
}

pub struct Recipes {}

impl Part for Recipes {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        // Eight sticks around a coal block make 16 torches. Only players can craft it.
        try ctx.recipe_register(String("torches"), String(#"
            {
              "type": "minecraft:crafting_shaped",
              "pattern": ["///", "/C/", "///"],
              "key": { "/": "minecraft:stick", "C": "minecraft:coal_block" },
              "result": { "id": "minecraft:torch", "count": 16 },
              "player_only": true
            }
        "#))
        try ctx.recipe_register(String("glass_pane"), String(#"
            {
              "type": "minecraft:stonecutting",
              "ingredient": "minecraft:glass",
              "result": { "id": "minecraft:glass_pane", "count": 2 }
            }
        "#))
    }
}
```

| Tipo | Notas |
| --- | --- |
| `crafting_shaped`, `crafting_shapeless` | Un ingrediente puede ser `{"item": ..., "components": {...}}`, que debe coincidir por completo en cada componente indicado. Esas recetas no están en el libro de recetas. |
| `crafting_transmute` | Copia los componentes del objeto `input` a un solo `result`. `material_count` va de 1 a 8. |
| `smelting`, `blasting`, `smoking`, `campfire_cooking` | Un `ingredient` y un `cookingtime` de 1 a 32767 ticks. |
| `brewing` | `input`, `reagent` y un `output` por cada botella. [`"brew"`](events.md#world) tiene un ejemplo. |
| `stonecutting` | Un `ingredient`. |
| `smithing_transform` | `base`, y `template` y `addition` opcionales. |
| `smithing_trim` | Un `pattern` en lugar de un `result`. Se omite si el servidor no tiene el patrón. |

Cada tipo empieza por `minecraft:`. En los tipos de fabricación, `"player_only": true` reserva la receta a los jugadores: los fabricadores la omiten. Para que una receta dependa de quién la fabrica, compruébalo en [`"craft_item"`](events.md#blocks-items-and-inventories). Los ingredientes fuera de la cuadrícula de fabricación son objetos de vanilla. Un resultado puede ser uno de los objetos propios del plugin si ya está registrado y tiene una `base`.

Usa `GridIngredient` e `IngredientPart` de `calcite.ingredients` para un valor de `key` en una receta con forma o una entrada de `ingredients`. Llama a `.json()` en `GridIngredient.Item("flint")` o en `GridIngredient.Choices(set)` con un `RegistrySet` no vacío de objetos o una etiqueta de objetos de `RegistrySet.tag`. El aire produce `bad_argument`. También una etiqueta en un servidor anterior a la API 1.107.

Con `Json` de `std.json`, `try GridIngredient.Matching("book", [IngredientPart.CustomName(Json.Str("Notes"))]).json()` exige un libro llamado Notes. También puedes comprobar `ItemName`, `Lore`, `ItemModel`, `CustomModelData`, `PotionContents` y `PotionDurationScale`. Indica cada componente una sola vez. Debe coincidir el valor efectivo de cada componente indicado, incluidos los valores predeterminados. Se permiten componentes adicionales. `recipe_register` valida la receta completa.

`calcite.recipes` ofrece cuatro utilidades opcionales. En todas ellas, `.json()` devuelve un valor `Json`. Llama a `.register(ctx)` durante la carga para registrar la receta mediante `recipe_register`.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.recipes.{Cooker, CookingCategory, CookingRecipe, RecipeResult}

pub fn register_kiln(ctx: GlobalCtx) ! AbiError {
    let kiln = CookingRecipe {
        name: "blue_glass",
        cooker: Cooker.Furnace,
        input: ["lapis_lazuli"],
        result: RecipeResult { item: "blue_stained_glass", count: 2 },
        ticks: 100,
        experience: 0.25f32,
        category: CookingCategory.Blocks,
        group: "colored_glass",
    }
    try kiln.register(ctx)
}
```

`CookingRecipe` usa un `Cooker` (`Furnace`, `BlastFurnace`, `Smoker` o `Campfire`). Asigna a `ticks` un valor de 1 a 32767 y a `experience` uno de 0 a 32767. Las hogueras requieren cero puntos de experiencia.

Usa `CraftingRecipe` con `CraftingGrid.Shaped(rows, keys)`, `Shapeless(ingredients)` o `Transmute(input, material, count)`. En recetas con o sin forma, `GridIngredient` permite comprobar una etiqueta de objetos o los componentes.

Usa `StonecuttingRecipe` para el cortapiedras. `SmithingRecipe` admite `SmithingResult.Transform(RecipeResult)` o `SmithingResult.Trim(pattern)`. Para los adornos hacen falta los tres grupos de ingredientes, `template`, `base` y `addition`. Para cocinar, cortar piedra, trabajar en la mesa de herrería o transmutar, usa listas no vacías de nombres de objetos de Minecraft vanilla. No se admiten etiquetas.

`RecipeResult` contiene `item`, `count` y, opcionalmente, `components` con valores `IngredientPart`. El servidor sigue comprobando las entradas del registro, la propiedad, los límites de apilamiento, los patrones y el tamaño de la receta. En `Transmute`, `count` es el número de casillas de material, de 1 a 8. Su resultado debe tener cantidad 1 y ningún componente, y la entrada, el material y el resultado no pueden compartir objetos. `SmithingResult.Transform` también exige cantidad 1. Una lista no puede repetir un objeto.

Si un paquete de datos tiene una receta con el mismo nombre, prevalece la suya. De forma predeterminada, el plugin debe declarar las mismas recetas al recargarse.

Con `plugin-reload-registry-policy=reconfigure`, declara la lista completa en `on_load`. Conserva el nombre para cambiar una receta, usa un nombre nuevo para añadir otra u omítela para eliminarla. Si la recarga se completa, se conserva el orden de los plugins y se actualizan los libros de recetas y las vistas previas de fabricación abiertas. Si el servidor rechaza la recarga, se mantienen las recetas anteriores.

Falla con `bad_argument` para una definición que no se puede leer o de más de 8192 bytes, o un nombre de más de 256 bytes o de otro espacio de nombres; con `conflict` para un nombre ya usado; con `budget_exceeded` al pasar de 256 recetas para el plugin o 1024 para todos los plugins, y con `wrong_phase` después de la carga.

## Cambiar recetas de vanilla {#changing-vanilla-recipes}

El [paquete de datos](#in-a-data-pack) de un plugin puede cambiar o quitar recetas de vanilla sin nada de código. Para cambiar una, incluye un archivo en la misma ruta. Por ejemplo, `data/minecraft/recipe/torch.json` reemplaza la receta de la antorcha, y los jugadores la siguen desbloqueando como antes.

Para quitar una, añade un `filter` al `pack.mcmeta` que está junto a `data/`. Oculta también el avance que desbloquea la receta. Ese avance nombra la receta, y el servidor no arranca si un avance nombra una receta que no existe.

```json
{
  "pack": {"description": "No torches", "min_format": 129, "max_format": 129},
  "calcite": {"below_world": true},
  "filter": {
    "block": [
      {"namespace": "^minecraft$", "path": "^recipe/torch\\.json$"},
      {"namespace": "^minecraft$", "path": "^advancement/recipes/decorations/torch\\.json$"}
    ]
  }
}
```

`namespace` y `path` son expresiones regulares que pueden coincidir con cualquier parte del texto, así que `^` y `$` evitan que oculten otros archivos. El filtro oculta los archivos que coinciden en todos los paquetes que se cargan antes que el del plugin. Con `below_world`, los paquetes del mundo se cargan después, así que el dueño del servidor puede recuperar la receta con un paquete de datos. El servidor solo lee `pack.mcmeta` si el plugin tiene una carpeta `data/`.

## Tablas de botín {#loot-tables}

`loot_table_add(table, definition, flags)` añade grupos a una tabla de botín mientras se carga el plugin. La tabla puede ser de vanilla, de un paquete de datos o del propio plugin. Necesita `registries` y la API 1.157.

`definition` es texto JSON que solo contiene `pools`, escrito como en la tabla de un paquete de datos. Los grupos se tiran después de los de la tabla, en el orden de carga de los plugins. El servidor los añade al cargar los paquetes de datos, al arrancar y en cada `/reload`, así que no se ejecuta código del plugin al tirar la tabla.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "tags", name: "Tags", version: "0.1.0")
pub struct Tags {
    loot: Loot
}

pub struct Loot {}

impl Part for Loot {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        // One dungeon chest in ten gets an extra name tag.
        try ctx.loot_table_add(String("minecraft:chests/simple_dungeon"), String(#"
            {
              "pools": [{
                "rolls": 1,
                "condition": { "type": "minecraft:random_chance", "chance": 0.1 },
                "entries": [{ "type": "minecraft:item", "name": "minecraft:name_tag" }]
              }]
            }
        "#), 0)
    }
}
```

Con `flags` 0, una tabla que viene de uno de los paquetes de datos del mundo queda como la define ese paquete. Pasa `LOOT_ADD_DATA_PACKS` para añadir los grupos también ahí.

El servidor omite una adición que no puede usar y registra el motivo con el nombre del plugin: la tabla no existe, los grupos no se pueden leer o nombran algo que no está. Si los grupos de un plugin impidieran cargar los paquetes de datos, como una tabla que se contiene a sí misma, se omiten todas las adiciones de ese plugin.

De forma predeterminada, al recargar un plugin hay que declarar las mismas adiciones en el mismo orden. Con `plugin-reload-registry-policy=reconfigure`, la lista nueva sustituye a la anterior y las tablas cambian en el siguiente `/reload`.

Un servidor con adiciones no usa la caché de arranque, así que tarda más en iniciarse. Una cadena larga de tablas en la que cada una nombra varias veces a la siguiente puede hacer muy lenta la carga. Los grupos con los que la tabla pasaría de 512 niveles se omiten. Tras el siguiente `/reload`, los grupos de un plugin desactivado ya no están.

Falla con `bad_argument` si la tabla no es un ID o supera los 256 bytes, si la definición supera los 8192 bytes o contiene algo que no sea una lista `pools` no vacía, y con otros valores de `flags`. Falla con `budget_exceeded` al pasar de 256 adiciones por plugin o 1024 entre todos, y con `wrong_phase` después de la carga.

## Instrumentos y canciones de la caja de música {#instruments-and-jukebox-songs}

Usa `calcite.sounds` para crear el JSON de un paquete de datos. Antes de empaquetarlo, guarda el resultado de `song_file()` en `data/bells/jukebox_song/chime.json`. Para un instrumento, pasa un `Instrument<Json>` a `Instrument.json` y usa `data/bells/instrument/chime.json`. Las duraciones se indican en segundos. Con `registries`, `register_sound` registra un evento de sonido durante la carga.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.sounds.{JukeboxSong, SoundEvent}
import std.json.{Json}

pub fn song_file() -> Json ! AbiError {
    let song = JukeboxSong {
        sound_event: SoundEvent.Named("minecraft:block.note_block.pling"),
        description: Json.Str("Bell"),
        length_in_seconds: 1.5f32,
        comparator_output: 3,
    }
    return try song.json()
}

pub fn signal(ctx: LiveCtx) -> i32 ! AbiError {
    let song = try JukeboxSong.live(ctx, "bells:chime")
    return song.comparator_output
}
```

Con `live`, `JukeboxSong.live` y `Instrument.live` leen el archivo del paquete seleccionado de mayor prioridad que lo contiene. Si falta, devuelven `not_found`. Usa `JukeboxSong.read` o `Instrument.read` si ya tienes el JSON. En un `ItemEdit`, `set_song` acepta la clave de una canción y `song_of` lee la clave efectiva. `InstrumentRef.set` e `InstrumentRef.read` también admiten un `Instrument<Tag>` definido en el objeto. Las referencias se comprueban al construir el objeto.

## Conjuntos de sonidos de bloques {#block-sound-sets}

Un `BlockSoundSet` permite usar distintos sonidos al romper, pisar, colocar o golpear un bloque y al aterrizar sobre él. Cada sonido es opcional y admite un `SoundEvent` por nombre o definido en línea. Tanto `volume` (de 0,00001 a 10) como `pitch` (de 0,00001 a 2) valen 1 por defecto.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.sounds.{BlockSoundSet, SoundEvent}
import std.json.{Json}

pub fn softer_amethyst(ctx: LiveCtx) -> Json ! AbiError {
    var sounds = try BlockSoundSet.live(ctx, "minecraft:amethyst_block")
    sounds.volume = 0.75f32
    sounds.step_sound = some(SoundEvent.Named("minecraft:block.note_block.pling"))
    sounds.place_sound = some(SoundEvent.Inline("minecraft:block.glass.place", some(12.0f32)))
    return try sounds.json()
}
```

Con `live`, `BlockSoundSet.live` lee el archivo de mayor prioridad para una clave. Si falta, devuelve `not_found`. Usa `BlockSoundSet.read` para el JSON que ya tengas. Guarda el resultado de este ejemplo como `data/minecraft/block_sound_set/amethyst_block.json` en un paquete de datos. Editar la definición no cambia el mundo en ejecución. La consulta por clave no indica qué conjunto usa un estado de bloque.

## En un paquete de datos {#in-a-data-pack}

Los archivos del `data/` de un plugin, y los de cualquier otro paquete de datos, pueden nombrar por su ID los bloques, objetos, componentes, fluidos y tipos de entidad del plugin, en recetas, etiquetas, tablas de botín, avances, encantamientos y transformadores de bloques.

El paquete de datos de un plugin se carga después de los paquetes del mundo, así que sus archivos ganan a los de ellos. Para que los paquetes de un mundo puedan cambiar o quitar lo que trae el plugin, como con un mod de Fabric, pon junto a su `data/`, en `plugins/<id>/` o en la raíz del paquete `.calcite`, un `pack.mcmeta` con `"calcite": {"below_world": true}` al lado de `pack`. Entonces el paquete se carga justo después del de vanilla.

Un archivo que depende de la configuración del plugin se puede crear mientras el plugin carga: `data_pack_file(path, contents)` lo añade al paquete de datos del plugin para este arranque, por encima de un archivo que el plugin traiga en la misma ruta. Crea los archivos que cambian la generación del mundo a partir de lo que devuelve `worldgen_config_offer`. Es la configuración que el mundo conserva, así que sus chunks nuevos encajan con los antiguos aunque alguien cambie los ajustes.

El mundo conserva una configuración ofrecida para una dimensión por su nombre, como `minecraft:overworld`, pero no una ofrecida para `*`. El plugin cuenta entonces como uno que genera esa dimensión: el servidor no arranca con el mundo si falta el plugin o si una actualización no nombra la versión anterior en [`continues`](worldgen.md). Solo un plugin que se ejecuta de forma nativa puede añadir archivos así. Si su propio paquete tiene un enlace, o una carpeta donde el plugin añade un archivo, el registro lo dice y se omite todo el paquete. Un mundo que conserva una configuración así tampoco arranca entonces.

El `type` de una receta puede ser un `recipe_serializer` registrado por un plugin. El servidor solo comprueba que el archivo es un objeto con un tipo que conoce. Ningún libro de recetas muestra la receta, pero los avances y las etiquetas de recetas pueden nombrarla. El plugin lee el archivo él mismo con `live_resource`, desde su [instancia live](live-instance.md#data-packs).

El servidor nunca hace una receta así en un horno ni en un cortapiedras. La hace en una mesa de trabajo, en la cuadrícula propia de un jugador y en un fabricador si la definición del serializador tiene `crafting: 1b`, como con `CustomRecipe` de Java. La instancia live del plugin dice entonces qué da una cuadrícula, en la llamada live `craft`:

- La entrada es el ancho y el alto de la cuadrícula como `u32` little-endian, sin las filas y columnas vacías que rodean lo que contiene, después el ID de la receta y después la pila de cada ranura, fila por fila, todas con una cantidad de 1. El ID y cada pila van precedidos de su longitud como `u32` little-endian.
- La respuesta es la pila que da la cuadrícula, o nada si no coincide. Entonces les toca a las recetas siguientes.
- Cada ranura conserva el `crafting_remainder` de su objeto.

El servidor guarda cada respuesta y solo vuelve a preguntar por otra cuadrícula, después de `/reload` o cuando la instancia live ha empezado de nuevo, así que una respuesta solo puede depender de la entrada. Las llamadas llegan sin jugador, y un plugin que falla no da nada. `live_craft` pasa por alto estas recetas para las cuadrículas por las que el servidor aún no ha preguntado.

Los bloques y entidades que guardan su estado en memoria y actúan en cada tick están en [Instancias live](live-instance.md).

## Un paquete de datos propio {#a-data-pack-of-its-own}

Un plugin también puede crear un paquete de datos mientras se carga, con todo lo que puede tener uno: encantamientos, tipos de daño, etiquetas, recetas, tablas de botín y lo demás, en cualquier espacio de nombres. Es un segundo paquete junto al que trae el plugin, y `data_pack_put` pone archivos en él. Pueden usarlo los plugins nativos y los WASM. En cambio, `data_pack_file` añade archivos al paquete que trae el plugin y solo funciona en un plugin nativo. El segundo paquete se lee después de los paquetes del mundo y de la carpeta `data` del plugin. `/datapack list` lo muestra como `plugin/<id>/made`. Se crea de nuevo cada vez que se carga el plugin, así que puede seguir los ajustes del plugin.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    glow: Glow
}

pub struct Glow {}

impl Part for Glow {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.data_pack_put(String("data/lamps/enchantment/glow.json"), #"{"description": "Glow", "supported_items": "minecraft:redstone_lamp", "weight": 5, "max_level": 1, "min_cost": {"base": 10, "per_level_above_first": 0}, "max_cost": {"base": 40, "per_level_above_first": 0}, "anvil_cost": 2, "slots": ["hand"]}"#.to_bytes())
        try ctx.data_pack_put(String("data/minecraft/tags/enchantment/in_enchanting_table.json"), #"{"values": ["lamps:glow"]}"#.to_bytes())
    }
}
```

En una etiqueta se conserva lo que tienen otros paquetes, salvo que el archivo tenga `"replace": true`.

| Llamada | Qué hace | Falla con |
| --- | --- | --- |
| `data_pack_put(path, contents)` | Pone un archivo en el paquete, o reemplaza el que dio para esa ruta. El JSON tiene que ser JSON. Su contenido se comprueba cuando el servidor lee sus paquetes. | `missing_capability` sin `registries`. `denied` sin `console` para funciones, estructuras, generación de mundos, generadores de pruebas y etiquetas de funciones, que pueden ejecutar comandos. `wrong_phase` después de la carga. `bad_argument` para una ruta que un paquete no puede tener, un texto que no es JSON o un paquete demasiado grande, con el motivo en `last_error`. |
| `data_pack_read(folder)` | Da los archivos JSON de una carpeta como `tags/item`, con las carpetas que contiene: un compuesto NBT con una lista para el ID de cada archivo, con el archivo tal como lo tiene cada paquete, primero el del más bajo. Incluye los paquetes de Minecraft, los del mundo y los de los plugins cargados antes que este. | `missing_capability` sin `registries`. `wrong_phase` después de la carga. `bad_argument` para una carpeta que un paquete no puede tener. |

Si el paquete no se puede leer al iniciar el servidor, este registra el motivo, desactiva el plugin y se inicia sin él. Con el servidor en marcha, el plugin solo se puede recargar si da los mismos archivos. De lo contrario hace falta reiniciar.

Referencia (en inglés): [registro](../../../../../docs/plugins/api/registry.md).
