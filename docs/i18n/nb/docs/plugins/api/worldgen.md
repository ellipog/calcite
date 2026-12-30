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

Legger til en entitet i chunken som genereres.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | Entitetstypen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Posisjonen inne i chunken. |
| `nbt` | `bytes` | Ekstra NBT for entiteten, eller tomt. |

Returnerer 0 når kallet lykkes.

## worldgen_add_block_entity

Legger til en blokkentitet i chunken som genereres.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | ingen | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen inne i chunken. |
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

Pakker inn eller erstatter valgte trinn i chunkgenereringen for en dimensjon. Valg av spawnpunkt og strukturoppslag kan bare erstattes. En maske for lag med en av disse operasjonene gir `bad_argument`. Bruk samme maske for en hel generator på tvers av dimensjoner med tomt mål eller `*`. Eldre registreringer av verdensgenerering dekker bare terreng. `complete` krever `complete_worldgen`, erstatningsmodus, en bestemt dimensjon og masken 512 uten andre biter. Krav på andre chunktrinn i dimensjonen, også med jokertegn, og på terrengdetaljtyper gir `conflict`. Spawnpunktet (128) og strukturoppslag (256) kan registreres ved siden av, hvert med sitt eget krav.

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
| `stages` | `u32` | Én bit per `WorldgenStage`, bit 7 for spawnpunkt og bit 8 for strukturoppslag. Bit 4 er ikke et eget trinn. Null og ukjente bit er ugyldige. Hvis pluginen reserverer samme trinn eller operasjon for samme mål på nytt, oppstår det en konflikt. |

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
