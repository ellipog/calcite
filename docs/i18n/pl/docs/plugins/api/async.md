---
title: Asynchroniczne wejście i wyjście
description: Wysyłaj żądania HTTP, odczytuj i zapisuj pliki, wykonuj zapytania SQLite i otwieraj gniazda bez wstrzymywania ticka.
---

# Asynchroniczne wejście i wyjście

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Operacje wejścia i wyjścia wykonywane poza tickiem. Ich wyniki trafiają do ticka jako zarejestrowane dane wejściowe, dzięki czemu `--replay` odtwarza je bez dostępu do systemów zewnętrznych (D21).

## async_http

Rozpoczyna żądanie HTTP lub HTTPS poza tickiem. W zakresie net mogą je rozpocząć wyłącznie funkcja zwrotna logowania dostawcy uwierzytelniania i wywołania `frame` wtyczki tłumaczącej protokół podczas logowania (z wyjątkiem `closed` i `accepted`).

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 115 | 1.0 | region, global, net, server, live | `net_http` | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_async_http(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `request` | `bytes` | Znacznik złożony NBT z polami `method`, `url`, `headers` i `body`. |
| `callback` | `u32` | Numer funkcji zwrotnej przekazywany do `on_call` wtyczki po zakończeniu operacji. |

Wynik: [`handle:async_op`](README.md#handles). Operacja.

## async_file

Rozpoczyna poza tickiem operację na pliku w katalogu `plugins/<id>/files/`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 116 | 1.0 | region, global, server, live | `files` | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_async_file(uint64_t ctx, uint32_t op, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len, uint32_t callback, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `op` | [`enum:FileOp`](types.md#fileop) | Rodzaj operacji do wykonania. |
| `path` | `str` | Ścieżka względem katalogu `plugins/<id>/files/`. Nie może wykraczać poza ten katalog. |
| `data` | `bytes` | Dane do zapisania lub dopisania albo pusta wartość. |
| `callback` | `u32` | Numer funkcji zwrotnej. |

Wynik: [`handle:async_op`](README.md#handles). Operacja.

## async_sql

Poza tickiem wykonuje instrukcję w bazie SQLite należącej do wtyczki. W zakresie net mogą ją uruchomić wyłącznie funkcja zwrotna logowania dostawcy uwierzytelniania i wywołania `frame` wtyczki tłumaczącej protokół podczas logowania (z wyjątkiem `closed` i `accepted`).

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 117 | 1.0 | region, global, net, server, live | `sqlite` | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_async_sql(uint64_t ctx, const uint8_t* sql_ptr, size_t sql_len, const uint8_t* params_ptr, size_t params_len, uint32_t callback, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `sql` | `str` | Instrukcja ze znacznikami `?` w miejscach parametrów. |
| `params` | `bytes` | Lista parametrów w formacie NBT. |
| `callback` | `u32` | Numer funkcji zwrotnej. |

Wynik: [`handle:async_op`](README.md#handles). Operacja.

## async_socket

Otwiera gniazdo poza tickiem. Każda odebrana wiadomość ponownie sygnalizuje zakończenie operacji.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 118 | 1.0 | region, global, net, server, live | `sockets` | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_async_socket(uint64_t ctx, uint32_t kind, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `kind` | [`enum:SocketKind`](types.md#socketkind) | TCP, UDP lub WebSocket. |
| `address` | `str` | `host:port` lub adres URL ze schematem `ws://` albo `wss://`. |
| `callback` | `u32` | Numer funkcji zwrotnej. |

Wynik: [`handle:async_op`](README.md#handles). Gniazdo.

## async_send

Wysyła bajty przez otwarte gniazdo.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 119 | 1.0 | region, global, net, server, live | brak | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_async_send(uint64_t ctx, uint64_t op, const uint8_t* data_ptr, size_t data_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Gniazdo. |
| `data` | `bytes` | Bajty. |

W razie powodzenia zwraca 0.

## async_result

Wynik zakończonej operacji w postaci zapisanej w dzienniku danych wejściowych. Przed zakończeniem operacji funkcja zwraca `pending`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 120 | 1.0 | region, global, net, server, live | brak | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_async_result(uint64_t ctx, uint64_t op, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Operacja. |

Wynik: `bytes`. Znacznik złożony NBT zawierający `ok`, a następnie `status`, `headers` i `body` dla HTTP, `data` dla plików i gniazd, `rows` dla SQL lub `error` w razie błędu.

## async_cancel

Anuluje operację lub zamyka gniazdo.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 121 | 1.0 | region, global, net, server, live | brak | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_async_cancel(uint64_t ctx, uint64_t op);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Operacja. |

W razie powodzenia zwraca 0.

## async_udp_listen

Nasłuchuje poza tickiem. Pierwszy pomyślny wynik potwierdza powiązanie gniazda z adresem. Kolejne wywołania zwrotne przekazują partie datagramów do kit.udp_messages. Funkcja jest niedostępna podczas nagrywania lub odtwarzania.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 232 | 1.6 | global, server, live | `udp_listen` | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_async_udp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `address` | `str` | Lokalny adres IP podany wprost lub localhost oraz port od 1024 do 65535. |
| `callback` | `u32` | Numer funkcji zwrotnej. |

Wynik: [`handle:async_op`](README.md#handles). Gniazdo nasłuchujące. Do wysyłania użyj kit.udp_reply, a do zamknięcia gniazda użyj async_cancel.

## async_wait

Holder serveren igjen til en av pluginens operasjoner har et resultat eller en av dens socketer en melding, eller til `timeout_ms` er over. Kode skrevet for Paper gjør dette når den spør nettet eller en database på hovedtråden. `async_result` gir deretter resultatet, og callbacken kalles ikke for det. Det neste kallet gir det neste. Tiden teller ikke mot pluginens budsjetter. I en tick kan en plugin vente like lenge som `hold_tick` lar den bruke på en tick, 5 sekunder, og alle plugins til sammen 15 med filene og chunkene sine, mindre når `crash-hang-seconds` eller `max-tick-time` er under 25 sekunder. Mens serveren starter, før den første ticken, har en plugin ett minutt. En native plugin får `unsupported`. I net-konteksten kan bare en behandler av `player_login` kalle den.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 610 | 1.31 | global, net, server, live | `hold_tick` | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_async_wait(uint64_t ctx, uint32_t timeout_ms, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `timeout_ms` | `u32` | Det lengste den skal vente, i millisekunder. |

Wynik: [`layout:AsyncWait`](types.md#asyncwait). Hva som kom, og hvor lang tid det tok.

## async_tcp_listen

Lytter etter TCP-tilkoblinger. Det første resultatet sier at porten er åpen, med `address` og `port`, eller hvorfor den ikke er det. Hver tilkobling som kommer, er et resultat med `connection`, en egen operasjon med samme callback, og `address` og `port` den kommer fra. Det den sender, og at den tar slutt, er resultater av den operasjonen, som for en TCP-socket. Avbrytes lytteren, lukkes porten, mens tilkoblingene forblir åpne. `denied` for en adresse operatørens `listen` ikke tillater, og ved opptak eller avspilling. Serveren logger hver port en plugin åpner.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 614 | 1.31 | global, server, live | `tcp_listen` | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_async_tcp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `address` | `str` | `vert:port`, med en av maskinens IP-adresser, `localhost`, eller `*` for alle adresser. Port 0 er en systemet velger. En under 1024 krever operatørens `listen`. |
| `callback` | `u32` | Callbacknummeret. |

Wynik: [`handle:async_op`](README.md#handles). Lytteren. `async_cancel` lukker porten.

## between_ask

Ber om et `between`-kall så snart serveren har tid mellom to tick. Å be igjen før det kommer, endrer ingenting. Returnerer `unsupported` til en plugin uten `between_ticks = true` i `plugin.toml`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 630 | 1.31 | global, server, live | brak | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_between_ask(uint64_t ctx);
```

W razie powodzenia zwraca 0.

## between_left

Hvor mye lenger `between`-kallet kan vare, slik det står i inndataloggen. En plugin med mer å gjøre enn det er plass til, ser på dette mellom stegene sine og ber så om et nytt kall. Det den bruker utover dette, trekkes fra de senere kallene. 0 i alle andre kall.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 631 | 1.31 | global, server, live | brak | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_between_left(uint64_t ctx);
```

Zwraca liczbę elementów. Tiden som er igjen, i mikrosekunder.

## async_hash

Hasher et passord utenfor ticken, siden det å lagre og sjekke et skal ta tid: med Argon2, BCrypt eller PBKDF2. Noen få hasher kjører samtidig, med 256 MiB minne til sammen, og de andre venter på tur. `bad_argument` for en forespørsel som ikke kan leses, eller som ber om mer enn én hash får koste. I net-konteksten kan bare innloggingscallbacken til autentiseringsleverandøren og login-`frame`-kall fra en oversetter-plugin (unntatt `closed` og `accepted`) starte en. En behandler av `player_login` kan også gjøre det.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 654 | 1.31 | region, global, net, server, live | brak | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_async_hash(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `request` | `bytes` | En NBT-compound: `algorithm`, én av `argon2d`, `argon2i`, `argon2id`, `bcrypt`, `pbkdf2_sha1`, `pbkdf2_sha256`, `pbkdf2_sha384` og `pbkdf2_sha512`, `password` og `salt`, bytearrayer, `rounds`, hvor mange ganger, og `length`, hvor mange byte som skal gis, 32 når den utelates. Argon2 har også `memory` i KiB, 65536 når den utelates, `lanes`, 1 når den utelates, og bytearrayene `secret` og `data`. |
| `callback` | `u32` | Callbacknummeret pluginens `on_call` får når den er ferdig. `async_result` har da hashens byte i `data`. |

Wynik: [`handle:async_op`](README.md#handles). Operasjonen.

## async_start_tls

Fortsetter med TLS over en åpen TCP-socket, for en protokoll som begynner ukryptert og så bytter, når pluginen har lest serverens svar på det. Socketen beholder handlen sin. Det neste resultatet sier at den er åpen igjen, med det som ble avtalt, som for en socket av typen `tls`, eller hvorfor ikke, og da er socketen lukket: den går aldri tilbake til ukryptert. Fram til det resultatet gir `async_send` `pending` og sender ingenting. Det som ble sendt før, går først. `conflict` så lenge pluginen ikke har fått noe serveren har sendt, `pending` før socketen er åpen, `bad_handle` for alt annet enn en TCP-tilkobling pluginen åpnet, og `bad_argument` for en vert som ikke kan være en. Sier serveren mer før håndtrykket, avvises det, siden det kom ukryptert, og socketen lukkes. I net-konteksten kan bare en behandler av `player_login` kalle den.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 705 | 1.31 | region, global, net, server, live | `sockets` | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_async_start_tls(uint64_t ctx, uint64_t op, const uint8_t* server_ptr, size_t server_len, uint32_t own_check);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Socketen. |
| `server` | `str` | Hvem serverens sertifikat må gjelde for: navnet pluginen koblet til, uten porten. Sertifikater i PEM etter et linjeskift stoles på i stedet for systemets. |
| `own_check` | `bool` | Om pluginen klarer seg uten Calcites kontroll av det sertifikatet, fordi den kontrollerer det selv eller godtar et hvilket som helst. Det gjelder bare for en server på denne maskinen eller på en privat adresse, etter hvor socketen faktisk er koblet til. Da er `checked` i resultatet 0, med IP-adressen i `address`. Alle andre steder kontrolleres det uansett. |

W razie powodzenia zwraca 0.
