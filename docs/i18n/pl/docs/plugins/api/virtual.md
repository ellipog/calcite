---
title: Obiekty wirtualne
description: Pokazuj wybranym graczom hologramy, pozorne bloki i inne obiekty bez zmieniania świata.
---

# Obiekty wirtualne

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Obiekty widoczne dla wybranych graczy wyłącznie za pośrednictwem pakietów.

## virtual_create

Tworzy obiekt istniejący tylko w pakietach. Początkowo nikt go nie widzi. Funkcja zwraca `not_found` dla świata, którego nie ma na serwerze, `wrong_phase` w wywołaniu `mob_ai` oraz `denied` po przekroczeniu limitu 4096 obiektów na wtyczkę lub 128 MiB na obiekty wszystkich wtyczek łącznie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 110 | 1.0 | region, global, server, live | `virtual` | `virtual` | odporne na zmiany wersji |

```c
int32_t calcite_v1_virtual_create(uint64_t ctx, uint32_t kind, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `kind` | [`enum:VirtualKind`](types.md#virtualkind) | Rodzaj obiektu. |
| `spec` | `bytes` | Zawartość obiektu jako tag złożony NBT o strukturze opisanej dla danego rodzaju w przewodniku po obiektach wirtualnych. |

Wynik: [`handle:virtual_object`](README.md#handles). Obiekt.

## virtual_update

Zmienia obiekt istniejący tylko w pakietach i ponownie wysyła go do graczy, którzy go widzą. Pominięte pola pozostają bez zmian. Wyjątkiem jest okno dialogowe, którego cała specyfikacja zostaje zastąpiona.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 111 | 1.0 | region, global, server, live | `virtual` | `virtual` | odporne na zmiany wersji |

```c
int32_t calcite_v1_virtual_update(uint64_t ctx, uint64_t object, const uint8_t* spec_ptr, size_t spec_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | Obiekt. |
| `spec` | `bytes` | Zmienione pola jako tag złożony NBT. |

W razie powodzenia zwraca 0.

## virtual_show

Pokazuje graczowi obiekt istniejący tylko w pakietach. Ponowne wyświetlenie nie ma żadnego skutku. Zwraca `denied` po przekroczeniu limitu obiektów widocznych dla jednego gracza lub w przypadku okna dialogowego, które ogląda inny gracz.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 112 | 1.0 | region, server, live | `virtual` | `virtual` | odporne na zmiany wersji |

```c
int32_t calcite_v1_virtual_show(uint64_t ctx, uint64_t object, uint64_t player);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | Obiekt. |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

W razie powodzenia zwraca 0.

## virtual_hide

Ukrywa przed graczem obiekt istniejący tylko w pakietach.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 113 | 1.0 | region, server, live | `virtual` | `virtual` | odporne na zmiany wersji |

```c
int32_t calcite_v1_virtual_hide(uint64_t ctx, uint64_t object, uint64_t player);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | Obiekt. |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |

W razie powodzenia zwraca 0.

## virtual_destroy

Niszczy obiekt istniejący tylko w pakietach i usuwa go z widoku wszystkich graczy, którzy go widzą.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 114 | 1.0 | region, global, server, live | `virtual` | `virtual` | odporne na zmiany wersji |

```c
int32_t calcite_v1_virtual_destroy(uint64_t ctx, uint64_t object);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | Obiekt. |

W razie powodzenia zwraca 0.
