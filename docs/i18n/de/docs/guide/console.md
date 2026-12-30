---
title: Die Konsole
description: Konsolenansichten, Dashboard, Befehle und Logdateien.
---

# Die Konsole

Die Konsole von Calcite funktioniert wie die von Vanilla. Hosting-Panels und Wrapper, die Vanilla-Ausgaben auswerten, können deshalb auch die Ausgaben von Calcite lesen. Im Terminal kannst du die eigene Ansicht von Calcite verwenden.

## Zwei Ansichten {#two-styles}

Mit `console-style` in `calcite.properties` wählst du die Ansicht.

- **`auto`** ist die Standardeinstellung. Im Terminal verwendet Calcite die eigene Ansicht. In Dateien, in Pipes und in Hosting-Panels gibt Calcite genau dieselben Zeilen aus wie Vanilla. Pterodactyl und Pelican erkennt Calcite an `P_SERVER_UUID`. Hosting-Panels und Wrapper wie Pterodactyl, Pelican, AMP und Crafty werten Zeilen wie `Done (...)! For help` aus.
- Mit **`calcite`** oder **`vanilla`** verwendest du immer die gewählte Ansicht.

In `logs/latest.log` stehen die Zeilen immer im Vanilla-Format.

`Done (...)! For help` erscheint, sobald Spieler beitreten können. Mit Plugins ist das erst der Fall, wenn sie sich eingerichtet haben. Die angegebene Zeit zählt ab `Preparing level` und schließt die Plugins ein.

In der Calcite-Ansicht erscheint eine Übersicht, sobald der Server bereit ist. Sie ersetzt die Vanilla-Zeilen von `Starting minecraft server version` bis `Done`. Danach beginnt jede Zeile mit der Uhrzeit und einem Symbol. `→` steht für einen Spieler, der dem Server beitritt, `←` für einen Spieler, der ihn verlässt oder abgewiesen wird, `▲` für eine Warnung und `×` für einen Fehler. Darauf folgt die Meldung. Zeilen ohne neue Informationen für dich als Serverbetreiber, etwa `Loading properties`, blendet Calcite aus. Mit `NO_COLOR` schaltest du die Farben aus. Das Layout bleibt erhalten.

## Das Dashboard {#the-dashboard}

Mit `console-dashboard=bottom` oder `top` fixierst du eine Statusleiste am unteren oder oberen Rand des Terminals. Sie aktualisiert sich einmal pro Sekunde, während das Log weiterläuft.

```text
            ›  stop
    calcite    20.0 TPS · 1.4 MSPT · 3.2% CPU · 214 MB / 16 GB RAM · 1/20 Spieler · 473 Chunks · Laufzeit 12m 4s
```

- **TPS** gibt an, wie viele Ticks pro Sekunde der Server über die letzten 100 Ticks geschafft hat. **MSPT** zeigt, wie viele Millisekunden ein Tick im Schnitt gedauert hat. Die TPS-Anzeige wird unter 19,5 orange und unter 15 rot. Die MSPT-Anzeige wird über 40 orange und über 50 rot.
- **CPU** zeigt, welchen Anteil der gesamten Prozessorleistung der Serverprozess in der letzten Sekunde genutzt hat. **RAM** zeigt den belegten und den verfügbaren Arbeitsspeicher. Die Obergrenze ist der Arbeitsspeicher des Rechners oder das Speicherlimit des Containers.
- **Spieler** zeigt die Spielerzahl und **Chunks** die Anzahl der Chunks in Sichtweite der Spieler. **Laufzeit** gibt an, wie lange der Server schon läuft.
- Bei aktivierten Plugins siehst du ihre Anzahl und wie viele Millisekunden sie pro Tick brauchen. Ab 20 ms wird die Anzeige orange, ab 40 ms rot. Während `pregen` läuft, siehst du den Fortschritt und die Anzahl der Chunks pro Sekunde.

Die CPU-Anzeige wird ab 80 % orange und ab 95 % rot. Die RAM-Anzeige wird bei 80 % Speicherauslastung orange und bei 90 % rot. Ist das Terminal zu schmal, verteilt sich die Leiste auf zwei Zeilen.

Befehle gibst du neben der Leiste hinter dem `›` ein. Wie in einer Shell bewegst du den Cursor mit den Pfeiltasten, Pos1 und Ende. Mit Strg+Links und Strg+Rechts springst du wortweise. Mit den Pfeiltasten nach oben und unten blätterst du durch frühere Befehle. Auch Strg+A, Strg+E, Strg+U, Strg+K und Strg+W funktionieren wie in der Shell. Strg+C fährt den Server herunter. Drückst du die Kombination ein zweites Mal, beendet sich der Server sofort.

Die Leiste erscheint nur in Terminals, die ihre Größe melden und rohe Tastatureingaben zulassen. Dateien, Pipes und Hosting-Panels erhalten das reine Log.

## Befehle {#commands}

Die Konsole verarbeitet Befehle wie Vanilla zwischen den Ticks. Deshalb funktioniert auch `stop` aus einem Hosting-Panel. Calcite liest alle Befehle eines dedizierten Vanilla-Servers direkt aus dem Befehlsbaum von Vanilla. Argumente, Fehlermeldungen, Rückmeldungen und Ergebnisse entsprechen denen von Vanilla. Das gilt für die Konsole und für Spieler mit der jeweiligen Berechtigungsstufe. Auf unbekannte Befehle antwortet Calcite wie Vanilla.

Bei einigen Befehlen weicht Calcite von Vanilla ab.

- **`locate`** sucht die nächstgelegene Struktur, das nächstgelegene Biom oder den nächstgelegenen interessanten Ort (POI), unabhängig von der Entfernung und in der Dimension, in der das Ziel liegt. Vanilla beendet die Suche beim ersten Treffer ([locate structure](../../../../../rig/differences/locate-nearest.md), [locate biome](../../../../../rig/differences/locate-biome-nearest.md), [locate poi](../../../../../rig/differences/locate-poi-anywhere.md)). Bei einer langen Suche erhältst du die Antwort, sobald die Suche abgeschlossen ist. Der Tick läuft währenddessen weiter.
- **`jfr`** schlägt wie auf einer JVM ohne Flight Recorder fehl, da Calcite keine JVM ist ([jfr](../../../../../rig/differences/no-flight-recorder.md)). `perf` und `debug` zeichnen die Daten auf, die Calcite erfassen kann.
- **`test`** führt die beiden Vanilla-Testarten aus, Funktionstests und blockbasierte Tests. Andere Testarten schlagen mit dem Hinweis fehl, dass Calcite sie noch nicht unterstützt.
- **`version`** zeigt am Ende eine zusätzliche Zeile zum Calcite-Build mit der Release-Version oder dem Hinweis auf einen Entwicklungsbuild sowie dem Commit und der Plattform.

Nach den Vanilla-Befehlen folgen die eigenen Befehle von Calcite. Für `gmc` und die anderen Spielmodus-Kürzel sowie `flyspeed`, `dimension`, `language`, `tps`, `mspt` und `health` brauchst du Berechtigungsstufe 2. Für `profile` brauchst du Stufe 3, für `diag`, `pregen`, `restart`, `update`, `upgrade`, `quarantine`, `agents`, `moment` und `plugin` Stufe 4.

| Befehl | Funktion |
| --- | --- |
| `gmc`, `gms`, `gma`, `gmsp` `[<player>]` | Kurzformen für `gamemode creative`, `survival`, `adventure` und `spectator` |
| `tps` | Aktuelle TPS über 5 s, 10 s, 1 min, 5 min und 15 min, MSPT über 10 s sowie CPU- und RAM-Auslastung |
| `mspt` | Tick-Dauer (Durchschnitt, p50, p95, p99, Maximum) über 10 s, 1 min und 5 min sowie die zeitaufwendigsten Tick-Phasen |
| `health` | Momentaufnahme des Serverzustands mit TPS, MSPT, CPU, RAM, Zählerständen je Dimension, Warteschlangen der Worker und Lastspitzen |
| `profile ...` | Integrierter Profiler mit `start`, `stop`, `status`, `cancel`, `spikes`, `entities`, `chunks`, `plugins`, `xray` und `monitor` ([Server-Lags mit dem Profiler untersuchen](profiling.md)) |
| `diag [full]` | Schreibt alle Daten zur Fehlersuche in eine Datei, darunter Version, Rechnerdaten, Einstellungen, Ticks, letzte Absturzberichte, Ende des Logs und ein Profil ([Diagnosedatei weitergeben](profiling.md#a-file-to-hand-over)) |
| `pregen ...` | Generiert ein Gebiet im Voraus ([Chunks vorgenerieren](../pregen.md)) |
| `restart`, `restart transfer`, `restart into <path>` | Startet den Server neu und hält die Verbindung zu den Spielern nach Möglichkeit aufrecht. `restart into` ist nur in der Konsole und bei `restart-into-from-rcon=true` auch über RCON verfügbar ([Hot Restarts](../hosting.md#hot-restarts)) |
| `update [check\|rollback\|<tag>] [--plugins] [--force]` | Installiert den neuesten Build für dieselbe Minecraft-Version, prüft, ob ein neuer Build verfügbar ist, oder wechselt zurück zum vorherigen Build ([Updates und Upgrades](configuration.md#updates-and-upgrades)) |
| `update channel [release\|nightly]` | Zeigt, ob der Server Nightly-Builds oder stabilen Versionen folgt, oder wechselt zwischen beiden |
| `upgrade [check\|<version>] [--no-backup] [--no-plugins] [--force]` | Wechselt zu einer neueren Minecraft-Version oder listet neuere Versionen auf ([Updates und Upgrades](configuration.md#updates-and-upgrades)) |
| `quarantine list`, `quarantine release <id>` | Listet die Auslöser von Serverabstürzen auf, die Calcite von der Welt fernhält, oder gibt einen davon wieder frei ([Quarantäne](../hosting.md#the-crash-report-and-the-quarantine)) |
| `agents [list]`, `agents add <name> <level>`, `agents remove <name>` | Listet die KI-Agenten auf, die den Server nutzen können, gibt einem einen Schlüssel oder nimmt ihn zurück ([KI-Agenten](configuration.md#ai-agents)) |
| `moment [list]`, `moment save <name>`, `moment back <name> [run]`, `moment delete <name>` | Listet die gespeicherten Momente des Servers auf, speichert einen, kehrt zu einem zurück oder löscht einen ([Momente](configuration.md#moments)) |
| `plugin ...` | Damit kannst du Plugins suchen, installieren, aktualisieren, entfernen und neu laden ([Plugins installieren](installing-plugins.md)) |
| `flyspeed [<speed>]` | Legt für Tests die Fluggeschwindigkeit eines Spielers als Vielfaches der Vanilla-Geschwindigkeit fest, bis zum 1.000-Fachen. Die zulässige Bewegungsdistanz beim Fliegen steigt entsprechend, damit der Server den Spieler bei schnellen Flügen nicht zurücksetzt |
| `dimension <dimension> [<player>]` | Versetzt einen Spieler zu Testzwecken in eine andere Dimension |
| `language [auto\|en\|zh\|ja\|es\|pt\|nb\|sv\|de\|pl]` | Zeigt die Sprache der Calcite-Befehle und Spielmeldungen an oder ändert sie. In der Konsole gilt die Auswahl auch für die Calcite-Konsolenansicht und die Serverlogs |

Ein für Paper gemachtes Plugin kann den Namen eines dieser Befehle übernehmen, etwa `/health`, wie es das auch dort könnte. Das Log meldet das beim Start einmal. Der Befehl von Calcite heißt dann `/calcite:health`. Dieser Name funktioniert immer. Verwende also ihn in Skripten.

## Im Chat {#in-chat}

Führt ein Spieler einen der Calcite-Befehle aus, steht die Antwort neben einem farbigen Rand. So ist klar, wo sie beginnt und endet. Die Farbe zeigt, wie es ausgegangen ist:

| Rand | Bedeutung | Beispiel |
| --- | --- | --- |
| Blau | Eine Antwort, eine geänderte Einstellung oder etwas, das gerade begonnen hat | `tps`, `flyspeed` oder eine Seite des Plugin-Stores |
| Grün | Es ist erledigt, oder es gab nichts mehr zu tun | Ein Backup ist gespeichert, oder du hast schon den neuesten Build |
| Gelb | Es wartet auf dich, oder es lief anders als gewünscht | Ein neuer Build oder ein Plugin, das auf einen Neustart wartet |
| Rot | Es wurde nicht ausgeführt, mit dem Grund | Ein fehlgeschlagener Download |

Während der Server etwas prüft oder herunterlädt, steht das über der Schnellzugriffsleiste. Beginnt er, einen neuen Build herunterzuladen oder ein Backup zu erstellen, steht es auch im Chat. Zeige mit der Maus auf den Namen eines Plugins oder einen gekürzten Text, um den Rest zu sehen. Mit einem Klick auf die Wörter in Klammern, etwa `[Installieren]`, geht es weiter. Konsole, RCON und Befehlsblöcke erhalten dieselben Antworten als reinen Text.

## Logs {#logs}

Jede Zeile erscheint in der Konsole und in `logs/latest.log` im Format von Mojang, etwa `[12:04:31] [Server thread/INFO]: ...`. Wie Vanilla archiviert Calcite die Logdatei beim Start und bei der ersten Zeile jedes neuen Tages unter `logs/<day>-<N>.log.gz`. Pro Tag bleiben höchstens sieben Archive erhalten. Das Schreiben, Archivieren und Komprimieren läuft außerhalb des Server-Threads. So verzögert eine langsame Festplatte keinen Tick.
