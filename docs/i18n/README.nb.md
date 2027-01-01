<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/logo/calcite-banner-dark.png">
    <img alt="Calcite" src="../../assets/logo/calcite-banner.png" width="100%">
  </picture>
</p>

Calcite er en server for Minecraft: Java Edition 26.4.1 med full vanilla-paritet, skrevet fra bunnen av i [Calx](https://calxlang.com). Spillerne kobler til med det vanlige spillet, og serveren spilles som Mojangs egen server mens den leser og skriver de samme verdenene, datapackene og `server.properties`.

[Last ned](https://calcitemc.com/nb/download) · [Dokumentasjon](https://calcitemc.com/nb/docs) · [Plugins](https://calcitemc.com/nb/plugins) · [Statistikk](https://calcitemc.com/nb/github) · [Discord](https://calcitemc.com/discord)

[English](../../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Español](README.es.md) · [Português](README.pt-BR.md) · Norsk · [Svenska](README.sv.md) · [Deutsch](README.de.md) · [Polski](README.pl.md) · [Русский](README.ru.md)

## Funksjoner

- **Survival:** mobs, kamp, redstone, jordbruk, handel, enchanting, raids, Nether, Enden og bossene, som i vanilla.
- **Verdener:** samme terreng som i vanilla fra samme seed. En verden kan [flyttes fra vanilla til Calcite og tilbake igjen](https://calcitemc.com/nb/docs/vanilla#moving-a-world). Ta sikkerhetskopi først.
- **Kommandoer og datapacks:** kommandoene fra vanilla, og datapacks med funksjoner, oppskrifter, loot tables og verdensgenerering.
- **Kontoer og chat:** online-modus med Mojang-kontoer, signert chat og Velocity-proxyer.
- **Omstart:** spillerne er fortsatt tilkoblet mens serveren starter på nytt eller bytter til en ny versjon, på Linux og macOS.
- **Krasj:** serveren starter seg selv igjen, og spillerne er tilbake i verdenen [omtrent ett sekund senere](https://calcitemc.com/nb/docs/hosting#what-a-crash-costs-a-player) uten å koble til på nytt, på Linux og macOS.
- **Plugins:** native plugins (som kjører direkte på maskinen) og WebAssembly-plugins i sandbox, gjennom Calcites eget API. De kan legge til blokker, items og verdener, og [bytte ut terreng, mob-AI, kamp og mer](nb/docs/plugins/providers.md). De kan lastes inn på nytt mens serveren kjører, og en plugin laget for Calcite 1.0 fortsetter å virke i alle 1.x-versjoner.
- **Drift:** versjoner for Windows, Linux og macOS, et Docker-image, egg for Pterodactyl og Pelican, forhåndsgenerering av chunker og en profiler.

## Begrensninger

- **Én tråd kjører ticken for alle entitetene**, som i vanilla. Generering, lysberegning, lasting og lagring av chunker, og koding og komprimering av pakker, skjer på andre tråder. Med minst tre prosessorer gjelder det også naturlig spawning, tilfeldige tick, regn og snø når spillerne er langt fra hverandre. Med [`parallel-regions=false`](https://calcitemc.com/nb/docs/configuration#multithreading) kjører også dette på én tråd.
- **Plugins og mods for andre servere virker ikke på Calcite som de er.** Det gjelder blant annet plugins for Bukkit, Spigot og Paper, og mods for Fabric, Forge og NeoForge. Et [verktøy som gjør om](../../tools/jar2calcite.calx) plugins for Bukkit og Paper er under arbeid. Få plugins virker med det ennå, og med `--inspect` sier det hva en plugin mangler.
- **På Windows** må alle spillerne koble til på nytt når serveren starter på nytt, og krasjer den, er den nede til du starter den igjen.

## Kjør en server

Én kommando laster ned den nyeste nightlyen, kontrollerer den og setter den opp med noen få spørsmål på engelsk, også det om Minecrafts EULA.

På Windows, i PowerShell:

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

På Linux:

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

Installasjonsprogrammet bruker nightlyer hvis du ikke velger stabile utgivelser. En nightly bygges hver natt av de nyeste endringene. En stabil utgivelse er for deg som heller vil ha en versjon som bare har fått feilrettinger en stund, enn de nyeste funksjonene. Installer den med den første av disse kommandoene på Windows eller den andre på Linux:

```powershell
irm https://calcitemc.com/install-stable.ps1 | iex
```

```sh
curl -fsSL https://calcitemc.com/install-stable.sh | sh
```

Du kan [bytte mellom de to](https://calcitemc.com/nb/docs/start#nightlies-and-stable-releases) senere.

[Minecraft-server for venner](nb/docs/guide/friends.md) forklarer hvordan andre kobler til. Stegene under gjør det samme for hånd.

`eula=true` i disse kommandoene betyr at du godtar [Minecrafts EULA](https://aka.ms/MinecraftEULA) (lisensavtalen).

**Linux og macOS**

```sh
curl -fsSL https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz | tar -xz
cd calcite
echo "eula=true" > eula.txt
./calcite
```

På Linux med ARM64 heter filen `calcite-linux-arm64.tar.gz`, og på en Mac med Apple Silicon `calcite-macos-arm64.tar.gz`. Et minimalt Linux-system kan mangle [libcurl og CA-sertifikater](https://calcitemc.com/nb/docs/start#download-a-nightly), som du da må installere først.

**Windows** (PowerShell)

```powershell
curl.exe -LO https://calcitemc.com/download/archive/calcite-windows-x64.zip
Expand-Archive calcite-windows-x64.zip .
cd calcite
Set-Content eula.txt "eula=true"
.\start.cmd
```

**Docker**

```sh
docker run -d -it --name calcite -p 25565:25565 \
  -v calcite-data:/data -e EULA=true --stop-timeout 60 \
  ghcr.io/ellipog/calcite:nightly
```

Disse kommandoene henter den nyeste nightlyen. Vil du ha den nyeste stabile utgivelsen, laster du ned fra `https://calcitemc.com/download/archive/release/` i stedet for `https://calcitemc.com/download/archive/`, eller bruker Docker-imaget `ghcr.io/ellipog/calcite:latest`.

Første gang laster serveren ned noen få megabyte med spilldata fra Mojang og lager en ny verden. Når den er klar, skriver den dette, og du kan koble til på `localhost`:

```text
   calcite   Minecraft 26.4.1 · klar på 1567.1 ms

  ›  Adresse    localhost:25565
  ›  Kontoer    sjekket med Mojang
  ›  Verden     Default, 10 synlige chunker, 10 simulerte
  ›  Spillere   opptil 20
```

På [nedlastingssiden](https://calcitemc.com/nb/download) finner du alle versjonene, også en for prosessorer uten AVX2, og du kan få innstillinger, hviteliste og operatører lagt inn i arkivet. [Kom i gang](nb/docs/guide/start.md) forklarer hvert steg, og hvordan du bygger Calcite fra kildekoden.

Én gang i timen sier serveren fra til calcitemc.com at den kjører, med [en tilfeldig ID og ingenting annet](https://calcitemc.com/nb/docs/configuration#heartbeat). Det slår du av med `heartbeat=false` i `calcite.properties`.

## Benchmarks

<p>
  <picture>
    <source media="(min-width: 700px) and (prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-dark.png">
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-phone-dark.png">
    <source media="(max-width: 699px)" srcset="../../assets/readme/worldgen-phone.png">
    <img alt="Stolpediagram over chunker med vanilla-terreng generert i sekundet på 32 tråder. Tallene står i tabellen under." src="../../assets/readme/worldgen.png" width="100%">
  </picture>
</p>

Chunker med vanilla-terreng generert i sekundet, etter antall tråder:

<!-- worldgen: written by `bun run readme` in site/ from bench/results -->

| Server | 1 tråd | 8 tråder | 32 tråder |
| --- | ---: | ---: | ---: |
| **Calcite** | **599** | **3 721** | **5 539** |
| Pumpkin | 129 | 519 | 1 346 |
| C2ME | 83 | 665 | 1 265 |
| Paper | 90 | 668 | 797 |
| Vanilla | 63 | 230 | 253 |

<!-- /worldgen -->

Målt på en i9-13900K med Linux, medianen av 3 runder. Calcite kjørte Minecraft 26.4.1, Pumpkin 26.4 og de andre 26.3. På 1 og 8 tråder er hele Pumpkin-prosessen begrenset til så mange tråder, mens det for de andre bare gjelder trådene som genererer.

Mer fra samme maskin:

| Måling | Resultat |
| --- | --- |
| Mojangs klient kommer inn i en ny verden med render distance 32 (Minecraft 26.4) | Den har alle 3 725 chunkene etter 3,2 s |
| Den klienten flyr 269 blokker i sekundet, 25 ganger så fort som vanlig | Den har 98,4 % av chunkene i synsfeltet i snitt, og aldri under 93,6 % |
| Minnet til serveren uten noen pålogget, med den spilleren stående stille, og på det meste mens den flyr | 176 MiB, 791 MiB og 1 365 MiB |
| Lysberegning av terreng, mot lysmotoren i vanilla (Minecraft 26.4.1) | 4,6 ganger så fort, med det samme lyset |

Hvor lang tid en tick tar, er ikke sammenlignet med andre servere ennå. [Siden om benchmarks](../../bench/README.md) har alle resultatene og hvordan du kjører hver av dem.

## Plugins

En plugin skrives i Calx, og den samme kildekoden kan bygges som et native bibliotek eller som en WebAssembly-modul som kjører i sandbox. Denne endrer meldingen når en spiller kommer inn:

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    let message = try Text.plain("{name} is here").component(ctx)
    try ctx.event_set_field(String("message"), message)
}
```

Begynn med [din første plugin](nb/docs/plugins/first-plugin.md), eller les [eksempelpluginene](nb/plugins/samples/README.md).

## Slik sjekkes det mot vanilla

[Orakelriggen](../../rig/README.md) gir vanilla og Calcite det samme å jobbe med og sammenligner det som kommer ut, bit for bit: terreng, lys, pakker, mobs, redstone, væsker, kamp, items, datapacks og kommandoer på tvers av over tusen spilløkter og testsuiter. Hver pull request kjører de delene den kan påvirke.

Calcite har full vanilla-paritet overalt der en spiller, en farm eller en datapack kan merke forskjell. Ingen av de bevisste forskjellene endrer redstone, kamp eller mob-AI; hvert sted der Calcite er annerledes med vilje, som rettede feil og exploits, står [på en liste](../../rig/differences/README.md), og alt annet er en feil.

## Dokumentasjon

**Kjør en server:** [Kom i gang](nb/docs/guide/start.md) · [Minecraft-server for venner](nb/docs/guide/friends.md) · [Flytt fra vanilla eller Paper](nb/docs/guide/vanilla.md) · [Innstillinger](nb/docs/guide/configuration.md) · [Minecraft-server i Docker](nb/docs/guide/docker.md) · [Egg for Pterodactyl og Pelican](nb/docs/guide/pterodactyl.md) · [Omstart, krasj og drift](nb/docs/hosting.md) · [Slik fikser du lag på serveren](nb/docs/guide/lag.md) · [Profilering av lag på serveren](nb/docs/guide/profiling.md) · [Slik forhåndsgenererer du chunker](nb/docs/pregen.md) · [Bak en proxy](nb/docs/guide/proxies.md) · [Konsollen](nb/docs/guide/console.md) · [Opptak og avspilling](nb/docs/guide/recording.md) · [Kart over verdener og generatorer](nb/docs/guide/maps.md)

**Skriv plugins:** [Din første plugin](nb/docs/plugins/first-plugin.md) · [Plugin-API-et, med alle guidene](nb/plugins/api/HOST_API.md) · [API-referanse](nb/docs/plugins/api/README.md) · [Pakking](nb/docs/plugins/packaging.md) · [WebAssembly](nb/docs/plugins/wasm.md) · [Testing](nb/docs/plugins/testing.md) · [Eksempler](nb/plugins/samples/README.md)

**Jobb med Calcite** (på engelsk): [Bidra](../../CONTRIBUTING.md) · [Kildekode](../../src/README.md) · [Orakelriggen](../../rig/README.md) · [Benchmarks](../../bench/README.md) · [Datagenerator](../../oracle/datagen/README.md) · [Nettsiden](../../site/README.md) · [Byggeplan](../PLAN.md) · [Beslutningslogg](../decisions.md)

## Hjelp og bidrag

Meld fra om feil og ønsker i [GitHub Issues](https://github.com/ellipog/calcite/issues), og still spørsmål på [Discord](https://calcitemc.com/discord). [CONTRIBUTING](../../CONTRIBUTING.md) forklarer hvordan du sender inn en endring. Numre som CAL-163 og CLX-580 i dokumentasjonen og commitene er interne oppgavenumre.

## Lisens

Calcite er åpen kildekode under [MIT-lisensen](../../LICENSE), og [NOTICE](../../NOTICE) lister opp det som har andre lisenser. En plugin kan ha hvilken lisens som helst.

Calcite inneholder ingen kode eller ressurser fra Mojang. Serveren leser dataene til vanilla fra Mojangs klient-jar, enten fra spillet hvis det er installert, eller ved å laste ned bare den delen av jar-filen.

Ikke et offisielt Minecraft-produkt. Ikke godkjent av eller tilknyttet Mojang eller Microsoft.
