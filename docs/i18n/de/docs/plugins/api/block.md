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

Setzt den Blockzustand an einer Position wie `setBlock` mit `flags` in Vanilla. Die Änderung erfolgt am Ende des aufrufenden Schritts und nur bei Erfolg. Bei Fehlerrückgabe, Laufzeitfehler oder Zeitüberschreitung ändert sich nichts. Die Änderungen werden in der Reihenfolge der Aufrufe übernommen. Weder der Aufruf selbst noch spätere Handler desselben Schritts können sie bereits auslesen. Der Aufruf liefert `out_of_region` für eine andere Welt oder eine Position außerhalb der aufrufenden Region, `bad_argument` für eine Position oberhalb oder unterhalb der Welt, einen ungültigen Zustand oder ein unbekanntes Flag, `not_found` bei einem nicht vollständig geladenen Chunk und `budget_exceeded` bei mehr als 32,768 Blöcken pro Aufruf einschließlich seiner Dienste oder mehr als 262,144 im Bereich `server`. `wrong_phase` gilt für Aufrufe aus `mob_ai`, `combat`, `block_rules` oder einem Berechtigungsprovider. Verbietet der Schutzbereich eines anderen Plugins die Änderung (`world_guards_set`), bleibt der Block unverändert.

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

Spiegelt einen Quader aus Blockzuständen und dreht ihn anschließend. Positionen und Zustände folgen den Vanilla-Regeln für das Platzieren von Strukturen, die kein Umdrehen auf den Kopf kennen. Beim Umdrehen vertauscht ein Zustand oben und unten sowie Boden und Decke, sofern der Block beides kennt. Andere Zustände bleiben unverändert. Plugin-Blöcke drehen sich gemäß ihrer Definition oder bleiben unverändert. Der Aufruf liest und schreibt keine Blöcke in der Welt. Der Puffer enthält weder Blockentitätsdaten noch Entitäten. Ohne aktive Registry der Region lautet das Ergebnis `wrong_phase`. Bei ungültigem Quader, ungültiger Pufferlänge, Zustands-ID, Spiegelung oder Drehung lautet es `bad_argument`.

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

Ergebnis: `bytes`. Dasselbe Format für `blocks_write`, beginnend an der neuen Ecke mit den kleinsten Koordinaten. Eine Vierteldrehung vertauscht die Ausdehnungen entlang X und Z. Die Ausdehnung entlang Y bleibt gleich.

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

## block_info

Die Eigenschaften eines Blockzustands von Vanilla oder einem Plugin, darunter Block, Härte, Licht, Flüssigkeit und Brennbarkeit. Der Aufruf braucht keine Welt. Das Ergebnis für einen Zustand bleibt gleich, solange der Server läuft. Für eine Zahl, die kein Zustand ist, lautet das Ergebnis `bad_argument`. Während des Ladens, wenn noch nicht alle eigenen Blöcke vorhanden sind, sowie in einem Speicheraufruf oder in `init` oder `shutdown` eines Providers für die Weltgenerierung lautet es `wrong_phase`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 435 | 1.39 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_info(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `state` | `u32` | Die Laufzeit-ID des Blockzustands. |

Ergebnis: [`layout:BlockInfo`](types.md#blockinfo). Die Eigenschaften des Blockzustands.

## block_shape

Die Quader, aus denen die Form eines Blockzustands besteht, ohne Bezug auf eine Entität und vor einer Verschiebung durch seine Position. In der Welt kann die Form abweichen. Blumen, Bambus, spitzer Tropfstein und einige andere Blöcke stehen etwas außerhalb der Mitte. Bei Gerüsten und Pulverschnee hängt sie davon ab, wer sie abfragt, bei einer offenen Shulkerkiste und einem bewegten Kolben von der Blockentität. Für eine Zahl, die kein Zustand oder kein `BlockShapeKind` ist, lautet das Ergebnis `bad_argument`. `wrong_phase` tritt unter denselben Bedingungen wie bei `block_info` auf.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 436 | 1.39 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_shape(uint64_t ctx, uint32_t state, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `state` | `u32` | Die Laufzeit-ID des Blockzustands. |
| `kind` | [`enum:BlockShapeKind`](types.md#blockshapekind) | Die gewünschte Form. |

Ergebnis: `bytes`. 48 Byte pro Quader. Auf X, Y und Z der Ecke mit den kleinsten Koordinaten folgen die der Ecke mit den größten als Little-Endian-`f64`-Werte, gemessen in Blöcken ab der kleinsten Ecke des Blocks. Bei einer leeren Form ist das Ergebnis leer. Ein Quader kann über den Block hinausragen, etwa bei der Kollisionsform eines Zauns.

## block_fluid_current

Berechnet, in welche Richtung die Flüssigkeit eines Zustands an einer Stelle fließt, anhand der übernommenen Blöcke in den vier benachbarten Säulen. Ein zuvor im selben Aufruf gesetzter Block zählt nicht. Das Ergebnis ist eine Richtung und sagt nichts über die Stärke des Schubs aus. Gibt `bad_argument` bei ungültigem Zustand oder ungültiger Höhe zurück, `out_of_region` an einer Regionsgrenze, `not_found`, wenn ein benachbarter Chunk nicht geladen ist oder gerade entladen wird, und `wrong_phase` im Aufruf eines Providers oder bei einer Berechtigungsprüfung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 497 | 1.119 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_fluid_current(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Mitte und die vier Nachbarn müssen in geladenen Chunks dieser Region liegen. |
| `state` | `u32` | Die Zustands-ID für die Mitte. |

Ergebnis: [`layout:Vec3`](types.md#vec3). Ein Einheitsvektor oder null bei einem trockenen Block oder ruhender Flüssigkeit.

## block_poi

Der Ort von Interesse dieses Blockzustands. Der Aufruf ist wie `block_info` verfügbar und liest keinen Chunk. Er liefert `not_found` bei einem gültigen Zustand ohne solchen Ort, `bad_argument` bei einem ungültigen Zustand und `wrong_phase` während des Ladens oder ohne Registries.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 498 | 1.120 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_poi(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `state` | `u32` | Die Laufzeit-ID des Blockzustands. |

Ergebnis: `bytes`. Ein unbenanntes NBT-Compound mit `type` (Zeichenkette mit Namensraum), `max_tickets` (Int, Kapazität des Typs) und `valid_range` (Int, wie nah ein Mob dem Ort in Blöcken kommen muss). Spätere Versionen können Schlüssel hinzufügen und Typen, die du nicht kennst.

## chunk_structure_starts

Kopiert die indizierten Strukturstarts eines vollständigen Chunks in Speicherreihenfolge. Überspringt Starts ohne Teilbegrenzungen, folgt keinen Verweisen und lädt keine Chunks. Liefert `not_found`, wenn der Chunk nicht mehr vollständig ist, und `budget_exceeded` bei mehr als 65536 Bytes, ohne Teilergebnis.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 516 | 1.141 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_chunk_structure_starts(uint64_t ctx, uint64_t chunk, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | Ein Chunk in dieser Region aus `chunk_at` oder dem aktuellen Ereignis `chunk_load`. |

Ergebnis: `bytes`. Chunk-X und -Z als `i32` in Little Endian, danach Strukturstarts bis zum Ende. Jeder Start und jedes Teil beginnen mit der Länge seiner Nutzdaten als `u32`, ohne das Längenfeld selbst. Ein Start enthält die Länge der UTF-8-ID als `u32`, die Verweiszahl als `i32`, die Anzahl der Teile als `u32`, die ID und die Teile in Speicherreihenfolge. Jedes Teil enthält die Länge der UTF-8-Typkennung als `u32`, eine `BlockBox` einschließlich der Ränder und die Typkennung, die bei unbekanntem Typ leer ist. Überspringe alle verbleibenden Bytes am Ende eines Datensatzes.

## block_conditions

Liest einen vollständig geladenen Chunk, ohne Gelände zu laden oder zu erzeugen. Gibt außerhalb der Bauhöhe `bad_argument` zurück, bei fehlendem Block, Biom oder Klima `not_found`, außerhalb der aufrufenden Region `out_of_region` und bei einer für den Serveraufruf sichtbaren, noch ausstehenden Blockänderung `conflict`. Eine Berechtigungsprüfung oder ein `mob_ai`-Aufruf erhält `wrong_phase`. Ohne Zugriff auf die Welten gilt `unsupported`. Ein ungültiges Welthandle ergibt `stale_handle`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 522 | 1.144 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_conditions(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die abzufragende Welt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Blockposition in dieser Welt. |

Ergebnis: [`layout:BlockConditions`](types.md#blockconditions). Die Bedingungen an diesem Block.

## block_traits

Was `block_info` über einen Blockzustand nicht sagt: seine Geräusche, was seine Seiten sonst noch tragen und was der Block von einem Kolben verlangt. Liest keine Welt. Die Geräusche stammen aus den beim Serverstart geladenen Datenpaketen. Gibt `bad_argument` für eine Zahl zurück, die kein Zustand ist, und `wrong_phase` in denselben Fällen wie `block_info` sowie bevor die Datenpakete gelesen sind. Die Tragfähigkeit einer Seite beschreibt nur ihre Form. Platzierungsregeln wie `unstable_bottom_center` gelten weiterhin.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 604 | 1.176 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_traits(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `state` | `u32` | Die Laufzeit-ID des Blockzustands. |

Ergebnis: `bytes`. Ein unbenanntes NBT-Compound. `push` ist das, was der Block von einem Kolben verlangt: `push_pull`, `push`, `popped`, `immoveable` oder `ignore_entity`. `BlockInfo.push` ist das, was ein Kolben dann tut. `occludes` (Byte) ist 1, wenn er die Seiten benachbarter Blöcke verdecken kann. `center` und `rigid` (Int) haben ein Bit für jede Seite, die eine Laterne oder eine Schiene trägt, nummeriert wie in `BlockInfo.sturdy`. `sounds` ist sein Geräuschsatz, geschrieben wie in einem Datenpaket. `sound_set` ist der Schlüssel dieses Satzes und fehlt beim stummen Satz des Spiels. Spätere Versionen können Schlüssel ergänzen und Reaktionen, die du nicht kennst.

## block_shape_at

Die Quader der Form eines Zustands, wie sie an einer Position sind, ohne Bezug auf eine Entität. Blumen und Bambus stehen außerhalb der Mitte, eine Shulkerkiste ist so weit offen wie die dort, und ein bewegter Kolben ist dort, wo ihn seine Blockentität hat. Jeder Zustand lässt sich ausprobieren, egal was dort steht. Lädt nie einen Chunk. Gibt `bad_argument` für einen Zustand, eine Art oder eine Höhe zurück, die es nicht gibt, `not_found`, wenn der Chunk nicht vollständig ist oder gerade entladen wird, `out_of_region` außerhalb der aufrufenden Region und `wrong_phase` in einer Berechtigungsprüfung oder einem `mob_ai`-Aufruf.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 605 | 1.176 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_shape_at(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Position in dieser Welt. |
| `state` | `u32` | Die Laufzeit-ID des Blockzustands, etwa die von `block_get`. |
| `kind` | [`enum:BlockShapeKind`](types.md#blockshapekind) | Die gewünschte Form. |

Ergebnis: `bytes`. Quader wie bei `block_shape`, in Blöcken ab der kleinsten Ecke des Blocks. Nichts bei einer leeren Form.

## block_ray

Was eine Linie vom Block an einer Position trifft, wohin sie sonst auch geht. Blöcke dazwischen halten sie nicht auf. Trifft sie den Block und seine Flüssigkeit, kommen beide zurück, der nähere Treffer zuerst und bei gleichem Abstand der Block. Lädt nie einen Chunk. Gibt `bad_argument` für einen Punkt oder eine Höhe außerhalb der Welt zurück, `conflict`, wenn dort noch eine Blockänderung dieses Serveraufrufs aussteht, und sonst dasselbe wie `block_shape_at`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 606 | 1.176 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_ray(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Der eine Block, der geprüft wird. |
| `from` | [`layout:Vec3`](types.md#vec3) | Wo die Linie beginnt. |
| `to` | [`layout:Vec3`](types.md#vec3) | Wo sie endet. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Welche Form des Blocks zählt. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Welche Flüssigkeiten zählen. |

Ergebnis: [`layouts:LiveRayHit`](types.md#liverayhit). Ein `LiveRayHit` je Treffer. Trifft die Linie nichts oder hat sie keine Länge, ist die Liste leer.

## block_signals

Die Redstone-Signale an einer Position. Wohin Staub zeigt, hängt von den Blöcken um ihn ab. Deshalb muss jeder Chunk im Umkreis von 3 Blöcken vollständig sein, darf nicht gerade entladen werden und muss bei einem Regionsaufruf zur Region gehören. Sonst kommt `not_found` oder `out_of_region` zurück, nie eine Vermutung. Ausstehende Änderungen desselben Aufrufs zählen noch nicht. Gibt `conflict` zurück, wenn `block_rules` eines Plugins die Stärke dieses Blocks oder eines bis zu 2 Blöcke entfernten bestimmt, `unsupported` bei einem Block, dessen Signal der Server nicht kennt, `bad_argument` bei einer Höhe außerhalb der Welt und `wrong_phase` in einer Berechtigungsprüfung oder einem `mob_ai`-Aufruf.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 607 | 1.176 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_signals(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Position in dieser Welt. |

Ergebnis: [`layout:BlockSignals`](types.md#blocksignals). Die Signale auf seinen sechs Seiten.

## block_check

Ob ein Blockzustand an einer Position bestehen könnte und ob dort jemand in ihm ersticken würde. Setzt nichts. Jeder Chunk im Umkreis von 1 Block muss vollständig sein und bei einem Regionsaufruf zur Region gehören. Ausstehende Änderungen desselben Aufrufs zählen noch nicht. Gibt `unsupported` bei einem Block zurück, dessen Regel der Server nicht kennt, und sonst dasselbe wie `block_shape_at`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 608 | 1.176 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_check(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Position in dieser Welt. |
| `state` | `u32` | Die Laufzeit-ID des Blockzustands, der ausprobiert wird. |

Ergebnis: `u32`. Bits von `BlockCheck`.

## block_look

Biom, Licht, Redstone-Signale und Klima eines Blocks und ob ein Zustand dort Bestand hätte. Es gilt der Stand der Welt während des Aufrufs. Änderungen des Aufrufs an Blöcken sind also nicht enthalten. Liefert dasselbe wie `block_get`, wenn der Block nicht lesbar ist, auch oberhalb und unterhalb der Welt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1582 | 1.900 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Position in dieser Region. |
| `state` | `u32` | Der Zustand, für den `stands` gilt. |

Ergebnis: [`layout:BlockLook`](types.md#blocklook). Seine Eigenschaften.

## block_act

Macht etwas mit einem Block, wie das Spiel es tut, am Ende des aufrufenden Schritts und in der Reihenfolge der vom Aufruf gesetzten Blöcke. Liefert dasselbe wie `block_set` und `bad_argument` für alles, was hier nicht steht. Ohne `console` liefert `data` `denied` für dieselben Blöcke wie `block_entity_nbt_merge`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1583 | 1.900 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_act(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* act_ptr, size_t act_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Position in dieser Region. |
| `act` | `bytes` | Ein NBT-Compound, dessen `act` sagt, was geschieht. `break` zerbricht den Block mit dem Gegenstand `tool`, der entfallen kann, und lässt die enthaltene Flüssigkeit zurück: mit den Drops für das Werkzeug, wenn `drop` 1 ist, mit Partikeln und Geräusch, wenn `effect` es ist, und mit Erfahrung, wenn `experience` es ist. `drops` und `contents`, die entfallen können, sind Listen von Gegenständen, die anstelle der Drops und des Inhalts fallen, für ein Plugin, das seine eigenen Handler schon darüber informiert hat. `drop_data` und `contents_data` enthalten, was jeder davon bekommt, wie `drop_data` von `block_break`. Ist der Block beim Zerbrechen ein anderer oder enthält er etwas anderes, werden alle vier ignoriert. `meal` benutzt Knochenmehl an der Seite `face`: 0 unten, 1 oben, 2 Norden, 3 Süden, 4 Westen, 5 Osten. `tick`, `random_tick` und `fluid_tick` geben ihm den jeweiligen Tick. `data` gibt seiner Blockentität alle Daten aus `data` anstelle der vorhandenen. `event` zeigt dort das Weltereignis `event` mit `data` oder mit dem Lied der Schallplatte `record`. `biome` gibt ihm das Biom mit dem Registereintrag `biome`. `work` lässt ihn tun, wofür er da ist, je nach `what`: `ring` läutet eine Glocke an der Seite `face`, `play` und `stop` starten und stoppen die Platte in einem Plattenspieler, `eject` wirft sie aus, `bloom` lässt einen Sculk-Katalysator `charge` Sculk, höchstens 32000, von der Stelle `at` aus verbreiten, einem Int-Array aus x, y und z, `shriek` lässt einen Sculk-Kreischer den Spieler `by` warnen, und `wobble` lässt einen verzierten Krug wackeln, als käme etwas hinein, oder mit `face` 1, als käme nichts hinein. `by` ist das Handle einer Entität und kann bei einer Glocke entfallen. `lid` hält den Deckel einer Truhe, eines Fasses oder einer Shulkerkiste bei `open` 1 offen, als hätte ein weiterer Spieler sie geöffnet, und lässt ihn bei 0 los. `neighbor` meldet ihm, dass sich der Nachbarblock mit dem früheren Zustand `state` geändert hat. `place` lässt ihn tun, was er tut, wenn er den Zustand `state` ersetzt. `placed` lässt ihn tun, was er nach dem Setzen aus dem Gegenstand `item` tut, der entfallen kann: die andere Hälfte eines Betts oder einer Tür setzen oder einen Verstärker seinen Eingang prüfen lassen. |

Gibt bei Erfolg 0 zurück.

## block_drops

Was ein Block beim Abbau fallen ließe, ohne ihn abzubauen. Zufälliges wird jedes Mal neu ausgelost. Liefert dasselbe wie `block_get`, wenn der Block nicht lesbar ist, `budget_exceeded`, wenn es nicht hineinpasst, und `bad_argument` für einen ungültigen Zustand.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1584 | 1.900 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_drops(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, const uint8_t* how_ptr, size_t how_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Position in dieser Region. |
| `state` | `u32` | Der Zustand des Blocks. |
| `how` | `bytes` | Ein NBT-Compound: `tool`, der dabei benutzte Gegenstand, `entity`, das Handle dessen, der abbaut, `data`, die Daten der Blockentität, und `contents`, 1, um auch den Inhalt zu erfahren. Jedes kann entfallen. Als Daten gelten dann die dort vorhandenen, wenn der Block dort steht. |

Ergebnis: `bytes`. Ein NBT-Compound, dessen `items` die Gegenstände sind. Auf Wunsch sind `contents` die Gegenstände, die ein Behälter dort beim Zerbrechen verstreuen würde, in der Reihenfolge und den Teilen, in denen sie fallen. Es fehlt bei jedem anderen Block, bei noch nicht ausgewürfelter Beute und wenn ein an einen Spieler gebundener Gegenstand darin ist.

## block_outline

Der Umriss eines Blockzustands, wie ihn ein Spieler beim Ansehen sieht. Woran man anstößt, steht in `block_facts`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1590 | 1.900 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_outline(uint64_t ctx, uint32_t state, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `state` | `u32` | Der Zustand. |
| `x` | `i32` | X des Blocks. Es verschiebt manche Pflanzen. |
| `z` | `i32` | Die Z-Koordinate des Blocks. |

Ergebnis: `bytes`. Die unterste und oberste Ecke jedes seiner Quader innerhalb des Blocks, je sechs `f64` in Little-Endian-Reihenfolge.

## block_update

Tut, was das Setzen des dort stehenden Blocks mit `flags` täte, ohne ihn zu setzen, am Ende des aufrufenden Schritts: Die Nachbarn erfahren von der Änderung, Spieler mit diesem Chunk erhalten den Block, und ohne `known_shape` nehmen die Blöcke ringsum ihre Form neu an. Direkt nachdem `block_set` diesen Block gesetzt hat, übernimmt dieser die Flags. Der Block wird also einmal mit allen gesetzt, der ersetzte Block tut aber nicht, was er sonst beim Verschwinden tut. Liefert dasselbe wie `block_set`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1623 | 1.900 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_block_update(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t flags);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Position in dieser Region. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Was getan wird. |

Gibt bei Erfolg 0 zurück.
