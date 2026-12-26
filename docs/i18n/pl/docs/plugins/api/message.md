---
title: Wiadomości
description: Przesyłaj dane między instancjami wtyczki oraz do innych wtyczek.
---

# Wiadomości

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Wiadomości przesyłane między instancjami wtyczki oraz do innych wtyczek, dostarczane w ustalonej kolejności na barierze synchronizacji (D16, D50).

## message_send

Wysyła wiadomość do jednej z instancji tej samej wtyczki. Dostarczenie następuje na barierze synchronizacji. Sukces oznacza przyjęcie wiadomości do wysłania. Odbiorca może jeszcze zniknąć przed jej dostarczeniem. W przypadku wywołania sieciowego wiadomość zostaje wysłana po jego pomyślnym zakończeniu. Dzięki temu funkcja obsługująca przesłane dane może przekazać zadanie do regionu, w którym znajduje się gracz.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 92 | 1.0 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_message_send(uint64_t ctx, uint32_t target, uint64_t key, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len, uint32_t flags);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `target` | [`enum:MessageTarget`](types.md#messagetarget) | Adresat wiadomości. |
| `key` | `u64` | Uchwyt adresata lub 0 dla instancji globalnej. |
| `channel` | `u32` | Kanał przekazywany do `on_call` odbiorcy. |
| `payload` | `bytes` | Dane zakodowane przez wtyczkę. |
| `flags` | `u32` | Bit 1 nakazuje zachować wiadomość dla gracza offline do chwili jego dołączenia, a bit 2 zachować wiadomość dla niewczytanego chunka i wczytać ten chunk. |

W razie powodzenia zwraca 0.

## message_send_plugin

Wysyła wiadomość do globalnej instancji innej wtyczki. Dostarczenie następuje na barierze synchronizacji.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 93 | 1.0 | region, global, server, live | `messaging` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_message_send_plugin(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `plugin` | `str` | ID wtyczki odbierającej wiadomość. |
| `channel` | `u32` | Kanał. |
| `payload` | `bytes` | Przesyłane dane. |

W razie powodzenia zwraca 0.
