---
title: Konfigurasjon
description: Les pluginens config.toml, og skriv en med standardverdier hvis den ikke finnes.
---

# Konfigurasjon

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Pluginens `config.toml`.

## config_read

Pluginens konfigurasjon i denne ticken. Ny innlasting trer i kraft ved barrieren.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 88 | 1.0 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_config_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. TOML-teksten i `plugins/<id>/config.toml`.

## config_write_default

Skriver hele standardkonfigurasjonen ved første oppstart eller legger til nøkler som mangler i en eldre fil.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 89 | 1.0 | global, bare i innlastingsfasen | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_config_write_default(uint64_t ctx, const uint8_t* toml_ptr, size_t toml_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `toml` | `str` | Standardkonfigurasjonen i TOML-format. |

Returnerer 0 når kallet lykkes.
