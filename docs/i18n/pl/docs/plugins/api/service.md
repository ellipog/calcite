---
title: Usługi
description: Udostępniaj innym wtyczkom funkcje pod określoną nazwą i wersją oraz wywołuj funkcje, które one udostępniają.
---

# Usługi

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Usługi o określonych typach, które jedna wtyczka eksportuje, a inne wywołują. Działają zarówno we wtyczkach natywnych, jak i WASM.

## service_export

Eksportuje usługę dla innych wtyczek. Wtyczka otrzymuje wywołania usługi jako wywołania `service`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 94 | 1.0 | global, tylko w fazie wczytywania | `messaging` | `services` | odporne na zmiany wersji |

```c
int32_t calcite_v1_service_export(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Nazwa usługi. |
| `version` | `str` | Wersja usługi zgodna z wersjonowaniem semantycznym, np. `1.2.0`. |

Wynik: [`handle:service`](README.md#handles). Usługa.

## service_lookup

Wyszukuje usługę innej wtyczki spełniającą wymagania dotyczące wersji.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 95 | 1.0 | region, global, net, server, live | `messaging` | `services` | odporne na zmiany wersji |

```c
int32_t calcite_v1_service_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `plugin` | `str` | Identyfikator wtyczki eksportującej usługę. |
| `name` | `str` | Nazwa usługi. |
| `version` | `str` | Wymaganie dotyczące wersji, np. `^1.2`. |

Wynik: [`handle:service`](README.md#handles). Usługa.

## service_call

Wywołuje funkcję usługi innej wtyczki w zakresie wywołującego. Zmiany wprowadzone przez usługę zostaną zatwierdzone tylko wtedy, gdy wywołanie wtyczki zlecającej również się powiedzie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 96 | 1.0 | region, global, net, server, live | `messaging` | `services` | odporne na zmiany wersji |

```c
int32_t calcite_v1_service_call(uint64_t ctx, uint64_t service, uint32_t function, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `service` | [`handle:service`](README.md#handles) | Usługa. |
| `function` | `u32` | Indeks funkcji w usłudze. |
| `input` | `bytes` | Argumenty zgodne z definicją usługi. |

Wynik: `bytes`. Wynik zgodny z definicją usługi.

## plugin_services

Wyświetla usługi aktywnej wtyczki w kolejności eksportu. Odczyt nie pobiera uchwytu ani nie zapisuje wymagań dotyczących wersji. Podczas przeładowania widać poprzednie usługi, dopóki nowa wersja nie przejmie działania. `bad_argument` przy błędnym identyfikatorze, `not_found` przy nieaktywnej wtyczce.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 488 | 1.103 | region, global, net, server, live | `messaging` | `services` | odporne na zmiany wersji |

```c
int32_t calcite_v1_plugin_services(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `plugin` | `str` | Identyfikator wtyczki eksportującej usługi. |

Wynik: `str`. Jedna para `name version` w wierszu, bez metadanych kompilacji. Pomiń wszystko, co wiersz zawiera dalej, bo późniejsze wersje mogą dodać więcej. Pusty wynik, gdy wtyczka nie eksportuje usług.
