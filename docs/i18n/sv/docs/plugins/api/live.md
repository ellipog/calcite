---
title: Liveinstans
description: Ändra block, entiteter och världar direkt från en native plugin på servertråden.
---

# Liveinstans

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Det som en plugins liveinstans anropar. Varje funktion verkar direkt och ser det som de före den gjorde. Positioner är i vilken laddad chunk som helst i vilken värld som helst. När en av dem tar eller ger en stack är det föremålets id vid körning som en little-endian `u32`, antalet som en little-endian `i32`, sedan, när den har några, dess komponentändringar som ett binärt NBT-compound utan namn, en borttagen som `!` och dess id. Inga byte är en tom stack. En komponent som inte går att koda utelämnas ur en stack som ges, och ett föremål som inte är registrerat gör den till en tom stack. En position mer än 30 000 000 block ut längs x eller z, eller 20 000 000 längs y, och NBT med fler än 496 nivåer är `bad_argument`. Det som en annan plugin skyddar mot plugins med `world_guards_set` ger `conflict`, eller false där funktionen säger om något ändrades. Pluginens egna entiteter och block där kan fortfarande ändras, men nya kan inte sättas dit.

## live_event

Tar ett återanrop som pluginens block har att få, som dess egna ändringar orsakade: målet som en little-endian `u64`, sedan indata. Världarna kommer i sin ordning, och inom en värld det äldsta först. Blocket kan vara ett annat vid det laget. Ger 0 byte när inget väntar. De som inte tas anropas när anropet slutar, och det gör också ett `fall_on` vars svar servern väntar på. `drops` kommer före blockets `remove` och besvaras inte här: pluginen släpper stackarna själv. En ryttare som lämnade en av pluginens entiteter kommer först, med 0 som mål, sedan `LiveCall`-värdet `entity_dismount` som en little-endian `u32` och dess indata: `live_entity_place` sätter ryttaren någon annanstans.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 301 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_event(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Återanropet, eller ingenting.

## live_block_get

Blocktillståndet på en position. Ger `not_found` när dess chunk inte är färdigladdad, och lufttillståndet ovanför eller under världen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 302 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_block_get(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Resultat: `u32`. Blocktillståndets id vid körning.

## live_blocks_read

Alla blocktillstånd i en låda på högst 4 096 block. Ger `not_found` när en av dess chunkar inte är färdigladdad.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 303 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_blocks_read(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Lådan. |

Resultat: `bytes`. Ett little-endian `u32`-tillstånd per block, i ordningen Y, sedan Z, sedan X.

## live_block_set

Sätter blocktillståndet på en position som vanillas `setBlock` gör med `flags`. Återanropen som det orsakar för pluginens egna block väntar i `live_event`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 304 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_block_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint32_t flags);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `state` | `u32` | Blocktillståndets id vid körning. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Hur det tillämpas. |

Returnerar 1 för ja och 0 för nej.

## live_block_break

Bryter blocket på en position som vanillas `destroyBlock` gör, med partiklar och ljud.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 305 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_block_break(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t drop);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `drop` | `bool` | Om det släpper det som blocket ger när det bryts utan verktyg. |

Returnerar 1 för ja och 0 för nej.

## live_block_update

Meddelar blocken omkring en position, eller klienter, att den har ändrats.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 306 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_block_update(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t what, uint32_t side, uint32_t source);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `what` | [`enum:LiveUpdate`](types.md#liveupdate) | Vem som får veta det. |
| `side` | `u32` | Sidan som `what` avser: 0 ned, 1 upp, 2 norr, 3 söder, 4 väster, 5 öster. |
| `source` | `u32` | Blocktillståndet för blocket som ändrades. |

Returnerar 0 vid framgång.

## live_signal

En redstonesignal på en position, 0 till 15.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 307 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_signal(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t what, uint32_t side);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `what` | [`enum:LiveSignal`](types.md#livesignal) | Vilken signal. |
| `side` | `u32` | Sidan som `what` avser: 0 ned, 1 upp, 2 norr, 3 söder, 4 väster, 5 öster. |

Returnerar antalet. Signalen.

## live_signal_set

Sätter redstonesignalerna som ett av pluginens block ger från och med nu, i stället för tillståndets, tills blocket är borta. Ger `bad_argument` för alla andra block. Uppdatera blocken omkring det efteråt.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 308 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_signal_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t weak, uint32_t strong, int32_t analog);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `weak` | `u32` | `getSignal` för varje sida, 4 bitar var, från sida 0 i de lägsta. |
| `strong` | `u32` | `getDirectSignal` för varje sida, på samma sätt. |
| `analog` | `i32` | Det som komparatorer läser av det, 0 till 15, eller -1 för ingenting. |

Returnerar 0 vid framgång.

## live_tick_schedule

Schemalägger en tick för blocket på en position, som `scheduleTick` gör. En som redan väntar där för det blocket förblir som den är. `conflict` där en annan plugin skyddar det, om inte blocket är pluginens eget.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 309 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_tick_schedule(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t delay, int32_t priority);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `delay` | `u32` | Om hur många tickar, högst 72 000. |
| `priority` | `i32` | Dess prioritet, -3 till 3, den lägsta först. 0 är normal. |

Returnerar 0 vid framgång.

## live_block_entity_read

Sparade data för blockentiteten på en position. Ger `not_found` när det inte finns någon. Sedan 1.173 tillfrågas en annan plugin först med `block_entity_read`, så det som den bara hade i minnet är med. En plugin som är mitt i ett anrop, eller vars instans inte är igång, tillfrågas inte. Ingen tillfrågas medan en annan plugin frågar den här: då får du det som skrevs senast. Ger `budget_exceeded` när andra plugins har tagit så lång tid i ett tick som watchdogen tillåter.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 310 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_block_entity_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Resultat: `bytes`. Ett binärt NBT-compound utan namn.

## live_block_entity_write

Sätter data för blockentiteten på en position. Typen och platsen förblir som de är. För en av pluginens blockentiteter är `client` det som klienter får, nu och med chunken. För alla andra bestämmer vanilla. Sedan 1.173 får pluginen som äger en annans blockentitet veta det med `block_entity_data`, efter blockets `place`. Till dess ger anrop till blockets behållare och lager `conflict`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 311 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_block_entity_write(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* saved_ptr, size_t saved_len, const uint8_t* client_ptr, size_t client_len, uint32_t send);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `saved` | `bytes` | Det som sparas, ett binärt NBT-compound utan namn, eller ingenting för att lämna det som det är. |
| `client` | `bytes` | Det som klienter får, ett binärt NBT-compound utan namn, eller ingenting för att lämna det som det är. |
| `send` | `bool` | Om spelarna som ser chunken får det nu. |

Returnerar 0 vid framgång.

## live_chunk_state

Hur långt en chunk är laddad. Bitar: 1 färdigladdad, 2 dess block tickar, 4 dess entiteter tickar. Bit 8 betyder att någon plugin har pausat den med `live_chunk_pause`, sedan 1.63. Den kan även vara satt för en chunk som inte är laddad, så kontrollera bit 1 för att veta om den är laddad, inte om svaret är 0.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 312 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_chunk_state(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `chunk_x` | `i32` | Chunkens X. |
| `chunk_z` | `i32` | Chunkens Z. |

Returnerar antalet. Bitarna.

## live_worlds

Alla öppna världar, Övervärlden först.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 313 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_worlds(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Deras handtag, vart och ett en little-endian `u64`.

## live_world

En världs tid, väder och höjd.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 314 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_world(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |

Resultat: [`layout:LiveWorld`](types.md#liveworld). Världen som den är nu.

## live_clip

Det första blocket eller den första vätskan som en linje möter, som `Level.clip` gör. Linjen går högst 4 096 block längs varje axel.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 315 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_clip(uint64_t ctx, uint64_t world, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `from` | [`layout:Vec3`](types.md#vec3) | Var den börjar. |
| `to` | [`layout:Vec3`](types.md#vec3) | Var den slutar. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Vilken form av varje block som räknas. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Vilka vätskor som räknas. |

Resultat: [`layout:LiveHit`](types.md#livehit). Det som den mötte.

## live_collide

Hur långt en låda kan röra sig, som `Entity.collideBoundingBox` säger: mot block, världsgränsen och fasta entiteter, utan att kliva upp. Den rör sig högst 1 000 block längs varje axel, och lådan och dess väg går över högst 33 554 432 block.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 316 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_collide(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, const uint8_t* motion_ptr, size_t motion_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `box` | [`layout:Aabb`](types.md#aabb) | Lådan. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Hur långt den ska röra sig. |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten som rör sig, som lådan inte stoppas av, eller 0. Kan vara nollhandtaget. |

Resultat: [`layout:Vec3`](types.md#vec3). Hur långt den kommer.

## live_level_event

Skickar en nivåhändelse, `levelEvent`, till spelarna nära en position.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 317 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_level_event(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, int32_t event, int32_t data, uint64_t except);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `event` | `i32` | Händelsens nummer. |
| `data` | `i32` | Dess data. |
| `except` | [`handle:player`](README.md#handles) | En spelare som inte får den, eller 0. Kan vara nollhandtaget. |

Returnerar 0 vid framgång.

## live_destroy_progress

Visar hur långt ett block är brutet, `destroyBlockProgress`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 318 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_destroy_progress(uint64_t ctx, uint64_t world, int32_t breaker, int32_t x, int32_t y, int32_t z, int32_t progress);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `breaker` | `i32` | Vems framskridande det är: en entitets nätverks-id, eller ett eget tal från pluginen under 0. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `progress` | `i32` | 0 till 9, eller -1 för att ta bort det. |

Returnerar 0 vid framgång.

## live_sound

Spelar upp ett ljud på en position för spelarna nära den, som `Level.playSound` gör.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 319 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_sound(uint64_t ctx, uint64_t world, uint64_t sound, uint32_t source, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, uint64_t except);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `sound` | [`handle:registry_entry`](README.md#handles) | Ljudhändelsen. |
| `source` | [`enum:SoundSource`](types.md#soundsource) | Vilken volyminställning det följer. |
| `at` | [`layout:Vec3`](types.md#vec3) | Var. |
| `volume` | `f32` | Volym, 1 för normal. |
| `pitch` | `f32` | Tonhöjd, 1 för normal. |
| `except` | [`handle:player`](README.md#handles) | En spelare som inte får den, eller 0. Kan vara nollhandtaget. |

Returnerar 0 vid framgång.

## live_particles

Visar partiklar, som `ServerLevel.sendParticles` gör.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 320 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_particles(uint64_t ctx, uint64_t world, const uint8_t* particle_ptr, size_t particle_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, float speed, int32_t count, uint32_t far, uint64_t only);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `particle` | `bytes` | Partikeln som ett binärt NBT-compound utan namn: dess `type` och val, så som `/particle` läser dem. Från API 1.97 kan `destination` för en vibration också vara en entitet. En äldre server nekar det med `bad_argument`. |
| `at` | [`layout:Vec3`](types.md#vec3) | Mittpunkten. |
| `spread` | [`layout:Vec3`](types.md#vec3) | Spridningen längs varje axel. |
| `speed` | `f32` | Deras hastighet. |
| `count` | `i32` | Hur många, eller 0 för en som rör sig längs `spread`. |
| `far` | `bool` | Om spelare upp till 512 block bort ser dem, inte 32. |
| `only` | [`handle:player`](README.md#handles) | Den enda spelaren som ska se dem, eller 0 för alla i närheten. Kan vara nollhandtaget. |

Returnerar 0 vid framgång.

## live_game_event

Meddelar sculk-sensorer och andra lyssnare en spelhändelse, spelets egen eller en plugins. Ger `not_found` för en händelse som servern inte känner till eller som saknar sådana inställningar, och `wrong_phase` innan världens blockdata är klara. Där chunken inte är inläst lyckas anropet utan att någon hör det.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 321 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_game_event(uint64_t ctx, uint64_t world, const uint8_t* event_ptr, size_t event_len, const uint8_t* at_ptr, size_t at_len, uint64_t entity);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `event` | `str` | Spelhändelsens id. |
| `at` | [`layout:Vec3`](types.md#vec3) | Var. |
| `entity` | [`handle:entity`](README.md#handles) | Vem som orsakade den, eller 0. Kan vara nollhandtaget. |

Returnerar 0 vid framgång.

## live_explode

Utlöser en explosion, som `Level.explode` gör. Chunkar som inte är laddade räknas som luft.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 322 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_explode(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, uint64_t source, const uint8_t* damage_ptr, size_t damage_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Mittpunkten. |
| `power` | `f32` | Dess kraft, 4 för TNT. |
| `fire` | `bool` | Om den lämnar eld efter sig. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | Vad den gör med block. |
| `source` | [`handle:entity`](README.md#handles) | Vem som orsakade den, eller 0. Kan vara nollhandtaget. |
| `damage` | `str` | Skadetypens id, eller ingenting för en explosions egen. |

Returnerar 0 vid framgång.

## live_drops

Det som ett block släpper, `Block.getDrops`, utan att bryta det.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 323 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_drops(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, const uint8_t* tool_ptr, size_t tool_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `state` | `u32` | Id vid körning för blocktillståndet som ska brytas där. |
| `tool` | `bytes` | Stacken det bryts med, eller ingenting. |
| `entity` | [`handle:entity`](README.md#handles) | Vem som bryter det, eller 0. Kan vara nollhandtaget. |

Resultat: `bytes`. Stackarna, var och en med längden före som en little-endian `u32`.

## live_loot

Slår en loot-tabell.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 324 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_loot(uint64_t ctx, uint64_t world, const uint8_t* table_ptr, size_t table_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* tool_ptr, size_t tool_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `table` | `str` | Id för loot table. |
| `at` | [`layout:Vec3`](types.md#vec3) | Var. |
| `tool` | `bytes` | Verktyget för dragningen, en stack, eller ingenting. |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten för dragningen, eller 0. Kan vara nollhandtaget. |

Resultat: `bytes`. Stackarna, var och en med längden före som en little-endian `u32`.

## live_light

Ljuset på en position.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 325 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_light(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t kind);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `kind` | [`enum:LiveLight`](types.md#livelight) | Vilket ljus. |

Returnerar antalet. Ljuset, 0 till 15.

## live_biome

Biomet på en position.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 326 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_biome(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Resultat: `bytes`. Biomets id.

## live_survives

Om ett blocktillstånd kan stå på en position, `canSurvive`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 327 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_survives(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `state` | `u32` | Blocktillståndets id vid körning. |

Returnerar 1 för ja och 0 för nej.

## live_entities

Entiteterna vars lådor rör vid en låda, så som `Level.getEntities` hittar dem, utan åskådare. En enderdrakes delar kommer efter resten, tillsammans med `others`: `live_entity`, `live_entity_hurt`, `live_entity_attacked` och `live_explode` tar dem, och för alla andra funktioner är de borta.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 328 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entities(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint32_t what, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `box` | [`layout:Aabb`](types.md#aabb) | Lådan. |
| `what` | [`enum:LiveEntities`](types.md#liveentities) | Vilka slag, en eller flera bitar. |

Resultat: [`layouts:LiveEntity`](types.md#liveentity). Entiteterna.

## live_entity

En entitet som den är nu. Ger `not_found` när den är borta.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 329 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, även en spelares. |

Resultat: [`layout:LiveEntity`](types.md#liveentity). Entiteten.

## live_entity_by_uuid

Entiteten med ett UUID, även en spelares.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 330 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID:t. |

Resultat: [`handle:entity`](README.md#handles). Entiteten.

## live_entity_spawn

Lägger till en entitet i en värld direkt, som `addFreshEntity` gör. En entitetstyp från pluginen behöver ingen NBT.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 331 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_spawn(uint64_t ctx, uint64_t world, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `kind` | [`handle:registry_entry`](README.md#handles) | Entitetstypen. |
| `at` | [`layout:Location`](types.md#location) | Var. Dess `world` läses inte. |
| `nbt` | `bytes` | Det som `/summon` skulle ta, ett binärt NBT-compound utan namn, eller ingenting. |

Resultat: [`handle:entity`](README.md#handles). Entiteten.

## live_item_spawn

Släpper en stack som en föremålsentitet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 332 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_item_spawn(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, const uint8_t* motion_ptr, size_t motion_len, const uint8_t* stack_ptr, size_t stack_len, int32_t delay, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Var. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Dess hastighet. |
| `stack` | `bytes` | Stacken. |
| `delay` | `i32` | Hur många tickar den inte kan plockas upp, eller 32767 för alltid. |

Resultat: [`handle:entity`](README.md#handles). Föremålsentiteten.

## live_entity_remove

Tar en entitet ur världen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 333 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_remove(uint64_t ctx, uint64_t entity, uint32_t how);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, inte en spelares. |
| `how` | [`enum:LiveRemove`](types.md#liveremove) | Hur den försvinner. |

Returnerar 0 vid framgång.

## live_entity_place

Flyttar en entitet till en position utan att titta på det som finns emellan.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 334 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_place(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len, uint32_t how);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, även en spelares. |
| `at` | [`layout:Location`](types.md#location) | Vart, och åt vilket håll den tittar. Dess `world` måste vara världen den är i, eller 0. |
| `how` | [`enum:LivePlace`](types.md#liveplace) | Hur den kommer dit. |

Returnerar 0 vid framgång.

## live_entity_move

Flyttar en entitet ett stycke, som `Entity.move` gör: stoppad av det som den möter, med effekterna av block och fall. Den rör sig högst 1 000 block längs varje axel, och dess låda och väg går över högst 33 554 432 block.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 335 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_move(uint64_t ctx, uint64_t entity, uint32_t mover, const uint8_t* motion_ptr, size_t motion_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, inte en spelares. |
| `mover` | [`enum:LiveMover`](types.md#livemover) | Det som flyttar den. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Hur långt. |

Resultat: [`layout:Vec3`](types.md#vec3). Hur långt den kom.

## live_entity_motion

Sätter en entitets hastighet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 336 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_motion(uint64_t ctx, uint64_t entity, const uint8_t* motion_ptr, size_t motion_len, uint32_t sync);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, även en spelares. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Hastigheten, i block per tick. |
| `sync` | `bool` | Om klienter får den nu, `hurtMarked`. |

Returnerar 0 vid framgång.

## live_entity_set

Ställer in ett skrivbart talvärde för en entitet. Skrivning till ett skrivskyddat fält ger `unsupported`. Fälten från och med `interested` tar 0 eller 1, eller ett heltal inom sitt intervall. De verkar på samma sätt som när mobbens egen AI gör det, och den kan ändra dem igen vid nästa tick. Felen är desamma som i `live_entity_get`. Du får `conflict` när en annan plugin skyddar mobben, eller när den först måste göra något, som att dricka.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 337 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_set(uint64_t ctx, uint64_t entity, uint32_t what, double value);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, även en spelares. |
| `what` | [`enum:LiveField`](types.md#livefield) | Vilket. |
| `value` | `f64` | Till vad, 0 eller 1 för ett som är sant eller falskt. |

Returnerar 0 vid framgång.

## live_entity_read

En entitets sparade data, som `/data get entity` visar dem.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 338 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_read(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, även en spelares. |

Resultat: `bytes`. Ett binärt NBT-compound utan namn.

## live_entity_write

Slår ihop data med en entitets, som `/data merge entity` gör.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 339 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_write(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, inte en spelares. |
| `nbt` | `bytes` | Ett binärt NBT-compound utan namn. |

Returnerar 0 vid framgång.

## live_entity_kept

Det som pluginen sparar på en entitet. För en entitet av en egen typ är det som ligger överst i entitetens NBT, även från `/summon`, strukturer och sparade chunkar, utom det som alla entiteter sparar och värdena i dess synkade data.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 340 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_kept(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, även en spelares. |

Resultat: `bytes`. Det binära NBT-compound utan namn som `live_entity_keep` satte, eller ingenting.

## live_entity_keep

Sparar pluginens egna data på en entitet. De sparas med entiteten: överst i dess NBT när den är av en av pluginens egna typer, och annars under `calcite:` och pluginens id i dess egna data, `data`. I en egen entitet hamnar också nycklar som alla entiteter sparar under `data`, och de som heter som dess synkade data utelämnas, eftersom `live_entity_slot` sätter dem.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 341 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_keep(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, även en spelares. |
| `nbt` | `bytes` | Ett binärt NBT-compound utan namn, eller ingenting för att inte spara något. |

Returnerar 0 vid framgång.

## live_entity_client

Det som en klient får av en entitet av pluginens typ när den börjar se den, efter entitetens egna paket, från och med nu. Sparas inte. Spelare nära en ny entitet ser den när `live_entity_spawn` lägger till den: skicka payloaden till dem, `live_watchers`, själv.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 342 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_client(uint64_t ctx, uint64_t entity, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `channel` | `str` | Den egna payload-kanal den skickas på. |
| `payload` | `bytes` | Payloaden. |

Returnerar 0 vid framgång.

## live_entity_slot

Sätter en synkad dataplats för en entitet av pluginens typ.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 343 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_slot(uint64_t ctx, uint64_t entity, uint32_t slot, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `slot` | `u32` | Platsens nummer i entitetstypens `data`, från 0. |
| `value` | `bytes` | Värdet, skrivet som platsens codec skriver det till nätverket. |

Returnerar 0 vid framgång.

## live_entity_hurt

Skadar en entitet, som `hurtServer` gör. Andra pluginers hanterare av `entity_damage` kan ändra eller avbryta det, när deras skydd inte redan har vägrat det. En entitet av en plugins typ får sin `hurt`-callback i stället.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 344 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_hurt(uint64_t ctx, uint64_t entity, const uint8_t* damage_ptr, size_t damage_len, float amount, uint64_t source, uint64_t direct);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, även en spelares. |
| `damage` | `str` | Skadetypens id. |
| `amount` | `f32` | Hur mycket. |
| `source` | [`handle:entity`](README.md#handles) | Vem som ligger bakom, eller 0. Kan vara nollhandtaget. |
| `direct` | [`handle:entity`](README.md#handles) | Det som träffade den, eller 0. Kan vara nollhandtaget. |

Returnerar 1 för ja och 0 för nej.

## live_entity_ride

Låter en entitet rida en annan, som `startRiding` gör. False när den inte gjorde det, även när en annan plugin skyddar någon av dem. Att kliva av går även där.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 345 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_ride(uint64_t ctx, uint64_t entity, uint64_t vehicle, uint32_t force);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, även en spelares. |
| `vehicle` | [`handle:entity`](README.md#handles) | Det som den ska rida, eller 0 för att kliva av. Kan vara nollhandtaget. |
| `force` | `bool` | Om den får även när den inte kunde av sig själv. |

Returnerar 1 för ja och 0 för nej.

## live_entity_riders

Entiteterna som rider en entitet, i sin ordning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 346 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_riders(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |

Resultat: `bytes`. Deras handtag, vart och ett en little-endian `u64`.

## live_entity_stack

Det som en entitet håller eller bär, eller stacken den är eller visar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 347 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_stack(uint64_t ctx, uint64_t entity, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `slot` | [`enum:LiveSlot`](types.md#liveslot) | Var den finns. |

Resultat: `bytes`. Stacken, eller ingenting.

## live_entity_stack_set

Sätter det som en entitet håller eller bär, eller stacken den är eller visar. De som ser den får det direkt.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 348 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_stack_set(uint64_t ctx, uint64_t entity, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `slot` | [`enum:LiveSlot`](types.md#liveslot) | Var den finns. |
| `stack` | `bytes` | Stacken, eller ingenting. |

Returnerar 0 vid framgång.

## live_watchers

Spelarna som ser en entitet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 349 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_watchers(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. En spelare ser sig själv. |

Resultat: `bytes`. Deras handtag, vart och ett en little-endian `u64`.

## live_chunk_watchers

Spelarna som ser en chunk.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 350 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_chunk_watchers(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `chunk_x` | `i32` | Chunkens X. |
| `chunk_z` | `i32` | Chunkens Z. |

Resultat: `bytes`. Deras handtag, vart och ett en little-endian `u64`.

## live_player

En spelare som den är nu.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 351 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_player(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |

Resultat: [`layout:LivePlayer`](types.md#liveplayer). Spelaren.

## live_player_stack

En stack i en spelares inventarium.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 352 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_player_stack(uint64_t ctx, uint64_t player, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `slot` | `u32` | Platsen: 0 till 35 inventariet med snabbfältet först, 36 till 39 fötter, ben, bröst och huvud, 40 andra handen. |

Resultat: `bytes`. Stacken, eller ingenting.

## live_player_stack_set

Sätter en stack i en spelares inventarium.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 353 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_player_stack_set(uint64_t ctx, uint64_t player, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `slot` | `u32` | Platsen, som i `live_player_stack`. |
| `stack` | `bytes` | Stacken, eller ingenting. |

Returnerar 0 vid framgång.

## live_player_give

Lägger en stack i en spelares inventarium, `Inventory.add`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 354 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_player_give(uint64_t ctx, uint64_t player, const uint8_t* stack_ptr, size_t stack_len, uint32_t drop, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `stack` | `bytes` | Stacken. |
| `drop` | `bool` | Om det som inte får plats släpps vid spelarens fötter. |

Resultat: `bytes`. Det som inte fick plats och inte släpptes, en stack, eller ingenting.

## live_player_cooldown

Läser och sätter hur länge en spelare inte kan använda ett föremål.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 355 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_player_cooldown(uint64_t ctx, uint64_t player, uint32_t item, int32_t ticks);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `item` | `u32` | Föremålets id vid körning. |
| `ticks` | `i32` | Hur många tickar från nu, eller -1 för att lämna det som det är. `bad_argument` om slutet ligger utanför klockans intervall. |

Returnerar antalet. Tickarna som återstod före anropet.

## live_player_grant

Ger en spelare ett kriterium i ett framsteg.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 356 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_player_grant(uint64_t ctx, uint64_t player, const uint8_t* advancement_ptr, size_t advancement_len, const uint8_t* criterion_ptr, size_t criterion_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `advancement` | `str` | Framstegets id. |
| `criterion` | `str` | Kriteriet, eller ingenting för alla. |

Returnerar 1 för ja och 0 för nej.

## live_player_stat_add

Lägger till i en spelares statistik.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 357 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_player_stat_add(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len, int32_t amount);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `kind` | `str` | Statistikens typ, till exempel `minecraft:used`. |
| `name` | `str` | Vad den räknar, till exempel `minecraft:stick`. |
| `amount` | `i32` | Hur mycket som läggs till. |

Returnerar 0 vid framgång.

## live_player_using

Låter en spelare börja eller sluta använda det som handen håller, så länge föremålet används, eller tills pluginen stoppar det när föremålet inte har någon egen tid.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 358 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_player_using(uint64_t ctx, uint64_t player, uint32_t hand, uint32_t on);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `hand` | `u32` | 0 för huvudhanden, 1 för andra handen. |
| `on` | `bool` | Om spelaren börjar. |

Returnerar 0 vid framgång.

## live_menu_open

Öppnar en meny från pluginen för en spelare och stänger den som spelaren har öppen. `unsupported` när en titel ges och klienten inte känner till menytypen. Det som spelaren gör i den kommer som liveanropen `menu_click`, `menu_button` och `menu_close`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 359 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_menu_open(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `menu` | [`handle:registry_entry`](README.md#handles) | Menytypen. |
| `title` | `bytes` | Titeln, en binär textkomponent som NBT utan namn. Ingenting för att inte skicka något paket, för en plugin som skickar sitt eget. |

Returnerar antalet. Fönstrets nummer.

## live_menu_slots

Anger allt som finns i pluginens meny som en spelare har öppen. Klienten får det som den inte har.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 360 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_menu_slots(uint64_t ctx, uint64_t player, const uint8_t* stacks_ptr, size_t stacks_len, const uint8_t* carried_ptr, size_t carried_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `stacks` | `bytes` | Varje plats stack, med längden före som en little-endian `u32`. |
| `carried` | `bytes` | Stacken på markören, eller ingenting. |

Returnerar 0 vid framgång.

## live_menu_slot

Skickar en stack i pluginens meny som en spelare har öppen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 361 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_menu_slot(uint64_t ctx, uint64_t player, int32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `slot` | `i32` | Platsen, eller -1 för markören. |
| `stack` | `bytes` | Stacken, eller ingenting. |

Returnerar 0 vid framgång.

## live_menu_number

Skickar ett av talen i pluginens meny som en spelare har öppen, `ContainerData`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 362 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_menu_number(uint64_t ctx, uint64_t player, uint32_t index, int32_t value);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `index` | `u32` | Vilket. |
| `value` | `i32` | Talet, -32768 till 32767. |

Returnerar 0 vid framgång.

## live_menu_close

Stänger pluginens meny som en spelare har öppen, utan liveanropet `menu_close`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 363 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_menu_close(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |

Returnerar 0 vid framgång.

## live_container

Behållaren i blocket på en position, till exempel en kista, med båda halvorna av en dubbel. Ger `not_found` när det inte finns någon. Gäller även ett block från en annan plugin vars definition har `container` och `container_shared`: den pluginens instans svarar, precis som den svarar en hopper. Ger antalet platser. Ger `not_found` för en av pluginens egna behållare, och för en annan plugins medan den här själv svarar på ett sådant anrop. Att nå en annan plugins behållare finns från plugin-API 1.64; en anropare som stöder äldre servrar bör först kontrollera att `abi_version()` är minst `0x10040` (1.64). Det här och de andra anropen för behållare ger `budget_exceeded` när tiden i ticken för andra plugins är slut, så att den andra inte tillfrågades, och `service_failed` när den tillfrågades och misslyckades. En plugin med en `api_version` under 1.138 får `not_found` för båda.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 364 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_container(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Returnerar antalet. Hur många platser det har.

## live_container_read

Det som finns i en behållares platser.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 365 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_container_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Resultat: `bytes`. För varje plats med en stack: dess nummer och stackens längd som little-endian `u32`, sedan stacken.

## live_container_set

Sätter en plats i en behållare och meddelar det som bevakar den. `conflict` när en annan plugin skyddar den, eller någon av halvorna av en dubbelkista. Ger `service_failed` när pluginen som äger behållaren inte kunde ta emot stacken, men den kan redan ha lagrat den innan den misslyckades.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 366 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_container_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `slot` | `u32` | Platsen. |
| `stack` | `bytes` | Stacken, eller ingenting. |

Returnerar 0 vid framgång.

## live_container_side

Platserna i en behållare som kan nås från en sida.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 367 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_container_side(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | Sidan: 0 ned, 1 upp, 2 norr, 3 söder, 4 väster, 5 öster. |

Resultat: `bytes`. Varje plats nummer, som en little-endian `u32`.

## live_container_may

Om en stack får läggas i en plats i en behållare, eller tas ur den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 368 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_container_may(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len, uint32_t side, uint32_t take);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `slot` | `u32` | Platsen. |
| `stack` | `bytes` | Stacken. |
| `side` | `u32` | Sidan den går genom, eller 6 för ingen. |
| `take` | `bool` | Om den tas. |

Returnerar 1 för ja och 0 för nej.

## live_tag

Det som finns i en tagg.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 369 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_tag(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `registry` | `str` | Registret, till exempel `minecraft:item`. |
| `tag` | `str` | Taggens id, utan `#`. |

Resultat: `bytes`. Varje posts id vid körning, som en little-endian `u32`, i taggens ordning.

## live_resources

Datapaketens filer i en mapp och mapparna under den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 370 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_resources(uint64_t ctx, const uint8_t* folder_ptr, size_t folder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `folder` | `str` | Mappen i varje namnrymd, till exempel `recipe` eller `recipe/crafting`. |

Resultat: `bytes`. Varje fils id med dess mapp och filändelse, till exempel `create:recipe/crafting/shaft.json`, vart och ett avslutat med en nollbyte, sorterade.

## live_resource

En fil från datapaketen, så som det högsta paketet som har den ger den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 371 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_resource(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `id` | `str` | Filen, så som `live_resources` anger den. |

Resultat: `bytes`. Det som finns i den.

## live_item

Ett föremåls standardkomponenter.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 372 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_item(uint64_t ctx, uint32_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `item` | `u32` | Föremålets id vid körning. |

Resultat: `bytes`. Ett binärt NBT-compound utan namn med varje komponent efter id, så som datapaket skriver dem.

## live_burn_time

Hur länge ett föremål brinner som bränsle i en ugn, 0 när det inte gör det.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 373 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_burn_time(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `stack` | `bytes` | Stacken. |

Returnerar antalet. Tickarna.

## live_act

Gör det som en spelare skulle göra med en stack i handen, utan en spelare: använder den, eller bryter ett block eller slår en entitet med den. Av andra pluginers hanterare tillfrågas bara de för `entity_damage` och `entity_heal`, och det som deras skydd håller pluginer borta från blir som det är: svaret är då 0 och stacken som den var. Ingen statistik och inga framsteg kommer av det, det som dödas ger ingen erfarenhet, och den står inte i vägen för ett block som den placerar. En plugins block som används eller bryts får inget `use`, `before_break` eller `break`. En användning som tar tid, som att äta eller spänna en båge, bara börjar: svaret är 1 och stacken som den var. Det som ett brutet block eller en dödad mobb släpper ligger i världen, och `living_drops` kommer efter anropet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 374 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_act(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `act` | [`layout:LiveAct`](types.md#liveact) | Vad som görs, var och av vem. |
| `stack` | `bytes` | Stacken i huvudhanden, eller ingenting. |

Resultat: `bytes`. Det som kom av det: 1 som en little-endian `u32` när det gjorde något, annars 0, stacken i handen efteråt med längden före på samma sätt, och likadant varje stack som skulle ha hamnat i spelarens inventarium.

## live_stack_encode

En stack så som spelets paket skriver den, `ItemStack.OPTIONAL_STREAM_CODEC`, för en payload som innehåller en.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 375 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_stack_encode(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `stack` | `bytes` | Stacken. |

Resultat: `bytes`. Stackens byte i ett paket.

## live_stack_decode

Läser en stack så som spelets paket skriver den. `bad_argument` när byten inte börjar med en.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 376 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_stack_decode(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `data` | `bytes` | Byten, som får fortsätta efter stacken. |

Resultat: `bytes`. Hur många byte stacken tog som en little-endian `u32`, sedan stacken.

## live_stack_json

Läser en stack från JSON så som datapaket skriver den, till exempel ett recepts resultat: `id`, `count` och `components`. `bad_argument` när den inte går att läsa.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 377 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_stack_json(uint64_t ctx, const uint8_t* json_ptr, size_t json_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `json` | `str` | JSON-texten. |

Resultat: `bytes`. Stacken.

## live_may_build

Om en spelare får ändra blocket på en position i världen spelaren är i, `mayInteract`: den är utanför spawnskyddet eller spelaren är operatör, den är innanför världsgränsen, och ingen plugins `world_guards_set` hindrar spelaren från att bygga eller bryta där. Spelläget räknas inte: `live_may_use` är till för det.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 378 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_may_build(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Returnerar 1 för ja och 0 för nej.

## live_craft

Hittar det som ett tillverkningsrutnät ger, även med spelets specialrecept: fyrverkerier, färgning, reparationer och liknande. `not_found` när det inte ger något.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 379 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_craft(uint64_t ctx, uint64_t world, uint32_t width, uint32_t height, const uint8_t* grid_ptr, size_t grid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen vars kartor ett kartrecept läser. |
| `width` | `u32` | Hur brett rutnätet är, 1 till 16. |
| `height` | `u32` | Hur högt det är, 1 till 16. |
| `grid` | `bytes` | Dess stackar rad för rad, var och en med längden före som en little-endian `u32`. |

Resultat: `bytes`. Receptets id med längden före som en little-endian `u32`, sedan på samma sätt det som det ger, sedan det som en tillverkning lämnar i var och en av rutnätets platser i stället för föremålet den tog, ingenting när det bara är förbrukat.

## live_player_stacks

Alla stackar i en spelares inventarium.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 380 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_player_stacks(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |

Resultat: `bytes`. Stackarna i platserna 0 till 40, så som `live_player_stack` numrerar dem, var och en med längden före som en little-endian `u32`.

## live_block_shape

Vad ett blocktillstånd skulle bli på en position när blocket på en av dess sidor ändrar form, `updateShape`. Ingenting sätts, men tillståndet kan schemalägga en tick där som det annars skulle göra.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 381 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_block_shape(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint32_t side);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `state` | `u32` | Blocktillståndet. |
| `side` | `u32` | Sidan där blocket bredvid finns: 0 ned, 1 upp, 2 norr, 3 söder, 4 väster, 5 öster. |

Returnerar antalet. Blocktillståndet det blir.

## live_block_entity_client

Det som klienter får av vilken blockentitet som helst, `getUpdateTag`, med dess `id`. `not_found` när det inte finns någon.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 382 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_block_entity_client(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Resultat: `bytes`. Ett NBT-compound utan namn.

## live_portal_exit

Vart ett netherportalblock leder något som går in i det. Servern laddar chunkar för det och skapar portalen på andra sidan när det inte finns någon, vilket den inte kan göra under ett anrop: det första anropet svarar `conflict` och får det uppslaget när ticken slutar, före `tick_end`, och samma anrop svarar på det i 100 tickar efter det. `not_found` när det inte leder någonstans.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 383 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_portal_exit(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen portalen är i. |
| `x` | `i32` | Portalblockets X. |
| `y` | `i32` | Blockets Y. |
| `z` | `i32` | Blockets Z. |
| `side` | `u32` | Åt vilket håll det som går in tittar: 2 norr, 3 söder, 4 väster, 5 öster. |

Resultat: [`layout:LivePortalExit`](types.md#liveportalexit). Var det kommer ut.

## live_entity_effect

Ger en levande entitet en effekt direkt, även en spelare, `addEffect`, eller tar bort en eller alla, `removeEffect` och `removeAllEffects`. Svaret är om det ändrade dess effekter.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 384 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_effect(uint64_t ctx, uint64_t entity, const uint8_t* effect_ptr, size_t effect_len, int32_t ticks, int32_t amplifier, uint32_t flags);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `effect` | `str` | Effektens id, eller ingenting för alla när `ticks` är 0. |
| `ticks` | `i32` | Hur länge den varar, -1 för alltid, eller 0 för att ta bort den. |
| `amplifier` | `i32` | Nivån minus ett, 0 till 255. |
| `flags` | `u32` | Bitar: 1 omgivande, som från en beacon, 2 partiklar, 4 en ikon. |

Returnerar 1 för ja och 0 för nej.

## live_fluid_tick

Schemalägger en tick för vätskan som finns på en position, eller tar bort vätsketickarna som väntar där. Ingenting händer när det inte finns någon vätska att ticka. `conflict` där en annan plugin skyddar den, om inte blocket där är pluginens eget.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 385 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_fluid_tick(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, int32_t delay);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `delay` | `i32` | Om hur många tickar, eller -1 för att ta bort dem som väntar. |

Returnerar 0 vid framgång.

## live_scores

Poängen i ett mål på poängtavlan. `not_found` när det inte finns något sådant mål.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 386 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_scores(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `objective` | `str` | Målets namn. |

Resultat: `bytes`. Dess titel som en textkomponent i NBT utan namn med längden före som en little-endian `u32`, sedan för varje poäng vems den är, en spelares namn eller en entitets UUID, med längden före på samma sätt, och poängen som en little-endian `i32`.

## live_objective_add

Lägger till ett mål på poängtavlan: false när det finns ett med det namnet, som förblir som det är. `not_found` för ett okänt kriterium.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 387 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_objective_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* criterion_ptr, size_t criterion_len, const uint8_t* title_ptr, size_t title_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Dess namn. |
| `criterion` | `str` | Vad det räknar, `dummy` för det som bara sätts. |
| `title` | `bytes` | Dess titel, en textkomponent som NBT utan namn, eller ingenting för att använda namnet. |

Returnerar 1 för ja och 0 för nej.

## live_score_set

Sätter en poäng. `not_found` när det inte finns något sådant mål, `conflict` för ett vars kriterium spelet räknar självt, som `health`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 388 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_score_set(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len, int32_t value);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `objective` | `str` | Målets namn. |
| `holder` | `str` | Vems poäng det är: en spelares namn, eller vilken annan text som helst. |
| `value` | `i32` | Poängen. |

Returnerar 0 vid framgång.

## live_player_stat_value

Läser en spelares statistik, 0 för en som aldrig har räknats. `not_found` för en okänd.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 389 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_player_stat_value(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `kind` | `str` | Statistikens typ, till exempel `minecraft:custom` eller `minecraft:used`. |
| `name` | `str` | Vad den räknar. |

Returnerar antalet. Hur mycket den har räknat.

## live_text_resolve

Sätter in det som poäng, väljare och NBT i en textkomponent står för, `ComponentUtils.resolve`, som ett kommandoblock på en position skulle göra. `bad_argument` när någon av dem inte går att läsa.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 390 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_text_resolve(uint64_t ctx, uint64_t world, const uint8_t* text_ptr, size_t text_len, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `text` | `bytes` | Texten, en textkomponent som NBT utan namn. |
| `x` | `i32` | X för blocket den är till för. |
| `y` | `i32` | Blockets Y. |
| `z` | `i32` | Blockets Z. |

Resultat: `bytes`. Texten, en textkomponent som NBT utan namn.

## live_entity_level

Tar en entitet till en position i en annan värld, `teleportTo`, även en spelare, av det som den rider och med allt som rider den. Den kan inte använda en portal på ett tag efteråt, `setPortalCooldown`. `not_found` när chunken där inte är färdigladdad, och `conflict` när en plugin nekar en spelares teleport eller entiteten redan är i den världen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 391 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_level(uint64_t ctx, uint64_t entity, uint64_t world, const uint8_t* at_ptr, size_t at_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | Den andra världen. |
| `at` | [`layout:Location`](types.md#location) | Var. Dess `world` läses inte. |

Resultat: [`handle:entity`](README.md#handles). Entiteten där. Använd inte handtaget den hade längre: det är ogiltigt utom när det är en spelares.

## live_entity_box

Sätter lådan för en entitet av pluginens typ, `setBoundingBox`. Den följer med entiteten och behåller sitt läge i förhållande till dess position tills den sätts igen. Det som letar efter entiteter i en låda hittar den bara när dess position är inom 2 block från de 16 block stora sektioner som lådan rör vid, som i vanilla. Sparas inte.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 392 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_box(uint64_t ctx, uint64_t entity, const uint8_t* box_ptr, size_t box_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `box` | [`layout:Aabb`](types.md#aabb) | Lådan, i världen, över högst 33 554 432 block. |

Returnerar 0 vid framgång.

## live_entity_seat

Sätter var en ryttares fötter är på en entitet av pluginens typ, i stället för dess säte. En som redan rider den är där direkt, och varje tick från och med då, tills det sätts igen eller ryttaren är av. Sätt det före `live_entity_ride` för en som är på väg att rida den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 393 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_seat(uint64_t ctx, uint64_t vehicle, uint64_t rider, const uint8_t* offset_ptr, size_t offset_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `vehicle` | [`handle:entity`](README.md#handles) | Det som den rider, eller är på väg att rida. |
| `rider` | [`handle:entity`](README.md#handles) | Ryttaren, även en spelares. |
| `offset` | [`layout:Vec3`](types.md#vec3) | Från fordonets position till ryttarens fötter, inte vridet med fordonet och utan avdrag för hur ryttaren hålls. |

Returnerar 0 vid framgång.

## live_entity_held

Hur högt över fötterna en entitet hålls av det som den rider, `getVehicleAttachmentPoint`, vriden som den är: ett säte minus det här är där dess fötter är.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 394 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_held(uint64_t ctx, uint64_t rider, uint64_t vehicle, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `rider` | [`handle:entity`](README.md#handles) | Ryttaren, även en spelares. |
| `vehicle` | [`handle:entity`](README.md#handles) | Det som den rider, eller ska rida. |

Resultat: [`layout:Vec3`](types.md#vec3). Hur långt.

## live_entity_spawn_data

Det som klienter som känner till typen får i stället för `add_entity` när de börjar se en entitet av pluginens typ: en egen payload vars innehåll är det i `add_entity`, entitetens id först, och sedan den payload som ges här. Sparas inte. Spelare nära en entitet som `live_entity_spawn` lägger till får dess paket när liveanropet slutar, före payloads som det anropet skickar, så sätt det här direkt efter. Ingenting skickas till dem som redan ser den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 395 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_spawn_data(uint64_t ctx, uint64_t entity, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len, uint32_t when_seen);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `channel` | `str` | Den egna payload-kanalen, eller ingenting för `add_entity` igen. |
| `payload` | `bytes` | Det som följer efter innehållet i `add_entity`. |
| `when_seen` | `bool` | Om liveanropet `entity_seen` tillfrågas om payloaden varje gång en spelare börjar se den. Den som ges här är då bara för dem som gör det innan det här liveanropet slutar, och kan vara tom. |

Returnerar 0 vid framgång.

## live_entity_numbered

Entiteten med ett nätverks-id i en värld, även en spelares, `Level.getEntity`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 396 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_numbered(uint64_t ctx, uint64_t world, int32_t id, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `id` | `i32` | Nätverks-id:t. |

Resultat: [`handle:entity`](README.md#handles). Entiteten.

## live_entity_extra

Ger en entitet som inte är pluginens ett synkat värde efter dem som dess klass har i vanilla, som `defineId` i en mod gör, eller sätter det igen. Det skickas i ett eget paket när ticken slutar, om värdet ändrades, till dem som ser entiteten, även spelaren det gäller, och till dem som börjar se den senare. Bara klienter som har pluginens entitetstyper, föremål eller block får det. Det sparas inte, och en entitet som tar sig till en annan värld är en ny.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 397 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_extra(uint64_t ctx, uint64_t entity, uint32_t place, uint32_t serializer, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, även en spelares. |
| `place` | `u32` | Vilket: 0 är det första efter det sista som dess klass har i vanilla. |
| `serializer` | `u32` | Nätverks-id för dess serialiserare, så som klienter numrerar dem. |
| `value` | `bytes` | Värdet så som dess serialiserare skriver det, eller ingenting för att inte skicka det mer. De som har fått ett behåller det. |

Returnerar 0 vid framgång.

## live_entity_watch

Ber om fler liveanrop om vanillas entiteter av en typ: en mobbs, en minecarts eller en båts, eller om föremål. Det gäller tills instansen slutar. `entity_load` kommer också för dem som redan finns där, när det här anropet slutar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 398 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_watch(uint64_t ctx, uint64_t kind, uint32_t what);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | Entitetstypen, en av vanillas. |
| `what` | `u32` | Bitar från `LiveWatch`, eller 0 för inga. |

Returnerar 0 vid framgång.

## live_block_projectile

Låter ett vanilla-block göra det som det gör när en projektil träffar det, `onProjectileHit`, som att en klocka ringer och en chorus flower går sönder. Svaret är om blocket är ett som gör något av en projektil. Hur snabb projektilen är, om den brinner och vilken typ den är läses från den. Ingen plugin får veta det, varken med `projectile_hit` eller med ett återanrop.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 399 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_block_projectile(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, const uint8_t* at_ptr, size_t at_len, uint64_t projectile, uint64_t owner);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | Blockets X. |
| `y` | `i32` | Blockets Y. |
| `z` | `i32` | Blockets Z. |
| `side` | `u32` | Sidan den träffade: 0 ned, 1 upp, 2 norr, 3 söder, 4 väster, 5 öster. |
| `at` | [`layout:Vec3`](types.md#vec3) | Var den träffade. |
| `projectile` | [`handle:entity`](README.md#handles) | Projektilen, i den världen. |
| `owner` | [`handle:entity`](README.md#handles) | Vems den är, `getOwner`, eller 0. Kan vara nollhandtaget. |

Returnerar 1 för ja och 0 för nej.

## live_entity_attacked

Gör det som följer när en levande entitet skadar en annan, utöver skadan: anfallaren är den som senast skadade den, `setLastHurtMob`, så dess tama vargar går på den, och det som offret bär och det som anfallaren håller gör det som deras förtrollningar gör då, `EnchantmentHelper.doPostAttackEffects`, som att thorns skadar tillbaka. Anropa den efter `live_entity_hurt` när den svarade 1.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 400 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_attacked(uint64_t ctx, uint64_t victim, uint64_t attacker, uint64_t direct, const uint8_t* damage_ptr, size_t damage_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `victim` | [`handle:entity`](README.md#handles) | Det som skadades. |
| `attacker` | [`handle:entity`](README.md#handles) | Vem som ligger bakom, eller 0. Kan vara nollhandtaget. |
| `direct` | [`handle:entity`](README.md#handles) | Det som gjorde skadan, till exempel en projektil, i offrets värld, eller 0 när det är anfallaren. Kan vara nollhandtaget. |
| `damage` | `str` | Skadetypens id. |

Returnerar 0 vid framgång.

## live_entity_event

Skickar en entitets händelse till dem som ser den, även spelaren den gäller, `broadcastEntityEvent`: 46 för en teleports partiklar, till exempel. Bara klienter gör något av den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 401 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_event(uint64_t ctx, uint64_t entity, uint32_t event);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `event` | `u32` | Händelsens nummer, 0 till 127. |

Returnerar 0 vid framgång.

## live_tree

Vad en planta skulle växa till där, utan att den växer: dess träd växer i en egen värld, med blocket under plantan (jord för alla i `#minecraft:dirt`) överallt under den, de av samma slag bland de 8 omkring den bredvid, och luft i övrigt, med världens slump, som går vidare som om det hade växt. Podzol sätts ingenstans. Det första anropet i en värld tar längre tid, eftersom det skapar det som träd växer med.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 402 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_tree(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | Plantans X. |
| `y` | `i32` | Blockets Y. |
| `z` | `i32` | Blockets Z. |
| `state` | `u32` | Blocktillståndets id vid körning. |

Resultat: `bytes`. Varje block som trädet satte, som det blev till slut: dess X, Y och Z från plantan, vart och ett en little-endian `i32`, och dess tillstånd, en little-endian `u32`. Luft där plantorna det växte från stod. Ingenting när inget växte.

## live_entity_through

Släpper en entitet genom ett block, som den då inte kolliderar med. Det är ett block i taget, och det sparas inte.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 403 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_through(uint64_t ctx, uint64_t entity, int32_t x, int32_t y, int32_t z, uint32_t on);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, även en spelares. |
| `x` | `i32` | Blockets X. |
| `y` | `i32` | Blockets Y. |
| `z` | `i32` | Blockets Z. |
| `on` | `bool` | False för inget block, var det förra än var. |

Returnerar 0 vid framgång.

## live_dispense

Släpper ut ett föremål ur en stack som en dispenser där skulle göra, enligt föremålets `minecraft:dispense_behavior`, utan en dispenser: med dess ljud och rök. `not_found` när chunkarna omkring inte är laddade, och `conflict` när en annan plugin skyddar platsen framför. En plugin tillfrågas inte om sina egna föremål.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 404 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_dispense(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | Dispenserns X. |
| `y` | `i32` | Blockets Y. |
| `z` | `i32` | Blockets Z. |
| `state` | `u32` | Blocktillståndets id vid körning, vars `facing` säger vilken väg. |
| `stack` | `bytes` | Stacken. |

Resultat: `bytes`. Stacken efteråt: ett föremål mindre, sliten, det som den har blivit, eller som den var när inget kom av det. Det som den lämnar därutöver, till exempel en tom hink från en stack med flera, kastas ut framför.

## live_entity_block_effects

Låter block verka på en av pluginens egna entiteter, `applyEffectsFromBlocks`, från där den var i början av sin senaste tick till där den är: portaler, spindelnät, bubbelpelare, pudersnö, honung, tryckplattor, snubbeltrådar, eld och vatten, och pluginernas `inside` och `step_on`. För en som pluginen flyttar, en gång per tick efter flytten. En portal tar den igenom vid dess nästa tick. En utan fysik möts inte av något av dem.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 405 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_block_effects(uint64_t ctx, uint64_t entity, uint32_t alive, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `alive` | `bool` | Om den räknas som en levande entitet, vilket tryckplattor av sten, bärbuskar, lägereldar och magmablock verkar på. |

Resultat: `bytes`. Det som skulle skada den, i ordning: vart och ett en skadetyps id vid körning, en little-endian `u32`, och hur mycket, en little-endian `f32`. Den skadas inte av dem, och dess `fire_ticks` sätts och släcks men räknas inte ned: båda är pluginens sak att göra.

## live_may_build_as

`live_may_build` för någon som inte behöver vara på servern, efter UUID: om de är operatör eller positionen är utanför spawnskyddet, och innanför världsgränsen och världens höjd, där ingen plugins `world_guards_set` hindrar dem från att bygga eller bryta.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 406 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_may_build_as(uint64_t ctx, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, int32_t x, int32_t y, int32_t z);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Deras UUID. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Returnerar 1 för ja och 0 för nej.

## live_block_boxes

Ger ett av pluginens block egna lådor där det står, i stället för tillståndets `collision` och `outline`: det som rör sig stoppas av dem, projektiler träffar dem, och linjer som följer konturer, även från `live_clip`, möter dem. När tillståndet har en tom `collision` är de bara dess `outline`, och ingenting som rör sig stoppas av dem, inte heller projektiler. För ett block vars definition har `own_shape`, annars `unsupported`. De försvinner med blocket, blockentiteten eller chunken, och sparas inte och skickas inte till klienter. Sätt dem när blockentiteten laddas och när det som avgör dem ändras. Det som står på eller hänger från blocket går fortfarande efter dess `support`. `not_found` när chunken inte är laddad.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 407 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_block_boxes(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* boxes_ptr, size_t boxes_len, uint32_t set);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `boxes` | `bytes` | Upp till 64 lådor, var och en `x0`, `y0`, `z0`, `x1`, `y1`, `z1` som little-endian `f32` i sextondelar av ett block, från -16 till 32. Inga för ett block som ingenting möter. |
| `set` | `bool` | False för att återgå till tillståndets form, utan lådor. |

Returnerar 0 vid framgång.

## live_may_use

Om en spelares spelläge låter spelaren använda en stack på ett block eller bryta blocket med den, `mayUseItemAt` och `blockActionRestricted`: alltid när spelaren får bygga, och annars, i äventyrsläge, när stackens `can_place_on` eller `can_break` har blocket. En åskådare bryter ingenting. Spawnskyddet och världsgränsen hör till `live_may_build`. `not_found` när chunken inte är laddad.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 408 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_may_use(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z, const uint8_t* stack_ptr, size_t stack_len, uint32_t breaks);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `x` | `i32` | X för själva blocket, inte för platsen bredvid det. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `stack` | `bytes` | Stacken, eller ingenting för en tom hand. |
| `breaks` | `bool` | Om det är för att bryta blocket, annars för att använda stacken på det. |

Returnerar 1 för ja och 0 för nej.

## live_entity_swing

Svingar en spelares, en mobbs eller ett rustningsställs arm för dem som ser dem, `swing` med `SwingAnimation.DEFAULT`. Som i vanilla skickas ingenting medan en tidigare sving är i sin första hälft, och inte heller för en spelare vars föremål i den handen har `swings` false. Spelarens attackstyrka förblir som den är. `bad_argument` för det som inte är levande.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 409 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_swing(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t to_self);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Vems arm. |
| `hand` | `u32` | Handen: 0 huvudhanden, 1 andra handen. |
| `to_self` | `bool` | Om spelarens egen klient också får veta det, för en sving som den inte började själv. Läses inte för andra. |

Returnerar 0 vid framgång.

## live_map

Det som en karta har. `not_found` för en utan data.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 410 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_map(uint64_t ctx, int32_t map, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `map` | `i32` | Dess id, `minecraft:map_id` på en stack. |

Resultat: [`layout:LiveMap`](types.md#livemap). Kartan.

## live_map_mark

Sätter ett märke på en karta, eller ändrar det som pluginen har med den nyckeln. Svaret är om det visas, som det gör inom 63 pixlar från kartans mitt. Ett som ligger längre ut behålls också. Det sparas med kartan, även så länge pluginen är borta, och visas medan pluginen är laddad. En kopia som ett kartbord låser har det också, men inte en som det zoomar ut. En klient utan posten för pluginens typ får det inte. `not_found` för en karta utan data.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 411 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_map_mark(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len, uint64_t kind, double x, double z, const uint8_t* label_ptr, size_t label_len, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `map` | `i32` | Kartans id. |
| `key` | `str` | Märkets nyckel, 1 till 256 byte. Andra pluginers nycklar är åtskilda. |
| `kind` | [`handle:registry_entry`](README.md#handles) | Hur det ser ut, en post i `map_decoration_type`, pluginens eller vanillas. |
| `x` | `f64` | X i världen. |
| `z` | `f64` | Z i världen. |
| `label` | `bytes` | Namnet under det, en textkomponent som NBT utan namn, eller ingenting. |
| `data` | `bytes` | Upp till 32 768 byte av pluginens egna data, som `map_mark_check` och `live_map_mark_data` ger tillbaka. |

Returnerar 1 för ja och 0 för nej.

## live_map_unmark

Tar bort ett av pluginens märken från en karta. Svaret är om det fanns ett med den nyckeln. `not_found` för en karta utan data.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 412 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_map_unmark(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `map` | `i32` | Kartans id. |
| `key` | `str` | Märkets nyckel. |

Returnerar 1 för ja och 0 för nej.

## live_map_mark_data

Pluginens egna byte för ett av sina märken. `not_found` när kartan inte har något sådant märke, eller inga data.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 413 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_map_mark_data(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `map` | `i32` | Kartans id. |
| `key` | `str` | Märkets nyckel. |

Resultat: `bytes`. Det som `live_map_mark` fick senast.

## live_data_fix

Uppdaterar ett värde från en äldre version av spelet till den här, som servern gör med sina egna sparade världar. `kind` är `structure` för en hel strukturmall, `DataFixTypes.STRUCTURE`, `text_component` för en text, `block_state` för ett blocktillstånd, `Name` och `Properties`, eller `item_stack` för en stack med det som finns i den. Ett värde som är lika nytt som den här versionen kommer tillbaka som det var, och det gör också det som bara en mod känner till. `not_found` för ett annat slag, `bad_layout` när byten inte är NBT och `bad_argument` när värdet inte kan läsas som sitt slag.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 418 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_data_fix(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* nbt_ptr, size_t nbt_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `kind` | `str` | `structure`, `text_component`, `block_state` eller `item_stack`. |
| `nbt` | `bytes` | Värdet, NBT utan namn. |
| `version` | `i32` | Dataversionen det sparades med, `DataVersion`. |

Resultat: `bytes`. Värdet så som den här versionen har det, NBT utan namn.

## live_block_placed

Gör det som blocket på en position gör när det har placerats, `Block.setPlacedBy` utan någon som placerade det: en sängs och en dörrs andra halva, withern från ett färdigt mönster, en snubbeltråds linje, ett kommandoblocks ström. Anropa den efter `live_block_set`. Ett block som inte har något att göra då gör ingenting. `conflict` när en annan plugin skyddar positionen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 419 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_block_placed(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `stack` | `bytes` | Stacken det placeras från, eller ingenting. |

Returnerar 0 vid framgång.

## live_guarded

Om det som andra pluginer skyddar med `world_guards_set` hindrar den här pluginen från att ändra en position: blocket, det som det innehåller och entiteterna i det, vilket `live_block_set`, `live_container_set`, `live_entity_remove` och liknande nekas där. En plugin som flyttar något med två anrop frågar först, annars ger den ifrån sig det som den inte kunde ta. Halvan av en dubbelkista räknas som skyddad när någon av halvorna är det. Pluginens egna skydd räknas inte. Sina egna entiteter, och det som dess egna block innehåller, kan den ändra även där detta ger 2. Chunken behöver inte vara laddad.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 421 | 1.22 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_guarded(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Resultat: `u32`. 0 när inget skydd hindrar pluginen från att ändra något i världen, så att den inte behöver fråga om andra positioner före sitt nästa anrop; 1 när något gör det, men inte här; 2 när något gör det här.

## live_chunk_pause

Pausar en chunk, eller låter den fortsätta, från början av världens nästa tick. En pausad chunk är fortfarande inläst, och spelare kan se den, gå i den och ändra den. Men dess entiteter, blockentiteter, schemalagda tickar och slumpmässiga tickar står stilla, som bortom simuleringsavståndet. Inget i den förutom spelare knuffas, varken av det som stöter i det eller av explosioner. Det som rider på eller åker i något fortsätter eller står stilla med det som bär det, men spelare fortsätter alltid och kan kliva av. Inga mobbar dyker upp där, varken naturligt eller som patruller, phantoms, katter, belägringar eller vandrande handlare. Mobbarna som finns där despawnar inte, men räknas fortfarande mot mobbtaken. När den fortsätter har dess schemalagda tickar och trattarnas nedkylning lika lång tid kvar som förut, även om den sparades eller laddades ur under tiden, och en tick som schemalades under pausen väntar hela sin fördröjning. Det fungerar även för en chunk som inte är inläst än. En plugin kan ha upp till 65 536 chunkar i varje värld pausade, inlästa eller inte, och en till ger `budget_exceeded`. En chunk fortsätter när ingen plugin har den pausad. Skydd från `world_guards_set` hindrar inte en paus. Pauser sparas inte. De finns kvar när ett anrop från pluginen misslyckas och när den laddas om, så låt det som den nya versionen kanske inte vill ha pausat fortsätta vid `stop`. De upphör när pluginen inaktiveras eller tas bort.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 449 | 1.63 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_chunk_pause(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint32_t on);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `chunk_x` | `i32` | Chunkens X. |
| `chunk_z` | `i32` | Chunkens Z. |
| `on` | `bool` | `true` för att pausa den, `false` för att låta den fortsätta. |

Returnerar 0 vid framgång.

## live_storage_read

Läser andra plugins resurslager på en position genom en sida, så som Fabrics Transfer API läser en `Storage<T>`. Bara ett block vars definition har `storage: 1b` går att nå, och dess instans svarar på `storage_read`. Ger `not_found` när det inte finns ett lager av den typen där eller när en tredje plugins lager skulle nås, `budget_exceeded` när tiden i ticken för andra plugins är slut, så att blockets instans inte tillfrågades, och `service_failed` när den tillfrågades och misslyckades eller svarade något omöjligt. Pluginens eget lager och vanilla-block ger också `not_found`. Finns från plugin-API 1.69. En anropare som stöder äldre servrar bör först kontrollera att `abi_version()` är minst `0x10045`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 451 | 1.69 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_storage_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | Sidan: 0 ner, 1 upp, 2 norr, 3 söder, 4 väst, 5 öst, eller 6 för ingen. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Vad lagret innehåller. |

Resultat: `bytes`. Varje vy som sidan når, i ordning: dess längd som `u32`, variantens längd som `u32`, varianten, och mängden och kapaciteten som `i64`, alla little-endian.

## live_storage_move

Lägger in en resurs i andra plugins lager på en position, eller tar ut den, så som `Storage.insert` och `Storage.extract` i Fabrics Transfer API gör. Bara ett block vars definition har `storage: 1b` går att nå, och dess instans svarar på `storage_move`. Bara samma resurs med samma komponenter flyttas. När `simulate` är sant ändras ingenting, och svaret är bara hur mycket som skulle flyttas. Ger `bad_argument` för en negativ mängd, en sida över 6, en okänd typ eller resurs, en felaktigt formaterad variant eller en tom variant för ett föremål eller en vätska, `conflict` när en verklig flytt begärs och en annan plugin skyddar blocket, `not_found` när det inte finns ett sådant lager eller när en tredje plugins lager skulle nås, `budget_exceeded` när tiden i ticken för andra plugins är slut, så att inget flyttades, och `service_failed` när blockets instans tillfrågades och misslyckades: den kan ha flyttat resursen först, och ingen transaktion ångrar det. Efter ett anrop som tog ut något avvisas inte de två nästa som lägger in något på grund av tiden i ticken, så att det kan läggas någon annanstans eller tillbaka. Pluginens eget lager och vanilla-block ger `not_found`. Finns från plugin-API 1.69. En anropare som stöder äldre servrar bör först kontrollera att `abi_version()` är minst `0x10045`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 452 | 1.69 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_storage_move(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint32_t simulate, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | Sidan: 0 ner, 1 upp, 2 norr, 3 söder, 4 väst, 5 öst, eller 6 för ingen. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Vad lagret innehåller. |
| `variant` | `bytes` | Resursvarianten: tom för energi. För ett föremål eller en vätska är den körtids-ID:t som little-endian `u32` och, om den har komponenter, en namnlös binär NBT-compound. |
| `amount` | `i64` | Det mesta som ska flyttas: antal föremål, droplets av en vätska eller energienheter. |
| `take` | `bool` | Om den tas ut, annars läggs den in. |
| `simulate` | `bool` | Om bara mängden som skulle flyttas ska anges. |

Resultat: `i64`. Mängden som flyttades, eller skulle flyttas med `simulate`: antal föremål, droplets av en vätska eller energienheter.

## live_entity_swing_animation

Svingar genast armen på en levande entitet. Följer reglerna för `live_entity_swing` med vald rörelse och grundtid.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 462 | 1.74 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_swing_animation(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t kind, int32_t duration, uint32_t to_self);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En spelare, varelse eller ett rustningsställ. |
| `hand` | `u32` | 0 för huvudhanden, 1 för den andra. |
| `kind` | `u32` | 0 utan rörelse, 1 för slag, 2 för stick. |
| `duration` | `i32` | Grundtid i tick, minst noll. |
| `to_self` | `bool` | Skicka även rörelsen till spelaren som svingar armen. |

Returnerar 0 vid framgång.

## live_entity_get

Läser `fishing_max_distance`, `air_drag`, `default_gravity` och `gravity`, och sedan 1.175 även `sitting` och vad en mobb håller på med, alltså `interested` och fälten efter det. Andra fält, rörelsevärden som saknas och `sitting` för det som inte kan sitta ger `unsupported`, okända fält och fält som en entitet av den sorten inte har ger `bad_argument` och en försvunnen entitet ger `stale_handle`. Det en mobb håller på med kan också ge `not_found` när dess chunk inte är helt inläst, och `conflict` eller `out_of_region` medan en region behandlar den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 465 | 1.78 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_get(uint64_t ctx, uint64_t entity, uint32_t what, double* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `what` | [`enum:LiveField`](types.md#livefield) | Vilket. |

Resultat: `f64`. Talet, 0 eller 1 för ett som är sant eller falskt.

## live_entity_hurt_animation

Visar träffanimationen direkt. Mottagare och riktning anges som för `entity_hurt_animation`. Entiteten tar ingen skada och knuffas inte bort.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 467 | 1.79 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_hurt_animation(uint64_t ctx, uint64_t entity, float yaw, uint64_t viewer, uint32_t to_self);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Spelaren, moben eller rustningsstället som ska se ut att bli träffad. |
| `yaw` | `f32` | Riktningen som träffen kommer från, i grader medurs från rakt fram. Värdet måste vara ändligt. Bara den träffade spelarens kamera använder det. |
| `viewer` | [`handle:player`](README.md#handles) | En mottagare, även den träffade spelaren själv. Utan mottagare visas träffen för alla som följer entiteten utom den träffade spelaren. Kan vara nollhandtaget. |
| `to_self` | `bool` | Visa träffen även för den träffade spelaren, utöver mottagaren eller spelarna som följer entiteten. Ignoreras för andra entiteter. |

Returnerar 0 vid framgång.

## live_minecart_explode

Spränger en TNT-gruvvagn direkt. Ger true om den exploderar. Vagnen bestämmer styrkan. En vagn med tänd stubin skonar rälsen och blocken under den. När `tnt_explodes` är avstängd sker ingen explosion och bara vagnar med tänd stubin tas bort. Ger `conflict` om en skyddsregel nekar, vagnen redan exploderar, en annan region äger den under den här ticken eller vagnens egen rörelse eller styrka inte är ändlig. Ger `not_found` i en chunk som inte är helt inläst.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 470 | 1.83 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_minecart_explode(uint64_t ctx, uint64_t cart, uint64_t igniter, double speed);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | En TNT-gruvvagn. |
| `igniter` | [`handle:entity`](README.md#handles) | Vem skadan tillskrivs, eller 0 för den som tände stubinen. Kan vara nollhandtaget. |
| `speed` | `f64` | Hastigheten i block per tick. Högre hastighet ger en kraftigare explosion, upp till 5. Ange -1 för vagnens egen horisontella hastighet. Ett annat negativt värde, eller ett som inte är ändligt, ger `bad_argument`. |

Returnerar 1 för ja och 0 för nej.

## live_raider

Läser vilken räd en inläst angripare deltar i. En väntande ändring kan ge `conflict`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 471 | 1.84 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_raider(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En häxa, en illager eller en ödeläggare. |

Resultat: [`layout:LiveRaider`](types.md#liveraider). Angriparens värld och deltagande i räden.

## live_raider_join

Sätter en angripare i den sista vågen i en räd, som spelet gör när det rekryterar. Den blir aldrig vågens ledare. Ger false om räden redan räknar med den. Ger `not_found` om räden inte finns, eller om angriparens eller rädmittens chunk inte är helt inläst. Ger `conflict` om en skyddsregel nekar, en annan räd räknar med angriparen, räden är över, inte är aktiv eller inte är den närmaste inom 96 block, spelregeln `raids` är avstängd, angriparen är i en annan värld, inte får rekryteras eller har varit inaktiv i över 2 400 ticks, eller en region håller på med den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 472 | 1.84 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_raider_join(uint64_t ctx, uint64_t entity, uint64_t world, int32_t raid);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levande angripare. |
| `world` | [`handle:world`](README.md#handles) | Den värld där både angriparen och räden finns. |
| `raid` | `i32` | Rädens id. |

Returnerar 1 för ja och 0 för nej.

## live_raider_leave

Tar en angripare ur sin räd utan att någon får äran för det. Ger false om ingen räd räknade med den. Ger `not_found` om dess chunk inte är helt inläst, och `conflict` om en skyddsregel vid angriparen eller rädens mitt nekar eller en region håller på med den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 473 | 1.84 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_raider_leave(uint64_t ctx, uint64_t entity, uint32_t may_rejoin);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levande angripare. |
| `may_rejoin` | `bool` | Om den får rekryteras igen. Med true kan en räd i närheten ta tillbaka den inom en sekund. Gäller även en angripare utanför en räd. |

Returnerar 1 för ja och 0 för nej.

## live_player_hook

Hittar spelarens fiskekrok i den här världen. Ger `not_found` om spelaren inte har kastat ut linan.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 476 | 1.87 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_player_hook(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Fiskaren. |

Resultat: [`handle:entity`](README.md#handles). Kroken från det här kastet.

## live_hook_pull

Drar fångsten mot fiskaren utan att veva in linan. Ger false om kroken är tom. En lina som är längre än sin största längd ger `conflict`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 477 | 1.87 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_hook_pull(uint64_t ctx, uint64_t hook);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | En aktiv krok som fortfarande tillhör fiskaren. Ett skydd eller en oåtkomlig fångst ger `conflict`. En krok som är borta ger `stale_handle` och en annan entitet ger `bad_argument`. |

Returnerar 1 för ja och 0 för nej.

## live_hook_retrieve

Vevar in kroken och ger kostnaden i hållbarhet utan att slita på spöet. Om spöet saknas blir svaret `conflict`. En lina som är längre än sin största längd slutar utan fångst och ger 0.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 478 | 1.87 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_hook_retrieve(uint64_t ctx, uint64_t hook, uint32_t hand);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | En aktiv krok som fortfarande tillhör fiskaren. Ett skydd eller en oåtkomlig fångst ger `conflict`. En krok som är borta ger `stale_handle` och en annan entitet ger `bad_argument`. |
| `hand` | `u32` | Handen som håller spöet, 0 för huvudhanden eller 1 för den andra. |

Returnerar antalet. Kostnaden i hållbarhetspoäng.

## live_craft_preview

Förhandsvisar en tillverkning i receptordning utan att ändra något inventarium. Ger `not_found` om inget tillverkas eller `pending` om ett tidigare recept väntar på svar från sin plugin. Inget återanrop körs. Det är en tillverkning i en spelares rutnät eller i ett arbetsbord, inte i en tillverkare.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 481 | 1.92 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_craft_preview(uint64_t ctx, uint64_t world, uint32_t width, uint32_t height, const uint8_t* grid_ptr, size_t grid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen vars kartor ett kartrecept läser. |
| `width` | `u32` | Hur brett rutnätet är, 1 till 16. |
| `height` | `u32` | Hur högt det är, 1 till 16. |
| `grid` | `bytes` | Dess stackar rad för rad, var och en med längden före som en little-endian `u32`. |

Resultat: `bytes`. Receptets ID i UTF-8, resultatstacken och en stack per ursprunglig ruta efter tillverkningen. Sedan hur många som inte fick plats, som ett `u32`-värde i little-endian-format, och för var och en dess ruta som ett `u32`-värde i little-endian-format och dess stack, i rutornas ordning. ID:t och varje stack börjar med sin längd i byte som ett `u32`-värde i little-endian-format. Senare versioner kan lägga till mer i slutet, så ignorera det som följer.

## live_item_info

Läser det som ett föremåls standardkomponenter inte säger, både för vanilla och plugins: blocket det placerar och om det kan ligga i behållarföremål. En shulkerlåda kan inte det, och inte heller ett pluginföremål vars definition säger det med `can_fit_inside_container` eller vars block har en shulkerlåda som `template`. `item_crafting_remainder` ger det som lämnas kvar vid tillverkning. Ger `bad_argument` för luft, `not_found` för ett okänt eller tillbakadraget föremål och `unsupported` medan servern inte är redo.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 485 | 1.101 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_item_info(uint64_t ctx, uint32_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `item` | `u32` | Föremålets körtids-ID. |

Resultat: `bytes`. En namnlös binär NBT-compound: `block` (Long), `registry_entry`-handtaget för blocket det placerar, utelämnat när det inte placerar något, och `can_fit_inside_container` (Byte, 0 eller 1), om det kan ligga i en shulkerlåda eller ett knyte. Senare versioner kan lägga till nycklar.

## live_fluid_info

Läser hur en vätska är: vatten, lava eller en plugins vätska. Med `world` är det så som vätskan rinner i den världen. Lava är snabbare och rinner längre där dimensionen har snabb lava, som i Nether, och spelregler avgör om två källor med vatten eller lava gör en tredje. Med 0 är det som i Overworld med standardreglerna. En plugins vätska är likadan i alla världar. Ger `bad_argument` för `minecraft:empty`, `not_found` för en okänd eller utgången vätska, `stale_handle` för en värld som inte är inläst och `unsupported` medan servern inte är redo.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 486 | 1.102 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_fluid_info(uint64_t ctx, uint64_t world, uint32_t fluid, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen den rinner i, eller 0 för standardvärdena. Kan vara nollhandtaget. |
| `fluid` | `u32` | Vätskans runtime-ID. |

Resultat: `bytes`. En namnlös binär sammansatt NBT-tagg: `translation_key` (String), nyckeln som klienten översätter till namnet; `block` och `bucket` (Long), `registry_entry`-handtagen för dess block och hink, utelämnade när den saknar dem; `tick_rate` (Int), tickarna mellan dess steg; `spread` (Int), hur många block den rinner på plan mark; `slope_distance` (Int), hur långt den letar efter en väg ner; `source_conversion` (Byte, 0 eller 1), om två källor gör en tredje; `physics` (String), `none`, `water` eller `lava`; och `fall_distance` (Float), andelen av ett fall som är kvar efter varje rörelse i den. Senare versioner kan lägga till nycklar och sorters `physics`.

## live_sign_editor

Spelaren som har tur att redigera en inläst skylt. Servern kontrollerar fortfarande texten som skickas in. Ger `not_found` om ingen redigerar eller skylten inte är inläst.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 490 | 1.105 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_sign_editor(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Skyltens värld. |
| `x` | `i32` | Blockets X. |
| `y` | `i32` | Blockets Y. |
| `z` | `i32` | Blockets Z. |

Resultat: [`layout:Uuid`](types.md#uuid). Redigerarens UUID.

## live_sign_editor_set

Reservera skylten för en spelare i närheten med byggrätt eller frigör den. För att reservera måste båda sidorna gå att redigera och vara utan vax. Skydd eller en annan redigerare ger `conflict`. Avslag ger `denied`. 0 frigör skylten oavsett vem som har den, så kontrollera först med `live_sign_editor` att det är din spelare.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 491 | 1.105 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_sign_editor_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint64_t player);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Skyltens värld. |
| `x` | `i32` | Blockets X. |
| `y` | `i32` | Blockets Y. |
| `z` | `i32` | Blockets Z. |
| `player` | [`handle:player`](README.md#handles) | En ansluten spelare i den här världen eller 0 för att frigöra skylten. Kan vara nollhandtaget. |

Returnerar 0 vid framgång.

## live_explode_with_source

Utlöser en explosion med en källa. Andra pluginer kan avbryta den, ändra styrkan eller skona block. Chunken i mitten måste vara inläst. Ger true om explosionen gick av och false om den inte gjorde det, oftast för att den avbröts.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 496 | 1.118 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_explode_with_source(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, uint64_t source, const uint8_t* damage_ptr, size_t damage_len, uint32_t flags);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Mittpunkten. |
| `power` | `f32` | Styrka från 0 till 128, 4 för TNT. |
| `fire` | `bool` | Om den lämnar eld efter sig. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | Vad den gör med block. |
| `source` | [`handle:entity`](README.md#handles) | Entiteten som utlöste explosionen. |
| `damage` | `str` | Skadetypens id, eller ingenting för en explosions egen. |
| `flags` | `u32` | Bitar från `LiveExplodeFlag`. Alla andra bitar ger `bad_argument`. |

Returnerar 1 för ja och 0 för nej.

## live_score_triggerable

Kontrollerar om innehavaren kan använda `/trigger`. Ger false om poängposten saknas, är låst eller har ett annat kriterium. Ger `not_found` om målet saknas och `bad_argument` om innehavarens namn är tomt eller för långt för att skickas eller sparas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 502 | 1.124 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_score_triggerable(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `objective` | `str` | Målets namn. |
| `holder` | `str` | Namnet på en spelare eller en annan poänginnehavare. |

Returnerar 1 för ja och 0 för nej.

## live_score_set_triggerable

Ger true om det ändrade ifall innehavaren kan använda `/trigger`. Saknas posten skapar upplåsning den med värdet 0, medan låsning inte gör något. Ger `conflict` om kriteriet inte är `trigger`, `not_found` om målet saknas och `bad_argument` om innehavarens namn är tomt eller för långt för att skickas eller sparas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 503 | 1.124 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_score_set_triggerable(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len, uint32_t triggerable);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `objective` | `str` | Målets namn. |
| `holder` | `str` | Namnet på en spelare eller en annan poänginnehavare. |
| `triggerable` | `bool` | Välj true för att tillåta en användning av `/trigger` eller false för att låsa poängposten. |

Returnerar 1 för ja och 0 för nej.

## live_player_stack_cooldown

Läser eller ändrar spelarens nedkylning för gruppen som stapeln använder.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 505 | 1.129 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_player_stack_cooldown(uint64_t ctx, uint64_t player, const uint8_t* stack_ptr, size_t stack_len, int32_t ticks);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `stack` | `bytes` | En stapel som inte är tom, från liveinstansen. `bad_argument` om den är tom eller ogiltig. |
| `ticks` | `i32` | Antal tick från nu, 0 för att ta bort nedkylningen eller -1 för att läsa den. `bad_argument` om slutet ligger utanför klockans intervall. |

Returnerar antalet. Tickarna som återstod före anropet.

## live_environment

Läser dimensionens regler vid aktuell tid och väderlek innan biomen påverkar dem.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 508 | 1.135 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_environment(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den inlästa världen. |

Resultat: `bytes`. En NBT-struktur med flaggor som byte och sannolikheter som flyttal. `infiniburn` är namnet på en eventuell blocktagg. De två sängreglerna anger villkor för att sova, välja återfödelseplats och förstöra sängen. Flaggor: `dark`, `can_start_raid`, `water_evaporates`, `respawn_anchor_works`, `nether_portal_spawns_piglin`, `fast_lava`, `increased_fire_burnout`, `piglins_zombify`, `snow_golem_melts`, `creaking_active`, `bees_stay_in_hive`, `monsters_burn`, `can_pillager_patrol_spawn`. Sannolikheter: `surface_slime_spawn_chance`, `turtle_egg_hatch_chance`, `cat_waking_up_gift_chance`. Sängregler: `bed_rule`, `straw_bed_rule`, var och en en struktur med strängarna `can_sleep`, `can_set_spawn` (`always`, `when_dark`, `never`) och byten `sleep_now`, `set_spawn_now`, `destroy_on_use`, `destroy_on_leave`. Senare versioner kan lägga till nycklar och villkor, så hoppa över dem du inte känner till.

## live_environment_at

Tar med biomen vid blocket. Ger `not_found` utan en fullständig chunk. Laddar inga chunks.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 509 | 1.135 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_environment_at(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den inlästa världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Resultat: `bytes`. En struktur med samma nycklar som `live_environment` ger.

## live_entity_sounds

Läser ljuden även om entiteten är tyst. Uppslaget spelar inte upp något, ändrar inget tillstånd och förbrukar inga slumptal. `ambient` följer det aktuella tillståndet och ger det vanliga ljudet när valet annars skulle vara slumpmässigt.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 521 | 1.143 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_sounds(uint64_t ctx, uint64_t entity, const uint8_t* damage_ptr, size_t damage_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En aktiv entitet. |
| `damage` | `str` | Skadetypen för spelarens skadeljud och kontrollen av vargens rustning. En okänd typ ger `not_found`. |

Resultat: `bytes`. En sammansatt NBT-tagg innehåller alltid `source` (Int, ett värde från `SoundSource`), `step_from_block` (Byte, 0 eller 1) och ljud-ID:na `swim`, `splash`, `fast_splash` (String). Valfria ID:n av typen String är `small_fall`, `big_fall`, `hurt`, `death`, `step`, `ambient`, `celebrate`, `bucket`. Otillgängliga eller avstängda ljud utelämnas. När `step` saknas betyder 1 att blocket under fötterna avgör ljudet och 0 att det inte finns något vanligt stegljud. Bara mobbar har `volume` (Float) och `ambient_interval` (Int, i tick). En skyltdocka har inget av fälten. Ignorera okända nycklar som läggs till senare.

## live_clip_hits

Går igenom cellerna i samma ordning som `live_clip` med de ursprungliga ändpunkterna, högst 4096 block per axel. Om linjen träffar både ett block och en vätska i samma cell returneras båda träffarna med den närmaste först. Vid exakt samma avstånd kommer blocket först.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 523 | 1.144 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_clip_hits(uint64_t ctx, uint64_t world, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `from` | [`layout:Vec3`](types.md#vec3) | Var den börjar. |
| `to` | [`layout:Vec3`](types.md#vec3) | Var den slutar. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Vilken form av varje block som räknas. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Vilka vätskor som räknas. |

Resultat: [`layouts:LiveRayHit`](types.md#liverayhit). En `LiveRayHit` per träff. När vätskor är avstängda återstår bara blockträffar. Inga träffar eller en linje av längden noll ger en tom lista.

## live_entity_weapon

Läser attackens föremålsstapel vid live-anropet, inklusive ändringar från tidigare live-anrop. Anropet ger `conflict` om en annan tråd har hand om entiteten.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 530 | 1.148 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_weapon(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En entitet i valfri inläst värld. |

Resultat: `bytes`. Samma sammansatta tagg och storleksgräns som för `entity_weapon`. Läs med `AttackWeapon.live`.

## live_player_stat_edit

Ändrar en statistikuppgift direkt utan att ge poäng eller nollställa ett mål. Tar hänsyn till väntande ändringar. Ger `conflict` vid avvikelse eller en tvetydig nyckel, `not_found` vid okänd statistik och `bad_argument` vid en ogiltig ändring eller ett resultat utanför intervallet 0 till 2147483647.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 534 | 1.152 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_player_stat_edit(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len, uint32_t operation, int32_t amount, int32_t expected);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `kind` | `str` | Statistikens typ, till exempel `minecraft:custom` eller `minecraft:used`. |
| `name` | `str` | Vad den räknar. |
| `operation` | [`enum:StatisticEdit`](types.md#statisticedit) | Ändringen som ska göras. |
| `amount` | `i32` | Det nya värdet eller beloppet som ska läggas till eller dras av. |
| `expected` | `i32` | Det förväntade värdet eller -1 för att hoppa över jämförelsen. |

Returnerar antalet. Värdet efter ändringen.

## live_team

Läser ett befintligt lag på resultattavlan. Om laget saknas returneras `not_found`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 542 | 1.156 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_team(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Lagets exakta namn. Det får inte vara tomt. Mer än 128 byte i UTF-8 ger `budget_exceeded`. |

Resultat: `bytes`. En namnlös NBT-tagg av typen compound på högst 256 KiB. Den innehåller strängen `name` och heltalen `serial` (positivt) och `count` (antal medlemmar). `title`, `prefix` och `suffix` är textkomponenter. Heltalet `color` är 0 till 15, eller -1 för ingen färg. `friendly_fire` och `see_friendly_invisibles` är byte med värdet 0 eller 1. Strängarna `name_tag_visibility` och `death_message_visibility` är `always`, `never`, `hideForOtherTeams` eller `hideForOwnTeam`, och `collision_rule` är `always`, `never`, `pushOtherTeams` eller `pushOwnTeam`. Senare versioner kan lägga till färger och regler.

## live_team_of

Hämtar laget för en post på resultattavlan.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 543 | 1.156 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_team_of(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `holder` | `str` | Den exakta posten. Den får inte vara tom. Mer än 1 024 byte i UTF-8 ger `budget_exceeded`. |

Resultat: `bytes`. Samma ögonblicksbild som från `live_team` eller noll byte om posten saknar lag.

## live_team_entry

Hämtar entitetens post på resultattavlan. Ett inaktuellt handtag ger `stale_handle`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 544 | 1.156 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_team_entry(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, som även kan vara en spelare. |

Resultat: `str`. Spelarens namn eller en annan entitets UUID som text. En del av en enderdrake ger drakens UUID.

## live_team_members

Läser alla medlemmar i spelets ordning. Om laget saknas returneras `not_found` och om serienumret skiljer sig returneras `conflict`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 545 | 1.156 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_team_members(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Lagets exakta namn. Det får inte vara tomt. Mer än 128 byte i UTF-8 ger `budget_exceeded`. |
| `serial` | `i32` | Det positiva serienumret från ögonblicksbilden. Det gäller bara tills servern startas om. |

Resultat: `bytes`. En namnlös NBT-lista med högst 4 096 strängar och 1 MiB. Större listor ger `budget_exceeded`.

## live_team_edit

Ändrar ett befintligt lag direkt. Utelämnade inställningar behåller sina värden. Returnerar true bara om ett värde ändras. Om laget saknas returneras `not_found` och om serienumret skiljer sig returneras `conflict`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 546 | 1.156 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_team_edit(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Lagets exakta namn. Det får inte vara tomt. Mer än 128 byte i UTF-8 ger `budget_exceeded`. |
| `serial` | `i32` | Det positiva serienumret från ögonblicksbilden. Det gäller bara tills servern startas om. |
| `changes` | `bytes` | En namnlös NBT-tagg av typen compound på högst 256 KiB med minst en inställning från `live_team`. Fälten `name`, `serial` och `count` är skrivskyddade. Okända fält eller felaktigt format ger `bad_argument`. |

Returnerar 1 för ja och 0 för nej.

## live_team_move

Kontrollerar båda lagen och alla poster innan någon flyttas, även om lagen är desamma. Om ett lag saknas returneras `not_found`. Fel serienummer eller lagtillhörighet ger `conflict`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 547 | 1.156 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_team_move(uint64_t ctx, const uint8_t* source_ptr, size_t source_len, int32_t source_serial, const uint8_t* destination_ptr, size_t destination_len, int32_t destination_serial, const uint8_t* entries_ptr, size_t entries_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `source` | `str` | Det exakta namnet på laget som posterna ska flyttas från. En tom sträng kräver att posterna saknar lag. |
| `source_serial` | `i32` | Lagets positiva serienummer eller 0 om namnet är tomt. |
| `destination` | `str` | Det exakta namnet på laget som posterna ska flyttas till, eller en tom sträng för att lämna laget. |
| `destination_serial` | `i32` | Lagets positiva serienummer eller 0 om namnet är tomt. |
| `entries` | `bytes` | En namnlös NBT-lista med 1 till 256 olika strängar som inte är tomma. Varje sträng får ta högst 1 024 byte i UTF-8 och hela listan högst 1 MiB. Ogiltiga data ger `bad_argument`. En överskriden gräns ger `budget_exceeded`. Detsamma gäller om namnet, inställningarna och medlemmarna i laget de flyttas till skulle ta mer än 1 MiB tillsammans. |

Returnerar antalet. Antalet poster vars lagtillhörighet ändrades.

## live_spawner

Läser de aktuella värdena för en vanlig monstergenerator. Ger `not_found` om chunken inte är inläst eller om det inte finns någon sådan generator där. Ett svar på över 1 MiB ger `budget_exceeded`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 549 | 1.158 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_spawner(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Resultat: `bytes`. En namnlös NBT-sammansättning på högst 1 MiB. De sju räknarna är heltal. Innehåller `SpawnData` och `SpawnPotentials` när de finns samt bytevärdena `player_in_range` och `spawner_blocks_work`. Läsningen drar inga slumptal.

## live_cart_spawner

Läser de aktuella värdena för en gruvvagn med generator. Ger `not_found` om det inte är en inläst gruvvagn med generator och `conflict` medan en annan region tickar den. Ett svar på över 1 MiB ger `budget_exceeded`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 550 | 1.158 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_cart_spawner(uint64_t ctx, uint64_t cart, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | Gruvvagnen med generator. |

Resultat: `bytes`. En namnlös NBT-sammansättning på högst 1 MiB. De sju räknarna är heltal. Innehåller `SpawnData` och `SpawnPotentials` när de finns samt bytevärdena `player_in_range` och `spawner_blocks_work`. Läsningen drar inga slumptal.

## live_spawner_edit

Ändrar en vanlig monstergenerator. Ger true vid ändring. Ett avslag lämnar alla fält orörda. Skyddade ändringar ger `conflict`. `Delay` får gå ned till -1, `RequiredPlayerRange` får vara negativt och de övriga börjar på 0. Allt annat, eller en minsta väntetid över den största, ger `bad_argument`. Mer än 512 byte ger `budget_exceeded`. Ger `not_found` om chunken inte är inläst eller om det inte finns någon sådan generator där.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 551 | 1.158 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_spawner_edit(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `changes` | `bytes` | En namnlös NBT-sammansättning på högst 512 byte. Ange ett eller flera av `Delay`, `MinSpawnDelay`, `MaxSpawnDelay`, `SpawnCount`, `MaxNearbyEntities`, `RequiredPlayerRange` och `SpawnRange` som short-värden. |

Returnerar 1 för ja och 0 för nej.

## live_cart_spawner_edit

Ändrar en gruvvagn med generator. Ger true vid ändring. Ett avslag lämnar alla fält orörda. Skyddade ändringar ger `conflict`. `Delay` får gå ned till -1, `RequiredPlayerRange` får vara negativt och de övriga börjar på 0. Allt annat, eller en minsta väntetid över den största, ger `bad_argument`. Mer än 512 byte ger `budget_exceeded`. Ger `not_found` om det inte är en inläst gruvvagn med generator och `conflict` medan en annan region tickar den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 552 | 1.158 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_cart_spawner_edit(uint64_t ctx, uint64_t cart, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | Gruvvagnen med generator. |
| `changes` | `bytes` | En namnlös NBT-sammansättning på högst 512 byte. Ange ett eller flera av `Delay`, `MinSpawnDelay`, `MaxSpawnDelay`, `SpawnCount`, `MaxNearbyEntities`, `RequiredPlayerRange` och `SpawnRange` som short-värden. |

Returnerar 1 för ja och 0 för nej.

## live_spawner_reset

Återställer en vanlig monstergenerator direkt. Anger väntetiden, drar nästa varelse när det finns alternativ och skickar händelse 1. Försöker inte skapa någon varelse. Skyddade ändringar ger `conflict`. Ger `bad_argument` om väntetiderna eller vikterna är för stora för att lotta med. Ger `not_found` om chunken inte är inläst eller om det inte finns någon sådan generator där.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 553 | 1.158 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_spawner_reset(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Returnerar 0 vid framgång.

## live_cart_spawner_reset

Återställer en gruvvagn med generator direkt. Anger väntetiden, drar nästa varelse när det finns alternativ och skickar händelse 1. Försöker inte skapa någon varelse. Skyddade ändringar ger `conflict`. Ger `bad_argument` om väntetiderna eller vikterna är för stora för att lotta med. Ger `not_found` om det inte är en inläst gruvvagn med generator och `conflict` medan en annan region tickar den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 554 | 1.158 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_cart_spawner_reset(uint64_t ctx, uint64_t cart);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | Gruvvagnen med generator. |

Returnerar 0 vid framgång.

## live_trial_spawner

Läser båda regeluppsättningarna för en prövningsgenerator med världens aktuella datapaket. Ger `not_found` om chunken inte är inläst eller om det inte finns någon sådan generator där. Ett svar på över 1 MiB ger `budget_exceeded`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 555 | 1.158 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_trial_spawner(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Resultat: `bytes`. En namnlös NBT-sammansättning på högst 1 MiB. Varje läge anger gällande inställningar, källa och eventuell sparad nyckel. Innehåller också `target_cooldown_length`, `required_player_range` och `can_spawn`. Källan är `named`, `inline`, `default` eller `missing`. Senare versioner kan lägga till fler.

## live_entity_active_item

Läser föremålet som användes vid den senaste uppdateringen i liveinstansen. Väntande ändringar av platser påverkar inte avläsningen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 560 | 1.161 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_active_item(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En spelare, en levande mobb eller ett rustningsställ. |

Resultat: `bytes`. En namnlös NBT-tagg av typen Compound på högst 1 MiB. Den är tom om inget föremål används eller om det saknas en användbar stack. Annars innehåller den `hand` (Int, 0 för huvudhanden eller 1 för den andra handen), `item` (Compound), `duration` och `remaining` (Int) samt ibland `block_delay` (Int, endast för spelare). Tiderna är antal tick med tecken. `remaining` kan vara negativt.

## live_actor_controls

Läser aktuella styrsignaler och kollisionsflaggor med behörigheten `live`. Utelämnar `climbing` om uppgifter saknas. Begär aldrig chunkar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 561 | 1.161 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_actor_controls(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En spelare, en levande mobb eller ett rustningsställ. |

Resultat: `bytes`. En namnlös NBT-tagg av typen Compound på högst 1024 byte. `horizontal_collision`, `vertical_collision` och det valfria fältet `climbing` har typen Byte (0 eller 1). Spelare har `input_flags` (Int, 0–127). Mobbar och rustningsställ har `body_yaw`, `sideways`, `upward`, `forward` (Float) och `jumping` (Byte, 0 eller 1).

## live_projectile_state

Läser en projektil i liveinstansen utan att orsaka träffar eller utlösa händelser.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 562 | 1.162 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_projectile_state(uint64_t ctx, uint64_t projectile, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | Den lokala projektilen. |

Resultat: [`layout:LiveProjectile`](types.md#liveprojectile). En ögonblicksbild av familj, ägare, flaggor och tillämpliga fält.

## live_arrow_edit

Validerar hela ändringen innan pilen uppdateras direkt. Returnerar true vid ändring och false vid likvärdiga värden. Ett senare fel i insticksprogrammet ångrar inte ändringen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 563 | 1.162 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_arrow_edit(uint64_t ctx, uint64_t projectile, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | En lokal vanlig pil eller spektralpil. |
| `patch` | [`layout:LiveArrowEdit`](types.md#livearrowedit) | Fälten som ska ändras. En pausad kontakt ger `conflict`. |

Returnerar 1 för ja och 0 för nej.

## live_projectile_can_hit

Kontrollerar om projektilen kan träffa nu under flykten. Hänsyn tas till ägare, fordon, lag, tidigare kontakter och drakdelar. Anropet orsakar ingen träff och ger ingen behörighet. Räckvidd, skydd och skada bedöms separat.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 564 | 1.162 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_projectile_can_hit(uint64_t ctx, uint64_t projectile, uint64_t target);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | Den lokala projektilen. |
| `target` | [`handle:entity`](README.md#handles) | Den tilltänkta målentiteten i samma värld. |

Returnerar 1 för ja och 0 för nej.

## live_objective

Läser ett mål på huvudresultattavlan utan att lista några poäng. Om målet saknas returneras `not_found`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 565 | 1.163 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_objective(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `objective` | `str` | Målets namn. |

Resultat: `bytes`. En namnlös NBT-sammansättning med `serial`, `criterion`, `title`, `hearts`, `auto_update`, `read_only`, `slots` och eventuellt `format`. Guiden för liveinstansen har typerna och gränserna. Senare versioner kan lägga till fält, platser och format.

## live_objective_edit

Ändrar titel, visning, automatisk uppdatering eller talformat för ett mål. Returnerar true om något ändrades.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 566 | 1.163 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_objective_edit(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `objective` | `str` | Målets namn. |
| `serial` | `i32` | Serienumret som `live_objective` returnerade under den här serverkörningen. Om målet har ersatts returneras `conflict`. |
| `changes` | `bytes` | En namnlös NBT-sammansättning med valfri kombination av `title`, `hearts`, `auto_update`, `format` och `clear_format`. |

Returnerar 1 för ja och 0 för nej.

## live_score

Läser poängen för en post. En poängpost som saknas skapas inte.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 567 | 1.163 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_score(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `objective` | `str` | Målets namn. |
| `serial` | `i32` | Serienumret från `live_objective`. |
| `holder` | `str` | Postens exakta namn. |

Resultat: `bytes`. Noll byte om poängen saknas. Annars en namnlös NBT-sammansättning med `value`, `locked` och eventuellt `label` och `format`.

## live_score_edit

Ändrar poängen om värdet fortfarande stämmer. Returnerar true vid en ändring. Ett annat värde eller ett försök att skriva till ett skrivskyddat värde ger `conflict`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 568 | 1.163 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_score_edit(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `objective` | `str` | Målets namn. |
| `serial` | `i32` | Serienumret från `live_objective`. |
| `holder` | `str` | Postens exakta namn. |
| `changes` | `bytes` | En namnlös NBT-sammansättning med det aktuella värdet i `expected` och valfri kombination av `value`, `label`, `clear_label`, `format` och `clear_format`. Utelämna `expected` och ange `value` för att skapa en poängpost som saknas. |

Returnerar 1 för ja och 0 för nej.

## live_score_reset

Tar bort en poängpost om värdet fortfarande stämmer, även en skrivskyddad. Returnerar false om posten saknas och ger `conflict` om värdet är ett annat.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 569 | 1.163 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_score_reset(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, int32_t expected);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `objective` | `str` | Målets namn. |
| `serial` | `i32` | Serienumret från `live_objective`. |
| `holder` | `str` | Postens exakta namn. |
| `expected` | `i32` | Poängvärdet som måste stämma. Lås, etikett och talformat ingår inte i jämförelsen. |

Returnerar 1 för ja och 0 för nej.

## live_equipment_apply

Byter utrustning på en mob eller ett rustningsställ i ett steg. Värld, UUID, typ och alla berörda platser måste fortfarande stämma. En ändrad plats ger `conflict`, och det gör även en skyddsregel som nekar eller en region som håller på med entiteten. Ger `stale_handle` om entiteten är borta eller inte är den angivna, `not_found` i en chunk som inte är helt inläst och `bad_argument` för en spelare, en entitet som inte lever eller ett föremål som platsen inte tar. Anger om något ändrades.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 570 | 1.165 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_equipment_apply(uint64_t ctx, uint64_t entity, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t kind, const uint8_t* changes_ptr, size_t changes_len, uint32_t quiet);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, inte en spelares. |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID:t. |
| `kind` | [`handle:registry_entry`](README.md#handles) | Entitetstypen. |
| `changes` | `bytes` | En NBT-lista med 1 till 8 sammansatta taggar, högst 1 MiB totalt både som skickad och i minnet, och högst 64 nivåer djup. Mer än så ger `budget_exceeded`. Varje tagg har ett unikt `slot` (`LiveSlot` som heltal) och de sparade staplarna `before` och `after`. Använd en tom sammansatt tagg för en tom plats. |
| `quiet` | `bool` | Hoppar över ljuden från den här ändringen. |

Returnerar 1 för ja och 0 för nej.

## live_conversion_state

Läser en typ av omvandling hos en lokal varelse.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 573 | 1.167 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_conversion_state(uint64_t ctx, uint64_t entity, uint32_t track, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levande varelse från grundspelet i en inläst chunk. |
| `track` | `u32` | 1 vatten, 2 pudersnö, 3 botande av en zombiebybo, 4 zombifiering. |

Resultat: [`layout:LiveConversion`](types.md#liveconversion). Aktuell timer, exponering och flaggor.

## live_conversion_edit

Ändrar omvandlingen hos en lokal varelse direkt. Returnerar om något ändrades. Om varelsen omvandlas avgörs fortfarande under en vanlig tick.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 574 | 1.167 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_conversion_edit(uint64_t ctx, uint64_t entity, uint32_t track, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levande varelse från grundspelet i en inläst chunk. |
| `track` | `u32` | 1 vatten, 2 pudersnö, 3 botande av en zombiebybo, 4 zombifiering. |
| `patch` | [`layout:LiveConversionEdit`](types.md#liveconversionedit) | En kontrollerad ändring för den här typen av omvandling. |

Returnerar 1 för ja och 0 för nej.

## live_mob_timer

Läser en tidtagare för en lokal varelse.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 575 | 1.167 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_mob_timer(uint64_t ctx, uint64_t entity, uint32_t timer, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levande varelse från grundspelet i en inläst chunk. |
| `timer` | `u32` | 1 livstidsgräns för vex, 2 förfluten livstid för endermite, 3 väntetid tills en allay kan skapa en kopia. |

Resultat: [`layout:LiveMobTimer`](types.md#livemobtimer). Tidtagaren och varelsens flaggor.

## live_mob_timer_set

Ställer in en tidtagare för en lokal varelse. Returnerar om den ändrades.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 576 | 1.167 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_mob_timer_set(uint64_t ctx, uint64_t entity, uint32_t timer, int32_t ticks);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levande varelse från grundspelet i en inläst chunk. |
| `timer` | `u32` | 1 livstidsgräns för vex, 2 förfluten livstid för endermite, 3 väntetid tills en allay kan skapa en kopia. |
| `ticks` | `i32` | Minst noll tick. En endermite tillåter upp till 2400. Använd -1 för att ta bort gränsen för en vex eller pausa väntetiden för en allay. |

Returnerar 1 för ja och 0 för nej.

## live_creeper_fuse

Läser stubinen på en lokal creeper.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 577 | 1.167 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_creeper_fuse(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levande creeper från grundspelet i en inläst chunk. |

Resultat: [`layout:LiveCreeperFuse`](types.md#livecreeperfuse). Stubinens aktuella tillstånd och flaggor.

## live_creeper_fuse_edit

Ändrar stubinen på en creeper. Returnerar om något ändrades. Nästa tick hanterar nedräkningen och en eventuell explosion.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 578 | 1.167 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_creeper_fuse_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levande creeper från grundspelet i en inläst chunk. |
| `patch` | [`layout:LiveCreeperEdit`](types.md#livecreeperedit) | En ändring av stubinen som kontrolleras i sin helhet. |

Returnerar 1 för ja och 0 för nej.

## live_bee_timers

Läser tidtagarna för ett lokalt bi.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 579 | 1.167 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_bee_timers(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ett levande bi från grundspelet i en inläst chunk. |

Resultat: [`layout:LiveBeeTimers`](types.md#livebeetimers). Biets aktuella räknare och flaggor.

## live_bee_timers_edit

Ändrar biets tidtagare direkt. Returnerar om något ändrades. När biet får nektar nollställs tiden utan nektar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 580 | 1.167 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_bee_timers_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ett levande bi från grundspelet i en inläst chunk. |
| `patch` | [`layout:LiveBeeEdit`](types.md#livebeeedit) | En ändring av biet som kontrolleras i sin helhet. |

Returnerar 1 för ja och 0 för nej.

## live_explode_at

Utlöser en explosion utan en entitet som källa. Andra pluginer kan avbryta den, ändra styrkan eller skona block. Chunken i mitten måste vara inläst. Ger true om explosionen gick av, även om den inte träffade något.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 581 | 1.168 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_explode_at(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, const uint8_t* damage_ptr, size_t damage_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Mittpunkten. |
| `power` | `f32` | Styrka från 0 till 128, 4 för TNT. |
| `fire` | `bool` | Om den lämnar eld efter sig. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | Vad den gör med block. |
| `damage` | `str` | Skadetypens id, eller ingenting för en explosions egen. |

Returnerar 1 för ja och 0 för nej.

## live_storage_slot_move

Lägger in en resurs i en enda plats eller tank i andra plugins lager på en position, eller tar ut den därifrån, så som Fabrics `SlottedStorage.getSlot` och hanterarna för föremål och vätskor i NeoForge och Forge gör. Platserna räknas från 0 i den ordning som `live_storage_read` listar vyerna för samma sida. I övrigt är allt som för `live_storage_move`, även det som den ger. Ger `unsupported` när lagret inte går att nå plats för plats, och `0` för en plats som inte finns. Med `simulate` ger den även `unsupported` när lagrets plugin inte svarar på `storage_slot_move`, också för att blocket inte har ett lager av den typen på den sidan. Det visar `live_storage_read`. En verklig flytt som inte besvaras ger `service_failed`, eftersom den kan ha skett, så simulera först.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 585 | 1.170 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_storage_slot_move(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, uint32_t slot, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint32_t simulate, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | Sidan: 0 ner, 1 upp, 2 norr, 3 söder, 4 väst, 5 öst, eller 6 för ingen. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Vad lagret innehåller. |
| `slot` | `u32` | Platsen eller tanken, räknad från 0 så som `live_storage_read` listar dem för den här sidan. |
| `variant` | `bytes` | Resursvarianten: tom för energi. För ett föremål eller en vätska är den körtids-ID:t som little-endian `u32` och, om den har komponenter, en namnlös binär NBT-compound. |
| `amount` | `i64` | Det mesta som ska flyttas: antal föremål, droplets av en vätska eller energienheter. |
| `take` | `bool` | Om den tas ut, annars läggs den in. |
| `simulate` | `bool` | Om bara mängden som skulle flyttas ska anges. |

Resultat: `i64`. Mängden som flyttades, eller skulle flyttas med `simulate`: antal föremål, droplets av en vätska eller energienheter.

## live_player_revoke

Tar tillbaka ett kriterium i ett framsteg från en spelare. Returnerar om spelaren hade det. Det som framsteget gav finns kvar. Returnerar `bad_argument` för ett felaktigt id och `not_found` för ett okänt framsteg eller kriterium.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 589 | 1.171 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_player_revoke(uint64_t ctx, uint64_t player, const uint8_t* advancement_ptr, size_t advancement_len, const uint8_t* criterion_ptr, size_t criterion_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `advancement` | `str` | Framstegets id. |
| `criterion` | `str` | Kriteriet, eller ingenting för alla. |

Returnerar 1 för ja och 0 för nej.

## live_scoreboard_names

Listar namn på huvudresultattavlan i spelets ordning. Läs alla sidor i ett anrop. En okänd typ ger `bad_argument`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 590 | 1.171 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_scoreboard_names(uint64_t ctx, uint32_t kind, uint32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `kind` | `u32` | 1 målen, 2 lagen, 3 posterna som resultattavlan håller poäng för. |
| `offset` | `u32` | Hur många namn som ska hoppas över. Börja på 0 och lägg till längden på varje sida. |

Resultat: `bytes`. En namnlös NBT-lista med högst 4 096 strängar och 1 MiB. Noll byte i slutet.

## live_display_slot

Visar ett mål på en visningsplats eller tömmer platsen. Returnerar true om platsen ändrades. En okänd plats ger `bad_argument`, ett mål som saknas `not_found` och ett ersatt mål `conflict`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 591 | 1.171 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_display_slot(uint64_t ctx, const uint8_t* slot_ptr, size_t slot_len, const uint8_t* objective_ptr, size_t objective_len, int32_t serial);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `slot` | `str` | `list`, `sidebar`, `below_name` eller `sidebar.team.` med en lagfärg, till exempel `sidebar.team.red`. |
| `objective` | `str` | Målets namn, eller en tom sträng för att tömma platsen. |
| `serial` | `i32` | Serienumret från `live_objective`, eller 0 för ett tomt namn. |

Returnerar 1 för ja och 0 för nej.

## live_objective_remove

Tar bort ett mål med dess poäng och tar bort det från alla visningsplatser. Ett mål som saknas ger `not_found` och ett ersatt mål `conflict`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 592 | 1.171 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_objective_remove(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `objective` | `str` | Målets namn. |
| `serial` | `i32` | Serienumret från `live_objective`. |

Returnerar 0 vid framgång.

## live_team_page

Läser en sida med ett lags medlemmar, även när laget är över gränserna för `live_team_members`. Ett lag som saknas ger `not_found` och ett annat serienummer ger `conflict`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 593 | 1.171 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_team_page(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, uint32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Lagets exakta namn. Det får inte vara tomt. Mer än 128 byte i UTF-8 ger `budget_exceeded`. |
| `serial` | `i32` | Det positiva serienumret från ögonblicksbilden. Det gäller bara tills servern startas om. |
| `offset` | `u32` | Hur många namn som ska hoppas över. Börja på 0 och lägg till längden på varje sida. |

Resultat: `bytes`. En namnlös NBT-lista med högst 4 096 strängar och 1 MiB. Noll byte i slutet.

## live_entry_reset

Tar bort en post från huvudresultattavlan med alla dess poäng, även skrivskyddade. Returnerar true om tavlan hade posten.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 594 | 1.171 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entry_reset(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `holder` | `str` | Postens exakta namn. |

Returnerar 1 för ja och 0 för nej.

## live_item_storage_read

Vad ett föremål från en annan plugin innehåller, till exempel en tank eller ett batteri som man bär med sig, så som Fabrics `ItemStorage.ITEM` och liknande samt föremålens capabilities i NeoForge och Forge läser det. Föremålets definition har `storage: 1b`, och dess plugins instans svarar på `item_storage_read`. Svaret och felen är som för `live_storage_read`: `not_found` för vanilla-föremål, pluginens egna och dem utan lager av den typen. `bad_argument` för en stack som inte har exakt ett föremål.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 595 | 1.172 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_item_storage_read(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `stack` | `bytes` | Stacken, med ett föremål. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Vad lagret innehåller. |

Resultat: `bytes`. Vyerna, så som `live_storage_read` ger dem.

## live_item_storage_move

Vad ett föremål från en annan plugin blir till när en resurs läggs i eller tas ut. **Anropet ändrar inget självt**: det ger hur mycket som skulle flyttas och stacken så som den är då. Pluginen lägger den i den gamlas ställe, eller kastar den, och då har inget hänt. Därför finns ingen `simulate`. Föremålets definition har `storage: 1b`, och dess plugins instans svarar på `item_storage_move`. Misslyckas som `live_storage_move`, men aldrig med `conflict`. Ger `not_found` när dess plugin inte svarar något, och `bad_argument` för en stack som inte har exakt ett föremål.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 596 | 1.172 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_item_storage_move(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t kind, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `stack` | `bytes` | Stacken, med ett föremål. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Vad lagret innehåller. |
| `variant` | `bytes` | Resursvarianten: tom för energi. För ett föremål eller en vätska är den körtids-ID:t som little-endian `u32` och, om den har komponenter, en namnlös binär NBT-compound. |
| `amount` | `i64` | Det mesta som ska flyttas: antal föremål, droplets av en vätska eller energienheter. |
| `take` | `bool` | Om den tas ut, annars läggs den in. |

Resultat: `bytes`. Mängden som `i64` i little-endian, sedan stacken så som den är då, ingenting för en tom.

## live_mob_link

Läser vilken entitet en mobb håller sig till. Ger `not_found` när det inte finns någon eller den är borta, och `bad_argument` för en mobb som inte har en sådan koppling.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 597 | 1.175 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_mob_link(uint64_t ctx, uint64_t entity, uint32_t link, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levande mobb i en inläst chunk. |
| `link` | [`enum:LiveMobLink`](types.md#livemoblink) | Vilken koppling. |

Resultat: [`handle:entity`](README.md#handles). Den andra entiteten.

## live_mob_link_set

Ändrar vilken entitet en mobb håller sig till. En groda kan sikta med tungan på vilken annan entitet som helst i sin värld. En lama lämnar sin karavan och ställer sig bakom en annan lama som ingen följer än. Om någon redan följer den, eller om en annan plugin skyddar en lama som ändras, får du `conflict`. En lama som redan går bakom den här ger `bad_argument`. En evokers trollformel tar ett levande får, och ett huvud på en wither tar en levande mobb eller spelare. En koppling som bara kan läsas ger `unsupported`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 598 | 1.175 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_mob_link_set(uint64_t ctx, uint64_t entity, uint32_t link, uint64_t other);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levande mobb i en inläst chunk. |
| `link` | [`enum:LiveMobLink`](types.md#livemoblink) | Vilken koppling. |
| `other` | [`handle:entity`](README.md#handles) | Den andra entiteten, eller 0 för ingen. Kan vara nollhandtaget. |

Returnerar 0 vid framgång.

## live_mob_spot

Läser ett block som en mobb har i minnet. Ger `not_found` när den inte har något, och `bad_argument` för en mobb som aldrig har det.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 599 | 1.175 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_mob_spot(uint64_t ctx, uint64_t entity, uint32_t spot, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levande mobb i en inläst chunk. |
| `spot` | [`enum:LiveMobSpot`](types.md#livemobspot) | Vilket block. |

Resultat: [`layout:BlockPos`](types.md#blockpos). Blockets position.

## live_mob_spot_set

Ändrar ett block som en mobb har i minnet. En allay börjar dansa till en jukebox som är mindre än 10 block bort. Andra block ger `bad_argument`, och en allay utan AI eller i panik ger `conflict`. Tar du bort dess jukebox slutar den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 600 | 1.175 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_mob_spot_set(uint64_t ctx, uint64_t entity, uint32_t spot, const uint8_t* pos_ptr, size_t pos_len, uint32_t present);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levande mobb i en inläst chunk. |
| `spot` | [`enum:LiveMobSpot`](types.md#livemobspot) | Vilket block. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blocket, i mobbens värld. |
| `present` | `bool` | True för att använda `pos`, false för att ta bort det. |

Returnerar 0 vid framgång.

## live_raids

Läser räderna i en värld. En räd vars egen tick körs just nu är inte med.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 601 | 1.175 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_raids(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |

Resultat: [`layouts:LiveRaid`](types.md#liveraid). Räderna.

## live_raid_heroes

Läser vilka som har stridit i en räd och blir hjältar om spelarna vinner. Ger `not_found` för en räd som `live_raids` inte ger.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 602 | 1.175 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_raid_heroes(uint64_t ctx, uint64_t world, int32_t raid, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Rädens värld. |
| `raid` | `i32` | Rädens id. |

Resultat: [`layouts:Uuid`](types.md#uuid). Spelarna.

## live_raid_set

Ändrar en räds omennivå eller hur många vågor den har. Ger `not_found` för en räd som `live_raids` inte ger, `bad_argument` för ett tal den inte kan ha, och `conflict` för en räd som är över, för en omennivå under 2 när bonusvågen har kommit och när en annan plugin skyddar dess mitt.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 603 | 1.175 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_raid_set(uint64_t ctx, uint64_t world, int32_t raid, uint32_t what, int32_t value);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Rädens värld. |
| `raid` | `i32` | Rädens id. |
| `what` | [`enum:LiveRaidCount`](types.md#liveraidcount) | Vilket. |
| `value` | `i32` | Det nya värdet. |

Returnerar 0 vid framgång.

## live_player_mining

Prövar det valda föremålet mot ett block i spelarens värld. Returnerar `not_found` om chunken inte är helt inläst. Börjar inte bryta blocket.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.177 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_player_mining(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `x` | `i32` | Blockets X-koordinat. |
| `y` | `i32` | Blockets Y-koordinat. |
| `z` | `i32` | Blockets Z-koordinat. |

Resultat: [`layout:MiningPreview`](types.md#miningpreview). Verktygets regler och brythastigheterna med spelarens aktuella attribut och effekter.

## live_station_preview

Prövar de angivna staplarna mot aktuella recept utan att öppna en meny, ändra föremål, ge erfarenhet eller anropa ett insticksprogram. Om inget recept matchar får du en tom lista. Ett recept kan matcha utan att ge något föremål, till exempel när du applicerar samma rustningsdekoration två gånger. Begäran och svaret får vara högst 1 MiB vardera. Gränsen är 256 träffar. Om förhandsvisningen överskrider någon av gränserna får du `budget_exceeded` och ingen del av listan.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.177 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_station_preview(uint64_t ctx, uint64_t world, uint32_t station, const uint8_t* inputs_ptr, size_t inputs_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | En inläst värld. |
| `station` | [`enum:RecipeStation`](types.md#recipestation) | Arbetsstationen som ska prövas. |
| `inputs` | `bytes` | Skicka en stapel i Live-format för tillagning eller stenskärning. Vid bryggning skickar du först flaskan och sedan ingrediensen. För smide skickar du smidesmall, grundföremål och tillsats i den ordningen. Bara staplarna med smidesmallar och tillsatser får vara tomma. Skriv längden i byte före varje stapel som ett `u32`-värde med den minst signifikanta byten först. |

Resultat: `bytes`. Först kommer antalet träffar. För varje träff följer receptets ID i UTF-8, en namnlös sammansatt NBT-tagg och resultatstapeln i Live-format (tom om receptet inte ger något föremål). Varje fält föregås av sin längd i byte. Alla längder och antalet träffar anges som `u32` med den minst signifikanta byten först. Taggen innehåller `type`, den angivna ingrediensen `ingredient` eller de smidesfält som finns av `template`, `base` och `addition`, samt `result` eller `pattern`. Bryggrecept använder `input`, `reagent` och `output` i stället för fälten för smide eller tillagning. Vid tillagning får du även `cookingtime` i spelticks och `experience` som flyttal. Ignorera eventuella fält efter listan.

## live_entity_recovery

Läser genast av projektilerna som sitter i kroppen och skyddet mot upprepade träffar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 623 | 1.177 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_recovery(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En inläst spelare, en inläst mobb eller ett inläst rustningsställ. |

Resultat: [`layout:LivingRecovery`](types.md#livingrecovery). Aktuella antal, nedräkningar och skadetröskel.

## live_entity_recovery_edit

Uppdaterar återhämtningen direkt utan att träffa, förgifta eller skapa en projektil. Returnerar true om något ändrades.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 624 | 1.177 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_entity_recovery_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En inläst spelare, en inläst mobb eller ett inläst rustningsställ. |
| `patch` | [`layout:RecoveryPatch`](types.md#recoverypatch) | Fälten som ska ändras. |

Returnerar 1 för ja och 0 för nej.

## live_hook_state

Läser en fiskekrok i liveinstansen, med de liveändringar som gjorts innan. Drar inga slumptal och tittar inte på något block.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 627 | 1.177 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_hook_state(uint64_t ctx, uint64_t hook, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | En lokal fiskekrok. En som är borta ger `stale_handle`, en som en annan region behandlar ger `out_of_region` och en annan entitet ger `bad_argument`. |

Resultat: [`layout:FishingHook`](types.md#fishinghook). Kroken som den är nu.

## live_hook_timer_set

Ändrar nedräkningen för en krok som flyter, om det fortfarande är den som pluginen läste. Returnerar false om den redan har så många tick. Krokens egna tick fortsätter därifrån. Anropet drar inga slumptal och skickar inget meddelande om förloppet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 628 | 1.177 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_hook_timer_set(uint64_t ctx, uint64_t hook, uint32_t timer, int32_t expected, int32_t ticks);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Det nuvarande kastet för en fiskare som fortfarande kan fiska med det, i en inläst chunk. Ett kast som är borta eller inte längre är fiskarens ger `stale_handle`, ett som en annan region behandlar ger `out_of_region`, en chunk som inte är inläst ger `not_found` och en annan entitet ger `bad_argument`. Ett skydd, ett saknat spö, en lina som är längre än sin största längd eller en krok mitt i sin tick ger `conflict`. |
| `timer` | [`enum:FishingHookTimer`](types.md#fishinghooktimer) | Nedräkningen som pågår. `none` ger `bad_argument`. |
| `expected` | `i32` | Antal tick den har kvar. Om en annan nedräkning pågår eller den har ett annat antal kvar blir svaret `conflict`. |
| `ticks` | `i32` | Antal tick den ska ha kvar: minst 1 för `wait`, 1 till 80 för `approach` och 1 till `expected` för `bite`. |

Returnerar 1 för ja och 0 för nej.

## live_hook_restart

Avslutar nedräkningen för en krok som flyter, med ett eventuellt närmande eller napp, och drar en ny väntetid ur kastets intervall med krokens egna slumptal, minus spöets `lure` om det räknas. Blir det noll eller mindre pågår ingen nedräkning, och krokens nästa tick i vattnet drar igen. Inget missat napp meddelas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 629 | 1.177 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_hook_restart(uint64_t ctx, uint64_t hook, uint32_t timer, int32_t expected);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Det nuvarande kastet, med samma regler som för `live_hook_timer_set`. |
| `timer` | [`enum:FishingHookTimer`](types.md#fishinghooktimer) | Nedräkningen som pågår, eller `none`. |
| `expected` | `i32` | Antal tick den har kvar, 0 för `none`. Om det har ändrats blir svaret `conflict`. |

Returnerar 0 vid framgång.

## live_hook_edit

Väljer vad ett kast drar senare väntetider och närmanden ur, så länge linan är ute. Kontrollerar hela ändringen innan något ändras. Returnerar false om inget ändras. Nedräkningen som pågår fortsätter, och anropet drar inga slumptal.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 630 | 1.177 | live | `live` | `live` | versionstålig |

```c
int32_t calcite_v1_live_hook_edit(uint64_t ctx, uint64_t hook, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Det nuvarande kastet, med samma regler som för `live_hook_timer_set`. Kroken kan också vara i luften eller sitta fast i en entitet. |
| `patch` | [`layout:LiveHookEdit`](types.md#livehookedit) | Inställningarna som ska ändras. Värden utanför sina gränser ger `bad_argument`. |

Returnerar 1 för ja och 0 för nej.
