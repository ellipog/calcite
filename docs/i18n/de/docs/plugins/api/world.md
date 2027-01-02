---
title: Welten
description: Welten erstellen, kopieren, speichern und wiederherstellen, Zeit, Wetter, Weltgrenze und Schwierigkeitsgrad festlegen, Geräusche abspielen und Partikel anzeigen.
---

# Welten

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Welten, Höhenkarten, Geräusche, Partikel und zur Laufzeit erstellte Welten.

## world_by_name

Eine geladene Welt anhand ihrer Dimensions-ID.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Die Dimension, wie `minecraft:the_nether`. |

Ergebnis: [`handle:world`](README.md#handles). Die Welt.

## world_name

Die Dimensions-ID einer Welt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 52 | 1.0 | region, global, worldgen, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_name(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |

Ergebnis: `str`. Die ID.

## world_create

Erstellt oder lädt zur Laufzeit eine Welt. Das zurückgegebene Handle hat zunächst den Status pending. Frage den Status mit `world_open_state` ab. Nach erfolgreichem Öffnen wird die Welt an der ersten Tick-Barriere veröffentlicht. Während der Vorbereitung kann der Status auch über den nächsten Tick hinaus pending bleiben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 53 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Die ID der neuen Dimension im Namensraum des Plugins. |
| `settings` | `bytes` | Ein NBT-Compound mit `dimension_type` (String), `generator` (String, ID der Vanilla-Rauscheinstellungen oder `minecraft:flat`) und `seed` (Long). Optional sind `storage` (String, standardmäßig `anvil` oder der Name einer `storage_claim`-Registrierung eines Plugins) und `source` (String, Name einer Anvil-Vorlage, nur bei `anvil` und noch nicht vorhandenem Ziel). Ab API 1.11 kann der String `like` anstelle von `dimension_type`, `generator` und `seed` eine geladene Welt benennen. Die neue Welt wird dann auf dieselbe Weise generiert, ohne dass das Plugin den Seed der Vorlage erfährt. Ab API 1.186 kopiert `source_area`, ein Int-Array aus dem kleinsten x und z und dem größten x und z in Blöcken, nur die Regionsdateien der Vorlage, die einen Block dieses Bereichs enthalten. Der Rest wird generiert, und dauerhaft geladene Chunks der Vorlage werden nicht übernommen. Wie `source` wird es ignoriert, wenn es die Welt schon gibt. Ab API 1.188 kopiert der optionale String `snapshot` einen Schnappschuss in eine neue Anvil-Welt im selben Namensraum mit passenden Einstellungen und ohne Provider-Pins (zum Beispiel `vault:arena`); ältere Server ignorieren ihn. Für `minecraft:flat` ist `flat` mit `biome` und `layers` erforderlich. Bei Rauschen legt `biome` ein festes Biom fest. Beide akzeptieren `structures` (`0b` oder `1b`). Diese Optionen bei `like` weglassen und beim erneuten Öffnen beibehalten. |

Ergebnis: [`handle:world`](README.md#handles). Die Welt mit dem Status pending.

## world_unload

Merkt das Entladen einer vom Plugin erstellten Welt für die Tick-Barriere vor und gibt pending zurück. Wiederhole den Aufruf, um das Ergebnis abzufragen. Bei conflict befinden sich noch Spieler in der Welt oder die Welt ist beschäftigt. Das Plugin kann Spieler hinausteleportieren und es erneut versuchen. Der Aufruf selbst bewegt keine Spieler und ist erst erfolgreich, wenn alle Daten dauerhaft gespeichert sind.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_world_unload(uint64_t ctx, uint64_t world, uint32_t save);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `save` | `bool` | Muss true sein. Entladen ohne Speichern wird nicht unterstützt. |

Gibt bei Erfolg 0 zurück.

## world_top_y

Liefert die Höhe einer Spalte gemäß einer Vanilla-Höhenkarte. Maßgeblich ist wie bei `block_get` der Weltzustand während des Aufrufs. Ein Chunk behält vier Höhenkarten. Da `world_surface_wg` und `ocean_floor_wg` nur während der Generierung vorliegen, liefern sie `bad_argument`. Bei einer anderen Welt oder einer Spalte außerhalb der aufrufenden Region lautet das Ergebnis `out_of_region`, bei unvollständig geladenem Chunk `not_found` und beim Aufruf durch einen Berechtigungsprovider `wrong_phase`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 55 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X-Koordinate des Blocks in dieser Region. |
| `z` | `i32` | Z-Koordinate des Blocks in dieser Region. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | Die Höhenkarte. |

Ergebnis: `i32`. Die Y-Koordinate über dem höchsten passenden Block.

## world_play_sound

Spielt in der Welt der aufrufenden Region einen Sound für alle Spieler innerhalb der Vanilla-Hörweite ab. Die Position muss in der aufrufenden Region liegen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 56 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_play_sound(uint64_t ctx, uint64_t world, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `sound` | [`handle:registry_entry`](README.md#handles) | Das Geräuschereignis. |
| `at` | [`layout:Vec3`](types.md#vec3) | Die Position. |
| `volume` | `f32` | Lautstärke, 1 für normale Lautstärke. |
| `pitch` | `f32` | Tonhöhe, 1 für die normale Tonhöhe. |

Gibt bei Erfolg 0 zurück.

## world_particles

Zeigt Partikel innerhalb der üblichen Vanilla-Reichweite von 32 Blöcken an. Die Position muss in der aufrufenden Region liegen. Partikeltypen mit Optionen liefern `unsupported`. Verwende dafür `particle_show`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 57 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_particles(uint64_t ctx, uint64_t world, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `particle` | [`handle:registry_entry`](README.md#handles) | Der Partikeltyp. |
| `at` | [`layout:Vec3`](types.md#vec3) | Der Mittelpunkt. |
| `spread` | [`layout:Vec3`](types.md#vec3) | Die Streuung entlang jeder Achse. |
| `count` | `i32` | Die Anzahl. |
| `speed` | `f32` | Die Geschwindigkeit. |

Gibt bei Erfolg 0 zurück.

## world_open_state

Meldet, ob die angeforderte Welt noch geöffnet wird (pending), bereits veröffentlicht ist oder nicht geöffnet werden konnte. Nur veröffentlichte Welten lassen sich über ihren Namen finden.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 170 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_world_open_state(uint64_t ctx, uint64_t world, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Das von `world_create` zurückgegebene Handle. |

Ergebnis: [`enum:WorldOpenState`](types.md#worldopenstate). Das Ergebnis an der letzten Tick-Barriere.

## world_border

Liest die tatsächliche Weltgrenze einer geladenen Welt einschließlich der in diesem Aufruf bereits akzeptierten, noch ausstehenden Änderungen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 190 | 1.1 | global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_border(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die geladene Welt. |

Ergebnis: [`layout:WorldBorderState`](types.md#worldborderstate). Der Zustand der Weltgrenze.

## world_set_border_size

Merkt eine Änderung des Durchmessers der tatsächlichen Weltgrenze vor. Sie wird nach erfolgreichem Aufruf an der Tick-Barriere wirksam.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 191 | 1.1 | global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_set_border_size(uint64_t ctx, uint64_t world, double diameter, int32_t ticks);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die geladene Welt. |
| `diameter` | `f64` | Zieldurchmesser in Blöcken, von 1 bis 59999968. |
| `ticks` | `i32` | Dauer in Ticks oder null für eine sofortige Änderung. |

Gibt bei Erfolg 0 zurück.

## world_set_border_center

Merkt eine Änderung des Mittelpunkts der tatsächlichen Weltgrenze vor. Sie wird nach erfolgreichem Aufruf an der Tick-Barriere wirksam.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 192 | 1.1 | global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_set_border_center(uint64_t ctx, uint64_t world, double x, double z);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die geladene Welt. |
| `x` | `f64` | X-Koordinate des Mittelpunkts in Blöcken, höchstens 29999984 von null entfernt. |
| `z` | `f64` | Z-Koordinate des Mittelpunkts in Blöcken, höchstens 29999984 von null entfernt. |

Gibt bei Erfolg 0 zurück.

## world_set_pvp

Merkt das Ein- oder Ausschalten von Kämpfen zwischen Spielern in der ausgewählten Welt für die Tick-Barriere vor.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 193 | 1.1 | global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_set_pvp(uint64_t ctx, uint64_t world, uint32_t enabled);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die geladene Welt. |
| `enabled` | `bool` | Ob Kämpfe zwischen Spielern in dieser Welt aktiviert sind. |

Gibt bei Erfolg 0 zurück.

## world_set_spawning

Merkt für die Tick-Barriere einen abweichenden Wert der Regel spawn_mobs für die ausgewählte Welt vor.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 194 | 1.1 | global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_set_spawning(uint64_t ctx, uint64_t world, uint32_t enabled);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die geladene Welt. |
| `enabled` | `bool` | Ob die Regel `spawn_mobs` in dieser Welt aktiviert ist. |

Gibt bei Erfolg 0 zurück.

## world_set_difficulty

Setzt den Schwierigkeitsgrad der ausgewählten Welt an der Tick-Barriere.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 195 | 1.1 | global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_set_difficulty(uint64_t ctx, uint64_t world, int32_t difficulty);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die geladene Welt. |
| `difficulty` | `i32` | 0 für Friedlich, 1 für Einfach, 2 für Normal oder 3 für Schwer. |

Gibt bei Erfolg 0 zurück.

## world_set_time

Stellt die Standarduhr der ausgewählten Welt an der Tick-Barriere ein.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 196 | 1.1 | global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_set_time(uint64_t ctx, uint64_t world, int32_t ticks);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die geladene Welt. |
| `ticks` | `i32` | Anzahl der verstrichenen Uhr-Ticks. Negative Werte sind unzulässig. |

Gibt bei Erfolg 0 zurück.

## world_set_weather

Legt das Wetter der ausgewählten Welt an der Tick-Barriere fest.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 197 | 1.1 | global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_set_weather(uint64_t ctx, uint64_t world, int32_t weather, int32_t ticks);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die geladene Welt. |
| `weather` | `i32` | 0 für klares Wetter, 1 für Regen oder 2 für Gewitter. |
| `ticks` | `i32` | Positive Dauer in Ticks. |

Gibt bei Erfolg 0 zurück.

## world_snapshot

Speichert eine leere dynamische Anvil-Welt dauerhaft, entlädt sie und ersetzt außerhalb des Ticks ihren einzigen Snapshot. Wiederhole den Aufruf nach `pending`. Öffne die Welt nach Abschluss erneut über ihren Namen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 199 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_world_snapshot(uint64_t ctx, uint64_t world);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die dynamische Anvil-Welt des Plugins. |

Gibt bei Erfolg 0 zurück.

## world_rollback

Entlädt eine leere dynamische Anvil-Welt und stellt ihren Snapshot außerhalb des Ticks wieder her. Wiederhole den Aufruf nach `pending`. Öffne die Welt nach Abschluss erneut über ihren Namen. Bei `io_error` bleiben die Dateien im ursprünglichen Zustand.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 200 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_world_rollback(uint64_t ctx, uint64_t world);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die dynamische Anvil-Welt des Plugins. |

Gibt bei Erfolg 0 zurück.

## world_delete

Entlädt und löscht eine leere dynamische Anvil-Welt samt Snapshot außerhalb des Ticks. Wiederhole den Aufruf nach `pending`. Die Vorlage bleibt unverändert. Bei `io_error` bleiben die Dateien im ursprünglichen Zustand.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 201 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_world_delete(uint64_t ctx, uint64_t world);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die dynamische Anvil-Welt des Plugins. |

Gibt bei Erfolg 0 zurück.

## terrain_top_y

Liest eine Spalte der aktuellen Höhenkarte eines vollständigen Chunks einer veröffentlichten Welt, auch außerhalb der aufrufenden Region. Ist der Chunk unvollständig, lautet das Ergebnis pending. Es wird kein Gelände geladen. Höhenkarten der Weltgenerierung sind unzulässig.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 225 | 1.5 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_terrain_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Zielwelt. |
| `x` | `i32` | X-Koordinate des Blocks innerhalb der Weltgrenzen. |
| `z` | `i32` | Z-Koordinate des Blocks innerhalb der Weltgrenzen. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | Die aktuelle Höhenkarte. |

Ergebnis: `i32`. Die Y-Koordinate über dem höchsten passenden Block.

## terrain_request

Merkt nach erfolgreichem Aufruf ein temporäres Ladeticket für einen Zielchunk vor. Es wird in einem späteren Tick wirksam und bewegt keinen Spieler. Ein erfolgreicher Aufruf garantiert noch keinen geladenen Chunk. Frage dazu wiederholt terrain_top_y oder terrain_block_get ab. Sobald ausstehende und aktive Tickets zusammen das serverweite Limit plugin-terrain-tickets erreichen, wird budget_exceeded zurückgegeben. Der Standardwert ist 16.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 226 | 1.5 | region, global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_terrain_request(uint64_t ctx, uint64_t world, int32_t x, int32_t z);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Zielwelt. |
| `x` | `i32` | X-Koordinate des Blocks innerhalb der Weltgrenzen. |
| `z` | `i32` | Z-Koordinate des Blocks innerhalb der Weltgrenzen. |

Gibt bei Erfolg 0 zurück.

## world_restore

Merkt die bedingte Wiederherstellung zusammengehöriger Blöcke, fallengelassener Gegenstände und Spielerslots vor. Erforderlich sind außerdem `action_audit` und ein Abonnement von `world_restore_result`. Zu Beginn des nächsten Ticks vergleicht der Server alle im Plan erwarteten Blöcke, Gegenstände und Slots mit dem Weltzustand. Anschließend ändert er entweder alle oder keinen davon. Würde die Menge eines Gegenstands zunehmen, lautet das Ergebnis `conflict`. Fehlerhafte Pläne oder Flags, durch die Behälter ihren Inhalt verlieren könnten, liefern `bad_argument`, Blöcke außerhalb der aufrufenden Region `out_of_region`. Bei mehr als 4,096 Einträgen oder 1 MiB pro Aufruf oder bei 256 ausstehenden Wiederherstellungen wird `budget_exceeded` zurückgegeben. Für `wrong_phase` gelten dieselben Bedingungen wie bei `block_set`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 230 | 1.5 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_restore(uint64_t ctx, uint64_t world, const uint8_t* plan_ptr, size_t plan_len, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt der aufrufenden Region. |
| `plan` | `bytes` | Der Plan als NBT-Compound. Siehe den Leitfaden zu Welten und Blöcken. |

Ergebnis: `i64`. Eine plugininterne Anfragenummer. Nur `world_restore_result` gibt Auskunft darüber, ob sich etwas geändert hat.

## world_changes_watch

Legt fest, welche Änderungen einer Welt dieses Plugin beobachtet. Solange mindestens ein Plugin die Welt beobachtet, protokolliert der Server in zeitlicher Reihenfolge alle Blockänderungen unabhängig von ihrer Ursache. Auf Wunsch erfasst er auch Änderungen am Inhalt von Behältern und anderen Blockentitäten sowie den Verbleib fallengelassener Gegenstände. Die Einstellung gilt ab dem nächsten Tick, ersetzt die bisherige Auswahl und bleibt beim Neuladen erhalten. Die Beobachtung endet beim Entladen oder Deaktivieren des Plugins. Lies die Änderungen mit `world_changes_read`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 258 | 1.11 | region, global, server, live | `action_audit` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_changes_watch(uint64_t ctx, uint64_t world, uint32_t kinds);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `kinds` | `u32` | 1 für Blöcke. Addiere 2 für Behälterslots und Blockentitätsdaten, 4 für fallengelassene Gegenstände und 8 für Rahmen, Gemälde, Rüstungsständer, Boote, Loren und Enderkristalle. Mit 0 beendest du die Beobachtung. Addiere ab API 1.42 den Wert 16 für jeden Slot in Rahmen, Rüstungsständern, Truhenbooten, Güter- und Trichterloren sowie Endertruhen. Das schließt 8 ein. Ein älterer Server lehnt 16 mit `bad_argument` ab. |

Gibt bei Erfolg 0 zurück.

## world_changes_read

Liest eine Seite der gespeicherten Änderungen einer beobachteten Welt, beginnend mit der ältesten. Andere Plugins können sie weiterhin lesen. Mit der angeforderten Startnummer bestätigt dieses Plugin, dass es alle früheren Änderungen verarbeitet hat. Sobald alle beobachtenden Plugins dies bestätigt haben, verwirft der Server diese Änderungen. Er hält höchstens 262.144 Änderungen oder 32 MiB vor. Darüber hinaus verwirft er die ältesten Einträge, die auf der Seite als verpasst zählen. Bei Serverstart, erneutem Laden der Welt oder Beginn der Beobachtung einer zuvor unbeobachteten Welt beginnt ein neues Protokoll. Bei einer Nummer aus einem früheren Protokoll beginnt die Seite mit der ältesten verfügbaren Änderung und meldet 9.223.372.036.854.775.807 verpasste Änderungen, da die tatsächliche Anzahl unbekannt ist. Beobachtet dieses Plugin die Welt noch nicht, lautet das Ergebnis `not_found`. Darf der Aufruf die Welt nicht lesen, lautet es `wrong_phase`. Eine Seite enthält auch Arten von Änderungen, die nur ein anderes Plugin angefordert hat, und spätere Server können weitere Arten hinzufügen. Überspringe daher Arten, die du nicht kennst.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 259 | 1.11 | region, global, server, live | `action_audit` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_changes_read(uint64_t ctx, uint64_t world, int64_t from, int32_t most, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `from` | `i64` | Nummer der ersten zu lesenden Änderung gemäß der letzten Seite oder 0 für die älteste verfügbare Änderung, ohne verpasste Änderungen zu zählen. |
| `most` | `i32` | Höchstzahl der zu lesenden Änderungen von 1 bis 16,384. Eine Seite umfasst höchstens 1 MiB oder eine einzelne größere Änderung. |

Ergebnis: `bytes`. Im Little-Endian-Format folgen die `i64`-Startnummer für den nächsten Abruf, die `i64`-Nummer der ersten Änderung dieser Seite, die `i64`-Anzahl verpasster und die `i64`-Anzahl ausstehender Änderungen sowie die beiden `i32`-Anzahlen für Änderungen und Ursachen. Jede Änderung umfasst 56 Bytes. Auf die Spielzeit (`i64`) folgen x, y und z (`i32`), alter und neuer Blockzustand (`u32`), Slot (`i32`) oder -1 und Art (`i32`). Die Arten sind 0 Block, 1 Blockentitätsdaten, 2 Slot, 3 fallengelassener Gegenstand, 4 Aufnahme durch Spieler, Mob oder Trichter, 5 Zusammenführung mit einem anderen Stapel, 6 Verlust, 7 Platzierung eines Rahmens, Gemäldes, Rüstungsständers, Boots, einer Lore oder eines Enderkristalls, 8 Entfernung eines solchen Objekts und 9 Slot einer Entität oder Endertruhe. Es folgen der `i32`-Index der Ursache, die `i32`-Längen der Daten vor und nach der Änderung sowie 8 Nullbytes. Jede Ursache enthält den Ursachencode (`i32`), Flags (`i32`, 1 für vorhandenen Akteur, 2 für vorhandenen Ort), die UUID des Akteurs als zwei `i64`-Werte, die Ursprungskoordinaten x, y und z (`i32`), dann Entitätstyp und Plugin-ID jeweils mit `i32`-Länge und UTF-8-Daten. Anschließend folgen in derselben Reihenfolge die NBT-Daten vor und nach jeder Änderung. Bei Gegenständen ist der Nachher-Wert der Stapel. Der Vorher-Wert enthält zwei UUIDs aus je zwei `i64`-Werten. Auf die eigene UUID folgt bei Art 3 die UUID des Spielers oder Mobs, der den Gegenstand geworfen hat, bei Art 5 die des Zielstapels, sonst Nullen. Zusätzlich zu den Ursachen aus `world_guards_set` gelten 0 Sonstiges, 1 Spieler, 2 Plugin, 3 Befehl mit dem ausführenden Spieler als Akteur, 19 Trichter, 28 Redstone, 29 Portal und 30 zu lange liegen gebliebener Gegenstand. Bei den Arten 7 und 8 wird die UUID der Entität wie bei einem Gegenstand angegeben. Ihre Daten bilden den Nachher-Wert. Bei Art 9 enthält der Vorher-Wert die UUID des Inhabers als zwei `i64`-Werte, dessen Entitätstyp mit `i32`-Länge und UTF-8-Daten und danach den Stapel als NBT, leer für keinen Stapel. Der Nachher-Wert ist der Stapel. Inhaber einer Endertruhe ist ihr Spieler, an seinem aktuellen Ort und mit dem Typ `minecraft:player`. Ein Rahmen hat Slot 0. Seine Blockzustände geben an, wie weit der Gegenstand vorher und nachher gedreht ist, von 0 bis 7. Die Slots eines Rüstungsständers sind 0 Haupthand, 1 Zweithand, 2 Füße, 3 Beine, 4 Brust und 5 Kopf. Hast du 16 angefordert, steht der Inhalt einer zerstörten Entität in den Daten ihrer Änderung der Art 8 und ergibt keine eigenen Änderungen.

## world_guards_set

Ersetzt die Schutzbereiche dieses Plugins in einer Welt. Auf jedem Thread, der die Welt aktualisiert, setzt der Server die Verbote selbst durch, ohne das Plugin aufzurufen. Das gilt auch, wenn ein Fehler oder eine Budgetüberschreitung das Plugin deaktiviert. Die Bereiche gelten ab dem nächsten Tick, bis sie ersetzt werden oder das Plugin entladen wird. Sie überstehen ein Neuladen und einen Neustart, werden mit der Welt gespeichert und sind schon vor dem ersten Tick wirksam. Bei fehlendem Plugin warten sie auf dessen Rückkehr. Unter den Bereichen eines Plugins entscheidet für jede Ursache die Regel mit der höchsten Priorität. Bei Gleichstand hat ein Verbot Vorrang. Kein Plugin kann das Verbot eines anderen aufheben. Für Blockänderungen gelten folgende Ursachencodes. 2 Änderungen durch ein anderes Plugin, 3 Änderungen durch Befehle, 4 TNT, 5 Creeper, 6 Feuerbälle, 7 Wither, 8 andere Explosionen, 9 Feuerausbreitung, 10 Verbrennen von Blöcken, 11 Entzündung durch Lava, 12 Blitzschlag, 13 Wasser, 14 Lava, 15 Umwandlung von Lava oder Wasser in Stein oder Eis, 16 Kolben, 17 fallende Blöcke, 18 Werfer, 20 Mobs, 21 Wachstum auch durch Knochenmehl, 22 Ausbreitung von Gras, Pilzen und Sculk, 23 Absterben von Laub, Korallen, Gras und Nylium, 24 Bildung von Schnee und Eis, 25 Schmelzen von Schnee und Eis, 26 Austrocknen von Ackerboden und 27 Verwitterung von Kupfer. Code 29 betrifft das Entzünden eines Netherportals. Ein Verbot an einer Stelle im Rahmen verhindert das ganze Portal. Als Ursprung gilt das Feuer. Vier weitere Codes betreffen andere Vorgänge. 32 steht für Schaden zwischen Spielern, wenn mindestens einer im Bereich ist, 33 für natürliches Spawnen von Mobs oder Spawnen durch Spawner, 34 für jeglichen Schaden an Spielern und 35 für Schäden durch Geschosse, Mobs oder Explosionen an Rahmen, Gemälden, Rüstungsständern, Fahrzeugen und Enderkristallen. Bei den folgenden Spieleraktionen gelten Verbote nur für Nichtmitglieder. 36 Abbau von Blöcken und Entfernen hängender Entitäten, Rüstungsständer und Fahrzeuge, 37 Platzieren oder Ändern dieser Objekte, 38 Benutzen von Türen, Knöpfen, Hebeln, Betten und Arbeitsstationen, 39 Öffnen von Behältern, wobei Bücher auf Lesepulten lesbar bleiben, 40 Interaktion mit Mobs und Fahrzeugen, 41 Verletzen von Tieren, 42 Verletzen von Monstern, 43 Zertreten von Ackerboden, Schildkröteneiern und Eis, 44 Auslösen von Druckplatten, Stolperdrähten und großen Tropfblättern, 45 Betreten und 46 Verlassen des Bereichs zu Fuß, reitend, durch ein Portal oder durch ein anderes Plugin, 47 Fallenlassen und 48 Aufheben von Gegenständen sowie 49 Teleportation mit Enderperle oder Chorusfrucht aus dem Bereich oder in ihn hinein. Auch 53 gilt nur für Nichtmitglieder und erfasst die Ankunft per Teleportbefehl, beim Beitritt oder beim Respawn. Wer dort beitreten oder respawnen würde, landet am Weltspawn, selbst wenn dort ebenfalls ein Verbot gilt. Schüsse eines Spielers auf Blöcke werden ihm auch nach seinem Weggang zugerechnet. Dasselbe gilt, wenn sein Reittier oder Fahrzeug einen Auslöser aus 44 aktiviert. Schüsse von Werfern oder Mobs und fallengelassene Gegenstände werden niemandem zugerechnet. Mitglieder sind auch von 2 und 3 ausgenommen. Eigene Schutzbereiche schränken das Plugin selbst nie ein. Die übrigen Codes gelten auch für Mitglieder. 50 Fallschaden an Spielern, 51 Schaden durch Mobs an Spielern, 52 Spawnen von Monstern, wo andere Mobs spawnen dürfen, 54 Heilung durch Nahrung oder im Schwierigkeitsgrad Friedlich und 55 Zunahme des Hungers. Sowohl 2 als auch 3 erfassen das Hinzufügen, Bewegen, Verletzen und Entfernen von Entitäten außer Spielern sowie Änderungen an ihren Daten und Gegenständen. Eine verhinderte Explosion verschont im Bereich auch Rahmen, Gemälde, Rüstungsständer, Fahrzeuge und fallengelassene Gegenstände. Ein Bereich mit einer Typenliste legt alles nur für diese Typen oder für alle außer diesen fest und überlässt den Rest den Bereichen darunter. Er darf folgende Codes nennen. Bei 4 bis 8 zählt die explodierende Entität, die es bei einem Bett oder Seelenanker nicht gibt, bei 20 der Mob, bei 21, 22, 23 und 25 der Block, der wächst, sich ausbreitet, abstirbt oder schmilzt, oder was an seiner Stelle entsteht, bei 24 das, was sich bildet, bei 33 und 52 der Mob, bei 35 und 40 bis 42 die Entität und bei 36 der abgebaute Block oder die entfernte Entität. Bei 37 zählt der platzierte oder geänderte Block, die platzierte oder geänderte Entität oder der benutzte Gegenstand, sofern er eine Rolle spielt. Beim Einstellen eines Verstärkers, beim Pflücken von Beeren und beim Drehen des Inhalts eines Rahmens spielt er keine. Bei 38, 39, 43 und 44 zählt der Block oder die geöffnete Entität und bei 49 der Gegenstand. Ein Name gilt in jeder Registry, die ihn enthält. Ein nirgends vorhandener Name betrifft nichts. Ein Tag umfasst auch nach `/reload` seinen jeweils aktuellen Inhalt. Bereiche mit derselben Nummer gelten für alles, was von außen kommt, als ein Ort. Fehlerhafte Bereiche, zu lange Anzeigetexte oder Listen und andere Ursachencodes liefern `bad_argument`, ebenso Codes ohne Bezug zu einem Typ in einem Bereich mit Typenliste. Eine Nachricht als Textkomponente schlägt wie bei `player_send` fehl. Bytes, die kein NBT sind, liefern `bad_layout`, NBT-Daten, die keine Komponente bilden, `bad_argument`, und solange der Server noch keine Komponente lesen kann, lautet das Ergebnis `wrong_phase`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 260 | 1.11 | region, global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_guards_set(uint64_t ctx, uint64_t world, const uint8_t* boxes_ptr, size_t boxes_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `boxes` | `bytes` | Little-Endian-Format mit höchstens 65.536 Schutzbereichen und 8 MiB. Eine leere Liste hebt den Schutz auf. Zuerst folgen die Anzahlen der Bereiche, Gruppen, Eckpunkte und Nachrichten (je `u32`), die von allen Verboten ausgenommene Gruppe (`u32`) und die Anzahl der Listen (`u32`). Jeder Bereich belegt anschließend 80 Bytes. Auf die kleinsten x-, y- und z-Werte (`i32`) und die größten x-, y- und z-Werte (`i32`), jeweils einschließlich, folgen Priorität (`i32`), Mitgliedergruppe (`u32`), Index des ersten Eckpunkts des begrenzenden Polygons (`u32`) und Anzahl der Eckpunkte (`u32`, 3 bis 1.024 oder 0 für den ganzen Quader). Danach kommen die Nachricht bei Ablehnung (`u32`), die `u32`-Kennung für `player_boxes_changed` oder 0 und drei `u64`-Masken mit je einem Bit pro Ursache (`1 << cause`). Die Masken stehen der Reihe nach für verbotene, erlaubte und nur bei Ursprung außerhalb des Bereichs verbotene Ursachen. Die letzte Maske darf weder 2 noch 3 noch Werte ab 36 enthalten. Es folgen die `u32`-Liste der Mobs für 33 und 52 oder 0 für alle, die `u16`-Liste der Typen, für die alle Festlegungen des Bereichs gelten, und die `u16`-Nummer der Bereiche, mit denen er einen Ort bildet, oder 0. Die Typenliste muss eine der ersten 4.096 sein. Addiere 32.768 für alle außer diesen Typen oder gib 0 für alles an. Vor 1.40 standen anstelle dieser beiden Werte 4 Nullbytes. Anschließend folgen die Gruppen mit je einer `u32`-Anzahl, 4 Nullbytes und den Spieler-UUIDs als je zwei `i64`-Werte, die Eckpunkte mit x und z als `i32`-Werten, die Nachrichten mit `u32`-Länge und UTF-8-Daten (höchstens 65.535 Bytes in Modified UTF-8) und die Listen mit `u32`-Anzahl und IDs im Nachrichtenformat. Seit 1.40 kann eine Nachricht bei gesetztem höchstem Bit der Länge stattdessen aus höchstens 64 KiB NBT-Daten einer Textkomponente bestehen, wie `player_send` sie entgegennimmt. Listen für Mobs enthalten Entitätstypen, Listen für Typen Blöcke, Entitätstypen und Gegenstände oder nach einem `#` deren Tags. Verwende `types`, um eigene Mobs eines Plugins vor Angriffen durch Spieler zu schützen. Wie in 1.0 schützen Bereiche ohne `types` Objekte mit `pickable` über `ACT_BREAK` und `ACT_PLACED_HURT` weiterhin vor direkten Treffern und Projektilen. Tags und Namen wie `:bat` gelten nur in `types`. Die alte Liste `mobs` nimmt weiterhin Entitätstyp-IDs nur für das Spawnen entgegen. Zum Limit von 65.536 Namen pro Aufruf zählen nur Listen, die `types` verwendet. Jede gemeinsam genutzte Liste zählt einmal. Gruppen, Nachrichten und Listen werden ab 1 gezählt. 0 steht für keinen Eintrag. |

Gibt bei Erfolg 0 zurück.

## world_edit

Merkt eine Bearbeitung beliebig vieler Blöcke, Biome und Entitäten an beliebigen Stellen einer Welt vor. Ab dem nächsten Tick werden die Blöcke in der angegebenen Reihenfolge geändert, höchstens `rate` pro Tick. Benötigte Chunks werden bei Bedarf geladen. Die Bearbeitung läuft auch nach dem Entladen des Plugins weiter. Ersetzte Blöcke lassen unabhängig von ihrem Inhalt nichts fallen. Weicht ein Block vom erwarteten Zustand ab oder verbietet ein Schutzbereich eines anderen Plugins die Änderung, bleibt der Block unverändert und zählt als Konflikt. Mit `world_edit_read` verfolgst du den Fortschritt und erhältst die Zeilen zum Rückgängigmachen. Der Server vermerkt das Plugin und `actor` als Ursache. Beim Serverstopp laufende Bearbeitungen werden später nicht fortgesetzt. Fehlt Platz für weitere Rückgängig-Zeilen, stoppt die Bearbeitung. Setze Bit 30 in `flags`, damit du in beiden Fällen die bis dahin erfolgten Änderungen rückgängig machen kannst. Eine Bearbeitung mit diesem Bit stoppt auch, wenn ihr Plugin deaktiviert wird. Ist kein Platz mehr für ihre Zeilen, wartet sie bis zu eine Minute darauf, dass das Plugin weiterliest. Kann eine Bearbeitung mit Rückgängig-Zeilen die NBT-Daten einer Blockentität nicht schreiben, lässt sie den Block unverändert und zählt einen Fehlschlag. Nur mit Bit 30 überspringt sie auch Blöcke und Entitäten, deren Rückgängig-Zeile zusammen mit dem 64 Byte großen Seitenkopf 1 MiB überschreiten würde, und zählt dafür jeweils einen Fehlschlag. Sind für dieses Plugin in der Welt bereits 64 MiB an Bearbeitungen und Rückgängig-Zeilen gespeichert, lautet das Ergebnis `budget_exceeded`. Fehlerhafte Zeilen, unbekannte Blockzustände oder Höhen außerhalb der Welt liefern `bad_argument`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 261 | 1.11 | region, global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_edit(uint64_t ctx, uint64_t world, uint32_t flags, int32_t rate, int64_t actor_most, int64_t actor_least, const uint8_t* rows_ptr, size_t rows_len, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `flags` | `u32` | `BLOCK_UPDATE_*`-Flags pro Block wie bei `block_set`. Bei gesetztem Bit 31 werden keine Rückgängig-Zeilen gespeichert. Mit Bit 30 liefert `world_edit_read` sie ab API 1.31 schon während der Bearbeitung. Es lässt sich nicht mit Bit 31 kombinieren. Ein älterer Server lehnt es mit `bad_argument` ab. |
| `rate` | `i32` | Maximale Anzahl der pro Tick zu ändernden Blöcke von 1 bis 65,536. Für alle Bearbeitungen einer Welt gilt ein gemeinsames Limit von 65,536. Je acht unverändert gelassene Blöcke zählen wie einer. |
| `actor_most` | `i64` | Die höherwertige Hälfte der UUID des Spielers, für den die Bearbeitung erfolgt, oder 0. |
| `actor_least` | `i64` | Die niederwertige Hälfte oder 0. |
| `rows` | `bytes` | Die Blockdaten sind im Little-Endian-Format kodiert. Auf x, y und z (`i32`) folgen der erwartete aktuelle Zustand (`u32`, 0xFFFFFFFF für beliebige Zustände), der Zielzustand (`u32`), die Länge der Blockentitätsdaten (`i32`) und die Daten als NBT-Compound. Negative Längen kennzeichnen andere Zeilentypen. -1 setzt eine Blockreihe nach Osten, gefolgt von der Blockanzahl (`i32`). -2 setzt ein Biom mit seiner Registry-ID als Zustand in übereinanderliegenden Zellen von 4 × 4 × 4 Blöcken. Der folgende `i32`-Wert gibt die Zellenzahl an. -3 fügt eine Entität hinzu, gefolgt von der `i32`-Länge ihrer NBT-Daten und den Daten selbst. -4 entfernt eine Entität samt allen Passagieren außer Spielern. Ihre UUID folgt als zwei `i64`-Werte. -6 setzt einen Quader. Auf 12 folgen die Größen nach Osten, oben und Süden als drei `i32`-Werte, zusammen höchstens 268.435.456 Blöcke. Die Bearbeitung geht Chunk für Chunk vor und innerhalb eines Chunks nach Osten, dann nach Süden und dann nach oben. -7 benennt eine Menge von Zuständen und -8 eine Mischung davon für die folgenden Zeilen dieses Aufrufs. Dabei steht eine Nummer von 0 bis 63 als x, 0 als y und z, dann die `i32`-Länge des Rests und 1 bis 4.096 Paare aus `u32`-Werten. Bei einer Menge sind das der erste und der letzte Zustand jedes Bereichs. Ihr erwarteter Zustand ist 0 für genau diese oder 1 für alle außer diesen, ihr Zielzustand 0. Bei einer Mischung sind es ein Zustand und seine Gewichtung von mindestens 1, insgesamt höchstens 2.147.483.647. Ihr erwarteter Zustand und ihr Zielzustand sind die untere und die obere Hälfte eines Seeds. Ein Block, eine Reihe oder ein Quader verwendet dann als erwarteten Zustand 0xC0000000 plus die Nummer einer Menge oder als Zielzustand 0xC0000000 plus die Nummer einer Mischung, jedoch nicht zusammen mit Blockentitätsdaten. Ein Block, der nicht zur Menge gehört, zählt als geprüft und nicht als Konflikt. Eine Mischung wählt allein anhand der Blockposition und des Seeds aus, in jeder Version gleich. Eine Menge oder Mischung zu benennen, zählt für `rate` so viele Blöcke, wie sie Paare enthält. Ab API 1.33 setzt -9 Slots des dortigen Behälters und lässt die anderen Slots und den Block unverändert. Nur gemeißelte Bücherregale, Plattenspieler und Lesepulte zeigen danach in ihrem Zustand an, was sie enthalten. Auf 0 als Zielzustand folgt die `i32`-Länge des Rests. Danach folgen für jeden der 1 bis 256 Slots, von denen keiner doppelt vorkommen darf, seine `i32`-Nummer, die `i32`-Länge des darin erwarteten Stapels oder -1 für einen beliebigen, die `i32`-Länge des einzusetzenden Stapels und beide Stapel als NBT-Compounds ohne Slot, wie `world_changes_read` sie liefert, oder leer für keinen Stapel. Slot -1 steht für das, was die Blockentität außer Gegenständen speichert, etwa den Text eines Schilds oder die Schallplatte eines Plattenspielers. Jeder Slot zählt wie ein Block. Eine Beutetabelle in Slot -1 schlägt fehl, da die Beute den gesamten Inhalt des Behälters ersetzen würde. Ein Slot mit anderem als dem erwarteten Inhalt ist ein Konflikt. Dasselbe gilt für alle Slots, wenn dort keine Blockentität vorhanden oder die Beutetabelle noch nicht ausgewertet ist. Ein Slot, der den Stapel nicht behalten würde, schlägt fehl. Ein so gesetzter Stapel gilt weder als erzeugter noch als verlorener Gegenstand, daher fragt kein Ereignis danach. -5 platziert die folgenden Zeilen bis zur nächsten -5. Die Länge ist 0, der erwartete Zustand ein `BlockMirror` und der Zielzustand ein `BlockRotation`. Die Zeilen werden gespiegelt, dann um den Block bei 0, 0, 0 gedreht und dann um x, y und z dieser Zeile verschoben. Das gilt auch für Blockzustände und Entitäten. Beim Umdrehen auf den Kopf bleiben Entitäten außer Rahmen und Gemälden aufrecht. Biome kommen in die Zelle, in der die Ecke ihrer Zelle landet. Ein erwarteter Zustand wird wie angegeben verglichen, und -4 bleibt unverändert. Eine solche Zeile darf zusätzlich zu 1 MiB hinzukommen. Ein älterer Server lehnt eine Bearbeitung mit einem dieser Zeilentypen mit `bad_argument` ab. |

Ergebnis: `i64`. Die Nummer der Bearbeitung.

## world_edit_read

Liefert den Fortschritt einer Bearbeitung dieses Plugins und nach Abschluss die Zeilen zum Rückgängigmachen, beginnend mit dem zuletzt geänderten Block. Bei `world_copy` erhältst du stattdessen die kopierten Daten. Übergib die Rückgängig-Zeilen an `world_edit`. Jede Zeile setzt den von der Bearbeitung hinterlassenen Blockzustand voraus, sodass spätere Änderungen erhalten bleiben. Eine mit Bit 30 in `flags` vorgemerkte Bearbeitung oder eine Kopie mit 4 in `kinds` liefert ihre Zeilen auch während der Ausführung, und zwar in der Reihenfolge ihrer Entstehung. Zum Rückgängigmachen brauchst du diese Zeilen also von der letzten bis zur ersten. Eine Zeile ändert sich nicht mehr, sobald sie lesbar ist. Die Zeilen eines Ticks sind ab dessen Paketphase lesbar. Liest du eine solche Bearbeitung ab einer Nummer über 0, bestätigt dieses Plugin, dass es die Zeilen davor hat. Bei erfolgreichem Aufruf verwirft der Server sie, und sie zählen nicht mehr zu den 64 MiB. Ein Abruf ab einer Stelle vor der ersten noch vorhandenen Zeile liefert keine Zeilen, sondern nur die Nummer, ab der es weitergeht. Solange der Server ohne Spieler pausiert, wartet eine solche Bearbeitung, da kein Plugin aufgerufen wird. Beendete Bearbeitungen bleiben 12.000 Ticks gespeichert. Für andere Bearbeitungen und im Tick der Vormerkung lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 262 | 1.11 | region, global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_edit_read(uint64_t ctx, uint64_t world, int64_t edit, int64_t from, int32_t most, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `edit` | `i64` | Die Nummer der Bearbeitung. |
| `from` | `i64` | Anzahl der zu überspringenden Zeilen gemäß der letzten Seite oder 0. |
| `most` | `i32` | Maximale Anzahl zu lesender Rückgängig-Zeilen von 0 bis 65.536. Eine Seite umfasst höchstens 1 MiB. Nur Bearbeitungen und Kopien, die ihre Zeilen nicht schon während der Ausführung liefern, können eine einzelne größere Zeile zurückgeben. |

Ergebnis: `bytes`. Im Little-Endian-Format folgen der `i32`-Status (0 wartend, 1 läuft, 2 abgeschlossen, 3 gestoppt), die `u32`-Anzahl der Konflikte durch Schutzbereiche anderer Plugins, die bei ihrem Höchstwert stehen bleibt (die Bytes 4 bis 7 sind null, sofern die Bearbeitung nicht Bit 30 unter API 1.31 oder neuer verwendet), und danach als `i64`-Werte die Anzahl der geprüften Blöcke, die Gesamtzahl der Blöcke, die Anzahl geänderter Blöcke, Konflikte und Fehlschläge, die beim nächsten Abruf zu überspringende Zeilenzahl und die Gesamtzahl der Rückgängig-Zeilen einschließlich der verworfenen. Danach folgen die Rückgängig-Zeilen im Format von `world_edit`.

## world_edit_end

Stoppt eine laufende Bearbeitung dieses Plugins zu Beginn des nächsten Ticks und behält die Zeilen zum Rückgängigmachen der bisherigen Änderungen. Eine bereits beendete Bearbeitung wird stattdessen freigegeben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 263 | 1.11 | region, global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_edit_end(uint64_t ctx, uint64_t world, int64_t edit);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `edit` | `i64` | Die Nummer der Bearbeitung. |

Gibt bei Erfolg 0 zurück.

## world_copy

Merkt das Kopieren eines beliebigen Quaders der Welt in das Zeilenformat von `world_edit` vor. Ab dem nächsten Tick werden pro Tick höchstens `rate` Blöcke gelesen und die benötigten Chunks nacheinander bei Bedarf geladen. Mit `world_edit_read` verfolgst du den Fortschritt und erhältst nach Abschluss die Zeilen in Kopierreihenfolge. Mit `world_edit_end` gibst du die Kopie frei. Spätere Änderungen an bereits kopierten Stellen fehlen in der Kopie. Addiere zum Einfügen an anderer Stelle denselben Versatz zu jeder Zeilenposition oder stelle den Zeilen ab API 1.34 eine Zeile -5 voran, die sie auch spiegeln und drehen kann. Sobald die Kopie zusammen mit den Bearbeitungen dieses Plugins 64 MiB überschreiten würde, stoppt sie. Lies eine größere Kopie deshalb mit 4 in `kinds` schon während der Ausführung. Mit 4 in `kinds` stoppt die Kopie vor einer Zeile, die zusammen mit dem 64 Byte großen Seitenkopf 1 MiB überschreiten würde. Bei mehr als 268.435.456 Blöcken oder fehlendem Speicherplatz lautet das Ergebnis `budget_exceeded`, bei vertauschten Ecken oder einem Quader außerhalb der Welt `bad_argument`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 264 | 1.11 | region, global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_copy(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint32_t kinds, int32_t rate, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Der Quader einschließlich beider Eckpunkte. |
| `kinds` | `u32` | Zusätzlich zu Blöcken und Blockentitätsdaten kopieren. 1 steht für Biome, 2 für alle Entitäten außer Spielern. Addiere ab API 1.31 den Wert 4, um die Zeilen schon während der Ausführung zu lesen, wie bei `world_edit_read` beschrieben. Ein älterer Server lehnt ihn mit `bad_argument` ab. |
| `rate` | `i32` | Maximale Anzahl der pro Tick zu lesenden Blöcke von 1 bis 65,536. Für Bearbeitungen und Kopien einer Welt gilt ein gemeinsames Limit von 65,536. |

Ergebnis: `i64`. Die Nummer der Kopie, wie bei einer Bearbeitung.

## particle_show

Zeigt beliebige Vanilla-Partikel mit den Optionen von `/particle` an, etwa der Farbe für `minecraft:dust` oder dem Block für `minecraft:block`. Ohne Angabe von `player` muss die Position in der aufrufenden Region liegen. Die Funktion gibt `bad_argument` zurück, wenn Vanilla den Typ oder die Optionen nicht lesen kann oder sich ein Gegenstand nicht senden lässt, und `unsupported` für einen von einem Plugin registrierten Partikeltyp.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 276 | 1.18 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_particle_show(uint64_t ctx, uint64_t world, const uint8_t* particle_ptr, size_t particle_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed, uint32_t flags, uint64_t player);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `particle` | `bytes` | Ein unbenanntes binäres NBT-Compound mit `type` und den Optionen des Typs wie bei `/particle`. |
| `at` | [`layout:Vec3`](types.md#vec3) | Der Mittelpunkt. |
| `spread` | [`layout:Vec3`](types.md#vec3) | Die Streuung entlang jeder Achse. |
| `count` | `i32` | Die Anzahl. Bei 0 bewegt sich ein einzelnes Partikel in Richtung `spread` mit der Geschwindigkeit `speed`. |
| `speed` | `f32` | Die Geschwindigkeit. |
| `flags` | [`enum:ParticleFlag`](types.md#particleflag) | `ParticleFlag`-Bits oder 0. Andere Bits führen zu `bad_argument`. |
| `player` | [`handle:player`](README.md#handles) | Der einzige Empfänger. Er muss sich in dieser Region und in `world` befinden. Bei null erhalten alle Spieler im Umkreis von 32 Blöcken die Partikel, mit `force` im Umkreis von 512 Blöcken. Kann das Null-Handle sein. |

Gibt bei Erfolg 0 zurück.

## chunk_loaded

Prüft, ob ein Chunk einer geladenen Welt so weit geladen ist, dass sich seine Blöcke lesen lassen. Der Aufruf lädt selbst nichts. Fordere den Chunk mit `terrain_request` an.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 279 | 1.20 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_chunk_loaded(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `chunk_x` | `i32` | Die X-Koordinate des Chunks. |
| `chunk_z` | `i32` | Die Z-Koordinate des Chunks. |

Gibt 1 für ja und 0 für nein zurück.

## chunk_load

Lädt vor der Rückkehr den Chunk und erzeugt ihn bei Bedarf, damit seine Blöcke lesbar sind. Wie Paper wartet der Server darauf, ohne die Wartezeit auf die Plugin-Budgets anzurechnen. Kann der Server nicht warten, etwa bei einem Ereignis mitten im Tick einer Entität oder während ein Chunk geladen oder entladen wird, liefert der Aufruf 0. Das gilt auch, wenn der Tick bereits 15 Sekunden auf Dateien und Chunks der Plugins gewartet hat. Liegt `crash-hang-seconds` oder `max-tick-time` unter 25 Sekunden, verkürzt sich diese Frist. Der Chunk kann in einem späteren Tick verfügbar sein. Er wird nicht festgehalten und kann schon wenige Ticks später wieder entladen werden. Nur WebAssembly-Plugins können auf einen Chunk warten. Native Plugins erhalten bei einem ungeladenen Chunk `unsupported` und fordern ihn mit `terrain_request` an.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 291 | 1.20 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_chunk_load(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `chunk_x` | `i32` | Die X-Koordinate des Chunks. |
| `chunk_z` | `i32` | Die Z-Koordinate des Chunks. |

Gibt 1 für ja und 0 für nein zurück.

## world_uuid

Die UUID der Welt bleibt nach einem Neustart gleich. Sie stammt entweder aus der von Bukkit im Weltordner hinterlegten Datei `uid.dat` oder wird aus Seed und Dimension der Welt erzeugt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 295 | 1.20 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_uuid(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |

Ergebnis: [`layout:Uuid`](types.md#uuid). Die UUID.

## world_sound

Spielt für alle Spieler in Hörweite einen Sound ab. Die Benennung entspricht `player_sound`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 298 | 1.20 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_sound(uint64_t ctx, uint64_t world, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt dieser Region. |
| `sound` | `str` | Die Sound-ID. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | Der zugehörige Lautstärkeregler. |
| `at` | [`layout:Vec3`](types.md#vec3) | Die Position. |
| `volume` | `f32` | Lautstärke, 1 für normale Lautstärke. Werte über 1 erhöhen die Reichweite. |
| `pitch` | `f32` | Tonhöhe, 1 für die normale Tonhöhe. |

Gibt bei Erfolg 0 zurück.

## world_state

Liest Uhrzeit, Wetter, Schwierigkeitsgrad und Einstellungen einer geladenen Welt einschließlich der in diesem Aufruf über `world_set_*` gesetzten Werte. Sobald die neue Uhrzeit übernommen wird, richtet sich der Mond danach. `server_tick` liefert die gemeinsame Spielzeit aller Welten. Bei nicht geladener Welt lautet das Ergebnis `stale_handle`, während des Öffnens `pending` und nach fehlgeschlagenem Öffnen `io_error`. Ein Handle, das keine Welt bezeichnet, liefert `bad_handle`, ein Aufruf während des Ladens des Plugins `wrong_phase`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 422 | 1.23 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_state(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die geladene Welt. |

Ergebnis: [`layout:WorldState`](types.md#worldstate). Der Zustand der Welt.

## world_game_rule

Liest eine Spielregel einer geladenen Welt. Für `pvp`, `spawn_mobs` und `natural_health_regeneration` gibt die Funktion den Wert dieser Welt zurück, sofern ein Plugin ihn gesetzt hat. Bei unbekannter Regel oder deaktiviertem zugehörigem Experiment lautet das Ergebnis `not_found`, bei nicht geladener Welt `stale_handle`, während des Öffnens `pending` und nach fehlgeschlagenem Öffnen `io_error`. Ein Handle, das keine Welt bezeichnet, liefert `bad_handle`, ein Aufruf während des Ladens des Plugins `wrong_phase`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 423 | 1.23 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_game_rule(uint64_t ctx, uint64_t world, const uint8_t* rule_ptr, size_t rule_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die geladene Welt. |
| `rule` | `str` | Die ID der Regel, wie `minecraft:keep_inventory`. `minecraft:` kann ausgelassen werden. |

Ergebnis: `str`. `true`, `false` oder eine ganze Zahl wie in der Ausgabe von `/gamerule`.

## world_guards_read

Die Schutzbereiche dieses Plugins in einer Welt, etwa die nach einem Neustart noch vorhandenen. Der Aufruf liefert den aktuell gültigen Stand, also nicht das, was derselbe Aufruf gesetzt hat, und niemals die Bereiche eines anderen Plugins. Zusammengesetzt kannst du die Seiten unverändert an `world_guards_set` übergeben. Die Bereiche kommen nach absteigender Priorität und sonst in der ursprünglichen Reihenfolge, die Mitglieder jeder Gruppe nach UUID sortiert und Namen mit ihrem Namensraum. Ein Plugin ohne Bereiche in dieser Welt erhält Daten mit null Bereichen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 437 | 1.40 | region, global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_guards_read(uint64_t ctx, uint64_t world, int64_t from, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `from` | `i64` | Anzahl der zu überspringenden Bytes, zuerst 0 und danach so viele, wie bereits gelesen wurden. Lies alle Seiten in einem Aufruf, da jede den zu diesem Zeitpunkt gültigen Stand wiedergibt. |

Ergebnis: `bytes`. Im Little-Endian-Format folgen die `i64`-Gesamtzahl der Bytes und danach bis zu 1 MiB davon ab `from` im Format von `world_guards_set`. Hinter dem Ende folgen keine Daten.

## chunk_entities_loaded

Prüft, ob der Chunk vollständig geladen ist und seine Entitäten bereitstehen. Auch ein pausierter oder leerer Chunk kann bereit sein. Die Abfrage lädt keinen Chunk und stößt keinen Lesevorgang an. Sie bleibt falsch, wenn die gespeicherten Entitäten eines Chunks nicht gelesen werden können. Entitäten können auch verschwinden und neu gelesen werden, während der Chunk geladen bleibt. Prüfe und suche daher im selben Aufruf.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 482 | 1.94 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_chunk_entities_loaded(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `chunk_x` | `i32` | Die X-Koordinate des Chunks. |
| `chunk_z` | `i32` | Die Z-Koordinate des Chunks. |

Gibt 1 für ja und 0 für nein zurück.

## world_game_features

Listet die in einer geladenen Welt aktivierten Spielfunktionen auf.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 507 | 1.135 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_game_features(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die geladene Welt. |

Ergebnis: `bytes`. Eine NBT-Liste mit den IDs der Funktionen als Zeichenketten. Die Reihenfolge kann sich ändern.

## world_void_damage

Liest die Regel einschließlich der in diesem Aufruf vorgemerkten Änderungen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 527 | 1.148 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_void_damage(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die geladene Welt. |

Ergebnis: [`layout:WorldVoid`](types.md#worldvoid). Schaden durch die Leere für Lebewesen in einer geladenen Welt.

## world_set_void_damage

Merkt die Regel für die Tick-Grenze vor. Sie gilt bis zum Entladen der Welt. Negativer Schaden und nicht endliche Werte führen zu `bad_argument`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 528 | 1.148 | global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_set_void_damage(uint64_t ctx, uint64_t world, uint32_t enabled, float amount, double offset);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die geladene Welt. |
| `enabled` | `bool` | Ob die Leere Schaden verursacht. |
| `amount` | `f32` | Schaden pro Treffer vor den üblichen Schadensregeln. Bei null entfällt der Treffer. |
| `offset` | `f64` | Höhe relativ zur unteren Baugrenze. Negative Werte legen die Grenze für den Schaden darunter. Der Standardwert ist -64. Schaden entsteht erst unterhalb dieser Schwelle. |

Gibt bei Erfolg 0 zurück.

## world_sound_with

Wie `world_sound` mit optionalen Einstellungen. Eine feste Reichweite oder die, mit der ein Plugin den Sound registriert hat, ersetzt den von der Lautstärke abhängigen Radius. Nur Spieler innerhalb des Radius, ohne den Rand, erhalten den Sound. Der Client blendet ihn weiterhin je nach Lautstärke aus.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 533 | 1.151 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_sound_with(uint64_t ctx, uint64_t world, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, const uint8_t* options_ptr, size_t options_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt dieser Region. |
| `sound` | `str` | Die Sound-ID. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | Der zugehörige Lautstärkeregler. |
| `at` | [`layout:Vec3`](types.md#vec3) | Die Position. |
| `volume` | `f32` | Lautstärke, 1 für normale Lautstärke. Werte über 1 erhöhen die Reichweite. |
| `pitch` | `f32` | Tonhöhe, 1 für die normale Tonhöhe. |
| `options` | [`layout:SoundOptions`](types.md#soundoptions) | Optionale Einstellungen für Klangvariante, Kodierung und Hörweite. Ungenutzte Felder auf null setzen. |

Gibt bei Erfolg 0 zurück.

## world_clock

Liest eine laufende oder angehaltene Uhr dieser Welt einschließlich der in diesem Aufruf vorgemerkten Zeitänderungen. Ein ungültiger Schlüssel ergibt `bad_argument`, ein unbekannter `not_found`. `paused` ist die Pause der Uhr selbst und bleibt falsch, während `/tick freeze` die Uhren anhält. Eine entfernte Welt ergibt `stale_handle`, eine noch öffnende `pending`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 535 | 1.153 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_clock(uint64_t ctx, uint64_t world, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `name` | `str` | Ein Schlüssel aus `world_clock` oder eine leere Zeichenfolge für die Standarduhr. |

Ergebnis: `bytes`. Ein NBT-Verbund mit `name` (Zeichenfolge), `ticks` (Long), `fraction` und der eingestellten `rate` (Float) sowie den Byte-Flags `paused`, `advance_time`, `is_default` und `own_clocks`. Leer, wenn keine Uhr angegeben wurde und die Welt keine Standarduhr hat.

## terrain_request_batch

Fordert vorübergehende Ladetickets für alle Chunks oder keinen an. Dabei kann Gelände entstehen. Abonniere zuerst `terrain_result`. Das Ticketlimit gilt gemeinsam mit `terrain_request`. Das Limit gilt für den ganzen Server. Ein bereiter Chunk bleibt geladen, bis das Ergebnis zugestellt ist. Lädt das Plugin neu, entfällt das Ergebnis.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 537 | 1.154 | region, global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_terrain_request_batch(uint64_t ctx, uint64_t world, const uint8_t* chunks_ptr, size_t chunks_len, uint32_t flags, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Zielwelt. |
| `chunks` | `bytes` | Ein bis sechzehn Paare von Chunk-Koordinaten. Jeweils X und dann Z als `i32` in Little-Endian-Reihenfolge von -1875000 bis 1874999. |
| `flags` | `u32` | Bit 0 verlängert bereite Tickets innerhalb des Serverlimits. Andere Bits ergeben `bad_argument`. |

Ergebnis: `i64`. Eine positive Nummer für diese Anfrage. Das zugehörige `terrain_result` enthält sie ebenfalls.

## region_owns_chunks

Prüft, ob der aktuelle Aufruf für ein Rechteck von Chunks einschließlich beider Ecken zuständig ist. Die Grenzen müssen geordnet sein, in vorzeichenbehaftete 32-Bit-Blockkoordinaten passen und dürfen höchstens 1.024 Chunks umfassen. Lädt und reserviert keine Chunks.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 538 | 1.154 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_region_owns_chunks(uint64_t ctx, uint64_t world, int32_t min_x, int32_t min_z, int32_t max_x, int32_t max_z, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `min_x` | `i32` | Kleinste X-Koordinate der Chunks. |
| `min_z` | `i32` | Kleinste Z-Koordinate der Chunks. |
| `max_x` | `i32` | Größte X-Koordinate der Chunks. |
| `max_z` | `i32` | Größte Z-Koordinate der Chunks. |

Ergebnis: `bool`. Wahr im Serverbereich oder wenn alle Chunks zur Region gehören, auch vorübergehend zugewiesene. Falsch bei globalen und Live-Aufrufen.

## world_drop_item

Reiht den übergebenen Stapel als Gegenstandsentität ein, ohne ein Inventar zu ändern. Vor der Reservierung einer ID prüft der Server die Bindungen des Stapels und seines Inhalts sowie die Speicherbarkeit des Stapels. Für Geltungsbereich, Schutz und Abbruch gelten die Regeln von `entity_spawn`. Es werden keine Ereignisse für das Wegwerfen durch Spieler ausgelöst.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 584 | 1.169 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_drop_item(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, const uint8_t* stack_ptr, size_t stack_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `at` | [`layout:Vec3`](types.md#vec3) | Die Position in der Region des Aufrufers. |
| `stack` | `bytes` | Ein nicht leerer Stapel als NBT, höchstens 262144 Byte. |
| `settings` | `bytes` | Ein optionaler NBT-Verbund mit höchstens 1024 Byte. `Health`, `Age` und `PickupDelay` sind kurze Ganzzahlen, `Owner` und `Thrower` sind UUIDs. Die Wartezeit vor dem Aufheben beträgt standardmäßig zehn Ticks. |

Ergebnis: [`handle:entity`](README.md#handles). Die reservierte Entität. Wird das Erzeugen später abgelehnt, kann das Handle ungültig werden.

## world_set_biome_remap

Zeigt Spielern in der gewählten Welt andere Biome, indem Biom-IDs nur in den Paketen ersetzt werden. Die Tabelle gilt ab der Tick-Barriere und wird mit `chunks_biomes` an Spieler gesendet, die dort Chunks haben. Alle Paare gelten gleichzeitig, sodass sich zwei Biome vertauschen lassen. Steht eine `from_id` mehrmals darin, zählt die letzte. Eine Welt hat nur eine Tabelle: Eine neue ersetzt die alte, auch die eines anderen Plugins, das davon nichts erfährt und dessen Tabelle nicht zurückkommt. Gespeicherte Chunks ändern sich nie, und die Tabelle verschwindet, wenn ihr Plugin entladen oder deaktiviert wird. Ein leerer Puffer oder einer, der nichts ändert, löscht die Tabelle dieses Plugins. Jede Änderung sendet jedem Spieler dort die Biome aller seiner Chunks, also nicht in jedem Tick ändern. Chunks, die mehr als 33 Chunks vom Spieler entfernt sind, können ihre bisherigen Biome behalten, bis sie erneut gesendet werden. Gibt `bad_argument` zurück, wenn `pairs` länger als 65.536 Bytes ist, kein Vielfaches von 8 Bytes ist oder eine ungültige Biom-ID enthält.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 611 | 1.178 | global, server, live | `virtual` | `virtual` | versionsunabhängig |

```c
int32_t calcite_v1_world_set_biome_remap(uint64_t ctx, uint64_t world, const uint8_t* pairs_ptr, size_t pairs_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die geladene Welt. |
| `pairs` | `bytes` | Gepackte Little-Endian-Paare `[u32 from_id, u32 to_id]` von Laufzeit-Biom-IDs, höchstens 8.192. Eine ID sind die unteren 32 Bit des Handles aus `id_resolve`. |

Gibt bei Erfolg 0 zurück.

## world_clear_biome_remap

Löscht an der Tick-Barriere die Biom-Tabelle, die dieses Plugin mit `world_set_biome_remap` für die gewählte Welt gesetzt hat, und sendet Spielern mit Chunks dort wieder die echten Biome. Die Tabelle eines anderen Plugins bleibt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 612 | 1.178 | global, server, live | `virtual` | `virtual` | versionsunabhängig |

```c
int32_t calcite_v1_world_clear_biome_remap(uint64_t ctx, uint64_t world);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die geladene Welt. |

Gibt bei Erfolg 0 zurück.

## world_feature_preview

Merkt vor, ein Feature wie `minecraft:oak` an einer beliebigen Position einer Welt zu erproben, ohne die Welt zu ändern. Dafür werden die neun Chunks um die Position geladen, und pro Welt wird höchstens ein Feature je Tick erprobt. Mit `world_edit_read` verfolgst du den Fortschritt und erhältst die Blöcke und Blockentitätsdaten, die es setzen würde, als Zeilen für `world_edit`. Mit `world_edit_end` gibst du die Vorschau frei. Jede Zeile erwartet den bisherigen Block. Über `world_edit` eingereicht, beachten die Zeilen deshalb die Schutzbereiche anderer Plugins, lassen sich rückgängig machen und überschreiben nichts, was sich seither geändert hat. Features aus Datenpaketen und Feature-Typen von Plugins funktionieren ebenfalls. Derselbe Seed liefert in einer unveränderten Welt dieselben Zeilen. Die Zeilen enthalten nicht alles, was `/place feature` tut: Entitäten fehlen und werden als fehlgeschlagen gezählt, Block-Ticks und Nachbar-Updates fehlen ebenfalls. Ein unbekanntes Feature endet gestoppt mit -1 in `failed`, eines, das mittendrin fehlschlägt, mit -2, beide ohne Zeilen. Steht dort bei einem gestoppten 0 oder mehr, hat der Platz nicht gereicht und die Zeilen sind unvollständig. Eines, das keinen Platz findet, endet als fertig, meist ohne Zeilen. Gibt `bad_argument` für eine ID ohne Namensraum oder eine Position außerhalb der Welt zurück und `budget_exceeded`, wenn kein Platz mehr frei ist oder schon 64 Vorschauen des Plugins in dieser Welt warten.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 615 | 1.186 | region, global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_feature_preview(uint64_t ctx, uint64_t world, const uint8_t* feature_ptr, size_t feature_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `feature` | `str` | Die ID des Features, wie `/place feature` sie annimmt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Wo es erprobt wird. |
| `seed` | `i64` | Der Seed für seine Zufallsentscheidungen. |

Ergebnis: `i64`. Die Nummer der Vorschau, wie bei einer Bearbeitung.

## world_template_list

Die Weltvorlagen, die der Serverbetreiber in `world-templates` abgelegt hat und die `world_create` als `source` annimmt. Jede Zeile enthält den Namen, ein Leerzeichen und den Zeitpunkt der letzten Änderung des Ordners `region` in Unix-Millisekunden, die neueste zuerst. Spätere Versionen können nach einem weiteren Leerzeichen mehr anhängen, lies den Zeitpunkt also nur bis zum nächsten. Er gibt an, wann in dem Ordner zuletzt Dateien hinzukamen oder entfernt wurden. Ein an Ort und Stelle aktualisiertes Backup behält deshalb den alten. Betreiber können dort Backups ablegen, aus denen ein Plugin wiederherstellt. Jeder Aufruf liest vom Datenträger, also nicht in jedem Tick aufrufen. Listet höchstens 4.096 Vorlagen, bei mehr nicht unbedingt die neuesten, und lässt Ordner aus, die keinen Ordner `region` enthalten oder deren Namen `source` nicht annimmt. Gibt `unsupported` zurück, wenn kein Ordner eingestellt ist, `io_error`, wenn er nicht lesbar ist, und `budget_exceeded`, wenn Plugins in diesem Tick zu lange auf Dateien gewartet haben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.186 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_world_template_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `str`. Die Zeilen, leer, wenn es keine gibt.

## world_regenerate

Ersetzt vor der Neuerzeugung der leeren Welt den Schnappschuss. Einstellungen bleiben gleich. Wie bei `world_snapshot` abfragen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.188 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_world_regenerate(uint64_t ctx, uint64_t world);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die dynamische Anvil-Welt des Plugins. |

Gibt bei Erfolg 0 zurück.

## world_set_game_rule

Speichert die Regel am Tickende nur für diese Dimension.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 619 | 1.189 | global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_set_game_rule(uint64_t ctx, uint64_t world, const uint8_t* rule_ptr, size_t rule_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Geladene Welt. |
| `rule` | `str` | Nur `minecraft:natural_health_regeneration`. |
| `value` | `str` | `true`, `false` oder leer zum Vererben. |

Gibt bei Erfolg 0 zurück.

## world_set_border_effects

Setzt Warnungen und Schaden gemeinsam. Alle Werte müssen endlich und nicht negativ sein.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 620 | 1.189 | global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_set_border_effects(uint64_t ctx, uint64_t world, int32_t distance, int32_t ticks, double buffer, double damage);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Geladene Welt. |
| `distance` | `i32` | Warnabstand in Blöcken. |
| `ticks` | `i32` | Warnzeit in Ticks. |
| `buffer` | `f64` | Sicherer Abstand außerhalb in Blöcken. |
| `damage` | `f64` | Schaden pro Block danach. |

Gibt bei Erfolg 0 zurück.

## recovery_watch

Startet oder beendet die Aufzeichnung des Wiederherstellungsverlaufs für dieses Plugin.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 639 | 1.192 | region, global, server, live | `recovery_history` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_recovery_watch(uint64_t ctx, uint32_t enabled);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `enabled` | `bool` | true zum Starten, false zum Beenden. |

Gibt bei Erfolg 0 zurück.

## recovery_query

Reiht eine Abfrage zur Wiederherstellung ein. Lies die Antwort mit `recovery_result`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 640 | 1.192 | region, global, server, live | `recovery_read` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_recovery_query(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `request` | `bytes` | Ein namenloser NBT-Verbund mit `kind` und `body` der Abfrage. |

Ergebnis: `i64`. Ein Ticket für dieses Plugin.

## recovery_apply

Reiht eine Wiederherstellung mit Zustandsprüfung ein. Erfordert auch `world_write` und `action_audit`. Für Entschädigungen ist zusätzlich `recovery_compensate` nötig. Prüfe das Ergebnis mit `recovery_result`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 641 | 1.192 | region, global, server, live | `recovery_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_recovery_apply(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `request` | `bytes` | Ein namenloser NBT-Verbund mit `kind` und `body` des Vorgangs. |

Ergebnis: `i64`. Ein Ticket für dieses Plugin. Die Annahme der Anfrage allein bestätigt noch keine Änderung.

## recovery_result

Liest einen Bytebereich einer unveränderlichen NBT-Antwort. Gibt `not_found` zurück, solange die Antwort aussteht, und `stale_handle`, wenn das Ticket abgelaufen ist oder einem anderen Plugin gehört.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 642 | 1.192 | region, global, server, live | `recovery_read` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_recovery_result(uint64_t ctx, int64_t ticket, int32_t offset, int32_t limit, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `ticket` | `i64` | Das Ticket, das dieses Plugin von `recovery_query` oder `recovery_apply` erhalten hat. |
| `offset` | `i32` | Das erste zu lesende Byte, ab null gezählt. |
| `limit` | `i32` | Die Anzahl der zu lesenden Bytes, 1 bis 1.048.576. |

Ergebnis: `bytes`. Die angeforderten Bytes bis zum Ende der Antwort. Eine kürzere Seite, auch eine mit null Byte, markiert das Ende.
