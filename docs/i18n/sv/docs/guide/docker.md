---
title: Minecraft-server i Docker
description: Kör en Minecraft-server i Docker eller Docker Compose med Calcites avbildning. Inställningar, data, uppdateringar, konsolen och CPU-gränser, och variablerna i panelernas ägg.
---

# Minecraft-server i Docker

Calcites Docker-avbildning kör en server för Minecraft: Java Edition i en enda container. Använder du Pterodactyl eller Pelican börjar du med [guiden till ägget](pterodactyl.md).

## Docker {#docker}

Avbildningen är `ghcr.io/ellipog/calcite`, för x86-64 och ARM64:

```sh
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

Det är den senaste nightlyn. Vill du ha den senaste stabila versionen använder du `ghcr.io/ellipog/calcite:latest` i stället. Den är för dig som hellre vill ha en version som bara har fått rättningar ett tag än de senaste funktionerna ([Nightlyer och stabila versioner](start.md#nightlies-and-stable-releases)).

`EULA=true` godkänner [Minecrafts EULA](https://aka.ms/MinecraftEULA). Utan `EULA=true` läser servern `eula.txt`. Om du inte har godkänt EULA:n där ber den dig att godkänna den och stoppar. Första starten laddar ner vanillas data från Mojang, så den tar längre tid än de följande.

För att stoppa den:

```sh
docker stop -t 60 calcite
```

`docker stop` skickar SIGTERM, som stoppar servern som `stop` gör: den sparar världen och spelarna och avslutar sedan. Docker dödar den efter 10 sekunder om inget annat anges, och en stor värld kan ta längre tid än så att spara, så ge den 60 (`-t 60`, eller `--stop-timeout 60` på `docker run` som ovan).

### Taggar {#tags}

| Tagg | Vad det är |
| --- | --- |
| `nightly` | Följer den senaste publicerade nightly-versionen från `main` |
| `nightly-2026-12-13`, `nightly-2026-12-17` | En viss nightly |
| `latest` | Följer den senaste stabila versionen |
| `1.0` | Följer den senaste stabila versionen som börjar med 1.0 |
| `1.0.0` | En viss stabil version |
| `sha-<commit>` | Bygget av en Calcite-commit, efter dess första 7 hexsiffror, som `sha-fb7e603` |

På x86-64-värdar utan stöd för x86-64-v3 (inklusive AVX2), sätt `-legacy` efter taggen, som i `ghcr.io/ellipog/calcite:nightly-legacy`, `latest-legacy` eller `nightly-2026-12-16-legacy`. Varianterna med `-legacy` finns bara för AMD64 och bara för versioner som har ett Legacy-arkiv (`x86-64-v2`).

På en server där folk spelar bör du använda en tagg som stannar på en och samma version, till exempel en daterad tagg eller `1.0.0`. Då bestämmer du själv när den byts. Lås avbildningens digest, som i `ghcr.io/ellipog/calcite@sha256:<digest>`, om du behöver exakt samma avbildning. Säkerhetskopiera världen innan du byter till en ny version. En stabil version kan vara äldre än nightlyn du körde innan, och kan då kanske inte läsa allt som nightlyn har sparat. Servern varnar när en värld senast öppnades med en nyare version.

För att uppdatera, stoppa och ta bort containern och starta den igen från den nya taggen med samma volym:

```sh
docker pull ghcr.io/ellipog/calcite:nightly-2026-12-13
docker stop -t 60 calcite
docker rm calcite
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly-2026-12-13
```

### Inställningar {#settings}

De här miljövariablerna skrivs in i `server.properties` vid varje start, och vinner över det som står i filen:

| Variabel | Nyckel i `server.properties` |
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

`EULA=true` skriver `eula=true` i `eula.txt`. Om den inte är satt lämnas `eula.txt` som den är.

Alla andra nycklar går genom `SERVER_PROPERTY_<KEY>` för `server.properties` och `CALCITE_PROPERTY_<KEY>` för `calcite.properties`. Nyckeln skrivs med små bokstäver, `__` blir `.` och `_` blir `-`:

| Variabel | Sätter |
| --- | --- |
| `SERVER_PROPERTY_ENABLE_QUERY=true` | `enable-query=true` i `server.properties` |
| `SERVER_PROPERTY_QUERY__PORT=25565` | `query.port=25565` i `server.properties` |
| `CALCITE_PROPERTY_CHUNK_WORKERS=4` | `chunk-workers=4` i `calcite.properties` |
| `CALCITE_PROPERTY_HOT_RESTART=false` | `hot-restart=false` i `calcite.properties` |

Nycklar som ingen variabel sätter behåller det som står i filerna, så du kan också redigera dem i volymen. [Inställningar](configuration.md) listar dem.

Om du ändrar `SERVER_PORT`, publicera den porten i stället: `-e SERVER_PORT=25570 -p 25570:25570`.

`SERVER_PROPERTY_*` och `CALCITE_PROPERTY_*` tillämpas efter variablerna ovan, så `SERVER_PROPERTY_SERVER_PORT` vinner över `SERVER_PORT`.

### Data {#data}

Serverns filer ligger i `/data`: världen, `server.properties`, `calcite.properties`, `eula.txt`, spelarlistorna och `logs/`. Servern körs som användaren `calcite`, uid 1000 och gid 1000. En namngiven volym, som ovan, behöver inget mer. En egen mapp som monteras där måste vara skrivbar för uid 1000:

```sh
mkdir data
sudo chown 1000:1000 data
docker run -d -it --name calcite -p 25565:25565 -v "$PWD/data:/data" -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

Servern skriver bara till `/data`, så containern fungerar också med `--read-only`.

### Hälsokontroll {#health}

Avbildningens hälsokontroll ansluter till serverns port på `127.0.0.1`. `docker ps` visar `health: starting` tills servern tar emot anslutningar, och sedan `healthy`. Om den inte tar emot anslutningar fem minuter efter starten, eller slutar ta emot dem senare, visar `docker ps` `unhealthy`.

### Konsolen {#the-console}

`docker attach calcite` öppnar serverns konsol när containern startades med `-it`, som i kommandona ovan. Skriv kommandon där, som `op <player>` eller `stop`. Ctrl+P och sedan Ctrl+Q lämnar den med servern igång, och Ctrl+C stoppar servern. Utan `-it` visar `docker logs -f calcite` utdata, och du kan inte skriva kommandon. `docker exec` startar en ny process i containern, inte serverns konsol.

Med `-it` visar konsolen och `docker logs` Calcites eget utseende. Utan TTY använder Calcite vanillas loggrader. `CALCITE_PROPERTY_CONSOLE_STYLE=vanilla` ger vanillas rader även med `-it`.

RCON fungerar också. Avbildningen har ingen RCON-klient, så använd en på värden, och publicera porten bara på värdens loopback-adress:

```sh
docker run -d -it --name calcite -p 25565:25565 -p 127.0.0.1:25575:25575 -v calcite-data:/data \
  -e EULA=true -e SERVER_PROPERTY_ENABLE_RCON=true -e SERVER_PROPERTY_RCON__PASSWORD=change-me \
  --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

## Docker Compose {#docker-compose}

Spara det här som `compose.yaml`. Det är [`docker/compose.yaml`](https://github.com/ellipog/calcite/blob/main/docker/compose.yaml) i repot.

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

I mappen med `compose.yaml`:

```sh
docker compose up -d
docker compose attach calcite
docker compose down
```

För att uppdatera, ändra taggen i `image:` och kör sedan `docker compose pull` och `docker compose up -d`. Inställningar läggs under `environment:` som i [Inställningar](#settings).

## Pterodactyl och Pelican {#pterodactyl-and-pelican}

Varje panel har ett eget ägg:

- Pterodactyl: [`docker/eggs/pterodactyl/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json)
- Pelican: [`docker/eggs/pelican/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json)

[Ägg för Pterodactyl och Pelican](pterodactyl.md) visar steg för steg hur du importerar det och skapar en server. Servrarna körs i `ghcr.io/ellipog/calcite-runtime:bookworm`, och installationen laddar ner Calcite från GitHub Releases.

Ett egg som importerades före 1.0 känner inte till stabila versioner, och en installation med `CALCITE_BUILD=release` misslyckas. Importera det nya egget över det först.

| Variabel | Standard | Vad den gör |
| --- | --- | --- |
| `MINECRAFT_VERSION` | `latest` | `latest` installerar den senaste nightly-versionen från `main`. En Minecraft-version som Calcite har byggen för, som `26.3`, installerar den versionens senaste bygge. För en version utan byggen misslyckas installationen och listar de versioner som finns |
| `CALCITE_BUILD` | `latest` | En tagg, som `1.0.0`, `nightly-2026-12-13` eller `nightly-26.3`, installerar den versionen, oavsett vad `MINECRAFT_VERSION` säger. `release` installerar den senaste stabila versionen. `latest` lämnar valet till `MINECRAFT_VERSION` |
| `CALCITE_CPU` | `auto` | På x86-64 kontrollerar `auto` om x86-64-v3 stöds och väljer Legacy om det inte gör det. `standard` tvingar fram x86-64-v3; `legacy` tvingar fram x86-64-v2. Det påverkar inte ARM64 |

Installera om efter att du ändrat `CALCITE_CPU`. Om en äldre version som 26.3 saknar Legacy-arkiv, välj en version som har ett, eller använd `standard` bara på en värd med x86-64-v3.

Vid varje start sätter ägget `server-ip` till `0.0.0.0`, och `server-port` och `query.port` till serverns porttilldelning, i `server.properties`.

För att uppdatera, installera om servern från dess inställningar. En ominstallation installerar den version som `CALCITE_BUILD` anger, och annars det senaste bygget för `MINECRAFT_VERSION`. Den ersätter serverprogrammet och behåller världen och konfigurationsfilerna. Om en ominstallation misslyckas behåller servern den Calcite den hade. Säkerhetskopiera världen innan du ändrar `MINECRAFT_VERSION`: Minecraft stöder inte att en värld öppnas i en äldre version än den som senast sparade den. 26.3-byggena har ingen `libwasmtime.so`, som WASM-pluginer behöver, så en ominstallation till 26.3 tar bort den.

Vid första starten ber panelen dig att godkänna EULA:n. Första installationen skriver `calcite.properties`, om den saknas, med:

```properties
console-style=vanilla
auto-update=off
```

Ändra dem i panelens filhanterare. En ominstallation behåller dem. [Hot restart](../hosting.md#hot-restarts), heartbeat och uppladdning av profiler behåller Calcites standardvärden (på).

Servrar som installerats med en tidigare version av ägget har `heartbeat=false`, `profile-upload=false` och `hot-restart=false` i `calcite.properties`, och en ominstallation behåller dem. Installationsloggen nämner de som finns. För att slå på dem, ta bort de raderna och starta om servern.

### Hot restart i en panel {#hot-restarts-on-a-panel}

`restart` i konsolen gör en hot restart av servern: containern förblir igång, spelarna förblir anslutna, och konsolen och panelens stoppknapp når den nya processen. För att köra ett nytt bygge, ladda upp det under ett annat namn och byt namn på det till `calcite` i filhanteraren, och kör sedan `restart`. Att skriva över den körande `calcite` misslyckas med ”Text file busy”. Om uppladdningen tappade filens körbit ger omstarten tillbaka den. Äldre byggen misslyckas med den omstarten och fortsätter köra.

### Automatisk uppdatering i en panel {#auto-update-on-a-panel}

Automatisk uppdatering är avstängd från början i en panel, eftersom ägget uppdateras genom ominstallation. För att slå på den, sätt `auto-update=apply` i `calcite.properties` och starta om servern. Calcite laddar då ner den senaste nightlyn för sin Minecraft-version, eller den senaste stabila versionen om den kör en, kontrollerar dess SHA-256, behåller det gamla programmet och `libwasmtime.so` som `calcite.prev` och `libwasmtime.so.prev`, och gör en hot restart till det nya. `auto-update=check` säger bara i konsolen att ett nytt bygge finns. 26.3-byggena har ingen automatisk uppdatering.

- `update check` i konsolen visar det bygge som körs. `.calcite-build` behåller taggen som installationen skrev, så efter en uppdatering anger den ett äldre bygge.
- En uppdatering ersätter `calcite` och `libwasmtime.so`. En ominstallation ersätter också licensfilerna.
- En ominstallation installerar det som `MINECRAFT_VERSION` och `CALCITE_BUILD` väljer. Behåll `CALCITE_BUILD` på `latest` eller `release`, annars går en ominstallation tillbaka till versionen den anger.

## Begränsningar {#limits}

### Hot restart och automatisk uppdatering {#hot-restart-and-auto-update}

[Hot restart](../hosting.md#hot-restarts) är på i avbildningen och äggen. I avbildningen ägs Calcite i `/opt/calcite` av root, så servern kan inte ersätta det: `restart`, eller `docker kill --signal USR2 calcite`, startar samma program igen. För att starta om till ett nytt bygge utan en ny container, lägg det på volymen och sätt `CALCITE_PROPERTY_RESTART_BINARY=/data/calcite`. Tidigare avbildningar skrev `hot-restart=false` i `calcite.properties`, och en befintlig volym behåller den raden. För att slå på hot restart där, ta bort raden eller starta containern med `-e CALCITE_PROPERTY_HOT_RESTART=true`.

Automatisk uppdatering är av i avbildningen och äggen: avbildningens tagg eller äggets variabler väljer versionen. Avbildningen skriver `auto-update=off` bara där `calcite.properties` inte anger den, så ett värde som du anger där står kvar. 26.3-byggena har ingen automatisk uppdatering. I avbildningen misslyckas `auto-update=apply` ensamt med ”binary folder /opt/calcite isn't writable”. För att låta den uppdatera sig själv, kopiera programmet till volymen en gång och peka omstarter mot det:

```sh
docker exec calcite cp /opt/calcite/calcite /opt/calcite/libwasmtime.so /data/
```

Starta sedan containern med `-e CALCITE_PROPERTY_RESTART_BINARY=/data/calcite -e CALCITE_PROPERTY_AUTO_UPDATE=apply`. Varje start av containern kör avbildningens program först. När ett nyare bygge finns laddar det ner byggets program och `libwasmtime.so` till `/data` och gör en hot restart till det. Senare omstarter startar `/data/calcite`, så en ny avbildningstagg ändrar bara det program som startar först. I en panel, se [Automatisk uppdatering i en panel](#auto-update-on-a-panel).

### CPU-gränser {#cpu-limits}

Calcite dimensionerar sina trådpooler efter de processorer den får använda: värdens, eller färre under en containers CPU-gräns (`--cpus 4`, eller 400 % i en panel) eller CPU-låsning (`--cpuset-cpus 0-3`). En gräns som inte är ett heltal avrundas uppåt, så `--cpus 2.5` blir 3. Gränsen läses en gång vid start, så att ändra en körande containers CPU-gräns kräver en omstart av servern för att gälla. Under en gräns på fyra CPU:er kör Calcite 3 arbetare för generering, upp till 3 chunkläsare och 3 som sparar per dimension, och upp till 3 paketkodare totalt (1 för små omgångar och upp till 2 för större; under en gräns på 1 eller 2 CPU:er, 1 delad kodare). Den loggar vad den valde vid start:

```
Trådar för 4 processorer: Varje dimension har 3 trådar för världsgenerering och upp till 3 för läsning och 3 för sparande av chunkar. Dessutom upp till 3 trådar för paketkodning och 4 för parallellt arbete
```

Under en CPU-gräns väntar arbetarna för generering när containern är nära gränsen, vilket lämnar mer CPU till tickarna medan spelarna når ny mark. Hinner servern med kommer ny mark lika snabbt som förut. Gör den inte det kommer den långsammare: med 20 spelare på 4 CPU:er, varav 12 flög, skapades ungefär en fjärdedel mindre, och servern körde runt 17 tickar i sekunden i stället för 13. Utan gräns väntar arbetarna aldrig. Till skillnad från trådpoolerna följer detta en gräns som du ändrar medan servern kör.

För att låta ny mark gå först, sätt `leave-cpu-for-ticks=false` i `calcite.properties`, eller `CALCITE_PROPERTY_LEAVE_CPU_FOR_TICKS=false`.

`chunk-workers` anger fortfarande arbetarna för generering, och chunkläsarna och de som sparar följer den upp till 10. Äldre byggen dimensionerade sina pooler efter värdens processorer och loggar inte den raden. På dem, sätt `chunk-workers` till en mindre än CPU-gränsen: `CALCITE_PROPERTY_CHUNK_WORKERS=3` för 4 CPU:er, eller `chunk-workers=3` i `calcite.properties` i en panel.

Med minst tre processorer fördelar servern även naturlig spawning, slumpmässiga tick, regn och snö på flera trådar när spelarna är långt ifrån varandra, och loggar `Parallella regioner: på`. Vill du bestämma själv sätter du `parallel-regions` eller `CALCITE_PROPERTY_PARALLEL_REGIONS` till `true` eller `false`.

### Din egen avbildning {#your-own-image}

Avbildningarna bygger på Debian 12 (glibc 2.36). På en annan basavbildning behöver versionsarkiven glibc 2.34 eller senare, libcurl och CA-certifikaten. [Kom igång](start.md#docker) har en `Dockerfile` som installerar dem.
