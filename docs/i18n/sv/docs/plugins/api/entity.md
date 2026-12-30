---
title: Entiteter
description: Spawna, flytta, skada, läk och ta bort entiteter, läs deras data och bestäm vart mobbar ska gå och vad de ska anfalla.
---

# Entiteter

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Entiteter efter handtag, och ögonblicksbilder av entiteter i mängd.

## entity_snapshot

En entitets position, rörelse, hälsa och flaggor. Spelare serveras överallt. Mobbar serveras i `mob_ai`-anrop: den agerande mobben som den är nu, andra som de var när tickens `sense`-anrop började; och i `combat`-anrop, som `combat`-leverantören anger. Vanliga regionanrop läser lokala entiteter från återanropets ögonblicksbild.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 40 | 1.0 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_entity_snapshot(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i den här regionen. |

Resultat: [`layout:EntitySnapshot`](types.md#entitysnapshot). Ögonblicksbilden.

## entity_spawn

Spawnar en entitet, som `/summon` gör, när anropet returnerar. Den tar sitt id och sitt UUID i anropet, i den ordning `/summon` skulle, och en enderdrakes delar tar de följande; ett riddjur eller en ryttare som `/summon` lägger till med den, som en spindeljockeys, tar sina egna efter anropets andra spawns. Vanliga regionhändelser, uppgifter och kommandon kan spawna när de kan reservera id:n; annars returnerar detta `wrong_phase`. Returnerar `out_of_region` för en annan värld eller en position utanför den anropande regionen, `wrong_scope` i ett globalt kommandos anrop, och `denied` för en typ som inte kan framkallas eller, på fredlig, en som `/summon` avvisar där. Ett anrop som felar spawnar ingenting. I en hanterare för `player_death` är spawning tillåten utanför entiteternas turer. Om en död inträffar under en entitets tick eller medan en entitetseffekt mellan regioner levereras körs hanteraren ändå, men `entity_spawn` returnerar `wrong_phase`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 41 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_entity_spawn(uint64_t ctx, uint64_t world, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `kind` | [`handle:registry_entry`](README.md#handles) | Entitetstypen, vanilla eller egen, en som kan framkallas. |
| `at` | [`layout:Vec3`](types.md#vec3) | Var, i den här regionen. |
| `nbt` | `bytes` | Extra NBT för entiteten, eller tom. |

Resultat: [`handle:entity`](README.md#handles). Den nya entiteten.

## entity_remove

Tar bort en entitet utan att döda den, och släpper ingenting. Vanliga regionanrop ställer åtgärden i kö. Spelare kan inte tas bort (`denied`).

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 42 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_entity_remove(uint64_t ctx, uint64_t entity);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i den här regionen. |

Returnerar 0 vid framgång.

## entity_teleport

Ber om att teleportera en entitet, som lämnas över vid barriären när den lämnar regionen. Vanliga regionanrop ställer åtgärden i kö. Returnerar `denied` i en hanterare för `player_teleport`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 43 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_entity_teleport(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i den här regionen. |
| `to` | [`layout:Location`](types.md#location) | Vart. |

Returnerar 0 vid framgång.

## entity_set_velocity

Sätter en entitets hastighet. Serveras i `mob_ai`s `act`, och i ett måls `start`, `stop` och `tick`, för den agerande mobben, och tillämpas med dess andra order innan den rör sig. Returnerar `wrong_phase` i `sense`, `can_use` och `can_continue`, och `denied` i ett `mob_ai`-anrop för alla entiteter utom dess mobb. Vanliga regionanrop tar vilken entitet som helst i regionen och ställer åtgärden i kö.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 44 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_entity_set_velocity(uint64_t ctx, uint64_t entity, const uint8_t* velocity_ptr, size_t velocity_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i den här regionen. |
| `velocity` | [`layout:Vec3`](types.md#vec3) | Block per tick, varje komponent ändlig och högst 10 åt endera hållet. |

Returnerar 0 vid framgång.

## entity_damage

Skadar en entitet, och kör vanillas skaderegler och eventuell stridsleverantör. Serveras i `mob_ai`s `act` för den agerande mobben, och tillämpas när anropet returnerar, som `/damage` tilldelar den. Ingen spelare krediteras för skadan, så en anfallare som är en spelare, eller ett tämjt djur eller en häst med en ägare, returnerar `bad_argument`. En mobb som en spelare skadat under de senaste 100 tickarna räknas fortfarande som spelarens dödande, som med `/damage` i vanilla. Returnerar `wrong_phase` i `sense` och i `goal`, och `denied` i ett `mob_ai`-anrop för alla entiteter utom dess mobb. Vanliga regionanrop tar vilken entitet som helst i regionen och ställer åtgärden i kö.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 45 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_entity_damage(uint64_t ctx, uint64_t entity, float amount, uint64_t source, uint64_t attacker);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i den här regionen. |
| `amount` | `f32` | Skadan, före rustning: ändlig och minst 0. |
| `source` | [`handle:registry_entry`](README.md#handles) | Skadetypen. |
| `attacker` | [`handle:entity`](README.md#handles) | Den anfallande mobben, i den här regionen, eller null: inte en spelare, och inte ett tämjt djur eller en häst med en ägare. Kan vara nollhandtaget. |

Returnerar 0 vid framgång.

## entity_heal

Läker en levande entitet, högst upp till dess maximala hälsa. Serveras i `mob_ai`s `act` för den agerande mobben, och tillämpas när anropet returnerar. Returnerar `wrong_phase` i `sense` och i `goal`, och `denied` i ett `mob_ai`-anrop för alla entiteter utom dess mobb. Vanliga regionanrop tar vilken entitet som helst i regionen och ställer åtgärden i kö.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 46 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_entity_heal(uint64_t ctx, uint64_t entity, float amount);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i den här regionen. |
| `amount` | `f32` | Hälsopoäng, ändliga och minst 0. |

Returnerar 0 vid framgång.

## entity_add_effect

Ger en levande entitet en effekt. Serveras i `mob_ai`s `act` för den agerande mobben, och tillämpas när anropet returnerar, som `/effect give` ger den. Returnerar `wrong_phase` i `sense` och i `goal`, och `denied` i ett `mob_ai`-anrop för alla entiteter utom dess mobb. Vanliga regionanrop tar vilken entitet som helst i regionen och ställer åtgärden i kö.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 47 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_entity_add_effect(uint64_t ctx, uint64_t entity, uint64_t effect, int32_t duration, int32_t amplifier, uint32_t flags);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i den här regionen. |
| `effect` | [`handle:registry_entry`](README.md#handles) | Effekten. |
| `duration` | `i32` | Tickar, minst 1, eller -1 för oändligt. |
| `amplifier` | `i32` | Nivån minus ett, från 0 till 255. |
| `flags` | `u32` | Bitar: 1 omgivande, 2 visa partiklar, 4 visa ikon. Inga andra bitar. |

Returnerar 0 vid framgång.

## entity_nbt_read

En entitets fullständiga NBT, som `/data get entity` visar den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 48 | 1.0 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_entity_nbt_read(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i den här regionen. |

Resultat: `bytes`. NBT-compounden.

## entity_nbt_merge

Slår ihop NBT med en entitet, som `/data merge entity` gör.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 49 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_entity_nbt_merge(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i den här regionen. |
| `nbt` | `bytes` | NBT-compounden som ska slås ihop. |

Returnerar 0 vid framgång.

## entities_in_box

Ögonblicksbilder av varje entitet vars position ligger i en låda, i ett anrop. Serveras i `mob_ai`-anrop: spelare först, sedan mobbar i tickordning, som de var innan någon entitet rörde sig den här ticken, när `sense`-anropen började; och i `combat`-anrop, som `combat`-leverantören anger. Vanliga regionanrop listar spelare i anslutningsordning, och sedan icke-spelare i ordning efter entitets-id.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 50 | 1.0 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_entities_in_box(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Lådan, i den här regionen. |

Resultat: [`layouts:EntitySnapshot`](types.md#entitysnapshot). En ögonblicksbild per entitet, i en fast ordning.

## mob_navigate

Beordrar en mobb att gå till en punkt, som ett måls `moveTo` gör: dess navigering hittar vägen och förflyttar den. I `mob_ai`s `act`, och i ett måls `start`, `stop` och `tick`, gäller det bara den agerande mobben, och en annan ger `denied`. I `sense`, `can_use` och `can_continue` returneras `wrong_phase`. Värdar från 1.45 tar det även i andra regionanrop, för vilken mobb som helst i regionen. Den följer det en gång, nästa gång den tänker. Där ger något som inte är en mobb, en enderdrake eller en skyltdocka `unsupported`, och det gör också en mobb som inte följer några vägar: en slime, magmakub, svavelkub, ghast, glad ghast, fantom, vex, fladdermus, bläckfisk, självlysande bläckfisk eller shulker. Tidigare värdar returnerar `denied`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 147 | 1.0 | region, live | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_mob_navigate(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len, double speed);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mobben, i den här regionen. |
| `to` | [`layout:Vec3`](types.md#vec3) | Vart: ändligt, inom 30 000 000 block i sidled, och med y mellan -4 096 och 4 096. |
| `speed` | `f64` | Dess hastighetsmodifierare, ändlig och mellan 0 och 10 inklusive. 1 är dess vanliga gånghastighet. |

Returnerar 0 vid framgång.

## mob_stop

Beordrar en mobb att släppa sin väg. I `mob_ai`s `act`, och i ett måls `start`, `stop` och `tick`, gäller det bara den agerande mobben, och en annan ger `denied`. I `sense`, `can_use` och `can_continue` returneras `wrong_phase`. Värdar från 1.45 tar det även i andra regionanrop, för vilken mobb som helst i regionen. Den följer det en gång, nästa gång den tänker. Där ger något som inte är en mobb, en enderdrake eller en skyltdocka `unsupported`. Tidigare värdar returnerar `denied`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 148 | 1.0 | region, live | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_mob_stop(uint64_t ctx, uint64_t entity);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mobben, i den här regionen. |

Returnerar 0 vid framgång.

## mob_look_at

Beordrar en mobb att vända huvudet mot en punkt i sin vanliga hastighet. I `mob_ai`s `act`, och i ett måls `start`, `stop` och `tick`, gäller det bara den agerande mobben, och en annan ger `denied`. I `sense`, `can_use` och `can_continue` returneras `wrong_phase`. Värdar från 1.45 tar det även i andra regionanrop, för vilken mobb som helst i regionen. Den följer det en gång, nästa gång den tänker. Där ger något som inte är en mobb, en enderdrake eller en skyltdocka `unsupported`. Tidigare värdar returnerar `denied`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 149 | 1.0 | region, live | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_mob_look_at(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mobben, i den här regionen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Punkten: ändlig, inom 30 000 000 block i sidled och 20 000 000 upp eller ned. |

Returnerar 0 vid framgång.

## mob_set_target

Beordrar en mobb att ta ett mål, som ett målmål gör, eller att släppa det den har. Ett mål som den inte kan attackera lämnar den utan mål: en död entitet, en spelare i kreativt läge eller åskådarläge, en ghast, en som en järngolem inte attackerar, eller en tämjd mobbs ägare. En mobb med en ägare tar bara det som en tämjd varg skulle ta åt sin ägare: inte sin ägare, en creeper, en ghast, en tämjd varg med samma ägare, något annat tämjt djur eller tämjd häst, eller en spelare som dess ägare inte kan skada, och ingen spelare medan dess ägare inte är inloggad. Ett mål som den inte får ta returnerar ändå `ok`, och lämnar den utan mål. En creeper som beordras att ta en get behåller det mål den hade, som i vanilla. I `mob_ai`s `act`, och i ett måls `start`, `stop` och `tick`, gäller det bara den agerande mobben, och en annan ger `denied`. I `sense`, `can_use` och `can_continue` returneras `wrong_phase`. Värdar från 1.45 tar det även i andra regionanrop, för vilken mobb som helst i regionen. Den följer det en gång, nästa gång den tänker. Där ger något som inte är en mobb, en enderdrake eller en skyltdocka `unsupported`. Tidigare värdar returnerar `denied`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 150 | 1.0 | region, live | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_mob_set_target(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mobben, i den här regionen. |
| `target` | [`handle:entity`](README.md#handles) | En mobb eller spelare i den här regionen som inte är mobben själv, eller null för inget. Kan vara nollhandtaget. |

Returnerar 0 vid framgång.

## mob_attack

Beordrar en mobb att slå en entitet, som ett närstridsmål gör: när den tänker, om entiteten är inom räckhåll och syns, svingar den och utför sin attack. En entitet som `mob_set_target` skulle lämna den utan, som en död entitet eller en spelare i kreativt läge, träffas inte, och inte heller en som är utom räckhåll eller syn, och anropet returnerar ändå `ok`. Ingenting reglerar takten på slagen, så pluginen sätter nedkylningen. En mobb med en ägare slår bara det som `mob_set_target` skulle låta den ta som mål, och en tämjd varg vars typ en plugin gör anspråk på ger sin ägare ingenting för det den tilldelar. En mobb med attackskada men utan närstridsattack i vanilla, som en väktare, en framkallare, en illusionist, en häxa, en wither, en papegoja eller en kanin, slår med den skadan, och en slem eller magmakub efter sin storlek; en creeper svingar och tilldelar ingenting. Returnerar `unsupported` för en mobb vars typ saknar attackskada, som en ko eller en häst, och för en liten slem, som inte skadar något. I `mob_ai`s `act`, och i ett måls `start`, `stop` och `tick`, gäller det bara den agerande mobben, och en annan ger `denied`. I `sense`, `can_use` och `can_continue` returneras `wrong_phase`. Värdar från 1.45 tar det även i andra regionanrop, för vilken mobb som helst i regionen. Den följer det en gång, nästa gång den tänker. Där ger något som inte är en mobb, en enderdrake eller en skyltdocka `unsupported`. Tidigare värdar returnerar `denied`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 151 | 1.0 | region, live | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_mob_attack(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mobben, i den här regionen. |
| `target` | [`handle:entity`](README.md#handles) | En mobb eller spelare i den här regionen som inte är mobben själv. |

Returnerar 0 vid framgång.

## entity_remove_effect

Tar bort en effekt från en levande entitet. Serveras i `mob_ai`s `act` för den agerande mobben, och tillämpas när anropet returnerar. Returnerar `wrong_phase` i `sense` och i `goal`, och `denied` i ett `mob_ai`-anrop för alla entiteter utom dess mobb. Vanliga regionanrop tar vilken entitet som helst i regionen och ställer åtgärden i kö.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 152 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_entity_remove_effect(uint64_t ctx, uint64_t entity, uint64_t effect);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i den här regionen. |
| `effect` | [`handle:registry_entry`](README.md#handles) | Effekten. |

Returnerar 0 vid framgång.

## entity_world

Världen en entitet är i. Fungerar även för en spelares entitet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 280 | 1.20 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_entity_world(uint64_t ctx, uint64_t entity, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i den här regionen. |

Resultat: [`handle:world`](README.md#handles). Världen.

## entity_by_uuid

En inläst entitet i valfri värld, efter dess UUID. En spelares UUID ger spelarens entitet om spelaren är online. Returnerar `not_found` när ingen sådan entitet är inläst.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 281 | 1.20 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_entity_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID:t. |

Resultat: [`handle:entity`](README.md#handles). Entiteten.

## entity_filter

Skapar ett filter för entiteter medan pluginen laddas, eller hittar det som den skapade då med samma `spec`. En entitet går igenom när den uppfyller alla nycklar som anges. `types` är en lista med id:n för entitetstyper, där en räcker. `type_tag` är en tagg för entitetstyper, utan `#`. `category` är en mobbkategori, som `monster`, `creature` eller `misc`. Utan nycklar går alla igenom. Id:n utan namnrymd är vanillas. En typ eller tagg som servern inte har matchar ingenting och loggas en gång. Taggar läses om efter `/reload`. Returnerar `bad_argument` för en okänd nyckel eller kategori, `budget_exceeded` vid fler än 64 filter i en plugin, och efter laddningen `not_found` för ett filter som pluginen aldrig skapade. En annan plugins filter ger `stale_handle`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 438 | 1.43 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_entity_filter(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `spec` | `bytes` | Ett NBT-compound med det som söks: `types`, `type_tag` och `category`, alla valfria. |

Resultat: [`handle:filter`](README.md#handles). Filtret. Samma `spec` ger alltid samma.

## entity_matches

Om en entitet, spelare eller inte, går igenom ett filter.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 440 | 1.43 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_entity_matches(uint64_t ctx, uint64_t entity, uint64_t filter, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i den här regionen. |
| `filter` | [`handle:filter`](README.md#handles) | Filtret, ett av pluginens egna. |

Resultat: `bool`. Om den går igenom.

## entity_swing

Köar en armrörelse om anropet lyckas. Entiteten måste vara levande. Anfallsstyrkan påverkas inte. Inget händer under första halvan av en tidigare sving, eller om föremålet i spelarens hand inte kan svingas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 461 | 1.74 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_entity_swing(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t kind, int32_t duration, uint32_t to_self);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En spelare, varelse eller ett rustningsställ. |
| `hand` | `u32` | 0 för huvudhanden, 1 för den andra. |
| `kind` | `u32` | 0 utan rörelse, 1 för slag, 2 för stick. |
| `duration` | `i32` | Grundtid i tick, minst noll. En sving kan inte avslutas i förtid. |
| `to_self` | `bool` | Skicka även rörelsen till spelaren som svingar armen. |

Returnerar 0 vid framgång.

## entity_hurt_animation

Vid ett lyckat anrop köas en träffanimation. Entiteten tar ingen skada och knuffas inte bort. Bara spelare som följer entiteten ser animationen, samt den träffade spelaren om du väljer den som mottagare.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 466 | 1.79 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_entity_hurt_animation(uint64_t ctx, uint64_t entity, float yaw, uint64_t viewer, uint32_t to_self);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Spelaren, moben eller rustningsstället som ska se ut att bli träffad. |
| `yaw` | `f32` | Riktningen som träffen kommer från, i grader medurs från rakt fram. Värdet måste vara ändligt. Bara den träffade spelarens kamera använder det. |
| `viewer` | [`handle:player`](README.md#handles) | En mottagare, även den träffade spelaren själv. Utan mottagare visas träffen för alla som följer entiteten utom den träffade spelaren. Kan vara nollhandtaget. |
| `to_self` | `bool` | Visa träffen även för den träffade spelaren, utöver mottagaren eller spelarna som följer entiteten. Ignoreras för andra entiteter. |

Returnerar 0 vid framgång.

## projectile_hit_entity

Köar en träff med en projektil på en entitet. Även om begäran lyckas kan `projectile_hit` avbryta träffen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 475 | 1.86 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_projectile_hit_entity(uint64_t ctx, uint64_t projectile, uint64_t target, uint32_t use_point, const uint8_t* at_ptr, size_t at_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | En pil, ett kastat föremål, en fiskekrok, ett eldklot eller en annan flygande projektil. |
| `target` | [`handle:entity`](README.md#handles) | En annan entitet i samma värld. |
| `use_point` | `bool` | Använd `at` för spelhändelsen vid nedslaget. Annars används projektilens position när träffen behandlas. |
| `at` | [`layout:Vec3`](types.md#vec3) | En punkt med ändliga koordinater i världen. Ignoreras när `use_point` är falskt. |

Returnerar 0 vid framgång.

## entity_nbt_remove

Tar bort ett NBT-fält på den översta nivån när ändringen genomförs. Om fältet saknas händer inget. Returnerar `denied` för en spelare och för `id`, `UUID` och `Pos`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 483 | 1.98 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_entity_nbt_remove(uint64_t ctx, uint64_t entity, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten i den här regionen. |
| `name` | `str` | Ett bokstavligt fältnamn på 1 till 65535 byte. |

Returnerar 0 vid framgång.

## entity_damage_with

Köar en träff med källa och data från en plugin. Servern bestämmer skadereglerna. Träffen räknas även om `direct` eller `attacker` är borta då, som en snöboll efter sin egen träff.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 504 | 1.128 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_entity_damage_with(uint64_t ctx, uint64_t entity, float amount, const uint8_t* source_ptr, size_t source_len, const uint8_t* context_ptr, size_t context_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten som tar skada. |
| `amount` | `f32` | Ändlig skada på minst noll före rustning. |
| `source` | [`layout:DamageSource`](types.md#damagesource) | Endast flagga 512 för en position tillåts. En angripare kräver en direkt entitet. Ingen av dem får vara en spelare eller ett djur med ägare. |
| `context` | `bytes` | En sammansatt NBT-tagg i nätverksformat på högst 4096 byte. Avkodaren har en kvot på 16384 byte. Tomma byte räknas som en tom sammansatt tagg. |

Returnerar 0 vid framgång.

## entity_weapon

Läser föremålsstapeln för den aktuella attacken. Andra entitetstyper ger `bad_argument`. En begränsad vy kan ge `unsupported` eller `wrong_phase`. Svar över 1 MiB ger `budget_exceeded`. Anropet ger `conflict` om en annan tråd har hand om entiteten.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 529 | 1.148 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_entity_weapon(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En entitet i regionen eller, med `whole_world`, valfri inläst entitet. |

Resultat: `bytes`. En namnlös sammansatt NBT-tagg med strängen `source` (`main_hand`, `off_hand`, `spin`, `arrow`, `spectral_arrow`, `trident`, `snowball` eller `ice_ball`) och den valfria stapeln `item`. `AttackWeapon.read` kontrollerar stapeln.

## entities_in_box_filtered

Läser samma positioner i samma ordning som `entities_in_box` och behåller bara entiteter som matchar ett registrerat filter. Filtret använder själva ögonblicksbilderna.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 539 | 1.154 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_entities_in_box_filtered(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint64_t filter, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Världen. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Blockgränserna, båda inräknade. |
| `filter` | [`handle:filter`](README.md#handles) | Ett filter som detta insticksprogram har registrerat. |

Resultat: [`layouts:EntitySnapshot`](types.md#entitysnapshot). Matchande ögonblicksbilder i frågans ordning.

## entity_active_item

Läser föremålet som användes vid den senaste uppdateringen. Återanropet måste ha tillgång till den lokala entiteten. Väntande ändringar av platser påverkar inte avläsningen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 559 | 1.161 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_entity_active_item(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En spelare, en levande mobb eller ett rustningsställ. |

Resultat: `bytes`. En namnlös NBT-tagg av typen Compound på högst 1 MiB. Den är tom om inget föremål används eller om det saknas en användbar stack. Annars innehåller den `hand` (Int, 0 för huvudhanden eller 1 för den andra handen), `item` (Compound), `duration` och `remaining` (Int) samt ibland `block_delay` (Int, endast för spelare). Tiderna är antal tick med tecken. `remaining` kan vara negativt.

## entity_display_update

Ändra inställningarna för en befintlig visningsentitet utan att läsa in innehållet igen. Interpoleringen startar bara om när du uttryckligen anger startfördröjningen. Utan den hoppar en pågående animation när du ändrar transformationen, billboard, ljusstyrkan, skugginställningarna eller interpoleringens längd.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 571 | 1.166 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_entity_display_update(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i den här regionen. |
| `nbt` | `bytes` | Inställningarna i en sammansatt NBT-tagg. |

Returnerar 0 vid framgång.

## entity_display_delay

Läs den startfördröjning som är registrerad för visningsentiteten.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 572 | 1.166 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_entity_display_delay(uint64_t ctx, uint64_t entity, int32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i den här regionen. |

Resultat: `i32`. Fördröjningen i tick, med tecken.

## entity_recovery

Läser av projektilerna som sitter i kroppen och skyddet mot upprepade träffar. En otillgänglig entitet i en begränsad vy kan ge `unsupported`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 622 | 1.177 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_entity_recovery(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En spelare, en mobb eller ett rustningsställ som anropet har åtkomst till. |

Resultat: [`layout:LivingRecovery`](types.md#livingrecovery). Aktuella antal, nedräkningar och skadetröskel.

## entity_fishing_hook

Läser en fiskekrok. Drar inga slumptal och tittar inte på något block.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 626 | 1.177 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_entity_fishing_hook(uint64_t ctx, uint64_t hook, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | En fiskekrok i den här regionen. En annan entitet ger `bad_argument`. |

Resultat: [`layout:FishingHook`](types.md#fishinghook). Kroken som den är nu. En hanterare för `fishing_hook_state` hittar fortfarande det tillstånd som kroken är på väg ur.

## mob_route

Läser rutten som en mobb är på. Ger `not_found` för en mobb utan rutt, `unsupported` för något som inte följer några vägar, som med `mob_navigate`, och `conflict` för en mobb mitt i sin tur.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 636 | 1.177 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_mob_route(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mobben, i den här regionen. |

Resultat: `bytes`. Rutten i little-endian: nästa nods index (`u32`), 1 om den når sitt mål (`u32`), målets x, y och z och räckvidden (`i32` vardera), blocken som är kvar från dess sista nod till målet längs axlarna (`f32`), antalet noder (`u32`), och sedan x, y och z (`i32` vardera) för varje nod.

## mob_find_route

Hittar rutten som en mobb skulle ta från där den är, med sin egen storlek, sina vägkostnader och sina gränser. Läser bara inladdade chunkar och lämnar mobben och dess slumptal i fred. Om målet inte går att nå slutar rutten så nära som sökningen kom. Ger `not_found` om mobben inte kan söka efter en rutt nu, som i luften, om det inte finns någon eller om målet ligger utanför världsgränsen eller i en chunk som inte är inladdad. Ger `unsupported` för något som inte följer några vägar eller för en typ vars `pathfinding` en plugin har tagit över, och kan ge `conflict` mitt i en mobbs tur.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 637 | 1.177 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_mob_find_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mobben, i den här regionen. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | Blocket att ta sig till, inom 30 000 000 block i sidled och 4 096 uppåt eller nedåt. En mobb som går siktar på marken där. |
| `reach` | `i32` | Hur många block från målet, längs axlarna, som räknas som framme, från 0 till 256. |

Resultat: `bytes`. Rutten, som `mob_route` ger den, med sin första nod som nästa.

## mob_follow_route

Beordrar en mobb att följa en rutt som hittats åt den, med samma regler som `mob_navigate`. Den söker efter rutten igen när den ger sig av och följer den bara om den fortfarande slutar vid `end`. Annars fortsätter den som förut. Ordern ersätter en tidigare `mob_navigate` eller `mob_stop`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 638 | 1.177 | region, live | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_mob_follow_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, const uint8_t* end_ptr, size_t end_len, double speed);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mobben, i den här regionen. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | Ruttens mål. |
| `reach` | `i32` | Ruttens räckvidd, från 0 till 256. |
| `end` | [`layout:BlockPos`](types.md#blockpos) | Ruttens sista nod. |
| `speed` | `f64` | Dess hastighetsmodifierare, ändlig och mellan 0 och 10 inklusive. |

Returnerar 0 vid framgång.

## mob_navigation

Läser hur en mobb hittar och följer sina rutter. Ger `not_found` för en mobb i en chunk som inte tickar, `unsupported` för något som inte följer några vägar, och kan ge `conflict` mitt i en mobbs tur.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 639 | 1.177 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_mob_navigation(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mobben, i den här regionen. |

Resultat: [`layout:MobNavigation`](types.md#mobnavigation). Dess inställningar och gränser.

## mob_set_navigation

Anger vad en mobbs rutter får göra så länge den är inladdad. Det gäller när anropet returnerar, från nästa rutt som mobben söker efter. Ett skydd lämnar mobben som den är. I ett måls anrop returneras `wrong_phase`. Spelet ställer in en del av detta självt, som dörrarna för en vindicator under en räd, och det ersätter dina.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 640 | 1.177 | region, live | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_mob_set_navigation(uint64_t ctx, uint64_t entity, uint32_t chosen);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mobben, i den här regionen, en som följer vägar. |
| `chosen` | `u32` | Bitarna 1 ange om den flyter, 2 får flyta, 4 ange om den öppnar dörrar, 8 får öppna dörrar, 16 ange om den går genom öppna dörrar, 32 får gå igenom. |

Returnerar 0 vid framgång.

## mob_start_route

Skickar en mobb längs rutten till ett block och berättar om den går. Den söker som `mob_find_route`, och mobben tar rutten när anropet returnerar, innan dess mål körs nästa gång. False om det inte finns någon rutt, om målet ligger utanför världsgränsen eller i en chunk som inte är inladdad eller om mobben inte kan söka efter en nu eller inte agerar på egen hand. Ändringar som samma anrop gör i världen kan fortfarande stoppa den. I en leverantörs anrop returneras `wrong_phase`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 641 | 1.177 | region, live | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_mob_start_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, double speed, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mobben, i den här regionen. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | Blocket att ta sig till, som i `mob_find_route`. |
| `reach` | `i32` | Hur många block från målet, längs axlarna, som räknas som framme, från 0 till 256. |
| `speed` | `f64` | Dess hastighetsmodifierare, ändlig och mellan 0 och 10 inklusive. |

Resultat: `bool`. Om mobben går.

## mob_look

Beordrar en mobb att vända huvudet mot en punkt med en hastighet du väljer, med samma regler som `mob_look_at`. Den räknas som samma sorts order.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 642 | 1.177 | region, live | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_mob_look(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len, float turn, float tilt);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mobben, i den här regionen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Punkten. |
| `turn` | `f32` | Hur många grader huvudet vrids per tick, från 0 till 180. |
| `tilt` | `f32` | Hur många grader den tittar upp eller ned som mest, från 0 till 180. |

Returnerar 0 vid framgång.

## mob_behavior

Läser hur en mobb beter sig på egen hand. Ger `unsupported` för något som inte är en mobb, en enderdrake eller en skyltdocka, och kan ge `conflict` mitt i en mobbs tur.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 643 | 1.177 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_mob_behavior(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mobben, i den här regionen. |

Resultat: [`layout:MobBehavior`](types.md#mobbehavior). Hur den beter sig nu.

## mob_set_behavior

Anger hur en mobb beter sig på egen hand. En som inte agerar rör sig fortfarande när den knuffas, träffas eller faller, och flyter om dess mål skulle göra det, men följer inga order. Det gäller när anropet returnerar och sparas med mobben. Ett skydd lämnar mobben som den är. I ett måls anrop returneras `wrong_phase`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 644 | 1.177 | region, live | `providers` | `providers` | versionstålig |

```c
int32_t calcite_v1_mob_set_behavior(uint64_t ctx, uint64_t entity, uint32_t chosen);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mobben, i den här regionen. |
| `chosen` | `u32` | Bitarna 1 ange om den agerar på egen hand, 2 den gör det, 4 ange vad den gör på fredlig, 8 den försvinner, 16 den stannar, ingen av dem för vad dess typ gör. |

Returnerar 0 vid framgång.
