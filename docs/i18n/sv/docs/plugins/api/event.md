---
title: Händelsefunktioner
description: Prenumerera på serverns händelser, ändra eller avbryt dem och definiera en plugins egna händelser.
---

# Händelsefunktioner

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Prenumerera på händelser, ändra och avbryta den aktuella, och händelser som pluginer definierar.

## event_subscribe

Prenumererar pluginen på en händelse. Värden skickar bara ut händelser som någon plugin prenumererar på, så en oanvänd händelse kostar ingenting. Vissa händelser kräver en behörighet utöver `events`, och returnerar `missing_capability` utan den: `action_audit` för `block_break_check`, `block_break_committed`, `item_pickup_committed` och `world_restore_result`, `protect_mining` för `player_break_check` med en prioritet under `observe`, `mine_as_player` för `player_mined` och `player_break_result`, och `virtual` för `virtual_menu`. `player_teleport_result`, `player_drop_result` och `terrain_result` kräver även `world_write`. `plugin_broadcast` kräver `broadcast_filter`. En prenumeration på `service_change` kräver också `messaging`. `player_profile_result` behöver också `net_http`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 74 | 1.0 | global, bara laddningsfasen | `events` | `core` | versionstålig |

```c
int32_t calcite_v1_event_subscribe(uint64_t ctx, uint32_t event, uint32_t priority, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `event` | `event` | Händelsens id. |
| `priority` | [`enum:Priority`](types.md#priority) | När hanteraren körs. |

Resultat: [`handle:subscription`](README.md#handles). Prenumerationen.

## event_cancel

Avbryter den aktuella händelsen eller häver avbrottet. En avbruten händelse förblir avbruten om inte en senare hanterare häver det. Returnerar `denied` i en hanterare för `observe`, eller där händelsen inte kan avbrytas, som en `block_break` som inte kan avbrytas. Det en hanterare gör genomförs när den returnerar, oavsett om händelsen till slut avbryts eller inte. Ett veto i `player_break_check`, `block_break_check` eller `player_sign_command` kan inte återkallas, och att försöka returnerar `denied`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 75 | 1.0 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_event_cancel(uint64_t ctx, uint32_t cancelled);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `cancelled` | `bool` | Om den är avbruten. |

Returnerar 0 vid framgång.

## event_cancelled

Om den aktuella händelsen hittills är avbruten.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 76 | 1.0 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_event_cancelled(uint64_t ctx);
```

Returnerar 1 för ja och 0 för nej.

## event_set_field

Ändrar ett av den aktuella händelsens ändringsbara fält, som senare hanterare ser, och för en pluginhändelse även dess utlösare. Returnerar `denied` i en hanterare för `observe`, för en pluginhändelses skrivskyddade fält, eller för ett fält som inte längre kan ändras, som en `block_break`s `drops` när en del har spawnat. För en inbyggd händelse returneras `bad_argument` för ett värde av fel typ eller utanför fältets gränser, och för ett föremål, ensamt eller i en lista, som är ogiltigt eller inte kan sparas, till exempel för att det saknar `id`, är okänt eller har för djupt nästlade data. `drops` i `block_break`, `entity_death` och `player_death` kan inte heller ha ett verktyg utan hållbarhet kvar. För en pluginhändelse returneras `not_found` för ett fält som dess schema inte anger och `bad_argument` för ett värde vars NBT-tagg skiljer sig från fältets.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 77 | 1.0 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_event_set_field(uint64_t ctx, const uint8_t* field_ptr, size_t field_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `field` | `str` | Fältets namn. |
| `value` | `bytes` | Det nya värdet, som den NBT-tagg som dess typ använder. Tomt utelämnar ett valfritt fält; en pluginhändelses fält kan inte utelämnas. |

Returnerar 0 vid framgång.

## event_define

Definierar en pluginhändelse som andra pluginer kan prenumerera på. En händelse behåller sitt id genom pluginens live-omladdningar: en ny version som definierar den igen kan lägga till fält, och en som tar bort ett fält eller ändrar ett fälts typ eller om det är ändringsbart laddas inte om. Returnerar `bad_argument` för ett felaktigt namn eller schema, `conflict` för ett namn som pluginen redan definierat i den här laddningen och `budget_exceeded` över 256 händelser som en plugin definierat i den här körningen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 78 | 1.0 | global, bara laddningsfasen | `messaging` | `plugin_events` | versionstålig |

```c
int32_t calcite_v1_event_define(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* schema_ptr, size_t schema_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Händelsens namn, i pluginens namnrymd: 1 till 128 av `a-z`, `0-9`, `_`, `-` och `.`, som en tjänsts. |
| `schema` | `bytes` | En NBT-compound med en post för varje fält, högst 64: en compound med `type`, en sträng som anger fältets typ för prenumeranterna, och `mutable`, en byte, 1 där prenumeranter får ändra fältet med `event_set_field`. Ett fält utan `mutable` är skrivskyddat. |

Resultat: `u32`. Händelsens id, på eller över `plugin_event_base`.

## event_fire

Utlöser en pluginhändelse som pluginen definierat, och kör dess prenumeranter i det här omfånget innan den returnerar, i den ordning och med det avbrott som inbyggda händelser har. Varje hanterare körs som ett tjänsteanrop: begränsad till den tid som utlösaren har kvar, högst 4 anrop djupt räknat med tjänsteanrop och utlösningar, och behålls bara om utlösarens anrop lyckas. En hanterare som avvisas av tidsskäl, eller vars plugin redan finns i kedjan, hoppas över. Returnerar `denied` för en annan plugins händelse och i ett `mob_ai`-anrop, `on_unload` eller en behörighetsleverantörs anrop, `not_found` för en okänd, `bad_argument` för en payload som inte har exakt schemats fält, efter namn, vart och ett en gång och i sin kortaste form, med en rå nollbyte i en sträng, över 1 MiB, eller med ett värde vars NBT-typ inte är fältets, oavsett om någon prenumererar eller inte, och `wrong_phase` i `on_load`. Ett fält av en typ som schemat självt namnger kontrolleras inte närmare.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 79 | 1.0 | region, global, server, live | `messaging` | `plugin_events` | versionstålig |

```c
int32_t calcite_v1_event_fire(uint64_t ctx, uint32_t event, const uint8_t* payload_ptr, size_t payload_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `event` | `u32` | Id:t som `event_define` gav. |
| `payload` | `bytes` | Fälten, som en NBT-compound med vart och ett av schemats. |

Resultat: `bytes`. En byte, 1 där händelsen slutade avbruten och 0 där inte, och sedan dess fält som hanterarna lämnade dem, som en NBT-compound: payloadens egna byte där ingen hanterare satte någon.

## event_lookup

Hittar en annan plugins händelse efter dess namn, för att prenumerera på den med `event_subscribe`. Pluginen som definierar den laddas först där anroparen beror på den, hårt eller mjukt. Returnerar `not_found` där den pluginen inte är laddad eller inte definierar någon sådan händelse.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 156 | 1.0 | global, bara laddningsfasen | `events` | `plugin_events` | versionstålig |

```c
int32_t calcite_v1_event_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `plugin` | `str` | Den definierande pluginens id. |
| `name` | `str` | Händelsens namn. |

Resultat: `u32`. Händelsens id.

## event_flags

Vad hanteraren kan göra med den aktuella händelsen: om den kan avbryta den eller ändra ett av dess fält, och om den hittills är avbruten. Läs det före en åtgärd som kräver att händelsen avbryts, eftersom vissa händelser inte alltid kan avbrytas, som en `block_break`. En hanterare för `observe` får varken `cancellable` eller `writable`. Returnerar `wrong_phase` utanför en händelsehanterare.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 275 | 1.17 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_event_flags(uint64_t ctx, uint32_t* out);
```

Resultat: [`enum:EventFlag`](types.md#eventflag). Bitarna i `EventFlag`.

## event_subscribe_filtered

Prenumererar på en händelse för de entiteter som ett filter släpper igenom, så att hanteraren inte anropas för de andra. Det fungerar för `entity_death`, `entity_land`, `mob_block_contact`, `player_attack_entity`, `player_spin_contact`, `player_interact_entity`, `effect_apply`, `entity_effect_tick`, `sulfur_launch`, `projectile_hit`, `projectile_enter_liquid`, `portal_use` och `portal_exit`, och ger `bad_argument` för andra händelser. För båda projektilhändelserna gäller filtret själva projektilen. En plugin kan prenumerera på en händelse en gång per prioritet, med eller utan filter. En andra gång returneras `conflict`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 439 | 1.43 | global, bara laddningsfasen | `events` | `core` | versionstålig |

```c
int32_t calcite_v1_event_subscribe_filtered(uint64_t ctx, uint32_t event, uint32_t priority, uint64_t filter, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `event` | `event` | Händelsens id. |
| `priority` | [`enum:Priority`](types.md#priority) | När hanteraren körs. |
| `filter` | [`handle:filter`](README.md#handles) | Filtret, ett av pluginens egna. |

Resultat: [`handle:subscription`](README.md#handles). Prenumerationen.

## event_set_required

Om spelare kan fortsätta bryta block utan pluginens `player_break_check`-hanterare med prioriteten `priority` när pluginen har stängts av. En hanterare krävs om inte det här anropet säger något annat: medan pluginen är avstängd nekas varje brytning tills servern startas om. Med `required` false fortsätter brytningarna utan den. Medan pluginen körs nekar ett misslyckat anrop av hanteraren fortfarande den brytningen. Ger `unsupported` för en annan händelse, `bad_argument` för `observe`, som aldrig stoppar en brytning, och `not_found` om pluginen inte prenumererar med `priority`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 443 | 1.47 | global, bara laddningsfasen | `events` | `core` | versionstålig |

```c
int32_t calcite_v1_event_set_required(uint64_t ctx, uint32_t event, uint32_t priority, uint32_t required);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `event` | `event` | Id:t för `player_break_check`. |
| `priority` | [`enum:Priority`](types.md#priority) | Prioriteten som hanteraren prenumererar med. |
| `required` | `bool` | Om brytningar nekas utan hanteraren. |

Returnerar 0 vid framgång.

## event_mend_plan

Under `item_mend` kan du se förslaget för det här steget med alla ändringar hittills av mål, mängd och kvarvarande erfarenhet. Om reparationen avbryts eller målet är ogiltigt förbrukas ingen erfarenhet. Utanför händelsen returneras `wrong_phase`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 514 | 1.137 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_event_mend_plan(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En namnlös NBT-sammansättning med Int-fälten `target`, `amount`, `spent` och `left` samt Byte-fältet `cancelled`. Mängden begränsas av skadan på målet. Senare hanterare kan ändra förslaget.

## event_levels

Säger på vilka av de sex nivåerna i `EventLevel` pluginen hör en inbyggd händelse som den prenumererar på, i stället för prioriteterna i `event_subscribe`. Det gäller från att anropet är över, även medan servern körs, och en tom mängd gör att pluginen inte anropas för händelsen. På samma nivå går hanterare i den ordning de kom. `early`, `normal` och `late` är desamma som i `Priority`, och `observe` kommer efter alla sex. Varje anrop säger vilka nivåer det gäller: målet är händelsens ID plus mängden gånger 2^40. Nivåer som följer på varandra utan att någon annan lyssnar emellan kommer i ett anrop. En `@on`-hanterare för händelsen anropas för vart och ett av dem.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 754 | 1.193 | region, global, net, server, live | `events` | `core` | versionstålig |

```c
int32_t calcite_v1_event_levels(uint64_t ctx, uint32_t event, uint32_t levels);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `event` | `event` | Händelsens ID. En plugins egen händelse ger `bad_argument`, och en som pluginen inte prenumererar på ger `not_found`. |
| `levels` | [`enum:EventLevel`](types.md#eventlevel) | Bitarna i `EventLevel`, 0 för ingen. Andra bitar ger `bad_argument`. |

Returnerar 0 vid framgång.
