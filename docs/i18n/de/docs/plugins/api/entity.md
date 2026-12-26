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

Weist den handelnden Mob in `mob_ai` während `act` oder bei `start`, `stop` oder `tick` eines Verhaltensziels an, zu einem Punkt zu gehen. Wie bei `moveTo` sucht die Navigation des Mobs den Weg und bewegt ihn zum Ziel. Die Funktion gibt `wrong_phase` in `sense`, `can_use` und `can_continue` zurück, `denied` in anderen Kontexten oder für einen anderen Mob.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 147 | 1.0 | region, live | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_mob_navigate(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len, double speed);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der handelnde Mob. |
| `to` | [`layout:Vec3`](types.md#vec3) | Der Zielpunkt mit endlichen Koordinaten, horizontal höchstens 30,000,000 Blöcke vom Ursprung entfernt und mit y zwischen -4,096 und 4,096. |
| `speed` | `f64` | Der Geschwindigkeitsfaktor als endlicher Wert von 0 bis einschließlich 10. 1 entspricht der normalen Laufgeschwindigkeit. |

Gibt bei Erfolg 0 zurück.

## mob_stop

Weist den handelnden Mob in `mob_ai` während `act` oder bei `start`, `stop` oder `tick` eines Verhaltensziels an, seinen aktuellen Pfad zu verwerfen. Die Funktion gibt `wrong_phase` in `sense`, `can_use` und `can_continue` zurück, `denied` in anderen Kontexten oder für einen anderen Mob.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 148 | 1.0 | region, live | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_mob_stop(uint64_t ctx, uint64_t entity);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der handelnde Mob. |

Gibt bei Erfolg 0 zurück.

## mob_look_at

Weist den handelnden Mob in `mob_ai` während `act` oder bei `start`, `stop` oder `tick` eines Verhaltensziels an, den Kopf mit seiner üblichen Geschwindigkeit zu einem Punkt zu drehen. Die Funktion gibt `wrong_phase` in `sense`, `can_use` und `can_continue` zurück, `denied` in anderen Kontexten oder für einen anderen Mob.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 149 | 1.0 | region, live | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_mob_look_at(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der handelnde Mob. |
| `at` | [`layout:Vec3`](types.md#vec3) | Der Punkt mit endlichen Koordinaten, horizontal höchstens 30,000,000 Blöcke und vertikal höchstens 20,000,000 Blöcke vom Ursprung entfernt. |

Gibt bei Erfolg 0 zurück.

## mob_set_target

Weist den handelnden Mob in `mob_ai` während `act` oder bei `start`, `stop` oder `tick` eines Verhaltensziels an, wie bei der regulären Zielauswahl ein Angriffsziel zu wählen oder sein bisheriges aufzugeben. Bei einem unzulässigen Ziel bleibt der Mob ohne Ziel. Dazu zählen tote Entitäten, Spieler im Kreativ- oder Zuschauermodus, Ghasts, für Eisengolems ausgeschlossene Gegner und bei gezähmten Mobs der eigene Besitzer. Für Mobs mit Besitzer gelten die Regeln eines gezähmten Wolfs. Ausgeschlossen sind der Besitzer, Creeper, Ghasts, gezähmte Wölfe desselben Besitzers, andere zahme Tiere, gezähmte Pferde und Spieler, denen der Besitzer keinen Schaden zufügen darf. Ist der Besitzer offline, sind alle Spieler ausgeschlossen. Auch bei einem unzulässigen Ziel liefert die Funktion `ok`. Soll ein Creeper eine Ziege angreifen, behält er wie in Vanilla sein bisheriges Ziel. Die Funktion gibt `wrong_phase` in `sense`, `can_use` und `can_continue` zurück, `denied` in anderen Kontexten oder für einen anderen Mob.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 150 | 1.0 | region, live | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_mob_set_target(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der handelnde Mob. |
| `target` | [`handle:entity`](README.md#handles) | Ein anderer Mob oder ein Spieler in dieser Region oder null, um das Ziel aufzugeben. Kann das Null-Handle sein. |

Gibt bei Erfolg 0 zurück.

## mob_attack

Weist den handelnden Mob in `mob_ai` während `act` oder bei `start`, `stop` oder `tick` eines Verhaltensziels an, eine Entität im Nahkampf anzugreifen. Beim nächsten KI-Schritt schlägt der Mob zu, sofern er die Entität sehen und erreichen kann. Schließt `mob_set_target` das Ziel aus, etwa eine tote Entität oder einen Spieler im Kreativmodus, bleibt der Angriff ebenso aus wie bei fehlender Sicht oder Reichweite. Der Aufruf liefert dennoch `ok`. Das Plugin muss die Abklingzeit selbst regeln. Mobs mit Besitzer treffen nur Ziele, die `mob_set_target` zulässt. Kontrolliert ein Plugin den Typ eines gezähmten Wolfs, erhält dessen Besitzer für den verursachten Schaden keine Gutschrift. Mobs mit Angriffsschaden, aber ohne Vanilla-Nahkampfangriff, verursachen ihren jeweiligen Angriffsschaden. Dazu zählen Wächter, Magier, Illusionisten, Hexen, Wither, Papageien und Kaninchen. Bei Schleimen und Magmawürfeln entscheidet die Größe. Creeper schlagen zu, verursachen aber keinen Schaden. Für Mob-Typen ohne Angriffsschaden wie Kühe und Pferde sowie für winzige, harmlose Schleime lautet das Ergebnis `unsupported`. Die Funktion gibt `wrong_phase` in `sense`, `can_use` und `can_continue` zurück, `denied` in anderen Kontexten oder für einen anderen Mob.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 151 | 1.0 | region, live | `providers` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_mob_attack(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Der handelnde Mob. |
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

## entity_body

Det en entitet er akkurat nå og ikke lagrer, også en spiller, som et NBT-compound: `number`, ID-en i pakkene; `box`, kollisjonsboksen som seks desimaltall; `eyes`, hvor høyt øynene sitter; `pose`; `vehicle` og `passengers`, med UUID; `flags`, en liste over det som stemmer av `water`, `lava`, `rain`, `snow`, `bubbles`, `gliding`, `swimming`, `sneaking`, `sprinting`, `glowing`, `invisible`, `climbing` og `blocking`; `ticks`, hvor lenge den har levd; og, når den har dem, `target`, `killer`, `hand` og `using` for gjenstanden den bruker, og `last_damage`. Guiden om entiteter har alle nøklene.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 550 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_body(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i hvilken som helst verden. |

Ergebnis: `bytes`. NBT-compoundet.

## entity_attribute

Ett av attributtene til en entitet, også en spiller, som et NBT-compound: `base`, `value`, med alle endringer, og `modifiers`, hver med `id`, `amount` og `operation`. Gir `not_found` for et attributt entiteten ikke har.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 551 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_attribute(uint64_t ctx, uint64_t entity, const uint8_t* attribute_ptr, size_t attribute_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i hvilken som helst verden. |
| `attribute` | `str` | Attributtet, for eksempel `minecraft:max_health`. |

Ergebnis: `bytes`. NBT-compoundet.

## world_entities

Øyeblikksbilder av alle entiteter som er lastet inn i en verden: spillerne i den rekkefølgen de kom, så de andre etter entitets-ID.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 552 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_entities(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |

Ergebnis: [`layouts:EntitySnapshot`](types.md#entitysnapshot). Ett øyeblikksbilde per entitet.

## entity_act

Gjør noe med en entitet, også en spiller, med en gang, slik at neste kall leser det som kom av det. Det kallet har satt i kø for entiteter før dette, blir gjort først. Det blir stående selv om kallet feiler etterpå, og utløser ingen hendelser hos plugins: den som kaller, vet hva den gjorde. Når en hendelse behandles, er serveren midt i et steg, så der blir det gjort når steget er ferdig, og svaret er `{later: 1b}`. Det en native plugin ber om, venter alltid slik. En handling med et navn som begynner på `get_`, ser bare etter, så den svarer i en håndterer også, men gir en native plugin `wrong_phase`. Guiden om entiteter lister opp hva som kan gjøres.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 553 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_entity_act(uint64_t ctx, uint64_t entity, const uint8_t* act_ptr, size_t act_len, const uint8_t* with_ptr, size_t with_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i hvilken som helst verden. |
| `act` | `str` | Hva som skal gjøres, for eksempel `set`, `hurt` eller `ride`. |
| `with` | `bytes` | Det handlingen trenger, et NBT-compound. |

Ergebnis: `bytes`. Det som kom av det, som et NBT-compound, eller ingenting.

## world_act

Gjør noe i en verden med en gang, slik `entity_act` gjør med en entitet: `explode` og `save`, og `get_ray`, `get_structure`, `get_biome`, `get_poi`, `get_near`, `get_burn` og `get_saved`, som bare ser. Guiden om entiteter sier hva hver av dem trenger.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 554 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_world_act(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len, const uint8_t* with_ptr, size_t with_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `act` | `str` | Hva som skal gjøres. |
| `with` | `bytes` | Det handlingen trenger, et NBT-compound. |

Ergebnis: `bytes`. Det som kom av det, som et NBT-compound, eller ingenting.
