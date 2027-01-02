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

Ein Client hat den Serverstatus für die Serverliste abgefragt. Änderungen an den Feldern ändern die Antwort. Seit 1.193 schließt ein Abbruch die Verbindung ohne Antwort.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | net | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Die Verbindung, über die der Ping einging. |
| `protocol` | `u32` | ja | Die vom Client angegebene Protokollversion. Wenn du sie änderst, legst du damit die Protokollnummer in der Statusantwort fest. |
| `motd` | `text` | ja | Die Nachricht des Tages. |
| `online` | `i32` | ja | Die angezeigte Spielerzahl. |
| `max_players` | `i32` | ja | Die angezeigte maximale Spielerzahl. |
| `version_name` | `str` | ja | Der angezeigte Versionsname. |
| `sample` | `list:str` | ja | Die Namen, die ein Client beim Zeigen auf die Spielerzahl auflistet. Gesendet werden die ersten 100 mit je höchstens 256 Bytes. |
| `hide_players` | `bool` | ja | Ob Zahlen und Namen weggelassen werden, sodass Clients `???` zeigen. |
| `icon` | `str` | ja | Ein Symbol anstelle des servereigenen, ein PNG mit 64 mal 64 Pixeln in Base64. Entfällt, bis ein Handler eines angibt. Ein leeres zeigt keines. Eines, das kein Base64 oder größer als 64 KiB ist, ändert nichts. Optional. |
| `contact` | `str` | ja | Wie der Serverbetreiber zu erreichen ist, `status-contact-details` in `server.properties`. Leer für keine Angabe. Ein Wert über 1 KiB ändert nichts. Neu in Calcite 1.193. |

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
| `to_player` | `bool` | ja | Wird nie gesendet. Setze true, damit auch der beitretende Spieler die Nachricht erhält. Sonst erhält er sie wie in Vanilla nicht. Neu in Calcite 1.193. Optional. |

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
| `kicked` | `bool` | nein | Ob er geht, weil er geworfen wurde. Entfällt sonst. Seit 1.193. Optional. |

## player_kick

Ein Spieler soll vom Server geworfen werden. Bei einem Abbruch bleibt er verbunden.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `reason` | `text` | ja | Der Grund, den der Spieler sieht. |
| `by_plugin` | `bool` | nein | Ob ein Plugin es mit `player_kick` verlangt hat und nicht `/kick`. Seit 1.193. |
| `leave_message` | `text` | ja | Was alle anderen erfahren, wenn er geht. Solange ein Plugin läuft, das sich nach Paper richtet, ist der Name darin wie dort nicht anklickbar. Ohne Angabe erfährt es niemand. Seit 1.193. Optional. |
| `cause` | `str` | nein | Der Grund: `command` für `/kick`, `plugin`, `ban` für `/ban`, `ip_ban` für `/ban-ip`, `whitelist`, wenn er auf einer durchgesetzten Whitelist fehlt, `idle` nach zu langer Untätigkeit oder `flying`, wenn der Server jemanden wirft, der zu lange schwebt. Alle außer den ersten beiden kommen nur, solange ein Plugin mit `whole_world` geladen ist. Seit 1.193. Optional. |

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
| `gateway` | `block_pos` | nein | Das Endtransitportal in seiner jetzigen Welt, das ihn mitnimmt. Hosts ab 1.193 senden es. Optional. |
| `yaw` | `f32` | ja | In welche Richtung er blicken wird, in Grad. Mit `facing` in `/tp` dreht er sich erst am Ziel. Dann ist es die Blickrichtung davor. Hosts ab 1.193 senden es. Optional. |
| `pitch` | `f32` | ja | Wie weit er nach oben oder unten blicken wird, in Grad. Hosts ab 1.193 senden es. Optional. |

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
| `yaw` | `f32` | ja | In welche Richtung er blicken wird. Seit 1.193. |
| `pitch` | `f32` | ja | Wie weit nach oben oder unten. Seit 1.193. |
| `kind` | `str` | nein | Woran er wieder einsteigt: `bed`, `anchor`, `forced` für einen von Befehl oder Plugin festgelegten Ort oder `world`. Seit 1.193. |
| `missing` | `bool` | nein | Ob sein Bett oder Anker fehlt. Seit 1.193. |
| `ends` | `bool` | nein | Ob er aus dem Abspann des Endes kommt und nicht nach dem Tod. Seit 1.193. |
| `asked` | `bool` | nein | Ob ein Plugin den Wiedereinstieg auslöst und nicht der Client. Seit 1.193. |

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
| `shown` | `nbt` | ja | Was statt des Textes zu sehen ist. Der Text selbst geht so mit, wie ihn sein Absender signiert hat. `lines` ist eine Liste von Compounds mit `to`, einer Liste von Handles der Spieler, und `text`, einer Textkomponente. Mit `whole` gleich 1 ist `text` die ganze Zeile, sonst nur das, was nach dem Namen des Absenders steht. `console` ist die Textkomponente für die Konsole. Eine leere wird nicht protokolliert. Wer in keiner Zeile steht, erhält die Nachricht unverändert. Seit 1.193. Optional. |
| `by_plugin` | `bool` | nein | Ob ein Plugin ihn das sagen ließ. Entfällt, wenn er es selbst geschrieben hat. Optional. |

## command_preprocess

Ein Befehl wird gleich ausgeführt, entweder von einem Spieler in seiner Region oder von der Konsole an der Synchronisationsbarriere. Änderungen am Feld `command` der Konsole erfordern `console`. Ohne diese Berechtigung liefert der Aufruf `missing_capability`.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der den Befehl gesendet hat. Bei Konsolenbefehlen entfällt dieses Feld. Optional. |
| `command` | `str` | ja | Der Befehl ohne den vom Spieler eingegebenen Schrägstrich `/`. Beginnt er nach einer Änderung mit `/`, wird er nur ausgeführt, wenn ein Plugin einen entsprechenden Befehl wie `//set` registriert hat. Andernfalls wird er verworfen. |
| `rcon` | `bool` | nein | Ob er über RCON kam. Entfällt, wenn nicht. Optional. |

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
| `at` | `vec3` | nein | Die angeklickte Stelle des Blocks als Position in der Welt. Seit 1.193. |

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
| `at` | `vec3` | nein | Die angeklickte Stelle der Entität, von ihren Füßen aus. Seit 1.193. |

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
| `drop_data` | `list:nbt` | ja | Was ein Plugin den fallenden Gegenstandsentitäten gegeben hat, eine Compound je Eintrag in `drops`, in derselben Reihenfolge. Jede wird beim Spawnen mit ihrem Gegenstand zusammengeführt, wie `nbt` bei `item_drop`, und er bekommt ihre `UUID`. Fehlt, bis ein Plugin es setzt. Eine Liste mit einer anderen Länge als `drops` bewirkt nichts. Hinzugefügt in Calcite 1.193. Optional. |
| `stays` | `bool` | nein | Ob der Block stehen bleibt, was auch immer mit dem Ereignis geschieht, wie ein Befehlsblock bei einem Spieler ohne Berechtigung. Nur für Paper gemachte Plugins erfahren davon; entfällt sonst. Seit 1.193. Optional. |
| `told` | `bool` | nein | Ob es nur noch um das Fallende geht, weil das Plugin vom Abbau schon weiß: Es ließ den Spieler den Block selbst mit `break_block` abbauen, oder das Ereignis kommt ein zweites Mal, wie `drops_later` es verlangt hat. Entfällt sonst. Seit 1.193. Optional. |
| `drops_later` | `i32` | ja | Steht auf 1, wenn Plugins mit `follows = "paper"` erst später vom Fallenden erfahren können. Setzt eines davon 2, bekommen alle diese Plugins das Ereignis noch einmal mit `told`, sobald der Block weg ist und das Werkzeug abgenutzt wurde. `drops` ist dann, was gleich herunterfällt. Bei 0 erfährt es niemand, und mit `told` fällt bei 0 kein Gegenstand. Entfällt sonst. Seit 1.193. Optional. |
| `data` | `nbt` | nein | Die Blockentität, wie sie war, wenn das Ereignis noch einmal kommt, wie `drops_later` es verlangt hat. Entfällt sonst. Seit 1.193. Optional. |

## block_place

Ein Spieler platziert einen Block. Das Ereignis tritt ein, bevor der Server den Block setzt oder den Gegenstand verbraucht. Bei Abbruch bleiben die Welt und der gehaltene Stapel unverändert. Ein Plugin mit `follows = "paper"` erhält es auch, wenn ein Spieler einen Block verändert, indem er einen Gegenstand auf ihn anwendet, etwa eine Kerze anzündet. Andere Plugins erhalten es dann nicht.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 15 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Position des platzierten Blocks. |
| `state` | `u32` | ja | Die Laufzeit-ID des Blockzustands. |
| `against` | `block_pos` | nein | Der Block, an dem der neue Block platziert wurde. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Hand, die den Block hält. Seit 1.193. |
| `data` | `nbt` | ja | Was seine Blockentität enthalten wird, wie der Gegenstand es vorgibt und `block_entity_nbt_read` es zeigen würde. Fehlt bei einem Block ohne Blockentität. Was ein Handler setzt, erhält sie, sobald der Block gesetzt ist. `id`, `x`, `y` und `z` lassen sich nicht ändern. Seit 1.193. Optional. |

## item_drop

Ein Spieler lässt einen Gegenstand fallen. Bei einem Abbruch bleibt der Gegenstand an seinem Platz. Im Kreativmodus entsteht beim Fallenlassen ein neuer Gegenstand. Ein Abbruch fügt dem Inventar daher nichts hinzu. Beim Werfen aus der Hand ist der Gegenstand für ein Plugin mit `follows = "paper"` schon nicht mehr im Slot. Was es dort hineinlegt, bleibt, und der Gegenstand fällt trotzdem oder kommt bei einem Abbruch in einen anderen Slot. Andere Plugins finden den Slot, wie er war. Beim Werfen aus einem Fenster ist es genauso, aber nur, solange kein anderes Plugin auf dieses Ereignis hört.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `item` | `item` | ja | Der fallen gelassene Stapel. |
| `uuid` | `str` | nein | Die UUID, die die Gegenstandsentität haben wird. Sie ist noch nicht in der Welt. Optional. |
| `entity_id` | `i32` | nein | Die Nummer, unter der Clients sie kennen werden. Optional. |
| `nbt` | `nbt` | ja | Was diese Entität speichern wird, in der Form von `entity_nbt_read`, aber ohne den Stapel. Änderungen werden beim Spawnen damit zusammengeführt. `id`, `UUID` und `Pos` lassen sich nicht ändern. Optional. |
| `spawns` | `bool` | ja | Setze false, damit der Stapel verschwindet: Er verlässt das Inventar, und nichts spawnt. Ein Abbruch hat Vorrang. Optional. |

## item_pickup

Ein Spieler ist im Begriff, eine Gegenstandsentität aufzusammeln.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 17 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Gegenstandsentität. |
| `item` | `item` | ja | Der Stapel der Gegenstandsentität. Ein anderer hier eingetragener wird an seiner Stelle aufgesammelt. Änderbar seit 1.193. |
| `remaining` | `i32` | nein | Wie viele Gegenstände mit dem Inventar vor dem ersten Handler am Boden bleiben würden. Seit 1.108. |
| `show_pickup` | `bool` | ja | Ob beim Aufsammeln des ganzen Stapels alle Spieler, die den Gegenstand sehen, die Animation erhalten. Anfangs true. Clients spielen das Geräusch beim Aufsammeln mit ihr ab. Seit 1.108. |

## item_consumed

Ein Spieler hat etwas gegessen oder getrunken. Bei einem Abbruch behält er den Gegenstand und die Wirkung bleibt aus. Ein Plugin mit `follows = "paper"` erhält das Ereignis auch, wenn ein Spieler einen Pinsel, ein Fernrohr, ein Bockshorn oder ein Bündel so lange benutzt hat, wie es am Stück geht. Andere Plugins erhalten es dann nicht.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `item` | `item` | ja | Der Stapel. Ein anderer wird an seiner Stelle gegessen, und dessen Rest liegt danach in der Hand. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Hand, in der er ist. Optional. |
| `replacement` | `item` | ja | Was danach in dieser Hand liegt, wenn es etwas anderes als sonst sein soll. Optional. |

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
| `menu` | `i64` | nein | Die Nummer des Menüs, wie `menu_info` sie liefert. Optional. |
| `accepts` | `bool` | nein | Ob der Slot annimmt, was der Klick hineinlegen würde: was am Cursor hängt oder bei einem Tausch im anderen Slot liegt. Entfällt außerhalb des Fensters. Optional. |
| `gives` | `bool` | nein | Ob der Spieler nehmen darf, was im Slot liegt. Optional. |
| `most` | `i32` | nein | Wie viele Gegenstände der Slot von dem fasst, was der Klick hineinlegen würde. Optional. |
| `clicked` | `item` | nein | Was beim Klick im Slot lag. Entfällt, wenn er leer war. Ein früher ausgeführter Handler kann seitdem etwas anderes hineingelegt haben. Neu in Calcite 1.193. Optional. |
| `info` | `nbt` | nein | Was `menu_info` beim Klick über das Menü gesagt hat. Ein früher ausgeführter Handler kann es seitdem geschlossen haben. Neu in Calcite 1.193. Optional. |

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
| `info` | `nbt` | nein | Was `menu_info` über das Menü sagen wird. Entfällt bei einem virtuellen Menü. Optional. |
| `title` | `text` | ja | Der Titel, den der Spieler sieht. Nur ein Plugin mit `api_version` 1.193 oder neuer kann ihn ändern. Optional. |

## container_close

Ein Spieler hat einen Container geschlossen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `inventory` | [`handle:inventory`](README.md#handles) | nein | Das Inventar des Containers. |
| `info` | `nbt` | nein | Was `menu_info` über das Menü gesagt hat. Optional. |
| `reason` | `str` | nein | Warum es geschlossen wurde: `player`, `open_new` für ein anderes Menü, `plugin`, `cant_use`, `death`, `teleport`, `disconnect` oder `unknown`. Optional. |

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
| `gone` | `nbt` | nein | Was das Ereignis nennt, aber schon verschwunden ist, etwa ein Schneeball nach dem Treffer oder explodiertes TNT. Eine Liste von Compounds mit den Handles `entity` und `world` sowie `body`, den gespeicherten Daten mit `id` und `UUID`. Hosts ab 1.193 senden es. Optional. |
| `guards` | `nbt` | nein | Was die Entität schützt, jeweils als Double und ausgelassen, wenn es nichts bewirkt. Noch von `amount` abzuziehen sind in dieser Reihenfolge: `shield`, der Anteil eines erhobenen Schilds, `armor` und `toughness`, jeweils in Punkten, `resistance` und `enchantments`, jeweils als Anteil, und `absorption` in Punkten. In `amount` schon enthalten sind `last`, was der letzte Treffer abdeckt, `cold`, wie viel stärker Kälte schadet, und `hat`, der Anteil des Helms. Neu in Calcite 1.193. Optional. |
| `final` | `f32` | ja | Wird nie gesendet. Setze es, damit genau so viel Schaden abgezogen wird, egal was die Entität schützt. Nur Absorption nimmt weiterhin zuerst ihren Teil. Endlich und mindestens 0. Neu in Calcite 1.193. Optional. |
| `critical` | `bool` | nein | Ob es ein kritischer Treffer eines Spielers ist. Neu in Calcite 1.193. Optional. |
| `sweep` | `bool` | nein | Ob der Rundumschlag eines Spielers es neben dem Getroffenen erreicht. Neu in Calcite 1.193. Optional. |
| `direct` | [`handle:entity`](README.md#handles) | nein | Was die Entität getroffen hat, wenn das nicht `attacker` ist, etwa der Pfeil. Hosts ab 1.193 senden es. Optional. |

## entity_death

Ein Mob stirbt gerade. Bei einem Abbruch bleibt er mit `revive` Gesundheit am Leben und lässt nichts fallen (neu in Calcite 1.193). Der Abschuss ist dann schon angerechnet, und ein Plünderer hat seinen Überfall verlassen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 26 | 1.0 | region | ja | `core` |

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
| `revive` | `f32` | ja | Die Gesundheit, die ihm bei einem Abbruch bleibt, mehr als 0 und höchstens sein Maximum. Ohne Angabe das Maximum. Neu in Calcite 1.193. Optional. |
| `sound` | `str` | ja | Die ID des Todesgeräuschs, etwa `minecraft:entity.zombie.death`. Ohne Angabe ist nichts zu hören. Neu in Calcite 1.193. Optional. |
| `sound_category` | `str` | ja | Als was das Geräusch abgespielt wird, mit dem Namen aus `/playsound`, etwa `hostile`. Neu in Calcite 1.193. Optional. |
| `sound_volume` | `f32` | ja | Seine Lautstärke, 1 ist normal. Neu in Calcite 1.193. Optional. |
| `sound_pitch` | `f32` | ja | Seine Tonhöhe, 1 ist normal. Neu in Calcite 1.193. Optional. |
| `by` | [`handle:entity`](README.md#handles) | nein | Wer den tödlichen Schaden verursacht hat, ob Spieler oder nicht, sofern bekannt. Neu in Calcite 1.193. Optional. |
| `dealt_by` | [`handle:entity`](README.md#handles) | nein | Was ihn zugefügt hat, etwa der Pfeil oder das TNT, sofern bekannt. Dasselbe wie `by`, wenn der Verursacher es selbst war. Neu in Calcite 1.193. Optional. |
| `gone` | `nbt` | nein | Was das Ereignis nennt, aber schon verschwunden ist, etwa ein Schneeball nach dem Treffer oder explodiertes TNT. Eine Liste von Compounds mit den Handles `entity` und `world` sowie `body`, den gespeicherten Daten mit `id` und `UUID`. Hosts ab 1.193 senden es. Optional. |

## entity_heal

Ein Spieler oder Mob erhält gleich Lebenspunkte zurück.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 27 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `amount` | `f32` | ja | Lebenspunkte, endlich und mindestens 0. |
| `reason` | `str` | nein | Ursache (`eating`, `peaceful`, `regen`, `magic`, `wither` oder `plugin`). |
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
| `cause` | `str` | nein | Art der Verabreichung (`drink`, `consume`, `splash`, `cloud`, `arrow` oder `plugin`, letzteres für das, was ein Plugin einem Mob mit `told` in seinem `entity_act` gibt). |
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
| `face` | [`enum:Face`](types.md#face) | nein | Die Seite dieses Blocks. Neu in Calcite 1.193. Optional. |

## explosion

Eine Explosion steht bevor, die Blöcke zerstört und Entitäten Schaden zufügt. Ein Abbruch verhindert sie vollständig, auch das Geräusch. Ein Creeper, dessen Explosion abgebrochen wird, bleibt und ist nicht mehr gezündet. Ein Handler kann Blöcke aus `blocks` entfernen. Hinzugefügte Blöcke werden ignoriert. Wenn du `power` änderst, berechnet der Server die betroffenen Blöcke neu und ignoriert `blocks`. Mit `world_guards_set` kannst du Explosionen in einem Gebiet ohne Handler-Aufruf verhindern.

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
| `entity` | [`handle:entity`](README.md#handles) | nein | Die explodierte Entität, wenn sie noch in der Welt ist. Gezündetes TNT und Enderkristalle sind dann schon verschwunden. Hosts ab 1.193 senden es. Optional. |
| `uuid` | `str` | nein | Die UUID der explodierten Entität, verschwunden oder nicht, sofern der Server sie kennt. Hosts ab 1.193 senden es. Optional. |
| `fire` | `bool` | ja | Ob sie dort Feuer hinterlässt, wo sie Blöcke zerstört. Hosts ab 1.193 senden es. Optional. |
| `gone` | `nbt` | nein | Was das Ereignis nennt, aber schon verschwunden ist, etwa ein Schneeball nach dem Treffer oder explodiertes TNT. Eine Liste von Compounds mit den Handles `entity` und `world` sowie `body`, den gespeicherten Daten mit `id` und `UUID`. Hosts ab 1.193 senden es. Optional. |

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
| `to` | [`handle:world`](README.md#handles) | ja | Die Zielwelt der Entität. Änderbar bei einem Netherportal und wenn ein Spieler durch ein Endportal geht. Sonst liefert die Änderung `denied`. Nur ein Spieler kann innerhalb seiner jetzigen Welt versetzt werden, eine andere Entität bleibt, wo sie ist. |
| `entry` | `block_pos` | nein | Der Portalblock in `from`, der die Reise ausgelöst hat. Bei Zuschauern ist es der angeklickte Block. Seit 1.115. |
| `gateway_exact` | `bool` | nein | Nur bei einem Endtransitportal. Gibt an, ob das Portal genau den verknüpften Block verwendet. Optional. |
| `gateway_link` | `block_pos` | nein | Der gespeicherte Zielblock, falls vorhanden. Die Suche kann einen anderen Landeplatz ergeben. Optional. |
| `gateway_destination` | `vec3` | ja | Genauer Landeplatz für diese Reise in derselben Welt. Erfordert `world_write`. Optional. |
| `kind` | `str` | nein | Welche Art: `nether`, `end` oder `gateway`. Hosts ab 1.193 senden es. Optional. |
| `at` | `vec3` | ja | Wohin es führt, bevor dort nach einem Ausgang gesucht wird. Änderbar bei einem Netherportal und wenn ein Spieler durch ein Endportal geht, das dann genau an diese Stelle führt. Hosts ab 1.193 senden es. Optional. |
| `search_radius` | `i32` | ja | Wie weit dort nach einem Portal gesucht wird, in Blöcken, höchstens 256. Nur bei einem Netherportal, seit 1.193. Optional. |
| `creates` | `bool` | ja | Ob ein Portal gebaut wird, wenn dort keines ist. Ohne Portal geht es nirgendwohin. Nur bei einem Netherportal, seit 1.193. Optional. |
| `creation_radius` | `i32` | ja | Wie weit nach Platz für einen Bau gesucht wird, höchstens 64. Nur bei einem Netherportal, seit 1.193. Optional. |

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
| `x` | `i32` | nein | Sein X, in Chunks. Hosts ab 1.193 senden es. Optional. |
| `z` | `i32` | nein | Sein Z, in Chunks. Hosts ab 1.193 senden es. Optional. |

## chunk_unload

Ein Chunk wird gleich entladen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `chunk` | [`handle:chunk`](README.md#handles) | nein | Der Chunk. |
| `x` | `i32` | nein | Sein X, in Chunks. Hosts ab 1.193 senden es. Optional. |
| `z` | `i32` | nein | Sein Z, in Chunks. Hosts ab 1.193 senden es. Optional. |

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
| `was_raining` | `bool` | nein | Ob es vorher geregnet hat. Hosts ab 1.193 senden es. Optional. |
| `was_thundering` | `bool` | nein | Ob es vorher gewittert hat. Hosts ab 1.193 senden es. Optional. |
| `cause` | `i32` | nein | Was es ändert: 0 das Wetter selbst, 1 eine durchschlafene Nacht, 2 ein Plugin und 3 ein Befehl. Hosts ab 1.193 senden es. Optional. |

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
| `took` | `i64` | nein | Wie lange der Tick bisher gedauert hat, in Nanosekunden. Neu in Calcite 1.193. |
| `left` | `i64` | nein | Wie lange es bis zum nächsten Tick dauert, in Nanosekunden, unter 0 bei Verspätung. Neu in Calcite 1.193. |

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

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt, wenn ein für Paper gemachtes Plugin nur diese speichern ließ. Davon erfahren nur andere Plugins mit `follows = "paper"`. Fehlt, wenn es alle Welten sind. Optional. |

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

Ein Client hat sich angemeldet. Der Server hat Sperrliste, Whitelist und freie Plätze geprüft. Lehnt der Server die Anmeldung ab, ist das Ereignis bereits mit der Begründung des Servers als abgebrochen markiert. Wenn du das Ereignis abbrichst, wird die Anmeldung mit dem angegebenen Grund abgelehnt. Hebst du den Abbruch auf, darf der Client die fehlgeschlagene Prüfung passieren. Alle anderen Prüfungen gelten weiterhin. Der Server steht für die Handler still. Sie können also eine Datenbank oder das Web abfragen und mit `async_wait` auf die Antwort warten. Kein anderes Anmeldeereignis erlaubt das.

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
| `connection` | [`handle:connection`](README.md#handles) | nein | Seine Verbindung. |
| `address` | `str` | nein | Die Adresse des Clients, hinter einem Proxy die weitergeleitete Adresse. |
| `transferred` | `bool` | nein | Ob die Verbindung durch einen Servertransfer zustande kam. |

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
| `from` | `i32` | ja | Wo dieser Bereich in `command` beginnt, in UTF-16-Einheiten. Er wird auf den Befehl begrenzt. Neu in Calcite 1.193. |
| `length` | `i32` | ja | Wie lang dieser Bereich ist, in UTF-16-Einheiten. Neu in Calcite 1.193. |
| `tooltips` | `list:nbt` | ja | Was der Client beim Zeigen auf einen Vorschlag anzeigt: eine Liste von Compounds mit dem Vorschlag als `text` und einer Textkomponente als `tooltip`. Vorschläge ohne Hinweis stehen nicht darin. Neu in Calcite 1.193. |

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

Ein Spieler stirbt gerade. Noch hat es niemand erfahren, und nichts ist gefallen. Bei einem Abbruch bleibt er mit `revive` Gesundheit am Leben, und sonst geschieht nichts (neu in Calcite 1.193). Bei aktiviertem `keepInventory` oder im Zuschauermodus bleibt `drops` leer und `xp` beträgt 0. Gegenstände mit dem Fluch des Verschwindens und Beute aus separaten Beutetabellen sind in `drops` nicht enthalten.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 53 | 1.0 | region | ja | `core` |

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
| `message` | `text` | ja | Was alle erfahren und der Todesbildschirm zeigt. Ohne Angabe erfährt es niemand, und der Bildschirm nennt keinen Grund. Neu in Calcite 1.193. Optional. |
| `screen_message` | `text` | ja | Was der Todesbildschirm anstelle von `message` zeigt. Neu in Calcite 1.193. Optional. |
| `show_messages` | `bool` | ja | Ob `message` überhaupt gezeigt wird. Entspricht `showDeathMessages`, solange kein Handler es ändert. Neu in Calcite 1.193. Optional. |
| `keep_inventory` | `bool` | ja | Ob er behält, was er bei sich trägt. Entspricht `keepInventory`, solange kein Handler es ändert. `drops` fällt in jedem Fall. Neu in Calcite 1.193. Optional. |
| `keep_level` | `bool` | ja | Ob er seine Erfahrung behält. Entspricht `keepInventory`, solange kein Handler es ändert. `xp` fällt in jedem Fall. Neu in Calcite 1.193. Optional. |
| `keep_items` | `list:item` | ja | Gegenstände, die ihm bleiben, wenn er den Rest verliert. Nimm sie aus `drops` heraus, sonst gibt es jeden doppelt. Neu in Calcite 1.193. Optional. |
| `respawn_xp` | `i32` | ja | Erfahrungspunkte, die er beim Wiedereinstieg erhält, wenn `keep_level` nicht gesetzt ist. Neu in Calcite 1.193. Optional. |
| `respawn_level` | `i32` | ja | Das Level beim Wiedereinstieg, vor `respawn_xp`, wenn `keep_level` nicht gesetzt ist. Neu in Calcite 1.193. Optional. |
| `respawn_total_xp` | `i32` | ja | Die gesamte Erfahrung beim Wiedereinstieg, vor `respawn_xp`, wenn `keep_level` nicht gesetzt ist. Neu in Calcite 1.193. Optional. |
| `revive` | `f32` | ja | Die Gesundheit, die ihm bei einem abgebrochenen Tod bleibt, mehr als 0 und höchstens sein Maximum. Ohne Angabe das Maximum. Neu in Calcite 1.193. Optional. |
| `sound` | `str` | ja | Die ID des Geräuschs, das andere beim Tod hören, etwa `minecraft:entity.player.death`. Ohne Angabe ist nichts zu hören. Neu in Calcite 1.193. Optional. |
| `sound_category` | `str` | ja | Als was das Geräusch abgespielt wird, mit dem Namen aus `/playsound`, etwa `player`. Neu in Calcite 1.193. Optional. |
| `sound_volume` | `f32` | ja | Seine Lautstärke, 1 ist normal. Neu in Calcite 1.193. Optional. |
| `sound_pitch` | `f32` | ja | Seine Tonhöhe, 1 ist normal. Neu in Calcite 1.193. Optional. |
| `by` | [`handle:entity`](README.md#handles) | nein | Wer den tödlichen Schaden verursacht hat, ob Spieler oder nicht, sofern bekannt. Neu in Calcite 1.193. Optional. |
| `dealt_by` | [`handle:entity`](README.md#handles) | nein | Was ihn zugefügt hat, etwa der Pfeil oder das TNT, sofern bekannt. Dasselbe wie `by`, wenn der Verursacher es selbst war. Neu in Calcite 1.193. Optional. |
| `gone` | `nbt` | nein | Was das Ereignis nennt, aber schon verschwunden ist, etwa ein Schneeball nach dem Treffer oder explodiertes TNT. Eine Liste von Compounds mit den Handles `entity` und `world` sowie `body`, den gespeicherten Daten mit `id` und `UUID`. Hosts ab 1.193 senden es. Optional. |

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
| `block` | `block_pos` | nein | Der Block, den er anblickt, wenn einer in Reichweite ist und keine Entität davor steht. Seit 1.193. Optional. |
| `face` | [`enum:Face`](types.md#face) | nein | Die Seite davon, die er anblickt. Seit 1.193. Optional. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität, die er anblickt, wenn eine in Reichweite ist und kein Block davor steht. Seit 1.193. Optional. |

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
| `fuel` | `i32` | nein | Für wie viele weitere Brauvorgänge der Brennstoff reicht. |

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
| `block` | `block_pos` | nein | Der angeblickte Block in Reichweite, auch hinter einer Entität. Seit 1.193. Optional. |
| `face` | [`enum:Face`](types.md#face) | nein | Die Seite davon, die er anblickt. Seit 1.193. Optional. |
| `at` | `vec3` | nein | Die angeblickte Stelle darauf als Position in der Welt. Seit 1.193. Optional. |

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
| `aimed` | `bool` | nein | Ob es der Treffer selbst ist und nicht ein Schwung, der die Entität mit erreicht. Der Stoß eines Speers ist einer für jede getroffene Entität, unmittelbar bevor sie Schaden nimmt. Neu in Calcite 1.193. Optional. |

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
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Erfahrungskugel, falls sie aus einer stammen. Neu in Calcite 1.193. Optional. |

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
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt, deren eigene Regel es ist, also eine von einem Plugin erstellte. Entfällt bei einer Regel des Servers, die sich die anderen Welten teilen. Hosts ab 1.193 senden es. Optional. |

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
| `reason` | `str` | nein | `dropped` bei Erfolg, `denied` bei Ablehnung oder `changed`, wenn die Voraussetzungen nicht mehr erfüllt sind. `vanished`, wenn ein Handler von `item_drop` `spawns` auf false gesetzt hat: Der Stapel ist aus dem Inventar verschwunden, und kein Gegenstand ist erschienen. |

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

## entity_change_block

Eine Entität ändert gleich einen Block: Ein Enderman nimmt oder setzt einen, ein fallender Block landet, ein Schaf grast, ein Zombie bricht eine Tür auf, ein Mob oder ein Spieler zertrampelt Ackerboden, ein Spieler isst von einem Kuchen, steckt eine Kerze darauf, füllt einen Komposter, bearbeitet einen Block mit Hacke, Schaufel oder Axt, wachst Kupfer, setzt ein Enderauge in einen Rahmen, gießt Wasser auf Erde, bürstet seltsamen Sand oder Kies, pflückt Leuchtbeeren, bringt Redstone-Erz zum Leuchten, schmilzt Pulverschnee oder neigt ein großes Tropfblatt, ein brennender Pfeil zündet TNT, eine geworfene Wasserflasche löscht ein Feuer, ein Verwüster oder Wither zerstört, was im Weg ist, oder ein Boot ein Seerosenblatt. Bei einem Abbruch bleibt der Block. Ein abgelehnter fallender Block verschwindet und lässt nichts fallen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 140 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block. |
| `from` | `u32` | nein | Sein jetziger Zustand. |
| `state` | `u32` | nein | Der Zustand, den er erhält. |
| `gone` | `nbt` | nein | Was das Ereignis nennt, aber schon verschwunden ist, etwa ein Schneeball nach dem Treffer oder explodiertes TNT. Eine Liste von Compounds mit den Handles `entity` und `world` sowie `body`, den gespeicherten Daten mit `id` und `UUID`. Optional. |

## entity_shoot

Ein Spieler oder Mob schießt gleich mit einem Bogen oder einer Armbrust. Das Ereignis kommt vor dem `entity_coming` des Geschosses. Bei einem Abbruch gelangt das Geschoss nicht in die Welt, die Munition ist trotzdem verbraucht. Entfernt ein Plugin hier das Geschoss, folgt kein `entity_coming`.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 141 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Wer schießt. |
| `projectile` | [`handle:entity`](README.md#handles) | nein | Das Geschoss, lesbar und änderbar wie jede andere Entität. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `weapon` | `item` | nein | Der Bogen oder die Armbrust. |
| `ammo` | `item` | nein | Was verschossen wird. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Hand, die die Waffe hält. |
| `force` | `f32` | nein | Wie weit ein Bogen gespannt war, von 0 bis 1, oder ein Drittel der Geschwindigkeit, mit der eine Armbrust oder ein Mob schießt. |

## player_toggle

Ein Spieler beginnt oder beendet gleich Schleichen, Sprinten, Fliegen, Gleiten oder Schwimmen, wie es sein Client oder seine Bewegung vorgibt. Bei einem Abbruch bleibt es, wie es ist, und der Client erfährt es.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 142 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `what` | `str` | nein | `sneak`, `sprint`, `fly`, `glide` oder `swim`. |
| `on` | `bool` | nein | Ob die Benutzung beginnen soll. |

## player_food

Der Hunger eines Spielers ändert sich gleich, weil er isst, hungrig wird oder einen Sättigungseffekt hat. Bei einem Abbruch bleiben Hunger und Sättigung, wie sie sind.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 143 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `food` | `i32` | ja | Der Hungerwert danach. Ein geänderter Wert wird zwischen 0 und 20 gehalten. |
| `item` | `item` | nein | Was der Spieler isst. Optional. |
| `why` | `str` | nein | `eat`, `hunger` oder `effect`. |
| `whole` | `i32` | nein | Wie hoch `food` ohne die Grenze von 20 wäre. |

## entity_combust

Ein Mob, ein Spieler, ein fallengelassener Gegenstand oder eine Erfahrungskugel wurde angezündet, brennt aber noch nicht. Bei einem Abbruch brennt sie nur so lange wie vorher, also meist gar nicht. Auf einem Server mit einem für Paper gemachten Plugin kommt es auch für Boote, Loren, Rüstungsständer, Geschosse und Feuerkugeln, jedes Mal, wenn Feuer sie anzündet.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 144 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Wer brennt. |
| `seconds` | `f32` | ja | Wie lange, bevor die Rüstung es verkürzt. |
| `by` | [`handle:entity`](README.md#handles) | nein | Die Entität, die es getan hat, etwa ein brennender Zombie, ein Pfeil oder ein Blitz. Optional. |
| `why` | `str` | nein | `entity`, `fire`, `lava` oder `sun`. `other` ist das eigene Feuer einer Feuerkugel oder ein Rüstungsständer, den sein Schaden anzündet. |
| `gone` | `nbt` | nein | Was das Ereignis nennt, aber schon verschwunden ist, etwa ein Schneeball nach dem Treffer oder explodiertes TNT. Eine Liste von Compounds mit den Handles `entity` und `world` sowie `body`, den gespeicherten Daten mit `id` und `UUID`. Optional. |

## player_fish

Ein Spieler wirft eine Angel aus oder holt sie ein, oder ein Fisch kommt, beißt an oder entkommt. Bricht man das Auswerfen ab, gelangt der Haken nicht in die Welt. Bricht man das Anbeißen ab, verschwindet der Fisch, bevor ihn jemand sieht oder hört. In allen anderen Fällen bleibt der Haken, wo er ist. Dass ein Fisch kommt oder entkommt, lässt sich nicht abbrechen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 145 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `hook` | [`handle:entity`](README.md#handles) | nein | Der Haken. |
| `state` | `str` | nein | `fishing` beim Auswerfen, `caught_fish`, `caught_entity`, `in_ground`, `reel_in` oder, wenn ein Fisch anbeißt, `bite`, wenn einer kommt, `lured`, und wenn einer entkommen ist, `failed_attempt`. |
| `caught` | [`handle:entity`](README.md#handles) | nein | Die herangezogene Entität oder der gefangene Gegenstand, der noch nicht in der Welt ist und geändert werden kann. Optional. |
| `xp` | `i32` | ja | Die Erfahrung für einen Fang. Nicht unter 0. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Hand, die die Angel hält. |

## player_shear

Ein Spieler schert gleich einen Mob, und es steht fest, was dabei abfällt. Bei einem Abbruch bleiben Mob und Schere unverändert. `entity_shear` fragt davor und kommt zuerst. Es ist auch das Ereignis für einen Sattel und anderes, was ein Mob trägt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 146 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Mob. |
| `item` | `item` | nein | Die Schere. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Hand, die sie hält. |
| `items` | `list:item` | ja | Was dabei abfällt. |

## player_bed

Ein Spieler legt sich gleich in ein Bett, hat es bei einem ungeeigneten versucht oder steht auf. Bei einem Abbruch bleibt er wach. Bei einem ungeeigneten Bett bleiben dann auch Meldung und Explosion aus. Das Aufstehen lässt sich nicht abbrechen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 147 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Das Bett. |
| `what` | `str` | nein | `enter` oder `leave`. |
| `result` | `str` | nein | Ob er schlafen würde: `ok`, `not_possible_now`, `not_possible_here`, `not_safe`, `too_far_away`, `obstructed` oder `explosion`. |
| `allows` | `bool` | ja | Ob er hineinkommt. True bei `ok` und sonst false, solange kein Handler es ändert. |
| `explodes` | `bool` | ja | Ob das Bett explodiert oder ein Strohbett kaputtgeht. Fehlt, wenn das nicht vorkommt. Optional. |
| `message` | `text` | ja | Was er zu einem ungeeigneten Bett erfährt. Optional. |
| `may_sleep` | `bool` | nein | Bei `enter`: ob man in einem solchen Bett dort gerade schlafen darf, egal, was sonst im Weg ist. Ein Bett kann auch tagsüber zu weit weg sein. Optional. |
| `sets_spawn` | `str` | nein | Bei `enter`: ob das Bett dort gerade den Spawnpunkt setzt. `yes`, `too_light`, wenn es dafür dunkel sein muss, oder `never`. Optional. |

## player_hide

Ein Plugin hat einen Spieler oder eine Entität vor einem Spieler verborgen oder zeigt sie ihm wieder. Das wird am Ende des Ticks gemeldet. Solange ein Plugin auf dieses Ereignis hört, sieht einen beitretenden Spieler niemand und er sieht niemanden, bis die Plugins `player_join` erhalten haben. Wer dort verborgen wird, war also nie zu sehen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 148 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, vor dem verborgen wird. |
| `uuid` | `str` | nein | Die UUID des oder der Verborgenen, in Kleinbuchstaben mit Bindestrichen. |
| `hidden` | `bool` | nein | Ob er ihn oder sie nicht mehr sehen kann. |

## entity_interact

Eine Entität, die kein Spieler ist, löst gleich einen Block aus, weil sie darauf, darin oder daran ist. Bei einem Abbruch bleibt der Block, wie er ist.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 149 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block. |
| `how` | `str` | nein | Was sie tut: eine Druckplatte (`plate`) oder einen Holzknopf (`button`) drücken, einen Stolperdraht auslösen (`tripwire`), ein Tropfblatt neigen (`dripleaf`), ein Erz zum Leuchten bringen (`ore`), eine Tür öffnen (`door`), Ackerboden zertrampeln (`trample`) oder auf ein Ei treten (`egg`). |

## entity_mount

Eine Entität oder ein Spieler steigt auf eine andere Entität auf oder davon ab. Ist `asked` true, verhindert ein Abbruch das. Sonst geschieht es trotzdem oder ist schon geschehen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 150 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Reiter. |
| `vehicle` | [`handle:entity`](README.md#handles) | nein | Worauf er reitet. |
| `on` | `bool` | nein | Ob er aufsteigt. |
| `asked` | `bool` | nein | Ob ein Abbruch es verhindert. |
| `gone` | `nbt` | nein | Worauf die Entität saß, falls es schon verschwunden ist, etwa eine entfernte Lore. Eine Liste von Compounds mit den Handles `entity` und `world` sowie `body`, den gespeicherten Daten mit `id` und `UUID`. Optional. |

## vehicle_damage

Ein Boot oder eine Lore nimmt gleich Schaden durch einen Angriff, ein Geschoss oder eine Explosion. Geht es dadurch kaputt, kommt das Ereignis ein zweites Mal mit `breaks`. Brichst du dieses ab, bleibt es ganz.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 151 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Das Boot oder die Lore. |
| `source` | [`handle:registry_entry`](README.md#handles) | nein | Die Schadensart. |
| `attacker` | [`handle:entity`](README.md#handles) | nein | Wer es getan hat. Optional. |
| `direct` | [`handle:entity`](README.md#handles) | nein | Was ihn getroffen hat, wenn das nicht `attacker` ist, etwa der Pfeil. Optional. |
| `amount` | `f32` | ja | Der Schaden. Eine Änderung bei wahrem `breaks` zählt nicht. |
| `breaks` | `bool` | nein | Ob es gleich kaputtgeht. |
| `gone` | `nbt` | nein | Was das Ereignis nennt, aber schon verschwunden ist, etwa ein Schneeball nach dem Treffer oder explodiertes TNT. Eine Liste von Compounds mit den Handles `entity` und `world` sowie `body`, den gespeicherten Daten mit `id` und `UUID`. Optional. |

## hanging_break

Ein Gemälde, ein Rahmen, ein Leinenknoten oder ein Kissen geht gleich kaputt, oder der Gegenstand wird aus einem Rahmen geschlagen. Bei einem Abbruch bleibt alles, wie es ist.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 152 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Was dort hängt. |
| `cause` | `str` | nein | `physics`, wenn es keinen Halt mehr hat, `obstruction`, wenn etwas an seiner Stelle steht, `entity`, `explosion` oder `default`. |
| `by` | [`handle:entity`](README.md#handles) | nein | Wer oder was es zerstört. Optional. |
| `direct` | [`handle:entity`](README.md#handles) | nein | Was es getroffen hat, wenn das nicht `by` ist, etwa der Pfeil. Optional. |
| `source` | [`handle:registry_entry`](README.md#handles) | nein | Der Schadenstyp, wenn es Schaden nimmt. Optional. |
| `item` | `bool` | nein | Ob nur der Gegenstand aus einem Rahmen geschlagen wird und der Rahmen bleibt. |
| `gone` | `nbt` | nein | Was das Ereignis nennt, aber schon verschwunden ist, etwa ein Schneeball nach dem Treffer oder explodiertes TNT. Eine Liste von Compounds mit den Handles `entity` und `world` sowie `body`, den gespeicherten Daten mit `id` und `UUID`. Optional. |

## entity_air

Die Atemluft eines Spielers oder Mobs ändert sich gleich: Unter Wasser wird sie weniger, außerhalb mehr, oder ein Plugin setzt sie mit dem Akt `air`. Bei einem Abbruch bleibt sie, wie sie ist.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 153 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Spieler oder Mob. |
| `had` | `i32` | nein | Wie viel sie jetzt hat, in Ticks. |
| `air` | `i32` | ja | Wie viel sie gleich hat. Bei -20 nimmt sie Schaden und hat wieder 0. |

## entity_leash

Die Leine einer Entität wird gleich an etwas befestigt oder löst sich. Tut das ein Spieler, verhindert es ein Abbruch. Sonst ist es schon geschehen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 154 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität an der Leine. |
| `holder` | [`handle:entity`](README.md#handles) | nein | Woran sie befestigt ist, an einem Spieler oder einem Zaunknoten. Entfällt, wenn sich die Leine löst. Optional. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der es tut. Optional. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Hand, die der Spieler benutzt. Optional. |
| `why` | `str` | nein | `tie` oder beim Lösen `player`, `distance` oder `holder_gone`. |

## entity_tamed

Ein Spieler ist dabei, einen Mob zu zähmen. Er ist noch wild, wenn ein Handler davon erfährt. Ein Abbruch lässt ihn wild, als hätte der Versuch nicht geklappt. `entity_tame` fragt zuerst und verhindert bei Abbruch dieses Ereignis.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 155 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Mob. |
| `owner` | [`handle:player`](README.md#handles) | nein | Der Spieler. |

## creeper_charge

Ein Blitz lädt gleich einen Creeper auf. Bei einem Abbruch bleibt er, wie er ist, nimmt aber trotzdem Schaden.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 156 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Creeper. |
| `bolt` | [`handle:entity`](README.md#handles) | nein | Der Blitz. Optional. |

## entity_knockback

Ein Treffer oder eine Explosion stößt gleich einen Mob oder Spieler weg. Bei einem Abbruch bleibt die Bewegung unverändert. Ein Stoß, der nichts ändert, etwa weil er abgefangen wird, oder der eines Rüstungsständers löst nichts aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 157 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Wer weggestoßen wird. |
| `by` | [`handle:entity`](README.md#handles) | nein | Wer ihn verursacht hat: wer zugeschlagen oder das Geschoss abgefeuert hat. Optional. |
| `direct` | [`handle:entity`](README.md#handles) | nein | Was getroffen hat, wenn das nicht `by` ist, etwa der Pfeil. Optional. |
| `source` | [`handle:registry_entry`](README.md#handles) | nein | Der Schadenstyp des Treffers, zu dem er gehört. Optional. |
| `why` | `str` | nein | `hurt` für den Stoß jedes Treffers, `attack` für den zusätzlichen durch Sprinten oder eine Verzauberung, `sweep`, `shield`, `projectile` für den eines Pfeils selbst oder `explosion`. |
| `strength` | `f64` | nein | Wie stark er ist, vor dem Rückstoßwiderstand. |
| `push` | `vec3` | ja | Was zur Bewegung hinzukommt, in Blöcken pro Tick. |
| `gone` | `nbt` | nein | Was das Ereignis nennt, aber schon verschwunden ist, etwa ein Schneeball nach dem Treffer oder explodiertes TNT. Eine Liste von Compounds mit den Handles `entity` und `world` sowie `body`, den gespeicherten Daten mit `id` und `UUID`. Optional. |

## client_payload

Ein Client in der Spielphase hat eigene Nutzdaten auf einem Kanal gesendet, den Plugins mit `channel_open` oder `channel_open_quietly` geöffnet haben. Jedes Plugin erhält sie, egal wer den Kanal geöffnet hat.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 158 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `channel` | `str` | nein | Die ID des Kanals. |
| `payload` | `nbt` | nein | Die Nutzdaten als Byte-Array. |

## client_channels

Ein Client in der Spielphase hat Kanäle für eigene Nutzdaten angemeldet, die er noch nicht hatte, oder welche zurückgenommen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 159 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `channels` | `list:str` | nein | Die IDs der Kanäle in der Reihenfolge, in der der Client sie genannt hat. |
| `added` | `bool` | nein | Ob er sie jetzt hat. |

## unknown_command

Ein Spieler, die Konsole, RCON, ein Befehlsblock oder eine Befehlsblocklore hat einen unbekannten oder unvollständigen Befehl gegeben und erfährt das gleich. Eine geänderte Nachricht ersetzt die des Servers. Lässt du sie weg, kommt keine.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 160 | 1.193 | region, global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. Entfällt bei allen anderen. Optional. |
| `command` | `str` | nein | Der Befehl ohne führendes `/`. |
| `message` | `text` | ja | Was er erfährt. Optional. |
| `rcon` | `bool` | nein | Ob er über RCON kam. Entfällt sonst. Optional. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt des Befehlsblocks oder der Lore. Entfällt bei allen anderen. Optional. |
| `pos` | `block_pos` | nein | Der Befehlsblock. Optional. |
| `minecart` | [`handle:entity`](README.md#handles) | nein | Die Befehlsblocklore. Optional. |
| `name` | `str` | nein | Der Name, unter dem er auftritt: sein eigener Name oder `@`. Optional. |

## commands_sent

Der Client eines Spielers erhält gleich die Befehle, die er anzeigt und vervollständigt. Ein aus der Liste entfernter Name wird nicht angezeigt, läuft aber weiterhin, wenn ein berechtigter Spieler ihn eintippt. Namen, die nicht darin standen, kommen nicht hinzu.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 161 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `commands` | `list:str` | ja | Die Namen der Befehle ohne `/`. |
| `trees` | `list:nbt` | ja | Die Argumente, die der Client für deine Befehle anstelle der registrierten zeigt: eine anfangs leere Liste, der du Compounds aus `commands`, deren Handles, und `nodes` hinzufügst. Ohne Knoten zeigt der Client keine davon. Ein Knoten mit `names` erscheint wie die Befehle dieser Namen, egal wem sie gehören und ob es sie gibt. Der Server liest einen Befehl weiterhin so, wie er registriert wurde. |

## client_options

Ein Spieler im Spiel hat die Optionen seines Clients geändert.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 162 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `options` | `nbt` | nein | Die Optionen, wie `connection_info` sie liefert. |
| `before` | `nbt` | nein | Die vorherigen Optionen. |

## bucket_use

Ein Spieler füllt gleich einen Eimer aus einem Block oder leert einen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 163 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block, der geleert wird, oder die Stelle, an der ausgegossen wird. |
| `clicked` | `block_pos` | nein | Der angeklickte Block. |
| `face` | [`enum:Face`](types.md#face) | nein | Die angeklickte Seite. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Hand, in der er ist. |
| `fills` | `bool` | nein | Ob er gefüllt und nicht geleert wird. |
| `item` | `item` | nein | Der Eimer. |
| `result` | `item` | ja | Was der Spieler dafür erhält. Im Kreativmodus behält er den Eimer, den er leert. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Kuh, Mooshroom oder Ziege, die gemolken wird. Es ist nur dann da, was auf einem Server mit einem für Paper gemachten Plugin vorkommt. `pos` und `clicked` sind dann die Stelle, an der sie steht. Optional. |

## player_hit_block

Ein Spieler hat einen Block angeklickt, um ihn abzubauen. Das Ereignis kommt einmal pro Klick, bevor der Block davon erfährt und vor `player_break_check`. Bei einem Abbruch bleibt der Block. Blöcke, die der Spieler nicht abbauen darf, etwa im Spawnschutz, werden nicht gemeldet.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 164 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Block. |
| `face` | [`enum:Face`](types.md#face) | nein | Die angeklickte Seite. |
| `item` | `item` | nein | Der Gegenstand in der Haupthand. Entfällt bei leerer Hand. Optional. |
| `instant` | `bool` | ja | Ob der Block sofort zerbricht, wie Gras und im Kreativmodus jeder Block. Setze true, um einen zu zerbrechen, der es sonst nicht täte. False wird ignoriert. |
| `stays` | `bool` | nein | Ob der Spieler ihn nicht abbauen darf, wie im Abenteuermodus, sodass es bei einem Klick bleibt. Nur für Paper gemachte Plugins erfahren davon; entfällt sonst. Optional. |

## player_dig_abort

Ein Spieler hat von einem Block in Reichweite abgelassen, bevor er zerbrach, auch von einem, den er nicht abbauen durfte.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 165 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Block. |
| `item` | `item` | nein | Der Gegenstand in der Haupthand. Entfällt bei leerer Hand. Optional. |

## player_release_item

Ein Spieler hat einen benutzten Gegenstand losgelassen, etwa einen Bogen oder Schild, bevor dieser seine Wirkung entfaltet. Ein aufgebrauchter Gegenstand wie Nahrung wird nicht losgelassen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 166 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Hand, in der er ist. |
| `item` | `item` | nein | Der Gegenstand. |
| `ticks` | `i32` | nein | Wie viele Ticks er ihn benutzt hat. |

## player_step

Der Schritt eines Spielers drückt gleich eine Druckplatte, zertrampelt Ackerboden, zerbricht ein Schildkrötenei, neigt ein großes Tropfblatt oder trifft auf Redstone-Erz. Bei einem Abbruch bleibt der Block, wie er ist. Bei einer Platte, auf der er stehen bleibt, kommt das Ereignis in jedem Tick erneut. Ein Schritt auf Stolperdraht wird nicht gemeldet.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 167 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Block. |

## restart_handoff

Ein Hot Restart speichert gleich die Welt und übergibt die Spieler an den neuen Prozess. `on_unload` folgt nach dem Handler des letzten Plugins. Was ein Handler ändert, wird gespeichert und übernommen. Die Handler laufen vom zuletzt geladenen Plugin zum ersten. Schlägt der Neustart fehl, läuft dieser Prozess weiter, und ein Plugin mit `whole_world` erhält `on_reload` mit seiner eigenen Version.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 168 | 1.193 | global | nein | `core` |

## item_despawn

Ein Gegenstand liegt seit fünf Minuten da und verschwindet gleich. Bei einem Abbruch bleibt er noch einmal so lange.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 169 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Gegenstand. |
| `at` | `vec3` | nein | Wo er liegt. |

## potion_splash

Ein geworfener Trank ist zerbrochen, hat aber noch nichts bewirkt. Bei einem Abbruch erreichen seine Effekte und sein Wasser niemanden, und ein Verweiltrank hinterlässt keine Wolke. Feuer an der Aufprallstelle ist schon gelöscht.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 170 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Trank. |
| `world` | [`handle:world`](README.md#handles) | nein | Ihre Welt. |
| `at` | `vec3` | nein | Die Position. |
| `hit` | [`handle:entity`](README.md#handles) | nein | Die getroffene Entität. Optional. |
| `pos` | `block_pos` | nein | Der getroffene Block. Optional. |
| `face` | [`enum:Face`](types.md#face) | nein | Die Seite dieses Blocks. Optional. |
| `lingering` | `bool` | nein | Ob es ein Verweiltrank ist. |
| `targets` | [`list:handle:entity`](README.md#handles) | ja | Wer die Effekte erhält, falls es welche gibt: Mobs und Spieler in der Nähe. Ein Handler kann andere aus derselben Welt hinzufügen. Leer bei einem Verweiltrank. |
| `strengths` | `list:f64` | ja | Eine Liste von Doubles, eines für jedes Ziel in `targets`: wie stark es erreicht wird, höchstens 1. Bei 0 gibt es nichts. |
| `hurt` | [`list:handle:entity`](README.md#handles) | ja | Wen sein Wasser verletzt. Ein Handler kann welche herausnehmen und andere Mobs hinzufügen. Optional. |
| `put_out` | [`list:handle:entity`](README.md#handles) | ja | Die Brennenden, die sein Wasser löscht. Optional. |
| `refreshed` | [`list:handle:entity`](README.md#handles) | ja | Die Axolotl, denen sein Wasser Luft gibt. Optional. |
| `cloud` | [`handle:entity`](README.md#handles) | nein | Die Wolke, die ein Verweiltrank hinterlässt. Sie ist noch nicht in der Welt, und ein Handler kann sie ändern. Optional. |
| `gone` | `nbt` | nein | Was das Ereignis nennt, aber schon verschwunden ist, etwa ein Schneeball nach dem Treffer oder explodiertes TNT. Eine Liste von Compounds mit den Handles `entity` und `world` sowie `body`, den gespeicherten Daten mit `id` und `UUID`. Optional. |

## entity_birth

Zwei Tiere oder Dorfbewohner bekommen gleich Nachwuchs, den es mit allem, was er von ihnen hat, schon gibt. Ein Abbruch verhindert die Geburt. `entity_breed` fragt, bevor es ihn gibt, und kommt zuerst. Danach folgt `entity_coming`. Bei Tieren, die Eier legen oder laichen, also Schildkröten, Fröschen und Schnüfflern, tritt das Ereignis nicht auf.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 171 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Das Junge. Es ist noch nicht in der Welt, und ein Handler kann es ändern. |
| `mother` | [`handle:entity`](README.md#handles) | nein | Das Elternteil, das den Nachwuchs bekommt. |
| `father` | [`handle:entity`](README.md#handles) | nein | Das andere Elternteil. |
| `breeder` | [`handle:player`](README.md#handles) | nein | Der Spieler, der sie gefüttert hat. Optional. |
| `xp` | `i32` | ja | Die Erfahrung, die es gibt, 0 für keine. |

## player_totem

Ein Spieler stirbt gleich, wenn ihn kein Totem der Unsterblichkeit rettet. Das Ereignis kommt, egal ob er eines hält, aber nicht bei Todesursachen, vor denen ein Totem nie rettet, etwa der Leere oder `/kill`.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 172 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Hand mit dem Totem. Entfällt, wenn keine eines hält. Optional. |
| `saves` | `bool` | ja | Ob er überlebt, was das Totem verbraucht. Ein Handler kann ihn auch ohne eines retten. |

## slime_split

Ein Schleim, Magmawürfel oder Schwefelwürfel ist gestorben und teilt sich gleich in kleinere. Bei einem Abbruch entsteht keiner.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 173 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `body` | `nbt` | nein | Was er war, in der Form von `entity_body`, ohne Ausrüstung und Verhalten. Er ist schon verschwunden. |
| `world` | [`handle:world`](README.md#handles) | nein | Ihre Welt. |
| `count` | `i32` | ja | In wie viele er sich teilt, höchstens 1024. |

## stand_swap

Ein Spieler gibt einem Rüstungsständer gleich etwas, nimmt ihm etwas ab oder beides. Bei einem Abbruch bleibt beides, wie es ist.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 174 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Rüstungsständer. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Hand, die der Spieler benutzt. |
| `slot` | `str` | nein | Wo am Ständer: `mainhand`, `offhand`, `feet`, `legs`, `chest` oder `head`. |
| `held` | `item` | nein | Was er hält. Optional. |
| `has` | `item` | nein | Was der Ständer dort hat. Optional. |

## vehicle_move

Ein Boot oder eine Lore hat sich bewegt oder gedreht. Das Ereignis kommt einmal am Ende des Ticks.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 175 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Das Boot oder die Lore. |
| `world` | [`handle:world`](README.md#handles) | nein | Ihre Welt. |
| `from` | `vec3` | nein | Wo er war. |
| `to` | `vec3` | nein | Die Position. |
| `from_yaw` | `f32` | nein | Wohin es zeigte. |
| `from_pitch` | `f32` | nein | Wie weit es nach oben oder unten zeigte. |
| `yaw` | `f32` | nein | Wohin es zeigt. |
| `pitch` | `f32` | nein | Wie weit es nach oben oder unten zeigt. |

## menu_drag

Ein Spieler hat losgelassen, nachdem er einen Stapel über die Slots eines Menüs gezogen hat. Verteilt ist noch nichts. Auch ein einzelner Slot zählt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 176 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `menu` | `i64` | nein | Die Nummer des Menüs, wie `menu_info` sie liefert. |
| `kind` | `i32` | nein | 0 für gleichmäßiges Verteilen, 1 für je einen, 2 für je einen vollen Stapel im Kreativmodus. |
| `slots` | `nbt` | nein | Was jeder Slot erhalten würde, nach seiner Nummer im Menü. |
| `carried` | `item` | nein | Der Stapel am Cursor. Optional. |
| `left` | `item` | ja | Was am Cursor bleibt. Entfällt, wenn nichts bleibt. Optional. |

## creative_slot

Ein Spieler im Kreativmodus legt über das Kreativmenü einen Stapel in sein Inventar oder lässt einen fallen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 177 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `slot` | `i32` | nein | Der Slot im Menü des Inventars oder -1 zum Fallenlassen. |
| `item` | `item` | ja | Der Stapel. Entfällt, wenn der Slot geleert wird. Optional. |

## inventory_close

Ein Spieler hat sein eigenes Inventar geschlossen. Was im Herstellungsraster liegt, ist noch nicht zurückgelegt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 178 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |

## swap_hands

Ein Spieler tauscht, was er hält, mit seiner Nebenhand.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 179 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `main` | `item` | ja | Was danach in der Haupthand liegt. Entfällt, wenn nichts. Optional. |
| `off` | `item` | ja | Was danach in der Nebenhand liegt. Entfällt, wenn nichts. Optional. |

## item_break

Ein Gegenstand, den ein Spieler benutzt oder trägt, ist abgenutzt und geht gleich kaputt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 180 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `item` | `item` | nein | Der Gegenstandsstapel. |
| `slot` | `i32` | nein | Sein Slot im Inventar des Spielers oder -1 für den Cursor. |

## menu_result

Der Inhalt eines Herstellungsrasters, Ambosses, Schmiedetischs, Schleifsteins, Kartentischs, Webstuhls oder einer Steinsäge hat sich geändert oder der Name im Amboss, und das Ergebnis wird neu berechnet. Stellt ein Klick mehrere her, kommt es vor jedem. `menu_info` und die Slots des Menüs zeigen den jetzigen Stand.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 181 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `info` | `nbt` | nein | Was `menu_info` über das Menü sagt. |
| `slot` | `i32` | nein | Der Slot des Ergebnisses im Menü. |
| `result` | `item` | ja | Was entsteht. Entfällt, wenn nichts entsteht. Optional. |
| `recipe` | `str` | nein | Die ID des Rezepts, wenn ein Herstellungsraster oder Schmiedetisch etwas ergibt. Optional. |

## item_move

Ein Trichter, eine Trichterlore, ein Spender oder ein Crafter schiebt gleich einen Gegenstand von einem Container in einen anderen. Bei einem Abbruch bleibt er, und ein Trichter wartet bis zum nächsten Versuch.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 182 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `from` | `nbt` | nein | Der Container, aus dem er kommt: `pos` eines Blocks, bei einer großen Truhe die der ersten Hälfte, oder eine `entity`. |
| `to` | `nbt` | nein | Der Container, in den er kommt, ebenso. |
| `item` | `item` | ja | Was verschoben wird. Trägst du hier etwas anderes ein, kommt das stattdessen hinein, und der Ausgangscontainer behält seinen Gegenstand. Auf einem Server mit einem für Paper gemachten Plugin verbraucht ein Trichter seinen trotzdem, wie dort. |
| `pushes` | `bool` | nein | Ob der Container, aus dem er kommt, ihn verschiebt und nicht der, in den er kommt. |

## hopper_pickup

Ein Trichter oder eine Trichterlore nimmt gleich einen Gegenstand auf, der darauf oder darüber liegt. Bei einem Abbruch bleibt der Gegenstand, und beim nächsten Versuch kommt das Ereignis erneut.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 183 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Trichter oder der Block, in dem die Lore ist. |
| `minecart` | [`handle:entity`](README.md#handles) | nein | Die Trichterlore, wenn es kein Block ist. Optional. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Gegenstandsentität. |
| `item` | `item` | nein | Der Stapel der Gegenstandsentität. |

## furnace_burn

Ein Ofen, Schmelzofen oder Räucherofen verbrennt gleich Brennstoff. Bei einem Abbruch bleibt der Brennstoff, und der Ofen fragt im nächsten Tick erneut.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 184 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Ofen. |
| `item` | `item` | nein | Der Brennstoff, bevor er etwas davon nimmt. |
| `burn_time` | `i32` | ja | Wie viele Ticks er brennt. |
| `consume` | `bool` | ja | Ob er eine Einheit des Brennstoffs verbraucht. |

## furnace_start

Ein Ofen, Schmelzofen oder Räucherofen beginnt mit einem Gegenstand.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 185 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Ofen. |
| `item` | `item` | nein | Was er verarbeitet. |
| `recipe` | `str` | nein | Die ID des Rezepts. |
| `ticks` | `i32` | ja | Wie viele Ticks es dauert. |

## furnace_smelt

Ein Ofen, Schmelzofen oder Räucherofen ist mit einem Gegenstand fertig. Bei einem Abbruch bleibt der Gegenstand, und der Ofen beginnt von vorn.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 186 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Ofen. |
| `item` | `item` | nein | Was er verarbeitet hat, bevor er einen davon abzieht. |
| `result` | `item` | ja | Was dabei herauskommt. Passt es nicht zu dem, was schon im Ofen liegt, entsteht nichts. |
| `recipe` | `str` | nein | Die ID des Rezepts. |

## furnace_extract

Ein Spieler hat das Ergebnis aus einem Ofen genommen und erhält die Erfahrung dafür. Das Ereignis kommt einmal für jedes verwendete Rezept.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 187 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Ofen. |
| `recipe` | `str` | nein | Die ID des Rezepts. |
| `item` | `item` | nein | Alles, was herausgenommen wurde. |
| `amount` | `i32` | nein | Wie viele herausgenommen wurden. |
| `xp` | `i32` | ja | Die Erfahrung. |

## brew_fuel

Ein Braustand nimmt gleich Brennstoff. Bei einem Abbruch bleibt der Brennstoff, und der Braustand fragt im nächsten Tick erneut.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 188 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Braustand. |
| `item` | `item` | nein | Der Brennstoff, bevor er etwas davon nimmt. |
| `power` | `i32` | ja | Für wie viele Brauvorgänge er reicht. |
| `consume` | `bool` | ja | Ob er eine Einheit des Brennstoffs verbraucht. |

## enchant_offers

Ein Zaubertisch zeigt einem Spieler gleich, was er mit einem Gegenstand tun kann. Bei einem Abbruch erscheinen keine Angebote.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 189 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `info` | `nbt` | nein | Was `menu_info` über das Menü sagt. |
| `item` | `item` | nein | Der Gegenstand im Tisch. |
| `offers` | `nbt` | ja | `offers`, eine Liste aus drei Compounds mit `enchantment`, der ID der Verzauberung, `level` und `cost`, dem benötigten Erfahrungslevel. Ein leeres Compound ist kein Angebot. |
| `shelves` | `i32` | nein | Wie viele Bücherregale der Tisch hat. |
| `allowed` | `bool` | ja | Ob der Tisch für den Gegenstand Angebote macht. Kommt nur auf einem Server mit einem für Paper gemachten Plugin und nur bei einem Gegenstand, den der Tisch nicht annimmt, etwa einem schon verzauberten. Dann ist es falsch: `offers` sind die Angebote, die er machen würde, und er zeigt keines davon, bis ein Handler das hier auf wahr setzt. Optional. |

## enchant_item

Ein Spieler verzaubert einen Gegenstand an einem Zaubertisch. Bei einem Abbruch bleiben Gegenstand, Level und Lapislazuli erhalten.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 190 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `info` | `nbt` | nein | Was `menu_info` über das Menü sagt. |
| `item` | `item` | nein | Der Gegenstand. |
| `cost` | `i32` | ja | Das benötigte Erfahrungslevel. Verbraucht werden weniger. |
| `button` | `i32` | nein | Das gewählte Angebot, 0 bis 2. |
| `enchantments` | `nbt` | ja | Die Stufe jeder Verzauberung, die er erhält, nach ihrer ID. |
| `hint` | `str` | nein | Die Verzauberung, die das Angebot gezeigt hat. Optional. |
| `hint_level` | `i32` | nein | Die angezeigte Stufe. Optional. |

## trade_select

Ein Spieler wählt im Händlermenü ein Angebot, wodurch die Bezahlung aus seinem Inventar hineingelegt wird. Bei einem Abbruch bleibt sie dort.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 191 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `info` | `nbt` | nein | Was `menu_info` über das Menü sagt. |
| `index` | `i32` | nein | Der Platz des Angebots, ab 0. Es muss dort keines geben. |

## entity_add

Eine Entität ist in ihre Welt gekommen: gespawnt, mit ihrem Chunk geladen oder aus einer anderen Welt. Das Ereignis kommt am Ende des Ticks für alle, die dann noch da sind.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 192 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `world` | [`handle:world`](README.md#handles) | nein | Ihre Welt. |

## merchant_offer

Ein Dorfbewohner oder fahrender Händler erhält gleich ein weiteres Angebot. Bei einem Abbruch entfällt es.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 193 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Dorfbewohner oder Händler. |
| `offer` | `nbt` | ja | Das Angebot, wie das Spiel es speichert: `buy`, `buyB`, `sell` und der Rest. |

## xp_bottle

Ein Erfahrungsfläschchen ist zerbrochen und gibt gleich seine Erfahrung ab.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 194 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Das Fläschchen. |
| `hit` | [`handle:entity`](README.md#handles) | nein | Die getroffene Entität. Optional. |
| `pos` | `block_pos` | nein | Der getroffene Block. Optional. |
| `face` | [`enum:Face`](types.md#face) | nein | Die Seite dieses Blocks. Optional. |
| `xp` | `i32` | ja | Die Erfahrung, 0 für keine. |
| `shows` | `bool` | ja | Ob sein Zerplatzen zu sehen und zu hören ist. |
| `gone` | `nbt` | nein | Was das Ereignis nennt, aber schon verschwunden ist, etwa ein Schneeball nach dem Treffer oder explodiertes TNT. Eine Liste von Compounds mit den Handles `entity` und `world` sowie `body`, den gespeicherten Daten mit `id` und `UUID`. Optional. |

## item_merge

Ein liegender Gegenstand vereint sich gleich mit einem gleichen. Bei einem Abbruch bleiben sie getrennt, und das Ereignis kommt erneut, solange sie nah beieinanderliegen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 195 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Gegenstand, der sich mit dem anderen vereint. |
| `target` | [`handle:entity`](README.md#handles) | nein | Der andere Gegenstand. |

## cloud_apply

Eine Effektwolke, etwa die eines Verweiltranks, wirkt gleich auf alle darin.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 196 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Wolke. |
| `targets` | [`list:handle:entity`](README.md#handles) | ja | Wer ihre Effekte erhält. Ein Handler kann welche herausnehmen und andere aus derselben Welt hinzufügen. Leer, wenn niemand darin welche erhält. |

## entity_moved

Eine Entität, die kein Spieler ist, ist gleich sofort an einem anderen Ort: durch `/teleport` oder von sich aus wie ein Enderman, ein Shulker oder ein Haustier. Portale und Teleportationen durch Plugins lösen es nicht aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 197 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt, in der sie ist. |
| `from` | `vec3` | nein | Die Position. |
| `to_world` | [`handle:world`](README.md#handles) | ja | Die Zielwelt der Entität. |
| `to` | `vec3` | ja | Wo darin. |

## portal_touch

Ein Spieler oder eine andere Entität steht in einem Portal. Das Ereignis kommt dann am Ende jedes Ticks mit einem der Portalblöcke. Bei einem Abbruch zählt diese Zeit nicht für den Durchgang.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 198 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Spieler oder die Entität. |
| `world` | [`handle:world`](README.md#handles) | nein | Ihre Welt. |
| `pos` | `block_pos` | nein | Der Block des Portals. |
| `kind` | `str` | nein | `nether`, `end` oder `gateway`. |

## arrow_pickup

Ein Spieler hebt gleich einen Pfeil oder einen Dreizack auf. Bei einem Abbruch bleibt er liegen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 199 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Pfeil oder Dreizack. |
| `item` | `item` | ja | Was der Spieler erhält. |

## player_exhaustion

Was ein Spieler getan hat oder was ihm zugestoßen ist, macht ihn gleich hungriger.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 200 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `why` | `str` | nein | `mined`, `hunger`, `hurt`, `attack`, `jump`, `sprint_jump`, `swim`, `under_water`, `on_water`, `sprint`, `sneak`, `walk`, `healing`, `enchantment` oder `unknown`. |
| `amount` | `f32` | ja | Wie viel. Bei 4 verliert er einen Punkt Sättigung oder Hunger. |

## orb_pickup

Ein Spieler nimmt gleich eine Erfahrungskugel auf. Bei einem Abbruch bleibt sie, wo sie ist.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 201 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Kugel. |

## block_ignite

Gleich wird Feuer entzündet, wo keines war, oder ein Spieler zündet eine Kerze oder ein Lagerfeuer an. Was ein Plugin oder ein Befehl dort hinsetzt, löst es nicht aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 202 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block, der sich ändert. |
| `state` | `u32` | ja | Die Laufzeit-ID des Blockzustands, zu dem er wird. |
| `was` | `u32` | nein | Die Laufzeit-ID des jetzigen Blockzustands. |
| `cause` | `i32` | nein | Was es verursacht, mit den Nummern der Ursachen von `world_guards_set`. |
| `source` | `str` | nein | Der Typ der Entität, die dahintersteckt, etwa `minecraft:player`, oder leer für keine. |
| `actor` | `nbt` | nein | Wer dahintersteckt, als Compound mit der `uuid` als vier Ints. Optional. |
| `from` | `block_pos` | nein | Der Block, von dem es ausgeht, falls es einen gibt. Optional. |
| `item` | `str` | nein | Womit ein Spieler es anzündet, etwa `minecraft:flint_and_steel`. Optional. |

## block_burn

Feuer verbrennt gleich einen Block.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 203 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block, der sich ändert. |
| `was` | `u32` | nein | Die Laufzeit-ID des jetzigen Blockzustands. |
| `cause` | `i32` | nein | Was es verursacht, mit den Nummern der Ursachen von `world_guards_set`. |
| `source` | `str` | nein | Der Typ der Entität, die dahintersteckt, etwa `minecraft:player`, oder leer für keine. |
| `actor` | `nbt` | nein | Wer dahintersteckt, als Compound mit der `uuid` als vier Ints. Optional. |
| `from` | `block_pos` | nein | Der Block, von dem es ausgeht, falls es einen gibt. Optional. |

## block_spread

Ein Block breitet sich gleich an eine andere Stelle aus, wie Feuer, Gras und Pilze.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 204 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block, der sich ändert. |
| `state` | `u32` | ja | Die Laufzeit-ID des Blockzustands, zu dem er wird. |
| `was` | `u32` | nein | Die Laufzeit-ID des jetzigen Blockzustands. |
| `cause` | `i32` | nein | Was es verursacht, mit den Nummern der Ursachen von `world_guards_set`. |
| `source` | `str` | nein | Der Typ der Entität, die dahintersteckt, etwa `minecraft:player`, oder leer für keine. |
| `actor` | `nbt` | nein | Wer dahintersteckt, als Compound mit der `uuid` als vier Ints. Optional. |
| `from` | `block_pos` | nein | Der Block, von dem es ausgeht, falls es einen gibt. Optional. |

## block_formed

Ein Block entsteht gleich: Schnee und Eis bei Kälte, Stein, wo Lava und Wasser aufeinandertreffen, Beton, oxidierendes Kupfer und was ein Schneegolem oder Eisläufer hinterlässt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 205 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block, der sich ändert. |
| `state` | `u32` | ja | Die Laufzeit-ID des Blockzustands, zu dem er wird. |
| `was` | `u32` | nein | Die Laufzeit-ID des jetzigen Blockzustands. |
| `cause` | `i32` | nein | Was es verursacht, mit den Nummern der Ursachen von `world_guards_set`. |
| `source` | `str` | nein | Der Typ der Entität, die dahintersteckt, etwa `minecraft:player`, oder leer für keine. |
| `actor` | `nbt` | nein | Wer dahintersteckt, als Compound mit der `uuid` als vier Ints. Optional. |
| `from` | `block_pos` | nein | Der Block, von dem es ausgeht, falls es einen gibt. Optional. |

## block_fade

Ein Block schmilzt, stirbt, trocknet aus oder erlischt gleich: Eis und Schnee, Gras, Korallen, Ackerboden, Laub und Feuer.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 206 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block, der sich ändert. |
| `state` | `u32` | ja | Die Laufzeit-ID des Blockzustands, zu dem er wird. |
| `was` | `u32` | nein | Die Laufzeit-ID des jetzigen Blockzustands. |
| `cause` | `i32` | nein | Was es verursacht, mit den Nummern der Ursachen von `world_guards_set`. |
| `source` | `str` | nein | Der Typ der Entität, die dahintersteckt, etwa `minecraft:player`, oder leer für keine. |
| `actor` | `nbt` | nein | Wer dahintersteckt, als Compound mit der `uuid` als vier Ints. Optional. |
| `from` | `block_pos` | nein | Der Block, von dem es ausgeht, falls es einen gibt. Optional. |

## block_grow

Eine Pflanze wächst gleich um eine Stufe oder einen Block. Bäume und anderes, das viele Blöcke auf einmal wachsen lässt, lösen es nicht aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 207 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block, der sich ändert. |
| `state` | `u32` | ja | Die Laufzeit-ID des Blockzustands, zu dem er wird. |
| `was` | `u32` | nein | Die Laufzeit-ID des jetzigen Blockzustands. |
| `cause` | `i32` | nein | Was es verursacht, mit den Nummern der Ursachen von `world_guards_set`. |
| `source` | `str` | nein | Der Typ der Entität, die dahintersteckt, etwa `minecraft:player`, oder leer für keine. |
| `actor` | `nbt` | nein | Wer dahintersteckt, als Compound mit der `uuid` als vier Ints. Optional. |
| `from` | `block_pos` | nein | Der Block, von dem es ausgeht, falls es einen gibt. Optional. |

## fluid_flow

Wasser oder Lava fließt gleich von einem Block zum nächsten.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 208 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block, der sich ändert. |
| `was` | `u32` | nein | Die Laufzeit-ID des jetzigen Blockzustands. |
| `cause` | `i32` | nein | Was es verursacht, mit den Nummern der Ursachen von `world_guards_set`. |
| `source` | `str` | nein | Der Typ der Entität, die dahintersteckt, etwa `minecraft:player`, oder leer für keine. |
| `actor` | `nbt` | nein | Wer dahintersteckt, als Compound mit der `uuid` als vier Ints. Optional. |
| `from` | `block_pos` | nein | Der Block, von dem es ausgeht, falls es einen gibt. Optional. |

## structure_grow

Gleich wachsen viele Blöcke auf einmal: ein Baum, ein Riesenpilz oder was Knochenmehl hervorbringt. Noch steht keiner davon.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 209 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block, der wächst. |
| `feature` | `str` | nein | Das Merkmal, um das es geht, etwa `minecraft:fancy_oak`, oder leer für keines. |
| `meal` | `bool` | nein | Ob Knochenmehl es auslöst. |
| `states` | `nbt` | ja | `blocks`, vier Ints für jeden geänderten Block: x, y und z sowie die Laufzeit-ID des neuen Blockzustands. Was ein Handler herausnimmt, bleibt unverändert. |
| `source` | `str` | nein | Der Typ der Entität, die dahintersteckt, etwa `minecraft:player`, oder leer für keine. |
| `actor` | `nbt` | nein | Wer dahintersteckt, als Compound mit der `uuid` als vier Ints. Optional. |

## block_dispense

Ein Werfer oder Spender tut gleich etwas mit einem Gegenstand. Bei einem Abbruch bleibt der Gegenstand darin. Was ein Spender in einen Container schiebt, löst stattdessen `item_move` aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 210 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Werfer oder Spender. |
| `item` | `item` | ja | Einer der gezogenen Gegenstände. Ein anderer, der dasselbe bewirkt, wird an seiner Stelle ausgeworfen, und einer der gezogenen wird verbraucht. Einer, der etwas anderes bewirkt, wird für sich ausgeworfen: Das Ereignis kommt für ihn erneut, und nichts wird verbraucht. |
| `slot` | `i32` | nein | Der Slot, in dem er liegt, von 0 bis 8. |
| `count` | `i32` | nein | Wie viele davon im Slot liegen. |
| `behavior` | `str` | nein | Was damit geschieht, etwa `minecraft:shoot_projectile` oder `minecraft:drop_item`. |
| `to` | `block_pos` | nein | Der Block davor. |
| `dropper` | `bool` | nein | Ob es ein Spender ist. |
| `velocity` | `vec3` | ja | Wie schnell der Gegenstand fliegt, nur wenn er ausgeworfen wird. Optional. |
| `wearer` | `nbt` | nein | Wer ihn anlegen würde, nur wenn es jemanden gibt, als Compound mit der `uuid` als vier Ints. Optional. |

## sign_change

Ein Spieler beschriftet gleich ein Schild. Bei einem Abbruch bleibt der alte Text.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 211 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Das Schild. |
| `front` | `bool` | nein | Ob es die Vorderseite des Schilds ist. |
| `lines` | `nbt` | ja | `lines`, die vier Zeilen von oben, jede als Textkomponente in NBT. |

## portal_create

Ein Portal entsteht gleich: im Rahmen entzündet, am Ziel eines anderen gebaut oder die Plattform im Ende. Wird eines nicht gebaut, bleibt, wer hindurchgegangen wäre, wo er ist.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 212 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Die unterste Ecke des Inneren eines Netherportals oder die Mitte der Plattform. |
| `reason` | `str` | nein | `fire`, `nether_pair` oder `end_platform`. |
| `states` | `nbt` | ja | `blocks`, vier Ints für jeden geänderten Block: x, y und z sowie die Laufzeit-ID des neuen Blockzustands. Was ein Handler herausnimmt, bleibt unverändert. |
| `source` | `str` | nein | Der Typ der Entität, die dahintersteckt, etwa `minecraft:player`, oder leer für keine. |
| `actor` | `nbt` | nein | Wer dahintersteckt, als Compound mit der `uuid` als vier Ints. Optional. |

## sponge_absorb

Ein Schwamm saugt gleich das Wasser um sich herum auf. Bei einem Abbruch bleiben das Wasser und der Schwamm trocken.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 213 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Schwamm. |
| `states` | `nbt` | ja | `blocks`, vier Ints für jeden geänderten Block: x, y und z sowie die Laufzeit-ID des neuen Blockzustands. Was ein Handler herausnimmt, bleibt unverändert. |
| `source` | `str` | nein | Der Typ der Entität, die dahintersteckt, etwa `minecraft:player`, oder leer für keine. |
| `actor` | `nbt` | nein | Wer dahintersteckt, als Compound mit der `uuid` als vier Ints. Optional. |

## cauldron_change

Ein Kessel füllt oder leert sich gleich. Bei einem Abbruch bleiben er und der daran benutzte Gegenstand unverändert.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 214 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Kessel. |
| `was` | `u32` | nein | Die Laufzeit-ID des jetzigen Blockzustands. |
| `state` | `u32` | ja | Die Laufzeit-ID des Blockzustands, zu dem er wird. |
| `reason` | `str` | nein | `bucket_fill`, `bucket_empty`, `bottle_fill`, `bottle_empty`, `banner_wash`, `armor_wash`, `shulker_wash`, `extinguish`, wenn jemand darin gelöscht wird, oder `natural_fill`. Bei Eimer und Flasche ist gemeint, was mit ihnen geschieht, nicht mit dem Kessel. |
| `source` | `str` | nein | Der Typ der Entität, die dahintersteckt, etwa `minecraft:player`, oder leer für keine. |
| `actor` | `nbt` | nein | Wer dahintersteckt, als Compound mit der `uuid` als vier Ints. Optional. |

## tnt_prime

Ein TNT-Block wird gleich gezündet. Bei einem Abbruch bleibt der Block, auch wenn ein Feuer oder eine Explosion ihn sonst erfasst hätte. Das Feuer versucht es erneut und löst das Ereignis jedes Mal wieder aus. Baut ein Spieler den Block ab, ist er trotzdem weg, und nur das TNT bleibt ungezündet.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 215 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Das TNT. |
| `reason` | `str` | nein | `fire`, `redstone`, `player`, `explosion`, `projectile`, `block_break` oder `dispenser`. |
| `source` | `str` | nein | Der Typ der Entität, die dahintersteckt, etwa `minecraft:player`, oder leer für keine. |
| `actor` | `nbt` | nein | Wer dahintersteckt, als Compound mit der `uuid` als vier Ints. Optional. |
| `from` | `block_pos` | nein | Der Werfer oder das Feuer, von dem es gezündet wurde, falls es so war. Optional. |
| `direct` | [`handle:entity`](README.md#handles) | nein | Die Entität, die es selbst gezündet hat, etwa ein Pfeil oder anderes TNT, das explodiert ist. Optional. |
| `gone` | `nbt` | nein | Was das Ereignis nennt, aber schon verschwunden ist, etwa ein Schneeball nach dem Treffer oder explodiertes TNT. Eine Liste von Compounds mit den Handles `entity` und `world` sowie `body`, den gespeicherten Daten mit `id` und `UUID`. Optional. |

## chunk_view

Ein Spieler hat Chunks erhalten oder welche hinter sich gelassen, die sein Client vergisst. Das Ereignis kommt am Ende des Ticks. Was ein Plugin dann selbst sendet, trifft also nach ihnen ein.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 216 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt, in der die Chunks liegen. |
| `sent` | `bool` | nein | Ob sie gesendet und nicht zurückgelassen wurden. |
| `chunks` | `nbt` | nein | `chunks`, zwei Ints für jeden: X und Z, in Chunks. |

## game_event

Es ist etwas geschehen, das Sculk-Sensoren, Wärter und Hilfsgeister hören können, etwa ein Schritt oder ein gesetzter Block. Bei einem Abbruch hört keiner von ihnen etwas, das Geschehene bleibt aber bestehen. Das Ereignis kommt sehr oft. Tu darin nur wenig.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 217 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block, in dem es ist. |
| `at` | `vec3` | nein | Wo genau. |
| `event` | `str` | nein | Das Spielereignis, etwa `minecraft:step`. |
| `radius` | `i32` | ja | Wie weit es zu hören ist, in Blöcken. Höchstens 128. |
| `actor` | `nbt` | nein | Wer es ausgelöst hat, als Compound mit der `uuid` als vier Ints. Optional. |

## rule_change

Ein Befehl, ein Spieler oder ein Plugin ändert gleich eine Spielregel. Bei einem Abbruch bleibt sie, wie sie ist. Bei Änderungen durch Plugins kommt das Ereignis nach dem Tick.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 218 | 1.193 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt dessen, der sie ändert. Die Regel ändert sich in jeder Welt, `pvp` und `spawn_mobs` aber nur in dieser, wenn ein Plugin sie erstellt hat. |
| `rule` | `str` | nein | Die Regel, etwa `keep_inventory`. |
| `was` | `i32` | nein | Der jetzige Wert. Bei einer Regel, die an oder aus ist, 1 oder 0. |
| `value` | `i32` | ja | Der künftige Wert. Ein nicht erlaubter Wert wird zum nächstliegenden erlaubten. |
| `reason` | `str` | nein | `command`, `screen` für den Regelbildschirm eines Clients oder `plugin`. |
| `actor` | `nbt` | nein | Der Spieler oder die Entität, die sie ändert, als Compound mit der `uuid` als vier Ints. Optional. |

## time_skip

Die Uhr einer Welt springt gleich, durch einen Befehl, ein Plugin oder weil alle geschlafen haben. Bei einem Abbruch bleibt sie, wie sie ist. Bei Änderungen durch Plugins kommt das Ereignis nach dem Tick.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 219 | 1.193 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt, deren Spieler geschlafen haben oder die ein Plugin ändert, sonst die Welt dessen, der den Befehl ausgeführt hat. |
| `clock` | `str` | nein | Die Uhr, etwa `minecraft:overworld`. |
| `reason` | `str` | nein | `command`, `sleep` oder `plugin`. |
| `time` | `i64` | nein | Die Ticks, die die Uhr jetzt hat. |
| `amount` | `i64` | ja | Um wie viele Ticks sie springt, rückwärts bei einem Wert unter 0. |

## chunk_entities

Die Entitäten eines Chunks sind in die Welt gekommen oder werden gleich gespeichert und verlassen sie mit ihrem Chunk. Sie können einige Ticks nach `chunk_load` kommen. Das Ereignis tritt auch bei einem Chunk ohne Entitäten auf.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 220 | 1.193 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `x` | `i32` | nein | X des Chunks, in Chunks. |
| `z` | `i32` | nein | Z des Chunks, in Chunks. |
| `loaded` | `bool` | nein | Ob sie gekommen sind und nicht gehen. |
| `entities` | [`list:handle:entity`](README.md#handles) | nein | Die Entitäten darin. |

## fluid_change

Wasser oder Lava ohne Zufluss sinkt oder versiegt gleich. Bei einem Abbruch bleibt der Stand, wie er ist.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 221 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Die Flüssigkeit. |
| `was` | `u32` | nein | Die Laufzeit-ID des Blockzustands. |
| `state` | `u32` | ja | Die Laufzeit-ID des Blockzustands, zu dem er wird. |
| `cause` | `i32` | nein | Was sie ändert, ein `CAUSE_`-Wert. |
| `source` | `str` | nein | Der Typ der Entität, die dahintersteckt, oder leer für keine. |
| `actor` | `nbt` | nein | Wer dahintersteckt, als Compound mit der `uuid` als vier Ints. Optional. |

## world_load

Eine Welt wurde im laufenden Betrieb geöffnet. Das Ereignis kommt nach dem Aufruf, der sie geöffnet hat, auch für dieses Plugin. Ist die Welt bis dahin schon wieder geschlossen, kommen weder dieses Ereignis noch `world_unload`.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 222 | 1.193 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `name` | `str` | nein | Die ID des Plugins. |
| `plugin` | `str` | nein | Die ID des Plugins, das sie geöffnet hat. |

## world_unload

Eine Welt wurde im laufenden Betrieb geschlossen und ist weg. Das Ereignis kommt nach dem Aufruf, der sie geschlossen hat, auch für dieses Plugin.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 223 | 1.193 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Das Handle, das sie hatte. |
| `name` | `str` | nein | Die ID des Plugins. |
| `plugin` | `str` | nein | Die ID des Plugins, das sie geschlossen hat. |

## terrain_wanted

Chunks von Welten, die ein Plugin mit `made` geöffnet hat, warten auf das Plugin. Es holt sie mit `terrain_next` ab und beantwortet jeden mit `terrain_make`. Das Ereignis kommt zwischen den Ticks und mitten in einem, wenn der Server ohne den Chunk nicht weiterkann. Lässt ein Plugin Chunks warten, wird es eine Sekunde später erneut danach gefragt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 224 | 1.193 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `plugin` | `str` | nein | Die ID des Plugins, auf das sie warten. |

## map_ready

Eine Karte wurde erstellt oder zum ersten Mal seit dem Serverstart gelesen. Das Ereignis kommt am Ende des Ticks.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 225 | 1.193 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `map` | `i32` | nein | Die Nummer der Karte. |

## map_wanted

Ein Spieler hat eine von einem Plugin gezeichnete Karte im Inventar oder in einem Rahmen in seiner Nähe. Das Ereignis kommt am Ende jedes Ticks für jede davon, bei einer im Rahmen nur in jedem zehnten.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 226 | 1.193 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `map` | `i32` | nein | Die Nummer der Karte. |
| `whole` | `bool` | nein | Ob der Spieler sie noch nie erhalten hat. |
| `due` | `bool` | nein | Ob der Spieler an der Reihe ist, ihren Inhalt zu erhalten, jedes fünfte Mal. |

## loot_generate

Die Beute einer Truhe, eines anderen Containers oder eines Truhenfahrzeugs wurde aus der Beutetabelle ausgelost, weil jemand es öffnet oder etwas hineinschaut, und wird gleich hineingelegt. Bei einem Abbruch bleibt es leer.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 227 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Container oder der Block, in dem ein Fahrzeug steht. |
| `at` | `vec3` | nein | Wofür die Beute gilt: die Mitte des Containers oder die Position des Fahrzeugs. |
| `table` | `str` | nein | Die Beutetabelle, etwa `minecraft:chests/simple_dungeon`. |
| `items` | `list:item` | ja | Was dabei herauskam, bevor es aufgeteilt und auf die Slots verteilt wird. |
| `luck` | `f32` | nein | Das Glück, mit dem ausgelost wurde. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Das Fahrzeug, wenn es eines ist. Optional. |
| `source` | `str` | nein | Der Typ der Entität, die dahintersteckt, etwa `minecraft:player`, oder leer für keine. |
| `actor` | `nbt` | nein | Wer dahintersteckt, als Compound mit der `uuid` als vier Ints. Optional. |

## crafter_craft

Ein Crafter stellt gleich etwas her. Bei einem Abbruch bleibt sein Inhalt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 228 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Crafter. |
| `recipe` | `str` | nein | Das Rezept. |
| `result` | `item` | ja | Was er herstellt. |

## block_cook

Nahrung beginnt auf einem Lagerfeuer zu garen oder ist dort fertig, oder ein Braustand beginnt zu brauen. Bei einem Abbruch bleibt fertige Nahrung auf dem Lagerfeuer, und das Ereignis kommt im nächsten Tick erneut. Bei etwas, das beginnt, bewirkt der Abbruch nichts. Für Öfen gibt es `furnace_start` und `furnace_smelt`.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 229 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Das Lagerfeuer oder der Braustand. |
| `what` | `str` | nein | `campfire_start`, `campfire` für fertige Nahrung oder `brewing_start`. |
| `item` | `item` | nein | Die Nahrung oder die Zutat dessen, was gebraut wird. |
| `result` | `item` | ja | Was aus fertiger Nahrung wird. Optional. |
| `recipe` | `str` | nein | Das Rezept oder leer bei einem Braustand. |
| `slot` | `i32` | nein | Der Slot des Lagerfeuers oder Braustands, in dem es liegt. |
| `ticks` | `i32` | ja | Wie viele Ticks es ab jetzt dauert, bei etwas, das beginnt. |
| `total` | `i32` | ja | Wie viele Ticks der Pfeil eines Braustands als das Ganze zählt. |
| `source` | `str` | nein | Der Typ der Entität, die Nahrung auf ein Lagerfeuer gelegt hat, etwa `minecraft:player`, oder leer für keine. |
| `actor` | `nbt` | nein | Wer es dort hingelegt hat, als Compound mit der `uuid` als vier Ints. Optional. |

## block_destroy

Ein Block zerbricht gleich, ohne dass ihn jemand abbaut, etwa eine Fackel, deren Wand fehlt, eine von Wasser erreichte Pflanze oder ein durch einen Befehl zerstörter Block. Bei einem Abbruch bleibt er stehen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 230 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block. |
| `was` | `u32` | nein | Die Laufzeit-ID des jetzigen Blockzustands. |
| `state` | `u32` | nein | Die Laufzeit-ID des Blockzustands, den er hinterlässt: Luft oder das Wasser, in dem er stand. |
| `effect` | `u32` | ja | Die Laufzeit-ID des Blockzustands, dessen Partikel und Geräusch abgespielt werden. Bei Luft gibt es keine. |
| `drops` | `bool` | ja | Ob er seine Gegenstände fallen lässt. |
| `source` | `str` | nein | Der Typ der Entität, die dahintersteckt, etwa `minecraft:player`, oder leer für keine. |
| `actor` | `nbt` | nein | Wer dahintersteckt, als Compound mit der `uuid` als vier Ints. Optional. |

## block_ring

Ein Notenblock erklingt oder eine Glocke läutet gleich, oder eine geläutete Glocke zeigt die Plünderer in ihrer Nähe. Bei einem Abbruch bleiben die ersten beiden stumm.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 231 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block. |
| `what` | `str` | nein | `note`, `bell` oder `resonate` für die Plünderer. |
| `instrument` | `str` | ja | Das Instrument eines Notenblocks, wie sein Blockzustand es nennt, etwa `harp`. Optional. |
| `note` | `i32` | ja | Seine Note von 0 bis 24. Optional. |
| `side` | [`enum:Face`](types.md#face) | nein | Die Seite, auf der eine Glocke angeschlagen wird. Optional. |
| `entities` | [`list:handle:entity`](README.md#handles) | ja | Die Plünderer, die leuchten werden. Nur wer schon in der Liste ist, kann darin bleiben. Optional. |
| `source` | `str` | nein | Der Typ der Entität, die eine Glocke läutet, etwa `minecraft:player`, oder leer für keine. |
| `actor` | `nbt` | nein | Wer sie läutet, als Compound mit der `uuid` als vier Ints. Optional. |

## lectern_take

Ein Spieler nimmt das Buch von einem Lesepult. Bei einem Abbruch bleibt es dort.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 232 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Das Lesepult. |
| `item` | `item` | nein | Das Buch. |

## book_edit

Ein Spieler hat in ein Buch geschrieben oder es signiert, und der Server speichert das gleich. Bei einem Abbruch bleibt das Buch, wie es war.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 233 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `slot` | `i32` | nein | Der Slot der Schnellzugriffsleiste mit dem Buch, ab 0, oder 40 für die Nebenhand. |
| `before` | `item` | nein | Das Buch, wie es ist. |
| `after` | `item` | ja | Das Buch, wie es sein wird. |
| `signing` | `bool` | nein | Ob es signiert wurde und dadurch zum beschriebenen Buch wird. |

## player_game_mode

Der Spielmodus eines Spielers ändert sich gleich. Bei einem Abbruch bleibt der bisherige.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 234 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `from` | [`enum:GameMode`](types.md#gamemode) | nein | Der jetzige Spielmodus. |
| `to` | [`enum:GameMode`](types.md#gamemode) | nein | Der künftige Spielmodus. |
| `cause` | `str` | nein | Der Grund: `command`, `switcher` für das Umschaltmenü des Clients, `default` für einen Spielmodus, den der Server allen gibt, `hardcore` für einen Tod im Hardcore-Modus oder `plugin`. |
| `message` | `text` | ja | Was der Absender des Befehls bei einem Abbruch erfährt. Ohne Angabe erfährt er nichts. Optional. |

## player_jump

Ein Spieler ist gesprungen. Das Ereignis kommt vor `player_move` für dieselbe Bewegung. Ein Abbruch setzt ihn mit der vorherigen Blickrichtung zurück.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 235 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `from` | `vec3` | nein | Die vorherige Position des Spielers. |
| `to` | `vec3` | nein | Das Ziel. |
| `from_yaw` | `f32` | nein | Der vorherige horizontale Blickwinkel. |
| `from_pitch` | `f32` | nein | Der vorherige vertikale Blickwinkel. |
| `to_yaw` | `f32` | nein | Der neue horizontale Blickwinkel. |
| `to_pitch` | `f32` | nein | Der neue vertikale Blickwinkel. |

## elytra_boost

Ein gleitender Spieler benutzt gleich eine Feuerwerksrakete, um schneller zu werden. Bei einem Abbruch bleibt alles, wie es ist, und die Rakete in der Hand.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 236 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `item` | `item` | nein | Der Stapel, aus dem die Rakete stammt. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Hand, die sie hält. |
| `uuid` | `str` | nein | Die UUID, die die Rakete als Entität haben wird. Sie ist noch nicht in der Welt. |
| `entity_id` | `i32` | nein | Die Nummer, unter der Clients sie kennen werden. |
| `nbt` | `nbt` | nein | Was die Rakete speichern wird. |
| `spends` | `bool` | ja | Ob die Rakete vom Stapel abgezogen wird. |

## egg_throw

Ein von einem Spieler geworfenes Ei hat etwas getroffen, egal ob etwas daraus schlüpft.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 237 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Wer es geworfen hat. |
| `uuid` | `str` | nein | Die UUID des Eis als Entität. |
| `entity_id` | `i32` | nein | Die Nummer, unter der Clients es kannten. |
| `nbt` | `nbt` | nein | Was das Ei speichert. |
| `hatches` | `bool` | ja | Ob etwas schlüpft. |
| `count` | `i32` | ja | Wie viele schlüpfen, höchstens 127. |

## sign_open

Ein Spieler bearbeitet gleich ein Schild, und sein Client öffnet den Editor. Bei einem Abbruch bleibt er zu.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 238 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Das Schild. |
| `front` | `bool` | nein | Ob die Vorderseite beschriftet wird. |
| `cause` | `str` | nein | Der Grund: `place` für ein gerade gesetztes Schild, `use` für ein angeklicktes oder `plugin` für ein von einem Plugin geöffnetes. |

## deep_sleep

Ein Spieler hat lange genug geschlafen, um zum Ende der Nacht beizutragen. Bei einem Abbruch zählt er nicht mit, bis er aufsteht und sich erneut hinlegt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 239 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |

## flower_pot

Ein Spieler setzt gleich eine Pflanze in einen Blumentopf oder nimmt eine heraus. Bei einem Abbruch bleiben der Topf und der Gegenstand in der Hand unverändert.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 240 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Topf. |
| `item` | `item` | nein | Die Pflanze. |
| `places` | `bool` | nein | Ob sie hineinkommt und nicht heraus. |

## move_failed

Der Server lehnt gleich die Bewegung eines Spielers ab und schickt ihn zurück.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 241 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `from` | `vec3` | nein | Die vorherige Position des Spielers. |
| `to` | `vec3` | nein | Das Ziel. |
| `from_yaw` | `f32` | nein | Der vorherige horizontale Blickwinkel. |
| `from_pitch` | `f32` | nein | Der vorherige vertikale Blickwinkel. |
| `to_yaw` | `f32` | nein | Der neue horizontale Blickwinkel. |
| `to_pitch` | `f32` | nein | Der neue vertikale Blickwinkel. |
| `reason` | `str` | nein | Der Grund: `too_quickly`, `wrongly`, wenn der Server zu einer anderen Position kommt als der Client, oder `into_block`. |
| `allowed` | `bool` | ja | Setze true, um die Bewegung doch anzunehmen. |
| `logged` | `bool` | ja | Ob der Server seine Warnung ins Log schreibt. Für `into_block` gibt es keine. |

## player_velocity

Der Server teilt dem Client eines Spielers gleich mit, wie sich dieser bewegt, etwa nach einem Treffer, einer Explosion oder einem Stoß durch ein Plugin. Bei einem Abbruch erfährt der Client nichts und macht weiter wie bisher. Der Server behält die Bewegung und fragt in jedem Tick mit dem verbliebenen Rest erneut, bis nicht mehr abgebrochen wird.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 242 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `velocity` | `vec3` | ja | Seine Bewegung in Blöcken pro Tick. |
| `before` | `vec3` | nein | Wie sie vor dem Treffer war, um den es geht. Entfällt bei allem anderen. Optional. |

## player_riptide

Ein Spieler lässt einen Dreizack mit Sog los und wird gleich mitgerissen. Sein Client hat schon von sich aus damit begonnen. Ein Abbruch verhindert es also nur auf dem Server.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 243 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `item` | `item` | nein | Der Dreizack. |
| `velocity` | `vec3` | nein | Was zu seiner Bewegung hinzukommt, in Blöcken pro Tick. |

## advancement_done

Ein Spieler hat einen Fortschritt abgeschlossen. Danach erhält er die Belohnungen, und dann erfahren es alle. Auch Fortschritte, die nur Rezepte geben, lösen das Ereignis aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 244 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `advancement` | `str` | nein | Die ID des Fortschritts. |
| `message` | `text` | ja | Was allen mitgeteilt wird. Entfällt, wenn der Fortschritt nicht angekündigt wird. Das Feld ist auch vorhanden, wenn die Spielregel `show_advancement_messages` aus ist und niemand etwas erfährt. Optional. |

## advancement_criterion

Ein Spieler hat ein Kriterium eines Fortschritts erhalten oder es wurde ihm wieder entzogen. Ein Abbruch macht das rückgängig, bevor der Fortschritt abgeschlossen wird, den es vervollständigen würde.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 245 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `advancement` | `str` | nein | Die ID des Fortschritts. |
| `criterion` | `str` | nein | Der Name des Kriteriums. |
| `granted` | `bool` | nein | Ob der Spieler es erhalten hat. False, wenn es ihm entzogen wird. |

## block_harvest

Ein Spieler pflückt gleich die Beeren eines Süßbeerenstrauchs oder von Höhlenranken, die stehen bleiben. Bei einem Abbruch bleiben sie dran.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 246 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Strauch oder die Ranke. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Hand, die der Spieler benutzt. |
| `items` | `list:item` | ja | Was dabei abfällt. |

## bucket_entity

Ein Spieler nimmt gleich einen Fisch, einen Axolotl, eine Kaulquappe oder einen Schwefelwürfel in einen Eimer. Bei einem Abbruch bleibt das Tier, wo es ist, und der Eimer, wie er war.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 247 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Mob. |
| `item` | `item` | nein | Der Eimer in der Hand. |
| `result` | `item` | nein | Der Eimer mit dem Mob darin. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Hand, die den Eimer hält. |

## recipe_discover

Ein Spieler erhält gleich ein neues Rezept in seinem Rezeptbuch. Bei einem Abbruch kommt es nicht hinein.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 248 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `recipe` | `str` | nein | Die ID des Rezepts. |
| `notify` | `bool` | ja | Ob sein Client es anzeigt. |

## inventory_slot_change

Der Inhalt eines Slots im eigenen Inventar eines Spielers hat sich geändert, egal wodurch. Der Server bemerkt das beim Abgleich mit dem Client. Ändert sich ein Slot vorher zweimal, kommt das Ereignis nur einmal.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 249 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `slot` | `i32` | nein | Der Slot, gezählt wie bei den Inventaraufrufen. |
| `raw_slot` | `i32` | nein | Der Slot im geöffneten Menü oder im Menü des eigenen Inventars. |
| `old` | `item` | nein | Der vorherige Inhalt. Entfällt, wenn der Slot leer war. Optional. |
| `item` | `item` | nein | Der jetzige Inhalt. Entfällt, wenn der Slot leer ist. Optional. |
| `triggers` | `bool` | ja | Ob Fortschritte, die das Inventar prüfen, davon erfahren. |

## container_closing

Das geöffnete Menü eines Spielers wird gleich geschlossen. In seinen Slots und am Cursor liegt noch alles. Was ein Handler herausnimmt, erhält der Spieler nicht zurück.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 250 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `info` | `nbt` | nein | Was `menu_info` über das Menü sagt. |
| `reason` | `str` | nein | Warum es geschlossen wird, wie bei `container_close`. |

## player_op_change

Die Operatorstufe eines verbundenen Spielers hat sich geändert, egal wodurch. Der Server hat frühere Antworten zu seinen Berechtigungen verworfen. Was ein Handler mit `player_set_permissions` festlegt, gilt für die Befehle, die der Spieler jetzt erhält, und dafür, ob er von dem auslösenden Befehl erfährt. Hat der Aufruf eines Plugins den Befehl ausgeführt, kommt das Ereignis nach diesem Aufruf.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 251 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `old_level` | `i32` | nein | Die vorherige Stufe, 0 für keine. |
| `new_level` | `i32` | nein | Die jetzige Stufe, 0 für keine. |

## player_arriving

Ein beitretender Spieler erhält gleich seine erste Befehlsliste. Er ist schon online, aber noch hat niemand sonst davon erfahren, und `player_join` kommt später. Was ein Handler mit `player_set_permissions` festlegt, gilt für diese Liste, die einmal gesendet wird. Das Ereignis kommt auch für einen Spieler, den ein Hot Restart übernommen hat.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 252 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |

## entity_act

Ein Mob, ein Spieler oder eine andere Entität tut gleich etwas oder hat gerade damit begonnen. `act` sagt, was. Die Anleitung zu den Ereignissen führt jede Handlung mit der Bedeutung der übrigen Felder auf. Ein Abbruch verhindert sie.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 253 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt, in der sie ist. |
| `act` | `str` | nein | Was sie tut, etwa `fall_in_love` oder `cast_spell`. |
| `other` | [`handle:entity`](README.md#handles) | nein | Die andere beteiligte Entität, etwa der Spieler, der sie gefüttert hat. Optional. |
| `at` | `vec3` | nein | Wo, bei einer Handlung mit einem Ort. Optional. |
| `word` | `str` | ja | Ein Wort, das zur Handlung gehört, etwa der neue Beruf eines Dorfbewohners. Leer, wenn es keines gibt. |
| `amount` | `f64` | ja | Eine Zahl, die zur Handlung gehört, etwa für wie viele Ticks. 0, wenn es keine gibt. |
| `was` | `f64` | nein | Welchen Wert die Zahl vorher hatte, bei einer Handlung, die einen ändert, etwa die Wut eines Wärters. Optional. |
| `data` | `nbt` | ja | Der Gegenstand, Handel oder Text, um den es geht, wie er gespeichert wird. Optional. |

## entity_go

Ein Mob bewegt sich gleich fort. `act` sagt, wie: `find_path`, `jump` oder bei einem Schleim `wander`, `swim`, `chase` oder `turn`. Ein Abbruch hält ihn davon ab. Mobs tun das ständig. Höre also nur dort zu, wo du es brauchst.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 254 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt, in der sie ist. |
| `act` | `str` | nein | Was er tut. |
| `other` | [`handle:entity`](README.md#handles) | nein | Wen er verfolgt, bei einem Pfad oder der Verfolgung durch einen Schleim. Optional. |
| `at` | `vec3` | nein | Wohin ein Pfad führt. Optional. |
| `amount` | `f64` | ja | Die Richtung, in die sich ein Schleim dreht, in Grad. Sonst 0. |

## player_statistic

Eine Statistik eines Spielers ist im letzten Tick gestiegen. Zeiten und Entfernungen, die ständig steigen, lösen es nicht aus. Ein Abbruch nimmt die Änderung zurück.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 255 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `kind` | `str` | nein | Die Art der Statistik, etwa `minecraft:mined` oder `minecraft:custom`. |
| `value` | `str` | nein | Was gezählt wird, etwa `minecraft:stone` oder `minecraft:jump`. |
| `was` | `i32` | nein | Der vorherige Wert. |
| `now` | `i32` | nein | Der jetzige Wert. |

## piglin_barter

Ein Piglin wirft gleich, was er beim Tauschhandel gibt. Bei einem Abbruch gibt er nichts, und der erhaltene Gegenstand ist weg.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 256 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Piglin. |
| `world` | [`handle:world`](README.md#handles) | nein | Ihre Welt. |
| `item` | `item` | nein | Was er erhalten hat. |
| `items` | `list:item` | ja | Was er dafür gibt. |

## merchant_trade

Ein Spieler nimmt gleich das Ergebnis eines Handels aus dem Händlermenü. Ein Klick mit Umschalttaste löst es für jeden Handel einmal aus. Bei einem Abbruch bleiben Handel und Bezahlung unverändert. Anders als `player_trade` wird es auch bei einem Händler ausgelöst, den ein Plugin erstellt hat, und ein Handler kann den Handel ändern. Es kommt zuerst.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 257 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `merchant` | [`handle:entity`](README.md#handles) | nein | Der Dorfbewohner oder fahrende Händler. Fehlt bei einem Händler, den ein Plugin erstellt hat. Optional. |
| `offer` | `nbt` | ja | Der Handel, wie ein Dorfbewohner ihn speichert. Eine Änderung betrifft die Bezahlung, nicht die Ware. |
| `gives_xp` | `bool` | ja | Ob er Erfahrung gibt, auch dem Händler. |
| `counts` | `bool` | ja | Ob der Handel als benutzt zählt. |

## player_spawn_set

Der Spawnpunkt eines Spielers wird gleich gesetzt, durch ein Bett, einen Seelenanker, `/spawnpoint` oder ein anderes Plugin. Bei einem Abbruch bleibt der bisherige.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 258 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `why` | `str` | nein | Wodurch er gesetzt wird: `bed`, `anchor`, `command` oder `plugin`. |
| `world` | [`handle:world`](README.md#handles) | ja | Die Welt, in der sie ist. |
| `to` | `vec3` | ja | Der Block. |
| `yaw` | `f32` | ja | Die Drehung beim Einstieg. |
| `pitch` | `f32` | ja | Die Neigung beim Einstieg. |
| `forced` | `bool` | ja | Ob er dort ohne Bett oder Anker einsteigt. |
| `tells` | `bool` | ja | Ob er es erfährt. |
| `message` | `text` | ja | Was er erfährt. |

## vehicle_meet

Ein Boot oder eine Lore ist im letzten Tick gegen eine Entität oder einen Block gestoßen oder eine Entität dagegen. Das Ereignis kommt in jedem Tick, in dem sie sich berühren. Bei einem Abbruch schieben sich beide im nächsten Tick nicht weg, und ein Mob steigt nicht in eine Lore. Durch einen Block kommt ein Fahrzeug dadurch nicht.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 259 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Das Boot oder die Lore des Ereignisses. |
| `world` | [`handle:world`](README.md#handles) | nein | Ihre Welt. |
| `other` | [`handle:entity`](README.md#handles) | nein | Die andere Entität, auch ein Spieler. Optional. |
| `pos` | `block_pos` | nein | Der Block, falls es einer ist. Optional. |
| `motion` | `vec3` | nein | Wie es sich beim Aufprall auf den Block bewegt hat. Optional. |
| `boards` | `bool` | nein | Ob die andere Entität einsteigen würde. |

## mob_move

Ein Mob oder ein Rüstungsständer hat sich im letzten Tick bewegt oder gedreht. Ein Abbruch setzt ihn zurück. Das Ereignis kommt in jedem Tick für jeden Mob, der sich bewegt. Höre also nur dort zu, wo du es brauchst.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 260 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Mob oder der Rüstungsständer. |
| `world` | [`handle:world`](README.md#handles) | nein | Ihre Welt. |
| `from` | `vec3` | nein | Wo er war. |
| `to` | `vec3` | ja | Wo er jetzt ist. |
| `from_yaw` | `f32` | nein | Die vorherige Drehung. |
| `from_pitch` | `f32` | nein | Die vorherige Neigung. |
| `yaw` | `f32` | ja | Die jetzige Drehung. |
| `pitch` | `f32` | ja | Die jetzige Neigung. |

## vehicle_tick

Ein Boot oder eine Lore hatte ihren Tick, egal ob sie sich bewegt hat. Das Ereignis kommt in jedem Tick für jedes Fahrzeug. Höre also nur dort zu, wo du es brauchst.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 261 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Das Boot oder die Lore des Ereignisses. |
| `world` | [`handle:world`](README.md#handles) | nein | Ihre Welt. |

## entity_track

Eine Entität ist einem Spieler so nah gekommen, dass er sie sieht, oder aus seiner Sicht verschwunden. Das Ereignis kommt am Ende des Ticks. Was neu sichtbar wird, erscheint dann. Beim ersten Fall verbirgt ein Abbruch sie vor ihm, bis er außer Sichtweite war. Der zweite Fall lässt sich nicht abbrechen. Er tritt auch bei so verborgenen und aus der Welt verschwundenen Entitäten auf, aber nicht, wenn der Spieler selbst geht.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 262 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität, auch ein Spieler. |
| `on` | `bool` | nein | True, wenn der Spieler sie gleich sieht, false, wenn er sie nicht mehr sieht. |
| `gone` | `nbt` | nein | Was die Entität war, wenn sie aus der Welt verschwunden ist: eine Liste mit einem Compound aus `entity`, `world` und `body`, ihren gespeicherten Daten. Optional. |

## equipment_change

Was ein Mob, ein Rüstungsständer oder ein Spieler hält oder trägt, hat sich im letzten Tick geändert, oder er kam mit etwas in die Welt. Auch Schaden an einem Gegenstand ist eine Änderung.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 263 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Wem sie gehört, auch einem Spieler. |
| `world` | [`handle:world`](README.md#handles) | nein | Ihre Welt. |
| `changes` | `nbt` | nein | Eine Liste der Änderungen. Jede hat `slot`, etwa `mainhand` oder `chest`, den Gegenstand `from` und den Gegenstand `to`. Ein Gegenstand fehlt, wenn der Slot leer war oder ist. |

## player_input

Ein Spieler hat eine Bewegungstaste gedrückt oder losgelassen. `player_state` liefert noch die vorherige Eingabe.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 264 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `input` | `i32` | nein | Was er jetzt drückt, ein Bit je Taste: 1 vorwärts, 2 rückwärts, 4 links, 8 rechts, 16 springen, 32 schleichen, 64 sprinten. |

## player_use_unknown

Ein Spieler hat eine Entität angeklickt, die der Server nicht hat, etwa eine, die ein Plugin nur in Paketen gesendet hat. Virtuelle Objekte lösen stattdessen `virtual_interact` aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 265 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `entity_id` | `i32` | nein | Die Nummer, unter der sein Client sie kennt. |
| `attack` | `bool` | nein | Ob er sie geschlagen und nicht benutzt hat. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die dabei benutzte Hand. Fehlt bei einem Schlag. Optional. |
| `at` | `vec3` | nein | Wo er geklickt hat, relativ zur Entität. Fehlt bei einem Schlag. Optional. |

## mob_totem

Ein Mob stirbt gleich, wenn ihn kein Totem der Unsterblichkeit rettet. Das Ereignis kommt, egal ob er eines hält, aber nicht bei Todesursachen, vor denen ein Totem nie rettet, etwa der Leere oder `/kill`.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 266 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Mob. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Hand mit dem Totem. Entfällt, wenn keine eines hält. Optional. |
| `saves` | `bool` | ja | Ob er überlebt, was das Totem verbraucht. Ein Handler kann ihn auch ohne Totem retten. |

## object_damage

Eine nicht lebende Entität, etwa ein fallengelassener Gegenstand, eine Erfahrungskugel, ein Enderkristall, ein Shulkergeschoss oder ein Rüstungsständer, nimmt gleich Schaden. Boote und Loren lösen `vehicle_damage` aus, Hängendes `hanging_break`, Mobs und Spieler `entity_damage`. Ein Rüstungsständer löst es auch bei Schaden ohne Wirkung aus, aber nicht bei `/kill` oder der Leere. Bei einem Abbruch bleibt sie unversehrt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 267 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Was Schaden nimmt. |
| `source` | [`handle:registry_entry`](README.md#handles) | nein | Die Schadensart. |
| `attacker` | [`handle:entity`](README.md#handles) | nein | Wer es getan hat. Optional. |
| `direct` | [`handle:entity`](README.md#handles) | nein | Was ihn getroffen hat, wenn das nicht `attacker` ist, etwa der Pfeil. Optional. |
| `amount` | `f32` | ja | Der Schaden. Ein Enderkristall oder Shulkergeschoss verschwindet unabhängig vom Wert. Bei einem Rüstungsständer zählt nur, ob er 0 ist und damit nichts bewirkt. |
| `gone` | `nbt` | nein | Was das Ereignis nennt, aber schon verschwunden ist, etwa ein Schneeball nach dem Treffer oder explodiertes TNT. Eine Liste von Compounds mit den Handles `entity` und `world` sowie `body`, den gespeicherten Daten mit `id` und `UUID`. Optional. |

## slime_pieces

Die kleineren Teile eines Schleims, Magmawürfels oder Schwefelwürfels sind erstellt und kommen gleich in die Welt, nach `slime_split`. Sie erscheinen mit den Änderungen eines Handlers. Bei einem Abbruch entsteht keiner.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 268 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `body` | `nbt` | nein | Was sich geteilt hat, in der Form von `entity_body`, ohne Ausrüstung und Verhalten. Es ist schon verschwunden. |
| `world` | [`handle:world`](README.md#handles) | nein | Ihre Welt. |
| `pieces` | [`list:handle:entity`](README.md#handles) | nein | Die kleineren Teile. |

## item_spill

Ein Gegenstand fällt gleich von einem gestorbenen Spieler, ohne dass dieser ihn wirft: was beim Entfernen aus der Welt am Cursor oder in einem Herstellungsraster lag oder ein Stapel, den ein Handler den `drops` von `player_death` hinzugefügt hat. Bei einem Abbruch erhält der Spieler ihn zurück.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 269 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `item` | `item` | ja | Der Gegenstandsstapel. |
| `uuid` | `str` | nein | Die UUID, die die Gegenstandsentität haben wird. Sie ist noch nicht in der Welt. Optional. |
| `entity_id` | `i32` | nein | Die Nummer, unter der Clients sie kennen werden. Optional. |
| `nbt` | `nbt` | ja | Was diese Entität speichern wird, wie bei `item_drop`. Optional. |
| `spawns` | `bool` | ja | Setze false, damit der Stapel verschwindet. Ein Abbruch hat Vorrang. Optional. |

## armor_stand_death

Ein Rüstungsständer zerbricht gleich oder wird getötet. Er trägt noch, was er anhat. Bei einem Abbruch bleibt er, wie er war.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 270 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Rüstungsständer. |
| `source` | [`handle:registry_entry`](README.md#handles) | nein | Die Schadensart. |
| `attacker` | [`handle:entity`](README.md#handles) | nein | Wer es getan hat. Optional. |
| `direct` | [`handle:entity`](README.md#handles) | nein | Was ihn getroffen hat, wenn das nicht `attacker` ist, etwa der Pfeil. Optional. |
| `drops` | `list:item` | ja | Was herunterfällt: der Rüstungsständer selbst, wenn ein Spieler oder ein Pfeil ihn zerbricht, danach seine Ausrüstung. Leer, wenn er getötet wird oder ein Spieler im Kreativmodus ihn zerbricht. Der Inhalt seiner Beutetabelle fällt zusätzlich. |
| `xp` | `i32` | ja | Die Erfahrung, die er hinterlässt. 0, solange kein Handler sie setzt. |
| `gone` | `nbt` | nein | Was das Ereignis nennt, aber schon verschwunden ist, etwa ein Schneeball nach dem Treffer oder explodiertes TNT. Eine Liste von Compounds mit den Handles `entity` und `world` sowie `body`, den gespeicherten Daten mit `id` und `UUID`. Optional. |

## block_fall

Ein Block fällt gleich: Sand, Kies, ein Amboss, ein Gerüst, ein Stalaktit und Ähnliches. Die dabei entstehende Fallblock-Entität gibt es noch nicht, `entity_coming` meldet sie. Bei einem Abbruch bleibt der Block, bis sich etwas neben ihm ändert. `entity_change_block` meldet seine Landung.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 271 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block. |
| `state` | `u32` | nein | Die Laufzeit-ID des Blockzustands, der fällt. |
| `left` | `u32` | nein | Die Laufzeit-ID des Blockzustands, den er hinterlässt, Luft oder Wasser. |

## player_respawned

Ein Spieler ist wieder eingestiegen und an seinem Ziel. In einer Hardcore-Welt kommt er unmittelbar danach in den Zuschauermodus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 272 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |

## player_join_place

Wo ein beitretender Spieler ins Spiel kommt, bevor die Chunks dort geladen sind. Er ist noch nicht online, aber sein Handle liefert schon Name und UUID. Für einen durch einen Hot Restart übernommenen Spieler tritt das Ereignis nicht auf.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 273 | 1.193 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Seine Verbindung. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `world` | [`handle:world`](README.md#handles) | ja | Die Welt, in die er kommt. |
| `at` | `vec3` | ja | Wo darin. Eine Position außerhalb der Weltgrenzen ändert nichts. |
| `yaw` | `f32` | ja | In welche Richtung er blicken wird. |
| `pitch` | `f32` | ja | Wie weit nach oben oder unten. |
| `first` | `bool` | nein | Ob es hier keine gespeicherten Daten über ihn gibt und er deshalb am Weltspawn beginnt. |

## login_profile

Es steht fest, wer ein Client ist, durch den Sitzungsserver, den Authentifizierungsprovider, einen Proxy oder im Offline-Modus durch seinen eigenen Namen. Sonst ist noch nichts geprüft. Ein Abbruch weist ihn mit dem Grund ab. Das Profil lässt sich ändern. Sperren, Whitelist, freie Plätze, Operatorliste, Spielerdatei und `player_login` richten sich dann nach dem neuen. Ein Client wird auch abgewiesen, wenn ein Handler fehlschlägt oder einen Namen oder eine UUID hinterlässt, die kein Spieler haben kann. Ein Handler, der auf etwas warten muss, etwa eine Datenbank, setzt `hold`: Dann wartet nur diese Anmeldung, bis das Plugin `connection_go_on` aufruft. Danach erhält derselbe Handler das Ereignis erneut mit dem, was er beim ersten Mal hinterlassen hat, und die nächsten Handler folgen. Er kann die Anmeldung wieder aufhalten. Eine Anmeldung dauert höchstens 30 Sekunden. Danach wird der Client abgewiesen, ebenso, wenn das Plugin, das ihn aufhält, deaktiviert oder neu geladen wird.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 274 | 1.193 | net | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Die Verbindung. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. Das Handle liefert Name und UUID, mit denen er gekommen ist. |
| `address` | `str` | nein | Die Adresse des Clients, hinter einem Proxy die weitergeleitete Adresse. |
| `transferred` | `bool` | nein | Ob die Verbindung durch einen Servertransfer zustande kam. |
| `name` | `str` | ja | Der Name, 1 bis 16 druckbare ASCII-Zeichen ohne Leerzeichen. Nur ein Plugin mit `auth` kann ihn ändern. |
| `uuid` | `str` | ja | Die UUID als Text. Nur ein Plugin mit `auth` kann sie ändern. |
| `properties` | `list:nbt` | ja | Was der Sitzungsserver über ihn sagt: eine Liste von Compounds mit `name`, `value` und, falls signiert, `signature`. Der Skin steht im Compound namens `textures`. |
| `reason` | `text` | ja | Warum er bei einem Abbruch abgewiesen wird. |
| `hold` | `bool` | ja | Ob dieses Plugin die Anmeldung aufhält. Jeder Aufruf beginnt mit false. |
| `left` | `bool` | nein | Ob der Client gegangen ist, während ein Plugin seine Anmeldung aufhielt. Die Handler erhalten das Ereignis trotzdem bis zum Ende, höchstens eine Minute nach Beginn der Anmeldung. Was sie hinterlassen, hat keine Wirkung. |

## sign_written

Ein Client hat gesendet, was der Spieler im Schildeditor geschrieben hat. Das Ereignis kommt vor jeder Prüfung. Möglicherweise steht dort also gar kein Schild, etwa wenn nur der Client eines gezeigt bekam. Bei einem Abbruch geschieht nichts weiter, und `sign_change` folgt nicht.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 275 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt, in der sich der Spieler befindet. |
| `pos` | `block_pos` | nein | Wo das Schild laut Client steht. |
| `front` | `bool` | nein | Ob es die Vorderseite des Schilds ist. |
| `lines` | `nbt` | nein | `lines`, die vier Zeilen von oben, jede als Textkomponente in NBT-Form. |

## player_entering

Die Konfiguration eines Spielers ist fertig, und er tritt gleich bei. Lehnt der Server ihn jetzt ab, weil er seit der Anmeldung gesperrt wurde oder der Platz vergeben ist, beginnt das Ereignis abgebrochen und mit dem Grund des Servers. Ein Abbruch weist ihn mit dem Grund ab. Nimmst du den Abbruch zurück, kommt er an der Prüfung vorbei, die ihn abgelehnt hat. Die übrigen Prüfungen des Servers gelten weiterhin. Er wird auch abgewiesen, wenn ein Handler nicht laufen konnte. Für einen durch einen Hot Restart übernommenen Spieler tritt es nicht auf.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 276 | 1.193 | net | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Die Verbindung. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `address` | `str` | nein | Die Adresse des Clients, hinter einem Proxy die weitergeleitete Adresse. |
| `transferred` | `bool` | nein | Ob die Verbindung durch einen Servertransfer zustande kam. |
| `reason` | `text` | ja | Warum er bei einem Abbruch abgewiesen wird. |
| `waived` | `text` | nein | Warum der Server ihn abgelehnt hätte, wenn ein Plugin ihn bei `player_login` nicht an dieser Prüfung vorbeigelassen hätte. Optional. |

## block_command

Ein Befehlsblock oder eine Befehlsblocklore führt gleich den Befehl aus. Bei einem Abbruch läuft er nicht und zählt 0 Erfolge. Das Ändern von `command` braucht `console` und liefert sonst `missing_capability`.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 277 | 1.193 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt, in der sie ist. |
| `pos` | `block_pos` | nein | Der Befehlsblock. Optional. |
| `minecart` | [`handle:entity`](README.md#handles) | nein | Die Befehlsblocklore. Optional. |
| `name` | `str` | nein | Der Name, unter dem er auftritt: sein eigener Name oder `@`. |
| `command` | `str` | ja | Der Befehl, wie er geschrieben ist, mit oder ohne `/` am Anfang. |

## player_lunge

Ein Spieler macht mit seinem Speer gleich einen Ausfall, nachdem der Stich selbst gewirkt hat. Bei einem Abbruch bleibt er, wo er ist, ohne Abnutzung, Erschöpfung und Geräusch des Ausfalls.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 278 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `power` | `i32` | ja | Wie stark er ist: die Stufe der Verzauberung des Speers. Stoß und Erschöpfung wachsen damit. Jede Zahl ist erlaubt: 0 stößt nicht, eine negative stößt nach hinten. |

## player_effect_end

Ein Spieler hat einen Effekt nicht mehr. Beim Tod kommt das Ereignis, wenn er aus der Welt genommen wird, bevor der Inhalt von Cursor und Herstellungsraster fällt, sonst an der nächsten Plugin-Barriere. Ein Bonus durch getragene Ausrüstung zählt nicht dazu.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 279 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nein | Der Effekt. |
| `duration` | `i32` | nein | Die verbliebenen Ticks, -1 für unbegrenzt. |
| `amplifier` | `i32` | nein | Seine Verstärkung, 0 für die erste Stufe. |
| `flags` | `i32` | nein | 1 für Umgebungseffekt, 2 für Partikel, 4 für das Symbol, zusammengezählt. |
| `cause` | `str` | nein | Warum er weg ist: `expired`, `death`, `totem`, `consume`, `command`, `plugin` oder `other`. |
| `all` | `bool` | nein | Ob alle Effekte auf einmal verschwunden sind, wie bei Milch. |

## player_effect_give

Der Server gibt einem Spieler gleich einen Effekt: durch einen Befehl, ein Leuchtfeuer, einen Aquisator, ein Totem oder einen Mob. Bei einem Abbruch bleiben seine Effekte unverändert. Tränke, Nahrung, Wolken und getränkte Pfeile haben stattdessen `effect_apply`. Was ein Plugin gibt, löst dieses nur mit `told` in seinem `entity_act` aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 280 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nein | Der Effekt. |
| `duration` | `i32` | nein | Seine Ticks, -1 für unbegrenzt. |
| `amplifier` | `i32` | nein | Seine Verstärkung, 0 für die erste Stufe. |
| `flags` | `i32` | nein | 1 für Umgebungseffekt, 2 für Partikel, 4 für das Symbol, zusammengezählt. |
| `cause` | `str` | nein | Wodurch er kommt: `command`, `beacon`, `conduit`, `totem`, `attack`, `arrow` (ein Spektralpfeil), `axolotl`, `dolphin`, `illusioner`, `nautilus`, `turtle_helmet`, `warden`, `wither_rose`, `plugin` oder `other`. |
| `replaces` | `bool` | nein | Ob er etwas am Vorhandenen ändert. False, wenn der vorhandene Effekt dieses Typs stärker ist oder länger dauert. |
| `source` | [`handle:entity`](README.md#handles) | nein | Die Entität, von der er kommt, falls es eine gibt. Optional. |
| `current_duration` | `i32` | nein | Die restlichen Ticks des vorhandenen Effekts dieses Typs. Optional. |
| `current_amplifier` | `i32` | nein | Die Verstärkung des vorhandenen Effekts dieses Typs. Optional. |
| `current_flags` | `i32` | nein | Die Flags des vorhandenen Effekts dieses Typs. Optional. |

## player_effect_expire

Der Effekt eines Spielers ist abgelaufen und verschwindet gleich. Bei einem Abbruch bleibt er ohne restliche Ticks und ohne Wirkung, und das Ereignis kommt in jedem weiteren Tick erneut, bis er gehen darf. Verdeckt ein Effekt einen längeren desselben Typs, tritt er ohne dieses Ereignis hinter ihn zurück.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 281 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nein | Der Effekt. |
| `duration` | `i32` | nein | Die restlichen Ticks: 0 oder mehr, wenn er vorzeitig endet wie Absorption, sobald sie aufgebraucht ist. |
| `amplifier` | `i32` | nein | Seine Verstärkung, 0 für die erste Stufe. |
| `flags` | `i32` | nein | 1 für Umgebungseffekt, 2 für Partikel, 4 für das Symbol, zusammengezählt. |

## block_shear

Ein Spieler benutzt gleich eine Schere an einem Block: Er schnitzt einen Kürbis, nimmt Honigwaben aus einem Bienenstock oder stoppt das Wachstum einer Pflanze.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 282 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Block. |
| `item` | `item` | nein | Die Schere. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Hand, die sie hält. |
| `items` | `list:item` | ja | Was herunterfällt. |

## structure_locate

Der Server sucht gleich das nächste Bauwerk, für einen Befehl, einen Delfin oder ein Enderauge. Bei einem Abbruch wird nichts gefunden.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 283 | 1.193 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `from` | `block_pos` | nein | Von wo aus gesucht wird. |
| `structures` | `list:str` | ja | Die gesuchten Bauwerke als Liste von IDs. |
| `radius` | `i32` | ja | Wie weit gesucht wird, in Zellen der Platzierung der Bauwerke, jede so breit wie ihr `spacing`. Ein Befehl sucht darüber hinaus weiter, wenn der Wert nicht geändert wird. |
| `found` | `nbt` | ja | Eine Antwort, die ohne Suche übernommen wird: `structure` und `pos` als drei Ints. Optional. |

## difficulty_change

Die Schwierigkeit hat sich geändert. Das Ereignis tritt für jede Welt auf.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 284 | 1.193 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `difficulty` | `i32` | nein | Die Schwierigkeit: 0 friedlich, 1 einfach, 2 normal, 3 schwer. |
| `reason` | `str` | nein | `command`, `player` für das eigene Menü eines Operators oder `plugin`. |
| `actor` | `nbt` | nein | Wer sie geändert hat, als Compound mit der `uuid` als vier Ints. Optional. |

## beacon_change

Ein Spieler bezahlt gleich ein Leuchtfeuer für seine Effekte. Bei einem Abbruch bleiben Leuchtfeuer und Bezahlung unverändert.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 285 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Das Leuchtfeuer. |
| `primary` | `str` | ja | Der erste Effekt, etwa `minecraft:speed`, oder leer für keinen. |
| `secondary` | `str` | ja | Der zweite Effekt oder leer für keinen. |
| `consume` | `bool` | ja | Ob die Bezahlung verbraucht wird. |

## raid_change

Ein Überfall beginnt oder verschärft sich gleich, hat eine Welle geschickt oder ist zu Ende. Ein Abbruch wirkt nur im ersten Fall und nimmt dem Spieler das Omen des Überfalls.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 286 | 1.193 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `what` | `str` | nein | `trigger` für das Omen eines Spielers, `wave`, `finish` für einen gewonnenen oder verlorenen oder `stop` für einen beendeten Überfall, der verschwindet. |
| `raid` | `nbt` | nein | Der Überfall in der Form von `raids` aus `world_look`. |
| `reason` | `str` | nein | Warum er aufhört: `peace`, `timeout`, `finished`, `unspawnable`, `not_in_village` oder `rule` für die Spielregel. Sonst leer. |
| `actor` | `nbt` | nein | Der Spieler mit dem Omen, als Compound mit der `uuid` als vier Ints. Optional. |
| `raiders` | [`list:handle:entity`](README.md#handles) | nein | Die Plünderer der Welle. Optional. |
| `leader` | [`handle:entity`](README.md#handles) | nein | Wer von ihnen das Banner trägt. Optional. |
| `winners` | `nbt` | nein | Die siegreichen Spieler als Liste von UUIDs, jede als vier Ints. Leer bei einem verlorenen Überfall. Optional. |

## border_change

Ein Befehl oder Plugin ändert gleich die Grenze einer Welt, oder die Grenze ist fertig gewachsen oder geschrumpft. Bei den ersten beiden bleibt sie nach einem Abbruch unverändert.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 287 | 1.193 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `what` | `str` | nein | `size`, `center` oder `finish`, wenn sie fertig ist. |
| `was` | `f64` | nein | Wie breit sie jetzt ist oder vor der Bewegung war. |
| `size` | `f64` | ja | Wie breit sie wird. Auf 1 bis 59999968 begrenzt. |
| `ticks` | `i64` | ja | Über wie viele Ticks, oder 0 für sofort. |
| `from` | `vec3` | nein | Ihr jetziger Mittelpunkt, mit 0 als `y`. |
| `to` | `vec3` | ja | Der Mittelpunkt, den sie erhält. |

## beacon_effect

Ein Leuchtfeuer gibt einem Spieler gleich einen Effekt, wie es alle vier Sekunden geschieht.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 288 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Das Leuchtfeuer. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `effect` | `nbt` | ja | Der Effekt in der Form, in der er in den gespeicherten Daten einer Entität steht: `id`, `amplifier`, `duration`, `ambient`, `show_particles` und `show_icon`. |
| `primary` | `bool` | nein | Ob es der erste Effekt des Leuchtfeuers ist und nicht der zweite. |

## anvil_damage

Ein Amboss wird gleich abgenutzt, weil ein Spieler ihn benutzt hat. Bei einem Abbruch bleibt er unverändert.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 289 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Amboss. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `was` | `u32` | nein | Die Laufzeit-ID des jetzigen Blockzustands. |
| `state` | `u32` | ja | Die Laufzeit-ID des Blockzustands, zu dem er wird. Luft, wenn er zerbricht. |

## target_hit

Etwas Geworfenes oder Geschossenes hat einen Zielblock getroffen, der gleich sein Signal gibt. Bei einem Abbruch bleibt es aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 290 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Zielblock. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Was ihn getroffen hat. |
| `side` | [`enum:Face`](types.md#face) | nein | Die getroffene Seite. |
| `signal` | `i32` | ja | Wie stark das Signal ist, von 0 bis 15. |

## vault_change

Ein Tresor ändert gleich seinen Zustand oder zeigt einen anderen Gegenstand. Bei einem Abbruch bleibt er, wie er ist.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 291 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Tresor. |
| `what` | `str` | nein | `state` oder `display`. |
| `was` | `str` | nein | Sein jetziger Zustand, etwa `inactive`. |
| `state` | `str` | nein | Der Zustand, den er erhält. |
| `item` | `item` | ja | Der Gegenstand, den er gleich zeigt. Optional. |
| `actor` | `nbt` | nein | Der Spieler, der seinen Schlüssel hineingesteckt hat, als Compound mit der `uuid` als vier Ints. Optional. |

## block_loot

Die Beute eines Tresors oder Prüfungsspawners wurde ausgelost und kommt gleich heraus. Bei einem Abbruch bleibt nichts davon.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 292 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block. |
| `table` | `str` | nein | Die Beutetabelle, etwa `minecraft:chests/trial_chambers/reward`. |
| `items` | `list:item` | ja | Was dabei herauskam. |
| `actor` | `nbt` | nein | Der Spieler, der einen Tresor geöffnet hat, als Compound mit der `uuid` als vier Ints. Optional. |

## block_hears

Ein Spielereignis erreicht einen Sculk-Sensor, einen Kreischer, einen Wärter oder einen Hilfsgeist, der nicht mit einem anderen beschäftigt ist. Es kommt, bevor nach einer Wand dazwischen gesucht wird.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 293 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Sensor oder Kreischer oder der Block, in dem sich die Augen eines Wärters oder Hilfsgeists befinden. |
| `event` | `str` | nein | Das Spielereignis, etwa `minecraft:step`. |
| `hears` | `bool` | ja | Ob es gehört wird. |
| `actor` | `nbt` | nein | Wer es ausgelöst hat, als Compound mit der `uuid` als vier Ints. Optional. |

## lock_check

Ein Spieler öffnet gleich einen Block, der ein Schloss haben kann, etwa eine Truhe, einen Ofen oder ein Leuchtfeuer. Das Ereignis kommt, bevor das Schloss und der Gegenstand in der Hand geprüft werden, bei einer großen Truhe einmal für jede Hälfte.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 294 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Container. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `item` | `item` | ja | Was als Schlüssel versucht wird, wenn es ein Schloss gibt. Optional. |
| `result` | `i32` | ja | Ob es sich öffnet: 0 je nach Schloss und Schlüssel, 1 auf jeden Fall, 2 gar nicht. |
| `message` | `text` | ja | Der Text, den der Spieler erhält, wenn es zubleibt, oder keiner. Optional. |
| `sound` | `str` | ja | Das Geräusch, das der Spieler dann hört, oder leer für keines. |

## egg_form

Das Drachenei erscheint gleich, weil der erste Drache stirbt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 295 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Die Stelle. |
| `was` | `u32` | nein | Die Laufzeit-ID des jetzigen Blockzustands. |
| `state` | `u32` | ja | Die Laufzeit-ID des Blockzustands, zu dem er wird. |

## block_break_block

Einströmendes Wasser oder ein Kolben zerbricht einen Block, und was er fallen lässt, erscheint gleich.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 296 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block, der zerbricht. |
| `state` | `u32` | nein | Die Laufzeit-ID des Blockzustands. |
| `from` | `block_pos` | nein | Das Wasser oder der Kolben, der ihn zerbricht. |
| `items` | `list:item` | ja | Die fallengelassene Beute. |

## block_act

Ein Block tut von sich aus etwas, das kein anderes Ereignis meldet. Nur `bloom` lässt sich abbrechen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 297 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block oder bei `bloom` die Stelle, von der die Ladung ausgeht. |
| `what` | `str` | nein | `beacon_on` und `beacon_off`, wenn ein Leuchtfeuer zu arbeiten beginnt oder aufhört, `dispense_fail` bei einem leeren Werfer oder Spender oder `bloom` bei einem Sculk-Katalysator, der eine Ladung aufnimmt. |
| `effect` | `bool` | ja | Ob das Klicken von `dispense_fail` zu hören ist. Optional. |
| `from` | `block_pos` | nein | Der Katalysator von `bloom`. Optional. |
| `charge` | `i32` | ja | Die Ladung von `bloom`, höchstens 1000. Optional. |

## block_can_build

Ein Spieler versucht, einen Block zu setzen, und der Server hat ermittelt, ob er passt. Das Ereignis kommt vor `block_place` und auch dann, wenn der Block nicht passt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 298 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Das Nachrichtenziel. |
| `state` | `u32` | nein | Die Laufzeit-ID des Blockzustands. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Hand, die den Block hält. |
| `allowed` | `bool` | ja | Ob er dort stehen kann. |

## block_crack

Die Risse auf einem Block, der gerade abgebaut wird, oder auf einer Tür, die ein Zombie aufbricht, ändern sich.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 299 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block. |
| `stage` | `i32` | nein | Wie weit es ist, von 0 bis 10, oder -1, wenn die Risse verschwinden. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der ihn abbaut. Optional. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Mob, der ihn aufbricht. Optional. |

## spawn_change

Der Spawnpunkt einer Welt wurde verschoben, oder ein Plugin hat ihn an dieselbe Stelle gesetzt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 300 | 1.193 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt, in der er jetzt ist. |
| `was_world` | [`handle:world`](README.md#handles) | nein | Die Welt, in der er war. |
| `was` | `block_pos` | nein | Wo er war. |
| `was_yaw` | `f32` | nein | Die vorherige Blickrichtung. |
| `was_pitch` | `f32` | nein | Die vorherige Neigung. |

## brew_mix

Fragt nach einem Stapel in einem Braustand, für eine Mischung, die `brew_mix_add` mit `calcite:asks` erhalten hat. Eine Antwort gilt für diese Art von Stapel in diesem Braustand eine Sekunde lang.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 301 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Braustand. |
| `mix` | `str` | nein | Die ID der Mischung. Lass die anderer Plugins aus. |
| `ingredient` | `bool` | nein | Ob er im Slot für die Zutat liegt und nicht in einem für Flaschen. |
| `item` | `item` | nein | Der Stapel. Entfällt bei einem Platz ohne Flasche, den ein fertiger Brauvorgang ebenfalls füllt, wenn die Mischung ihn annimmt. Optional. |
| `takes` | `bool` | ja | Ob die Mischung ihn annimmt, anfangs false. |

## custom_click

Ein Client in der Spielphase hat einen Text oder in einem Dialog eine Schaltfläche angeklickt, deren Klick vom Typ `custom` ist. ID und Daten sendet der Client selbst. Keines von beiden beweist also, was der Spieler zu sehen bekam. Klicks in virtuellen Dialogen werden nicht gemeldet und auch nicht solche, die ein Client während der Konfiguration sendet, bevor der Spieler beitritt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 302 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `id` | `str` | nein | Die ID des Klicks. |
| `payload` | `nbt` | nein | Was der Klick mitbringt, ein Tag beliebigen Typs. Die Eingaben eines Dialogs kommen als Compound. Optional. |

## whitelist_toggled

Die Whitelist wird gleich ein- oder ausgeschaltet, durch `/whitelist`, den Verwaltungsserver oder ein Plugin.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 303 | 1.193 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `on` | `bool` | nein | Ob sie danach aktiv ist. |

## whitelist_change

Ein Spieler kommt gleich auf die Whitelist oder wird davon entfernt, durch `/whitelist`, den Verwaltungsserver oder ein Plugin. Bei einem Abbruch bleibt sie, wie sie ist. Das erneute Einlesen der Datei und das Leeren der ganzen Liste lösen es nicht aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 304 | 1.193 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `name` | `str` | nein | Sein Name, leer, wenn er nicht bekannt ist. |
| `uuid` | `str` | nein | Seine UUID in Kleinbuchstaben mit Bindestrichen. |
| `add` | `bool` | nein | True beim Hinzufügen, false beim Entfernen. |

## query

Ein Programm hat den Serverstatus über die GameSpy4-Abfrage angefordert, die `enable-query` einschaltet. Änderungen an den Feldern ändern die Antwort. Ein Tick löst es höchstens 16 Mal aus. Weitere Anfragen erhalten die Antwort des Servers. Der vollständige Status wird wie in Minecraft 5 Sekunden vorgehalten und ohne neues Ereignis erneut gesendet.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 305 | 1.193 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `address` | `str` | nein | Die Adresse, von der die Anfrage kam. |
| `full` | `bool` | nein | Ob der vollständige Status verlangt wurde. Beim einfachen fehlen `game_version`, `server_version`, `players` und `plugins`. |
| `motd` | `str` | ja | Die Nachricht des Tages. |
| `game_version` | `str` | ja | Die Minecraft-Version. |
| `map` | `str` | ja | Der Name der Welt. |
| `online` | `i32` | ja | Die Spielerzahl. |
| `max_players` | `i32` | ja | Wie viele Spieler höchstens Platz haben. |
| `port` | `i32` | ja | Der Port des Servers. |
| `host` | `str` | ja | Die Adresse des Servers. |
| `server_version` | `str` | ja | Die Serversoftware und ihre Version. Leer, wenn `query-plugins` aus ist oder es keine Plugins gibt. |
| `players` | `list:str` | ja | Die Namen der Spieler. |
| `plugins` | `list:str` | ja | Die Plugins, jeweils mit Name, Leerzeichen und Version. |

## connection_configured

Ein Client ist mit der Konfiguration fertig, bis auf den Platz seines Spielers in der Welt, der als Nächstes vorbereitet wird. Setzt ein Plugin `hold`, bleibt der Client hier, bis es `connection_go_on` aufruft. Halten ihn mehrere Plugins auf, geht es weiter, sobald alle ihn freigegeben haben. Ein deaktiviertes oder neu geladenes Plugin gibt alle Verbindungen frei, die es aufgehalten hat. Der Server sendet weiterhin Keep-Alive-Pakete und trennt einen Client, der nicht antwortet. Ein aufgehaltener Client ist nicht online und zählt nicht für `max-players`. Das Limit wird bei der Anmeldung und beim Beitritt geprüft. Wird ein Client 5 Minuten aufgehalten, steht das einmal im Log.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 306 | 1.193 | net | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Die Verbindung in der Konfigurationsphase. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der sich anmeldet. Er ist noch nicht online. |
| `hold` | `bool` | ja | Ob dieses Plugin die Verbindung aufhält. Jedes Plugin erhält anfangs false. |

## configuration_click

Ein Client in der Konfigurationsphase hat in einem Dialog eine Schaltfläche angeklickt, deren Klick vom Typ `custom` ist. In der Spielphase ist das `custom_click`. ID und Daten sendet der Client selbst. Keines von beiden beweist also, was der Spieler zu sehen bekam.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 307 | 1.193 | net | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Die Verbindung in der Konfigurationsphase. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der sich anmeldet. Er ist noch nicht online. |
| `id` | `str` | nein | Die ID des Klicks. |
| `payload` | `nbt` | nein | Was der Klick mitbringt, ein Tag beliebigen Typs. Die Eingaben eines Dialogs kommen als Compound. Optional. |

## cookie_answer

Ein Client hat auf die Frage nach einem Cookie geantwortet, die dieses Plugin mit `connection_act` gestellt hat. Kein anderes Plugin erfährt davon.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 308 | 1.193 | net | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Die Verbindung in der Konfigurations- oder Spielphase. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler der Verbindung. In der Konfigurationsphase ist er noch nicht online. |
| `key` | `str` | nein | Der Schlüssel des Cookies. |
| `value` | `nbt` | nein | Der Inhalt des Cookies als Byte-Array. Fehlt, wenn der Client kein solches Cookie hat. Optional. |

## code_of_conduct

Ein Client in der Konfigurationsphase erhält gleich den Verhaltenskodex, den der Spieler zum Beitreten annehmen muss. Das Ereignis kommt auch, wenn der Server keinen hat, damit ein Handler einen vorgeben kann.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 309 | 1.193 | net | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Die Verbindung in der Konfigurationsphase. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, der sich anmeldet. Er ist noch nicht online. |
| `text` | `str` | ja | Der Text, in der Sprache des Clients, wenn der Server ihn hat. Fehlt, wenn der Server keinen hat. Ein leerer Text verlangt nichts, und einer mit mehr als 32767 Zeichen ändert nichts. Optional. |

## player_loaded

Der Client eines Spielers meldet, dass er die Umgebung geladen hat, oder hat das innerhalb von 60 Ticks nach Beitritt oder Wiedereinstieg nicht getan. Bis dahin ignoriert der Server Bewegungen und Aktionen des Spielers. Das Ereignis kommt auch, wenn der Client eine andere Welt geladen hat, in die der Spieler gereist ist. Darauf wartet der Server nicht.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 310 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `timeout` | `bool` | nein | Ob die 60 Ticks ohne diese Meldung des Clients vergangen sind. |

## bundle_select

Ein Spieler hat in einem Bündel im geöffneten Menü oder in seinem Inventar einen anderen Gegenstand ausgewählt. Dieser kommt zuerst heraus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 311 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `info` | `nbt` | nein | Was `menu_info` über das Menü sagt. |
| `slot` | `i32` | nein | Der Slot des Bündels im Menü. |
| `item` | `item` | nein | Das Bündel. |
| `from` | `i32` | nein | Der Platz des vorher ausgewählten Gegenstands, ab 0, oder -1 für keinen. |
| `to` | `i32` | nein | Der Platz des jetzt ausgewählten, ebenso. |

## trade_result

Was ein Händler für die Bezahlung in seinem Menü gibt, wurde neu berechnet, weil sich die Bezahlung oder das gewählte Angebot geändert hat.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 312 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der handelnde Spieler. |
| `info` | `nbt` | nein | Was `menu_info` über das Menü sagt. |
| `index` | `i32` | nein | Der Platz des Angebots, das zur Bezahlung passt, ab 0, oder -1 für keines. |
| `result` | `item` | nein | Was er gibt. Entfällt, wenn die Bezahlung zu nichts passt. Optional. |

## hopper_transfer

Ein Trichter oder eine Trichterlore durchsucht gleich einen Container nach einem Gegenstand zum Verschieben. Das Ereignis kommt vor `item_move`, einmal für alle Slots des Containers.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 313 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Trichter oder der Block, in dem die Lore ist. |
| `from` | `nbt` | nein | Der durchsuchte Container wie bei `item_move`. |
| `to` | `nbt` | nein | Der Container, in den der Gegenstand käme, ebenso. |
| `pushes` | `bool` | nein | Ob der erste Container verschiebt und nicht der zweite. |
| `blocked` | `list:i32` | ja | Die Slots des ersten Containers, aus denen nichts heraus darf. Anfangs leer. |

## hopper_search

Ein Trichter oder eine Trichterlore sucht einen Container, um etwas herauszunehmen oder hineinzulegen. Das Ereignis kommt bei jedem Versuch. Tu hier also nur wenig.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 314 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Trichter oder der Block, in dem die Lore ist. |
| `pushes` | `bool` | nein | Ob er einen Container zum Hineinlegen sucht und nicht einen zum Herausnehmen. |
| `search` | `block_pos` | nein | Wo er sucht. |
| `found` | `nbt` | ja | Der gefundene Container wie bei `item_move` oder ein leeres Compound, wenn es keinen gibt. Trägst du hier einen Block dieser Welt ein, wird stattdessen dieser verwendet. |

## item_cooldown

Gegenstände eines Spielers erhalten gleich eine Abklingzeit. Bei einem Abbruch bleiben sie einsatzbereit.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 315 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `group` | `str` | nein | Die Gruppe von Gegenständen, die abklingt: die in den Gegenständen genannte ID oder die eigene eines Gegenstands. |
| `item` | `str` | nein | Der benutzte Gegenstand. Entfällt, wenn nur eine Gruppe genannt wurde. Optional. |
| `ticks` | `i32` | ja | Für wie viele Ticks. |

## loom_select

Ein Spieler wählt an einem Webstuhl ein Muster. Bei einem Abbruch bleibt das zuvor gewählte.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 316 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `info` | `nbt` | nein | Was `menu_info` über das Menü sagt. |
| `pattern` | `str` | ja | Die ID des Musters. Trägst du hier ein anderes ein, wird dieses gewebt. |

## stonecutter_select

Ein Spieler wählt an einer Steinsäge ein Rezept. Bei einem Abbruch bleibt das zuvor gewählte.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 317 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `info` | `nbt` | nein | Was `menu_info` über das Menü sagt. |
| `recipe` | `str` | ja | Die ID des Rezepts. Trägst du hier ein anderes für dieselbe Zutat ein, wird dieses gewählt. |

## lectern_page

Ein Spieler blättert in einem Buch auf einem Lesepult. Bei einem Abbruch bleibt die Seite.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 318 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Das Lesepult. |
| `item` | `item` | nein | Das Buch. |
| `from` | `i32` | nein | Die aufgeschlagene Seite, ab 0. |
| `to` | `i32` | ja | Die Seite, die danach aufgeschlagen ist. |
| `jump` | `bool` | nein | Ob der Spieler die Seite gewählt und nicht eine vor- oder zurückgeblättert hat. |

## lectern_insert

Ein Spieler legt ein Buch auf ein Lesepult. Bei einem Abbruch bleibt es in der Hand.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 319 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Das Lesepult. |
| `item` | `item` | ja | Das Buch. Trägst du hier ein anderes ein, kommt dieses auf das Lesepult. |

## map_fill

Ein Spieler hat eine leere Karte benutzt, und eine neue wurde für ihn erstellt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 320 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `item` | `item` | nein | Die leere Karte, wie sie war. |
| `map` | `item` | ja | Die neue Karte. Trägst du hier einen anderen Gegenstand ein, erhält der Spieler diesen. |

## item_pick

Ein Spieler wählt einen Block oder eine Entität mit der mittleren Maustaste aus, um den Gegenstand dafür zu erhalten. Bei einem Abbruch bleibt das Inventar unverändert.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 321 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Block. Optional. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. Optional. |
| `item` | `item` | nein | Der Gegenstand, der dafür ausgewählt wird. |
| `data` | `bool` | nein | Ob der Spieler auch den Inhalt des Blocks haben wollte. |
| `to` | `i32` | ja | Der Slot der Schnellzugriffsleiste, in den er kommt, von 0 bis 8. |
| `from` | `i32` | ja | Der Inventarslot, aus dem er kommt, oder -1, wenn der Spieler ihn nicht hat. |

## equipment_swap

Ein Spieler legt an, was er hält, indem er es benutzt. Bei einem Abbruch bleibt es in der Hand.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 322 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `item` | `item` | nein | Was er hält. |
| `slot` | `str` | nein | Wohin es kommt: `head`, `chest`, `legs`, `feet`, `body`, `saddle` oder `offhand`. |
| `worn` | `item` | nein | Was er dort trägt. Optional. |

## recipe_place

Ein Spieler hat im Rezeptbuch ein Rezept angeklickt, das die Zutaten ins Raster legt. Bei einem Abbruch bleibt das Raster.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 323 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `info` | `nbt` | nein | Was `menu_info` über das Menü sagt. |
| `recipe` | `str` | ja | Die ID des Rezepts. Trägst du hier ein anderes ein, wird dieses verwendet. |
| `all` | `bool` | ja | Ob so viele hineinkommen, wie passen, und nicht nur je eine mehr. |

## recipe_book_settings

Ein Spieler hat ein Rezeptbuch geöffnet oder geschlossen oder umgestellt, ob es nur Herstellbares zeigt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 324 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `book` | `str` | nein | Welches: `crafting`, `furnace`, `blast_furnace` oder `smoker`. |
| `open` | `bool` | nein | Ob es geöffnet ist. |
| `filtering` | `bool` | nein | Ob es nur Herstellbares zeigt. |

## compost

Ein Gegenstand kommt gleich aus der Hand eines Spielers oder einem Trichter in einen Komposter. Bei einem Abbruch bleiben Gegenstand und Komposter unverändert. Bei einem Trichter ist kein Abbruch möglich, weil der Gegenstand dann schon aus ihm verschwunden ist. Was ein Bauer hineingibt, löst nichts aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 325 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Komposter. |
| `item` | `item` | nein | Der Gegenstand. |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler, von dem er stammt. Optional. |
| `levels` | `i32` | ja | Wie viele Schichten er hinzufügt. Bei 0 ist der Gegenstand weg, und der Komposter bleibt, wie er ist. |

## dispenser_shear

Ein Werfer schert gleich einen Mob vor sich. Bei einem Abbruch bleiben Mob und Schere unverändert.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 326 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Mob. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Werfer. |
| `item` | `item` | nein | Die Schere. |
| `items` | `list:item` | ja | Was dabei abfällt. |

## entity_coming

Eine Entität kommt gleich in ihre Welt. Ein Abbruch verhindert das, das Entfernen der Entität ebenso. Ein Handler kann sie über ihr Handle wie jede andere Entität lesen und ändern. Niemand sieht sie, bevor alle Handler gelaufen sind. Das Ereignis entfällt für alles, was mit einem Chunk oder Spieler gespeichert oder generiert wurde, aus einer anderen Dimension kommt oder von einem Plugin mitten in dessen eigenem Aufruf gespawnt wird.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 327 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | nein | Warum die Entität spawnt. |
| `why` | `str` | nein | Warum sie spawnt, genauer als `reason`: ein Wort wie `natural`, `spawner`, `trial_spawner`, `spawner_egg`, `breeding`, `raid`, `slime_split`, `reinforcements`, `build_wither`, `lightning`, `command`, `custom` bei einem Plugin oder `default`, wenn nichts davon zutrifft. Weitere können hinzukommen. Hosts ab 1.193 senden es. Optional. |
| `kind` | `str` | nein | Ihr Typ, etwa `minecraft:zombie`. Hosts ab 1.193 senden es. Optional. |
| `world` | [`handle:world`](README.md#handles) | nein | Ihre Welt. Hosts ab 1.193 senden es. Optional. |
| `at` | `vec3` | nein | Wo sie erscheint. Hosts ab 1.193 senden es. Optional. |
| `placer` | [`handle:player`](README.md#handles) | nein | Der Spieler, der sie platziert, bei allem, was aus einem Gegenstand entsteht: ein Gemälde, ein Rahmen, ein Leinenknoten, ein Boot, eine Lore, ein Rüstungsständer, ein Enderkristall oder ein Kissen. Hosts ab 1.193 senden es. Optional. |
| `on` | `block_pos` | nein | Der Block, an dem `placer` sie platziert. Hosts ab 1.193 senden es. Optional. |
| `face` | [`enum:Face`](types.md#face) | nein | Die Seite dieses Blocks. Hosts ab 1.193 senden es. Optional. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Hand, die `placer` benutzt. Hosts ab 1.193 senden es. Optional. |
| `stack` | `item` | nein | Der Gegenstand, den `placer` hält. Hosts ab 1.193 senden es. Optional. |
| `made_of` | [`handle:entity`](README.md#handles) | nein | Die Entität, die sich in sie verwandelt. `why` sagt, wie: `infection`, `cured`, `drowned`, `frozen`, `piglin_zombified`, `lightning`, `metamorphosis` oder `sheared`. Sie ist noch da und bleibt bei einem Abbruch. Hosts ab 1.193 senden es. Optional. |
| `old_goes` | `bool` | ja | Ob `made_of` bei einem Abbruch trotzdem verschwindet, sodass es keine von beiden mehr gibt. Anfangs falsch und nur zusammen mit `made_of` vorhanden. Hosts ab 1.193 senden es. Optional. |
| `dropper` | [`handle:entity`](README.md#handles) | nein | Die Entität, die ihn fallen lässt, bei einem Gegenstand. Hosts ab 1.193 senden es. Optional. |
| `bolt` | [`handle:entity`](README.md#handles) | nein | Der Blitz, durch den sich `made_of` in sie verwandelt. Hosts ab 1.193 senden es. Optional. |
| `spawner` | `block_pos` | nein | Der Spawner oder Prüfungsspawner, aus dem sie kommt, sofern das ein Block ist. Hosts ab 1.193 senden es. Optional. |
| `thrower` | [`handle:player`](README.md#handles) | nein | Der Spieler, der sie wirft, bei allem, was aus einem Gegenstand geworfen wird: ein Schneeball, ein Ei, eine Enderperle, ein Trank, ein Erfahrungsfläschchen, eine Windkugel, ein Dreizack oder eine Feuerwerksrakete. `hand` und `stack` gehören dann diesem Spieler. Hosts ab 1.193 senden es. Optional. |
| `spends` | `bool` | ja | Ob das Werfen einen Gegenstand aus `stack` verbraucht. Hosts ab 1.193 senden es. Optional. |
| `gone` | `nbt` | nein | Was das Ereignis nennt, aber schon verschwunden ist, etwa ein Schneeball nach dem Treffer oder explodiertes TNT. Eine Liste von Compounds mit den Handles `entity` und `world` sowie `body`, den gespeicherten Daten mit `id` und `UUID`. Hosts ab 1.193 senden es. Optional. |

## entity_left

Eine Entität hat ihre Welt verlassen: getötet, entfernt, despawnt, entladen oder in eine andere Welt gewechselt. Das Ereignis kommt am Ende des Ticks.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 328 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. Sie ist verschwunden. Was sie war, sagt nur noch `body`. |
| `reason` | `str` | nein | Der Entfernungsgrund aus Vanilla: `killed`, `discarded`, `unloaded_to_chunk` oder `changed_dimension`. |
| `why` | `str` | nein | Warum sie verschwunden ist, genauer als `reason`: `death`, `despawn`, `drop`, `explode`, `hit`, `merge`, `out_of_world`, `pickup`, `plugin`, `transformation`, `unload`, `world` oder `discard`. Hosts ab 1.193 senden es. Optional. |
| `body` | `nbt` | nein | Was sie war: ihre gespeicherten Daten mit `id` und `UUID`. Hosts ab 1.193 senden es. Optional. |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt, in der sie war. Hosts ab 1.193 senden es. Optional. |
| `at` | `vec3` | nein | Wo sie war. Hosts ab 1.193 senden es. Optional. |

## mob_target

Ein Mob nimmt gleich ein Ziel ins Visier oder lässt von seinem bisherigen ab. Bei einem Abbruch bleibt es beim Alten, und ein Handler kann ihm ein anderes geben. Mobs, die sich nach Erinnerungen richten, etwa Piglins oder Dorfbewohner, werden nicht gemeldet. Das Ereignis kommt auch, bevor ein Mob dem Futter in der Hand eines Spielers folgt, und zwar jedes Mal, wenn er danach sucht, also jeden zweiten Tick oder, wenn er sich nach Erinnerungen richtet, jeden zwanzigsten, und bevor eine Erfahrungskugel zu einem Spieler schwebt und sobald sie ihn verloren hat. Ein Mob mit Erinnerungen, der schon folgt, macht bei einem Abbruch weiter, jeder andere bleibt stehen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 329 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Mob oder die Erfahrungskugel. |
| `target` | [`handle:entity`](README.md#handles) | ja | Das neue Ziel. Entfällt, wenn es kein Ziel gibt. Optional. |
| `was` | [`handle:entity`](README.md#handles) | nein | Das bisherige Ziel, entfällt ohne Ziel. Optional. |
| `why` | `str` | nein | Der Grund: `closest_player`, `closest_entity`, `target_attacked_entity`, `target_attacked_nearby_entity`, `target_attacked_owner`, `owner_attacked_target`, `defend_village`, `collision`, `reinforcement_target` oder bei Futter `tempt`. Lässt der Mob ab, `forgot_target` oder `target_died`. Optional. |

## explosion_blocks

Eine Explosion hat verletzt und weggestoßen, was sie erreicht hat, und zerstört gleich Blöcke. Bei einem Abbruch bleiben die Blöcke, und die Explosion ist weder zu sehen noch zu hören. Um sie ganz zu verhindern, brich `explosion` ab. Das kommt, bevor jemand Schaden nimmt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 330 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `center` | `vec3` | nein | Das Zentrum der Explosion. |
| `power` | `f32` | nein | Die Stärke der Explosion. |
| `blocks` | `list:block_pos` | ja | Die Blöcke, die sie zerstört, ohne Luft. Ein Handler kann welche herausnehmen und andere hinzufügen. |
| `effect` | `str` | nein | Was sie mit ihnen macht: `destroy`, `destroy_with_decay`, wobei ein Teil der Drops verloren geht, oder `trigger`, wie eine Windkugel Türen öffnet. |
| `yield` | `f32` | ja | Welcher Anteil der Block-Drops erhalten bleibt, von 0 für nichts bis 1 für alles. Bei `destroy_with_decay` ist es 1 geteilt durch die Stärke. Endlich und mindestens 0. |
| `source` | `str` | nein | Der Typ der explodierten Entität oder leer für keine. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die explodierte Entität, wenn sie noch in der Welt ist. Optional. |
| `uuid` | `str` | nein | Die UUID der explodierten Entität, verschwunden oder nicht, sofern der Server sie kennt. Optional. |
| `actor` | `nbt` | nein | Wer sie ausgelöst hat, als Compound mit der `uuid` als vier Ints, sofern der Server es weiß. Optional. |
| `gone` | `nbt` | nein | Was das Ereignis nennt, aber schon verschwunden ist, etwa ein Schneeball nach dem Treffer oder explodiertes TNT. Eine Liste von Compounds mit den Handles `entity` und `world` sowie `body`, den gespeicherten Daten mit `id` und `UUID`. Optional. |

## log_lines

Der Server hat etwas ins Log geschrieben: eigene Zeilen, etwa wer beigetreten ist, was im Chat steht und Warnungen, und die Zeilen von Plugins. Benötigt die Berechtigung `server_log`. Das Ereignis kommt, sobald ein Durchlauf der Serverschleife vorbei ist, mit allen Zeilen, die er geschrieben hat, also etwas später als das, wovon sie handeln. Zeilen, die durch dieses Ereignis entstehen, etwa weil ein Handler etwas ins Log schreibt, werden nicht wieder gemeldet. Hört kein Plugin zu, kostet es nichts.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 331 | 1.193 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `lines` | `list:nbt` | nein | Die Zeilen, die älteste zuerst. Jede ist ein Compound mit `level`, der Zahl eines `LogLevel`, `text`, `thread`, dem Namen des Threads, und `time`, in Millisekunden seit 1970. Die Zeile eines Plugins hat auch `plugin`, die ID des Plugins, und `name`, was im Log in Klammern vor dem Text steht. Ein Plugin bekommt auch seine eigenen Zeilen. Jeder Befehl eines Spielers ist eine Zeile wie `Alex issued server command: /home`, die im Log selbst nicht steht. Ein Text mit mehr als 32.000 Byte wird gekürzt. |

## redstone_switch

Redstone schaltet gleich einen Block oder gibt ihm eine andere Signalstärke. Für Staub gibt es stattdessen `redstone_change`. Das Ereignis kommt für Hebel, Knöpfe, Druckplatten, Stolperdrahthaken, Verstärker, Komparatoren, Beobachter, Lampen, Fackeln, Schienen, Befehlsblöcke, Zielblöcke, Tageslichtsensoren, Glocken, Türen, Falltüren, Zauntore, Notenblöcke, Kupferlampen, Regale, Drachenköpfe, Redstone-Truhen, Blitzableiter, Lesepulte und Sculk-Sensoren. Es kommt nicht für Werfer, Spender, Trichter, Kolben, Crafter und Plattenspieler.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 332 | 1.193 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `pos` | `block_pos` | nein | Der Block. |
| `old_power` | `i32` | nein | Die jetzige Signalstärke: 0 oder 15 bei einem Block, der nur an oder aus ist. |
| `new_power` | `i32` | ja | Die Signalstärke, die er bekommen soll, von 0 bis 15. Druckplatten, Zielblöcke, Tageslichtsensoren und Sculk-Sensoren übernehmen, was hier gesetzt wird. Jeder andere Block bleibt, wie er ist, sobald das nicht mehr die vorgesehene Signalstärke ist. Eine Redstone-Truhe gibt an, wie viele sie geöffnet haben, was auch gesetzt wird. |

## block_uncover

Der Pinsel eines Spielers legt gleich den Gegenstand in seltsamem Sand oder seltsamem Kies frei, der danach zu gewöhnlichem Sand oder Kies wird. Für einen Block, in dem nichts ist, kommt es nicht. Wird es abgebrochen, fällt der Gegenstand nicht herunter und ist verloren.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 333 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `pos` | `block_pos` | nein | Der Block. |
| `state` | `u32` | nein | Die Laufzeit-ID des jetzigen Blockzustands. |
| `item` | `item` | ja | Was herunterfällt. Bei einem leeren Stapel fällt nichts. |
| `item_data` | `nbt` | ja | Was ein Plugin der fallenden Gegenstandsentität gegeben hat. Es wird beim Spawnen mit dem Gegenstand zusammengeführt, wie `nbt` bei `item_drop`, und er bekommt die `UUID` daraus. Fehlt, bis ein Plugin es setzt. Optional. |

## mob_pickup

Ein Mob hebt gleich eine Gegenstandsentität auf. Er hat noch, was er vorher hatte, und der Gegenstand liegt noch ganz da. Bei einem Abbruch bleibt der Gegenstand liegen, und der Mob versucht es im nächsten Tick wieder, solange er in Reichweite ist, jedes Mal mit diesem Ereignis. Es kommt nicht, solange die Spielregel `mob_griefing` aus ist, da Mobs dann nichts aufheben.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 334 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `mob` | [`handle:entity`](README.md#handles) | nein | Der Mob. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Gegenstandsentität. |
| `item` | `item` | nein | Ihr Stapel. |
| `remaining` | `i32` | nein | Wie viele davon liegen bleiben. |
| `takes` | `bool` | ja | Ob der Mob ihn von sich aus nimmt. Falsch bei etwas, das er liegen lassen würde, etwa einem schlechteren Schwert als seinem oder dem, was ein Panda nicht frisst. Auch dafür kommt das Ereignis in jedem Tick, und der Mob nimmt den Gegenstand, wenn du es auf wahr setzt. |

## mob_effect_end

Ein Effekt eines Mobs oder Rüstungsständers verschwindet gleich: Er ist abgelaufen, ein Befehl nimmt ihn, oder er geht mit dem Tod. Bei einem Abbruch bleibt er. Ein abgelaufener hat dann keine restlichen Ticks und keine Wirkung, und das Ereignis kommt in jedem weiteren Tick erneut, bis er gehen darf. Beim Tod kommt das Ereignis, wenn der Körper aus der Welt genommen wird, und ein Abbruch bewirkt nichts. Verdeckt ein Effekt einen längeren desselben Typs, weicht er ihm ohne dieses Ereignis.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 335 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Mob oder Rüstungsständer. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nein | Der Effekt. |
| `duration` | `i32` | nein | Die restlichen Ticks, 0 für einen abgelaufenen und -1 für unbegrenzt. |
| `amplifier` | `i32` | nein | Seine Verstärkung, 0 für die erste Stufe. |
| `flags` | `i32` | nein | 1 für Umgebungseffekt, 2 für Partikel, 4 für das Symbol, zusammengezählt. |
| `cause` | `str` | nein | Warum er geht: `expired`, `command` oder `death`. |
| `all` | `bool` | nein | Ob alle Effekte auf einmal gehen, wie beim Tod. |
| `gone` | `nbt` | nein | Was es war, wenn ein Tod es schon aus der Welt genommen hat: eine Liste mit einem Compound, mit `entity`, `world` und `body`, den gespeicherten Daten. Optional. |

## mob_effect_give

Ein Befehl gibt einem Mob oder Rüstungsständer gleich einen Effekt. Bei einem Abbruch bleiben seine Effekte unverändert. Tränke, Wolken und getränkte Pfeile haben stattdessen `effect_apply`.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 336 | 1.193 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Mob oder Rüstungsständer. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nein | Der Effekt. |
| `duration` | `i32` | nein | Seine Ticks, -1 für unbegrenzt. |
| `amplifier` | `i32` | nein | Seine Verstärkung, 0 für die erste Stufe. |
| `flags` | `i32` | nein | 1 für Umgebungseffekt, 2 für Partikel, 4 für das Symbol, zusammengezählt. |
| `cause` | `str` | nein | Wodurch er kommt. Bisher ist das immer `command`. |
| `replaces` | `bool` | nein | Ob er etwas am Vorhandenen ändert. False, wenn der vorhandene Effekt dieses Typs stärker ist oder länger dauert. |
| `current_duration` | `i32` | nein | Die restlichen Ticks des vorhandenen Effekts dieses Typs. Optional. |
| `current_amplifier` | `i32` | nein | Die Verstärkung des vorhandenen Effekts dieses Typs. Optional. |
| `current_flags` | `i32` | nein | Die Flags des vorhandenen Effekts dieses Typs. Optional. |
