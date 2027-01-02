---
title: Verdener og blokker
description: Finn og opprett verdener, endre grensene og reglene deres, les og endre blokker og hele chunkseksjoner, og bruk lyder og partikler.
---

# Verdener og blokker

En plugin viser til en verden med et `World`-handle, ett per innlastet dimensjon. Blokkkall tar en verden og en `BlockPos` i regionen som gjør kallet. Blokker angis med ID-en blokktilstanden har under kjøring, som i [Verdensgenerering](worldgen.md). For maskiner der endringene avhenger av hverandre innenfor en tick, kan en native plugin ha en [live-instans](live-instance.md), som endrer blokker i alle verdener med en gang.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell}

@plugin(id: "where", name: "Where", version: "0.1.0")
pub struct Where {
    join: Join
}

// Players who log in inside the Nether are told so.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let here = try ctx.player_location(player)
    let nether = try ctx.world_by_name(String("minecraft:the_nether"))
    if here.world == nether.raw {
        let name = try ctx.world_name(nether)
        try tell(ctx, player, Text.plain("You are in {name}"))
    }
}
```

I regionkall kan hosten slå opp verdener og lese blokker og høydekart. Den kan også endre blokker, unntatt i kall fra leverandører av [mob-KI](providers.md#mob-ai), [kamp](providers.md#combat) eller [blokkregler](providers.md#block-rules). Ved [tillatelseskontroll](providers.md#permission-checks) kan den ikke gjøre noe av dette. Kallene returnerer da `wrong_phase`.

## Verdener {#worlds}

| Kall | Returverdi | Mulige feil |
| --- | --- | --- |
| `world_by_name(name)` | Den innlastede verdenen for en dimensjons-ID, for eksempel `minecraft:the_nether`. | `not_found`. `wrong_phase` når hosten mangler en verdensliste. |
| `world_name(world)` | Dimensjons-ID-en til verdenen. Fungerer også ved verdensgenerering. | `stale_handle` hvis verdenen ikke er lastet inn. |
| `world_top_y(world, x, z, heightmap)` | Y-koordinaten over den høyeste blokken i en kolonne ifølge et av høydekartene i vanilla, som `HEIGHTMAP_WORLD_SURFACE`. Bruker de samme blokkene som `block_get` leser. | `bad_argument` for `HEIGHTMAP_WORLD_SURFACE_WG` og `HEIGHTMAP_OCEAN_FLOOR_WG`, som bare finnes mens chunken genereres. `out_of_region` for en annen verden eller en kolonne utenfor regionen som gjør kallet. `not_found` hvis chunken med kolonnen ikke er helt innlastet. `stale_handle` hvis verdenen ikke er lastet inn. `wrong_phase` i kall fra en tillatelsesleverandør. |

## Opprette verdener {#creating-worlds}

En plugin kan opprette verdener mens serveren kjører, klone dem fra en mal og lagre, tilbakestille eller slette dem. Kallene kjører i den globale instansen og krever rettigheten `dynamic_worlds`. Den gis når manifestet ber om den, med mindre operatøren har nektet den. Med `require-trusted-plugins=true` må pluginen ha en `grant` eller stå i `trusted-plugins` ([rettigheter](capabilities-and-budgets.md#capabilities)).

Hvert kall setter bare arbeidet i kø, og selve arbeidet skjer utenfor ticken. Behold `World`-handlet og spør igjen i en senere tick.

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `world_create(name, settings)` | Oppretter en verden i pluginens navnerom, eller åpner den som allerede er lagret under det navnet. Returnerer et handle til en verden som først er under klargjøring. | `denied` for navnerommet til en annen plugin. `bad_argument` for et navn på over 255 byte eller et navn som ikke kan brukes på en mappe, innstillinger som ikke er én sammensatt NBT-tagg, innstillinger der en nøkkel mangler eller har feil type, eller `like` sammen med `dimension_type`, `generator` eller `seed`. `bad_layout` for innstillinger som ikke er én NBT-tagg. `not_found` for en `like` som ikke navngir en verden som er lastet inn. `conflict` for en verden som er lastet inn eller på vei inn. `unsupported` for en `source` når `storage` er noe annet enn `anvil`. `wrong_phase` under innlasting, i et tjenestekall eller i en hendelsesbehandler som kjører under et [live-kall](live-instance.md). |
| `world_open_state(world)` | `WORLD_OPEN_STATE_PENDING`, `WORLD_OPEN_STATE_READY` eller `WORLD_OPEN_STATE_FAILED`, slik det var ved forrige tick-grense. Hvis verdenen ikke kunne åpnes, står årsaken i serverloggen. Du kan ikke finne en verden etter navn før den er klar. | `stale_handle` for et handle som ikke kommer fra disse kallene, eller for en verden som er borte. |
| `world_unload(world, save)` | Lagrer og laster ut en verden pluginen har opprettet. `save` må være true. Kallet gir `pending` til det er ferdig, så gjenta det i senere tick. | `conflict` mens en spiller er i verdenen, eller mens den fortsatt laster inn eller lagrer chunker. Ingen flyttes, så teleporter spillerne ut og kall på nytt. `bad_argument` når `save` er false. `denied` for verdenen til en annen plugin. `io_error` når verdenen ikke kunne lagres. |
| `world_snapshot(world)` | Lagrer og laster ut verdenen og tar så en kopi som erstatter den forrige. | Som `world_unload`, og se nedenfor. |
| `world_regenerate(world)` | Erstatter øyeblikksbildet før den tomme verdenen genereres på nytt med samme innstillinger. Sjekk som ved `world_snapshot`. | Som for `world_snapshot`. En ekstra redningsjournal gir `conflict`. Hvis tilbakestillingen mislykkes etter at det nye øyeblikksbildet er lagret, beholdes det. |
| `world_rollback(world)` | Laster ut verdenen og legger tilbake øyeblikksbildet. | Det samme. |
| `world_delete(world)` | Laster ut verdenen og sletter både den og øyeblikksbildet. Malen beholdes. | Det samme. |
| `world_open(name, settings)` | Åpner en verden i et hvilket som helst navnerom mens kallet venter, og lager den hvis den ikke finnes. Handlet virker med en gang. | `conflict` for en verden som er åpen eller på vei. `bad_argument` som for `world_create`. `io_error` når den ikke kunne lages eller leses. `wrong_phase` under lasting, i et tjenestekall og midt i annet arbeid med verdenene, som i en hendelse om en blokk som endrer seg av seg selv. `unsupported` i en native plugin, og mens inndata tas opp eller spilles av. |
| `world_close(world, save)` | Lukker en verden som en plugin har åpnet, mens kallet venter. Uten `save` forkastes det som er endret i den siden den sist ble lagret. Spillere som samme kall sendte til en annen verden, er ute av den først. | `conflict` mens en spiller er i verdenen. `denied` for Oververdenen, og for serverens egen Nether eller End når pluginen ikke har `whole_world`. `io_error` når den ikke kunne lagres. Ellers som `world_open`. |
| `world_remove(name)` | Sletter mappen til en verden som ikke er åpen, mens kallet venter. | `conflict` for en verden som er åpen eller på vei, eller med en annen verden eller en lenke i mappen. `denied` for Oververdenen, og for en mappe serveren ikke laget når pluginen ikke har `whole_world`. `not_found` når den ikke finnes. `io_error` når disken svikter. Ellers som `world_open`. |
| `world_move_out(name, path)` | Flytter mappen til en verden som ikke er åpen, til pluginens datamappe mens kallet venter, for en plugin som tar vare på den gamle verdenen når den lager en ny. | `conflict` når det alt ligger noe på stien. `not_found` når verdenen ikke finnes eller mappen over stien mangler. Ellers som `world_remove` og `data_folder_make`. |
| `world_clone(from, to)` | Kopierer en verden til et nytt navn mens kallet venter, med chunkene, skapningene, dataene og innstillingene. `world_open` åpner kopien. En åpen verden lagres først. | `conflict` når det nye navnet er opptatt. Ellers som `world_remove`. |

`settings` er en NBT-sammensetning:

| Nøkkel | Inneholder |
| --- | --- |
| `dimension_type` | ID-en til en dimensjonstype, for eksempel `minecraft:overworld` eller [pluginens egen](registries.md#biomes-and-dimension-types). |
| `generator` | En ID for støyinnstillinger (for eksempel `minecraft:overworld`) eller `minecraft:flat`. |
| `seed` | En Long. |
| `like` | Fra API 1.11, i stedet for de tre over. Navnet på en lastet verden. Den nye genereres som den, uten at pluginen får vite seedet. |
| `flat` | Kreves for `minecraft:flat`, for eksempel `{biome:"minecraft:desert",layers:[{block:"minecraft:sandstone",height:4}]}` |
| `biome` | Valgfritt fast biom ved støygenerering, for eksempel `minecraft:desert`. |
| `structures` | Valgfritt. `0b` slår av strukturer, og `1b` slår dem på. |
| `storage` | Valgfri. `anvil`, som er standard, eller navnet på en [lagring en plugin har registrert](../../../../../docs/plugins/STORAGE.md). |
| `source` | Valgfri, bare med `anvil`. Navnet på en mal som kopieres når verdenen ikke finnes ennå. |
| `snapshot` | Krever API 1.188. Eldre verter ignorerer dette feltet. Kopierer et øyeblikksbilde til en ny Anvil-verden i samme navnerom med like innstillinger og uten låste tilbydere. `snapshot:"vault:arena"` |
| `seamless` | Valgfri. Byten 1 lar spillere gå inn og ut uten lasteskjerm når begge verdenene har samme dimensjonstype: klienten får ikke vite at det er en annen verden, og får bare andre chunker og entiteter. Den lagres ikke med verdenen, så oppgi den hver gang. En server som ikke kjenner den ennå, ser bort fra den, og spillerne får lasteskjermen. |

Utelat `flat`, `biome` og `structures` med `like`. Bruk ellers de samme verdiene hver gang du åpner verden.

`world_open` er for kode som trenger verdenen i samme kall, som en plugin konvertert fra Java, og holder ticken oppe imens. Den tar verken `storage` eller `source`, en verden som er lagret fra før, beholder innstillingene sine uansett hva som gis, og den kjenner åtte nøkler til. Innstillingene ligger i verdenens `data/minecraft/world_gen_settings.dat`, så det en plugin endrer der mens verdenen er lukket, gjelder. Med `minecraft:flat` som `generator` har compounden `flat` det samme som `generator_settings` i `server.properties`, og `minecraft:debug` lager verdenen med alle blokktilstander. `biome` er ID-en til det eneste biomet i en verden med støyinnstillinger. `stem` er en compound med verdenens `type` og `generator` slik en dimensjon i en datapakke har dem, i stedet for `dimension_type`, `generator` og `flat`. `structures` er en byte, 0 for en verden uten strukturer. `temporary` er en byte, 1 for en verden som slettes når den lukkes, eller ved neste start etter et krasj, og som `world_load` og `world_unload` ikke sier fra om. `made` og `without` er for en verden der pluginen [lager terrenget selv](worldgen.md#in-the-running-plugin). `rules` er en compound med en byte, 1 eller 0, for `pvp`, `spawn_mobs` eller begge, som en ny verden da har for seg selv. En som finnes fra før eller er kopiert fra en eldre, beholder det den har. `older` er navnet på en verden som en plugin laget på en Bukkit-server fra før 26.1, med mappen ved siden av serverens verden. Har `name` ingen mappe ennå, kopierer serveren den først, og endrer den aldri. Det krever `whole_world`. En ny verden får spawnen sin der vanilla ville lagt en ny verdens, med mindre pluginen lager noe av terrenget, og `world_look` har den som `spawn`.

En verden som allerede er lagret, kan bare åpnes med samme `dimension_type`, `generator`, `seed` og `storage` som den ble laget med. Spillere og terreng i en opprettet verden virker som i alle andre verdener. Etter en omstart er verdenen borte fra listen til pluginen oppretter den igjen. Da er de lagrede chunkene fortsatt der.

`/duel` åpner en kopi av malen `duel`. Når kopien er klar, gir pluginen den en liten grense:

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN, WORLD_OPEN_STATE_FAILED, WORLD_OPEN_STATE_READY, World}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, session}
import calcite.kit.{Text, to_bytes}
import std.nbt.{Tag}

@plugin(id: "arenas", name: "Arenas", version: "0.1.0")
pub struct Arenas {
    open_arena: OpenArena
    opening: Opening
    duel: Duel
    watch: Watch
}

@permission("arenas.open", default: Access.Op, level: 2)
pub struct OpenArena {}

// The world on its way, or 0.
@session(per: Owner.Global)
pub struct Opening {
    pub world: u64 = 0
}

@command("duel", requires: "arenas.open")
pub fn duel(ctx: GlobalCtx) -> Text ! Text {
    var settings = LinkedMap<String, Tag>()
    settings.insert(String("dimension_type"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("generator"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("seed"), Tag.Long(0))
    settings.insert(String("source"), Tag.String(String("duel")))
    let world = try ctx.world_create(String("arenas:duel"), to_bytes(Tag.Compound(settings)))
    try (Opening { world: world.raw }).put(ctx)
    return Text.plain("Opening the arena.")
}

@every(ticks: 10)
pub fn watch(ctx: GlobalCtx) ! AbiError {
    let opening = try Opening.of(ctx)
    if opening.world == 0 { return }
    let world = World { raw: opening.world }
    let state = try ctx.world_open_state(world)
    if state == WORLD_OPEN_STATE_READY {
        try ctx.world_set_border_size(world, 60.0, 0)
        try ctx.log(LOG_LEVEL_INFO, String("The arena is ready."))
        try Opening.clear(ctx)
    } else if state == WORLD_OPEN_STATE_FAILED {
        try ctx.log(LOG_LEVEL_WARN, String("The arena didn't open."))
        try Opening.clear(ctx)
    }
}
```

Pluginen ber om `commands`, `dynamic_worlds`, `persistence` og `world_write`.

### Maler {#templates}

Hvis du vil klone en mal, setter du `world-templates` i `calcite.properties` til en mappe med absolutt sti eller en sti relativ til serveruniverset. Legg en frakoblet Anvil-verden i en navngitt undermappe og send navnet som den valgfrie NBT-strengen `source` til `world_create`. Navn kan inneholde små ASCII-bokstaver, sifre, `_` og `-`. Calcite klargjør `region`, `entities`, `poi` og `data` utenfor ticken og gjør deretter verdenen tilgjengelig ved en tick-barriere. Hvis målet finnes fra før, åpnes det igjen uten å bli overskrevet. Malens `level.dat` og spillerfiler kopieres ikke. Innstillingene ved opprettelse avgjør fortsatt dimensjon og generator.

For å gjenopprette fra en sikkerhetskopi kan eieren ha daterte kopier av mappen til en dimensjon der, for eksempel `daily-2026-12-30`. Fra API 1.186 gir `world_template_list` navnene og tidspunktene, og `source_area` i innstillingene kopierer bare regionfilene rundt området du vil ha, så en stor sikkerhetskopi åpnes raskt. Åpne kopien med `like` og `source`, les området med `copy_area`, lim det inn i den ekte verdenen som en redigering som kan angres, og slett kopien med `world_delete`. En chunk sikkerhetskopien ikke har, blir generert, så sjekk at området var utforsket da. Kopier først inn under et annet navn og gi mappen nytt navn når den er komplett, for en mappe som fortsatt kopieres, står også på listen. Tidspunktet er når filer sist ble lagt til i eller fjernet fra `region`-mappen, så en sikkerhetskopi som oppdateres på stedet, beholder det gamle. Finnes verdenen allerede, ignoreres `source` og `source_area`, så slett en gammel kopi først eller åpne den nye under et annet navn.

### Øyeblikksbilder, rollback og sletting {#snapshots-rollback-and-deletion}

`world_snapshot`, `world_rollback` og `world_delete` gir `unsupported` for en verden i lagringen til en plugin. Serveren må ha laget verdenen selv, fra bunnen av eller fra en mal. En mappe som fantes fra før, gir `conflict`. Det gjør også en verden som er opptatt eller har spillere i seg, og en verden der en annen av disse operasjonene eller en utlasting venter.

Hvert kall gir `pending` til det er ferdig, så gjenta det samme kallet i senere tick. Etterpå er handlet ugyldig. Åpne verdenen igjen etter navn med `world_create` for å få et nytt.

Ved `io_error` går ingenting tapt. En verden som ikke kunne lagres, er fortsatt åpen. En verden der filene ikke kunne endres, er som før, men lukket, så åpne den etter navn for å bruke den videre. Årsaken står i serverloggen. Så lenge serveren ikke får skrevet noe den har lagret før, for eksempel når disken er full, gir disse kallene `io_error`, til den får det til. Det gjør de også så lenge en [lagringsplugin](../../../../../docs/plugins/STORAGE.md) avviser en lagring, til den godtar den.

Kallene er trygge med `rescue-journal=true`, som er standard. Før en verden slettes eller rulles tilbake, fjernes alt journalen har om den. Dermed kan ikke et senere krasj hente verdenen tilbake eller legge nyere chunker inn i den. Hvis serveren krasjer før filene til verdenen er endret, er verdenen slik den var da den ble lukket. Hvis serveren ikke har klart å fjerne en eldre journalfil, gir `world_delete` og `world_rollback` `conflict`, og verdenen forblir åpen. Ved neste fullstendige lagring prøver serveren å fjerne filen igjen.

For å få til dette skriver serveren journalen på nytt uten verdenen, utenfor ticken. På maskinen det ble målt på, tok det opptil et kvart sekund for en journal på 32 MiB, omtrent ett sekund for 256 MiB, som er størrelsen filene slås sammen ved som standard, og to til tre sekunder for 500 MiB, som er omtrent det meste den inneholder. Når CPU-en og disken er opptatt, kan det ta flere ganger så lang tid. Til det er ferdig, må ticken vente hvis en annen verden lastes ut eller et av disse kallene gjøres for den. Skal du rydde flere verdener, bør du vente til én er ferdig før du begynner på den neste.

Et øyeblikksbilde tar også vare på hvilke plugins som genererte verdenen, og etter en rollback fortsetter de med den. Hvis en av dem ikke lenger passer, for eksempel fordi den er borte eller har en versjon som ikke fortsetter fra den gamle, gir `world_rollback` `conflict`, og verdenen forblir åpen. Årsaken står i serverloggen. Se [Verdensgenerering](worldgen.md#when-it-runs).

Pluginens egne [varige poster](data-and-config.md) blir verken slettet eller rullet tilbake sammen med verdenen. Postene for verdenen og chunkene i den beholdes under navnet på verdenen, så en ny verden med samme navn får dem. Fjern dem du ikke vil ha, før du sletter verdenen eller når den nye er åpen.

### Lagring {#storage}

Med `rescue-journal=true` journalfører serveren dynamiske Anvil-verdener. Etter et krasj gjenoppretter den filene deres før en plugin kan åpne dem igjen. En verden i lagringen til en plugin trenger journalen og åpnes ikke uten den. Inndataloggen registrerer resultatet av hver åpning, utlasting og filoperasjon. Ved avspilling brukes disse resultatene uten at filene røres.

En plugin som lagrer verdener selv, kaller `storage_claim(target, format)` når den lastes inn, med et navn og en formatversjon over 0. Navnene `anvil` og `memory` er opptatt. En `world_create` med dette navnet i `storage` bruker lagringen. Mens serveren kjører et av pluginens lagringskall, gir `storage_current_handle` det åpne lageret. `storage_file_read`, `storage_file_read_at`, `storage_file_write_at`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove`, `storage_file_size` og `storage_file_sync` virker på filer i mappen til lageret og ingen andre steder. [Leverandører av verdenslagring](../../../../../docs/plugins/STORAGE.md) beskriver kontrakten.

## Faktiske world borders {#real-world-borders}

Disse kallene kjører i den globale instansen på en hvilken som helst innlastet verden og endrer bare den. Endringene krever `world_write`. De kontrolleres med en gang, trer i kraft ved tick-barrieren etter at kallet har lyktes, og forkastes hvis det feiler.

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `world_border(world)` | En `WorldBorderState` med midtpunktet, diameteren akkurat nå, `target` som diameteren er på vei mot, og `remaining_ticks`. Endringer du har satt i kø tidligere i kallet, er med. | `stale_handle` for en verden som ikke er lastet inn. |
| `world_set_border_center(world, x, z)` | Flytter midtpunktet. | `bad_argument` lenger ut enn 29 999 984 i en av retningene. |
| `world_set_border_size(world, diameter, ticks)` | Endrer størrelsen i løpet av `ticks`, eller med en gang ved 0. `40.0, 600` krymper grensen til 40 blokker på 30 sekunder. | `bad_argument` for en diameter utenfor 1 til 59 999 968 eller et negativt antall tick. |

I motsetning til [den virtuelle grensen](virtual-objects.md#camera-and-border) stopper og skader den faktiske grensen spillere.

## Spillfunksjoner {#game-features}

`world_game_features(world)` (API 1.135)

Lister spillfunksjonene som er slått på i en innlastet verden. Bruk `calcite.worlds.game_features(ctx, world)` for å sjekke om et eksperiment som `minecraft:minecart_improvements` er slått på. `has_feature` sjekker hva verten støtter. Kallet har samme virkeområder og feil som `world_state`.

## Regler, tid og vær {#rules-time-and-weather}

Disse leser en hvilken som helst innlastet verden, fra en region eller den globale instansen, og krever ingen kapabilitet. De kom med API 1.23.

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `world_state(world)` | En `WorldState`: klokkens `time`, dagen den er på (`day`), lengden på dagen (`day_length`), månefasen (`moon_phase`), vanskelighetsgraden (`difficulty`) og `WORLD_FLAG_`-biter for regn, torden, PvP, mobber som dukker opp og mer. | `stale_handle` for en verden som ikke er lastet inn, `pending` for en som fortsatt åpnes og `io_error` for en som ikke kunne åpnes. `bad_handle` for et handle som ikke tilhører en verden. `wrong_phase` mens pluginen lastes. |
| `world_game_rule(world, rule)` | Regelens verdi slik `/gamerule` viser den: `true`, `false` eller et tall. `pvp`, `spawn_mobs` og `natural_health_regeneration` er verdenens egne der en plugin har satt dem, eller `/gamerule` har gjort det i en verden en plugin har laget. | Det samme, og `not_found` for en regel serveren ikke har. |

Begge viser allerede det samme kall har endret med kallene nedenfor, bortsett fra månen, som følger en ny tid først når den er tatt i bruk. `WORLD_FLAG_TIME_RUNNING` forblir satt under `/tick freeze`. `calcite.worlds` svarer på de vanlige spørsmålene ut fra dem:

```calx
import calcite.{AbiError, GlobalCtx, World}
import calcite.worlds.{is_night, rule_on}

fn dark_and_dangerous(ctx: GlobalCtx, world: World) -> bool ! AbiError {
    let state = try ctx.world_state(world)
    return is_night(state) and state.difficulty != 0 and try rule_on(ctx, world, "spawn_mobs")
}
```

[`"world_state_change"` og `"game_rule_change"`](events.md#world) sier fra til en plugin når noe av dette endres.

Kallene som endrer dem, kjører i den globale instansen på en hvilken som helst innlastet verden. De krever `world_write` og trer i kraft ved tick-barrieren etter at kallet har lyktes:

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `world_set_pvp(world, enabled)` | Om spillere kan skade hverandre der. | `stale_handle`. |
| `world_set_game_rule(world, "natural_health_regeneration", value)` | Overstyr naturlig heling. Tom verdi gir arv. | `not_found`, `bad_argument` |
| `world_set_border_effects(world, distance, ticks, buffer, damage)` | Angi varselavstand, varseltid, margin og skade per blokk. | `bad_argument` |
| `world_set_spawning(world, enabled)` | Om mobs spawner der. | `stale_handle`. |
| `world_set_difficulty(world, difficulty)` | 0 for fredelig, 1 for lett, 2 for normal eller 3 for vanskelig. | `bad_argument` for et annet tall. |
| `world_set_time(world, ticks)` | Stiller standardklokken til verdenen. Fra da av har verdenen sin egen tid, som `/time` kjørt i den også flytter. | `bad_argument` for et negativt antall tick. `unsupported` for en verden uten klokke. |
| `world_set_weather(world, weather, ticks)` | 0 for klart vær, 1 for regn eller 2 for torden, så lenge som `ticks` angir. Utløser `"weather_change"`. | `bad_argument` for et annet tall eller en varighet under 1. `unsupported` for en verden uten vær. |
| `world_set_biome_remap(world, pairs)` | Siden API 1.178: viser spillere andre biomer uten å endre lagrede chunks. `pairs` er little-endian `u32`-par, ID-en til en biom og den som vises i stedet, opptil 65 536 byte. En ny tabell erstatter den gamle i verdenen, også en annen plugins. Krever `virtual`, ikke `world_write`. | `bad_argument` for feil lengde, for mange byte eller en ID utenfor gyldig område. |
| `world_clear_biome_remap(world)` | Siden API 1.178: viser de ekte biomene igjen hvis det var denne pluginen som satte tabellen. Krever `virtual`, ikke `world_write`. | |

### Skade fra tomrommet {#void-damage}

Fra API 1.148 kan du lese regelen med `world_void_damage(world)` og endre den med `world_set_void_damage(world, enabled, amount, offset)`. Bare den globale instansen eller instansen for hele verdenen med `world_write` kan endre regelen. Endringen gjelder fra tickgrensen til verdenen lastes ut.

Skadeterskelen er laveste byggehøyde pluss `offset`. En negativ verdi legger terskelen under byggegrensen. Standardverdien er `-64`. Levende skapninger tar som standard 4 i skade når de er under terskelen. Et treff som gjør skade, ødelegger fortsatt et rustningsstativ. Bruk endelige verdier og en skade på minst null. Slår du av skaden, blir de andre verdiene stående. Regelen endrer ikke når gjenstander eller prosjektiler forsvinner.

```calx
import calcite.{AbiError, GlobalCtx, World, WorldInfo}
import calcite.worlds.{void_damage_at}

fn suspend_void(ctx: GlobalCtx, world: World) ! AbiError {
    let rule = try ctx.world_void_damage(world)
    try ctx.world_set_void_damage(world, false, rule.amount, rule.offset)
}

fn base_damage(ctx: GlobalCtx, info: WorldInfo, y: f64) -> f32 ! AbiError {
    let rule = try ctx.world_void_damage(World { raw: info.world })
    return void_damage_at(rule, info, y)
}
```

### Klokker og tidslinjer {#clocks-and-timelines}

Bruk `calcite.clocks` for å lage filer til en datapakke. Lagre den første JSON-verdien som `data/market/world_clock/bell.json` og den andre som `data/market/timeline/day.json`. Klokkefilen inneholder et tomt objekt. Serveren holder styr på tiden som går. Det siste argumentet til `add_marker` gjør at `market:open` vises i kommandoforslagene.

```calx
import calcite.{AbiError}
import calcite.clocks.{Timeline, WorldClock}
import std.json.{Json}

pub fn market_day() -> (Json, Json) ! AbiError {
    let clock = WorldClock { id: "market:bell" }
    var day = Timeline { clock: clock.id.copy(), period_ticks: some(1200) }
    try day.add_marker("market:open", 100, true)
    try day.add_marker("market:close", 900)
    return (try clock.json(), try day.json())
}
```

`WorldClock.live` og `Timeline.live` leser filer fra de valgte pakkene. Bruk `Timeline.read` når du allerede har JSON. Hver markørnøkkel må være unik for klokken. Markører må ligge før slutten av perioden, mens det siste nøkkelbildet i et spor kan ligge helt på slutten. Sett `period_ticks` til `none` for markører som bare gjelder én gang. Gi `occurs_at` og `resolve_to` antall tikk fra klokken som styrer tidslinjen. Bruk `WorldState.time` bare for verdens standardklokke. Ved en gjentakende markør går `resolve_to` en hel periode frem.

Når pakken er lastet inn, sender du den andre JSON-verdien fra `market_day()` som `file`. `Timeline.sample` leser `market:bell` i denne verdenen selv om en annen klokke er standard. Ved tikk 100 returnerer eksemplet 1300, det absolutte tikktallet for neste åpning. Pauser og endringer i hastigheten påvirker hvor lang tid det tar å komme dit.

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.clocks.{Timeline}
import std.json.{Json}

pub fn next_market_open(ctx: RegionCtx, world: World, file: Json) -> i64 ! AbiError {
    let day = try Timeline.read(file)
    let bell = try day.sample(ctx, world)
    return try day.resolve_to("market:open", bell.ticks)
}
```

I `RegionCtx`, `ServerCtx`, `GlobalCtx` eller `LiveCtx` returnerer `default_clock(ctx, world)` (ABI `world_clock`) verdien `none` hvis verdenen mangler en standardklokke. `WorldClock.state` og `Timeline.sample` gir feilen `not_found` hvis den navngitte klokken mangler. `ClockState` inneholder navnet `name`, hele tikk (`ticks`) og brøkdelen av et tikk (`fraction`). `is_default` angir om klokken er standard, og `own_clocks` viser om verdenen har sitt eget sett med klokker. `rate` er den innstilte hastigheten. `shown_rate()` gir null når `paused` er sann eller `advance_time` er usann.

Bruk `PlayerSky.read(ctx, player)` (ABI `player_sky`) i `RegionCtx` for en spiller i regionen, eller i `ServerCtx` eller `LiveCtx`. Resultatet inkluderer gjeldende overstyringer og endringene dette tilbakekallet allerede har lagt i kø. Bare standardklokken kan låses til et tidspunkt eller forskyves med `mode` og `ticks`. `clock` gir verdiene serveren ville ha sendt, eller `none` hvis standardklokken mangler. Klienten styrer visningen. `weather` angir spillerens væroverstyring (`-1` følger verdenen), og `has_weather` viser om verdenen støtter vær.

## Sjekk et sted før du teleporterer noen {#looking-at-a-place-before-a-teleport}

`block_get` ser bare regionen som gjør kallet. Kallene nedenfor ser alle innlastede verdener, både fra en region og fra den globale instansen. Dermed kan en plugin finne et trygt sted før den teleporterer noen:

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `terrain_request(world, x, z)` | Ber serveren laste inn chunken med blokken `x`, `z` når kallet har lyktes. Ingen flyttes. Det koster ingenting å be om samme chunk igjen. Krever `world_write`. | `budget_exceeded` når pluginene til sammen holder på `plugin-terrain-tickets` chunker (16 som standard). `wrong_phase` under innlasting eller i et tjenestekall. |
| `terrain_request_batch(world, chunks)` | Ber om 1 til 16 chunker, medregnet gjentakelser. Serveren godtar hele forespørselen eller avviser den. Innlastingen kan generere terreng. | `bad_argument` ved ugyldig antall eller koordinat. `budget_exceeded` hvis de nye billettene eller forespørselen ville overskride grensen. |
| `terrain_top_y(world, x, z, heightmap)` | Y-koordinaten over den høyeste blokken i kolonnen. | `pending` til chunken er helt innlastet. `bad_argument` for de to høydekartene som bare finnes mens en chunk genereres. |
| `terrain_block_get(world, pos)` | Blokktilstanden der. | `pending` til chunken er helt innlastet. `bad_argument` over eller under verdenen. |

Be om chunken i én tick og les den i en senere. Vent aldri inne i et kall. Serveren slipper chunken `plugin-terrain-ready-ticks` tick etter at den er lastet inn (100 som standard). Begge innstillingene står i `calcite.properties`. X og Z kan være fra og med −30 000 000 og opp til, men ikke lik, 30 000 000.

Fra API 1.154 må du oppgi `world_write` og `events` og først abonnere på [`"terrain_result"`](events.md#world). Send forespørselen i et regionalt, globalt eller serveromfattende kall under en tick. Bruk **chunkkoordinater** fra og med `-1875000` til og med `1874999` på begge aksene. I `calcite.terrain` tar `request` en liste med koordinatpar av typen `TerrainChunk`. `request_area` tar med begge hjørnene og går gjennom hver rad i stigende X-rekkefølge før Z økes. Slik ber du om ni chunker rundt origo.

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.terrain.{request_area}

pub fn request_square(ctx: RegionCtx, world: World) -> i64 ! AbiError {
    return try request_area(ctx, world, -1, -1, 1, 1)
}
```

Ta vare på det positive forespørselsnummeret. Billettene deler grense med `terrain_request`. For en ny billett sjekker serveren terrenget opptil 101 ganger. Når verdenen er satt på pause, kan flere kontroller få samme ticknummer. En ny forespørsel bruker vanligvis den gjenværende tiden. Gi `request` eller `request_area` valget `renew: true` for å starte `plugin-terrain-ready-ticks` på nytt for klare chunker. Fristen for innlasting endres ikke. Ingen billetter fornyes over grensen. Eldre servere svarer med `bad_argument` for dette valget. Opptil 8 samleforespørsler per plugin og 256 på hele serveren kan vente på levering av resultatet. En verden som fortsatt åpnes, gir `pending`. Mislyktes åpningen, gir kallet `io_error`. Billettgrensen gjelder hele serveren, så én plugin kan bruke den opp. Be om få chunker om gangen, og prøv igjen etter `budget_exceeded`. En klar chunk blir værende innlastet til resultatet er levert, og vanligvis i 20 tick etterpå. Lastes pluginen inn på nytt før det, kommer det ikke noe resultat. Be da om chunkene på nytt.

Du får `wrong_phase` uten abonnement, under innlasting og avslutning og i livekall eller kall til leverandører, tjenester eller forslagsfunksjoner. Hvis en kommando melder at den mislyktes, forkastes hele forespørselen selv om du allerede har fått et nummer.

## Blokker {#blocks}

Ved skriving angir du [`BlockUpdate`](api/types.md#blockupdate)-flagg som for `setBlock` i vanilla. Vanlig verdi er `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`. Skriving krever `world_write`.

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `block_get(world, pos)` | Blokktilstanden på en posisjon slik verdenen er når kallet kjører. For `mob_ai` i `sense` er det før noen entitet har flyttet seg i denne ticken. I `act` er det ved starten av mobens tur, inkludert endringer fra tidligere turer. I et `combat`-kall er det ved treffet. Over og under verdenen er tilstanden `minecraft:void_air`. | `out_of_region` for en annen verden eller en posisjon utenfor regionen som gjør kallet. `not_found` hvis chunken ikke er helt innlastet. `stale_handle` hvis verdenen ikke er lastet inn. `wrong_phase` i kall fra en tillatelsesleverandør. |
| `block_set(world, pos, state, flags)` | Setter blokktilstanden på en posisjon når kallet har lyktes, som `setBlock` i vanilla med `flags`. Se [Når blokker endres](#when-blocks-are-set). | `bad_argument` for en posisjon over eller under verdenen, en ugyldig tilstand eller et ukjent flagg. `out_of_region` for en annen verden eller en posisjon utenfor regionen som gjør kallet. `not_found` hvis chunken ikke er helt innlastet. `budget_exceeded` ved mer enn 32 768 blokker i ett kall, medregnet tjenestekallene, eller 262 144 i omfanget `server`. `stale_handle` hvis verdenen ikke er lastet inn. `wrong_phase` i kall til `mob_ai`, `combat` eller `block_rules` eller fra en tillatelsesleverandør. |
| `block_conditions(world, pos)` | Blokktilstand, biom, temperatur, nedbørsverdi og regel for kvelning på denne posisjonen. | `bad_argument`, `out_of_region`, `not_found`, `conflict`, `wrong_phase`, `stale_handle`, `unsupported`. |
| `block_decay_leaves(world, pos, state)` | Ber om en naturlig tick for løv med persistent=false og avstand 7. Samme sjekker, budsjett og rekkefølge som `block_set`. En vellykket forespørsel legges i kø. Endret tilstand, andre blokker, støttet eller permanent løv og beskyttede posisjoner hoppes over ved utføring. Vanlige tick-regler gjelder, og items droppes som vanlig. Blir det bedt om mens chunkene får de tilfeldige tickene sine, kjøres det etter dem. | Det samme som `block_set`. |
| `blocks_read(world, box)` | Alle tilstandene i en `BlockBox`, inkludert begge hjørnene, som `u32`-verdier i little-endian-format. Rekkefølgen er Y, Z og så X, slik at X endres raskest. Høyst 4 096 blokker, for eksempel en kube på 16 × 16 × 16. Hver blokk leses som med `block_get`. | `bad_argument` ved mer enn 4 096 blokker eller en omvendt side. `out_of_region` for en annen verden eller en boks som når en chunk utenfor regionen som gjør kallet. `not_found` hvis en chunk i boksen ikke er helt innlastet. Da leses ingenting. `stale_handle` hvis verdenen ikke er lastet inn. `wrong_phase` i kall fra en tillatelsesleverandør. |
| `blocks_write(world, box, states, flags)` | Setter alle tilstandene i en boks i samme rekkefølge, hver som ved `block_set`. Høyst 4 096 blokker. | `bad_argument` ved mer enn 4 096 blokker, en omvendt side eller tilstander med annen størrelse enn 4 byte per blokk. Hvis `block_set` ville avvist én blokk, avvises hele boksen uten at noe endres. |
| `block_entity_nbt_read(world, pos)` | NBT-dataene til en blokkentitet, som vist av `/data get block`. | `out_of_region`, `not_found`. |
| `block_entity_nbt_merge(world, pos, nbt)` | Fletter NBT-data inn i en blokkentitet som `/data merge block` og sender resultatet til klientene. | `out_of_region`. `not_found` når det ikke er noen blokkentitet der. `bad_layout` for byte som ikke er én NBT-tagg, og `bad_argument` for en tagg som ikke er en sammensetning. `denied` uten `console` for blokkene der vanilla bare lar operatører endre data: kommandoblokker, lesepulter, skilt, hengende skilt, spawnere og trial spawners. `budget_exceeded` ved mer enn 1 MiB. |
| `container_set_loot_table(world, pos, table, seed)` | Setter loot-tabellen og seed for en innlastet blokkbeholder i regionen før det trekkes loot, som `/data merge block`. Krever `world_write`. Sett kallet i kø etter `block_set` for å fylle en nyplassert beholder i samme kall. Null bruker den vanlige kilden til tilfeldige tall. | `bad_argument` ved ugyldig tabell-ID eller en blokk som ikke lagrer en loot-tabell. |

### Biom, klima og kvelning ved en blokk {#biome-climate-and-suffocation-at-a-block}

Fra API 1.144 kan `RegionCtx` og `ServerCtx` lese [`BlockConditions`](api/types.md#blockconditions) fra en helt innlastet chunk. `ChunkView.biome` leser hver fjerde blokk langs hver akse. `block_conditions` leser biomet som er fastsatt ved de nøyaktige koordinatene, med endringer fra `fillbiome`. Et regionkall ser den gjeldende blokken til de ventende endringene trer i kraft.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, RegistryEntry, World}

fn biome_name(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let here = try ctx.block_conditions(world, pos)
    return try ctx.id_name(RegistryEntry { raw: here.biome })
}
```

`temperature` tar hensyn til havnivået i denne verdenen. `downfall` kan være null selv når lesingen lykkes. Manglende klimadata gir `not_found`. `suffocating` følger blokkens gjeldende regel, også for lokket på en shulkerboks. Om en entitet tar skade, avhenger også av posisjon og immunitet. Hvis et serverkall får `conflict` etter en skriving, les på nytt når endringen har trådt i kraft.

### Plasserte bannere {#placed-banners}

`placed_banner_layers` leser listen med `BannerLayer` i rekkefølge fra et banner på bakken eller veggen. Et banner uten mønster gir en tom liste. `set_placed_banner_layers` krever `world_write` og erstatter bare mønstrene. Send inn `[]` for å fjerne dem. Navn, grunnfarge og retning beholdes.

Før SDK-et legger `block_entity_nbt_merge` i kø, sjekker det hele listen med gjenstandskodeken hvis listen har lag. Det gjelder også navngitte mønstre fra datapakker. Innholdet i inventaret endres ikke. Hele banneret må fortsatt få plass innenfor lesegrensen på 1 MiB. I et regionkall leser du fortsatt de gamle lagene til kallet er fullført uten feil. En senere utskifting kan overskrive din. Et banner som er plassert med `block_set`, kan males fra neste kall. Uten en blokkenhet der får du `not_found`, og med en av en annen type `bad_argument`. Hvis et annet banner tar plassen før skrivingen utføres, får det mønstrene.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.artwork.{BannerLayer, BannerPatternRef, placed_banner_layers, set_placed_banner_layers}

pub fn add_border(ctx: RegionCtx, world: World, pos: BlockPos) ! AbiError {
    var layers = try placed_banner_layers(ctx, world, pos)
    layers.push(BannerLayer { pattern: BannerPatternRef.Named("border"), color: "cyan" })
    try set_placed_banner_layers(ctx, world, pos, layers)
}
```

## Blokkdata og sider {#block-data-and-faces}

`BlockFace.relative` teller skritt i blokkrutenettet og gir `none` hvis en koordinat kommer utenfor gyldig område. Bare de seks sidene av blokken har en akse (`axis()`) og en ID (`id()`). Her fylles eiketrappen over en blokk med vann uten at den endrer form eller retning.

```calx
import calcite.{AbiError, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockPos, RegionCtx, World}
import calcite.block_data.{BlockData}
import calcite.blocks.{BlockFace}

fn waterlog(ctx: RegionCtx, world: World, at: BlockPos) ! AbiError {
    let above = BlockFace.Up.relative(at) else return
    let stairs = try BlockData.at(ctx, world, above)
    let dry = try BlockData.parse(ctx, "oak_stairs[waterlogged=false]")
    if not stairs.matches(dry) { return }
    let wet = try stairs.with_property(ctx, "waterlogged", "true")
    try wet.place(ctx, world, above, BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_NEIGHBORS)
}
```

Med `BlockData.parse` fyller serveren inn standardverdiene. `matches` sjekker bare egenskapene som står i mønsteret. `merge` bruker bare disse egenskapene og krever et mønster lest fra tekst for samme blokktype. `text(true)` utelater standardverdier du ikke oppga. En blokk som er lest fra verdenen, endret, slått sammen eller transformert, er ikke lenger et mønster: Den passer bare med nøyaktig sin egen tilstand, og `merge` avviser den. `transform` bruker `blocks_transform` på én tilstand. Bare `place` endrer verdenen og krever `world_write` på samme måte som `block_set`.

## Beacon {#beacons}

`Beacon.read` tar ett øyeblikksbilde i gjeldende region eller på serveren med `whole_world`. Menyen og betalingen er uendret. `tier` er det sist målte nivået på pyramiden, fra 0 til 4. En nylig innlastet beacon starter på null. Hvis strålen blir blokkert, kan forrige nivå bli stående. `primary` og `secondary` inneholder de valgte `BeaconPower`-verdiene selv om pyramiden siden har blitt mindre. En manglende blokkenhet gir `not_found` og en annen type gir `bad_argument`.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.beacons.{Beacon}

pub fn beacon_label(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let beacon = try Beacon.read(ctx, world, pos)
    var label = "{beacon.tier}"
    for effect in beacon.pulse_effects() {
        label.push_str(" {effect.power.id()} {effect.amplifier + 1} ({effect.ticks})")
    }
    return label
}
```

`pulse_effects()` viser hvilke effekter en puls ville gitt. Funksjonen sier ingenting om strålen har fri vei eller hvem som fikk en effekt. Nivå null eller manglende hovedeffekt gir en tom liste. Bare på nivå fire teller det andre valget. Gjentas hovedeffekten, øker `amplifier` fra 0 til 1. En annen tilleggseffekt følger etter hovedeffekten. Hver effekt varer i `ticks` spilltikk. `Beacon.decode(bytes)` leser én lagret sammensatt NBT-tagg av typen `minecraft:beacon` på opptil 1 MiB. Manglende eller ukjente krefter gir `none`. Mangler `Levels`, brukes null. Et ugyldig nivå gir `bad_layout`.

## Lagret maskintilstand {#saved-machine-state}

`Machine.read` leser én lagret blokkentitet i denne regionen eller på serveren med `whole_world`. Menyen og inventaret forblir urørt.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.machines.{FurnaceProgress, Machine}

pub fn furnace_progress(ctx: RegionCtx, world: World, pos: BlockPos) -> FurnaceProgress? ! AbiError {
    let Machine.Furnace(furnace) = try Machine.read(ctx, world, pos) else return none
    return some(furnace.progress)
}
```

- `Furnace` dekker ovner, masovner og røykovner. `progress` inneholder gjenværende brenntid, forløpt tilberedningstid og begge totaltidene i tikk. `fuel_speed` gjelder det nåværende brenselet. `recipes_used` teller bruk per oppskrifts-ID til resultatet tas ut. En lagret null skiller seg fra en manglende nøkkel.
- `HopperState.cooldown` forsinker overføringer så lenge verdien er positiv. En ny trakt kan ha verdien −1. `Crafter` viser gjenværende animasjonstikk, utløserflagget og sperrestatus for de ni plassene rad for rad. Bare verdien 1 setter `triggered`. Gjentatte indekser og indekser utenfor området i `disabled_slots` har ingen virkning. Plasser med gjenstander forblir aktive.
- `Jukebox` lagrer plate-ID og plass i spillelisten (−1 hvis den mangler). `elapsed` er antallet lagrede tikk. Null angir starten på sangen. Når avspillingen er stoppet, kan platen stå i uten tidsmåler. Uten plate ignoreres `ticks_since_song_started`.
- `Hive` tar med alle lagrede beboere i en bikube eller et biebol, med entitets-ID-er og tidsverdier, samt blomstens posisjon hvis den finnes. Minstetiden alene sier ikke når en bie flyr ut. `flower_pos` tar en liste eller tabell med tall.

`Machine.decode(bytes)` leser én lagret NBT-sammensetning på opptil 1 MiB. En blokkentitet som ikke støttes, gir `bad_argument`, ugyldige felt gir `bad_layout` og for store data gir `budget_exceeded`. Senere versjoner kan få flere varianter av `Machine`.

## Hvordan en blokk er {#what-a-block-is-like}

Disse forteller hvordan en blokktilstand er uansett hvor den plasseres, både for vanilla-blokker og for plugins egne. De kom med API 1.39, trenger verken verden eller kapabilitet og virker i alle scopes når pluginene er lastet inn. Bare et lagringskall, `init` og `shutdown` hos en leverandør for verdensgenerering og handlerne for [hendelsene med handlingsoppføringer](events.md#blocks-items-and-inventories) får `wrong_phase`.

| Kall | Returnerer | Mulige feil |
| --- | --- | --- |
| `block_info(state)` | En [`BlockInfo`](api/types.md#blockinfo): blokken, hardheten og eksplosjonsmotstanden, lyset den gir og tar, væsken og blokkentiteten, hvordan den brenner, de solide sidene, hva et stempel gjør med den, gjenstanden som plasserer den, hvor glatt den er, fargen på et kart, og `BLOCK_FLAG_`-biter som solid, erstattelig, fallende eller krever verktøy. | `bad_argument` for et tall som ikke er en tilstand. `wrong_phase` ved innlasting. |
| `block_shape(state, kind)` | Boksene i kollisjonen, for `BLOCK_SHAPE_KIND_COLLISION`, eller i omrisset en spiller peker på, for `BLOCK_SHAPE_KIND_OUTLINE`. 48 byte hver, og ingen for en tom form. | Det samme, og `bad_argument` for en annen type form. |
| `block_traits(state)` | Siden API 1.176: hva en blokk ber et stempel om, lydene den har, og hvilke sider som holder oppe en lykt eller en skinne. | Det samme som `block_info`, og `wrong_phase` til datapakkene er lest. |

`calcite.blocks` leser svarene for deg. `breakable`, `burns`, `waterlogged`, `pushable`, `has(info, flags)` og `sturdy(info, face)` tar en `BlockInfo`. `collision(ctx, state)` og `outline(ctx, state)` gir en liste med `ShapeBox`-er, og `top(boxes)` hvor høyt de når.

Ild og lava er to ulike spørsmål. `catches_fire(info)` sier om ild kan spre seg til en blokk, og `burns_away(info)` om den kan ødelegge blokken. Med en vannfylt blokk skjer ingen av delene. `lit_by_lava(info)` sier om lava i nærheten kan sette fyr på den. Lava tenner en kiste, som ild ikke sprer seg til, men ikke en høyball, som brenner.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.blocks.{breakable, collision, top}

fn drills(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    let state = try ctx.block_get(world, pos)
    let info = try ctx.block_info(state)
    return breakable(info) and info.hardness <= 1.5f32
}

// How high someone stands on the block there, none for one they'd fall through.
fn floor_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f64? ! AbiError {
    let high = top(try collision(ctx, try ctx.block_get(world, pos))) else return none
    return some(f64(pos.y) + high)
}
```

`BlockTraits.read(ctx, state)` leser `block_info` og `block_traits` samlet. `reaction` er det blokken ber et stempel om, og `info.push` er det et stempel gjør med den. En kiste ber ikke om noe spesielt og blir likevel stående, på grunn av blokkentiteten. `supports(face, support)` sier om en side holder oppe en spak, en lykt eller en skinne. `sounds` har lydene til blokken slik de innlastede datapakkene gir dem.

Formen er blokkens egen, uten hensyn til det som er rundt. I verdenen står blomster, bambus, spiss dryppstein og noen få andre litt ute av midten, og shulkerbokser, stempler i bevegelse, stillaser og puddersnø endrer form etter hva de inneholder eller hvem som spør. Formen på stedet er beskrevet under [En blokk der den står](#a-block-where-it-stands).

Det første av disse kallene får serveren til å regne ut alle tilstandene, én gang. Den tiden teller ikke i tick-budsjettet til en plugin.

### Blokknavn {#block-names}

`block_name(ctx, state)` i `calcite.item_names` gir navnet spillerne kjenner en blokk under, som tekst hver klient viser på sitt eget språk. Det krever API 1.176.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_names.{block_name}
import calcite.kit.{to_bytes}

pub fn show_block(ctx: RegionCtx, player: Player, state: u32) ! AbiError {
    try ctx.player_send(player, to_bytes(try block_name(ctx, state)), true)
}
```

Ikke bygg oversettelsesnøkkelen av blokkens ID. En fakkel, et skilt, et hode eller et banner på en vegg har navnet til den som står, og klienter har ingen tekst for et banner på en vegg. [`id_translation_key`](api/id.md#id_translation_key) gir riktig nøkkel for en blokk, en gjenstand eller en entitetstype.

Blokken til en plugin får en nøkkel i pluginens navnerom, `block.smith.deco.lamp` for `smith:deco/lamp`, som ressurspakken din kan oversette. Uten oversettelse ser spillerne stien med stor forbokstav i hvert ord, `Deco Lamp`.

### Interessepunkter {#points-of-interest}

Fra API 1.120 gir `point_of_interest(ctx, state)` i `calcite.blocks` et `PointOfInterest` eller `none`. Hodeenden av en rød seng har `kind` lik `minecraft:home`. Fotenden og en halmseng har ikke noe interessepunkt. En blokk fra en plugin har ikke noe i dag, uansett hva malen har. Senere versjoner kan gi den et.

For en klokke er `kind` lik `minecraft:meeting`, `max_tickets` er 32 og `valid_range` er 6 blokker. Grensen er den samme når skapninger tar plasser. En bikube har et interessepunkt med grense null. Funksjonen gjør `not_found` fra `block_poi(state)` om til `none` og sender andre feil videre. Som `block_info` krever den verken verden eller tillatelse.

### Væskehøyde {#fluid-height}

`FluidState.of(info)` leser en `BlockInfo` uten å kalle opp serveren. I en tørr blokk er `entry` lik `none` og `amount` lik 0. Både en kilde (`source`) og en fallende væske har mengden 8. Bruk `is_falling()` for å sjekke om væsken faller.

`own_height()` gir mengden i niendedeler av en blokk. `height(above)` gir 1 hvis blokken rett over inneholder samme væske, ellers får du væskens egen høyde i blokken. Kilden og de strømmende tilstandene deler én oppføring i registeret. Vann i en vannfylt blokk teller også som vann.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, STATUS_BAD_ARGUMENT, World}
import calcite.blocks.{BlockFace, FluidState}

pub fn fluid_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f32 ! AbiError {
    let here = FluidState.of(try ctx.block_info(try ctx.block_get(world, pos)))
    if here.entry == none { return 0.0f32 }
    let up = BlockFace.Up.relative(pos) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    let above = FluidState.of(try ctx.block_info(try ctx.block_get(world, up)))
    return here.height(above)
}
```

### Strøm i en væske {#fluid-current}

Siden API 1.119 gir `block_fluid_current(world, pos, state)` retningen en væske strømmer i på ett sted, som er den veien den skyver entiteter. Det er en vektor med lengde 1, eller null for en tørr blokk eller stillestående væske, og den sier ingenting om hvor hardt væsken skyver. Bruk resultatet av `block_get` for strømmen som er der nå, eller en annen tilstand for å prøve den ut. En kant kan lede strømmen til siden og en vegg føre fallende vann nedover.

Bare utførte endringer hos naboene teller. I serveromfanget viser `block_get` en blokk kallet nettopp har satt, men strømmen er fortsatt den fra før.

Funksjonen gir `bad_argument` for ugyldig tilstand eller høyde, `out_of_region` over en regiongrense, `not_found` hvis en nabochunk ikke er lastet eller er i ferd med å lastes ut, og `wrong_phase` i kallet til en leverandør eller i en tillatelsessjekk.

### En blokk der den står {#a-block-where-it-stands}

Siden API 1.176 leser disse kallene en blokk på posisjonen den har, i en region eller i serveromfanget. De laster aldri inn en chunk og tar aldri en som mangler, for luft. I en tillatelsessjekk eller et `mob_ai`-kall gir de `wrong_phase`.

| Kall | Returnerer | Mulige feil |
| --- | --- | --- |
| `block_shape_at(world, pos, state, kind)` | Boksene `state` ville hatt der, i samme format som `block_shape`. Blomster står ute av midten, og en shulkerboks er like åpen som den som står der. | `bad_argument` for en tilstand, type eller høyde som ikke finnes. `not_found` når chunken ikke er helt innlastet eller er på vei ut. `out_of_region` utenfor regionen som kaller. |
| `block_ray(world, pos, from, to, blocks, fluids)` | Hvor en linje treffer denne ene blokken og væsken i den, det nærmeste først, og på hvilken side. Blokker imellom stopper den ikke. | Det samme, og `conflict` for en blokk dette serverkallet nettopp har satt. |
| `block_signals(world, pos)` | Redstone-signalene på de seks sidene, som [`BlockSignals`](api/types.md#blocksignals). | `not_found` eller `out_of_region` for enhver chunk innen 3 blokker. `conflict` der `block_rules` i en plugin bestemmer styrken i nærheten. |
| `block_check(world, pos, state)` | [`BlockCheck`](api/types.md#blockcheck)-biter: om `state` kunne blitt stående der, og om den ville kvalt noen. | `not_found` eller `out_of_region` for enhver chunk innen 1 blokk. |

```calx
import calcite.{AbiError, BlockPos, LIVE_CLIP_OUTLINE, LiveRayHit, RegionCtx, Vec3, World}
import calcite.placed_blocks.{Signals, fit, passable}
import calcite.rays.{Ray}

pub fn has_room(ctx: RegionCtx, world: World, pos: BlockPos, state: u32) -> bool ! AbiError {
    return (try passable(ctx, world, pos)) and (try fit(ctx, world, pos, state)).survives
}

pub fn looked_at(ctx: RegionCtx, world: World, eye: Vec3, look: Vec3) -> LiveRayHit? ! AbiError {
    var ray = try Ray.directed(eye, look, 5.0)
    ray.blocks = LIVE_CLIP_OUTLINE
    return try ray.first_loaded(ctx, world, |_hit| true)
}

pub fn would_light(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    return (try Signals.read(ctx, world, pos)).powered()
}
```

`passable` går etter kollisjonen og `bounding_box` etter omrisset. En åpen grind har en boks, men stopper ingen. `collision_at` og `outline_at` gir alle boksene i verdenskoordinater.

For hver side har `Signals` det blokken der gir denne (`received`), det den driver den direkte med (`direct`), det denne gir til den siden (`given`), og styrken til redstonepulveret der (`dust`). `power()` er det sterkeste pulveret som gir den et signal, eller 15 hvis bare noe annet gjør det. Blokker satt tidligere i samme kall teller ikke ennå, heller ikke for `block_check`.

`Ray.on_block` tester én blokk. `Ray.first_loaded` går gjennom opptil `limit` blokker, 256 som standard, og feiler ved den første den ikke kan lese. Et treff ligger altså aldri bak et hull. En linje som krysser flere enn `limit` blokker, feiler med `bad_argument` før den leser noen. Live-instanser bruker `Ray.first_block` og `Signals.live` i stedet. I serverkonteksten går strålen gjennom blokker som dette kallet har fjernet. Ved en blokk som kallet har satt til noe annet enn luft, stopper søket med `conflict` til endringen trer i kraft.

## Lese skilt {#reading-signs}

`Sign.read(ctx, world, pos)` leser et innlastet skilt eller hengeskilt i denne regionen. På servernivå kreves `whole_world`. `Sign.decode(ctx, bytes)` leser én lagret sammensatt tagg på opptil 1 MiB i enhver `Ctx`. Øyeblikksbildet inneholder `hanging`, `waxed` og `allow_op_features`. Både forsiden `front` og baksiden `back` har fargen `color`, glødestatusen `glowing`, fire linjer i `messages` og eventuelt `filtered_messages`. Hver linje beholder den opprinnelige komponenten `component` og ren tekst i `plain`.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.kit.{Event}
import calcite.signs.{SignView}

pub fn filtered_first_line(ctx: RegionCtx, e: Event) -> String? ! AbiError {
    let side = (try SignView.for_command(ctx, e)) else return none
    return some(side.filtered_lines[0].copy())
}
```

I `player_sign_command` leser `SignView.for_command` den valgte siden på nytt før hver kommando. En tidligere kommando kan ha endret skiltet. Har den fjernet skiltet, returnerer kallet `none` og resten av kommandoene kan fortsatt kjøres. Hendelsen oppgir ikke spillerens filterinnstilling. De lagrede flaggene gir ingen rettigheter. Det kreves fortsatt `console` for å endre kommandoen.

`Sign.filtered_side(front)` gir samme visning fra et øyeblikksbilde. `filtered_lines` har alltid fire linjer. `has_filtered_copy` er bare sann når denne siden har en gyldig liste i `filtered_messages`. Hvis listen mangler eller har feil format, hentes alle fire linjene fra `messages` på samme side.

## Bål {#campfires}

`Campfire.read` leser et vanlig bål eller et sjelebål én gang i den gjeldende regionen eller på serveren med `whole_world`. Kodeken for gjenstander sjekker hver stabel. Bruk `slots` for å se alle fire plassene eller `slot(index)` for å sjekke en indeks fra 0 til 3. En tom plass har `item == none`, men kan fortsatt ha tikkverdier i `elapsed` og `total`. Endringer i en `ItemEdit` i øyeblikksbildet lar blokken stå urørt.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.campfires.{Campfire}

pub fn cooking(ctx: RegionCtx, world: World, pos: BlockPos, index: i32) -> String? ! AbiError {
    let fire = try Campfire.read(ctx, world, pos)
    let part = try fire.slot(index)
    let stack = part.item else return none
    return some("{stack.item_id()} {part.elapsed}/{part.total}")
}
```

`Campfire.decode(ctx, bytes)` tar imot én lagret sammensatt NBT-tagg av typen `minecraft:campfire` på opptil 1 MiB. `Items` kan mangle eller ha hull. Hver stabel må ha en egen `Slot` som byte fra 0 til 3. Manglende verdier i `CookingTimes` eller `CookingTotalTimes` starter på null. Bare de fire første heltallene i hver tabell teller. En annen type blokkenhet gir `bad_argument`. Feil format på plasser eller tider gir `bad_layout`. Feil fra blokken og gjenstandene sendes videre.

## Bryggestativer {#brewing-stands}

`BrewingStand.read(ctx, world, pos)` leser de fire tellerne i menyen på én gang i gjeldende region eller på serveren med `whole_world`. Det første paret viser gjenstående og samlet tid i tikk. Det andre viser hvor mange ladninger som er igjen, og hvor mange den siste påfyllingen ga. Det kan fortsatt ligge ubrukt brensel i brenselplassen.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.brewing_stands.{BrewingStand}
import calcite.kit.{Event}

pub fn brew_status(ctx: RegionCtx, event: Event) -> String ! AbiError {
    let stand = try BrewingStand.from_event(ctx, event)
    return "{stand.ticks_left}/{stand.total_ticks} {stand.fuel}/{stand.total_fuel}"
}
```

Ved `brew_start` har stativet brukt én ladning. Endringer i foreslått varighet trer i kraft når alle hendelsesbehandlerne er ferdige. Ved `brew` gjenstår ett tikk, før eventuell påfylling i det tikket og før ingrediensen brukes opp.

`BrewingStand.decode(bytes)` godtar én lagret sammensatt tagg for `minecraft:brewing_stand` på opptil 1 MiB. Manglende verdier for `ticks_left` (`BrewTime`), `total_ticks` (`total_brew_time`), `fuel` (`Fuel`) og `total_fuel` får henholdsvis 0, 400, 0 og 20. Et nytt stativ lagrer 0 for begge totalene fram til den første bryggingen og påfyllingen, så sjekk dem før du deler. En teller som ikke er et tall, gir `bad_layout`. En annen blokkenhet gir `bad_argument`.

## Når blokker endres {#when-blocks-are-set}

Blokker endres ikke mens kallet kjører. Hosten kontrollerer hver skriveoperasjon fortløpende og lagrer den sammen med kallet. Bare vellykkede kall endrer blokker. Et kall som returnerer en feil, krasjer eller går tom for tid, endrer ingen blokker. Et tidligere vellykket kall i samme trinn endrer fortsatt sine blokker.

Blokkene endres når trinnet som gjorde kallet, avsluttes. Et trinn kan være en kommando, en pakke med hendelsene den utløser, et svar på en forespørsel om forslag, en spiller som forlater serveren eller én tick for en blokk eller entitet. Når en spiller kommer inn i spillet, er det et eget trinn. Hver tick kjører spillernes callbacks i tre trinn. Først kommer ferdig I/O, meldinger levert ved starten av ticken, innlogginger som ennå ikke er behandlet og `tick_start`. Så kommer den globale ticken med globale meldinger og oppgaver. Til slutt kommer de øvrige meldingene og oppgavene for ticken. Senere trinn ser blokker fra tidligere trinn, men en oppgave ser ikke endringer fra andre oppgaver i samme trinn. Blokker endres i den rekkefølgen kallene anga, etter det trinnet allerede hadde satt i kø. Følgene behandles så runde for runde med nabooppdateringer, blokkcallbacks og nye skriveoperasjoner fra disse. Kjeden stoppes etter 512 runder, og serveren logger antallet blokker den hoppet over. En blokkendring og callbacken den utløser, tar én runde hver. En callback som endrer en blokk som utløser samme callback igjen, gjentas derfor rundt 256 ganger.

Håndtererne for `tick_end` utgjør et eget trinn etter at verdener og tilkoblinger er behandlet. Skrivinger i kø utføres samlet når den globale håndtereren er ferdig.

Det håndtererne av en hendelse om en blokk gjør med blokker, er på plass før serveren går videre med hendelsen. Det gjelder `block_break`, `explosion_blocks`, `sign_change`, `player_interact_block`, `player_hit_block`, `bucket_use` og `block_harvest`. Setter en håndterer av `block_break` en annen blokk der den som brytes står, er det den nye som brytes og slipper gjenstander. Setter den luft, slippes ingenting.

Verken kallet selv eller senere håndterere i samme trinn kan dermed lese endringene. `block_get` rett etter `block_set` gir den gamle tilstanden. Hosten kan ikke vise endringen på forhånd fordi resultatet av `setBlock` kan avvike fra den forespurte tilstanden. Sand i løse luften faller, en fakkel uten støtte løsner, og blokkens `onPlace` kan endre den. Siden blokkene først endres når kallet lykkes, forblir verdenen uendret hvis kallet feiler underveis.

## Trial spawners og hvelv {#trial-spawners-and-vaults}

`TrialSpawner.read` og `Vault.read` leser hver sin innlastede blokk og den lagrede blokkentiteten i gjeldende region, eller på serveren med `whole_world`. Blokken gir `phase` og `ominous`. Øyeblikksbildene inneholder bare disse verdiene, tidsangivelser og rekkevidder. Spillerlister og belønninger følger ikke med.

`cooldown_ends_at`, `next_mob_spawns_at` og hvelvets `state_updating_resumes_at` er absolutte spilltikk. Null betyr at tidspunktet ikke er satt. Send samme verdi fra `server_tick()` til `ticks_until` for alle fristene. Når en frist har gått ut, blir resultatet null. Tidspunktet alene kan ikke forutsi når en mob dukker opp eller en belønning blir delt ut.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.trials.{TrialPhase, TrialSpawner, Vault, ticks_until}

pub fn timers(ctx: RegionCtx, world: World, spawner: BlockPos, vault: BlockPos) -> (i64, i64) ! AbiError {
    let trial = try TrialSpawner.read(ctx, world, spawner)
    let lock = try Vault.read(ctx, world, vault)
    let now = try ctx.server_tick()
    let cooldown = if trial.phase == TrialPhase.Cooldown { ticks_until(now, trial.cooldown_ends_at) } else { 0i64 }
    return (cooldown, ticks_until(now, lock.state_updating_resumes_at))
}
```

For spawneren er standardverdiene for `target_cooldown_length` og `required_player_range` henholdsvis 36 000 tikk og 14 blokker (1–128). For hvelvet er `activation_range` og `deactivation_range` som standard 4 og 4,5 blokker. Bruk `decode(state, bytes)` med tilhørende `BlockData` og hele den lagrede taggen fra samme tikk, opptil 1 MiB. Ulike typer gir `bad_argument`. Ugyldige tidsangivelser eller rekkevidder gir `bad_layout`.

### Innstillinger for spawnere {#spawner-settings}

Bruk `calcite.spawners` til å redigere et øyeblikksbilde. `SpawnerSettings.read` leser en vanlig mobspawner. `decode(bytes)` forventer hele den lagrede taggen med ID-en `minecraft:mob_spawner`. En forsinkelse på `-1` ber om en ny trekning. Med spillerrekkevidde `0` aktiveres ikke spawneren. En negativ verdi slår av avstandssjekken.

`TrialSettings.read` holder `normal` og `ominous` adskilt. `TrialConfig.Named` beholder registernøkkelen. `TrialConfig.Inline` inneholder reglene for spawning og vektede belønninger. `targets(additional_players)` runder ned etter at spillerne utover den første er tatt med. Eksemplet forbereder bare en endring når den illevarslende varianten er angitt direkte.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.spawners.{TrialConfig, TrialSettings}

pub fn wave_delay(ctx: RegionCtx, world: World, pos: BlockPos) -> List<u8>? ! AbiError {
    var settings = try TrialSettings.read(ctx, world, pos)
    let TrialConfig.Inline(current) = settings.ominous.copy() else return none
    var wave = current
    wave.ticks_between_spawn = 80
    settings.ominous = TrialConfig.Inline(wave)
    return some(try settings.patch())
}
```

Ved lesing sjekkes felttypene, slik at du kan rette uvanlige lagrede verdier. `patch()` sjekker og returnerer bare feltene som avviker fra den opprinnelige avlesningen. Uten endringer får du en tom sammensatt tagg. En endret liste erstatter hele listen og beholder ekstra felt i oppføringene du tar med videre.

Bruk `block_entity_nbt_merge` i samme tilbakekall på blokken du leste. Da legges endringen i kø. Du trenger både `world_write` og `console`. Serveren sjekker blokken og bruker sine egne lagringsregler. Les blokken på nytt etter hver fletting før du endrer den igjen.

På begge typer spawnere beholder du mobben som allerede er valgt, når du endrer `potentials`. En fletting kan ikke slette nøkler. Hvis du ville mistet regler, utstyr eller andre data ved å erstatte `next_spawn` på en vanlig mobspawner, gir `patch()` feilen `bad_argument`. Erstatt `potentials` og sett `delay = -1` for å få en ny trekning ved aktivering. `SpawnPotential.of` sjekker skrivemåten til ID-en uten å slå opp mobben. For en trial spawner kan du bare lese nedkjølingstiden og spillerrekkevidden.

## Gjenopprette endringer {#restoring-changes}

API 1.5 legger til `world_restore(world, plan)`, som angrer en gruppe endringer som hører sammen, for eksempel en ødelagt kiste, itemene den mistet og det spillerne plukket opp av dem. Kallet endrer dem bare hvis blokkene, itemene og plassene fortsatt har det planen forventer. Ellers rapporterer det en konflikt og endrer ingenting.

Ved [gjenoppretting med tilstandskontroll](inventories.md#inventory-recovery) bruker du `Recovery.world` med `Recovery.set_block`, `Recovery.held` med `Recovery.set_held` eller `Recovery.entity` med `Recovery.invert_entity`. Send hele øyeblikksbildet. Serveren kan avvise et mål som ikke er lastet inn, eller en utrygg reversering. Sjekk `status` og `durability` på hver blokkvittering. Rader i ulike verdener bekreftes hver for seg.

Kallet krever `world_write`, `action_audit` og en `"world_restore_result"`-handler, det eneste stedet utfallet kommer. Med `require-trusted-plugins=true` må operatøren [gi `action_audit`](events.md#events-that-need-another-capability). Gjør kallet fra et regionkall, for eksempel en kommando eller en oppgave. Handlerne for [hendelsene med handlingsoppføringer](events.md#blocks-items-and-inventories) kan ikke gjøre det, så lagre oppføringene deres med `data_write` og bygg planen fra dem senere.

Planen er en NBT-sammensetning:

| Nøkkel | Inneholder |
| --- | --- |
| `key` | En valgfri Long, som gis tilbake i resultatet. |
| `flags` | Valgfrie `BlockUpdate`-flagg for blokkene, en Int. De må ta med `BLOCK_UPDATE_SUPPRESS_DROPS` og `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`, så en beholder planen erstatter, mister ingenting. Standard legger til `BLOCK_UPDATE_NEIGHBORS \| BLOCK_UPDATE_CLIENTS`. |
| `blocks` | Blokkene som skal settes. Hver har `pos` (tre heltall), `expect` (tilstanden som må være der, slik `after` i en bruddoppføring skriver den), `state` (tilstanden som skal settes, slik `before` skriver den), en valgfri `expect_entity` (blokkentiteten som må være der; uten den, ingen) og en valgfri `entity` (dataene til den nye blokkentiteten, i stedet for det den hadde, så en beholder holder bare de `Items` den gir; en `minecraft:vault` beholder sin `server_data` når denne ikke har en). Uten `entity` er blokkentiteten slik det å sette blokken etterlater den. |
| `items` | Items på bakken som skal tas tilbake. Hvert har `uuid` (itementitetens UUID som tekst, slik `spills` og opptaksoppføringer gir den), `expect` (stabelen det må ha, antall medregnet) og en valgfri `take` (hvor mange, fra 1 til stabelens antall; standard er alle). |
| `slots` | Spillerplasser som skal settes. Hver har `player` (en UUID som tekst), `slot` (en menyplass fra 9 til 45, nummerert som opptaksoppføringer nummererer dem), en valgfri `expect` (stabelen som må være der; utelat den for en tom plass) og en valgfri `set` (stabelen som skal legges der; utelat den for å tømme plassen). |

En plan har høyst 4 096 oppføringer, og ingen to ganger. Hosten sjekker planen når kallet gjøres:

- `bad_argument` for en tom eller feilformet plan, en tilstand som ikke kan tolkes, en stabel som ikke er gyldig, en `take` utenfor området, en plass der `set` er lik `expect`, eller `flags` uten `BLOCK_UPDATE_SUPPRESS_DROPS` og `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`. Også for en `entity` der ikke hver av `Items` er en stabel med sin egen `Slot` og et antall på 1 eller mer, eller som ville fylt seg selv: en med `LootTable` eller `ejecting_loot_table`, eller med en `container`- eller `container_loot`-komponent, med eller uten `minecraft:`.
- `conflict` for en plan som ville etterlatt flere av et item enn den finner. For hver itemtype (ID og komponenter) kan det planens `entity`-tagger har utover `expect_entity`, pluss det `set`-stablene har utover `expect`, ikke overstige det `items` tar tilbake. En `entity` har stablene i `Items`, `Book`, `RecordItem` og `item`, og for en `minecraft:vault` også dem i `server_data.items_to_eject`; en blokk uten en teller ikke, og heller ikke `server_data` i en `expect_entity` når `entity` ikke har en, siden `minecraft:vault` beholder den. Selve blokkene teller ikke, heller ikke det de er laget av, som `sherds` i en dekorert krukke, eller items inne i andre items, som innholdet i en shulkerboks. Ta derfor tilbake itemet en ødelagt beholder selv mister, i tillegg til innholdet. Sjekken hindrer at en angring kopierer items; den begrenser ikke hva `world_write` ellers kan lage.
- `out_of_region` for en blokk utenfor regionen som gjør kallet, og `wrong_phase` og `stale_handle` der `block_set` ville gitt dem. Items kan være hvor som helst i verdenen, og plasser kan tilhøre enhver pålogget spiller. En plugin uten abonnement på `"world_restore_result"`, eller et kall som ikke kan gjøre det, får også `wrong_phase`.
- `budget_exceeded` for en plan med mer enn 4 096 oppføringer eller 1 MiB, eller når 256 gjenopprettinger allerede venter.

Planen kjører når neste tick starter, høyst 16 per tick i rekkefølgen de ble laget, og høyst 256 venter for alle plugins til sammen, medregnet dem som kjører denne ticken og resultater som ikke er levert ennå. Da sammenligner serveren hver oppføring med verdenen:

- En blokk er i konflikt hvis chunken ikke er helt innlastet (`unloaded`), hvis tilstanden eller blokkentiteten ikke er det planen forventer (`changed`), hvis den har en `entity` og `state` ikke har noen blokkentitet som kan ta den (`no_block_entity`), eller hvis en annen plugins boks avviser den (`guarded`).
- Et item er i konflikt hvis det ikke ligger noe item med den UUID-en på bakken i den verdenen (`missing`), hvis stabelen ikke er `expect` (`changed`), eller hvis en annen plugins boks avviser det (`guarded`). Et item som er slått sammen med et annet, har gått inn i en trakt eller har forsvunnet, mangler.
- En plass er i konflikt hvis spilleren ikke er pålogget (`offline`), eller hvis plassen ikke har `expect` (`changed`). En duplisert spiller-UUID gir `ambiguous`.

Hvis noe er i konflikt, endrer serveren ingenting. Ellers tar den tilbake itemene, setter plassene og setter så blokkene i rekkefølge, hver med sin `entity`. Først når alle er satt, og bare når `flags` har `BLOCK_UPDATE_NEIGHBORS`, får naboene deres beskjed, i samme rekkefølge, så en blokk som forsvinner ikke kan ødelegge en annen planen setter, som foten til et stempel etter hodet. Formoppdateringer kjører fortsatt idet hver blokk settes, så en plan som fjerner en blokk og det som står på den, bør liste det som står på den først. I begge tilfeller får hver av pluginens `"world_restore_result"`-håndterere en `record` én gang, en tick senere for en håndterer pluginens budsjett ikke hadde tid igjen til, med:

| Nøkkel | Inneholder |
| --- | --- |
| `schema` | Int 1. |
| `key` | Planens `key`, hvis den hadde en. |
| `tick`, `time` | Server-ticken og Unix-tiden i millisekunder. |
| `world` | Dimensjons-ID-en. Utelatt hvis verdenen ble lastet ut. |
| `outcome` | `"applied"` eller `"conflict"`. |
| `status` | Fra 1.192 er verdien `applied`, `partial`, `failed` eller `conflict`. Det eldre feltet `outcome` kan fortsatt vise `applied` selv om rader feiler. |
| `entries`, `failed_count`, `complete` | Antall oppføringer totalt og antall mislykkede oppføringer, begge Int. `complete` er Byte 1 bare når alt lyktes. |
| `conflicts` | Én sammensetning per konflikt: `kind` (`"block"`, `"item"`, `"slot"` eller `"world"`), `index` (plassen i planens liste), `reason` (`"unloaded"`, `"changed"`, `"missing"`, `"offline"`, `"ambiguous"`, `"no_block_entity"` eller `"guarded"`) og, for `changed`, `found`: tilstanden som tekst, eller blokkentiteten, stabelen eller plassen som ble funnet, en tom sammensetning for ingen. Tom når planen ble brukt. |
| `op` | Når planen ble brukt: handlingsnummeret for økten, fra samme teller som `op` i oppføringene. |
| `failed` | Når planen ble brukt: én sammensetning per oppføring som ikke tok, med `kind`, `index` og `reason` `"failed"` eller `"not_applied"`, altså et item der antallet ikke kunne settes, eller en blokk som ikke var sin `state` da alle var satt, som TNT som tennes idet den plasseres, eller der `entity` ikke ble lastet eller mistet en stabel den ga, som en i en plass beholderen ikke har. Utelatt når alle oppføringene tok. Når uttak av gjenstander feiler, får overhoppede rader årsaken `not_applied`. |
| `trimmed` | Byte 1 når oppføringen ville gått over grensen på 1 MiB for hendelser, så `found` utelates for hver konflikt. |

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "undo", name: "Undo", version: "0.1.0")
pub struct Undo {
    restored: Restored
}

@on("world_restore_result")
pub fn restored(ctx: GlobalCtx, e: Event) ! AbiError {
    let Tag.Compound(record) = e.fields.find("record") else return
    let Tag.String(status) = record.find("status") else return
    let Tag.Byte(complete) = record.find("complete") else return
    let Tag.Int(failures) = record.find("failed_count") else return
    let request: i64? = e.get("request")
    try ctx.log(LOG_LEVEL_INFO, "Restore {request ?? 0} {status}, complete={complete}, failed={failures}")
}
```

## Beskytte, loggføre og redigere en verden {#protect-log-and-edit-a-world}

API 1.11 har egne kall for å beskytte områder, loggføre endringer og gjøre store redigeringer. `calcite.world_tools` gir dem typer. Be om `action_audit` for å lese endringer og `world_write` for resten. De rå kallene er `world_changes_watch`, `world_changes_read`, `world_guards_set`, `world_guards_read`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_feature_preview`, `world_copy`.

`set_guards` erstatter boksene pluginen beskytter i en verden. Serveren bruker dem selv, uten å kalle pluginen, på eksplosjoner, ild, væsker, stempler, mobs, vekst og de andre årsakene i [`world_guards_set`](api/world.md#world_guards_set). Bruk `deny_from_outside` for å stoppe vann eller et stempel ved grensen uten å røre dem på innsiden. Der bokser overlapper, gjelder den med høyest prioritet som nevner årsaken. Boksene overlever en omlasting og en feil som slår av pluginen, så sett dem på nytt bare når de endres. De lagres med verdenen, så de gjelder fra første tick etter en omstart, og boksene til en plugin som ikke er der, venter på den. Blir filen de ligger i, `data/calcite/guards.dat` i dimensjonens mappe, ødelagt, beskytter de ingenting før pluginen setter dem på nytt. Da står verdenen i serverloggen, og filen blir tatt vare på som `guards.dat_old`.

De samme boksene hindrer spillere i å ødelegge, bygge, åpne beholdere, bruke dører, skade dyr og resten av handlingene, `ACT_BREAK` til `ACT_WARP`; `all_player_acts` samler de vanlige. `members` velger hvilken av listene gitt til `set_guards` som får gjøre dem, `exempt` lister spillere ingen boks avviser, `message`, høyst 65 535 byte, vises til den som avvises, og `corners` skjærer boksen til et polygon.

Bokser kan også avvise å gå inn (`ACT_ENTER`) og ut (`ACT_LEAVE`), å slippe og plukke opp items, enderperler og korusfrukt, og med `all_commanded` det kommandoer og andre plugins endrer. En plugins egne bokser stopper den aldri, og en kommando eller redigering gjort for et medlem slipper gjennom. Det omfatter entitetene de legger til, endrer eller fjerner, slik `/summon` og `/kill` gjør. `ACT_ARRIVE` avviser å komme dit med en kommandos teleportering, ved å bli med eller ved å gjenoppstå, og en som ville blitt med eller gjenoppstått der, havner på spawn i verdenen. `ACT_HEAL` og `ACT_HUNGER` stopper naturlig helbredelse og sult, også for medlemmer. Med `mobs` gjelder det en boks sier om at mobs dukker opp, bare de entitetstypene. Gi en boks et `tag`, så forteller `"player_boxes_changed"` pluginen når en spiller går inn eller ut, uansett hvordan. For å avgjøre en enkelt handling selv avbryter du `"block_break"`, `"block_place"`, `"player_interact_block"`, `"player_interact_entity"` eller [`"player_attack_entity"`](events.md).

Fra API 1.40 kan en boks gjelde bare noen ting. `types` nevner blokker, entitetstyper og gjenstander, eller tagger med dem etter en `#`, også pluginens egne, og alt boksen sier, gjelder da disse, eller med `all_but` alt annet. Bokser med lavere prioritet avgjør resten. Så en tomt som avviser bygging, kan likevel la alle sette opp fakler, med en boks til over den, som `Guard.about` lager av den første. Det en mob eller en eksplosjon gjør, handler om entiteten bak det. Det verdenen gjør, handler om blokken som vokser, sprer seg, råtner eller smelter, eller det stedet dens blir til. Det en spiller bygger med, setter ned eller endrer, handler om gjenstanden og om blokken eller entiteten, og det er nok at én av dem er i `types`. Der gjenstanden ikke har noe med det å gjøre, som når noen stiller en forsterker, dreier det som er i en ramme, eller setter seg på en pute, handler det bare om blokken eller entiteten, og det samme gjelder å bryte, slå, åpne og bruke. En tom liste gjelder ingenting. `all_typed` har årsakene en slik boks kan nevne, og `set_guards` feiler med `bad_argument` for andre. Et navn serveren ikke har, gjelder ingenting, og en tagg følger `/reload`.

Bruk `types` for å beskytte pluginens egne mobber mot angrep fra spillere. Som i 1.0 beskytter bokser uten `types` fortsatt objekter med `pickable` mot direkte slag og prosjektiler med `ACT_BREAK` og `ACT_PLACED_HURT`. Tagger og navn som `:bat` gir bare treff i `types`. Den gamle lista `mobs` bruker fortsatt bare ID-er for entitetstyper når mobber dukker opp. Bare lister som `types` bruker, teller med i grensen på 65 536 navn per kall, og hver delte liste telles én gang.

Noen av flaggene en regionplugin gjerne har, som bokser:

| Flagg | Årsak | `types` |
| --- | --- | --- |
| `enderman-grief` | `CAUSE_MOB` | `minecraft:enderman` |
| `snowman-trails` | `CAUSE_MOB` | `minecraft:snow_golem` |
| `snow-fall` | `CAUSE_FREEZE` | `minecraft:snow`, `minecraft:powder_snow_cauldron` |
| `ice-form` | `CAUSE_FREEZE` | `minecraft:ice` |
| `leaf-decay` | `CAUSE_DECAY` | `#minecraft:leaves` |
| `crop-growth` | `CAUSE_GROWTH` | `#minecraft:crops` |
| `sleep` | `ACT_USE` | `#minecraft:beds` |
| `lighter` | `ACT_BUILD` | `minecraft:flint_and_steel`, `minecraft:fire_charge` |
| `item-frame-rotation` | `ACT_BUILD` | `minecraft:item_frame`, `minecraft:glow_item_frame` |
| `enderpearl` | `ACT_WARP` | `minecraft:ender_pearl` |
| `chorus-fruit-teleport` | `ACT_WARP` | `minecraft:chorus_fruit` |

En boks blir spurt om blokken en spiller bryter eller setter ned, med den andre halvdelen, og ikke om det som følger med den. En som tar vare på skilt, fakler eller skinner, lar noen grave ut blokken de står på, så de faller av, og en som tar vare på kort gress, snø eller vann, lar noen bygge inn i dem. Nevn det de står på også, eller avbryt `"block_break"` og `"block_place"`. Det blir ikke spurt på nytt om det en annen plugin gjør en blokk til i `"block_place"`. Å tenne på en creeper er `ACT_USE_ENTITY`, om creeperen, så `lighter` stopper det ikke. Golemer og withere er unntaket: Hvis en boks nekter endring av én blokk i mønsteret, eller kista en kobbergolem etterlater, bygges ingenting og alle blokkene blir stående.

Å sette en gjenstand i en ramme og å dreie den der er den samme handlingen, og det er også å ri en mob og å mate den. En boks som hindrer `#minecraft:logs` i å vokse, etterlater et tre uten stamme, så nevn spiren for å stoppe hele treet. Senger og livsankre eksploderer uten noen entitet bak seg, så bare en boks med `all_but` eller uten `types` stopper dem.

`joined` gjør bokser med samme nummer til ett sted for `deny_from_outside`: vann, lava og stempler går fra den ene til den andre, men fortsatt ikke inn fra noe annet sted. Det er for tomter som består av flere bokser. En annen plugins bokser med det nummeret holdes atskilt fra dine.

`message` er ren tekst. For farger, oversettelser eller tekst når pekeren holdes over, gir du `text` en komponent i stedet, som `try Text.parse("<red>This plot is taken").component(ctx)`. En `translate` med en `fallback` viser hver spiller sitt eget språk når en ressurspakke har det. Den sendes på nytt for hvert klikk som avvises, så hold den kort. `set_guards` feiler med `bad_argument` for en `text` på over 64 KiB.

`read_guards` gir tilbake boksene til denne pluginen slik `set_guards` tar dem, med høyeste prioritet først. Det er for å sjekke hva en verden fortsatt har etter en omstart, eller for en plugin som ikke lagrer noe selv. Den gir det som gjelder nå, altså ikke det samme kall nettopp har satt, og den leser alle boksene hver gang, så ikke kall den hver tick.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{read_guards, set_guards}

@plugin(id: "signs", name: "Signs", version: "0.1.0", api: "1.40")
pub struct Signs {
    sign: Sign
}

@command("sign")
pub fn sign(ctx: RegionCtx) -> Text ! Text {
    let count = match repaint(ctx) { ok(n) => n, err(e) => fail Text.plain("failed {e.code}") }
    return Text.plain("{count} boxes")
}

// Puts one message on every box this plugin has in the world.
fn repaint(ctx: RegionCtx) -> usize ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    var mine = try read_guards(ctx, world)
    let text = try Text.parse("<red>This plot is taken").component(ctx)
    for i in 0..mine.guards.len() { mine.guards[i].text = text.copy() }
    try set_guards(ctx, world, mine.guards, mine.members, mine.exempt)
    return mine.guards.len()
}
```

Bokser skiller ikke mellom typer skade. Det gjør [`"entity_damage"`](events.md), så avbryt den hendelsen i stedet. Dette eksempelet lager en tomt med to bokser og to unntak:

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_BUILD, ACT_USE, CAUSE_MOB, Guard, all_fluids, all_player_acts, mask_of, set_guards}

@plugin(id: "plots", name: "Plots", version: "0.1.0", api: "1.40")
pub struct Plots {
    plot: Plot
}

@command("plot")
pub fn plot(ctx: RegionCtx) ! Text {
    match lay_out(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay_out(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let house = Guard {
        min: BlockPos { x: 0, y: -64, z: 0 },
        max: BlockPos { x: 31, y: 319, z: 31 },
        deny: all_player_acts(),
        deny_from_outside: all_fluids(),
        message: "This plot is taken",
        joined: 1,
    }
    // Water may run from the house into the garden, but not in from the street.
    var garden = house.copy()
    garden.min.x = 32
    garden.max.x = 47
    // Anyone may put down torches and beds in the house, and sleep there.
    var guests = house.about(["minecraft:torch", "#minecraft:beds"], allow: mask_of([ACT_BUILD, ACT_USE]))
    guests.priority = 1
    // Endermen leave the garden alone. A snow golem still leaves its trail.
    let endermen = garden.about(["minecraft:enderman"], deny: mask_of([CAUSE_MOB]))
    try set_guards(ctx, world, [house, garden, guests, endermen])
}
```

`watch_changes` lagrer hver senere endring av en blokk i verdenen, og av plasser i beholdere og blokkentitetsdata med mindre `data` er false. Hver endring oppgir årsaken og, når serveren vet det, spilleren eller entiteten, pluginen og blokken den kom fra. En kommandos endring oppgir spilleren som kjørte den. Verdensgenerering loggføres ikke. Med `items` lagrer den også hva som skjer med hvert item på bakken: sluppet, plukket opp, slått sammen med et annet eller tapt, med UUID-en fra `ItemIds.of`. Det en spiller kaster, har spilleren som årsak, og det har også det som faller fra en blokk de hakker ut eller en mob de dreper i nærkamp. Bare et item som ble kastet, har en `thrower` i sin `ItemIds`: spilleren eller moben som kastet det. Er årsaken en annen spiller enn `thrower`, var det en mob som kastet det på grunn av spilleren, slik en allay eller en kobbergolem kan gjøre. Et item som går gjennom en portal, forsvinner fra den ene verdenen og opprettes i den andre, begge deler med `CAUSE_PORTAL`, og beholder sin `thrower`. Tas det dit av en kommando eller en plugin, er det årsaken. Med `entities` lagrer den rammer, malerier, rustningsstativer, båter, gruvevogner og End-krystaller som settes opp og går tapt, med dataene som setter dem tilbake.

Med `held`, fra API 1.42, lagrer den også hver plass som endres i en ramme, et rustningsstativ, en båt med kiste, en gruvevogn med kiste eller trakt og enderkisten til en spiller. `HeldChange.of` leser en slik endring: UUID-en til entiteten eller eieren av enderkisten, plassen, stabelen før og etter, og hvor mye gjenstanden i en ramme er dreid. Det slår på `entities` også, siden en som settes opp eller går tapt med gjenstander i seg, gir én enkelt endring, med alt den inneholder i dataene. En chunk som lastes inn eller ut, endrer ingenting. Der en stabel går mellom en entitet og en blokk eller en gjenstand på bakken, kan endringen for entiteten komme etter den andre. Endringen for en enderkiste er der eieren står, i verdenen eieren er i. Esler og andre dyr med kister, og det mobs har på seg, lagres ikke. En eldre server avviser `held` med `bad_argument`.

For å legge en slik stabel tilbake må du først se etter om plassen fortsatt har det endringen etterlot i den, siden ingen av disse kallene gjør det.

- En ramme: `entity_nbt_merge` med `Item` og `ItemRotation`. En `Item` på `minecraft:air` tømmer den.
- En båt med kiste eller en gruvevogn: `entity_nbt_merge` med `Items`, som erstatter hele listen. Hent listen fra `entity_nbt_read` og endre plassen i den.
- En som er borte: `Edit.add_entity` med dataene fra dens `CHANGE_ENTITY_GONE`, som har alt den inneholdt.
- En enderkiste, mens eieren er pålogget: `item replace entity <name> enderchest.<slot> with <item>`, kjørt med `command_run_console`.

Les sider med `read_changes`, og lagre hver side før du leser videre fra dens `next`, som lar serveren glemme de tidligere. Er `missed` ikke 0, leste pluginen for sent, og så mange endringer er borte. `MISSED_UNKNOWN` er ikke et antall, men står for et nummer fra en tidligere logg.

Hver verden har sin egen endringslogg med egne numre, og den lagres ikke på disk. En ny begynner når serveren starter, også ved en hot restart, når verdenen lastes inn igjen, og når en plugin begynner å overvåke en verden ingen overvåket. En `next` fra en tidligere logg gir en side fra den eldste endringen som er lagret, med `missed` satt til `MISSED_UNKNOWN`, selv om pluginen hadde lest alt. En omlasting av en plugin begynner ikke en ny logg. `"server_stopping"` kan fortsatt lese loggen, så les den til slutten der, og også i `"tick_end"` hvis ingenting må gå tapt i et krasj. `on_unload` kan det ikke. Lagre med hver side om `waiting` var 0. Etter en omstart viser det om pluginen lå etter. Det som endret seg etter den siste lesingen, mens spillerne forlot serveren og den stoppet, beholdes ikke for noen plugin.

`Edit` samler blokker for `queue`, som fordeler dem over ticks og laster chunkene som trengs. Sett hver blokk én gang, for delene av en stor redigering går side om side. `read_edit` gir framdriften og til slutt radene som angrer den. `queue_rows` bruker dem og lar blokker som er endret siden, stå. Hvis en redigering satte noen blokker to ganger og angringen tar mer enn én side, legger du hver side i kø når redigeringen for den forrige er ferdig, ellers blir noen av de blokkene stående som de er. En redigering overlever ikke at serveren stopper. Blokker som en annen plugins boks beskytter, telles som konflikter. Fra API 1.31 teller `refused` disse konfliktene bare med `stream: true` og er ellers null. `set_line` og `fill` tar like liten plass som én blokk for hver rad østover, `set_biome` setter biomer, og `add_entity` og `remove_entity` legger til og fjerner entiteter; alt dette kommer tilbake når du angrer. En celle med flere biomer får bare tilbake biomet i det laveste hjørnet. En redigering som lagrer angrerader, lar blokken stå og teller en feil i `failed` hvis den ikke kan skrive blokkentitetens NBT. Bare med `stream: true` hopper den også over en blokk eller entitet og teller en feil hvis angreraden og sidehodet på 64 byte til sammen ville overskride 1 MiB. Det som går i stykker ved siden av en redigering, er ikke med i angringen, som en fakkel på en vegg den tok bort, eller den andre halvdelen av en dør. Send med `flags: BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_KNOWN_SHAPE`, så blir de stående som de er.

`copy_area` kopierer en boks på opptil 268 435 456 blokker, nær eller fjern, med blokkentitetsdataene og, om du ber om det, biomene og entitetene. Les radene med `read_edit` når den er ferdig, og lim inn hver side med `paste`, flyttet så langt du vil, eller gå via `rows_in` for å snu eller filtrere dem først. Mens en redigering eller kopiering pågår i en verden, faller ikke malerier og rammer der ned om veggen mangler, så de kan limes inn før den. En plugins kopier, redigeringer og angrerader tar høyst 64 MiB i en verden, og en som ikke finner mer plass, stopper der med `EDIT_STOPPED`, eller venter med `stream: true` på at radene leses. Med `stream: true` stopper kopien før en rad som sammen med sidehodet på 64 byte ville overskride 1 MiB. Å spørre boksene tar langt under et mikrosekund uansett hvor mange de er, overvåking legger litt til hver blokkendring, og ingenting loggføres i en verden ingen plugin overvåker.

Fra API 1.186 prøver `preview_feature` en feature som `minecraft:oak` på en posisjon uten å endre verdenen, også features fra datapakker og plugins. Følg den med `read_edit`, der radene er blokkene den ville satt, og plasser dem med `queue_rows`, eller med `paste` for å flytte eller dreie dem. De respekterer boksene til andre plugins og kan angres som enhver redigering, og samme seed gir de samme radene så lenge verdenen der er uendret. `failed` teller entitetene featuren ville lagt til. De er ikke med i radene, og det er heller ikke blokkticks og nabooppdateringer. En forhåndsvisning som ender med `EDIT_STOPPED`, har -1 i `failed` når featuren ikke finnes, og -2 når den feilet underveis. Med 0 eller mer var det ikke plass nok, og radene er ufullstendige. En plugin kan ha 64 forhåndsvisninger på vent i en verden.

Behold en rad fra `rows_in` med `edit.row(row)` eller hopp over den. Hopp over `ROW_ADD_ENTITY` for å utelate en kopiert entitet. I en rad med minst fem blokker beholder `edit.row(try row.block_span(3, 2))` den fjerde og femte blokken, telt østover før rotasjonen. Bytt ut den fjerde med `edit.row(try row.block_span(3, 1, some(stone)))`. En enkelt blokk har forskyvning 0. Resultatet beholder `expect` og fjerner bare dataene til blokkentiteten hvis tilstanden endres. For å snu en kiste og beholde innholdet legger du dataene tilbake med `data: row.data.copy()`.

`tree_rows(bytes, origin)` i `calcite.world_tools` leser et eksisterende resultat fra `live_tree` i rekkefølge, inkludert luft. Oppgi posisjonen til ungtreet som `origin` for å få verdenskoordinater, eller utelat den for å få relative posisjoner. Et kall til `live_tree` fører verdens slumptallsgenerator videre. Å lese radene påvirker den ikke. Radene inneholder bare blokktilstander, så et bibol blir tomt.

For å sette et område tilbake slik det ble generert, åpner du en midlertidig verden med `world_like`, som setter `like` i innstillingene over, og bruker `copy_area` på den med samme boks. Lim inn radene i den ekte verdenen uten å flytte dem, og fjern den midlertidige verdenen med `world_delete`. Dette krever rettigheten `dynamic_worlds`.

```calx
import calcite.{AbiError, BlockPos, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_PVP, Edit, Guard, all_explosions, all_fire, all_fluids, all_player_acts, mask_of, read_changes, set_guards, watch_changes}

@plugin(id: "keeper")
pub struct Keeper {
    keep: Keep
    floor: Floor
    recent: Recent
}

@command("keep")
pub fn keep(ctx: RegionCtx) ! Text {
    match protect(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn protect(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    try watch_changes(ctx, world)
    try set_guards(ctx, world, [Guard {
        min: BlockPos { x: -64, y: -64, z: -64 },
        max: BlockPos { x: 63, y: 319, z: 63 },
        deny: all_player_acts() | all_explosions() | all_fire() | mask_of([ACT_PVP]),
        deny_from_outside: all_fluids(),
        message: "This is spawn",
    }])
}

@command("floor")
pub fn floor(ctx: RegionCtx) ! Text {
    match lay(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:stone"))
    var edit = Edit.new()
    edit.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 63, y: 80, z: 63 }, stone)
    _ = try edit.queue(ctx, world, rate: 2048)
}

@command("recent")
pub fn recent(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let page = try read_changes(ctx, world, most: 256)
    for change in page.changes {
        let cause = page.causes[change.cause].copy()
        try ctx.log(LOG_LEVEL_INFO, "{change.pos.x} {change.pos.y} {change.pos.z}: cause {cause.kind}")
    }
}
```

Denne sier hvem som tok hva ut av båter med kiste, gruvevogner, rammer, stativer og enderkister:

```calx
import calcite.{AbiError, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{HeldChange, read_changes, watch_changes}

@plugin(id: "carts")
pub struct Carts {
    watch: Watch
    held: Held
}

@command("cartwatch")
pub fn watch(ctx: RegionCtx) ! Text {
    match start(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn start(ctx: RegionCtx) ! AbiError {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), held: true)
}

@command("carts")
pub fn held(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let page = try read_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), most: 100)
    for change in page.changes {
        let was = HeldChange.of(change) else continue
        if was.before.is_empty() { continue }
        let who = page.causes[change.cause].actor else continue
        try ctx.log(LOG_LEVEL_INFO, "{who.most} {who.least} changed slot {was.slot} of a {was.entity}")
    }
}
```

### Legg gjenstander tilbake i en beholder {#put-items-back-into-a-container}

`Edit.set_slot`, fra API 1.33, setter én plass i en beholder, nær eller fjern, og lar resten være. Gi den det som skal være i plassen på det tidspunktet, som `expect`, eller `none` for hva som helst, så blir en plass noen har brukt siden, stående som den er og telles som en konflikt. `undo_slot` gjør dette for en endring `read_changes` ga: Den legger tilbake det som var i plassen, eller teksten på et skilt og platen i en platespiller, hvis det som erstattet det, fortsatt er der.

- En stabel er NBT uten en plass, slik en loggført endring har den, og tom for ingenting.
- Plassene er blokkentitetens egne, så hver halvdel av en dobbeltkiste har 0 til 26.
- Serveren leser og skriver alt en beholder inneholder, selv for én plass. Derfor teller hver rad med i `rate` som en blokk for hver plass, og en til for hver 8. byte av dataene til beholderen. Det gjør også å ta bort eller sette en hel blokk med data, eller en entitet. En kiste full av fylte shulkerbokser kan telle som over 10 000 blokker.
- Selve blokken blir stående som den er, bortsett fra en utskåret bokhylle, en platespiller og en lesepult, som viser i tilstanden om det er noe i dem.
- En beholder der looten ikke er trukket ennå, avviser alt som konflikter. En gjenstand serveren ikke kan lese, en plass beholderen ikke har, eller en loot table telles i `failed`, og det som var der, blir. Så en kiste der looten er trukket, kan tømmes igjen, men ikke gå tilbake til før den ble trukket.
- En åpen meny viser den nye stabelen i samme tick. En spiller som tok stabelen først, beholder den, og redigeringen finner da en konflikt, så ingenting dobles.
- Angringen av en slik redigering leses og legges i kø som alle andre.

Vil du se hva som blir angret før du legger det i kø, kaller du `row.slots()` for hver rad fra `rows_in`. Hver `SlotEdit` viser plassen, stabelen som skal legges tilbake og det forventede innholdet. Plass `-1` inneholder de øvrige dataene for blokkentiteten. En tom `stack` tømmer plassen. For `expect` godtar `none` alt innhold, mens `some([])` krever at plassen er tom. Andre typer rader gir en tom liste.

Behold hver angrerad uendret, inkludert den valgfrie kontrollen av blokkentiteten. `rows_in` skiller kontrollen fra `EditRow.data`. Send raden til `Edit.row` for å beholde begge.

`/guard_chests` begynner å loggføre, og `/give_back` angrer det som er flyttet siden. En plass som ble endret flere ganger, settes én gang, siden delene av en stor redigering går side om side:

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{CHANGE_DATA, CHANGE_SLOT, Change, Edit, read_changes, watch_changes}

@plugin(id: "give_back", name: "Give back", version: "0.1.0")
pub struct GiveBack {
    use_it: UseIt
    guard_chests: GuardChests
    give_back: GiveBackCommand
}

@permission("give_back.use", default: Access.Op, level: 2)
pub struct UseIt {}

@command("guard_chests", requires: "give_back.use")
pub fn guard_chests(ctx: GlobalCtx) -> Text ! Text {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")))
    return Text.plain("Logging.")
}

@command("give_back", requires: "give_back.use")
pub fn give_back_command(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    // What each slot held before the first of its changes and after the last.
    var slots = LinkedMap<String, Change>()
    var from = 0i64
    loop {
        // Reading on lets the server forget the page before.
        let page = try read_changes(ctx, world, from: from)
        if page.changes.is_empty() { break }
        for change in page.changes {
            // Not what this command put back earlier, or it would take that out again.
            if page.causes[change.cause].plugin == "give_back" { continue }
            if change.kind != CHANGE_SLOT and change.kind != CHANGE_DATA { continue }
            let key = "{change.pos.x} {change.pos.y} {change.pos.z} {change.slot}"
            var whole = change.copy()
            if let first = slots.find(key) { whole.before = first.before.copy() }
            slots.insert(key, whole)
        }
        from = page.next
    }
    var edit = Edit.new()
    for (_, change) in slots { _ = try edit.undo_slot(change) }
    if edit.len() > 0 { _ = try edit.queue(ctx, world) }
    return Text.plain("Putting back {edit.len()} changes.")
}
```

Den ber om `action_audit`, `commands`, `permissions` og `world_write`.

### Lim inn en kopi speilvendt eller rotert {#paste-a-copy-mirrored-or-turned}

Gi `paste` en `turn`, fra API 1.34, så plasserer serveren radene: speilvendt, deretter rotert rundt blokken `about` og så flyttet med `by`. Pluginen sender hver side videre slik den leste den, uansett hva den inneholder.

- `mirror` og `rotation` er de samme som i [`blocks_transform`](#mirror-and-rotate-a-selection), også `BLOCK_MIRROR_UPSIDE_DOWN`, og blokker roteres slik de gjør der. Kister beholder gjenstandene sine, og skilt beholder teksten.
- Rammer og malerier roteres med veggen sin, og andre entiteter med det som rir på dem. Opp ned blir de andre stående oppreist, like høyt oppe i blokken sin som før.
- Henvisninger til andre steder i dataene, som `hive_pos` hos en bie eller `exit_portal` i en Ende-port, beholder de opprinnelige koordinatene.
- `Turn {}` bare flytter radene. Det er raskere enn `paste` uten den, som går gjennom hver rad i pluginen.
- `Turn.place` sier hvor en blokk havner, for å finne hjørnene av området en innliming kommer til å dekke.
- Biomer kommer i celler på 4 blokker hver vei. De passer sammen der hjørnet av en rotert celle havner på hjørnet av en annen, og går ellers til cellen det havner i.
- `Edit.turn` gjør det samme for radene du legger til i en `Edit` etter den. En tilstand de forventer, sammenlignes slik du ga den, ikke rotert.
- En redigering som ville satt en blokk over eller under verdenen, avvises i sin helhet, med `bad_argument`.

`/copy_house` kopierer et område, og `/paste_house` setter det ned rotert en kvart omgang, med hjørnet der du sier:

```calx
import calcite.{BLOCK_ROTATION_CLOCKWISE_90, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, permission, plugin, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Turn, copy_area, paste, read_edit}

@plugin(id: "house", name: "House", version: "0.1.0")
pub struct House {
    use_it: UseHouse
    copied: Copied
    copy_house: CopyHouse
    paste_house: PasteHouse
}

@permission("house.use", default: Access.Op, level: 2)
pub struct UseHouse {}

@session(per: Owner.Global)
pub struct Copied {
    pub number: i64 = 0
}

@command("copy_house", requires: "house.use")
pub fn copy_house(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = try copy_area(ctx, world, BlockPos { x: 0, y: 64, z: 0 }, BlockPos { x: 15, y: 79, z: 15 }, entities: true)
    try (Copied { number: number }).put(ctx)
    return Text.plain("Copying.")
}

@command("paste_house", requires: "house.use")
pub fn paste_house(ctx: GlobalCtx, x: i32, y: i32, z: i32) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = (try Copied.of(ctx)).number
    if (try read_edit(ctx, world, number)).phase != EDIT_DONE { return Text.plain("Copy it first, and wait until that's done.") }
    let turn = Turn { rotation: BLOCK_ROTATION_CLOCKWISE_90, about: BlockPos { x: 0, y: 64, z: 0 } }
    // The corner of the house then is where its south-west one goes.
    let corner = turn.place(BlockPos { x: 0, y: 64, z: 15 })
    var next = 0i64
    loop {
        let page = try read_edit(ctx, world, number, next, 65536)
        if page.undo.is_empty() { break }
        _ = try paste(ctx, world, page.undo, BlockPos { x: x - corner.x, y: y - corner.y, z: z - corner.z }, turn: some(turn))
        next = page.next
    }
    return Text.plain("Pasting.")
}
```

Den ber om `commands`, `permissions`, `persistence` og `world_write`.

### Bytt ut og bland blokker i et stort område {#replace-and-mix-blocks-in-a-large-area}

`Edit.fill_box`, fra API 1.32, er én rad i en redigering uansett størrelse, så pluginen gjør det samme arbeidet for ti blokker som for ti millioner. `states` nevner blokkene den kan bytte ut, og `mix` dem den setter der, og serveren velger for hver blokk.

- `states` tar områder av tilstands-ID-er. `states_of` gir dem en blokk har, uansett hvilken vei den er rotert. Med `except: true` er det alle tilstander unntatt disse.
- Blokker utvalget utelater, blir stående og er ikke konflikter. Alle redigeringer i en verden endrer til sammen høyst 65 536 blokker per tick, og åtte blokker en redigering lar stå som de var, teller som én av dem, også i dens `rate`. En boks på 100 ganger 100 ganger 100 blokker tar minst 16 tick hvis alt endres, og 2 hvis ingenting gjør det.
- `mix` tar tilstander med hvor mye hver av dem veier. Samme blanding og seed gir et sted samme blokk hver gang, så et område kan gjøres i deler, eller på nytt.
- Det `states` og `mix` gir, gjelder bare i den `Edit`-en de ble kalt på, for blokker, linjer og bokser som legges til etterpå. En redigering har høyst 64 av hver.
- En boks har høyst 268 435 456 blokker i én rad, og `fill_box` deler opp en større.
- Å angre en blanding tar omtrent 24 byte per blokk, så en på mer enn 2,8 millioner blokker når de 64 MiB. Legg den i kø med `stream: true` og les radene mens den kjører, som vist nedenfor, eller med `undo: false`.

`/weather_walls` gjør steinen i et område om til en blanding som ser gammel ut, og lar alt annet være:

```calx
import calcite.{BlockPos, GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{Edit, states_of}

@plugin(id: "weathering", name: "Weathering", version: "0.1.0")
pub struct Weathering {
    use_it: UseWeathering
    weather: WeatherWalls
}

@permission("weathering.use", default: Access.Op, level: 2)
pub struct UseWeathering {}

@command("weather_walls", requires: "weathering.use")
pub fn weather_walls(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let whole = try ctx.block_state_resolve(String("minecraft:stone_bricks"))
    let cracked = try ctx.block_state_resolve(String("minecraft:cracked_stone_bricks"))
    let mossy = try ctx.block_state_resolve(String("minecraft:mossy_stone_bricks"))
    var edit = Edit.new()
    let stone = try edit.states([try states_of(ctx, String("minecraft:stone")), try states_of(ctx, String("minecraft:stone_bricks"))])
    let old = try edit.mix([(whole, 6), (cracked, 3), (mossy, 1)], seed: 42)
    edit.fill_box(BlockPos { x: 0, y: 60, z: 0 }, BlockPos { x: 199, y: 99, z: 199 }, old, expect: some(stone))
    _ = try edit.queue(ctx, world, rate: 16384)
    return Text.plain("Weathering {edit.len()} blocks.")
}
```

Den ber om `commands`, `permissions` og `world_write`.

### Behold angringen av en redigering gjennom et krasj {#keep-an-edits-undo-through-a-crash}

Rader som leses når en redigering er ferdig, går tapt hvis serveren stopper eller krasjer før det, mens blokkene den hadde endret, blir stående. Legg redigeringen i kø med `stream: true`, fra API 1.31, så gir `read_edit` radene mens den kjører. Les dem hver tick og lagre hver side med `save_rows` i samme kall. Blokker endres før `@every` og `tick_start` kjører, og rescue-journalen lagrer blokkene og postene fra en tick sammen, så en server som ble drept, kommer tilbake med begge eller ingen av dem. En vanlig stopp lagrer også begge.

- Strømmede rader kommer i den rekkefølgen blokkene ble endret. Angre med den siste siden først, hver side snudd med `last_first` og lagt i kø når redigeringen før den er ferdig.
- Å lese videre fra `next` forteller serveren at du har radene før den, og da glemmer den dem. Det frigjør deres del av de 64 MiB, så angringen av en redigering kan ha en hvilken som helst størrelse. Radene den ble lagt i kø med, teller fortsatt til de er gjort. En lesing fra før dem den fortsatt har, gir ingen rader, og `next` er da den første den har.
- Rader en plugin ikke har lagret, går tapt hvis serveren krasjer. Det gjør også radene fra den siste ticken hvis kallet dens i den feilet, eller ble hoppet over eller stoppet fordi [tiden var ute](capabilities-and-budgets.md). Før en stopp kan `"server_stopping"` lese og lagre de siste.
- Hvis pluginen henger etter og de 64 MiB er fulle, venter redigeringen på at den leser videre, og stopper etter 1 200 tick uten plass. Den stopper med en gang hvis pluginen ikke har flere strømmede rader å lese, og når pluginen slås av. Så lenge en strømmet redigering eller kopi fra en plugin pågår i en verden, venter de den la i kø senere når de lar det være mindre enn 32 MiB ledig, slik at den kan lese dem etter tur.
- Å lese og lagre en side tar av pluginens tid, 10 ms per tick med mindre eieren av serveren gir den mer. En plugin som går over den fem ganger på et minutt, slås av, og de strømmede redigeringene dens stopper der de er. Blokker som er ulike dem ved siden av, tar hver sin rad, så hold en slik redigering på en `rate` på 8192 eller mindre.
- En strømmet redigering venter mens serveren er satt på pause uten noen pålogget, siden ingen plugin kjører da.
- Rekkefølgen på de to lagringene holder med rescue-journalen, som er på som standard. Med `rescue-journal=false` kan et krasj etterlate blokker uten radene sine.
- Alle postene i en verden er én fil, som skrives på nytt hver gang en av dem endres. For mer enn noen få MiB med rader skriver du hver side til en [fil](async-io.md) også, én om gangen, og bruker `forget_rows` når `@io` sier at den er skrevet, aldri før.

Nummeret på en redigering gjelder bare til serveren stopper. Lagre det i en `@session`-post, og det som trengs for å angre den, i lagrede poster.

`/pave` legger et gulv og tar vare på det som var der, og `/unpave` legger det tilbake, også etter et krasj midt i `/pave`:

```calx
import calcite.{AbiError, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, save, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Edit, forget_rows, last_first, queue_rows, read_edit, save_rows, saved_rows}

@plugin(id: "paver", name: "Paver", version: "0.1.0")
pub struct Paver {
    use_paver: UsePaver
    kept: Kept
    work: Work
    pave: Pave
    unpave: Unpave
    go_on: GoOn
}

@permission("paver.use", default: Access.Op, level: 2)
pub struct UsePaver {}

// How many pages undo the floor.
@save(per: Owner.Global)
pub struct Kept {
    pub pages: i32 = 0
}

// The edit that's running, and the next of its rows to keep.
@session(per: Owner.Global)
pub struct Work {
    pub edit: i64 = 0
    pub next: i64 = 0
    pub undoing: bool = false
}

@command("pave", requires: "paver.use")
pub fn pave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).undoing or (try Work.of(ctx)).edit != 0 or (try Kept.of(ctx)).pages > 0 { fail Text.plain("Use /unpave first.") }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:smooth_stone"))
    var floor = Edit.new()
    floor.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 255, y: 80, z: 255 }, stone)
    let numbers = try floor.queue(ctx, world, rate: 2048, stream: true)
    try (Work { edit: numbers[0] }).put(ctx)
    return Text.plain("Paving.")
}

@command("unpave", requires: "paver.use")
pub fn unpave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).edit != 0 { fail Text.plain("Wait until it's done.") }
    try (Work { undoing: true }).put(ctx)
    return Text.plain("Putting it back.")
}

@every(ticks: 1)
pub fn go_on(ctx: GlobalCtx) ! AbiError {
    var work = try Work.of(ctx)
    var kept = try Kept.of(ctx)
    if work.edit == 0 and not work.undoing { return }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    if work.undoing {
        if work.edit != 0 and (try read_edit(ctx, world, work.edit)).phase < EDIT_DONE { return }
        if work.edit != 0 {
            kept.pages -= 1
            try forget_rows(ctx, world, "floor {kept.pages}")
            try kept.put(ctx)
        }
        work.edit = 0
        if kept.pages == 0 {
            work.undoing = false
        } else {
            let rows = try saved_rows(ctx, world, "floor {kept.pages - 1}")
            work.edit = try queue_rows(ctx, world, try last_first(rows))
        }
    } else {
        let page = try read_edit(ctx, world, work.edit, work.next, 65536)
        if not page.undo.is_empty() {
            try save_rows(ctx, world, "floor {kept.pages}", page.undo)
            kept.pages += 1
            try kept.put(ctx)
            work.next = page.next
        } else if page.phase >= EDIT_DONE {
            work.edit = 0
        }
    }
    try work.put(ctx)
}
```

Den ber om `commands`, `permissions`, `persistence` og `world_write`.

## Chunker {#chunks}

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | Tilstander og biomer i en hel seksjon som en `ChunkSection`. | `bad_argument` for en chunkkoordinat utenfor -134217728 til 134217727 eller en seksjon over eller under verdenen. `out_of_region`, `not_found`. |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | Erstatter en hel seksjon, beregner belysningen på nytt og sender den til klientene. Krever `world_write`. | `bad_argument` for en chunkkoordinat utenfor -134217728 til 134217727, en seksjon over eller under verdenen eller et nummer på en blokktilstand eller et biom som ikke finnes. `bad_layout` hvis `states` eller `biomes` har feil lengde eller `reserved` ikke er 0. `out_of_region`, `not_found`. |
| `chunk_at(world, chunk_x, chunk_z)` | Chunken på de angitte chunkkoordinatene, for NBT-dataene, [postene](data-and-config.md#owners-and-lifetimes) og oppgavene til chunken. | `bad_argument` for en chunkkoordinat utenfor -134217728 til 134217727. `out_of_region`, `not_found`. `budget_exceeded` når serveren er tom for chunkhandles. |
| `chunk_nbt_read(chunk)` | NBT-dataene til chunken slik Anvil lagrer dem, i en midlertidig buffer for `scratch_read`. | `out_of_region`, `not_found`. `stale_handle` for et chunkhandle som ikke lenger er gyldig. `budget_exceeded` ved for mange midlertidige buffere. |
| `chunk_structure_starts(chunk)` | Indekserte strukturer som starter i denne chunken. | `out_of_region`, `not_found`, `stale_handle`, `budget_exceeded` over 65536 byte. |

Importer `ChunkStarts` fra `calcite.structure_starts`. Send handlet fra `chunk_at` eller den gjeldende hendelsen `"chunk_load"` til `ChunkStarts.read(try ctx.chunk_structure_starts(chunk))`. Øyeblikksbildet inneholder chunkkoordinatene `chunk_x` og `chunk_z` og viser `starts` i lagret rekkefølge. Hver start har en ID i `structure`, antall referanser i `references`, yttergrensene medregnet i `bounds` og feltet `pieces` av typen `List<StartPiece>`. For hver del er `kind` tomt hvis typen mangler, og `bounds` er en `BlockBox` der yttergrensene er med. Kallet hopper over starter uten bokser, laster ingen chunker og følger ingen referanser. Delene kan strekke seg inn i andre chunker. Indeksen alene viser ikke hvilke blokker som ble plassert.

Når du skriver en `ChunkSection`, får hver blokk sin egen verdi fra `states`. Hver av de 64 oppføringene i `biomes` leser biomet i hjørnet med lavest X, Y og Z i en celle på 4×4×4 blokker. `/fillbiome` kan endre én blokk slik at cellen får flere biomer. Når du skriver en seksjon eller en biomendring fra køen trer i kraft, fylles hele cellen bare hvis verdien i hjørnet endres. I uendrede eller beskyttede celler beholder hver blokk biomet sitt. Raden som angrer en endring fra køen lagrer bare den gamle hjørneverdien og kan ikke gjenopprette blandingen.

Kall for blokkentitetsdata og chunkdata krever et vanlig regionkall og en helt innlastet chunk i regionen. Skriving trer først i kraft etter et vellykket kall. Lesing viser bekreftede data. Du kan beholde et handle fra `chunk_at` mellom kall. Et handle fra en chunkhendelse er bare gyldig under callbacken. Hver lesing kontrollerer at chunken fortsatt er helt innlastet i regionen som gjør kallet. Les ukomprimerte Anvil-NBT-data med `scratch_read` og frigjør dem med `scratch_free`.

I et regionkall eller et `whole_world`-kall lagrer `calcite.chunk_view.ChunkView` en kopi av en innlastet chunk. Bruk `ChunkView.section(ctx, world, cx, sy, cz)` for én seksjon der `sy = y >> 4`. `ChunkView.capture(ctx, world, cx, cz)` leser alle seksjonene etter tur. Ingen av kallene laster inn terreng. Hvis en lesing mislykkes, avbrytes kopieringen.

`state(x, y, z)` og `biome(x, y, z)` tar lokale X- og Z-koordinater fra 0 til 15 og verdens Y-koordinat. De gir `none` utenfor kopien. `section_non_air(sy)` teller blokker i seksjonen som ikke er luft. `contains_state` og `contains_biome` søker i kopien. Disse kallene leser aldri fra verden på nytt.

For å få kolonnehøyder angir du `some(HEIGHTMAP_WORLD_SURFACE)` som siste argument til `capture`. Det gir 256 ekstra lesinger. `top_y(x, z)` gir Y-koordinaten rett over den høyeste blokken som oppfyller vilkåret, eller `none` hvis høydekartet mangler eller kolonnen er utenfor chunken.

## Mer om blokker, chunker og verdener {#more-about-blocks-chunks-and-worlds}

Siden API 1.193. Referansen til hvert kall sier hva det tar, hva det gir og hva det feiler med.

| Kall | Virkning |
| --- | --- |
| [`block_table()`](api/id.md#block_table) | Alle blokker med tilstandene og egenskapene deres, til å lese én gang: med dem kan en utvidelse regne med tilstandsnumre selv. |
| [`block_facts()`](api/id.md#block_facts) | Hvordan hver blokktilstand er, uansett hvor den står, til å lese én gang. |
| [`block_look(world, pos, state)`](api/block.md#block_look) | Biomet, lyset, redstone-signalene og klimaet til en blokk, og om en tilstand kunne stått der. |
| [`block_outline(state, x, z)`](api/block.md#block_outline) | Omrisset av en blokktilstand, slik en spiller som ser på den, ser det. |
| [`block_drops(world, pos, state, how)`](api/block.md#block_drops) | Hva en blokk ville sluppet hvis den ble knust, uten å knuse den. |
| [`block_act(world, pos, act)`](api/block.md#block_act) | Gjør noe med en blokk slik spillet gjør det, når steget som gjorde kallet er ferdig, i tur og orden med blokkene kallet setter. |
| [`block_update(world, pos, flags)`](api/block.md#block_update) | Gjør det som å sette en blokk som alt står der ville gjort, uten å sette den: sier fra til naboene, klientene eller begge. |
| [`feature_look(world, pos, feature, is_placed)`](api/world.md#feature_look) | Hva en feature, som et tre, ville satt på et sted, uten å sette det. |
| [`structure_look(world, pos, structure, chunk_x, chunk_z)`](api/world.md#structure_look) | Hva en struktur laget på et sted ville satt i én chunk, uten å sette det. |
| [`loot_look(world, roll)`](api/world.md#loot_look) | Hva en loot table gir, trukket fra pluginens egen tilfeldighet, uten å legge det noe sted. |
| [`template_read(name)`](api/world.md#template_read) | Leser en strukturmal slik filen har den: en fra datapakkene eller fra verdenens `generated`-mappe. |
| [`template_look(world, template)`](api/world.md#template_look) | Hva en strukturmal ville satt på et sted, uten å sette det. |
| [`data_upgrade(kind, data, version)`](api/world.md#data_upgrade) | Et stykke av en eldre verden, som en blokktilstand eller en entitet, slik denne versjonen lagrer det. |
| [`map_look(map, part)`](api/world.md#map_look) | Leser én del av et kart. |
| [`map_change(act)`](api/world.md#map_change) | Lager et kart eller endrer et, med en gang. |
| [`chunk_look(world, chunk_x, chunk_z, part)`](api/world.md#chunk_look) | Leser én del av hvordan en chunk er akkurat nå, uten å laste den inn. |
| [`chunk_layer(world, chunk_x, chunk_z, layer)`](api/world.md#chunk_layer) | Blokkene, biomene eller lyset i en hel innlastet chunk i ett kall. |
| [`world_look(world, part)`](api/world.md#world_look) | Leser én del av en innlastet verden, der det dette kallet og kallene før det har gjort med den er regnet med. |
| [`world_change(world, act)`](api/world.md#world_change) | Endrer noe ved en innlastet verden ved tick-barrieren etter et vellykket kall. |

## Speilvend og roter et utvalg {#mirror-and-rotate-a-selection}

`blocks_transform(box, states, mirror, rotation)` tar bytene `blocks_read` ga for en boks, speilvender dem og roterer dem deretter. Du får tilbake byte du kan sende til `blocks_write`. Trapper, dører og lignende roteres med boksen, som i strukturer i vanilla. Kallet endrer ingen blokker. Blokkentiteter og entiteter er ikke med i bytene, så en kiste blir tom.

- `mirror` er `BLOCK_MIRROR_NONE`, `BLOCK_MIRROR_LEFT_RIGHT` eller `BLOCK_MIRROR_FRONT_BACK`, og `rotation` er `BLOCK_ROTATION_NONE`, `BLOCK_ROTATION_CLOCKWISE_90`, `BLOCK_ROTATION_CLOCKWISE_180` eller `BLOCK_ROTATION_COUNTERCLOCKWISE_90`.
- `BLOCK_MIRROR_UPSIDE_DOWN` snur boksen opp ned, og `BLOCK_MIRROR_UPSIDE_DOWN_LEFT_RIGHT` og `BLOCK_MIRROR_UPSIDE_DOWN_FRONT_BACK` speilvender den sidelengs også. Heller, trapper, fallemmer, dører og høye planter, dryppstein, bjeller, lykter, tilvirkere, pusleblokker, knapper, spaker og slipesteiner, og det som vender opp eller ned, snus med den, og det gjør også over- og undersidene på soppblokker, refrengplanter og ting som glødelav. En blokk uten en slik tilstand, som en skinne, en ranke, en fakkel eller en trakt, beholder sin egen, og en som ikke kan stå der den havner, går i stykker som vanlig hvis du skriver den med blokkoppdateringer. De tre er fra API 1.34. En eldre server returnerer `bad_argument` for dem.
- Bare størrelsen på `box` teller, og den kan være på høyst 4 096 blokker. En kvart omdreining bytter om størrelsen i X og Z, så de må også være byttet om i boksen du skriver til.
- Kallet gir `bad_argument` hvis boksen, antallet byte, en tilstand, speilvendingen eller rotasjonen er ugyldig, og `wrong_phase` utenfor en region.

`/turned` kopierer de 5 × 5 × 5 blokkene rundt spilleren til et sted 8 blokker lenger øst, rotert en kvart omdreining:

```calx
import calcite.{BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockBox, RegionCtx, World}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "turner", name: "Turner", version: "0.1.0")
pub struct Turner {
    use_turned: UseTurned
    turned: Turned
}

@permission("turner.use", default: Access.Op, level: 2)
pub struct UseTurned {}

@command("turned", requires: "turner.use")
pub fn turned(ctx: RegionCtx, src: Source) -> Text ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let at = try ctx.player_location(player)
    let world = World { raw: at.world }
    let (x, y, z) = (i32.saturate(at.x.floor()), i32.saturate(at.y.floor()), i32.saturate(at.z.floor()))
    let from = BlockBox { min_x: x - 2, min_y: y, min_z: z - 2, max_x: x + 2, max_y: y + 4, max_z: z + 2 }
    let to = BlockBox { min_x: x + 6, min_y: y, min_z: z - 2, max_x: x + 10, max_y: y + 4, max_z: z + 2 }
    let states = try ctx.blocks_transform(from, try ctx.blocks_read(world, from), BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90)
    try ctx.blocks_write(world, to, states, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS)
    return Text.plain("Copied.")
}
```

## Lyder og partikler {#sounds-and-particles}

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `world_play_sound(world, sound, at, volume, pitch)` | Spiller av en lydhendelse for spillerne innenfor rekkevidden den har i vanilla. Normalt volum og normal tonehøyde er 1. | `bad_argument` for et volum eller en tonehøyde som er negativ eller ikke er et endelig tall, og for en posisjon utenfor verdenen. `bad_handle` for noe som ikke er en lydhendelse. `out_of_region`. |
| `world_particles(world, particle, at, spread, count, speed)` | Viser partikler for spillerne innenfor 32 blokker. | `bad_argument` for et negativt antall, en negativ fart eller en posisjon utenfor verdenen. `bad_handle` for noe som ikke er en partikkeltype. `out_of_region`. `unsupported` for en partikkel som krever tilleggsvalg. |
| `particle_show(world, particle, at, spread, count, speed, flags, player)` | Viser en partikkel med tilleggsvalg for spillerne innenfor 32 blokker, eller for én `player`. Med `PARTICLE_FLAG_FORCE` i `flags` vises den opptil 512 blokker unna, også for spillere som har skrudd ned partikler, slik `/particle` med `force` gjør. Uten den viser en klient ingen som er over 32 blokker unna. | `bad_argument` for en type eller tilleggsvalg vanilla ikke kan lese, et item som ikke kan sendes, en partikkel på over 1 MiB, et ukjent flagg, et negativt antall, en negativ fart, en posisjon utenfor verdenen eller en `world` som ikke er den `player` er i. `bad_layout` for ødelagt NBT. `out_of_region`, også for en `player` i en annen region eller verden. `stale_handle` for en `player` som har logget av eller er død. `unsupported` for en partikkeltype en plugin har registrert. |

`player_play_sound(player, sound, at, volume, pitch)` og `player_particles(player, particle, at, spread, count, speed)` sender til én spiller, uansett hvor langt unna punktet er, og gir de samme feilene. Posisjonen er i spillerens verden.

Partiklene som har tilleggsvalg, er `block`, `block_marker`, `falling_dust`, `dust_pillar`, `block_crumble`, `dust`, `dust_color_transition`, `effect`, `instant_effect`, `entity_effect`, `tinted_leaves`, `flash`, `item`, `vibration`, `trail`, `shriek`, `sculk_charge`, `dragon_breath`, `current_down`, `bubble_column_up` og de fire `geyser`-partiklene. Bare `particle_show` kan vise dem. `particle` er en NBT-compound med `type` og tilleggsvalgene, med de samme navnene som i `/particle`. `calcite.kit.Particle` lager den:

| Metode | Partikkel |
| --- | --- |
| `Particle.dust(color, scale: 1.0)` | Støv med fargen `0xRRGGBB`, i en skala fra 0.01 til 4. |
| `Particle.dust_transition(from, to, scale: 1.0)` | Støv som går fra én farge til en annen. |
| `Particle.block(state, name: "minecraft:block")` | Biter av en blokk, med tilstanden skrevet slik `block_state_name` gir den. `name` velger en annen av partiklene som er laget av en blokk. |
| `Particle.item(stack)` | Biter av et item, slik `item_make` gir det. |
| `Particle.of(name)` | Alle typer. `set(option, value)` gir den et tilleggsvalg. |

Dette viser oransje støv rundt spilleren, for alle i nærheten:

```calx
@command("glow")
pub fn glow(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let here = try ctx.player_location(player)
    let at = Vec3 { x: here.x, y: here.y + 1.0, z: here.z }
    let spread = Vec3 { x: 0.3, y: 0.5, z: 0.3 }
    let dust = Particle.dust(0xff8000)
    try ctx.particle_show(World { raw: here.world }, dust.bytes(), at, spread, 20, 0.0, 0, none)
}
```

`particle_show` kom med API 1.18. En eldre server laster likevel inn pluginen, enten den er native eller WASM, men der gir kallet `unsupported` og viser ingenting. En partikkeltype en plugin har registrert, gir også `unsupported`, så sjekk først at `ctx.abi_version()` er minst `0x10012`, som er 1.18.

Se [verdener](api/world.md) og [blokker](api/block.md).
