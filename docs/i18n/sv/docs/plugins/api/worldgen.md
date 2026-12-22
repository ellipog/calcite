---
title: Världsgenerering
description: Funktionerna i calcite_v1 i gruppen worldgen.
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

Ersätter en av chunkens höjdkartor, för generatorer som känner till sina höjder.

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

Lägger till en entitet i chunken som genereras. Går inte i `structure_starts` och `biomes`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | Entitetstypen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Var, inuti chunken. I `features` går det även i de åtta chunkarna runt den. |
| `nbt` | `bytes` | Extra NBT för entiteten, eller tom. |

Returnerar 0 vid framgång.

## worldgen_add_block_entity

Lägger till en blockentitet i chunken som genereras. Går inte i `structure_starts`, `biomes` och `initial_mobs`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Var, inuti chunken. I `features` går det även i de åtta chunkarna runt den. |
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

Omsluter eller ersätter valda chunksteg för en dimension. Spawnposition, uppslag av strukturer och biom samt grundhöjder kan bara ersättas; en omslutningsmask som innehåller någon av dem returnerar `bad_argument`. Använd samma mask för en hel generator över dimensioner, med ett tomt mål eller `*`. Ett äldre anspråk på världsgenerering täcker bara terräng.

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
| `stages` | `u32` | En bit per `WorldgenStage`, bit 7 för spawnposition, bit 8 för strukturuppslag, bit 9 för biomuppslag och bit 10 för grundhöjder. Bit 4 är inte ett separat steg. Noll och okända bitar är ogiltiga. Ett andra anspråk från den här pluginen på ett steg eller en åtgärd som redan har anspråk på samma mål ger en konflikt. |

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

## worldgen_generator

Gör anspråk på de valda stegen för en hel generator. Vanilla genereras aldrig i dem, så `provider_call_vanilla` returnerar `unsupported` där. Andra pluginers omslutningar körs runt generatorns resultat. Om generatorn misslyckas eller inaktiveras väntar nya chunkar i dimensionen, och varken Vanilla eller en annan plugin tar dess plats. Pluginens id, `version` och `config` identifierar generatorn i varje dimension där den skapar chunkar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 268 | 1.13 | global, bara laddningsfasen | `providers` | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_generator(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, int32_t priority, uint32_t stages, const uint8_t* version_ptr, size_t version_len, const uint8_t* config_ptr, size_t config_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `target` | `str` | Dimensionens identifierare, eller tomt eller `*` för varje dimension. |
| `priority` | `i32` | Högre vinner bland ersättningar. |
| `stages` | `u32` | Samma mask som `worldgen_claim`, med minst ett chunksteg. |
| `version` | `str` | Versionen av generatorns resultat, 1 till 64 byte. Ändra den bara när samma seed och inställningar skulle ge andra chunkar. |
| `config` | `bytes` | Generatorns inställningar för det här målet i valfritt format, upp till 65536 byte. Får vara tomt. |

Resultat: [`handle:provider`](README.md#handles). Anspråket.

## worldgen_config

Inställningarna som det aktuella anspråkets generator använder. I en värld som redan har en generator är det de som sparats med världen. Returnerar `unsupported` för ett anspråk utan `worldgen_generator`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 269 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_config(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Inställningarna.

## worldgen_block_get

Ett block i chunken som genereras, med anropets egna ändringar av sektioner och block. I `features` går det även att läsa de åtta chunkarna runt den, som de är när anropet börjar. Deras terräng och grottor finns alltid på plats, men kanske inte deras egna features. Efter `provider_call_vanilla` läses vanillas resultat.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 270 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_block_get(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blocket. |

Resultat: `u32`. Blocktillståndets id.

## worldgen_block_set

Sätter ett block i chunken som dekoreras, eller i någon av de åtta chunkarna runt den, bara i `features`. Blocken sätts efter anropets sektioner, i den ordning som anropet satte dem. Att skriva en hel sektion kastar block som har satts i den tidigare.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 271 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_block_set(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blocket. |
| `state` | `u32` | Blocktillståndets id. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Hur ändringen ska göras, oftast `clients`. |

Returnerar 0 vid framgång.

## worldgen_section_read_at

En hel sektion, läst så som `worldgen_block_get` läser block. I `features` går det även att läsa de åtta chunkarna runt chunken.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 272 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_section_read_at(uint64_t ctx, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `chunk_x` | `i32` | Chunkens X. |
| `section_y` | `i32` | Sektionens Y-index. |
| `chunk_z` | `i32` | Chunkens Z. |

Resultat: [`layout:ChunkSection`](types.md#chunksection). Sektionen.

## worldgen_schedule_tick

Schemalägger en block- eller vätsketick, som körs när chunken är laddad i världen. Går i `terrain`, `surface_and_carvers`, `carvers` och `features`. Bara `features` når de åtta chunkarna runt chunken.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 273 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_schedule_tick(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint64_t target, int32_t priority);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blocket. |
| `target` | [`handle:registry_entry`](README.md#handles) | Blocket eller vätskan som ska ticka. Ticken kastas om något annat finns där när den körs. |
| `priority` | `i32` | Vanillas prioritet för ticken, från -3 (först) till 3 (sist). Noll för vätskor. |

Returnerar 0 vid framgång.

## worldgen_place_feature

Placerar en placerad feature, eller en feature om det inte finns någon placerad feature med det id:t, bara i `features`. Det sker efter anropet, i ordning med blocken som sätts, så senare läsningar i anropet ser den inte. Returnerar `not_found` om datapaketen inte har någondera.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 274 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_place_feature(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `id` | `str` | Featurens id. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Utgångspunkten, i chunken eller någon av de åtta runt den. |
| `seed` | `i64` | Seeden för slumptalen. |

Returnerar 0 vid framgång.

## worldgen_place_template

Placerar en strukturmall, bara i `features`, efter anropet och i ordning med blocken som sätts. Block utanför chunken och de åtta runt den hoppas över, så placera en större mall från varje chunk som den når in i. En mall som inte finns ger en varning i loggen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 275 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_place_template(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, uint32_t mirror, uint32_t rotation, float integrity, int64_t seed, uint32_t entities);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `id` | `str` | Mallens id. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Mallens hörn, upp till 512 block från chunken. |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | Speglingen, som görs först. |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | Rotationen efter speglingen. |
| `integrity` | `f32` | Andelen block som behålls, från 0 till 1. |
| `seed` | `i64` | Seeden för slumptalen. |
| `entities` | `bool` | Om mallens entiteter ska läggas till. |

Returnerar 0 vid framgång.

## worldgen_place_vanilla

Kör delar av vanillas eget arbete ovanpå anropets resultat. `structures` och `features` går i `features`, i ordning med blocken som sätts. `carvers` går i `surface_and_carvers` och gör inget där en plugin har anspråk på steget `carvers`. Andra kombinationer returnerar `wrong_phase`. En del som anropet redan har begärt, eller som kördes med `provider_call_vanilla`, returnerar `conflict`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 276 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_place_vanilla(uint64_t ctx, uint32_t parts);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `parts` | [`enum:VanillaPart`](types.md#vanillapart) | Vad som ska köras. |

Returnerar 0 vid framgång.

## worldgen_start_structure

Begär att en struktur startar i chunken, bara i `structure_starts`. Vanilla lägger ut dess delar, på höjderna som `base_height` ger där en plugin har anspråk på dem. En struktur som redan startar där, eller som inte får plats, hoppas över.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 277 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_start_structure(uint64_t ctx, uint64_t structure, uint32_t any_biome);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `structure` | [`handle:registry_entry`](README.md#handles) | Strukturen. |
| `any_biome` | `bool` | Om kontrollen av strukturens biom ska hoppas över. |

Returnerar 0 vid framgång.

## worldgen_biome_at

Biomet som vanillas generator för dimensionen har vid ett block, var som helst i världen. Egna biom räknas inte med. Dimensionens egna inställningar från datapaket används.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 278 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_biome_at(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blocket. |

Resultat: `u32`. Biomets körtids-id, som i `ChunkSection`.

## worldgen_climate

Klimatet som vanillas generator för dimensionen har vid ett block, var som helst i världen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 279 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_climate(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blocket. |

Resultat: [`layout:ClimatePoint`](types.md#climatepoint). Klimatet.

## worldgen_height_at

Höjden på vanillas grundterräng i en kolumn, var som helst i världen, före ytregler, grottor och features.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 280 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_height_at(uint64_t ctx, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `x` | `i32` | Blockets X. |
| `z` | `i32` | Blockets Z. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | Höjdkartan. |

Resultat: `i32`. Y ovanför det högsta blocket som räknas.

## worldgen_column_read

Blocken i vanillas grundterräng i en kolumn, var som helst i världen, före ytregler, grottor och features.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 281 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_column_read(uint64_t ctx, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `x` | `i32` | Blockets X. |
| `z` | `i32` | Blockets Z. |

Resultat: `bytes`. Ett blocktillstånds-id per block som `u32` i little-endian, från världens lägsta Y och uppåt.

## worldgen_sea_level

Havsnivån i vanillas generator för dimensionen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 282 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_sea_level(uint64_t ctx, int32_t* out);
```

Resultat: `i32`. Y.

## worldgen_data_write

Sparar pluginens data med chunken som genereras. Senare steg läser dem med `worldgen_data_read`. När chunken är i världen, före händelsen `chunk_load`, är de chunkens sparade data, som `data_read` hittar under samma nyckel. Går inte i `structure_starts` och `biomes`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 283 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_data_write(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `key` | `str` | Nyckeln, som för `data_write`. Skrivs den igen ersätts dess data. |
| `value` | `bytes` | Ett NBT-objekt utan namn, upp till 65536 byte. |

Returnerar 0 vid framgång.

## worldgen_data_read

Läser data som ett tidigare steg eller det här anropet har sparat med en chunk. I `features` går det även att läsa de åtta chunkarna runt den. Returnerar `not_found` om det inte finns några.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 284 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_data_read(uint64_t ctx, int32_t chunk_x, int32_t chunk_z, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `chunk_x` | `i32` | Chunkens X. |
| `chunk_z` | `i32` | Chunkens Z. |
| `key` | `str` | Nyckeln. |

Resultat: `bytes`. NBT-objektet.

## worldgen_cache_get

Byte som vilken arbetstråd som helst för generering har sparat med `worldgen_cache_put` för det här anspråket och den här världen. Returnerar `not_found` för en nyckel som aldrig har sparats eller som har tagits bort för att ge plats, så var alltid beredd på att räkna ut värdet igen. Det första anropet som inte hittar en nyckel är det som ska räkna ut den: andra som frågar efter den väntar tills den har sparats eller det anropet är klart.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 285 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_cache_get(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `key` | `bytes` | Nyckeln, 1 till 64 byte. |

Resultat: `bytes`. Byten.

## worldgen_cache_put

Delar byte med alla arbetstrådar som genererar för det här anspråket och den här världen, tills de tas bort för att ge plats eller servern stannar. Byten får bara bero på nyckeln, seeden och inställningarna, annars blir chunkarna olika från gång till gång. Om nyckeln redan finns behålls de första byten. Returnerar `unsupported` där inget kan delas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 286 | 1.13 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_cache_put(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `key` | `bytes` | Nyckeln, 1 till 64 byte. |
| `value` | `bytes` | Upp till 16777216 byte. |

Returnerar 0 vid framgång.
