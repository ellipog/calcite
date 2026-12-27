---
title: Kom igång
description: Installera en nightly eller en stabil version, eller bygg från källkoden, starta en server och anslut med Minecraft.
---

# Kom igång

Installera en [nightly eller en stabil version](#nightlies-and-stable-releases), eller bygg Calcite från källkoden, vilket är ett enda kommando när Calx är installerat.

## Installera med ett kommando {#install-it-with-one-command}

På Windows öppnar du PowerShell från Start-menyn och klistrar in:

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

På Linux, i en terminal:

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

Då får du den senaste nightlyn. Vill du ha den senaste stabila versionen lägger du till `-Release` på Windows eller `--release` på Linux:

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Release
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --release
```

En stabil version är för dig som hellre vill ha en version som bara har fått rättningar ett tag än de senaste funktionerna. [Nightlyer och stabila versioner](#nightlies-and-stable-releases) förklarar hur du byter senare.

Installationsprogrammet laddar ner versionen för din processor, kontrollerar dess SHA-256 och frågar efter mappen, om du vill ha nightlyer eller stabila versioner, serverns namn, ditt Minecraft-namn, vilka som får ansluta och om du godkänner Minecrafts EULA. Enter behåller det föreslagna svaret, och vill du ändra mer frågar det också efter spelläge, svårighetsgrad, världstyp, seed, spelargräns, synavstånd och port. Om en annan server redan använder port 25565 föreslår det nästa lediga. Till sist visar det adressen att ansluta till, eller säger varför servern inte kunde starta. Raden längst ner i serverns fönster kommer från [`console-dashboard`](console.md#the-dashboard). [Minecraft-server för vänner](friends.md) förklarar hur andra når servern. Frågorna är på engelska.

- På Windows hamnar servern i `calcite` i din användarmapp, med en genväg på skrivbordet och i Start-menyn. Den behöver inga administratörsrättigheter.
- På Linux hamnar den i `~/calcite`, och den kan köras i bakgrunden med systemd och starta med datorn. `~/calcite/manage` startar och stoppar den, följer loggen och kör konsolkommandon. Som root får servern en egen användare, `calcite`, och en systemtjänst med filerna i `/opt/calcite`, och kommandot är `sudo /usr/local/bin/calcite`.

Kör samma kommando igen för att uppdatera programmet. På Windows måste du stoppa servern först. Din värld, dina inställningar, spelarlistor och plugins ersätts aldrig. Du kan också skriva `update` i serverns konsol. Om du säger ja till automatiska uppdateringar installeras nya versioner av Calcite för samma Minecraft-version när ingen är inne. En ny Minecraft-version installeras aldrig av sig själv, eftersom plugins och datapaket kanske inte fungerar med den: `upgrade` byter till en ny ([Uppdateringar och uppgraderingar](configuration.md#updates-and-upgrades)).

Vill du installera utan frågor, eller med valfri inställning ur `server.properties`, ger du det flaggor. `-AcceptEula` och `--accept-eula` betyder att du godkänner [Minecrafts EULA](https://aka.ms/MinecraftEULA). `--help` på Linux, eller början av [Windows-skriptet](https://calcitemc.com/install.ps1), listar dem:

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Yes -AcceptEula -Dir D:\server -Set max-players=8,gamemode=creative
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --yes --accept-eula --dir ~/server --set max-players=8 --set gamemode=creative
```

För att avinstallera kör du `~/calcite/manage uninstall` på Linux, eller `sudo /usr/local/bin/calcite uninstall` om du installerade som root. På Windows stoppar du servern och öppnar `uninstall.cmd` i dess mapp, eller kör det här, med `-Dir` och mappen om du valde en annan:

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Uninstall
```

Båda frågar sedan om världen, inställningarna och pluginerna också ska raderas, och behåller dem om du inte skriver `delete`.

## Nightlyer och stabila versioner {#nightlies-and-stable-releases}

- **En nightly** byggs varje natt av den senaste commiten på `main` som klarade testerna, så den har de senaste funktionerna och rättningarna. Den får namn efter datumet, till exempel `nightly-2026-12-24`, och sparas i 30 dagar.
- **En stabil version** har ett versionsnummer, till exempel Calcite 1.0.0. Versioner som börjar med samma två siffror, som 1.0.1, lägger bara till rättningar.

En ny stabil version kommer på lördagar. Den skiljs av från `main` en vecka innan och får bara rättningar den veckan. En version som 1.0.1 kommer däremellan bara vid en krasch, förlorade data eller ett säkerhetshål, och bara för den senaste stabila versionen.

En ny Minecraft-version får först en nightly, oftast inom några timmar. Den stabila versionen kommer några dagar senare, oavsett veckodag: när Calcite stämmer med den nya versionen, gamla världar uppgraderas utan problem och folk har kört nightlyn i två eller tre dagar utan krascher eller förlorade världar. Den sista stabila versionen för den gamla Minecraft-versionen går fortfarande att ladda ner men får inga fler uppdateringar.

På en nightly hämtar `update` och automatiska uppdateringar nyare nightlyer, och på en stabil version nyare stabila versioner. Vill du flytta en server från nightlyer till stabila versioner säkerhetskopierar du världen och skriver det här i konsolen, eller i spelet som operatör på nivå 4:

```text
update channel release
update
```

`update channel nightly` byter tillbaka till nightlyer, och `update channel` säger vad servern följer. Bytet installerar ingenting i sig. Det gör `update`. Inställningen är `update-channel` i `calcite.properties` ([Uppdateringar och uppgraderingar](configuration.md#updates-and-upgrades)).

- En nightly från före 1.0 känner inte till stabila versioner än. Skriv `update` först, så får du en nyare nightly.
- En nightly har ofta ändringar som ännu inte finns i någon stabil version. Då säger `update` det och installerar ingenting, och servern får den första stabila versionen som har alla ändringarna.
- `update --force` installerar den senaste stabila versionen ändå. Den är äldre än nightlyn och kan kanske inte läsa allt som nightlyn har sparat. Servern varnar när en värld senast öppnades med en nyare version.

Vill du ha en viss version använder du `update 1.0.0` eller `update nightly-2026-12-24`. I installationsprogrammet heter det `--build 1.0.0` och `-Build 1.0.0`. I Docker och hostingpaneler väljer du med [taggar](docker.md#tags) och [variabler](docker.md#pterodactyl-and-pelican).

## Ladda ner en nightly {#download-a-nightly}

Varje natt byggs den senaste commit på `main` som klarade testerna för Windows, Linux och macOS (x86-64 och ARM64) som en daterad förhandsversion (`nightly-YYYY-MM-DD`, som sparas i 30 dagar) med en automatisk ändringslogg. [calcitemc.com/download](https://calcitemc.com/sv/download) har de senaste nightlyerna och de stabila versionerna, och [GitHub Releases](https://github.com/ellipog/calcite/releases) har varje versions commit, ändringslogg och kontrollsummor. De fasta adresserna till den senaste nightly-versionen är desamma från natt till natt:

- [Windows (x86-64)](https://calcitemc.com/download/archive/calcite-windows-x64.zip)
- [Windows (ARM64)](https://calcitemc.com/download/archive/calcite-windows-arm64.zip)
- [Linux (x86-64)](https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz)
- [Linux (ARM64)](https://calcitemc.com/download/archive/calcite-linux-arm64.tar.gz)
- [macOS (Apple Silicon)](https://calcitemc.com/download/archive/calcite-macos-arm64.tar.gz)

Den senaste stabila versionen ligger under `release/`, som i <https://calcitemc.com/download/archive/release/calcite-linux-x64.tar.gz>, och en viss version ligger under sin tagg, som i <https://calcitemc.com/download/archive/v1.0.0/calcite-linux-x64.tar.gz>. Filerna har samma namn.

x86-64-versionerna ovan kräver en processor med AVX2 (x86-64-v3: Intel Haswell från 2013, AMD Excavator från 2015 och nyare). På en äldre processor, till exempel en bärbar dator med Ivy Bridge, stoppar de direkt med en ogiltig instruktion (illegal instruction). Använd Legacy-versionen för x86-64-v2 där:

- [Windows (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-windows-x64-v2.zip)
- [Linux (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-linux-x64-v2.tar.gz)

På Linux skriver `grep -c avx2 /proc/cpuinfo` ut `0` på en processor utan AVX2. En Legacy-servers `update` och `upgrade` installerar bara Legacy-versioner.

Säkerhetskopiera en värld innan du öppnar den med en ny version. Varje arkiv packas upp till en mapp, `calcite`, med servern, Wasmtime-biblioteket som WASM-pluginer körs på (`libwasmtime.so`, `wasmtime.dll` eller `libwasmtime.dylib`), `LICENSE`, `NOTICE`, `THIRD_PARTY.txt` och en kort readme, och på Windows `start.cmd`. Låt Wasmtime-biblioteket ligga kvar bredvid servern. 26.3-versionerna kör inte WASM-pluginer och kommer utan det. Starta servern i den mappen, eller kopiera den till mappen där du vill ha serverns filer, och fortsätt vid [Starta den](#start-it).

Nedladdningssidan kan också [ställa in servern först](https://calcitemc.com/sv/download#setup). Välj en förinställning, som överlevnad med vänner eller en platt kreativ värld, ändra det du vill, lista spelarna som får ansluta, så kommer arkivet med `server.properties`, `whitelist.json`, `ops.json`, `calcite.properties` och en `server-icon.png`, och packas upp till en mapp med serverns namn. Allt sätts ihop i din webbläsare.

På Linux behöver versionen:

- en glibc som är minst lika ny som den versionsanteckningarna anger
- libcurl (`libcurl.so.4`) och systemets CA-certifikat. Calcite gör sina HTTPS-förfrågningar genom libcurl: nedladdningen av vanillas data vid första starten, och Mojangs sessionsservrar i onlineläge. Utan den misslyckas första starten med ”there's no HTTP client on this system for the request; on Linux, install libcurl”.

| System | Installera |
| --- | --- |
| Ubuntu 24.04 och senare, Debian 13 | `apt install libcurl4t64 ca-certificates` |
| Ubuntu 22.04, Debian 12 | `apt install libcurl4 ca-certificates` |
| Fedora, RHEL, Rocky, Alma | `dnf install libcurl ca-certificates` |
| Arch | `pacman -S curl ca-certificates` |

Skrivbordsinstallationer och de flesta serveravbildningar har redan båda. Minimala containeravbildningar som `ubuntu` och `debian` har det inte: se [Docker](#docker).

På macOS (Apple Silicon) är versionen ad hoc-signerad. Om du laddade ner arkivet i en webbläsare, ta bort dess karantänattribut innan du startar den:

```sh
xattr -dr com.apple.quarantine calcite
```

## Det här behöver du för att bygga den {#what-you-need-to-build-it}

- Windows eller Linux (x86-64 eller ARM64), eller macOS på Apple Silicon.
- [Calx](https://calxlang.com), med clang och lld från LLVM 18 eller senare (Calx-installeraren har med sina egna; på macOS använder den också Apples Command Line Tools). [Installera Calx](https://calxlang.com/guide/install/) beskriver hur du får tag i dem.
- Git.
- Minecraft: Java Edition, att ansluta med.

## Installera Calx {#install-calx}

På Windows, i PowerShell:

```powershell
irm https://calxlang.com/install.ps1 | iex
```

På Linux eller macOS:

```sh
curl -fsSL https://calxlang.com/install.sh | sh
```

## Bygg Calcite {#build-calcite}

```sh
git clone https://github.com/ellipog/calcite
cd calcite
calx build --release src/calcite.calx -o server/calcite
```

På Windows heter den `server/calcite.exe`. Det är release-versionen du ska köra: en debug-version är många gånger långsammare.

Vill du se vad bygget gör lägger du till `--verbose`, som skriver ut clang- och länkarkommandona, eller `--timings`, som skriver ut hur lång tid varje steg tog.

## Starta den {#start-it}

Calcite läser och skriver sina filer i den mapp där den startas, som vanilla:

```sh
cd server
./calcite
```

På Windows kör du `.\start.cmd` från arkivet i stället för `calcite.exe`. Håll ihop båda filerna så att skriptet kan återställa den körbara filen efter en avbruten uppdatering. Om din tjänst eller panel behöver en körbar fil, kör skriptet genom `cmd.exe /c`. För en befintlig installation, kopiera skriptet från ett nyare Windows-arkiv; uppdateraren i servern installerar det inte.

På en ny server ställer `start.cmd` först installationens frågor, även den om EULA:n, och startar den sedan. Med argument, eller utan tangentbord som under en tjänst eller panel, frågar den ingenting. Öppnar du den med ett dubbelklick står fönstret kvar en minut efter att servern har stoppat, så att du hinner läsa varför.

Startas den på annat sätt skriver den första gången `server.properties` med alla inställningar som vanilla har, med vanillas standardvärden utom för `white-list`, som är av, och `eula.txt`, och stoppar, som vanilla. För att godkänna [Minecrafts EULA](https://aka.ms/MinecraftEULA), sätt `eula=true` i `eula.txt` och starta den igen. Sedan:

- skriver den `calcite.properties` med Calcites egna inställningar ([Inställningar](configuration.md))
- läser den vanillas data från Minecrafts klient-jar: från spelet, om Mojangs launcher, Prism Launcher eller Modrinth-appen har installerat det, och annars genom att ladda ner bara de 5,6 MB av jar-filen som innehåller datan från Mojang, kontrollerade mot den fastlåsta hashen och sparade i `cache/`
- skriver den `banned-players.json`, `banned-ips.json`, `ops.json` och `whitelist.json`, alla tomma
- skapar den världen i `world/`, eller i mappen som `level-name` anger, utifrån `level-seed` och `level-type`.

När den är redo visar en terminal dess kort, här från en senare start:

```text
   calcite   Minecraft 26.4.1 · redo på 4.8 ms

  ›  Adress     localhost:25565
  ›  Konton     kontrollerade mot Mojang
  ›  Värld      Default, 10 synliga chunkar, 10 simulerade
  ›  Spelare    upp till 20
```

En fil eller en pipe, som är hur hostingpaneler kör en server, får vanillas exakta rader i stället ([Konsolen](console.md)). Första starten skapar startcachen, `cache/boot.bin`, vilket tar ungefär en tiondels sekund till, eller en halv sekund med nedladdningen. Senare starter läser den och lyssnar inom en tiondels sekund.

## Släpp in spelare {#let-players-in}

Vitlistan är avstängd som standard (`white-list=false`), så vem som helst kan ansluta direkt. För att begränsa servern till vissa spelare:

- kör `whitelist on` och `whitelist add <name>` i serverkonsolen (och `op <name>` för att göra någon till operatör)
- lista spelarna när du [ställer in den på nedladdningssidan](https://calcitemc.com/sv/download#setup), som slår upp varje namn hos Mojang och skriver `whitelist.json`, och `ops.json` för dem du markerar som op, eller
- sätt `white-list=true` i `server.properties` och lägg till varje spelare i `whitelist.json`, som vanilla skriver den:

  ```json
  [{ "uuid": "069a79f4-44e9-4726-a5be-fca90e38aaf5", "name": "Notch" }]
  ```

Konsolkommandon sparar listorna direkt. Om du redigerar `whitelist.json` för hand, kör `whitelist reload` eller starta om servern. Operatörer läggs i `ops.json` på samma sätt, med en `level`; `pregen` kräver nivå 4, eller konsolen.

[Minecraft-server för vänner](friends.md) handlar om andra datorer hemma och vänner över internet.

## Anslut {#join}

I Minecraft, öppna Flera spelare, Lägg till server, och ange `localhost`, eller datorns adress från en annan dator. Calcite lyssnar på 25565 om inte `server-port` säger något annat.

För att stoppa servern, skriv `stop` i dess konsol eller tryck Ctrl+C. SIGTERM, som `docker stop`, `systemctl stop` och `kill` skickar, SIGINT och SIGHUP stoppar den på samma sätt: den sparar världen och spelarna och avslutar med status 0. En ny signal medan den stoppas ändrar ingenting, så sparandet blir alltid klart.

## Docker {#docker}

Calcite har en egen avbildning, `ghcr.io/ellipog/calcite`, och ägg för Pterodactyl och Pelican: se [Minecraft-server i Docker](docker.md) och [Ägg för Pterodactyl och Pelican](pterodactyl.md). För att bygga en avbildning själv på en annan bas:

En minimal avbildning behöver libcurl och CA-certifikaten tillagda. Den här `Dockerfile` kör den senaste nightlyn med sina filer i `/data`, eller den senaste stabila versionen om du sätter `release/` före filnamnet, och väljer `calcite-linux-x64.tar.gz` eller `calcite-linux-arm64.tar.gz` utifrån Dockers `TARGETARCH`, så att samma fil kan byggas på både x86-64 och ARM64:

```dockerfile
FROM ubuntu:26.04
ARG TARGETARCH
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl libcurl4t64 \
 && rm -rf /var/lib/apt/lists/* \
 && arch=$([ "$TARGETARCH" = "arm64" ] && echo arm64 || echo x64) \
 && curl -fsSL "https://calcitemc.com/download/archive/calcite-linux-$arch.tar.gz" \
    | tar -xz -C /opt
WORKDIR /data
EXPOSE 25565
CMD ["/opt/calcite/calcite"]
```

```sh
docker build -t calcite .
docker run -d --name calcite -p 25565:25565 -v "$PWD/data:/data" --stop-timeout 60 calcite
```

Första starten stoppar vid EULA:n, som på vilket system som helst: sätt `eula=true` i `data/eula.txt` och starta containern igen. `docker stop` skickar SIGTERM och väntar som standard 10 sekunder innan den dödar servern. En stor värld kan ta längre tid än så att spara, så `--stop-timeout` ger den en minut.

## Nästa steg {#next}

- [Inställningar](configuration.md): vad du kan ställa in, och hur.
- [Så förgenererar du chunkar](../pregen.md): skapa en världs chunkar innan någon går dit.
- [Bakom en proxy](proxies.md): kör den bakom Velocity.
- [Flytta från vanilla eller Paper](vanilla.md): ta med en värld du redan har.
- [Minecraft-server i Docker](docker.md): avbildningen, Docker Compose och inställningar.
- [Ägg för Pterodactyl och Pelican](pterodactyl.md): kör servern på en hostingpanel.
