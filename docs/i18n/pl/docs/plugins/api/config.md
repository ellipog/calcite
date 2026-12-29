---
title: Konfiguracja
description: Odczytuje konfigurację wtyczki, uzupełnia wartości domyślne i zgłasza ustawienia rud na następne uruchomienie.
---

# Konfiguracja

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Plik `config.toml` wtyczki i cztery ustawienia serwera wymagające osobnego uprawnienia.

## config_read

Konfiguracja wtyczki obowiązująca w tym ticku. Przeładowanie zaczyna obowiązywać na barierze synchronizacyjnej.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 88 | 1.0 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_config_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `str`. Tekst w formacie TOML z pliku `plugins/<id>/config.toml`.

## config_write_default

Przy pierwszym uruchomieniu zapisuje pełną domyślną konfigurację wtyczki lub uzupełnia klucze brakujące w starszym pliku.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 89 | 1.0 | global, tylko w fazie wczytywania | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_config_write_default(uint64_t ctx, const uint8_t* toml_ptr, size_t toml_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `toml` | `str` | Domyślna konfiguracja w formacie TOML. |

W razie powodzenia zwraca 0.

## ore_setting

Zleca zmianę jednego ustawienia przy obsłudze polecenia. Gdy polecenie zakończy się pomyślnie i nie zwróci błędu, serwer zapisze zmiany razem poza tickiem. Stare i nowe wartości lub błąd zapisu znajdziesz w dzienniku. Zwraca `wrong_phase` poza poleceniem lub w poleceniu `live`, `denied` przy wyłączonym zapisie lub podczas nagrywania albo odtwarzania wejścia, `conflict` dla powtórzonego klucza lub trwającego zapisu, `bad_argument` dla błędnego klucza lub wartości i `not_found` dla nieznanego bloku.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 450 | 1.66 | region, global, server, live | `ore_settings` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_ore_setting(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `key` | `str` | Dozwolone klucze to `hide-ores`, `hide-ores-raycast`, `hide-ores-decoys` lub `hide-ores-extra-blocks`. |
| `value` | `str` | `true` lub `false`. Dla atrap wybierz `false`, `veins` (`true`) lub `full`. Dla dodatkowych bloków podaj do 64 identyfikatorów oddzielonych przecinkami lub pusty ciąg, aby wyczyścić listę. Maksymalnie 4096 bajtów. |

W razie powodzenia zwraca 0.
