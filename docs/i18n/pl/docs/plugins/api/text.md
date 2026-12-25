---
title: Tekst
description: Przekształcaj znaczniki kolorów, stylów i akcji po kliknięciu w tekst gry Minecraft oraz wyodrębniaj tekst bez formatowania.
---

# Tekst

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Komponenty tekstowe przekazywane przez ABI w formacie NBT, którego używa też protokół.

## text_parse

Przetwarza tekst ze znacznikami w stylu MiniMessage na komponent tekstowy. Obsługuje kolory, style, akcje po kliknięciu i najechaniu kursorem oraz klucze tłumaczeń.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 23 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_text_parse(uint64_t ctx, const uint8_t* markup_ptr, size_t markup_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `markup` | `str` | Tekst ze znacznikami, np. `<green>Home <white>set`. |

Wynik: `bytes`. Komponent w formacie NBT.

## text_plain

Tekst komponentu bez formatowania, z fragmentami podlegającymi tłumaczeniu wyświetlonymi po angielsku.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 24 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_text_plain(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `text` | `bytes` | Komponent w formacie NBT. |

Wynik: `str`. Zwykły tekst.
