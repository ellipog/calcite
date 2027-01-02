---
title: Kall til host-API-et
description: Kall alle plugins bruker til logging, inn- og utdata, spilltid, tilfeldige tall, ID-er med navnerom og tekst.
---

# Kall til host-API-et

Hver kontekst har bare kallene som er tillatt i virkeområdet. Tabellene viser hvilke virkeområder som er unntatt, og når et kall kan mislykkes selv der det er tillatt. Du bruker kallene som metoder på konteksten, med samme navn som funksjonene, for eksempel `ctx.server_tick()` og `ctx.id_resolve(...)`.

## Eksempel {#example}

Én gang i minuttet logger den globale instansen spilltiden og antall påloggede spillere. Deretter trekker den en tilfeldig spiller med pluginens egen strøm av tilfeldige tall.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, Player, REGISTRY_ITEM}
import calcite.attrs.{every, plugin}

@plugin(id: "census", name: "Census", version: "0.1.0")
pub struct Census {
    count: Count
}

@every(ticks: 1200)
pub fn count(ctx: GlobalCtx) ! AbiError {
    let players = try ctx.server_players()
    let tick = try ctx.server_tick()
    try ctx.log(LOG_LEVEL_INFO, "{players.len()} online at tick {tick}")
    if players.is_empty() {
        return
    }
    let pick = try ctx.random_u64()
    let lucky = players[usize.wrap(pick % u64(players.len()))].player
    let name = try ctx.player_name(Player { raw: lucky })
    let prize = try ctx.id_resolve(REGISTRY_ITEM, String("minecraft:cake"))
    let item = try ctx.id_name(prize)
    try ctx.log(LOG_LEVEL_INFO, "{name} wins {item}")
}
```

`random_u64` leser en strøm som hosten gir et deterministisk seed. Dermed velger `--replay` den samme spilleren. Bruk denne strømmen i stedet for systemets tilfeldige tall til alt som endrer spillet.

## Kjerne {#core}

| Kall | Resultat | Mulige feil |
| --- | --- | --- |
| `abi_version` | Hostens ABI-versjon, `major << 16 \| minor`. | |
| `has_feature` | Om hosten støtter en funksjon, for eksempel `FEATURE_ASYNC_IO`. | |
| `has_capability` | Om pluginen har fått en rettighet, for eksempel `CAP_FILES`. | |
| `plugin_limits` | Hvor mye minne pluginen kan ha, og hvor mye av stacken et kall kan bruke, begge i byte. Stacken er 0 for en native plugin. | |
| `late_mark` | Får serveren til å merke et tall i pluginens minne når et kall har brukt opp tiden sin, slik at pluginen kan avslutte kallet selv. For WebAssembly-plugins laget for Paper med `hold_tick`. | `unsupported` for alle andre plugins. |
| `last_error` | En forklaring på hvorfor det siste mislykkede kallet i denne håndtereren gikk galt, eller en tom streng. | |
| `log` | Skriver en linje i serverloggen med pluginens ID og loggnivået `LOG_LEVEL_*`. | `budget_exceeded` ved mer enn 128 linjer eller 64 KiB i én håndterer. |
| `console_send` | Skriver en melding til konsollen slik den er, med farger og uten pluginens ID. Loggfilen får teksten. Bruk `command_reply` til å svare på en kommando. | Som `log`, og `bad_argument` hvis den ikke er en tekstkomponent. |
| `plugin_id` | Pluginens ID fra `plugin.toml`. | |
| `invocation_input` | Bytene hosten sendte til dette kallet. Attributtene leser dem for deg. | |
| `invocation_output` | Setter resultatet av kallet, for eksempel svaret fra en leverandør. Attributtene gjør det for deg. | |
| `scratch_read` | En del av pluginens eneste arbeidsbuffer, måltabellen som SDK-et publiserer ved innlasting. Den er skrivebeskyttet og beholdes til pluginen lastes ut. SDK-et leser den. | `bad_handle` for alle andre buffere. |
| `scratch_free` | Frigjør en arbeidsbuffer før håndtereren avsluttes. | |
| `take_result` | Et resultat som var lengre enn bufferen kallet fikk. SDK-et gjør dette kallet og utvider bufferen. | `not_found` når ingen resultater er lagret. |

## Tid og tilfeldige tall {#time-and-randomness}

| Kall | Resultat | Mulige feil |
| --- | --- | --- |
| `server_tick` | Antall tick siden verdenen ble opprettet, altså spilltiden i vanilla. | `unsupported` på arbeidstråder for verdensgenerering. |
| `server_now_millis` | Millisekunder siden Unix-epoken. Tiden leses og registreres én gang ved starten av hver tick, så alle kall i samme tick får samme tid. Ikke tilgjengelig under verdensgenerering. | |
| `server_time_zone` | Navnet på tidssonen serverens maskin er i, slik tz-databasen har det, for eksempel `Europe/Oslo`. `UTC` når maskinen ikke oppgir noe. | |
| `server_players` | Én `PlayerInfo` for hver spiller som var pålogget ved starten av ticken, i fast rekkefølge. Ikke tilgjengelig under verdensgenerering. | `wrong_phase` når hosten mangler spilleroversikt, for eksempel ved innlasting. |
| `server_broadcast` | Legger en systemmelding i kø til alle påloggede spillere, eventuelt bare dem med en bestemt rettighet. Konsollen får som standard en kopi. Kan brukes i virkeområdene region, global og server. | `bad_argument` hvis bytene ikke utgjør en tekstkomponent, meldingen er over 1 MiB, eller tillatelsen ikke er en gyldig node. `budget_exceeded` når kallet bruker opp effektbyttene. `denied` under `plugin_broadcast`, også i tjenester som behandleren kaller. |
| `server_protocol` | Protokollversjonen serveren bruker. | |
| `server_game_version` | Minecraft-versjonen, for eksempel `26.4.1`. | |
| `server_build` | Les serverens utgivelseskanal, versjoner og eventuelle utgivelsesdata. | |
| `server_plugins` | Aktive plugins i innlastingsrekkefølge, ett par `id version` per linje uten byggmetadata. Utenom verdensgenerering. Krever `messaging`. | `budget_exceeded` over 1 MiB. |
| `server_data_version` | Nummeret spillet gir formatet på de lagrede dataene sine, som øker med hver versjon: 5141 for 26.4.1. | |
| `server_data_packs` | Datapakkene serveren har funnet, og hvilke av dem som er på, som NBT. Med `refresh` leter den på nytt først, og det går bare i server-scopet. | `wrong_scope` for `refresh` i et annet scope, `wrong_phase` mens serveren ikke er klar for det. |
| `plugin_description` | Les oppgitt API-versjon, visningsnavn og avhengigheter med `messaging`. | En ugyldig ID gir `bad_argument`. Et manglende eller deaktivert tillegg gir `not_found`. |
| `random_u64` | 64 bit fra pluginens egen strøm i denne regionen, i den globale instansen eller på dette trinnet av chunkgenereringen. Ikke tilgjengelig i nettverkskonteksten. | |
| `random_bytes` | `len` byte fra samme strøm. Ikke tilgjengelig i nettverkskonteksten. | `bad_argument` ved mer enn 65 536 byte. |

`PluginList` i `calcite.plugins` leser et øyeblikksbilde. `entries` beholder rekkefølgen, `enabled` sjekker en nøyaktig ID og `version` gir `none` for en plugin som mangler. I `on_load` har pluginens egen ID fra `plugin_id` ennå ingen versjon, eller den gamle ved ny innlasting. Mislykkes utskiftingen, fortsetter den gamle versjonen. Les på nytt etter `plugin_enabled` eller `plugin_disabled`.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.plugins.{PluginList}

pub fn enabled_version(ctx: GlobalCtx, id: String) -> String? ! AbiError {
    let active = try PluginList.decode(try ctx.server_plugins())
    return active.version(id)
}
```

`[soft-dependencies]` ordner kompatible plugins når de finnes. En plugin på listen trenger ikke å tilby noen tjeneste. Les versjonene med `plugin_services`. Hent et handle med `service_lookup` når du skal bruke en tjeneste.

`PluginDescription.lookup` gir et øyeblikksbilde. `reloadable` er innstillingen i manifestet. En avhengighet kan mangle, ha en inkompatibel versjon eller passe. En versjon som passer gir ikke noe tjenestehandle. Les beskrivelsen på nytt etter en endring. I `on_load` ser en plugin fortsatt den gamle beskrivelsen sin, eller ingen ved første innlasting. Senere versjoner kan legge til tilstander for avhengigheter. De kommer som `DependencyState.Other`.

`ServerBuild.read` krever ingen tillatelse. `commit_time` og `base_time` er tidspunktene for endringen bygget kommer fra og den nyeste endringen på main som er med. `pins_match` sjekker oppgitt hovedversjon av API-et og eventuell fastsatt Minecraft-versjon. Sjekk tillatelser og støtte for hvert kall separat. `channel` er `release`, `nightly`, `maintenance`, `custom` eller `dev`, og senere versjoner kan legge til flere. En server bygget fra kildekoden er `dev` og har verken tag, commit eller datoer.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.plugins.{DependencyState, PluginDescription, ServerBuild}

pub fn accepts_shop(ctx: GlobalCtx, id: String) -> bool ! AbiError {
    let plugin = try PluginDescription.lookup(ctx, id)
    let server = try ServerBuild.read(ctx)
    if not plugin.pins_match(server) { return false }
    let shop = plugin.dependency("shop") else return false
    return shop.soft and shop.state == DependencyState.Matched
}
```

Beskrivelsen kan ha opptil 128 avhengigheter og 512 versjonssammenligninger. Teksten som undersøkes og resultatet har hver sin grense på 64 KiB. Overskridelser gir `budget_exceeded`. `server_plugins` forblir tilgjengelig.

## ID-er og tekst {#ids-and-text}

Registrene har navn fra `REGISTRY_*`-konstantene. Kallene som når alle registrene serveren har, tar registerets eget navn, for eksempel `minecraft:enchantment`. Et handle fra `id_resolve` er gyldig så lenge serveren kjører. Slå opp navn ved innlasting og behold handlene.

| Kall | Resultat | Mulige feil |
| --- | --- | --- |
| `id_resolve` | Et handle for en ID med navnerom, for eksempel `minecraft:stone`, i et register. | `not_found` |
| `id_name` | ID-en med navnerom som handlet viser til. | `bad_handle` |
| `id_in_tag` | Om en oppføring er med i en tagg slik gjeldende datapacks definerer den. Et [tilbakekall for `"feature"`](worldgen.md#feature-types) sjekker bare blokker i øyeblikksbildet av registeret på plasseringsstedet. En ukjent tagg gir `0`. | `bad_handle` for en ugyldig oppføring og `wrong_phase` under innlasting. I tilbakekallet gir andre oppføringer enn blokker `unsupported`. Ellers gir `loot_table` og `dimension` `unsupported`, ugyldig tagg-ID gir `bad_argument` og ukjent tagg gir `not_found`. |
| `entity_type_flags` | Om entiteter av en type kan spawnes med `/summon`, tåler ild, spawner langt fra spillere og kan være i en fredelig verden. | `not_found` |
| `registry_names` | ID-ene i et hvilket som helst register, eller ID-ene til taggene. | `not_found` |
| `registry_read` | Det filen i en datapack sier om en oppføring, for eksempel en fortryllelse, som NBT. Både datapacks egne oppføringer og Minecrafts er med. | `not_found`. `unsupported` for det spillet definerer i kode, for eksempel gjenstander. |
| `tag_entries` | ID-ene i en tagg i et hvilket som helst register, slik gjeldende datapacks definerer den. | `not_found` |
| `block_state_resolve` | Kjøretids-ID-en til en blokktilstand skrevet som i kommandoer, for eksempel `minecraft:oak_stairs[facing=east]`. Utelatte egenskaper får standardverdien. | `not_found` for en blokk som ikke finnes. `bad_argument` for uleselig tekst. `wrong_phase` ved innlasting av en egendefinert blokk som ennå ikke har fått tilstander. |
| `block_state_name` | En blokktilstand med alle egenskapene skrevet ut, for eksempel `minecraft:chest[facing=north,type=single,waterlogged=false]`. | `bad_argument` for en ID etter siste tilstand. |
| `text_parse` | En tekstkomponent i NBT-format fra formatering som `<green>Hi <bold>{name}`. `kit.Text.parse` pakker inn kallet. | `unsupported` på arbeidstråder for verdensgenerering. |
| `text_plain` | Ren tekst fra en komponent, med oversettelser på engelsk slik serveren logger dem. En nøkkel vanilla ikke har, gir reserveteksten fra komponenten eller selve nøkkelen. Mens plugins lastes inn ved oppstart, er tekstene til vanilla ikke lest ennå, så da gir en oversettelse alltid reserveteksten eller nøkkelen. | `bad_argument` hvis bytene ikke utgjør en tekstkomponent. `unsupported` på arbeidstråder for verdensgenerering. |

## Vektorer og bokser {#vectors-and-boxes}

Med `calcite.geometry` kan du regne med `Vec3`, `Location` og `Aabb` uten å kalle serveren. `rotate` tar vinkler i radianer. `direction` leser dreining og helning i grader. `location_distance` gir `none` for ulike verdener.

```calx
import calcite.{Aabb, Location}
import calcite.geometry.{RayHit, direction, position, ray_trace}

fn aim(eyes: Location, target: Aabb) -> RayHit? {
    return ray_trace(target, position(eyes), direction(eyes), 6.0)
}
```

`contains` tar med flatene ved de laveste koordinatene og utelater dem ved de høyeste. `ray_trace` gir den første flaten innen rekkevidde, eller utgangsflaten hvis strålen starter inne i boksen. Den gir `none` hvis strålen bommer eller retningen er en nullvektor. Bare den angitte boksen testes. Blokker i veien stopper ikke strålen. `player_location` er ved føttene til spilleren, så løft `y` til øynene før du sikter, med 1,62 blokker for en spiller som står.

`block_path(start, end, limit)` går gjennom hele blokker, medregnet blokkene i begge ender. En ugyldig koordinat eller en sti med mer enn `limit` blokker gir `none`. Gå gjennom den med `for`, eller kall `next()` for hver posisjon. `remaining()` gir antallet som er igjen. Treffer linjen flere sider samtidig, går den først langs Z, så Y og til slutt X. Et punkt på en side hører til blokken på siden med høyest koordinat. En sti som slutter der `live_clip` traff en øst-, sør- eller overside, tar derfor ikke med blokken som ble truffet. Den leser ingen blokker og laster ingen chunks.

## Hele verdenen {#the-whole-world}

Kallene til en plugin kjører i én region, eller i den globale konteksten uten region, og når resten av serveren med [meldinger](tasks-and-messages.md#messages). Kode skrevet for en server med én tråd, for eksempel en konvertert Bukkit-plugin, må kunne nå alle spillere, blokker og entiteter fra alle kall. Da ber den om `whole_world` i `plugin.toml`:

```toml
api_version = "1.20"
capabilities = ["commands", "events", "world_write", "whole_world"]
```

Hendelser, kommandoer, oppgaver, meldinger, asynkrone resultater, dialoger, tilbakekall og RPC-metoder kjører da i serverkonteksten og tar en `ServerCtx`, som har kallene til både `RegionCtx` og `GlobalCtx`. Der referansen sier «i denne regionen», gjelder alle regioner og verdener. Innlasting, avlasting, leverandører og tjenester beholder sine vanlige kontekster. Kallene kjører på serverens tråd mens ingen region ticker, og regionene ticker fortsatt parallelt mellom dem.

```calx
import calcite.{AbiError, Location, Player, ServerCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "visit", name: "Visit", version: "0.1.0", api: "1.20")
pub struct VisitPlugin {
    visit: Visit
}

@command("visit")
pub fn visit(ctx: ServerCtx, src: Source, target: Player) -> Text ! Text {
    let me = src.player() else fail Text.plain("Only players can visit.")
    let entity = try ctx.player_entity(target)
    let there = try ctx.entity_snapshot(entity)
    let world = try ctx.entity_world(entity)
    try ctx.player_teleport(me, Location { world: world.raw, x: there.x, y: there.y, z: there.z, yaw: there.yaw, pitch: there.pitch })
    return Text.plain("Visiting {try ctx.player_name(target)} in {try ctx.world_name(world)}.")
}
```

Et kall ser sine egne endringer med en gang: spillere og entiteter der det flyttet dem, blokker det satte, entiteter det opprettet eller fjernet, og itemene, spillmodusene, evnene, maten og erfaringen det satte. Skade, helbredelse, effekter, blokkentitetsdata og høydekart vises i senere kall. I et `whole_world`-kall teller høydespørringer likevel med blokkene som er satt før dem. Hosten utfører endringene når kallet har returnert, hvis det lyktes, og flytter spillere på slutten av ticken etter å ha lastet inn chunkene de kommer til.

| Kall | Resultat | Mulige feil |
| --- | --- | --- |
| `server_worlds` | En `WorldInfo` for hver innlastede verden: handlet, laveste Y og høyden. Finnes også i region- og global-konteksten. | `wrong_phase` under innlasting. |
| `chunk_loaded` | Om en chunk er lastet inn, i en hvilken som helst verden. Finnes også i region- og global-konteksten. [`terrain_request`](worlds-and-blocks.md) ber om en som ikke er det. Den kommer noen ticker senere. | `bad_argument` for en chunkkoordinat utenfor -134217728 til 134217727. `stale_handle` for en verden som ikke er lastet inn. |
| `chunk_entities_loaded` | Om chunken er helt lastet og entitetene er klare. En chunk som er satt på pause eller er tom, kan også være klar. Kallet laster ikke chunken og starter ingen lesing. Det virker i en hvilken som helst verden, også i region- og global-konteksten. Svaret forblir usant for en chunk der de lagrede entitetene ikke kan leses. Entitetene kan også forsvinne og leses på nytt mens chunken forblir lastet, så sjekk og søk i samme kall. | `bad_argument` for en chunkkoordinat utenfor -134217728 til 134217727. `stale_handle` for en verden som ikke er lastet inn. |
| `entity_world` | Verdenen en entitet er i. Finnes også i regionkonteksten. | `stale_handle` |
| `entity_by_uuid` | En innlastet entitet, eller entiteten til en pålogget spiller, slått opp etter UUID. Bare i serverkonteksten. | `not_found` |
| `player_has_played` | Om en spiller har vært på serveren før. Finnes også i nettverkskonteksten. | |
| `players_known` | Alle med lagrede data på serveren, og når de sist ble lagret. Kallet leser navnene på filene, så ikke i hvert tick. Bare i serverkonteksten. | |
| `chunk_load` | Laster inn en chunk før kallet returnerer, og lager den hvis den ikke finnes. Serveren venter på den, uten at det teller mot pluginens budsjetter. 0 når den ikke kan vente, for eksempel midt i ticken til en entitet, eller når ticken har ventet 15 sekunder på [filene](data-and-config.md) og chunkene til pluginene. Chunken kan være der i en senere tick. Krever `world_write`. Bare i serverkonteksten. | `stale_handle` for en verden som ikke er lastet inn. `bad_argument` utenfor verdens kant. `unsupported` i en native plugin, for en chunk som ikke er lastet inn. |
| `chunks_load` | Laster inn opptil 4096 chunker slik `chunk_load` laster inn én, og lager de nye side om side. Gir hvor mange av dem som er lastet inn da. | Som `chunk_load`, men alltid `unsupported` i en native plugin. `budget_exceeded` for flere. |
| `world_uuid` | UUID-en til en verden, den samme etter en omstart. Den kommer fra Bukkits `uid.dat` i verdensmappen når filen finnes. Finnes også i region- og global-konteksten. | `wrong_phase` under innlasting. `stale_handle` |
| `player_op_level` | Nivået til en operatør etter UUID, pålogget eller ikke, og 0 for alle andre. Finnes også i region-, global- og nettverkskonteksten. | `wrong_phase` under innlasting. |
| `player_sound`, `world_sound` | Spiller en lyd med samme navn som i `/playsound`, under en `SOUND_CATEGORY_*`-glidebryter. Finnes også i regionkonteksten. | `bad_argument` for et navn som ikke er en ID, eller en ukjent glidebryter. |
| `player_sound_with`, `world_sound_with` | Legger til `SoundOptions` sist i det tilsvarende lydkallet. Tilgjengelig i `RegionCtx`, `ServerCtx` og `LiveCtx`. | `bad_argument` ved ugyldige flagg, ugyldig rekkevidde eller feil verdier i ubrukte felt. |
| `permission_check_default` | `permission_check`, med kallerens standard for en node ingen plugin har registrert. Finnes også i region-, global- og nettverkskonteksten. | `bad_handle` når handlet ikke tilhører en spiller. `stale_handle` for en spiller serveren ikke kjenner. `bad_argument` for en standardverdi over 6. `denied` i tillatelsesleverandørens egen sjekk. |
| `server_online_mode`, `server_max_players`, `server_level_name` | `online-mode`, `max-players` og `level-name`. Finnes også i region-, global- og nettverkskonteksten. | `wrong_phase` under innlasting. |
| `network_servers` | Serverne i [nettverket](../guide/network.md) denne er med i, den selv medregnet, som en NBT-liste. `servers(ctx)` i SDK-en leser den. Tom for en server uten nettverk. Finnes også i region- og global-konteksten. | `wrong_phase` under innlasting. |

## Lyder fra en bestemt posisjon {#positional-sounds}

Bruk `calcite.sounds.SoundEvent` i `RegionCtx` eller `ServerCtx`. `play_to` lar én spiller forhåndslytte uten at serveren sjekker avstanden. Posisjonen `at` gjelder i spillerens verden. `play_at` sender klokkelyden til spillere i `world` som er mindre enn 24 blokker unna. Rekkevidden avgjør hvem som får lyden. Klienten demper den så over `16 × max(1, volume)` blokker, med mindre pakken angir en annen `attenuation_distance`. Derfor har klokken volum 1,5, slik at den høres så langt unna.

```calx
import calcite.{AbiError, Player, RegionCtx, SOUND_CATEGORY_BLOCK, Vec3, World}
import calcite.sounds.{SoundEvent}

pub fn ring_bell(ctx: RegionCtx, world: World, at: Vec3, preview: Player? = none) ! AbiError {
    let bell = SoundEvent.Inline("minecraft:block.bell.use", some(24.0f32))
    if let player = preview {
        try bell.play_to(ctx, player, SOUND_CATEGORY_BLOCK, at, seed: some(0i64))
    } else {
        try bell.play_at(ctx, world, SOUND_CATEGORY_BLOCK, at, 1.5f32, seed: some(0i64))
    }
}
```

Standardradien for `SoundEvent.Named` og direkte definerte lyder uten fast rekkevidde er `16 × max(1, volume)` blokker. En lyd som pluginen har registrert med en rekkevidde, bruker den. Med `SoundEvent.Inline` kan du angi en fast radius også for innebygde lyder. Volum og tonehøyde har standardverdien 1. Med en eksplisitt startverdi av typen `i64`, også null, kan klienten gjenta en variant uten å trekke fra verdens tilfeldige tallrekke. Utelater du den, trekker serveren ett tall per lyd.

Ved direkte kall kombinerer du bitene fra `SoundFlag` i `SoundOptions.flags` (`u32`). Sett `1` for en angitt `seed`, `2` for en lyd som er definert direkte, og `4` for fast `range` i blokker (en endelig, ikke-negativ `f32`). Bit `4` krever `2`. La ubrukte felt og biter stå på null.

Du finner signaturer, virkeområder og dataoppsett i referansen for [kjernen](api/core.md), [serveren, tid og tilfeldige tall](api/server.md), [ID-er med navnerom](api/id.md) og [tekst](api/text.md).
