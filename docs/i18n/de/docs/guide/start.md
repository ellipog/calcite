---
title: Erste Schritte
description: Installiere einen Nightly-Build oder eine stabile Version oder kompiliere Calcite selbst. Starte dann deinen Server und tritt ihm in Minecraft bei.
---

# Erste Schritte

Installiere einen [Nightly-Build oder eine stabile Version](#nightlies-and-stable-releases) oder kompiliere Calcite selbst aus dem Quellcode. Sobald Calx installiert ist, reicht dafür ein einziger Befehl.

## Mit einem Befehl installieren {#install-it-with-one-command}

Öffne unter Windows PowerShell über das Startmenü und füge diesen Befehl ein:

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

Gib unter Linux diesen Befehl im Terminal ein:

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

Damit bekommst du den neuesten Nightly-Build. Für die neueste stabile Version ergänzt du unter Windows `-Release` und unter Linux `--release`:

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Release
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --release
```

Eine stabile Version passt zu dir, wenn dir ein Build, der eine Zeit lang nur Fehlerbehebungen erhalten hat, lieber ist als die neuesten Funktionen. Unter [Nightly-Builds und stabile Versionen](#nightlies-and-stable-releases) erfährst du, wie du später wechselst.

Das Installationsprogramm lädt den Build für deinen Prozessor herunter und prüft die SHA-256-Prüfsumme. Es fragt dich nach dem Installationsordner, nach Nightly-Builds oder stabilen Versionen, dem Servernamen und deinem Minecraft-Namen. Du legst fest, wer beitreten darf, und entscheidest, ob du der Minecraft-EULA zustimmst. Mit der Eingabetaste übernimmst du den jeweiligen Vorschlag. Wenn du weitere Einstellungen vornehmen möchtest, kannst du auch Spielmodus, Schwierigkeit, Welttyp, Seed, Spielerlimit, Sichtweite und Port festlegen. Belegt ein anderer Server bereits Port 25565, schlägt das Programm den nächsten freien Port vor. Am Ende zeigt es dir die Serveradresse an oder erklärt, warum der Server nicht starten konnte. Die Leiste unten im Serverfenster gehört zu [`console-dashboard`](console.md#the-dashboard). Wie andere deinen Server erreichen, erfährst du unter [Minecraft-Server für Freunde](friends.md).

- Unter Windows landet der Server im Ordner `calcite` in deinem Benutzerverzeichnis. Auf dem Desktop und im Startmenü findest du jeweils eine Verknüpfung. Du brauchst keine Administratorrechte.
- Unter Linux liegt der Server in `~/calcite`. Mit systemd kann er im Hintergrund laufen und beim Hochfahren automatisch starten. Mit `~/calcite/manage` startest und stoppst du ihn, verfolgst das Log und führst Konsolenbefehle aus. Installierst du ihn als root, erhält er ein eigenes Benutzerkonto namens `calcite` und einen Systemdienst. Die Dateien liegen dann in `/opt/calcite` und der Befehl lautet `sudo /usr/local/bin/calcite`.

Führe denselben Installationsbefehl erneut aus, um Calcite zu aktualisieren. Stoppe unter Windows zuerst den Server. Deine Welt, Einstellungen, Spielerlisten und Plugins bleiben erhalten. Du kannst auch `update` in die Serverkonsole eingeben. Wenn du automatische Updates aktivierst, installiert Calcite neue Builds für dieselbe Minecraft-Version, sobald niemand mehr online ist. Zu einer neuen Minecraft-Version wechselt Calcite nie automatisch, da Plugins und Datenpakete damit möglicherweise nicht funktionieren. Dafür gibt es den Befehl `upgrade` ([Updates und Upgrades](configuration.md#updates-and-upgrades)).

Mit Optionen kannst du die Installation ohne Rückfragen ausführen und beliebige Einstellungen aus `server.properties` vorgeben. Mit `-AcceptEula` oder `--accept-eula` stimmst du der [Minecraft-EULA](https://aka.ms/MinecraftEULA) zu. Alle Optionen findest du unter Linux mit `--help` und unter Windows am Anfang des [PowerShell-Skripts](https://calcitemc.com/install.ps1).

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Yes -AcceptEula -Dir D:\server -Set max-players=8,gamemode=creative
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --yes --accept-eula --dir ~/server --set max-players=8 --set gamemode=creative
```

Zum Deinstallieren führst du unter Linux `~/calcite/manage uninstall` aus. Hast du Calcite als root installiert, verwende `sudo /usr/local/bin/calcite uninstall`. Stoppe unter Windows den Server und öffne `uninstall.cmd` im Serverordner oder führe den folgenden Befehl aus. Wenn du einen anderen Ordner gewählt hast, gib ihn mit `-Dir` an.

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Uninstall
```

Auf beiden Systemen wirst du gefragt, ob du auch die Welt, Einstellungen und Plugins löschen möchtest. Sie bleiben erhalten, solange du nicht `delete` eingibst.

## Nightly-Builds und stabile Versionen {#nightlies-and-stable-releases}

- **Ein Nightly-Build** entsteht jede Nacht aus dem neuesten Commit auf `main`, der alle Tests bestanden hat. Er enthält die neuesten Funktionen und Fehlerbehebungen, trägt das Datum im Namen, etwa `nightly-2026-12-24`, und bleibt 30 Tage lang verfügbar.
- **Eine stabile Version** hat eine Versionsnummer, etwa Calcite 1.0.0. Versionen, die mit denselben zwei Zahlen beginnen, etwa 1.0.1, ergänzen nur Fehlerbehebungen.

Neue stabile Versionen erscheinen samstags. Eine Woche zuvor werden sie von `main` abgezweigt und erhalten in dieser Woche nur Fehlerbehebungen. Eine Version wie 1.0.1 erscheint zwischendurch nur bei einem Absturz, Datenverlust oder einer Sicherheitslücke und nur für die neueste stabile Version.

Für eine neue Minecraft-Version gibt es zuerst einen Nightly-Build, meist innerhalb weniger Stunden. Die stabile Version folgt ein paar Tage später an einem beliebigen Wochentag, sobald Calcite der neuen Version entspricht, alte Welten sauber aktualisiert werden und der Nightly-Build zwei bis drei Tage lang ohne Absturz oder verlorene Welt im Einsatz war. Die letzte stabile Version für die alte Minecraft-Version kannst du weiterhin herunterladen, sie erhält aber keine Updates mehr.

`update` und automatische Updates holen auf einem Nightly-Build neuere Nightly-Builds und auf einer stabilen Version neuere stabile Versionen. Um einen Server von Nightly-Builds auf stabile Versionen umzustellen, sichere seine Welt. Gib dann Folgendes in der Konsole oder als Operator mit Stufe 4 im Spiel ein:

```text
update channel release
update
```

Mit `update channel nightly` kehrst du zu Nightly-Builds zurück. `update channel` zeigt, welchen Builds der Server folgt. Der Wechsel allein installiert nichts, das übernimmt `update`. Die Einstellung heißt `update-channel` und steht in `calcite.properties` ([Updates und Upgrades](configuration.md#updates-and-upgrades)).

- Ein Nightly-Build aus der Zeit vor 1.0 kennt noch keine stabilen Versionen. Gib zuerst `update` ein, um einen neueren Nightly-Build zu bekommen.
- Ein Nightly-Build enthält oft Änderungen, die noch in keiner stabilen Version stecken. `update` meldet das dann und installiert nichts. Der Server erhält die erste stabile Version, die alle diese Änderungen enthält.
- `update --force` installiert trotzdem die neueste stabile Version. Dieser Build ist älter als der Nightly-Build und kann möglicherweise nicht alles lesen, was dieser gespeichert hat. Der Server warnt dich, wenn eine Welt zuletzt mit einem neueren Build geöffnet war.

Einen bestimmten Build wählst du mit `update 1.0.0` oder `update nightly-2026-12-24`. Beim Installationsprogramm verwendest du `--build 1.0.0` und `-Build 1.0.0`. Für Docker und Hosting-Panels gibt es dafür [Tags](docker.md#tags) und [Variablen](docker.md#pterodactyl-and-pelican).

## Einen Nightly-Build herunterladen {#download-a-nightly}

Jede Nacht entstehen aus dem neuesten Commit auf `main`, der alle Tests bestanden hat, Builds für Windows, Linux und macOS (x86-64 und ARM64). Jede Vorabversion trägt ein Datum (`nightly-YYYY-MM-DD`), hat ein automatisch erstelltes Änderungsprotokoll und bleibt 30 Tage lang verfügbar. Auf [calcitemc.com/download](https://calcitemc.com/de/download) findest du die letzten Nightly-Builds und die stabilen Versionen. Bei [GitHub Releases](https://github.com/ellipog/calcite/releases) stehen zu jedem Build der Commit, das Änderungsprotokoll und die Prüfsummen. Über die folgenden festen Adressen bekommst du immer den neuesten Nightly-Build:

- [Windows (x86-64)](https://calcitemc.com/download/archive/calcite-windows-x64.zip)
- [Windows (ARM64)](https://calcitemc.com/download/archive/calcite-windows-arm64.zip)
- [Linux (x86-64)](https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz)
- [Linux (ARM64)](https://calcitemc.com/download/archive/calcite-linux-arm64.tar.gz)
- [macOS (Apple Silicon)](https://calcitemc.com/download/archive/calcite-macos-arm64.tar.gz)

Die neueste stabile Version liegt unter `release/`, etwa <https://calcitemc.com/download/archive/release/calcite-linux-x64.tar.gz>. Einen bestimmten Build findest du unter seinem Tag, etwa <https://calcitemc.com/download/archive/v1.0.0/calcite-linux-x64.tar.gz>. Die Dateien heißen gleich.

Die oben aufgeführten x86-64-Builds setzen einen Prozessor mit AVX2 voraus (x86-64-v3, ab Intel Haswell von 2013 oder AMD Excavator von 2015). Auf älteren Prozessoren, etwa in einem Notebook mit Ivy Bridge, brechen sie sofort wegen eines ungültigen Maschinenbefehls ab. Verwende dann den Legacy-Build für x86-64-v2:

- [Windows (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-windows-x64-v2.zip)
- [Linux (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-linux-x64-v2.tar.gz)

Unter Linux gibt `grep -c avx2 /proc/cpuinfo` auf einem Prozessor ohne AVX2 den Wert `0` aus. Auf einem Legacy-Server installieren `update` und `upgrade` ausschließlich Legacy-Builds.

Sichere deine Welt, bevor du sie mit einem neuen Build öffnest. Beim Entpacken entsteht der Ordner `calcite`. Er enthält den Server, die Wasmtime-Bibliothek für WASM-Plugins (`libwasmtime.so`, `wasmtime.dll` oder `libwasmtime.dylib`), `LICENSE`, `NOTICE`, `THIRD_PARTY.txt`, eine kurze Anleitung und unter Windows auch `start.cmd`. Lass die Wasmtime-Bibliothek im selben Ordner wie die Serverdatei. Die Builds für 26.3 unterstützen keine WASM-Plugins und enthalten die Bibliothek daher nicht. Starte den Server in diesem Ordner oder kopiere ihn dorthin, wo du die Serverdateien ablegen möchtest. Weiter geht es unter [Server starten](#start-it).

Auf der Downloadseite kannst du den [Server vorab einrichten](https://calcitemc.com/de/download#setup). Wähle eine Vorlage, etwa eine Überlebenswelt für Freunde oder eine flache Kreativwelt. Passe die Einstellungen an und trage ein, wer beitreten darf. Dein Browser erstellt das Archiv samt `server.properties`, `whitelist.json`, `ops.json`, `calcite.properties` und `server-icon.png`. Beim Entpacken erhältst du einen Ordner mit dem Namen deines Servers.

Unter Linux benötigst du für den Build:

- glibc mindestens in der Version, die in den Versionshinweisen steht,
- libcurl (`libcurl.so.4`) und die CA-Zertifikate des Systems. Calcite nutzt libcurl für HTTPS-Anfragen, um beim ersten Start die Vanilla-Daten herunterzuladen und im Online-Modus die Sitzungsserver von Mojang zu erreichen. Ohne libcurl scheitert der erste Start mit der Meldung „there's no HTTP client on this system for the request; on Linux, install libcurl“.

| System | Installation |
| --- | --- |
| Ubuntu ab 24.04, Debian 13 | `apt install libcurl4t64 ca-certificates` |
| Ubuntu 22.04, Debian 12 | `apt install libcurl4 ca-certificates` |
| Fedora, RHEL, Rocky, Alma | `dnf install libcurl ca-certificates` |
| Arch | `pacman -S curl ca-certificates` |

Bei Desktop-Installationen und den meisten Server-Images ist beides schon vorhanden. Bei minimalen Container-Images wie `ubuntu` und `debian` musst du beides nachinstallieren. Siehe [Docker](#docker).

Unter macOS (Apple Silicon) hat der Build eine Ad-hoc-Signatur. Wenn du das Archiv im Browser heruntergeladen hast, entferne vor dem Start das Quarantäneattribut:

```sh
xattr -dr com.apple.quarantine calcite
```

## Voraussetzungen zum Kompilieren {#what-you-need-to-build-it}

- Windows oder Linux (x86-64 oder ARM64) oder macOS auf Apple Silicon.
- [Calx](https://calxlang.com) mit clang und lld aus LLVM 18 oder neuer. Das Installationsprogramm von Calx bringt beide mit. Unter macOS nutzt es zusätzlich die Command Line Tools von Apple. Die Anleitung [Calx installieren](https://calxlang.com/guide/install/) erklärt, wie du sie bekommst.
- Git.
- Minecraft: Java Edition, um dem Server beizutreten.

## Calx installieren {#install-calx}

Unter Windows in PowerShell:

```powershell
irm https://calxlang.com/install.ps1 | iex
```

Unter Linux oder macOS:

```sh
curl -fsSL https://calxlang.com/install.sh | sh
```

## Calcite kompilieren {#build-calcite}

```sh
git clone https://github.com/ellipog/calcite
cd calcite
calx build --release src/calcite.calx -o server/calcite
```

Unter Windows gibst du als Dateinamen `server/calcite.exe` an. Verwende für den Betrieb den Release-Build. Ein Debug-Build ist um ein Vielfaches langsamer.

Mit `--verbose` siehst du beim Kompilieren die Aufrufe von clang und dem Linker. Mit `--timings` erfährst du, wie lange die einzelnen Schritte gedauert haben.

## Server starten {#start-it}

Wie Vanilla liest und schreibt Calcite seine Dateien in dem Ordner, in dem du den Server startest:

```sh
cd server
./calcite
```

Starte unter Windows `.\start.cmd` aus dem Archiv anstelle von `calcite.exe`. Lass beide Dateien im selben Ordner, damit das Skript die ausführbare Datei nach einem abgebrochenen Update wiederherstellen kann. Wenn dein Dienst oder Hosting-Panel eine ausführbare Datei verlangt, rufe das Skript über `cmd.exe /c` auf. Bei einer bestehenden Installation kopierst du das Skript aus einem neueren Windows-Archiv. Das integrierte Update installiert es nicht.

Bei einem neuen Server stellt `start.cmd` zuerst die Fragen aus der Installation, auch zur EULA, und startet dann den Server. Wenn du Argumente übergibst oder keine Tastatur verfügbar ist, etwa bei einem Dienst oder Hosting-Panel, entfallen die Rückfragen. Startest du das Skript per Doppelklick, bleibt das Fenster nach dem Serverstopp noch eine Minute offen. So kannst du nachlesen, warum der Server angehalten hat.

Bei allen anderen Startarten legt Calcite beim ersten Start `server.properties` und `eula.txt` an und beendet sich wie Vanilla. Die erste Datei enthält alle Vanilla-Einstellungen mit ihren Standardwerten. Einzige Ausnahme ist `white-list`, die ausgeschaltet ist. Wenn du der [Minecraft-EULA](https://aka.ms/MinecraftEULA) zustimmst, setze in `eula.txt` den Eintrag `eula=true` und starte den Server erneut. Dann führt Calcite folgende Schritte aus:

- Calcite schreibt die eigenen Einstellungen in `calcite.properties` ([Konfiguration](configuration.md)).
- Es liest die Vanilla-Daten aus der JAR-Datei des Minecraft-Clients. Hat der Launcher von Mojang, Prism Launcher oder die Modrinth App das Spiel installiert, nutzt Calcite die lokale Datei. Andernfalls lädt es nur die benötigten 5,6 MB der JAR-Datei von Mojang herunter, prüft sie anhand des hinterlegten Hashwerts und speichert sie in `cache/`.
- Es legt die leeren Dateien `banned-players.json`, `banned-ips.json`, `ops.json` und `whitelist.json` an.
- Es erstellt die Welt anhand von `level-seed` und `level-type` im Ordner `world/` oder in dem Ordner, den du mit `level-name` festgelegt hast.

Sobald der Server bereit ist, zeigt das Terminal eine Übersicht an. So sieht sie bei einem späteren Start auf Englisch aus:

```text
   calcite   Minecraft 26.4.1 · ready in 4.8 ms

  ›  Address    localhost:25565
  ›  Accounts   checked with Mojang
  ›  World      Default, 10 chunks in view, 10 simulated
  ›  Players    up to 20
```

Wenn die Ausgabe in eine Datei oder eine Pipe geht, wie bei Hosting-Panels üblich, schreibt Calcite genau dieselben Zeilen wie Vanilla ([Die Konsole](console.md)). Beim ersten Start erstellt Calcite den Startcache `cache/boot.bin`. Das dauert etwa eine Zehntelsekunde zusätzlich, mit Download etwa eine halbe Sekunde. Bei späteren Starts liest Calcite den Cache und nimmt innerhalb einer Zehntelsekunde Verbindungen an.

## Spieler zulassen {#let-players-in}

Die Whitelist ist standardmäßig ausgeschaltet (`white-list=false`). Damit kann jeder sofort beitreten. Du hast drei Möglichkeiten, den Zugang auf bestimmte Spieler zu beschränken:

- Gib in der Serverkonsole `whitelist on` und `whitelist add <name>` ein. Mit `op <name>` machst du jemanden zum Operator.
- Trage die Spieler ein, wenn du den [Server auf der Downloadseite einrichtest](https://calcitemc.com/de/download#setup). Die Seite fragt jeden Namen bei Mojang ab und erstellt `whitelist.json`. Für Spieler, die du als Operator markierst, erstellt sie außerdem `ops.json`.
- Setze in `server.properties` den Eintrag `white-list=true` und füge jeden Spieler in `whitelist.json` in dem Format hinzu, das Vanilla verwendet:

  ```json
  [{ "uuid": "069a79f4-44e9-4726-a5be-fca90e38aaf5", "name": "Notch" }]
  ```

Konsolenbefehle speichern die Listen sofort. Wenn du `whitelist.json` von Hand bearbeitest, führe anschließend `whitelist reload` aus oder starte den Server neu. Operatoren trägst du genauso in `ops.json` ein, zusätzlich mit einem `level`. Für `pregen` brauchst du Stufe 4 oder Zugriff auf die Konsole.

Unter [Minecraft-Server für Freunde](friends.md) erfährst du, wie du andere Computer im Heimnetz und Freunde über das Internet verbindest.

## Beitreten {#join}

Öffne in Minecraft „Mehrspieler“ und dann „Server hinzufügen“. Gib `localhost` ein, wenn du auf demselben Rechner spielst. Von einem anderen Rechner aus gibst du die Adresse des Serverrechners an. Calcite nutzt Port 25565, sofern du mit `server-port` keinen anderen festgelegt hast.

Gib zum Beenden `stop` in die Serverkonsole ein oder drücke Strg+C. Die Signale SIGTERM (von `docker stop`, `systemctl stop` und `kill`), SIGINT und SIGHUP beenden den Server auf dieselbe Weise. Er speichert die Welt und die Spielerdaten und beendet sich mit Status 0. Weitere Signale während des Herunterfahrens haben keine Wirkung, damit der Speichervorgang immer abgeschlossen wird.

## Docker {#docker}

Für Calcite gibt es ein eigenes Image, `ghcr.io/ellipog/calcite`, und Eggs für Pterodactyl und Pelican. Mehr dazu unter [Minecraft-Server in Docker](docker.md) und [Egg für Pterodactyl und Pelican](pterodactyl.md). Du kannst auch selbst ein Image auf einer anderen Basis erstellen.

Bei einem minimalen Image musst du libcurl und die CA-Zertifikate ergänzen. Dieses `Dockerfile` startet den neuesten Nightly-Build mit den Serverdateien in `/data`, oder die neueste stabile Version, wenn du `release/` vor den Dateinamen setzt. Je nach Wert von `TARGETARCH` wählt es `calcite-linux-x64.tar.gz` oder `calcite-linux-arm64.tar.gz`. So funktioniert dieselbe Datei auf x86-64 und ARM64:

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

Wie auf jedem System hält der Server beim ersten Start wegen der EULA an. Setze nach deiner Zustimmung `eula=true` in `data/eula.txt` und starte den Container erneut. `docker stop` sendet SIGTERM und wartet standardmäßig 10 Sekunden, bevor es den Server zwangsweise beendet. Bei großen Welten kann das Speichern länger dauern. Mit `--stop-timeout` bekommt der Server dafür eine Minute Zeit.

## Nächste Schritte {#next}

- [Konfiguration](configuration.md) erklärt die einzelnen Einstellungen.
- [Chunks vorgenerieren](../pregen.md) zeigt, wie du Chunks erzeugst, bevor jemand sie betritt.
- [Hinter einem Proxy](proxies.md) erklärt den Betrieb mit Velocity.
- [Umzug von Vanilla oder Paper](vanilla.md): So bringst du eine vorhandene Welt mit.
- [Minecraft-Server in Docker](docker.md): Das Image, Docker Compose und die Einstellungen.
- [Egg für Pterodactyl und Pelican](pterodactyl.md): So betreibst du den Server auf einem Hosting-Panel.
