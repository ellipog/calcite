---
title: Minecraft-Server in Docker
description: Betreibe einen Minecraft-Server mit dem Image von Calcite in Docker oder Docker Compose. Einstellungen, Daten, Updates, Konsole und CPU-Grenzen sowie die Variablen der Eggs für Panels.
---

# Minecraft-Server in Docker

Das Docker-Image von Calcite führt einen Server für Minecraft: Java Edition in einem einzigen Container aus. Für Pterodactyl oder Pelican beginnst du mit der [Anleitung zum Egg](pterodactyl.md).

## Docker {#docker}

Das Image `ghcr.io/ellipog/calcite` gibt es für x86-64 und ARM64. So startest du den Server:

```sh
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

Das ist der neueste Nightly-Build. Für die neueste stabile Version verwende stattdessen `ghcr.io/ellipog/calcite:latest`. Sie passt zu dir, wenn dir ein Build, der eine Zeit lang nur Fehlerbehebungen erhalten hat, lieber ist als die neuesten Funktionen ([Nightly-Builds und stabile Versionen](start.md#nightlies-and-stable-releases)).

Mit `EULA=true` akzeptierst du die [Minecraft-EULA](https://aka.ms/MinecraftEULA). Ohne `EULA=true` liest der Server `eula.txt`. Hast du die EULA dort noch nicht akzeptiert, fordert er dich dazu auf und beendet sich. Der erste Start dauert länger, weil der Server die Vanilla-Daten von Mojang herunterlädt.

So stoppst du den Server:

```sh
docker stop -t 60 calcite
```

`docker stop` sendet SIGTERM. Wie beim Befehl `stop` speichert der Server die Welt und die Spielerdaten und beendet sich dann. Standardmäßig beendet Docker den Prozess nach 10 Sekunden zwangsweise. Bei einer großen Welt kann das Speichern länger dauern. Gib dem Server deshalb 60 Sekunden Zeit (`-t 60` oder wie oben `--stop-timeout 60` bei `docker run`).

### Tags {#tags}

| Tag | Bedeutung |
| --- | --- |
| `nightly` | Verweist immer auf den neuesten veröffentlichten Nightly-Build aus `main` |
| `nightly-2026-12-13`, `nightly-2026-12-17` | Ein bestimmter Nightly-Build |
| `latest` | Verweist immer auf die neueste stabile Version |
| `1.0` | Verweist immer auf die neueste stabile Version, deren Nummer mit 1.0 beginnt |
| `1.0.0` | Eine bestimmte stabile Version |
| `sha-<commit>` | Der Build zu einem Calcite-Commit, erkennbar an den ersten 7 Hexadezimalstellen der Commit-ID, etwa `sha-fb7e603` |

Unterstützt dein x86-64-Host den Befehlssatz x86-64-v3 einschließlich AVX2 nicht, hänge `-legacy` an den Tag an, etwa `ghcr.io/ellipog/calcite:nightly-legacy`, `latest-legacy` oder `nightly-2026-12-16-legacy`. Die `-legacy`-Varianten gibt es nur für AMD64 und nur für Releases mit einem Legacy-Archiv (`x86-64-v2`).

Verwende auf einem Server, auf dem bereits gespielt wird, einen Tag, der bei einem Build bleibt, etwa einen mit Datum oder `1.0.0`. So entscheidest du, wann er sich ändert. Wenn du exakt dasselbe Image brauchst, gib den Digest fest vor, etwa mit `ghcr.io/ellipog/calcite@sha256:<digest>`. Sichere die Welt, bevor du zu einem neuen Build wechselst. Eine stabile Version kann älter sein als der Nightly-Build, den du zuvor verwendet hast, und kann dann möglicherweise nicht alles lesen, was dieser gespeichert hat. Der Server warnt dich, wenn eine Welt zuletzt mit einem neueren Build geöffnet war.

Für ein Update stoppst und entfernst du den Container. Starte ihn dann mit dem neuen Tag und demselben Volume neu:

```sh
docker pull ghcr.io/ellipog/calcite:nightly-2026-12-13
docker stop -t 60 calcite
docker rm calcite
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly-2026-12-13
```

### Einstellungen {#settings}

Bei jedem Start übernimmt der Server diese Umgebungsvariablen in `server.properties`. Sie haben Vorrang vor den Werten in der Datei.

| Variable | Schlüssel in `server.properties` |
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

`EULA=true` schreibt `eula=true` in `eula.txt`. Lässt du die Variable weg, bleibt `eula.txt` unverändert.

Für alle weiteren Schlüssel verwendest du `SERVER_PROPERTY_<KEY>` für `server.properties` und `CALCITE_PROPERTY_<KEY>` für `calcite.properties`. Der Schlüssel wird in Kleinbuchstaben umgewandelt. Aus `__` wird `.` und aus `_` wird `-`.

| Variable | Eintrag |
| --- | --- |
| `SERVER_PROPERTY_ENABLE_QUERY=true` | `enable-query=true` in `server.properties` |
| `SERVER_PROPERTY_QUERY__PORT=25565` | `query.port=25565` in `server.properties` |
| `CALCITE_PROPERTY_CHUNK_WORKERS=4` | `chunk-workers=4` in `calcite.properties` |
| `CALCITE_PROPERTY_HOT_RESTART=false` | `hot-restart=false` in `calcite.properties` |

Für Schlüssel ohne Umgebungsvariable gilt der Wert aus der Datei. Du kannst die Dateien also auch direkt im Volume bearbeiten. Eine Übersicht findest du unter [Konfiguration](configuration.md).

Wenn du `SERVER_PORT` änderst, gib den neuen Port frei, zum Beispiel mit `-e SERVER_PORT=25570 -p 25570:25570`.

`SERVER_PROPERTY_*` und `CALCITE_PROPERTY_*` werden nach den oben aufgeführten Variablen angewendet. Deshalb hat `SERVER_PROPERTY_SERVER_PORT` Vorrang vor `SERVER_PORT`.

### Daten {#data}

Unter `/data` liegen alle Serverdateien, also die Welt, `server.properties`, `calcite.properties`, `eula.txt`, die Spielerlisten und `logs/`. Der Server läuft als Benutzer `calcite` mit der UID 1000 und der GID 1000. Bei einem benannten Volume wie oben brauchst du nichts weiter zu tun. Wenn du dort einen eigenen Ordner einhängst, muss die UID 1000 darin schreiben dürfen:

```sh
mkdir data
sudo chown 1000:1000 data
docker run -d -it --name calcite -p 25565:25565 -v "$PWD/data:/data" -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

Der Server schreibt nur nach `/data`. Deshalb läuft der Container auch mit `--read-only`.

### Zustandsprüfung {#health}

Der Healthcheck des Images verbindet sich über `127.0.0.1` mit dem Serverport. `docker ps` zeigt `health: starting` an, bis der Server Verbindungen annimmt, danach `healthy`. Nimmt er fünf Minuten nach dem Start noch keine Verbindungen an oder später keine mehr, zeigt `docker ps` den Status `unhealthy`.

### Konsole {#the-console}

Mit `docker attach calcite` öffnest du die Serverkonsole, wenn du den Container wie oben mit `-it` gestartet hast. Dort kannst du Befehle wie `op <player>` oder `stop` eingeben. Mit Strg+P und anschließend Strg+Q verlässt du die Konsole, während der Server weiterläuft. Strg+C stoppt den Server. Ohne `-it` kannst du mit `docker logs -f calcite` die Ausgabe verfolgen, aber keine Befehle eingeben. `docker exec` startet einen neuen Prozess im Container und öffnet keine Verbindung zur Serverkonsole.

Mit `-it` verwenden die Konsole und `docker logs` das Calcite-Format. Ohne TTY schreibt Calcite die Logzeilen im Vanilla-Format. Mit `CALCITE_PROPERTY_CONSOLE_STYLE=vanilla` erhältst du das Vanilla-Format auch mit `-it`.

Du kannst auch RCON verwenden. Das Image enthält keinen RCON-Client. Verwende einen Client auf dem Host und gib den Port nur auf der Loopback-Adresse des Hosts frei:

```sh
docker run -d -it --name calcite -p 25565:25565 -p 127.0.0.1:25575:25575 -v calcite-data:/data \
  -e EULA=true -e SERVER_PROPERTY_ENABLE_RCON=true -e SERVER_PROPERTY_RCON__PASSWORD=change-me \
  --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

## Docker Compose {#docker-compose}

Speichere den folgenden Inhalt als `compose.yaml`. Die Datei findest du auch im Repository unter [`docker/compose.yaml`](https://github.com/ellipog/calcite/blob/main/docker/compose.yaml).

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

Führe die Befehle im Ordner mit `compose.yaml` aus:

```sh
docker compose up -d
docker compose attach calcite
docker compose down
```

Ändere für ein Update den Tag unter `image:` und führe dann `docker compose pull` und `docker compose up -d` aus. Trage die Variablen aus dem Abschnitt [Einstellungen](#settings) unter `environment:` ein.

## Pterodactyl und Pelican {#pterodactyl-and-pelican}

Für jedes Panel gibt es ein eigenes Egg:

- Pterodactyl: [`docker/eggs/pterodactyl/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json)
- Pelican: [`docker/eggs/pelican/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json)

Wie du das Egg importierst und damit einen Server erstellst, zeigt [Egg für Pterodactyl und Pelican](pterodactyl.md) Schritt für Schritt. Die Server laufen in `ghcr.io/ellipog/calcite-runtime:bookworm`. Bei der Installation wird Calcite von GitHub Releases heruntergeladen.

Ein Egg, das du vor 1.0 importiert hast, kennt keine stabilen Versionen. Eine Installation mit `CALCITE_BUILD=release` schlägt damit fehl. Importiere zuerst das neue Egg darüber.

| Variable | Standardwert | Wirkung |
| --- | --- | --- |
| `MINECRAFT_VERSION` | `latest` | `latest` installiert den neuesten Nightly-Build aus `main`. Gibst du eine Minecraft-Version an, für die es Calcite-Builds gibt, etwa `26.3`, erhältst du den neuesten Build für diese Version. Gibt es dafür keine Builds, schlägt die Installation fehl und zeigt die verfügbaren Versionen an |
| `CALCITE_BUILD` | `latest` | Mit einem Tag wie `1.0.0`, `nightly-2026-12-13` oder `nightly-26.3` installierst du genau diesen Build, unabhängig von `MINECRAFT_VERSION`. `release` installiert die neueste stabile Version. Bei `latest` entscheidet `MINECRAFT_VERSION` |
| `CALCITE_CPU` | `auto` | Auf x86-64 prüft `auto`, ob der Host x86-64-v3 unterstützt, und wählt andernfalls Legacy. `standard` erzwingt x86-64-v3, `legacy` erzwingt x86-64-v2. Auf ARM64 hat die Einstellung keine Wirkung |

Installiere den Server neu, wenn du `CALCITE_CPU` geändert hast. Fehlt bei einem älteren Release wie 26.3 das Legacy-Archiv, wähle ein Release mit diesem Archiv oder verwende `standard` nur auf einem Host mit x86-64-v3.

Bei jedem Start setzt das Egg in `server.properties` den Wert von `server-ip` auf `0.0.0.0` und die Werte von `server-port` und `query.port` auf den Port, den das Panel dem Server zugewiesen hat.

Für ein Update installierst du den Server über seine Einstellungen neu. Dabei erhältst du das unter `CALCITE_BUILD` angegebene Release oder den neuesten Build für `MINECRAFT_VERSION`. Die Neuinstallation ersetzt das Serverprogramm und behält die Welt und die Konfigurationsdateien bei. Schlägt sie fehl, bleibt die bisherige Calcite-Version erhalten. Sichere die Welt, bevor du `MINECRAFT_VERSION` änderst. Minecraft unterstützt es nicht, eine Welt mit einer älteren Version zu öffnen als der, die sie zuletzt gespeichert hat. Die Builds für 26.3 enthalten keine `libwasmtime.so`, die WASM-Plugins benötigen. Bei einer Neuinstallation mit 26.3 wird diese Datei daher entfernt.

Beim ersten Start fordert dich das Panel auf, die EULA zu akzeptieren. Falls `calcite.properties` noch fehlt, legt die Erstinstallation die Datei mit folgendem Inhalt an:

```properties
console-style=vanilla
auto-update=off
```

Ändere die Werte im Dateimanager des Panels. Bei einer Neuinstallation bleiben sie erhalten. Für [Hot Restarts](../hosting.md#hot-restarts), den Heartbeat und das Hochladen von Profilen gelten die Standardeinstellungen von Calcite. Alle drei sind aktiviert.

Auf Servern, die mit einer älteren Version des Eggs installiert wurden, stehen `heartbeat=false`, `profile-upload=false` und `hot-restart=false` in `calcite.properties`. Bei einer Neuinstallation bleiben diese Einträge erhalten. Im Installationslog siehst du, welche davon vorhanden sind. Um die Funktionen zu aktivieren, entferne die entsprechenden Zeilen und starte den Server neu.

### Hot Restarts im Panel {#hot-restarts-on-a-panel}

Mit `restart` in der Konsole löst du einen Hot Restart aus. Der Container läuft weiter, die Spieler bleiben verbunden und sowohl die Konsole als auch die Stopp-Schaltfläche im Panel steuern den neuen Prozess. Um zu einem neuen Build zu wechseln, lade ihn unter einem anderen Namen hoch, benenne ihn im Dateimanager in `calcite` um und führe `restart` aus. Versuchst du, die laufende Datei `calcite` zu überschreiben, erscheint die englische Fehlermeldung „Text file busy“. Geht beim Hochladen das Ausführungsrecht verloren, stellt der Server es beim Neustart wieder her. Bei älteren Builds schlägt der Neustart dann fehl und der bisherige Build läuft weiter.

### Automatische Updates im Panel {#auto-update-on-a-panel}

Automatische Updates sind im Panel zunächst deaktiviert, weil das Egg den Server über eine Neuinstallation aktualisiert. Um sie zu aktivieren, setze `auto-update=apply` in `calcite.properties` und starte den Server neu. Calcite lädt dann den neuesten Nightly-Build für seine Minecraft-Version herunter, oder die neueste stabile Version, wenn eine solche läuft, prüft die SHA-256-Prüfsumme, sichert das alte Programm und `libwasmtime.so` als `calcite.prev` und `libwasmtime.so.prev` und wechselt per Hot Restart zum neuen Build. Mit `auto-update=check` erhältst du nur einen Hinweis in der Konsole, wenn ein neuer Build verfügbar ist. Die Builds für 26.3 unterstützen keine automatischen Updates.

- `update check` zeigt in der Konsole den laufenden Build an. In `.calcite-build` bleibt der Tag der Installation stehen. Nach einem Update verweist er daher auf einen älteren Build.
- Ein Update ersetzt `calcite` und `libwasmtime.so`. Eine Neuinstallation ersetzt auch die Hinweisdateien.
- Bei einer Neuinstallation bestimmen `MINECRAFT_VERSION` und `CALCITE_BUILD` die Version. Lass `CALCITE_BUILD` auf `latest` oder `release`, sonst kehrst du bei einer Neuinstallation zu dem dort angegebenen Build zurück.

## Einschränkungen {#limits}

### Hot Restart und automatische Updates {#hot-restart-and-auto-update}

[Hot Restarts](../hosting.md#hot-restarts) sind im Image und in den Eggs aktiviert. Im Image gehört Calcite unter `/opt/calcite` dem Benutzer root. Der Server kann das Programm daher nicht ersetzen. Mit `restart` oder `docker kill --signal USR2 calcite` startest du dasselbe Programm erneut. Um ohne neuen Container zu einem neuen Build zu wechseln, lege ihn auf dem Volume ab und setze `CALCITE_PROPERTY_RESTART_BINARY=/data/calcite`. Ältere Images haben `hot-restart=false` in `calcite.properties` geschrieben. Auf einem bestehenden Volume bleibt diese Zeile erhalten. Entferne sie oder starte den Container mit `-e CALCITE_PROPERTY_HOT_RESTART=true`, um Hot Restarts zu aktivieren.

Automatische Updates sind im Image und in den Eggs deaktiviert. Der Image-Tag oder die Variablen des Eggs bestimmen die Version. Das Image trägt `auto-update=off` nur ein, wenn die Einstellung in `calcite.properties` fehlt. Ein eigener Wert bleibt also erhalten. Die Builds für 26.3 unterstützen keine automatischen Updates. Im Image führt `auto-update=apply` allein zur englischen Fehlermeldung „binary folder /opt/calcite isn't writable“. Damit sich der Server selbst aktualisieren kann, kopiere das Programm einmal auf das Volume und richte Neustarts so ein, dass sie diese Kopie verwenden:

```sh
docker exec calcite cp /opt/calcite/calcite /opt/calcite/libwasmtime.so /data/
```

Starte den Container dann mit `-e CALCITE_PROPERTY_RESTART_BINARY=/data/calcite -e CALCITE_PROPERTY_AUTO_UPDATE=apply`. Bei jedem Containerstart läuft zuerst das Programm aus dem Image. Sobald ein neuerer Build verfügbar ist, lädt es dessen Programm und `libwasmtime.so` nach `/data` herunter und wechselt per Hot Restart zum neuen Build. Spätere Neustarts führen `/data/calcite` aus. Ein neuer Image-Tag ändert also nur das zuerst gestartete Programm. Für Hosting-Panels siehe [Automatische Updates im Panel](#auto-update-on-a-panel).

### CPU-Limits {#cpu-limits}

Calcite passt die Größe seiner Threadpools an die Zahl der nutzbaren Prozessoren an. Das sind alle Prozessoren des Hosts oder weniger, wenn du ein CPU-Limit (`--cpus 4` oder 400 % im Panel) oder eine feste CPU-Zuordnung (`--cpuset-cpus 0-3`) festlegst. Calcite rundet auf, sodass `--cpus 2.5` als 3 zählt. Es liest das Limit für die Threadpools einmal beim Start ein. Änderst du es im laufenden Container, musst du den Server neu starten, damit sich die Poolgrößen ändern. Bei einem Limit von vier CPUs verwendet Calcite pro Dimension 3 Threads für die Weltgenerierung sowie jeweils bis zu 3 zum Lesen und 3 zum Speichern von Chunks. Insgesamt kodieren bis zu 3 Threads Pakete (1 für kleine und bis zu 2 für größere Stapel, bei einem Limit von 1 oder 2 CPUs nur 1 gemeinsamer Thread). Beim Start erscheint im englischen Log zum Beispiel diese Zeile:

```
Threads for 4 processors: per dimension 3 world generators and up to 3 chunk readers and 3 savers; up to 3 packet encoders; 4 for parallel work
```

Wenn sich der Container seinem CPU-Limit nähert, warten die Threads für die Weltgenerierung. So bleibt mehr Rechenzeit für Ticks, wenn Spieler neues Gelände erkunden. Solange der Server mithält, entsteht neues Gelände genauso schnell wie zuvor. Bei Überlastung dauert es länger. Bei 20 Spielern auf 4 CPUs, davon 12 im Flug, entstand etwa ein Viertel weniger Gelände. Dafür schaffte der Server rund 17 statt 13 Ticks pro Sekunde. Ohne Limit warten die Threads nie. Anders als die Größe der Threadpools passt sich dieses Verhalten auch im laufenden Betrieb an ein geändertes Limit an.

Soll die Generierung von Gelände Vorrang haben, setze `leave-cpu-for-ticks=false` in `calcite.properties` oder verwende `CALCITE_PROPERTY_LEAVE_CPU_FOR_TICKS=false`.

`chunk-workers` bestimmt weiterhin die Zahl der Threads für die Weltgenerierung. Die Zahl der Threads zum Lesen und Speichern von Chunks richtet sich bis zu einer Obergrenze von 10 ebenfalls danach. Ältere Builds bemessen ihre Threadpools nach den Prozessoren des Hosts und schreiben die obige Zeile nicht ins Log. Setze `chunk-workers` bei diesen Builds um eins niedriger als das CPU-Limit. Verwende bei 4 CPUs `CALCITE_PROPERTY_CHUNK_WORKERS=3` oder im Panel `chunk-workers=3` in `calcite.properties`.

Ab drei Prozessoren verteilt der Server auch das Spawnen von Kreaturen, zufällige Ticks und die Verarbeitung von Regen und Schnee auf mehrere Threads, wenn Spieler weit voneinander entfernt sind. Im englischen Log steht dann `Parallel regions: on`. Um selbst darüber zu entscheiden, setze `parallel-regions` auf `true` oder `false` oder verwende `CALCITE_PROPERTY_PARALLEL_REGIONS`.

### Eigenes Image {#your-own-image}

Die Images basieren auf Debian 12 (glibc 2.36). Auf einem anderen Basis-Image benötigen die Release-Archive glibc 2.34 oder neuer, libcurl und die CA-Zertifikate. Unter [Erste Schritte](start.md#docker) findest du ein `Dockerfile`, das diese Abhängigkeiten installiert.
