---
title: Id:n med namnrymd
description: Funktionerna i calcite_v1 i gruppen id.
---

# Id:n med namnrymd

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Uppslag av id:n med namnrymd till handtag vid körning vid laddningen, så att kompilerade pluginer aldrig bygger in vanillas numeriska id:n och överlever Minecraft-uppdateringar utan att byggas om.

## id_resolve

Slår upp ett id med namnrymd i ett register, vanillas eller en plugins.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 18 | 1.0 | region, global, worldgen, net, storage, server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_id_resolve(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | Registret. |
| `name` | `str` | Id:t, som `minecraft:diamond_sword`. |

Resultat: [`handle:registry_entry`](README.md#handles). Posten.

## id_name

En registerposts id med namnrymd.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 19 | 1.0 | region, global, worldgen, net, storage, server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_id_name(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | Posten. |

Resultat: `str`. Id:t.

## id_in_tag

Om en registerpost är i en tagg, så som datapaketen definierar den nu. Ingen post är i en tagg som inte finns.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 20 | 1.0 | region, global, worldgen, net, storage, server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_id_in_tag(uint64_t ctx, uint64_t entry, const uint8_t* tag_ptr, size_t tag_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | Posten. |
| `tag` | `str` | Taggen, som `minecraft:logs`, utan `#`. |

Returnerar 1 för ja och 0 för nej.

## block_state_resolve

Slår upp ett blocktillstånd skrivet som kommandon skriver ett.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 21 | 1.0 | region, global, worldgen, net, storage, server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_state_resolve(uint64_t ctx, const uint8_t* state_ptr, size_t state_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `state` | `str` | Tillståndet, som `minecraft:chest[facing=north]`. Egenskaper som utelämnas får sina standardvärden. |

Resultat: `u32`. Blocktillståndets id vid körning, giltigt för den här körningen av servern.

## block_state_name

Ett blocktillstånd utskrivet med sitt block och varje egenskap.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 22 | 1.0 | region, global, worldgen, net, storage, server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_state_name(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `state` | `u32` | Blocktillståndets id vid körning. |

Resultat: `str`. Tillståndet, som `minecraft:chest[facing=north,type=single,waterlogged=false]`.

## tag_entries

Posterna i en tagg, så som datapaketen definierar den nu. `not_found` om taggen inte finns.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 339 | 1.21 | region, global, worldgen, net, storage, server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_tag_entries(uint64_t ctx, uint32_t registry, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | Registret den är en tagg i. |
| `tag` | `str` | Taggen, till exempel `minecraft:logs`, utan `#`. |

Resultat: `bytes`. En NBT-lista med ID:t för varje, i taggens ordning.
