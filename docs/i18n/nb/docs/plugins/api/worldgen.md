---
title: Verdensgenerering
description: Generer terreng, og sett blokker, høydekart, entiteter og blokkentiteter mens en chunk blir laget.
---

# Verdensgenerering

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Seksjoner, høydekart, entiteter og blokkentiteter for ett trinn i genereringen av en chunk, i en worldgen-kontekst.

## worldgen_stage

Chunken og trinnet dette kallet for verdensgenerering arbeider med.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 102 | 1.0 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_stage(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: [`layout:StageInfo`](types.md#stageinfo). Trinnet.

## worldgen_seed

Seed for dette trinnet i chunkgenereringen, basert på verdenens seed, pluginens ID, chunken og trinnet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 103 | 1.0 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_seed(uint64_t ctx, uint64_t* out);
```

Resultat: `u64`. Seedet.

## worldgen_section_read

En seksjon av chunken som genereres.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 104 | 1.0 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_section_read(uint64_t ctx, int32_t section_y, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `section_y` | `i32` | Seksjonens Y-indeks. |

Resultat: [`layout:ChunkSection`](types.md#chunksection). Seksjonen slik tidligere trinn etterlot den.

## worldgen_section_write

Erstatter en seksjon av chunken som genereres.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 105 | 1.0 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_section_write(uint64_t ctx, int32_t section_y, const uint8_t* section_ptr, size_t section_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `section_y` | `i32` | Seksjonens Y-indeks. |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | Det nye innholdet. |

Returnerer 0 når kallet lykkes.

## worldgen_heightmap_write

Erstatter ett av chunkens høydekart for generatorer som kjenner høydene. Gir `wrong_phase` under `complete` og `initial_mobs`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 106 | 1.0 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_heightmap_write(uint64_t ctx, uint32_t heightmap, const uint8_t* heights_ptr, size_t heights_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | Høydekartet. |
| `heights` | `bytes` | 256 høyder som `i32` i little-endian-format på indeks `z * 16 + x`. |

Returnerer 0 når kallet lykkes.

## worldgen_add_entity

Legger til en entitet i chunken som genereres. Ikke tilgjengelig for en registrering med `worldgen_generator` i `structure_starts` og `biomes`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | Entitetstypen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Posisjonen inne i chunken. I `features` kan en registrering med `worldgen_generator` også bruke de åtte chunkene rundt. |
| `nbt` | `bytes` | Ekstra NBT for entiteten, eller tomt. |

Returnerer 0 når kallet lykkes.

## worldgen_add_block_entity

Legger til en blokkentitet i chunken som genereres. Ikke tilgjengelig i `initial_mobs`, og for en registrering med `worldgen_generator` heller ikke i `structure_starts` og `biomes`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen inne i chunken. I `features` kan en registrering med `worldgen_generator` også bruke de åtte chunkene rundt. |
| `nbt` | `bytes` | Blokkentitetens NBT. |

Returnerer 0 når kallet lykkes.

## worldgen_density

Beregner verdien til en tetthetsfunksjon fra vanilla eller en datapack ved en blokk. Bruker den genererende dimensjonens sampler med seed uten å trekke fra trinnets strøm av tilfeldige tall.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 109 | 1.0 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_density(uint64_t ctx, uint64_t function, int32_t x, int32_t y, int32_t z, double* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `function` | [`handle:registry_entry`](README.md#handles) | Tetthetsfunksjonen. |
| `x` | `i32` | Blokkens X-koordinat. |
| `y` | `i32` | Blokkens Y-koordinat. |
| `z` | `i32` | Blokkens Z-koordinat. |

Resultat: `f64`. Tettheten.

## worldgen_sections_read

Leser alle seksjonene i genereringstrinnet med ett kall, inkludert ventende endringer i trinnet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 162 | 1.0 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_sections_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Sammenhengende `ChunkSection`-poster i little-endian-format fra verdenens laveste seksjon til den høyeste.

## worldgen_sections_write

Klargjør erstatninger for alle seksjonene i ett kall. En ugyldig post lar alle ventende endringer stå urørt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 163 | 1.0 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_sections_write(uint64_t ctx, const uint8_t* sections_ptr, size_t sections_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `sections` | `bytes` | Nøyaktig `height / 16` sammenhengende `ChunkSection`-poster i little-endian-format med laveste seksjon først. |

Returnerer 0 når kallet lykkes.

## worldgen_claim

Pakker inn eller erstatter valgte trinn i chunkgenereringen for en dimensjon. Spawnpunkt, oppslag av strukturer og biomer og grunnhøyder kan bare erstattes. En maske for innpakning med en av disse gir `bad_argument`. Bruk samme maske for en hel generator på tvers av dimensjoner med tomt mål eller `*`. Eldre registreringer av verdensgenerering dekker bare terreng. `complete` krever `complete_worldgen`, erstatningsmodus, en bestemt dimensjon og masken 512 uten andre biter. Krav på andre chunktrinn i dimensjonen, også med jokertegn, og på terrengdetaljtyper gir `conflict`. Spawnpunktet (128) og strukturoppslag (256) kan registreres ved siden av, hvert med sitt eget krav.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 168 | 1.0 | global, bare i innlastingsfasen | `providers` | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint32_t stages, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `target` | `str` | Dimensjons-ID, eller tomt eller `*` for alle dimensjoner. |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | Pakke inn eller erstatte. |
| `priority` | `i32` | Høyere prioritet kjører først ved innpakking og vinner ved erstatning. |
| `stages` | `u32` | Én bit per `WorldgenStage`, bit 7 for spawnpunkt, bit 8 for strukturoppslag, bit 10 for grunnhøyder og bit 12 for biomoppslag. Bit 4 er ikke et eget trinn. Null og ukjente bit er ugyldige. Hvis pluginen reserverer samme trinn eller operasjon for samme mål på nytt, oppstår det en konflikt. |

Resultat: [`handle:provider`](README.md#handles). Registreringen.

## worldgen_raw_seed

Det uendrede seedet til verdenen som genereres. Vanilla-dimensjoner deler verdensseedet, mens dynamiske verdener bruker sitt eget konfigurerte seed. I motsetning til `worldgen_seed` avhenger ikke denne verdien av pluginen, chunken eller trinnet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 227 | 1.5 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_raw_seed(uint64_t ctx, int64_t* out);
```

Resultat: `i64`. Verdensseedet som et 64-biters heltall med fortegn.

## worldgen_random_next

De neste bitene av tilfeldighetene en feature plasseres med, `BitRandomSource.next`. Det som plasserer features etter den, fortsetter der den stopper. Bare i et kall fra `feature`-leverandøren: `wrong_phase` i alle andre. `bad_argument` for et antall biter utenom 1 til 32.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 414 | 1.22 | worldgen | ingen | `feature_types` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_random_next(uint64_t ctx, uint32_t bits, int32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `bits` | `u32` | Hvor mange biter, 1 til 32. |

Resultat: `i32`. Bitene, som et tall fra 0, eller en hvilken som helst `i32` med 32 av dem.

## worldgen_height

`getHeight` der en feature plasseres: én over den høyeste blokken et heightmap teller i en kolonne, eller verdenens laveste Y når det ikke teller noen. Bare i et kall fra `feature`-leverandøren: `wrong_phase` i alle andre. `bad_argument` for et heightmap som ikke finnes, og `out_of_region` utenfor chunkene featuren får skrive i, 3 ganger 3 rundt den som dekoreres.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 415 | 1.22 | worldgen | ingen | `feature_types` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_height(uint64_t ctx, uint32_t heightmap, int32_t x, int32_t z, int32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `heightmap` | `u32` | Nummeret på heightmapet i `Heightmap.Types`: 0 `WORLD_SURFACE_WG`, 1 `WORLD_SURFACE`, 2 `OCEAN_FLOOR_WG`, 3 `OCEAN_FLOOR`, 4 `MOTION_BLOCKING`, 5 `MOTION_BLOCKING_NO_LEAVES`. De to med `_WG` er slik terrenget etterlot dem. |
| `x` | `i32` | X-koordinat. |
| `z` | `i32` | Z-koordinat. |

Resultat: `i32`. Høyden.

## worldgen_blocks_read

Blokktilstandene i en boks der en feature plasseres, også det featuren har skrevet i den. Bare i et kall fra `feature`-leverandøren: `wrong_phase` i alle andre. `bad_argument` for en boks der det andre hjørnet er under det første, eller med mer enn 33 blokker per side.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 416 | 1.22 | worldgen | ingen | `feature_types` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_blocks_read(uint64_t ctx, int32_t x0, int32_t y0, int32_t z0, int32_t x1, int32_t y1, int32_t z1, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `x0` | `i32` | X for det laveste hjørnet. |
| `y0` | `i32` | Blokkens Y. |
| `z0` | `i32` | Blokkens Z. |
| `x1` | `i32` | X for det høyeste hjørnet, som er med i boksen. |
| `y1` | `i32` | Blokkens Y. |
| `z1` | `i32` | Blokkens Z. |

Resultat: `bytes`. En tilstand per blokk som en `u32` i little-endian-format, etter Y, så Z, så X. Den største `u32` der featuren ikke får skrive, `ensureCanWrite`, eller utenfor verdenen.

## worldgen_blocks_write

Legger ned blokktilstander der en feature plasseres, rett i seksjonene slik malm gjør, `BulkSectionAccess`: ingen heightmap endres, ingen naboblokk får en annen form, og ingen blokkentitet lages. Bare i et kall fra `feature`-leverandøren: `wrong_phase` i alle andre. `bad_argument` for en tilstand som ikke finnes, `bad_layout` for en rad som ikke er hel, og `out_of_region` der featuren ikke får skrive eller utenfor verdenen. Da legges ingen av dem ned.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 417 | 1.22 | worldgen | ingen | `feature_types` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_blocks_write(uint64_t ctx, const uint8_t* blocks_ptr, size_t blocks_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `blocks` | `bytes` | En rad per blokk: X, Y og Z som `i32` i little-endian-format, og deretter tilstanden som en `u32`. |

Returnerer 0 når kallet lykkes.

## worldgen_config_offer

Tilbyr pluginens konfigurasjon for en dimensjon den genererer i. Verdenen beholder konfigurasjonen pluginen først genererer en del av dimensjonen med, og fortsetter med den uansett hva som tilbys senere. Kall funksjonen for hver dimensjon, eller med `*` for dem du ikke navngir. Et nytt tilbud for samme dimensjon erstatter det første. En tom konfigurasjon blir ikke beholdt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 441 | 1.46 | global, bare i innlastingsfasen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_config_offer(uint64_t ctx, const uint8_t* dimension_ptr, size_t dimension_len, const uint8_t* config_ptr, size_t config_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `dimension` | `str` | Dimensjons-ID, eller tomt eller `*` for alle dimensjoner uten et eget tilbud. |
| `config` | `bytes` | Opptil 64 KiB i valgfritt format, med de samme bytene for de samme innstillingene. En større gir `bad_argument`. |

Resultat: `bytes`. Konfigurasjonen verdenen beholder for dimensjonen, eller den som ble tilbudt hvis den ikke har noen. For `*` er det alltid den som ble tilbudt, siden hver dimensjon kan ha sin egen.

## worldgen_config

Pluginens konfigurasjon for verdenen som genereres: den verdenen beholder, eller den som ble tilbudt med `worldgen_config_offer` hvis den ikke har noen. Les den i hvert kall for verdensgenerering i stedet for å ta vare på den fra innlastingen, siden hver dimensjon kan ha sin egen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 442 | 1.46 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_config(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Konfigurasjonen, tom hvis det ikke finnes noen.

## worldgen_generator

Reserverer de valgte trinnene for en hel generator. Vanilla genereres aldri i dem, så `provider_call_vanilla` gir `unsupported` der. Innpakninger fra andre plugins kjører rundt resultatet fra generatoren. Hvis generatoren feiler eller deaktiveres, venter nye chunks i dimensjonen, og verken Vanilla eller en annen plugin tar over. Tilby innstillingene med `worldgen_config_offer`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 621 | 1.190 | global, bare i innlastingsfasen | `providers` | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_generator(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, int32_t priority, uint32_t stages, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `target` | `str` | Dimensjons-ID, eller tomt eller `*` for alle dimensjoner. |
| `priority` | `i32` | Høyere prioritet vinner blant erstatninger. |
| `stages` | `u32` | Samme maske som `worldgen_claim`, med minst ett chunktrinn. |

Resultat: [`handle:provider`](README.md#handles). Registreringen.

## worldgen_block_get

En blokk i chunken som genereres, med kallets egne endringer av seksjoner og blokker. I `features` kan også de åtte chunkene rundt leses, slik de er når kallet starter. Terrenget og hulene deres er alltid på plass, men kanskje ikke deres egne features. Etter `provider_call_vanilla` leses resultatet fra vanilla.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 622 | 1.190 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_block_get(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blokken. |

Resultat: `u32`. Blokktilstandens ID.

## worldgen_block_set

Setter en blokk i chunken som dekoreres, eller i en av de åtte chunkene rundt, bare i `features`. Blokkene settes etter seksjonene fra kallet, i den rekkefølgen kallet satte dem. Å skrive en hel seksjon forkaster blokker som er satt i den tidligere.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 623 | 1.190 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_block_set(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blokken. |
| `state` | `u32` | Blokktilstandens ID. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Hvordan endringen skal utføres, vanligvis `clients`. |

Returnerer 0 når kallet lykkes.

## worldgen_section_read_at

En hel seksjon, lest slik `worldgen_block_get` leser blokker. I `features` kan også de åtte chunkene rundt chunken leses.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 624 | 1.190 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_section_read_at(uint64_t ctx, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `chunk_x` | `i32` | Chunkens X. |
| `section_y` | `i32` | Seksjonens Y-indeks. |
| `chunk_z` | `i32` | Chunkens Z. |

Resultat: [`layout:ChunkSection`](types.md#chunksection). Seksjonen.

## worldgen_schedule_tick

Planlegger en blokk- eller væsketick, som kjører når chunken er lastet i verdenen. Virker i `terrain`, `surface_and_carvers`, `carvers` og `features`. Bare `features` når de åtte chunkene rundt chunken.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 625 | 1.190 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_schedule_tick(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint64_t target, int32_t priority);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blokken. |
| `target` | [`handle:registry_entry`](README.md#handles) | Blokken eller væsken som skal ticke. Ticken forkastes hvis noe annet er der når den kjører. |
| `priority` | `i32` | Vanillas prioritet for ticken, fra -3 (først) til 3 (sist). Null for væsker. |

Returnerer 0 når kallet lykkes.

## worldgen_place_feature

Plasserer en plassert feature, eller en feature hvis det ikke finnes en plassert feature med den ID-en, bare i `features`. Det skjer etter at kallet er ferdig, i rekkefølge med blokkene som settes, så senere lesing i kallet ser den ikke. Gir `not_found` hvis datapackene ikke har noen av delene. `budget_exceeded` når ett trinn av en chunk har 256 features og maler.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 626 | 1.190 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_place_feature(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `id` | `str` | Featurens ID. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Utgangspunktet, i chunken eller en av de åtte rundt. |
| `seed` | `i64` | Seeden for tilfeldige tall. |

Returnerer 0 når kallet lykkes.

## worldgen_place_template

Plasserer en strukturmal, bare i `features`, etter at kallet er ferdig og i rekkefølge med blokkene som settes. Blokker utenfor chunken og de åtte rundt utelates, så plasser en større mal fra hver chunk den når inn i. En mal som ikke finnes, gir en advarsel i loggen. `budget_exceeded` når ett trinn av en chunk har 256 features og maler.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 627 | 1.190 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_place_template(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, uint32_t mirror, uint32_t rotation, float integrity, int64_t seed, uint32_t entities);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `id` | `str` | Malens ID. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Malens hjørne, opptil 512 blokker fra chunken. |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | Speilingen som utføres først. |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | Rotasjonen etter speilingen. |
| `integrity` | `f32` | Andelen blokker som beholdes, fra 0 til 1. |
| `seed` | `i64` | Seeden for tilfeldige tall. |
| `entities` | `bool` | Om malens entiteter skal legges til. |

Returnerer 0 når kallet lykkes.

## worldgen_place_vanilla

Kjører deler av vanillas eget arbeid over resultatet av kallet. `structures` og `features` virker i `features`, i rekkefølge med blokkene som settes. `carvers` virker i `surface_and_carvers` og gjør ingenting der en plugin har reservert trinnet `carvers`. Andre kombinasjoner gir `wrong_phase`. En del som allerede er bestilt i kallet, eller som kjørte med `provider_call_vanilla`, gir `conflict`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 628 | 1.190 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_place_vanilla(uint64_t ctx, uint32_t parts);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `parts` | [`enum:VanillaPart`](types.md#vanillapart) | Hva som skal kjøres. |

Returnerer 0 når kallet lykkes.

## worldgen_start_structure

Ber om at en struktur starter i chunken, bare i `structure_starts`. Vanilla legger ut delene, på høydene `base_height` gir der en plugin har reservert dem. En struktur som allerede starter der, eller som ikke får plass, utelates.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 629 | 1.190 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_start_structure(uint64_t ctx, uint64_t structure, uint32_t any_biome);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `structure` | [`handle:registry_entry`](README.md#handles) | Strukturen. |
| `any_biome` | `bool` | Om kontrollen av strukturens biom skal hoppes over. |

Returnerer 0 når kallet lykkes.

## worldgen_biome_at

Biomet vanillas generator for dimensjonen har ved en blokk, hvor som helst i verdenen. Egendefinerte biomer er ikke med. Dimensjonens egne innstillinger fra datapacks brukes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 630 | 1.190 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_biome_at(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blokken. |

Resultat: `u32`. Biomets kjøretids-ID, som i `ChunkSection`.

## worldgen_climate

Klimaet vanillas generator for dimensjonen har ved en blokk, hvor som helst i verdenen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 631 | 1.190 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_climate(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blokken. |

Resultat: [`layout:ClimatePoint`](types.md#climatepoint). Klimaet.

## worldgen_height_at

Høyden på vanillas grunnterreng i en kolonne, hvor som helst i verdenen, før overflateregler, huler og features.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 632 | 1.190 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_height_at(uint64_t ctx, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `x` | `i32` | Blokkens X. |
| `z` | `i32` | Blokkens Z. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | Høydekartet. |

Resultat: `i32`. Y-en over den høyeste blokken som teller.

## worldgen_column_read

Blokkene i vanillas grunnterreng i en kolonne, hvor som helst i verdenen, før overflateregler, huler og features.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 633 | 1.190 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_column_read(uint64_t ctx, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `x` | `i32` | Blokkens X. |
| `z` | `i32` | Blokkens Z. |

Resultat: `bytes`. Én blokktilstands-ID per blokk som `u32` i little-endian-format, fra verdenens laveste Y og oppover.

## worldgen_sea_level

Havnivået i vanillas generator for dimensjonen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 634 | 1.190 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_sea_level(uint64_t ctx, int32_t* out);
```

Resultat: `i32`. Y-en.

## worldgen_data_write

Tar vare på pluginens data med chunken som genereres. Senere trinn leser dem med `worldgen_data_read`. Når chunken er i verdenen, før hendelsen `chunk_load`, er de chunkens lagrede data, som `data_read` finner under samme nøkkel. Ikke tilgjengelig i `structure_starts`, `biomes` og `complete`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 635 | 1.190 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_data_write(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `key` | `str` | Nøkkelen, som for `data_write`. Skrives den på nytt, erstattes dataene. |
| `value` | `bytes` | Et NBT-objekt uten navn, opptil 65536 byte og 508 nivåer dypt. |

Returnerer 0 når kallet lykkes.

## worldgen_data_read

Leser data som et tidligere trinn eller dette kallet har tatt vare på med en chunk. I `features` kan også de åtte chunkene rundt leses. Gir `not_found` hvis det ikke finnes noe.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 636 | 1.190 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_data_read(uint64_t ctx, int32_t chunk_x, int32_t chunk_z, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `chunk_x` | `i32` | Chunkens X. |
| `chunk_z` | `i32` | Chunkens Z. |
| `key` | `str` | Nøkkelen. |

Resultat: `bytes`. NBT-objektet.

## worldgen_cache_get

Byte som en hvilken som helst arbeidstråd for generering har tatt vare på med `worldgen_cache_put` for denne registreringen og verdenen. Gir `not_found` for en nøkkel som aldri er lagret, eller som er fjernet for å gi plass, så vær alltid klar til å regne ut verdien på nytt. Det første kallet som ikke finner en nøkkel, er det som skal regne den ut: andre som spør om den, venter til den er lagret eller det kallet er ferdig. Kall for startpunkt og søk venter ikke.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 637 | 1.190 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_cache_get(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `key` | `bytes` | Nøkkelen, 1 til 64 byte. |

Resultat: `bytes`. Bytene.

## worldgen_cache_put

Deler byte med alle arbeidstråder som genererer for denne registreringen og verdenen, til de fjernes for å gi plass eller serveren stopper. Bytene må bare avhenge av nøkkelen, seeden og innstillingene, ellers blir chunkene ulike fra gang til gang. Finnes nøkkelen allerede, beholdes de første bytene. Gir `unsupported` der ingenting kan deles.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 638 | 1.190 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_cache_put(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `key` | `bytes` | Nøkkelen, 1 til 64 byte. |
| `value` | `bytes` | Opptil 16777216 byte. |

Returnerer 0 når kallet lykkes.
