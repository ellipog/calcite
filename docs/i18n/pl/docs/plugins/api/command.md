---
title: Polecenia
description: Dodawaj polecenia z argumentami, odpowiadaj osobom, które je wpisały, i wykonuj polecenia konsoli.
---

# Polecenia

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Drzewa poleceń Brigadier rejestrowane podczas ładowania, odpowiedzi dla nadawców i polecenia konsoli.

## command_register

Rejestruje drzewo poleceń. Host filtruje je według uprawnień i wysyła klientom jako część standardowego drzewa gry. Dzięki temu klient uzupełnia i sprawdza argumenty tak jak w przypadku wbudowanych poleceń.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 80 | 1.0 | global, tylko w fazie wczytywania | `commands` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_register(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `spec` | `bytes` | Złożony znacznik NBT. Pole `path` zawiera dosłowne słowa polecenia, z których pierwsze może zaczynać się od własnego znaku `/`. Pole `args` zawiera argumenty z odpowiadającymi im parserami Brigadier, `optional_from` to indeks pierwszego opcjonalnego argumentu, a `permission` to węzeł uprawnienia. Pole `scope` określa zakres. Wartość `region` udostępnia polecenie graczom, `global` również konsoli, a `live` zarówno graczom, jak i konsoli. W tym ostatnim przypadku polecenie wykonuje aktywna instancja wtyczki. Pole logiczne `replace` pozwala przejąć nazwę wbudowanego polecenia gry, co wymaga `whole_world`. |

Wynik: [`handle:command`](README.md#handles). Polecenie.

## command_reply

Odpowiada nadawcy bieżącego polecenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_reply(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint32_t failure);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `text` | `bytes` | Odpowiedź w postaci komponentu tekstowego NBT. |
| `failure` | `bool` | Wyświetla odpowiedź na czerwono jako komunikat o niepowodzeniu, tak jak błędy w podstawowej wersji gry. |

W razie powodzenia zwraca 0.

## command_run_console

Wykonuje polecenie w imieniu konsoli na barierze synchronizacyjnej.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 82 | 1.0 | global, server, live | `console` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `line` | `str` | Polecenie bez znaku `/`. |

W razie powodzenia zwraca 0.

## command_add

Registrerer en kommando, slik `command_register` gjør, etter at pluginen er lastet inn. Spillerne har den i kommandoene de får neste gang, senest neste tick. Hvis kallet feiler, registreres den ikke. En plugin kan ha 4096 kommandoer.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 501 | 1.31 | global, server, live | `commands` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_add(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `spec` | `bytes` | Kommandoens spesifikasjon, slik `command_register` tar imot den. |

Wynik: [`handle:command`](README.md#handles). Kommandoen.

## command_remove

Tar tilbake en kommando pluginen har registrert. Gir `stale_handle` for en den ikke har.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 502 | 1.31 | global, server, live | `commands` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_remove(uint64_t ctx, uint64_t command);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `command` | [`handle:command`](README.md#handles) | Kommandoen. |

W razie powodzenia zwraca 0.

## player_run_command

Kjører en kommando som en spiller, med det spilleren har lov til, ved barrieren. Det er som om spilleren hadde skrevet den, men `command_preprocess` utløses ikke. En kommando som signerer meldingen sin, for eksempel `/msg`, kjøres ikke på en server som krever signaturer. Spilleren har det `player_set_permissions` og operatørlisten ga vedkommende da kommandoen ble bedt om, også om det samme kallet tar det tilbake.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 503 | 1.31 | region, global, server, live | `player_admin` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_run_command(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `line` | `str` | Kommandoen uten `/`. |

W razie powodzenia zwraca 0.

## command_names

Navnene på alle kommandoer som finnes, serverens egne og pluginenes. En plugins kommando er også med etter navnerommet sitt, som `shop:balance`. En kommando dette kallet har lagt til, er med.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 517 | 1.31 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. En NBT-liste med strenger, uten `/`.

## command_run_now

Kjører en kommando som konsollen, en entitet eller en kommandoblokk før funksjonen returnerer, etter alt kallet har gjort så langt, slik at neste kall leser det som kom av den. Det blir stående selv om kallet feiler etterpå. `command_preprocess` utløses ikke. Mens en kommando kjører, som i en av pluginens egne eller i en hendelse den utløste, går denne inn i køen til den, som i spillet: Den kjører når kallet og det som ble gitt før den, er over, `later` er `command`, og `known` sier om det er en kommando de har. Med `hears` venter den ikke på det. Ellers: Kan den ikke kjøre ennå, legges den i kø slik `command_run_console` gjør, og `later` sier hvorfor: `heard`, en plugin lytter til noe kommandoen kan utløse, og serveren kaller ingen plugin mens kallet til en annen pågår; `before`, en kommando gitt før den venter fortsatt; `packets`, en plugin fanger opp det klientene sendes; `busy`, serveren er midt i noe; `plugin`, kommandoen er en annen plugins; eller `native`, den som kaller, er en native plugin. En linje som ikke kan leses, kjøres ikke, ingen får vite noe, og `fault` sier hva som er galt med den.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 522 | 1.31 | server | `console` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_run_now(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `from` | `bytes` | Hvem som kjører den, et NBT-compound. Tomt er konsollen. `entity`, et håndtak, er en entitet, og en gruvevogn med kommandoblokk kjører den som en slik. `block`, en posisjon, og `world`, et håndtak, er en kommandoblokk. `at`, tre doubler, `yaw`, `pitch`, `world` og `level`, 0 til 4, endrer hvor konsollen eller en entitet kjører den og hva den har lov til. Med `hears` 1 kommer det kommandoen sier, tilbake i `said`, og ingen andre får det. |
| `line` | `str` | Kommandoen uten `/`. |

Wynik: `bytes`. Et NBT-compound. `fault` hvis linjen ikke kan leses, spillets egne ord på engelsk og hvor i linjen det er, med `known` 1. `later` hvis den er lagt i kø, og `known` sammen med den hvis den er `command`. Ellers `known`, om det er en kommando de har, `success` og `result`, det som kom av den, og med `hears` også `said`, en liste over tekstkomponenter.

## player_run_command_now

Kjører en kommando som en spiller, med det spilleren har lov til, før funksjonen returnerer, slik `command_run_now` gjør for konsollen. Kan den ikke kjøre ennå, legges den i kø slik `player_run_command` gjør, og `later` sier hvorfor.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 523 | 1.31 | server | `player_admin` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_run_command_now(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `line` | `str` | Kommandoen uten `/`. |

Wynik: `bytes`. Som for `command_run_now`, uten `said`.

## argument_look

Ser på ett argument i en kommando, for en plugin som leser kommandoene sine selv. `read` sier hvor langt Minecrafts leser kommer fra et sted i en tekst og hva den får ut av det, eller hva som er galt og hvor. `suggest` sier hva Minecraft fullfører der, `find` hvilke entiteter, profiler eller hvilket sted det betyr for den som spør, og `test` om et predikat stemmer for en blokk eller en gjenstand. Den endrer ingenting. Om selektorer kan brukes, sier den som kaller, med `selectors` under `by`: serveren sjekker ingen tillatelse. Guiden om kommandoer sier hva du kan spørre om, og hva du får. Returnerer `bad_argument` for et spørsmål eller en type som ikke finnes, `stale_handle` for en entitet eller en verden som er borte, `budget_exceeded` for en tekst på mer enn 32 767 UTF-16-enheter eller en selektor som velger mer enn 65 536 entiteter, og `wrong_phase` der serveren er midt i noe og ikke kan se seg rundt. En native plugin får `unsupported` for `find` av en `game_profile`, som kan måtte vente på svar fra Mojang.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 640 | 1.31 | server | `whole_world` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_argument_look(uint64_t ctx, const uint8_t* ask_ptr, size_t ask_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `ask` | `bytes` | Hva den skal se på, et NBT-compound. |

Wynik: `bytes`. Hva det er, et NBT-compound.

## command_turn

Mens en kommando kjører, får køen til å kalle pluginen tilbake når den kommer dit, etter det som ble gitt før: et kall for en kommando der input har `turn`, tallet, og `command` er tom. Slik holder en plugin som kjører sin egen kommando, spillets rekkefølge. Usant hvis ingen kommando kjører, og da skjer ingenting.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 660 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_turn(uint64_t ctx, int64_t number, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `number` | `i64` | Det kallet får, som pluginen kjenner det igjen på. |

Wynik: `bool`. Om en kommando kjører og har det nå.

## command_check

Om en linje kunne vært kjørt: om den som ville kjørt den, har kommandoen det første ordet er navnet på, og hva som er galt med resten, slik `command_run_now` ville sett det. Ingenting kjøres, og ingen får vite noe.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 661 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_check(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `from` | `bytes` | Hvem som ville kjørt den, som for `command_run_now`, eller `player`, et håndtak, for en spiller. |
| `line` | `str` | Kommandoen uten `/`. |

Wynik: `bytes`. Et NBT-compound: `known`, om de har den, og `fault`, hva som er galt med linjen, hvis den ikke kan leses.
