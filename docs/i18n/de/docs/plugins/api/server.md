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

Sendet eine Systemnachricht an alle angemeldeten Spieler oder nur an Spieler mit einer bestimmten Berechtigung. Die Verteilung erfolgt noch im selben Tick an der Tick-Barriere.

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
| 292 | 1.20 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_online_mode(uint64_t ctx);
```

Gibt 1 für ja und 0 für nein zurück.

## server_max_players

Die maximale Spielerzahl des Servers gemäß `max-players`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 293 | 1.20 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_max_players(uint64_t ctx);
```

Gibt die Anzahl zurück. Die maximale Spielerzahl.

## server_level_name

Der Name des Weltordners, `level-name`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 294 | 1.20 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_level_name(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `str`. Der Name, wie `world`.

## scoreboard_read

Verdenens resultattavle slik den er nå, uten det dette kallet har bedt om å endre: NBT-samlingen spillet lagrer den som, med `Objectives`, `PlayerScores`, `DisplaySlots` og `Teams`, hver av dem utelatt når den er tom.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 508 | 1.31 | server | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_scoreboard_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Resultattavlen.

## scoreboard_change

Endrer verdenens resultattavle når kallet er over, i den oppgitte rekkefølgen, slik `/scoreboard` og `/team` gjør, men uten et ord til noen. En endring som ikke kan gjøres, slik som poeng i et mål som ikke finnes, utelates.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 509 | 1.31 | global, server, live | `world_write` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_scoreboard_change(uint64_t ctx, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `changes` | `bytes` | En NBT-liste med samlinger som hver har en `op`, i de formene veiledningen om spillere gir. |

Gibt bei Erfolg 0 zurück.

## access_read

En av listene som sier hvem som får bli med, og hva de får gjøre, uten det dette kallet har bedt om å endre.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 510 | 1.31 | region, global, net, server, live | `moderation` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_access_read(uint64_t ctx, uint32_t list, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `list` | [`enum:AccessList`](types.md#accesslist) | Listen. |

Ergebnis: `bytes`. En NBT-liste med samlinger. En operatør har `uuid`, `name`, `level` og `bypass`, en spiller på hvitelisten `uuid` og `name`, en utestengelse `uuid` og `name` eller ellers `ip`, `created` og `source`, og `expires` og `reason` der den har dem. Tider er i millisekunder siden 1970.

## access_change

Endrer en av disse listene når kallet er over, og lagrer den. Ingen får beskjed, og ingen som er her, kobles fra: det gjør `player_kick`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 511 | 1.31 | global, server, live | `moderation` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_access_change(uint64_t ctx, uint32_t list, const uint8_t* entry_ptr, size_t entry_len, uint32_t add);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `list` | [`enum:AccessList`](types.md#accesslist) | Listen. |
| `entry` | `bytes` | En NBT-samling slik `access_read` gir en. `uuid`, eller `ip`, sier hvem det gjelder, og resten kan utelates. |
| `add` | `bool` | Om den skal legges til, over en som er der, eller tas av. |

Gibt bei Erfolg 0 zurück.

## server_settings

Innstillingene serveren kjører med nå, etter navnene i `server.properties`. En kommando eller administrasjonsgrensesnittet kan ha endret en siden serveren startet. Alle innstillingene vanilla kjenner er med, bortsett fra passord, nøkler og lignende.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 512 | 1.31 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. En NBT-samling: en byte for hver som er av eller på, en int for et tall og en streng for resten. `server-port` er 0 til serveren lytter.

## server_set_setting

Endrer en innstilling og det den gjør når kallet er over, og skriver den til `server.properties`, slik administrasjonsgrensesnittet gjør. `not_found` for en som ikke kan endres mens serveren kjører, og `bad_argument` for en verdi den ikke kan ha.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 513 | 1.31 | global, server, live | `console` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_set_setting(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Navnet i `server.properties`, for eksempel `max-players` eller `white-list`. |
| `value` | `bytes` | Verdien, slik `server_settings` gir den. |

Gibt bei Erfolg 0 zurück.

## server_data_version

Nummeret spillet gir formatet på de lagrede dataene sine, som øker med hver versjon: 5141 for 26.4.1.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 515 | 1.31 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_data_version(uint64_t ctx, int32_t* out);
```

Ergebnis: `i32`. Nummeret.

## server_data_packs

Datapakkene serveren har funnet, og hvilke av dem som er på, slik `/datapack list` har dem. Et NBT-compound med to lister. `packs` har et compound for hver pakke i rekkefølgen til ID-ene: `id`, `title` og `description` som tekstkomponenter, `shown`, teksten den kommandoen viser av den, `source` (`built_in`, `feature`, `world` eller `plugin`), `compatibility` (`compatible`, `too_old`, `too_new` eller `unknown`) og `features`, funksjonsflaggene den trenger. `enabled` har ID-ene til dem som er på, i rekkefølgen de lastes. Kjør `datapack` med `command_run_console` for å slå en på eller av.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 641 | 1.31 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_data_packs(uint64_t ctx, uint32_t refresh, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `refresh` | `bool` | Om den skal lete etter pakker på nytt først, som `/datapack list` gjør. Det går bare i server-scopet, ellers blir det `wrong_scope`. En pakke som er borte, er av etterpå, og ellers endres ingenting før neste omlasting. |

Ergebnis: `bytes`. Pakkene, et NBT-compound.

## server_time_zone

Navnet på tidssonen serverens maskin er i, slik tz-databasen har det, for eksempel `Europe/Oslo`. Det er for en plugin som viser et klokkeslett eller venter på et. Hvor langt sonen ligger foran UTC, endrer seg i løpet av året, så slå det opp for tidspunktet det gjelder. Navnet er `UTC` når maskinen ikke oppgir noe. Det leses når serveren starter, og registreres i inndataloggen, så `--replay` gir det samme.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 670 | 1.31 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_server_time_zone(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `str`. Navnet, for eksempel `Europe/Oslo`.
