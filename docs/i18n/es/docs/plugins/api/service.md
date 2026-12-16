---
title: Services
description: The calcite_v1 functions in the service group.
---

# Services

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Typed services one plugin exports and others call, native or WASM alike.

## service_export

Exports a service for other plugins. Calls to it arrive as `service` calls.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 94 | 1.0 | global, solo durante la carga | `messaging` | `services` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_service_export(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | The service's name. |
| `version` | `str` | Its semantic version, such as `1.2.0`. |

Resultado: [`handle:service`](README.md#handles). The service.

## service_lookup

Finds another plugin's service by a version requirement.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 95 | 1.0 | region, global, net | `messaging` | `services` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_service_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `plugin` | `str` | The exporting plugin's ID. |
| `name` | `str` | The service's name. |
| `version` | `str` | A requirement, such as `^1.2`. |

Resultado: [`handle:service`](README.md#handles). The service.

## service_call

Calls a function of another plugin's service, in the caller's scope. What the service does stands only if the caller's own call succeeds.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 96 | 1.0 | region, global, net | `messaging` | `services` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_service_call(uint64_t ctx, uint64_t service, uint32_t function, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `service` | [`handle:service`](README.md#handles) | The service. |
| `function` | `u32` | The function's index in the service. |
| `input` | `bytes` | The arguments, as the service defines them. |

Resultado: `bytes`. The result, as the service defines it.
