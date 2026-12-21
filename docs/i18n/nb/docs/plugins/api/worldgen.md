---
title: Verdensgenerering
description: Funksjonene i gruppen worldgen i calcite_v1.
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

Erstatter ett av chunkens høydekart for generatorer som kjenner høydene.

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

Pakker inn eller erstatter valgte trinn i chunkgenereringen for en dimensjon. Valg av spawnpunkt og strukturoppslag kan bare erstattes. En maske for lag med en av disse operasjonene gir `bad_argument`. Bruk samme maske for en hel generator på tvers av dimensjoner med tomt mål eller `*`. Eldre registreringer av verdensgenerering dekker bare terreng.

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

## worldgen_generator

Reserverer de valgte trinnene for en hel generator. Vanilla genereres aldri i dem, så `provider_call_vanilla` gir `unsupported` der. Innpakninger fra andre plugins kjører rundt resultatet fra generatoren. Hvis generatoren feiler eller deaktiveres, venter nye chunks i dimensjonen, og verken Vanilla eller en annen plugin tar over. Plugin-ID-en, `version` og `config` identifiserer generatoren i hver dimensjon der den lager chunks.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 248 | 1.8 | global, bare i innlastingsfasen | `providers` | `worldgen` | versjonsuavhengig |

```c
int32_t calcite_v1_worldgen_generator(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, int32_t priority, uint32_t stages, const uint8_t* version_ptr, size_t version_len, const uint8_t* config_ptr, size_t config_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `target` | `str` | Dimensjons-ID, eller tomt eller `*` for alle dimensjoner. |
| `priority` | `i32` | Høyere prioritet vinner blant erstatninger. |
| `stages` | `u32` | Samme maske som `worldgen_claim`, med minst ett chunktrinn. |
| `version` | `str` | Versjonen av generatorens resultat, 1 til 64 byte. Endre den bare når samme seed og innstillinger ville gitt andre chunks. |
| `config` | `bytes` | Generatorens innstillinger for dette målet i valgfritt format, opptil 65536 byte. Kan være tomt. |

Resultat: [`handle:provider`](README.md#handles). Registreringen.
