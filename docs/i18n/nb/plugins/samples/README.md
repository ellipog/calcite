---
title: Eksempelplugins
description: Bygg Homes, Chat filter, Teleport requests, Zombie heart, Supply drops og Keeper med SDK-en for plugins.
---

# Eksempelplugins

Du kan bygge disse seks pluginene som native biblioteker eller WebAssembly med SDK-en for plugins. Calcite tester begge variantene på en testserver. [Host-API for plugins](../api/HOST_API.md) og guidene der forklarer attributtene og kallene de bruker.

| Plugin | Hva den tester | Fil |
| --- | --- | --- |
| Homes | Kommandoer, varige data per spiller, teleportering | [`homes/homes.calx`](../../../../../plugins/samples/homes/homes.calx) |
| Chatfilter | Hendelser som kan avbryte eller endre det som skjer, strenghåndtering | [`chatfilter/chatfilter.calx`](../../../../../plugins/samples/chatfilter/chatfilter.calx) |
| Zombiehjerte (egen mob-drop) | Hendelser for entiteter og loot, lage et item | [`zombieheart/zombieheart.calx`](../../../../../plugins/samples/zombieheart/zombieheart.calx) |
| Teleportforespørsler (teleport mellom regioner) | Meldinger mellom regioninstanser, overlevere en spiller til en annen region | [`tpa/tpa.calx`](../../../../../plugins/samples/tpa/tpa.calx) |
| Supply drops (tidsstyrt hendelse i verdenen) | Planlegging, den globale instansen, kringkasting til alle regioner | [`supplydrop/supplydrop.calx`](../../../../../plugins/samples/supplydrop/supplydrop.calx) |
| Keeper (beskyttelse, logging og redigering) | Beskyttede områder, endringslogg og hvordan du legger verdensendringer i kø og angrer dem | [`keeper/keeper.calx`](../../../../../plugins/samples/keeper/keeper.calx) |

Som standard får en plugin rettighetene manifestet ber om. Når det står nedenfor at et eksempel trenger en `grant`, gjelder det bare med `require-trusted-plugins=true`. Se [Rettigheter og budsjetter](../../docs/plugins/capabilities-and-budgets.md).

Homes bygges med SDK-en. Manifestet ligger i [`homes/homes.toml`](../../../../../plugins/samples/homes/homes.toml) og pakkebeskrivelsen i [`homes/calx.toml`](../../../../../plugins/samples/homes/calx.toml).

Chat filter bruker [`chatfilter/chatfilter.toml`](../../../../../plugins/samples/chatfilter/chatfilter.toml) og [`chatfilter/calx.toml`](../../../../../plugins/samples/chatfilter/calx.toml). Gå til `chatfilter/` og kjør `calx build --plugin chatfilter.calx` eller `calx build --target wasm32 chatfilter.calx`. Legg programfilen ved siden av `chatfilter.toml`. Sett `words`, `action` (`mask`, `block` eller `strike`), `strikes_to_mute` og `mute_minutes` i `plugins/chatfilter/config.toml`. Ordlisten er tom som standard. Maskering endrer det mottakerne ser på skjermen. Den signerte teksten de mottar, er uendret. Operatører kan bruke `/chatfilter mute <player> [minutes]` og `/chatfilter unmute <player>`.

## Teleportforespørsler {#teleport-requests}

Med `/tpa <player>` ber du om å få teleportere til en annen spiller. Mottakeren kan klikke på Accept eller Deny, eller bruke `/tpaccept [player]` og `/tpdeny [player]`. Uten navn gjelder kommandoene den nyeste ubesvarte forespørselen. Alle tre bruker `tpa.use`. Forespørsler utløper etter `expire_ticks` (standardverdi 1 200 server-tick, omtrent 60 sekunder). Du teleporteres til posisjonen mottakeren har når godkjenningen kommer fram. Hvis en av dere har logget av, blir det ingen teleportering.

[Manifest](../../../../../plugins/samples/tpa/tpa.toml) · [`calx.toml`](../../../../../plugins/samples/tpa/calx.toml)

Zombie heart gir zombier som drepes av spillere, en sjanse til å slippe et spiselig item laget av rødt fargestoff. Looting på våpenet spilleren holder når zombien dør, øker sjansen. Kjør `calx build --plugin zombieheart.calx` eller `calx build --target wasm32 zombieheart.calx` i `zombieheart/`. Legg programfilen ved siden av [`zombieheart.toml`](../../../../../plugins/samples/zombieheart/zombieheart.toml). Pluginen trenger en `grant` for `registries`. Sett `chance`, `looting_bonus` og `heal` i `plugins/zombieheart/config.toml`.

Supply drops plasserer kister med loot i nærheten av påloggede spillere og fjerner uåpnede kister når tiden går ut. Kjør `calx build --plugin supplydrop.calx` eller `calx build --target wasm32 supplydrop.calx` i `supplydrop/`. [Pakk pluginen](../../docs/plugins/packaging.md) med [`supplydrop.toml`](../../../../../plugins/samples/supplydrop/supplydrop.toml) som `plugin.toml`. Legg den medfølgende `data/`-mappen i en native-pakke, eller kopier den til `plugins/supplydrop/data/`, som virker i begge kjøremiljøene. Med `require-trusted-plugins=true` lastes `data/` fra selve pakken bare inn hvis pluginen står i `trusted-plugins`. Sett `every` og `lifetime` i tick, `min_players`, `radius` i blokker og `loot` i `plugins/supplydrop/config.toml`. Hvis den valgte kolonnen er utilgjengelig, prøver pluginen kolonnen der spilleren står. En utløpt kiste blir stående til en spiller er i en region som kan endre den.

## Keeper {#keeper}

Keeper beskytter ett konfigurert område med `world_guards_set`. Med `world_changes_watch` og `world_changes_read` skriver den alle blokkendringer i verdenen til serverloggen, inkludert innholdet i beholdere og blokkentiteter. Den legger en endring av én blokk i kø med `world_edit`. Kommandoen `/keeper undo` bruker angredataene til å reversere endringen. Kjør `calx build --plugin keeper.calx` eller `calx build --target wasm32 keeper.calx` fra `keeper/`, installer binærfilen ved siden av [`keeper.toml`](../../../../../plugins/samples/keeper/keeper.toml) og angi området i `plugins/keeper/config.toml`. Med `require-trusted-plugins=true` må du gi tilgang til `action_audit` og `world_write` under `[plugins.keeper]` i `plugins/capabilities.toml`. Kommandoene bruker `keeper.admin`. Se [`keeper/README.md`](../../../../../plugins/samples/keeper/README.md) for området, logglinjen og hvilke handlinger beskyttelsen tillater og avviser.

## Pack links {#pack-links}

Pack links publiserer resource packs og gir spillerne lenker til dem. `/pack` viser pakkene, og et klikk laster ned pakken i nettleseren. Kommandoen bruker `packlink.use`.

Bygg [`packlink.calx`](../../../../../plugins/samples/packlink/packlink.calx) i `packlink/` med `calx build --plugin packlink.calx` eller `calx build --target wasm32 packlink.calx`. Legg programfilen ved siden av [`packlink.toml`](../../../../../plugins/samples/packlink/packlink.toml). Legg ferdige zip-filer, eller mapper med en `pack.mcmeta`, i `plugins/packlink/files/`, og skriv navnene i `plugins/packlink/config.toml`, for eksempel `packs = ["blocks.zip", "sounds"]`. Spillerne laster ned fra porten spillet bruker. Se [Resource packs](../../docs/plugins/resource-packs.md).

## Web link {#web-link}

Web link legger ut sidene til et program på denne maskinen på adressen spillerne kobler til, og gir spillerne en lenke til dem. `/web` viser lenken, og et klikk åpner den i nettleseren. Kommandoen bruker `weblink.use`.

Bygg [`weblink.calx`](../../../../../plugins/samples/weblink/weblink.calx) i `weblink/` med `calx build --plugin weblink.calx` eller `calx build --target wasm32 weblink.calx`. Legg programfilen ved siden av [`weblink.toml`](../../../../../plugins/samples/weblink/weblink.toml). I `plugins/weblink/config.toml` setter du `path`, for eksempel `"/"`, og adressen til programmet i `address`, for eksempel `"127.0.0.1:8000"`. Med `require-trusted-plugins=true` må den få rettigheten `web`. Se [Nettsider](../../docs/plugins/web-pages.md).

## Servers {#servers}

Servers tar spillere fra én server i et [nettverk](../../docs/guide/network.md) til en annen. Esc-skjermen får en knapp som viser de andre serverne, `/server` viser den samme listen, og `/server <id>` går rett til en av dem. Kommandoene bruker `servers.use`.

Bygg [`servers.calx`](../../../../../plugins/samples/servers/servers.calx) i `servers/` med `calx build --plugin servers.calx` eller `calx build --target wasm32 servers.calx`. Legg programfilen og [`servers.toml`](../../../../../plugins/samples/servers/servers.toml) i `plugins/` til nettverket, ved siden av `network.toml`: Alle serverne får dem derfra. I `plugins/servers/config.toml` angir `button`, `title` og `icon` tekstene og ikonet ved siden av dem, `icons` gir servere et ikon, for eksempel `["survival=iron_sword"]`, og `hidden` utelater servere fra listen. Med `require-trusted-plugins=true` trenger den tillatelse til `player_admin` og `virtual`.

## Eksempel med moddet klient {#modded-client-showcase}

Gå til `modded_showcase/` og bygg [`modded_showcase.calx`](../../../../../plugins/samples/modded_showcase/modded_showcase.calx) med `calx build --plugin modded_showcase.calx` eller `calx build --target wasm32 modded_showcase.calx`. Legg programfilen ved siden av [`modded_showcase.toml`](../../../../../plugins/samples/modded_showcase/modded_showcase.toml). Pluginen trenger en `grant` for `registries` og `modded_clients` under `[plugins.modded_showcase]` i `plugins/capabilities.toml`.

Bruk en testserver. Klienter må melde fra om `modded_showcase:version` i `minecraft:register` før de svarer på Select Known Packs, ellers slipper de ikke inn. Serveren synkroniserer skadetypen `modded_showcase:resonance` og sender en versjonsforespørsel på én byte (`1`) på `modded_showcase:version`. Klienten sjekker oppføringen i registeret og svarer på samme kanal med versjonen den støtter, som én byte. Bare versjon `1` får fullføre konfigurasjonen. TCP-testen simulerer denne klienten. Det følger ikke med noen klientmod for Fabric eller NeoForge.

## Eksempel med live-instans {#live-showcase}

[`live_showcase.calx`](../../../../../plugins/samples/live_showcase/live_showcase.calx) legger til en måler med en [live-instans](../../docs/plugins/live-instance.md) bak. Når du bruker en av dem, går den og alle målere som henger sammen med den, opp med én, til 15 og så tilbake til 0. De lyser, teller ned med én hvert sekund, og en komparator kan lese dem. Verdien lagres i blokkentitetene. Få en med `/give @s live_showcase:gauge`.

Bygg i `live_showcase/` med `calx build --plugin --release live_showcase.calx`. Den er bare native. Legg biblioteket ved siden av [`live_showcase.toml`](../../../../../plugins/samples/live_showcase/live_showcase.toml), og kopier `data/` til `plugins/live_showcase/data/` for loot tabelen. Med `require-trusted-plugins=true` trenger den en `grant` for `live` og `registries`.

## Eksempler på verdensgenerering, mob-AI og kamp {#world-generation-and-mob-aicombat-showcases}

- [Verdensgenerering](../../../../../plugins/samples/worldgen_showcase/README.md) – Bytt ut terrenget i Oververdenen med granittrygger og årer av dioritt som følger seedet.
- [Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md) – Generer hele Oververdenen med eroderte fjell, huler, biomer og landsbyer.
- [Mob-AI og kamp](../../../../../plugins/samples/mob_ai_showcase/README.md) – Få zombier til å jakte på griser og ta halv skade.

## Hva utkastene viste {#what-the-drafts-found}

De første utkastene til de fem eksemplene ble skrevet i en tenkt Calx-syntaks (`P0.1`), før kompilatoren og hosten fantes. Dette er resultatene fra designarbeidet. Navn og syntaks i punktene er fra utkastene, ikke fra SDK-en. Punktene som ble vedtatt, er ført opp i [`../../docs/decisions.md`](../../../../decisions.md).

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
11. **Attributter trenger en codegen-mekanisme i Calx.** Nesten alle funksjonene i host-API-et her er attributter (`@command`, `@save`, `@message` og resten). Calx trengte en måte å la et bibliotek definere attributter som genererer kode ved kompilering, så host-API-et ikke blir hardkodet inn i kompilatoren. Det har Calx nå, og attributtene i SDK-en er skrevet med den.
12. **Samsvar med vanilla: saker til oversikten over globale systemer (`P0.4`).** Entitetsselektorer (`@a[distance=..10]`, `@p`) og spillernavnargumenter må se spillere i alle regioner, og kringkastinger må nå alle regioner i samme tick.
