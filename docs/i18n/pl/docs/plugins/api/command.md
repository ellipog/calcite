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
| `spec` | `bytes` | Złożony znacznik NBT. Pole `path` zawiera dosłowne słowa polecenia, z których pierwsze może zaczynać się od własnego znaku `/`. Pole `args` zawiera argumenty z odpowiadającymi im parserami Brigadier, `optional_from` to indeks pierwszego opcjonalnego argumentu, a `permission` to węzeł uprawnienia. Pole `scope` określa zakres. Wartość `region` udostępnia polecenie graczom, `global` również konsoli, a `live` zarówno graczom, jak i konsoli. W tym ostatnim przypadku polecenie wykonuje aktywna instancja wtyczki. Pole logiczne `replace` pozwala przejąć nazwę wbudowanego polecenia gry, co wymaga `whole_world`. Można też podać `help`, opcjonalny zwykły tekst dla `/help`, do ośmiu wierszy i 2048 bajtów w UTF-8. Spośród znaków sterujących C0 i C1 dozwolony jest tylko znak nowego wiersza LF. Znaki tabulacji, DEL i znak paragrafu (`U+00A7`) rozpoczynający kody kolorów są niedozwolone. `@command` sprawdza tekst pomocy podczas kompilacji. Serwer sprawdza go przy rejestracji polecenia. |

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
