---
title: Dienste
description: Anderen Plugins Funktionen unter einem Namen und einer Version anbieten und deren Funktionen aufrufen.
---

# Dienste

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Typisierte Dienste, die ein Plugin exportiert und andere aufrufen, unabhängig davon, ob sie nativ oder als WASM laufen.

## service_export

Exportiert einen Dienst für andere Plugins. Aufrufe gehen als `service`-Aufrufe ein.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 94 | 1.0 | global, nur in der Ladephase | `messaging` | `services` | versionsunabhängig |

```c
int32_t calcite_v1_service_export(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Der Name des Dienstes. |
| `version` | `str` | Seine semantische Version, wie `1.2.0`. |

Ergebnis: [`handle:service`](README.md#handles). Der Dienst.

## service_lookup

Sucht einen Dienst eines anderen Plugins, der die Versionsanforderung erfüllt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 95 | 1.0 | region, global, net, server, live | `messaging` | `services` | versionsunabhängig |

```c
int32_t calcite_v1_service_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `plugin` | `str` | Die ID des exportierenden Plugins. |
| `name` | `str` | Der Name des Dienstes. |
| `version` | `str` | Eine Versionsanforderung, etwa `^1.2`. |

Ergebnis: [`handle:service`](README.md#handles). Der Dienst.

## service_call

Ruft im Gültigkeitsbereich des aufrufenden Plugins eine Dienstfunktion eines anderen Plugins auf. Änderungen des Dienstes werden nur übernommen, wenn auch der ursprüngliche Aufruf erfolgreich ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 96 | 1.0 | region, global, net, server, live | `messaging` | `services` | versionsunabhängig |

```c
int32_t calcite_v1_service_call(uint64_t ctx, uint64_t service, uint32_t function, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `service` | [`handle:service`](README.md#handles) | Der Dienst. |
| `function` | `u32` | Der Index der Funktion im Dienst. |
| `input` | `bytes` | Die Argumente, wie der Dienst sie definiert. |

Ergebnis: `bytes`. Das Ergebnis, wie es der Dienst definiert.

## plugin_services

Listet die Dienste eines aktiven Plugins in der Reihenfolge des Exports auf. Die Abfrage holt kein Handle und hinterlegt keine Versionsanforderung. Beim Neuladen zeigt sie die alten Dienste bis zur Übernahme durch die neue Version. `bad_argument` bei ungültiger ID, `not_found` bei inaktivem Plugin.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 488 | 1.103 | region, global, net, server, live | `messaging` | `services` | versionsunabhängig |

```c
int32_t calcite_v1_plugin_services(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `plugin` | `str` | Die ID des Plugins, das die Dienste anbietet. |

Ergebnis: `str`. Pro Zeile ein Paar `name version` ohne Build-Metadaten. Überspringe, was eine Zeile danach enthält, da spätere Versionen mehr ergänzen können. Leer, wenn das Plugin keine Dienste anbietet.
