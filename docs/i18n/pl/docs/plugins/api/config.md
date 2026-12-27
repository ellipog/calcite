---
title: Konfiguracja
description: Odczytuj plik config.toml wtyczki, a jeśli go brakuje, utwórz go z wartościami domyślnymi.
---

# Konfiguracja

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Plik `config.toml` wtyczki.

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
