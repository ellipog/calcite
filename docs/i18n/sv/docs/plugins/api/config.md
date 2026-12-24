---
title: Konfiguration
description: Läs pluginens config.toml och skriv en med standardvärden om den inte finns.
---

# Konfiguration

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Pluginens `config.toml`.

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
