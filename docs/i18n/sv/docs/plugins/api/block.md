---
title: Block och chunkar
description: Läs och sätt block ett i taget eller många samtidigt, ändra blockentiteter som kistor och ha sönder block som en spelare gör.
---

# Block och chunkar

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Blocktillstånd ett i taget och i stora lådor och chunksektioner, och blockentiteters NBT.

## block_get

Blocktillståndet på en position, från världen som den är medan anropet körs. I `mob_ai`s `sense` är det som den är innan någon entitet rör sig den här ticken, i `act` som den är när mobbens tur börjar, med det som turerna före den ändrat, i `goal` som den är vid den punkten i mobbens tur, och i `combat` som den är vid träffen. Det som `block_set` och `blocks_write` sätter finns inte där ännu: det sätts när steget som gjorde anropet slutar. Ovanför och under världen är det `minecraft:void_air`, som i vanilla. Returnerar `out_of_region` för en annan värld eller en position utanför den anropande regionen, `not_found` där dess chunk inte är helt inläst, och `wrong_phase` i en behörighetsleverantörs anrop.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 58 | 1.0 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Positionen, i den här regionen. |

Resultat: `u32`. Blocktillståndets id vid körning.

## block_set

Sätter blocktillståndet på en position, som vanillas `setBlock` gör med `flags`, när steget som gjorde anropet slutar, och bara om anropet lyckas: ett som returnerar ett fel, felar eller får slut på tid sätter ingenting. Ett stegs anrop sätter sina block i den ordning de gjordes, så varken anropet eller hanterarna efter det i steget läser tillbaka dem. Returnerar `out_of_region` för en annan värld eller en position utanför den anropande regionen, `bad_argument` för en position ovanför eller under världen, ett tillstånd som inte finns eller en okänd flagga, `not_found` där dess chunk inte är helt inläst, `budget_exceeded` över 32 768 block i ett anrop, inklusive dess tjänsters, eller 262 144 i omfånget `server`, och `wrong_phase` i ett anrop från `mob_ai`, `combat` eller `block_rules` eller en behörighetsleverantörs anrop. Där en annan plugins box nekar ändringen (`world_guards_set`) blir blocket som det är.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 59 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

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
| 60 | 1.0 | region, server, live | ingen | `core` | versionstålig |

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
| 61 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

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
| 62 | 1.0 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_entity_nbt_read(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Positionen, i den här regionen. |

Resultat: `bytes`. NBT-compounden.

## block_entity_nbt_merge

Slår ihop NBT med en blockentitet, som `/data merge block` gör, och synkar den till klienterna. Utan `console` returneras `denied` för kommandoblock, läspulpeter, skyltar, hängande skyltar, spawners och trial spawners, vars data vanilla bara låter operatörer sätta. Returnerar `budget_exceeded` över 1 MiB.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 63 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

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
| 64 | 1.0 | region, server, live | ingen | `core` | versionstålig |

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
| 65 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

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
| 66 | 1.0 | region, server, live | ingen | `core` | versionstålig |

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
| 67 | 1.0 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_chunk_nbt_read(uint64_t ctx, uint64_t chunk, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | Chunken, i den här regionen. |

Resultat: [`handle:scratch`](README.md#handles). Bufferten som håller NBT-compounden.

## container_set_loot_table

Sätter den ej slumpade loot-tabellen och seeden för en inläst blockbehållare i den här regionen. Tillämpas som en ändring av blockentitetsdata i blockskrivningsordning efter ett lyckat anrop, och ersätter dess sparade föremål. Loot slumpas som vanligt vid första åtkomsten. Samma anrop kan först placera behållaren med block_set.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 165 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_container_set_loot_table(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* table_ptr, size_t table_len, int64_t seed);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den här regionens värld. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Den lootbara blockbehållarens position. |
| `table` | `str` | Ett resurs-id för en loot-tabell. En utelämnad namnrymd betyder minecraft. |
| `seed` | `i64` | Seeden, eller noll för att använda den vanliga slumpkällan. |

Returnerar 0 vid framgång.

## try_break_as_player

Ställ ett block i kö för en senare tick. Prenumerera först på `player_mined` och `player_break_result`. Den senaste lyckade direkta brytningen i överlevnad godkänner förfrågningar i upp till 200 tickar. Servern kontrollerar den levande spelaren, världen, regionen, räckvidden, blocket och verktyget igen innan brytningen. En avvisad förfrågan bryter aldrig blocket. Med `mine_from_origin` godtas också ett mål utanför normal räckvidd inom högst 16 block från den ursprungliga brytningen i tre dimensioner, eller så långt serverägaren har angett för pluginen. Följdbrytningar flyttar aldrig centrum och förnyar inte tidsgränsen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 205 | 1.2 | region, server, live | `mine_as_player` | `core` | versionstålig |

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
| 224 | 1.5 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_terrain_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Målvärlden. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blockets position. |

Resultat: `u32`. Blocktillståndets id vid körning.

## blocks_transform

Speglar en låda med blocktillstånd och vrider den sedan. Positioner och tillstånd följer vanillas strukturplacering, som inte har något upp och ner. När det vänds byter ett tillstånd plats på topp och botten, golv och tak, och upp och ner där blocket har båda, och andra förblir som de är. En plugins block vrids som deras definitioner säger, eller förblir som de är. Inga block läses eller skrivs. Bufferten bär ingen blockentitetsdata eller entiteter. Returnerar `wrong_phase` utan regionens aktiva register och `bad_argument` för en ogiltig låda, buffertlängd, tillstånds-id, spegling eller vridning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 239 | 1.6 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_blocks_transform(uint64_t ctx, const uint8_t* box_ptr, size_t box_len, const uint8_t* states_ptr, size_t states_len, uint32_t mirror, uint32_t rotation, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Bara de inklusiva måtten spelar roll, upp till 4 096 block. |
| `states` | `bytes` | Bytena från `blocks_read`, en little-endian `u32` per block i ordningen Y, Z, X. |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | Speglingen som ska tillämpas först. |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | Vridningen efter speglingen. |

Resultat: `bytes`. Samma layout för `blocks_write`, med start vid det nya lägsta hörnet. En kvarts vridning byter längderna för X och Z. Längden i Y förblir oförändrad.

## break_blocks_as_player

Ställ 1 till 1024 distinkta block i kö i ordning efter en direkt brytning i överlevnad. Prenumerera på `player_mined`. Servern validerar hela listan innan den ställs i kö och kontrollerar sedan varje mål igen när det körs. En misslyckad förälder blockerar sina avkomlingar. Läs av `break_batch_result` i stället för att vänta på `player_break_result`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 244 | 1.6 | region, server, live | `mine_as_player` | `core` | versionstålig |

```c
int32_t calcite_v1_break_blocks_as_player(uint64_t ctx, uint64_t player, uint64_t world, int64_t origin, const uint8_t* targets_ptr, size_t targets_len, int32_t reserve, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren som bröt det ursprungliga blocket. |
| `world` | [`handle:world`](README.md#handles) | Den spelarens värld. |
| `origin` | `i64` | Den ursprungliga åtgärden från en direkt `player_mined`-händelse. |
| `targets` | `bytes` | Sammanhängande 20-byte little-endian-poster med `x:i32`, `y:i32`, `z:i32`, `expected:u32` (exakt körtidstillstånd) och `parent:u32`. Använd noll för oberoende mål eller det ettbaserade indexet för ett tidigare mål som nuddar via sida, kant eller hörn. |
| `reserve` | `i32` | Minsta återstående verktygshållbarhet. Noll använder vanligt slitage. Negativa värden är ogiltiga. |

Resultat: `i64`. En biljett för den här plugininstansen. Att ställa i kö bekräftar inte en brytning.

## break_batch_result

Med start nästa tick, läs upp till 64 avgjorda resultat i ordning. Gå framåt med antalet returnerade tills du når det totala antalet `count`. Färdiga biljetter finns kvar i 200 tickar. Okända, utgångna eller främmande biljetter och biljetter från före omladdning returnerar `not_found`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 245 | 1.6 | region, global, server, live | `mine_as_player` | `core` | versionstålig |

```c
int32_t calcite_v1_break_batch_result(uint64_t ctx, int64_t ticket, int32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `ticket` | `i64` | Biljetten som returnerades av `break_blocks_as_player`. |
| `offset` | `i32` | Nollbaserat startindex. Utanför 0 till `count` returnerar `bad_argument`. Vid eller förbi det avgjorda prefixet är sidan tom. |

Resultat: `bytes`. Ett namnlöst NBT-compound med `origin:Long`, `count:Int`, `offset:Int` och `results:List<Compound>`. Varje post har `pos:IntArray`, `op:Long` och `reason:String`. Orsakerna matchar `player_break_result` plus `blocked` för en misslyckad förälder och `tool_reserve` för hållbarhetsgränsen.

## block_decay_leaves

Köar ett naturligt tick för löv med persistent=false och avstånd 7. Samma kontroller, budget och ordning som `block_set`. Ett lyckat anrop köar bara begäran. Ändrade tillstånd, andra block, löv med stöd, permanenta löv och skyddade platser hoppas över. Vanliga tickregler och föremålsdroppar gäller.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 277 | 1.19 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_block_decay_leaves(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Positionen, i den här regionen. |
| `state` | `u32` | Blocktillståndets id vid körning. |

Returnerar 0 vid framgång.

## block_info

Hur ett blocktillstånd är, vanillas eller en plugins: dess block, hårdhet, ljus, vätska, hur det brinner och mer. Det behöver ingen värld, och svaret för ett tillstånd är detsamma så länge servern körs. Returnerar `bad_argument` för ett tal som inte är ett tillstånd, och `wrong_phase` under laddningen, när alla egna block inte finns på plats ännu, och i ett lagringsanrop eller i `init` eller `shutdown` hos en världsgenereringsleverantör.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 435 | 1.39 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_info(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `state` | `u32` | Blocktillståndets id vid körning. |

Resultat: [`layout:BlockInfo`](types.md#blockinfo). Hur det är.

## block_shape

Lådorna som utgör ett blocktillstånds form, utan någon entitet i åtanke och innan den flyttas efter sin plats. I världen kan den skilja sig: blommor, bambu, spetsig droppsten och några få till står lite vid sidan av mitten, byggnadsställningar och pudersnö beror på vem som frågar, och en öppen shulkerlåda och en kolv i rörelse på sin blockentitet. Returnerar `bad_argument` för ett tal som inte är ett tillstånd eller en `BlockShapeKind`, och `wrong_phase` där `block_info` gör det.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 436 | 1.39 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_shape(uint64_t ctx, uint32_t state, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `state` | `u32` | Blocktillståndets id vid körning. |
| `kind` | [`enum:BlockShapeKind`](types.md#blockshapekind) | Vilken form. |

Resultat: `bytes`. 48 byte per låda: X, Y och Z för dess minsta hörn och sedan för dess största, som little-endian `f64`, i block från blockets minsta hörn. Ingenting för en tom form. En låda kan nå utanför blocket, som ett stakets kollision gör.

## block_fluid_current

Beräknar åt vilket håll vätskan i ett tillstånd strömmar på en plats, utifrån de genomförda blocken i de fyra intilliggande kolumnerna. Ett block som satts tidigare i samma anrop räknas inte. Resultatet är en riktning och säger inget om hur hårt vätskan knuffar. Ger `bad_argument` för ogiltigt tillstånd eller ogiltig höjd, `out_of_region` över en regiongräns, `not_found` om en grannchunk inte är inläst eller håller på att laddas ur, och `wrong_phase` i anropet till en leverantör eller i en behörighetskontroll.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 497 | 1.119 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_fluid_current(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Mittblocket och dess fyra grannar måste ligga i inlästa chunks i den här regionen. |
| `state` | `u32` | Tillståndets ID att prova i mitten. |

Resultat: [`layout:Vec3`](types.md#vec3). En enhetsvektor eller noll för ett torrt block eller stillastående vätska.

## block_poi

Intressepunkten för det här blocktillståndet. Anropet är tillgängligt på samma villkor som `block_info` och läser ingen chunk. Det ger `not_found` för ett giltigt tillstånd utan intressepunkt, `bad_argument` för ett ogiltigt tillstånd och `wrong_phase` under inläsning eller när registren saknas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 498 | 1.120 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_poi(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `state` | `u32` | Blocktillståndets id vid körning. |

Resultat: `bytes`. En namnlös NBT-sammansättning med `type` (sträng med namnrymd), `max_tickets` (Int, typens kapacitet) och `valid_range` (Int, hur nära en mob måste komma i block). Senare versioner kan lägga till nycklar, och typer du inte känner till.

## chunk_structure_starts

Kopierar de indexerade strukturstarter som hör till en fullständigt inläst chunk i sparad ordning. Hoppar över starter utan avgränsningslådor för delarna, följer inga referenser och läser inte in några chunkar. Ger `not_found` om chunken inte längre är helt inläst och `budget_exceeded` över 65536 byte, utan delresultat.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 516 | 1.141 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_chunk_structure_starts(uint64_t ctx, uint64_t chunk, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | En chunk i den här regionen från `chunk_at` eller den aktuella händelsen `chunk_load`. |

Resultat: `bytes`. Chunkens X och Z som `i32` i little-endian, sedan starter fram till slutet. Varje start och varje del börjar med nyttolastens längd som `u32`, utan att räkna med själva längdfältet. En start innehåller id-längden i UTF-8 som `u32`, antalet referenser som `i32`, antalet delar som `u32`, id och delarna i sparad ordning. Varje del innehåller typens längd i UTF-8 som `u32`, en `BlockBox` där gränserna ingår och typen, som är tom om den är okänd. Hoppa över eventuella återstående byte i slutet av varje post.

## block_conditions

Läser en helt inläst chunk utan att läsa in eller generera terräng. Ger `bad_argument` utanför bygghöjden, `not_found` om block-, biom- eller klimatdata saknas, `out_of_region` utanför den anropande regionen och `conflict` om serveranropet ser en väntande blockändring. En behörighetskontroll eller ett `mob_ai`-anrop får `wrong_phase`. Anrop utan tillgång till världar får `unsupported`. Ett ogiltigt världshandtag ger `stale_handle`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 522 | 1.144 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_conditions(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen att läsa från. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blockets position i den världen. |

Resultat: [`layout:BlockConditions`](types.md#blockconditions). Förhållandena vid det här blocket.

## block_traits

Det `block_info` utelämnar om ett blocktillstånd: dess ljud, vad dess sidor mer håller uppe och vad blocket ber en kolv om. Läser ingen värld. Ljuden kommer från paketen som lästes in när servern startade. Returnerar `bad_argument` för ett tal som inte är ett tillstånd och `wrong_phase` där `block_info` gör det eller innan datapaketen har lästs. Stödet på en sida gäller bara formen. Placeringsregler som `unstable_bottom_center` gäller fortfarande.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 604 | 1.176 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_traits(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `state` | `u32` | Blocktillståndets id vid körning. |

Resultat: `bytes`. En namnlös NBT-compound. `push` är vad blocket ber en kolv om: `push_pull`, `push`, `popped`, `immoveable` eller `ignore_entity`. `BlockInfo.push` är vad en kolv sedan gör. `occludes` (Byte) är 1 om det kan dölja sidorna på blocken bredvid. `center` och `rigid` (Int) har en bit för varje sida som håller uppe en lykta eller en räls, numrerade som i `BlockInfo.sturdy`. `sounds` är dess ljuduppsättning, skriven som i ett datapaket. `sound_set` är uppsättningens nyckel och utelämnas för spelets tysta. Senare versioner kan lägga till nycklar och reaktioner som du inte känner till.

## block_shape_at

Lådorna i ett tillstånds form som de är på en position, utan någon entitet i åtanke. Blommor och bambu står vid sidan av mitten, en shulkerlåda är lika öppen som den som står där, och en kolv i rörelse är där dess blockentitet har den. Alla tillstånd kan prövas, vad som än står där. Läser aldrig in en chunk. Returnerar `bad_argument` för ett tillstånd, en sort eller en höjd som inte finns, `not_found` där chunken inte är helt inläst eller är på väg ut, `out_of_region` utanför den anropande regionen och `wrong_phase` i en behörighetskontroll eller ett `mob_ai`-anrop.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 605 | 1.176 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_shape_at(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Positionen i den världen. |
| `state` | `u32` | Blocktillståndets id vid körning, till exempel det från `block_get`. |
| `kind` | [`enum:BlockShapeKind`](types.md#blockshapekind) | Vilken form. |

Resultat: `bytes`. Lådor som `block_shape` ger dem, i block från blockets minsta hörn. Ingenting för en tom form.

## block_ray

Vad en linje träffar av blocket på en position, vart den än går i övrigt. Block emellan stoppar den inte. Träffar den både blocket och dess vätska returneras båda, den närmaste först och blocket först vid lika avstånd. Läser aldrig in en chunk. Returnerar `bad_argument` för en punkt eller en höjd utanför världen, `conflict` om en blockändring från det här serveranropet fortfarande väntar där, och annars samma som `block_shape_at`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 606 | 1.176 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_ray(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Det enda block som testas. |
| `from` | [`layout:Vec3`](types.md#vec3) | Var linjen börjar. |
| `to` | [`layout:Vec3`](types.md#vec3) | Var den slutar. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Vilken av blockets former som räknas. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Vilka vätskor som räknas. |

Resultat: [`layouts:LiveRayHit`](types.md#liverayhit). En `LiveRayHit` per träff. En miss eller en linje utan längd ger en tom lista.

## block_signals

Redstonesignalerna på en position. Redstonedamm pekar dit blocken runt det tillåter, så varje chunk inom 3 block måste vara helt inläst, inte på väg ut och, i ett regionanrop, tillhöra regionen. Annars returneras `not_found` eller `out_of_region`, aldrig en gissning. Väntande ändringar från samma anrop räknas inte ännu. Returnerar `conflict` om `block_rules` i en plugin avgör styrkan hos det här blocket eller ett upp till 2 block bort, `unsupported` för ett block vars signal servern inte känner till, `bad_argument` för en höjd utanför världen och `wrong_phase` i en behörighetskontroll eller ett `mob_ai`-anrop.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 607 | 1.176 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_signals(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Positionen i den världen. |

Resultat: [`layout:BlockSignals`](types.md#blocksignals). Signalerna på dess sex sidor.

## block_check

Om ett blocktillstånd kunde stå kvar på en position, och om det skulle kväva någon där. Placerar ingenting. Varje chunk inom 1 block måste vara helt inläst och, i ett regionanrop, tillhöra regionen. Väntande ändringar från samma anrop räknas inte ännu. Returnerar `unsupported` för ett block vars regel servern inte känner till, och annars samma som `block_shape_at`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 608 | 1.176 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_check(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Positionen i den världen. |
| `state` | `u32` | Id vid körning för blocktillståndet som prövas. |

Resultat: `u32`. Bitarna i `BlockCheck`.

## block_look

Ett blocks biom, ljus, redstonesignaler och klimat, och om ett tillstånd skulle kunna stå där. Det är som världen är medan anropet körs, så det anropet självt gjort med block är inte med. Returnerar det `block_get` gör när det inte kan läsa blocket, och det gäller ovanför och under världen också.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1582 | 1.900 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Positionen, i den här regionen. |
| `state` | `u32` | Tillståndet som `stands` gäller. |

Resultat: [`layout:BlockLook`](types.md#blocklook). Hur blocket är.

## block_act

Gör något med ett block så som spelet gör det, när steget som gjorde anropet är klart, i tur och ordning med blocken anropet sätter. Returnerar det `block_set` gör, och `bad_argument` för något annat än det som står här. Utan `console` returnerar `data` `denied` för samma block som `block_entity_nbt_merge`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1583 | 1.900 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_block_act(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* act_ptr, size_t act_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Positionen, i den här regionen. |
| `act` | `bytes` | En NBT-compound vars `act` säger vad. `break` slår sönder blocket med föremålet `tool`, som kan utelämnas, och lämnar kvar vätskan det höll: med det blocket släpper för verktyget om `drop` är 1, dess partiklar och ljud om `effect` är det, och dess erfarenhet om `experience` är det. `drops` och `contents`, som kan utelämnas, är listor med föremål som faller i stället för det blocket släpper och det blocket innehåller, för ett plugin som redan har berättat om dem för sina egna hanterare. `drop_data` och `contents_data` har det vart och ett av dem får, som `drop_data` i `block_break`. Är blocket ett annat när det slås sönder, eller innehåller det något annat, ignoreras alla fyra. `meal` använder benmjöl på sidan `face`: 0 ner, 1 upp, 2 norr, 3 söder, 4 väster, 5 öster. `tick`, `random_tick` och `fluid_tick` tickar det. `data` ger blockentiteten all data i `data` i stället för den den har. `event` visar nivåhändelsen `event` där, med `data` till den, eller med låten på skivan `record`. `biome` ger det biomet vars registerpost är `biome`. `work` får det att göra det som det är till för, efter `what`: `ring` ringer i en klocka på sidan `face`, `play` och `stop` startar och stoppar skivan i en jukebox, `eject` matar ut den, `bloom` får en sculkkatalysator att sprida `charge` sculk, högst 32000, från platsen `at`, en int-array med x, y och z, `shriek` får en sculkskrikare att varna spelaren `by`, och `wobble` får en dekorerad kruka att vicka som när något läggs i, eller med `face` 1 som när inget gör det. `by` är handtaget för en entitet och kan utelämnas för en klocka. `lid` håller locket på en kista, tunna eller shulkerlåda öppet om `open` är 1, som om en spelare till hade den öppen, och släpper det om det är 0. `neighbor` låter det veta att blocket intill, som var i tillståndet `state`, har ändrats. `place` låter det göra det som det gör när det sätts i stället för tillståndet `state`. `placed` låter det göra det som det gör när det har placerats med föremålet `item`, som kan utelämnas: sätta den andra halvan av en säng eller en dörr, eller låta en förstärkare titta på sin ingång. |

Returnerar 0 vid framgång.

## block_drops

Vad ett block skulle släppa om det slogs sönder, utan att slå sönder det. Det som är slumpat dras på nytt varje gång. Returnerar det `block_get` gör när det inte kan läsa blocket, `budget_exceeded` för mer än vad som får plats, och `bad_argument` för ett tillstånd som inte finns.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1584 | 1.900 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_drops(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, const uint8_t* how_ptr, size_t how_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Positionen, i den här regionen. |
| `state` | `u32` | Blockets tillstånd. |
| `how` | `bytes` | En NBT-compound: `tool`, föremålet det slås sönder med, `entity`, handtaget till den som slår sönder det, `data`, blockentitetens data, och `contents`, 1 för att även få veta vad det innehåller. Alla kan utelämnas, och då är det den data som finns där, om blocket gör det. |

Resultat: `bytes`. En NBT-compound vars `items` är föremålen. På begäran är `contents` de föremål som en behållare där skulle släppa när den slås sönder, i den ordning och de delar de skulle falla i. Det utelämnas för alla andra block, för byte som ännu inte har slumpats fram och när ett föremål som är bundet till en spelare ligger i den.

## block_outline

Konturen av ett blocktillstånd, så som en spelare som tittar på det ser den. `block_facts` har det man kan stöta emot.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1590 | 1.900 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_block_outline(uint64_t ctx, uint32_t state, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `state` | `u32` | Tillståndet. |
| `x` | `i32` | Blockets X, som flyttar vissa växter. |
| `z` | `i32` | Blockets Z. |

Resultat: `bytes`. Det lägsta och det högsta hörnet av var och en av dess lådor i blocket, sex little-endian `f64` vardera.

## block_update

Gör det som att sätta blocket som står där med `flags` skulle göra, utan att sätta det, när steget som gjorde anropet slutar: grannarna får veta om ändringen, spelare som har chunken får blocket, och utan `known_shape` tar blocken runt om sin form på nytt. Direkt efter att `block_set` satte blocket är det detta som får flaggorna, så det sätts en gång med alla, men blocket det ersätter gör inte det som det annars gör när det försvinner. Returnerar det som `block_set` gör.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1623 | 1.900 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_block_update(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t flags);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Positionen, i den här regionen. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Vad som görs. |

Returnerar 0 vid framgång.
