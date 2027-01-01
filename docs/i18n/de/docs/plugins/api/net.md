---
title: Protokoll und Verbindungen
description: Rohe Pakete lesen, ändern und senden, eigene Nutzdatenkanäle verwenden und über Anmeldungen entscheiden.
---

# Protokoll und Verbindungen

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Rohe Pakete, Handshake, eigene Nutzdatenkanäle, Konfigurationsaufgaben, Neuzuordnung von Registry-IDs und Anmeldeentscheidungen. Funktionen für rohe Pakete sind an die Protokollversion gebunden.

## packet_intercept

Fängt Pakete eines bestimmten Typs ab, die ein Client sendet oder empfängt. Sie lösen `packet`-Aufrufe im Netzwerkkontext aus. Während der Anmeldung lautet das Ergebnis `unsupported`, für Calcite vorbehaltene Pakete `denied`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 122 | 1.0 | global, nur in der Ladephase | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_packet_intercept(uint64_t ctx, uint32_t state, uint32_t direction, uint32_t packet, uint32_t priority, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | Der Verbindungszustand. |
| `direction` | [`enum:Direction`](types.md#direction) | Die Übertragungsrichtung. |
| `packet` | `u32` | Die ID des Pakets in dieser Protokollversion. |
| `priority` | [`enum:Priority`](types.md#priority) | Wann der Handler ausgeführt wird. |

Ergebnis: [`handle:subscription`](README.md#handles). Das Abonnement.

## packet_read

Die Nutzdaten des abgefangenen Pakets ohne Länge und Paket-ID.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 123 | 1.0 | net | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_packet_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Der Inhalt.

## packet_replace

Ersetzt die Nutzdaten des abgefangenen Pakets. Bei Serverpaketen lautet das Ergebnis `denied`, wenn der Client mit Listenindizes antwortet, und `bad_argument` bei mehr als 1 MiB Nutzdaten.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 124 | 1.0 | net | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_packet_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `data` | `bytes` | Der neue Inhalt. |

Gibt bei Erfolg 0 zurück.

## packet_cancel

Verwirft das abgefangene Paket. Die Funktion gibt `denied` für den Handshake und für Serverpakete zurück, deren Inhalt Calcite für die Verbindung speichert oder auf deren Beantwortung durch den Client es wartet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 125 | 1.0 | net | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_packet_cancel(uint64_t ctx);
```

Gibt bei Erfolg 0 zurück.

## packet_send

Sendet ein vom Plugin erstelltes Paket über eine Verbindung. Im Serverbereich geht es in der Reihenfolge der Nachrichten, Titel und Menüs desselben Aufrufs hinaus, aus einer Region oder der globalen Instanz zu Beginn des nächsten Ticks.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 126 | 1.0 | region, global, net, server, live | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_packet_send(uint64_t ctx, uint64_t connection, uint32_t state, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die Verbindung. |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | Der für das Paket vorgesehene Zustand. Die Verbindung muss sich in diesem Zustand befinden. |
| `packet` | `u32` | Die ID des Pakets. |
| `data` | `bytes` | Der Inhalt. |

Gibt bei Erfolg 0 zurück.

## handshake_read

Der vom Client gesendete Handshake der aktuellen Verbindung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 127 | 1.0 | net | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_handshake_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Die Nutzdaten des Handshake-Pakets.

## handshake_replace

Ersetzt den Handshake der aktuellen Verbindung, bevor Calcite ihn liest, etwa bei der Weiterleitung durch einen Proxy.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 128 | 1.0 | net | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_handshake_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `data` | `bytes` | Der neue Inhalt. |

Gibt bei Erfolg 0 zurück.

## channel_register

Registriert einen eigenen Nutzdatenkanal, den der Server in `minecraft:register` ankündigt. Die Nutzdaten dieses Kanals erhältst du als Eingabe des Aufrufs.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 129 | 1.0 | global, nur in der Ladephase | `modded_clients` | `modded_clients` | versionsunabhängig |

```c
int32_t calcite_v1_channel_register(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t states);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `channel` | `str` | Die ID des Kanals. |
| `states` | `u32` | Die Zustände, in denen der Kanal geöffnet ist, mit einem Bit pro `ProtocolState`-Wert. |

Gibt bei Erfolg 0 zurück.

## custom_payload_send

Sendet eigene Nutzdaten über einen registrierten Kanal. Bei regionalen und globalen Aufrufen bestätigt der Erfolg nur das Einreihen zum Versand. Auch nach erfolgreichem Aufruf verwirft die Netzwerkschicht die Daten, wenn die Verbindung veraltet ist, der neue Protokollzustand den Kanal nicht unterstützt oder der Client den Kanal im Spiel nicht angekündigt hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 130 | 1.0 | region, global, net, server, live | `modded_clients` | `modded_clients` | versionsunabhängig |

```c
int32_t calcite_v1_custom_payload_send(uint64_t ctx, uint64_t connection, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die Verbindung. |
| `channel` | `str` | Die ID des Kanals. |
| `payload` | `bytes` | Die Nutzdaten. |

Gibt bei Erfolg 0 zurück.

## config_task_register

Registriert eine Aufgabe, die vor Abschluss der Konfiguration für jede Verbindung ausgeführt wird, etwa zur Mod-Erkennung, Versionsprüfung oder Registry-Synchronisierung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 131 | 1.0 | global, nur in der Ladephase | `modded_clients` | `modded_clients` | versionsunabhängig |

```c
int32_t calcite_v1_config_task_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Der Name der Aufgabe im Namensraum des Plugins. |

Ergebnis: [`handle:config_task`](README.md#handles). Die Aufgabe.

## config_task_finish

Schließt eine Konfigurationsaufgabe für eine Verbindung ab. Anschließend wird die Konfiguration fortgesetzt oder die Verbindung zum Client getrennt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 132 | 1.0 | net | `modded_clients` | `modded_clients` | versionsunabhängig |

```c
int32_t calcite_v1_config_task_finish(uint64_t ctx, uint64_t connection, uint64_t task, uint32_t accept, const uint8_t* reason_ptr, size_t reason_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die Verbindung. |
| `task` | [`handle:config_task`](README.md#handles) | Die Aufgabe. |
| `accept` | `bool` | Den Client fortfahren lassen. |
| `reason` | `bytes` | Der Ablehnungsgrund als NBT-Textkomponente oder ein leerer Wert. |

Gibt bei Erfolg 0 zurück.

## registry_remap

Ordnet die Netzwerk-IDs einer Registry für eine Verbindung neu zu, wenn die Mods des Clients die Einträge anders nummerieren.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 133 | 1.0 | net | `modded_clients` | `modded_clients` | versionsunabhängig |

```c
int32_t calcite_v1_registry_remap(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die Verbindung. |
| `registry` | [`enum:Registry`](types.md#registry) | Die Registry. |
| `mapping` | `bytes` | Paare von `u32`-Werten im Little-Endian-Format, jeweils zuerst die Server-ID und dann die Client-ID. |

Gibt bei Erfolg 0 zurück.

## auth_complete

Entscheidet über eine Anmeldung beim Authentifizierungsprovider. Verwende im Provider-Aufruf das Verbindungs-Handle und in einem späteren globalen Callback das Anmeldetoken aus dem Provider-Aufruf. Die Entscheidung gilt nur bei erfolgreichem Callback.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 134 | 1.0 | net, global, server, live | `auth` | `providers` | versionsunabhängig |

```c
int32_t calcite_v1_auth_complete(uint64_t ctx, uint64_t connection, uint32_t accept, const uint8_t* profile_ptr, size_t profile_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die aktuelle Verbindung im Netzwerkbereich oder das Token für die zurückgestellte Anmeldung im globalen Bereich. |
| `accept` | `bool` | Die Anmeldung zulassen. |
| `profile` | `bytes` | Ein unbenannter NBT-Compound mit `uuid` (Array aus vier Ganzzahlen), `name` (String) und `properties` (Liste von Compounds mit den Strings `name`, `value` und optional `signature`) oder bei Ablehnung die Textkomponente unter `reason`. |

Gibt bei Erfolg 0 zurück.

## packet_intercept_for

Aktiviert oder deaktiviert das Abfangen ausgehender Pakete durch das Plugin für eine Verbindung oder für alle aktuellen und künftigen Verbindungen. Die globale Einstellung löscht individuelle Einstellungen. Standardmäßig ist das Abfangen für jede Verbindung aktiv. Beim Laden lässt sich der Anfangszustand nur für alle Verbindungen gemeinsam festlegen. Bei einem Netzwerkaufruf gilt die Änderung für alle danach gesendeten Pakete, im Serverbereich für alles, was in der Reihenfolge des Aufrufs danach gesendet wird, sonst ab Beginn des nächsten Ticks. Die Funktion gibt `bad_handle` zurück, wenn das Abonnement nicht zum Abfangen ausgehender Pakete durch dieses Plugin gehört oder der Schlüssel kein Verbindungshandle ist, und `stale_handle` für eine nicht mehr bestehende Verbindung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 160 | 1.0 | global, region, net, server, live | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_packet_intercept_for(uint64_t ctx, uint64_t subscription, uint64_t connection, uint32_t on);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `subscription` | [`handle:subscription`](README.md#handles) | Ein mit `packet_intercept` eingerichtetes Abonnement für ausgehende Pakete. |
| `connection` | `u64` | Das Handle der Verbindung oder 0 für alle Verbindungen. |
| `on` | `bool` | Ob die entsprechenden Pakete abgefangen werden. |

Gibt bei Erfolg 0 zurück.

## connection_translate

Übernimmt während des Aufrufs zum Handshake-Paket exklusiv die Übersetzung der Rohframes für die aktuelle Verbindung. In der Status-, Anmelde-, Konfigurations- und Spielphase erhält das Plugin jeden eingehenden Frame als `frame`-Aufruf, bevor Calcite ihn dekodiert. Jeden ausgehenden Frame erhält es nach dem Kodieren als `frame`-Aufruf. Das gilt auch für Pakete, die nur beobachtet werden dürfen oder einen Zustandswechsel auslösen. Der Aufruf liefert `denied` bei `PRIORITY_OBSERVE`, `wrong_phase` außerhalb eines Aufrufs zum Handshake-Paket, `bad_argument` bei einer nicht positiven Protokollversion oder einem unbekannten Flag-Bit, `conflict` bei bereits durch ein anderes Plugin übernommener Verbindung und `stale_handle` für eine andere Verbindung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 206 | 1.3 | net | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_connection_translate(uint64_t ctx, uint64_t connection, int32_t client_protocol, uint32_t flags);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die aktuelle Verbindung. |
| `client_protocol` | `i32` | Die vom Client verwendete Protokollversion (positiv). |
| `flags` | [`enum:TranslateFlag`](types.md#translateflag) | Bitmaske der `TranslateFlag`-Optionen (0 für Standardübersetzung). |

Gibt bei Erfolg 0 zurück.

## frame_replace

Ersetzt die ID und die Nutzdaten des Pakets im aktuellen `frame`-Aufruf. Eingehende Pakete dekodiert Calcite anhand der neuen ID. Ausgehende Pakete gehen direkt an den Client, ohne die Einschränkungen für reine Beobachtung oder für Paket-IDs des Servers. Die Funktion gibt `wrong_phase` außerhalb eines eingehenden oder ausgehenden `frame`-Aufrufs zurück, `bad_argument` bei einer Paket-ID über `0x7FFFFFFF` oder mehr als 2 MiB Nutzdaten und `budget_exceeded` bei Überschreitung des Änderungslimits von 8 MiB pro Aufruf.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 207 | 1.3 | net | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_frame_replace(uint64_t ctx, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `packet` | `u32` | Die neue Paket-ID im Übertragungsprotokoll. |
| `data` | `bytes` | Die neuen Nutzdaten ohne Länge und Paket-ID. |

Gibt bei Erfolg 0 zurück.

## frame_emit

Sendet einen unverarbeiteten Protokollframe über eine Verbindung, die das Plugin mit `connection_translate` übernommen hat. `clientbound`-Frames gehen direkt an den Client, in der Reihenfolge der Aufrufe einschließlich `connection_set_encryption` und `connection_set_compression`. `serverbound`-Frames gelangen direkt zu Calcites Handler für eingehende Pakete, ohne erneut `frame` auszulösen. Im Gültigkeitsbereich `global` verarbeitet der Netzwerkthread den Frame. Die Funktion gibt `denied` zurück, wenn das Plugin die Verbindung nicht übernommen hat oder mit Priorität `PRIORITY_OBSERVE` läuft, `wrong_phase` im Zustand `closed`, bei Aufrufen des Authentifizierungsanbieters oder für `serverbound` im Zustand `accepted`, `bad_argument` bei ungültiger Richtung, einer Paket-ID über `0x7FFFFFFF` oder mehr als 2 MiB Nutzdaten, `stale_handle` bei nicht mehr bestehender Verbindung und `budget_exceeded` bei Überschreitung des Änderungslimits von 8 MiB pro Aufruf.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 208 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_frame_emit(uint64_t ctx, uint64_t connection, uint32_t direction, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die übernommene Verbindung. |
| `direction` | [`enum:Direction`](types.md#direction) | Ob das Paket als eingehendes Paket in Calcite eingespeist oder an den Client gesendet wird. |
| `packet` | `u32` | Die Paket-ID im Übertragungsprotokoll. |
| `data` | `bytes` | Die Nutzdaten des Pakets ohne Länge und Paket-ID. |

Gibt bei Erfolg 0 zurück.

## connection_state_read

Liest den privaten Bytepuffer dieses Plugins für `connection`. Wurde noch nichts geschrieben, ist das Ergebnis leer. Die Daten bleiben pro Plugin getrennt und werden beim Schließen der Verbindung automatisch freigegeben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 209 | 1.3 | net, region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_connection_state_read(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die Verbindung. |

Ergebnis: `bytes`. Die gespeicherten Bytes oder ein leerer Wert, wenn keine Daten vorliegen.

## connection_state_write

Speichert den privaten Bytepuffer dieses Plugins für `connection`. Bis zu 256 KiB sind zulässig. Ein leerer Wert löscht den Puffer. Die Daten sind noch im selben Aufruf sofort lesbar und bleiben für weitere Aufrufe bis zum Verbindungsende erhalten. Der Aufruf liefert `wrong_phase` bei `closed` oder Aufrufen des Authentifizierungsproviders.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 210 | 1.3 | net, region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_connection_state_write(uint64_t ctx, uint64_t connection, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die Verbindung. |
| `data` | `bytes` | Die zu speichernden Bytes (höchstens 256 KiB). Ein leerer Wert löscht den Puffer. |

Gibt bei Erfolg 0 zurück.

## connection_protocol_set

Legt die für die aktuelle Verbindung gespeicherte Client-Protokollversion fest. `connection_info` meldet diese Version. Im Online-Modus fließt sie bei der Anmeldung in die Ableitung des X25519-Sitzungsschlüssels ein. Der Aufruf liefert `denied` bei `PRIORITY_OBSERVE` oder wenn ein anderes Plugin die Verbindung mit `connection_translate` übernommen hat, `bad_argument` bei einer nicht positiven Protokollversion, `wrong_phase` bei `closed`, `accepted`, Aufrufen des Authentifizierungsproviders, nach Beginn der Anmeldeverschlüsselung oder während der Konfigurations- oder Spielphase und `stale_handle` für eine andere Verbindung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 211 | 1.3 | net | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_connection_protocol_set(uint64_t ctx, uint64_t connection, int32_t protocol);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die aktuelle Verbindung. |
| `protocol` | `i32` | Die positive Protokollversion des Clients. |

Gibt bei Erfolg 0 zurück.

## connection_info

Liefert die Metadaten für `connection` als unbenannten binären NBT-Compound mit `handle` (Long, Handle der aktiven Verbindung), `protocol` (Int, Client-Protokoll), `server_protocol` (Int), `server_version` (String), `state` (Int, `ProtocolState`), `online_mode` (Byte), `velocity_forwarding` (Byte), `compression_threshold` (Int, auf dem Server eingestellter Schwellenwert, -1 bei deaktivierter Komprimierung), `encrypted` (Byte), `compressed` (Byte), `translated` (Byte), `host` (String, tatsächliches Verbindungsziel), `typed_host` (String, Eingabe des Spielers, die bei Weiterleitung über einen SRV-Eintrag von `host` abweicht. Nur Clients ab 26.4 melden die Eingabe, sonst gilt `host`), `port` (Int), `peer_ip` (String), `peer_port` (Int) und seit 1.900 `transferred` (Byte), ob ein anderer Server den Client hierher geschickt hat, `brand` (String), wie sich der Client nennt, fehlt bis zu dieser Angabe, `channels` (List von String), die vom Client angemeldeten Kanäle für eigene Nutzdaten, und `options` (Compound), die Optionen des Clients: `locale` (String), `view_distance` (Int), `chat_visibility` (String: `full`, `system` oder `hidden`), `chat_colors` (Byte), `skin_parts` (Int, je ein Bit), `main_hand` (String: `left` oder `right`), `text_filtering` (Byte), `server_listing` (Byte) und `particles` (String: `all`, `decreased` oder `minimal`) und, solange ein Plugin den Spieler anders nennt, `display_name`, eine Textkomponente, und `display_end` (String), die `§`-Codes, mit denen er endet. Sobald ein Plugin sie gesetzt hat, sind `header` und `footer`, Textkomponenten, das, was über und unter der Liste des Spielers steht, und `tab_count` (Int) sagt, wie oft das gesetzt wurde.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 212 | 1.3 | net, region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_connection_info(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die Verbindung. |

Ergebnis: `bytes`. Ein unbenannter binärer NBT-Compound mit Metadaten zur Verbindung und zum Serverprotokoll.

## connection_disconnect

Trennt `connection` ordnungsgemäß mit der Begründung `reason`. Beim Handshake für Anmeldung oder Transfer und während der Anmeldung sendet der Server `login_disconnect`, während der Konfiguration oder im Spiel `disconnect`. In der Statusphase oder vor Eingang des Handshakes schließt er die Verbindung ohne Paket. So können Plugins die Standardmeldung von Calcite bei inkompatiblen Versionen ersetzen. Der Aufruf liefert `denied` bei `PRIORITY_OBSERVE` und `wrong_phase` bei `closed`, bei Aufrufen des Authentifizierungsproviders oder während der Übersetzung eines Trennpakets.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 213 | 1.3 | net, global, server, live | `raw_packets` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_connection_disconnect(uint64_t ctx, uint64_t connection, const uint8_t* reason_ptr, size_t reason_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die zu trennende Verbindung. |
| `reason` | `bytes` | Der Trennungsgrund als NBT-Textkomponente oder ein leerer Wert für die Standardmeldung. |

Gibt bei Erfolg 0 zurück.

## connection_set_encryption

Aktiviert die AES-128-CFB8-Transportverschlüsselung für eine mit `connection_translate` übernommene Verbindung. Die Reihenfolge der Aufrufe relativ zu `frame_emit` bleibt exakt erhalten. Übergib 16 Byte für die symmetrische Verschlüsselung vor 26.4 (`in_key = in_iv = out_key = out_iv = secret`) oder 64 Byte (`in_key[16] || in_iv[16] || out_key[16] || out_iv[16]`) für getrennte Schlüssel ab 26.4. Liefert `denied`, falls dieses Plugin die Verbindung nicht übernommen hat, `bad_argument` bei jeder anderen Länge und `wrong_phase` außerhalb der Anmeldung oder bei bereits aktiver Verschlüsselung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 214 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_connection_set_encryption(uint64_t ctx, uint64_t connection, const uint8_t* keys_ptr, size_t keys_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die übernommene Verbindung. |
| `keys` | `bytes` | 16 Byte (gemeinsames Geheimnis) oder 64 Byte (`in_key`, `in_iv`, `out_key`, `out_iv`). |

Gibt bei Erfolg 0 zurück.

## connection_set_compression

Legt die zlib-Komprimierung für die Übertragung auf einer mit `connection_translate` übernommenen Verbindung fest. Die Reihenfolge der Aufrufe relativ zu `frame_emit` bleibt exakt erhalten. Übergib einen nicht negativen Schwellenwert in Byte zum Aktivieren oder -1 zum Deaktivieren. Der Aufruf liefert `denied`, wenn dieses Plugin die Verbindung nicht übernommen hat, und `bad_argument` bei einem Schwellenwert unter -1.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 215 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_connection_set_compression(uint64_t ctx, uint64_t connection, int32_t threshold);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die übernommene Verbindung. |
| `threshold` | `i32` | Die Kompressionsschwelle in Bytes oder -1 zum Deaktivieren. |

Gibt bei Erfolg 0 zurück.

## connection_login_complete

Schließt die Anmeldung für eine Verbindung ab, die das Plugin mit `connection_translate` und `TRANSLATE_FLAG_OWN_LOGIN` übernommen hat. Calcite prüft wie üblich den Zugang (`pre_auth`, Sperren, Whitelist, Spielerlimit, Ereignis `player_login` und doppelte Anmeldungen), ohne Anmeldepakete für 26.4.1 zu senden. Anschließend beginnt sofort die Konfiguration (Standard). Ist `enter_configuration` auf 0 gesetzt, wartet Calcite stattdessen in `ProtocolSwitching` auf `login_acknowledged`. Liefert `denied`, wenn das Plugin die Verbindung nicht mit `own_login` übernommen hat oder die Priorität `PRIORITY_OBSERVE` gilt, und `wrong_phase` außerhalb der Anmeldung, bei `closed` oder wenn der Abschluss der Anmeldung bereits begonnen hat. Ein ungültiges Profil-Compound ergibt `bad_argument`. Das gilt bei mehr als 1 MiB, ungültigem Benutzernamen, mehr als 16 Eigenschaften oder einer Überschreitung der Grenzen für `name`, `value` und `signature` einer Eigenschaft (64/32767/1024 UTF-16-Codeeinheiten).

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 216 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_connection_login_complete(uint64_t ctx, uint64_t connection, const uint8_t* profile_ptr, size_t profile_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die übernommene Verbindung. |
| `profile` | `bytes` | Namenloses binäres NBT-Compound mit `name` (String, erforderlich) und den optionalen Feldern `uuid` (String mit Bindestrichen, Hex-String mit 32 Zeichen oder IntArray mit 4 Einträgen), `properties` (Liste mit bis zu 16 Compounds der Form `{name, value, signature?}`) und `enter_configuration` (Byte oder Int, Standardwert 1). |

Gibt bei Erfolg 0 zurück.

## registry_remap_fallback

Legt für eine Registry der aktuellen Verbindung eine ausgehende Ersatzzuordnung fest. Mehrere Server-IDs können dieselbe Client-ID verwenden, etwa um neuere Blöcke als Stein darzustellen. Ersetzt eine bestehende bijektive Zuordnung oder Ersatzzuordnung für diese Registry. Für `block` haben die Paare die Form `(server_block_state_id, client_block_state_id)`, für alle anderen Registrys `(server_id, client_id)`. Eine leere Zuordnung entfernt die aktive Ersatzzuordnung, ohne eine bijektive Zuordnung über `registry_remap` zu ändern. Liefert `denied` bei `PRIORITY_OBSERVE`, `wrong_phase` in Paket-Hooks außerhalb des Handshakes, bei `closed`, `accepted` oder Aufrufen des Authentifizierungsproviders, `bad_argument` bei unbekannter Registry, einer nicht durch 8 teilbaren Länge, doppelter Server-ID oder einer Client-ID außerhalb des gültigen Bereichs und `stale_handle` bei einer anderen Verbindung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 217 | 1.3 | net | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_registry_remap_fallback(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die aktuelle Verbindung. |
| `registry` | [`enum:Registry`](types.md#registry) | Die Registry. |
| `mapping` | `bytes` | Paare von `u32`-Werten im Little-Endian-Format, jeweils zuerst die Server-ID (bei `block` die Blockzustands-ID) und dann die Ersatz-ID des Clients. |

Gibt bei Erfolg 0 zurück.

## custom_payload_channel

Ermittelt den Kanal der aktuellen benutzerdefinierten Nutzdaten. Die numerische Zielkennung und die Nutzdatenbytes bleiben unverändert. Der Aufruf liefert `wrong_phase` außerhalb eines Netzwerk-Callbacks vom Typ `message` für einen Kanal dieses Plugins, auch während einer Konfigurationsaufgabe.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 240 | 1.6 | net | `modded_clients` | `modded_clients` | versionsunabhängig |

```c
int32_t calcite_v1_custom_payload_channel(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `str`. Die vollständige Kanal-ID mit Namensraum.

## connection_server_steers

Legt für ältere Clients mit Protokollübersetzung fest, ob der Server die Bewegung des vom Spieler auf `connection` gesteuerten Reittiers oder Fahrzeugs berechnet. Bei aktiver Option bewegt er Pferd, Kamel, Schwein, Schreiter, Nautilus, glücklichen Ghast, Boot oder Floß wie ein aktueller Client anhand der Tasten aus der letzten `player_input`-Meldung, der Blickrichtung und der Reitsprünge. Er sendet die Bewegung an den Spieler und alle Beobachter und ignoriert dafür eingehende `move_vehicle`-Pakete des Spielers. Die Option ist standardmäßig deaktiviert. Die Einstellung gilt bis zur nächsten Änderung oder bis die Verbindung endet. Der Aufruf liefert `denied` bei `PRIORITY_OBSERVE` oder wenn dieses Plugin die Verbindung nicht mit `connection_translate` übernommen hat, `wrong_phase` außerhalb der Spielphase sowie bei `closed`, `accepted` und Aufrufen des Authentifizierungsproviders und `stale_handle` für eine andere Verbindung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 267 | 1.12 | net | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_connection_server_steers(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die aktuelle, von diesem Plugin übernommene Verbindung. |
| `on` | `bool` | Ob der Server die Bewegung des gesteuerten Reittiers oder Fahrzeugs berechnet. |

Gibt bei Erfolg 0 zurück.

## connection_clicks_by_item

Legt fest, ob Calcite einen Stapel, für den `container_click` auf `connection` keine Komponenten meldet, nur anhand von Gegenstand und Anzahl vergleicht. Das hilft bei Clients, deren Protokoll die Komponenten des Servers nicht vollständig darstellen kann. Calcite vergleicht den beim Klick gemeldeten Bestand mit dem Serverbestand und sendet Abweichungen. Bei aktiver Option bedeutet `no components` dann `not known` statt `none`. So muss der Server verzauberte oder benannte Stapel nicht nach jedem Klick erneut senden. Sobald auch nur eine gesetzte oder entfernte Komponente angegeben ist, vergleicht er den gesamten Stapel. In beiden Fällen bewegen Klicks die Stapel des Servers. Bei einer veralteten Zustands-ID sendet er weiterhin alles erneut. Die Option ist standardmäßig deaktiviert. Die Einstellung gilt bis zur nächsten Änderung oder bis die Verbindung endet. Der Aufruf liefert `denied` bei `PRIORITY_OBSERVE` oder wenn dieses Plugin die Verbindung nicht mit `connection_translate` übernommen hat, `wrong_phase` außerhalb der Spielphase sowie bei `closed`, `accepted` und Aufrufen des Authentifizierungsproviders und `stale_handle` für eine andere Verbindung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 268 | 1.13 | net | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_connection_clicks_by_item(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die aktuelle, von diesem Plugin übernommene Verbindung. |
| `on` | `bool` | Ob Stapel ohne Komponentenangaben nur nach Gegenstand und Anzahl verglichen werden. |

Gibt bei Erfolg 0 zurück.

## connection_use_once

Legt fest, ob ein Klick eines Clients mit Protokollübersetzung nur eine Aktion auslösen darf. Ein Klick umfasst bis zu vier Versuche in dieser Reihenfolge. Zuerst wird die Haupthand am Block oder an der Entität eingesetzt, dann die Haupthand allein, anschließend die Nebenhand am Ziel und zuletzt die Nebenhand allein. Ein Client mit derselben Version wie der Server hört beim ersten angenommenen Versuch oder bei einem Fehlschlag an einem Block auf. Ältere Clients können das falsch einschätzen und fortfahren, wenn sie für unbekannte Blöcke oder Gegenstände Ersatz sehen. Bei aktiver Option bleiben weitere Versuche eines abgeschlossenen Klicks wirkungslos. Der Server bestätigt ihre Sequenznummer und sendet Inventar und angeklickte Blöcke erneut. Bleibt ein Versuch unbehandelt, kommt der nächste an die Reihe. Versuche im selben oder im folgenden Tick zählen zum selben Klick, wenn dazwischen nur Schlagbewegungen, Antworten auf Keep-alives und Pings oder Empfangsbestätigungen für Chunk-Pakete liegen. Vor einem `use_item` ist außerdem ein `move_player_pos_rot` zur aktuellen Position mit zugehörigem `client_tick_end` zulässig, beim Reiten oder Fahren auch zu jeder anderen Position. Nach einem Versuch an einem Block oder einer Entität gilt das 10 Ticks lang, wenn nicht einmal eine Schlagbewegung dazwischenliegt, da ein unterwegs verlorenes Paket später noch einmal gesendet wird. Das gilt nur für ein Plugin, das für API 1.179 oder neuer kompiliert ist, egal was seine `plugin.toml` angibt. Lässt du eine Schlagbewegung weg, sende an ihrer Stelle ein `client_tick_end`, denn sie zeigt, dass das Spiel des Clients den Klick selbst angenommen hat. Ein vom Plugin abgebrochener Versuch zählt nicht als angenommen. Die Option ist standardmäßig deaktiviert. Die Einstellung gilt bis zur nächsten Änderung oder bis die Verbindung endet. Der Aufruf liefert `denied` bei `PRIORITY_OBSERVE` oder wenn dieses Plugin die Verbindung nicht mit `connection_translate` übernommen hat, `wrong_phase` außerhalb der Spielphase sowie bei `closed`, `accepted` und Aufrufen des Authentifizierungsproviders und `stale_handle` für eine andere Verbindung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 269 | 1.14 | net | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_connection_use_once(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die aktuelle, von diesem Plugin übernommene Verbindung. |
| `on` | `bool` | Ob nach einer angenommenen Aktion alle weiteren Versuche desselben Klicks übersprungen werden. |

Gibt bei Erfolg 0 zurück.

## connection_resend

Sendet einem Client mit Protokollübersetzung seine Chunks und Gegenstände erneut, wenn sich deren Darstellung ändert, etwa nach Annahme eines Ressourcenpakets. Nach erfolgreichem Aufruf kommen die nächsten Chunks zuerst. Das Tempo richtet sich nach der Aufnahmekapazität des Clients. Noch ausstehende Erstübertragungen haben Vorrang. Die Gegenstände im Inventar und im geöffneten Menü werden sofort gesendet. Jeder Chunk enthält als `level_chunk_with_light` den Stand zum Sendezeitpunkt und erreicht das Plugin wie gewohnt als Frame. Der Client behält seine Chunks währenddessen und erhält wie bisher Änderungen und Bewegungen. Chunks mit mehr als 33 Chunks Abstand zum Spieler auf mindestens einer Achse werden nicht erneut gesendet. Ein weiterer Aufruf während der Übertragung startet den Vorgang von vorn. Der Aufruf liefert `denied` bei `PRIORITY_OBSERVE` oder wenn dieses Plugin die Verbindung nicht mit `connection_translate` übernommen hat, `wrong_phase` außerhalb der Spielphase sowie bei `closed`, `accepted` und Aufrufen des Authentifizierungsproviders und `stale_handle` für eine andere Verbindung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 274 | 1.16 | net | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_connection_resend(uint64_t ctx, uint64_t connection);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die aktuelle, von diesem Plugin übernommene Verbindung. |

Gibt bei Erfolg 0 zurück.

## pack_registry_send

Sendet dem Client während der Konfiguration eine Datenpaket-Registry, die seine Mod zu `RegistryDataLoader.SYNCHRONIZED_REGISTRIES` hinzufügt und von jedem Server erwartet. Die Einträge stammen aus den `.json`-Dateien unter `data/<namespace>/<folder>/` und dessen Unterordnern in den aktivierten Datenpaketen. Die Datei-ID lautet `<namespace>:<path>` ohne `.json`. Pro ID zählt die Datei des letzten Pakets. Der Client erhält die Einträge nach ID sortiert mit den JSON-Daten als NBT. Felder mit dem Wert null entfallen. Dateien mit ungültigem JSON, null in einer Liste oder einer Größe über 1 MiB werden protokolliert und übersprungen. Ohne Dateien erhält der Client eine leere Registry. Der Versand erfolgt am Ende des Aufrufs in der Reihenfolge der benutzerdefinierten Nachrichten und auch bei mehreren Aufrufen nur einmal pro Konfiguration. Ungültige Namen oder Ordner führen zu `bad_argument`, Aufrufe außerhalb der Konfiguration zu `wrong_phase` und vom Server selbst gesendete Registrys zu `denied`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 420 | 1.22 | net | `modded_clients` | `modded_clients` | versionsunabhängig |

```c
int32_t calcite_v1_pack_registry_send(uint64_t ctx, uint64_t connection, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* folder_ptr, size_t folder_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die Verbindung. |
| `registry` | `str` | Der Name der Registry, etwa `mymod:gem_type`. |
| `folder` | `str` | Der Ordner in jedem Namensraum, wie `mymod/gem_type`. |

Gibt bei Erfolg 0 zurück.

## connection_resend_chunk

Sendet einem Client mit Protokollübersetzung einen bereits vorhandenen Chunk erneut, wenn er ganze Chunks besser verarbeitet als einzelne Änderungen. Clients bis 1.13.2 berechnen etwa für jeden Block eines `section_blocks_update` die Beleuchtung einzeln und können bei einer großen Plattform hoch über dem Boden hängen bleiben. Nach erfolgreichem Aufruf hat dieser Chunk Vorrang vor den durch `connection_resend` vorgemerkten Chunks. Erstübertragungen gehen weiterhin vor. Der Versand erfolgt, sobald die Lichtberechnung alle Änderungen vor dem Aufruf berücksichtigt hat, meist innerhalb weniger Ticks. Das Paket `level_chunk_with_light` enthält den Stand zum Sendezeitpunkt und erreicht das Plugin wie gewohnt als Frame. Der Client behält den Chunk und erhält weiter Änderungen und Bewegungen. Bei wiederholten Anfragen während der Wartezeit wird der Chunk höchstens zweimal gesendet, zuletzt mit allen Änderungen vor dem letzten Aufruf. Warten bereits 1,024 Chunks, löst eine weitere Anfrage wie `connection_resend` den erneuten Versand aller Chunks des Clients aus. Hat der Client den Chunk noch nicht oder beträgt der Abstand zum Spieler auf mindestens einer Achse mehr als 33 Chunks, wird nichts gesendet. Der Aufruf liefert `bad_argument` für einen Chunk außerhalb der Welt, `denied` bei `PRIORITY_OBSERVE` oder wenn dieses Plugin die Verbindung nicht mit `connection_translate` übernommen hat, `wrong_phase` außerhalb der Spielphase sowie bei `closed`, `accepted` und Aufrufen des Authentifizierungsproviders und `stale_handle` für eine andere Verbindung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 426 | 1.26 | net | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_connection_resend_chunk(uint64_t ctx, uint64_t connection, int32_t chunk_x, int32_t chunk_z);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die aktuelle, von diesem Plugin übernommene Verbindung. |
| `chunk_x` | `i32` | Die X-Koordinate des Chunks. Teile die X-Koordinate des Blocks durch 16 und runde ab. |
| `chunk_z` | `i32` | Die Z-Koordinate des Chunks. |

Gibt bei Erfolg 0 zurück.

## connection_resend_light

Sendet einem Client mit Protokollübersetzung die Beleuchtung einiger Abschnitte eines bereits vorhandenen Chunks erneut, wenn er statt eines unbekannten Blocks einen anderen angezeigt bekommt. Clients berechnen das Licht um einen geänderten Block selbst, und zwar anhand des angezeigten Blocks. Eine Lampe, die als Block ohne Licht erscheint, bleibt daher dunkel. Nach erfolgreichem Aufruf erhält der Client ein `light_update` mit dem Himmels- und Blocklicht dieser Abschnitte, sobald die Lichtberechnung alle Änderungen vor dem Aufruf berücksichtigt hat, meist im nächsten Tick. Es erreicht das Plugin wie gewohnt als Frame. Weitere Aufrufe für denselben Chunk bis dahin werden zusammengefasst und umfassen alle Abschnitte vom niedrigsten bis zum höchsten angeforderten. Was angefordert wird, während die Beleuchtung schon am ersten Aufruf arbeitet, folgt danach als ein weiteres Paket. Warten bereits 1,024 Chunks auf ihre Beleuchtung, löst eine weitere Anfrage wie `connection_resend` den erneuten Versand aller Chunks des Clients aus. Hat der Client den Chunk noch nicht oder beträgt der Abstand zum Spieler auf mindestens einer Achse mehr als 33 Chunks, wird nichts gesendet. Der Aufruf liefert `bad_argument` für einen Chunk außerhalb der Welt oder wenn `highest_section` unter `lowest_section` liegt, `denied` bei `PRIORITY_OBSERVE` oder wenn dieses Plugin die Verbindung nicht mit `connection_translate` übernommen hat, `wrong_phase` außerhalb der Spielphase sowie bei `closed`, `accepted` und Aufrufen des Authentifizierungsproviders und `stale_handle` für eine andere Verbindung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 434 | 1.38 | net | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_connection_resend_light(uint64_t ctx, uint64_t connection, int32_t chunk_x, int32_t chunk_z, int32_t lowest_section, int32_t highest_section);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die aktuelle, von diesem Plugin übernommene Verbindung. |
| `chunk_x` | `i32` | Die X-Koordinate des Chunks. Teile die X-Koordinate des Blocks durch 16 und runde ab. |
| `chunk_z` | `i32` | Die Z-Koordinate des Chunks. |
| `lowest_section` | `i32` | Die Y-Koordinate des niedrigsten Abschnitts. Teile die Y-Koordinate des Blocks durch 16 und runde ab. Auch der Abschnitt direkt unter der Welt hat Licht. Was darunter liegt, entfällt. |
| `highest_section` | `i32` | Die Y-Koordinate des höchsten Abschnitts. Auch der Abschnitt direkt über der Welt hat Licht. Was darüber liegt, entfällt. |

Gibt bei Erfolg 0 zurück.

## net_payload_kind

Kennzeichnet die Eingabe des aktuellen Aufrufs `config_task` oder `message`. Ziel und Eingabebytes bleiben unverändert. Außerhalb eines Aufrufs für eigene Nutzdaten oder Aufgaben wird `wrong_phase` zurückgegeben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 531 | 1.150 | net | `modded_clients` | `modded_clients` | versionsunabhängig |

```c
int32_t calcite_v1_net_payload_kind(uint64_t ctx, uint32_t* out);
```

Ergebnis: [`enum:NetPayloadKind`](types.md#netpayloadkind). Die Art der Eingabe für diesen Aufruf.

## frame_next

Geht im selben `frame`-Aufruf zum nächsten Paket weiter, das auf den Übersetzer wartet. Calcite hält die Spielpakete für einen mit `batch_frames` übernommenen Client zurück und übergibt sie zusammen, spätestens am Ende des Ticks, sodass ein Aufruf viele davon beantworten kann. Was der Aufruf für das vorige Paket getan hat, bleibt dessen Antwort. Ab dann gelten `packet_read`, `packet_replace`, `packet_cancel`, `frame_replace` und `frame_emit` für das nächste, das wieder die ganze Änderungsgrenze von 8 MiB hat. Gibt 0, wenn in diesem Aufruf keins mehr zu holen ist: Was noch wartet, kommt in einem eigenen Aufruf. Der Status ist die Länge des Paketinhalts. `connection_frames` des SDK ruft die Funktion von selbst auf. Gibt außerhalb eines serverbound- oder clientbound-`frame`-Aufrufs `wrong_phase` zurück.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 613 | 1.181 | net | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_frame_next(uint64_t ctx, uint64_t* out);
```

Ergebnis: `u64`. Das Ziel des Pakets, gepackt wie das eines `frame`-Aufrufs, oder 0 für keins.

## connection_loads_pack

Sagt, dass ein Client mit Protokollübersetzung beginnt, ein Ressourcenpaket zu laden, oder mit ausgeschaltetem `on`, dass er wieder antwortet. Die Funktion ist für jedes Paket, das Calcite nicht selbst anbietet, ob dieses Plugin es anbietet oder ein anderes mit `packet_send`. Ein Spiel bis 1.12.2 steht still, solange es ein Ressourcenpaket lädt. Es liest nichts und beantwortet keine Keep-Alives, sodass ein langsamer Computer deshalb getrennt würde. Nach dem Einschalten darf der Client ab dem Aufruf so lange schweigen, wie `resource-pack-load-seconds` in `calcite.properties` angibt, standardmäßig 120 Sekunden. Schalte es ein, wenn der Client das Paket annimmt, und noch einmal, wenn er meldet, dass er es heruntergeladen hat. Erst dann beginnt ein altes Spiel, es zu laden. Erneutes Einschalten bewirkt nichts, wenn seit dem letzten Mal nichts vom Client gelesen wurde. Schalte es aus, sobald der Client wieder antwortet, sonst behält einer, der danach verschwindet, seinen Platz, bis die Zeit um ist. Das beendet die Zeit für jedes Paket, das er lädt. Bei einem Paket, das Calcite einem Spiel bis 1.12.2 anbietet, liest es die Antworten des Clients selbst. Gibt `denied` in `PRIORITY_OBSERVE` zurück oder wenn dieses Plugin die Verbindung nicht mit `connection_translate` übernommen hat, `wrong_phase` außerhalb von Konfiguration und Spiel sowie bei Aufrufen für `closed`, `accepted` und Auth-Provider und `stale_handle` für eine andere Verbindung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 614 | 1.183 | net | `raw_packets` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_connection_loads_pack(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die aktuelle, von diesem Plugin übernommene Verbindung. |
| `on` | `bool` | Ob der Client ein Paket zu laden beginnt oder wieder antwortet. |

Gibt bei Erfolg 0 zurück.

## channel_open

Öffnet jederzeit einen Kanal für eigene Nutzdaten in der Spielphase, sobald der Aufruf vorbei ist. Anders als einen Kanal von `channel_register` können ihn beliebig viele Plugins offen haben. Clients erfahren davon über `minecraft:register`, sowohl die im Spiel als auch beitretende. Was sie darauf senden, löst `client_payload` aus. Ein deaktiviertes oder neu geladenes Plugin gibt seine Kanäle frei. `conflict` für einen beim Laden registrierten Kanal, `minecraft:register`, `minecraft:unregister` und die Kanäle von Velocity.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1504 | 1.900 | global, server, live | `modded_clients` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_channel_open(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `channel` | `str` | Die ID des Kanals. |

Gibt bei Erfolg 0 zurück.

## channel_close

Gibt einen Kanal frei, den das Plugin mit `channel_open` geöffnet hat. Clients erfahren davon, sobald kein Plugin ihn mehr offen hat, außer ein Plugin hält ihn mit `channel_open_quietly` und `at_join` offen. Gibt auch einen Kanal von `channel_open_quietly` frei, wovon kein Client erfährt. Bei einem nicht geöffneten Kanal ändert sich nichts.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1505 | 1.900 | global, server, live | `modded_clients` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_channel_close(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `channel` | `str` | Die ID des Kanals. |

Gibt bei Erfolg 0 zurück.

## player_send_payload

Sendet einem Spieler nach dem Aufruf eigene Nutzdaten auf einem vom Plugin mit `channel_open` geöffneten Kanal. Sie entfallen, wenn der Client den Kanal laut `connection_info` nicht angemeldet hat oder das Plugin ihn dann nicht offen hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1506 | 1.900 | region, global, server, live | `modded_clients` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_send_payload(uint64_t ctx, uint64_t player, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `channel` | `str` | Die ID des Kanals. |
| `payload` | `bytes` | Die Nutzdaten, höchstens 1 MiB. |

Gibt bei Erfolg 0 zurück.

## connection_go_on

Gibt zu Beginn des nächsten Ticks eine Verbindung frei, die dieses Plugin seit `connection_configured` oder `login_profile` aufhält. Der Client macht weiter, sobald kein anderes Plugin ihn aufhält. Nach `login_profile` erhält der aufhaltende Handler das Ereignis erneut. Bei einer Verbindung, die dieses Plugin nicht aufhält, geschieht nichts.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1642 | 1.900 | region, global, net, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_connection_go_on(uint64_t ctx, uint64_t connection);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die Verbindung. |

Gibt bei Erfolg 0 zurück.

## connection_act

Tut etwas mit einer Verbindung in der Konfigurations- oder Spielphase, zu Beginn des nächsten Ticks in der Reihenfolge der Aufrufe. `show_dialog` nimmt `dialog`, die ID eines Dialogs des Servers oder einen vollständigen, und schließt ohne ihn den offenen. `store_cookie` nimmt `key` und `value`, ein Byte-Array mit höchstens 5120. `ask_cookie` nimmt `key`, und die Antwort kommt als `cookie_answer`. `show_links` nimmt `links`, jeweils mit `type` von 0 bis 9 oder `name` und mit `url`. `report_details` nimmt `details`, bis zu 32 Texte nach ihren Titeln, für die Absturzberichte des Clients. `transfer` nimmt `host` und `port` und löst kein `player_transfer` aus. `disconnect` nimmt `reason`, eine Textkomponente, und löst kein `player_kick` aus. `payload` nimmt `channel`, den das Plugin mit `channel_open` geöffnet hat, und `payload`, ein Byte-Array. Es entfällt, wenn der Client den Kanal nicht angemeldet hat. `reset_chat` lässt einen Client in der Konfigurationsphase seinen signierten Chat vergessen. `add_pack` nimmt `id` eines Ressourcenpakets, eine UUID als vier Ganzzahlen, `url` und optional `hash`, `required` und `prompt`. Was der Client damit tut, kommt als `resource_pack_status`. `remove_pack` nimmt `id` und entfernt ohne sie alle Pakete. `transfer` und `disconnect` brauchen auch `player_admin`, `payload` braucht `modded_clients`. Was sich doch nicht ausführen lässt, etwa mit einem Dialog, den der Server nicht hat, steht im Log.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1643 | 1.900 | region, global, net, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_connection_act(uint64_t ctx, uint64_t connection, const uint8_t* act_ptr, size_t act_len, const uint8_t* with_ptr, size_t with_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die Verbindung. |
| `act` | `str` | Was zu tun ist. Ein anderes Wort liefert `bad_argument`. |
| `with` | `bytes` | Was die Aktion braucht, ein NBT-Compound. |

Gibt bei Erfolg 0 zurück.

## connection_mods

Liefert die Mods, die der Client an `connection` nach eigener Angabe hat, als unbenannte binäre NBT-Liste von Compounds mit `id` (String) und `properties` (Compound), darin je ein String nach seiner ID. Clients ab 26.4 senden sie zu Beginn der Konfiguration. Bei einem Client, der keine gesendet hat, ist die Liste leer. Das heißt nicht, dass er keine hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1644 | 1.900 | net, region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_connection_mods(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die Verbindung. |

Ergebnis: `bytes`. Eine unbenannte binäre NBT-Liste von Compounds.

## channel_open_quietly

Öffnet einen Kanal wie `channel_open`, teilt ihn Clients aber nur so mit, wie Paper es tut. Beim Öffnen und Schließen erfährt niemand etwas. Mit `at_join` erfährt jeder Client beim Beitritt davon, in einem `minecraft:register` direkt nach der Marke in der Konfigurationsphase und einem direkt nach der Anmeldung in der Spielphase. So hält es Paper bei Kanälen, auf denen seine Plugins hören. Andernfalls erfährt es kein Client, wie bei einem Kanal, auf dem ein Plugin nur sendet. Ein Aufruf für einen Kanal, den das Plugin über eine der beiden Funktionen schon offen hat, ändert, wie Clients davon erfahren.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1663 | 1.900 | global, server, live | `modded_clients` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_channel_open_quietly(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t at_join);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `channel` | `str` | Die ID des Kanals. |
| `at_join` | `bool` | Ob Clients beim Beitritt davon erfahren. |

Gibt bei Erfolg 0 zurück.
