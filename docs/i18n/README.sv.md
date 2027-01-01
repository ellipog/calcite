<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/logo/calcite-banner-dark.png">
    <img alt="Calcite" src="../../assets/logo/calcite-banner.png" width="100%">
  </picture>
</p>

Calcite är en server för Minecraft: Java Edition 26.4.1 med full vanilla-paritet, skriven från grunden i [Calx](https://calxlang.com). Spelarna ansluter med det vanliga spelet, och servern spelas som Mojangs egen server samtidigt som den läser och skriver samma världar, datapaket och `server.properties`.

[Ladda ner](https://calcitemc.com/sv/download) · [Dokumentation](https://calcitemc.com/sv/docs) · [Pluginbutik](https://calcitemc.com/sv/plugins) · [Statistik](https://calcitemc.com/sv/github) · [Discord](https://calcitemc.com/discord)

[English](../../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Español](README.es.md) · [Português](README.pt-BR.md) · [Norsk](README.nb.md) · Svenska · [Deutsch](README.de.md) · [Polski](README.pl.md) · [Русский](README.ru.md)

## Funktioner

- **Överlevnad:** mobbar, strid, redstone, odling, handel, förtrollning, räder, Nether, End och bossarna, som i vanilla.
- **Världar:** samma terräng som i vanilla från samma seed. En värld kan [flyttas från vanilla till Calcite och tillbaka](https://calcitemc.com/sv/docs/vanilla#moving-a-world). Säkerhetskopiera den först.
- **Kommandon och datapaket:** vanillas kommandon, och datapaket med funktioner, recept, loot tables och världsgenerering.
- **Konton och chatt:** onlineläge med Mojang-konton, signerad chatt och Velocity-proxyer.
- **Omstarter:** spelarna är kvar medan servern startar om eller byter till en ny version, på Linux och macOS.
- **Krascher:** servern startar sig själv igen, och spelarna är tillbaka i världen [ungefär en sekund senare](https://calcitemc.com/sv/docs/hosting#what-a-crash-costs-a-player) utan att ansluta på nytt, på Linux och macOS.
- **Pluginer:** native pluginer (som körs direkt på datorn) och WebAssembly-pluginer i sandlåda, genom Calcites eget API. De kan lägga till block, föremål och världar, och [byta ut terräng, mobb-AI, strid och mer](sv/docs/plugins/providers.md). De kan laddas om medan servern körs, och en plugin som gjorts för Calcite 1.0 fortsätter att fungera i alla 1.x-versioner.
- **Drift:** versioner för Windows, Linux och macOS, en Docker-avbildning, ägg för Pterodactyl och Pelican, förgenerering av chunkar och en profilerare.

## Begränsningar

- **En enda tråd kör alla entiteters tick**, som i vanilla. Chunkar genereras, ljussätts, laddas och sparas på andra trådar, och paket kodas och komprimeras också där. Med minst tre processorer gäller det även naturlig spawning, slumpmässiga tick, regn och snö när spelarna är långt ifrån varandra. Med [`parallel-regions=false`](https://calcitemc.com/sv/docs/configuration#multithreading) körs även det på en enda tråd.
- **Pluginer och moddar för andra servrar fungerar inte på Calcite som de är.** Det gäller bland annat pluginer för Bukkit, Spigot och Paper, och moddar för Fabric, Forge och NeoForge. Ett [verktyg som gör om](../../tools/jar2calcite.calx) pluginer för Bukkit och Paper är på väg. Få pluginer fungerar med det än, och med `--inspect` säger det vad en plugin saknar.
- **På Windows** måste alla spelare ansluta på nytt efter en omstart, och en server som kraschar ligger nere tills du startar den igen.

## Kör en server

Ett kommando laddar ner den senaste nightlyn, kontrollerar den och ställer in den med några frågor på engelska, även den om Minecrafts EULA.

På Windows, i PowerShell:

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

På Linux:

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

Installationsprogrammet använder nightlyer om du inte väljer stabila versioner. En nightly byggs varje natt av de senaste ändringarna. En stabil version är för dig som hellre vill ha en version som bara har fått rättningar ett tag än de senaste funktionerna. Installera den med det första av de här kommandona på Windows eller det andra på Linux:

```powershell
irm https://calcitemc.com/install-stable.ps1 | iex
```

```sh
curl -fsSL https://calcitemc.com/install-stable.sh | sh
```

Du kan [byta mellan de två](https://calcitemc.com/sv/docs/start#nightlies-and-stable-releases) senare.

[Minecraft-server för vänner](sv/docs/guide/friends.md) förklarar hur andra ansluter. Stegen nedan gör samma sak för hand.

`eula=true` i de här kommandona betyder att du godkänner [Minecrafts EULA](https://aka.ms/MinecraftEULA).

**Linux och macOS**

```sh
curl -fsSL https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz | tar -xz
cd calcite
echo "eula=true" > eula.txt
./calcite
```

På Linux med ARM64 heter filen `calcite-linux-arm64.tar.gz`, och på en Mac med Apple Silicon `calcite-macos-arm64.tar.gz`. Ett minimalt Linux-system kan sakna [libcurl och CA-certifikat](https://calcitemc.com/sv/docs/start#download-a-nightly), som du i så fall måste installera först.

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

De här kommandona hämtar den senaste nightlyn. Vill du ha den senaste stabila versionen laddar du ner från `https://calcitemc.com/download/archive/release/` i stället för `https://calcitemc.com/download/archive/`, eller använder Docker-avbildningen `ghcr.io/ellipog/calcite:latest`.

Vid första starten laddar servern ner några megabyte speldata från Mojang och skapar en ny värld. När den är klar skriver den det här, och du kan ansluta på `localhost`:

```text
   calcite   Minecraft 26.4.1 · redo på 1567.1 ms

  ›  Adress     localhost:25565
  ›  Konton     kontrollerade mot Mojang
  ›  Värld      Default, 10 synliga chunkar, 10 simulerade
  ›  Spelare    upp till 20
```

[Nedladdningssidan](https://calcitemc.com/sv/download) har alla versioner, även en för processorer utan AVX2, och kan lägga in dina inställningar, din vitlista och dina operatörer i arkivet. [Kom igång](sv/docs/guide/start.md) förklarar varje steg, och hur du bygger Calcite från källkoden.

En gång i timmen talar servern om för calcitemc.com att den körs, med [ett slumpat id och inget annat](https://calcitemc.com/sv/docs/configuration#heartbeat). Det stänger du av med `heartbeat=false` i `calcite.properties`.

## Benchmarks

<p>
  <picture>
    <source media="(min-width: 700px) and (prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-dark.png">
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-phone-dark.png">
    <source media="(max-width: 699px)" srcset="../../assets/readme/worldgen-phone.png">
    <img alt="Stapeldiagram över chunkar med vanillas terräng genererade per sekund på 32 trådar. Siffrorna finns i tabellen nedanför." src="../../assets/readme/worldgen.png" width="100%">
  </picture>
</p>

Chunkar med vanillas terräng genererade per sekund, efter antal trådar:

<!-- worldgen: written by `bun run readme` in site/ from bench/results -->

| Server | 1 tråd | 8 trådar | 32 trådar |
| --- | ---: | ---: | ---: |
| **Calcite** | **599** | **3 721** | **5 539** |
| Pumpkin | 129 | 519 | 1 346 |
| C2ME | 83 | 665 | 1 265 |
| Paper | 90 | 668 | 797 |
| Vanilla | 63 | 230 | 253 |

<!-- /worldgen -->

Uppmätt på en i9-13900K med Linux, medianen av 3 omgångar. Calcite körde Minecraft 26.4.1, Pumpkin 26.4 och de andra 26.3. På 1 och 8 trådar är hela Pumpkins process begränsad till så många trådar, medan det för de andra bara gäller trådarna som genererar.

Mer från samma dator:

| Mätning | Resultat |
| --- | --- |
| Mojangs klient ansluter till en ny värld med renderingsavstånd 32 (Minecraft 26.4) | Den har alla 3 725 chunkar efter 3,2 s |
| Den klienten flyger 269 block per sekund, 25 gånger så snabbt som vanligt | Den har i snitt 98,4 % av chunkarna i synfältet, och aldrig under 93,6 % |
| Serverns minne utan någon inloggad, med den spelaren stående still, och som mest medan den flyger | 176 MiB, 791 MiB och 1 365 MiB |
| Ljusberäkning av terräng, mot vanillas ljusmotor (Minecraft 26.4.1) | 4,6 gånger så snabbt, med samma ljus |

Hur lång tid en tick tar har inte jämförts med andra servrar än. [Sidan om benchmarks](../../bench/README.md) har alla resultat och hur du kör var och en.

## Pluginer

En plugin skrivs i Calx, och samma källkod kan byggas som ett native bibliotek eller som en WebAssembly-modul som körs i en sandlåda. Den här ändrar meddelandet när en spelare ansluter:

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

Börja med [din första plugin](sv/docs/plugins/first-plugin.md), eller läs [exempelpluginerna](sv/plugins/samples/README.md).

## Så kontrolleras det mot vanilla

[Orakelriggen](../../rig/README.md) ger vanilla och Calcite samma indata och jämför det som kommer ut, bit för bit: terräng, ljus, paket, mobbar, redstone, vätskor, strid, föremål, datapaket och kommandon i över tusen spelsessioner och testsviter. Varje pull request kör de delar den kan påverka.

Calcite har full vanilla-paritet överallt där en spelare, en farm eller ett datapaket kan märka skillnad. Ingen av de avsiktliga skillnaderna ändrar redstone, strid eller mobbarnas AI; varje ställe där Calcite skiljer sig med flit, som rättade buggar och exploits, står [på en lista](../../rig/differences/README.md), och allt annat är en bugg.

## Dokumentation

**Kör en server:** [Kom igång](sv/docs/guide/start.md) · [Minecraft-server för vänner](sv/docs/guide/friends.md) · [Flytta från vanilla eller Paper](sv/docs/guide/vanilla.md) · [Inställningar](sv/docs/guide/configuration.md) · [Minecraft-server i Docker](sv/docs/guide/docker.md) · [Ägg för Pterodactyl och Pelican](sv/docs/guide/pterodactyl.md) · [Omstarter, krascher och drift](sv/docs/hosting.md) · [Så fixar du lagg på servern](sv/docs/guide/lag.md) · [Profilering av lagg på servern](sv/docs/guide/profiling.md) · [Så förgenererar du chunkar](sv/docs/pregen.md) · [Bakom en proxy](sv/docs/guide/proxies.md) · [Konsolen](sv/docs/guide/console.md) · [Inspelning och uppspelning](sv/docs/guide/recording.md) · [Kartor över världar och generatorer](sv/docs/guide/maps.md)

**Skriv pluginer:** [Din första plugin](sv/docs/plugins/first-plugin.md) · [Plugin-API:t, med alla guider](sv/plugins/api/HOST_API.md) · [API-referens](sv/docs/plugins/api/README.md) · [Paketering](sv/docs/plugins/packaging.md) · [WebAssembly](sv/docs/plugins/wasm.md) · [Testning](sv/docs/plugins/testing.md) · [Exempel](sv/plugins/samples/README.md)

**Arbeta med Calcite** (på engelska): [Bidra](../../CONTRIBUTING.md) · [Källkod](../../src/README.md) · [Orakelriggen](../../rig/README.md) · [Benchmarks](../../bench/README.md) · [Datagenerator](../../oracle/datagen/README.md) · [Webbplatsen](../../site/README.md) · [Byggplan](../PLAN.md) · [Beslutslogg](../decisions.md)

## Hjälp och bidrag

Rapportera buggar och önskemål i [GitHub Issues](https://github.com/ellipog/calcite/issues), och ställ frågor på [Discord](https://calcitemc.com/discord). [CONTRIBUTING](../../CONTRIBUTING.md) förklarar hur du skickar in en ändring. Nummer som CAL-163 och CLX-580 i dokumentationen och i commits är interna uppgiftsnummer.

## Licens

Calcite är öppen källkod under [MIT-licensen](../../LICENSE), och [NOTICE](../../NOTICE) listar det som har andra licenser. En plugin kan ha vilken licens som helst.

Calcite innehåller ingen kod och inga resurser från Mojang. Servern läser vanillas data från Mojangs klient-jar, antingen från spelet om det är installerat eller genom att ladda ner bara den delen av jar-filen.

Inte en officiell Minecraft-produkt. Inte godkänd av eller ansluten till Mojang eller Microsoft.
