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

Fügt dem gerade generierten Chunk eine Entität hinzu.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | Der Entitätstyp. |
| `at` | [`layout:Vec3`](types.md#vec3) | Die Position innerhalb des Chunks. |
| `nbt` | `bytes` | Zusätzliche NBT-Daten der Entität oder ein leerer Wert. |

Gibt bei Erfolg 0 zurück.

## worldgen_add_block_entity

Fügt dem gerade generierten Chunk eine Blockentität hinzu.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | keine | `worldgen` | versionsunabhängig |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Position innerhalb des Chunks. |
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

Erweitert oder ersetzt ausgewählte Phasen der Chunk-Generierung einer Dimension. Spawnpunktbestimmung und Struktursuche lassen sich nur ersetzen. Eine Wrapper-Maske mit einer dieser Operationen liefert `bad_argument`. Verwende für einen vollständigen Generator über alle Dimensionen hinweg dieselbe Maske mit leerem Ziel oder `*`. Eine ältere Übernahme der Weltgenerierung umfasst nur das Gelände. `complete` erfordert `complete_worldgen`, den Ersetzungsmodus, eine benannte Dimension und die Maske 512 allein. Ansprüche auf andere Chunk-Phasen in dieser Dimension, auch mit Platzhalter, und auf Feature-Typen führen zu `conflict`. Spawnposition (128) und Struktursuche (256) lassen sich daneben jeweils mit einem eigenen Anspruch registrieren.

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
| `stages` | `u32` | Ein Bit pro `WorldgenStage`, Bit 7 für die Spawnpunktbestimmung und Bit 8 für die Struktursuche. Bit 4 ist keine eigene Phase. Null und unbekannte Bits sind ungültig. Beansprucht dieses Plugin dieselbe Phase oder Operation für dasselbe Ziel erneut, entsteht ein Konflikt. |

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
