---
title: Asynchrone Ein- und Ausgabe
description: HTTP-Anfragen, Dateien, SQLite und Sockets außerhalb des Ticks nutzen und Ergebnisse für die Wiedergabe aufzeichnen.
---

# Asynchrone Ein- und Ausgabe

Zu Beginn jedes Spielticks sammelt der Server die Ergebnisse abgeschlossener Vorgänge ein und ruft `@io` in der Reihenfolge der Handles auf, noch vor `tick_start`. Aktiviere `record-inputs`, damit die Ergebnisse bei der Wiedergabe zur Verfügung stehen.

Fordere mit `capabilities = ["files"]` in `plugin.toml` die nötige Berechtigung an. Die ABI setzt `files` (`CAP_FILES`) voraus. Schreibe `hello` in die Datei `plugins/notes/files/note.txt`. Alle Pfade beziehen sich auf `plugins/<id>/files/`. Beim Lesen sendest du keine Bytes, daher steht im Beispiel `[]`.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN}
import calcite.attrs.{every, io, plugin}
import calcite.kit
import calcite.kit.{FileOp, IoResult}

@plugin(id: "notes", name: "Notes", version: "0.1.0")
pub struct Notes {
    refresh: Refresh
    loaded: Loaded
}

@every(ticks: 1200)
pub fn refresh(ctx: GlobalCtx) ! AbiError {
    _ = try kit.file(ctx, FileOp.Read, String("note.txt"), [], Loaded.callback())
}

@io
pub fn loaded(ctx: GlobalCtx, r: IoResult) ! AbiError {
    if r.ok {
        try kit.log(ctx, LOG_LEVEL_INFO, "Read {r.data.len()} bytes")
    } else {
        try kit.log(ctx, LOG_LEVEL_WARN, String("Read failed"))
    }
}
```

## Auftrag erteilen und Ergebnis verarbeiten {#submission-and-completion}

Alle 1.200 Ticks fordert `refresh` einen Lesevorgang an. `try` gibt einen `AbiError` sofort weiter, wenn die Berechtigung fehlt oder der Pfad ungültig ist (etwa `../note.txt`). Auf einen abgelehnten Auftrag folgt kein Callback.

Nimmt der Host den Auftrag an, erhältst du zunächst ein `AsyncOp`. Die Bytes kommen später. `@io` erzeugt `Loaded.callback()` aus der Funktion `loaded`. Nimm beide Komponenten in `Notes` auf. Verwende wie hier `GlobalCtx` für beide Funktionen oder kombiniere eine Anfrage aus einer Region mit einem Handler, der `RegionCtx` verwendet. Anfragen aus Regionen warten bis zur Barriere.

Ein separater Thread liest die Datei. Prüfe nach Abschluss des Lesevorgangs `r.ok`, bevor du `r.data` verwendest. Fehlt die Datei oder ist sie größer als 16 MiB, gilt `r.ok == false` und in `r.error` steht der Grund. Auch eine leere Datei lässt sich erfolgreich lesen.

Ein regionaler Callback folgt der Sitzung des Spielers, der den Vorgang ausgelöst hat. Verlässt der Spieler den Server, erhält der Callback das Ergebnis trotzdem, hat aber keinen lokalen Zugriff mehr auf den Spieler.

Wenn du den Vorgang abbrechen möchtest, bewahre das Handle auf und rufe im selben Plugin `try kit.cancel_io(ctx, op)` auf. Sobald der Abbruch wirksam ist, verwirft der Host verspätete Ergebnisse. Bereits ausgeführte Schritte kann er nicht rückgängig machen. Das Handle eines abgeschlossenen Lesevorgangs verfällt, wenn der Server das nächste Mal Ergebnisse einsammelt.

## API-Aufrufe {#the-calls}

Bei jedem Aufruf, der einen Vorgang startet, gibst du eine Callback-Nummer wie `Loaded.callback()` an und erhältst sofort ein `AsyncOp`. Zu Beginn eines späteren Ticks ruft der Host den zugehörigen `@io`-Handler auf. Das Ergebnis ist ein NBT-Compound mit dem Feld `ok`. Bei HTTP kommen `status`, `headers` und `body` hinzu, bei Dateien und Socket-Nachrichten `data`, bei SQL `rows`. Im Fehlerfall enthält `error` die Ursache und `ok` ist falsch. `IoResult` liest das Ergebnis aus und stellt den Antwortinhalt in `data` bereit. Kommen Ergebnisse in einem Tick an, in dem dem Plugin keine Zeit mehr bleibt, warten sie bis zum nächsten Tick und sind dann vor neueren an der Reihe. Für Sockets können so serverweit bis zu 1.024 Nachrichten mit höchstens 8 MiB warten. Darüber hinaus verwirft der Host sie und vermerkt das im Log. Die Tabelle nennt zu jedem Aufruf die passende Funktion aus `kit`.

Nur die globale Instanz kann `async_udp_listen` starten. Alle anderen Aufrufe funktionieren sowohl in globalen als auch in regionalen Callbacks. Fehlt die nötige Berechtigung, scheitert der Start mit `missing_capability`. Hat das Plugin bereits 256 laufende Vorgänge, erhältst du `denied`. Auch bei `require-trusted-plugins=true` erhält dein Plugin `files` und `sqlite` auf Anfrage. Für `net_http`, `sockets` und `udp_listen` muss der Serverbetreiber die Berechtigung in `plugins/capabilities.toml` ausdrücklich erteilen.

| Aufruf | Funktion | Fehler |
| --- | --- | --- |
| `async_http(request, callback)` | Sendet eine HTTP- oder HTTPS-Anfrage als NBT-Compound. Es enthält `method` (Standardwert `GET`), `url`, `headers` mit je einem Compound aus `name` und `value` sowie `body`. `kit.http` erstellt das Compound aus einem `Request`. `redirects` begrenzt die Anzahl der Weiterleitungen auf standardmäßig 10. Bei 0 erhältst du die Weiterleitung selbst als Antwort. Die Anfrage darf höchstens 30 Sekunden dauern. Ist `timeout_ms` kürzer, gilt dieser Wert. Ein Antwortinhalt über 16 MiB führt zum Fehler. Erfordert `net_http`. | `bad_argument`, wenn die URL weder mit `http://` noch mit `https://` beginnt oder ein Leerzeichen enthält. Dasselbe gilt für `CONNECT`, einen Anfragetext bei `GET` oder `HEAD` sowie die Header `Host`, `Content-Length`, `Transfer-Encoding` und `Connection`, die der Host selbst setzt. |
| `async_file(op, path, data, callback)` | Je nach `FileOp` kannst du unter `plugins/<id>/files/` Dateien lesen, schreiben, ergänzen oder löschen und Verzeichnisinhalte auflisten. Schreiben ersetzt die gesamte Datei. Beim Schreiben und Anhängen entstehen fehlende Ordner automatisch. Die Liste enthält die sortierten Namen, einen pro Zeile. Bei `entries` stehen vor jedem Namen die Größe in Bytes (−1 bei Ordnern) und die letzte Änderung in Millisekunden seit 1970, etwa `1532 1766390400000 house.nbt`. Links bleiben unberücksichtigt. Verwende dafür `kit.file`. Erfordert `files`. | `bad_argument` bei unbekannter Operation oder mehr als 16 MiB Daten. `denied` bei leeren oder absoluten Pfaden, mehr als 512 Bytes, einem leeren Pfadbestandteil, einem Bestandteil mit `.` oder Leerzeichen am Ende, den Pfadbestandteilen `.` oder `..`, einem Windows-Gerätenamen wie `NUL`, einem NUL-Zeichen sowie den Zeichen `\` und `:`. Führt der Pfad über einen symbolischen Link, meldet erst das Ergebnis den Fehler. Dasselbe gilt für Namen aus `.calcite-write-` und 32 hexadezimalen Ziffern mit Kleinbuchstaben. In solche Dateien schreibt der Server zunächst die Daten. Sie erscheinen in keiner Auflistung. |
| `async_sql(sql, params, callback)` | Führt eine einzelne Anweisung mit `?`-Platzhaltern in der eigenen Datenbank des Plugins aus, `plugins/<id>/plugin.sqlite`. `params` ist eine NBT-Liste aus Compounds mit jeweils einem Feld vom Typ `int`, `real`, `text` oder `blob`. Ein leeres Compound steht für NULL. Eine leere Bytefolge oder ein NBT-End-Tag bedeutet, dass es keine Parameter gibt. `rows` enthält dieselben Compounds, `last_insert_id` die ID der zuletzt eingefügten Zeile. `kit.sql` nimmt Werte vom Typ `SqlValue` entgegen. Erfordert `sqlite`. | `bad_argument` bei einer leeren oder über 1 MiB großen Anweisung, mehr als 16 MiB für `params` oder mehr als 1.024 Parametern. `bad_layout`, wenn `params` weder leer noch eine NBT-Liste noch ein End-Tag ist. |
| `async_socket(kind, address, callback)` | Öffnet eine TCP-, UDP- oder WebSocket-Verbindung (`kit.Socket`) zu `host:port` oder einer URL mit `ws://` oder `wss://`. Jede eingehende Nachricht liefert ein weiteres Ergebnis. TCP-Daten kommen in Blöcken von bis zu 16 MiB, UDP-Datagramme einzeln von der angegebenen Gegenstelle und WebSocket-Nachrichten jeweils vollständig an. Eine WebSocket-Nachricht über 16 MiB beendet die Verbindung mit einem Fehler. Bei TCP erhältst du schon beim Verbindungsaufbau ein erstes Ergebnis ohne Daten. Beim Schließen oder bei einem Fehler ist `ok` im letzten Ergebnis falsch. Verwende dafür `kit.socket`. Erfordert `sockets`. | `bad_argument` bei einer ungültigen Adresse oder wenn du für UDP weder eine IP-Adresse noch `localhost` als Host angibst. |
| `async_udp_listen(address, callback)` | Empfängt UDP-Datagramme. Starte den Aufruf in einem globalen Callback auf einem laufenden Server. Erfordert `udp_listen`. Das erste erfolgreiche Ergebnis bestätigt die Bindung an die Adresse. Dekodiere die folgenden Nachrichtenpakete mit `kit.udp_messages` und antworte mit `kit.udp_reply`. Bleiben etwa 1.200 Sammelrunden lang Datagramme einer Gegenstelle aus, verfällt ihr Eintrag. Authentifiziere Spieler separat. Jeder Listener merkt sich bis zu 1.024 der letzten Gegenstellen. Ein Datagramm darf bis zu 4.096 Bytes enthalten. Pro Sammelrunde nimmt der Server bis zu 256 Nachrichten und 262.144 Bytes einschließlich 10 Bytes pro Nachricht an. Überzählige Datagramme verwirft er ohne Callback. | `denied` während der Aufzeichnung oder Wiedergabe sowie bei mehr als 4 Listenern pro Plugin. `bad_argument`, wenn die Adresse keine direkt angegebene lokale IP-Adresse oder `localhost` ist oder der Port außerhalb des Bereichs von 1024 bis 65535 liegt. |
| `async_send(op, data)` | Sendet Bytes über einen offenen Socket. Verwende dafür `kit.send_bytes`. | `bad_handle`, wenn der Vorgang kein offener Socket ist. `stale_handle` bei einem abgelaufenen Handle. `not_found` bei einem Vorgang eines anderen Plugins. `bad_argument`, wenn die Daten für einen UDP-Listener nicht dem Antwortformat von `kit.udp_reply` entsprechen. |
| `async_result(op)` | Liefert das im Eingabeprotokoll aufgezeichnete Ergebnis. `@io` liest es für dich aus. Bei einmaligen Vorgängen bleibt es bis zur nächsten Sammelrunde verfügbar, bei Sockets bis zur nächsten Nachricht. Verwende dafür `kit.result`. | `pending`, solange das Ergebnis aussteht. `stale_handle` bei einem abgelaufenen Handle. `not_found` bei einem Vorgang eines anderen Plugins. |
| `async_cancel(op)` | Bricht einen Vorgang ab oder schließt einen Socket. Später eintreffende Ergebnisse verwirft der Host. Verwende dafür `kit.cancel_io`. | `stale_handle` bei einem abgelaufenen Handle. `not_found` bei einem Vorgang eines anderen Plugins. |

Alle Plugins teilen sich einen Thread für SQL-Anweisungen. Pro Anweisung stehen daher höchstens 500 ms CPU-Zeit und insgesamt 5 Sekunden zur Verfügung. Überschreitet eine Anweisung eines dieser Limits, schlägt sie mit `interrupted` fehl. Sende innerhalb einer Transaktion als Nächstes `ROLLBACK`. Hat SQLite die Transaktion bereits zurückgesetzt, schlägt auch dieser Aufruf fehl, was in diesem Fall harmlos ist.

Jedes Plugin darf nur auf seine eigene Datenbankdatei zugreifen. Daher schlagen `ATTACH`, `VACUUM` und Pragma-Anweisungen fehl. Die einzige Ausnahme ist `PRAGMA journal_mode = WAL` als einzelne Anweisung ohne Parameter. Damit aktivierst du das Write-Ahead-Log, das kleine Schreibvorgänge erheblich beschleunigt. Als Antwort erhältst du eine Zeile mit `wal`. Die Einstellung bleibt für diese Datenbank erhalten. Ein einmaliger Aufruf genügt, weitere Aufrufe schaden nicht. Plugins können das Protokoll nicht wieder abschalten. Bei einem Stromausfall können die letzten Änderungen verloren gehen, die Datenbank bleibt aber intakt. Innerhalb einer Transaktion oder solange ein anderes Programm die Datei nutzt, schlägt die Anweisung fehl und die Datenbank bleibt unverändert. Ältere Server lehnen die Anweisung grundsätzlich ab.

Bei aktiviertem Protokoll stehen die neuesten Änderungen in `plugin.sqlite-wal`, bis SQLite sie in `plugin.sqlite` überträgt. Nach einer großen Transaktion behält die Protokolldatei ihre Größe, bis das Plugin entladen wird oder der Server stoppt. Halte den Server an, bevor du die Datenbank von Hand kopierst oder in einem anderen Programm öffnest. Kopien der beiden Dateien aus unterschiedlichen Zeitpunkten passen nicht zusammen. Außerdem kann ein anderes Programm die Protokolldatei entfernen, während der Server noch hineinschreibt. Kopiere nach einem Absturz beide Dateien, da das Protokoll noch die letzten Änderungen enthalten kann.

`async_send`, `async_result` und `async_cancel` melden die genannten Fehler auch in Regionen sofort. Alle drei liefern `bad_handle`, wenn das Handle keinen Vorgang bezeichnet. Aufträge aus einer Region führt der Host erst an der Barriere aus. Für das Plugin sind die Auswirkungen schon im Aufruf selbst sichtbar und bei Erfolg auch in allen folgenden Aufrufen. Ein im aktuellen Tick gestarteter Vorgang hat den Status `pending`. Über einen gerade geöffneten Socket kannst du schon senden. Bei einem abgebrochenen Vorgang erhältst du `stale_handle`. Ist ein Socket an der Barriere bereits geschlossen, verwirft der Server die ausstehenden Sendungen und protokolliert eine Warnung.

## Aufzeichnung und Wiedergabe {#recording-and-replay}

Bei jeder Sammelrunde (`ServiceHost.cut`) mit laufenden Vorgängen speichert ein aufzeichnender `Link` einen `PLUGIN_IO`-Block, auch wenn er leer ist. Die Einträge sind nach Handle sortiert und enthalten jeweils das Handle des Vorgangs, das kodierte Ergebnis und eine Markierung für das Ende des Vorgangs. Bei der Wiedergabe ordnet der Host die Vorgänge anhand ihrer Handles zu und liefert die Blöcke zu denselben Zeitpunkten, ohne die Datei erneut zu lesen.

Behandle Aufzeichnungen vertraulich. Sie können den vollständigen Dateiinhalt und Fehlermeldungen enthalten, selbst wenn dein Plugin nur die Anzahl der Bytes protokolliert.

API-Referenz für [asynchrone Ein- und Ausgabe](api/async.md).
