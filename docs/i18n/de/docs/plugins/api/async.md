---
title: Asynchrone Ein- und Ausgabe
description: HTTP-Anfragen senden, Dateien lesen und schreiben, SQLite abfragen und Sockets öffnen, ohne den Tick aufzuhalten.
---

# Asynchrone Ein- und Ausgabe

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Ein- und Ausgabe außerhalb des Ticks. Die Ergebnisse fließen als aufgezeichnete Eingaben in den Tick ein, sodass `--replay` sie ohne externe Zugriffe reproduziert (D21).

## async_http

Startet eine HTTP- oder HTTPS-Anfrage außerhalb des Ticks. Im Netzwerkbereich dürfen nur der Anmelde-Callback des Authentifizierungsproviders und die `frame`-Aufrufe eines Übersetzungsplugins während der Anmeldung eine Anfrage starten. Ausgenommen sind `closed` und `accepted`.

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

Führt außerhalb des Ticks eine Anweisung in der eigenen SQLite-Datenbank des Plugins aus. Im Netzwerkbereich dürfen nur der Anmelde-Callback des Authentifizierungsproviders und die `frame`-Aufrufe eines Übersetzungsplugins während der Anmeldung eine Anweisung starten. Ausgenommen sind `closed` und `accepted`.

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

Öffnet einen Socket außerhalb des Ticks. Jede eingehende Nachricht löst erneut eine Abschlussmeldung für den Vorgang aus.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 118 | 1.0 | region, global, server, live | `sockets` | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_socket(uint64_t ctx, uint32_t kind, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `kind` | [`enum:SocketKind`](types.md#socketkind) | TCP, UDP oder WebSocket. |
| `address` | `str` | `host:port` oder eine URL mit `ws://` oder `wss://`. |
| `callback` | `u32` | Die Callback-Nummer. |

Ergebnis: [`handle:async_op`](README.md#handles). Der Socket.

## async_send

Sendet Bytes über einen offenen Socket.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 119 | 1.0 | region, global, server, live | keine | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_send(uint64_t ctx, uint64_t op, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Der Socket. |
| `data` | `bytes` | Die Bytes. |

Gibt bei Erfolg 0 zurück.

## async_result

Das Ergebnis eines abgeschlossenen Vorgangs laut Eingabeprotokoll. Bis zum Abschluss liefert der Aufruf `pending`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 120 | 1.0 | region, global, server, live | keine | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_result(uint64_t ctx, uint64_t op, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Der Vorgang. |

Ergebnis: `bytes`. Ein NBT-Compound mit `ok` und je nach Vorgang `status`, `headers` und `body` für HTTP, `data` für Dateien und Sockets, `rows` für SQL oder im Fehlerfall `error`.

## async_cancel

Bricht einen Vorgang ab oder schließt einen Socket.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 121 | 1.0 | region, global, server, live | keine | `async_io` | versionsunabhängig |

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
| `address` | `str` | Eine lokale IP-Adresse in numerischer Schreibweise oder localhost sowie ein Port von 1024 bis 65535. |
| `callback` | `u32` | Die Callback-Nummer. |

Ergebnis: [`handle:async_op`](README.md#handles). Der Listener. Verwende kit.udp_reply zum Senden und async_cancel zum Schließen.
