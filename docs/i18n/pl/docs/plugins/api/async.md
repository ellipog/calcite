---
title: Asynchroniczne wejście i wyjście
description: Wysyłaj żądania HTTP, odczytuj i zapisuj pliki, wykonuj zapytania SQLite i otwieraj gniazda bez wstrzymywania ticka.
---

# Asynchroniczne wejście i wyjście

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Operacje wejścia i wyjścia wykonywane poza tickiem. Ich wyniki trafiają do ticka jako zarejestrowane dane wejściowe, dzięki czemu `--replay` odtwarza je bez dostępu do systemów zewnętrznych (D21).

## async_http

Rozpoczyna żądanie HTTP lub HTTPS poza tickiem. W zakresie net mogą je rozpocząć wyłącznie funkcja zwrotna logowania dostawcy uwierzytelniania i wywołania `frame` wtyczki tłumaczącej protokół podczas logowania (z wyjątkiem `closed` i `accepted`). Może to zrobić także funkcja obsługi `player_login`.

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

Poza tickiem wykonuje instrukcję w bazie SQLite należącej do wtyczki. W zakresie net mogą ją uruchomić wyłącznie funkcja zwrotna logowania dostawcy uwierzytelniania i wywołania `frame` wtyczki tłumaczącej protokół podczas logowania (z wyjątkiem `closed` i `accepted`). Może to zrobić także funkcja obsługi `player_login`.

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

Otwiera gniazdo poza tickiem. Każda odebrana wiadomość ponownie sygnalizuje zakończenie operacji. W zakresie net może ją wywołać tylko funkcja obsługi `player_login`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 118 | 1.0 | region, global, net, server, live | `sockets` | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_async_socket(uint64_t ctx, uint32_t kind, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `kind` | [`enum:SocketKind`](types.md#socketkind) | TCP, UDP, WebSocket lub TLS. |
| `address` | `str` | `host:port` lub adres URL ze schematem `ws://` albo `wss://`. |
| `callback` | `u32` | Numer funkcji zwrotnej. |

Wynik: [`handle:async_op`](README.md#handles). Gniazdo.

## async_send

Wysyła bajty przez otwarte gniazdo. W zakresie net może ją wywołać tylko funkcja obsługi `player_login`.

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

Wynik zakończonej operacji w postaci zapisanej w dzienniku danych wejściowych. Przed zakończeniem operacji funkcja zwraca `pending`. W zakresie net może ją wywołać tylko funkcja obsługi `player_login`.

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

Anuluje operację lub zamyka gniazdo. W zakresie net może ją wywołać tylko funkcja obsługi `player_login`.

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
| `address` | `str` | Lokalny adres IP podany wprost lub localhost oraz port od 1024 do 65535. Jeśli po znaku nowego wiersza stoi `from`, każdy datagram ma adres nadawcy (od 1.900). Odczytaj je za pomocą kit.udp_messages_from. |
| `callback` | `u32` | Numer funkcji zwrotnej. |

Wynik: [`handle:async_op`](README.md#handles). Gniazdo nasłuchujące. Do wysyłania użyj kit.udp_reply, a do zamknięcia gniazda użyj async_cancel.

## async_wait

Wstrzymuje serwer, dopóki jedna z operacji wtyczki nie da wyniku, jedno z jej gniazd nie otrzyma wiadomości lub nie minie `timeout_ms`. Tak działa kod napisany dla Paper, który w głównym wątku pyta sieć lub bazę danych. `async_result` zwraca potem wynik, a wywołanie zwrotne nie jest dla niego uruchamiane. Następne wywołanie zwraca następny wynik. Ten czas nie wlicza się do budżetu wtyczki. W ticku wtyczka może czekać tak długo, jak `hold_tick` pozwala jej przekroczyć tick, czyli 5 sekund, a wszystkie wtyczki łącznie z plikami i chunkami 15. Limit jest mniejszy, jeśli `crash-hang-seconds` lub `max-tick-time` wynosi mniej niż 25 sekund. Podczas uruchamiania serwera, przed pierwszym tickiem, wtyczka ma minutę. Wtyczka natywna otrzymuje `unsupported`. W zakresie net może ją wywołać tylko funkcja obsługi `player_login`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1610 | 1.900 | global, net, server, live | `hold_tick` | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_async_wait(uint64_t ctx, uint32_t timeout_ms, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `timeout_ms` | `u32` | Najdłuższy czas oczekiwania w milisekundach. |

Wynik: [`layout:AsyncWait`](types.md#asyncwait). Co nadeszło i jak długo to trwało.

## async_tcp_listen

Nasłuchuje połączeń TCP. Pierwszy wynik mówi, że port jest otwarty, z jego `address` i `port`, albo dlaczego nie jest. Każde przychodzące połączenie to wynik z `connection`, czyli osobną operacją z tym samym wywołaniem zwrotnym, oraz z `address` i `port` drugiej strony. Przysłane dane i zakończenie połączenia są wynikami tej operacji, tak jak dla gniazda TCP. Anulowanie nasłuchiwania zamyka port, a jego połączenia pozostają otwarte. Zwraca `denied` dla adresu, na który nie pozwala `listen` operatora, oraz podczas nagrywania i odtwarzania. Serwer zapisuje w dzienniku każdy port otwarty przez wtyczkę.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1614 | 1.900 | global, server, live | `tcp_listen` | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_async_tcp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `address` | `str` | `host:port` z adresem IP tego komputera, `localhost` lub `*` dla wszystkich adresów. Port 0 oznacza port wybrany przez system. Port poniżej 1024 wymaga `listen` od operatora. |
| `callback` | `u32` | Numer funkcji zwrotnej. |

Wynik: [`handle:async_op`](README.md#handles). Operacja nasłuchiwania. `async_cancel` zamyka port.

## between_ask

Prosi o wywołanie `between`, gdy tylko serwer będzie miał czas między dwoma tickami. Ponowna prośba przed jego nadejściem niczego nie zmienia. Zwraca `unsupported` wtyczce bez `between_ticks = true` w `plugin.toml`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1630 | 1.900 | global, server, live | brak | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_between_ask(uint64_t ctx);
```

W razie powodzenia zwraca 0.

## between_left

Jak długo może jeszcze trwać wywołanie `between`, zgodnie z zapisem w dzienniku danych wejściowych. Wtyczka, która ma więcej pracy, niż się zmieści, sprawdza to między krokami, a potem prosi o kolejne wywołanie. Czas zużyty ponad limit jest odejmowany od późniejszych wywołań. W ticku mówi, jak długo wtyczka może jeszcze wykonywać pracę, która równie dobrze mogłaby poczekać na czas między tickami: wszystkie wtyczki razem mają na to 5 ms w każdym ticku. Przed pierwszym tickiem oraz podczas ładowania, przeładowywania lub zamykania wtyczki jest to do 10 sekund. W ticku, który trwa już sekundę, jest to 0.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1631 | 1.900 | global, server, live | brak | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_between_left(uint64_t ctx);
```

Zwraca liczbę elementów. Pozostały czas w mikrosekundach.

## async_hash

Oblicza skrót hasła poza tickiem za pomocą Argon2, BCrypt lub PBKDF2, ponieważ zapisanie i sprawdzenie hasła powinno trwać długo. Kilka skrótów jest obliczanych jednocześnie, z łącznie 256 MiB pamięci, a pozostałe czekają na swoją kolej. Zwraca `bad_argument` dla żądania, którego nie można odczytać lub które przekracza dopuszczalny koszt jednego skrótu. W zakresie net mogą go rozpocząć wyłącznie funkcja zwrotna logowania dostawcy uwierzytelniania i wywołania `frame` wtyczki tłumaczącej protokół podczas logowania (z wyjątkiem `closed` i `accepted`). Może to zrobić także funkcja obsługi `player_login`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1654 | 1.900 | region, global, net, server, live | brak | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_async_hash(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `request` | `bytes` | Złożony tag NBT: `algorithm`, czyli jeden z `argon2d`, `argon2i`, `argon2id`, `bcrypt`, `pbkdf2_sha1`, `pbkdf2_sha256`, `pbkdf2_sha384` i `pbkdf2_sha512`, `password` i `salt` jako tablice bajtów, `rounds`, czyli liczba powtórzeń, oraz `length`, czyli liczba zwracanych bajtów, domyślnie 32. Argon2 ma też `memory` w KiB, domyślnie 65536, `lanes`, domyślnie 1, oraz tablice bajtów `secret` i `data`. |
| `callback` | `u32` | Numer wywołania zwrotnego, który `on_call` wtyczki otrzyma po zakończeniu. `async_result` zawiera wtedy bajty skrótu w `data`. |

Wynik: [`handle:async_op`](README.md#handles). Operacja.

## async_start_tls

Kontynuuje połączenie przez otwarte gniazdo TCP pod TLS, dla protokołu, który zaczyna bez szyfrowania i przełącza się, gdy wtyczka odczyta odpowiedź serwera w tej sprawie. Gniazdo zachowuje swój uchwyt. Jego następny wynik mówi, że jest znów otwarte i co uzgodniono, tak jak dla gniazda rodzaju `tls`, albo dlaczego się nie udało. Wtedy gniazdo zostaje zamknięte i nigdy nie wraca do połączenia nieszyfrowanego. Do czasu tego wyniku `async_send` zwraca `pending` i nic nie wysyła. Dane wysłane wcześniej idą pierwsze. Zwraca `conflict`, dopóki dane przysłane przez serwer nie zostały przekazane wtyczce, `pending`, zanim gniazdo się otworzy, `bad_handle` dla wszystkiego poza połączeniem TCP otwartym przez wtyczkę oraz `bad_argument` dla nieprawidłowego hosta. Jeśli serwer przyśle coś jeszcze przed uzgodnieniem TLS, dane zostaną odrzucone jako nieszyfrowane, a gniazdo zamknięte. W zakresie net może ją wywołać tylko funkcja obsługi `player_login`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1705 | 1.900 | region, global, net, server, live | `sockets` | `async_io` | odporne na zmiany wersji |

```c
int32_t calcite_v1_async_start_tls(uint64_t ctx, uint64_t op, const uint8_t* server_ptr, size_t server_len, uint32_t own_check);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Gniazdo. |
| `server` | `str` | Dla kogo musi być wystawiony certyfikat serwera: nazwa, z którą połączyła się wtyczka, bez portu. Certyfikaty w formacie PEM podane po znaku nowego wiersza są uznawane za zaufane zamiast certyfikatów systemowych. |
| `own_check` | `bool` | Czy wtyczka rezygnuje ze sprawdzania certyfikatu przez Calcite, bo sprawdza go sama lub przyjmuje dowolny. Działa to tylko dla serwera na tym komputerze lub pod adresem prywatnym, zależnie od tego, z czym gniazdo jest naprawdę połączone. `checked` w wyniku ma wtedy wartość 0, a `address` zawiera adres IP. W każdym innym przypadku certyfikat i tak jest sprawdzany. |

W razie powodzenia zwraca 0.
