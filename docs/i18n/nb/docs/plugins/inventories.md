---
title: Inventar
description: Les og endre spillernes inventar, lag egne items og bestem hva de gjør, og åpne beholdere som ikke er knyttet til en blokk.
---

# Inventar

En plugin henter spillerens inventar med `player_inventory` og leser og skriver én plass om gangen. Stabler med items sendes gjennom ABI-et som NBT på samme måte som vanilla lagrer dem. Det er en compound med `id`, `count` og eventuelt `components`. En tom plass er en tom bytesekvens. En [live-instans](live-instance.md#menus) kan åpne menyer der den selv holder styr på plassene, også for klienter med en mod.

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

En behandler for tilpassede spillmeldinger kan bruke `crafting_transfer` for å legge hele sett i spillerens åpne arbeidsbenk. Serveren bruker spillerens egne gjenstander, oppdaterer inventar og ruter sammen og kan rapportere om flyttingen ble utført.

## Spillerens inventar {#player-inventories}

Inventaret har 41 plasser. 0 til 8 er hotbaren, 9 til 35 er resten av hovedinventaret, 36 til 39 er føtter, bein, bryst og hode, og 40 er den andre hånden. Handlet fra `player_inventory` er gyldig ut kallet. Endringer legges i kø og utføres i rekkefølge når håndtereren returnerer. Senere lesinger i samme kall ser dem med en gang.

| Kall | Resultat | Mulige feil |
| --- | --- | --- |
| `player_inventory(player)` | Spillerens inventar. | `out_of_region`, `stale_handle`. |
| `inventory_size(inventory)` | Antall plasser, 41. | `stale_handle` for et handle fra et annet kall eller en spiller som har logget ut. `out_of_region`. `conflict` for en [forkastet menyredigering](#virtual-containers). |
| `inventory_get(inventory, slot)` | Stabelen på plassen som NBT, eller en tom bytesekvens hvis plassen er tom. | `bad_argument` for en plass etter 40. `stale_handle`, `out_of_region`. `conflict` som i `inventory_size`. |
| `inventory_set(inventory, slot, item)` | Legger en stabel på plassen eller tømmer den ved en tom bytesekvens. Krever `world_write`. | `bad_argument` for en plass etter 40, en stabel uten `id` som streng eller komponenter som ikke passer med kodekene. `bad_layout` hvis `item` ikke er NBT. `conflict` etter `player_drop_slot`, `player_drop_stack`, `player_grant_items` eller `player_item_transaction` i samme kall. `stale_handle`, `out_of_region`. |

Disse kallene virker også på andre inventarer. Inventaret en håndterer for `"container_open"` får, kan endres. De fra `"inventory_click"`, `"virtual_menu"` og `"container_close"` er skrivebeskyttet, så `inventory_set` gir `denied`. En [virtuell beholder](#virtual-containers) kan brukes så lenge kallet som åpnet den, kjører. Alle disse har egne størrelser, så sjekk med `inventory_size`. Øyeblikksbildene for `reserved_loot` er skrivebeskyttet.

## Gjenoppretting av inventar {#inventory-recovery}

API 1.192 krever [uttrykkelig tillatelse](capabilities-and-budgets.md#capabilities) til `recovery_read` for alle disse kallene. Sjekk `available(ctx)` i `calcite.recovery`. Send `Recovery.capabilities()` for å lese grenser og rettigheter. Forespørselsnummeret fra `recovery_query` eller `recovery_apply` tilhører denne pluginen. Hent svaret med `recovery_result` i en senere tick. SDK-et leser det uforanderlige svaret i sider på opptil 1 MiB. `none` betyr at svaret ikke er klart ennå.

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

Bruk `inspect` med spillerens UUID. Kall `select_slot` først når en administrator har godkjent det og svaret er `ok`. Ta vare på det opprinnelige øyeblikksbildet for sammenligning. Det inneholder 41 plasser, de 27 plassene i enderkisten, valgt plass og nøyaktige erfaringsverdier. Tomme plasser er tomme sammensetninger. Lukk menyen først og tøm markøren og håndverksrutenettet. Hent et nytt bilde etter konflikt, ny tilkobling, gjenoppståelse eller verdensbytte. Et bilde kan være på opptil 4 MiB. En spillertransaksjon må få plass i 256 KiB.

Skriving krever også `recovery_write`, `world_write` og `action_audit`. Kompensasjon krever både `compensation` og `recovery_compensate`. Lagre forespørselen uendret med et nytt, stigende operasjonsnummer. Forespørselsnummeret bekrefter bare at forespørselen er lagt i kø. Hvis svaret går tapt, sjekk `Recovery.receipt(Target.Player(uuid), operation)` før et nytt forsøk. Et ukjent utfall er fortsatt uavklart. Bruk `Recovery.undo` med et nytt nummer og det nøyaktige bekreftede resultatet. Et `unavailable`-svar med `busy`, `prior_save` eller `backpressure` har ikke endret noe, så send den samme forespørselen på nytt litt senere. Serveren beholder alle numre for godt, men gir slipp på detaljene i gamle resultater når den trenger plassen. `expired` betyr at forespørselen er ferdig og aldri utføres igjen, så lagre resultatene du trenger.

Lagre forespørselen varig i programtillegget når du skal kompensere en frakoblet spiller. `Recovery.grant_on_join` krever det siste bekreftede øyeblikksbildet fra da spilleren var pålogget, uten ventende endringer, og sammenhengende registrering. Køen ligger i minnet. Ved `queued` eller `pending` må du sjekke kvitteringen etter innlogging. Hvis serveren er opptatt med å lagre når spilleren kobler til, venter tildelingen til neste gang.

Hvert programtillegg kan bruke det siste gyldige øyeblikksbildet for hver av de 2048 spillerne det sist sjekket. Etter et hull i loggen eller når bildet er fjernet, betyr `unavailable` med `checkpoint` at du må hente et nytt bilde mens den aktuelle spilleren er på nett.

### Lese inventarhistorikken {#reading-inventory-history}

Kall `begin_history` én gang. Både `recovery_watch` og `Recovery.history()` krever `recovery_read`, `recovery_history` og `action_audit`.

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

I en senere tick lagrer du et øyeblikksbilde uten ventende endringer og tilhørende `cursor` for hver autentiserte spiller du følger. Kall `read_history(ctx, none)` og bruk forespørselsnummeret til å sjekke om svaret er klart. Les svarene `ok` og `gap` med `reply.history()`.

Spill av radene etter markøren til hver enkelt spiller. I `inventory_change` viser `changes` verdiene `before` og `after` for bekreftede endringer, inkludert erfaringspoeng. Hold flere skrivinger til samme plass i én tick atskilt. Bruk `transaction` til å knytte sammen kjente overføringer.

`counterparts` viser de andre plassene i overføringen. Når bare beholderen er endret, beholder `inventory_peer` spillerens revisjonsnummer og `changes` er tom. Finn `inventory_drop` med samme `transaction` for å lese `item_uuid` for den slupne gjenstanden. I `editors` viser `editor` hvilken plugin som endret en godkjent handling. `actor` viser fortsatt spilleren.

- Ved `inventory_gap` eller hvis `row.needs_baseline` er sann, stopper du avspillingen for denne UUID-en til pluginen din har lagret et nytt øyeblikksbilde. Kontroller at `history_epoch` og `gap_id` i de neste radene stemmer med bildet.
- Hvis `page.missed` er ulik null eller `page.epoch` endres, må du ta nye øyeblikksbilder av alle spillerne du følger, selv om siden er tom. Øyeblikksbilder kan ikke gjenskape manglende rader.

Med null som startverdi fortsetter du der pluginen sist bekreftet mottak. Fjern duplikater ved hjelp av `row.id`. Lagre hele siden og alle nødvendige øyeblikksbilder før du sender `some(page.through)` i neste kall.

En registrert død alene viser ikke hva som fortsatt mangler. Bare `committed` bekrefter at spillerdataene ble endret. Ved `uncertain` bør du sjekke den opprinnelige kvitteringen og vente med å dele ut mer.

Les alle sidene i `Recovery.lineage` for denne verdenen og dette dødsfallet. Etter gjenoppstandelsen kan tapet av en ødelagt gjenstand først bekreftes når en full lagring med `save-all flush` har lyktes. Automatisk lagring og `save-all` alene er ikke nok. Ved sammenhengende sporing bruker du `Recovery.claim` én gang per opprinnelig plass med de samme komponentene og nøyaktig det positive antallet i `eligible`. Stopp ved hull i historikken eller skifte av epoke. Gjenstander fra programtillegg, beholdere og stabler som kan inneholde andre gjenstander, blir stående i historikken. At de forsvinner, er ikke nok til å gjenopprette dem. Serveren husker et begrenset antall dødsfall i hver verden, så gjør krav på gjenstandene snart. Et eldre dødsfall gir `gap`, og en rad med `forgotten` betyr at ikke mer av det kan godskrives.

For belønninger som kommer straks en skapning dør, kobler du `entity_death.event_id` til `entity_death_result.death_event` i samme epoke. Bare `recorded` bekrefter hvilke belønninger som ble lagt til eller avvist, og hvilke erfaringskuler som ble slått sammen. Manglende resultater og `unknown` bekrefter ingenting. Gi aldri ut gjenstander på grunnlag av disse radene.

## Egendefinerte items {#custom-items}

Registrer typen ved innlasting, med rettigheten `registries`. Både native og Wasm bruker samme SDK. Serveren lagrer `smith:charm`. En vanilla-klient ser en smaragd med mindre en resource pack har den egne modellen. Bruk `creative: false` når bare serveren skal dele ut itemet.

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

Send gjeldende plass fra `inventory_get` til `spend` i samme regionkall. Kall bare `inventory_set` ved `some`. `build` kontrollerer hele stabelen uten å endre beholdningen. Ikke skriv tilbake en kopi fra et tidligere kall.

`change` leser endringen og `component` den gjeldende verdien. `unset` skjuler en standardverdi, `reset` gjenoppretter den, og `copy_component` kopierer én beregnet verdi. Bruk `set` for lagrede komponenter som kodeken godtar. Reglene i `Tool` avgjør fart og utbytte hver for seg i rekkefølge. `modifier` erstatter ett par av attributt og ID. `on_consume` legger til en effekt.

Fra API 1.142 gir `components(ctx)` ([`item_defaults`](api/inventory.md#item_defaults)) alle gjeldende verdier, også de arvede. `item_defaults` returnerer `wrong_phase` i `on_load` både første gang pluginen lastes inn og når den lastes inn på nytt. `changed_keys()` viser bare endringer, inkludert fjerninger. `overridden` sjekker om verdien avviker fra standarden.

`with_changes` kopierer valgte endringer til en ny stabel og kontrollerer hele resultatet. Filteret får fullstendige ID-er. Velger du `minecraft:enchantments` eller `minecraft:stored_enchantments`, kopieres også de inaktive fortryllelsene for den aktuelle komponenten. `matches_without` ser bort fra komponentene i listen og fra antallet hvis siste argument er `true`. Hvis listen inneholder en ukjent komponent, returnerer `matches_without` feilen `not_found`. Gjenstandstype og inaktive fortryllelser teller alltid.

`parry` setter vanlig maksimal rekkevidde til fire blokker og halverer skaden fra treff som oppfyller vilkårene når spilleren blokkerer. En gjenstand uten `attack_range` bruker spillerens `entity_interaction_range`. Etter `parry` bruker den verdiene i komponenten, med en margin på 0.3 rundt entiteten og en rekkevidde på 5 i kreativ modus. `read` tar med arvede verdier og returnerer `none` hvis komponenten mangler. `set` erstatter bare den komponenten. Alle reglene i `damage_reductions` som passer, brukes i rekkefølge. En tom liste blokkerer ingen skade. Bruk et `RegistrySet` med `REGISTRY_DAMAGE_TYPE` for `types` eller `bypassed_by`, `BlockingWear` for slitasje på gjenstanden og `SoundEvent` for lyder.

`put_data` og `put_tag` lagrer `custom_data` med navnerom som klienten kan se. Ikke stol på disse verdiene for ladninger eller eierskap. Andre plugins på serveren kan lese private komponenter. Klienten får dem ikke.

Bind en stabel med `edit.bind_to(ctx, owner)`, der `owner` er spillerens UUID. Les bindingen med `edit.bound_to(ctx)` eller fjern den med `edit.unbind(ctx)`. Lagre den endrede stabelen. UUID-en er synlig i `minecraft:custom_data` under `calcite:soulbound`. Eldre servere uten støtte behandler den som vanlige data.

Eieren kan flytte og utstyre seg med gjenstanden, men kan ikke kaste den eller legge den i en kiste. En bundet blokk kan ikke plasseres. En bundet båt, gruvevogn, et rustningsstativ eller maleri kan det, og blir en vanlig gjenstand når det ødelegges. Eieren beholder den ved død, selv med forsvinningsforbannelsen. Begrensningen gjelder også poser og bokser som inneholder den. Trakter kan ikke flytte den. Den kan fortsatt bli slitt eller brukt opp. Operatører og programtillegg med skrivetilgang kan erstatte eller fjerne den.

### Verktøytips og modelldata {#tooltips-and-model-data}

Eksempelet skjuler fortryllelsene i verktøytipset og erstatter `strings` med en liste som bare inneholder `reward`. Ressurspakken må bruke verdien for at itemet skal se annerledes ut. `mark_reward` returnerer en egen stabel uten å endre beholdningen.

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

Kall `item.current_tooltip(ctx)` og bruk `.hides(name)` på resultatet for å sjekke om en komponent står på listen over skjulte komponenter, uavhengig av `hide_tooltip`. Du kan ikke legge samme komponent i både `hide` og `show`, selv om du bruker ulike navn som `enchantments` og `minecraft:enchantments`.

`hide_groups` og `show_groups` tar verdier fra `TooltipGroup` og kan stå i samme endring som navn. `TooltipGroup.Details` er det gjenstanden inneholder: 17 komponenter, blant annet `potion_contents`, `banner_patterns`, `map_id` og `written_book_content`. Den utelater `jukebox_playable`, `ominous_bottle_amplifier` og `suspicious_stew_effects`, som du kan skjule ved navn. Hver av de andre gruppene er én komponent, og `components()` lister opp ID-ene. Vil du vise én linje fra en skjult gruppe igjen, oppgir du navnet i `show` i en senere endring. `hides_group(group)` og `hidden_groups()` teller bare en gruppe når hele gruppen er skjult.

Hvis en endring nevner en ukjent komponent eller ber om å både skjule og vise den samme, forblir gjenstanden som den var. Viser du noe gjenstanden skjuler som standard, lagres endringen på stabelen. `item.reset("tooltip_display")` går tilbake til standarden. En skjult linje forsvinner bare fra verktøytipset. Klienten får fortsatt komponenten, så legg hemmelige data i en privat komponent.

`item.current_model_data(ctx)` leser modelldataene som gjelder. Bare listene du oppgir, blir erstattet. Bruk `[]` for å tømme én kanal. De andre kanalene beholder verdiene i samme rekkefølge. Oppgi nye farger som 24-biters RGB. Hvis ingen verdier endres, beholder manglende, fjernede og arvede komponenter sin opprinnelige tilstand.

### Navn, sjeldenhet og lore {#names-rarity-and-lore}

`calcite.item_names` gir navnet spillerne ser. Eksempelet sender navnet på en stabel i hakeparenteser, med verktøytipset når pekeren holdes over.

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

`text()` er det egendefinerte navnet, ellers tittelen på en signert bok, ellers gjenstandens eget navn. For eliksirer, piler med effekt, spillerhoder, kompasser med `lodestone_tracker` og fargede skjold avhenger det av hva som ligger på stabelen. En gjenstand fra en plugin går etter sitt `item_name`, eller etter ID-en hvis den ikke har noe. Hvis `base` er en av disse, kan klienten vise et annet navn, fordi den går etter det som ligger på stabelen.

`styled()` legger til fargen for sjeldenheten, og kursiv for et egendefinert navn. `hover` er bare verktøytipset, til din egen tekst. Det utelater komponenter fra plugins og inaktive fortryllelser, også fra stabler inni gjenstanden. `custom_data` blir med, siden klienten uansett får det sammen med gjenstanden.

Hver klient viser oversatte navn på sitt eget språk. `translation_key()` gir nøkkelen til gjenstandens eget navn. For engelsk tekst, for eksempel i en logg, kaller du `ctx.text_plain(to_bytes(name.text()))`. I likhet med `components` krever `ItemName.read` API 1.142 og returnerer `wrong_phase` i `on_load`.

`Rarity.read(ctx, item)` gir den lagrede sjeldenheten, og `Rarity.Epic.set(mut item)` endrer den. `name.rarity` regner også med fortryllelser, slik fargen på navnet gjør, men ikke inaktive.

Egendefinerte navn og lore står i kursiv med mindre teksten sier noe annet. `upright(ctx, text)` gjør en `Text` om til en tagg uten kursiv, til `item.set("custom_name", tag)` eller `item.lore_line`. `shown_lore(ctx, item)` gir loren med fargen og kursiven fra verktøytipset.

### Kompostering, spawnegg og lær {#composting-spawn-eggs-and-leather}

`calcite.item_info` svarer på hva spillet vet om en gjenstand. Dette eksemplet sier hvor godt en stabel egner seg til kompost.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_info.{compost_chance}
import calcite.items.{edit_item}

pub fn compost_note(ctx: RegionCtx, stack: List<u8>) -> String ! AbiError {
    let chance = try compost_chance(ctx, try edit_item(ctx, stack)) else return String("Doesn't compost")
    return "Adds a layer {i32.saturate(chance * 100.0 + 0.5)}% of the time"
}
```

`compost_chance(ctx, item, level)` er sjansen, fra 0 til 1, for at én gjenstand legger et lag til en kompostbinge med `level` lag. `none` betyr at kompostbinger ikke tar gjenstanden, og 0 at de tar den uten noen gang å få et lag til. Utelat `level` for å spørre om en kompostbinge med ett lag: I vanilla får en tom alltid det første. Fra 7 lag er sjansen 0.

Sjansen følger komponenten `compostable` på stabelen og de innlastede datapakkene, også etter `/reload`. Kallet feiler med `unsupported` hvis en datapakke lar den avhenge av mer enn kompostbingen, for eksempel en poengsum. Det krever API 1.176. Kall [`item_compost_chance`](api/inventory.md#item_compost_chance) for å sende inn en egen blokktilstand.

`spawn_egg(ctx, "minecraft:pig")` gir ID-en til spawnegget for en mob, eller `none` hvis den ikke har noe. Egget til en plugin finnes via ID-en, `brutes:brute_spawn_egg` for `brutes:brute`, og må spawne den moben som standard. `spawned_type(ctx, item)` leser hva en stabel spawner.

`shown_color(ctx, item)` gir fargen på en farget gjenstand som RGB. Lærrustning fra vanilla uten farge gir `LEATHER_COLOR`, og alle andre gjenstander uten farge gir `none`.

### Lore per spiller {#lore-per-viewer}

`player_item_lore(player, rows)` viser én spiller en annen lore på items uten å endre selve itemene. I SDK-et fyller du en `ViewerLore` med `put(ctx, key, lines)` og sender den med `send` fra spillerens region. Hver sending erstatter alt pluginen har vist spilleren fra før, og en tom sending fjerner alt. Loren vises til spilleren kobler fra eller pluginen lastes inn på nytt.

`key` er stien til et av pluginens egne items, for eksempel `charm`. Vil du gi en linje til en annen stabel, setter du en nøkkel på den med `viewer_key`. Andre klienter kan se nøkkelen, så bruk den bare til visning. En nøkkel uten linjer skjuler loren til itemet. Spillere i creative ser den lagrede loren.

Kallet gir `denied` for en nøkkel i et annet navnerom, og `bad_argument` ved mer enn 32 nøkler, 16 linjer per nøkkel, 256 byte per linje eller 8 192 byte til sammen.

### Gjenstander som tekst {#items-as-text}

`calcite.item_text` skriver en gjenstand slik kommandoer gjør, så du kan ha den i en konfigurasjonsfil eller vise en administrator hva som ligger på den.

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

Teksten har hele ID-en og stabelens egne endringer, uten antallet og gjenstandens standardverdier. I motsetning til `hover` har den med komponenter fra plugins, også private, så ikke vis den til spillere som ikke skal se dem.

`parse_item` leser det samme som `/give`, for eksempel `iron_sword[damage=5,!tool]`, og kontrollerer den ferdige stabelen. Den returnerer `not_found` for en ukjent gjenstand og `bad_argument` for alt annet den ikke kan lese. `format_item` returnerer `unsupported` hvis teksten ikke kunne ha gitt samme stabel tilbake. Det skjer med inaktive fortryllelser, NaN i dataene eller mer enn 64 KiB med endringer.

### Mat, drikke og utstyr {#food-drinks-and-equipment}

`calcite.consumables` bestemmer hva som skjer når en gjenstand brukes opp. `tonic` lager en drikk som tar et halvt sekund å drikke. Den kurerer gift, gir deretter økt fart halvparten av gangene og starter en nedkjøling på ti sekunder.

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

En gjenstand uten `Consumable` kan verken spises eller drikkes. `Food` bestemmer hvor mye den metter. Uten `can_always_eat` kan spillere som ikke er sultne, bare bruke den i kreativ modus. Alt i `effects` skjer i rekkefølge til slutt. `Apply` gir alle dosene eller ingen med én enkelt trekning, og de andre er `Remove`, `ClearAll`, `Teleport` og `PlaySound`. Uten `sound` lager bruken ingen lyd.

`Equippable` i `calcite.equipment` er hele komponenten `equippable`: plassen, lydene, `asset_id`, hvem som kan ha på seg gjenstanden, og om utskytere og sakser virker på den.

`read` og `set` virker som for `AttackRange`. `item.food`, `item.cooldown` og `item.equip` er kortere måter å sette de vanligste feltene på. For standardverdiene til en egen gjenstand setter du `as_tag()` inn i `components`. `Consumable.read` returnerer `unsupported` for en effekt med `hidden_effect`, fordi den ikke kan bevares. Les en slik stabel med `item.component`.

### Evner på items {#item-abilities}

`calcite.item_abilities` gjør et klikk med et item om til én handling. Bruk `@on` til å abonnere på hendelsene som skal utløse evnen: `"player_use_item"` (høyreklikk), `"player_interact_block"`, `"player_interact_entity"` eller `"player_swing"`. `ability_input(ctx, e)` leser hendelsen og gir `none` når hånden er tom, eller når en annen håndterer allerede har tatt klikket. `claim(ctx, rule)` sjekker itemet, hånden og om spilleren sniker, ser på plassen en gang til og merker klikket som håndtert. Kall den derfor før du gjør noe annet.

Les klikket ved `player_interact_block` med `BlockClick.read(e)` fra `calcite.item_abilities`. Kall `set_block(ctx, false)` for å hoppe over handlingen til blokken og la gjenstanden prøve, for eksempel for å plassere en blokk inntil en tønne. Med `set_item(ctx, false)` kan hovedhånden fortsatt utføre den vanlige handlingen, som å åpne tønnen, uten at blokken tar gjenstanden eller gjenstanden blir plassert.

Med gjenstanden slått av utfører blokken standardhandlingen for hovedhånden bare når den opprinnelige stabelen normalt ville gitt `TRY_WITH_EMPTY_HAND`. En ny blomst lar en full potte være i fred. En pinne utløser ikke et ladet gjenoppståelsesanker med glødestein i den andre hånden. Hvis et lys kunne ha blitt satt på en kake, blir verken lyset satt ned eller kaken spist.

Selv om blokken er slått av, mottar den aktive instansen fortsatt klikket og kan åpne sin egen meny. På eldre tjenere bruker `BlockClick.read` verdien `true` for hvert valg som mangler.

Begge valgene starter som `true` for hver hånd. En senere behandler kan endre dem. De vanlige kontrollene for sniking, tillatelser og nedkjøling gjelder fortsatt. Avbryting stopper begge handlingene. En egen forespørsel om `player_use_item` får en egen avgjørelse.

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

- `cooldown_ticks` (0 til 72 000) viser ventetiden på itemet som i vanilla, og virker bare med `"player_use_item"`. Å ta hånd om et sving beholder animasjonen. Bruk `Event.cancel` for å skjule den for andre spillere. Angrepet behandles separat.
- For å bruke en ladning når nedkjølingen starter, sett `after_use: some(try item.build(ctx))` i `Ability`-regelen du sender til `claim` i `player_use_item`. Det foreslår en endring. La plassen være urørt til hendelsen er ferdig. Bruk `after_use: some([])` for å tømme hånden. Utelat argumentet for å beholde gjenstanden.
- Et klikk på en blokk kan også sende en bruk av itemet. Med en `AbilityGate` for hver spiller kjører en evne høyst én gang per tick.
- Kjenn igjen itemet på ID-en eller en privat komponent, aldri på navnet eller loren. De kan en spiller kopiere.

Andre moduler tar seg av resten:

| Modul | Brukes til |
| --- | --- |
| `calcite.item_cooldowns` | Ventetider og ladninger som pluginen holder styr på selv. Items eller utløsere kan dele dem med `group`. `Cooldowns.claim(tick, rule)` bruker en ladning og svarer om det var noen igjen, og `read` svarer hvor mange som er igjen. Én tabell per spiller med 64 grupper i hver. Den lagres ikke og vises ikke i klienten. |
| `calcite.item_triggers` | `first_trigger(ctx, e, rules)` gir indeksen til den første regelen som passer med en hendelse, ut fra item, hånd, blokk, verden, tillatelse og så videre. Den kjører ingenting. |
| `calcite.item_instances` | Unike items. Hvert item får et serienummer og et revisjonsnummer i private komponenter og en lagret post. En kopi av en gammel revisjon avvises. Skal bare kalles fra den globale instansen. Øverst i modulen står det hvordan du leverer et item trygt. |
| `calcite.item_models` | For et byggeverktøy. Lager itemdefinisjonene, modellene, teksturene og utstyrsfilene til en resource pack (`ModelPack`). De legges i pluginens mappe før den pakkes. |

### Sjekk bildefilene før du pakker {#check-image-files-before-packing}

`TextureAsset.new` knytter en ID til en PNG-fil. `identifier()` gir ID-en, `texture_path()` gir ressursnøkkelen og `file()` gir stien fra roten av programtillegget. `TextureAsset.from_file` finner ID-en for en vanlig sti. En egen nøkkel som andre argument beskriver hvor klienten allerede leter etter bildet. Den endrer ikke hvor klienten leter.

En eksplisitt sti må angi en PNG-fil under `textures/`, for eksempel `smith:textures/entity/ash.png`. Bruk `none` for animasjon på dyreskinn og utstyr som bæres. Animasjonsdata gjelder bilder i et teksturatlas, som blokk- og gjenstandsteksturer.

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

`SkinVariant.textures()` viser hvert bilde én gang, med voksne dyr først. `EquipmentLayers.textures()` følger tegnerekkefølgen. To kroppsdeler kan bruke samme ID med ulike filer. `missing_textures` viser hver fil som mangler i dette navnerommet, én gang. Sett `include_external` til `true` for å ta med andre navnerom. Sjekken ser bare filene som er lagt til i dette bygget.

### Settbonuser og stats {#equipment-sets-and-stats}

`calcite.equipment` leser hva en spiller har på seg i en håndterer for `"player_equipment_changed"`. `set_count(e, pieces)` teller hvor mange deler av et sett spilleren har på seg. `Bonuses` samler opptil åtte effekter og sender dem med [`player_equipment_effects`](players.md#gear-bonuses). `calcite.item_stats` legger sammen et tall pluginen har funnet på selv, for eksempel sjansen for kritiske treff, for alt spilleren har på seg. Pluginen bestemmer hva tallet gjør.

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

### Fyrverkeristjerner og raketter {#firework-stars-and-rockets}

`copy_star` legger effekten fra en stjerne sist i listen over effekter på en rakett. Begge plassene forblir uendret. Hvis en av komponentene mangler eller er skjult, returnerer funksjonen `none`.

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

Lag en stjerne med `FireworkExplosion` og en `FireworkShape`. Listene `colors` og `fade_colors` beholder heltall med fortegn, gjentakelser og rekkefølge. Sett `has_trail` og `has_twinkle` uavhengig av hverandre. En rakett kan ha opptil 256 effekter. Innstillingen `flight_duration` går fra 0 til 255. En vanlig rakett arver 1. En tom `Fireworks`-komponent bruker 0.

## Lagre plassene i en beholder {#saving-container-slots}

Send `Items`-listen fra én blokkenhet til `ItemSlots.read_items`. Kodeken gjør numeriske plassnumre om til heltall. Hvis `Slot` mangler, brukes 0. Bare de 8 laveste bitene teller, så `-1b` betyr plass 255. For `minecraft:container` krever `ItemSlots.read_container` et tall i `slot` og et nøstet `item`. Oppgi kapasiteten (0–256) hver gang for å beholde tomme plasser på slutten. Begge leserne avviser ugyldige oppføringer, duplikater og indekser utenfor området. Hele listen må overholde grensene på 2 MiB for gjenstandens NBT.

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

Begynn med `ItemSlots.empty(size)` eller en lagret liste. `get(slot)` gir en kopi eller `none`. Begge leserne beholder det lagrede antallet hvis det er mellom 1 og 99, selv når gjenstandstypen nå har en lavere stabelgrense. Kontroller stabelen med `build(ctx)` før du skriver den. `set(ctx, slot, stack)` sjekker den nye stabelen først. Send `none` for å tømme plassen. `items(ctx)` og `container(ctx)` kontrollerer hver stabel og gir bare de opptatte plassene i nummerrekkefølge, uten å skrive til inventaret.

`edit.with_type(ctx, "iron_pickaxe")` lager en kontrollert kopi med samme antall, uttrykkelig angitte verdier og markeringer for fjerning. Andre komponenter arver standardverdiene fra den nye typen. Originalen forblir uendret selv om antallet overskrider den nye grensen.

### Gjenstander i dine egne data {#items-in-your-own-data}

`calcite.item_records` gjør stabler om til byte for en lagret post eller en fil, og tilbake igjen. `save_items(ctx, items)` tar opptil 256 plasser, med `none` for tomme. `load_items(ctx, bytes)` gir tilbake den samme listen, med rekkefølge, lengde og tomme plasser. `save_item` og `load_item` gjør det samme med én stabel. De beholder alle komponenter, også private, det som ligger i beholdere, og antall fra 1 til 99. Det gjelder også et antall over gjenstandens grense. `build(ctx)` avviser det, så del stabelen før du legger den på en plass.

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

Hvert kall virker for alle stablene eller mislykkes, så du får aldri bare en del av en liste. Lagring mislykkes med `bad_argument` hvis en stabel er ugyldig, eller hvis posten ville blitt større enn 2 MiB eller hatt over 64 nøstede beholdere. `data_write` tar poster på opptil 1 MiB. Lasting mislykkes med `bad_layout` hvis bytene ikke er én NBT-tagg, `not_found` for en gjenstand som ikke er registrert, for eksempel fra en plugin som mangler, og `bad_argument` for alt annet som er galt med posten. Behold den hvis lastingen mislykkes. Begge deler mislykkes med `wrong_phase` før verdenen har fått registrene sine, som i `on_load`.

En post oppgir spillversjonen som lagret den, og å laste den i en annen mislykkes med `unsupported`. Etter en oppdatering kan du sende `any_version: true` for å prøve likevel. Ingenting blir konvertert, så en stabel der formatet er endret, kan mislykkes eller bli annerledes. En post med felter som en senere versjon av SDK-en har lagt til, mislykkes alltid med `unsupported`. Kontroller resultatet før du erstatter posten.

## Lag stabler uten SDK-et {#building-stacks-without-the-sdk}

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `item_make(item, count, components)` | Lager en stabel med `count` eksemplarer av `item`, som er registeroppføringen for et item. `components` er en compound med endringer i datakomponenter, slik de står i stabelens `components`. Sett `!` foran en ID for å fjerne komponenten, eller bruk en tom bytesekvens hvis ingenting skal endres. Returnerer stabelen som NBT i formatet `inventory_set` tar imot. Stabelen kontrolleres som når vanilla lager en stabel fra et item-argument i en kommando. Hver komponent sjekkes mot kodeken sin, og antallet må være fra 1 til maksimal stabelstørrelse for itemet. | `bad_handle` når oppføringen ikke er et item. `bad_argument` for luft, et antall utenfor grensene, en ukjent komponenttype, en verdi kodeken avviser, en pluginkomponent som sendes uten å lagres, `custom_data` som setter `"calcite:item"`, en stabel med mer enn 2 MiB NBT eller `components` som ikke er en compound. `bad_layout` hvis `components` ikke er NBT. `wrong_phase` før verdenen har fått registrene sine, som i `on_load`. |
| `item_component(stack, component)` | Henter én datakomponent fra stabelen som NBT ut fra komponenttypens registeroppføring. Du får stabelens egen verdi hvis den finnes, ellers standardverdien til itemet. Hvis begge mangler eller stabelen er tom, får du en tom bytesekvens. | `bad_handle` for en oppføring som ikke er en komponenttype. `bad_argument` hvis stabelen ikke kan leses som en stabel. `bad_layout` hvis `stack` ikke er NBT. `wrong_phase` før verdenen har fått registrene sine. |
| `item_potion(stack)` | Leser eliksirinnholdet i en stabel, grunneffektene før bruk og fargen som vises. Ingen effekter påføres. En sammensatt NBT-verdi med lagret `contents`, listen `base_effects` og 32-bits heltallet `color`. Tom bytefølge når komponenten mangler eller stabelen er tom. | `bad_argument`, `bad_layout`, `wrong_phase` |
| `item_crafting_remainder(item)` | Returnerer itemet som vanligvis blir igjen i arbeidsruten når én enhet av ingrediensen brukes opp. Det blir igjen ett, med standardkomponentene sine. | `not_found` hvis ingenting blir igjen eller hvis itemet som blir igjen er utilgjengelig. `bad_handle` hvis oppføringen er ugyldig, itemet er tatt ut av bruk eller oppføringen tilhører et annet register. `wrong_phase` under innlasting eller før itemregistrene er klare. |

En vannbøtte etterlater en tom bøtte. For egne items kan du sette `ItemType.crafting_remainder` til for eksempel `some(String("minecraft:bowl"))` før registrering. Oppskriften kan selv bestemme hva som blir igjen, som når en bok kopieres. Komponenten `minecraft:use_remainder` gjelder når et item brukes.
| `item_parse(text)` | Et item skrevet som i en kommando, for eksempel `minecraft:stick[max_stack_size=5]`, som en NBT-compound: `item`, en stabel med ett item, og `read`, hvor mange UTF-16-enheter av teksten det tar opp. Det som kommer etter itemet, blir ikke lest. For en tekst som ikke er et item, får du bare `error`, som sier på engelsk hva som er galt. | `bad_argument` for en tekst som er for lang. `wrong_phase` før verdenen har fått registrene sine. |

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

Hold grunneffektene atskilt når du redigerer en eliksir eller en pil med effekt. I listen over egne effekter ville de gitt dobbel dose. `effects()` viser begge gruppene i rekkefølge før varigheten justeres.

```calx
import calcite.potions.{potion_of}

if let info = try potion_of(ctx, stack) {
    var contents = info.contents.copy()
    contents.custom_color = some(0x3366cc)
    try contents.apply(mut edit)
}
```

## Gjeldende meny {#the-current-menu}

I et område- eller serverkall med tilgang til inventaret leser `current_menu` de bekreftede øvre plassene i `slots` og stabelen på pekeren i `carried`. Tomme plasser beholder posisjonen. Når ingen beholder er åpen, har `inventory` resultatet på plass 0 og ingrediensene på plass 1 til 4. Bruk `item` for å redigere en separat kopi. Ventende endringer vises når de er bekreftet. SDK-et kaller `player_menu_view` én gang per øyeblikksbilde.

`menu` inneholder menyens ID. Inventaret til et ridedyr bruker `mount`, og spillerens eget håndverksfelt bruker `inventory`. For en automatisk arbeidsbenk inneholder `slots` bare de ni plassene for ingredienser. Resultatet er utelatt.

```calx
import calcite.menu_view.{MenuDetails, current_menu}

let screen = try current_menu(ctx, player)
if let MenuDetails.Choices(rows) = screen.details {
    if let id = rows.choice() { try ctx.log(LOG_LEVEL_INFO, id) }
}
```

`Choices` viser oppskriftene til steinkutteren eller mønstrene til veven i knapperekkefølge. Uten en tilsvarende rad gir `choice` verdien `none`. Ved handel er `hint` den forespurte raden og `active` tilbudet som betalingen dekker, eller -1. `Furnace` viser gjenværende brenntid og medgått tilberedningstid. `Brewing` viser gjenværende tid og brensel. Kontroller hver total før du deler.

`MenuDetails.Plain` har ingen tilleggsdata. Det gjelder kostnadene ved fortryllingsbordet og ambolten, siden på lesepulten, innstillingene til fyrlykten og sperrede plasser i den automatiske arbeidsbenken. Senere versjoner kan legge til flere varianter. `Brewing` gir `ticks_left`, `total_ticks`, `fuel` og `total_fuel`. En handelsmann kan ha opptil 4 096 tilbud så lenge svaret får plass i 1 MiB. De strengere grensene for kostnad, bruk og erfaring hos handelsleverandøren gjelder ikke her.

Klienten kan gjenbruke `window`, og `state` kan begynne på nytt. Bruk `same_opening` innenfor én serverøkt. Hvis menyen er erstattet, feiler `refresh` med `conflict`. Bare instansen av programtillegget som eier visningen, får visnings-ID og revisjonsnummer fra `Tracked`. Skjermer uten sporing og skjermer fra aktive instanser er utilgjengelige.

Ved `wrong_phase` kan du prøve igjen i et senere områdekall. Dette kan skje under en skapnings tur, mens et klikk eller en oppskrift behandles, eller når entitetene til menyen er utilgjengelige. Kall fra tjenester, tilbydere og `mob_ai` kan ikke lese sporede visninger, heller ikke sine egne. Hvis en åpen beholder får en `LootTable`, gir lesingen `conflict`.

## Virtuelle beholdere {#virtual-containers}

En plugin kan åpne et beholdervindu uten en blokk bak, for eksempel en meny med knapper. Items i det vises bare fram. Et klikk flytter aldri noe i menyen eller i spillerens inventar, og når vinduet lukkes, får markøren tilbake det den holdt, med mindre pluginen lar spillere flytte items i det. Kallene krever `virtual` og en spiller i regionen som gjør kallet.

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `inventory_open_virtual(player, menu, title)` | Åpner vinduet når kallet har lyktes, og returnerer inventaret. Fyll det med `inventory_set` i samme kall. `menu` er `minecraft:generic_9x1` til `minecraft:generic_9x6` (9 til 54 plasser), `minecraft:anvil` (3) eller `minecraft:hopper` (5). `title` er en tekstkomponent. | `unsupported` for en annen meny. `bad_handle` for noe som ikke er en meny. `denied` i en håndterer for `"container_open"`, `"container_closing"` eller `"container_close"`. `bad_layout` eller `bad_argument` for tittelen. |
| `inventory_track_virtual(inventory, key)` | Ber i samme kall om `"virtual_menu"`-hendelser for vinduet og returnerer visningsnummeret. `key` er et tall pluginen velger for å skille menyene sine fra hverandre. | `bad_argument` for en negativ nøkkel. `conflict` når vinduet allerede spores. `denied` for vinduet til en annen plugin. |
| `inventory_set_virtual_interactive(inventory, put, take)` | Lar i samme kall, når vinduet spores, spillere legge items i noen plasser og ta dem ut av noen. `put` og `take` har én bit for hver plass, den laveste for plass 0. | `conflict` når vinduet ikke spores. `unsupported` for en ambolt. `bad_argument` for en bit etter den siste plassen. `denied` for vinduet til en annen plugin, eller et som allerede er åpent. |
| `inventory_edit_virtual(player, view)` | En kopi av plassene i det åpne vinduet, som du endrer med `inventory_set`. Alle endres samtidig når kallet har lyktes. | `stale_handle` når vinduet ikke er åpent lenger. `denied` for vinduet til en annen plugin. `conflict` når en redigering eller lukking allerede venter. |
| `inventory_set_virtual_title(inventory, title)` | Endrer tittelen gjennom en slik redigering, uten å lukke vinduet. | `unsupported` for en ambolt eller en trakt. `denied` for et inventar som ikke er en redigering. |
| `inventory_close_virtual(player, view)` | Lukker vinduet hvis det fortsatt er det som er åpent. | Som `inventory_edit_virtual`. |

Hvis én skriving til en redigering feiler, forkastes hele redigeringen. For en plugin som oppgir API 1.174 eller nyere, gir `inventory_size` og `inventory_get` deretter `conflict` for den. I en meny med flere sider endrer du plassene og tittelen i samme redigering.

`"virtual_menu"` melder fra når vinduet er åpnet, når spilleren klikker, og når det er lukket. `/menu` åpner en rad med en smaragd i midten. Et klikk på den lukker menyen:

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

Den ber om `commands`, `events`, `persistence`, `virtual` og `world_write`. På siden [Hendelser](events.md#blocks-items-and-inventories) kan du lese mer om fasene og om hvordan `"inventory_click"` kan stoppe et klikk først. Et nytt klikk som ble sendt før klienten så resultatet av det første, går ikke videre til pluginen. Serveren sender i stedet vinduet på nytt. I en reservert meny som bare tillater uttak, kan flere skiftklikk mottatt i samme tick nå forskjellige plasser som ennå er uendret. Med `reserved_loot_deposits = true` gjelder unntaket også for uttak fra reserverte menyer som tillater innskudd. Det gjelder aldri for innskudd. Hvert klikk må godkjennes for seg.

Skal spillere kunne legge items i et slikt vindu, kaller du `inventory_set_virtual_interactive` etter `inventory_track_virtual`. For de to øverste radene i en kiste er både `put` og `take` `(1u64 << 18) - 1`, og alle andre plasser er fortsatt knapper. Items flyttes der som i en kiste, og `"virtual_menu"` kommer etter hvert klikk med plassene slik klikket etterlot dem. Det som ligger i de plassene, er pluginens, så lagre det ved hvert klikk. Når vinduet lukkes, får spillerne bare tilbake det markøren holder, og `closed` har plassene en gang til.

## Bruke gjenstander og gi belønninger {#spending-items-and-giving-rewards}

Med `world_write` kan en regionkommando endre plasser i avsenderens inventar og gi belønninger i én operasjon. For å gi bare en belønning kaller du `reward` uten `replace`. I `player_use_item` kan bare den første behandleren som setter `handled` til true, forberede en transaksjon. Den må endre den brukte plassen. Med `handled` alene beholder spilleren gjenstanden.

Dette eksemplet krever `events` og `world_write`. Snik deg fram og bruk et ametystskår for å bytte det mot et eple. Et fullt inventar er en vanlig grunn til avslag. Hvis behandleren returnerer `denied`, regnes det som en feil i programtillegget. Avbryt derfor bruken og gi spilleren beskjed. Da starter heller ikke ventetiden.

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

`replace` sammenligner hele stabelen, inkludert antall og private komponenter. En tom bytefølge betyr tom plass. Bruk hver plass bare én gang. Både `before` og `after` teller mot grensen på 262144 byte per forespørsel. Én stor stabel kan dermed overskride den. Belønningene går til plassene 0 til 35 etter utskiftingene, også i kreativ modus.

Et vellykket kall forbereder bare planen. Hvis kommandoen mislykkes, bruken avbrytes eller det skrives noe annet til spillerens inventar, kan planen fortsatt forkastes uten varsel. En teleportering alene forkaster den ikke. Ved vellykket bruk gjelder ventetiden den opprinnelige gjenstanden.

Begynn med `player_item_sequence(player)` pluss én. Ha bare én uavklart forespørsel per programtillegg og spiller. Sjekk nummeret i et senere kall og bruk samme nummer når du prøver samme forespørsel på nytt. Serveren lagrer kvitteringen sammen med inventaret. Et krasj før lagring eller gjenoppretting av en sikkerhetskopi kan rulle tilbake begge. Vanilla fjerner kvitteringene ved lagring. Programtilleggets data, kommandoer og eksterne betalinger er uavhengige.

### Spillerutstyr {#player-equipment}

`PlayerEquipment.read` leser den valgte plassen på hurtiglinjen, den andre hånden og fire rustningsplasser. Endre én plass eller kall `replace_armor` med `ArmorContents`. Deler du utelater, fjernes. `clear_armor` lar begge hendene være i fred. `clear_hands_and_armor` forkaster alle seks stablene. Resten av inventaret er urørt. Sjekk hva som passer før du bytter en gjenstand.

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

Kall `stage` i samme tilbakekall med `world_write` og et positivt sekvensnummer. Bruk eksemplet i spillerens egen kommando. Hvis du tilpasser det til en brukshandling pluginen overtar, må du sette `handled` til true og også endre det spilleren holder i hånden som ble brukt, i samme transaksjon før du kaller `stage`. Eksemplet fyller to tomme plasser samtidig. Uten endringer får du `false`. Etter godkjenning sjekker du `player_item_sequence` i et senere kall for å bekrefte transaksjonen.

### Planlegg en delvis overføring {#planning-a-partial-transfer}

Send uendrede øyeblikksbilder fra `inventory_get` for én og samme spiller til `StoragePlan.of`. Velg ulike plasser fra 0 til 35 i den rekkefølgen du vil bruke dem. Hopp over reserverte plasser. Eksemplet prøver å få plass til 80 epler på bare tre plasser.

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

`insert` fyller først opp like stabler og bruker deretter tomme plasser. Den laveste verdien av gjenstandens `max_stack_size` og den valgfrie grensen per plass (1 til 99, standard 99) gjelder. `remove` tar ut like gjenstander i oppgitt rekkefølge. Begge bruker det forespurte antallet, ser bort fra antallet i eksemplaret og returnerer antallet som ble flyttet. Private data, antall i nøstede stabler og inaktive fortryllelser må stemme overens. `stack(slot)` leser det planlagte resultatet.

Planen endrer ingenting i inventaret. Uten endringer returnerer `transaction()` verdien `none`. Bygg ellers forespørselen og send den med `player_item_transaction` for samme spiller. Bare endrede plasser sammenlignes med øyeblikksbildet. Hvert øyeblikksbilde kan være på opptil 262144 byte. Grensen ovenfor gjelder fortsatt hele forespørselen.

### Sjekk en byttehandel {#checking-a-trade}

Bruk `stock` på den gjeldende planen. For tre passende stabler med 5, 2 og 5 smaragder viser `slots` plassnumre og antall i valgt rekkefølge. Med et eksemplar på fem inneholder `exact` numrene på den første og tredje plassen. `units` er 12.

Byttet koster sju smaragder og ett eple. `quote` prøver inntil 36 kostnader i rekkefølge før den prøver å plassere inntil 36 belønninger. Hvert par angir et antall. Null hopper over linjen.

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

`StorageQuote.Missing` viser hvor mye som mangler for hver kostnad i rekkefølge, og hopper over belønningene. `StorageQuote.Overflow` viser hvor mye som ikke fikk plass, i samme rekkefølge som belønningene. Begge beholder nuller. `StorageQuote.Fits` inkluderer tidligere endringer og inneholder `none` hvis det ikke er noen nettoendring.

Beregningen lar planen stå uendret og reserverer ingenting. Kall `build` for å sjekke størrelsen på forespørselen. Send den for samme spiller og kontroller `player_item_sequence` senere. Byttet kan fortsatt mislykkes hvis innholdet på en plass har endret seg eller en belønning er bundet til en annen spiller.

### Redigere et helt inventar {#editing-a-whole-inventory}

`InventoryEdit` i `calcite.storage_plan` planlegger endringer i alle plassene i ett inventar, og `apply` skriver dem i samme kall. Bruk `of_player` for de 41 plassene til en spiller og `read` for ethvert annet handle som kallet kan skrive til, for eksempel det i `"container_open"` eller det til en virtuell beholder. Den krever `world_write`, men verken en kommando eller bruk av en gjenstand. Oppgi API 1.56 eller nyere. En eldre versjon skjuler inaktive fortryllelser for pluginen, så de kan gå tapt ved en redigering. Oppgi API 1.174 eller nyere for å redigere en sporet meny.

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

| Metode | Hva den gjør |
| --- | --- |
| `add(ctx, item, n)` | Legger gjenstander på like stabler først og deretter på tomme plasser. Returnerer hvor mange som ble lagt inn. |
| `take(ctx, item, n)`, `take_anywhere(ctx, item, n)` | Tar ut like gjenstander i plassrekkefølge. Returnerer hvor mange som ble tatt ut. Bare `take_anywhere` ser også på rustning og den andre hånden. |
| `clear_type(id)`, `clear_exact(ctx, item)` | Tømmer plassene med denne gjenstanden uansett data, eller bare dem der hele stabelen er lik, også antallet. |
| `clear()`, `clear_storage()` | Tømmer alle plasser, eller alle lagerplasser. |
| `set(slot, stack)`, `set_contents(stacks)`, `set_storage_contents(stacks)` | Erstatter én plass, alle eller bare lagerplassene. En kortere liste tømmer resten. En lengre feiler med `bad_argument`. |
| `stack(slot)`, `contents()`, `storage_contents()`, `stock(ctx, item)` | Leser inventaret med de planlagte endringene. |

Lagerplasser er plassene 0 til 35 hos en spiller og alle plassene i andre inventarer. `add`, `take`, `clear_type`, `clear_exact` og `stock` holder seg til dem. Gjenstander sammenlignes og stables som i `StoragePlan`. En stabel som er større enn gjenstanden tillater, blir som den er til noe tas fra den. `of_player` setter av de fem siste plassene til utstyr. Bare en plan fra `of_player` kan brukes med `transaction()`. Som standard regner `read` alle plasser som lagringsplasser, også de 41 i en åpen trakt. Send med `storage` for å angi hvor mange av de første plassene som er lagerplasser, og `maximum` for å begrense stablene som `add` lager.

`apply` skriver alle endrede plasser eller ingen. Den feiler med `conflict` hvis dette kallet har endret en av dem etter lesingen, med `denied` for et skrivebeskyttet inventar og med `bad_argument` for en bundet gjenstand som ikke kan ligge der. En redigering fra et tidligere kall feiler med `stale_handle`. Hvis serveren avviser en skriving til inventaret til en spiller etter at den har godtatt en tidligere, får `apply` panikk i stedet. Da stoppes behandleren, alt den har endret forkastes, og det teller som en [feil](capabilities-and-budgets.md#faults) i pluginen. Planlegg derfor en bundet gjenstand bare for eieren. Trenger du en kvittering, sender du `transaction()` til `player_item_transaction` i stedet.

Hvis en skriving til en sporet meny mislykkes, forkaster serveren redigeringen. Da gir `inventory_size` og `inventory_get` feilen `conflict` for dette handlet hvis pluginen oppgir API 1.174 eller nyere. En eldre plugin leser fortsatt de forkastede stablene. Start en ny redigering i et senere kall.

Ikke flytt gjenstander mellom en spiller og en beholder i `"container_open"`. Hvis beholderen ikke åpnes, forkastes endringene i den, men ikke spillerens. Det samme gjelder en virtuell beholder der skjermen lukkes først. For en beholder som ingen er i ferd med å åpne, bruker du [`Edit.set_slot`](worlds-and-blocks.md#put-items-back-into-a-container). Den kontrollerer og setter hver plass for seg, så det kan hende at bare en del av endringen trer i kraft.

## Kaste gjenstander med en kommando {#dropping-items-from-a-command}

Med `world_write` kan en vanlig spillerkommando legge ett kast i kø for spilleren som kjører kommandoen. `drop_selected` bruker `player_drop_slot` på den valgte plassen i hotbaren (0 til 8).

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_drops.{WHOLE_STACK, drop_selected}

pub fn drop_hand(ctx: RegionCtx, player: Player, request: i64) ! AbiError {
    try drop_selected(ctx, player, request, WHOLE_STACK)
}
```

Bruk `drop_slot` eller `drop_equipment` for andre plasser. Plassene 9 til 35 er resten av inventaret, 36 til 39 er føtter, bein, bryst og hode, og 40 er den andre hånden. `drop_stack` bruker `player_drop_stack` til å kaste en stabel som pluginen oppgir, uten å ta noe fra inventaret. Spilleren kan ikke kaste bundne gjenstander eller bokser som inneholder dem.

Et vellykket kall legger bare kastet i kø. Forespørselen forkastes hvis kommandoen mislykkes, gir et feilsvar eller er ukjent. Både `item_drop` og `entity_spawn` må tillate kastet. Hvis en av dem avviser det eller innholdet på den valgte plassen endres, tar kastet ingenting fra inventaret. Det samme gjelder hvis spilleren har flyttet seg, byttet verden, spillmodus eller valgt plass, eller åpnet eller lukket en meny siden kallet, også når den samme kommandoen gjorde det. Når kastet avvises, ser spilleren at kommandoen mislyktes og ingen av svarene fra den, men de andre endringene dens blir stående. Endrer du antallet som skal kastes, påvirker det bare hvor mange gjenstander som dukker opp i verden.

Abonner på `player_drop_result` i regionen med `events` og `world_write`. Bruk `DropResult.read(e)` til å lese `.reason`, `.slot`, `.removed`, `.emitted` og `.entity`. Grunnen er `Dropped`, `Denied`, `Changed` eller `Other("vanished")` hvis en behandler av `item_drop` satte `spawns` til false: Stabelen er borte fra inventaret, og ingen gjenstand dukket opp. Gi `request` et positivt tall slik at du kjenner igjen resultatet. Hvis pluginen lastes inn på nytt eller spillerens økt avsluttes, kan resultatet utebli. Serveren kan også hoppe over meldingen når budsjettet for hendelser er brukt opp. Et nytt forsøk med samme tall kan føre til to kast.

## Menyer over hva som helst {#menus-over-anything}

Et kall i [servervirkeområdet](calling-the-host.md) kan åpne en meny over alt som har plasser: inventaret eller enderkisten til en spiller, en kiste i verdenen, eller plasser pluginen finner på selv. Det er en vanlig meny, så klikk flytter items, spillere som åpner den samme, deler den, og en `"container_open"`-behandler kan stoppe den. `/bin` åpner en kiste som alle legger ting i:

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

Den ber om `commands`, `world_write` og `whole_world`. Det som ligger i den, er borte når den siste spilleren lukker den. `"container_close"` har plassene, for en plugin som tar vare på dem.

| Kall | Hva det gjør |
| --- | --- |
| `menu_open`, `menu_close` | Åpner en meny når kallet er ferdig, og lukker den spilleren har. En ambolt, et arbeidsbord og andre menyer som virker av seg selv, trenger ikke være over noe, og menyen til en handelsmann tar `offers`. |
| `menu_leave` | Lukker en meny uten å si fra til klienten, som viser den til den neste åpnes. Musepekeren blir der den er. |
| `menu_info` | Menyen en spiller har åpen. |
| `menu_set_title`, `menu_refresh` | Endrer tittelen, og sender spilleren alt i menyen på nytt. |
| `menu_property`, `menu_set_property` | Et tall den viser, for eksempel hva en ambolt koster. |
| `menu_set_offers` | Hva menyen til en handelsmann som pluginen åpnet, selger. |
| `inventory_find`, `inventory_read` | Inventaret til alt som har et, og alle plassene i det i ett kall. En beholder som samme kall plasserte, kan fylles. |
| `container_revision` | Om en av pluginens beholdere er endret siden den så sist. |
| `player_select_slot` | Får en spiller til å holde en annen plass på hurtiglinjen. |
| `player_cooldown`, `player_set_cooldown` | Hvor lenge en spiller må vente før et item kan brukes igjen. |
| `item_upgrade` | Et item lagret av en eldre versjon av spillet, slik denne lagrer det. |
| `item_to_packet`, `item_from_packet` | Et item slik en pakke til en klient har det, for plugins som selv skriver eller leser pakker. |
| `tag_entries` | Hva som er i en tagg, for eksempel alle stokker. |

Disse hendelsene kommer før noe skjer i en meny eller med et item, og en behandler kan stoppe det eller endre det:

| Hendelse | Når |
| --- | --- |
| `"menu_drag"`, `"creative_slot"`, `"trade_select"` | En spiller drar over plasser, legger et item på en plass i kreativ modus, eller velger tilbudet til en handelsmann. |
| `"menu_result"` | Et rutenett, en ambolt, en slipestein eller et smibord har laget noe. |
| `"container_closing"` | En meny er i ferd med å lukkes med alt fortsatt i den. En håndterer som tar ut noe, beholder det. |
| `"inventory_close"`, `"swap_hands"` | En spiller lukker sitt eget inventar, eller bytter det de har i hendene. |
| `"item_damage"`, `"item_break"`, `"item_mend"` | Et item slites, går i stykker eller repareres av erfaring. |
| `"item_move"`, `"hopper_pickup"` | En trakt, en dropper eller en fabrikator flytter et item, eller en trakt tar et fra bakken. |
| `"furnace_burn"`, `"furnace_start"`, `"furnace_smelt"`, `"furnace_extract"` | En smelteovn tenner brenselet, begynner på et item eller blir ferdig med det, eller en spiller tar det den laget. |
| `"brew_fuel"` | Et bryggestativ tar flammepulver. |
| `"enchant_offers"`, `"enchant_item"` | Et fortryllelsesbord viser tilbudene sine, eller en spiller tar et av dem. |

## Oppskrifter mens serveren kjører {#recipes-while-the-server-runs}

[Registre](registries.md) legger til oppskrifter når en plugin lastes. Et kall i servervirkeområdet kan også endre dem senere, og oppskriftsboka til hver spiller følger med. De varer til serveren stopper eller datapakkene lastes på nytt.

| Kall | Hva det gjør |
| --- | --- |
| `recipe_add`, `recipe_remove` | Legger til en oppskrift, skrevet som i en datapakke, eller tar bort en hvilken som helst. |
| `recipe_reset` | Tilbake til datapakkenes egne. |
| `brew_mix_add`, `brew_mix_remove`, `brew_mix_reset` | Legger til en blanding for bryggestativer, tar bort en, eller tar bort alle. En blanding kan spørre pluginen om hver stabel, med hendelsen `brew_mix`. |
| `recipe_names`, `recipe_read` | ID-en til alle oppskriftene, og én av dem. |
| `recipe_match` | Hva et rutenett med items lager. |
| `recipe_book_read`, `recipe_book_change` | Oppskriftene en spiller kan. |

## Gi et helt utstyrssett {#giving-a-whole-kit}

`player_grant_items(player, sequence, items)` gir en spiller flere stabler, eller ingen hvis det ikke er plass til alle. Kallet virker bare i en kommando spilleren kjører i sin egen region (ellers `denied`), og krever `world_write`.

- `items` er en NBT-liste med 1 til 36 stabler på til sammen høyst 262 144 byte. De havner i hotbaren og de 27 plassene over den, og ingenting faller på bakken. Er det ikke plass, gir kallet `denied`, også i creative.
- `sequence` er én mer enn tallet `player_grant_sequence(player)` gir, og det starter på 0. Et annet tall gir `conflict`, så en kommando som prøves på nytt, kan ikke gi settet to ganger. Du får også `conflict` hvis kallet allerede har endret inventaret.
- Spilleren får itemene etter at kommandoen har lyktes, og bare hvis inventaret, posisjonen og den valgte plassen er som før. Sjekk derfor i en senere kommando at tallet har økt, før du noterer at settet er hentet.
- Pluginen har egne tall for hver spiller. De starter på nytt når spilleren kobler til igjen eller serveren starter på nytt.

Se referansen for [inventar](api/inventory.md).
