---
title: Ereignisfunktionen
description: Serverereignisse abonnieren, ändern oder abbrechen und eigene Plugin-Ereignisse definieren.
---

# Ereignisfunktionen

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Ereignisabonnements, Änderungen und Abbruch des aktuellen Ereignisses sowie von Plugins definierte Ereignisse.

## event_subscribe

Abonniert ein Ereignis für das Plugin. Der Host stellt nur Ereignisse mit mindestens einem Abonnenten zu. Ungenutzte Ereignisse verursachen daher keinen Aufwand. Einige Ereignisse erfordern neben `events` eine weitere Berechtigung und geben sonst `missing_capability` zurück. Erforderlich sind `action_audit` für `block_break_check`, `block_break_committed`, `item_pickup_committed` und `world_restore_result`, `protect_mining` für `player_break_check` bei einer Priorität unter `observe`, `mine_as_player` für `player_mined` und `player_break_result` sowie `virtual` für `virtual_menu`. `player_teleport_result`, `player_drop_result` und `terrain_result` erfordern auch `world_write`. `plugin_broadcast` erfordert `broadcast_filter`. Für ein Abonnement von `service_change` ist außerdem `messaging` erforderlich. `player_profile_result` benötigt zusätzlich `net_http`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 74 | 1.0 | global, nur in der Ladephase | `events` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_event_subscribe(uint64_t ctx, uint32_t event, uint32_t priority, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `event` | `event` | Die ID des Ereignisses. |
| `priority` | [`enum:Priority`](types.md#priority) | Wann der Handler ausgeführt wird. |

Ergebnis: [`handle:subscription`](README.md#handles). Das Abonnement.

## event_cancel

Bricht das aktuelle Ereignis ab oder hebt den Abbruch auf. Ein Abbruch bleibt wirksam, bis ein späterer Handler ihn aufhebt. Der Aufruf liefert `denied` in einem `observe`-Handler oder wenn sich das Ereignis nicht abbrechen lässt, was etwa bei `block_break` vorkommen kann. Die Aktionen eines Handlers werden bei seiner Rückkehr übernommen, unabhängig davon, ob das Ereignis am Ende abgebrochen ist. Ein Veto in `player_break_check`, `block_break_check` oder `player_sign_command` ist endgültig. Der Versuch, es aufzuheben, liefert `denied`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 75 | 1.0 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_event_cancel(uint64_t ctx, uint32_t cancelled);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `cancelled` | `bool` | Ob das Ereignis abgebrochen werden soll. |

Gibt bei Erfolg 0 zurück.

## event_cancelled

Ob das aktuelle Ereignis derzeit als abgebrochen markiert ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 76 | 1.0 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_event_cancelled(uint64_t ctx);
```

Gibt 1 für ja und 0 für nein zurück.

## event_set_field

Ändert ein beschreibbares Feld des aktuellen Ereignisses. Spätere Handler sehen die Änderung, bei Plugin-Ereignissen auch das auslösende Plugin. Der Aufruf liefert `denied` in einem `observe`-Handler, bei einem schreibgeschützten Feld eines Plugin-Ereignisses oder wenn das Feld nicht mehr geändert werden kann. Das gilt etwa für `block_break` und dessen `drops`, sobald ein Teil der Beute bereits erschienen ist. Bei integrierten Ereignissen liefert der Aufruf `bad_argument` für Werte mit falschem Typ oder außerhalb des zulässigen Bereichs sowie für ungültige oder nicht speicherbare Gegenstände, einzeln oder in einer Liste. Dazu gehören Gegenstände ohne `id`, unbekannte Gegenstände und solche mit zu tief verschachtelten Daten. Bei `block_break`, `entity_death` und `player_death` dürfen die `drops` auch kein Werkzeug ohne verbleibende Haltbarkeit enthalten. Bei Plugin-Ereignissen lautet das Ergebnis `not_found` für ein Feld, das im Schema fehlt, und `bad_argument` für Werte, deren NBT-Tag von dem des Feldes abweicht.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 77 | 1.0 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_event_set_field(uint64_t ctx, const uint8_t* field_ptr, size_t field_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `field` | `str` | Der Name des Feldes. |
| `value` | `bytes` | Der neue Wert als NBT-Tag des passenden Typs. Ein leerer Wert lässt ein optionales Feld aus. Bei Plugin-Ereignissen sind alle Felder erforderlich. |

Gibt bei Erfolg 0 zurück.

## event_define

Definiert ein Plugin-Ereignis, das andere Plugins abonnieren können. Beim Neuladen im laufenden Betrieb behält das Ereignis seine ID. Eine neue Plugin-Version darf bei der erneuten Definition Felder hinzufügen. Entfernt sie ein Feld oder ändert dessen Typ oder Änderbarkeit, scheitert das Neuladen. Der Aufruf liefert `bad_argument` bei ungültigem Namen oder Schema, `conflict` bei einem bereits im selben Ladevorgang vom Plugin definierten Namen und `budget_exceeded`, wenn das Plugin in diesem Serverlauf mehr als 256 Ereignisse definiert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 78 | 1.0 | global, nur in der Ladephase | `messaging` | `plugin_events` | versionsunabhängig |

```c
int32_t calcite_v1_event_define(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* schema_ptr, size_t schema_len, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Der Ereignisname im Namensraum des Plugins. Wie bei Diensten sind 1 bis 128 Zeichen aus `a-z`, `0-9`, `_`, `-` und `.` zulässig. |
| `schema` | `bytes` | Ein NBT-Compound mit einem Eintrag pro Feld, insgesamt höchstens 64. Jeder Eintrag ist ein Compound mit `type`, einem String, der den Abonnenten den Feldtyp angibt, und `mutable`, einem Byte mit dem Wert 1, wenn Abonnenten das Feld mit `event_set_field` ändern dürfen. Ohne `mutable` ist das Feld schreibgeschützt. |

Ergebnis: `u32`. Die ID des Ereignisses. Sie ist mindestens so groß wie `plugin_event_base`.

## event_fire

Löst ein vom Plugin definiertes Ereignis aus. Vor der Rückkehr werden dessen Abonnenten im aktuellen Gültigkeitsbereich aufgerufen. Reihenfolge und Abbruchregeln entsprechen denen integrierter Ereignisse. Wie bei Dienstaufrufen steht jedem Handler höchstens die verbleibende Zeit des Auslösers zur Verfügung. Dienstaufrufe und Ereignisse dürfen zusammen höchstens 4 Aufrufe tief verschachtelt sein. Änderungen bleiben nur erhalten, wenn der auslösende Aufruf erfolgreich ist. Handler werden übersprungen, wenn die Zeit nicht reicht oder ihr Plugin bereits in der Aufrufkette vorkommt. Der Aufruf liefert `denied` für Ereignisse anderer Plugins sowie in `mob_ai`, `on_unload` und Aufrufen eines Berechtigungsproviders, `not_found` für unbekannte Ereignisse und `bad_argument` für ungültige Nutzdaten. Die Nutzdaten müssen genau die im Schema benannten Felder enthalten, jedes genau einmal und in der kürzesten Darstellung. Ein rohes Nullbyte in einem String, mehr als 1 MiB Daten oder ein vom Feldtyp abweichender NBT-Typ sind unzulässig. Diese Prüfungen gelten auch ohne Abonnenten. Der Aufruf liefert `wrong_phase` in `on_load`. Felder mit einem im Schema selbst benannten Typ werden nicht weiter geprüft.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 79 | 1.0 | region, global, server, live | `messaging` | `plugin_events` | versionsunabhängig |

```c
int32_t calcite_v1_event_fire(uint64_t ctx, uint32_t event, const uint8_t* payload_ptr, size_t payload_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `event` | `u32` | Die von `event_define` zurückgegebene ID. |
| `payload` | `bytes` | Ein NBT-Compound mit allen im Schema definierten Feldern. |

Ergebnis: `bytes`. Zuerst ein Byte mit dem Wert 1, wenn das Ereignis am Ende abgebrochen war, sonst 0. Danach folgen die Felder als NBT-Compound im Zustand nach dem letzten Handler. Hat kein Handler ein Feld gesetzt, werden die ursprünglichen Bytes der Nutzdaten zurückgegeben.

## event_lookup

Sucht ein Ereignis eines anderen Plugins anhand seines Namens, damit du es mit `event_subscribe` abonnieren kannst. Bei einer erforderlichen oder optionalen Abhängigkeit wird das definierende Plugin zuerst geladen. Ist es nicht geladen oder definiert es kein solches Ereignis, lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 156 | 1.0 | global, nur in der Ladephase | `events` | `plugin_events` | versionsunabhängig |

```c
int32_t calcite_v1_event_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `plugin` | `str` | Die ID des definierenden Plugins. |
| `name` | `str` | Der Name des Ereignisses. |

Ergebnis: `u32`. Die ID des Ereignisses.

## event_flags

Zeigt an, ob der Handler das aktuelle Ereignis abbrechen oder Felder ändern darf und ob das Ereignis bereits als abgebrochen markiert ist. Prüfe diese Angaben vor jeder Aktion, die einen Abbruch voraussetzt. Manche Ereignisse wie `block_break` lassen sich nicht immer abbrechen. Ein `observe`-Handler erhält weder `cancellable` noch `writable`. Außerhalb eines Ereignishandlers lautet das Ergebnis `wrong_phase`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 275 | 1.17 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_event_flags(uint64_t ctx, uint32_t* out);
```

Ergebnis: [`enum:EventFlag`](types.md#eventflag). Die Bits von `EventFlag`.

## event_subscribe_filtered

Abonniert ein Ereignis für die Entitäten, die ein Filter zulässt. Für alle anderen wird der Handler des Plugins nicht aufgerufen. Das funktioniert bei `entity_death`, `entity_land`, `mob_block_contact`, `player_attack_entity`, `player_spin_contact`, `player_interact_entity`, `effect_apply`, `entity_effect_tick`, `sulfur_launch`, `projectile_hit`, `projectile_enter_liquid`, `portal_use` und `portal_exit`. Andere Ereignisse ergeben `bad_argument`. Bei beiden Projektilereignissen prüft der Filter das Projektil selbst. Ein Plugin kann ein Ereignis mit jeder Priorität nur einmal abonnieren, mit oder ohne Filter. Ein zweites Mal ergibt `conflict`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 439 | 1.43 | global, nur in der Ladephase | `events` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_event_subscribe_filtered(uint64_t ctx, uint32_t event, uint32_t priority, uint64_t filter, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `event` | `event` | Die ID des Ereignisses. |
| `priority` | [`enum:Priority`](types.md#priority) | Wann der Handler läuft. |
| `filter` | [`handle:filter`](README.md#handles) | Ein Filter dieses Plugins. |

Ergebnis: [`handle:subscription`](README.md#handles). Das Abonnement.

## event_set_required

Ob Spieler ohne den `player_break_check`-Handler dieses Plugins mit der Priorität `priority` weiter Blöcke abbauen können, sobald das Plugin deaktiviert ist. Ein Handler ist erforderlich, solange dieser Aufruf nichts anderes festlegt: Ist sein Plugin deaktiviert, wird jeder Abbau bis zum Neustart des Servers verweigert. Mit `required` false geht der Abbau ohne ihn weiter. Solange das Plugin läuft, verweigert ein fehlgeschlagener Aufruf des Handlers weiterhin den betreffenden Abbau. Der Aufruf liefert `unsupported` für ein anderes Ereignis, `bad_argument` für `observe`, das nie einen Abbau verhindert, und `not_found`, wenn das Plugin das Ereignis nicht mit `priority` abonniert hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 443 | 1.47 | global, nur in der Ladephase | `events` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_event_set_required(uint64_t ctx, uint32_t event, uint32_t priority, uint32_t required);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `event` | `event` | Die ID von `player_break_check`. |
| `priority` | [`enum:Priority`](types.md#priority) | Die Priorität, mit der der Handler abonniert ist. |
| `required` | `bool` | Ob der Abbau ohne den Handler verweigert wird. |

Gibt bei Erfolg 0 zurück.

## event_mend_plan

Fragt während `item_mend` den Vorschlag für diesen Schritt mit allen bisherigen Änderungen an Ziel, Menge und verbleibender Erfahrung ab. Bei einem Abbruch oder einem ungeeigneten Ziel wird keine Erfahrung verbraucht. Außerhalb dieses Ereignisses kommt `wrong_phase` zurück.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 514 | 1.137 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_event_mend_plan(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Ein unbenannter NBT-Verbund mit den Int-Feldern `target`, `amount`, `spent` und `left` sowie dem Byte `cancelled`. Der Schaden am Ziel begrenzt die Reparaturmenge. Spätere Handler können den Vorschlag ändern.

## event_levels

Legt fest, auf welchen der sechs Stufen von `EventLevel` das Plugin ein abonniertes eingebautes Ereignis erhält, anstelle der Prioritäten von `event_subscribe`. Es gilt nach dem Aufruf, auch im laufenden Betrieb. Bei einer leeren Menge wird das Plugin für das Ereignis nicht aufgerufen. Innerhalb einer Stufe laufen die Handler in der Reihenfolge ihrer Anmeldung. `early`, `normal` und `late` sind die von `Priority`, und `observe` kommt nach allen sechs. Jeder Aufruf sagt, für welche Stufen er gilt: Sein Ziel ist die ID des Ereignisses plus die Menge mal 2^40. Aufeinanderfolgende Stufen, zwischen denen niemand sonst zuhört, kommen in einem Aufruf. Ein `@on`-Handler des Ereignisses wird für jeden davon aufgerufen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 754 | 1.193 | region, global, net, server, live | `events` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_event_levels(uint64_t ctx, uint32_t event, uint32_t levels);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `event` | `event` | Die ID des Ereignisses. Ein eigenes Ereignis eines Plugins liefert `bad_argument`, ein nicht abonniertes `not_found`. |
| `levels` | [`enum:EventLevel`](types.md#eventlevel) | `EventLevel`-Bits, 0 für keines. Andere Bits liefern `bad_argument`. |

Gibt bei Erfolg 0 zurück.
