---
title: Världsgenerering
description: Generera terräng och sätt block, höjdkartor, entiteter och blockentiteter medan en chunk skapas.
---

# Världsgenerering

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Ett chunkstegs sektioner, höjdkartor, entiteter och blockentiteter, i en kontext för världsgenerering.

## worldgen_stage

Chunken och steget som det här anropet för världsgenerering arbetar med.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 102 | 1.0 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_stage(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: [`layout:StageInfo`](types.md#stageinfo). Steget.

## worldgen_seed

Seeden för det här chunksteget, från världens seed, pluginens id, chunken och steget.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 103 | 1.0 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_seed(uint64_t ctx, uint64_t* out);
```

Resultat: `u64`. Seeden.

## worldgen_section_read

En sektion i chunken som genereras.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 104 | 1.0 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_section_read(uint64_t ctx, int32_t section_y, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `section_y` | `i32` | Sektionens Y-index. |

Resultat: [`layout:ChunkSection`](types.md#chunksection). Sektionen som tidigare steg lämnade den.

## worldgen_section_write

Ersätter en sektion i chunken som genereras.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 105 | 1.0 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_section_write(uint64_t ctx, int32_t section_y, const uint8_t* section_ptr, size_t section_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `section_y` | `i32` | Sektionens Y-index. |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | Det nya innehållet. |

Returnerar 0 vid framgång.

## worldgen_heightmap_write

Ersätter en av chunkens höjdkartor, för generatorer som känner till sina höjder. Ger `wrong_phase` under `complete` och `initial_mobs`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 106 | 1.0 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_heightmap_write(uint64_t ctx, uint32_t heightmap, const uint8_t* heights_ptr, size_t heights_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | Höjdkartan. |
| `heights` | `bytes` | 256 little-endian `i32`-höjder, på index `z * 16 + x`. |

Returnerar 0 vid framgång.

## worldgen_add_entity

Lägger till en entitet i chunken som genereras.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | Entitetstypen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Var, inuti chunken. |
| `nbt` | `bytes` | Extra NBT för entiteten, eller tom. |

Returnerar 0 vid framgång.

## worldgen_add_block_entity

Lägger till en blockentitet i chunken som genereras.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Var, inuti chunken. |
| `nbt` | `bytes` | Blockentitetens NBT. |

Returnerar 0 vid framgång.

## worldgen_density

Samplar en densitetsfunktion från vanilla eller ett datapaket i ett block med den genererande dimensionens seedade sampler. Den flyttar inte fram stegets slumpström.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 109 | 1.0 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_density(uint64_t ctx, uint64_t function, int32_t x, int32_t y, int32_t z, double* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `function` | [`handle:registry_entry`](README.md#handles) | Densitetsfunktionen. |
| `x` | `i32` | Blockets X. |
| `y` | `i32` | Blockets Y. |
| `z` | `i32` | Blockets Z. |

Resultat: `f64`. Densiteten.

## worldgen_sections_read

Läser varje sektion i chunksteget i ett anrop, inklusive stegets väntande skrivningar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 162 | 1.0 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_sections_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. På varandra följande little-endian `ChunkSection`-poster, från världens lägsta sektion till dess högsta.

## worldgen_sections_write

Förbereder en ersättning för varje sektion i ett anrop. En ogiltig post lämnar alla väntande skrivningar oförändrade.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 163 | 1.0 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_sections_write(uint64_t ctx, const uint8_t* sections_ptr, size_t sections_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `sections` | `bytes` | Exakt `height / 16` på varandra följande little-endian `ChunkSection`-poster, lägsta sektionen först. |

Returnerar 0 vid framgång.

## worldgen_claim

Omsluter eller ersätter valda chunksteg för en dimension. Spawnposition och strukturuppslag kan bara ersättas; en omslutningsmask som innehåller någon av dem returnerar `bad_argument`. Använd samma mask för en hel generator över dimensioner, med ett tomt mål eller `*`. Ett äldre anspråk på världsgenerering täcker bara terräng. `complete` kräver `complete_worldgen`, ersättningsläge, en viss dimension och masken 512 utan andra bitar. Anspråk på andra chunksteg i dimensionen, även med jokertecken, och på terrängdetaljtyper ger `conflict`. Spawnpunkten (128) och struktursökning (256) kan registreras bredvid, var och en med ett eget anspråk.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 168 | 1.0 | global, bara laddningsfasen | `providers` | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint32_t stages, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `target` | `str` | Dimensionens identifierare, eller tomt eller `*` för varje dimension. |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | Omslutning eller ersättning. |
| `priority` | `i32` | Högre körs först bland omslutningar och vinner bland ersättningar. |
| `stages` | `u32` | En bit per `WorldgenStage`, bit 7 för spawnposition och bit 8 för strukturuppslag. Bit 4 är inte ett separat steg. Noll och okända bitar är ogiltiga. Ett andra anspråk från den här pluginen på ett steg eller en åtgärd som redan har anspråk på samma mål ger en konflikt. |

Resultat: [`handle:provider`](README.md#handles). Anspråket.

## worldgen_raw_seed

Den oförändrade seeden för världen som genereras. Vanillas dimensioner delar världens seed; dynamiska världar använder sin egen konfigurerade seed. Till skillnad från `worldgen_seed` beror det här värdet inte på pluginen, chunken eller steget.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 227 | 1.5 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_raw_seed(uint64_t ctx, int64_t* out);
```

Resultat: `i64`. Världens signerade 64-bitars seed.

## worldgen_random_next

Nästa bitar av slumpen som en feature placeras med, `BitRandomSource.next`. Det som placerar features efter den fortsätter där den slutar. Bara i ett anrop från leverantören `feature`: `wrong_phase` i alla andra. `bad_argument` för ett annat antal bitar än 1 till 32.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 414 | 1.22 | worldgen | ingen | `feature_types` | versionstålig |

```c
int32_t calcite_v1_worldgen_random_next(uint64_t ctx, uint32_t bits, int32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `bits` | `u32` | Hur många bitar, 1 till 32. |

Resultat: `i32`. Bitarna, som ett tal från 0, eller vilken `i32` som helst med 32 av dem.

## worldgen_height

`getHeight` där en feature placeras: ett över det högsta blocket som en heightmap räknar i en kolumn, eller världens lägsta Y när den inte räknar något. Bara i ett anrop från leverantören `feature`: `wrong_phase` i alla andra. `bad_argument` för en heightmap som inte finns, och `out_of_region` utanför chunkarna som featuren får skriva i, 3 gånger 3 omkring den som dekoreras.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 415 | 1.22 | worldgen | ingen | `feature_types` | versionstålig |

```c
int32_t calcite_v1_worldgen_height(uint64_t ctx, uint32_t heightmap, int32_t x, int32_t z, int32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `heightmap` | `u32` | Heightmapens nummer i `Heightmap.Types`: 0 `WORLD_SURFACE_WG`, 1 `WORLD_SURFACE`, 2 `OCEAN_FLOOR_WG`, 3 `OCEAN_FLOOR`, 4 `MOTION_BLOCKING`, 5 `MOTION_BLOCKING_NO_LEAVES`. De två med `_WG` är som terrängen lämnade dem. |
| `x` | `i32` | X. |
| `z` | `i32` | Z. |

Resultat: `i32`. Höjden.

## worldgen_blocks_read

Blocktillstånden i en låda där en feature placeras, även det som featuren har skrivit i den. Bara i ett anrop från leverantören `feature`: `wrong_phase` i alla andra. `bad_argument` för en låda vars andra hörn är under det första, eller med mer än 33 block per sida.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 416 | 1.22 | worldgen | ingen | `feature_types` | versionstålig |

```c
int32_t calcite_v1_worldgen_blocks_read(uint64_t ctx, int32_t x0, int32_t y0, int32_t z0, int32_t x1, int32_t y1, int32_t z1, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `x0` | `i32` | X för dess lägsta hörn. |
| `y0` | `i32` | Blockets Y. |
| `z0` | `i32` | Blockets Z. |
| `x1` | `i32` | X för dess högsta hörn, som ingår i lådan. |
| `y1` | `i32` | Blockets Y. |
| `z1` | `i32` | Blockets Z. |

Resultat: `bytes`. Ett tillstånd per block som en little-endian `u32`, efter Y, sedan Z, sedan X. Den största `u32` där featuren inte får skriva, `ensureCanWrite`, eller utanför världen.

## worldgen_blocks_write

Lägger ner blocktillstånd där en feature placeras, direkt i deras sektioner som malm gör, `BulkSectionAccess`: ingen heightmap ändras, inget block bredvid får en annan form, och ingen blockentitet skapas. Bara i ett anrop från leverantören `feature`: `wrong_phase` i alla andra. `bad_argument` för ett tillstånd som inte finns, `bad_layout` för en rad som inte är hel, och `out_of_region` där featuren inte får skriva eller utanför världen. Då läggs inget av dem ner.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 417 | 1.22 | worldgen | ingen | `feature_types` | versionstålig |

```c
int32_t calcite_v1_worldgen_blocks_write(uint64_t ctx, const uint8_t* blocks_ptr, size_t blocks_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `blocks` | `bytes` | En rad per block: X, Y och Z som little-endian `i32`, sedan tillståndet som en `u32`. |

Returnerar 0 vid framgång.

## worldgen_config_offer

Erbjuder pluginens konfiguration för en dimension som den genererar i. Världen behåller konfigurationen som pluginen först genererar en del av dimensionen med, och fortsätter med den vad som än erbjuds senare. Anropa funktionen för varje dimension, eller med `*` för dem du inte nämner. Ett nytt erbjudande för samma dimension ersätter det första. En tom konfiguration behålls inte.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 441 | 1.46 | global, bara laddningsfasen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_config_offer(uint64_t ctx, const uint8_t* dimension_ptr, size_t dimension_len, const uint8_t* config_ptr, size_t config_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `dimension` | `str` | Dimensionens identifierare, eller tomt eller `*` för varje dimension utan ett eget erbjudande. |
| `config` | `bytes` | Upp till 64 KiB i valfritt format, med samma byte för samma inställningar. En större returnerar `bad_argument`. |

Resultat: `bytes`. Konfigurationen som världen behåller för dimensionen, eller den som erbjöds om den inte har någon. För `*` är det alltid den som erbjöds, eftersom varje dimension kan ha en egen.

## worldgen_config

Pluginens konfiguration för världen som genereras: den som världen behåller, eller den som erbjöds med `worldgen_config_offer` om den inte har någon. Läs den i varje anrop för världsgenerering i stället för att spara den från laddningen, eftersom varje dimension kan ha en egen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 442 | 1.46 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_config(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Konfigurationen, tom om det inte finns någon.
