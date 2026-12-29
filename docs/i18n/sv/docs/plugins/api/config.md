---
title: Konfiguration
description: Läs inställningarna för insticksprogrammet, ange standardvärden och begär malminställningar för nästa start.
---

# Konfiguration

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Insticksprogrammets `config.toml` och fyra serverinställningar med en egen behörighet.

## config_read

Pluginens konfiguration som den är den här ticken. En omladdning börjar gälla vid barriären.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 88 | 1.0 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_config_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. TOML-texten i `plugins/<id>/config.toml`.

## config_write_default

Skriver pluginens fullständiga standardkonfiguration vid första körningen, eller lägger till nycklar som en äldre fil saknar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 89 | 1.0 | global, bara laddningsfasen | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_config_write_default(uint64_t ctx, const uint8_t* toml_ptr, size_t toml_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `toml` | `str` | Standardkonfigurationen, som TOML. |

Returnerar 0 vid framgång.

## ore_setting

Köar en inställning från en kommandohanterare. Lyckas kommandot utan felsvar sparas alla ändringar tillsammans utanför ticken. Serverloggen visar gamla och nya värden eller skrivfel. Ger `wrong_phase` utanför ett kommando eller i ett `live`-kommando, `denied` när skrivning är avstängd eller indata spelas in eller upp, `conflict` vid upprepad nyckel eller pågående skrivning, `bad_argument` för ogiltig nyckel eller ogiltigt värde och `not_found` för okänt block.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 450 | 1.66 | region, global, server, live | `ore_settings` | `core` | versionstålig |

```c
int32_t calcite_v1_ore_setting(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `key` | `str` | Använd `hide-ores`, `hide-ores-raycast`, `hide-ores-decoys` eller `hide-ores-extra-blocks`. |
| `value` | `str` | `true` eller `false`. För falsk malm används `false`, `veins` (`true`) eller `full`. För extra block anges högst 64 block-ID:n åtskilda med kommatecken eller en tom sträng för att rensa listan. Högst 4096 byte. |

Returnerar 0 vid framgång.
