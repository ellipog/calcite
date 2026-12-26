---
title: Serwer, czas i losowość
description: Odczytuj czas gry i listę graczy online, wysyłaj wiadomości do wszystkich i generuj liczby losowe, które będą takie same przy odtwarzaniu rozgrywki.
---

# Serwer, czas i losowość

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Czas gry, czas rzeczywisty w danym ticku, spis graczy, wiadomości do wszystkich i własne deterministyczne strumienie liczb losowych wtyczki (D44).

## server_tick

Liczba ticków od utworzenia świata, czyli czas gry w podstawowej wersji Minecrafta.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 10 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_tick(uint64_t ctx, int64_t* out);
```

Wynik: `i64`. Czas gry.

## server_now_millis

Czas zegara systemowego odczytany raz na początku tego ticka i zapisany w dzienniku danych wejściowych. Dzięki temu każde wywołanie w tym samym ticku zwraca ten sam czas, a `--replay` go odtwarza (D44).

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_now_millis(uint64_t ctx, int64_t* out);
```

Wynik: `i64`. Liczba milisekund od początku epoki Uniksa.

## server_players

Lista graczy z początku tego ticka w ustalonej kolejności.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 12 | 1.0 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_players(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: [`layouts:PlayerInfo`](types.md#playerinfo). Jeden rekord na każdego gracza online.

## server_broadcast

Wysyła wiadomość systemową do wszystkich graczy online lub tylko do tych, którzy mają wskazane uprawnienie. Wiadomość jest rozsyłana przy barierze synchronizacji w tym samym ticku.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 13 | 1.0 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_broadcast(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, const uint8_t* permission_ptr, size_t permission_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `text` | `bytes` | Wiadomość jako komponent tekstowy NBT. |
| `permission` | `str` | Węzeł uprawnienia wymaganego od gracza lub pusty ciąg dla wszystkich graczy. |

W razie powodzenia zwraca 0.

## server_protocol

Wersja protokołu używana przez ten serwer.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 14 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_protocol(uint64_t ctx, uint32_t* out);
```

Wynik: `u32`. Numer wersji protokołu.

## server_game_version

Wersja Minecrafta, na której działa ten serwer, np. `26.4`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 15 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_game_version(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `str`. Nazwa wersji.

## random_u64

Kolejna wartość z własnego strumienia liczb losowych wtyczki w tym regionie, w instancji globalnej lub na tym etapie generowania chunka. Ziarno strumienia jest wyznaczane deterministycznie (D44).

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 16 | 1.0 | region, global, worldgen, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_random_u64(uint64_t ctx, uint64_t* out);
```

Wynik: `u64`. 64 losowe bity.

## random_bytes

Bajty z tego samego strumienia, z którego korzysta `random_u64`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 17 | 1.0 | region, global, worldgen, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_random_bytes(uint64_t ctx, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `len` | `u32` | Liczba bajtów. |

Wynik: `bytes`. Losowe bajty w liczbie `len`.

## server_worlds

Wszystkie wczytane światy wraz z ich zakresami wysokości budowania. Pierwszy na liście jest świat podstawowy (Overworld). Funkcja `world_name` zwraca nazwę świata.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 278 | 1.20 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_worlds(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: [`layouts:WorldInfo`](types.md#worldinfo). Jeden rekord na świat.

## server_online_mode

Czy serwer weryfikuje konta graczy w usłudze Mojang zgodnie z ustawieniem `online-mode`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 292 | 1.20 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_online_mode(uint64_t ctx);
```

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## server_max_players

Limit graczy na serwerze określony przez `max-players`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 293 | 1.20 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_max_players(uint64_t ctx);
```

Zwraca liczbę elementów. Maksymalna liczba graczy.

## server_level_name

Nazwa folderu świata określona przez `level-name`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 294 | 1.20 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_level_name(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `str`. Nazwa, np. `world`.

## scoreboard_read

Verdenens resultattavle slik den er nå, uten det dette kallet har bedt om å endre: NBT-samlingen spillet lagrer den som, med `Objectives`, `PlayerScores`, `DisplaySlots` og `Teams`, hver av dem utelatt når den er tom.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 508 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_scoreboard_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Resultattavlen.

## scoreboard_change

Endrer verdenens resultattavle når kallet er over, i den oppgitte rekkefølgen, slik `/scoreboard` og `/team` gjør, men uten et ord til noen. En endring som ikke kan gjøres, slik som poeng i et mål som ikke finnes, utelates.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 509 | 1.31 | global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_scoreboard_change(uint64_t ctx, const uint8_t* changes_ptr, size_t changes_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `changes` | `bytes` | En NBT-liste med samlinger som hver har en `op`, i de formene veiledningen om spillere gir. |

W razie powodzenia zwraca 0.

## access_read

En av listene som sier hvem som får bli med, og hva de får gjøre, uten det dette kallet har bedt om å endre.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 510 | 1.31 | region, global, net, server, live | `moderation` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_access_read(uint64_t ctx, uint32_t list, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `list` | [`enum:AccessList`](types.md#accesslist) | Listen. |

Wynik: `bytes`. En NBT-liste med samlinger. En operatør har `uuid`, `name`, `level` og `bypass`, en spiller på hvitelisten `uuid` og `name`, en utestengelse `uuid` og `name` eller ellers `ip`, `created` og `source`, og `expires` og `reason` der den har dem. Tider er i millisekunder siden 1970.

## access_change

Endrer en av disse listene når kallet er over, og lagrer den. Ingen får beskjed, og ingen som er her, kobles fra: det gjør `player_kick`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 511 | 1.31 | global, server, live | `moderation` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_access_change(uint64_t ctx, uint32_t list, const uint8_t* entry_ptr, size_t entry_len, uint32_t add);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `list` | [`enum:AccessList`](types.md#accesslist) | Listen. |
| `entry` | `bytes` | En NBT-samling slik `access_read` gir en. `uuid`, eller `ip`, sier hvem det gjelder, og resten kan utelates. |
| `add` | `bool` | Om den skal legges til, over en som er der, eller tas av. |

W razie powodzenia zwraca 0.

## server_settings

Innstillingene serveren kjører med nå, etter navnene i `server.properties`. En kommando eller administrasjonsgrensesnittet kan ha endret en siden serveren startet. Alle innstillingene vanilla kjenner er med, bortsett fra passord, nøkler og lignende.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 512 | 1.31 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. En NBT-samling: en byte for hver som er av eller på, en int for et tall og en streng for resten. `server-port` er 0 til serveren lytter.

## server_set_setting

Endrer en innstilling og det den gjør når kallet er over, og skriver den til `server.properties`, slik administrasjonsgrensesnittet gjør. `not_found` for en som ikke kan endres mens serveren kjører, og `bad_argument` for en verdi den ikke kan ha.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 513 | 1.31 | global, server, live | `console` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_set_setting(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* value_ptr, size_t value_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Navnet i `server.properties`, for eksempel `max-players` eller `white-list`. |
| `value` | `bytes` | Verdien, slik `server_settings` gir den. |

W razie powodzenia zwraca 0.

## server_data_version

Nummeret spillet gir formatet på de lagrede dataene sine, som øker med hver versjon: 5141 for 26.4.1.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 515 | 1.31 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_data_version(uint64_t ctx, int32_t* out);
```

Wynik: `i32`. Nummeret.

## server_data_packs

Datapakkene serveren har funnet, og hvilke av dem som er på, slik `/datapack list` har dem. Et NBT-compound med to lister. `packs` har et compound for hver pakke i rekkefølgen til ID-ene: `id`, `title` og `description` som tekstkomponenter, `shown`, teksten den kommandoen viser av den, `source` (`built_in`, `feature`, `world` eller `plugin`), `compatibility` (`compatible`, `too_old`, `too_new` eller `unknown`) og `features`, funksjonsflaggene den trenger. `enabled` har ID-ene til dem som er på, i rekkefølgen de lastes. Kjør `datapack` med `command_run_console` for å slå en på eller av.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 641 | 1.31 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_data_packs(uint64_t ctx, uint32_t refresh, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `refresh` | `bool` | Om den skal lete etter pakker på nytt først, som `/datapack list` gjør. Det går bare i server-scopet, ellers blir det `wrong_scope`. En pakke som er borte, er av etterpå, og ellers endres ingenting før neste omlasting. |

Wynik: `bytes`. Pakkene, et NBT-compound.

## server_time_zone

Navnet på tidssonen serverens maskin er i, slik tz-databasen har det, for eksempel `Europe/Oslo`. Det er for en plugin som viser et klokkeslett eller venter på et. Hvor langt sonen ligger foran UTC, endrer seg i løpet av året, så slå det opp for tidspunktet det gjelder. Navnet er `UTC` når maskinen ikke oppgir noe. Det leses når serveren starter, og registreres i inndataloggen, så `--replay` gir det samme.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 670 | 1.31 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_time_zone(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `str`. Navnet, for eksempel `Europe/Oslo`.
