---
title: Servicios
description: Ofrece funciones a otros plugins con un nombre y una versión, y llama a las que ellos ofrecen.
---

# Servicios

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Servicios tipados que un plugin exporta y otros llaman, tanto nativos como WASM.

## service_export

Exporta un servicio para otros plugins. Las llamadas llegan como llamadas `service`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 94 | 1.0 | global, solo durante la carga | `messaging` | `services` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_service_export(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El nombre del servicio. |
| `version` | `str` | La versión semántica del servicio, por ejemplo `1.2.0`. |

Resultado: [`handle:service`](README.md#handles). El servicio.

## service_lookup

Busca el servicio de otro plugin según un requisito de versión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 95 | 1.0 | region, global, net, server, live | `messaging` | `services` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_service_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `plugin` | `str` | El ID del plugin que exporta el servicio. |
| `name` | `str` | El nombre del servicio. |
| `version` | `str` | Un requisito de versión, por ejemplo `^1.2`. |

Resultado: [`handle:service`](README.md#handles). El servicio.

## service_call

Llama a una función del servicio de otro plugin en el ámbito del llamante. Los efectos del servicio solo se conservan si la llamada del propio llamante termina bien.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 96 | 1.0 | region, global, net, server, live | `messaging` | `services` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_service_call(uint64_t ctx, uint64_t service, uint32_t function, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `service` | [`handle:service`](README.md#handles) | El servicio. |
| `function` | `u32` | El índice de la función dentro del servicio. |
| `input` | `bytes` | Los argumentos según los defina el servicio. |

Resultado: `bytes`. El resultado según lo defina el servicio.

## plugin_services

Lista los servicios de un plugin activo en orden de exportación. La consulta no obtiene ningún handle ni registra requisitos de versión. Al recargar, muestra los servicios anteriores hasta que la nueva versión toma el relevo. `bad_argument` si el ID no es válido, `not_found` si el plugin no está activo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 488 | 1.103 | region, global, net, server, live | `messaging` | `services` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_plugin_services(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `plugin` | `str` | El ID del plugin que exporta los servicios. |

Resultado: `str`. Un par `name version` por línea, sin metadatos de compilación. Ignora lo que una fila tenga después, ya que versiones posteriores pueden añadir más. Vacío si el plugin no exporta servicios.
