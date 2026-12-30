---
title: Entiteter
description: Spawn, flytt, skad, helbred og fjern entiteter, les dataene deres, og bestem hvor mobs skal gå og hva de skal angripe.
---

# Entiteter

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Entiteter via handles og øyeblikksbilder av flere entiteter om gangen.

## entity_snapshot

Entitetens posisjon, bevegelse, helse og flagg. Spillerdata er tilgjengelige overalt. Kall fra `mob_ai` ser den aktive moben slik den er nå, og andre mobs slik de var da `sense`-kallene i ticken begynte. I `combat` gjelder reglene til `combat`-leverandøren. Vanlige regionkall leser lokale entiteter fra øyeblikksbildet til callbacken.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 40 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_snapshot(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten i denne regionen. |

Resultat: [`layout:EntitySnapshot`](types.md#entitysnapshot). Øyeblikksbildet.

## entity_spawn

Spawner en entitet slik `/summon` gjør når kallet returnerer. Entiteten får ID og UUID under kallet i samme rekkefølge som med `/summon`. Delene av en enderdrage får de neste ID-ene. Ridedyr og ryttere som `/summon` legger til, for eksempel for en spider jockey, får sine etter de andre entitetene som spawnes i kallet. Vanlige regionhendelser, oppgaver og kommandoer kan spawne når de kan reservere ID-er. Ellers får du `wrong_phase`. En annen verden eller en posisjon utenfor den kallende regionen gir `out_of_region`, og en global kommando gir `wrong_scope`. Typer som ikke kan summones, eller som `/summon` avviser i peaceful når verdenen står i peaceful, gir `denied`. Kall som mislykkes, spawner ingenting. I en `player_death`-håndterer er spawning tillatt utenom entitetenes turer. Dør noen under en entitets-tick eller mens en entitetseffekt leveres mellom regioner, kjører håndtereren likevel, men `entity_spawn` gir `wrong_phase`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 41 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_spawn(uint64_t ctx, uint64_t world, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `kind` | [`handle:registry_entry`](README.md#handles) | En entitetstype som kan summones, enten fra vanilla eller egendefinert. |
| `at` | [`layout:Vec3`](types.md#vec3) | Hvor i denne regionen. |
| `nbt` | `bytes` | Ekstra NBT for entiteten, eller tomt. |

Resultat: [`handle:entity`](README.md#handles). Den nye entiteten.

## entity_remove

Fjerner en entitet uten å drepe den eller slippe items. Vanlige regionkall legger operasjonen i kø. Spillere kan ikke fjernes (`denied`).

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 42 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_remove(uint64_t ctx, uint64_t entity);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten i denne regionen. |

Returnerer 0 når kallet lykkes.

## entity_teleport

Ber om å teleportere en entitet. Forlater den regionen, overføres den ved barrieren. Vanlige regionkall legger operasjonen i kø. Gir `denied` i en håndterer for `player_teleport`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 43 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_teleport(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten i denne regionen. |
| `to` | [`layout:Location`](types.md#location) | Målposisjon. |

Returnerer 0 når kallet lykkes.

## entity_set_velocity

Setter farten til en entitet. Kan brukes på den aktive moben i `act` for `mob_ai` og i `start`, `stop` og `tick` for et mål. Endringen trer i kraft sammen med de andre ordrene før moben flytter seg. Gir `wrong_phase` i `sense`, `can_use` og `can_continue`, og `denied` i et `mob_ai`-kall for alle andre entiteter enn moben selv. Vanlige regionkall godtar alle entiteter i regionen og legger operasjonen i kø.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 44 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_set_velocity(uint64_t ctx, uint64_t entity, const uint8_t* velocity_ptr, size_t velocity_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten i denne regionen. |
| `velocity` | [`layout:Vec3`](types.md#vec3) | Blokker per tick. Hver komponent må være endelig og ligge mellom −10 og 10. |

Returnerer 0 når kallet lykkes.

## entity_damage

Skader en entitet etter vanillas skaderegler og eventuell kampleverandør. Kan brukes på den aktive moben i `act` for `mob_ai`. Skaden påføres når kallet returnerer, slik `/damage` gjør. Ingen spiller krediteres for skaden. En spiller, et tamt dyr eller en hest med eier som angriper gir derfor `bad_argument`. Har en spiller skadet moben de siste 100 tickene, regnes drapet likevel som spillerens, som med `/damage` i vanilla. Gir `wrong_phase` i `sense` og `goal`, og `denied` i et `mob_ai`-kall for alle andre entiteter enn moben selv. Vanlige regionkall godtar alle entiteter i regionen og legger operasjonen i kø.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 45 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_damage(uint64_t ctx, uint64_t entity, float amount, uint64_t source, uint64_t attacker);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten i denne regionen. |
| `amount` | `f32` | Skade før rustning, et endelig tall på minst 0. |
| `source` | [`handle:registry_entry`](README.md#handles) | Skadetype. |
| `attacker` | [`handle:entity`](README.md#handles) | Angripende mob i denne regionen, eller null. Kan ikke være en spiller, et tamt dyr eller en hest med eier. Nullhandlet er tillatt. |

Returnerer 0 når kallet lykkes.

## entity_heal

Helbreder en levende entitet opptil maksimal helse. I `act` for `mob_ai` gjelder dette den aktive moben og trer i kraft når kallet returnerer. Gir `wrong_phase` i `sense` og `goal`, og `denied` i et `mob_ai`-kall for alle andre entiteter enn moben selv. Vanlige regionkall godtar alle entiteter i regionen og legger operasjonen i kø.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 46 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_heal(uint64_t ctx, uint64_t entity, float amount);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten i denne regionen. |
| `amount` | `f32` | Helsepoeng, et endelig tall på minst 0. |

Returnerer 0 når kallet lykkes.

## entity_add_effect

Gir en levende entitet en mob-effekt. I `act` for `mob_ai` gjelder dette den aktive moben og trer i kraft når kallet returnerer, som med `/effect give`. Gir `wrong_phase` i `sense` og `goal`, og `denied` i et `mob_ai`-kall for alle andre entiteter enn moben selv. Vanlige regionkall godtar alle entiteter i regionen og legger operasjonen i kø.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 47 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_add_effect(uint64_t ctx, uint64_t entity, uint64_t effect, int32_t duration, int32_t amplifier, uint32_t flags);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten i denne regionen. |
| `effect` | [`handle:registry_entry`](README.md#handles) | Mob-effekten. |
| `duration` | `i32` | Antall tick, minst 1, eller -1 for ubegrenset varighet. |
| `amplifier` | `i32` | Nivået minus én, fra 0 til 255. |
| `flags` | `u32` | Bitflaggene er 1 for omgivelseseffekt, 2 for å vise partikler og 4 for å vise ikon. Ingen andre bit er tillatt. |

Returnerer 0 når kallet lykkes.

## entity_nbt_read

Entitetens fullstendige NBT slik `/data get entity` viser den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 48 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_nbt_read(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten i denne regionen. |

Resultat: `bytes`. NBT-compounden.

## entity_nbt_merge

Fletter NBT inn i en entitet slik `/data merge entity` gjør.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 49 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_nbt_merge(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten i denne regionen. |
| `nbt` | `bytes` | NBT-compounden som skal flettes inn. |

Returnerer 0 når kallet lykkes.

## entities_in_box

Henter øyeblikksbilder av alle entiteter i et område med ett kall. Kall fra `mob_ai` får spillerne først og deretter mobs i tick-rekkefølge, slik de var før noen entiteter flyttet seg i denne ticken, da `sense`-kallene begynte. I `combat` gjelder reglene til `combat`-leverandøren. Vanlige regionkall viser spillere i innloggingsrekkefølge og deretter andre entiteter etter entitets-ID.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 50 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entities_in_box(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Området i denne regionen. |

Resultat: [`layouts:EntitySnapshot`](types.md#entitysnapshot). Ett øyeblikksbilde per entitet i fast rekkefølge.

## mob_navigate

Ber en mob om å gå til et punkt. Som med `moveTo` for et mål finner navigasjonen veien og flytter moben. I `act` for `mob_ai`, og i `start`, `stop` og `tick` for et mål, gjelder det bare den aktive moben, og en annen gir `denied`. I `sense`, `can_use` og `can_continue` gir det `wrong_phase`. Verter fra 1.45 tar det også i andre regionkall, for enhver mob i regionen. Den følger det én gang, neste gang den tenker. Der gir noe som ikke er en mob, en enderdrage eller en mannequin `unsupported`, og det gjør også en mob som ikke følger stier: en slime, magmakube, svovelkube, ghast, glad ghast, fantom, vex, flaggermus, blekksprut, selvlysende blekksprut eller shulker. Tidligere verter gir `denied`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 147 | 1.0 | region, live | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_mob_navigate(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len, double speed);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Moben, i denne regionen. |
| `to` | [`layout:Vec3`](types.md#vec3) | Målposisjon med endelige koordinater innenfor 30 000 000 blokker vannrett og Y mellom −4 096 og 4 096. |
| `speed` | `f64` | Fartsfaktoren må være et endelig tall fra og med 0 til og med 10. 1 er vanlig gangfart. |

Returnerer 0 når kallet lykkes.

## mob_stop

Ber en mob om å forkaste ruten sin. I `act` for `mob_ai`, og i `start`, `stop` og `tick` for et mål, gjelder det bare den aktive moben, og en annen gir `denied`. I `sense`, `can_use` og `can_continue` gir det `wrong_phase`. Verter fra 1.45 tar det også i andre regionkall, for enhver mob i regionen. Den følger det én gang, neste gang den tenker. Der gir noe som ikke er en mob, en enderdrage eller en mannequin `unsupported`. Tidligere verter gir `denied`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 148 | 1.0 | region, live | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_mob_stop(uint64_t ctx, uint64_t entity);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Moben, i denne regionen. |

Returnerer 0 når kallet lykkes.

## mob_look_at

Ber en mob om å snu hodet mot et punkt i vanlig tempo. I `act` for `mob_ai`, og i `start`, `stop` og `tick` for et mål, gjelder det bare den aktive moben, og en annen gir `denied`. I `sense`, `can_use` og `can_continue` gir det `wrong_phase`. Verter fra 1.45 tar det også i andre regionkall, for enhver mob i regionen. Den følger det én gang, neste gang den tenker. Der gir noe som ikke er en mob, en enderdrage eller en mannequin `unsupported`. Tidligere verter gir `denied`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 149 | 1.0 | region, live | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_mob_look_at(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Moben, i denne regionen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Punkt med endelige koordinater innenfor 30 000 000 blokker vannrett og 20 000 000 opp eller ned. |

Returnerer 0 når kallet lykkes.

## mob_set_target

Ber en mob om å velge et angrepsmål, som ved vanlig målvalg, eller gi slipp på det nåværende målet. Velger du noe moben ikke kan angripe, mister den målet. Det gjelder døde entiteter, spillere i creative eller spectator, ghaster, mål en jerngolem ikke angriper, og eieren av en tam mob. En mob med eier velger bare det en tam ulv ville valgt for eieren sin. Den velger verken eieren, en creeper, en ghast, en tam ulv med samme eier, andre tamme dyr eller hester, eller en spiller eieren ikke kan skade. Når eieren er frakoblet, velger den ingen spillere. Et utillatt mål gir likevel `ok` og lar moben stå uten mål. En creeper som får en geit som mål, beholder det gamle målet som i vanilla. I `act` for `mob_ai`, og i `start`, `stop` og `tick` for et mål, gjelder det bare den aktive moben, og en annen gir `denied`. I `sense`, `can_use` og `can_continue` gir det `wrong_phase`. Verter fra 1.45 tar det også i andre regionkall, for enhver mob i regionen. Den følger det én gang, neste gang den tenker. Der gir noe som ikke er en mob, en enderdrage eller en mannequin `unsupported`. Tidligere verter gir `denied`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 150 | 1.0 | region, live | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_mob_set_target(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Moben, i denne regionen. |
| `target` | [`handle:entity`](README.md#handles) | En mob eller spiller i denne regionen, men ikke moben selv, eller null for ingen. Nullhandlet er tillatt. |

Returnerer 0 når kallet lykkes.

## mob_attack

Ber en mob om å slå en entitet slik et nærkampmål gjør. Når det er mobens tur, slår den hvis entiteten er innenfor rekkevidde og synsfelt. Entiteter som `mob_set_target` ville avvist, som døde entiteter og spillere i creative, treffes ikke. Det samme gjelder entiteter utenfor rekkevidde eller synsfelt. Kallet gir likevel `ok`. Pluginen må selv sette ventetiden mellom slag. En mob med eier treffer bare mål som `mob_set_target` ville tillatt. Hvis en plugin har reservert typen til en tam ulv, krediteres ikke eieren for skaden. Mobs med angrepsskade uten nærkampangrep i vanilla, som guardian, evoker, illusioner, heks, wither, papegøye og kanin, slår med angrepsskaden sin. Slime og magmakube gjør skade etter størrelse. En creeper slår uten å gjøre skade. Mobs uten angrepsskade, som kyr og hester, og bittesmå slimer som ikke kan skade noe, gir `unsupported`. I `act` for `mob_ai`, og i `start`, `stop` og `tick` for et mål, gjelder det bare den aktive moben, og en annen gir `denied`. I `sense`, `can_use` og `can_continue` gir det `wrong_phase`. Verter fra 1.45 tar det også i andre regionkall, for enhver mob i regionen. Den følger det én gang, neste gang den tenker. Der gir noe som ikke er en mob, en enderdrage eller en mannequin `unsupported`. Tidligere verter gir `denied`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 151 | 1.0 | region, live | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_mob_attack(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Moben, i denne regionen. |
| `target` | [`handle:entity`](README.md#handles) | En mob eller spiller i denne regionen, men ikke moben selv. |

Returnerer 0 når kallet lykkes.

## entity_remove_effect

Fjerner en mob-effekt fra en levende entitet. I `act` for `mob_ai` gjelder dette den aktive moben og trer i kraft når kallet returnerer. Gir `wrong_phase` i `sense` og `goal`, og `denied` i et `mob_ai`-kall for alle andre entiteter enn moben selv. Vanlige regionkall godtar alle entiteter i regionen og legger operasjonen i kø.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 152 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_remove_effect(uint64_t ctx, uint64_t entity, uint64_t effect);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten i denne regionen. |
| `effect` | [`handle:registry_entry`](README.md#handles) | Mob-effekten. |

Returnerer 0 når kallet lykkes.

## entity_world

Verdenen en entitet er i. Virker også for entiteten til en spiller.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 280 | 1.20 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_world(uint64_t ctx, uint64_t entity, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten i denne regionen. |

Resultat: [`handle:world`](README.md#handles). Verdenen.

## entity_by_uuid

En innlastet entitet i en hvilken som helst verden, slått opp etter UUID. UUID-en til en pålogget spiller gir entiteten til spilleren. Returnerer `not_found` når ingen slik entitet er lastet inn.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 281 | 1.20 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID-en. |

Resultat: [`handle:entity`](README.md#handles). Entiteten.

## entity_filter

Lager et filter for entiteter mens pluginen lastes inn, eller finner det den laget da med samme `spec`. En entitet slipper gjennom når den oppfyller alle nøklene som er gitt. `types` er en liste med ID-er for entitetstyper, der én holder. `type_tag` er en tagg for entitetstyper, uten `#`. `category` er en mob-kategori, for eksempel `monster`, `creature` eller `misc`. Uten nøkler slipper alle gjennom. ID-er uten navnerom er vanillas. En type eller tagg serveren ikke har, treffer ingenting og logges én gang. Tagger leses på nytt etter `/reload`. Returnerer `bad_argument` for en ukjent nøkkel eller kategori, `budget_exceeded` ved mer enn 64 filtre i én plugin, og etter innlasting `not_found` for et filter pluginen aldri laget. Filteret til en annen plugin gir `stale_handle`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 438 | 1.43 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_filter(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `spec` | `bytes` | En sammensatt NBT-tagg med det som skal finnes: `types`, `type_tag` og `category`, alle valgfrie. |

Resultat: [`handle:filter`](README.md#handles). Filteret. Samme `spec` gir alltid det samme.

## entity_matches

Om en entitet, spiller eller ikke, slipper gjennom et filter.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 440 | 1.43 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_matches(uint64_t ctx, uint64_t entity, uint64_t filter, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i denne regionen. |
| `filter` | [`handle:filter`](README.md#handles) | Filteret, et av pluginens egne. |

Resultat: `bool`. Om den slipper gjennom.

## entity_swing

Legger en armbevegelse i kø når kallet lykkes. Figuren må være levende. Angrepsstyrken beholdes. Ingenting skjer i den første halvdelen av en tidligere bevegelse, eller hvis gjenstanden i spillerens hånd ikke kan svinges.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 461 | 1.74 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_swing(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t kind, int32_t duration, uint32_t to_self);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En spiller, skapning eller et rustningsstativ. |
| `hand` | `u32` | 0 for hovedhånden, 1 for den andre hånden. |
| `kind` | `u32` | 0 uten bevegelse, 1 for et slag, 2 for et stikk. |
| `duration` | `i32` | Grunnvarighet i tikk, minst null. En bevegelse kan ikke avsluttes før tiden. |
| `to_self` | `bool` | Send også bevegelsen til spilleren som svinger armen. |

Returnerer 0 når kallet lykkes.

## entity_hurt_animation

Når kallet lykkes, legges en treffanimasjon i kø. Entiteten tar ingen skade og blir ikke skjøvet tilbake. Bare spillere som følger entiteten ser animasjonen, samt spilleren som treffes hvis du velger denne spilleren som mottaker.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 466 | 1.79 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_hurt_animation(uint64_t ctx, uint64_t entity, float yaw, uint64_t viewer, uint32_t to_self);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Spilleren, moben eller rustningsstativet som skal se ut som om det blir truffet. |
| `yaw` | `f32` | Retningen treffet kommer fra, i grader med klokken fra rett fram. Verdien må være endelig. Bare kameraet til spilleren som treffes, bruker den. |
| `viewer` | [`handle:player`](README.md#handles) | Én mottaker, også spilleren som treffes. Uten mottaker vises treffet for alle som følger entiteten, unntatt spilleren som treffes. Nullhandlet er tillatt. |
| `to_self` | `bool` | Vis treffet også til spilleren som treffes, i tillegg til mottakeren eller spillerne som følger entiteten. Ignoreres for andre entiteter. |

Returnerer 0 når kallet lykkes.

## projectile_hit_entity

Legger et prosjektiltreff på en entitet i kø. Selv om forespørselen lykkes, kan `projectile_hit` avbryte treffet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 475 | 1.86 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_projectile_hit_entity(uint64_t ctx, uint64_t projectile, uint64_t target, uint32_t use_point, const uint8_t* at_ptr, size_t at_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | En pil, en kastet gjenstand, en fiskekrok, en ildkule eller et annet prosjektil i lufta. |
| `target` | [`handle:entity`](README.md#handles) | En annen entitet i samme verden. |
| `use_point` | `bool` | Bruk `at` for spillhendelsen ved nedslag. Ellers brukes prosjektilets posisjon når treffet behandles. |
| `at` | [`layout:Vec3`](types.md#vec3) | Et punkt med endelige koordinater i verdenen. Ignoreres når `use_point` er usann. |

Returnerer 0 når kallet lykkes.

## entity_nbt_remove

Fjerner ett NBT-felt på øverste nivå når endringen utføres. Hvis feltet mangler, skjer ingenting. Returnerer `denied` for en spiller og for `id`, `UUID` og `Pos`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 483 | 1.98 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_nbt_remove(uint64_t ctx, uint64_t entity, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten i denne regionen. |
| `name` | `str` | Et bokstavelig feltnavn på 1 til 65535 byte. |

Returnerer 0 når kallet lykkes.

## entity_damage_with

Legger et treff med kilde og data fra en plugin i kø. Serveren bestemmer skadereglene. Treffet teller selv om `direct` eller `attacker` er borte da, som en snøball etter sitt eget treff.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 504 | 1.128 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_damage_with(uint64_t ctx, uint64_t entity, float amount, const uint8_t* source_ptr, size_t source_len, const uint8_t* context_ptr, size_t context_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten som tar skade. |
| `amount` | `f32` | Endelig skade på minst null før rustning. |
| `source` | [`layout:DamageSource`](types.md#damagesource) | Bare flagg 512 for posisjon godtas. En angriper krever en direkte entitet. Ingen av dem kan være en spiller eller et dyr med eier. |
| `context` | `bytes` | En sammensatt NBT-tagg i nettverksformat på opptil 4096 byte. Dekoderen har en kvote på 16384 byte. Tomme byte teller som en tom sammensatt tagg. |

Returnerer 0 når kallet lykkes.

## entity_weapon

Leser gjenstandsstabelen for angrepet nå. Andre enhetstyper gir `bad_argument`. Begrenset innsyn kan gi `unsupported` eller `wrong_phase`. Svar på over 1 MiB gir `budget_exceeded`. Kallet gir `conflict` hvis en annen tråd har ansvaret for enheten.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 529 | 1.148 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_weapon(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En enhet i denne regionen eller, med `whole_world`, en hvilken som helst innlastet enhet. |

Resultat: `bytes`. En navnløs NBT-sammensetning med strengen `source` (`main_hand`, `off_hand`, `spin`, `arrow`, `spectral_arrow`, `trident`, `snowball` eller `ice_ball`) og en valgfri stabel `item`. `AttackWeapon.read` kontrollerer stabelen.

## entities_in_box_filtered

Leser de samme posisjonene i samme rekkefølge som `entities_in_box` og beholder bare entiteter som passer et registrert filter. Filteret bruker selve øyeblikksbildene.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 539 | 1.154 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entities_in_box_filtered(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint64_t filter, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Blokkgrensene, begge medregnet. |
| `filter` | [`handle:filter`](README.md#handles) | Et filter som denne pluginen har registrert. |

Resultat: [`layouts:EntitySnapshot`](types.md#entitysnapshot). Samsvarende øyeblikksbilder i spørringens rekkefølge.

## entity_active_item

Leser gjenstanden som var i bruk ved siste oppdatering. Tilbakekallet må ha tilgang til den lokale entiteten. Ventende endringer i plasser påvirker ikke avlesningen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 559 | 1.161 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_active_item(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En spiller, en levende mob eller et rustningsstativ. |

Resultat: `bytes`. En navnløs NBT-sammensetning på opptil 1 MiB. Den er tom når ingen gjenstand er i bruk eller det mangler en brukbar stabel. Ellers inneholder den `hand` (Int, 0 for hovedhånden eller 1 for den andre hånden), `item` (Compound), `duration` og `remaining` (Int) og eventuelt `block_delay` (Int, bare for spillere). Tidene er antall tikk med fortegn. `remaining` kan være negativ.

## entity_display_update

Endre innstillingene for en eksisterende visningsentitet uten å laste innholdet på nytt. Interpolasjonen starter bare på nytt hvis du angir startforsinkelsen uttrykkelig. Uten den hopper en animasjon som er i gang, når du endrer transformasjonen, billboard, lysstyrken, skyggeinnstillingene eller varigheten på interpolasjonen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 571 | 1.166 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_display_update(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten i denne regionen. |
| `nbt` | `bytes` | Innstillingene i en NBT-compound. |

Returnerer 0 når kallet lykkes.

## entity_display_delay

Les startforsinkelsen som er registrert for visningsentiteten.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 572 | 1.166 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_display_delay(uint64_t ctx, uint64_t entity, int32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten i denne regionen. |

Resultat: `i32`. Forsinkelsen i tikk, med fortegn.

## entity_recovery

Leser prosjektilene som sitter i kroppen, og beskyttelsen mot gjentatte treff. En utilgjengelig entitet i en begrenset visning kan gi `unsupported`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 622 | 1.177 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_recovery(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En spiller, en mobb eller et rustningsstativ som kallet har tilgang til. |

Resultat: [`layout:LivingRecovery`](types.md#livingrecovery). Gjeldende antall, nedtellinger og skadeterskel.

## entity_fishing_hook

Leser en fiskekrok. Trekker ingen tilfeldige tall og ser ikke på noen blokk.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 626 | 1.177 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_entity_fishing_hook(uint64_t ctx, uint64_t hook, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | En fiskekrok i denne regionen. En annen entitet gir `bad_argument`. |

Resultat: [`layout:FishingHook`](types.md#fishinghook). Kroken slik den er nå. En behandler for `fishing_hook_state` finner fortsatt tilstanden kroken er på vei ut av.

## mob_route

Leser ruten en mob er på. Gir `not_found` for en mob uten rute, `unsupported` for noe som ikke følger stier, som med `mob_navigate`, og `conflict` for en mob midt i turen sin.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 636 | 1.177 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_mob_route(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Moben, i denne regionen. |

Resultat: `bytes`. Ruten i little-endian: indeksen til neste node (`u32`), 1 hvis den når målet (`u32`), målets x, y og z og rekkevidden (`i32` hver), blokkene som er igjen fra den siste noden til målet langs aksene (`f32`), antall noder (`u32`), og så x, y og z (`i32` hver) for hver node.

## mob_find_route

Finner ruten en mob ville tatt fra der den er, med sin egen størrelse, sine stikostnader og sine grenser. Leser bare innlastede chunker og lar moben og de tilfeldige tallene dens være i fred. Hvis målet ikke kan nås, slutter ruten så nær som søket kom. Gir `not_found` hvis moben ikke kan lete etter en rute nå, som i lufta, hvis det ikke finnes noen, eller hvis målet ligger utenfor verdensgrensen eller i en chunk som ikke er lastet inn. Gir `unsupported` for noe som ikke følger stier, eller for en type der en plugin har reservert `pathfinding`, og kan gi `conflict` midt i turen til en mob.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 637 | 1.177 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_mob_find_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Moben, i denne regionen. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | Målblokken, innenfor 30 000 000 blokker vannrett og 4 096 opp eller ned. En mob som går, sikter mot bakken der. |
| `reach` | `i32` | Hvor mange blokker fra målet, langs aksene, som regnes som framme, fra 0 til 256. |

Resultat: `bytes`. Ruten slik `mob_route` gir den, med den første noden som neste.

## mob_follow_route

Ber en mob om å følge en rute som ble funnet for den, med de samme reglene som `mob_navigate`. Den leter etter ruten på nytt når den setter av gårde, og følger den bare hvis den fortsatt slutter ved `end`. Ellers fortsetter den som før. Ordren erstatter en tidligere `mob_navigate` eller `mob_stop`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 638 | 1.177 | region, live | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_mob_follow_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, const uint8_t* end_ptr, size_t end_len, double speed);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Moben, i denne regionen. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | Målet for ruten. |
| `reach` | `i32` | Rekkevidden til ruten, fra 0 til 256. |
| `end` | [`layout:BlockPos`](types.md#blockpos) | Den siste noden i ruten. |
| `speed` | `f64` | Fartsfaktoren må være et endelig tall fra og med 0 til og med 10. |

Returnerer 0 når kallet lykkes.

## mob_navigation

Leser hvordan en mob finner og følger rutene sine. Gir `not_found` for en mob i en chunk som ikke oppdateres, `unsupported` for noe som ikke følger stier, og kan gi `conflict` midt i turen til en mob.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 639 | 1.177 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_mob_navigation(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Moben, i denne regionen. |

Resultat: [`layout:MobNavigation`](types.md#mobnavigation). Innstillingene og grensene dens.

## mob_set_navigation

Angir hva rutene til en mob kan gjøre så lenge den er lastet inn. Det gjelder når kallet returnerer, fra den neste ruten moben leter etter. En beskyttelse lar moben være som den er. I kallene til et mål gir det `wrong_phase`. Spillet setter noen av disse selv, som dørene til en vindicator under et raid, og det erstatter dine.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 640 | 1.177 | region, live | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_mob_set_navigation(uint64_t ctx, uint64_t entity, uint32_t chosen);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Moben, i denne regionen, en som følger stier. |
| `chosen` | `u32` | Bitene 1 angi flyting, 2 kan flyte, 4 angi åpning av dører, 8 kan åpne dører, 16 angi gange gjennom åpne dører, 32 kan gå gjennom. |

Returnerer 0 når kallet lykkes.

## mob_start_route

Sender en mob langs ruten til en blokk og forteller om den går. Den søker som `mob_find_route`, og moben tar ruten når kallet returnerer, før målene dens kjøres neste gang. False hvis det ikke finnes noen rute, hvis målet ligger utenfor verdensgrensen eller i en chunk som ikke er lastet inn, eller hvis moben ikke kan lete etter en nå eller ikke handler på egen hånd. Endringer det samme kallet gjør i verdenen, kan fortsatt stoppe den. I kallene til en leverandør gir den `wrong_phase`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 641 | 1.177 | region, live | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_mob_start_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, double speed, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Moben, i denne regionen. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | Målblokken, som i `mob_find_route`. |
| `reach` | `i32` | Hvor mange blokker fra målet, langs aksene, som regnes som framme, fra 0 til 256. |
| `speed` | `f64` | Fartsfaktoren må være et endelig tall fra og med 0 til og med 10. |

Resultat: `bool`. Om moben går.

## mob_look

Ber en mob om å vende hodet mot et punkt med en fart du velger, med de samme reglene som `mob_look_at`. Den regnes som samme type ordre.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 642 | 1.177 | region, live | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_mob_look(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len, float turn, float tilt);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Moben, i denne regionen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Punktet. |
| `turn` | `f32` | Hvor mange grader hodet vender seg per tick, fra 0 til 180. |
| `tilt` | `f32` | Hvor mange grader den ser opp eller ned på det meste, fra 0 til 180. |

Returnerer 0 når kallet lykkes.

## mob_behavior

Leser hvordan en mob oppfører seg på egen hånd. Gir `unsupported` for noe som ikke er en mob, en enderdrage eller en mannequin, og kan gi `conflict` midt i turen til en mob.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 643 | 1.177 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_mob_behavior(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Moben, i denne regionen. |

Resultat: [`layout:MobBehavior`](types.md#mobbehavior). Hvordan den oppfører seg nå.

## mob_set_behavior

Angir hvordan en mob oppfører seg på egen hånd. En som ikke handler, beveger seg fortsatt når den blir dyttet, truffet eller faller, og flyter hvis målene dens ville gjort det, men følger ingen ordrer. Det gjelder når kallet returnerer, og lagres med moben. En beskyttelse lar moben være som den er. I kallene til et mål gir det `wrong_phase`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 644 | 1.177 | region, live | `providers` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_mob_set_behavior(uint64_t ctx, uint64_t entity, uint32_t chosen);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Moben, i denne regionen. |
| `chosen` | `u32` | Bitene 1 angi om den handler på egen hånd, 2 den gjør det, 4 angi hva den gjør på fredelig, 8 den forsvinner, 16 den blir, ingen av dem for det typen gjør. |

Returnerer 0 når kallet lykkes.
