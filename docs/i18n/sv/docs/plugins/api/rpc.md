---
title: RPC för hantering
description: Lägg till metoder i serverns administrations-API som andra program kan anropa.
---

# RPC för hantering

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Metoder som en plugin lägger till i hanteringsserverns JSON-RPC-API, som dess klienter anropar.

## rpc_register

Registrerar en metod i hanteringsserverns JSON-RPC-API som `plugin:<id>/<name>`, där `<id>` är den här pluginens id. Dess anrop kommer fram som `rpc`-anrop i det globala omfånget, på serverns tråd på budgeten för klienter, som en spelares kommando gör, och spelas in för `--replay` med förfrågningarna. `rpc.discover` listar den inte; `calcite:plugins` listar varje plugins metoder med deras beskrivningar. Metoden försvinner när pluginen inaktiveras eller laddas ur, och en omladdnings nya version registrerar sina egna.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 157 | 1.0 | global, bara laddningsfasen | `management_rpc` | `management_rpc` | versionstålig |

```c
int32_t calcite_v1_rpc_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* description_ptr, size_t description_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Metodens namn: 1 till 64 av `a` till `z`, `0` till `9`, `_`, `-`, `.` och `/`, som inte börjar eller slutar med `/`, annars `bad_argument`. Ett namn som den här pluginen redan registrerat ger `conflict`. |
| `description` | `str` | Vad den gör, som `calcite:plugins` listar den, högst 256 byte, annars `bad_argument`. |

Resultat: [`handle:rpc_method`](README.md#handles). Metoden, målet för dess `rpc`-anrop.
