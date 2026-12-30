---
title: Server, tid och slump
description: Läs speltiden och vilka spelare som är online, skicka ett meddelande till alla och få slumptal som blir likadana vid uppspelning.
---

# Server, tid och slump

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Speltid, tickens väggklocka, spelarkatalogen, utskick och pluginens egna deterministiska slumpströmmar (D44).

## server_tick

Tickar sedan världen skapades, vanillas speltid.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 10 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_tick(uint64_t ctx, int64_t* out);
```

Resultat: `i64`. Speltiden.

## server_now_millis

Väggklockan, läst en gång i början av den här ticken och inspelad i indataloggen, så att alla anropare i en tick ser samma tid och `--replay` återskapar den (D44).

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_now_millis(uint64_t ctx, int64_t* out);
```

Resultat: `i64`. Millisekunder sedan Unix-epoken.

## server_players

Spelarkatalogen från början av den här ticken, i en fast ordning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 12 | 1.0 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_players(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: [`layouts:PlayerInfo`](types.md#playerinfo). En post per inloggad spelare.

## server_broadcast

Skickar ett systemmeddelande till varje inloggad spelare, eller varje spelare med en behörighet. Det sprids vid barriären, i samma tick. Returnerar `denied` under `plugin_broadcast`, även i tjänster som en hanterare anropar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 13 | 1.0 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_broadcast(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, const uint8_t* permission_ptr, size_t permission_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `text` | `bytes` | Meddelandet, som en NBT-textkomponent. |
| `permission` | `str` | Behörighetsnoden som en spelare behöver, eller tom för alla. |

Returnerar 0 vid framgång.

## server_protocol

Protokollversionen som den här servern talar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 14 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_protocol(uint64_t ctx, uint32_t* out);
```

Resultat: `u32`. Protokollversionens nummer.

## server_game_version

Minecraft-versionen som den här servern kör, som `26.4`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 15 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_game_version(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. Versionsnamnet.

## random_u64

Nästa värde från pluginens egen slumpström i den här regionen, den globala instansen eller det här chunksteget, deterministiskt seedad (D44). För en plugin med `follows = "paper"` kommer det i stället från en hemlighet från systemet, som ingen kan räkna ut.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 16 | 1.0 | region, global, worldgen, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_random_u64(uint64_t ctx, uint64_t* out);
```

Resultat: `u64`. 64 slumpmässiga bitar.

## random_bytes

Byte från samma ström som `random_u64`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 17 | 1.0 | region, global, worldgen, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_random_bytes(uint64_t ctx, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `len` | `u32` | Hur många byte. |

Resultat: `bytes`. `len` slumpmässiga byte.

## server_worlds

Alla inlästa världar med bygghöjd, Overworld först. `world_name` ger en världs namn.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 278 | 1.20 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_worlds(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: [`layouts:WorldInfo`](types.md#worldinfo). En post per värld.

## server_online_mode

Om servern kontrollerar spelarnas konton hos Mojang, `online-mode`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 292 | 1.20 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_online_mode(uint64_t ctx);
```

Returnerar 1 för ja och 0 för nej.

## server_max_players

Hur många spelare servern tar emot, `max-players`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 293 | 1.20 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_max_players(uint64_t ctx);
```

Returnerar antalet. Det högsta antalet spelare.

## server_level_name

Namnet på världens mapp, `level-name`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 294 | 1.20 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_level_name(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. Namnet, till exempel `world`.

## server_plugins

Visar aktiva pluginer i den ordning de lästes in. En ny version syns först när den tar över. Om listan överstiger 1 MiB blir svaret `budget_exceeded`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 487 | 1.103 | region, global, net, server, live | `messaging` | `core` | versionstålig |

```c
int32_t calcite_v1_server_plugins(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. Ett par `id version` per rad utan byggmetadata. Hoppa över det en rad har efter dem, eftersom senare versioner kan lägga till mer. Tomt om inga pluginer är aktiva.

## server_ticking_worlds

Anger om anropet sker medan servern är mitt i en världs tick, oavsett vilken. En fryst tick räknas också. Nästlade anrop ser samma fas. Både `tick_start` och `tick_end` körs utanför den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 499 | 1.121 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_ticking_worlds(uint64_t ctx);
```

Returnerar 1 för ja och 0 för nej.

## server_pause_hold

Anger om den här pluginen ska hindra paus när servern är tom. Använd `on_load`, ett globalt kommando eller en global uppgift. Annars returneras `wrong_phase`, även i ett kommando från en `live`-plugin, som i stället kan schemalägga en global uppgift. Bara den sista begäran i ett lyckat anrop gäller. Ett okänt kommando eller ett kommando som rapporterar fel ändrar ingenting. Begäran tas bort när pluginen inaktiveras eller ersätts.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 500 | 1.123 | global, server, live | `pause_hold` | `core` | versionstålig |

```c
int32_t calcite_v1_server_pause_hold(uint64_t ctx, uint32_t ticks);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `ticks` | `u32` | Hur många servertick begäran gäller, eller ett värde från `PauseHold`. Ersätter det som är kvar av den här pluginens förra begäran och påverkar inte andras. |

Returnerar 0 vid framgång.

## server_paused

Visar det senaste beslutet om paus för en tom server. Avläsningen påverkar inte nedräkningen. En begäran gäller från nästa beslut. Värdet är oberoende av `/tick freeze`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 501 | 1.123 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_paused(uint64_t ctx);
```

Returnerar 1 för ja och 0 för nej.

## network_servers

Servrarna i nätverket som den här servern ingår i, den själv inräknad, i samma ordning som i `network.toml`. Tom för en server som inte ingår i ett nätverk.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 510 | 1.136 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_network_servers(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En namnlös NBT-lista med compounds, en för varje server: strängarna `id` och `name` samt byten `entry` och `here`, som är 1 för servern som nya spelare kommer till och för den här.

## plugin_description

Läser beskrivningen av en aktiv plugin och kontrollerar beroenden mot aktiva versioner. Vid omladdning visas den gamla beskrivningen tills ersättaren tar över. Ett ogiltigt ID ger `bad_argument`. En plugin som saknas eller är inaktiverad ger `not_found`. Beskrivningen tillåter upp till 128 beroenden och 512 versionsjämförelser. Granskad text och resultat har var sin gräns på 64 KiB. Om en gräns överskrids returneras `budget_exceeded`. `server_plugins` är fortfarande tillgänglig. En plugin kan ännu inte läsa sin egen nya beskrivning i `on_load`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 540 | 1.155 | region, global, net, server, live | `messaging` | `core` | versionstålig |

```c
int32_t calcite_v1_plugin_description(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `plugin` | `str` | Tilläggets exakta ID. |

Resultat: `bytes`. En namnlös NBT-sammansättning. Strängar `id`, `name`, `version`. Två long-värden `api_major`, `api_minor`. Valfri sträng `mc_version`. Flaggbyte `reloadable`. Lista över sammansättningar i ID-ordning `dependencies` (`id`, `soft`, `state`). `state` (ett av `absent`, `mismatch`, `matched`). Senare versioner kan lägga till fler tillstånd.

## server_build

Läs spelversionen, protokollet och API-versionen för servern som körs samt offentliga uppgifter som lades in när den byggdes. Lokala byggen kan sakna dessa uppgifter.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 541 | 1.155 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_build(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En namnlös NBT-sammansättning. Strängarna `channel` och `game_version`, int-värdet `protocol`, long-värdena `api_major` och `api_minor` och de valfria strängarna `tag`, `commit`, `commit_time` och `base_time`. `channel` är `release`, `nightly`, `maintenance`, `custom` eller `dev`, och senare versioner kan lägga till fler. `tag` är en utgåvetagg som `v1.1.0`, `commit` en fullständig commit-hash och tiderna är i UTC, till exempel `2026-12-25T03:27:28Z`.

## scoreboard_read

Världens resultattavla som den är nu, utan det som det här anropet har bett om att ändra: NBT-samlingen som spelet sparar den som, med `Objectives`, `PlayerScores`, `DisplaySlots` och `Teams`, var och en utelämnad när den är tom.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1508 | 1.900 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_scoreboard_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Resultattavlan.

## scoreboard_change

Ändrar världens resultattavla när anropet är över, i den givna ordningen, som `/scoreboard` och `/team` gör men utan ett ord till någon. En ändring som inte kan göras, som poäng i ett mål som inte finns, utelämnas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1509 | 1.900 | global, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_scoreboard_change(uint64_t ctx, const uint8_t* changes_ptr, size_t changes_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `changes` | `bytes` | En NBT-lista med samlingar som var och en har en `op`, i de former som guiden om spelare ger. |

Returnerar 0 vid framgång.

## access_read

En av listorna som säger vem som får gå med och vad de får göra, utan det som det här anropet har bett om att ändra.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1510 | 1.900 | region, global, net, server, live | `moderation` | `core` | versionstålig |

```c
int32_t calcite_v1_access_read(uint64_t ctx, uint32_t list, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `list` | [`enum:AccessList`](types.md#accesslist) | Listan. |

Resultat: `bytes`. En NBT-lista med samlingar. En operatör har `uuid`, `name`, `level` och `bypass`, en spelare på vitlistan `uuid` och `name`, en bannlysning `uuid` och `name` eller annars `ip`, `created` och `source`, och `expires` och `reason` där den har dem. Tider är i millisekunder sedan 1970.

## access_change

Ändrar en av de listorna när anropet är över och sparar den. Ingen får veta det, och ingen som är här kopplas från: det gör `player_kick`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1511 | 1.900 | global, server, live | `moderation` | `core` | versionstålig |

```c
int32_t calcite_v1_access_change(uint64_t ctx, uint32_t list, const uint8_t* entry_ptr, size_t entry_len, uint32_t add);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `list` | [`enum:AccessList`](types.md#accesslist) | Listan. |
| `entry` | `bytes` | En NBT-samling som `access_read` ger en. `uuid`, eller `ip`, säger vem det gäller, och resten kan utelämnas. |
| `add` | `bool` | Om den ska läggas till, över en som finns där, eller tas bort. |

Returnerar 0 vid framgång.

## server_settings

Inställningarna som servern kör med nu, efter namnen i `server.properties`. Ett kommando eller hanterings-API:t kan ha ändrat en sedan servern startade. Alla inställningar som vanilla känner till finns med, utom lösenord, nycklar och liknande.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1512 | 1.900 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En NBT-samling: en byte för varje som är av eller på, en int för ett tal och en sträng för resten. `server-port` är 0 tills servern lyssnar.

## server_set_setting

Ändrar en inställning och det den gör när anropet är över, och skriver den till `server.properties`, som hanterings-API:t gör. `not_found` för en som inte kan ändras medan servern körs, och `bad_argument` för ett värde den inte kan ha.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1513 | 1.900 | global, server, live | `console` | `core` | versionstålig |

```c
int32_t calcite_v1_server_set_setting(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Namnet i `server.properties`, till exempel `max-players` eller `white-list`. |
| `value` | `bytes` | Värdet, som `server_settings` ger det. |

Returnerar 0 vid framgång.

## server_data_version

Numret som spelet ger formatet på sina sparade data, som ökar med varje version: 5141 för 26.4.1.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1515 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_data_version(uint64_t ctx, int32_t* out);
```

Resultat: `i32`. Numret.

## server_data_packs

Datapaketen servern har hittat och vilka av dem som är på, så som `/datapack list` har dem. En NBT-compound med två listor. `packs` har en compound för varje paket i ID:nas ordning: `id`, `title` och `description` som textkomponenter, `shown`, texten som det kommandot visar av det, `source` (`built_in`, `feature`, `world` eller `plugin`), `compatibility` (`compatible`, `too_old`, `too_new` eller `unknown`) och `features`, funktionsflaggorna det behöver. `enabled` har ID:na för dem som är på, i den ordning de laddas. Kör `datapack` med `command_run_console` för att slå på eller av ett.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1641 | 1.900 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_data_packs(uint64_t ctx, uint32_t refresh, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `refresh` | `bool` | Om den ska leta efter paket igen först, som `/datapack list` gör. Det går bara i server-scopet, annars blir det `wrong_scope`. Ett paket som är borta är av efteråt, och inget annat ändras förrän nästa omladdning. |

Resultat: `bytes`. Paketen, en NBT-compound.

## server_time_zone

Namnet på tidszonen som serverns maskin är i, så som tz-databasen har det, till exempel `Europe/Oslo`. Det är för en plugin som visar ett klockslag eller väntar på ett. Hur långt före UTC zonen ligger ändras under året, så slå upp det för tidpunkten det gäller. Namnet är `UTC` när maskinen inte säger något. Det läses när servern startar och spelas in i indataloggen, så att `--replay` ger samma namn.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1670 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_time_zone(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. Namnet, till exempel `Europe/Oslo`.
