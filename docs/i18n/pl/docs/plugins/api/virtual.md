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

## pause_dialog_set

Ustawia okno dialogowe, które ta wtyczka pokazuje z ekranu pauzy graczom dołączającym od tej chwili, albo je usuwa. Klient otwiera je sam, przyciskiem z tekstem `external_title` okna lub klawiszem szybkich akcji. Jeśli są tam też inne okna, z paczek danych lub innych wtyczek, jeden przycisk prowadzi do wszystkich. Ustaw je w `server_started`, zanim ktokolwiek może dołączyć, i ponownie po przeładowaniu na żywo, które je usuwa. Zwraca `bad_argument` dla okna, którego vanilla nie potrafi odczytać, oraz `wrong_phase` podczas uruchamiania serwera, zanim świat ma swoje rejestry.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 512 | 1.136 | global, server, live | `virtual` | `virtual` | odporne na zmiany wersji |

```c
int32_t calcite_v1_pause_dialog_set(uint64_t ctx, const uint8_t* dialog_ptr, size_t dialog_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `dialog` | `bytes` | Okno dialogowe jako nienazwany związek NBT z polami, które ma okno w paczce danych, lub puste, jeśli ma nie być żadnego. |

W razie powodzenia zwraca 0.

## dialog_show

Pokazuje graczowi okno dialogowe takie, jakie zna vanilla, w miejsce już otwartego. Wtyczka nie dowiaduje się, co kliknął gracz: przyciski robią to, co zapisano w oknie, na przykład wykonują polecenie jako gracz. Aby otrzymać odpowiedzi, użyj `dialog` z `virtual_create`. Zwraca `bad_argument` dla okna, którego vanilla nie potrafi odczytać.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 513 | 1.136 | region, server, live | `virtual` | `virtual` | odporne na zmiany wersji |

```c
int32_t calcite_v1_dialog_show(uint64_t ctx, uint64_t player, const uint8_t* dialog_ptr, size_t dialog_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `dialog` | `bytes` | Okno dialogowe jako nienazwany związek NBT z polami, które ma okno w paczce danych. |

W razie powodzenia zwraca 0.
