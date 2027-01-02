---
title: Provider
description: Alle Spielsysteme, die ein Plugin ersetzen kann, etwa Weltgenerierung, Kampf und Beute, mit den jeweiligen Aufrufen.
---

# Provider

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Mit `provider_claim` übernimmt ein Plugin einen Provider für ein bestimmtes Ziel oder für alle Ziele, um ihn zu erweitern oder zu ersetzen. Der Host ruft `calcite_v1_on_call` mit `CallKind.provider` und dem Handle der Übernahme auf. Die Eingabe beginnt mit der Operations-ID als `u32` in Little-Endian-Reihenfolge. Das Plugin setzt die Ausgabe mit `invocation_output`. Eine Erweiterung ruft `provider_call_next` auf, ein Ersatz kann `provider_call_vanilla` aufrufen. Ersetzen zwei Plugins dasselbe Ziel eines exklusiven Providers, gewinnt die höhere Priorität, sofern `plugins/overrides.toml` nichts anderes festlegt. Der Konflikt wird protokolliert und den Operatoren im Chat gemeldet.

## worldgen

Generiert Chunks einer Dimension vollständig oder phasenweise auf Chunk-Arbeitsthreads. Ersetzt du eine einzelne Phase, übernimmt Vanilla die übrigen.

| ID | Seit | Gültigkeitsbereich | Merkmal | Exklusiv |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | worldgen | `worldgen` | ja |

| Operation | ID | Funktion | Eingabe | Ausgabe |
| --- | --- | --- | --- | --- |
| `stage` | 0 | Führt eine `WorldgenStage` für einen Chunk aus. | Die Operations-ID. Lies den Chunk mit `worldgen_stage` und seine Abschnitte mit `worldgen_section_read`. | Gib für `structure_starts` mit `invocation_output` eine NBT-Liste der Compounds für Strukturstartpunkte im Speicherformat zurück. Ein ungültiger Startpunkt macht das gesamte Ergebnis ungültig. Gib für `complete` 16 Biom-IDs (u32, Little Endian, X läuft vor Z) für ausgelassene Luftabschnitte zurück. Geschriebene Abschnitte haben 64 eigene IDs (X, dann Z, dann Y), je eine pro Würfel von 4 × 4 × 4 Blöcken. Die übrigen Phasen liefern keine Ausgabe. Schreibe Abschnitte, Höhenkarten, Entitäten und Blockentitäten mit den Funktionen zur Weltgenerierung. |
| `spawn_position` | 1 | Legt den Spawnpunkt der Welt fest. | Die Operations-ID, dann das Handle der Welt als `u64` in Little-Endian-Reihenfolge. | Eine `BlockPos`. |
| `locate_structure` | 2 | Findet die nächste Struktur für `/locate`. | Die Operations-ID, dann ein NBT-Compound: `structure`, die angefragte ID oder das `#`-Tag, `structures`, eine Liste der IDs, für die es steht, und `from` als Int-Array aus X, Y und Z. | Eine `BlockPos` oder keine Ausgabe, wenn keine Struktur in Reichweite ist. |
| `init` | 3 | Aktiviere die Operation mit `provider_claim_ops`. Sie läuft, wenn eine Plugin-Kopie auf einem Arbeitsthread für die Weltgenerierung die Übernahme erstmals nutzt. Bei aktivierter Operation folgen in den Eingabedaten jeder Phase die Cache-Bytes direkt auf die Operations-ID. | Die Operations-ID, dann der unveränderte Welt-Seed als `i64`, die niedrigste Y-Koordinate und die Höhe jeweils als `i32`, alles in Little-Endian-Reihenfolge. Danach folgt die Welt-ID in UTF-8. | Bis zu 64 KiB unveränderliche Cache-Daten über `invocation_output`. |
| `shutdown` | 4 | Aktiviere diese Operation zusammen mit `init`. Sie läuft, wenn eine erfolgreich initialisierte Plugin-Kopie auf einem Arbeitsthread für die Weltgenerierung aus dem Betrieb genommen wird, sofern der Provider noch aktiv ist. | Die Operations-ID, gefolgt von den Cache-Bytes. | Nichts. |
| `locate_biome` | 5 | Findet das nächste der Biome für `/locate biome`. | Die Operations-ID, dann ein NBT-Compound: `biomes` als Liste von IDs und `from` als Int-Array aus X, Y und Z. | Eine `BlockPos` oder keine Ausgabe, wenn keines in Reichweite ist. |
| `base_height` | 6 | Gibt die Höhe des Geländes dieses Generators in einer beliebigen Spalte an, an die Vanilla seine Strukturen anpasst. Läuft auf Chunk-Arbeitsthreads und darf nur vom Seed, von den Einstellungen und von der Position abhängen. | Die Operations-ID, dann das Handle der Welt als `u64`, X und Z des Blocks als `i32` und die `Heightmap` als `u32`, alles in Little-Endian-Reihenfolge, danach die Cache-Bytes bei einer Übernahme mit `init`. | Die Y-Koordinate über dem höchsten Block, der zählt, als `i32` in Little-Endian-Reihenfolge. |

## chunk_storage

Die ältere ABI für vollständige Chunks. Sie kann keine Welt mit fest zugeordnetem Speicherformat öffnen. Mit `storage_claim` kannst du ein Format zur Aushandlung anbieten.

| ID | Seit | Gültigkeitsbereich | Merkmal | Exklusiv |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | worldgen | `dynamic_worlds` | ja |

| Operation | ID | Funktion | Eingabe | Ausgabe |
| --- | --- | --- | --- | --- |
| `load` | 0 | Lädt einen Chunk. | Die Operations-ID, dann die X- und Z-Koordinate des Chunks jeweils als `i32` in Little-Endian-Reihenfolge. | Die NBT-Daten des Chunks im Anvil-Speicherformat oder nichts, wenn er nicht existiert. |
| `save` | 1 | Speichert einen Chunk. | Die Operations-ID, die X- und Z-Koordinate des Chunks jeweils als `i32` in Little-Endian-Reihenfolge, dann die NBT-Daten des Chunks. | Nichts. |
| `flush` | 2 | Sichert alle bisherigen Schreibvorgänge dauerhaft, bevor der Server das Speichern der Welt als abgeschlossen meldet. | Die Operations-ID. | Nichts. |

## mob_ai

Die KI eines Mobtyps läuft in zwei Phasen, damit Regionen mit vielen Mobs die erste Phase parallel ausführen können (CAL-1561). Übernimmst du die KI eines Mobtyps als Ersatz, laufen `sense` und `act` anstelle der KI-Ziele oder des Brain-Ticks. Vanilla steuert weiterhin Bewegung und Fahrzeuge. Bei einer Übernahme mit `wrap` umschließt die Erweiterung die KI des Typs. Jede Schicht reicht die Operation mit `provider_call_next` oder `provider_call_vanilla` weiter, wie im Abschnitt „Wraps“ des Provider-Leitfadens beschrieben. Für `*`, Entitäten, die keine Mobs sind, und Mobs ohne unterstützten Scheduler lautet das Ergebnis `unsupported`. Bei Mobs mit Brain kannst du mit `brain_sensor_edit` und `brain_behavior_edit` die nativen Ablaufpläne ändern, ohne den Typ zu übernehmen. Übernehmen mehrere Plugins denselben Typ, entscheidet `[mob_ai]` in `plugins/overrides.toml` über die Auswahl. Die Operation `goal` führt die KI-Ziele aus, die Plugins mit `goal_add` ohne Übernahme zu den vorhandenen Zielen des Typs hinzufügen.

| ID | Seit | Gültigkeitsbereich | Merkmal | Exklusiv |
| --- | --- | --- | --- | --- |
| 2 | 1.0 | region | `providers` | ja |

| Operation | ID | Funktion | Eingabe | Ausgabe |
| --- | --- | --- | --- | --- |
| `sense` | 0 | Liest die Welt, ohne sie zu verändern, bevor sich in diesem Tick eine Entität bewegt. Die Aufrufe erfolgen für alle übernommenen Mobs der Region in Tick-Reihenfolge und können auf mehreren Threads gleichzeitig laufen. `block_get`, `blocks_read` und `world_top_y` lesen die Blockzustände vor der ersten Entitätsbewegung. Ändernde Funktionen liefern `wrong_phase`. Die Funktionen `random_u64` und `random_bytes` verwenden eine von Vanilla unabhängige Zufallsfolge. Ihr Startwert hängt vom Welt-Seed, dem Plugin, dem Mob, der Spielzeit und der Operation ab. | Die Operations-ID, dann der `EntitySnapshot` des Mobs. | Bis zu 4 KiB Zustandsdaten, die der Host speichert und in diesem Tick an `act` übergibt. |
| `act` | 1 | Erteilt dem Mob zu Beginn seines Zugs Anweisungen. Die Aufrufe erfolgen in Entitätsreihenfolge auf dem Tick-Thread. `block_get`, `blocks_read` und `world_top_y` lesen den aktuellen Blockzustand einschließlich aller Änderungen aus früheren Zügen. Anweisungen gelten nur bei erfolgreichem Aufruf. Pro Art zählt jeweils die letzte Anweisung: `mob_navigate` oder `mob_stop`, jeweils der letzte Aufruf von `mob_look_at`, `entity_set_velocity`, `mob_set_target`, `mob_attack`, `entity_damage` und `entity_heal` sowie pro Effekt das letzte `entity_add_effect` oder `entity_remove_effect`. Schaden, Heilung und Effekte werden bei der Rückkehr in der Reihenfolge dieser letzten Aufrufe angewendet. Die übrigen Anweisungen werden ausgeführt, wenn normalerweise die KI-Ziele an der Reihe wären. Stirbt der Mob durch Schaden, entfallen alle weiteren Anweisungen. Sobald kein Plugin den Typ mehr übernimmt oder ein anderes Plugin ihn übernimmt, verlieren die Mobs das vom bisherigen Plugin gesetzte Angriffsziel. Verliehene Effekte bleiben wie bei `/effect give` bestehen. Funktionen, die Spieler verändern oder Nutzdaten senden, liefern `wrong_phase`. Ist `sense` fehlgeschlagen, ausgefallen oder hat mehr als 4 KiB geliefert oder ist der Mob danach gestorben, entfallen in diesem Tick `act` und alle Anweisungen für diesen Mob. | Die Operations-ID, der aktuelle `EntitySnapshot` des Mobs und der von `sense` gelieferte Zustand. | Keine Ausgabe. Steuere den Mob mit `mob_navigate`, `mob_stop`, `mob_look_at` und `entity_set_velocity`. Nutze für den Kampf `mob_set_target` und `mob_attack`. Ändere den Zustand des Mobs mit `entity_damage`, `entity_heal`, `entity_add_effect` und `entity_remove_effect`. |
| `goal` | 2 | Führt ein mit `goal_add` hinzugefügtes KI-Ziel für einen Mob aus, wenn dessen Zielauswahl es während seines Zugs auf dem Tick-Thread anfordert. Als Ziel des Aufrufs dient das Handle des KI-Ziels. `can_use` und `can_continue` erlauben ebenso wie `sense` keine Änderungen. Ändernde Funktionen liefern `wrong_phase`. In `start`, `stop` und `tick` kannst du den Mob mit `mob_navigate`, `mob_stop`, `mob_look_at`, `entity_set_velocity`, `mob_set_target` und `mob_attack` steuern. Bei der Rückkehr wird jeweils die letzte Anweisung jeder Art ausgeführt. Die Funktionen `entity_damage`, `entity_heal`, `entity_add_effect` und `entity_remove_effect` liefern `wrong_phase`. Die Funktionen `block_get`, `blocks_read` und `world_top_y` lesen die aktuellen Blockzustände. Über `entities_in_box` und die Handles anderer Mobs erhältst du deren Zustand vor der ersten Entitätsbewegung dieses Ticks. Bei Absturz, Zeitüberschreitung oder Fehlerrückgabe lautet die Antwort in `can_use` und `can_continue` Nein. In den übrigen Phasen bleibt der Aufruf wirkungslos. Fällt `stop` aus, verliert der Mob seinen Pfad und sein Angriffsziel, sofern das KI-Ziel diese steuert. KI-Ziele deaktivierter Plugins werden bis zur Entfernung im nächsten Tick nicht mehr aufgerufen und gelten als abgelehnt. Ersetzt ein Plugin die KI eines Typs über `mob_ai`, laufen für diesen Typ keinerlei KI-Ziele, auch keine von Plugins. Funktionen, die Spieler verändern oder Nutzdaten senden, liefern `wrong_phase`. | Die Operations-ID, die `GoalPhase` als `u32` in Little-Endian-Reihenfolge und der aktuelle `EntitySnapshot` des Mobs. | In `can_use` und `can_continue` ein Byte: 1 für Ja, jeder andere Wert für Nein. In den übrigen Phasen keine Ausgabe. |

## pathfinding

Pfadsuche und Knotenkosten für Mobs.

| ID | Seit | Gültigkeitsbereich | Merkmal | Exklusiv |
| --- | --- | --- | --- | --- |
| 3 | 1.0 | region | `providers` | nein |

| Operation | ID | Funktion | Eingabe | Ausgabe |
| --- | --- | --- | --- | --- |
| `find_path` | 0 | Ersetzt die Pfadsuche zu einem oder mehreren Zielen. Die Weitergabe an Vanilla liefert eine Markierung. Plugins erhalten dabei keinen Pfad zur Prüfung oder Änderung. Bei dieser Markierung, einem Fehler oder einer ungültigen Antwort führt der Server nach Rückkehr aus der Aufrufkette einmal die Vanilla-Suche ohne benutzerdefinierte Knotenkosten aus. Bei einem gültigen Ersatz entfällt die Suche. | Die Operations-ID, das Handle des Mobs als `u64` in Little-Endian-Reihenfolge und ein oder mehrere aufeinanderfolgende `BlockPos`-Ziele ohne vorangestellte Anzahl. | Geordnete `BlockPos`-Datensätze, eine leere Antwort bei fehlendem Pfad oder ein einzelnes Nullbyte für die Weitergabe an Vanilla. |
| `node_cost` | 1 | Ersetzt bei der Pfadsuche eines übernommenen Mobs zu einem einzelnen Ziel den Vanilla-Malus eines möglichen Knotens. Dies gilt nur, wenn `find_path` die Suche nicht abfängt. | Die Operations-ID, das Handle des Mobs als `u64` in Little-Endian-Reihenfolge, dann eine `BlockPos`. | Knotenkosten als endlicher `f32`-Wert in Little-Endian-Reihenfolge oder ein negativer Wert zum Sperren des Knotens. |

## spawning

Natürliches Spawnen und spezielle Spawner bestimmen, was wann und wo erscheint.

| ID | Seit | Gültigkeitsbereich | Merkmal | Exklusiv |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | `providers` | nein |

| Operation | ID | Funktion | Eingabe | Ausgabe |
| --- | --- | --- | --- | --- |
| `natural` | 0 | Bestimmt, welche Mobs in diesem Tick auf natürliche Weise im Chunk spawnen. Bei `regional` gleich 1 beziehen sich `count` und `limit` auf die Region des Chunks. Das gilt, wenn für die Kategorie über `caps` ein Regionslimit festgelegt wurde und die Welt mehrere Regionen hat. Andernfalls ist der Wert 0 und die Angaben gelten für die gesamte Welt. | Die Operations-ID in Little-Endian-Reihenfolge, dann ein unbenanntes binäres NBT-Compound mit `world` (Long), `chunk` (Int-Array mit X und Z), `category` (String mit Namensraum) und `caps` (`count` und `limit` als Int, `regional` und `local_eligible` als Byte). | Byte `0` für Vanilla oder eine namenlose binäre NBT-Liste mit bis zu 16 Compounds mit `type` (String), `pos` (XYZ-Liste von Double-Werten) und `nbt` (Compound). Eine leere Liste unterdrückt den Versuch. |
| `special` | 1 | Führt einen speziellen Spawner aus. | Die Operations-ID in Little-Endian-Reihenfolge, dann ein unbenanntes binäres NBT-Compound mit `world` (Long), `spawner` (String mit Namensraum) und optional `origin` (XYZ-Liste von Double-Werten). | Byte `0` für Vanilla oder eine namenlose binäre NBT-Liste mit bis zu 16 Compounds mit `type` (String), `pos` (XYZ-Liste von Double-Werten) und `nbt` (Compound). Eine leere Liste unterdrückt den Versuch. |
| `spawner_block` | 2 | Läuft einmal pro fälligem Zyklus eines `minecraft:spawner`-Blocks. Spawner in Loren sind ausgenommen. Ein Ersatz gilt nur für diesen Zyklus. Der Server verwaltet weiterhin Verzögerungen, Obergrenzen für Mobs in der Nähe und Effekte. Bei einem übersprungenen Zyklus gelten die Versuche als fehlgeschlagen. | Die Operations-ID in Little-Endian-Reihenfolge, dann ein unbenanntes binäres NBT-Compound mit `world` (Long), `pos` (XYZ-Int-Array) und `spawn_data` (Compound). | Byte `0` für Vanilla, Byte `1` zum Überspringen oder ein namenloses binäres NBT-Compound vom Typ SpawnData (höchstens 16384 Byte). |
| `trial_spawner` | 3 | Läuft einmal pro fälligem Spawnversuch eines `minecraft:trial_spawner`-Blocks. Ein Ersatz gilt nur für diesen Versuch. Der Server verwaltet weiterhin Effekte, Verzögerungen und die Erfassung der UUIDs. Ein übersprungener Versuch gilt als fehlgeschlagen. | Die Operations-ID in Little-Endian-Reihenfolge, dann ein unbenanntes binäres NBT-Compound mit `world` (Long), `pos` (XYZ-Int-Array), `spawn_data` (Compound) und `ominous` (Byte). | Byte `0` für Vanilla, Byte `1` zum Überspringen oder ein namenloses binäres NBT-Compound vom Typ SpawnData (höchstens 16384 Byte). |
| `caps` | 4 | Legt einmal pro Welt-Tick vor dem Filtern der Chunks die Obergrenzen für natürlich spawnende Mobs der übernommenen Kategorie fest. Bei mehreren Regionen in der Welt ist `regional` gleich 1. Nur dann gilt für jede Region ein eigenes Limit für ihre Mobs dieser Kategorie. Weit voneinander entfernte Spieler haben jeweils eigene Regionen. Das gilt auch für Gebiete, die weit entfernt von allen Spielern weiterhin Ticks erhalten, etwa weil `/forceload` sie geladen hält. Wähle diese Operation ausdrücklich mit `provider_claim_ops` aus. | Die Operations-ID in Little-Endian-Reihenfolge, dann ein unbenanntes binäres NBT-Compound mit `world` (Long), `category` (String mit Namensraum), `count`, `global`, `region` und `local` (Int) sowie `regional` (Byte). | Byte `0` für Vanilla oder ein unbenanntes binäres NBT-Compound mit den optionalen Int-Grenzwerten `global`, `region` und `local` im Bereich 0..1024. Für ausgelassene Grenzen gelten die Vanilla-Werte. |
| `raid_wave` | 5 | Übernimm `minecraft:raid`. Der Aufruf erfolgt einmal pro Welle, nachdem der Spawnblock feststeht und bevor Vanilla die Zusammensetzung auswürfelt. Die Weitergabe an Vanilla liefert die Vanilla-Markierung. Bei Fehlern und ungültigen Antworten gilt das Vanilla-Verhalten. Eine übersprungene Welle zählt mit und behält den normalen Countdown. Der Server prüft den Ersatz vollständig gegen die Obergrenzen der Welle pro Typ, einschließlich der Reiter, die er hinzufügt und aufsitzen lässt. Er verwaltet weiterhin den Zustand des Überfalls, die Anführer und die Wellenzählung. | Die Operations-ID in Little-Endian-Reihenfolge, dann ein unbenanntes binäres NBT-Compound mit `world` (Long), `raid`, `wave` (ab eins gezählt), `difficulty` und `omen` (Int), `bonus` (Byte), `pos` (XYZ-Int-Array) und `limits` (Int-Array in der Reihenfolge Diener, Magier, Plünderer, Hexe, Verwüster, einschließlich Reiter). | Byte `0` für Vanilla, Byte `1` zum Überspringen oder Byte `2` gefolgt von einem oder mehreren Datensätzen zu je neun Byte. Jeder enthält den Typindex des Angreifers in der Reihenfolge der Grenzwerte, dann die X- und Z-Versätze relativ zum Spawnblock als f32 in Little-Endian-Reihenfolge im Bereich [0, 1). Y bleibt auf der Vanilla-Spawnhöhe. |
| `spawner_minecart` | 6 | Registriere `minecraft:spawner_minecart` separat. Der Aufruf erfolgt einmal pro fälligem Zyklus vor dem ersten Versuch. Beim Überspringen bleibt der Zyklus fällig. Ein Ersatz gilt nur für diesen Zyklus. | Die Operations-ID in Little-Endian-Reihenfolge, dann ein namenloses binäres NBT-Compound mit `world` und `cart` (Long-Handles), `pos` (Int-Array mit XYZ des Blocks) und `spawn_data` (Compound). | Byte `0` für Vanilla, Byte `1` zum Überspringen oder ein namenloses binäres NBT-Compound vom Typ SpawnData (höchstens 16384 Byte). |

## combat

Formeln für Schaden, Rüstung, Verzauberungen, Rückstoß, Rundumschläge, Schilde und Unverwundbarkeit. Ziel der Übernahme ist der Typ der betroffenen Entität, einschließlich `minecraft:player`, oder `*` für alle Typen. Eine typspezifische Übernahme ersetzt für diesen Typ die `*`-Übernahme desselben Plugins. Jede Operation durchläuft die Aufrufkette der Entität. Zunächst laufen die Erweiterungen für ihren Typ und für `*` nach absteigender Priorität, bei Gleichstand in Ladereihenfolge. Dann folgt der Ersatz für diese Operation, vorrangig aus den typspezifischen Übernahmen, sonst aus den `*`-Übernahmen. Die Auswahl unter den Plugins regelt `[combat]` in `plugins/overrides.toml`. Übernimmt kein Plugin den Typ ausdrücklich, entscheidet eine feste Zuordnung für diesen Typ unter den `*`-Übernahmen. Zuletzt folgt Vanilla. Jede Schicht darf die Operation einmal weiterreichen, entweder mit `provider_call_next` oder mit `provider_call_vanilla`. Mit `provider_claim_ops` beschränkst du die Übernahme auf bestimmte Operationen. Die Operationen laufen während der Trefferverarbeitung auf dem Tick-Thread und dürfen nur lesen. Ändernde Funktionen liefern `wrong_phase`, die Funktionen `service_call` und `event_fire` liefern `denied`. Lesezugriffe auf Entitäten erfassen die Entitäten der betroffenen Welt und die verbundenen Spieler zu Beginn des Ticks vor der Paketverarbeitung. Bei Treffern während einer Aufgabe zwischen Ticks, etwa eines RCON-Befehls, gilt der Stand zu Beginn der Aufgabe. Lösen Plugin-Änderungen zwischen Ticks außerhalb einer Aufgabe einen Treffer aus, gilt der Stand beim Anwenden der Änderungen. Hat sich der Angreifer oder der direkte Verursacher bereits im Tick bewegt, erhältst du also die frühere Position. Entitäten, die weder Mobs noch Spieler sind, etwa Projektile, werden dabei nicht gefunden. Ist der Angreifer seitdem wieder erschienen, hat er die Dimension gewechselt oder sich neu verbunden, enthält `DamageSource` sein aktuelles Handle. Dieses kennt `entity_snapshot` noch nicht und liefert `stale_handle`. Nach einem Neuladen während des Ticks gilt der Stand bei dessen Abschluss. Blockabfragen liefern wie bei KI-Zielen den aktuellen Zustand beim Treffer. Auch der `EntitySnapshot` der betroffenen Entität und die Felder von `DamageSource` stammen unmittelbar vom Treffer. `random_u64` und `random_bytes` nutzen eine von Vanilla unabhängige Zufallsfolge. Ihr Startwert hängt vom Welt-Seed, dem Plugin, der Operation, der Entität, der Spielzeit und der Anzahl vorangegangener `combat`-Aufrufe zu dieser Spielzeit ab. Vanilla hat seine Zufallswerte bereits ermittelt. Reicht die Kette jede Operation unverändert weiter, entspricht das Ergebnis bei jedem Treffer dem von Vanilla. Bei einem Absturz, einer Zeitüberschreitung, einer Fehlerrückgabe oder einem ungültigen Ergebnis gilt für diesen Treffer die Vanilla-Antwort. Das gilt auch, wenn das erste Plugin der Operation während des Ticks deaktiviert wurde. Scheitert eine spätere Schicht, erhält die aufrufende Schicht statt einer Antwort einen Statuscode. Bei Absturz, ungültigem Ergebnis oder Überschreitung des eigenen Zeitlimits der aufgerufenen Schicht lautet er `service_failed`, bei Zeitüberschreitung der aufrufenden Schicht `budget_exceeded`, bei Deaktivierung des aufgerufenen Plugins während des Ticks `stale_handle`. Andernfalls wird der zurückgegebene Fehler weitergereicht. Deckt eine Übernahme für den Mobtyp `damage`, `invulnerability` oder `knockback` ab, läuft der Tick des Mobs immer auf dem Tick-Thread und nie auf einem Arbeitsthread. Eine `*`-Übernahme dieser Operationen betrifft daher alle Mobs außer jenen, für deren Typ dasselbe Plugin separat ausschließlich andere Operationen übernimmt. Dadurch kann sich die Reihenfolge der Auswirkungen gegenüber Mobs anderer Regionen ändern, etwa bei IDs und Zufallsstartwerten von Beute. Die Pakete können deshalb von einem Lauf ohne Plugin abweichen. Mit einem oder mehreren Arbeitsthreads und bei der Wiedergabe bleiben sie identisch.

| ID | Seit | Gültigkeitsbereich | Merkmal | Exklusiv |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | `providers` | nein |

| Operation | ID | Funktion | Eingabe | Ausgabe |
| --- | --- | --- | --- | --- |
| `damage` | 0 | Berechnet nach dem Rüstungsverschleiß den verbleibenden Schaden unter Berücksichtigung von Rüstung, Resistenz, Verzauberungen und der besonderen Widerstandsfähigkeit von Hexen. Absorption, Lebenspunkte, Kampfprotokoll und Statistiken verwenden das Ergebnis wie in Vanilla. | Die Operations-ID als `u32` in Little-Endian-Reihenfolge, der `EntitySnapshot` des Opfers, die `DamageSource` und ein `DamageIn`. | Der für Absorption und Lebenspunkte verbleibende Schaden als `f32` in Little-Endian-Reihenfolge, mindestens 0. Vanilla wendet die in `DamageIn` genannten Minderungen der Reihe nach an: Rüstung, Resistenz, Schutz und zuletzt die Sonderregel für Hexen. |
| `attack_strength` | 1 | Überschreibt den vorbereiteten Grundschaden des Angreifers, bevor das Opfer Nahkampfschaden erleidet. Der separate Schadensanteil durch Verzauberungen bleibt unverändert. Bei Spielern bestimmt die Operation auch, ob ein Rundumschlag oder ein kritischer Treffer vorliegt. Der Rundumschlag nutzt den ersetzten Grundschaden. Bei Mobs sind beide Flags in der Eingabe null und werden in der Antwort ignoriert. | Die Operations-ID als `u32` in Little-Endian-Reihenfolge, dann ein unbenanntes NBT-Compound mit `attacker` (Entitäts-Handle als Long), `weapon` (Compound des Gegenstandsstapels, bei unbewaffnetem Angriff leer) und `vanilla` (vorbereitete Antwort als Compound). Bei Spielerangriffen kommt das reine Eingabefeld `sprint_knockback` (Byte, 0 oder 1) hinzu. | Ein unbenanntes NBT-Compound mit höchstens 128 Byte und den Feldern `damage` (endlicher, nicht negativer Float), `sweep` und `critical` (Byte, 0 oder 1). |
| `invulnerability` | 2 | Entscheidet vor `damage`, wie sich die Schadensabklingzeit des Opfers auf einen Treffer auswirkt. `excess` setzt `last_hurt` auf den Schaden des Treffers. Dasselbe gilt für `full`. Spawnschutz und andere Formen der Unverwundbarkeit außerhalb der Schadensabklingzeit prüft Vanilla wie gewohnt zuerst. | Die Operations-ID als `u32` in Little-Endian-Reihenfolge, der `EntitySnapshot` des Opfers, die `DamageSource` und ein `CooldownIn`. | Ein `CooldownOut`. Wenn die Schadensart die Abklingzeit nicht umgeht und noch mehr als 10 Ticks verbleiben, liefert Vanilla `ignore` für Schaden bis einschließlich `last_hurt` und sonst `excess`. In allen anderen Fällen gilt `full` mit 20 Ticks. Ungültig sind unbekannte Ergebnisse, `full` mit einer Abklingzeit außerhalb von 0 bis 1200 Ticks und `excess` bei Schaden bis einschließlich `last_hurt`. |
| `knockback` | 3 | Berechnet den Rückstoß eines Treffers oder einer Explosion für ein lebendes Opfer, wann immer Vanilla Rückstoß anwendet, selbst wenn der Widerstand ihn vollständig aufhebt. Bei Explosionen erhält der Client für Spieler und von ihnen gesteuerte Mobs die resultierende Geschwindigkeitsänderung, da er die Bewegung steuert. Bei einem Treffer erhält der Spieler das Ergebnis wie in Vanilla, wenn die Schadensverarbeitung seine Bewegung übermittelt. Vanilla regelt weiterhin die Verlangsamung des Angreifers nach dem Angriff und das Verhalten von Rüstungsständern. Bei Treffern bleiben auch sitzende Enderdrachen, die keinen Rückstoß erleiden, und Schwefelwürfel mit einem Block, die der Zielrichtung folgen, bei ihrem Vanilla-Verhalten. Explosionen stoßen beide zurück und lösen die Abfrage aus, Pfeile auch bei Schwefelwürfeln. Vanilla regelt außerdem unbewegliche Knarze, die sich nie wegstoßen lassen, Spieler, die Explosionen nicht wegstoßen (beim Reiten, Zuschauen oder Fliegen im Kreativmodus), und andere Schubbewegungen außerhalb der Rückstoßmechanik, etwa beim Schmetterangriff eines Streitkolbens auf umstehende Entitäten. | Die Operations-ID als `u32` in Little-Endian-Reihenfolge, der `EntitySnapshot` des Opfers mit Geschwindigkeit und Bodenkontakt vor dem Rückstoß, die `DamageSource` und ein `KnockbackIn`. | Neue Geschwindigkeit des Opfers als `Vec3`. Jede Komponente muss endlich sein und darf dem Betrag nach höchstens 10 betragen. Vanilla berechnet `p` als `strength` multipliziert mit eins minus `resistance`. Bei `hurt`, `attack`, `sweep` und `shield` bleibt die Geschwindigkeit unverändert, wenn `p` höchstens 0 ist. Andernfalls wird die horizontale Geschwindigkeit halbiert und der mit `p` multiplizierte normierte Richtungsvektor abgezogen. Bei Bodenkontakt wird die vertikale Geschwindigkeit halbiert und um `p` erhöht, höchstens auf 0.4. Bei `projectile` wird `p` auf mindestens 0 begrenzt. Hat der mit `p` multiplizierte normierte Richtungsvektor eine horizontale Komponente, wird er zur Geschwindigkeit addiert, zusätzlich 0.1 nach oben. Bei `explosion` wird der mit `p` multiplizierte Richtungsvektor zur Geschwindigkeit addiert, sofern das Ergebnis endlich ist. |
| `shield` | 4 | Wird bei einem Treffer mit positivem Schaden für den getroffenen Spieler aufgerufen, nachdem Nutzungsdauer, Umgehung des Schilds und Durchschuss geprüft wurden und bevor der Schild verschleißt. Verschleiß, Reaktionen des Angreifers, Rückstoß, Abklingzeit und Geräusche folgen der Vanilla-Reihenfolge. Die Deaktivierungsdauer gilt nur, wenn Vanilla den zum Blocken verwendeten Gegenstand deaktivieren kann. | Die Operations-ID als `u32` in Little-Endian-Reihenfolge, dann ein unbenanntes NBT-Compound mit `victim` (Entitäts-Handle als Long), `damage` (Float), `angle` (Double im Bogenmaß), `reductions` (Liste von Compounds für die Schadensminderung einschließlich horizontaler Winkel), `blocked` (Float, von Vanilla geblockter Schaden) und `disable_seconds` (Float, Vanilla-Deaktivierungsdauer der Waffe). | Zwei endliche `f32`-Werte in Little-Endian-Reihenfolge: geblockter Schaden von 0 bis zum eingehenden Schaden und Deaktivierungsdauer von 0 bis 60 Sekunden. Auch die ursprüngliche Vanilla-Deaktivierungsdauer darf unverändert weitergegeben werden. |
| `sweep` | 5 | Läuft für jedes zulässige Nebenziel eines Rundumschlags in der Vanilla-Reihenfolge über die Aufrufkette des angreifenden Spielers. Ziele dürfen ausgelassen, aber weder hinzugefügt noch umsortiert werden. Bei Rüstungsständern zählt nur die Trefferentscheidung. Der Host prüft weiterhin Teamzugehörigkeit, Reichweite, Verzauberungen, Abklingzeit und PvP-Regeln. | In Little-Endian-Reihenfolge: die Operations-ID (`u32`), die Entitäts-Handles von Angreifer und möglichem Ziel (zwei `u64`) und der Vanilla-Schaden des Rundumschlags für dieses Ziel vor Verzauberungen und Skalierung nach Angriffsstärke (`f32`). | In Little-Endian-Reihenfolge: ein `u32` (0 Ziel auslassen, 1 Ziel treffen) und der endliche, nicht negative Grundschaden des Rundumschlags für dieses Ziel als `f32`. Vanilla behält das Ziel bei und gibt den eingegebenen Schaden zurück. |

## physics

Verschiebung bei der Fortbewegung übernommener, servergesteuerter Mobs. Für Schwerkraft, Bewegungswiderstand, Strömung und Projektilflug gibt es hier keine separaten Hooks.

| ID | Seit | Gültigkeitsbereich | Merkmal | Exklusiv |
| --- | --- | --- | --- | --- |
| 6 | 1.0 | region | `providers` | nein |

| Operation | ID | Funktion | Eingabe | Ausgabe |
| --- | --- | --- | --- | --- |
| `move` | 0 | Läuft bei der Eigenbewegung eines übernommenen Mobs vor der Kollisionsprüfung. Vanilla liefert die beabsichtigte Bewegung. Der Host verarbeitet weiterhin Kollisionen und Sturzfolgen. | Die Operations-ID, dann der `EntitySnapshot` der Entität und die beabsichtigte Bewegung als `Vec3`. | Die zu versuchende Verschiebung als `Vec3` mit endlichen Komponenten. Für geänderte Werte gilt ein Maximum von 10 Blöcken pro Achse. |

## block_rules

Verhalten von Vanilla-Blöcken und benutzerdefinierten Blöcken. Gib als Ziel die ID eines einzelnen Blocks an, niemals `*`. Du kannst einen benutzerdefinierten Block bereits vor seiner Registrierung übernehmen. Ist das Ziel nach Abschluss aller Plugin-Registrierungen kein Block, bleibt die Übernahme wirkungslos. Jede Operation durchläuft dort, wo Vanilla den Blockcode ausführen würde, die Aufrufkette des Blocks. Zuerst laufen die Erweiterungen nach absteigender Priorität, bei Gleichstand in Ladereihenfolge. Dann folgt der Ersatz, den `[block_rules]` in `plugins/overrides.toml` unter den Plugins auswählt, zuletzt Vanilla. Maßgeblich sind die zu Beginn des Ticks aktivierten Plugins, bei Aufgaben zwischen Ticks die zu Beginn der Aufgabe aktivierten Plugins. Dieser Server unterstützt alle drei Operationen. Die Vanilla-Antwort führt während des Aufrufs keinen Blockcode aus. Dieser läuft erst nach Rückkehr aus der Kette. Reicht die Kette alle Operationen durch, bleibt das Verhalten daher unverändert. Bei einem Absturz, einer Zeitüberschreitung, einer Fehlerrückgabe oder einem Ergebnis außerhalb des gültigen Bereichs gilt die Vanilla-Antwort.

| ID | Seit | Gültigkeitsbereich | Merkmal | Exklusiv |
| --- | --- | --- | --- | --- |
| 7 | 1.0 | region | `providers` | nein |

| Operation | ID | Funktion | Eingabe | Ausgabe |
| --- | --- | --- | --- | --- |
| `neighbor_changed` | 0 | Ein Nachbarblock hat sich geändert. Dies entspricht dem Vanilla-Aufruf `neighborChanged` bei jeder Nachbaraktualisierung. `set` setzt den Block wie `setBlock` mit dem Flagwert 3. Bei einem benutzerdefinierten Block werden die Vorlage und anschließend der `neighbor`-Callback nur bei `vanilla` ausgeführt. Bei `keep` oder `set` entfallen beide. | Die Operations-ID als `u32` in Little-Endian-Reihenfolge, dann ein `BlockNeighborCall`. | Ein `BlockRuleAnswer`. Die Vanilla-Antwort lautet `vanilla`. Eine unbekannte Aktion oder `set` mit einem dem Server unbekannten Zustand liegt außerhalb des gültigen Bereichs. |
| `random_tick` | 1 | Ein Blockzustand, der Zufallsticks unterstützt, hat einen Zufallstick erhalten. Die Übernahme allein aktiviert keine Zufallsticks. `set` setzt den Block mit dem Flagwert 3. Bei einem benutzerdefinierten Block laufen die Vorlage und der `random_tick`-Callback nur bei `vanilla`. Die Flüssigkeit erhält weiterhin einen eigenen Zufallstick auf Grundlage des Zustands zum Zeitpunkt der Auswahl. | Die Operations-ID als `u32` in Little-Endian-Reihenfolge, dann ein `BlockTickCall`. | Ein `BlockRuleAnswer`. Die Vanilla-Antwort lautet `vanilla`. Eine unbekannte Aktion oder `set` mit einem dem Server unbekannten Zustand liegt außerhalb des gültigen Bereichs. |
| `redstone_power` | 2 | Das schwache oder direkte Redstone-Signal, das ein Block an einer Seite ausgibt. Die Übernahme ändert weder, ob der Block eine Signalquelle ist, noch, ob er Redstone-Signale leitet. Während der Weltgenerierung erfolgt kein Aufruf. | Die Operations-ID als `u32` in Little-Endian-Reihenfolge, dann ein `BlockPowerCall`. | Ein `i32` in Little-Endian-Reihenfolge von 0 bis 15. Vanilla liest die Signalstärke des Blocks aus, ohne die Aufrufkette erneut zu durchlaufen. |

## loot

Ziehungen aus der bei der Übernahme angegebenen Beutetabelle.

| ID | Seit | Gültigkeitsbereich | Merkmal | Exklusiv |
| --- | --- | --- | --- | --- |
| 8 | 1.0 | region | `providers` | nein |

| Operation | ID | Funktion | Eingabe | Ausgabe |
| --- | --- | --- | --- | --- |
| `roll` | 0 | Wird aufgerufen, nachdem Vanilla die Beute anhand der Tabelle ausgewürfelt hat. Bei einem Fehler verwendet der Host die von Vanilla ermittelten Stapel. | Die Operations-ID, dann ein unbenanntes binäres NBT-Compound mit `table` (String), `seed` und `world` (Long), `luck` (Float) sowie, sofern vorhanden, `origin`, `tool`, `state`, `damage_type` und den Entitäten des Beutekontexts unter ihren Vanilla-Namen. | Eine unbenannte binäre NBT-Liste mit Gegenstandsstapeln im Speicherformat. Bei einer leeren Liste fällt keine Beute an. |

## recipes

Rezeptsuche und Ergebnisse. Beansprucht werden können `minecraft:crafting`, `minecraft:smithing`, `minecraft:smelting`, `minecraft:blasting`, `minecraft:smoking` und `minecraft:campfire_cooking`.

| ID | Seit | Gültigkeitsbereich | Merkmal | Exklusiv |
| --- | --- | --- | --- | --- |
| 9 | 1.0 | region | `providers` | nein |

| Operation | ID | Funktion | Eingabe | Ausgabe |
| --- | --- | --- | --- | --- |
| `match` | 0 | Wird aufgerufen, nachdem Vanilla das Rezept gesucht hat. Die Antwort gilt für ihre Welt, bis sich die Rezepte oder die Ansprüche ändern, ein Ofen oder ein Lagerfeuer fragt aber nach 20 Ticks erneut. Bei einem Fehler verwendet der Host den Treffer von Vanilla, und ein Rezept mit `calcite:by_claim` passt nicht. | Die Operations-ID in Little-Endian, dann ein binäres NBT-Compound ohne Namen: `type` (Zeichenkette), `world`, die ID der Welt, in der es geschieht (Zeichenkette), und `inputs`, eine Liste mit einem gespeicherten Gegenstandsstapel für jeden Platz, immer mit der Anzahl 1, oder einem leeren Compound für einen leeren Platz. Beim Herstellen ist es das Raster ohne seine leeren Ränder, dazu kommen `width` und `height` (Ganzzahlen) und `crafter` (Byte, 1, wenn ein Crafter fragt). Beim Schmieden sind es die Vorlage, der Grundgegenstand und die Zugabe. Beim Garen ist es ein einzelner Gegenstand. | Keine Ausgabe, wenn kein Rezept passt, sonst ein binäres NBT-Compound ohne Namen: `recipe`, die ID eines Rezepts dieses Typs (Zeichenkette), optional `result`, der Gegenstandsstapel, der dabei entsteht, und beim Herstellen optional `remaining`, eine Liste dessen, was auf jedem Platz übrig bleibt, mit einem leeren Compound für nichts. Ohne `result` gilt, was das Rezept selbst aus diesen Gegenständen macht, und ohne `remaining` hinterlässt jeder Gegenstand dasselbe wie in Vanilla. |

## trades

Angebote von Dorfbewohnern und fahrenden Händlern.

| ID | Seit | Gültigkeitsbereich | Merkmal | Exklusiv |
| --- | --- | --- | --- | --- |
| 10 | 1.0 | region | `providers` | nein |

| Operation | ID | Funktion | Eingabe | Ausgabe |
| --- | --- | --- | --- | --- |
| `offers` | 0 | Erzeugt eine Gruppe neuer Angebote, sobald der Händler sie benötigt. Bei einem Fehler verwendet der Host die Vanilla-Angebote. | Die Operations-ID, dann ein unbenanntes binäres NBT-Compound mit `trader` und `profession` als String und `level` als Int. | Eine unbenannte binäre NBT-Liste mit Angeboten im Speicherformat. Bei einer leeren Liste entfällt diese Angebotsgruppe. Das optionale Byte `calcite:keep_special_price` mit dem Wert 1 erhält `specialPrice`, wenn der Dorfbewohner den Preis für einen Kunden berechnet. Die Nachfrage zählt weiterhin. |

## auth

Ein einzelnes Plugin mit `providers` und `auth` kann diesen Provider im Ersetzungsmodus übernehmen. Ein leeres Ziel oder `*` gilt nur für direkte Offline-Anmeldungen. Gib für lokale Identitäten `local:identity` als Ziel an. Der Server muss im Online-Modus ohne Velocity-Weiterleitung laufen, dem Plugin vertrauen und es unter `local-identity-provider` aufführen. Reguläre Java-Anmeldungen nutzen im Online-Modus weiterhin die Mojang-Authentifizierung. Die üblichen Zugangsprüfungen gelten weiterhin.

| ID | Seit | Gültigkeitsbereich | Merkmal | Exklusiv |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | net | `providers` | ja |

| Operation | ID | Funktion | Eingabe | Ausgabe |
| --- | --- | --- | --- | --- |
| `login` | 0 | Eine direkte Offline-Anmeldung oder eine Anfrage für eine lokale Identität. Letztere erfordert einen Namen, der mit einem Punkt beginnt, und eine Verbindung von `127.0.0.1` oder der entsprechenden IPv4-gemappten Form. | Die Operations-ID als u32 in Little-Endian-Reihenfolge, dann ein unbenanntes NBT-Compound mit `connection` und `token` (Long) sowie `name` und `address` (String). Bei einer lokalen Anfrage kommen `bridge` (Byte 1), `bridge_id` (UUID aus der Hello-Nachricht als String) und `peer_port` (TCP-Quellport als Int) hinzu. | Entscheide noch in diesem Aufruf mit `auth_complete` oder gib 1 zurück und schließe die Anmeldung später mit dem Token in einem globalen Callback ab. Andernfalls wird die Anmeldung abgelehnt. Gleiche bei einer lokalen Identität Name, Anfrage-ID und Port einmalig mit einer aktiven Sitzung ab. Gib denselben Namen und eine stabile UUID zurück. Die oberen 64 Bits müssen null sein, die unteren eine von null verschiedene 64-Bit-Konto-ID enthalten. |

## permissions

Beantwortet Berechtigungsanfragen. Die Antworten werden für diesen Tick pro Region zwischengespeichert.

| ID | Seit | Gültigkeitsbereich | Merkmal | Exklusiv |
| --- | --- | --- | --- | --- |
| 12 | 1.0 | region | `providers` | ja |

| Operation | ID | Funktion | Eingabe | Ausgabe |
| --- | --- | --- | --- | --- |
| `check` | 0 | Beantwortet eine Berechtigungsanfrage. | Die Operations-ID, das Handle des Spielers als `u64` in Little-Endian-Reihenfolge und der Berechtigungsknoten in UTF-8. | Ein Byte: 1 erteilt, 0 verweigert, 2 keine Entscheidung. Im letzten Fall gilt der Standardwert des Knotens. |

## view

Passt die an einzelne Spieler gesendeten Block- und Entitätsdaten an, etwa für individuelle virtuelle Welten und Verkleidungen.

| ID | Seit | Gültigkeitsbereich | Merkmal | Exklusiv |
| --- | --- | --- | --- | --- |
| 13 | 1.0 | region | `providers` | nein |

| Operation | ID | Funktion | Eingabe | Ausgabe |
| --- | --- | --- | --- | --- |
| `chunk` | 0 | Ändert die Daten eines Chunks, bevor er an einen Spieler gesendet wird. | Die Operations-ID, das Handle des Spielers als `u64`, dann die X- und Z-Koordinate des Chunks jeweils als `i32`, alles in Little-Endian-Reihenfolge. | Keine Ausgabe oder `ChunkSection`-Datensätze, die anstelle der tatsächlichen Abschnitte gesendet werden. Vor den Datensätzen steht die niedrigste Abschnittskoordinate Y als `i32` in Little-Endian-Reihenfolge. |
| `entity` | 1 | Entscheidet, wie ein Spieler eine Entität sieht. | Die Operations-ID, dann das Handle des Spielers und das der Entität, beide als `u64` in Little-Endian-Reihenfolge. | Ein Byte: 0 anzeigen, 1 ausblenden. Danach kann das Handle des Entitätstyps folgen, als der die Entität angezeigt werden soll. |

## fluid_rules

Geplante Ausbreitung von Wasser und Lava. Übernimm `minecraft:water` oder `minecraft:lava`. Zuerst laufen die Erweiterungen nach absteigender Priorität und bei Gleichstand in Ladereihenfolge, danach der ausgewählte Ersatz und schließlich Vanilla. Die Aufrufe erlauben nur Lesezugriffe. Bei Fehlern oder ungültigen Antworten gilt das Vanilla-Verhalten.

| ID | Seit | Gültigkeitsbereich | Merkmal | Exklusiv |
| --- | --- | --- | --- | --- |
| 14 | 1.0 | region | `providers` | nein |

| Operation | ID | Funktion | Eingabe | Ausgabe |
| --- | --- | --- | --- | --- |
| `scheduled_tick` | 0 | Läuft nach der Prüfung des aktuellen Flüssigkeitszustands und vor jeder Änderung oder Ermittlung von Zufallswerten. | Die Operations-ID als `u32` in Little-Endian-Reihenfolge, dann ein `FluidTickCall`. | Ein `FluidTickAnswer`. Vanilla liefert Aktion 0, ohne den Tick während des Aufrufs auszuführen. |
| `spread` | 1 | Läuft vor der Platzierung am ausgewählten Ziel. Wird das Ziel übersprungen, wird die Suche nach einem Gefälle nicht wiederholt. | Die Operations-ID als `u32` in Little-Endian-Reihenfolge, dann ein `FluidSpreadCall`. | Ein `u32` in Little-Endian-Reihenfolge: 0 wie in Vanilla platzieren, 1 dieses Ziel überspringen. |

## feature

Ein eigener Feature-Typ des Plugins. Ziel der Übernahme ist die Typ-ID, etwa `create:layered_ore`. Vanilla-Typen sind ausgeschlossen. Dateien unter `worldgen/feature` in Datenpaketen können diesen Wert dann für `type` verwenden. Die Platzierung erfolgt über `/place feature`, platzierte Features oder Biome. Die Aufrufe laufen auf dem jeweiligen Platzierungsthread, möglicherweise parallel und nie in der aktiven Instanz des Plugins.

| ID | Seit | Gültigkeitsbereich | Merkmal | Exklusiv |
| --- | --- | --- | --- | --- |
| 15 | 1.22 | worldgen | `feature_types` | ja |

| Operation | ID | Funktion | Eingabe | Ausgabe |
| --- | --- | --- | --- | --- |
| `place` | 0 | Platziert ein Feature (`Feature.place`). Für Lese- und Schreibzugriffe auf die Welt stehen `worldgen_height`, `worldgen_blocks_read` und `worldgen_blocks_write` zur Verfügung, für Zufallswerte `worldgen_random_next`. Scheitert der Aufruf, endet die Platzierung. Bereits Platziertes bleibt erhalten. | Die Operations-ID, dann X, Y und Z des Ausgangspunkts, die niedrigste Y-Koordinate der Welt und ihre Höhe, jeweils als 4-Byte-Zahl in Little-Endian-Reihenfolge. Danach folgen die unveränderten JSON-Daten des Features aus dem Paket in UTF-8. | Ein Byte mit dem Wert 1, wenn etwas platziert wurde. Andernfalls keine Ausgabe oder 0. |
