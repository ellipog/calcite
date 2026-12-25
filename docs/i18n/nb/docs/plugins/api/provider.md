---
title: Leverandørfunksjoner
description: Overta eller pakk inn et spillsystem, som mob-AI, tillatelsessjekker eller hvor chunker lagres.
---

# Leverandørfunksjoner

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Overtakelse av spillsystemer for å pakke dem inn eller erstatte dem, og kall til neste leverandør eller vanillas egen.

## provider_claim

Registrerer en plugin for et bestemt mål i et spillsystem, slik at den kan legge et lag rundt systemet eller erstatte det.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 99 | 1.0 | global, bare i innlastingsfasen | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_provider_claim(uint64_t ctx, uint32_t provider, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `provider` | `provider` | Leverandørens ID. |
| `target` | `str` | Hva som omfattes, for eksempel `minecraft:overworld` eller `minecraft:zombie`, eller tomt for alt. Et tomt `auth`-mål dekker bare direkte innlogginger i offline-modus. |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | Pakke inn eller erstatte. |
| `priority` | `i32` | Høyere prioritet kjører først ved innpakking og vinner ved erstatning. |

Resultat: [`handle:provider`](README.md#handles). Registreringen.

## provider_call_next

Kjører neste leverandør i kjeden for den aktive operasjonen. Det kan være et lag fra en annen plugin, en erstatning eller vanillas egen implementasjon. Kan kalles én gang per operasjon. Utenom `mob_ai` og `block_rules` kan du bare kalle den hvis `provider_call_vanilla` ikke har kjørt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 100 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_provider_call_next(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | Registreringen som det aktive kallet gjelder. |
| `input` | `bytes` | Operasjonens inndata, uendret eller endret. |

Resultat: `bytes`. Operasjonens utdata.

## provider_call_vanilla

Kjører vanillas implementasjon av den aktive operasjonen og hopper over resten av kjeden. Kan kalles én gang per operasjon. Utenom `mob_ai` og `block_rules` kan du bare kalle den hvis `provider_call_next` ikke har kjørt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 101 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_provider_call_vanilla(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | Registreringen som det aktive kallet gjelder. |
| `input` | `bytes` | Operasjonens inndata. |

Resultat: `bytes`. Operasjonens utdata.

## permission_invalidate

Den aktive tilgangsleverandøren kaller denne funksjonen utenfor en tillatelsessjekk etter en endring av en spiller eller gruppe. Når callbacken lykkes, utløper alle avgjørelser om kommandoer, også for denne ticken. Påloggede spillere får nye kommandotrær.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 136 | 1.0 | global, region, net, server, live | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_permission_invalidate(uint64_t ctx);
```

Returnerer 0 når kallet lykkes.

## goal_remove

Fjerner et mål fra listen over vanlige mål eller angrepsmål for en målstyrt mobtype ved hjelp av klassenavnet i vanilla. Dette gjelder alle nye mobs av typen og, fra neste tick, alle som allerede er lastet. Målet beholder plassen sin, men starter aldri. Kjører målet allerede, stopper det med sin egen `stop` ved neste fulle tick for mål. Navn som ingen mål i vanilla har, gir `not_found`. Navn som typen aldri legger til eller bare legger til i bestemte tilstander, godtas. En zombie legger for eksempel bare til `BreakDoorGoal` når den kan knuse dører. Endringen gjelder når typen legger til målet, også senere ved bytte av våpen eller vanskelighetsgrad. Hvis denne eller en annen aktiv plugin allerede har endret samme mål med samme prioritet eller en av prioritetene er -1, får du `conflict`. Når pluginen deaktiveres, får mobene målet tilbake ved neste tick. Hjernestyrte typer som landsbyboere og andre typer enn mobs gir `unsupported`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 153 | 1.0 | global, bare i innlastingsfasen | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_goal_remove(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `target` | `str` | Mobtypen, for eksempel `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | Vanlige mål eller angrepsmål. |
| `goal` | `str` | Klassenavnet til målet uten pakkenavn, for eksempel `RandomStrollGoal`. Skjelettets nærkampmål heter `MeleeAttackGoal`. |
| `priority` | `i32` | Prioriteten typen gir målet, eller -1 for alle prioriteter. |

Returnerer 0 når kallet lykkes.

## goal_move

Endrer prioriteten til et vanlig mål eller et angrepsmål for alle mobs av en målstyrt type ved hjelp av klassenavnet i vanilla. Endringen gjelder som ved `goal_remove`. Målet beholder plassen i rekkefølgen typen la det til i. Velgeren sjekker målene i denne rekkefølgen. Flytter du et mål til en opptatt prioritet, avgjør derfor den opprinnelige rekkefølgen hvilket som kommer først. Som i vanilla kan et mål bare overta kontrollen fra et aktivt mål med høyere prioritetstall. Ved lik prioritet erstatter de ikke hverandre. Navn, konflikter og deaktivering følger reglene til `goal_remove`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 154 | 1.0 | global, bare i innlastingsfasen | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_goal_move(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority, int32_t to);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `target` | `str` | Mobtypen, for eksempel `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | Vanlige mål eller angrepsmål. |
| `goal` | `str` | Klassenavnet til målet uten pakkenavn, for eksempel `RandomStrollGoal`. |
| `priority` | `i32` | Prioriteten typen gir målet, eller -1 for alle prioriteter. |
| `to` | `i32` | Ny prioritet, minst 0. |

Returnerer 0 når kallet lykkes.

## goal_add

Legger til pluginens eget mål eller angrepsmål etter dem en målstyrt mobtype selv legger til. Endringen gjelder alle mobs av typen som ved `goal_remove`. Velgeren kjører målet via operasjonen `goal` i `mob_ai` med det returnerte handlet som mål. Du trenger ingen registrering av `mob_ai`. Mål fra flere plugins legges til i innlastingsrekkefølge. En type med mål fra en plugin kjører bare på servertråden og aldri på arbeidstråder. Dette koster litt tick-tid på servere med mange slike mobs. Fjerning eller flytting av mål har ingen slik kostnad. Deaktiveres pluginen, fjernes målet ved neste tick uten et `stop`-kall. Mobs som kjørte målet, mister ruten og angrepsmålet hvis målet styrte disse. Hjernestyrte typer som landsbyboere og andre typer enn mobs gir `unsupported`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 155 | 1.0 | global, bare i innlastingsfasen | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_goal_add(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, int32_t priority, uint32_t flags, uint32_t every_tick, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `target` | `str` | Mobtypen, for eksempel `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | Vanlige mål eller angrepsmål. |
| `priority` | `i32` | Prioritet, minst 0. Lavere tall kjører først og overtar kontrollen fra et aktivt mål med høyere tall. |
| `flags` | `u32` | Bruk 1 for bevegelse, 2 for blikk, 4 for hopp og 8 for mål. Andre bit gir `bad_argument`. |
| `every_tick` | `bool` | Om målet kjører hver tick (`requiresUpdateEveryTick`). Ellers kjører det annenhver tick, slik de fleste mål i vanilla gjør. |

Resultat: [`handle:provider`](README.md#handles). Målet som `goal`-kallene gjelder.

## path_malus_set

Setter tilleggskostnaden for en stitype for alle mobs av en bestemt type, som vanillas `setPathfindingMalus`. Endringen gjelder nye mobs med en gang og innlastede mobs fra neste tick. Den overstyrer typens egen kostnad og senere endringer fra mål eller navigasjon, for eksempel ulvens kostnad for vann mens den følger eieren. -1 utelukker blokker av denne typen fra ruten. 0 gir ingen tilleggskostnad. Et positivt tall legges til for hvert steg inn i en slik blokk. Som i vanilla starter en mulig ståplass som `blocked`. Hver type i mobens avgrensningsboks med minst like høy kostnad overtar. Er kostnaden for `blocked` over 0, forblir derfor steder med lavere kostnad `blocked`. Moben beholder en rute den har funnet, til den søker etter en ny. Stifinning kaller aldri pluginen og kan fortsatt kjøre på arbeidstråder. Angir denne eller en annen aktiv plugin en ny kostnad for samme mobtype og stitype, får du `conflict`. Når pluginen deaktiveres, får mobene tilbake typens egne kostnader ved neste tick. Andre typer enn mobs gir `unsupported`. Det gjelder også utstillingsdukker og enderdragen, som ikke beveger seg ved hjelp av stifinning.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 158 | 1.0 | global, bare i innlastingsfasen | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_path_malus_set(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t path_type, float malus);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `target` | `str` | Mobtypen, for eksempel `minecraft:zombie`. |
| `path_type` | [`enum:PathType`](types.md#pathtype) | Stitypen. |
| `malus` | `f32` | Tilleggskostnaden, et endelig tall på minst -1. |

Returnerer 0 når kallet lykkes.

## path_block_type_set

Overstyrer stitypen som blokken og blokk-taggene i `pathfinding` gir en blokktilstand ved stifinning. Dette gjelder også egendefinerte blokker og trer i kraft for alle mobs fra neste tick. Moben beholder en rute den har funnet, til den søker etter en ny. Naboblokkene påvirkes som i vanilla. Åpne blokker ved siden av en tilstand med `damaging` får dermed `damaging_in_neighbor`. Bare stityper en blokk kan ha i seg selv, er tillatt. Disse er `blocked`, `open`, `drop_down`, `powder_snow`, `fence`, `lava`, `water`, `rail`, `fire`, `damaging`, `door_open`, `door_wood_closed`, `door_iron_closed`, `leaves`, `sticky`, `avoid_in_air` og `damage_cautious`. Andre typer og tilstander ingen blokk har, gir `bad_argument`. En ny type for samme tilstand fra denne eller en annen aktiv plugin gir `conflict`. Ved deaktivering får tilstandene tilbake sine egne typer ved neste tick.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 159 | 1.0 | global, bare i innlastingsfasen | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_path_block_type_set(uint64_t ctx, uint32_t state, uint32_t path_type);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `state` | `u32` | Blokktilstandens kjøretids-ID, for eksempel fra `block_states_register`. |
| `path_type` | [`enum:PathType`](types.md#pathtype) | Stitypen. |

Returnerer 0 når kallet lykkes.

## provider_claim_ops

Begrenser en støttet registrering til de angitte operasjonene. Andre operasjoner går videre i kjeden. En registrering for chunkgenerering dekker bare `stage` som standard. Ta med `stage` for å velge `init`, og `init` for å velge `shutdown`. Spawnposisjon og strukturoppslag velges separat med trinnmasken. Andre støttede registreringer dekker alle operasjoner som standard. En ustøttet leverandør gir `unsupported`, og en registrering som tilhører en annen plugin gir `stale_handle`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 161 | 1.0 | global, bare i innlastingsfasen | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_provider_claim_ops(uint64_t ctx, uint64_t provider, uint32_t ops);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | Registreringen. |
| `ops` | `u32` | Operasjonene som omfattes, med `1 << op` for hver. Null eller en bit for en operasjon som ikke finnes hos leverandøren, gir `bad_argument`. |

Returnerer 0 når kallet lykkes.

## storage_claim

Tilbyr lagring med formatforhandling for et navngitt mål. Hosten avviser tomt mål og de reserverte navnene `anvil` og `memory`. En eldre `chunk_storage`-registrering kan ikke åpne en verden med fast lagringsformat.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 169 | 1.0 | global, bare i innlastingsfasen | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_storage_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t format, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `target` | `str` | Navnet en verden kan velge eksplisitt. |
| `format` | `u32` | Versjonen av lagringsformatet som verdenen bindes til. Må være ulik null. |

Resultat: [`handle:provider`](README.md#handles). Registreringen som brukes når en lagerinstans åpnes.

## storage_file_read

Leser en vanlig fil i det aktive lageret. Manglende fil gir not_found.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 180 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_storage_file_read(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `store` | `u64` | Det aktive lagerhandlet fra open. |
| `name` | `str` | Et relativt filnavn. |

Resultat: `bytes`. Innholdet i filen.

## storage_file_replace

Erstatter en vanlig fil i det aktive lageret atomisk.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 181 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_storage_file_replace(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `store` | `u64` | Det aktive lagerhandlet fra open. |
| `name` | `str` | Et relativt filnavn. |
| `data` | `bytes` | Det nye innholdet. |

Returnerer 0 når kallet lykkes.

## storage_file_rename

Flytter en vanlig fil atomisk innenfor det aktive lageret.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 182 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_storage_file_rename(uint64_t ctx, uint64_t store, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `store` | `u64` | Det aktive lagerhandlet fra open. |
| `from` | `str` | Kildenavnet. |
| `to` | `str` | Målnavnet. |

Returnerer 0 når kallet lykkes.

## storage_file_remove

Fjerner en vanlig fil i det aktive lageret.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 183 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_storage_file_remove(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `store` | `u64` | Det aktive lagerhandlet fra open. |
| `name` | `str` | Et relativt filnavn. |

Returnerer 0 når kallet lykkes.

## storage_file_sync

Sikrer at en fil eller mappe i lageret er varig lagret.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 184 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_storage_file_sync(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `store` | `u64` | Det aktive lagerhandlet fra open. |
| `name` | `str` | Et relativt filnavn, eller tomt for å synkronisere lagermappen. |

Returnerer 0 når kallet lykkes.

## storage_file_read_at

Leser inntil `len` byte fra en vanlig fil i lageret, fra `offset`. Manglende fil gir `not_found`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 218 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_storage_file_read_at(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t offset, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `store` | `u64` | Det aktive lagerhandlet fra open. |
| `name` | `str` | Et relativt filnavn. |
| `offset` | `u64` | Første byte som leses. |
| `len` | `u32` | Største antall byte som kan leses, inntil 16 MiB. |

Resultat: `bytes`. Bytene som ble lest. Resultatet er tomt ved eller etter slutten av filen.

## storage_file_write_at

Skriver fra `offset` uten å avkorte filen. Oppretter filen hvis den mangler og fyller tomrom med nullbyte. Skrivingen er ikke atomisk og synkroniserer ikke filen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 219 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_storage_file_write_at(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t offset, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `store` | `u64` | Det aktive lagerhandlet fra open. |
| `name` | `str` | Et relativt filnavn. |
| `offset` | `u64` | Første byte som skrives. |
| `data` | `bytes` | Bytene som skal skrives, inntil 16 MiB. |

Returnerer 0 når kallet lykkes.

## storage_file_size

Returnerer størrelsen på en vanlig fil i lageret. Manglende fil gir `not_found`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 220 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_storage_file_size(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `store` | `u64` | Det aktive lagerhandlet fra open. |
| `name` | `str` | Et relativt filnavn. |

Resultat: `u64`. Størrelsen i byte.

## brain_sensor_edit

Fjerner eller flytter en navngitt innebygd sensor for en hjernestyrt mobtype. Endringene brukes i registreringsrekkefølge. Hvis oppføringen mangler eller posisjonen er utenfor listen, endres ikke hjernen. Målstyrte typer støttes ikke.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 228 | 1.5 | global, bare i innlastingsfasen | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_brain_sensor_edit(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, const uint8_t* sensor_ptr, size_t sensor_len, int32_t order);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `target` | `str` | Mobtypen, for eksempel `minecraft:villager`. |
| `sensor` | `str` | Navnet på den innebygde sensoren, for eksempel `nearest_living_entities`. |
| `order` | `i32` | Posisjonen i sensorlisten, med telling fra null, eller -1 for å fjerne oppføringen. |

Returnerer 0 når kallet lykkes.

## brain_behavior_edit

Fjerner eller flytter en navngitt innebygd atferd i en aktivitet for en hjernestyrt mobtype. Endringene brukes i registreringsrekkefølge. Hvis oppføringen mangler eller posisjonen er utenfor listen, endres ikke hjernen. Målstyrte typer støttes ikke.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 229 | 1.5 | global, bare i innlastingsfasen | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_brain_behavior_edit(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, const uint8_t* activity_ptr, size_t activity_len, const uint8_t* behavior_ptr, size_t behavior_len, uint32_t occurrence, int32_t order);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `target` | `str` | Mobtypen, for eksempel `minecraft:villager`. |
| `activity` | `str` | Navnet på den innebygde aktiviteten, for eksempel `core`. |
| `behavior` | `str` | Navnet på den innebygde atferden, for eksempel `move_to_target`. |
| `occurrence` | `u32` | Forekomsten av navnet i aktiviteten, med telling fra null. |
| `order` | `i32` | Posisjonen i aktiviteten, med telling fra null, eller -1 for å fjerne oppføringen. |

Returnerer 0 når kallet lykkes.

## storage_current_handle

Returnerer det aktive lagerhandlet for dette lagringskallet, det samme som `open` fikk. En leverandør kan bruke det i stedet for å ta vare på handlet mellom kall.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 248 | 1.7 | storage | `dynamic_worlds` | `dynamic_worlds` | versjonsuavhengig |

```c
int32_t calcite_v1_storage_current_handle(uint64_t ctx, uint64_t* out);
```

Resultat: `u64`. Det aktive lagerhandlet.
