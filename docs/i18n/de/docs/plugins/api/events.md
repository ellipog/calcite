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
| 0 | 1.0 | net | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Die Verbindung, über die der Ping einging. |
| `protocol` | `u32` | ja | Die vom Client angegebene Protokollversion. Wenn du sie änderst, legst du damit die Protokollnummer in der Statusantwort fest. |
| `motd` | `text` | ja | Die Nachricht des Tages. |
| `online` | `i32` | ja | Die angezeigte Spielerzahl. |
| `max_players` | `i32` | ja | Die angezeigte maximale Spielerzahl. |
| `version_name` | `str` | ja | Der angezeigte Versionsname. |
| `sample` | `list:str` | ja | Navnene en klient viser under pekeren på spillertallet. De første 100 sendes, på opptil 256 byte hver. |
| `hide_players` | `bool` | ja | Om tallene og navnene skal utelates, slik at klientene viser `???`. |
| `icon` | `str` | ja | Et ikon som vises i stedet for serverens eget: en PNG på 64 × 64 i base64. Det utelates til en behandler gir et. Et tomt viser ingen, og et som ikke er base64 eller er over 64 KiB, endrer ingenting. Optional. |
| `contact` | `str` | ja | Hvordan man når dem som driver serveren, `status-contact-details` i `server.properties`. Tom for ingen, og en på over 1 KiB endrer ingenting. Lagt til i Calcite 1.31. |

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
| `to_player` | `bool` | ja | Sendes aldri. Sett den til true for at meldingen også skal gå til spilleren som kom inn, som ellers ikke får den, som i vanilla. Siden 1.31. Optional. |

## player_quit

Ein Spieler hat den Server verlassen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `message` | `text` | ja | Die Abschiedsnachricht. Lass das Feld weg, um keine Nachricht zu senden. Optional. |
| `kicked` | `bool` | nein | Om spilleren forlater spillet fordi noen kastet ut spilleren. Utelates ellers. Siden 1.31. Optional. |

## player_kick

Ein Spieler soll vom Server geworfen werden. Bei einem Abbruch bleibt er verbunden.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `reason` | `text` | ja | Der Grund, den der Spieler sieht. |
| `by_plugin` | `bool` | nein | Om en plugin ba om det med `player_kick`, og ikke `/kick`. Siden 1.31. |
| `leave_message` | `text` | ja | Det alle andre får beskjed om når spilleren forlater spillet. Mens en plugin som følger Paper kjører, er navnet i den uten noe å klikke på, som der. Utelates det, får ingen beskjed. Siden 1.31. Optional. |
| `cause` | `str` | nein | Hvorfor: `command` for `/kick`, `plugin`, `ban` for `/ban`, `ip_ban` for `/ban-ip`, `whitelist` når de ikke står på en hviteliste som håndheves, `idle` når de ikke har gjort noe på for lenge, eller `flying`, når serveren kaster ut noen som svever for lenge. Alle unntatt de to første kommer bare mens en plugin med `whole_world` er lastet. Siden 1.31. Optional. |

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
| `gateway` | `block_pos` | nein | Ende-porten som sender dem, i verdenen de er i. Sendes av verter fra 1.31. Optional. |
| `yaw` | `f32` | ja | Hvilken vei de kommer til å se, i grader. Med `facing` i `/tp` snur de seg først når de er framme, så da er det veien de ser før det. Sendes av verter fra 1.31. Optional. |
| `pitch` | `f32` | ja | Hvor langt opp eller ned de kommer til å se, i grader. Sendes av verter fra 1.31. Optional. |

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
| `yaw` | `f32` | ja | Hvilken vei de kommer til å se. Siden 1.31. |
| `pitch` | `f32` | ja | Hvor langt opp eller ned. Siden 1.31. |
| `kind` | `str` | nein | Hva de kommer tilbake ved: `bed`, `anchor`, `forced` for et sted en kommando eller en plugin ga dem, eller `world`. Siden 1.31. |
| `missing` | `bool` | nein | Om sengen eller ankeret deres er borte. Siden 1.31. |
| `ends` | `bool` | nein | Om de kommer fra rulleteksten i Enden og ikke fra døden. Siden 1.31. |
| `asked` | `bool` | nein | Om det er en plugin som får spilleren til å gjenoppstå, og ikke klienten. Siden 1.31. |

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
| `rcon` | `bool` | nein | Om den kom over RCON. Utelates ellers. Optional. |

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
| `at` | `vec3` | nein | Hvor på blokken vedkommende klikket, som et sted i verdenen. Siden 1.31. |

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
| `at` | `vec3` | nein | Hvor på entiteten vedkommende klikket, målt fra føttene dens. Siden 1.31. |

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
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden som holder blokken. Siden 1.31. |
| `data` | `nbt` | ja | Det blokkentiteten kommer til å ha, slik gjenstanden gir den det og slik `block_entity_nbt_read` ville vist det. Mangler for en blokk uten en. Det en behandler setter, får den når blokken er plassert. `id`, `x`, `y` og `z` kan ikke endres. Siden 1.31. Optional. |

## item_drop

Ein Spieler lässt einen Gegenstand fallen. Bei einem Abbruch bleibt der Gegenstand an seinem Platz. Im Kreativmodus entsteht beim Fallenlassen ein neuer Gegenstand. Ein Abbruch fügt dem Inventar daher nichts hinzu.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `item` | `item` | ja | Der fallen gelassene Stapel. |
| `uuid` | `str` | nein | UUID-en gjenstandsenheten kommer til å ha. Den er ikke i verdenen ennå. Optional. |
| `entity_id` | `i32` | nein | Nummeret klientene kommer til å kjenne den under. Optional. |
| `nbt` | `nbt` | ja | Det den enheten kommer til å lagre, slik `entity_nbt_read` ville gitt det, men uten stabelen. Endringer flettes inn i den når den kommer til verden. `id`, `UUID` og `Pos` kan ikke endres. Optional. |
| `spawns` | `bool` | ja | Sett til usann for å la stabelen forsvinne: den går ut av inventaret, og ingenting kommer til verden. Avbryting går foran. Optional. |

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

## item_consumed

Ein Spieler hat etwas gegessen oder getrunken. Bei einem Abbruch behält er den Gegenstand und die Wirkung bleibt aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `item` | `item` | ja | Der Gegenstandsstapel. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden den er i. Optional. |
| `replacement` | `item` | ja | Det som er i den hånden etterpå, hvis det skal være noe annet enn vanlig. Optional. |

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
| `menu` | `i64` | nein | Tallet til menyen, slik `menu_info` gir det. Optional. |
| `accepts` | `bool` | nein | Om plassen tar imot det klikket ville lagt der: det på pekeren eller, ved et bytte, det i den andre plassen. Utelates utenfor vinduet. Optional. |
| `gives` | `bool` | nein | Om spilleren kan ta det som ligger i plassen. Optional. |
| `most` | `i32` | nein | Hvor mange av det klikket ville lagt der, plassen har rom til. Optional. |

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
| `info` | `nbt` | nein | Det `menu_info` kommer til å si om menyen, utelatt for en virtuell. Optional. |
| `title` | `text` | ja | Tittelen spilleren ser. Optional. |

## container_close

Ein Spieler hat einen Container geschlossen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `inventory` | [`handle:inventory`](README.md#handles) | nein | Das Inventar des Containers. |
| `info` | `nbt` | nein | Det `menu_info` sa om menyen. Optional. |
| `reason` | `str` | nein | Hvorfor den ble lukket: `player`, `open_new` for en annen meny, `plugin`, `cant_use`, `death`, `teleport`, `disconnect` eller `unknown`. Optional. |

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
| `gone` | `nbt` | nein | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Sendes av verter fra 1.31. Optional. |
| `guards` | `nbt` | nein | Det som beskytter den, hver del en double som mangler når den ikke gjør noe. Det som fortsatt skal trekkes fra `amount`, i denne rekkefølgen: `shield`, delen et hevet skjold tar, `armor` og `toughness`, poengene, `resistance` og `enchantments`, delen hver av dem tar, og `absorption`, poengene. Det som allerede er med i `amount`: `last`, det forrige treff dekker, `cold`, hvor mye mer kulde skader den, og `hat`, delen hjelmen tar. Lagt til i Calcite 1.31. Optional. |
| `final` | `f32` | ja | Sendes aldri. Sett det for å få trukket fra akkurat så mye, uansett beskyttelse, men absorpsjon tar fortsatt sin del først. Et endelig tall på minst 0. Lagt til i Calcite 1.31. Optional. |
| `critical` | `bool` | nein | Om det er et kritisk treff fra en spiller. Lagt til i Calcite 1.31. Optional. |
| `direct` | [`handle:entity`](README.md#handles) | nein | Det som traff, når det ikke er `attacker`, for eksempel pilen. Sendes av verter fra 1.31. Optional. |

## entity_death

Ein Mob ist gestorben.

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
| `revive` | `f32` | ja | Helsen den sitter igjen med hvis døden avbrytes, mer enn 0 og høyst det meste den kan ha. Mangler feltet, får den full helse. Lagt til i Calcite 1.31. Optional. |
| `sound` | `str` | ja | ID-en til lyden den dør med, for eksempel `minecraft:entity.zombie.death`. Mangler feltet, høres ingenting. Lagt til i Calcite 1.31. Optional. |
| `sound_category` | `str` | ja | Hva lyden spilles som, med navnet `/playsound` har for det, for eksempel `hostile`. Lagt til i Calcite 1.31. Optional. |
| `sound_volume` | `f32` | ja | Lydstyrken, 1 er vanlig. Lagt til i Calcite 1.31. Optional. |
| `sound_pitch` | `f32` | ja | Tonehøyden, 1 er vanlig. Lagt til i Calcite 1.31. Optional. |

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
| `face` | [`enum:Face`](types.md#face) | nein | Siden av den blokken. Lagt til i Calcite 1.31. Optional. |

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
| `entity` | [`handle:entity`](README.md#handles) | nein | Entiteten som eksploderte, hvis den fortsatt er i verdenen. Tent TNT og enderkrystaller er borte da. Sendes av verter fra 1.31. Optional. |
| `uuid` | `str` | nein | UUID-en til entiteten som eksploderte, borte eller ikke, når serveren vet den. Sendes av verter fra 1.31. Optional. |
| `fire` | `bool` | ja | Om den etterlater ild der den ødelegger blokker. Sendes av verter fra 1.31. Optional. |
| `gone` | `nbt` | nein | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Sendes av verter fra 1.31. Optional. |

## entity_target

Ein Mob wählt ein neues Ziel. Der Server löst dieses Ereignis bisher nicht aus.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 31 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Der Mob. |
| `target` | [`handle:entity`](README.md#handles) | ja | Das neue Ziel. Entfällt, wenn es kein Ziel gibt. Optional. |
| `was` | [`handle:entity`](README.md#handles) | nein | Målet den har. Utelates hvis den ikke har noe. Sendes av verter fra 1.31. Optional. |
| `why` | `str` | nein | Hvorfor: `closest_player`, `closest_entity`, `target_attacked_entity`, `target_attacked_nearby_entity`, `target_attacked_owner`, `owner_attacked_target`, `defend_village`, `collision` eller `reinforcement_target`, eller `forgot_target` eller `target_died` når den gir opp målet. Sendes av verter fra 1.31. Optional. |

## portal_use

Ein Spieler oder eine andere Entität steht kurz vor dem Durchqueren eines Portals. Der Ausgang wurde noch nicht gebaut.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 32 | 1.0 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Die Entität. |
| `from` | [`handle:world`](README.md#handles) | nein | Die Welt, die sie verlässt. |
| `to` | [`handle:world`](README.md#handles) | ja | Die Zielwelt der Entität. |
| `kind` | `str` | nein | Hva slags: `nether`, `end` eller `gateway`. Sendes av verter fra 1.31. Optional. |
| `at` | `vec3` | ja | Hvor den sender dem, før en utgang er funnet der. Kan endres for en Nether-portal, og når en spiller går gjennom en Ende-portal, som da sender dem til akkurat det stedet. Sendes av verter fra 1.31. Optional. |
| `search_radius` | `i32` | ja | Hvor langt unna den leter etter en portal der, i blokker, høyst 256. Bare for en Nether-portal, siden 1.31. Optional. |
| `creates` | `bool` | ja | Om det bygges en portal når ingen finnes. Uten en går de ingen steder. Bare for en Nether-portal, siden 1.31. Optional. |
| `creation_radius` | `i32` | ja | Hvor langt unna den leter etter plass til å bygge en, høyst 64. Bare for en Nether-portal, siden 1.31. Optional. |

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
| `x` | `i32` | nein | X-en dens, i chunker. Sendes av verter fra 1.31. Optional. |
| `z` | `i32` | nein | Z-en dens, i chunker. Sendes av verter fra 1.31. Optional. |

## chunk_unload

Ein Chunk wird gleich entladen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Die Welt. |
| `chunk` | [`handle:chunk`](README.md#handles) | nein | Der Chunk. |
| `x` | `i32` | nein | X-en dens, i chunker. Sendes av verter fra 1.31. Optional. |
| `z` | `i32` | nein | Z-en dens, i chunker. Sendes av verter fra 1.31. Optional. |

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
| `was_raining` | `bool` | nein | Om det regnet før. Sendes av verter fra 1.31. Optional. |
| `was_thundering` | `bool` | nein | Om det tordnet før. Sendes av verter fra 1.31. Optional. |
| `cause` | `i32` | nein | Hva som endrer det: 0 for været selv, 1 for en natt noen sov gjennom, 2 for en plugin og 3 for en kommando. Sendes av verter fra 1.31. Optional. |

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
| `took` | `i64` | nein | Hvor lenge ticken har vart til nå, i nanosekunder. Lagt til i Calcite 1.31. |
| `left` | `i64` | nein | Hvor lenge det er til neste tick skal starte, i nanosekunder. Under 0 hvis den er forsinket. Lagt til i Calcite 1.31. |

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
| `connection` | [`handle:connection`](README.md#handles) | nein | Tilkoblingen. |
| `address` | `str` | nein | Klientens adresse, eller den videresendte adressen bak en proxy. |
| `transferred` | `bool` | nein | Om klienten kom via en overføring. |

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
| `from` | `i32` | ja | Hvor den delen begynner i `command`, talt i UTF-16-enheter. Den holdes innenfor kommandoen. Lagt til i Calcite 1.31. |
| `length` | `i32` | ja | Hvor lang den delen er, i UTF-16-enheter. Lagt til i Calcite 1.31. |
| `tooltips` | `list:nbt` | ja | Det klienten viser om et forslag under pekeren: en liste med compounds, hver med forslaget som `text` og en tekstkomponent som `tooltip`. Forslag uten slik tekst er ikke med. Lagt til i Calcite 1.31. |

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
| `message` | `text` | ja | Det alle får vite, og som dødsskjermen viser. Mangler feltet, får ingen vite noe, og skjermen gir ingen grunn. Lagt til i Calcite 1.31. Optional. |
| `screen_message` | `text` | ja | Det dødsskjermen viser i stedet for `message`. Lagt til i Calcite 1.31. Optional. |
| `show_messages` | `bool` | ja | Om `message` vises i det hele tatt, slik `showDeathMessages` sier hvis ingen håndterer endrer det. Lagt til i Calcite 1.31. Optional. |
| `keep_inventory` | `bool` | ja | Om spilleren beholder det de bærer, slik `keepInventory` sier hvis ingen håndterer endrer det. `drops` slippes uansett. Lagt til i Calcite 1.31. Optional. |
| `keep_level` | `bool` | ja | Om spilleren beholder erfaringen sin, slik `keepInventory` sier hvis ingen håndterer endrer det. `xp` slippes uansett. Lagt til i Calcite 1.31. Optional. |
| `keep_items` | `list:item` | ja | Items spilleren sitter igjen med når de mister resten. Ta dem ut av `drops`, ellers blir det to av hver. Lagt til i Calcite 1.31. Optional. |
| `respawn_xp` | `i32` | ja | Erfaringspoeng spilleren får når de respawner, med mindre `keep_level` er på. Lagt til i Calcite 1.31. Optional. |
| `respawn_level` | `i32` | ja | Nivået spilleren respawner med, før `respawn_xp` legges til, med mindre `keep_level` er på. Lagt til i Calcite 1.31. Optional. |
| `respawn_total_xp` | `i32` | ja | Den samlede erfaringen spilleren respawner med, før `respawn_xp` legges til, med mindre `keep_level` er på. Lagt til i Calcite 1.31. Optional. |
| `revive` | `f32` | ja | Helsen spilleren sitter igjen med hvis døden avbrytes, mer enn 0 og høyst det meste de kan ha. Mangler feltet, får de full helse. Lagt til i Calcite 1.31. Optional. |
| `sound` | `str` | ja | ID-en til lyden andre hører når spilleren dør, for eksempel `minecraft:entity.player.death`. Mangler feltet, høres ingenting. Lagt til i Calcite 1.31. Optional. |
| `sound_category` | `str` | ja | Hva lyden spilles som, med navnet `/playsound` har for det, for eksempel `player`. Lagt til i Calcite 1.31. Optional. |
| `sound_volume` | `f32` | ja | Lydstyrken, 1 er vanlig. Lagt til i Calcite 1.31. Optional. |
| `sound_pitch` | `f32` | ja | Tonehøyden, 1 er vanlig. Lagt til i Calcite 1.31. Optional. |

## player_swing

Ein Client hat eine Schlagbewegung angefordert. Der Server hat sie noch nicht verarbeitet. Da das Paket keine Hand angibt, verwendet der Server die Haupthand.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 54 | 1.1 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Die Haupthand. |
| `item` | `item` | nein | Der Stapel in der Haupthand. Entfällt bei leerer Hand. Optional. |
| `sneaking` | `bool` | nein | Ob der Spieler aus Sicht des Servers schleicht. |
| `block` | `block_pos` | nein | Blokken spilleren ser på, hvis en er innen rekkevidde og ingen entitet er foran den. Siden 1.31. Optional. |
| `face` | [`enum:Face`](types.md#face) | nein | Siden av den spilleren ser på. Siden 1.31. Optional. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Entiteten vedkommende ser på, hvis en er innen rekkevidde og ingen blokk er foran den. Siden 1.31. Optional. |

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
| `fuel` | `i32` | nein | Hvor mange brygg til brenselet holder til. |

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
| `handled` | `bool` | ja | Setze den Wert auf true, um die normale Verwendung zu ersetzen. Der Gegenstand bleibt erhalten und der Server wendet nur die angeforderte Abklingzeit an. |
| `cooldown_ticks` | `i32` | ja | Ein Wert von 1 bis 72000 legt die Abklingzeit in Ticks für die normale Gruppe des Stapels fest, unabhängig davon, ob das Plugin die Verwendung übernimmt. Sie beginnt mit der Verwendung und ersetzt die eigene Abklingzeit des Gegenstands. Bei 0 startet keine Ersatzabklingzeit. Bei normaler Verwendung gilt dann die eigene Abklingzeit des Gegenstands. |
| `block` | `block_pos` | nein | Blokken innen rekkevidde som vedkommende ser på, bak en eventuell entitet. Siden 1.31. Optional. |
| `face` | [`enum:Face`](types.md#face) | nein | Siden av den som vedkommende ser på. Siden 1.31. Optional. |
| `at` | `vec3` | nein | Hvor på den vedkommende ser, som et sted i verdenen. Siden 1.31. Optional. |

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
| `aimed` | `bool` | nein | Om det er selve slaget, og ikke et sveip som også når entiteten. Et støt med spyd er det for hver entitet det treffer, rett før den skades. Lagt til i Calcite 1.31. Optional. |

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
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen som har regelen for seg selv, en som en plugin har laget. Utelatt for en av serverens regler, som de andre verdenene deler. Sendes av verter fra 1.31. Optional. |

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

## recipe_book_place

Ein Spieler hat im Rezeptbuch ein Rezept gewählt, und der Server verschiebt gleich seine Gegenstände in das offene Handwerksfeld oder den offenen Ofen. Das Ereignis tritt auch auf, wenn Gegenstände fehlen und er nur sehen würde, welche. Bei einem Abbruch wird nichts verschoben. `inventory_click` wird dafür nicht ausgelöst.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 84 | 1.30 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Der Spieler. |
| `inventory` | [`handle:inventory`](README.md#handles) | nein | Das offene Inventar. |
| `recipe` | `str` | nein | Die ID des Rezepts. |
| `all` | `bool` | nein | Gibt an, ob der Spieler mit einem Umschalt-Klick so viele angefordert hat, wie hineinpassen. |

## explosion_blocks

En eksplosjon har skadet og skjøvet det den nådde, og skal til å ødelegge blokker. Avbryter du, blir de stående, og eksplosjonen verken ses eller høres. Vil du stoppe hele, avbryt `explosion`, som kommer før noen blir skadet.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 85 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `center` | `vec3` | nein | Midtpunktet. |
| `power` | `f32` | nein | Styrken. |
| `blocks` | `list:block_pos` | ja | Blokkene den ødelegger, uten luft. En håndterer kan ta noen ut og legge andre til. |
| `effect` | `str` | nein | Hva den gjør med dem: `destroy`, `destroy_with_decay`, der noe av det de slipper går tapt, eller `trigger`, slik en vindladning åpner dører. |
| `yield` | `f32` | ja | Hvor mye av det blokkene slipper som blir igjen, fra 0 for ingenting til 1 for alt. Med `destroy_with_decay` er det 1 delt på styrken. Et endelig tall på minst 0. |
| `source` | `str` | nein | Typen til entiteten som eksploderte, eller tom uten noen. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Entiteten som eksploderte, hvis den fortsatt er i verdenen. Optional. |
| `uuid` | `str` | nein | UUID-en til entiteten som eksploderte, borte eller ikke, når serveren vet den. Optional. |
| `actor` | `nbt` | nein | Den som utløste den, som et compound med `uuid` i fire heltall, når serveren vet det. Optional. |
| `gone` | `nbt` | nein | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Optional. |

## entity_change_block

En entitet som ikke er en spiller, skal til å endre en blokk: en enderman tar eller setter ned en, en fallende blokk lander, en sau gresser, en zombie bryter ned en dør, en mob tråkker ned åkerjord, en ravager eller en wither knuser det som står i veien, eller en båt en vannlilje. Avbryter du, blir blokken som den er. En fallende blokk som nektes, blir borte og slipper ingenting.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 86 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken. |
| `from` | `u32` | nein | Tilstanden den har nå. |
| `state` | `u32` | nein | Tilstanden den får. |

## entity_shoot

En spiller eller en mob skal til å skyte med bue eller armbrøst. Utløses før `entity_coming` for det som skytes. Avbryter du, kommer prosjektilet ikke inn i verdenen. Det som ble spent på, brukes opp likevel. `entity_coming` kommer ikke for et prosjektil som en plugin fjerner her.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 87 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Den som skyter. |
| `projectile` | [`handle:entity`](README.md#handles) | nein | Det som skytes. Det kan leses og endres som enhver annen entitet. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `weapon` | `item` | nein | Buen eller armbrøsten. |
| `ammo` | `item` | nein | Det den skyter med. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden som holder våpenet. |
| `force` | `f32` | nein | Hvor langt buen ble spent, fra 0 til 1, eller en tredel av farten en armbrøst eller en mob skyter med. |

## player_toggle

En spiller skal til å begynne eller slutte å snike, sprinte, fly, glidefly eller svømme, slik klienten eller bevegelsen deres sier. Avbryter du, blir de som de er, og klienten får beskjed.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 88 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `what` | `str` | nein | `sneak`, `sprint`, `fly`, `glide` eller `swim`. |
| `on` | `bool` | nein | Om de begynner. |

## player_food

Maten til en spiller skal til å endre seg fordi de spiser, blir sultne eller har en metningseffekt. Avbryter du, blir mat og metning som de er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 89 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `food` | `i32` | ja | Hvor mye mat de har etterpå. En endret verdi holdes mellom 0 og 20. |
| `item` | `item` | nein | Det de spiser. Optional. |
| `why` | `str` | nein | `eat`, `hunger` eller `effect`. |
| `whole` | `i32` | nein | Det `food` ville vært hvis ingenting holdt det på 20. |

## entity_combust

En mob, en spiller, en gjenstand på bakken eller en erfaringskule har tatt fyr, før det begynner å brenne. Avbryter du, får de tilbake ilden de hadde før, som oftest ingen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 90 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Den som brenner. |
| `seconds` | `f32` | ja | Hvor lenge, før rustningen gjør det kortere. |
| `by` | [`handle:entity`](README.md#handles) | nein | Entiteten som gjorde det, for eksempel en brennende zombie, en pil eller et lyn. Optional. |
| `why` | `str` | nein | `entity`, `fire`, `lava` eller `sun`. |
| `gone` | `nbt` | nein | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Optional. |

## player_fish

En spiller kaster ut en fiskestang eller drar den inn. Avbryter du et kast, kommer kroken ikke inn i verdenen, og avbryter du resten, blir kroken der den er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 91 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `hook` | [`handle:entity`](README.md#handles) | nein | Kroken. |
| `state` | `str` | nein | `fishing` når de kaster, `caught_fish`, `caught_entity`, `in_ground` eller `reel_in`. |
| `caught` | [`handle:entity`](README.md#handles) | nein | Entiteten de drar inn, eller gjenstanden de fikk, som ikke er i verdenen ennå og kan endres. Optional. |
| `xp` | `i32` | ja | Erfaringen en fangst gir. Ikke under 0. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden som holder stangen. |

## entity_shear

En spiller skal til å klippe en mob. Avbryter du, blir moben og saksen som de er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 92 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Moben. |
| `item` | `item` | nein | Saksen. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden som holder den. |
| `items` | `list:item` | ja | Det som klippes av. |

## player_bed

En spiller skal til å legge seg i en seng, prøvde å legge seg i en som ikke kan brukes, eller går ut av en. Avbryter du, blir de stående, og for en seng som ikke kan brukes, uteblir også beskjeden og eksplosjonen. At de går ut, kan ikke avbrytes.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 93 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Sengen. |
| `what` | `str` | nein | `enter` eller `leave`. |
| `result` | `str` | nein | Om de får sove: `ok`, `not_possible_now`, `not_possible_here`, `not_safe`, `too_far_away`, `obstructed` eller `explosion`. |
| `allows` | `bool` | ja | Om de får legge seg. True for `ok` og false for de andre, med mindre en håndterer endrer det. |
| `explodes` | `bool` | ja | Om sengen eksploderer, eller en halmseng går i stykker. Mangler der den ikke ville gjort det. Optional. |
| `message` | `text` | ja | Det de får beskjed om når sengen ikke kan brukes. Optional. |

## player_hide

En plugin skjulte en spiller eller entitet for en spiller, eller viser den for dem igjen. Fortelles på slutten av samme tick. Så lenge en plugin lytter til dette, vises en spiller som blir med, ikke for noen, og ingen for dem, før pluginene har hørt `player_join`. En som skjules der, har derfor aldri vært synlig.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 94 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren den skjules for. |
| `uuid` | `str` | nein | UUID-en til den eller det som skjules, med små bokstaver og bindestreker. |
| `hidden` | `bool` | nein | Om de ikke lenger kan se den. |

## entity_interact

En entitet som ikke er en spiller, skal til å utløse en blokk ved å være på den, i den eller ved den. Avbryter du, blir blokken som den er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 95 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken. |
| `how` | `str` | nein | Hva den gjør: tråkker på en trykkplate (`plate`), trykker inn en treknapp (`button`), drar i en snubletråd (`tripwire`), vipper et dryppblad (`dripleaf`), får malm til å lyse (`ore`), åpner en dør (`door`), tråkker ned åkerjord (`trample`) eller tråkker på et egg (`egg`). |

## entity_mount

En entitet eller en spiller setter seg på en annen entitet, eller går av den. Avbryter du, hindres det hvis `asked` er sant. Ellers skjer det uansett, eller det har allerede skjedd.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 96 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Den som rir. |
| `vehicle` | [`handle:entity`](README.md#handles) | nein | Det den rir på. |
| `on` | `bool` | nein | Om den setter seg på. |
| `asked` | `bool` | nein | Om det kan hindres ved å avbryte. |

## vehicle_damage

En båt eller en gruvevogn skal til å bli skadet av et angrep, et prosjektil eller en eksplosjon. Går den i stykker av det, kommer hendelsen en gang til med `breaks`, og avbryter du den, blir den hel.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 97 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Båten eller gruvevognen. |
| `source` | [`handle:registry_entry`](README.md#handles) | nein | Skadetype. |
| `attacker` | [`handle:entity`](README.md#handles) | nein | Den som gjorde det. Optional. |
| `direct` | [`handle:entity`](README.md#handles) | nein | Det som traff, når det ikke er `attacker`, for eksempel pilen. Optional. |
| `amount` | `f32` | ja | Skaden. Endres den når `breaks` er sant, har det ingen virkning. |
| `breaks` | `bool` | nein | Om den skal til å gå i stykker. |
| `gone` | `nbt` | nein | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Optional. |

## hanging_break

Et maleri, en ramme, en knute på et bånd eller en pute skal til å gå i stykker, eller gjenstanden i en ramme skal til å slås ut. Avbryter du, blir det som det er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 98 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Det som henger der. |
| `cause` | `str` | nein | `physics` når ingenting holder det lenger, `obstruction` når noe er i veien, `entity`, `explosion` eller `default`. |
| `by` | [`handle:entity`](README.md#handles) | nein | Den eller det som ødelegger det. Optional. |
| `direct` | [`handle:entity`](README.md#handles) | nein | Det som traff, når det ikke er `by`, for eksempel pilen. Optional. |
| `source` | [`handle:registry_entry`](README.md#handles) | nein | Skadetypen, når det blir skadet. Optional. |
| `item` | `bool` | nein | Om bare gjenstanden i en ramme slås ut, og rammen blir. |
| `gone` | `nbt` | nein | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Optional. |

## entity_air

Luften til en spiller eller en mob skal til å endre seg: mindre under vann, mer over vann. Avbryter du, blir den som den er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 99 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Spilleren eller moben. |
| `had` | `i32` | nein | Hvor mye den har nå, i ticks. |
| `air` | `i32` | ja | Hvor mye den får. Ved -20 blir den skadet og har 0 igjen. |

## entity_leash

Båndet til en entitet skal til å festes til noe, eller løsner. Gjør en spiller det, hindres det ved å avbryte. Ellers har det allerede skjedd.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 100 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Entiteten i båndet. |
| `holder` | [`handle:entity`](README.md#handles) | nein | Den eller det den festes til, en spiller eller knuten på et gjerde. Utelates når båndet løsner. Optional. |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren som gjør det. Optional. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden de bruker. Optional. |
| `why` | `str` | nein | `tie`, eller når det løsner `player`, `distance` eller `holder_gone`. |

## entity_tame

En spiller har temmet en mob. Avbryter du, er den fortsatt vill, som om det ikke hadde virket.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 101 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Moben. |
| `owner` | [`handle:player`](README.md#handles) | nein | Spilleren. |

## creeper_charge

Et lyn skal til å lade en creeper. Avbryter du, blir den som den er, men den blir fortsatt skadet.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 102 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Creeperen. |
| `bolt` | [`handle:entity`](README.md#handles) | nein | Lynet. Optional. |

## entity_knockback

Et treff eller en eksplosjon skal til å dytte en mob eller en spiller. Avbryter du, blir bevegelsen deres som den er. Utløses ikke av et dytt som ikke endrer noe, for eksempel ett de motstår, og heller ikke for rustningsstativer.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 103 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Den som blir dyttet. |
| `by` | [`handle:entity`](README.md#handles) | nein | Den som forårsaket det: den som slo, eller den som skjøt det som traff. Optional. |
| `direct` | [`handle:entity`](README.md#handles) | nein | Det som traff, når det ikke er `by`, for eksempel pilen. Optional. |
| `source` | [`handle:registry_entry`](README.md#handles) | nein | Skadetypen til treffet det er en del av. Optional. |
| `why` | `str` | nein | `hurt` for dyttet ethvert treff gir, `attack` for det en spurt eller en fortryllelse legger til, `sweep`, `shield`, `projectile` for en pils eget, eller `explosion`. |
| `strength` | `f64` | nein | Hvor kraftig det er, før motstanden deres. |
| `push` | `vec3` | ja | Det som legges til bevegelsen deres, i blokker per tick. |
| `gone` | `nbt` | nein | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Optional. |

## client_payload

En klient i spill sendte en egen datapakke på en kanal plugins har åpnet med `channel_open` eller `channel_open_quietly`. Alle plugins hører det, uansett hvem som åpnet kanalen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 104 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `channel` | `str` | nein | ID-en til kanalen. |
| `payload` | `nbt` | nein | Innholdet, en rekke byte. |

## client_channels

En klient i spill meldte fra om kanaler for egne datapakker den ikke hadde, eller tok noen tilbake.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 105 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `channels` | `list:str` | nein | ID-ene til kanalene, i rekkefølgen klienten nevnte dem. |
| `added` | `bool` | nein | Om den har dem nå. |

## unknown_command

En spiller, konsollen, RCON, en kommandoblokk eller en gruvevogn med en ga en kommando ingen kjenner, eller bare starten på en, og er i ferd med å få vite det. Endres meldingen, får de den i stedet for serverens egen, og utelates den, får de ingenting.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 106 | 1.31 | region, global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren, utelatt for alle andre. Optional. |
| `command` | `str` | nein | Kommandoen uten `/`. |
| `message` | `text` | ja | Det de får vite. Optional. |
| `rcon` | `bool` | nein | Om den kom over RCON. Utelates ellers. Optional. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen til kommandoblokken eller gruvevognen. Utelates for alle andre. Optional. |
| `pos` | `block_pos` | nein | Kommandoblokken. Optional. |
| `minecart` | [`handle:entity`](README.md#handles) | nein | Gruvevognen med en kommandoblokk. Optional. |
| `name` | `str` | nein | Navnet den går under: navnet den har fått, eller `@`. Optional. |

## commands_sent

Klienten til en spiller er i ferd med å få sendt kommandoene den viser og fullfører. Et navn som tas av listen, vises ikke, men virker fortsatt for en spiller som skriver det og har lov. Navn som ikke var der, legges ikke til.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 107 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `commands` | `list:str` | ja | Navnene på kommandoene, uten `/`. |
| `trees` | `list:nbt` | ja | Argumentene klienten viser for kommandoene dine i stedet for dem de ble registrert med: en liste, tom til å begynne med, der du legger til compounds med `commands`, handlene deres, og `nodes`. Uten noder viser klienten ingen av dem. En node med `names` vises som kommandoene med de navnene, uansett hvem de tilhører og om de finnes eller ikke. Serveren leser fortsatt en kommando slik den ble registrert. |

## client_options

En spiller i spillet endret innstillingene i klienten sin.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 108 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `options` | `nbt` | nein | Innstillingene, slik `connection_info` gir dem. |
| `before` | `nbt` | nein | Hva de var. |

## bucket_use

En spiller er i ferd med å fylle en bøtte fra en blokk, eller tømme en.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 109 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken som tømmes, eller der det helles. |
| `clicked` | `block_pos` | nein | Blokken spilleren klikket på. |
| `face` | [`enum:Face`](types.md#face) | nein | Siden spilleren klikket på. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden den er i. |
| `fills` | `bool` | nein | Om den fylles, og ikke tømmes. |
| `item` | `item` | nein | Bøtten. |
| `result` | `item` | ja | Det spilleren får for den. En spiller i kreativ modus beholder den som tømmes. |

## player_hit_block

En spiller klikket på en blokk for å grave den. Skjer én gang per klikk, før blokken får vite om det og før `player_break_check`. Avbrytes den, blir blokken stående. Blokker spilleren ikke kan grave, for eksempel under spawn-beskyttelsen, meldes ikke.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 110 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `pos` | `block_pos` | nein | Blokken. |
| `face` | [`enum:Face`](types.md#face) | nein | Siden spilleren klikket på. |
| `item` | `item` | nein | Itemet i hovedhånden. Utelates hvis hånden er tom. Optional. |
| `instant` | `bool` | ja | Om blokken knuses med en gang, slik gress gjør, og alle blokker i kreativ modus. Sett den til true for å knuse en som ellers ikke ville gjort det. False har ingen virkning. |

## player_dig_abort

En spiller slapp en blokk innen rekkevidde før den ble ødelagt, også en som spilleren ikke fikk grave i.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 111 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `pos` | `block_pos` | nein | Blokken. |
| `item` | `item` | nein | Gjenstanden i hovedhånden, utelatt hvis den er tom. Optional. |

## player_release_item

En spiller slapp en gjenstand vedkommende brukte, som en bue eller et skjold, før den gjør det den gjør da. En gjenstand som brukes opp, som mat, slippes ikke.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 112 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden den er i. |
| `item` | `item` | nein | Gjenstanden. |
| `ticks` | `i32` | nein | Hvor mange ticks den ble brukt. |

## player_step

En spillers skritt er i ferd med å trykke ned en trykkplate, tråkke ned dyrket jord eller knuse et skilpaddeegg. Avbrytes hendelsen, blir blokken som den er, og for en plate spilleren blir stående på, kommer spørsmålet igjen hvert tick. Et skritt på en snubletråd meldes ikke.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 113 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `pos` | `block_pos` | nein | Blokken. |

## restart_handoff

En hot restart er i ferd med å lagre verdenen og overlate spillerne til den nye prosessen. `on_unload` kommer etter at den siste pluginens handler er ferdig. Det en handler endrer, blir lagret og tatt med over. Handlerne kjøres fra den sist lastede pluginen til den første. Mislykkes omstarten, fortsetter denne prosessen, og en plugin som har fått `whole_world`, får `on_reload` med sin egen versjon.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 114 | 1.31 | global | nein | `core` |

## item_despawn

En gjenstand har ligget der i fem minutter og skal til å forsvinne. Avbryter du, blir den liggende like lenge til.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 115 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Gjenstanden. |
| `at` | `vec3` | nein | Der den ligger. |

## potion_splash

En kastet eliksir gikk i stykker, før den gjør noe med noen. Avbryter du, virker verken effektene eller vannet, og en dvelende eliksir etterlater ingen sky. Ild på stedet den traff, er slukket allerede.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 116 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Eliksiren. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen den er i. |
| `at` | `vec3` | nein | Der den er. |
| `hit` | [`handle:entity`](README.md#handles) | nein | Entiteten den traff. Optional. |
| `pos` | `block_pos` | nein | Blokken den traff. Optional. |
| `face` | [`enum:Face`](types.md#face) | nein | Siden av den blokken. Optional. |
| `lingering` | `bool` | nein | Om det er en dvelende eliksir. |
| `targets` | [`list:handle:entity`](README.md#handles) | ja | De som får effektene, hvis den har noen: mober og spillere i nærheten. En håndterer kan legge til andre i samme verden. Tom for en dvelende eliksir. |
| `strengths` | `list:f64` | ja | En liste med desimaltall, ett for hver av `targets`: hvor sterkt den når dem, opptil 1. De med 0 får ingenting. |
| `hurt` | [`list:handle:entity`](README.md#handles) | ja | De som vannet skader. En håndterer kan ta ut noen og legge til andre mober. Optional. |
| `put_out` | [`list:handle:entity`](README.md#handles) | ja | De som brenner og slukkes av vannet. Optional. |
| `refreshed` | [`list:handle:entity`](README.md#handles) | ja | Aksolotlene som får luft av vannet. Optional. |
| `cloud` | [`handle:entity`](README.md#handles) | nein | Skyen en dvelende eliksir etterlater. Den er ikke i verdenen ennå, og en håndterer kan endre den. Optional. |
| `gone` | `nbt` | nein | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Optional. |

## entity_breed

To dyr eller landsbyboere skal til å få en unge. Avbryter du, blir den ikke født. `entity_coming` kommer etterpå. Sendes ikke for dem som legger egg eller gyter: skilpadder, frosker og snusere.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 117 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Ungen. Den er ikke i verdenen ennå, og en håndterer kan endre den. |
| `mother` | [`handle:entity`](README.md#handles) | nein | Den som får den. |
| `father` | [`handle:entity`](README.md#handles) | nein | Den andre. |
| `breeder` | [`handle:player`](README.md#handles) | nein | Spilleren som matet dem. Optional. |
| `xp` | `i32` | ja | Erfaringen det gir, 0 for ingen. |

## player_totem

En spiller er i ferd med å dø hvis ikke en udødelighetstotem redder dem. Sendes enten de holder en eller ikke, men ikke for det en totem aldri redder noen fra, som tomrommet og `/kill`.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 118 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden som holder totemen, utelatt når ingen av dem gjør det. Optional. |
| `saves` | `bool` | ja | Om de overlever, noe som bruker opp totemen. En håndterer kan redde dem uten en også. |

## slime_split

En slim, en magmakube eller en svovelkube døde og skal til å dele seg i mindre. Avbryter du, blir det ingen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 119 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `body` | `nbt` | nein | Hva den var, slik `entity_body` har det, uten alt den hadde på seg eller gjorde. Den er borte allerede. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen den var i. |
| `count` | `i32` | ja | Hvor mange den deler seg i, opptil 1024. |

## stand_swap

En spiller skal til å gi et rustningsstativ noe, ta noe fra det, eller begge deler. Avbryter du, blir begge som de er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 120 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Rustningsstativet. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden de bruker. |
| `slot` | `str` | nein | Hvor på stativet: `mainhand`, `offhand`, `feet`, `legs`, `chest` eller `head`. |
| `held` | `item` | nein | Det de holder. Optional. |
| `has` | `item` | nein | Det stativet har der. Optional. |

## vehicle_move

En båt eller en gruvevogn flyttet eller snudde seg. Utløses én gang når ticken slutter.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 121 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Båten eller gruvevognen. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen den er i. |
| `from` | `vec3` | nein | Hvor den var. |
| `to` | `vec3` | nein | Hvor den er. |
| `from_yaw` | `f32` | nein | Hvor den vendte. |
| `from_pitch` | `f32` | nein | Hvor langt opp eller ned den pekte. |
| `yaw` | `f32` | nein | Hvor den vender. |
| `pitch` | `f32` | nein | Hvor langt opp eller ned den peker. |

## menu_drag

En spiller slapp etter å ha dratt en stabel over plassene i en meny, før den legges i dem. Én plass teller også.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 122 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `menu` | `i64` | nein | Tallet til menyen, slik `menu_info` gir det. |
| `kind` | `i32` | nein | 0 for å fordele den jevnt, 1 for én i hver, 2 for en full stabel i hver i kreativ modus. |
| `slots` | `nbt` | nein | Det hver plass ville hatt, etter nummeret i menyen. |
| `carried` | `item` | nein | Stabelen på pekeren. Optional. |
| `left` | `item` | ja | Det som blir igjen på pekeren, utelatt for ingenting. Optional. |

## creative_slot

En spiller i kreativ modus legger en stabel i inventaret sitt, eller slipper en, fra den kreative menyen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 123 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `slot` | `i32` | nein | Plassen i menyen til inventaret, eller -1 for å slippe den. |
| `item` | `item` | ja | Stabelen, utelatt for å tømme plassen. Optional. |

## inventory_close

En spiller lukket sitt eget inventar, før det som ligger i håndverksrutenettet, legges tilbake.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 124 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |

## swap_hands

En spiller bytter det de holder, med det i den andre hånden.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 125 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `main` | `item` | ja | Det som kommer i hovedhånden, utelatt for ingenting. Optional. |
| `off` | `item` | ja | Det som kommer i den andre hånden, utelatt for ingenting. Optional. |

## item_damage

En gjenstand en spiller bruker eller har på seg, er i ferd med å slites.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 126 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `item` | `item` | nein | Stabelen, før det. |
| `slot` | `i32` | nein | Plassen i inventaret til spilleren, eller -1 for pekeren. |
| `amount` | `i32` | ja | Hvor mye holdbarhet den mister. |
| `asked` | `i32` | nein | Hvor mye den ville mistet uten fortryllelsene sine. |

## item_break

En gjenstand en spiller bruker eller har på seg, er utslitt og i ferd med å gå i stykker.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 127 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `item` | `item` | nein | Stabelen. |
| `slot` | `i32` | nein | Plassen i inventaret til spilleren, eller -1 for pekeren. |

## item_mend

Erfaring er i ferd med å reparere en gjenstand en spiller holder eller har på seg. Avbryting lar gjenstanden være, og spilleren får all erfaringen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 128 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `item` | `item` | nein | Stabelen, før det. |
| `slot` | `i32` | nein | Plassen i inventaret til spilleren. |
| `orb` | [`handle:entity`](README.md#handles) | nein | Erfaringskulen, utelatt for erfaring fra utvinning. Optional. |
| `points` | `i32` | nein | Erfaringen det er. |
| `amount` | `i32` | ja | Hvor mye holdbarhet den får tilbake. |

## menu_result

Det som ligger i et håndverksrutenett, en ambolt, et smibord, en slipestein, et kartografbord, en vevstol eller en steinsag, er endret, eller navnet i en ambolt er det, og resultatet blir funnet på nytt. Når ett klikk lager flere, kommer den før hver av dem. `menu_info` og plassene i menyen viser den slik den er nå.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 129 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `info` | `nbt` | nein | Det `menu_info` sier om menyen. |
| `slot` | `i32` | nein | Plassen til resultatet i menyen. |
| `result` | `item` | ja | Det den lager, utelatt for ingenting. Optional. |
| `recipe` | `str` | nein | ID-en til oppskriften, for et håndverksrutenett eller et smibord som lager noe. Optional. |

## item_move

En trakt, en gruvevogn med trakt, en utmater eller en håndverksmaskin er i ferd med å flytte en gjenstand fra én beholder til en annen. Avbryting lar den ligge, og en trakt venter før den prøver igjen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 130 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `from` | `nbt` | nein | Beholderen den forlater: `pos` for en blokk, den første halvdelen for en stor kiste, eller en `entity`. |
| `to` | `nbt` | nein | Beholderen den går inn i, på samme måte. |
| `item` | `item` | ja | Det som flyttes. Noe annet som settes her, går inn i stedet, og beholderen det ville forlatt, beholder sitt. |
| `pushes` | `bool` | nein | Om det er beholderen den forlater som flytter den, og ikke den den går inn i. |

## hopper_pickup

En trakt eller en gruvevogn med en er i ferd med å ta inn en gjenstand som ligger på den eller over den. Avbryting lar gjenstanden ligge, og trakten spør igjen neste gang den prøver.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 131 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Trakten, eller blokken gruvevognen er i. |
| `minecart` | [`handle:entity`](README.md#handles) | nein | Gruvevognen med en trakt, der det ikke er en blokk. Optional. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Gjenstandsenheten. |
| `item` | `item` | nein | Stabelen dens. |

## furnace_burn

En smelteovn, en masovn eller en røykovn er i ferd med å brenne brensel. Avbryting lar brenselet ligge, og ovnen spør igjen neste tikk.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 132 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Ovnen. |
| `item` | `item` | nein | Brenselet, før den tar ett. |
| `burn_time` | `i32` | ja | Hvor mange tikk det brenner. |
| `consume` | `bool` | ja | Om den tar ett av brenselet. |

## furnace_start

En smelteovn, en masovn eller en røykovn begynner på en gjenstand.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 133 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Ovnen. |
| `item` | `item` | nein | Det den tilbereder. |
| `recipe` | `str` | nein | ID-en til oppskriften. |
| `ticks` | `i32` | ja | Hvor mange tikk det tar. |

## furnace_smelt

En smelteovn, en masovn eller en røykovn er ferdig med en gjenstand. Avbryting lar gjenstanden ligge, og ovnen begynner på den igjen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 134 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Ovnen. |
| `item` | `item` | nein | Det den tilberedte, før den tar ett. |
| `result` | `item` | ja | Det det blir til. Hvis det ikke går sammen med det som alt ligger i ovnen, blir det ingenting. |
| `recipe` | `str` | nein | ID-en til oppskriften. |

## furnace_extract

En spiller tok det en ovn har laget, og får erfaringen for det. Den kommer én gang for hver oppskrift som ble brukt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 135 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Ovnen. |
| `recipe` | `str` | nein | ID-en til oppskriften. |
| `item` | `item` | nein | Det som ble tatt, alt sammen. |
| `amount` | `i32` | nein | Hvor mange som ble tatt. |
| `xp` | `i32` | ja | Erfaringen. |

## brew_fuel

Et bryggestativ er i ferd med å ta brensel. Avbryting lar brenselet ligge, og stativet spør igjen neste tikk.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 136 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Bryggestativet. |
| `item` | `item` | nein | Brenselet, før det tar ett. |
| `power` | `i32` | ja | Hvor mange brygg det holder til. |
| `consume` | `bool` | ja | Om det tar ett av brenselet. |

## enchant_offers

Et fortryllelsesbord er i ferd med å vise en spiller hva det kan gjøre med en gjenstand. Avbryting viser ingen tilbud.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 137 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `info` | `nbt` | nein | Det `menu_info` sier om menyen. |
| `item` | `item` | nein | Gjenstanden på bordet. |
| `offers` | `nbt` | ja | `offers`, en liste med tre sammensetninger med `enchantment`, ID-en, `level` og `cost`, erfaringsnivået som kreves. En tom sammensetning er ikke noe tilbud. |
| `shelves` | `i32` | nein | Hvor mange bokhyller bordet har. |

## enchant_item

En spiller fortryller en gjenstand ved et fortryllelsesbord. Avbryting lar gjenstanden, nivåene og lapis lazulien være.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 138 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `info` | `nbt` | nein | Det `menu_info` sier om menyen. |
| `item` | `item` | nein | Gjenstanden. |
| `cost` | `i32` | ja | Erfaringsnivået som kreves. Færre blir brukt opp. |
| `button` | `i32` | nein | Tilbudet de valgte, 0 til 2. |
| `enchantments` | `nbt` | ja | Nivået til hver fortryllelse den får, etter ID. |
| `hint` | `str` | nein | Fortryllelsen tilbudet viste. Optional. |
| `hint_level` | `i32` | nein | Nivået det viste. Optional. |

## trade_select

En spiller velger et tilbud i menyen til en handelsmann, som flytter betalingen inn fra inventaret. Avbryting lar den ligge.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 139 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `info` | `nbt` | nein | Det `menu_info` sier om menyen. |
| `index` | `i32` | nein | Plassen til tilbudet, fra 0. Det kan være et som ikke finnes. |

## entity_add

En entitet kom inn i verdenen: den spawnet, ble lastet inn med chunken sin eller kom fra en annen verden. Utløses når ticken slutter, for de som fortsatt er der.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 140 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen den er i. |

## merchant_offer

En landsbyboer eller en omreisende handelsmann skal til å få en ting til å handle med. Avbryter du, blir den utelatt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 141 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Landsbyboeren eller handelsmannen. |
| `offer` | `nbt` | ja | Tilbudet slik spillet lagrer det: `buy`, `buyB`, `sell` og resten. |

## xp_bottle

En erfaringsflaske gikk i stykker og skal til å gi erfaringen sin.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 142 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Flasken. |
| `hit` | [`handle:entity`](README.md#handles) | nein | Entiteten den traff. Optional. |
| `pos` | `block_pos` | nein | Blokken den traff. Optional. |
| `face` | [`enum:Face`](types.md#face) | nein | Siden av den blokken. Optional. |
| `xp` | `i32` | ja | Erfaringen, 0 for ingen. |
| `shows` | `bool` | ja | Om spruten synes og høres. |
| `gone` | `nbt` | nein | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Optional. |

## item_merge

En gjenstand som ligger der, skal til å slå seg sammen med en annen av samme slag. Avbryter du, holdes de fra hverandre, og det spørres igjen så lenge de ligger nær hverandre.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 143 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Gjenstanden som går inn i den andre. |
| `target` | [`handle:entity`](README.md#handles) | nein | Den andre gjenstanden. |

## cloud_apply

En sky av effekter, for eksempel fra en dvelende eliksir, skal til å gi dem til de som er i den.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 144 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Skyen. |
| `targets` | [`list:handle:entity`](README.md#handles) | ja | De som får effektene. En håndterer kan ta bort noen og legge til andre i samme verden. Tom når ingen av dem som er i den, får dem. |

## entity_moved

En entitet som ikke er en spiller, skal til å være et annet sted med én gang: med `/teleport`, eller fordi en endermann, en shulker eller et kjæledyr gjør det selv. Utløses ikke for portaler og for det plugins teleporterer.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 145 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen den er i. |
| `from` | `vec3` | nein | Hvor den er. |
| `to_world` | [`handle:world`](README.md#handles) | ja | Verdenen den skal til. |
| `to` | `vec3` | ja | Hvor i den. |

## portal_touch

En spiller eller en annen entitet er i en portal. Utløses når hver tick slutter så lenge de er der, med en av blokkene i den. Avbryter du, teller ikke den tiden med mot å gå gjennom.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 146 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Spilleren eller entiteten. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen den er i. |
| `pos` | `block_pos` | nein | Blokken i portalen. |
| `kind` | `str` | nein | `nether`, `end` eller `gateway`. |

## arrow_pickup

En spiller skal til å plukke opp en pil eller en trefork. Avbryter du, blir den liggende.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 147 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Pilen eller treforken. |
| `item` | `item` | nein | Det de får. |

## player_exhaustion

Noe en spiller gjorde, eller som skjedde med dem, skal til å gjøre dem mer sultne.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 148 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `why` | `str` | nein | `mined`, `hunger`, `hurt`, `attack`, `jump`, `sprint_jump`, `swim`, `under_water`, `on_water`, `sprint`, `sneak`, `walk`, `healing`, `enchantment` eller `unknown`. |
| `amount` | `f32` | ja | Hvor mye. Ved 4 mister de et poeng metthet eller mat. |

## orb_pickup

En spiller skal til å ta en erfaringskule. Avbryter du, blir den der den er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 149 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Kulen. |

## block_ignite

Ild er i ferd med å tennes der det ikke var noen. Det en plugin eller en kommando setter der, utløser den ikke.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 150 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken som endres. |
| `state` | `u32` | ja | ID-en til blokktilstanden den får, under kjøring. |
| `was` | `u32` | nein | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nein | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nein | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nein | Den som står bak, som et compound med `uuid` i fire heltall. Optional. |
| `from` | `block_pos` | nein | Blokken det kommer fra, hvis det er noen. Optional. |

## block_burn

Ild er i ferd med å brenne opp en blokk.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 151 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken som endres. |
| `was` | `u32` | nein | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nein | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nein | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nein | Den som står bak, som et compound med `uuid` i fire heltall. Optional. |
| `from` | `block_pos` | nein | Blokken det kommer fra, hvis det er noen. Optional. |

## block_spread

En blokk er i ferd med å spre seg til et annet sted, slik ild, gress og sopp gjør.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 152 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken som endres. |
| `state` | `u32` | ja | ID-en til blokktilstanden den får, under kjøring. |
| `was` | `u32` | nein | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nein | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nein | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nein | Den som står bak, som et compound med `uuid` i fire heltall. Optional. |
| `from` | `block_pos` | nein | Blokken det kommer fra, hvis det er noen. Optional. |

## block_form

En blokk er i ferd med å dannes: snø og is i kulden, stein der lava og vann møtes, betong, eldre kobber, og det en snøgolem eller frostvandrer etterlater.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 153 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken som endres. |
| `state` | `u32` | ja | ID-en til blokktilstanden den får, under kjøring. |
| `was` | `u32` | nein | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nein | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nein | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nein | Den som står bak, som et compound med `uuid` i fire heltall. Optional. |
| `from` | `block_pos` | nein | Blokken det kommer fra, hvis det er noen. Optional. |

## block_fade

En blokk er i ferd med å smelte, dø, tørke ut eller slukne: is og snø, gress, koraller, åkerjord, løv og ild.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 154 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken som endres. |
| `state` | `u32` | ja | ID-en til blokktilstanden den får, under kjøring. |
| `was` | `u32` | nein | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nein | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nein | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nein | Den som står bak, som et compound med `uuid` i fire heltall. Optional. |
| `from` | `block_pos` | nein | Blokken det kommer fra, hvis det er noen. Optional. |

## block_grow

En plante er i ferd med å vokse et trinn eller en blokk. Trær og annet som vokser mange blokker på én gang, utløser den ikke.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 155 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken som endres. |
| `state` | `u32` | ja | ID-en til blokktilstanden den får, under kjøring. |
| `was` | `u32` | nein | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nein | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nein | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nein | Den som står bak, som et compound med `uuid` i fire heltall. Optional. |
| `from` | `block_pos` | nein | Blokken det kommer fra, hvis det er noen. Optional. |

## fluid_flow

Vann eller lava er i ferd med å flyte fra én blokk til den neste.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 156 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken som endres. |
| `was` | `u32` | nein | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nein | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nein | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nein | Den som står bak, som et compound med `uuid` i fire heltall. Optional. |
| `from` | `block_pos` | nein | Blokken det kommer fra, hvis det er noen. Optional. |

## structure_grow

Noe er i ferd med å vokse mange blokker på én gang: et tre, en kjempesopp, eller det beinmel lager. Ingen av dem er der ennå.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 157 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken som vokser. |
| `feature` | `str` | nein | Featuren det er, for eksempel `minecraft:fancy_oak`, eller tom uten noen. |
| `meal` | `bool` | nein | Om beinmel gjør det. |
| `states` | `nbt` | ja | `blocks`, fire heltall for hver blokk som endres: x, y og z og ID-en til blokktilstanden den får, under kjøring. Det en handler tar ut, blir som det er. |
| `source` | `str` | nein | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nein | Den som står bak, som et compound med `uuid` i fire heltall. Optional. |

## block_dispense

En dispenser eller dropper er i ferd med å gjøre noe med en gjenstand. Avbrytes den, blir gjenstanden liggende. Det en dropper flytter til en beholder, utløser `item_move` i stedet.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 158 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Dispenseren eller dropperen. |
| `item` | `item` | ja | Én av gjenstanden den trakk. En annen som gjør det samme, brukes i stedet, for én av det som ble trukket. En som gjør noe annet, brukes for seg selv: Hendelsen utløses på nytt for den, og ingenting brukes opp. |
| `slot` | `i32` | nein | Plassen den ligger i, 0 til 8. |
| `count` | `i32` | nein | Hvor mange av den det er i plassen. |
| `behavior` | `str` | nein | Hva som gjøres med den, for eksempel `minecraft:shoot_projectile` eller `minecraft:drop_item`. |
| `to` | `block_pos` | nein | Blokken foran den. |
| `dropper` | `bool` | nein | Om det er en dropper. |
| `velocity` | `vec3` | ja | Hvor fort gjenstanden går, bare når den slippes. Optional. |
| `wearer` | `nbt` | nein | Den som ville tatt den på, bare når noen gjør det, som et compound med `uuid` i fire heltall. Optional. |

## sign_change

En spiller er i ferd med å skrive på et skilt. Avbrytes den, blir teksten som den var.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 159 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Skiltet. |
| `front` | `bool` | nein | Om det er forsiden av skiltet. |
| `lines` | `nbt` | ja | `lines`, de fire linjene ovenfra, hver som en tekstkomponent i NBT. |

## portal_create

En portal er i ferd med å dannes: tent i rammen sin, bygd der en annen leder, eller plattformen i End. Den som ville gått gjennom en som ikke blir bygd, blir stående.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 160 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Det laveste hjørnet inni en netherportal, eller midten av plattformen. |
| `reason` | `str` | nein | `fire`, `nether_pair` eller `end_platform`. |
| `states` | `nbt` | ja | `blocks`, fire heltall for hver blokk som endres: x, y og z og ID-en til blokktilstanden den får, under kjøring. Det en handler tar ut, blir som det er. |
| `source` | `str` | nein | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nein | Den som står bak, som et compound med `uuid` i fire heltall. Optional. |

## sponge_absorb

En svamp er i ferd med å suge opp vannet rundt seg. Avbrytes den, blir vannet der, og svampen er tørr.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 161 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Svampen. |
| `states` | `nbt` | ja | `blocks`, fire heltall for hver blokk som endres: x, y og z og ID-en til blokktilstanden den får, under kjøring. Det en handler tar ut, blir som det er. |
| `source` | `str` | nein | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nein | Den som står bak, som et compound med `uuid` i fire heltall. Optional. |

## cauldron_change

En gryte er i ferd med å fylles eller tømmes. Avbrytes den, blir den som den er, og det samme gjør gjenstanden som ble brukt på den.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 162 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Gryta. |
| `was` | `u32` | nein | ID-en til blokktilstanden den har nå, under kjøring. |
| `state` | `u32` | ja | ID-en til blokktilstanden den får, under kjøring. |
| `reason` | `str` | nein | `bucket_fill`, `bucket_empty`, `bottle_fill`, `bottle_empty`, `banner_wash`, `armor_wash`, `shulker_wash`, `extinguish` for den som brant i den, eller `natural_fill`. Det er bøtta eller flasken som fylles eller tømmes, ikke gryta. |
| `source` | `str` | nein | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nein | Den som står bak, som et compound med `uuid` i fire heltall. Optional. |

## tnt_prime

En TNT-blokk er i ferd med å tennes. Avbrytes den, blir blokken stående, eller bare TNT-en utent der blokken uansett er borte.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 163 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | TNT-en. |
| `reason` | `str` | nein | `fire`, `redstone`, `player`, `explosion`, `projectile`, `block_break` eller `dispenser`. |
| `source` | `str` | nein | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nein | Den som står bak, som et compound med `uuid` i fire heltall. Optional. |
| `from` | `block_pos` | nein | Dispenseren som tente den, hvis en gjorde det. Optional. |

## chunk_view

En spiller fikk sendt chunker, eller gikk fra noen som klienten glemmer. Den kommer på slutten av ticken, så det en plugin da sender selv, kommer etter dem.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 164 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen chunkene er i. |
| `sent` | `bool` | nein | Om de ble sendt, og ikke forlatt. |
| `chunks` | `nbt` | nein | `chunks`, to heltall for hver: X-en og Z-en dens, i chunker. |

## game_event

Noe skjedde som sculk-sensorer, wardener og allayer kan høre, for eksempel et skritt eller en blokk som settes ut. Avbrytes det, hører ingen av dem det, og det som skjedde, blir som det er. Det kommer svært ofte, så gjør lite i den.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 165 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken det er i. |
| `at` | `vec3` | nein | Hvor nøyaktig. |
| `event` | `str` | nein | Spillhendelsen, for eksempel `minecraft:step`. |
| `radius` | `i32` | ja | Hvor langt det høres, i blokker. Høyst 128. |
| `actor` | `nbt` | nein | Den som står bak, som et compound med `uuid` i fire heltall. Optional. |

## rule_change

En kommando, en spiller eller en plugin er i ferd med å endre en spillregel. Avbrytes det, blir den som den er. Det plugins endrer, utløses når ticken er over.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 166 | 1.31 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen til den som endrer den. Regelen endres i alle verdener, men `pvp` og `spawn_mobs` bare i den hvis en plugin har laget den. |
| `rule` | `str` | nein | Regelen, for eksempel `keep_inventory`. |
| `was` | `i32` | nein | Hva den er nå. En av/på-regel er 1 eller 0. |
| `value` | `i32` | ja | Hva den skal bli. En verdi regelen ikke kan ha, blir den nærmeste den kan ha. |
| `reason` | `str` | nein | `command`, `screen` for regelskjermen i en klient, eller `plugin`. |
| `actor` | `nbt` | nein | Spilleren eller entiteten som endrer den, som et compound med `uuid` i fire heltall. Optional. |

## time_skip

Klokken til en verden er i ferd med å hoppe, på grunn av en kommando, en plugin eller at alle sov. Avbrytes det, blir klokken som den er. Det plugins endrer, utløses når ticken er over.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 167 | 1.31 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen der spillerne sov eller som en plugin endrer, eller verdenen til den som kjørte kommandoen. |
| `clock` | `str` | nein | Klokken, for eksempel `minecraft:overworld`. |
| `reason` | `str` | nein | `command`, `sleep` eller `plugin`. |
| `time` | `i64` | nein | Tikkene klokken har nå. |
| `amount` | `i64` | ja | Hvor mange tikk den hopper, bakover når det er under 0. |

## chunk_entities

Entitetene i en chunk kom inn i verdenen, eller er i ferd med å lagres og forlate den sammen med chunken. De kan komme noen tikk etter `chunk_load`, og den utløses også for en chunk uten noen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 168 | 1.31 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `x` | `i32` | nein | X-en til chunken, i chunker. |
| `z` | `i32` | nein | Z-en til chunken, i chunker. |
| `loaded` | `bool` | nein | Om de kom, og ikke forsvinner. |
| `entities` | [`list:handle:entity`](README.md#handles) | nein | Entitetene i den. |

## fluid_change

Vann eller lava som ikke får mer tilsig, er i ferd med å synke eller tørke opp. Avbrytes det, blir den så høy som den er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 169 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Væsken. |
| `was` | `u32` | nein | ID-en til blokktilstanden dens, under kjøring. |
| `state` | `u32` | ja | ID-en til blokktilstanden den får, under kjøring. |
| `cause` | `i32` | nein | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nein | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nein | Den som står bak, som et compound med `uuid` i fire heltall. Optional. |

## world_load

En verden ble åpnet mens serveren kjører. Hendelsen utløses når kallet som åpnet den, er over, også for pluginen som gjorde det. Er verdenen lukket igjen innen da, utløses verken denne eller `world_unload`.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 170 | 1.31 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `name` | `str` | nein | ID-en dens. |
| `plugin` | `str` | nein | ID-en til pluginen som åpnet den. |

## world_unload

En verden ble lukket mens serveren kjører, og er borte. Hendelsen utløses når kallet som lukket den, er over, også for pluginen som gjorde det.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 171 | 1.31 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Handlet den hadde. |
| `name` | `str` | nein | ID-en dens. |
| `plugin` | `str` | nein | ID-en til pluginen som lukket den. |

## terrain_wanted

Chunker i verdener som en plugin åpnet med `made`, venter på den. Pluginen henter dem med `terrain_next` og svarer på hver med `terrain_make`. Hendelsen kommer mellom tickene, og midt i en når serveren ikke kommer videre uten chunken. En plugin som lar chunker vente, blir spurt om dem igjen et sekund senere.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 172 | 1.31 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `plugin` | `str` | nein | ID-en til pluginen de venter på. |

## map_ready

Et kart ble laget, eller lest for første gang siden serveren startet. Den kommer på slutten av ticken.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 173 | 1.31 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `map` | `i32` | nein | Kartets nummer. |

## map_wanted

En spiller har et kart som en plugin tegner, i inventaret eller i en ramme i nærheten. Den kommer på slutten av hver tick for hvert av dem, og hver tiende for et i en ramme.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 174 | 1.31 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `map` | `i32` | nein | Kartets nummer. |
| `whole` | `bool` | nein | Om de aldri har fått det. |
| `due` | `bool` | nein | Om det er deres tur til å få det som er på det, hver femte gang. |

## loot_generate

Looten til en kiste, en annen beholder eller et kistekjøretøy er trukket fra loot tablen, fordi noen åpner det eller noe ser i det, og skal legges i. Avbrytes den, er det tomt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 175 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Beholderen, eller blokken et kjøretøy er i. |
| `at` | `vec3` | nein | Stedet looten lages for: midten av beholderen, eller der kjøretøyet er. |
| `table` | `str` | nein | Loot tablen, som `minecraft:chests/simple_dungeon`. |
| `items` | `list:item` | ja | Det som kom ut av den, før det deles opp og spres over plassene. |
| `luck` | `f32` | nein | Hellet den ble trukket med. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Kjøretøyet, der det er et. Optional. |
| `source` | `str` | nein | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nein | Den som står bak, som et compound med `uuid` i fire heltall. Optional. |

## crafter_craft

En crafter er i ferd med å lage noe. Avbrytes den, blir det som er i den, der.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 176 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Crafteren. |
| `recipe` | `str` | nein | Oppskriften. |
| `result` | `item` | ja | Det den lager. |

## block_cook

Mat begynner å steke på et bål eller er ferdig der, eller et bryggestativ begynner å brygge. Avbrytes den, blir mat som er ferdig, liggende på bålet, der det spørres om den igjen neste tick, og for det som begynner, skjer ingenting. Ovner har `furnace_start` og `furnace_smelt`.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 177 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Bålet eller bryggestativet. |
| `what` | `str` | nein | `campfire_start`, `campfire` for mat som er ferdig, eller `brewing_start`. |
| `item` | `item` | nein | Maten, eller ingrediensen i det som brygges. |
| `result` | `item` | ja | Det maten som er ferdig, blir til. Optional. |
| `recipe` | `str` | nein | Oppskriften, eller tom for et bryggestativ. |
| `slot` | `i32` | nein | Plassen på bålet eller i bryggestativet den er i. |
| `ticks` | `i32` | ja | Hvor mange ticks det tar fra nå, for det som begynner. |
| `total` | `i32` | ja | Hvor mange ticks pilen i et bryggestativ regner som det hele. |
| `source` | `str` | nein | Typen til entiteten som la mat på et bål, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nein | Den som la den der, som et compound med `uuid` i fire heltall. Optional. |

## block_destroy

En blokk er i ferd med å ryke uten at noen hakker den ut, for eksempel en fakkel som mister veggen, en plante vannet når, eller en som en kommando ødelegger. Avbrytes den, blir blokken stående.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 178 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken. |
| `was` | `u32` | nein | ID-en til blokktilstanden den har nå, under kjøring. |
| `state` | `u32` | nein | ID-en til blokktilstanden den etterlater seg, under kjøring: luft, eller vannet den sto i. |
| `effect` | `u32` | ja | ID-en til blokktilstanden, under kjøring, som partiklene og lyden er fra. Luft har ingen. |
| `drops` | `bool` | ja | Om den slipper gjenstandene sine. |
| `source` | `str` | nein | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nein | Den som står bak, som et compound med `uuid` i fire heltall. Optional. |

## block_ring

En noteblokk skal til å spille eller en klokke til å ringe, eller en klokke som har ringt, viser raiderne i nærheten. Avbrytes den, er de to første stille.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 179 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken. |
| `what` | `str` | nein | `note`, `bell`, eller `resonate` for raiderne. |
| `instrument` | `str` | ja | Instrumentet til en noteblokk, slik blokktilstanden kaller det, som `harp`. Optional. |
| `note` | `i32` | ja | Noten, fra 0 til 24. Optional. |
| `side` | [`enum:Face`](types.md#face) | nein | Siden en klokke blir truffet på. Optional. |
| `entities` | [`list:handle:entity`](README.md#handles) | ja | Raiderne som skal lyse. Bare de som alt er blant dem, kan bli igjen. Optional. |
| `source` | `str` | nein | Typen til entiteten som ringer en klokke, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nein | Den som ringer den, som et compound med `uuid` i fire heltall. Optional. |

## lectern_take

En spiller er i ferd med å ta boken ut av en lesepult. Avbrytes hendelsen, blir den liggende.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 180 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `pos` | `block_pos` | nein | Lesepulten. |
| `item` | `item` | nein | Boken. |

## book_edit

En spiller har skrevet i en bok eller signert den, og serveren er i ferd med å lagre det. Avbrytes hendelsen, blir boken som den var.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 181 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `slot` | `i32` | nein | Plassen i hurtiglinjen der boken ligger, fra 0, eller 40 for den andre hånden. |
| `before` | `item` | nein | Boken slik den er. |
| `after` | `item` | ja | Boken slik den blir. |
| `signing` | `bool` | nein | Om spilleren signerte den, som gjør den til en skrevet bok. |

## player_game_mode

Spillmodusen til en spiller er i ferd med å endre seg. Avbrytes hendelsen, blir spilleren i den nåværende.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 182 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `from` | [`enum:GameMode`](types.md#gamemode) | nein | Spillmodusen spilleren er i. |
| `to` | [`enum:GameMode`](types.md#gamemode) | nein | Spillmodusen spilleren er i ferd med å få. |
| `cause` | `str` | nein | Hvorfor: `command`, `switcher` for klientens egen meny, `default` for en spillmodus serveren setter alle i, `hardcore` for en død i hardcore, eller `plugin`. |
| `message` | `text` | ja | Det den som ga kommandoen får vite hvis hendelsen avbrytes. Uten den får de ikke vite noe. Optional. |

## player_jump

En spiller hoppet, før `player_move` for den samme bevegelsen. Avbrytes hendelsen, sendes spilleren tilbake og ser samme vei som før.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 183 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `from` | `vec3` | nein | Hvor spilleren var. |
| `to` | `vec3` | nein | Hvor spilleren skal. |
| `from_yaw` | `f32` | nein | Vannrett synsvinkel før. |
| `from_pitch` | `f32` | nein | Loddrett synsvinkel før. |
| `to_yaw` | `f32` | nein | Vannrett synsvinkel etterpå. |
| `to_pitch` | `f32` | nein | Loddrett synsvinkel etterpå. |

## elytra_boost

En spiller som svever, er i ferd med å bruke en fyrverkerirakett for å få mer fart. Avbrytes hendelsen, fortsetter spilleren som før med raketten i hånden.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 184 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `item` | `item` | nein | Stabelen raketten er fra. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden som holder den. |
| `uuid` | `str` | nein | UUID-en raketten får som entitet. Den er ikke i verdenen ennå. |
| `entity_id` | `i32` | nein | Nummeret klientene kommer til å kjenne den under. |
| `nbt` | `nbt` | nein | Det raketten kommer til å lagre. |
| `spends` | `bool` | ja | Om raketten tas fra stabelen. |

## egg_throw

Et egg en spiller kastet, traff noe, enten det klekkes eller ikke.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 185 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Den som kastet det. |
| `uuid` | `str` | nein | UUID-en egget har som entitet. |
| `entity_id` | `i32` | nein | Nummeret klientene kjente det under. |
| `nbt` | `nbt` | nein | Det egget lagrer. |
| `hatches` | `bool` | ja | Om noe klekkes. |
| `count` | `i32` | ja | Hvor mange som klekkes, høyst 127. |

## sign_open

En spiller er i ferd med å redigere et skilt, og klienten med å åpne redigeringen av det. Avbrytes hendelsen, åpnes den ikke.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 186 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `pos` | `block_pos` | nein | Skiltet. |
| `front` | `bool` | nein | Om det er forsiden det skrives på. |
| `cause` | `str` | nein | Hvorfor: `place` for et skilt spilleren nettopp satte ut, `use` for et som ble klikket på, eller `plugin` for et en plugin åpnet. |

## deep_sleep

En spiller har sovet lenge nok til å hjelpe natten med å gå. Avbrytes hendelsen, teller ikke spilleren med før de har stått opp og lagt seg igjen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 187 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |

## flower_pot

En spiller er i ferd med å sette en plante i en blomsterpotte eller ta en ut. Avbrytes hendelsen, blir potten og det spilleren holder, som de er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 188 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `pos` | `block_pos` | nein | Potten. |
| `item` | `item` | nein | Planten. |
| `places` | `bool` | nein | Om den settes i, og ikke tas ut. |

## move_failed

Serveren er i ferd med å avvise en spillers bevegelse og sende spilleren tilbake.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 189 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `from` | `vec3` | nein | Hvor spilleren var. |
| `to` | `vec3` | nein | Hvor spilleren skal. |
| `from_yaw` | `f32` | nein | Vannrett synsvinkel før. |
| `from_pitch` | `f32` | nein | Loddrett synsvinkel før. |
| `to_yaw` | `f32` | nein | Vannrett synsvinkel etterpå. |
| `to_pitch` | `f32` | nein | Loddrett synsvinkel etterpå. |
| `reason` | `str` | nein | Hvorfor: `too_quickly`, `wrongly` når serveren ender et annet sted enn klienten, eller `into_block`. |
| `allowed` | `bool` | ja | Sett den til true for å godta bevegelsen likevel. |
| `logged` | `bool` | ja | Om serveren logger advarselen sin. Den har ingen for `into_block`. |

## player_velocity

Serveren er i ferd med å fortelle spillerens klient hvordan spilleren beveger seg, for eksempel etter et slag, en eksplosjon eller et dytt fra en plugin. Avbrytes hendelsen, får klienten ikke vite det og fortsetter som før. Serveren beholder bevegelsen og spør igjen hver tick med det som er igjen av den, til den ikke avbrytes.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 190 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `velocity` | `vec3` | ja | Bevegelsen, i blokker per tick. |
| `before` | `vec3` | nein | Hva den var før slaget dette gjelder. Utelates for alt annet. Optional. |

## player_riptide

En spiller slipper en trefork med Strømdrag og er i ferd med å bli kastet av gårde. Klienten har allerede begynt på egen hånd, så avbrytes hendelsen, er det bare serveren som lar være.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 191 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `item` | `item` | nein | Treforken. |
| `velocity` | `vec3` | nein | Det som legges til bevegelsen, i blokker per tick. |

## advancement_done

En spiller har fullført en advancement. Så får spilleren belønningene, og deretter får alle beskjed. Advancements som bare gir oppskrifter, kommer også hit.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 192 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `advancement` | `str` | nein | ID-en til advancementen. |
| `message` | `text` | ja | Det alle får beskjed om. Utelates hvis advancementen ikke kunngjøres. Feltet er her også når spillregelen `show_advancement_messages` er av, og da får ingen beskjed. Optional. |

## advancement_criterion

En spiller fikk et av kriteriene i en advancement, eller mistet det igjen. Avbrytes hendelsen, gjøres det om, før advancementen kriteriet ville ha fullført, blir fullført.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 193 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `advancement` | `str` | nein | ID-en til advancementen. |
| `criterion` | `str` | nein | Navnet på kriteriet. |
| `granted` | `bool` | nein | Om spilleren fikk det. Usann når det tas tilbake. |

## block_harvest

En spiller er i ferd med å plukke bærene av en søtbærbusk eller huleranker, som blir stående. Avbrytes hendelsen, blir bærene hengende.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 194 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `pos` | `block_pos` | nein | Busken eller ranken. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden spilleren bruker. |
| `items` | `list:item` | ja | Det som plukkes av. |

## bucket_entity

En spiller er i ferd med å ta en fisk, en aksolotl, et rumpetroll eller en svovelkube opp i en bøtte. Avbrytes hendelsen, blir den der den er, og bøtta er som før.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 195 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Moben. |
| `item` | `item` | nein | Bøtta spilleren holder. |
| `result` | `item` | nein | Bøtta med moben i. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden som holder bøtta. |

## recipe_discover

En spiller er i ferd med å få en oppskrift i oppskriftsboka som de ikke hadde. Avbrytes hendelsen, kommer den ikke inn.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 196 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `recipe` | `str` | nein | ID-en til oppskriften. |
| `notify` | `bool` | ja | Om klienten viser det til spilleren. |

## inventory_slot_change

Det en plass i inventaret til en spiller holder, har endret seg, uansett hva som endret det. Serveren merker det når den oppdaterer klienten til spilleren, så en plass som endres to ganger før det, kommer én gang.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 197 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `slot` | `i32` | nein | Plassen, slik inventarkallene teller dem. |
| `raw_slot` | `i32` | nein | Plassen i menyen spilleren har åpen, eller i menyen til sitt eget inventar. |
| `old` | `item` | nein | Det plassen holdt. Utelates hvis den var tom. Optional. |
| `item` | `item` | nein | Det plassen holder nå. Utelates hvis den er tom. Optional. |
| `triggers` | `bool` | ja | Om advancements som ser på inventaret, får vite om det. |

## container_closing

Menyen en spiller har åpen, er i ferd med å lukkes, med alt fortsatt i plassene og på pekeren. Det en håndterer tar ut av den, får ikke spilleren tilbake.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 200 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `info` | `nbt` | nein | Det `menu_info` sier om menyen. |
| `reason` | `str` | nein | Hvorfor den lukkes, som i `container_close`. |

## player_op_change

Operatørnivået til en pålogget spiller er et annet, uansett hva som endret det. Serveren har glemt det den har fått svar på om tillatelsene til spilleren, og det en handler sier med `player_set_permissions`, gjelder for kommandoene spilleren får tilsendt nå, og for om spilleren får høre om kommandoen som gjorde det. Hvis et kall fra en plugin kjørte kommandoen, kommer dette når kallet er over.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 215 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `old_level` | `i32` | nein | Nivået spilleren hadde, 0 for ingen. |
| `new_level` | `i32` | nein | Nivået spilleren har nå, 0 for ingen. |

## player_arriving

En spiller som er på vei inn, er i ferd med å få sendt sin første liste over kommandoer. Spilleren er pålogget nå, men ingen andre har hørt om det ennå, og `player_join` kommer senere. Det en handler sier med `player_set_permissions`, gjelder for den listen, som sendes én gang. Den utløses også for en spiller som en varm omstart tok med seg.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 216 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |

## entity_act

En mob, en spiller eller en annen entitet skal til å gjøre noe eller har nettopp begynt. `act` sier hva, og guiden om hendelser har en liste med hva de andre feltene betyr for hver av dem. Avbryter du, skjer det ikke.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 220 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen den er i. |
| `act` | `str` | nein | Hva den gjør, for eksempel `fall_in_love` eller `cast_spell`. |
| `other` | [`handle:entity`](README.md#handles) | nein | Den andre entiteten i det, for eksempel spilleren som matet den. Optional. |
| `at` | `vec3` | nein | Hvor, når det har et sted. Optional. |
| `word` | `str` | ja | Et ord som hører til, for eksempel det nye yrket til en bygding. Tomt når det ikke er noe. |
| `amount` | `f64` | ja | Et tall som hører til, for eksempel i hvor mange ticks. 0 når det ikke er noe. |
| `was` | `f64` | nein | Hva tallet var før, når det endrer seg, for eksempel hvor sint en forvarer er. Optional. |
| `data` | `nbt` | ja | Gjenstanden, byttehandelen eller teksten det gjelder, slik den lagres. Optional. |

## entity_go

En mob skal til å bevege seg. `act` sier hvordan: `find_path`, `jump`, eller `wander`, `swim`, `chase` eller `turn` for en slim. Avbryter du, lar den være. Mobber gjør dette hele tiden, så lytt bare der du trenger det.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 221 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Moben. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen den er i. |
| `act` | `str` | nein | Hva den gjør. |
| `other` | [`handle:entity`](README.md#handles) | nein | Hvem den er ute etter, for en vei eller når en slim jager noen. Optional. |
| `at` | `vec3` | nein | Hvor en vei fører. Optional. |
| `amount` | `f64` | ja | Retningen en slim snur seg i, i grader. 0 for de andre. |

## player_statistic

En av statistikkene til en spiller gikk opp i den siste ticken. Tider og avstander, som går opp hele tiden, utløser den ikke. Avbryter du, blir det gjort om.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 222 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `kind` | `str` | nein | Hva slags statistikk, for eksempel `minecraft:mined` eller `minecraft:custom`. |
| `value` | `str` | nein | Hva som telles, for eksempel `minecraft:stone` eller `minecraft:jump`. |
| `was` | `i32` | nein | Hvor mange det var. |
| `now` | `i32` | nein | Hvor mange det er. |

## piglin_barter

En piglin skal til å kaste det den gir i en byttehandel. Avbryter du, gir den ingenting, og gjenstanden den fikk, er borte.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 223 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Piglinen. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen dens. |
| `item` | `item` | nein | Hva den fikk. |
| `items` | `list:item` | ja | Hva den gir for det. |

## player_trade

En spiller skal til å ta det en byttehandel gir, i menyen til en handler. Et skiftklikk utløser den én gang for hver handel. Avbryter du, blir byttehandelen og det de betaler med, som de er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 224 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `merchant` | [`handle:entity`](README.md#handles) | nein | Bygdingen eller vandrehandleren. Mangler for en handler som en plugin har laget. Optional. |
| `offer` | `nbt` | ja | Byttehandelen, slik en bygding lagrer den. Endrer du den, endres det som betales, ikke det som gis. |
| `gives_xp` | `bool` | ja | Om den gir erfaring, også til handleren. |
| `counts` | `bool` | ja | Om byttehandelen regnes som brukt. |

## player_spawn_set

Gjenoppstandelsespunktet til en spiller skal til å settes, av en seng, et livsanker eller `/spawnpoint`. Avbryter du, blir det der det var.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 225 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `why` | `str` | nein | Hva som setter det: `bed`, `anchor` eller `command`. |
| `world` | [`handle:world`](README.md#handles) | ja | Verdenen det er i. |
| `to` | `vec3` | ja | Blokken. |
| `yaw` | `f32` | ja | Yaw-en de gjenoppstår med. |
| `pitch` | `f32` | ja | Pitch-en de gjenoppstår med. |
| `forced` | `bool` | ja | Om de gjenoppstår der uten seng eller livsanker. |
| `tells` | `bool` | ja | Om de får beskjed. |
| `message` | `text` | ja | Hva de får beskjed om. |

## vehicle_meet

En båt eller en gruvevogn kjørte på en entitet eller en blokk i den siste ticken, eller en entitet gikk på den. Den utløses hver tick de er borti hverandre. Avbryter du, dytter ikke de to hverandre i neste tick, og en mob kommer ikke opp i en gruvevogn. Et fartøy slipper ikke gjennom en blokk av det.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 226 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Båten eller gruvevognen. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen dens. |
| `other` | [`handle:entity`](README.md#handles) | nein | Den andre entiteten, som også kan være en spiller. Optional. |
| `pos` | `block_pos` | nein | Blokken, når det er en. Optional. |
| `motion` | `vec3` | nein | Hvordan den beveget seg da den kjørte på blokken. Optional. |
| `boards` | `bool` | nein | Om den andre entiteten ville gått om bord. |

## mob_move

En mob eller et rustningsstativ flyttet eller snudde seg i den siste ticken. Avbryter du, settes den tilbake der den var. Den utløses hver tick for hver mob som beveger seg, så lytt bare der du trenger det.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 227 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Moben eller rustningsstativet. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen dens. |
| `from` | `vec3` | nein | Hvor den var. |
| `to` | `vec3` | ja | Hvor den er nå. |
| `from_yaw` | `f32` | nein | Yaw-en den hadde. |
| `from_pitch` | `f32` | nein | Pitch-en den hadde. |
| `yaw` | `f32` | ja | Yaw-en den har nå. |
| `pitch` | `f32` | ja | Pitch-en den har nå. |

## vehicle_tick

En båt eller en gruvevogn hadde ticken sin, enten den beveget seg eller ikke. Den utløses hver tick for hver eneste en, så lytt bare der du trenger det.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 228 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Båten eller gruvevognen. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen dens. |

## entity_track

En entitet kom så nær at en spiller kan se den, eller forsvant ut av syne for dem. Utløses når ticken er over, og det de får se, vises da. Avbryter du det første, skjules den for dem til de har vært utenfor synsvidde av den. Det andre kan ikke avbrytes. Det utløses også for en som ble skjult slik, og for en som er borte fra verdenen, men ikke når spilleren selv forlater spillet.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 229 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Entiteten, som også kan være en spiller. |
| `on` | `bool` | nein | True når de skal til å se den, false når de ikke gjør det lenger. |
| `gone` | `nbt` | nein | Hva entiteten var, hvis den er borte fra verdenen: en liste med ett compound, med `entity`, `world` og `body`, de lagrede dataene. Optional. |

## equipment_change

Det en mob, et rustningsstativ eller en spiller holder eller har på seg, endret seg i den siste ticken, eller den kom inn i verdenen med noe. Slitasje på en gjenstand er også en endring.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 230 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Hvem det gjelder, som også kan være en spiller. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen dens. |
| `changes` | `nbt` | nein | En liste over det som endret seg. Hver har `slot`, for eksempel `mainhand` eller `chest`, gjenstanden `from` og gjenstanden `to`. En gjenstand mangler der plassen var eller er tom. |

## player_input

En spiller trykket på eller slapp en bevegelsestast. `player_state` gir fortsatt det de trykket på før.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 231 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `input` | `i32` | nein | Hva de trykker på nå, én bit for hver: 1 fram, 2 bak, 4 venstre, 8 høyre, 16 hopp, 32 snik, 64 sprint. |

## player_use_unknown

En spiller klikket på en entitet serveren ikke har, for eksempel en som en plugin bare har sendt i pakker. Virtuelle objekter utløser `virtual_interact` i stedet.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 232 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `entity_id` | `i32` | nein | Nummeret klienten deres kjenner den under. |
| `attack` | `bool` | nein | Om de slo den i stedet for å bruke den. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden de brukte. Mangler for et slag. Optional. |
| `at` | `vec3` | nein | Hvor de klikket, sett fra entiteten. Mangler for et slag. Optional. |

## mob_totem

En mob er i ferd med å dø, med mindre en Totem of Undying redder den. Hendelsen kommer enten den holder en eller ikke, men ikke for det en totem aldri redder fra, som tomrommet og `/kill`.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 233 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Moben. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden som holder totemet. Mangler hvis ingen av dem gjør det. Optional. |
| `saves` | `bool` | ja | Om den overlever, noe som bruker opp totemet. En håndterer kan også redde den uten et totem. |

## object_damage

En entitet som ikke lever, som en gjenstand på bakken, en erfaringskule, en endekrystall, et shulkerprosjektil eller et rustningsstativ, er i ferd med å bli skadet. Båter og gruvevogner utløser `vehicle_damage`, det som henger utløser `hanging_break`, og mober og spillere utløser `entity_damage`. Et rustningsstativ utløser den også for skade som ikke gjør det noe, men ikke for `/kill` eller tomrommet. Avbryter du, blir den ikke skadet.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 234 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Det som blir skadet. |
| `source` | [`handle:registry_entry`](README.md#handles) | nein | Skadetype. |
| `attacker` | [`handle:entity`](README.md#handles) | nein | Den som gjorde det. Optional. |
| `direct` | [`handle:entity`](README.md#handles) | nein | Det som traff, når det ikke er `attacker`, for eksempel pilen. Optional. |
| `amount` | `f32` | ja | Skaden. En endekrystall eller et shulkerprosjektil forsvinner uansett hvor stor den er. For et rustningsstativ er det bare om den er 0 som betyr noe, og da skjer det ingenting med det. |
| `gone` | `nbt` | nein | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Optional. |

## slime_pieces

De mindre som en slim, en magmakube eller en svovelkube deler seg i, er laget og skal til å komme inn i verdenen, etter `slime_split`. Det en håndterer endrer på dem, kommer de med. Avbryter du, blir det ingen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 235 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `body` | `nbt` | nein | Hva den som delte seg var, slik `entity_body` har det, uten alt den hadde på seg eller gjorde. Den er borte allerede. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen den var i. |
| `pieces` | [`list:handle:entity`](README.md#handles) | nein | De mindre. |

## item_spill

En gjenstand er i ferd med å falle fra en spiller som døde, uten at spilleren kaster den: det som var på pekeren eller i et arbeidsrutenett når spilleren tas ut av verdenen, eller en stabel en håndterer la til i `drops` i `player_death`. Avbryter du, får spilleren den tilbake.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 236 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `item` | `item` | ja | Stabelen. |
| `uuid` | `str` | nein | UUID-en gjenstandsenheten kommer til å ha. Den er ikke i verdenen ennå. Optional. |
| `entity_id` | `i32` | nein | Nummeret klientene kommer til å kjenne den under. Optional. |
| `nbt` | `nbt` | ja | Det den enheten kommer til å lagre, slik `item_drop` har det. Optional. |
| `spawns` | `bool` | ja | Sett til usann for å la stabelen forsvinne. Avbryting går foran. Optional. |

## armor_stand_death

Et rustningsstativ er i ferd med å gå i stykker eller bli drept. Det har fortsatt på seg det det bærer. Avbryter du, blir det stående som det var.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 237 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Rustningsstativet. |
| `source` | [`handle:registry_entry`](README.md#handles) | nein | Skadetypen. |
| `attacker` | [`handle:entity`](README.md#handles) | nein | Den som gjorde det. Optional. |
| `direct` | [`handle:entity`](README.md#handles) | nein | Det som traff, når det ikke er `attacker`, for eksempel pilen. Optional. |
| `drops` | `list:item` | ja | Det som faller: selve stativet når en spiller eller en pil knuser det, så det det har på seg. Tomt når det blir drept, eller når en spiller i kreativ modus knuser det. Det loot-tabellen har, faller i tillegg. |
| `xp` | `i32` | ja | Erfaringen det legger igjen, 0 hvis ingen handler setter den. |
| `gone` | `nbt` | nein | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Optional. |

## block_fall

En blokk skal til å falle: sand, grus, en ambolt, stillas, en stalaktitt og lignende. Den fallende blokken det blir, finnes ikke ennå, og `entity_coming` forteller om den. Avbrytes den, blir blokken som den er, til noe ved siden av den endres. `entity_change_block` forteller når den lander.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 238 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken. |
| `state` | `u32` | nein | ID-en til blokktilstanden som faller, under kjøring. |
| `left` | `u32` | nein | ID-en til blokktilstanden den etterlater, under kjøring, luft eller vann. |

## player_respawned

En spiller har respawnet og er der spilleren skal være. I en hardcore-verden settes spilleren i tilskuermodus rett etter.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 239 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |

## player_join_place

Hvor en spiller som er på vei inn, kommer inn i spillet, før chunkene der er lastet. De er ikke pålogget ennå, men håndtaket gir navnet og UUID-en deres så lenge. Den utløses ikke for en spiller som en varm omstart tok med seg.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 240 | 1.31 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Tilkoblingen deres. |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | ja | Verdenen de kommer inn i. |
| `at` | `vec3` | ja | Hvor i den. Et sted utenfor verdenens grenser endrer ingenting. |
| `yaw` | `f32` | ja | Hvilken vei de kommer til å se. |
| `pitch` | `f32` | ja | Hvor langt opp eller ned. |
| `first` | `bool` | nein | Om de ikke har lagrede data her, så det er et sted ved verdenens startpunkt. |

## login_profile

Det er avgjort hvem en klient er, av øktserveren, autentiseringsleverandøren, en proxy eller, i offline-modus, klientens eget navn, og ingenting annet er sjekket. Avbrytes hendelsen, avvises klienten med begrunnelsen. Profilen kan endres, og da går utestengelsene, hvitelisten, plassen, operatørlisten, spillerfilen og `player_login` etter den nye. En klient avvises også hvis en behandler feiler, eller etterlater et navn eller en UUID ingen spiller kan ha. En behandler som må vente på noe, for eksempel en database, setter `hold`: Da venter denne innloggingen, og ingenting annet, til pluginen kaller `connection_go_on`. Så får den samme behandleren hendelsen igjen, med det den etterlot første gang, og de etter den følger på. Den kan holde den på nytt. En innlogging varer i høyst 30 sekunder, og klienten avvises etter det, eller hvis pluginen som holder den, slås av eller lastes på nytt.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 241 | 1.31 | net | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Tilkoblingen. |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. Håndtaket gir navnet og UUID-en de kom med. |
| `address` | `str` | nein | Klientens adresse, eller den videresendte bak en proxy. |
| `transferred` | `bool` | nein | Om den kom ved en overføring. |
| `name` | `str` | ja | Navnet, 1 til 16 skrivbare ASCII-tegn uten mellomrom. Bare en plugin med `auth` kan endre det. |
| `uuid` | `str` | ja | UUID-en som tekst. Bare en plugin med `auth` kan endre den. |
| `properties` | `list:nbt` | ja | Det øktserveren sier om dem, en liste over compounder med `name`, `value` og, hvis den er signert, `signature`. Skinnet er i den som heter `textures`. |
| `reason` | `text` | ja | Hvorfor den avvises, hvis hendelsen avbrytes. |
| `hold` | `bool` | ja | Om denne pluginen holder innloggingen. Hvert kall starter med false. |
| `left` | `bool` | nein | Om klienten forsvant mens en plugin holdt innloggingen. Behandlerne får likevel hendelsen helt til slutt, i opptil et minutt etter at innloggingen begynte, og det de etterlater, fører ikke til noe. |

## sign_written

En klient sendte det spilleren skrev i redigeringen av et skilt. Den utløses før noe er sjekket, så det trenger ikke å være noe skilt der, som når bare klienten ble vist et. Avbrytes hendelsen, skjer det ikke noe mer med teksten, og `sign_change` utløses ikke.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 242 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen spilleren er i. |
| `pos` | `block_pos` | nein | Hvor skiltet er, slik klienten sier det. |
| `front` | `bool` | nein | Om det er forsiden av skiltet. |
| `lines` | `nbt` | nein | `lines`, de fire linjene ovenfra, hver som en tekstkomponent i NBT. |

## player_entering

Konfigurasjonen til en spiller er ferdig, og de er i ferd med å bli med. Hendelsen starter som avbrutt, med serverens begrunnelse, der serveren avviser dem nå: for en utestengelse som er gitt eller en plass som er tatt etter at de logget inn. Avbryter du, avvises de med begrunnelsen. Opphever du avbrytelsen, slipper de forbi kontrollen som avviste dem, og serverens øvrige kontroller gjelder fortsatt. De avvises også hvis en håndterer ikke fikk kjøre. Den utløses ikke for en spiller en varm omstart tok med seg.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 243 | 1.31 | net | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Tilkoblingen. |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `address` | `str` | nein | Klientens adresse, eller den videresendte adressen bak en proxy. |
| `transferred` | `bool` | nein | Om klienten kom via en overføring. |
| `reason` | `text` | ja | Hvorfor de avvises, hvis hendelsen avbrytes. |
| `waived` | `text` | nein | Hvorfor serveren ville ha avvist dem hvis ikke en plugin hadde sluppet dem forbi den kontrollen ved `player_login`. Optional. |

## block_command

En kommandoblokk, eller en gruvevogn med en, er i ferd med å kjøre kommandoen sin. Avbryter du, kjøres den ikke, og den får 0 vellykkede kjøringer. Å endre `command` krever `console`, og gir `missing_capability` uten.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 244 | 1.31 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen den er i. |
| `pos` | `block_pos` | nein | Kommandoblokken. Optional. |
| `minecart` | [`handle:entity`](README.md#handles) | nein | Gruvevognen med en kommandoblokk. Optional. |
| `name` | `str` | nein | Navnet den går under: navnet den har fått, eller `@`. |
| `command` | `str` | ja | Kommandoen slik den er skrevet, med eller uten en `/` først. |

## player_lunge

En spiller er i ferd med å gjøre et utfall med spydet sitt, etter det selve støtet gjorde. Avbryter du, blir de stående der de er, uten slitasjen, utmattelsen og lyden fra utfallet.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 247 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `power` | `i32` | ja | Hvor kraftig det er: nivået på fortryllelsen på spydet. Dyttet og utmattelsen øker med det. Alle tall går an: 0 dytter dem ikke, og et tall under det dytter dem bakover. |

## player_effect_end

En spiller har ikke lenger en effekt. Ved død kommer den når spilleren tas ut av verdenen, før det som ligger i markøren og byggerutenettet faller, og ellers ved neste plugin-barriere. En bonus fra det spilleren har på seg, regnes ikke med.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 260 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nein | Effekten. |
| `duration` | `i32` | nein | Antall tick den hadde igjen, -1 for ubegrenset. |
| `amplifier` | `i32` | nein | Forsterkningen, 0 for første nivå. |
| `flags` | `i32` | nein | 1 for omgivelseseffekt, 2 for partikler og 4 for ikonet, lagt sammen. |
| `cause` | `str` | nein | Hvorfor den er borte: `expired`, `death`, `totem`, `consume`, `command`, `plugin` eller `other`. |
| `all` | `bool` | nein | Om alle effektene forsvant på én gang, som med melk. |

## player_effect_give

Serveren er i ferd med å gi en spiller en effekt: fra en kommando, et beacon, en conduit, en totem eller et vesen. Avbrytes den, blir effektene som de er. Potions, mat, skyer og piler med potion har `effect_apply` i stedet, og det en plugin gir har ingen av dem.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 261 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nein | Effekten. |
| `duration` | `i32` | nein | Antall tick, -1 for ubegrenset. |
| `amplifier` | `i32` | nein | Forsterkningen, 0 for første nivå. |
| `flags` | `i32` | nein | 1 for omgivelseseffekt, 2 for partikler og 4 for ikonet, lagt sammen. |
| `cause` | `str` | nein | Hva som gir den: `command`, `beacon`, `conduit`, `totem`, `attack`, `arrow` (en spektralpil), `axolotl`, `dolphin`, `illusioner`, `nautilus`, `turtle_helmet`, `warden`, `wither_rose` eller `other`. |
| `replaces` | `bool` | nein | Om den endrer det spilleren har. Usann når effekten spilleren har av denne typen er sterkere eller varer lenger. |
| `source` | [`handle:entity`](README.md#handles) | nein | Entiteten den kommer fra, hvis det finnes en. Optional. |
| `current_duration` | `i32` | nein | Gjenværende tick av effekten spilleren har av denne typen. Optional. |
| `current_amplifier` | `i32` | nein | Forsterkningen til effekten spilleren har av denne typen. Optional. |
| `current_flags` | `i32` | nein | Flaggene til effekten spilleren har av denne typen. Optional. |

## player_effect_expire

En spillers effekt har løpt ut og er i ferd med å forsvinne. Avbrytes den, blir effekten værende uten tick igjen og gjør ingenting, og hendelsen kommer igjen på neste tick til den får forsvinne. En effekt som skjuler en lengre av samme type, viker for den uten denne hendelsen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 262 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nein | Effekten. |
| `duration` | `i32` | nein | Antall tick igjen: 0, eller flere når den slutter tidlig, slik absorpsjon gjør når den er brukt opp. |
| `amplifier` | `i32` | nein | Forsterkningen, 0 for første nivå. |
| `flags` | `i32` | nein | 1 for omgivelseseffekt, 2 for partikler og 4 for ikonet, lagt sammen. |

## block_shear

En spiller er i ferd med å bruke saks på en blokk: for å skjære ut et gresskar, ta voksplater fra en bikube eller hindre en plante i å vokse.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 280 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `pos` | `block_pos` | nein | Blokken. |
| `item` | `item` | nein | Saksen. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden som holder den. |
| `items` | `list:item` | ja | Det som faller. |

## structure_locate

Serveren er i ferd med å lete etter den nærmeste strukturen, for en kommando, en delfin eller et enderøye. Avbryting finner ingenting.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 281 | 1.31 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `from` | `block_pos` | nein | Hvor den leter fra. |
| `structures` | `list:str` | ja | Strukturene den leter etter, som en liste av ID-er. |
| `radius` | `i32` | ja | Hvor langt ut den leter, i celler av strukturenes plassering, hver så bred som `spacing`. En kommando går videre forbi den hvis den ikke endres. |
| `found` | `nbt` | ja | Et svar som tas uten å lete: `structure`, og `pos` som tre heltall. Optional. |

## difficulty_change

Vanskelighetsgraden ble endret. Den kommer for hver verden.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 282 | 1.31 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `difficulty` | `i32` | nein | Vanskelighetsgraden: 0 fredelig, 1 lett, 2 normal, 3 vanskelig. |
| `reason` | `str` | nein | `command`, `player` for en operatørs egen meny, eller `plugin`. |
| `actor` | `nbt` | nein | Den som endret den, som et compound med `uuid` i fire heltall. Optional. |

## beacon_change

En spiller er i ferd med å betale et fyrlys for effektene det gir. Avbryting lar fyrlyset og betalingen være som de er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 283 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `pos` | `block_pos` | nein | Fyrlyset. |
| `primary` | `str` | ja | Den første effekten, for eksempel `minecraft:speed`, eller tom for ingen. |
| `secondary` | `str` | ja | Den andre effekten, eller tom for ingen. |
| `consume` | `bool` | ja | Om betalingen brukes opp. |

## raid_change

Et raid er i ferd med å starte eller bli verre, sendte en bølge eller tok slutt. Avbryting gjør bare noe for det første, og spilleren mister raidvarselet.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 284 | 1.31 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `what` | `str` | nein | `trigger` for en spillers raidvarsel, `wave`, `finish` for et som er vunnet eller tapt, eller `stop` for et som er over og forsvinner. |
| `raid` | `nbt` | nein | Raidet, slik `raids` i `world_look` har det. |
| `reason` | `str` | nein | Hvorfor det stopper: `peace`, `timeout`, `finished`, `unspawnable`, `not_in_village` eller `rule` for spillregelen. Tom for de andre. |
| `actor` | `nbt` | nein | Spilleren med varselet, som et compound med `uuid` i fire heltall. Optional. |
| `raiders` | [`list:handle:entity`](README.md#handles) | nein | Raiderne i bølgen. Optional. |
| `leader` | [`handle:entity`](README.md#handles) | nein | Hvem av dem som bærer banneret. Optional. |
| `winners` | `nbt` | nein | Spillerne som vant det, som en liste av UUID-er, hver i fire heltall. Tom for et tapt raid. Optional. |

## border_change

En kommando eller en plugin er i ferd med å endre en verdens grense, eller grensen er ferdig med å vokse eller krympe. Avbryting av de to første lar den være som den er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 285 | 1.31 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `what` | `str` | nein | `size`, `center`, eller `finish` når det er ferdig. |
| `was` | `f64` | nein | Hvor bred den er nå, eller var før den flyttet seg. |
| `size` | `f64` | ja | Hvor bred den blir. Holdes mellom 1 og 59999968. |
| `ticks` | `i64` | ja | Over hvor mange tick, eller 0 med en gang. |
| `from` | `vec3` | nein | Midten nå, med `y` lik 0. |
| `to` | `vec3` | ja | Midten den får. |

## beacon_effect

Et fyrlys er i ferd med å gi en spiller en effekt, slik det gjør hvert fjerde sekund.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 286 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Fyrlyset. |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `effect` | `nbt` | ja | Effekten, slik en entitets lagrede data har den: `id`, `amplifier`, `duration`, `ambient`, `show_particles` og `show_icon`. |
| `primary` | `bool` | nein | Om det er fyrlysets første effekt og ikke den andre. |

## anvil_damage

En ambolt er i ferd med å bli slitt av det en spiller gjorde på den. Avbryting lar den være som den er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 287 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Ambolten. |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `was` | `u32` | nein | Blokktilstands-ID-en under kjøring den har nå. |
| `state` | `u32` | ja | Blokktilstands-ID-en under kjøring den får. Luft der den går i stykker. |

## target_hit

Noe som ble kastet eller skutt traff en blink, som er i ferd med å gi signalet sitt. Avbryting holder den stille.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 288 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blinken. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Det som traff den. |
| `side` | [`enum:Face`](types.md#face) | nein | Siden det traff. |
| `signal` | `i32` | ja | Hvor sterkt signalet er, fra 0 til 15. |

## vault_change

Et hvelv er i ferd med å skifte tilstand eller vise en annen gjenstand. Avbryting lar det være som det er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 289 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Hvelvet. |
| `what` | `str` | nein | `state` eller `display`. |
| `was` | `str` | nein | Tilstanden nå, for eksempel `inactive`. |
| `state` | `str` | nein | Tilstanden det får. |
| `item` | `item` | ja | Gjenstanden det er i ferd med å vise. Optional. |
| `actor` | `nbt` | nein | Spilleren som satte inn nøkkelen sin, som et compound med `uuid` i fire heltall. Optional. |

## block_loot

Byttet som et hvelv eller en prøvelsesspawner gir, er trukket og er i ferd med å komme ut. Avbryting lar ingenting være igjen av det.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 290 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken. |
| `table` | `str` | nein | Byttetabellen, for eksempel `minecraft:chests/trial_chambers/reward`. |
| `items` | `list:item` | ja | Det som kom av den. |
| `actor` | `nbt` | nein | Spilleren som åpnet et hvelv, som et compound med `uuid` i fire heltall. Optional. |

## block_hears

En spillhendelse når en skulksensor, en skulkskriker, en warden eller en allay som ikke er opptatt med en annen. Den kommer før det sjekkes om det er en vegg mellom dem.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 291 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Sensoren eller skrikeren, eller blokken øynene til en warden eller en allay er i. |
| `event` | `str` | nein | Spillhendelsen, for eksempel `minecraft:step`. |
| `hears` | `bool` | ja | Om den hører det. |
| `actor` | `nbt` | nein | Den som lagde det, som et compound med `uuid` i fire heltall. Optional. |

## lock_check

En spiller er i ferd med å åpne en blokk som kan ha lås, for eksempel en kiste, en ovn eller et fyrlys. Den kommer før låsen og gjenstanden de holder blir sett på, én gang for hver halvdel av en stor kiste.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 292 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Beholderen. |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `item` | `item` | ja | Det som prøves som nøkkel, der den har lås. Optional. |
| `result` | `i32` | ja | Om den åpnes: 0 etter låsen og nøkkelen, 1 uansett, 2 ikke i det hele tatt. |
| `message` | `text` | ja | Teksten de får der den forblir lukket, eller ingen. Optional. |
| `sound` | `str` | ja | Lyden de hører da, eller tom for ingen. |

## egg_form

Drageegget er i ferd med å dukke opp, idet den første dragen dør.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 293 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Stedet. |
| `was` | `u32` | nein | Blokktilstands-ID-en under kjøring den har nå. |
| `state` | `u32` | ja | Blokktilstands-ID-en under kjøring den får. |

## block_break_block

Vann som renner inn eller et stempel ødelegger en blokk, og det blokken slipper er i ferd med å komme ut.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 294 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken som ryker. |
| `state` | `u32` | nein | Blokktilstands-ID-en dens under kjøring. |
| `from` | `block_pos` | nein | Vannet eller stempelet som ødelegger den. |
| `items` | `list:item` | ja | Det den slipper. |

## block_act

En blokk gjør noe av seg selv som ingen annen hendelse forteller om. Bare `bloom` kan avbrytes.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 296 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken, eller for `bloom` stedet ladningen starter fra. |
| `what` | `str` | nein | `beacon_on` og `beacon_off` når et fyrlys begynner og slutter å virke, `dispense_fail` for en tom utskyter eller dropper, eller `bloom` for en sculk-katalysator som tar opp en ladning. |
| `effect` | `bool` | ja | Om klikket til `dispense_fail` høres. Optional. |
| `from` | `block_pos` | nein | Katalysatoren til `bloom`. Optional. |
| `charge` | `i32` | ja | Ladningen til `bloom`, høyst 1000. Optional. |

## block_can_build

En spiller prøver å plassere en blokk, og serveren har funnet ut om den får plass. Den utløses før `block_place`, og også når blokken ikke får plass.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 297 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `pos` | `block_pos` | nein | Hvor den skal stå. |
| `state` | `u32` | nein | Blokktilstands-ID-en dens under kjøring. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden som holder blokken. |
| `allowed` | `bool` | ja | Om den kan stå der. |

## block_crack

Sprekkene i en blokk noen hogger på, eller i en dør en zombie ødelegger, endrer seg.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 298 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Blokken. |
| `stage` | `i32` | nein | Hvor langt det er kommet, fra 0 til 10, eller -1 når sprekkene forsvinner. |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren som hogger. Optional. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Vesenet som ødelegger den. Optional. |

## spawn_change

Startpunktet til en verden ble flyttet, eller en plugin satte det der det alt var.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 299 | 1.31 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen det er i nå. |
| `was_world` | [`handle:world`](README.md#handles) | nein | Verdenen det var i. |
| `was` | `block_pos` | nein | Hvor det var. |
| `was_yaw` | `f32` | nein | Hvilken vei det vendte. |
| `was_pitch` | `f32` | nein | Hvor langt opp eller ned det vendte. |

## brew_mix

Spør om en stabel i et bryggestativ, for en blanding `brew_mix_add` fikk med `calcite:asks`. Et svar gjelder den slags stabel i det stativet i ett sekund.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 300 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Bryggestativet. |
| `mix` | `str` | nein | ID-en til blandingen. La blandingene til andre plugins være. |
| `ingredient` | `bool` | nein | Om den er i plassen til ingrediensen, og ikke i en til flasker. |
| `item` | `item` | nein | Stabelen. Den mangler for en plass uten flaske, som en brygging som er ferdig, også fyller hvis blandingen tar den. Optional. |
| `takes` | `bool` | ja | Om blandingen tar den. Til å begynne med er det usant. |

## custom_click

En klient i spill klikket på en tekst eller en knapp i en dialog med et klikk av typen `custom`. Klienten sender ID-en og innholdet selv, så ingen av dem beviser hva spilleren ble vist. Klikk i virtuelle dialoger meldes ikke, og heller ikke dem en klient sender mens den konfigureres, før spilleren kommer inn.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 310 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `id` | `str` | nein | ID-en til klikket. |
| `payload` | `nbt` | nein | Det klikket har med seg, en tag av en hvilken som helst type. Det som er fylt ut i en dialog, kommer som en compound. Optional. |

## whitelist_toggled

Hvitelisten er i ferd med å bli slått på eller av, med `/whitelist`, fra administrasjonsserveren eller av en plugin.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 311 | 1.31 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `on` | `bool` | nein | Om den er på etterpå. |

## whitelist_change

En spiller er i ferd med å bli satt på hvitelisten eller tatt av den, med `/whitelist`, fra administrasjonsserveren eller av en plugin. Avbryter du, blir hvitelisten som den er. Den utløses ikke når filen leses på nytt eller hele listen tømmes.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 312 | 1.31 | global | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `name` | `str` | nein | Navnet deres, tomt hvis det ikke er kjent. |
| `uuid` | `str` | nein | UUID-en deres, med små bokstaver og bindestreker. |
| `add` | `bool` | nein | True hvis de blir satt på den, false hvis de blir tatt av. |

## query

Et program ba om statusen til serveren over GameSpy4-query, som slås på med `enable-query`. Endrer du feltene, endres svaret. En tick utløser høyst 16, og en forespørsel utover det får serverens eget svar. Den fulle statusen beholdes i 5 sekunder, slik Minecraft gjør, og sendes på nytt uten å spørre.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 313 | 1.31 | global | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `address` | `str` | nein | Adressen den kom fra. |
| `full` | `bool` | nein | Om den ba om den fulle statusen. Den enkle har ikke med `game_version`, `server_version`, `players` og `plugins`. |
| `motd` | `str` | ja | Dagens melding. |
| `game_version` | `str` | ja | Minecraft-versjonen. |
| `map` | `str` | ja | Navnet på verdenen. |
| `online` | `i32` | ja | Antall spillere. |
| `max_players` | `i32` | ja | Hvor mange spillere det er plass til. |
| `port` | `i32` | ja | Porten til serveren. |
| `host` | `str` | ja | Adressen til serveren. |
| `server_version` | `str` | ja | Serverprogrammet og versjonen av det. Tom hvis `query-plugins` er av eller det ikke er noen plugins. |
| `players` | `list:str` | ja | Navnene på spillerne. |
| `plugins` | `list:str` | ja | Pluginene, hver med navn, et mellomrom og versjonen. |

## connection_configured

En klient er ferdig med konfigurasjonen, bortsett fra plassen spilleren får i verdenen, som gjøres klar etterpå. En plugin som setter `hold`, holder klienten her til den kaller `connection_go_on`. Holder flere plugins den, går den videre når alle har sluppet den. En plugin som slås av eller lastes på nytt, slipper alle tilkoblingene den holdt. Serveren sender fortsatt keep-alive og kobler fra en klient som ikke svarer. En klient som holdes, er ikke pålogget og regnes ikke med i `max-players`, som sjekkes ved innlogging og igjen når spilleren kommer inn. Holdes en klient i 5 minutter, står det én gang i loggen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 314 | 1.31 | net | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Tilkoblingen, under konfigurasjon. |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren som logger inn. De er ikke pålogget ennå. |
| `hold` | `bool` | ja | Om denne pluginen holder tilkoblingen. Hver plugin får false til å begynne med. |

## configuration_click

En klient under konfigurasjon klikket på en knapp i en dialog med et klikk av typen `custom`. I spill er det `custom_click`. Klienten sender ID-en og innholdet selv, så ingen av dem beviser hva spilleren ble vist.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 315 | 1.31 | net | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Tilkoblingen, under konfigurasjon. |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren som logger inn. De er ikke pålogget ennå. |
| `id` | `str` | nein | ID-en til klikket. |
| `payload` | `nbt` | nein | Det klikket har med seg, en tag av en hvilken som helst type. Det som er fylt ut i en dialog, kommer som en compound. Optional. |

## cookie_answer

En klient svarte på en informasjonskapsel denne pluginen spurte etter med `connection_act`. Ingen andre plugins hører det.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 316 | 1.31 | net | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Tilkoblingen, under konfigurasjon eller i spill. |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren til tilkoblingen. Under konfigurasjon er de ikke pålogget ennå. |
| `key` | `str` | nein | Nøkkelen til informasjonskapselen. |
| `value` | `nbt` | nein | Innholdet i informasjonskapselen, en rekke byte. Mangler hvis klienten ikke har den. Optional. |

## code_of_conduct

En klient under konfigurasjon er i ferd med å få reglene for oppførsel, som spilleren må godta for å komme inn. Den utløses også når serveren ikke har noen, så en håndterer kan gi noen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 317 | 1.31 | net | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nein | Tilkoblingen, under konfigurasjon. |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren som logger inn. De er ikke pålogget ennå. |
| `text` | `str` | ja | Teksten, på språket til klienten hvis serveren har den. Mangler hvis serveren ikke har noen. En tom ber ikke om noe, og en på over 32767 tegn endrer ingenting. Optional. |

## player_loaded

Klienten til en spiller sier at den har lastet inn verdenen rundt spilleren, eller har ikke sagt det innen 60 ticks etter at spilleren kom inn eller gjenoppsto. Fram til da ser serveren bort fra hvordan spilleren beveger seg og hva spilleren gjør.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 318 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `timeout` | `bool` | nein | Om de 60 tickene er gått uten at klienten har sagt det. |

## bundle_select

En spiller gikk til en annen gjenstand i en bunt i menyen som er åpen, eller i inventaret. Den kommer ut først.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 320 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `info` | `nbt` | nein | Det `menu_info` sier om menyen. |
| `slot` | `i32` | nein | Plassen til bunten i menyen. |
| `item` | `item` | nein | Bunten. |
| `from` | `i32` | nein | Plassen til gjenstanden som var valgt før, fra 0, eller -1 for ingen. |
| `to` | `i32` | nein | Plassen til den som er valgt nå, på samme måte. |

## trade_result

Det en handelsmann gir for betalingen i menyen ble funnet på nytt, fordi en betaling eller det valgte tilbudet endret seg.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 321 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren som handler. |
| `info` | `nbt` | nein | Det `menu_info` sier om menyen. |
| `index` | `i32` | nein | Plassen til tilbudet betalingen kjøper, fra 0, eller -1 for ingen. |
| `result` | `item` | nein | Det den gir. Det mangler når betalingen ikke kjøper noe. Optional. |

## hopper_transfer

En trakt eller en gruvevogn med trakt er i ferd med å lete gjennom en beholder etter en gjenstand å flytte. Den kommer før `item_move`, én gang for alle plassene i beholderen.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 322 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Trakten, eller blokken gruvevognen er i. |
| `from` | `nbt` | nein | Beholderen den leter gjennom, som i `item_move`. |
| `to` | `nbt` | nein | Beholderen gjenstanden ville gått inn i, på samme måte. |
| `pushes` | `bool` | nein | Om det er den første beholderen som flytter den, og ikke den andre. |
| `blocked` | `list:i32` | ja | Plassene i den første beholderen som ingenting får forlate. Til å begynne med er den tom. |

## hopper_search

En trakt eller en gruvevogn med trakt ser etter en beholder å ta fra eller legge i. Den kommer ved hvert forsøk, så gjør lite her.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 323 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Trakten, eller blokken gruvevognen er i. |
| `pushes` | `bool` | nein | Om den ser etter en å legge i, og ikke en å ta fra. |
| `search` | `block_pos` | nein | Der den ser. |
| `found` | `nbt` | ja | Beholderen som er der, som i `item_move`, eller en tom compound for ingen. En blokk i denne verdenen som settes her, brukes i stedet. |

## item_cooldown

Gjenstander hos en spiller er i ferd med å kjøles ned. Avbryting lar dem være klare til bruk.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 324 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `group` | `str` | nein | Gruppen av gjenstander som kjøles ned: ID-en gjenstandene oppgir, eller gjenstandens egen. |
| `item` | `str` | nein | Gjenstanden som ble brukt. Den mangler når bare en gruppe ble oppgitt. Optional. |
| `ticks` | `i32` | ja | I hvor mange ticks. |

## loom_select

En spiller velger et mønster i en vevstol. Avbryting lar det som var valgt før, stå.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 325 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `info` | `nbt` | nein | Det `menu_info` sier om menyen. |
| `pattern` | `str` | ja | ID-en til mønsteret. Et annet som settes her, veves i stedet. |

## stonecutter_select

En spiller velger en oppskrift i en steinsag. Avbryting lar den som var valgt før, stå.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 326 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `info` | `nbt` | nein | Det `menu_info` sier om menyen. |
| `recipe` | `str` | ja | ID-en til oppskriften. En annen for den samme gjenstanden som settes her, velges i stedet. |

## lectern_page

En spiller blar i en bok på en lesepult. Avbryting lar siden stå.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 327 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `pos` | `block_pos` | nein | Lesepulten. |
| `item` | `item` | nein | Boken. |
| `from` | `i32` | nein | Siden den er åpen på, fra 0. |
| `to` | `i32` | ja | Siden den blir åpen på. |
| `jump` | `bool` | nein | Om spilleren valgte siden, og ikke bladde til den neste eller den forrige. |

## lectern_insert

En spiller legger en bok på en lesepult. Avbryting lar den bli i hånden.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 328 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `pos` | `block_pos` | nein | Lesepulten. |
| `item` | `item` | ja | Boken. En annen som settes her, legges på lesepulten i stedet. |

## map_fill

En spiller brukte et tomt kart, og et nytt kart ble laget.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 329 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `item` | `item` | nein | Det tomme kartet, slik det var. |
| `map` | `item` | ja | Det nye kartet. En annen gjenstand som settes her, får spilleren i stedet. |

## item_pick

En spiller plukker en blokk eller en enhet med den midterste museknappen, for å få gjenstanden. Avbryting lar inventaret være som det er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 330 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `pos` | `block_pos` | nein | Blokken. Optional. |
| `entity` | [`handle:entity`](README.md#handles) | nein | Enheten. Optional. |
| `item` | `item` | nein | Gjenstanden den plukkes som. |
| `data` | `bool` | nein | Om spilleren også ba om det blokken inneholder. |
| `to` | `i32` | ja | Plassen på hurtiglinjen den havner på, fra 0 til 8. |
| `from` | `i32` | ja | Plassen i inventaret den kommer fra, eller -1 når spilleren ikke har den. |

## equipment_swap

En spiller tar på seg det som er i hånden, ved å bruke det. Avbryting lar det bli i hånden.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 331 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `item` | `item` | nein | Det som er i hånden. |
| `slot` | `str` | nein | Der det havner: `head`, `chest`, `legs`, `feet`, `body`, `saddle` eller `offhand`. |
| `worn` | `item` | nein | Det spilleren har på seg der. Optional. |

## recipe_place

En spiller klikket på en oppskrift i oppskriftsboken, som legger ingrediensene i rutenettet. Avbryting lar rutenettet være som det er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 332 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `info` | `nbt` | nein | Det `menu_info` sier om menyen. |
| `recipe` | `str` | ja | ID-en til oppskriften. En annen som settes her, brukes i stedet. |
| `all` | `bool` | ja | Om så mange som det er plass til, går inn, og ikke én til av hver. |

## recipe_book_settings

En spiller åpnet eller lukket en oppskriftsbok, eller endret om den bare viser det spilleren kan lage.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 333 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren. |
| `book` | `str` | nein | Hvilken: `crafting`, `furnace`, `blast_furnace` eller `smoker`. |
| `open` | `bool` | nein | Om den er åpen. |
| `filtering` | `bool` | nein | Om den bare viser det spilleren kan lage. |

## compost

En gjenstand er i ferd med å havne i en kompostbinge, fra en spiller eller en trakt. Avbryting lar gjenstanden og kompostbingen være som de er. Det som kommer fra en trakt, kan ikke avbrytes, for da har gjenstanden alt forlatt den. Det en bonde legger i, meldes ikke.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 334 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Kompostbingen. |
| `item` | `item` | nein | Gjenstanden. |
| `player` | [`handle:player`](README.md#handles) | nein | Spilleren den er fra. Optional. |
| `levels` | `i32` | ja | Hvor mange lag den legger til. Med 0 forsvinner gjenstanden, og kompostbingen blir som den er. |

## dispenser_shear

En dispenser skal til å klippe en mob foran seg. Avbryter du, blir moben og saksen som de er.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 335 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Moben. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. |
| `pos` | `block_pos` | nein | Dispenseren. |
| `item` | `item` | nein | Saksen. |
| `items` | `list:item` | ja | Det som klippes av. |

## entity_coming

En entitet er i ferd med å komme inn i verdenen sin. Avbryter du, slipper den ikke inn, og det samme skjer om du fjerner den. En håndterer kan lese og endre den gjennom håndtaket som enhver annen entitet, og ingen ser den før alle er ferdige. Utløses ikke for det som er lagret eller generert med en chunk eller en spiller, det som kommer fra en annen dimensjon, eller det en plugin spawner midt i sitt eget kall.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 336 | 1.31 | region | ja | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Entiteten. |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | nein | Hvorfor entiteten spawner. |
| `why` | `str` | nein | Hvorfor den spawner, mer nøyaktig enn `reason`: et ord som `natural`, `spawner`, `trial_spawner`, `spawner_egg`, `breeding`, `raid`, `slime_split`, `reinforcements`, `build_wither`, `lightning`, `command`, `custom` for en plugins, eller `default` når ingen av dem passer. Det kan komme flere. Optional. |
| `kind` | `str` | nein | Typen, for eksempel `minecraft:zombie`. Optional. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen. Optional. |
| `at` | `vec3` | nein | Hvor den kommer. Optional. |
| `placer` | [`handle:player`](README.md#handles) | nein | Spilleren som setter den ned, for det som settes ned fra en gjenstand: et maleri, en ramme, en båt, en gruvevogn, et rustningsstativ, en enderkrystall eller en pute. Optional. |
| `on` | `block_pos` | nein | Blokken `placer` setter den ned på. Optional. |
| `face` | [`enum:Face`](types.md#face) | nein | Siden av den blokken. Optional. |
| `hand` | [`enum:Hand`](types.md#hand) | nein | Hånden `placer` bruker. Optional. |
| `stack` | `item` | nein | Gjenstanden `placer` holder. Optional. |
| `made_of` | [`handle:entity`](README.md#handles) | nein | Entiteten som blir til denne. `why` sier hvordan: `infection`, `cured`, `drowned`, `frozen`, `piglin_zombified`, `lightning`, `metamorphosis` eller `sheared`. Den er der fortsatt, og blir hvis dette avbrytes. Optional. |
| `dropper` | [`handle:entity`](README.md#handles) | nein | Entiteten som slipper den, for en gjenstand. Optional. |
| `bolt` | [`handle:entity`](README.md#handles) | nein | Lynet som gjør `made_of` til denne. Optional. |
| `spawner` | `block_pos` | nein | Spawneren eller prøvespawneren den kommer fra, når det er en blokk. Optional. |
| `thrower` | [`handle:player`](README.md#handles) | nein | Spilleren som kaster den, for det som kastes fra en gjenstand: en snøball, et egg, en enderperle, en eliksir, en erfaringsflaske, en vindladning, en trefork eller en fyrverkerirakett. `hand` og `stack` er da deres. Optional. |
| `spends` | `bool` | ja | Om kastet bruker opp én av `stack`. Optional. |
| `gone` | `nbt` | nein | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Optional. |

## entity_left

En entitet gikk ut av verdenen: drept, forkastet, despawnet, lastet ut eller på vei til en annen verden. Utløses når ticken slutter.

| ID | Seit | Gültigkeitsbereiche | Abbrechbar | Merkmal |
| --- | --- | --- | --- | --- |
| 337 | 1.31 | region | nein | `core` |

| Feld | Typ | Änderbar | Beschreibung |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nein | Entiteten. Den er borte, så bare `body` sier hva den var. |
| `reason` | `str` | nein | Vanillas grunn til fjerning: `killed`, `discarded`, `unloaded_to_chunk` eller `changed_dimension`. |
| `why` | `str` | nein | Hvorfor den ble borte, mer nøyaktig enn `reason`: `death`, `despawn`, `drop`, `explode`, `hit`, `merge`, `out_of_world`, `pickup`, `plugin`, `transformation`, `unload`, `world` eller `discard`. Optional. |
| `body` | `nbt` | nein | Hva den var: de lagrede dataene med `id` og `UUID`. Optional. |
| `world` | [`handle:world`](README.md#handles) | nein | Verdenen den var i. Optional. |
| `at` | `vec3` | nein | Hvor den var. Optional. |
