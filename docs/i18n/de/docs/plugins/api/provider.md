---
title: Provider-Funktionen
description: Spielsysteme wie Mob-KI, Berechtigungsprüfungen oder Chunk-Speicherung übernehmen oder um eigene Logik erweitern.
---

# Provider-Funktionen

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Spielsysteme erweitern oder ersetzen und den nächsten Provider oder die Vanilla-Implementierung aufrufen.

## provider_claim

Registriert die Übernahme eines Spielsystems für ein bestimmtes Ziel, um es zu erweitern oder zu ersetzen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 99 | 1.0 | global, nur in der Ladephase | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_provider_claim(uint64_t ctx, uint32_t provider, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `provider` | `provider` | Die ID des Providers. |
| `target` | `str` | Das Ziel, etwa `minecraft:overworld` oder `minecraft:zombie`, oder ein leerer Wert für alle Ziele. Ein leeres Ziel für `auth` erfasst nur direkte Offline-Anmeldungen. |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | Erweitern oder ersetzen. |
| `priority` | `i32` | Bei höherer Priorität wird ein Wrapper früher ausgeführt und eine Ersatzimplementierung bevorzugt. |

Ergebnis: [`handle:provider`](README.md#handles). Die Übernahme.

## provider_call_next

Führt für die aktuelle Operation den nächsten Provider der Kette aus. Das kann ein Wrapper eines anderen Plugins, ein Ersatz oder die Vanilla-Implementierung sein. Nur einmal pro Operation zulässig und außerhalb von `mob_ai` und `block_rules` nur, wenn `provider_call_vanilla` noch nicht ausgeführt wurde.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 100 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_provider_call_next(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | Die Übernahme, zu der dieser Aufruf gehört. |
| `input` | `bytes` | Die Eingabe der Operation, wie angegeben oder geändert. |

Ergebnis: `bytes`. Die Ausgabe der Operation.

## provider_call_vanilla

Führt die Vanilla-Implementierung der aktuellen Operation aus und überspringt den Rest der Kette. Nur einmal pro Operation zulässig und außerhalb von `mob_ai` und `block_rules` nur, wenn `provider_call_next` noch nicht ausgeführt wurde.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 101 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_provider_call_vanilla(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | Die Übernahme, zu der dieser Aufruf gehört. |
| `input` | `bytes` | Die Eingabe der Operation. |

Ergebnis: `bytes`. Die Ausgabe der Operation.

## permission_invalidate

Der aktive Berechtigungsanbieter ruft diese Funktion nach Änderungen an Spielern oder Gruppen außerhalb einer Berechtigungsprüfung auf. Nach erfolgreichem Callback verlieren alle bisherigen Entscheidungen über Befehlsberechtigungen ihre Gültigkeit, auch die aus dem laufenden Tick. Online-Spieler erhalten aktualisierte Befehlsbäume.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 136 | 1.0 | global, region, net, server, live | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_permission_invalidate(uint64_t ctx);
```

Gibt bei Erfolg 0 zurück.

## goal_remove

Entfernt anhand des Vanilla-Klassennamens ein Verhaltensziel oder ein Ziel zur Zielauswahl bei allen Mobs eines zielgesteuerten Typs. Das gilt für neue Mobs sofort und für bereits geladene ab dem nächsten Tick. Das Ziel behält seinen Platz, startet aber nicht mehr. Läuft es bereits, endet es beim nächsten vollständigen Ziel-Tick über seine eigene Methode `stop`. Unbekannte Vanilla-Zielnamen führen zu `not_found`. Gültige Namen werden auch akzeptiert, wenn der Typ das Ziel nie oder nur unter bestimmten Bedingungen hinzufügt. So erhält ein Zombie `BreakDoorGoal` nur, wenn er Türen aufbrechen kann. Die Änderung greift auch dann, wenn das Ziel erst später hinzukommt, etwa nach einem Waffenwechsel oder einer Änderung des Schwierigkeitsgrads. Hat dieses oder ein anderes aktives Plugin das Ziel bereits mit derselben Priorität bearbeitet oder verwendet eine der beiden Änderungen -1, lautet das Ergebnis `conflict`. Nach dem Deaktivieren des Plugins erhalten die Mobs das Ziel im nächsten Tick zurück. Für Mobs mit Brain-KI wie Dorfbewohner und für andere Entitäten als Mobs lautet das Ergebnis `unsupported`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 153 | 1.0 | global, nur in der Ladephase | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_goal_remove(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `target` | `str` | Der Mob-Typ, etwa `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | Die Verhaltensziele oder die Ziele für die Zielauswahl. |
| `goal` | `str` | Der Klassenname des Ziels ohne Paket, etwa `RandomStrollGoal`. Das Nahkampfziel des Skeletts heißt `MeleeAttackGoal`. |
| `priority` | `i32` | Die Priorität, mit der der Typ den Eintrag hinzufügt, oder -1 für alle Prioritäten. |

Gibt bei Erfolg 0 zurück.

## goal_move

Ändert anhand des Vanilla-Klassennamens die Priorität eines Verhaltensziels oder eines Ziels zur Zielauswahl. Die Änderung gilt wie bei `goal_remove` für alle Mobs des zielgesteuerten Typs. Der Selektor prüft die Ziele weiterhin in der Reihenfolge, in der der Typ sie hinzufügt. Auch wenn zwei Ziele nun dieselbe Priorität haben, bleibt ihre Reihenfolge erhalten. Wie in Vanilla kann ein Ziel nur dann die Steuerung von einem laufenden Ziel übernehmen, wenn dessen Prioritätszahl größer ist. Gleichrangige Ziele verdrängen einander also nicht. Für Namen, Konflikte und das Deaktivieren des Plugins gilt dasselbe wie bei `goal_remove`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 154 | 1.0 | global, nur in der Ladephase | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_goal_move(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority, int32_t to);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `target` | `str` | Der Mob-Typ, etwa `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | Die Verhaltensziele oder die Ziele für die Zielauswahl. |
| `goal` | `str` | Der Klassenname des Ziels ohne Paket, etwa `RandomStrollGoal`. |
| `priority` | `i32` | Die Priorität, mit der der Typ den Eintrag hinzufügt, oder -1 für alle Prioritäten. |
| `to` | `i32` | Seine neue Priorität, 0 oder mehr. |

Gibt bei Erfolg 0 zurück.

## goal_add

Hängt ein eigenes Plugin-Ziel an die Verhaltensziele oder die Ziele zur Zielauswahl eines zielgesteuerten Mob-Typs an. Die Änderung gilt wie bei `goal_remove` für alle Mobs dieses Typs. Der Selektor führt das Ziel über die in `mob_ai` definierte Operation `goal` aus und verwendet das zurückgegebene Handle als Aufrufziel. Das Plugin muss `mob_ai` dafür nicht übernehmen. Ziele mehrerer Plugins folgen der Ladereihenfolge. Mobs mit Plugin-Zielen werden ausschließlich im Serverthread aktualisiert. Bei vielen solchen Mobs steigt dadurch die Tickdauer. Das Entfernen oder Verschieben von Zielen hat diesen Effekt nicht. Beim Deaktivieren des Plugins entfällt das Ziel im nächsten Tick ohne Aufruf von `stop`. War es aktiv, verwirft der Mob seinen Pfad und sein Angriffsziel, soweit das Ziel diese steuerte. Für Mobs mit Brain-KI wie Dorfbewohner und für andere Entitäten als Mobs lautet das Ergebnis `unsupported`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 155 | 1.0 | global, nur in der Ladephase | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_goal_add(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, int32_t priority, uint32_t flags, uint32_t every_tick, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `target` | `str` | Der Mob-Typ, etwa `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | Die Verhaltensziele oder die Ziele für die Zielauswahl. |
| `priority` | `i32` | Die Priorität ab 0. Ziele mit kleinerer Zahl kommen zuerst und übernehmen die Steuerung von laufenden Zielen mit größerer Zahl. |
| `flags` | `u32` | Die beanspruchten Steuerfunktionen sind 1 für Bewegung, 2 für Blickrichtung, 4 für Springen und 8 für Zielauswahl. Andere Bits führen zu `bad_argument`. |
| `every_tick` | `bool` | Ob das Ziel in jedem Tick aktualisiert wird (`requiresUpdateEveryTick`) oder wie die meisten Vanilla-Ziele nur in jedem zweiten. |

Ergebnis: [`handle:provider`](README.md#handles). Das Ziel, an das die zugehörigen `goal`-Aufrufe gerichtet sind.

## path_malus_set

Setzt wie `setPathfindingMalus` in Vanilla den Malus eines Mob-Typs für einen Pfadtyp. Er gilt für neue Mobs sofort und für bereits geladene ab dem nächsten Tick. Er hat Vorrang vor dem Standardwert des Typs und späteren Änderungen durch Verhaltensziele oder Navigation, etwa am Wassermalus eines Wolfs, der seinem Besitzer folgt. Bei -1 meidet der Mob Blöcke dieses Typs, bei 0 entstehen keine Zusatzkosten. Positive Werte erhöhen die Kosten jedes Schritts auf einen solchen Block um den angegebenen Wert. Wie in Vanilla beginnt die Bewertung einer möglichen Standposition mit `blocked`. Jeder Typ im Kollisionsquader des Mobs wird übernommen, wenn sein Malus mindestens so hoch ist wie der bisherige. Bei einem Malus für `blocked` über 0 bleiben günstigere Positionen daher `blocked`. Vorhandene Pfade bleiben bis zur nächsten Suche erhalten. Da die Pfadsuche das Plugin nie aufruft, läuft sie weiterhin auf Worker-Threads. Ein zweiter Malus für dieselbe Kombination aus Mob- und Pfadtyp durch dieses oder ein anderes aktives Plugin führt zu `conflict`. Nach dem Deaktivieren gelten ab dem nächsten Tick wieder die ursprünglichen Mali des Mob-Typs. Für andere Entitäten als Mobs sowie für Schaufensterpuppen und Enderdrachen ohne Pfadnavigation lautet das Ergebnis `unsupported`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 158 | 1.0 | global, nur in der Ladephase | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_path_malus_set(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t path_type, float malus);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `target` | `str` | Der Mob-Typ, etwa `minecraft:zombie`. |
| `path_type` | [`enum:PathType`](types.md#pathtype) | Der Pfadtyp. |
| `malus` | `f32` | Der Malus als endlicher Wert von mindestens -1. |

Gibt bei Erfolg 0 zurück.

## path_block_type_set

Legt für einen Blockzustand, auch für benutzerdefinierte Blöcke, ab dem nächsten Tick den Pfadtyp für alle Mobs fest. Er ersetzt den vom Block und den `pathfinding`-Block-Tags der Welt vorgegebenen Typ. Vorhandene Pfade bleiben bis zur nächsten Suche erhalten. Nachbarblöcke leiten ihren Typ wie in Vanilla davon ab. So erhalten offene Blöcke neben einem Zustand mit `damaging` den Typ `damaging_in_neighbor`. Zulässig sind nur Typen, die ein Block selbst haben kann, also `blocked`, `open`, `drop_down`, `powder_snow`, `fence`, `lava`, `water`, `rail`, `fire`, `damaging`, `door_open`, `door_wood_closed`, `door_iron_closed`, `leaves`, `sticky`, `avoid_in_air` und `damage_cautious`. Andere Typen oder nicht vorhandene Blockzustände führen zu `bad_argument`. Hat dieses oder ein anderes aktives Plugin dem Zustand bereits einen Typ zugewiesen, lautet das Ergebnis `conflict`. Nach dem Deaktivieren des Plugins gelten ab dem nächsten Tick wieder die ursprünglichen Typen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 159 | 1.0 | global, nur in der Ladephase | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_path_block_type_set(uint64_t ctx, uint32_t state, uint32_t path_type);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `state` | `u32` | Die von `block_states_register` zurückgegebene Laufzeit-ID des Blockzustands. |
| `path_type` | [`enum:PathType`](types.md#pathtype) | Der Pfadtyp. |

Gibt bei Erfolg 0 zurück.

## provider_claim_ops

Beschränkt eine unterstützte Übernahme auf die angegebenen Operationen. Für alle übrigen läuft der Rest der Kette. Bei der Chunk-Generierung ist standardmäßig nur `stage` enthalten. Nimm `stage` mit auf, wenn du `init` auswählst, und `init`, wenn du `shutdown` auswählst. Spawnpunkt und Struktursuche werden separat über die Phasenmaske gewählt. Andere unterstützte Übernahmen umfassen standardmäßig alle Operationen. Ein nicht unterstützter Provider liefert `unsupported`, eine fremde Übernahme `stale_handle`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 161 | 1.0 | global, nur in der Ladephase | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_provider_claim_ops(uint64_t ctx, uint64_t provider, uint32_t ops);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | Die Übernahme. |
| `ops` | `u32` | Die abgedeckten Operationen, jeweils als `1 << op`. Null oder ein Bit für eine beim Provider nicht vorhandene Operation liefert `bad_argument`. |

Gibt bei Erfolg 0 zurück.

## storage_claim

Bietet für ein benanntes Ziel einen Speicher mit ausgehandeltem Format an. Der Host lehnt leere Ziele sowie die reservierten Ziele `anvil` und `memory` ab. Mit einer älteren `chunk_storage`-Übernahme lässt sich keine Welt mit fester Speicherbindung öffnen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 169 | 1.0 | global, nur in der Ladephase | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_storage_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t format, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `target` | `str` | Der Name, den eine Welt ausdrücklich auswählen kann. |
| `format` | `u32` | Die für die Bindung verwendete Version des Speicherformats. Sie darf nicht null sein. |

Ergebnis: [`handle:provider`](README.md#handles). Die beim Öffnen einer Speicherinstanz verwendete Provider-Übernahme.

## storage_file_read

Liest eine reguläre Datei im aktuellen Speicher. Fehlt die Datei, lautet das Ergebnis not_found.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 180 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_storage_file_read(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `store` | `u64` | Das beim Öffnen erhaltene aktive Speicher-Handle. |
| `name` | `str` | Ein relativer Dateiname. |

Ergebnis: `bytes`. Der Inhalt der Datei.

## storage_file_replace

Ersetzt eine reguläre Datei im aktuellen Speicher atomar.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 181 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_storage_file_replace(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `store` | `u64` | Das beim Öffnen erhaltene aktive Speicher-Handle. |
| `name` | `str` | Ein relativer Dateiname. |
| `data` | `bytes` | Der Ersatzinhalt. |

Gibt bei Erfolg 0 zurück.

## storage_file_rename

Verschiebt eine reguläre Datei innerhalb des aktuellen Speichers atomar.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 182 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_storage_file_rename(uint64_t ctx, uint64_t store, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `store` | `u64` | Das beim Öffnen erhaltene aktive Speicher-Handle. |
| `from` | `str` | Der Quellname. |
| `to` | `str` | Der Zielname. |

Gibt bei Erfolg 0 zurück.

## storage_file_remove

Entfernt eine reguläre Datei aus dem aktuellen Speicher.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 183 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_storage_file_remove(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `store` | `u64` | Das beim Öffnen erhaltene aktive Speicher-Handle. |
| `name` | `str` | Ein relativer Dateiname. |

Gibt bei Erfolg 0 zurück.

## storage_file_sync

Sichert Änderungen an einer Datei oder einem Verzeichnis dauerhaft auf dem Datenträger.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 184 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_storage_file_sync(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `store` | `u64` | Das beim Öffnen erhaltene aktive Speicher-Handle. |
| `name` | `str` | Ein relativer Dateiname oder ein leerer Wert zum Synchronisieren des Speicherverzeichnisses. |

Gibt bei Erfolg 0 zurück.

## storage_file_read_at

Liest bis zu `len` Bytes ab `offset` aus einer regulären Datei im Speicher. Fehlt die Datei, lautet das Ergebnis not_found.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 218 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_storage_file_read_at(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t offset, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `store` | `u64` | Das beim Öffnen erhaltene aktive Speicher-Handle. |
| `name` | `str` | Ein relativer Dateiname. |
| `offset` | `u64` | Das erste zu lesende Byte. |
| `len` | `u32` | Die maximale Anzahl an zu lesenden Bytes, bis 16 MiB. |

Ergebnis: `bytes`. Die gelesenen Bytes. Am Dateiende oder dahinter ist die Bytefolge leer.

## storage_file_write_at

Schreibt ab `offset`, ohne die Datei zu kürzen. Legt fehlende Dateien an und füllt Lücken mit Nullen. Der Schreibvorgang ist weder atomar noch synchronisiert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 219 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_storage_file_write_at(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t offset, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `store` | `u64` | Das beim Öffnen erhaltene aktive Speicher-Handle. |
| `name` | `str` | Ein relativer Dateiname. |
| `offset` | `u64` | Das erste zu schreibende Byte. |
| `data` | `bytes` | Die zu schreibenden Bytes, höchstens 16 MiB. |

Gibt bei Erfolg 0 zurück.

## storage_file_size

Gibt die Größe einer regulären Datei im Speicher zurück. Fehlt die Datei, lautet das Ergebnis not_found.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 220 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_storage_file_size(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `store` | `u64` | Das beim Öffnen erhaltene aktive Speicher-Handle. |
| `name` | `str` | Ein relativer Dateiname. |

Ergebnis: `u64`. Die Größe in Bytes.

## brain_sensor_edit

Entfernt einen benannten nativen Sensor eines Brain-gesteuerten Mob-Typs oder verschiebt ihn in der Sensorliste. Änderungen gelten in der Reihenfolge der Registrierung. Fehlt der Eintrag oder liegt die Zielposition außerhalb des gültigen Bereichs, bleibt das Brain unverändert. Goal-gesteuerte Typen werden nicht unterstützt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 228 | 1.5 | global, nur in der Ladephase | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_brain_sensor_edit(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, const uint8_t* sensor_ptr, size_t sensor_len, int32_t order);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `target` | `str` | Der Mob-Typ, etwa `minecraft:villager`. |
| `sensor` | `str` | Der native Name des Sensors, etwa `nearest_living_entities`. |
| `order` | `i32` | Zielindex in der Sensorliste, ab null gezählt, oder -1 zum Entfernen. |

Gibt bei Erfolg 0 zurück.

## brain_behavior_edit

Entfernt ein benanntes natives Verhalten aus einer Aktivität eines Brain-gesteuerten Mob-Typs oder verschiebt es innerhalb dieser Aktivität. Änderungen gelten in der Reihenfolge der Registrierung. Fehlt der Eintrag oder liegt die Zielposition außerhalb des gültigen Bereichs, bleibt das Brain unverändert. Goal-gesteuerte Typen werden nicht unterstützt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 229 | 1.5 | global, nur in der Ladephase | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_brain_behavior_edit(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, const uint8_t* activity_ptr, size_t activity_len, const uint8_t* behavior_ptr, size_t behavior_len, uint32_t occurrence, int32_t order);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `target` | `str` | Der Mob-Typ, etwa `minecraft:villager`. |
| `activity` | `str` | Der native Name der Aktivität, etwa `core`. |
| `behavior` | `str` | Der native Name des Verhaltens, etwa `move_to_target`. |
| `occurrence` | `u32` | Welches Vorkommen des Namens in dieser Aktivität gemeint ist, ab null gezählt. |
| `order` | `i32` | Zielindex innerhalb der Aktivität, ab null gezählt, oder -1 zum Entfernen. |

Gibt bei Erfolg 0 zurück.

## storage_current_handle

Gibt das aktive Speicher-Handle dieses Aufrufs zurück. Es entspricht dem an `open` übergebenen Handle. Der Provider muss es daher nicht zwischen Aufrufen aufbewahren.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 248 | 1.7 | storage | `dynamic_worlds` | `dynamic_worlds` | versionsunabhängig |

```c
int32_t calcite_v1_storage_current_handle(uint64_t ctx, uint64_t* out);
```

Ergebnis: `u64`. Das aktive Speicher-Handle.
