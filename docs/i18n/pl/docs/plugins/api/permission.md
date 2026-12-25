---
title: Uprawnienia
description: Rejestruj węzły uprawnień z wartościami domyślnymi dla każdego poziomu operatora i sprawdzaj, czy gracz ma dane uprawnienie.
---

# Uprawnienia

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Węzły uprawnień, ich wartości domyślne dla poszczególnych poziomów operatora oraz sprawdzanie uprawnień.

## permission_register

Rejestruje węzeł uprawnienia wraz z wartością domyślną.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 83 | 1.0 | global, tylko w fazie wczytywania | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_permission_register(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `node` | `str` | Węzeł uprawnienia, np. `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Kto domyślnie ma to uprawnienie. |

W razie powodzenia zwraca 0.

## permission_check

Sprawdza, czy gracz ma uprawnienie wskazane przez dany węzeł. Jeśli zarejestrowano dostawcę uprawnień, kieruje do niego zapytanie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 84 | 1.0 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_permission_check(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `node` | `str` | Węzeł uprawnienia. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## permission_register_namespace

Ustawia wartość domyślną dla prawidłowych podrzędnych węzłów uprawnień, także tych użytych po raz pierwszy po załadowaniu wtyczki. Pierwszeństwo mają jawnie zarejestrowane węzły, a następnie najbardziej szczegółowa zarejestrowana przestrzeń nazw. Decyzja dostawcy o przyznaniu lub odmowie uprawnienia nadal ma najwyższy priorytet. Przy wyładowaniu wtyczki przestrzeń nazw zostaje usunięta.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 171 | 1.0 | global, tylko w fazie wczytywania | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_permission_register_namespace(uint64_t ctx, const uint8_t* prefix_ptr, size_t prefix_len, uint32_t granted_to);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `prefix` | `str` | Identyfikator samej wtyczki lub podrzędny węzeł o członach rozdzielonych kropkami, np. `homes.warps` dla `homes.warps.spawn`. Ustawienie nie obejmuje samego prefiksu. Nie dodawaj końcowej kropki ani symbolu wieloznacznego. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Kto domyślnie ma uprawnienia z węzłów podrzędnych. |

W razie powodzenia zwraca 0.

## permission_check_default

Sprawdza uprawnienie gracza tak jak `permission_check`, ale dla węzła niezarejestrowanego przez żadną wtyczkę stosuje wartość domyślną podaną przez wywołującego. Wtyczka tworząca węzły w trakcie działania, jak mogą to robić wtyczki Bukkit, przekazuje wartość domyślną przypisaną danemu węzłowi.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 299 | 1.20 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_permission_check_default(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `node` | `str` | Węzeł uprawnienia. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Kto ma to uprawnienie, jeśli żadna wtyczka nie zarejestrowała węzła. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.
