---
title: Ereignisse
description: Alle Ereignisse, die ein Plugin verarbeiten kann, etwa der Beitritt eines Spielers oder der Abbau eines Blocks. Zu jedem Ereignis siehst du die Felder und ob es sich abbrechen lässt.
---

# Ereignisse

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Abonniere mit `event_subscribe` jede Kombination aus Ereignis und Priorität nur einmal. Bei `CallKind.event` ist die Ereignis-ID das Ziel des Callbacks. Abonniert das Plugin dasselbe Ereignis mit mehreren Prioritäten, enthalten die unteren 32 Bits weiterhin die ID und die oberen 32 Bits die um eins erhöhte Priorität. Bei gleicher Priorität richtet sich die Reihenfolge zuerst nach den Abhängigkeiten und dann nach der ID. Das SDK führt passende Handler in der Reihenfolge der Plugin-Felder aus.

Der Handler liest die Felder mit `invocation_input` als NBT-Compound mit Feldnamen als Schlüsseln. Mit `event_set_field` ändert er veränderbare Felder, mit `event_cancel` bricht er ein abbrechbares Ereignis ab. Die Weitergabe läuft trotzdem weiter. Spätere Handler können den Abbruch bis zur schreibgeschützten Phase `observe` rückgängig machen.

Feldtypen entsprechen NBT-Tags. Ganzzahlen, Gleitkommazahlen und boolesche Werte verwenden ihre jeweiligen Tags (boolesche Werte als Byte), Handles einen Long, `str` einen String, `text` eine Textkomponente, `item` einen Compound für einen Gegenstandsstapel, `nbt` einen Compound, `block_pos` ein Array aus 3 Integern, `vec3` eine Liste aus 3 Double-Werten und `list:` eine Liste. Optionale Felder ohne Wert entfallen.

## status_ping

Ein Client hat den Serverstatus für die Serverliste abgefragt. Änderungen an den Feldern ändern die Antwort.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | net | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Die Verbindung, über die der Ping einging. |
| `protocol` | `u32` | ja | Die vom Client angegebene Protokollversion. Wenn du sie änderst, legst du damit die Protokollnummer in der Statusantwort fest. |
| `motd` | `text` | ja | Die Nachricht des Tages. |
| `online` | `i32` | ja | Die angezeigte Spielerzahl. |
| `max_players` | `i32` | ja | Die angezeigte maximale Spielerzahl. |
| `version_name` | `str` | ja | Der angezeigte Versionsname. |

## pre_auth

Ein Client hat die Anmeldung begonnen. Die Authentifizierung steht noch aus. Ein Abbruch lehnt die Anmeldung mit dem angegebenen Grund ab.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | net | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Die Verbindung. |
| `name` | `str` | nein | Der vom Client angegebene Name. |
| `address` | `str` | nein | Die Adresse des Clients, hinter einem Proxy die weitergeleitete Adresse. |
| `reason` | `text` | ja | Bei einem Abbruch der Grund für die Ablehnung. |

## configuration_start

Eine Verbindung ist nach der Anmeldung oder nach einer Rückkehr zur Konfiguration in die Konfigurationsphase eingetreten.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 2 | 1.0 | net | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Die Verbindung. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |

## player_join

Ein Spieler ist dem Server beigetreten und befindet sich in der Welt. Bei Spielern, die während eines Hot Restarts übernommen wurden, tritt stattdessen `hot_restart_adopt` ein.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 3 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `message` | `text` | ja | Die Beitrittsnachricht. Lass das Feld weg, um keine Nachricht zu senden. Optional. |

## player_quit

Ein Spieler hat den Server verlassen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `message` | `text` | ja | Die Abschiedsnachricht. Lass das Feld weg, um keine Nachricht zu senden. Optional. |
| `cause` | [`enum:QuitCause`](types.md#quitcause) | nein | Warum diese Sitzung endete. Seit 1.99. |

## player_kick

Ein Spieler soll vom Server geworfen werden. Bei einem Abbruch bleibt er verbunden.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `reason` | `text` | ja | Der Grund, den der Spieler sieht. |

## player_move_block

Ein Spieler hat sich auf eine andere Blockposition bewegt. Der Server ruft die Listener nur für Bewegungen auf, die er akzeptieren würde. Bei einem Abbruch lehnt er die Bewegung wie gewohnt ab. Er setzt den Spieler zurück und dessen Geschwindigkeit auf null. Bereits eingetretene Folgen bleiben bestehen. Dazu zählen erneut gesendete Daten zum tragenden Block, Schrittgeräusche, Spielereignisse, Sprünge, das Zurücksetzen der Fallhöhe und die zur Prüfung geladenen Chunks.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 6 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `from` | `block_pos` | nein | Der Block, den der Spieler verlassen hat. |
| `to` | `block_pos` | nein | Der Block, den der Spieler betreten hat. |
| `cause` | [`enum:MoveCause`](types.md#movecause) | nein | Der Grund für die Bewegung. |

## player_teleport

Ein Spieler wird gleich teleportiert.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 7 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `from` | `vec3` | nein | Die aktuelle Position des Spielers. |
| `to` | `vec3` | ja | Das Ziel. |
| `to_world` | [`handle:world`](README.md#handles) | ja | Die Zielwelt des Spielers. |
| `cause` | [`enum:TeleportCause`](types.md#teleportcause) | nein | Der Grund für die Teleportation. |
| `relatives` | [`enum:TeleportRelative`](types.md#teleportrelative) | nein | Die ursprünglichen Flags für relative Werte. Die Koordinaten in `to` sind immer absolut. |

## player_change_world

Ein Spieler hat die Welt gewechselt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 8 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `from` | [`handle:world`](README.md#handles) | nein | Die Welt, die der Spieler verlassen hat. |
| `to` | [`handle:world`](README.md#handles) | nein | Die Welt, in der sich der Spieler jetzt befindet. |

## player_respawn

Ein Spieler respawnt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 9 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `world` | [`handle:world`](README.md#handles) | ja | Die Welt, in der der Spieler respawnt. |
| `at` | `vec3` | ja | Die Respawn-Position des Spielers. |
| `reason` | `str` | nein | Ursprünglicher Grund (`bed`, `anchor`, `forced`, `default`, `end`). |

## player_chat

Ein Spieler hat eine signierte Chatnachricht gesendet. Du kannst die Zustellung verhindern oder die Nachricht mit der Vanilla-Filtermaske maskieren. Damit die Signatur gültig bleibt, kannst du den Inhalt nicht ändern (D45).

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 10 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `message` | `str` | nein | Die Nachricht. |
| `filter_mask` | `nbt` | ja | Vanilla-Filtermaske mit `type` und bei teilweiser Maskierung auch `mask` als Long-Array. Optional. |
| `excluded_recipients` | [`list:handle:player`](README.md#handles) | ja | Handles der Spieler, die diese Nachricht nicht erhalten dürfen. Fehlt die Liste oder ist sie leer, wird niemand ausgeschlossen. Eine neue Liste ersetzt alle bisherigen Ausschlüsse. Auch der Absender kann ausgeschlossen werden. Doppelte oder veraltete Handles und Handles anderer Entitäten bleiben wirkungslos. Optional. |

## command_preprocess

Ein Befehl wird gleich ausgeführt, entweder von einem Spieler in seiner Region oder von der Konsole an der Synchronisationsbarriere. Änderungen am Feld `command` der Konsole erfordern `console`. Ohne diese Berechtigung liefert der Aufruf `missing_capability`.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der den Befehl gesendet hat. Bei Konsolenbefehlen entfällt dieses Feld. Optional. |
| `command` | `str` | ja | Der Befehl ohne den vom Spieler eingegebenen Schrägstrich `/`. Beginnt er nach einer Änderung mit `/`, wird er nur ausgeführt, wenn ein Plugin einen entsprechenden Befehl wie `//set` registriert hat. Andernfalls wird er verworfen. |

## player_interact_block

Ein Spieler hat einen Gegenstand auf einen Block angewendet oder den Block mit leerer Hand angeklickt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 12 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Block. |
| `face` | [`enum:Face`](types.md#face) | nein | Die angeklickte Blockseite. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die verwendete Hand. |
| `item` | `item` | nein | Der Gegenstand in der Hand. Entfällt bei leerer Hand. Optional. |
| `use_block` | `bool` | ja | Erlaubt dem angeklickten Block zu reagieren, etwa ein Menü zu öffnen. Vorgabe ist `true`. Wenn der Klick fortgesetzt wird, kann eine Live-Instanz ihn weiterhin verarbeiten und ihr Menü öffnen. |
| `use_item` | `bool` | ja | Erlaubt dem Block, den gehaltenen Gegenstand zu verwenden, und dem Gegenstand, zu wirken oder platziert zu werden. Vorgabe ist `true`. |

## player_interact_entity

Ein Spieler hat einen Gegenstand auf eine Entität angewendet oder sie mit leerer Hand angeklickt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 13 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die verwendete Hand. |
| `drop_leads` | `bool` | ja | Ob die bei diesem Klick gelösten Leinen als Gegenstände herunterfallen. Standardwert ist `true`. Mit `false` verhinderst du das Fallenlassen, ohne den Klick abzubrechen. Seit 1.110. |

## block_break

Ein Spieler hat einen Block abgebaut. Bei Abbruch bleibt der Block erhalten. Der Abbau lässt sich nicht abbrechen, wenn er einen Block aktualisiert, den ein Plugin über `block_rules` verwaltet. Dasselbe gilt, wenn eine dadurch ausgelöste Fortschrittsbelohnung eine unumkehrbare Aktion ausführt, etwa einen Plugin-Befehl oder eine Änderung an einem anderen Spieler oder einer anderen Entität. Dann ist der Block bereits entfernt und die Belohnungsfunktion ausgeführt, sodass `event_cancel` den Status `denied` zurückgibt. `drops` und `xp` lassen sich weiterhin ändern, sofern von der jeweiligen Art noch nichts erschienen ist. Sind etwa schon Gegenstände aus einer Truhe oder Erfahrungspunkte aus einem Ofen erschienen, gibt `event_set_field` für das betreffende Feld `denied` zurück.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 14 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Block. |
| `state` | `u32` | nein | Die Laufzeit-ID des Blockzustands. |
| `drops` | `list:item` | ja | Die fallengelassene Beute. |
| `xp` | `i32` | ja | Die abgegebenen Erfahrungspunkte. |
| `input_flags` | `i32` | nein | Die letzten vom Client im Tick des Blockabbaus gemeldeten Bewegungseingaben, auch bei Folgeaktionen: vorwärts 1, rückwärts 2, links 4, rechts 8, springen 16, schleichen 32, sprinten 64. Nicht definierte höhere Bits werden gelöscht. Dies sind Eingaben, keine physischen Tastencodes oder Belege für eine Bewegung. Optional. |

## block_place

Ein Spieler platziert einen Block. Das Ereignis tritt ein, bevor der Server den Block setzt oder den Gegenstand verbraucht. Bei Abbruch bleiben die Welt und der gehaltene Stapel unverändert.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 15 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Position des platzierten Blocks. |
| `state` | `u32` | ja | Die Laufzeit-ID des Blockzustands. |
| `against` | `block_pos` | nein | Der Block, an dem der neue Block platziert wurde. |

## item_drop

Ein Spieler lässt einen Gegenstand fallen. Bei einem Abbruch bleibt der Gegenstand an seinem Platz. Im Kreativmodus entsteht beim Fallenlassen ein neuer Gegenstand. Ein Abbruch fügt dem Inventar daher nichts hinzu.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `item` | `item` | ja | Der fallen gelassene Stapel. |

## item_pickup

Ein Spieler ist im Begriff, eine Gegenstandsentität aufzusammeln.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 17 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Gegenstandsentität. |
| `item` | `item` | nein | Der Stapel der Gegenstandsentität. |
| `remaining` | `i32` | nein | Wie viele Gegenstände mit dem Inventar vor dem ersten Handler am Boden bleiben würden. Seit 1.108. |
| `show_pickup` | `bool` | ja | Ob beim Aufsammeln des ganzen Stapels alle Spieler, die den Gegenstand sehen, die Animation erhalten. Anfangs true. Clients spielen das Geräusch beim Aufsammeln mit ihr ab. Seit 1.108. |

## item_consumed

Ein Spieler hat etwas gegessen oder getrunken. Bei einem Abbruch behält er den Gegenstand und die Wirkung bleibt aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `item` | `item` | nein | Der Gegenstandsstapel. |

## inventory_click

Ein Spieler hat in einen geöffneten Behälter oder in sein Inventar geklickt. Das gilt auch für virtuelle Behälter.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 19 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `inventory` | [`handle:inventory`](README.md#handles) | nein | Das offene Inventar. |
| `slot` | `i32` | nein | Der Slot oder -999 für einen Klick außerhalb des Fensters. |
| `button` | `i32` | nein | Die Maustaste oder Taste der Schnellzugriffsleiste. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nein | Die mit dem Klick ausgeführte Aktion. |
| `carried` | `item` | nein | Der Stapel am Mauszeiger. Entfällt bei leerem Stapel. Optional. |
| `reserved_view` | `i64` | nein | Die Ansichtsnummer des reservierten Menüs. Seit 1.62. Optional. |
| `reserved_by` | `str` | nein | Das Plugin, dem die reservierte Ansicht gehört. Seit 1.62. Optional. |
| `loot_prepare` | `bool` | nein | Beim zweiten Aufruf `true`. Nur der Besitzer erhält diesen Aufruf, sobald die übrigen Prüfungen erfolgreich waren. Seit 1.62. Optional. |
| `loot_approve` | `bool` | ja | Nur der Besitzer kann den Klick genehmigen. Er muss bei beiden Aufrufen `true` setzen und kann die Genehmigung mit `false` zurücknehmen. Seit 1.62. Optional. |

## container_open

Ein Spieler öffnet einen Container.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 20 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Block des Containers. Bei Containern ohne Block, etwa dem einer Entität, entfällt dieses Feld. Optional. |
| `inventory` | [`handle:inventory`](README.md#handles) | nein | Das Inventar des Containers. |
| `reserved_by` | `str` | nein | Das Plugin, das diesen ungeöffneten Behälter reserviert hat. Seit 1.62. Optional. |
| `loot_action` | [`enum:LootAction`](types.md#lootaction) | ja | Nur der Besitzer kann `roll` (Beute auswürfeln lassen) oder `resume` (eine gespeicherte Ansicht fortsetzen) anfordern. Mit `none` nimmt er die Anforderung zurück. Seit 1.62. Optional. |
| `loot_result` | [`enum:LootAction`](types.md#lootaction) | nein | Nur der Besitzer erhält das Ergebnis. Bei `resume` ist das Inventar leer, bei `roll` enthält es die neue Beute. Seit 1.62. Optional. |

## container_close

Ein Spieler hat einen Container geschlossen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `inventory` | [`handle:inventory`](README.md#handles) | nein | Das Inventar des Containers. |

## craft_item

Ein Spieler entnimmt das Ergebnis eines Handwerksvorgangs.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 22 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `recipe` | `str` | nein | Die ID des Rezepts. |
| `result` | `item` | ja | Das Ergebnis. |
| `grid` | `nbt` | nein | Eingabestapel zu Beginn dieses Durchgangs. Schlüssel sind die zeilenweise ab null nummerierten Slots. Leere Slots entfallen. |
| `width` | `i32` | nein | Breite des Handwerksfelds, 2 im Inventar oder 3 an der Werkbank. |
| `batch` | `i32` | nein | Nummer des Durchgangs bei diesem Klick, beginnend bei eins. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nein | Die Aktion des Klicks. |
| `button` | `i32` | nein | Die Maustaste oder Taste der Schnellzugriffsleiste. |

## entity_spawn

Eine Entität kommt gleich in eine Welt, unabhängig vom Auslöser. Ein Abbruch hält sie fern. Sie ist noch nicht da. Nur die Handler des Ereignisses können sie lesen, und was sie anfordern, geschieht, sobald sie da ist. Was mit einem gespeicherten Chunk oder einem Spieler zurückkehrt, was durch ein Portal kommt und Spieler selbst lösen das Ereignis nicht aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 23 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | nein | Warum die Entität spawnt. |
| `parent` | [`handle:entity`](README.md#handles) | nein | Bei der Verdopplung eines Shulkers gesetzt: der ursprüngliche Shulker, der sich bereits teleportiert hat. Ein Abbruch verhindert das Duplikat und lässt den Shulker am Ziel. Spätere Versionen können es auch bei anderen Entitäten setzen, prüfe daher den Typ der Entität. Optional. |
| `orb_source` | [`enum:OrbSource`](types.md#orbsource) | nein | Wofür diese neue Erfahrungskugel vergeben wurde, falls bekannt. Seit 1.114. Spätere Versionen können es für andere Kugeln setzen, behandle ein fehlendes Feld daher als unbekannt. Optional. |

## entity_remove

Eine Entität ist endgültig verschwunden. Sie wurde getötet, verworfen oder ist despawnt. Das Ereignis tritt nach den Zügen der Mobs in diesem Tick auf. Nur seine Handler können die Entität noch lesen, und zwar in dem Zustand, in dem sie verschwand. Was mit seinem Chunk oder Spieler entladen wird, was durch ein Portal geht und Spieler lösen es nicht aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 24 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `reason` | `str` | nein | Grund für das Entfernen gemäß Vanilla: `killed`, auch bei `/kill`, oder `discarded` in allen anderen Fällen. |

## entity_damage

Ein Spieler oder Mob erleidet gleich Schaden. Ein Abbruch macht den Treffer vollständig rückgängig.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 25 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `source` | [`handle:registry_entry`](README.md#handles) | nein | Die Schadensart. |
| `attacker` | [`handle:entity`](README.md#handles) | nein | Die angreifende Entität, sofern vorhanden. Optional. |
| `amount` | `f32` | ja | Schaden vor Berücksichtigung von Schild und Rüstung. Während der Unverwundbarkeitszeit zählt nur der Schaden, der den des letzten Treffers übersteigt. Der Wert muss endlich und mindestens 0 sein. |
| `knockback` | `f64` | ja | Stärke des mit dem Schaden verbundenen Rückstoßes. Der Wert muss endlich und mindestens 0 sein. |
| `context_owner` | `str` | nein | ID des Plugins, das den Kontext geliefert hat. Optional. |
| `context` | `nbt` | nein | Das vom Plugin für diesen Treffer gelieferte Compound. Optional. |

## entity_death

Ein Mob ist gestorben.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 26 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `killer` | [`handle:player`](README.md#handles) | nein | Der Spieler, der der Entität innerhalb der letzten 100 Ticks Schaden zugefügt hat, sofern vorhanden. Optional. |
| `weapon` | `item` | nein | Momentaufnahme der Waffe des Angreifers zum Todeszeitpunkt des Opfers. Optional. |
| `drops` | `list:item` | ja | Die fallengelassene Beute. |
| `xp` | `i32` | ja | Die abgegebenen Erfahrungspunkte. |
| `source` | [`handle:registry_entry`](README.md#handles) | nein | Die tödliche Schadensart, sofern bekannt. Optional. |
| `attacker` | [`handle:player`](README.md#handles) | nein | Der verbundene Spieler, der den tödlichen Schaden verursacht hat, sofern bekannt. Die Tötung kann jemand anderem angerechnet werden. Optional. |
| `direct` | `bool` | nein | Ob die verursachende Entität den Schaden selbst zugefügt hat, sofern beide Entitäten bekannt sind. Optional. |

## entity_heal

Ein Spieler oder Mob erhält gleich Lebenspunkte zurück.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 27 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `amount` | `f32` | ja | Lebenspunkte, endlich und mindestens 0. |
| `reason` | `str` | nein | Ursache (`eating`, `peaceful`, `regen`, `magic` oder `wither`). |
| `source` | [`enum:HealSource`](types.md#healsource) | nein | Was die Heilung auslöst. Seit 1.111. Ältere Hosts geben als Ursache nur `reason` an. Optional. |

## effect_apply

Bevor der Effekt eines Tranks oder Verbrauchsgegenstands auf ein einzelnes Ziel wirkt. Ein Abbruch verhindert nur diese Dosis.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 28 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nein | Der Statuseffekt. |
| `duration` | `i32` | ja | Dauer in Ticks nach der Skalierung durch Vanilla oder -1 für unbegrenzte Dauer. Setze einen positiven Wert oder -1. Ist `instant` wahr, ist das Feld schreibgeschützt. |
| `amplifier` | `i32` | ja | Effektstufe minus eins, von 0 bis 255. |
| `cause` | `str` | nein | Art der Verabreichung (`drink`, `consume`, `splash`, `cloud` oder `arrow`). |
| `instant` | `bool` | nein | Ob diese Dosis sofort wirkt, statt als aktiver Effekt hinzugefügt zu werden. In diesem Fall sind `duration` und `flags` schreibgeschützt. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der den Effekt erhält. Bei Mobs entfällt dieses Feld. Optional. |
| `potion` | `str` | nein | ID des Basistranks mit Namensraum und gegebenenfalls dem Präfix `long_` oder `strong_`. Fehlt bei eigenen Effekten ohne Basistrank. Optional. |
| `source_uuid` | `str` | nein | UUID desjenigen, der den Gegenstand konsumiert oder geworfen hat, des Besitzers der Wolke oder des ermittelten Schützen, sofern bekannt. Optional. |
| `flags` | `u32` | ja | Dieselbe Bitbelegung wie bei entity_add_effect. Addiere 1 für den Umgebungseffekt, 2 für Partikel und 4 für das Symbol. Ist `instant` wahr, ist das Feld schreibgeschützt. |
| `current_duration` | `i32` | nein | Verbleibende Ticks des aktiven Effekts dieses Typs beim Auslösen des Ereignisses oder -1 für unbegrenzte Dauer. Fehlt, wenn das Ziel keinen solchen Effekt hat. Optional. |
| `current_amplifier` | `i32` | nein | Verstärkungswert des aktiven Effekts. Verborgene Effekte bleiben unberücksichtigt. Optional. |
| `current_flags` | `u32` | nein | Anzeigeflags des aktiven Effekts mit derselben Bitbelegung wie flags. Optional. |
| `cloud_uuid` | `str` | nein | UUID der Effektwolke. Alle Dosen aus derselben Wolke haben diesen Wert. Das Feld ist nur bei Dosen aus einer Wolke vorhanden. Optional. |

## projectile_hit

Ein Projektil trifft gleich eine Entität oder einen Block. Brichst du einen Treffer auf eine Entität ab, fliegt das Projektil an ihr vorbei. Bei einem abgebrochenen Blocktreffer bleibt der Block unverändert und die Wirkung des Projektils an dieser Stelle entfällt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 29 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | nein | Das Projektil. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die getroffene Entität, sofern vorhanden. Optional. |
| `pos` | `block_pos` | nein | Der getroffene Block, sofern vorhanden. Optional. |

## explosion

Eine Explosion steht bevor, die Blöcke zerstört und Entitäten Schaden zufügt. Ein Abbruch verhindert auch das Explosionsgeräusch. Ein Handler kann Blöcke aus `blocks` entfernen. Hinzugefügte Blöcke werden ignoriert. Wenn du `power` änderst, berechnet der Server die betroffenen Blöcke neu und ignoriert `blocks`. Mit `world_guards_set` kannst du Explosionen in einem Gebiet ohne Handler-Aufruf verhindern.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 30 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `center` | `vec3` | nein | Das Zentrum der Explosion. |
| `power` | `f32` | ja | Die Stärke der Explosion. |
| `blocks` | `list:block_pos` | ja | Die Blöcke, die die Explosion zerstört. |
| `entities` | [`list:handle:entity`](README.md#handles) | nein | Die betroffenen Entitäten. |
| `cause` | `i32` | nein | Explosionsursache nach der Nummerierung von `world_guards_set`. 4 steht für TNT, 5 für einen Creeper, 6 für einen Feuerball, 7 für den Wither und 8 für alle anderen Ursachen. Hosts ab 1.11 senden dieses Feld. Optional. |
| `source` | `str` | nein | Typ der explodierten Entität, etwa `minecraft:tnt`. Das Feld bleibt leer, wenn keine Entität explodiert ist, etwa bei einem Bett. Hosts ab 1.11 senden dieses Feld. Optional. |
| `actor` | `nbt` | nein | Wer die Explosion ausgelöst hat, sofern dem Server bekannt. Der Compound enthält die `uuid` als vier Ganzzahlen. Hosts ab 1.11 senden dieses Feld. Optional. |

## entity_target

Ein Mob wählt ein neues Ziel.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 31 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Mob. |
| `target` | [`handle:entity`](README.md#handles) | ja | Das neue Ziel. Entfällt, wenn es kein Ziel gibt. Optional. |

## portal_use

Ein Spieler oder eine andere Entität steht kurz vor dem Durchqueren eines Portals. Der Ausgang wurde noch nicht gebaut.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 32 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `from` | [`handle:world`](README.md#handles) | nein | Die Welt, die sie verlässt. |
| `to` | [`handle:world`](README.md#handles) | nein | Die Zielwelt der Entität. |
| `entry` | `block_pos` | nein | Der Portalblock in `from`, der die Reise ausgelöst hat. Bei Zuschauern ist es der angeklickte Block. Seit 1.115. |
| `gateway_exact` | `bool` | nein | Nur bei einem Endtransitportal. Gibt an, ob das Portal genau den verknüpften Block verwendet. Optional. |
| `gateway_link` | `block_pos` | nein | Der gespeicherte Zielblock, falls vorhanden. Die Suche kann einen anderen Landeplatz ergeben. Optional. |
| `gateway_destination` | `vec3` | ja | Genauer Landeplatz für diese Reise in derselben Welt. Erfordert `world_write`. Optional. |

## chunk_load

Ein Chunk wurde in die Region geladen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 33 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `chunk` | [`handle:chunk`](README.md#handles) | nein | Der Chunk. |
| `generated` | `bool` | nein | Ob der Chunk gerade erst generiert wurde. |

## chunk_unload

Ein Chunk wird gleich entladen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `chunk` | [`handle:chunk`](README.md#handles) | nein | Der Chunk. |

## block_physics

Ein Block reagiert gleich auf die Änderung eines Nachbarblocks. Bei Abbruch entfällt die Aktualisierung.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 35 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der zu aktualisierende Block. |
| `state` | `u32` | nein | Die Laufzeit-ID des Blockzustands. |
| `source` | `block_pos` | nein | Der geänderte Nachbarblock. |

## redstone_change

Die Signalstärke von Redstone-Staub ändert sich. Andere Komponenten lösen dieses Ereignis nicht aus. Änderungen an `new_power` begrenzt der Server auf den Bereich von 0 bis 15.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 36 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Die Komponente. |
| `old_power` | `i32` | nein | Die vorherige Signalstärke. |
| `new_power` | `i32` | ja | Die neue Signalstärke. |

## piston_move

Ein Kolben fährt gleich aus oder ein.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 37 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Kolben. |
| `extending` | `bool` | nein | Ob der Kolben ausfährt. |
| `blocks` | `list:block_pos` | nein | Die Blöcke, die der Kolben verschiebt. |
| `destroyed` | `list:block_pos` | nein | Die Blöcke, die der Kolben zerstört. Seit 1.5. |
| `affected` | `list:block_pos` | nein | Alle Positionen, die sich durch die Bewegung ändern würden, jeweils einmal. Dazu gehören Kolben und Kolbenkopf, die alten und neuen Positionen der verschobenen Blöcke, die Positionen zerstörter Blöcke und die Stelle, an der ein einfahrender klebriger Kolben einen noch bewegten Block stoppt. Seit 1.5. |

## weather_change

Das Wetter der Welt ändert sich.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 38 | 1.0 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `raining` | `bool` | ja | Ob es regnet. |
| `thundering` | `bool` | ja | Ob es donnert. |

## tick_start

Ein Tick beginnt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 39 | 1.0 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `tick` | `i64` | nein | Die Spielzeit. |

## tick_end

Die Weltphase eines Ticks ist in allen Regionen und in der globalen Phase abgeschlossen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 40 | 1.0 | region, global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `tick` | `i64` | nein | Die Spielzeit. |

## datapack_reload

Die Datenpakete wurden durch `/reload` oder eine geänderte Paketauswahl neu geladen. Die aufgelösten Tags können sich geändert haben.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 41 | 1.0 | global | nein | `core` |

## server_started

Der Server ist gestartet und nimmt Spielerverbindungen an.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 42 | 1.0 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `game_port` | `i32` | nein | Der TCP-Port für die Java Edition beim Start. Nur vorhanden, wenn der Port bekannt und der konfigurierte lokale Identitätsanbieter aktiv ist. Optional. |

## server_stopping

Der Server fährt herunter. Er hat noch nicht gespeichert.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 43 | 1.0 | global | nein | `core` |

## autosave

Ein automatischer Speichervorgang beginnt. Die Plugin-Daten werden mitgespeichert.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 44 | 1.0 | global | nein | `core` |

## plugin_enabled

Ein anderes Plugin wurde vollständig geladen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 45 | 1.0 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `plugin` | `str` | nein | Die ID des Plugins. |

## plugin_disabled

Ein weiteres Plugin wurde deaktiviert oder entladen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 46 | 1.0 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `plugin` | `str` | nein | Die ID des Plugins. |
| `reason` | `str` | nein | Der Grund ist `unload`, `reload`, `faults` oder `budget`. |

## player_login

Ein Client hat sich angemeldet. Der Server hat Sperrliste, Whitelist und freie Plätze geprüft. Lehnt der Server die Anmeldung ab, ist das Ereignis bereits mit der Begründung des Servers als abgebrochen markiert. Wenn du das Ereignis abbrichst, wird die Anmeldung mit dem angegebenen Grund abgelehnt. Hebst du den Abbruch auf, darf der Client die fehlgeschlagene Prüfung passieren. Alle anderen Prüfungen gelten weiterhin.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 47 | 1.0 | net | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Die Verbindung. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `address` | `str` | nein | Die Adresse des Clients, hinter einem Proxy die weitergeleitete Adresse. |
| `transferred` | `bool` | nein | Ob die Verbindung durch einen Servertransfer zustande kam. |
| `reason` | `text` | ja | Bei einem Abbruch der Grund für die Ablehnung. |

## player_transfer

Ein Spieler soll über `/transfer` oder `player_transfer` auf einen anderen Server wechseln. Bei einem Abbruch bleibt er auf diesem Server. Transfers im Rahmen eines Hot Restarts lösen das Ereignis nicht aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 48 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `host` | `str` | ja | Der Hostname oder die Adresse des Zielservers. Ein leerer Wert behält die bisherige Angabe bei. |
| `port` | `i32` | ja | Der Port des Zielservers. Bei Werten außerhalb des Bereichs von 1 bis 65535 bleibt der bisherige Port erhalten. |

## hot_restart_adopt

Dieser Prozess hat bei einem Hot Restart einen Spieler übernommen. Das Ereignis ersetzt `player_join`. Es erscheint keine Beitrittsnachricht.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 49 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `how` | [`enum:Adoption`](types.md#adoption) | nein | Wie der Spieler in diesen Prozess gelangt ist. |

## player_move

Ein Spieler hat sich selbst bewegt oder gedreht. Das Ereignis tritt vor `player_move_block` ein. Ein Abbruch stellt die vorherige Position und Blickrichtung wieder her.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 50 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `from` | `vec3` | nein | Die vorherige Position des Spielers. |
| `to` | `vec3` | nein | Das Ziel. |
| `from_yaw` | `f32` | nein | Der vorherige horizontale Blickwinkel. |
| `from_pitch` | `f32` | nein | Der vorherige vertikale Blickwinkel. |
| `to_yaw` | `f32` | nein | Der neue horizontale Blickwinkel. |
| `to_pitch` | `f32` | nein | Der neue vertikale Blickwinkel. |

## tab_complete

Ein Spieler hat Vorschläge für einen Befehl angefordert. Der Host sendet die ersten 1000 Vorschläge, die nach der Verarbeitung durch die Handler übrig sind.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 51 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `command` | `str` | nein | Die Eingabe des Spielers ohne den führenden Schrägstrich. |
| `suggestions` | `list:str` | ja | Die Vorschläge, die jeweils den gleichen Bereich des Befehls ersetzen. |

## virtual_interact

Ein Spieler hat eine vom Plugin erzeugte virtuelle Entität angegriffen oder mit ihr interagiert. Nur das zuständige Plugin erhält dieses Ereignis. Es zählt zum Client-Budget. Eine Vanilla-Aktion an der Entität findet nicht statt. Der Client liefert die Felder hand, hit und secondary.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 52 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `object` | [`handle:virtual_object`](README.md#handles) | nein | Das virtuelle Objekt der aktiven virtuellen Entität. Die Netzwerk-ID wird hier nicht verwendet. |
| `action` | [`enum:VirtualInteractAction`](types.md#virtualinteractaction) | nein | Angriff oder Interaktion. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die verwendete Hand. Entfällt bei einem Angriff. Optional. |
| `hit` | `vec3` | nein | Die Trefferposition relativ zur Entität. Entfällt bei einem Angriff. Optional. |
| `secondary` | `bool` | nein | Ob der Spieler die Schleichtaste gedrückt hielt. Entfällt bei einem Angriff. Optional. |

## player_death

Ein Spieler ist gestorben. Gegenstände mit dem Fluch des Verschwindens sind bereits verschwunden, andere Gegenstände noch nicht gefallen. Bei aktiviertem `keepInventory` oder im Zuschauermodus bleibt `drops` leer und `xp` beträgt 0. Beute aus separaten Beutetabellen ist in `drops` nicht enthalten.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 53 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Todesort des Spielers. |
| `drops` | `list:item` | ja | Die Stapel aus Inventar und Ausrüstung, die der Spieler fallen lässt, nach Slots geordnet. |
| `xp` | `i32` | ja | Die Erfahrungspunkte, die der Spieler fallen lässt. |
| `source` | [`handle:registry_entry`](README.md#handles) | nein | Die tödliche Schadensart, sofern bekannt. Optional. |
| `attacker` | [`handle:player`](README.md#handles) | nein | Der verbundene Spieler, der den tödlichen Schaden verursacht hat, sofern bekannt. Die Tötung kann jemand anderem angerechnet werden. Optional. |
| `direct` | `bool` | nein | Ob die verursachende Entität den Schaden selbst zugefügt hat, sofern beide Entitäten bekannt sind. Optional. |
| `killer` | [`handle:player`](README.md#handles) | nein | Der verbundene Spieler, dem die Tötung angerechnet wird, sofern vorhanden. Optional. |
| `weapon` | `item` | nein | Momentaufnahme der Waffe des Spielers, dem die Tötung angerechnet wird, zum Todeszeitpunkt. Optional. |

## player_swing

Der Client hat einen Schwung mit der Haupthand angefordert. Bei einem Abbruch sehen andere Spieler ihn nicht. Die Angriffsstärke wird trotzdem zurückgesetzt. Seit 1.113 abbrechbar.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 54 | 1.1 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Haupthand. |
| `item` | `item` | nein | Der Stapel in der Haupthand. Entfällt bei leerer Hand. Optional. |
| `sneaking` | `bool` | nein | Ob der Spieler aus Sicht des Servers schleicht. |

## player_slot_change

Ein Client hat einen anderen Slot der Schnellzugriffsleiste angefordert. Bei einem Abbruch behält der Server den bisherigen Slot bei und sendet ihn erneut an den Client. Die laufende Nutzung eines Gegenstands wird dabei nicht unterbrochen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 55 | 1.1 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `old_slot` | `i32` | nein | Der aktuelle Slot der Schnellzugriffsleiste von 0 bis 8. |
| `new_slot` | `i32` | nein | Der angeforderte Slot der Schnellzugriffsleiste von 0 bis 8. |

## falling_block_land

Ein fallender Block wurde bei der Landung als Block platziert oder wird stattdessen als Gegenstand fallen gelassen. Bei aufgeschobener Landung oder abgelaufener Lebensdauer der Entität entfällt das Ereignis.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 56 | 1.1 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität des fallenden Blocks. Während des Ereignisses kannst du sie auslesen. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt, in der der Block gelandet ist. |
| `pos` | `block_pos` | nein | Die Position des Landeblocks. |
| `state` | `u32` | nein | Der Blockzustand bei der Landung oder beim Fallenlassen als Gegenstand. |
| `dropped` | `bool` | nein | Ob der Block als Gegenstand fällt, statt als Block platziert zu werden. |

## resource_pack_status

Ein Client hat den Status eines Ressourcenpakets gemeldet. Für Antworten während der Konfiguration gilt der Gültigkeitsbereich net, für Antworten im Spiel region. Die Behandlung verpflichtender Ressourcenpakete bleibt unverändert.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 57 | 1.1 | net, region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Die Verbindung während der Konfigurationsphase. Optional. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler während der Spielphase. Optional. |
| `pack` | `str` | nein | Die UUID des Ressourcenpakets im Standardformat mit Bindestrichen. |
| `action` | [`enum:ResourcePackAction`](types.md#resourcepackaction) | nein | Der vom Client gemeldete Status. |

## player_break_check

Ein Spieler will einen Block abbauen. Ein Abbruch verhindert den Abbau, bevor sich Block, Werkzeug, Beute oder Fortschrittsbelohnungen ändern.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 58 | 1.2 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block. |
| `state` | `u32` | nein | Die Laufzeit-ID des Blockzustands vor dem Abbau. |
| `op` | `i64` | nein | Die Nummer des Vorgangs in dieser Serversitzung. |
| `origin` | `i64` | nein | Die Vorgangsnummer des direkten Blockabbaus. Bei direktem Abbau entspricht sie `op`. |
| `secondary` | `bool` | nein | Ob ein Plugin diesen Blockabbau angefordert hat. |
| `input_flags` | `i32` | nein | Die letzten vom Client im Tick des Blockabbaus gemeldeten Bewegungseingaben, auch bei Folgeaktionen: vorwärts 1, rückwärts 2, links 4, rechts 8, springen 16, schleichen 32, sprinten 64. Nicht definierte höhere Bits werden gelöscht. Dies sind Eingaben, keine physischen Tastencodes oder Belege für eine Bewegung. Optional. |

## player_mined

Ein Spieler hat im Überlebensmodus erfolgreich einen Block abgebaut. Nur ein direkter Blockabbau kann eine neue Folge von Anfragen auslösen. Erfordert `mine_as_player`.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 59 | 1.2 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block. |
| `state` | `u32` | nein | Die Laufzeit-ID des Blockzustands vor dem Abbau. |
| `op` | `i64` | nein | Die Nummer des Vorgangs in dieser Serversitzung. |
| `origin` | `i64` | nein | Die Vorgangsnummer des direkten Blockabbaus. Bei direktem Abbau entspricht sie `op`. |
| `secondary` | `bool` | nein | Ob ein Plugin diesen Blockabbau angefordert hat. |
| `xp` | `i32` | nein | Die nach Änderungen an der Beute noch zur direkten Vergabe vorgesehenen Erfahrungspunkte aus diesem Abbau. Null, wenn der Wert nicht verfügbar ist. |
| `instant_xp` | `bool` | ja | Setze den Wert auf true, um die Erfahrung aus diesem Abbau sofort aufzusammeln. Der Standardwert ist false. Der Server repariert zuerst geeignete Ausrüstung und gibt dem Spieler die restlichen Erfahrungspunkte. |
| `input_flags` | `i32` | nein | Die letzten vom Client im Tick des Blockabbaus gemeldeten Bewegungseingaben, auch bei Folgeaktionen: vorwärts 1, rückwärts 2, links 4, rechts 8, springen 16, schleichen 32, sprinten 64. Nicht definierte höhere Bits werden gelöscht. Dies sind Eingaben, keine physischen Tastencodes oder Belege für eine Bewegung. Optional. |

## player_break_result

Das Ergebnis von `try_break_as_player` erhält nur das anfragende Plugin, solange es aktiviert bleibt. Erfordert `mine_as_player`.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 60 | 1.2 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `request` | `i64` | nein | Die Anfragenummer. |
| `origin` | `i64` | nein | Die Vorgangsnummer des ursprünglichen direkten Blockabbaus. |
| `op` | `i64` | nein | Die Vorgangsnummer des Abbauversuchs oder null, wenn der Versuch bereits vor der Abbauprüfung abgelehnt wurde. |
| `pos` | `block_pos` | nein | Der angeforderte Block. |
| `reason` | `str` | nein | Bei Erfolg `mined`, sonst `denied`, `offline`, `interrupted`, `wrong_world`, `wrong_region`, `out_of_reach`, `unloaded`, `stale`, `tool_changed` oder `not_harvestable`. |
| `check_failed` | `bool` | nein | Nur wahr, wenn eine erforderliche Prüfung beim Abbau fehlgeschlagen ist oder nicht ausgeführt werden konnte. Der Grund bleibt `denied`. Ein Veto allein setzt dieses Feld nicht. Optional. |

## virtual_menu

Schreibgeschützte Meldung an das Plugin, das das Menü überwacht. Die üblichen Handler für `container_open` und `inventory_click` können die Aktion weiterhin abbrechen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 61 | 1.4 | region | nein | `virtual` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `uuid` | `str` | nein | Die UUID des Spielers in Kleinbuchstaben mit Bindestrichen, auch nach dem Trennen der Verbindung. |
| `view` | `i64` | nein | Die von `inventory_track_virtual` zurückgegebene Ansichtsnummer. |
| `key` | `i64` | nein | Die Nummer, die das Plugin beim Einrichten der Menüüberwachung angegeben hat. |
| `phase` | [`enum:VirtualMenuPhase`](types.md#virtualmenuphase) | nein | Was mit dieser Ansicht passiert ist. |
| `size` | `i32` | nein | Die Anzahl der Anzeigeslots über dem Spielerinventar. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, solange er verbunden ist. Optional. |
| `slot` | `i32` | nein | Der Slot oder -999 für einen Klick außerhalb des Fensters. Optional. |
| `button` | `i32` | nein | Die Maustaste oder Taste der Schnellzugriffsleiste. Optional. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nein | Die mit dem Klick ausgeführte Aktion. Optional. |
| `carried` | `item` | nein | Der Stapel am Mauszeiger. Entfällt bei leerem Stapel. Optional. |
| `inventory` | [`handle:inventory`](README.md#handles) | nein | Schreibgeschützte Momentaufnahme in der Reihenfolge der Menüslots. Sie gilt nur während dieses Callbacks. Bei `click` folgen auf die Slots des Menüs die des Spielers. Bei `closed` sind nur die Slots des Menüs enthalten, und auch nur dann, wenn Spieler darin Gegenstände verschieben konnten. Optional. |

## block_break_check

Vor der Simulation des Blockabbaus durch einen Spieler, einschließlich der Blockentitätsdaten des Ziels. Erfordert `action_audit`. Ein Veto lässt sich nicht zurücknehmen. Nur Lesen, Protokollieren und Abbrechen sind erlaubt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 62 | 1.4 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `record` | `nbt` | nein | Der unveränderliche Aktionsdatensatz. Die Felder sind im Leitfaden zu Ereignissen beschrieben. |

## block_break_committed

Nachdem ein Spieler einen Block entfernt hat. Erfordert `action_audit`. Der Datensatz beschreibt das Ziel und alle fallengelassenen Gegenstände, die sich seinem Container zuordnen lassen. Er erfasst nicht den gesamten Tick.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 63 | 1.4 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `record` | `nbt` | nein | Der unveränderliche Aktionsdatensatz. Die Felder sind im Leitfaden zu Ereignissen beschrieben. |

## item_pickup_committed

Das Ereignis tritt ein, sobald das Aufsammeln eines Gegenstands das Inventar eines Spielers verändert, auch bei teilweise aufgesammelten Stapeln. Erfordert `action_audit`. Eine übereinstimmende Gegenstands-UUID allein belegt nicht, dass der Stapel nie mit einem anderen zusammengeführt wurde.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 64 | 1.4 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `record` | `nbt` | nein | Der unveränderliche Aktionsdatensatz. Die Felder sind im Leitfaden zu Ereignissen beschrieben. |

## world_restore_result

Das Ergebnis von `world_restore` erhält nur das anfragende Plugin, solange es aktiviert bleibt. Erfordert `action_audit`. Bei einem Konflikt bleibt alles unverändert.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 65 | 1.5 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `request` | `i64` | nein | Die Anfragenummer. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `record` | `nbt` | nein | Das Ergebnis, der `key` des Plans und etwaige Konflikte. Die Felder sind im Leitfaden zu Welten und Blöcken beschrieben. |

## brew

Im letzten Tick eines gültigen Brauvorgangs, bevor die Zutat verbraucht wird. Bei Abbruch bleiben die eingesetzten Gegenstände erhalten und der Brauvorgang pausiert.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 66 | 1.6 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt des Braustands. |
| `pos` | `block_pos` | nein | Der Braustand. |
| `ingredient` | `item` | nein | Der Zutatenstapel, bevor der Braustand eine Zutat entnimmt. |
| `bottles` | `nbt` | nein | Eingabestapel mit dem belegten Flaschenslot als Schlüssel (`0`, `1`, `2`). |
| `recipes` | `nbt` | nein | Passende Rezept-IDs mit dem Flaschenslot als Schlüssel. |
| `results` | `nbt` | ja | Ausgabestapel mit dem Flaschenslot als Schlüssel. Ersetze das gesamte Compound in einem Schritt. Behalte die Schlüssel bei und verwende pro geändertem Slot genau einen Gegenstand. |
| `ticks` | `i32` | nein | Gesamte Braudauer dieses Durchgangs in Ticks. |

## brew_start

Nachdem der Braustand zum Start eines neuen Brauvorgangs eine Brennstoffeinheit verbraucht hat. Ein gespeicherter Brauvorgang startet beim Laden nicht erneut.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 67 | 1.6 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt des Braustands. |
| `pos` | `block_pos` | nein | Der Braustand. |
| `ingredient` | `item` | nein | Der Zutatenstapel, bevor der Braustand eine Zutat entnimmt. |
| `bottles` | `nbt` | nein | Eingabestapel mit dem belegten Flaschenslot als Schlüssel (`0`, `1`, `2`). |
| `recipes` | `nbt` | nein | Passende Rezept-IDs mit dem Flaschenslot als Schlüssel. |
| `ticks` | `i32` | ja | Die berechnete Braudauer. Setze einen Wert von 1 bis 32767 Ticks, um Restdauer und Gesamtdauer gemeinsam zu ändern. |

## player_use_item

Ein Spieler will den Stapel in seiner Hand verwenden, ohne gezielt mit einem Block oder einer Entität zu interagieren. Der Client kann dies auch anfordern, wenn eine vorherige Interaktion unbehandelt blieb. Ein Abbruch verhindert sowohl die normale Verwendung als auch die ersatzweise festgelegte Abklingzeit.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 68 | 1.6 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die verwendete Hand. |
| `item` | `item` | nein | Der gehaltene Stapel. |
| `sneaking` | `bool` | nein | Ob der Spieler aus Sicht des Servers schleicht. |
| `handled` | `bool` | ja | Setze den Wert auf true, um die normale Verwendung zu ersetzen. Eine angeforderte Abklingzeit gilt für den ursprünglichen Gegenstand. Er bleibt in der Hand, wenn ihn weder `after_use` noch eine Transaktion ändert. |
| `cooldown_ticks` | `i32` | ja | Ein Wert von 1 bis 72000 legt die Abklingzeit in Ticks für die normale Gruppe des Stapels fest, unabhängig davon, ob das Plugin die Verwendung übernimmt. Sie beginnt mit der Verwendung und ersetzt die eigene Abklingzeit des Gegenstands. Bei 0 startet keine Ersatzabklingzeit. Bei normaler Verwendung gilt dann die eigene Abklingzeit des Gegenstands. |
| `after_use` | `item` | ja | Vorgeschlagener Stapel, erfordert `world_write`. Ein leeres Compound leert die Hand. Eine leere Bytefolge zieht den Vorschlag zurück. Ungültige oder nicht speicherbare Stapel, eine höhere Anzahl und Änderungen an der Gegenstands-ID oder am wirksamen `use_cooldown` ergeben `bad_argument`. Nach einer Transaktion in derselben Verwendung folgt `conflict`. Ist `handled` bei der Rückkehr des Handlers false, verfällt der Vorschlag. `Observe` sieht den Vorschlag vor der Anwendung. Bei Abbruch oder Wechsel des Stapels in der Hand entfallen Änderung und Abklingzeit. Optional. |

## player_crafted

Ein einzelner Herstellungsvorgang eines Spielers. Erst wenn der gesamte Klick verarbeitet ist, meldet der Server die Durchgänge der Reihe nach. Bei einem abgelehnten Klick entfallen alle Meldungen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 69 | 1.6 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `recipe` | `str` | nein | Die ID des Rezepts. |
| `result` | `item` | nein | Das freigegebene Rezeptergebnis vor der Kartenverarbeitung oder vor Änderungen an einem geworfenen Gegenstand. |
| `grid` | `nbt` | nein | Eingabestapel zu Beginn dieses Durchgangs. Schlüssel sind die zeilenweise ab null nummerierten Slots. Leere Slots entfallen. |
| `width` | `i32` | nein | Breite des Handwerksfelds, 2 im Inventar oder 3 an der Werkbank. |
| `batch` | `i32` | nein | Nummer des Durchgangs bei diesem Klick, beginnend bei eins. |
| `batches` | `i32` | nein | Die Gesamtzahl der mit diesem Klick abgeschlossenen Durchgänge. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nein | Die mit dem Klick ausgeführte Aktion. |
| `button` | `i32` | nein | Die Maustaste oder Taste der Schnellzugriffsleiste. |

## player_effect_removed

Ein Effekt wurde aus der Liste aktiver Effekte eines verbundenen Spielers entfernt. An der nächsten Plugin-Barriere meldet der Server die Entfernungen der Reihe nach. Wenn ein verborgener Effekt aktiv wird, gilt das als Aktualisierung. Stilles Zurücksetzen bei Tod oder Verbindungsabbruch löst dieses Ereignis nicht aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 70 | 1.6 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nein | Der entfernte Mob-Effekt. |
| `active_again` | `bool` | nein | Ob beim Eintreffen der Meldung bereits wieder ein Effekt desselben Typs aktiv ist. |

## player_item_wear

Verbleibender Haltbarkeitsverlust nach Berücksichtigung von Verzauberungen und Reparaturen im selben Tick, etwa durch die Verzauberung Reparatur. Die Meldung erfolgt im nächsten Spieltick nach Spielern gruppiert, mit einem Eintrag pro betroffenem Slot.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 71 | 1.6 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `changes` | `nbt` | nein | Liste von Compounds mit slot (Index im Spielermenü von 0-45 oder 46 für den Mauszeiger im geöffneten Menü), item (Stapel vor der ersten Änderung seiner Haltbarkeit in diesem Tick), max und left (verbleibende Haltbarkeit, bei Bruch 0). |

## player_equipment_changed

Die Ausrüstung eines Spielers am Ende des Verarbeitungsschritts an der Plugin-Barriere. Bei der ersten Beobachtung, beim Respawn und beim Neuladen des Plugins erhältst du eine neue Momentaufnahme. Spätere Meldungen fassen Änderungen zusammen, einschließlich Stückzahlen und Komponenten. Leere Slots entfallen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 72 | 1.7 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der die Gegenstände trägt oder hält. |
| `revision` | `i64` | nein | Positive Beobachtungsnummer für diese Verbindung. Jede neuere Revision ersetzt die gesamte vorherige Momentaufnahme. |
| `initial` | `bool` | nein | Bei einer neuen Momentaufnahme wahr, auch wenn alle Slots leer sind. |
| `before` | `nbt` | nein | Vorherige Ausrüstung nach Slot oder ein leerer Compound bei einer neuen Momentaufnahme. |
| `after` | `nbt` | nein | Aktuelle Stapel mit den Schlüsseln mainhand, offhand, feet, legs, chest, head, body und saddle. |
| `unavailable` | `bool` | nein | Wahr, wenn die aktuelle Ausrüstung nicht in ein Ereignis passt. Beide Compounds sind leer. Verwirf bisherige Boni und warte auf eine neue Momentaufnahme. Optional. |

## player_action

Eine bereits ausgeführte Spielaktion. Über dieses Ereignis kannst du sie nur beobachten. Optionale Kontextdaten gelten ausschließlich für diese Aktion. Eine Ziel-ID gilt nur in der jeweiligen Welt zum Zeitpunkt der Aktion und eignet sich nicht als dauerhafte Referenz.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 73 | 1.10 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der die Aktion ausgeführt hat. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt, in der das Ereignis stattfand. |
| `action` | `str` | nein | Der Aktionsschlüssel. Die unterstützten Werte findest du im Leitfaden zu Ereignissen. |
| `tick` | `i64` | nein | Der Server-Tick der Aktion. |
| `x` | `f64` | nein | X-Koordinate des Spielers. |
| `y` | `f64` | nein | Y-Koordinate des Spielers. |
| `z` | `f64` | nein | Z-Koordinate des Spielers. |
| `target` | `i32` | nein | Die Laufzeit-ID der Entität zum Zeitpunkt der Aktion. Optional. |
| `item` | `str` | nein | Registry-Schlüssel des Gegenstands für diese Aktion. Optional. |
| `weapon` | `str` | nein | Registry-Schlüssel des Bogens oder der Armbrust, mit dem bzw. der das Projektil abgeschossen wurde, sofern angegeben. Optional. |
| `slot` | `str` | nein | Der Ausrüstungsslot des reparierten Gegenstands. Optional. |
| `amount` | `i32` | nein | Durch diese Reparatur wiederhergestellte Haltbarkeit in Punkten. Optional. |
| `block` | `block_pos` | nein | Der Zielblock der Aktion, sofern vorhanden. Optional. |
| `mend_slot` | `i32` | nein | Inventarindex des Gegenstands zum Zeitpunkt der Reparatur, außerhalb des Inventars -1. Nur für `mending`. Optional. |
| `xp_spent` | `i32` | nein | In diesem Schritt von `mending` verbrauchte Erfahrung. Bei einer kostenlosen Reparatur steht hier null. Optional. |
| `xp_left` | `i32` | nein | Verbleibende Erfahrung direkt nach diesem Schritt von `mending`, vor der nächsten Reparatur oder dem Ereignis für den Erfahrungsgewinn. Optional. |
| `xp_source` | `str` | nein | Quelle der Erfahrung für `mending`, entweder `orb` oder `mining`. Optional. |

## block_placed

Ein Blockgegenstand hat seinen primären Block erfolgreich platziert. Das Ereignis meldet den Zustand nach den Platzierungs-Callbacks. Verwende block_place, um die Platzierung vor dem Setzen des Blocks abzubrechen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 74 | 1.10 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der die Aktion ausgeführt hat. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt, in der das Ereignis stattfand. |
| `pos` | `block_pos` | nein | Die primäre Platzierungsposition. |
| `state` | `u32` | nein | Der aktuelle Blockzustand zur Laufzeit nach der Platzierung. |
| `against` | `block_pos` | nein | Der angeklickte Block. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die verwendete Hand. |
| `item` | `str` | nein | Ursprünglicher Registry-Schlüssel des Gegenstands. |
| `tick` | `i64` | nein | Der Server-Tick der Aktion. |

## piston_committed

Ein Kolben hat begonnen, Blöcke zu verschieben. Bis die Bewegung endet, können sich an den Zielpositionen noch bewegte Blöcke befinden. Prüfe den Endzustand erneut, bevor du eine Vorrichtung aktivierst.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 75 | 1.10 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt, in der das Ereignis stattfand. |
| `pos` | `block_pos` | nein | Der Kolben. |
| `extending` | `bool` | nein | Ob der Kolben ausfährt. |
| `blocks` | `list:block_pos` | nein | Die Ausgangspositionen der verschobenen Blöcke. |
| `destinations` | `list:block_pos` | nein | Die Zielposition zu jeder Ausgangsposition. |
| `states` | `nbt` | nein | Int-Array mit den Laufzeit-IDs der Blockzustände an den Ausgangspositionen in derselben Reihenfolge. |
| `destroyed` | `list:block_pos` | nein | Positionen der durch die Bewegung zerstörten Blöcke. |

## player_attack_entity

Ein Spieler holt zu einem Nahkampftreffer gegen eine Entität in Reichweite aus. Das kann ein Mob, ein anderer Spieler, ein Rahmen, ein Gemälde, ein Rüstungsständer, ein Fahrzeug oder jede andere treffbare Entität sein. Bei einem Rundumschlag oder Stich wird das Ereignis für jede getroffene Entität einmal ausgelöst. Bei einem Abbruch bleibt die Entität unverändert. Sie erleidet keinen Schaden, wird nicht zurückgestoßen und gerät nicht in Brand. Projektile lösen das Ereignis nicht aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 76 | 1.11 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität, gegebenenfalls ein Spieler. |

## player_boxes_changed

Ein Spieler befindet sich in anderen markierten Bereichen aus `world_guards_set` dieses Plugins als im vorherigen Tick. Er ist gelaufen, geritten, teleportiert worden, hat die Welt gewechselt oder den Server betreten. Auch die Bereiche selbst können sich geändert haben. Nur das zuständige Plugin erhält nach der Bewegung eine Meldung, höchstens einmal pro Tick. Beim Verlassen des Servers wird nur `player_quit` gemeldet, kein Verlassen der Bereiche. Um das Verlassen oder Betreten zu verhindern, verweigere im Bereich die entsprechende Aktion 45 oder 46.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 77 | 1.11 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `world` | [`handle:world`](README.md#handles) | nein | Die aktuelle Welt des Spielers. In ihr liegen die neu betretenen Bereiche. |
| `change` | `nbt` | nein | Ein Compound mit zwei Int-Arrays für die Bereichskennungen `entered` und `left`. Verlassene Bereiche können zur vorherigen Welt gehören. |

## player_experience_gain

Ein Spieler erhält gleich Erfahrung aus einer Erfahrungskugel oder beim Abbau mit `instant_xp`. Der Anteil für die Verzauberung Reparatur ist bereits abgezogen. Bei einem Abbruch erhält der Spieler keine Erfahrung, die Kugel wird trotzdem verbraucht. Befehle, Fortschritte und Plugins lösen das Ereignis nicht aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 78 | 1.15 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `amount` | `i32` | ja | Erfahrungspunkte, mindestens 0. |
| `reason` | `str` | nein | Herkunft der Erfahrungspunkte, entweder `orb` oder `mining`. |

## player_level_change

Die Erfahrungsstufe eines Spielers hat sich seit der letzten Meldung an die Plugins geändert. Mögliche Ursachen sind Erfahrungspunkte, Verzaubern, die Nutzung eines Ambosses, ein Befehl, ein Plugin oder der Verlust der Stufe beim Respawn. Der Server fasst alle Änderungen bis zur nächsten Plugin-Barriere zusammen und meldet sie dort. Der Beitritt löst das Ereignis nicht aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 79 | 1.15 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `old_level` | `i32` | nein | Die vorherige Erfahrungsstufe. |
| `new_level` | `i32` | nein | Die aktuelle Erfahrungsstufe. |

## world_state_change

In einer Welt wurde die Zeit verstellt oder die Uhr gestartet oder angehalten. Auch Änderungen an Wetter, Schwierigkeitsgrad, PvP oder dem Spawnen von Mobs lösen das Ereignis unabhängig von ihrer Ursache aus. Der normale Zeitablauf löst es nicht aus. An der nächsten Plugin-Barriere meldet der Server die Änderungen in zeitlicher Reihenfolge. Er fasst zwischenzeitliche Änderungen pro Welt und Feld zu einem Ereignis zusammen. Mit `weather_change` kannst du einen Wetterwechsel vorab verhindern.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 80 | 1.23 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `what` | [`enum:WorldStateField`](types.md#worldstatefield) | nein | Was sich geändert hat. |
| `cause` | [`enum:StateCause`](types.md#statecause) | nein | Die Ursache der Änderung, bei mehreren die letzte. |
| `before` | `i64` | nein | Der vorherige Wert des durch `what` bezeichneten Feldes. |
| `after` | `i64` | nein | Der neu gesetzte Wert. Bei laufender Uhr kann die Zeit inzwischen weiter fortgeschritten sein. |

## game_rule_change

Eine Spielregel hat einen neuen Wert. Der Server meldet die Änderung an der nächsten Plugin-Barriere in zeitlicher Reihenfolge mit `world_state_change`. Mehrere Änderungen dazwischen fasst er zusammen. Wenn du den bisherigen Wert erneut setzt, entfällt das Ereignis.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 81 | 1.23 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `rule` | `str` | nein | Die ID der Spielregel, etwa `minecraft:keep_inventory`. |
| `cause` | [`enum:StateCause`](types.md#statecause) | nein | Die Ursache der Änderung, bei mehreren die letzte. |
| `before` | `str` | nein | Der vorherige Wert, also `true`, `false` oder eine ganze Zahl. |
| `after` | `str` | nein | Der aktuelle Wert. |

## player_advancement_awarded

Meldet das Kriterium, mit dem ein Fortschritt abgeschlossen wurde. Das Ereignis tritt vor Belohnungen und Bekanntgaben auf, die sich verzögern können. Wird der Fortschritt entzogen und erneut abgeschlossen, folgt eine weitere Meldung. Eine doppelte Vergabe bewirkt nichts. Abschlüsse während Live-Aufrufen eines Plugins, auch durch `live_player_grant`, lösen das Ereignis nicht aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 82 | 1.27 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der den Fortschritt abgeschlossen hat. |
| `advancement` | `str` | nein | Die Register-ID des Fortschritts, etwa `minecraft:story/root`. |
| `criterion` | `str` | nein | Das Kriterium, dessen Vergabe den Fortschritt abgeschlossen hat. |

## projectile_launch

Tritt auf, bevor ein Spieler einen Pfeil, eine Armbrustrakete, einen Wurftrank, eine Enderperle, einen Schneeball, eine Eiskugel, ein Ei, ein Erfahrungsfläschchen, eine Windkugel oder einen Angelhaken abschießt oder wirft. Jeder Schuss lässt sich einzeln abbrechen. Ein Abbruch verhindert das Spawnen und die dabei wirkenden Verzauberungen. Der Gegenstand gilt trotzdem als benutzt, samt Verbrauch und Abnutzung der Waffe. Nur `velocity` lässt sich ändern. Für das Handle `projectile` gibt es keine Momentaufnahme, bis die Entität in die Welt kommt. Bei einem Angelhaken fehlt `item`. Ein geworfener Dreizack löst das Ereignis nicht aus, Inventar und Projektil verhalten sich dabei wie üblich. Schüsse von Mobs, Werfer, von Hand gezündete Raketen, beschworene Entitäten, Übertragungen und geladene Entitäten lösen es ebenfalls nicht aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 83 | 1.27 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der das Projektil abschießt. |
| `projectile` | [`handle:entity`](README.md#handles) | nein | Das Projektil, das gleich abgeschossen wird. Sein Handle wird vergeben, bevor es in die Welt kommt. |
| `shooter` | [`handle:entity`](README.md#handles) | nein | Der abschießende Spieler als Entitäts-Handle. |
| `item` | `str` | nein | Die Register-ID des Projektilgegenstands oder des Stapels, aus dem es entstanden ist, etwa `minecraft:arrow`. Fehlt bei einem Angelhaken. Optional. |
| `pos` | `vec3` | nein | Die Startposition in Blöcken. |
| `velocity` | `vec3` | ja | Die Anfangsgeschwindigkeit in Blöcken pro Tick. Jede geänderte Komponente muss endlich sein und zwischen -10 und 10 liegen, beide Werte eingeschlossen. |
| `fishing_max_distance` | `f64` | ja | Nur beim Auswerfen einer Angel. Wie weit sich der Haken höchstens vom Angler entfernen darf, in Blöcken, anfangs 32. Ein Handler kann einen Wert über 0 und bis 512 setzen und ihn nicht löschen. Optional. |

## recipe_book_place

Ein Spieler hat im Rezeptbuch ein Rezept gewählt, und der Server verschiebt gleich seine Gegenstände in das offene Handwerksfeld oder den offenen Ofen. Das Ereignis tritt auch auf, wenn Gegenstände fehlen und er nur sehen würde, welche. Bei einem Abbruch wird nichts verschoben. `inventory_click` wird dafür nicht ausgelöst. Auch für `crafting_transfer` tritt es auf, wenn der Spieler die Gegenstände hat und sie ein Rezept ergeben.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 84 | 1.30 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `inventory` | [`handle:inventory`](README.md#handles) | nein | Das offene Inventar. |
| `recipe` | `str` | nein | Die ID des Rezepts. |
| `all` | `bool` | nein | Gibt an, ob der Spieler mit einem Umschalt-Klick so viele angefordert hat, wie hineinpassen. |

## player_attack_block

Ein Spieler hat einen Block mit links angeklickt. Er beginnt ihn abzubauen oder baut ihn sofort ab, wenn er im Kreativmodus ist oder ein Schlag genügt. Das Ereignis tritt auf, bevor mit dem Block etwas geschieht, also bevor ein Notenblock spielt, Redstone-Erz leuchtet oder Treffereffekte eines Werkzeugs laufen, und vor `player_break_check`. Ein Abbruch lässt den Block unverändert und beendet den Abbau, sodass auch weiteres Gedrückthalten der Taste ihn nicht abbaut. Der Spieler erhält den Block und seinen Inhalt, etwa den Text eines Schilds, erneut gesendet. Das Ereignis entfällt bei einem Block außerhalb der Reichweite, im Spawnschutz oder jenseits der Weltgrenze, bei einem Block, dessen Abbau ein Schutzbereich dem Spieler verbietet oder der vor ihm verborgen ist, und wenn der Abenteuermodus den Abbau nicht zulässt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 85 | 1.41 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt des Spielers. |
| `pos` | `block_pos` | nein | Der Block. |
| `face` | [`enum:Face`](types.md#face) | nein | Die angeklickte Seite. |
| `state` | `u32` | nein | Die Laufzeit-ID des Blockzustands. |
| `item` | `item` | nein | Der Gegenstand in der Haupthand. Entfällt bei leerer Hand. Optional. |

## projectile_prepare

Einmal vor dem Laden einer Armbrust, dem Abfeuern einer Salve, einem Wurf, dem Auswerfen der Angel, dem Einsatz eines Enderauges oder dem Start einer Rakete durch einen Spieler. Beim Abbruch bleiben Munition, Ladung und Haltbarkeit erhalten. Laden und Schießen sind getrennte Vorgänge. Beim Einholen der Angel und bei Sog entfällt das Ereignis. Überspringt der Server die Abfrage, verweigert er die Benutzung ebenfalls. Ein Enderauge fragt vor der Suche nach einer Festung.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 86 | 1.59 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der den Gegenstand benutzt. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die verwendete Hand. |
| `item` | `item` | nein | Der vollständige Stapel in der Hand vor der Benutzung, einschließlich aller geladenen Geschosse. |
| `ammo` | `item` | nein | Der ausgewählte Munitionsstapel vor der Entnahme oder beim Abfeuern einer Armbrust das erste geladene Geschoss. Fehlt ohne separate Munition. Optional. |
| `phase` | [`enum:ProjectilePhase`](types.md#projectilephase) | nein | Ob der Spieler lädt oder schießt. |
| `power` | `f32` | nein | Schussstärke des Bogens von 0,1 bis 1. Fehlt bei anderen Gegenständen. Optional. |

## projectile_fired

Einmal pro Spielergeschoss, das die Welt annimmt, einschließlich geworfener Dreizacke, von Hand gestarteter Raketen und Enderaugen. Ein abgebrochener Abschuss oder abgelehnter Spawn löst kein Ereignis aus. Läuft vor den Verzauberungen beim Spawn. Ist das Budget des Spielers erschöpft oder das Ereignis zu groß, kann die Meldung ausbleiben. Zähle damit keine Munition.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 87 | 1.59 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der den Gegenstand benutzt. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die verwendete Hand. |
| `item` | `item` | nein | Der vollständige Stapel in der Hand vor der Benutzung, einschließlich aller geladenen Geschosse. |
| `ammo` | `item` | nein | Der tatsächlich abgefeuerte Pfeil oder die Rakete aus der Waffe. Fehlt ohne separate Munition. Optional. |
| `projectile` | [`handle:entity`](README.md#handles) | nein | Das angenommene Geschoss. Über dieses Handle lässt es sich in `projectile_hit` wiedererkennen. |
| `shot` | `i64` | nein | Positive Schussnummer für diese Verbindung des Spielers. Alle Geschosse einer Salve haben dieselbe Nummer. |
| `index` | `i32` | nein | Position in der Salve ab 0, bei einem Einzelschuss 0. Abgebrochene, abgelehnte oder übersprungene Geschosse hinterlassen Lücken. |

## item_damage

Ein Gegenstand, den ein Spieler benutzt oder trägt, verliert gleich Haltbarkeit. Ein Abbruch schont den Gegenstand. Die Aktion findet trotzdem statt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 88 | 1.60 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `item` | `item` | nein | Der Stapel vor der Änderung. |
| `slot` | `i32` | nein | Der ursprüngliche Inventarplatz oder -1 für einen Gegenstand am Mauszeiger oder außerhalb des Inventars. |
| `amount` | `i32` | ja | Verlust an Haltbarkeit nach Verzauberungen. Bei null entfällt der Verlust. |
| `asked` | `i32` | nein | Kosten an Haltbarkeit vor Verzauberungen. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Das Wesen, das den Gegenstand benutzt oder trägt. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt des Wesens. |
| `equipment` | `str` | nein | Der Ausrüstungsplatz, etwa mainhand oder chest. |
| `left` | `i32` | nein | Verbleibende Haltbarkeit vor der Änderung. |
| `max` | `i32` | nein | Maximale Haltbarkeit. |
| `can_break` | `bool` | nein | Ob der Gegenstand bei dieser Nutzung zerbrechen kann. |

## mob_item_damage

Ein Ausrüstungsgegenstand eines Wesens verliert gleich Haltbarkeit. Ein Abbruch verhindert den Verlust.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 89 | 1.60 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Das Wesen, das den Gegenstand benutzt oder trägt. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt des Wesens. |
| `equipment` | `str` | nein | Der Ausrüstungsplatz, etwa mainhand oder chest. |
| `item` | `item` | nein | Der Stapel vor der Änderung. |
| `amount` | `i32` | ja | Verlust an Haltbarkeit nach Verzauberungen. Bei null entfällt der Verlust. |
| `asked` | `i32` | nein | Kosten an Haltbarkeit vor Verzauberungen. |
| `left` | `i32` | nein | Verbleibende Haltbarkeit vor der Änderung. |
| `max` | `i32` | nein | Maximale Haltbarkeit. |

## item_mend

Erfahrung soll einen Gegenstand reparieren. Bei einem Abbruch bleibt der Gegenstand unverändert und der Spieler erhält die übrige Erfahrung.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 90 | 1.60 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `item` | `item` | nein | Der Stapel vor der Änderung. |
| `slot` | `i32` | nein | Der ursprüngliche Inventarplatz oder -1 für einen Gegenstand am Mauszeiger oder außerhalb des Inventars. |
| `orb` | [`handle:entity`](README.md#handles) | nein | Die Erfahrungskugel. Entfällt bei Erfahrung aus dem Blockabbau. Optional. |
| `points` | `i32` | nein | Noch verfügbare Erfahrung. |
| `amount` | `i32` | ja | Wiederherzustellende Haltbarkeit. Darf worth übersteigen, höchstens bis zum Schaden am Ziel. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt des Wesens. |
| `equipment` | `str` | nein | Der Ausrüstungsplatz, etwa mainhand oder chest. |
| `target` | `i32` | ja | Der Platz für die Reparatur. Ein Inventarindex von 0 bis 40 ist zulässig. |
| `worth` | `i32` | nein | Haltbarkeit, die sich mit der verfügbaren Erfahrung wiederherstellen ließe. |
| `left` | `i32` | ja | Verbleibende Erfahrung von null bis points. Die üblichen Kosten werden abgerundet und können null sein. Optional. |

## anvil_prepare

Ein Amboss bestimmt nach einer Änderung der Eingaben oder des Namens das Ergebnis. Bei leerem ersten Feld entfällt das Ereignis. Die Handler bestimmen das angezeigte Ergebnis und die Kosten. Bei Abbruch gibt es kein Ergebnis. Die Entnahme leert das erste Feld, verbraucht `materials` Gegenstände aus dem zweiten Feld und `cost` Stufen und kann den Amboss beschädigen. Im Kreativmodus entfallen Stufenkosten und `limit`. Ist das Ereignis zu groß, protokolliert der Server eine Warnung und verwendet das Ergebnis des Grundspiels.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 91 | 1.61 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Amboss, entfällt beim Öffnen ohne Block. Optional. |
| `first` | `item` | nein | Der Stapel im ersten Feld. |
| `second` | `item` | nein | Der Stapel im zweiten Feld, entfällt bei leerem Feld. Optional. |
| `name` | `str` | nein | Der eingegebene Name mit höchstens 50 Zeichen oder eine leere Zeichenfolge. Der Client sendet ihn bei jedem Tastendruck. |
| `result` | `item` | ja | Das Ergebnis, auch wenn es zu teuer ist. Fehlt es, kann ein Handler ein eigenes Ergebnis setzen. Optional. |
| `cost` | `i32` | ja | Kosten in Stufen, 0 bis 32767. Bei 0 ist die Entnahme kostenlos. |
| `materials` | `i32` | ja | Anzahl der verbrauchten Gegenstände aus dem zweiten Stapel, höchstens dessen Größe. |
| `limit` | `i32` | ja | Ab diesen Kosten ist die Arbeit zu teuer. Standard ist 40, mindestens 1. Reines Umbenennen bleibt möglich. Der Client zeigt ab 40 immer „Zu teuer!“ an, selbst wenn der Spieler das Ergebnis nehmen darf. |
| `uncapped` | `item` | nein | Das Ergebnis ohne Obergrenze für Verzauberungsstufen, entfällt bei gleichem Ergebnis. Optional. |
| `uncapped_cost` | `i32` | nein | Die Kosten von `uncapped`. Sie können über 32767 liegen. Ein Handler kann `cost` auf höchstens 32767 setzen. Optional. |

## grindstone_prepare

Ein Schleifstein bestimmt nach einer Änderung eines Stapels das Ergebnis. Bei zwei leeren Feldern entfällt das Ereignis. Das von den Handlern festgelegte Ergebnis wird angezeigt und ausgegeben. Ein Abbruch lässt das Ergebnisfeld leer. Die Entnahme leert beide Eingabefelder. Beide Eingabefelder nehmen wie im Grundspiel nur Gegenstände an, die sich abnutzen können oder verzaubert sind. Ist das Ereignis zu groß, protokolliert der Server eine Warnung und verwendet das Ergebnis des Grundspiels.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 92 | 1.61 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Schleifstein, entfällt beim Öffnen ohne Block. Optional. |
| `first` | `item` | nein | Der Stapel im oberen Feld, entfällt bei leerem Feld. Optional. |
| `second` | `item` | nein | Der Stapel im unteren Feld, entfällt bei leerem Feld. Optional. |
| `result` | `item` | ja | Das Ergebnis, entfällt bei leerem Feld. Handler können auch ein eigenes Ergebnis setzen. Optional. |
| `xp_min` | `i32` | ja | Mindestens gewährte Erfahrung, 0 bis 1000000. |
| `xp_max` | `i32` | ja | Höchstens gewährte Erfahrung, 0 bis 1000000. Die Menge wird bei der Entnahme zufällig zwischen beiden Grenzen bestimmt. Werte unter `xp_min` zählen als `xp_min`. |

## enchanting_prepare

Ein Zaubertisch berechnet seine Angebote für einen eingelegten Gegenstand. Bei leerem Feld entfällt das Ereignis. Die Angebote der Handler bestimmen die Anzeige und die Wirkung jeder Schaltfläche. Bei Abbruch gibt es keine Angebote. Der Startwert bleibt erhalten.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 93 | 1.61 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Tisch, entfällt beim Öffnen ohne Block. Optional. |
| `item` | `item` | nein | Der Gegenstand. |
| `enchantable` | `bool` | nein | Ob der Gegenstand normalerweise am Tisch verzaubert werden kann. Auch sonst kann ein Handler Angebote machen. |
| `shelves` | `i32` | nein | Wirksame Bücherregale, 0 bis 32. Das Grundspiel zählt höchstens 15. |
| `lapis` | `i32` | nein | Lapislazuli im Tisch. |
| `seed` | `i32` | nein | Der Startwert für die Angebote. |
| `offers` | `list:nbt` | ja | Die drei Angebote von oben nach unten, jeweils ein Verbund mit `required_level` als erforderlicher Stufe von 0 bis 32767 (0 für kein Angebot), `enchantments` als Stufen von 1 bis 255 je ID sowie `clue` und `clue_level` als sichtbarem Hinweis. Fehlt `clue`, wählt der Server eine der gewährten Verzauberungen. Ist es leer, erscheint kein Hinweis. Die Angebote kosten 1, 2 oder 3 Stufen und ebenso viel Lapislazuli. Ändern sich die Verzauberungen, folgt der Hinweis der neuen Auswahl, sofern er nicht mitgeändert wurde. |

## enchanting_apply

Ein Spieler will einen Gegenstand am Zaubertisch verzaubern. Außer im Kreativmodus erfüllt er die Stufen- und Lapislazuli-Anforderungen. Bei Abbruch bleiben Gegenstand, Kosten, Angebote und Startwert unverändert. Für Angebote ohne Verzauberung entfällt das Ereignis.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 94 | 1.61 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Tisch, entfällt beim Öffnen ohne Block. Optional. |
| `button` | `i32` | nein | Das Angebot, 0 bis 2 von oben nach unten. |
| `item` | `item` | ja | Der Gegenstand vor dem Verzaubern. Handler können ihn ersetzen. Ein Buch wird anschließend zum verzauberten Buch. |
| `enchantments` | `nbt` | ja | Verzauberungen als Stufen von 1 bis 255 je ID. Vorhandene höhere Stufen bleiben erhalten. Ein leerer Verbund fügt keine Verzauberung hinzu, die übrigen Folgen bleiben bestehen. |
| `clue` | `str` | nein | Die angezeigte Verzauberung, entfällt ohne Hinweis. Optional. |
| `clue_level` | `i32` | nein | Die Stufe von `clue`. Optional. |
| `required_level` | `i32` | nein | Die vom Angebot verlangte Stufe. |
| `levels` | `i32` | ja | Abgezogene Stufen, normalerweise 1 bis 3, mindestens 0. Im Kreativmodus werden sie ebenfalls abgezogen. Bei anderen Spielern mit zu wenigen Stufen geschieht nichts. |
| `lapis` | `i32` | ja | Verbrauchter Lapislazuli, normalerweise 1 bis 3, mindestens 0. Im Kreativmodus wird keiner verbraucht. Reicht der Vorrat sonst nicht aus, geschieht nichts. |

## smithing_prepare

Der Schmiedetisch hat ein Ergebnis für die aktuellen Zutaten. Handler können das Ergebnis sowie die Anzahl der verbrauchten Vorlagen und Zusatzmaterialien ändern. Die Entnahme verbraucht immer einen Basisgegenstand. Ein Abbruch lässt das Ergebnisfeld leer. Jedes neue Ergebnis erfordert eine neue Entscheidung, auch bei gestapelten Zutaten. Ist das Ereignis zu groß, protokolliert der Server eine Warnung und verwendet das Ergebnis des Grundspiels.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 95 | 1.61 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Tisch, entfällt beim Öffnen ohne Block. Optional. |
| `recipe` | `str` | nein | Die ID des passenden Rezepts, falls vorhanden. Derzeit wird das Ereignis nur bei einem passenden Rezept ausgelöst. Optional. |
| `template` | `item` | nein | Der Vorlagenstapel, entfällt bei leerem Feld. Optional. |
| `base` | `item` | nein | Der Basisstapel. |
| `addition` | `item` | nein | Der Stapel mit Zusatzmaterial, entfällt bei leerem Feld. Optional. |
| `result` | `item` | ja | Das Ergebnis, falls vorhanden. Ein Handler kann es durch eine leere Bytefolge entfernen. Optional. |
| `template_cost` | `i32` | ja | Verbrauchte Vorlagen, von null bis zur Anzahl im Feld. |
| `addition_cost` | `i32` | ja | Verbrauchtes Zusatzmaterial, von null bis zur Anzahl im Feld. |

## projectile_enter_liquid

Ein Projektil ist in Wasser oder Lava eingetreten. Das Ereignis meldet jeden Eintritt entlang der Flugbahn, auch in Blöcke mit Wasser. Startet das Projektil in der Flüssigkeit oder bleibt es darin, zählt das nicht als Eintritt. Der Server prüft pro Bewegungsabschnitt bis zu 256 Blockpositionen. Das Ereignis lässt sich nicht abbrechen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 96 | 1.71 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | nein | Das Projektil. Über dasselbe Projektil in `projectile_fired` findest du den Gegenstand, mit dem es abgeschossen wurde. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt des Projektils. |
| `pos` | `block_pos` | nein | Der erste Block dieses zusammenhängenden Flüssigkeitsabschnitts. |
| `fluid` | `str` | nein | `minecraft:water` oder `minecraft:lava`. |
| `shooter` | [`handle:entity`](README.md#handles) | nein | Die lebende Entität, der das Projektil gehört, sofern in dieser Welt verfügbar. Optional. |

## jukebox_playlist_advance

Eine Jukebox tauscht gleich eine Platte mit dem Behälter darüber. Ein Abbruch lässt beide Stapel an ihrem Platz. Der Zeiger bleibt im gewählten Fach. Eine vorgesehene Wiederholung der alten Platte findet statt. Eine leere Jukebox kann es im nächsten Tick erneut versuchen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 97 | 1.73 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Die Jukebox. |
| `playlist` | `block_pos` | nein | Der Behälter darüber. |
| `inventory` | [`handle:inventory`](README.md#handles) | nein | Ein schreibgeschütztes Abbild der Wiedergabeliste, das nur in diesem Handler gilt. Bei einer Doppeltruhe nur die Hälfte über der Jukebox. |
| `slot` | `i32` | nein | Das gewählte Fach der Wiedergabeliste, ab null gezählt. |
| `next_disc` | `item` | nein | Die Platte in diesem Fach. |
| `current_disc` | `item` | nein | Die Platte in der Jukebox, fehlt bei leerer Jukebox. Optional. |

## experience_orb_rules

Legt für diesen Tick in allen Welten fest, wie Erfahrungskugeln verschmelzen und eingesammelt werden. Jeder Tick beginnt mit den Vanilla-Werten.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 98 | 1.75 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `merge_distance` | `f64` | ja | Wie viele Blöcke weit eine Kugel über jede Seite ihres Begrenzungsrahmens hinaus nach anderen zum Verschmelzen sucht, von 0 bis 8. Standard ist 0,5. |
| `combine_values` | `bool` | ja | Ob Kugeln mit beliebigen Werten zu einer mit der Summe verschmelzen, bis zu 32.767 EP. Standard ist false, dann verschmelzen nur Kugeln wie in Vanilla. |
| `pickup_limit` | `i32` | ja | Wie viele Kugeln ein Spieler auf einmal einsammelt, von 1 bis 1.024. Standard ist 1. Bei einer Wartezeit von 0 dürfen sie aus mehreren Stapeln kommen, sonst nur aus dem ersten. |
| `pickup_delay` | `i32` | ja | Ticks bis zur nächsten Aufnahme, von 0 bis 20. Standard ist 2. |

## player_client_tick_end

Der Server verarbeitet ein `client_tick_end`-Paket, bevor er die Bewegungsflags des Spielers zurücksetzt. Der Client kann in einem Server-Tick mehrere solcher Pakete senden oder auch keines.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 99 | 1.76 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |

## player_sign_command

Wird vor jedem Befehl auf der angeklickten Seite eines Schilds ausgelöst, wenn Befehle dort erlaubt sind. Ein Abbruch verhindert diesen Befehl und die restlichen Aktionen des Klicks. Nur ein Plugin mit `console` darf den Befehl ändern.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 100 | 1.76 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der auf das Schild geklickt hat. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt des Schilds. |
| `pos` | `block_pos` | nein | Die Blockposition des Schilds. |
| `front` | `bool` | nein | Wahr für die Vorderseite des Schilds, falsch für die Rückseite. |
| `command` | `str` | ja | Der Befehl ohne den ersten führenden `/`, falls vorhanden. |

## player_natural_spawning

Wird höchstens einmal pro Tick für jeden Spieler außerhalb des Zuschauermodus aufgerufen, vor der natürlichen Mob-Erzeugung und nur, wenn eine Mob-Art unter ihrer Obergrenze liegt. Ein Spieler, dessen Verbindung gerade endet, wird nicht abgefragt und zählt mit dem Standardradius. Ein Abbruch nimmt den Beitrag dieses Spielers für diesen Tick zurück. Ein anderer Spieler kann denselben Chunk weiterhin zulassen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 101 | 1.82 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, auch im Kreativmodus. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt des Spielers. |
| `radius` | `i32` | ja | Der Radius in Chunks, anfangs 8. Erlaubt sind ganze Zahlen von 0 bis 8. Bei 0 trägt der Spieler keine Chunks bei. Eine Gruppe kann nur in einem zulässigen Chunk entstehen, dessen Mitte horizontal weniger als das 16-Fache des Radius in Blöcken entfernt ist. |

## fishing_hook_state

Ein Angelhaken wechselt gleich seinen Zustand. Der Wechsel lässt sich nicht abbrechen. Beim Auswerfen und Entfernen des Hakens wird keine Meldung ausgelöst.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 102 | 1.87 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | nein | Der Angelhaken. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt des Hakens. |
| `before` | [`enum:FishingHookState`](types.md#fishinghookstate) | nein | Der aktuelle Zustand. |
| `after` | [`enum:FishingHookState`](types.md#fishinghookstate) | nein | Der nächste Zustand. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler mit der Angel, falls er noch in dieser Welt ist. Optional. |

## entity_land

Ein Spieler oder Lebewesen ist auf einen Block gefallen. Abbrechen unterbindet die Fallreaktion des Blocks und den Schaden.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 103 | 1.88 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Das gelandete Wesen. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block unter dem Wesen. |
| `state` | `u32` | nein | Die Laufzeit-ID des Blockzustands. |
| `distance` | `f64` | ja | Die Fallstrecke in Blöcken, endlich und mindestens null. |

## player_teleport_result

Das Ergebnis von `player_teleport_request` erhält nur die Plugin-Instanz, die die Anfrage gestellt hat. Erfordert `world_write`. Nur bei Erfolg ist das Ziel enthalten.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 104 | 1.89 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `request` | `i64` | nein | Die zurückgegebene Nummer. |
| `reason` | `str` | nein | `moved` bei Erfolg, `unavailable`, wenn der Spieler weg ist, tot ist oder noch nicht wieder eingestiegen ist oder die Welt fehlt, `unloaded` bei fehlenden Chunks oder `denied` bei Ablehnung. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt nach dem Wechsel. Optional. |
| `position` | `vec3` | nein | Die Fußposition nach Umleitungen. Optional. |
| `yaw` | `f32` | nein | Der endgültige Gierwinkel in Grad. Optional. |
| `pitch` | `f32` | nein | Der endgültige Nickwinkel in Grad. Optional. |

## phantom_spawn

Der Spawner für Schlaflosigkeit hat einen Platz für eine Gruppe gefunden. Vor dem Erzeugen der Gruppe fragt er für jedes Mitglied einmal nach. Ein Abbruch überspringt ein Mitglied. Für jedes erzeugte Phantom folgt wie gewohnt entity_spawn.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 105 | 1.91 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, dessen Schlafmangel die Gruppe ausgelöst hat. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der vorgesehene Block für die ganze Gruppe. |
| `index` | `i32` | nein | Die Position in der ursprünglichen Gruppe, ab null. |
| `count` | `i32` | nein | Die vor allen Abbrüchen ausgewürfelte Zahl der Phantome. |
| `abort_group` | `bool` | ja | Auf true setzen und abbrechen, um den Rest der Gruppe dieses Spielers zu überspringen. Die Voreinstellung ist false. Andere Spieler kommen weiterhin an die Reihe. |

## entity_effect_tick

Ein aktiver Effekt steht kurz vor seiner nächsten Wirkung. Ein Abbruch überspringt nur diese Wirkung. Die Zeit läuft weiter.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 106 | 1.95 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der betroffene Spieler, die Kreatur oder der Rüstungsständer. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nein | Der aktive Statuseffekt. |
| `duration` | `i32` | nein | Verbleibende Ticks vor dieser Wirkung, bei unbegrenzter Dauer -1. |
| `amplifier` | `i32` | nein | Die Effektstufe minus eins. |
| `flags` | `u32` | nein | Addiere 1 für Umgebungseffekte, 2 für Partikel und 4 für das Symbol. |
| `player` | [`handle:player`](README.md#handles) | nein | Nur vorhanden, wenn ein Spieler betroffen ist. Optional. |

## fishing_hook_progress

Ein Fisch nähert sich, hat angebissen oder ist entkommen. Diese Meldung lässt sich nicht abbrechen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 107 | 1.109 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | nein | Der Angelhaken. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt des Hakens. |
| `phase` | [`enum:FishingHookProgress`](types.md#fishinghookprogress) | nein | Was gerade am Haken passiert ist. |
| `ticks` | `i32` | nein | Der neue Zähler für die Annäherung oder den Biss, bei einem verpassten Biss null. Regen und Überdachung beeinflussen die Geschwindigkeit der Annäherung. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler mit der Angel, falls er noch in dieser Welt ist. Optional. |

## player_block_contact

Ein Spieler berührt einen der eingebauten Blöcke, die im Ereignisleitfaden aufgeführt sind, etwa Feuer oder Spinnweben. Spätere Versionen können weitere ergänzen. Ein Abbruch unterdrückt nur die Reaktion dieses Blocks bei dieser Berührung. Im nächsten Tick kann derselbe Block das Ereignis erneut auslösen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 108 | 1.116 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der berührte Block. |
| `state` | `u32` | nein | Die Laufzeit-ID des Blockzustands. |

## player_spin_contact

Bevor ein Spieler beim Drehen einen Spieler, eine Kreatur oder einen Rüstungsständer trifft. Abbrechen überspringt dieses Ziel. Die Drehung kann im selben Tick das nächste Ziel erreichen. Ein zugelassener Treffer beendet die Drehung und kehrt die Bewegung wie gewohnt um. Der Client kann trotzdem einen Rückstoß vorhersagen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 109 | 1.117 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität, gegebenenfalls ein Spieler. |

## thrown_egg_hatch

Ein geworfenes Ei ist aufgetroffen. Bei einem Abbruch schlüpft aus diesem Ei nichts. Eier, die als Block schlüpfen, etwa Schildkröteneier, gehören nicht dazu.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 110 | 1.127 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | nein | Das Ei beim Aufprall. Sein Zustand kann während dieses Aufrufs gelesen werden. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt, in der es auftraf. |
| `item` | `item` | nein | Der Gegenstandsstapel des Eis. |
| `shooter` | [`handle:entity`](README.md#handles) | nein | Der lebende Werfer, falls in dieser Welt noch verfügbar. Optional. |
| `rolled` | `i32` | nein | Wie viele Hühner für das Ei ausgelost wurden, von 0 bis 4. Bleibt gleich, wenn `count` geändert wird. |
| `count` | `i32` | ja | Wie viele Mobs schlüpfen sollen, von 0 bis 4. Änderungen erfordern `world_write`. |
| `kind` | [`handle:registry_entry`](README.md#handles) | ja | Der beschwörbare Mob-Typ, anfangs `minecraft:chicken`. Änderungen erfordern `world_write`. |

## entity_construct

Aus einem vollständigen Muster soll ein Golem oder ein Wither entstehen. Ein Abbruch lässt das Muster stehen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 111 | 1.131 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die vorgesehene Entität. Ihr Abbild ist während dieses Aufrufs lesbar. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt, in der das Muster steht. |
| `blocks` | `list:block_pos` | nein | Positionen des Musters in der Reihenfolge der Entfernung, einschließlich der Stellen, an denen Luft sein muss. |
| `states` | `nbt` | nein | Ganzzahlarray der Laufzeit-IDs der Blockzustände in derselben Reihenfolge wie `blocks`. |

## sulfur_cube_swallow

Ein Schwefelwürfel hat einen Block aus der Hand eines Spielers angenommen. Bei Abbruch bleiben beide Stapel an ihrem Platz. Eine Änderung des vorgeschlagenen Gegenstands erfordert `world_write` und lässt den Stapel des Spielers unverändert.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 112 | 1.133 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Schwefelwürfel. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die verwendete Hand. |
| `old` | `item` | nein | Der Block, den der Würfel gegebenenfalls auswerfen würde. Optional. |
| `item` | `item` | ja | Ein zu verschluckender Block. Der endgültige Block muss zulässig sein und einen anderen Typ als der bisherige haben. |

## sulfur_launch

Ein Geysir aus potentem Schwefel hat einer Entität Auftrieb gegeben. Jeder angewandte Impuls wird gemeldet, auch bei Spielern. Ein Filter wählt die hochgeschleuderte Entität aus. Der Aufruf entfällt, wenn Plugins in diesem Tick keine Zeit mehr haben.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 113 | 1.133 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block aus potentem Schwefel. |
| `source` | `block_pos` | nein | Die Austrittsstelle des Geysirs über dem Wasser. |
| `velocity` | `vec3` | nein | Die durch den Impuls hinzugefügte Geschwindigkeit in Blöcken pro Tick. |
| `motion` | `vec3` | nein | Die Geschwindigkeit unmittelbar nach dem Impuls in Blöcken pro Tick. |

## dragon_cloud

Der Atem eines Drachen oder ein Drachenfeuerball erzeugt gleich eine Wolke. Abbrechen verhindert die Wolke und bei einem Feuerball auch den Partikeleffekt beim Aufprall. Das nachfolgende `entity_spawn` kann die Wolke noch ablehnen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 114 | 1.133 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die geplante Wolke. Lies ihren Mittelpunkt mit `entity_snapshot` aus. |
| `source` | [`handle:entity`](README.md#handles) | nein | Der Drache oder der Feuerball. Gleiche den Feuerball auch nach seinem Verschwinden mit `projectile` aus `projectile_hit` ab. |
| `cause` | `str` | nein | `breath` beim Atem eines sitzenden Drachen, `fireball` beim Aufprall eines Feuerballs. |
| `radius` | `f32` | nein | Anfangsradius in Blöcken. |
| `wait_ticks` | `i32` | nein | Anzahl der Ticks, bis die Wolke Effekte anwendet. |
| `duration` | `i32` | nein | Aktive Ticks nach der Wartezeit, sofern die Wolke nicht früher entfernt wird. |
| `targets` | [`list:handle:entity`](README.md#handles) | nein | Bei einem Feuerball bis zu 1024 Kandidaten für den Mittelpunkt in Suchreihenfolge. Die Liste kann leer sein. Die Kandidaten werden nicht unbedingt getroffen. Optional. |
| `more` | `bool` | nein | Bei einem Feuerball wahr, wenn Kandidaten fehlen. Optional. |

## player_change_server

Ein Spieler soll über `player_change_server` auf einen anderen Server des Netzwerks wechseln. Bei einem Abbruch bleibt er hier. Das Ereignis wird nicht ausgelöst, wenn das Netzwerk einen Spieler auf den Einstiegsserver zurückschickt, etwa nach einem Kick.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 115 | 1.136 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `server` | `str` | ja | Die ID des anderen Servers. Ist es kein anderer Server des Netzwerks, bleibt die bisherige Angabe erhalten. |

## mob_block_contact

Ein Mob hat einen Block berührt, der ihn beeinflussen kann. Brich das Ereignis ab, um die Wirkung dieses Blocks für diesen Durchgang zu überspringen. Andere Blöcke und Flüssigkeiten wirken weiterhin. Der Filter wählt den Mob aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 116 | 1.139 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Mob. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block, den der Mob berührt hat. |
| `state` | `u32` | nein | Die Laufzeit-ID des Blockzustands bei der Berührung. |

## structure_placed

Ein Befehl `/place structure` hat alle Chunks fehlerfrei bearbeitet. Das Ereignis tritt einmal in der Region der angegebenen Position auf. Natürliche Generierung und andere Platzierungsbefehle sind ausgeschlossen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 117 | 1.141 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt des Befehls. |
| `structure` | `str` | nein | Die ID der Struktur mit Namensraum. |
| `pos` | `block_pos` | nein | Die angegebene Blockposition. |
| `min` | `block_pos` | nein | Die kleinsten Koordinaten aller Teile nach der Platzierung, jeweils einschließlich. |
| `max` | `block_pos` | nein | Die größten Koordinaten aller Teile nach der Platzierung, jeweils einschließlich. |
| `piece_count` | `i32` | nein | Die Anzahl der Teile im fertigen Strukturstart. |

## plugin_broadcast

Eine Systemnachricht eines Plugins steht an der Barriere bereit. Erfordert `broadcast_filter`. Ein Abbruch verhindert die Zustellung an Spieler und Konsole.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 118 | 1.146 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `plugin` | `str` | nein | ID des sendenden Plugins. Ein Plugin erhält auch seine eigenen Ankündigungen. |
| `message` | `text` | ja | Die zu sendende Textkomponente. |
| `permission` | `str` | nein | Der ursprüngliche Berechtigungsknoten. Eine leere Zeichenfolge steht für alle. |
| `players` | [`list:handle:player`](README.md#handles) | nein | Berechtigte Spieler in der Reihenfolge ihres Beitritts. Handler können keine Spieler hinzufügen. |
| `excluded_recipients` | [`list:handle:player`](README.md#handles) | ja | Diese Spieler auslassen. Eine neue Liste ersetzt alle bisherigen Ausschlüsse. Unbekannte oder doppelte Handles wirken sich nicht aus. Optional. |
| `console` | `bool` | ja | Ob die Konsole eine Kopie erhält. Anfangs wahr. |

## service_change

Ein anderes Plugin hat einen Dienst bereitgestellt oder zurückgezogen. Erfordert `events` und `messaging`.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 119 | 1.149 | global | nein | `services` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `plugin` | `str` | nein | Die ID des Plugins, das den Dienst bereitstellt. |
| `name` | `str` | nein | Der öffentliche Name des Dienstes ohne das Präfix `live:`. |
| `version` | `str` | nein | Die exportierte Version ohne Build-Metadaten. |
| `reason` | `str` | nein | `export` meldet eine Registrierung an. `reload`, `unload`, `faults` oder `budget` melden sie ab. |

## terrain_result

Meldet die Ergebnisse nur der anfragenden Plugin-Instanz. Jede Zeile beschreibt eine frühere Prüfung. Prüfe den Chunk vor der Verwendung erneut.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 120 | 1.154 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `request` | `i64` | nein | Die positive Nummer, die `terrain_request_batch` zurückgibt. |
| `world` | [`handle:world`](README.md#handles) | nein | Die angefragte Welt. Ihr Handle kann abgelaufen sein. |
| `chunks` | `nbt` | nein | In der Reihenfolge der Anfrage, einschließlich Duplikaten. Jeder Verbund enthält die Chunk-Koordinaten `x` und `z`, den Server-`tick` und den `status` `ready`, `expired` oder `closed`. `tick` ist die Zeit der Prüfung, wie `server_tick` sie angibt. Spätere Versionen können weitere Status ergänzen. |

## player_profile_result

Ergebnis für die anfragende Plugin-Instanz. Erfordert `net_http`. Neuladen oder Deaktivieren beendet die Zustellung. Laufende Dienstaufrufe belegen ihren Platz, bis der Server die Antworten abgeholt hat.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 121 | 1.160 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `request` | `i64` | nein | Die positive Nummer, die die Abfrage zurückgibt. Antwortet ein Befehl mit einem Fehler, verwirft der Server dessen Abfragen. |
| `cached` | `bool` | nein | Treffer im gemeinsamen, größenbegrenzten Profilcache, auch bei einem gespeicherten negativen Ergebnis. |
| `status` | `i32` | nein | `ok` bei Erfolg, `not_found`, wenn kein Konto passt oder eine reine Cacheabfrage nichts findet, `io_error`, wenn die Kontodienste ausfallen oder nach Fehlern pausieren, `budget_exceeded` bei einem zu großen Profil. |
| `profile` | `nbt` | nein | UUID, Name und Eigenschaften mit optionalen Signaturen. Der Server kann Eigenschaften im Ereignis nach Namen gruppieren. Optional. |

## portal_exit

Wird einmal für die Entität ausgelöst, die das Portal durchquert. Nach `portal_use` und etwaigen Änderungen in `player_teleport` stehen Landepunkt und Geschwindigkeit fest. Ein Filter wählt diese Entität aus. Die Reise kann noch scheitern. Für das Setzen und Löschen von `velocity` ist `world_write` nötig. Das Ereignis lässt sich nicht abbrechen. Brich `portal_use` ab, um eine Reise zu stoppen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 122 | 1.164 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die reisende Entität in der Ausgangswelt. Alles außer Spielern liest du mit `entity_snapshot`. Die NBT-Daten sind hier nicht lesbar, und auf dem Weg in eine andere Welt liefern die übrigen Aufrufe `stale_handle`. |
| `from` | [`handle:world`](README.md#handles) | nein | Die Welt, die sie verlässt. |
| `to` | [`handle:world`](README.md#handles) | nein | Die Zielwelt nach etwaigen Änderungen. |
| `portal` | `str` | nein | Der ursprüngliche Weg, `nether`, `end` oder `gateway`. |
| `destination` | `vec3` | nein | Die endgültigen Landekoordinaten in `to`. |
| `before` | `vec3` | nein | Die Bewegung, die in die Berechnung eingeht. Bei Spielern ist das die letzte dem Server bekannte Bewegung. Bei einem Fahrzeug kann es die des Fahrers sein. Sie kann von der gespeicherten Geschwindigkeit abweichen. |
| `proposed` | `vec3` | nein | Die übliche absolute Geschwindigkeit nach einer Drehung oder einem Zurücksetzen, in Blöcken pro Tick. Sie kann außerhalb dessen liegen, was `velocity` annimmt. |
| `velocity` | `vec3` | ja | Absolute Geschwindigkeit für diese Reise. Das Feld fehlt anfangs. Jede Komponente muss endlich sein und zwischen -10 und 10 Blöcken pro Tick liegen, beide Grenzen eingeschlossen. Auch beim Wert von `proposed` gilt die Geschwindigkeit als absolut. Entferne das Feld, um die üblichen relativen Flags beizubehalten. Optional. |

## player_drop_result

Das Ergebnis des vorgemerkten Wurfs. Erfordert `world_write`. Nur die anfragende Plugininstanz erhält das Ergebnis, solange sie und die Sitzung des Spielers noch aktiv sind. Schlägt der Befehl fehl, wird die Anfrage verworfen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 123 | 1.169 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der den Befehl ausgeführt hat. |
| `request` | `i64` | nein | Die beim Aufruf übergebene Zahl. |
| `slot` | `i32` | nein | Der Quellslot oder -1, wenn das Plugin den Stapel bereitgestellt hat. |
| `removed` | `i32` | nein | Anzahl der aus dem Inventar entnommenen Gegenstände. Null bei Ablehnung oder wenn das Plugin den Stapel bereitgestellt hat. |
| `emitted` | `i32` | nein | Anzahl der Gegenstände, die nach allen Änderungen in der Welt erschienen sind. Null bei Ablehnung. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die neue Gegenstandsentität, nur bei Erfolg. Optional. |
| `reason` | `str` | nein | `dropped` bei Erfolg, `denied` bei Ablehnung oder `changed`, wenn die Voraussetzungen nicht mehr erfüllt sind. |

## player_bed_enter

Ein Spieler schläft gleich in einem Bett ein, alle Prüfungen sind bestanden. Sein Spawnpunkt ist bereits gesetzt. Bei einem Abbruch bleibt er wach und erhält keine Meldung.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 124 | 1.180 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt des Betts. |
| `pos` | `block_pos` | nein | Das Kopfende des Betts. |

## player_bed_leave

Ein Spieler ist aus dem Bett aufgestanden, am Morgen, über die Schaltfläche, durch einen Treffer oder eine Teleportation. Verlässt er den Server im Schlaf, wird nur `player_quit` ausgelöst. Weckt ihn der Live-Aufruf eines Plugins, wird nichts ausgelöst.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 125 | 1.180 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt des Betts. |
| `pos` | `block_pos` | nein | Das Kopfende des Betts. Ein Strohbett ist dann schon verschwunden. |

## player_game_mode_change

Der Spielmodus eines Spielers wechselt gleich zu einem anderen. Bei einem Abbruch behält er den bisherigen. Eine Änderung durch einen Handler dieses Ereignisses löst es nicht erneut aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 126 | 1.180 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `old` | [`enum:GameMode`](types.md#gamemode) | nein | Der bisherige Modus. |
| `new` | [`enum:GameMode`](types.md#gamemode) | nein | Der neue Modus. |
| `cause` | [`enum:GameModeCause`](types.md#gamemodecause) | nein | Der Grund für die Änderung. Spätere Versionen können weitere ergänzen. |

## player_sign_change

Ein Spieler hat ein Schild fertig beschriftet, das er bearbeiten darf. Bei einem Abbruch bleibt das Schild, wie es war, und er muss es zum Schreiben erneut öffnen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 127 | 1.180 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt des Schilds. |
| `pos` | `block_pos` | nein | Die Blockposition des Schilds. |
| `front` | `bool` | nein | Wahr für die Vorderseite des Schilds, falsch für die Rückseite. |
| `lines` | `list:str` | ja | Die vier Zeilen als reiner Text, vor dem Textfilter. Eine hier gesetzte Liste muss vier Zeilen haben, jede mit höchstens 384 UTF-16-Einheiten und ohne Steuerzeichen oder `§`. Eine geänderte Zeile wird nicht gefiltert. |

## player_book_edit

Ein Spieler speichert oder signiert ein Buch mit Feder, das er hält. Bei einem Abbruch bleibt das Buch, wie es war, und das sieht er auch. Was ein Handler am Inventar ändert, geschieht nach dem Speichern des Buchs.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 128 | 1.180 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `slot` | `i32` | nein | Der Inventarslot des Buchs, 0 bis 8 oder 40 für die Nebenhand. |
| `pages` | `list:str` | ja | Die Seiten als reiner Text, vor dem Textfilter. Höchstens 100, jede mit höchstens 1024 UTF-16-Einheiten. Eine geänderte Seite wird nicht gefiltert. |
| `title` | `str` | ja | Der Titel, nur beim Signieren. Er lässt sich durch einen anderen mit 1 bis 32 UTF-16-Einheiten ersetzen, aber nicht hinzufügen oder weglassen. Optional. |

## player_custom_click

Der Client eines Spielers hat eine benutzerdefinierte Klickaktion gesendet, aus einem `custom`-Klickereignis in einem Text oder einer Dialogschaltfläche. Ein Client kann jederzeit jede ID und jeden Inhalt senden, prüfe daher beides. Schaltflächen eines `dialog` aus `virtual_create` lösen es nicht aus, denn die Antwort geht an dessen eigenen Handler.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 129 | 1.180 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `action` | `str` | nein | Die ID der Aktion, etwa `shop:buy`. |
| `payload` | `nbt` | nein | Was mitgesendet wurde. Es kann jedes NBT-Tag sein, nicht nur ein Compound. Optional. |

## player_trade

Ein Spieler schließt gleich einen Handel mit einem Dorfbewohner oder fahrenden Händler ab. Das Ereignis wird einmal pro Handel ausgelöst, bevor etwas bezahlt ist, und nur, wenn der Handel zustande käme. Umschalt-Klick und Strg+Q handeln einzeln nacheinander. Ein Abbruch beendet den Klick, die Handel davor bleiben bestehen. Kein Feld lässt sich ändern. Der Handel entfällt auch, wenn ein Handler die Angebote des Händlers oder Inventar, Mauszeiger, gewählten Schnellzugriffsslot, Menü, Welt, Spielmodus oder Position des Spielers ändert. Wird der Spieler getötet oder der Händler entfernt, geschieht das erst nach dem ganzen Klick. Brich das Ereignis dann ebenfalls ab.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 130 | 1.182 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Dorfbewohner oder fahrende Händler. |
| `offer` | `i32` | nein | Die Stelle des Angebots in der Liste des Händlers, beginnend bei null. |
| `cost` | `item` | nein | Was dieser Handel vom ersten verlangten Gegenstand nimmt, Rabatte eingerechnet. |
| `second_cost` | `item` | nein | Was er vom zweiten Gegenstand nimmt, falls einer verlangt wird. Optional. |
| `result` | `item` | nein | Was der Handel gibt. |
| `batch` | `i32` | nein | Nummer des Handels bei diesem Klick, beginnend bei eins. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nein | Die Aktion des Klicks. |
| `button` | `i32` | nein | Die Maustaste oder Taste der Schnellzugriffsleiste. |

## player_station_take

Ein Spieler entnimmt gleich das Ergebnis einer Steinsäge, eines Webstuhls oder eines Kartentischs. Das Ereignis wird einmal pro Entnahme ausgelöst, bevor etwas verbraucht ist, und nur, wenn die Entnahme zustande käme. Umschalt-Klick, Strg+Q und Doppelklick entnehmen die Ergebnisse einzeln nacheinander. Ein Abbruch beendet den Klick, die Entnahmen davor bleiben bestehen. Kein Feld lässt sich ändern. Die Entnahme entfällt auch, wenn ein Handler die Auswahl im Menü oder Inventar, Mauszeiger, gewählten Schnellzugriffsslot, Menü, Welt, Spielmodus oder Position des Spielers ändert. Wird der Spieler getötet oder der Block entfernt, geschieht das erst nach dem ganzen Klick. Brich das Ereignis dann ebenfalls ab. Menüs aus `inventory_open_virtual` lösen es nicht aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 131 | 1.182 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Block in der Welt des Spielers. Entfällt bei einem Menü, das ohne Block geöffnet wurde. Optional. |
| `station` | [`enum:Station`](types.md#station) | nein | Welcher Block es ist. Spätere Versionen können weitere hinzufügen. |
| `recipe` | `str` | nein | Die ID des Rezepts, nur bei einer Steinsäge. Optional. |
| `inputs` | `nbt` | nein | Die ganzen Eingabestapel vor dieser Entnahme, mit dem Slot als Schlüssel. Eine Steinsäge hat nur `0`. Ein Webstuhl hat das Banner in `0`, den Farbstoff in `1` und eine etwaige Bannervorlage in `2`. Ein Kartentisch hat die Karte in `0` und das Hinzugefügte in `1`. Leere Slots entfallen. |
| `result` | `item` | nein | Das Ergebnis, wie das Menü es zeigt. Eine vergrößerte oder gesperrte Karte bekommt ihre neue ID erst nach dem Ereignis. |
| `batch` | `i32` | nein | Nummer der Entnahme bei diesem Klick, beginnend bei eins. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nein | Die Aktion des Klicks. |
| `button` | `i32` | nein | Die Maustaste oder Taste der Schnellzugriffsleiste. |

## entity_tame

Eine Kreatur bekommt gleich einen Spieler als Besitzer, weil er sie gefüttert hat oder weil das Pferd, das er reitet, nachgibt. Das Ereignis wird ausgelöst, bevor etwas davon geschieht, und nie bei einem misslungenen Versuch. Ein Abbruch macht daraus einen misslungenen Versuch: Das Futter ist verbraucht, und ein gerittenes Pferd wirft den Spieler ab. Kein Feld lässt sich ändern. Beim Füttern geschieht nichts und das Futter bleibt, wenn ein Handler die Kreatur entfernt oder versetzt, ihre Ausrüstung ändert oder den gehaltenen Gegenstand, den gewählten Platz der Schnellzugriffsleiste, das Menü, die Welt, den Spielmodus oder die Position des Spielers ändert. Bei einem gerittenen Pferd gilt es als Abbruch, wenn ein Handler den Spieler oder das Pferd versetzt, das Pferd entfernt oder dessen Ausrüstung ändert. Das Ereignis wird nicht ausgelöst, wenn ein Fuchs oder Ozelot Vertrauen fasst, wenn ein Jungtier schon zahm geboren wird, sowie bei Befehlen und dem, was Plugins tun.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 132 | 1.184 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Kreatur. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, dem sie gehören würde. |

## entity_breed

Zwei Kreaturen bekommen gleich Nachwuchs. Das Ereignis wird ausgelöst, bevor es das Junge gibt und bevor sich ein Elternteil ändert, auch bei Dorfbewohnern, die ein freies Bett gefunden haben, und bei Schildkröten, Fröschen und Schnüfflern, die Eier legen. Nach einem Abbruch gibt es kein Junges, kein Ei, keine Erfahrung und keinen Fortschritt. Tiere sind dann nicht mehr paarungsbereit und können sofort wieder gefüttert werden. Dorfbewohner verhalten sich, als hätten sie kein Bett gefunden, und ihre verzehrte Nahrung bleibt verbraucht. Es gilt als Abbruch, wenn ein Handler einen Elternteil entfernt, versetzt oder dessen Ausrüstung ändert. Kein Feld lässt sich ändern. Für das Junge folgt `entity_spawn` mit dem Grund `breeding`. Wird nur das abgebrochen, sind die Eltern so, als hätten sie es bekommen. Das Ereignis wird nicht ausgelöst, wenn ein Spawn-Ei auf eine Kreatur angewendet wird, wenn Eier schlüpfen oder wenn sich ein Hilfsgeist oder Shulker verdoppelt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 133 | 1.184 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Elternteil, der gerade am Zug ist. |
| `partner` | [`handle:entity`](README.md#handles) | nein | Der andere Elternteil. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der `entity` gefüttert hat, sonst der, der `partner` gefüttert hat. Fehlt, wenn keiner von beiden online ist, und bei Dorfbewohnern. Optional. |
| `kind` | [`handle:registry_entry`](README.md#handles) | nein | Der Entitätstyp des Jungen oder dessen, was aus den Eiern schlüpft. |
| `egg` | `bool` | nein | Ob sie stattdessen Eier dafür legen. |

## entity_shear

Eine Schere nimmt einer Kreatur gleich etwas ab: Wolle, Pilze, einen Kürbis, die Blume eines Kupfergolems, den Block in einem Schwefelwürfel oder einen Sattel, Teppich, ein Geschirr oder eine Wolfsrüstung. Das Ereignis wird für Spieler und Werfer ausgelöst, bevor etwas fällt und bevor sich die Schere abnutzt. Nach einem Abbruch bleiben Kreatur und Schere, wie sie waren, und ein Werfer klickt wie bei einem Fehlschlag. Kein Feld lässt sich ändern. Dasselbe geschieht, wenn ein Handler die Kreatur entfernt oder versetzt, ihre Ausrüstung ändert oder den gehaltenen Gegenstand, den gewählten Platz der Schnellzugriffsleiste, das Menü, die Welt, den Spielmodus oder die Position des Spielers ändert. Bei einer Mooshroom folgt `entity_convert`, bevor etwas fällt. Das Ereignis wird nicht ausgelöst, wenn eine Leine durchgeschnitten wird, bei Bienenstöcken und bei dem, was Plugins tun.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 134 | 1.184 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Kreatur. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler mit der Schere. Optional. |
| `pos` | `block_pos` | nein | Der Werfer in der Welt der Kreatur. Optional. |
| `tool` | `item` | nein | Die Schere. |
| `equipment` | `item` | nein | Was die Kreatur trägt oder hält und verlieren würde. Fehlt bei Wolle, Pilzen und einem Kürbis. Optional. |

## entity_convert

Eine Kreatur verwandelt sich gleich in eine andere Art. Von der neuen gibt es noch nichts. Bei einem Abbruch bleibt sie, wie sie ist, und eine abgelaufene Wartezeit beginnt wieder ganz von vorn. Zu einem Zombie im Wasser wird also erst danach wieder gefragt. Ein Zombiedorfbewohner muss neu geheilt werden, und eine Kaulquappe wächst wieder von Anfang an. Ein von einem Zombie getöteter Dorfbewohner stirbt wie durch jeden anderen Treffer, ein Blitz verletzt ein Schwein oder einen Dorfbewohner wie andere Kreaturen, und eine Mooshroom wird nicht geschoren. Es gilt als Abbruch, wenn ein Handler die Kreatur entfernt, versetzt oder ihre Ausrüstung ändert. Was ein Handler der Kreatur sonst antut, etwa Schaden oder ein Effekt, kommt womöglich erst nach der Verwandlung und geht verloren. Brich also zusätzlich ab, wenn es zählen soll. Kein Feld lässt sich ändern. Für die neue Kreatur folgt `entity_spawn` mit dem Grund `conversion`. Das Ereignis wird nicht ausgelöst, wenn sich ein Schleim teilt, wenn ein Kupfergolem zur Statue wird, für Kreaturen in einem Chunk, der geladen wird, und für das, was Plugins tun.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 135 | 1.184 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Kreatur, wie sie jetzt ist. |
| `kind` | [`handle:registry_entry`](README.md#handles) | nein | Der Entitätstyp, in den sie sich verwandelt. |
| `cause` | [`enum:ConversionCause`](types.md#conversioncause) | nein | Der Grund. Spätere Versionen können weitere ergänzen. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der eine Mooshroom schert. Fehlt in allen anderen Fällen. Optional. |

## block_form

Ein Block entsteht gleich von selbst: Bruchstein, Obsidian, Basalt oder Stein, wo Lava auf etwas trifft, brüchiges Eis oder Eis aus Wasser, eine Schneeschicht oder Beton aus seinem Trockenbeton. Das Ereignis tritt ein, bevor sich der Block ändert, und nicht bei einer Änderung, die ein geschützter Bereich verweigert. Bei einem Abbruch bleibt der Block, wie er ist, und der Server kann bei der nächsten Aktualisierung des Blocks erneut fragen. Was ein Spieler, ein Mob, ein Befehl oder ein Plugin platziert, löst es nicht aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 136 | 1.185 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block. |
| `state` | `u32` | nein | Die Laufzeit-ID seines jetzigen Blockzustands. |
| `result` | `u32` | ja | Die Laufzeit-ID des Blockzustands, den er bekommt. Möglich ist jeder Block außer einer Flüssigkeit und, wenn `state` ein Trockenbeton ist, einem Trockenbeton. |

## player_initial_spawn

Vor dem Laden der Chunks für den Beitritt. Welt und Position zusammen auf ein sicheres Ziel setzen. Der Server prüft den Boden nicht. Abbrechen trennt die Verbindung. Nicht bei einem laufenden Neustart oder Respawn.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 137 | 1.187 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler ist noch offline. Nur für Berechtigungsprüfungen. |
| `uuid` | `str` | nein | UUID in Kleinbuchstaben mit Bindestrichen. |
| `name` | `str` | nein | Profilname. |
| `first_join` | `bool` | nein | Weder Spielerdaten noch ein früherer Besuch sind bekannt. |
| `world` | [`handle:world`](README.md#handles) | ja | Geladene Zielwelt. |
| `at` | `vec3` | ja | Zielposition. |
| `reason` | `text` | ja | Nachricht beim Abbruch. |

## player_admission

Direkt nach der Konfiguration, vor dem Beitritt. Das Ziel steht fest. Abbrechen verweigert den Beitritt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 138 | 1.187 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler ist noch offline. Nur für Berechtigungsprüfungen. |
| `uuid` | `str` | nein | UUID in Kleinbuchstaben mit Bindestrichen. |
| `name` | `str` | nein | Profilname. |
| `first_join` | `bool` | nein | Weder Spielerdaten noch ein früherer Besuch sind bekannt. |
| `world` | [`handle:world`](README.md#handles) | nein | Geladene Zielwelt. |
| `at` | `vec3` | nein | Zielposition. |
| `reason` | `text` | ja | Nachricht beim Abbruch. |

## player_advancement_criterion

Vor dem Gewähren eines neuen Kriteriums außerhalb eines Live-Aufrufs. Abbrechen lässt den Fortschritt unverändert.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 139 | 1.191 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spieler. |
| `advancement` | `str` | nein | ID des Fortschritts. |
| `criterion` | `str` | nein | Name des Kriteriums. |

## entity_leash

Ein Spieler bindet eine Entität gleich an einen neuen Halter: mit einer Leine, die er auf eine Kreatur oder ein Boot anwendet, indem er das, was er führt, an einen Zaun oder eine andere Entität bindet, oder indem er es von einem Zaun zurücknimmt. Das Ereignis wird für jede Entität einmal ausgelöst, bevor eine Leine verbraucht wird, ein Knoten erscheint oder die bisherige Leine abgeht. Nach einem Abbruch bleibt diese Entität, wie sie war, und die Benutzung endet dort, wenn keine zum Anbinden übrig ist. Kein Feld lässt sich ändern. Es wird gar nichts angebunden, wenn ein Handler eine der Entitäten oder den Halter entfernt oder versetzt, deren Ausrüstung ändert oder den gehaltenen Gegenstand, den gewählten Platz der Schnellzugriffsleiste, das Menü, die Welt, den Spielmodus oder die Position des Spielers ändert. Das Ereignis wird nicht ausgelöst für die Lamas eines fahrenden Händlers, für eine Kreatur, die sich verwandelt und ihre Leine behält, für eine Leine, die mit ihrem Chunk geladen wird, sowie bei Befehlen und dem, was Plugins tun.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 140 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Kreatur oder das Boot, das angebunden wird. |
| `holder` | [`handle:entity`](README.md#handles) | nein | Was sie halten würde: ein Spieler, eine Kreatur, ein Boot oder der Knoten an einem Zaun. Fehlt, wenn der Zaun noch keinen Knoten hat. Optional. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der es tut. |
| `pos` | `block_pos` | nein | Der Zaun in der Welt der Entität. Fehlt, wenn sie nicht an einen gebunden wird. Optional. |

## entity_unleash

Eine Entität kommt gleich von der Leine und ist dann frei. Das Ereignis wird für jede Entität einmal ausgelöst, bevor eine Leine fällt und bevor sich eine Schere abnutzt. Nach einem Abbruch bleibt sie an der Leine. Nur beim Grund `holder_gone` hat ein Abbruch keine Wirkung, weil nichts mehr da ist, das sie halten könnte. Bei `distance` wird sie dann zurückgezogen, und das Ereignis wird erst wieder ausgelöst, nachdem sie in Reichweite war. Bei `boarding` wird es im nächsten Tick der Kreatur ausgelöst, wenn sie schon mitfährt, und nach einem Abbruch fährt sie an der Leine mit. Bleiben alle Leinen dran, nutzt sich die Schere nicht ab und ein Werfer klickt wie bei einem Fehlschlag, eine Feuerwerksrakete wird aber wie üblich benutzt. Kein Feld lässt sich ändern. Bei der Benutzung durch einen Spieler oder Werfer kommt nichts von der Leine, wenn ein Handler eine der Entitäten entfernt oder versetzt, deren Ausrüstung ändert oder den gehaltenen Gegenstand, den gewählten Platz der Schnellzugriffsleiste, das Menü, die Welt, den Spielmodus oder die Position des Spielers ändert. Das Ereignis wird nicht ausgelöst für eine Entität, die einen neuen Halter bekommt, denn das ist `entity_leash`, für eine, die stirbt, entfernt wird, in einen Eimer oder Bienenstock kommt, die Welt wechselt oder sich verwandelt, sowie bei Befehlen und dem, was Plugins tun.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 141 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Kreatur oder das Boot an der Leine. |
| `holder` | [`handle:entity`](README.md#handles) | nein | Was sie hält: ein Spieler, eine Kreatur, ein Boot oder der Knoten an einem Zaun. Fehlt beim Grund `holder_gone`. Optional. |
| `cause` | [`enum:UnleashCause`](types.md#unleashcause) | nein | Der Grund. Spätere Versionen können weitere Werte ergänzen. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der es tut. Fehlt, wenn es kein Spieler ist. Optional. |
| `pos` | `block_pos` | nein | Der Werfer, der sie durchschneidet, in der Welt der Entität. Optional. |

## entity_equip

Eine Kreatur trägt gleich einen neuen Gegenstand oder nimmt ihn in die Hand: einen, den sie vom Boden aufhebt, einen, den ihr ein Spieler gibt, oder einen aus einem Werfer. Das Ereignis wird ausgelöst, bevor etwas den Besitzer wechselt. Auch derselbe Gegenstand mit anderer Abnutzung ist ein neuer. Nach einem Abbruch bleibt die Kreatur, wie sie war. Ein Gegenstand am Boden bleibt liegen, und die Kreatur beachtet ihn 30 Sekunden lang nicht. Ein Spieler behält den Gegenstand, und ein Werfer klickt wie bei einem Fehlschlag. Kein Feld lässt sich ändern. Dasselbe geschieht, wenn ein Handler die Kreatur entfernt oder versetzt, ihre Ausrüstung ändert, den Gegenstand am Boden entfernt oder den gehaltenen Gegenstand, das Inventar, den gewählten Platz der Schnellzugriffsleiste, das Menü, die Welt, den Spielmodus oder die Position des Spielers ändert. Das Ereignis wird nicht ausgelöst für das, womit eine Kreatur erscheint oder geladen wird, für eine neue Anzahl desselben Gegenstands, für das, was abgelegt wird, und für das, was eine Kreatur selbst herstellt, umräumt oder verbraucht. Es wird auch nicht ausgelöst für das, was ins Inventar eines Dorfbewohners oder Hilfsgeists kommt, für Spieler, Rüstungsständer und Mannequins sowie bei Befehlen und dem, was Plugins tun. Ein Block, den ein Spieler einem Schwefelwürfel gibt, löst stattdessen `sulfur_cube_swallow` aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 142 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Kreatur. |
| `slot` | `str` | nein | Der Ausrüstungsplatz, etwa mainhand oder chest. |
| `old` | `item` | nein | Was jetzt auf dem Platz ist. Fehlt, wenn er leer ist. Optional. |
| `item` | `item` | nein | Was auf den Platz kommt. |
| `source` | [`enum:EquipSource`](types.md#equipsource) | nein | Wie die Kreatur daran kommt. Spätere Versionen können weitere Werte ergänzen. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der ihn gibt. Fehlt, wenn es kein Spieler ist. Optional. |
| `pos` | `block_pos` | nein | Der Werfer in der Welt der Kreatur. Optional. |
