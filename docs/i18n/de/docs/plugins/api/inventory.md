---
title: Inventare und Gegenstände
description: Inventare lesen und ändern, Gegenstände erstellen und Menüs ohne zugehörigen Block öffnen.
---

# Inventare und Gegenstände

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Zugriff auf Inventare per Handle, virtuelle Container und Gegenstandsstapel im NBT-Format.

## inventory_size

Wie viele Slots ein Inventar hat.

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

Der Gegenstandsstapel in einem Slot.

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

Legt einen Gegenstandsstapel in einen Slot. Gibt `denied` bei einer schreibgeschützten Momentaufnahme wie `inventory_click` zurück und `conflict` beim Zugriff auf ein Spielerinventar nach `player_grant_items` im selben Aufruf.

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

## item_parse

Leser en gjenstand skrevet som i en kommando, for eksempel `minecraft:stick[max_stack_size=5]`. Det som kommer etter den, leses ikke.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 516 | 1.31 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_item_parse(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `text` | `str` | Teksten. |

Ergebnis: `bytes`. En NBT-samling: `item`, en stabel med én, og `read`, hvor mange UTF-16-enheter av teksten den tar, eller ellers `error`, hva som er galt med den på engelsk, slik en kommando sier det.

## menu_info

Menyen en spiller har åpen, med det dette kallet har endret på den. Spillerens eget inventar er også en, med tallet 0.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 525 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_info(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Ergebnis: `bytes`. En NBT-samling: `number`, et nytt for hver åpning, `id`, beholder-ID-en som pakkene har, 0 for spillerens eget, `last_id`, den siste en av menyene deres hadde, som den neste følger etter, fra 1 til 100, `menu`, ID-en til menytypen, `inventory` for spillerens eget eller `mount` for et dyrs, `size`, plassene over spillerens egne, `slots`, alle sammen, og `title`. De den har: `container`, pluginens egen, `world` og `pos` for blokken, `entity`, `of`, ID-en til blokken eller enhetstypen, `name`, det som er skrevet i en ambolt, og `offers`, det en handelsmann selger.

## inventory_find

Inventaret til alt som har et. Det som legges i det, gjelder når kallet er ferdig. `not_found` hvis det ikke finnes.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 526 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_inventory_find(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `holder` | `bytes` | En NBT-samling med én av disse, en referanse: `player`, `ender_chest` for en spiller, `menu` for en spiller, som har alle plassene i det spilleren har åpent og pekeren sist, eller `quiet_menu`, de samme plassene, der et bord ikke lager noe av det som legges i, `entity`, `equipment` for en enhet, 8 plasser fra hovedhånden til salen, eller `quiet_equipment`, de samme plassene, der ingen hører det som tas på. Eller `container`, tallet til en av pluginens egne som noen har åpen, eller `block`, posisjonen, med `world`. |

Ergebnis: [`handle:inventory`](README.md#handles). Inventaret, for dette kallet.

## inventory_read

Alle plassene i et inventar på én gang.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 527 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_inventory_read(uint64_t ctx, uint64_t inventory, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventaret. |

Ergebnis: `bytes`. En NBT-liste med en gjenstandsstabel for hver plass, og en tom samling for en som er tom.

## menu_open

Åpner en meny for en spiller når kallet er ferdig, hvis ikke en `container_open`-behandler avbryter det. Klikk flytter gjenstander i den som i alle andre. Spillere som åpner samme beholder, deler den, og den er borte når den siste lukker den.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 528 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_open(uint64_t ctx, uint64_t player, const uint8_t* menu_ptr, size_t menu_len, const uint8_t* title_ptr, size_t title_len, const uint8_t* over_ptr, size_t over_len, const uint8_t* items_ptr, size_t items_len, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `menu` | `str` | ID-en til menytypen, eller tom for å gå etter blokken eller enheten. |
| `title` | `bytes` | Tittelen som en NBT-tekstkomponent, eller tom for menyens egen. |
| `over` | `bytes` | Hva den viser, som for `inventory_find`: `player`, `ender_chest`, `entity`, `block` eller `container`, med et tall pluginen velger for en ny. Tom for en meny som virker av seg selv, slik som en ambolt. `station`, en posisjon i spillerens verden, er det samme ved den blokken, og den lukkes langt derfra hvis ikke `stay` er 1. Med `keep` lik 1 forblir det som ligger i menyens egne plasser pluginens, og spilleren får det ikke tilbake når den lukkes. `id`, fra 1 til 100, er beholder-ID-en den får i stedet for den neste. `offers`, en liste som `menu_set_offers` tar, er menyen til en handelsmann som selger dem. |
| `items` | `bytes` | Det en ny beholder eller en meny som virker av seg selv, starter med, slik `inventory_read` gir det, eller tom for ingenting. |

Ergebnis: `i64`. Tallet til menyen, som `menu_info` har når den er åpen.

## menu_close

Lukker menyen en spiller har åpen når kallet er ferdig. Er ingen åpen, lukkes spillerens eget inventar hvis det er på skjermen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 529 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_close(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Gibt bei Erfolg 0 zurück.

## menu_set_title

Endrer tittelen på menyen en spiller har åpen, som sendes til spilleren på nytt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 530 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_set_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `title` | `bytes` | Tittelen, som en NBT-tekstkomponent. |

Gibt bei Erfolg 0 zurück.

## menu_refresh

Sender en spiller alt i inventaret og menyen de har åpen på nytt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 531 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_refresh(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Gibt bei Erfolg 0 zurück.

## menu_property

Et av tallene en meny viser utenom gjenstandene, for eksempel hvor langt pilen i en smelteovn er kommet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 532 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_property(uint64_t ctx, uint64_t player, int32_t property, int32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `property` | `i32` | Plassen, som i protokollen. En ambolt har tre til: 1 er hvor mange gjenstander reparasjonen tar, 2 den laveste kostnaden som er for høy, og 3 om fortryllelser kan gå over sitt høyeste nivå. |

Ergebnis: `i32`. Tallet, 0 hvis menyen ikke har noe der.

## menu_set_property

Endrer et av disse tallene. I en meny som holder på det, slik som kostnaden på en ambolt, siden i en lesepult, effektene i et fyrlys eller plassene i en fabrikator, gjelder det. I andre er det bare spilleren som ser det, til serveren neste gang sender sitt eget.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 533 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_set_property(uint64_t ctx, uint64_t player, int32_t property, int32_t value);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `property` | `i32` | Plassen, slik `menu_property` har den. |
| `value` | `i32` | Tallet. |

Gibt bei Erfolg 0 zurück.

## container_revision

Forteller om en av pluginens beholdere er endret, uten å lese den. `not_found` hvis ingen har den åpen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 537 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_container_revision(uint64_t ctx, int64_t container, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `container` | `i64` | Tallet til beholderen. |

Ergebnis: `i64`. Et tall som vokser for hver endring.

## item_upgrade

En gjenstandsstabel som en eldre versjon av Minecraft lagret, slik denne lagrer den. `bad_argument` for en som ikke kan leses.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 538 | 1.31 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_item_upgrade(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `item` | `bytes` | Gjenstandsstabelen som NBT, i den formen den versjonen hadde. |
| `version` | `i32` | Dataversjonen til den versjonen, for eksempel 3700 for 1.20.4. |

Ergebnis: `bytes`. Gjenstandsstabelen som NBT.

## menu_set_offers

Endrer hva menyen til en handelsmann selger, der pluginen åpnet den med `offers`. `unsupported` for alle andre.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 548 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_set_offers(uint64_t ctx, uint64_t player, const uint8_t* offers_ptr, size_t offers_len, uint32_t show);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `offers` | `bytes` | En NBT-liste med tilbud, hvert slik en landsbyboers lagres. |
| `show` | `bool` | Om spilleren ser dem nå. Betalingen sjekkes mot dem uansett. |

Gibt bei Erfolg 0 zurück.

## item_to_packet

En gjenstandsstabel slik en pakke til en klient har den, for en pakke som en plugin skriver: hvor mange, og hvis det ikke er 0 gjenstandens nummer og det den har utover det. `bad_argument` for en som ikke kan leses.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 620 | 1.31 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_item_to_packet(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `item` | `bytes` | Gjenstandsstabelen som NBT, eller ingen byte for ingen. |

Ergebnis: `bytes`. Bytene dens i pakken.

## item_from_packet

Gjenstandsstabelen som en pakke til en klient har på et sted. `bad_argument` der det ikke er noen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 621 | 1.31 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_item_from_packet(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `data` | `bytes` | Bytene i pakken fra gjenstandsstabelen og utover. Det kan komme mer etter den. |

Ergebnis: `bytes`. En NBT-compound: `item`, gjenstandsstabelen som NBT, utelatt for ingen, og `size`, hvor mange av bytene den tok.

## menu_leave

Lukker menyen en spiller har åpen når kallet er ferdig, uten å si fra til klienten. Den fortsetter å vise menyen til en annen åpnes i stedet, så musepekeren blir der den er, eller til `menu_close`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 622 | 1.31 | server | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_menu_leave(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Gibt bei Erfolg 0 zurück.
