---
title: Inventarier
description: Läsa och ändra spelares inventarier, skapa egna föremål och bestämma vad de gör, och öppna behållare som inte har något block bakom sig.
---

# Inventarier

En plugin hämtar en spelares inventarium med `player_inventory` och läser och skriver det en plats i taget. Föremålsstackar går över ABI:t som NBT, så som vanilla sparar dem: ett compound med `id`, `count` och valfria `components`. En tom plats är tomma bytes. En [liveinstans](live-instance.md#menus) kan öppna menyer vars platser den själv håller reda på, även för klienter med en modd.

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

En hanterare för anpassade spelnyttolaster kan använda `crafting_transfer` för att placera hela uppsättningar i spelarens öppna arbetsbänk. Servern använder spelarens egna föremål, uppdaterar förrådet och rutnätet tillsammans och kan meddela om flytten genomfördes.

## Spelares inventarier {#player-inventories}

En spelares inventarium har 41 platser: 0 till 8 snabbfältet, 9 till 35 resten, 36 till 39 fötter, ben, bröst och huvud, och 40 den andra handen. Handtaget från `player_inventory` gäller resten av anropet. Skrivningar ställs i kö och tillämpas i ordning när hanteraren returnerar, och senare läsningar i samma anrop ser dem redan.

| Anrop | Returnerar | Misslyckas med |
| --- | --- | --- |
| `player_inventory(player)` | Spelarens inventarium. | `out_of_region`, `stale_handle`. |
| `inventory_size(inventory)` | Antalet platser, 41. | `stale_handle` för ett handtag från ett annat anrop eller en spelare som har lämnat. `out_of_region`. `conflict` för en [kastad menyändring](#virtual-containers). |
| `inventory_get(inventory, slot)` | Stacken på en plats som NBT, eller tomma bytes för en tom plats. | `bad_argument` för en plats efter 40. `stale_handle`, `out_of_region`. `conflict` som i `inventory_size`. |
| `inventory_set(inventory, slot, item)` | Lägger en stack på en plats, eller tömmer den för tomma bytes. Kräver `world_write`. | `bad_argument` för en plats efter 40, en stack utan ett `id` som sträng, eller komponenter som inte matchar sina codecs. `bad_layout` om `item` inte är NBT. `conflict` efter `player_drop_slot`, `player_drop_stack`, `player_grant_items` eller `player_item_transaction` i samma anrop. `stale_handle`, `out_of_region`. |

De här anropen fungerar också på andra inventarier: det som en `"container_open"`-hanterare får, som går att ändra, de skrivskyddade som `"inventory_click"`, `"virtual_menu"` och `"container_close"` ger (`denied` för `inventory_set`), och en [virtuell behållare](#virtual-containers) medan anropet som öppnade den körs. De har egna storlekar, så fråga `inventory_size`. Ögonblicksbilderna för `reserved_loot` är skrivskyddade.

## Återställa inventarier {#inventory-recovery}

API 1.192 kräver [uttryckligt tillstånd](capabilities-and-budgets.md#capabilities) för `recovery_read` vid alla dessa anrop. Kontrollera `available(ctx)` i `calcite.recovery`. Skicka `Recovery.capabilities()` för att läsa gränser och behörigheter. Begäransnumret från `recovery_query` eller `recovery_apply` tillhör den här pluginen. Läs svaret med `recovery_result` under en senare tick. SDK:t läser det oföränderliga svaret i sidor på högst 1 MiB. `none` betyder att svaret ännu inte är klart.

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

Använd `inspect` med spelarens UUID. Anropa `select_slot` först när en administratör har godkänt det och svaret är `ok`. Behåll den ursprungliga ögonblicksbilden för jämförelse. Den innehåller 41 platser, enderkistans 27 platser, vald plats och exakta erfarenhetsvärden. Tomma platser är tomma sammansättningar. Stäng först menyn och töm markören och tillverkningsrutnätet. Hämta en ny bild efter konflikt, återanslutning, återuppståndelse eller byte av värld. En bild får vara högst 4 MiB och en spelartransaktion högst 256 KiB.

Skrivning kräver även `recovery_write`, `world_write` och `action_audit`. Kompensation kräver både `compensation` och `recovery_compensate`. Spara begäran oförändrad med ett nytt, stigande åtgärdsnummer. Begäransnumret bekräftar bara att begäran ligger i kön. Om svaret försvinner, kontrollera `Recovery.receipt(Target.Player(uuid), operation)` före ett nytt försök. Ett okänt utfall är fortfarande oklart. Använd `Recovery.undo` med ett nytt nummer och det exakta bekräftade resultatet. Ett `unavailable`-svar med `busy`, `prior_save` eller `backpressure` har inte ändrat något, så skicka samma begäran igen lite senare. Servern behåller alla nummer för gott men släpper detaljerna i gamla resultat när den behöver utrymmet. `expired` betyder att begäran är avslutad och aldrig utförs igen, så spara de resultat du behöver.

Spara begäran permanent i insticksprogrammet när du ska kompensera en frånkopplad spelare. `Recovery.grant_on_join` kräver den senaste bekräftade ögonblicksbilden från när spelaren var inloggad, utan väntande ändringar, och en obruten historik. Kön finns i minnet. Vid `queued` eller `pending` ska du kontrollera kvittot efter att spelaren loggat in. Om servern är upptagen med att spara när spelaren ansluter väntar tilldelningen till nästa anslutning.

Varje insticksprogram kan använda den senaste giltiga ögonblicksbilden för var och en av de 2048 spelare som det senast kontrollerade. Efter en lucka i historiken eller när bilden har tagits bort betyder `unavailable` med `checkpoint` att du måste hämta en ny bild när den aktuella spelaren är online.

### Läsa inventariehistoriken {#reading-inventory-history}

Anropa `begin_history` en gång. Både `recovery_watch` och `Recovery.history()` kräver `recovery_read`, `recovery_history` och `action_audit`.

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

Under en senare tick sparar du en ögonblicksbild utan väntande ändringar och tillhörande `cursor` för varje autentiserad spelare du följer. Anropa `read_history(ctx, none)` och använd begärans nummer för att kontrollera om svaret är klart. Läs svaren `ok` och `gap` med `reply.history()`.

Spela upp raderna efter varje spelares markör. I `inventory_change` visar `changes` värdena `before` och `after` för bekräftade ändringar, inklusive erfarenhetspoäng. Håll isär flera skrivningar till samma plats under en tick. Koppla ihop kända överföringar med `transaction`.

`counterparts` visar de andra platserna i överföringen. Om bara behållaren ändrades behåller `inventory_peer` spelarens revisionsnummer och `changes` är tom. Leta upp `inventory_drop` med samma `transaction` för att läsa `item_uuid` för det släppta föremålet. I `editors` anger `editor` vilket tillägg som ändrade en godkänd åtgärd. `actor` anger fortfarande spelaren.

- Vid `inventory_gap` eller om `row.needs_baseline` är sant, pausa uppspelningen för detta UUID tills din plugin har sparat en ny ögonblicksbild. Kontrollera att `history_epoch` och `gap_id` i följande rader stämmer med bilden.
- Om `page.missed` skiljer sig från noll eller `page.epoch` ändras, ta nya ögonblicksbilder av alla spelare du följer, även om sidan är tom. Ögonblicksbilder kan inte återskapa saknade rader.

Med noll som startvärde fortsätter du där pluginen senast bekräftade mottagandet. Ta bort dubbletter med hjälp av `row.id`. Spara hela sidan och alla nödvändiga ögonblicksbilder innan du skickar `some(page.through)` i nästa anrop.

En dödspost i sig visar inte vad som fortfarande saknas. Endast `committed` bekräftar att spelardata har ändrats. Vid `uncertain` ska du kontrollera det ursprungliga kvittot och avvakta med att dela ut mer.

Läs alla sidor i `Recovery.lineage` för den här världen och det här dödsfallet. När spelaren har återuppstått kan förlusten av ett förstört föremål bekräftas först efter en lyckad fullständig sparning med `save-all flush`. Automatisk sparning eller enbart `save-all` räcker inte. Vid obruten spårning använder du `Recovery.claim` en gång per ursprunglig plats med samma komponenter och exakt det positiva antalet i `eligible`. Avbryt vid en lucka eller ett epokbyte. Föremål från insticksprogram, behållare och staplar som kan innehålla andra föremål finns kvar i historiken. Att de försvinner räcker inte för att återställa dem. Servern minns ett begränsat antal dödsfall i varje värld, så gör anspråk snart. Ett äldre dödsfall ger `gap`, och en rad med `forgotten` betyder att inget mer av det kan krediteras.

För belöningar som skapas direkt när en varelse dör kopplar du `entity_death.event_id` till `entity_death_result.death_event` inom samma epok. Endast `recorded` bekräftar de registrerade tilläggen, avslagen och sammanslagningarna av erfarenhetsklot. Ett resultat som saknas eller har värdet `unknown` bekräftar ingenting. Ge aldrig ut föremål utifrån dessa rader.

## Egna föremål {#custom-items}

Registrera typen vid laddningen, med behörigheten `registries`. Både native- och Wasm-pluginer kan använda samma SDK. Servern sparar `smith:charm`. En vanlig klient ser en smaragd om inte ett resurspaket tillhandahåller den egna modellen. Sätt `creative: false` för ett föremål som spelare bara ska kunna få från servern.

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

I ett regionåteranrop skickar du den aktuella platsen från `inventory_get` till `spend`. Anropa bara `inventory_set` om den returnerar `some`. `build` kontrollerar hela stacken utan att röra inventariet. Skriv aldrig tillbaka en ögonblicksbild från ett tidigare återanrop.

`change` granskar patchen. `component` läser det gällande värdet. `unset` döljer ett standardvärde, `reset` återställer det och `copy_component` för över ett beräknat värde. Använd `set` för varje sparad komponent som dess codec godtar. `Tool`-regler avgör hastighet och drops var för sig i ordning. `modifier` ersätter ett par av attribut och id. `on_consume` lägger till en effekt.

Från API 1.142 ger `components(ctx)` ([`item_defaults`](api/inventory.md#item_defaults)) alla gällande värden, även de ärvda. `item_defaults` returnerar `wrong_phase` i `on_load` både när pluginen läses in första gången och när den läses in på nytt. `changed_keys()` listar bara ändringar, även borttagningar. `overridden` kontrollerar om värdet avviker från standardvärdet.

`with_changes` kopierar valda ändringar till en ny stack och kontrollerar hela resultatet. Filtret får fullständiga ID:n. Om du väljer `minecraft:enchantments` eller `minecraft:stored_enchantments` kopieras även den komponentens inaktiva förtrollningar. `matches_without` bortser från de angivna komponenterna och från antalet om det sista argumentet är `true`. Om listan innehåller en okänd komponent returnerar `matches_without` felet `not_found`. Föremålstypen och inaktiva förtrollningar räknas alltid.

`parry` sätter den vanliga maximala räckvidden till fyra block och halverar skadan från träffar som uppfyller villkoren när spelaren blockerar. Ett föremål utan `attack_range` använder spelarens `entity_interaction_range`. Efter `parry` använder det komponentens värden, med en marginal på 0.3 runt entiteten och en räckvidd på 5 i kreativt läge. `read` tar med ärvda värden och returnerar `none` om komponenten saknas. `set` ersätter bara den komponenten. Alla matchande regler i `damage_reductions` tillämpas i ordning. En tom lista blockerar ingen skada. Använd ett `RegistrySet` med `REGISTRY_DAMAGE_TYPE` för `types` eller `bypassed_by`, `BlockingWear` för slitage på föremålet och `SoundEvent` för ljud.

`put_data` och `put_tag` lagrar klientvisad `custom_data` med namnrymd. Lita aldrig på den för laddningar eller ägarskap. En privat komponent stannar på servern och kan läsas av andra serverpluginer.

Bind en stapel med `edit.bind_to(ctx, owner)`, där `owner` är spelarens UUID. Läs bindningen med `edit.bound_to(ctx)` eller ta bort den med `edit.unbind(ctx)`. Spara den ändrade stapeln. UUID:t syns i `minecraft:custom_data` under `calcite:soulbound`. Äldre servrar utan stöd behandlar det som vanliga data.

Ägaren kan flytta föremålet och bära det som utrustning men kan inte kasta det eller lägga det i en kista. Ett bundet block kan inte placeras. En bunden båt, gruvvagn, ett rustningsställ eller en tavla kan det, och blir ett vanligt föremål när det förstörs. Ägaren behåller det vid dödsfall även med försvinnandets förbannelse. Begränsningen gäller också påsar och lådor som innehåller föremålet. Trattar kan inte flytta det. Föremålet kan fortfarande slitas eller förbrukas. Operatörer och insticksprogram med skrivåtkomst kan ersätta eller ta bort det.

### Verktygstips och modelldata {#tooltips-and-model-data}

Exemplet döljer förtrollningarna i verktygstipset och ersätter `strings` med en lista som bara innehåller `reward`. Resurspaketet måste använda värdet för att föremålets utseende ska ändras. `mark_reward` returnerar en separat stack utan att ändra inventariet.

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

Anropa `item.current_tooltip(ctx)` och använd `.hides(name)` på resultatet för att se om en komponent finns i listan över dolda komponenter, oavsett hur `hide_tooltip` är inställt. Samma komponent får inte stå i både `hide` och `show`, även om du använder olika namn som `enchantments` och `minecraft:enchantments`.

`hide_groups` och `show_groups` tar värden från `TooltipGroup` och kan stå i samma ändring som namn. `TooltipGroup.Details` är det som föremålet innehåller: 17 komponenter, till exempel `potion_contents`, `banner_patterns`, `map_id` och `written_book_content`. Den utelämnar `jukebox_playable`, `ominous_bottle_amplifier` och `suspicious_stew_effects`, som du kan dölja med namn. Var och en av de andra grupperna är en enda komponent, och `components()` listar ID:na. Om du vill visa en rad ur en dold grupp igen anger du dess namn i `show` i en senare ändring. `hides_group(group)` och `hidden_groups()` räknar bara en grupp när hela gruppen är dold.

Om en ändring nämner en okänd komponent eller ber om att både dölja och visa samma komponent förblir föremålet som det var. Om du visar något som föremålet döljer som standard sparas ändringen på stacken. `item.reset("tooltip_display")` går tillbaka till standardvärdet. En dold rad försvinner bara från verktygstipset. Klienten får fortfarande komponenten, så lägg hemliga data i en privat komponent.

`item.current_model_data(ctx)` läser de modelldata som gäller. Bara de listor du anger ersätts. Använd `[]` för att tömma en kanal. De övriga kanalerna behåller sina värden i samma ordning. Ange nya färger som 24-bitars RGB. Om inga värden ändras förblir saknade, borttagna och ärvda komponenter oförändrade.

### Namn, sällsynthet och beskrivning {#names-rarity-and-lore}

`calcite.item_names` ger namnet som spelarna ser. Exemplet skickar en stacks namn inom hakparenteser, med verktygstipset när pekaren hålls över det.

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

`text()` är det anpassade namnet, annars titeln på en signerad bok och annars föremålets eget namn. För brygder, pilar med effekt, spelarhuvuden, kompasser med `lodestone_tracker` och färgade sköldar beror det på vad som finns på stacken. Ett föremål från en plugin går efter sitt `item_name`, eller efter sitt ID om det saknas. Om dess `base` är något av dessa kan klienten visa ett annat namn, eftersom den går efter det som finns på stacken.

`styled()` lägger till sällsynthetens färg, och kursiv stil för ett anpassat namn. `hover` är bara verktygstipset, för din egen text. Det utelämnar pluginers komponenter och inaktiva förtrollningar, även från stackar inuti föremålet. `custom_data` följer med, eftersom klienten ändå får det tillsammans med föremålet.

Varje klient visar översatta namn på sitt eget språk. `translation_key()` ger nyckeln till föremålets eget namn. För engelsk text, till exempel i en logg, anropar du `ctx.text_plain(to_bytes(name.text()))`. Precis som `components` kräver `ItemName.read` API 1.142 och returnerar `wrong_phase` i `on_load`.

`Rarity.read(ctx, item)` ger den sparade sällsyntheten och `Rarity.Epic.set(mut item)` ändrar den. `name.rarity` räknar även med förtrollningar, precis som namnets färg gör, men inte inaktiva.

Anpassade namn och beskrivningar är kursiva om inte texten säger något annat. `upright(ctx, text)` gör om en `Text` till en tagg utan kursiv stil, för `item.set("custom_name", tag)` eller `item.lore_line`. `shown_lore(ctx, item)` ger beskrivningen med verktygstipsets färg och kursiva stil.

### Kompostering, spawnägg och läder {#composting-spawn-eggs-and-leather}

`calcite.item_info` svarar på vad spelet vet om ett föremål. Det här exemplet säger hur bra en stack komposteras.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_info.{compost_chance}
import calcite.items.{edit_item}

pub fn compost_note(ctx: RegionCtx, stack: List<u8>) -> String ! AbiError {
    let chance = try compost_chance(ctx, try edit_item(ctx, stack)) else return String("Doesn't compost")
    return "Adds a layer {i32.saturate(chance * 100.0 + 0.5)}% of the time"
}
```

`compost_chance(ctx, item, level)` är chansen, från 0 till 1, att ett föremål lägger till ett lager i en kompost med `level` lager. `none` betyder att komposter inte tar emot föremålet, och 0 att de tar emot det utan att någonsin få ett lager till. Utelämna `level` för att fråga om en kompost med ett lager: i vanilla får en tom alltid det första. Från 7 lager är chansen 0.

Chansen följer stackens komponent `compostable` och de inlästa datapaketen, även efter `/reload`. Anropet misslyckas med `unsupported` om ett datapaket låter den bero på mer än komposten, till exempel en poäng. Det kräver API 1.176. Anropa [`item_compost_chance`](api/inventory.md#item_compost_chance) för att ange ett eget blocktillstånd.

`spawn_egg(ctx, "minecraft:pig")` ger ID:t för en mobbs spawnägg, eller `none` om den inte har något. En plugins ägg hittas genom sitt ID, `brutes:brute_spawn_egg` för `brutes:brute`, och måste spawna den mobben som standard. `spawned_type(ctx, item)` läser vad en stack spawnar.

`shown_color(ctx, item)` ger färgen på ett färgat föremål som RGB. Läderrustning från vanilla utan färg ger `LEATHER_COLOR`, och alla andra föremål utan färg ger `none`.

### Beskrivning per betraktare {#lore-per-viewer}

`player_item_lore(player, rows)` visar en spelare en annan beskrivning (lore) på föremål, utan att ändra föremålen. I SDK:n fyller du en `ViewerLore` med `put(ctx, key, lines)` och skickar den med `send` från spelarens region. Varje sändning ersätter allt som pluginen visade den spelaren tidigare, och en tom tar bort alltihop. Den gäller tills spelaren kopplar från eller pluginen laddas om.

`key` är sökvägen för ett av pluginens egna föremål, som `charm`. För att ge en rad till vilken annan stack som helst sätter du en nyckel på den med `viewer_key`. Andra klienter kan se nyckeln, så använd den bara för visning. En nyckel utan rader döljer föremålets beskrivning. Spelare i kreativt läge ser den sparade beskrivningen.

Anropet misslyckas med `denied` för en nyckel i en annan namnrymd, och med `bad_argument` efter 32 nycklar, 16 rader per nyckel, 256 byte per rad eller 8192 byte totalt.

### Föremål som text {#items-as-text}

`calcite.item_text` skriver ett föremål på samma sätt som kommandon gör, så att du kan ha det i en konfigurationsfil eller visa en administratör vad som finns på det.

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

Texten har hela ID:t och stackens egna ändringar, utan antalet och föremålets standardvärden. Till skillnad från `hover` har den med pluginers komponenter, även privata, så visa den inte för spelare som inte ska se dem.

`parse_item` läser samma sak som `/give`, till exempel `iron_sword[damage=5,!tool]`, och kontrollerar den färdiga stacken. Den returnerar `not_found` för ett okänt föremål och `bad_argument` för allt annat som den inte kan läsa. `format_item` returnerar `unsupported` om texten inte skulle kunna ge tillbaka samma stack. Det händer med inaktiva förtrollningar, ett NaN-värde i dess data eller mer än 64 KiB ändringar.

### Mat, dryck och utrustning {#food-drinks-and-equipment}

`calcite.consumables` bestämmer vad som händer när ett föremål förbrukas. `tonic` gör en dryck som tar en halv sekund att dricka. Den botar gift, ger sedan ökad fart hälften av gångerna och startar en nedkylning på tio sekunder.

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

Ett föremål utan `Consumable` går varken att äta eller dricka. `Food` anger hur mycket det mättar. Utan `can_always_eat` kan spelare som inte är hungriga bara använda det i kreativt läge. Allt i `effects` händer i ordning på slutet. `Apply` ger alla sina doser eller ingen med en enda dragning, och de andra är `Remove`, `ClearAll`, `Teleport` och `PlaySound`. Utan `sound` hörs inget när föremålet används.

`Equippable` i `calcite.equipment` är hela komponenten `equippable`: platsen, ljuden, `asset_id`, vem som kan bära föremålet och om utskjutare och saxar fungerar på det.

`read` och `set` fungerar som för `AttackRange`. `item.food`, `item.cooldown` och `item.equip` är kortare sätt att ange de vanligaste fälten. För ett eget föremåls standardvärden lägger du in `as_tag()` i `components`. `Consumable.read` returnerar `unsupported` för en effekt med `hidden_effect`, eftersom den inte kan bevaras. Läs en sådan stack med `item.component`.

### Föremålsförmågor {#item-abilities}

`calcite.item_abilities` gör ett klick med ett föremål till en enda åtgärd. Prenumerera med `@on` på händelserna som förmågan startar från: `"player_use_item"` (ett högerklick), `"player_interact_block"`, `"player_interact_entity"` eller `"player_swing"`. `ability_input(ctx, e)` läser händelsen, och ger `none` för en tom hand eller ett klick som en annan hanterare redan har tagit. `claim(ctx, rule)` kontrollerar föremålet, handen och om spelaren smyger, tittar på platsen igen och markerar klicket som hanterat, så anropa den innan du gör något annat.

Läs klicket vid `player_interact_block` med `BlockClick.read(e)` från `calcite.item_abilities`. Anropa `set_block(ctx, false)` för att hoppa över blockets åtgärd och låta föremålet försöka, till exempel för att placera ett block mot en tunna. Med `set_item(ctx, false)` kan huvudhanden fortfarande utföra sin vanliga åtgärd, som att öppna tunnan, utan att blocket tar föremålet eller föremålet placeras.

När föremålet är inaktiverat utför blocket standardåtgärden för huvudhanden bara om den ursprungliga stapeln normalt skulle ge `TRY_WITH_EMPTY_HAND`. En andra blomma lämnar en full kruka orörd. En pinne utlöser inte ett laddat återuppståndelseankare om den andra handen håller glödsten. Om ett ljus skulle kunna placeras på en tårta placeras inget ljus och spelaren äter inte heller av tårtan.

Även när blocket är inaktiverat får den aktiva instansen klicket och kan öppna sin egen meny. På äldre servrar använder `BlockClick.read` värdet `true` för varje val som saknas.

Båda valen börjar som `true` för varje hand. En senare hanterare kan ändra dem. De vanliga kontrollerna av smygande, behörighet och nedkylning gäller fortfarande. Ett avbrott stoppar båda åtgärderna. En separat begäran om `player_use_item` får ett eget beslut.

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

- `cooldown_ticks` (0 till 72000) visar vanillas nedkylning på föremålet, och fungerar bara med `"player_use_item"`. Att ta hand om en sving behåller animationen. Använd `Event.cancel` för att dölja den för andra spelare. Attacken hanteras separat.
- För att förbruka en laddning när nedkylningen börjar anger du `after_use: some(try item.build(ctx))` i `Ability`-regeln du skickar till `claim` vid `player_use_item`. Det föreslår en ändring. Låt platsen vara tills händelsen är klar. Använd `after_use: some([])` för att tömma handen. Utelämna argumentet för att behålla föremålet.
- Ett klick på ett block kan också skicka en användning. `AbilityGate`, som sparas per spelare, låter en förmåga köras högst en gång per tick.
- Matcha på föremålets id eller en privat komponent, aldrig på dess namn eller beskrivning, som en spelare kan kopiera.

Andra moduler hjälper till med resten:

| Modul | För |
| --- | --- |
| `calcite.item_cooldowns` | Nedkylningar och laddningar som pluginen håller själv, delade mellan föremål eller utlösare via `group`. `Cooldowns.claim(tick, rule)` förbrukar en laddning och säger om det fanns någon, och `read` säger hur många som är kvar. En tabell per spelare, med 64 grupper i varje. Den sparas inte och syns inte på klienten. |
| `calcite.item_triggers` | `first_trigger(ctx, e, rules)` ger indexet för den första regeln som matchar en händelse, efter föremål, hand, block, värld, behörighet och så vidare. Den kör ingenting. |
| `calcite.item_instances` | Föremål som det bara finns ett av. Varje föremål får ett serienummer och en revision i privata komponenter och en sparad post, och en kopia med en gammal revision nekas. Anropa den bara från den globala instansen. Modulens filhuvud förklarar hur du levererar ett föremål säkert. |
| `calcite.item_models` | För ett byggverktyg: skapar föremålsdefinitionerna, modellerna, texturerna och utrustningsfilerna i ett resurspaket (`ModelPack`), som läggs i pluginens mapp innan den paketeras. |

### Kontrollera bilderna före paketering {#check-image-files-before-packing}

`TextureAsset.new` kopplar ett ID till en PNG-fil. `identifier()` ger ID:t, `texture_path()` ger resursnyckeln och `file()` ger sökvägen från tilläggets rot. `TextureAsset.from_file` härleder ID:t för en vanlig sökväg. En andra nyckel anger var klienten redan letar efter bilden. Den ändrar inte sökvägen i klienten.

En uttrycklig sökväg måste ange en PNG-fil under `textures/`, till exempel `smith:textures/entity/ash.png`. Ange `none` för animering av djurs utseenden och utrustning som bärs. Animeringsdata gäller bilder i en texturatlas, till exempel block- och föremålstexturer.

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

`SkinVariant.textures()` listar varje bild en gång, med vuxna djur först. `EquipmentLayers.textures()` följer ritordningen. Två kroppsdelar kan använda samma ID med olika filer. `missing_textures` listar varje fil som saknas i den här namnrymden en gång. Sätt `include_external` till `true` för att ta med andra namnrymder. Kontrollen omfattar bara filer som lagts till i det här bygget.

### Utrustningsset och egenskaper {#equipment-sets-and-stats}

`calcite.equipment` läser vad en spelare har på sig i en `"player_equipment_changed"`-hanterare. `set_count(e, pieces)` räknar hur många delar av ett set spelaren har på sig, och `Bonuses` samlar upp till åtta effekter och skickar dem med [`player_equipment_effects`](players.md#gear-bonuses). `calcite.item_stats` summerar ett eget tal för pluginen, som chans till kritisk träff, över det som spelaren har på sig. Pluginen bestämmer vad det gör.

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

### Fyrverkeristjärnor och raketer {#firework-stars-and-rockets}

`copy_star` lägger till stjärnans effekt sist i raketens effektlista. Båda platserna lämnas orörda. Om någon av komponenterna saknas eller är dold returnerar funktionen `none`.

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

Skapa en stjärna med `FireworkExplosion` och välj en form med `FireworkShape`. Listorna `colors` och `fade_colors` behåller heltal med tecken, upprepningar och ordning. Ange `has_trail` och `has_twinkle` oberoende av varandra. En raket kan ha upp till 256 effekter. Värdet för `flight_duration` är mellan 0 och 255. En vanlig raket ärver 1. En tom `Fireworks`-komponent använder 0.

## Spara platser i en behållare {#saving-container-slots}

Skicka `Items`-listan från en enskild blockentitet till `ItemSlots.read_items`. Kodeken omvandlar numeriska platsnummer till heltal. Om `Slot` saknas används 0. Bara de 8 lägsta bitarna räknas, så `-1b` betyder plats 255. För `minecraft:container` kräver `ItemSlots.read_container` ett numeriskt `slot` och ett nästlat `item`. Ange kapaciteten (0–256) varje gång så att tomma platser i slutet finns kvar. Båda läsarna avvisar felaktiga poster, dubbla platsnummer och index utanför intervallet. Hela listan måste hålla sig inom gränserna på 2 MiB för föremåls-NBT.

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

Börja med `ItemSlots.empty(size)` eller en sparad lista. `get(slot)` ger en kopia eller `none`. Båda läsarna behåller det sparade antalet om det ligger mellan 1 och 99, även om föremålstypens nuvarande stapelgräns är lägre. Kontrollera stapeln med `build(ctx)` innan du skriver den. `set(ctx, slot, stack)` kontrollerar först den nya stacken. Skicka `none` för att tömma platsen. `items(ctx)` och `container(ctx)` kontrollerar varje stapel och ger bara de upptagna platserna i nummerordning, utan att skriva till inventariet.

`edit.with_type(ctx, "iron_pickaxe")` skapar en kontrollerad kopia med samma antal, uttryckligen angivna värden och markeringar för borttagning. Övriga komponenter ärver den nya typens standardvärden. Originalet förblir oförändrat även om antalet överskrider den nya gränsen.

### Föremål i dina egna data {#items-in-your-own-data}

`calcite.item_records` gör om staplar till byte för en sparad post eller en fil, och tillbaka. `save_items(ctx, items)` tar upp till 256 platser, med `none` för tomma. `load_items(ctx, bytes)` ger tillbaka samma lista, med ordning, längd och tomma platser. `save_item` och `load_item` gör samma sak med en enda stapel. De behåller alla komponenter, även privata, det som ligger i behållare och antal från 1 till 99. Det gäller även ett antal över föremålets gräns. `build(ctx)` avvisar det, så dela upp stapeln innan du lägger den på en plats.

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

Varje anrop fungerar för alla staplar eller misslyckas, så du får aldrig bara en del av en lista. Att spara misslyckas med `bad_argument` om en stapel är ogiltig, eller om posten skulle överskrida 2 MiB eller 64 nästlade behållare. `data_write` tar poster på upp till 1 MiB. Att ladda misslyckas med `bad_layout` om byten inte är en enda NBT-tagg, `not_found` för ett föremål som inte är registrerat, till exempel från en plugin som saknas, och `bad_argument` för allt annat som är fel med posten. Behåll den om laddningen misslyckas. Båda misslyckas med `wrong_phase` innan världen har sina register, som i `on_load`.

En post anger spelversionen som sparade den, och att ladda den i en annan misslyckas med `unsupported`. Efter en uppdatering kan du skicka `any_version: true` för att försöka ändå. Inget konverteras, så en stapel vars format har ändrats kan misslyckas eller bli annorlunda. En post med fält som en senare version av SDK:n har lagt till misslyckas alltid med `unsupported`. Kontrollera resultatet innan du ersätter posten.

## Bygga stackar utan SDK:n {#building-stacks-without-the-sdk}

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `item_make(item, count, components)` | Bygger en stack med `count` av `item`, ett föremåls registerpost, med `components`: ett compound med patchar för datakomponenter, som en stacks `components` håller dem, där `!` före ett id tar bort den komponenten, eller tomma bytes för inga. Returnerar stacken som NBT, som `inventory_set` tar den. Stacken kontrolleras som vanilla kontrollerar en som skapats från ett kommandos föremålsargument: varje komponent mot sin codec, och antalet från 1 till föremålets stackstorlek. | `bad_handle` för en post som inte är ett föremål. `bad_argument` för luft, ett antal utanför 1 till stackstorleken, en komponenttyp som inte finns, ett värde som dess codec inte tar, en pluginkomponent som skickas men aldrig sparas, en `custom_data` som sätter `"calcite:item"`, en stack som blir mer än 2 MiB NBT, eller `components` som inte är ett compound. `bad_layout` om `components` inte är NBT. `wrong_phase` innan världen har sina register, som i `on_load`. |
| `item_component(stack, component)` | En datakomponent för en stack som NBT, givet komponenttypens registerpost: stackens eget värde, eller annars föremålets standard. Tomma bytes där ingen av dem har den, eller för en tom stack. | `bad_handle` för en post som inte är en komponenttyp. `bad_argument` för en stack som inte går att läsa som en. `bad_layout` om `stack` inte är NBT. `wrong_phase` innan världen har sina register. |
| `item_potion(stack)` | Läser en stapels brygdinnehåll, grundeffekterna före användning och färgen som visas. Inga effekter tillämpas. En sammansatt NBT-tagg med sparade `contents`, listan `base_effects` och 32-bitarsheltalet `color`. Tom byteföljd om komponenten saknas eller stapeln är tom. | `bad_argument`, `bad_layout`, `wrong_phase` |
| `item_crafting_remainder(item)` | Returnerar det föremål som normalt blir kvar i tillverkningsrutan när en enhet av ingrediensen förbrukas. Ett blir kvar, med sina standardkomponenter. | `not_found` om inget blir kvar eller om föremålet som blir kvar inte är tillgängligt. `bad_handle` om posten är ogiltig, föremålet har tagits ur bruk eller posten hör till ett annat register. `wrong_phase` under inläsningen eller innan föremålsregistren är klara. |

En vattenhink lämnar en tom hink. För egna föremål kan du sätta `ItemType.crafting_remainder` till exempelvis `some(String("minecraft:bowl"))` före registreringen. Receptet kan ha egna regler för vad som blir kvar, som när en bok kopieras. Komponenten `minecraft:use_remainder` gäller när ett föremål används.
| `item_parse(text)` | Ett föremål skrivet som i ett kommando, till exempel `minecraft:stick[max_stack_size=5]`, som en NBT-compound: `item`, en stack med ett föremål, och `read`, hur många UTF-16-enheter av texten det tar upp. Det som kommer efter föremålet läses inte. För en text som inte är ett föremål finns bara `error`, som säger på engelska vad som är fel. | `bad_argument` för en text som är för lång. `wrong_phase` innan världen har sina register. |

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

Håll grundeffekterna åtskilda när du redigerar en brygd eller en pil med effekt. Att lägga dem i listan över egna effekter skulle ge dubbel dos. `effects()` visar båda grupperna i ordning innan varaktigheten justeras.

```calx
import calcite.potions.{potion_of}

if let info = try potion_of(ctx, stack) {
    var contents = info.contents.copy()
    contents.custom_color = some(0x3366cc)
    try contents.apply(mut edit)
}
```

## Den aktuella menyn {#the-current-menu}

I ett region- eller serveranrop med åtkomst till inventariet läser `current_menu` de bekräftade övre platserna i `slots` och stapeln på pekaren i `carried`. Tomma platser behåller sina positioner. När ingen behållare är öppen har `inventory` tillverkningsresultatet på plats 0 och ingredienserna på plats 1 till 4. Använd `item` för att redigera en fristående kopia. Väntande ändringar syns efter bekräftelse. SDK:t anropar `player_menu_view` en gång per ögonblicksbild.

`menu` innehåller menyns ID. Ett riddjurs inventarium använder `mount` och spelarens eget tillverkningsrutnät använder `inventory`. För en tillverkare innehåller `slots` bara de nio inmatningsplatserna. Resultatplatsen utelämnas.

```calx
import calcite.menu_view.{MenuDetails, current_menu}

let screen = try current_menu(ctx, player)
if let MenuDetails.Choices(rows) = screen.details {
    if let id = rows.choice() { try ctx.log(LOG_LEVEL_INFO, id) }
}
```

`Choices` visar stenhuggarens recept eller vävstolens mönster i knappordning. Finns ingen motsvarande rad ger `choice` värdet `none`. Vid handel är `hint` den begärda raden och `active` erbjudandet som betalningen täcker, eller -1. `Furnace` visar återstående brinntid och förfluten tillagningstid. `Brewing` visar återstående tid och bränsle. Kontrollera varje total före division.

`MenuDetails.Plain` saknar extra uppgifter. Det gäller kostnader vid förtrollningsbord och städ, sidan på läspulpeten, fyrens inställningar och spärrade platser i tillverkaren. Senare versioner kan lägga till fler varianter. `Brewing` ger `ticks_left`, `total_ticks`, `fuel` och `total_fuel`. En handlare kan ha upp till 4 096 erbjudanden om svaret ryms inom 1 MiB. Handelsleverantörens striktare gränser för kostnad, antal användningar och erfarenhet gäller inte här.

Klienten kan återanvända `window` och räknaren `state` kan börja om. Använd `same_opening` under samma serverkörning. Om menyn har ersatts misslyckas `refresh` med `conflict`. Endast den ägande instansen av insticksmodulen får vyns ID och redigeringsrevision från `Tracked`. Vyer utan spårning och vyer från liveinstanser är inte tillgängliga.

Vid `wrong_phase` kan du försöka igen i ett senare regionanrop. Det kan hända under en varelses tur, medan servern behandlar ett klick eller ett recept eller när menyns entiteter är otillgängliga. Anrop från tjänster, leverantörer och `mob_ai` kan inte läsa spårade vyer, inte ens sina egna. Om en öppen behållare får en `LootTable` ger läsningen `conflict`.

## Virtuella behållare {#virtual-containers}

En plugin kan öppna en behållarskärm som inte har något block bakom sig, för en meny med knappar. Föremålen i den visas bara: ett klick flyttar aldrig något i menyn eller spelarens inventarium, och när den stängs återställs markören, om inte pluginen låter spelare flytta föremål i den. De här anropen kräver `virtual`, och en spelare i den anropande regionen.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `inventory_open_virtual(player, menu, title)` | Öppnar skärmen när anropet har lyckats och returnerar dess inventarium, som du fyller med `inventory_set` i samma anrop. `menu` är `minecraft:generic_9x1` till `minecraft:generic_9x6` (9 till 54 platser), `minecraft:anvil` (3) eller `minecraft:hopper` (5). `title` är en textkomponent. | `unsupported` för en annan meny. `bad_handle` för något som inte är en meny. `denied` i en `"container_open"`-, `"container_closing"`- eller `"container_close"`-hanterare. `bad_layout` eller `bad_argument` för titeln. |
| `inventory_track_virtual(inventory, key)` | Ber i samma anrop om `"virtual_menu"`-händelser om den här skärmen, och returnerar dess vynummer. `key` är ett tal som pluginen väljer för att skilja sina menyer åt. | `bad_argument` för en negativ nyckel. `conflict` när den redan spåras. `denied` för en annan plugins skärm. |
| `inventory_set_virtual_interactive(inventory, put, take)` | Låter i samma anrop, när skärmen följs, spelare lägga föremål i vissa platser och ta ut dem ur vissa. `put` och `take` har en bit för varje plats, den lägsta för plats 0. | `conflict` när den inte spåras. `unsupported` för ett städ. `bad_argument` för en bit efter den sista platsen. `denied` för en annan plugins skärm, eller en som redan är öppen. |
| `inventory_edit_virtual(player, view)` | En kopia av den öppna skärmens platser att ändra med `inventory_set`. Alla ändras tillsammans när anropet har lyckats. | `stale_handle` när den skärmen inte är öppen längre. `denied` för en annan plugins. `conflict` när en ändring eller stängning väntar. |
| `inventory_set_virtual_title(inventory, title)` | Byter titel med en sådan ändring, utan att stänga skärmen. | `unsupported` för ett städ eller en tratt. `denied` för ett inventarium som inte är en ändring. |
| `inventory_close_virtual(player, view)` | Stänger skärmen, om det fortfarande är den som är öppen. | Som `inventory_edit_virtual`. |

Om en skrivning till en ändring misslyckas kastas hela ändringen. För en plugin som anger API 1.174 eller senare ger `inventory_size` och `inventory_get` sedan `conflict` för den. För en meny med sidor byter du platserna och titeln på samma ändring.

`"virtual_menu"` säger när skärmen öppnades, när spelaren klickade och när den stängdes. `/menu` öppnar en rad med en smaragd i mitten, och ett klick på den stänger menyn:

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

Den begär `commands`, `events`, `persistence`, `virtual` och `world_write`. [Händelser](events.md#blocks-items-and-inventories) har mer om faserna, och om hur `"inventory_click"` kan stoppa ett klick först. Ett andra klick som skickas innan klienten har sett resultatet av det första förs inte vidare: servern skickar om skärmen i stället. I en reserverad meny som bara tillåter uttag kan flera skiftklick som tas emot under samma tick nå olika platser som ännu är oförändrade. Med `reserved_loot_deposits = true` gäller undantaget även uttag från reserverade menyer som tillåter insättningar. Det gäller aldrig insättningar. Varje klick måste godkännas för sig.

För att spelare ska kunna lägga föremål i en sådan skärm anropar du `inventory_set_virtual_interactive` efter `inventory_track_virtual`. För de två första raderna i en kista är både `put` och `take` `(1u64 << 18) - 1`, och alla andra platser förblir knappar. Föremål flyttas där som i en kista, och `"virtual_menu"` kommer efter varje klick med platserna som klicket lämnade dem. Föremålen i de platserna är pluginens, så spara dem vid varje klick. När skärmen stängs får spelarna bara tillbaka det markören håller, och `closed` har platserna en gång till.

## Förbruka föremål och ge belöningar {#spending-items-and-giving-rewards}

Med `world_write` kan avsändarens regionkommando ändra platser i inventariet och ge belöningar i en enda åtgärd. För att bara ge en belöning anropar du `reward` utan `replace`. I `player_use_item` kan bara den första hanteraren som sätter `handled` till true förbereda en transaktion. Den måste ändra den använda platsen. Med bara `handled` behåller spelaren föremålet.

Det här exemplet kräver `events` och `world_write`. Smyg och använd en ametistskärva för att byta den mot ett äpple. Ett fullt inventarium är en vanlig orsak till avslag. Om hanteraren returnerar `denied` räknas det som ett fel i insticksprogrammet. Avbryt därför användningen och meddela spelaren. Då startar inte heller nedkylningen.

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

`replace` jämför hela stapeln, inklusive antal och privata komponenter. En tom byteföljd betyder tom plats. Använd varje plats en enda gång. Både `before` och `after` räknas mot gränsen på 262144 byte per begäran. En enda stor stapel kan därför överskrida den. Belöningarna hamnar på platserna 0 till 35 efter bytena, även i kreativt läge.

Ett lyckat anrop förbereder bara planen. Om kommandot misslyckas, användningen avbryts eller något annat skrivs till spelarens inventarium kan planen fortfarande förkastas utan besked. En teleportering i sig gör inte det. När användningen lyckas gäller nedkylningen det ursprungliga föremålet.

Börja med `player_item_sequence(player)` plus ett. Ha bara en väntande begäran per insticksprogram och spelare. Kontrollera numret i ett senare anrop och använd samma nummer om du upprepar samma begäran. Servern sparar kvittot med inventariet. En krasch före nästa sparning eller återställning av en säkerhetskopia kan återställa båda till ett tidigare läge. Vanilla tar bort kvittona när spelet sparas. Insticksprogrammets data, kommandon och externa betalningar är separata.

### Spelarutrustning {#player-equipment}

`PlayerEquipment.read` läser den valda platsen i snabbfältet, den andra handen och fyra rustningsplatser. Ändra en plats eller anropa `replace_armor` med `ArmorContents`. Utelämnade delar tas bort. `clear_armor` lämnar båda händerna orörda. `clear_hands_and_armor` kastar alla sex staplarna. Övriga platser påverkas inte. Kontrollera vad som passar före bytet.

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

Anropa `stage` i samma återanrop med `world_write` och ett positivt sekvensnummer. Använd exemplet i spelarens eget kommando. Om du anpassar det för en användning som pluginen tar över måste du sätta `handled` till true och även ändra föremålet i den använda handen i samma transaktion innan du anropar `stage`. Exemplet fyller två tomma platser samtidigt. Utan ändringar får du `false`. Efter godkännande kontrollerar du `player_item_sequence` i ett senare anrop för att bekräfta transaktionen.

### Planera en del av en överföring {#planning-a-partial-transfer}

Skicka oförändrade ögonblicksbilder från `inventory_get` för en och samma spelare till `StoragePlan.of`. Välj olika platser från 0 till 35 i den ordning de ska användas. Hoppa över reserverade platser. Exemplet försöker få plats med 80 äpplen på bara tre platser.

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

`insert` fyller först på matchande staplar och använder sedan tomma platser. Det lägsta värdet av föremålets `max_stack_size` och den valfria gränsen per plats (1 till 99, normalt 99) gäller. `remove` tar matchande föremål i angiven ordning. Båda använder det begärda antalet, bortser från antalet i provet och returnerar antalet som flyttades. Privata data, antal i inneslutna staplar och inaktiva förtrollningar måste stämma. `stack(slot)` läser det planerade resultatet.

Planen ändrar inget i inventariet. Utan ändringar returnerar `transaction()` värdet `none`. Bygg annars begäran och skicka den med `player_item_transaction` för samma spelare. Bara ändrade platser jämförs med ögonblicksbilden. Varje ögonblicksbild får vara högst 262144 byte. Gränsen ovan gäller fortfarande hela begäran.

### Kontrollera ett byte {#checking-a-trade}

Använd `stock` på den aktuella planen. Om tre matchande staplar har 5, 2 och 5 smaragder listar `slots` platsnummer och antal i vald ordning. Med ett prov på fem innehåller `exact` numren på den första och tredje platsen. `units` är 12.

Bytet kostar sju smaragder och ett äpple. `quote` provar upp till 36 kostnader i ordning innan den försöker placera upp till 36 belöningar. Varje par anger antalet. Noll hoppar över raden.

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

`StorageQuote.Missing` anger hur mycket som saknas för varje kostnad i ordning och hoppar över belöningarna. `StorageQuote.Overflow` anger hur mycket som inte fick plats i samma ordning som belöningarna. Båda behåller nollorna. `StorageQuote.Fits` inkluderar tidigare ändringar och innehåller `none` om ingen nettoändring återstår.

Beräkningen lämnar planen oförändrad och reserverar ingenting. Anropa `build` för att kontrollera begärans storlek. Skicka den för samma spelare och kontrollera `player_item_sequence` senare. Bytet kan fortfarande misslyckas om innehållet på en plats har ändrats eller en belöning är bunden till någon annan.

### Redigera ett helt inventarium {#editing-a-whole-inventory}

`InventoryEdit` i `calcite.storage_plan` planerar ändringar av alla platser i ett inventarium, och `apply` skriver dem i samma anrop. Använd `of_player` för en spelares 41 platser och `read` för andra handtag som anropet kan skriva till, till exempel det i `"container_open"` eller det för en virtuell behållare. Den kräver `world_write`, men varken ett kommando eller att ett föremål används. Ange API 1.56 eller senare. En äldre version döljer inaktiva förtrollningar för pluginen, så de kan gå förlorade vid en redigering. Ange API 1.174 eller senare för att redigera en spårad meny.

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

| Metod | Vad den gör |
| --- | --- |
| `add(ctx, item, n)` | Lägger föremål på matchande staplar först och sedan på tomma platser. Returnerar hur många som lades in. |
| `take(ctx, item, n)`, `take_anywhere(ctx, item, n)` | Tar matchande föremål i platsordning. Returnerar hur många som togs ut. Bara `take_anywhere` tittar också på rustning och den andra handen. |
| `clear_type(id)`, `clear_exact(ctx, item)` | Tömmer platserna med det här föremålet oavsett data, eller bara dem där hela stapeln är lika, även antalet. |
| `clear()`, `clear_storage()` | Tömmer alla platser, eller alla förvaringsplatser. |
| `set(slot, stack)`, `set_contents(stacks)`, `set_storage_contents(stacks)` | Ersätter en plats, alla eller bara förvaringsplatserna. En kortare lista tömmer resten. En längre misslyckas med `bad_argument`. |
| `stack(slot)`, `contents()`, `storage_contents()`, `stock(ctx, item)` | Läser inventariet med de planerade ändringarna. |

Förvaringsplatser är platserna 0 till 35 hos en spelare och alla platser i andra inventarier. `add`, `take`, `clear_type`, `clear_exact` och `stock` håller sig till dem. Föremål matchas och staplas som i `StoragePlan`. En stapel som är större än föremålet tillåter förblir som den är tills något tas från den. `of_player` reserverar de fem sista platserna för utrustning. Bara en plan från `of_player` kan användas med `transaction()`. Som standard räknar `read` alla platser som förvaringsplatser, även de 41 i en öppen tratt. Skicka med `storage` för att ange hur många av de första platserna som är förvaringsplatser, och `maximum` för att begränsa staplarna som `add` gör.

`apply` skriver alla ändrade platser eller ingen. Den misslyckas med `conflict` om det här anropet har ändrat någon av dem efter läsningen, med `denied` för ett skrivskyddat inventarium och med `bad_argument` för ett bundet föremål som inte får ligga där. En redigering från ett tidigare anrop misslyckas med `stale_handle`. Om servern nekar en skrivning till en spelares inventarium efter att ha godtagit en tidigare får `apply` panik i stället. Då stoppas hanteraren, allt den har ändrat kastas och det räknas som en [krasch](capabilities-and-budgets.md#faults) i pluginen. Planera därför ett bundet föremål bara för dess ägare. Behöver du ett kvitto skickar du i stället `transaction()` till `player_item_transaction`.

Om en skrivning till en spårad meny misslyckas förkastar servern hela ändringen. Då ger `inventory_size` och `inventory_get` felet `conflict` för det handtaget om pluginen anger API 1.174 eller senare. En äldre plugin läser fortfarande de kastade staplarna. Börja om i ett senare anrop.

Flytta inte föremål mellan en spelare och en behållare i `"container_open"`. Om behållaren inte öppnas kastas dess ändringar, men inte spelarens. Detsamma gäller en virtuell behållare vars skärm stängs först. För en behållare som ingen håller på att öppna använder du [`Edit.set_slot`](worlds-and-blocks.md#put-items-back-into-a-container). Den kontrollerar och sätter varje plats för sig, så det kan hända att bara en del av ändringen går igenom.

## Kasta föremål med ett kommando {#dropping-items-from-a-command}

Med `world_write` kan ett vanligt spelarkommando köa ett enda kast åt den som kör kommandot. `drop_selected` använder `player_drop_slot` på den valda platsen i snabbfältet (0 till 8).

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_drops.{WHOLE_STACK, drop_selected}

pub fn drop_hand(ctx: RegionCtx, player: Player, request: i64) ! AbiError {
    try drop_selected(ctx, player, request, WHOLE_STACK)
}
```

Använd `drop_slot` eller `drop_equipment` för andra platser. Platserna 9 till 35 är resten av inventariet, 36 till 39 är fötter, ben, bröst och huvud, och 40 är den andra handen. `drop_stack` använder `player_drop_stack` för att kasta en stapel som pluginen anger utan att ta något ur inventariet. Det går inte att kasta bundna föremål eller lådor som innehåller dem.

Ett lyckat anrop lägger bara kastet i kö. Begäran förkastas om kommandot misslyckas, ger ett felsvar eller är okänt. Både `item_drop` och `entity_spawn` måste tillåta kastet. Om någon av dem nekar kastet eller om innehållet på källplatsen ändras tas inget ur inventariet. Detsamma gäller om spelaren har flyttat sig, bytt värld, spelläge eller vald plats, eller öppnat eller stängt en meny sedan anropet, även när samma kommando gjorde det. När kastet nekas ser spelaren att kommandot misslyckades och inget av dess svar, men kommandots andra ändringar står kvar. Ändrar du antalet som ska kastas påverkas bara hur många föremål som dyker upp i världen.

Prenumerera på `player_drop_result` i regionen med `events` och `world_write`. Använd `DropResult.read(e)` för att läsa `.reason`, `.slot`, `.removed`, `.emitted` och `.entity`. Orsaken är `Dropped`, `Denied`, `Changed` eller `Other("vanished")` om en hanterare av `item_drop` satte `spawns` till false: Stacken är borta från inventariet och inget föremål dök upp. Välj ett positivt tal för `request` så att du kan koppla resultatet till begäran. Om pluginen laddas om eller spelarens session avslutas kan resultatet utebli. Servern kan också hoppa över meddelandet när budgeten för händelser är slut. Ett nytt försök med samma tal kan leda till två kast.

## Menyer över vad som helst {#menus-over-anything}

Ett anrop i [serveromfånget](calling-the-host.md) kan öppna en meny över allt som har platser: en spelares inventarium eller enderkista, en kista i världen, eller platser som pluginen hittar på. Det är en vanlig meny, så klick flyttar föremål, spelare som öppnar samma delar den, och en `"container_open"`-hanterare kan stoppa den. `/bin` öppnar en kista som alla lägger saker i:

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

Den begär `commands`, `world_write` och `whole_world`. Det som ligger i den är borta när den sista spelaren stänger den. `"container_close"` har platserna, för en plugin som sparar dem.

| Anrop | Vad det gör |
| --- | --- |
| `menu_open`, `menu_close` | Öppnar en meny när anropet är klart, och stänger den som spelaren har. Ett städ, en arbetsbänk och andra menyer som fungerar av sig själva behöver inte vara över något, och en köpmans meny tar `offers`. |
| `menu_leave` | Stänger en meny utan att säga till klienten, som visar den tills nästa öppnas. Muspekaren stannar där den är. |
| `menu_info` | Menyn som en spelare har öppen. |
| `menu_set_title`, `menu_refresh` | Ändrar titeln, och skickar allt i menyn till spelaren igen. |
| `menu_property`, `menu_set_property` | Ett tal den visar, till exempel vad ett städ kostar. |
| `menu_set_offers` | Vad menyn hos en köpman som pluginen öppnade säljer. |
| `inventory_find`, `inventory_read` | Inventariet för allt som har ett, och alla dess platser i ett anrop. En behållare som samma anrop placerade går att fylla. |
| `container_revision` | Om en av pluginens behållare har ändrats sedan den tittade sist. |
| `player_select_slot` | Får en spelare att hålla en annan plats i snabbfältet. |
| `player_cooldown`, `player_set_cooldown` | Hur länge en spelare måste vänta innan ett föremål kan användas igen. |
| `item_upgrade` | Ett föremål sparat av en äldre version av spelet, så som den här sparar det. |
| `item_to_packet`, `item_from_packet` | Ett föremål så som ett paket till en klient har det, för plugins som själva skriver eller läser paket. |
| `tag_entries` | Vad som finns i en tagg, till exempel alla stockar. |

De här händelserna kommer innan något händer i en meny eller med ett föremål, och en hanterare kan stoppa det eller ändra det:

| Händelse | När |
| --- | --- |
| `"menu_drag"`, `"creative_slot"`, `"trade_select"` | En spelare drar över platser, lägger ett föremål på en plats i kreativt läge, eller väljer en köpmans erbjudande. |
| `"menu_result"` | Ett rutnät, ett städ, en slipsten eller ett smidesbord har gjort något. |
| `"container_closing"` | En meny är på väg att stängas med allt kvar i den. En hanterare som tar ut något behåller det. |
| `"inventory_close"`, `"swap_hands"` | En spelare stänger sitt eget inventarium, eller byter vad de har i händerna. |
| `"item_damage"`, `"item_break"`, `"item_mend"` | Ett föremål slits, går sönder eller lagas av erfarenhet. |
| `"item_move"`, `"hopper_pickup"` | En tratt, en utmatare eller en tillverkare flyttar ett föremål, eller en tratt tar upp ett från marken. |
| `"furnace_burn"`, `"furnace_start"`, `"furnace_smelt"`, `"furnace_extract"` | En ugn tänder sitt bränsle, börjar på ett föremål eller blir klar med det, eller en spelare tar det den gjorde. |
| `"brew_fuel"` | Ett brygdställ tar flampulver. |
| `"enchant_offers"`, `"enchant_item"` | Ett förtrollningsbord visar sina erbjudanden, eller en spelare tar ett av dem. |

## Recept medan servern körs {#recipes-while-the-server-runs}

[Register](registries.md) lägger till recept när en plugin laddas. Ett anrop i serveromfånget kan också ändra dem senare, och varje spelares receptbok följer med. De gäller tills servern stoppas eller datapaketen laddas om.

| Anrop | Vad det gör |
| --- | --- |
| `recipe_add`, `recipe_remove` | Lägger till ett recept, skrivet som i ett datapaket, eller tar bort vilket som helst. |
| `recipe_reset` | Tillbaka till datapaketens egna. |
| `brew_mix_add`, `brew_mix_remove`, `brew_mix_reset` | Lägger till en blandning för bryggställ, tar bort en, eller tar bort alla. En blandning kan fråga pluginet om varje stapel, med händelsen `brew_mix`. |
| `recipe_names`, `recipe_read` | Alla recepts ID:n, och ett av dem. |
| `recipe_match` | Vad ett rutnät med föremål ger. |
| `recipe_book_read`, `recipe_book_change` | Recepten som en spelare kan. |

## Ge ett helt paket {#giving-a-whole-kit}

`player_grant_items(player, sequence, items)` ger en spelare flera stackar, eller inga om inte alla får plats. Det fungerar bara i ett kommando som spelaren kör i sin egen region (`denied` någon annanstans) och kräver `world_write`.

- `items` är en NBT-lista med 1 till 36 stackar, högst 262 144 byte. De hamnar i snabbfältet och de 27 platserna ovanför det, och ingenting hamnar på marken. När de inte får plats misslyckas det med `denied`, även i kreativt läge.
- `sequence` är ett mer än numret som `player_grant_sequence(player)` ger, som börjar på 0. Ett annat nummer misslyckas med `conflict`, så ett kommando som körs om kan inte ge ett paket två gånger. Att ge ett paket i ett anrop som redan har ändrat inventariet misslyckas på samma sätt.
- Föremålen kommer efter att kommandot har lyckats, och bara om spelarens inventarium, position och valda plats är som de var. Kontrollera därför i ett senare kommando att numret har ökat innan du antecknar att paketet är uthämtat.
- Numren är pluginens egna för varje spelare, och börjar om när spelaren återansluter eller servern startar om.

Referens: [inventory](api/inventory.md).
