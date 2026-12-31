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
| 118 | 1.0 | region, global, server, live | `sockets` | `async_io` | odporne na zmiany wersji |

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
| 119 | 1.0 | region, global, server, live | brak | `async_io` | odporne na zmiany wersji |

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
| 120 | 1.0 | region, global, server, live | brak | `async_io` | odporne na zmiany wersji |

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
| 121 | 1.0 | region, global, server, live | brak | `async_io` | odporne na zmiany wersji |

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
