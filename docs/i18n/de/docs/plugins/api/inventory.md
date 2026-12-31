---
title: Inventare und Gegenstände
description: Inventare lesen und ändern, Gegenstände erstellen und Menüs ohne zugehörigen Block öffnen.
---

# Inventare und Gegenstände

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Zugriff auf Inventare per Handle, virtuelle Container und Gegenstandsstapel im NBT-Format.

## inventory_size

Wie viele Slots ein Inventar hat. Liefert `conflict` für die Bearbeitung eines verfolgten Menüs, nachdem ein Schreibvorgang darin fehlgeschlagen ist, wenn das Plugin API 1.174 oder neuer angibt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 68 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_inventory_size(uint64_t ctx, uint64_t inventory);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Das Inventar. |

Gibt die Anzahl zurück. Die Anzahl der Slots.

## inventory_get

Der Gegenstandsstapel in einem Slot. Liefert `conflict` für die Bearbeitung eines verfolgten Menüs, nachdem ein Schreibvorgang darin fehlgeschlagen ist, wenn das Plugin API 1.174 oder neuer angibt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 69 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_inventory_get(uint64_t ctx, uint64_t inventory, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Das Inventar. |
| `slot` | `u32` | Der Slot. |

Ergebnis: `bytes`. Der Gegenstandsstapel als NBT oder ein leerer Wert bei leerem Slot.

## inventory_set

Legt einen Gegenstandsstapel in einen Slot. Gibt `denied` bei einer schreibgeschützten Momentaufnahme wie `inventory_click` zurück und `conflict` beim Zugriff auf ein Spielerinventar nach `player_drop_slot`, `player_drop_stack`, `player_grant_items` oder `player_item_transaction` im selben Aufruf. Gibt für das Inventar des betroffenen Spielers auch in `item_damage`, `item_mend`, `projectile_prepare`, `projectile_launch`, `projectile_fired` und `player_advancement_awarded` den Wert `conflict` zurück, auch in darüber aufgerufenen Diensten und eigenen Ereignissen. Solange ein Plugin mit `follows = "paper"` läuft, lassen `item_damage` und `item_mend` den Aufruf durch, außer während der Spieler etwas zu Ende isst oder trinkt. Dann liegt der Stapel im Slot, bevor der Gegenstand abgenutzt oder repariert wird. Einer im Slot dieses Gegenstands bleibt, wie er ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 70 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_inventory_set(uint64_t ctx, uint64_t inventory, uint32_t slot, const uint8_t* item_ptr, size_t item_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Das Inventar. |
| `slot` | `u32` | Der Slot. |
| `item` | `bytes` | Der Gegenstandsstapel als NBT oder leer, um den Slot zu leeren. |

Gibt bei Erfolg 0 zurück.

## inventory_open_virtual

Merkt das Öffnen eines Truhen-, Amboss- oder Trichtermenüs ohne zugehörigen Block vor. Klicks lösen `inventory_click` aus, ohne Gegenstände zu verschieben. Andere Menütypen führen zu `unsupported`, `denied` gilt für Aufrufe in einem Handler für `container_open` oder `container_close`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region, server, live | `virtual` | `virtual` | versionsunabhängig |

```c
int32_t calcite_v1_inventory_open_virtual(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `menu` | [`handle:registry_entry`](README.md#handles) | Der Menütyp. |
| `title` | `bytes` | Der Titel als NBT-Textkomponente. |

Ergebnis: [`handle:inventory`](README.md#handles). Das Inventar des Containers, beschreibbar während des aktuellen Aufrufs.

## item_make

Erstellt einen Gegenstandsstapel und prüft die Datenkomponenten mit ihren Codecs.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 72 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_item_make(uint64_t ctx, uint64_t item, int32_t count, const uint8_t* components_ptr, size_t components_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | Der Gegenstand. |
| `count` | `i32` | Die Stapelgröße. |
| `components` | `bytes` | Ein NBT-Compound mit Änderungen an Datenkomponenten oder ein leerer Wert. |

Ergebnis: `bytes`. Der Gegenstandsstapel als NBT.

## item_component

Eine Datenkomponente eines Gegenstandsstapels. Überschreibt der Stapel die Komponente nicht, gilt der Standardwert des Gegenstands.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 73 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_item_component(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint64_t component, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `stack` | `bytes` | Der Gegenstandsstapel als NBT. |
| `component` | [`handle:registry_entry`](README.md#handles) | Der Typ der Datenkomponente. |

Ergebnis: `bytes`. Der Komponentenwert als NBT oder ein leerer Wert, wenn der Stapel die Komponente nicht enthält.

## inventory_track_virtual

Aktiviert die Nachverfolgung eines vorgemerkten virtuellen Menüs. Rufe die Funktion beim Öffnen genau einmal auf. Nur das zuständige Plugin erhält `virtual_menu`-Benachrichtigungen. Warte auf `opened`, bevor du die Ansicht bearbeitest oder schließt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 221 | 1.4 | region, server, live | `virtual` | `virtual` | versionsunabhängig |

```c
int32_t calcite_v1_inventory_track_virtual(uint64_t ctx, uint64_t inventory, int64_t key, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Das von `inventory_open_virtual` zurückgegebene Inventar. |
| `key` | `i64` | Eine vom Plugin gewählte nichtnegative Zahl, inklusive Null. |

Ergebnis: `i64`. Eine positive Ansichtsnummer für diesen Spieler, die nur bis zum nächsten Serverneustart gilt.

## inventory_edit_virtual

Bearbeitet eine Kopie der angezeigten Slots deines geöffneten Menüs. Alle Änderungen werden gemeinsam übernommen, wenn der Aufruf erfolgreich und dieselbe Ansicht noch geöffnet ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 222 | 1.4 | region, server, live | `virtual` | `virtual` | versionsunabhängig |

```c
int32_t calcite_v1_inventory_edit_virtual(uint64_t ctx, uint64_t player, int64_t view, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region, der das Menü betrachtet. |
| `view` | `i64` | Die von `inventory_track_virtual` zurückgegebene Ansichtsnummer. |

Ergebnis: [`handle:inventory`](README.md#handles). Eine beschreibbare Kopie, die nur während dieses Aufrufs gültig ist. Das Schreiben mit `inventory_set` erfordert `world_write`.

## inventory_close_virtual

Merkt das Schließen deines offenen Menüs vor. Das Menü schließt sich nach erfolgreichem Aufruf, sofern dieselbe Ansicht noch geöffnet ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 223 | 1.4 | region, server, live | `virtual` | `virtual` | versionsunabhängig |

```c
int32_t calcite_v1_inventory_close_virtual(uint64_t ctx, uint64_t player, int64_t view);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region, der das Menü betrachtet. |
| `view` | `i64` | Die von `inventory_track_virtual` zurückgegebene Ansichtsnummer. |

Gibt bei Erfolg 0 zurück.

## inventory_set_virtual_title

Legt beim Bearbeiten einer nachverfolgten virtuellen Truhe einen neuen Titel fest. Titel und Slots werden zusammen aktualisiert, ohne die Ansicht zu schließen. Schlägt ein Schreibvorgang fehl, wird die gesamte Änderung verworfen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 231 | 1.6 | region, server, live | `virtual` | `virtual` | versionsunabhängig |

```c
int32_t calcite_v1_inventory_set_virtual_title(uint64_t ctx, uint64_t inventory, const uint8_t* title_ptr, size_t title_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Die in diesem Aufruf von `inventory_edit_virtual` zurückgegebene Bearbeitung. |
| `title` | `bytes` | Der Titel als NBT-Textkomponente. |

Gibt bei Erfolg 0 zurück.

## player_grant_sequence

Liest für den Absender eines Regionsbefehls die Nummer der letzten abgeschlossenen Vergabe dieses Plugins. Prüfe die Vergabe in einem späteren Befehl. Das Vormerken allein bestätigt keinen Erfolg. Die Nummern gelten nur für die aktuelle Sitzung und den laufenden Serverprozess.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 237 | 1.6 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_grant_sequence(uint64_t ctx, uint64_t player, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Absender dieses Spielerbefehls. |

Ergebnis: `i64`. Null vor der ersten Vergabe, danach die Nummer der letzten abgeschlossenen Vergabe.

## player_grant_items

Merkt eine Vergabe von Gegenständen an den Befehlsabsender vor. Die Gegenstände müssen vollständig in die 36 Slots von Hotbar und Inventar passen. Andernfalls wird auch im Kreativmodus denied zurückgegeben. Eine wiederholte oder übersprungene Nummer oder eine widersprüchliche Slotänderung führt zu conflict. Es wird nichts fallen gelassen und keine Ausrüstung geändert. Die Vergabe erfolgt nach erfolgreichem Befehlsabschluss und anderen vorgemerkten Änderungen, sofern Sitzung, Position, Auswahl und Inventar noch übereinstimmen. Eine Fehlermeldung als Antwort verwirft die Vergabe. Prüfe später player_grant_sequence.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 238 | 1.6 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_grant_items(uint64_t ctx, uint64_t player, int64_t sequence, const uint8_t* items_ptr, size_t items_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Absender dieses Spielerbefehls. |
| `sequence` | `i64` | Die nächste Nummer, beginnend mit eins. Verwende bei einem erneuten Versuch in derselben Sitzung dieselbe Nummer. |
| `items` | `bytes` | Eine unbenannte NBT-Liste mit 1 bis 36 gültigen Gegenstandsstapeln und höchstens 262144 Bytes. Jeder Stapel muss seine Größenbeschränkung einhalten. |

Gibt bei Erfolg 0 zurück.

## player_item_lore

Ersetzt für einen Betrachter die von diesem Plugin angezeigten Gegenstandsbeschreibungen im Inventar und im geöffneten Behälter. Maßgeblich ist der Schlüssel calcite:lore in custom_data des Stapels. Fehlt er, gilt die registrierte Gegenstands-ID. Nur der Namensraum des aufrufenden Plugins ist zulässig. Der gespeicherte Stapel bleibt unverändert. Im Kreativmodus erscheint das Original. Die Änderungen gelten bis zum Ersetzen, Neuladen des Plugins oder Trennen der Verbindung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 246 | 1.7 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_item_lore(uint64_t ctx, uint64_t player, const uint8_t* rows_ptr, size_t rows_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Betrachter in dieser Region. |
| `rows` | `bytes` | Ein NBT-Compound ordnet bis zu 32 IDs mit Namensraum Listen mit jeweils bis zu 16 wörtlichen Zeichenketten zu. Zulässig sind 256 UTF-8-Bytes pro Zeile und 8192 Bytes insgesamt. Eine leere Liste blendet die Beschreibung aus. Eine leere Bytefolge löscht alle Anpassungen dieses Plugins für diesen Betrachter. |

Gibt bei Erfolg 0 zurück.

## inventory_set_virtual_interactive

Erlaubt Spielern, Gegenstände in einem nachverfolgten virtuellen Menü zu verschieben. Rufe die Funktion beim Öffnen des Menüs auf. `put` und `take` enthalten je ein Bit pro Slot, das niedrigste für Slot 0. Jeder Slot kann Gegenstände aufnehmen, abgeben, beides erlauben oder als Schaltfläche gesperrt bleiben. Alle Klickarten einer Truhe sind möglich. Ohne gesetzte Bits besteht das Menü wie ohne diesen Aufruf nur aus Schaltflächen. `inventory_click` wird weiterhin vor jedem Klick ausgelöst und kann ihn abbrechen. Anschließend meldet `virtual_menu` mit `click` den Abschluss der Verschiebung, auch wenn sich nichts bewegt hat, und beim Schließen mit `closed` den letzten Slotinhalt. Das Plugin ist für diese Gegenstände verantwortlich und muss sie bei jedem Klick speichern. Beim Schließen erhält der Spieler nur die Gegenstände am Cursor zurück. Die Funktion gibt `conflict` für ein nicht nachverfolgtes Menü zurück, `unsupported` für einen Amboss, `bad_argument` für ein Bit hinter dem letzten Slot und `denied` für ein fremdes oder bereits geöffnetes Menü.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 425 | 1.25 | region, server, live | `virtual` | `virtual` | versionsunabhängig |

```c
int32_t calcite_v1_inventory_set_virtual_interactive(uint64_t ctx, uint64_t inventory, uint64_t put, uint64_t take);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Das von `inventory_open_virtual` zurückgegebene Inventar. |
| `put` | `u64` | Die Slots, in die Spieler Gegenstände legen dürfen. |
| `take` | `u64` | Die Slots, aus denen Spieler Gegenstände nehmen dürfen. |

Gibt bei Erfolg 0 zurück.

## crafting_transfer

Reiht eine Verschiebung von Gegenständen des aktuellen Clients in seine offene Vanilla-Werkbank ein, die ganz oder gar nicht erfolgt. Der Aufruf ist nur in einem Handler für eigene Nutzdaten im Spiel möglich. Beteiligt sind nur die neun Eingabeslots und die 36 Hauptslots des Inventars. Nur eine vollständige Verschiebung ändert die Inventare. Der Server berechnet das Ergebnis neu und sendet die Änderungen am Menü. Ist ein Antwortkanal angegeben, hängt der Server an das Präfix der Antwort ein Byte an: 1 für ausgeführt, 0 für abgelehnt. Bei einem leeren Kanal gibt es keine Antwort. Vorher tritt `recipe_book_place` auf. Wird es abgebrochen, lehnt der Server die Verschiebung ab.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 432 | 1.37 | net | `world_write` | `modded_clients` | versionsunabhängig |

```c
int32_t calcite_v1_crafting_transfer(uint64_t ctx, const uint8_t* moves_ptr, size_t moves_len, uint32_t use_max, const uint8_t* reply_ptr, size_t reply_len, const uint8_t* reply_prefix_ptr, size_t reply_prefix_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `moves` | `bytes` | 1 bis 45 Gruppen aus je drei vorzeichenlosen Bytes: Quellslot im Menü (1 bis 45), Eingabeslot als Ziel (1 bis 9) und positive Anzahl für einen Satz. |
| `use_max` | `bool` | Legt so viele vollständige Sätze wie möglich hinein. |
| `reply` | `str` | Ein optionaler Kanal für Nutzdaten im Spiel, den dieses Plugin registriert hat. |
| `reply_prefix` | `bytes` | Bis zu 128 Bytes vor dem Ergebnisbyte. Leer, wenn es keinen Antwortkanal gibt. |

Gibt bei Erfolg 0 zurück.

## player_item_sequence

Liest die Nummer der letzten abgeschlossenen Gegenstandstransaktion dieses Plugins für den Spieler. Prüfe sie in einem späteren Aufruf. Sie wird mit dem Inventar gespeichert. Ein beschädigter Beleg ergibt bad_layout. Bei 1024 erfassten Plugin-IDs erhält eine neue ID budget_exceeded.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 445 | 1.58 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_item_sequence(uint64_t ctx, uint64_t player, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler, auf dessen Inventar der Aufruf zugreifen darf. |

Ergebnis: `i64`. Null vor der ersten Transaktion, danach die Nummer der letzten abgeschlossenen Transaktion.

## player_item_transaction

Bereitet das Ersetzen von Stapeln und die Belohnungen zusammen vor. Das darf der Regionsbefehl des Absenders oder der erste Handler von player_use_item, der handled auf true setzt. Andere Aufrufe ergeben wrong_phase. Fehlt der benutzte Slot, bleibt er unverändert oder ist die Anfrage ungültig, folgt bad_argument. Nur Platzmangel ergibt denied. Ein veralteter Stapel, eine falsche Nummer, ein doppelter Slot oder eine konkurrierende Änderung wie after_use ergibt conflict. Fehlerhaftes NBT oder ein beschädigter Beleg ergibt bad_layout. Bei Überschreitung des Beleg- oder Effektlimits folgt budget_exceeded. Scheitert der Befehl, wird die Verwendung abgebrochen oder schreibt jemand anders ins Inventar, kann der Plan ohne Meldung verfallen. Prüfe später player_item_sequence.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 446 | 1.58 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_item_transaction(uint64_t ctx, uint64_t player, int64_t sequence, const uint8_t* request_ptr, size_t request_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Absender des Befehls oder der Spieler, der den Gegenstand benutzt. |
| `sequence` | `i64` | Die nächste Nummer, beginnend mit eins. Verwende bei einem erneuten Versuch dieselbe Nummer. |
| `request` | `bytes` | Ein unbenannter NBT-Compound mit höchstens 262144 Bytes einschließlich before und after. Die Liste changes nennt 1 bis 41 verschiedene Slots. Jeder Eintrag hat einen Int namens slot und die optionalen Stapel before und after. Fehlt ein Stapel, ist der Slot leer. Die optionale Liste give fügt nach dem Ersetzen 1 bis 36 Stapel hinzu. Ein Befehl kann nur give senden. |

Gibt bei Erfolg 0 zurück.

## item_crafting_remainder

Gibt den Gegenstand zurück, der für eine verbrauchte Einheit der Zutat normalerweise im Handwerksfeld zurückbleibt. Es bleibt einer zurück, mit seinen Standardkomponenten. `not_found`, wenn nichts zurückbleibt oder der verbleibende Gegenstand nicht verfügbar ist. `bad_handle` bei einem ungültigen Eintrag, einem stillgelegten Gegenstand oder einem anderen Register. `wrong_phase` beim Laden oder solange die Gegenstandsregister noch nicht bereit sind.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 480 | 1.90 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_item_crafting_remainder(uint64_t ctx, uint64_t item, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | Der Eintrag der Zutat im Gegenstandsregister. |

Ergebnis: [`handle:registry_entry`](README.md#handles). Der Registereintrag des verbleibenden Gegenstands.

## item_potion

Liest den Trankinhalt eines Stapels, die Grundeffekte vor der Anwendung und die angezeigte Farbe. Dabei wird kein Effekt angewendet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 489 | 1.104 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_item_potion(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `stack` | `bytes` | Der Stapel als NBT. |

Ergebnis: `bytes`. Ein NBT-Verbund mit den gespeicherten `contents`, der Liste `base_effects` und der 32-Bit-Ganzzahl `color`. Jeder Effekt hat eine `id`. Fehlt `duration`, in Ticks und mit -1 für unbegrenzt, oder `amplifier`, gilt 0. Fehlt `ambient`, gilt false, bei `show_particles` true und bei `show_icon` derselbe Wert wie bei `show_particles`. `amplifier` ist ein Byte ohne Vorzeichen von 0 bis 255. Leere Bytefolge bei fehlender Komponente oder leerem Stapel.

## trade_price

Berechnet die erste Zahlung nach den Regeln des Handelsmenüs. Ändert weder Angebot noch Vorrat oder Spieler. Liefert beim Laden oder vor dem Aufbau der Gegenstandsregister `wrong_phase`, bei ungültigem Angebot oder Kunden `bad_argument`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 515 | 1.140 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_trade_price(uint64_t ctx, const uint8_t* offer_ptr, size_t offer_len, uint32_t villager, int32_t reputation, int32_t hero, int32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `offer` | `bytes` | Die unbenannte NBT-Liste eines Handelsanbieters mit genau einem Angebot, höchstens 1 MiB. |
| `villager` | `bool` | Den Sonderpreis für den Kunden eines Dorfbewohners neu berechnen. Bei false gilt der gespeicherte Wert. |
| `reputation` | `i32` | Ruf bei diesem Dorfbewohner. Für den gespeicherten Preis 0 verwenden. |
| `hero` | `i32` | Verstärker von Held des Dorfes von 0 bis 255 oder -1 ohne Effekt. Für den gespeicherten Preis -1 verwenden. |

Ergebnis: `i32`. Anzahl der Gegenstände der ersten Zahlung von 1 bis zur Stapelgrenze.

## enchantment_conflicts

Ob die Verzauberungen gleich sind oder eine die andere ausschließt. Gibt beim Laden `wrong_phase` zurück.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 517 | 1.142 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_enchantment_conflicts(uint64_t ctx, uint64_t first, uint64_t second);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `first` | [`handle:registry_entry`](README.md#handles) | Die erste Verzauberung. |
| `second` | [`handle:registry_entry`](README.md#handles) | Die zweite Verzauberung. |

Gibt 1 für ja und 0 für nein zurück.

## enchantment_supports

Ob die Verzauberung nach den aktuellen Regeln auf diesen Gegenstandstyp passt. Gibt beim Laden `wrong_phase` zurück.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 518 | 1.142 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_enchantment_supports(uint64_t ctx, uint64_t enchantment, uint64_t item, uint32_t primary);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `enchantment` | [`handle:registry_entry`](README.md#handles) | Die Verzauberung. |
| `item` | [`handle:registry_entry`](README.md#handles) | Der Gegenstandstyp. |
| `primary` | `bool` | Verlangt zusätzlich, dass der Gegenstand bei der Auswahl nach Stufen zu den primären Gegenständen zählt. |

Gibt 1 für ja und 0 für nein zurück.

## item_enchantment_preview

Wählt Verzauberungen aus, ohne sie anzuwenden oder den Startwert des Spielers zu nutzen. Vorhandene Stufen werden ignoriert. Gibt beim Laden `wrong_phase` und bei fehlendem Tag `not_found` zurück.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 519 | 1.142 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_item_enchantment_preview(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, int32_t cost, int64_t seed, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `stack` | `bytes` | Ein nicht leerer Gegenstandsstapel als NBT mit allen Änderungen an `enchantable`. |
| `cost` | `i32` | Die Kosten in Stufen vor der zufälligen Anpassung, von 1 bis 238609311. |
| `seed` | `i64` | Der Startwert für einen neuen Zufallszahlengenerator nach dem alten Verfahren. |
| `tag` | `str` | Ein Verzauberungstag ohne `#` oder eine leere Zeichenfolge für alle Verzauberungen. |

Ergebnis: `bytes`. Eine NBT-Liste in der Reihenfolge der Auswahl. Jedes Compound enthält `id` als Zeichenkette und `level` vom Typ Int. Die Liste ist leer, wenn keine Verzauberung infrage kommt.

## item_defaults

Die registrierten Standardwerte des Gegenstandstyps, bevor der Stapel Werte überschreibt oder entfernt. Der Aufruf liefert `wrong_phase` in `on_load`, auch beim erneuten Laden des Plugins.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 520 | 1.142 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_item_defaults(uint64_t ctx, uint64_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | Der Gegenstandstyp. |

Ergebnis: `bytes`. Ein binäres NBT-Compound mit vollständigen Komponenten-IDs als Schlüsseln.

## player_drop_slot

Merkt einen Wurf aus dem Inventar des Befehlsabsenders vor. Bei einem leeren Slot gibt der Aufruf `not_found` zurück. Ein zweiter Wurf, eine Vergabe, eine Gegenstandstransaktion oder ein Schreibzugriff auf das Inventar des Absenders führt im selben Aufruf unabhängig von der Reihenfolge zu `conflict`. `denied` kommt bei jedem anderen als dem Befehlsabsender und bei einem gebundenen Gegenstand, `wrong_phase`, wenn der Befehl innerhalb eines anderen Wurfs oder einer Inventaränderung läuft, `stale_handle` bei einem Spieler, der gerade geht, und `budget_exceeded` bei einem für den Aufruf zu großen Stapel. Auch bei einem erfolgreichen Befehl müssen `item_drop` und `entity_spawn` den Wurf zulassen. Er wird mit `changed` abgelehnt, wenn der Absender seit dem Aufruf seine Position, die Welt, den Spielmodus oder den ausgewählten Slot gewechselt oder ein Menü geöffnet oder geschlossen hat, auch durch den Befehl selbst. Siehe `player_drop_result`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 582 | 1.169 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_drop_slot(uint64_t ctx, uint64_t player, int64_t request, uint32_t slot, int32_t amount, uint32_t scatter);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler, der diesen Befehl ausführt. |
| `request` | `i64` | Eine positive Zahl, die das Plugin wählt, um das Ergebnis zuzuordnen. Die erneute Verwendung derselben Zahl verhindert keinen weiteren Wurf. |
| `slot` | `u32` | Ein Inventarslot von 0 bis 40, einschließlich der Rüstungsslots und der Nebenhand. |
| `amount` | `i32` | Die zu entnehmende Anzahl. Gib mindestens einen Gegenstand an. Entnommen werden höchstens so viele, wie vorhanden sind. Änderungen am vorgesehenen Gegenstand ändern diese Anzahl nicht. |
| `scatter` | `bool` | Bei true fliegt der Gegenstand in eine zufällige Richtung, bei false in Blickrichtung des Spielers. |

Gibt bei Erfolg 0 zurück.

## player_drop_stack

Merkt einen neuen Stapel vor, den der Befehlsabsender wirft, ohne dass etwas aus seinem Inventar entnommen wird. Teilt sich das Limit mit `player_drop_slot` und verwendet dieselben Prüfungen. Ein erfolgreicher Aufruf stellt die Anfrage nur in die Warteschlange.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 583 | 1.169 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_drop_stack(uint64_t ctx, uint64_t player, int64_t request, const uint8_t* stack_ptr, size_t stack_len, uint32_t scatter);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler, der diesen Befehl ausführt. |
| `request` | `i64` | Eine positive Zahl, die das Plugin wählt, um das Ergebnis zuzuordnen. Die erneute Verwendung derselben Zahl verhindert keinen weiteren Wurf. |
| `stack` | `bytes` | Ein unbenanntes Compound-Tag für einen Gegenstand mit höchstens 262144 Byte. Die Menge darf die maximale Stapelgröße nicht überschreiten. |
| `scatter` | `bool` | Bei true fliegt der Gegenstand in eine zufällige Richtung, bei false in Blickrichtung des Spielers. |

Gibt bei Erfolg 0 zurück.

## item_compost_chance

Die Wahrscheinlichkeit von 0 bis 1, dass ein einzelner Gegenstand eines Stapels einem Komposter eine Schicht hinzufügt. Sie richtet sich nach der Komponente `compostable` des Stapels und den geladenen Datenpaketen. Ein Komposter mit 7 oder mehr Schichten nimmt nichts an, daher ist sie dort 0. Gibt `not_found` für einen leeren Stapel oder einen Gegenstand zurück, den Komposter nicht annehmen, `unsupported`, wenn ein Datenpaket die Wahrscheinlichkeit von mehr als dem Blockzustand des Komposters abhängig macht, `bad_argument` für einen ungültigen Stapel oder Zustand und `wrong_phase` während des Ladens. Fehlerhaftes NBT oder zusätzliche Bytes danach ergeben `bad_layout`. Nur Komposterzustände sind gültig. Berechnungen und Regeln mit mehr als 256 Anbieterschritten ergeben ebenfalls `unsupported`, ebenso ein benanntes Prädikat, ein `uniform` oder `binomial`, dessen Grenzen oder Versuche selbst ausgelost werden, und ein `binomial`, dessen `p` keine einfache Zahl ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 609 | 1.176 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_item_compost_chance(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t state, double* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `stack` | `bytes` | Der Gegenstandsstapel als NBT. |
| `state` | `u32` | Der Blockzustand des Komposters. In Vanilla gewinnt ein leerer immer die erste Schicht. |

Ergebnis: `f64`. Die Wahrscheinlichkeit. 0 steht auch für einen Gegenstand, den Komposter annehmen, ohne je eine Schicht zu gewinnen.

## item_parse

Liest einen Gegenstand in der Schreibweise von Befehlen, etwa `minecraft:stick[max_stack_size=5]`. Was danach kommt, wird nicht gelesen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1516 | 1.900 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_item_parse(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `text` | `str` | Der Text. |

Ergebnis: `bytes`. Ein NBT-Compound: `item`, ein Stapel mit einem Stück, und `read`, wie viele UTF-16-Einheiten des Texts er belegt, oder stattdessen `error`, der Fehler auf Englisch in den Worten eines Befehls.

## menu_info

Das geöffnete Menü eines Spielers mit den Änderungen dieses Aufrufs. Auch sein eigenes Inventar ist eines, mit der Nummer 0.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1525 | 1.900 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_info(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |

Ergebnis: `bytes`. Ein NBT-Compound: `number`, bei jedem Öffnen eine andere, `id`, die Container-ID in Paketen, 0 für das eigene, `last_id`, die letzte eines Menüs dieses Spielers, auf die die nächste folgt, von 1 bis 100, `menu`, die ID des Menütyps, `inventory` für das eigene oder `mount` für das eines Tiers, `size`, die Slots oberhalb der eigenen, `slots`, alle Slots, und `title`. Sofern vorhanden: `container`, der eigene des Plugins, `world` und `pos` seines Blocks, `entity`, `of`, die ID des Block- oder Entitätstyps, `name`, die Eingabe in einem Amboss, und `offers`, was ein Händler verkauft. `keeps` ist 1, wenn der Inhalt beim Schließen im Menü bleibt, statt an den Spieler zurückzugehen.

## inventory_find

Das Inventar von allem, was eines hat. Was hineingelegt wird, gilt mit der Rückkehr des Aufrufs. `not_found`, wenn es keines gibt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1526 | 1.900 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_inventory_find(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `holder` | `bytes` | Ein NBT-Compound mit einem dieser Handles: `player`, `ender_chest` eines Spielers, `menu` eines Spielers mit allen Slots des Geöffneten und dem Cursor zuletzt, `quiet_menu` mit denselben Slots, wobei ein Tisch aus dem Hineingelegten nichts herstellt, `entity`, `equipment` einer Entität mit 8 Slots von der Haupthand bis zum Sattel oder `quiet_equipment` mit denselben Slots, wobei niemand das Anlegen hört. Oder `container`, die Nummer eines eigenen Containers dieses Plugins, den jemand geöffnet hat, oder `block`, seine Position, mit seiner `world`. |

Ergebnis: [`handle:inventory`](README.md#handles). Das Inventar für diesen Aufruf.

## inventory_read

Alle Slots eines Inventars auf einmal.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1527 | 1.900 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_inventory_read(uint64_t ctx, uint64_t inventory, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Das Inventar. |

Ergebnis: `bytes`. Eine NBT-Liste mit einem Gegenstandsstapel für jeden Slot und einem leeren Compound für einen leeren.

## menu_open

Öffnet mit der Rückkehr des Aufrufs ein Menü für einen Spieler, wenn kein `container_open`-Handler es abbricht. Klicks bewegen Gegenstände darin wie in jedem anderen. Spieler, die denselben Container öffnen, teilen ihn. Er verschwindet, sobald der letzte ihn schließt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1528 | 1.900 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_open(uint64_t ctx, uint64_t player, const uint8_t* menu_ptr, size_t menu_len, const uint8_t* title_ptr, size_t title_len, const uint8_t* over_ptr, size_t over_len, const uint8_t* items_ptr, size_t items_len, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `menu` | `str` | Die ID des Menütyps oder leer, um nach dem Block oder der Entität zu gehen. |
| `title` | `bytes` | Der Titel als NBT-Textkomponente oder leer für den üblichen. |
| `over` | `bytes` | Was es zeigt, wie bei `inventory_find`: `player`, `ender_chest`, `entity`, `block` oder `container`, für einen neuen mit einer beliebigen Nummer nach Wahl des Plugins. Leer für ein eigenständiges Menü wie einen Amboss. `station`, eine Position in der Welt des Spielers, ist dasselbe an diesem Block. Es schließt sich, wenn der Spieler sich entfernt, außer `stay` ist 1. Mit `keep` 1 gehört der Inhalt der eigenen Slots weiter dem Plugin, und der Spieler erhält ihn beim Schließen nicht zurück. `id`, von 1 bis 100, ist die Container-ID anstelle der nächsten. `offers`, eine Liste wie bei `menu_set_offers`, ergibt ein Händlermenü, das sie verkauft. |
| `items` | `bytes` | Womit ein neuer Container oder ein eigenständiges Menü beginnt, in der Form von `inventory_read`, oder leer für nichts. |

Ergebnis: `i64`. Die Nummer des Menüs, die `menu_info` enthält, sobald es geöffnet ist.

## menu_close

Schließt mit der Rückkehr des Aufrufs das geöffnete Menü eines Spielers. Ist keines offen, schließt es sein eigenes Inventar, falls es auf dem Bildschirm ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1529 | 1.900 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_close(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |

Gibt bei Erfolg 0 zurück.

## menu_set_title

Ändert den Titel des geöffneten Menüs eines Spielers, das dafür erneut gesendet wird.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1530 | 1.900 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_set_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `title` | `bytes` | Der Titel als NBT-Textkomponente. |

Gibt bei Erfolg 0 zurück.

## menu_refresh

Sendet einem Spieler sein Inventar und das geöffnete Menü vollständig erneut.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1531 | 1.900 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_refresh(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |

Gibt bei Erfolg 0 zurück.

## menu_property

Eine der Zahlen, die ein Menü neben seinen Gegenständen zeigt, etwa wie weit der Pfeil eines Ofens ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1532 | 1.900 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_property(uint64_t ctx, uint64_t player, int32_t property, int32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `property` | `i32` | Ihr Platz wie im Protokoll. Ein Amboss hat drei weitere: 1 ist die Anzahl der Gegenstände für die Reparatur, 2 die niedrigsten zu hohen Kosten und 3, ob Verzauberungen ihre höchste Stufe überschreiten dürfen. |

Ergebnis: `i32`. Die Zahl, 0, wenn das Menü dort keine hat.

## menu_set_property

Ändert eine dieser Zahlen. In einem Menü, das sie behält, etwa bei den Kosten eines Ambosses, der Seite eines Lesepults, den Effekten eines Leuchtfeuers oder den Slots eines Crafters, zählt sie. In jedem anderen sieht nur der Spieler sie, bis der Server das nächste Mal seine eigene sendet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1533 | 1.900 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_set_property(uint64_t ctx, uint64_t player, int32_t property, int32_t value);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `property` | `i32` | Ihr Platz wie bei `menu_property`. |
| `value` | `i32` | Die Zahl. |

Gibt bei Erfolg 0 zurück.

## container_revision

Sagt, ob sich einer der Container dieses Plugins geändert hat, ohne ihn zu lesen. `not_found`, wenn niemand ihn geöffnet hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1537 | 1.900 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_container_revision(uint64_t ctx, int64_t container, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `container` | `i64` | Seine Nummer. |

Ergebnis: `i64`. Eine Zahl, die mit jeder Änderung steigt.

## item_upgrade

Ein von einer älteren Minecraft-Version gespeicherter Gegenstandsstapel in der Form dieser Version. `bad_argument` für einen nicht lesbaren.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1538 | 1.900 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_item_upgrade(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `item` | `bytes` | Der Gegenstandsstapel als NBT in der Form jener Version. |
| `version` | `i32` | Die Datenversion jener Version, etwa 3700 für 1.20.4. |

Ergebnis: `bytes`. Der Gegenstandsstapel als NBT.

## menu_set_offers

Ändert, was ein vom Plugin mit `offers` geöffnetes Händlermenü verkauft. `unsupported` für jedes andere.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1548 | 1.900 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_set_offers(uint64_t ctx, uint64_t player, const uint8_t* offers_ptr, size_t offers_len, uint32_t show);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `offers` | `bytes` | Eine NBT-Liste von Angeboten, jedes wie bei einem Dorfbewohner gespeichert. |
| `show` | `bool` | Ob der Spieler sie jetzt sieht. Die Bezahlung wird in jedem Fall damit verglichen. |

Gibt bei Erfolg 0 zurück.

## item_to_packet

Ein Gegenstandsstapel in der Form eines Pakets an einen Client, für ein vom Plugin geschriebenes: die Anzahl und, wenn sie nicht 0 ist, die Nummer des Gegenstands und seine übrigen Daten. `bad_argument` für einen nicht lesbaren.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1620 | 1.900 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_item_to_packet(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `item` | `bytes` | Der Gegenstandsstapel als NBT oder keine Bytes für keinen. |

Ergebnis: `bytes`. Seine Bytes im Paket.

## item_from_packet

Der Gegenstandsstapel an einer Stelle eines Pakets an einen Client. `bad_argument`, wenn dort keiner ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1621 | 1.900 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_item_from_packet(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `data` | `bytes` | Die Bytes des Pakets ab dem Gegenstandsstapel. Danach kann mehr folgen. |

Ergebnis: `bytes`. Ein NBT-Compound: `item`, der Gegenstandsstapel als NBT, ausgelassen, wenn es keinen gibt, und `size`, wie viele der Bytes er belegt.

## menu_leave

Schließt mit der Rückkehr des Aufrufs das geöffnete Menü eines Spielers, ohne es dem Client mitzuteilen. Er zeigt es weiter, bis an seiner Stelle ein anderes geöffnet wird, sodass der Mauszeiger bleibt, wo er ist, oder bis `menu_close`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1622 | 1.900 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_leave(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |

Gibt bei Erfolg 0 zurück.
