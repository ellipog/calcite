---
title: Podstawy
description: Sprawdzaj wersję i możliwości API wtyczek, odczytuj dane wejściowe wywołania, zwracaj wyniki i zapisuj komunikaty w dzienniku serwera.
---

# Podstawy

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Wersja ABI, dostępne możliwości, uprawnienia wtyczki, błędy, rejestrowanie komunikatów oraz dane wejściowe i wyjściowe bieżącego wywołania.

## abi_version

Wersja ABI hosta. Wtyczka skompilowana dla nowszej wersji pobocznej sprawdza dostępne możliwości przed użyciem funkcji dodanych od czasu wydania wersji hosta.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 0 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_abi_version(uint64_t ctx, uint32_t* out);
```

Wynik: `u32`. Wersja w postaci `major << 16 | minor`.

## has_feature

Czy ten host udostępnia daną funkcję (`host.has(feature)`).

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_has_feature(uint64_t ctx, uint32_t feature);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `feature` | `u32` | Bit funkcji. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## has_capability

Czy tej wtyczce przyznano dane uprawnienie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 2 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_has_capability(uint64_t ctx, uint32_t capability);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `capability` | `u32` | Bit uprawnienia. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## last_error

Opis przyczyny błędu ostatniego wywołania w bieżącym przebiegu wtyczki, przeznaczony do dzienników i komunikatów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 3 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_last_error(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `str`. Komunikat lub pusty tekst, jeśli żadne wywołanie nie zakończyło się błędem.

## log

Zapisuje wiersz w dzienniku serwera pod nazwą wtyczki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 4 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_log(uint64_t ctx, uint32_t level, const uint8_t* message_ptr, size_t message_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `level` | [`enum:LogLevel`](types.md#loglevel) | Poziom ważności wpisu. |
| `message` | `str` | Treść wpisu. |

W razie powodzenia zwraca 0.

## plugin_id

Identyfikator wtyczki z jej pliku `plugin.toml`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 5 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_plugin_id(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `str`. Identyfikator.

## invocation_input

Dane wejściowe bieżącego wywołania przez hosta, zgodne z opisem w `CallKind`. Wtyczka sama pobiera dane, więc host nigdy nie zapisuje niczego w jej pamięci bez jej żądania.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 6 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_invocation_input(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Dane wejściowe.

## invocation_output

Ustawia dane wyjściowe bieżącego wywołania przez hosta. Może to być wynik operacji dostawcy, wynik wywołania usługi lub lista podpowiedzi do polecenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 7 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_invocation_output(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `data` | `bytes` | Dane wyjściowe zastępujące poprzednio ustawione dane. |

W razie powodzenia zwraca 0.

## scratch_read

Odczytuje do `len` bajtów z bufora roboczego od pozycji `offset`, co pozwala odczytywać duże wyniki częściami.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 8 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_scratch_read(uint64_t ctx, uint64_t buffer, uint64_t offset, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | Bufor. |
| `offset` | `u64` | Pierwszy bajt do odczytania. |
| `len` | `u32` | Maksymalna liczba bajtów do odczytania. |

Wynik: `bytes`. Maksymalnie `len` bajtów od pozycji `offset` lub pusty ciąg bajtów, jeśli `offset` wskazuje koniec bufora lub pozycję za nim.

## scratch_free

Zwalnia bufor roboczy przed końcem wywołania. Po zakończeniu wywołania bufor i tak zostanie zwolniony.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 9 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_scratch_free(uint64_t ctx, uint64_t buffer);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | Bufor. |

W razie powodzenia zwraca 0.

## take_result

Zwraca pełny wynik zachowany przez hosta w bieżącym wywołaniu wtyczki. Jest to wynik ostatniej funkcji, której dane typu `str`, `bytes` lub dane strukturalne nie zmieściły się w buforze. Można je więc odczytać bez ponownego uruchamiania funkcji. Jeśli host nie zachował żadnego wyniku, funkcja zwraca `not_found`. Zachowane bajty należą do bieżącego wywołania wtyczki. Host usuwa je po odczycie do wystarczająco dużego bufora. Jeśli bufor tej funkcji jest za mały, bajty pozostają dostępne. Po zakończeniu wywołania wtyczki host je odrzuca.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 135 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_take_result(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Zachowane bajty wyniku.

## plugin_limits

Podaje limity pamięci i stosu dostępne tu dla tej wtyczki. Operator może je zmienić za pomocą `heap-mb`. Wtyczka z własnym mechanizmem zarządzania pamięcią, np. przekonwertowana z Javy, odczytuje limity przy ładowaniu i może po swojemu zgłosić wyczerpanie pamięci, zanim serwer ją zatrzyma.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 300 | 1.20 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_plugin_limits(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: [`layout:PluginLimits`](types.md#pluginlimits). Limity.

## console_send

Sender konsollen en melding: en linje i serverloggen uten pluginens navn foran, slik serveren skriver sine egne. En konsoll som viser farger, har meldingens, og loggfilen bare teksten, med oversettbare deler på serverens språk. Ett kall gir én linje, med linjeskiftene meldingen har. Den teller mot det et kall kan logge, akkurat som `log`. Det som svarer på en kommando, går med `command_reply`, som RCON også får.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 651 | 1.31 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_console_send(uint64_t ctx, const uint8_t* message_ptr, size_t message_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `message` | `bytes` | Meldingen som en NBT-tekstkomponent. |

W razie powodzenia zwraca 0.

## part_running

Sier hvilken del av pluginen som kjører herfra i dette kallet, for en plugin som består av flere, slik en pakke med konverterte plugins gjør. Hvis kallet feiler eller stoppes for tiden, drivstoffet eller minnet sitt, står navnet på delen som kjørte i loggen og rapporten, og den som brukte mest av kallets tid hvis det er en annen. Et tomt navn avslutter det, og hvert kall begynner uten noe.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 653 | 1.31 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_part_running(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Navnet på delen, høyst 256 byte. Et kall kan navngi 256 deler. |

W razie powodzenia zwraca 0.

## guards_logins

Sier at pluginen sjekker hvem som får spille, slik en som ber spillerne om et passord gjør, eller at den ikke gjør det lenger. Når en plugin som har sagt det går av, på grunn av feilene sine eller fordi den sier det selv, får loggen og operatørene vite at innlogginger ikke sjekkes, eller hvilken annen plugin som fortsatt gjør det. En ny versjon sier det igjen når den lastes.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 655 | 1.31 | global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_guards_logins(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t on);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Hva linjene kaller den, for en plugin som er satt sammen av flere, høyst 256 byte. Tomt for pluginens ID. |
| `on` | `bool` | Om den sjekker dem. |

W razie powodzenia zwraca 0.
