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

Omsluter eller ersätter valda chunksteg för en dimension. Spawnposition och strukturuppslag kan bara ersättas; en omslutningsmask som innehåller någon av dem returnerar `bad_argument`. Använd samma mask för en hel generator över dimensioner, med ett tomt mål eller `*`. Ett äldre anspråk på världsgenerering täcker bara terräng.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 168 | 1.0 | global, bara inläsningsfasen | `providers` | `worldgen` | versionstålig |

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

## worldgen_generator

Gör anspråk på de valda stegen för en hel generator. Vanilla genereras aldrig i dem, så `provider_call_vanilla` returnerar `unsupported` där. Andra pluginers omslutningar körs runt generatorns resultat. Om generatorn misslyckas eller inaktiveras väntar nya chunkar i dimensionen, och varken Vanilla eller en annan plugin tar dess plats. Pluginens id, `version` och `config` identifierar generatorn i varje dimension där den skapar chunkar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 248 | 1.8 | global, bara inläsningsfasen | `providers` | `worldgen` | versionstålig |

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

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 249 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_config(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. TODO

## worldgen_block_get

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 250 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_block_get(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |

Resultat: `u32`. TODO

## worldgen_block_set

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 251 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_block_set(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `state` | `u32` | TODO |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | TODO |

Returnerar 0 vid framgång.

## worldgen_section_read_at

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 252 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_section_read_at(uint64_t ctx, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `chunk_x` | `i32` | TODO |
| `section_y` | `i32` | TODO |
| `chunk_z` | `i32` | TODO |

Resultat: [`layout:ChunkSection`](types.md#chunksection). TODO

## worldgen_schedule_tick

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 253 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_schedule_tick(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint64_t target, int32_t priority);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `target` | [`handle:registry_entry`](README.md#handles) | TODO |
| `priority` | `i32` | TODO |

Returnerar 0 vid framgång.

## worldgen_place_feature

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 254 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_place_feature(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `id` | `str` | TODO |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `seed` | `i64` | TODO |

Returnerar 0 vid framgång.

## worldgen_place_template

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 255 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_place_template(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, uint32_t mirror, uint32_t rotation, float integrity, int64_t seed, uint32_t entities);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `id` | `str` | TODO |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | TODO |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | TODO |
| `integrity` | `f32` | TODO |
| `seed` | `i64` | TODO |
| `entities` | `bool` | TODO |

Returnerar 0 vid framgång.

## worldgen_place_vanilla

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 256 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_place_vanilla(uint64_t ctx, uint32_t parts);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `parts` | [`enum:VanillaPart`](types.md#vanillapart) | TODO |

Returnerar 0 vid framgång.

## worldgen_start_structure

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 257 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_start_structure(uint64_t ctx, uint64_t structure, uint32_t any_biome);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `structure` | [`handle:registry_entry`](README.md#handles) | TODO |
| `any_biome` | `bool` | TODO |

Returnerar 0 vid framgång.

## worldgen_biome_at

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 258 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_biome_at(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |

Resultat: `u32`. TODO

## worldgen_climate

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 259 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_climate(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |

Resultat: [`layout:ClimatePoint`](types.md#climatepoint). TODO

## worldgen_height_at

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 260 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_height_at(uint64_t ctx, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `x` | `i32` | TODO |
| `z` | `i32` | TODO |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | TODO |

Resultat: `i32`. TODO

## worldgen_column_read

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 261 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_column_read(uint64_t ctx, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `x` | `i32` | TODO |
| `z` | `i32` | TODO |

Resultat: `bytes`. TODO

## worldgen_sea_level

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 262 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_sea_level(uint64_t ctx, int32_t* out);
```

Resultat: `i32`. TODO

## worldgen_data_write

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 263 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_data_write(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `key` | `str` | TODO |
| `value` | `bytes` | TODO |

Returnerar 0 vid framgång.

## worldgen_data_read

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 264 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_data_read(uint64_t ctx, int32_t chunk_x, int32_t chunk_z, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `chunk_x` | `i32` | TODO |
| `chunk_z` | `i32` | TODO |
| `key` | `str` | TODO |

Resultat: `bytes`. TODO

## worldgen_cache_get

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 265 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_cache_get(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `key` | `bytes` | TODO |

Resultat: `bytes`. TODO

## worldgen_cache_put

TODO

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 266 | 1.8 | worldgen | ingen | `worldgen` | versionstålig |

```c
int32_t calcite_v1_worldgen_cache_put(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `key` | `bytes` | TODO |
| `value` | `bytes` | TODO |

Returnerar 0 vid framgång.
