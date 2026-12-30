---
title: Typen
description: Alle Enums und Datensatzlayouts der Plugin-API mit ihren Werten, Feldern und Größen.
---

# Typen

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

## Enums {#enums}

Enums werden über die ABI als `u32` übertragen. Ein Flag-Enum ist eine Bitmenge seiner Werte.

### LogLevel

Schweregrad eines Logeintrags.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `trace` | 0 | Detailinformationen zur Fehlersuche. |
| `debug` | 1 | Detailinformationen zum Debuggen. |
| `info` | 2 | Normaler Betrieb. |
| `warn` | 3 | Ein Hinweis, den der Operator prüfen sollte. |
| `error` | 4 | Ein Vorgang ist fehlgeschlagen. |

### GameMode

Der Spielmodus eines Spielers.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `survival` | 0 | Überleben. |
| `creative` | 1 | Kreativ. |
| `adventure` | 2 | Abenteuer. |
| `spectator` | 3 | Zuschauer. |

### Registry

Registrys, in denen eine ID mit Namensraum aufgelöst oder registriert wird.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `block` | 0 | Blöcke. |
| `item` | 1 | Gegenstände. |
| `entity_type` | 2 | Entitätstypen. |
| `block_entity_type` | 3 | Blockentitätstypen. |
| `fluid` | 4 | Flüssigkeiten. |
| `biome` | 5 | Biome. |
| `dimension_type` | 6 | Dimensionstypen. |
| `sound_event` | 7 | Soundereignisse. |
| `particle_type` | 8 | Partikeltypen. |
| `mob_effect` | 9 | Statuseffekte. |
| `enchantment` | 10 | Verzauberungen. |
| `data_component_type` | 11 | Datenkomponententypen mit ihren Netzwerk- und NBT-Codecs. |
| `menu` | 12 | Menütypen (Bildschirmtypen). |
| `recipe_type` | 13 | Rezepttypen. |
| `recipe_serializer` | 14 | Serialisierer für Rezepte. |
| `command_argument_type` | 15 | Typen von Befehlsargumenten. |
| `damage_type` | 16 | Schadensarten. |
| `potion` | 17 | Tränke. |
| `attribute` | 18 | Entitätsattribute. |
| `game_event` | 19 | Spielereignisse wie Sculk-Vibrationen. |
| `density_function` | 20 | Dichtefunktionen der Weltgenerierung. |
| `structure` | 21 | Strukturen der Weltgenerierung. |
| `loot_table` | 22 | Beutetabellen. |
| `dimension` | 23 | Dimensionen (Level Stems). |
| `villager_profession` | 24 | Dorfbewohnerberufe. |
| `map_decoration_type` | 25 | Darstellung der Kartenmarkierungen von `live_map_mark`. |

### Heightmap

Höhenkartentypen von Vanilla.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `world_surface_wg` | 0 | Der höchste Block, der während der Weltgenerierung keine Luft ist. |
| `world_surface` | 1 | Der höchste Block, der keine Luft ist. |
| `ocean_floor_wg` | 2 | Der höchste Block, der während der Weltgenerierung Bewegungen blockiert. |
| `ocean_floor` | 3 | Der höchste Block, der Bewegungen blockiert. |
| `motion_blocking` | 4 | Der höchste Block, der Bewegungen blockiert oder eine Flüssigkeit enthält. |
| `motion_blocking_no_leaves` | 5 | Wie `motion_blocking`, jedoch ohne Laub. |

### BlockMirror

Spiegelung einer Blockauswahl vor der Drehung.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `none` | 0 | Auswahl unverändert lassen. |
| `left_right` | 1 | Z-Achse umkehren und so Norden und Süden vertauschen. |
| `front_back` | 2 | X-Achse umkehren und so Osten und Westen vertauschen. |
| `upside_down` | 4 | Y-Achse umkehren und jeden Block umdrehen, der auf dem Kopf stehen kann. |
| `upside_down_left_right` | 5 | Y- und Z-Achse umkehren, wie `upside_down` und `left_right` zusammen. |
| `upside_down_front_back` | 6 | Y- und X-Achse umkehren, wie `upside_down` und `front_back` zusammen. |

### BlockRotation

Die Drehung um die Y-Achse, von oben gesehen.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `none` | 0 | Keine Drehung. |
| `clockwise_90` | 1 | Um 90° im Uhrzeigersinn drehen, von Norden nach Osten. |
| `clockwise_180` | 2 | Um 180° drehen. |
| `counterclockwise_90` | 3 | Um 90° gegen den Uhrzeigersinn drehen, von Norden nach Westen. |

### BlockUpdate

Die Flags der Vanilla-Methode `setBlock` bestimmen, wie eine Blockänderung angewendet wird. Üblich ist die Kombination aus `neighbors` und `clients`. Eine Bitmenge.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `neighbors` | 1 | Benachbarte Blöcke aktualisieren. |
| `clients` | 2 | Änderung an die Clients senden. |
| `invisible` | 4 | Auf den Clients nicht neu rendern. |
| `immediate` | 8 | Auf den Clients sofort neu rendern. |
| `known_shape` | 16 | Formänderungen benachbarter Blöcke überspringen. |
| `suppress_drops` | 32 | Beim Ersetzen des Blocks nichts fallen lassen. |
| `move_by_piston` | 64 | Der Block wird von einem Kolben bewegt. |
| `skip_shape_update_on_wire` | 128 | Formänderungen der Redstone-Leitungen um den Block überspringen. |
| `skip_block_entity_sideeffects` | 256 | Beim Entfernen führt die Blockentität keine Aktionen aus. Ein Container lässt seinen Inhalt also nicht fallen. |
| `skip_on_place` | 512 | `onPlace` des neuen Blocks nicht ausführen. |

### BlockPlaceFlag

Wie ein eigener Block platziert oder entfernt wurde, angegeben in `BlockPlaceCall` im Feld `moved`. Eine Bitmenge.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `piston` | 1 | Ein Kolben bewegte ihn. |
| `skip_side_effects` | 2 | Bei `remove` wurde der Block über `BlockUpdate` mit dem Flag `skip_block_entity_sideeffects` entfernt, wie bei `/setblock`, `/fill`, `/clone` und Kolben. Der Inhalt der Blockentität fällt daher nicht heraus. |

### Priority

Reihenfolge der Handler für dasselbe Ereignis oder Paket. Bei gleicher Priorität laufen zuerst die Abhängigkeiten, dann die Plugins in der Reihenfolge ihrer IDs.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `early` | 0 | Zuerst. Der Handler darf das Ergebnis ändern oder die Verarbeitung abbrechen. |
| `normal` | 1 | Standardpriorität. Der Handler darf das Ergebnis ändern oder die Verarbeitung abbrechen. |
| `late` | 2 | Nach `normal`. Der Handler darf das Ergebnis ändern oder die Verarbeitung abbrechen. |
| `observe` | 3 | Zuletzt. Der Handler sieht das endgültige Ergebnis und kann es nicht mehr ändern. |

### CommandAnswer

Rückgabewert eines erfolgreichen Befehlsaufrufs im Plugin.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `done` | 0 | Der Befehl wurde ausgeführt. Das gilt auch für alle anderen nicht negativen Rückgabewerte. |
| `unknown` | 1313820229 | Für den Absender existiert dieser Befehl nicht. Er erhält die Standardantwort des Servers für unbekannte Befehle. Der Zahlenwert ist so gewählt, dass er kaum versehentlich zurückgegeben wird. |

### PermissionDefault

Wer die Berechtigung standardmäßig hat, sofern kein Berechtigungsprovider etwas anderes vorgibt.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `everyone` | 0 | Jeder Spieler. |
| `op_level_1` | 1 | Operatoren ab Stufe 1. |
| `op_level_2` | 2 | Operatoren ab Stufe 2. |
| `op_level_3` | 3 | Operatoren ab Stufe 3. |
| `op_level_4` | 4 | Operatoren der Stufe 4. |
| `nobody` | 5 | Niemand, bis die Berechtigung erteilt wird. |
| `not_op` | 6 | Alle Spieler außer Operatoren. |

### DataOwner

Zu welchem Objekt ein gespeicherter Datensatz gehört und mit welchem er verschoben wird (D36).

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `global` | 0 | Die globale Instanz des Plugins. Der Schlüssel ist 0. |
| `player` | 1 | Ein Spieler, adressiert über sein Handle und gespeichert unter seiner UUID. |
| `entity` | 2 | Eine Entität, adressiert über ihr Handle und gespeichert unter ihrer UUID. Bei Spielern ist die Entität der Spieler selbst. Gespeicherte Datensätze bleiben beim Entladen erhalten. Sie werden gelöscht, wenn die Entität stirbt, despawnt oder verworfen wird. |
| `chunk` | 3 | Ein Chunk, adressiert über sein Handle. Der Datensatz folgt ihm beim Teilen und Zusammenführen von Regionen. |
| `world` | 4 | Eine Welt, adressiert über ihr Handle. |

### Lifetime

Lebensdauer eines gespeicherten Datensatzes.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `saved` | 0 | Wird bei automatischen Speichervorgängen und beim Herunterfahren zusammen mit der Welt sowie im Rettungsjournal gespeichert. |
| `session` | 1 | Bleibt auch bei Neustarts im laufenden Betrieb im Speicher, bis der zugehörige Spieler den Server verlässt, die Entität entfernt oder entladen wird, der Chunk oder die Welt entladen wird oder der Server stoppt. |

### TaskOwner

Bindung einer geplanten Aufgabe. Sie läuft in der Region, in der sich das zugehörige Objekt zum Ausführungszeitpunkt befindet.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `global` | 0 | Die globale Instanz. Der Schlüssel ist 0. |
| `player` | 1 | Ein Spieler. Beim Abmelden entfällt die Aufgabe. |
| `entity` | 2 | Eine Entität. Wird sie entfernt oder entladen, entfällt die Aufgabe. Bei Spielern ist die Entität der Spieler selbst. |
| `chunk` | 3 | Ein Chunk. Beim Entladen entfällt die Aufgabe. Solange der Chunk nicht vollständig geladen ist, werden fällige Ausführungen übersprungen. |

### MessageTarget

Ziel einer Nachricht. Die Zustellung erfolgt an der Synchronisationsbarriere nach aufsteigender Absender-ID und je Absender in Sendereihenfolge (D50).

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `global` | 0 | Die globale Instanz des Plugins. Der Schlüssel ist 0. |
| `player` | 1 | Die Region des Spielers. |
| `entity` | 2 | Die Region der Entität. Ist die Entität bis zur Zustellung verschwunden oder entladen, wird die Nachricht verworfen. |
| `chunk` | 3 | Die Region des Chunks. Ist der Chunk bis zur Zustellung nicht geladen, wird die Nachricht verworfen, sofern ihre Flags das Laden nicht anfordern. |

### ProviderMode

Wie ein Provider ein Spielsystem beansprucht.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `wrap` | 0 | Umschließt den nächsten Provider und kann ihn über `provider_call_next` aufrufen. Mehrere Wrapper werden nach Priorität verschachtelt. |
| `replace` | 1 | Ersetzt das System für das jeweilige Ziel vollständig. Pro Ziel setzt sich ein Plugin durch. Konflikte werden protokolliert und den Operatoren im Chat gemeldet. |

### WorldOpenState

Stand des Öffnungsvorgangs einer dynamischen Welt an der letzten Tick-Barriere.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `pending` | 0 | Noch nicht veröffentlicht. |
| `ready` | 1 | Veröffentlicht und nutzbar. |
| `failed` | 2 | Die Welt konnte nicht geöffnet werden. |

### VirtualKind

Arten rein paketbasierter Objekte.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `fake_block` | 0 | Blöcke, die anstelle der echten angezeigt werden. |
| `fake_entity` | 1 | Eine Entität, die nur in Paketen existiert. Dazu zählen auch Anzeigeentitäten. |
| `hologram` | 2 | Textzeilen, die an einer Position schweben. |
| `boss_bar` | 3 | Eine Bossleiste. |
| `scoreboard` | 4 | Eine Seitenleiste mit konfigurierbaren Punkteständen, ein Anzeigeziel in der Spielerliste oder unter dem Namen oder ein Team mit betrachterspezifischen Regeln. Das Scoreboard der Welt bleibt unverändert. |
| `tab_list` | 5 | Ein künstlicher Eintrag, eine Kopf- und Fußzeile oder eine Gruppe von Spielern, die nur in der Tab-Liste dieses Betrachters ausgeblendet sind. |
| `dialog` | 6 | Ein Dialogfenster. |
| `camera` | 7 | Eine Kameraposition, aus der der Spieler die Welt sieht. |
| `world_border` | 8 | Eine Weltgrenze, die dem Spieler allein gezeigt wird. |

### FileOp

Art des asynchronen Dateizugriffs im eigenen Plugin-Ordner.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `read` | 0 | Liest die gesamte Datei. |
| `write` | 1 | Ersetzt die Datei atomar. |
| `append` | 2 | Hängt Daten an die Datei an. |
| `delete` | 3 | Entfernt die Datei. |
| `list` | 4 | Listet die Namen der Ordnereinträge auf, einen pro Zeile. |
| `entries` | 5 | Listet die Ordnereinträge nach Namen sortiert mit einem Eintrag pro Zeile auf. Die durch Leerzeichen getrennten Angaben sind Größe in Bytes (-1 für Ordner), Zeitpunkt der letzten Änderung in Millisekunden seit 1970 und Name. Verknüpfungen werden ausgelassen. Seit 1.22. |

### PackSource

Woraus `resource_pack_publish` das Ressourcenpaket erstellt.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `file` | 0 | Ein fertiges ZIP-Archiv unter `plugins/<id>/files/`, das unverändert ausgeliefert wird. |
| `folder` | 1 | Ein Ordner unter `plugins/<id>/files/`, den Calcite als ZIP-Archiv verpackt. Namen mit führendem Punkt werden ausgelassen. |
| `zip` | 2 | Die Bytes eines fertigen ZIP-Archivs, die unverändert ausgeliefert werden. |
| `entries` | 3 | Dateien, die Calcite als ZIP-Archiv verpackt. Ein unbenanntes NBT-Compound ordnet jedem Pfad im Paket, etwa `assets/minecraft/lang/en_us.json`, den Dateiinhalt als Byte-Array zu. |
| `bundle` | 4 | Ein fertiges ZIP-Archiv im eigenen `assets/`-Ordner des Plugins, das unverändert ausgeliefert wird. Es liegt in der `.calcite`-Datei oder, wenn der Server das Plugin kompiliert, in dessen Ordner. Ein Server vor 1.35 antwortet mit `bad_argument`. |

### SocketKind

Arten asynchroner Sockets.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `tcp` | 0 | Eine TCP-Verbindung. |
| `udp` | 1 | Ein UDP-Socket. |
| `websocket` | 2 | Eine WebSocket-Verbindung. |

### ProtocolState

Verbindungszustände des Protokolls.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `handshake` | 0 | Handshake. |
| `status` | 1 | Status-Pings. |
| `login` | 2 | Anmeldung. |
| `configuration` | 3 | Konfiguration. |
| `play` | 4 | Spiel. |

### Direction

Übertragungsrichtung eines Pakets.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `serverbound` | 0 | Vom Client zum Server. |
| `clientbound` | 1 | Vom Server zum Client. |

### FrameDirection

In `(target >> 8) & 0xFF` kodierte Richtungswerte für Aufrufe vom Typ `CallKind.frame`.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `serverbound` | 0 | Vom Client zum Server. |
| `clientbound` | 1 | Vom Server zum Client. |
| `closed` | 2 | Die Verbindung wurde geschlossen. Es ist nur Lesezugriff möglich. Ändernde Netzwerkaufrufe liefern `wrong_phase`. |
| `accepted` | 3 | Die Anmeldung wurde angenommen. Konfiguration oder Warten auf die Bestätigung stehen noch aus. Die Paket-ID ist null. Die Eingabe ist das aufgelöste Profil als unbenanntes NBT mit `name`, `uuid` (IntArray) und optional `properties`. Verwende für die Anmeldeantwort `frame_emit` mit `clientbound`. In Richtung `serverbound` liefert `frame_emit` ebenso wie `packet_cancel`, `packet_replace`, `frame_replace`, `connection_protocol_set`, `registry_remap_fallback`, `async_http` und `async_sql` den Status `wrong_phase`. |

### CallKind

Anlass für den Aufruf von `calcite_v1_on_call` durch den Host. Eine etwaige Eingabe lässt sich mit `invocation_input` lesen.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `event` | 0 | Ein Ereignis. Ziel ist die Ereignis-ID. Nur wenn das Plugin dasselbe Ereignis mit mehreren Prioritäten abonniert hat, enthalten die oberen 32 Bits die Priorität plus eins. Die Eingabe enthält die Ereignisfelder als NBT-Compound. |
| `command` | 1 | Ein Befehl. Ziel ist das Befehls-Handle. Die Eingabe enthält die Argumente als NBT-Compound. |
| `task` | 2 | Eine Aufgabe wurde ausgelöst. Ziel ist die an `task_schedule` übergebene Callback-Nummer. Die Eingabe enthält die von der Aufgabe erfassten Werte. |
| `message` | 3 | Eine Nachricht ist eingetroffen. Ziel ist ihr Kanal, Eingabe sind ihre Nutzdaten. |
| `provider` | 4 | Eine Provider-Operation. Ziel ist das Provider-Handle, bei `mob_ai` für die Operation `goal` das von `goal_add` zurückgegebene Handle. Für Operation und Eingabe gilt die Beschreibung der jeweiligen Provider-Operation. |
| `service` | 5 | Ein anderes Plugin hat einen exportierten Dienst aufgerufen. Ziel ist das Dienst-Handle. Die Eingabe enthält den Funktionsindex als Little-Endian-u32, die ID des aufrufenden Plugins als Längenbyte gefolgt von entsprechend vielen Bytes und danach die Eingabe des Aufrufers. Der Dienst prüft die ID des Aufrufers, bevor er für ihn tätig wird. |
| `async` | 6 | Ein asynchroner Vorgang ist abgeschlossen. Ziel ist die Callback-Nummer. Das Ergebnis lässt sich mit `async_result` lesen. |
| `packet` | 7 | Ein abgefangenes Paket. Ziel ist das Abonnement-Handle. Das Paket lässt sich mit `packet_read` lesen. |
| `config_task` | 8 | Ein Schritt einer Konfigurationsaufgabe. Ziel ist das Aufgaben-Handle. Anfangs erhält der Aufruf die möglicherweise leere, durch NUL-Zeichen getrennte Kanalliste des Clients. Bei einer Antwort erhält er den Kanal als Protokollstring und danach die Nutzdaten. |
| `reload` | 9 | Das Plugin wurde im laufenden Betrieb neu geladen. Die neue Version hat nach erfolgreichem `calcite_v1_on_load` übernommen. Ziel ist 0. Die Eingabe enthält die ersetzte Version als UTF-8. |
| `rpc` | 10 | Ein Client des Verwaltungsservers hat eine mit `rpc_register` registrierte Methode aufgerufen. Ziel ist das Methoden-Handle. Die Eingabe enthält `params` der Anfrage als JSON-Text oder bleibt ohne Parameter leer. Das mit `invocation_output` gesetzte Ergebnis ist JSON-Text. Ohne Ausgabe lautet die Antwort `null`. Ein negativer Status liefert Fehler -32603 mit dem Ausgabetext von höchstens 1 KiB als `data`. Wie bei einem fehlgeschlagenen Dienst zählt dies nicht als Plugin-Fehler. Bei einer Panic oder einer Budgetüberschreitung wird derselbe Fehler ohne `data` zurückgegeben. |
| `callback` | 11 | Einer der unter `callbacks` aufgeführten Callbacks für einen eigenen Block-, Gegenstands- oder Entitätstyp wird beim Plugin aufgerufen, das den Typ registriert hat. Ziel ist das Handle des Registry-Eintrags des Typs. Die Eingabe beginnt mit dem Callback-Bit aus `BlockCallback`, `ItemCallback` oder `EntityCallback` als Little-Endian-u32. Danach folgen die Daten im Format des jeweiligen Callbacks. Der Aufruf läuft auf dem Tick-Thread in der Region des Blocks oder der Entität und unterliegt dem Tick-Budget. `use`, `before_break`, `break` und `interact` laufen während der Spieleraktion. Bei Entitäten folgen am Ende ihres Zuges `tick` und dann `physics`, nach der Kampfverarbeitung folgt `hurt`. Bei Blöcken laufen `neighbor`, `place`, `tick` und `random_tick` am Ende des auslösenden Schritts in der Reihenfolge ihrer Auslösung. Der Callback kann Blöcke seiner Region lesen und setzen. Die Antwort kann leer sein. Für `use`, `fall_on`, `before_break`, `interact`, `finish` und `release` ist ein Byte zulässig. 1 bedeutet, dass das Plugin die Aktion übernommen hat und die Vorlage sie überspringt. Für `drops`, `pick`, `stacked_on` und `stacked_on_me` sind Stapel zulässig, für `hurt` ein Byte mit 1 zur Annahme des Treffers, für `physics` ein `Vec3`. Für `neighbor`, `tick`, `random_tick` und `place` ist ein Little-Endian-u32 für eine Verzögerung von 1 bis 72000 Ticks zulässig. Damit wird ein Tick an der Blockposition geplant, sofern der Block dort noch denselben Zustand hat. Jede andere Antwort gilt als Fehler. Ein fehlgeschlagener Aufruf hat keine weiteren Auswirkungen. |
| `dialog` | 12 | Die erste gültige Antwort des Spielers auf einen virtuellen Dialog geht nur an dessen Eigentümer und unterliegt dem Client-Budget. Ziel ist das Handle des virtuellen Objekts. Die Eingabe ist ein NBT-Compound mit player (Spieler-Handle als Long), button (nullbasierter Index als Int) und fields (Compound der nach Namen geordneten Eingaben). Textfelder liefern einen nicht vertrauenswürdigen String, Auswahlfelder die gewählte ID als String, Kontrollkästchen 0 oder 1 als Byte und Schieberegler einen Float. Der Rückgabewert ist ein Status, kein Paket. |
| `service_undo` | 13 | Ein Dienstaufruf mit aktivierter Rückabwicklung wurde rückgängig gemacht. Die Benachrichtigung erfolgt nach Ende des äußersten Aufrufs im Gültigkeitsbereich des Dienstaufrufs mit dem ursprünglichen Dienst-Handle und der ursprünglichen Eingabe. |
| `frame` | 14 | Ein unverarbeiteter Protokollframe einer mit `connection_translate` übernommenen Verbindung oder eine Meldung über deren Schließung oder die erfolgreiche Anmeldung. `target` enthält den Protokollzustand (`target & 0xFF`), `FrameDirection` (`(target >> 8) & 0xFF` mit 0 serverbound, 1 clientbound, 2 closed, 3 accepted) und die übertragene Paket-ID (`target >> 16` oder 0 bei `closed` und `accepted`). Die Eingabe (`packet_read` oder `invocation_input`) enthält die Paketdaten ohne Länge und Paket-ID, bei `closed` nichts und bei `accepted` das aufgelöste Profil als NBT. Mit `packet_cancel` verwirfst du das Paket, mit `packet_replace` ersetzt du nur die Daten, mit `frame_replace` die Paket-ID und die Daten. Mit `frame_emit` sendest du zusätzliche Frames in beide Richtungen (`clientbound` nur bei `accepted`). Bei `closed` ist nur Lesen erlaubt. Schlägt ein `frame`-Aufruf fehl oder löst er einen Trap aus, trennt Calcite vorsorglich die Verbindung zum Client. |
| `live` | 15 | Aufruf der Live-Instanz des Plugins. Ziel ist ein `LiveCall`, der auch das Eingabeformat vorgibt. |

### LiveCall

Anlässe für Serveraufrufe an eine Live-Instanz zusätzlich zu den Aufrufen, die jedes Plugin erhält.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `start` | 1 | Die Welten sind geöffnet. Dies ist der erste Aufruf der Instanz. Auch nach einem Fehler oder Neuladen erfolgt er vor allen anderen Aufrufen. Nach einer Panic oder einer Überschreitung des Zeit- oder Speicherlimits wird der Speicher der alten Instanz freigegeben und eine neue Instanz gestartet. Nach einem negativen Status startet dieselbe Instanz mit erhaltenem Speicher neu. `chunk_load`, `entity_load` und `player_join` werden für alle vorhandenen Chunks, Entitäten und Spieler erneut aufgerufen. Änderungen eines fehlgeschlagenen Aufrufs über `live_*` bleiben erhalten. Anforderungen an andere Funktionen einschließlich `data_write` werden verworfen. Keine Eingabe. |
| `stop` | 2 | Letzter Aufruf der Instanz nach `save`. Der Server steht vor dem letzten Speichern beim Herunterfahren oder das Plugin wird neu geladen. Wird die neue Version anschließend abgelehnt, läuft die alte weiter und dieselbe Instanz erhält erneut `start`. Keine Eingabe. |
| `level_tick` | 3 | Alle Blockentitäten einer Welt haben ihren Tick abgeschlossen. Eingabe ist das Welt-Handle als Little-Endian-`u64`. |
| `tick_end` | 4 | Alle Welten haben ihren Tick abgeschlossen. Keine Eingabe. |
| `chunk_load` | 5 | Ein Chunk mit Blockentitäten des Plugins ist vollständig geladen. Die Eingabe enthält das Welt-Handle als `u64` und X und Z des Chunks als `i32`. Für jede dieser Blockentitäten folgen X, Y und Z als `i32` und ihr Blockzustand als `u32`. Alle Werte sind im Little-Endian-Format kodiert. |
| `save` | 6 | Der Server speichert gleich alle Daten oder als Nächstes folgt `stop`. Schreibe die Änderungen. Keine Eingabe. |
| `chunk_unload` | 7 | Ein Chunk mit Blockentitäten des Plugins ist nicht mehr vollständig geladen. Schreibe die Änderungen. Eingabe wie bei `chunk_load`. |
| `use_block` | 8 | Ein Spieler benutzt einen beliebigen Block, unabhängig vom Inhalt seiner Hände. Der Aufruf erfolgt vor der Aktion des Blocks oder des gehaltenen Gegenstands. Eingabe ist `BlockUseCall`. Antworte mit dem Byte 1, wenn das Plugin die Aktion übernimmt, mit 2, wenn der Spieler trotz Schleichens mit einem Gegenstand in der Hand den Block benutzen soll, sonst mit 0. Beim Schleichen mit belegter Hand wird sonst nur der Gegenstand benutzt. |
| `item_use_on` | 9 | Ein Spieler benutzt einen Gegenstand des Plugins an einem Block, der die Aktion nicht verarbeitet hat. Eingabe ist `BlockUseCall`. Antworte mit dem Byte 1, wenn das Plugin die Aktion übernimmt, sonst mit 0. |
| `item_use` | 10 | Ein Spieler benutzt den gehaltenen Gegenstand in der Luft. Eingabe ist `EntityInteractCall` ohne Entität. Antworte mit dem Byte 1, wenn das Plugin die Aktion übernimmt, sonst mit 0. |
| `use_entity` | 11 | Ein Spieler interagiert mit einer beliebigen Entität, unabhängig vom Inhalt seiner Hände und bevor die Entität reagiert. Eingabe ist `EntityInteractCall`. Antworte mit dem Byte 1, wenn das Plugin die Aktion übernimmt, sonst mit 0. |
| `attack_block` | 12 | Ein Spieler beginnt, einen Block abzubauen. Eingabe ist `BlockUseCall`. Antworte mit dem Byte 1, wenn das Plugin die Aktion übernimmt und der Block erhalten bleibt, sonst mit 0. |
| `attack_entity` | 13 | Ein Spieler greift eine Entität an. Eingabe ist `EntityInteractCall`. Antworte mit dem Byte 1, wenn das Plugin die Aktion übernimmt und die Entität keinen Schaden nimmt, sonst mit 0. |
| `menu_click` | 14 | Ein Spieler hat in einem mit `live_menu_open` geöffneten Menü geklickt. Eingabe ist `LiveMenuCall`. Das Plugin verschiebt die Stapel und sendet das Menü erneut. |
| `menu_button` | 15 | Ein Spieler hat in einem mit `live_menu_open` geöffneten Menü eine Schaltfläche gedrückt. Eingabe ist `LiveMenuCall`. |
| `menu_close` | 16 | Ein Spieler hat ein mit `live_menu_open` geöffnetes Menü geschlossen, den Server verlassen oder ist gestorben, oder ein anderes Menü hat es ersetzt. Eingabe ist `LiveMenuCall`. Die Benachrichtigung folgt nach Ende des auslösenden Aufrufs. |
| `entity_load` | 17 | Eine Entität eines Plugin-Typs ist neu oder mit ihrem Chunk in die Welt gelangt oder war beim Start der Instanz bereits dort. Der Aufruf erfolgt auch, wenn ihre Daten in der Welt durch `/data` oder auf anderem Weg außerhalb der eigenen Live-Aufrufe des Plugins geschrieben wurden. Lies die gespeicherten Daten erneut. Auf `LiveEntityCall` folgt ein Little-Endian-`u32` mit 1, wenn die Entität schon vorhanden war und ihre Daten geschrieben wurden, sonst 0. Bei Erzeugung durch einen Live-Aufruf erfolgt die Benachrichtigung danach. |
| `entity_unload` | 18 | Eine Entität eines Plugin-Typs hat die Welt verlassen. Ihr Chunk wurde gespeichert, sie hat die Welt gewechselt oder sie ist endgültig verschwunden. Auf `LiveEntityCall` folgt 1 als Little-Endian-`u32`, wenn sie endgültig verschwunden ist, sonst 0. Zum Speichern ist es jetzt zu spät. Sichere dauerhafte Daten schon bei jeder Änderung mit `live_entity_keep`. |
| `living_drops` | 19 | Ein Mob ist gestorben. Der Aufruf erfolgt vor dem Erscheinen der Beute, bei Tod durch einen Live-Aufruf nach dessen Ende. Spieler und Rüstungsständer sind ausgenommen. Auf `LiveEntityCall` folgt die ID der Schadensart mit vorangestellter Länge als Little-Endian-`u32`, danach im selben Format jeder Stapel. Gib nichts zurück, um die Beute beizubehalten, oder das Byte 1 und danach im selben Format jeden Ersatzstapel. |
| `reload` | 20 | Die Datenpakete wurden neu eingelesen. Tags, Rezepte und andere Inhalte können sich geändert haben. Keine Eingabe. |
| `player_join` | 21 | Ein Spieler ist beigetreten und befindet sich in der Welt oder war beim Start der Instanz schon dort. Eingabe ist sein Handle als Little-Endian-`u64`. |
| `player_leave` | 22 | Ein Spieler verlässt gleich den Server. Vor dem Speichern kannst du seine Daten noch lesen und ändern. Eingabe ist sein Handle als Little-Endian-`u64`. |
| `payload` | 23 | Ein Client hat eigene Nutzdaten auf einem Kanal mit der Plugin-ID als Namensraum gesendet, unabhängig von der Registrierung des Kanals. Die Eingabe enthält das Spieler-Handle als Little-Endian-`u64`, den Kanal mit vorangestellter Länge als Little-Endian-`u32` und danach die Nutzdaten. |
| `block_entity_data` | 24 | Der Server hat NBT in eine Blockentität des Plugins geschrieben, etwa durch `/data`, `/setblock`, `/fill`, `/clone`, eine Struktur oder den Gegenstand, aus dem der Block platziert wurde. Der Aufruf erfolgt auch, wenn die Blockentität mit oder ohne NBT ohne `place` des Blocks in die Welt gelangt ist. Das passiert bei `strict` für `/setblock`, `/fill`, `/clone` und `/place template`. Der Aufruf erfolgt am Ende des auslösenden Schritts, gegebenenfalls nach `place` des Blocks. Von Strukturen platzierte Blockentitäten tragen auch in neu generierten Chunks unter `calcite:placed` das Byte 1, bis `live_block_entity_write` andere Daten schreibt. Änderungen des Plugins selbst durch `live_block_entity_write` lösen keine Benachrichtigung aus, die eines anderen Plugins seit 1.173 schon. Die Eingabe enthält das Welt-Handle als `u64`, X, Y und Z als `i32` und den Blockzustand als `u32`, jeweils in Little-Endian-Reihenfolge. Danach folgt der aktuelle Inhalt im Format von `live_block_entity_read`. |
| `container_read` | 25 | Ein Trichter, eine Trichterlore, ein Spender oder ein Werker möchte einen Stapel in einen Plugin-Block mit `container` in der Definition legen oder daraus entnehmen, oder die Instanz eines anderen Plugins greift über `live_container` und ähnliche Funktionen zu, was `container_shared` voraussetzt. Die Eingabe enthält das Welt-Handle als `u64`, X, Y und Z als `i32`, den Blockzustand als `u32` und die Zugriffsseite als `u32`, jeweils im Little-Endian-Format. Gib nichts zurück, wenn dort derzeit kein Container ist. Gib sonst das Byte 1 zurück und danach für jeden von dieser Seite erreichbaren Slot der Reihe nach seine Nummer und die Stapellänge als Little-Endian-`u32` sowie den Stapel selbst. Gibt sie keine Seite an, ist die Seite 6 und steht für alle Slots. |
| `container_may` | 26 | Ob ein Stapel in einen von `container_read` gemeldeten Slot gelegt (`canPlaceItem` und `canPlaceItemThroughFace`) oder daraus entnommen werden darf (`canTakeItem` und `canTakeItemThroughFace`). Eingabe wie bei `container_read`, gefolgt von der Slotnummer und 1 zum Entnehmen oder 0 zum Einlegen, jeweils als Little-Endian-`u32`. Danach folgt der einzulegende Stapel oder der gesamte Slotinhalt. Antworte bei Erlaubnis mit dem Byte 1, sonst mit 0. Beantwortet das Plugin `container_fits`, erfolgt diese Abfrage nur beim Entnehmen. |
| `container_set` | 27 | Ein von `container_read` gemeldeter Slot enthält jetzt einen anderen Stapel. Eingabe wie bei `container_read`, gefolgt von der Slotnummer als Little-Endian-`u32` und dem Stapel. |
| `chunk_watch` | 28 | Ein Client erhält gleich einen Chunk mit Blockentitäten des Plugins. Schreibe zwischenzeitliche Änderungen mit `live_block_entity_write`, damit der Client den aktuellen Stand erhält. Die Eingabe beginnt mit dem Spieler-Handle als Little-Endian-`u64`. Der Rest entspricht `chunk_load`. |
| `block_fit` | 29 | `/setblock` oder `/fill` platziert gleich einen Plugin-Block mit dem Callback `shape`, oder eine Struktur hat ihn gerade platziert (`updateFromNeighbourShapes`). Die Eingabe enthält das Welt-Handle als `u64`, X, Y und Z als `i32` und den Blockzustand als `u32`, jeweils in Little-Endian-Reihenfolge. Gib den an die Nachbarblöcke angepassten Zustand als Little-Endian-`u32` zurück oder nichts, um ihn beizubehalten. Im Befehl angegebene Eigenschaften behalten ihre Werte. |
| `projectile_hit` | 30 | Ein Projektil hat einen beliebigen Block getroffen. Voraussetzung ist, dass mindestens ein Block des Plugins den Callback `projectile` hat. Der Aufruf erfolgt am Ende des Schritts. Ein geworfener Gegenstand ist dann bereits verschwunden und seine Wirkung eingetreten. Absorbiert der Block ihn laut Definition (`absorbs`), bleibt die Wirkung aus. Die Eingabe enthält die Handles von Welt, Projektil und Besitzer als `u64` (für den Besitzer 0, wenn er hier kein Spieler ist), X, Y und Z des Blocks als `i32`, Zustand und getroffene Seite als `u32`, den Treffpunkt als drei `f64` und den Projektiltyp mit vorangestellter Länge als `u32`. Alle Zahlen sind im Little-Endian-Format kodiert. Bei einem geworfenen Gegenstand oder Pfeil folgt gegebenenfalls der zugehörige Stapel. |
| `block_entity_read` | 31 | Der Server liest gleich eine Blockentität des Plugins, etwa für `/data`, `/clone`, `/loot` oder `/execute if` oder weil ein Spieler einen Strukturblock speichert, den Block mit seinen Daten auswählt oder mit F3+I kopiert. Schreibe Änderungen mit `live_block_entity_write`. Seit 1.173 erfolgt der Aufruf auch vor `live_block_entity_read` eines anderen Plugins, was mitten in einem Tick geschehen kann. Beim Speichern per Redstone verwendet ein Strukturblock die zuletzt geschriebenen Daten. Eingabe wie bei `block_fit`. Keine Antwort. |
| `block_mined` | 32 | Ein Spieler hat einen Block abgebaut. Der Aufruf erfolgt direkt nach der Abnutzung des gehaltenen Gegenstands durch `mineBlock`, bevor der Block etwas fallen lässt. Die Eingabe enthält die Handles von Spieler und Welt als `u64`, X, Y und Z als `i32`, den bisherigen Blockzustand als `u32` und 1 als `u32`, wenn `mineBlock` aufgerufen wurde, oder 0 im Kreativmodus. Alle Zahlen sind im Little-Endian-Format kodiert. Danach folgt der aktuelle Stapel in der Haupthand. Keine Antwort. |
| `entity_hit` | 33 | Ein Spielerangriff oder Speerstoß hat eine lebende Entität getroffen. Unmittelbar vor `hurtEnemy` der Waffe ist der Schaden bereits zugefügt, die Waffe aber noch nicht abgenutzt. Die angegebene Hand hält die Waffe. Rüstungsständer lassen sich während des Aufrufs weder lesen noch ändern. Eingabe ist `EntityInteractCall`. Keine Antwort. |
| `entity_seen` | 40 | Ein Spieler sieht erstmals eine Entität, für die dieser Aufruf über `live_entity_spawn_data` angefordert wurde. Auf `LiveEntityCall` folgt das Spieler-Handle als Little-Endian-`u64`. Gib die zusätzlichen Nutzdaten für den Spieler zurück oder nichts, wenn er nur die üblichen Entitätspakete erhalten soll. |
| `entity_dismount` | 41 | Ein Passagier hat eine Entität eines Plugin-Typs verlassen, von selbst, durch das Plugin oder weil eine der beiden Entitäten entfernt wurde. Auf `LiveEntityCall` für das Fahrzeug folgen das Passagier-Handle als Little-Endian-`u64` und die vom Server vorgesehene Ausstiegsposition als `Vec3`. Gib nichts oder eine andere Position als `Vec3` zurück. Das gilt auch für Spieler. Ist das Fahrzeug oder der Passagier inzwischen verschwunden, wird die Antwort ignoriert. Löst ein Live-Aufruf des Plugins den Ausstieg aus, lässt er sich vor Ende des Aufrufs über `live_event` verarbeiten. Andernfalls folgt der Callback danach. |
| `entity_save` | 42 | Eine Entität eines Plugin-Typs wird gleich mit ihrem Chunk, der Welt, dem auf ihr reitenden Spieler oder in einer Struktur gespeichert oder in eine andere Dimension versetzt. Der Aufruf erfolgt auch vor dem Lesen ihrer Daten, etwa durch `/data` oder `nbt=` in einem Selektor, dann höchstens einmal pro Tick. Live-Aufrufe lassen sich nicht verschachteln. Daher verwenden Lesezugriffe und Aktionen innerhalb eines Live-Aufrufs den zuletzt gespeicherten Stand. Eingabe ist `LiveEntityCall`. Gib die künftig mit der Entität zu speichernden Daten im Format von `live_entity_keep` zurück oder nichts, um sie unverändert zu lassen. |
| `entity_tick` | 43 | Der Tick einer über `live_entity_watch` angeforderten Entität steht bevor, unabhängig davon, ob sie auf einer anderen reitet. Eingabe ist `LiveEntityCall`. Keine Antwort. |
| `item_come` | 44 | Eine Gegenstandsentität mit einem Gegenstand des Plugins ist neu oder mit ihrem Chunk in die Welt gelangt. Wenn über `live_entity_watch` angefordert, erfolgt der Aufruf, bevor ein Client die Entität erhält. Das Plugin kann sie mit `live_entity_remove` entfernen und durch eine eigene Entität ersetzen. Eingabe ist `LiveEntityCall`. Keine Antwort. |
| `craft` | 45 | Ergebnis eines Rezepts, dessen `recipe_serializer` im Plugin mit `crafting` definiert ist. Der Aufruf entspricht bei `CustomRecipe` den Methoden `matches` und `assemble`. Er erfolgt für Werkbank, Spielerinventar oder Werker vor den nachfolgenden Rezepten in der Reihenfolge der Rezeptverwaltung. Die Eingabe enthält Breite und Höhe des Rasters als `u32`. Das Raster ist wie bei `CraftingInput` auf den belegten Bereich zugeschnitten. Es folgen die Rezept-ID mit vorangestellter Länge als `u32` und dann zeilenweise im selben Format der Stapel jedes Slots mit Anzahl 1. Zahlen sind im Little-Endian-Format kodiert. Gib den Ergebnisstapel zurück oder nichts, wenn das Rezept nicht passt. Die Antwort wird für dasselbe Raster bis zum erneuten Einlesen der Rezepte oder zum Neustart der Instanz gespeichert und darf daher nur vom Raster abhängen. |
| `map_mark_check` | 46 | Eine in der Hand gehaltene Karte wurde an einer Markierung des Plugins neu gezeichnet (`checkBanners`). Das Plugin kann die Markierung mit `live_map_mark` ändern oder mit `live_map_unmark` entfernen, wenn das markierte Objekt nicht mehr existiert. Der Aufruf erfolgt kurz nach dem Zeichnen der Blocksäule, an der die Markierung gesetzt wurde, nur bei nicht gesperrten Karten in Dimensionen ohne Decke. Die Eingabe enthält das Welt-Handle als `u64`, die Karten-ID als `i32`, den Schlüssel der Markierung mit vorangestellter Länge als `u32` und dann ihre Daten. Alle Zahlen sind im Little-Endian-Format kodiert. Keine Antwort. |
| `container_fits` | 60 | Sammelabfrage von `container_may` für alle Slots beim Einlegen eines Stapels. Welche von `container_read` gelieferten Slots nehmen den Stapel gemäß `canPlaceItem` und `canPlaceItemThroughFace` an? Eingabe wie bei `container_read`, gefolgt vom Stapel. Antworte mit dem Byte 1 und den Slotnummern als Little-Endian-`u32` in beliebiger Reihenfolge. Passt der Stapel nirgends hinein, entfallen die Nummern. Lass Slots ohne freien Platz aus. Ein Trichter fragt zuerst hier nach und liest den Container nur, wenn ein Slot infrage kommt. Ist der Block von dieser Seite kein Container, antworte nur mit dem Byte 1. Bei leerer Antwort oder 0 fragt der Server bis zum Neustart der Instanz stattdessen für jeden Slot einzeln `container_may` ab. Beantworte die Sammelabfrage daher für alle Container des Plugins oder für keinen. |
| `storage_read` | 61 | Die Instanz eines anderen Plugins liest mit `live_storage_read` den Ressourcenspeicher eines Blocks dieses Plugins, dessen Definition `storage` hat. Die Eingabe enthält das Welt-Handle als `u64`, X, Y und Z als `i32`, den Blockzustand als `u32`, die Seite als `u32` (6 ohne Seitenangabe) und die Ressourcenart als `u32` (`StorageKind`), alle in Little-Endian-Reihenfolge. Antworte nichts, wenn der Block auf dieser Seite keinen Speicher dieser Art hat, sonst mit dem Byte 1 und danach jeder Ansicht mit vorangestellter Länge als `u32`: der Länge der Variante als `u32`, der Variante sowie Menge und Kapazität als `i64`. Eine Variante ist ohne Ressource leer, bei Energie immer. Sonst besteht sie aus der Laufzeit-ID der Ressource als `u32`, gefolgt von einem namenlosen binären NBT-Compound, falls sie Komponenten hat. |
| `storage_move` | 62 | Die Instanz eines anderen Plugins legt mit `live_storage_move` eine Ressource in einen Block dieses Plugins, dessen Definition `storage` hat, oder entnimmt sie. Die Eingabe entspricht der von `storage_read`, danach folgen die Höchstmenge als `i64`, 1 zum Entnehmen oder 0 zum Einlegen als `u32`, 1 zum bloßen Simulieren oder 0 zum Bewegen als `u32` und die Variante, alle Zahlen in Little-Endian-Reihenfolge. Nur dieselbe Ressource mit denselben Komponenten wird bewegt. Antworte mit der bewegten Menge oder der Menge, die bewegt würde, als `i64`. Ändere beim Simulieren nichts. Prüfe zuerst und schreibe zuletzt: Schlägt dieser Aufruf fehl, erhält der Aufrufer `service_failed`, auch wenn die Ressource bereits bewegt wurde. Vergleiche Komponenten als NBT und nicht byteweise, denn ihre Schlüssel können in beliebiger Reihenfolge kommen. Ohne Komponenten folgt kein Compound, und ein leeres ist ungültig. Antworte mit 0, wenn nichts bewegt wird: Keine Antwort auf eine echte Bewegung gilt als Fehlschlag. |
| `storage_slot_move` | 63 | Die Instanz eines anderen Plugins legt mit `live_storage_slot_move` eine Ressource in einen einzelnen Slot oder Tank eines Blocks dieses Plugins, dessen Definition `storage` hat, oder entnimmt sie daraus. Die Eingabe entspricht der von `storage_move`, mit dem Slot als `u32` in Little-Endian-Reihenfolge vor der Variante. Die Slots werden ab 0 gezählt, in der Reihenfolge der Ansichten, die das Plugin in `storage_read` für dieselbe Seite nennt. Führe deshalb auch leere auf: Ein Slot muss seine Nummer behalten. Antworte nur mit dem Byte 0 und bewege nichts, wenn der Speicher nicht nach Slots erreichbar ist, sonst mit dem Byte 1 und der bewegten Menge oder der Menge, die bewegt würde, als `i64` in Little-Endian-Reihenfolge: 0 für einen Slot, den es nicht gibt. Alles andere gilt wie bei `storage_move`. |
| `item_storage_read` | 64 | Die Instanz eines anderen Plugins liest mit `live_item_storage_read`, was ein Gegenstand dieses Plugins enthält, dessen Definition `storage` hat. Eingabe: die Art als `u32` (`StorageKind`) in Little-Endian-Reihenfolge, dann ein Stapel aus einem Gegenstand wie in den Live-Aufrufen. Antworte wie bei `storage_read`: nichts, wenn der Gegenstand nichts dieser Art enthält, sonst mit dem Byte 1 und seinen Ansichten. |
| `item_storage_move` | 65 | Die Instanz eines anderen Plugins fragt mit `live_item_storage_move`, was aus einem Gegenstand dieses Plugins wird, dessen Definition `storage` hat, wenn eine Ressource hineingelegt oder entnommen wird. Eingabe: die Art als `u32` (`StorageKind`), die Höchstmenge als `i64`, 1 zum Entnehmen oder 0 zum Einlegen als `u32`, der Stapel aus einem Gegenstand mit seiner Länge davor als `u32` und die Variante wie bei `storage_move`, alle Zahlen in Little-Endian-Reihenfolge. Antworte nichts, wenn der Gegenstand nichts dieser Art enthält, sonst mit dem Byte 1, der bewegten Menge als `i64` und dem Stapel, wie er dann ist, aus einem Gegenstand oder leer. Ändere sonst nichts: Der Aufrufer darf die Antwort verwerfen, und dann ist nichts geschehen. |

### LiveWatch

Mit `live_entity_watch` angeforderte Benachrichtigungen. Die Bits lassen sich kombinieren.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `come` | 1 | `entity_load` und `entity_unload` für die beobachteten Entitäten wie für eigene Entitäten des Plugins. |
| `tick` | 2 | `entity_tick` vor jedem ihrer Ticks. |
| `items` | 4 | Nur für `minecraft:item` und nur einzeln verwendbar. Löst `item_come` für jede Gegenstandsentität mit einem Gegenstand des Plugins aus. |

### StorageKind

Was ein Speicher enthält, für `live_storage_read` und `live_storage_move` sowie für die Aufrufe `storage_read` und `storage_move` des Besitzers.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `item` | 1 | Gegenstände: Eine Variante ist die Laufzeit-ID des Gegenstands mit optionalen Komponenten, Mengen sind Stückzahlen. |
| `fluid` | 2 | Flüssigkeiten: Eine Variante ist die Laufzeit-ID der Flüssigkeit mit optionalen Komponenten, Mengen sind Droplets, 81000 je Eimer. |
| `energy` | 3 | Energie: Varianten sind leer, Mengen und Kapazitäten sind Energieeinheiten. |

### LiveUpdate

Welche Aktualisierung `live_block_update` auslöst.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `neighbors` | 0 | `updateNeighborsAt` aktualisiert die sechs Nachbarblöcke. |
| `neighbors_except` | 1 | `updateNeighborsAtExceptFromFacing` aktualisiert alle Nachbarblöcke außer dem auf der Seite `side`. |
| `comparators` | 2 | `updateNeighbourForOutputSignal` aktualisiert die Komparatoren, die den Block auslesen. |
| `one` | 3 | `neighborChanged` für den Block selbst. |
| `clients` | 4 | `sendBlockUpdated` sendet den Block und seine Blockentität erneut. |
| `shapes` | 5 | `updateNeighbourShapes` passt die Form der Nachbarblöcke an den Zustand `source` an dieser Position an. |
| `indirect` | 6 | `updateIndirectNeighbourShapes` aktualisiert weiter entfernte Blöcke, die der Zustand `source` an dieser Position erreicht, etwa bei Redstone-Staub. |

### LiveSignal

Welches Redstone-Signal `live_signal` liest.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `best` | 0 | `getBestNeighborSignal` liefert das stärkste Signal der Nachbarblöcke. |
| `from` | 1 | `getSignal` liefert das Signal des Blocks an der angegebenen Position an den Nachbarblock auf der Seite gegenüber von `side`. |
| `direct_from` | 2 | `getDirectSignal` wie bei `from`. |
| `direct_to` | 3 | `getDirectSignalTo` liefert das stärkste direkte Signal der Nachbarblöcke. |
| `analog` | 4 | `getAnalogOutputSignal` liefert den Wert, den ein Komparator auf der Seite `side` ausliest. |

### TranslateFlag

Optionen für `connection_translate` bei der Übernahme einer Verbindung zur Übersetzung unverarbeiteter Protokollframes. Eine Bitmenge.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `own_login` | 1 | Das Plugin übernimmt den Nachrichtenaustausch bei der Anmeldung anstelle des in Calcite 26.4.1 verwendeten X25519-Verfahrens. Calcite leitet alle eingehenden Anmeldeframes an `frame`-Aufrufe weiter und wartet auf `connection_login_complete` oder `connection_disconnect`. |
| `connection_heap` | 2 | Nur im nativen Calx SDK. Frame-Aufrufe verwenden pro übernommener Verbindung einen eigenen Heap. Serverweit sind höchstens 256 solcher Heaps gleichzeitig aktiv. Verwende calcite.abi.connection_frame für dauerhaften Zustand. Das Heap-Limit des Plugins gilt pro Verbindung. Bei Verbindungsende, Fehler oder Entladen wird der Heap freigegeben. Andere Laufzeitumgebungen geben unsupported zurück. |
| `notify_accepted` | 4 | Erfordert `own_login`. Fordert nach allen Zugangsprüfungen und einer etwaigen Wartezeit bei doppelter Anmeldung einen einzelnen `accepted`-Frame an. Bei Ablehnung erfolgt keine Benachrichtigung. |
| `legacy_login` | 8 | Calcite authentifiziert Clients der Release-Versionen 1.8 bis 26.3 mit Protokollübersetzung über den Schlüsselaustausch ihres jeweiligen Protokolls. Unvereinbar mit `own_login`. |
| `resume` | 16 | Nach einem Neustart im laufenden Betrieb kann das Plugin die Verbindung in der Spielphase wieder übernehmen, sodass der Spieler verbunden bleibt. Der neue Prozess legt den Plugins erneut den Client-Handshake vor. Das Plugin, das die Verbindung mit diesem Flag übernimmt, erhält an den Client gerichtete `play`-Frames zum Leeren der Bossleisten und der Tab-Liste, anschließend `start_configuration`, die Konfiguration und `login` wie bei einem neuen Spieler. `connection_state_read` liefert den zuletzt im alten Prozess vom Plugin mit derselben ID gespeicherten Zustand. Ohne dieses Flag muss der Spieler erneut beitreten. |

### EventFlag

Was `event_flags` über das aktuelle Ereignis sagt. Eine Bitmenge.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `cancellable` | 1 | Der Handler kann das Ereignis abbrechen. Ohne dieses Bit gibt `event_cancel` den Status `denied` zurück. Ein Veto in `player_break_check` oder `block_break_check` lässt sich weiterhin nicht zurücknehmen. |
| `writable` | 2 | Der Handler kann mindestens ein Ereignisfeld ändern. Für andere Felder kann `event_set_field` die Änderung dennoch ablehnen, etwa bei `block_break` für `drops`, wenn bereits Gegenstände erschienen sind. |
| `cancelled` | 4 | Das Ereignis ist derzeit abgebrochen, wie von `event_cancelled` gemeldet. |

### ParticleFlag

Wie `particle_show` ein Partikel anzeigt. Eine Bitmenge.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `force` | 1 | Wie `/particle` mit `force` erscheinen Partikel bis zu 512 Blöcke entfernt, auch bei Spielern mit reduzierter Partikelanzeige. Ohne diese Option zeigt der Client jenseits von 32 Blöcken keine Partikel an. |

### BlockCallback

Die unter `callbacks` in der Blockdefinition aufgeführten Callbacks belegen jeweils ein Bit. Sie legen fest, welche Vanilla-Methoden das Plugin für den eigenen Block übernimmt.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `neighbor` | 1 | `neighborChanged` – Ein Nachbarblock hat sich geändert. Der Aufruf folgt auf den der Vorlage, sofern der Block noch denselben Zustand hat. Auf `BlockNeighborCall` folgt bei einer Live-Instanz die Position `BlockPos` der Änderung. |
| `tick` | 2 | `tick` – Ein für die Blockposition geplanter Tick wurde ausgeführt. Der Callback folgt auf den der Vorlage und erhält `BlockTickCall`. |
| `random_tick` | 4 | `randomTick` – Der Block hat einen zufälligen Tick erhalten. Seine Zustände erhalten zufällige Ticks. Der Callback folgt auf den der Vorlage und erhält `BlockTickCall`. |
| `use` | 8 | `useWithoutItem` und `useItemOn` – Ein Spieler hat den Block benutzt. Der Callback läuft vor dem der Vorlage und erhält `BlockUseCall`. |
| `break` | 16 | `playerDestroy` – Ein Spieler hat den Block abgebaut. Der Callback folgt auf den der Vorlage und erhält `BlockBreakCall`. |
| `place` | 32 | `onPlace` – Der Block wurde platziert. Der Callback folgt auf den der Vorlage und erhält `BlockPlaceCall`. |
| `remove` | 64 | Ein anderer Block hat diesen Block ersetzt. In `BlockPlaceCall` ist `state` der bisherige Zustand und `old` der neue. Enthält `moved` das Flag `skip_side_effects`, fällt nichts aus dem Block heraus. |
| `shape` | 128 | `updateShape` – Ein Nachbarblock hat seine Form geändert. Der Aufruf folgt auf den der Vorlage. In `BlockNeighborCall` bezeichnet `source` den Nachbarblock und `orientation` dessen Richtung (0 unten, 1 oben, 2 Norden, 3 Süden, 4 Westen, 5 Osten). |
| `inside` | 256 | `entityInside` – Der Begrenzungsrahmen einer Entität ist während ihrer Bewegungen in einem Tick in den Blockraum eingedrungen, unabhängig von der Blockform. Der Aufruf erfolgt einmal pro Block und Tick nach den Ticks aller Entitäten der Welt, bei Spielern nach ihrem eigenen Tick. Eingabe ist `BlockEntityCall`. |
| `land` | 512 | Die Entität hat sich bewegt und steht laut `getOnPosLegacy` auf diesem Block. Der Aufruf erfolgt bei jeder Eigenbewegung auf dem Block, auch ohne Sturz, nach denselben Ticks wie `inside`. Eingabe ist `BlockEntityCall`. |
| `step_on` | 1024 | `stepOn` – Eine Entität hat Bodenkontakt mit dem Block, wenn die Blöcke auf sie wirken. Der Aufruf erfolgt jeden Tick zum selben Zeitpunkt wie `inside`. Eingabe ist `BlockEntityCall`. |
| `fall_on` | 2048 | `fallOn` – Eine Entität ist nach einem Sturz auf dem Block gelandet. In `BlockEntityCall` gibt `amount` die Fallstrecke an. Der Aufruf erfolgt vor dem Fallschaden, bei anderen Entitäten als Spielern nach denselben Ticks wie `inside`. Die Antwort 1 verhindert den Schaden, bei einer Lore den ihrer Insassen. Sonst bestimmt `fall_damage` des Blocks oder der über `counts_as` angegebene Block die verbleibende Fallstrecke. Bei einem fallenden Block oder einer explodierenden TNT-Lore bleibt die Antwort wirkungslos. |
| `projectile` | 4096 | `onProjectileHit` – Ein Projektil hat den Block getroffen. In `BlockEntityCall` geben `side` und `at` die getroffene Seite und den Treffpunkt an, `by` den Spieler, der es abgeschossen hat. Das Projektil kann bereits verschwunden sein. |
| `minecart` | 8192 | Eine Lore ist über diese Schiene gefahren. Der Aufruf erfolgt jeden Tick, mit `minecart_improvements` nur für die erste Schiene des Ticks. Der Zeitpunkt entspricht dem von `inside`. Eingabe ist `BlockEntityCall`. |
| `neighbor_changed_entity` | 16384 | Der Komparatorwert eines Nachbarblocks im Norden, Süden, Westen oder Osten hat sich geändert, etwa durch geänderte Stapel in einem Container. In `BlockNeighborCall` bezeichnet `source` diesen Nachbarblock. Bei einer Live-Instanz folgt seine Position `BlockPos`. |
| `before_break` | 32768 | `playerWillDestroy` – Ein Spieler baut den Block ab. Block und Blockentität sind noch vorhanden. Eingabe ist `BlockBreakCall`. Bei Antwort 1 bleibt der Block so, wie das Plugin ihn hinterlassen hat. Es fällt nichts heraus, wie bei einem wirkungslosen Aufruf von `removeBlock`. |
| `drops` | 65536 | `getDrops` – Bei aktivem `block_drops` bestimmt dieser Callback anstelle der Beutetabelle, was der Block fallen lässt. In der Eingabe `BlockEntityCall` bezeichnet `entity` den Verursacher des Abbaus oder 0 und `amount` den Radius der auslösenden Explosion oder 0. Danach folgt gegebenenfalls das Werkzeug als Stapel im Format der Live-Funktionen. Beim Abbau durch einen Spieler sind Block und Blockentität noch vorhanden. Sonst erfolgt der Aufruf am Ende des Schritts vor `remove` des Blocks. Gib jeden abzulegenden Stapel mit vorangestellter Länge als Little-Endian-`u32` zurück. Bei einem Fehler gilt die Beutetabelle. Bei Verarbeitung über `live_event` entfällt die Antwort und das Plugin lässt die Stapel selbst fallen. |
| `pick` | 131072 | `getCloneItemStack` – Ein Spieler wählt den Block aus. In `BlockEntityCall` bezeichnet `entity` den Spieler. `amount` ist 1, wenn die Blockdaten auf den Stapel übernommen werden sollen, sonst 0. Gib den Stapel mit vorangestellter Länge als Little-Endian-`u32` zurück oder nichts für keinen Stapel. Bei einem Fehler gilt der unter `picked` angegebene Gegenstand des Blockzustands, ersatzweise der des Blocks selbst. |
| `open` | 262144 | `DoorBlock.setOpen` – Ein Mob oder eine Windladung öffnet oder schließt einen Block mit `door` in der Definition. In `BlockEntityCall` bezeichnet `entity` den Mob oder 0. `amount` ist 1 zum Öffnen und 0 zum Schließen. Das Plugin setzt den Zustand, spielt das Geräusch ab und löst das Spielereignis aus. Ohne diesen Callback wird nur `open` gesetzt. |

### EntityCallback

Callbacks eines eigenen Entitätstyps. Jeder Eintrag unter `callbacks` in der Typdefinition belegt ein Bit.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `tick` | 1 | Der Tick der Entität nach dem Tick ihrer Vorlage. Eingabe: `EntityTickCall`. |
| `physics` | 2 | Bewegung und Physik der Entität. Der Aufruf mit `EntityPhysicsCall` erfolgt nach `tick`. Gib für eine Bewegung mit Kollisionsprüfung einen `Vec3` zurück, für Stillstand nichts. |
| `collide` | 4 | Kollision der Entität mit anderen Entitäten einschließlich ihrer Passagiere. `EntityCollideCall` meldet nur Überschneidungen, keine Schubkräfte. |
| `interact` | 8 | Interaktion eines Spielers mit der Entität vor der Verarbeitung durch die Vorlage. Eingabe ist `EntityInteractCall`. |
| `hurt` | 16 | Schaden an der Entität. Der Aufruf mit `EntityHurtCall` erfolgt nach der Kampfverarbeitung. 1 akzeptiert den Treffer, 0 oder eine leere Antwort ignoriert ihn. |

### ItemCallback

Callbacks eines eigenen Gegenstands. Jeder Eintrag unter `callbacks` in der Definition belegt ein Bit. Die Aufrufe erfolgen während der Spieleraktion, bei `dispense` am Ende des Werfer-Ticks. Sie unterliegen dem Tick-Budget.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `use_tick` | 1 | `onUseTick` – Ein Spieler benutzt den Gegenstand einen weiteren Tick lang. Der Aufruf erfolgt, bevor dieser Tick von der Restdauer abgezogen wird. Bei Verbrauchsgegenständen kommen Partikel und Geräusch zuerst. Für Stapel mit `minecraft:kinetic_weapon` entfällt der Aufruf. Eingabe ist `ItemUseCall`. |
| `finish` | 2 | `finishUsingItem` – Die volle Nutzungsdauer ist abgelaufen. Eingabe ist `ItemUseCall`. Antworte mit 1, wenn das Plugin die Aktion übernommen hat. Der Inhalt der Hand bleibt dann wie nach dem Aufruf. Sonst wird der Gegenstand gemäß `minecraft:consumable` verbraucht. In beiden Fällen folgen die Abklingzeit und `minecraft:use_remainder`. |
| `release` | 4 | `releaseUsing` – Der Spieler hat die Nutzung vorzeitig beendet und hält noch denselben Gegenstand. Eingabe ist `ItemUseCall`. Antworte mit 1, wenn die Aktion eine Wirkung hatte. Dann folgen die Abklingzeit und `minecraft:use_remainder`. |
| `stacked_on` | 8 | `overrideStackedOnOther` – Ein Spieler hat mit diesem Gegenstand am Cursor auf einen Slot geklickt. Eingabe ist `ItemClickCall`. Gib für das normale Klickverhalten nichts zurück, andernfalls zuerst den neuen Stapel im Slot und dann den am Cursor, jeweils mit vorangestellter Länge als Little-Endian-`u32`. Erlaubt der Slot die Änderung nicht, bleibt der gesamte Klick wirkungslos. |
| `stacked_on_me` | 16 | `overrideOtherStackedOnMe` – Ein Spieler hat den Slot dieses Gegenstands mit einem anderen Stapel oder mit leerem Cursor angeklickt. Der Stapel am Cursor hat den Klick nicht verarbeitet. Eingabe und Antwort entsprechen `stacked_on`. |
| `dispense` | 32 | `DispenseBehavior.execute` – Ein Werfer hat den Gegenstand zur Ausgabe ausgewählt. Eingabe ist `ItemDispenseCall`. Bei Antwort 1 wird ein Gegenstand vom Stapel verbraucht und der Werfer erzeugt Geräusch und Rauch. Andernfalls gilt `minecraft:dispense_behavior`. |

### GoalSelector

Für welche Zielauswahl eines Mobs die Änderung gilt.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `goals` | 0 | Verhaltensziele des Mobs (`goalSelector`). |
| `targets` | 1 | Auswahl der Angriffsziele (`targetSelector`). |

### GoalPhase

Was die Zielauswahl eines Mobs bei einem Plugin-Ziel über `mob_ai` mit der Operation `goal` abfragt.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `can_use` | 0 | Ob die Ausführung beginnen kann (`canUse`). |
| `can_continue` | 1 | Ob das Ziel weiterverfolgt werden kann (`canContinueToUse`). |
| `start` | 2 | Die Ausführung beginnt (`start`). |
| `stop` | 3 | Die Ausführung endet (`stop`). |
| `tick` | 4 | Das Ziel wird in diesem Tick ausgeführt (`tick`). |

### MoveCause

Grund für die Bewegung eines Spielers. `player_move_block` meldet derzeit nur `walk`.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `walk` | 0 | Eigenbewegung des Spielers. |
| `teleport` | 1 | Eine Teleportation. |
| `vehicle` | 2 | Ein Fahrzeug, in dem der Spieler mitfährt. |
| `pushed` | 3 | Durch eine Entität, einen Kolben oder Wasser verschoben. |

### TeleportRelative

Welche Teile der Teleportation zu Beginn des Ereignisses relativ sind. Eine Bitmenge.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `x` | 1 | Die Bewegung bezieht sich auf die aktuelle X-Koordinate des Spielers. |
| `y` | 2 | Die Bewegung bezieht sich auf die aktuelle Y-Koordinate des Spielers. |
| `z` | 4 | Die Bewegung bezieht sich auf die aktuelle Z-Koordinate des Spielers. |
| `yaw` | 8 | Die Drehung bezieht sich auf den aktuellen Gierwinkel des Spielers. |
| `pitch` | 16 | Die Neigung bezieht sich auf den aktuellen Nickwinkel des Spielers. |
| `velocity_x` | 32 | Die Geschwindigkeit entlang der X-Achse beibehalten. |
| `velocity_y` | 64 | Die Geschwindigkeit entlang der Y-Achse beibehalten. |
| `velocity_z` | 128 | Die Geschwindigkeit entlang der Z-Achse beibehalten. |
| `rotate_velocity` | 256 | Den Geschwindigkeitsvektor vor der Übernahme entsprechend der Änderung von Gier- und Nickwinkel drehen. |

### TeleportCause

Grund für eine Teleportation außerhalb des Respawns.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `command` | 0 | Ein Serverbefehl. |
| `plugin` | 1 | Teleportation eines Spielers durch ein Plugin. |
| `portal` | 2 | Reise durch ein Portal. |
| `ender_pearl` | 3 | Eine Enderperle landet. |
| `chorus_fruit` | 4 | Verzehr einer Chorusfrucht. |

### Adoption

Wie ein Spieler einen Neustart im laufenden Betrieb überbrückt hat.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `kept` | 0 | Der Spieler blieb mit derselben Verbindung im Spiel. |
| `reconfigured` | 1 | Der Spieler durchlief die Konfiguration erneut über dieselbe Verbindung. |
| `transferred` | 2 | Der Spieler wurde per Transfer umgeleitet und kehrte über eine neue Verbindung zurück. |

### Hand

Bei der Interaktion verwendete Hand.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `main` | 0 | Die Haupthand. |
| `off` | 1 | Die Nebenhand. |

### ResourcePackAction

Rückmeldung eines Clients zu einem Ressourcenpaket.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `successfully_loaded` | 0 | Das Paket wurde geladen. |
| `declined` | 1 | Der Client lehnte das Paket ab. |
| `failed_download` | 2 | Der Download ist fehlgeschlagen. |
| `accepted` | 3 | Der Client nahm das Angebot an. |
| `downloaded` | 4 | Der Download ist beendet. |
| `invalid_url` | 5 | Die URL war ungültig. |
| `failed_reload` | 6 | Das Laden des heruntergeladenen Pakets ist fehlgeschlagen. |
| `discarded` | 7 | Der Client hat das Paket verworfen. |

### VirtualInteractAction

Welche Aktion der Spieler an einer virtuellen Entität versucht hat.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `attack` | 0 | Ein Angriff. |
| `interact` | 1 | Eine Interaktion mit der Haupt- oder Nebenhand. |

### Face

Eine Blockseite.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `down` | 0 | -Y. |
| `up` | 1 | +Y. |
| `north` | 2 | -Z. |
| `south` | 3 | +Z. |
| `west` | 4 | -X. |
| `east` | 5 | +X. |

### LootAction

Was das Plugin, das den Behälter reserviert hat, beim Öffnen anfordert.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `none` | 0 | Öffnen ablehnen oder eine frühere Anforderung zurücknehmen. |
| `resume` | 1 | Die gespeicherte Ansicht ohne erneutes Auswürfeln der Beute fortsetzen. |
| `roll` | 2 | Die Beute für diesen Spieler auswürfeln. |

### ClickAction

Wirkung eines Inventarklicks gemäß den Klicktypen von Vanilla.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `pickup` | 0 | Aufnehmen oder ablegen. |
| `quick_move` | 1 | Umschaltklick. |
| `swap` | 2 | Mit einem Slot der Schnellzugriffsleiste oder der Nebenhand tauschen. |
| `clone` | 3 | Im Kreativmodus mit der mittleren Maustaste duplizieren. |
| `throw` | 4 | Fallen lassen. |
| `quick_craft` | 5 | Über mehrere Slots ziehen. |
| `pickup_all` | 6 | Mit einem Doppelklick einsammeln. |

### SpawnReason

Grund für das Erscheinen einer Entität.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `natural` | 0 | Natürliches Spawnen, auch von Patrouillen, Phantomen, Belagerungen, Katzen und fahrenden Händlern. |
| `spawner` | 1 | Ein Spawner oder Prüfungsspawner. |
| `spawn_egg` | 2 | Ein Spawn-Ei. |
| `breeding` | 3 | Zucht, Schlüpfen oder ein Shulker oder Hilfsgeist, der einen weiteren hervorbringt. |
| `command` | 4 | Ein Befehl. |
| `plugin` | 5 | Ein Plugin. |
| `chunk_generation` | 6 | Chunk-Generierung einschließlich der Strukturen. |
| `structure` | 7 | Eine Struktur, die in der Welt platziert wird, etwa mit `/place`. |
| `conversion` | 8 | Umwandlung einer anderen Entität, etwa bei der Heilung eines Zombiedorfbewohners. |
| `other` | 9 | Alles andere, etwa ein fallen gelassener Gegenstand, ein Projektil, ein fallender Block, ein gebauter Golem oder ein Überfall. |

### OrbSource

Der Anlass für eine neue Erfahrungskugel. In späteren Versionen können weitere hinzukommen.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `bottle` | 0 | Ein Erfahrungsfläschchen ist zerbrochen. |
| `trade` | 1 | Ein Händler hat einen Handel belohnt. |
| `breeding` | 2 | Tiere haben sich gepaart. |
| `fishing` | 3 | Ein Spieler hat einen Fang eingeholt. |

### WorldgenStage

Phasen der Chunk-Generierung, die ein Provider für die Weltgenerierung ersetzen oder um eigene Logik erweitern kann.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `structure_starts` | 0 | Platziert die Startpunkte von Strukturen. |
| `biomes` | 1 | Füllt die Biom-Puffer. |
| `terrain` | 2 | Füllt die Puffer für Blockzustände mit dem Grundgelände. |
| `surface_and_carvers` | 3 | Wendet die zusammengefassten Oberflächenregeln an und formt Höhlen und Schluchten. Der Wert 4 bezeichnet keine eigene Phase. |
| `features` | 5 | Platziert Features und Teile von Bauwerken. |
| `initial_mobs` | 6 | Erzeugt die ersten Mobs des Chunks. Ein Wrapper kann das Spawnen durch Vanilla zulassen oder unterdrücken und Entitäten hinzufügen. Die von Vanilla erzeugten Mobs kann er weder untersuchen noch ändern. |
| `complete` | 9 | Erzeugt einen unabhängigen Chunk mit Biomen und Oberflächenmerkmalen aus Luft. Calcite berechnet die Höhenkarten. Die Werkzeuge überspringen das anfängliche Spawnen von Vanilla und vergleichen die vom Generator gelieferten Entitäten. Nur in den Generatorwerkzeugen. |

### PathType

Einstufung eines Blocks bei der Wegfindung in der Reihenfolge von `PathType` in Vanilla. Der Standardmalus steht jeweils in Klammern.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `blocked` | 0 | `BLOCKED`, ein Block, den ein Mob nicht passieren kann (-1). |
| `open` | 1 | `OPEN`, Luft oder ein Block, den der Mob durchqueren kann (0). |
| `walkable` | 2 | `WALKABLE`, ein freier Block mit festem Untergrund, in dem der Mob stehen kann (0). |
| `walkable_door` | 3 | `WALKABLE_DOOR` (0). |
| `drop_down` | 4 | `DROP_DOWN`, eine Falltür, ein Seerosenblatt oder ein großes Tropfblatt (0). |
| `powder_snow` | 5 | `POWDER_SNOW` (-1). |
| `on_top_of_powder_snow` | 6 | `ON_TOP_OF_POWDER_SNOW`, ein offener Block über Pulverschnee (0). |
| `fence` | 7 | `FENCE`, ein Zaun, eine Mauer oder ein geschlossenes Zauntor (-1). |
| `lava` | 8 | `LAVA` (-1). |
| `water` | 9 | `WATER` (8). |
| `water_border` | 10 | `WATER_BORDER`, ein offener Block neben Wasser (8). |
| `rail` | 11 | `RAIL` (0). |
| `unpassable_rail` | 12 | `UNPASSABLE_RAIL` (-1). |
| `fire_in_neighbor` | 13 | `FIRE_IN_NEIGHBOR`, ein offener Block neben Feuer oder Lava (8). |
| `fire` | 14 | `FIRE`, Feuer, Lava, ein Magmablock, ein Lavakessel oder ein brennendes Lagerfeuer (16). |
| `damaging_in_neighbor` | 15 | `DAMAGING_IN_NEIGHBOR`, ein freier Block neben einem Block, der Schaden verursacht (8). |
| `damaging` | 16 | `DAMAGING`, ein Kaktus oder ein Süßbeerenstrauch (-1). |
| `door_open` | 17 | `DOOR_OPEN` (0). |
| `door_wood_closed` | 18 | `DOOR_WOOD_CLOSED`, eine geschlossene Tür, die sich von Hand öffnen lässt (-1). |
| `door_iron_closed` | 19 | `DOOR_IRON_CLOSED`, eine geschlossene Tür, die sich nicht von Hand öffnen lässt (-1). |
| `breach` | 20 | `BREACH`, Luft über Wasser, durch die ein Delphin springen kann (4). |
| `leaves` | 21 | `LEAVES` (-1). |
| `sticky` | 22 | `STICKY`, ein Honigblock (8). |
| `avoid_in_air` | 23 | `AVOID_IN_AIR`, Kakao (0). |
| `damage_cautious` | 24 | `DAMAGE_CAUTIOUS`, eine Witherrose oder ein spitzer Tropfstein (0). |
| `on_top_of_drop_down` | 25 | `ON_TOP_OF_DROP_DOWN`, ein freier Block über einem Block, durch den ein Mob fallen kann (0). |
| `big_mobs_close_to_danger` | 26 | `BIG_MOBS_CLOSE_TO_DANGER` (4). |

### HitCooldown

Wie ein Treffer während der Unverwundbarkeitszeit wirkt. Dies ist die Antwort von `combat` auf die Operation `invulnerability`.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `ignore` | 0 | Keine Wirkung. Der Treffer wird ignoriert. |
| `excess` | 1 | Nur der zusätzliche Schaden gegenüber dem Treffer, der die Unverwundbarkeitszeit ausgelöst hat. Rückstoß, Schadensanimation und erneute Unverwundbarkeit entfallen. |
| `full` | 2 | Voller Schaden mit Rückstoß und Schadensanimation. Die Unverwundbarkeitszeit beginnt von vorn. |

### KnockbackKind

Ursache des Rückstoßes bei `combat` in der Operation `knockback`.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `hurt` | 0 | Rückstoß bei Schaden, auch bei einem Speerstoß. Er beträgt 0.4 in Richtung von der Schadensquelle weg oder in Flugrichtung des Projektils. |
| `attack` | 1 | Zusätzlicher Rückstoß im Nahkampf durch `attack_knockback` des Angreifers, seine Waffe oder seinen Sprint, durch den Rammstoß einer Ziege oder den Ansturm eines Nautilus. |
| `sweep` | 2 | Rückstoß jeder von einem Schwungangriff getroffenen Entität. |
| `shield` | 3 | Rückstoß durch einen Treffer, den der Spieler mit dem Schild teilweise abwehrt. |
| `projectile` | 4 | Durch die Waffe verursachter Rückstoß eines Pfeils oder Dreizacks. |
| `explosion` | 5 | Druckwelle einer Explosion. |

### BlockRuleAction

Das Feld `action` von `BlockRuleAnswer` legt fest, was anstelle des blockeigenen Codes geschieht.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `vanilla` | 0 | Führt den eigenen Code aus, als hätte kein Plugin die Regel übernommen. |
| `keep` | 1 | Es wird kein Code ausgeführt. Der Block bleibt unverändert. |
| `set` | 2 | Der Block nimmt den zurückgegebenen Zustand an. Weiterer Code wird nicht ausgeführt. |

### VirtualMenuPhase

Was mit einem überwachten virtuellen Menü geschehen ist.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `opened` | 0 | Das Menü öffnete sich. |
| `click` | 1 | Ein Klick im aktuellen Menü wurde nicht abgebrochen. |
| `closed` | 2 | Die Ansicht ist geschlossen und nicht mehr gültig. |
| `rejected` | 3 | Das gewünschte Menü öffnete sich nicht. |

### VisibilityProfile

Wie viel `hide-ores-raycast` einem Spieler gemäß `player_set_visibility_profile` anzeigt. Ein Profil kann die vom Operator festgelegte Sichtbarkeit nur weiter einschränken. In späteren Versionen können weitere Profile hinzukommen.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `ordinary` | 0 | Die Einstellungen des Operators. |
| `strict_rays` | 1 | Ausgangspunkt der Strahlen ist ausschließlich die aktuelle Augenposition des Spielers. Die erwartete nächste Position bleibt unberücksichtigt. |

### WorldFlag

Welteigenschaften, die durch die Bits von `WorldState.flags` angegeben werden. Eine Bitmenge.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `raining` | 1 | Laut `weather_change` regnet es. Für die Spieler nimmt die Regenstärke über etwa fünf Sekunden zu. |
| `thundering` | 2 | Laut `weather_change` ist Donner aktiviert. Spieler bemerken ihn nur bei gleichzeitigem Regen. |
| `has_weather` | 4 | In der Welt ist Wetter möglich. Ohne dieses Bit gibt es weder Regen noch Gewitter. |
| `has_clock` | 8 | Die Welt hat eine Uhr, die ihre Zeit bestimmt. |
| `fixed_time` | 16 | Der Welttyp hält den Himmel auf einer festen Tageszeit, wie im Nether und im Ende. Im Ende läuft die Uhr trotzdem weiter. |
| `time_running` | 32 | Die Uhr läuft, wenn sie nicht pausiert und die Spielregel `advance_time` aktiviert ist. `/tick freeze` ändert dieses Flag nicht, obwohl die Uhr dabei stillsteht. |
| `hardcore` | 64 | Für die Serverwelt ist der Hardcore-Modus aktiviert. |
| `pvp` | 128 | Spieler können sich gegenseitig verletzen. |
| `spawning` | 256 | Mobs spawnen von selbst. |

### WorldStateField

Art der Änderung bei einem Ereignis vom Typ `world_state_change`. Sie bestimmt den Inhalt von `before` und `after`. In späteren Versionen können weitere Änderungsarten hinzukommen.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `time` | 0 | `WorldState.time` wurde unabhängig vom normalen Zeitablauf geändert. |
| `weather` | 1 | Die Bits `raining` und `thundering` von `WorldFlag` ergeben 0 für klares Wetter, 1 für Regen, 3 für Gewitter und 2 für Donner ohne Regen. Letzteres erscheint Spielern als klares Wetter. |
| `difficulty` | 2 | `WorldState.difficulty`. |
| `pvp` | 3 | Ob Spieler sich gegenseitig verletzen können, 0 oder 1. |
| `spawning` | 4 | Ob Mobs von selbst spawnen (0 oder 1). |
| `time_running` | 5 | Ob die Uhr läuft (0 oder 1). `/tick freeze` ändert diesen Wert nicht. |

### StateCause

Ursache einer Änderung des Weltzustands oder einer Spielregel. In späteren Versionen können weitere Ursachen hinzukommen.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `command` | 0 | Ein Befehl, unabhängig davon, wer ihn ausgeführt hat. |
| `sleep` | 1 | Die Spieler schliefen die Nacht durch. |
| `cycle` | 2 | Der natürliche Wetterzyklus. |
| `plugin` | 3 | Ein Aufruf von `world_set_*` durch ein Plugin. |
| `client` | 4 | Ein Operator über die Menüs im Spiel. |
| `management` | 5 | Der Verwaltungsserver. |
| `test` | 6 | Eine Spieltestumgebung. |

### BlockFlag

Was auf einen Blockzustand zutrifft, als Bits von `BlockInfo.flags`. Prüfe nur die benötigten Bits, da spätere Versionen weitere setzen können. Eine Bitmenge.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `air` | 1 | Luft, Höhlenluft oder Leerenluft. |
| `solid` | 2 | Fest nach den Regeln des Spiels, vor allem anhand der Größe der Kollisionsform. Eine Stufe ist fest, ein Teppich nicht. |
| `replaceable` | 4 | Ein dort platzierter Block tritt an seine Stelle, wie bei niedrigem Gras und Wasser. |
| `liquid` | 8 | Wasser, Lava oder eine Blasensäule. Ein wassergefüllter Block zählt nicht dazu, obwohl er eine `fluid` hat. |
| `fluid_source` | 16 | Die enthaltene Flüssigkeit ist eine Quelle. |
| `full_cube` | 32 | Alle sechs Seiten der Kollisionsform entsprechen denen eines Einheitswürfels. |
| `opaque` | 64 | Ein ganzer Würfel, der verdeckt, was hinter ihm liegt, wie Stein und anders als Glas. |
| `conductor` | 128 | Redstone-Energie geht durch den Block hindurch. |
| `needs_tool` | 256 | Der Block lässt nur etwas fallen, wenn er mit dem richtigen Werkzeug abgebaut wird. |
| `lava_burns` | 512 | Lava in der Nähe kann den Block in Brand setzen. |
| `random_ticks` | 1024 | Der Block erhält zufällige Ticks, wie Feldfrüchte. |
| `collides` | 2048 | Etwas kann gegen den Block stoßen, seine Kollisionsform ist also nicht leer. |
| `falls` | 4096 | Der Block fällt, wenn ihn nichts hält, wie Sand, ein Amboss, ein Gerüst und hängender spitzer Tropfstein. |
| `held_by_block_entity` | 8192 | Nur seine Blockentität verhindert, dass ein Kolben den Block bewegt. `BlockInfo.push` ist dann `blocked`, obwohl sich der Block selbst bewegen ließe, etwa bei einer Truhe. Was Blöcke samt Daten bewegt, kann ihn mitnehmen, Obsidian oder einen Block mit `immoveable` dagegen nicht. |

### PushReaction

Was ein Kolben mit einem Block macht, für `BlockInfo.push`.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `moves` | 0 | Er schiebt und zieht ihn. |
| `pushes` | 1 | Er schiebt ihn, zieht ihn aber nie, wie bei glasierter Keramik. |
| `breaks` | 2 | Er zerstört ihn. |
| `blocked` | 3 | Er kann ihn nicht bewegen, wie bei Obsidian, Grundgestein, einem ausgefahrenen Kolben und den meisten Blöcken mit Blockentität. |

### BlockShapeKind

Welche Form eines Blocks `block_shape` liefert.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `collision` | 0 | Womit Entitäten kollidieren. Wasser und Lava haben keine solche Form. |
| `outline` | 1 | Worauf ein Spieler zielt. Diese Form wird um den angesehenen Block gezeichnet. |

### SoundSource

Welche Lautstärkeeinstellung für einen Ton gilt.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `master` | 0 | Gesamtlautstärke. |
| `music` | 1 | Musik. |
| `records` | 2 | Plattenspieler und Notenblöcke. |
| `weather` | 3 | Wetter. |
| `blocks` | 4 | Blöcke. |
| `hostile` | 5 | Feindliche Mobs. |
| `neutral` | 6 | Freundliche Mobs. |
| `players` | 7 | Spieler. |
| `ambient` | 8 | Umgebung. |
| `voice` | 9 | Stimme. |
| `ui` | 10 | Die Benutzeroberfläche. |

### LiveClip

Welche Blockform bei der Schnittprüfung mit einer Linie zählt (`ClipContext.Block`).

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `collider` | 0 | Seine Kollisionsform. |
| `outline` | 1 | Der Umriss des Blocks. |
| `visual` | 2 | Seine visuelle Form. |
| `fall_damage` | 3 | Die Kollisionsform oder der gesamte Block, wenn er die Fallstrecke zurücksetzt. |

### LiveClipFluid

Welche Flüssigkeiten bei der Schnittprüfung mit einer Linie zählen (`ClipContext.Fluid`).

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `none` | 0 | Keine. |
| `source` | 1 | Quellen. |
| `any` | 2 | Alle. |
| `water` | 3 | Wasser. |

### LiveExplosion

Wirkung einer Explosion auf Blöcke (`Level.ExplosionInteraction`).

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `none` | 0 | Nichts. |
| `block` | 1 | Zerstört Blöcke wie ein explodierendes Bett. |
| `mob` | 2 | Zerstört Blöcke, sofern Mobs dies dürfen. |
| `tnt` | 3 | Zerstört Blöcke wie TNT. |
| `trigger` | 4 | Aktiviert Blöcke wie eine Windladung. |

### LiveLight

Welches Licht `live_light` liest.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `sky` | 0 | Himmelslicht ohne nächtliche Abschwächung. |
| `block` | 1 | Das von Blöcken ausgestrahlte Licht. |
| `both` | 2 | `getMaxLocalRawBrightness` liefert den höheren der beiden Lichtwerte unter Berücksichtigung der aktuellen Himmelsverdunkelung. |

### LiveEntities

Welche Entitäten `live_entities` zurückgibt. Eine Bitmenge.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `players` | 1 | Spieler. |
| `items` | 2 | Gegenstandsentitäten. |
| `living` | 4 | Andere lebende Entitäten. |
| `own` | 8 | Entitäten der vom Plugin definierten Typen. |
| `others` | 16 | Der Rest. |

### LiveRemove

Wie `live_entity_remove` eine Entität entfernt.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `discard` | 0 | Entfernt die Entität wie bei `discard`. |
| `kill` | 1 | Die Entität stirbt wie bei `kill` und lässt ihre Beute fallen. |

### LivePlace

Wie `live_entity_place` eine Entität bewegt.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `set` | 0 | `setPos` mit Ausrichtung. Clients sehen die Bewegung zur neuen Position. Bei Spielern ändert sich nur der serverseitige Zustand. |
| `teleport` | 1 | `teleportTo` – Clients sehen die Entität sofort am Zielort. |

### LiveMover

Was eine Entität bewegt, `MoverType`.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `self` | 0 | Die Entität selbst. |
| `player` | 1 | Ein Spieler. |
| `piston` | 2 | Ein Kolben. |
| `shulker_box` | 3 | Eine Shulker-Kiste. |
| `shulker` | 4 | Ein Shulker. |

### LiveField

Zahlenwert einer Entität. Schalter haben den Wert 0 oder 1. Entfernungen werden in Blöcken angegeben.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `on_ground` | 0 | Ob die Entität Bodenkontakt hat. |
| `fall_distance` | 1 | Die Fallstrecke in Blöcken. |
| `fire_ticks` | 2 | Brenndauer in Ticks. |
| `no_gravity` | 3 | Ob die Schwerkraft für die Entität deaktiviert ist. |
| `air` | 4 | Der Luftvorrat in Ticks. |
| `invulnerable` | 5 | Ob die Entität unverwundbar ist. |
| `silent` | 6 | Ob die Entität lautlos ist. |
| `glowing` | 7 | Ob die Entität leuchtet. |
| `invisible` | 8 | Ob die Entität unsichtbar ist. |
| `head_yaw` | 9 | Horizontale Kopfdrehung in Grad. Eigene Entitäten des Plugins haben diesen Wert ab dem ersten Setzen. Er wird wie bei lebenden Entitäten übertragen und nicht gespeichert. |
| `body_yaw` | 10 | Horizontale Körperdrehung in Grad. Clients berechnen sie selbst, daher wird sie nicht übertragen. Bei eigenen Entitäten des Plugins hat sie keine Wirkung. |
| `health` | 11 | Gesundheit in halben Herzen. |
| `item_age` | 12 | Alter einer Gegenstandsentität in Ticks. |
| `pickup_delay` | 13 | Anzahl der Ticks, in denen die Gegenstandsentität nicht aufgesammelt werden kann. |
| `portal_cooldown` | 14 | Anzahl der Ticks, in denen die Entität kein Portal benutzen kann. |
| `exhaustion` | 15 | Zunahme der Erschöpfung des Spielers. Je 4 Punkte kosten einen Sättigungs- oder Nahrungspunkt. |
| `no_physics` | 16 | Ob die Entität Blöcke durchqueren kann. |
| `sneaking` | 17 | Ob die Entität schleicht. |
| `fire_immune` | 18 | Ob eine Gegenstandsentität, ein Spieler oder eine eigene Entität des Plugins vor Feuerschaden geschützt ist. Bei Spielern und eigenen Entitäten wird der Wert nicht gespeichert. |
| `gliding` | 64 | Ob eine lebende Entität mit oder ohne Elytren gleitet. Kann ein Spieler im nächsten Tick nicht gleiten, beendet der Server den Gleitflug. |
| `closed` | 65 | Ob Aufsteigen nur über `live_entity_ride` mit `force` oder über `/ride` möglich ist. Für eigene Entitäten des Plugins gilt das immer. Wird nicht gespeichert. |
| `shaken` | 66 | Lässt ein Boot oder eine Lore wie nach einem Treffer wackeln. Dieser Schadenswert sinkt pro Tick um 1. Steigt er durch den nächsten Treffer über 40, zerbricht das Fahrzeug. |
| `sitting` | 67 | Ob ein Wolf, eine Katze, ein Papagei oder ein Nautilus sitzt. Seit 1.175 auch, ob ein Fuchs oder ein Panda sitzt. |
| `float_ticks` | 68 | Anzahl der Ticks, die ein Spieler selbst oder mit seinem gesteuerten Fahrzeug in der Luft schwebt. Nach mehr als 80 Ticks trennt der Server die Verbindung. Hält das Plugin den Spieler in der Luft, setze den Wert jeden Tick auf 0. |
| `furnace_fuel` | 69 | Brennstoffvorrat einer Ofenlore in Ticks. |
| `step_height` | 70 | Basiswert der Schritthöhe einer lebenden Entität in Blöcken. Wird gespeichert. |
| `xxa` | 71 | Seitliche Eigenbewegung eines Mobs nach links (`xxa`), bei Werten unter 0 nach rechts. Gilt bis zur nächsten Bewegungsentscheidung. |
| `zza` | 72 | Vorwärtsbewegung eines Mobs aus eigener Kraft (`zza`), bei Werten unter 0 rückwärts. Gilt bis zur nächsten Bewegungsentscheidung. |
| `no_action_time` | 73 | Anzahl der Ticks, in denen eine lebende Entität untätig war. Nach mehr als 100 Ticks streift ein Mob nicht mehr umher. Für andere Entitäten hat der Wert keine Wirkung. |
| `breathes` | 74 | Atmung des Spielers. 0 entspricht Vanilla, 1 erlaubt wie der Effekt Unterwasseratmung auch das Atmen unter Wasser, 2 verhindert das Atmen überall, als wären die Augen unter Wasser. Wird nicht gespeichert. |
| `unseen` | 75 | Ob Mobs den Spieler nur aus höchstens 2 Blöcken Entfernung sehen (`getVisibilityPercent` liefert 0). Mobs, die ihn verfolgen oder auf ihn wütend sind, lassen bei jedem 16. eigenen Tick von ihm ab. Wird nicht gespeichert. |
| `box_width` | 76 | Breite des Begrenzungsrahmens des Spielers in Blöcken. 0 stellt den Wert der aktuellen Körperhaltung wieder her. Wird nicht gespeichert. |
| `box_height` | 77 | Höhe des Begrenzungsrahmens des Spielers in Blöcken. 0 stellt den Wert der aktuellen Körperhaltung wieder her. Wird nicht gespeichert. |
| `box_eyes` | 78 | Augenhöhe über den Füßen des Spielers in Blöcken. 0 stellt den Wert der aktuellen Körperhaltung wieder her. Wird nicht gespeichert. |
| `heavy` | 79 | Ob ein Spieler unter Wasser für `isUnderWater` als außerhalb des Wassers gilt, sodass er dort läuft und nicht zu schwimmen beginnt. Atmung und Abbaugeschwindigkeit bleiben unverändert. Wird nicht gespeichert. |
| `damage_cooldown` | 80 | Verbleibende Ticks, in denen eine lebende Entität nur den Schaden erleidet, der den letzten Schaden übersteigt. Dies gilt, solange `damageCooldownTime` über 10 liegt. |
| `needs_sync` | 81 | Ob Position und Bewegung beim nächsten Update übertragen werden (`needsSync`), auch wenn noch kein Update fällig ist. |
| `fishing_max_distance` | 82 | Wie weit sich dieser Angelhaken vom Angler entfernen darf, in Blöcken, über 0 und bis 512. Anfangs 32. Die neue Grenze gilt beim nächsten Tick oder Einholen. |
| `air_drag` | 83 | Nur lesbar. Anteil der vertikalen Geschwindigkeit, der in der Luft erhalten bleibt, bei Lebewesen einschließlich des aktuellen Widerstandsmodifikators. |
| `default_gravity` | 84 | Nur lesbar. Schwerkraft in Blöcken pro Tick zum Quadrat, auch wenn sie abgeschaltet ist. Aktuelle Attributmodifikatoren und die geringere Schwerkraft einer Lore im Wasser zählen mit. |
| `gravity` | 85 | Nur lesbar. Dieselbe Zahl oder 0, solange die Schwerkraft abgeschaltet ist. Effekte wie sanfter Fall zählen nicht mit. |
| `interested` | 86 | Ob ein Fuchs oder ein Wolf den Kopf schief legt. Ein Fuchs mit KI und ohne lebendes Ziel hört im nächsten Tick damit auf. |
| `crouching` | 87 | Ob sich ein Fuchs duckt. Mit KI und ohne lebendes Ziel hört er im nächsten Tick damit auf. |
| `sleeping` | 88 | Ob ein Fuchs schläft. Mit KI wecken ihn Wasser, Gewitter oder ein Ziel. |
| `pouncing` | 89 | Ob sich ein Fuchs auf Beute stürzt. Das ändert nur seine Haltung und lässt ihn nicht springen. |
| `faceplanted` | 90 | Ob ein Fuchs mit dem Kopf im Schnee steckt. Mit KI befreit er sich nach etwa 2 Sekunden. |
| `defending` | 91 | Ob ein Fuchs jemanden verteidigt, dem er vertraut. Das endet, sobald er sein Ziel verliert. |
| `rolling` | 92 | Ob sich ein Panda rollt. Das dauert 32 Ticks und hört dann auf. |
| `on_back` | 93 | Ob ein Panda auf dem Rücken liegt. |
| `sneezing` | 94 | Ob ein Panda gleich niest. Mit 0 brichst du das ab und setzt `sneeze_ticks` auf 0. |
| `sneeze_ticks` | 95 | Seit wie vielen Ticks ein Panda zum Niesen ansetzt, 0 bis 20. Solange `sneezing` an ist, niest er im Tick nach 20. |
| `eating_ticks` | 96 | Seit wie vielen Ticks ein Panda frisst, 0 bis 32767, oder 0, wenn er nicht frisst. Sitzt er nicht oder hält er nichts, hört er im nächsten Tick auf. |
| `unhappy_ticks` | 97 | Wie viele Ticks ein Panda noch den Kopf schüttelt, 0 bis 32767. |
| `lying` | 98 | Ob eine Katze liegt. |
| `head_up` | 99 | Ob eine Katze entspannt den Kopf hebt, wie kurz bevor sie sich auf ein Bett legt. |
| `rearing` | 100 | Ob ein Pferd, ein Esel, ein Maultier, ein untotes Pferd oder ein Eisbär auf den Hinterbeinen steht. Ein Pferd bleibt aufgerichtet, bis du 0 schreibst, jemand aufsteigt oder es sich von selbst aufbäumt. |
| `dashing` | 101 | Ob ein Kamel oder ein Nautilus losprescht. Mit 1 beginnt die Abklingzeit dafür, einen Schub bekommt das Tier nicht. |
| `dancing` | 102 | Ob ein Hilfsgeist oder ein Piglin tanzt. Mit 0 hört er auf. Mit 1 tanzt ein Piglin, bis du ihn stoppst. Einen Hilfsgeist bringst du mit `live_mob_spot_set` und einem Plattenspieler zum Tanzen. |
| `playing_dead` | 103 | Ob sich ein Axolotl tot stellt. Mit KI hält eine 1 für 200 Ticks an, wie nach einem Treffer. |
| `shivering` | 104 | Ob ein Schreiter zittert und langsamer ist. Mit KI prüft er jeden Tick neu, worin er steht. |
| `resting` | 105 | Ob eine Fledermaus hängt und ruht. Mit KI fliegt sie los, wenn kein fester Block über ihr ist. |
| `sniffer_state` | 106 | Was ein Schnüffler tut: 0 nichts, 1 freut sich, 2 wittert, 3 schnüffelt, 4 sucht, 5 wühlt, 6 erhebt sich. Der Wechsel zu 1, 2, 3 oder 6 ist zu hören. Beim Wühlen fällt nach 120 Ticks ein Samen heraus. |
| `golem_state` | 107 | Was ein Kupfergolem an einer Truhe tut: 0 nichts, 1 nimmt einen Gegenstand heraus, 2 findet keinen, 3 legt einen hinein, 4 hat keinen Platz dafür. |
| `wet` | 108 | Nur lesbar. Ob ein Wolf nass ist, bis er sich trocken geschüttelt hat. |
| `max_temper` | 109 | Nur lesbar. Das höchste Temperament, das ein Pferd, Kamel oder Lama dieser Art haben kann. Je näher das Tier diesem Wert ist, desto eher lässt es sich zähmen. |
| `going_home` | 110 | Nur lesbar. Ob eine Schildkröte auf dem Weg zu ihrem Heimatstrand ist. |
| `laying_egg` | 111 | Nur lesbar. Ob eine Schildkröte gerade gräbt, um ihre Eier abzulegen. |
| `school_size` | 112 | Nur lesbar. Wie viele Fische der Schwarm zählt, den dieser Kabeljau, Lachs oder Tropenfisch anführt, ihn selbst eingeschlossen, sonst 1. |
| `max_school_size` | 113 | Nur lesbar. Wie viele Fische dieser Art ein Schwarm haben kann. |
| `shearable` | 114 | Nur lesbar. Ob eine Schere gerade etwas bewirken würde, bei Schaf, Mooshroom, Sumpfskelett, Schneegolem, Schwefelwürfel und Kupfergolem. |
| `can_explode` | 115 | Nur lesbar. Ob ein Schwefelwürfel einen explosiven Block hält und noch nicht gezündet ist. |
| `aggressive` | 116 | Ob ein Mob aggressiv ist, etwa während er angreift: Ein Zombie hebt die Arme, ein Skelett zielt. Mit KI ändert sein Angriff das wieder. |
| `screaming` | 117 | Ob ein Enderman das Maul aufreißt und statt seiner üblichen Laute schreit. Mit KI ändert es sich, wenn er ein Ziel findet oder verliert. |
| `stared_at` | 118 | Ob ein Enderman bemerkt hat, dass ihn ein Spieler anstarrt. Mit KI endet das, wenn er sein Ziel verliert. |
| `charging` | 119 | Ob ein Plagegeist zustößt, ein Ghast gleich schießt oder ein Piglin oder Plünderer seine Armbrust spannt. Einschalten ändert nur das Aussehen des Mobs und startet keinen Angriff. |
| `spell` | 120 | Der Zauber, den ein Magier oder ein Illusionist zeigt: 0 keiner, 1 Plagegeister beschwören, 2 Fangzähne, 3 ein Schaf rot färben, 4 verschwinden, 5 blenden. Gezaubert wird dabei nichts. Mit KI setzt ihn das Ende des nächsten Zaubers auf 0. |
| `celebrating` | 121 | Ob eine Hexe, ein Illager oder ein Verwüster feiert, wie es Angreifer tun, wenn ein Dorf fällt. |
| `laser` | 122 | Ob der Laser eines Wächters an ist. 1 richtet ihn auf das Ziel des Wächters und ergibt `conflict`, solange er keines hat. |
| `portals` | 123 | Ob ein Wither durch Portale gehen kann. Das kann er nur, wenn du es einschaltest, und gespeichert wird es nicht. |
| `drinking_ticks` | 124 | Wie viele Ticks eine Hexe noch an ihrem Trank trinkt, 0 bis 32767, oder 0, wenn sie nicht trinkt. Setzen ergibt `conflict`, solange sie nicht trinkt. |
| `laser_ticks` | 125 | Seit wie vielen Ticks ein Wächter angreift, beginnend bei -10, und -10, wenn er nicht angreift. Sein Laser geht bei 0 an und trifft bei 80, bei einem Großwächter bei 60. Setzen ergibt `conflict`, solange er nicht angreift. |
| `dance_ticks` | 126 | Wie viele Ticks ein Piglin noch tanzt. Mit 0 hört er auf, mit 2147483647 tanzt er, bis du ihn stoppst. |
| `ticks_outside_raid` | 127 | Wie nah ein Angreifer daran ist, seinen Überfall zu verlassen, 0 bis 32767. Der Überfall zählt weiter, solange der Angreifer außerhalb eines Dorfs untätig ist, und lässt ihn bei 30 gehen. |
| `gone_in_peaceful` | 128 | Nur lesbar. Ob der Schwierigkeitsgrad Friedlich einen Mob dieser Art entfernt. |
| `moving` | 129 | Nur lesbar. Ob ein Wächter gerade irgendwohin schwimmt. |
| `active` | 130 | Nur lesbar. Ob ein Knarz aktiv ist. Das wird er, sobald ihn ein Spieler in der Nähe angesehen hat. |
| `drinking` | 131 | Nur lesbar. Ob eine Hexe einen Trank trinkt, auch im letzten Tick, wenn der Zähler schon auf null steht. |

### LiveSlot

Wo sich ein Stapel an einer Entität befindet.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `main_hand` | 0 | Haupthand. |
| `off_hand` | 1 | Nebenhand. |
| `feet` | 2 | Füße. |
| `legs` | 3 | Beine. |
| `chest` | 4 | Brust. |
| `head` | 5 | Kopf. |
| `body` | 6 | Körper, etwa für eine Pferderüstung. |
| `saddle` | 7 | Sattel. |
| `item` | 8 | Ein fallengelassener Gegenstand, der Gegenstand einer Anzeige oder eines Rahmens, der aufhebbare Stapel eines Pfeils oder Dreizacks, der Stapel eines kleinen oder großen Feuerballs oder das erste `item`-Feld eines Plugin-Typs. Vor 1.93 nur der fallengelassene Gegenstand und der Plugin-Typ: die anderen ergaben `bad_argument`. |

### LiveActKind

Was `live_act` macht.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `use_item_on` | 0 | Benutzt wie bei einem Rechtsklick zuerst den Block an der angegebenen Position und wendet dann den Stapel darauf an. |
| `use_item` | 1 | Benutzt den Stapel in der Luft. |
| `use_entity` | 2 | Interagiert mit der Entität und wendet dann den Stapel auf sie an. |
| `attack_entity` | 3 | Trifft die Entität. |
| `hit_block` | 4 | Beginnt wie bei einem Linksklick mit dem Blockabbau, ohne den Block zu entfernen. |
| `break_block` | 5 | Baut den Block mit dem Stapel ab (`ServerPlayerGameMode.destroyBlock`). |
| `place_only` | 6 | Benutzt den Stapel auf dem Block, ohne den Block zuerst zu benutzen. |
| `use_block` | 7 | Benutzt den Block mit dem Stapel über `useItemOn` und danach `useWithoutItem`. Unabhängig davon, ob der Spieler schleicht, folgt keine weitere Aktion. |
| `eat` | 8 | Lässt den Spieler `entity` sofort einen Gegenstand vom Stapel essen oder trinken (`finishUsingItem`). Bei Nahrung, die der Spieler nicht essen kann, und bei anderen Gegenständen als Speisen oder Getränken geschieht nichts. Nur `entity` und die Aktionsart werden gelesen. Reste, die nicht auf den Stapel passen, erhält der Spieler. |

### LiveMenuInput

Was ein Spieler im Menü eines Plugins getan hat, `ContainerInput`.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `pickup` | 0 | Slot angeklickt. |
| `quick_move` | 1 | Slot bei gedrückter Umschalttaste angeklickt. |
| `swap` | 2 | Zifferntaste oder Taste für die Nebenhand über einem Slot gedrückt. |
| `clone` | 3 | Slot mit der mittleren Maustaste angeklickt. |
| `throw` | 4 | Taste zum Fallenlassen über einem Slot gedrückt. |
| `quick_craft` | 5 | Über mehrere Slots gezogen. |
| `pickup_all` | 6 | Doppelklick auf einen Slot. |

### DataFolderKind

Art des Eintrags, auf den ein Pfad im Datenordner des Plugins verweist.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `file` | 0 | Eine Datei. |
| `folder` | 1 | Ein Ordner. |

### SoundCategory

Welcher Lautstärkeregler des Clients für einen Ton gilt.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `master` | 0 | Nur die Gesamtlautstärke. |
| `music` | 1 | Musik. |
| `record` | 2 | Plattenspieler und Notenblöcke. |
| `weather` | 3 | Wetter. |
| `block` | 4 | Blöcke. |
| `hostile` | 5 | Feindliche Kreaturen. |
| `neutral` | 6 | Freundliche Kreaturen. |
| `player` | 7 | Spieler. |
| `ambient` | 8 | Umgebungsgeräusche. |
| `voice` | 9 | Stimme und Sprache. |
| `ui` | 10 | Die Benutzeroberfläche. |

### ProjectilePhase

Was der Spieler mit dem Gegenstand vorhat.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `load` | 0 | Eine Armbrust laden. |
| `launch` | 1 | Eine Salve oder ein einzelnes Geschoss abfeuern. |

### FishingHookState

Was der Angelhaken gerade tut.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `flying` | 0 | Der Haken fliegt. |
| `hooked` | 1 | Der Haken hängt an einer Entität. |
| `bobbing` | 2 | Der Haken schwimmt im Wasser. |

### LiveRaidStatus

Wie es um den Überfall eines Angreifers steht.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `none` | 0 | In keinem Überfall. |
| `ongoing` | 1 | Noch im Gange. |
| `victory` | 2 | Die Spieler haben gewonnen. |
| `loss` | 3 | Die Angreifer haben gewonnen. |
| `stopped` | 4 | Abgebrochen. |

### QuitCause

Warum ein Spieler den Server verlassen hat.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `disconnected` | 0 | Die Gegenseite hat die Verbindung geschlossen oder der genaue Grund ist unbekannt. |
| `kicked` | 1 | Ein Rauswurf, eine Sperre oder der Entzug der Zugangsberechtigung beendete die Sitzung. |
| `timed_out` | 2 | Die Frist für das Lesen oder die Antwort auf ein Keep-alive lief ab. |
| `fault` | 3 | Das Lesen, Verarbeiten oder Kodieren eines Pakets ist fehlgeschlagen. |
| `server` | 4 | Der Server beendete die Sitzung aus einem anderen Grund, etwa wegen zu vieler Nachrichten. |
| `transferred` | 5 | Das Gateway gab den Spieler für den Wechsel auf einen anderen Server frei. |
| `replaced` | 6 | Dasselbe Konto hat sich erneut angemeldet, hier oder auf einem anderen Server des Netzwerks. |
| `idle` | 7 | Der Spieler war länger inaktiv, als der Server erlaubt. |

### FishingHookProgress

Eine Änderung, während der Angelhaken im Wasser schwimmt. In späteren Versionen können weitere hinzukommen.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `lured` | 0 | Ein Fisch nähert sich dem Haken. |
| `bite` | 1 | Ein Fisch beißt an. Der Angler kann ihn einholen. |
| `missed` | 2 | Der Fisch hat vor dem Einholen losgelassen. |

### HealSource

Was bei `entity_heal` die Gesundheit wiederherstellt. In späteren Versionen können weitere hinzukommen.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `regeneration` | 0 | Der Effekt Regeneration heilt die Entität. |
| `passive` | 1 | Ein Mob heilt sich von selbst. |
| `wither_spawn` | 2 | Ein Wither heilt sich beim Erscheinen. |
| `instant_effect` | 3 | Ein Soforteffekt stellt Gesundheit wieder her. |
| `peaceful` | 4 | Im Schwierigkeitsgrad Friedlich erhält ein Spieler Lebenspunkte zurück. |
| `food` | 5 | Ein Spieler heilt sich durch Nahrung oder Sättigung. |
| `interaction` | 6 | Ein Spieler füttert oder repariert einen Mob. |
| `wither_skull` | 7 | Ein Witherschädel tötet eine Entität und heilt den Schützen. |

### LiveExplodeFlag

Woraus `flags` bei `live_explode_with_source` besteht. Spätere Versionen können weitere ergänzen.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `include_source` | 1 | Die Explosion kann auch den Verursacher verletzen und wegstoßen. Die üblichen Schutzregeln gelten. |
| `require_owner` | 2 | Rechnet den Schaden von gezündetem TNT oder einem Geschoss dem in derselben Welt geladenen Besitzer zu. Fehlt der Besitzer, wird die Explosion abgelehnt. |

### PauseHold

Die zwei besonderen Werte für `ticks` bei `server_pause_hold`.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `release` | 0 | Beendet die Anforderung dieses Plugins. |
| `until_released` | 4294967295 | Gilt, bis das Plugin sie aufhebt. |

### NetPayloadKind

Anlass des Netzwerkaufrufs. In späteren Versionen können weitere Fälle hinzukommen, eine Eingabe mit einem dieser Fälle behält ihn aber.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `task_start` | 1 | Eine Konfigurationsaufgabe beginnt. Die Eingabe enthält die vom Client gemeldeten Kanäle, getrennt durch NUL-Bytes. |
| `task_reply` | 2 | Eine Konfigurationsaufgabe erhält den Kanal als Protokollstring, gefolgt von den Nutzdaten. |
| `login_declined` | 3 | Der Client hat eine Anmeldeanfrage abgelehnt. Die Eingabe ist leer. |
| `login_reply` | 4 | Der Client hat eine Anmeldeanfrage beantwortet. Die Nutzdaten können leer sein. |
| `config_payload` | 5 | Ein Kanal erhielt während der Konfiguration Nutzdaten außerhalb der laufenden Aufgabe seines Besitzers. |
| `play_payload` | 6 | Ein Kanal erhielt im Spiel Nutzdaten. |

### SoundFlag

Woraus `flags` von `SoundOptions` besteht. Eine Bitmenge.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `seed` | 1 | `seed` verwenden, auch null. |
| `inline` | 2 | Die vollständige Definition senden, auch wenn der Client den Sound unter einer ID kennt. |
| `range` | 4 | `range` verwenden. Erfordert `inline`. |

### StatisticEdit

Direkte Änderung einer Spielerstatistik.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `set` | 1 | Den Zähler durch einen nichtnegativen Wert ersetzen. |
| `increase` | 2 | Einen positiven Betrag addieren. |
| `decrease` | 3 | Einen positiven Betrag abziehen. |

### LootAdd

Woraus `flags` von `loot_table_add` besteht. Eine Bitmenge.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `data_packs` | 1 | Fügt die Pools auch dort hinzu, wo ein Datenpaket der Welt die Tabelle liefert. |

### LiveMobLink

Eine andere Entität, an die sich ein Mob hält oder hinter der er her ist, für `live_mob_link`.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `tongue_target` | 0 | Wonach die Zunge eines Froschs schnappt. |
| `caravan_head` | 1 | Das Lama, dem dieses Lama folgt. |
| `caravan_tail` | 2 | Nur lesbar. Das Lama, das diesem Lama folgt. |
| `school_leader` | 3 | Nur lesbar. Der Fisch, dem dieser Kabeljau, Lachs oder Tropenfisch folgt. |
| `target` | 4 | Nur lesbar. Hinter wem ein Mob her ist. |
| `wololo_target` | 5 | Das Schaf, das ein Magier mit seinem Zauber rot färbt. |
| `head_target` | 6 | Hinter wem der mittlere Kopf eines Withers her ist. Mit KI richtet ihn der nächste Tick wieder auf das eigene Ziel des Withers. |
| `left_head_target` | 7 | Hinter wem der linke Kopf eines Withers her ist. Mit KI schießt der Kopf, solange das Ziel in Sicht und höchstens 30 Blöcke entfernt ist, sonst lässt er ab. |
| `right_head_target` | 8 | Dasselbe für den rechten Kopf eines Withers. |

### LiveMobSpot

Ein Block, den sich ein Mob merkt, für `live_mob_spot`.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `jukebox` | 0 | Der Plattenspieler, zu dem ein Hilfsgeist tanzt. |
| `flight` | 1 | Der Block, auf den eine Fledermaus zufliegt. Oft sucht sie sich von selbst einen anderen. |
| `treasure` | 2 | Der Schatz, zu dem ein Delfin führt. Wird er gefüttert, sucht er beim Aufbruch einen neuen. |

### LiveRaidCount

Was `live_raid_set` an einem Überfall ändert.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `omen` | 0 | Seine Omenstufe, 0 bis 5. Über 1 gibt es eine Bonuswelle, und sobald sie gekommen ist, bleibt die Stufe über 1. |
| `waves` | 1 | Wie viele Wellen er vor der Bonuswelle hat, 1 bis 32767 und nicht weniger, als schon gekommen sind. Eine Welle nach der siebten hat wenige oder keine Angreifer, ebenso die Bonuswelle danach. |

### BlockCheck

Wie sich ein Blockzustand an einer Position verhalten würde, als Bits von `block_check`. Prüfe nur die Bits, die du brauchst, denn spätere Versionen können weitere setzen. Eine Bitmenge.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `survives` | 1 | Er kann dort bestehen, so wie eine Fackel auf Stein. Ob dort etwas anderes im Weg ist, zählt nicht. |
| `suffocates` | 2 | Wer mit dem Kopf darin steckt, erstickt. Eine Shulkerkiste muss dafür geschlossen sein. |

### RecipeStation

Welche Rezepte `live_station_preview` prüfen soll.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `furnace` | 0 | Schmelzen im Ofen. |
| `blast_furnace` | 1 | Schmelzen im Schmelzofen. |
| `smoker` | 2 | Räuchern im Räucherofen. |
| `campfire` | 3 | Garen am Lagerfeuer. |
| `stonecutter` | 4 | Alle passenden Rezepte für die Steinsäge in der Reihenfolge des Menüs. |
| `smithing` | 5 | Das erste passende Rezept für eine Umwandlung oder einen Rüstungsbesatz am Schmiedetisch. |
| `brewing` | 6 | Das erste Braurezept, das zur Flasche und zur Brauzutat passt. |

### FishingHookTimer

Der Countdown eines schwimmenden Hakens. Es läuft immer nur einer, und nur, solange der Haken im Wasser ist.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `none` | 0 | Es läuft kein Countdown. Ein schwimmender Haken bekommt seine nächste Wartezeit in seinem nächsten Tick im Wasser. |
| `wait` | 1 | Bis sich ein Fisch zu nähern beginnt. |
| `approach` | 2 | Bis der Fisch, der sich nähert, anbeißt. |
| `bite` | 3 | Bis der Fisch entkommt. So lange kann der Angler ihn einholen. |

### PlayerView

Was der Client eines Spielers über einen anderen Spieler oder eine Entität erfährt, für `player_set_view`. Spätere Versionen können weitere Werte ergänzen.

| Wert | Zahl | Bedeutung |
| --- | --- | --- |
| `shown` | 0 | Wie ohne das Plugin. |
| `unlisted` | 1 | Ein Spieler, der nicht in der Tab-Liste steht, in der Welt aber weiterhin zu sehen ist. |
| `hidden` | 2 | Wird überhaupt nicht angezeigt. Ein Spieler fehlt auch in der Tab-Liste und auf der Ortungsleiste. |
| `hidden_unlisted` | 3 | Ausgeblendet und zusätzlich aus der Tab-Liste entfernt. Nur für Spieler. |

## Layouts {#layouts}

Layouts sind feste Datensätze in Little-Endian-Reihenfolge, die in C, Calx und WASM identisch sind. Offsets und Größen sind in Byte angegeben.

### Uuid

Eine UUID in zwei Hälften, wie sie die Java-Klasse `UUID` speichert. 16 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `most` | `u64` | 0 | Die höherwertigen 64 Bits. |
| `least` | `u64` | 8 | Die niederwertigen 64 Bits. |

### BlockPos

Eine Blockposition. 12 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `x` | `i32` | 0 | X. |
| `y` | `i32` | 4 | Y. |
| `z` | `i32` | 8 | Z. |

### Vec3

Eine Position oder ein Vektor. 24 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | X. |
| `y` | `f64` | 8 | Y. |
| `z` | `f64` | 16 | Z. |

### Location

Eine Welt, eine Position und eine Rotation. 40 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Das Handle der Welt. |
| `x` | `f64` | 8 | X. |
| `y` | `f64` | 16 | Y. |
| `z` | `f64` | 24 | Z. |
| `yaw` | `f32` | 32 | Horizontaler Blickwinkel in Grad. |
| `pitch` | `f32` | 36 | Vertikaler Blickwinkel in Grad. |

### BlockBox

Ein quaderförmiger Blockbereich einschließlich beider Eckblöcke. Sammelpuffer enthalten pro Block einen Zustand als `u32`, sortiert nach Y, dann Z und zuletzt X. 24 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `min_x` | `i32` | 0 | Der kleinste X-Wert. |
| `min_y` | `i32` | 4 | Der kleinste Y-Wert. |
| `min_z` | `i32` | 8 | Der kleinste Z-Wert. |
| `max_x` | `i32` | 12 | Der größte X-Wert. |
| `max_y` | `i32` | 16 | Der größte Y-Wert. |
| `max_z` | `i32` | 20 | Der größte Z-Wert. |

### EntitySnapshot

Zustand der Entität zum Zeitpunkt des Aufrufs. 96 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Das Handle der Entität. |
| `kind` | `u64` | 8 | Das `registry_entry`-Handle des Entitätstyps. |
| `uuid_most` | `u64` | 16 | Die höherwertige Hälfte der UUID. |
| `uuid_least` | `u64` | 24 | Die niederwertige Hälfte der UUID. |
| `x` | `f64` | 32 | X. |
| `y` | `f64` | 40 | Y. |
| `z` | `f64` | 48 | Z. |
| `vx` | `f64` | 56 | Geschwindigkeit entlang der X-Achse in Blöcken pro Tick. |
| `vy` | `f64` | 64 | Geschwindigkeit entlang der Y-Achse in Blöcken pro Tick. |
| `vz` | `f64` | 72 | Geschwindigkeit entlang der Z-Achse in Blöcken pro Tick. |
| `yaw` | `f32` | 80 | Horizontaler Blickwinkel in Grad. |
| `pitch` | `f32` | 84 | Vertikaler Blickwinkel in Grad. |
| `health` | `f32` | 88 | Lebenspunkte oder 0 für eine nicht lebende Entität. |
| `flags` | `u32` | 92 | Bits: 1 am Boden, 2 schleicht, 4 sprintet, 8 brennt, 16 unsichtbar, 32 leuchtet, 64 lebende Entität, 128 Spieler. |

### PlayerInfo

Eintrag eines Spielers im Spielerverzeichnis zu Beginn des Ticks. 88 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | Das Handle des Spielers. |
| `world` | `u64` | 8 | Die Welt, in der sich der Spieler befindet. |
| `uuid_most` | `u64` | 16 | Die höherwertige Hälfte der UUID des Spielers. |
| `uuid_least` | `u64` | 24 | Die niederwertige Hälfte der UUID des Spielers. |
| `x` | `f64` | 32 | X. |
| `y` | `f64` | 40 | Y. |
| `z` | `f64` | 48 | Z. |
| `game_mode` | `u32` | 56 | Der `GameMode` des Spielers. |
| `ping_ms` | `u32` | 60 | Latenz des Spielers in Millisekunden. |
| `name_len` | `u32` | 64 | Anzahl der belegten Bytes in `name`. |
| `name` | `u8[16]` | 68 | Leer, wenn der Name nicht in 16 ASCII-Bytes passt. Mit `player_name` erhältst du den vollständigen Namen. |
| `reserved` | `u32` | 84 | Null. |

### ChunkSection

Ein Chunk-Abschnitt von 16x16x16 Blöcken. Die Laufzeit-IDs der Blockzustände und die Biomindizes werden einmal pro Abschnitt gemeinsam über die ABI übertragen. 16648 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `states` | `u32[4096]` | 0 | IDs der Blockzustände am Index `(y * 16 + z) * 16 + x`. |
| `biomes` | `u32[64]` | 16384 | Laufzeit-IDs der Biome pro 4x4x4-Zelle am Index `(y * 4 + z) * 4 + x`. |
| `non_air` | `u32` | 16640 | Anzahl der Blockzustände, die keine Luft sind. Der Host zählt sie beim Schreiben neu. |
| `reserved` | `u32` | 16644 | Null. |

### StageInfo

Die Chunk-Phase, an der ein Aufruf der Weltgenerierung arbeitet. 40 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Das Handle der Welt. |
| `dimension` | `u64` | 8 | Das `registry_entry`-Handle des Dimensionstyps. |
| `chunk_x` | `i32` | 16 | Die X-Koordinate des Chunks. |
| `chunk_z` | `i32` | 20 | Die Z-Koordinate des Chunks. |
| `min_y` | `i32` | 24 | Niedrigste Y-Koordinate eines Blocks in dieser Welt. |
| `height` | `i32` | 28 | Die Höhe der Welt in Blöcken. |
| `stage` | `u32` | 32 | Die Generierungsphase (`WorldgenStage`). |
| `reserved` | `u32` | 36 | Null. |

### Abilities

Die Fähigkeiten eines Spielers, wie Vanilla sie speichert und im Paket für Spielerfähigkeiten übermittelt. 12 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bits: 1 unverwundbar, 2 fliegt, 4 darf fliegen, 8 baut sofort (Kreativmodus). |
| `fly_speed` | `f32` | 4 | Fluggeschwindigkeit. Der Vanilla-Standardwert ist 0.05. |
| `walk_speed` | `f32` | 8 | Gehgeschwindigkeit. Der Vanilla-Standardwert ist 0.1. |

### BlockTickCall

Nutzdaten des `tick`- oder `random_tick`-Callbacks eines benutzerdefinierten Blocks nach dem 4-Byte-Callback-Bit oder Eingabedaten für `random_tick` des Providers nach der Operations-ID. 24 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Das Handle der Welt. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | Die Laufzeit-ID des Zustands dieses Blocks. |

### BlockNeighborCall

Der `neighbor`-Callback eines benutzerdefinierten Blocks nach dem 4-Byte-Callback-Bit. 40 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Das Handle der Welt. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | Die Laufzeit-ID des Zustands dieses Blocks. |
| `source` | `u64` | 24 | Das `registry_entry`-Handle des geänderten Blocks, wie es auch `neighborChanged` in Vanilla erhält. |
| `moved` | `u32` | 32 | 1, wenn ein Kolben den Block bewegt hat, sonst 0. |
| `orientation` | `u32` | 36 | Index der mit dem Update übermittelten Vanilla-Ausrichtung `Orientation` laut `getIndex`. Er liegt zwischen 0 und 47, wenn in der Welt `redstone_experiments` aktiv ist. Andernfalls gilt 4294967295, der Höchstwert von `u32`. |

### BlockEntityCall

Angaben zur Interaktion einer Entität mit einem benutzerdefinierten Block nach dem 4-Byte-Callback-Bit. 80 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Das Handle der Welt. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | Die Laufzeit-ID des Zustands dieses Blocks. |
| `entity` | `u64` | 24 | Das Handle der Entität, auch bei einer Spielerentität. |
| `by` | `u64` | 32 | Handle des Spielers, den die Entität darstellt oder der hinter ihr steht, sonst 0. |
| `side` | `u32` | 40 | Die getroffene Seite: 0 unten, 1 oben, 2 Norden, 3 Süden, 4 Westen, 5 Osten. |
| `reserved` | `u32` | 44 | Null. |
| `amount` | `f64` | 48 | Die Menge, deren Bedeutung vom jeweiligen Callback abhängt. |
| `at_x` | `f64` | 56 | X-Koordinate der Entität oder des Auftreffpunkts. |
| `at_y` | `f64` | 64 | Y-Koordinate der Entität oder des Auftreffpunkts. |
| `at_z` | `f64` | 72 | Z-Koordinate der Entität oder des Auftreffpunkts. |

### ItemUseCall

Daten zur Verwendung eines benutzerdefinierten Gegenstands nach dem 4-Byte-Callback-Bit. Danach folgt der verwendete Stapel in dem Format, das die Live-Funktionen erwarten. 32 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Das Handle der Welt. |
| `player` | `u64` | 8 | Das Handle des Spielers. |
| `hand` | `u32` | 16 | 0 für die Haupthand, 1 für die Nebenhand. |
| `remaining` | `i32` | 20 | Verbleibende Nutzungsdauer in Ticks. |
| `duration` | `i32` | 24 | Gesamte Nutzungsdauer in Ticks. |
| `reserved` | `u32` | 28 | Null. |

### ItemClickCall

Daten zu einem Menüklick, den ein benutzerdefinierter Gegenstand verarbeiten soll, nach dem 4-Byte-Callback-Bit. Es folgen der Stapel im Slot und der Stapel am Mauszeiger. Vor jedem Stapel steht seine Länge als `u32` in Little-Endian-Reihenfolge. 32 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Das Handle der Welt. |
| `player` | `u64` | 8 | Das Handle des Spielers. |
| `slot` | `u32` | 16 | Der Menü-Slot, der angeklickt wurde. |
| `button` | `u32` | 20 | 0 für die Primärtaste, 1 für die Sekundärtaste. |
| `changeable` | `u32` | 24 | 1, wenn der Spieler den Inhalt des Slots entnehmen und wieder hineinlegen darf (`allowModification`), sonst 0. |
| `reserved` | `u32` | 28 | Null. |

### ItemDispenseCall

Daten eines Werfers unmittelbar vor der Ausgabe eines benutzerdefinierten Gegenstands nach dem 4-Byte-Callback-Bit. Danach folgt der vollständige Stapel aus dem Slot. 32 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Das Handle der Welt. |
| `x` | `i32` | 8 | Die X-Koordinate des Werfers. |
| `y` | `i32` | 12 | Die Y-Koordinate des Werfers. |
| `z` | `i32` | 16 | Die Z-Koordinate des Werfers. |
| `side` | `u32` | 20 | Blickrichtung des Werfers in der Reihenfolge von `Direction`. |
| `slot` | `u32` | 24 | Der Slot des Werfers. |
| `reserved` | `u32` | 28 | Null. |

### BlockUseCall

Der `use`-Callback eines benutzerdefinierten Blocks nach dem 4-Byte-Callback-Bit. 72 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Das Handle der Welt. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | Die Laufzeit-ID des Zustands dieses Blocks. |
| `player` | `u64` | 24 | Das Handle des Spielers. |
| `hand` | `u32` | 32 | 0 für die Haupthand, 1 für die Nebenhand. |
| `face` | `u32` | 36 | Die angeklickte Blockseite: 0 unten, 1 oben, 2 Norden, 3 Süden, 4 Westen, 5 Osten. |
| `flags` | `u32` | 40 | Bits: 1 der Spieler schleicht, 2 der Spieler hält einen Gegenstand in dieser Hand. |
| `reserved` | `u32` | 44 | Null. |
| `hit_x` | `f64` | 48 | X-Koordinate des Klickpunkts. |
| `hit_y` | `f64` | 56 | Y-Koordinate des Klickpunkts. |
| `hit_z` | `f64` | 64 | Z-Koordinate des Klickpunkts. |

### BlockBreakCall

Der `break`-Callback eines benutzerdefinierten Blocks nach dem 4-Byte-Callback-Bit. 32 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Das Handle der Welt. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | Die Laufzeit-ID des Blockzustands vor dem Abbau. |
| `player` | `u64` | 24 | Das Handle des Spielers. |

### BlockPlaceCall

Der `place`-Callback eines benutzerdefinierten Blocks nach dem 4-Byte-Callback-Bit. 32 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Das Handle der Welt. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | Die Laufzeit-ID des Zustands dieses Blocks. |
| `old` | `u32` | 24 | Die Laufzeit-ID des ersetzten Blockzustands. |
| `moved` | `u32` | 28 | Die Bits von `BlockPlaceFlag` geben an, wie der Block platziert oder entfernt wurde. |

### EntityTickCall

Der `tick`-Callback einer benutzerdefinierten Entität nach dem 4-Byte-Callback-Bit. 48 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Das Handle der Entität. |
| `world` | `u64` | 8 | Das Handle der Welt. |
| `x` | `f64` | 16 | X. |
| `y` | `f64` | 24 | Y. |
| `z` | `f64` | 32 | Z. |
| `ticks` | `u32` | 40 | Alter in Ticks einschließlich des aktuellen Ticks. |
| `reserved` | `u32` | 44 | Null. |

### EntityInteractCall

Der `interact`-Callback einer benutzerdefinierten Entität nach dem 4-Byte-Callback-Bit. 56 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Das Handle der Entität. |
| `world` | `u64` | 8 | Das Handle der Welt. |
| `player` | `u64` | 16 | Das Handle des Spielers. |
| `hand` | `u32` | 24 | 0 für die Haupthand, 1 für die Nebenhand. |
| `flags` | `u32` | 28 | Bits: 1 der unten angegebene Punkt ist gesetzt, 2 der Spieler schleicht. |
| `x` | `f64` | 32 | X-Koordinate des Klickpunkts relativ zur Position der Entität. |
| `y` | `f64` | 40 | Y-Koordinate des Klickpunkts relativ zur Position der Entität. |
| `z` | `f64` | 48 | Z-Koordinate des Klickpunkts relativ zur Position der Entität. |

### EntityPhysicsCall

Der `physics`-Callback einer benutzerdefinierten Entität nach dem 4-Byte-Callback-Bit. Er läuft nach `tick`. Gib für eine Bewegung mit Kollisionsprüfung einen `Vec3` zurück. Ohne Antwort bleibt die Entität stehen. 72 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Das Handle der Entität. |
| `world` | `u64` | 8 | Das Handle der Welt. |
| `x` | `f64` | 16 | X. |
| `y` | `f64` | 24 | Y. |
| `z` | `f64` | 32 | Z. |
| `vx` | `f64` | 40 | Bewegung entlang der X-Achse in Blöcken pro Tick. |
| `vy` | `f64` | 48 | Bewegung entlang der Y-Achse in Blöcken pro Tick. |
| `vz` | `f64` | 56 | Bewegung entlang der Z-Achse in Blöcken pro Tick. |
| `flags` | `u32` | 64 | Bits: 1 die Entität steht auf dem Boden. |
| `reserved` | `u32` | 68 | Null. |

### EntityCollideCall

Der `collide`-Callback einer benutzerdefinierten Entität nach dem 4-Byte-Callback-Bit. Er meldet nur Überschneidungen und stößt keine Entitäten weg. 32 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Das Handle der Entität. |
| `world` | `u64` | 8 | Das Handle der Welt. |
| `other` | `u64` | 16 | Das Handle der anderen Entität. |
| `other_kind` | `u64` | 24 | Der Typ der anderen Entität als `registry_entry`-Handle. |

### EntityHurtCall

Der `hurt`-Callback einer benutzerdefinierten Entität nach dem 4-Byte-Callback-Bit. Er läuft nach der Kampfverarbeitung. Bei 1 zählt der Treffer, bei 0 oder ausbleibender Antwort wird er ignoriert. 48 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Das Handle der Entität. |
| `world` | `u64` | 8 | Das Handle der Welt. |
| `damage_type` | `u64` | 16 | Das `registry_entry`-Handle der Schadensart. |
| `attacker` | `u64` | 24 | Das Handle des Angreifers oder 0, wenn es keinen gibt. |
| `amount` | `f32` | 32 | Der Schaden. |
| `reserved` | `u32` | 36 | Null. |
| `direct` | `u64` | 40 | Handle der Entität, die den Schaden direkt verursacht hat (`getDirectEntity`), etwa des Pfeils des Angreifers, oder 0, wenn es keine gibt. |

### WorldBorderState

Die tatsächliche Weltgrenze einer geladenen Welt. 40 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `center_x` | `f64` | 0 | X-Koordinate des Mittelpunkts in Blöcken. |
| `center_z` | `f64` | 8 | Z-Koordinate des Mittelpunkts in Blöcken. |
| `diameter` | `f64` | 16 | Aktueller Durchmesser in Blöcken. |
| `target` | `f64` | 24 | Zieldurchmesser in Blöcken. |
| `remaining_ticks` | `i64` | 32 | Verbleibende Ticks im aktuellen Übergang oder null. |

### DamageSource

Schadensquelle eines Treffers, wie sie den `combat`-Operationen übergeben wird. 56 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `damage_type` | `u64` | 0 | Das `registry_entry`-Handle der Schadensart. |
| `attacker` | `u64` | 8 | Handle der Entität, der der Schaden zugerechnet wird (`getEntity`), oder 0, wenn es keine gibt. |
| `direct` | `u64` | 16 | Handle der Entität, die den Schaden direkt verursacht hat (`getDirectEntity`), etwa eines Pfeils, oder 0, wenn es keine gibt. |
| `x` | `f64` | 24 | X-Koordinate der Schadensquelle (`getSourcePosition`), wenn in `flags` das Bit 512 gesetzt ist. |
| `y` | `f64` | 32 | Y-Koordinate der Schadensquelle. |
| `z` | `f64` | 40 | Z-Koordinate der Schadensquelle. |
| `flags` | `u32` | 48 | Bits aus den Tags der Schadensart: 1 umgeht Rüstung, 2 umgeht Effekte, 4 umgeht Resistenz, 8 umgeht Verzauberungen, 16 umgeht die Schadensabklingzeit, 32 Projektil, 64 Explosion, 128 kein Rückstoß, 256 Schaden hängt vom Schwierigkeitsgrad ab. Zusätzlich bedeutet 512, dass die Position der Schadensquelle bekannt ist. |
| `reserved` | `u32` | 52 | Null. |

### DamageIn

Eingabedaten der `combat`-Operation `damage` für die Schadensminderung durch Rüstung, Resistenz, Schutz und die Sonderregeln für Hexen. Vanilla hat die dafür benötigten Zufallswerte bereits ermittelt. 28 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | Schaden, der nach den Anpassungen bei der Schadensverarbeitung und der Berücksichtigung der Schadensabklingzeit auf die Rüstung trifft. |
| `armor` | `f32` | 4 | Rüstungswert des Opfers nach dem Verschleiß durch den Treffer. Er entspricht dem abgerundeten Attribut `armor`, auch wenn der Schaden die Rüstung umgeht. |
| `toughness` | `f32` | 8 | Wert des Attributs `armor_toughness` nach dem Verschleiß durch den Treffer. |
| `armor_share` | `f32` | 12 | Ist in `flags` das Bit 1 gesetzt, gibt dieser Wert den Schadensanteil an, den die Rüstung nach Anwendung der Waffeneffekte für `armor_effectiveness` abfängt. Der ermittelte Anteil liegt zwischen 0 und 1. Andernfalls gilt die Vanilla-Rüstungsformel. |
| `protection` | `f32` | 16 | Der für diesen Schaden ermittelte Schutzwert der verzauberten Ausrüstung. Der Wert ist 0, wenn Vanilla keinen Schutzwert ermittelt, etwa weil Resistenz den gesamten Schaden abgefangen hat. |
| `resistance` | `i32` | 20 | Verstärker des Resistenzeffekts oder -1, wenn der Effekt fehlt. |
| `flags` | `u32` | 24 | Bits: 1 `armor_share` enthält die Rüstungswirksamkeit für diese Waffe, 2 das Opfer ist eine Hexe, 4 das Opfer hat sich selbst verletzt, 8 die Schadensart gehört zu `#witch_resistant_to`. |

### CooldownIn

Eingabedaten der `combat`-Operation `invulnerability`: der Treffer und die Schadensabklingzeit des Opfers. 12 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | Schaden des Treffers nach den Anpassungen bei der Schadensverarbeitung. |
| `last_hurt` | `f32` | 4 | Schaden des Treffers, der die Abklingzeit ausgelöst hat (`lastHurt`). |
| `cooldown` | `i32` | 8 | Verbleibende Abklingzeit in Ticks, `invulnerableTime`. |

### CooldownOut

Rückgabewert der `combat`-Operation `invulnerability`. 8 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `outcome` | `u32` | 0 | Der Wert vom Typ `HitCooldown`. |
| `cooldown` | `i32` | 4 | Bei `full` die neu zu startende Abklingzeit von 0 bis 1200 Ticks. In Vanilla beträgt sie 20 Ticks. Andernfalls wird der Wert ignoriert. |

### KnockbackIn

Eingabedaten der `combat`-Operation `knockback` für den Rückstoß. Vanilla hat die Richtung bereits ermittelt. 48 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `strength` | `f64` | 0 | Stärke des Vanilla-Rückstoßes vor Abzug des Widerstands: 0.4 bei `hurt` und `sweep`, die Rückstoßstärke des Angriffs bei `attack`, 0.5 bei `shield` und sechs Zehntel des Waffenrückstoßes bei `projectile`. Bei `explosion` wird die Nähe zum Explosionszentrum mit dem von dort sichtbaren Anteil des Opfers und dem Rückstoßmultiplikator der Explosion multipliziert, den etwa eine Windladung festlegt. |
| `resistance` | `f64` | 8 | Rückstoßwiderstand des Opfers laut Attribut `knockback_resistance`. Bei `explosion` gilt stattdessen der Wert von `explosion_knockback_resistance` nach dem Explosionsschaden. |
| `x` | `f64` | 16 | X-Komponente des Richtungsvektors. Bei `hurt`, `attack`, `sweep` und `shield` ist dies wie bei `knockback` in Vanilla der nicht normierte horizontale Vektor, aus dessen Richtung der Stoß kommt. Bei `projectile` gilt die horizontale Bewegung des Pfeils, bei `explosion` der vom Zentrum wegweisende Einheitsvektor oder der Nullvektor. |
| `y` | `f64` | 24 | Y-Komponente des Richtungsvektors bei `explosion`, sonst 0. |
| `z` | `f64` | 32 | Z-Komponente des Richtungsvektors. |
| `kind` | `u32` | 40 | Die Rückstoßart (`KnockbackKind`). |
| `flags` | `u32` | 44 | Bits: 1 Vanilla hat die Richtung mit dem Zufallsgenerator des Opfers bestimmt. Das geschieht, wenn für die vorgegebene Richtung `x * x + z * z` unter 1.0E-5 liegt und trotz Widerstand ein Rückstoß verbleibt. |

### BlockPowerCall

Eingabedaten für `redstone_power` eines Blocks nach der 4-Byte-Operations-ID. 32 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Das Handle der Welt. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | Die Laufzeit-ID des Zustands dieses Blocks. |
| `face` | `u32` | 24 | Vanilla-Richtungsindex vom auslesenden Block zum abgefragten Block: unten, oben, Norden, Süden, Westen, Osten. |
| `direct` | `u32` | 28 | 0 für ein schwaches Signal (`getSignal`), 1 für ein direktes Signal (`getDirectSignal`). |

### BlockRuleAnswer

Rückgabewert der `block_rules`-Operationen `neighbor_changed` und `random_tick`. 8 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | Die Aktion vom Typ `BlockRuleAction`. |
| `state` | `u32` | 4 | Bei `set` die Laufzeit-ID des neuen Blockzustands. Andernfalls wird der Wert ignoriert. |

### FluidTickCall

Ein geplanter Flüssigkeits-Tick, der noch aktiv ist und zur aktuellen Flüssigkeit passt. 40 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Handle der Welt. |
| `x` | `i32` | 8 | X-Koordinate des Blocks. |
| `y` | `i32` | 12 | Y-Koordinate des Blocks. |
| `z` | `i32` | 16 | Z-Koordinate des Blocks. |
| `state` | `u32` | 20 | Laufzeit-ID des Blockzustands. |
| `fluid` | `u32` | 24 | Registry-ID der Flüssigkeit. |
| `amount` | `i32` | 28 | Flüssigkeitsmenge, 1 bis 8. |
| `flags` | `u32` | 32 | Bit 0: Quelle. Bei einer Menge von 8 ohne gesetztes Quellbit fällt die Flüssigkeit. |
| `reserved` | `u32` | 36 | Null. |

### FluidSpreadCall

Ziel für die Ausbreitung der Flüssigkeit während eines geplanten Flüssigkeits-Ticks. 56 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Handle der Welt. |
| `x` | `i32` | 8 | X-Koordinate des Ausgangspunkts. |
| `y` | `i32` | 12 | Y-Koordinate des Ausgangspunkts. |
| `z` | `i32` | 16 | Z-Koordinate des Ausgangspunkts. |
| `to_x` | `i32` | 20 | X-Koordinate des Ziels. |
| `to_y` | `i32` | 24 | Y-Koordinate des Ziels. |
| `to_z` | `i32` | 28 | Z-Koordinate des Ziels. |
| `state` | `u32` | 32 | Laufzeit-ID des Blockzustands am Ausgangspunkt. |
| `to_state` | `u32` | 36 | Laufzeit-ID des Blockzustands am Ziel. |
| `fluid` | `u32` | 40 | Registry-ID der vorgeschlagenen Flüssigkeit. |
| `amount` | `i32` | 44 | Vorgeschlagene Flüssigkeitsmenge. |
| `flags` | `u32` | 48 | Bit 0: vorgeschlagene Quelle. |
| `direction` | `u32` | 52 | Richtung: 0 unten, 2 Norden, 3 Süden, 4 Westen, 5 Osten. |

### FluidTickAnswer

Entscheidung für einen geplanten Flüssigkeits-Tick. 20 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | 0 Vanilla-Verhalten, 1 beibehalten, 2 überschreiben. Nur beim Überschreiben werden die übrigen Felder ausgewertet. |
| `drop_off` | `i32` | 4 | Mengenverlust pro Block, 1 bis 8. |
| `slope` | `i32` | 8 | Maximale Suchweite für ein Gefälle, 1 bis 4. |
| `delay` | `i32` | 12 | Grundverzögerung von 1 bis 1200 Ticks. Der Lava-Multiplikator von Vanilla gilt weiterhin. |
| `converts` | `u32` | 16 | 0 oder 1 gibt an, ob zwei benachbarte Quellen eine neue Quelle bilden können. |

### Merchant

Zustand des Händlers, dessen Handelsmenü ein Spieler geöffnet hat, zum Zeitpunkt des Aufrufs. 24 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Das Handle der Händlerentität. |
| `xp` | `i32` | 8 | Handelserfahrung des Dorfbewohners, bei einem fahrenden Händler 0. |
| `level` | `i32` | 12 | Stufe des Dorfbewohners von 1 bis 5, bei einem fahrenden Händler 0. |
| `flags` | `u32` | 16 | Bits: 1 Dorfbewohner statt fahrender Händler, 2 hat einen Arbeitsplatz. |
| `reserved` | `u32` | 20 | Null. |

### FoodStatus

Hungerpunkte und Sättigung eines Spielers. 8 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `food` | `i32` | 0 | Hungerpunkte von 0 bis 20. |
| `saturation` | `f32` | 4 | Sättigung von 0 bis zur Anzahl der Hungerpunkte. |

### Aabb

Ein durch zwei Eckpunkte definierter Quader. 48 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `min_x` | `f64` | 0 | Der kleinste X-Wert. |
| `min_y` | `f64` | 8 | Der kleinste Y-Wert. |
| `min_z` | `f64` | 16 | Der kleinste Z-Wert. |
| `max_x` | `f64` | 24 | Der größte X-Wert. |
| `max_y` | `f64` | 32 | Der größte Y-Wert. |
| `max_z` | `f64` | 40 | Der größte Z-Wert. |

### LiveWorld

Zeit, Wetter und Höhe einer Welt. 64 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `game_time` | `i64` | 0 | Bisherige Laufzeit der Welt in Ticks (`getGameTime`). |
| `day_time` | `i64` | 8 | Uhrzeit der Welt in Ticks, in der Oberwelt `getOverworldClockTime`. |
| `seed` | `i64` | 16 | Startwert der Weltgenerierung (Seed). |
| `rain` | `f32` | 24 | Regenstärke von 0 bis 1. |
| `thunder` | `f32` | 28 | Gewitterstärke von 0 bis 1. |
| `min_y` | `i32` | 32 | Unterste Blockebene der Welt. |
| `height` | `i32` | 36 | Höhe der Welt in Blöcken. |
| `sea_level` | `i32` | 40 | Meeresspiegel der Welt. |
| `sky_darken` | `i32` | 44 | Verdunkelung des Himmels im Vergleich zum Mittag (`getSkyDarken`). |
| `difficulty` | `u32` | 48 | Schwierigkeitsgrad: 0 friedlich, 1 leicht, 2 normal, 3 schwer. |
| `flags` | `u32` | 52 | Bits: 1 Regen, 2 Gewitter, 4 Welt mit Himmel, 8 Welt mit Decke, 16 Wasser verdunstet, 32 Zeit läuft, 64 Server-Ticks pausiert. Für die Spielregeln gelten 128 `block_drops`, 256 `water_source_conversion`, 512 `lava_source_conversion`, 1024 `entity_drops` und 2048 `mob_griefing`. Das Bit 4096 steht für das Experiment `minecart_improvements` (`useExperimentalMovement`). |
| `tick_rate` | `f32` | 56 | Ticks pro Sekunde, normalerweise 20. |
| `max_entity_cramming` | `i32` | 60 | Die Spielregel `max_entity_cramming`. |

### LiveMap

Kartendaten. 32 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Das Handle der zugehörigen Welt oder 0, wenn sie nicht geöffnet ist. |
| `center_x` | `i32` | 8 | X-Koordinate des Kartenmittelpunkts. |
| `center_z` | `i32` | 12 | Z-Koordinate des Kartenmittelpunkts. |
| `scale` | `u32` | 16 | Maßstabsstufe von 0 bis 4. Die Breite eines Pixels in Blöcken ergibt sich, indem man 1 um die angegebene Anzahl von Bits nach links verschiebt. |
| `counted` | `i32` | 20 | Anzahl der Markierungen, die für das Kartenlimit zählen (`trackCount`). Bei Überschreitung des Limits von 256 fügt Vanilla kein weiteres Banner hinzu (`isTrackedCountOverLimit`). |
| `flags` | `u32` | 24 | Bits: 1 Karte gesperrt, 2 Karte zeigt ihre Träger und Rahmen an, 4 Anzeige auch bei beliebiger Entfernung. |
| `reserved` | `u32` | 28 | Null. |

### LivePortalExit

Wohin ein Portal führt. 40 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Das Handle der Welt. |
| `x` | `f64` | 8 | X. |
| `y` | `f64` | 16 | Y. |
| `z` | `f64` | 24 | Z. |
| `yaw` | `f32` | 32 | Drehwinkel in Grad. |
| `reserved` | `u32` | 36 | Null. |

### LiveHit

Schnittpunkt einer Strecke mit einem Block. 48 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | X-Koordinate des Treffpunkts oder bei einem Fehlschlag des Streckenendes. |
| `y` | `f64` | 8 | Y-Koordinate des Treffpunkts oder bei einem Fehlschlag des Streckenendes. |
| `z` | `f64` | 16 | Z-Koordinate des Treffpunkts oder bei einem Fehlschlag des Streckenendes. |
| `block_x` | `i32` | 24 | Die X-Koordinate des Blocks. |
| `block_y` | `i32` | 28 | Die Y-Koordinate des Blocks. |
| `block_z` | `i32` | 32 | Die Z-Koordinate des Blocks. |
| `side` | `u32` | 36 | Die getroffene Seite: 0 unten, 1 oben, 2 Norden, 3 Süden, 4 Westen, 5 Osten. |
| `hit` | `u32` | 40 | 1, wenn die Strecke einen Block trifft, sonst 0. |
| `inside` | `u32` | 44 | 1, wenn die Strecke innerhalb des Blocks beginnt, sonst 0. |

### LiveEntity

Aktueller Zustand der Entität. 248 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Das Handle der Entität. |
| `kind` | `u64` | 8 | Das `registry_entry`-Handle des Entitätstyps. |
| `uuid_most` | `u64` | 16 | Die höherwertige Hälfte der UUID. |
| `uuid_least` | `u64` | 24 | Die niederwertige Hälfte der UUID. |
| `world` | `u64` | 32 | Die Welt, in der sie ist. |
| `vehicle` | `u64` | 40 | Die Entität, auf der sie reitet oder mitfährt, bei einem Teil eines Enderdrachens der zugehörige Drache, sonst 0. |
| `x` | `f64` | 48 | X. |
| `y` | `f64` | 56 | Y-Koordinate der Füße. |
| `z` | `f64` | 64 | Z. |
| `vx` | `f64` | 72 | Geschwindigkeit entlang der X-Achse in Blöcken pro Tick. Bei Spielern entspricht sie der letzten Bewegung. |
| `vy` | `f64` | 80 | Geschwindigkeit entlang der Y-Achse in Blöcken pro Tick. |
| `vz` | `f64` | 88 | Geschwindigkeit entlang der Z-Achse in Blöcken pro Tick. |
| `min_x` | `f64` | 96 | Kleinste X-Koordinate des Begrenzungsrahmens. |
| `min_y` | `f64` | 104 | Kleinste Y-Koordinate des Begrenzungsrahmens. |
| `min_z` | `f64` | 112 | Kleinste Z-Koordinate des Begrenzungsrahmens. |
| `max_x` | `f64` | 120 | Größte X-Koordinate des Begrenzungsrahmens. |
| `max_y` | `f64` | 128 | Größte Y-Koordinate des Begrenzungsrahmens. |
| `max_z` | `f64` | 136 | Größte Z-Koordinate des Begrenzungsrahmens. |
| `fall_distance` | `f64` | 144 | Die Fallstrecke in Blöcken. |
| `yaw` | `f32` | 152 | Horizontaler Blickwinkel in Grad. |
| `pitch` | `f32` | 156 | Vertikaler Blickwinkel in Grad. |
| `head_yaw` | `f32` | 160 | Horizontaler Drehwinkel des Kopfes in Grad. |
| `eye_height` | `f32` | 164 | Abstand zwischen Augen und Füßen der Entität in der Vertikalen. |
| `health` | `f32` | 168 | Lebenspunkte oder 0 für eine nicht lebende Entität. |
| `step_height` | `f32` | 172 | Maximale Stufenhöhe (`maxUpStep`). |
| `age` | `i32` | 176 | Alter in Ticks, bei einer Gegenstandsentität das Alter des Gegenstands. |
| `id` | `i32` | 180 | Netzwerk-ID der Entität. |
| `flags` | `u32` | 184 | Bits: 1 am Boden, 2 schleicht, 4 sprintet, 8 brennt, 16 unsichtbar, 32 leuchtet, 64 lebende Entität, 128 Spieler, 256 tot oder entfernt, 512 Gegenstandsentität, 1024 im Wasser, 2048 Jungtier oder Baby, 4096 ohne Schwerkraft, 8192 hat Passagiere, 16384 andere Entitäten kollidieren mit ihr, 32768 andere Entitäten schieben sie, 65536 Zuschauer, 131072 immun gegen Feuerschaden, 262144 Kolben ignorieren sie (`PushReaction.IGNORE_ENTITY`) und schieben alle anderen, 524288 bewegt sich durch Blöcke (`noPhysics`), 1048576 gleitet, 2097152 Augen unter Wasser, 4194304 in Lava, 8388608 Teil eines Enderdrachens. Schleichen verhindert auch das Abprallen. |
| `item` | `u32` | 188 | Laufzeit-ID des Gegenstands einer Gegenstandsentität, sonst 0. |
| `xo` | `f64` | 192 | X-Koordinate zu Beginn des letzten Ticks. |
| `yo` | `f64` | 200 | Y-Koordinate zu Beginn des letzten Ticks. |
| `zo` | `f64` | 208 | Z-Koordinate zu Beginn des letzten Ticks. |
| `leash_holder` | `u64` | 216 | Die Entität, die die Leine hält, oder 0. |
| `xxa` | `f32` | 224 | Eigenbewegung nach links (`xxa`). Der Wert ist 0 bei Entitäten ohne solche Bewegung und bei Spielern, deren Bewegung der Client steuert. |
| `zza` | `f32` | 228 | Eigenbewegung nach vorn (`zza`), analog zu `xxa`. |
| `step_base` | `f32` | 232 | Basiswert des Attributs für die Stufenhöhe, den `live_entity_set` festlegt. Bei Entitäten ohne Attribute gilt `step_height`. |
| `air` | `i32` | 236 | Der Luftvorrat in Ticks. |
| `no_action_time` | `i32` | 240 | Anzahl der Ticks, in denen ein Mob untätig war, `getNoActionTime`. |
| `category` | `u32` | 244 | Mob-Kategorie des Entitätstyps: 0 Monster, 1 Kreatur, 2 Umgebungskreatur, 3 Axolotl, 4 unterirdische Wasserkreatur, 5 Wasserkreatur, 6 Umgebungskreatur im Wasser, 7 Sonstiges. Alle Kategorien außer der ersten gelten als freundlich. |

### LivePlayer

Der aktuelle Zustand eines Spielers. 112 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | Das Handle des Spielers. |
| `entity` | `u64` | 8 | Das Handle der Spielerentität. |
| `connection` | `u64` | 16 | Das Handle der Spielerverbindung. |
| `world` | `u64` | 24 | Die Welt, in der sich der Spieler befindet. |
| `x` | `f64` | 32 | X. |
| `y` | `f64` | 40 | Y-Koordinate der Füße. |
| `z` | `f64` | 48 | Z. |
| `eye_y` | `f64` | 56 | Y-Koordinate der Augen. |
| `block_reach` | `f64` | 64 | Reichweite für Interaktionen mit Blöcken. |
| `entity_reach` | `f64` | 72 | Reichweite für Interaktionen mit Entitäten. |
| `yaw` | `f32` | 80 | Horizontaler Blickwinkel in Grad. |
| `pitch` | `f32` | 84 | Vertikaler Blickwinkel in Grad. |
| `game_mode` | `u32` | 88 | Der `GameMode` des Spielers. |
| `selected` | `u32` | 92 | Ausgewählter Hotbar-Slot, 0 bis 8. |
| `flags` | `u32` | 96 | Bits: 1 schleicht, 2 sprintet, 4 am Boden, 8 fliegt, 16 darf bauen, 32 verbraucht beim Platzieren keine Gegenstände, 64 unverwundbar, 128 schwimmt, 256 Linkshänder, 512 tot, 1024 verwendet einen Gegenstand, 2048 im Wasser. |
| `food` | `i32` | 100 | Hungerpunkte, 0 bis 20. |
| `levels` | `i32` | 104 | Erfahrungslevel. |
| `using_ticks` | `i32` | 108 | Verbleibende Nutzungsdauer des gehaltenen Gegenstands in Ticks. |

### LiveAct

Aktion, Ort und ausführende Person für `live_act`. 104 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | Die höherwertige Hälfte der UUID des Spielers, für den die Aktion ausgeführt wird, oder 0. |
| `owner_least` | `u64` | 8 | Die niederwertige Hälfte der UUID. |
| `entity` | `u64` | 16 | Die verwendete oder getroffene Entität oder 0. |
| `x` | `f64` | 24 | X-Koordinate der ausführenden Person. |
| `y` | `f64` | 32 | Y-Koordinate der Füße der ausführenden Person. |
| `z` | `f64` | 40 | Z-Koordinate der ausführenden Person. |
| `hit_x` | `f64` | 48 | X-Koordinate des Klickpunkts. |
| `hit_y` | `f64` | 56 | Y-Koordinate des Klickpunkts. |
| `hit_z` | `f64` | 64 | Z-Koordinate des Klickpunkts. |
| `yaw` | `f32` | 72 | Horizontale Blickrichtung in Grad. |
| `pitch` | `f32` | 76 | Blickwinkel nach unten in Grad. |
| `block_x` | `i32` | 80 | Die X-Koordinate des Blocks. |
| `block_y` | `i32` | 84 | Die Y-Koordinate des Blocks. |
| `block_z` | `i32` | 88 | Die Z-Koordinate des Blocks. |
| `kind` | `u32` | 92 | Ein Wert vom Typ `LiveActKind`. |
| `side` | `u32` | 96 | Blockseite: 0 unten, 1 oben, 2 Norden, 3 Süden, 4 Westen, 5 Osten. |
| `flags` | `u32` | 100 | Bits: 1 schleicht, 2 wie im Kreativmodus. |

### LiveMenuCall

Die Eingabe der Live-Aufrufe `menu_click`, `menu_button` und `menu_close`. 24 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | Das Handle des Spielers. |
| `window` | `u32` | 8 | Die von `live_menu_open` zurückgegebene Fensternummer. |
| `slot` | `i32` | 12 | Der angeklickte Slot oder -999 bei einem Klick außerhalb des Fensters. Bei `menu_button` die Schaltfläche. |
| `button` | `i32` | 16 | Die vom Client übermittelte Maustaste, der Hotbar-Slot oder die Phase des Ziehvorgangs. |
| `input` | `u32` | 20 | Ein Wert vom Typ `LiveMenuInput`. |

### LiveEntityCall

Beginn der Eingabe für Live-Aufrufe zu einer einzelnen Entität. 32 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | Das Handle der Entität. |
| `world` | `u64` | 8 | Das Handle der Welt. |
| `kind` | `u64` | 16 | Das `registry_entry`-Handle des Entitätstyps. |
| `source` | `u64` | 24 | Verursacher für `living_drops` oder 0. |

### ExperienceStatus

Die Erfahrung eines Spielers zu Beginn des Callbacks. 12 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `level` | `i32` | 0 | Aktuelles Erfahrungslevel. |
| `progress` | `f32` | 4 | Füllstand des Erfahrungsbalkens als Anteil des Fortschritts zum nächsten Level. |
| `total` | `i32` | 8 | Der gespeicherte `XpTotal`-Zähler, unabhängig von Level und Fortschritt. |

### WorldInfo

Eine geladene Welt und ihre Bauhöhe. 16 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Das Handle der Welt. |
| `min_y` | `i32` | 8 | Niedrigste Y-Koordinate eines Blocks. |
| `height` | `i32` | 12 | Höhe in Blöcken. Die höchste Y-Koordinate eines Blocks ist `min_y + height - 1`. |

### PluginLimits

Ressourcen, die ein Plugin auf diesem Server nutzen darf. 16 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `memory_bytes` | `u64` | 0 | Maximal zulässiger Speicherbedarf in Byte. Überschreitet ein Plugin diese Grenze, wird es gestoppt. |
| `stack_bytes` | `u64` | 8 | Maximal zulässiger Stackverbrauch pro Aufruf in Byte. Bei nativen Plugins steht hier 0, da sie den Stack des Servers verwenden. Aufrufe, die das Limit überschreiten, werden abgebrochen. |

### WorldState

Zeit, Wetter und Einstellungen einer geladenen Welt. 48 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `time` | `i64` | 0 | Laufzeit der Weltuhr in Ticks, ohne Uhr 0. |
| `day` | `i64` | 8 | Anzahl der Tage in `time` oder 0, wenn `day_length` den Wert 0 hat. |
| `dimension_type` | `u64` | 16 | Das `registry_entry`-Handle des zugehörigen Dimensionstyps. |
| `day_length` | `u32` | 24 | Ticks pro Tag nach der Uhr dieser Welt. In der Vanilla-Oberwelt sind es 24000, bei einer Uhr ohne Tageszyklus 0. |
| `moon_phase` | `u32` | 28 | 0 Vollmond, 1 abnehmender Dreiviertelmond, 2 letztes Viertel, 3 abnehmende Sichel, 4 Neumond, 5 zunehmende Sichel, 6 erstes Viertel, 7 zunehmender Dreiviertelmond. |
| `difficulty` | `u32` | 32 | 0 friedlich, 1 leicht, 2 normal, 3 schwer. |
| `flags` | `u32` | 36 | Bits von `WorldFlag`. |
| `reserved` | `u32[2]` | 40 | Null. |

### BlockInfo

Die Eigenschaften eines Blockzustands, unabhängig davon, wo er platziert ist. 96 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `block` | `u64` | 0 | Das `registry_entry`-Handle des Blocks. |
| `block_entity` | `u64` | 8 | Das `registry_entry`-Handle des Typs seiner Blockentität. 0 bei einem Block ohne Blockentität. |
| `fluid` | `u64` | 16 | Das `registry_entry`-Handle der enthaltenen Flüssigkeit, etwa Wasser in einem wassergefüllten Block. 0 ohne Flüssigkeit. |
| `state` | `u32` | 24 | Die abgefragte Laufzeit-ID des Blockzustands. |
| `default_state` | `u32` | 28 | Der Standardzustand des Blocks. |
| `flags` | `u32` | 32 | `BlockFlag`-Bits. |
| `push` | `u32` | 36 | Der Wert aus `PushReaction`. |
| `hardness` | `f32` | 40 | Wie lange der Abbau dauert. 1.5 bei Stein, 0 bei einem sofort abgebauten Block und -1 bei einem Block, der sich nicht abbauen lässt. |
| `blast_resistance` | `f32` | 44 | Wie gut der Block einer Explosion standhält. 6 bei Stein. |
| `light` | `u32` | 48 | Das abgegebene Licht von 0 bis 15. |
| `opacity` | `u32` | 52 | Wie viel Licht der Block vom durchfallenden Licht schluckt, von 0 bis 15. |
| `fluid_amount` | `u32` | 56 | Die enthaltene Flüssigkeitsmenge. 0 ohne Flüssigkeit, 8 bei einer Quelle oder einer fallenden Flüssigkeit. |
| `ignite_odds` | `u32` | 60 | Wie leicht benachbartes Feuer auf den Block übergreift. 0 für nie, 5 bei Brettern, 60 bei niedrigem Gras. |
| `burn_odds` | `u32` | 64 | Wie leicht benachbartes Feuer den Block verbrennt. 0 für nie, 20 bei Brettern. |
| `sturdy` | `u32` | 68 | Die Seiten, die einen Block tragen, der eine vollständige Fläche braucht, etwa einen Hebel, eine Leiter oder eine Wandfackel. Je Seite ein Bit: 1 unten, 2 oben, 4 Norden, 8 Süden, 16 Westen, 32 Osten. Eine stehende Fackel oder eine Laterne braucht nur die Mitte einer Fläche und kann daher auch auf einem Zaun stehen, der keine dieser Seiten hat. |
| `item` | `u64` | 72 | Das `registry_entry`-Handle des Gegenstands, der den Block platziert, etwa eine Fackel für eine Wandfackel und Weizenkörner für Weizen. 0 ohne einen solchen Gegenstand, etwa bei Feuer und Wasser. |
| `slipperiness` | `f32` | 80 | Wie weit etwas auf dem Block rutscht. 0.6 bei den meisten Blöcken, 0.98 bei Eis, 0.989 bei Blaueis. |
| `map_color` | `u32` | 84 | Die Grundfarbe auf Karten. 0 für keine, 1 für Gras und 12 für Wasser. Eine Karte speichert diesen Wert mal 4 plus die Schattierung von 0 bis 3. |
| `reserved` | `u32[2]` | 88 | Null. |

### TaskInfo

Eine ausstehende Aufgabe des aufrufenden Plugins. 56 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `task` | `u64` | 0 | Das Handle der Aufgabe. |
| `delay` | `u32` | 8 | Ticks bis zur Fälligkeit, 0 wenn bereits fällig. |
| `period` | `u32` | 12 | Ticks zwischen Ausführungen, 0 für eine einmalige Aufgabe. |
| `callback` | `u32` | 16 | Die Callback-Nummer. |
| `owner` | `u32` | 20 | Die Art des Besitzers als `TaskOwner`. |
| `uuid_most` | `u64` | 24 | Die höherwertige Hälfte der UUID des Spielers oder der Entität, 0 bei einem anderen Besitzer. |
| `uuid_least` | `u64` | 32 | Die niederwertige Hälfte der UUID des Spielers oder der Entität, 0 bei einem anderen Besitzer. |
| `world` | `u64` | 40 | Das Handle der Welt des Chunks, 0 bei einem anderen Besitzer und bei einer nicht geladenen Welt. |
| `chunk_x` | `i32` | 48 | Die X-Koordinate des Chunks, 0 bei einem anderen Besitzer. |
| `chunk_z` | `i32` | 52 | Die Z-Koordinate des Chunks, 0 bei einem anderen Besitzer. |

### DataFolderStat

Ergebnis von `data_folder_stat`. 24 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `size` | `u64` | 0 | Die Dateigröße in Bytes, 0 für einen Ordner. |
| `modified` | `i64` | 8 | Zeitpunkt der letzten Änderung in Millisekunden seit 1970. |
| `kind` | `u32` | 16 | Ein Wert vom Typ `DataFolderKind`. |
| `reserved` | `u32` | 20 | Null. |

### GameEventInfo

Wie der Server Empfänger über ein Spielereignis benachrichtigt. 8 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `range` | `i32` | 0 | Radius in Blöcken, in dem der Server Abschnitte mit Empfängern sucht. Jeder Empfänger prüft zusätzlich seine eigene Reichweite. |
| `frequency` | `i32` | 4 | Schwingungsfrequenz von 1 bis 15, oder 0 für ein Ereignis ohne Schwingungsfrequenz. |

### LiveRaider

Zugehörigkeit eines Angreifers zu einem Überfall in seiner Welt. 32 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Handle der Welt, in der die Überfall-ID gilt. |
| `raid` | `i32` | 8 | ID des Überfalls. Erst `raid_status` prüfen, da auch null eine gültige ID ist. |
| `wave` | `i32` | 12 | Die Welle, der sich der Angreifer angeschlossen hat, sonst null. |
| `raid_status` | `u32` | 16 | Ein `LiveRaidStatus`. `none`, wenn kein Überfall diesen Angreifer mitzählt. |
| `leader` | `u32` | 20 | 1, wenn er diese Welle anführt. Ein Patrouillenführer muss keine Welle anführen. |
| `active` | `u32` | 24 | 1, solange der Überfall läuft. Nach seinem Ende bleibt der Wert noch eine Weile 1. Ist das Zentrum des Überfalls nicht geladen, ist er 0. |
| `can_join` | `u32` | 28 | 1, wenn die Kreatur rekrutiert werden darf. Gesundheit, Leerlaufzeit und Position spielen ebenfalls eine Rolle. |

### BlockConditions

Blockzustand, Biom und Klima an einem geladenen Block. 24 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `biome` | `u64` | 0 | Handle des Registry-Eintrags für das an genau diesem Block ermittelte Biom. |
| `temperature` | `f32` | 8 | Temperatur nach Anwendung des Biommodifikators und der Höhenkorrektur für den Meeresspiegel dieser Welt. |
| `downfall` | `f32` | 12 | Niederschlagswert desselben Bioms, unabhängig vom aktuellen Wetter. |
| `state` | `u32` | 16 | Die Laufzeit-ID des Blockzustands. |
| `suffocating` | `u32` | 20 | 1, wenn der Block hier Ersticken verursacht, sonst 0. Bei einer Shulkerkiste muss der Deckel geschlossen sein. |

### LiveRayHit

Ein Treffer der Strecke auf einen Block oder eine Flüssigkeit. 48 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | Die X-Koordinate des Treffers. |
| `y` | `f64` | 8 | Die Y-Koordinate des Treffers. |
| `z` | `f64` | 16 | Die Z-Koordinate des Treffers. |
| `block_x` | `i32` | 24 | Die X-Koordinate der Zelle. |
| `block_y` | `i32` | 28 | Die Y-Koordinate der Zelle. |
| `block_z` | `i32` | 32 | Die Z-Koordinate der Zelle. |
| `side` | `u32` | 36 | Die getroffene Seite (0 unten, 1 oben, 2 Norden, 3 Süden, 4 Westen, 5 Osten). |
| `fluid` | `u32` | 40 | 1 für eine Flüssigkeit, 0 für einen Block. |
| `inside` | `u32` | 44 | 1, wenn der Punkt bei einem Tausendstel der ursprünglichen Strecke innerhalb der Form liegt, sonst 0. Bei 1 ist dieser Punkt der gemeldete Treffer. |

### WorldVoid

Schaden durch die Leere für Lebewesen in einer geladenen Welt. 16 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `offset` | `f64` | 0 | Höhe relativ zur unteren Baugrenze. Negative Werte legen die Grenze für den Schaden darunter. Der Standardwert ist -64. Schaden entsteht erst unterhalb dieser Schwelle. |
| `amount` | `f32` | 8 | Schaden pro Treffer vor den üblichen Schadensregeln. Bei null entfällt der Treffer. |
| `enabled` | `u32` | 12 | 1 bei aktiver Regel, sonst 0. |

### SoundOptions

Optionale Einstellungen für Klangvariante, Kodierung und Hörweite. Ungenutzte Felder auf null setzen. 16 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `seed` | `i64` | 0 | Mit Bit 1 diesen Startwert, auch null, verwenden, ohne eine Zufallszahl der Welt zu verbrauchen. |
| `range` | `f32` | 8 | Mit Bit 4 ein endlicher, nicht negativer Radius in Blöcken. Erfordert Bit 2. |
| `flags` | `u32` | 12 | Bits von `SoundFlag`: 1 für den Startwert, 2 für die vollständige Definition auch bei bekannter ID und 4 für eine feste Reichweite kombinieren. Andere Bits sind ungültig. |

### LiveProjectile

Aktueller Zustand des Projektils. Unbenutzte Felder sind null. Werte mit Vorzeichen werden wie gespeichert zurückgegeben, auch bei ungewöhnlichen Zählerständen. 48 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | Die oberen 64 Bit der Besitzer-UUID. `flags & 1` zeigt einen Besitzer auch bei einer UUID aus lauter Nullen an. |
| `owner_least` | `u64` | 8 | Die unteren 64 Bit der Besitzer-UUID. |
| `base_damage` | `f64` | 16 | Grundschaden von normalen Pfeilen und Spektralpfeilen. |
| `grounded_ticks` | `i32` | 24 | Zähler für das Verschwinden feststeckender Pfeile und Dreizacke. Er kann zurückgesetzt werden und misst kein Alter. |
| `glow_ticks` | `i32` | 28 | Dauer des Leuchtens in Ticks nach einem Treffer mit einem Spektralpfeil. |
| `family` | `u32` | 32 | 1 Pfeil, 2 Spektralpfeil, 3 Dreizack, 4 Wurfgeschoss (auch Angelhaken und Raketen), 5 Feuerkugel (auch Shulker-Geschosse). Spätere Versionen können Familien hinzufügen. |
| `flags` | `u32` | 36 | 1 Besitzer vorhanden, 2 Besitzer verlassen, 4 abgeschossen, 8 steckt fest (Pfeile und Dreizacke), 16 kritisch (nur Pfeile). |
| `pickup` | `i32` | 40 | Aufheben von Pfeilen und Dreizacken. 0 nie, 1 erlaubt, 2 nur im Kreativmodus. |
| `pierce` | `i32` | 44 | Durchschlagsstufe von normalen Pfeilen und Spektralpfeilen. |

### LiveArrowEdit

Ausgewählte Änderungen an einem normalen Pfeil oder Spektralpfeil. Nicht ausgewählte Werte werden ignoriert. 32 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `base_damage` | `f64` | 0 | Endlicher Wert von 0 bis einschließlich 2147483647. |
| `fields` | `u32` | 8 | Kombiniere 1 Aufheben, 2 kritisch, 4 Durchschlag, 8 Grundschaden und 16 Leuchtdauer. Wähle mindestens ein Feld und setze keine weiteren Bits. |
| `pickup` | `i32` | 12 | 0 nie, 1 erlaubt, 2 nur im Kreativmodus. |
| `critical` | `u32` | 16 | 0 aus, 1 ein. |
| `pierce` | `i32` | 20 | Durchschlagsstufe von 0 bis 127. |
| `glow_ticks` | `i32` | 24 | Mindestens 0 Ticks, nur für Spektralpfeile. |
| `reserved` | `u32` | 28 | Muss auch dann null sein, wenn andere Felder ignoriert werden. |

### LiveConversion

Ein Umwandlungsvorgang bei einer lebenden Kreatur. Auch bei einem laufenden Countdown können noch null Ticks übrig sein. 32 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `player_most` | `u64` | 0 | Obere Hälfte der UUID des Spielers, dem die Heilung zugerechnet wird, oder null. |
| `player_least` | `u64` | 8 | Untere Hälfte der UUID des Spielers, dem die Heilung zugerechnet wird, oder null. |
| `elapsed` | `i32` | 16 | Anzahl der Ticks unter dem Einfluss von Wasser, Pulverschnee oder Zombifizierung. Bei Heilung null. Nach dem Zurücksetzen ist auch -1 möglich. |
| `remaining` | `i32` | 20 | Verbleibende Ticks des Countdowns, bei Inaktivität oder Zombifizierung -1. |
| `flags` | `u32` | 24 | Bits 1 aktiv, 2 immun gegen Zombifizierung, 4 KI deaktiviert, 8 Spieler für die Heilung eingetragen, 16 den auslösenden Bedingungen ausgesetzt. Bei der Zombifizierung bedeutet aktiv, dass die Kreatur hier gerade die Bedingungen erfüllt. |
| `reserved` | `u32` | 28 | Null. |

### LiveConversionEdit

Ändert die ausgewählten Felder eines Umwandlungsvorgangs. Alle übrigen Felder müssen null sein. 24 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `player_most` | `u64` | 0 | Obere Hälfte der UUID des Spielers, dem die Heilung zugerechnet wird. |
| `player_least` | `u64` | 8 | Untere Hälfte der UUID des Spielers, dem die Heilung zugerechnet wird. |
| `ticks` | `i32` | 16 | Ticks des Countdowns, -1 zum Anhalten und Zurücksetzen der Einwirkzeit oder 0 bis 300 verstrichene Ticks bei der Zombifizierung. |
| `fields` | `u32` | 20 | Bits 1 Ticks setzen, 2 Spieler für die Heilung eintragen oder entfernen, 4 Spieler eingetragen, 8 Immunität setzen, 16 immun, 32 Heilung lautlos starten. Der Spieler bleibt nur bei laufendem Heilungs-Countdown eingetragen. |

### LiveMobTimer

Ein Timer einer Kreatur. Was die Ticks messen, hängt vom Timer ab. 8 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `ticks` | `i32` | 0 | Verbleibende Lebenszeit eines Plagegeists, bisherige Lebenszeit einer Endermite oder Wartezeit bis zur nächsten Verdopplung eines Hilfsgeists, jeweils in Ticks. |
| `flags` | `u32` | 4 | Bits 1 Timer vorhanden, 2 Persistenz erforderlich, 4 Hilfsgeist bereit zur Verdopplung, 8 KI deaktiviert. Ein Plagegeist ohne Zeitlimit meldet null Ticks und lässt Bit 1 frei. |

### LiveCreeperFuse

Zündstand eines Creepers vor dem nächsten Tick. 24 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `elapsed` | `i32` | 0 | Anzahl der Ticks, die der Creeper bereits anschwillt. Bei kurzer Zündzeit kann der Wert nach einem Sturz negativ sein. |
| `duration` | `i32` | 4 | Anzahl der Ticks, bei der der Creeper explodiert. |
| `radius` | `i32` | 8 | Grundradius der Explosion vor der Verdopplung durch Aufladung. |
| `direction` | `i32` | 12 | Gibt an, ob der Creeper anschwillt oder abschwillt. |
| `flags` | `u32` | 16 | Bits 1 gezündet, 2 aufgeladen, 4 KI deaktiviert. |
| `reserved` | `u32` | 20 | Null. |

### LiveCreeperEdit

Ändert den Zündstand eines Creepers direkt. Ausgelassene Felder müssen null sein. 16 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `elapsed` | `i32` | 0 | Verstrichene Ticks von null bis einschließlich der neuen Zünddauer. |
| `duration` | `i32` | 4 | Zünddauer von 1 bis 32767 Ticks. |
| `radius` | `i32` | 8 | Grundradius von 0 bis 64. |
| `fields` | `u32` | 12 | Bits 1 verstrichene Zeit setzen, 2 Dauer setzen, 4 Radius setzen, 8 Zündung setzen, 16 gezündet, 32 Ladung setzen, 64 aufgeladen. Beim Löschen der Zündung beginnt der Creeper abzuschwellen. |

### LiveBeeTimers

Zähler und Flags einer Biene vor dem nächsten Tick. 24 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `without_nectar` | `i32` | 0 | Ticks ohne Nektar seit der Bestäubung. |
| `hive_delay` | `i32` | 4 | Ticks, bis die Biene in einen Bienenstock darf. |
| `crops` | `i32` | 8 | Anzahl der Nutzpflanzen, die die Biene seit der Bestäubung wachsen ließ. |
| `since_sting` | `i32` | 12 | Ticks seit dem Stich der Biene. |
| `anger_ticks` | `i32` | 16 | Verbleibende Wut in Ticks, höchstens 2147483647. |
| `flags` | `u32` | 20 | Bits 1 trägt Nektar, 2 hat gestochen, 4 rollt sich, 8 bestäubt, 16 KI deaktiviert. |

### LiveBeeEdit

Ändert Zähler und Flags einer Biene zusammen. Nicht ausgewählte Felder müssen null sein. 24 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `without_nectar` | `i32` | 0 | Ticks ohne Nektar, mindestens null. Gib null an, wenn die Biene anschließend Nektar trägt. |
| `hive_delay` | `i32` | 4 | Wartezeit vor dem Eintritt in einen Bienenstock, mindestens null. |
| `crops` | `i32` | 8 | Anzahl der Nutzpflanzen, mindestens null. |
| `since_sting` | `i32` | 12 | Ticks seit dem Stich, von 0 bis 1200. |
| `anger_ticks` | `i32` | 16 | Dauer der Wut in Ticks, mindestens null. Null beendet die Wut, und eine Biene mit KI gibt ihr Ziel im nächsten Tick auf. |
| `fields` | `u32` | 20 | Bits 1 Ticks ohne Nektar setzen, 2 Wartezeit am Stock setzen, 4 Anzahl der Nutzpflanzen setzen, 8 Ticks seit dem Stich setzen, 16 Wut setzen, 32 Nektarstatus setzen, 64 trägt Nektar, 128 Stichstatus setzen, 256 hat gestochen. |

### LiveRaid

Ein Überfall in einer Welt. 64 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `ticks` | `i64` | 0 | Seit wie vielen Ticks er läuft. |
| `id` | `i32` | 8 | Seine ID in seiner Welt. Auch null ist möglich. |
| `raid_status` | `u32` | 12 | Ein `LiveRaidStatus`. |
| `x` | `i32` | 16 | X seines Zentrums. |
| `y` | `i32` | 20 | Y seines Zentrums. |
| `z` | `i32` | 24 | Z seines Zentrums. |
| `omen` | `i32` | 28 | Seine Omenstufe, 0 bis 5. |
| `waves` | `i32` | 32 | Wie viele Wellen er vor der Bonuswelle hat. |
| `spawned` | `i32` | 36 | Wie viele Wellen schon gekommen sind, die Bonuswelle eingeschlossen. |
| `raiders` | `i32` | 40 | Wie viele Angreifer er hat. |
| `heroes` | `i32` | 44 | Wie viele Spieler `live_raid_heroes` liefert. |
| `health` | `f32` | 48 | Die Gesundheit seiner geladenen Angreifer zusammen. |
| `started` | `u32` | 52 | 1, sobald seine ersten Wellen kommen. |
| `active` | `u32` | 56 | 1, solange sein Zentrum geladen ist. |
| `bonus` | `u32` | 60 | 1, wenn er eine Bonuswelle hat. |

### BlockSignals

Die Redstone-Signale an einem Block. Jedes Feld hat 4 Bit je Seite mit Werten von 0 bis 15: unten in den niedrigsten 4, dann oben, Norden, Süden, Westen und Osten. 16 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `received` | `u32` | 0 | Was der Block auf der jeweiligen Seite diesem Block gibt. |
| `direct` | `u32` | 4 | Womit der Block auf der jeweiligen Seite diesen direkt versorgt, so wie ein Verstärker den Block vor sich. |
| `given` | `u32` | 8 | Was dieser Block dem Block auf der jeweiligen Seite gibt. |
| `dust` | `u32` | 12 | Die Stärke des Redstone-Staubs auf der jeweiligen Seite, 0 bei jedem anderen Block. |

### ServerPlaySettings

Spieleinstellungen des Servers. Für jeden Schalter bedeutet 1 an und 0 aus. 88 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `view_distance` | `i32` | 0 | Eingestellte Sichtweite in Chunks. |
| `active_view_distance` | `i32` | 4 | Vom Server verwendete Sichtweite einschließlich eines erzwungenen Radius. |
| `simulation_distance` | `i32` | 8 | Simulationsdistanz in Chunks. |
| `idle_minutes` | `i32` | 12 | Zeitlimit für Inaktivität in Minuten. |
| `pause_seconds` | `i32` | 16 | Sekunden bis zur Pause, wenn der Server leer ist. |
| `spawn_radius` | `i32` | 20 | Schutzradius um den Spawnpunkt in Blöcken. |
| `max_world_size` | `i32` | 24 | Absolute Grenze der Weltbarriere in Blöcken. |
| `max_chained_updates` | `i32` | 28 | Höchstzahl verketteter Aktualisierungen benachbarter Blöcke. |
| `entity_range_percent` | `i32` | 32 | Übertragungsreichweite für Objekte in Prozent. |
| `game_mode` | `i32` | 36 | Aktueller Standardspielmodus (`GameMode`). |
| `difficulty` | `i32` | 40 | Schwierigkeit von 0 (Friedlich) bis 3 (Schwer). |
| `allow_flight` | `u32` | 44 | Fliegen erlauben. |
| `force_game_mode` | `u32` | 48 | Beim Beitritt den Standardspielmodus erzwingen. |
| `hardcore` | `u32` | 52 | Hardcore-Modus. |
| `generate_structures` | `u32` | 56 | Bauwerke erzeugen. |
| `hide_online_players` | `u32` | 60 | Spieler, die online sind, in Statusantworten ausblenden. |
| `accept_transfers` | `u32` | 64 | Transfers zulassen. |
| `use_allowlist` | `u32` | 68 | Zulassungsliste verwenden. |
| `enforce_allowlist` | `u32` | 72 | Spieler bei Änderungen an der Zulassungsliste erneut überprüfen. |
| `secure_profiles` | `u32` | 76 | Eingestellter Wert von `enforce-secure-profile`. |
| `status_replies` | `u32` | 80 | Statusanfragen beantworten. |
| `log_ips` | `u32` | 84 | Netzwerkadressen protokollieren. |

### LoadedChunkCounts

Zählwerte für die vollständig geladenen Chunks einer Welt. 20 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `chunks` | `u32` | 0 | Anzahl der vollständig geladenen Chunks. |
| `block_entities` | `u32` | 4 | Anzahl der verschiedenen Positionen von Blockentitäten, einschließlich derjenigen, die noch auf das Laden warten. |
| `pending` | `u32` | 8 | Wie viele dieser Positionen noch auf das Laden warten. |
| `tickers` | `u32` | 12 | Wie vielen Positionen ein Ticker zugeordnet ist. |
| `eligible` | `u32` | 16 | Wie viele zugeordnete Ticker die Prüfungen für Chunk, Weltgrenze und Quarantäne bestehen. Ein Ticker kann trotzdem ruhen. |

### MiningPreview

Wie der Gegenstand in der Hand einen Block abbaut. Berechtigung, Reichweite und Beute werden nicht geprüft. 32 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `state` | `u32` | 0 | Der für die Berechnung verwendete Blockzustand. |
| `base_speed` | `f32` | 4 | Die Geschwindigkeit laut Werkzeugregeln vor Anwendung der Spielermodifikatoren. |
| `speed` | `f32` | 8 | Die Geschwindigkeit unter Berücksichtigung von Attributen, Effekten, Aufenthalt im Wasser und Bodenkontakt. |
| `progress` | `f32` | 12 | Der Abbaufortschritt pro Tick im Überlebensmodus von null bis eins. Bei unzerstörbaren Blöcken ist er null. |
| `damage_per_block` | `i32` | 16 | Der Haltbarkeitsverlust laut Werkzeugkomponente oder -1, wenn sie fehlt. |
| `needs_tool` | `u32` | 20 | Eins, wenn der Block nur mit dem richtigen Werkzeug Gegenstände fallen lässt. |
| `correct_for_drops` | `u32` | 24 | Eins, wenn die erste passende Regel, die über die Eignung des Werkzeugs entscheidet, das Fallenlassen von Gegenständen erlaubt. |
| `creative` | `u32` | 28 | Eins, wenn die Werkzeugkomponente das Abbauen von Blöcken im Kreativmodus erlaubt. |

### LivingRecovery

Pfeile, Stacheln und Schutz vor wiederholten Treffern bei einer lebenden Entität. Die Zeiten laufen in Ticks dieser Entität ab. 24 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `arrows` | `i32` | 0 | Anzahl der Pfeile, die im Körper stecken. |
| `arrow_ticks` | `i32` | 4 | Ticks, bis sich ein Pfeil löst. Bei null beginnt ein neuer Countdown, wenn noch Pfeile im Körper stecken. |
| `stingers` | `i32` | 8 | Anzahl der Bienenstacheln, die im Körper stecken. |
| `stinger_ticks` | `i32` | 12 | Ticks, bis sich ein Stachel löst. Bei null beginnt ein neuer Countdown, wenn noch Stacheln im Körper stecken. |
| `damage_cooldown` | `i32` | 16 | Verbleibende Abklingzeit für Schaden in Ticks. |
| `last_hurt` | `f32` | 20 | Schadensschwelle für einen erneuten Treffer. Sie kann vom tatsächlichen Verlust an Gesundheit abweichen. |

### RecoveryPatch

Änderungen an der Erholung einer lebenden Entität, die gemeinsam angewendet werden. Lass nicht ausgewählte Werte auf null. 28 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `fields` | `u32` | 0 | Setze die Bits 1 für die Pfeilanzahl, 2 für den Pfeiltimer, 4 für die Stachelanzahl, 8 für den Stacheltimer, 16 für die Abklingzeit für Schaden und 32 für die Schwelle bei erneuten Treffern. Wähle mindestens ein Feld aus. |
| `arrows` | `i32` | 4 | Die neue Anzahl der Pfeile von 0 bis 30. Änderst du nur die Anzahl, bleibt der Timer erhalten. |
| `arrow_ticks` | `i32` | 8 | Der neue Pfeiltimer in Ticks, mindestens null. |
| `stingers` | `i32` | 12 | Die neue Anzahl der Stacheln von 0 bis 30. Änderst du nur die Anzahl, bleibt der Timer erhalten. |
| `stinger_ticks` | `i32` | 16 | Der neue Stacheltimer in Ticks, mindestens null. |
| `damage_cooldown` | `i32` | 20 | Die neue Abklingzeit für Schaden in Ticks, mindestens null. |
| `last_hurt` | `f32` | 24 | Der neue Schwellenwert, endlich und nicht negativ. |

### HitSource

Regeln und Position der Schadensquelle für den Treffer, der dieses Ereignis ausgelöst hat. 32 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | Die X-Koordinate oder null, wenn die Position der Quelle nicht sichtbar ist. |
| `y` | `f64` | 8 | Die Y-Koordinate oder null, wenn die Position der Quelle nicht sichtbar ist. |
| `z` | `f64` | 16 | Die Z-Koordinate oder null, wenn die Position der Quelle nicht sichtbar ist. |
| `flags` | `u32` | 24 | Die zehn niedrigsten Bits folgen `DamageSource`. Bit 1024 kennzeichnet eine ausdrücklich angegebene Position. Bit 2048 bedeutet, dass die direkt treffende Entität nicht der Verursacher ist. |
| `exhaustion` | `f32` | 28 | Die Erschöpfung, die diese Schadensart vor Anwendung der Spielerregeln zum Hunger beiträgt. |

### FishingHook

Ein Angelhaken, wie er gerade ist. Die Zähler sind in Ticks und stehen so da, wie der Haken sie hat. Einer, der nicht läuft, kann daher null oder negativ sein. 88 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | Obere 64 Bits der UUID des Anglers, die auch bleibt, wenn er weg ist. `flags & 1` zeigt an, dass sie vorhanden ist, selbst wenn sie nur aus Nullen besteht. |
| `owner_least` | `u64` | 8 | Untere 64 Bits der UUID des Anglers. |
| `caught` | `u64` | 16 | Das Handle der Entität am Haken oder 0. Ist `flags & 2` gesetzt, bedeutet 0, dass sie in einer anderen Region oder verschwunden ist. Was verschwunden ist, lässt der Haken in seinem nächsten Tick los. |
| `state` | `u32` | 24 | Was der Haken gerade tut, ein `FishingHookState`. |
| `timer` | `u32` | 28 | Der laufende Countdown, ein `FishingHookTimer`. |
| `wait` | `i32` | 32 | Ticks, bis sich ein Fisch zu nähern beginnt. |
| `approach` | `i32` | 36 | Ticks, bis der Fisch, der sich nähert, anbeißt. |
| `bite` | `i32` | 40 | Ticks, bis der Fisch entkommt. |
| `out_of_water` | `i32` | 44 | Ticks, die der schwimmende Haken zuletzt außerhalb des Wassers war, höchstens 10. Jeder Tick zurück im Wasser zieht einen ab. |
| `luck` | `i32` | 48 | Der Glücksbonus der Angel beim Auswerfen. |
| `lure` | `i32` | 52 | Ticks, die die Angel von jeder Wartezeit abzieht, Stand beim Auswerfen. |
| `fish_angle` | `f32` | 56 | Wo sich ein näherkommender Fisch befindet, in Grad, die 360 in beide Richtungen überschreiten können. Er ist `approach / 10` Blöcke vom Haken entfernt, mal Sinus entlang X und Kosinus entlang Z. |
| `flags` | `u32` | 60 | Bits: 1 UUID des Anglers vorhanden, 2 eine Entität am Haken, 4 ein Biss, wie ihn die Clients sehen, 8 offenes Wasser, 16 Köder verkürzt Wartezeiten, 32 Regen beschleunigt einen Fisch, 64 eine Überdachung verlangsamt ihn. Das Spiel prüft das Wasser nur, während sich ein Fisch nähert oder anbeißt. Schlägt das fehl, bleibt Bit 8 aus, bis dieser Fisch weg ist. |
| `wait_min` | `i32` | 64 | Die kürzeste mögliche nächste Wartezeit in Ticks, bevor `lure` abgezogen wird. Der Wert des Spiels ist 100. |
| `wait_max` | `i32` | 68 | Die längste mögliche nächste Wartezeit. Der Wert des Spiels ist 600. |
| `approach_min` | `i32` | 72 | Die kürzeste mögliche nächste Annäherung in Ticks. Der Wert des Spiels ist 20. |
| `approach_max` | `i32` | 76 | Die längste mögliche nächste Annäherung. Der Wert des Spiels ist 80. |
| `angle_min` | `f32` | 80 | Der erste Winkel, bei dem der nächste Fisch starten kann, in Grad wie bei `fish_angle`. Der Wert des Spiels ist 0. |
| `angle_max` | `f32` | 84 | Der letzte Winkel, bei dem der nächste Fisch starten kann. Der Wert des Spiels ist 360. |

### LiveHookEdit

Legt fest, woraus ein Wurf seine späteren Wartezeiten und Annäherungen zieht. Nicht ausgewählte Felder müssen null sein. 28 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `wait_min` | `i32` | 0 | Die kürzeste Wartezeit in Ticks vor dem Abzug durch Köder, mindestens 1. |
| `wait_max` | `i32` | 4 | Die längste Wartezeit, mindestens `wait_min`. Verkürzt Köder die Wartezeiten, muss sie größer als das `lure` der Angel sein. |
| `approach_min` | `i32` | 8 | Die kürzeste Annäherung in Ticks, mindestens 1. |
| `approach_max` | `i32` | 12 | Die längste Annäherung, von `approach_min` bis 80. |
| `angle_min` | `f32` | 16 | Der erste Winkel, bei dem ein Fisch starten kann, in Grad, mindestens -360. 0 ist Süden und 90 ist Osten. |
| `angle_max` | `f32` | 20 | Der letzte Winkel, bei dem ein Fisch starten kann, von `angle_min` bis 360. |
| `fields` | `u32` | 24 | Bits 1 Wartezeiten setzen, 2 Annäherungen setzen, 4 Winkel setzen, 8 Köder setzen, 16 Köder verkürzt Wartezeiten, 32 Regen setzen, 64 Regen beschleunigt einen Fisch, 128 Himmel setzen, 256 eine Überdachung verlangsamt einen Fisch. |

### PlayerCounters

Was der Server für einen Spieler zählt. 40 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `idle_ms` | `i64` | 0 | Millisekunden seit der letzten Aktion des Spielers, wie `player-idle-timeout` sie zählt. |
| `attack_ticks` | `i32` | 8 | Ticks, seit die Angriffsstärke zuletzt neu begann. |
| `attack_period` | `f32` | 12 | Ticks bis zum vollen Angriff beim aktuellen Angriffstempo. Unendlich bei einem Tempo von 0. |
| `experience_cooldown` | `i32` | 16 | Ticks, bis der Spieler die nächste Erfahrungskugel aufnehmen kann. Ein negativer Wert verhindert das Aufnehmen, bis er geändert wird. Ein Respawn, ein Beitritt und ein Hot Restart setzen ihn wieder auf 0. |
| `exhaustion` | `f32` | 20 | Erschöpfung durch Hunger. Über 4 zieht der nächste Tick 4 ab und verbraucht einen Sättigungspunkt oder, wenn keiner übrig ist, einen Hungerpunkt. |
| `food_timer` | `i32` | 24 | Gezählte Ticks bis zur nächsten Heilung durch Nahrung oder zum nächsten Hungerschaden. Nur lesbar. |
| `warning_level` | `i32` | 28 | Warnungen durch Sculk-Kreischer, von 0 bis 4. |
| `since_warning` | `i32` | 32 | Ticks seit der letzten Warnung. Bei 12000 sinkt die Stufe um 1 und die Zählung beginnt neu. |
| `warning_cooldown` | `i32` | 36 | Ticks, bis ein Kreischer den Spieler wieder warnen kann. |

### PlayerCountersEdit

Ändert mehrere Zähler eines Spielers zusammen. Nicht ausgewählte Felder müssen null sein. 24 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `experience_cooldown` | `i32` | 0 | Ticks, bis der Spieler die nächste Erfahrungskugel aufnehmen kann. Ein negativer Wert verhindert das Aufnehmen, bis er geändert wird. Ein Respawn, ein Beitritt und ein Hot Restart setzen ihn wieder auf 0. |
| `exhaustion` | `f32` | 4 | Erschöpfung durch Hunger, von 0 bis 40. |
| `warning_level` | `i32` | 8 | Warnungen durch Kreischer, von 0 bis 4. |
| `since_warning` | `i32` | 12 | Ticks seit der letzten Warnung, mindestens 0. |
| `warning_cooldown` | `i32` | 16 | Ticks, bis ein Kreischer den Spieler wieder warnen kann, mindestens 0. |
| `fields` | `u32` | 20 | Bits 1 beginnt den Angriff neu, 2 zählt den Spieler als gerade aktiv, 4 setzt die Wartezeit für Erfahrung, 8 setzt die Erschöpfung, 16 setzt die Warnstufe, 32 setzt die Ticks seit der Warnung, 64 setzt die Wartezeit für Warnungen, 128 warnt danach wie ein Kreischer, außer während der Wartezeit. |

### FoodRates

Wie oft Nahrung einen Spieler heilt und Hunger ihm schadet, in Ticks. 12 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `saturated_heal_period` | `i32` | 0 | Ticks zwischen Heilungen bei 20 Hungerpunkten, solange Sättigung übrig ist. Mindestens 1, normal 10. |
| `heal_period` | `i32` | 4 | Ticks zwischen anderen Heilungen, ab 18 Hungerpunkten. Mindestens 1, normal 80. |
| `starve_period` | `i32` | 8 | Ticks zwischen Hungerschäden bei 0 Hungerpunkten. Mindestens 1, normal 80. Schaden weniger als 10 Ticks nach dem letzten bewirkt nichts. |

### MobNavigation

Wie ein Mob seine Routen findet und ihnen folgt. 24 Byte, ausgerichtet auf 8.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bits: 1 darf schwimmen, 2 darf Türen öffnen, 4 darf durch offene Türen gehen, 8 ist auf einer Route. |
| `way` | `u32` | 4 | Wie er sich fortbewegt: 0 geht, 1 geht und klettert, 2 geht und schwimmt, 3 fliegt, 4 schwimmt. |
| `most_nodes` | `i32` | 8 | Die meisten Knoten, die eine Suche besucht. |
| `length` | `f32` | 12 | Wie weit eine Route reichen kann, in Blöcken. |
| `speed` | `f64` | 16 | Der Geschwindigkeitsfaktor, mit dem er zuletzt einer Route folgte. 1 entspricht der normalen Laufgeschwindigkeit. |

### MobBehavior

Wie sich ein Mob von sich aus verhält. 16 Byte, ausgerichtet auf 4.

| Feld | Typ | Offset | Bedeutung |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bits: 1 handelt von sich aus, außer mit `NoAI`, 2 ist in Tageslicht, das ihn in Brand setzen würde, wenn er brennen könnte, 4 verschwindet auf Friedlich. |
| `peaceful` | `u32` | 4 | Was ein Plugin für ihn auf Friedlich gewählt hat: 0 nichts, dann entscheidet sein Typ, 1 er verschwindet, 2 er bleibt. |
| `head_turn` | `f32` | 8 | Um wie viele Grad sich sein Kopf pro Tick dreht, wenn er etwas ansieht. |
| `head_tilt` | `f32` | 12 | Um wie viele Grad er höchstens nach oben oder unten blickt. |
