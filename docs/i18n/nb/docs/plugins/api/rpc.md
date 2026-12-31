---
title: RPC for administrasjon
description: Legg til metoder i serverens administrasjons-API som andre programmer kan kalle.
---

# RPC for administrasjon

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Metoder en plugin legger til i administrasjonsserverens JSON-RPC-API, og som klientene kan kalle.

## rpc_register

Registrerer en metode i administrasjonsserverens JSON-RPC-API som `plugin:<id>/<name>`, der `<id>` er pluginens ID. Metoden mottar `rpc`-kall i global kontekst på servertråden og bruker klientbudsjettet som en spillerkommando. Kallene og forespørslene tas opp for `--replay`. `rpc.discover` viser ikke metoden. `calcite:plugins` viser metodene til hver plugin med beskrivelser. Metoden forsvinner når pluginen deaktiveres eller lastes ut. Ved ny innlasting under kjøring registrerer den nye versjonen egne metoder.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 157 | 1.0 | global, bare i innlastingsfasen | `management_rpc` | `management_rpc` | versjonsuavhengig |

```c
int32_t calcite_v1_rpc_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* description_ptr, size_t description_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Metodenavnet kan ha 1–64 tegn fra `a` til `z`, `0` til `9`, `_`, `-`, `.` og `/`. Det kan ikke starte eller slutte med `/`. Ugyldig navn gir `bad_argument`. Et navn pluginen allerede har registrert, gir `conflict`. |
| `description` | `str` | Beskrivelsen som vises i `calcite:plugins`. Mer enn 256 byte gir `bad_argument`. |

Resultat: [`handle:rpc_method`](README.md#handles). Metoden som `rpc`-kallene gjelder.
