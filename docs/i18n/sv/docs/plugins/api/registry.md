---
title: Egna register
description: Funktionerna i calcite_v1 i gruppen registry.
---

# Egna register

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Egna registerposter som bara kan läggas till, registrerade vid inläsningen, innan världen läses in.

## registry_register

Lägger till en post i ett register innan världen läses in. Poster kan bara läggas till och sparas efter id med namnrymd, så världar behåller dem genom uppdateringar av pluginen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 97 | 1.0 | global, bara inläsningsfasen | `registries` | `custom_registries` | versionstålig |

```c
int32_t calcite_v1_registry_register(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | Registret. |
| `name` | `str` | Postens id, i pluginens namnrymd. |
| `definition` | `bytes` | Posten, som en NBT-compound i den form som registrets datapaketformat eller referensdokumentationen anger. Ett block eller en entitet kan sätta `display` till ett id för en föremålsmodell från pluginens serverade resurspaket; en entitet behöver också en `template`. |

Resultat: [`handle:registry_entry`](README.md#handles). Posten.

## block_states_register

Ger ett eget block dess egenskaper, som skapar dess sammanhängande blocktillstånds-id:n, med varje tillstånds former, ljus och ljud.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 98 | 1.0 | global, bara inläsningsfasen | `registries` | `custom_registries` | versionstålig |

```c
int32_t calcite_v1_block_states_register(uint64_t ctx, uint64_t block, const uint8_t* properties_ptr, size_t properties_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `block` | [`handle:registry_entry`](README.md#handles) | Det egna blocket. |
| `properties` | `bytes` | En NBT-compound med egenskaper och inställningar per tillstånd. |

Resultat: `u32`. Blockets första tillstånds-id. Resten följer i mixed-radix-ordning.
