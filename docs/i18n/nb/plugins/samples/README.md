---
title: Eksempelplugins
description: Bygg Homes, Chat filter, Teleport requests, Zombie heart og Supply drops med SDK-en for plugins (API 1.0).
---

# Eksempelplugins

De første utkastene til disse fem pluginene ble skrevet i en tenkt Calx-syntaks (`P0.1`). Nå kan du bygge alle fem som native biblioteker eller WebAssembly med SDK-en for plugins (API 1.0). Calcite tester begge variantene på en testserver.

| Plugin | Hva den tester | Fil |
| --- | --- | --- |
| Homes | Kommandoer, varige data per spiller, teleportering | [`homes/homes.calx`](../../../../../plugins/samples/homes/homes.calx) |
| Chatfilter | Hendelser som kan avbryte eller endre det som skjer, strenghåndtering | [`chatfilter/chatfilter.calx`](../../../../../plugins/samples/chatfilter/chatfilter.calx) |
| Zombiehjerte (egen mob-drop) | Hendelser for entiteter og loot, lage et item | [`zombieheart/zombieheart.calx`](../../../../../plugins/samples/zombieheart/zombieheart.calx) |
| Teleportforespørsler (teleport mellom regioner) | Meldinger mellom regioninstanser, overlevere en spiller til en annen region | [`tpa/tpa.calx`](../../../../../plugins/samples/tpa/tpa.calx) |
| Supply drops (tidsstyrt hendelse i verdenen) | Planlegging, den globale instansen, kringkasting til alle regioner | [`supplydrop/supplydrop.calx`](../../../../../plugins/samples/supplydrop/supplydrop.calx) |

Homes bygges med SDK-en. Manifestet ligger i [`homes/homes.toml`](../../../../../plugins/samples/homes/homes.toml) og pakkebeskrivelsen i [`homes/calx.toml`](../../../../../plugins/samples/homes/calx.toml).

Chat filter bruker [`chatfilter/chatfilter.toml`](../../../../../plugins/samples/chatfilter/chatfilter.toml) og [`chatfilter/calx.toml`](../../../../../plugins/samples/chatfilter/calx.toml). Gå til `chatfilter/` og kjør `calx build --plugin chatfilter.calx` eller `calx build --target wasm32 chatfilter.calx`. Legg programfilen ved siden av `chatfilter.toml`. Sett `words`, `action` (`mask`, `block` eller `strike`), `strikes_to_mute` og `mute_minutes` i `plugins/chatfilter/config.toml`. Ordlisten er tom som standard. Maskering endrer det mottakerne ser på skjermen. Den signerte teksten de mottar, er uendret. Operatører kan bruke `/chatfilter mute <player> [minutes]` og `/chatfilter unmute <player>`.

## Teleportforespørsler {#teleport-requests}

Med `/tpa <player>` ber du om å få teleportere til en annen spiller. Mottakeren kan klikke på Accept eller Deny, eller bruke `/tpaccept [player]` og `/tpdeny [player]`. Uten navn gjelder kommandoene den nyeste ubesvarte forespørselen. Alle tre bruker `tpa.use`. Forespørsler utløper etter `expire_ticks` (standardverdi 1 200 server-tick, omtrent 60 sekunder). Du teleporteres til posisjonen mottakeren har når godkjenningen kommer fram. Hvis en av dere har logget av, blir det ingen teleportering.

[Manifest](../../../../../plugins/samples/tpa/tpa.toml) · [`calx.toml`](../../../../../plugins/samples/tpa/calx.toml)

Zombie heart gir zombier som drepes av spillere, en sjanse til å slippe et spiselig item laget av rødt fargestoff. Looting på våpenet spilleren holder når zombien dør, øker sjansen. Kjør `calx build --plugin zombieheart.calx` eller `calx build --target wasm32 zombieheart.calx` i `zombieheart/`. Legg programfilen ved siden av [`zombieheart.toml`](../../../../../plugins/samples/zombieheart/zombieheart.toml). Gi rettighetene `registries` og `world_write`. Sett `chance`, `looting_bonus` og `heal` i `plugins/zombieheart/config.toml`.

Supply drops plasserer kister med loot i nærheten av påloggede spillere og fjerner uåpnede kister når tiden går ut. Kjør `calx build --plugin supplydrop.calx` eller `calx build --target wasm32 supplydrop.calx` i `supplydrop/`. [Pakk pluginen](../../docs/plugins/packaging.md) med [`supplydrop.toml`](../../../../../plugins/samples/supplydrop/supplydrop.toml) som `plugin.toml`. Legg den medfølgende `data/`-mappen i en klarert native-pakke, eller kopier den til `plugins/supplydrop/data/` for begge kjøremiljøene. Gi rettighetene `persistence` og `world_write`. Sett `every` og `lifetime` i tick, `min_players`, `radius` i blokker og `loot` i `plugins/supplydrop/config.toml`. Hvis den valgte kolonnen er utilgjengelig, prøver pluginen kolonnen der spilleren står. En utløpt kiste blir stående til en spiller er i en region som kan endre den.

## Pack links {#pack-links}

Pack links publiserer resource packs og gir spillerne lenker til dem. `/pack` viser pakkene, og et klikk laster ned pakken i nettleseren. Kommandoen bruker `packlink.use`.

Bygg [`packlink.calx`](../../../../../plugins/samples/packlink/packlink.calx) i `packlink/` med `calx build --plugin packlink.calx` eller `calx build --target wasm32 packlink.calx`. Legg programfilen ved siden av [`packlink.toml`](../../../../../plugins/samples/packlink/packlink.toml). Legg ferdige zip-filer, eller mapper med en `pack.mcmeta`, i `plugins/packlink/files/`, og skriv navnene i `plugins/packlink/config.toml`, for eksempel `packs = ["blocks.zip", "sounds"]`. Spillerne laster ned fra porten spillet bruker. Se [Resource packs](../../docs/plugins/resource-packs.md).

## Eksempel med moddet klient {#modded-client-showcase}

Gå til `modded_showcase/` og bygg [`modded_showcase.calx`](../../../../../plugins/samples/modded_showcase/modded_showcase.calx) med `calx build --plugin modded_showcase.calx` eller `calx build --target wasm32 modded_showcase.calx`. Legg programfilen ved siden av [`modded_showcase.toml`](../../../../../plugins/samples/modded_showcase/modded_showcase.toml). Gi `[plugins.modded_showcase]` rettighetene `registries` og `modded_clients` i `plugins/capabilities.toml`.

Bruk en testserver. Klienter må melde fra om `modded_showcase:version` i `minecraft:register` før de svarer på Select Known Packs, ellers slipper de ikke inn. Serveren synkroniserer skadetypen `modded_showcase:resonance` og sender en versjonsforespørsel på én byte (`1`) på `modded_showcase:version`. Klienten sjekker oppføringen i registeret og svarer på samme kanal med versjonen den støtter, som én byte. Bare versjon `1` får fullføre konfigurasjonen. TCP-testen simulerer denne klienten. Det følger ikke med noen klientmod for Fabric eller NeoForge.

## Eksempler på verdensgenerering, mob-AI og kamp {#world-generation-and-mob-aicombat-showcases}

- [Verdensgenerering](../../../../../plugins/samples/worldgen_showcase/README.md) – Bytt ut terrenget i Oververdenen med granittrygger og årer av dioritt som følger seedet.
- [Mob-AI og kamp](../../../../../plugins/samples/mob_ai_showcase/README.md) – Få zombier til å jakte på griser og ta halv skade.

## Slik er en plugin bygd opp {#how-a-plugin-is-laid-out}

En plugin er én modul med en `@plugin(...)`-deklarasjon. Koden står på tre slags steder:

- **`region { ... }`** inneholder handlere som kjører inne i en region: hendelser, spillerkommandoer og meldinger sendt til en spiller eller en posisjon. Det finnes én kopi per region (D16), men den har ingen felt. Inne i den er `region` den gjeldende regionen.
- **`global { ... }`** inneholder den globale instansen: timere, tilstand for hele verdenen og meldinger sendt til `global`. Det finnes nøyaktig én. Inne i den er `global` selve instansen.
- **Toppnivået** inneholder typer, konfigurasjon, tillatelser, items og funksjoner som virker hvor som helst. En kommando som konsollen kan kjøre, hører også hjemme her. En spillers kommando kjører nemlig i spillerens region, og konsollens kjører i den globale instansen, så kroppen til kommandoen kan bare bruke det begge har.

Tre navn er alltid tilgjengelige: `config` (pluginens konfigurasjon, den samme for alle regioner gjennom en tick), `server` (spillerkatalogen, kringkasting og tid) og pluginens egne deklarasjoner.

## Syntaks i utkastene {#syntax-used-in-the-drafts}

| Syntaks | Betydning |
| --- | --- |
| `let x = ...`, `var x = ...` | En binding som ikke kan endres, eller en som kan det |
| `T?`, `none`, `if let x = opt { }` | En valgfri verdi. Det finnes ingen null (D23) |
| `let x = opt else <return, fail or similar>` | Pakker ut en valgfri verdi eller går ut av funksjonen |
| `a ?? b` | `a` hvis den har en verdi, ellers `b` |
| `fn f() -> T ! E`, `fail e` | En funksjon som kan gi en `E` som feil i stedet for å returnere en `T` |
| `t"<green>Hi {name}"` | En tekstkomponent. Taggene sjekkes ved kompilering, og interpolerte strenger escapes, så et spillernavn ikke kan smugle inn formatering. Interpolerte `Text`-verdier settes inn som komponenter |
| `\|p\| { ... }`, `p.after(ticks: n) \|p\| { ... }` | En closure, og en closure gitt som siste argument |
| `@attribute(args)` | Et attributt som host-API-et gir mening, for eksempel `@command` eller `@save` |
| `send target Msg { ... }` | Sender en melding til en spiller, `global` eller `region_at(world, pos)` |
| `struct Name(String)`, `name.0` | En innpakningstype med ett felt |
| `Item.red_dye`, `EntityKind.zombie` | En konstant generert fra vanillas data, oppkalt etter vanilla-ID-en. Håndskrevne enums, som `MoveCause.Walk`, har stor forbokstav |

### Attributter som host-API-et definerer {#attributes-the-host-api-defines}

| Attributt | På | Betydning |
| --- | --- | --- |
| `@plugin(id:, name:, version:, api:)` | modulen | Metadata for pluginen. `api` er hovedversjonen av host-API-et (D35) |
| `@config` | en struct | Lastes fra `plugins/<id>/config.toml`, og standardverdiene til feltene fyller hullene. Laster du inn på nytt, trer endringen i kraft ved tick-barrieren |
| `@derived` | et konfigurasjonsfelt | Beregnes fra de andre feltene hver gang konfigurasjonen lastes, og deles deretter skrivebeskyttet |
| `@permission(node, default:)` | en `const` | Deklarerer en tillatelsesnode, med `everyone` eller `op` som standard |
| `@save(per: Player \| Chunk \| Entity)` | en struct | Varige data knyttet til det objektet, i Calcites filer ved siden av verdenen (D36) |
| `@session(per: Player)` | en struct | Data knyttet til en pålogget spiller. Lagres aldri |
| `@save var` | et globalt felt | Varig global tilstand |
| `@message` | en struct | En type som kan sendes mellom instanser |
| `@item(id)` | en `const` | Et eget item, laget av et vanilla-item og datakomponenter |
| `@command(path, permission:)` | en funksjon | En kommando. Stien og parameterne utgjør Brigadier-treet |
| `@on(Event, priority:)` | en funksjon | En hendelseshandler |
| `@receive` | en funksjon | Håndterer en melding, valgt etter meldingstypen |
| `@every(ticks:)` | en global funksjon | En timer i den globale fasen |

## Hva utkastene viste {#what-the-drafts-found}

Dette er resultatene fra designarbeidet. De som nå er vedtatt, er ført opp i [`../../docs/decisions.md`](../../../../decisions.md).

1. **Regioner har ingen plugintilstand (D42).** Regioner deles og slås sammen (D22), så tilstand per region ville krevd at pluginkoden delte den og slo den sammen. Ingen av de fem trengte det. Tilstanden ligger på spillere, chunker og entiteter (og flytter med dem), i den globale instansen eller i konfigurasjonen, der de avledede verdiene deles skrivebeskyttet.
2. **Views og handles (D43).** `Player`, `Region`, chunkdata og andre levende objekter er *views*: referanser som ikke kan lagres, fanges av en closure eller sendes. De gjelder bare i handleren som fikk dem, og det er det som gjør at regionavgrensningen sjekkes ved kompilering. `PlayerRef` og andre handles (D24) kan lagres og sendes, og slår du opp en, får du en view bare i regionen der objektet er. Pluginkode skriver aldri en lifetime.
3. **Closures som kjører senere, fanger bare verdier som kan sendes.** En oppgave eller callback kan slå til etter at spilleren har flyttet til en annen region, så den får spilleren tilbake som en ny view (`p.after(...) |p| { ... }`) i stedet for å fange den gamle. Kompilatoren sjekker hva som fanges.
4. **Tilfeldighet og tid kommer fra hosten (D44).** Hver plugin har sin egen tilfeldighetsstrøm per region og én i den globale instansen, aldri vanillas, så det å installere en plugin endrer ikke hva vanilla trekker neste gang. `server.now()` er det faktiske klokkeslettet, hentet én gang ved starten av ticken og ført i inndataloggen, så avspillinger gir samme resultat (D21).
5. **Chat filtreres ved maskering (D45).** Endrer du en signert chatmelding, brytes signaturen. Filteret maskerer områder med vanillas egen filtermaske, som klienten viser som `####`. Hosten gjør om UTF-8-byteområder til UTF-16-posisjonene som protokollen bruker.
6. **Meldinger har tydelige leveringsregler (D46, D50).** En melding håndteres neste gang mottakeren kjører. En melding fra en region til `global` som sendes mens pakker håndteres, håndteres senere i samme tick. En melding fra den globale instansen til en region håndteres i regionens verdensfase i samme tick. En melding mellom regioner håndteres i neste tick. Til en spiller går meldingen dit spilleren er. Er spilleren logget av, forkastes den, eller den holdes til spilleren kommer inn, med `offline: keep`. Til en posisjon går meldingen til den regionen som eier chunken når den leveres. Er chunken ikke lastet, velger avsenderen `load: true` (last den, og lever så) eller `load: false` (lever neste gang den lastes).
7. **Hendelser har med seg øyeblikksbilder av fakta fra andre regioner.** En zombie kan dø av en pil skutt fra en annen region, så `EntityDeath` har med drapsmannen som en `PlayerRef` og en kopi av våpenet, i stedet for at handleren rekker over til andre regioner.
8. **Teleportering er en forespørsel som avgjøres ved tick-barrieren.** `p.teleport(location)` og `p.teleport_to(player_ref)` overleverer spilleren til en annen region eller dimensjon om nødvendig, og laster chunkene først. `teleport_to` bruker posisjonen målet har ved barrieren. Feil kommer tilbake til en callback i spillerens region.
9. **Alle regioner kan lese en spillerkatalog.** Navn, handles, verdener og posisjoner, tatt som øyeblikksbilde ved starten av hver tick, i fast rekkefølge. Kommandoer bruker den til å slå opp spillerargumenter, og den globale instansen bruker den til å velge spillere.
10. **Færre hendelser gir mindre arbeid for pluginene.** `PlayerMoveBlock` utløses bare når en spiller går inn i en ny blokk. Bevegelseshandlere er den vanligste kilden til lag fra plugins på andre servere.
11. **Attributter trenger en codegen-mekanisme i Calx.** Nesten alle funksjonene i host-API-et her er attributter (`@command`, `@save`, `@message` og resten). Calx trenger en måte å la et bibliotek definere attributter som genererer kode ved kompilering. Det er den samme mekanismen som codegen for pakker (`P4.1`) trenger, og den gjør at host-API-et ikke blir hardkodet inn i kompilatoren.
12. **Samsvar med vanilla: saker til oversikten over globale systemer (`P0.4`).** Entitetsselektorer (`@a[distance=..10]`, `@p`) og spillernavnargumenter må se spillere i alle regioner, og kringkastinger må nå alle regioner i samme tick.

## Hva Calx trenger (for `CALX_SPEC.md` v0) {#what-calx-needs-for-calxspecmd-v0}

- Moduler og importer, frie funksjoner, navngitte argumenter og standardverdier for parametere
- Structs med standardverdier for feltene, innpakningsstructs med ett felt, enums, og `match` med mønstre for enums og valgfrie verdier
- Likhet, hashing og rekkefølge avklart for enkle typer, så en `HomeName` kan være nøkkel i et map
- En måte for en type å si hvordan den vises i tekst, så `{config.mute_for}` kan interpoleres
- Grensesnitt med tilknyttede konstanter (`parser` i `Argument`), og generiske typer (`List<T>`, `Map<K, V>`, `SortedMap`, `LinkedMap`)
- Valgfrie verdier med `if let`, `let ... else`, `??` og `map`/`or`, og sammenligning av en `T?` med en `T`
- Feiltyper (`! E`, `fail`), så en kommando kan stoppe med en feilmelding
- Closures, syntaks for closure som siste argument (trailing closure), og en sjekk av hva closures som kjører senere, fanger
- Views som andrerangs referanser, så pluginkode ikke trenger lifetimes
- En «kan sendes»-egenskap som kompilatoren finner ut for hver type: ja for enkle data og handles, nei for views og closures
- `send` som en del av regionaktørene, med mottakere som biblioteket bestemmer
- Attributter som biblioteker definerer, codegen ved kompilering, og prefikser for strengliteraler som biblioteker definerer, for eksempel `t"..."`, og som sjekkes ved kompilering
- `let`/`var`, `+=`, `and`/`or`/`not`, `for ... in` og eksplisitte tallkonverteringer som `f64(x)`

## Hva host-API-et trenger (for `HOST_API.md`) {#what-the-host-api-needs-for-hostapimd}

- **Plugin og konfigurasjon:** metadata, TOML-konfigurasjon med standardverdier, ny innlasting ved tick-barrieren, avledede konfigurasjonsverdier
- **Tillatelser:** noder, standardene `everyone`/`op`, `has`
- **Data:** lagrede data per spiller, chunk og entitet, øktdata per spiller, lagret global tilstand, og nye felt uten at gamle data blir ødelagt
- **Kommandoer:** faste stier, typede argumenter med standardverdier, `Argument`-grensesnittet (klientparser, parsing, forslag), spillere og konsollen som avsendere, feilmeldinger, `PlayerRef`-argumenter for påloggede og avloggede spillere
- **Tekst:** taggede literaler, klikk- og hover-handlinger, sammenslåing og tillegg
- **Spillere:** `send`, `name`, `ref`, `location`, `block_position`, `eye_position`, `has`, `heal`, `teleport`, `teleport_to`, `after`, `data`
- **Oppgaver:** forsinkede oppgaver per spiller som flytter med spilleren og kan avbrytes, og globale timere
- **Hendelser:** `PlayerMoveBlock` med årsaken, `PlayerChat` (kansellere, maskere), `EntityDeath` (type, drept av spiller, øyeblikksbilde av våpenet, drops), `ItemConsumed`, `ContainerOpen`, med prioriteter
- **Items:** egne items laget av vanilla-items og datakomponenter, `is`, `stack`
- **Verden:** `top_y` etter heightmap, `block`, `set_block` (med eller uten drops), typet `block_entity`, `chunk_at`, `play_sound`, `particles`
- **Loot:** loot tables og seeds på beholdere, og datapacks fra plugins
- **Meldinger:** til en spiller (forkast eller hold når spilleren er logget av), til `global`, til en posisjon (last inn eller vent), `@receive`-handlere
- **Server:** spillerkatalogen, `broadcast` (eventuelt bare til dem med en bestemt tillatelse), `broadcast_sound`, `now`, `tick`
- **Tilfeldighet:** `region.random()`, `global.random()`
- **Registre:** typede konstanter for entitetstyper, items, blokker, enchantments, lyder, partikler og heightmaps, generert fra vanillas data (fase 2)

## Åpne spørsmål {#open-questions}

- **Vente over flere tick.** Flyten for teleportforespørsler er spredt over fem handlere. Noe som `await` over tick ville latt den leses ovenfra og ned. Vi ser på det igjen når fase 7 viser hvor ofte plugins trenger det.
- **Cache per region.** Trenger en ekte plugin tilstand per region, kan vi legge til en cache som hosten kan kaste ved enhver deling eller sammenslåing. Ingen av eksemplene trengte det.
- **Meldinger som ikke kan leveres.** En melding til en spiller som har logget av, forkastes uten beskjed. En plugin vil kanskje vite om det.
- **Holdte meldinger og pluginoppdateringer.** En melding som holdes for en chunk som ikke er lastet, eller for en avlogget spiller, kan leve lenger enn pluginversjonen som sendte den. Derfor trenger meldingstyper de samme reglene for nye felt som lagrede data.
- **Gi lagrede felt nytt navn.** Å legge til et felt er trygt. Vil du gi et felt nytt navn, trengs det en måte å si hva det het før.
