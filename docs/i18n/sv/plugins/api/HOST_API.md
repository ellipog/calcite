---
title: Pluginers värd-API
description: Hur en plugin anropar Calcite genom calcite_v1, SDK:n ovanpå det, och guidesidorna per område.
---

# Pluginers värd-API

En Calcite-plugin är ett native Calx-bibliotek eller en WebAssembly-modul. Båda anropar servern genom ett platt ABI, `calcite_v1`, definierat i [`plugins/api/v1/calcite_v1.toml`](../../../../../plugins/api/v1/calcite_v1.toml). [Referensen](../../docs/plugins/api/README.md) genereras från den filen och listar varje funktion, händelse, leverantör, status och layout. De här sidorna förklarar hur man använder dem.

## SDK:n {#the-sdk}

Pluginer som skrivs i Calx använder SDK:n i [`plugins/sdk/`](../../../../../plugins/sdk/), som har tre moduler:

| Modul | Vad den är |
| --- | --- |
| `calcite` | Genererad från schemat: konstanter som `LOG_LEVEL_INFO` och `CAP_FILES`, poster som `PlayerInfo`, en typ per handtagssort som `Player`, och en kontexttyp per omfång vars metoder är funktionerna som det omfånget får anropa. |
| `calcite.attrs` | Attributen: `@plugin`, `@on`, `@command`, `@every`, `@override` och resten. De skriver pluginens exporter och registrerar varje del vid laddningen. |
| `calcite.kit` | Handskrivna hjälpfunktioner som attributen använder och pluginer anropar: `Text`, `Event`, `tell`, `reply`, lagrade poster, uppgifter, meddelanden och asynkron I/O. |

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

Varje anrop körs i en kontext som värden skapade för det, och varje funktion tar den kontexten först. SDK:n ger en hanterare dess kontext som en av fyra typer, och varje typ har bara metoderna som dess omfång får anropa, så ett anrop från fel omfång kompilerar inte.

| Omfång | Kontext | Kör |
| --- | --- | --- |
| region | `RegionCtx` | Händelser, spelarkommandon, och uppgifter och meddelanden för en spelare, entitet eller chunk, i regionen som äger dem. Vyer av allt i regionen är giltiga tills hanteraren returnerar. |
| global | `GlobalCtx` | Laddningen och urladdningen, `@every`-timers, meddelanden till den globala instansen och konsolkommandon. |
| worldgen | `WorldgenCtx` | En världsgenereringsleverantörs chunksteg, på chunkarbetartrådar. |
| net | `NetCtx` | Anslutningar utanför spelet: statusping, inloggningar, konfiguration och råa paket. |

En kontext varar lika länge som sin hanterare. Handtag, som `Player` eller `Task`, kan lagras och skickas mellan regioner; ett handtag vars spelare har lämnat eller vars entitet är borta ger `stale_handle`.

## Fel {#errors}

Ett misslyckat anrop ger ett `AbiError`. Dess `code` är en negativ status och `name()` är statusens namn, som `not_found`. `last_error` ger orsaken i ord, för en loggrad. Alla anrop kan misslyckas med dessa:

| Status | När |
| --- | --- |
| `unsupported` | Värden tillhandahåller inte funktionen eller dess feature. |
| `missing_capability` | Pluginen fick inte behörigheten som funktionen behöver. |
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

Av de 21 behörigheterna beviljas 9 på begäran, som `files`. De andra 12, som `providers`, `console` eller `net_http`, kräver också att operatören beviljar dem i `plugins/capabilities.toml`:

```toml
[plugins.notes]
grant = ["net_http"]
```

[Referensen](../../docs/plugins/api/README.md#capabilities) listar vilka som är vilka.

## Versioner {#versions}

En plugin som byggts för `calcite_v1` laddas på varje Calcite med ABI-huvudversion 1. Minorversioner lägger bara till funktioner, händelser och leverantörer, så en plugin kontrollerar `has_feature` innan den förlitar sig på något nyare än sitt eget bygge. Id:n slås upp via namn vid laddningen, kompileras aldrig in, så pluginer fortsätter att fungera över Minecraft-uppdateringar.

## Status {#status}

Sidorna beskriver det nuvarande schemat 1.0, som fortfarande kan få tillägg innan 1.0 släpps. Värden implementerar inte varje funktion och utlöser inte varje händelse ännu. En funktion som den inte implementerar returnerar `unsupported`, och varje sida anger på en rad vilka av dess anrop, händelser och leverantörer som inte fungerar ännu.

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
17. [Asynkron I/O](../../docs/plugins/async-io.md)
18. [Resurspaket](../../docs/plugins/resource-packs.md)
19. [Paketera en native plugin](../../docs/plugins/packaging.md)
20. [Bygga en WASM-plugin](../../docs/plugins/wasm.md)
21. [Omladdning](../../docs/plugins/reloading.md)
22. [Behörigheter och budgetar](../../docs/plugins/capabilities-and-budgets.md)
23. [Testa en plugin](../../docs/plugins/testing.md)
