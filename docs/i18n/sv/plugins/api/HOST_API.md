---
title: Pluginers värd-API
description: Vad pluginer till Calcite kan göra, från nya block och världar till egen mobb-AI och strid, och API:t och SDK:n de använder.
---

# Pluginers värd-API

En Calcite-plugin är ett native Calx-bibliotek eller en WebAssembly-modul. Båda anropar servern genom ett platt ABI, `calcite_v1`, definierat i [`plugins/api/v1/calcite_v1.toml`](../../../../../plugins/api/v1/calcite_v1.toml). [Referensen](../../docs/plugins/api/README.md) genereras från den filen och listar varje funktion, händelse, leverantör, status och layout. De här sidorna förklarar hur man använder dem.

## Vad pluginer kan göra {#what-plugins-can-do}

- **Lägga till saker i spelet:** egna [block, föremål, mobbar, vätskor och recept](../../docs/plugins/registries.md).
- **Skapa världar:** [skapa världar](../../docs/plugins/worlds-and-blocks.md) medan folk spelar och [generera terrängen](../../docs/plugins/worldgen.md), hela eller bara ett steg av den.
- **Ändra hur spelet fungerar:** [byta ut eller justera](../../docs/plugins/providers.md) strid, mobb-AI, vägsökning, spawning, hur block beter sig, vätskor, loot, handel och behörigheter.
- **Reagera på det som händer:** [händelser](../../docs/plugins/events.md) meddelar pluginen, och många kan ändras eller avbrytas.
- **Visa saker för bara vissa spelare:** [hologram, bossmätare och falska block](../../docs/plugins/virtual-objects.md) som inte finns i världen.
- **Prata med spelarnas moddar:** med [egna data och råa paket](../../docs/plugins/raw-packets.md).
- **Visa webbsidor:** [på adressen som spelarna ansluter till](../../docs/plugins/web-pages.md).
- **Laddas om medan folk spelar:** [den nya versionen tar över](../../docs/plugins/reloading.md), och det som pluginen har sparat finns kvar.

[Create Onward](https://calcitemc.com/sv/plugins/create), med maskinerna, tågen och konstruktionerna från Create, och [Sunstone](https://calcitemc.com/sv/plugins/sunstone), en levande 3D-karta i webbläsaren, är båda pluginer.

## SDK:n {#the-sdk}

Pluginer som skrivs i Calx använder SDK:n i [`plugins/sdk/`](../../../../../plugins/sdk/). De flesta pluginer behöver tre av dess moduler:

| Modul | Vad den är |
| --- | --- |
| `calcite` | Genererad från schemat: konstanter som `LOG_LEVEL_INFO` och `CAP_FILES`, poster som `PlayerInfo`, en typ per handtagssort som `Player`, och en kontexttyp per omfång vars metoder är funktionerna som det omfånget får anropa. |
| `calcite.attrs` | Attributen: `@plugin`, `@on`, `@command`, `@every`, `@override` och resten. De skriver pluginens exporter och registrerar varje del vid laddningen. |
| `calcite.kit` | Handskrivna hjälpfunktioner som attributen använder och pluginer anropar: `Text`, `Event`, `tell`, `reply`, lagrade poster, uppgifter, meddelanden och asynkron I/O. |

Föremålsmodulerna, som `calcite.items`, `calcite.item_types`, `calcite.item_models` och `calcite.equipment`, redigerar och bygger föremål: se [Inventarier](../../docs/plugins/inventories.md) och [Händelser](../../docs/plugins/events.md). `calcite.abi` har de råa funktionerna som de andra modulerna anropar.

En plugin listar sina delar i en `@plugin`-struct. Varje funktion med attribut blir en del som namnges efter den i UpperCamelCase, så `count` blir `Count`:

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

En del som structen utelämnar körs aldrig. Om inte pluginen namnger den någon annanstans, som den namnger en uppgifts del för att schemalägga den, misslyckas bygget vid dess attribut:

```text
`count` is an `@every` timer that no `@plugin` struct lists, so it never runs: add `count: Count` to the plugin's `@plugin` struct
```

[Din första native Calx-plugin](../../docs/plugins/first-plugin.md) bygger och laddar en.

## Kontexter och omfång {#contexts-and-scopes}

Varje anrop körs i en kontext som värden skapade för det, och varje funktion tar den kontexten först. SDK:n ger en hanterare dess kontext som en av sex typer, och varje typ har bara metoderna som dess omfång får anropa, så ett anrop från fel omfång kompilerar inte.

| Omfång | Kontext | Kör |
| --- | --- | --- |
| region | `RegionCtx` | Händelser, spelarkommandon, meddelanden för en spelare, och uppgifter för en spelare eller chunk, i regionen som äger dem. Vyer av allt i regionen är giltiga tills hanteraren returnerar. |
| global | `GlobalCtx` | Laddningen och urladdningen, `@every`-timers, meddelanden till den globala instansen och konsolkommandon. |
| worldgen | `WorldgenCtx` | En världsgenereringsleverantörs anrop: chunksteg på chunkarbetartrådar, spawnpositionen och strukturuppslag. |
| net | `NetCtx` | En anslutnings nätverkshantering: statusping, inloggningar, konfiguration, råa paket och egna payloads. |
| live | `LiveCtx` | Anropen av en [liveinstans](../../docs/plugins/live-instance.md), på servertråden, för native pluginer med behörigheten `live`. Det som dess `live_*`-funktioner ändrar ändras direkt, var som helst på servern. |
| storage | `StorageCtx` | Anropen till en leverantör av världslagring, på en egen arbetare. Se [Världslagring](../../../../../docs/plugins/STORAGE.md) (på engelska). |

En kontext varar lika länge som sin hanterare. Handtag, som `Player` eller `Task`, kan lagras och skickas mellan regioner; ett handtag vars spelare har lämnat eller vars entitet är borta ger `stale_handle`.

## Fel {#errors}

Ett misslyckat anrop ger ett `AbiError`. Dess `code` är en negativ status och `name()` är statusens namn, som `not_found`. `last_error` ger orsaken i ord, för en loggrad. Alla anrop kan misslyckas med dessa:

| Status | När |
| --- | --- |
| `unsupported` | Värden tillhandahåller inte funktionen eller dess feature. |
| `missing_capability` | Pluginen har inte beviljats behörigheten som funktionen behöver. |
| `wrong_phase` | Funktionen fungerar bara medan pluginen laddas, och laddningen är över. |
| `stale_context` | Kontexten behölls efter sin hanterare. |
| `budget_exceeded` | Pluginen överskred sin tickbudget, eller loggade för mycket i ett anrop. |

Varje guidesida listar statusarna som dess egna anrop ger. Varje status finns i [referensen](../../docs/plugins/api/README.md#statuses).

## Features och behörigheter {#features-and-capabilities}

En feature är något som värden erbjuder, och `has_feature` frågar efter en, som `FEATURE_ASYNC_IO`. En behörighet är något som pluginen får göra, och `has_capability` frågar efter en. En plugin begär sina behörigheter i `plugin.toml`:

```toml
id = "notes"
version = "0.1.0"
api_version = "1.0"
capabilities = ["files", "net_http"]
```

Som standard får en plugin de behörigheter den begär utom `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` och de som står under `deny` i `plugins/capabilities.toml`. Ägaren måste uttryckligen bevilja alla sex behörigheterna även för betrodda pluginer. För dem går `deny` före `grant`.

Med `require-trusted-plugins=true` i `calcite.properties` beviljas bara 9 av de 41 behörigheterna på begäran, som `files`. De andra 32, som `providers`, `console` eller `net_http`, kräver också att operatören beviljar dem i `plugins/capabilities.toml`.

```toml
[plugins.notes]
grant = ["net_http"]
```

I det läget får ett id i `trusted-plugins` dem utan att operatören beviljar dem, utom de som operatören alltid måste bevilja. [Referensen](../../docs/plugins/api/README.md#capabilities) listar vilka som beviljas på begäran, och [Behörigheter och budgetar](../../docs/plugins/capabilities-and-budgets.md) har reglerna. Utan den strikta inställningen loggar servern vid starten vilka av de här behörigheterna som en plugin fick utan att operatören beviljat dem.

## Versioner {#versions}

ABI:t har version 1.193. En plugin som byggts för `calcite_v1` laddas på varje Calcite med ABI-huvudversion 1: servern kontrollerar bara huvudversionen i `api_version`. Pluginbutiken avvisar en WASM-plugin som anropar en funktion som är nyare än dess `api_version`, så ange den version som den nyaste funktionen du använder kom i. Minorversioner lägger bara till funktioner, händelser och leverantörer, och referensen anger vilken version var och en kom i. På en äldre server returnerar en nyare funktion `unsupported`, så en plugin kontrollerar `has_feature` eller `abi_version` innan den förlitar sig på en. Id:n slås upp via namn vid laddningen, kompileras aldrig in, så pluginer fortsätter att fungera över Minecraft-uppdateringar.

Från och med Calcite 1.0 får plugin-API:t bara tillägg, så en plugin som gjorts för 1.0 fortsätter att fungera i alla Calcite 1.x. En plugin som låser en Minecraft-version med `mc_version`, eller protokollnummer med `protocol`, behöver fortfarande en server som passar.

## Status {#status}

Sidorna beskriver ABI 1.193, och värden har alla funktioner och händelser i det. En plugin kan ännu inte ta över [recept eller det som skickas till varje spelare](../../docs/plugins/providers.md#providers). Att göra anspråk på någotdera misslyckas med `unsupported`.

## Sidor {#pages}

1. [Din första native Calx-plugin](../../docs/plugins/first-plugin.md)
2. [Anropa värden](../../docs/plugins/calling-the-host.md)
3. [Händelser](../../docs/plugins/events.md)
4. [Spelare](../../docs/plugins/players.md)
5. [Entiteter](../../docs/plugins/entities.md)
6. [Världar och block](../../docs/plugins/worlds-and-blocks.md)
7. [Inventarier](../../docs/plugins/inventories.md)
8. [Virtuella objekt](../../docs/plugins/virtual-objects.md)
9. [Kommandon och behörigheter](../../docs/plugins/commands-and-permissions.md)
10. [Data och konfiguration](../../docs/plugins/data-and-config.md)
11. [Uppgifter och meddelanden](../../docs/plugins/tasks-and-messages.md)
12. [Tjänster](../../docs/plugins/services.md)
13. [Register](../../docs/plugins/registries.md)
14. [Leverantörer](../../docs/plugins/providers.md)
15. [Världsgenerering](../../docs/plugins/worldgen.md)
16. [Råa paket och moddade klienter](../../docs/plugins/raw-packets.md)
17. [Liveinstanser](../../docs/plugins/live-instance.md)
18. [Asynkron I/O](../../docs/plugins/async-io.md)
19. [Resurspaket](../../docs/plugins/resource-packs.md)
20. [Webbsidor](../../docs/plugins/web-pages.md)
21. [Paketera en native plugin](../../docs/plugins/packaging.md)
22. [Bygga en WASM-plugin](../../docs/plugins/wasm.md)
23. [Omladdning](../../docs/plugins/reloading.md)
24. [Behörigheter och budgetar](../../docs/plugins/capabilities-and-budgets.md)
25. [Testa en plugin](../../docs/plugins/testing.md)
26. [API för pluginbutiken](../../docs/plugins/store-api.md)
27. [Porta en Fabric-modd](../../docs/plugins/porting-fabric.md)
28. [Porta en NeoForge- eller Forge-modd](../../docs/plugins/porting-neoforge.md)
