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

Läser räckvidd och vibrationsfrekvens. En registrerad händelse utan aviseringsinställningar ger `unsupported`. En okänd post eller en post från ett annat register ger `bad_handle`.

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

## synced_entry_name

Slår upp ett namn i ett synkroniserat datapaketregister. Saknas namnrymden eller är den tom används `minecraft`. Ger `wrong_phase` när insticksmodulen läses in eller innan registren har bundits, `bad_argument` om ett ID är felaktigt eller för långt och `not_found` om posten är okänd eller registret ligger utanför den här gruppen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 492 | 1.106 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_synced_entry_name(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `registry` | `str` | Det synkroniserade registret, till exempel `minecraft:cat_variant`. |
| `name` | `str` | Posten som ska slås upp, till exempel `black`. |

Resultat: `str`. Det fullständiga ID:t, till exempel `minecraft:black`.

## effect_info

Läs effektens definition och hur den ändrar attribut vid angiven styrka. En okänd post ger `bad_handle`. En förstärkare utanför intervallet 0 till 255 ger `bad_argument`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 524 | 1.145 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_effect_info(uint64_t ctx, uint64_t effect, int32_t amplifier, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `effect` | [`handle:registry_entry`](README.md#handles) | En inbyggd `mob_effect`-post eller en som ett insticksprogram har registrerat. |
| `amplifier` | `i32` | Förstärkare från 0 till 255, där 0 är första nivån. |

Resultat: `bytes`. En sammansatt NBT-tagg med `id` och `category` (strängar), `color` (int), `instant` (byte) och listan `modifiers`. Varje ändring är en sammansatt tagg med `id`, `attribute` och `operation` (strängar) samt `amount` (double). Listan är tom om inga attribut ändras. En effekt kan också ha `particle` (sträng) med `tinted` (byte) och `sound` (sträng). Senare versioner kan lägga till nycklar.

## potion_effects

Läs effekterna i en grunddryck i ordning. En okänd post ger `bad_handle`. Ett registrerat namn utan inbyggd definition ger `unsupported`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 525 | 1.145 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_potion_effects(uint64_t ctx, uint64_t potion, float scale, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `potion` | [`handle:registry_entry`](README.md#handles) | En `potion`-post. |
| `scale` | `f32` | Faktor för varaktigheten. Använd 1 för att behålla den ursprungliga varaktigheten. Ett negativt värde, NaN eller oändlighet ger `bad_argument`. Med 0 blir varje positiv varaktighet en tick. |

Resultat: `bytes`. En sammansatt NBT-tagg med listan `effects`, som är tom för vatten. Varje effekt har ett `id`. Saknas `duration`, i tickar och med -1 för utan slut, eller `amplifier` är värdet 0. Saknas `ambient` är den false, `show_particles` är true och `show_icon` är samma som `show_particles`. `amplifier` är en byte som läses utan tecken, från 0 till 255. Senare versioner kan lägga till nycklar.

## id_translation_key

Översättningsnyckeln för namnet på ett block, ett föremål eller en entitetstyp, till exempel `block.minecraft.stone`. En fackla, en skylt, ett huvud eller en fana på en vägg har den ståendes nyckel. Ett föremåls nyckel kommer från standardvärdet för `item_name`. En plugins post har en i pluginens namnrymd, som ett resurspaket kan översätta. Returnerar `not_found` för ett föremål vars namn är utskrivet, `unsupported` för ett annat register, `bad_handle` för ett handtag som inte pekar på något och `wrong_phase` under inläsningen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 610 | 1.176 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_id_translation_key(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | Blocket, föremålet eller entitetstypen. |

Resultat: `str`. Nyckeln.

## registry_names

ID:na i ett register, även de från datapaket och plugins, eller ID:na för dess taggar så som datapaketen definierar dem nu. `not_found` om servern inte har registret. Recept har `recipe_names`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1524 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_registry_names(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, uint32_t tags, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `registry` | `str` | Registret, till exempel `minecraft:enchantment` eller `minecraft:worldgen/biome`. |
| `tags` | `bool` | Om den ska ge taggarna i stället, utan `#`. |

Resultat: `bytes`. En NBT-lista med strängar, i registrets ordning.

## tag_entries

Posterna i en tagg, så som datapaketen definierar den nu. `not_found` om registret eller taggen inte finns.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1539 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_tag_entries(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `registry` | `str` | Registret den är en tagg i, till exempel `minecraft:item`. |
| `tag` | `str` | Taggen, till exempel `minecraft:logs`, utan `#`. |

Resultat: `bytes`. En NBT-lista med ID:t för varje, i taggens ordning.

## registry_read

En post i ett register som datapaket definierar, till exempel en förtrollning, en låt eller en målning. Den är densamma tills servern startar om. `not_found` om registret eller posten inte finns, och `unsupported` för en som servern bara har ID:t för: de som spelet definierar i kod, som föremål, och de få vars fil inte är ett objekt, som en densitetsfunktion som är ett tal. Effekter finns med: `category`, `color` och `instant`, och `attribute_modifiers` på första nivån, så som ett föremål har dem.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1549 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_registry_read(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `registry` | `str` | Registret, till exempel `minecraft:enchantment`. |
| `name` | `str` | Postens ID, till exempel `minecraft:sharpness`. |

Resultat: `bytes`. En NBT-sammansättning med fälten som dess fil i ett datapaket har.

## block_table

Alla block med sina tillstånd och egenskaper, att läsa en gång: med dem kan ett tillägg räkna med tillståndsnummer självt. Ett tillstånds nummer är blockets första plus, för varje egenskap, värdets plats gånger hur många tillstånd egenskaperna efter den ger.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1580 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_table(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En NBT-samling. Per block, i ID-ordning: `blocks` har namnen, heltalslistorna `first` och `default` det första tillståndet och standardtillståndet, `class` platsen i `classes` för den Java-klass vanilla har för dem, och `starts`, som har en till, var deras egenskaper börjar i heltalslistan `of`. Den har platser i `properties`, en lista med samlingar med `name` och `values`. `states` är hur många tillstånd det finns.

## block_facts

Hur varje blocktillstånd är, var det än står, att läsa en gång.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1581 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_facts(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En NBT-samling. Per tillstånd: bytelistorna `light`, `map_color` och `sound`, en plats i `sounds`, heltalslistan `shape`, en plats i `shapes`, och heltalslistan `flags`. Per block: `hardness`, `resistance`, `push_reaction` (0 vanligt, 1 förstörs, 2 blockerar, 3 ignoreras, 4 kan bara knuffas), `redstone` (1 ger signal, 2 läses av komparatorer, 3 båda), `reacts` (1 gör något när ett block intill ändras, 2 när det placeras, 3 båda) och `item`. En form är en lista med det lägsta och högsta hörnet för varje låda, sex tal per låda. Flaggorna är 1 fast, 2 kan ersättas, 4 inget att kollidera med, 8 en hel kub att kollidera med, 16 vätska, 32 lava sätter eld på det, 64 leder redstone, 128 slumpmässiga uppdateringar, 256 kan dölja sidor intill sig, 512 har en vätska, 1024 har en blockentitet, 2048 släpper inget utan rätt verktyg, 4096 säger självt om det kväver, och 8192 att det gör det. Från bit 14, sex bitar var: sidorna, ner, upp, norr, söder, väster och öster, som håller uppe något helt, något på mitten, och något styvt.

## entity_type_flags

Vad som gäller för alla entiteter av en typ, vanillas eller ett plugins. `not_found` om typen inte finns.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1664 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_entity_type_flags(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `kind` | `str` | Typens id, till exempel `minecraft:pig`. |

Resultat: `u32`. Bitarna i `EntityTypeFlag`. Fler kan tillkomma, så bortse från dem du inte känner till.
