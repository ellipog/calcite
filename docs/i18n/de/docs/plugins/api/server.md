---
title: Server, Zeit und Zufall
description: Spielzeit und verbundene Spieler abfragen, eine Nachricht an alle senden und bei der Wiedergabe reproduzierbare Zufallszahlen erzeugen.
---

# Server, Zeit und Zufall

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Spielzeit, Zeitstempel des Ticks, Spielerverzeichnis, Rundnachrichten und deterministische Zufallszahlenfolgen pro Plugin (D44).

## server_tick

Die Spielzeit in Vanilla, gemessen in Ticks seit Erstellung der Welt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 10 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_tick(uint64_t ctx, int64_t* out);
```

Ergebnis: `i64`. Die Spielzeit.

## server_now_millis

Die Systemzeit wird zu Beginn dieses Ticks einmal ausgelesen und im Eingabeprotokoll festgehalten. So sehen alle Aufrufer im selben Tick dieselbe Zeit und `--replay` kann sie reproduzieren (D44).

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_now_millis(uint64_t ctx, int64_t* out);
```

Ergebnis: `i64`. Millisekunden seit der Unix-Epoche.

## server_players

Das Spielerverzeichnis zu Beginn dieses Ticks in fester Reihenfolge.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 12 | 1.0 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_players(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: [`layouts:PlayerInfo`](types.md#playerinfo). Ein Datensatz pro angemeldetem Spieler.

## server_broadcast

Sendet eine Systemnachricht an alle angemeldeten Spieler oder nur an Spieler mit einer bestimmten Berechtigung. Die Verteilung erfolgt noch im selben Tick an der Tick-Barriere. Während `plugin_broadcast` lautet das Ergebnis `denied`, auch in Diensten, die ein Handler aufruft.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 13 | 1.0 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_broadcast(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, const uint8_t* permission_ptr, size_t permission_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `text` | `bytes` | Die Nachricht als NBT-Textkomponente. |
| `permission` | `str` | Die erforderliche Berechtigung oder ein leerer Wert für alle Spieler. |

Gibt bei Erfolg 0 zurück.

## server_protocol

Die vom Server verwendete Protokollversion.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 14 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_protocol(uint64_t ctx, uint32_t* out);
```

Ergebnis: `u32`. Die Protokoll-Versionsnummer.

## server_game_version

Die Minecraft-Version dieses Servers, etwa `26.4`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 15 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_game_version(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `str`. Der Name der Version.

## random_u64

Der nächste Wert aus dem eigenen Zufallszahlenstrom des Plugins für diese Region, die globale Instanz oder diese Phase der Chunk-Generierung. Der Startwert wird deterministisch festgelegt (D44).

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 16 | 1.0 | region, global, worldgen, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_random_u64(uint64_t ctx, uint64_t* out);
```

Ergebnis: `u64`. 64 zufällige Bits.

## random_bytes

Bytes aus demselben Zufallszahlenstrom wie `random_u64`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 17 | 1.0 | region, global, worldgen, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_random_bytes(uint64_t ctx, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `len` | `u32` | Die Anzahl der Bytes. |

Ergebnis: `bytes`. `len` zufällige Bytes.

## server_worlds

Alle geladenen Welten mit ihrer Bauhöhe, die Oberwelt zuerst. `world_name` liefert den Namen einer Welt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 278 | 1.20 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_worlds(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: [`layouts:WorldInfo`](types.md#worldinfo). Ein Datensatz pro Welt.

## server_online_mode

Ob der Server die Spielerkonten bei Mojang überprüft (`online-mode`).

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 292 | 1.20 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_online_mode(uint64_t ctx);
```

Gibt 1 für ja und 0 für nein zurück.

## server_max_players

Die maximale Spielerzahl des Servers gemäß `max-players`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 293 | 1.20 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_max_players(uint64_t ctx);
```

Gibt die Anzahl zurück. Die maximale Spielerzahl.

## server_level_name

Der Name des Weltordners, `level-name`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 294 | 1.20 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_level_name(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `str`. Der Name, wie `world`.

## server_plugins

Listet die aktivierten Plugins in Ladereihenfolge auf. Beim Laden erscheint eine neue Version erst, wenn sie übernimmt. Bei mehr als 1 MiB liefert der Aufruf `budget_exceeded`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 487 | 1.103 | region, global, net, server, live | `messaging` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_plugins(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `str`. Pro Zeile ein Paar `id version` ohne Build-Metadaten. Überspringe, was eine Zeile danach enthält, da spätere Versionen mehr ergänzen können. Leer, wenn kein Plugin aktiviert ist.

## server_ticking_worlds

Gibt an, ob dieser Aufruf läuft, während der Server mitten im Tick einer Welt ist, egal welcher. Auch ein eingefrorener Tick zählt. Verschachtelte Aufrufe sehen dieselbe Phase. `tick_start` und `tick_end` liegen beide außerhalb dieser Phase.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 499 | 1.121 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_ticking_worlds(uint64_t ctx);
```

Gibt 1 für ja und 0 für nein zurück.

## server_pause_hold

Legt fest, ob dieses Plugin die Pause bei leerem Server verhindert. Zulässig in `on_load`, in einem globalen Befehl oder einer globalen Aufgabe. Sonst lautet das Ergebnis `wrong_phase`, auch im Befehl eines `live`-Plugins, das stattdessen eine globale Aufgabe planen kann. Nur die letzte Anforderung eines erfolgreichen Aufrufs gilt. Ein unbekannter Befehl oder eine Fehlermeldung des Befehls ändert nichts. Bei Deaktivierung oder Austausch des Plugins entfällt die Anforderung.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 500 | 1.123 | global, server, live | `pause_hold` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_pause_hold(uint64_t ctx, uint32_t ticks);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `ticks` | `u32` | Für wie viele Server-Ticks die Anforderung gilt, oder ein Wert aus `PauseHold`. Ersetzt den Rest der vorigen Anforderung dieses Plugins und lässt die anderer Plugins unberührt. |

Gibt bei Erfolg 0 zurück.

## server_paused

Liest die letzte Entscheidung zur Pause bei leerem Server. Die Abfrage lässt den Countdown unverändert. Eine Anforderung wirkt bei der nächsten Entscheidung. `/tick freeze` ist davon unabhängig.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 501 | 1.123 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_paused(uint64_t ctx);
```

Gibt 1 für ja und 0 für nein zurück.

## network_servers

Die Server des Netzwerks, zu dem dieser Server gehört, er selbst eingeschlossen, in der Reihenfolge aus `network.toml`. Leer für einen Server, der zu keinem Netzwerk gehört.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 510 | 1.136 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_network_servers(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Eine unbenannte NBT-Liste von Compounds, eines je Server: die Strings `id` und `name` sowie die Bytes `entry` und `here`, die 1 sind für den Server, auf den neue Spieler kommen, und für diesen.

## plugin_description

Liest die Beschreibung eines aktiven Plugins und prüft seine Abhängigkeiten anhand der aktiven Versionen. Beim Neuladen bleibt die bisherige Beschreibung sichtbar, bis die neue Version übernimmt. Eine ungültige ID ergibt `bad_argument`. Bei einem fehlenden oder deaktivierten Plugin ergibt sich `not_found`. Die Beschreibung erlaubt bis zu 128 Abhängigkeiten und 512 Versionsvergleiche. Für den geprüften Text und das Ergebnis gelten je 64 KiB. Eine Überschreitung ergibt `budget_exceeded`. `server_plugins` bleibt verfügbar. Ein Plugin kann in `on_load` seine eigene neue Beschreibung noch nicht lesen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 540 | 1.155 | region, global, net, server, live | `messaging` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_plugin_description(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `plugin` | `str` | Die genaue ID des Plugins. |

Ergebnis: `bytes`. Ein unbenanntes NBT-Compound. Zeichenketten `id`, `name`, `version`. Zwei Long-Werte `api_major`, `api_minor`. Optionale Zeichenkette `mc_version`. Flag als Byte `reloadable`. Liste von Compounds nach ID `dependencies` (`id`, `soft`, `state`). `state` (einer der Werte `absent`, `mismatch`, `matched`). Spätere Versionen können weitere Zustände ergänzen.

## server_build

Lies die Spiel-, Protokoll- und API-Version des laufenden Servers und die beim Kompilieren eingebetteten öffentlichen Versionsangaben. Bei lokalen Builds können diese Angaben fehlen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 541 | 1.155 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_build(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Ein unbenanntes NBT-Compound. Zeichenketten `channel` und `game_version`, der Int `protocol`, Long-Werte `api_major` und `api_minor` und optionale Zeichenketten `tag`, `commit`, `commit_time` und `base_time`. `channel` ist `release`, `nightly`, `maintenance`, `custom` oder `dev`. Spätere Versionen können weitere ergänzen. `tag` ist ein Release-Tag wie `v1.1.0`, `commit` ein vollständiger Commit-Hash. Die Zeiten sind in UTC, etwa `2026-12-25T03:27:28Z`.

## server_play_settings

Liest die zu Beginn dieses Aufrufs gültigen Spieleinstellungen. Gibt `wrong_phase` zurück, solange noch keine Serverdaten vorliegen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 611 | 1.177 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_play_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: [`layout:ServerPlaySettings`](types.md#serverplaysettings). Die Distanzen, Grenzwerte und Schalter. Adressen und Dateipfade bleiben außen vor.
