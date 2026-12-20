---
title: Egendefinerte registre
description: Funksjonene i gruppen registry i calcite_v1.
---

# Egendefinerte registre

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Legge til egne registeroppføringer ved innlasting, før verdenen lastes. Eksisterende oppføringer kan ikke endres.

## registry_register

Legger til en registeroppføring før verdenen lastes. Registeret tillater bare nye oppføringer. De lagres med ID og navnerom, så verdenene beholder dem når plugins oppdateres.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 97 | 1.0 | global, bare i innlastingsfasen | `registries` | `custom_registries` | versjonsuavhengig |

```c
int32_t calcite_v1_registry_register(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | Registeret. |
| `name` | `str` | Oppføringens ID i pluginens navnerom. |
| `definition` | `bytes` | Oppføringen som en NBT-compound i formatet som er angitt i registerets datapack-format eller i referansedokumentasjonen. For en blokk eller entitet kan du sette `display` til en itemmodell-ID fra en resource pack pluginen leverer. En entitet trenger også en `template`. |

Resultat: [`handle:registry_entry`](README.md#handles). Oppføringen.

## block_states_register

Gir en egendefinert blokk egenskapene som bestemmer sammenhengende ID-er for blokktilstandene, med former, lys og lyder for hver tilstand.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 98 | 1.0 | global, bare i innlastingsfasen | `registries` | `custom_registries` | versjonsuavhengig |

```c
int32_t calcite_v1_block_states_register(uint64_t ctx, uint64_t block, const uint8_t* properties_ptr, size_t properties_len, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `block` | [`handle:registry_entry`](README.md#handles) | Den egendefinerte blokken. |
| `properties` | `bytes` | En NBT-compound med egenskaper og innstillinger for hver tilstand. |

Resultat: `u32`. Blokkens første tilstands-ID. Resten følger i rekkefølge etter et tallsystem med blandet grunntall.
