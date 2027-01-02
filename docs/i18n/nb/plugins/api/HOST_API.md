---
title: Host-API for plugins
description: Hva plugins til Calcite kan gjøre, fra nye blokker og verdener til egen mob-AI og kamp, og API-et og SDK-en de bruker.
---

# Host-API for plugins

En Calcite-plugin er et native Calx-bibliotek eller en WebAssembly-modul. Begge kaller serveren gjennom samme flate ABI, `calcite_v1`, definert i [`plugins/api/v1/calcite_v1.toml`](../../../../../plugins/api/v1/calcite_v1.toml). [API-referansen](../../docs/plugins/api/README.md) genereres fra denne filen og viser alle funksjoner, hendelser, leverandører, statuskoder og dataoppsett. Her ser du hvordan du bruker dem.

## Hva plugins kan gjøre {#what-plugins-can-do}

- **Legge til ting i spillet:** egne [blokker, items, mobs, væsker og oppskrifter](../../docs/plugins/registries.md).
- **Lage verdener:** [opprette verdener](../../docs/plugins/worlds-and-blocks.md) mens folk spiller, og [generere terrenget](../../docs/plugins/worldgen.md), helt eller bare ett steg av det.
- **Endre hvordan spillet fungerer:** [bytte ut eller justere](../../docs/plugins/providers.md) kamp, mob-AI, stifinning, spawning, hvordan blokker oppfører seg, væsker, loot, handler og tillatelser.
- **Reagere på det som skjer:** [hendelser](../../docs/plugins/events.md) sier fra til pluginen, og mange kan endres eller avbrytes.
- **Vise ting bare til noen spillere:** [hologrammer, bossbarer og falske blokker](../../docs/plugins/virtual-objects.md) som ikke finnes i verdenen.
- **Snakke med spillernes mods:** med [egendefinerte data og rå pakker](../../docs/plugins/raw-packets.md).
- **Vise nettsider:** [på adressen spillerne kobler til med](../../docs/plugins/web-pages.md).
- **Lastes inn på nytt mens folk spiller:** [den nye versjonen tar over](../../docs/plugins/reloading.md), og det pluginen har lagret, blir værende.

[Create Onward](https://calcitemc.com/nb/plugins/create), med maskinene, togene og innretningene fra Create, og [Sunstone](https://calcitemc.com/nb/plugins/sunstone), et levende 3D-kart i nettleseren, er begge plugins.

## SDK-en {#the-sdk}

Plugins skrevet i Calx bruker SDK-en i [`plugins/sdk/`](../../../../../plugins/sdk/). De fleste plugins trenger tre av modulene.

| Modul | Innhold |
| --- | --- |
| `calcite` | Genereres fra skjemaet. Her finner du konstanter som `LOG_LEVEL_INFO` og `CAP_FILES`, poster som `PlayerInfo`, en type for hvert slags handle, for eksempel `Player`, og en konteksttype per virkeområde. Metodene på konteksttypen er funksjonene du kan kalle i det virkeområdet. |
| `calcite.attrs` | Attributtene `@plugin`, `@on`, `@command`, `@every`, `@override` og resten. De genererer eksportene til pluginen og registrerer hver del ved innlasting. |
| `calcite.kit` | Håndskrevne hjelpefunksjoner og typer som både attributtene og pluginene bruker, blant annet `Text`, `Event`, `tell`, `reply`, lagrede poster, oppgaver, meldinger og asynkron I/O. |

Itemmodulene, for eksempel `calcite.items`, `calcite.item_types`, `calcite.item_models` og `calcite.equipment`, endrer og lager items. Se [Inventarer](../../docs/plugins/inventories.md) og [Hendelser](../../docs/plugins/events.md). `calcite.abi` har de rå funksjonene som de andre modulene kaller.

Pluginen lister opp delene sine i én `@plugin`-struktur. Hver funksjon med et attributt blir en del med samme navn i UpperCamelCase. Dermed blir `count` til `Count`.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{every, plugin}

@plugin(id: "census", name: "Census", version: "0.1.0")
pub struct Census {
    count: Count
}

@every(ticks: 1200)
pub fn count(ctx: GlobalCtx) ! AbiError {
    let players = try ctx.server_players()
    try ctx.log(LOG_LEVEL_INFO, "{players.len()} players online")
}
```

En del som mangler i strukturen, kjører aldri. Hvis pluginen heller ikke refererer til delen andre steder, for eksempel når den planlegger en oppgave, stopper byggingen med en feil ved attributtet:

```text
`count` is an `@every` timer that no `@plugin` struct lists, so it never runs: add `count: Count` to the plugin's `@plugin` struct
```

I [Din første native Calx-plugin](../../docs/plugins/first-plugin.md) bygger du en plugin og laster den inn.

## Kontekster og virkeområder {#contexts-and-scopes}

Hvert kall kjører i en kontekst som hosten oppretter for kallet. Alle funksjoner tar konteksten som første argument. SDK-en gir hver hendelseshåndterer én av seks konteksttyper. Hver type har bare metodene du kan kalle innenfor virkeområdet. Prøver du å kalle en metode fra feil virkeområde, får du en kompileringsfeil.

| Virkeområde | Kontekst | Hva kjører her? |
| --- | --- | --- |
| region | `RegionCtx` | Hendelser, spillerkommandoer, meldinger til en spiller og oppgaver for en spiller eller chunk kjører i regionen de tilhører. Visninger av data i regionen er gyldige til håndtereren returnerer. |
| global | `GlobalCtx` | Innlasting og utlasting, `@every`-tidtakere, meldinger til den globale instansen og konsollkommandoer. |
| worldgen | `WorldgenCtx` | Kallene til en leverandør av verdensgenerering: chunktrinnene på arbeidstrådene for chunker, spawnposisjonen og strukturoppslag. |
| net | `NetCtx` | Nettverkshåndteringen for en tilkobling: statusping, innlogging, konfigurasjon, rå pakker og egendefinerte data. |
| live | `LiveCtx` | Kallene til en [live-instans](../../docs/plugins/live-instance.md), på servertråden, for native plugins med rettigheten `live`. Det `live_*`-funksjonene endrer, endres med en gang, hvor som helst på serveren. |
| storage | `StorageCtx` | Kallene til en leverandør av verdenslagring, på en egen arbeidstråd. Se [Lagring av verdener](../../../../../docs/plugins/STORAGE.md). |

Konteksten varer så lenge håndtereren kjører. Du kan lagre handles som `Player` og `Task` og sende dem mellom regioner. Et handle til en spiller som har logget av, eller en entitet som er borte, gir `stale_handle`.

## Feil {#errors}

Et kall som mislykkes, gir en `AbiError`. Feltet `code` er en negativ statuskode, og `name()` gir navnet, for eksempel `not_found`. Med `last_error` får du årsaken i klartekst til loggen. Alle kall kan gi disse feilene:

| Status | Årsak |
| --- | --- |
| `unsupported` | Hosten støtter ikke funksjonen eller funksjonaliteten den hører til. |
| `missing_capability` | Pluginen mangler rettigheten som funksjonen krever. |
| `wrong_phase` | Funksjonen kan bare brukes ved innlasting, og pluginen er allerede lastet inn. |
| `stale_context` | Pluginen beholdt konteksten etter at håndtereren returnerte. |
| `budget_exceeded` | Pluginen brukte opp tidsbudsjettet for ticken eller logget for mye i ett kall. |

Hver guide viser statuskodene for kallene den beskriver. Du finner alle kodene i [API-referansen](../../docs/plugins/api/README.md#statuses).

## Funksjoner og rettigheter {#features-and-capabilities}

Med `has_feature` sjekker du om hosten tilbyr en bestemt funksjon, for eksempel `FEATURE_ASYNC_IO`. Med `has_capability` sjekker du om pluginen har en bestemt rettighet. Pluginen ber om rettigheter i `plugin.toml`:

```toml
id = "notes"
version = "0.1.0"
api_version = "1.0"
capabilities = ["files", "net_http"]
```

Som standard får en plugin rettighetene den ber om, bortsett fra `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` og dem som står under `deny` i `plugins/capabilities.toml`. Eieren må gi alle seks rettighetene uttrykkelig, også til klarerte plugins. For disse rettighetene går `deny` foran `grant`.

Med `require-trusted-plugins=true` i `calcite.properties` gis bare 9 av de 41 rettighetene på forespørsel, blant annet `files`. De 32 andre, som `providers`, `console` og `net_http`, må operatøren også gi i `plugins/capabilities.toml`.

```toml
[plugins.notes]
grant = ["net_http"]
```

Med denne innstillingen får en ID i `trusted-plugins` dem uten `grant`, bortsett fra dem som alltid krever det. [API-referansen](../../docs/plugins/api/README.md#capabilities) viser hvilke rettigheter som gis på forespørsel, og reglene står i [Rettigheter og budsjetter](../../docs/plugins/capabilities-and-budgets.md). Uten innstillingen logger serveren ved oppstart hvilke av disse rettighetene en plugin fikk uten `grant`.

## Versjoner {#versions}

ABI-et har versjon 1.193. En plugin bygd for `calcite_v1` kan lastes inn i alle Calcite-utgaver med hovedversjon 1 av ABI-et. Serveren sjekker bare hovedversjonen i `api_version`. Pluginbutikken avviser en WASM-plugin som kaller en funksjon som er nyere enn `api_version`, så oppgi versjonen den nyeste funksjonen du bruker, kom i. Nye underversjoner legger bare til funksjoner, hendelser og leverandører, og referansen viser hvilken versjon hver av dem kom i. På en eldre server returnerer en nyere funksjon `unsupported`. Sjekk derfor med `has_feature` eller `abi_version` før du baserer deg på en. ID-er slås opp etter navn ved innlasting og bygges aldri inn i programmet. Dermed fortsetter pluginene å virke når Minecraft oppdateres.

Fra og med Calcite 1.0 blir det bare lagt til ting i plugin-API-et, så en plugin laget for 1.0 fortsetter å virke i alle Calcite 1.x. En plugin som låser Minecraft-versjonen med `mc_version`, eller protokollnumre med `protocol`, trenger fortsatt en server som passer.

## Status {#status}

Sidene beskriver ABI 1.193, og hosten har alle funksjonene og hendelsene i det. En plugin kan ennå ikke ta over [oppskrifter eller det hver spiller får tilsendt](../../docs/plugins/providers.md#providers). Å gjøre krav på en av delene feiler med `unsupported`.

## Sider {#pages}

1. [Din første native Calx-plugin](../../docs/plugins/first-plugin.md)
2. [Kall til hosten](../../docs/plugins/calling-the-host.md)
3. [Hendelser](../../docs/plugins/events.md)
4. [Spillere](../../docs/plugins/players.md)
5. [Entiteter](../../docs/plugins/entities.md)
6. [Verdener og blokker](../../docs/plugins/worlds-and-blocks.md)
7. [Inventarer](../../docs/plugins/inventories.md)
8. [Virtuelle objekter](../../docs/plugins/virtual-objects.md)
9. [Kommandoer og tillatelser](../../docs/plugins/commands-and-permissions.md)
10. [Data og konfigurasjon](../../docs/plugins/data-and-config.md)
11. [Oppgaver og meldinger](../../docs/plugins/tasks-and-messages.md)
12. [Tjenester](../../docs/plugins/services.md)
13. [Registre](../../docs/plugins/registries.md)
14. [Leverandører](../../docs/plugins/providers.md)
15. [Verdensgenerering](../../docs/plugins/worldgen.md)
16. [Rå pakker og klienter med mods](../../docs/plugins/raw-packets.md)
17. [Live-instanser](../../docs/plugins/live-instance.md)
18. [Asynkron I/O](../../docs/plugins/async-io.md)
19. [Resource packs](../../docs/plugins/resource-packs.md)
20. [Nettsider](../../docs/plugins/web-pages.md)
21. [Pakk en native plugin](../../docs/plugins/packaging.md)
22. [Bygg en WASM-plugin](../../docs/plugins/wasm.md)
23. [Last inn på nytt](../../docs/plugins/reloading.md)
24. [Rettigheter og budsjetter](../../docs/plugins/capabilities-and-budgets.md)
25. [Test en plugin](../../docs/plugins/testing.md)
26. [API for pluginbutikken](../../docs/plugins/store-api.md)
27. [Portere en Fabric-mod](../../docs/plugins/porting-fabric.md)
28. [Portere en NeoForge- eller Forge-mod](../../docs/plugins/porting-neoforge.md)
