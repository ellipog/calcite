---
title: Minecraft-server i Docker
description: Kjør en Minecraft-server i Docker eller Docker Compose med imaget til Calcite. Innstillinger, data, oppdateringer, konsoll og CPU-grenser, og variablene i eggene for serverpaneler.
---

# Minecraft-server i Docker

Docker-imaget til Calcite kjører en server for Minecraft: Java Edition i én container. Bruker du Pterodactyl eller Pelican, begynner du med [veiledningen for egget](pterodactyl.md).

## Docker {#docker}

Imaget `ghcr.io/ellipog/calcite` finnes for både x86-64 og ARM64. Start en server slik:

```sh
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

Det er den nyeste nightlyen. Vil du ha den nyeste stabile utgivelsen, bruker du `ghcr.io/ellipog/calcite:latest` i stedet. Den er for deg som heller vil ha en versjon som bare har fått feilrettinger en stund, enn de nyeste funksjonene ([Nightlyer og stabile utgivelser](start.md#nightlies-and-stable-releases)).

Med `EULA=true` godtar du [lisensavtalen for Minecraft](https://aka.ms/MinecraftEULA). Uten `EULA=true` leser serveren `eula.txt`. Hvis du ikke har godtatt avtalen der, ber serveren deg om å godta den og stopper. Første oppstart tar litt ekstra tid fordi serveren henter vanilla-data fra Mojang.

Slik stopper du serveren:

```sh
docker stop -t 60 calcite
```

`docker stop` sender SIGTERM. Da gjør serveren det samme som ved `stop`. Den lagrer verdenen og spillerdataene før den avslutter. Som standard tvinger Docker prosessen til å avslutte etter 10 sekunder. Det kan ta lengre tid å lagre en stor verden, så gi den 60 sekunder med `-t 60` eller `--stop-timeout 60` på `docker run` som vist ovenfor.

### Tagger {#tags}

| Tagg | Hva du får |
| --- | --- |
| `nightly` | Den nyeste publiserte nightly-versjonen fra `main` |
| `nightly-2026-12-13`, `nightly-2026-12-17` | Én bestemt nightly |
| `latest` | Den nyeste stabile utgivelsen |
| `1.0` | Den nyeste stabile utgivelsen som begynner med 1.0 |
| `1.0.0` | Én bestemt stabil utgivelse |
| `sha-<commit>` | Versjonen fra én bestemt commit, angitt med de 7 første heksadesimale sifrene, for eksempel `sha-fb7e603` |

På en x86-64-maskin som mangler støtte for x86-64-v3 (blant annet AVX2), setter du `-legacy` bak taggen, som i `ghcr.io/ellipog/calcite:nightly-legacy`, `latest-legacy` eller `nightly-2026-12-16-legacy`. Variantene med `-legacy` er bare for AMD64 og finnes bare når utgivelsen har et Legacy-arkiv (`x86-64-v2`).

På en server folk spiller på, bør du bruke en tagg som blir stående på én versjon, for eksempel en datert tagg eller `1.0.0`. Da bestemmer du selv når den byttes. Trenger du nøyaktig samme image hver gang, kan du låse det til en bestemt sjekksum med `ghcr.io/ellipog/calcite@sha256:<digest>`. Ta en sikkerhetskopi av verdenen før du bytter versjon. En stabil utgivelse kan være eldre enn nightlyen du kjørte før, og da er det ikke sikkert den kan lese alt nightlyen har lagret. Serveren advarer når en verden sist ble åpnet med en nyere versjon.

Når du skal oppdatere, stopper og fjerner du containeren. Start en ny med den nye taggen og det samme volumet:

```sh
docker pull ghcr.io/ellipog/calcite:nightly-2026-12-13
docker stop -t 60 calcite
docker rm calcite
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly-2026-12-13
```

### Innstillinger {#settings}

Ved hver oppstart skriver serveren disse miljøvariablene til `server.properties`. Verdiene overstyrer det som står i filen:

| Variabel | Nøkkel i `server.properties` |
| --- | --- |
| `MOTD` | `motd` |
| `MAX_PLAYERS` | `max-players` |
| `DIFFICULTY` | `difficulty` |
| `GAMEMODE` | `gamemode` |
| `ONLINE_MODE` | `online-mode` |
| `LEVEL_NAME` | `level-name` |
| `LEVEL_SEED` | `level-seed` |
| `VIEW_DISTANCE` | `view-distance` |
| `SIMULATION_DISTANCE` | `simulation-distance` |
| `SERVER_PORT` | `server-port` |

`EULA=true` skriver `eula=true` til `eula.txt`. Hvis du ikke setter variabelen, blir filen stående uendret.

For andre nøkler bruker du `SERVER_PROPERTY_<KEY>` for `server.properties` og `CALCITE_PROPERTY_<KEY>` for `calcite.properties`. Nøkkelen får små bokstaver, `__` blir til `.` og `_` blir til `-`.

| Variabel | Resultat |
| --- | --- |
| `SERVER_PROPERTY_ENABLE_QUERY=true` | `enable-query=true` i `server.properties` |
| `SERVER_PROPERTY_QUERY__PORT=25565` | `query.port=25565` i `server.properties` |
| `CALCITE_PROPERTY_CHUNK_WORKERS=4` | `chunk-workers=4` i `calcite.properties` |
| `CALCITE_PROPERTY_HOT_RESTART=false` | `hot-restart=false` i `calcite.properties` |

Nøkler uten en tilsvarende miljøvariabel beholder verdien i filen. Du kan derfor også redigere filene direkte i volumet. Se listen i [Konfigurasjon](configuration.md).

Endrer du `SERVER_PORT`, må du publisere den nye porten, for eksempel med `-e SERVER_PORT=25570 -p 25570:25570`.

`SERVER_PROPERTY_*` og `CALCITE_PROPERTY_*` leses etter variablene ovenfor. Derfor har `SERVER_PROPERTY_SERVER_PORT` forrang over `SERVER_PORT`.

### Data {#data}

I `/data` ligger verdenen, `server.properties`, `calcite.properties`, `eula.txt`, spillerlistene og `logs/`. Serveren kjører som brukeren `calcite` med uid 1000 og gid 1000. Bruker du et navngitt volum som ovenfor, er alt klart. Monterer du din egen mappe der, må uid 1000 kunne skrive til den:

```sh
mkdir data
sudo chown 1000:1000 data
docker run -d -it --name calcite -p 25565:25565 -v "$PWD/data:/data" -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

Serveren skriver bare til `/data`. Derfor kan du også kjøre containeren med `--read-only`.

### Helsesjekk {#health}

Helsesjekken kobler seg til serverporten på `127.0.0.1`. `docker ps` viser `health: starting` fram til serveren tar imot tilkoblinger. Deretter står det `healthy`. Tar den fortsatt ikke imot tilkoblinger etter fem minutter, eller slutter den med det senere, viser `docker ps` statusen `unhealthy`.

### Konsollen {#the-console}

Hvis du startet containeren med `-it` som ovenfor, åpner `docker attach calcite` serverkonsollen. Her kan du skrive kommandoer som `op <player>` og `stop`. Trykk Ctrl+P og deretter Ctrl+Q for å koble fra og la serveren kjøre videre. Ctrl+C stopper serveren. Uten `-it` kan du følge loggen med `docker logs -f calcite`, men du kan ikke skrive kommandoer. `docker exec` starter en egen prosess i containeren.

Med `-it` bruker konsollen og `docker logs` Calcites egen visning. Uten TTY bruker Calcite samme loggformat som vanilla. Med `CALCITE_PROPERTY_CONSOLE_STYLE=vanilla` får du vanilla-formatet også med `-it`.

Du kan også bruke RCON. Imaget har ingen RCON-klient, så bruk en på vertsmaskinen og publiser porten bare på vertsmaskinens loopback-adresse (`127.0.0.1`):

```sh
docker run -d -it --name calcite -p 25565:25565 -p 127.0.0.1:25575:25575 -v calcite-data:/data \
  -e EULA=true -e SERVER_PROPERTY_ENABLE_RCON=true -e SERVER_PROPERTY_RCON__PASSWORD=change-me \
  --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

## Docker Compose {#docker-compose}

Lagre dette som `compose.yaml`. Du finner samme fil i [`docker/compose.yaml`](https://github.com/ellipog/calcite/blob/main/docker/compose.yaml) i repoet.

```yaml
services:
  calcite:
    image: ghcr.io/ellipog/calcite:nightly
    container_name: calcite
    restart: unless-stopped
    ports:
      - "25565:25565"
    volumes:
      - calcite-data:/data
    environment:
      EULA: "true"
    stop_grace_period: 60s
    stdin_open: true
    tty: true

volumes:
  calcite-data:
```

Kjør disse kommandoene i mappen med `compose.yaml`:

```sh
docker compose up -d
docker compose attach calcite
docker compose down
```

Når du skal oppdatere, endrer du taggen i `image:` og kjører `docker compose pull` og deretter `docker compose up -d`. Legg innstillingene under `environment:` som beskrevet under [Innstillinger](#settings).

## Pterodactyl og Pelican {#pterodactyl-and-pelican}

Hvert panel har sitt eget egg:

- Pterodactyl: [`docker/eggs/pterodactyl/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json)
- Pelican: [`docker/eggs/pelican/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json)

[Egg for Pterodactyl og Pelican](pterodactyl.md) viser steg for steg hvordan du importerer egget og oppretter en server. Serveren kjører i `ghcr.io/ellipog/calcite-runtime:bookworm`, og installasjonsprogrammet henter Calcite fra GitHub Releases.

Et egg som ble importert før 1.0, kjenner ikke til stabile utgivelser, og en installasjon med `CALCITE_BUILD=release` mislykkes. Importer det nye egget over det først.

| Variabel | Standardverdi | Hva den gjør |
| --- | --- | --- |
| `MINECRAFT_VERSION` | `latest` | `latest` installerer den nyeste nightly-versjonen fra `main`. Velger du en Minecraft-versjon som Calcite er bygd for, for eksempel `26.3`, får du den nyeste utgaven for den versjonen. Finnes det ingen, stopper installasjonen og viser hvilke versjoner du kan velge. |
| `CALCITE_BUILD` | `latest` | En tagg som `1.0.0`, `nightly-2026-12-13` eller `nightly-26.3` velger den versjonen uavhengig av `MINECRAFT_VERSION`. `release` installerer den nyeste stabile utgivelsen. Med `latest` bestemmer `MINECRAFT_VERSION`. |
| `CALCITE_CPU` | `auto` | På x86-64 sjekker `auto` om maskinen støtter x86-64-v3 og velger Legacy hvis den ikke gjør det. `standard` tvinger fram x86-64-v3 og `legacy` velger x86-64-v2. Innstillingen har ingen virkning på ARM64. |

Installer på nytt etter at du har endret `CALCITE_CPU`. Hvis en eldre utgave som 26.3 mangler Legacy-arkiv, velger du en utgave som har det. Bruk bare `standard` på x86-64-maskiner med støtte for x86-64-v3.

Ved hver oppstart setter egget `server-ip` til `0.0.0.0` i `server.properties`. Både `server-port` og `query.port` settes til porten som er tildelt serveren.

Du oppdaterer serveren ved å installere den på nytt fra innstillingene. Da får du utgaven i `CALCITE_BUILD` eller den nyeste utgaven for `MINECRAFT_VERSION`. Installasjonsprogrammet bytter ut selve programmet og beholder verdenen og konfigurasjonsfilene. Mislykkes installasjonen, beholder du forrige utgave av Calcite. Ta en sikkerhetskopi av verdenen før du endrer `MINECRAFT_VERSION`. Minecraft støtter ikke å åpne en verden i en eldre versjon enn den som sist lagret den. Utgavene for 26.3 mangler `libwasmtime.so`, som WASM-plugins trenger. Installerer du 26.3, fjernes derfor den filen.

Første gang du starter serveren, ber panelet deg godta lisensavtalen. Hvis `calcite.properties` mangler ved første installasjon, opprettes den med disse innstillingene:

```properties
console-style=vanilla
auto-update=off
```

Du kan endre dem i filbehandleren i panelet. Innstillingene beholdes når du installerer på nytt. [Hot restart](../hosting.md#hot-restarts), heartbeat og opplasting av profiler er på som standard, slik de er i Calcite.

Servere installert med en eldre utgave av egget har `heartbeat=false`, `profile-upload=false` og `hot-restart=false` i `calcite.properties`. Verdiene beholdes ved ny installasjon. Installasjonsloggen viser hvilke av dem som finnes. Fjern linjene og start serveren på nytt for å slå funksjonene på.

### Hot restart i et serverpanel {#hot-restarts-on-a-panel}

Skriv `restart` i konsollen for å starte serveren på nytt med hot restart. Containeren fortsetter å kjøre, spillerne forblir tilkoblet, og både konsollen og stoppknappen i panelet styrer den nye prosessen. For å bytte versjon laster du opp den nye programfilen under et annet navn, endrer navnet til `calcite` i filbehandleren og kjører `restart`. Prøver du å overskrive `calcite` mens den kjører, får du feilen «Text file busy». Hvis filen mistet kjørerettigheten ved opplasting, får den rettigheten tilbake ved omstart. Eldre utgaver avbryter i så fall omstarten og fortsetter å kjøre.

### Automatisk oppdatering i et serverpanel {#auto-update-on-a-panel}

Automatisk oppdatering er av i panelet fordi egget oppdaterer serveren ved ny installasjon. For å slå funksjonen på setter du `auto-update=apply` i `calcite.properties` og starter serveren på nytt. Calcite henter da den nyeste nightlyen for Minecraft-versjonen din, eller den nyeste stabile utgivelsen hvis den kjører en, sjekker SHA-256 og tar vare på det gamle programmet og `libwasmtime.so` som `calcite.prev` og `libwasmtime.so.prev`. Deretter bytter den til den nye versjonen med hot restart. Med `auto-update=check` får du bare varsel i konsollen når det kommer en ny utgave. Utgavene for 26.3 støtter ikke automatisk oppdatering.

- Skriv `update check` i konsollen for å se hvilken versjon som kjører. `.calcite-build` beholder taggen fra installasjonen og viser derfor en eldre utgave etter oppdatering.
- En oppdatering erstatter `calcite` og `libwasmtime.so`. En ny installasjon erstatter også lisensmerknadene.
- Ved ny installasjon får du versjonen som `MINECRAFT_VERSION` og `CALCITE_BUILD` angir. La `CALCITE_BUILD` stå på `latest` eller `release`, ellers går serveren tilbake til versjonen du har angitt.

## Begrensninger {#limits}

### Hot restart og automatisk oppdatering {#hot-restart-and-auto-update}

[Hot restart](../hosting.md#hot-restarts) er på i både imaget og eggene. I imaget eier root programfilen i `/opt/calcite`, så serveren kan ikke bytte den ut. Dermed starter `restart` og `docker kill --signal USR2 calcite` samme program på nytt. Vil du starte en ny utgave uten å bytte container, legger du programmet på volumet og setter `CALCITE_PROPERTY_RESTART_BINARY=/data/calcite`. Eldre imager skrev `hot-restart=false` i `calcite.properties`. Linjen blir stående på eksisterende volumer. Fjern den eller start containeren med `-e CALCITE_PROPERTY_HOT_RESTART=true` for å slå på hot restart.

Både imaget og eggene har automatisk oppdatering slått av. Taggen til imaget eller variablene i egget bestemmer versjonen. Imaget skriver bare `auto-update=off` hvis verdien mangler i `calcite.properties`, så det du selv har satt, blir stående. Utgavene for 26.3 mangler automatisk oppdatering. Setter du bare `auto-update=apply` i imaget, får du feilen «binary folder /opt/calcite isn't writable». For å la serveren oppdatere seg selv må du først kopiere programmet til volumet én gang og la omstarter bruke den kopien:

```sh
docker exec calcite cp /opt/calcite/calcite /opt/calcite/libwasmtime.so /data/
```

Start deretter containeren med `-e CALCITE_PROPERTY_RESTART_BINARY=/data/calcite -e CALCITE_PROPERTY_AUTO_UPDATE=apply`. Hver gang containeren starter, kjører den først programmet fra imaget. Når en nyere versjon er tilgjengelig, henter serveren programmet og `libwasmtime.so` til `/data` og bytter versjon med hot restart. Senere omstarter bruker `/data/calcite`, så en ny tagg på imaget endrer bare programmet som starter først. Bruker du et panel, se [Automatisk oppdatering i et serverpanel](#auto-update-on-a-panel).

### CPU-grenser {#cpu-limits}

Calcite tilpasser antall tråder til prosessorene serveren har tilgang til. Det kan være alle prosessorene på verten eller færre hvis du har satt en CPU-grense (`--cpus 4` eller 400 % i et panel) eller bundet containeren til bestemte prosessorer (`--cpuset-cpus 0-3`). Desimaltall rundes opp, så `--cpus 2.5` teller som 3. Grensen leses bare ved oppstart. Endrer du den mens containeren kjører, må du starte serveren på nytt før endringen trer i kraft. Med fire prosessorer bruker Calcite per dimensjon 3 tråder til verdensgenerering, opptil 3 til å lese chunker og opptil 3 til å lagre dem. Til sammen brukes opptil 3 tråder til pakkekoding, én for små grupper av pakker og opptil to for større grupper. Med én eller to prosessorer deler de én tråd. Serveren logger valget ved oppstart:

```
Tråder for 4 prosessorer: Hver dimensjon har 3 tråder for verdensgenerering, opptil 3 for lesing og 3 for lagring av chunker. I tillegg kommer opptil 3 tråder for pakkekoding og 4 for parallelt arbeid
```

Med en CPU-grense venter trådene til verdensgenerering når containeren er nær grensen. Da blir det mer CPU igjen til tickene mens spillerne når nytt terreng. Henger serveren med, kommer nytt terreng like fort som før. Gjør den ikke det, kommer det saktere: Med 20 spillere på 4 CPU-er, der 12 fløy, ble det laget omtrent en fjerdedel mindre, og serveren kjørte rundt 17 ticks i sekundet i stedet for 13. Uten en grense venter trådene aldri. I motsetning til antall tråder følger dette en grense du endrer mens serveren kjører.

Vil du at nytt terreng skal gå først, setter du `leave-cpu-for-ticks=false` i `calcite.properties`, eller `CALCITE_PROPERTY_LEAVE_CPU_FOR_TICKS=false`.

`chunk-workers` bestemmer fortsatt antall tråder for verdensgenerering. Antall tråder for lesing og lagring av chunker følger samme verdi opp til 10. Eldre utgaver tok utgangspunkt i alle prosessorene på verten og skriver ikke denne logglinjen. Sett da `chunk-workers` til én mindre enn CPU-grensen. For fire prosessorer bruker du `CALCITE_PROPERTY_CHUNK_WORKERS=3` eller, i et panel, `chunk-workers=3` i `calcite.properties`.

Med minst tre prosessorer fordeler serveren også naturlig spawning, tilfeldige tick, regn og snø på flere tråder når spillerne er langt fra hverandre, og logger `Parallelle regioner: på`. Vil du bestemme det selv, setter du `parallel-regions` eller `CALCITE_PROPERTY_PARALLEL_REGIONS` til `true` eller `false`.

### Ditt eget image {#your-own-image}

Imagene bygger på Debian 12 (glibc 2.36). Bruker du et annet basisimage, trenger du glibc 2.34 eller nyere, libcurl og CA-sertifikater for å kjøre filene i utgivelsesarkivene. I [Kom i gang](start.md#docker) finner du en `Dockerfile` som installerer dem.
