---
title: Data og konfigurasjon
description: Lagre data for en spiller, entitet, chunk, verden eller plugin med @save og @session, og les pluginens config.toml med @config.
---

# Data og konfigurasjon

Hosten tar vare på pluginens data som NBT-poster knyttet til en spiller, en entitet, en chunk, en verden eller pluginens globale instans. Posten følger eieren mellom regioner. Varige poster lagres ved siden av verdenen når den lagres. En native plugin beholder ingen egen tilstand mellom kall, unntatt i en [live-instans](live-instance.md), så alt den må huske, hører hjemme her. Innstillingene ligger i `plugins/<id>/config.toml`. Hosten leser filen, og pluginen fyller inn standardverdiene.

## Eksempel {#example}

Hver spiller får en hilsen med antall ganger de har logget inn. Hilsenen hentes fra konfigurasjonen.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{Owner, config, on, plugin, save}
import calcite.kit.{Event, Text, tell}

@plugin(id: "visits", name: "Visits", version: "0.1.0")
pub struct Visits {
    config: Config
    tally: Tally
    join: Join
}

@config
pub struct Config {
    /// Shown before the number of visits.
    pub greeting: String = "Welcome back"
}

@save(per: Owner.Player)
pub struct Tally {
    pub visits: i64 = 0
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    var tally = try Tally.of(ctx, player)
    tally.visits += 1
    try tally.put(ctx, player)
    let cfg = try Config.get(ctx)
    try tell(ctx, player, Text.plain("{cfg.greeting}, visit {tally.visits}"))
}
```

Pluginen ber om `events` og `persistence` i `plugin.toml`. Begge gis på forespørsel. Første gang skriver hosten `plugins/visits/config.toml` med standardverdien.

```toml
# Shown before the number of visits.
greeting = "Welcome back"
```

## Eiere og levetid {#owners-and-lifetimes}

En post identifiseres av eier, levetid og navn. Eieren angis med en `DataOwner` og en nøkkel.

| Eier | Nøkkel | Knyttet til |
| --- | --- | --- |
| `global` | 0 | Pluginen. |
| `player` | Spillerhandle | Spillerens UUID. Posten er der igjen neste gang spilleren logger inn. |
| `entity` | Entitetshandle | Entitetens UUID. |
| `chunk` | Chunkhandle | Verdenen og posisjonen til chunken. Posten følger chunken når regioner deles eller slås sammen. |
| `world` | Verdenshandle | Navnet på verdenen. |

En `entity`-nøkkel er handlet til en entitet i en hvilken som helst verden, eller til en som det samme kallet nettopp har spawnet. Entiteten til en spiller regnes som spilleren, og en del av en enderdrage som dragen. De varige postene til en entitet fjernes når den er borte for godt, altså drept, despawnet eller forkastet, enten pluginen er lastet inn da eller ikke. Hvis verdenen avviser en entitet som et kall har spawnet, fjernes de varige postene etter 30 sekunder. De blir værende når den lastes ut sammen med chunken sin eller bytter dimensjon. En papegøye som setter seg på skulderen til en spiller, forkastes, så postene fjernes. En chunknøkkel er et handle fra [`chunk_at`](worlds-and-blocks.md#chunks) eller en chunkhendelse.

Levetiden angis med `Lifetime`.

| Levetid | Varighet |
| --- | --- |
| `saved` | Til posten fjernes. Skrives ved siden av verdenen ved hver autolagring og når serveren stopper. Posten føres også i rescue-journalen, så den alltid følger verdenen ved et krasj. |
| `session` | I minnet til eieren forsvinner (en spiller logger ut, en entitet er borte eller lastes ut, eller en chunk eller verden lastes ut) eller serveren stopper. Posten blir med gjennom en hot restart. En post for en entitet eller chunk som ikke er lastet inn da, fjernes etter 30 sekunder hvis entiteten eller chunken fortsatt ikke er lastet inn. |

Varige poster ligger i `plugins-data/<id>/` ved siden av verdensmappen, aldri inni den. Dermed forblir filene til verdenen slik vanilla skriver dem.

## Når endringene blir synlige {#when-writes-are-seen}

Et kall kan lese det det selv skriver, med en gang. Senere kall i samme region ser endringene ut ticken. Bare i to tilfeller ser andre regioner dem før barrieren. En øktpost som skrives i et kall for spilleren den tilhører, følger spillerens handle. Spillerens varige poster følger spilleren fra én kommando til den neste. Ved barrieren på slutten av ticken trer endringene i kraft i stigende regionrekkefølge. Da ser alle regioner og den globale instansen dem. I dag kjører serveren verdenen som én region. Endringer fra den globale instansen trer i kraft når kallet returnerer. Hvis kallet gir feil, forkastes endringene.

## Poster med @save og @session {#records-with-save-and-session}

Med `@save(per: Owner.Player)` på en struktur får du én varig post per eier. `@session` gir en øktpost. `per` kan være `Owner.Global`, `Owner.Player`, `Owner.Entity`, `Owner.Chunk` eller `Owner.World`. Hvert felt trenger en standardverdi fordi en post som ikke finnes ennå, leses som en tom post.

Strukturen får tre metoder. For `Owner.Global` utelates eierparameteren.

| Metode | Hva den gjør |
| --- | --- |
| `of(ctx, owner)` | Henter posten eller en tom post hvis den mangler. |
| `put(ctx, owner)` | Lagrer posten. |
| `clear(ctx, owner)` | Fjerner posten. |

Metodene pakker inn SDK-funksjonene `load`, `save` og `forget`. De tar en hvilken som helst type som implementerer `Stored`, og en `Per`, for eksempel `load<RegionCtx, Tally>(ctx, Per.Player(player))`. Navnet på posten er typenavnet. Endrer du navnet på strukturen, får du en ny post.

Øk `version` når feltene endres, for eksempel `@save(per: Owner.Player, version: 2, migrator: "upgrade")`. Før en eldre post leses, sendes den til `@migrate`-funksjonen `upgrade(from: i32, m: mut LinkedMap<String, Tag>) ! String`. Med `@was("old")` kan et felt som har fått nytt navn, fortsatt lese det gamle. En post med nyere versjon enn pluginen kan ikke leses. `of` logger årsaken og gir feilen `bad_layout`.

## Datakall {#data-calls}

Disse virker i en region og i den globale instansen og krever `persistence`.

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `data_read(owner, key, lifetime, name)` | Henter posten som en NBT-compound eller en tom bytesekvens hvis den mangler. | `bad_argument` for ukjent eier eller en `global`-nøkkel som ikke er 0. `bad_handle` for feil type handle for eieren. `stale_handle` for en spiller, entitet, chunk eller verden serveren ikke kjenner. |
| `data_write(owner, key, lifetime, name, nbt)` | Lagrer posten. | Som `data_read`, i tillegg `bad_argument` for tomt navn, navn over 256 byte, post over 1 MiB eller ukjent levetid. `bad_layout` hvis `nbt` ikke er én NBT-compound, hvis en ny skriving gir en nøkkel eller streng over 65 535 byte eller en post over 1 MiB, eller hvis en varig post er nøstet for dypt til å lagres. `io_error` hvis eierens lagringsfil finnes, men ikke kan leses. |
| `data_remove(owner, key, lifetime, name)` | Fjerner posten. | Som `data_read`, i tillegg `bad_argument` for ukjent levetid. `io_error` som for `data_write`. I den globale instansen gis `not_found` hvis posten mangler. I en region lykkes det å fjerne en post som mangler. |

`player_data_read(uuid, name)` og `player_data_write(uuid, name, nbt)` leser og skriver de varige postene til en spiller etter UUID, også mens spilleren er frakoblet, men bare fra den globale instansen. Det er de samme postene du får med `Owner.Player` og `saved`, og kallene gir de samme feilene som `data_read` og `data_write`. En manglende post gir en tom bytesekvens. Skriver du data for en spiller som aldri har logget inn, opprettes verken profil eller økt. Øktposter krever at spilleren er pålogget.

## Konfigurasjon {#config}

Sett `@config` på en struktur der feltene er innstillingene til pluginen, hver med sin standardverdi. Feltets `///`-kommentar skrives over nøkkelen. Feltene kan være `bool`, heltall, `f32`, `f64`, `String`, `List<String>` og `List<i64>`. Felt merket `@derived` utelates fra filen og settes av strukturens egen `derive(mut self)` etter at de andre feltene er lest.

Ved innlasting kaller strukturen `write_default_config`. Første gang skrives standardverdiene til `plugins/<id>/config.toml`. Senere legges manglende nøkler til uten å endre operatørens verdier og kommentarer. `Config.get(ctx)` gir konfigurasjonen for denne ticken. Manglende nøkler får standardverdiene sine. Hvis en verdi i filen har feil type, logger `get` årsaken og returnerer alle standardverdiene. En struktur som implementerer `Configured`, kan i stedet leses med SDK-ets `config<C, T>(ctx)`.

Hosten leser filen ved innlasting og på nytt når en [omlasting under drift](reloading.md) laster den nye versjonen. Den kan klargjøre en omlasting av bare filen. Den trer i kraft ved barrieren, slik at alle regioner og den globale instansen ser samme konfigurasjon gjennom hele ticken. Foreløpig kan ikke serveren starte en slik omlasting. Ellers trer endringer i filen i kraft ved neste omstart.

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `config_read()` | Henter teksten i `config.toml` for denne ticken. Regional eller global instans. | |
| `config_write_default(toml)` | Skriver `toml` som konfigurasjon hvis filen ikke finnes, ellers legges manglende nøkler til. Filen skrives når innlastingen lykkes. Kalles av `@config`. Bare i den globale instansen ved innlasting. | `bad_argument` hvis `toml` ikke er TOML. `io_error` hvis den eksisterende filen ikke kan leses. Skrivefeil logges. `wrong_phase` etter innlasting. |

Plugindata lagres separat fra chunkene i verdenen. En plugin kan også lagre chunkene i verdener som er laget med `world_create`. Se [å opprette verdener](worlds-and-blocks.md#storage) og [kontrakten for lagring av verdener](../../../../../docs/plugins/STORAGE.md).

Se referansen for [data](../../../../../docs/plugins/api/data.md) og [konfigurasjon](../../../../../docs/plugins/api/config.md).
