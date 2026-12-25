---
title: Dane trwałe i dane sesji
description: Zapisuj dane gracza, bytu, chunka, świata lub całego serwera i odczytuj je po ponownym uruchomieniu serwera.
---

# Dane trwałe i dane sesji

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Rekordy NBT zarządzane przez hosta dla poszczególnych graczy, bytów, chunków i światów lub dla instancji globalnej, zapisywane razem ze światem oraz w dzienniku odzyskiwania danych (D36).

## data_read

Odczytuje zapisany rekord. Host zarządza bajtami rekordu, dzięki czemu dane przemieszczają się między regionami wraz z właścicielem i pozostają dostępne po przeładowaniu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 85 | 1.0 | region, global, server, live | `persistence` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_read(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | Rodzaj właściciela rekordu. |
| `key` | `u64` | Uchwyt właściciela lub 0 dla instancji globalnej. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Dane trwałe lub sesyjne. |
| `name` | `str` | Nazwa rekordu, np. nazwa typu, który go przechowuje. |

Wynik: `bytes`. Rekord w postaci złożonego znacznika NBT. Jeśli rekord jeszcze nie istnieje, wynik jest pusty.

## data_write

Zapisuje rekord, który trafia do dziennika odzyskiwania i jest zapisywany wraz ze światem podczas automatycznego zapisu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 86 | 1.0 | region, global, server, live | `persistence` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_write(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | Rodzaj właściciela rekordu. |
| `key` | `u64` | Uchwyt właściciela lub 0 dla instancji globalnej. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Dane trwałe lub sesyjne. |
| `name` | `str` | Nazwa rekordu. |
| `nbt` | `bytes` | Rekord w postaci złożonego znacznika NBT. |

W razie powodzenia zwraca 0.

## data_remove

Usuwa zapisany rekord.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 87 | 1.0 | region, global, server, live | `persistence` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_remove(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | Rodzaj właściciela rekordu. |
| `key` | `u64` | Uchwyt właściciela lub 0 dla instancji globalnej. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Dane trwałe lub sesyjne. |
| `name` | `str` | Nazwa rekordu. |

W razie powodzenia zwraca 0.

## player_data_read

Odczytuje rekord gracza zapisany przez wtyczkę wywołującą funkcję. Gracz nie musi być online. Funkcja nie odczytuje danych sesji.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 178 | 1.0 | global, server, live | `persistence` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_data_read(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID gracza. |
| `name` | `str` | Nazwa rekordu. |

Wynik: `bytes`. Rekord jako tag złożony NBT. Jeśli rekord nie istnieje, tag jest pusty.

## player_data_write

Zapisuje rekord gracza należący do wtyczki wywołującej funkcję, nawet dla UUID gracza, który nigdy nie dołączył do serwera. Nie tworzy profilu gracza ani sesji.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 179 | 1.0 | global, server, live | `persistence` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_data_write(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID gracza. |
| `name` | `str` | Nazwa rekordu. |
| `nbt` | `bytes` | Rekord jako tag złożony NBT. |

W razie powodzenia zwraca 0.
