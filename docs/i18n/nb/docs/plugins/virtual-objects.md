---
title: Virtuelle objekter
description: Vis hologrammer, bosslinjer, falske blokker og andre objekter som bare finnes i pakkene til spillerne pluginen velger.
---

# Virtuelle objekter

Et virtuelt objekt finnes bare i pakkene som sendes til utvalgte spillere. Det kan være blokker som vises i stedet for de virkelige blokkene, entiteter, svevende tekst, bosslinjer og lignende. Serveren lagrer ingen blokk eller entitet for objektet, og bare de utvalgte spillerne ser det.

Falske blokker, falske entiteter, hologrammer, bosslinjer, sidepaneler, lag, oppføringer i spillerlisten, dialoger, kameraer og individuelle world borders støttes. Se [typetabellen](#kinds). Sjekk `has_feature(FEATURE_VIRTUAL)` før du bruker funksjonene.

## Kall {#calls}

Et objekt opprettes skjult, vises til én spiller om gangen og fjernes for alle samtidig. Kallene krever rettigheten `virtual`, som innvilges på forespørsel.

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `virtual_create(kind, spec)` | Oppretter et skjult objekt av typen `VIRTUAL_KIND_*` fra en sammensatt NBT-verdi. Region eller global instans. | `unsupported` hvis typen ikke er implementert, `bad_layout` hvis `spec` ikke kan dekodes, `bad_argument` ved brudd på reglene for typen, `denied` ved mer enn 4 096 objekter for pluginen eller mer enn 128 MiB til sammen for alle plugins, `not_found` for en verden serveren ikke har, og `wrong_phase` i et `mob_ai`-kall. |
| `virtual_update(object, spec)` | Endrer feltene angitt i `spec` og sender objektet på nytt til spillerne som ser det. Region eller global instans. | `bad_layout`, `bad_argument`, `not_found` for en verden serveren ikke har, `denied` hvis grensen for en spiller eller fellesgrensen på 128 MiB overskrides. |
| `virtual_show(object, player)` | Viser objektet til en spiller i regionen som gjør kallet. Gjentatte kall har ingen virkning. | `stale_handle` hvis spilleren har gått ut, `out_of_region` for en spiller utenfor regionen, `denied` hvis spillergrensen eller fellesgrensen på 128 MiB overskrides, eller for en dialog en annen spiller ser på. |
| `virtual_hide(object, player)` | Skjuler objektet for en spiller i regionen som gjør kallet. Gjentatte kall har ingen virkning. | `stale_handle` hvis spilleren har gått ut, `out_of_region` for en spiller utenfor regionen. |
| `virtual_destroy(object)` | Fjerner objektet for alle som ser det. Region eller global instans. | |

Alle kallene kan også gi `bad_handle` hvis handlet ikke viser til et objekt som tilhører pluginen, og `stale_handle` hvis objektet allerede er fjernet.

Én kjøring av en håndterer, oppgave eller kommando kan gjøre opptil 16 384 endringer i objektene. Endringene kan til sammen berøre høyst 1 048 576 falske blokker. Blokkene i en spesifikasjon telles én gang, og så én gang til for hver spiller som mottar dem når objektet vises, skjules, endres eller fjernes. Endringer utover en av grensene gir `denied`. Den første endringen i en kjøring tillates uansett hvor mange blokker den berører, slik at et objekt som vises til mange spillere, alltid kan endres eller fjernes.

Objektene til alle plugins deler 128 MiB, så én plugin kan bruke opp plassen til de andre. Et objekt teller like mye som dataene som overføres ved hot restart. Det er 16 byte per falsk blokk, feltene til en falsk entitet eller et hologram (samme byte som teller mot grensen på 256 KiB), feltene til en bosslinje, en poengtavle, en oppføring i spillerlisten eller en dialog, 64 byte for en grense, 16 byte for hver spiller som ser objektet, og 32 byte pluss navnene på verdenen og pluginen. Hvis en opprettelse, visning eller oppdatering øker størrelsen utover grensen, feiler kallet med `denied`. Serveren logger en advarsel med navnet på pluginen høyst én gang i minuttet per plugin. Plassen frigjøres når du fjerner eller skjuler objektet eller gjør det mindre.

Endringene trer i kraft når kallet returnerer, og sendes til spillerne på slutten av ticken. Senere kall i samme kjøring kan allerede se dem. Du kan dermed opprette, vise og fjerne et objekt i én kommando. Hvis kjøringen feiler, forkastes alle endringene.

## Typer {#kinds}

| Type | Beskrivelse |
| --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | [Blokker](#fake-blocks) som vises i stedet for de virkelige blokkene. |
| `VIRTUAL_KIND_FAKE_ENTITY` | En [entitet](#fake-entities-and-holograms), også visningsentiteter og [falske spillere](#fake-players). |
| `VIRTUAL_KIND_HOLOGRAM` | [Tekstlinjer](#fake-entities-and-holograms) som svever på en posisjon. |
| `VIRTUAL_KIND_BOSS_BAR` | En [bosslinje](#virtual-hud). |
| `VIRTUAL_KIND_SCOREBOARD` | Et [sidepanel, et lag eller poeng](#virtual-hud) i spillerlisten eller under navnene. |
| `VIRTUAL_KIND_TAB_LIST` | En oppføring i [spillerlisten](#virtual-hud), topp- og bunnteksten i den, eller spillere som er skjult fra den. |
| `VIRTUAL_KIND_DIALOG` | Et [dialogvindu](#dialogs). |
| `VIRTUAL_KIND_CAMERA` | En [kameraposisjon](#camera-and-border) spilleren ser fra. |
| `VIRTUAL_KIND_WORLD_BORDER` | En [world border](#camera-and-border) bare denne spilleren ser. |

## Dialoger {#dialogs}

Lag en dialog med `calcite.kit.Dialog.notice`, `Dialog.confirmation` eller en `Dialog` med opptil åtte knapper. Send `dialog.spec()` til `virtual_create(VIRTUAL_KIND_DIALOG, ...)` og kall `virtual_show` for én spiller. Bruk `virtual_hide` før du viser samme objekt til en annen spiller. En oppdatering erstatter hele dialogspesifikasjonen.

Tittelen og alle etikettene er ren tekst på 1 til 1 024 byte. `kind` er `notice` (én knapp), `confirmation` (to) eller `multi_action`.

En dialog kan ha opptil 16 felt, og de vises i den rekkefølgen du legger dem til:

| Metode | Felt | I svaret |
| --- | --- | --- |
| `text(name, label, max_length: 32, lines: 1, initial: "")` | Et tekstfelt. | Teksten, i `fields`. |
| `checkbox(name, label, initial: false)` | En avkrysningsboks. | Om den er krysset av, i `flags`. |
| `choice(name, label, options, initial: "")` | En knapp som bytter mellom opptil 64 valg. `options` knytter ID-en til hvert valg til etiketten det får. Den starter på `initial`, eller på det første valget. | ID-en som er valgt, i `fields`. |
| `number(name, label, start, end, step: 0.0, initial: none)` | En glidebryter fra `start` til `end`. Den starter på `initial`, eller på `start`. Med `step` stopper den bare på hele steg derfra. | Tallet, i `numbers`. |

Navn og ID-er er 1 til 32 små bokstaver, sifre og `_`, og to felt kan ikke ha samme navn. Et tekstfelt har opptil 64 linjer, og tekstfeltene i én dialog har plass til 8 192 tegn til sammen. I et felt med flere linjer teller også linjer som brytes automatisk, med omtrent 32 tegn på hver, og en `initial`-tekst som trenger flere linjer enn feltet har, gjør at det står tomt. `fields` er en kortere måte å legge til opptil åtte tekstfelt på 32 tegn. Den knytter hvert navn til en etikett, og feltene kommer før de andre.

`start` for en glidebryter er mindre enn `end`, `initial` ligger mellom dem, og `step` er ikke større enn avstanden mellom dem. Glidebryteren stopper bare på `end` hvis det er et helt antall steg dit.

`paragraph(text)` og `item(stack, description: "", tooltip: true, decorations: true)` legger til opptil 16 tekster og items under meldingen. `stack` er det `item_make` returnerer, `description` vises ved siden av, og `decorations` er antallet og holdbarhetslinjen.

En plugin som skriver NBT-en til spesifikasjonen selv, bruker `inputs`, en liste med compounds som har `kind` (`text`, `checkbox`, `choice` eller `number`), `name`, `label` og argumentene over med samme navn. Der er `options` en liste med `{id, label}`. `body` er en liste med `{text}` og `{item, description, tooltip, decorations}`. `max_length` og `lines` er int, verdiene til en glidebryter float, og det som er av eller på byte. En server fra før `inputs` og `body` kom, returnerer `bad_argument` for en spesifikasjon som har en av dem. Alle servere der `abi_version` er 1.18 eller nyere, tar imot begge.

Legg til en håndterer med `@on_dialog fn answered(ctx: GlobalCtx, answer: DialogAnswer) ! AbiError` og ta med delen i `@plugin`. Svaret inneholder objektet, spilleren, en knappindeks som starter på null, og verdiene etter navnet på feltet. Verdiene kommer fra klienten, så ikke stol på teksten i dem: Den kan ha tegn ingen kan skrive i feltet, for eksempel `§`. Et svar dialogen ikke kan ha gitt, for eksempel med et valg den ikke har eller en tekst som er for lang, kommer aldri fram til pluginen. En ny dialog erstatter den forrige. Hver visning godtar høyst ett svar. Ny innlasting gjør den gamle visningen ugyldig, og dialoger forsvinner ved hot restart.

`/nick` spør om et kallenavn og viser det foran spillernavnet:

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

Dette skjemaet spør om en farge og et tall:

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

### Dialoger på pauseskjermen {#pause-screen-dialogs}

`pause_dialog_set(dialog)` legger en knapp på Esc-skjermen til spillerne som åpner en dialog fra pluginen din, og `dialog_show(player, dialog)` viser en spiller en dialog med en gang. Begge tar dialogen slik den står i en datapakke, som NBT, og krever `virtual`. Klienten gjør selv det knappene sier, som å kjøre en kommando som spilleren, så ingen `@on_dialog`-håndterer blir kalt.

- `pause_dialog_set` gjelder spillere som blir med fra da av. Kall den i `"server_started"`, før noen kan bli med, og i `@on_reload`, siden en direkte omlasting fjerner dialogen. En tom verdi fjerner den også.
- Teksten på knappen er dialogens `external_title`. `title` står over dialogen.
- Begge returnerer `bad_argument` for en dialog vanilla ikke kan lese. `pause_dialog_set` returnerer `wrong_phase` mens serveren starter.

[Eksempelet Servers](../../plugins/samples/README.md#servers) bruker begge.

## Kamera og grense {#camera-and-border}

Kameraet tar `world`, `pos` (tre double-verdier) og valgfritt `rotation` (horisontal og vertikal vinkel som to float-verdier). Det fungerer i spillerens verden innenfor rekkevidde og i en chunk som allerede er sendt til spilleren. Grensen har de valgfrie feltene `center` (to double-verdier), `size` (double), `warning_blocks` og `warning_time` (ikke-negative heltall, tid i sekunder). Utelatte felt får standardverdiene fra vanilla. Det høyeste handlet har forrang. Når objektet skjules, gjenopprettes neste visning eller spillets egen. Den faktiske grensen endres ikke.

## Virtuell HUD {#virtual-hud}

Bosslinjer, sidepaneler, lag og oppføringer i spillerlisten sendes bare til de valgte spillerne uansett dimensjon. Når en spiller går ut, slettes spillerens visning. Ny innlasting fjerner pluginens objekter. Hvis sidepaneler eller lagmedlemskap overlapper, har det høyeste objekthandlet forrang. Når objektet fjernes, gjenopprettes neste visning eller verdenens gjeldende poengtavle.

Tekstfelt godtar strenger eller tekstkomponenter. Ved oppdateringer kan uendrede felt utelates, men modusen for poengtavlen kan ikke byttes.

- `VIRTUAL_KIND_BOSS_BAR` krever `title`. `progress` er et flyttall fra 0 til 1 (standard 1). Heltallene `color`, `overlay` og `flags` har standardverdi 0 og godtar henholdsvis 0–6, 0–4 og 0–7.
- `VIRTUAL_KIND_SCOREBOARD` bruker som standard `mode: sidebar` med `title` og opptil 15 tekstlinjer i `lines`. `mode: team` tar `title`, valgfrie `prefix` og `suffix`, heltallet `color` (−1 for ingen eller 0–15) og opptil 64 unike navn på poenginnehavere i `members` (40 byte hver). `mode: list` og `mode: below_name` tar `title` og en sammensatt verdi `scores` som knytter opptil 64 navn på poenginnehavere (høyst 40 byte hver) til NBT-heltall. Høyeste handle har forrang for hver enkelt visningsplass. Når objektet fjernes, gjenopprettes neste visning eller verdenens gjeldende mål.
- For `VIRTUAL_KIND_TAB_LIST` kreves `label` når du oppretter en oppføring (`mode: entry`). Heltallene `latency` (millisekunder) og `order` er ikke-negative med standardverdi 0. Oppføringer med høyere `order` kommer først. `mode: header_footer` tar `header` og `footer`. Høyeste handle har forrang. Når objektet fjernes, gjenopprettes neste visning eller begge feltene tømmes.

`mode: sidebar` godtar også opptil 15 oppføringer i `entries` i stedet for `lines`. Hver sammensatte verdi har tekstfeltet `label`, NBT-heltallet `score` (kan være negativt) og valgfritt `number_format`. `{mode:"blank"}` skjuler tallet, `{mode:"styled",style:{bold:1b}}` formaterer det og `{mode:"fixed",text:"Points"}` erstatter det med tekst. Uten formatering vises tallet som et vanlig heltall. En oppdatering som angir `entries`, erstatter `lines` og omvendt.

`mode: team` godtar også `name_tag_visibility` (`always`, `never`, `hideForOtherTeams`, `hideForOwnTeam`), `collision_rule` (`always`, `never`, `pushOtherTeams`, `pushOwnTeam`) og de boolske NBT-byteverdiene `friendly_fire` og `see_friendly_invisibles` (`0b` eller `1b`). Standardverdiene er `always`, `always` og `0b` for begge flaggene. Innstillingene sendes bare til spilleren som ser objektet, og endrer ikke kollisjoner eller kamp på serveren.

Med tillatelsen `virtual` kan du bruke `calcite.boss_bars` til å vise en bosslinje for utvalgte spillere. Angi tittelen med `BossBar.named` eller sett `title` til en tekstkomponent. Som standard er linjen full, rosa og uten inndelinger. Alle effektene er slått av.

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

Felter du utelater ved en oppdatering, beholder verdiene sine. `progress` må være et endelig tall fra og med 0 til og med 1. Når du angir `flags`, erstatter du `darken_screen`, `play_music` og `create_fog` samtidig. Bruk `some(BarFlags {})` for å slå av alle tre. `virtual_hide` skjuler linjen for én spiller, og `virtual_destroy` fjerner den for alle.

Bygg en resultattavle med `calcite.scoreboards`. Bruk `Sidebar.plain` for enkle linjer eller `SidebarRows.Entries` for å angi poeng og tallformat for hver linje. Bruk `ScoreView` med `ScoreSlot.PlayerList` eller `ScoreSlot.BelowName` for å vise poeng ved spillernavnene.

For å opprette et lag starter du med `var team = TeamView.named("Blue")` og setter `team.members = some(["Alex"])`. Send `VIRTUAL_KIND_SCOREBOARD` og `try team.spec()` til `virtual_create`. Vis laget til en spiller med `virtual_show`. For å skjule navneskiltene definerer du `let patch = TeamView { name_tag_visibility: some(NameTagVisibility.Never) }` og sender handlet og `try patch.spec()` til `virtual_update`. Hvis du utelater `members`, blir Alex værende på laget. Med `members: some(List<String>())` fjerner du alle medlemmene fra det virtuelle laget.

Med tillatelsen `virtual` kan du bruke `calcite.tab_list` til å tilpasse spillerlisten som én spiller ser. Opprett et eget objekt for hver modus med `VIRTUAL_KIND_TAB_LIST` og `.spec()`. Bruk `TabEntry` for en oppføring, `TabHeader` for topp- og bunnteksten og `HiddenPlayers` for spillerne du vil skjule. Du må beholde modusen når du oppdaterer objektet.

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

Send et handle for et `TabHeader`-objekt til `clear_tab_footer`. Utelater du `header`, beholdes toppteksten. Sett feltet du vil tømme, til `some(Tag.String(""))`. Til `set_hidden_players` sender du et handle for et `HiddenPlayers`-objekt og opptil 64 ulike `calcite.Uuid`-verdier (`most` og `least`). Hver oppdatering erstatter hele listen. En tom liste viser igjen alle spillere som bare dette objektet skjulte. `hidden.spec()` skriver hver UUID som en streng.

`mode: hidden_players` tar `players`, en liste med opptil 64 unike spiller-UUID-er som strenger. Hver UUID holdes utenfor spillerlisten til mottakeren så lenge minst ett synlig objekt skjuler den, også når spilleren kommer tilbake. Å skjule en oppføring fjerner ikke profilen og påvirker verken entiteten eller utseendet. Når det siste slike objektet skjules eller fjernes, eller pluginen lastes inn på nytt, kommer oppføringen tilbake. Ved hot restart beholdes skjulingen for plugins som lastes inn. Oppføringer som bare var skjult av plugins som ikke ble lastet inn, gjenopprettes.

## Falske blokker {#fake-blocks}

Et objekt med falske blokker er et sett med blokktilstander i én verden.

| Felt | Type | Beskrivelse |
| --- | --- | --- |
| `world` | Streng | Verdenen, for eksempel `"overworld"` eller `"minecraft:the_nether"`. Obligatorisk ved opprettelse. |
| `blocks` | Liste over sammensatte verdier | Hver inneholder `pos`, en `IntArray` med x, y og z, og `state`, en `Int` med ID-en til blokktilstanden. |

En oppdatering kan angi ett av feltene og beholder det andre. Ingen andre felt er tillatt. En posisjon kan forekomme én gang, og tilstanden må finnes på serveren. Ett objekt kan inneholde opptil 4 096 blokker, en spesifikasjon kan være opptil 256 KiB, og hver spiller kan se høyst 65 536 falske blokker til sammen fra alle plugins.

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

Når to objekter dekker samme posisjon for en spiller, har det sist opprettede forrang. Hvis du skjuler eller fjerner det, vises det andre igjen, eller den virkelige blokken hvis ingen objekter gjenstår.

Bare klienten ser den falske blokken. Serveren bruker den virkelige blokken i alle beregninger.

- Lyset kommer fra den virkelige blokken. Klienten belyser den falske på samme måte som andre blokker den mottar.
- Klienten registrerer kollisjoner med den falske blokken. Serveren registrerer ingen kollisjon. En spiller som står på et falskt gulv over luft, svever fra serverens perspektiv. Etter 80 tick kicker serveren spilleren for å fly, som for en blokk som bare finnes på klienten. Når klienten oppgir at spilleren står på bakken uten noe under seg, sender serveren blokkene under spilleren på nytt. De viser fremdeles det falske gulvet.
- En falsk blokk skjuler blokkentiteten til den virkelige blokken. Dataene sendes ikke mens den falske blokken vises, og sendes på nytt når den skjules. En falsk kiste eller et falskt skilt får ingen blokkentitet og vises derfor uten innhold eller tekst.

## Falske entiteter og hologrammer {#fake-entities-and-holograms}

En falsk entitet er én entitet av en type klienten kan motta, med unntak av enderdrager. Et hologram er en tekstvisning med flere linjer som vender mot den som ser på.

| Felt | Type | Beskrivelse |
| --- | --- | --- |
| `world` | Streng | Verdenen. Obligatorisk ved opprettelse. |
| `pos` | Liste med 3 double-verdier | Posisjonen angitt med x, y og z. Obligatorisk ved opprettelse. |
| `rotation` | Liste med 2 float-verdier | Horisontal og vertikal vinkel i grader. Begge er 0 hvis utelatt. |
| `range` | Heltall | Horisontal synsavstand i blokker, fra 1 til typens egen rekkevidde, som også er standardverdien. |
| `type` | Streng | Bare falske entiteter. Entitetstypen, for eksempel `"zombie"` eller `"minecraft:block_display"`. Obligatorisk ved opprettelse. |
| `data` | Heltall | Bare falske entiteter. Data fra spawnpakken, for eksempel tilstands-ID-en til en fallende blokk. Hver klient får ID-en etter sin egen nummerering, som for en virkelig fallende blokk. Standard er 0. |
| `invisible` | Byte | Bare falske entiteter. 1 for usynlig, ellers 0. |
| `pose` | Streng | Bare falske entiteter. Navnet på kroppsstillingen med små bokstaver, for eksempel `"crouching"` eller `"sleeping"`. |
| `name` | Streng | Bare [falske spillere](#fake-players). Navnet, fra 1 til 16 tegn. En falsk spiller må ha et navn. |
| `skin` | Sammensatt verdi | Bare [falske spillere](#fake-players). Skinnet i samme form som `player_skin` gir. En tom verdi gir standardskinnet, som også brukes hvis feltet utelates. |
| `equipment` | Sammensatt verdi | Bare falske entiteter av en levende type. Det entiteten holder og har på seg, i samme form som `item_make` gir, per plass: `mainhand`, `offhand`, `head`, `chest`, `legs`, `feet`, `body` og `saddle`. En tom verdi tømmer plassen. Krever API 1.65. |
| `look_range` | Heltall | Bare falske entiteter av en levende type. Hvor mange blokker unna en spiller kan være for at entiteten skal se på spilleren, fra 0 til 64. Hver spiller ser at den ser på akkurat dem, og spillere lenger unna ser den vendt etter `rotation`. Standard er 0, altså aldri. Krever API 1.65. |
| `lines` | Liste | Bare hologrammer. Opptil 256 linjer med en streng eller tekstkomponent per linje. |
| `nbt` | Sammensatt verdi | Verdier i samme format som lagringsdataene til entiteten, fra listen nedenfor. |

`nbt` kan angi `CustomName`, `CustomNameVisible`, `Silent`, `NoGravity`, `Glowing` og `TicksFrozen` for alle typer. En blokk-, item- eller tekstvisning kan også angi visningsfeltene (`transformation`, `billboard`, `brightness`, `view_range`, `shadow_radius`, `shadow_strength`, `width`, `height`, `glow_color_override`, `interpolation_duration`, `start_interpolation`, `teleport_duration`) og egne felt. For blokker er det `block_state`, for items `item` og `item_display` og for tekst `text`, `line_width`, `text_opacity`, `background`, `shadow`, `see_through`, `default_background` og `alignment`. En interaksjon kan angi `width`, `height` og `response`. Verdiene leses som ved innlasting av entiteten. Uleselige verdier beholder standardverdien. Hologramteksten hentes fra `lines` og påvirkes ikke av `nbt`.

En oppdatering kan angi alle disse feltene og beholder resten. Verdier i `nbt` legges til de tidligere verdiene. En ny `type` bruker typens rekkevidde med mindre `range` er angitt, og beholder bare `nbt`-verdiene som er felles for alle typer. `name` og `skin` til en falsk spiller fjernes også, og det gjør `equipment` og `look_range` også. I en oppdatering endrer `equipment` bare plassene som er angitt. Hver spiller kan se opptil 4 096 falske entiteter til sammen fra alle plugins. Feltene til et objekt, med linjene og alle `nbt`-verdiene fra oppdateringene, kan bruke opptil 256 KiB. Hver streng kan være opptil 65 535 byte i Modified UTF-8. Lister og sammensatte verdier kan ha opptil 512 nivåer slik de overføres ved hot restart, der en linje ligger fire nivåer inn og en `nbt`-verdi to. Mot grensen på 1 048 576 falske blokker per kjøring teller objektet som én blokk pluss én per 16 byte. En oppdatering som bare gir `pos`, `rotation` eller begge teller som én blokk, pluss én for hver spiller den vises til, så utelat de andre feltene når du flytter en entitet. En plugins falske entiteter og hologrammer kan bruke høyst 32 MiB til sammen. Opprettelse eller oppdatering utover dette gir `denied`.

En oppdatering kan også gi `animation`, som en falsk entitet av en levende type gjør én gang: `swing_main_hand`, `swing_off_hand` eller `hurt`. Hånden svinger slik gjenstanden i den gjør, og `hurt` lager ingen lyd. Bare spillere som har entiteten innen rekkevidde akkurat da, ser det, og ingenting av det lagres. Gi den alene eller sammen med `pos` og `rotation`, som til sammen ikke teller mer enn en flytting. Krever API 1.65.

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

En spiller får tilsendt en falsk entitet når klienten har chunken og den horisontale avstanden ikke overstiger den korteste av entitetens rekkevidde og spillerens synsavstand, som for en virkelig entitet. Den fjernes når den kommer utenfor rekkevidde og sendes igjen når den kommer tilbake. Flytting og verdiendringer sendes som endringer. Ved bytte av type, verden, navn eller skin fjernes entiteten og sendes på nytt.

Bare klienten ser den falske entiteten. Den beveger seg ikke, faller ikke og lager ingen lyd av seg selv. Nettverks-ID-en er negativ, så den tar eller deler aldri ID-en til en virkelig entitet. Hvis en råpakke fra en plugin spawner en virkelig entitet med ID-en til en falsk entitet på en klient, får den falske entiteten en annen ID på den klienten.

Abonner på `virtual_interact` for å motta angrep og bruk på falske entiteter du selv har spawnet. Hendelsen oppgir spilleren, handlet til det virtuelle objektet og handlingen. Ved bruk får du også hånden, treffposisjonen relativt til entiteten og om spilleren holdt inne sniketasten. Disse tre verdiene kommer fra klienten. Ingen vanilla-handling kjøres. Klikk på en falsk entitet som ble fjernet ved ny innlasting av pluginen, ignoreres.

## Falske spillere {#fake-players}

En falsk entitet av typen `player` er en falsk spiller, for eksempel en butikkeier. Dette krever API 1.65. En eldre server svarer med `bad_argument`.

`calcite.kit.FakeEntity` bygger spesifikasjonen. Til en oppdatering starter du med en tom og angir bare det som endres.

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

Den virker som andre falske entiteter, også når noen klikker på den. Den står ikke i spillerlisten, og serveren regner den ikke som en spiller. Klienten foreslår likevel navnet når noen skriver i chatten.

Teksten over hodet er `name`, ikke `CustomName`. Vil du farge eller skjule teksten, eller legge til noe foran eller bak, oppretter du et [lag](#virtual-hud) med navnet i `members` og viser det til de samme spillerne. En falsk spiller med samme navn som en ekte deler laget med den, så et prefiks eller en farge på den ene vises også på den andre.

Klienten viser bare skin som Mojang har signert, så ta også med `signature`. Uten den vises standardskinnet.

## Vise noe én gang {#showing-something-once}

Seks kall endrer det én spiller ser, uten at du må skjule eller fjerne noe etterpå. Verdenen, entiteten og det alle andre ser, forblir som før. Kallene krever også rettigheten `virtual`.

| Kall | Viser | Varer til |
| --- | --- | --- |
| `player_show_blocks` | Opptil 4096 andre blokker. | Klienten får blokken tilsendt på nytt. |
| `player_show_block_entity` | Andre data i en blokkentitet, for eksempel teksten på et skilt. | Klienten får andre data eller en annen blokk der, eller spilleren ødelegger den. |
| `player_show_destroy_progress` | Sprekker i en blokk. | Du fjerner dem, eller 20 sekunder har gått. |
| `player_show_equipment` | Annet utstyr på en spiller, mob eller rustningsstativ. | Det som virkelig er på plassen endres, eller klienten mister entiteten av syne. |
| `player_show_effect` | En mob-effekt på en levende entitet. | Du viser den som borte. |
| `player_show_entity_event` | En hendelse fra en entitet, for eksempel en totem som brukes. | Den er spilt av. |

Serveren lagrer ikke hva den har vist. Den sender en blokk på nytt når blokken endres, chunken sendes på nytt eller spilleren bruker blokken, og også så snart spilleren står på den uten at det egentlig er noe der. Et gulv som vises på denne måten, forsvinner altså under spilleren. En vist blokk der det egentlig ikke er noe, blir ikke borte av å ødelegges, for klienten setter den tilbake. Bruk en [falsk blokk](#fake-blocks) eller en [falsk entitet](#fake-entities-and-holograms) til alt som skal bli stående.

`calcite.illusions` bygger det kallene trenger, og setter ting tilbake. Her knekker våpenet til en boss mot en blokk som bare `viewer` ser, til `mend` viser det som virkelig er der:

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

Det klienten ikke har, utelates uten feil: blokker i chunker den ikke har fått, og entiteter som er for langt unna for den eller [skjult for den](players.md#hiding-players-and-entities). Noen ting er verdt å vite:

- En effekt spilleren ser på seg selv, virker på spillerens egen klient. Levitasjon løfter spilleren, og serveren kicker for flyging.
- En klient avslutter aldri en effekt av seg selv. `hide_effect` viser den som borte, og `restore_effect` viser spillere det de virkelig har.
- Sprekker tilhører den som lager dem, og vises i bare én blokk om gangen. Til sprekker ingen lager, oppgir du et tall under 0 i stedet for entiteten. Alle plugins deler disse tallene.
- En live-instans kan bruke de tre første kallene, med et tall for sprekkene. De andre leter etter en entitet i en region og feiler med `unsupported` der.

## Ny innlasting og omstart {#reloads-and-restarts}

Når den nye versjonen er lastet inn, fjernes objektene til den gamle versjonen for alle spillere, og de gamle handlene blir ugyldige. Hvis innlastingen feiler, beholder den gamle versjonen objektene. Når en plugin lastes ut eller deaktiveres etter en feil, fjernes objektene.

Ved hot restart overføres alle objekter unntatt dialoger, med handlene og informasjon om hvem som ser dem. Spillere som blir i spillet, ser fortsatt det samme. Spillere som går gjennom konfigureringen på nytt, mottar chunkene med de falske blokkene. Falske entiteter fjernes og sendes på nytt når spilleren overføres. Hvis en plugin ikke lastes inn i den nye prosessen, fjernes objektene og de virkelige blokkene sendes på nytt. Hvis dataene overskrider en grense, for eksempel totalgrensen på 128 MiB, vurderes objektene i opprettelsesrekkefølge. De som ikke får plass, fjernes på samme måte.

Spillere som går ut og kommer tilbake, ser ingen objekter. Vis dem objektene på nytt.

Bruk `inventory_open_virtual` for en beholdermeny uten en tilhørende blokk. Se [Inventarer](inventories.md). `player_set_prefix` og `player_set_suffix` under [Spillere](players.md) bruker også rettigheten `virtual`.

Se [virtuelle objekter](api/virtual.md).
