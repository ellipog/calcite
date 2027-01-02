---
title: Världar
description: Skapa, kopiera, spara och återställ världar, ställ in tid, väder, gräns och svårighetsgrad, och spela upp ljud och partiklar.
---

# Världar

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Världar, höjdkartor, ljud och partiklar, och världar som skapas under körning.

## world_by_name

En inläst värld efter dess dimensions id.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_world_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Dimensionen, som `minecraft:the_nether`. |

Resultat: [`handle:world`](README.md#handles). Världen.

## world_name

En världs dimensions-id. En stängd värld har det fortfarande i sin `world_unload` och i `player_change_world` för spelare som var tvungna att lämna den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 52 | 1.0 | region, global, worldgen, server, live | ingen | `core` | versionstålig |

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
| 53 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Den nya dimensionens id, i pluginens namnrymd. |
| `settings` | `bytes` | En NBT-compound: strängen `dimension_type`, strängen `generator` (ett id för vanillas brusinställningar eller `minecraft:flat`), long `seed`, valfri sträng `storage` (`anvil` som standard, eller namnet på en plugins `storage_claim`), och valfri sträng `source` (ett namn på en Anvil-mall, som bara används med `anvil` och när målet inte finns). Från API 1.11 kan strängen `like` namnge en laddad värld i stället för `dimension_type`, `generator` och `seed`. Den nya världen genereras då som den, utan att pluginen får veta fröet. Från API 1.186 kopierar `source_area`, en int-array med minsta x och z och största x och z i block, bara de regionfiler i mallen som har ett block i det området. Resten genereras, och mallens tvångsladdade chunkar följer inte med. Det ignoreras när världen redan finns, precis som `source`. Från API 1.188 kopierar den valfria strängen `snapshot` en ögonblicksbild till en ny Anvil-värld i samma namnrymd med matchande inställningar och utan leverantörslåsningar (till exempel `vault:arena`); äldre servrar ignorerar den. För `minecraft:flat` krävs `flat` med `biome` och `layers`. Vid brusgenerering kan `biome` ange en fast biom. Båda stöder `structures` (`0b` eller `1b`). Utelämna dessa alternativ med `like` och behåll värdena när världen öppnas igen. |

Resultat: [`handle:world`](README.md#handles). Den väntande världen.

## world_unload

Ställer urladdning av en värld som pluginen skapat i kö till tickbarriären och returnerar pending. Fråga med det här anropet efter resultatet. Conflict betyder att världen är upptagen eller har spelare i sig; pluginen kan teleportera ut spelare och försöka igen. Ingen spelare flyttas, och framgång kräver en varaktig tömning till disk.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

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
| 55 | 1.0 | region, server, live | ingen | `core` | versionstålig |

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
| 56 | 1.0 | region, server, live | ingen | `core` | versionstålig |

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

Visar partiklar inom vanillas vanliga räckvidd på 32 block. Positionen måste ligga i den anropande regionen. Partikeltyper med alternativ returnerar `unsupported`: visa dem med `particle_show`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 57 | 1.0 | region, server, live | ingen | `core` | versionstålig |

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
| 170 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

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
| 190 | 1.1 | global, server, live | ingen | `core` | versionstålig |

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
| 191 | 1.1 | global, server, live | `world_write` | `core` | versionstålig |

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
| 192 | 1.1 | global, server, live | `world_write` | `core` | versionstålig |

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
| 193 | 1.1 | global, server, live | `world_write` | `core` | versionstålig |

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
| 194 | 1.1 | global, server, live | `world_write` | `core` | versionstålig |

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
| 195 | 1.1 | global, server, live | `world_write` | `core` | versionstålig |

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
| 196 | 1.1 | global, server, live | `world_write` | `core` | versionstålig |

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
| 197 | 1.1 | global, server, live | `world_write` | `core` | versionstålig |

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

Laddar ur en tom dynamisk Anvil-värld med en varaktig sparning och ersätter dess enda ögonblicksbild utanför ticken. Fråga med samma anrop efter `pending`. Öppna världen igen efter namn när det är klart.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 199 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_world_snapshot(uint64_t ctx, uint64_t world);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Pluginens dynamiska Anvil-värld. |

Returnerar 0 vid framgång.

## world_rollback

Laddar ur en tom dynamisk Anvil-värld och återställer dess ögonblicksbild utanför ticken. Fråga med samma anrop efter `pending`. Öppna världen igen efter namn när det är klart. Efter `io_error` är världens filer som de var.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 200 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_world_rollback(uint64_t ctx, uint64_t world);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Pluginens dynamiska Anvil-värld. |

Returnerar 0 vid framgång.

## world_delete

Laddar ur och raderar en tom dynamisk Anvil-värld och dess ögonblicksbild utanför ticken. Fråga med samma anrop efter `pending`. Mallen är oförändrad. Efter `io_error` är världens filer som de var.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 201 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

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
| 225 | 1.5 | region, global, server, live | ingen | `core` | versionstålig |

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
| 226 | 1.5 | region, global, server, live | `world_write` | `core` | versionstålig |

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
| 230 | 1.5 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_restore(uint64_t ctx, uint64_t world, const uint8_t* plan_ptr, size_t plan_len, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den anropande regionens värld. |
| `plan` | `bytes` | Planen som ett NBT-compound. Se guiden för världar och block. |

Resultat: `i64`. Ett pluginlokalt begäransnummer. Bara `world_restore_result` säger om något ändrades.

## world_changes_watch

Anger vad denna plugin bevakar av en världs ändringar. Så länge någon plugin bevakar sparar servern varje ändring av ett block, och på begäran av vad behållare och andra blockentiteter innehåller och av vad som händer med varje föremål på marken, vad som än gjorde den, i den ordning de skedde. Det börjar vid nästa tick, ersätter vad pluginen bevakade där förut, behålls vid omladdning och slutar när pluginen laddas ur eller stängs av. Läs ändringarna med `world_changes_read`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 258 | 1.11 | region, global, server, live | `action_audit` | `core` | versionstålig |

```c
int32_t calcite_v1_world_changes_watch(uint64_t ctx, uint64_t world, uint32_t kinds);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `kinds` | `u32` | 1 för block, plus 2 för platser i behållare och blockentitetsdata, 4 för föremål på marken och 8 för ramar, tavlor, rustningsställ, båtar, gruvvagnar och End-kristaller, eller 0 för att sluta. Från API 1.42 lägger du till 16 för varje plats i det som ramar, rustningsställ, båtar med kista, gruvvagnar med kista och tratt och enderkistor rymmer, vilket har 8 med sig. En äldre server nekar 16 med `bad_argument`. |

Returnerar 0 vid framgång.

## world_changes_read

Läser en sida av de sparade ändringarna i en bevakad värld, äldst först, utan att förbruka dem för andra plugins. Att be om ändringar från ett nummer säger att denna plugin är klar med dem före det; servern glömmer dem när alla plugins som bevakar världen är klara. Den sparar högst 262 144 ändringar eller 32 MiB data och kastar de äldsta därutöver, som sidan räknar som missade. En ny logg börjar när servern startar, när världen laddas in igen och när en plugin börjar bevaka en värld som ingen bevakade. Ett nummer från en tidigare logg ger en sida från den äldsta ändringen som finns kvar och 9 223 372 036 854 775 807 missade, eftersom ingen räknade vad som ändrades däremellan. Returnerar `not_found` för en värld som denna plugin inte bevakar än och `wrong_phase` i ett anrop som inte kan läsa världen. En sida har också med de slags ändringar som bara en annan plugin har bett om, och senare servrar kan få fler slag, så hoppa över dem du inte känner till.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 259 | 1.11 | region, global, server, live | `action_audit` | `core` | versionstålig |

```c
int32_t calcite_v1_world_changes_read(uint64_t ctx, uint64_t world, int64_t from, int32_t most, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `from` | `i64` | Numret på den första ändringen att läsa, från förra sidan, eller 0 för den äldsta, utan något missat. |
| `most` | `i32` | Högst så många ändringar, från 1 till 16 384. En sida är högst 1 MiB, eller en enda större ändring. |

Resultat: `bytes`. Little-endian: `i64`-numret att läsa vidare från, `i64`-numret på den första ändringen här, antalet missade (`i64`), antalet som väntar (`i64`) och `i32`-antalen ändringar och orsaker. Varje ändring är 56 byte: speltid `i64`, x, y, z `i32`, gammalt och nytt blocktillstånd `u32`, plats `i32` eller -1, slag `i32` (0 ett block, 1 blockentitetsdata, 2 en plats, 3 ett föremål som hamnar i världen, 4 taget av en spelare, mobb eller tratt, 5 sammanslaget med ett annat, 6 förlorat, 7 en ram, tavla, ett rustningsställ, en båt, gruvvagn eller End-kristall uppsatt, 8 en som är borta, 9 en plats i det som en entitet eller en enderkista rymmer), indexet `i32` för orsaken, längderna `i32` på datan före och efter, och 8 nollbyte. Varje orsak är orsaken `i32`, flaggor `i32` (1 har en aktör, 2 har en plats), aktörens UUID som två `i64`, x, y, z `i32` den kom från och sedan entitetstypen och plugin-ID:t, vart och ett med längd `i32` och UTF-8. Därefter följer varje ändrings data före och efter, i ordning, som NBT. För ett föremål är datan efter högen, och datan före är i stället två UUID:n, vart och ett som två `i64`: först dess eget, sedan UUID:t för spelaren eller mobben som kastade det för slag 3 och för det som det slogs ihop med för slag 5, eller nollor. Orsakerna är de i `world_guards_set` samt 0 något annat, 1 en spelare, 2 en plugin, 3 ett kommando, med spelaren som körde det som aktör, 19 en tratt, 28 redstone, 29 en portal och 30 ett föremål som låg för länge. Typ 7 och 8 ger entitetens UUID som ett föremåls och entitetens data som efter. Slag 9 har som data före innehavarens UUID som två `i64`, dess entitetstyp som en längd `i32` och UTF-8, och sedan stapeln som NBT, tom för ingen, och som data efter stapeln. En enderkistas innehavare är dess spelare, där spelaren är, som `minecraft:player`. En ram har plats 0, och dess blocktillstånd är hur långt föremålet var och är vridet, från 0 till 7. Ett rustningsställs platser är 0 huvudhand, 1 den andra handen, 2 fötter, 3 ben, 4 bröst och 5 huvud. När 16 begärts finns det som en entitet rymde när den gick sönder i datan för dess slag 8 och har inga egna ändringar.

## world_guards_set

Ersätter boxarna i en värld som denna plugin skyddar. Servern nekar själv det en box förbjuder, utan att anropa pluginen, på varje tråd som kör världen, och fortsätter om pluginen stängs av efter ett fel eller av sin budget. Boxarna gäller från nästa tick tills de ersätts eller pluginen laddas ur. En omladdning behåller dem, och det gör en omstart också: de sparas med världen och gäller före dess första tick. Boxarna för en plugin som inte är där väntar på den. Bland en plugins boxar avgör den med högst prioritet som säger något om en orsak, och ett nekande vinner vid lika; ingen box kan tillåta det en annan plugins box nekar. Orsakerna en box kan nämna är 2 det en annan plugin ändrar, 3 det ett kommando ändrar, 4 TNT, 5 creepers, 6 eldklot, 7 wither, 8 andra explosioner, 9 eld som sprider sig, 10 eld som bränner bort block, 11 lava som tänder eld, 12 blixtar, 13 vatten, 14 lava, 15 lava eller vatten som blir sten eller is, 16 kolvar, 17 fallande block, 18 utskjutare, 20 mobbar, 21 växt, även med benmjöl, 22 gräs, svamp och sculk som sprider sig, 23 löv, koraller, gräs och nylium som dör, 24 snö och is som bildas, 25 snö och is som smälter, 26 åkerjord som torkar och 27 koppar som ärgas. Kod 29 gäller tändning av en Netherportal. Ett förbud på en enda plats innanför ramen stoppar hela portalen. Elden är utgångspunkten. Fyra till är inte blockändringar: 32 en spelare som skadar en annan när någon av dem är i boxen, 33 mobbar som uppstår av sig själva eller från en mobbskapare, 34 all skada på en spelare och 35 ramar, tavlor, rustningsställ, farkoster och End-kristaller som skadas av en projektil, en mobb eller en explosion. Resten är det spelare gör, som en box nekar alla utom sina medlemmar: 36 att förstöra block, det som hänger, ställ och farkoster, 37 att placera eller ändra dem, 38 att använda dörrar, knappar, spakar, sängar och arbetsbänkar, 39 att öppna det som rymmer föremål, fast boken på en läspulpet får läsas, 40 att använda mobbar och farkoster, 41 att skada djur, 42 att skada monster, 43 att trampa sönder åkerjord, sköldpaddsägg och is, 44 tryckplattor, snubbeltrådar och stora droppblad, 45 att gå in i boxen och 46 ut ur den, till fots, ridande, genom en portal eller flyttad av en annan plugin, 47 att släppa föremål, 48 att plocka upp dem och 49 en enderpärla eller körfrukt därifrån eller dit. Detsamma gäller 53, att komma till boxen med ett kommandos teleportering, genom att ansluta eller genom att återuppstå. Den som skulle ansluta eller återuppstå där hamnar vid världens startpunkt, även om en box nekar det också. En spelares skott mot ett block räknas som spelarens egen handling, även när spelaren har lämnat, och det gäller också när det spelaren rider på går över något av 44. Skott från en utskjutare eller en mobb och släppta föremål är ingens. Medlemmar slipper också 2 och 3, och ingen box stoppar sin egen plugin. De sista är 50 en spelare som skadas av ett fall, 51 en spelare som skadas av en mobb, 52 monster som uppstår där andra mobbar får, 54 att läka av mat eller i fridfullt läge och 55 att bli hungrig, de två sista även för medlemmar. Både 2 och 3 omfattar att lägga till, flytta, skada och ta bort andra entiteter än spelare, och att ändra deras data och föremål. En explosion som en box nekar skonar också ramarna, tavlorna, ställen, farkosterna och föremålen på marken i den. Allt som en box med en lista över typer säger gäller bara dem, eller allt utom dem, och resten lämnar den till boxarna under. Den får nämna 4 till 8, om entiteten som exploderar, som sängar och återuppståndelseankare inte har; 20, om mobben; 21, 22, 23 och 25, om blocket som växer, sprider sig, dör eller smälter, eller det som dess plats blir till; 24, om det som bildas; 33 och 52, om mobben; 35 och 40 till 42, om entiteten; 36, om blocket eller entiteten som förstörs; 37, om blocket som placeras eller ändras, entiteten som sätts upp eller ändras, eller föremålet som används där det har någon del i det, vilket det inte har när man ställer en repeterare, plockar bär eller vrider det som är i en ram; 38, 39, 43 och 44, om blocket, eller entiteten som öppnas; och 49, om föremålet. Ett namn gäller i alla register som har det, ett som inget av dem har gäller inget, och en tagg står för det den innehåller, även efter `/reload`. Boxar med samma nummer är en enda plats för det som kommer utifrån. Returnerar `bad_argument` för en felformad box, ett meddelande som är för långt för att visas, listor som är längre än de får vara eller någon annan orsak, och för en orsak som inte handlar om någon typ i en box med en lista över typer. Ett meddelande som är en textkomponent misslyckas som `player_send` gör: med `bad_layout` för byte som inte är NBT, `bad_argument` för en som inte är en komponent och `wrong_phase` innan servern kan läsa en.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 260 | 1.11 | region, global, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_guards_set(uint64_t ctx, uint64_t world, const uint8_t* boxes_ptr, size_t boxes_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `boxes` | `bytes` | Little-endian, högst 65 536 boxar och 8 MiB, eller inget för att inte skydda något. Först antalen `u32` av boxar, grupper, hörn och meddelanden, gruppen `u32` som ingen box nekar och antalet `u32` listor. Sedan 80 byte per box: lägsta x, y, z `i32`, högsta x, y, z `i32`, båda inne i boxen, prioriteten `i32`, gruppen `u32` av medlemmar, indexet `u32` för första hörnet i polygonen den är skuren till och antalet `u32` hörn, 3 till 1 024, eller 0 för hela boxen, meddelandet `u32` som en nekad spelare får se, märket `u32` som `player_boxes_changed` berättar om, eller 0, och sedan tre `u64`-masker med en bit per orsak, `1 << cause`: de nekade, de tillåtna och de som nekas bara när de kommer utifrån, som inte kan vara 2, 3, eller 36 eller mer, sedan listan `u32` över mobbarna som boxens 33 och 52 gäller, eller 0 för alla, listan `u16` över typerna som allt i boxen gäller, en av de första 4 096, plus 32 768 för allt utom dem, eller 0 för allt, och numret `u16` på boxarna som den är en enda plats med, eller 0. De två var 4 nollbyte före 1.40. Därefter varje grupp, ett antal `u32`, 4 nollbyte och spelarnas UUID:n som två `i64`; varje hörn, x, z `i32`; varje meddelande, en längd `u32` och UTF-8, högst 65 535 byte i Modified UTF-8, eller från 1.40, med längdens högsta bit satt, högst 64 KiB av en textkomponents NBT som `player_send` tar den; och varje lista, ett antal `u32` och ID:n skrivna som meddelandena, av entitetstyper för mobbar, och av block, entitetstyper och föremål, eller taggar med dem efter ett `#`, för typer. Använd `types` för att skydda en plugins egna mobbar mot angrepp från spelare. Precis som i 1.0 skyddar boxar utan `types` fortfarande objekt med `pickable` mot direkta slag och projektiler med `ACT_BREAK` och `ACT_PLACED_HURT`. Taggar och namn som `:bat` ger bara träff i `types`. Den gamla listan `mobs` använder fortfarande bara ID:n för entitetstyper när mobbar uppstår. Bara listor som `types` använder räknas mot gränsen på 65 536 namn per anrop, och varje delad lista räknas en gång. Grupper, meddelanden och listor räknas från 1, och 0 är inget. |

Returnerar 0 vid framgång.

## world_edit

Köar en redigering av hur många block, biom och entiteter som helst var som helst i en värld. Den börjar vid nästa tick, ändrar blocken i given ordning, högst `rate` per tick, laddar de chunkar den behöver när den når dem och fortsätter även om pluginen laddas ur. Block som ersätts släpper ingenting, vad de än innehåller. Ett block som inte är det väntade, eller som en annan plugins box nekar, lämnas som det är och räknas som en konflikt. Följ den och hämta raderna som ångrar den med `world_edit_read`. Serverns ändringar visar pluginen och `actor` som orsak. En redigering som pågår när servern stoppas slutförs inte senare, och en vars ångerrader inte får plats längre stannar där. Sätt bit 30 i `flags` för att kunna ångra båda så långt de kom. En redigering med den biten stannar också om dess plugin stängs av. Får dess rader inte plats väntar den i upp till en minut på att pluginen läser vidare. En redigering som sparar ångerrader lämnar blocket kvar och räknar ett fel om den inte kan skriva blockentitetens NBT. Bara med bit 30 satt hoppar den också över ett block eller en entitet och räknar ett fel om ångerraden och sidhuvudet på 64 byte tillsammans skulle överskrida 1 MiB. Returnerar `budget_exceeded` med 64 MiB av pluginens redigeringar och ångerrader i världen, och `bad_argument` för felformade rader, ett okänt blocktillstånd eller en höjd utanför världen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 261 | 1.11 | region, global, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_edit(uint64_t ctx, uint64_t world, uint32_t flags, int32_t rate, int64_t actor_most, int64_t actor_least, const uint8_t* rows_ptr, size_t rows_len, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `flags` | `u32` | `BLOCK_UPDATE_*`-flaggor för varje block, som för `block_set`. Bit 31 sparar inga ångerrader. Bit 30, från API 1.31, låter `world_edit_read` ge dem medan redigeringen pågår, och kan inte användas med bit 31. En äldre server nekar den med `bad_argument`. |
| `rate` | `i32` | Högst så många block per tick, från 1 till 65 536. En världs redigeringar delar på 65 536. Åtta block som lämnas som de var räknas som ett. |
| `actor_most` | `i64` | Den mest signifikanta halvan av UUID:t för spelaren den görs åt, eller 0. |
| `actor_least` | `i64` | Den minst signifikanta halvan, eller 0. |
| `rows` | `bytes` | Blocken, little-endian: x, y, z `i32`, tillståndet `u32` som väntas där nu eller 0xFFFFFFFF för vilket som helst, tillståndet `u32` att sätta och sedan längden `i32` på blockentitetens data och den datan som en NBT-compound. En negativ längd är en annan sorts rad: -1 sätter en linje av block, följd av antalet `i32` österut; -2 sätter ett biom, där tillståndet är biomets register-ID, i så många celler på 4 x 4 x 4 uppåt som `i32` därefter säger; -3 lägger till en entitet, följd av längden `i32` på dess NBT och själva NBT:n; och -4 tar bort en entitet och allt som rider på den utom spelare, följd av dess UUID som två `i64`. -6 sätter en box: 12, sedan tre storlekar `i32`, österut, uppåt och söderut, på högst 268 435 456 block totalt. Den går chunk för chunk, och i var och en österut, söderut och sedan uppåt. -7 namnger en uppsättning tillstånd och -8 en blandning av dem, för raderna efter den i det här anropet: ett nummer från 0 till 63 som x, 0 som y och z, längden `i32` på resten, sedan 1 till 4 096 par av `u32`. En uppsättnings par är det första och det sista tillståndet i varje intervall, och dess väntade tillstånd är 0 för dem eller 1 för alla utom dem, och dess tillstånd 0. En blandnings par är ett tillstånd och hur mycket det väger, minst 1 och 2 147 483 647 totalt, och dess väntade tillstånd och tillstånd är den låga och den höga halvan av en seed. Ett block, en linje eller en box har då 0xC0000000 plus numret på en uppsättning som väntat tillstånd, eller plus det på en blandning som det att sätta, men inte med en blockentitets data. Ett block som en uppsättning utelämnar gås igenom och är inte en konflikt. En blandning väljer bara efter blockets plats och seeden, likadant i alla versioner. Att namnge en räknas mot `rate` som lika många block som den har par. Från API 1.33 sätter -9 platser i behållaren där och lämnar de andra och blocket, fast en mejslad bokhylla, en jukebox och en läspulpet då visar i sitt tillstånd vad de rymmer: 0 som tillståndet att sätta, längden `i32` på resten, och sedan för var och en av 1 till 256 platser, ingen av dem två gånger, dess nummer `i32`, längden `i32` på stapeln som väntas i den eller -1 för vilken som helst, längden `i32` på stapeln att lägga där, och båda som NBT-compounds utan plats, som `world_changes_read` ger dem, eller tomma för ingen. Plats -1 är det som blockentiteten har utöver föremål, som en skylts text eller en jukebox skiva. Varje plats räknas som ett block. En loot-tabell i plats -1 misslyckas, eftersom looten skulle ta platsen för allt som behållaren rymmer. En plats som inte rymmer det som väntas är en konflikt, liksom alla när det inte finns någon blockentitet där eller looten inte har slumpats fram ännu, och en som inte skulle behålla stapeln misslyckas. En stapel är inte ett föremål som skapas eller förloras, så ingen händelse frågar om den. -5 placerar raderna efter den, fram till nästa -5: 0 som längden, och som väntat tillstånd en `BlockMirror` och som tillstånd en `BlockRotation`. De speglas, vrids sedan runt blocket vid 0, 0, 0 och flyttas sedan med dess x, y och z. Det gäller även blocks tillstånd och entiteter, och en entitet upp och ner förblir upprätt, utom ramar och tavlor. Biom hamnar i cellen där deras hörn landar. Ett väntat tillstånd jämförs som det gavs, och -4 ändras inte. En sådan rad får komma utöver 1 MiB. En äldre server nekar en redigering med någon av dessa med `bad_argument`. |

Resultat: `i64`. Redigeringens nummer.

## world_edit_read

Hur långt en av pluginens redigeringar har kommit och, när den är klar, raderna som ångrar den, med det senast ändrade blocket först. Ge raderna till `world_edit` för att ångra; varje rad väntar sig blocket som redigeringen lämnade, så det som ändrats sedan dess står kvar. En redigering köad med bit 30 i `flags`, eller en kopia med 4 i `kinds`, ger sina rader även medan den pågår, i den ordning den gjorde dem, så det som ångrar den är de raderna från den sista till den första. En rad ändras aldrig när den väl kan läsas, och en ticks rader kan läsas från paketfasen i den ticken. Att läsa en sådan redigering från ett tal över 0 säger att den här pluginen har raderna före det, som servern glömmer om anropet lyckas, och de räknas inte längre mot de 64 MiB. En läsning från före den första raden som finns kvar ger inga rader, bara talet att fortsätta från. Medan servern är pausad utan spelare väntar en sådan redigering, eftersom ingen plugin anropas. En avslutad redigering sparas i 12 000 ticks. Returnerar `not_found` för alla andra redigeringar och i den tick den köas. För en kopia från `world_copy` ger den det som kopierades.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 262 | 1.11 | region, global, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_edit_read(uint64_t ctx, uint64_t world, int64_t edit, int64_t from, int32_t most, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `edit` | `i64` | Redigeringens nummer. |
| `from` | `i64` | Hur många rader att hoppa över, från förra sidan, eller 0. |
| `most` | `i32` | Högst så många ångerrader, från 0 till 65 536. En sida är högst 1 MiB. Bara redigeringar och kopior utan strömning kan ge en större rad för sig. |

Resultat: `bytes`. Little-endian: tillståndet `i32` (0 väntar, 1 pågår, 2 klar, 3 stoppad), antalet `u32` konflikter som en annan plugins box nekade, som stannar vid sitt maximum och är 0 i byte 4 till 7 om inte redigeringen har bit 30 satt (från API 1.31), och sedan som `i64` antalet genomgångna block, alla block, de ändrade, konflikter, de som misslyckades, hur många ångerrader att hoppa över nästa gång och hur många det finns totalt, även de glömda. Sedan följer ångerraderna som `world_edit` tar dem.

## world_edit_end

Stoppar en av pluginens redigeringar där den är när nästa tick börjar och behåller raderna som ångrar det den gjort, eller glömmer en som är klar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 263 | 1.11 | region, global, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_edit_end(uint64_t ctx, uint64_t world, int64_t edit);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `edit` | `i64` | Redigeringens nummer. |

Returnerar 0 vid framgång.

## world_copy

Köar en kopia av en box var som helst i en värld till rader som `world_edit` tar emot. Den börjar i nästa tick, läser högst `rate` block per tick och laddar chunkarna den behöver när den når dem, en efter en. Följ den med `world_edit_read`, som ger raderna när den är klar, det först kopierade först, och glöm den med `world_edit_end`. Det som ändras bakom den medan den går är inte med. För att klistra in dem någon annanstans lägger du samma förskjutning till platsen i varje rad eller, från API 1.34, sätter en rad -5 före dem, som också kan spegla och vrida dem. En kopia som skulle uppta mer än 64 MiB tillsammans med pluginens redigeringar stannar där, så läs en större medan den pågår, med 4 i `kinds`. Med 4 i `kinds` stannar kopieringen före en rad som tillsammans med sidhuvudet på 64 byte skulle överskrida 1 MiB. Returnerar `budget_exceeded` för fler än 268 435 456 block eller utan plats kvar, och `bad_argument` för en box med hörnen åt fel håll eller utanför världen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 264 | 1.11 | region, global, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_copy(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint32_t kinds, int32_t rate, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Boxen, med båda hörnen i den. |
| `kinds` | `u32` | Vad som kopieras utöver block och blockentitetsdata: 1 för biom, 2 för entiteter utom spelare. Lägg till 4, från API 1.31, för att läsa raderna medan den pågår, som `world_edit_read` säger. En äldre server nekar det med `bad_argument`. |
| `rate` | `i32` | Högsta antalet block att läsa per tick, från 1 till 65 536. En världs redigeringar och kopior delar på 65 536. |

Resultat: `i64`. Kopians nummer, som för en redigering.

## particle_show

Visar partiklar av alla vanillas typer, med de alternativ som `/particle` tar, till exempel färgen för `minecraft:dust` eller blocket för `minecraft:block`. Positionen måste ligga i den anropande regionen om inte `player` anges. Returnerar `bad_argument` för en typ eller alternativ som vanilla inte kan läsa eller ett föremål som inte kan skickas, och `unsupported` för en partikeltyp som ett plugin har registrerat.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 276 | 1.18 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_particle_show(uint64_t ctx, uint64_t world, const uint8_t* particle_ptr, size_t particle_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed, uint32_t flags, uint64_t player);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `particle` | `bytes` | En namnlös binär NBT-compound: `type` och typens alternativ, som i `/particle`. Från 1.193 även `speeds`, tre flyttal för axlarna i stället för `speed`, och `randomization`, som är `default`, `alternative` eller `alternative_with_speed`. |
| `at` | [`layout:Vec3`](types.md#vec3) | Mittpunkten. |
| `spread` | [`layout:Vec3`](types.md#vec3) | Spridningen längs varje axel. |
| `count` | `i32` | Hur många. Med 0 visas en partikel som rör sig längs `spread` med hastigheten `speed`. |
| `speed` | `f32` | Deras hastighet. |
| `flags` | [`enum:ParticleFlag`](types.md#particleflag) | Bitar från `ParticleFlag`, eller 0. Andra bitar returnerar `bad_argument`. |
| `player` | [`handle:player`](README.md#handles) | Den enda spelare som får dem. Spelaren måste vara i den här regionen och i `world`. Null för alla spelare inom 32 block, eller 512 med `force`. Kan vara nollhandtaget. |

Returnerar 0 vid framgång.

## chunk_loaded

Om en chunk i en inläst värld är inläst, så att dess block kan läsas. Läser inte in något: be om en chunk med `terrain_request`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 279 | 1.20 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_chunk_loaded(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `chunk_x` | `i32` | Chunkens X. |
| `chunk_z` | `i32` | Chunkens Z. |

Returnerar 1 för ja och 0 för nej.

## chunk_load

Laddar en chunk innan anropet returnerar, och skapar den om den inte finns, så att blocken kan läsas. Servern väntar på den, som Paper gör, och den tiden räknas inte mot pluginets budgetar. Ger 0 när servern inte kan vänta, till exempel för en händelse mitt i en entitets tick eller medan en chunk laddas in eller ur, eller när en tick har väntat 15 sekunder på pluginernas filer och chunkar, mindre när `crash-hang-seconds` eller `max-tick-time` är under 25 sekunder: chunken kan finnas där i en senare tick. Chunken hålls inte kvar: den kan laddas ur igen några tick senare. Bara WebAssembly-plugins kan vänta på en: en native plugin får `unsupported` för en chunk som inte är inläst, och begär den med `terrain_request`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 291 | 1.20 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_chunk_load(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `chunk_x` | `i32` | Chunkens X. |
| `chunk_z` | `i32` | Chunkens Z. |

Returnerar 1 för ja och 0 för nej.

## world_uuid

En världs eget UUID, detsamma efter en omstart: det Bukkit lämnade i `uid.dat` i världens mapp, eller ett som görs av världens seed och dimension.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 295 | 1.20 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_world_uuid(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |

Resultat: [`layout:Uuid`](types.md#uuid). UUID:t.

## world_sound

Spelar ett ljud för alla spelare som är nära nog att höra det, med samma slags namn som i `player_sound`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 298 | 1.20 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_world_sound(uint64_t ctx, uint64_t world, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen, den här regionens. |
| `sound` | `str` | Ljudets ID. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | Reglaget det spelas under. |
| `at` | [`layout:Vec3`](types.md#vec3) | Var. |
| `volume` | `f32` | Volym, 1 för normal. Över 1 hörs det längre bort. |
| `pitch` | `f32` | Tonhöjd, 1 för normal. |

Returnerar 0 vid framgång.

## world_state

Läser tiden, vädret, svårighetsgraden och inställningarna i en inläst värld, inräknat det som det här anropet har satt med `world_set_*`. Månen följer en tid som satts i det här anropet först när den har tillämpats. `server_tick` ger speltiden, som alla världar delar. Ger `stale_handle` för en värld som inte är inläst, `pending` för en som fortfarande öppnas, `io_error` för en som inte kunde öppnas, `bad_handle` för ett handtag som inte är en världs och `wrong_phase` medan pluginen laddas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 422 | 1.23 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_world_state(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den inlästa världen. |

Resultat: [`layout:WorldState`](types.md#worldstate). Världens tillstånd.

## world_game_rule

Läser en spelregel i en inläst värld. Världarna delar regler, men `pvp` och `spawn_mobs` ger det som `world_set_pvp` och `world_set_spawning`, eller `/gamerule` i en värld som en plugin har skapat, har satt för den här världen. Ger `not_found` för en regel som servern inte har, eller en vars experiment är avstängt, `stale_handle` för en värld som inte är inläst, `pending` för en som fortfarande öppnas, `io_error` för en som inte kunde öppnas, `bad_handle` för ett handtag som inte är en världs och `wrong_phase` medan pluginen laddas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 423 | 1.23 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_world_game_rule(uint64_t ctx, uint64_t world, const uint8_t* rule_ptr, size_t rule_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den inlästa världen. |
| `rule` | `str` | Regelns ID, till exempel `minecraft:keep_inventory`. `minecraft:` kan utelämnas. |

Resultat: `str`. `true`, `false` eller ett heltal, så som `/gamerule` visar det.

## world_guards_read

Boxarna som den här pluginen skyddar i en värld, till exempel dem den hittar där efter en omstart. Den ger det som gäller nu, alltså inte det som samma anrop har satt, och aldrig en annan plugins. Sätt ihop sidorna, så tar `world_guards_set` dem som de är. Boxarna kommer med högst prioritet först och annars i den ordning de gavs, varje grupps medlemmar efter UUID, och namn med sin namnrymd. En plugin utan några där läser en uppsättning utan boxar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 437 | 1.40 | region, global, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_guards_read(uint64_t ctx, uint64_t world, int64_t from, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `from` | `i64` | Hur många byte att hoppa över: 0, och sedan lika många som har lästs. Läs alla sidor i ett anrop, eftersom var och en är av boxarna som gäller just då. |

Resultat: `bytes`. Little-endian: antalet byte `i64` som finns totalt, och sedan upp till 1 MiB av dem från `from`, som `world_guards_set` tar dem, och inga efter slutet.

## chunk_entities_loaded

Om chunken är helt laddad och dess entiteter är redo. Även en pausad eller tom chunk kan vara redo. Anropet laddar inte chunken och startar ingen läsning. Svaret förblir falskt för en chunk vars sparade entiteter inte kan läsas. Entiteterna kan också försvinna och läsas in på nytt medan chunken är kvar, så kontrollera och sök i samma anrop.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 482 | 1.94 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_chunk_entities_loaded(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `chunk_x` | `i32` | Chunkens X. |
| `chunk_z` | `i32` | Chunkens Z. |

Returnerar 1 för ja och 0 för nej.

## world_game_features

Listar spelfunktionerna som är aktiverade i en inläst värld.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 507 | 1.135 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_world_game_features(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den inlästa världen. |

Resultat: `bytes`. En NBT-lista med funktions-ID:n som strängar. Ordningen kan ändras.

## world_void_damage

Läser regeln med ändringar som köats i det här anropet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 527 | 1.148 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_world_void_damage(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den inlästa världen. |

Resultat: [`layout:WorldVoid`](types.md#worldvoid). Skada från tomrummet för levande varelser i en inläst värld.

## world_set_void_damage

Köar regeln till tickgränsen. Den gäller tills världen läses ur. Negativ skada och icke-ändliga värden ger `bad_argument`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 528 | 1.148 | global, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_set_void_damage(uint64_t ctx, uint64_t world, uint32_t enabled, float amount, double offset);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den inlästa världen. |
| `enabled` | `bool` | Om tomrummet ska orsaka skada. |
| `amount` | `f32` | Skada per träff före vanliga skaderegler. Noll hoppar över träffen. |
| `offset` | `f64` | Höjd i förhållande till den nedre bygggränsen. Negativa värden placerar skadegränsen under bygggränsen. Standardvärdet är -64. Skada uppstår först under skadegränsen. |

Returnerar 0 vid framgång.

## world_sound_with

Som `world_sound` med valfria inställningar. En fast räckvidd, eller den som en plugin registrerade ljudet med, ersätter den volymbaserade radien. Bara spelare med ett avstånd mindre än radien får ljudet, och klienten tonar fortfarande ut det efter volymen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 533 | 1.151 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_world_sound_with(uint64_t ctx, uint64_t world, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, const uint8_t* options_ptr, size_t options_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen, den här regionens. |
| `sound` | `str` | Ljudets ID. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | Reglaget det spelas under. |
| `at` | [`layout:Vec3`](types.md#vec3) | Var. |
| `volume` | `f32` | Volym, 1 för normal. Över 1 hörs det längre bort. |
| `pitch` | `f32` | Tonhöjd, 1 för normal. |
| `options` | [`layout:SoundOptions`](types.md#soundoptions) | Valfria inställningar för ljudvariant, kodning och räckvidd. Sätt oanvända fält till noll. |

Returnerar 0 vid framgång.

## world_clock

Läs en klocka i den här världen, oavsett om den går eller är pausad. Ändringar av tiden som köats i detta anrop ingår. En ogiltig nyckel ger `bad_argument` och en okänd nyckel ger `not_found`. `paused` är klockans egen paus och förblir falskt medan `/tick freeze` håller klockorna stilla. En värld som är borta ger `stale_handle` och en som fortfarande öppnas ger `pending`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 535 | 1.153 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_world_clock(uint64_t ctx, uint64_t world, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `name` | `str` | En nyckel i `world_clock` eller en tom sträng för standardklockan. |

Resultat: `bytes`. En NBT-sammansättning med `name` (sträng), `ticks` (long), `fraction` och inställd `rate` (float) samt byteflaggorna `paused`, `advance_time`, `is_default` och `own_clocks`. Tom om ingen klocka angetts och världen saknar standardklocka.

## terrain_request_batch

Begär tillfälliga laddningsbiljetter för alla chunkar eller inga. Laddningen kan generera terräng. Prenumerera först på `terrain_result`. Delar biljettgräns med `terrain_request`. Gränsen gäller hela servern. En klar chunk förblir inläst tills resultatet har levererats. Om pluginen laddas om försvinner resultatet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 537 | 1.154 | region, global, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_terrain_request_batch(uint64_t ctx, uint64_t world, const uint8_t* chunks_ptr, size_t chunks_len, uint32_t flags, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Målvärlden. |
| `chunks` | `bytes` | Ett till sexton par chunkkoordinater. Varje par är X följt av Z som `i32` i little-endian-ordning från och med -1875000 till och med 1874999. |
| `flags` | `u32` | Bit 0 förnyar färdiga biljetter inom serverns gräns. Övriga bitar ger `bad_argument`. |

Resultat: `i64`. Ett positivt nummer för denna begäran, som även står i dess `terrain_result`.

## region_owns_chunks

Kontrollerar om anropet råder över en rektangel av chunkar, med båda hörnen. Gränserna ska vara ordnade, rymmas i 32-bitars blockkoordinater med tecken och omfatta högst 1 024 chunkar. Inga chunkar läses in eller reserveras.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 538 | 1.154 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_region_owns_chunks(uint64_t ctx, uint64_t world, int32_t min_x, int32_t min_z, int32_t max_x, int32_t max_z, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `min_x` | `i32` | Minsta X för chunkarna. |
| `min_z` | `i32` | Minsta Z för chunkarna. |
| `max_x` | `i32` | Största X för chunkarna. |
| `max_z` | `i32` | Största Z för chunkarna. |

Resultat: `bool`. Sant i serveromfånget eller när regionen råder över alla chunkar, även tillfälligt lånade. Falskt i globala anrop och liveanrop.

## world_drop_item

Köar den angivna stapeln som en föremålsentitet utan att ändra inventariet. Innan ett ID reserveras kontrolleras bindningarna i stapeln och dess innehåll samt om stapeln går att spara. Reglerna för räckvidd, skydd och avbrott är desamma som för `entity_spawn`. Inga händelser för spelare som kastar föremål utlöses.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 584 | 1.169 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_drop_item(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, const uint8_t* stack_ptr, size_t stack_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Positionen i regionen där anropet görs. |
| `stack` | `bytes` | En stapel som inte är tom, i NBT-format, högst 262144 byte. |
| `settings` | `bytes` | En valfri sammansatt NBT-tagg på högst 1024 byte. `Health`, `Age` och `PickupDelay` är korta heltal och `Owner` och `Thrower` är UUID:n. Väntetiden innan föremålet kan plockas upp är normalt tio tick. |

Resultat: [`handle:entity`](README.md#handles). Den reserverade entiteten. Om den senare nekas kan handtaget bli ogiltigt.

## world_set_biome_remap

Visar spelare andra biomer i den valda världen genom att byta ut biom-ID:n bara i paketen. Tabellen gäller från tick-barriären och skickas med `chunks_biomes` till spelare som har chunks där. Alla par gäller samtidigt, så två biomer kan byta plats. Om ett `from_id` finns flera gånger gäller det sista. En värld har bara en tabell: en ny ersätter den gamla, även en annan plugins, som inte får veta det och inte får tillbaka sin tabell. Sparade chunks ändras aldrig, och tabellen tas bort när pluginen som äger den laddas ur eller inaktiveras. En tom buffert, eller en som inte ändrar något, tar bort den här pluginens tabell. Varje ändring skickar varje spelare där biomerna i alla chunks de har, så gör det inte varje tick. Chunks mer än 33 chunks från spelaren kan behålla biomerna de skickades med tills de skickas igen. Returnerar `bad_argument` när `pairs` är över 65 536 byte, inte är en multipel av 8 byte eller innehåller ett biom-ID utanför intervallet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 611 | 1.178 | global, server, live | `virtual` | `virtual` | versionstålig |

```c
int32_t calcite_v1_world_set_biome_remap(uint64_t ctx, uint64_t world, const uint8_t* pairs_ptr, size_t pairs_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den laddade världen. |
| `pairs` | `bytes` | Packade little-endian `[u32 from_id, u32 to_id]`-par med körtids-biom-ID:n, högst 8192. Ett ID är de lägsta 32 bitarna av handtaget från `id_resolve`. |

Returnerar 0 vid framgång.

## world_clear_biome_remap

Tar vid tick-barriären bort biomtabellen som den här pluginen har satt med `world_set_biome_remap` i den valda världen och skickar de riktiga biomerna till spelare som har chunks där. En annan plugins tabell ligger kvar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 612 | 1.178 | global, server, live | `virtual` | `virtual` | versionstålig |

```c
int32_t calcite_v1_world_clear_biome_remap(uint64_t ctx, uint64_t world);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den laddade världen. |

Returnerar 0 vid framgång.

## world_feature_preview

Köar ett försök med en feature, till exempel `minecraft:oak`, var som helst i en värld, utan att ändra världen. Den laddar de nio chunkarna runt platsen, och en värld provar en feature per tick. Följ den med `world_edit_read`, som ger blocken och blockentitetsdatan den skulle sätta som rader som `world_edit` tar emot, och glöm den med `world_edit_end`. Varje rad förväntar sig blocket som fanns där. Skickade genom `world_edit` respekterar raderna därför andra pluginers boxar, kan ångras och låter det som ändrats sedan dess vara. Features från datapaket och feature-typer från pluginer fungerar också. Samma seed i en oförändrad värld ger samma rader. Raderna är inte allt som `/place feature` gör: entiteter är inte med och räknas som misslyckade, och blocktick och grannuppdateringar är inte heller med. En okänd feature slutar stoppad med -1 i `failed`, och en som misslyckas halvvägs med -2, båda utan rader. Har en stoppad 0 eller mer räckte inte platsen, och raderna är ofullständiga. En som inte hittar plats slutar som klar, oftast utan rader. Returnerar `bad_argument` för ett ID utan namnrymd eller en plats utanför världen, och `budget_exceeded` när det inte finns plats kvar eller 64 av pluginens förhandsvisningar redan väntar i den världen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 615 | 1.186 | region, global, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_feature_preview(uint64_t ctx, uint64_t world, const uint8_t* feature_ptr, size_t feature_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `feature` | `str` | Featurens ID, som `/place feature` tar det. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Var den ska provas. |
| `seed` | `i64` | Seeden för dess slumpmässiga val. |

Resultat: `i64`. Förhandsvisningens nummer, som för en redigering.

## world_template_list

Världsmallarna som serverns ägare har lagt i `world-templates`, som `world_create` tar som `source`. Var och en är en rad med namnet, ett mellanslag och när mappen `region` senast ändrades i Unix-millisekunder, den nyaste först. Senare versioner kan lägga till mer på raden efter ännu ett mellanslag, så läs tidpunkten bara fram till nästa. Tidpunkten är när filer senast lades till i eller togs bort från mappen, så en säkerhetskopia som uppdateras på plats behåller den gamla. En ägare kan ha säkerhetskopior där som en plugin återställer från. Den läser disken varje gång, så anropa den inte varje tick. Listar högst 4 096, som inte alltid är de nyaste när det finns fler, och utelämnar mappar utan en `region`-mapp eller med ett namn som `source` inte tar. Returnerar `unsupported` när ägaren inte har angett någon mapp, `io_error` om den inte kan läsas och `budget_exceeded` när pluginer har väntat för länge på filer i den här ticken.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.186 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_world_template_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. Raderna, tomt om det inte finns några.

## world_regenerate

Ersätter ögonblicksbilden innan den tomma världen skapas på nytt med samma inställningar. Kontrollera som vid `world_snapshot`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.188 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_world_regenerate(uint64_t ctx, uint64_t world);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Pluginens dynamiska Anvil-värld. |

Returnerar 0 vid framgång.

## world_set_game_rule

Sparar regeln vid tickens slut bara för denna dimension.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 619 | 1.189 | global, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_set_game_rule(uint64_t ctx, uint64_t world, const uint8_t* rule_ptr, size_t rule_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Inläst värld. |
| `rule` | `str` | Endast `minecraft:natural_health_regeneration`. |
| `value` | `str` | `true`, `false` eller tomt för att ärva. |

Returnerar 0 vid framgång.

## world_set_border_effects

Ställer in varningar och skada tillsammans. Värdena måste vara ändliga och inte negativa.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 620 | 1.189 | global, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_set_border_effects(uint64_t ctx, uint64_t world, int32_t distance, int32_t ticks, double buffer, double damage);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Inläst värld. |
| `distance` | `i32` | Varningsavstånd i block. |
| `ticks` | `i32` | Varningstid i tick. |
| `buffer` | `f64` | Säkert avstånd utanför i block. |
| `damage` | `f64` | Skada per ytterligare block. |

Returnerar 0 vid framgång.

## recovery_watch

Startar eller stoppar registreringen av återställningshistorik för det här insticksprogrammet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 639 | 1.192 | region, global, server, live | `recovery_history` | `core` | versionstålig |

```c
int32_t calcite_v1_recovery_watch(uint64_t ctx, uint32_t enabled);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `enabled` | `bool` | true för att börja övervaka, false för att sluta. |

Returnerar 0 vid framgång.

## recovery_query

Köar en fråga om återställningsdata. Läs svaret med `recovery_result`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 640 | 1.192 | region, global, server, live | `recovery_read` | `core` | versionstålig |

```c
int32_t calcite_v1_recovery_query(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `request` | `bytes` | En namnlös NBT-sammansättning med frågans `kind` och `body`. |

Resultat: `i64`. Ett begäransnummer för det här insticksprogrammet.

## recovery_apply

Köar en återställning med tillståndskontroll. Kräver även `world_write` och `action_audit`. För kompensation krävs dessutom `recovery_compensate`. Kontrollera resultatet med `recovery_result`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 641 | 1.192 | region, global, server, live | `recovery_write` | `core` | versionstålig |

```c
int32_t calcite_v1_recovery_apply(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `request` | `bytes` | En namnlös NBT-sammansättning med åtgärdens `kind` och `body`. |

Resultat: `i64`. Ett begäransnummer för det här insticksprogrammet. Att begäran har godtagits bekräftar inte i sig att något ändrats.

## recovery_result

Läser ett byteintervall i ett oföränderligt NBT-svar. Ger `not_found` medan svaret dröjer och `stale_handle` om begäransnumret har löpt ut eller tillhör ett annat insticksprogram.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 642 | 1.192 | region, global, server, live | `recovery_read` | `core` | versionstålig |

```c
int32_t calcite_v1_recovery_result(uint64_t ctx, int64_t ticket, int32_t offset, int32_t limit, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `ticket` | `i64` | Begäransnumret som det här insticksprogrammet fick från `recovery_query` eller `recovery_apply`. |
| `offset` | `i32` | Den första byte som ska läsas, räknat från noll. |
| `limit` | `i32` | Antalet byte att läsa, från 1 till 1 048 576. |

Resultat: `bytes`. De begärda byten fram till svarets slut. En sida som är kortare än begärt markerar slutet, även om den är på noll byte.

## world_look

Läser en del av en inläst värld, med det som det här anropet och de före det gjort med den medräknat. `time` har `clock`, klockan den går efter, där den har en, `time`, den klockans tick, eller 0 utan klocka, `paused` där den står still, `rate`, hur fort den går, `game_time`, `fixed` där dagen står still, `bright` där himlen är så ljus att ingen kan sova, och `burns` där solen sätter eld på monster. `weather` har `raining`, `thundering` och hur många tick det klara vädret, `clear`, regnet, `rain`, och åskan, `thunder`, varar till. `rules` har serverns spelregler, där av/på-regler är en byte. `settings` har `dimension_type`, `seed`, `difficulty`, `hardcore`, `pvp`, `spawning`, `sea_level`, `logical_height`, `scale`, `ambient_light`, `sky_light`, `ceiling`, `flat`, `autosave`, `view_distance`, `simulation_distance`, `structures`, som är 1 där strukturer skapas, `weather`, som är 1 där det kan regna, och `made` och `without` så som `world_open` fick dem, eller 0. `spawning` har `monsters` och `animals`, 1 där de dyker upp av sig själva, och `limits` och `every`, hur många det kan finnas per spelare och hur många tick det går mellan varje gång det kommer fler, för `monster`, `creature`, `ambient`, `axolotls`, `underground_water_creature`, `water_creature` och `water_ambient` i tur och ordning. `ticks` har serverns tickhastighet, `rate`, om den är frusen, `frozen`, eller spurtar, `sprinting`, hur många `steps` och hur mycket av en `sprint` som återstår, hur lång tid de senaste ticken tog, `times`, och snittet, `average`, i nanosekunder. `raids` har `raids`, var och en med sitt nummer, `raid`, `started`, `status`, som är `ongoing`, `victory`, `loss` eller `stopped`, `ticks`, `omen`, hur många av vågorna, `waves`, som har kommit, `spawned`, `pos`, hjältarnas UUID:n, `heroes`, angriparnas handtag, `raiders`, och deras hälsa tillsammans, `health`. `battle` har, i en värld med en drakstrid, `killed`, `previously_killed`, drakens UUID, `dragon`, var utgångsportalen är, `portal`, hur långt den har kommit med att återvända, `stage`, 0 till 4, hur många `gateways` som återstår, och UUID:n för kristallerna som hämtar tillbaka den, `crystals`. Båda har en `bar`, bossmätaren på spelarnas skärmar: `title`, `color` och `style`, var och en ett tal, `flags`, 1 för mörk himmel, 2 för musik och 4 för dimma, sammanlagt, `visible`, `progress` och UUID:n för spelarna som ser den, `players`. `border` har `damage` för varje block förbi `buffer`, `warning_distance` och `warning_time` i tick. `spawn` har `pos`, `yaw` och `pitch`, eller bara `height`, det Y som generatorn skulle ha den på, där världen inte fått någon. `spawn` säger också med `first` om spelare kommer till den här världen först. `generator` har `stem`, som är världens `type` och `generator` så som en dimension i ett datapaket har dem, `seed`, `structures` och `server`, som är 1 för en värld som servern gör själv. `chunks` har de chunkar som är inlästa, `loaded`, och de som hålls inlästa, `forced`, packade som `x & 0xFFFFFFFF | z << 32`. Returnerar `bad_argument` för en annan del.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 702 | 1.193 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_world_look(uint64_t ctx, uint64_t world, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den inlästa världen. |
| `part` | `str` | Vilken del. |

Resultat: `bytes`. Delen som en NBT-compound.

## world_change

Ändrar något hos en inläst värld vid tickbarriären efter ett lyckat anrop. `world_look` visar det direkt. Returnerar `not_found` för en spelregel som inte finns, `unsupported` för en klocka eller ett väder som världen inte har, och `bad_argument` för allt annat som inte går.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 703 | 1.193 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_world_change(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den inlästa världen. |
| `act` | `bytes` | En NBT-compound vars `act` säger vad. `rule` sätter serverns spelregel `rule` till `value`, 1 eller 0 för av/på, eller världens egen om det är `pvp` eller `spawn_mobs` och en plugin har skapat världen. `time` ställer världens klocka på `time` tick. `weather` sätter `raining`, `thundering` och hur många tick det klara vädret, `clear`, regnet, `rain`, och åskan, `thunder`, varar till. `spawn` sätter startplatsen: `pos`, `yaw` och `pitch`. Spelare startar bara där i övervärlden. Med `first` satt till 1 kommer spelare till den världen först från och med nu. `border` sätter `damage`, `buffer`, `warning_distance` och `warning_time`. `clock` stannar världens klocka med `paused` eller ger den en annan `rate`. `autosave` säger om världen sparas av sig själv. `distances` sätter hur långt spelarna ser i den, `view`, och hur långt från dem den går, `simulation`, 2 till 32 chunkar, eller -1 för serverns egen. `spawning` säger om `monsters` och `animals` dyker upp av sig själva, och sätter `limit` och `every` för en `category`, till exempel `minecraft:monster`, eller -1 för spelets egna. `ticks` sätter serverns tickhastighet, `rate`, fryser den med `frozen`, och låter den gå `steps` tick medan den är frusen eller en `sprint` på så många tick, där 0 stoppar båda. `raid` sätter `omen` och `waves` för räden med numret `raid`. `battle` sätter `previously_killed`, hämtar tillbaka draken med `respawn`, med kristallerna som har de här UUID:na, `crystals`, eller dem runt portalen, tar det till ett steg, `stage`, 0 till 4, eller avslutar det med -1, ställer tillbaka tornens kristaller med `reset`, gör en `gateway`, vid `pos` om den finns, och gör utgångsportalen, `portal`, öppen om den är 1. `bar` ändrar bossmätaren för räden med numret `raid`, eller utan nummer den för drakstriden: allt det mätaren har, och vilka den visas för med `add` och `remove`, listor med spelares UUID:n. `game_event` gör spelhändelsen `event`, till exempel `minecraft:step`, vid de tre double-talen `at`, av entiteten med handtaget `by` om det finns med, så att sculk hör den. `force` håller chunken `x`, `z` inläst om `forced` är 1, och släpper den om det är 0. `ticket` gör det för pluginet, med `held`, tills den släpps eller pluginet stannar. `load` läser in chunken `x`, `z` under senare tick och släpper den strax efter: `chunk_loaded` säger när den är där. `inhabited` sätter hur många tick, `ticks`, spelare har varit i närheten av den. `resend` skickar den en gång till till spelarna som har den. `save` sparar världarna. Det som utelämnas i `weather` och `border` förblir som det är. |

Returnerar 0 vid framgång.

## feature_look

Vad en feature, som ett träd, skulle sätta på en plats, utan att sätta det. Det blir olika varje gång. Chunkar runt om som inte är inlästa räknas som luft. Returnerar det `block_get` gör där blocket inte kan läsas, `not_found` för en feature som inte finns, och `budget_exceeded` för en med fler block än vad som får plats. Bara WebAssembly-plugins kan fråga: en native plugin får `unsupported`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 704 | 1.193 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_feature_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* feature_ptr, size_t feature_len, uint32_t is_placed, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Positionen. |
| `feature` | `str` | Featurens ID. |
| `is_placed` | `bool` | Om det är ID:t för en placerad feature, som själv väljer platser runt positionen. |

Resultat: `bytes`. En NBT-compound: `placed`, 1 om den skulle placeras där, `blocks`, X, Y, Z och tillståndet för varje block i tur och ordning, `data`, en lista med blockentiteterna, var och en med `pos` och `data`, och `entities`, entiteternas data.

## chunk_look

Läser en del av hur en chunk är just nu, utan att läsa in den. `state` har `loaded`, `generated`, `forced`, `inhabited`, de tick spelare har varit i närheten, `ticking`, hur mycket av den som tickar: 0 inget, 1 blocken, 2 även entiteterna, och `tickets`, ID:n för de plugin som håller den inläst. Chunkar i en platt värld där inget har satts sparas inte, så de räknas bara som `generated` sedan servern startade. `contents` har `block_entities`, X, Y och Z för varje blockentitet i tur och ordning. `viewers` har `players`, handtagen för de spelare vars klienter har den. `structures` har `structures`, en lista över strukturerna som når in i den, var och en med sitt `id`, chunken `x`, `z` den börjar i, och `pieces`, det lägsta och det högsta hörnet av varje del, sex tal vardera. Returnerar `bad_argument` för en annan del. En native plugin får `unsupported` för `state` hos en chunk som inte är inläst.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 705 | 1.193 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_chunk_look(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `chunk_x` | `i32` | Chunkens X. |
| `chunk_z` | `i32` | Chunkens Z. |
| `part` | `str` | Vilken del. |

Resultat: `bytes`. Delen, som en NBT-compound.

## chunk_layer

Blocken, biomen eller ljuset i en hel inläst chunk i ett anrop. Returnerar `not_found` där chunken inte är inläst.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 706 | 1.193 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_chunk_layer(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint32_t layer, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `chunk_x` | `i32` | Chunkens X. |
| `chunk_z` | `i32` | Chunkens Z. |
| `layer` | [`enum:ChunkLayer`](types.md#chunklayer) | Vilket av dem. |

Resultat: `bytes`. Chunkens sektioner från den lägsta. Varje börjar med en byte: 1 där ett värde för hela sektionen följer, 0 där det finns ett för varje block, på index `(y * 16 + z) * 16 + x`. Ett block är en little-endian `u32`, dess tillstånd, ett biom också, dess nummer i registret, och en ljusnivå en byte.

## world_open

Öppnar en värld medan anropet väntar, och skapar den om det inte finns någon med det namnet. Den finns där under resten av anropet. En värld som har öppnats förut behåller inställningarna den skapades med, vad som än anges nu: de i dess `data/minecraft/world_gen_settings.dat`, så det ett plugin har ändrat där medan världen var stängd gäller. En ny får sin spawn där vanilla skulle lägga en ny världs, om inte pluginet gör en del av terrängen. Returnerar `conflict` när en värld med det namnet är öppen, `io_error` när den inte kan skapas eller läsas, med orsaken i loggen, och `wrong_phase` mitt i annat arbete med världarna, som i en händelse om ett block som ändras av sig självt. Native plugins, inspelningar och uppspelningar får `unsupported`: för dem öppnar `world_create` en värld.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 708 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_world_open(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Världens id, i vilken namnrymd som helst. |
| `settings` | `bytes` | En NBT-compound: strängen `dimension_type`, strängen `generator` (ett id för brusinställningar, `minecraft:flat` eller `minecraft:debug`, världen med alla blocktillstånd), long `seed`, compounden `flat` med inställningarna för en platt värld, som `generator_settings` har dem i `server.properties`, valfri sträng `biome`, den enda biomen i en värld med brusinställningar, och valfri byte `structures`, som är 0 för en värld utan strukturer. Strängen `like` kan namnge en laddad värld i stället för `dimension_type`, `generator`, `seed` och `flat`. Compounden `stem` kan stå i stället för `dimension_type`, `generator` och `flat`, men inte tillsammans med `like`: världens `type` och `generator`, så som en dimension i ett datapaket har dem. Byte `temporary` är 1 för en värld som raderas när den stängs, eller vid nästa start efter en krasch: då ger en värld med det namnet som redan är sparad `io_error`, och varken `world_load` eller `world_unload` säger till om den. Int `made` är det pluginet gör av världen självt, `1 << stage` för stegen `biomes`, `terrain` och `surface_and_carvers` i `WorldgenStage`: `terrain_wanted` säger till om chunkar som väntar på det. Int `without` är det vanilla inte gör: 1 för bruset, 2 för ytan, 4 för grottor, 8 för features och det strukturer byggs av, och 16 för mobbarna en chunk kommer med. Inget av dem sparas med världen, som är vanillas när den öppnas utan dem. `rules` är en compound med en byte, 1 eller 0, för `pvp`, `spawn_mobs` eller båda, som en ny värld då har för sig själv. En som redan finns eller är kopierad från en äldre behåller det den har. Strängen `older` är namnet på en värld som ett plugin gjorde på en Bukkit-server från före 26.1, med mappen bredvid serverns värld. Har `name` ingen mapp än kopierar servern den, i dagens uppläggning och med den seed, spawn, tid, det väder, den svårighetsgrad, gräns och de chunkbiljetter den hade, och öppnar kopian. Den äldre mappen ändras aldrig. En som inte går att kopiera ger `io_error`, och det gör också en som tar mer än tio sekunder medan spelare är inne. Det kräver `whole_world`, och utan den blir svaret `denied`. |

Resultat: [`handle:world`](README.md#handles). Världen.

## world_close

Stänger en värld som en plugin har öppnat, medan anropet väntar. Med `whole_world` stänger det också serverns egen Nether eller End, som öppnas igen som de var med `world_open` eller vid nästa start. Efter det finns dess handtag inte längre. Det anropet gjorde innan görs först: spelare som det skickade till en annan värld är ute ur den, och med `save` sparas också det som det ändrade i den. Plugins hör om de spelarnas `player_change_world` när anropet är klart. Returnerar `conflict` när en spelare är i den, `denied` för Övervärlden, och för Nether eller End utan den behörigheten, `io_error` när den inte kan sparas, och annars samma som `world_open`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 709 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_world_close(uint64_t ctx, uint64_t world, uint32_t save);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `save` | `bool` | Om det som har ändrats i den ska sparas. Utan det är den som den senast sparades när den öppnas igen, och servern sparar världar av sig själv med några minuters mellanrum. |

Returnerar 0 vid framgång.

## terrain_next

Nästa chunk som väntar på det här pluginet, i en värld det öppnade med `made`. En chunkarbetare väntar med den tills `terrain_make` ger svaret. Returnerar `not_found` när ingen väntar. Händelsen `terrain_wanted` säger när en gör det. `chunk_load` kan inte vänta på en sådan chunk och ger 0: då gör pluginet det som väntar och laddar den igen. Nativa plugin får `unsupported`: en `worldgen`-leverantör gör terräng för dem.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 710 | 1.193 | region, global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_terrain_next(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En NBT-compound: long `id`, strängen `name` med världens id, int `x` och `z`, int `stage`, en `WorldgenStage`, int `min_y` och `height`, bytearrayen `biomes` och, när vanilla redan har gjort något av den, bytearrayen `blocks`, båda som `terrain_make` tar dem.

## terrain_make

Ger en chunk från `terrain_next` dess block och biom, och låter genereringen av den gå vidare. Returnerar `not_found` när chunken inte väntar längre, och `bad_argument` för block eller biom som inte är en chunk i den här världen. Då väntar den fortfarande.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 711 | 1.193 | region, global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_terrain_make(uint64_t ctx, uint64_t id, const uint8_t* blocks_ptr, size_t blocks_len, const uint8_t* biomes_ptr, size_t biomes_len, uint32_t again);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `id` | `u64` | Chunkens `id`. |
| `blocks` | `bytes` | Chunkens block, en sektion efter den andra från den lägsta, eller ingenting för att låta dem vara. Varje börjar med en byte: 1 när ett tillstånd för hela sektionen följer, 0 när ett för varje block gör det, på indexet `(y * 16 + z) * 16 + x`. Ett tillstånd är en `u32` i little-endian. |
| `biomes` | `bytes` | Biomen i samma form, med 64 av dem per sektion, ett för var fjärde block i varje riktning, på indexet `(y * 4 + z) * 4 + x`, eller ingenting för att låta dem vara. |
| `again` | `bool` | Om pluginet ska få frågan om det här steget för världens andra chunkar. Annars förblir de som de är härifrån. |

Returnerar 0 vid framgång.

## loot_look

Vad en loot table ger, draget ur pluginens egen slump, utan att lägga det någonstans. Returnerar `not_found` för en tabell som inte finns. Bara WebAssembly-plugins kan fråga: en native plugin får `unsupported`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 712 | 1.193 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_loot_look(uint64_t ctx, uint64_t world, const uint8_t* roll_ptr, size_t roll_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen den dras i. |
| `roll` | `bytes` | En NBT-compound med ID:t för `table`, och med `pos`, tre doubles, där den dras. Utan `pos` kommer bara tabellens `type` tillbaka. `random` är tillståndet för slumpen den drar ur, en long, `luck` en float, `this` handtaget för entiteten vars loot det är och `killer` det för spelaren som dödade den. `filled` sprider det över platserna i en behållare: en byte för varje, 1 där platsen har något. |

Resultat: `bytes`. En NBT-compound: `type`, tabellens, `items`, högarna, `slots`, vilken plats var och en går till där `filled` angavs, och `over`, 1 där de var fler än som får plats, och `random`, slumpens tillstånd efteråt.

## template_read

Läser en strukturmall så som filen har den: en från datapaketen eller från världens `generated`-mapp. Returnerar `not_found` för en som inte finns. Bara WebAssembly-plugins kan fråga: en native plugin får `unsupported`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 713 | 1.193 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_template_read(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Mallens ID, som `minecraft:igloo/top`. |

Resultat: `bytes`. Mallen, som en NBT-compound.

## template_look

Vad en strukturmall skulle sätta på en plats, utan att sätta det. Chunkar som inte är inlästa räknas som luft. Returnerar `bad_argument` för en mall som inte går ihop. Bara WebAssembly-plugins kan fråga: en native plugin får `unsupported`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 714 | 1.193 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_template_look(uint64_t ctx, uint64_t world, const uint8_t* template_ptr, size_t template_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `template` | `bytes` | En NBT-compound med mallen och hur den placeras. `size` har hur många block den är längs X, Y och Z, högst 96 var, och `states` deras tillstånd längs X, sedan Z, sedan Y, -1 där den lämnar blocket som det är. `data` listar blockentiteterna, var och en med `at`, platsen bland `states`, och `data`, och `entities` entiteterna, var och en med `pos`, tre doubles, `block`, tre heltal, och `data`. `pos` säger var det första hörnet hamnar, `rotation` är `none`, `clockwise_90`, `180` eller `counterclockwise_90`, `mirror` är `none`, `left_right` eller `front_back`, `integrity` är den del av blocken som behålls, 0 till 1, vald med long-värdet `seed`, och `with_entities` är 0 för att utelämna entiteterna. |

Resultat: `bytes`. En NBT-compound: `placed`, 1 om den skulle placeras, `from` och `size`, lådan den täcker, `states`, vad varje block i lådan skulle bli, i samma ordning, -1 där inget ändras, `beside`, X, Y, Z och tillståndet för varje block runt om som ändras med den, `data`, en lista med blockentiteter, var och en med `pos` och `data`, `entities`, entiteternas data med `Pos`, och `random`, tillståndet efteråt för slumpen den valdes med.

## map_look

Läser en del av en karta. `view` har mitten, `x` och `z`, `scale`, 0 till 4, `dimension`, ID:t för världen den är av, `tracking` och `unlimited`, om den visar spelare och även dem långt bort, `locked`, och `drawn`, ID:t för pluginen som ritar den, där en gör det. `picture` har `colors`, en byte för var och en av dess 128 gånger 128 pixlar, rad för rad, och `icons`, det som är på den, var och en med sin `type`, ett ID i `minecraft:map_decoration_type`, `x` och `y` från -128 till 127, `rotation`, 0 till 15, och `name`, där den har ett. Returnerar `not_found` för en karta som inte finns. Bara WebAssembly-plugins kan fråga: en native plugin får `unsupported`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 715 | 1.193 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_map_look(uint64_t ctx, int32_t map, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `map` | `i32` | Kartans nummer, så som ett föremål har det i `minecraft:map_id`. |
| `part` | `str` | Vilken del. |

Resultat: `bytes`. Delen, som en NBT-compound.

## map_change

Gör en karta eller ändrar en, på en gång. Returnerar `not_found` för en karta som inte finns. Bara WebAssembly-plugins kan: en native plugin får `unsupported`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 716 | 1.193 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_map_change(uint64_t ctx, const uint8_t* act_ptr, size_t act_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `act` | `bytes` | En NBT-compound vars `act` säger vad. `make` gör en karta över `world`, ett handtag, kring `x`, `z`, med sin `scale`, `tracking` och `unlimited`, så som `map_look` har dem. `explore` gör en som visar landskapets konturer, som en utforskarkarta gör, av `world` runt `x`, `z` med `scale`. `set` ger `map` de av `x`, `z`, `scale`, `world`, `tracking`, `unlimited` och `locked` som är med. `draw` säger om pluginen ritar `map` själv, `drawn`. Servern skickar ingen en sådan karta: `map_wanted` frågar pluginen efter den, och den visar den med `show_map` i `entity_act`. |

Resultat: `bytes`. En NBT-compound med numret på `map`.

## structure_look

Vad en struktur gjord på en plats skulle sätta i en chunk, utan att sätta det. Det är den struktur som världens seed ger platsen, oavsett biom. Frågar man om chunkarna efter varandra inom ett tick är det samma struktur hela tiden, och delarna behåller höjden som den första chunken gav dem. Chunkar som inte är inlästa räknas som luft. Returnerar `not_found` för en struktur som inte finns, `bad_argument` för en plats utanför världen, och `budget_exceeded` för en chunk med fler block än vad som får plats. Bara WebAssembly-plugins kan fråga: en native plugin får `unsupported`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 735 | 1.193 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_structure_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* structure_ptr, size_t structure_len, int32_t chunk_x, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Positionen. Strukturen börjar i positionens chunk. |
| `structure` | `str` | Strukturens ID. |
| `chunk_x` | `i32` | Chunkens X. Svaret har `box` för alla chunkar, också dem strukturen inte är i. |
| `chunk_z` | `i32` | Chunkens Z. |

Resultat: `bytes`. En NBT-compound: `placed`, 1 om strukturen kan vara där, `box`, det lägsta och det högsta hörnet av hela strukturen, och det den skulle sätta i chunken: `blocks`, `data` och `entities` så som `feature_look` har dem.

## data_upgrade

En bit av en värld som en äldre version av Minecraft sparade, så som den här sparar den. `kind` är `block_state`, `block_entity`, `entity`, `chunk`, `player` eller `structure`, eller `item_name` eller `biome`, som har sitt ID i `id`. En chunk kan ha sin dimension som `dimension` i `__context`, där Minecraft lägger den. En bit som är lika ny kommer tillbaka som den är. Ger `bad_argument` för ett slag som inte finns och för en bit som Minecraft inte kan uppgradera. `item_upgrade` gör det för en föremålsstapel.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 736 | 1.193 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_data_upgrade(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* data_ptr, size_t data_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `kind` | `str` | Vad det är. |
| `data` | `bytes` | Biten, ett NBT-compound i den form den versionen hade. |
| `version` | `i32` | Den versionens dataversion, till exempel 3700 för 1.20.4. |

Resultat: `bytes`. Biten, som ett NBT-compound.

## chunks_load

Laddar flera chunkar innan anropet returnerar, som `chunk_load` laddar en, och skapar de nya sida vid sida. Ger `budget_exceeded` för fler än 4096.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 737 | 1.193 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_chunks_load(uint64_t ctx, uint64_t world, const uint8_t* chunks_ptr, size_t chunks_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `chunks` | `bytes` | Varje chunks X och Z som little-endian `i32`. |

Resultat: `u32`. Hur många av dem som är inlästa nu. Färre än begärt när servern inte kan vänta, eller har väntat så länge den får i denna tick.

## world_move_out

Flyttar mappen för en värld som inte är öppen till pluginens datamapp, medan anropet väntar. Det är för en plugin som behåller den gamla världen när den gör en ny med samma namn. Det sker i ett steg, så en server som stannar under tiden lämnar världen på det ena stället eller det andra. Ligger datamappen på en annan disk kopieras mappen först och tas sedan bort, och ett stopp mellan de två lämnar båda. För en mapp som servern inte gjorde behöver pluginen också `whole_world`. Returnerar `conflict` när det redan finns något på sökvägen, `not_found` när världen inte finns eller mappen ovanför sökvägen saknas, och annars samma som `world_remove` och `data_folder_make`. `last_error` ger orsaken.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 762 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_world_move_out(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* path_ptr, size_t path_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Världens ID, i vilken namnrymd som helst. |
| `path` | `str` | Var i datamappen mappen hamnar, enligt reglerna för `data_folder_make`. |

Returnerar 0 vid framgång.

## world_remove

Tar bort mappen för en värld som inte är öppen, medan anropet väntar. Namnet kan användas igen för en ny värld. Den flyttas först åt sidan i ett steg, så en server som stannar under tiden lämnar världen hel eller borta. För en mapp som servern inte gjorde, som en som kopierats in för hand, behöver pluginen också `whole_world`. Returnerar `not_found` när mappen inte finns, `denied` utan den behörigheten eller för Övervärlden, `conflict` när världen är öppen eller på väg, en lagringsleverantör har den, eller en annan värld eller en länk finns i mappen, `io_error` när disken fallerar, och annars samma som `world_open`. `last_error` ger orsaken.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 767 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_world_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Världens ID, i vilken namnrymd som helst. |

Returnerar 0 vid framgång.

## world_clone

Kopierar en världs mapp till ett nytt namn, medan anropet väntar. Dess chunkar, varelser, intressepunkter och data följer med, och inställningarna den gjordes med, och `world_open` öppnar kopian. En öppen värld sparas först. Kopian görs bredvid sin plats och flyttas in hel, så en server som stannar under tiden lämnar ingen. För en mapp som servern inte gjorde behöver pluginen också `whole_world`. Returnerar `not_found` när världen inte finns, `conflict` när det nya namnet är upptaget eller en lagringsleverantör har världen, `io_error` när den inte kan sparas eller disken fallerar, och annars samma som `world_remove`. `last_error` ger orsaken.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 768 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_world_clone(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `from` | `str` | ID för världen som kopieras, öppen eller inte. |
| `to` | `str` | Kopians ID, i vilken namnrymd som helst. |

Returnerar 0 vid framgång.
