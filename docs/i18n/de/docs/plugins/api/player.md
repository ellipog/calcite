---
title: Spieler
description: Spieler suchen, Namen und Position abfragen, Nachrichten senden und Spieler teleportieren, heilen oder verändern.
---

# Spieler

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Spieler per Handle ansprechen: Namen, Positionen, Nachrichten, Teleportationen, Spielmodi und Verbindungen.

## player_by_uuid

Sucht einen dem Server bekannten Spieler anhand seiner UUID, auch wenn er offline ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 25 | 1.0 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Die UUID. |

Ergebnis: [`handle:player`](README.md#handles). Der Spieler.

## player_by_name

Sucht einen dem Server bekannten Spieler anhand des Namens ohne Beachtung der Groß- und Kleinschreibung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 26 | 1.0 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Der Name. |

Ergebnis: [`handle:player`](README.md#handles). Der Spieler.

## player_name

Der Name eines Spielers.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 27 | 1.0 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_name(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |

Ergebnis: `str`. Der Name.

## player_uuid

Die UUID eines Spielers.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 28 | 1.0 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_uuid(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |

Ergebnis: [`layout:Uuid`](types.md#uuid). Die UUID.

## player_online

Ob der Spieler zu Beginn dieses Ticks online war.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 29 | 1.0 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_online(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |

Gibt 1 für ja und 0 für nein zurück.

## player_send

Sendet einem Spieler eine Systemnachricht oder eine Zeile über der Hotbar.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 30 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_send(uint64_t ctx, uint64_t player, const uint8_t* text_ptr, size_t text_len, uint32_t overlay);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `text` | `bytes` | Die Nachricht als NBT-Textkomponente. |
| `overlay` | `bool` | Über der Hotbar statt im Chat anzeigen. |

Gibt bei Erfolg 0 zurück.

## player_location

Position und Blickrichtung eines Spielers.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 31 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_location(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: [`layout:Location`](types.md#location). Der Standort.

## player_teleport

Fordert die Teleportation eines Spielers an. Innerhalb der Region erfolgt sie sofort. Andernfalls wird der Spieler nach dem Laden der Zielchunks an der Tick-Barriere übergeben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 32 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_teleport(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `to` | [`layout:Location`](types.md#location) | Das Ziel. |

Gibt bei Erfolg 0 zurück.

## player_game_mode

Der Spielmodus eines Spielers.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 33 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_game_mode(uint64_t ctx, uint64_t player, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: [`enum:GameMode`](types.md#gamemode). Der Spielmodus.

## player_set_game_mode

Ändert den Spielmodus eines Spielers wie bei `/gamemode`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 34 | 1.0 | region, server, live | `player_admin` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_game_mode(uint64_t ctx, uint64_t player, uint32_t mode);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `mode` | [`enum:GameMode`](types.md#gamemode) | Der neue Spielmodus. |

Gibt bei Erfolg 0 zurück.

## player_kick

Trennt die Verbindung eines Spielers wie `/kick` unter Angabe eines Grundes. Die Trennung wird vorgemerkt. Sobald der aufrufende Handler oder Callback zurückkehrt, wird wie bei `/kick` das Ereignis `player_kick` ausgelöst. Bei einem Abbruch bleibt der Spieler hier. Das Ergebnis erfährt der Aufrufer im eigenen `player_kick`-Handler.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 35 | 1.0 | region, net, server, live | `player_admin` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_kick(uint64_t ctx, uint64_t player, const uint8_t* reason_ptr, size_t reason_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `reason` | `bytes` | Der Grund als NBT-Textkomponente. |

Gibt bei Erfolg 0 zurück.

## player_locale

Die Sprache, auf die der Client eines Spielers eingestellt ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 36 | 1.0 | region, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_locale(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |

Ergebnis: `str`. Der Sprachcode, etwa `en_us`.

## player_inventory

Das eigene Inventar des Spielers umfasst 41 Slots. Davon entfallen 0 bis 8 auf die Hotbar, 9 bis 35 auf das übrige Inventar, 36 bis 39 auf Füße, Beine, Brust und Kopf und 40 auf die Nebenhand. Änderungen werden bei der Rückkehr aus dem Aufruf übernommen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 37 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_inventory(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: [`handle:inventory`](README.md#handles). Das Inventar, gültig für diese Ausführung.

## player_connection

Die Verbindung eines Spielers für benutzerdefinierte Nutzdaten und Rohpakete.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 38 | 1.0 | region, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_connection(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |

Ergebnis: [`handle:connection`](README.md#handles). Die Verbindung.

## player_transfer

Merkt wie `/transfer` den Wechsel eines Spielers auf einen anderen Server vor. Sobald der aufrufende Handler oder Callback zurückkehrt, wird `player_transfer` wie bei `/transfer` ausgelöst. Ein Abbruch verhindert den Wechsel. Der Aufrufer erfährt das Ergebnis in seinem eigenen Handler für `player_transfer`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 39 | 1.0 | region, server, live | `player_admin` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_transfer(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len, uint32_t port);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `server` | `str` | Der Hostname oder die Adresse des Servers. |
| `port` | `u32` | Der Port des Servers. |

Gibt bei Erfolg 0 zurück.

## team_create

Merkt die Erstellung eines dauerhaften Scoreboard-Teams vor, sofern es noch nicht existiert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 137 | 1.0 | global, region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_team_create(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `team` | `str` | Teamname mit 1 bis 16 ASCII-Buchstaben, Ziffern, Punkten, Unterstrichen oder Bindestrichen. |

Gibt bei Erfolg 0 zurück.

## team_remove

Merkt die Entfernung eines vorhandenen Teams samt allen Mitgliedschaften vor.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 138 | 1.0 | global, region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_team_remove(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `team` | `str` | Teamname. |

Gibt bei Erfolg 0 zurück.

## team_format

Merkt die Formatierung eines tatsächlichen Teams vor. Fehlende Teams werden ignoriert. Andere Teamoptionen bleiben unverändert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 139 | 1.0 | global, region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_team_format(uint64_t ctx, const uint8_t* team_ptr, size_t team_len, int32_t color, const uint8_t* prefix_ptr, size_t prefix_len, const uint8_t* suffix_ptr, size_t suffix_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `team` | `str` | Teamname. |
| `color` | `i32` | Vanilla-Farbe von 0 bis 15 oder -1 zum Zurücksetzen. |
| `prefix` | `str` | Markup vor dem Namen jedes Mitglieds, bis zu 256 Bytes. |
| `suffix` | `str` | Markup nach dem Namen jedes Mitglieds, bis zu 256 Bytes. |

Gibt bei Erfolg 0 zurück.

## player_set_team

Merkt einen tatsächlichen Teamwechsel vor, der die bisherige Mitgliedschaft ersetzt. Fehlende Teams werden ignoriert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 140 | 1.0 | global, region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_team(uint64_t ctx, uint64_t player, const uint8_t* team_ptr, size_t team_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Ein verbundener Spieler. |
| `team` | `str` | Teamname oder ein leerer Wert zum Verlassen des Teams. |

Gibt bei Erfolg 0 zurück.

## player_set_prefix

Merkt ein Sitzungspräfix für den Chatabsender, die Spielerliste und eine separate Beschriftung über dem Kopf vor. Teams und signierte Inhalte bleiben unverändert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 141 | 1.0 | global, region, server, live | `virtual` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_prefix(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Ein verbundener Spieler. |
| `prefix` | `str` | Markup mit höchstens 256 Bytes. Ein leerer Wert löscht dein Präfix. |

Gibt bei Erfolg 0 zurück.

## player_set_op_level

Merkt eine Operatorstufe für die aktuelle Sitzung vor. Sie gilt bis zum Zurücksetzen, Verbindungsabbruch oder Entladen des Plugins. ops.json bleibt unverändert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 142 | 1.0 | global, region, server, live | `session_op` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_op_level(uint64_t ctx, uint64_t player, int32_t level);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Ein verbundener Spieler. |
| `level` | `i32` | Wirksame Operatorstufe von 0 bis 4. |

Gibt bei Erfolg 0 zurück.

## player_clear_op_level

Merkt das Entfernen deiner abweichenden Einstellung vor. Dadurch gilt wieder die aktuell gespeicherte Operatorstufe.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 143 | 1.0 | global, region, server, live | `session_op` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_clear_op_level(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Ein verbundener Spieler. |

Gibt bei Erfolg 0 zurück.

## player_entity

Gibt die Entität eines lokalen Spielers für `entity_snapshot` zurück. Bei Respawn, Weltwechsel oder Verbindungsabbruch wird das Handle ungültig. Auch die übrigen Entitätsfunktionen akzeptieren es. Nur `entity_remove`, `entity_nbt_merge` und `entity_nbt_remove` geben für Spieler `denied` zurück.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 144 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_entity(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: [`handle:entity`](README.md#handles). Die Entität des Spielers.

## player_abilities

Die Fähigkeiten eines Spielers umfassen die Flugberechtigung, den aktuellen Flugstatus, die Unverwundbarkeit sowie die Flug- und Gehgeschwindigkeit.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 145 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_abilities(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: [`layout:Abilities`](types.md#abilities). Die Fähigkeiten.

## player_set_abilities

Ändert die Fähigkeiten eines Spielers und sendet sie nach erfolgreichem Aufruf an seinen Client. Lesezugriffe berücksichtigen Änderungen an Fähigkeiten und Spielmodus in Aufrufreihenfolge. Ein Moduswechsel aktualisiert die Flags und behält beide Geschwindigkeiten bei. Beim Wechsel in den Kreativmodus prüft der Server bei der Übernahme, ob der Spieler in Bodennähe landet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 146 | 1.0 | region, server, live | `player_admin` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_abilities(uint64_t ctx, uint64_t player, const uint8_t* abilities_ptr, size_t abilities_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `abilities` | [`layout:Abilities`](types.md#abilities) | Nur die Bits 0 bis 3 sind gültig. Zum Fliegen ist die Flugberechtigung erforderlich. Beide Geschwindigkeiten müssen endlich sein und zwischen 0 und 1 einschließlich liegen. |

Gibt bei Erfolg 0 zurück.

## player_heal

Heilt nach erfolgreichem Aufruf einen lebenden Spieler in dieser Region bis höchstens zu seiner aktuellen Maximalgesundheit. Der reguläre Spieler-Tick übermittelt Änderungen an den Client.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 164 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_heal(uint64_t ctx, uint64_t player, float amount);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `amount` | `f32` | Hinzuzufügende Gesundheitspunkte als endlicher, nicht negativer Wert. Tote Spieler werden nicht wiederbelebt. |

Gibt bei Erfolg 0 zurück.

## player_play_sound

Sendet einen Sound nur an diesen Spieler in der aufrufenden Region. Der Server prüft die Entfernung nicht.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 166 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_play_sound(uint64_t ctx, uint64_t player, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Betrachter. |
| `sound` | [`handle:registry_entry`](README.md#handles) | Das Geräuschereignis. |
| `at` | [`layout:Vec3`](types.md#vec3) | Die Position in der Welt des Spielers. |
| `volume` | `f32` | Lautstärke, 1 für normale Lautstärke. |
| `pitch` | `f32` | Tonhöhe, 1 für die normale Tonhöhe. |

Gibt bei Erfolg 0 zurück.

## player_particles

Sendet Partikel nur an diesen Spieler in der aufrufenden Region. Der Server prüft die Entfernung nicht. Partikeltypen mit Optionen liefern `unsupported`. Verwende dafür `particle_show`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 167 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_particles(uint64_t ctx, uint64_t player, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Betrachter. |
| `particle` | [`handle:registry_entry`](README.md#handles) | Der Partikeltyp. |
| `at` | [`layout:Vec3`](types.md#vec3) | Die Position in der Welt des Spielers. |
| `spread` | [`layout:Vec3`](types.md#vec3) | Die Streuung entlang jeder Achse. |
| `count` | `i32` | Die Anzahl. |
| `speed` | `f32` | Die Geschwindigkeit. |

Gibt bei Erfolg 0 zurück.

## player_prefix

Liest das wirksame Plugin-Präfix aus dem Spieler-Snapshot. Temporäre Ebenen stehen vor dem Basispräfix. Teamformatierungen des Scoreboards und vorgemerkte Schreibvorgänge bleiben unberücksichtigt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 172 | 1.0 | global, region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_prefix(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Ein verbundener Spieler. |

Ergebnis: `bytes`. Das Präfix als NBT-Textkomponente oder eine leere Textkomponente, wenn es kein Präfix gibt.

## player_set_prefix_layer

Merkt eine temporäre Ebene für das aufrufende Plugin vor. Die zuletzt hinzugefügte Ebene steht an erster Stelle. Aktualisierungen ändern die Reihenfolge nicht. Die Ebenen stehen vor dem Basispräfix und entfallen bei Verbindungsabbruch, Entladen oder erfolgreichem Neuladen des Plugins.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 173 | 1.0 | global, region, server, live | `virtual` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_prefix_layer(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Ein verbundener Spieler. |
| `prefix` | `str` | Markup mit höchstens 256 Bytes oder ein leerer Wert, um nur deine Ebene zu löschen. |

Gibt bei Erfolg 0 zurück.

## connection_player

Der Spieler der aktuellen Verbindung während der Spielphase, etwa der Absender eigener Nutzdaten. Sein Handle enthält Slot und Generation der Verbindung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 174 | 1.0 | net | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_connection_player(uint64_t ctx, uint64_t connection, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die aktuelle Verbindung. |

Ergebnis: [`handle:player`](README.md#handles). Der Spieler.

## player_merchant

Der Händler, dessen Handelsmenü der Spieler geöffnet hat. Ist keines geöffnet, lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 175 | 1.0 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_merchant(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: [`layout:Merchant`](types.md#merchant). Der Händler.

## player_merchant_reset

Wählt für den Dorfbewohner im geöffneten Handelsmenü neue Angebote aus und zeigt sie dem Spieler an. Die Auswahl erfolgt wie bei den ersten Angeboten in Vanilla anhand von Beruf und Stufe. Die Änderung wird bei Rückkehr aus dem Aufruf übernommen, sofern das Menü noch offen ist. Ohne geöffnetes Handelsmenü wird `not_found` zurückgegeben, bei einem fahrenden Händler `bad_argument`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 176 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_merchant_reset(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Gibt bei Erfolg 0 zurück.

## player_give_experience

Vergibt nach erfolgreichem Aufruf Erfahrungspunkte an einen lebenden Spieler in dieser Region. Wie bei `/xp add <player> <points> points` werden Level, Erfahrungsleiste und Gesamtpunktzahl aktualisiert und erneut an den Client gesendet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 177 | 1.0 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_give_experience(uint64_t ctx, uint64_t player, int32_t points);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `points` | `i32` | Hinzuzufügende Erfahrungspunkte. Negative Werte ziehen Punkte ab, höchstens bis auf 0. |

Gibt bei Erfolg 0 zurück.

## player_send_title

Sendet einem Spieler nach erfolgreichem Aufruf zuerst die Zeitangaben für den Titel, dann den Untertitel und zuletzt den Titel.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 185 | 1.1 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_send_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len, const uint8_t* subtitle_ptr, size_t subtitle_len, int32_t fade_in, int32_t stay, int32_t fade_out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `title` | `bytes` | Titel als NBT-Textkomponente oder eine leere Bytefolge, um ihn unverändert zu lassen. |
| `subtitle` | `bytes` | Untertitel als NBT-Textkomponente oder eine leere Bytefolge, um ihn unverändert zu lassen. |
| `fade_in` | `i32` | Nicht negative Einblenddauer in Ticks. |
| `stay` | `i32` | Nicht negative Anzeigedauer in Ticks. |
| `fade_out` | `i32` | Nicht negative Ausblenddauer in Ticks. |

Gibt bei Erfolg 0 zurück.

## player_clear_title

Löscht nach erfolgreichem Aufruf Titel und Untertitel eines Spielers.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 186 | 1.1 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_clear_title(uint64_t ctx, uint64_t player, uint32_t reset);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `reset` | `bool` | Ob auch die Anzeigedauern auf die Standardwerte des Clients zurückgesetzt werden sollen. |

Gibt bei Erfolg 0 zurück.

## player_food

Liest Hungerpunkte und Sättigung eines Spielers einschließlich der in diesem Aufruf vorgemerkten Änderungen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 187 | 1.1 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_food(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: [`layout:FoodStatus`](types.md#foodstatus). Hungerpunkte und Sättigung.

## player_set_food

Setzt nach erfolgreichem Aufruf Hungerpunkte und Sättigung und synchronisiert den Client. Die Erschöpfung bleibt unverändert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 188 | 1.1 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_food(uint64_t ctx, uint64_t player, int32_t food, float saturation);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `food` | `i32` | Hungerpunkte von 0 bis 20. |
| `saturation` | `f32` | Sättigung von 0 bis zur Anzahl der Hungerpunkte. |

Gibt bei Erfolg 0 zurück.

## player_open_book

Öffnet nach erfolgreichem Aufruf für einen Spieler ein beschriebenes Buch, ohne sein Inventar zu ändern. Der Client meldet weder das Umblättern noch das Schließen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 189 | 1.1 | region, server, live | `virtual` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_open_book(uint64_t ctx, uint64_t player, const uint8_t* book_ptr, size_t book_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `book` | `bytes` | Ein Stapel beschriebener Bücher als unbenanntes NBT-Compound mit written_book_content. Die Seiten werden unverändert gesendet. |

Gibt bei Erfolg 0 zurück.

## player_selected_slot

Der Hotbar-Slot, den der Spieler aktuell ausgewählt hat (0 bis 8, passend zu den Hotbar-Slots von `player_inventory`).

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 198 | 1.1 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_selected_slot(uint64_t ctx, uint64_t player, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: `u32`. Der Index des ausgewählten Hotbar-Slots von 0 bis 8.

## player_ban_create

Sperrt einen Spieler nach erfolgreicher Ausführung eines globalen Befehls oder geplanten Callbacks und trennt gegebenenfalls seine Verbindung. Bei einer aktiven Sperre oder einer anderen ausstehenden Änderung für diesen Spieler lautet das Ergebnis conflict.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 202 | 1.1 | global, server, live | `moderation` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_ban_create(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, int64_t expires, const uint8_t* reason_ptr, size_t reason_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Die UUID des Spielers. |
| `name` | `str` | Der Name des Spielers. |
| `expires` | `i64` | Ablaufzeit in Unix-Millisekunden oder null für eine dauerhafte Sperre. Beim Speichern wird auf die nächste volle Sekunde aufgerundet. |
| `reason` | `str` | Der Sperrgrund oder eine leere Zeichenfolge für den Standardgrund. |

Gibt bei Erfolg 0 zurück.

## player_ban_read

Liest während eines globalen Befehls oder geplanten Callbacks die aktive Spielersperre ohne ausstehende Änderungen. Gibt not_found zurück, wenn keine Sperre aktiv ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 203 | 1.1 | global, server, live | `moderation` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_ban_read(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Die UUID des Spielers. |

Ergebnis: `bytes`. Ein NBT-Compound mit den Zeichenfolgen entry, name und source, dem Erstellungszeitpunkt created und optional dem Ablaufzeitpunkt expires, jeweils in Unix-Millisekunden, sowie dem optionalen Sperrgrund reason. Der Wert von entry gilt nur bis zum Serverneustart.

## player_ban_pardon

Hebt eine Spielersperre nach erfolgreicher Ausführung eines globalen Befehls oder geplanten Callbacks nur auf, wenn derselbe Eintrag noch aktiv ist. Ohne aktive Sperre lautet das Ergebnis not_found, bei einem anderen Eintrag oder einer weiteren ausstehenden Änderung conflict.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 204 | 1.1 | global, server, live | `moderation` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_ban_pardon(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* entry_ptr, size_t entry_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Die UUID des Spielers. |
| `entry` | `str` | Die von player_ban_read zurückgegebene Zeichenfolge entry. |

Gibt bei Erfolg 0 zurück.

## player_skin

Liest die sichtbare textures-Eigenschaft eines angemeldeten Spielers aus dem letzten Snapshot ohne vorgemerkte Änderungen. Mit `kit.player_head` erhältst du einen Stapel mit einem einzelnen Kopf in diesem Aussehen oder einen einfachen Kopf, falls die Eigenschaft fehlt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 234 | 1.6 | global, region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_skin(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Ein verbundener Spieler. |

Ergebnis: `bytes`. Ein unbenanntes NBT-Compound mit Wert und optionaler Signatur als Zeichenketten oder ein leeres Compound für das Standardaussehen.

## player_set_skin

Merkt eine temporäre Texturebene für dieses Plugin vor. Neue Ebenen stehen vorne, aktualisierte behalten ihre Position. Andere Clients können Texturen oder Signaturen ablehnen. Das Konto bleibt unverändert und es wird kein lokaler Respawn erzwungen. Der eigene Client erhält die Änderung bei einem normalen Respawn oder Dimensionswechsel außerhalb des Zuschauermodus.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 235 | 1.6 | global, region, server, live | `virtual` | `virtual` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_skin(uint64_t ctx, uint64_t player, const uint8_t* skin_ptr, size_t skin_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Ein verbundener Spieler. |
| `skin` | `bytes` | Unbenanntes NBT-Compound mit Base64-Wert und optionaler Base64-Signatur. Verwende eine reguläre textures-Eigenschaft mit Minecraft-Textur-URLs. |

Gibt bei Erfolg 0 zurück.

## player_reset_skin

Entfernt nur die Texturebene dieses Plugins. Die Ebenen verfallen auch bei Verbindungsabbruch, Entladen oder erfolgreichem Neuladen des Plugins.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 236 | 1.6 | global, region, server, live | `virtual` | `virtual` | versionsunabhängig |

```c
int32_t calcite_v1_player_reset_skin(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Ein verbundener Spieler. |

Gibt bei Erfolg 0 zurück.

## player_experience

Liest den Erfahrungsstand des Spielers zu Beginn dieses Callbacks ohne ausstehende Änderungen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 241 | 1.6 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_experience(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: [`layout:ExperienceStatus`](types.md#experiencestatus). Level, Fortschritt und gespeicherte Gesamtpunktzahl.

## player_advancement_done

Prüft, ob der Spieler einen Fortschritt abgeschlossen hat. Gibt `bad_argument` bei einer ungültig formatierten ID und `not_found` bei einem unbekannten Fortschritt zurück.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 242 | 1.6 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_advancement_done(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `id` | `str` | Die ID des Fortschritts. Der Standardnamensraum ist `minecraft`. |

Ergebnis: `bool`. Wahr, wenn vollständig, falsch, wenn bekannt, aber unvollständig.

## player_teleport_cost

Merkt eine Teleportation vor und zieht nur bei Erfolg Level ab. Bei Kosten von null wird `player_teleport` verwendet. Bei positiven Kosten entfällt die Teleportation ohne Abzug, wenn sich die Zielwelt ändert, der Zielchunk nicht geladen ist oder die Level zum Zeitpunkt der Teleportation nicht ausreichen. Koordinatenänderungen innerhalb der angeforderten Welt sind zulässig.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 243 | 1.6 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_teleport_cost(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int32_t levels);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `to` | [`layout:Location`](types.md#location) | Das Ziel. |
| `levels` | `i32` | Abzuziehende Level. Negative Kosten liefern `bad_argument`. |

Gibt bei Erfolg 0 zurück.

## player_equipment_effects

Ersetzt die passiven Boni dieses Plugins für den aktuellen Snapshot von player_equipment_changed. Normale Effekte desselben Typs haben Vorrang. Bei Ausrüstungsboni zählt der höchste Verstärker. Die Boni verfallen bei Ausrüstungswechsel, Tod, Verbindungsabbruch, Berechtigungsentzug oder Neuladen des Plugins und werden nie gespeichert. Veraltete vorgemerkte Änderungen werden verworfen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 247 | 1.7 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_equipment_effects(uint64_t ctx, uint64_t player, int64_t revision, const uint8_t* rows_ptr, size_t rows_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in diesem Ausrüstungsereignis. |
| `revision` | `i64` | Die positive Revision des aktuellen Ereignisses. |
| `rows` | `bytes` | NBT-Compound, das bis zu acht Effekt-IDs aus dem Namensraum minecraft ganzzahlige Verstärker vom Typ Int (0 bis 255) zuordnet. Ein leeres Compound entfernt alle Boni. Unterstützt werden speed, haste, strength, jump_boost, resistance, fire_resistance, water_breathing, night_vision, slow_falling und dolphins_grace. |

Gibt bei Erfolg 0 zurück.

## player_mining_views

Liest bis zu 32 der jüngsten Beobachtungen zum Blockabbau eines angemeldeten Spielers in dieser Region. Paketdaten belegen nur, dass eine Anzeige zum Versand vorgemerkt wurde. Sie bestätigen weder Empfang noch Wahrnehmung oder Absicht. Fehlende oder nicht unterstützte Beobachtungen bleiben unbekannt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 253 | 1.9 | region, server, live | `mining_observer` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_mining_views(uint64_t ctx, uint64_t player, int64_t after, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der angemeldete Spieler in dieser Region. |
| `after` | `i64` | Nach dieser Sequenznummer weiterlesen. Beginne mit null. Negative Werte sind ungültig. |

Ergebnis: `bytes`. Ein unbenanntes NBT-Compound mit Sitzung, Welt, Cursor, Kennzeichen für Lücken und geordneten Einträgen. Der Leitfaden zu Ereignissen beschreibt die Felder.

## mining_visibility_settings

Liest die aktuellen Einstellungen zur Erzsichtbarkeit, ohne die Startwerte der Welten oder die Schlüssel für Erzattrappen offenzulegen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 254 | 1.9 | global, region, server, live | `mining_observer` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_mining_visibility_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Ein unbenanntes NBT-Compound mit den Einstellungen.

## mining_visibility_stats

Liest zusammengefasste Zähler zur Erzsichtbarkeit ohne Spieleridentitäten oder Positionen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 255 | 1.9 | global, region, server, live | `mining_observer` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_mining_visibility_stats(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Ein unbenanntes NBT-Compound mit den Zählerständen.

## player_visibility_profile

Liest das aktuelle temporäre Sichtbarkeitsprofil und die unterstützten Einschränkungen für einen Spieler in dieser Region.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 256 | 1.9 | region, server, live | `visibility_control` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_visibility_profile(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Die aktuelle Spielersitzung. |

Ergebnis: `bytes`. Unbenanntes NBT mit Welt, Revision, Profil, verbleibenden Ticks, Einstellungen für Strahlen und Attrappen sowie der Verfügbarkeit strenger Strahlprüfungen.

## player_set_visibility_profile

Merkt mit der von player_visibility_profile gelieferten Revision vorübergehend ein strengeres Profil vor. Nur das zuständige Plugin kann die Gültigkeit verlängern oder das Profil aufheben. Die Welteinstellungen des Betreibers bleiben die Mindestanforderung. Lies zur Bestätigung den nächsten Frame aus.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 257 | 1.9 | region, server, live | `visibility_control` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_visibility_profile(uint64_t ctx, uint64_t player, int64_t revision, uint32_t profile, int32_t ticks);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Die aktuelle Spielersitzung. |
| `revision` | `i64` | Die Profilrevision in der aktuellen Welt. Bei Abweichungen wird conflict zurückgegeben. |
| `profile` | [`enum:VisibilityProfile`](types.md#visibilityprofile) | `ordinary` hebt dein temporäres Profil auf. Ein auf diesem Server unbekannter Wert liefert `bad_argument`, `strict_rays` ohne `hide-ores-raycast` liefert `unsupported`. |
| `ticks` | `i32` | Gültigkeitsdauer von 1 bis 1200 Server-Ticks oder null zum Aufheben. |

Gibt bei Erfolg 0 zurück.

## player_set_time

Zeigt einem Spieler nach erfolgreichem Aufruf auf der Standarduhr seiner jeweiligen Welt eine eigene Tageszeit an. Für den Server und andere Spieler ändert sich nichts. Die Einstellung gilt bis zur nächsten Änderung, zum Verlassen des Servers, zum Serverneustart oder zum Stoppen oder Neuladen des Plugins. Bei mehreren Plugins zählt die letzte Einstellung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 265 | 1.11 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_time(uint64_t ctx, uint64_t player, int32_t mode, int32_t ticks);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `mode` | `i32` | 0 für die Weltzeit, 1 für eine feste Uhrzeit von `ticks` oder 2 für einen Vorsprung von `ticks` gegenüber der Weltzeit. |
| `ticks` | `i32` | Uhrzeit in Ticks, 24,000 pro Tag. Negative Werte sind nur in Modus 2 zulässig. In Modus 0 wird der Wert ignoriert. |

Gibt bei Erfolg 0 zurück.

## player_set_weather

Zeigt einem Spieler nach erfolgreichem Aufruf in Welten mit Wetter ein eigenes Wetter an. Für den Server und andere Spieler ändert sich nichts. Auch die Einschlagsorte von Blitzen bleiben unverändert. Die Einstellung gilt so lange wie bei `player_set_time`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 266 | 1.11 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_weather(uint64_t ctx, uint64_t player, int32_t weather);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `weather` | `i32` | 0 für klares Wetter, 1 für Regen, 2 für Gewitter oder -1 für das Wetter der Welt. |

Gibt bei Erfolg 0 zurück.

## player_teleport_cost_points

`player_teleport_cost` mit Kosten in Erfahrungspunkten, die auf jedem Level gleich viel wert sind. Verfügbar sind die Punkte für das erreichte Level zuzüglich der Punkte in der Erfahrungsleiste. Die gespeicherte Gesamtpunktzahl ist dafür unerheblich. Punkte werden nur bei erfolgreicher Teleportation abgezogen. Bei Kosten von null wird `player_teleport` verwendet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 270 | 1.15 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_teleport_cost_points(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int32_t points);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `to` | [`layout:Location`](types.md#location) | Das Ziel. |
| `points` | `i32` | Abzuziehende Punkte. Negative Kosten liefern `bad_argument`. |

Gibt bei Erfolg 0 zurück.

## player_give_levels

Vergibt nach erfolgreichem Aufruf ganze Level an einen lebenden Spieler in dieser Region, wie bei `/xp add <player> <levels> levels`. Der Füllstand der Erfahrungsleiste bleibt gleich.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 271 | 1.15 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_give_levels(uint64_t ctx, uint64_t player, int32_t levels);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `levels` | `i32` | Hinzuzufügende Level. Negative Werte ziehen Level ab. Übersteigt der Abzug die vorhandenen Level, bleiben Level 0 und eine leere Erfahrungsleiste. |

Gibt bei Erfolg 0 zurück.

## player_set_experience

Ersetzt nach erfolgreichem Aufruf Level, Erfahrungsleiste und gespeicherte Gesamtpunktzahl eines lebenden Spielers und sendet die Werte an den Client. Mit den zuvor von `player_experience` gelesenen Werten lässt sich der Erfahrungsstand exakt wiederherstellen. Der Ton für den Levelaufstieg entfällt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 272 | 1.15 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_experience(uint64_t ctx, uint64_t player, const uint8_t* experience_ptr, size_t experience_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `experience` | [`layout:ExperienceStatus`](types.md#experiencestatus) | Level von 0 bis 238609311, Fortschritt von 0 bis ausschließlich 1 und Gesamtpunktzahl von mindestens 0. |

Gibt bei Erfolg 0 zurück.

## player_show_experience

Zeigt einem Spieler ein anderes Level und einen anderen Füllstand der Erfahrungsleiste an, etwa für einen Countdown. Die Erfahrung bleibt unverändert. Die Anzeige gilt bis zur nächsten Übermittlung des tatsächlichen Erfahrungsstands, etwa bei einer Änderung oder einem Respawn. Zeige zum Zurücksetzen die von `player_experience` gelesenen Werte an.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 273 | 1.15 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_show_experience(uint64_t ctx, uint64_t player, int32_t level, float progress);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `level` | `i32` | Das angezeigte Level, mindestens 0. Bei 0 erscheint keine Zahl. |
| `progress` | `f32` | Angezeigter Füllstand der Leiste von 0 bis 1. |

Gibt bei Erfolg 0 zurück.

## player_has_played

Gibt an, ob ein Spieler schon einmal auf diesem Server war, unabhängig vom aktuellen Onlinestatus. Dafür müssen jetzt oder beim Beitritt gespeicherte Spielerdaten vorliegen. Mit `player_by_name` und `player_uuid` erhältst du auch die UUID eines abgemeldeten Spielers.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 282 | 1.20 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_has_played(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Die UUID des Spielers. |

Gibt 1 für ja und 0 für nein zurück.

## player_op_level

Die Operatorstufe eines Spielers, auch wenn er offline ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 296 | 1.20 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_op_level(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Die UUID des Spielers. |

Gibt die Anzahl zurück. 1 bis 4 oder 0 für Spieler ohne Operatorrechte.

## player_sound

Spielt einem Spieler einen Sound vor. Die Benennung entspricht `/playsound`, sodass auch Sounds aus Ressourcenpaketen funktionieren.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 297 | 1.20 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_sound(uint64_t ctx, uint64_t player, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `sound` | `str` | Die Sound-ID, etwa `minecraft:entity.enderman.teleport`. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | Der zugehörige Lautstärkeregler. |
| `at` | [`layout:Vec3`](types.md#vec3) | Die Position in der Welt des Spielers. |
| `volume` | `f32` | Lautstärke, 1 für normale Lautstärke. |
| `pitch` | `f32` | Tonhöhe, 1 für die normale Tonhöhe. |

Gibt bei Erfolg 0 zurück.

## player_move_by

Verschiebt einen Spieler innerhalb seiner Welt wie bei `/tp @s ~100 ~ ~`. Der Client addiert den Versatz zu seiner dann aktuellen Position. Bewegung und Umsehen laufen weiter, während `player_teleport` beides unterbricht. Ansonsten entspricht das Verhalten `player_teleport`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 424 | 1.24 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_move_by(uint64_t ctx, uint64_t player, const uint8_t* by_ptr, size_t by_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `by` | [`layout:Vec3`](types.md#vec3) | Der Versatz entlang jeder Achse. |

Gibt bei Erfolg 0 zurück.

## player_set_suffix

Merkt Markup vor, das im Chat beim Absender und in der Tab-Liste nach dem Namen eines Spielers erscheint, und zwar nach dem Zusatz eines Teams. In der Beschriftung über dem Kopf, einer eigenen Zeile über dem Namen, folgt es auf das Präfix. Teams und signierte Nachrichten bleiben unverändert. Es ist immer nur das Suffix eines Plugins zu sehen. Ein neues ersetzt das eines anderen Plugins. Es übersteht ein Neuladen des Plugins und entfällt, wenn der Spieler die Verbindung trennt oder das Plugin deaktiviert wird.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 429 | 1.29 | global, region, server, live | `virtual` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_suffix(uint64_t ctx, uint64_t player, const uint8_t* suffix_ptr, size_t suffix_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Ein verbundener Spieler. |
| `suffix` | `str` | Markup mit höchstens 256 Bytes ohne Steuerzeichen. Ein leerer Wert löscht dein Suffix. Das eines anderen Plugins bleibt. |

Gibt bei Erfolg 0 zurück.

## player_suffix

Liest das von Plugins gesetzte Suffix aus dem Spieler-Snapshot. Der Zusatz eines Teams nach dem Namen und vorgemerkte Schreibvorgänge bleiben unberücksichtigt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 430 | 1.29 | global, region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_suffix(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Ein verbundener Spieler. |

Ergebnis: `bytes`. Das Suffix als NBT-Textkomponente oder eine leere Textkomponente, wenn es kein Suffix gibt.

## player_merchant_preview

Reserviert spätere Handelsangebote und sendet eine Vorschau, solange das Menü desselben Dorfbewohners offen ist und der Client den Kanal angemeldet hat. Die Nutzlast beginnt mit 0 bei einer leeren Liste oder mit 1 gefolgt von der Vanilla-Kodierung der Angebote. Die Angebote bleiben gespeichert und werden beim Stufenaufstieg verfügbar. Ohne `protocol` in `plugin.toml` wird `unsupported` zurückgegeben. Die Angebote richten sich nach dem Standort des Dorfbewohners zur Vorschauzeit. Ruf und Held des Dorfes beeinflussen die angezeigten Preise nicht. Beim Zurücksetzen können Vanilla-Entdeckerkarten bis zur Freischaltung neu ausgelost werden. Erst dann sucht der Server im Hintergrund vom aktuellen Standort des Dorfbewohners aus nach Zielen. Kartenangebote erscheinen, sobald die Karten fertig sind. Findet der Server kein Ziel, versucht er ein anderes, noch nicht verwendetes Angebot derselben Gruppe. Nur die Vanilla-Kombination aus Kartenmodifikator und anschließendem Verwerfungsfilter wird aufgeschoben. Bei anderen Datenpaketen kann die Suche im Tick stattfinden. Gruppen mit bereits erstellten Karten bleiben erhalten. Zu große Nutzlasten entfallen ohne Fehlermeldung. Nach einem Zurücksetzen oder Stufenaufstieg die Vorschau erneut anfordern. `not_found` ohne geöffnetes Handelsmenü oder bei unregistriertem Kanal. `bad_argument` bei einem fahrenden Händler. `denied` bei fehlender Kanalberechtigung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 444 | 1.54 | region, server, live | `world_write` | `raw_packets` | protokollgebunden |

```c
int32_t calcite_v1_player_merchant_preview(uint64_t ctx, uint64_t player, const uint8_t* channel_ptr, size_t channel_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spieler mit geöffnetem Handelsmenü. |
| `channel` | `str` | Vom Plugin registrierter Spielkanal. |

Gibt bei Erfolg 0 zurück.

## player_enchantment_seed

Liest den Startwert für die Angebote am Zaubertisch. Er ändert sich bei jeder Verzauberung. Ausstehende Änderungen sind ausgeschlossen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 447 | 1.61 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_enchantment_seed(uint64_t ctx, uint64_t player, int32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: `i32`. Der Startwert.

## player_set_enchantment_seed

Setzt nach erfolgreichem Aufruf den Startwert für die Angebote am Zaubertisch. Ein geöffneter Tisch berechnet seine Angebote im nächsten Tick neu. Gleicher Gegenstand, Startwert und gleiche Bücherregale ergeben dieselben Angebote. Ein unveränderter Wert hat keine Wirkung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 448 | 1.61 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_enchantment_seed(uint64_t ctx, uint64_t player, int32_t seed);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `seed` | `i32` | Der Startwert. Wird ein Spieler mit 0 gespeichert, erhält er beim nächsten Beitritt einen zufälligen Wert. |

Gibt bei Erfolg 0 zurück.

## player_post_effects

Listet die Posteffekte des Spielers in der Reihenfolge der Anwendung auf, samt Änderungen dieses Aufrufs.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 457 | 1.74 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_post_effects(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: `bytes`. Eine namenlose NBT-Liste aus Zeichenketten mit vollständigen Effekt-IDs.

## player_set_post_effects

Ersetzt die Liste nach erfolgreichem Aufruf. Nur das erste Vorkommen jeder ID bleibt. Eine leere Liste entfernt alle Effekte.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 458 | 1.74 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_post_effects(uint64_t ctx, uint64_t player, const uint8_t* effects_ptr, size_t effects_len, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `effects` | `bytes` | Eine namenlose NBT-Liste mit bis zu 1.024 Zeichenketten. Die Eingabe und die Liste mit vollständigen IDs dürfen jeweils 1 MiB groß sein. |

Ergebnis: `bool`. Ob sich die Liste geändert hat.

## player_change_post_effect

Fügt einen fehlenden Posteffekt am Ende hinzu oder entfernt den ersten Treffer.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 459 | 1.74 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_change_post_effect(uint64_t ctx, uint64_t player, const uint8_t* effect_ptr, size_t effect_len, uint32_t add, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `effect` | `str` | Eine Effekt-ID. Ohne Namensraum gilt `minecraft`. |
| `add` | `bool` | True zum Hinzufügen, false zum Entfernen. |

Ergebnis: `bool`. Ob sich die Liste geändert hat.

## player_resend_post_effects

Sendet nach erfolgreichem Aufruf die aktuelle Liste erneut, auch wenn sie unverändert ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 460 | 1.74 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_resend_post_effects(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Gibt bei Erfolg 0 zurück.

## player_chunk_sent

Prüft den Versand eines Chunks in der Welt des Spielers. Lädt ihn nie. Liefert `stale_handle` für einen Spieler, der gegangen ist oder nach seinem Tod in keiner Welt ist, `out_of_region` für einen in einer anderen Region, `wrong_phase`, solange der Client neu konfiguriert wird oder der Spieler die Welt wechselt, `not_found`, solange die Ansicht während der Aufzeichnung oder Wiedergabe zurückgehalten wird, und `unsupported` in einem Aufruf, der die Verbindung nicht erreicht.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 463 | 1.77 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_chunk_sent(uint64_t ctx, uint64_t player, int32_t chunk_x, int32_t chunk_z, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `chunk_x` | `i32` | X des Chunks. |
| `chunk_z` | `i32` | Z des Chunks. |

Ergebnis: `bool`. Wahr, sobald der Server den Chunk gesendet hat und solange er als gesendet gilt. Der Empfang ist damit nicht bestätigt.

## player_sent_chunks

Kopiert die Chunks, die der Server dem Spieler gesendet hat und weiterhin als gesendet führt. Der Aufruf muss Zugriff auf den Spieler haben. Liefert `stale_handle` für einen Spieler, der gegangen ist oder nach seinem Tod in keiner Welt ist, `out_of_region` für einen in einer anderen Region, `wrong_phase`, solange der Client neu konfiguriert wird oder der Spieler die Welt wechselt, `not_found`, solange die Ansicht während der Aufzeichnung oder Wiedergabe zurückgehalten wird, und `unsupported` in einem Aufruf, der die Verbindung nicht erreicht.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 464 | 1.77 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_sent_chunks(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: `bytes`. Alle Werte in Little Endian: die Größe des Kopfs als `u32` (derzeit 32), die Sichtweite als `i32`, das Welt-Handle als `u64`, dann Mitte X, Mitte Z und Breite als `i32` und 4 Nullbytes. Nach dem Kopf folgt ein Bit pro Chunk, das niedrigste Bit jedes Bytes zuerst, auf 8 Bytes aufgefüllt: zeilenweise nach X und innerhalb einer Zeile nach Z, jeweils ab der Mitte minus der halben, abgerundeten Breite. Ein gesetztes Bit steht für einen gesendeten Chunk. Breite 0 heißt, dass es noch keine Ansicht gibt. Eine spätere Version kann den Kopf verlängern, also so viele Bytes überspringen, wie er angibt. `SentChunks.read` liest das.

## player_spin_attack

Startet nach erfolgreichem Aufruf den Drehangriff eines Spielers oder beendet ihn. Schub, Anheben und Klang eines Dreizacks sind davon unabhängig. Gibt bei Zuschauern und reitenden Spielern `denied` zurück.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 474 | 1.85 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_spin_attack(uint64_t ctx, uint64_t player, int32_t ticks, float damage, const uint8_t* item_ptr, size_t item_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Ein lebender Spieler in dieser Region. |
| `ticks` | `i32` | Dauer in Ticks, 1 bis 1200, oder 0, um den laufenden Drehangriff zu beenden. |
| `damage` | `f32` | Endlicher, nicht negativer Grundschaden vor Abklingzeit und weiteren Modifikatoren. |
| `item` | `bytes` | Ein NBT-Stapel als separate Waffe oder leere Bytes für einen unbewaffneten Angriff. |

Gibt bei Erfolg 0 zurück.

## player_teleport_request

Fordert eine Teleportation an, sobald die Zielchunks bereit sind. Erfordert ein Abonnement von `player_teleport_result`. Auch innerhalb einer Region wartet die Anfrage auf die Barriere. Außerhalb des eigenen Aufrufs oder ohne Abonnement gilt `wrong_phase`, bei 8 wartenden Reisen dieses Spielers oder 256 auf dem Server (alle Plugins zusammen) `budget_exceeded`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 479 | 1.89 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_teleport_request(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `to` | [`layout:Location`](types.md#location) | Das absolute Ziel. |

Ergebnis: `i64`. Eine positive Anfragenummer. Die Ankunft steht noch aus.

## player_reconfigure

Fordert für einen Spieler im Spiel eine erneute Konfiguration an. Erfordert zusätzlich `modded_clients`. An der nächsten Tick-Barriere zählt die erste Anfrage pro Spieler. Nach dem Registry-Abgleich läuft nur die ausgewählte Aufgabe dieses Plugins. Mit `config_task_finish` im Netzwerk-Callback der Aufgabe lässt du den Spieler weiterspielen oder weist den Client ab. Erfolg bedeutet, dass die Anfrage eingereiht wurde. Liefert `conflict` bei einem beschäftigten Spieler, `unsupported` bei einem übersetzten oder über ein Gateway verbundenen Client und während einer Aufzeichnung, `denied` bei der Aufgabe eines anderen Plugins und `wrong_phase` bei einem Spieler, der tot ist oder schon konfiguriert wird.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 484 | 1.100 | region, server, live | `player_admin` | `modded_clients` | versionsunabhängig |

```c
int32_t calcite_v1_player_reconfigure(uint64_t ctx, uint64_t player, uint64_t task);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `task` | [`handle:config_task`](README.md#handles) | Eine von diesem Plugin registrierte Konfigurationsaufgabe. |

Gibt bei Erfolg 0 zurück.

## player_ally_rules

Liest die vorübergehenden Bündnisregeln dieses Plugins für einen Spieler einschließlich der Änderungen im aktuellen Aufruf.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 493 | 1.112 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_ally_rules(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: `bytes`. Ein NBT-Compound im Netzwerkformat mit einem Compound für jeden Regelschlüssel, das `team` enthält. Spätere Versionen können Felder ergänzen.

## player_set_ally_rule

Fügt eine Regel für einen Spieler hinzu oder ersetzt sie. Solange das genannte Team existiert, zählen dessen Kreaturen und Rüstungsständer als Verbündete. Teammitgliedschaft und PvP bleiben unverändert. Ein fünfter Schlüssel über alle Plugins hinweg ergibt `budget_exceeded`. Spätere Versionen können mehr erlauben. Die Regeln verfallen beim Verlassen des Servers, beim Deaktivieren oder Neuladen des Plugins und beim Serverneustart.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 494 | 1.112 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_ally_rule(uint64_t ctx, uint64_t player, const uint8_t* key_ptr, size_t key_len, const uint8_t* team_ptr, size_t team_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `key` | `str` | Ein Schlüssel im Namensraum dieses Plugins mit höchstens 128 Byte. |
| `team` | `str` | Teamname mit höchstens 128 Byte: ASCII-Buchstaben, Ziffern, Punkte, Unterstriche, Bindestriche oder Pluszeichen, wie bei `/team add`. |

Gibt bei Erfolg 0 zurück.

## player_remove_ally_rule

Entfernt eine Regel dieses Plugins für den Spieler. Ein fehlender Schlüssel hat keine Wirkung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 495 | 1.112 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_remove_ally_rule(uint64_t ctx, uint64_t player, const uint8_t* key_ptr, size_t key_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `key` | `str` | Ein Schlüssel im Namensraum dieses Plugins mit höchstens 128 Byte. |

Gibt bei Erfolg 0 zurück.

## player_change_server

Schickt einen Spieler über seine bestehende Verbindung auf einen anderen Server des Netzwerks. Der Wechsel wird vorgemerkt: Sobald der aufrufende Handler oder Callback zurückkehrt, wird `player_change_server` ausgelöst, und ein Abbruch verwirft den Wechsel. Der Spieler spielt hier weiter, bis der andere Server einen Platz für ihn hat. Hat er keinen, bleibt der Spieler und erfährt den Grund im Chat. Gibt `not_found` für einen Server zurück, der nicht zum Netzwerk gehört, `bad_argument` für diesen Server und `denied` in einem Handler von `player_transfer` oder `player_change_server`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 511 | 1.136 | region, server, live | `player_admin` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_change_server(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `server` | `str` | Die ID des Servers in `network.toml`. |

Gibt bei Erfolg 0 zurück.

## player_menu_view

Liest das zuletzt übernommene Menü in einem Regions- oder Serveraufruf mit Inventarzugriff. `wrong_phase` gilt während des Zugs einer Kreatur, solange ein Klick oder die Rezeptauswahl das Menü belegt, wenn benötigte Entitäten fehlen oder ein Dienst, ein Anbieter oder `mob_ai` eine verfolgte Ansicht abfragt. Für nicht verfolgte oder fremde Ansichten gilt `denied`, für ungültige Behälter oder solche mit nachträglich gesetzter `LootTable` gilt `conflict`, für Ansichten einer Live-Instanz `unsupported` und bei mehr als 1 MiB `budget_exceeded`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 526 | 1.147 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_menu_view(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: `bytes`. Ein unbenannter NBT-Verbund. Neben dem optionalen Stapel `carried` enthält er `viewer` (Long), `serial` (Long), `window` (Int), `state` (Int), `menu` (String), `size` (Int). Der Verbund `contents` verwendet Dezimalindizes und lässt leere Plätze aus. Die weiteren Felder hängen vom Menü ab. Zum Lesen dient `MenuView.read`. Zusätzliche Felder bilden eine der folgenden Gruppen (`view` + `revision` (Long), `furnace` (IntArray), `brewing` (IntArray), `selected` (Int) + `choices` (List<String>), `hint` + `active` (Int) + `offers` (List<Compound>)). `menu` enthält eine Menü-ID, bei einem Reittier `mount` und für das eigene Handwerksfeld des Spielers `inventory`. Beim Werker sind die neun Eingabefelder enthalten, das Ergebnis fehlt. Spätere Versionen können weitere Felder hinzufügen.

## player_sound_with

Wie `player_sound` mit optionalen Einstellungen. Das Paket enthält die feste Reichweite. Der Server sendet es unabhängig von der Entfernung an den Zielspieler.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 532 | 1.151 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_sound_with(uint64_t ctx, uint64_t player, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, const uint8_t* options_ptr, size_t options_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `sound` | `str` | Die Sound-ID, etwa `minecraft:entity.enderman.teleport`. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | Der zugehörige Lautstärkeregler. |
| `at` | [`layout:Vec3`](types.md#vec3) | Die Position in der Welt des Spielers. |
| `volume` | `f32` | Lautstärke, 1 für normale Lautstärke. |
| `pitch` | `f32` | Tonhöhe, 1 für die normale Tonhöhe. |
| `options` | [`layout:SoundOptions`](types.md#soundoptions) | Optionale Einstellungen für Klangvariante, Kodierung und Hörweite. Ungenutzte Felder auf null setzen. |

Gibt bei Erfolg 0 zurück.

## player_sky

Liest die für einen Spieler eingestellte Zeit und das Wetter einschließlich der vorgemerkten Änderungen dieses Aufrufs. Die persönliche Zeit gilt nur für die Standarduhr. Ein Spieler einer anderen Region ergibt `out_of_region`. Spätere Versionen können weitere Werte für `mode` und `weather` ergänzen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 536 | 1.153 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_sky(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: `bytes`. Ein NBT-Verbund mit `mode` und `ticks` aus `player_set_time`, `weather` aus `player_set_weather` (Ganzzahlen) und `has_weather` (Byte). Gibt es eine Standarduhr, enthält `clock` die Werte `name`, `ticks`, `fraction` und `rate`, die der Server senden würde.

## player_profile_by_name

Merkt eine Profilabfrage nach Kontonamen vor. Zuerst `player_profile_result` abonnieren. In Providern, Diensthandlern, der Befehlsvervollständigung, Live-Instanzen, `server_stopping` und beim Entladen sind keine Abfragen möglich.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 557 | 1.160 | global, server, live | `net_http` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_profile_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t cache_only, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Ein bis sechzehn ASCII-Buchstaben, Ziffern oder Unterstriche. Die Namenssuche kann eine gültige UUID-Zuordnung lesen. Sie erzeugt keine Offline-Identitäten und ändert weder gespeicherte Benutzer noch deren Reihenfolge nach letzter Nutzung. |
| `cache_only` | `bool` | Nur den Cache prüfen. Keine Netzwerkanfrage senden. |

Ergebnis: `i64`. Die positive Nummer, die die Abfrage zurückgibt.

## player_profile_by_uuid

Merkt eine Profilabfrage nach UUID vor. Zuerst `player_profile_result` abonnieren. In Providern, Diensthandlern, der Befehlsvervollständigung, Live-Instanzen, `server_stopping` und beim Entladen sind keine Abfragen möglich.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 558 | 1.160 | global, server, live | `net_http` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_profile_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint32_t cache_only, int64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Die UUID des Kontos. |
| `cache_only` | `bool` | Nur den Cache prüfen. Keine Netzwerkanfrage senden. |

Ergebnis: `i64`. Die positive Nummer, die die Abfrage zurückgibt.

## player_advancement

Liest, wie weit der Spieler bei einem Fortschritt gerade ist. In einem Live-Aufruf zählt mit, was derselbe Aufruf eben vergeben oder entzogen hat. Gibt `bad_argument` bei einer ungültig formatierten ID zurück, `not_found` bei einem unbekannten Fortschritt, `budget_exceeded` bei mehr als 1 MiB und `unsupported` in einem Aufruf ohne Zugriff auf die Verbindung des Spielers.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 588 | 1.171 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_advancement(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `id` | `str` | Die ID des Fortschritts. Der Standardnamensraum ist `minecraft`. |

Ergebnis: `bytes`. Ein unbenannter NBT-Verbund mit der Zeichenkette `id`, dem Byte-Flag `done` und der Liste `criteria`. Jedes Kriterium ist ein Verbund mit der Zeichenkette `name` und, falls der Spieler es hat, dem Long `obtained` in Millisekunden seit 1970 UTC. Das Spiel speichert ganze Sekunden, daher gehen die Millisekunden verloren, sobald der Stand neu geladen wird. Spätere Versionen können Felder hinzufügen.

## player_counters

Liest, was der Server für einen Spieler zählt: Angriffsstärke, untätige Zeit, Aufnahme von Erfahrung, Erschöpfung durch Hunger und Warnungen durch Sculk-Kreischer. Änderungen sind sichtbar, sobald das Ereignis oder der Schritt vorbei ist, zu dem sie gehören.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 631 | 1.177 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_counters(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: [`layout:PlayerCounters`](types.md#playercounters). Die aktuellen Zähler.

## player_counters_edit

Ändert nach erfolgreichem Aufruf ausgewählte Zähler eines Spielers, entweder alle oder keinen, sobald das Ereignis oder der Schritt vorbei ist. Der Client erfährt nichts davon, seine Angriffsanzeige zählt selbst.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 632 | 1.177 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_counters_edit(uint64_t ctx, uint64_t player, const uint8_t* edit_ptr, size_t edit_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `edit` | [`layout:PlayerCountersEdit`](types.md#playercountersedit) | Die Änderungen. |

Gibt bei Erfolg 0 zurück.

## player_set_last_death

Setzt nach erfolgreichem Aufruf den Ort, an dem ein Spieler zuletzt gestorben ist, oder vergisst ihn. Der Client erfährt davon, wenn der Spieler das nächste Mal beitritt, wieder einsteigt oder die Welt wechselt. Ab dann zeigt ein Bergungskompass dorthin.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 633 | 1.177 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_last_death(uint64_t ctx, uint64_t player, uint64_t world, const uint8_t* pos_ptr, size_t pos_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `world` | [`handle:world`](README.md#handles) | Die Welt, die gerade geladen sein muss, oder 0, um den Ort zu vergessen. Kann das Null-Handle sein. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Der Block, mit Y von -2048 bis 2047. Alles null, um den Ort zu vergessen. |

Gibt bei Erfolg 0 zurück.

## player_food_rates

Liest, wie oft Nahrung einen Spieler heilt und Hunger ihm schadet, einschließlich der Werte, die dieser Aufruf und frühere Handler gesetzt haben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 634 | 1.177 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_food_rates(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: [`layout:FoodRates`](types.md#foodrates). Die aktuellen Werte.

## player_set_food_rates

Setzt nach erfolgreichem Aufruf, wie oft Nahrung einen Spieler heilt und Hunger ihm schadet, alle drei Werte zusammen und für niemanden sonst. Abfragen liefern sie sofort, wirksam werden sie, sobald das Ereignis oder der Schritt vorbei ist. Sie gelten, bis der Spieler stirbt oder geht oder der Server einen Hot Restart macht, und werden nicht gespeichert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 635 | 1.177 | region, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_food_rates(uint64_t ctx, uint64_t player, const uint8_t* rates_ptr, size_t rates_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `rates` | [`layout:FoodRates`](types.md#foodrates) | Die Werte. |

Gibt bei Erfolg 0 zurück.

## player_set_view

Legt nach erfolgreichem Aufruf fest, was der Client eines Spielers über einen anderen Spieler oder eine Entität erfährt. Nur der Client ändert sich. Alle anderen sehen das Ziel weiterhin, und es bewegt sich, kollidiert, trifft und wird getroffen wie zuvor. Jedes Plugin hat seine eigene Ansicht eines Ziels, und der Spieler bekommt die, die am wenigsten zeigt. Ein Ziel erscheint also wieder, sobald kein Plugin es zurückhält. Solange es ausgeblendet ist, kommt nichts an, was ein Plugin davon zeigt, und der Client kann über die ID nichts damit tun. Eine Ansicht gilt, bis das Plugin eine andere festlegt, gestoppt oder neu geladen wird, bis einer der beiden Spieler geht oder bis die Entität verschwunden oder entladen ist. Eine Ansicht des Spielers selbst ergibt `bad_argument`. Das gilt auch für `unlisted` bei einer Entität. Eine Entität muss in dieser Region sein, ein anderer Spieler kann überall sein. Ein Plugin kann einem Spieler bis zu 1024 Ziele vorenthalten, eines mehr ergibt `budget_exceeded`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 645 | 1.177 | region, server, live | `virtual` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_view(uint64_t ctx, uint64_t player, uint64_t target, uint32_t view);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler, dem der Client gehört, in dieser Region. |
| `target` | `u64` | Das Handle eines Spielers oder einer Entität. |
| `view` | [`enum:PlayerView`](types.md#playerview) | `shown` beendet die Ansicht dieses Plugins. Ein Wert, den dieser Server nicht kennt, ergibt `bad_argument`. |

Gibt bei Erfolg 0 zurück.

## player_view

Liest, was die Plugins für einen Spieler aus einem Ziel machen, einschließlich dessen, was dieser Aufruf festgelegt hat. Ob das Ziel nah genug ist, um gesehen zu werden, geht daraus nicht hervor. Ein Spieler, der wegen eines `tab_list`-Objekts nicht in der Tab-Liste steht, zählt als `unlisted`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 646 | 1.177 | region, server, live | `virtual` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_view(uint64_t ctx, uint64_t player, uint64_t target, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler, dem der Client gehört, in dieser Region. |
| `target` | `u64` | Das Handle eines Spielers oder einer Entität, wie bei `player_set_view`. |

Ergebnis: `u32`. Der `PlayerView`, den der Spieler bekommt, in den Bits 0 bis 7 und der dieses Plugins in den Bits 8 bis 15. Ignoriere die übrigen Bits.

## player_set_list_order

Legt nach erfolgreichem Aufruf fest, wo ein Spieler in der Tab-Liste aller steht. Höhere Zahlen kommen zuerst, und alle beginnen bei 0. Das gilt bis zur nächsten Änderung, bis der Spieler geht oder bis das Plugin gestoppt oder neu geladen wird. Bei zwei Plugins zählt die letzte Einstellung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 647 | 1.177 | region, server, live | `virtual` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_list_order(uint64_t ctx, uint64_t player, int32_t order);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `order` | `i32` | Die Reihenfolge, mindestens 0. 0 beendet auch die Reihenfolge dieses Plugins. |

Gibt bei Erfolg 0 zurück.

## player_list_order

Liest die Reihenfolge eines Spielers in der Tab-Liste, einschließlich dessen, was dieser Aufruf festgelegt hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 648 | 1.177 | region, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_list_order(uint64_t ctx, uint64_t player, int32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Ergebnis: `i32`. Die Reihenfolge, 0, wenn kein Plugin eine andere festgelegt hat.

## player_show_blocks

Zeigt einem Spieler einmalig andere Blöcke anstelle der echten. Für den Server und alle anderen ändert sich nichts. Jeder Block bleibt sichtbar, bis der Client des Spielers ihn das nächste Mal erhält, etwa wenn er sich ändert, der Spieler ihn benutzt, sein Chunk erneut gesendet wird oder der Spieler darauf steht, obwohl dort in Wirklichkeit nichts ist. Baut der Spieler einen Block ab, wo in Wirklichkeit nichts ist, verschwindet er nur für einen Moment. Ein virtueller Block eines Objekts an derselben Stelle bleibt sichtbar. Blöcke über oder unter der Welt und in Chunks, die der Client nicht hat, werden ausgelassen. Liefert `bad_argument` bei mehr als 4096 Blöcken, unvollständigen Zeilen, einem ungültigen Blockzustand oder Koordinaten außerhalb des zulässigen Bereichs.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 649 | 1.177 | region, server, live | `virtual` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_show_blocks(uint64_t ctx, uint64_t player, const uint8_t* blocks_ptr, size_t blocks_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `blocks` | `bytes` | Eine 16-Byte-Zeile pro Block in Little-Endian-Reihenfolge: X, Y und Z als `i32`, dann der Blockzustand als `u32` oder 0xFFFFFFFF für das, was der Spieler dort ohne diesen Aufruf sähe. Bei zwei Zeilen für dieselbe Stelle zählt die spätere. |

Gibt bei Erfolg 0 zurück.

## player_show_block_entity

Zeigt einem Spieler einmalig andere Daten in einer Blockentität, etwa den Text eines Schilds. Der Client ignoriert sie, wenn sie nicht zu dem Block passen, den er dort hat. Zeige deshalb zuerst den Block. Gesendet werden nur die Felder, die Clients üblicherweise erhalten. Die Daten bleiben, bis der Client dort andere Daten oder einen anderen Block erhält oder der Spieler den Block abbaut. Nichts wird gesendet, wo ein Block aus `player_show_blocks` ausgelassen würde oder ein virtueller Block eines Objekts liegt. Liefert `bad_argument` für einen Typ, von dem Clients nichts erhalten, etwa eine Truhe, oder für Koordinaten außerhalb des zulässigen Bereichs und `bad_layout` für Bytes, die kein einzelnes NBT-Tag sind.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 650 | 1.177 | region, server, live | `virtual` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_show_block_entity(uint64_t ctx, uint64_t player, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Position des Blocks in der Welt des Spielers. |
| `nbt` | `bytes` | Die Daten als NBT-Compound, wie `block_entity_nbt_read` sie liefert. Der Wert von `id` ist der Typ. |

Gibt bei Erfolg 0 zurück.

## player_show_destroy_progress

Zeigt einem Spieler einmalig Risse in einem Block, als würde er gerade abgebaut. Der Client entfernt sie nach 20 Sekunden, wenn er sie nicht erneut erhält. Für jede abbauende Entität und jede Nummer zeigt er Risse immer nur in einem Block. Tut nichts über oder unter der Welt und in Chunks, die der Client nicht hat. Liefert `bad_argument` bei einem Fortschritt außerhalb von -1 bis 9 oder Koordinaten außerhalb des zulässigen Bereichs.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 651 | 1.177 | region, server, live | `virtual` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_show_destroy_progress(uint64_t ctx, uint64_t player, uint64_t breaker, int32_t number, const uint8_t* pos_ptr, size_t pos_len, int32_t progress);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `breaker` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region, die den Block scheinbar abbaut, oder null, damit `number` gilt. Kann das Null-Handle sein. |
| `number` | `i32` | Wem die Risse ohne abbauende Entität zugeordnet werden: eine eigene Nummer des Plugins unter 0 oder die Netzwerk-ID einer Entität. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Die Position des Blocks in der Welt des Spielers. |
| `progress` | `i32` | 0 bis 9 oder -1 zum Entfernen. |

Gibt bei Erfolg 0 zurück.

## player_show_equipment

Zeigt einem Spieler einmalig andere Ausrüstung an einer lebenden Entität. Die Entität behält, was sie hat. Ein Slot bleibt wie gezeigt, bis sich sein tatsächlicher Inhalt ändert oder der Client des Spielers die Entität aus den Augen verliert. Tut nichts, wenn der Client die Entität nicht hat. Liefert `bad_argument` für eine nicht lebende Entität, einen unbekannten Slot oder einen unlesbaren Stapel, `bad_layout` für Bytes, die kein einzelnes NBT-Tag sind, `stale_handle` für einen Betrachter, der gegangen oder tot ist, und `out_of_region`, wenn sich die Entität oder der Betrachter außerhalb der Region befindet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 652 | 1.177 | region, server, live | `virtual` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_show_equipment(uint64_t ctx, uint64_t player, uint64_t entity, const uint8_t* equipment_ptr, size_t equipment_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Betrachter in dieser Region. |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region, deren Ausrüstung gezeigt wird. Sie kann auch der Betrachter sein. |
| `equipment` | `bytes` | Ein Compound aus Stapeln, wie `item_make` sie liefert, nach Slot: `mainhand`, `offhand`, `head`, `chest`, `legs`, `feet`, `body` und `saddle`. Ein leerer Compound zeigt den Slot leer, ein ausgelassener Slot bleibt unverändert. Ganz ohne Slots wird wieder gezeigt, was die Entität tatsächlich hat. |

Gibt bei Erfolg 0 zurück.

## player_show_effect

Zeigt einem Spieler einmalig einen Statuseffekt an einer lebenden Entität, ohne ihn zu verleihen. Der Client entfernt einen abgelaufenen Effekt nicht von selbst. Zeige ihn deshalb am Ende als verschwunden. Tut nichts, wenn der Client die Entität nicht hat. Liefert `bad_argument` für eine nicht lebende Entität oder eine Zahl außerhalb ihres Bereichs, `bad_handle` für etwas, das kein Statuseffekt ist, `stale_handle` für einen Betrachter, der gegangen oder tot ist, und `out_of_region`, wenn sich die Entität oder der Betrachter außerhalb der Region befindet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 653 | 1.177 | region, server, live | `virtual` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_show_effect(uint64_t ctx, uint64_t player, uint64_t entity, uint64_t effect, int32_t duration, int32_t amplifier, uint32_t flags);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Betrachter in dieser Region. |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region, die den Effekt zu haben scheint. Sie kann auch der Betrachter sein. |
| `effect` | [`handle:registry_entry`](README.md#handles) | Der Statuseffekt. |
| `duration` | `i32` | Dauer in Ticks, mindestens 1, -1 für unbegrenzte Dauer oder 0, um den Effekt als verschwunden zu zeigen. |
| `amplifier` | `i32` | Die Effektstufe minus eins, von 0 bis 255. |
| `flags` | `u32` | Bits: 1 Umgebungseffekt, 2 Partikel anzeigen, 4 Symbol anzeigen. Keine weiteren Bits. |

Gibt bei Erfolg 0 zurück.

## player_show_entity_event

Spielt einem Spieler einmalig ein Ereignis einer Entität vor, etwa 35 für ein benutztes Totem. Auf dem Server geschieht nichts. Tut nichts, wenn der Client die Entität nicht hat. Liefert `bad_argument` für eine Zahl über 127, für 21 bei etwas anderem als einem Wächter und für 63 bei etwas anderem als einem Schnüffler, weil ein Client dabei die Verbindung verliert, `stale_handle` für einen Betrachter, der gegangen oder tot ist, und `out_of_region`, wenn sich die Entität oder der Betrachter außerhalb der Region befindet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 654 | 1.177 | region, server, live | `virtual` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_show_entity_event(uint64_t ctx, uint64_t player, uint64_t entity, uint32_t event);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Betrachter in dieser Region. |
| `entity` | [`handle:entity`](README.md#handles) | Die Entität in dieser Region, um deren Ereignis es geht. Sie kann auch der Betrachter sein. |
| `event` | `u32` | Die Nummer des Ereignisses, 0 bis 127. |

Gibt bei Erfolg 0 zurück.
