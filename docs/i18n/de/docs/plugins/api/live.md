---
title: Aktive Instanz
description: Blöcke, Entitäten und Welten aus einem nativen Plugin direkt auf dem Serverthread ändern.
---

# Aktive Instanz

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Aufrufe der aktiven Plugin-Instanz. Jede Funktion wirkt sofort und sieht die Auswirkungen der vorherigen Aufrufe. Positionen dürfen in jedem geladenen Chunk jeder Welt liegen. Ein übergebener oder zurückgegebener Stapel besteht aus der Laufzeit-ID des Gegenstands als `u32` und der Anzahl als `i32`, jeweils in Little-Endian-Reihenfolge. Falls vorhanden, folgt der Komponenten-Patch als namenloses binäres NBT-Compound. Entfernte Komponenten werden mit `!` und ihrer ID angegeben. Eine leere Bytefolge steht für einen leeren Stapel. Bei der Rückgabe entfallen Komponenten, die sich nicht kodieren lassen. Ein nicht registrierter Gegenstand ergibt einen leeren Stapel. Positionen jenseits von 30,000,000 Blöcken auf der x- oder z-Achse oder 20,000,000 auf der y-Achse sowie NBT-Daten mit mehr als 496 Ebenen ergeben `bad_argument`. Schützt ein anderes Plugin einen Bereich mit `world_guards_set` vor Plugins, lautet das Ergebnis `conflict` oder false, falls die Funktion angibt, ob sich etwas geändert hat. Aktionen bereits vorhandener Entitäten und Blöcke dieses Plugins bleiben erlaubt, neue darf es dort nicht platzieren.

## live_event

Ruft einen ausstehenden Block-Callback ab, den das Plugin durch eigene Änderungen ausgelöst hat. Auf das Ziel als `u64` in Little-Endian-Reihenfolge folgt die Eingabe. Die Welten werden der Reihe nach abgearbeitet, je Welt zuerst der älteste Eintrag. Der Block kann inzwischen ein anderer sein. Ohne ausstehende Einträge liefert die Funktion 0 Bytes. Nicht abgerufene Callbacks werden am Ende des Aufrufs ausgeführt, ebenso `fall_on`, wenn der Server auf die Antwort wartet. `drops` kommt vor `remove` des Blocks und erhält hier keine Antwort. Das Plugin lässt die Stapel selbst fallen. Abgestiegene Reiter von Plugin-Entitäten haben Vorrang. Dann folgen auf das Ziel 0 der `LiveCall`-Wert `entity_dismount` als `u32` in Little-Endian-Reihenfolge und die Eingabe. Mit `live_entity_place` lässt sich der Reiter versetzen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 301 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_event(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Der Callback, oder nichts.

## live_block_get

Der Blockzustand an einer Position. Bei unvollständig geladenem Chunk lautet das Ergebnis `not_found`, oberhalb oder unterhalb der Welt entspricht es dem Blockzustand von Luft.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 302 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_block_get(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Ergebnis: `u32`. Die Laufzeit-ID des Blockzustands.

## live_blocks_read

Alle Blockzustände in einem Quader mit höchstens 4,096 Blöcken. Ist einer der Chunks nicht vollständig geladen, lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 303 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_blocks_read(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Der Quader. |

Ergebnis: `bytes`. Ein Zustand pro Block als `u32` in Little-Endian-Reihenfolge, sortiert nach Y, dann Z und schließlich X.

## live_block_set

Setzt den Blockzustand an einer Position wie `setBlock` in Vanilla mit `flags`. Die dadurch ausgelösten Callbacks für eigene Blöcke des Plugins stehen in `live_event` bereit.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 304 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_block_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint32_t flags);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `state` | `u32` | Die Laufzeit-ID des Blockzustands. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Die Art der Anwendung. |

Gibt 1 für ja und 0 für nein zurück.

## live_block_break

Zerstört den Block an der angegebenen Position wie `destroyBlock` in Vanilla, einschließlich Partikeln und Geräusch.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 305 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_block_break(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t drop);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `drop` | `bool` | Ob der Block die Beute fallen lässt, die beim Abbauen ohne Werkzeug anfällt. |

Gibt 1 für ja und 0 für nein zurück.

## live_block_update

Informiert die Nachbarblöcke oder die Clients über eine Änderung an der angegebenen Position.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 306 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_block_update(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t what, uint32_t side, uint32_t source);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `what` | [`enum:LiveUpdate`](types.md#liveupdate) | Wer benachrichtigt wird. |
| `side` | `u32` | Die von `what` angegebene Seite: 0 unten, 1 oben, 2 Norden, 3 Süden, 4 Westen, 5 Osten. |
| `source` | `u32` | Der Blockzustand, dessen Block sich verändert hat. |

Gibt bei Erfolg 0 zurück.

## live_signal

Die Stärke eines Redstone-Signals an einer Position von 0 bis 15.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 307 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_signal(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t what, uint32_t side);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `what` | [`enum:LiveSignal`](types.md#livesignal) | Die Signalart. |
| `side` | `u32` | Die von `what` angegebene Seite: 0 unten, 1 oben, 2 Norden, 3 Süden, 4 Westen, 5 Osten. |

Gibt die Anzahl zurück. Das Signal.

## live_signal_set

Überschreibt die vom Blockzustand vorgegebenen Redstone-Signale eines Plugin-Blocks, bis der Block entfernt wird. Bei anderen Blöcken lautet das Ergebnis `bad_argument`. Aktualisiere anschließend die Nachbarblöcke.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 308 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_signal_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t weak, uint32_t strong, int32_t analog);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `weak` | `u32` | `getSignal` für jede Seite mit je 4 Bits. Die niedrigsten Bits gehören zu Seite 0. |
| `strong` | `u32` | `getDirectSignal` für jede Seite im selben Format. |
| `analog` | `i32` | Der von Komparatoren gelesene Wert von 0 bis 15 oder -1 für keine Ausgabe. |

Gibt bei Erfolg 0 zurück.

## live_tick_schedule

Plant mit `scheduleTick` einen Tick für den Block an einer Position. Ein dort bereits für diesen Block geplanter Tick bleibt unverändert. Schützt ein anderes Plugin die Position, lautet das Ergebnis `conflict`, außer der Block gehört dem aufrufenden Plugin.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 309 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_tick_schedule(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t delay, int32_t priority);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `delay` | `u32` | Verzögerung in Ticks, höchstens 72,000. |
| `priority` | `i32` | Die Priorität von -3 bis 3. Kleinere Werte kommen zuerst. 0 ist die normale Priorität. |

Gibt bei Erfolg 0 zurück.

## live_block_entity_read

Die gespeicherten Daten der Blockentität an einer Position. Fehlt sie, lautet das Ergebnis `not_found`. Seit 1.173 wird das andere Plugin vorher mit `block_entity_read` gefragt, sodass auch enthalten ist, was es nur im Speicher hielt. Nicht gefragt wird ein Plugin, das mitten in einem Aufruf ist oder dessen Instanz nicht läuft. Solange ein anderes Plugin dieses hier fragt, wird keines gefragt: Dann kommt, was zuletzt geschrieben wurde. Hielten andere Plugins den Tick schon so lange auf, wie der Watchdog es zulässt, lautet das Ergebnis `budget_exceeded`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 310 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_block_entity_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Ergebnis: `bytes`. Ein namenloses binäres NBT-Compound.

## live_block_entity_write

Setzt die Daten der Blockentität an einer Position. Typ und Position bleiben unverändert. Bei einer Blockentität des Plugins bestimmt `client`, welche Daten Clients jetzt und zusammen mit dem Chunk erhalten. Sonst entscheidet Vanilla. Seit 1.173 erfährt das Plugin einer fremden Blockentität davon durch `block_entity_data`, nach `place` des Blocks. Bis dahin ergeben Container- und Speicheraufrufe für diesen Block `conflict`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 311 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_block_entity_write(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* saved_ptr, size_t saved_len, const uint8_t* client_ptr, size_t client_len, uint32_t send);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `saved` | `bytes` | Die zu speichernden Daten als unbenanntes binäres NBT-Compound oder ein leerer Wert, um sie unverändert zu lassen. |
| `client` | `bytes` | Die Clientdaten als unbenanntes binäres NBT-Compound oder ein leerer Wert, um sie unverändert zu lassen. |
| `send` | `bool` | Ob die Daten jetzt an die Spieler gesendet werden, die den Chunk sehen. |

Gibt bei Erfolg 0 zurück.

## live_chunk_state

Der Ladestatus eines Chunks als Bitmaske. Bitwert 1 bedeutet vollständig geladen, 2 steht für aktive Block-Ticks und 4 für aktive Entitäts-Ticks. Bitwert 8 bedeutet, dass irgendein Plugin ihn mit `live_chunk_pause` pausiert hat (seit 1.63). Er kann auch bei einem nicht geladenen Chunk gesetzt sein. Prüfe deshalb Bitwert 1, um zu erfahren, ob der Chunk geladen ist, und nicht, ob das Ergebnis 0 ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 312 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_chunk_state(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `chunk_x` | `i32` | Die X-Koordinate des Chunks. |
| `chunk_z` | `i32` | Die Z-Koordinate des Chunks. |

Gibt die Anzahl zurück. Die Bits.

## live_worlds

Alle geöffneten Welten, beginnend mit der Oberwelt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 313 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_worlds(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Die Handles, jeweils als `u64` in Little-Endian-Reihenfolge.

## live_world

Zeit, Wetter und Höhe einer Welt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 314 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_world(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |

Ergebnis: [`layout:LiveWorld`](types.md#liveworld). Der aktuelle Zustand der Welt.

## live_clip

Der erste Block oder die erste Flüssigkeit, auf die eine Strecke gemäß `Level.clip` trifft. Die Strecke darf sich pro Achse über höchstens 4,096 Blöcke erstrecken.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 315 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_clip(uint64_t ctx, uint64_t world, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `from` | [`layout:Vec3`](types.md#vec3) | Der Startpunkt. |
| `to` | [`layout:Vec3`](types.md#vec3) | Der Endpunkt. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Welche Form jedes Blocks zählt. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Welche Flüssigkeiten zählen. |

Ergebnis: [`layout:LiveHit`](types.md#livehit). Der Treffer.

## live_collide

Ermittelt gemäß `Entity.collideBoundingBox`, wie weit sich ein Quader bewegen kann. Berücksichtigt werden Blöcke, die Weltgrenze und feste Entitäten. Hindernisse werden nicht überstiegen. Pro Achse sind höchstens 1,000 Blöcke zulässig. Der Quader darf auf seinem Weg höchstens 33,554,432 Blöcke überdecken.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 316 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_collide(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, const uint8_t* motion_ptr, size_t motion_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `box` | [`layout:Aabb`](types.md#aabb) | Der Quader. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Die gewünschte Verschiebung. |
| `entity` | [`handle:entity`](README.md#handles) | Die bewegte Entität, die den Quader selbst nicht blockiert, oder 0. Kann das Null-Handle sein. |

Ergebnis: [`layout:Vec3`](types.md#vec3). Die mögliche Verschiebung.

## live_level_event

Sendet mit `levelEvent` ein Weltereignis an Spieler in der Nähe der angegebenen Position.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 317 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_level_event(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, int32_t event, int32_t data, uint64_t except);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `event` | `i32` | Die Nummer des Ereignisses. |
| `data` | `i32` | Seine Daten. |
| `except` | [`handle:player`](README.md#handles) | Ein Spieler, der die Daten nicht erhalten soll, oder 0. Kann das Null-Handle sein. |

Gibt bei Erfolg 0 zurück.

## live_destroy_progress

Zeigt mit `destroyBlockProgress` den Abbaufortschritt eines Blocks an.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 318 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_destroy_progress(uint64_t ctx, uint64_t world, int32_t breaker, int32_t x, int32_t y, int32_t z, int32_t progress);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `breaker` | `i32` | Die Netzwerk-ID der abbauenden Entität oder eine eigene Nummer des Plugins unter 0. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `progress` | `i32` | 0 bis 9 oder -1 zum Ausblenden. |

Gibt bei Erfolg 0 zurück.

## live_sound

Spielt wie `Level.playSound` ein Geräusch an einer Position für Spieler in der Nähe ab.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 319 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_sound(uint64_t ctx, uint64_t world, uint64_t sound, uint32_t source, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, uint64_t except);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `sound` | [`handle:registry_entry`](README.md#handles) | Das Geräuschereignis. |
| `source` | [`enum:SoundSource`](types.md#soundsource) | Die Lautstärkeeinstellung, die für dieses Geräusch gilt. |
| `at` | [`layout:Vec3`](types.md#vec3) | Die Position. |
| `volume` | `f32` | Lautstärke, 1 für normale Lautstärke. |
| `pitch` | `f32` | Tonhöhe, 1 für die normale Tonhöhe. |
| `except` | [`handle:player`](README.md#handles) | Ein Spieler, der die Daten nicht erhalten soll, oder 0. Kann das Null-Handle sein. |

Gibt bei Erfolg 0 zurück.

## live_particles

Zeigt Partikel wie bei `ServerLevel.sendParticles` an.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 320 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_particles(uint64_t ctx, uint64_t world, const uint8_t* particle_ptr, size_t particle_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, float speed, int32_t count, uint32_t far, uint64_t only);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `particle` | `bytes` | Das Partikel als unbenanntes binäres NBT-Compound mit `type` und den Optionen im Format von `/particle`. Ab API 1.97 kann `destination` bei einer Vibration auch eine Entität sein. Ein älterer Server lehnt das mit `bad_argument` ab. |
| `at` | [`layout:Vec3`](types.md#vec3) | Der Mittelpunkt. |
| `spread` | [`layout:Vec3`](types.md#vec3) | Die Streuung entlang jeder Achse. |
| `speed` | `f32` | Die Geschwindigkeit. |
| `count` | `i32` | Die Anzahl oder 0 für ein einzelnes Partikel, das sich entlang `spread` bewegt. |
| `far` | `bool` | Ob die Partikel bis zu einer Entfernung von 512 statt 32 Blöcken sichtbar sind. |
| `only` | [`handle:player`](README.md#handles) | Der einzige Spieler, der die Partikel sehen soll, oder 0 für alle Spieler in der Nähe. Kann das Null-Handle sein. |

Gibt bei Erfolg 0 zurück.

## live_game_event

Benachrichtigt Sculk-Sensoren und andere Empfänger über ein Spielereignis, des Spiels oder eines Plugins. Gibt `not_found` für ein Ereignis zurück, das der Server nicht kennt oder das keine Einstellungen dafür hat, und `wrong_phase`, bevor die Blockdaten der Welt bereit sind. Ist der Chunk nicht geladen, gelingt der Aufruf und niemand hört es.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 321 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_game_event(uint64_t ctx, uint64_t world, const uint8_t* event_ptr, size_t event_len, const uint8_t* at_ptr, size_t at_len, uint64_t entity);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `event` | `str` | Die ID des Spielereignisses. |
| `at` | [`layout:Vec3`](types.md#vec3) | Die Position. |
| `entity` | [`handle:entity`](README.md#handles) | Der Verursacher oder 0. Kann das Null-Handle sein. |

Gibt bei Erfolg 0 zurück.

## live_explode

Löst wie `Level.explode` eine Explosion aus. Nicht geladene Chunks gelten dabei als Luft.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 322 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_explode(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, uint64_t source, const uint8_t* damage_ptr, size_t damage_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `at` | [`layout:Vec3`](types.md#vec3) | Der Mittelpunkt. |
| `power` | `f32` | Die Explosionsstärke, bei TNT 4. |
| `fire` | `bool` | Ob die Explosion Feuer entfacht. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | Die Auswirkung auf Blöcke. |
| `source` | [`handle:entity`](README.md#handles) | Der Verursacher oder 0. Kann das Null-Handle sein. |
| `damage` | `str` | Die ID der Schadensart oder ein leerer Wert für die Standard-Schadensart der Explosion. |

Gibt bei Erfolg 0 zurück.

## live_drops

Die Beute des Blocks gemäß `Block.getDrops`, ohne ihn abzubauen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 323 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_drops(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, const uint8_t* tool_ptr, size_t tool_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `state` | `u32` | Die Laufzeit-ID des dort abzubauenden Blockzustands. |
| `tool` | `bytes` | Das verwendete Werkzeug als Stapel oder ein leerer Wert. |
| `entity` | [`handle:entity`](README.md#handles) | Die abbauende Entität oder 0. Kann das Null-Handle sein. |

Ergebnis: `bytes`. Die Stapel, jeweils mit vorangestellter Länge als `u32` in Little-Endian-Reihenfolge.

## live_loot

Ermittelt zufällige Beute anhand einer Beutetabelle.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 324 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_loot(uint64_t ctx, uint64_t world, const uint8_t* table_ptr, size_t table_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* tool_ptr, size_t tool_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `table` | `str` | Die ID der Beutetabelle. |
| `at` | [`layout:Vec3`](types.md#vec3) | Die Position. |
| `tool` | `bytes` | Das Werkzeug für die Beuteermittlung als Stapel oder ein leerer Wert. |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität für die Beuteermittlung oder 0. Kann das Null-Handle sein. |

Ergebnis: `bytes`. Die Stapel, jeweils mit vorangestellter Länge als `u32` in Little-Endian-Reihenfolge.

## live_light

Das Licht an einer Position.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 325 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_light(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t kind);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `kind` | [`enum:LiveLight`](types.md#livelight) | Die Lichtart. |

Gibt die Anzahl zurück. Die Lichtstärke von 0 bis 15.

## live_biome

Das Biom an einer Stelle.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 326 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_biome(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Ergebnis: `bytes`. Die ID des Bioms.

## live_survives

Ob der Blockzustand an dieser Position bestehen kann (`canSurvive`).

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 327 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_survives(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `state` | `u32` | Die Laufzeit-ID des Blockzustands. |

Gibt 1 für ja und 0 für nein zurück.

## live_entities

Alle Entitäten außer Zuschauern, deren Kollisionsquader den angegebenen Quader gemäß `Level.getEntities` berührt. Die Körperteile eines Enderdrachen folgen am Ende unter `others`. Nur `live_entity`, `live_entity_hurt`, `live_entity_attacked` und `live_explode` akzeptieren sie. Für alle anderen Funktionen gelten sie als nicht mehr vorhanden.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 328 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entities(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint32_t what, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `box` | [`layout:Aabb`](types.md#aabb) | Der Quader. |
| `what` | [`enum:LiveEntities`](types.md#liveentities) | Die gewünschten Arten als ein oder mehrere gesetzte Bits. |

Ergebnis: [`layouts:LiveEntity`](types.md#liveentity). Die Entitäten.

## live_entity

Der aktuelle Zustand einer Entität. Liefert `not_found`, sobald die Entität nicht mehr existiert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 329 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, auch die eines Spielers. |

Ergebnis: [`layout:LiveEntity`](types.md#liveentity). Die Entität.

## live_entity_by_uuid

Die Entität mit der angegebenen UUID, einschließlich Spielerentitäten.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 330 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Die UUID. |

Ergebnis: [`handle:entity`](README.md#handles). Die Entität.

## live_entity_spawn

Fügt einer Welt wie `addFreshEntity` sofort eine Entität hinzu. Für eigene Entitätstypen des Plugins ist kein NBT erforderlich.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 331 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_spawn(uint64_t ctx, uint64_t world, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `kind` | [`handle:registry_entry`](README.md#handles) | Der Entitätstyp. |
| `at` | [`layout:Location`](types.md#location) | Die Position. Das Feld `world` wird nicht gelesen. |
| `nbt` | `bytes` | Die von `/summon` akzeptierten Daten als unbenanntes binäres NBT-Compound oder ein leerer Wert. |

Ergebnis: [`handle:entity`](README.md#handles). Die Entität.

## live_item_spawn

Lässt einen Stapel als Gegenstandsentität fallen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 332 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_item_spawn(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, const uint8_t* motion_ptr, size_t motion_len, const uint8_t* stack_ptr, size_t stack_len, int32_t delay, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `at` | [`layout:Vec3`](types.md#vec3) | Die Position. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Seine Geschwindigkeit. |
| `stack` | `bytes` | Der Gegenstandsstapel. |
| `delay` | `i32` | Anzahl der Ticks, in denen der Gegenstand nicht aufgesammelt werden kann, oder 32767 für unbegrenzte Dauer. |

Ergebnis: [`handle:entity`](README.md#handles). Die Gegenstandsentität.

## live_entity_remove

Entfernt eine Entität aus der Welt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 333 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_remove(uint64_t ctx, uint64_t entity, uint32_t how);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, keine Spielerentität. |
| `how` | [`enum:LiveRemove`](types.md#liveremove) | Die Art der Entfernung. |

Gibt bei Erfolg 0 zurück.

## live_entity_place

Versetzt eine Entität an eine Position, ohne den Weg dorthin zu prüfen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 334 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_place(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len, uint32_t how);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, auch die eines Spielers. |
| `at` | [`layout:Location`](types.md#location) | Zielposition und Blickrichtung. `world` muss die aktuelle Welt der Entität oder 0 sein. |
| `how` | [`enum:LivePlace`](types.md#liveplace) | Die Art der Positionsänderung. |

Gibt bei Erfolg 0 zurück.

## live_entity_move

Bewegt eine Entität wie `Entity.move` unter Berücksichtigung von Kollisionen sowie Block- und Falleffekten. Pro Achse sind höchstens 1,000 Blöcke zulässig. Der Kollisionsquader darf auf seinem Weg höchstens 33,554,432 Blöcke überdecken.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 335 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_move(uint64_t ctx, uint64_t entity, uint32_t mover, const uint8_t* motion_ptr, size_t motion_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, keine Spielerentität. |
| `mover` | [`enum:LiveMover`](types.md#livemover) | Die Ursache der Bewegung. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Die Entfernung. |

Ergebnis: [`layout:Vec3`](types.md#vec3). Die tatsächlich zurückgelegte Strecke.

## live_entity_motion

Legt die Geschwindigkeit einer Entität fest.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 336 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_motion(uint64_t ctx, uint64_t entity, const uint8_t* motion_ptr, size_t motion_len, uint32_t sync);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, auch die eines Spielers. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Die Geschwindigkeit, in Blöcken pro Tick. |
| `sync` | `bool` | Ob die Geschwindigkeit sofort an Clients gesendet wird (`hurtMarked`). |

Gibt bei Erfolg 0 zurück.

## live_entity_set

Setzt einen beschreibbaren Zahlenwert einer Entität. Bei schreibgeschützten Feldern kommt `unsupported` zurück. Die Felder ab `interested` nehmen 0 oder 1 oder eine ganze Zahl aus ihrem Bereich an. Sie wirken so, wie es die KI des Mobs selbst täte, und diese kann sie im nächsten Tick wieder ändern. Es gelten dieselben Fehler wie bei `live_entity_get`. `conflict` kommt zurück, wenn ein anderes Plugin den Mob schützt oder er dafür erst etwas tun muss, zum Beispiel trinken.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 337 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_set(uint64_t ctx, uint64_t entity, uint32_t what, double value);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, auch die eines Spielers. |
| `what` | [`enum:LiveField`](types.md#livefield) | Die Auswahl. |
| `value` | `f64` | Der Wert, bei Wahrheitswerten 0 oder 1. |

Gibt bei Erfolg 0 zurück.

## live_entity_read

Die gespeicherten Entitätsdaten, wie sie `/data get entity` anzeigt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 338 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_read(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, auch die eines Spielers. |

Ergebnis: `bytes`. Ein namenloses binäres NBT-Compound.

## live_entity_write

Führt Daten wie `/data merge entity` mit den vorhandenen Entitätsdaten zusammen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 339 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_write(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, keine Spielerentität. |
| `nbt` | `bytes` | Ein namenloses binäres NBT-Compound. |

Gibt bei Erfolg 0 zurück.

## live_entity_kept

Die vom Plugin an einer Entität gespeicherten Daten. Bei eigenen Entitätstypen umfasst das die oberste Ebene des Entitäts-NBT, auch aus `/summon`, Strukturen und gespeicherten Chunks. Ausgenommen sind gemeinsame Entitätsdaten und synchronisierte Werte.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 340 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_kept(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, auch die eines Spielers. |

Ergebnis: `bytes`. Das von `live_entity_keep` gesetzte unbenannte binäre NBT-Compound oder ein leerer Wert.

## live_entity_keep

Speichert Plugin-Daten zusammen mit einer Entität. Bei eigenen Entitätstypen liegen sie auf der obersten Ebene des Entitäts-NBT, sonst unter `calcite:` gefolgt von der Plugin-ID in den benutzerdefinierten Daten (`data`). Auch bei eigenen Typen landen Schlüssel, die jede Entität speichert, unter `data`. Schlüssel mit den Namen synchronisierter Daten werden ausgelassen, da `live_entity_slot` diese Werte setzt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 341 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_keep(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, auch die eines Spielers. |
| `nbt` | `bytes` | Ein unbenanntes binäres NBT-Compound oder ein leerer Wert zum Löschen der Daten. |

Gibt bei Erfolg 0 zurück.

## live_entity_client

Legt fest, welche Daten ein Client künftig nach den regulären Paketen erhält, sobald eine Entität des Plugin-Typs für ihn sichtbar wird. Die Daten werden nicht gespeichert. Spieler in der Nähe sehen neue Entitäten bereits beim Hinzufügen durch `live_entity_spawn`. Sende die Nutzdaten selbst an diese Spieler, die du mit `live_watchers` ermitteln kannst.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 342 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_client(uint64_t ctx, uint64_t entity, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität. |
| `channel` | `str` | Der benutzerdefinierte Kanal für die Nutzdaten. |
| `payload` | `bytes` | Die Nutzdaten. |

Gibt bei Erfolg 0 zurück.

## live_entity_slot

Setzt einen synchronisierten Datenslot einer Entität eines Plugin-Typs.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 343 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_slot(uint64_t ctx, uint64_t entity, uint32_t slot, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität. |
| `slot` | `u32` | Der Index des Slots in `data` des Entitätstyps, beginnend bei 0. |
| `value` | `bytes` | Der Wert in der Netzwerkdarstellung des Slot-Codecs. |

Gibt bei Erfolg 0 zurück.

## live_entity_hurt

Fügt einer Entität wie `hurtServer` Schaden zu. Sofern Schutzregeln den Schaden nicht bereits verhindern, können die `entity_damage`-Handler anderer Plugins ihn ändern oder ganz verhindern. Entitäten eines Plugin-Typs erhalten stattdessen ihren `hurt`-Callback.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 344 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_hurt(uint64_t ctx, uint64_t entity, const uint8_t* damage_ptr, size_t damage_len, float amount, uint64_t source, uint64_t direct);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, auch die eines Spielers. |
| `damage` | `str` | Die ID der Schadensart. |
| `amount` | `f32` | Die Schadenshöhe. |
| `source` | [`handle:entity`](README.md#handles) | Der Verursacher oder 0. Kann das Null-Handle sein. |
| `direct` | [`handle:entity`](README.md#handles) | Die Entität, die den Treffer unmittelbar verursacht hat, oder 0. Kann das Null-Handle sein. |

Gibt 1 für ja und 0 für nein zurück.

## live_entity_ride

Lässt eine Entität wie bei `startRiding` auf einer anderen reiten. Bei einem Fehlschlag, etwa wenn ein anderes Plugin eine der Entitäten schützt, ist das Ergebnis falsch. Absteigen ist auch dann möglich.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 345 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_ride(uint64_t ctx, uint64_t entity, uint64_t vehicle, uint32_t force);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, auch die eines Spielers. |
| `vehicle` | [`handle:entity`](README.md#handles) | Die zu reitende Entität oder 0 zum Absteigen. Kann das Null-Handle sein. |
| `force` | `bool` | Ob das Aufsteigen auch dann erlaubt ist, wenn die Entität es von sich aus nicht könnte. |

Gibt 1 für ja und 0 für nein zurück.

## live_entity_riders

Die auf einer Entität reitenden Entitäten in ihrer Reihenfolge.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 346 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_riders(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität. |

Ergebnis: `bytes`. Die Handles, jeweils als `u64` in Little-Endian-Reihenfolge.

## live_entity_stack

Was die Entität hält oder trägt bzw. welchen Stapel sie darstellt oder anzeigt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 347 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_stack(uint64_t ctx, uint64_t entity, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität. |
| `slot` | [`enum:LiveSlot`](types.md#liveslot) | Die Position. |

Ergebnis: `bytes`. Der Stapel oder nichts.

## live_entity_stack_set

Legt fest, was die Entität hält oder trägt bzw. welchen Stapel sie darstellt oder anzeigt. Alle Beobachter erhalten die Änderung sofort.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 348 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_stack_set(uint64_t ctx, uint64_t entity, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität. |
| `slot` | [`enum:LiveSlot`](types.md#liveslot) | Die Position. |
| `stack` | `bytes` | Der Stapel oder nichts. |

Gibt bei Erfolg 0 zurück.

## live_watchers

Die Spieler, die eine Entität sehen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 349 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_watchers(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität. Spieler sehen sich selbst. |

Ergebnis: `bytes`. Die Handles, jeweils als `u64` in Little-Endian-Reihenfolge.

## live_chunk_watchers

Die Spieler, die einen Chunk sehen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 350 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_chunk_watchers(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `chunk_x` | `i32` | Die X-Koordinate des Chunks. |
| `chunk_z` | `i32` | Die Z-Koordinate des Chunks. |

Ergebnis: `bytes`. Die Handles, jeweils als `u64` in Little-Endian-Reihenfolge.

## live_player

Der aktuelle Zustand eines Spielers.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 351 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_player(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |

Ergebnis: [`layout:LivePlayer`](types.md#liveplayer). Der Spieler.

## live_player_stack

Ein Stapel im Inventar eines Spielers.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 352 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_player_stack(uint64_t ctx, uint64_t player, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `slot` | `u32` | Die Slotnummer. 0 bis 35 stehen für das Inventar mit der Schnellzugriffsleiste zuerst, 36 bis 39 für Füße, Beine, Brust und Kopf, 40 für die Nebenhand. |

Ergebnis: `bytes`. Der Stapel oder nichts.

## live_player_stack_set

Setzt einen Stapel in das Inventar eines Spielers.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 353 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_player_stack_set(uint64_t ctx, uint64_t player, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `slot` | `u32` | Der Slot, wie in `live_player_stack`. |
| `stack` | `bytes` | Der Stapel oder nichts. |

Gibt bei Erfolg 0 zurück.

## live_player_give

Fügt dem Inventar eines Spielers mit `Inventory.add` einen Stapel hinzu.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 354 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_player_give(uint64_t ctx, uint64_t player, const uint8_t* stack_ptr, size_t stack_len, uint32_t drop, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `stack` | `bytes` | Der Gegenstandsstapel. |
| `drop` | `bool` | Ob überschüssige Gegenstände dem Spieler vor die Füße fallen. |

Ergebnis: `bytes`. Der übrige Stapel, der weder ins Inventar passte noch fallen gelassen wurde, oder ein leerer Wert.

## live_player_cooldown

Liest und setzt die Dauer, für die ein Spieler einen Gegenstand nicht benutzen kann.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 355 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_player_cooldown(uint64_t ctx, uint64_t player, uint32_t item, int32_t ticks);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `item` | `u32` | Die Laufzeit-ID des Gegenstands. |
| `ticks` | `i32` | Anzahl der Ticks ab jetzt oder -1, um die Dauer unverändert zu lassen. `bad_argument`, wenn das Ende außerhalb des Bereichs der Uhr liegt. |

Gibt die Anzahl zurück. Vor dem Aufruf verbleibende Ticks.

## live_player_grant

Markiert ein Fortschrittskriterium für einen Spieler als erfüllt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 356 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_player_grant(uint64_t ctx, uint64_t player, const uint8_t* advancement_ptr, size_t advancement_len, const uint8_t* criterion_ptr, size_t criterion_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `advancement` | `str` | Die ID des Fortschritts. |
| `criterion` | `str` | Das Kriterium oder ein leerer Wert für alle Kriterien. |

Gibt 1 für ja und 0 für nein zurück.

## live_player_stat_add

Erhöht einen Statistikwert eines Spielers.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 357 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_player_stat_add(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len, int32_t amount);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `kind` | `str` | Der Typ der Statistik, wie `minecraft:used`. |
| `name` | `str` | Was gezählt wird, etwa `minecraft:stick`. |
| `amount` | `i32` | Der zu addierende Betrag. |

Gibt bei Erfolg 0 zurück.

## live_player_using

Lässt einen Spieler die Benutzung des gehaltenen Gegenstands beginnen oder beenden. Die Benutzung dauert so lange, wie der Gegenstand vorgibt. Ohne eigene Nutzungsdauer endet sie erst, wenn das Plugin sie beendet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 358 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_player_using(uint64_t ctx, uint64_t player, uint32_t hand, uint32_t on);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `hand` | `u32` | 0 die Haupthand, 1 die Nebenhand. |
| `on` | `bool` | Ob die Benutzung beginnen soll. |

Gibt bei Erfolg 0 zurück.

## live_menu_open

Öffnet für einen Spieler ein Plugin-Menü und schließt das bisherige Menü. Ist ein Titel angegeben und kennt der Client den Menütyp nicht, lautet das Ergebnis `unsupported`. Spieleraktionen lösen die Live-Aufrufe `menu_click`, `menu_button` und `menu_close` aus.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 359 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_menu_open(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `menu` | [`handle:registry_entry`](README.md#handles) | Der Menütyp. |
| `title` | `bytes` | Der Titel als unbenannte binäre NBT-Textkomponente. Lasse ihn leer, wenn das Plugin das Paket selbst sendet. |

Gibt die Anzahl zurück. Die Nummer des Fensters.

## live_menu_slots

Übermittelt den vollständigen Inhalt des geöffneten Plugin-Menüs eines Spielers. Der Client erhält nur die ihm fehlenden Daten.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 360 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_menu_slots(uint64_t ctx, uint64_t player, const uint8_t* stacks_ptr, size_t stacks_len, const uint8_t* carried_ptr, size_t carried_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `stacks` | `bytes` | Der Stapel jedes Slots mit vorangestellter Länge als `u32` in Little-Endian-Reihenfolge. |
| `carried` | `bytes` | Der Stapel auf dem Cursor, oder nichts. |

Gibt bei Erfolg 0 zurück.

## live_menu_slot

Sendet einen Stapel des Plugin-Menüs, das ein Spieler geöffnet hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 361 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_menu_slot(uint64_t ctx, uint64_t player, int32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `slot` | `i32` | Der Slot oder -1 für den Cursor. |
| `stack` | `bytes` | Der Stapel oder nichts. |

Gibt bei Erfolg 0 zurück.

## live_menu_number

Sendet einen Zahlenwert des geöffneten Plugin-Menüs eines Spielers (`ContainerData`).

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 362 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_menu_number(uint64_t ctx, uint64_t player, uint32_t index, int32_t value);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `index` | `u32` | Die Auswahl. |
| `value` | `i32` | Der Zahlenwert von -32768 bis 32767. |

Gibt bei Erfolg 0 zurück.

## live_menu_close

Schließt das geöffnete Plugin-Menü eines Spielers, ohne den Live-Aufruf `menu_close` auszulösen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 363 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_menu_close(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |

Gibt bei Erfolg 0 zurück.

## live_container

Der Container an einer Blockposition, etwa eine Truhe. Bei Doppeltruhen umfasst er beide Hälften. Fehlt ein Container, lautet das Ergebnis `not_found`. Das gilt auch für Blöcke anderer Plugins mit `container` und `container_shared` in der Definition: Deren Instanz antwortet wie bei einem Trichter. Liefert die Anzahl der Slots. Für Container des eigenen Plugins und, solange dieses Plugin selbst einen solchen Aufruf beantwortet, auch für die anderer Plugins ist das Ergebnis `not_found`. Der Zugriff auf die Behälter eines anderen Plugins ist ab Plugin-API 1.64 möglich; ein Aufrufer, der ältere Server unterstützt, sollte zuerst prüfen, dass `abi_version()` mindestens `0x10040` (1.64) ist. Dieser und die anderen Aufrufe für Container ergeben `budget_exceeded`, wenn die Zeit im Tick für andere Plugins aufgebraucht ist und das andere Plugin deshalb nicht gefragt wurde, und `service_failed`, wenn es gefragt wurde und scheiterte. Ein Plugin mit einer `api_version` unter 1.138 erhält für beides `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 364 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_container(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Gibt die Anzahl zurück. Die Anzahl der Slots.

## live_container_read

Der Inhalt der Slots eines Containers.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 365 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_container_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Ergebnis: `bytes`. Für jeden belegten Slot zuerst die Slotnummer und die Länge des Stapels als `u32` in Little-Endian-Reihenfolge, dann der Stapel selbst.

## live_container_set

Setzt den Inhalt eines Containerslots und benachrichtigt alle Beobachter. Schützt ein anderes Plugin den Container oder eine der beiden Hälften einer Doppeltruhe, lautet das Ergebnis `conflict`. Konnte das Plugin, dem der Container gehört, den Stapel nicht annehmen, lautet das Ergebnis `service_failed`; es kann ihn aber schon abgelegt haben, bevor es scheiterte.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 366 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_container_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `slot` | `u32` | Der Slot. |
| `stack` | `bytes` | Der Stapel oder nichts. |

Gibt bei Erfolg 0 zurück.

## live_container_side

Die von einer bestimmten Seite aus zugänglichen Slots eines Containers.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 367 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_container_side(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | Die Seite (0 unten, 1 oben, 2 Norden, 3 Süden, 4 Westen, 5 Osten). |

Ergebnis: `bytes`. Die Nummer jedes Slots als `u32` in Little-Endian-Reihenfolge.

## live_container_may

Ob sich ein Stapel in einen Containerslot legen oder daraus entnehmen lässt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 368 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_container_may(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len, uint32_t side, uint32_t take);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `slot` | `u32` | Der Slot. |
| `stack` | `bytes` | Der Gegenstandsstapel. |
| `side` | `u32` | Die Zugriffsseite oder 6 für einen Zugriff ohne Seitenangabe. |
| `take` | `bool` | Ob der Stapel entnommen wird. |

Gibt 1 für ja und 0 für nein zurück.

## live_tag

Die Einträge eines Tags.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 369 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_tag(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `registry` | `str` | Die Registry, etwa `minecraft:item`. |
| `tag` | `str` | Die ID des Tags, ohne `#`. |

Ergebnis: `bytes`. Die Laufzeit-IDs der Einträge in der Reihenfolge des Tags, jeweils als `u32` in Little-Endian-Reihenfolge.

## live_resources

Die Dateien der Datenpakete in einem Ordner und seinen Unterordnern.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 370 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_resources(uint64_t ctx, const uint8_t* folder_ptr, size_t folder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `folder` | `str` | Der Ordner in jedem Namensraum, wie `recipe` oder `recipe/crafting`. |

Ergebnis: `bytes`. Die sortierten Datei-IDs mit Ordner und Endung, etwa `create:recipe/crafting/shaft.json`, jeweils mit einem Nullbyte abgeschlossen.

## live_resource

Eine Datei aus dem Datenpaket mit der höchsten Priorität, das sie enthält.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 371 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_resource(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `id` | `str` | Die Datei unter der von `live_resources` zurückgegebenen ID. |

Ergebnis: `bytes`. Der Dateiinhalt.

## live_item

Die Standardkomponenten eines Gegenstands.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 372 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_item(uint64_t ctx, uint32_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `item` | `u32` | Die Laufzeit-ID des Gegenstands. |

Ergebnis: `bytes`. Ein unbenanntes binäres NBT-Compound mit den Komponenten unter ihrer jeweiligen ID im Datenpaketformat.

## live_burn_time

Die Brenndauer eines Gegenstands als Ofenbrennstoff oder 0, wenn er nicht brennt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 373 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_burn_time(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `stack` | `bytes` | Der Gegenstandsstapel. |

Gibt die Anzahl zurück. Die Anzahl der Ticks.

## live_act

Führt ohne Spieler eine Spieleraktion mit einem Gegenstandsstapel in der Hand aus. Die Funktion benutzt den Gegenstand, baut damit einen Block ab oder trifft eine Entität. Von anderen Plugins werden nur die Handler für `entity_damage` und `entity_heal` aufgerufen. Was deren Schutzregeln vor Plugin-Zugriffen schützen, bleibt unverändert. Dann liefert die Funktion 0 und den unveränderten Stapel. Die Aktion zählt für keine Statistik und keinen Fortschritt. Getötete Mobs geben keine Erfahrung und beim Platzieren steht kein Spieler im Weg. Beim Benutzen oder Abbauen eines Plugin-Blocks entfallen `use`, `before_break` und `break`. Aktionen mit Zeitbedarf wie Essen oder das Spannen eines Bogens beginnen lediglich. Das Ergebnis ist dann 1 mit unverändertem Stapel. Beute aus abgebauten Blöcken oder getöteten Mobs bleibt in der Welt liegen. `living_drops` folgt nach dem Aufruf.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 374 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_act(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `act` | [`layout:LiveAct`](types.md#liveact) | Die Aktion, ihr Ort und der ausführende Akteur. |
| `stack` | `bytes` | Der Stapel in der Haupthand, oder nichts. |

Ergebnis: `bytes`. Das Ergebnis beginnt mit 1 als `u32` in Little-Endian-Reihenfolge, wenn die Aktion etwas bewirkt hat, sonst mit 0. Darauf folgen der verbleibende Stapel in der Hand und alle Stapel, die ins Spielerinventar gelangt wären, jeweils mit vorangestellter Länge.

## live_stack_encode

Der Stapel im Paketformat des Spiels (`ItemStack.OPTIONAL_STREAM_CODEC`) zur Einbettung in benutzerdefinierte Nutzdaten.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 375 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_stack_encode(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `stack` | `bytes` | Der Gegenstandsstapel. |

Ergebnis: `bytes`. Die Bytes des Stapels im Paketformat.

## live_stack_decode

Liest einen Stapel im Netzwerkformat des Spiels. Beginnen die Daten nicht mit einem Stapel, lautet das Ergebnis `bad_argument`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 376 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_stack_decode(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `data` | `bytes` | Die Eingabedaten. Auf den Stapel dürfen weitere Bytes folgen. |

Ergebnis: `bytes`. Länge des Stapels in Byte als `u32` in Little-Endian-Reihenfolge, dann der Stapel.

## live_stack_json

Liest einen Stapel aus JSON im Datenpaketformat, etwa ein Rezeptergebnis mit `id`, `count` und `components`. Lassen sich die Daten nicht lesen, lautet das Ergebnis `bad_argument`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 377 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_stack_json(uint64_t ctx, const uint8_t* json_ptr, size_t json_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `json` | `str` | Das JSON. |

Ergebnis: `bytes`. Der Gegenstandsstapel.

## live_may_build

Prüft gemäß `mayInteract`, ob ein Spieler den Block an einer Position in seiner Welt ändern darf. Die Position muss außerhalb des Spawnschutzes liegen oder der Spieler muss Operator sein. Außerdem muss sie innerhalb der Weltgrenze liegen und kein Plugin darf dort über `world_guards_set` das Bauen oder Abbauen verhindern. Den Spielmodus prüft `live_may_use` separat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 378 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_may_build(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Gibt 1 für ja und 0 für nein zurück.

## live_craft

Ermittelt das Ergebnis eines Handwerksrezepts im Raster. Das schließt Spezialrezepte etwa für Feuerwerk, Färben und Reparaturen ein. Passt kein Rezept, lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 379 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_craft(uint64_t ctx, uint64_t world, uint32_t width, uint32_t height, const uint8_t* grid_ptr, size_t grid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt, aus der Kartenrezepte die Kartendaten lesen. |
| `width` | `u32` | Die Rasterbreite von 1 bis 16. |
| `height` | `u32` | Die Rasterhöhe von 1 bis 16. |
| `grid` | `bytes` | Die Stapel zeilenweise, jeweils mit vorangestellter Länge als `u32` in Little-Endian-Reihenfolge. |

Ergebnis: `bytes`. Die Rezept-ID mit vorangestellter Länge als `u32` in Little-Endian-Reihenfolge. Im selben Format folgen das Ergebnis und für jeden Slot der Stapel, der nach einmaligem Herstellen zurückbleibt. Wird der Gegenstand vollständig verbraucht, bleibt der Eintrag leer.

## live_player_stacks

Alle Stapel im Inventar eines Spielers.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 380 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_player_stacks(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |

Ergebnis: `bytes`. Die Stapel der Slots 0 bis 40 gemäß der Nummerierung von `live_player_stack`, jeweils mit vorangestellter Länge als `u32` in Little-Endian-Reihenfolge.

## live_block_shape

Der Blockzustand, der sich bei einer Formänderung eines Nachbarblocks gemäß `updateShape` ergeben würde. Der Zustand wird nicht gesetzt, kann aber wie bei einer echten Änderung einen Tick einplanen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 381 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_block_shape(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint32_t side);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `state` | `u32` | Der Blockzustand. |
| `side` | `u32` | Die Seite zum Nachbarblock (0 unten, 1 oben, 2 Norden, 3 Süden, 4 Westen, 5 Osten). |

Gibt die Anzahl zurück. Der resultierende Blockzustand.

## live_block_entity_client

Die Daten, die Clients für eine Blockentität erhalten, gemäß `getUpdateTag` einschließlich `id`. Fehlt die Blockentität, lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 382 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_block_entity_client(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Ergebnis: `bytes`. Ein unbenanntes NBT-Compound.

## live_portal_exit

Ermittelt das Ziel beim Betreten eines Netherportalblocks. Dafür muss der Server Chunks laden und gegebenenfalls ein Gegenportal erzeugen. Da das während des Aufrufs nicht möglich ist, liefert der erste Aufruf `conflict`. Der Server ermittelt das Ziel am Tickende vor `tick_end`. Derselbe Aufruf liefert dann 100 Ticks lang das Ergebnis. Führt das Portal nirgendwohin, lautet es `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 383 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_portal_exit(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt, in der das Portal ist. |
| `x` | `i32` | Die X-Koordinate des Portalblocks. |
| `y` | `i32` | Die Y-Koordinate. |
| `z` | `i32` | Die Z-Koordinate. |
| `side` | `u32` | Die Blickrichtung beim Eintritt (2 Norden, 3 Süden, 4 Westen, 5 Osten). |

Ergebnis: [`layout:LivePortalExit`](types.md#liveportalexit). Die Austrittsposition.

## live_entity_effect

Gibt einer lebenden Entität einschließlich Spielern sofort einen Effekt (`addEffect`) oder entfernt einen oder alle Effekte (`removeEffect` und `removeAllEffects`). Das Ergebnis gibt an, ob sich die Effekte geändert haben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 384 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_effect(uint64_t ctx, uint64_t entity, const uint8_t* effect_ptr, size_t effect_len, int32_t ticks, int32_t amplifier, uint32_t flags);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität. |
| `effect` | `str` | Die Effekt-ID oder ein leerer Wert für alle Effekte, wenn `ticks` den Wert 0 hat. |
| `ticks` | `i32` | Die Dauer in Ticks, -1 für unbegrenzte Dauer oder 0 zum Entfernen. |
| `amplifier` | `i32` | Die Effektstufe minus eins, von 0 bis 255. |
| `flags` | `u32` | Bitmaske mit 1 für Umgebungseffekte wie bei Leuchtfeuern, 2 für Partikel und 4 für ein Symbol. |

Gibt 1 für ja und 0 für nein zurück.

## live_fluid_tick

Plant einen Tick für die Flüssigkeit an einer Position oder entfernt dort ausstehende Flüssigkeits-Ticks. Ohne aktualisierbare Flüssigkeit geschieht nichts. Schützt ein anderes Plugin die Position, lautet das Ergebnis `conflict`, außer der Block gehört dem aufrufenden Plugin.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 385 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_fluid_tick(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, int32_t delay);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `delay` | `i32` | Verzögerung in Ticks oder -1, um wartende Einträge zu entfernen. |

Gibt bei Erfolg 0 zurück.

## live_scores

Die Punktestände eines Scoreboard-Ziels. Fehlt das Ziel, lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 386 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_scores(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `objective` | `str` | Der Name des Ziels. |

Ergebnis: `bytes`. Der Titel als unbenannte NBT-Textkomponente mit vorangestellter Länge als `u32` in Little-Endian-Reihenfolge. Für jeden Eintrag folgen der Spielername oder die Entitäts-UUID mit derselben Längenangabe und der Punktestand als `i32` in Little-Endian-Reihenfolge.

## live_objective_add

Fügt ein Scoreboard-Ziel hinzu. Existiert bereits eines mit diesem Namen, bleibt es unverändert und die Funktion gibt falsch zurück. Bei unbekanntem Kriterium lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 387 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_objective_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* criterion_ptr, size_t criterion_len, const uint8_t* title_ptr, size_t title_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Sein Name. |
| `criterion` | `str` | Das Zählkriterium oder `dummy` für ausschließlich manuell gesetzte Werte. |
| `title` | `bytes` | Der Titel als unbenannte NBT-Textkomponente oder ein leerer Wert, um den Namen zu verwenden. |

Gibt 1 für ja und 0 für nein zurück.

## live_score_set

Setzt einen Punktestand. Bei fehlendem Ziel liefert die Funktion `not_found`, bei einem automatisch gezählten Kriterium `conflict`. Ein Beispiel für ein solches Kriterium ist `health`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 388 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_score_set(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len, int32_t value);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `objective` | `str` | Der Name des Ziels. |
| `holder` | `str` | Der Inhaber des Punktestands als Spielername oder beliebiger anderer Text. |
| `value` | `i32` | Der Punktestand. |

Gibt bei Erfolg 0 zurück.

## live_player_stat_value

Liest einen Statistikwert eines Spielers. Wurde noch nichts gezählt, ist der Wert 0. Bei einer unbekannten Statistik lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 389 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_player_stat_value(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `kind` | `str` | Der Typ der Statistik, `minecraft:custom` oder `minecraft:used` zum Beispiel. |
| `name` | `str` | Was gezählt wird. |

Gibt die Anzahl zurück. Der Statistikwert.

## live_text_resolve

Ersetzt mit `ComponentUtils.resolve` Punktestände, Selektoren und NBT-Verweise in einer Textkomponente durch ihre Werte, wie es ein Befehlsblock an dieser Position tun würde. Lässt sich ein Ausdruck nicht lesen, lautet das Ergebnis `bad_argument`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 390 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_text_resolve(uint64_t ctx, uint64_t world, const uint8_t* text_ptr, size_t text_len, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `text` | `bytes` | Der Text als namenlose NBT-Textkomponente. |
| `x` | `i32` | Die X-Koordinate des betreffenden Blocks. |
| `y` | `i32` | Die Y-Koordinate. |
| `z` | `i32` | Die Z-Koordinate. |

Ergebnis: `bytes`. Der Text als namenlose NBT-Textkomponente.

## live_entity_level

Teleportiert eine Entität einschließlich Spielern mit `teleportTo` an eine Position in einer anderen Welt. Sie steigt vorher ab und nimmt alle Passagiere mit. Anschließend verhindert `setPortalCooldown` vorübergehend die Portalnutzung. Ist der Zielchunk nicht vollständig geladen, lautet das Ergebnis `not_found`. Verhindert ein Plugin die Teleportation eines Spielers oder befindet sich die Entität bereits in der Zielwelt, lautet es `conflict`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 391 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_level(uint64_t ctx, uint64_t entity, uint64_t world, const uint8_t* at_ptr, size_t at_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität. |
| `world` | [`handle:world`](README.md#handles) | Die andere Welt. |
| `at` | [`layout:Location`](types.md#location) | Die Position. Das Feld `world` wird nicht gelesen. |

Ergebnis: [`handle:entity`](README.md#handles). Die Entität in der Zielwelt. Nur bei Spielern bleibt das bisherige Handle gültig.

## live_entity_box

Legt mit `setBoundingBox` den Kollisionsquader einer Entität eines Plugin-Typs fest. Bis zur nächsten Änderung bewegt er sich mit der Entität und behält seine relative Position bei. Wie in Vanilla findet eine Bereichssuche die Entität nur, wenn ihre Position höchstens 2 Blöcke von den 16 Blöcke großen Abschnitten entfernt ist, die der Suchquader berührt. Der Kollisionsquader wird nicht gespeichert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 392 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_box(uint64_t ctx, uint64_t entity, const uint8_t* box_ptr, size_t box_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität. |
| `box` | [`layout:Aabb`](types.md#aabb) | Der Quader in Weltkoordinaten mit höchstens 33,554,432 Blöcken. |

Gibt bei Erfolg 0 zurück.

## live_entity_seat

Legt für eine Entität eines Plugin-Typs die Fußposition eines Reiters anstelle der regulären Sitzposition fest. Sitzt der Reiter bereits auf, gilt die Position sofort und danach in jedem Tick bis zur nächsten Änderung oder zum Absteigen. Für neue Reiter muss sie vor `live_entity_ride` festgelegt werden.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 393 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_seat(uint64_t ctx, uint64_t vehicle, uint64_t rider, const uint8_t* offset_ptr, size_t offset_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `vehicle` | [`handle:entity`](README.md#handles) | Die Entität, auf der der Reiter sitzt oder gleich Platz nimmt. |
| `rider` | [`handle:entity`](README.md#handles) | Der Reiter, auch wenn es ein Spieler ist. |
| `offset` | [`layout:Vec3`](types.md#vec3) | Der Versatz von der Fahrzeugposition zu den Füßen des Reiters, ohne Drehung mit dem Fahrzeug und ohne Abzug des Befestigungsversatzes. |

Gibt bei Erfolg 0 zurück.

## live_entity_held

Der Abstand von den Füßen der reitenden Entität zu ihrem Befestigungspunkt gemäß `getVehicleAttachmentPoint` unter Berücksichtigung ihrer Drehung. Ziehe diesen Versatz von der Sitzposition ab, um die Fußposition zu erhalten.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 394 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_held(uint64_t ctx, uint64_t rider, uint64_t vehicle, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `rider` | [`handle:entity`](README.md#handles) | Der Reiter, auch wenn es ein Spieler ist. |
| `vehicle` | [`handle:entity`](README.md#handles) | Die Entität, auf der sie reitet oder reiten soll. |

Ergebnis: [`layout:Vec3`](types.md#vec3). Die Entfernung.

## live_entity_spawn_data

Legt fest, was Clients mit Kenntnis des Typs anstelle von `add_entity` erhalten, sobald die Plugin-Entität sichtbar wird. Die benutzerdefinierte Nachricht enthält zuerst die Nutzdaten von `add_entity` mit der Entitäts-ID am Anfang, danach die hier angegebenen Daten. Sie wird nicht gespeichert. Spieler in der Nähe einer mit `live_entity_spawn` hinzugefügten Entität erhalten deren Pakete am Ende des Live-Aufrufs vor allen darin gesendeten benutzerdefinierten Nachrichten. Lege die Daten daher unmittelbar nach dem Hinzufügen fest. Wer die Entität bereits sieht, erhält nichts.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 395 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_spawn_data(uint64_t ctx, uint64_t entity, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len, uint32_t when_seen);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität. |
| `channel` | `str` | Der benutzerdefinierte Kanal oder ein leerer Wert, um wieder `add_entity` zu verwenden. |
| `payload` | `bytes` | Die Daten nach den Nutzdaten von `add_entity`. |
| `when_seen` | `bool` | Ob der Live-Aufruf `entity_seen` jedes Mal die Nutzdaten liefern soll, wenn ein Spieler die Entität zu sehen bekommt. Die hier angegebenen Daten gelten dann nur für Spieler, die sie vor Ende des laufenden Live-Aufrufs sehen, und dürfen leer sein. |

Gibt bei Erfolg 0 zurück.

## live_entity_numbered

Die per `Level.getEntity` anhand ihrer Netzwerk-ID in einer Welt ermittelte Entität, einschließlich Spielerentitäten.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 396 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_numbered(uint64_t ctx, uint64_t world, int32_t id, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `id` | `i32` | Die Netzwerk-ID. |

Ergebnis: [`handle:entity`](README.md#handles). Die Entität.

## live_entity_extra

Ergänzt bei einer pluginfremden Entität die synchronisierten Werte ihrer Vanilla-Klasse wie bei einem eigenen `defineId` einer Mod oder aktualisiert einen solchen Zusatzwert. Bei Änderungen erhalten alle Beobachter am Tickende ein eigenes Paket, bei Spielern auch diese selbst. Spätere Beobachter erhalten den Wert ebenfalls. Er geht nur an Clients, die über die Entitätstypen, Gegenstände oder Blöcke des Plugins verfügen. Der Wert wird nicht gespeichert. Nach einem Weltwechsel gilt die Entität als neue Entität.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 397 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_extra(uint64_t ctx, uint64_t entity, uint32_t place, uint32_t serializer, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, auch die eines Spielers. |
| `place` | `u32` | Der Index des Zusatzwerts. 0 bezeichnet den ersten Wert nach dem letzten Vanilla-Wert der Klasse. |
| `serializer` | `u32` | Die Netzwerk-ID des Serializers gemäß der Nummerierung der Clients. |
| `value` | `bytes` | Der vom Serializer kodierte Wert oder ein leerer Wert, um den Versand einzustellen. Clients behalten bereits empfangene Werte. |

Gibt bei Erfolg 0 zurück.

## live_entity_watch

Fordert für die Lebensdauer der Instanz zusätzliche Live-Aufrufe für einen Vanilla-Entitätstyp an. Unterstützt werden Mobs, Loren, Boote und Gegenstände. Nach Ende dieses Aufrufs wird `entity_load` auch für bereits vorhandene Entitäten ausgelöst.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 398 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_watch(uint64_t ctx, uint64_t kind, uint32_t what);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | Der Vanilla-Entitätstyp. |
| `what` | `u32` | Bits von `LiveWatch`, oder 0 für keine. |

Gibt bei Erfolg 0 zurück.

## live_block_projectile

Löst über `onProjectileHit` die Vanilla-Reaktion eines Blocks auf einen Projektiltreffer aus. So läutet etwa eine Glocke oder eine Chorusblüte zerbricht. Das Ergebnis gibt an, ob der Block auf Projektile reagiert. Berücksichtigt werden Geschwindigkeit, Brandstatus und Art des Projektils. Plugins erhalten weder `projectile_hit` noch einen Callback.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 399 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_block_projectile(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, const uint8_t* at_ptr, size_t at_len, uint64_t projectile, uint64_t owner);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | Die X-Koordinate des Blocks. |
| `y` | `i32` | Die Y-Koordinate. |
| `z` | `i32` | Die Z-Koordinate. |
| `side` | `u32` | Die getroffene Seite (0 unten, 1 oben, 2 Norden, 3 Süden, 4 Westen, 5 Osten). |
| `at` | [`layout:Vec3`](types.md#vec3) | Die Trefferposition. |
| `projectile` | [`handle:entity`](README.md#handles) | Das Projektil in dieser Welt. |
| `owner` | [`handle:entity`](README.md#handles) | Der Besitzer des Projektils gemäß `getOwner` oder 0. Kann das Null-Handle sein. |

Gibt 1 für ja und 0 für nein zurück.

## live_entity_attacked

Führt nach einem Angriff einer lebenden Entität die zusätzlichen Effekte aus. `setLastHurtMob` merkt sich beim Angreifer das letzte Opfer, damit etwa seine gezähmten Wölfe es angreifen. `EnchantmentHelper.doPostAttackEffects` aktiviert die Verzauberungen der Ausrüstung des Opfers und des gehaltenen Gegenstands des Angreifers. So fügt etwa Dornen dem Angreifer Schaden zu. Rufe die Funktion auf, wenn `live_entity_hurt` den Wert 1 zurückgegeben hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 400 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_attacked(uint64_t ctx, uint64_t victim, uint64_t attacker, uint64_t direct, const uint8_t* damage_ptr, size_t damage_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `victim` | [`handle:entity`](README.md#handles) | Die verletzte Entität. |
| `attacker` | [`handle:entity`](README.md#handles) | Der Verursacher oder 0. Kann das Null-Handle sein. |
| `direct` | [`handle:entity`](README.md#handles) | Die direkte Schadensquelle in der Welt des Opfers, etwa ein Projektil, oder 0 für den Angreifer selbst. Kann das Null-Handle sein. |
| `damage` | `str` | Die ID der Schadensart. |

Gibt bei Erfolg 0 zurück.

## live_entity_event

Sendet über `broadcastEntityEvent` ein Entitätsereignis an alle Spieler, die die Entität sehen, bei Spielern auch an sie selbst. Beispielsweise steht 46 für Teleportationspartikel. Nur Clients reagieren darauf.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 401 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_event(uint64_t ctx, uint64_t entity, uint32_t event);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität. |
| `event` | `u32` | Die Nummer des Ereignisses, 0 bis 127. |

Gibt bei Erfolg 0 zurück.

## live_tree

Ermittelt, welcher Baum aus einem Setzling wachsen würde, ohne ihn dort wachsen zu lassen. Der Baum wächst in einer separaten Welt. Als Boden dient überall der Block unter dem Setzling, bei Blöcken aus `#minecraft:dirt` gewöhnliche Erde. Gleichartige Setzlinge an den 8 Nachbarpositionen werden übernommen, alle übrigen Positionen mit Luft gefüllt. Der Zufallsgenerator der ursprünglichen Welt läuft wie beim tatsächlichen Wachstum weiter. Es entsteht kein Podsol. Der erste Aufruf pro Welt dauert länger, weil die Baumgenerierung initialisiert wird.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 402 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_tree(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | Die X-Koordinate des Setzlings. |
| `y` | `i32` | Die Y-Koordinate. |
| `z` | `i32` | Die Z-Koordinate. |
| `state` | `u32` | Die Laufzeit-ID seines Blockzustands. |

Ergebnis: `bytes`. Für jeden vom Baum gesetzten Block die endgültigen Daten. Auf X, Y und Z relativ zum Setzling als je ein `i32` folgt der Blockzustand als `u32`, jeweils in Little-Endian-Reihenfolge. An den ursprünglichen Positionen der Setzlinge steht Luft. Wächst kein Baum, bleibt das Ergebnis leer.

## live_entity_through

Lässt eine Entität ohne Kollision durch einen bestimmten Block hindurch. Das gilt jeweils für einen einzigen Block und wird nicht gespeichert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 403 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_through(uint64_t ctx, uint64_t entity, int32_t x, int32_t y, int32_t z, uint32_t on);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, auch die eines Spielers. |
| `x` | `i32` | Die X-Koordinate des Blocks. |
| `y` | `i32` | Die Y-Koordinate. |
| `z` | `i32` | Die Z-Koordinate. |
| `on` | `bool` | Bei false entfällt die Ausnahme unabhängig von der bisherigen Blockposition. |

Gibt bei Erfolg 0 zurück.

## live_dispense

Gibt einen Gegenstand aus dem Stapel gemäß `minecraft:dispense_behavior` wie ein Werfer an dieser Position aus, einschließlich Geräusch und Rauch. Ein Werfer ist dafür nicht erforderlich. Sind die umliegenden Chunks nicht geladen, lautet das Ergebnis `not_found`, bei einer durch ein anderes Plugin geschützten Position vor dem Werfer `conflict`. Für eigene Gegenstände eines Plugins erfolgt keine Rückfrage beim Plugin.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 404 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_dispense(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | Die X-Koordinate des Werfers. |
| `y` | `i32` | Die Y-Koordinate. |
| `z` | `i32` | Die Z-Koordinate. |
| `state` | `u32` | Die Laufzeit-ID des Blockzustands, dessen Eigenschaft `facing` die Richtung vorgibt. |
| `stack` | `bytes` | Der Gegenstandsstapel. |

Ergebnis: `bytes`. Der verbleibende Stapel, je nach Ergebnis verkleinert, abgenutzt, umgewandelt oder bei erfolgloser Aktion unverändert. Zusätzliche Gegenstände wie ein leerer Eimer aus einem Stapel werden nach vorn ausgeworfen.

## live_entity_block_effects

Wendet mit `applyEffectsFromBlocks` die Blockeffekte entlang des Wegs einer Plugin-Entität seit Beginn ihres letzten Ticks an. Dazu gehören Portale, Spinnennetze, Blasensäulen, Pulverschnee, Honig, Druckplatten, Stolperdrähte, Feuer und Wasser sowie die Plugin-Callbacks `inside` und `step_on`. Bewegt das Plugin die Entität selbst, rufe die Funktion einmal pro Tick nach der Bewegung auf. Ein Portal transportiert sie im nächsten Tick. Auf Entitäten ohne Physik wirken diese Effekte nicht.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 405 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_block_effects(uint64_t ctx, uint64_t entity, uint32_t alive, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität. |
| `alive` | `bool` | Ob die Entität als lebend gilt und damit auf Steindruckplatten, Beerensträucher, Lagerfeuer und Magmablöcke reagiert. |

Ergebnis: `bytes`. Die möglichen Schadensereignisse in ihrer Reihenfolge, jeweils mit der Laufzeit-ID der Schadensart als `u32` und der Schadenshöhe als `f32`, beide in Little-Endian-Reihenfolge. Die Funktion setzt und löscht `fire_ticks`. Das Plugin muss den Schaden selbst anwenden und die verbleibenden Feuerticks herunterzählen.

## live_may_build_as

Entspricht `live_may_build` für einen anhand seiner UUID identifizierten Spieler, der auch offline sein kann. Der Spieler muss Operator sein oder die Position außerhalb des Spawnschutzes liegen. Außerdem muss die Position innerhalb der Weltgrenze und der zulässigen Bauhöhe liegen und kein Plugin darf dort über `world_guards_set` das Bauen oder Abbauen verhindern.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 406 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_may_build_as(uint64_t ctx, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, int32_t x, int32_t y, int32_t z);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Die UUID des Spielers. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Gibt 1 für ja und 0 für nein zurück.

## live_block_boxes

Ersetzt an dieser Position `collision` und `outline` des Plugin-Blockzustands durch eigene Quader. Sie blockieren Bewegungen, fangen Projektile ab und werden bei Schnittprüfungen mit der Umrissform einschließlich `live_clip` berücksichtigt. Ist `collision` im Blockzustand leer, gelten sie nur als `outline` und lassen auch Projektile ungehindert passieren. Die Blockdefinition muss `own_shape` enthalten, sonst lautet das Ergebnis `unsupported`. Die Quader entfallen mit dem Block, seiner Blockentität oder seinem Chunk. Sie werden weder gespeichert noch an Clients gesendet. Lege sie beim Laden der Blockentität und bei jeder relevanten Änderung fest. Für Blöcke, die darauf stehen oder daran hängen, gilt weiterhin `support`. Ist der Chunk nicht geladen, lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 407 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_block_boxes(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* boxes_ptr, size_t boxes_len, uint32_t set);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `boxes` | `bytes` | Bis zu 64 Quader mit je sechs Koordinaten `x0`, `y0`, `z0`, `x1`, `y1`, `z1` als `f32` in Little-Endian-Reihenfolge, angegeben in Sechzehntelblöcken von -16 bis 32. Ohne Quader gibt es keine Treffer. |
| `set` | `bool` | Bei false gilt wieder die Form des Blockzustands. Gib dann keine Quader an. |

Gibt bei Erfolg 0 zurück.

## live_may_use

Prüft mit `mayUseItemAt` und `blockActionRestricted`, ob der Spielmodus erlaubt, einen Stapel an einem Block zu verwenden oder den Block damit abzubauen. Das ist bei allgemeiner Bauberechtigung immer erlaubt, sonst im Abenteuermodus, wenn `can_place_on` bzw. `can_break` des Stapels den Block aufführt. Zuschauer können nichts abbauen. Spawnschutz und Weltgrenze prüft `live_may_build`. Bei ungeladenem Chunk lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 408 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_may_use(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z, const uint8_t* stack_ptr, size_t stack_len, uint32_t breaks);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `x` | `i32` | Die X-Koordinate des Blocks selbst, nicht die der Nachbarposition. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `stack` | `bytes` | Der Stapel, oder nichts für eine leere Hand. |
| `breaks` | `bool` | Ob der Block abgebaut oder andernfalls der Stapel daran verwendet werden soll. |

Gibt 1 für ja und 0 für nein zurück.

## live_entity_swing

Zeigt allen Beobachtern den Armschwung eines Spielers, Mobs oder Rüstungsständers über `swing` mit `SwingAnimation.DEFAULT`. Wie in Vanilla wird während der ersten Hälfte eines laufenden Schwungs nichts gesendet. Das gilt auch für Spieler, deren Gegenstand in dieser Hand `swings` deaktiviert hat. Die Angriffsstärke bleibt unverändert. Bei nicht lebenden Entitäten lautet das Ergebnis `bad_argument`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 409 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_swing(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t to_self);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, die den Arm schwingt. |
| `hand` | `u32` | Die Hand (0 Haupthand, 1 Nebenhand). |
| `to_self` | `bool` | Ob auch der eigene Client des Spielers benachrichtigt wird, wenn er den Schwung nicht selbst ausgelöst hat. Bei anderen Entitäten wird diese Angabe ignoriert. |

Gibt bei Erfolg 0 zurück.

## live_map

Die Kartendaten. Fehlen sie, lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 410 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_map(uint64_t ctx, int32_t map, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `map` | `i32` | Die Karten-ID aus der Komponente `minecraft:map_id` des Stapels. |

Ergebnis: [`layout:LiveMap`](types.md#livemap). Die Karte.

## live_map_mark

Setzt eine Kartenmarkierung oder aktualisiert die Markierung des Plugins mit diesem Schlüssel. Das Ergebnis gibt an, ob sie angezeigt wird, also höchstens 63 Pixel von der Kartenmitte entfernt ist. Weiter entfernte Markierungen bleiben erhalten. Die Markierung wird auch bei abwesendem Plugin mit der Karte gespeichert und nur bei geladenem Plugin angezeigt. Am Kartentisch bleibt sie beim Sperren einer Kopie erhalten, beim Verkleinern des Maßstabs entfällt sie. Clients ohne Eintrag für den Plugin-Typ erhalten sie nicht. Bei fehlenden Kartendaten lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 411 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_map_mark(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len, uint64_t kind, double x, double z, const uint8_t* label_ptr, size_t label_len, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `map` | `i32` | Die ID der Karte. |
| `key` | `str` | Der Schlüssel der Markierung mit 1 bis 256 Byte. Jedes Plugin hat eigene Schlüssel. |
| `kind` | [`handle:registry_entry`](README.md#handles) | Das Aussehen als Vanilla- oder Plugin-Eintrag in `map_decoration_type`. |
| `x` | `f64` | Die X-Koordinate in der Welt. |
| `z` | `f64` | Die Z-Koordinate in der Welt. |
| `label` | `bytes` | Der Name darunter, eine unbenannte NBT-Textkomponente oder gar nichts. |
| `data` | `bytes` | Bis zu 32,768 Byte eigener Plugin-Daten, die `map_mark_check` und `live_map_mark_data` zurückgeben. |

Gibt 1 für ja und 0 für nein zurück.

## live_map_unmark

Entfernt eine Markierung des Plugins von der Karte und gibt an, ob eine mit diesem Schlüssel vorhanden war. Bei fehlenden Kartendaten lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 412 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_map_unmark(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `map` | `i32` | Die ID der Karte. |
| `key` | `str` | Der Schlüssel der Markierung. |

Gibt 1 für ja und 0 für nein zurück.

## live_map_mark_data

Die vom Plugin für eine seiner Markierungen gespeicherten Bytes. Fehlen die Markierung oder die Kartendaten, lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 413 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_map_mark_data(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `map` | `i32` | Die ID der Karte. |
| `key` | `str` | Der Schlüssel der Markierung. |

Ergebnis: `bytes`. Die zuletzt an `live_map_mark` übergebenen Daten.

## live_data_fix

Aktualisiert Daten aus einer älteren Spielversion wie beim Laden von Spielständen. Für `kind` stehen folgende Werte zur Wahl. `structure` bezeichnet eine vollständige Strukturvorlage (`DataFixTypes.STRUCTURE`), `text_component` einen Text, `block_state` einen Blockzustand mit `Name` und `Properties` und `item_stack` einen Gegenstandsstapel samt Inhalt. Aktuelle Werte und nur Mods bekannte Daten bleiben unverändert. Unbekannte Typen führen zu `not_found`, ungültige NBT-Daten zu `bad_layout` und Werte, die sich nicht als angegebener Typ lesen lassen, zu `bad_argument`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 418 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_data_fix(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* nbt_ptr, size_t nbt_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `kind` | `str` | `structure`, `text_component`, `block_state` oder `item_stack`. |
| `nbt` | `bytes` | Der Wert als unbenanntes NBT. |
| `version` | `i32` | Die unter `DataVersion` gespeicherte Datenversion. |

Ergebnis: `bytes`. Der Wert für die aktuelle Version als unbenanntes NBT.

## live_block_placed

Führt die Platzierungslogik des Blocks an dieser Position über `Block.setPlacedBy` ohne platzierende Entität aus. Dadurch entsteht etwa die zweite Hälfte eines Betts oder einer Tür, ein vollständiges Muster beschwört den Wither, ein Stolperdraht verbindet sich oder ein Befehlsblock prüft sein Redstone-Signal. Rufe die Funktion nach `live_block_set` auf. Ohne Platzierungslogik geschieht nichts. Schützt ein anderes Plugin die Position, lautet das Ergebnis `conflict`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 419 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_block_placed(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* stack_ptr, size_t stack_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `stack` | `bytes` | Der Stapel, aus dem der Block stammt, oder ein leerer Wert. |

Gibt bei Erfolg 0 zurück.

## live_guarded

Prüft, ob Schutzregeln anderer Plugins aus `world_guards_set` Änderungen am Block, seinem Inhalt oder den Entitäten an dieser Position verhindern. Dann werden dort Aufrufe wie `live_block_set`, `live_container_set` und `live_entity_remove` abgewiesen. Prüfe den Schutz vor einer Verschiebung in zwei Aufrufen, damit du am Ziel nichts hinzufügst, was du am Ausgangsort nicht entnehmen konntest. Bei Doppeltruhen genügt der Schutz einer Hälfte für beide. Eigene Schutzregeln zählen nicht. Eigene Entitäten und die Inhalte eigener Blöcke kann das Plugin auch beim Ergebnis 2 ändern. Der Chunk muss nicht geladen sein.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 421 | 1.22 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_guarded(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Ergebnis: `u32`. Bei 0 schränkt kein Schutz das Plugin in dieser Welt ein. Bis zum nächsten Aufruf sind daher keine weiteren Positionsprüfungen nötig. 1 bedeutet, dass nur andere Positionen geschützt sind, 2, dass diese Position geschützt ist.

## live_chunk_pause

Pausiert einen Chunk ab dem Beginn des nächsten Ticks der Welt oder setzt ihn fort. Ein pausierter Chunk bleibt geladen, und Spieler können ihn weiterhin sehen, betreten und verändern. Seine Entitäten, Blockentitäten, geplanten Ticks und zufälligen Ticks stehen aber still wie außerhalb der Simulationsdistanz. Außer Spielern wird darin nichts weggeschoben, weder durch Zusammenstöße noch durch Explosionen. Was auf etwas reitet oder in etwas fährt, läuft mit seinem Träger weiter oder steht mit ihm still. Spieler laufen immer weiter und können absteigen. Im Chunk erscheinen keine Mobs, weder auf natürliche Weise noch als Patrouillen, Phantome, Katzen, Belagerungen oder fahrende Händler. Seine eigenen Mobs despawnen nicht, zählen aber weiterhin zu den Mob-Obergrenzen. Nach dem Fortsetzen haben geplante Ticks und die Abklingzeiten der Trichter noch so viel Zeit wie vorher, auch wenn der Chunk zwischendurch gespeichert oder entladen wurde. Ein währenddessen geplanter Tick wartet seine volle Verzögerung ab. Das funktioniert auch für noch nicht geladene Chunks. Ein Plugin kann je Welt höchstens 65,536 Chunks pausieren, geladen oder nicht, und erhält beim nächsten `budget_exceeded`. Ein Chunk läuft weiter, sobald ihn kein Plugin mehr pausiert. Schutzbereiche aus `world_guards_set` verhindern keine Pause. Pausen werden nicht gespeichert. Sie bleiben bestehen, wenn ein Aufruf des Plugins fehlschlägt oder es neu geladen wird. Setze deshalb bei `stop` fort, was die neue Version vielleicht nicht mehr pausieren will. Sie enden, wenn das Plugin deaktiviert oder entfernt wird.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 449 | 1.63 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_chunk_pause(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint32_t on);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `chunk_x` | `i32` | Die X-Koordinate des Chunks. |
| `chunk_z` | `i32` | Die Z-Koordinate des Chunks. |
| `on` | `bool` | `true` pausiert ihn, `false` setzt ihn fort. |

Gibt bei Erfolg 0 zurück.

## live_storage_read

Liest über eine Seite den Ressourcenspeicher anderer Plugins an einer Position, so wie die Transfer API von Fabric einen `Storage<T>` liest. Erreichbar ist nur ein Block, dessen Definition `storage: 1b` hat. Seine Instanz beantwortet `storage_read`. Liefert `not_found`, wenn es dort keinen Speicher dieser Art gibt oder der Speicher eines dritten Plugins erreicht würde, `budget_exceeded`, wenn die Zeit im Tick für andere Plugins aufgebraucht ist und die Instanz des Blocks deshalb nicht gefragt wurde, und `service_failed`, wenn sie gefragt wurde und scheiterte oder etwas Unmögliches antwortete. Auch der eigene Speicher des Plugins und Vanilla-Blöcke ergeben `not_found`. Verfügbar ab Plugin-API 1.69. Wer ältere Server unterstützt, sollte zuerst prüfen, ob `abi_version()` mindestens `0x10045` ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 451 | 1.69 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_storage_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | Die Seite: 0 unten, 1 oben, 2 Norden, 3 Süden, 4 Westen, 5 Osten oder 6 für keine. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Was der Speicher enthält. |

Ergebnis: `bytes`. Jede über die Seite erreichbare Ansicht der Reihe nach: ihre Länge als `u32`, die Länge der Variante als `u32`, die Variante sowie Menge und Kapazität als `i64`, alle in Little-Endian-Reihenfolge.

## live_storage_move

Legt eine Ressource in den Speicher anderer Plugins an einer Position oder entnimmt sie, wie `Storage.insert` und `Storage.extract` der Transfer API von Fabric. Erreichbar ist nur ein Block, dessen Definition `storage: 1b` hat. Seine Instanz beantwortet `storage_move`. Nur dieselbe Ressource mit denselben Komponenten wird bewegt. Ist `simulate` wahr, ändert sich nichts und die Antwort gibt nur an, wie viel bewegt würde. Liefert `bad_argument` bei einer negativen Menge, einer Seite über 6, einer unbekannten Art oder Ressource, einer fehlerhaften Variante oder einer leeren Variante bei Gegenständen und Flüssigkeiten, `conflict`, wenn eine echte Bewegung verlangt wird und ein anderes Plugin den Block schützt, `not_found`, wenn es keinen solchen Speicher gibt oder der Speicher eines dritten Plugins erreicht würde, `budget_exceeded`, wenn die Zeit im Tick für andere Plugins aufgebraucht ist und sich deshalb nichts bewegt hat, und `service_failed`, wenn die Instanz des Blocks gefragt wurde und scheiterte: Sie kann die Ressource vorher bewegt haben, und keine Transaktion macht das rückgängig. Nach einem Aufruf, der etwas entnommen hat, werden die nächsten zwei, die etwas einlegen, nicht wegen der Zeit im Tick abgelehnt, damit es woanders oder wieder zurück kann. Der eigene Speicher des Plugins und Vanilla-Blöcke ergeben `not_found`. Verfügbar ab Plugin-API 1.69. Wer ältere Server unterstützt, sollte zuerst prüfen, ob `abi_version()` mindestens `0x10045` ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 452 | 1.69 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_storage_move(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint32_t simulate, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | Die Seite: 0 unten, 1 oben, 2 Norden, 3 Süden, 4 Westen, 5 Osten oder 6 für keine. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Was der Speicher enthält. |
| `variant` | `bytes` | Die Ressourcenvariante: bei Energie leer. Bei einem Gegenstand oder einer Flüssigkeit die Laufzeit-ID als `u32` in Little-Endian-Reihenfolge und, falls sie Komponenten hat, ein namenloses binäres NBT-Compound. |
| `amount` | `i64` | Die Höchstmenge: Stückzahl der Gegenstände, Droplets einer Flüssigkeit oder Energieeinheiten. |
| `take` | `bool` | Ob entnommen wird, sonst wird eingelegt. |
| `simulate` | `bool` | Ob nur gemeldet wird, wie viel bewegt würde. |

Ergebnis: `i64`. Die bewegte Menge oder, mit `simulate`, die Menge, die bewegt würde: Stückzahl der Gegenstände, Droplets einer Flüssigkeit oder Energieeinheiten.

## live_entity_swing_animation

Bewegt den Arm eines Lebewesens sofort. Es gelten die Regeln von `live_entity_swing` mit frei wählbarer Animation und Grunddauer.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 462 | 1.74 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_swing_animation(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t kind, int32_t duration, uint32_t to_self);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ein Spieler, Mob oder Rüstungsständer. |
| `hand` | `u32` | 0 für die Haupthand, 1 für die Nebenhand. |
| `kind` | `u32` | 0 ohne Animation, 1 für einen Schlag, 2 für einen Stich. |
| `duration` | `i32` | Grunddauer in Ticks, mindestens null. |
| `to_self` | `bool` | Die Animation auch an den Spieler senden, der den Arm bewegt. |

Gibt bei Erfolg 0 zurück.

## live_entity_get

Liest `fishing_max_distance`, `air_drag`, `default_gravity` und `gravity`, seit 1.175 auch `sitting` und was ein Mob gerade tut, also `interested` und die Felder danach. Andere Felder, nicht verfügbare Bewegungswerte und `sitting` bei allem, was nicht sitzen kann, ergeben `unsupported`, unbekannte Felder und solche, die es bei dieser Art von Entität nicht gibt, `bad_argument`, fehlende Entitäten `stale_handle`. Was ein Mob gerade tut, kann außerdem `not_found` ergeben, wenn sein Chunk nicht vollständig geladen ist, und `conflict` oder `out_of_region`, solange eine Region ihn bearbeitet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 465 | 1.78 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_get(uint64_t ctx, uint64_t entity, uint32_t what, double* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität. |
| `what` | [`enum:LiveField`](types.md#livefield) | Die Auswahl. |

Ergebnis: `f64`. Der Wert, bei Wahrheitswerten 0 oder 1.

## live_entity_hurt_animation

Zeigt die Trefferanimation sofort an. Für Empfänger und Richtung gilt dasselbe wie bei `entity_hurt_animation`. Die Entität erleidet weder Schaden noch Rückstoß.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 467 | 1.79 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_hurt_animation(uint64_t ctx, uint64_t entity, float yaw, uint64_t viewer, uint32_t to_self);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der Spieler, Mob oder Rüstungsständer, der getroffen erscheinen soll. |
| `yaw` | `f32` | Richtung des Treffers in Grad, von vorn im Uhrzeigersinn gemessen. Der Wert muss endlich sein. Er wirkt nur auf die Kamera des betroffenen Spielers. |
| `viewer` | [`handle:player`](README.md#handles) | Ein einzelner Empfänger, auch der betroffene Spieler selbst. Ohne Angabe sehen alle Spieler, die die Entität verfolgen, den Treffer außer dem Betroffenen. Kann das Null-Handle sein. |
| `to_self` | `bool` | Den Treffer zusätzlich dem betroffenen Spieler zeigen, neben dem Empfänger oder den verfolgenden Spielern. Bei anderen Entitäten wird diese Angabe ignoriert. |

Gibt bei Erfolg 0 zurück.

## live_minecart_explode

Lässt eine TNT-Lore sofort explodieren. Gibt bei einer Explosion true zurück. Die Lore bestimmt die Stärke. Eine gezündete Lore verschont Schienen und die Blöcke darunter. Ist `tnt_explodes` aus, explodiert die Lore nicht und wird nur entfernt, wenn sie bereits gezündet ist. Ergibt `conflict`, wenn eine Schutzregel ablehnt, die Lore bereits explodiert, sie in diesem Tick zu einer anderen Region gehört oder ihre eigene Bewegung oder Stärke nicht endlich ist. In einem nicht vollständig geladenen Chunk ergibt sich `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 470 | 1.83 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_minecart_explode(uint64_t ctx, uint64_t cart, uint64_t igniter, double speed);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | Eine TNT-Lore. |
| `igniter` | [`handle:entity`](README.md#handles) | Wem der Schaden zugerechnet wird, oder 0 für den, der die Lore gezündet hat. Kann das Null-Handle sein. |
| `speed` | `f64` | Die Geschwindigkeit in Blöcken pro Tick. Mehr Geschwindigkeit verstärkt die Explosion, bis zu einem Wert von 5. Mit -1 gilt die eigene horizontale Geschwindigkeit der Lore. Andere negative oder nicht endliche Werte ergeben `bad_argument`. |

Gibt 1 für ja und 0 für nein zurück.

## live_raider

Liest den aktuellen Überfall eines geladenen Angreifers. Eine ausstehende Änderung kann `conflict` ergeben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 471 | 1.84 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_raider(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Eine Hexe, ein Illager oder ein Verwüster. |

Ergebnis: [`layout:LiveRaider`](types.md#liveraider). Welt und Zugehörigkeit des Angreifers.

## live_raider_join

Nimmt einen Angreifer in die letzte Welle eines Überfalls auf, wie es das Spiel beim Rekrutieren tut. Er führt die Welle nie an. Gibt false zurück, wenn der Überfall ihn bereits mitzählt. Ergibt `not_found`, wenn es den Überfall nicht gibt oder der Chunk des Angreifers oder des Zentrums nicht vollständig geladen ist. Ergibt `conflict`, wenn eine Schutzregel ablehnt, ein anderer Überfall den Angreifer mitzählt, der Überfall vorbei, nicht aktiv oder nicht der nächste im Umkreis von 96 Blöcken ist, die Spielregel `raids` aus ist, der Angreifer in einer anderen Welt ist, nicht rekrutiert werden darf oder seit über 2.400 Ticks untätig ist, oder eine Region ihn gerade bearbeitet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 472 | 1.84 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_raider_join(uint64_t ctx, uint64_t entity, uint64_t world, int32_t raid);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ein lebender Angreifer. |
| `world` | [`handle:world`](README.md#handles) | Die gemeinsame Welt von Angreifer und Überfall. |
| `raid` | `i32` | ID des Überfalls. |

Gibt 1 für ja und 0 für nein zurück.

## live_raider_leave

Nimmt einen Angreifer aus seinem Überfall, ohne dass es jemandem angerechnet wird. Gibt false zurück, wenn kein Überfall ihn mitzählte. Ergibt `not_found`, wenn sein Chunk nicht vollständig geladen ist, und `conflict`, wenn eine Schutzregel beim Angreifer oder im Zentrum des Überfalls ablehnt oder eine Region ihn gerade bearbeitet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 473 | 1.84 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_raider_leave(uint64_t ctx, uint64_t entity, uint32_t may_rejoin);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ein lebender Angreifer. |
| `may_rejoin` | `bool` | Ob er wieder rekrutiert werden darf. Mit true kann ihn ein naher Überfall innerhalb einer Sekunde zurückholen. Gilt auch für einen Angreifer außerhalb eines Überfalls. |

Gibt 1 für ja und 0 für nein zurück.

## live_player_hook

Sucht die aktuelle Angel des Spielers in dieser Welt. Ohne ausgeworfene Angel kommt `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 476 | 1.87 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_player_hook(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Angler. |

Ergebnis: [`handle:entity`](README.md#handles). Der Haken dieses Wurfs.

## live_hook_pull

Zieht den Fang zum Angler, ohne die Leine einzuholen. Ohne Fang kommt false. Eine Leine über ihrer größten Länge ergibt `conflict`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 477 | 1.87 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_hook_pull(uint64_t ctx, uint64_t hook);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Ein Angelhaken, der noch zum Angler gehört. Ein Schutzgebiet oder ein unerreichbarer Fang ergibt `conflict`. Ein Haken, den es nicht mehr gibt, ergibt `stale_handle`, eine andere Entität `bad_argument`. |

Gibt 1 für ja und 0 für nein zurück.

## live_hook_retrieve

Holt den Haken ein und gibt den Haltbarkeitsverlust zurück, ohne die Angel abzunutzen. Fehlt die Angel, kommt `conflict`. Eine Leine über ihrer größten Länge endet ohne Fang und gibt 0 zurück.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 478 | 1.87 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_hook_retrieve(uint64_t ctx, uint64_t hook, uint32_t hand);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Ein Angelhaken, der noch zum Angler gehört. Ein Schutzgebiet oder ein unerreichbarer Fang ergibt `conflict`. Ein Haken, den es nicht mehr gibt, ergibt `stale_handle`, eine andere Entität `bad_argument`. |
| `hand` | `u32` | Die Hand mit der Angel, 0 für die Haupthand oder 1 für die Nebenhand. |

Gibt die Anzahl zurück. Die Haltbarkeitskosten in Punkten.

## live_craft_preview

Zeigt das Ergebnis einer Herstellung in Rezeptreihenfolge, ohne Inventare zu ändern. Liefert `not_found`, wenn es kein Ergebnis gibt, oder `pending`, wenn die Antwort des zuständigen Plugins auf ein früheres Rezept noch aussteht. Es wird kein Callback ausgeführt. Es ist eine Herstellung im Feld eines Spielers oder an einer Werkbank, nicht in einem Werker.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 481 | 1.92 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_craft_preview(uint64_t ctx, uint64_t world, uint32_t width, uint32_t height, const uint8_t* grid_ptr, size_t grid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt, aus der Kartenrezepte die Kartendaten lesen. |
| `width` | `u32` | Die Rasterbreite von 1 bis 16. |
| `height` | `u32` | Die Rasterhöhe von 1 bis 16. |
| `grid` | `bytes` | Die Stapel zeilenweise, jeweils mit vorangestellter Länge als `u32` in Little-Endian-Reihenfolge. |

Ergebnis: `bytes`. Die Rezept-ID in UTF-8, der Ergebnisstapel und je ein Stapel pro ursprünglichem Feld nach der Herstellung. Danach die Zahl der Rückgaben ohne Platz als `u32` in Little-Endian-Reihenfolge und für jede ihr Platz als `u32` in Little-Endian-Reihenfolge und ihr Stapel, in Platzreihenfolge. Vor der ID und jedem Stapel steht die Länge in Bytes als `u32` in Little-Endian-Reihenfolge. Spätere Versionen können am Ende etwas anfügen, ignoriere daher alles Weitere.

## live_item_info

Liest, was die Standardkomponenten eines Gegenstands nicht sagen, bei Vanilla und Plugins gleichermaßen: den Block, den er platziert, und ob er in Behältergegenstände passt. Eine Shulkerkiste passt nicht, ebenso wenig ein Plugin-Gegenstand, dessen Definition das mit `can_fit_inside_container` festlegt oder dessen Block eine Shulkerkiste als `template` hat. Was er beim Herstellen zurücklässt, gibt `item_crafting_remainder`. Gibt `bad_argument` für Luft, `not_found` für einen unbekannten oder zurückgezogenen Gegenstand und `unsupported`, solange der Server nicht bereit ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 485 | 1.101 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_item_info(uint64_t ctx, uint32_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `item` | `u32` | Die Laufzeit-ID des Gegenstands. |

Ergebnis: `bytes`. Ein namenloses binäres NBT-Compound: `block` (Long), das `registry_entry`-Handle des Blocks, den er platziert, fehlt, wenn er keinen platziert, und `can_fit_inside_container` (Byte, 0 oder 1), ob er in eine Shulkerkiste oder ein Bündel passt. Spätere Versionen können Schlüssel hinzufügen.

## live_fluid_info

Liest, wie eine Flüssigkeit ist: Wasser, Lava oder die eines Plugins. Mit `world` gelten die Werte so, wie sie in dieser Welt fließt. Lava ist schneller und fließt weiter, wo die Dimension schnelle Lava hat, etwa im Nether, und Spielregeln bestimmen, ob zwei Wasser- oder Lavaquellen eine dritte bilden. Mit 0 gelten die Werte der Oberwelt mit den Standardregeln. Die Flüssigkeit eines Plugins ist in jeder Welt gleich. Gibt `bad_argument` für `minecraft:empty`, `not_found` für eine unbekannte oder ausgemusterte Flüssigkeit, `stale_handle` für eine nicht geladene Welt und `unsupported`, solange der Server nicht bereit ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 486 | 1.102 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_fluid_info(uint64_t ctx, uint64_t world, uint32_t fluid, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt, in der sie fließt, oder 0 für die Standardwerte. Kann das Null-Handle sein. |
| `fluid` | `u32` | Die Laufzeit-ID der Flüssigkeit. |

Ergebnis: `bytes`. Ein unbenanntes binäres NBT-Compound: `translation_key` (String), der Schlüssel, den der Client für den Namen übersetzt; `block` und `bucket` (Long), die `registry_entry`-Handles des Blocks und des Eimers, die fehlen, wenn es keine gibt; `tick_rate` (Int), die Ticks zwischen den Schritten; `spread` (Int), wie viele Blöcke sie auf ebenem Boden fließt; `slope_distance` (Int), wie weit sie nach einem Weg nach unten sucht; `source_conversion` (Byte, 0 oder 1), ob zwei Quellen eine dritte bilden; `physics` (String), `none`, `water` oder `lava`; und `fall_distance` (Float), der Anteil eines Falls, der nach jeder Bewegung darin bleibt. Spätere Versionen können Schlüssel und Arten von `physics` ergänzen.

## live_sign_editor

Der Spieler, der mit dem Bearbeiten eines geladenen Schilds an der Reihe ist. Der Server prüft seinen Text weiterhin. Ohne Bearbeiter oder geladenes Schild lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 490 | 1.105 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_sign_editor(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt des Schilds. |
| `x` | `i32` | Block-X. |
| `y` | `i32` | Block-Y. |
| `z` | `i32` | Block-Z. |

Ergebnis: [`layout:Uuid`](types.md#uuid). Die UUID des Bearbeiters.

## live_sign_editor_set

Das Schild für einen nahen Spieler mit Baurecht reservieren oder freigeben. Zum Reservieren müssen beide Seiten bearbeitbar und ungewachst sein. Ein Schutz oder ein anderer Bearbeiter führt zu `conflict`, eine Ablehnung zu `denied`. 0 gibt das Schild frei, egal wer es hat. Prüfe daher vorher mit `live_sign_editor`, ob es dein Spieler ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 491 | 1.105 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_sign_editor_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint64_t player);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt des Schilds. |
| `x` | `i32` | Block-X. |
| `y` | `i32` | Block-Y. |
| `z` | `i32` | Block-Z. |
| `player` | [`handle:player`](README.md#handles) | Ein Spieler, der in dieser Welt online ist, oder 0 zur Freigabe. Kann das Null-Handle sein. |

Gibt bei Erfolg 0 zurück.

## live_explode_with_source

Löst eine Explosion mit einem Verursacher aus. Andere Plugins können sie absagen, die Stärke ändern oder Blöcke verschonen. Der Chunk mit dem Mittelpunkt muss geladen sein. Gibt bei einer Explosion true zurück, sonst false, meist weil sie abgesagt wurde.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 496 | 1.118 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_explode_with_source(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, uint64_t source, const uint8_t* damage_ptr, size_t damage_len, uint32_t flags);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `at` | [`layout:Vec3`](types.md#vec3) | Der Mittelpunkt. |
| `power` | `f32` | Stärke von 0 bis 128, bei TNT 4. |
| `fire` | `bool` | Ob die Explosion Feuer entfacht. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | Die Auswirkung auf Blöcke. |
| `source` | [`handle:entity`](README.md#handles) | Die Entität, die die Explosion ausgelöst hat. |
| `damage` | `str` | Die ID der Schadensart oder ein leerer Wert für die Standard-Schadensart der Explosion. |
| `flags` | `u32` | Bits aus `LiveExplodeFlag`. Jedes andere Bit ergibt `bad_argument`. |

Gibt 1 für ja und 0 für nein zurück.

## live_score_triggerable

Prüft, ob der Inhaber `/trigger` verwenden kann. Gibt bei fehlendem oder gesperrtem Punktestand oder einem anderen Kriterium false zurück. Fehlt das Ziel, wird `not_found` zurückgegeben. Ist der Name des Inhabers leer oder zu lang zum Senden oder Speichern, wird `bad_argument` zurückgegeben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 502 | 1.124 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_score_triggerable(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `objective` | `str` | Der Name des Ziels. |
| `holder` | `str` | Ein Spielername oder ein anderer Inhaber eines Punktestands. |

Gibt 1 für ja und 0 für nein zurück.

## live_score_set_triggerable

Gibt true zurück, wenn sich dadurch ändert, ob der Inhaber `/trigger` verwenden kann. Freigeben legt einen fehlenden Punktestand mit 0 an, Sperren bewirkt dann nichts. Gibt bei einem anderen Kriterium als `trigger` den Fehler `conflict` zurück, bei fehlendem Ziel `not_found` und bei einem leeren oder zum Senden oder Speichern zu langen Inhabernamen `bad_argument`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 503 | 1.124 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_score_set_triggerable(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len, uint32_t triggerable);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `objective` | `str` | Der Name des Ziels. |
| `holder` | `str` | Ein Spielername oder ein anderer Inhaber eines Punktestands. |
| `triggerable` | `bool` | Mit true ist `/trigger` einmal erlaubt, mit false wird der Punktestand gesperrt. |

Gibt 1 für ja und 0 für nein zurück.

## live_player_stack_cooldown

Liest oder ändert die Abklingzeit des Spielers für die vom Stapel verwendete Gruppe.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 505 | 1.129 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_player_stack_cooldown(uint64_t ctx, uint64_t player, const uint8_t* stack_ptr, size_t stack_len, int32_t ticks);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `stack` | `bytes` | Ein nicht leerer Stapel aus der Live-Instanz. `bad_argument`, wenn er leer oder ungültig ist. |
| `ticks` | `i32` | Ticks ab jetzt, 0 zum Aufheben oder -1 zum Lesen. `bad_argument`, wenn das Ende außerhalb des Bereichs der Uhr liegt. |

Gibt die Anzahl zurück. Vor dem Aufruf verbleibende Ticks.

## live_environment

Liest die Regeln der Dimension bei aktueller Zeit und Wetterlage, bevor das Biom sie ändert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 508 | 1.135 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_environment(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die geladene Welt. |

Ergebnis: `bytes`. Ein NBT-Verbund mit Flags als Bytes und Wahrscheinlichkeiten als Fließkommazahlen. `infiniburn` ist der optionale Name eines Blocktags. Die beiden Bettregeln beschreiben die Bedingungen für Schlaf, Wiedereinstiegspunkt und Zerstörung. Flags: `dark`, `can_start_raid`, `water_evaporates`, `respawn_anchor_works`, `nether_portal_spawns_piglin`, `fast_lava`, `increased_fire_burnout`, `piglins_zombify`, `snow_golem_melts`, `creaking_active`, `bees_stay_in_hive`, `monsters_burn`, `can_pillager_patrol_spawn`. Wahrscheinlichkeiten: `surface_slime_spawn_chance`, `turtle_egg_hatch_chance`, `cat_waking_up_gift_chance`. Bettregeln: `bed_rule`, `straw_bed_rule`, jeweils ein Verbund mit den Zeichenketten `can_sleep`, `can_set_spawn` (`always`, `when_dark`, `never`) und den Bytes `sleep_now`, `set_spawn_now`, `destroy_on_use`, `destroy_on_leave`. Spätere Versionen können Schlüssel und Bedingungen hinzufügen. Überspringe daher alle, die du nicht kennst.

## live_environment_at

Bezieht das Biom an diesem Block ein. Ohne vollständigen Chunk ist das Ergebnis `not_found`. Lädt keine Chunks.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 509 | 1.135 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_environment_at(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die geladene Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Ergebnis: `bytes`. Ein Verbund mit denselben Schlüsseln wie bei `live_environment`.

## live_entity_sounds

Liest auch bei stummgeschalteten Entitäten die Geräusche. Die Abfrage spielt nichts ab, ändert keinen Zustand und zieht keine Zufallszahlen. `ambient` richtet sich nach dem aktuellen Zustand und liefert bei einer Zufallsauswahl den üblichen Laut.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 521 | 1.143 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_sounds(uint64_t ctx, uint64_t entity, const uint8_t* damage_ptr, size_t damage_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Eine aktive Entität. |
| `damage` | `str` | Schadensart für das Verletzungsgeräusch des Spielers und die Prüfung der Wolfsrüstung. Eine unbekannte Art ergibt `not_found`. |

Ergebnis: `bytes`. Ein NBT-Compound enthält immer `source` (Int, ein Wert aus `SoundSource`), `step_from_block` (Byte, 0 oder 1) und die Geräusch-IDs `swim`, `splash`, `fast_splash` (String). Weitere mögliche IDs vom Typ String sind `small_fall`, `big_fall`, `hurt`, `death`, `step`, `ambient`, `celebrate`, `bucket`. Nicht verfügbare oder abgeschaltete Geräusche fehlen. Fehlt `step`, bestimmt bei 1 der Block unter den Füßen das Geräusch. Bei 0 gibt es kein gewöhnliches Schrittgeräusch. Nur Mobs haben `volume` (Float) und `ambient_interval` (Int, in Ticks). Eine Schaufensterpuppe hat beides nicht. Ignoriere unbekannte Schlüssel, die später hinzukommen.

## live_clip_hits

Durchläuft die Zellen in der Reihenfolge von `live_clip` mit den ursprünglichen Endpunkten, höchstens 4096 Blöcke je Achse. Trifft die Strecke in einer Zelle Block und Flüssigkeit, kommen beide Treffer zurück, der nähere zuerst. Bei genau gleichem Abstand kommt der Block zuerst.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 523 | 1.144 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_clip_hits(uint64_t ctx, uint64_t world, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `from` | [`layout:Vec3`](types.md#vec3) | Der Startpunkt. |
| `to` | [`layout:Vec3`](types.md#vec3) | Der Endpunkt. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Welche Form jedes Blocks zählt. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Welche Flüssigkeiten zählen. |

Ergebnis: [`layouts:LiveRayHit`](types.md#liverayhit). Ein `LiveRayHit` je Treffer. Ohne Flüssigkeiten bleiben nur Blocktreffer. Ohne Treffer oder bei einer Strecke der Länge null bleibt die Liste leer.

## live_entity_weapon

Liest den Angriffsstapel zum Zeitpunkt des Live-Aufrufs einschließlich früherer Live-Änderungen. Ist die Entität einem anderen Thread zugewiesen, liefert der Aufruf `conflict`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 530 | 1.148 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_weapon(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Eine Entität in einer beliebigen geladenen Welt. |

Ergebnis: `bytes`. Derselbe Verbund und dieselbe Größenbegrenzung wie bei `entity_weapon`. Zum Lesen dient `AttackWeapon.live`.

## live_player_stat_edit

Ändert eine Statistik sofort, ohne Punkte zu vergeben oder ein Ziel zurückzusetzen. Berücksichtigt ausstehende Änderungen. Liefert `conflict` bei abweichendem Zählerstand oder mehrdeutigem Schlüssel, `not_found` bei unbekannter Statistik und `bad_argument` bei ungültiger Änderung oder einem Ergebnis außerhalb von 0 bis 2147483647.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 534 | 1.152 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_player_stat_edit(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len, uint32_t operation, int32_t amount, int32_t expected);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `kind` | `str` | Der Typ der Statistik, `minecraft:custom` oder `minecraft:used` zum Beispiel. |
| `name` | `str` | Was gezählt wird. |
| `operation` | [`enum:StatisticEdit`](types.md#statisticedit) | Die gewünschte Änderung. |
| `amount` | `i32` | Der neue Zählerstand oder der zu addierende oder abzuziehende Betrag. |
| `expected` | `i32` | Der erwartete Zählerstand oder -1, um den Vergleich auszulassen. |

Gibt die Anzahl zurück. Der neue Zählerstand.

## live_team

Liest ein bestehendes Scoreboard-Team. Fehlt das Team, ergibt der Aufruf `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 542 | 1.156 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_team(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Der genaue, nicht leere Teamname. Mehr als 128 UTF-8-Bytes ergeben `budget_exceeded`. |

Ergebnis: `bytes`. Ein unbenanntes NBT-Compound mit höchstens 256 KiB. Es enthält die Zeichenkette `name` und die Ganzzahlen `serial` (positiv) und `count` (Mitgliederzahl). `title`, `prefix` und `suffix` sind Textkomponenten. Die Ganzzahl `color` reicht von 0 bis 15. -1 steht für keine Farbe. `friendly_fire` und `see_friendly_invisibles` sind Bytes mit dem Wert 0 oder 1. Die Zeichenketten `name_tag_visibility` und `death_message_visibility` sind `always`, `never`, `hideForOtherTeams` oder `hideForOwnTeam`, `collision_rule` ist `always`, `never`, `pushOtherTeams` oder `pushOwnTeam`. Spätere Versionen können Farben und Regeln ergänzen.

## live_team_of

Ermittelt das Team eines Scoreboard-Eintrags.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 543 | 1.156 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_team_of(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `holder` | `str` | Der genaue, nicht leere Eintrag. Mehr als 1.024 UTF-8-Bytes ergeben `budget_exceeded`. |

Ergebnis: `bytes`. Die Momentaufnahme wie bei `live_team` oder null Bytes, wenn der Eintrag keinem Team angehört.

## live_team_entry

Ermittelt den Scoreboard-Eintrag einer Entität. Ein veraltetes Handle ergibt `stale_handle`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 544 | 1.156 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_team_entry(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, auch ein Spieler. |

Ergebnis: `str`. Der Spielername oder die UUID einer anderen Entität als Text. Ein Teil eines Enderdrachen ergibt die UUID des Drachen.

## live_team_members

Liest alle Mitglieder in der Reihenfolge des Spiels. Fehlt das Team, ergibt der Aufruf `not_found`, bei abweichender Seriennummer `conflict`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 545 | 1.156 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_team_members(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Der genaue, nicht leere Teamname. Mehr als 128 UTF-8-Bytes ergeben `budget_exceeded`. |
| `serial` | `i32` | Die positive Seriennummer aus der Momentaufnahme. Sie gilt nur bis zum nächsten Serverstart. |

Ergebnis: `bytes`. Eine unbenannte NBT-Liste mit höchstens 4.096 Zeichenketten und 1 MiB. Größere Listen ergeben `budget_exceeded`.

## live_team_edit

Ändert ein bestehendes Team sofort. Ausgelassene Einstellungen behalten ihren Wert. Gibt nur dann true zurück, wenn sich ein Wert ändert. Fehlt das Team, ergibt der Aufruf `not_found`, bei abweichender Seriennummer `conflict`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 546 | 1.156 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_team_edit(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Der genaue, nicht leere Teamname. Mehr als 128 UTF-8-Bytes ergeben `budget_exceeded`. |
| `serial` | `i32` | Die positive Seriennummer aus der Momentaufnahme. Sie gilt nur bis zum nächsten Serverstart. |
| `changes` | `bytes` | Ein nicht leeres, unbenanntes NBT-Compound mit höchstens 256 KiB. Verwende die Einstellungen aus `live_team`. Die Felder `name`, `serial` und `count` lassen sich nur lesen. Unbekannte Felder oder fehlerhafte Daten ergeben `bad_argument`. |

Gibt 1 für ja und 0 für nein zurück.

## live_team_move

Prüft vor dem Verschieben beide Teams und alle Einträge, auch bei gleichem Ausgangs- und Zielteam. Fehlt ein Team, ergibt der Aufruf `not_found`. Eine abweichende Seriennummer oder Teamzugehörigkeit ergibt `conflict`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 547 | 1.156 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_team_move(uint64_t ctx, const uint8_t* source_ptr, size_t source_len, int32_t source_serial, const uint8_t* destination_ptr, size_t destination_len, int32_t destination_serial, const uint8_t* entries_ptr, size_t entries_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `source` | `str` | Der genaue Name des Ausgangsteams. Eine leere Zeichenkette setzt voraus, dass die Einträge keinem Team angehören. |
| `source_serial` | `i32` | Die positive Seriennummer des Teams oder 0 bei leerem Namen. |
| `destination` | `str` | Der genaue Name des Zielteams oder eine leere Zeichenkette zum Verlassen des Teams. |
| `destination_serial` | `i32` | Die positive Seriennummer des Teams oder 0 bei leerem Namen. |
| `entries` | `bytes` | Eine unbenannte NBT-Liste mit 1 bis 256 verschiedenen, nicht leeren Zeichenketten von je höchstens 1.024 UTF-8-Bytes und insgesamt höchstens 1 MiB. Ungültige Daten ergeben `bad_argument`, eine Überschreitung der Grenzen `budget_exceeded`. Das gilt auch, wenn Name, Einstellungen und Mitglieder des Zielteams danach zusammen mehr als 1 MiB belegen würden. |

Gibt die Anzahl zurück. Die Zahl der Einträge, deren Teamzugehörigkeit sich geändert hat.

## live_spawner

Liest die aktuellen Werte eines gewöhnlichen Monsterspawners. Ergibt `not_found`, wenn der Chunk nicht geladen ist oder dort kein solcher Spawner steht. Eine Antwort über 1 MiB ergibt `budget_exceeded`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 549 | 1.158 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_spawner(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Ergebnis: `bytes`. Ein unbenanntes NBT-Compound bis 1 MiB. Die sieben Zähler sind Int-Werte. Enthält `SpawnData` und `SpawnPotentials`, falls vorhanden, sowie die Bytes `player_in_range` und `spawner_blocks_work`. Beim Lesen wird kein Zufallswert gezogen.

## live_cart_spawner

Liest die aktuellen Werte einer Lore mit Spawner. Ergibt `not_found`, wenn es keine geladene Lore mit Spawner ist, und `conflict`, solange eine andere Region sie tickt. Eine Antwort über 1 MiB ergibt `budget_exceeded`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 550 | 1.158 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_cart_spawner(uint64_t ctx, uint64_t cart, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | Die Lore mit Spawner. |

Ergebnis: `bytes`. Ein unbenanntes NBT-Compound bis 1 MiB. Die sieben Zähler sind Int-Werte. Enthält `SpawnData` und `SpawnPotentials`, falls vorhanden, sowie die Bytes `player_in_range` und `spawner_blocks_work`. Beim Lesen wird kein Zufallswert gezogen.

## live_spawner_edit

Ändert einen gewöhnlichen Monsterspawner. Liefert bei einer Änderung true. Bei Ablehnung bleiben alle Felder unverändert. Eine geschützte Änderung ergibt `conflict`. `Delay` reicht bis -1 hinunter, `RequiredPlayerRange` darf negativ sein und die übrigen Werte beginnen bei 0. Alles andere oder eine Mindestwartezeit über der Höchstwartezeit ergibt `bad_argument`. Mehr als 512 Byte ergeben `budget_exceeded`. Ergibt `not_found`, wenn der Chunk nicht geladen ist oder dort kein solcher Spawner steht.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 551 | 1.158 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_spawner_edit(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `changes` | `bytes` | Ein unbenanntes NBT-Compound bis 512 Byte. Mindestens einen der Werte `Delay`, `MinSpawnDelay`, `MaxSpawnDelay`, `SpawnCount`, `MaxNearbyEntities`, `RequiredPlayerRange` und `SpawnRange` als Short angeben. |

Gibt 1 für ja und 0 für nein zurück.

## live_cart_spawner_edit

Ändert eine Lore mit Spawner. Liefert bei einer Änderung true. Bei Ablehnung bleiben alle Felder unverändert. Eine geschützte Änderung ergibt `conflict`. `Delay` reicht bis -1 hinunter, `RequiredPlayerRange` darf negativ sein und die übrigen Werte beginnen bei 0. Alles andere oder eine Mindestwartezeit über der Höchstwartezeit ergibt `bad_argument`. Mehr als 512 Byte ergeben `budget_exceeded`. Ergibt `not_found`, wenn es keine geladene Lore mit Spawner ist, und `conflict`, solange eine andere Region sie tickt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 552 | 1.158 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_cart_spawner_edit(uint64_t ctx, uint64_t cart, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | Die Lore mit Spawner. |
| `changes` | `bytes` | Ein unbenanntes NBT-Compound bis 512 Byte. Mindestens einen der Werte `Delay`, `MinSpawnDelay`, `MaxSpawnDelay`, `SpawnCount`, `MaxNearbyEntities`, `RequiredPlayerRange` und `SpawnRange` als Short angeben. |

Gibt 1 für ja und 0 für nein zurück.

## live_spawner_reset

Setzt einen gewöhnlichen Monsterspawner sofort zurück. Setzt die Wartezeit, zieht bei vorhandener Auswahl den nächsten Spawn und sendet Ereignis 1. Kein Spawnversuch. Eine geschützte Änderung ergibt `conflict`. Ergibt `bad_argument`, wenn die Wartezeiten oder Gewichte für eine Auslosung zu groß sind. Ergibt `not_found`, wenn der Chunk nicht geladen ist oder dort kein solcher Spawner steht.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 553 | 1.158 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_spawner_reset(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Gibt bei Erfolg 0 zurück.

## live_cart_spawner_reset

Setzt eine Lore mit Spawner sofort zurück. Setzt die Wartezeit, zieht bei vorhandener Auswahl den nächsten Spawn und sendet Ereignis 1. Kein Spawnversuch. Eine geschützte Änderung ergibt `conflict`. Ergibt `bad_argument`, wenn die Wartezeiten oder Gewichte für eine Auslosung zu groß sind. Ergibt `not_found`, wenn es keine geladene Lore mit Spawner ist, und `conflict`, solange eine andere Region sie tickt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 554 | 1.158 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_cart_spawner_reset(uint64_t ctx, uint64_t cart);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | Die Lore mit Spawner. |

Gibt bei Erfolg 0 zurück.

## live_trial_spawner

Liest beide Regelsätze eines Prüfungsspawners mit den aktuellen Datenpaketen dieser Welt. Ergibt `not_found`, wenn der Chunk nicht geladen ist oder dort kein solcher Spawner steht. Eine Antwort über 1 MiB ergibt `budget_exceeded`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 555 | 1.158 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_trial_spawner(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Ergebnis: `bytes`. Ein unbenanntes NBT-Compound bis 1 MiB. Jeder Modus liefert die wirksamen Einstellungen, die Quelle und gegebenenfalls den gespeicherten Schlüssel. Enthält auch `target_cooldown_length`, `required_player_range` und `can_spawn`. Die Quelle ist `named`, `inline`, `default` oder `missing`. Spätere Versionen können weitere hinzufügen.

## live_entity_active_item

Liest den bei der letzten Aktualisierung der Live-Instanz verwendeten Gegenstand. Ausstehende Änderungen an Slots beeinflussen die Abfrage nicht.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 560 | 1.161 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_active_item(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ein Spieler, ein lebender Mob oder ein Rüstungsständer. |

Ergebnis: `bytes`. Ein unbenanntes NBT-Compound mit höchstens 1 MiB. Es ist leer, wenn gerade kein Gegenstand benutzt wird oder kein nutzbarer Stapel vorliegt. Sonst enthält es `hand` (Int, 0 für die Haupthand oder 1 für die Nebenhand), `item` (Compound), `duration` und `remaining` (Int) sowie optional `block_delay` (Int, nur bei Spielern). Alle Zeiten sind Tickzahlen mit Vorzeichen. `remaining` kann negativ sein.

## live_actor_controls

Liest mit der Berechtigung `live` die aktuellen Steuereingaben und Kollisionsflags. Bei fehlenden Daten entfällt `climbing`. Die Abfrage fordert keine Chunks an.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 561 | 1.161 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_actor_controls(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ein Spieler, ein lebender Mob oder ein Rüstungsständer. |

Ergebnis: `bytes`. Ein unbenanntes NBT-Compound mit höchstens 1024 Byte. `horizontal_collision`, `vertical_collision` und das optionale Feld `climbing` haben den Typ Byte (0 oder 1). Spieler haben `input_flags` (Int, 0–127). Mobs und Rüstungsständer haben `body_yaw`, `sideways`, `upward`, `forward` (Float) und `jumping` (Byte, 0 oder 1).

## live_projectile_state

Liest ein Projektil in der Live-Instanz, ohne einen Treffer oder ein Ereignis auszulösen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 562 | 1.162 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_projectile_state(uint64_t ctx, uint64_t projectile, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | Das lokale Projektil. |

Ergebnis: [`layout:LiveProjectile`](types.md#liveprojectile). Eine Momentaufnahme von Familie, Besitzer, Flags und zutreffenden Feldern.

## live_arrow_edit

Prüft alle Änderungen, bevor der Pfeil direkt aktualisiert wird. Gibt bei Änderungen true und bei gleichwertigen Werten false zurück. Ein späterer Pluginfehler macht die Änderung nicht rückgängig.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 563 | 1.162 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_arrow_edit(uint64_t ctx, uint64_t projectile, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | Ein lokaler normaler Pfeil oder Spektralpfeil. |
| `patch` | [`layout:LiveArrowEdit`](types.md#livearrowedit) | Die zu ändernden Felder. Bei pausierter Kontaktverarbeitung wird `conflict` gemeldet. |

Gibt 1 für ja und 0 für nein zurück.

## live_projectile_can_hit

Prüft unter Berücksichtigung von Besitzer, Fahrzeug, Team, bisherigen Kontakten und Drachenteilen, ob das fliegende Projektil jetzt treffen kann. Löst keinen Treffer aus und erteilt keine Berechtigung. Reichweite, Schutz und Schaden werden gesondert geprüft.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 564 | 1.162 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_projectile_can_hit(uint64_t ctx, uint64_t projectile, uint64_t target);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | Das lokale Projektil. |
| `target` | [`handle:entity`](README.md#handles) | Die mögliche Zielentität in derselben Welt. |

Gibt 1 für ja und 0 für nein zurück.

## live_objective

Liest ein Ziel der Hauptanzeigetafel, ohne Punktestände aufzulisten. Fehlt das Ziel, gibt der Aufruf `not_found` zurück.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 565 | 1.163 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_objective(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `objective` | `str` | Der Name des Ziels. |

Ergebnis: `bytes`. Ein namenloser NBT-Verbund mit `serial`, `criterion`, `title`, `hearts`, `auto_update`, `read_only`, `slots` und optional `format`. Die Anleitung zur Live-Instanz nennt Typen und Grenzen. Spätere Versionen können Felder, Plätze und Formate hinzufügen.

## live_objective_edit

Ändert Titel, Darstellung, automatische Aktualisierung oder Zahlenformat eines Ziels. Gibt bei einer Änderung true zurück.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 566 | 1.163 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_objective_edit(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `objective` | `str` | Der Name des Ziels. |
| `serial` | `i32` | Die seit dem letzten Serverstart von `live_objective` zurückgegebene Seriennummer. Wurde das Ziel ersetzt, ergibt der Aufruf `conflict`. |
| `changes` | `bytes` | Ein namenloser NBT-Verbund mit einer beliebigen Kombination aus `title`, `hearts`, `auto_update`, `format` und `clear_format`. |

Gibt 1 für ja und 0 für nein zurück.

## live_score

Liest den Punktestand eines Eintrags. Ein fehlender Punktestand wird dabei nicht angelegt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 567 | 1.163 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_score(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `objective` | `str` | Der Name des Ziels. |
| `serial` | `i32` | Die Seriennummer aus `live_objective`. |
| `holder` | `str` | Der genaue Name des Eintrags. |

Ergebnis: `bytes`. Bei fehlendem Punktestand null Byte. Sonst ein namenloser NBT-Verbund mit `value`, `locked` und den optionalen Feldern `label` und `format`.

## live_score_edit

Ändert einen Punktestand, wenn der Wert noch übereinstimmt. Gibt bei einer Änderung true zurück. Ein abweichender Wert oder ein Schreibversuch auf einen schreibgeschützten Wert ergibt `conflict`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 568 | 1.163 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_score_edit(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `objective` | `str` | Der Name des Ziels. |
| `serial` | `i32` | Die Seriennummer aus `live_objective`. |
| `holder` | `str` | Der genaue Name des Eintrags. |
| `changes` | `bytes` | Ein namenloser NBT-Verbund mit dem aktuellen Wert in `expected` und einer beliebigen Kombination aus `value`, `label`, `clear_label`, `format` und `clear_format`. Um einen fehlenden Punktestand anzulegen, lass `expected` weg und gib `value` an. |

Gibt 1 für ja und 0 für nein zurück.

## live_score_reset

Entfernt einen Punktestand, wenn der Wert noch übereinstimmt, auch einen schreibgeschützten. Gibt bei fehlendem Punktestand false zurück. Ein abweichender Wert ergibt `conflict`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 569 | 1.163 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_score_reset(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, int32_t expected);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `objective` | `str` | Der Name des Ziels. |
| `serial` | `i32` | Die Seriennummer aus `live_objective`. |
| `holder` | `str` | Der genaue Name des Eintrags. |
| `expected` | `i32` | Der abzugleichende Punktestand. Sperre, Beschriftung und Zahlenformat bleiben beim Vergleich außer Betracht. |

Gibt 1 für ja und 0 für nein zurück.

## live_equipment_apply

Ändert die Ausrüstung einer Kreatur oder eines Rüstungsständers in einem Schritt. Welt, UUID, Typ und alle betroffenen Plätze müssen noch übereinstimmen. Hat sich ein Platz geändert, ergibt das `conflict`, ebenso wenn eine Schutzregel ablehnt oder eine Region die Entität gerade bearbeitet. Ergibt `stale_handle`, wenn die Entität weg ist oder nicht die angegebene ist, `not_found` in einem nicht vollständig geladenen Chunk und `bad_argument` bei einem Spieler, einer nicht lebenden Entität oder einem Gegenstand, der nicht auf den Platz passt. Gibt an, ob sich etwas geändert hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 570 | 1.165 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_equipment_apply(uint64_t ctx, uint64_t entity, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t kind, const uint8_t* changes_ptr, size_t changes_len, uint32_t quiet);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, keine Spielerentität. |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Die UUID. |
| `kind` | [`handle:registry_entry`](README.md#handles) | Der Entitätstyp. |
| `changes` | `bytes` | Eine NBT-Liste mit 1 bis 8 Verbundtags, insgesamt höchstens 1 MiB, sowohl gesendet als auch im Speicher, und höchstens 64 Ebenen tief verschachtelt. Mehr ergibt `budget_exceeded`. Jeder Eintrag enthält einen eigenen `slot` (`LiveSlot` als Ganzzahl) und die gespeicherten Stapel `before` und `after`. Ein leerer Verbundtag steht für einen leeren Platz. |
| `quiet` | `bool` | Unterdrückt die Geräusche dieser Änderung. |

Gibt 1 für ja und 0 für nein zurück.

## live_conversion_state

Liest einen Umwandlungsvorgang bei einer lokalen Kreatur.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 573 | 1.167 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_conversion_state(uint64_t ctx, uint64_t entity, uint32_t track, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Eine lebende Vanilla-Kreatur in einem geladenen Chunk. |
| `track` | `u32` | 1 Wasser, 2 Pulverschnee, 3 Heilung eines Zombiedorfbewohners, 4 Zombifizierung. |

Ergebnis: [`layout:LiveConversion`](types.md#liveconversion). Aktueller Timer, Einwirkzeit und Flags.

## live_conversion_edit

Ändert die Umwandlung einer lokalen Kreatur sofort. Gibt zurück, ob sich etwas geändert hat. Ob die Kreatur sich umwandelt, entscheidet weiterhin der normale Tick.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 574 | 1.167 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_conversion_edit(uint64_t ctx, uint64_t entity, uint32_t track, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Eine lebende Vanilla-Kreatur in einem geladenen Chunk. |
| `track` | `u32` | 1 Wasser, 2 Pulverschnee, 3 Heilung eines Zombiedorfbewohners, 4 Zombifizierung. |
| `patch` | [`layout:LiveConversionEdit`](types.md#liveconversionedit) | Eine geprüfte Änderung für diesen Umwandlungsvorgang. |

Gibt 1 für ja und 0 für nein zurück.

## live_mob_timer

Liest einen Timer einer lokalen Kreatur.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 575 | 1.167 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_mob_timer(uint64_t ctx, uint64_t entity, uint32_t timer, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Eine lebende Vanilla-Kreatur in einem geladenen Chunk. |
| `timer` | `u32` | 1 Zeitlimit eines Plagegeists, 2 bisherige Lebenszeit einer Endermite, 3 Wartezeit bis zur Verdopplung eines Hilfsgeists. |

Ergebnis: [`layout:LiveMobTimer`](types.md#livemobtimer). Der Timer und die Flags der Kreatur.

## live_mob_timer_set

Setzt einen Timer einer lokalen Kreatur. Gibt zurück, ob sich der Wert geändert hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 576 | 1.167 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_mob_timer_set(uint64_t ctx, uint64_t entity, uint32_t timer, int32_t ticks);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Eine lebende Vanilla-Kreatur in einem geladenen Chunk. |
| `timer` | `u32` | 1 Zeitlimit eines Plagegeists, 2 bisherige Lebenszeit einer Endermite, 3 Wartezeit bis zur Verdopplung eines Hilfsgeists. |
| `ticks` | `i32` | Mindestens null Ticks. Endermiten erlauben bis zu 2400. Mit -1 hebst du das Zeitlimit eines Plagegeists auf oder pausierst die Wartezeit eines Hilfsgeists. |

Gibt 1 für ja und 0 für nein zurück.

## live_creeper_fuse

Liest den Zündstand eines lokalen Creepers.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 577 | 1.167 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_creeper_fuse(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ein lebender Vanilla-Creeper in einem geladenen Chunk. |

Ergebnis: [`layout:LiveCreeperFuse`](types.md#livecreeperfuse). Der aktuelle Zündstand und die Flags.

## live_creeper_fuse_edit

Ändert den Zündstand eines Creepers. Gibt zurück, ob sich etwas geändert hat. Der nächste Tick verarbeitet den Countdown und eine mögliche Explosion.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 578 | 1.167 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_creeper_fuse_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ein lebender Vanilla-Creeper in einem geladenen Chunk. |
| `patch` | [`layout:LiveCreeperEdit`](types.md#livecreeperedit) | Eine zusammenhängende, geprüfte Änderung der Zündung. |

Gibt 1 für ja und 0 für nein zurück.

## live_bee_timers

Liest die Timer einer lokalen Biene.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 579 | 1.167 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_bee_timers(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Eine lebende Vanilla-Biene in einem geladenen Chunk. |

Ergebnis: [`layout:LiveBeeTimers`](types.md#livebeetimers). Die aktuellen Zähler und Flags der Biene.

## live_bee_timers_edit

Ändert die Timer einer Biene direkt. Gibt zurück, ob sich etwas geändert hat. Beim Geben von Nektar wird die Zeit ohne Nektar zurückgesetzt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 580 | 1.167 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_bee_timers_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Eine lebende Vanilla-Biene in einem geladenen Chunk. |
| `patch` | [`layout:LiveBeeEdit`](types.md#livebeeedit) | Eine zusammenhängende, geprüfte Änderung der Biene. |

Gibt 1 für ja und 0 für nein zurück.

## live_explode_at

Löst eine Explosion ohne verursachende Entität aus. Andere Plugins können sie absagen, die Stärke ändern oder Blöcke verschonen. Der Chunk mit dem Mittelpunkt muss geladen sein. Gibt true zurück, wenn es zur Explosion kam, auch wenn sie nichts getroffen hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 581 | 1.168 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_explode_at(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, const uint8_t* damage_ptr, size_t damage_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `at` | [`layout:Vec3`](types.md#vec3) | Der Mittelpunkt. |
| `power` | `f32` | Stärke von 0 bis 128, bei TNT 4. |
| `fire` | `bool` | Ob die Explosion Feuer entfacht. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | Die Auswirkung auf Blöcke. |
| `damage` | `str` | Die ID der Schadensart oder ein leerer Wert für die Standard-Schadensart der Explosion. |

Gibt 1 für ja und 0 für nein zurück.

## live_storage_slot_move

Legt eine Ressource in einen einzelnen Slot oder Tank im Speicher anderer Plugins an einer Position oder entnimmt sie daraus, wie `SlottedStorage.getSlot` von Fabric und die Handler für Gegenstände und Flüssigkeiten von NeoForge und Forge. Die Slots werden ab 0 gezählt, in der Reihenfolge, in der `live_storage_read` die Ansichten derselben Seite auflistet. Sonst gilt alles wie bei `live_storage_move`, auch die Ergebnisse. Liefert `unsupported`, wenn der Speicher nicht nach Slots erreichbar ist, und `0` für einen Slot, den es nicht gibt. Mit `simulate` kommt `unsupported` auch, wenn das Plugin des Speichers `storage_slot_move` nicht beantwortet, etwa weil der Block auf dieser Seite keinen Speicher dieser Art hat. Das zeigt `live_storage_read`. Eine echte Bewegung, die nicht beantwortet wird, ergibt `service_failed`, denn sie kann stattgefunden haben. Simuliere sie deshalb zuerst.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 585 | 1.170 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_storage_slot_move(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, uint32_t slot, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint32_t simulate, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | Die Seite: 0 unten, 1 oben, 2 Norden, 3 Süden, 4 Westen, 5 Osten oder 6 für keine. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Was der Speicher enthält. |
| `slot` | `u32` | Der Slot oder Tank, ab 0 gezählt, wie `live_storage_read` sie für diese Seite auflistet. |
| `variant` | `bytes` | Die Ressourcenvariante: bei Energie leer. Bei einem Gegenstand oder einer Flüssigkeit die Laufzeit-ID als `u32` in Little-Endian-Reihenfolge und, falls sie Komponenten hat, ein namenloses binäres NBT-Compound. |
| `amount` | `i64` | Die Höchstmenge: Stückzahl der Gegenstände, Droplets einer Flüssigkeit oder Energieeinheiten. |
| `take` | `bool` | Ob entnommen wird, sonst wird eingelegt. |
| `simulate` | `bool` | Ob nur gemeldet wird, wie viel bewegt würde. |

Ergebnis: `i64`. Die bewegte Menge oder, mit `simulate`, die Menge, die bewegt würde: Stückzahl der Gegenstände, Droplets einer Flüssigkeit oder Energieeinheiten.

## live_player_revoke

Entzieht einem Spieler ein Kriterium eines Fortschritts. Gibt zurück, ob er es hatte. Was ihm der Fortschritt gegeben hat, bleibt erhalten. Gibt `bad_argument` bei einer ungültig formatierten ID und `not_found` bei einem unbekannten Fortschritt oder Kriterium zurück.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 589 | 1.171 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_player_revoke(uint64_t ctx, uint64_t player, const uint8_t* advancement_ptr, size_t advancement_len, const uint8_t* criterion_ptr, size_t criterion_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `advancement` | `str` | Die ID des Fortschritts. |
| `criterion` | `str` | Das Kriterium oder ein leerer Wert für alle Kriterien. |

Gibt 1 für ja und 0 für nein zurück.

## live_scoreboard_names

Listet Namen der Hauptanzeigetafel in der Reihenfolge des Spiels auf. Lies alle Seiten in einem Aufruf. Eine unbekannte Art ergibt `bad_argument`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 590 | 1.171 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_scoreboard_names(uint64_t ctx, uint32_t kind, uint32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `kind` | `u32` | 1 die Ziele, 2 die Teams, 3 die Einträge, für die die Anzeigetafel Punktestände führt. |
| `offset` | `u32` | Wie viele Namen übersprungen werden. Beginne bei 0 und addiere die Länge jeder Seite. |

Ergebnis: `bytes`. Eine unbenannte NBT-Liste mit höchstens 4.096 Zeichenketten und 1 MiB. Null Bytes am Ende.

## live_display_slot

Zeigt ein Ziel in einem Anzeigeslot oder leert den Slot. Gibt true zurück, wenn sich der Slot geändert hat. Ein unbekannter Slot ergibt `bad_argument`, ein fehlendes Ziel `not_found` und ein ersetztes `conflict`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 591 | 1.171 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_display_slot(uint64_t ctx, const uint8_t* slot_ptr, size_t slot_len, const uint8_t* objective_ptr, size_t objective_len, int32_t serial);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `slot` | `str` | `list`, `sidebar`, `below_name` oder `sidebar.team.` mit einer Teamfarbe, etwa `sidebar.team.red`. |
| `objective` | `str` | Der Name des Ziels oder eine leere Zeichenkette, um den Slot zu leeren. |
| `serial` | `i32` | Die Seriennummer aus `live_objective` oder 0 bei leerem Namen. |

Gibt 1 für ja und 0 für nein zurück.

## live_objective_remove

Entfernt ein Ziel mit seinen Punkteständen und nimmt es aus allen Anzeigeslots. Ein fehlendes Ziel ergibt `not_found`, ein ersetztes `conflict`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 592 | 1.171 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_objective_remove(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `objective` | `str` | Der Name des Ziels. |
| `serial` | `i32` | Die Seriennummer aus `live_objective`. |

Gibt bei Erfolg 0 zurück.

## live_team_page

Liest eine Seite der Mitglieder eines Teams, auch wenn es die Grenzen von `live_team_members` überschreitet. Ein fehlendes Team ergibt `not_found`, eine abweichende Seriennummer `conflict`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 593 | 1.171 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_team_page(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, uint32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Der genaue, nicht leere Teamname. Mehr als 128 UTF-8-Bytes ergeben `budget_exceeded`. |
| `serial` | `i32` | Die positive Seriennummer aus der Momentaufnahme. Sie gilt nur bis zum nächsten Serverstart. |
| `offset` | `u32` | Wie viele Namen übersprungen werden. Beginne bei 0 und addiere die Länge jeder Seite. |

Ergebnis: `bytes`. Eine unbenannte NBT-Liste mit höchstens 4.096 Zeichenketten und 1 MiB. Null Bytes am Ende.

## live_entry_reset

Entfernt einen Eintrag mit allen Punkteständen aus der Hauptanzeigetafel, auch mit schreibgeschützten. Gibt true zurück, wenn die Anzeigetafel den Eintrag hatte.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 594 | 1.171 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entry_reset(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `holder` | `str` | Der genaue Name des Eintrags. |

Gibt 1 für ja und 0 für nein zurück.

## live_item_storage_read

Was ein Gegenstand eines anderen Plugins enthält, etwa ein mitgeführter Tank oder Akku, so wie es `ItemStorage.ITEM` und Ähnliches bei Fabric und die Item-Capabilities von NeoForge und Forge lesen. Die Definition des Gegenstands hat `storage: 1b`, und die Instanz seines Plugins beantwortet `item_storage_read`. Antwort und Fehler sind wie bei `live_storage_read`: `not_found` für Vanilla-Gegenstände, die des eigenen Plugins und solche ohne Speicher dieser Art. `bad_argument` für einen Stapel, der nicht aus genau einem Gegenstand besteht.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 595 | 1.172 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_item_storage_read(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `stack` | `bytes` | Der Stapel aus einem Gegenstand. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Was der Speicher enthält. |

Ergebnis: `bytes`. Die Ansichten, wie `live_storage_read` sie liefert.

## live_item_storage_move

Was aus einem Gegenstand eines anderen Plugins wird, wenn eine Ressource hineingelegt oder entnommen wird. **Der Aufruf selbst ändert nichts**: Er liefert, wie viel bewegt würde, und den Stapel, wie er dann ist. Das Plugin legt ihn an die Stelle des alten oder verwirft ihn, und dann ist nichts geschehen. Darum gibt es kein `simulate`. Die Definition des Gegenstands hat `storage: 1b`, und die Instanz seines Plugins beantwortet `item_storage_move`. Fehler sind wie bei `live_storage_move`, aber nie `conflict`. `not_found` kommt, wenn sein Plugin nichts antwortet, und `bad_argument` für einen Stapel, der nicht aus genau einem Gegenstand besteht.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 596 | 1.172 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_item_storage_move(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t kind, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `stack` | `bytes` | Der Stapel aus einem Gegenstand. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Was der Speicher enthält. |
| `variant` | `bytes` | Die Ressourcenvariante: bei Energie leer. Bei einem Gegenstand oder einer Flüssigkeit die Laufzeit-ID als `u32` in Little-Endian-Reihenfolge und, falls sie Komponenten hat, ein namenloses binäres NBT-Compound. |
| `amount` | `i64` | Die Höchstmenge: Stückzahl der Gegenstände, Droplets einer Flüssigkeit oder Energieeinheiten. |
| `take` | `bool` | Ob entnommen wird, sonst wird eingelegt. |

Ergebnis: `bytes`. Die Menge als `i64` in Little-Endian-Reihenfolge, dann der Stapel, wie er dann ist, nichts für einen leeren.

## live_mob_link

Liest, an welche Entität sich ein Mob hält. Ergibt `not_found`, wenn es keine gibt oder sie nicht mehr da ist, und `bad_argument` bei einem Mob, der keine solche Verbindung kennt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 597 | 1.175 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_mob_link(uint64_t ctx, uint64_t entity, uint32_t link, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ein lebender Mob in einem geladenen Chunk. |
| `link` | [`enum:LiveMobLink`](types.md#livemoblink) | Welche Verbindung. |

Ergebnis: [`handle:entity`](README.md#handles). Die andere Entität.

## live_mob_link_set

Ändert, an welche Entität sich ein Mob hält. Die Zunge eines Froschs nimmt jede andere Entität in seiner Welt als Ziel. Ein Lama verlässt seine Karawane und schließt sich einem anderen Lama an, dem noch keines folgt. Folgt diesem schon eines oder schützt ein anderes Plugin ein Lama, das sich dabei ändert, kommt `conflict` zurück. Ein Lama, das bereits hinter diesem läuft, ergibt `bad_argument`. Der Zauber eines Magiers nimmt ein lebendes Schaf, ein Kopf eines Withers einen lebenden Mob oder Spieler. Eine Verbindung, die sich nur lesen lässt, ergibt `unsupported`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 598 | 1.175 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_mob_link_set(uint64_t ctx, uint64_t entity, uint32_t link, uint64_t other);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ein lebender Mob in einem geladenen Chunk. |
| `link` | [`enum:LiveMobLink`](types.md#livemoblink) | Welche Verbindung. |
| `other` | [`handle:entity`](README.md#handles) | Die andere Entität oder 0 für keine. Kann das Null-Handle sein. |

Gibt bei Erfolg 0 zurück.

## live_mob_spot

Liest einen Block, den sich ein Mob merkt. Ergibt `not_found`, wenn er sich keinen merkt, und `bad_argument` bei einem Mob, der das nie tut.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 599 | 1.175 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_mob_spot(uint64_t ctx, uint64_t entity, uint32_t spot, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ein lebender Mob in einem geladenen Chunk. |
| `spot` | [`enum:LiveMobSpot`](types.md#livemobspot) | Welcher Block. |

Ergebnis: [`layout:BlockPos`](types.md#blockpos). Die Position des Blocks.

## live_mob_spot_set

Ändert einen Block, den sich ein Mob merkt. Ein Hilfsgeist beginnt zu einem Plattenspieler zu tanzen, der weniger als 10 Blöcke entfernt ist. Jeder andere Block ergibt `bad_argument`, ein Hilfsgeist ohne KI oder in Panik `conflict`. Löschst du seinen Plattenspieler, hört er auf.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 600 | 1.175 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_mob_spot_set(uint64_t ctx, uint64_t entity, uint32_t spot, const uint8_t* pos_ptr, size_t pos_len, uint32_t present);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ein lebender Mob in einem geladenen Chunk. |
| `spot` | [`enum:LiveMobSpot`](types.md#livemobspot) | Welcher Block. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Der Block in der Welt des Mobs. |
| `present` | `bool` | True, um `pos` zu übernehmen, false, um den Block zu löschen. |

Gibt bei Erfolg 0 zurück.

## live_raids

Liest die Überfälle einer Welt. Einer, dessen Tick gerade läuft, fehlt darin.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 601 | 1.175 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_raids(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |

Ergebnis: [`layouts:LiveRaid`](types.md#liveraid). Die Überfälle.

## live_raid_heroes

Liest, wer in einem Überfall gekämpft hat und zum Helden wird, wenn die Spieler gewinnen. Ergibt `not_found` bei einem Überfall, den `live_raids` nicht liefert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 602 | 1.175 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_raid_heroes(uint64_t ctx, uint64_t world, int32_t raid, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt des Überfalls. |
| `raid` | `i32` | Die ID des Überfalls. |

Ergebnis: [`layouts:Uuid`](types.md#uuid). Die Spieler.

## live_raid_set

Ändert die Omenstufe eines Überfalls oder wie viele Wellen er hat. Ergibt `not_found` bei einem Überfall, den `live_raids` nicht liefert, `bad_argument` bei einer Zahl, die er nicht haben kann, und `conflict` bei einem Überfall, der vorbei ist, bei einer Omenstufe unter 2, sobald die Bonuswelle gekommen ist, und wenn ein anderes Plugin sein Zentrum schützt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 603 | 1.175 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_raid_set(uint64_t ctx, uint64_t world, int32_t raid, uint32_t what, int32_t value);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt des Überfalls. |
| `raid` | `i32` | Die ID des Überfalls. |
| `what` | [`enum:LiveRaidCount`](types.md#liveraidcount) | Die Auswahl. |
| `value` | `i32` | Der neue Wert. |

Gibt bei Erfolg 0 zurück.

## live_player_mining

Prüft den ausgewählten Gegenstand an einem Block in der Welt des Spielers. Gibt `not_found` zurück, wenn der Chunk nicht vollständig geladen ist. Startet keinen Abbau.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.177 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_player_mining(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `x` | `i32` | Die X-Koordinate des Blocks. |
| `y` | `i32` | Die Y-Koordinate des Blocks. |
| `z` | `i32` | Die Z-Koordinate des Blocks. |

Ergebnis: [`layout:MiningPreview`](types.md#miningpreview). Die Werkzeugregeln und die Abbaugeschwindigkeiten mit den aktuellen Attributen und Effekten des Spielers.

## live_station_preview

Prüft die übergebenen Stapel anhand der aktuellen Rezepte, ohne ein Menü zu öffnen, Gegenstände zu ändern, Erfahrung zu vergeben oder ein Plugin aufzurufen. Passt kein Rezept, ist die Liste leer. Auch ein passendes Rezept kann ohne Ergebnis bleiben, etwa wenn du denselben Rüstungsbesatz zweimal anbringst. Anfrage und Antwort dürfen jeweils höchstens 1 MiB groß sein. Zulässig sind bis zu 256 Treffer. Überschreitet die Vorschau eine dieser Grenzen, erhältst du `budget_exceeded` und keine Teilliste.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.177 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_station_preview(uint64_t ctx, uint64_t world, uint32_t station, const uint8_t* inputs_ptr, size_t inputs_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Eine geladene Welt. |
| `station` | [`enum:RecipeStation`](types.md#recipestation) | Die zu prüfende Arbeitsstation. |
| `inputs` | `bytes` | Übergib für das Garen oder die Steinsäge einen Live-Stapel. Übergib beim Brauen zuerst die Flasche und dann die Brauzutat. Übergib beim Schmieden die Vorlage, den Basisgegenstand und das Zusatzmaterial in dieser Reihenfolge. Nur die Stapel für Vorlage und Zusatzmaterial dürfen leer sein. Stelle jedem Stapel seine Länge in Byte als `u32` voran, beginnend mit dem niederwertigsten Byte. |

Ergebnis: `bytes`. Zuerst kommt die Anzahl der Treffer, dann für jeden Treffer die Rezept-ID in UTF-8, ein unbenannter NBT-Compound und der erzeugte Live-Stapel (leer, wenn kein Gegenstand entsteht). Jedem Feld ist seine Länge in Byte vorangestellt. Alle Längen und die Anzahl der Treffer sind als `u32` kodiert, jeweils mit dem niederwertigsten Byte zuerst. Der Compound enthält `type`, die angegebene Zutat `ingredient` oder die vorhandenen Schmiedefelder `template`, `base`, `addition` sowie `result` oder `pattern`. Braurezepte verwenden `input`, `reagent` und `output` anstelle der Felder für das Schmieden oder Garen. Garrezepte liefern zusätzlich `cookingtime` in Ticks und `experience` als Gleitkommazahl. Ignoriere alle Felder nach der Liste.

## live_entity_recovery

Liest die im Körper steckenden Geschosse und den Schutz vor erneuten Treffern sofort aus.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 623 | 1.177 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_recovery(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ein geladener Spieler, Mob oder Rüstungsständer. |

Ergebnis: [`layout:LivingRecovery`](types.md#livingrecovery). Die aktuellen Zählerstände, Timer und die Schadensschwelle.

## live_entity_recovery_edit

Aktualisiert die Erholung sofort, ohne einen Treffer auszulösen, zu vergiften oder ein Geschoss zu erzeugen. Gibt true zurück, wenn sich etwas geändert hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 624 | 1.177 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_entity_recovery_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ein geladener Spieler, Mob oder Rüstungsständer. |
| `patch` | [`layout:RecoveryPatch`](types.md#recoverypatch) | Die zu ändernden Felder. |

Gibt 1 für ja und 0 für nein zurück.

## live_hook_state

Liest einen Angelhaken in der Live-Instanz, mit den zuvor gemachten Live-Änderungen. Zieht keine Zufallszahl und sieht keinen Block nach.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 627 | 1.177 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_hook_state(uint64_t ctx, uint64_t hook, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Ein lokaler Angelhaken. Einer, den es nicht mehr gibt, ergibt `stale_handle`, einer, den eine andere Region tickt, `out_of_region` und eine andere Entität `bad_argument`. |

Ergebnis: [`layout:FishingHook`](types.md#fishinghook). Der Haken, wie er gerade ist.

## live_hook_timer_set

Ändert den laufenden Countdown eines schwimmenden Hakens, wenn es noch der ist, den das Plugin gelesen hat. Gibt false zurück, wenn er schon so viele Ticks hat. Die eigenen Ticks des Hakens machen von dort weiter. Der Aufruf zieht keine Zufallszahl und meldet keinen Fortschritt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 628 | 1.177 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_hook_timer_set(uint64_t ctx, uint64_t hook, uint32_t timer, int32_t expected, int32_t ticks);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Der aktuelle Wurf eines Anglers, der noch damit angeln kann, in einem geladenen Chunk. Ein Wurf, den es nicht mehr gibt oder der ihm nicht mehr gehört, ergibt `stale_handle`, einer, den eine andere Region tickt, `out_of_region`, ein nicht geladener Chunk `not_found` und eine andere Entität `bad_argument`. Ein Schutzgebiet, eine fehlende Angel, eine Leine über ihrer größten Länge oder ein Haken mitten in seinem Tick ergibt `conflict`. |
| `timer` | [`enum:FishingHookTimer`](types.md#fishinghooktimer) | Der laufende Countdown. `none` ergibt `bad_argument`. |
| `expected` | `i32` | Die Ticks, die er noch hat. Läuft ein anderer Countdown oder hat er eine andere Zahl übrig, kommt `conflict`. |
| `ticks` | `i32` | Die Ticks, die er haben soll: mindestens 1 bei `wait`, 1 bis 80 bei `approach` und 1 bis `expected` bei `bite`. |

Gibt 1 für ja und 0 für nein zurück.

## live_hook_restart

Beendet den laufenden Countdown eines schwimmenden Hakens samt Annäherung oder Biss und zieht mit den eigenen Zufallszahlen des Hakens eine neue Wartezeit aus dem Bereich des Wurfs, abzüglich `lure` der Angel, falls das zählt. Kommt null oder weniger heraus, läuft kein Countdown, und der nächste Tick des Hakens im Wasser zieht erneut. Ein verpasster Biss wird nicht gemeldet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 629 | 1.177 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_hook_restart(uint64_t ctx, uint64_t hook, uint32_t timer, int32_t expected);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Der aktuelle Wurf, mit denselben Regeln wie bei `live_hook_timer_set`. |
| `timer` | [`enum:FishingHookTimer`](types.md#fishinghooktimer) | Der laufende Countdown oder `none`. |
| `expected` | `i32` | Die Ticks, die er noch hat, 0 bei `none`. Hat sich das geändert, kommt `conflict`. |

Gibt bei Erfolg 0 zurück.

## live_hook_edit

Legt fest, woraus ein Wurf seine späteren Wartezeiten und Annäherungen zieht, solange seine Leine draußen ist. Prüft die ganze Änderung, bevor sich etwas ändert. Gibt false zurück, wenn sich nichts ändert. Der laufende Countdown läuft weiter, und der Aufruf zieht keine Zufallszahl.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 630 | 1.177 | live | `live` | `live` | versionsunabhängig |

```c
int32_t calcite_v1_live_hook_edit(uint64_t ctx, uint64_t hook, const uint8_t* patch_ptr, size_t patch_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Der aktuelle Wurf, mit denselben Regeln wie bei `live_hook_timer_set`. Der Haken darf auch fliegen oder an einer Entität hängen. |
| `patch` | [`layout:LiveHookEdit`](types.md#livehookedit) | Die Einstellungen, die sich ändern sollen. Werte außerhalb ihrer Grenzen ergeben `bad_argument`. |

Gibt 1 für ja und 0 für nein zurück.
