---
title: Inventarios
description: Cómo leer y cambiar los inventarios de los jugadores, crear objetos personalizados y lo que hacen, y abrir contenedores sin un bloque detrás.
---

# Inventarios

Un plugin obtiene el inventario de un jugador con `player_inventory` y lo lee y escribe de ranura en ranura. Los stacks de objetos cruzan la ABI como NBT, tal como los guarda vanilla: un compuesto con `id`, `count` y `components` opcional. Una ranura vacía son bytes vacíos. Una [instancia live](live-instance.md#menus) puede abrir menús cuyas ranuras lleva por su cuenta, también para clientes con un mod.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "handsfree", name: "Hands free", version: "0.1.0")
pub struct HandsFree {
    join: Join
}

const OFF_HAND: u32 = 40

// Players join with an empty off hand. What was there moves to the first
// free hotbar slot, if there is one.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let bag = try ctx.player_inventory(player)
    let held = try ctx.inventory_get(bag, OFF_HAND)
    if held.is_empty() { return }
    for slot in 0u32..9 {
        if (try ctx.inventory_get(bag, slot)).is_empty() {
            try ctx.inventory_set(bag, slot, held)
            try ctx.inventory_set(bag, OFF_HAND, [])
            return
        }
    }
}
```

El plugin solicita `events` y `world_write` en `plugin.toml`, que se conceden al solicitarlas.

Un manejador de cargas en juego puede usar `crafting_transfer` para colocar conjuntos completos en la mesa de trabajo abierta. El servidor usa los objetos del jugador, actualiza el inventario y la cuadrícula juntos y puede informar si se aplicó el traslado.

## Inventarios de jugadores {#player-inventories}

El inventario de un jugador tiene 41 ranuras: de 0 a 8 la barra rápida, de 9 a 35 el resto, de 36 a 39 los pies, las piernas, el pecho y la cabeza, y 40 la mano secundaria. El handle de `player_inventory` sirve durante el resto de la llamada. Las escrituras se ponen en cola y se aplican en orden cuando el manejador termina, y las lecturas posteriores en la misma llamada ya las ven.

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `player_inventory(player)` | El inventario del jugador. | `out_of_region`, `stale_handle`. |
| `inventory_size(inventory)` | El número de ranuras, 41. | `stale_handle` para un handle de otra llamada o de un jugador que se ha ido. `out_of_region`. `conflict` para una [edición de menú descartada](#virtual-containers). |
| `inventory_get(inventory, slot)` | El stack de una ranura como NBT, o bytes vacíos para una ranura vacía. | `bad_argument` para una ranura por encima de 40. `stale_handle`, `out_of_region`. `conflict` como en `inventory_size`. |
| `inventory_set(inventory, slot, item)` | Pone un stack en una ranura, o la vacía con bytes vacíos. Requiere `world_write`. | `bad_argument` para una ranura por encima de 40, un stack sin un `id` de tipo cadena o componentes que no coinciden con sus codecs. `bad_layout` si `item` no es NBT. `conflict` después de `player_drop_slot`, `player_drop_stack`, `player_grant_items` o `player_item_transaction` en la misma llamada. `stale_handle`, `out_of_region`. |

Estas llamadas también funcionan con otros inventarios: el que recibe un manejador de `"container_open"`, que se puede cambiar; los de solo lectura que dan `"inventory_click"`, `"virtual_menu"` y `"container_close"` (`denied` para `inventory_set`); y un [contenedor virtual](#virtual-containers) mientras se ejecuta la llamada que lo abrió. Tienen sus propios tamaños, así que consulta `inventory_size`. Las instantáneas de `reserved_loot` son de solo lectura.

## Recuperación de inventarios {#inventory-recovery}

La API 1.192 requiere una [concesión explícita](capabilities-and-budgets.md#capabilities) de `recovery_read` para todas estas llamadas. Comprueba `available(ctx)` en `calcite.recovery`. Envía `Recovery.capabilities()` para consultar los límites y los permisos. El número de solicitud de `recovery_query` o `recovery_apply` pertenece a este plugin. Consulta `recovery_result` en un tick posterior. El SDK lee la respuesta inmutable en páginas de hasta 1 MiB. Si devuelve `none`, sigue pendiente.

```calx
import calcite.{AbiError, GlobalCtx, Uuid}
import calcite.recovery.{Recovery, Reply, poll}

pub fn inspect(ctx: GlobalCtx, uuid: Uuid) -> i64 ! AbiError {
    let query = try Recovery.inventory(uuid)
    return try query.submit(ctx)
}

pub fn result(ctx: GlobalCtx, ticket: i64) -> Reply? ! AbiError {
    return try poll(ctx, ticket)
}

pub fn select_slot(ctx: GlobalCtx, reply: Reply, operation: i64, slot: i32) -> i64 ! AbiError {
    let before = try reply.inventory()
    var after = try before.contents()
    after.selected = slot
    let change = try Recovery.replace(before, operation, after)
    return try change.submit(ctx)
}
```

Usa `inspect` con el UUID del jugador. Llama a `select_slot` solo con autorización del personal y tras recibir una respuesta `ok`. Conserva la instantánea original para la comparación. Incluye 41 ranuras, las 27 del cofre de Ender, la selección y los valores exactos de experiencia. Las ranuras vacías se representan con compuestos vacíos. Cierra primero el menú y vacía el cursor y la cuadrícula de fabricación. Obtén otra instantánea tras un conflicto, una reconexión, una reaparición o un cambio de mundo. Una instantánea puede ocupar hasta 4 MiB y una transacción de jugador hasta 256 KiB.

Para escribir también hacen falta `recovery_write`, `world_write` y `action_audit`. Una compensación exige tanto `compensation` como `recovery_compensate`. Guarda la solicitud exacta con un número de operación nuevo y creciente. El número de solicitud solo confirma que está en la cola. Si se pierde la respuesta, consulta `Recovery.receipt(Target.Player(uuid), operation)` antes de reintentar. Un resultado desconocido sigue sin resolverse. Usa `Recovery.undo` con un número nuevo y el resultado exacto que se confirmó. Una respuesta `unavailable` con `busy`, `prior_save` o `backpressure` no ha cambiado nada, así que vuelve a enviar la misma solicitud un poco después. El servidor conserva todos los números para siempre, pero descarta los detalles de los resultados antiguos cuando necesita espacio. `expired` significa que la solicitud ya terminó y nunca volverá a ejecutarse, así que guarda los resultados que necesites.

Para compensar a un jugador desconectado, guarda la solicitud en el almacenamiento persistente del plugin. `Recovery.grant_on_join` usa la última captura en línea confirmada y sin cambios pendientes y requiere un seguimiento ininterrumpido. La cola se mantiene en memoria. Si recibes `queued` o `pending`, consulta el recibo cuando el jugador inicie sesión. Si el servidor está ocupado guardando cuando entra, la entrega espera a su próxima entrada.

Cada plugin puede usar la última captura válida de cada uno de los últimos 2048 jugadores consultados. Si se pierde parte del historial o se descarta una captura, `unavailable` con `checkpoint` indica que hace falta una captura nueva de ese mismo jugador en línea.

### Leer el historial del inventario {#reading-inventory-history}

Llama a `begin_history` una vez. Tanto `recovery_watch` como `Recovery.history()` requieren `recovery_read`, `recovery_history` y `action_audit`.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.recovery.{Recovery, watch}

pub fn begin_history(ctx: GlobalCtx) ! AbiError {
    try watch(ctx, true)
}

pub fn read_history(ctx: GlobalCtx, saved_through: i64?) -> i64 ! AbiError {
    let query = try Recovery.history(0, 64, saved_through)
    return try query.submit(ctx)
}
```

En un tick posterior, guarda una instantánea sin cambios pendientes y su `cursor` para cada jugador autenticado que sigas. Llama a `read_history(ctx, none)` y consulta el ticket hasta obtener respuesta. Usa `reply.history()` para leer las respuestas `ok` y `gap`.

Para cada jugador, reproduce las filas posteriores a su cursor. En `inventory_change`, `changes` muestra los valores `before` y `after` de los cambios confirmados, incluida la experiencia. Conserva por separado las escrituras en la misma ranura durante un tick. Vincula las transferencias conocidas mediante `transaction`.

`counterparts` enumera las demás ranuras de la transferencia. Si solo cambió el contenedor, `inventory_peer` conserva la revisión del jugador y `changes` queda vacío. Busca el mismo `transaction` en `inventory_drop` para obtener el `item_uuid` del objeto soltado. En `editors`, `editor` identifica al plugin que modificó una acción aceptada. `actor` sigue identificando al jugador.

- Ante `inventory_gap` o si `row.needs_baseline` es verdadero, pausa la reproducción para ese UUID hasta que tu plugin guarde otra instantánea. Comprueba que `history_epoch` y `gap_id` de las filas siguientes coincidan con los de la instantánea.
- Si `page.missed` es distinto de cero o cambia `page.epoch`, toma nuevas instantáneas de todos los jugadores que sigas, aunque la página esté vacía. Las instantáneas no permiten reconstruir las filas perdidas.

El cero inicial reanuda la lectura desde la última confirmación del plugin. Elimina duplicados por `row.id`. Guarda la página completa y las instantáneas necesarias antes de pasar `some(page.through)` en la siguiente llamada.

El registro de una muerte por sí solo no demuestra qué sigue faltando. Solo `committed` confirma la modificación de los datos del jugador. Si recibes `uncertain`, consulta el recibo original y evita repetir la entrega.

Lee todas las páginas de `Recovery.lineage` para este mundo y esta muerte. Tras reaparecer, la pérdida de un objeto destruido solo se puede confirmar con un guardado completo mediante `save-all flush`. El autoguardado y `save-all` por sí solos no bastan. Si el seguimiento ha sido continuo, usa `Recovery.claim` una vez por ranura original con los mismos componentes y la cantidad positiva exacta de `eligible`. Detente si faltan datos o cambia la época. Los objetos de plugins, los contenedores y las pilas que puedan contener otros objetos se conservan en el historial. Su desaparición por sí sola no permite recuperarlos. El servidor recuerda un número limitado de muertes en cada mundo, así que reclama pronto. Una muerte más antigua devuelve `gap`, y una fila `forgotten` significa que ya no se puede acreditar nada más de ella.

Para las recompensas inmediatas por la muerte de una criatura, relaciona `entity_death.event_id` con `entity_death_result.death_event` en la misma época. Solo `recorded` confirma las inserciones, los rechazos y las fusiones de orbes de experiencia indicados. Si falta el resultado o figura `unknown`, no hay confirmación. Nunca concedas objetos basándote en estas filas.

## Objetos personalizados {#custom-items}

Registra el tipo durante la carga con la capacidad `registries`. Los plugins nativos y Wasm usan el mismo SDK. El servidor guarda `smith:charm`. El cliente de vanilla ve una esmeralda si no tiene el modelo del paquete de recursos. Usa `creative: false` si solo el servidor debe entregar el objeto.

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{plugin}
import calcite.combat_items.{AttackRange, BlocksAttacks, DamageReduction}
import calcite.item_types.{ItemType, register_private_component}
import calcite.items.{edit_item, new_item}
import calcite.kit.{Part}
import std.nbt.{Tag}

@plugin(id: "smith", name: "Smith", version: "0.1.0")
pub struct Smith {
    content: Content
}

pub struct Content {}

impl Part for Content {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try register_private_component(ctx, "charges", Tag.String("int"))
        var charm = ItemType { base: "minecraft:emerald", max_stack: 1, creative: false }
        charm.components.insert("smith:charges", Tag.Int(7))
        _ = try charm.register(ctx, "charm")
    }
}

pub fn make_charm(ctx: RegionCtx) -> List<u8> ! AbiError {
    var item = try new_item("smith:charm")
    try item.named("Aurora")
    try item.model("smith:aurora")
    try item.glint(true)
    return try item.build(ctx)
}

pub fn spend(ctx: RegionCtx, stack: List<u8>) -> List<u8>? ! AbiError {
    if stack.is_empty() { return none }
    var item = try edit_item(ctx, stack)
    if item.item_id() != "smith:charm" { return none }
    let Tag.Int(n) = try item.component(ctx, "smith:charges") else return none
    if n < 1 { return none }
    try item.set("smith:charges", Tag.Int(n - 1))
    return some(try item.build(ctx))
}

pub fn parry(ctx: RegionCtx, stack: List<u8>) -> List<u8> ! AbiError {
    var item = try edit_item(ctx, stack)
    var reach = (try AttackRange.read(ctx, item)) ?? AttackRange()
    var guard = (try BlocksAttacks.read(ctx, item)) ?? BlocksAttacks()
    reach.max_reach = 4.0f32
    guard.damage_reductions = [DamageReduction { factor: 0.5f32 }]
    try reach.set(mut item)
    try guard.set(mut item)
    return try item.build(ctx)
}
```

En una misma llamada de región, pasa la ranura actual de `inventory_get` a `spend`. Usa `inventory_set` solo si devuelve `some`. `build` valida la pila entera sin modificar el inventario. No escribas datos de una llamada anterior.

`change` consulta el parche y `component` el valor efectivo. `unset` oculta el valor predeterminado, `reset` lo restaura y `copy_component` copia un valor resuelto. `set` acepta los componentes persistentes que valide su códec. Las reglas de `Tool` deciden por separado la velocidad y las recompensas en orden. `modifier` sustituye el par de atributo e ID. `on_consume` añade un efecto.

Desde la API 1.142, `components(ctx)` ([`item_defaults`](api/inventory.md#item_defaults)) devuelve todos los valores efectivos, incluidos los heredados. `item_defaults` devuelve `wrong_phase` en `on_load` tanto en la primera carga como al volver a cargar el plugin. `changed_keys()` solo enumera los cambios, incluidas las eliminaciones. `overridden` comprueba si el valor difiere del predeterminado.

`with_changes` copia los cambios elegidos en una pila nueva y valida el resultado completo. El filtro recibe identificadores completos. Si seleccionas `minecraft:enchantments` o `minecraft:stored_enchantments`, también se copian los encantamientos inactivos de ese componente. `matches_without` ignora los componentes de la lista y, si el último argumento es `true`, la cantidad. Si la lista incluye un componente desconocido, `matches_without` devuelve `not_found`. Siempre compara el tipo de objeto y los encantamientos inactivos.

`parry` fija el alcance máximo normal en cuatro bloques y reduce a la mitad el daño de los golpes que cumplan las condiciones al bloquear. Un objeto sin `attack_range` usa el `entity_interaction_range` del jugador. Después de `parry` usa los valores del componente, con un margen de 0.3 alrededor de la entidad y un alcance de 5 en modo creativo. `read` incluye los valores heredados y devuelve `none` si falta el componente. `set` sustituye solo ese componente. En `damage_reductions` se aplican en orden todas las reglas que coincidan. Una lista vacía no bloquea ningún daño. Usa un `RegistrySet` de `REGISTRY_DAMAGE_TYPE` para `types` o `bypassed_by`, `BlockingWear` para el desgaste del objeto y `SoundEvent` para los sonidos.

`put_data` y `put_tag` guardan `custom_data` con espacio de nombres visible para el cliente. No lo uses para comprobar cargas ni propietarios. Los demás plugins del servidor pueden leer los componentes privados, que no se envían al cliente.

Vincula una pila con `edit.bind_to(ctx, owner)`, donde `owner` es el UUID del jugador. Consulta el vínculo con `edit.bound_to(ctx)` o quítalo con `edit.unbind(ctx)`. Guarda la pila modificada. El UUID es visible en `minecraft:custom_data` bajo `calcite:soulbound`. Los servidores anteriores sin esta función lo tratan como un dato normal.

El dueño puede mover y equipar el objeto, pero no tirarlo ni guardarlo en un cofre. Un bloque vinculado no se puede colocar. Una barca, una vagoneta, un soporte para armaduras o un cuadro vinculados sí, y al romperlos dejan un objeto normal. Lo conserva al morir, incluso con la maldición de desaparición. La restricción se extiende a los sacos y cajas que lo contienen. Las tolvas no pueden moverlo. El objeto se puede gastar o consumir. Los operadores y los plugins con acceso de escritura pueden sustituirlo o eliminarlo.

### Información emergente y datos del modelo {#tooltips-and-model-data}

Este ejemplo oculta los encantamientos en la información emergente y deja `reward` como único valor de `strings`. Para que cambie el aspecto del objeto, el paquete de recursos debe usar ese valor. `mark_reward` devuelve una pila independiente sin modificar el inventario.

```calx
import calcite.{RegionCtx, AbiError}
import calcite.items.{edit_item, TooltipEdit, ModelDataEdit}

pub fn mark_reward(ctx: RegionCtx, stack: List<u8>) -> List<u8> ! AbiError {
    var item = try edit_item(ctx, stack)
    _ = try item.edit_tooltip(ctx, TooltipEdit { hide: [String("enchantments")] })
    _ = try item.edit_model_data(ctx, ModelDataEdit { strings: some([String("reward")]) })
    return try item.build(ctx)
}
```

Llama a `item.current_tooltip(ctx)` y usa `.hides(name)` en el resultado para ver si un componente figura en la lista de ocultos, independientemente de `hide_tooltip`. No puedes incluir el mismo componente en `hide` y `show`, ni siquiera con nombres distintos como `enchantments` y `minecraft:enchantments`.

`hide_groups` y `show_groups` aceptan valores de `TooltipGroup`, también junto a nombres en la misma edición. `TooltipGroup.Details` es lo que contiene el objeto: 17 componentes, como `potion_contents`, `banner_patterns`, `map_id` y `written_book_content`. No incluye `jukebox_playable`, `ominous_bottle_amplifier` ni `suspicious_stew_effects`, que puedes ocultar por su nombre. Cada uno de los demás grupos es un solo componente, y `components()` enumera los identificadores. Para recuperar una línea de un grupo oculto, indica su nombre en `show` en una edición posterior. `hides_group(group)` y `hidden_groups()` solo cuentan un grupo cuando está oculto por completo.

Si una edición nombra un componente desconocido o pide ocultar y mostrar el mismo, el objeto queda como estaba. Al mostrar algo que el objeto oculta de forma predeterminada, el cambio se guarda en la pila. `item.reset("tooltip_display")` vuelve al valor predeterminado. Una línea oculta solo desaparece de la información emergente. Los clientes siguen recibiendo el componente, así que guarda los datos secretos en uno privado.

`item.current_model_data(ctx)` lee los datos efectivos del modelo. Solo se sustituyen las listas que indiques. Usa `[]` para vaciar un canal. Los demás conservan sus valores y su orden. Indica los colores nuevos en RGB de 24 bits. Si la edición no cambia ningún valor, los componentes ausentes, eliminados o heredados se mantienen como estaban.

### Nombres, rareza y descripción {#names-rarity-and-lore}

`calcite.item_names` da el nombre que ven los jugadores. Este ejemplo envía el nombre de una pila entre corchetes, con su información emergente al pasar el cursor.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_names.{ItemName}
import calcite.items.{edit_item}
import calcite.kit.{to_bytes}

pub fn show_name(ctx: RegionCtx, player: Player, stack: List<u8>) ! AbiError {
    let item = try edit_item(ctx, stack)
    let name = try ItemName.read(ctx, item)
    try ctx.player_send(player, to_bytes(name.label()), false)
}
```

`text()` es el nombre personalizado; si no hay, el título de un libro firmado, y si tampoco, el nombre propio del objeto. En las pociones, las flechas con efecto, las cabezas de jugador, las brújulas con `lodestone_tracker` y los escudos teñidos, ese nombre depende de lo que lleve la pila. Un objeto de un plugin usa su `item_name` o, si no tiene, su identificador. Si su `base` es uno de los anteriores, los clientes pueden mostrar otro nombre, ya que se guían por lo que lleva la pila.

`styled()` añade el color de la rareza y pone en cursiva los nombres personalizados. `hover` es solo la información emergente, para tus propios textos. No incluye los componentes de los plugins ni los encantamientos inactivos, tampoco los de las pilas que contiene el objeto. `custom_data` se mantiene, porque los clientes ya lo reciben con el objeto.

Cada cliente muestra los nombres traducidos en su idioma. `translation_key()` da la clave del nombre propio del objeto. Para un texto en inglés, por ejemplo en un registro, llama a `ctx.text_plain(to_bytes(name.text()))`. Igual que `components`, `ItemName.read` necesita la API 1.142 y devuelve `wrong_phase` en `on_load`.

`Rarity.read(ctx, item)` da la rareza guardada y `Rarity.Epic.set(mut item)` la cambia. `name.rarity` también tiene en cuenta los encantamientos, como el color del nombre, pero no los inactivos.

Los nombres personalizados y las descripciones van en cursiva salvo que su texto indique otra cosa. `upright(ctx, text)` convierte un `Text` en una etiqueta sin cursiva, para `item.set("custom_name", tag)` o `item.lore_line`. `shown_lore(ctx, item)` da la descripción con el color y la cursiva de la información emergente.

### Compostaje, huevos generadores y cuero {#composting-spawn-eggs-and-leather}

`calcite.item_info` responde lo que el juego sabe de un objeto. Este ejemplo dice lo bien que se composta una pila.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_info.{compost_chance}
import calcite.items.{edit_item}

pub fn compost_note(ctx: RegionCtx, stack: List<u8>) -> String ! AbiError {
    let chance = try compost_chance(ctx, try edit_item(ctx, stack)) else return String("Doesn't compost")
    return "Adds a layer {i32.saturate(chance * 100.0 + 0.5)}% of the time"
}
```

`compost_chance(ctx, item, level)` es la probabilidad, de 0 a 1, de que un objeto añada una capa a un compostador con `level` capas. `none` significa que los compostadores no aceptan el objeto, y 0, que lo aceptan sin ganar nunca una capa. Omite `level` para preguntar por un compostador con una capa: en vanilla, uno vacío siempre gana la primera. A partir de 7 capas, la probabilidad es 0.

La probabilidad depende del componente `compostable` de la pila y de los paquetes de datos cargados, también después de `/reload`. La llamada falla con `unsupported` si un paquete de datos la hace depender de algo más que el compostador, como una puntuación. Necesita la API 1.176. Para pasar un estado de bloque propio, llama a [`item_compost_chance`](api/inventory.md#item_compost_chance).

`spawn_egg(ctx, "minecraft:pig")` da el ID del huevo generador de una criatura, o `none` si no tiene. El huevo de un plugin se encuentra por su ID, `brutes:brute_spawn_egg` para `brutes:brute`, y debe generar esa criatura de forma predeterminada. `spawned_type(ctx, item)` lee qué genera una pila.

`shown_color(ctx, item)` da el color de un objeto teñido en RGB. La armadura de cuero de vanilla sin tinte da `LEATHER_COLOR`, y cualquier otro objeto sin tinte da `none`.

### Descripción por jugador {#lore-per-viewer}

`player_item_lore(player, rows)` muestra a un jugador una descripción distinta en los objetos, sin cambiar los objetos. En el SDK, llena un `ViewerLore` con `put(ctx, key, lines)` y envíalo con `send` desde la región del jugador. Cada envío reemplaza todo lo que el plugin le mostraba antes a ese jugador, y uno vacío lo quita todo. Dura hasta que el jugador se desconecta o el plugin se recarga.

`key` es la ruta de uno de los objetos personalizados del plugin, como `charm`. Para dar una línea a cualquier otro stack, ponle una clave con `viewer_key`. Los demás clientes pueden verla, así que úsala solo para presentación. Una clave sin líneas oculta la descripción del objeto. Los jugadores en modo creativo ven la descripción guardada.

Falla con `denied` para una clave de otro espacio de nombres, y con `bad_argument` al pasar de 32 claves, 16 líneas por clave, 256 bytes por línea u 8192 bytes en total.

### Objetos como texto {#items-as-text}

`calcite.item_text` escribe un objeto como lo hacen los comandos, para guardarlo en un archivo de configuración o mostrar a un administrador lo que lleva.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_text.{format_item, parse_item}
import calcite.items.{edit_item}

// Such as minecraft:iron_sword[minecraft:damage=5,!minecraft:tool].
pub fn describe(ctx: RegionCtx, stack: List<u8>) -> String ! AbiError {
    let item = try edit_item(ctx, stack)
    return try format_item(ctx, item)
}

pub fn three_of(ctx: RegionCtx, text: String) -> List<u8> ! AbiError {
    let item = try parse_item(ctx, text, 3)
    return try item.build(ctx)
}
```

El texto contiene el identificador completo y los cambios propios de la pila, sin la cantidad ni los valores predeterminados del objeto. A diferencia de `hover`, incluye los componentes de los plugins, también los privados, así que no lo muestres a jugadores que no deban verlos.

`parse_item` lee lo mismo que `/give`, por ejemplo `iron_sword[damage=5,!tool]`, y comprueba la pila terminada. Devuelve `not_found` si no conoce el objeto y `bad_argument` para cualquier otra cosa que no pueda leer. `format_item` devuelve `unsupported` si a partir del texto no se podría recuperar la misma pila. Ocurre con encantamientos inactivos, con un NaN en los datos o con más de 64 KiB de cambios.

### Comida, bebidas y equipo {#food-drinks-and-equipment}

`calcite.consumables` define lo que ocurre al consumir un objeto. `tonic` crea una bebida que se toma en medio segundo. Cura el veneno, luego da velocidad la mitad de las veces e inicia un tiempo de reutilización de diez segundos.

```calx
import calcite.{AbiError, REGISTRY_MOB_EFFECT, RegionCtx}
import calcite.consumables.{Consumable, ConsumeEffect, Food, UseAnimation, UseCooldown}
import calcite.items.{ItemEffect, new_item}
import calcite.registry_sets.{RegistrySet}
import calcite.sounds.{SoundEvent}

pub fn tonic(ctx: RegionCtx) -> List<u8> ! AbiError {
    var poison = RegistrySet.empty(REGISTRY_MOB_EFFECT)
    _ = try poison.add(ctx, "poison")
    let drink = Consumable {
        seconds: 0.5f32, animation: UseAnimation.Drink, particles: false,
        sound: some(SoundEvent.Named("item.honey_bottle.drink")),
        effects: [
            ConsumeEffect.Remove(poison),
            ConsumeEffect.Apply([ItemEffect { id: "speed", ticks: 200 }], 0.5f32),
        ],
    }
    let gain = Food { nutrition: 2, saturation: 0.4f32, can_always_eat: true }
    let wait = UseCooldown { seconds: 10.0f32 }
    var item = try new_item("honey_bottle")
    try drink.set(mut item)
    try gain.set(mut item)
    try wait.set(mut item)
    return try item.build(ctx)
}
```

Un objeto sin `Consumable` no se puede comer ni beber. `Food` indica cuánto alimenta. Sin `can_always_eat`, los jugadores que no tienen hambre solo pueden tomarlo en modo creativo. Los `effects` se aplican en orden al terminar. `Apply` da todas sus dosis o ninguna con una sola tirada, y los demás son `Remove`, `ClearAll`, `Teleport` y `PlaySound`. Sin `sound`, usar el objeto no hace ruido.

`Equippable`, en `calcite.equipment`, es el componente `equippable` completo: la ranura, los sonidos, el `asset_id`, quién puede llevar el objeto y si los dispensadores y las tijeras funcionan con él.

`read` y `set` funcionan igual que en `AttackRange`. `item.food`, `item.cooldown` e `item.equip` son formas más breves de fijar los campos habituales. Para los valores predeterminados de un objeto personalizado, inserta `as_tag()` en `components`. `Consumable.read` devuelve `unsupported` si un efecto tiene `hidden_effect`, porque no puede conservarlo. Lee una pila así con `item.component`.

### Habilidades de objetos {#item-abilities}

`calcite.item_abilities` convierte un clic con un objeto en una sola acción. Suscríbete con `@on` a los eventos desde los que empieza la habilidad: `"player_use_item"` (un clic derecho), `"player_interact_block"`, `"player_interact_entity"` o `"player_swing"`. `ability_input(ctx, e)` lee el evento, y da `none` para una mano vacía o un clic que ya tomó otro manejador. `claim(ctx, rule)` comprueba el objeto, la mano y si el jugador está agachado, vuelve a mirar la ranura y marca el clic como manejado, así que llámalo antes de hacer nada.

En `player_interact_block`, usa `BlockClick.read(e)` de `calcite.item_abilities`. Llama a `set_block(ctx, false)` para omitir la acción del bloque y dejar que actúe el objeto, por ejemplo para colocar un bloque contra un barril. Con `set_item(ctx, false)` se conserva la acción normal de la mano principal, como abrir el barril, sin que el bloque tome el objeto ni este se coloque.

Con el objeto desactivado, el bloque solo ejecuta la acción predeterminada de la mano principal si la pila original daría `TRY_WITH_EMPTY_HAND`. Una segunda flor deja la maceta llena tal como está. Un palo no hace estallar un nexo de reaparición cargado si la otra mano sostiene piedra luminosa. Si se pudiera colocar una vela en un pastel, no se coloca ni se come el pastel.

Aunque desactives el bloque, la instancia en vivo sigue recibiendo el clic y puede abrir su propio menú. En servidores anteriores, `BlockClick.read` usa `true` para cada opción ausente.

Ambas opciones empiezan en `true` para cada mano. Otro manejador puede cambiarlas después. Se siguen comprobando la postura agachada, los permisos y el tiempo de reutilización. Cancelar detiene ambas acciones. Una petición aparte de `player_use_item` tiene su propia decisión.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.item_abilities.{Ability, ability_input}
import calcite.kit.{Event}

@plugin(id: "mender", name: "Mender", version: "0.1.0")
pub struct Mender {
    mend: Mend
}

// Sneak and right-click with an amethyst shard to heal two hearts, every five seconds.
@on("player_use_item")
pub fn mend(ctx: RegionCtx, e: Event) ! AbiError {
    let rule = Ability { item: "minecraft:amethyst_shard", sneaking: some(true), cooldown_ticks: 100 }
    var click = (try ability_input(ctx, e)) else return
    if try click.claim(ctx, rule) {
        try ctx.player_heal(click.player, 4.0f32)
    }
}
```

- `cooldown_ticks` (de 0 a 72000) muestra el enfriamiento de vanilla en el objeto, y solo funciona con `"player_use_item"`. Reclamar un movimiento del brazo conserva la animación. Usa `Event.cancel` para ocultarla a los demás jugadores. El ataque es independiente.
- Para gastar una carga al iniciar el enfriamiento, define `after_use: some(try item.build(ctx))` en la regla `Ability` que pasas a `claim` en `player_use_item`. Es una propuesta de cambio. Deja la casilla intacta hasta que termine el evento. Usa `after_use: some([])` para dejar la mano vacía. Omite el argumento para conservar el objeto.
- Un clic en un bloque también puede enviar un uso. `AbilityGate`, que se guarda por jugador, deja que una habilidad se ejecute como mucho una vez por tick.
- Compara el ID del objeto o un componente privado, nunca su nombre ni su descripción, que un jugador puede copiar.

Otros módulos ayudan con el resto:

| Módulo | Para |
| --- | --- |
| `calcite.item_cooldowns` | Enfriamientos y cargas que lleva el plugin, compartidos entre objetos o desencadenantes mediante `group`. `Cooldowns.claim(tick, rule)` gasta una carga y dice si había una, y `read` dice cuántas quedan. Una tabla por jugador, con 64 grupos en cada una. No se guarda ni se ve en el cliente. |
| `calcite.item_triggers` | `first_trigger(ctx, e, rules)` da el índice de la primera regla que coincide con un evento, por objeto, mano, bloque, mundo, permiso, etc. No ejecuta nada. |
| `calcite.item_instances` | Objetos únicos. Cada uno recibe un número de serie y una revisión en componentes privados y un registro guardado, y se rechaza la copia de una revisión antigua. Llámalo solo desde la instancia global. La cabecera del módulo explica cómo entregar un objeto de forma segura. |
| `calcite.item_models` | Para una herramienta de compilación: crea las definiciones de objetos, los modelos, las texturas y los archivos de equipamiento de un paquete de recursos (`ModelPack`), que van en la carpeta del plugin antes de empaquetarlo. |

### Comprobar las imágenes antes de crear el paquete {#check-image-files-before-packing}

`TextureAsset.new` asocia un ID con su PNG. `identifier()` devuelve el ID, `texture_path()` la clave del recurso y `file()` la ruta relativa a la raíz del plugin. `TextureAsset.from_file` deduce el ID habitual. Una segunda clave explícita indica dónde busca ya la imagen el cliente. No cambia esa ubicación.

Una ruta explícita debe indicar un PNG en `textures/`, por ejemplo `smith:textures/entity/ash.png`. Usa `none` como animación para las apariencias de animales y el equipo que se lleva puesto. Los metadatos de animación se aplican a los sprites de un atlas, como las texturas de bloques y objetos.

```calx
import calcite.{AbiError}
import calcite.item_models.{ModelPack, TextureAsset}
import calcite.variants.{SkinVariant}

pub fn check_skin(pack: mut ModelPack, skin: SkinVariant, png: List<u8>) -> List<String> ! AbiError {
    let ash = try TextureAsset.new("smith:entity/wolf/ash")
    try pack.add_texture(ash, png, none)
    return try pack.missing_textures(try skin.textures())
}
```

`SkinVariant.textures()` enumera cada imagen una vez, empezando por las de los adultos. `EquipmentLayers.textures()` conserva el orden de dibujo. Dos partes del cuerpo pueden usar el mismo ID con archivos distintos. `missing_textures` enumera una vez cada archivo que falta en este espacio de nombres. Con `include_external` en `true` incluye también otros espacios. Solo comprueba los archivos añadidos a esta compilación.

### Conjuntos de equipamiento y estadísticas {#equipment-sets-and-stats}

`calcite.equipment` lee lo que lleva puesto un jugador en un manejador de `"player_equipment_changed"`. `set_count(e, pieces)` cuenta cuántas piezas de un conjunto lleva, y `Bonuses` reúne hasta ocho efectos y los envía con [`player_equipment_effects`](players.md#gear-bonuses). `calcite.item_stats` suma un número propio del plugin, como la probabilidad de crítico, de todo lo que lleva puesto el jugador. El plugin decide qué hace con él.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.equipment.{Bonuses, Piece, Slot, set_count}
import calcite.kit.{Event}

@plugin(id: "goldset", name: "Gold set", version: "0.1.0")
pub struct GoldSet {
    dress: Dress
}

// Two pieces of gold armor give Haste I, all four give Haste II.
@on("player_equipment_changed")
pub fn dress(ctx: RegionCtx, e: Event) ! AbiError {
    if e.get<bool>("unavailable") ?? false { return }
    let worn = try set_count(e, [
        Piece { slot: Slot.Head, item: "minecraft:golden_helmet" },
        Piece { slot: Slot.Chest, item: "minecraft:golden_chestplate" },
        Piece { slot: Slot.Legs, item: "minecraft:golden_leggings" },
        Piece { slot: Slot.Feet, item: "minecraft:golden_boots" },
    ])
    var gains = Bonuses {}
    if worn >= 2 { try gains.offer("minecraft:haste", if worn == 4 { 1 } else { 0 }) }
    try gains.apply(ctx, e)
}
```

### Estrellas de fuegos artificiales y cohetes {#firework-stars-and-rockets}

`copy_star` añade el efecto de una estrella al final de la lista de efectos de un cohete. Las dos ranuras quedan intactas. Si falta algún componente o está oculto, devuelve `none`.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.fireworks.{FireworkExplosion, Fireworks}
import calcite.items.{edit_item}

pub fn copy_star(ctx: RegionCtx, star: List<u8>, rocket: List<u8>) -> List<u8>? ! AbiError {
    if star.is_empty() or rocket.is_empty() { return none }
    let source = try edit_item(ctx, star)
    var target = try edit_item(ctx, rocket)
    let effect = try FireworkExplosion.read(ctx, source) else return none
    var show = try Fireworks.read(ctx, target) else return none
    show.explosions.push(effect)
    try show.set(mut target)
    return some(try target.build(ctx))
}
```

Crea una estrella con `FireworkExplosion` y una forma `FireworkShape`. Las listas `colors` y `fade_colors` conservan los enteros con signo, las repeticiones y el orden. Configura `has_trail` y `has_twinkle` por separado. Un cohete admite hasta 256 efectos. El valor de `flight_duration` va de 0 a 255. Un cohete normal hereda el valor 1. Un componente `Fireworks` vacío usa 0.

## Guardar las ranuras de un contenedor {#saving-container-slots}

Pasa la lista `Items` de una sola entidad de bloque a `ItemSlots.read_items`. El códec convierte los valores numéricos de las ranuras en enteros. Si falta `Slot`, se usa 0. Solo cuentan los 8 bits menos significativos, así que `-1b` indica la ranura 255. Para `minecraft:container`, `ItemSlots.read_container` requiere un campo numérico `slot` y un `item` anidado. Indica siempre la capacidad (0–256) para conservar las ranuras vacías del final. Ambos lectores rechazan entradas mal formadas, ranuras duplicadas e índices fuera de rango. La lista completa debe respetar los límites de 2 MiB del NBT de objetos.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_slots.{ItemSlots}
import calcite.items.{new_item}
import std.nbt.{Tag}

pub fn packed(ctx: RegionCtx, items: Tag) -> List<u8> ! AbiError {
    let slots = try ItemSlots.read_items(ctx, 27, items)
    var box = try new_item("shulker_box")
    try box.set("container", try slots.container(ctx))
    return try box.build(ctx)
}
```

Empieza con `ItemSlots.empty(size)` o una lista guardada. `get(slot)` devuelve una copia o `none`. Ambos lectores conservan las cantidades guardadas de 1 a 99 aunque el límite de pila actual del tipo de objeto sea menor. Comprueba la pila con `build(ctx)` antes de escribirla. `set(ctx, slot, stack)` valida el reemplazo antes de aplicarlo. Pasa `none` para vaciar la ranura. `items(ctx)` y `container(ctx)` validan cada pila y devuelven solo las ranuras ocupadas en orden ascendente, sin escribir en el inventario.

`edit.with_type(ctx, "iron_pickaxe")` crea una copia validada con la misma cantidad, los valores explícitos y las marcas de eliminación. Los demás componentes heredan los valores predeterminados del nuevo tipo. El original queda intacto aunque la cantidad supere el nuevo límite.

### Objetos en tus propios datos {#items-in-your-own-data}

`calcite.item_records` convierte pilas en bytes para un registro guardado o un archivo, y al revés. `save_items(ctx, items)` admite hasta 256 ranuras, con `none` para las vacías. `load_items(ctx, bytes)` devuelve la misma lista, con su orden, su longitud y sus ranuras vacías. `save_item` y `load_item` hacen lo mismo con una sola pila. Conservan todos los componentes, también los privados, lo que hay dentro de los contenedores y las cantidades de 1 a 99. Eso incluye una cantidad por encima del límite del objeto, que `build(ctx)` rechaza, así que divídela antes de ponerla en una ranura.

```calx
import calcite.{AbiError, DATA_OWNER_PLAYER, LIFETIME_SAVED, Player, RegionCtx}
import calcite.item_records.{load_items, save_items}
import calcite.items.{ItemEdit}

pub fn store_backpack(ctx: RegionCtx, player: Player, items: List<ItemEdit?>) ! AbiError {
    try ctx.data_write(DATA_OWNER_PLAYER, player.raw, LIFETIME_SAVED, "backpack", try save_items(ctx, items))
}

pub fn backpack(ctx: RegionCtx, player: Player) -> List<ItemEdit?> ! AbiError {
    let record = try ctx.data_read(DATA_OWNER_PLAYER, player.raw, LIFETIME_SAVED, "backpack")
    if record.is_empty() { return [] }
    return try load_items(ctx, record)
}
```

Cada llamada funciona para todas las pilas o falla, así que nunca recibes una lista a medias. Guardar falla con `bad_argument` si una pila no es válida o si el registro superaría los 2 MiB o los 64 contenedores anidados. `data_write` admite registros de hasta 1 MiB. Cargar falla con `bad_layout` si los bytes no son una sola etiqueta NBT, con `not_found` si un objeto no está registrado, por ejemplo el de un plugin que falta, y con `bad_argument` ante cualquier otro problema del registro. Consérvalo si la carga falla. Ambas operaciones fallan con `wrong_phase` antes de que el mundo tenga sus registros, como en `on_load`.

Un registro indica la versión del juego que lo guardó, y cargarlo en otra falla con `unsupported`. Tras una actualización, pasa `any_version: true` para intentarlo de todos modos. No se convierte nada, así que una pila cuyo formato haya cambiado puede fallar o salir distinta. Un registro con campos añadidos por una versión posterior del SDK siempre falla con `unsupported`. Comprueba el resultado antes de reemplazar el registro.

## Crear stacks sin el SDK {#building-stacks-without-the-sdk}

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `item_make(item, count, components)` | Crea un stack de `count` de `item`, la entrada de registro de un objeto, con `components`: un compuesto de parches de componentes de datos, como los guarda el `components` de un stack, donde `!` antes de un ID quita ese componente, o bytes vacíos para ninguno. Devuelve el stack como NBT, tal como lo acepta `inventory_set`. El stack se comprueba como vanilla comprueba uno creado a partir del argumento de objeto de un comando: cada componente con su codec, y la cantidad de 1 al tamaño máximo de stack del objeto. | `bad_handle` para una entrada que no es un objeto. `bad_argument` para el aire, una cantidad fuera de 1 al tamaño de stack, un tipo de componente que no existe, un valor que su codec no acepta, un componente de plugin que se envía pero nunca se guarda, un `custom_data` que pone `"calcite:item"`, un stack de más de 2 MiB de NBT o un `components` que no es un compuesto. `bad_layout` si `components` no es NBT. `wrong_phase` antes de que el mundo tenga sus registros, como en `on_load`. |
| `item_component(stack, component)` | Un componente de datos de un stack como NBT, dada la entrada de registro del tipo de componente: el valor del propio stack, o si no, el predeterminado de su objeto. Bytes vacíos cuando ninguno lo tiene, o para un stack vacío. | `bad_handle` para una entrada que no es un tipo de componente. `bad_argument` para un stack que no se lee como tal. `bad_layout` si `stack` no es NBT. `wrong_phase` antes de que el mundo tenga sus registros. |
| `item_potion(stack)` | Lee el contenido de poción de una pila, los efectos base antes de la aplicación y el color visible. No aplica efectos. Un compuesto NBT con el valor guardado `contents`, la lista `base_effects` y el entero de 32 bits `color`. Devuelve cero bytes si falta el componente o la pila está vacía. | `bad_argument`, `bad_layout`, `wrong_phase` |
| `item_crafting_remainder(item)` | Devuelve el objeto que suele quedar en la cuadrícula de fabricación al gastar una unidad del ingrediente. Queda uno, con sus componentes por defecto. | `not_found` si no queda ningún objeto o si no está disponible. `bad_handle` si la entrada no es válida, se ha retirado el objeto o la entrada es de otro registro. `wrong_phase` durante la carga o antes de que estén listos los registros de objetos. |

Un cubo de agua deja un cubo vacío. Para un objeto personalizado, asigna a `ItemType.crafting_remainder` un valor como `some(String("minecraft:bowl"))` antes de registrarlo. Cada receta puede decidir qué dejar, como ocurre al copiar un libro. El componente `minecraft:use_remainder` se aplica al usar un objeto.
| `item_parse(text)` | Un objeto escrito como en un comando, por ejemplo `minecraft:stick[max_stack_size=5]`, como compuesto NBT: `item`, un stack de uno, y `read`, cuántas unidades UTF-16 del texto ocupa. Lo que viene después del objeto no se lee. Para un texto que no es un objeto, solo `error`, que dice en inglés qué está mal. | `bad_argument` para un texto demasiado largo. `wrong_phase` antes de que el mundo tenga sus registros. |

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

Al editar una poción o una flecha con efecto, mantén separados los efectos base. Añadirlos a la lista personalizada duplicaría la dosis. `effects()` enumera ambos grupos en orden, antes de ajustar la duración.

```calx
import calcite.potions.{potion_of}

if let info = try potion_of(ctx, stack) {
    var contents = info.contents.copy()
    contents.custom_color = some(0x3366cc)
    try contents.apply(mut edit)
}
```

## El menú actual {#the-current-menu}

En una llamada de región o servidor con acceso al inventario, `current_menu` lee las ranuras superiores confirmadas en `slots` y la pila del cursor en `carried`. Conserva los huecos vacíos. Sin contenedor abierto, `inventory` tiene el resultado de fabricación en 0 y los ingredientes del 1 al 4. Usa `item` para editar una copia independiente. Los cambios pendientes aparecen al confirmarse. El SDK llama a `player_menu_view` una vez por instantánea.

`menu` contiene el ID del menú. El inventario de una montura usa `mount` y la cuadrícula de fabricación del jugador usa `inventory`. En un fabricador, `slots` incluye solo las nueve entradas y omite el resultado.

```calx
import calcite.menu_view.{MenuDetails, current_menu}

let screen = try current_menu(ctx, player)
if let MenuDetails.Choices(rows) = screen.details {
    if let id = rows.choice() { try ctx.log(LOG_LEVEL_INFO, id) }
}
```

`Choices` enumera las recetas del cortapiedras o los diseños del telar en el orden de los botones. Si ninguna fila coincide, `choice` devuelve `none`. Al comerciar, `hint` es la fila solicitada y `active` es la oferta que cubre el pago, o -1. `Furnace` indica el tiempo de combustión restante y el tiempo de cocción transcurrido. `Brewing` indica el tiempo y el combustible restantes. Comprueba cada total antes de dividir.

`MenuDetails.Plain` no aporta datos adicionales. Esto incluye los costes de la mesa de encantamientos y del yunque, la página del atril, los ajustes del faro y las ranuras deshabilitadas del fabricador. Las versiones posteriores pueden añadir más casos. `Brewing` devuelve `ticks_left`, `total_ticks`, `fuel` y `total_fuel`. Un comerciante puede tener hasta 4096 ofertas si la respuesta cabe en 1 MiB. Aquí no se aplican los límites más estrictos del proveedor de intercambios para los costes, los usos y la experiencia.

El cliente puede reutilizar `window` y reiniciar el contador `state`. Usa `same_opening` durante una misma ejecución del servidor. Si cambia el menú, `refresh` falla con `conflict`. Solo la instancia propietaria del complemento recibe el ID de vista y la revisión de edición en `Tracked`. Las pantallas sin seguimiento y las de instancias en vivo no están disponibles.

Si recibes `wrong_phase`, vuelve a intentarlo en una llamada de región posterior. Puede ocurrir durante el turno de una criatura, mientras se aplica un clic o una receta o cuando las entidades del menú no están disponibles. Las llamadas de servicio, proveedor o `mob_ai` no pueden consultar las pantallas con seguimiento, ni siquiera las propias. Si se añade una `LootTable` a un contenedor abierto, la lectura devuelve `conflict`.

## Contenedores virtuales {#virtual-containers}

Un plugin puede abrir una pantalla de contenedor sin ningún bloque detrás, para un menú de botones. Los objetos que hay en ella solo se muestran: un clic nunca mueve nada del menú ni del inventario del jugador, y al cerrarla se restaura el cursor, salvo que el plugin permita mover objetos en ella. Estas llamadas requieren `virtual` y un jugador de la región que llama.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `inventory_open_virtual(player, menu, title)` | Abre la pantalla cuando la llamada termina con éxito y devuelve su inventario, para llenarlo con `inventory_set` en la misma llamada. `menu` es de `minecraft:generic_9x1` a `minecraft:generic_9x6` (de 9 a 54 ranuras), `minecraft:anvil` (3) o `minecraft:hopper` (5). `title` es un componente de texto. | `unsupported` para otro menú. `bad_handle` para algo que no es un menú. `denied` en un manejador de `"container_open"`, `"container_closing"` o `"container_close"`. `bad_layout` o `bad_argument` para el título. |
| `inventory_track_virtual(inventory, key)` | En la misma llamada, pide eventos `"virtual_menu"` sobre esta pantalla y devuelve su número de vista. `key` es un número que elige el plugin para distinguir sus menús. | `bad_argument` para una clave negativa. `conflict` cuando la pantalla ya tiene seguimiento. `denied` para la pantalla de otro plugin. |
| `inventory_set_virtual_interactive(inventory, put, take)` | En la misma llamada, cuando la pantalla ya tiene seguimiento, permite a los jugadores poner objetos en algunas ranuras y sacarlos de otras. `put` y `take` tienen un bit por ranura, el más bajo para la ranura 0. | `conflict` cuando no tiene seguimiento. `unsupported` para un yunque. `bad_argument` para un bit más allá de la última ranura. `denied` para la pantalla de otro plugin o una que ya está abierta. |
| `inventory_edit_virtual(player, view)` | Una copia de las ranuras de la pantalla abierta, para cambiarlas con `inventory_set`. Cambian todas a la vez cuando la llamada termina con éxito. | `stale_handle` cuando esa pantalla ya no está abierta. `denied` para la de otro plugin. `conflict` cuando hay una edición o un cierre pendiente. |
| `inventory_set_virtual_title(inventory, title)` | Cambia el título con una edición así, sin cerrar la pantalla. | `unsupported` para un yunque o una tolva. `denied` para un inventario que no es una edición. |
| `inventory_close_virtual(player, view)` | Cierra la pantalla, si sigue siendo la que está abierta. | Como `inventory_edit_virtual`. |

Si falla una escritura en una edición, se descarta la edición entera. Para un plugin que declara la API 1.174 o una posterior, `inventory_size` e `inventory_get` devuelven entonces `conflict` para ella. En un menú con páginas, cambia las ranuras y el título en la misma edición.

`"virtual_menu"` avisa de cuándo se abrió la pantalla, cuándo hizo clic el jugador y cuándo se cerró. `/menu` abre una fila con una esmeralda en el centro, y al hacer clic en ella se cierra el menú:

```calx
import calcite.{AbiError, REGISTRY_MENU, RegionCtx, VIRTUAL_MENU_PHASE_CLICK}
import calcite.attrs.{Owner, command, on, permission, plugin, session}
import calcite.items.{new_item}
import calcite.kit.{Event, Source, Text, tell}

@plugin(id: "menus", name: "Menus", version: "0.1.0")
pub struct Menus {
    use_menu: UseMenu
    open_menu: OpenMenu
    menu: Menu
    clicked: Clicked
}

const MAIN: i64 = 1

@permission("menus.use")
pub struct UseMenu {}

// The menu the player has open, for the clicks in it.
@session(per: Owner.Player)
pub struct OpenMenu {
    pub number: i64 = 0
}

@command("menu", requires: "menus.use")
pub fn menu(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let row = try ctx.id_resolve(REGISTRY_MENU, String("minecraft:generic_9x1"))
    let screen = try ctx.inventory_open_virtual(player, row, try Text.plain("Menu").component(ctx))
    var button = try new_item("minecraft:emerald")
    try button.named("Say hello")
    try ctx.inventory_set(screen, 4, try button.build(ctx))
    try (OpenMenu { number: try ctx.inventory_track_virtual(screen, MAIN) }).put(ctx, player)
}

@on("virtual_menu")
pub fn clicked(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    if e.get<i64>("key") != some(MAIN) or e.get<u32>("phase") != some(VIRTUAL_MENU_PHASE_CLICK) { return }
    if e.get<i32>("slot") == some(4) {
        try tell(ctx, player, Text.plain("Hello!"))
        try ctx.inventory_close_virtual(player, (try OpenMenu.of(ctx, player)).number)
    }
}
```

Solicita `commands`, `events`, `persistence`, `virtual` y `world_write`. [Eventos](events.md#blocks-items-and-inventories) explica más sobre las fases y sobre cómo `"inventory_click"` puede detener antes un clic. Un segundo clic enviado antes de que el cliente viera el resultado del primero no se pasa al plugin: en su lugar, el servidor vuelve a enviar la pantalla. En un menú reservado que solo permite retirar objetos, varios clics con Mayús recibidos en el mismo tick pueden llegar a ranuras distintas que sigan intactas. Con `reserved_loot_deposits = true`, esta excepción también se aplica a las retiradas en menús reservados que admiten depósitos. Nunca se aplica a los depósitos. Cada clic requiere su propia aprobación.

Para que los jugadores puedan guardar objetos en una pantalla así, llama a `inventory_set_virtual_interactive` después de `inventory_track_virtual`. Para las dos primeras filas de un cofre, `put` y `take` son los dos `(1u64 << 18) - 1`, y las demás ranuras siguen siendo botones. Los objetos se mueven como en un cofre, y `"virtual_menu"` llega después de cada clic con las ranuras tal como quedaron. Los objetos de esas ranuras son del plugin, así que guárdalos en cada clic. Al cerrar la pantalla, los jugadores solo recuperan lo que hay en el cursor, y `closed` trae las ranuras una vez más.

## Gastar objetos y dar recompensas {#spending-items-and-giving-rewards}

Con `world_write`, un comando de región del remitente puede cambiar ranuras del inventario y dar recompensas en una sola operación. Para dar solo una recompensa, llama a `reward` sin `replace`. En `player_use_item`, solo el primer manejador que ponga `handled` en true puede preparar una transacción. Debe cambiar la ranura usada. Con `handled` a secas, el jugador conserva el objeto.

Este ejemplo necesita `events` y `world_write`. Agáchate y usa un fragmento de amatista para cambiarlo por una manzana. La falta de espacio es un rechazo normal. Si el manejador devuelve `denied`, se registra como un fallo del plugin. Cancela el uso y avisa al jugador. Así tampoco se inicia la recarga.

```calx
import calcite.{AbiError, RegionCtx, STATUS_DENIED}
import calcite.attrs.{on, plugin}
import calcite.item_abilities.{Ability, ability_input}
import calcite.item_transactions.{ItemTransaction}
import calcite.items.{edit_item, new_item}
import calcite.kit.{Event, Text, tell}

@plugin(id: "barter", api: "1.58")
pub struct Barter {
    trade: Trade
}

@on("player_use_item")
pub fn trade(ctx: RegionCtx, e: Event) ! AbiError {
    let rule = Ability { item: "minecraft:amethyst_shard", sneaking: some(true), cooldown_ticks: 20 }
    var click = (try ability_input(ctx, e)) else return
    if not click.matches(rule) { return }
    var stack = try edit_item(ctx, click.stack.copy())
    let left = stack.amount() - 1
    var after = List<u8>()
    if left > 0 {
        stack.set_amount(left)
        after = try stack.build(ctx)
    }
    let apple = try new_item("minecraft:apple")
    var plan = ItemTransaction.new()
    try plan.replace(click.slot, click.stack.copy(), after)
    try plan.reward(try apple.build(ctx))
    let ok(request) = plan.build() else {
        try tell(ctx, click.player, Text.plain("This stack is too large to trade."))
        return
    }
    let ok(last) = ctx.player_item_sequence(click.player) else {
        try tell(ctx, click.player, Text.plain("Your trade record is unavailable."))
        return
    }
    if last == 0x7fffffffffffffff { return }
    if not (try click.claim(ctx, rule)) { return }
    if let err(problem) = ctx.player_item_transaction(click.player, last + 1, request) {
        try Event.cancel(ctx, true)
        if problem.code == STATUS_DENIED {
            try tell(ctx, click.player, Text.plain("Make room in your inventory for an apple."))
        } else {
            try tell(ctx, click.player, Text.plain("Trade unavailable."))
        }
    }
}
```

`replace` compara la pila completa, incluidos la cantidad y los componentes privados. Una secuencia de bytes vacía indica una ranura vacía. Usa cada ranura una sola vez. Tanto `before` como `after` cuentan para el límite de 262144 bytes por solicitud, de modo que una sola pila grande puede superarlo. Las recompensas van a las ranuras 0 a 35 tras los reemplazos, incluso en creativo.

El éxito de la llamada solo deja preparado el plan. Si falla el comando, se cancela el uso o hay cualquier otra escritura en el inventario de ese jugador, el plan aún puede descartarse sin aviso. Un teletransporte por sí solo no lo descarta. Si se completa el uso, la recarga se aplica al objeto original.

Empieza con `player_item_sequence(player)` más uno. Mantén una sola solicitud pendiente por plugin y jugador. Comprueba el número en otra llamada y reutilízalo si repites la misma solicitud. El servidor guarda el recibo con el inventario. Un fallo antes de guardar o la restauración de una copia de seguridad puede revertir ambos. Vanilla elimina los recibos al guardar. Los datos del plugin, los comandos y los pagos externos son independientes.

### Equipo del jugador {#player-equipment}

`PlayerEquipment.read` toma la ranura seleccionada de la barra rápida, la mano secundaria y las cuatro ranuras de armadura. Cambia una ranura o llama a `replace_armor` con `ArmorContents`. Las piezas omitidas se eliminan. `clear_armor` conserva ambas manos. `clear_hands_and_armor` descarta las seis pilas. El resto del inventario queda intacto. Comprueba qué objetos caben antes de sustituirlos.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.equipment.{PlayerEquipment, Slot}
import calcite.items.{new_item}

pub fn fit_armor(ctx: RegionCtx, player: Player, sequence: i64) -> bool ! AbiError {
    var gear = try PlayerEquipment.read(ctx, player)
    let armor = try gear.armor(ctx)
    if armor.feet != none or armor.head != none { return false }
    try gear.set(Slot.Feet, some(try new_item("minecraft:iron_boots")))
    try gear.set(Slot.Head, some(try new_item("minecraft:iron_helmet")))
    return try gear.stage(ctx, sequence)
}
```

Llama a `stage` en la misma función con `world_write` y una secuencia positiva. Usa este ejemplo en un comando del jugador. Si lo adaptas a una acción de uso que gestiona el plugin, pon `handled` en true y modifica también la mano usada en la misma transacción antes de llamar a `stage`. El ejemplo llena dos ranuras vacías a la vez. Si no hay cambios, devuelve `false`. Si se acepta, comprueba `player_item_sequence` en una llamada posterior para confirmar la transacción.

### Planificar un traslado parcial {#planning-a-partial-transfer}

Pasa a `StoragePlan.of` las instantáneas exactas de `inventory_get` de un solo jugador. Elige ranuras distintas de la 0 a la 35 en el orden en que quieras usarlas. Omite las reservadas. Este ejemplo intenta guardar 80 manzanas en solo tres ranuras.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_transactions.{ItemTransaction}
import calcite.items.{new_item}
import calcite.storage_plan.{StoragePlan}

pub fn pack_apples(ctx: RegionCtx, player: Player) -> (u32, ItemTransaction?) ! AbiError {
    let bag = try ctx.player_inventory(player)
    var slots = List<(u32, List<u8>)>()
    for slot in [9u32, 10, 11] {
        slots.push((slot, try ctx.inventory_get(bag, slot)))
    }
    var plan = try StoragePlan.of(slots)
    let packed = try plan.insert(ctx, try new_item("apple"), 80)
    return (packed, try plan.transaction())
}
```

`insert` rellena primero las pilas que coincidan y después las ranuras vacías. Se aplica el menor valor entre `max_stack_size` del objeto y el límite opcional por ranura (de 1 a 99, por defecto 99). `remove` retira los objetos que coincidan en el orden indicado. Ambas operaciones usan la cantidad solicitada, ignoran la cantidad de la muestra y devuelven cuánto movieron. Deben coincidir los datos privados, las cantidades anidadas y los encantamientos inactivos. `stack(slot)` lee el resultado previsto.

El plan no cambia el inventario. Si nada ha cambiado, `transaction()` devuelve `none`. En caso contrario, construye la solicitud y envíala con `player_item_transaction` para el mismo jugador. Solo se cotejan con la instantánea las ranuras modificadas. Cada instantánea admite hasta 262144 bytes. La solicitud completa sigue sujeta al límite anterior.

### Comprobar un intercambio {#checking-a-trade}

Consulta el plan actual con `stock`. Para tres pilas coincidentes de 5, 2 y 5 esmeraldas, `slots` enumera los números de ranura y las cantidades en el orden elegido. Con una muestra de cinco, `exact` incluye los números de la primera y la tercera ranura. `units` vale 12.

El intercambio cuesta siete esmeraldas y una manzana. `quote` simula hasta 36 cobros en orden antes de intentar colocar hasta 36 recompensas. Cada par indica su cantidad. El cero omite esa entrada.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{ItemEdit, new_item}
import calcite.storage_plan.{Stock, StoragePlan, StorageQuote}

pub fn lunch(ctx: RegionCtx, plan: StoragePlan) -> (Stock, StorageQuote) ! AbiError {
    let gems = try new_item("emerald", 5)
    let stock = try plan.stock(ctx, gems)
    let costs: List<(ItemEdit, u32)> = [(gems, 7u32), (try new_item("apple"), 1u32)]
    let rewards: List<(ItemEdit, u32)> = [(try new_item("bread"), 4u32), (try new_item("carrot"), 2u32)]
    return (stock, try plan.quote(ctx, costs, rewards))
}
```

`StorageQuote.Missing` indica cuánto falta para cada cobro, en orden, y omite las recompensas. `StorageQuote.Overflow` indica cuánto sobra de cada recompensa, en orden. Ambos conservan los ceros. `StorageQuote.Fits` incluye los cambios previos y contiene `none` si no hay cambios netos.

La consulta deja el plan intacto y no reserva nada. Llama a `build` para comprobar el tamaño de la solicitud. Envíala para el mismo jugador y comprueba después `player_item_sequence`. El intercambio aún puede fallar si ha cambiado una ranura o una recompensa está vinculada a otra persona.

### Editar un inventario completo {#editing-a-whole-inventory}

`InventoryEdit`, en `calcite.storage_plan`, planifica cambios en todas las ranuras de un inventario, y `apply` los escribe en la misma llamada. Usa `of_player` para las 41 ranuras de un jugador y `read` para cualquier otro identificador en el que la llamada pueda escribir, como el de `"container_open"` o el de un contenedor virtual. Necesita `world_write`, pero ni un comando ni el uso de un objeto. Declara la API 1.56 o una posterior: una versión anterior oculta al plugin los encantamientos inactivos, y podrían perderse al editar. Para editar un menú con seguimiento, declara la API 1.174 o una posterior.

```calx
import calcite.{AbiError, Inventory, Player, RegionCtx}
import calcite.items.{new_item}
import calcite.storage_plan.{InventoryEdit}

/// Takes the whole price or nothing.
pub fn charge(ctx: RegionCtx, player: Player, price: u32) -> bool ! AbiError {
    var bag = try InventoryEdit.of_player(ctx, player)
    if (try bag.take(ctx, try new_item("emerald"), price)) != price { return false }
    _ = try bag.apply(ctx)
    return true
}

/// Puts bread in a container. Returns how much went in.
pub fn restock(ctx: RegionCtx, chest: Inventory) -> u32 ! AbiError {
    var edit = try InventoryEdit.read(ctx, chest)
    let put = try edit.add(ctx, try new_item("bread"), 200)
    _ = try edit.apply(ctx)
    return put
}
```

| Método | Qué hace |
| --- | --- |
| `add(ctx, item, n)` | Coloca los objetos primero en las pilas que coincidan y después en ranuras vacías. Devuelve cuántos ha colocado. |
| `take(ctx, item, n)`, `take_anywhere(ctx, item, n)` | Retira los objetos que coincidan en el orden de las ranuras. Devuelve cuántos ha retirado. Solo `take_anywhere` mira también la armadura y la mano secundaria. |
| `clear_type(id)`, `clear_exact(ctx, item)` | Vacía las ranuras con este objeto, sean cuales sean sus datos, o solo aquellas cuya pila entera es igual, incluida la cantidad. |
| `clear()`, `clear_storage()` | Vacía todas las ranuras o todas las de almacenamiento. |
| `set(slot, stack)`, `set_contents(stacks)`, `set_storage_contents(stacks)` | Sustituye una ranura, todas o solo las de almacenamiento. Una lista más corta vacía el resto. Una más larga falla con `bad_argument`. |
| `stack(slot)`, `contents()`, `storage_contents()`, `stock(ctx, item)` | Lee el inventario con los cambios previstos. |

El almacenamiento son las ranuras 0 a 35 de un jugador y todas las de cualquier otro inventario. `add`, `take`, `clear_type`, `clear_exact` y `stock` se limitan a él. Los objetos coinciden y se apilan como en `StoragePlan`. Una pila mayor de lo que permite su objeto se queda como está hasta que se retira algo de ella. `of_player` reserva las cinco últimas ranuras para el equipo. Solo un plan de `of_player` permite usar `transaction()`. Por defecto, `read` trata todas las ranuras como almacenamiento, incluso las 41 de una tolva abierta. Pasa `storage` para indicar cuántas de las primeras ranuras son de almacenamiento y `maximum` para limitar las pilas que forma `add`.

`apply` escribe todas las ranuras modificadas o ninguna. Falla con `conflict` si esta llamada ha cambiado alguna desde que se leyó, con `denied` para un inventario de solo lectura y con `bad_argument` para un objeto vinculado que no puede ir ahí. Una edición de una llamada anterior falla con `stale_handle`. Si el servidor rechaza una escritura en el inventario de un jugador después de haber aceptado otra, `apply` entra en pánico. Eso detiene el manejador, descarta todo lo que cambió y cuenta como un [fallo](capabilities-and-budgets.md#faults) del plugin, así que planifica un objeto vinculado solo para su dueño. Si necesitas un comprobante, pasa `transaction()` a `player_item_transaction`.

Si falla una escritura en un menú con seguimiento, el servidor descarta la edición. `inventory_size` e `inventory_get` devuelven entonces `conflict` para ese identificador si el plugin declara la API 1.174 o una posterior. Un plugin más antiguo sigue leyendo las pilas descartadas. Inicia otra edición en una llamada posterior.

No muevas objetos entre un jugador y un contenedor en `"container_open"`. Si el contenedor no se abre, sus cambios se descartan y los del jugador no. Lo mismo ocurre con un contenedor virtual cuya pantalla se cierra antes. Para un contenedor que nadie está abriendo, usa [`Edit.set_slot`](worlds-and-blocks.md#put-items-back-into-a-container). Comprueba y cambia cada ranura por separado, así que puede aplicarse solo una parte de los cambios.

## Soltar objetos desde un comando {#dropping-items-from-a-command}

Con `world_write`, un comando normal de jugador puede poner en cola un lanzamiento solo para quien lo ejecuta. `drop_selected` usa `player_drop_slot` con la ranura seleccionada de la barra rápida (de 0 a 8).

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_drops.{WHOLE_STACK, drop_selected}

pub fn drop_hand(ctx: RegionCtx, player: Player, request: i64) ! AbiError {
    try drop_selected(ctx, player, request, WHOLE_STACK)
}
```

Para otras ranuras, usa `drop_slot` o `drop_equipment`. Las ranuras de 9 a 35 corresponden al resto del inventario, de 36 a 39 a los pies, las piernas, el pecho y la cabeza, y la 40 a la mano secundaria. `drop_stack` usa `player_drop_stack` para lanzar una pila proporcionada por el plugin sin retirar nada del inventario. No se pueden lanzar objetos vinculados ni cajas que los contengan.

Una llamada correcta solo pone el lanzamiento en cola. Si el comando falla, devuelve una respuesta de error o no se reconoce, se descarta la solicitud. Tanto `item_drop` como `entity_spawn` deben permitir el lanzamiento. Si alguno lo rechaza o cambia la ranura de origen, no se retira nada. Tampoco si, desde la llamada, quien ejecuta el comando se movió, cambió de mundo, de modo de juego o de ranura seleccionada, o abrió o cerró un menú, aunque lo hiciera el mismo comando. Cuando se rechaza el lanzamiento, esa persona ve que el comando falló y ninguna de sus respuestas, pero los demás cambios del comando se mantienen. Editar la cantidad que se va a lanzar solo cambia cuántos objetos aparecen en el mundo.

Suscríbete a `player_drop_result` en la región con `events` y `world_write`. Usa `DropResult.read(e)` para consultar `.reason`, `.slot`, `.removed`, `.emitted` y `.entity`. El motivo es `Dropped`, `Denied`, `Changed` u `Other("vanished")` si un manejador de `item_drop` puso `spawns` en false: la pila ya no está en el inventario y no apareció ningún objeto. Elige un número positivo para `request` y úsalo para identificar el resultado. Si se recarga el plugin o se pierde la sesión del jugador, el resultado puede no llegar. El servidor también puede omitir el aviso si se agota el presupuesto de los eventos. Reintentar con el mismo número puede provocar dos lanzamientos.

## Menús sobre cualquier cosa {#menus-over-anything}

Una llamada en el [ámbito del servidor](calling-the-host.md) puede abrir un menú sobre cualquier cosa con ranuras: el inventario o el cofre de Ender de un jugador, un cofre del mundo, o ranuras que se invente el plugin. Es un menú normal, así que los clics mueven objetos, los jugadores que abren el mismo lo comparten, y un manejador de `"container_open"` puede impedirlo. `/bin` abre un cofre en el que todos meten cosas:

```calx
import calcite.{ServerCtx}
import calcite.attrs.{command, permission, plugin}
import calcite.kit.{Source, Text, to_bytes}
import std.nbt.{Tag}

@plugin(id: "bin", name: "Bin", version: "0.1.0")
pub struct Bin {
    use_bin: UseBin
    bin: OpenBin
}

@permission("bin.use")
pub struct UseBin {}

// A number of the plugin's own choice. Whoever opens the same one sees the same items.
const SHARED: i64 = 1

@command("bin", requires: "bin.use")
pub fn open_bin(ctx: ServerCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    var over: LinkedMap<String, Tag> = LinkedMap()
    over.insert("container", Tag.Long(SHARED))
    _ = try ctx.menu_open(player, "minecraft:generic_9x3", try Text.plain("Bin").component(ctx), to_bytes(Tag.Compound(over)), [])
}
```

Solicita `commands`, `world_write` y `whole_world`. Lo que tiene desaparece cuando el último jugador lo cierra. `"container_close"` trae las ranuras, para un plugin que las guarde.

| Llamada | Qué hace |
| --- | --- |
| `menu_open`, `menu_close` | Abre un menú cuando termina la llamada, y cierra el que tenga el jugador. Un yunque, una mesa de trabajo y otros menús que funcionan por sí mismos no necesitan estar sobre nada, y el de un comerciante recibe `offers`. |
| `menu_leave` | Cierra un menú sin avisar al cliente, que lo muestra hasta que se abre el siguiente. El puntero del ratón se queda donde está. |
| `menu_info` | El menú que un jugador tiene abierto. |
| `menu_set_title`, `menu_refresh` | Cambia su título, y envía de nuevo al jugador todo lo que contiene. |
| `menu_property`, `menu_set_property` | Un número que muestra, como el coste de un yunque. |
| `menu_set_offers` | Lo que vende el menú de un comerciante que abrió el plugin. |
| `inventory_find`, `inventory_read` | El inventario de cualquier cosa que tenga uno, y todas sus ranuras en una llamada. Un contenedor que la misma llamada colocó se puede llenar. |
| `container_revision` | Si un contenedor del plugin ha cambiado desde que lo miró por última vez. |
| `player_select_slot` | Hace que un jugador sostenga otra ranura de la barra rápida. |
| `player_cooldown`, `player_set_cooldown` | Cuánto falta para que un jugador pueda volver a usar un objeto. |
| `item_upgrade` | Un objeto guardado por una versión anterior del juego, tal como lo guarda esta. |
| `item_to_packet`, `item_from_packet` | Un objeto tal como lo lleva un paquete a un cliente, para plugins que escriben o leen paquetes por su cuenta. |
| `tag_entries` | Lo que hay en una etiqueta, como todos los troncos. |

Estos eventos llegan antes de que ocurra algo en un menú o a un objeto, y un manejador puede impedirlo o cambiarlo:

| Evento | Cuándo |
| --- | --- |
| `"menu_drag"`, `"creative_slot"`, `"trade_select"` | Un jugador arrastra sobre ranuras, pone un objeto en una ranura en modo creativo, o elige la oferta de un comerciante. |
| `"menu_result"` | Una cuadrícula, un yunque, una piedra de afilar o una mesa de herrería ha hecho algo. |
| `"container_closing"` | Un menú está a punto de cerrarse con todo aún dentro. Un manejador que saca algo se lo queda. |
| `"inventory_close"`, `"swap_hands"` | Un jugador cierra su propio inventario, o intercambia lo que lleva en las manos. |
| `"item_damage"`, `"item_break"`, `"item_mend"` | Un objeto se desgasta, se rompe o se repara con experiencia. |
| `"item_move"`, `"hopper_pickup"` | Una tolva, un soltador o un fabricador mueve un objeto, o una tolva recoge uno del suelo. |
| `"furnace_burn"`, `"furnace_start"`, `"furnace_smelt"`, `"furnace_extract"` | Un horno enciende su combustible, empieza con un objeto o lo termina, o un jugador saca lo que hizo. |
| `"brew_fuel"` | Un soporte para pociones toma polvo de blaze. |
| `"enchant_offers"`, `"enchant_item"` | Una mesa de encantamientos muestra sus ofertas, o un jugador elige una. |

## Recetas mientras el servidor funciona {#recipes-while-the-server-runs}

Los [registros](registries.md) añaden recetas al cargar un plugin. Una llamada en el ámbito del servidor también puede cambiarlas después, y el libro de recetas de cada jugador se actualiza. Duran hasta que el servidor se detiene o se recargan sus paquetes de datos.

| Llamada | Qué hace |
| --- | --- |
| `recipe_add`, `recipe_remove` | Añade una receta, escrita como en un paquete de datos, o quita cualquiera. |
| `recipe_reset` | Vuelve a las de los paquetes de datos. |
| `brew_mix_add`, `brew_mix_remove`, `brew_mix_reset` | Añade una mezcla para los soportes para pociones, quita una o las quita todas. Una mezcla puede preguntar al plugin por cada pila, con el evento `brew_mix`. |
| `recipe_names`, `recipe_read` | El ID de todas las recetas, y una de ellas. |
| `recipe_match` | Lo que hace una cuadrícula de objetos. |
| `recipe_book_read`, `recipe_book_change` | Las recetas que conoce un jugador. |

## Entregar un kit completo {#giving-a-whole-kit}

`player_grant_items(player, sequence, items)` da a un jugador varios stacks, o ninguno si no caben todos. Solo funciona en un comando que el jugador ejecuta en su propia región (`denied` en cualquier otro caso) y requiere `world_write`.

- `items` es una lista NBT de 1 a 36 stacks, de 262.144 bytes como mucho. Van a la barra rápida y a las 27 ranuras que hay encima, y nada cae al suelo. Cuando no caben, falla con `denied`, también en modo creativo.
- `sequence` es uno más que el número que da `player_grant_sequence(player)`, que empieza en 0. Otro número falla con `conflict`, así que un comando repetido no puede dar un kit dos veces. También falla así una entrega en una llamada que ya cambió el inventario.
- Los objetos llegan después de que el comando termine con éxito, y solo si el inventario, el lugar y la ranura seleccionada del jugador siguen como estaban. Así que comprueba en un comando posterior que el número ha subido antes de anotar que el kit se ha recibido.
- Los números son propios del plugin para cada jugador, y vuelven a empezar cuando el jugador se reconecta o el servidor se reinicia.

Referencia (en inglés): [inventario](../../../../../docs/plugins/api/inventory.md).
