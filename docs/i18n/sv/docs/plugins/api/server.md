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

Skickar ett systemmeddelande till varje inloggad spelare, eller varje spelare med en behörighet. Det sprids vid barriären, i samma tick.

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

Nästa värde från pluginens egen slumpström i den här regionen, den globala instansen eller det här chunksteget, deterministiskt seedad (D44).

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
| 292 | 1.20 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_online_mode(uint64_t ctx);
```

Returnerar 1 för ja och 0 för nej.

## server_max_players

Hur många spelare servern tar emot, `max-players`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 293 | 1.20 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_max_players(uint64_t ctx);
```

Returnerar antalet. Det högsta antalet spelare.

## server_level_name

Namnet på världens mapp, `level-name`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 294 | 1.20 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_level_name(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. Namnet, till exempel `world`.

## server_pause_hold

Anger om den här pluginen ska hindra paus när servern är tom. Använd `on_load`, ett globalt kommando eller en global uppgift. Annars returneras `wrong_phase`. Bara den sista begäran i ett lyckat anrop gäller. Ett okänt kommando eller ett kommando som rapporterar fel ändrar ingenting. Begäran tas bort när pluginen inaktiveras eller ersätts.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 483 | 1.96 | global, server, live | `pause_hold` | `core` | versionstålig |

```c
int32_t calcite_v1_server_pause_hold(uint64_t ctx, uint32_t on);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `on` | `bool` | `true` håller servern igång utan spelare. `false` återkallar bara den här pluginens begäran. |

Returnerar 0 vid framgång.

## server_paused

Visar det senaste beslutet om paus för en tom server. Avläsningen påverkar inte nedräkningen. En begäran gäller från nästa beslut. Värdet är oberoende av `/tick freeze`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 484 | 1.96 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_server_paused(uint64_t ctx);
```

Returnerar 1 för ja och 0 för nej.
