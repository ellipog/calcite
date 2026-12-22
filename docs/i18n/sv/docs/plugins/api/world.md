---
title: Världar
description: Funktionerna i calcite_v1 i gruppen world.
---

# Världar

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Världar, höjdkartor, ljud och partiklar, och världar som skapas under körning.

## world_by_name

En inläst värld efter dess dimensions id.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_world_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Dimensionen, som `minecraft:the_nether`. |

Resultat: [`handle:world`](README.md#handles). Världen.

## world_name

En världs dimensions-id.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 52 | 1.0 | region, global, worldgen | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_world_name(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |

Resultat: `str`. Id:t.

## world_create

Skapar eller läser in en värld under körning. Det returnerade handtaget börjar som väntande. Fråga det med `world_open_state`; världen publiceras vid den första tickbarriären efter en lyckad öppning. Om öppningen fortfarande förbereds kan handtaget förbli väntande längre än nästa tick.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 53 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Den nya dimensionens id, i pluginens namnrymd. |
| `settings` | `bytes` | En NBT-compound: strängen `dimension_type`, strängen `generator` (ett id för vanillas brusinställningar), long `seed`, valfri sträng `storage` (`anvil` som standard, eller namnet på en plugins `storage_claim`), och valfri sträng `source` (ett namn på en Anvil-mall, som bara används med `anvil` och när målet inte finns). |

Resultat: [`handle:world`](README.md#handles). Den väntande världen.

## world_unload

Ställer urladdning av en värld som pluginen skapat i kö till tickbarriären och returnerar pending. Fråga med det här anropet efter resultatet. Conflict betyder att världen är upptagen eller har spelare i sig; pluginen kan teleportera ut spelare och försöka igen. Ingen spelare flyttas, och framgång kräver en varaktig tömning till disk.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_world_unload(uint64_t ctx, uint64_t world, uint32_t save);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `save` | `bool` | Måste vara true; urladdning utan att spara stöds inte. |

Returnerar 0 vid framgång.

## world_top_y

Toppen av en kolumn enligt en av vanillas höjdkartor, från världen som den är medan anropet körs, som `block_get` läser den. En chunk har fyra höjdkartor, så `world_surface_wg` och `ocean_floor_wg`, som bara en chunk under generering har, returnerar `bad_argument`. Returnerar `out_of_region` för en annan värld eller en kolumn utanför den anropande regionen, `not_found` där kolumnens chunk inte är helt inläst, och `wrong_phase` i en behörighetsleverantörs anrop.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 55 | 1.0 | region | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_world_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `x` | `i32` | Blockets X, i den här regionen. |
| `z` | `i32` | Blockets Z, i den här regionen. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | Höjdkartan. |

Resultat: `i32`. Y ovanför det högsta matchande blocket.

## world_play_sound

Spelar ett ljud i den anropande regionens värld för spelare inom vanillas räckvidd för ljud. Positionen måste ligga i den anropande regionen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 56 | 1.0 | region | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_world_play_sound(uint64_t ctx, uint64_t world, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `sound` | [`handle:registry_entry`](README.md#handles) | Ljudhändelsen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Var. |
| `volume` | `f32` | Volym, 1 för normal. |
| `pitch` | `f32` | Tonhöjd, 1 för normal. |

Returnerar 0 vid framgång.

## world_particles

Visar partiklar inom vanillas vanliga räckvidd på 32 block. Positionen måste ligga i den anropande regionen. Partikeltyper som kräver alternativ returnerar `unsupported`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 57 | 1.0 | region | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_world_particles(uint64_t ctx, uint64_t world, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `particle` | [`handle:registry_entry`](README.md#handles) | Partikeltypen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Mittpunkten. |
| `spread` | [`layout:Vec3`](types.md#vec3) | Spridningen längs varje axel. |
| `count` | `i32` | Hur många. |
| `speed` | `f32` | Deras hastighet. |

Returnerar 0 vid framgång.

## world_open_state

Rapporterar om den begärda världen är väntande, publicerad eller misslyckad. En väntande eller misslyckad värld kan inte slås upp efter namn.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 170 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_world_open_state(uint64_t ctx, uint64_t world, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Handtaget som `world_create` returnerade. |

Resultat: [`enum:WorldOpenState`](types.md#worldopenstate). Utfallet vid den senaste tickbarriären.

## world_border

Läser den verkliga gränsen för en inläst värld, inklusive godtagna ändringar som ställts i kö i det här anropet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 190 | 1.1 | global | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_world_border(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den inlästa världen. |

Resultat: [`layout:WorldBorderState`](types.md#worldborderstate). Gränsens tillstånd.

## world_set_border_size

Ställer en ändring av den verkliga gränsens diameter i kö, som tillämpas vid tickbarriären efter ett lyckat anrop.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 191 | 1.1 | global | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_set_border_size(uint64_t ctx, uint64_t world, double diameter, int32_t ticks);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den inlästa världen. |
| `diameter` | `f64` | Måldiameter i block, från 1 till 59999968. |
| `ticks` | `i32` | Varaktighet i tickar, eller noll för en omedelbar ändring. |

Returnerar 0 vid framgång.

## world_set_border_center

Ställer en ändring av den verkliga gränsens mittpunkt i kö, som tillämpas vid tickbarriären efter ett lyckat anrop.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 192 | 1.1 | global | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_set_border_center(uint64_t ctx, uint64_t world, double x, double z);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den inlästa världen. |
| `x` | `f64` | Mittpunktens X i block, inom 29999984 från noll. |
| `z` | `f64` | Mittpunktens Z i block, inom 29999984 från noll. |

Returnerar 0 vid framgång.

## world_set_pvp

Ställer den valda världens växel för strid mellan spelare i kö till tickbarriären.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 193 | 1.1 | global | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_set_pvp(uint64_t ctx, uint64_t world, uint32_t enabled);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den inlästa världen. |
| `enabled` | `bool` | Om den är påslagen. |

Returnerar 0 vid framgång.

## world_set_spawning

Ställer den valda världens åsidosättning av regeln spawn_mobs i kö till tickbarriären.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 194 | 1.1 | global | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_set_spawning(uint64_t ctx, uint64_t world, uint32_t enabled);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den inlästa världen. |
| `enabled` | `bool` | Om den är påslagen. |

Returnerar 0 vid framgång.

## world_set_difficulty

Sätter den valda världens svårighetsgrad. Tillämpas vid tickbarriären.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 195 | 1.1 | global | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_set_difficulty(uint64_t ctx, uint64_t world, int32_t difficulty);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den inlästa världen. |
| `difficulty` | `i32` | 0 fredlig, 1 lätt, 2 normal eller 3 svår. |

Returnerar 0 vid framgång.

## world_set_time

Sätter den valda världens standardklocka. Tillämpas vid tickbarriären.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 196 | 1.1 | global | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_set_time(uint64_t ctx, uint64_t world, int32_t ticks);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den inlästa världen. |
| `ticks` | `i32` | Icke-negativt antal förflutna klocktickar. |

Returnerar 0 vid framgång.

## world_set_weather

Sätter den valda världens väder. Tillämpas vid tickbarriären.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 197 | 1.1 | global | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_set_weather(uint64_t ctx, uint64_t world, int32_t weather, int32_t ticks);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den inlästa världen. |
| `weather` | `i32` | 0 klart, 1 regn eller 2 åska. |
| `ticks` | `i32` | Positiv varaktighet i tickar. |

Returnerar 0 vid framgång.

## world_snapshot

Laddar ur en tom dynamisk Anvil-värld med en varaktig sparning och ersätter dess enda ögonblicksbild utanför ticken. Fråga med samma anrop efter `pending`. Öppna världen igen efter namn när det är klart. Returnerar `unsupported` medan `rescue-journal` är på, vilket är standard.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 199 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_world_snapshot(uint64_t ctx, uint64_t world);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Pluginens dynamiska Anvil-värld. |

Returnerar 0 vid framgång.

## world_rollback

Laddar ur en tom dynamisk Anvil-värld och återställer dess ögonblicksbild utanför ticken. Fråga med samma anrop efter `pending`. Öppna världen igen efter namn när det är klart. Returnerar `unsupported` medan `rescue-journal` är på, vilket är standard.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 200 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_world_rollback(uint64_t ctx, uint64_t world);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Pluginens dynamiska Anvil-värld. |

Returnerar 0 vid framgång.

## world_delete

Laddar ur och raderar en tom dynamisk Anvil-värld och dess ögonblicksbild utanför ticken. Fråga med samma anrop efter `pending`. Mallen är oförändrad. Returnerar `unsupported` medan `rescue-journal` är på, vilket är standard.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 201 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_world_delete(uint64_t ctx, uint64_t world);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Pluginens dynamiska Anvil-värld. |

Returnerar 0 vid framgång.

## terrain_top_y

Läser en kolumn i en aktiv höjdkarta i en publicerad världs färdiga chunk, även utanför den anropande regionen. Returnerar pending om chunken inte är färdig. Läser aldrig in terräng. Höjdkartor från världsgenereringen godtas inte.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 225 | 1.5 | region, global | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_terrain_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Målvärlden. |
| `x` | `i32` | Blockets X, inom världens gränser. |
| `z` | `i32` | Blockets Z, inom världens gränser. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | Den aktiva höjdkartan. |

Resultat: `i32`. Y ovanför det högsta matchande blocket.

## terrain_request

Ställer en tillfällig inläsningsbiljett för en målchunk i kö efter ett lyckat anrop. Gäller vid en senare tick; ingen spelare flyttas. Framgång betyder inte att chunken är redo. Fråga terrain_top_y eller terrain_block_get. Returnerar budget_exceeded när väntande och aktiva biljetter når servergränsen plugin-terrain-tickets, som är 16 som standard.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 226 | 1.5 | region, global | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_terrain_request(uint64_t ctx, uint64_t world, int32_t x, int32_t z);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Målvärlden. |
| `x` | `i32` | Blockets X, inom världens gränser. |
| `z` | `i32` | Blockets Z, inom världens gränser. |

Returnerar 0 vid framgång.

## world_restore

Ställer en villkorlig återställning av relaterade block, släppta föremål och spelarplatser i kö. Kräver också `action_audit` och en prenumeration på `world_restore_result`. När nästa tick startar jämför servern varje block, föremål och plats som planen förväntar sig med världen och ändrar sedan alla eller inga. Returnerar `conflict` för en plan som skulle lämna mer av ett föremål än den hittar, `bad_argument` för en felaktig plan eller flaggor som skulle låta en behållare spilla, `out_of_region` för ett block utanför den anropande regionen, `budget_exceeded` över 4 096 poster eller 1 MiB i ett anrop eller med 256 väntande återställningar, och `wrong_phase` där `block_set` skulle göra det.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 230 | 1.5 | region | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_restore(uint64_t ctx, uint64_t world, const uint8_t* plan_ptr, size_t plan_len, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den anropande regionens värld. |
| `plan` | `bytes` | Planen som ett NBT-compound. Se guiden för världar och block. |

Resultat: `i64`. Ett pluginlokalt begäransnummer. Bara `world_restore_result` säger om något ändrades.
