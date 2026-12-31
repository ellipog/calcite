---
title: Leverantörsfunktioner
description: Ta över eller kapsla in ett spelsystem, som mob-AI, behörighetskontroller eller var chunkar sparas.
---

# Leverantörsfunktioner

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Anspråk på spelsystem för att omsluta eller ersätta dem, och anrop av nästa leverantör eller vanillas.

## provider_claim

Gör anspråk på ett spelsystem för ett mål, för att omsluta eller ersätta det.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 99 | 1.0 | global, bara laddningsfasen | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_provider_claim(uint64_t ctx, uint32_t provider, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `provider` | `provider` | Leverantörens id. |
| `target` | `str` | Vad det täcker, som `minecraft:overworld` eller `minecraft:zombie`, eller tomt för allt. Ett tomt mål för `auth` täcker bara direkta inloggningar i offlineläge. |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | Omslutning eller ersättning. |
| `priority` | `i32` | Högre körs först bland omslutningar, och vinner bland ersättningar. |

Resultat: [`handle:provider`](README.md#handles). Anspråket.

## provider_call_next

Kör nästa leverantör i kedjan för den aktuella åtgärden: en annan plugins omslutning, en ersättning eller vanillas. En gång per åtgärd, och utanför `mob_ai` och `block_rules` bara där `provider_call_vanilla` inte har körts.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 100 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `providers` | versionstålig |

```c
int32_t calcite_v1_provider_call_next(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | Anspråket som det aktuella anropet gäller. |
| `input` | `bytes` | Åtgärdens indata, som de angavs eller ändrades. |

Resultat: `bytes`. Åtgärdens utdata.

## provider_call_vanilla

Kör vanillas implementation av den aktuella åtgärden, och hoppar över resten av kedjan. En gång per åtgärd, och utanför `mob_ai` och `block_rules` bara där `provider_call_next` inte har körts.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 101 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `providers` | versionstålig |

```c
int32_t calcite_v1_provider_call_vanilla(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | Anspråket som det aktuella anropet gäller. |
| `input` | `bytes` | Åtgärdens indata. |

Resultat: `bytes`. Åtgärdens utdata.

## permission_invalidate

Den aktiva behörighetsleverantören anropar detta utanför en behörighetskontroll efter en ändring av en spelare eller grupp. När återanropet returnerar utan fel går alla kommandobeslut ut, även den här tickens, och inloggade spelare får nya träd.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 136 | 1.0 | global, region, net, server, live | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_permission_invalidate(uint64_t ctx);
```

Returnerar 0 vid framgång.

## goal_remove

Tar ut ett mål ur en måldriven mobbtyps mål eller målmål, efter dess klassnamn i vanilla, i varje mobb av typen: de som skapas från och med nu, och de som redan är inlästa från nästa tick. Målet behåller sin plats men startar aldrig, och ett som körs stoppar vid mobbens nästa fullständiga måltick genom sitt eget `stop`. Ett namn som inget vanilla-mål har returnerar `not_found`. Ett namn som typen inte lägger till, eller bara lägger till i vissa tillstånd, som `BreakDoorGoal`, som en zombie bara lägger till när den kan bryta dörrar, godtas och gäller överallt där typen lägger till det, även senare, när ett vapen eller svårighetsgraden ändras. En ändring av ett mål som en tidigare ändring från den här pluginen eller en annan aktiverad plugin redan täcker, med samma prioritet eller med någon av dem på -1, returnerar `conflict`. När pluginen inaktiveras får dess mobbar tillbaka målet vid nästa tick. En typ som styrs av en Brain, som en bybo, och en typ som inte är en mobb returnerar `unsupported`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 153 | 1.0 | global, bara laddningsfasen | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_goal_remove(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `target` | `str` | Mobbtypen, som `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | Dess mål eller dess målmål. |
| `goal` | `str` | Målets klassnamn utan dess paket, som `RandomStrollGoal`. Skelettets närstridsmål är `MeleeAttackGoal`. |
| `priority` | `i32` | Prioriteten som typen lägger till det med, eller -1 för varje prioritet. |

Returnerar 0 vid framgång.

## goal_move

Ger ett mål bland en måldriven mobbtyps mål eller målmål en annan prioritet, efter dess klassnamn i vanilla, i varje mobb av typen, som `goal_remove` tillämpar. Målet behåller sin plats i den ordning typen lägger till sina mål, vilket är den ordning väljaren frågar dem i, så att flytta det till en prioritet som ett annat mål har placerar det före eller efter det målet som typen lade till dem. Som i vanilla tar ett mål bara kontrollerna från ett körande mål med ett större prioritetsnummer, så mål med samma prioritet ersätter inte varandra. Namn, konflikter och resultatet av en inaktivering är som för `goal_remove`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 154 | 1.0 | global, bara laddningsfasen | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_goal_move(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority, int32_t to);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `target` | `str` | Mobbtypen, som `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | Dess mål eller dess målmål. |
| `goal` | `str` | Målets klassnamn utan dess paket, som `RandomStrollGoal`. |
| `priority` | `i32` | Prioriteten som typen lägger till det med, eller -1 för varje prioritet. |
| `to` | `i32` | Dess nya prioritet, 0 eller mer. |

Returnerar 0 vid framgång.

## goal_add

Lägger till ett eget mål för pluginen i en måldriven mobbtyps mål eller målmål, efter dem som typen lägger till, i varje mobb av typen, som `goal_remove` tillämpar. Dess väljare kör det genom `mob_ai`s åtgärd `goal`, med det returnerade handtaget som mål; inget anspråk på `mob_ai` behövs. Mål som flera pluginer lägger till i en typ kommer i laddningsordning. En typ med ett pluginmål tickar bara på serverns tråd, aldrig på arbetartrådar, vilket kostar en server med många sådana mobbar en del ticktid. Att ta bort eller flytta mål gör det inte. När pluginen inaktiveras tas målet ut ur dess mobbar vid nästa tick utan ett `stop`-anrop; en mobb som det kördes i släpper sin väg och sitt mål där målet höll de kontrollerna. En typ som styrs av en Brain, som en bybo, och en typ som inte är en mobb returnerar `unsupported`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 155 | 1.0 | global, bara laddningsfasen | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_goal_add(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, int32_t priority, uint32_t flags, uint32_t every_tick, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `target` | `str` | Mobbtypen, som `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | Dess mål eller dess målmål. |
| `priority` | `i32` | Dess prioritet, 0 eller mer. Ett lägre nummer körs först och tar kontrollerna från ett körande mål med ett större. |
| `flags` | `u32` | Kontrollerna det tar: 1 förflyttning, 2 blick, 4 hopp, 8 mål. Andra bitar returnerar `bad_argument`. |
| `every_tick` | `bool` | Om det tickar varje tick, `requiresUpdateEveryTick`, annars varannan tick, som de flesta vanilla-mål. |

Resultat: [`handle:provider`](README.md#handles). Målet, målet för dess `goal`-anrop.

## path_malus_set

Sätter en mobbtyps straff för en vägtyp, vanillas `setPathfindingMalus`, i varje mobb av typen: de som skapas från och med nu, och de som redan är inlästa från nästa tick. Straffet gäller över typens eget och över varje ändring som mobbens mål eller navigering gör senare, som en vargs vattenstraff medan den följer sin ägare. -1 håller mobbens vägar borta från block av den typen, 0 gör att de inte kostar något extra, och ett större värde lägger till så mycket för varje steg in i ett. Som i vanilla börjar en plats som en mobb kan stå på som `blocked` och tar varje typ i mobbens låda vars straff är minst lika stort, så med ett straff för `blocked` över 0 förblir platser vars typer kostar mindre `blocked`. En mobb behåller en väg den redan hittat tills den letar efter en annan. Ingen vägsökning anropar pluginen, så sökningar körs fortfarande på arbetartrådar. Ett andra straff för samma typ och vägtyp, från den här pluginen eller en annan aktiverad, returnerar `conflict`. När pluginen inaktiveras går dess mobbar tillbaka till sin typs egna straff vid nästa tick. En typ som inte är en mobb returnerar `unsupported`, liksom skyltdockan och enderdraken, som ingen vägsökning förflyttar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 158 | 1.0 | global, bara laddningsfasen | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_path_malus_set(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t path_type, float malus);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `target` | `str` | Mobbtypen, som `minecraft:zombie`. |
| `path_type` | [`enum:PathType`](types.md#pathtype) | Vägtypen. |
| `malus` | `f32` | Dess straff: ändligt och minst -1. |

Returnerar 0 vid framgång.

## path_block_type_set

Ger ett blocktillstånd, även ett eget blocks, den vägtyp som vägsökningen ger det i stället för den som dess block och världens blocktaggar för `pathfinding` ger det, för varje mobb, från nästa tick. En mobb behåller en väg den redan hittat tills den letar efter en annan. Blocken runt det får sina typer från det som i vanilla, så de öppna blocken bredvid ett tillstånd som fått `damaging` blir `damaging_in_neighbor`. Bara de typer som ett block kan ha i sig självt tas emot: `blocked`, `open`, `drop_down`, `powder_snow`, `fence`, `lava`, `water`, `rail`, `fire`, `damaging`, `door_open`, `door_wood_closed`, `door_iron_closed`, `leaves`, `sticky`, `avoid_in_air` och `damage_cautious`. En annan typ, eller ett tillstånd som inget block har, returnerar `bad_argument`. En andra typ för samma tillstånd, från den här pluginen eller en annan aktiverad, returnerar `conflict`. När pluginen inaktiveras går tillstånden tillbaka till sina egna typer vid nästa tick.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 159 | 1.0 | global, bara laddningsfasen | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_path_block_type_set(uint64_t ctx, uint32_t state, uint32_t path_type);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `state` | `u32` | Blocktillståndets id vid körning, som `block_states_register` ger. |
| `path_type` | [`enum:PathType`](types.md#pathtype) | Vägtypen. |

Returnerar 0 vid framgång.

## provider_claim_ops

Begränsar ett anspråk som stöds till de angivna åtgärderna. Åtgärder utan anspråk kör resten av kedjan. Ett anspråk på chunkar i världsgenereringen gäller som standard bara `stage`; ta med `stage` när du väljer `init`, och ta med `init` för att välja `shutdown`. Spawning och lokalisering i världsgenereringen väljs separat med stegmasken. Andra typer av anspråk som stöds gäller som standard alla sina åtgärder. En leverantör som inte stöds returnerar `unsupported`, och ett anspråk som inte ägs av den här pluginen returnerar `stale_handle`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 161 | 1.0 | global, bara laddningsfasen | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_provider_claim_ops(uint64_t ctx, uint64_t provider, uint32_t ops);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | Anspråket. |
| `ops` | `u32` | Åtgärderna det täcker, `1 << op` för var och en. Noll, eller en bit för en åtgärd som leverantören inte har, returnerar `bad_argument`. |

Returnerar 0 vid framgång.

## storage_claim

Erbjuder förhandlad lagring för ett namngivet mål. Värden avvisar ett tomt mål och de reserverade målen `anvil` och `memory`. Ett äldre anspråk på `chunk_storage` kan inte öppna en låst värld.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 169 | 1.0 | global, bara laddningsfasen | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_storage_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t format, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `target` | `str` | Namnet som en värld uttryckligen kan välja. |
| `format` | `u32` | Lagringsformatets version (inte noll) som används för låsningen. |

Resultat: [`handle:provider`](README.md#handles). Anspråket som används när en lagringsinstans öppnas.

## storage_file_read

Läser en vanlig fil i den aktuella lagringen. En fil som saknas returnerar not_found.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 180 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_storage_file_read(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `store` | `u64` | Det levande lagringshandtaget från open. |
| `name` | `str` | Ett relativt filnamn. |

Resultat: `bytes`. Filens innehåll.

## storage_file_replace

Ersätter atomiskt en vanlig fil i den aktuella lagringen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 181 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_storage_file_replace(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `store` | `u64` | Det levande lagringshandtaget från open. |
| `name` | `str` | Ett relativt filnamn. |
| `data` | `bytes` | Det ersättande innehållet. |

Returnerar 0 vid framgång.

## storage_file_rename

Flyttar atomiskt en vanlig fil inom den aktuella lagringen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 182 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_storage_file_rename(uint64_t ctx, uint64_t store, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `store` | `u64` | Det levande lagringshandtaget från open. |
| `from` | `str` | Källans namn. |
| `to` | `str` | Målets namn. |

Returnerar 0 vid framgång.

## storage_file_remove

Tar bort en vanlig fil i den aktuella lagringen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 183 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_storage_file_remove(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `store` | `u64` | Det levande lagringshandtaget från open. |
| `name` | `str` | Ett relativt filnamn. |

Returnerar 0 vid framgång.

## storage_file_sync

Gör en lagringsfil eller katalog varaktig.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 184 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_storage_file_sync(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `store` | `u64` | Det levande lagringshandtaget från open. |
| `name` | `str` | Ett relativt filnamn, eller tomt för att synka lagringskatalogen. |

Returnerar 0 vid framgång.

## storage_file_read_at

Läser upp till `len` byte från en vanlig lagringsfil vid `offset`. En fil som saknas returnerar not_found.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 218 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_storage_file_read_at(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t offset, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `store` | `u64` | Det levande lagringshandtaget från open. |
| `name` | `str` | Ett relativt filnamn. |
| `offset` | `u64` | Den första byten att läsa. |
| `len` | `u32` | Största antal byte att läsa, upp till 16 MiB. |

Resultat: `bytes`. Bytena som lästes, tomt vid eller efter filens slut.

## storage_file_write_at

Skriver vid `offset` utan att korta filen. Skapar en fil som saknas och fyller luckor med nollor. Skrivningen är inte atomisk eller synkad.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 219 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_storage_file_write_at(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t offset, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `store` | `u64` | Det levande lagringshandtaget från open. |
| `name` | `str` | Ett relativt filnamn. |
| `offset` | `u64` | Den första byten att skriva. |
| `data` | `bytes` | Bytena att skriva, upp till 16 MiB. |

Returnerar 0 vid framgång.

## storage_file_size

Returnerar storleken på en vanlig lagringsfil. En fil som saknas returnerar not_found.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 220 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_storage_file_size(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `store` | `u64` | Det levande lagringshandtaget från open. |
| `name` | `str` | Ett relativt filnamn. |

Resultat: `u64`. Storleken i byte.

## brain_sensor_edit

Tar bort eller ändrar ordningen på en namngiven native sensor i en mobbtyp som styrs av en Brain. Ändringar tillämpas i registreringsordning. En ändring utan matchande post eller med ett mål utanför intervallet har ingen effekt på den Brain. Typer som styrs av mål stöds inte.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 228 | 1.5 | global, bara laddningsfasen | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_brain_sensor_edit(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, const uint8_t* sensor_ptr, size_t sensor_len, int32_t order);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `target` | `str` | Mobbtypen, som `minecraft:villager`. |
| `sensor` | `str` | Den native sensorns namn, som `nearest_living_entities`. |
| `order` | `i32` | Nollbaserat mål i sensorlistan, eller -1 för att ta bort. |

Returnerar 0 vid framgång.

## brain_behavior_edit

Tar bort eller ändrar ordningen på ett namngivet native beteende inom en aktivitet för en mobbtyp som styrs av en Brain. Ändringar tillämpas i registreringsordning. En ändring utan matchande post eller med ett mål utanför intervallet har ingen effekt på den Brain. Typer som styrs av mål stöds inte.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 229 | 1.5 | global, bara laddningsfasen | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_brain_behavior_edit(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, const uint8_t* activity_ptr, size_t activity_len, const uint8_t* behavior_ptr, size_t behavior_len, uint32_t occurrence, int32_t order);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `target` | `str` | Mobbtypen, som `minecraft:villager`. |
| `activity` | `str` | Den native aktivitetens namn, som `core`. |
| `behavior` | `str` | Det native beteendets namn, som `move_to_target`. |
| `occurrence` | `u32` | Nollbaserad förekomst av namnet i den aktiviteten. |
| `order` | `i32` | Nollbaserat mål inom aktiviteten, eller -1 för att ta bort. |

Returnerar 0 vid framgång.

## storage_current_handle

Returnerar det levande lagringshandtaget för det här lagringsanropet, samma som `open` fick. En leverantör kan använda det i stället för att spara handtaget mellan anrop.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 248 | 1.7 | storage | `dynamic_worlds` | `dynamic_worlds` | versionstålig |

```c
int32_t calcite_v1_storage_current_handle(uint64_t ctx, uint64_t* out);
```

Resultat: `u64`. Det levande lagringshandtaget.
