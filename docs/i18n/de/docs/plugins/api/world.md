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
| `settings` | `bytes` | Ein NBT-Compound mit `dimension_type` (String), `generator` (String, ID der Vanilla-Rauscheinstellungen) und `seed` (Long). Optional sind `storage` (String, standardmäßig `anvil` oder der Name einer `storage_claim`-Registrierung eines Plugins) und `source` (String, Name einer Anvil-Vorlage, nur bei `anvil` und noch nicht vorhandenem Ziel). Ab API 1.11 kann der String `like` anstelle von `dimension_type`, `generator` und `seed` eine geladene Welt benennen. Die neue Welt wird dann auf dieselbe Weise generiert, ohne dass das Plugin den Seed der Vorlage erfährt. |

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
| `kinds` | `u32` | 1 für Blöcke. Addiere 2 für Behälterslots und Blockentitätsdaten, 4 für fallengelassene Gegenstände und 8 für Rahmen, Gemälde, Rüstungsständer, Boote, Loren und Enderkristalle. Mit 0 beendest du die Beobachtung. |

Gibt bei Erfolg 0 zurück.

## world_changes_read

Liest eine Seite der gespeicherten Änderungen einer beobachteten Welt, beginnend mit der ältesten. Andere Plugins können sie weiterhin lesen. Mit der angeforderten Startnummer bestätigt dieses Plugin, dass es alle früheren Änderungen verarbeitet hat. Sobald alle beobachtenden Plugins dies bestätigt haben, verwirft der Server diese Änderungen. Er hält höchstens 262,144 Änderungen oder 32 MiB vor. Darüber hinaus verwirft er die ältesten Einträge, die auf der Seite als verpasst zählen. Bei Serverstart, erneutem Laden der Welt oder Beginn der Beobachtung einer zuvor unbeobachteten Welt beginnt ein neues Protokoll. Bei einer Nummer aus einem früheren Protokoll beginnt die Seite mit der ältesten verfügbaren Änderung und meldet 9,223,372,036,854,775,807 verpasste Änderungen, da die tatsächliche Anzahl unbekannt ist. Beobachtet dieses Plugin die Welt noch nicht, lautet das Ergebnis `not_found`. Darf der Aufruf die Welt nicht lesen, lautet es `wrong_phase`.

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

Ergebnis: `bytes`. Im Little-Endian-Format folgen die `i64`-Startnummer für den nächsten Abruf, die `i64`-Nummer der ersten Änderung dieser Seite, die `i64`-Anzahl verpasster und die `i64`-Anzahl ausstehender Änderungen sowie die beiden `i32`-Anzahlen für Änderungen und Ursachen. Jede Änderung umfasst 56 Bytes. Auf die Spielzeit (`i64`) folgen x, y und z (`i32`), alter und neuer Blockzustand (`u32`), Slot (`i32`) oder -1 und Art (`i32`). Die Arten sind 0 Block, 1 Blockentitätsdaten, 2 Slot, 3 fallengelassener Gegenstand, 4 Aufnahme durch Spieler, Mob oder Trichter, 5 Zusammenführung mit einem anderen Stapel, 6 Verlust, 7 Platzierung eines Rahmens, Gemäldes, Rüstungsständers, Boots, einer Lore oder eines Enderkristalls und 8 Entfernung eines solchen Objekts. Es folgen der `i32`-Index der Ursache, die `i32`-Längen der Daten vor und nach der Änderung sowie 8 Nullbytes. Jede Ursache enthält den Ursachencode (`i32`), Flags (`i32`, 1 für vorhandenen Akteur, 2 für vorhandenen Ort), die UUID des Akteurs als zwei `i64`-Werte, die Ursprungskoordinaten x, y und z (`i32`), dann Entitätstyp und Plugin-ID jeweils mit `i32`-Länge und UTF-8-Daten. Anschließend folgen in derselben Reihenfolge die NBT-Daten vor und nach jeder Änderung. Bei Gegenständen ist der Nachher-Wert der Stapel. Der Vorher-Wert enthält zwei UUIDs aus je zwei `i64`-Werten. Auf die eigene UUID folgt bei Art 3 die UUID des Spielers oder Mobs, der den Gegenstand geworfen hat, bei Art 5 die des Zielstapels, sonst Nullen. Zusätzlich zu den Ursachen aus `world_guards_set` gelten 0 Sonstiges, 1 Spieler, 2 Plugin, 3 Befehl mit dem ausführenden Spieler als Akteur, 19 Trichter, 28 Redstone, 29 Portal und 30 zu lange liegen gebliebener Gegenstand. Bei den Arten 7 und 8 wird die UUID der Entität wie bei einem Gegenstand angegeben. Ihre Daten bilden den Nachher-Wert.

## world_guards_set

Ersetzt die Schutzbereiche dieses Plugins in einer Welt. Auf jedem Thread, der die Welt aktualisiert, setzt der Server die Verbote selbst durch, ohne das Plugin aufzurufen. Das gilt auch, wenn ein Fehler oder eine Budgetüberschreitung das Plugin deaktiviert. Die Bereiche gelten ab dem nächsten Tick, bis sie ersetzt werden oder das Plugin entladen wird. Sie überstehen ein Neuladen und einen Neustart, werden mit der Welt gespeichert und sind schon vor dem ersten Tick wirksam. Bei fehlendem Plugin warten sie auf dessen Rückkehr. Unter den Bereichen eines Plugins entscheidet für jede Ursache die Regel mit der höchsten Priorität. Bei Gleichstand hat ein Verbot Vorrang. Kein Plugin kann das Verbot eines anderen aufheben. Für Blockänderungen gelten folgende Ursachencodes. 2 Änderungen durch ein anderes Plugin, 3 Änderungen durch Befehle, 4 TNT, 5 Creeper, 6 Feuerbälle, 7 Wither, 8 andere Explosionen, 9 Feuerausbreitung, 10 Verbrennen von Blöcken, 11 Entzündung durch Lava, 12 Blitzschlag, 13 Wasser, 14 Lava, 15 Umwandlung von Lava oder Wasser in Stein oder Eis, 16 Kolben, 17 fallende Blöcke, 18 Werfer, 20 Mobs, 21 Wachstum auch durch Knochenmehl, 22 Ausbreitung von Gras, Pilzen und Sculk, 23 Absterben von Laub, Korallen, Gras und Nylium, 24 Bildung von Schnee und Eis, 25 Schmelzen von Schnee und Eis, 26 Austrocknen von Ackerboden und 27 Verwitterung von Kupfer. Vier weitere Codes betreffen andere Vorgänge. 32 steht für Schaden zwischen Spielern, wenn mindestens einer im Bereich ist, 33 für natürliches Spawnen von Mobs oder Spawnen durch Spawner, 34 für jeglichen Schaden an Spielern und 35 für Schäden durch Geschosse, Mobs oder Explosionen an Rahmen, Gemälden, Rüstungsständern, Fahrzeugen und Enderkristallen. Bei den folgenden Spieleraktionen gelten Verbote nur für Nichtmitglieder. 36 Abbau von Blöcken und Entfernen hängender Entitäten, Rüstungsständer und Fahrzeuge, 37 Platzieren oder Ändern dieser Objekte, 38 Benutzen von Türen, Knöpfen, Hebeln, Betten und Arbeitsstationen, 39 Öffnen von Behältern, wobei Bücher auf Lesepulten lesbar bleiben, 40 Interaktion mit Mobs und Fahrzeugen, 41 Verletzen von Tieren, 42 Verletzen von Monstern, 43 Zertreten von Ackerboden, Schildkröteneiern und Eis, 44 Auslösen von Druckplatten, Stolperdrähten und großen Tropfblättern, 45 Betreten und 46 Verlassen des Bereichs zu Fuß, reitend, durch ein Portal oder durch ein anderes Plugin, 47 Fallenlassen und 48 Aufheben von Gegenständen sowie 49 Teleportation mit Enderperle oder Chorusfrucht aus dem Bereich oder in ihn hinein. Auch 53 gilt nur für Nichtmitglieder und erfasst die Ankunft per Teleportbefehl, beim Beitritt oder beim Respawn. Wer dort beitreten oder respawnen würde, landet am Weltspawn, selbst wenn dort ebenfalls ein Verbot gilt. Schüsse eines Spielers auf Blöcke werden ihm auch nach seinem Weggang zugerechnet. Dasselbe gilt, wenn sein Reittier oder Fahrzeug einen Auslöser aus 44 aktiviert. Schüsse von Werfern oder Mobs und fallengelassene Gegenstände werden niemandem zugerechnet. Mitglieder sind auch von 2 und 3 ausgenommen. Eigene Schutzbereiche schränken das Plugin selbst nie ein. Die übrigen Codes gelten auch für Mitglieder. 50 Fallschaden an Spielern, 51 Schaden durch Mobs an Spielern, 52 Spawnen von Monstern, wo andere Mobs spawnen dürfen, 54 Heilung durch Nahrung oder im Schwierigkeitsgrad Friedlich und 55 Zunahme des Hungers. Sowohl 2 als auch 3 erfassen das Hinzufügen, Bewegen, Verletzen und Entfernen von Entitäten außer Spielern sowie Änderungen an ihren Daten und Gegenständen. Eine verhinderte Explosion verschont im Bereich auch Rahmen, Gemälde, Rüstungsständer, Fahrzeuge und fallengelassene Gegenstände. Fehlerhafte Bereiche, zu lange Anzeigetexte oder andere Ursachencodes liefern `bad_argument`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 260 | 1.11 | region, global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_guards_set(uint64_t ctx, uint64_t world, const uint8_t* boxes_ptr, size_t boxes_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `boxes` | `bytes` | Little-Endian-Format mit höchstens 65,536 Schutzbereichen und 8 MiB. Eine leere Liste hebt den Schutz auf. Zuerst folgen die Anzahlen der Bereiche, Gruppen, Eckpunkte und Nachrichten (je `u32`), die von allen Verboten ausgenommene Gruppe (`u32`) und die Anzahl der Mob-Listen (`u32`). Jeder Bereich belegt anschließend 80 Bytes. Auf die kleinsten x-, y- und z-Werte (`i32`) und die größten x-, y- und z-Werte (`i32`), jeweils einschließlich, folgen Priorität (`i32`), Mitgliedergruppe (`u32`), Index des ersten Eckpunkts des begrenzenden Polygons (`u32`) und Anzahl der Eckpunkte (`u32`, 3 bis 1,024 oder 0 für den ganzen Quader). Danach kommen die Nachricht bei Ablehnung (`u32`), die `u32`-Kennung für `player_boxes_changed` oder 0 und drei `u64`-Masken mit je einem Bit pro Ursache (`1 << cause`). Die Masken stehen der Reihe nach für verbotene, erlaubte und nur bei Ursprung außerhalb des Bereichs verbotene Ursachen. Die letzte Maske darf weder 2 noch 3 noch Werte ab 36 enthalten. Es folgen die `u32`-Liste der Mobs für 33 und 52 oder 0 für alle sowie 4 Nullbytes. Anschließend folgen die Gruppen mit je einer `u32`-Anzahl, 4 Nullbytes und den Spieler-UUIDs als je zwei `i64`-Werte, die Eckpunkte mit x und z als `i32`-Werten, die Nachrichten mit `u32`-Länge und UTF-8-Daten (höchstens 65,535 Bytes in Modified UTF-8) und die Mob-Listen mit `u32`-Anzahl und Entitätstyp-IDs im Nachrichtenformat. Gruppen, Nachrichten und Listen werden ab 1 gezählt. 0 steht für keinen Eintrag. |

Gibt bei Erfolg 0 zurück.

## world_edit

Merkt eine Bearbeitung beliebig vieler Blöcke, Biome und Entitäten an beliebigen Stellen einer Welt vor. Ab dem nächsten Tick werden die Blöcke in der angegebenen Reihenfolge geändert, höchstens `rate` pro Tick. Benötigte Chunks werden bei Bedarf geladen. Die Bearbeitung läuft auch nach dem Entladen des Plugins weiter. Ersetzte Blöcke lassen unabhängig von ihrem Inhalt nichts fallen. Weicht ein Block vom erwarteten Zustand ab oder verbietet ein Schutzbereich eines anderen Plugins die Änderung, bleibt der Block unverändert und zählt als Konflikt. Mit `world_edit_read` verfolgst du den Fortschritt und erhältst die Zeilen zum Rückgängigmachen. Der Server vermerkt das Plugin und `actor` als Ursache. Beim Serverstopp laufende Bearbeitungen werden später nicht fortgesetzt. Fehlt Platz für weitere Rückgängig-Zeilen, stoppt die Bearbeitung. Sind für dieses Plugin in der Welt bereits 64 MiB an Bearbeitungen und Rückgängig-Zeilen gespeichert, lautet das Ergebnis `budget_exceeded`. Fehlerhafte Zeilen, unbekannte Blockzustände oder Höhen außerhalb der Welt liefern `bad_argument`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 261 | 1.11 | region, global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_edit(uint64_t ctx, uint64_t world, uint32_t flags, int32_t rate, int64_t actor_most, int64_t actor_least, const uint8_t* rows_ptr, size_t rows_len, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `flags` | `u32` | `BLOCK_UPDATE_*`-Flags pro Block wie bei `block_set`. Bei gesetztem Bit 31 werden keine Rückgängig-Zeilen gespeichert. |
| `rate` | `i32` | Maximale Anzahl der pro Tick zu ändernden Blöcke von 1 bis 65,536. Für alle Bearbeitungen einer Welt gilt ein gemeinsames Limit von 65,536. |
| `actor_most` | `i64` | Die höherwertige Hälfte der UUID des Spielers, für den die Bearbeitung erfolgt, oder 0. |
| `actor_least` | `i64` | Die niederwertige Hälfte oder 0. |
| `rows` | `bytes` | Die Blockdaten sind im Little-Endian-Format kodiert. Auf x, y und z (`i32`) folgen der erwartete aktuelle Zustand (`u32`, 0xFFFFFFFF für beliebige Zustände), der Zielzustand (`u32`), die Länge der Blockentitätsdaten (`i32`) und die Daten als NBT-Compound. Negative Längen kennzeichnen andere Zeilentypen. -1 setzt eine Blockreihe nach Osten, gefolgt von der Blockanzahl (`i32`). -2 setzt ein Biom mit seiner Registry-ID als Zustand in übereinanderliegenden Zellen von 4 × 4 × 4 Blöcken. Der folgende `i32`-Wert gibt die Zellenzahl an. -3 fügt eine Entität hinzu, gefolgt von der `i32`-Länge ihrer NBT-Daten und den Daten selbst. -4 entfernt eine Entität samt allen Passagieren außer Spielern. Ihre UUID folgt als zwei `i64`-Werte. |

Ergebnis: `i64`. Die Nummer der Bearbeitung.

## world_edit_read

Liefert den Fortschritt einer Bearbeitung dieses Plugins und nach Abschluss die Zeilen zum Rückgängigmachen, beginnend mit dem zuletzt geänderten Block. Bei `world_copy` erhältst du stattdessen die kopierten Daten. Übergib die Rückgängig-Zeilen an `world_edit`. Jede Zeile setzt den von der Bearbeitung hinterlassenen Blockzustand voraus, sodass spätere Änderungen erhalten bleiben. Beendete Bearbeitungen bleiben 12,000 Ticks gespeichert. Für andere Bearbeitungen und im Tick der Vormerkung lautet das Ergebnis `not_found`.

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
| `from` | `i64` | Anzahl der zu überspringenden Rückgängig-Zeilen gemäß der letzten Seite oder 0. |
| `most` | `i32` | Maximale Anzahl zu lesender Rückgängig-Zeilen von 0 bis 65,536. Eine Seite umfasst höchstens 1 MiB oder eine einzelne größere Zeile. |

Ergebnis: `bytes`. Im Little-Endian-Format folgen der `i32`-Status (0 wartend, 1 läuft, 2 abgeschlossen, 3 gestoppt), 4 Nullbytes und danach als `i64`-Werte die Anzahl der geprüften Blöcke, die Gesamtzahl der Blöcke, die Anzahl geänderter Blöcke, Konflikte und Fehlschläge, die beim nächsten Abruf zu überspringende Zeilenzahl und die Gesamtzahl der Rückgängig-Zeilen. Danach folgen die Rückgängig-Zeilen im Format von `world_edit`.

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

Merkt das Kopieren eines beliebigen Quaders der Welt in das Zeilenformat von `world_edit` vor. Ab dem nächsten Tick werden pro Tick höchstens `rate` Blöcke gelesen und die benötigten Chunks nacheinander bei Bedarf geladen. Mit `world_edit_read` verfolgst du den Fortschritt und erhältst nach Abschluss die Zeilen in Kopierreihenfolge. Mit `world_edit_end` gibst du die Kopie frei. Spätere Änderungen an bereits kopierten Stellen fehlen in der Kopie. Addiere zum Einfügen an anderer Stelle denselben Versatz zu jeder Zeilenposition. Sobald die Kopie zusammen mit den Bearbeitungen dieses Plugins 64 MiB überschreiten würde, stoppt sie. Bei mehr als 268,435,456 Blöcken oder fehlendem Speicherplatz lautet das Ergebnis `budget_exceeded`, bei vertauschten Ecken oder einem Quader außerhalb der Welt `bad_argument`.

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
| `kinds` | `u32` | Zusätzlich zu Blöcken und Blockentitätsdaten kopieren. 1 steht für Biome, 2 für alle Entitäten außer Spielern. |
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

Liest eine Spielregel einer geladenen Welt. Die Regeln gelten weltübergreifend, doch `pvp` und `spawn_mobs` liefern die mit `world_set_pvp` und `world_set_spawning` für diese Welt gesetzten Werte. Bei unbekannter Regel oder deaktiviertem zugehörigem Experiment lautet das Ergebnis `not_found`, bei nicht geladener Welt `stale_handle`, während des Öffnens `pending` und nach fehlgeschlagenem Öffnen `io_error`. Ein Handle, das keine Welt bezeichnet, liefert `bad_handle`, ein Aufruf während des Ladens des Plugins `wrong_phase`.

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

## world_look

Leser én del av en innlastet verden, der det dette kallet og kallene før det har gjort med den er regnet med. `time` har `clock`, klokken den går etter, der den har en, `time`, tikkene på den klokken, eller 0 uten klokke, `paused` der den står stille, `rate`, hvor fort den går, `game_time`, `fixed` der dagen står stille, og `bright` der himmelen er så lys at ingen kan sove. `weather` har `raining`, `thundering` og hvor mange tikk klarværet, `clear`, regnet, `rain`, og tordenen, `thunder`, varer til. `rules` har serverens spillregler, der av/på-regler er en byte. `settings` har `dimension_type`, `seed`, `difficulty`, `hardcore`, `pvp`, `spawning`, `sea_level`, `logical_height`, `scale`, `ambient_light`, `sky_light`, `ceiling`, `flat`, `autosave`, `view_distance`, `simulation_distance`, `structures`, som er 1 der det lages strukturer, `weather`, som er 1 der det kan regne, og `made` og `without` slik `world_open` fikk dem, eller 0. `spawning` har `monsters` og `animals`, 1 der de dukker opp av seg selv, og `limits` og `every`, hvor mange det kan være per spiller og hvor mange tick det går mellom hver gang det kommer flere, for `monster`, `creature`, `ambient`, `axolotls`, `underground_water_creature`, `water_creature` og `water_ambient` i tur og orden. `ticks` har serverens tickhastighet, `rate`, om den er frosset, `frozen`, eller spurter, `sprinting`, hvor mange `steps` og hvor mye av en `sprint` som gjenstår, hvor lang tid de siste tickene tok, `times`, og snittet, `average`, i nanosekunder. `raids` har `raids`, hvert med nummeret sitt, `raid`, `started`, `status`, som er `ongoing`, `victory`, `loss` eller `stopped`, `ticks`, `omen`, hvor mange av bølgene, `waves`, som har kommet, `spawned`, `pos`, UUID-ene til heltene, `heroes`, handlene til angriperne, `raiders`, og helsen deres til sammen, `health`. `battle` har, i en verden med en dragekamp, `killed`, `previously_killed`, UUID-en til dragen, `dragon`, hvor utgangsportalen er, `portal`, hvor langt den er kommet med å vende tilbake, `stage`, 0 til 4, hvor mange `gateways` som gjenstår, og UUID-ene til krystallene som henter den tilbake, `crystals`. Begge har en `bar`, bosslinjen på skjermen til spillerne: `title`, `color` og `style`, hver et tall, `flags`, 1 for mørk himmel, 2 for musikk og 4 for tåke, lagt sammen, `visible`, `progress` og UUID-ene til spillerne som ser den, `players`. `border` har `damage` for hver blokk forbi `buffer`, `warning_distance` og `warning_time` i tikk. `spawn` har `pos`, `yaw` og `pitch`, eller bare `height`, Y-en generatoren ville hatt den på, der verdenen ikke har fått noen. `spawn` sier også med `first` om spillere kommer til denne verdenen først. `generator` har `stem`, som er verdenens `type` og `generator` slik en dimensjon i en datapakke har dem, `seed`, `structures` og `server`, som er 1 for en verden serveren lager av seg selv. `chunks` har chunkene som er lastet inn, `loaded`, og de som holdes innlastet, `forced`, pakket som `x & 0xFFFFFFFF | z << 32`. Gir `bad_argument` for andre deler.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 585 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_look(uint64_t ctx, uint64_t world, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |
| `part` | `str` | Hvilken del. |

Ergebnis: `bytes`. Delen som et NBT-compound.

## world_change

Endrer noe ved en innlastet verden ved tick-barrieren etter et vellykket kall. `world_look` viser det med en gang. Gir `not_found` for en spillregel som ikke finnes, `unsupported` for en klokke eller et vær verdenen ikke har, og `bad_argument` for alt annet som ikke går.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 586 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_change(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |
| `act` | `bytes` | Et NBT-compound der `act` sier hva. `rule` setter serverens spillregel `rule` til `value`, 1 eller 0 for av/på, eller verdenens egen hvis det er `pvp` eller `spawn_mobs` og en plugin har laget verdenen. `time` stiller klokken i verdenen til `time` tikk. `weather` setter `raining`, `thundering` og hvor mange tikk klarværet, `clear`, regnet, `rain`, og tordenen, `thunder`, varer til. `spawn` setter startstedet: `pos`, `yaw` og `pitch`. Spillere starter bare der i oververdenen. Med `first` satt til 1 kommer spillere til den verdenen først fra nå av. `border` setter `damage`, `buffer`, `warning_distance` og `warning_time`. `clock` stanser verdenens klokke med `paused` eller gir den en annen `rate`. `autosave` sier om verdenen lagres av seg selv. `distances` setter hvor langt spillerne ser i den, `view`, og hvor langt fra dem den går, `simulation`, 2 til 32 chunker, eller -1 for serverens egen. `spawning` sier om `monsters` og `animals` dukker opp av seg selv, og setter `limit` og `every` for én `category`, for eksempel `minecraft:monster`, eller -1 for spillets egne. `ticks` setter serverens tickhastighet, `rate`, fryser den med `frozen`, og lar den gå `steps` tick mens den er frosset eller en `sprint` på så mange tick, der 0 stopper begge. `raid` setter `omen` og `waves` for raidet med nummeret `raid`. `battle` setter `previously_killed`, henter dragen tilbake med `respawn`, med krystallene som har disse UUID-ene, `crystals`, eller dem rundt portalen, tar det til et trinn, `stage`, 0 til 4, eller avslutter det med -1, setter krystallene på tårnene tilbake med `reset`, lager en `gateway`, ved `pos` hvis den er der, og lager utgangsportalen, `portal`, åpen hvis den er 1. `bar` endrer bosslinjen til raidet med nummeret `raid`, eller uten nummer den til dragekampen: alt det linjen har, og hvem den vises for med `add` og `remove`, lister med UUID-er til spillere. `game_event` lager spillhendelsen `event`, som `minecraft:step`, ved de tre doublene `at`, av entiteten med håndtaket `by` hvis det er med, så sculk hører den. `force` holder chunken `x`, `z` innlastet hvis `forced` er 1, og slipper den hvis det er 0. `ticket` gjør det for pluginen, med `held`, til den slippes eller pluginen stopper. `load` laster chunken `x`, `z` i senere tikk og slipper den kort tid etter: `chunk_loaded` sier når den er der. `inhabited` setter hvor mange tikk, `ticks`, spillere har vært i nærheten av den. `resend` sender den én gang til til spillerne som har den. `save` lagrer verdenene. Det som utelates i `weather` og `border`, blir som det er. |

Gibt bei Erfolg 0 zurück.

## feature_look

Hva en feature, som et tre, ville satt på et sted, uten å sette det. Det blir forskjellig hver gang. Chunker rundt som ikke er lastet inn, regnes som luft. Gir det samme som `block_get` der blokken ikke kan leses, `not_found` for en feature som ikke finnes, og `budget_exceeded` for en med flere blokker enn det er plass til. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 587 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_feature_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* feature_ptr, size_t feature_len, uint32_t is_placed, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen. |
| `feature` | `str` | ID-en til featuren. |
| `is_placed` | `bool` | Om det er ID-en til en plassert feature, som selv velger steder rundt posisjonen. |

Ergebnis: `bytes`. Et NBT-compound: `placed`, 1 hvis den ville blitt plassert der, `blocks`, X, Y, Z og tilstanden til hver blokk etter tur, `data`, en liste med blokkentitetene, hver med `pos` og `data`, og `entities`, entitetenes data.

## chunk_look

Leser én del av hvordan en chunk er akkurat nå, uten å laste den inn. `state` har `loaded`, `generated`, `forced`, `inhabited`, tikkene spillere har vært i nærheten, `ticking`, hvor mye av den som tikker: 0 ingenting, 1 blokkene, 2 entitetene også, og `tickets`, ID-ene til pluginene som holder den innlastet. Chunker i en flat verden der ingenting er satt, lagres ikke, så de regnes bare som `generated` fra serveren startet. `contents` har `block_entities`, X, Y og Z for hver blokkentitet etter tur. `viewers` har `players`, håndtakene til spillerne som har den i klienten. `structures` har `structures`, en liste over strukturene som når inn i den, hver med sin `id`, chunken `x`, `z` den begynner i, og `pieces`, det laveste og det høyeste hjørnet av hver del, seks tall hver. Gir `bad_argument` for en annen del. En native plugin får `unsupported` for `state` til en chunk som ikke er lastet inn.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 588 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_chunk_look(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunk_x` | `i32` | X for chunken. |
| `chunk_z` | `i32` | Z for chunken. |
| `part` | `str` | Hvilken del. |

Ergebnis: `bytes`. Delen, som et NBT-compound.

## chunk_layer

Blokkene, biomene eller lyset i en hel innlastet chunk i ett kall. Gir `not_found` der chunken ikke er innlastet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 589 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_chunk_layer(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint32_t layer, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunk_x` | `i32` | X for chunken. |
| `chunk_z` | `i32` | Z for chunken. |
| `layer` | [`enum:ChunkLayer`](types.md#chunklayer) | Hvilket av dem. |

Ergebnis: `bytes`. Seksjonene i chunken fra den laveste. Hver begynner med en byte: 1 der én verdi for hele seksjonen følger, 0 der det er én for hver blokk, med indeksen `(y * 16 + z) * 16 + x`. En blokk er en little-endian `u32`, tilstanden, et biom også, nummeret i registeret, og et lysnivå en byte.

## world_open

Åpner en verden mens kallet venter, og lager den hvis det ikke finnes noen med det navnet. Den er der resten av kallet. En verden som har vært åpnet før, beholder innstillingene den ble laget med, uansett hva som gis nå: de i `data/minecraft/world_gen_settings.dat`, så det en plugin har endret der mens verdenen var lukket, gjelder. En ny får spawnen sin der vanilla ville lagt en ny verdens, med mindre pluginen lager noe av terrenget. Returnerer `conflict` når en verden med det navnet er åpen, `io_error` når den ikke kan lages eller leses, med årsaken i loggen, og `wrong_phase` midt i annet arbeid med verdenene, som i en hendelse om en blokk som endrer seg av seg selv. Native plugins, opptak og avspillinger får `unsupported`: for dem åpner `world_create` en verden.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 591 | 1.31 | server | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_world_open(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Verdenens ID, i et hvilket som helst navnerom. |
| `settings` | `bytes` | En NBT-compound med strengen `dimension_type`, strengen `generator` (en ID for støyinnstillinger, `minecraft:flat` eller `minecraft:debug`, verdenen med alle blokktilstander), `seed` som long, compounden `flat` med innstillingene til en flat verden, slik `generator_settings` har dem i `server.properties`, eventuelt strengen `biome`, det eneste biomet i en verden med støyinnstillinger, og eventuelt byten `structures`, som er 0 for en verden uten strukturer. Strengen `like` kan navngi en lastet verden i stedet for `dimension_type`, `generator`, `seed` og `flat`. Compounden `stem` kan stå i stedet for `dimension_type`, `generator` og `flat`, men ikke sammen med `like`: `type` og `generator` for verdenen, slik en dimensjon i en datapakke har dem. Byten `temporary` er 1 for en verden som slettes når den lukkes, eller ved neste start etter et krasj: da gir en verden med det navnet som er lagret fra før, `io_error`, og verken `world_load` eller `world_unload` sier fra om den. Inten `made` er det pluginen lager av verdenen selv, `1 << stage` for stegene `biomes`, `terrain` og `surface_and_carvers` i `WorldgenStage`: `terrain_wanted` sier fra om chunker som venter på den. Inten `without` er det vanilla ikke lager: 1 for støyen, 2 for overflaten, 4 for huler, 8 for features og det strukturer bygges av, og 16 for mobbene en chunk kommer med. Ingen av dem lagres med verdenen, som er vanilla sin når den åpnes uten dem. `rules` er en compound med en byte, 1 eller 0, for `pvp`, `spawn_mobs` eller begge, som en ny verden da har for seg selv. En som finnes fra før eller er kopiert fra en eldre, beholder det den har. Strengen `older` er navnet på en verden som en plugin laget på en Bukkit-server fra før 26.1, med mappen ved siden av serverens verden. Har `name` ingen mappe ennå, kopierer serveren den, i dagens oppsett og med seeden, spawnen, tiden, været, vanskelighetsgraden, grensen og chunk-billettene den hadde, og åpner kopien. Den eldre mappen endres aldri. Kan den ikke kopieres, blir svaret `io_error`, og det blir det også når det tar mer enn ti sekunder mens spillere er på. Det krever `whole_world`, og uten den er svaret `denied`. |

Ergebnis: [`handle:world`](README.md#handles). Verdenen.

## world_close

Lukker en verden som en plugin har åpnet, mens kallet venter. Med `whole_world` lukker det også serverens egen Nether eller End, som åpnes igjen slik de var, med `world_open` eller ved neste start. Etterpå er handlet borte. Det kallet gjorde før det, gjøres først: Spillere det sendte til en annen verden, er ute av den, og med `save` lagres også det som kallet endret i den. Plugins får høre om `player_change_world` for disse spillerne når kallet er over. Returnerer `conflict` når en spiller er i den, `denied` for Oververdenen, og for Nether eller End uten den tillatelsen, `io_error` når den ikke kan lagres, og ellers det samme som `world_open`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 592 | 1.31 | server | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_world_close(uint64_t ctx, uint64_t world, uint32_t save);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `save` | `bool` | Om det som er endret i den, skal lagres. Uten det er den slik den sist ble lagret når den åpnes igjen, og serveren lagrer verdener av seg selv med noen minutters mellomrom. |

Gibt bei Erfolg 0 zurück.

## terrain_next

Den neste chunken som venter på denne pluginen, i en verden den åpnet med `made`. En chunk-arbeider venter med den til `terrain_make` gir svaret. Returnerer `not_found` når ingen venter. Hendelsen `terrain_wanted` sier når en gjør det. `chunk_load` kan ikke vente på en slik chunk og gir 0: Da lager pluginen det som venter, og laster den inn på nytt. Native plugins får `unsupported`: En `worldgen`-leverandør lager terreng for dem.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 593 | 1.31 | region, global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_terrain_next(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. En NBT-compound: `id` som long, strengen `name` med ID-en til verdenen, intene `x` og `z`, inten `stage`, en `WorldgenStage`, intene `min_y` og `height`, bytearrayet `biomes` og, når vanilla har laget noe av den fra før, bytearrayet `blocks`, begge slik `terrain_make` tar dem.

## terrain_make

Gir en chunk fra `terrain_next` blokkene og biomene sine, og lar genereringen av den gå videre. Returnerer `not_found` når chunken ikke venter lenger, og `bad_argument` for blokker eller biomer som ikke er en chunk i denne verdenen. Da venter den fortsatt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 594 | 1.31 | region, global, server, live | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_terrain_make(uint64_t ctx, uint64_t id, const uint8_t* blocks_ptr, size_t blocks_len, const uint8_t* biomes_ptr, size_t biomes_len, uint32_t again);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `id` | `u64` | `id`-en til chunken. |
| `blocks` | `bytes` | Blokkene i chunken, én seksjon etter den andre fra den laveste, eller ingenting for å la dem være. Hver begynner med en byte: 1 når det følger én tilstand for hele seksjonen, 0 når det følger én for hver blokk, på indeksen `(y * 16 + z) * 16 + x`. En tilstand er en `u32` i little-endian. |
| `biomes` | `bytes` | Biomene i samme form, med 64 av dem per seksjon, ett for hver fjerde blokk i hver retning, på indeksen `(y * 4 + z) * 4 + x`, eller ingenting for å la dem være. |
| `again` | `bool` | Om pluginen skal bli spurt om dette steget for de andre chunkene i verdenen. Ellers forblir de som de er herfra. |

Gibt bei Erfolg 0 zurück.

## loot_look

Hva en loot table gir, trukket fra pluginens egen tilfeldighet, uten å legge det noe sted. Returnerer `not_found` for en tabell som ikke finnes. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 595 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_loot_look(uint64_t ctx, uint64_t world, const uint8_t* roll_ptr, size_t roll_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen den trekkes i. |
| `roll` | `bytes` | Et NBT-compound med ID-en til `table`, og med `pos`, tre doubles, der den trekkes. Uten `pos` kommer bare tabellens `type` tilbake. `random` er tilstanden til tilfeldigheten den trekker fra, en long, `luck` en float, `this` handlen til entiteten looten gjelder og `killer` den til spilleren som drepte den. `filled` sprer det over plassene i en beholder: en byte for hver, 1 der plassen har noe. |

Ergebnis: `bytes`. Et NBT-compound: `type`, tabellens, `items`, stablene, `slots`, hvilken plass hver går til der `filled` ble gitt, og `over`, 1 der det var flere enn det er plass til, og `random`, tilstanden til tilfeldigheten etterpå.

## template_read

Leser en strukturmal slik filen har den: en fra datapakkene eller fra verdenens `generated`-mappe. Returnerer `not_found` for en som ikke finnes. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 596 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_template_read(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Malens ID, som `minecraft:igloo/top`. |

Ergebnis: `bytes`. Malen, som et NBT-compound.

## template_look

Hva en strukturmal ville satt på et sted, uten å sette det. Chunker som ikke er lastet inn, regnes som luft. Returnerer `bad_argument` for en mal som ikke gir mening. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 597 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_template_look(uint64_t ctx, uint64_t world, const uint8_t* template_ptr, size_t template_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `template` | `bytes` | Et NBT-compound med malen og hvordan den plasseres. `size` har hvor mange blokker den er langs X, Y og Z, høyst 96 hver, og `states` tilstandene deres langs X, så Z, så Y, -1 der den lar blokken være. `data` lister blokkentitetene, hver med `at`, plassen blant `states`, og `data`, og `entities` entitetene, hver med `pos`, tre doubles, `block`, tre heltall, og `data`. `pos` sier hvor det første hjørnet kommer, `rotation` er `none`, `clockwise_90`, `180` eller `counterclockwise_90`, `mirror` er `none`, `left_right` eller `front_back`, `integrity` er delen av blokkene som beholdes, 0 til 1, valgt med long-verdien `seed`, og `with_entities` er 0 for å utelate entitetene. |

Ergebnis: `bytes`. Et NBT-compound: `placed`, 1 hvis den ville blitt plassert, `from` og `size`, boksen den dekker, `states`, hva hver blokk i boksen ville blitt, i samme rekkefølge, -1 der ingenting endres, `beside`, X, Y, Z og tilstanden til hver blokk rundt som endres med den, `data`, en liste med blokkentiteter, hver med `pos` og `data`, `entities`, entitetenes data med `Pos`, og `random`, tilstanden til tilfeldigheten den ble valgt med, etterpå.

## map_look

Leser én del av et kart. `view` har midten, `x` og `z`, `scale`, 0 til 4, `dimension`, ID-en til verdenen det er av, `tracking` og `unlimited`, om det viser spillere og også dem langt unna, `locked`, og `drawn`, ID-en til pluginen som tegner det, der en gjør det. `picture` har `colors`, en byte for hver av de 128 ganger 128 pikslene, rad for rad, og `icons`, det som er på det, hver med sin `type`, en ID i `minecraft:map_decoration_type`, `x` og `y` fra -128 til 127, `rotation`, 0 til 15, og `name`, der den har et. Returnerer `not_found` for et kart som ikke finnes. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 598 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_map_look(uint64_t ctx, int32_t map, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `map` | `i32` | Kartets nummer, slik en gjenstand har det i `minecraft:map_id`. |
| `part` | `str` | Hvilken del. |

Ergebnis: `bytes`. Delen, som et NBT-compound.

## map_change

Lager et kart eller endrer et, med en gang. Returnerer `not_found` for et kart som ikke finnes. Bare WebAssembly-plugins kan: en native plugin får `unsupported`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 599 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_map_change(uint64_t ctx, const uint8_t* act_ptr, size_t act_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `act` | `bytes` | Et NBT-compound der `act` sier hva. `make` lager et kart over `world`, en handle, rundt `x`, `z`, med sin `scale`, `tracking` og `unlimited`, slik `map_look` har dem. `explore` lager et som viser omrisset av landskapet, slik et utforskerkart gjør, av `world` rundt `x`, `z` med `scale`. `set` gir `map` de av `x`, `z`, `scale`, `world`, `tracking`, `unlimited` og `locked` som er med. `draw` sier om pluginen tegner `map` selv, `drawn`. Serveren sender ingen et slikt kart: `map_wanted` spør pluginen om det, og den viser det med `show_map` i `entity_act`. |

Ergebnis: `bytes`. Et NBT-compound med nummeret til `map`.

## structure_look

Hva en struktur laget på et sted ville satt i én chunk, uten å sette det. Det er den strukturen verdenens seed gir stedet, uansett biome. Spørres det om chunkene etter hverandre innenfor ett tikk, er det den samme hele tiden, og delene beholder høyden den første chunken ga dem. Chunker som ikke er lastet inn, regnes som luft. Returnerer `not_found` for en struktur som ikke finnes, `bad_argument` for et sted utenfor verdenen, og `budget_exceeded` for en chunk med flere blokker enn det er plass til. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 624 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_structure_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* structure_ptr, size_t structure_len, int32_t chunk_x, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen. Strukturen starter i chunken til posisjonen. |
| `structure` | `str` | ID-en til strukturen. |
| `chunk_x` | `i32` | X for chunken. Svaret har `box` for alle chunker, også dem strukturen ikke er i. |
| `chunk_z` | `i32` | Z for chunken. |

Ergebnis: `bytes`. Et NBT-compound: `placed`, 1 hvis strukturen kan være der, `box`, det laveste og det høyeste hjørnet av hele strukturen, og det den ville satt i chunken: `blocks`, `data` og `entities` slik `feature_look` har dem.

## data_upgrade

Et stykke av en verden som en eldre versjon av Minecraft lagret, slik denne lagrer det. `kind` er `block_state`, `block_entity`, `entity`, `chunk`, `player` eller `structure`, eller `item_name` eller `biome`, som har ID-en sin i `id`. En chunk kan ha dimensjonen sin som `dimension` i `__context`, der Minecraft legger den. Et stykke som er like nytt, kommer tilbake som det er. Gir `bad_argument` for et slag som ikke finnes, og for et stykke Minecraft ikke kan oppgradere. `item_upgrade` gjør det for en gjenstandsstabel.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 625 | 1.31 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_data_upgrade(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* data_ptr, size_t data_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `kind` | `str` | Hva det er. |
| `data` | `bytes` | Stykket, et NBT-compound i den formen den versjonen hadde. |
| `version` | `i32` | Dataversjonen til den versjonen, for eksempel 3700 for 1.20.4. |

Ergebnis: `bytes`. Stykket, som et NBT-compound.

## chunks_load

Laster inn flere chunker før kallet returnerer, slik `chunk_load` laster inn én, og lager de nye side om side. Gir `budget_exceeded` for mer enn 4096.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 626 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_chunks_load(uint64_t ctx, uint64_t world, const uint8_t* chunks_ptr, size_t chunks_len, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunks` | `bytes` | X og Z for hver chunk som little-endian `i32`-er. |

Ergebnis: `u32`. Hvor mange av dem som er lastet inn nå. Færre enn det ble bedt om når serveren ikke kan vente, eller har ventet så lenge den kan i denne ticken.

## world_move_out

Flytter mappen til en verden som ikke er åpen, til pluginens datamappe, mens kallet venter. Det er for en plugin som tar vare på den gamle verdenen når den lager en ny med samme navn. Det skjer i ett steg, så en server som stopper imens, etterlater verdenen på det ene stedet eller det andre. Ligger datamappen på en annen disk, blir mappen først kopiert og så slettet, og en stopp mellom de to etterlater begge. For en mappe serveren ikke laget, trenger pluginen også `whole_world`. Returnerer `conflict` når det alt ligger noe på stien, `not_found` når verdenen ikke finnes eller mappen over stien mangler, og ellers det samme som `world_remove` og `data_folder_make`. `last_error` gir grunnen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 665 | 1.31 | server | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_world_move_out(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* path_ptr, size_t path_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | ID-en til verdenen, i et hvilket som helst navnerom. |
| `path` | `str` | Hvor i datamappen mappen skal, etter reglene for `data_folder_make`. |

Gibt bei Erfolg 0 zurück.

## world_remove

Sletter mappen til en verden som ikke er åpen, mens kallet venter. Navnet kan brukes igjen til en ny verden. Den flyttes først til side i ett steg, så en server som stopper imens, etterlater verdenen hel eller borte. For en mappe serveren ikke laget, som en som ble kopiert inn for hånd, trenger pluginen også `whole_world`. Returnerer `not_found` når mappen ikke finnes, `denied` uten den tillatelsen eller for Oververdenen, `conflict` når verdenen er åpen eller på vei, en lagringsleverandør har den, eller en annen verden eller en lenke ligger i mappen, `io_error` når disken svikter, og ellers det samme som `world_open`. `last_error` gir grunnen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 682 | 1.31 | server | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_world_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | ID-en til verdenen, i et hvilket som helst navnerom. |

Gibt bei Erfolg 0 zurück.

## world_clone

Kopierer mappen til en verden til et nytt navn, mens kallet venter. Chunkene, skapningene, interessepunktene og dataene følger med, og innstillingene den ble laget med, og `world_open` åpner kopien. En åpen verden lagres først. Kopien lages ved siden av plassen sin og flyttes inn hel, så en server som stopper imens, etterlater ingen. For en mappe serveren ikke laget, trenger pluginen også `whole_world`. Returnerer `not_found` når verdenen ikke finnes, `conflict` når det nye navnet er opptatt eller en lagringsleverandør har verdenen, `io_error` når den ikke kan lagres eller disken svikter, og ellers det samme som `world_remove`. `last_error` gir grunnen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 683 | 1.31 | server | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_world_clone(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `from` | `str` | ID-en til verdenen som kopieres, åpen eller ikke. |
| `to` | `str` | ID-en til kopien, i et hvilket som helst navnerom. |

Gibt bei Erfolg 0 zurück.
