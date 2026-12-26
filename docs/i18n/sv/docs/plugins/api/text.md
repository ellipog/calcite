---
title: Text
description: Gör om markering med färger, stilar och klickåtgärder till Minecraft-text, och hämta bara orden i en text.
---

# Text

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Textkomponenter, som går över ABI:t som NBT, den kodning som protokollet använder.

## text_parse

Tolkar markering i MiniMessage-stil till en textkomponent: färger, stilar, klick- och hovringsåtgärder, och översättningsbara nycklar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 23 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_text_parse(uint64_t ctx, const uint8_t* markup_ptr, size_t markup_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `markup` | `str` | Markering, som `<green>Home <white>set`. |

Resultat: `bytes`. Komponenten, som NBT.

## text_plain

En textkomponents vanliga text, med översättningsbara delar på engelska.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 24 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_text_plain(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `text` | `bytes` | Komponenten, som NBT. |

Resultat: `str`. Den vanliga texten.
