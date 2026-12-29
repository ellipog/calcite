---
title: Asynchrone Ein- und Ausgabe
description: HTTP-Anfragen senden, Dateien lesen und schreiben, SQLite abfragen und Sockets öffnen, ohne den Tick aufzuhalten.
---

# Asynchrone Ein- und Ausgabe

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Ein- und Ausgabe außerhalb des Ticks. Die Ergebnisse fließen als aufgezeichnete Eingaben in den Tick ein, sodass `--replay` sie ohne externe Zugriffe reproduziert (D21).

## async_http

Startet eine HTTP- oder HTTPS-Anfrage außerhalb des Ticks. Im Netzwerkbereich dürfen nur der Anmelde-Callback des Authentifizierungsproviders und die `frame`-Aufrufe eines Übersetzungsplugins während der Anmeldung eine Anfrage starten. Ausgenommen sind `closed` und `accepted`. Auch ein Handler für `player_login` darf das.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 115 | 1.0 | region, global, net, server, live | `net_http` | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_http(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `request` | `bytes` | Ein NBT-Compound mit `method`, `url`, `headers` und `body`. |
| `callback` | `u32` | Die Callback-Nummer, die `on_call` des Plugins nach Abschluss erhält. |

Ergebnis: [`handle:async_op`](README.md#handles). Der Vorgang.

## async_file

Startet außerhalb des Ticks einen Dateivorgang unter `plugins/<id>/files/`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 116 | 1.0 | region, global, server, live | `files` | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_file(uint64_t ctx, uint32_t op, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `op` | [`enum:FileOp`](types.md#fileop) | Die auszuführende Aktion. |
| `path` | `str` | Ein relativer Pfad innerhalb von `plugins/<id>/files/`. Er darf nicht aus diesem Verzeichnis herausführen. |
| `data` | `bytes` | Die zu schreibenden oder anzuhängenden Daten oder ein leerer Wert. |
| `callback` | `u32` | Die Callback-Nummer. |

Ergebnis: [`handle:async_op`](README.md#handles). Der Vorgang.

## async_sql

Führt außerhalb des Ticks eine Anweisung in der eigenen SQLite-Datenbank des Plugins aus. Im Netzwerkbereich dürfen nur der Anmelde-Callback des Authentifizierungsproviders und die `frame`-Aufrufe eines Übersetzungsplugins während der Anmeldung eine Anweisung starten. Ausgenommen sind `closed` und `accepted`. Auch ein Handler für `player_login` darf das.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 117 | 1.0 | region, global, net, server, live | `sqlite` | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_sql(uint64_t ctx, const uint8_t* sql_ptr, size_t sql_len, const uint8_t* params_ptr, size_t params_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `sql` | `str` | Die Anweisung mit `?` als Platzhalter für Parameter. |
| `params` | `bytes` | Eine NBT-Liste der Parameter. |
| `callback` | `u32` | Die Callback-Nummer. |

Ergebnis: [`handle:async_op`](README.md#handles). Der Vorgang.

## async_socket

Öffnet einen Socket außerhalb des Ticks. Jede eingehende Nachricht löst erneut eine Abschlussmeldung für den Vorgang aus. Im Netzwerkbereich darf das nur ein Handler für `player_login`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 118 | 1.0 | region, global, net, server, live | `sockets` | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_socket(uint64_t ctx, uint32_t kind, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `kind` | [`enum:SocketKind`](types.md#socketkind) | TCP, UDP, WebSocket oder TLS. |
| `address` | `str` | `host:port` oder eine URL mit `ws://` oder `wss://`. |
| `callback` | `u32` | Die Callback-Nummer. |

Ergebnis: [`handle:async_op`](README.md#handles). Der Socket.

## async_send

Sendet Bytes über einen offenen Socket. Im Netzwerkbereich darf das nur ein Handler für `player_login`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 119 | 1.0 | region, global, net, server, live | keine | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_send(uint64_t ctx, uint64_t op, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Der Socket. |
| `data` | `bytes` | Die Bytes. |

Gibt bei Erfolg 0 zurück.

## async_result

Das Ergebnis eines abgeschlossenen Vorgangs laut Eingabeprotokoll. Bis zum Abschluss liefert der Aufruf `pending`. Im Netzwerkbereich darf das nur ein Handler für `player_login` aufrufen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 120 | 1.0 | region, global, net, server, live | keine | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_result(uint64_t ctx, uint64_t op, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Der Vorgang. |

Ergebnis: `bytes`. Ein NBT-Compound mit `ok` und je nach Vorgang `status`, `headers` und `body` für HTTP, `data` für Dateien und Sockets, `rows` für SQL oder im Fehlerfall `error`.

## async_cancel

Bricht einen Vorgang ab oder schließt einen Socket. Im Netzwerkbereich darf das nur ein Handler für `player_login`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 121 | 1.0 | region, global, net, server, live | keine | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_cancel(uint64_t ctx, uint64_t op);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Der Vorgang. |

Gibt bei Erfolg 0 zurück.

## async_udp_listen

Empfängt Datagramme außerhalb des Ticks. Die erste Erfolgsmeldung bestätigt die Bindung an die Adresse. Weitere Callbacks liefern jeweils mehrere Datagramme für kit.udp_messages. Während einer Aufzeichnung oder Wiedergabe nicht verfügbar.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 232 | 1.6 | global, server, live | `udp_listen` | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_udp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `address` | `str` | Eine lokale IP-Adresse in numerischer Schreibweise oder localhost sowie ein Port von 1024 bis 65535. Steht nach einem Zeilenumbruch `from`, kommt jedes Datagramm mit der Adresse seines Absenders (seit 1.900). Lies sie mit kit.udp_messages_from. |
| `callback` | `u32` | Die Callback-Nummer. |

Ergebnis: [`handle:async_op`](README.md#handles). Der Listener. Verwende kit.udp_reply zum Senden und async_cancel zum Schließen.

## async_wait

Hält den Server an, bis ein Vorgang des Plugins ein Ergebnis oder einer seiner Sockets eine Nachricht hat oder `timeout_ms` vorbei ist. Für Paper geschriebener Code tut das, wenn er im Hauptthread das Web oder eine Datenbank abfragt. `async_result` liefert dann das Ergebnis, der Callback wird dafür nicht aufgerufen. Der nächste Aufruf liefert das nächste. Die Zeit zählt nicht zum Budget des Plugins. In einem Tick kann ein Plugin so lange warten, wie `hold_tick` es über einen Tick hinaus erlaubt, also 5 Sekunden, alle Plugins zusammen mit ihren Dateien und Chunks 15. Es ist weniger, wenn `crash-hang-seconds` oder `max-tick-time` unter 25 Sekunden liegt. Beim Serverstart, vor dem ersten Tick, hat ein Plugin eine Minute. Ein natives Plugin erhält `unsupported`. Im Netzwerkbereich darf das nur ein Handler für `player_login`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1610 | 1.900 | global, net, server, live | `hold_tick` | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_wait(uint64_t ctx, uint32_t timeout_ms, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `timeout_ms` | `u32` | Die längste Wartezeit in Millisekunden. |

Ergebnis: [`layout:AsyncWait`](types.md#asyncwait). Was eingetroffen ist und wie lange es gedauert hat.

## async_tcp_listen

Lauscht auf TCP-Verbindungen. Das erste Ergebnis meldet, dass der Port offen ist, mit `address` und `port`, oder warum nicht. Jede eingehende Verbindung ist ein Ergebnis mit `connection`, einem eigenen Vorgang mit demselben Callback, und mit `address` und `port` der Gegenstelle. Was sie sendet und ihr Ende sind Ergebnisse dieses Vorgangs, wie bei einem TCP-Socket. Wird der Listener abgebrochen, schließt sich der Port, und seine Verbindungen bleiben offen. `denied` für eine Adresse, die `listen` des Operators nicht erlaubt, sowie bei Aufzeichnung und Wiedergabe. Der Server protokolliert jeden Port, den ein Plugin öffnet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1614 | 1.900 | global, server, live | `tcp_listen` | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_tcp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `address` | `str` | `host:port` mit einer IP-Adresse des Rechners, `localhost` oder `*` für alle Adressen. Bei Port 0 wählt das System einen. Ein Port unter 1024 braucht `listen` des Operators. |
| `callback` | `u32` | Die Callback-Nummer. |

Ergebnis: [`handle:async_op`](README.md#handles). Der Listener. `async_cancel` schließt den Port.

## between_ask

Fordert einen `between`-Aufruf an, sobald der Server zwischen zwei Ticks Zeit hat. Eine weitere Anforderung davor ändert nichts. Liefert `unsupported` für ein Plugin ohne `between_ticks = true` in `plugin.toml`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1630 | 1.900 | global, server, live | keine | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_between_ask(uint64_t ctx);
```

Gibt bei Erfolg 0 zurück.

## between_left

Wie lange der `between`-Aufruf noch dauern darf, laut Eingabeprotokoll. Ein Plugin mit mehr Arbeit, als hineinpasst, prüft das zwischen seinen Schritten und fordert dann einen weiteren Aufruf an. Was es darüber hinaus braucht, wird von späteren Aufrufen abgezogen. In einem Tick sagt es, wie lange das Plugin noch mit Arbeit weitermachen darf, die auch bis zur Zeit zwischen den Ticks warten könnte: Alle Plugins zusammen haben dafür 5 ms pro Tick. Vor dem ersten Tick und während das Plugin geladen, neu geladen oder beendet wird, sind es stattdessen bis zu 10 Sekunden. In einem Tick, der schon eine Sekunde dauert, ist es 0.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1631 | 1.900 | global, server, live | keine | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_between_left(uint64_t ctx);
```

Gibt die Anzahl zurück. Die verbleibende Zeit in Mikrosekunden.

## async_hash

Hasht ein Passwort außerhalb des Ticks mit Argon2, BCrypt oder PBKDF2, da das Speichern und Prüfen lange dauern soll. Einige Hashes laufen gleichzeitig mit zusammen 256 MiB Speicher, die übrigen warten. `bad_argument` für eine nicht lesbare Anfrage oder eine, die mehr verlangt, als ein Hash kosten darf. Im Netzwerkbereich dürfen nur der Anmelde-Callback des Authentifizierungsproviders und die `frame`-Aufrufe eines Übersetzungsplugins während der Anmeldung einen Hash starten, ausgenommen `closed` und `accepted`. Auch ein Handler für `player_login` darf das.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1654 | 1.900 | region, global, net, server, live | keine | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_hash(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `request` | `bytes` | Ein NBT-Compound: `algorithm`, eines von `argon2d`, `argon2i`, `argon2id`, `bcrypt`, `pbkdf2_sha1`, `pbkdf2_sha256`, `pbkdf2_sha384` und `pbkdf2_sha512`, `password` und `salt` als Byte-Arrays, `rounds`, die Anzahl der Durchläufe, und `length`, die Anzahl der gewünschten Bytes, ohne Angabe 32. Argon2 hat außerdem `memory` in KiB, ohne Angabe 65536, `lanes`, ohne Angabe 1, und die Byte-Arrays `secret` und `data`. |
| `callback` | `u32` | Die Callback-Nummer, die `on_call` des Plugins beim Abschluss erhält. `async_result` enthält dann die Bytes des Hashes in `data`. |

Ergebnis: [`handle:async_op`](README.md#handles). Der Vorgang.

## async_start_tls

Setzt einen offenen TCP-Socket unter TLS fort, für ein Protokoll, das unverschlüsselt beginnt und dann umschaltet, sobald das Plugin die Antwort des Servers darauf gelesen hat. Der Socket behält sein Handle. Sein nächstes Ergebnis sagt, dass er wieder offen ist und was vereinbart wurde, wie bei einem Socket vom Typ `tls`, oder warum nicht. Dann wird er geschlossen und kehrt nie zur unverschlüsselten Verbindung zurück. Bis zu diesem Ergebnis liefert `async_send` `pending` und sendet nichts. Zuvor Gesendetes geht zuerst hinaus. `conflict`, solange etwas vom Server Gesendetes noch nicht an das Plugin übergeben ist, `pending`, bevor der Socket offen ist, `bad_handle` für alles außer einer vom Plugin geöffneten TCP-Verbindung und `bad_argument` für einen ungültigen Host. Sendet der Server vor dem Handshake noch etwas, wird das abgelehnt, weil es unverschlüsselt kam, und der Socket geschlossen. Im Netzwerkbereich darf das nur ein Handler für `player_login`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1705 | 1.900 | region, global, net, server, live | `sockets` | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_start_tls(uint64_t ctx, uint64_t op, const uint8_t* server_ptr, size_t server_len, uint32_t own_check);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Der Socket. |
| `server` | `str` | Für wen das Zertifikat des Servers gelten muss: der Name, mit dem sich das Plugin verbunden hat, ohne Port. Zertifikaten im PEM-Format nach einem Zeilenumbruch wird statt denen des Systems vertraut. |
| `own_check` | `bool` | Ob das Plugin auf die Zertifikatsprüfung durch Calcite verzichtet, weil es selbst prüft oder jedes annimmt. Das gilt nur für einen Server auf diesem Rechner oder an einer privaten Adresse, je nachdem, womit der Socket tatsächlich verbunden ist. `checked` im Ergebnis ist dann 0, mit der IP in `address`. Überall sonst wird trotzdem geprüft. |

Gibt bei Erfolg 0 zurück.
