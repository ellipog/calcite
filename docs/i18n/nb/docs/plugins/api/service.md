---
title: Tjenester
description: Tilby funksjoner til andre plugins med et navn og en versjon, og kall funksjonene de tilbyr.
---

# Tjenester

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Typede tjenester som én plugin eksporterer og andre kaller, både native og WASM.

## service_export

Eksporterer en tjeneste til andre plugins. Den mottar kall som `service`-kall.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 94 | 1.0 | global, bare i innlastingsfasen | `messaging` | `services` | versjonsuavhengig |

```c
int32_t calcite_v1_service_export(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Tjenestens navn. |
| `version` | `str` | Semantisk versjon, for eksempel `1.2.0`. |

Resultat: [`handle:service`](README.md#handles). Tjenesten.

## service_lookup

Finner en annen plugins tjeneste ut fra et versjonskrav.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 95 | 1.0 | region, global, net, server, live | `messaging` | `services` | versjonsuavhengig |

```c
int32_t calcite_v1_service_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `plugin` | `str` | ID-en til pluginen som eksporterer tjenesten. |
| `name` | `str` | Tjenestens navn. |
| `version` | `str` | Et versjonskrav, for eksempel `^1.2`. |

Resultat: [`handle:service`](README.md#handles). Tjenesten.

## service_call

Kaller en funksjon i en annen plugins tjeneste i konteksten til den som kaller. Endringene fra tjenesten beholdes bare hvis det ytre kallet lykkes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 96 | 1.0 | region, global, net, server, live | `messaging` | `services` | versjonsuavhengig |

```c
int32_t calcite_v1_service_call(uint64_t ctx, uint64_t service, uint32_t function, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `service` | [`handle:service`](README.md#handles) | Tjenesten. |
| `function` | `u32` | Funksjonens indeks i tjenesten. |
| `input` | `bytes` | Argumentene slik tjenesten definerer dem. |

Resultat: `bytes`. Resultatet slik tjenesten definerer det.

## plugin_services

Viser tjenestene til en aktiv plugin i eksportrekkefølge. Lesingen henter ikke noe handle og registrerer ingen versjonskrav. Under ny innlasting vises de gamle tjenestene til den nye versjonen tar over. `bad_argument` ved ugyldig ID, `not_found` hvis pluginen ikke er aktiv.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 488 | 1.103 | region, global, net, server, live | `messaging` | `services` | versjonsuavhengig |

```c
int32_t calcite_v1_plugin_services(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `plugin` | `str` | ID-en til pluginen som eksporterer tjenestene. |

Resultat: `str`. Ett par `name version` per linje, uten byggmetadata. Hopp over det en rad har etter dem, for senere versjoner kan legge til mer. Tom hvis pluginen ikke eksporterer tjenester.
