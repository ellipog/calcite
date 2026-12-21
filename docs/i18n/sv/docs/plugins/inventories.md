---
title: Inventarier
description: Läsa och ändra spelares inventarier, bygga föremålsstackar och öppna behållare som inte har något block bakom sig.
---

# Inventarier

En plugin hämtar en spelares inventarium med `player_inventory` och läser och skriver det en plats i taget. Föremålsstackar går över ABI:t som NBT, så som vanilla sparar dem: ett compound med `id`, `count` och valfria `components`. En tom plats är tomma bytes.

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

Pluginen begär `events` och `world_write` i `plugin.toml`, som beviljas på begäran.

## Spelares inventarier {#player-inventories}

En spelares inventarium har 41 platser: 0 till 8 snabbfältet, 9 till 35 resten, 36 till 39 fötter, ben, bröst och huvud, och 40 den andra handen. Handtaget från `player_inventory` gäller resten av anropet. Skrivningar ställs i kö och tillämpas i ordning när hanteraren returnerar, och senare läsningar i samma anrop ser dem redan.

| Anrop | Returnerar | Misslyckas med |
| --- | --- | --- |
| `player_inventory(player)` | Spelarens inventarium. | `out_of_region`, `stale_handle`. |
| `inventory_size(inventory)` | Antalet platser, 41. | `stale_handle` för ett handtag från ett annat anrop eller en spelare som har lämnat. `out_of_region`. |
| `inventory_get(inventory, slot)` | Stacken på en plats som NBT, eller tomma bytes för en tom plats. | `bad_argument` för en plats efter 40. `stale_handle`, `out_of_region`. |
| `inventory_set(inventory, slot, item)` | Lägger en stack på en plats, eller tömmer den för tomma bytes. Kräver `world_write`. | `bad_argument` för en plats efter 40, en stack utan ett `id` som sträng, eller komponenter som inte matchar sina codecs. `bad_layout` om `item` inte är NBT. `stale_handle`, `out_of_region`. |

## Egna föremål {#custom-items}

Registrera typen vid laddningen med behörigheten `registries`. Både native- och Wasm-pluginer kan använda samma SDK. Servern sparar `smith:charm`. En vanlig klient ser en smaragd om inte ett resurspaket tillhandahåller den egna modellen. Sätt `creative: false` för ett föremål som spelare bara ska kunna få från servern.

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{plugin}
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
```

`player_item_lore` ersätter en plugins visade rader för en betraktare. Använd `ViewerLore.put` med en lokal sökväg och skicka sedan hela tabellen med `send` från betraktarens region. Skicka om den efter en ändring, eller skicka en tom tabell för att rensa den. För ett eget föremål är nyckeln som standard dess registrerade id. `viewer_key` sätter den synliga väljaren `calcite:lore` i `custom_data` på vilken stack som helst. Använd bara den här väljaren för visning. Kreativt läge visar den sparade beskrivningen. En frånkoppling eller omladdning av pluginen rensar tabellen.

I ett regionåteranrop skickar du den aktuella platsen från `inventory_get` till `spend`. Anropa bara `inventory_set` om den returnerar `some`. `build` kontrollerar hela stacken utan att röra inventariet. Skriv aldrig tillbaka en ögonblicksbild från ett tidigare återanrop.

`change` granskar patchen. `component` läser det gällande värdet. `unset` döljer ett standardvärde, `reset` återställer det och `copy_component` för över ett beräknat värde. Använd `set` för varje sparad komponent som dess codec godtar. `Tool`-regler avgör hastighet och drops var för sig i ordning. `modifier` ersätter ett par av attribut och id. `on_consume` lägger till en effekt.

`put_data` och `put_tag` lagrar klientvisad `custom_data` med namnrymd. Lita aldrig på den för laddningar eller ägarskap. En privat komponent stannar på servern och kan läsas av andra serverpluginer.

## Föremål och behållare {#items-and-containers}

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `item_make(item, count, components)` | Bygger en stack med `count` av `item`, ett föremåls registerpost, med `components`: ett compound med patchar för datakomponenter, som en stacks `components` håller dem, där `!` före ett id tar bort den komponenten, eller tomma bytes för inga. Returnerar stacken som NBT, som `inventory_set` tar den. Stacken kontrolleras som vanilla kontrollerar en som skapats från ett kommandos föremålsargument: varje komponent mot sin codec, och antalet från 1 till föremålets stackstorlek. | `bad_handle` för en post som inte är ett föremål. `bad_argument` för luft, ett antal utanför 1 till stackstorleken, en komponenttyp som inte finns, ett värde som dess codec inte tar, en pluginkomponent som skickas men aldrig sparas, en `custom_data` som sätter `"calcite:item"`, en stack som blir mer än 2 MiB NBT, eller `components` som inte är ett compound. `bad_layout` om `components` inte är NBT. `wrong_phase` innan världen har sina register, som i `on_load`. |
| `item_component(stack, component)` | En datakomponent för en stack som NBT, givet komponenttypens registerpost: stackens eget värde, eller annars föremålets standard. Tomma bytes där ingen av dem har den, eller för en tom stack. | `bad_handle` för en post som inte är en komponenttyp. `bad_argument` för en stack som inte går att läsa som en. `bad_layout` om `stack` inte är NBT. `wrong_phase` innan världen har sina register. |
| `inventory_open_virtual(player, menu, title)` | Öppnar en behållarskärm utan något block bakom och returnerar dess inventarium. Kräver featuren och behörigheten `virtual`. | `unsupported`, `bad_handle`, `bad_layout`, `bad_argument`, `denied`. |

Öppnar kistmenyer (`minecraft:generic_9x1` till `minecraft:generic_9x6`), `minecraft:anvil` och `minecraft:hopper`. Använd det returnerade handtaget för att fylla platser under återanropet för öppningen. `inventory_click` ger en skrivskyddad ögonblicksbild. Klick flyttar aldrig menyns eller spelarens föremål; när menyn stängs återställs markören.

I en virtuell meny kräver `inventory_click` det aktuella fönstret och menytillståndet. Om ett andra klick kommer med tillståndet från före det första klicket skickar Calcite om innehållet och markören utan att anropa hanteraren igen.

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

## Ändra en kistas titel utan att öppna den igen {#change-a-chest-title-without-reopening-it}

För att byta sida i en spårad kista skickar du ändringen från `inventory_edit_virtual` till `inventory_set_virtual_title` i samma återanrop. Förbered de nya platserna på samma ändring också. En misslyckad skrivning kastar hela ändringen.

## Tilldela ett helt paket {#grant-a-complete-kit}

För ett paketkommando i spelarens region läser du `player_grant_sequence` och skickar nästa nummer till `player_grant_items`. Om hela paketet inte får plats läggs ingenting till. Kontrollera sekvensen igen i ett senare kommando innan du markerar paketet som uthämtat.

Referens: [inventory](api/inventory.md).
