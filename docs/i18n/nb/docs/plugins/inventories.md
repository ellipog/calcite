---
title: Inventar
description: Les og endre spillernes inventar, lag stabler med items og åpne beholdere som ikke er knyttet til en blokk.
---

# Inventar

En plugin henter spillerens inventar med `player_inventory` og leser og skriver én plass om gangen. Stabler med items sendes gjennom ABI-et som NBT på samme måte som vanilla lagrer dem. Det er en compound med `id`, `count` og eventuelt `components`. En tom plass er en tom bytesekvens.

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

Pluginen ber om `events` og `world_write` i `plugin.toml`. Begge gis på forespørsel.

## Spillerens inventar {#player-inventories}

Inventaret har 41 plasser. 0 til 8 er hotbaren, 9 til 35 er resten av hovedinventaret, 36 til 39 er føtter, bein, bryst og hode, og 40 er den andre hånden. Handlet fra `player_inventory` er gyldig ut kallet. Endringer legges i kø og utføres i rekkefølge når håndtereren returnerer. Senere lesinger i samme kall ser dem med en gang.

| Kall | Resultat | Mulige feil |
| --- | --- | --- |
| `player_inventory(player)` | Spillerens inventar. | `out_of_region`, `stale_handle`. |
| `inventory_size(inventory)` | Antall plasser, 41. | `stale_handle` for et handle fra et annet kall eller en spiller som har logget ut. `out_of_region`. |
| `inventory_get(inventory, slot)` | Stabelen på plassen som NBT, eller en tom bytesekvens hvis plassen er tom. | `bad_argument` for en plass etter 40. `stale_handle`, `out_of_region`. |
| `inventory_set(inventory, slot, item)` | Legger en stabel på plassen eller tømmer den ved en tom bytesekvens. Krever `world_write`. | `bad_argument` for en plass etter 40, en stabel uten `id` som streng eller komponenter som ikke passer med kodekene. `bad_layout` hvis `item` ikke er NBT. `stale_handle`, `out_of_region`. |

## Egendefinerte gjenstander

Registrer typen ved innlasting med tillatelsen `registries`. Både native og Wasm bruker samme SDK. Serveren lagrer `smith:charm`. En vanlig klient ser en smaragd hvis den mangler modellen i ressurspakken. Bruk `creative: false` når bare serveren skal dele ut gjenstanden.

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

`player_item_lore` erstatter linjene ett tillegg viser én spiller. Bruk `ViewerLore.put` med en lokal sti og `send` for å sende hele tabellen fra spillerens region. Send den på nytt ved endringer eller tom for å fjerne den. Registrert ID er standardnøkkelen. `viewer_key` setter den synlige nøkkelen `calcite:lore` i `custom_data` på en stabel. Bruk nøkkelen bare til visning. Kreativ modus viser lagret tekst. Tabellen slettes ved frakobling eller ny innlasting av tillegget.

Send gjeldende plass fra `inventory_get` til `spend` i samme regionkall. Kall bare `inventory_set` ved `some`. `build` kontrollerer hele stabelen uten å endre beholdningen. Ikke skriv tilbake en kopi fra et tidligere kall.

`change` leser endringen og `component` den gjeldende verdien. `unset` skjuler en standardverdi, `reset` gjenoppretter den, og `copy_component` kopierer én beregnet verdi. Bruk `set` for lagrede komponenter som kodeken godtar. Reglene i `Tool` avgjør fart og utbytte hver for seg i rekkefølge. `modifier` erstatter ett par av attributt og ID. `on_consume` legger til en effekt.

`put_data` og `put_tag` lagrer `custom_data` med navnerom som klienten kan se. Ikke stol på disse verdiene for ladninger eller eierskap. Andre programtillegg på serveren kan lese private komponenter. Klienten får dem ikke.

## Items og beholdere {#items-and-containers}

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `item_make(item, count, components)` | Lager en stabel med `count` eksemplarer av `item`, som er registeroppføringen for et item. `components` er en compound med endringer i datakomponenter, slik de står i stabelens `components`. Sett `!` foran en ID for å fjerne komponenten, eller bruk en tom bytesekvens hvis ingenting skal endres. Returnerer stabelen som NBT i formatet `inventory_set` tar imot. Stabelen kontrolleres som når vanilla lager en stabel fra et item-argument i en kommando. Hver komponent sjekkes mot kodeken sin, og antallet må være fra 1 til maksimal stabelstørrelse for itemet. | `bad_handle` når oppføringen ikke er et item. `bad_argument` for luft, et antall utenfor grensene, en ukjent komponenttype, en verdi kodeken avviser, en pluginkomponent som sendes uten å lagres, `custom_data` som setter `"calcite:item"`, en stabel med mer enn 2 MiB NBT eller `components` som ikke er en compound. `bad_layout` hvis `components` ikke er NBT. `wrong_phase` før verdenen har fått registrene sine, som i `on_load`. |
| `item_component(stack, component)` | Henter én datakomponent fra stabelen som NBT ut fra komponenttypens registeroppføring. Du får stabelens egen verdi hvis den finnes, ellers standardverdien til itemet. Hvis begge mangler eller stabelen er tom, får du en tom bytesekvens. | `bad_handle` for en oppføring som ikke er en komponenttype. `bad_argument` hvis stabelen ikke kan leses som en stabel. `bad_layout` hvis `stack` ikke er NBT. `wrong_phase` før verdenen har fått registrene sine. |
| `inventory_open_virtual(player, menu, title)` | Åpner en beholdermeny uten en tilhørende blokk og returnerer inventaret. Krever både funksjonen og rettigheten `virtual`. | `unsupported`, `bad_handle`, `bad_layout`, `bad_argument`, `denied`. |

Du kan åpne kistemenyer (`minecraft:generic_9x1` til `minecraft:generic_9x6`), `minecraft:anvil` og `minecraft:hopper`. Bruk handlet du får tilbake til å fylle plassene i tilbakekallet som åpner menyen. `inventory_click` gir et skrivebeskyttet øyeblikksbilde. Klikk flytter aldri items i menyen eller hos spilleren. Når menyen lukkes, får markøren tilbake det den holdt.

I en virtuell meny krever `inventory_click` at både vinduet og menytilstanden er gjeldende. Hvis et nytt klikk kommer med tilstanden fra før det første klikket, sender Calcite innholdet og det markøren holder på nytt uten å kalle opp hendelsesbehandleren igjen.

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

## Endre tittelen uten å åpne kisten på nytt

For å bla i en virtuell kiste med sporing sender du redigeringen fra `inventory_edit_virtual` til `inventory_set_virtual_title` i samme tilbakekall. Oppdater plassene i samme redigering. Hvis en skriving feiler, forkastes hele redigeringen.

## Gi spilleren et komplett utstyrssett

Når en kommando deler ut et utstyrssett i spillerens region, leser du `player_grant_sequence` og sender neste nummer til `player_grant_items`. Hvis det ikke er plass til hele settet, får spilleren ingenting. Sjekk sekvensen på nytt i en senere kommando før du registrerer settet som mottatt.

Se referansen for [inventar](../../../../../docs/plugins/api/inventory.md).
