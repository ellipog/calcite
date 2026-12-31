---
title: Zarządzanie przez RPC
description: Dodawaj do API zarządzania serwerem metody, które mogą wywoływać inne programy.
---

# Zarządzanie przez RPC

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Metody dodawane przez wtyczkę do API JSON-RPC serwera zarządzania i wywoływane przez jego klientów.

## rpc_register

Rejestruje metodę w API JSON-RPC serwera zarządzania pod nazwą `plugin:<id>/<name>`, gdzie `<id>` to identyfikator tej wtyczki. Wtyczka otrzymuje jej wywołania jako wywołania `rpc` w zakresie globalnym, w wątku serwera, w ramach budżetu klientów, tak jak polecenia gracza. Serwer zapisuje je wraz z żądaniami na potrzeby `--replay`. Metoda nie pojawia się w `rpc.discover`. Listę metod każdej wtyczki wraz z opisami zwraca `calcite:plugins`. Wyłączenie lub wyładowanie wtyczki usuwa metodę. Przy przeładowaniu w trakcie pracy nowa wersja wtyczki rejestruje własną metodę.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 157 | 1.0 | global, tylko w fazie wczytywania | `management_rpc` | `management_rpc` | odporne na zmiany wersji |

```c
int32_t calcite_v1_rpc_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* description_ptr, size_t description_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Nazwa metody musi zawierać od 1 do 64 znaków spośród liter od `a` do `z`, cyfr od `0` do `9` oraz znaków `_`, `-`, `.` i `/`. Nie może zaczynać się ani kończyć znakiem `/`. Nieprawidłowa nazwa powoduje zwrócenie `bad_argument`. Jeśli wtyczka już zarejestrowała metodę o tej nazwie, funkcja zwraca `conflict`. |
| `description` | `str` | Opis działania metody wyświetlany przez `calcite:plugins`. Jeśli przekracza 256 bajtów, funkcja zwraca `bad_argument`. |

Wynik: [`handle:rpc_method`](README.md#handles). Metoda, do której kierowane są wywołania `rpc`.
