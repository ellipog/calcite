---
title: Plugins testen
description: Ein Plugin auf einem echten Server mit Spielern oder nur mit dem Host testen, in beiden Laufzeitumgebungen und bei der Wiedergabe.
---

# Plugins testen

`plugins/test` im Calcite-Repository ist ein Paket für Tests, und `plugins/samples/template` ist ein kleines Plugin, das es verwendet. Ein einziger Befehl kompiliert das Plugin nativ und als WASM. Danach läuft jeder Test auf einem eigenen Server mit eigener Welt und mit Spielern darauf.

## Auf einem echten Server testen {#test-on-a-real-server}

Du brauchst:

- eine lokale Kopie des Calcite-Repositorys und Calx.
- ein Calcite-Nightly, das neuer ist als der 29. Dezember 2026, oder Calcite 1.2 oder neuer, mit allen Dateien entpackt. Wasmtime liegt im Archiv neben dem Server.
- `wasm-ld` auf deinem `PATH` für die WASM-Variante. Es gehört unter Linux und in Homebrew zu `lld` und unter Windows zu LLVM.

Führe die Tests der Vorlage aus:

```sh
cd plugins/samples/template
calx tests/welcome.calx --server /path/to/calcite --accept-eula
```

Mit `--accept-eula` stimmst du der [EULA von Minecraft](https://aka.ms/MinecraftEULA) zu. Das ist auf jedem Rechner einmal nötig.

| Argument | Wirkung |
| --- | --- |
| `gift` | Führt nur die Tests aus, deren Name diesen Text enthält |
| `--native` | Testet nur die native Variante |
| `--wasm` | Testet nur die WASM-Variante |
| `--server` | Der Calcite-Server für die Tests. Ohne diese Angabe gilt der Server in der Variable `CALCITE` oder `calcite` auf deinem `PATH` |
| `--limit` | Wie viele Sekunden ein Test dauern darf, bevor er beendet wird und fehlschlägt, standardmäßig 600 |

Schlägt ein Test fehl, endet der Befehl mit dem Status 1. Du kannst ihn also direkt in deiner CI verwenden.

### Einen Test schreiben {#write-a-test}

Kopiere `plugins/samples/template`, um ein eigenes Plugin zu beginnen. Lass `calcite` in `calx.toml` auf `plugins/sdk` in deiner lokalen Kopie zeigen und `calcite_test` in `tests/calx.toml` auf `plugins/test`.

Ein Test ist eine Funktion, die ein `Game` bekommt:

```calx
import calcite_test.{Game, run_tests}

fn it_gives_one_gift(g: mut Game) {
    var bob = g.player("bob")
    bob.says("/gift")
    bob.has("bread", 3)
    bob.says("/gift")
    bob.hears("You've had your gift")
    bob.has("bread", 3)
}

fn main() {
    run_tests("..", [("gives one gift", it_gives_one_gift)])
}
```

Die Welt ist flach, mit Gras auf y -61. Spieler stehen also auf y -60. Es ist immer Mittag und klares Wetter. Kreaturen erscheinen nicht, Feuer breitet sich nicht aus und Pflanzen wachsen nicht, solange der Test das nicht ändert. Spieler sind im Überlebensmodus und keine Operatoren. In Befehlen heißt `bob` `AI-bob`. Auf einen Server passen höchstens 8 Spieler.

| Aufgabe | Funktionen |
| --- | --- |
| Einen Befehl ausführen | `g.command`, `g.command_fails`, `g.answers` |
| Zeit vergehen lassen | `g.runs(200)` führt 200 Ticks so schnell wie möglich aus |
| Die Welt prüfen | `g.has_block`, `g.has_entities`, `g.logs` |
| Als Spieler chatten und Befehle verwenden | `bob.says`, `bob.hears`, `bob.doesnt_hear` |
| Ein Menü bedienen | `bob.sees_menu`, `bob.clicks`, `bob.closes_menu`, `bob.sees_no_menu` |
| Einen Spieler prüfen | `bob.has`, `bob.has_health`, `bob.is_at` |
| Laufen und bauen | `bob.goes_to`, `bob.breaks`, `bob.holds`, `bob.uses` |
| Gegenstände verwenden und kämpfen | `bob.uses_item`, `bob.uses_on`, `bob.attacks` |
| Etwas anderes prüfen | `g.until("the shop is open", \|game\| ...)` |

Eine Prüfung wartet höchstens 100 Ticks lang, bis sie zutrifft. Mit `ticks` gibst du eine andere Zahl an, zum Beispiel `bob.hears("Time's up", ticks: 600)`. In `plugins/test/calcite_test.calx` ist jede Funktion beschrieben.

### Dateien und Neustarts {#files-and-restarts}

- Dateien in `tests/server/` werden vor dem Start auf jeden Server kopiert, zum Beispiel `tests/server/plugins/welcome/config.toml`.
- `g.writes` schreibt eine Datei, während der Server läuft. Ein Plugin liest seine Einstellungen beim Laden, rufe danach also `g.restarts()` auf. Die Spieler müssen dann mit `bob.joins()` wieder beitreten.
- `g.restarts()` behält die Welt und gespeicherte Daten. Damit testest du, was sich dein Plugin merkt.
- `g.logs` findet nur, was der Server seit seinem letzten Start ausgegeben hat.
- Das `data/` im Plugin-Paket selbst wird nur für die native Variante geladen. Willst du ein Datenpaket mit beiden testen, lege seine Namensräume in `tests/server/plugins/<id>/data/` ab, zum Beispiel `data/welcome/function/`.

### Wenn ein Test fehlschlägt {#when-a-test-fails}

Die Ausgabe nennt die Zeile in deinem Test, was erwartet wurde und was da war, den Schritt davor und was dein Plugin protokolliert hat. Der Ordner des Servers bleibt mit Welt und Protokollen erhalten. Die letzte Zeile sagt, wo er liegt.

Löst das Plugin eine Panic aus oder braucht es zu lange, schlägt der Test fehl, auch wenn alle Prüfungen erfolgreich waren.

## Nur den Host testen {#test-the-host-alone}

Der Rest dieser Seite testet ein Plugin in einem Programm, ohne Server. Das ist für die Arbeit an Calcite selbst gedacht und für alles, was ein Server nicht zeigen kann, zum Beispiel die Wiedergabe.

Beginne mit [Dein erstes natives Calx-Plugin](first-plugin.md). Verwende das dort angelegte temporäre Verzeichnis und das Testprogramm `src/try_hello.calx`. Lass das Verzeichnis `plugins` deines produktiven Servers unangetastet.

Einen Weltgenerator kannst du auch ohne Testprogramm [grafisch darstellen und prüfen](../guide/maps.md#check-a-generator).

## Meldungen und Protokolle prüfen {#check-notices-and-logs}

Rufe `PluginHost.start` mit den Einstellungen des zu testenden Plugins auf. Lies die Meldungen direkt nach dem Start und nach jedem getesteten Aufruf aus. Bei `Notice.Refused` oder `Notice.Faulted` muss der Test fehlschlagen. Prüfe, ob `Notice.Loaded` den erwarteten Plugin-Namen und die richtige Version enthält und ob bei `Notice.Log` die Plugin-ID und der Meldungstext stimmen. Für `hello` erwartest du `0.1.0` und `Hello from Calx!`. Vergleiche genau diese Felder. Die formatierte Konsolenzeile und der Zeitstempel sind für den Vergleich ungeeignet. Fahre den Host zum Schluss herunter.

Eine [Live-Instanz](live-instance.md#testing) benötigt einen Server mit Welten. Teste sie daher mit Befehlen auf einem Testserver.

## Aufzeichnen und wiedergeben {#record-and-replay}

Starte den Host für einen Wiedergabetest mit `PluginHost.before_packs_with_inputs` und einem `Link`, der die Entscheidungen aufzeichnet. Erstelle aus der Aufzeichnung einen `Link` für die Wiedergabe und führe dieselben Eingaben auf einem frisch gestarteten Host aus. Prüfe erneut die Ergebnisse und Meldungen. Stelle außerdem sicher, dass die Wiedergabe alle aufgezeichneten Entscheidungen verbraucht hat. Hängt das Verhalten von einer Zeitüberschreitung ab, übergib dem Test eine steuerbare Uhr. So musst du nicht darauf warten, dass der Rechner zufällig langsam genug ist.

## Denselben Test in beiden Laufzeitumgebungen ausführen {#run-the-same-test-in-both-runtimes}

Führe im Stammverzeichnis deiner lokalen Calcite-Kopie den Wiedergabetest für die Uhr aus. Das Testprogramm kompiliert die native und die WASM-Variante des Test-Plugins getrennt und startet für jede Laufzeitumgebung einen eigenen Unterprozess. So kann Windows die native Bibliothek vor dem Aufräumen freigeben.

Lade zuerst die JAR-Datei des Vanilla-Servers in der vorgegebenen Version herunter.

```sh
calx oracle/fetch.calx
calx src/test/plugin_clock_replay.calx
```

Stelle sicher, dass `wasm-ld` über `PATH` erreichbar ist, und richte Wasmtime wie unter [Ein WASM-Plugin erstellen](wasm.md) beschrieben ein. Prüfe, ob der Test tatsächlich in beiden Laufzeitumgebungen lief. In der Ausgabe müssen `native ok` und `wasm ok` stehen. Es darf keine Meldung erscheinen, dass Wasmtime übersprungen wurde. Das Beispiel in `src/test/plugin_clock_replay.calx` zeigt, wie du das geladene Plugin ermittelst, seine Aufrufe auslöst und die Entscheidungen aus Aufzeichnung und Wiedergabe vergleichst.
