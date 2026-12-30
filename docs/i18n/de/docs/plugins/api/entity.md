---
title: Entitäten
description: Entitäten spawnen, bewegen, verletzen, heilen und entfernen, ihre Daten lesen und Mobs Bewegungs- und Angriffsziele vorgeben.
---

# Entitäten

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Zugriff auf Entitäten per Handle und Sammelabfragen von Entitätsmomentaufnahmen.

## entity_snapshot

Position, Bewegung, Gesundheit und Flags einer Entität. Spielerdaten sind überall verfügbar. Bei `mob_ai` erhältst du für den handelnden Mob den aktuellen Stand, für andere Mobs den Stand zu Beginn der `sense`-Aufrufe dieses Ticks. Bei `combat` gelten die Vorgaben des `combat`-Providers. Normale Regionsaufrufe lesen lokale Entitäten aus der Momentaufnahme des Callbacks.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 40 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_snapshot(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region. |

Ergebnis: [`layout:EntitySnapshot`](types.md#entitysnapshot). Die Momentaufnahme.

## entity_spawn

Erzeugt nach der Rückkehr aus dem Aufruf eine Entität wie mit `/summon`. ID und UUID werden bereits während des Aufrufs in derselben Reihenfolge wie bei `/summon` vergeben. Die Teile eines Enderdrachens erhalten die unmittelbar folgenden IDs. Ein von `/summon` zusätzlich erzeugtes Reittier oder ein Reiter, etwa bei einem Spinnenreiter, erhält seine Kennungen erst nach den übrigen im Aufruf erzeugten Entitäten. Normale regionale Ereignisse, Aufgaben und Befehle können Entitäten erzeugen, wenn sie IDs reservieren können. Andernfalls lautet das Ergebnis `wrong_phase`. Der Aufruf liefert `out_of_region` für eine andere Welt oder eine Position außerhalb der aufrufenden Region, `wrong_scope` bei einem globalen Befehl und `denied` für einen nicht beschwörbaren Typ oder einen Typ, den `/summon` dort im Schwierigkeitsgrad Friedlich ablehnt. Bei einem Laufzeitfehler entsteht keine Entität. In einem `player_death`-Handler ist das Erzeugen außerhalb der Züge von Entitäten erlaubt. Tritt der Tod während eines Entitäts-Ticks oder bei der Übermittlung eines regionsübergreifenden Entitätseffekts ein, läuft der Handler trotzdem, aber `entity_spawn` liefert `wrong_phase`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 41 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_spawn(uint64_t ctx, uint64_t world, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `kind` | [`handle:registry_entry`](README.md#handles) | Ein beschwörbarer Entitätstyp aus Vanilla oder ein eigener beschwörbarer Typ. |
| `at` | [`layout:Vec3`](types.md#vec3) | Die Position in dieser Region. |
| `nbt` | `bytes` | Zusätzliche NBT-Daten der Entität oder ein leerer Wert. |

Ergebnis: [`handle:entity`](README.md#handles). Die neue Entität.

## entity_remove

Entfernt eine Entität, ohne sie zu töten. Dabei fällt keine Beute an. Normale Regionsaufrufe reihen den Vorgang zur späteren Ausführung ein. Spieler lassen sich nicht entfernen (`denied`).

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 42 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_remove(uint64_t ctx, uint64_t entity);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region. |

Gibt bei Erfolg 0 zurück.

## entity_teleport

Fordert die Teleportation einer Entität an. Verlässt sie die Region, wird sie an der Barriere übergeben. Normale Regionsaufrufe reihen den Vorgang zur späteren Ausführung ein. Der Aufruf liefert `denied` in einem `player_teleport`-Handler.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 43 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_teleport(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region. |
| `to` | [`layout:Location`](types.md#location) | Das Ziel. |

Gibt bei Erfolg 0 zurück.

## entity_set_velocity

Setzt die Geschwindigkeit einer Entität. Für den handelnden Mob ist das in `mob_ai` während `act` und bei einem Ziel in `start`, `stop` und `tick` möglich. Die Änderung wird zusammen mit den übrigen Anweisungen vor der Bewegung wirksam. Der Aufruf liefert `wrong_phase` in `sense`, `can_use` und `can_continue` sowie `denied` in einem `mob_ai`-Aufruf für eine andere Entität als den handelnden Mob. Normale Regionsaufrufe können jede Entität der Region angeben und reihen den Vorgang zur späteren Ausführung ein.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 44 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_set_velocity(uint64_t ctx, uint64_t entity, const uint8_t* velocity_ptr, size_t velocity_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region. |
| `velocity` | [`layout:Vec3`](types.md#vec3) | Blöcke pro Tick. Jede Komponente muss endlich sein und darf dem Betrag nach höchstens 10 betragen. |

Gibt bei Erfolg 0 zurück.

## entity_damage

Fügt einer Entität nach den Vanilla-Schadensregeln und unter Einbeziehung eines etwaigen Kampfproviders Schaden zu. In `mob_ai` wird die Änderung in `act` für den handelnden Mob bei der Rückkehr aus dem Aufruf wirksam. Der Schaden wird wie bei `/damage` berechnet und keinem Spieler zugerechnet. Ist der Angreifer ein Spieler, ein gezähmtes Tier mit Besitzer oder ein Pferd mit Besitzer, lautet das Ergebnis `bad_argument`. Hat ein Spieler den Mob in den letzten 100 Ticks verletzt, wird ihm die Tötung wie bei `/damage` in Vanilla trotzdem angerechnet. Der Aufruf liefert `wrong_phase` in `sense` und `goal` sowie `denied` in einem `mob_ai`-Aufruf für eine andere Entität als den handelnden Mob. Normale Regionsaufrufe können jede Entität der Region angeben und reihen den Vorgang zur späteren Ausführung ein.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 45 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_damage(uint64_t ctx, uint64_t entity, float amount, uint64_t source, uint64_t attacker);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region. |
| `amount` | `f32` | Schaden vor Berücksichtigung der Rüstung. Der Wert muss endlich und mindestens 0 sein. |
| `source` | [`handle:registry_entry`](README.md#handles) | Die Schadensart. |
| `attacker` | [`handle:entity`](README.md#handles) | Der angreifende Mob in dieser Region oder null. Spieler sowie gezähmte Tiere oder Pferde mit Besitzer sind ausgeschlossen. Kann das Null-Handle sein. |

Gibt bei Erfolg 0 zurück.

## entity_heal

Heilt eine lebende Entität bis höchstens zu ihrer maximalen Gesundheit. In `mob_ai` wird die Änderung in `act` für den handelnden Mob bei der Rückkehr aus dem Aufruf wirksam. Der Aufruf liefert `wrong_phase` in `sense` und `goal` sowie `denied` in einem `mob_ai`-Aufruf für eine andere Entität als den handelnden Mob. Normale Regionsaufrufe können jede Entität der Region angeben und reihen den Vorgang zur späteren Ausführung ein.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 46 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_heal(uint64_t ctx, uint64_t entity, float amount);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region. |
| `amount` | `f32` | Lebenspunkte, endlich und mindestens 0. |

Gibt bei Erfolg 0 zurück.

## entity_add_effect

Verleiht einer lebenden Entität einen Statuseffekt. In `mob_ai` wird die Änderung in `act` für den handelnden Mob bei der Rückkehr aus dem Aufruf wirksam. Der Effekt entspricht dem von `/effect give`. Der Aufruf liefert `wrong_phase` in `sense` und `goal` sowie `denied` in einem `mob_ai`-Aufruf für eine andere Entität als den handelnden Mob. Normale Regionsaufrufe können jede Entität der Region angeben und reihen den Vorgang zur späteren Ausführung ein.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 47 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_add_effect(uint64_t ctx, uint64_t entity, uint64_t effect, int32_t duration, int32_t amplifier, uint32_t flags);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region. |
| `effect` | [`handle:registry_entry`](README.md#handles) | Der Statuseffekt. |
| `duration` | `i32` | Dauer in Ticks, mindestens 1 oder -1 für unbegrenzte Dauer. |
| `amplifier` | `i32` | Die Effektstufe minus eins, von 0 bis 255. |
| `flags` | `u32` | Bits: 1 Umgebungseffekt, 2 Partikel anzeigen, 4 Symbol anzeigen. Keine weiteren Bits. |

Gibt bei Erfolg 0 zurück.

## entity_nbt_read

Die vollständigen NBT-Daten einer Entität, wie sie `/data get entity` anzeigt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 48 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_nbt_read(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region. |

Ergebnis: `bytes`. Der NBT-Compound.

## entity_nbt_merge

Führt NBT-Daten wie `/data merge entity` mit denen einer Entität zusammen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 49 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_nbt_merge(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region. |
| `nbt` | `bytes` | Der zusammenzuführende NBT-Compound. |

Gibt bei Erfolg 0 zurück.

## entities_in_box

Liefert mit einem Aufruf Momentaufnahmen aller Entitäten, deren Position innerhalb eines Quaders liegt. Bei `mob_ai` kommen zuerst die Spieler, dann die Mobs in Tick-Reihenfolge. Maßgeblich ist der Stand zu Beginn der `sense`-Aufrufe, bevor sich in diesem Tick eine Entität bewegt hat. Bei `combat` gelten die Vorgaben des `combat`-Providers. Normale Regionsaufrufe listen zuerst die Spieler in der Reihenfolge ihres Beitritts auf, danach alle anderen Entitäten nach Entitäts-ID.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 50 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entities_in_box(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Der Quader in dieser Region. |

Ergebnis: [`layouts:EntitySnapshot`](types.md#entitysnapshot). Eine Momentaufnahme pro Entität in fester Reihenfolge.

## mob_navigate

Weist einen Mob an, zu einem Punkt zu gehen. Wie bei `moveTo` sucht die Navigation des Mobs den Weg und bewegt ihn zum Ziel. In `act` von `mob_ai` sowie in `start`, `stop` und `tick` eines Verhaltensziels gilt sie nur für den handelnden Mob und liefert für einen anderen `denied`. In `sense`, `can_use` und `can_continue` liefert sie `wrong_phase`. Hosts ab 1.45 nehmen sie auch in anderen Aufrufen einer Region an, für jeden Mob der Region. Er befolgt die Anweisung einmal, bei seinem nächsten KI-Schritt. Dort liefert sie `unsupported` für alles, was kein Mob ist, sowie für Enderdrachen und Mannequins, ebenso für Mobs, die keinen Pfaden folgen: Schleime, Magmawürfel, Schwefelwürfel, Ghasts, fröhliche Ghasts, Phantome, Plagegeister, Fledermäuse, Tintenfische, Leuchttintenfische und Shulker. Ältere Hosts liefern `denied`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 147 | 1.0 | region, live | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_mob_navigate(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len, double speed);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der Mob in dieser Region. |
| `to` | [`layout:Vec3`](types.md#vec3) | Der Zielpunkt mit endlichen Koordinaten, horizontal höchstens 30,000,000 Blöcke vom Ursprung entfernt und mit y zwischen -4,096 und 4,096. |
| `speed` | `f64` | Der Geschwindigkeitsfaktor als endlicher Wert von 0 bis einschließlich 10. 1 entspricht der normalen Laufgeschwindigkeit. |

Gibt bei Erfolg 0 zurück.

## mob_stop

Weist einen Mob an, seinen aktuellen Pfad zu verwerfen. In `act` von `mob_ai` sowie in `start`, `stop` und `tick` eines Verhaltensziels gilt sie nur für den handelnden Mob und liefert für einen anderen `denied`. In `sense`, `can_use` und `can_continue` liefert sie `wrong_phase`. Hosts ab 1.45 nehmen sie auch in anderen Aufrufen einer Region an, für jeden Mob der Region. Er befolgt die Anweisung einmal, bei seinem nächsten KI-Schritt. Dort liefert sie `unsupported` für alles, was kein Mob ist, sowie für Enderdrachen und Mannequins. Ältere Hosts liefern `denied`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 148 | 1.0 | region, live | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_mob_stop(uint64_t ctx, uint64_t entity);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der Mob in dieser Region. |

Gibt bei Erfolg 0 zurück.

## mob_look_at

Weist einen Mob an, den Kopf mit seiner üblichen Geschwindigkeit zu einem Punkt zu drehen. In `act` von `mob_ai` sowie in `start`, `stop` und `tick` eines Verhaltensziels gilt sie nur für den handelnden Mob und liefert für einen anderen `denied`. In `sense`, `can_use` und `can_continue` liefert sie `wrong_phase`. Hosts ab 1.45 nehmen sie auch in anderen Aufrufen einer Region an, für jeden Mob der Region. Er befolgt die Anweisung einmal, bei seinem nächsten KI-Schritt. Dort liefert sie `unsupported` für alles, was kein Mob ist, sowie für Enderdrachen und Mannequins. Ältere Hosts liefern `denied`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 149 | 1.0 | region, live | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_mob_look_at(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der Mob in dieser Region. |
| `at` | [`layout:Vec3`](types.md#vec3) | Der Punkt mit endlichen Koordinaten, horizontal höchstens 30,000,000 Blöcke und vertikal höchstens 20,000,000 Blöcke vom Ursprung entfernt. |

Gibt bei Erfolg 0 zurück.

## mob_set_target

Weist einen Mob an, wie bei der regulären Zielauswahl ein Angriffsziel zu wählen oder sein bisheriges aufzugeben. Bei einem unzulässigen Ziel bleibt der Mob ohne Ziel. Dazu zählen tote Entitäten, Spieler im Kreativ- oder Zuschauermodus, Ghasts, für Eisengolems ausgeschlossene Gegner und bei gezähmten Mobs der eigene Besitzer. Für Mobs mit Besitzer gelten die Regeln eines gezähmten Wolfs. Ausgeschlossen sind der Besitzer, Creeper, Ghasts, gezähmte Wölfe desselben Besitzers, andere zahme Tiere, gezähmte Pferde und Spieler, denen der Besitzer keinen Schaden zufügen darf. Ist der Besitzer offline, sind alle Spieler ausgeschlossen. Auch bei einem unzulässigen Ziel liefert die Funktion `ok`. Soll ein Creeper eine Ziege angreifen, behält er wie in Vanilla sein bisheriges Ziel. In `act` von `mob_ai` sowie in `start`, `stop` und `tick` eines Verhaltensziels gilt sie nur für den handelnden Mob und liefert für einen anderen `denied`. In `sense`, `can_use` und `can_continue` liefert sie `wrong_phase`. Hosts ab 1.45 nehmen sie auch in anderen Aufrufen einer Region an, für jeden Mob der Region. Er befolgt die Anweisung einmal, bei seinem nächsten KI-Schritt. Dort liefert sie `unsupported` für alles, was kein Mob ist, sowie für Enderdrachen und Mannequins. Ältere Hosts liefern `denied`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 150 | 1.0 | region, live | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_mob_set_target(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der Mob in dieser Region. |
| `target` | [`handle:entity`](README.md#handles) | Ein anderer Mob oder ein Spieler in dieser Region oder null, um das Ziel aufzugeben. Kann das Null-Handle sein. |

Gibt bei Erfolg 0 zurück.

## mob_attack

Weist einen Mob an, eine Entität im Nahkampf anzugreifen. Beim nächsten KI-Schritt schlägt der Mob zu, sofern er die Entität sehen und erreichen kann. Schließt `mob_set_target` das Ziel aus, etwa eine tote Entität oder einen Spieler im Kreativmodus, bleibt der Angriff ebenso aus wie bei fehlender Sicht oder Reichweite. Der Aufruf liefert dennoch `ok`. Das Plugin muss die Abklingzeit selbst regeln. Mobs mit Besitzer treffen nur Ziele, die `mob_set_target` zulässt. Kontrolliert ein Plugin den Typ eines gezähmten Wolfs, erhält dessen Besitzer für den verursachten Schaden keine Gutschrift. Mobs mit Angriffsschaden, aber ohne Vanilla-Nahkampfangriff, verursachen ihren jeweiligen Angriffsschaden. Dazu zählen Wächter, Magier, Illusionisten, Hexen, Wither, Papageien und Kaninchen. Bei Schleimen und Magmawürfeln entscheidet die Größe. Creeper schlagen zu, verursachen aber keinen Schaden. Für Mob-Typen ohne Angriffsschaden wie Kühe und Pferde sowie für winzige, harmlose Schleime lautet das Ergebnis `unsupported`. In `act` von `mob_ai` sowie in `start`, `stop` und `tick` eines Verhaltensziels gilt sie nur für den handelnden Mob und liefert für einen anderen `denied`. In `sense`, `can_use` und `can_continue` liefert sie `wrong_phase`. Hosts ab 1.45 nehmen sie auch in anderen Aufrufen einer Region an, für jeden Mob der Region. Er befolgt die Anweisung einmal, bei seinem nächsten KI-Schritt. Dort liefert sie `unsupported` für alles, was kein Mob ist, sowie für Enderdrachen und Mannequins. Ältere Hosts liefern `denied`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 151 | 1.0 | region, live | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_mob_attack(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der Mob in dieser Region. |
| `target` | [`handle:entity`](README.md#handles) | Ein anderer Mob oder ein Spieler in dieser Region. |

Gibt bei Erfolg 0 zurück.

## entity_remove_effect

Entfernt einen Statuseffekt von einer lebenden Entität. In `mob_ai` wird die Änderung in `act` für den handelnden Mob bei der Rückkehr aus dem Aufruf wirksam. Der Aufruf liefert `wrong_phase` in `sense` und `goal` sowie `denied` in einem `mob_ai`-Aufruf für eine andere Entität als den handelnden Mob. Normale Regionsaufrufe können jede Entität der Region angeben und reihen den Vorgang zur späteren Ausführung ein.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 152 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_remove_effect(uint64_t ctx, uint64_t entity, uint64_t effect);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region. |
| `effect` | [`handle:registry_entry`](README.md#handles) | Der Statuseffekt. |

Gibt bei Erfolg 0 zurück.

## entity_world

Die Welt der Entität. Auch eine Spielerentität ist zulässig.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 280 | 1.20 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_world(uint64_t ctx, uint64_t entity, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region. |

Ergebnis: [`handle:world`](README.md#handles). Die Welt.

## entity_by_uuid

Sucht anhand der UUID in allen Welten nach einer geladenen Entität. Die UUID eines verbundenen Spielers liefert dessen Entität. Ist keine passende Entität geladen, lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 281 | 1.20 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Die UUID. |

Ergebnis: [`handle:entity`](README.md#handles). Die Entität.

## entity_filter

Erstellt beim Laden des Plugins einen Filter für Entitäten oder findet später den dabei aus demselben `spec` erstellten Filter. Eine Entität entspricht dem Filter, wenn sie alle angegebenen Schlüssel erfüllt. `types` ist eine Liste von Entitätstyp-IDs, von denen eine zutreffen muss. `type_tag` ist ein Entitätstyp-Tag ohne `#`. `category` ist eine Mob-Kategorie wie `monster`, `creature` oder `misc`. Ohne Schlüssel entspricht jede Entität dem Filter. IDs ohne Namensraum gehören zu Vanilla. Ein Typ oder Tag, den der Server nicht kennt, trifft auf nichts zu und wird einmal protokolliert. Nach `/reload` werden die Tags neu eingelesen. Bei einem unbekannten Schlüssel oder einer unbekannten Kategorie lautet das Ergebnis `bad_argument`, bei mehr als 64 Filtern in einem Plugin `budget_exceeded` und nach dem Laden `not_found` für einen Filter, den das Plugin nie erstellt hat. Der Filter eines anderen Plugins ergibt `stale_handle`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 438 | 1.43 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_filter(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `spec` | `bytes` | Ein NBT-Compound mit den Suchkriterien `types`, `type_tag` und `category`, alle optional. |

Ergebnis: [`handle:filter`](README.md#handles). Der Filter. Dasselbe `spec` ergibt immer denselben.

## entity_matches

Ob eine Entität, auch ein Spieler, einem Filter entspricht.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 440 | 1.43 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_matches(uint64_t ctx, uint64_t entity, uint64_t filter, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region. |
| `filter` | [`handle:filter`](README.md#handles) | Ein Filter dieses Plugins. |

Ergebnis: `bool`. Ob die Entität dem Filter entspricht.

## entity_swing

Merkt bei erfolgreichem Aufruf einen Armschwung vor. Nur für Lebewesen. Die Angriffsstärke bleibt erhalten. In der ersten Hälfte eines früheren Schwungs, oder wenn sich der Gegenstand in der Hand des Spielers nicht schwingen lässt, geschieht nichts.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 461 | 1.74 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_swing(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t kind, int32_t duration, uint32_t to_self);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ein Spieler, Mob oder Rüstungsständer. |
| `hand` | `u32` | 0 für die Haupthand, 1 für die Nebenhand. |
| `kind` | `u32` | 0 ohne Animation, 1 für einen Schlag, 2 für einen Stich. |
| `duration` | `i32` | Grunddauer in Ticks, mindestens null. Ein Schwung lässt sich nicht vorzeitig beenden. |
| `to_self` | `bool` | Die Animation auch an den Spieler senden, der den Arm bewegt. |

Gibt bei Erfolg 0 zurück.

## entity_hurt_animation

Bei erfolgreichem Aufruf wird eine Trefferanimation vorgemerkt. Die Entität erleidet weder Schaden noch Rückstoß. Nur Spieler, die sie verfolgen, sehen die Animation. Der betroffene Spieler kann sie auch selbst sehen, wenn er ausdrücklich ausgewählt wird.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 466 | 1.79 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_hurt_animation(uint64_t ctx, uint64_t entity, float yaw, uint64_t viewer, uint32_t to_self);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der Spieler, Mob oder Rüstungsständer, der getroffen erscheinen soll. |
| `yaw` | `f32` | Richtung des Treffers in Grad, von vorn im Uhrzeigersinn gemessen. Der Wert muss endlich sein. Er wirkt nur auf die Kamera des betroffenen Spielers. |
| `viewer` | [`handle:player`](README.md#handles) | Ein einzelner Empfänger, auch der betroffene Spieler selbst. Ohne Angabe sehen alle Spieler, die die Entität verfolgen, den Treffer außer dem Betroffenen. Kann das Null-Handle sein. |
| `to_self` | `bool` | Den Treffer zusätzlich dem betroffenen Spieler zeigen, neben dem Empfänger oder den verfolgenden Spielern. Bei anderen Entitäten wird diese Angabe ignoriert. |

Gibt bei Erfolg 0 zurück.

## projectile_hit_entity

Reiht den Treffer eines Projektils auf eine Entität ein. Auch nach erfolgreicher Anfrage kann `projectile_hit` den Treffer verhindern.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 475 | 1.86 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_projectile_hit_entity(uint64_t ctx, uint64_t projectile, uint64_t target, uint32_t use_point, const uint8_t* at_ptr, size_t at_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | Ein Pfeil, ein geworfener Gegenstand, ein Angelhaken, ein Feuerball oder ein anderes fliegendes Projektil. |
| `target` | [`handle:entity`](README.md#handles) | Eine andere Entität in derselben Welt. |
| `use_point` | `bool` | Verwendet `at` für das Spielereignis beim Aufprall. Andernfalls gilt die Position des Projektils bei der Verarbeitung des Treffers. |
| `at` | [`layout:Vec3`](types.md#vec3) | Ein Punkt mit endlichen Koordinaten in der Welt. Wird ignoriert, wenn `use_point` falsch ist. |

Gibt bei Erfolg 0 zurück.

## entity_nbt_remove

Entfernt beim Ausführen der Änderung ein NBT-Feld auf oberster Ebene. Fehlt das Feld, passiert nichts. Gibt für Spieler sowie für `id`, `UUID` und `Pos` `denied` zurück.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 483 | 1.98 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_nbt_remove(uint64_t ctx, uint64_t entity, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region. |
| `name` | `str` | Ein wörtlicher Feldname von 1 bis 65535 Byte. |

Gibt bei Erfolg 0 zurück.

## entity_damage_with

Reiht einen Treffer mit Quelle und Plugin-Daten ein. Der Server legt die Schadensregeln fest. Der Treffer zählt auch, wenn `direct` oder `attacker` bis dahin verschwunden ist, etwa ein Schneeball nach seinem eigenen Treffer.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 504 | 1.128 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_damage_with(uint64_t ctx, uint64_t entity, float amount, const uint8_t* source_ptr, size_t source_len, const uint8_t* context_ptr, size_t context_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität, die Schaden erleidet. |
| `amount` | `f32` | Endlicher, nicht negativer Schaden vor der Rüstung. |
| `source` | [`layout:DamageSource`](types.md#damagesource) | Nur Flag 512 für eine Position ist erlaubt. Ein Angreifer braucht eine direkte Entität. Beide dürfen weder Spieler noch Tiere mit Besitzer sein. |
| `context` | `bytes` | Ein Netzwerk-NBT-Compound von bis zu 4096 Byte. Der Decoder hat ein Kontingent von 16384 Byte. Leere Bytes gelten als leeres Compound. |

Gibt bei Erfolg 0 zurück.

## entity_weapon

Liest den aktuellen Stapel für den Angriff. Andere Entitätstypen liefern `bad_argument`. Bei eingeschränkter Sicht kann `unsupported` oder `wrong_phase` auftreten. Antworten über 1 MiB ergeben `budget_exceeded`. Ist die Entität einem anderen Thread zugewiesen, liefert der Aufruf `conflict`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 529 | 1.148 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_weapon(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Eine Entität dieser Region oder mit `whole_world` eine beliebige geladene Entität. |

Ergebnis: `bytes`. Ein namenloser NBT-Verbund mit der Zeichenkette `source` (`main_hand`, `off_hand`, `spin`, `arrow`, `spectral_arrow`, `trident`, `snowball` oder `ice_ball`) und dem optionalen Stapel `item`. `AttackWeapon.read` prüft den Stapel.

## entities_in_box_filtered

Liest dieselben Positionen in derselben Reihenfolge wie `entities_in_box`. Nur Entitäten, die den registrierten Filter erfüllen, bleiben erhalten. Der Filter prüft die Momentaufnahmen selbst.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 539 | 1.154 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entities_in_box_filtered(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint64_t filter, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Die Welt. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Die Blockgrenzen einschließlich der Randblöcke. |
| `filter` | [`handle:filter`](README.md#handles) | Ein von diesem Plugin registrierter Filter. |

Ergebnis: [`layouts:EntitySnapshot`](types.md#entitysnapshot). Passende Momentaufnahmen in Abfragereihenfolge.

## entity_active_item

Liest den bei der letzten Aktualisierung verwendeten Gegenstand. Der Callback muss Zugriff auf die lokale Entität haben. Ausstehende Änderungen an Slots beeinflussen die Abfrage nicht.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 559 | 1.161 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_active_item(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ein Spieler, ein lebender Mob oder ein Rüstungsständer. |

Ergebnis: `bytes`. Ein unbenanntes NBT-Compound mit höchstens 1 MiB. Es ist leer, wenn gerade kein Gegenstand benutzt wird oder kein nutzbarer Stapel vorliegt. Sonst enthält es `hand` (Int, 0 für die Haupthand oder 1 für die Nebenhand), `item` (Compound), `duration` und `remaining` (Int) sowie optional `block_delay` (Int, nur bei Spielern). Alle Zeiten sind Tickzahlen mit Vorzeichen. `remaining` kann negativ sein.

## entity_display_update

Ändert die Einstellungen einer vorhandenen Anzeigeentität, ohne ihren Inhalt neu zu laden. Die Interpolation startet nur dann neu, wenn du die Startverzögerung ausdrücklich angibst. Ohne sie springt eine laufende Animation, wenn du die Transformation, die Ausrichtung, die Helligkeit, die Schatteneinstellungen oder die Dauer der Interpolation änderst.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 571 | 1.166 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_display_update(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region. |
| `nbt` | `bytes` | Die Einstellungen als NBT-Compound. |

Gibt bei Erfolg 0 zurück.

## entity_display_delay

Liest die aktuelle Startverzögerung der Anzeigeentität.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 572 | 1.166 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_display_delay(uint64_t ctx, uint64_t entity, int32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region. |

Ergebnis: `i32`. Die Verzögerung in Ticks mit Vorzeichen.

## entity_recovery

Liest die im Körper steckenden Geschosse und den Schutz vor erneuten Treffern aus. Ist eine Entität in einer eingeschränkten Ansicht nicht verfügbar, kann der Aufruf `unsupported` zurückgeben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 622 | 1.177 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_recovery(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Ein Spieler, ein Mob oder ein Rüstungsständer im Zugriffsbereich. |

Ergebnis: [`layout:LivingRecovery`](types.md#livingrecovery). Die aktuellen Zählerstände, Timer und die Schadensschwelle.

## entity_fishing_hook

Liest einen Angelhaken. Zieht keine Zufallszahl und sieht keinen Block nach.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 626 | 1.177 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_fishing_hook(uint64_t ctx, uint64_t hook, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Ein Angelhaken in dieser Region. Eine andere Entität ergibt `bad_argument`. |

Ergebnis: [`layout:FishingHook`](types.md#fishinghook). Der Haken, wie er gerade ist. Ein Handler für `fishing_hook_state` findet noch den Zustand vor, den der Haken gerade verlässt.

## mob_route

Liest die Route, auf der ein Mob ist. Liefert `not_found` für einen Mob ohne Route, `unsupported` für alles, was wie bei `mob_navigate` keinen Pfaden folgt, und `conflict` für einen Mob mitten in seinem Zug.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 636 | 1.177 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_mob_route(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der Mob in dieser Region. |

Ergebnis: `bytes`. Die Route in Little-Endian: der Index des nächsten Knotens (`u32`), 1, wenn sie ihr Ziel erreicht (`u32`), x, y und z des Ziels und die Reichweite (je `i32`), die Blöcke vom letzten Knoten bis zum Ziel entlang der Achsen (`f32`), die Anzahl der Knoten (`u32`), dann x, y und z (je `i32`) jedes Knotens.

## mob_find_route

Findet die Route, die ein Mob von seinem Standort aus nehmen würde, mit seiner Größe, seinen Pfadkosten und seinen Grenzen. Liest nur geladene Chunks und lässt den Mob und seine Zufallszahlen unberührt. Ist das Ziel unerreichbar, endet die Route so nah, wie die Suche kam. Liefert `not_found`, wenn der Mob gerade keine Route suchen kann, etwa in der Luft, wenn es keine gibt oder wenn das Ziel außerhalb der Weltgrenze oder in einem nicht geladenen Chunk liegt. Liefert `unsupported` für alles, was keinen Pfaden folgt, oder für einen Typ, dessen `pathfinding` ein Plugin beansprucht, und kann mitten im Zug eines Mobs `conflict` liefern.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 637 | 1.177 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_mob_find_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der Mob in dieser Region. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | Der Zielblock, horizontal höchstens 30,000,000 und vertikal höchstens 4,096 Blöcke vom Ursprung entfernt. Ein Mob, der geht, steuert dort den Boden an. |
| `reach` | `i32` | Wie viele Blöcke vom Ziel entlang der Achsen als angekommen gelten, von 0 bis 256. |

Ergebnis: `bytes`. Die Route, wie `mob_route` sie liefert, mit ihrem ersten Knoten als nächstem.

## mob_follow_route

Schickt einen Mob auf eine Route, die für ihn gefunden wurde, nach denselben Regeln wie `mob_navigate`. Er sucht die Route beim Losgehen erneut und folgt ihr nur, wenn sie noch bei `end` endet. Sonst macht er weiter wie bisher. Die Anweisung ersetzt ein zuvor gegebenes `mob_navigate` oder `mob_stop`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 638 | 1.177 | region, live | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_mob_follow_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, const uint8_t* end_ptr, size_t end_len, double speed);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der Mob in dieser Region. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | Das Ziel der Route. |
| `reach` | `i32` | Die Reichweite der Route, von 0 bis 256. |
| `end` | [`layout:BlockPos`](types.md#blockpos) | Der letzte Knoten der Route. |
| `speed` | `f64` | Der Geschwindigkeitsfaktor als endlicher Wert von 0 bis einschließlich 10. |

Gibt bei Erfolg 0 zurück.

## mob_navigation

Liest, wie ein Mob seine Routen findet und ihnen folgt. Liefert `not_found` für einen Mob in einem Chunk, der nicht tickt, `unsupported` für alles, was keinen Pfaden folgt, und kann mitten im Zug eines Mobs `conflict` liefern.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 639 | 1.177 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_mob_navigation(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der Mob in dieser Region. |

Ergebnis: [`layout:MobNavigation`](types.md#mobnavigation). Seine Einstellungen und Grenzen.

## mob_set_navigation

Legt fest, was die Routen eines Mobs dürfen, solange er geladen bleibt. Gilt bei der Rückkehr aus dem Aufruf für die nächste Route, die der Mob sucht. Ein Schutz lässt den Mob, wie er ist. In den Aufrufen eines Verhaltensziels liefert die Funktion `wrong_phase`. Manche Einstellungen setzt das Spiel selbst, etwa die Türen eines Dieners bei einem Überfall, und ersetzt damit deine.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 640 | 1.177 | region, live | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_mob_set_navigation(uint64_t ctx, uint64_t entity, uint32_t chosen);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der Mob in dieser Region, einer, der Pfaden folgt. |
| `chosen` | `u32` | Bits 1 Schwimmen setzen, 2 darf schwimmen, 4 Türöffnen setzen, 8 darf Türen öffnen, 16 Gehen durch offene Türen setzen, 32 darf hindurchgehen. |

Gibt bei Erfolg 0 zurück.

## mob_start_route

Schickt einen Mob auf die Route zu einem Block und sagt dir, ob er geht. Die Suche läuft wie bei `mob_find_route`, und der Mob nimmt die Route bei der Rückkehr aus dem Aufruf, bevor seine KI-Ziele das nächste Mal laufen. False, wenn es keine Route gibt, das Ziel außerhalb der Weltgrenze oder in einem nicht geladenen Chunk liegt oder der Mob jetzt keine suchen kann oder nicht von sich aus handelt. Änderungen desselben Aufrufs an der Welt können ihn noch aufhalten. In den Aufrufen eines Providers liefert die Funktion `wrong_phase`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 641 | 1.177 | region, live | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_mob_start_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, double speed, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der Mob in dieser Region. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | Der Zielblock, wie bei `mob_find_route`. |
| `reach` | `i32` | Wie viele Blöcke vom Ziel entlang der Achsen als angekommen gelten, von 0 bis 256. |
| `speed` | `f64` | Der Geschwindigkeitsfaktor als endlicher Wert von 0 bis einschließlich 10. |

Ergebnis: `bool`. Ob der Mob geht.

## mob_look

Weist einen Mob an, den Kopf mit einer Geschwindigkeit deiner Wahl zu einem Punkt zu drehen, nach denselben Regeln wie `mob_look_at`. Zählt als dieselbe Art von Anweisung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 642 | 1.177 | region, live | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_mob_look(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len, float turn, float tilt);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der Mob in dieser Region. |
| `at` | [`layout:Vec3`](types.md#vec3) | Der Punkt. |
| `turn` | `f32` | Um wie viele Grad sich sein Kopf pro Tick dreht, von 0 bis 180. |
| `tilt` | `f32` | Um wie viele Grad er höchstens nach oben oder unten blickt, von 0 bis 180. |

Gibt bei Erfolg 0 zurück.

## mob_behavior

Liest, wie sich ein Mob von sich aus verhält. Liefert `unsupported` für alles, was kein Mob ist, für einen Enderdrachen oder ein Mannequin, und kann mitten im Zug eines Mobs `conflict` liefern.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 643 | 1.177 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_mob_behavior(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der Mob in dieser Region. |

Ergebnis: [`layout:MobBehavior`](types.md#mobbehavior). Wie er sich jetzt verhält.

## mob_set_behavior

Legt fest, wie sich ein Mob von sich aus verhält. Einer, der nicht handelt, bewegt sich weiterhin, wenn er geschoben oder getroffen wird oder fällt, und schwimmt oben, wenn seine KI-Ziele das täten, befolgt aber keine Anweisungen. Gilt bei der Rückkehr aus dem Aufruf und wird mit dem Mob gespeichert. Ein Schutz lässt den Mob, wie er ist. In den Aufrufen eines Verhaltensziels liefert die Funktion `wrong_phase`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 644 | 1.177 | region, live | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_mob_set_behavior(uint64_t ctx, uint64_t entity, uint32_t chosen);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der Mob in dieser Region. |
| `chosen` | `u32` | Bits 1 festlegen, ob er von sich aus handelt, 2 er tut es, 4 festlegen, was er auf Friedlich tut, 8 er verschwindet, 16 er bleibt, keins von beiden für das, was sein Typ tut. |

Gibt bei Erfolg 0 zurück.
