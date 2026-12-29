---
title: Konfigurasjon
description: Les innstillingene for tillegget, angi standardverdier og be om malminnstillinger for neste oppstart.
---

# Konfigurasjon

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Tilleggets `config.toml` og fire serverinnstillinger med en egen rettighet.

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

## ore_setting

Legger én innstilling i kø fra en kommando. Lykkes kommandoen uten feilsvar, lagres endringene samlet utenfor tikket. Serverloggen viser gamle og nye verdier eller skrivefeil. Gir `wrong_phase` utenfor en kommando eller i en `live`-kommando, `denied` når skriving er slått av eller inndata tas opp eller spilles av, `conflict` ved gjentatt nøkkel eller pågående skriving, `bad_argument` ved ugyldig nøkkel eller verdi og `not_found` ved ukjent blokk.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 450 | 1.66 | region, global, server, live | `ore_settings` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_ore_setting(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `key` | `str` | Bruk `hide-ores`, `hide-ores-raycast`, `hide-ores-decoys` eller `hide-ores-extra-blocks`. |
| `value` | `str` | `true` eller `false`. Bruk `false`, `veins` (`true`) eller `full` for falsk malm. For ekstra blokker oppgir du inntil 64 blokk-ID-er skilt med komma, eller en tom streng for å tømme listen. Høyst 4096 byte. |

Returnerer 0 når kallet lykkes.
