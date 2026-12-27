---
title: Tekst
description: Gjør markering med farger, stiler og klikkhandlinger om til Minecraft-tekst, og hent ut bare ordene i en tekst.
---

# Tekst

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Tekstkomponenter som sendes over ABI-et i NBT-format, slik protokollen koder dem.

## text_parse

Tolker markering i MiniMessage-stil som en tekstkomponent med farger, stiler, handlinger ved klikk og når pekeren holdes over teksten, samt oversettelsesnøkler.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 23 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_text_parse(uint64_t ctx, const uint8_t* markup_ptr, size_t markup_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `markup` | `str` | Markeringen, for eksempel `<green>Home <white>set`. |

Resultat: `bytes`. Komponenten som NBT.

## text_plain

Ren tekst fra en tekstkomponent, med oversettbare deler på engelsk.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 24 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_text_plain(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `text` | `bytes` | Komponenten som NBT. |

Resultat: `str`. Ren tekst.
