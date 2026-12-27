---
title: Kom i gang
description: Installer en nightly eller en stabil utgivelse, eller bygg fra kildekoden, start en server og koble til med Minecraft.
---

# Kom i gang

Installer en [nightly eller en stabil utgivelse](#nightlies-and-stable-releases), eller bygg Calcite fra kildekoden. Det siste er én kommando når Calx er installert.

## Installer med én kommando {#install-it-with-one-command}

På Windows åpner du PowerShell fra Start-menyen og limer inn:

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

På Linux, i en terminal:

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

Da får du den nyeste nightlyen. Vil du ha den nyeste stabile utgivelsen, legger du til `-Release` på Windows eller `--release` på Linux:

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Release
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --release
```

En stabil utgivelse er for deg som heller vil ha en versjon som bare har fått feilrettinger en stund, enn de nyeste funksjonene. [Nightlyer og stabile utgivelser](#nightlies-and-stable-releases) forklarer hvordan du bytter senere.

Installasjonsprogrammet laster ned versjonen for prosessoren din, kontrollerer SHA-256-summen og spør om mappen, om du vil ha nightlyer eller stabile utgivelser, serverens navn, Minecraft-navnet ditt, hvem som får koble til, og om du godtar Minecrafts EULA. Enter beholder det foreslåtte svaret, og vil du endre mer, spør den også om spillmodus, vanskelighetsgrad, verdenstype, seed, spillergrense, synsavstand og port. Bruker en annen server allerede port 25565, foreslår den neste ledige. Til slutt viser den adressen du kobler til med, eller sier hvorfor serveren ikke kunne starte. Linjen nederst i serverens vindu kommer fra [`console-dashboard`](console.md#the-dashboard). [Minecraft-server for venner](friends.md) forklarer hvordan andre når serveren. Spørsmålene er på engelsk.

- På Windows havner serveren i `calcite` i brukermappen din, med en snarvei på skrivebordet og i Start-menyen. Den trenger ikke administratorrettigheter.
- På Linux havner den i `~/calcite`, og den kan kjøre i bakgrunnen med systemd og starte sammen med maskinen. `~/calcite/manage` starter og stopper den, følger loggen og kjører konsollkommandoer. Som root får serveren sin egen bruker, `calcite`, og en systemtjeneste med filene i `/opt/calcite`, og kommandoen er `sudo /usr/local/bin/calcite`.

Kjør den samme kommandoen igjen for å oppdatere programmet. På Windows må du stoppe serveren først. Verdenen, innstillingene, spillerlistene og pluginene dine blir aldri erstattet. Du kan også skrive `update` i serverens konsoll. Sier du ja til automatiske oppdateringer, installeres nye versjoner av Calcite for samme Minecraft-versjon mens ingen er pålogget. En ny Minecraft-versjon installeres aldri av seg selv, siden plugins og datapacks kanskje ikke virker med den: `upgrade` bytter til en ny ([Oppdateringer og oppgraderinger](configuration.md#updates-and-upgrades)).

Vil du sette den opp uten spørsmål, eller med en hvilken som helst innstilling fra `server.properties`, gir du den valg. `-AcceptEula` og `--accept-eula` betyr at du godtar [Minecrafts EULA](https://aka.ms/MinecraftEULA). `--help` på Linux, eller toppen av [Windows-skriptet](https://calcitemc.com/install.ps1), lister dem opp:

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Yes -AcceptEula -Dir D:\server -Set max-players=8,gamemode=creative
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --yes --accept-eula --dir ~/server --set max-players=8 --set gamemode=creative
```

For å avinstallere kjører du `~/calcite/manage uninstall` på Linux, eller `sudo /usr/local/bin/calcite uninstall` hvis du installerte som root. På Windows stopper du serveren og åpner `uninstall.cmd` i mappen, eller kjører dette, med `-Dir` og mappen hvis du valgte en annen:

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Uninstall
```

Begge spør så om verdenen, innstillingene og pluginene også skal slettes, og beholder dem hvis du ikke skriver `delete`.

## Nightlyer og stabile utgivelser {#nightlies-and-stable-releases}

- **En nightly** bygges hver natt av den nyeste commiten på `main` som besto testene, så den har de nyeste funksjonene og feilrettingene. Den får navn etter datoen, for eksempel `nightly-2026-12-24`, og beholdes i 30 dager.
- **En stabil utgivelse** har et versjonsnummer, for eksempel Calcite 1.0.0. Versjoner som begynner med de samme to tallene, som 1.0.1, legger bare til feilrettinger.

En ny stabil utgivelse kommer på lørdager. Den skilles ut fra `main` en uke før og får bare feilrettinger den uken. En versjon som 1.0.1 kommer imellom bare ved krasj, tapte data eller et sikkerhetshull, og bare for den nyeste stabile utgivelsen.

En ny Minecraft-versjon får først en nightly, som regel i løpet av noen timer. Den stabile utgivelsen kommer noen dager senere, uansett ukedag: når Calcite stemmer med den nye versjonen, gamle verdener oppgraderes uten problemer, og folk har kjørt nightlyen i to–tre dager uten krasj eller tapte verdener. Den siste stabile utgivelsen for den gamle Minecraft-versjonen kan fortsatt lastes ned, men får ikke flere oppdateringer.

På en nightly henter `update` og automatiske oppdateringer nyere nightlyer, og på en stabil utgivelse nyere stabile utgivelser. Vil du flytte en server fra nightlyer til stabile utgivelser, tar du sikkerhetskopi av verdenen og skriver dette i konsollen, eller i spillet som operatør på nivå 4:

```text
update channel release
update
```

`update channel nightly` bytter tilbake til nightlyer, og `update channel` sier hva serveren følger. Byttet installerer ingenting i seg selv. Det gjør `update`. Innstillingen er `update-channel` i `calcite.properties` ([Oppdateringer og oppgraderinger](configuration.md#updates-and-upgrades)).

- En nightly fra før 1.0 kjenner ikke til stabile utgivelser ennå. Skriv `update` først, så får du en nyere nightly.
- En nightly har ofte endringer som ennå ikke er med i noen stabil utgivelse. Da sier `update` fra og installerer ingenting, og serveren får den første stabile utgivelsen som har alle sammen.
- `update --force` installerer den nyeste stabile utgivelsen likevel. Den er eldre enn nightlyen, og det er ikke sikkert den kan lese alt nightlyen har lagret. Serveren advarer når en verden sist ble åpnet med en nyere versjon.

Vil du ha én bestemt versjon, bruker du `update 1.0.0` eller `update nightly-2026-12-24`. I installasjonsprogrammet heter det `--build 1.0.0` og `-Build 1.0.0`. I Docker og serverpaneler velger du med [tagger](docker.md#tags) og [variabler](docker.md#pterodactyl-and-pelican).

## Last ned en nightly {#download-a-nightly}

Hver natt bygges den nyeste commiten på `main` som besto testene, for Windows, Linux og macOS (x86-64 og ARM64). Den legges ut som en datert forhåndsutgivelse (`nightly-YYYY-MM-DD`, som beholdes i 30 dager) med automatisk endringslogg. [calcitemc.com/download](https://calcitemc.com/nb/download) har de siste nightlyene og de stabile utgivelsene, og [GitHub Releases](https://github.com/ellipog/calcite/releases) har commit, endringslogg og sjekksummer for hver versjon. Disse faste adressene peker alltid på den nyeste nightly-versjonen:

- [Windows (x86-64)](https://calcitemc.com/download/archive/calcite-windows-x64.zip)
- [Windows (ARM64)](https://calcitemc.com/download/archive/calcite-windows-arm64.zip)
- [Linux (x86-64)](https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz)
- [Linux (ARM64)](https://calcitemc.com/download/archive/calcite-linux-arm64.tar.gz)
- [macOS (Apple Silicon)](https://calcitemc.com/download/archive/calcite-macos-arm64.tar.gz)

Den nyeste stabile utgivelsen ligger under `release/`, som i <https://calcitemc.com/download/archive/release/calcite-linux-x64.tar.gz>, og en bestemt versjon ligger under taggen sin, som i <https://calcitemc.com/download/archive/v1.0.0/calcite-linux-x64.tar.gz>. Filene har de samme navnene.

x86-64-utgavene ovenfor krever en prosessor med AVX2 (x86-64-v3, det vil si Intel Haswell fra 2013, AMD Excavator fra 2015 eller nyere). På eldre prosessorer, som i en bærbar PC med Ivy Bridge, stopper de med en gang fordi prosessoren ikke forstår instruksjonen. Bruk i så fall Legacy-utgaven for x86-64-v2:

- [Windows (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-windows-x64-v2.zip)
- [Linux (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-linux-x64-v2.tar.gz)

På Linux skriver `grep -c avx2 /proc/cpuinfo` ut `0` hvis prosessoren mangler AVX2. På en Legacy-server installerer `update` og `upgrade` bare Legacy-utgaver.

Ta sikkerhetskopi av verdenen før du åpner den med en ny versjon. Hvert arkiv pakkes ut til en mappe, `calcite`, med serveren, Wasmtime-biblioteket som WASM-plugins kjører på (`libwasmtime.so`, `wasmtime.dll` eller `libwasmtime.dylib`), `LICENSE`, `NOTICE`, `THIRD_PARTY.txt` og en kort readme, og på Windows også `start.cmd`. La Wasmtime-biblioteket ligge ved siden av serveren. Utgavene for 26.3 kjører ikke WASM-plugins og kommer uten biblioteket. Start serveren i den mappen, eller kopier den til mappen du vil ha serverfilene i, og fortsett med [Start serveren](#start-it).

Nedlastingssiden kan også [sette opp serveren først](https://calcitemc.com/nb/download#setup). Velg en forhåndsinnstilling, for eksempel survival med venner eller en flat creative-verden, endre det du vil, og før opp spillerne som får koble til. Da kommer arkivet med `server.properties`, `whitelist.json`, `ops.json`, `calcite.properties` og en `server-icon.png`, og det pakkes ut til en mappe med samme navn som serveren. Alt settes sammen i nettleseren din.

På Linux trenger programfilen:

- en glibc som er minst like ny som den utgivelsesnotatene oppgir
- libcurl (`libcurl.so.4`) og systemets CA-sertifikater. Calcite sender HTTPS-forespørslene sine gjennom libcurl: nedlastingen av vanillas data ved første oppstart, og Mojangs sesjonsservere i online-modus. Uten libcurl stopper første oppstart med meldingen «there's no HTTP client on this system for the request; on Linux, install libcurl».

| System | Installasjon |
| --- | --- |
| Ubuntu 24.04 og nyere, Debian 13 | `apt install libcurl4t64 ca-certificates` |
| Ubuntu 22.04, Debian 12 | `apt install libcurl4 ca-certificates` |
| Fedora, RHEL, Rocky, Alma | `dnf install libcurl ca-certificates` |
| Arch | `pacman -S curl ca-certificates` |

Skrivebordsinstallasjoner og de fleste serverimages har begge deler fra før. Minimale containerimages som `ubuntu` og `debian` har det ikke. Se [Docker](#docker).

På macOS (Apple Silicon) er programfilen ad hoc-signert. Hvis du lastet ned arkivet i en nettleser, må du fjerne karanteneattributtet før du starter den:

```sh
xattr -dr com.apple.quarantine calcite
```

## Dette trenger du for å bygge {#what-you-need-to-build-it}

- Windows eller Linux (x86-64 eller ARM64), eller macOS på Apple Silicon.
- [Calx](https://calxlang.com), med clang og lld fra LLVM 18 eller nyere (installasjonsprogrammet til Calx har med sine egne, og på macOS bruker det også Apples Command Line Tools). [Installer Calx](https://calxlang.com/guide/install/) forklarer hvordan du får tak i dem.
- Git.
- Minecraft: Java Edition, for å koble til.

## Installer Calx {#install-calx}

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

På Windows kaller du den `server/calcite.exe`. Det er release-bygget du skal kjøre. Et debug-bygg er mange ganger tregere.

Vil du se hva bygget gjør, legger du til `--verbose`, som skriver ut clang- og lenkekommandoene, eller `--timings`, som skriver ut hvor lang tid hvert steg tok.

## Start serveren {#start-it}

Calcite leser og skriver filene sine i mappen den startes i, slik vanilla gjør:

```sh
cd server
./calcite
```

På Windows starter du serveren med `.\start.cmd` fra arkivet i stedet for å kjøre `calcite.exe` direkte. La begge filene ligge i samme mappe, slik at skriptet kan gjenopprette programfilen hvis en oppdatering blir avbrutt. Krever tjenesten eller panelet ditt en kjørbar fil, kan du starte skriptet med `cmd.exe /c`. Har du allerede installert serveren, kopierer du skriptet fra et nyere Windows-arkiv. Oppdateringsfunksjonen i serveren installerer det ikke.

På en ny server stiller `start.cmd` først spørsmålene fra installasjonen, også det om EULA-en, og starter den så. Med argumenter, eller uten tastatur, som under en tjeneste eller et panel, spør den ikke om noe. Åpner du den med et dobbeltklikk, blir vinduet stående i et minutt etter at serveren har stoppet, så du kan lese hvorfor.

Startes den på en annen måte, skriver den første gang `eula.txt` og `server.properties`, som får alle innstillingene vanilla har, med vanillas standardverdier. Unntaket er `white-list`, som er av. Så stopper serveren, slik vanilla gjør. Godtar du [Minecrafts EULA](https://aka.ms/MinecraftEULA) (lisensavtalen), skriver du `eula=true` i `eula.txt` og starter den på nytt. Da gjør den dette:

- skriver `calcite.properties` med Calcites egne innstillinger ([Konfigurasjon](configuration.md))
- leser vanillas data fra jar-filen til Minecraft-klienten: fra spillet, hvis Mojangs launcher, Prism Launcher eller Modrinth App har installert det, og ellers ved å laste ned fra Mojang bare de 5,6 MB av jar-filen som inneholder dataene, sjekket mot en fast hash og lagret i `cache/`
- skriver `banned-players.json`, `banned-ips.json`, `ops.json` og `whitelist.json`, alle tomme
- lager verdenen i `world/`, eller i mappen som `level-name` oppgir, ut fra `level-seed` og `level-type`.

Når serveren er klar, viser en terminal kortet dens, her fra en senere oppstart:

```text
   calcite   Minecraft 26.4.1 · klar på 4.8 ms

  ›  Adresse    localhost:25565
  ›  Kontoer    sjekket med Mojang
  ›  Verden     Default, 10 synlige chunker, 10 simulerte
  ›  Spillere   opptil 20
```

En fil eller en pipe, som er slik hostingpaneler kjører en server, får i stedet nøyaktig de samme linjene som fra vanilla ([Konsollen](console.md)). Første oppstart lager oppstartscachen, `cache/boot.bin`, og det tar omtrent et tidels sekund ekstra, eller et halvt sekund med nedlastingen. Senere oppstarter leser den og tar imot tilkoblinger innen et tidels sekund.

## Slipp inn spillere {#let-players-in}

Hvitelisten er av som standard (`white-list=false`), så hvem som helst kan koble til med en gang. Slik begrenser du serveren til bestemte spillere:

- kjør `whitelist on` og `whitelist add <name>` i serverkonsollen (og `op <name>` for å gjøre noen til operatør)
- før opp spillerne når du [setter opp serveren på nedlastingssiden](https://calcitemc.com/nb/download#setup). Den slår opp hvert navn hos Mojang og skriver `whitelist.json`, og `ops.json` for dem du merker som op, eller
- sett `white-list=true` i `server.properties` og legg til hver spiller i `whitelist.json`, i samme format som vanilla skriver:

  ```json
  [{ "uuid": "069a79f4-44e9-4726-a5be-fca90e38aaf5", "name": "Notch" }]
  ```

Konsollkommandoene lagrer listene med en gang. Redigerer du `whitelist.json` for hånd, kjører du `whitelist reload` eller starter serveren på nytt. Operatører legges inn i `ops.json` på samme måte, med et `level`. `pregen` krever nivå 4, eller konsollen.

[Minecraft-server for venner](friends.md) tar for seg andre datamaskiner hjemme og venner over internett.

## Koble til {#join}

I Minecraft åpner du Flerspiller og Legg til server, og skriver inn `localhost`, eller adressen til maskinen hvis du kobler til fra en annen maskin. Calcite lytter på port 25565 hvis ikke `server-port` sier noe annet.

For å stoppe serveren skriver du `stop` i konsollen, eller trykker Ctrl+C. SIGTERM (som `docker stop`, `systemctl stop` og `kill` sender), SIGINT og SIGHUP stopper den på samme måte: Den lagrer verdenen og spillerne og avslutter med status 0. Et nytt signal mens den stopper, endrer ingenting, så lagringen blir alltid ferdig.

## Docker {#docker}

Calcite har sitt eget Docker-image, `ghcr.io/ellipog/calcite`, og egg for Pterodactyl og Pelican. Se [Minecraft-server i Docker](docker.md) og [Egg for Pterodactyl og Pelican](pterodactyl.md). Slik bygger du ditt eget image med et annet grunnlag:

Et minimalt image må få lagt til libcurl og CA-sertifikatene. Denne `Dockerfile` kjører den nyeste nightlyen med filene i `/data`, eller den nyeste stabile utgivelsen hvis du setter `release/` foran filnavnet. Den velger `calcite-linux-x64.tar.gz` eller `calcite-linux-arm64.tar.gz` ut fra Dockers `TARGETARCH`, så den samme filen kan bygges både på x86-64 og ARM64:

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

Første oppstart stopper ved EULA-en, som på alle systemer: Skriv `eula=true` i `data/eula.txt` og start containeren på nytt. `docker stop` sender SIGTERM og venter som standard 10 sekunder før den dreper serveren. En stor verden kan bruke lenger tid enn det på å lagre, så `--stop-timeout` gir den ett minutt.

## Videre {#next}

- [Konfigurasjon](configuration.md): hva du kan stille inn, og hvordan.
- [Slik forhåndsgenererer du chunker](../pregen.md): lag chunkene i en verden før noen går dit.
- [Bak en proxy](proxies.md): kjør Calcite bak Velocity.
- [Flytt fra vanilla eller Paper](vanilla.md): ta med en verden du har fra før.
- [Minecraft-server i Docker](docker.md): imaget, Docker Compose og innstillinger.
- [Egg for Pterodactyl og Pelican](pterodactyl.md): kjør serveren på et serverpanel.
