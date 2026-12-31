---
title: Blokker og chunker
description: Les og sett blokker én om gangen eller mange samtidig, endre blokkentiteter som kister, og knus blokker slik en spiller gjør.
---

# Blokker og chunker

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Blokktilstander enkeltvis eller i hele områder og chunkseksjoner, samt NBT for blokkentiteter.

## block_get

Blokktilstanden på en posisjon slik verdenen er under kallet. I `sense` for `mob_ai` er det før noen entiteter flytter seg i denne ticken. I `act` er det når moben får sin tur, med endringene fra tidligere turer. I `goal` er det på det aktuelle tidspunktet i mobens tur, og i `combat` er det i trefføyeblikket. Endringer fra `block_set` og `blocks_write` trer først i kraft når steget som utførte kallet, er over. Over og under verdenen får du `minecraft:void_air` som i vanilla. En annen verden eller en posisjon utenfor den kallende regionen gir `out_of_region`. En chunk som ikke er ferdig lastet, gir `not_found`. Kall fra en tilgangsleverandør gir `wrong_phase`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 58 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i denne regionen. |

Resultat: `u32`. Blokktilstandens kjøretids-ID.

## block_set

Setter blokktilstanden på en posisjon slik vanillas `setBlock` gjør med `flags`, når steget som utførte kallet, er over. Bare vellykkede kall endrer blokker. Feil eller tidsavbrudd forkaster endringene. Hvert steg utfører endringene i kallrekkefølge, så verken kallet selv eller senere håndterere i samme steg kan lese dem ennå. En annen verden eller en posisjon utenfor den kallende regionen gir `out_of_region`. Posisjoner over eller under verdenen, ugyldige tilstander og ukjente flagg gir `bad_argument`. En chunk som ikke er ferdig lastet, gir `not_found`. Mer enn 32 768 blokker i ett kall, inkludert tjenestekallene, eller 262 144 i omfanget `server`, gir `budget_exceeded`. Kall fra `mob_ai`, `combat`, `block_rules` eller en tilgangsleverandør gir `wrong_phase`. Der en annen plugins boks avviser endringen (`world_guards_set`), blir blokken stående.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 59 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_set(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i denne regionen. |
| `state` | `u32` | Blokktilstandens kjøretids-ID. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Hvordan endringen skal utføres. |

Returnerer 0 når kallet lykkes.

## blocks_read

Leser alle blokktilstandene i et område med ett kall, slik `block_get` leser hver blokk. Området kan inneholde opptil 4 096 blokker, for eksempel en kube på 16 × 16 × 16. Et større område eller en akse med omvendt rekkefølge gir `bad_argument`. En annen verden eller en chunk utenfor den kallende regionen gir `out_of_region`. Hvis en chunk ikke er ferdig lastet, får du `not_found` og ingen blokker leses. Kall fra en tilgangsleverandør gir `wrong_phase`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 60 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_blocks_read(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Området i denne regionen. |

Resultat: `bytes`. Én `u32` i little-endian-format per blokktilstand, ordnet etter Y, deretter Z og så X.

## blocks_write

Setter alle blokktilstandene i et område med ett kall, slik `block_set` setter hver blokk, i rekkefølgen Y, Z, X. Grensen er 4 096 blokker, som for `blocks_read`. Større områder, akser i omvendt rekkefølge eller tilstander som ikke bruker 4 byte per blokk, gir `bad_argument`. Avviser `block_set` én blokk, avvises hele området og ingen blokker endres.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 61 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_blocks_write(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, const uint8_t* states_ptr, size_t states_len, uint32_t flags);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Området i denne regionen. |
| `states` | `bytes` | Én `u32` i little-endian-format per blokktilstand, ordnet etter Y, deretter Z og så X. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Hvordan endringene skal utføres. |

Returnerer 0 når kallet lykkes.

## block_entity_nbt_read

Blokkentitetens NBT slik `/data get block` viser den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 62 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_entity_nbt_read(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i denne regionen. |

Resultat: `bytes`. NBT-compounden.

## block_entity_nbt_merge

Fletter NBT inn i en blokkentitet slik `/data merge block` gjør, og synkroniserer den med klientene. Uten `console` får du `denied` for kommandoblokker, lesepulter, skilt, hengende skilt, spawnere og trial spawnere, siden bare operatører kan sette dataene deres i vanilla. Gir `budget_exceeded` over 1 MiB.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 63 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_entity_nbt_merge(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i denne regionen. |
| `nbt` | `bytes` | NBT-compounden som skal flettes inn. |

Returnerer 0 når kallet lykkes.

## chunk_section_read

Blokktilstander og biomer i en hel chunkseksjon.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 64 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_chunk_section_read(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunk_x` | `i32` | Chunkens X-koordinat i denne regionen. |
| `section_y` | `i32` | Seksjonens Y-indeks. |
| `chunk_z` | `i32` | Chunkens Z-koordinat i denne regionen. |

Resultat: [`layout:ChunkSection`](types.md#chunksection). Seksjonen.

## chunk_section_write

Erstatter blokktilstandene og biomene i en hel chunkseksjon, beregner lyset på nytt og sender seksjonen til klientene igjen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 65 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_chunk_section_write(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, const uint8_t* section_ptr, size_t section_len, uint32_t flags);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunk_x` | `i32` | Chunkens X-koordinat i denne regionen. |
| `section_y` | `i32` | Seksjonens Y-indeks. |
| `chunk_z` | `i32` | Chunkens Z-koordinat i denne regionen. |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | Det nye innholdet. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Hvordan endringen skal utføres. |

Returnerer 0 når kallet lykkes.

## chunk_at

Chunken på de angitte chunkkoordinatene, for chunkdata og oppgaver knyttet til chunken.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 66 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_chunk_at(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunk_x` | `i32` | Chunkens X-koordinat i denne regionen. |
| `chunk_z` | `i32` | Chunkens Z-koordinat i denne regionen. |

Resultat: [`handle:chunk`](README.md#handles). Chunken.

## chunk_nbt_read

Chunkens ukomprimerte Anvil-NBT i filformat, i en midlertidig buffer.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 67 | 1.0 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_chunk_nbt_read(uint64_t ctx, uint64_t chunk, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | Chunken i denne regionen. |

Resultat: [`handle:scratch`](README.md#handles). Bufferen med NBT-compounden.

## container_set_loot_table

Angir loot table og seed for en innlastet blokkbeholder i regionen, uten å trekke loot ennå. Når kallet lykkes, erstattes lagrede items som en endring av blokkentitetens data i samme rekkefølge som blokkene skrives. Loot trekkes som vanlig ved første tilgang. Samme kall kan først plassere beholderen med block_set.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 165 | 1.0 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_container_set_loot_table(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* table_ptr, size_t table_len, int64_t seed);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen denne regionen tilhører. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen til blokkbeholderen med loot. |
| `table` | `str` | Ressurs-ID for en loot table. Utelatt navnerom betyr minecraft. |
| `seed` | `i64` | Seed, eller null for å bruke den vanlige tilfeldighetskilden. |

Returnerer 0 når kallet lykkes.

## try_break_as_player

Legger én blokk i kø til en senere tick. Abonner først på `player_mined` og `player_break_result`. Den siste blokken spilleren selv utvant i survival, gir adgang til å sende forespørsler i opptil 200 tick. Før blokken utvinnes, kontrollerer serveren spilleren, verdenen, regionen, rekkevidden, blokken og verktøyet på nytt. En avvist forespørsel kan ikke ødelegge blokken. Med `mine_from_origin` godtas også mål utenfor vanlig rekkevidde inntil 16 blokker fra den opprinnelige blokken målt i tre dimensjoner, eller så langt servereieren har satt for pluginen. Flere brudd flytter ikke sentrum eller forlenger fristen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 205 | 1.2 | region, server, live | `mine_as_player` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_try_break_as_player(uint64_t ctx, uint64_t player, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t expected, int64_t origin, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren som utvant den opprinnelige blokken. |
| `world` | [`handle:world`](README.md#handles) | Verdenen spilleren er i. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Målposisjonen i denne regionen. |
| `expected` | `u32` | Den nøyaktige blokktilstanden som forventes på målposisjonen ved kjøring. |
| `origin` | `i64` | Den opprinnelige operasjonen fra en `player_mined`-hendelse utløst direkte av spilleren. |

Resultat: `i64`. Et forespørselsnummer som gjelder for denne pluginen. Bare `player_break_result` bekrefter om blokken ble utvunnet.

## terrain_block_get

Leser en blokk i en ferdig chunk i en publisert verden, også utenfor regionen til kallet. Returnerer `pending` hvis chunken ikke er ferdig. Laster ikke terreng. X og Z må være innenfor verdensgrensene, og Y innenfor byggehøyden.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 224 | 1.5 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_terrain_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Målverdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blokkposisjonen. |

Resultat: `u32`. Blokktilstandens ID ved kjøring.

## blocks_transform

Speilvender et område med blokktilstander og roterer det deretter. Posisjoner og tilstander følger reglene for plassering av strukturer i vanilla, som ikke har noe opp ned. Når den snus, bytter en tilstand topp og bunn, gulv og tak, og opp og ned der blokken har begge, og andre forblir som de er. Blokkene til en plugin roteres slik definisjonene deres sier, eller blir som de er. Ingen blokker leses eller skrives. Bufferen inneholder verken data om blokkentiteter eller entiteter. Gir `wrong_phase` hvis regionens aktive register er utilgjengelig og `bad_argument` ved ugyldig område, bufferlengde, tilstands-ID, speilvending eller rotasjon.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 239 | 1.6 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_blocks_transform(uint64_t ctx, const uint8_t* box_ptr, size_t box_len, const uint8_t* states_ptr, size_t states_len, uint32_t mirror, uint32_t rotation, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Bare målene teller, med begge endepunktene inkludert. Grensen er 4 096 blokker. |
| `states` | `bytes` | Bytene fra `blocks_read`, én `u32` i little-endian-format per blokk i rekkefølgen Y, Z, X. |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | Speilvendingen som utføres først. |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | Rotasjonen etter speilvendingen. |

Resultat: `bytes`. Samme format for `blocks_write`, fra det nye hjørnet med lavest koordinater. En kvart omdreining bytter lengdene langs X og Z. Lengden i Y er uendret.

## break_blocks_as_player

Legg 1 til 1024 ulike blokker i kø i angitt rekkefølge etter at spilleren selv har utvunnet en blokk i survival. Abonner på `player_mined`. Serveren sjekker hele listen før den godtas, og kontrollerer hver blokk på nytt underveis. Hvis en overordnet blokk mislykkes, blokkeres alle som avhenger av den. Les `break_batch_result` i stedet for å vente på `player_break_result`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 244 | 1.6 | region, server, live | `mine_as_player` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_break_blocks_as_player(uint64_t ctx, uint64_t player, uint64_t world, int64_t origin, const uint8_t* targets_ptr, size_t targets_len, int32_t reserve, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren som utvant den opprinnelige blokken. |
| `world` | [`handle:world`](README.md#handles) | Verdenen spilleren er i. |
| `origin` | `i64` | Den opprinnelige operasjonen fra en `player_mined`-hendelse utløst direkte av spilleren. |
| `targets` | `bytes` | Fortløpende poster på 20 byte i little-endian-format med `x:i32`, `y:i32`, `z:i32`, `expected:u32` (nøyaktig tilstand ved kjøring) og `parent:u32`. Bruk null for en uavhengig blokk eller indeksen, regnet fra én, til en tidligere blokk som deler en flate, kant eller et hjørne. |
| `reserve` | `i32` | Minste gjenværende holdbarhet for verktøyet. Null gir vanlig slitasje. Negative verdier er ugyldige. |

Resultat: `i64`. En ID for denne plugininstansen. En plass i køen bekrefter ikke at blokken er utvunnet.

## break_batch_result

Fra neste tick kan du lese opptil 64 ferdige resultater i rekkefølge. Gå fram like mange plasser som du fikk resultater, til du når det totale antallet `count`. ID-en er gyldig i 200 tick etter at serien er ferdig. Ukjente eller utløpte ID-er, ID-er fra en annen instans og ID-er fra før en ny innlasting gir `not_found`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 245 | 1.6 | region, global, server, live | `mine_as_player` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_break_batch_result(uint64_t ctx, int64_t ticket, int32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `ticket` | `i64` | ID-en fra `break_blocks_as_player`. |
| `offset` | `i32` | Startindeks regnet fra null. Negative verdier eller verdier over `count` gir `bad_argument`. Siden er tom ved eller forbi slutten av de ferdige resultatene. |

Resultat: `bytes`. En navnløs NBT-compound med `origin:Long`, `count:Int`, `offset:Int` og `results:List<Compound>`. Hver post har `pos:IntArray`, `op:Long` og `reason:String`. I tillegg til årsakene fra `player_break_result` brukes `blocked` når en overordnet blokk mislyktes, og `tool_reserve` for å bevare minste holdbarhet.

## block_decay_leaves

Ber om en naturlig tick for løv med persistent=false og avstand 7. Samme sjekker, budsjett og rekkefølge som `block_set`. En vellykket forespørsel legges i kø. Endret tilstand, andre blokker, støttet eller permanent løv og beskyttede posisjoner hoppes over ved utføring. Vanlige tick-regler gjelder, og items droppes som vanlig.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 277 | 1.19 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_decay_leaves(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i denne regionen. |
| `state` | `u32` | Blokktilstandens kjøretids-ID. |

Returnerer 0 når kallet lykkes.

## block_info

Hvordan en blokktilstand er, enten den er vanillas eller en plugins: blokken, hardheten, lyset, væsken, hvordan den brenner og mer. Kallet trenger ingen verden, og svaret for en tilstand er det samme så lenge serveren kjører. Gir `bad_argument` for et tall som ikke er en tilstand, og `wrong_phase` ved innlasting, før alle egendefinerte blokker er på plass, og i et lagringskall eller i `init` eller `shutdown` hos en leverandør for verdensgenerering.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 435 | 1.39 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_info(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `state` | `u32` | Blokktilstandens kjøretids-ID. |

Resultat: [`layout:BlockInfo`](types.md#blockinfo). Hvordan den er.

## block_shape

Boksene som utgjør formen til en blokktilstand, uten tanke på noen entitet og før den forskyves etter plasseringen. I verdenen kan den være annerledes: blomster, bambus, spiss dryppstein og noen få andre står litt ute av midten, stillaser og puddersnø avhenger av hvem som spør, og en åpen shulkerboks og et stempel i bevegelse av blokkentiteten. Gir `bad_argument` for et tall som ikke er en tilstand eller en `BlockShapeKind`, og `wrong_phase` der `block_info` gjør det.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 436 | 1.39 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_shape(uint64_t ctx, uint32_t state, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `state` | `u32` | Blokktilstandens kjøretids-ID. |
| `kind` | [`enum:BlockShapeKind`](types.md#blockshapekind) | Hvilken form. |

Resultat: `bytes`. 48 byte per boks: X, Y og Z for det minste hjørnet og så for det største, som `f64` i little-endian-format, i blokker fra blokkens minste hjørne. Ingenting for en tom form. En boks kan gå utenfor blokken, slik kollisjonen til et gjerde gjør.

## block_fluid_current

Beregner hvilken vei væsken i en tilstand strømmer på et sted, ut fra de utførte blokkene i de fire nabosøylene. En blokk satt tidligere i samme kall teller ikke. Resultatet er en retning og sier ingenting om hvor hardt væsken skyver. Gir `bad_argument` for ugyldig tilstand eller høyde, `out_of_region` over en regiongrense, `not_found` hvis en nabochunk ikke er lastet eller er i ferd med å lastes ut, og `wrong_phase` i kallet til en leverandør eller i en tillatelsessjekk.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 497 | 1.119 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_fluid_current(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Midtblokken og de fire naboene må ligge i innlastede chunker i denne regionen. |
| `state` | `u32` | Tilstands-ID-en som skal prøves i midten. |

Resultat: [`layout:Vec3`](types.md#vec3). En enhetsvektor eller null for en tørr blokk eller stillestående væske.

## block_poi

Interessepunktet for denne blokktilstanden. Kallet er tilgjengelig på samme vilkår som `block_info` og leser ingen chunk. Det gir `not_found` for en gyldig tilstand uten interessepunkt, `bad_argument` for en ugyldig tilstand og `wrong_phase` under innlasting eller når registrene mangler.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 498 | 1.120 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_poi(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `state` | `u32` | Blokktilstandens kjøretids-ID. |

Resultat: `bytes`. En navnløs NBT-sammensetning med `type` (streng med navnerom), `max_tickets` (Int, kapasiteten til typen) og `valid_range` (Int, hvor nær en mob må komme i blokker). Senere versjoner kan legge til nøkler, og typer du ikke kjenner.

## chunk_structure_starts

Kopierer de indekserte strukturstartene som hører til en fullt innlastet chunk, i lagret rekkefølge. Hopper over starter uten avgrensningsbokser for delene, følger ingen referanser og laster ingen chunker. Gir `not_found` hvis chunken ikke lenger er fullt innlastet og `budget_exceeded` over 65536 byte, uten delresultater.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 516 | 1.141 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_chunk_structure_starts(uint64_t ctx, uint64_t chunk, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | En chunk i denne regionen fra `chunk_at` eller den gjeldende `chunk_load`-hendelsen. |

Resultat: `bytes`. Chunkens X og Z som `i32` i little-endian, deretter starter fram til slutten. Hver start og hver del begynner med lengden på nyttelasten som `u32`, uten å regne med selve lengdefeltet. En start inneholder lengden på ID-en i UTF-8 som `u32`, antall referanser som `i32`, antall deler som `u32`, ID-en og delene i lagret rekkefølge. Hver del inneholder lengden på typen i UTF-8 som `u32`, en `BlockBox` der yttergrensene er med, og typen, som er tom hvis den er ukjent. Hopp over eventuelle gjenværende byte på slutten av hver post.

## block_conditions

Leser en helt innlastet chunk uten å laste inn eller generere terreng. Gir `bad_argument` utenfor byggehøyden, `not_found` når blokk-, biom- eller klimadata mangler, `out_of_region` utenfor regionen som kaller, og `conflict` når serverkallet ser en ventende blokkendring. En tilgangssjekk eller et `mob_ai`-kall får `wrong_phase`. Kall uten tilgang til verdener får `unsupported`. Et ugyldig verdenshandle gir `stale_handle`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 522 | 1.144 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_conditions(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen som skal leses. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blokkens posisjon i denne verdenen. |

Resultat: [`layout:BlockConditions`](types.md#blockconditions). Forholdene ved denne blokken.

## block_traits

Det `block_info` utelater om en blokktilstand: lydene, hva annet sidene holder oppe, og hva blokken ber et stempel om. Leser ingen verden. Lydene kommer fra pakkene som ble lastet inn da serveren startet. Gir `bad_argument` for et tall som ikke er en tilstand, og `wrong_phase` der `block_info` gjør det, eller før datapakkene er lest. Støtten på en side gjelder bare formen. Plasseringsregler som `unstable_bottom_center` gjelder fortsatt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 604 | 1.176 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_traits(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `state` | `u32` | Blokktilstandens kjøretids-ID. |

Resultat: `bytes`. Et NBT-compound uten navn. `push` er det blokken ber et stempel om: `push_pull`, `push`, `popped`, `immoveable` eller `ignore_entity`. `BlockInfo.push` er det et stempel så gjør. `occludes` (Byte) er 1 hvis den kan skjule sidene på blokkene ved siden av. `center` og `rigid` (Int) har en bit for hver side som holder oppe en lykt eller en skinne, nummerert som i `BlockInfo.sturdy`. `sounds` er lydsettet, skrevet som i en datapakke. `sound_set` er nøkkelen til settet og er utelatt for spillets stille sett. Senere versjoner kan legge til nøkler og reaksjoner du ikke kjenner.

## block_shape_at

Boksene i formen til en tilstand slik de er på en posisjon, uten tanke på noen entitet. Blomster og bambus står ute av midten, en shulkerboks er like åpen som den som står der, og et stempel i bevegelse er der blokkentiteten har det. Alle tilstander kan prøves, uansett hva som står der. Laster aldri inn en chunk. Gir `bad_argument` for en tilstand, en type eller en høyde som ikke finnes, `not_found` når chunken ikke er helt innlastet eller er på vei ut, `out_of_region` utenfor regionen som kaller, og `wrong_phase` i en tilgangssjekk eller et `mob_ai`-kall.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 605 | 1.176 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_shape_at(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i den verdenen. |
| `state` | `u32` | Blokktilstandens kjøretids-ID, for eksempel den fra `block_get`. |
| `kind` | [`enum:BlockShapeKind`](types.md#blockshapekind) | Hvilken form. |

Resultat: `bytes`. Bokser slik `block_shape` gir dem, i blokker fra blokkens minste hjørne. Ingenting for en tom form.

## block_ray

Hva en linje treffer av blokken på en posisjon, uansett hvor den ellers går. Blokker imellom stopper den ikke. Treffer den både blokken og væsken i den, får du begge, den nærmeste først og blokken først ved lik avstand. Laster aldri inn en chunk. Gir `bad_argument` for et punkt eller en høyde utenfor verdenen, `conflict` når en blokkendring fra dette serverkallet fortsatt venter der, og ellers det samme som `block_shape_at`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 606 | 1.176 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_ray(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Den ene blokken som testes. |
| `from` | [`layout:Vec3`](types.md#vec3) | Hvor linjen starter. |
| `to` | [`layout:Vec3`](types.md#vec3) | Hvor den slutter. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Hvilken av blokkens former som teller. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Hvilke væsker som teller. |

Resultat: [`layouts:LiveRayHit`](types.md#liverayhit). Én `LiveRayHit` per treff. En bom eller en linje uten lengde gir en tom liste.

## block_signals

Redstone-signalene på en posisjon. Redstonepulver peker dit blokkene rundt lar det, så alle chunker innen 3 blokker må være helt innlastet, ikke på vei ut og, i et regionkall, høre til regionen. Ellers får du `not_found` eller `out_of_region`, aldri en gjetning. Ventende endringer fra samme kall teller ikke ennå. Gir `conflict` hvis `block_rules` i en plugin bestemmer styrken til denne blokken eller en som er opptil 2 blokker unna, `unsupported` for en blokk med et signal serveren ikke kjenner, `bad_argument` for en høyde utenfor verdenen og `wrong_phase` i en tilgangssjekk eller et `mob_ai`-kall.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 607 | 1.176 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_signals(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i den verdenen. |

Resultat: [`layout:BlockSignals`](types.md#blocksignals). Signalene på de seks sidene.

## block_check

Om en blokktilstand kunne blitt stående på en posisjon, og om den ville kvalt noen der. Plasserer ingenting. Alle chunker innen 1 blokk må være helt innlastet og, i et regionkall, høre til regionen. Ventende endringer fra samme kall teller ikke ennå. Gir `unsupported` for en blokk med en regel serveren ikke kjenner, og ellers det samme som `block_shape_at`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 608 | 1.176 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_check(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i den verdenen. |
| `state` | `u32` | Kjøretids-ID-en til blokktilstanden som prøves. |

Resultat: `u32`. Bitene i `BlockCheck`.

## block_look

Biomet, lyset, redstone-signalene og klimaet til en blokk, og om en tilstand kunne stått der. Det er slik verdenen er mens kallet kjører, så det kallet selv gjorde med blokker er ikke med. Gir det `block_get` gir når den ikke kan lese blokken, og det gjelder over og under verdenen også.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1582 | 1.900 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i denne regionen. |
| `state` | `u32` | Tilstanden `stands` handler om. |

Resultat: [`layout:BlockLook`](types.md#blocklook). Hvordan blokken er.

## block_act

Gjør noe med en blokk slik spillet gjør det, når steget som gjorde kallet er ferdig, i tur og orden med blokkene kallet setter. Gir det samme som `block_set`, og `bad_argument` for noe annet enn det som står her. Uten `console` gir `data` `denied` for de samme blokkene som `block_entity_nbt_merge`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1583 | 1.900 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_act(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* act_ptr, size_t act_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i denne regionen. |
| `act` | `bytes` | Et NBT-compound der `act` sier hva. `break` knuser blokken med gjenstanden `tool`, som kan utelates, og lar væsken den holdt bli igjen: med det den slipper for verktøyet hvis `drop` er 1, partiklene og lyden hvis `effect` er det, og erfaringen hvis `experience` er det. `drops` og `contents`, som kan utelates, er lister med gjenstander som faller i stedet for det den slipper og det den inneholder, for en plugin som alt har fortalt sine egne behandlere om dem. `drop_data` og `contents_data` har det hver av dem får, slik `drop_data` i `block_break` har. Er blokken en annen når den knuses, eller inneholder den noe annet, blir alle fire oversett. `meal` bruker beinmel på siden `face`: 0 ned, 1 opp, 2 nord, 3 sør, 4 vest, 5 øst. `tick`, `random_tick` og `fluid_tick` ticker den. `data` gir blokkentiteten alle dataene i `data` i stedet for dem den har. `event` viser nivåhendelsen `event` der, med `data` til den, eller med sangen på platen `record`. `biome` gir den biomet med registeroppføringen `biome`. `work` får den til å gjøre det den er til for, etter `what`: `ring` ringer med en klokke på siden `face`, `play` og `stop` starter og stopper platen i en platespiller, `eject` tar den ut, `bloom` får en sculk-katalysator til å spre `charge` med sculk, høyst 32000, fra stedet `at`, en int-array med x, y og z, `shriek` får en sculk-hyler til å varsle spilleren `by`, og `wobble` får en dekorert krukke til å vugge som når noe legges i, eller med `face` 1 som når ingenting gjør det. `by` er håndtaket til en enhet og kan utelates for en klokke. `lid` holder lokket på en kiste, en tønne eller en shulkerboks åpent hvis `open` er 1, som om én spiller til hadde den åpen, og slipper det hvis det er 0. `neighbor` sier fra til den om at blokken ved siden av, som var i tilstanden `state`, er endret. `place` lar den gjøre det den gjør når den settes i stedet for tilstanden `state`. `placed` lar den gjøre det den gjør når den er plassert med gjenstanden `item`, som kan utelates: sette den andre halvdelen av en seng eller en dør, eller la en forsterker se på inngangen sin. |

Returnerer 0 når kallet lykkes.

## block_drops

Hva en blokk ville sluppet hvis den ble knust, uten å knuse den. Det som er tilfeldig, trekkes på nytt hver gang. Gir det `block_get` gir når den ikke kan lese blokken, `budget_exceeded` for mer enn det er plass til, og `bad_argument` for en tilstand som ikke finnes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1584 | 1.900 | region, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_drops(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, const uint8_t* how_ptr, size_t how_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i denne regionen. |
| `state` | `u32` | Tilstanden til blokken. |
| `how` | `bytes` | Et NBT-compound: `tool`, gjenstanden den knuses med, `entity`, håndtaket til den som knuser den, `data`, dataene til blokkentiteten, og `contents`, 1 for å få vite hva den inneholder også. Alle kan utelates, og da er dataene de som er der, hvis blokken er det. |

Resultat: `bytes`. Et NBT-compound der `items` er gjenstandene. Hvis det er bedt om, er `contents` gjenstandene en beholder der ville sluppet når den knuses, i den rekkefølgen og de delene de ville falt i. Det utelates for alle andre blokker, for bytte som ikke er trukket ennå, og når det ligger en gjenstand i den som er bundet til en spiller.

## block_outline

Omrisset av en blokktilstand, slik en spiller som ser på den, ser det. `block_facts` har det man kan støte mot.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1590 | 1.900 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_outline(uint64_t ctx, uint32_t state, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `state` | `u32` | Tilstanden. |
| `x` | `i32` | X for blokken, som flytter noen planter. |
| `z` | `i32` | Z for blokken. |

Resultat: `bytes`. Det laveste og det høyeste hjørnet av hver av boksene i blokken, seks little-endian `f64` hver.

## block_update

Gjør det som å sette blokken som står der med `flags` ville gjort, uten å sette den, når steget som gjorde kallet er ferdig: Naboene får vite om endringen, spillere som har chunken får blokken, og uten `known_shape` finner blokkene rundt formen sin på nytt. Rett etter at `block_set` satte blokken, er det den som får flaggene, så den settes én gang med alle sammen, men blokken den erstatter gjør ikke det den ellers gjør når den blir borte. Gir det samme som `block_set`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1623 | 1.900 | region, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_block_update(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t flags);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i denne regionen. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Hva som gjøres. |

Returnerer 0 når kallet lykkes.
