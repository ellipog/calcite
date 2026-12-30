---
title: Spillere
description: Finn spillere, se hvor de er, send meldinger, teleporter dem og endre egenskapene deres.
---

# Spillere

En plugin viser til en spiller med et handle av typen `Player`. Håndterere får et slikt handle fra hendelsen (`e.player("player")`), og du kan slå opp spillere med `server_players`, `player_by_name` og `player_by_uuid`. Et handle gjelder én økt. Når spilleren logger ut, svarer `player_online` nei, og de andre kallene gir feilen `stale_handle`.

En spiller på dødsskjermen er fortsatt pålogget. Du kan lese inventaret, maten, erfaringen og advancements, men kall som endrer dem eller bruker spillerens entitet, gir feilen `stale_handle` til spilleren gjenoppstår. Eldre versjoner av Calcite avviser også lesingen.

Importer `calcite.player_history.{PlayerHistory}` og kall `try PlayerHistory.read(ctx, player)` i en region-, server- eller livebehandler for å lese data om en spiller i live. Du får poengene på dødsskjermen, sovetid, utmattelse, forrige spillmodus hvis den er kjent, om spilleren har sett rulleteksten og advarslene fra sculk-skrikere. Både det siste dødsstedet og det valgte startpunktet kan mangle. Dimensjons-ID og blokkposisjon forteller ikke om det er trygt å gjenoppstå der.

Kallet leser hele NBT-objektet til enheten én gang. De samme grensene for region og 1 MiB gjelder som for `entity_nbt_read`. Bruk resultatet om igjen i samme kall. Har du allerede objektet, bruk `PlayerHistory.from_nbt(tag)`.

```calx
import calcite.{AbiError, GAME_MODE_ADVENTURE, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell, to_bytes}
import std.nbt.{Tag}

@plugin(id: "lobby", name: "Lobby", version: "0.1.0")
pub struct Lobby {
    join: Join
}

// Everyone joins in adventure mode, on the lobby team, with bread in the
// first hotbar slot if it's empty.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    if try ctx.player_game_mode(player) != GAME_MODE_ADVENTURE {
        try ctx.player_set_game_mode(player, GAME_MODE_ADVENTURE)
    }
    try ctx.team_create(String("lobby"))
    try ctx.player_set_team(player, String("lobby"))
    let bag = try ctx.player_inventory(player)
    if (try ctx.inventory_get(bag, 0)).is_empty() {
        var bread = LinkedMap<String, Tag>()
        bread.insert(String("id"), Tag.String(String("minecraft:bread")))
        bread.insert(String("count"), Tag.Int(3))
        try ctx.inventory_set(bag, 0, to_bytes(Tag.Compound(bread)))
    }
    let name = try ctx.player_name(player)
    try tell(ctx, player, Text.plain("Welcome, {name}"))
}
```

Pluginen ber om `events`, `player_admin` og `world_write` i `plugin.toml`. Disse rettighetene gis på forespørsel.

Endringer legges i kø og utføres i rekkefølge når håndtereren returnerer. Senere lesinger i samme kall ser de fleste av dem med en gang. Derfor gir `player_game_mode` den nye spillmodusen rett etter `player_set_game_mode`. Unntakene, som erfaring, prefikser, suffikser og skins, er nevnt nedenfor.

## Regioner {#regions}

De fleste kall virker bare på spillere i regionen kallet kommer fra. For andre spillere får du `out_of_region`. Håndtereren for en hendelse som gjelder en spiller, kjører i spillerens region. Oppslag (`player_by_name`, `player_by_uuid`, `player_online`, `player_name`, `player_uuid`) virker i alle regioner, i den globale instansen og på nettverkstråden.

## Finn spillere {#finding-players}

| Kall | Resultat | Mulige feil |
| --- | --- | --- |
| `player_by_uuid(uuid)` | Den påloggede spilleren med oppgitt UUID, ellers en spiller serveren har sett før. | `not_found`. `wrong_phase` ved innlasting. |
| `player_by_name(name)` | Samme oppslag etter navn, uten forskjell på store og små bokstaver. | `not_found`. `wrong_phase` ved innlasting. |
| `player_online(player)` | Om spilleren var pålogget ved starten av ticken. Et handle fra en tidligere økt regnes som frakoblet. | `wrong_phase` ved innlasting. |
| `player_name(player)` | Spillernavnet. | `stale_handle` for en spiller serveren ikke kjenner. |
| `player_uuid(player)` | Spillerens UUID. | `stale_handle`. |
| `player_locale(player)` | Språket klienten bruker, for eksempel `en_us`. Virker også på nettverkstråden for alle påloggede spillere. | `stale_handle`. `out_of_region` i en region eller den globale instansen for en spiller i en annen region. |

Et handle for en frakoblet spiller som serveren har sett før, virker bare med `player_name`, `player_uuid` og `player_online`.

## Kontoprofiler {#account-profiles}

Fra API 1.160 kan du bare legge oppslag med `player_profile_by_name` eller `player_profile_by_uuid` i kø fra `GlobalCtx` eller fra `ServerCtx` med `whole_world`. Be først om `events` og `net_http` og abonner på `"player_profile_result"`. Navn kan bestå av 1 til 16 ASCII-bokstaver, sifre eller understreker.

Leverandører, tjenestebehandlere, kommandoforslag og live-instanser kan ikke legge oppslag i kø. Det samme gjelder i `server_stopping` og ved utlasting. Hvis en kommando svarer med en feil, forkaster serveren oppslagene kommandoen la i kø.

Hvert oppslag som blir godkjent, gir en positiv `i64`-verdi som svarer til `request` i hendelsen. Serveren tar høyst 4 forespørsler fra køen per tick og sender høyst 1 til kontotjenestene. Hver forespørsel teller med i grensene på 8 per plugin og 64 for hele serveren frem til resultatet er ferdig levert. En full kø gir `budget_exceeded`.

Leveringen stopper når pluginen lastes på nytt eller deaktiveres. Pågående tjenestekall beholder plassen til serveren har hentet svarene.

Oppslagene deler et mellomlager for profiler med `/fetchprofile`. Det har begrenset plass. Et navneoppslag kan lese en gyldig kobling til en UUID. Det oppretter ingen frakoblede identiteter og endrer verken lagrede brukere eller rekkefølgen etter siste bruk. Bruk `cache_only: true` for å unngå nettverkskall.

Les hendelsen med `ProfileResult.read(e)`. Ved `ok` inneholder `profile` UUID, navn og egenskaper med eventuelle signaturer. Egenskapene følger rekkefølgen i hendelsen, som kan avvike fra svaret fra tjenesten. `cached` gjelder også for lagrede negative svar. `not_found` betyr at ingen konto passer, eller med `cache_only` at mellomlageret ikke har noe. `io_error` betyr at kontotjenestene sviktet, og det sier ingenting om kontoen. Når de avviser en forespørsel fordi det var for mange, sender serveren dem ingen oppslag på 60 sekunder, og etter tre feil på rad ingen på 30 sekunder. Et oppslag som trenger dem, får `io_error` med en gang i den tiden. I hendelsen betyr `budget_exceeded` at profilen var for stor til å sendes.

Dette eksemplet trenger også `commands`. Den som kjører kommandoen, får nummeret på forespørselen. Serveren logger antall egenskaper eller statusen for resultatet.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Text}
import calcite.profiles.{ProfileResult}

@plugin(id: "profilecheck", api: "1.160")
pub struct ProfileCheck {
    lookup: Lookup
    ready: Ready
}

@command("cachedprofile")
pub fn lookup(ctx: GlobalCtx, name: String) -> Text ! Text {
    let request = try ctx.player_profile_by_name(name, cache_only: true)
    return Text.plain("Queued request {request}")
}

@on("player_profile_result")
pub fn ready(ctx: GlobalCtx, e: Event) ! AbiError {
    let result = try ProfileResult.read(e)
    if let profile = result.profile {
        let count = profile.properties.len()
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned {count} properties")
    } else {
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned status {result.status}")
    }
}
```

## Les spillerdata {#reading-a-player}

| Kall | Resultat | Mulige feil |
| --- | --- | --- |
| `player_location(player)` | En `Location` med handlet til verdenen, `x`, `y`, `z`, `yaw` og `pitch`. | `out_of_region`, `stale_handle`. |
| `player_game_mode(player)` | `GAME_MODE_SURVIVAL`, `GAME_MODE_CREATIVE`, `GAME_MODE_ADVENTURE` eller `GAME_MODE_SPECTATOR`. | `out_of_region`, `stale_handle`. |
| `player_abilities(player)` | En `Abilities` med `flags` (1 usårbar, 2 flyr, 4 kan fly, 8 creative med øyeblikkelig knusing av blokker og uten å bruke opp items), `fly_speed` og `walk_speed`. | `out_of_region`, `stale_handle`. |
| `player_experience(player)` | En `ExperienceStatus` med nivået `level`, andelen av måleren som er fylt `progress` og den lagrede totalsummen `total` (`XpTotal`) ved starten av callbacken. Ventende endringer fra `player_give_experience` er utelatt. | `wrong_phase` hvis øyeblikksbildet mangler. `out_of_region`, `stale_handle`. |
| `player_enchantment_seed(player)` | Frøet et trolldomsbord lager denne spillerens tilbud fra, slik det var ved starten av callbacken. | `wrong_phase` hvis øyeblikksbildet mangler. `out_of_region`, `stale_handle`. |
| `player_advancement_done(player, id)` | Om spilleren har fullført en advancement som `minecraft:story/root`. Bare en kjent, ufullført advancement gir `false`. | `bad_argument` ved ugyldig ID og `not_found` ved ukjent advancement. `wrong_phase` hvis øyeblikksbildet mangler. `out_of_region`, `stale_handle`. |
| `player_advancement(player, id)` | Hvor langt spilleren er kommet i en advancement, med tidspunktet for hvert kriterium. `AdvancementProgress.read` tolker det: se [Advancements](#advancements). | `bad_argument`, `not_found`, `budget_exceeded`, `unsupported`, `out_of_region`, `stale_handle`. |
| `player_entity(player)` | Spillerens `Entity` til bruk med `entity_snapshot`. Den blir ugyldig når spilleren respawner, bytter verden eller logger ut. | `unsupported` før spillerens entitet finnes. `out_of_region`, `stale_handle`. |
| `player_inventory(player)` | Spillerens inventar for dette kallet. Se [Inventar](inventories.md). | `out_of_region`, `stale_handle`. |
| `player_selected_slot(player)` | Indeksen til spillerens valgte plass på hotbaren, fra `0` til `8` (som plassene på hotbaren i `player_inventory`). | `out_of_region`, `stale_handle`. |
| `player_merchant(player)` | En `Merchant` for den åpne handelsmenyen med selgerens `entity`, landsbyboerens `xp` og `level` for handel samt `flags` (1 landsbyboer i stedet for vandrende handelsmann, 2 har en arbeidsplass). For en vandrende handelsmann er `xp` og `level` lik 0. | `not_found` når ingen handelsmeny er åpen. `out_of_region`, `stale_handle`. |

Bruk `player_chunk_sent(player, chunk_x, chunk_z)` for én chunk. For flere kaller du `player_sent_chunks(player)` én gang og bruker `contains(x, z)`, `contains_key(key)` eller `next()`. En chunk som venter på første sending mangler selv om serveren allerede følger entitetene der. Ingen av kallene laster chunks eller venter på klienten. Øyeblikksbildet endres ikke. En chunk som må sendes på nytt regnes ikke som sendt mens den venter. I `chunk_watch` i en live-instans regnes ikke chunkene som er i ferd med å gå ut, ennå.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.sent_chunks.{SentChunks}

pub fn visible(ctx: RegionCtx, p: Player) -> i32 ! AbiError {
    var chunks = try SentChunks.read(try ctx.player_sent_chunks(p))
    var count = 0
    while let chunk = chunks.next() {
        if chunk.z < 0 { count += 1 }
    }
    return count
}
```

Hvert resultat av `next()` har verden, X og Z. `key()` legger X i de 32 laveste bitene og Z i de 32 høyeste. Bruk `rewind()` for å begynne på nytt. Gir `stale_handle` for en spiller som har gått eller som døde og ikke er i noen verden, `out_of_region` for en i en annen region, `wrong_phase` mens klienten konfigureres på nytt eller spilleren bytter verden, `not_found` mens visningen holdes tilbake ved opptak eller avspilling, og `unsupported` i et kall som ikke når tilkoblingen.

## Oppskriftsbok {#recipe-book}

Bruk `RecipeBook.read(ctx, player)` i et region-, server- eller live-kall som kan lese spillerens entitet. Kallet leser hele den sammensatte taggen én gang, med grensen på 1 MiB fra `entity_nbt_read`. Har du allerede taggen, kan du bruke `RecipeBook.from_nbt(tag)`.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.recipe_book.{RecipeBook}

pub fn highlighted(ctx: RegionCtx, player: Player, id: String) -> bool? ! AbiError {
    let book = (try RecipeBook.read(ctx, player)) else return none
    return some(book.highlighted.contains(id))
}
```

Mangler `recipeBook`, får du `none`. En tom bok har to tomme mengder. `known` inneholder oppskriftene spilleren har lært, og `highlighted` inneholder dem som fortsatt er merket for visning. Begge beholder den lagrede rekkefølgen på ID-ene med navnerom. Etter en ny innlasting kan begge fortsatt inneholde ID-er for fjernede oppskrifter. Selv om spilleren kjenner en oppskrift, er det ikke sikkert at spilleren kan lage gjenstanden.

For `crafting`, `furnace`, `blast_furnace` og `smoker` viser `open` og `filtering` om fanen er åpen og om spilleren har valgt å vise bare oppskrifter som kan brukes nå.

## Advancements {#advancements}

`calcite.advancements` leser advancementene serveren har lastet inn, etter at alle datapakker er tatt i bruk, og hvor langt en spiller er kommet i en av dem. Bruk det i et region-, server- eller live-kall med API 1.171.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.advancements.{Advancement, AdvancementProgress}

pub fn to_go(ctx: RegionCtx, player: Player) -> String ! AbiError {
    let goal = try Advancement.read(ctx, "minecraft:adventure/adventuring_time")
    let progress = try AdvancementProgress.read(ctx, player, goal.id)
    if progress.done { return String("Done") }
    return "{progress.remaining().len()} of {goal.criteria.len()} criteria to go"
}
```

`Advancement.ids(ctx)` lister ID-en til hver innlastede advancement, også de som hører til oppskrifter. `Advancement.read` gir en advancements `name` slik chatten viser det, dens `criteria` og plassen i treet med `parent`, `root` og de direkte `children`. `requirements` har grupper med kriterier, og spilleren trenger ett fra hver. `display` er `none` hvis advancementen aldri vises. `root` er `none` hvis en forgjenger ikke er lastet inn.

`AdvancementProgress.read` sier med `done` om spilleren er ferdig. `awarded()` og `remaining()` deler opp kriteriene, og `obtained(criterion)` gir tidspunktet i millisekunder siden 1970 UTC. Spillet lagrer hele sekunder, så millisekundene forsvinner når spilleren kobler til igjen eller datapakkene lastes inn på nytt. Begge resultatene er kopier. Les dem på nytt etter en endring.

En ukjent advancement gir `not_found`, og en ugyldig ID gir `bad_argument`. Et resultat over 1 MiB gir `budget_exceeded`, og et kall som ikke når serverens data eller spillerens tilkobling, gir `unsupported`. Kallene bak dette er `advancement_list`, `advancement_info` og `player_advancement`.

En native plugin kan også endre framgangen i sin [live-instans](live-instance.md#players). Der gir `progress.award(ctx, criterion)` spilleren et kriterium, og `progress.revoke(ctx, criterion)` tar det tilbake. Begge returnerer om noe ble endret. Belønninger blir værende når et kriterium tas tilbake.

## Endre en spiller {#changing-a-player}

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `player_send(player, text, overlay)` | Sender en systemmelding eller en linje over hotbaren når `overlay` er true. `text` er en NBT-tekstkomponent laget med `Text.component`. `tell` pakker inn kallet. | `bad_layout` hvis `text` ikke er NBT, `bad_argument` hvis den ikke er en tekstkomponent eller er over 1 MiB. `stale_handle` hvis spilleren er på vei ut. |
| `player_teleport(player, to)` | Flytter spilleren til en `Location`. Innenfor regionen skjer det straks. Ellers overføres spilleren til målregionen når chunkene der er lastet inn. Krever `world_write`. | `bad_argument` hvis en koordinat eller vinkel ikke er endelig, hvis X eller Z ligger utenfor [−30 000 000, 30 000 000), eller hvis Y ligger utenfor [−20 000 000, 20 000 000). `bad_handle` hvis `to.world` ikke er en verden. `stale_handle` for en verden som ikke er lastet inn, eller for en spiller som er død, respawner eller er på vei ut. `denied` i en håndterer for `"player_teleport"`. Der endrer du i stedet feltet `to` i selve hendelsen. |
| `player_teleport_request(player, to)` | Be om å teleportere en spiller når målchunkene er klare. Krever abonnement på `player_teleport_result`. Forespørselen venter på barrieren også innenfor én region. Gir `wrong_phase` utenfor eget kall eller uten abonnement og `budget_exceeded` når 8 reiser venter for denne spilleren eller 256 på serveren, alle plugins medregnet. | Samme kontroll av spiller og mål som `player_teleport`. Krever `world_write`. |
| `player_move_by(player, by)` | Flytter spilleren en avstand i verdenen de er i, slik `/tp @s ~100 ~ ~` gjør. Spillet deres legger den til der de er akkurat da, så de fortsetter å gå og se seg rundt, noe `player_teleport` avbryter. Bruk den mellom to steder som ser like ut. Krever `world_write`. | Feilene til `player_teleport`, med `bad_argument` hvis en del av avstanden ikke er endelig, eller hvis den fører utenfor disse grensene. |
| `player_teleport_cost(player, to, levels)` | Legger en teleportering i kø til en pris av `levels` erfaringsnivåer. Krever `world_write`. Null fungerer som `player_teleport`. En betalt reise sjekker saldoen på nytt og trekker nivåer først ved ankomst. Koordinatene i ønsket verden kan endres. Avbrutt reise, endret målverden, en ulastet målchunk eller for få nivåer ved avreise gir ingen trekk. | Feilene fra `player_teleport` pluss `bad_argument` ved negativ pris, `denied` ved for få nivåer når reisen bestilles og `wrong_phase` hvis øyeblikksbildet av erfaringen mangler. |
| `player_teleport_cost_points(player, to, points)` | Legger en teleportering i kø til en pris av `points` erfaringspoeng, som er verdt det samme på alle nivåer. Poengene opp til spillerens nivå og dem i linjen teller, ikke `total`. Ellers som `player_teleport_cost`: trekker først ved ankomst og krever `world_write`. | Feilene fra `player_teleport_cost`, med `denied` ved for få poeng når reisen bestilles. |
| `player_set_game_mode(player, mode)` | Endrer spillmodusen som med `/gamemode`. Krever `player_admin`. | `bad_argument` for ukjent spillmodus. |
| `player_heal(player, amount)` | Helbreder en levende spiller i regionen opptil gjeldende maksimal helse når kallet lykkes. Krever `world_write`. Den vanlige helsepakken melder fra om endringen. Kan kalles fra `item_consumed`. | `bad_argument` for en negativ eller ikke-endelig verdi. Gjenoppliver ikke døde spillere. |
| `player_spin_attack(player, ticks, damage, item)` | Starter et spinnangrep på 1 til 1200 tikk for en levende spiller etter et vellykket kall. Et nytt angrep erstatter det forrige, også et fra en trefork, og 0 tikk avslutter det. Bruk en endelig, ikke-negativ grunnskade. Send en NBT-stabel eller en tom bytesekvens for å angripe uten våpen. Kopien sliter ikke på gjenstandene i hendene. En øks sendt på denne måten setter ikke et skjold ut av spill, og i et angrep uten våpen kan et sverd i hovedhånden fortsatt gi et feiende slag. Kallet gir ingen skyv, løft eller lyd. Angrepet slutter ved treff, når tiden er ute eller når spilleren blir tilskuer. Krever `world_write`. | `denied` for tilskuere og spillere som rir, unntatt med 0 tikk. `bad_argument` ved ugyldige verdier, `bad_layout` for byte som ikke er NBT. `stale_handle` for en spiller som er død eller på vei ut, `out_of_region` for en som ikke er her, `unsupported` for en uten entitet. `wrong_phase` hvis serveren ikke kan lese en stabel ennå. Forespørselen forkastes ved feil, gjenoppståelse eller bytte av verden. |
| `player_give_experience(player, points)` | Gir en levende spiller i regionen erfaringspoeng når kallet lykkes, som med `/xp add <player> <points> points`. Nivået, erfaringslinjen og totalsummen oppdateres og sendes til klienten igjen. Negativ `points` trekker fra poeng ned til 0. Krever `world_write`. | `stale_handle` eller `out_of_region` hvis spilleren ikke er her eller mangler en entitet. |
| `player_give_levels(player, levels)` | Gir hele nivåer når kallet lykkes, som `/xp add <player> <levels> levels`. Linjen er like full som før. Negativ `levels` fjerner nivåer, ned til nivå 0 og en tom linje. Krever `world_write`. | `stale_handle` eller `out_of_region` hvis spilleren ikke er her eller mangler en entitet. |
| `player_set_experience(player, experience)` | Erstatter nivået, linjen og den lagrede totalen. Send inn en `ExperienceStatus` du leste tidligere, for å sette den nøyaktig tilbake, for eksempel etter et minispill. Spiller ingen nivålyd. Krever `world_write`. | `bad_argument` for et nivå utenfor 0 til 238609311, en fremdrift som ikke er fra 0 og under 1, eller en negativ total. |
| `player_show_experience(player, level, progress)` | Viser et annet nivå og en annen linje bare i spillerens klient, for eksempel en nedtelling. Erfaringen endres ikke. Det blir stående til den virkelige erfaringen sendes neste gang. Vis det `player_experience` leser, for å sette den tilbake. | `bad_argument` for et negativt nivå eller en fremdrift utenfor 0 til 1. |
| `player_set_enchantment_seed(player, seed)` | Setter det frøet når kallet lykkes. Et bord spilleren har åpent, lager tilbudene på nytt i neste tick. Samme gjenstand, frø og bokhyller gir alltid de samme tilbudene. Krever `world_write`. | `stale_handle` eller `out_of_region` hvis spilleren ikke er her eller mangler en entitet. |
| `player_merchant_reset(player)` | Trekker nye tilbud for landsbyboeren spilleren handler med, slik vanilla trekker de første tilbudene for yrket og nivået. Tilbudene og prisene vises når kallet returnerer hvis menyen fortsatt er åpen. Krever `world_write`. Pluginen bestemmer hvilke landsbyboere som kan nullstilles. Les `player_merchant` først. | `not_found` hvis ingen handelsmeny er åpen. `bad_argument` for menyen til en vandrende handelsmann. |
| `player_merchant_preview(player, channel)` | `world_write`, `modded_clients`. Reserverer framtidige tilbud og sender en forhåndsvisning hvis menyen til samme landsbyboer fortsatt er åpen og klienten har meldt inn kanalen. Nyttelasten er 0 hvis listen er tom, ellers 1 etterfulgt av tilbudene i vanilla-format. Tilbudene lagres og blir tilgjengelige ved nivåopprykk. Uten `protocol` i `plugin.toml` får du `unsupported`. Tilbudene trekkes der landsbyboeren står ved forhåndsvisningen. Prisene tar ikke hensyn til omdømme eller Landsbyens helt. Ved nullstilling kan utforskerkart fra grunnspillet trekkes på nytt frem til nivået låses opp. Da søker serveren i bakgrunnen fra landsbyboerens nåværende posisjon. Karttilbudene vises når kartene er klare. Hvis serveren ikke finner et mål, prøver den et annet ubrukt tilbud fra samme sett. Bare grunnspillets kartmodifikator med påfølgende forkastingsfilter utsettes. Andre datapakker kan fortsatt søke i samme tikk. Grupper med kart som allerede er laget, beholdes. For store nyttelaster utelates uten feilmelding. Be om ny forhåndsvisning etter nullstilling og nivåopprykk. | `not_found` uten åpen meny eller registrert kanal. `bad_argument` for en omreisende handelsmann. `denied` hvis pluginen ikke kan bruke kanalen. |
| `player_set_abilities(player, abilities)` | Endrer evnene og sender dem til klienten. Krever `player_admin`. | `bad_argument` for flagg over 15, flyging uten flygetillatelse eller hastighet utenfor 0 til 1. |
| `player_kick(player, reason)` | Kobler fra en spiller med en grunn, som `/kick` gjør. Frakoblingen settes i kø: når håndtereren eller callbacken som gjorde kallet returnerer, fyrer `player_kick` som for `/kick`, og en avbrudd beholder spilleren her. Kalleren ser utfallet i sin egen `player_kick`-håndterer. Krever `player_admin`. | `bad_argument` eller `bad_layout` hvis grunnen ikke er en NBT-tekstkomponent. `denied` i en håndterer for `"player_kick"` eller `"player_transfer"`. `stale_handle` hvis spilleren er på vei ut. |
| `player_transfer(player, server, port)` | Sender spilleren til en annen server som med `/transfer`. Overføringen legges i kø. Når håndtereren eller callbacken som ba om overføringen, returnerer, utløses `"player_transfer"` som ved `/transfer`. En avbrytelse stopper overføringen. Den som kaller, ser resultatet i sin egen håndterer for `"player_transfer"`. Krever `player_admin`. | `bad_argument` for tom `server`, lengde over 32 767 byte eller port utenfor 1 til 65 535. `denied` i en håndterer for `"player_transfer"`. `stale_handle` for en spiller på vei ut. |
| `player_change_server(player, server)` | Sender spilleren til en annen server i [nettverket](../guide/network.md), angitt med ID-en i `network.toml`, på forbindelsen spilleren allerede har. Flyttingen legges i kø. Når håndtereren eller callbacken som ba om den, returnerer, utløses `"player_change_server"`. En avbrytelse stopper flyttingen. Spilleren spiller videre her til den andre serveren har plass. Har den ikke det, blir spilleren her og får vite hvorfor i chatten. Krever `player_admin`. | `not_found` for en server som ikke er med i nettverket. `bad_argument` for denne serveren. `denied` i en håndterer for `"player_change_server"` eller `"player_transfer"`. `stale_handle` for en spiller på vei ut. |
| `player_connection(player)` | Henter spillerens tilkobling for [egendefinerte nyttelaster og råpakker](raw-packets.md). I håndterere for `player_login` og `configuration_start` virker det også for spilleren hendelsen gjelder, selv om spilleren ennå ikke er pålogget. | `stale_handle` når spilleren er frakoblet eller på vei ut. |
| `connection_player(connection)` | Det motsatte, på nettverkstråden: spilleren på tilkoblingen kallet gjelder, for eksempel den som sendte en egendefinert nyttelast. | `wrong_phase` utenfor et nettverkskall, eller før tilkoblingen er i spill. |

`calcite.experience` gjør utregningene. `spendable(xp)` gir poengene en spiller kan bruke, `to_reach(level)` poengene det tar å nå et nivå, `needed(level)` poengene fra et nivå til det neste, og `from_points(points)` den `ExperienceStatus` de utgjør. `spend(ctx, player, points)` trekker poengene bare hvis spilleren har råd, og sier om den gjorde det. Kall den én gang per spiller i hvert kall, siden den ikke ser endringer som fortsatt venter. `drop_points(ctx, world, at, points)` slipper kuler for så mye.

En teleportering utløser `"player_teleport"` med en `cause`: en kommando, en enderperle, en chorusfrukt, en portal eller en plugin.

## Tellere og siste dødssted {#counters-and-last-death}

`player_counters(player)` leser alt serveren teller for en spiller på én gang. En `CounterEdit` fra `calcite.player_counters` endrer det. Begge krever API 1.177.

| Felt | Hva det teller | Kan endres til |
| --- | --- | --- |
| `idle_ms` | Millisekunder siden spilleren sist gjorde noe, slik `player-idle-timeout` teller dem. | 0, med `mark_active`. |
| `attack_ticks`, `attack_period` | Ticks siden angrepsstyrken sist begynte på nytt, og ticks til et fullt angrep med spillerens angrepsfart. `attack_strength(counters)` gir andelen neste angrep får, fra 0 til 1. | 0 ticks, med `restart_attack`. |
| `experience_cooldown` | Ticks til spilleren kan ta en ny erfaringskule. | En negativ verdi hindrer spilleren i å plukke opp kuler til den endres. Den blir 0 igjen ved respawn (også etter rulleteksten), ved pålogging og etter en hot restart. |
| `exhaustion` | Utmattelse fra sult. Over 4 trekker neste tick fra 4 og bruker ett metningspoeng, eller ett matpoeng når metningen er brukt opp. | 0 til 40. |
| `food_timer` | Ticks mot neste gang mat helbreder eller sult skader spilleren. | Bare lesing. |
| `warning_level`, `since_warning`, `warning_cooldown` | Advarsler fra sculkskrikere, ticks siden den siste og ticks til den neste kan telle. Etter 12 000 ticks uten noen går nivået ned med 1. | 0 til 4 for nivået, 0 eller mer for ticks. `warn` legger til en advarsel slik en sculkskriker gjør. |

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_counters.{CounterEdit, attack_strength}

// In `player_attack_entity`, a parry costs the attacker their attack strength and leaves them hungrier.
pub fn parried(ctx: RegionCtx, attacker: Player) -> bool ! AbiError {
    let now = try ctx.player_counters(attacker)
    if attack_strength(now) < 0.9f32 { return false }
    let tired = (now.exhaustion + 2.0f32).min(40.0f32)
    try CounterEdit { restart_attack: true, exhaustion: some(tired) }.apply(ctx, attacker)
    return true
}
```

Kall `parried` fra `"player_attack_entity"`, som utløses før slaget. Ved `"entity_damage"` har slaget allerede nullstilt angrepsstyrken, og `parried` gir `false`. Endringen gjøres også før slaget, så `restart_attack` svekker det samme slaget.

En endring krever `world_write`. Når kallet har lyktes, gjør serveren hele endringen så snart hendelsen eller [trinnet](worlds-and-blocks.md#when-blocks-are-set) er over. Fram til da leser samme kall og senere håndterere fortsatt de gamle verdiene. Hvis to av dem øker samme teller, gjelder derfor bare den siste endringen. En tom endring eller en verdi utenfor området gir `bad_argument`. En spiller i en annen region gir `out_of_region`, og en som har dratt, eller som døde og ikke er i noen verden, gir `stale_handle`. Klienten får ikke vite det, og angrepsindikatoren der teller selv. Uten SDK-en tar `player_counters_edit` de samme endringene som en post med én bit for hver.

`player_food_rates(player)` leser hvor ofte mat helbreder en spiller og sult skader spilleren. `player_set_food_rates(player, rates)` endrer det bare for denne spilleren.

| Felt | Ticks mellom | Normalt |
| --- | --- | --- |
| `saturated_heal_period` | Helbredelser ved 20 mat så lenge det er metning igjen. | 10 |
| `heal_period` | Andre helbredelser, som krever 18 mat eller mer. | 80 |
| `starve_period` | Skader ved 0 mat. | 80 |

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_counters.{normal_food_rates}

// Food heals someone resting at an inn twice as often, until they leave it.
pub fn rest(ctx: RegionCtx, player: Player, resting: bool) ! AbiError {
    var rates = normal_food_rates()
    if resting { rates.heal_period = 40 }
    try ctx.player_set_food_rates(player, rates)
}
```

Endringer krever `world_write`. Når kallet har lyktes, endres alle tre verdiene samtidig så snart hendelsen eller trinnet er over. Samme kall og senere håndterere leser de nye verdiene med en gang. Les dem derfor først hvis du vil endre én og beholde de andre. En verdi under 1 feiler med `bad_argument` og endrer ingenting. Det `food_timer` har talt, blir stående, så en kortere periode kan være over ved neste tick. Uansett hvor kort `starve_period` er, går det minst 10 ticks mellom hver gang sult skader en spiller. Den egne helbredelsen i fredelig vanskelighetsgrad og spillregelen `natural_health_regeneration` virker som før.

Verdiene beholdes når spilleren bytter verden, forlater End eller går tilbake til konfigurasjonen, og når pluginen slås av. Etter en død, ved pålogging og etter en hot restart har spilleren de normale igjen, som `normal_food_rates()` gir. De lagres aldri.

Bruk `"player_join"` og `"hot_restart_adopt"` for å sette verdiene eller en negativ `experience_cooldown` på nytt. `"player_respawn"` utløses før den nye spilleren finnes, så det du setter der, feiler med `stale_handle` eller går tapt. Planlegg i stedet en [oppgave for spilleren](tasks-and-messages.md#tasks) der, med en `delay` på 1.

`player_set_last_death(player, world, pos)` endrer stedet i `PlayerHistory` der en spiller sist døde. Send `none` og `BlockPos {}` for å glemme det. Klienten får vite det neste gang spilleren kobler til, gjenoppstår eller bytter verden, og fra da av peker et gjenfinnerkompass dit. Verdenen må være lastet, og Y må være fra -2048 til 2047. Krever `world_write`.

## Banne spillere {#player-bans}

Disse kallene krever `moderation` og virker bare i kommandoer og planlagte callbacks i den globale instansen (`wrong_phase` ellers). De leser og endrer de samme utestengelsene som `/ban` og `/pardon`, etter UUID, så spilleren trenger ikke å være pålogget.

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `player_ban_create(uuid, name, expires, reason)` | Banner en spiller når kallet har returnert. `expires` er Unix-tid i millisekunder, rundet opp til et helt sekund, eller 0 for en permanent utestengelse. Med tom `reason` brukes serverens egen begrunnelse. | `bad_argument` for et navn som ikke er et gyldig spillernavn, en begrunnelse over 4096 byte, eller en `expires` som er passert eller ligger etter år 9999. `conflict` når spilleren allerede er bannet, eller når en annen endring av utestengelsen venter. |
| `player_ban_read(uuid)` | Den aktive utestengelsen som en sammensatt NBT-tagg: `entry`, `name`, `source` og `created`, pluss `expires` og `reason` når de finnes. Endringer fra dette kallet er ikke med. | `not_found` når spilleren ikke er bannet. |
| `player_ban_pardon(uuid, entry)` | Opphever utestengelsen som har tokenet `entry` fra `player_ban_read`. Dermed kan ikke en plugin oppheve en utestengelse den ikke har sett. Et token gjelder til serveren starter på nytt. | `not_found` når spilleren ikke er bannet. `conflict` for en annen oppføring, eller når en annen endring venter. |

Når en midlertidig utestengelse er over, går den første innloggingen videre til de andre kontrollene, for eksempel hvitelisten.

`/tempban` banner noen i et antall minutter:

```calx
import calcite.{GlobalCtx, Player}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text, now_millis}

@plugin(id: "tempban", name: "Temporary bans", version: "0.1.0")
pub struct TempBan {
    use_tempban: UseTempBan
    tempban: Tempban
}

@permission("tempban.use", default: Access.Op, level: 3)
pub struct UseTempBan {}

@command("tempban", requires: "tempban.use")
pub fn tempban(ctx: GlobalCtx, who: Player, minutes: i32) -> Text ! Text {
    if minutes < 1 { fail Text.plain("Give at least one minute.") }
    let name = try ctx.player_name(who)
    let until = (try now_millis(ctx)) + i64(minutes) * 60000
    try ctx.player_ban_create(try ctx.player_uuid(who), name.copy(), until, String("Take a break."))
    return Text.plain("Banned {name} for {minutes} minutes.")
}
```

En spiller som er pålogget, blir koblet fra med vanillas melding om utestengelse.

## Lag, prefikser og operatørnivåer {#teams-prefixes-and-operator-levels}

Disse kallene virker i en region eller den globale instansen for alle påloggede spillere.

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `team_create(team)` | Oppretter et lag på poengtavlen hvis det ikke finnes. Laget lagres med verdenen. Krever `world_write`. | `bad_argument` med mindre navnet har 1 til 16 ASCII-tegn bestående av bokstaver, tall, punktum, understrek eller bindestrek. |
| `team_remove(team)` | Fjerner laget og alle medlemskapene. Krever `world_write`. | `bad_argument` for ugyldig navn. |
| `team_format(team, color, prefix, suffix)` | Setter lagfarge (0 til 15, eller −1 for å tilbakestille) og formateringen før og etter medlemmenes navn. Andre laginnstillinger beholdes. Et lag som ikke finnes, ignoreres. Krever `world_write`. | `bad_argument` for ugyldig navn eller farge eller et prefiks eller suffiks over 256 byte. |
| `player_set_team(player, team)` | Flytter spilleren til et lag eller ut av laget ved `""`. Et lag som ikke finnes, ignoreres. Krever `world_write`. | `bad_argument` for ugyldig navn. `stale_handle` for en frakoblet spiller. |
| `player_set_prefix(player, prefix)` | Viser formatert tekst foran spillernavnet i chatten, i spillerlisten og over hodet til du fjerner den med `""`. Verken lag eller signert chat endres. Krever `virtual`. | `bad_argument` ved mer enn 256 byte. `stale_handle`. |
| `player_set_prefix_layer(player, prefix)` | Det samme for et midlertidig prefiks som `[AFK]`, som legges i et eget lag utenom grunnprefikset. Det nyeste laget står før eldre lag og grunnprefikset. Et oppdatert lag beholder plassen sin, og `""` fjerner bare laget til denne pluginen. Lagene forsvinner når spilleren kobler fra, eller når pluginen lastes ut eller lastes inn på nytt. Krever `virtual`. | `bad_argument` ved mer enn 256 byte. `stale_handle`. |
| `player_prefix(player)` | Prefikset spilleren har fått av plugins, med alle prefikslagene, som en NBT-tekstkomponent. Lag på poengtavlen og endringer som fortsatt står i kø, er ikke med. | `stale_handle`. |
| `player_set_suffix(player, suffix)` | Viser markering etter navnet på spilleren i chatten og i tab-listen, etter det laget legger til. Teksten over hodet er en egen linje over navnet, så der står det etter prefikset. Den endrer verken lag eller signert chat. Bare suffikset fra én plugin vises om gangen: den siste som setter et, erstatter det fra en annen plugin, og `""` fjerner bare det fra denne pluginen. Krever `virtual`. | `bad_argument` over 256 byte, eller med et kontrolltegn som et linjeskift. `stale_handle`. |
| `player_suffix(player)` | Suffikset pluginer har gitt spilleren, som en NBT-tekstkomponent. Lag og endringer som fortsatt står i kø, er ikke med. | `stale_handle`. |
| `player_set_op_level(player, level)` | Gir spilleren et operatørnivå fra 0 til 4 til det fjernes, spilleren kobler fra eller pluginen lastes ut. `ops.json` endres ikke. Krever `session_op`. | `bad_argument` utenfor 0 til 4. `stale_handle`. |
| `player_clear_op_level(player)` | Fjerner operatørnivået fra pluginen og gjenoppretter spillerens lagrede nivå. Krever `session_op`. | `stale_handle`. |

En plugin får `session_op` når manifestet ber om det, med mindre operatøren nekter det. Med `require-trusted-plugins=true` kreves det en `grant` i `plugins/capabilities.toml`, også for en plugin i `trusted-plugins`. Se [rettigheter](capabilities-and-budgets.md#capabilities).

Et prefiks og et suffiks varer til de fjernes, spilleren går eller pluginen slås av, og blir værende når pluginen lastes inn på nytt. En hot restart fjerner dem også, og `"player_join"` utløses ikke etter en. Sett derfor begge når en spiller logger på, ved `"hot_restart_adopt"` og hver gang rangen endres. Å sette det som allerede er der, sender ingenting.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.attrs.{Access, on, permission, plugin}
import calcite.kit.{Event, has_permission}

@plugin(id: "badges", name: "Badges", version: "0.1.0", api: "1.26")
pub struct Badges {
    staff: Staff
    member: Member
    join: Join
    back: Back
}

@permission("badges.staff", default: Access.Op)
pub struct Staff {}

@permission("badges.member", default: Access.Everyone)
pub struct Member {}

// `[Staff] Steve *` in chat and the tab list. Call it again when a rank changes.
fn show(ctx: RegionCtx, player: Player) ! AbiError {
    let staff = try has_permission(ctx, player, "badges.staff")
    let member = try has_permission(ctx, player, "badges.member")
    try ctx.player_set_prefix(player, if staff { "<red>[Staff]</red> " } else { "" })
    try ctx.player_set_suffix(player, if member { " <gold>*</gold>" } else { "" })
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}

// A hot restart brought them along without a join.
@on("hot_restart_adopt")
pub fn back(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}
```

## Midlertidige allierte {#temporary-allies}

Fra API 1.112 kan en plugin med `world_write` gi en spiller i sin region våpenhvile med et lag på resultattavlen. For eksempel lar `ctx.player_set_ally_rule(player, "camp:visit", "keepers")` en gjest passere vaktene. Lagets skapninger og rustningsstativer regnes som allierte når spillet sjekker dette, blant annet ved valg av mål og sveipeangrep. De fleste mobber som alt er etter spilleren, gir opp. De slår ikke tilbake hvis spilleren skader dem, og spillerens kjæledyr er ikke med i våpenhvilen. Spillerens lag, PvP og reglene for direkte skade forblir uendret. Hvis laget mangler, gjelder regelen først når et lag med det navnet finnes.

Bruk en nøkkel på opptil 128 byte i navnerommet til pluginen. Samme nøkkel erstatter regelen. En spiller kan ha fire regler samtidig, medregnet dem fra andre plugins. En femte gir `budget_exceeded`. Senere versjoner kan tillate flere. `player_ally_rules(player)` gir deg reglene dine som en sammensatt NBT-tagg i nettverksformat, for eksempel `{"camp:visit": {team: "keepers"}}`, inkludert ventende endringer i kallet. Senere versjoner kan legge til felt. `player_remove_ally_rule(player, key)` fjerner én regel. Hvis kallet mislykkes, forkastes endringene. Reglene utløper når spilleren kobler fra, pluginen stoppes eller lastes på nytt, eller serveren starter på nytt.

## Skjule spillere og entiteter {#hiding-players-and-entities}

Fra API 1.177 kan en plugin sette hva klienten til en spiller viser av en annen spiller eller en entitet. Ingenting annet endres. En skjult spiller beveger seg, kolliderer, slår og blir slått som før, og kommandoer og selektorer finner spilleren fortsatt.

| Kall | Virkning | Feiler med |
| --- | --- | --- |
| `player_set_view(player, target, view)` | Setter en `PlayerView` for handlet til en spiller eller en entitet. `hidden` viser ingenting, og en spiller er også borte fra tab-listen og lokaliseringslinjen. `unlisted` holder bare en spiller utenfor tab-listen. `shown` avslutter visningen fra denne pluginen. Krever `virtual`. | `bad_argument` for spilleren selv, eller for `unlisted` med en entitet. `out_of_region` hvis spilleren eller entiteten ikke er i denne regionen. `budget_exceeded` over 1024 mål. |
| `player_view(player, target)` | Leser visningen spilleren får i bit 0 til 7 og den fra denne pluginen i bit 8 til 15. Krever `virtual`. | `out_of_region`. `stale_handle`. |
| `player_set_list_order(player, order)` | Setter en spiller på en plass i tab-listen til alle. Høyere tall kommer først, og alle starter på 0. Krever `virtual`. | `bad_argument` under 0. `out_of_region`. |
| `player_list_order(player)` | Leser plassen. | `out_of_region`. `stale_handle`. |

`calcite.visibility` pakker inn disse kallene. Denne funksjonen skjuler noen eller viser dem igjen, og returnerer om mottakeren kan se dem nå:

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.visibility.{hide_player, show_player, view_of_player}

pub fn toggle(ctx: RegionCtx, viewer: Player, other: Player) -> bool ! AbiError {
    if (try view_of_player(ctx, viewer, other)).can_see() {
        try hide_player(ctx, viewer, other)
    } else {
        try show_player(ctx, viewer, other)
    }
    return (try view_of_player(ctx, viewer, other)).can_see()
}
```

I `calcite.visibility` endrer `hide_player` og `show_player` synligheten i verden. `unlist_player` og `list_player` styrer spillerlisten uavhengig av dette. Når begge begrensningene gjelder, er `ours` lik `HiddenUnlisted` og klienten ser `Hidden`. Spilleren forblir utenfor listen når vedkommende vises igjen.

Hver plugin har sin egen visning, og spilleren får den som viser minst. Avslutter du din, er noen fortsatt skjult så lenge en annen plugin skjuler dem. Et `HiddenPlayers`-objekt teller også og holder en spiller utenfor tab-listen uansett visning. En lesing har med det samme kallet har satt.

Skjuling går foran [å vise noe én gang](virtual-objects.md#showing-something-once). Mens en spiller eller entitet er skjult, når ikke utstyr, effekter, hendelser og sprekker som en plugin viser for den, fram til mottakeren, og klienten til mottakeren kan ikke gjøre noe med den via ID-en. Når den vises igjen, får mottakeren den slik den er da.

Mottakeren må være i regionen som kaller, og det må en entitet også. En annen spiller kan være hvor som helst. Vil du skjule noen for alle, setter du det for hver mottaker fra regionen mottakeren er i.

En visning slutter når pluginen stopper eller lastes på nytt, når en av spillerne går, eller når entiteten er borte eller lastet ut. En hot restart viser også alle igjen. Den som kommer inn, er synlig til en plugin skjuler dem, så skjul dem på nytt i `"player_join"`. Det mottakeren rir på, er synlig til de går av.

Det en skjult spiller sier i chatten, kommer fortsatt fram, men uten den signerte profilen. Lyder, partikler, prosjektiler, endringer i blokker og markører på delte kart kan fortsatt merkes. Ikke stol på skjuling alene for å bevare en hemmelighet.

## Titler, mat og bøker {#titles-food-and-books}

Disse krever et manifest for API 1.1 og virker på spillere i regionen kallet kommer fra.

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `player_send_title(player, title, subtitle, fade_in, stay, fade_out)` | Sender tidene, i tick, deretter undertittelen og tittelen. Linjene er tekstkomponenter i NBT. En tom bytesekvens lar linjen stå som den var. | `bad_argument` for en negativ tid, tider som til sammen er over 2 147 483 647, eller en linje som ikke er en tekstkomponent. |
| `player_clear_title(player, reset)` | Fjerner begge linjene, og setter tidene tilbake til klientens egne når `reset` er true. | `out_of_region`, `stale_handle`. |
| `player_set_time(player, mode, ticks)` | Viser denne spilleren en egen tid på døgnet: 1 holder den på `ticks`, 2 holder den `ticks` foran verdenens, og 0 går tilbake til verdenens. Det varer til spilleren går, serveren starter på nytt eller pluginen lastes på nytt. | `bad_argument` for en annen modus, eller `ticks` under 0 i modus 1. `out_of_region`, `stale_handle`. |
| `player_set_weather(player, weather)` | Viser denne spilleren et eget vær: 0 klart, 1 regn, 2 torden eller -1 for verdenens. Det varer like lenge. | `bad_argument` for alt annet. `out_of_region`, `stale_handle`. |
| `player_food(player)` | En `FoodStatus` med `food` (0 til 20) og `saturation` (0 til `food`), inkludert endringer gjort tidligere i dette kallet. | `out_of_region`, `stale_handle`. |
| `player_set_food(player, food, saturation)` | Setter begge verdiene og sier fra til klienten. Utmattelsen endres ikke. Krever `world_write`. | `bad_argument` utenfor disse grensene. |
| `player_open_book(player, book)` | Åpner en ferdigskrevet bok på skjermen uten at spilleren får boken. `book` er en stabel i NBT-format. Klienten sier ikke fra når spilleren blar eller lukker boken, så bruk en [dialog](virtual-objects.md) hvis du trenger en bekreftelse. Krever `virtual`. | `bad_argument` hvis stabelen ikke er en `minecraft:written_book` med `written_book_content`, eller hvis den er over 1 MiB. |

Med `WritableBook` og `WrittenBook` fra `calcite.books` redigerer du en egen kopi. Her lager `.signed` en signert kopi. Utkastet har fortsatt én side, og spilleren ser to. Å åpne boken krever `virtual`. Klienten sier ikke fra når spilleren blar.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.books.{BookPage, BookText, WritableBook}
import calcite.kit.{Text}

pub fn show_guide(ctx: RegionCtx, player: Player) ! AbiError {
    var draft = WritableBook {}
    try draft.add_page(BookText.plain("Welcome"))
    var guide = try draft.signed(BookText.plain("Guide"), "Ridge")
    try guide.add_page(try BookPage.from_text(ctx, Text.parse("<gold>Follow the trail"), none))
    try ctx.player_open_book(player, try guide.build(ctx))
}
```

Begge typene bruker `.read(ctx, item)` for å kopiere bokdata fra en `ItemEdit`. `.write(ctx, mut item)` sjekker boken før den endrer innholdet i redigereren. `.build(ctx)` lager en ny bokstabel. Vil du signere spillerens egen bok og fjærpenn, kaller du `.sign(ctx, mut item)` på `WrittenBook`. Gjenstanden blir en skrevet bok og beholder navnet, beskrivelsen og andre data. `.write` på en bok og fjærpenn gir `bad_argument`. Sidetallene for `.set_page` begynner på 1.

`BookText` har en opprinnelig streng `raw` og en valgfri filtrert streng `filtered`. `BookPage` bruker NBT-tekstkomponenter i begge feltene. En usignert bok kan ha opptil 100 sider med inntil 1024 UTF-16-kodeenheter per side. Tittelen på en signert bok kan ha opptil 32 kodeenheter, og `generation` går fra 0 til 3. Serveren sjekker formaterte sider i signerte bøker.

`player_post_effects` leser den ordnede listen over shadere klienten bruker på verden. `player_set_post_effects` tar en liste med ID-er og `player_change_post_effect` tar én ID og et flagg. Begge sier om listen ble endret. En tom liste fjerner alle effektene. Endringene når vanligvis klienten ved slutten av tikket. `player_resend_post_effects` ber om en ny pakke når kallet lykkes. Endring og ny sending krever `world_write`.

Bruk en navnløs NBT-liste med strenger, opptil 1 024 ID-er og 1 MiB før og etter utfylling av navnerom. En hel ID kan ha opptil 32 767 ASCII-byte. Feilformet NBT gir `bad_layout`, en ugyldig ID eller for stor liste gir `bad_argument`. Hvis en lagret liste er for stor, gir lesing, endring av én oppføring eller ny sending `budget_exceeded`. Du kan fortsatt erstatte eller tømme listen.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "titles", name: "Titles", version: "0.1.0")
pub struct Titles {
    arrive: Arrive
}

// Half a second in, three seconds on screen, one second out.
@on("player_join")
pub fn arrive(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let title = try Text.parse("<gold>Welcome</gold>").component(ctx)
    let below = try Text.plain("Type /help to get started").component(ctx)
    try ctx.player_send_title(player, title, below, 10, 60, 20)
}
```

## Lyder og partikler for én spiller {#sounds-and-particles-for-one-player}

`player_play_sound(player, sound, at, volume, pitch)` og `player_particles(player, particle, at, spread, count, speed)` sender bare til denne spilleren, til et punkt i spillerens verden, uansett hvor langt unna det er. `world_play_sound` og `world_particles` i [Verdener og blokker](worlds-and-blocks.md#sounds-and-particles) sender til alle i nærheten av et punkt. Der står også feilene kallene kan gi. Vil du vise en partikkel med tilleggsvalg, for eksempel farget støv, gir du spilleren til `particle_show`.

## Utstyrsbonuser {#gear-bonuses}

`player_equipment_effects(player, revision, rows)` gir en spiller effekter for utstyret spilleren har på seg. Kallet virker bare i en håndterer for `"player_equipment_changed"` og krever `world_write`. `rows` er en sammensatt NBT-tagg med effekt-ID-er og forsterkere fra 0 til 255. Den erstatter det pluginen ga før. En tom tagg fjerner bonusene.

- Høyst åtte effekter, valgt blant `speed`, `haste`, `strength`, `jump_boost`, `resistance`, `fire_resistance`, `water_breathing`, `night_vision`, `slow_falling` og `dolphins_grace`, alle med `minecraft:` foran.
- De tar slutt når utstyret endres, når spilleren dør eller kobler fra, og når pluginen lastes inn på nytt. De lagres aldri.
- `wrong_phase` i en annen håndterer, `denied` for en annen spiller enn den hendelsen gjelder, `conflict` for en gammel `revision` eller når hendelsen har `unavailable`, `bad_argument` for en annen effekt eller forsterker.

[Hjelpefunksjonene for utstyr](inventories.md#equipment-sets-and-stats) i SDK-et bygger `rows` ut fra settbonuser.

## Midlertidige skins {#temporary-skins}

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `player_skin(player)` | Skinnet andre ser, som en sammensatt NBT-tagg med strengen `value` og eventuelt en `signature`, eller en tom tagg for standardskinnet. Endringer som fortsatt står i kø, er ikke med. | `stale_handle`. |
| `player_set_skin(player, skin)` | Viser et annet skin, oppgitt på samme måte. Hver plugin har ett lag, og det nyeste legges øverst. Krever `virtual`. | `bad_argument` for en `value` over 8192 byte eller en `signature` over 1024, en verdi som ikke er en teksturegenskap i Base64 med en `SKIN`, eller en tekstur som ikke ligger på `textures.minecraft.net`. |
| `player_reset_skin(player)` | Fjerner bare laget til denne pluginen. Krever `virtual`. | `stale_handle`. |

Kontoen endres ikke, og et lag forsvinner når spilleren kobler fra, eller når pluginen lastes ut eller lastes inn på nytt. Andre ser det nye skinnet litt senere, fordi serveren begrenser hvor ofte den sender et skin på nytt. Spilleren selv ser det etter en respawn eller et dimensjonsbytte. En klient kan avvise en tekstur med en signatur som ikke stemmer.

`kit.player_head(ctx, player)` returnerer et spillerhode med skinnet andre ser, som NBT for en stabel.

I en [live-instans](live-instance.md#players) virker disse kallene for alle spillere, og `live_player` og andre virker med en gang.

## Teksturer og hoder {#textures-and-heads}

`ProfileTextures` fra `calcite.profiles` leser skin, kappe og elytra i en liste med profilegenskaper, for eksempel dem i en `PlayerProfile`. Endre feltene og skriv dem tilbake med `write`. Andre egenskaper blir som de er. `read` mislykkes med `bad_layout` hvis teksturene er feil utformet.

En `Texture` er hashen den heter på spillets teksturserver, 40 til 64 heksadesimale sifre med små bokstaver. `Texture.at` tar hele adressen og avviser alle andre servere. Ingenting hentes, så en hash uten tekstur blir ikke oppdaget.

En signatur gjelder bare teksturene den kom med. Etter en endring lager `write` en egenskap uten signatur og tidspunkt. Klienter viser da standardskinnet på en spiller, mens hoder ikke trenger noen signatur. De samme teksturene lar egenskapen være som den var. Serveren sender signaturer videre uten å kontrollere dem, så at det finnes en, beviser ingenting.

`HeadProfile` er profilen til et spillerhode. `of_item` leser den fra en stabel, og `put_on` setter den, også med det en ressurspakke legger til. Med bare et navn eller en ID slår spillet opp spilleren. Slik lager du et hode av en hash:

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{new_item}
import calcite.profiles.{HeadProfile, ProfileTextures, Skin, Texture}

fn trophy(ctx: RegionCtx, hash: String) -> List<u8> ! AbiError {
    var head = HeadProfile {}
    ProfileTextures { skin: some(Skin { texture: try Texture.of(hash) }) }.write(mut head.properties)
    var item = try new_item("player_head")
    try head.put_on(mut item)
    return try item.build(ctx)
}
```

`text()` gir hodet til en tekstlinje, og `item_hover(ctx, item)` gir `hover_event` som viser en stabel. `visible_skin(ctx, player)` leser skinnet andre ser, som en egenskap, og `skin()` gjør en egenskap om til bytene for `player_set_skin`.

Se referansen for [spillere](api/player.md).
