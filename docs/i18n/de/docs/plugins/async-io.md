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

Bei jedem Aufruf, der einen Vorgang startet, gibst du eine Callback-Nummer wie `Loaded.callback()` an und erhältst sofort ein `AsyncOp`. Zu Beginn eines späteren Ticks ruft der Host den zugehörigen `@io`-Handler auf. Das Ergebnis ist ein NBT-Compound mit dem Feld `ok`. Bei HTTP kommen `status`, `headers` und `body` hinzu, bei Dateien und Socket-Nachrichten `data`, bei SQL `rows`. Im Fehlerfall enthält `error` die Ursache und `ok` ist falsch. `IoResult` liest das Ergebnis aus und stellt den Antwortinhalt in `data` bereit. Die Tabelle nennt zu jedem Aufruf die passende Funktion aus `kit`.

Nur die globale Instanz kann `async_udp_listen` und `async_tcp_listen` starten. Alle anderen Aufrufe funktionieren sowohl in globalen als auch in regionalen Callbacks. Fehlt die nötige Berechtigung, scheitert der Start mit `missing_capability`. Hat das Plugin bereits 256 laufende Vorgänge, erhältst du `denied`. Auch bei `require-trusted-plugins=true` erhält dein Plugin `files` und `sqlite` auf Anfrage. Für `net_http`, `sockets`, `udp_listen` und `tcp_listen` muss der Serverbetreiber die Berechtigung in `plugins/capabilities.toml` ausdrücklich erteilen.

| Aufruf | Funktion | Fehler |
| --- | --- | --- |
| `async_http(request, callback)` | Sendet eine HTTP- oder HTTPS-Anfrage als NBT-Compound. Es enthält `method` (Standardwert `GET`), `url`, `headers` mit je einem Compound aus `name` und `value` sowie `body`. `kit.http` erstellt das Compound aus einem `Request`. `redirects` begrenzt die Anzahl der Weiterleitungen auf standardmäßig 10. Bei 0 erhältst du die Weiterleitung selbst als Antwort. Die Anfrage darf höchstens 30 Sekunden dauern. Ist `timeout_ms` kürzer, gilt dieser Wert. Ein Antwortinhalt über 16 MiB führt zum Fehler. Erfordert `net_http`. | `bad_argument`, wenn die URL weder mit `http://` noch mit `https://` beginnt oder ein Leerzeichen enthält. Dasselbe gilt für `CONNECT`, einen Anfragetext bei `GET` oder `HEAD` sowie die Header `Host`, `Content-Length`, `Transfer-Encoding` und `Connection`, die der Host selbst setzt. |
| `async_file(op, path, data, callback)` | Je nach `FileOp` kannst du unter `plugins/<id>/files/` Dateien lesen, schreiben, ergänzen oder löschen und Verzeichnisinhalte auflisten. Schreiben ersetzt die gesamte Datei. Beim Schreiben und Anhängen entstehen fehlende Ordner automatisch. Die Liste enthält die sortierten Namen, einen pro Zeile. Bei `entries` stehen vor jedem Namen die Größe in Bytes (−1 bei Ordnern) und die letzte Änderung in Millisekunden seit 1970, etwa `1532 1766390400000 house.nbt`. Links bleiben unberücksichtigt. Verwende dafür `kit.file`. Erfordert `files`. | `bad_argument` bei unbekannter Operation oder mehr als 16 MiB Daten. `denied` bei leeren oder absoluten Pfaden, mehr als 512 Bytes, den Pfadbestandteilen `.` oder `..` sowie den Zeichen `\` und `:`. Führt der Pfad über einen symbolischen Link, meldet erst das Ergebnis den Fehler. Dasselbe gilt für Namen aus `.calcite-write-` und 32 hexadezimalen Ziffern mit Kleinbuchstaben. In solche Dateien schreibt der Server zunächst die Daten. Sie erscheinen in keiner Auflistung. |
| `async_sql(sql, params, callback)` | Führt eine einzelne Anweisung mit `?`-Platzhaltern in der eigenen Datenbank des Plugins aus, `plugins/<id>/plugin.sqlite`. `params` ist eine NBT-Liste aus Compounds mit jeweils einem Feld vom Typ `int`, `real`, `text` oder `blob`. Ein leeres Compound steht für NULL. Eine leere Bytefolge oder ein NBT-End-Tag bedeutet, dass es keine Parameter gibt. `rows` enthält dieselben Compounds, `last_insert_id` die ID der zuletzt eingefügten Zeile. `kit.sql` nimmt Werte vom Typ `SqlValue` entgegen. Erfordert `sqlite`. | `bad_argument` bei einer leeren oder über 1 MiB großen Anweisung, mehr als 16 MiB für `params` oder mehr als 1.024 Parametern. `bad_layout`, wenn `params` weder leer noch eine NBT-Liste noch ein End-Tag ist. |
| `async_hash(request, callback)` | Hasht ein Passwort mit Argon2, BCrypt oder PBKDF2: ein NBT-Compound mit `algorithm` (`argon2id`, `bcrypt`, `pbkdf2_sha256` und so weiter), `password`, `salt`, `rounds` und `length`, für Argon2 auch `memory` in KiB, `lanes`, `secret` und `data`. Die Bytes kommen in `data`. `rounds` sind bei Argon2 die Durchläufe, bei PBKDF2 die Iterationen und bei BCrypt 2 hoch die Kosten. BCrypt liefert 24 Bytes, von denen ein gespeicherter Hash 23 behält. Höchstens 4 laufen gleichzeitig, zusammen mit 256 MiB, die anderen warten. Wartest du mit `async_wait` auf einen, hält das den Server auf, bis er fertig ist. Erfordert keine Berechtigung. | `bad_argument` für eine nicht lesbare Anfrage, ein Salt unter 8 Bytes bei Argon2 oder mit anderer Länge als 16 bei BCrypt, mehr als 256 MiB, 16 Lanes oder 8 GiB über alle Durchläufe, BCrypt-Kosten über 18 oder mehr als 10 Millionen Iterationen. |
| `async_socket(kind, address, callback)` | Öffnet eine TCP-, UDP-, TLS- oder WebSocket-Verbindung (`kit.Socket`) zu `host:port` oder einer URL mit `ws://` oder `wss://`. Jede eingehende Nachricht liefert ein weiteres Ergebnis. TCP-Daten kommen in Blöcken von bis zu 16 MiB, UDP-Datagramme einzeln von der angegebenen Gegenstelle und WebSocket-Nachrichten jeweils vollständig an. Eine WebSocket-Nachricht über 16 MiB beendet die Verbindung mit einem Fehler. Bei TCP erhältst du schon beim Verbindungsaufbau ein erstes Ergebnis, ohne Daten, aber mit `address`, der IP-Adresse der Gegenstelle. Ein TLS-Socket ist ein verschlüsselter TCP-Socket, bei dem Zertifikat, Name und Gültigkeitsdauer des Servers immer geprüft werden. Sein erstes Ergebnis enthält `version`, `cipher` und `certificates`, die Zertifikate des Servers in DER. Um statt denen des Systems eigenen Zertifikaten zu vertrauen, hänge sie als PEM nach einem Zeilenumbruch an die Adresse an. Beim Schließen oder bei einem Fehler ist `ok` im letzten Ergebnis falsch. Verwende dafür `kit.socket`. Erfordert `sockets`. | `bad_argument` bei einer ungültigen Adresse oder wenn du für UDP weder eine IP-Adresse noch `localhost` als Host angibst. |
| `async_udp_listen(address, callback)` | Empfängt UDP-Datagramme. Starte den Aufruf in einem globalen Callback auf einem laufenden Server. Erfordert `udp_listen`. Das erste erfolgreiche Ergebnis bestätigt die Bindung an die Adresse. Dekodiere die folgenden Nachrichtenpakete mit `kit.udp_messages` und antworte mit `kit.udp_reply`. Bleiben etwa 1.200 Sammelrunden lang Datagramme einer Gegenstelle aus, verfällt ihr Eintrag. Authentifiziere Spieler separat. Jeder Listener merkt sich bis zu 1.024 der letzten Gegenstellen. Ein Datagramm darf bis zu 4.096 Bytes enthalten. Pro Sammelrunde nimmt der Server bis zu 256 Nachrichten und 262.144 Bytes einschließlich 10 Bytes pro Nachricht an. Überzählige Datagramme verwirft er ohne Callback. | `denied` während der Aufzeichnung oder Wiedergabe sowie bei mehr als 4 Listenern pro Plugin. `bad_argument`, wenn die Adresse keine direkt angegebene lokale IP-Adresse oder `localhost` ist oder der Port außerhalb des Bereichs von 1024 bis 65535 liegt. |
| `async_tcp_listen(address, callback)` | Nimmt TCP-Verbindungen an, aus einem globalen Callback auf einem laufenden Server. Erfordert `tcp_listen` und eine Adresse, die der Operator [erlaubt](capabilities-and-budgets.md#which-ports-a-plugin-may-open). `address` ist `host:port`, mit `*` für jede Adresse des Rechners und Port 0 für einen vom System gewählten. Das erste Ergebnis meldet, dass der Port offen ist, mit seiner `address` und seinem `port`. Jede eingehende Verbindung liefert ein weiteres Ergebnis mit `connection`, einer eigenen `AsyncOp` mit demselben Callback, sowie `address` und `port` der Gegenstelle. Was sie sendet und ihr Ende sind Ergebnisse dieser Operation, wie bei einem TCP-Socket. Ein Plugin kann 128 davon offen haben, weitere warten. Brichst du den Listener ab, schließt sich der Port, und seine Verbindungen bleiben offen. Beim [Neuladen](reloading.md) geht der Port an die neue Version über, ohne sich zu schließen. | `denied` für eine vom Operator nicht erlaubte Adresse sowie beim Aufzeichnen und Wiedergeben. `bad_argument`, wenn die Adresse keine IP-Adresse, `localhost` oder `*` mit einem Port ist. Ist der Port belegt, steht der Fehler im Ergebnis, ebenso bei einem fünften Port. |
| `async_send(op, data)` | Sendet Bytes über einen offenen Socket. Verwende dafür `kit.send_bytes`. | `bad_handle`, wenn der Vorgang kein offener Socket ist. `stale_handle` bei einem abgelaufenen Handle. `not_found` bei einem Vorgang eines anderen Plugins. `bad_argument`, wenn die Daten für einen UDP-Listener nicht dem Antwortformat von `kit.udp_reply` entsprechen. `denied`, solange auf einer an einem TCP-Listener eingegangenen Verbindung noch 2 MiB auf den Versand warten. Sende den Rest in einem späteren Tick. |
| `async_start_tls(op, server, own_check)` | Führt eine offene TCP-Verbindung des Plugins unter TLS weiter, für ein Protokoll, das unverschlüsselt beginnt und dann wechselt, etwa das von MySQL oder `STARTTLS` bei E-Mail. Rufe es auf, sobald die Antwort des Servers auf den Wechsel gelesen ist. Der Socket behält sein Handle. Sein nächstes Ergebnis meldet, dass er wieder offen ist, mit `version`, `cipher`, `certificates` und `checked`, oder warum nicht, und dann ist er geschlossen. Unverschlüsselt geht es nie weiter. `server` ist der Name, für den das Zertifikat gelten muss, nach einem Zeilenumbruch gefolgt von Zertifikaten, denen statt denen des Systems vertraut wird. `own_check` besagt, dass das Plugin auf die Prüfung durch Calcite verzichtet, weil es das Zertifikat selbst prüft oder jedes annimmt. Das gilt nur für einen Server auf demselben Rechner oder an einer privaten Adresse, je nachdem, womit der Socket wirklich verbunden ist. Dann ist `checked` 0, und `address` sagt, wo das ist. Erfordert `sockets`. | `pending`, bevor der Socket offen ist und während der Wechsel schon läuft: `async_send` liefert das dann auch und sendet nichts. `conflict`, solange das Plugin etwas vom Server Gesendetes noch nicht erhalten hat. `bad_handle` für alles außer einer vom Plugin geöffneten TCP-Verbindung. `bad_argument` für einen unmöglichen Hostnamen oder nicht lesbare Zertifikate. Sendet der Server vor dem Handshake noch etwas, scheitert die Verbindung, da es unverschlüsselt kam. |
| `async_result(op)` | Liefert das im Eingabeprotokoll aufgezeichnete Ergebnis. `@io` liest es für dich aus. Bei einmaligen Vorgängen bleibt es bis zur nächsten Sammelrunde verfügbar, bei Sockets bis zur nächsten Nachricht. Verwende dafür `kit.result`. | `pending`, solange das Ergebnis aussteht. `stale_handle` bei einem abgelaufenen Handle. `not_found` bei einem Vorgang eines anderen Plugins. |
| `async_cancel(op)` | Bricht einen Vorgang ab oder schließt einen Socket. Später eintreffende Ergebnisse verwirft der Host. Verwende dafür `kit.cancel_io`. | `stale_handle` bei einem abgelaufenen Handle. `not_found` bei einem Vorgang eines anderen Plugins. |
| `async_wait(timeout_ms)` | Hält den Server auf, bis eine Operation des Plugins ein Ergebnis oder einer seiner Sockets eine Nachricht hat oder die Zeit abgelaufen ist, und sagt, was davon eingetreten ist. `async_result` liest es dann, bis das Plugin erneut wartet oder die nächste Zustellung kommt. `@io` wird dafür nicht aufgerufen. Ein Ergebnis für ein anderes Plugin bleibt bis zur Zustellung liegen. Warten können nur die globale Instanz eines WebAssembly-Plugins, Aufrufe für den ganzen Server und Handler von `"player_login"`. Erfordert [`hold_tick`](capabilities-and-budgets.md#plugins-that-may-be-slow), das die Dauer begrenzt. | `unsupported` in einem nativen Plugin. Abgelaufene Zeit ist kein Fehler: `end` sagt es. |
| `between_ask()` | Bittet um einen `@on_between`-Aufruf, sobald [zwischen zwei Ticks](#between-two-ticks) Zeit ist. Eine weitere Bitte, bevor er kommt, ändert nichts. | `unsupported` ohne `between_ticks = true` in `plugin.toml`. |
| `between_left()` | Wie viele Mikrosekunden die Runde zwischen zwei Ticks noch dauern darf. In einem Tick: wie lange das Plugin noch mit [Arbeit, die warten kann](#work-that-can-wait), weitermachen darf. | |

Alle Plugins teilen sich einen Thread für SQL-Anweisungen. Pro Anweisung stehen daher höchstens 500 ms CPU-Zeit und insgesamt 5 Sekunden zur Verfügung. Überschreitet eine Anweisung eines dieser Limits, schlägt sie mit `interrupted` fehl. Sende innerhalb einer Transaktion als Nächstes `ROLLBACK`. Hat SQLite die Transaktion bereits zurückgesetzt, schlägt auch dieser Aufruf fehl, was in diesem Fall harmlos ist.

Jedes Plugin darf nur auf seine eigene Datenbankdatei zugreifen. Daher schlagen `ATTACH`, `VACUUM` und Pragma-Anweisungen fehl. Die einzige Ausnahme ist `PRAGMA journal_mode = WAL` als einzelne Anweisung ohne Parameter. Damit aktivierst du das Write-Ahead-Log, das kleine Schreibvorgänge erheblich beschleunigt. Als Antwort erhältst du eine Zeile mit `wal`. Die Einstellung bleibt für diese Datenbank erhalten. Ein einmaliger Aufruf genügt, weitere Aufrufe schaden nicht. Plugins können das Protokoll nicht wieder abschalten. Bei einem Stromausfall können die letzten Änderungen verloren gehen, die Datenbank bleibt aber intakt. Innerhalb einer Transaktion oder solange ein anderes Programm die Datei nutzt, schlägt die Anweisung fehl und die Datenbank bleibt unverändert. Ältere Server lehnen die Anweisung grundsätzlich ab.

Bei aktiviertem Protokoll stehen die neuesten Änderungen in `plugin.sqlite-wal`, bis SQLite sie in `plugin.sqlite` überträgt. Nach einer großen Transaktion behält die Protokolldatei ihre Größe, bis das Plugin entladen wird oder der Server stoppt. Halte den Server an, bevor du die Datenbank von Hand kopierst oder in einem anderen Programm öffnest. Kopien der beiden Dateien aus unterschiedlichen Zeitpunkten passen nicht zusammen. Außerdem kann ein anderes Programm die Protokolldatei entfernen, während der Server noch hineinschreibt. Kopiere nach einem Absturz beide Dateien, da das Protokoll noch die letzten Änderungen enthalten kann.

`async_send`, `async_result` und `async_cancel` melden die genannten Fehler auch in Regionen sofort. Alle drei liefern `bad_handle`, wenn das Handle keinen Vorgang bezeichnet. Aufträge aus einer Region führt der Host erst an der Barriere aus. Für das Plugin sind die Auswirkungen schon im Aufruf selbst sichtbar und bei Erfolg auch in allen folgenden Aufrufen. Ein im aktuellen Tick gestarteter Vorgang hat den Status `pending`. Über einen gerade geöffneten Socket kannst du schon senden. Bei einem abgebrochenen Vorgang erhältst du `stale_handle`. Ist ein Socket an der Barriere bereits geschlossen, verwirft der Server die ausstehenden Sendungen und protokolliert eine Warnung.

## Zwischen zwei Ticks {#between-two-ticks}

Ein Ergebnis wartet normalerweise auf den Beginn des nächsten Ticks. Zehn Anfragen, die jeweils die vorherige Antwort brauchen, dauern also zehn Ticks. Mit `between_ticks = true` in seiner `plugin.toml` erhält ein Plugin Ergebnisse auch zwischen zwei Ticks, sobald sie da sind, und was es daraufhin anfordert, geht sofort hinaus.

Nach den `@io`-Handlern ruft der Server die `@on_between`-Funktion des Plugins auf, `fn name(ctx: GlobalCtx)`, falls es eine hat. Mit `between_ask` kann das Plugin diesen Aufruf auch anfordern.

- Eine Runde, also die `@io`-Handler und `@on_between` zusammen, darf 10 ms dauern. `between_left` sagt, wie viel davon übrig ist. Alle Plugins zusammen haben zwischen zwei Ticks 30 ms. Was eine Runde darüber hinaus braucht, fehlt den nächsten.
- Zwischen zwei Runden verarbeitet der Server die Pakete der Spieler. Die Welt kann sich seit der letzten also geändert haben. Aufgaben, Datagramme an einen UDP-Listener und eine Verbindung zu einem TCP-Port, an dem keine andere offen ist, kommen weiterhin mit dem Tick.
- Ein Server, dessen Ticks ihre vollen 50 ms brauchen, hat dazwischen keine Zeit. Ergebnisse kommen dann zu Beginn des nächsten Ticks, wie ohne diesen Schlüssel.

### Arbeit, die warten kann {#work-that-can-wait}

Ein Plugin, das viel zu berechnen hat, kann das in Schritten tun und nach jedem `between_left` prüfen. Zwischen zwei Ticks ist das der Rest der Runde. In einem Tick ist es der Rest der 5 ms, die alle Plugins zusammen für solche Arbeit haben. So geht es auch auf einem Server ein wenig weiter, der zwischen den Ticks keine Zeit hat. Bei 0 hebt das Plugin den Rest für später auf und fordert mit `between_ask` eine Runde an. Vor dem ersten Tick und während das Plugin geladen, neu geladen oder beendet wird, sind es stattdessen bis zu 10 Sekunden. In einem Tick, der schon eine Sekunde dauert, ist es 0.

## Aufzeichnung und Wiedergabe {#recording-and-replay}

Bei jeder Sammelrunde (`ServiceHost.cut`) mit laufenden Vorgängen speichert ein aufzeichnender `Link` einen `PLUGIN_IO`-Block, auch wenn er leer ist. Die Einträge sind nach Handle sortiert und enthalten jeweils das Handle des Vorgangs, das kodierte Ergebnis und eine Markierung für das Ende des Vorgangs. Bei der Wiedergabe ordnet der Host die Vorgänge anhand ihrer Handles zu und liefert die Blöcke zu denselben Zeitpunkten, ohne die Datei erneut zu lesen.

Behandle Aufzeichnungen vertraulich. Sie können den vollständigen Dateiinhalt und Fehlermeldungen enthalten, selbst wenn dein Plugin nur die Anzahl der Bytes protokolliert.

API-Referenz für [asynchrone Ein- und Ausgabe](api/async.md).
