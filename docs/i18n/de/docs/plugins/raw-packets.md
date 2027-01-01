---
title: Rohpakete und modifizierte Clients
description: Pakete in beiden Richtungen abfangen, eigene Datenkanäle und Konfigurationsaufgaben einrichten und Registry-IDs für modifizierte Clients zuordnen.
---

# Rohpakete und modifizierte Clients

Mit diesen Aufrufen greifst du vor und außerhalb des Ticks auf die Verbindung eines Clients zu. Du kannst ein- und ausgehende Pakete abfangen, eigene Nutzdaten übertragen, vor dem Spielbeitritt Konfigurationsaufgaben ausführen und die an den Client gesendeten IDs anpassen. Serverseitige Portierungen von Client-Mods erkennen damit die Mod, prüfen ihre Version und synchronisieren ihre Registries. Aufrufe für Rohpakete identifizieren Pakete anhand ihrer Nummer in einer bestimmten Protokollversion. Damit ist das Plugin an diese Version gebunden. Ohne registrierte Handler verhält sich das Netzwerk genau wie in Vanilla.

## Beispiel {#example}

Ein Client, der `hello_mod:version` meldet, muss das Versionsbyte des Servers auf demselben Kanal zurücksenden. Andere Clients können sofort beitreten.

```calx
import calcite.{AbiError, CALL_KIND_CONFIG_TASK, ConfigTask, GlobalCtx, NetCtx, PROTOCOL_STATE_CONFIGURATION}
import calcite.attrs.{plugin}
import calcite.kit.{Part}
import calcite.negotiation.{NetPayload, current_connection}

@plugin(id: "hello_mod", api: "1.150", name: "Hello mod", version: "0.1.0")
pub struct HelloMod {
    hello: Hello
}

pub struct Hello {}

impl Part for Hello {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.channel_register(String("hello_mod:version"), 1u32 << PROTOCOL_STATE_CONFIGURATION)
        _ = try ctx.config_task_register(String("greet"))
    }

    fn part_call(token: u64, kind: u32, target: u64, data: List<u8>) -> i32? {
        if kind != CALL_KIND_CONFIG_TASK { return none }
        let ctx = NetCtx { token: token }
        let payload = match NetPayload.from_input(ctx, data) {
            ok(step) => step,
            err(e) => return some(e.code),
        }
        let current = current_connection()
        let accept = match payload {
            NetPayload.TaskStart(names) => {
                if names.any(|name| name == "hello_mod:version") {
                    if let err(e) = ctx.custom_payload_send(current, String("hello_mod:version"), [1]) {
                        return some(e.code)
                    }
                    // Leave the task open for the client's reply.
                    return some(0)
                }
                true
            },
            NetPayload.TaskReply(channel, body) => channel == "hello_mod:version" and body == [1u8],
            _ => return none,
        }
        if let err(e) = ctx.config_task_finish(current, ConfigTask { raw: target }, accept, []) {
            return some(e.code)
        }
        return some(0)
    }
}
```

Das Plugin fordert in `plugin.toml` die Berechtigung `modded_clients` an. Bei `require-trusted-plugins=true` muss der Betreiber sie zusätzlich in `plugins/capabilities.toml` gewähren.

Übergib die ursprünglichen Bytes aus `Part.part_call` an `NetPayload.from_input(ctx, data)` oder lies sie mit `NetPayload.read(ctx)` vom Host. Dieselben Bytes können eine Kanalliste oder eine Antwort darstellen. Verwende `current_connection()` nur während des Netzwerkaufrufs.

## Der Netzwerk-Scope {#the-net-scope}

Aufrufe für Pakete, Konfigurationsaufgaben und eigene Nutzdaten laufen mit einem `NetCtx` im Netzwerk-Scope auf dem Netzwerk-Thread, während dieser die Verbindung verarbeitet. Sie gehören keiner Region an. Fehlt der Netzwerk-Scope in der Referenz eines Aufrufs, schlägt dieser mit `wrong_scope` fehl. Das gilt etwa für alle Zugriffe auf Blöcke und Inventare. Spielerabfragen greifen auf den Stand zu Beginn des Ticks zurück.

Ein Paketaufruf eines Plugins mit `whole_world` kann außerdem die Entitäten aller Welten lesen: `entity_by_uuid`, `entity_snapshot`, `entity_world`, `entity_body`, `entity_attribute`, `entity_nbt_read`, `player_entity`, `world_entities` sowie `entity_act` mit `get_data`, `get_state` oder `get_synced`. Bei jedem anderen Plugin schlagen diese Aufrufe mit `wrong_scope` fehl. Der Aufruf liest eine Entität so, wie sie zum Zeitpunkt des Aufrufs ist. Nur der Snapshot eines Spielers stammt vom Beginn des Ticks. Ändern kann er nichts. Damit dann jede Entität an ihrem Platz ist, wartet ein Paket, das der Server im Spielzustand sendet und das ein solches Plugin abfängt, bis der Server seine Verbindungen das nächste Mal leert. Das geschieht noch im selben Tick. Alles, was danach an die Verbindung geht, wartet hinter ihm. Die Entität kann sich seit dem Erstellen des Pakets geändert haben oder verschwunden sein.

Bei einem Netzwerkaufruf bezeichnet das Handle `Connection { raw: 0x0900000000000000 }` die Verbindung, für die der Aufruf erfolgt. Ihr aktuelles Handle funktioniert ebenfalls. Jede andere Verbindung führt zu `stale_handle`.

Der Host sammelt während des Aufrufs alle Ersetzungen, Sendevorgänge, abgeschlossenen Aufgaben und ID-Zuordnungen und wendet sie bei der Rückkehr auf die Verbindung an. Bei negativem Rückgabestatus oder einem Ausführungsfehler verwirft er alle Änderungen. Bei einer Konfigurationsaufgabe weist er außerdem den Client ab.

Für jedes vom Client gesendete Paket erfolgt ein Netzwerkaufruf. Dieser belastet das Client-Budget des Plugins. Als Fehler zählt er nur, wenn er allein das gesamte Tick-Budget überschreitet. Seine Laufzeit zählt auch zum Zeitlimit dieses Clients im aktuellen Tick. Ist das Limit überschritten, warten weitere Pakete dieses Clients in der ursprünglichen Reihenfolge auf einen späteren Tick (siehe [Paketfluten](events.md#floods)). Für ausgehende Serverpakete gilt ein eigenes [Budget](#budget).

## Berechtigungen und Funktionen {#capabilities-and-features}

| Aufrufe | Berechtigung | Funktion |
| --- | --- | --- |
| `packet_intercept`, `packet_intercept_for`, `packet_read`, `packet_replace`, `packet_cancel`, `packet_send`, `handshake_read`, `handshake_replace` | `raw_packets` | `raw_packets` |
| `channel_register`, `channel_open`, `channel_close`, `player_send_payload`, `custom_payload_channel`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`, `custom_payload_channel`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`, `custom_payload_channel`, `net_payload_kind`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `player_reconfigure` | `player_admin`, `modded_clients` | `modded_clients` |

`connection_player` benötigt keine Berechtigung. Die [Referenz](api/net.md) nennt für jeden Verbindungs- und Frame-Aufruf eines Protokollübersetzers die erforderliche Berechtigung.

Bei `require-trusted-plugins=true` musst du beide Berechtigungen ausdrücklich gewähren. Fehlt die erforderliche Berechtigung, schlägt der Aufruf mit `missing_capability` fehl. Der Host bietet `raw_packets` nur an, wenn das Plugin in `plugin.toml` die unterstützten Protokolle auflistet. Ohne diese Liste liefern Rohpaketaufrufe `unsupported`.

## Paket-IDs und Protokollversionen {#packet-ids-and-protocol-versions}

Die Paket-ID ist die Nummer des Pakets in der Liste des jeweiligen Protokollzustands. Diese Nummern ändern sich zwischen Minecraft-Versionen. Dieselbe ID kann dann ein anderes Paket bezeichnen. Calcite verwendet Protokoll 779 für Minecraft 26.4.1. Ein Plugin, das Pakete liest, ersetzt oder erstellt, muss die unterstützten Protokolle angeben.

```toml
protocol = [779]
```

Der Host prüft die Liste beim Laden. Fehlt darin 779, lehnt er das Plugin ab. Ohne Liste lädt er es ohne die Funktion `raw_packets`. Kanäle, Konfigurationsaufgaben und Registry-Zuordnungen verwenden IDs mit Namensraum. Sie benötigen daher keine `protocol`-Liste und funktionieren versionsübergreifend.

## Pakete abfangen {#intercepting-packets}

Mit `packet_intercept(state, direction, packet, priority)` abonnierst du beim Laden einen Pakettyp für einen Protokollzustand. Möglich sind der Handshake (`PROTOCOL_STATE_HANDSHAKE` und Paket 0 mit versionsübergreifend identischer ID) sowie ein- und ausgehende Pakete in den Zuständen Status, Konfiguration und Spiel. Verwende dafür die ID der jeweiligen Protokollversion. Im Zustand Login, in dem die Anmeldung stattfindet, erhältst du `unsupported`. Für die Gegenrichtung siehe [Pakete vom Server](#packets-the-server-sends). Einige Client-Pakete verarbeitet Calcite selbst.

| Pakete | Einschränkungen |
| --- | --- |
| `finish_configuration` in der Konfiguration und `configuration_acknowledged` im Spiel | Der Aufruf liefert `denied`. Diese Pakete wechseln den Protokollzustand des Clients und bestimmen damit, wie die folgenden Pakete gelesen werden. |
| `keep_alive` und `pong` in der Konfiguration und im Spiel sowie `ping_request` im Status und im Spiel | Nur mit `PRIORITY_OBSERVE` zulässig. Jede andere Priorität führt zu `denied`. Der Server misst damit die Verbindungszeiten. |

Für jedes Client-Paket ruft der Host alle Abonnenten dieses Pakettyps mit `CALL_KIND_PACKET` im Netzwerk-Scope auf. Ziel ist das jeweilige Abonnement. Die Aufrufe laufen auf dem Netzwerk-Thread, bevor Calcite das Paket liest. Unabhängig von der Anzahl der Regions-Worker bleibt die Sendereihenfolge des Clients erhalten. Die Handler laufen nach Priorität und dann in Ladereihenfolge der Plugins. Jeder erhält den Stand seines Vorgängers. Verwirft ein Handler das Paket, erhalten es weder nachfolgende Handler noch Calcite. Mit `PRIORITY_OBSERVE` kannst du das Paket nur lesen. Pakete, die ein Handler sendet, gehen nach seiner Rückkehr und vor der Antwort von Calcite an den Client.

Der Ersatz für ein eingehendes Paket muss sich von Calcite als genau ein Paket desselben Typs lesen lassen. Andernfalls bleibt das Paket unverändert. Der Server protokolliert den ersten solchen Fall je Handler. Bei Spielpaketen, die Calcite noch nicht auswertet, ist jeder Paketinhalt zulässig.

Ersatz für Spielpakete durchläuft zusätzlich die normalen Codec-Prüfungen. Das gilt auch für Klicks in Containern und Gegenstandsstapel im Kreativinventar. Nachfolgende Handler sehen den zuletzt akzeptierten Inhalt.

Beim Handshake trennt Calcite anschließend den Hostnamen an NUL-Bytes auf. Dort fügen Forge- und NeoForge-Clients Markierungen wie `FML3` ein. Außerdem entfernt Calcite die Verbindungseigenschaften, die Clients seit Version 26.4 nach einem `?` anhängen. `connection_info` liefert den verbleibenden Namen als `host` und die Eingabe des Spielers als `typed_host`. `packet_read` liefert den Hostnamen so, wie der Client ihn gesendet hat. Clients können beliebige Namen senden. Verwende diese Angabe daher nie zur Zugangskontrolle. Das moderne Forwarding von Velocity erfolgt erst beim Login und bleibt von diesen Aufrufen unberührt.

Wie alle Netzwerkaufrufe für einen Client belasten die Handler für seine Pakete das Client-Budget des Plugins und das Zeitlimit des Clients im jeweiligen Tick. Ein langsamer Handler verzögert daher nur die weiteren Pakete dieses Clients. Sie bleiben in der ursprünglichen Reihenfolge und warten auf einen späteren Tick. Andere Clients sind davon nicht betroffen.

Fängt ein Plugin Handshakes ab, verarbeitet Calcite über alle Verbindungen hinweg höchstens 16 Handshakes pro Spieltick mit der Handlerkette. Danach warten die übrigen Handshakes samt Folgepaketen. In späteren Ticks kommen sie in der Reihenfolge zum Zug, in der die Verbindungen angenommen wurden. Ohne Handshake-Handler gilt diese Grenze nicht.

Für virtuelle Hosts kannst du beim Abfangen des Handshakes `calcite.handshake` mit `raw_packets` und der passenden festgelegten Protokollversion verwenden. `server_hostname(ctx)` liest den Namen vor der Abfrage oder der ersten Markierung. `set_server_hostname(ctx, name)` ändert nur diesen Namen. Abfrage, Markierungen, Protokoll, Port und Verbindungsabsicht bleiben ebenso unverändert wie die Adresse der Gegenstelle, Identität und Sitzung. Beobachter können den Namen nicht ändern.

`server_hostname` liefert die Adresse, mit der sich der Client verbunden hat. Hat die Domain einen SRV-Eintrag, ist das dessen Ziel, und `typed_host` aus `connection_info` ist der Name, den der Spieler eingegeben hat. Eine Änderung des Namens ändert `typed_host` nicht. Groß- und Kleinschreibung und ein Punkt am Ende bleiben so, wie der Client sie gesendet hat. Ignoriere beides beim Vergleichen. `set_server_hostname` geht vom Handshake aus, wie ihn der Aufruf erhalten hat, und ersetzt ein früheres `handshake_replace` im selben Aufruf.

Der Name darf nicht leer sein und nur Unicode-Buchstaben und -Zahlen sowie `.`, `-` oder `_` enthalten. Das gesamte Feld einschließlich des vorhandenen Suffixes darf höchstens 1024 UTF-16-Codeeinheiten umfassen. Ein ungültiger Ersatz ergibt `bad_argument` und ein fehlerhafter Handshake `bad_layout`.

| Aufruf | Wirkung | Mögliche Fehler |
| --- | --- | --- |
| `packet_intercept(state, direction, packet, priority)` | Abonniert beim Laden einen Pakettyp und gibt das Abonnement zurück. | `unsupported` beim Login. `bad_argument` bei ungültigem Zustand, ungültiger Richtung, einer ID außerhalb der Paketliste für diesen Zustand und diese Richtung oder einer Priorität über `PRIORITY_OBSERVE`. `denied` bei den oben genannten Paketen und bei Serverpaketen, die [Calcite selbst verarbeitet](#what-an-interception-may-change). `wrong_phase` nach dem Laden. |
| `packet_intercept_for(subscription, connection, on)` | Aktiviert oder deaktiviert einen Handler für ausgehende Pakete auf einer Verbindung. Mit `connection` 0 gilt die Einstellung für alle Verbindungen und ersetzt individuelle Einstellungen. Beim Laden ist nur diese globale Variante zulässig. | `bad_handle`, wenn das Abonnement nicht zu einem eigenen Handler für Serverpakete gehört oder der Schlüssel kein Verbindungs-Handle ist. `stale_handle` bei einer einzelnen Verbindung während des Ladens, einer fremden Verbindung im Netzwerkaufruf oder bei Zugriff aus einer Region oder der globalen Instanz auf eine Verbindung ohne angemeldeten Spieler. `wrong_phase` im Aufruf eines Providers für Mob-KI. |
| `handshake_read()` | Liefert den Handshake ohne Länge und ID mit Protokollversion, Hostname, Port und Verbindungsabsicht im Zustand nach dem letzten Handler oder wie vom Client gesendet. | `wrong_phase` außerhalb eines Paketaufrufs für den Handshake. |
| `handshake_replace(data)` | Ersetzt den Handshake-Inhalt wie beim Weiterleiten durch einen Proxy. Ungültiger Ersatz, der sich nicht als genau ein Handshake lesen lässt, und Ersetzungen mit `PRIORITY_OBSERVE` werden ignoriert. | `wrong_phase` außerhalb eines Paketaufrufs für den Handshake. `budget_exceeded` bei mehr als 8 MiB vorgemerkten Änderungen in diesem Aufruf. |
| `packet_read()` | Liefert den Inhalt des abgefangenen Pakets ohne Länge und ID, wie vom Client gesendet, von Calcite erstellt oder vom letzten Handler geändert. | `wrong_phase` außerhalb eines Paketaufrufs. |
| `packet_replace(data)` | Ersetzt den Paketinhalt. Bei eingehenden Paketen wird ein Ersatz ignoriert, der sich nicht als genau ein Paket desselben Typs lesen lässt. Bei `PRIORITY_OBSERVE` bleibt jede Ersetzung wirkungslos. | `wrong_phase` außerhalb eines Paketaufrufs. `budget_exceeded` bei mehr als 8 MiB vorgemerkten Änderungen im Aufruf. Bei Serverpaketen zusätzlich `bad_argument` für Inhalte über 1 MiB und `denied`, wenn [kein Ersatz zulässig ist](#what-an-interception-may-change). |
| `packet_cancel()` | Verwirft das Paket. Bei `PRIORITY_OBSERVE` wirkungslos. | `wrong_phase` außerhalb eines Paketaufrufs. `denied` beim Handshake und bei Serverpaketen, die [nicht verworfen werden dürfen](#what-an-interception-may-change). |
| `packet_send(connection, state, packet, data)` | Sendet ein selbst erstelltes Paket (siehe [Pakete senden](#sending-packets)). | Siehe unten. |

## Pakete vom Server {#packets-the-server-sends}

Ein Handler für ausgehende Pakete erhält jedes Paket seines Typs, das Calcite im Status, in der Konfiguration oder im Spiel an eine Verbindung sendet. Dazu gehören Antworten, die Welt und ihre Chunks, Entitäten, vorgetäuschte Blöcke sowie erneut gesendete Daten beim Aus- und Einblenden. Nur Pakete, die Plugins selbst mit `packet_send` oder `custom_payload_send` senden, umgehen die Handler.

Beim Versand ruft der Host für jedes Paket alle auf der Verbindung aktiven Handler seines Typs mit `CALL_KIND_PACKET` im Netzwerk-Scope dieser Verbindung auf. Ziel ist das jeweilige Abonnement. Der Netzwerk-Thread hält unabhängig von der Zahl der Regions-Worker die Sendereihenfolge von Calcite für diese Verbindung ein. Die Handler laufen nach Priorität und dann in Ladereihenfolge der Plugins. Jeder erhält den Stand seines Vorgängers. Ein verworfenes Paket erreicht nachfolgende Handler nicht mehr. Mit `PRIORITY_OBSERVE` ist nur Lesen möglich. Vom Handler gesendete Pakete folgen direkt auf das abgefangene Paket oder treten an dessen Stelle, wenn er es verworfen hat. Läuft beim Versand gerade der Aufruf eines Plugins, wartet das Paket auf dessen Ende. Alles, was danach an die Verbindung geht, wartet hinter ihm.

Zuerst trägt Calcite die von Plugins vorgetäuschten Blöcke ins Paket ein. Danach laufen die Handler. Erst dann setzt die [Registry-Zuordnung](#registry-remapping) der Verbindung die Client-IDs ein. Handler lesen und schreiben daher Server-IDs. Ersatzinhalte bis 1 MiB sendet Calcite ungeprüft. Wie bei `packet_send` führt ein für den Client unlesbarer Inhalt zum Verbindungsabbruch. Kann die Registry-Zuordnung einen Ersatz nicht lesen, sendet Calcite das Paket im Zustand vor dieser Ersetzung und protokolliert den ersten solchen Fall pro Handler.

In drei Fällen liegen bereits beim Aufruf des Handlers Client-IDs vor. Das betrifft Partikel und Sound in `explode`, den Blockzustand in `add_entity` bei einem fallenden Block sowie die IDs von Verzauberungen und Leuchtfeuereffekten in `container_set_data`. Verwende beim Ersetzen dieser Felder die IDs des Clients.

Anfangs sind alle Handler für Serverpakete auf allen Verbindungen aktiv. Mit `packet_intercept_for` kannst du sie global oder für einzelne Verbindungen ein- und ausschalten. So beschränkst du die Verarbeitung auf benötigte Verbindungen. Änderungen aus einem Netzwerkaufruf gelten für alle Pakete nach dessen Rückkehr. Änderungen aus dem [Server-Scope](calling-the-host.md) gelten für alles, was in der Reihenfolge des Aufrufs danach gesendet wird. Änderungen aus einer Region oder der globalen Instanz gelten ab Beginn des nächsten Ticks. Beim Neuladen gelten für alle Verbindungen wieder die Einstellungen der neuen Plugin-Version.

Normalerweise bereitet Calcite Chunks auf anderen Threads vor. Ist für eine Verbindung ein Handler für `level_chunk_with_light` aktiv, übernimmt der Netzwerk-Thread diese Arbeit direkt beim Versand. Das erhöht den Aufwand pro Chunk.

### Welche Änderungen zulässig sind {#what-an-interception-may-change}

Einige Serverpakete bleiben Calcite vorbehalten. Bei anderen müssen bestimmte Felder unverändert bleiben, damit Client und Server denselben Zustand haben.

| Pakete | Einschränkungen |
| --- | --- |
| Im Spiel `bundle_delimiter`, `start_configuration`, `chunk_batch_start` und `chunk_batch_finished` sowie in der Konfiguration `finish_configuration` | `packet_intercept` liefert `denied`. Diese Pakete begrenzen Paketgruppen oder wechseln den Protokollzustand des Clients. |
| Im Status `pong_response`. In der Konfiguration `keep_alive`, `ping`, `registry_data`, `update_tags` und `update_enabled_features`. Im Spiel `keep_alive`, `ping`, `pong_response`, `respawn`, `player_position`, `set_chunk_cache_center`, `set_chunk_cache_radius`, `forget_level_chunk`, `block_changed_ack`, `set_held_slot`, `player_abilities`, `set_camera`, `commands`, `update_tags`, `game_event`, `mount_screen_open`, `container_close`, `open_sign_editor`, `set_passengers` und `move_vehicle` | Nur mit `PRIORITY_OBSERVE` zulässig. Bei jeder anderen Priorität liefert `packet_intercept` den Fehler `denied`. Der Server misst damit Verbindungszeiten, wartet auf Antworten oder speichert selbst die übermittelten Daten. Änderungen könnten den gemeinsamen Stand für Welt, Dimension, Position, Blickrichtung, aktiven Slot, Fähigkeiten, Kamera, Blockbestätigungen, Befehlsbaum, Calcite-Menüs und Fahrzeug verfälschen. Registries, Tags und Funktionen bestimmen, wie der Client alle folgenden Registry-IDs liest. |
| In der Konfiguration `select_known_packs` und `code_of_conduct`. Im Spiel `set_cursor_item`, `player_info_update`, `set_time`, `map_item_data`, `set_health`, `set_experience`, `container_set_data`, `player_rotation` und `player_look_at` | `packet_cancel` liefert `denied`. Der Server wartet auf eine Antwort des Clients oder speichert die übermittelten Daten. |
| `login` im Spiel | Kein Abbruch. Ein Ersatz behält die Entitäts-ID des Spielers, die Liste der Welten in beliebiger Reihenfolge, Typ und ID der Welt, in der der Spieler ist, sowie seinen jetzigen und vorherigen Spielmodus. |
| `player_chat` im Spiel | Eine abgebrochene Nachricht zählt als nie an diesen Client gesendet. Ein Ersatz behält, was signiert und gezählt wird: Position, Absender, Signatur, Text, Zeit, Salt und die zuletzt gesehenen Signaturen der Nachricht. Ändern dürfen sich der anstelle des Texts gezeigte Inhalt, die Filtermaske und der Chattyp. |
| Im Spiel `level_chunk_with_light` | Verwerfen unzulässig. Die Chunk-Koordinaten müssen erhalten bleiben, da der Server den Chunk als gesendet markiert. |
| In der Konfiguration `resource_pack_push` | Verwerfen unzulässig. Die UUID des Pakets muss für die Antwort des Clients erhalten bleiben. |
| Im Spiel `open_screen` und `container_set_content` | Verwerfen unzulässig. Die ersten beiden Felder müssen erhalten bleiben, also die Container-ID und der Menütyp bzw. die Zustands-ID. Der Client sendet sie bei jedem Klick zurück. |
| Im Spiel `container_set_slot` | Verwerfen unzulässig. Container-ID, Zustands-ID und Slot müssen erhalten bleiben. |
| Im Spiel `set_player_inventory` und `player_combat_kill` | Verwerfen unzulässig. Der Slot bzw. die Entitäts-ID des Spielers muss erhalten bleiben. |
| Im Spiel `boss_event` | Verwerfen unzulässig. UUID des Bossbalkens und Operation müssen erhalten bleiben. |
| Im Spiel `set_player_team` und `set_objective` | Verwerfen unzulässig. Name und Methode müssen erhalten bleiben. |
| Im Spiel `add_entity` | Entitäts-ID, UUID und Typ müssen erhalten bleiben. |
| Im Spiel `merchant_offers`, `update_recipes`, `recipe_book_add` und `recipe_book_remove` | `packet_replace` liefert `denied`. Der Client antwortet mit Positionen in diesen Listen, die der Server anhand seiner eigenen Listen auswertet. |

Verändert ein Ersatz ein geschütztes Feld, ignoriert Calcite die Ersetzung und verarbeitet das Paket unverändert weiter. Der Server protokolliert den ersten solchen Fall pro Handler.

### Zeitbudget {#budget}

Alle Aufrufe eines Plugins für Serverpakete teilen sich pro Tick ein eigenes Budget in Höhe des Tick-Budgets (`plugin-tick-budget-ms`). Dadurch bleibt die Zeit der Tick-Handler unangetastet. Gemessen wird die CPU-Zeit. Es gilt dieselbe Echtzeitgrenze wie bei allen Budgets (siehe [Was das Budget misst](capabilities-and-budgets.md#what-a-budget-measures)). Der Aufruf, der das Budget überzieht, zählt als Fehler. Für den Rest des Ticks überspringt der Server die Handler dieses Plugins und sendet die Pakete unverändert. Er protokolliert das erste Auftreten. Unabhängig von der Paketanzahl verlängern die Handler eines Plugins den Tick höchstens um das Tick-Budget oder die Echtzeitgrenze zuzüglich eines Aufrufs. Bei zu vielen Fehlern (`plugin-fault-limit`, standardmäßig 5 in 60 Sekunden) deaktiviert der Server das Plugin samt Handlern. Verbringt ein nativer Aufruf seine Zeit in Host-Funktionen, wird die Überschreitung erst bei der Rückkehr erkannt (siehe [Wie ein Aufruf gestoppt wird](capabilities-and-budgets.md#how-a-call-is-stopped)).

## Pakete senden {#sending-packets}

`packet_send(connection, state, packet, data)` sendet dem Client ein selbst erstelltes Paket. `packet` ist die ID im Zustand `state` der verwendeten Protokollversion. `data` enthält die Nutzdaten ohne Länge und ID. Calcite liest die Nutzdaten nicht. Kann der Client sie nicht lesen, bricht die Verbindung wie bei jedem fehlerhaften Paket ab. Calcite komprimiert und verschlüsselt das Paket wie seine eigenen Pakete und wendet die Registry-Zuordnung der Verbindung an. Unverändert bleiben Partikel und Sound in `explode`, der Blockzustand in `add_entity` bei fallenden Blöcken sowie die Werte in `container_set_data`.

In einem Netzwerkaufruf geht das Paket nach der Rückkehr an die aktuelle Verbindung in ihrem jetzigen Zustand. Die Reihenfolge gegenüber eigenen Nutzdaten bleibt erhalten. Aus einer Region oder der globalen Instanz erreichst du Verbindungen im Spiel über das aktuelle Handle von `player_connection`. Ein erfolgreicher Aufruf stellt das Paket in die Warteschlange. Der Netzwerk-Thread sendet es zu Beginn des nächsten Ticks oder verwirft es, wenn die Verbindung inzwischen beendet wurde oder den Spielzustand verlassen hat. Aus dem [Server-Scope](calling-the-host.md) wartet das Paket nicht auf den nächsten Tick. Was ein solcher Aufruf einem Spieler sendet, also Nachrichten, Titel, Menüs, Pakete und Nutzdaten, geht am Ende des Aufrufs hinaus, in der Reihenfolge der Anforderung.

| Fehler | Ursache |
| --- | --- |
| `unsupported` | `state` ist Login. |
| `bad_argument` | In `state` gibt es kein Paket mit dieser ID in Richtung Client (hier weder beim Handshake noch im Status) oder der Inhalt ist größer als 1 MiB. |
| `denied` | Es handelt sich um `bundle_delimiter` oder `start_configuration` im Spiel oder um `finish_configuration` in der Konfiguration. Nur Calcite sendet diese Pakete, da sie bestimmen, wie der Client nachfolgende Daten liest. |
| `wrong_phase` | Im Netzwerkaufruf stimmt `state` nicht mit dem Verbindungszustand überein. Beim Aufruf aus einer Region oder der globalen Instanz ist `state` nicht der Spielzustand. Der Fehler tritt auch bei Aufrufen eines Providers für Mob-KI auf. |
| `stale_handle` | Im Netzwerkaufruf wurde eine andere Verbindung angegeben. Aus einer Region oder der globalen Instanz wurde das spezielle Handle der aktuellen Verbindung verwendet oder der Spieler trennt gerade die Verbindung bzw. hat sie bereits getrennt. |
| `bad_handle` | `connection` ist kein Verbindungs-Handle. |
| `budget_exceeded` | Die vorgemerkten Änderungen des Aufrufs überschreiten 8 MiB. |

### Auf einer Karte zeichnen {#drawing-on-a-map}

Mit `calcite.maps` sendest du einer Verbindung ein Rechteck aus Pixeln. Dafür brauchst du `raw_packets` und Protokoll 779. `Patch.send` behält die Markierungen immer bei. Die gespeicherte Karte bleibt unverändert. Spätere Serveraktualisierungen können die Zeichnung überdecken. `filled_map(id)` erzeugt einen Gegenstand für eine vorhandene ID. `map_id(ctx, item)` liest sie. Maßstab und Sperrstatus liefert `live_map` in einer Live-Instanz.

Mit `send_markers` sendest du nur Markierungen. Für eine gemeinsame Aktualisierung mit den Pixeln übergibst du `markers: list` an `Patch.send_with_markers`. Beide Listen ersetzen alle Markierungen, die dieser Spieler auf der Karte sieht, einschließlich der Markierungen des Servers. Eine leere Liste löscht sie. Spätere Kartenaktualisierungen können sie erneut ersetzen. Nutze `live_map_mark` für eine gespeicherte Markierung.

`MarkerKind.named` akzeptiert die 40 Vanilla-Schlüssel, die `marker_names()` als `List<String>` zurückgibt. Die Koordinaten `x` und `y` eines `Marker` liegen zwischen -128 und 127 und zählen halbe Pixel ab der Mitte. Positive Werte für `x` zeigen nach rechts, positive Werte für `y` nach unten. Auf jeder Achse entspricht der Pixel `p` auf dem Canvas der Markierungskoordinate `2 * p - 128`. `rotation` reicht von 0 bis 15 in Sechzehnteldrehungen. Das optionale Feld `label` enthält Klartext. Das SDK erlaubt bis zu 256 Markierungen und insgesamt 65.535 Byte in modifiziertem UTF-8 für alle Beschriftungen. Bei ungültigen Eingaben kommt `bad_argument` zurück, bevor ein Teil der Aktualisierung gesendet wird.

Verwende pro Ansicht ein eigenes `Canvas`. `Canvas.new()` beginnt transparent. `Canvas.new(base)` nimmt 16.384 Bytes in Zeilenfolge an. `none` zeigt bei `put` und `fill` den Hintergrund. Die Bytes 0–3 zeichnen transparent, 248–255 sind ungültig. `draw` prüft die gesamte Quelle und beschneidet die Zeichnung auf die Koordinaten 0–127. `packed` kombiniert `map_color` eines Blocks mit einer Helligkeitsstufe von 0 bis 3. Übergib `Palette.from_rgb` deine 244 Farben in der Reihenfolge der Bytes 4–247. `nearest` prüft bis zu 244 Farben und gibt bei einem Alphawert unter 128 den Wert 0 zurück.

Wenn du für jede Grundfarbe die helle Stufe hast, übergib `Palette.from_bases` 61 Werte im Format `0xRRGGBB` in der Reihenfolge der Grundfarben 1 bis 61. Daraus entstehen alle vier Helligkeitsstufen. Für Pixel im Format `0xAARRGGBB` verwenden `nearest_argb`, `pack_argb` und `draw_argb` standardmäßig die gleichen festen RGB-Gewichte wie `nearest` (`ColorMatch.Fixed`). Mit `ColorMatch.RedMean` hängen die Gewichte für Rot und Blau vom mittleren Rotwert des jeweiligen Paars ab. Bei Gleichstand gewinnt der kleinere Bytewert.

Auch mit Zwischenspeicherung kann die Umwandlung eines detailreichen Bildes von 128 mal 128 Pixeln mit vielen verschiedenen Farben das Tick-Budget deines Plugins überschreiten. Wandle das Bild in `on_load` um, wenn du das Ergebnis behalten kannst, oder verteile die Umwandlung streifenweise auf mehrere Ticks.

Beide Funktionen für Pixellisten akzeptieren bis zu 16.384 Pixel. Zum Zeichnen brauchst du positive Abmessungen und in Zeilenfolge genau ein Pixel pro Position, auch außerhalb der Zeichenfläche. Ein Alphawert unter 128 verdeckt den Hintergrund mit Byte 0. `Palette.argb` und `Patch.argb` geben für die Bytes 0–3 den Wert null und für deckende Farben den Alphawert 255 aus. Die folgende Vorschau setzt ein 8 × 8 Pixel großes Symbol in die Mitte einer ganzen Karte.

```calx
import calcite.{AbiError, LiveCtx, LiveMap, Player}
import calcite.maps.{Canvas, ColorMatch, HIGH, Marker, MarkerKind, Palette, packed, send_markers}

pub fn preview(bases: List<u32>, icon: List<u32>) -> List<u32> ! AbiError {
    let palette = try Palette.from_bases(bases)
    var canvas = try Canvas.new()
    _ = try canvas.draw_argb(60, 60, 8, 8, icon, palette, ColorMatch.RedMean)
    return try canvas.snapshot().argb(palette)
}

pub fn highlight(ctx: LiveCtx, viewer: Player, id: i32, view: LiveMap, canvas: mut Canvas) ! AbiError {
    _ = try canvas.fill(60, 60, 8, 8, some(try packed(4, HIGH)))
    let patch = canvas.changes() else return
    try patch.send(ctx, try ctx.player_connection(viewer), id, view.scale, (view.flags & 1) != 0)
    canvas.acknowledge(patch)
}

pub fn guidepost(ctx: LiveCtx, viewer: Player, id: i32, view: LiveMap, canvas: mut Canvas) ! AbiError {
    let connection = try ctx.player_connection(viewer)
    let locked = (view.flags & 1) != 0
    let kind = try MarkerKind.named("minecraft:red_x")
    let pins: List<Marker> = [Marker { kind: kind, x: -8, y: 24, rotation: 4, label: some(String("Depot")) }]
    if let patch = canvas.changes() {
        try patch.send_with_markers(ctx, connection, id, view.scale, locked, markers: pins)
        canvas.acknowledge(patch)
    } else {
        try send_markers(ctx, connection, id, view.scale, locked, pins)
    }
}
```

`snapshot()` liefert die vollständige Ansicht. Sende sie zuerst, auch wenn das Canvas einen Hintergrund hat. `changes()` liefert ein Rechteck, das auch die Pixel zwischen den Änderungen enthält. Das Canvas kennt die Pixel der gespeicherten Karte nicht, ohne Hintergrund sind diese also transparent. Rufe `acknowledge(patch)` auf, sobald alle gewünschten Sendungen dieses Rechtecks in der Warteschlange stehen. Nach `changes()` geänderte Pixel bleiben ausstehend.

Ein Canvas bleibt nur in einer Live-Instanz oder in einem `Global` eines Wasm-Plugins im Speicher. Der Speicher eines gewöhnlichen nativen Plugins wird nach jedem Aufruf geleert. Baue das Canvas dort neu auf und sende `snapshot()`.

## Kanäle für eigene Nutzdaten {#custom-payload-channels}

`channel_register(channel, states)` registriert beim Laden einen Kanal. `states` legt mit einem Bit pro Protokollzustand fest, wann der Kanal offen ist. Verwende dafür `1u32 << PROTOCOL_STATE_LOGIN` oder entsprechend `PROTOCOL_STATE_CONFIGURATION` bzw. `PROTOCOL_STATE_PLAY`. Beim Wechsel in die Konfiguration und ins Spiel meldet Calcite dem Client die jeweils offenen Kanäle über `minecraft:register`. Pro Client merkt sich Calcite bis zu 256 angemeldete Kanäle mit jeweils höchstens 128 Byte.

Sendet der Client Nutzdaten auf einem im aktuellen Zustand offenen Kanal des Plugins, erhält das Plugin im Netzwerk-Scope einen Aufruf vom Typ `CALL_KIND_MESSAGE` mit diesen Daten als Eingabe. Während einer eigenen Konfigurationsaufgabe erhält stattdessen die Aufgabe die Daten (siehe unten). Daten auf nicht registrierten Kanälen verwirft Calcite wie Vanilla.

Beim Anmelden sendet der Server Nutzdaten als Anfrage. Lehnt der Client ab, erhältst du `NetPayload.LoginDeclined`. Auch eine Antwort mit null Bytes ergibt `NetPayload.LoginReply`. Beide enthalten den Kanalnamen.

| Aufruf | Wirkung | Mögliche Fehler |
| --- | --- | --- |
| `channel_register(channel, states)` | Registriert beim Laden einen Kanal. Namen ohne Namensraum erhalten das Präfix `minecraft:`. Eine erneute Registrierung mit denselben Zuständen bleibt wirkungslos. | `bad_argument` bei ungültiger ID mit Namensraum, fehlenden Zuständen oder anderen Zuständen als Login, Konfiguration und Spiel. `conflict` bei Kanälen anderer Plugins, abweichenden Zuständen desselben Kanals sowie bei `minecraft:register`, `minecraft:unregister`, `minecraft:brand` und `velocity:player_info`. `wrong_phase` nach dem Laden. |
| `custom_payload_channel()` | Liest den vollständigen Kanalnamen der eingehenden Nutzdaten. Die numerische Zielkennung und die Bytes bleiben unverändert. | `wrong_phase` außerhalb einer Netzwerknachricht auf einem eigenen Kanal des Plugins. |
| `net_payload_kind()` | Erkennt Aufgabenstart, Aufgabenantwort, Anmeldeantwort oder Nachricht in der Konfiguration oder im Spiel. Die Eingabe bleibt unverändert. | `wrong_phase` außerhalb einer eigenen Aufgabe oder Nachricht. |
| `custom_payload_send(connection, channel, payload)` | Sendet Nutzdaten auf einem Kanal des Plugins. Im Netzwerk-Scope erfolgt der Versand nach Rückkehr aus dem Aufruf. | `bad_argument` bei mehr als 1 MiB. `not_found` bei nicht registriertem Kanal. `denied` bei einem Kanal eines anderen Plugins. Im Netzwerkaufruf außerdem `wrong_phase`, wenn der Kanal im aktuellen Zustand geschlossen ist, sowie `stale_handle` bei einer anderen Verbindung. |
| `connection_player(connection)` | Liefert im Spiel den Spieler der aktuellen Verbindung, etwa den Absender von Nutzdaten. | `wrong_phase` außerhalb des Spiels. `stale_handle` bei einer anderen Verbindung. |
| `channel_open(channel)` | Öffnet jederzeit einen Kanal im Spiel, wie die Plugin-Nachrichten von Bukkit. Beliebig viele Plugins können denselben offen haben. Clients erfahren davon, und was sie senden, löst `"client_payload"` in der Region des Spielers aus. Ein deaktiviertes oder neu geladenes Plugin gibt seine Kanäle frei. | `bad_argument` für einen Namen, der keine ID ist. `conflict` für einen Kanal, den ein Plugin beim Laden registriert hat, für `minecraft:register`, `minecraft:unregister` und `velocity:player_info`. |
| `channel_close(channel)` | Gibt einen vom Plugin geöffneten Kanal frei. Clients erfahren davon, sobald ihn niemand mehr offen hat. Einer aus `channel_open_quietly` endet ohne Mitteilung. | Wie `channel_open`. |
| `channel_open_quietly(channel, at_join)` | Öffnet einen Kanal wie `channel_open`, teilt ihn Clients aber nur so mit, wie Paper es tut, für ein Plugin, das sich nach Paper richtet. Beim Öffnen und Schließen erfährt niemand etwas. Mit `at_join` erfährt jeder Client beim Beitritt davon: in einem `minecraft:register` direkt nach der Marke in der Konfigurationsphase und in einem direkt nach der Anmeldung in der Spielphase, mit einem NUL-Byte nach jeder ID. Ohne das erfährt es kein Client. | Wie `channel_open`. |
| `player_send_payload(player, channel, payload)` | Sendet einem Spieler nach dem Aufruf Nutzdaten auf einem vom Plugin geöffneten Kanal. Sie entfallen, wenn der Client den Kanal nicht angemeldet hat. | `bad_argument` über 1 MiB. `stale_handle` für einen Spieler, der gegangen ist. |

Bei Aufrufen aus einer Region oder der globalen Instanz bedeutet Erfolg, dass die Daten in der Warteschlange stehen. Nach dem Aufruf sendet der Netzwerk-Thread sie oder verwirft sie, falls die Verbindung beendet ist, der Kanal im aktuellen Zustand geschlossen ist oder der Client ihn im Spiel nicht angemeldet hat. Verwende das aktuelle Verbindungs-Handle, das `player_connection` für einen angemeldeten Spieler liefert. Das spezielle Handle für die Verbindung des laufenden Netzwerkaufrufs führt hier zu `stale_handle`.

Netzwerkaufrufe haben keinen Zugriff auf die Welt. Um im Spiel auf Nutzdaten zu reagieren, ermittelst du den Absender mit `connection_player` und sendest mit `message_send` eine Nachricht an seine Region (siehe [Aufgaben und Nachrichten](tasks-and-messages.md)). Nur bei erfolgreichem Aufruf geht die Nachricht an die Region, die sie am nächsten Synchronisationspunkt erhält. Als Nutzdaten eignen sich die NBT-Daten und der Kanal einer `@message`-Struktur, etwa `ctx.message_send(MESSAGE_TARGET_PLAYER, player.raw, M.channel(), to_bytes(m.to_nbt()), 0)`.

### Felder lesen und schreiben {#reading-and-writing-fields}

`calcite.payloads` liest und schreibt die Felder von Nutzdaten so wie `FriendlyByteBuf` von Minecraft (`PacketByteBuf` in den Yarn-Namen). Damit kann ein Plugin mit dem Client-Teil einer Mod kommunizieren. Verwende die Felder in derselben Reihenfolge wie der Codec der Mod.

```calx
import calcite.{AbiError}
import calcite.payloads.{PayloadReader, PayloadWriter}

// Reads what the client's mod sent: a mode, a name and a list of numbers.
fn read_settings(data: own List<u8>) -> (i32, String, List<i32>) ! AbiError {
    var r = PayloadReader.new(data)
    let mode = try r.var_int()
    let name = try r.text(64)
    var numbers = List<i32>()
    for _ in 0..try r.count() {
        numbers.push(try r.var_int())
    }
    try r.finish()
    return (mode, name, numbers)
}

// Makes the answer: whether it was accepted, and why.
fn answer(accepted: bool, why: String) -> List<u8> ! AbiError {
    var w = PayloadWriter.new()
    w.bool(accepted)
    try w.text(why)
    return w.bytes
}
```

Ein fehlendes oder fehlerhaftes Feld führt zu `bad_layout`, Text, der kein UTF-8 ist, zu `bad_utf8`. Ein Client kann beliebige Daten senden. Fange diese Fehler deshalb im Handler ab, verwirf die Nutzdaten und gib 0 zurück. Ein negativer Status zählt als Ausführungsfehler, und zu viele davon schalten das Plugin ab. `count` lehnt eine Liste ab, die nicht in die verbleibenden Bytes passt. Übergib die Mindestanzahl an Bytes pro Element, etwa `count(8)` für long-Werte. `finish` schlägt fehl, wenn Bytes übrig sind. Die Rohdaten späterer Aufrufe einer Konfigurationsaufgabe beginnen mit dem Kanalnamen, den `text` liest. `NetPayload.TaskReply` enthält Kanal und Inhalt bereits getrennt. Für Item-Stapel, Textkomponenten und Registry-Einträge gibt es hier keine Lesefunktion.

Lies ein unbenanntes NBT-Tag mit `try r.nbt()` und schreibe es mit `try w.nbt(value)`. Der Wert hat den Typ `std.nbt.Tag?`, und `none` ist eine einzelne Null. In der Mod nimmt `FriendlyByteBuf.readNbt()` nur ein Compound oder `none` an, `ByteBufCodecs.TAG` dagegen jedes Tag, aber nicht `none`. Pro Feld sind 65536 Bytes, 4096 Tags und 32 verschachtelte Container erlaubt, einschließlich der Hüllen gemischter Listen. Ist ein Tag fehlerhaft oder überschreitet es diese Grenzen, schlägt `r.nbt()` mit `bad_layout` fehl, und die Leseposition bleibt gleich. Lässt sich ein Tag nicht schreiben, schlägt `w.nbt` mit `bad_argument` fehl und fügt nichts an.

## Konfigurationsaufgaben {#configuration-tasks}

`config_task_register(name)` registriert beim Laden eine Aufgabe. Bei der Anmeldung führt die Verbindung nach dem Registry-Abgleich alle Aufgaben in der Reihenfolge ihrer Registrierung aus und wartet jeweils auf den Abschluss.

Um eine Aufgabe für einen Spieler im Spiel zu wiederholen, rufe `player_reconfigure(player, task)` im Bereich seiner Region oder des Servers auf. Dazu brauchst du `player_admin` und `modded_clients`. Die Aufgabe muss dein Plugin registriert haben. Ein erfolgreicher Aufruf reiht die Anfrage ein, und der Aufruf der Aufgabe selbst zeigt, dass sie ausgeführt wurde. Ein beschäftigter Spieler ergibt `conflict`: wenn er schläft, ein Menü geöffnet hat, Gegenstände am Mauszeiger oder im Handwerksfeld hat oder gerade erst beigetreten ist oder teleportiert wurde. Frag etwas später noch einmal. Ein Client, den ein Plugin übersetzt oder der über ein Gateway kam, ergibt `unsupported`, ebenso jede Anfrage während einer Aufzeichnung oder Wiedergabe. Die Tick-Barriere kann eine Anfrage trotzdem verwerfen, wenn der Spieler im selben Tick beschäftigt wurde, ein anderes Plugin zuerst gefragt hat oder der Server stoppt, neu startet oder die Registries wechselt.

Der Spieler bleibt in der Welt und andere Spieler können beitreten. Sobald der Client den Wechsel bestätigt und die Registries abgeglichen hat, läuft nur die gewählte Aufgabe. Mit `connection_state_write` und `connection_state_read` kannst du dir eine frühere Ausführung merken. Antworte im Callback der Aufgabe mit `config_task_finish`. Die Zustimmung leitet die letzte Bestätigung des Clients ein. Bei Ablehnung, Fehler, Deaktivierung oder Austausch des zuständigen Plugins sowie nach 30 Sekunden für den gesamten Vorgang wird die Verbindung getrennt. Die üblichen Fristen für Clientbestätigungen gelten weiterhin. Bis dahin kann der Spieler nichts tun, aber weiterhin Schaden nehmen. Wähle also einen sicheren Moment.

Eine Aufgabe beginnt als `CALL_KIND_CONFIG_TASK` im Netzwerk-Scope. Ziel ist das Handle der Aufgabe. Als Eingabe erhält sie die bisher vom Client angemeldeten Kanäle, getrennt durch NUL-Bytes. Die Aufgabe kann sofort enden oder auf den Client warten. Während der Wartezeit löst jede Sendung auf einem Kanal des Plugins einen weiteren Aufruf der Aufgabe aus. Die Eingabe beginnt mit dem Kanalnamen als Protokollzeichenkette (Länge als VarInt, dann UTF-8). Darauf folgen die Nutzdaten.

Ist die Aufgabe nach 30 Sekunden noch offen oder wird ihr Plugin während der Wartezeit deaktiviert, trennt der Server die Verbindung mit der Vanilla-Meldung für inkompatible Clients.

| Aufruf | Wirkung | Mögliche Fehler |
| --- | --- | --- |
| `config_task_register(name)` | Registriert beim Laden eine Aufgabe und gibt ihr Handle zurück. Bei Namen ohne Namensraum dient die Plugin-ID als Namensraum. | `bad_argument` bei fremdem Namensraum oder ungültiger ID. `conflict` bei bereits vergebenem Namen. `wrong_phase` nach dem Laden. |
| `config_task_finish(connection, task, accept, reason)` | Schließt die Aufgabe für diese Verbindung ab. Bei gesetztem `accept` folgt die nächste Aufgabe. Andernfalls trennt der Server die Verbindung und zeigt die NBT-Textkomponente `reason` an. Ist `reason` leer, erscheint die Vanilla-Meldung für inkompatible Clients. | `bad_handle`, wenn `connection` oder `task` nicht den passenden Handle-Typ hat. `wrong_phase` außerhalb des eigenen Aufgabenaufrufs, bei einer anderen Aufgabe oder beim zweiten Abschluss im selben Aufruf. `stale_handle` bei einer anderen Verbindung. `budget_exceeded` bei mehr als 8 MiB vorgemerkten Änderungen. |

## Registry-IDs zuordnen {#registry-remapping}

Mods können Registry-Einträge hinzufügen, die der Client anders nummeriert als der Server. Mit `registry_remap(connection, registry, mapping)` gibst du Calcite die Nummerierung des Clients für eine Registry vor. Ab dann übersetzt Calcite die an diesen Client gesendeten IDs. `mapping` enthält Paare von `u32`-Werten im Little-Endian-Format, jeweils zuerst die Server-ID und dann die Client-ID. Nicht aufgeführte IDs bleiben unverändert. Eine leere Zuordnung entfernt die Übersetzung für diese Registry und Verbindung. Ändert eine Konfigurationsaufgabe die Zuordnung einer Registry mit Tags, erhält der Client die Tags nach Abschluss der Aufgaben erneut, einschließlich der Plugin-Blöcke, die er nun kennt.

| Aufruf | Wirkung | Mögliche Fehler |
| --- | --- | --- |
| `registry_remap(connection, registry, mapping)` | Übersetzt die Netzwerk-IDs einer Registry für eine Verbindung. In allen Netzwerkaufrufen außer Paketaufrufen verfügbar. | `bad_argument` bei unbekannter Registry, einer Länge, die kein Vielfaches von 8 ist, doppelter Server-ID, Zuordnung zweier Server-IDs zu derselben Client-ID oder ungültiger Client-ID. Bei datengesteuerten Registries müssen die Paare die enthaltenen IDs untereinander vertauschen. Für Blöcke gilt `bad_argument` auch bei ungültigen Block-IDs, der Abbildung eines anderen Blocks auf Luft (0) oder abweichender Anzahl von Blockzuständen, sofern die Blöcke ihre IDs nicht zyklisch tauschen. `wrong_phase` bei einem Paketaufruf. `stale_handle` bei einer anderen Verbindung. |
| `registry_remap_fallback(connection, registry, mapping)` | Legt für ausgehende Pakete einer Verbindung eine Ersatzzuordnung fest, die mehrere IDs auf dieselbe ID abbilden kann, etwa neue Blockzustände auf Stein. Erfordert `raw_packets`. Für `block` gelten Paare der Form `(server_block_state_id, client_block_state_id)`, für andere Registries `(server_id, client_id)`. Eine leere Zuordnung hebt die Einstellung auf. | `bad_argument` bei unbekannter Registry, einer nicht durch 8 teilbaren Länge, doppelter Server-ID oder Client-ID außerhalb des gültigen Bereichs. `stale_handle` bei einer anderen Verbindung. |

## Registries aus Datenpaketen {#data-pack-registries}

Eine Mod kann eine eigene Datenpaket-Registry hinzufügen, die der Server wie die Vanilla-Registries für Biome und Verzauberungen an alle Clients sendet. Bei Fabric und NeoForge übernimmt die Mod diese Synchronisierung. Ein solcher Client erwartet die Registry von jedem Server. Fehlt sie, scheitert bereits die erste ID-Abfrage. `pack_registry_send(connection, registry, folder)` sendet sie aus den aktiven Datenpaketen, einschließlich des [Ordners `data`](packaging.md) des Plugins. Rufe die Funktion in einer Konfigurationsaufgabe auf, wenn die angemeldeten Kanäle des Clients die Mod erkennen lassen.

| Aufruf | Wirkung | Mögliche Fehler |
| --- | --- | --- |
| `pack_registry_send(connection, registry, folder)` | Sendet die Registry `registry`, etwa `mymod:gem_type`, nach Rückkehr aus dem Aufruf in der Reihenfolge der eigenen Nutzdaten. Die Einträge stammen aus den `.json`-Dateien in `data/<namespace>/<folder>/` und seinen Unterordnern. Weitere Aufrufe für dieselbe Registry während derselben Konfiguration bleiben wirkungslos. | `bad_argument` bei ungültigem Registry- oder Ordnernamen. `denied`, wenn der Server die Registry selbst sendet. `wrong_phase` außerhalb der Konfiguration. `stale_handle` bei einer anderen Verbindung. `budget_exceeded` bei mehr als 8 MiB vorgemerkten Änderungen im Aufruf. |

Die Eintrags-ID lautet `<namespace>:<path>` ohne den Ordnernamen und ohne `.json`. Liegt dieselbe Datei in mehreren Paketen, gilt die letzte Version. Die Einträge sind nach ID sortiert. In dieser Reihenfolge nummeriert sie auch der Client. Der Host wandelt die JSON-Daten jeder Datei in NBT um. Für ganze Zahlen wählt er den kleinsten passenden Typ, für `true` und `false` jeweils ein Byte. Felder mit dem Wert null lässt er aus. Der Codec der Mod liest die Daten wie die Datei selbst. Bei ungültigem JSON, einem Nullwert in einer Liste oder einer Dateigröße über 1 MiB überspringt der Server die Datei und protokolliert den Grund. Eine Registry ohne Dateien wird leer gesendet.

Der Server liest die Dateien für den ersten Client und danach bei jedem `/reload` ein. Bereits verbundene Clients behalten ihre Daten bis zur nächsten Konfiguration.

## Protokollübersetzung und Verbindungszustand {#protocol-translation-and-connection-state}

Ein Plugin zur Protokollübersetzung kann während des Paketaufrufs für den Handshake mit `connection_translate(connection, client_protocol, flags)` eine Verbindung übernehmen. Dafür benötigt es `raw_packets`. Ab der Übernahme gelten die folgenden Regeln.

- Jeder eingehende Frame in Status, Login, Konfiguration und Spiel löst vor dem Dekodieren durch Calcite einen Aufruf vom Typ `CALL_KIND_FRAME` aus. Für jeden ausgehenden Frame erfolgt nach dem Kodieren ebenfalls ein Aufruf vom Typ `CALL_KIND_FRAME`. Das gilt auch für Pakete, die nur beobachtet werden dürfen oder den Zustand ändern.
- `target` enthält `state = target & 0xFF`, `direction = (target >> 8) & 0xFF` (`FrameDirection` mit 0 zum Server, 1 zum Client, 2 geschlossen und 3 angenommen) sowie `packet_id = target >> 16`. Bei `closed` ist nur Lesen zulässig. Schlägt ein Aufruf von `CALL_KIND_FRAME` fehl, trennt Calcite vorsorglich die Verbindung.
- `packet_read()` liefert den Paketinhalt. `packet_cancel()` verwirft den Frame. `packet_replace(data)` ersetzt den Inhalt bei unveränderter ID. `frame_replace(packet, data)` ersetzt ID und Inhalt. `frame_emit(connection, direction, packet, data)` sendet zusätzliche Frames in beide Richtungen, auch aus dem globalen Scope.
- Ein Übersetzer, der die Verbindung mit `TRANSLATE_FLAG_BATCH_FRAMES` übernimmt, bekommt die Pakete an den Client im Spiel gemeinsam (Nebenversion 181): am Ende des Ticks oder früher, wenn etwas nach ihnen kommen muss, etwa ein Paket vom Client. Ein Aufruf kann viele davon beantworten. `frame_next()` geht zum nächsten Paket weiter und liefert dessen Ziel. Was der Aufruf davor getan hat, bleibt die Antwort auf das vorige Paket. Es liefert 0, wenn keines mehr übrig ist oder wenn ein Zehntel der Zeit eines Aufrufs verbraucht ist. Der Rest kommt dann in einem eigenen Aufruf. Calx-Plugins leiten Frames mit `calcite.abi.connection_frames` weiter, das dies für einen `ConnectionFrames`-Handler übernimmt. Was ein Aufruf neben seiner Antwort tut, gilt später als ohne das Flag. `registry_remap` und `packet_intercept_for` wirken nicht auf die bereits wartenden Pakete, mit `packet_send` Gesendetes kommt nach ihnen, und andere Aufrufe lesen das mit `connection_state_write` Gespeicherte erst nach ihrer Übergabe. Ein älterer Server beantwortet das Flag mit `bad_argument`. Prüfe daher `abi_version()`, bevor du es setzt.
- Im Online-Modus verwendet die X25519-Sitzungsschlüsselableitung die ursprüngliche Protokollversion des Client-Handshakes oder den mit `connection_translate` bzw. `connection_protocol_set` gesetzten Wert. Damit können Clients der Version 26.4 (778) auch nach dem Umschreiben des Handshakes im Online-Modus beitreten.
- Während des Logins darf der Übersetzer in `CALL_KIND_FRAME`-Aufrufen außer `closed` und `accepted` Vorgänge mit `async_http` und `async_sql` starten. Mit `TRANSLATE_FLAG_OWN_LOGIN` übernimmt das Plugin den gesamten Nachrichtenaustausch beim Login. Calcite leitet die Login-Frames an `CALL_KIND_FRAME` weiter. Das Plugin steuert `connection_set_encryption` und `connection_set_compression` in der exakten Aufrufreihenfolge mit `frame_emit` sowie den Abschluss über `connection_login_complete`.
- Soll die Erfolgsmeldung erst nach der Zulassung erfolgen, übernimm die Verbindung mit `TRANSLATE_FLAG_OWN_LOGIN` und `TRANSLATE_FLAG_NOTIFY_ACCEPTED`. Rufe `connection_login_complete` mit dem vorgeschlagenen Profil auf. Nach erfolgreicher Zugangsprüfung und Beendigung einer etwaigen früheren Sitzung ruft Calcite den Übersetzer einmal mit `FRAME_DIRECTION_ACCEPTED` im Login-Zustand und mit Paket-ID null auf. Lies das endgültige Profil mit `packet_read()` als unbenanntes NBT mit `name`, `uuid` aus vier Ganzzahlen und optionalen `properties`. Sende die Antwort über `clientbound` mit `frame_emit`, bevor Calcite die Konfiguration beginnt oder auf die Bestätigung des Clients wartet. Der Benachrichtigung liegt kein Paket zugrunde. Daher liefern `serverbound` mit `frame_emit`, `packet_cancel`, `packet_replace` und `frame_replace` den Fehler `wrong_phase`. Bei Ablehnung oder Verbindungsabbruch während der Prüfung bleibt die Benachrichtigung aus. Das Flag verändert weder die Authentifizierung noch die Zugangsprüfung.
- Für Versionen von 1.8 bis einschließlich 26.3 kann der Übersetzer beim Login-Handshake `TRANSLATE_FLAG_LEGACY_LOGIN` anfordern. Die angegebene Protokollversion muss dem ursprünglichen Handshake des Clients entsprechen. Im Online-Modus übernimmt Calcite Schlüsselaustausch, Verschlüsselung und Sitzungsprüfung. Leite beide `key`-Pakete unverändert weiter. Bei Versionen von 1.19 bis 1.19.2 liest Calcite vor der Übersetzung des Hello-Pakets die Anmeldedaten und prüft signierte Challenges und Zertifikate. Der Übersetzer bleibt für den Kompressionswechsel und die Umwandlung der erfolgreichen Login-Antwort zuständig. Das Flag ist mit `own_login` unvereinbar. Bei `velocity-forwarding=true` entfällt der Schlüsselaustausch. Calcite fragt den Proxy wie bei einem nativen Client mit `custom_query` auf `velocity:player_info` nach den Spielerdaten. Leite Anfrage und Antwort unverändert weiter. Clients vor 1.13 kennen dieses Paket nicht und werden beim Handshake abgewiesen.
- Mit `TRANSLATE_FLAG_RESUME` bleibt der Spieler bei einem Neustart im laufenden Betrieb verbunden (ab Minor-Version 21). Das alte Plugin übersetzt auch nach `on_unload` weiter, bis der neue Prozess übernimmt. Dieser übergibt den ursprünglichen Client-Handshake an seine Plugins. Das Plugin, das die Verbindung mit diesem Flag beansprucht, setzt die Übersetzung fort. Die ersten Frames gehen im Zustand `play` an den Client und leeren Bossbalken (`boss_event`) und Tab-Liste (`player_info_remove`). Danach folgt `start_configuration`. Vom bisherigen Verbindungsverlauf kennt das neue Plugin nur den letzten Stand, den das Plugin mit derselben ID im alten Prozess mit `connection_state_write` gespeichert hat. Diesen liefert `connection_state_read` ab dem `handshake`-Aufruf. Die Daten können aus einer anderen Plugin-Version stammen. Konfiguration, `login` und Welt folgen wie bei einem neuen Beitritt. Für Clients vor 1.20.2 ohne Konfigurationsphase beantwortet das Plugin `start_configuration` und die Folgepakete selbst und veranlasst beim neuen `login` einen Neustart der Clientsitzung. Übernimmt kein Plugin die Verbindung, wird sie geschlossen. Ohne das Flag erhält der Spieler beim Anhalten des Servers die Aufforderung, erneut beizutreten. Bei einem Absturz endet die Verbindung in beiden Fällen. Der Spieler kann erneut beitreten.
- `connection_state_read` und `connection_state_write` halten über mehrere Aufrufe hinweg bis zu 256 KiB private Plugin-Daten pro Verbindung vor. Beim Trennen werden sie freigegeben. `connection_info` liefert Metadaten zum Verbindungs- und Serverprotokoll einschließlich des aktuellen Verbindungs-Handles. `connection_mods` liefert die Mods, die der Client nach eigenen Angaben hat. `connection_disconnect` sendet ein zum Zustand passendes Trennungspaket, auch bei eigenen Ablehnungen im Handshake. `config_read` funktioniert im Netzwerk-Scope. Bei `status_ping` lässt sich das Feld `protocol` ändern.
- Ältere Clients wie 1.8 überlassen dem Server die Bewegung von Reittieren und Fahrzeugen. Aktuelle Clients steuern sie selbst und senden `move_vehicle`. Mit `connection_server_steers(connection, true)` übernimmt Calcite die Steuerung für eine vom Plugin übernommene Verbindung. Für Pferd, Kamel, Schwein, Schreiter, Nautilus, fröhlichen Ghast, Boot oder Floß verwendet Calcite wie ein aktueller Client die zuletzt per `player_input` gemeldeten Tasten, die Blickrichtung und die Reitsprünge (`player_command`). Der Spieler erhält wie alle Beobachter die Bewegungsdaten. Seine eigenen `move_vehicle`-Pakete dafür bleiben wirkungslos. Aktiviere die Funktion im Spiel, etwa beim an den Client gerichteten `login`-Frame. Sie ist zunächst ausgeschaltet und behält ihren Wert bis zur nächsten Änderung oder zum Ende der Verbindung. Andere Verbindungen bleiben unberührt.
- Verwende `connection_clicks_by_item(connection, true)`, wenn der übernommene Client die Gegenstandskomponenten des Servers nicht vollständig beschreiben kann. Bei `container_click` meldet der Client den Inhalt jedes geänderten Slots. Calcite sendet abweichende Slots erneut. Ist die Option aktiv und enthält ein Stapel im Klick weder gesetzte noch entfernte Komponenten, vergleicht Calcite nur Gegenstand und Anzahl. So muss es verzauberte oder benannte Stapel nicht nach jedem Klick erneut senden. Leite korrekte Komponenten-Hashes weiter. Sind sie nicht korrekt darstellbar, lasse alle weg. Schon ein einziger Hash löst den vollständigen Vergleich aus. Der Server bewegt in jedem Fall seine eigenen Stapel. Bei veralteter Zustands-ID sendet er weiterhin das gesamte Menü. Setze die Option im Spiel. Sie ist anfangs aus und gilt bis zur nächsten Änderung oder zum Verbindungsende.
- Verwende `connection_use_once(connection, true)`, wenn der übernommene Client unbekannte Blöcke oder Gegenstände durch andere ersetzt sieht. Ein Klick kann bis zu vier Aktionen auslösen. Zuerst verwendet der Spieler die Haupthand am Block oder an der Entität, dann die Haupthand allein und anschließend die Nebenhand auf dieselbe Weise. Ein Client der Serverversion hört nach dem ersten Erfolg auf. Ein älterer Client erkennt den Erfolg unter Umständen nicht. Dann wirft er nach dem Einlegen einer Perle in einen verzierten Krug gleich noch eine oder platziert nach dem Wachsen von Kupfer mit einer Honigwabe eine Fackel aus der Nebenhand. Mit dieser Option bleiben weitere Aktionen desselben Klicks nach dem ersten Erfolg wirkungslos. Der Client erhält das Inventar und die angeklickten Blöcke erneut. Bei geöffnetem Menü kommt der Nebenhand-Slot als `set_player_inventory`. War die Aktion erfolglos, kommt die nächste an die Reihe. Leite alles unverändert weiter, auch Bewegungen und Tick-Enden. Abgesehen von Schwungbewegungen und Antworten an den Server beendet jede weitere Eingabe den Klick. Er endet auch nach mehr als einem Tick. Kam nach einer Aktion an einem Block oder einer Entität nicht einmal eine Schwungbewegung und ist dein Plugin für API 1.179 oder neuer kompiliert, endet er erst nach mehr als 10. Eine Ausnahme sind die Bewegungen unmittelbar vor `use_item` bei Clients von 1.17 bis 1.20.6, die dieselbe Position wiederholen oder beim Reiten eine beliebige Position melden. Lässt du eine Schwungbewegung weg, sende an ihrer Stelle ein `client_tick_end`, denn sie zeigt, dass das Spiel des Clients den Klick selbst angenommen hat. Setze die Option im Spiel. Sie ist anfangs aus und gilt bis zur nächsten Änderung oder zum Verbindungsende.
- `connection_loads_pack(connection, on)` ist für einen übernommenen Client, der ein Ressourcenpaket lädt, das Calcite nicht selbst anbietet. Ein Spiel bis 1.12.2 steht still, solange es eines lädt, und beantwortet dabei keine Keep-Alives. Schalte es ein, wenn der Client das Paket annimmt, und noch einmal, wenn er es heruntergeladen hat. Danach darf er so lange schweigen, wie `resource-pack-load-seconds` angibt. Schalte es aus, sobald er wieder antwortet. Bei Paketen, die Calcite solchen Spielen anbietet, ist das nicht nötig.
- Mit `connection_resend(connection)` aktualisierst du die Darstellung derselben Blöcke und Gegenstände für einen übernommenen Client, etwa nachdem er im Spiel ein Ressourcenpaket akzeptiert hat. Calcite sendet die bereits vorhandenen Chunks nach den noch ausstehenden erneut, die nächsten zuerst und im Tempo des Clients. Übersetze jeden eintreffenden Frame nach den neuen Regeln. Der Client behält währenddessen die vorhandenen Chunks und erhält weiterhin Änderungen und Bewegungen. Daher können bis zum erneuten Empfang eines Chunks beide Darstellungen gleichzeitig sichtbar sein. Inventar und geöffnetes Menü werden sofort aktualisiert. Entitäten werden nicht erneut gesendet. Rufe die Funktion im Spiel nur einmal pro Änderung auf. Ein erneuter Aufruf während der Übertragung beginnt von vorn.
- Mit `connection_resend_chunk(connection, chunk_x, chunk_z)` sendest du einem übernommenen Client einen ganzen Chunk, wenn das günstiger ist als eine Liste seiner Änderungen. Bis einschließlich 1.13.2 berechnen Clients die Beleuchtung für jeden Block eines `section_blocks_update` selbst. Eine große Fläche hoch über dem Boden kann das Spiel daher sekundenlang anhalten. Ein Chunk enthält die Beleuchtung bereits. Verwirf das Änderungspaket, rufe die Funktion auf und übersetze den eintreffenden Chunk. Das dauert meist nur wenige Ticks. Der Versand wartet auf die Beleuchtungsberechnung für Änderungen vor dem Aufruf und enthält alle Änderungen bis zum Versand.
- Mit `connection_resend_light(connection, chunk_x, chunk_z, lowest_section, highest_section)` sendest du einem übernommenen Client die Beleuchtung erneut, wenn er statt eines unbekannten Blocks einen anderen angezeigt bekommt. Clients berechnen das Licht um einen geänderten Block selbst. Eine Lampe, die als Block ohne Licht erscheint, bleibt daher dunkel, bis der Chunk erneut eintrifft. Rufe die Funktion auf, wenn du eine solche Änderung übersetzt, und zwar für jeden Chunk, den das Licht erreicht, auch für die benachbarten, und gib die Abschnitte an, die das Licht erreicht. Der Client erhält ein `light_update` mit der Beleuchtung des Servers, sobald sie berechnet ist, meist im nächsten Tick. Du musst dafür kein Paket verwerfen.
- Mit `TRANSLATE_FLAG_CONNECTION_HEAP` laufen die `CALL_KIND_FRAME`-Aufrufe jeder übernommenen Verbindung in einem eigenen dauerhaften Heap. Das Limit bestimmt `heap-mb` des Plugins. Nur native Calx-SDK-Plugins unterstützen diese Option. Andere Laufzeitumgebungen sowie C-Plugins ohne `calcite_sdk_frame_root` erhalten `unsupported`. Leite Frames über `calcite.abi.connection_frame` an einen `ConnectionFrames`-Handler weiter. Das SDK erstellt ihn beim ersten Frame, verwendet ihn für weitere Frames und gibt den Heap bei Verbindungsende, Fehler, Entladen oder Deaktivierung des Plugins frei. Endet eine Verbindung vor dem ersten Frame, wird kein Heap angelegt. Serverweit sind so viele dauerhafte Verbindungs-Heaps gleichzeitig aktiv, wie der Spielport Verbindungen annimmt, also `max-players` + 256, aber höchstens 768, damit für die Weltgenerierung und andere Plugins welche übrig bleiben. Weitere Verbindungen werden mit einer Warnung abgewiesen. Das Plugin bleibt aktiv und erhält keinen Fehlerpunkt. Der Server protokolliert den ersten Fall sofort und fasst weitere Fälle der nächsten Minute mit ihrer Anzahl in einer Zeile zusammen.

Die Serverseite einer Mod mit eigenen Blöcken, Menüs und Nutzdaten benötigt meist eine [Live-Instanz](live-instance.md#clients-with-the-mod). Diese erhält auch alle Daten, die Clients auf Kanälen im Namensraum des Plugins senden.

Die vollständige Referenz findest du unter [Netzwerk](api/net.md).
