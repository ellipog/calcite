---
title: Weltgenerierung
description: Während der Chunk-Erstellung Gelände generieren, indem du Blöcke, Höhenkarten, Entitäten und Blockentitäten festlegst.
---

# Weltgenerierung

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Abschnitte, Höhenkarten, Entitäten und Blockentitäten einer Chunk-Generierungsphase im Kontext der Weltgenerierung.

## worldgen_stage

Der Chunk und die Phase, an denen dieser Aufruf der Weltgenerierung arbeitet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 102 | 1.0 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_stage(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: [`layout:StageInfo`](types.md#stageinfo). Die Phase.

## worldgen_seed

Der Seed für diese Phase der Chunk-Generierung, abgeleitet aus Welt-Seed, Plugin-ID, Chunk und Phase.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 103 | 1.0 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_seed(uint64_t ctx, uint64_t* out);
```

Ergebnis: `u64`. Der Seed.

## worldgen_section_read

Ein Abschnitt des gerade generierten Chunks.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 104 | 1.0 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_section_read(uint64_t ctx, int32_t section_y, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `section_y` | `i32` | Der Y-Index des Abschnitts. |

Ergebnis: [`layout:ChunkSection`](types.md#chunksection). Der Abschnitt im Zustand nach den vorherigen Phasen.

## worldgen_section_write

Ersetzt einen Abschnitt des gerade generierten Chunks.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 105 | 1.0 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_section_write(uint64_t ctx, int32_t section_y, const uint8_t* section_ptr, size_t section_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `section_y` | `i32` | Der Y-Index des Abschnitts. |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | Der neue Inhalt. |

Gibt bei Erfolg 0 zurück.

## worldgen_heightmap_write

Ersetzt eine Höhenkarte des Chunks für Generatoren, die die Höhen bereits kennen. Während `complete` und `initial_mobs` wird `wrong_phase` zurückgegeben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 106 | 1.0 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_heightmap_write(uint64_t ctx, uint32_t heightmap, const uint8_t* heights_ptr, size_t heights_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | Die Höhenkarte. |
| `heights` | `bytes` | 256 Höhen als `i32`-Werte im Little-Endian-Format mit dem Index `z * 16 + x`. |

Gibt bei Erfolg 0 zurück.

## worldgen_add_entity

Fügt dem gerade generierten Chunk eine Entität hinzu. Für eine Übernahme mit `worldgen_generator` in `structure_starts` und `biomes` nicht verfügbar.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | Der Entitätstyp. |
| `at` | [`layout:Vec3`](types.md#vec3) | Die Position innerhalb des Chunks. In `features` sind für eine Übernahme mit `worldgen_generator` auch die acht Chunks darum herum erlaubt. |
| `nbt` | `bytes` | Zusätzliche NBT-Daten der Entität oder ein leerer Wert. |

Gibt bei Erfolg 0 zurück.

## worldgen_add_block_entity

Fügt dem gerade generierten Chunk eine Blockentität hinzu. In `initial_mobs` nicht verfügbar, für eine Übernahme mit `worldgen_generator` auch nicht in `structure_starts` und `biomes`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Position innerhalb des Chunks. In `features` sind für eine Übernahme mit `worldgen_generator` auch die acht Chunks darum herum erlaubt. |
| `nbt` | `bytes` | Die NBT-Daten der Blockentität. |

Gibt bei Erfolg 0 zurück.

## worldgen_density

Wertet an einer Blockposition eine Dichtefunktion aus Vanilla oder einem Datenpaket aus. Der verwendete Sampler ist mit dem Seed der generierten Dimension initialisiert. Der Zufallszahlenstrom der Phase bleibt unverändert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 109 | 1.0 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_density(uint64_t ctx, uint64_t function, int32_t x, int32_t y, int32_t z, double* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `function` | [`handle:registry_entry`](README.md#handles) | Die Dichtefunktion. |
| `x` | `i32` | X-Koordinate des Blocks. |
| `y` | `i32` | Y-Koordinate des Blocks. |
| `z` | `i32` | Z-Koordinate des Blocks. |

Ergebnis: `f64`. Die Dichte.

## worldgen_sections_read

Liest in einem Aufruf alle Abschnitte des Chunks einschließlich der ausstehenden Schreibvorgänge der aktuellen Phase.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 162 | 1.0 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_sections_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Aufeinanderfolgende `ChunkSection`-Datensätze im Little-Endian-Format vom untersten bis zum obersten Abschnitt der Welt.

## worldgen_sections_write

Merkt in einem Aufruf den Ersatz aller Abschnitte vor. Bei einem ungültigen Datensatz bleiben alle ausstehenden Schreibvorgänge unverändert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 163 | 1.0 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_sections_write(uint64_t ctx, const uint8_t* sections_ptr, size_t sections_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `sections` | `bytes` | Genau `height / 16` aufeinanderfolgende `ChunkSection`-Datensätze im Little-Endian-Format, beginnend mit dem untersten Abschnitt. |

Gibt bei Erfolg 0 zurück.

## worldgen_claim

Erweitert oder ersetzt ausgewählte Phasen der Chunk-Generierung einer Dimension. Spawnpunktbestimmung, Struktur- und Biomsuche sowie Grundhöhen lassen sich nur ersetzen. Eine Wrapper-Maske mit einer dieser Operationen liefert `bad_argument`. Verwende für einen vollständigen Generator über alle Dimensionen hinweg dieselbe Maske mit leerem Ziel oder `*`. Eine ältere Übernahme der Weltgenerierung umfasst nur das Gelände. `complete` erfordert `complete_worldgen`, den Ersetzungsmodus, eine benannte Dimension und die Maske 512 allein. Ansprüche auf andere Chunk-Phasen in dieser Dimension, auch mit Platzhalter, und auf Feature-Typen führen zu `conflict`. Spawnposition (128) und Struktursuche (256) lassen sich daneben jeweils mit einem eigenen Anspruch registrieren.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 168 | 1.0 | global, nur in der Ladephase | `providers` | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint32_t stages, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `target` | `str` | Dimensionskennung, ein leerer Wert oder `*` für alle Dimensionen. |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | Erweitern oder ersetzen. |
| `priority` | `i32` | Bei höherer Priorität wird ein Wrapper früher ausgeführt und eine Ersatzimplementierung bevorzugt. |
| `stages` | `u32` | Ein Bit pro `WorldgenStage`, Bit 7 für die Spawnpunktbestimmung, Bit 8 für die Struktursuche, Bit 10 für Grundhöhen und Bit 12 für die Biomsuche. Bit 4 ist keine eigene Phase. Null und unbekannte Bits sind ungültig. Beansprucht dieses Plugin dieselbe Phase oder Operation für dasselbe Ziel erneut, entsteht ein Konflikt. |

Ergebnis: [`handle:provider`](README.md#handles). Die Übernahme.

## worldgen_raw_seed

Der unveränderte Seed der gerade generierten Welt. Vanilla-Dimensionen verwenden denselben Welt-Seed, dynamische Welten ihren jeweils konfigurierten Seed. Anders als `worldgen_seed` ist dieser Wert unabhängig von Plugin, Chunk und Phase.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 227 | 1.5 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_raw_seed(uint64_t ctx, int64_t* out);
```

Ergebnis: `i64`. Der Welt-Seed als vorzeichenbehaftete 64-Bit-Zahl.

## worldgen_random_next

Liefert über `BitRandomSource.next` die nächsten Bits des Zufallszahlengenerators für die Platzierung eines Features. Nachfolgende Platzierungen setzen an derselben Stelle im Zufallszahlenstrom fort. Nur in Aufrufen des `feature`-Providers verfügbar, sonst lautet das Ergebnis `wrong_phase`. Der Fehler `bad_argument` tritt bei einer Bitanzahl außerhalb des Bereichs von 1 bis 32 auf.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 414 | 1.22 | worldgen | keine | `feature_types` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_random_next(uint64_t ctx, uint32_t bits, int32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `bits` | `u32` | Anzahl der Bits von 1 bis 32. |

Ergebnis: `i32`. Die Bits als Zahl ab 0 oder bei 32 Bits als beliebiger `i32`-Wert.

## worldgen_height

`getHeight` liefert bei der Platzierung eines Features die Y-Koordinate unmittelbar über dem höchsten von der Höhenkarte erfassten Block einer Spalte. Ist kein Block erfasst, gilt die niedrigste Y-Koordinate der Welt. Nur in Aufrufen des `feature`-Providers verfügbar, sonst lautet das Ergebnis `wrong_phase`. Unbekannte Höhenkarten liefern `bad_argument`, Positionen außerhalb des beschreibbaren Bereichs `out_of_region`. Dieser umfasst 3 mal 3 Chunks um den zu dekorierenden Chunk.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 415 | 1.22 | worldgen | keine | `feature_types` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_height(uint64_t ctx, uint32_t heightmap, int32_t x, int32_t z, int32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `heightmap` | `u32` | Die Nummer der Höhenkarte in `Heightmap.Types` ist 0 für `WORLD_SURFACE_WG`, 1 für `WORLD_SURFACE`, 2 für `OCEAN_FLOOR_WG`, 3 für `OCEAN_FLOOR`, 4 für `MOTION_BLOCKING` und 5 für `MOTION_BLOCKING_NO_LEAVES`. Die beiden Karten mit der Endung `_WG` zeigen den Stand direkt nach der Geländegenerierung. |
| `x` | `i32` | X. |
| `z` | `i32` | Z. |

Ergebnis: `i32`. Die Höhe.

## worldgen_blocks_read

Die Blockzustände eines Quaders im Platzierungsbereich eines Features einschließlich der vom Feature selbst geschriebenen Zustände. Nur in Aufrufen des `feature`-Providers verfügbar, sonst lautet das Ergebnis `wrong_phase`. Der Fehler `bad_argument` tritt auf, wenn die zweite Ecke unter der ersten liegt oder eine Seite länger als 33 Blöcke ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 416 | 1.22 | worldgen | keine | `feature_types` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_blocks_read(uint64_t ctx, int32_t x0, int32_t y0, int32_t z0, int32_t x1, int32_t y1, int32_t z1, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `x0` | `i32` | X-Koordinate der unteren Ecke. |
| `y0` | `i32` | Die Y-Koordinate. |
| `z0` | `i32` | Die Z-Koordinate. |
| `x1` | `i32` | X-Koordinate der oberen Ecke, die zum Quader gehört. |
| `y1` | `i32` | Die Y-Koordinate. |
| `z1` | `i32` | Die Z-Koordinate. |

Ergebnis: `bytes`. Ein Blockzustand pro Block als `u32` im Little-Endian-Format, geordnet nach Y, dann Z, dann X. Der größte `u32`-Wert kennzeichnet Positionen, an denen das Feature laut `ensureCanWrite` nicht schreiben darf oder die außerhalb der Welt liegen.

## worldgen_blocks_write

Schreibt Blockzustände bei der Platzierung eines Features wie bei Erzen direkt über `BulkSectionAccess` in die Chunk-Abschnitte. Höhenkarten und Formen benachbarter Blöcke bleiben unverändert. Es entstehen keine Blockentitäten. Nur in Aufrufen des `feature`-Providers verfügbar, sonst lautet das Ergebnis `wrong_phase`. Unbekannte Zustände liefern `bad_argument`, unvollständige Zeilen `bad_layout` und Positionen außerhalb des erlaubten Schreibbereichs oder der Welt `out_of_region`. Bei einem Fehler wird kein Block gesetzt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 417 | 1.22 | worldgen | keine | `feature_types` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_blocks_write(uint64_t ctx, const uint8_t* blocks_ptr, size_t blocks_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `blocks` | `bytes` | Eine Zeile pro Block mit X, Y und Z als `i32`-Werten im Little-Endian-Format, gefolgt vom Zustand als `u32`. |

Gibt bei Erfolg 0 zurück.

## worldgen_config_offer

Bietet die Konfiguration dieses Plugins für eine Dimension an, in der es generiert. Die Welt behält die Konfiguration, mit der das Plugin zum ersten Mal einen Teil dieser Dimension generiert, und macht damit weiter, was auch immer später angeboten wird. Rufe die Funktion für jede Dimension auf oder mit `*` für alle, die du nicht nennst. Ein zweites Angebot für dieselbe Dimension ersetzt das erste. Eine leere Konfiguration wird nicht behalten.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 441 | 1.46 | global, nur in der Ladephase | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_config_offer(uint64_t ctx, const uint8_t* dimension_ptr, size_t dimension_len, const uint8_t* config_ptr, size_t config_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `dimension` | `str` | Dimensionskennung. Ein leerer Wert oder `*` steht für alle Dimensionen ohne eigenes Angebot. |
| `config` | `bytes` | Bis zu 64 KiB in beliebigem Format, mit denselben Bytes für dieselben Einstellungen. Eine größere Konfiguration liefert `bad_argument`. |

Ergebnis: `bytes`. Die Konfiguration, die die Welt für die Dimension behält, oder die angebotene, wenn sie keine hat. Bei `*` ist es immer die angebotene, da jede Dimension eine andere behalten kann.

## worldgen_config

Die Konfiguration dieses Plugins für die gerade generierte Welt: die von der Welt behaltene oder, wenn sie keine hat, die mit `worldgen_config_offer` angebotene. Lies sie bei jedem Aufruf der Weltgenerierung, statt sie vom Laden aufzubewahren, da jede Dimension eine andere haben kann.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 442 | 1.46 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_config(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Die Konfiguration, leer, wenn es keine gibt.

## worldgen_generator

Beansprucht die ausgewählten Phasen für einen vollständigen Generator. Vanilla wird in ihnen nie generiert, daher liefert `provider_call_vanilla` dort `unsupported`. Wrapper anderer Plugins laufen um das Ergebnis des Generators herum. Schlägt der Generator fehl oder wird er deaktiviert, warten neue Chunks der Dimension, und weder Vanilla noch ein anderes Plugin springt ein. Biete seine Einstellungen mit `worldgen_config_offer` an.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 613 | 1.182 | global, nur in der Ladephase | `providers` | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_generator(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, int32_t priority, uint32_t stages, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `target` | `str` | Dimensionskennung, ein leerer Wert oder `*` für alle Dimensionen. |
| `priority` | `i32` | Unter Ersatzimplementierungen gewinnt die höhere Priorität. |
| `stages` | `u32` | Dieselbe Maske wie bei `worldgen_claim`, mit mindestens einer Chunk-Phase. |

Ergebnis: [`handle:provider`](README.md#handles). Die Übernahme.

## worldgen_block_get

Ein Block des gerade generierten Chunks, mit den Abschnitten und Blöcken, die dieser Aufruf selbst geschrieben hat. In `features` lassen sich auch die acht Chunks darum herum lesen, im Zustand zu Beginn des Aufrufs. Ihr Gelände und ihre Höhlen sind immer vorhanden, ihre eigenen Features vielleicht noch nicht. Nach `provider_call_vanilla` wird das Ergebnis von Vanilla gelesen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 614 | 1.182 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_block_get(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Der Block. |

Ergebnis: `u32`. Die ID des Blockzustands.

## worldgen_block_set

Setzt einen Block im Chunk, der dekoriert wird, oder in einem der acht Chunks darum herum, nur in `features`. Die Blöcke werden nach den Abschnitten dieses Aufrufs gesetzt, in der Reihenfolge der Aufrufe. Wird ein ganzer Abschnitt geschrieben, entfallen die vorher darin gesetzten Blöcke.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 615 | 1.182 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_block_set(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Der Block. |
| `state` | `u32` | Die ID des Blockzustands. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Wie die Änderung angewendet wird, meist `clients`. |

Gibt bei Erfolg 0 zurück.

## worldgen_section_read_at

Ein ganzer Abschnitt, gelesen wie die Blöcke mit `worldgen_block_get`. In `features` lassen sich auch die acht Chunks um den Chunk herum lesen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 616 | 1.182 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_section_read_at(uint64_t ctx, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `chunk_x` | `i32` | Die X-Koordinate des Chunks. |
| `section_y` | `i32` | Der Y-Index des Abschnitts. |
| `chunk_z` | `i32` | Die Z-Koordinate des Chunks. |

Ergebnis: [`layout:ChunkSection`](types.md#chunksection). Der Abschnitt.

## worldgen_schedule_tick

Plant einen Block- oder Flüssigkeits-Tick, der läuft, sobald der Chunk in der Welt geladen ist. Möglich in `terrain`, `surface_and_carvers`, `carvers` und `features`. Nur `features` erreicht die acht Chunks um den Chunk herum.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.182 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_schedule_tick(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint64_t target, int32_t priority);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Der Block. |
| `target` | [`handle:registry_entry`](README.md#handles) | Der Block oder die Flüssigkeit des Ticks. Der Tick entfällt, wenn dort beim Ausführen etwas anderes ist. |
| `priority` | `i32` | Die Tick-Priorität von Vanilla, von -3 (zuerst) bis 3 (zuletzt). Null für Flüssigkeiten. |

Gibt bei Erfolg 0 zurück.

## worldgen_place_feature

Platziert ein platziertes Feature oder, wenn es keines mit dieser ID gibt, ein Feature, nur in `features`. Das geschieht nach dem Ende des Aufrufs, in der Reihenfolge mit den gesetzten Blöcken. Spätere Lesezugriffe im Aufruf sehen es also nicht. Liefert `not_found`, wenn die Datenpakete keines von beiden haben. `budget_exceeded`, sobald eine Phase eines Chunks 256 Features und Vorlagen hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.182 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_place_feature(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `id` | `str` | Die ID des Features. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Der Ausgangspunkt, im Chunk oder in einem der acht darum herum. |
| `seed` | `i64` | Der Seed seiner Zufallszahlen. |

Gibt bei Erfolg 0 zurück.

## worldgen_place_template

Platziert eine Strukturvorlage, nur in `features`, nach dem Ende des Aufrufs und in der Reihenfolge mit den gesetzten Blöcken. Blöcke außerhalb des Chunks und der acht darum herum entfallen. Platziere eine größere Vorlage daher von jedem Chunk aus, in den sie reicht. Eine fehlende Vorlage führt zu einer Warnung im Log. `budget_exceeded`, sobald eine Phase eines Chunks 256 Features und Vorlagen hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 619 | 1.182 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_place_template(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, uint32_t mirror, uint32_t rotation, float integrity, int64_t seed, uint32_t entities);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `id` | `str` | Die ID der Vorlage. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Ecke der Vorlage, bis zu 512 Blöcke vom Chunk entfernt. |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | Die Spiegelung, die zuerst angewendet wird. |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | Die Drehung nach der Spiegelung. |
| `integrity` | `f32` | Der Anteil der Blöcke, der erhalten bleibt, von 0 bis 1. |
| `seed` | `i64` | Der Seed ihrer Zufallszahlen. |
| `entities` | `bool` | Ob die Entitäten der Vorlage hinzugefügt werden. |

Gibt bei Erfolg 0 zurück.

## worldgen_place_vanilla

Führt Teile der Arbeit von Vanilla über dem Ergebnis des Aufrufs aus. `structures` und `features` sind in `features` möglich, in der Reihenfolge mit den gesetzten Blöcken. `carvers` ist in `surface_and_carvers` möglich und bewirkt nichts, wenn ein Plugin die Phase `carvers` beansprucht. Andere Kombinationen liefern `wrong_phase`. Ein Teil, der in diesem Aufruf schon angefordert wurde oder mit `provider_call_vanilla` lief, liefert `conflict`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 620 | 1.182 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_place_vanilla(uint64_t ctx, uint32_t parts);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `parts` | [`enum:VanillaPart`](types.md#vanillapart) | Was ausgeführt wird. |

Gibt bei Erfolg 0 zurück.

## worldgen_start_structure

Fordert an, dass eine Struktur im Chunk beginnt, nur in `structure_starts`. Vanilla ordnet ihre Teile an, auf den Höhen von `base_height`, wenn ein Plugin diese beansprucht. Eine Struktur, die dort schon beginnt oder nicht passt, entfällt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 621 | 1.182 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_start_structure(uint64_t ctx, uint64_t structure, uint32_t any_biome);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `structure` | [`handle:registry_entry`](README.md#handles) | Die Struktur. |
| `any_biome` | `bool` | Ob die Biomprüfung der Struktur übersprungen wird. |

Gibt bei Erfolg 0 zurück.

## worldgen_biome_at

Das Biom, das der Vanilla-Generator der Dimension an einem Block hat, überall in der Welt. Eigene Biome sind nicht enthalten. Es gelten die Einstellungen der Dimension aus den Datenpaketen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 622 | 1.182 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_biome_at(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Der Block. |

Ergebnis: `u32`. Die Laufzeit-ID des Bioms, wie in `ChunkSection`.

## worldgen_climate

Das Klima, das der Vanilla-Generator der Dimension an einem Block hat, überall in der Welt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 623 | 1.182 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_climate(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Der Block. |

Ergebnis: [`layout:ClimatePoint`](types.md#climatepoint). Das Klima.

## worldgen_height_at

Die Höhe des Grundgeländes von Vanilla in einer Spalte, überall in der Welt, vor Oberflächenregeln, Höhlen und Features.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 624 | 1.182 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_height_at(uint64_t ctx, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `x` | `i32` | X-Koordinate des Blocks. |
| `z` | `i32` | Z-Koordinate des Blocks. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | Die Höhenkarte. |

Ergebnis: `i32`. Die Y-Koordinate über dem höchsten Block, der zählt.

## worldgen_column_read

Die Blöcke des Grundgeländes von Vanilla in einer Spalte, überall in der Welt, vor Oberflächenregeln, Höhlen und Features.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 625 | 1.182 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_column_read(uint64_t ctx, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `x` | `i32` | X-Koordinate des Blocks. |
| `z` | `i32` | Z-Koordinate des Blocks. |

Ergebnis: `bytes`. Eine Blockzustands-ID pro Block als `u32` in Little-Endian-Reihenfolge, von der niedrigsten Y-Koordinate der Welt aufwärts.

## worldgen_sea_level

Der Meeresspiegel des Vanilla-Generators der Dimension.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 626 | 1.182 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_sea_level(uint64_t ctx, int32_t* out);
```

Ergebnis: `i32`. Die Y-Koordinate.

## worldgen_data_write

Bewahrt Daten dieses Plugins mit dem gerade generierten Chunk auf. Spätere Phasen lesen sie mit `worldgen_data_read`. Sobald der Chunk in der Welt ist, noch vor seinem Ereignis `chunk_load`, sind es die gespeicherten Daten des Chunks, die `data_read` unter demselben Schlüssel findet. In `structure_starts`, `biomes` und `complete` nicht verfügbar.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 627 | 1.182 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_data_write(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `key` | `str` | Der Schlüssel, wie bei `data_write`. Erneutes Schreiben ersetzt die Daten. |
| `value` | `bytes` | Ein unbenannter NBT-Compound, bis zu 65536 Bytes und 508 Ebenen tief. |

Gibt bei Erfolg 0 zurück.

## worldgen_data_read

Liest Daten, die eine frühere Phase oder dieser Aufruf mit einem Chunk aufbewahrt hat. In `features` lassen sich auch die acht Chunks um den Chunk herum lesen. Liefert `not_found`, wenn es keine gibt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 628 | 1.182 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_data_read(uint64_t ctx, int32_t chunk_x, int32_t chunk_z, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `chunk_x` | `i32` | Die X-Koordinate des Chunks. |
| `chunk_z` | `i32` | Die Z-Koordinate des Chunks. |
| `key` | `str` | Der Schlüssel. |

Ergebnis: `bytes`. Der NBT-Compound.

## worldgen_cache_get

Bytes, die ein beliebiger Arbeitsthread der Weltgenerierung mit `worldgen_cache_put` für diese Übernahme und Welt aufbewahrt hat. Liefert `not_found` für einen Schlüssel, der nie aufbewahrt oder aus Platzgründen entfernt wurde. Sei also immer bereit, den Wert neu zu berechnen. Der erste Aufruf, der einen Schlüssel nicht findet, soll ihn berechnen: Andere, die danach fragen, warten, bis er aufbewahrt ist oder dieser Aufruf endet. Aufrufe für Spawnpunkt und Suche warten nicht.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 629 | 1.182 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_cache_get(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `key` | `bytes` | Der Schlüssel, 1 bis 64 Bytes. |

Ergebnis: `bytes`. Die Bytes.

## worldgen_cache_put

Teilt Bytes mit allen Arbeitsthreads der Weltgenerierung für diese Übernahme und Welt, bis sie aus Platzgründen entfernt werden oder der Server stoppt. Die Bytes dürfen nur vom Schlüssel, vom Seed und von den Einstellungen abhängen, sonst unterscheiden sich die Chunks von Lauf zu Lauf. Ist der Schlüssel schon belegt, bleiben die ersten Bytes. Liefert `unsupported`, wo nichts geteilt werden kann.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 630 | 1.182 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_cache_put(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `key` | `bytes` | Der Schlüssel, 1 bis 64 Bytes. |
| `value` | `bytes` | Bis zu 16777216 Bytes. |

Gibt bei Erfolg 0 zurück.
