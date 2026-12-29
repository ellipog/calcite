---
title: Id:n med namnrymd
description: Slå upp block, föremål och annat efter namn, till exempel minecraft:stone, så att en plugin fortsätter fungera när Minecrafts sifferbaserade ID:n ändras.
---

# Id:n med namnrymd

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Uppslag av id:n med namnrymd till handtag vid körning vid laddningen, så att kompilerade pluginer aldrig bygger in vanillas numeriska id:n och överlever Minecraft-uppdateringar utan att byggas om.

## id_resolve

Slår upp ett id med namnrymd i ett register, vanillas eller en plugins.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 18 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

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
| 19 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_id_name(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | Posten. |

Resultat: `str`. Id:t.

## id_in_tag

Kontrollerar om en registerpost finns i en tagg, som datapaketen definierar den nu. Register utan taggtabell här (loot-tabeller och dimensioner) returnerar `unsupported`; en tagg som registret inte har returnerar `not_found`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 20 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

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
| 21 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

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
| 22 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_state_name(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `state` | `u32` | Blocktillståndets id vid körning. |

Resultat: `str`. Tillståndet, som `minecraft:chest[facing=north,type=single,waterlogged=false]`.

## game_event_info

Läser räckvidden och vibrationsfrekvensen för en inbyggd spelhändelse. En händelse från ett insticksprogram ger `unsupported`. En okänd post eller en post från ett annat register ger `bad_handle`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 468 | 1.80 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_game_event_info(uint64_t ctx, uint64_t event, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `event` | [`handle:registry_entry`](README.md#handles) | En post i registret över spelhändelser. |

Resultat: [`layout:GameEventInfo`](types.md#gameeventinfo). Händelsens räckvidd och frekvens.

## effect_info

Läs effektens definition och attributändring vid den valda styrkan.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 487 | 1.103 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_effect_info(uint64_t ctx, uint64_t effect, int32_t amplifier, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `effect` | [`handle:registry_entry`](README.md#handles) | En inbyggd `mob_effect`-post eller en som ett insticksprogram har registrerat. |
| `amplifier` | `i32` | Förstärkare från 0 till 255, där 0 är första nivån. |

Resultat: `bytes`. En NBT-sammansättning. Bara inbyggda effekter har data om partiklar, ljud eller attributändringar. `id`, `category` (string), `color` (int), `instant` (byte), [`particle` (string), `tinted` (byte)], [`sound` (string)], [`modifier` (compound: `id`, `attribute`, `operation` (string), `amount` (double))].

## potion_recipe

Läs effekterna i en grunddryck i ordning. En post utan inbyggt recept ger `unsupported`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 488 | 1.103 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_potion_recipe(uint64_t ctx, uint64_t potion, float scale, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `potion` | [`handle:registry_entry`](README.md#handles) | En `potion`-post. |
| `scale` | `f32` | En ändlig, icke-negativ faktor för varaktigheten. Använd 1 för ursprunglig varaktighet. |

Resultat: `bytes`. En NBT-lista som är tom för baser som vatten. [{`id` (string), `ticks`, `amplifier` (int)}].
