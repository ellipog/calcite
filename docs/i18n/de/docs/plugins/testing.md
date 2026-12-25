---
title: Plugins testen
description: Meldungen und Protokolle eines Plugins prüfen und sein Verhalten in beiden Laufzeitumgebungen und bei der Wiedergabe testen.
---

# Plugins testen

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
