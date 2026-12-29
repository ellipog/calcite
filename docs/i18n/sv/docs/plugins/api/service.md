---
title: Tjänster
description: Erbjud funktioner till andra plugins med ett namn och en version, och anropa dem som andra erbjuder.
---

# Tjänster

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Typade tjänster som en plugin exporterar och andra anropar, native eller WASM.

## service_export

Exporterar en tjänst för andra pluginer. Anrop till den kommer fram som `service`-anrop.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 94 | 1.0 | global, bara laddningsfasen | `messaging` | `services` | versionstålig |

```c
int32_t calcite_v1_service_export(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Tjänstens namn. |
| `version` | `str` | Dess semantiska version, som `1.2.0`. |

Resultat: [`handle:service`](README.md#handles). Tjänsten.

## service_lookup

Hittar en annan plugins tjänst utifrån ett versionskrav.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 95 | 1.0 | region, global, net, server, live | `messaging` | `services` | versionstålig |

```c
int32_t calcite_v1_service_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `plugin` | `str` | Den exporterande pluginens id. |
| `name` | `str` | Tjänstens namn. |
| `version` | `str` | Ett krav, som `^1.2`. |

Resultat: [`handle:service`](README.md#handles). Tjänsten.

## service_call

Anropar en funktion i en annan plugins tjänst, i anroparens omfång. Det tjänsten gör står sig bara om anroparens eget anrop lyckas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 96 | 1.0 | region, global, net, server, live | `messaging` | `services` | versionstålig |

```c
int32_t calcite_v1_service_call(uint64_t ctx, uint64_t service, uint32_t function, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `service` | [`handle:service`](README.md#handles) | Tjänsten. |
| `function` | `u32` | Funktionens index i tjänsten. |
| `input` | `bytes` | Argumenten, som tjänsten definierar dem. |

Resultat: `bytes`. Resultatet, som tjänsten definierar det.

## plugin_services

Visar en aktiv plugins tjänster i exportordning. Läsningen hämtar inget handtag och registrerar inga versionskrav. Vid omladdning visas de gamla tjänsterna tills den nya versionen tar över. `bad_argument` vid ogiltigt ID, `not_found` om pluginen inte är aktiv.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 488 | 1.103 | region, global, net, server, live | `messaging` | `services` | versionstålig |

```c
int32_t calcite_v1_plugin_services(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `plugin` | `str` | ID för pluginen som exporterar tjänsterna. |

Resultat: `str`. Ett par `name version` per rad, utan byggmetadata. Hoppa över det en rad har efter dem, eftersom senare versioner kan lägga till mer. Tomt om pluginen inte exporterar några tjänster.
