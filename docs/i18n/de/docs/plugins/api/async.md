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
| 118 | 1.0 | region, global, net, server, live | `sockets` | `async_io` | versionsunabhängig |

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

Das Ergebnis eines abgeschlossenen Vorgangs laut Eingabeprotokoll. Bis zum Abschluss liefert der Aufruf `pending`.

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

Bricht einen Vorgang ab oder schließt einen Socket.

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
| `address` | `str` | Eine lokale IP-Adresse in numerischer Schreibweise oder localhost sowie ein Port von 1024 bis 65535. |
| `callback` | `u32` | Die Callback-Nummer. |

Ergebnis: [`handle:async_op`](README.md#handles). Der Listener. Verwende kit.udp_reply zum Senden und async_cancel zum Schließen.

## async_wait

Holder serveren igjen til en av pluginens operasjoner har et resultat eller en av dens socketer en melding, eller til `timeout_ms` er over. Kode skrevet for Paper gjør dette når den spør nettet eller en database på hovedtråden. `async_result` gir deretter resultatet, og callbacken kalles ikke for det. Det neste kallet gir det neste. Tiden teller ikke mot pluginens budsjetter. I en tick kan en plugin vente like lenge som `hold_tick` lar den bruke på en tick, 5 sekunder, og alle plugins til sammen 15 med filene og chunkene sine, mindre når `crash-hang-seconds` eller `max-tick-time` er under 25 sekunder. Mens serveren starter, før den første ticken, har en plugin ett minutt. En native plugin får `unsupported`. I net-konteksten kan bare en behandler av `player_login` kalle den.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 610 | 1.31 | global, net, server, live | `hold_tick` | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_wait(uint64_t ctx, uint32_t timeout_ms, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `timeout_ms` | `u32` | Det lengste den skal vente, i millisekunder. |

Ergebnis: [`layout:AsyncWait`](types.md#asyncwait). Hva som kom, og hvor lang tid det tok.

## async_tcp_listen

Lytter etter TCP-tilkoblinger. Det første resultatet sier at porten er åpen, med `address` og `port`, eller hvorfor den ikke er det. Hver tilkobling som kommer, er et resultat med `connection`, en egen operasjon med samme callback, og `address` og `port` den kommer fra. Det den sender, og at den tar slutt, er resultater av den operasjonen, som for en TCP-socket. Avbrytes lytteren, lukkes porten, mens tilkoblingene forblir åpne. `denied` for en adresse operatørens `listen` ikke tillater, og ved opptak eller avspilling. Serveren logger hver port en plugin åpner.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 614 | 1.31 | global, server, live | `tcp_listen` | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_tcp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `address` | `str` | `vert:port`, med en av maskinens IP-adresser, `localhost`, eller `*` for alle adresser. Port 0 er en systemet velger. En under 1024 krever operatørens `listen`. |
| `callback` | `u32` | Callbacknummeret. |

Ergebnis: [`handle:async_op`](README.md#handles). Lytteren. `async_cancel` lukker porten.

## between_ask

Ber om et `between`-kall så snart serveren har tid mellom to tick. Å be igjen før det kommer, endrer ingenting. Returnerer `unsupported` til en plugin uten `between_ticks = true` i `plugin.toml`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 630 | 1.31 | global, server, live | keine | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_between_ask(uint64_t ctx);
```

Gibt bei Erfolg 0 zurück.

## between_left

Hvor mye lenger `between`-kallet kan vare, slik det står i inndataloggen. En plugin med mer å gjøre enn det er plass til, ser på dette mellom stegene sine og ber så om et nytt kall. Det den bruker utover dette, trekkes fra de senere kallene. 0 i alle andre kall.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 631 | 1.31 | global, server, live | keine | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_between_left(uint64_t ctx);
```

Gibt die Anzahl zurück. Tiden som er igjen, i mikrosekunder.

## async_hash

Hasher et passord utenfor ticken, siden det å lagre og sjekke et skal ta tid: med Argon2, BCrypt eller PBKDF2. Noen få hasher kjører samtidig, med 256 MiB minne til sammen, og de andre venter på tur. `bad_argument` for en forespørsel som ikke kan leses, eller som ber om mer enn én hash får koste. I net-konteksten kan bare innloggingscallbacken til autentiseringsleverandøren og login-`frame`-kall fra en oversetter-plugin (unntatt `closed` og `accepted`) starte en. En behandler av `player_login` kan også gjøre det.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 654 | 1.31 | region, global, net, server, live | keine | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_hash(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `request` | `bytes` | En NBT-compound: `algorithm`, én av `argon2d`, `argon2i`, `argon2id`, `bcrypt`, `pbkdf2_sha1`, `pbkdf2_sha256`, `pbkdf2_sha384` og `pbkdf2_sha512`, `password` og `salt`, bytearrayer, `rounds`, hvor mange ganger, og `length`, hvor mange byte som skal gis, 32 når den utelates. Argon2 har også `memory` i KiB, 65536 når den utelates, `lanes`, 1 når den utelates, og bytearrayene `secret` og `data`. |
| `callback` | `u32` | Callbacknummeret pluginens `on_call` får når den er ferdig. `async_result` har da hashens byte i `data`. |

Ergebnis: [`handle:async_op`](README.md#handles). Operasjonen.

## async_start_tls

Fortsetter med TLS over en åpen TCP-socket, for en protokoll som begynner ukryptert og så bytter, når pluginen har lest serverens svar på det. Socketen beholder handlen sin. Det neste resultatet sier at den er åpen igjen, med det som ble avtalt, som for en socket av typen `tls`, eller hvorfor ikke, og da er socketen lukket: den går aldri tilbake til ukryptert. Fram til det resultatet gir `async_send` `pending` og sender ingenting. Det som ble sendt før, går først. `conflict` så lenge pluginen ikke har fått noe serveren har sendt, `pending` før socketen er åpen, `bad_handle` for alt annet enn en TCP-tilkobling pluginen åpnet, og `bad_argument` for en vert som ikke kan være en. Sier serveren mer før håndtrykket, avvises det, siden det kom ukryptert, og socketen lukkes. I net-konteksten kan bare en behandler av `player_login` kalle den.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 705 | 1.31 | region, global, net, server, live | `sockets` | `async_io` | versionsunabhängig |

```c
int32_t calcite_v1_async_start_tls(uint64_t ctx, uint64_t op, const uint8_t* server_ptr, size_t server_len, uint32_t own_check);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Socketen. |
| `server` | `str` | Hvem serverens sertifikat må gjelde for: navnet pluginen koblet til, uten porten. Sertifikater i PEM etter et linjeskift stoles på i stedet for systemets. |
| `own_check` | `bool` | Om pluginen klarer seg uten Calcites kontroll av det sertifikatet, fordi den kontrollerer det selv eller godtar et hvilket som helst. Det gjelder bare for en server på denne maskinen eller på en privat adresse, etter hvor socketen faktisk er koblet til. Da er `checked` i resultatet 0, med IP-adressen i `address`. Alle andre steder kontrolleres det uansett. |

Gibt bei Erfolg 0 zurück.
