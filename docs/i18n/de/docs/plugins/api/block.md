---
title: Blöcke und Chunks
description: Blöcke einzeln oder gesammelt lesen und setzen, Blockentitäten wie Truhen verändern und Blöcke wie ein Spieler abbauen.
---

# Blöcke und Chunks

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Blockzustände einzeln oder gesammelt in Quadern und Chunk-Abschnitten sowie NBT-Daten von Blockentitäten.

## block_get

Der Blockzustand an der angegebenen Position zum Zeitpunkt des Aufrufs. Bei `mob_ai` sieht `sense` die Welt vor der ersten Bewegung einer Entität in diesem Tick. `act` sieht sie zu Beginn des Zugs des Mobs einschließlich der Änderungen aus früheren Zügen. Für `goal` gilt der jeweilige Zeitpunkt im Zug des Mobs, für `combat` der Zeitpunkt des Treffers. Änderungen durch `block_set` und `blocks_write` werden erst am Ende des aufrufenden Schritts sichtbar. Oberhalb und unterhalb der Welt ist der Zustand wie in Vanilla `minecraft:void_air`. Der Aufruf liefert `out_of_region` für eine andere Welt oder eine Position außerhalb der aufrufenden Region, `not_found` bei einem nicht vollständig geladenen Chunk und `wrong_phase` beim Aufruf durch einen Berechtigungsprovider.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 58 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Position in dieser Region. |

Ergebnis: `u32`. Die Laufzeit-ID des Blockzustands.

## block_set

Setzt den Blockzustand an einer Position wie `setBlock` mit `flags` in Vanilla. Die Änderung erfolgt am Ende des aufrufenden Schritts und nur bei Erfolg. Bei Fehlerrückgabe, Laufzeitfehler oder Zeitüberschreitung ändert sich nichts. Die Änderungen werden in der Reihenfolge der Aufrufe übernommen. Weder der Aufruf selbst noch spätere Handler desselben Schritts können sie bereits auslesen. Der Aufruf liefert `out_of_region` für eine andere Welt oder eine Position außerhalb der aufrufenden Region, `bad_argument` für eine Position oberhalb oder unterhalb der Welt, einen ungültigen Zustand oder ein unbekanntes Flag, `not_found` bei einem nicht vollständig geladenen Chunk und `budget_exceeded` bei mehr als 32,768 Blöcken pro Aufruf einschließlich seiner Dienste. `wrong_phase` gilt für Aufrufe aus `mob_ai`, `combat`, `block_rules` oder einem Berechtigungsprovider. Verbietet der Schutzbereich eines anderen Plugins die Änderung (`world_guards_set`), bleibt der Block unverändert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 59 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_set(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Position in dieser Region. |
| `state` | `u32` | Die Laufzeit-ID des Blockzustands. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Wie die Änderung angewendet wird. |

Gibt bei Erfolg 0 zurück.

## blocks_read

Liest mit einem Aufruf alle Blockzustände in einem Quader wie bei `block_get`. Ein Quader darf höchstens 4,096 Blöcke umfassen, etwa einen Würfel mit 16 × 16 × 16 Blöcken. Ist er größer oder sind auf einer Achse die Grenzen vertauscht, lautet das Ergebnis `bad_argument`. Für eine andere Welt oder einen Chunk außerhalb der aufrufenden Region liefert der Aufruf `out_of_region`. Ist ein Chunk nicht vollständig geladen, liefert er `not_found` und liest nichts. Beim Aufruf durch einen Berechtigungsprovider liefert er `wrong_phase`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 60 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_blocks_read(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Der Quader in dieser Region. |

Ergebnis: `bytes`. Ein Zustand pro Block als `u32` in Little-Endian-Reihenfolge, sortiert nach Y, dann Z und schließlich X.

## blocks_write

Setzt alle Blockzustände eines Quaders mit einem Aufruf wie bei `block_set` in der Reihenfolge Y, Z, X. Wie bei `blocks_read` sind höchstens 4,096 Blöcke zulässig. Ist der Quader größer, sind auf einer Achse die Grenzen vertauscht oder liegen nicht genau 4 Byte pro Block vor, lautet das Ergebnis `bad_argument`. Würde `block_set` auch nur einen Block ablehnen, bleibt der gesamte Quader unverändert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 61 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_blocks_write(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, const uint8_t* states_ptr, size_t states_len, uint32_t flags);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Der Quader in dieser Region. |
| `states` | `bytes` | Ein Zustand pro Block als `u32` in Little-Endian-Reihenfolge, sortiert nach Y, dann Z und schließlich X. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Wie die Änderungen angewendet werden. |

Gibt bei Erfolg 0 zurück.

## block_entity_nbt_read

Die NBT-Daten einer Blockentität, wie sie `/data get block` anzeigt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 62 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_entity_nbt_read(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Position in dieser Region. |

Ergebnis: `bytes`. Der NBT-Compound.

## block_entity_nbt_merge

Führt NBT-Daten wie `/data merge block` mit denen einer Blockentität zusammen und synchronisiert das Ergebnis mit den Clients. Ohne `console` liefert der Aufruf `denied` für Befehlsblöcke, Lesepulte, Schilder, Hängeschilder, Spawner und Prüfungsspawner. In Vanilla dürfen nur Operatoren deren Daten ändern. Bei mehr als 1 MiB lautet das Ergebnis `budget_exceeded`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 63 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_entity_nbt_merge(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Position in dieser Region. |
| `nbt` | `bytes` | Der zusammenzuführende NBT-Compound. |

Gibt bei Erfolg 0 zurück.

## chunk_section_read

Die Blockzustände und Biome eines ganzen Chunk-Abschnitts.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 64 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_chunk_section_read(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `chunk_x` | `i32` | Die X-Koordinate des Chunks in dieser Region. |
| `section_y` | `i32` | Der Y-Index des Abschnitts. |
| `chunk_z` | `i32` | Die Z-Koordinate des Chunks in dieser Region. |

Ergebnis: [`layout:ChunkSection`](types.md#chunksection). Der Chunk-Abschnitt.

## chunk_section_write

Ersetzt die Blockzustände und Biome eines ganzen Chunk-Abschnitts, berechnet die Beleuchtung neu und sendet den Abschnitt erneut an die Clients.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 65 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_chunk_section_write(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, const uint8_t* section_ptr, size_t section_len, uint32_t flags);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `chunk_x` | `i32` | Die X-Koordinate des Chunks in dieser Region. |
| `section_y` | `i32` | Der Y-Index des Abschnitts. |
| `chunk_z` | `i32` | Die Z-Koordinate des Chunks in dieser Region. |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | Der neue Inhalt. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Wie die Änderung angewendet wird. |

Gibt bei Erfolg 0 zurück.

## chunk_at

Der Chunk an den angegebenen Chunk-Koordinaten für Chunk-Daten und Chunk-Aufgaben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 66 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_chunk_at(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `chunk_x` | `i32` | Die X-Koordinate des Chunks in dieser Region. |
| `chunk_z` | `i32` | Die Z-Koordinate des Chunks in dieser Region. |

Ergebnis: [`handle:chunk`](README.md#handles). Der Chunk.

## chunk_nbt_read

Die unkomprimierten Anvil-NBT-Daten eines Chunks im Dateiformat in einem temporären Puffer.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 67 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_chunk_nbt_read(uint64_t ctx, uint64_t chunk, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | Der Chunk in dieser Region. |

Ergebnis: [`handle:scratch`](README.md#handles). Der Puffer mit dem NBT-Compound.

## container_set_loot_table

Legt Beutetabelle und Startwert für einen geladenen Blockbehälter in dieser Region fest, ohne die Beute bereits zu bestimmen. Nach erfolgreichem Aufruf wird die Änderung der Blockentitätsdaten in der Reihenfolge der Blockschreibvorgänge übernommen und ersetzt die gespeicherten Gegenstände. Die Beute wird wie üblich beim ersten Zugriff ausgewürfelt. Im selben Aufruf kannst du den Behälter zuvor mit block_set platzieren.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 165 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_container_set_loot_table(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* table_ptr, size_t table_len, int64_t seed);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt dieser Region. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Position des Blockbehälters mit Beute. |
| `table` | `str` | Eine Beutetabelle. Ohne Namensraum gilt Minecraft. |
| `seed` | `i64` | Der Startwert oder null für die übliche Zufallsquelle. |

Gibt bei Erfolg 0 zurück.

## try_break_as_player

Merkt den Abbau eines Blocks für einen späteren Tick vor. Abonniere zuerst `player_mined` und `player_break_result`. Der letzte erfolgreiche direkte Blockabbau im Überlebensmodus erlaubt bis zu 200 Ticks lang Anfragen. Vor dem Abbau prüft der Server Spieler, Welt, Region, Reichweite, Block und Werkzeug erneut. Bei Ablehnung bleibt der Block erhalten. Mit `mine_from_origin` sind auch Ziele außerhalb der normalen Reichweite zulässig, sofern der räumliche Abstand zum ursprünglich abgebauten Block höchstens 16 Blöcke oder den vom Betreiber für das Plugin festgelegten Wert beträgt. Weitere Abbauvorgänge verschieben den Mittelpunkt nicht und verlängern die Frist nicht.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 205 | 1.2 | region, server, live | `mine_as_player` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_try_break_as_player(uint64_t ctx, uint64_t player, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t expected, int64_t origin, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler, der den ursprünglichen Block abgebaut hat. |
| `world` | [`handle:world`](README.md#handles) | Die Welt dieses Spielers. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Das Ziel in dieser Region. |
| `expected` | `u32` | Der genaue Laufzeitblockzustand, der am Ziel erwartet wird. |
| `origin` | `i64` | Der ursprüngliche Vorgang eines direkten `player_mined`-Ereignisses. |

Ergebnis: `i64`. Eine plugininterne Anfragenummer. Nur `player_break_result` bestätigt, ob der Block abgebaut wurde.

## terrain_block_get

Liest einen Block aus einem vollständigen Chunk einer veröffentlichten Welt, auch außerhalb der aufrufenden Region. Ist der Chunk unvollständig, lautet das Ergebnis pending. Es wird kein Gelände geladen. X und Z müssen innerhalb der Weltgrenzen liegen, Y innerhalb der Bauhöhe.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 224 | 1.5 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_terrain_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Zielwelt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Blockposition. |

Ergebnis: `u32`. Die Laufzeit-ID des Blockzustands.

## blocks_transform

Spiegelt einen Quader aus Blockzuständen und dreht ihn anschließend. Positionen und Zustände folgen den Vanilla-Regeln für das Platzieren von Strukturen. Plugin-Blöcke drehen sich gemäß ihrer Definition oder bleiben unverändert. Der Aufruf liest und schreibt keine Blöcke in der Welt. Der Puffer enthält weder Blockentitätsdaten noch Entitäten. Ohne aktive Registry der Region lautet das Ergebnis `wrong_phase`. Bei ungültigem Quader, ungültiger Pufferlänge, Zustands-ID, Spiegelung oder Drehung lautet es `bad_argument`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 239 | 1.6 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_blocks_transform(uint64_t ctx, const uint8_t* box_ptr, size_t box_len, const uint8_t* states_ptr, size_t states_len, uint32_t mirror, uint32_t rotation, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Nur die Abmessungen einschließlich der Randblöcke zählen. Zulässig sind bis zu 4,096 Blöcke. |
| `states` | `bytes` | Die Bytes aus `blocks_read` mit einem Little-Endian-Wert vom Typ `u32` pro Block in der Reihenfolge Y, Z, X. |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | Die zuerst anzuwendende Spiegelung. |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | Die Drehung nach der Spiegelung. |

Ergebnis: `bytes`. Dasselbe Format für `blocks_write`, beginnend an der neuen Ecke mit den kleinsten Koordinaten. Eine Vierteldrehung vertauscht die Ausdehnungen entlang X und Z. Y bleibt gleich.

## break_blocks_as_player

Nach einem direkten Blockabbau im Überlebensmodus kannst du 1 bis 1024 verschiedene Blöcke der Reihe nach zum Abbau vormerken. Abonniere dazu `player_mined`. Der Server prüft die gesamte Liste vor dem Einreihen und jedes Ziel erneut beim Abbau. Scheitert der Abbau eines übergeordneten Blocks, werden alle davon abhängigen Ziele blockiert. Frage `break_batch_result` wiederholt ab, statt auf `player_break_result` zu warten.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 244 | 1.6 | region, server, live | `mine_as_player` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_break_blocks_as_player(uint64_t ctx, uint64_t player, uint64_t world, int64_t origin, const uint8_t* targets_ptr, size_t targets_len, int32_t reserve, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler, der den ursprünglichen Block abgebaut hat. |
| `world` | [`handle:world`](README.md#handles) | Die Welt dieses Spielers. |
| `origin` | `i64` | Der ursprüngliche Vorgang eines direkten `player_mined`-Ereignisses. |
| `targets` | `bytes` | Aufeinanderfolgende Datensätze von je 20 Byte im Little-Endian-Format mit `x:i32`, `y:i32`, `z:i32`, `expected:u32` (exakter Laufzeitzustand) und `parent:u32`. Verwende für unabhängige Ziele null, sonst den ab eins gezählten Index eines früheren Ziels, das diesen Block an einer Fläche, Kante oder Ecke berührt. |
| `reserve` | `i32` | Mindesthaltbarkeit, die dem Werkzeug bleiben muss. Bei null gilt der normale Verschleiß. Negative Werte sind ungültig. |

Ergebnis: `i64`. Ein Ticket für diese Plugin-Instanz. Das Einreihen bestätigt noch keinen erfolgreichen Abbau.

## break_batch_result

Ab dem nächsten Tick kannst du bis zu 64 endgültige Ergebnisse der Reihe nach lesen. Erhöhe den Startindex jeweils um die Anzahl der erhaltenen Ergebnisse, bis du die Gesamtzahl `count` erreicht hast. Abgeschlossene Tickets bleiben 200 Ticks gültig. Unbekannte, abgelaufene oder fremde Tickets sowie Tickets aus der Zeit vor dem Neuladen liefern `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 245 | 1.6 | region, global, server, live | `mine_as_player` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_break_batch_result(uint64_t ctx, int64_t ticket, int32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `ticket` | `i64` | Das von `break_blocks_as_player` zurückgegebene Ticket. |
| `offset` | `i32` | Startindex ab null. Werte außerhalb des Bereichs von 0 bis `count` liefern `bad_argument`. Ab dem ersten noch ausstehenden Ergebnis bleibt die Seite leer. |

Ergebnis: `bytes`. Ein unbenannter NBT-Compound mit `origin:Long`, `count:Int`, `offset:Int` und `results:List<Compound>`. Jeder Eintrag enthält `pos:IntArray`, `op:Long` und `reason:String`. Es gelten dieselben Gründe wie bei `player_break_result` sowie `blocked` bei fehlgeschlagenem Abbau eines übergeordneten Blocks und `tool_reserve` bei Erreichen der Mindesthaltbarkeit.

## block_decay_leaves

Plant einen natürlichen Tick für nicht dauerhaftes Laub mit Abstand 7 ein. Es gelten die Prüfungen, das Schreibbudget und die Reihenfolge von `block_set`. Ein erfolgreicher Aufruf reiht die Anfrage lediglich ein. Bei der Ausführung werden Positionen mit geändertem Zustand, andere Blöcke, gestütztes oder dauerhaftes Laub sowie geschützte Positionen übersprungen. Es gelten die üblichen Regeln für Ticks und Beute.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 277 | 1.19 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_decay_leaves(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Position in dieser Region. |
| `state` | `u32` | Die erwartete Laufzeit-ID des Blockzustands. |

Gibt bei Erfolg 0 zurück.

## block_look

Biomet, lyset, redstone-signalene og klimaet til en blokk, og om en tilstand kunne stått der. Det er slik verdenen er mens kallet kjører, så det kallet selv gjorde med blokker er ikke med. Gir det `block_get` gir når den ikke kan lese blokken, og det gjelder over og under verdenen også.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 582 | 1.31 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i denne regionen. |
| `state` | `u32` | Tilstanden `stands` handler om. |

Ergebnis: [`layout:BlockLook`](types.md#blocklook). Hvordan blokken er.

## block_act

Gjør noe med en blokk slik spillet gjør det, når steget som gjorde kallet er ferdig, i tur og orden med blokkene kallet setter. Gir det samme som `block_set`, og `bad_argument` for noe annet enn det som står her. Uten `console` gir `data` `denied` for de samme blokkene som `block_entity_nbt_merge`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 583 | 1.31 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_act(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* act_ptr, size_t act_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i denne regionen. |
| `act` | `bytes` | Et NBT-compound der `act` sier hva. `break` knuser blokken med gjenstanden `tool`, som kan utelates, og lar væsken den holdt bli igjen: med det den slipper for verktøyet hvis `drop` er 1, partiklene og lyden hvis `effect` er det, og erfaringen hvis `experience` er det. `meal` bruker beinmel på siden `face`: 0 ned, 1 opp, 2 nord, 3 sør, 4 vest, 5 øst. `tick`, `random_tick` og `fluid_tick` ticker den. `data` gir blokkentiteten alle dataene i `data` i stedet for dem den har. `event` viser nivåhendelsen `event` der, med `data` til den, eller med sangen på platen `record`. `biome` gir den biomet med registeroppføringen `biome`. `work` får den til å gjøre det den er til for, etter `what`: `ring` ringer med en klokke på siden `face`, `play` og `stop` starter og stopper platen i en platespiller, `eject` tar den ut, `bloom` får en sculk-katalysator til å spre `charge` med sculk, høyst 32000, fra stedet `at`, en int-array med x, y og z, `shriek` får en sculk-hyler til å varsle spilleren `by`, og `wobble` får en dekorert krukke til å vugge som når noe legges i, eller med `face` 1 som når ingenting gjør det. `by` er håndtaket til en enhet og kan utelates for en klokke. `lid` holder lokket på en kiste, en tønne eller en shulkerboks åpent hvis `open` er 1, som om én spiller til hadde den åpen, og slipper det hvis det er 0. `neighbor` sier fra til den om at blokken ved siden av, som var i tilstanden `state`, er endret. `place` lar den gjøre det den gjør når den settes i stedet for tilstanden `state`. `placed` lar den gjøre det den gjør når den er plassert med gjenstanden `item`, som kan utelates: sette den andre halvdelen av en seng eller en dør, eller la en forsterker se på inngangen sin. |

Gibt bei Erfolg 0 zurück.

## block_drops

Hva en blokk ville sluppet hvis den ble knust, uten å knuse den. Det som er tilfeldig, trekkes på nytt hver gang. Gir det `block_get` gir når den ikke kan lese blokken, `budget_exceeded` for mer enn det er plass til, og `bad_argument` for en tilstand som ikke finnes.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 584 | 1.31 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_drops(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, const uint8_t* how_ptr, size_t how_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i denne regionen. |
| `state` | `u32` | Tilstanden til blokken. |
| `how` | `bytes` | Et NBT-compound: `tool`, gjenstanden den knuses med, `entity`, håndtaket til den som knuser den, og `data`, dataene til blokkentiteten. Alle kan utelates, og da er dataene de som er der, hvis blokken er det. |

Ergebnis: `bytes`. Et NBT-compound der `items` er gjenstandene.

## block_outline

Omrisset av en blokktilstand, slik en spiller som ser på den, ser det. `block_facts` har det man kan støte mot.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 590 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_outline(uint64_t ctx, uint32_t state, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `state` | `u32` | Tilstanden. |
| `x` | `i32` | X for blokken, som flytter noen planter. |
| `z` | `i32` | Z for blokken. |

Ergebnis: `bytes`. Det laveste og det høyeste hjørnet av hver av boksene i blokken, seks little-endian `f64` hver.

## block_update

Gjør det som å sette blokken som står der med `flags` ville gjort, uten å sette den, når steget som gjorde kallet er ferdig: Naboene får vite om endringen, spillere som har chunken får blokken, og uten `known_shape` finner blokkene rundt formen sin på nytt. Rett etter at `block_set` satte blokken, er det den som får flaggene, så den settes én gang med alle sammen, men blokken den erstatter gjør ikke det den ellers gjør når den blir borte. Gir det samme som `block_set`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 623 | 1.31 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_update(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t flags);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i denne regionen. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Hva som gjøres. |

Gibt bei Erfolg 0 zurück.
