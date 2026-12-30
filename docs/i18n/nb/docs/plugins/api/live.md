---
title: Live-instans
description: Endre blokker, entiteter og verdener med en gang fra en native plugin på servertråden.
---

# Live-instans

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Det en plugins live-instans kaller. Hver funksjon virker med en gang og ser det de før den gjorde. Posisjoner er i en hvilken som helst lastet chunk i en hvilken som helst verden. Der en av dem tar eller gir en stabel, er det kjøretids-ID-en til itemet som en `u32` i little-endian-format, antallet som en `i32` i little-endian-format, og deretter, når den har noen, komponentendringene som en binær NBT-compound uten navn, en fjernet komponent som `!` og ID-en. Ingen byte er en tom stabel. En komponent som ikke lar seg kode, utelates fra en stabel som gis, og et item som ikke er registrert, gjør den til en tom stabel. En posisjon mer enn 30 000 000 blokker ut langs x eller z, eller 20 000 000 langs y, og NBT med mer enn 496 nivåer er `bad_argument`. Det en annen plugin verner mot plugins med `world_guards_set`, gir `conflict`, eller false der funksjonen sier om noe ble endret. Pluginens egne entiteter og blokker der kan fortsatt endres, men nye kan ikke settes dit.

## live_event

Tar en callback pluginens blokker har til gode, utløst av pluginens egne endringer: målet som en `u64` i little-endian-format, og deretter inndataene. Verdenene kommer i rekkefølge, og innenfor en verden den eldste først. Blokken kan være en annen innen da. Gir 0 byte når ingen venter. De som ikke tas, kalles når kallet er over, og det gjør også en `fall_on` serveren venter på svaret fra. `drops` kommer før blokkens `remove` og besvares ikke her: pluginen dropper stablene selv. En rytter som forlot en av pluginens entiteter, kommer først, med 0 som mål, deretter `LiveCall`-verdien `entity_dismount` som en `u32` i little-endian-format og inndataene til den: `live_entity_place` setter rytteren et annet sted.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 301 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_event(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Callbacken, eller ingenting.

## live_block_get

Blokktilstanden på en posisjon. Gir `not_found` når chunken ikke er ferdig lastet, og luft over eller under verdenen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 302 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_block_get(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |

Resultat: `u32`. Blokktilstandens kjøretids-ID.

## live_blocks_read

Alle blokktilstandene i en boks på høyst 4 096 blokker. Gir `not_found` når en av chunkene i den ikke er ferdig lastet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 303 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_blocks_read(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Boksen. |

Resultat: `bytes`. Én `u32` i little-endian-format per blokktilstand, ordnet etter Y, deretter Z og så X.

## live_block_set

Setter blokktilstanden på en posisjon slik vanillas `setBlock` gjør med `flags`. Callbackene det utløser for pluginens egne blokker, venter i `live_event`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 304 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_block_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint32_t flags);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `state` | `u32` | Blokktilstandens kjøretids-ID. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Hvordan endringen skal utføres. |

Returnerer 1 for ja og 0 for nei.

## live_block_break

Ødelegger blokken på en posisjon slik vanillas `destroyBlock` gjør, med partikler og lyd.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 305 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_block_break(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t drop);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `drop` | `bool` | Om den dropper det den gir når den ødelegges uten verktøy. |

Returnerer 1 for ja og 0 for nei.

## live_block_update

Varsler blokkene rundt en posisjon, eller klientene, om at den er endret.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 306 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_block_update(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t what, uint32_t side, uint32_t source);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `what` | [`enum:LiveUpdate`](types.md#liveupdate) | Hvem som varsles. |
| `side` | `u32` | Siden `what` viser til: 0 ned, 1 opp, 2 nord, 3 sør, 4 vest, 5 øst. |
| `source` | `u32` | Blokktilstanden til blokken som ble endret. |

Returnerer 0 når kallet lykkes.

## live_signal

Et redstone-signal på en posisjon, 0 til 15.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 307 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_signal(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t what, uint32_t side);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `what` | [`enum:LiveSignal`](types.md#livesignal) | Hvilket signal. |
| `side` | `u32` | Siden `what` viser til: 0 ned, 1 opp, 2 nord, 3 sør, 4 vest, 5 øst. |

Returnerer antallet. Signalet.

## live_signal_set

Setter redstone-signalene en av pluginens blokker gir fra nå av, i stedet for dem i tilstanden, til blokken er borte. Gir `bad_argument` for alle andre blokker. Oppdater blokkene rundt den etterpå.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 308 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_signal_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t weak, uint32_t strong, int32_t analog);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `weak` | `u32` | `getSignal` for hver side, 4 biter hver, fra side 0 i de laveste. |
| `strong` | `u32` | `getDirectSignal` for hver side, på samme måte. |
| `analog` | `i32` | Det komparatorer leser av den, 0 til 15, eller -1 for ingenting. |

Returnerer 0 når kallet lykkes.

## live_tick_schedule

Planlegger en tick for blokken på en posisjon, slik `scheduleTick` gjør. En som allerede venter der for den blokken, blir som den er. `conflict` når en annen plugin beskytter den, med mindre blokken er pluginens egen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 309 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_tick_schedule(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t delay, int32_t priority);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `delay` | `u32` | Om hvor mange tick, høyst 72 000. |
| `priority` | `i32` | Prioriteten, -3 til 3, med den laveste først. 0 er normalt. |

Returnerer 0 når kallet lykkes.

## live_block_entity_read

De lagrede dataene til blokkentiteten på en posisjon. Gir `not_found` når det ikke er noen der. Fra og med 1.173 blir en annen plugin først spurt med `block_entity_read`, så det den bare hadde i minnet, er med. En plugin som er midt i et kall, eller som ikke har en kjørende instans, blir ikke spurt. Ingen blir spurt mens en annen plugin spør denne: Da får du det som sist ble skrevet. Gir `budget_exceeded` når andre plugins har brukt så lang tid i et tick som vakthunden tillater.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 310 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_block_entity_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |

Resultat: `bytes`. En binær NBT-compound uten navn.

## live_block_entity_write

Setter dataene til blokkentiteten på en posisjon. Typen og plasseringen blir som de er. For en av pluginens blokkentiteter er `client` det klientene får, nå og sammen med chunken. For alle andre bestemmer vanilla. Fra og med 1.173 får pluginen som eier en annens blokkentitet, vite om det med `block_entity_data`, etter blokkens `place`. Til da gir kall til beholderen og lageret i den blokken `conflict`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 311 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_block_entity_write(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* saved_ptr, size_t saved_len, const uint8_t* client_ptr, size_t client_len, uint32_t send);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `saved` | `bytes` | Det som lagres, en binær NBT-compound uten navn, eller ingenting for å la det være som det er. |
| `client` | `bytes` | Det klientene får, en binær NBT-compound uten navn, eller ingenting for å la det være som det er. |
| `send` | `bool` | Om spillerne som ser chunken, får det nå. |

Returnerer 0 når kallet lykkes.

## live_chunk_state

Hvor langt en chunk er lastet. Biter: 1 ferdig lastet, 2 blokkene ticker, 4 entitetene ticker. Bit 8 betyr at en eller annen plugin har satt den på pause med `live_chunk_pause`, siden 1.63. Den kan også være satt for en chunk som ikke er lastet, så sjekk bit 1 for å vite om den er lastet, ikke om svaret er 0.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 312 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_chunk_state(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunk_x` | `i32` | Chunkens X-koordinat. |
| `chunk_z` | `i32` | Chunkens Z-koordinat. |

Returnerer antallet. Bitene.

## live_worlds

Alle åpne verdener, med overworld først.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 313 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_worlds(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Handlene deres, hver som en `u64` i little-endian-format.

## live_world

Tiden, været og høyden i en verden.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 314 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_world(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |

Resultat: [`layout:LiveWorld`](types.md#liveworld). Verdenen slik den er nå.

## live_clip

Den første blokken eller væsken en linje treffer, slik `Level.clip` gjør det. Linjen går høyst 4096 blokker langs hver akse.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 315 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_clip(uint64_t ctx, uint64_t world, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `from` | [`layout:Vec3`](types.md#vec3) | Hvor den begynner. |
| `to` | [`layout:Vec3`](types.md#vec3) | Hvor den slutter. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Hvilken form av hver blokk som teller. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Hvilke væsker som teller. |

Resultat: [`layout:LiveHit`](types.md#livehit). Det den traff.

## live_collide

Hvor langt en boks kan flytte seg, slik `Entity.collideBoundingBox` sier: mot blokker, verdensgrensen og faste entiteter, uten å gå opp trinn. Den flytter seg høyst 1000 blokker langs hver akse, og boksen og veien dens går over høyst 33 554 432 blokker.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 316 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_collide(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, const uint8_t* motion_ptr, size_t motion_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `box` | [`layout:Aabb`](types.md#aabb) | Boksen. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Hvor langt den skal. |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten som flytter seg, som boksen ikke stoppes av, eller 0. Nullhandlet er tillatt. |

Resultat: [`layout:Vec3`](types.md#vec3). Hvor langt den kommer.

## live_level_event

Sender en nivåhendelse, `levelEvent`, til spillerne i nærheten av en posisjon.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 317 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_level_event(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, int32_t event, int32_t data, uint64_t except);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `event` | `i32` | Hendelsens nummer. |
| `data` | `i32` | Dataene. |
| `except` | [`handle:player`](README.md#handles) | En spiller som ikke får den, eller 0. Nullhandlet er tillatt. |

Returnerer 0 når kallet lykkes.

## live_destroy_progress

Viser hvor langt ødeleggelsen av en blokk er kommet, `destroyBlockProgress`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 318 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_destroy_progress(uint64_t ctx, uint64_t world, int32_t breaker, int32_t x, int32_t y, int32_t z, int32_t progress);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `breaker` | `i32` | Hvem framdriften tilhører: nettverks-ID-en til en entitet, eller et eget tall fra pluginen under 0. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `progress` | `i32` | 0 til 9, eller -1 for å fjerne den. |

Returnerer 0 når kallet lykkes.

## live_sound

Spiller av en lyd på en posisjon for spillerne i nærheten, slik `Level.playSound` gjør.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 319 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_sound(uint64_t ctx, uint64_t world, uint64_t sound, uint32_t source, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, uint64_t except);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `sound` | [`handle:registry_entry`](README.md#handles) | Lydhendelsen. |
| `source` | [`enum:SoundSource`](types.md#soundsource) | Hvilken voluminnstilling den følger. |
| `at` | [`layout:Vec3`](types.md#vec3) | Posisjonen. |
| `volume` | `f32` | Volum. 1 er normalt. |
| `pitch` | `f32` | Tonehøyde. 1 er normalt. |
| `except` | [`handle:player`](README.md#handles) | En spiller som ikke får den, eller 0. Nullhandlet er tillatt. |

Returnerer 0 når kallet lykkes.

## live_particles

Viser partikler, slik `ServerLevel.sendParticles` gjør.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 320 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_particles(uint64_t ctx, uint64_t world, const uint8_t* particle_ptr, size_t particle_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, float speed, int32_t count, uint32_t far, uint64_t only);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `particle` | `bytes` | Partikkelen som en binær NBT-compound uten navn: `type` og valgene, slik `/particle` leser dem. Fra API 1.97 kan `destination` for en vibrasjon også være en enhet. En eldre server avviser det med `bad_argument`. |
| `at` | [`layout:Vec3`](types.md#vec3) | Midtpunktet. |
| `spread` | [`layout:Vec3`](types.md#vec3) | Spredningen langs hver akse. |
| `speed` | `f32` | Farten. |
| `count` | `i32` | Hvor mange, eller 0 for én som beveger seg langs `spread`. |
| `far` | `bool` | Om spillere opptil 512 blokker unna ser dem, ikke 32. |
| `only` | [`handle:player`](README.md#handles) | Den ene spilleren som skal se dem, eller 0 for alle i nærheten. Nullhandlet er tillatt. |

Returnerer 0 når kallet lykkes.

## live_game_event

Varsler sculk-sensorer og andre lyttere om en spillhendelse, spillets egen eller en plugins. Gir `not_found` for en hendelse serveren ikke kjenner eller som ikke har slike innstillinger, og `wrong_phase` før verdenens blokkdata er klare. Der chunken ikke er lastet, lykkes kallet uten at noen hører det.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 321 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_game_event(uint64_t ctx, uint64_t world, const uint8_t* event_ptr, size_t event_len, const uint8_t* at_ptr, size_t at_len, uint64_t entity);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `event` | `str` | Spillhendelsens ID. |
| `at` | [`layout:Vec3`](types.md#vec3) | Posisjonen. |
| `entity` | [`handle:entity`](README.md#handles) | Hvem som forårsaket den, eller 0. Nullhandlet er tillatt. |

Returnerer 0 når kallet lykkes.

## live_explode

Utløser en eksplosjon, slik `Level.explode` gjør. Chunker som ikke er lastet, regnes som luft.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 322 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_explode(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, uint64_t source, const uint8_t* damage_ptr, size_t damage_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Midtpunktet. |
| `power` | `f32` | Kraften, 4 for TNT. |
| `fire` | `bool` | Om den etterlater ild. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | Hva den gjør med blokker. |
| `source` | [`handle:entity`](README.md#handles) | Hvem som forårsaket den, eller 0. Nullhandlet er tillatt. |
| `damage` | `str` | Skadetypens ID, eller ingenting for den en eksplosjon har selv. |

Returnerer 0 når kallet lykkes.

## live_drops

Det en blokk dropper, `Block.getDrops`, uten å ødelegge den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 323 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_drops(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, const uint8_t* tool_ptr, size_t tool_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `state` | `u32` | Kjøretids-ID-en til blokktilstanden som skal ødelegges der. |
| `tool` | `bytes` | Stabelen den ødelegges med, eller ingenting. |
| `entity` | [`handle:entity`](README.md#handles) | Hvem som ødelegger den, eller 0. Nullhandlet er tillatt. |

Resultat: `bytes`. Stablene, hver med lengden foran som en `u32` i little-endian-format.

## live_loot

Trekker loot fra en loot table.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 324 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_loot(uint64_t ctx, uint64_t world, const uint8_t* table_ptr, size_t table_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* tool_ptr, size_t tool_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `table` | `str` | Loot tabelens ID. |
| `at` | [`layout:Vec3`](types.md#vec3) | Posisjonen. |
| `tool` | `bytes` | Verktøyet for trekningen, en stabel, eller ingenting. |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten trekningen gjelder, eller 0. Nullhandlet er tillatt. |

Resultat: `bytes`. Stablene, hver med lengden foran som en `u32` i little-endian-format.

## live_light

Lyset på en posisjon.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 325 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_light(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t kind);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `kind` | [`enum:LiveLight`](types.md#livelight) | Hvilket lys. |

Returnerer antallet. Lyset, 0 til 15.

## live_biome

Biomet på en posisjon.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 326 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_biome(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |

Resultat: `bytes`. Biomets ID.

## live_survives

Om en blokktilstand kan stå på en posisjon, `canSurvive`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 327 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_survives(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `state` | `u32` | Blokktilstandens kjøretids-ID. |

Returnerer 1 for ja og 0 for nei.

## live_entities

Entitetene med bokser som berører en boks, slik `Level.getEntities` finner dem, uten tilskuere. Delene av en enderdrage kommer etter resten, sammen med `others`: `live_entity`, `live_entity_hurt`, `live_entity_attacked` og `live_explode` tar dem, og for alle andre funksjoner er de borte.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 328 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entities(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint32_t what, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `box` | [`layout:Aabb`](types.md#aabb) | Boksen. |
| `what` | [`enum:LiveEntities`](types.md#liveentities) | Hvilke typer, én eller flere biter. |

Resultat: [`layouts:LiveEntity`](types.md#liveentity). Entitetene.

## live_entity

En entitet slik den er nå. Gir `not_found` når den er borte.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 329 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, også en spillers. |

Resultat: [`layout:LiveEntity`](types.md#liveentity). Entiteten.

## live_entity_by_uuid

Entiteten med en UUID, også en spillers.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 330 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID-en. |

Resultat: [`handle:entity`](README.md#handles). Entiteten.

## live_entity_spawn

Legger en entitet til i en verden med en gang, slik `addFreshEntity` gjør. En entitetstype fra pluginen trenger ingen NBT.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 331 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_spawn(uint64_t ctx, uint64_t world, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `kind` | [`handle:registry_entry`](README.md#handles) | Entitetstypen. |
| `at` | [`layout:Location`](types.md#location) | Hvor. `world` i den leses ikke. |
| `nbt` | `bytes` | Det `/summon` ville tatt, en binær NBT-compound uten navn, eller ingenting. |

Resultat: [`handle:entity`](README.md#handles). Entiteten.

## live_item_spawn

Dropper en stabel som en item-entitet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 332 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_item_spawn(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, const uint8_t* motion_ptr, size_t motion_len, const uint8_t* stack_ptr, size_t stack_len, int32_t delay, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Posisjonen. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Farten. |
| `stack` | `bytes` | Stabelen. |
| `delay` | `i32` | Hvor mange tick den ikke kan plukkes opp, eller 32767 for alltid. |

Resultat: [`handle:entity`](README.md#handles). Itementiteten.

## live_entity_remove

Tar en entitet ut av verdenen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 333 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_remove(uint64_t ctx, uint64_t entity, uint32_t how);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, ikke en spillers. |
| `how` | [`enum:LiveRemove`](types.md#liveremove) | Hvordan den forsvinner. |

Returnerer 0 når kallet lykkes.

## live_entity_place

Flytter en entitet til en posisjon uten å se på det som er imellom.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 334 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_place(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len, uint32_t how);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, også en spillers. |
| `at` | [`layout:Location`](types.md#location) | Hvor, og hvilken vei den ser. `world` i den må være verdenen den er i, eller 0. |
| `how` | [`enum:LivePlace`](types.md#liveplace) | Hvordan den kommer dit. |

Returnerer 0 når kallet lykkes.

## live_entity_move

Flytter en entitet et stykke, slik `Entity.move` gjør: den stoppes av det den møter, med virkningene av blokker og fall. Den flytter seg høyst 1000 blokker langs hver akse, og boksen og veien dens går over høyst 33 554 432 blokker.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 335 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_move(uint64_t ctx, uint64_t entity, uint32_t mover, const uint8_t* motion_ptr, size_t motion_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, ikke en spillers. |
| `mover` | [`enum:LiveMover`](types.md#livemover) | Det som flytter den. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Hvor langt. |

Resultat: [`layout:Vec3`](types.md#vec3). Hvor langt den kom.

## live_entity_motion

Setter farten til en entitet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 336 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_motion(uint64_t ctx, uint64_t entity, const uint8_t* motion_ptr, size_t motion_len, uint32_t sync);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, også en spillers. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Farten, i blokker per tick. |
| `sync` | `bool` | Om klientene får den nå, `hurtMarked`. |

Returnerer 0 når kallet lykkes.

## live_entity_set

Setter en skrivbar tallverdi for en entitet. Skriving til et skrivebeskyttet felt gir `unsupported`. Feltene fra og med `interested` tar 0 eller 1, eller et heltall i området sitt. De virker slik mobens egen KI ville gjort det, og den kan endre dem igjen i neste tick. Feilene er de samme som i `live_entity_get`. Du får `conflict` når en annen plugin beskytter moben, eller når den først må gjøre noe, som å drikke.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 337 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_set(uint64_t ctx, uint64_t entity, uint32_t what, double value);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, også en spillers. |
| `what` | [`enum:LiveField`](types.md#livefield) | Hvilket. |
| `value` | `f64` | Verdien, 0 eller 1 for et som er sant eller usant. |

Returnerer 0 når kallet lykkes.

## live_entity_read

De lagrede dataene til en entitet, slik `/data get entity` viser dem.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 338 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_read(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, også en spillers. |

Resultat: `bytes`. En binær NBT-compound uten navn.

## live_entity_write

Slår data sammen med dataene til en entitet, slik `/data merge entity` gjør.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 339 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_write(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, ikke en spillers. |
| `nbt` | `bytes` | En binær NBT-compound uten navn. |

Returnerer 0 når kallet lykkes.

## live_entity_kept

Det pluginen har lagret på en entitet. For en entitet av en egen type er det det som er øverst i entitetens NBT, også fra `/summon`, strukturer og lagrede chunker, unntatt det alle entiteter lagrer, og verdiene til de synkroniserte dataene.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 340 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_kept(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, også en spillers. |

Resultat: `bytes`. Den binære NBT-compounden uten navn som `live_entity_keep` satte, eller ingenting.

## live_entity_keep

Lagrer pluginens egne data på en entitet. De lagres sammen med entiteten: øverst i NBT-en dens når den er av en av pluginens egne typer, ellers under `calcite:` og pluginens ID i de egendefinerte dataene, `data`. I en egen entitet legges også nøkler alle entiteter lagrer, under `data`, og de med samme navn som de synkroniserte dataene utelates, siden `live_entity_slot` setter dem.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 341 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_keep(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, også en spillers. |
| `nbt` | `bytes` | En binær NBT-compound uten navn, eller ingenting for ikke å lagre noe. |

Returnerer 0 når kallet lykkes.

## live_entity_client

Det en klient får av en entitet av pluginens type når den begynner å se den, etter entitetens egne pakker, fra nå av. Det lagres ikke. Spillere i nærheten av en ny entitet ser den idet `live_entity_spawn` legger den til: send nyttelasten til dem, `live_watchers`, selv.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 342 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_client(uint64_t ctx, uint64_t entity, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `channel` | `str` | Kanalen for egendefinerte nyttelaster den sendes på. |
| `payload` | `bytes` | Nyttelasten. |

Returnerer 0 når kallet lykkes.

## live_entity_slot

Setter en plass i de synkroniserte dataene til en entitet av pluginens type.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 343 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_slot(uint64_t ctx, uint64_t entity, uint32_t slot, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `slot` | `u32` | Nummeret på plassen i `data` til entitetstypen, fra 0. |
| `value` | `bytes` | Verdien, skrevet slik kodeken til plassen skriver den til nettverket. |

Returnerer 0 når kallet lykkes.

## live_entity_hurt

Skader en entitet, slik `hurtServer` gjør. `entity_damage`-håndtererne til andre plugins kan endre eller avbryte det, når vernene deres ikke avviser det først. En entitet av en plugins type får `hurt`-callbacken sin i stedet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 344 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_hurt(uint64_t ctx, uint64_t entity, const uint8_t* damage_ptr, size_t damage_len, float amount, uint64_t source, uint64_t direct);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, også en spillers. |
| `damage` | `str` | Skadetypens ID. |
| `amount` | `f32` | Hvor mye. |
| `source` | [`handle:entity`](README.md#handles) | Hvem som står bak, eller 0. Nullhandlet er tillatt. |
| `direct` | [`handle:entity`](README.md#handles) | Det som traff den, eller 0. Nullhandlet er tillatt. |

Returnerer 1 for ja og 0 for nei.

## live_entity_ride

Lar en entitet ri en annen, slik `startRiding` gjør. False når den ikke gjorde det, også når en annen plugin verner en av dem. Å stige av går også der.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 345 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_ride(uint64_t ctx, uint64_t entity, uint64_t vehicle, uint32_t force);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, også en spillers. |
| `vehicle` | [`handle:entity`](README.md#handles) | Det den skal ri, eller 0 for å stige av. Nullhandlet er tillatt. |
| `force` | `bool` | Om den får lov også når den ikke kunne av seg selv. |

Returnerer 1 for ja og 0 for nei.

## live_entity_riders

Entitetene som rir en entitet, i rekkefølgen deres.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 346 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_riders(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |

Resultat: `bytes`. Handlene deres, hver som en `u64` i little-endian-format.

## live_entity_stack

Det en entitet holder eller har på seg, eller stabelen den er eller viser.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 347 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_stack(uint64_t ctx, uint64_t entity, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `slot` | [`enum:LiveSlot`](types.md#liveslot) | Hvor den er. |

Resultat: `bytes`. Stabelen, eller ingenting.

## live_entity_stack_set

Setter det en entitet holder eller har på seg, eller stabelen den er eller viser. De som ser den, får det med en gang.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 348 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_stack_set(uint64_t ctx, uint64_t entity, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `slot` | [`enum:LiveSlot`](types.md#liveslot) | Hvor den er. |
| `stack` | `bytes` | Stabelen, eller ingenting. |

Returnerer 0 når kallet lykkes.

## live_watchers

Spillerne som ser en entitet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 349 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_watchers(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. En spiller ser seg selv. |

Resultat: `bytes`. Handlene deres, hver som en `u64` i little-endian-format.

## live_chunk_watchers

Spillerne som ser en chunk.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 350 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_chunk_watchers(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunk_x` | `i32` | Chunkens X-koordinat. |
| `chunk_z` | `i32` | Chunkens Z-koordinat. |

Resultat: `bytes`. Handlene deres, hver som en `u64` i little-endian-format.

## live_player

En spiller slik spilleren er nå.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 351 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_player(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Resultat: [`layout:LivePlayer`](types.md#liveplayer). Spilleren.

## live_player_stack

En stabel i inventaret til en spiller.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 352 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_player_stack(uint64_t ctx, uint64_t player, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `slot` | `u32` | Plassen: 0 til 35 er inventaret med hotbaren først, 36 til 39 føtter, bein, bryst og hode, 40 den andre hånden. |

Resultat: `bytes`. Stabelen, eller ingenting.

## live_player_stack_set

Setter en stabel i inventaret til en spiller.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 353 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_player_stack_set(uint64_t ctx, uint64_t player, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `slot` | `u32` | Plassen, som i `live_player_stack`. |
| `stack` | `bytes` | Stabelen, eller ingenting. |

Returnerer 0 når kallet lykkes.

## live_player_give

Legger en stabel i inventaret til en spiller, `Inventory.add`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 354 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_player_give(uint64_t ctx, uint64_t player, const uint8_t* stack_ptr, size_t stack_len, uint32_t drop, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `stack` | `bytes` | Stabelen. |
| `drop` | `bool` | Om det som ikke får plass, slippes ved føttene til spilleren. |

Resultat: `bytes`. Det som ikke fikk plass og ikke ble sluppet, en stabel, eller ingenting.

## live_player_cooldown

Leser og setter hvor lenge en spiller ikke kan bruke et item.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 355 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_player_cooldown(uint64_t ctx, uint64_t player, uint32_t item, int32_t ticks);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `item` | `u32` | Itemets kjøretids-ID. |
| `ticks` | `i32` | Hvor mange tick fra nå, eller -1 for å la det være som det er. `bad_argument` hvis slutten er utenfor klokkens område. |

Returnerer antallet. Tickene som gjensto før kallet.

## live_player_grant

Gir en spiller et kriterium i et advancement.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 356 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_player_grant(uint64_t ctx, uint64_t player, const uint8_t* advancement_ptr, size_t advancement_len, const uint8_t* criterion_ptr, size_t criterion_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `advancement` | `str` | ID-en til advancementet. |
| `criterion` | `str` | Kriteriet, eller ingenting for alle. |

Returnerer 1 for ja og 0 for nei.

## live_player_stat_add

Legger til i statistikken til en spiller.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 357 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_player_stat_add(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len, int32_t amount);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `kind` | `str` | Statistikktypen, for eksempel `minecraft:used`. |
| `name` | `str` | Det den teller, for eksempel `minecraft:stick`. |
| `amount` | `i32` | Hvor mye som legges til. |

Returnerer 0 når kallet lykkes.

## live_player_using

Lar en spiller begynne eller slutte å bruke det hånden holder, så lenge itemet brukes, eller til pluginen stopper det når itemet ikke har noen egen tid.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 358 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_player_using(uint64_t ctx, uint64_t player, uint32_t hand, uint32_t on);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `hand` | `u32` | 0 for hovedhånden, 1 for den andre. |
| `on` | `bool` | Om spilleren begynner. |

Returnerer 0 når kallet lykkes.

## live_menu_open

Åpner en meny fra pluginen for en spiller, og lukker den spilleren har åpen. `unsupported` når en tittel er gitt og klienten ikke kjenner menytypen. Det spilleren gjør i den, kommer som live-kallene `menu_click`, `menu_button` og `menu_close`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 359 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_menu_open(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `menu` | [`handle:registry_entry`](README.md#handles) | Menytypen. |
| `title` | `bytes` | Tittelen, en binær tekstkomponent som NBT uten navn. Ingenting for ikke å sende noen pakke, for en plugin som sender sin egen. |

Returnerer antallet. Vinduets nummer.

## live_menu_slots

Angir alt som er i menyen fra pluginen som en spiller har åpen. Klienten får det den ikke har.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 360 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_menu_slots(uint64_t ctx, uint64_t player, const uint8_t* stacks_ptr, size_t stacks_len, const uint8_t* carried_ptr, size_t carried_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `stacks` | `bytes` | Stabelen i hver plass, med lengden foran som en `u32` i little-endian-format. |
| `carried` | `bytes` | Stabelen på markøren, eller ingenting. |

Returnerer 0 når kallet lykkes.

## live_menu_slot

Sender én stabel i menyen fra pluginen som en spiller har åpen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 361 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_menu_slot(uint64_t ctx, uint64_t player, int32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `slot` | `i32` | Plassen, eller -1 for markøren. |
| `stack` | `bytes` | Stabelen, eller ingenting. |

Returnerer 0 når kallet lykkes.

## live_menu_number

Sender ett av tallene i menyen fra pluginen som en spiller har åpen, `ContainerData`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 362 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_menu_number(uint64_t ctx, uint64_t player, uint32_t index, int32_t value);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `index` | `u32` | Hvilket. |
| `value` | `i32` | Tallet, -32768 til 32767. |

Returnerer 0 når kallet lykkes.

## live_menu_close

Lukker menyen fra pluginen som en spiller har åpen, uten live-kallet `menu_close`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 363 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_menu_close(uint64_t ctx, uint64_t player);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Returnerer 0 når kallet lykkes.

## live_container

Beholderen til blokken på en posisjon, for eksempel en kiste, med begge halvdelene av en dobbel. Gir `not_found` når det ikke er noen der. Gjelder også en blokk fra en annen plugin som har `container` og `container_shared` i definisjonen: instansen til den pluginen svarer, slik den svarer en hopper. Gir antall plasser. Gir `not_found` for en av pluginens egne beholdere, og for en annen plugins mens denne selv svarer på et slikt kall. Å nå en annen plugins beholdere er fra plugin-API 1.64; en kaller som støtter eldre servere, bør først sjekke at `abi_version()` er minst `0x10040` (1.64). Dette og de andre kallene for beholdere gir `budget_exceeded` når tiden i tikket for andre plugins er brukt opp, slik at den andre ikke ble spurt, og `service_failed` når den ble spurt og feilet. En plugin med en `api_version` under 1.138 får `not_found` for begge.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 364 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_container(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |

Returnerer antallet. Antall plasser i inventaret.

## live_container_read

Det som er i plassene i en beholder.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 365 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_container_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |

Resultat: `bytes`. For hver plass med en stabel: nummeret og lengden på stabelen som `u32` i little-endian-format, og deretter stabelen.

## live_container_set

Setter en plass i en beholder, og varsler det som følger med på den. `conflict` når en annen plugin verner den, eller en av halvdelene til en dobbel kiste. Gir `service_failed` når pluginen som eier beholderen, ikke klarte å ta imot stabelen, men den kan ha lagret den før den feilet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 366 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_container_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `slot` | `u32` | Plassen. |
| `stack` | `bytes` | Stabelen, eller ingenting. |

Returnerer 0 når kallet lykkes.

## live_container_side

Plassene i en beholder som kan nås fra en side.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 367 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_container_side(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `side` | `u32` | Siden: 0 ned, 1 opp, 2 nord, 3 sør, 4 vest, 5 øst. |

Resultat: `bytes`. Nummeret på hver plass, som en `u32` i little-endian-format.

## live_container_may

Om en stabel kan legges i en plass i en beholder, eller tas ut av den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 368 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_container_may(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len, uint32_t side, uint32_t take);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `slot` | `u32` | Plassen. |
| `stack` | `bytes` | Stabelen. |
| `side` | `u32` | Siden den går gjennom, eller 6 for ingen. |
| `take` | `bool` | Om den tas ut. |

Returnerer 1 for ja og 0 for nei.

## live_tag

Det som er i en tagg.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 369 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_tag(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `registry` | `str` | Registeret, for eksempel `minecraft:item`. |
| `tag` | `str` | Taggens ID, uten `#`. |

Resultat: `bytes`. Kjøretids-ID-en til hver oppføring, som en `u32` i little-endian-format, i taggens rekkefølge.

## live_resources

Filene i datapackene i en mappe og mappene under den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 370 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_resources(uint64_t ctx, const uint8_t* folder_ptr, size_t folder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `folder` | `str` | Mappen i hvert navnerom, for eksempel `recipe` eller `recipe/crafting`. |

Resultat: `bytes`. ID-en til hver fil med mappen og filendelsen, for eksempel `create:recipe/crafting/shaft.json`, hver avsluttet med en nullbyte, sortert.

## live_resource

En fil fra datapackene, slik den høyeste pakken som har den, gir den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 371 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_resource(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `id` | `str` | Filen, slik `live_resources` navngir den. |

Resultat: `bytes`. Det som er i den.

## live_item

Standardkomponentene til et item.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 372 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_item(uint64_t ctx, uint32_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `item` | `u32` | Itemets kjøretids-ID. |

Resultat: `bytes`. En binær NBT-compound uten navn med hver komponent etter ID, slik datapacks skriver dem.

## live_burn_time

Hvor lenge et item brenner som drivstoff i en ovn, 0 når det ikke brenner.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 373 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_burn_time(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `stack` | `bytes` | Stabelen. |

Returnerer antallet. Antall tick.

## live_act

Gjør det en spiller ville gjort med en stabel i hånden, uten en spiller: bruker den, eller ødelegger en blokk eller slår en entitet med den. Av håndtererne til andre plugins spørres bare de for `entity_damage` og `entity_heal`, og det vernene deres holder plugins unna, blir som det er: da er svaret 0 og stabelen slik den var. Ingen statistikk eller advancement kommer av det, det som drepes, gir ingen erfaring, og det står ikke i veien for en blokk det plasserer. En plugins blokk som brukes eller ødelegges, får ikke `use`, `before_break` eller `break`. Bruk som tar tid, som å spise eller spenne en bue, begynner bare: svaret er 1 og stabelen slik den var. Det en ødelagt blokk eller en drept mob dropper, ligger i verdenen, og `living_drops` kommer etter kallet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 374 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_act(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `act` | [`layout:LiveAct`](types.md#liveact) | Hva som gjøres, hvor og av hvem. |
| `stack` | `bytes` | Stabelen i hovedhånden, eller ingenting. |

Resultat: `bytes`. Det som kom av det: 1 som en `u32` i little-endian-format når det gjorde noe, ellers 0, stabelen i hånden etterpå med lengden foran på samme måte, og slik også hver stabel som ville havnet i spillerens inventar.

## live_stack_encode

En stabel slik pakkene i spillet skriver den, `ItemStack.OPTIONAL_STREAM_CODEC`, for en nyttelast som inneholder en.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 375 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_stack_encode(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `stack` | `bytes` | Stabelen. |

Resultat: `bytes`. Bytene til stabelen i en pakke.

## live_stack_decode

Leser en stabel slik pakkene i spillet skriver den. `bad_argument` når bytene ikke begynner med en.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 376 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_stack_decode(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `data` | `bytes` | Bytene, som kan fortsette etter stabelen. |

Resultat: `bytes`. Hvor mange byte stabelen tok, som en `u32` i little-endian-format, og deretter stabelen.

## live_stack_json

Leser en stabel fra JSON slik datapacks skriver den, for eksempel resultatet av en oppskrift: `id`, `count` og `components`. `bad_argument` når den ikke kan leses.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 377 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_stack_json(uint64_t ctx, const uint8_t* json_ptr, size_t json_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `json` | `str` | JSON-en. |

Resultat: `bytes`. Stabelen.

## live_may_build

Om en spiller får endre blokken på en posisjon i verdenen spilleren er i, `mayInteract`: den er utenfor spawnbeskyttelsen eller spilleren er operatør, den er innenfor verdensgrensen, og ingen plugins `world_guards_set` hindrer spilleren i å bygge eller ødelegge der. Spillmodusen teller ikke: den er `live_may_use` til for.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 378 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_may_build(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |

Returnerer 1 for ja og 0 for nei.

## live_craft

Finner det et craftingrutenett lager, også med spillets spesielle oppskrifter: fyrverkeri, farging, reparasjoner og lignende. `not_found` når det ikke lager noe.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 379 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_craft(uint64_t ctx, uint64_t world, uint32_t width, uint32_t height, const uint8_t* grid_ptr, size_t grid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen, der oppskrifter for kart finner kartene. |
| `width` | `u32` | Hvor bredt rutenettet er, 1 til 16. |
| `height` | `u32` | Hvor høyt det er, 1 til 16. |
| `grid` | `bytes` | Stablene i det rad for rad, hver med lengden foran som en `u32` i little-endian-format. |

Resultat: `bytes`. Oppskriftens ID med lengden foran som en `u32` i little-endian-format, deretter på samme måte det den lager, og så det én crafting etterlater i hver plass i rutenettet i stedet for itemet den tok, ingenting når det bare er brukt opp.

## live_player_stacks

Alle stablene i inventaret til en spiller.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 380 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_player_stacks(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Resultat: `bytes`. Stablene i plassene 0 til 40, slik `live_player_stack` nummererer dem, hver med lengden foran som en `u32` i little-endian-format.

## live_block_shape

Hva en blokktilstand ville blitt på en posisjon når blokken på en av sidene endrer form, `updateShape`. Ingenting settes, men tilstanden kan planlegge en tick der slik den ellers ville gjort.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 381 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_block_shape(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint32_t side);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `state` | `u32` | Blokktilstanden. |
| `side` | `u32` | Siden naboblokken er på: 0 ned, 1 opp, 2 nord, 3 sør, 4 vest, 5 øst. |

Returnerer antallet. Blokktilstanden den blir.

## live_block_entity_client

Det klienter får av en hvilken som helst blokkentitet, `getUpdateTag`, med `id`. `not_found` når det ikke er noen der.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 382 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_block_entity_client(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |

Resultat: `bytes`. En NBT-compound uten navn.

## live_portal_exit

Hvor blokken til en nether-portal leder noe som går inn i den. Serveren laster chunker for det og lager portalen på den andre siden når det ikke finnes noen, og det kan den ikke gjøre under et kall: det første kallet gir `conflict` og får det slått opp når ticken avsluttes, før `tick_end`, og det samme kallet svarer på det i 100 tick etter det. `not_found` når den ikke leder noe sted.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 383 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_portal_exit(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen portalen er i. |
| `x` | `i32` | Portalblokkens X. |
| `y` | `i32` | Blokkens Y. |
| `z` | `i32` | Blokkens Z. |
| `side` | `u32` | Hvilken vei det som går inn, ser: 2 nord, 3 sør, 4 vest, 5 øst. |

Resultat: [`layout:LivePortalExit`](types.md#liveportalexit). Hvor det kommer ut.

## live_entity_effect

Gir en levende entitet en effekt med en gang, også en spiller, `addEffect`, eller tar bort én eller alle, `removeEffect` og `removeAllEffects`. Svaret er om det endret effektene dens.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 384 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_effect(uint64_t ctx, uint64_t entity, const uint8_t* effect_ptr, size_t effect_len, int32_t ticks, int32_t amplifier, uint32_t flags);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `effect` | `str` | Effektens ID, eller ingenting for alle når `ticks` er 0. |
| `ticks` | `i32` | Hvor lenge den varer, -1 for alltid, eller 0 for å ta den bort. |
| `amplifier` | `i32` | Nivået minus én, 0 til 255. |
| `flags` | `u32` | Biter: 1 omgivende, som fra en beacon, 2 partikler, 4 et ikon. |

Returnerer 1 for ja og 0 for nei.

## live_fluid_tick

Planlegger en tick for væsken på en posisjon, eller fjerner væsketickene som venter der. Ingenting skjer når det ikke er noen væske å ticke. `conflict` når en annen plugin beskytter den, med mindre blokken der er pluginens egen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 385 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_fluid_tick(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, int32_t delay);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `delay` | `i32` | Om hvor mange tick, eller -1 for å fjerne dem som venter. |

Returnerer 0 når kallet lykkes.

## live_scores

Poengsummene i et mål på resultattavlen. `not_found` når det ikke finnes noe slikt mål.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 386 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_scores(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `objective` | `str` | Målets navn. |

Resultat: `bytes`. Tittelen som en tekstkomponent i NBT uten navn med lengden foran som en `u32` i little-endian-format, og deretter for hver poengsum hvem den tilhører, navnet på en spiller eller UUID-en til en entitet, med lengden foran på samme måte, og poengsummen som en `i32` i little-endian-format.

## live_objective_add

Legger til et mål på resultattavlen: false når det finnes et med det navnet, som blir som det er. `not_found` for et ukjent kriterium.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 387 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_objective_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* criterion_ptr, size_t criterion_len, const uint8_t* title_ptr, size_t title_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Navnet. |
| `criterion` | `str` | Det det teller, `dummy` for det som bare settes. |
| `title` | `bytes` | Tittelen, en tekstkomponent som NBT uten navn, eller ingenting for å bruke navnet. |

Returnerer 1 for ja og 0 for nei.

## live_score_set

Setter en poengsum. `not_found` når det ikke finnes noe slikt mål, `conflict` for et med et kriterium spillet teller selv, som `health`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 388 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_score_set(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len, int32_t value);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `objective` | `str` | Målets navn. |
| `holder` | `str` | Hvem poengsummen tilhører: navnet på en spiller, eller en hvilken som helst annen tekst. |
| `value` | `i32` | Poengsummen. |

Returnerer 0 når kallet lykkes.

## live_player_stat_value

Leser statistikken til en spiller, 0 for en som aldri er telt. `not_found` for en ukjent.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 389 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_player_stat_value(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `kind` | `str` | Statistikktypen, for eksempel `minecraft:custom` eller `minecraft:used`. |
| `name` | `str` | Det den teller. |

Returnerer antallet. Hvor mye den har telt.

## live_text_resolve

Setter inn det poengsummer, velgere og NBT i en tekstkomponent står for, `ComponentUtils.resolve`, slik en kommandoblokk på en posisjon ville gjort. `bad_argument` når en av dem ikke kan leses.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 390 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_text_resolve(uint64_t ctx, uint64_t world, const uint8_t* text_ptr, size_t text_len, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `text` | `bytes` | Teksten, en tekstkomponent som NBT uten navn. |
| `x` | `i32` | X for blokken den er for. |
| `y` | `i32` | Blokkens Y. |
| `z` | `i32` | Blokkens Z. |

Resultat: `bytes`. Teksten, en tekstkomponent som NBT uten navn.

## live_entity_level

Tar en entitet til en posisjon i en annen verden, `teleportTo`, også en spiller, av det den rir og med alt som rir den. Den kan ikke bruke en portal på en stund etterpå, `setPortalCooldown`. `not_found` når chunken der ikke er ferdig lastet, og `conflict` når en plugin avviser teleporteringen av en spiller eller entiteten allerede er i den verdenen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 391 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_level(uint64_t ctx, uint64_t entity, uint64_t world, const uint8_t* at_ptr, size_t at_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | Den andre verdenen. |
| `at` | [`layout:Location`](types.md#location) | Hvor. `world` i den leses ikke. |

Resultat: [`handle:entity`](README.md#handles). Entiteten der. Ikke bruk handlet den hadde, mer: det er ugyldig, unntatt når det er en spillers.

## live_entity_box

Setter boksen til en entitet av pluginens type, `setBoundingBox`. Den følger med entiteten og beholder plasseringen i forhold til posisjonen dens til den settes på nytt. Det som leter etter entiteter i en boks, finner den bare når posisjonen dens er høyst 2 blokker fra de 16 blokker store seksjonene boksen berører, som i vanilla. Den lagres ikke.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 392 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_box(uint64_t ctx, uint64_t entity, const uint8_t* box_ptr, size_t box_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `box` | [`layout:Aabb`](types.md#aabb) | Boksen, i verdenen, over høyst 33 554 432 blokker. |

Returnerer 0 når kallet lykkes.

## live_entity_seat

Setter hvor føttene til en rytter er på en entitet av pluginens type, i stedet for setet. En som rir den allerede, er der med en gang, og hver tick fra da av, til det settes på nytt eller rytteren er av. Sett det før `live_entity_ride` for en som skal til å ri den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 393 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_seat(uint64_t ctx, uint64_t vehicle, uint64_t rider, const uint8_t* offset_ptr, size_t offset_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `vehicle` | [`handle:entity`](README.md#handles) | Det den rir, eller skal til å ri. |
| `rider` | [`handle:entity`](README.md#handles) | Rytteren, også en spillers. |
| `offset` | [`layout:Vec3`](types.md#vec3) | Fra posisjonen til kjøretøyet til rytterens føtter, ikke rotert med kjøretøyet og uten fratrekk for hvordan rytteren holdes. |

Returnerer 0 når kallet lykkes.

## live_entity_held

Hvor høyt over føttene en entitet holdes av det den rir, `getVehicleAttachmentPoint`, rotert slik den er nå: et sete minus dette er der føttene er.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 394 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_held(uint64_t ctx, uint64_t rider, uint64_t vehicle, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `rider` | [`handle:entity`](README.md#handles) | Rytteren, også en spillers. |
| `vehicle` | [`handle:entity`](README.md#handles) | Det den rir, eller skal ri. |

Resultat: [`layout:Vec3`](types.md#vec3). Hvor langt.

## live_entity_spawn_data

Det klienter som kjenner typen, får i stedet for `add_entity` når de begynner å se en entitet av pluginens type: en egendefinert nyttelast der innholdet er det samme som i `add_entity`, med entitetens ID først, og deretter nyttelasten som gis her. Det lagres ikke. Spillere i nærheten av en entitet `live_entity_spawn` legger til, får pakkene dens når live-kallet er over, før nyttelaster det kallet sender, så sett dette rett etter det. De som ser den allerede, får ingenting.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 395 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_spawn_data(uint64_t ctx, uint64_t entity, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len, uint32_t when_seen);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `channel` | `str` | Kanalen for egendefinerte nyttelaster, eller ingenting for `add_entity` igjen. |
| `payload` | `bytes` | Det som følger etter innholdet i `add_entity`. |
| `when_seen` | `bool` | Om live-kallet `entity_seen` spørres om nyttelasten hver gang en spiller begynner å se den. Den som gis her, er da bare for dem som gjør det før dette live-kallet er over, og kan være tom. |

Returnerer 0 når kallet lykkes.

## live_entity_numbered

Entiteten med en nettverks-ID i en verden, også en spillers, `Level.getEntity`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 396 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_numbered(uint64_t ctx, uint64_t world, int32_t id, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `id` | `i32` | Nettverks-ID-en. |

Resultat: [`handle:entity`](README.md#handles). Entiteten.

## live_entity_extra

Gir en entitet som ikke er pluginens, en synkronisert verdi etter dem klassen dens har i vanilla, slik `defineId` i en mod gjør, eller setter den på nytt. Den sendes i en egen pakke når ticken avsluttes, hvis verdien er endret, til dem som ser entiteten, også spilleren den er på, og til dem som begynner å se den senere. Bare klienter som har pluginens entitetstyper, items eller blokker, får den. Den lagres ikke, og en entitet som drar til en annen verden, er en ny entitet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 397 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_extra(uint64_t ctx, uint64_t entity, uint32_t place, uint32_t serializer, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, også en spillers. |
| `place` | `u32` | Hvilken: 0 er den første etter den siste klassen dens har i vanilla. |
| `serializer` | `u32` | Nettverks-ID-en til serialisereren, slik klientene nummererer dem. |
| `value` | `bytes` | Verdien slik serialisereren skriver den, eller ingenting for ikke å sende den mer. De som har fått en, beholder den. |

Returnerer 0 når kallet lykkes.

## live_entity_watch

Ber om flere live-kall om vanillas entiteter av en type: en mob, minecart eller båt, eller items. Det gjelder til instansen er over. `entity_load` kommer også for dem som er der allerede, når dette kallet er over.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 398 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_watch(uint64_t ctx, uint64_t kind, uint32_t what);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | Entitetstypen, en av vanillas. |
| `what` | `u32` | Biter fra `LiveWatch`, eller 0 for ingen. |

Returnerer 0 når kallet lykkes.

## live_block_projectile

Lar en blokk fra vanilla gjøre det den gjør når et prosjektil treffer den, `onProjectileHit`, slik en bjelle ringer og en chorus flower går i stykker. Svaret er om blokken er en av dem som reagerer på prosjektiler. Farten til prosjektilet, om det brenner og typen leses fra det. Ingen plugin får vite om det, verken med `projectile_hit` eller med en callback.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 399 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_block_projectile(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, const uint8_t* at_ptr, size_t at_len, uint64_t projectile, uint64_t owner);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | Blokkens X. |
| `y` | `i32` | Blokkens Y. |
| `z` | `i32` | Blokkens Z. |
| `side` | `u32` | Siden det traff: 0 ned, 1 opp, 2 nord, 3 sør, 4 vest, 5 øst. |
| `at` | [`layout:Vec3`](types.md#vec3) | Hvor det traff. |
| `projectile` | [`handle:entity`](README.md#handles) | Prosjektilet, i den verdenen. |
| `owner` | [`handle:entity`](README.md#handles) | Hvem det tilhører, `getOwner`, eller 0. Nullhandlet er tillatt. |

Returnerer 1 for ja og 0 for nei.

## live_entity_attacked

Håndterer det som skjer etter at en levende entitet har skadet en annen, uten å påføre selve skaden. `setLastHurtMob` registrerer hvilken entitet angriperen sist skadet, slik at angriperens tamme ulver angriper den. `EnchantmentHelper.doPostAttackEffects` aktiverer enchantments på utstyret offeret har på seg og itemet angriperen holder. For eksempel kan Thorns skade angriperen. Kall funksjonen etter `live_entity_hurt` hvis den returnerte 1.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 400 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_attacked(uint64_t ctx, uint64_t victim, uint64_t attacker, uint64_t direct, const uint8_t* damage_ptr, size_t damage_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `victim` | [`handle:entity`](README.md#handles) | Det som ble skadet. |
| `attacker` | [`handle:entity`](README.md#handles) | Hvem som står bak, eller 0. Nullhandlet er tillatt. |
| `direct` | [`handle:entity`](README.md#handles) | Det som gjorde skaden, for eksempel et prosjektil, i verdenen til offeret, eller 0 når det er angriperen. Nullhandlet er tillatt. |
| `damage` | `str` | Skadetypens ID. |

Returnerer 0 når kallet lykkes.

## live_entity_event

Sender en hendelse for en entitet til dem som ser den, også spilleren den gjelder, `broadcastEntityEvent`: 46 for partiklene til en teleportering, for eksempel. Bare klientene gjør noe med den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 401 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_event(uint64_t ctx, uint64_t entity, uint32_t event);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `event` | `u32` | Hendelsens nummer, 0 til 127. |

Returnerer 0 når kallet lykkes.

## live_tree

Det et ungtre ville vokst til der, uten at det vokser: treet vokser i en egen verden, med blokken under ungtreet (jord for alt i `#minecraft:dirt`) overalt under det, de av samme slag blant de 8 rundt det ved siden av, og luft ellers, med tilfeldighetene fra verdenen, som går videre som om det hadde vokst. Podzol settes ikke noe sted. Det første kallet i en verden tar lengre tid, siden det lager det trærne vokser med.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 402 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_tree(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | Ungtreets X. |
| `y` | `i32` | Blokkens Y. |
| `z` | `i32` | Blokkens Z. |
| `state` | `u32` | Kjøretids-ID-en til blokktilstanden. |

Resultat: `bytes`. Hver blokk treet satte, slik den ble til slutt: X, Y og Z fra ungtreet, hver som en `i32` i little-endian-format, og tilstanden, en `u32` i little-endian-format. Luft der ungtrærne det vokste fra, sto. Ingenting når det ikke vokste noe.

## live_entity_through

Slipper en entitet gjennom en blokk, så den ikke kolliderer med den. Det er én blokk om gangen, og det lagres ikke.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 403 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_through(uint64_t ctx, uint64_t entity, int32_t x, int32_t y, int32_t z, uint32_t on);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, også en spillers. |
| `x` | `i32` | Blokkens X. |
| `y` | `i32` | Blokkens Y. |
| `z` | `i32` | Blokkens Z. |
| `on` | `bool` | False for ingen blokk, uansett hvor den forrige var. |

Returnerer 0 når kallet lykkes.

## live_dispense

Slipper ut ett item fra en stabel slik en dispenser der ville gjort, etter itemets `minecraft:dispense_behavior`, uten en dispenser: med lyden og røyken. `not_found` når chunkene rundt ikke er lastet, og `conflict` når en annen plugin verner plassen foran. Plugins spørres ikke om sine egne items.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 404 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_dispense(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | Dispenserens X. |
| `y` | `i32` | Blokkens Y. |
| `z` | `i32` | Blokkens Z. |
| `state` | `u32` | Kjøretids-ID-en til blokktilstanden, der `facing` sier hvilken vei. |
| `stack` | `bytes` | Stabelen. |

Resultat: `bytes`. Stabelen etterpå: ett item færre, slitt, det den er blitt til, eller som før når det ikke skjedde noe. Det den ellers etterlater, for eksempel en tom bøtte fra en stabel med flere, kastes ut foran.

## live_entity_block_effects

Lar blokker virke på en av pluginens egne entiteter, `applyEffectsFromBlocks`, fra der den var da den siste ticken begynte til der den er: portaler, spindelvev, boblesøyler, pudret snø, honning, trykkplater, snubletråder, ild og vann, og pluginenes `inside` og `step_on`. For en entitet pluginen flytter, én gang per tick etter flyttingen. En portal tar den gjennom i den neste ticken dens. En entitet uten fysikk møter ingen av dem.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 405 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_block_effects(uint64_t ctx, uint64_t entity, uint32_t alive, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `alive` | `bool` | Om den regnes som en levende entitet, som trykkplater av stein, bærbusker, leirbål og magmablokker virker på. |

Resultat: `bytes`. Det som ville skadet den, i rekkefølge: hver er kjøretids-ID-en til en skadetype, en `u32` i little-endian-format, og hvor mye, en `f32` i little-endian-format. Den blir ikke skadet av det, og `fire_ticks` settes og slukkes, men telles ikke ned. Begge deler må pluginen gjøre selv.

## live_may_build_as

`live_may_build` for noen som ikke trenger å være på serveren, etter UUID: om de er operatør eller posisjonen er utenfor spawnbeskyttelsen, og innenfor verdensgrensen og verdenens høyde, der ingen plugins `world_guards_set` hindrer dem i å bygge eller ødelegge.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 406 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_may_build_as(uint64_t ctx, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, int32_t x, int32_t y, int32_t z);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID-en deres. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |

Returnerer 1 for ja og 0 for nei.

## live_block_boxes

Gir en av pluginens blokker egne bokser der den står, i stedet for `collision` og `outline` i tilstanden: det som beveger seg, stoppes av dem, prosjektiler treffer dem, og linjer som følger omriss, også fra `live_clip`, treffer dem. Har tilstanden en tom `collision`, er de bare `outline`, og ingenting som beveger seg, stoppes av dem, heller ikke prosjektiler. For en blokk som har `own_shape` i definisjonen, ellers `unsupported`. De forsvinner med blokken, blokkentiteten eller chunken, og lagres ikke og sendes ikke til klienter. Sett dem når blokkentiteten lastes, og når det som bestemmer dem, endres. Det som står på eller henger fra blokken, følger fortsatt `support`. `not_found` når chunken ikke er lastet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 407 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_block_boxes(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* boxes_ptr, size_t boxes_len, uint32_t set);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `boxes` | `bytes` | Opptil 64 bokser, hver med `x0`, `y0`, `z0`, `x1`, `y1`, `z1` som `f32` i little-endian-format i sekstendedeler av en blokk, fra -16 til 32. Ingen for en blokk ingenting treffer. |
| `set` | `bool` | False for å gå tilbake til formen i tilstanden, uten bokser. |

Returnerer 0 når kallet lykkes.

## live_may_use

Om spillmodusen til en spiller lar spilleren bruke en stabel på en blokk eller ødelegge blokken med den, `mayUseItemAt` og `blockActionRestricted`: alltid når spilleren får bygge, og ellers, i adventure mode, når `can_place_on` eller `can_break` på stabelen har blokken. En tilskuer ødelegger ingenting. Spawnbeskyttelsen og verdensgrensen hører til `live_may_build`. `not_found` når chunken ikke er lastet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 408 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_may_use(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z, const uint8_t* stack_ptr, size_t stack_len, uint32_t breaks);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `x` | `i32` | X for selve blokken, ikke for stedet ved siden av den. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `stack` | `bytes` | Stabelen, eller ingenting for en tom hånd. |
| `breaks` | `bool` | Om det er for å ødelegge blokken, ellers for å bruke stabelen på den. |

Returnerer 1 for ja og 0 for nei.

## live_entity_swing

Svinger armen til en spiller, en mob eller et rustningsstativ for dem som ser dem, `swing` med `SwingAnimation.DEFAULT`. Som i vanilla sendes ingenting mens et tidligere sving er i den første halvdelen, og heller ikke for en spiller der itemet i den hånden har `swings` false. Angrepsstyrken til spilleren blir som den er. `bad_argument` for det som ikke er levende.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 409 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_swing(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t to_self);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Hvem sin arm. |
| `hand` | `u32` | Hånden: 0 hovedhånden, 1 den andre. |
| `to_self` | `bool` | Om spillerens egen klient også får vite det, for et sving den ikke begynte selv. Leses ikke for andre. |

Returnerer 0 når kallet lykkes.

## live_map

Det et kart har. `not_found` for et uten data.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 410 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_map(uint64_t ctx, int32_t map, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `map` | `i32` | Kartets ID, `minecraft:map_id` på en stabel. |

Resultat: [`layout:LiveMap`](types.md#livemap). Kartet.

## live_map_mark

Setter et merke på et kart, eller endrer det pluginen har med den nøkkelen. Svaret er om det vises, som det gjør innenfor 63 piksler fra midten av kartet. Et som er lenger ute, beholdes også. Det lagres sammen med kartet, også så lenge pluginen er borte, og vises mens pluginen er lastet. En kopi et kartbord låser, har det også, men ikke en det zoomer ut. En klient uten oppføringen for pluginens type får det ikke. `not_found` for et kart uten data.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 411 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_map_mark(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len, uint64_t kind, double x, double z, const uint8_t* label_ptr, size_t label_len, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `map` | `i32` | Kartets ID. |
| `key` | `str` | Merkets nøkkel, 1 til 256 byte. Nøklene til andre plugins er adskilt. |
| `kind` | [`handle:registry_entry`](README.md#handles) | Hvordan det ser ut, en oppføring i `map_decoration_type`, pluginens eller vanillas. |
| `x` | `f64` | X i verdenen. |
| `z` | `f64` | Z i verdenen. |
| `label` | `bytes` | Navnet under det, en tekstkomponent som NBT uten navn, eller ingenting. |
| `data` | `bytes` | Opptil 32 768 byte av pluginens egne data, som `map_mark_check` og `live_map_mark_data` gir tilbake. |

Returnerer 1 for ja og 0 for nei.

## live_map_unmark

Tar et av pluginens merker bort fra et kart. Svaret er om det fantes et med den nøkkelen. `not_found` for et kart uten data.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 412 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_map_unmark(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `map` | `i32` | Kartets ID. |
| `key` | `str` | Merkets nøkkel. |

Returnerer 1 for ja og 0 for nei.

## live_map_mark_data

Pluginens egne byte for et av merkene sine. `not_found` når kartet ikke har et slikt merke, eller ingen data.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 413 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_map_mark_data(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `map` | `i32` | Kartets ID. |
| `key` | `str` | Merkets nøkkel. |

Resultat: `bytes`. Det `live_map_mark` fikk sist.

## live_data_fix

Oppdaterer én verdi fra en eldre versjon av spillet til denne, slik serveren gjør med sine egne lagrede verdener. `kind` er `structure` for en hel strukturmal, `DataFixTypes.STRUCTURE`, `text_component` for én tekst, `block_state` for én blokktilstand, `Name` og `Properties`, eller `item_stack` for én stabel med det den inneholder. En verdi som er like ny som denne versjonen, kommer tilbake slik den var, og det samme gjør det bare en mod kjenner til. `not_found` for et annet slag, `bad_layout` når bytene ikke er NBT, og `bad_argument` når verdien ikke kan leses som slaget sitt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 418 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_data_fix(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* nbt_ptr, size_t nbt_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `kind` | `str` | `structure`, `text_component`, `block_state` eller `item_stack`. |
| `nbt` | `bytes` | Verdien, NBT uten navn. |
| `version` | `i32` | Dataversjonen den ble lagret med, `DataVersion`. |

Resultat: `bytes`. Verdien slik denne versjonen har den, NBT uten navn.

## live_block_placed

Gjør det blokken på en posisjon gjør etter at den er plassert, `Block.setPlacedBy` uten noen som plasserte den: den andre halvdelen av en seng eller dør, witheren til et ferdig mønster, linjen til en snubletråd, strømmen til en kommandoblokk. Kall den etter `live_block_set`. En blokk som ikke har noe å gjøre da, gjør ingenting. `conflict` når en annen plugin verner posisjonen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 419 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_block_placed(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `stack` | `bytes` | Stabelen den plasseres fra, eller ingenting. |

Returnerer 0 når kallet lykkes.

## live_guarded

Om det andre plugins verner med `world_guards_set`, hindrer denne pluginen i å endre en posisjon: blokken, det den inneholder, og entitetene i den, som `live_block_set`, `live_container_set`, `live_entity_remove` og lignende blir nektet der. En plugin som flytter noe med to kall, spør først, ellers gir den fra seg det den ikke fikk tatt. Halvparten av en dobbel kiste regnes som vernet når en av halvdelene er det. Pluginens egne vern teller ikke. Sine egne entiteter, og det dens egne blokker inneholder, kan den endre selv der dette gir 2. Chunken trenger ikke å være lastet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 421 | 1.22 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_guarded(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |

Resultat: `u32`. 0 når ingen vern hindrer pluginen i å endre noe i verdenen, så den ikke trenger å spørre om andre posisjoner før det neste kallet; 1 når noen gjør det, men ikke her; 2 når noen gjør det her.

## live_chunk_pause

Setter en chunk på pause, eller lar den fortsette, fra starten av verdenens neste tick. En chunk på pause er fortsatt lastet inn, og spillere kan se den, gå i den og endre den. Men entitetene, blokkentitetene, de planlagte tickene og de tilfeldige tickene står stille, som utenfor simuleringsavstanden. Ingenting i den bortsett fra spillere blir dyttet, verken av det som støter borti det eller av eksplosjoner. Det som rir eller sitter i noe, fortsetter eller står stille sammen med det som bærer det, men spillere fortsetter alltid og kan gå av. Ingen mobber dukker opp der, verken naturlig eller som patruljer, phantoms, katter, beleiringer eller vandrende handelsmenn. Mobbene som er der, despawner ikke, men teller fortsatt mot mobbgrensene. Når den fortsetter, har de planlagte tickene og nedkjølingen til hopperne like lang tid igjen som før, også om den ble lagret eller lastet ut imens, og en tick som ble planlagt under pausen, venter hele forsinkelsen sin. Det virker også for en chunk som ikke er lastet inn ennå. En plugin kan ha opptil 65 536 chunker i hver verden på pause, lastet inn eller ikke, og én til gir `budget_exceeded`. En chunk fortsetter når ingen plugin har den på pause. Vern fra `world_guards_set` hindrer ikke en pause. Pauser lagres ikke. De blir værende når et kall fra pluginen feiler og når den lastes på nytt, så la det den nye versjonen kanskje ikke vil ha på pause, fortsette ved `stop`. De slutter når pluginen deaktiveres eller fjernes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 449 | 1.63 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_chunk_pause(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint32_t on);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunk_x` | `i32` | Chunkens X-koordinat. |
| `chunk_z` | `i32` | Chunkens Z-koordinat. |
| `on` | `bool` | `true` for å sette den på pause, `false` for å la den fortsette. |

Returnerer 0 når kallet lykkes.

## live_storage_read

Leser ressurslageret til andre plugins på en posisjon gjennom en side, slik Fabrics Transfer API leser en `Storage<T>`. Bare en blokk der definisjonen har `storage: 1b`, kan nås, og instansen dens svarer på `storage_read`. Gir `not_found` når det ikke er et lager av den typen der, eller når lageret til en tredje plugin ville blitt nådd, `budget_exceeded` når tiden i tikket for andre plugins er brukt opp, slik at blokkens instans ikke ble spurt, og `service_failed` når den ble spurt og feilet eller svarte noe umulig. Pluginens eget lager og vanilla-blokker gir også `not_found`. Finnes fra plugin-API 1.69. En kaller som støtter eldre servere, bør først sjekke at `abi_version()` er minst `0x10045`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 451 | 1.69 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_storage_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | Siden: 0 ned, 1 opp, 2 nord, 3 sør, 4 vest, 5 øst, eller 6 for ingen. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Hva lageret inneholder. |

Resultat: `bytes`. Hver visning siden når, i rekkefølge: lengden som `u32`, lengden på varianten som `u32`, varianten, og mengden og kapasiteten som `i64`, alle i little-endian-format.

## live_storage_move

Legger en ressurs i lageret til andre plugins på en posisjon, eller tar den ut, slik `Storage.insert` og `Storage.extract` i Fabrics Transfer API gjør. Bare en blokk der definisjonen har `storage: 1b`, kan nås, og instansen dens svarer på `storage_move`. Bare samme ressurs med samme komponenter flyttes. Når `simulate` er sann, endres ingenting, og svaret er bare hvor mye som ville blitt flyttet. Gir `bad_argument` for en negativ mengde, en side over 6, en ukjent type eller ressurs, en variant med feil format eller en tom variant for en gjenstand eller væske, `conflict` når det bes om en ekte flytting og en annen plugin beskytter blokken, `not_found` når det ikke finnes et slikt lager, eller når lageret til en tredje plugin ville blitt nådd, `budget_exceeded` når tiden i tikket for andre plugins er brukt opp, slik at ingenting ble flyttet, og `service_failed` når blokkens instans ble spurt og feilet: Den kan ha flyttet ressursen først, og ingen transaksjon angrer det. Etter et kall som tok ut noe, blir ikke de to neste som legger inn noe, avvist på grunn av tiden i tikket, så det kan legges et annet sted eller tilbake. Pluginens eget lager og vanilla-blokker gir `not_found`. Finnes fra plugin-API 1.69. En kaller som støtter eldre servere, bør først sjekke at `abi_version()` er minst `0x10045`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 452 | 1.69 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_storage_move(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint32_t simulate, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | Siden: 0 ned, 1 opp, 2 nord, 3 sør, 4 vest, 5 øst, eller 6 for ingen. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Hva lageret inneholder. |
| `variant` | `bytes` | Ressursvarianten: tom for energi. For en gjenstand eller væske er den kjøretids-ID-en som `u32` i little-endian-format og, hvis den har komponenter, et navnløst binært NBT-compound. |
| `amount` | `i64` | Det meste som skal flyttes: antall gjenstander, droplets av en væske eller energienheter. |
| `take` | `bool` | Om den tas ut, ellers legges den inn. |
| `simulate` | `bool` | Om det bare skal oppgis hvor mye som ville blitt flyttet. |

Resultat: `i64`. Mengden som ble flyttet, eller ville blitt flyttet med `simulate`: antall gjenstander, droplets av en væske eller energienheter.

## live_entity_swing_animation

Svinger armen til en levende figur straks. Følger reglene for `live_entity_swing` med valgt bevegelse og grunnvarighet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 462 | 1.74 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_swing_animation(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t kind, int32_t duration, uint32_t to_self);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En spiller, skapning eller et rustningsstativ. |
| `hand` | `u32` | 0 for hovedhånden, 1 for den andre hånden. |
| `kind` | `u32` | 0 uten bevegelse, 1 for et slag, 2 for et stikk. |
| `duration` | `i32` | Grunnvarighet i tikk, minst null. |
| `to_self` | `bool` | Send også bevegelsen til spilleren som svinger armen. |

Returnerer 0 når kallet lykkes.

## live_entity_get

Leser `fishing_max_distance`, `air_drag`, `default_gravity` og `gravity`, og siden 1.175 også `sitting` og hva en mob holder på med, altså `interested` og feltene etter det. Andre felt, utilgjengelige bevegelsesverdier og `sitting` for noe som ikke kan sitte, gir `unsupported`, ukjente felt og felt som en entitet av den typen ikke har, gir `bad_argument`, og en manglende entitet gir `stale_handle`. Det en mob holder på med, kan også gi `not_found` når chunken dens ikke er helt lastet inn, og `conflict` eller `out_of_region` mens en region behandler den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 465 | 1.78 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_get(uint64_t ctx, uint64_t entity, uint32_t what, double* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten. |
| `what` | [`enum:LiveField`](types.md#livefield) | Hvilket. |

Resultat: `f64`. Tallet, 0 eller 1 for et som er sant eller usant.

## live_entity_hurt_animation

Viser treffanimasjonen med en gang. Mottakere og retning angis som for `entity_hurt_animation`. Entiteten tar ingen skade og blir ikke skjøvet tilbake.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 467 | 1.79 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_hurt_animation(uint64_t ctx, uint64_t entity, float yaw, uint64_t viewer, uint32_t to_self);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Spilleren, moben eller rustningsstativet som skal se ut som om det blir truffet. |
| `yaw` | `f32` | Retningen treffet kommer fra, i grader med klokken fra rett fram. Verdien må være endelig. Bare kameraet til spilleren som treffes, bruker den. |
| `viewer` | [`handle:player`](README.md#handles) | Én mottaker, også spilleren som treffes. Uten mottaker vises treffet for alle som følger entiteten, unntatt spilleren som treffes. Nullhandlet er tillatt. |
| `to_self` | `bool` | Vis treffet også til spilleren som treffes, i tillegg til mottakeren eller spillerne som følger entiteten. Ignoreres for andre entiteter. |

Returnerer 0 når kallet lykkes.

## live_minecart_explode

Sprenger en TNT-gruvevogn med én gang. Gir true hvis den eksploderer. Vognen bestemmer styrken. En vogn med tent lunte skåner skinnene og blokkene under dem. Når `tnt_explodes` er slått av, skjer det ingen eksplosjon, og bare vogner med tent lunte fjernes. Gir `conflict` hvis en beskyttelsesregel avviser det, vognen allerede eksploderer, en annen region eier den i dette tikket, eller vognens egen fart eller styrke ikke er endelig. Gir `not_found` i en chunk som ikke er helt lastet inn.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 470 | 1.83 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_minecart_explode(uint64_t ctx, uint64_t cart, uint64_t igniter, double speed);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | En TNT-gruvevogn. |
| `igniter` | [`handle:entity`](README.md#handles) | Hvem skaden tilskrives, eller 0 for den som tente lunten. Nullhandlet er tillatt. |
| `speed` | `f64` | Farten i blokker per tikk. Mer fart gir en kraftigere eksplosjon, opp til 5. Oppgi -1 for vognens egen vannrette fart. En annen negativ verdi, eller en som ikke er endelig, gir `bad_argument`. |

Returnerer 1 for ja og 0 for nei.

## live_raider

Leser hvilket raid en innlastet angriper deltar i. En ventende endring kan gi `conflict`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 471 | 1.84 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_raider(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En heks, en illager eller en herjer. |

Resultat: [`layout:LiveRaider`](types.md#liveraider). Angriperens verden og deltakelse i raidet.

## live_raider_join

Setter en angriper i den siste bølgen i et raid, slik spillet gjør når det rekrutterer. Den blir aldri leder for bølgen. Gir false hvis raidet allerede regner med den. Gir `not_found` hvis raidet ikke finnes, eller hvis chunken til angriperen eller sentrum av raidet ikke er helt lastet inn. Gir `conflict` hvis en beskyttelsesregel avviser det, et annet raid regner med angriperen, raidet er over, ikke er aktivt eller ikke er det nærmeste innenfor 96 blokker, spillregelen `raids` er slått av, angriperen er i en annen verden, ikke kan rekrutteres eller har vært uten aktivitet i over 2400 tikk, eller en region holder på med den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 472 | 1.84 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_raider_join(uint64_t ctx, uint64_t entity, uint64_t world, int32_t raid);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levende angriper. |
| `world` | [`handle:world`](README.md#handles) | Verdenen som både angriperen og raidet tilhører. |
| `raid` | `i32` | Raidets ID. |

Returnerer 1 for ja og 0 for nei.

## live_raider_leave

Tar en angriper ut av raidet sitt uten at noen får æren for det. Gir false hvis ingen raid regnet med den. Gir `not_found` hvis chunken dens ikke er helt lastet inn, og `conflict` hvis en beskyttelsesregel ved angriperen eller i sentrum av raidet avviser det, eller en region holder på med den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 473 | 1.84 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_raider_leave(uint64_t ctx, uint64_t entity, uint32_t may_rejoin);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levende angriper. |
| `may_rejoin` | `bool` | Om den kan rekrutteres igjen. Med true kan et raid i nærheten ta den tilbake innen et sekund. Gjelder også en angriper utenfor et raid. |

Returnerer 1 for ja og 0 for nei.

## live_player_hook

Finner spillerens fiskekrok i denne verdenen. Gir `not_found` hvis spilleren ikke har snøret ute.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 476 | 1.87 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_player_hook(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Fiskeren. |

Resultat: [`handle:entity`](README.md#handles). Kroken fra dette kastet.

## live_hook_pull

Drar fangsten mot fiskeren uten å sveive inn snøret. Gir false når kroken er tom. Et snøre som er lengre enn største lengde, gir `conflict`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 477 | 1.87 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_hook_pull(uint64_t ctx, uint64_t hook);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | En aktiv krok som fortsatt tilhører fiskeren. Vern eller en utilgjengelig fangst gir `conflict`. En krok som er borte, gir `stale_handle`, og en annen entitet gir `bad_argument`. |

Returnerer 1 for ja og 0 for nei.

## live_hook_retrieve

Sveiver inn kroken og gir slitasjen uten å slite på stanga. Manglende stang gir `conflict`. Et snøre som er lengre enn største lengde, ender uten fangst og gir 0.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 478 | 1.87 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_hook_retrieve(uint64_t ctx, uint64_t hook, uint32_t hand);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | En aktiv krok som fortsatt tilhører fiskeren. Vern eller en utilgjengelig fangst gir `conflict`. En krok som er borte, gir `stale_handle`, og en annen entitet gir `bad_argument`. |
| `hand` | `u32` | Hånden med fiskestanga, 0 for hovedhånden eller 1 for den andre. |

Returnerer antallet. Kostnaden i holdbarhetspoeng.

## live_craft_preview

Forhåndsviser én crafting i oppskriftsrekkefølge uten å endre inventaret. Gir `not_found` hvis det ikke er noe resultat, eller `pending` hvis en tidligere oppskrift venter på svar fra pluginen sin. Ingen tilbakekall utføres. Det er en crafting i rutenettet til en spiller eller i et arbeidsbord, ikke i en crafter.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 481 | 1.92 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_craft_preview(uint64_t ctx, uint64_t world, uint32_t width, uint32_t height, const uint8_t* grid_ptr, size_t grid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen, der oppskrifter for kart finner kartene. |
| `width` | `u32` | Hvor bredt rutenettet er, 1 til 16. |
| `height` | `u32` | Hvor høyt det er, 1 til 16. |
| `grid` | `bytes` | Stablene i det rad for rad, hver med lengden foran som en `u32` i little-endian-format. |

Resultat: `bytes`. Oppskriftens ID i UTF-8, resultatstabelen og én stabel per opprinnelige rute etter crafting. Deretter hvor mange som ikke fikk plass, som en `u32` i little-endian-format, og for hver av dem ruten som en `u32` i little-endian-format og stabelen, i ruterekkefølge. ID-en og hver stabel starter med lengden i byte som en `u32` i little-endian-format. Senere versjoner kan legge til mer på slutten, så ignorer det som følger.

## live_item_info

Leser det standardkomponentene til en gjenstand ikke sier, både for vanilla og plugins: blokken den plasserer, og om den kan ligge i beholdergjenstander. En shulkerboks kan ikke det, og heller ikke en plugin-gjenstand der definisjonen sier det med `can_fit_inside_container`, eller der blokken har en shulkerboks som `template`. `item_crafting_remainder` gir det den etterlater når den brukes i en oppskrift. Gir `bad_argument` for luft, `not_found` for en ukjent eller tilbaketrukket gjenstand og `unsupported` mens serveren ikke er klar.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 485 | 1.101 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_item_info(uint64_t ctx, uint32_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `item` | `u32` | Objektets kjøretids-ID. |

Resultat: `bytes`. En navnløs binær NBT-compound: `block` (Long), `registry_entry`-handlet til blokken den plasserer, borte når den ikke plasserer noen, og `can_fit_inside_container` (Byte, 0 eller 1), om den kan ligge i en shulkerboks eller en bylt. Senere versjoner kan legge til nøkler.

## live_fluid_info

Leser hvordan en væske er: vann, lava eller væsken til en plugin. Med `world` er det slik væsken renner i den verdenen. Lava er raskere og renner lenger der dimensjonen har rask lava, som i Nether, og spillregler avgjør om to kilder med vann eller lava lager en tredje. Med 0 er det som i Overworld med standardreglene. Væsken til en plugin er lik i alle verdener. Gir `bad_argument` for `minecraft:empty`, `not_found` for en ukjent eller utgått væske, `stale_handle` for en verden som ikke er lastet inn, og `unsupported` mens serveren ikke er klar.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 486 | 1.102 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_fluid_info(uint64_t ctx, uint64_t world, uint32_t fluid, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen den renner i, eller 0 for standardverdiene. Nullhandlet er tillatt. |
| `fluid` | `u32` | Væskens kjøretids-ID. |

Resultat: `bytes`. En navnløs binær NBT-sammensetning: `translation_key` (String), nøkkelen klienten oversetter til navnet; `block` og `bucket` (Long), `registry_entry`-handles for blokken og bøtta, utelatt når den ikke har noen; `tick_rate` (Int), antall tick mellom stegene; `spread` (Int), hvor mange blokker den renner på flat mark; `slope_distance` (Int), hvor langt den leter etter en vei ned; `source_conversion` (Byte, 0 eller 1), om to kilder lager en tredje; `physics` (String), `none`, `water` eller `lava`; og `fall_distance` (Float), andelen av et fall som er igjen etter hver bevegelse i den. Senere versjoner kan legge til nøkler og typer `physics`.

## live_sign_editor

Spilleren som har tur til å redigere et innlastet skilt. Serveren sjekker fortsatt teksten som sendes inn. Gir `not_found` hvis ingen redigerer eller skiltet ikke er lastet inn.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 490 | 1.105 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_sign_editor(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verden til skiltet. |
| `x` | `i32` | Blokkens X. |
| `y` | `i32` | Blokkens Y. |
| `z` | `i32` | Blokkens Z. |

Resultat: [`layout:Uuid`](types.md#uuid). UUID-en til den som redigerer.

## live_sign_editor_set

Reserver skiltet for en spiller i nærheten med byggerett, eller frigjør det. Begge sider må kunne redigeres og være uten voks for å reservere det. Vern eller en annen redigering gir `conflict`. Avslag gir `denied`. 0 frigjør skiltet uansett hvem som har det, så sjekk først med `live_sign_editor` at det er spilleren din.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 491 | 1.105 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_sign_editor_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint64_t player);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verden til skiltet. |
| `x` | `i32` | Blokkens X. |
| `y` | `i32` | Blokkens Y. |
| `z` | `i32` | Blokkens Z. |
| `player` | [`handle:player`](README.md#handles) | En pålogget spiller i denne verdenen, eller 0 for å frigjøre skiltet. Nullhandlet er tillatt. |

Returnerer 0 når kallet lykkes.

## live_explode_with_source

Utløser en eksplosjon med en kilde. Andre plugins kan avbryte den, endre styrken eller skåne blokker. Chunken i sentrum må være lastet inn. Gir true hvis det smalt, false hvis ikke, som oftest fordi eksplosjonen ble avbrutt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 496 | 1.118 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_explode_with_source(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, uint64_t source, const uint8_t* damage_ptr, size_t damage_len, uint32_t flags);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Midtpunktet. |
| `power` | `f32` | Styrke fra 0 til 128, 4 for TNT. |
| `fire` | `bool` | Om den etterlater ild. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | Hva den gjør med blokker. |
| `source` | [`handle:entity`](README.md#handles) | Enheten som utløste eksplosjonen. |
| `damage` | `str` | Skadetypens ID, eller ingenting for den en eksplosjon har selv. |
| `flags` | `u32` | Biter fra `LiveExplodeFlag`. Alle andre biter gir `bad_argument`. |

Returnerer 1 for ja og 0 for nei.

## live_score_triggerable

Sjekker om innehaveren kan bruke `/trigger`. Gir false hvis poengsummen mangler eller er låst, eller hvis kriteriet er et annet. Gir `not_found` hvis målet mangler og `bad_argument` hvis navnet på innehaveren er tomt eller for langt til å sendes eller lagres.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 502 | 1.124 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_score_triggerable(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `objective` | `str` | Målets navn. |
| `holder` | `str` | Navnet på en spiller eller en annen innehaver av poengsummen. |

Returnerer 1 for ja og 0 for nei.

## live_score_set_triggerable

Gir true hvis det endret om innehaveren kan bruke `/trigger`. Mangler poengsummen, oppretter opplåsing den med verdien 0, mens låsing ikke gjør noe. Gir `conflict` hvis kriteriet ikke er `trigger`, `not_found` hvis målet mangler og `bad_argument` hvis navnet på innehaveren er tomt eller for langt til å sendes eller lagres.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 503 | 1.124 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_score_set_triggerable(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len, uint32_t triggerable);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `objective` | `str` | Målets navn. |
| `holder` | `str` | Navnet på en spiller eller en annen innehaver av poengsummen. |
| `triggerable` | `bool` | Bruk true for å tillate én bruk av `/trigger` eller false for å låse poengsummen. |

Returnerer 1 for ja og 0 for nei.

## live_player_stack_cooldown

Leser eller endrer spillerens nedkjøling for gruppen som stabelen bruker.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 505 | 1.129 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_player_stack_cooldown(uint64_t ctx, uint64_t player, const uint8_t* stack_ptr, size_t stack_len, int32_t ticks);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `stack` | `bytes` | En stabel som ikke er tom, fra live-instansen. `bad_argument` hvis den er tom eller ugyldig. |
| `ticks` | `i32` | Antall tick fra nå, 0 for å fjerne nedkjølingen eller -1 for å lese den. `bad_argument` hvis slutten er utenfor klokkens område. |

Returnerer antallet. Tickene som gjensto før kallet.

## live_environment

Leser reglene i dimensjonen ved gjeldende tid og vær før biomet endrer dem.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 508 | 1.135 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_environment(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |

Resultat: `bytes`. En NBT-sammensetning med flagg som byte og sannsynligheter som flyttall. `infiniburn` er navnet på en eventuell blokktagg. De to sengereglene angir vilkårene for å sove, sette startsted og ødelegge sengen. Flagg: `dark`, `can_start_raid`, `water_evaporates`, `respawn_anchor_works`, `nether_portal_spawns_piglin`, `fast_lava`, `increased_fire_burnout`, `piglins_zombify`, `snow_golem_melts`, `creaking_active`, `bees_stay_in_hive`, `monsters_burn`, `can_pillager_patrol_spawn`. Sannsynligheter: `surface_slime_spawn_chance`, `turtle_egg_hatch_chance`, `cat_waking_up_gift_chance`. Sengeregler: `bed_rule`, `straw_bed_rule`, hver en sammensetning med tekststrengene `can_sleep`, `can_set_spawn` (`always`, `when_dark`, `never`) og bytene `sleep_now`, `set_spawn_now`, `destroy_on_use`, `destroy_on_leave`. Senere versjoner kan legge til nøkler og vilkår, så hopp over dem du ikke kjenner.

## live_environment_at

Tar med biomet ved blokken. Gir `not_found` uten en fullstendig chunk. Laster ingen chunk.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 509 | 1.135 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_environment_at(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |

Resultat: `bytes`. En sammensetning med de samme nøklene som `live_environment` gir.

## live_entity_sounds

Leser lydene selv om enheten er lydløs. Oppslaget spiller ikke av lyd, endrer ingen tilstand og bruker ingen tilfeldige tall. `ambient` følger gjeldende tilstand og gir den vanlige lyden når valget ellers ville vært tilfeldig.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 521 | 1.143 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_sounds(uint64_t ctx, uint64_t entity, const uint8_t* damage_ptr, size_t damage_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En aktiv enhet. |
| `damage` | `str` | Skadetypen som velger spillerens skadelyd og avgjør om ulvens rustning tar imot skaden. En ukjent type gir `not_found`. |

Resultat: `bytes`. En NBT-sammensetning inneholder alltid `source` (Int, en verdi fra `SoundSource`), `step_from_block` (Byte, 0 eller 1) og lyd-ID-ene `swim`, `splash`, `fast_splash` (String). Valgfrie ID-er av typen String er `small_fall`, `big_fall`, `hurt`, `death`, `step`, `ambient`, `celebrate`, `bucket`. Utilgjengelige eller deaktiverte lyder utelates. Når `step` mangler, betyr 1 at blokken under føttene bestemmer lyden og 0 at det ikke er noen vanlig skrittlyd. Bare mobs har `volume` (Float) og `ambient_interval` (Int, i ticks). En utstillingsdukke har ingen av delene. Ignorer ukjente nøkler som legges til senere.

## live_clip_hits

Går gjennom cellene i samme rekkefølge som `live_clip` med de opprinnelige endepunktene, opptil 4096 blokker per akse. Treffer linjen både en blokk og en væske i samme celle, returneres begge treffene med det nærmeste først. Ved nøyaktig lik avstand kommer blokken først.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 523 | 1.144 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_clip_hits(uint64_t ctx, uint64_t world, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `from` | [`layout:Vec3`](types.md#vec3) | Hvor den begynner. |
| `to` | [`layout:Vec3`](types.md#vec3) | Hvor den slutter. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Hvilken form av hver blokk som teller. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Hvilke væsker som teller. |

Resultat: [`layouts:LiveRayHit`](types.md#liverayhit). Ett `LiveRayHit` per treff. Når væsker er slått av, gjenstår bare blokktreff. Ingen treff eller en linje med lengde null gir en tom liste.

## live_entity_weapon

Leser angrepsstabelen idet live-kallet skjer, med endringer fra tidligere live-kall. Kallet gir `conflict` hvis en annen tråd har ansvaret for enheten.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 530 | 1.148 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_weapon(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En enhet i en hvilken som helst innlastet verden. |

Resultat: `bytes`. Samme sammensetning og størrelsesgrense som for `entity_weapon`. Les med `AttackWeapon.live`.

## live_player_stat_edit

Endrer en statistikk med en gang uten å gi poeng eller nullstille et mål. Tar med ventende endringer i tellingen. Gir `conflict` ved avvik eller en tvetydig nøkkel, `not_found` ved ukjent statistikk og `bad_argument` ved en ugyldig endring eller et resultat utenfor området 0 til 2147483647.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 534 | 1.152 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_player_stat_edit(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len, uint32_t operation, int32_t amount, int32_t expected);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `kind` | `str` | Statistikktypen, for eksempel `minecraft:custom` eller `minecraft:used`. |
| `name` | `str` | Det den teller. |
| `operation` | [`enum:StatisticEdit`](types.md#statisticedit) | Endringen som skal utføres. |
| `amount` | `i32` | Ny tellerverdi eller hvor mye som skal legges til eller trekkes fra. |
| `expected` | `i32` | Forventet tellerverdi eller -1 for å hoppe over sammenligningen. |

Returnerer antallet. Tellerverdien etter endringen.

## live_team

Leser et eksisterende lag på resultattavlen. Et manglende lag gir `not_found`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 542 | 1.156 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_team(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Det nøyaktige lagnavnet. Det kan ikke være tomt. Mer enn 128 byte i UTF-8 gir `budget_exceeded`. |

Resultat: `bytes`. En navnløs NBT-sammensetning på opptil 256 KiB. Den inneholder strengen `name` og heltallene `serial` (positivt) og `count` (antall medlemmer). `title`, `prefix` og `suffix` er tekstkomponenter. Heltallet `color` er fra 0 til 15, eller -1 for ingen farge. `friendly_fire` og `see_friendly_invisibles` er byte med verdien 0 eller 1. Strengene `name_tag_visibility` og `death_message_visibility` er `always`, `never`, `hideForOtherTeams` eller `hideForOwnTeam`, og `collision_rule` er `always`, `never`, `pushOtherTeams` eller `pushOwnTeam`. Senere versjoner kan legge til farger og regler.

## live_team_of

Finner laget til en oppføring på resultattavlen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 543 | 1.156 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_team_of(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `holder` | `str` | Den nøyaktige oppføringen. Den kan ikke være tom. Mer enn 1 024 byte i UTF-8 gir `budget_exceeded`. |

Resultat: `bytes`. Samme øyeblikksbilde som fra `live_team`, eller null byte hvis oppføringen ikke tilhører noe lag.

## live_team_entry

Finner entitetens oppføring på resultattavlen. En utdatert handle gir `stale_handle`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 544 | 1.156 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_team_entry(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, som også kan være en spiller. |

Resultat: `str`. Navnet på spilleren eller UUID-en til en annen entitet som tekst. En del av en enderdrage gir UUID-en til dragen.

## live_team_members

Leser alle medlemmene i spillets rekkefølge. Et manglende lag gir `not_found` og et annet serienummer gir `conflict`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 545 | 1.156 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_team_members(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Det nøyaktige lagnavnet. Det kan ikke være tomt. Mer enn 128 byte i UTF-8 gir `budget_exceeded`. |
| `serial` | `i32` | Det positive serienummeret fra øyeblikksbildet. Det gjelder bare til serveren starter på nytt. |

Resultat: `bytes`. En navnløs NBT-liste med opptil 4 096 strenger og 1 MiB. Større lister gir `budget_exceeded`.

## live_team_edit

Endrer et eksisterende lag med en gang. Utelatte innstillinger beholder verdiene sine. Gir bare true når en verdi endres. Et manglende lag gir `not_found` og et annet serienummer gir `conflict`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 546 | 1.156 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_team_edit(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Det nøyaktige lagnavnet. Det kan ikke være tomt. Mer enn 128 byte i UTF-8 gir `budget_exceeded`. |
| `serial` | `i32` | Det positive serienummeret fra øyeblikksbildet. Det gjelder bare til serveren starter på nytt. |
| `changes` | `bytes` | En navnløs NBT-sammensetning på opptil 256 KiB med minst én innstilling fra `live_team`. Feltene `name`, `serial` og `count` kan bare leses. Ukjente felt eller feil format gir `bad_argument`. |

Returnerer 1 for ja og 0 for nei.

## live_team_move

Sjekker begge lagene og alle oppføringene før noen flyttes, også når lagene er like. Et manglende lag gir `not_found`. Feil serienummer eller lagtilhørighet gir `conflict`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 547 | 1.156 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_team_move(uint64_t ctx, const uint8_t* source_ptr, size_t source_len, int32_t source_serial, const uint8_t* destination_ptr, size_t destination_len, int32_t destination_serial, const uint8_t* entries_ptr, size_t entries_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `source` | `str` | Det nøyaktige navnet på laget oppføringene flyttes fra. En tom streng krever at oppføringene er uten lag. |
| `source_serial` | `i32` | Lagets positive serienummer, eller 0 hvis navnet er tomt. |
| `destination` | `str` | Det nøyaktige navnet på laget oppføringene flyttes til, eller en tom streng for å forlate laget. |
| `destination_serial` | `i32` | Lagets positive serienummer, eller 0 hvis navnet er tomt. |
| `entries` | `bytes` | En navnløs NBT-liste med 1 til 256 forskjellige strenger som ikke er tomme. Hver kan være på opptil 1 024 byte i UTF-8 og listen på opptil 1 MiB. Ugyldige data gir `bad_argument`. Overskrides en grense, gir kallet `budget_exceeded`. Det samme gjelder hvis navnet, innstillingene og medlemmene til laget de flyttes til, ville tatt mer enn 1 MiB til sammen. |

Returnerer antallet. Antall oppføringer som endret lagtilhørighet.

## live_spawner

Leser nåverdiene til en vanlig skapningsgenerator. Gir `not_found` hvis chunken ikke er lastet inn eller det ikke står en slik generator der. Et svar på over 1 MiB gir `budget_exceeded`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 549 | 1.158 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_spawner(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |

Resultat: `bytes`. En navnløs NBT-sammensetning på opptil 1 MiB. De sju tellerne er heltall. Inneholder `SpawnData` og `SpawnPotentials` når de finnes og bytene `player_in_range` og `spawner_blocks_work`. Lesing trekker ingen tilfeldige tall.

## live_cart_spawner

Leser nåverdiene til en gruvevogn med generator. Gir `not_found` hvis det ikke er en innlastet gruvevogn med generator, og `conflict` mens en annen region ticker den. Et svar på over 1 MiB gir `budget_exceeded`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 550 | 1.158 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_cart_spawner(uint64_t ctx, uint64_t cart, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | Gruvevognen med generator. |

Resultat: `bytes`. En navnløs NBT-sammensetning på opptil 1 MiB. De sju tellerne er heltall. Inneholder `SpawnData` og `SpawnPotentials` når de finnes og bytene `player_in_range` og `spawner_blocks_work`. Lesing trekker ingen tilfeldige tall.

## live_spawner_edit

Endrer en vanlig skapningsgenerator. Gir true ved endring. Et avslag lar alle feltene stå urørt. Beskyttede endringer gir `conflict`. `Delay` kan gå ned til -1, `RequiredPlayerRange` kan være negativ, og de andre begynner på 0. Alt annet, eller en minste ventetid over den største, gir `bad_argument`. Mer enn 512 byte gir `budget_exceeded`. Gir `not_found` hvis chunken ikke er lastet inn eller det ikke står en slik generator der.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 551 | 1.158 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_spawner_edit(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |
| `changes` | `bytes` | En navnløs NBT-sammensetning på opptil 512 byte. Oppgi én eller flere av `Delay`, `MinSpawnDelay`, `MaxSpawnDelay`, `SpawnCount`, `MaxNearbyEntities`, `RequiredPlayerRange` og `SpawnRange` som short-verdier. |

Returnerer 1 for ja og 0 for nei.

## live_cart_spawner_edit

Endrer en gruvevogn med generator. Gir true ved endring. Et avslag lar alle feltene stå urørt. Beskyttede endringer gir `conflict`. `Delay` kan gå ned til -1, `RequiredPlayerRange` kan være negativ, og de andre begynner på 0. Alt annet, eller en minste ventetid over den største, gir `bad_argument`. Mer enn 512 byte gir `budget_exceeded`. Gir `not_found` hvis det ikke er en innlastet gruvevogn med generator, og `conflict` mens en annen region ticker den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 552 | 1.158 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_cart_spawner_edit(uint64_t ctx, uint64_t cart, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | Gruvevognen med generator. |
| `changes` | `bytes` | En navnløs NBT-sammensetning på opptil 512 byte. Oppgi én eller flere av `Delay`, `MinSpawnDelay`, `MaxSpawnDelay`, `SpawnCount`, `MaxNearbyEntities`, `RequiredPlayerRange` og `SpawnRange` som short-verdier. |

Returnerer 1 for ja og 0 for nei.

## live_spawner_reset

Nullstiller en vanlig skapningsgenerator nå. Setter ventetiden, trekker neste skapning når det finnes valg og sender hendelse 1. Prøver ikke å skape en skapning. Beskyttede endringer gir `conflict`. Gir `bad_argument` hvis ventetidene eller vektene er for store til å trekke fra. Gir `not_found` hvis chunken ikke er lastet inn eller det ikke står en slik generator der.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 553 | 1.158 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_spawner_reset(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |

Returnerer 0 når kallet lykkes.

## live_cart_spawner_reset

Nullstiller en gruvevogn med generator nå. Setter ventetiden, trekker neste skapning når det finnes valg og sender hendelse 1. Prøver ikke å skape en skapning. Beskyttede endringer gir `conflict`. Gir `bad_argument` hvis ventetidene eller vektene er for store til å trekke fra. Gir `not_found` hvis det ikke er en innlastet gruvevogn med generator, og `conflict` mens en annen region ticker den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 554 | 1.158 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_cart_spawner_reset(uint64_t ctx, uint64_t cart);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | Gruvevognen med generator. |

Returnerer 0 når kallet lykkes.

## live_trial_spawner

Leser begge regelsettene for en prøvegenerator med de gjeldende datapakkene i denne verdenen. Gir `not_found` hvis chunken ikke er lastet inn eller det ikke står en slik generator der. Et svar på over 1 MiB gir `budget_exceeded`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 555 | 1.158 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_trial_spawner(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X-koordinat. |
| `y` | `i32` | Y-koordinat. |
| `z` | `i32` | Z-koordinat. |

Resultat: `bytes`. En navnløs NBT-sammensetning på opptil 1 MiB. Hver modus oppgir gjeldende innstillinger, kilde og eventuell lagret nøkkel. Inneholder også `target_cooldown_length`, `required_player_range` og `can_spawn`. Kilden er `named`, `inline`, `default` eller `missing`. Senere versjoner kan legge til flere.

## live_entity_active_item

Leser gjenstanden som var i bruk ved siste oppdatering i den aktive instansen. Ventende endringer i plasser påvirker ikke avlesningen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 560 | 1.161 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_active_item(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En spiller, en levende mob eller et rustningsstativ. |

Resultat: `bytes`. En navnløs NBT-sammensetning på opptil 1 MiB. Den er tom når ingen gjenstand er i bruk eller det mangler en brukbar stabel. Ellers inneholder den `hand` (Int, 0 for hovedhånden eller 1 for den andre hånden), `item` (Compound), `duration` og `remaining` (Int) og eventuelt `block_delay` (Int, bare for spillere). Tidene er antall tikk med fortegn. `remaining` kan være negativ.

## live_actor_controls

Leser gjeldende styringssignaler og kollisjonsflagg med tillatelsen `live`. Utelater `climbing` når det mangler data. Ber aldri om chunker.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 561 | 1.161 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_actor_controls(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En spiller, en levende mob eller et rustningsstativ. |

Resultat: `bytes`. En navnløs NBT-sammensetning på opptil 1024 byte. `horizontal_collision`, `vertical_collision` og det valgfrie feltet `climbing` er av typen Byte (0 eller 1). Spillere har `input_flags` (Int, 0–127). Mobber og rustningsstativer har `body_yaw`, `sideways`, `upward`, `forward` (Float) og `jumping` (Byte, 0 eller 1).

## live_projectile_state

Leser et prosjektil i live-instansen uten å forårsake treff eller utløse hendelser.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 562 | 1.162 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_projectile_state(uint64_t ctx, uint64_t projectile, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | Det lokale prosjektilet. |

Resultat: [`layout:LiveProjectile`](types.md#liveprojectile). Et øyeblikksbilde av familie, eier, flagg og aktuelle felt.

## live_arrow_edit

Validerer hele endringen før pila oppdateres direkte. Returnerer true ved endring og false ved like verdier. En senere feil i programtillegget gjør ikke om endringen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 563 | 1.162 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_arrow_edit(uint64_t ctx, uint64_t projectile, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | En lokal vanlig pil eller spektralpil. |
| `patch` | [`layout:LiveArrowEdit`](types.md#livearrowedit) | Feltene som skal endres. En kontakt som er satt på pause, gir `conflict`. |

Returnerer 1 for ja og 0 for nei.

## live_projectile_can_hit

Sjekker om prosjektilet kan treffe nå mens det flyr. Eier, kjøretøy, lag, tidligere kontakter og dragedeler tas med. Kallet utløser ingen treff og gir ingen tillatelser. Rekkevidde, beskyttelse og skade vurderes separat.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 564 | 1.162 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_projectile_can_hit(uint64_t ctx, uint64_t projectile, uint64_t target);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | Det lokale prosjektilet. |
| `target` | [`handle:entity`](README.md#handles) | Den aktuelle målentiteten i samme verden. |

Returnerer 1 for ja og 0 for nei.

## live_objective

Leser ett mål på hovedresultattavlen uten å liste poengsummer. Et manglende mål gir `not_found`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 565 | 1.163 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_objective(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `objective` | `str` | Målets navn. |

Resultat: `bytes`. En navnløs NBT-sammensetning med `serial`, `criterion`, `title`, `hearts`, `auto_update`, `read_only`, `slots` og eventuelt `format`. Guiden for live-instansen har typene og grensene. Senere versjoner kan legge til felter, plasser og formater.

## live_objective_edit

Endrer tittelen, visningen, automatisk oppdatering eller tallformatet for et mål. Returnerer true hvis noe ble endret.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 566 | 1.163 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_objective_edit(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `objective` | `str` | Målets navn. |
| `serial` | `i32` | Serienummeret som `live_objective` returnerte etter siste serverstart. Hvis målet er erstattet, får du `conflict`. |
| `changes` | `bytes` | En navnløs NBT-sammensetning med en kombinasjon av `title`, `hearts`, `auto_update`, `format` og `clear_format`. |

Returnerer 1 for ja og 0 for nei.

## live_score

Leser poengsummen for én oppføring. En manglende poengsum blir ikke opprettet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 567 | 1.163 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_score(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `objective` | `str` | Målets navn. |
| `serial` | `i32` | Serienummeret fra `live_objective`. |
| `holder` | `str` | Det nøyaktige navnet på oppføringen. |

Resultat: `bytes`. Null byte hvis poengsummen mangler. Ellers en navnløs NBT-sammensetning med `value`, `locked` og eventuelt `label` og `format`.

## live_score_edit

Endrer en poengsum hvis verdien fortsatt stemmer. Returnerer true ved endring. En annen verdi eller et forsøk på å skrive til en skrivebeskyttet verdi gir `conflict`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 568 | 1.163 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_score_edit(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `objective` | `str` | Målets navn. |
| `serial` | `i32` | Serienummeret fra `live_objective`. |
| `holder` | `str` | Det nøyaktige navnet på oppføringen. |
| `changes` | `bytes` | En navnløs NBT-sammensetning med nåværende verdi i `expected` og en kombinasjon av `value`, `label`, `clear_label`, `format` og `clear_format`. Utelat `expected` og oppgi `value` for å opprette en manglende poengsum. |

Returnerer 1 for ja og 0 for nei.

## live_score_reset

Fjerner én poengsum hvis verdien fortsatt stemmer, også en skrivebeskyttet. Returnerer false hvis poengsummen mangler og gir `conflict` hvis verdien er en annen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 569 | 1.163 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_score_reset(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, int32_t expected);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `objective` | `str` | Målets navn. |
| `serial` | `i32` | Serienummeret fra `live_objective`. |
| `holder` | `str` | Det nøyaktige navnet på oppføringen. |
| `expected` | `i32` | Poengsummen som må stemme. Lås, etikett og tallformat holdes utenfor sammenligningen. |

Returnerer 1 for ja og 0 for nei.

## live_equipment_apply

Bytter utstyret til en mob eller et rustningsstativ i én operasjon. Verden, UUID, type og alle berørte plasser må fortsatt stemme. En endret plass gir `conflict`, og det gjør også en beskyttelsesregel som avviser det eller en region som holder på med entiteten. Gir `stale_handle` hvis entiteten er borte eller ikke er den som er oppgitt, `not_found` i en chunk som ikke er helt lastet inn, og `bad_argument` for en spiller, en entitet som ikke lever, eller en gjenstand plassen ikke tar. Returnerer om noe ble endret.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 570 | 1.165 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_equipment_apply(uint64_t ctx, uint64_t entity, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t kind, const uint8_t* changes_ptr, size_t changes_len, uint32_t quiet);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, ikke en spillers. |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID-en. |
| `kind` | [`handle:registry_entry`](README.md#handles) | Entitetstypen. |
| `changes` | `bytes` | En NBT-liste med 1 til 8 sammensatte tagger på til sammen høyst 1 MiB, både som sendt og i minnet, og med høyst 64 nivåer. Mer enn det gir `budget_exceeded`. Hver har sin egen `slot` (`LiveSlot` som heltall) og de lagrede stablene `before` og `after`. Bruk en tom sammensatt tagg for en tom plass. |
| `quiet` | `bool` | Utelater lydene fra denne endringen. |

Returnerer 1 for ja og 0 for nei.

## live_conversion_state

Leser én type omdanning hos en lokal skapning.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 573 | 1.167 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_conversion_state(uint64_t ctx, uint64_t entity, uint32_t track, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levende skapning fra grunnspillet i en innlastet chunk. |
| `track` | `u32` | 1 vann, 2 puddersnø, 3 kurering av en zombielandsbyboer, 4 zombifisering. |

Resultat: [`layout:LiveConversion`](types.md#liveconversion). Gjeldende tidsmåler, eksponering og flagg.

## live_conversion_edit

Endrer omdanningen hos en lokal skapning med en gang. Returnerer om noe ble endret. Det vanlige tikket avgjør fortsatt om skapningen omdannes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 574 | 1.167 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_conversion_edit(uint64_t ctx, uint64_t entity, uint32_t track, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levende skapning fra grunnspillet i en innlastet chunk. |
| `track` | `u32` | 1 vann, 2 puddersnø, 3 kurering av en zombielandsbyboer, 4 zombifisering. |
| `patch` | [`layout:LiveConversionEdit`](types.md#liveconversionedit) | Én kontrollert endring av denne typen omdanning. |

Returnerer 1 for ja og 0 for nei.

## live_mob_timer

Leser én tidtaker for en lokal skapning.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 575 | 1.167 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_mob_timer(uint64_t ctx, uint64_t entity, uint32_t timer, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levende skapning fra grunnspillet i en innlastet chunk. |
| `timer` | `u32` | 1 levetidsgrense for vex, 2 medgått levetid for endermite, 3 ventetid før en allay kan lage en kopi. |

Resultat: [`layout:LiveMobTimer`](types.md#livemobtimer). Tidtakeren og flaggene til skapningen.

## live_mob_timer_set

Stiller én tidtaker for en lokal skapning. Returnerer om den ble endret.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 576 | 1.167 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_mob_timer_set(uint64_t ctx, uint64_t entity, uint32_t timer, int32_t ticks);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levende skapning fra grunnspillet i en innlastet chunk. |
| `timer` | `u32` | 1 levetidsgrense for vex, 2 medgått levetid for endermite, 3 ventetid før en allay kan lage en kopi. |
| `ticks` | `i32` | Minst null tikk. En endermite tillater opptil 2400. Bruk -1 for å fjerne grensen for en vex eller sette ventetiden til en allay på pause. |

Returnerer 1 for ja og 0 for nei.

## live_creeper_fuse

Leser lunta til en lokal creeper.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 577 | 1.167 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_creeper_fuse(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levende creeper fra grunnspillet i en innlastet chunk. |

Resultat: [`layout:LiveCreeperFuse`](types.md#livecreeperfuse). Luntas tilstand og gjeldende flagg.

## live_creeper_fuse_edit

Endrer lunta til en creeper. Returnerer om noe ble endret. Neste tikk håndterer nedtellingen og en eventuell eksplosjon.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 578 | 1.167 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_creeper_fuse_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levende creeper fra grunnspillet i en innlastet chunk. |
| `patch` | [`layout:LiveCreeperEdit`](types.md#livecreeperedit) | Én samlet, kontrollert endring av lunta. |

Returnerer 1 for ja og 0 for nei.

## live_bee_timers

Leser tidtakerne til en lokal bie.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 579 | 1.167 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_bee_timers(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levende bie fra grunnspillet i en innlastet chunk. |

Resultat: [`layout:LiveBeeTimers`](types.md#livebeetimers). Biens gjeldende tellere og flagg.

## live_bee_timers_edit

Endrer biens tidtakere på stedet. Returnerer om noe ble endret. Når bien får nektar, nullstilles tiden uten nektar.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 580 | 1.167 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_bee_timers_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levende bie fra grunnspillet i en innlastet chunk. |
| `patch` | [`layout:LiveBeeEdit`](types.md#livebeeedit) | Én samlet, kontrollert endring av bien. |

Returnerer 1 for ja og 0 for nei.

## live_explode_at

Utløser en eksplosjon uten en entitet som kilde. Andre plugins kan avbryte den, endre styrken eller skåne blokker. Chunken i sentrum må være lastet inn. Gir true hvis det smalt, selv om eksplosjonen ikke traff noe.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 581 | 1.168 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_explode_at(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, const uint8_t* damage_ptr, size_t damage_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Midtpunktet. |
| `power` | `f32` | Styrke fra 0 til 128, 4 for TNT. |
| `fire` | `bool` | Om den etterlater ild. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | Hva den gjør med blokker. |
| `damage` | `str` | Skadetypens ID, eller ingenting for den en eksplosjon har selv. |

Returnerer 1 for ja og 0 for nei.

## live_storage_slot_move

Legger en ressurs i én enkelt plass eller tank i lageret til andre plugins på en posisjon, eller tar den ut derfra, slik Fabrics `SlottedStorage.getSlot` og håndtererne for gjenstander og væsker i NeoForge og Forge gjør. Plassene telles fra 0 i den rekkefølgen `live_storage_read` lister visningene for samme side. Ellers er alt som for `live_storage_move`, også det den gir. Gir `unsupported` når lageret ikke kan nås plass for plass, og `0` for en plass den ikke har. Med `simulate` gir den også `unsupported` når pluginen til lageret ikke svarer på `storage_slot_move`, også fordi blokken ikke har et lager av den typen på den siden. Det viser `live_storage_read`. En ekte flytting som ikke blir besvart, gir `service_failed`, for den kan ha skjedd. Simuler derfor først.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 585 | 1.170 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_storage_slot_move(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, uint32_t slot, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint32_t simulate, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | Siden: 0 ned, 1 opp, 2 nord, 3 sør, 4 vest, 5 øst, eller 6 for ingen. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Hva lageret inneholder. |
| `slot` | `u32` | Plassen eller tanken, telt fra 0 slik `live_storage_read` lister dem for denne siden. |
| `variant` | `bytes` | Ressursvarianten: tom for energi. For en gjenstand eller væske er den kjøretids-ID-en som `u32` i little-endian-format og, hvis den har komponenter, et navnløst binært NBT-compound. |
| `amount` | `i64` | Det meste som skal flyttes: antall gjenstander, droplets av en væske eller energienheter. |
| `take` | `bool` | Om den tas ut, ellers legges den inn. |
| `simulate` | `bool` | Om det bare skal oppgis hvor mye som ville blitt flyttet. |

Resultat: `i64`. Mengden som ble flyttet, eller ville blitt flyttet med `simulate`: antall gjenstander, droplets av en væske eller energienheter.

## live_player_revoke

Tar et kriterium i et advancement tilbake fra en spiller. Returnerer om spilleren hadde det. Det advancementet ga, blir værende. Returnerer `bad_argument` ved ugyldig ID og `not_found` ved ukjent advancement eller kriterium.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 589 | 1.171 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_player_revoke(uint64_t ctx, uint64_t player, const uint8_t* advancement_ptr, size_t advancement_len, const uint8_t* criterion_ptr, size_t criterion_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `advancement` | `str` | ID-en til advancementet. |
| `criterion` | `str` | Kriteriet, eller ingenting for alle. |

Returnerer 1 for ja og 0 for nei.

## live_scoreboard_names

Lister navn på hovedresultattavlen i spillets rekkefølge. Les alle sidene i ett kall. En ukjent type gir `bad_argument`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 590 | 1.171 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_scoreboard_names(uint64_t ctx, uint32_t kind, uint32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `kind` | `u32` | 1 målene, 2 lagene, 3 oppføringene resultattavlen holder poengsummer for. |
| `offset` | `u32` | Hvor mange navn som skal hoppes over. Begynn på 0 og legg til lengden på hver side. |

Resultat: `bytes`. En navnløs NBT-liste med opptil 4 096 strenger og 1 MiB. Null byte ved slutten.

## live_display_slot

Viser et mål på en visningsplass eller tømmer plassen. Returnerer true hvis plassen ble endret. En ukjent plass gir `bad_argument`, et manglende mål `not_found` og et erstattet mål `conflict`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 591 | 1.171 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_display_slot(uint64_t ctx, const uint8_t* slot_ptr, size_t slot_len, const uint8_t* objective_ptr, size_t objective_len, int32_t serial);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `slot` | `str` | `list`, `sidebar`, `below_name` eller `sidebar.team.` med en lagfarge, for eksempel `sidebar.team.red`. |
| `objective` | `str` | Målets navn, eller en tom streng for å tømme plassen. |
| `serial` | `i32` | Serienummeret fra `live_objective`, eller 0 for et tomt navn. |

Returnerer 1 for ja og 0 for nei.

## live_objective_remove

Fjerner et mål med poengsummene og tar det bort fra alle visningsplasser. Et manglende mål gir `not_found` og et erstattet mål `conflict`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 592 | 1.171 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_objective_remove(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `objective` | `str` | Målets navn. |
| `serial` | `i32` | Serienummeret fra `live_objective`. |

Returnerer 0 når kallet lykkes.

## live_team_page

Leser en side med medlemmene på et lag, også når laget er over grensene til `live_team_members`. Et manglende lag gir `not_found`, og et annet serienummer gir `conflict`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 593 | 1.171 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_team_page(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, uint32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Det nøyaktige lagnavnet. Det kan ikke være tomt. Mer enn 128 byte i UTF-8 gir `budget_exceeded`. |
| `serial` | `i32` | Det positive serienummeret fra øyeblikksbildet. Det gjelder bare til serveren starter på nytt. |
| `offset` | `u32` | Hvor mange navn som skal hoppes over. Begynn på 0 og legg til lengden på hver side. |

Resultat: `bytes`. En navnløs NBT-liste med opptil 4 096 strenger og 1 MiB. Null byte ved slutten.

## live_entry_reset

Fjerner en oppføring fra hovedresultattavlen med alle poengsummene, også skrivebeskyttede. Returnerer true hvis tavlen hadde oppføringen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 594 | 1.171 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entry_reset(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `holder` | `str` | Det nøyaktige navnet på oppføringen. |

Returnerer 1 for ja og 0 for nei.

## live_item_storage_read

Hva en gjenstand fra en annen plugin inneholder, for eksempel en tank eller et batteri man bærer med seg, slik Fabrics `ItemStorage.ITEM` og lignende og gjenstandsegenskapene i NeoForge og Forge leser det. Definisjonen til gjenstanden har `storage: 1b`, og instansen til pluginen svarer på `item_storage_read`. Svaret og feilene er som for `live_storage_read`: `not_found` for vanilla-gjenstander, pluginens egne og dem uten lager av den typen. `bad_argument` for en stabel som ikke er på nøyaktig én.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 595 | 1.172 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_item_storage_read(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `stack` | `bytes` | Stabelen, på én. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Hva lageret inneholder. |

Resultat: `bytes`. Visningene, slik `live_storage_read` gir dem.

## live_item_storage_move

Hva en gjenstand fra en annen plugin blir til når en ressurs legges i eller tas ut. **Kallet endrer ingenting selv**: Det gir hvor mye som ville blitt flyttet, og stabelen slik den er da. Pluginen legger den i stedet for den gamle, eller forkaster den, og da har ingenting skjedd. Derfor finnes det ingen `simulate`. Definisjonen til gjenstanden har `storage: 1b`, og instansen til pluginen svarer på `item_storage_move`. Feiler som `live_storage_move`, men aldri med `conflict`. Gir `not_found` når pluginen ikke svarer noe, og `bad_argument` for en stabel som ikke er på nøyaktig én.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 596 | 1.172 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_item_storage_move(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t kind, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `stack` | `bytes` | Stabelen, på én. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Hva lageret inneholder. |
| `variant` | `bytes` | Ressursvarianten: tom for energi. For en gjenstand eller væske er den kjøretids-ID-en som `u32` i little-endian-format og, hvis den har komponenter, et navnløst binært NBT-compound. |
| `amount` | `i64` | Det meste som skal flyttes: antall gjenstander, droplets av en væske eller energienheter. |
| `take` | `bool` | Om den tas ut, ellers legges den inn. |

Resultat: `bytes`. Mengden som `i64` i little-endian-format, så stabelen slik den er da, ingenting for en tom.

## live_mob_link

Leser hvilken entitet en mob holder seg til. Gir `not_found` når det ikke er noen eller den er borte, og `bad_argument` for en mob som ikke har en slik kobling.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 597 | 1.175 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_mob_link(uint64_t ctx, uint64_t entity, uint32_t link, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levende mob i en innlastet chunk. |
| `link` | [`enum:LiveMobLink`](types.md#livemoblink) | Hvilken kobling. |

Resultat: [`handle:entity`](README.md#handles). Den andre entiteten.

## live_mob_link_set

Endrer hvilken entitet en mob holder seg til. En frosk kan sikte med tungen på en hvilken som helst annen entitet i verdenen sin. En lama forlater karavanen sin og stiller seg bak en annen lama som ingen følger ennå. Følger noen den fra før, eller beskytter en annen plugin en lama som endres, får du `conflict`. En lama som allerede går bak denne, gir `bad_argument`. Trylleformelen til en evoker tar en levende sau, og et hode på en wither tar en levende mob eller spiller. En kobling som bare kan leses, gir `unsupported`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 598 | 1.175 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_mob_link_set(uint64_t ctx, uint64_t entity, uint32_t link, uint64_t other);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levende mob i en innlastet chunk. |
| `link` | [`enum:LiveMobLink`](types.md#livemoblink) | Hvilken kobling. |
| `other` | [`handle:entity`](README.md#handles) | Den andre entiteten, eller 0 for ingen. Nullhandlet er tillatt. |

Returnerer 0 når kallet lykkes.

## live_mob_spot

Leser en blokk en mob husker på. Gir `not_found` når den ikke har noen, og `bad_argument` for en mob som aldri har det.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 599 | 1.175 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_mob_spot(uint64_t ctx, uint64_t entity, uint32_t spot, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levende mob i en innlastet chunk. |
| `spot` | [`enum:LiveMobSpot`](types.md#livemobspot) | Hvilken blokk. |

Resultat: [`layout:BlockPos`](types.md#blockpos). Posisjonen til blokken.

## live_mob_spot_set

Endrer en blokk en mob husker på. En allay begynner å danse til en platespiller som er mindre enn 10 blokker unna. Andre blokker gir `bad_argument`, og en allay uten KI eller i panikk gir `conflict`. Fjerner du platespilleren dens, slutter den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 600 | 1.175 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_mob_spot_set(uint64_t ctx, uint64_t entity, uint32_t spot, const uint8_t* pos_ptr, size_t pos_len, uint32_t present);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En levende mob i en innlastet chunk. |
| `spot` | [`enum:LiveMobSpot`](types.md#livemobspot) | Hvilken blokk. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blokken, i verdenen til moben. |
| `present` | `bool` | True for å bruke `pos`, false for å fjerne den. |

Returnerer 0 når kallet lykkes.

## live_raids

Leser raidene i en verden. Et raid som selv kjører ticken sin akkurat nå, er ikke med.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 601 | 1.175 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_raids(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |

Resultat: [`layouts:LiveRaid`](types.md#liveraid). Raidene.

## live_raid_heroes

Leser hvem som har kjempet i et raid og blir helter hvis spillerne vinner. Gir `not_found` for et raid som `live_raids` ikke gir.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 602 | 1.175 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_raid_heroes(uint64_t ctx, uint64_t world, int32_t raid, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen til raidet. |
| `raid` | `i32` | ID-en til raidet. |

Resultat: [`layouts:Uuid`](types.md#uuid). Spillerne.

## live_raid_set

Endrer omen-nivået til et raid eller hvor mange bølger det har. Gir `not_found` for et raid som `live_raids` ikke gir, `bad_argument` for et tall det ikke kan ha, og `conflict` for et raid som er over, for et omen-nivå under 2 når bonusbølgen har kommet, og når en annen plugin beskytter sentrum.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 603 | 1.175 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_raid_set(uint64_t ctx, uint64_t world, int32_t raid, uint32_t what, int32_t value);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen til raidet. |
| `raid` | `i32` | ID-en til raidet. |
| `what` | [`enum:LiveRaidCount`](types.md#liveraidcount) | Hvilket. |
| `value` | `i32` | Den nye verdien. |

Returnerer 0 når kallet lykkes.

## live_player_mining

Prøver den valgte gjenstanden mot en blokk i spillerens verden. Returnerer `not_found` hvis chunken ikke er ferdig lastet. Starter ikke brytingen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.177 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_player_mining(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `x` | `i32` | Blokkens X-koordinat. |
| `y` | `i32` | Blokkens Y-koordinat. |
| `z` | `i32` | Blokkens Z-koordinat. |

Resultat: [`layout:MiningPreview`](types.md#miningpreview). Verktøyreglene og brytehastighetene med spillerens nåværende attributter og effekter.

## live_station_preview

Prøver de oppgitte stablene mot gjeldende oppskrifter uten å åpne en meny, endre gjenstander, gi erfaring eller kalle en plugin. Hvis ingen oppskrift passer, får du en tom liste. En oppskrift kan passe uten å gi noen gjenstand, for eksempel når du bruker samme rustningsdekor to ganger. Forespørselen og svaret kan være på høyst 1 MiB hver. Grensen er 256 treff. Hvis forhåndsvisningen overskrider en av grensene, får du `budget_exceeded` og ingen del av listen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.177 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_station_preview(uint64_t ctx, uint64_t world, uint32_t station, const uint8_t* inputs_ptr, size_t inputs_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | En innlastet verden. |
| `station` | [`enum:RecipeStation`](types.md#recipestation) | Arbeidsstasjonen som skal prøves. |
| `inputs` | `bytes` | Send én stabel i Live-format for tilberedning eller steinkutting. Ved brygging sender du først flasken og så ingrediensen. For smiing sender du smimal, grunngjenstand og tilleggsvare i den rekkefølgen. Bare stablene med smimaler og tilleggsvarer kan være tomme. Skriv lengden i byte foran hver stabel som en `u32` med den minst signifikante byten først. |

Resultat: `bytes`. Først kommer antall treff. For hvert treff følger oppskriftens ID i UTF-8, en sammensatt NBT-tagg uten navn og resultatstabelen i Live-format (tom hvis oppskriften ikke gir noen gjenstand). Hvert felt innledes med lengden i byte. Alle lengder og antall treff er `u32` med den minst signifikante byten først. Taggen inneholder `type`, den oppgitte ingrediensen `ingredient` eller de av smifeltene `template`, `base` og `addition` som finnes, og `result` eller `pattern`. Bryggeoppskrifter bruker `input`, `reagent` og `output` i stedet for feltene for smiing eller tilberedning. Ved tilberedning får du også `cookingtime` i spillticks og `experience` som flyttall. Se bort fra eventuelle felt etter listen.

## live_entity_recovery

Leser straks prosjektilene som sitter i kroppen, og beskyttelsen mot gjentatte treff.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 623 | 1.177 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_recovery(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En innlastet spiller, en innlastet mobb eller et innlastet rustningsstativ. |

Resultat: [`layout:LivingRecovery`](types.md#livingrecovery). Gjeldende antall, nedtellinger og skadeterskel.

## live_entity_recovery_edit

Oppdaterer restitusjonen straks uten å treffe, forgifte eller opprette et prosjektil. Returnerer true hvis noe ble endret.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 624 | 1.177 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_entity_recovery_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | En innlastet spiller, en innlastet mobb eller et innlastet rustningsstativ. |
| `patch` | [`layout:RecoveryPatch`](types.md#recoverypatch) | Feltene som skal endres. |

Returnerer 1 for ja og 0 for nei.

## live_hook_state

Leser en fiskekrok i live-instansen, med live-endringene som er gjort før. Trekker ingen tilfeldige tall og ser ikke på noen blokk.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 627 | 1.177 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_hook_state(uint64_t ctx, uint64_t hook, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | En lokal fiskekrok. En som er borte, gir `stale_handle`, en som en annen region behandler, gir `out_of_region`, og en annen entitet gir `bad_argument`. |

Resultat: [`layout:FishingHook`](types.md#fishinghook). Kroken slik den er nå.

## live_hook_timer_set

Endrer nedtellingen til en krok som flyter, hvis det fortsatt er den pluginen leste. Returnerer false hvis den allerede har så mange tick. Krokens egne tick fortsetter derfra. Kallet trekker ingen tilfeldige tall og sender ikke noe varsel om forløpet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 628 | 1.177 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_hook_timer_set(uint64_t ctx, uint64_t hook, uint32_t timer, int32_t expected, int32_t ticks);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Det nåværende kastet til en fisker som fortsatt kan fiske med det, i en innlastet chunk. Et kast som er borte eller ikke lenger er fiskerens, gir `stale_handle`, et som en annen region behandler, gir `out_of_region`, en chunk som ikke er innlastet, gir `not_found`, og en annen entitet gir `bad_argument`. Vern, manglende stang, et snøre som er lengre enn største lengde, eller en krok midt i ticken sin gir `conflict`. |
| `timer` | [`enum:FishingHookTimer`](types.md#fishinghooktimer) | Nedtellingen som går. `none` gir `bad_argument`. |
| `expected` | `i32` | Antall tick den har igjen. Hvis en annen nedtelling går eller den har et annet antall igjen, gir kallet `conflict`. |
| `ticks` | `i32` | Antall tick den skal ha igjen: minst 1 for `wait`, 1 til 80 for `approach` og 1 til `expected` for `bite`. |

Returnerer 1 for ja og 0 for nei.

## live_hook_restart

Avslutter nedtellingen til en krok som flyter, sammen med en tilnærming eller et bitt, og trekker en ny ventetid fra kastets område med krokens egne tilfeldige tall, minus stangas `lure` hvis det teller. Blir resultatet null eller mindre, går ingen nedtelling, og krokens neste tick i vannet trekker på nytt. Det varsles ikke om et tapt bitt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 629 | 1.177 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_hook_restart(uint64_t ctx, uint64_t hook, uint32_t timer, int32_t expected);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Det nåværende kastet, med de samme reglene som for `live_hook_timer_set`. |
| `timer` | [`enum:FishingHookTimer`](types.md#fishinghooktimer) | Nedtellingen som går, eller `none`. |
| `expected` | `i32` | Antall tick den har igjen, 0 for `none`. Hvis det er endret, gir kallet `conflict`. |

Returnerer 0 når kallet lykkes.

## live_hook_edit

Velger hva et kast trekker senere ventetider og tilnærminger fra, så lenge snøret er ute. Sjekker hele endringen før noe endres. Returnerer false hvis ingenting endres. Nedtellingen som er i gang, fortsetter, og kallet trekker ingen tilfeldige tall.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 630 | 1.177 | live | `live` | `live` | versjonsuavhengig |

```c
int32_t calcite_v1_live_hook_edit(uint64_t ctx, uint64_t hook, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Det nåværende kastet, med de samme reglene som for `live_hook_timer_set`. Kroken kan også være i lufta eller ha festet seg i en entitet. |
| `patch` | [`layout:LiveHookEdit`](types.md#livehookedit) | Innstillingene som skal endres. Verdier utenfor grensene gir `bad_argument`. |

Returnerer 1 for ja og 0 for nei.
