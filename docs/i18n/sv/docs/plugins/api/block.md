---
title: Block och chunkar
description: Funktionerna i calcite_v1 i gruppen block.
---

# Block och chunkar

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Blocktillstånd ett i taget och i stora lådor och chunksektioner, och blockentiteters NBT.

## block_get

Blocktillståndet på en position, från världen som den är medan anropet körs. I `mob_ai`s `sense` är det som den är innan någon entitet rör sig den här ticken, i `act` som den är när mobbens tur börjar, med det som turerna före den ändrat, i `goal` som den är vid den punkten i mobbens tur, och i `combat` som den är vid träffen. Det som `block_set` och `blocks_write` sätter finns inte där ännu: det sätts när steget som gjorde anropet slutar. Ovanför och under världen är det `minecraft:void_air`, som i vanilla. Returnerar `out_of_region` för en annan värld eller en position utanför den anropande regionen, `not_found` där dess chunk inte är helt inläst, och `wrong_phase` i en behörighetsleverantörs anrop.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 58 | 1.0 | region | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Positionen, i den här regionen. |

Resultat: `u32`. Blocktillståndets id vid körning.

## block_set

Sätter blocktillståndet på en position, som vanillas `setBlock` gör med `flags`, när steget som gjorde anropet slutar, och bara om anropet lyckas: ett som returnerar ett fel, felar eller får slut på tid sätter ingenting. Ett stegs anrop sätter sina block i den ordning de gjordes, så varken anropet eller hanterarna efter det i steget läser tillbaka dem. Returnerar `out_of_region` för en annan värld eller en position utanför den anropande regionen, `bad_argument` för en position ovanför eller under världen, ett tillstånd som inte finns eller en okänd flagga, `not_found` där dess chunk inte är helt inläst, `budget_exceeded` över 32 768 block i ett anrop, inklusive dess tjänsters, och `wrong_phase` i ett anrop från `mob_ai`, `combat` eller `block_rules` eller en behörighetsleverantörs anrop.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 59 | 1.0 | region | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_block_set(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Positionen, i den här regionen. |
| `state` | `u32` | Blocktillståndets id vid körning. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Hur det tillämpas. |

Returnerar 0 vid framgång.

## blocks_read

Varje blocktillstånd i en låda, i ett anrop, varje block som `block_get` läser det. En låda rymmer högst 4 096 block, som en kub på 16 gånger 16 gånger 16; en större, eller en med en sida åt fel håll, returnerar `bad_argument`. Returnerar `out_of_region` för en annan värld eller där en chunk som lådan ligger i är utanför den anropande regionen, `not_found`, utan att något läses, där en inte är helt inläst, och `wrong_phase` i en behörighetsleverantörs anrop.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 60 | 1.0 | region | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_blocks_read(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Lådan, i den här regionen. |

Resultat: `bytes`. Ett little-endian `u32`-tillstånd per block, i ordningen Y, sedan Z, sedan X.

## blocks_write

Sätter varje blocktillstånd i en låda, i ett anrop, vart och ett som `block_set` sätter det, i ordningen Y, sedan Z, sedan X. En låda rymmer högst 4 096 block, som `blocks_read` läser; en större, en med en sida åt fel håll, eller tillstånd som inte är 4 byte per block returnerar `bad_argument`. Varje avvisning som `block_set` ger ett block avvisar hela lådan, och ingenting sätts.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 61 | 1.0 | region | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_blocks_write(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, const uint8_t* states_ptr, size_t states_len, uint32_t flags);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Lådan, i den här regionen. |
| `states` | `bytes` | Ett little-endian `u32`-tillstånd per block, i ordningen Y, sedan Z, sedan X. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Hur de tillämpas. |

Returnerar 0 vid framgång.

## block_entity_nbt_read

En blockentitets NBT, som `/data get block` visar den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 62 | 1.0 | region | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_entity_nbt_read(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Positionen, i den här regionen. |

Resultat: `bytes`. NBT-compounden.

## block_entity_nbt_merge

Slår ihop NBT med en blockentitet, som `/data merge block` gör, och synkar den till klienterna.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 63 | 1.0 | region | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_block_entity_nbt_merge(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Positionen, i den här regionen. |
| `nbt` | `bytes` | NBT-compounden som ska slås ihop. |

Returnerar 0 vid framgång.

## chunk_section_read

En hel chunksektions blocktillstånd och biomer.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 64 | 1.0 | region | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_chunk_section_read(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `chunk_x` | `i32` | Chunkens X, i den här regionen. |
| `section_y` | `i32` | Sektionens Y-index. |
| `chunk_z` | `i32` | Chunkens Z, i den här regionen. |

Resultat: [`layout:ChunkSection`](types.md#chunksection). Sektionen.

## chunk_section_write

Ersätter en hel chunksektions blocktillstånd och biomer, belyser den på nytt och skickar den till klienterna igen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 65 | 1.0 | region | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_chunk_section_write(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, const uint8_t* section_ptr, size_t section_len, uint32_t flags);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `chunk_x` | `i32` | Chunkens X, i den här regionen. |
| `section_y` | `i32` | Sektionens Y-index. |
| `chunk_z` | `i32` | Chunkens Z, i den här regionen. |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | Det nya innehållet. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Hur det tillämpas. |

Returnerar 0 vid framgång.

## chunk_at

Chunken på chunkkoordinater, för chunkdata och chunkuppgifter.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 66 | 1.0 | region | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_chunk_at(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `chunk_x` | `i32` | Chunkens X, i den här regionen. |
| `chunk_z` | `i32` | Chunkens Z, i den här regionen. |

Resultat: [`handle:chunk`](README.md#handles). Chunken.

## chunk_nbt_read

En chunks okomprimerade Anvil-NBT i filformat, i en tillfällig buffert.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 67 | 1.0 | region | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_chunk_nbt_read(uint64_t ctx, uint64_t chunk, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | Chunken, i den här regionen. |

Resultat: [`handle:scratch`](README.md#handles). Bufferten som håller NBT-compounden.

## container_set_loot_table

Sätter den ej slumpade loottabellen och seeden för en inläst blockbehållare i den här regionen. Tillämpas som en ändring av blockentitetsdata i blockskrivningsordning efter ett lyckat anrop, och ersätter dess sparade föremål. Loot slumpas som vanligt vid första åtkomsten. Samma anrop kan först placera behållaren med block_set.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 165 | 1.0 | region | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_container_set_loot_table(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* table_ptr, size_t table_len, int64_t seed);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den här regionens värld. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Den lootbara blockbehållarens position. |
| `table` | `str` | Ett resurs-id för en loottabell. En utelämnad namnrymd betyder minecraft. |
| `seed` | `i64` | Seeden, eller noll för att använda den vanliga slumpkällan. |

Returnerar 0 vid framgång.

## try_break_as_player

Ställ ett block i kö för en senare tick. Prenumerera först på `player_mined` och `player_break_result`. Den senaste lyckade direkta brytningen i överlevnad godkänner förfrågningar i upp till 200 tickar. Servern kontrollerar den levande spelaren, världen, regionen, räckvidden, blocket och verktyget igen innan brytningen. En avvisad förfrågan bryter aldrig blocket.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 205 | 1.2 | region | `mine_as_player` | `core` | versionstålig |

```c
int32_t calcite_v1_try_break_as_player(uint64_t ctx, uint64_t player, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t expected, int64_t origin, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren som bröt det ursprungliga blocket. |
| `world` | [`handle:world`](README.md#handles) | Den spelarens värld. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Målet i den här regionen. |
| `expected` | `u32` | Det exakta blocktillståndet vid körning som förväntas vid målet. |
| `origin` | `i64` | Den ursprungliga åtgärden från en direkt händelse `player_mined`. |

Resultat: `i64`. Ett förfrågningsnummer lokalt för pluginen. Bara `player_break_result` bekräftar om blocket bröts.

## terrain_block_get

Läser ett block i en publicerad världs färdiga chunk, även utanför den anropande regionen. Returnerar pending om chunken inte är färdig. Läser aldrig in terräng. X och Z måste ligga inom världens gränser; Y måste ligga inom bygghöjden.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 224 | 1.5 | region, global | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_terrain_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Målvärlden. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blockets position. |

Resultat: `u32`. Blocktillståndets id vid körning.
