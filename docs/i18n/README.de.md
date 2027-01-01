<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/logo/calcite-banner-dark.png">
    <img alt="Calcite" src="../../assets/logo/calcite-banner.png" width="100%">
  </picture>
</p>

Calcite ist ein Server für Minecraft: Java Edition 26.4.1 mit voller Vanilla-Parität, von Grund auf in [Calx](https://calxlang.com) geschrieben. Du kannst mit dem ganz normalen Minecraft-Client beitreten, und er spielt sich wie Mojangs eigener Server, während er dieselben Welten, Datenpakete und `server.properties` liest und schreibt.

[Download](https://calcitemc.com/de/download) · [Dokumentation](https://calcitemc.com/de/docs) · [Plugin-Store](https://calcitemc.com/de/plugins) · [Statistik](https://calcitemc.com/de/github) · [Discord](https://calcitemc.com/discord)

[English](../../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Español](README.es.md) · [Português](README.pt-BR.md) · [Norsk](README.nb.md) · [Svenska](README.sv.md) · Deutsch · [Polski](README.pl.md) · [Русский](README.ru.md)

## Funktionen

- **Überlebensmodus:** Mobs, Kämpfe, Redstone, Landwirtschaft, Handel, Verzauberungen, Überfälle, der Nether, das Ende und die Bosse funktionieren wie in Vanilla.
- **Welten:** Mit demselben Seed entsteht dasselbe Gelände wie in Vanilla. Du kannst eine Welt [von Vanilla zu Calcite und wieder zurück übertragen](https://calcitemc.com/de/docs/vanilla#moving-a-world). Sichere sie vorher.
- **Befehle und Datenpakete:** Calcite unterstützt die Vanilla-Befehle und Datenpakete mit Funktionen, Rezepten, Beutetabellen und Weltgenerierung.
- **Konten und Chat:** Online-Modus mit Mojang-Konten, signierter Chat und Velocity-Proxys.
- **Neustarts:** Unter Linux und macOS bleiben die Spieler verbunden, während der Server neu startet oder auf einen neuen Build wechselt.
- **Abstürze:** Unter Linux und macOS startet der Server von selbst neu. Die Spieler sind [etwa eine Sekunde später](https://calcitemc.com/de/docs/hosting#what-a-crash-costs-a-player) wieder in der Welt, ohne sich erneut verbinden zu müssen.
- **Plugins:** Calcites eigene API unterstützt native Plugins und WebAssembly-Plugins. Letztere laufen in einer Sandbox. Plugins können Blöcke, Gegenstände und Welten hinzufügen und [Gelände, Mob-KI, Kampf und mehr ersetzen](de/docs/plugins/providers.md). Du kannst sie im laufenden Betrieb neu laden. Ein Plugin für Calcite 1.0 funktioniert in jeder Version 1.x weiter.
- **Hosting:** Es gibt Builds für Windows, Linux und macOS, ein Docker-Image und Eggs für Pterodactyl und Pelican. Außerdem kannst du Chunks vorgenerieren und mit dem Profiler die Serverleistung untersuchen.

## Einschränkungen

- **Ein einziger Thread aktualisiert alle Entitäten pro Tick**, genau wie in Vanilla. Andere Threads generieren, beleuchten, laden und speichern Chunks und übernehmen das Kodieren und Komprimieren von Paketen. Stehen mindestens drei Prozessoren zur Verfügung und sind die Spieler weit genug voneinander entfernt, übernehmen andere Threads auch das natürliche Spawnen, zufällige Ticks, Regen und Schnee. Mit [`parallel-regions=false`](https://calcitemc.com/de/docs/configuration#multithreading) bleiben auch diese vier auf einem Thread.
- **Plugins und Mods für andere Server laufen nicht unverändert auf Calcite.** Das gilt unter anderem für Plugins für Bukkit, Spigot und Paper sowie für Mods für Fabric, Forge und NeoForge. Ein [Konverter](../../tools/jar2calcite.calx) für Bukkit- und Paper-Plugins ist in Arbeit. Bisher funktionieren nur wenige Plugins damit. Mit `--inspect` zeigt er, was einem noch fehlt.
- **Unter Windows** müssen sich alle Spieler nach einem Neustart erneut verbinden. Nach einem Absturz musst du den Server selbst wieder starten.

## Einen Server einrichten

Ein einziger Befehl lädt den neuesten Nightly-Build herunter, prüft ihn und führt dich mit ein paar Fragen durch die Einrichtung. Dabei wirst du auch gefragt, ob du der Minecraft-EULA zustimmst.

Unter Windows in PowerShell:

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

Unter Linux:

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

Das Installationsprogramm verwendet Nightly-Builds, wenn du keine stabilen Versionen auswählst. Ein Nightly-Build entsteht jede Nacht aus den neuesten Änderungen. Eine stabile Version passt zu dir, wenn dir ein Build, der eine Zeit lang nur Fehlerbehebungen erhalten hat, lieber ist als die neuesten Funktionen. Installiere sie unter Windows mit dem ersten dieser Befehle und unter Linux mit dem zweiten:

```powershell
irm https://calcitemc.com/install-stable.ps1 | iex
```

```sh
curl -fsSL https://calcitemc.com/install-stable.sh | sh
```

Ein Server kann später [zwischen beiden wechseln](https://calcitemc.com/de/docs/start#nightlies-and-stable-releases).

Wie andere deinem Server beitreten, erfährst du unter [Minecraft-Server für Freunde](de/docs/guide/friends.md). Wenn du den Server von Hand einrichten möchtest, folge den Schritten unten.

Mit `eula=true` in diesen Befehlen stimmst du der [Minecraft-EULA](https://aka.ms/MinecraftEULA) zu.

**Linux und macOS**

```sh
curl -fsSL https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz | tar -xz
cd calcite
echo "eula=true" > eula.txt
./calcite
```

Unter Linux auf ARM64 heißt die Datei `calcite-linux-arm64.tar.gz`, auf einem Mac mit Apple Silicon `calcite-macos-arm64.tar.gz`. Bei einer minimalen Linux-Installation musst du eventuell zuerst [libcurl und CA-Zertifikate](https://calcitemc.com/de/docs/start#download-a-nightly) installieren.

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

Damit bekommst du den neuesten Nightly-Build. Für die neueste stabile Version lade von `https://calcitemc.com/download/archive/release/` statt von `https://calcitemc.com/download/archive/` herunter oder verwende das Docker-Image `ghcr.io/ellipog/calcite:latest`.

Beim ersten Start lädt der Server einige Megabyte Spieldaten von Mojang herunter und erstellt eine neue Welt. Sobald der Server bereit ist, siehst du die folgende Meldung (hier auf Englisch) und kannst dich über `localhost` verbinden:

```text
   calcite   Minecraft 26.4.1 · ready in 1567.1 ms

  ›  Address    localhost:25565
  ›  Accounts   checked with Mojang
  ›  World      Default, 10 chunks in view, 10 simulated
  ›  Players    up to 20
```

Auf der [Downloadseite](https://calcitemc.com/de/download) findest du alle Builds, auch einen für Prozessoren ohne AVX2. Dort kannst du deine Einstellungen, die Whitelist und die Liste der Operatoren direkt ins Archiv aufnehmen. Die Anleitung [Erste Schritte](de/docs/guide/start.md) erklärt die einzelnen Schritte und zeigt dir, wie du Calcite aus dem Quellcode baust.

Einmal pro Stunde meldet der Server an calcitemc.com, dass er läuft. Dabei übermittelt er [nur eine zufällige ID](https://calcitemc.com/de/docs/configuration#heartbeat). Mit `heartbeat=false` in `calcite.properties` schaltest du diese Meldung aus.

## Benchmarks

<p>
  <picture>
    <source media="(min-width: 700px) and (prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-dark.png">
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-phone-dark.png">
    <source media="(max-width: 699px)" srcset="../../assets/readme/worldgen-phone.png">
    <img alt="Balkendiagramm zur Anzahl der Chunks mit Vanilla-Gelände, die 32 Threads pro Sekunde generieren. Die Zahlen stehen in der folgenden Tabelle." src="../../assets/readme/worldgen.png" width="100%">
  </picture>
</p>

So viele Chunks mit Vanilla-Gelände generieren die Server pro Sekunde, je nach Anzahl der Threads:

<!-- worldgen: written by `bun run readme` in site/ from bench/results -->

| Server | 1 Thread | 8 Threads | 32 Threads |
| --- | ---: | ---: | ---: |
| **Calcite** | **599** | **3.721** | **5.539** |
| Pumpkin | 129 | 519 | 1.346 |
| C2ME | 83 | 665 | 1.265 |
| Paper | 90 | 668 | 797 |
| Vanilla | 63 | 230 | 253 |

<!-- /worldgen -->

Gemessen auf einem i9-13900K unter Linux. Angegeben ist der Median aus 3 Durchläufen. Calcite lief mit Minecraft 26.4.1, Pumpkin mit 26.4 und die übrigen mit 26.3. Bei den Messungen mit 1 bzw. 8 Threads galt die Begrenzung bei Pumpkin für den gesamten Prozess, bei den anderen Servern nur für die Threads zur Weltgenerierung.

Weitere Messungen auf demselben Rechner:

| Messung | Ergebnis |
| --- | --- |
| Mojangs Client betritt mit einer Sichtweite von 32 Chunks eine neue Welt (Minecraft 26.4) | Alle 3.725 Chunks sind nach 3,2 s geladen |
| Derselbe Client fliegt mit 269 Blöcken pro Sekunde, also mit 25-facher Normalgeschwindigkeit | Im Schnitt hat er 98,4 % der Chunks in Sichtweite empfangen, mindestens aber 93,6 % |
| Speicherbedarf des Servers ohne Spieler, mit einem stillstehenden Spieler und als Spitzenwert während des Flugs | 176 MiB, 791 MiB und 1.365 MiB |
| Beleuchtung des Geländes im Vergleich zur Lichtberechnung von Vanilla (Minecraft 26.4.1) | 4,6-mal so schnell bei gleicher Beleuchtung |

Die Dauer eines Ticks wurde bisher nicht mit anderen Servern verglichen. Auf der [Benchmark-Seite](../../bench/README.md) (auf Englisch) findest du alle Ergebnisse und Anleitungen, um die Messungen selbst durchzuführen.

## Plugins

Plugins schreibst du in Calx. Aus demselben Quellcode kannst du eine native Bibliothek oder ein WebAssembly-Modul für die Sandbox bauen. Dieses Plugin ändert die Meldung, die erscheint, wenn ein Spieler dem Server beitritt:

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

Beginne mit der Anleitung [Dein erstes Plugin](de/docs/plugins/first-plugin.md) oder sieh dir die [Beispiel-Plugins](../../plugins/samples/README.md) an. Beide Seiten sind auf Englisch.

## So vergleichen wir Calcite mit Vanilla

Das [Testsystem](../../rig/README.md) gibt Vanilla und Calcite dieselben Eingaben und vergleicht die Ergebnisse Bit für Bit: Gelände, Licht, Pakete, Mobs, Redstone, Flüssigkeiten, Kämpfe, Gegenstände, Datenpakete und Befehle über mehr als tausend Spielsitzungen und Prüfreihen hinweg. Bei jedem Pull Request laufen die Tests für die Bereiche, auf die sich die Änderungen auswirken könnten.

Überall dort, wo ein Spieler, eine Farm oder ein Datenpaket einen Unterschied bemerken könnte, bietet Calcite volle Vanilla-Parität. Keine der bewussten Abweichungen ändert Redstone, Kampf oder Mob-KI; jede Stelle, an der Calcite absichtlich abweicht, etwa bei behobenen Fehlern und Exploits, ist [hier aufgelistet](../../rig/differences/README.md), und alles andere ist ein Fehler.

## Dokumentation

**Server betreiben**: [Erste Schritte](de/docs/guide/start.md) · [Minecraft-Server für Freunde](de/docs/guide/friends.md) · [Umzug von Vanilla oder Paper](de/docs/guide/vanilla.md) · [Konfiguration](de/docs/guide/configuration.md) · [Minecraft-Server in Docker](de/docs/guide/docker.md) · [Egg für Pterodactyl und Pelican](de/docs/guide/pterodactyl.md) · [Neustarts, Abstürze und Hosting](de/docs/hosting.md) · [Server-Lags beheben](de/docs/guide/lag.md) · [Server-Lags mit dem Profiler untersuchen](de/docs/guide/profiling.md) · [Chunks vorgenerieren](de/docs/pregen.md) · [Betrieb hinter einem Proxy](de/docs/guide/proxies.md) · [Konsole](de/docs/guide/console.md) · [Aufzeichnung und Wiedergabe](de/docs/guide/recording.md) · [Karten von Welten und Generatoren](de/docs/guide/maps.md)

**Plugins schreiben** (auf Englisch): [Dein erstes Plugin](de/docs/plugins/first-plugin.md) · [Plugin-API mit allen Anleitungen](../../plugins/api/HOST_API.md) · [API-Referenz](de/docs/plugins/api/README.md) · [Paketierung](de/docs/plugins/packaging.md) · [WebAssembly](de/docs/plugins/wasm.md) · [Tests](de/docs/plugins/testing.md) · [Beispiele](../../plugins/samples/README.md)

**An Calcite mitarbeiten** (auf Englisch): [Mitwirken](../../CONTRIBUTING.md) · [Quellcode](../../src/README.md) · [Testsystem](../../rig/README.md) · [Benchmarks](../../bench/README.md) · [Datengenerator](../../oracle/datagen/README.md) · [Website](../../site/README.md) · [Entwicklungsplan](../PLAN.md) · [Entscheidungsprotokoll](../decisions.md)

## Hilfe und Mitarbeit

Über [GitHub Issues](https://github.com/ellipog/calcite/issues) kannst du Fehler melden und neue Funktionen vorschlagen. Fragen kannst du auf [Discord](https://calcitemc.com/discord) stellen. In [CONTRIBUTING](../../CONTRIBUTING.md) erfährst du, wie du eine Änderung einreichst. Kürzel wie CAL-163 und CLX-580 in der Dokumentation und in Commits sind interne Aufgabennummern.

## Lizenz

Calcite ist Open Source und steht unter der [MIT-Lizenz](../../LICENSE). In [NOTICE](../../NOTICE) steht, welche Bestandteile anderen Lizenzen unterliegen. Für dein Plugin kannst du die Lizenz frei wählen.

Calcite enthält weder Code noch Assets von Mojang. Der Server liest die Vanilla-Daten aus der JAR-Datei des Mojang-Clients. Dafür nutzt er entweder eine vorhandene Installation des Spiels oder lädt nur den benötigten Teil der JAR-Datei herunter.

Dies ist kein offizielles Minecraft-Produkt. Es wurde weder von Mojang noch von Microsoft genehmigt und steht mit keinem der beiden Unternehmen in Verbindung.
