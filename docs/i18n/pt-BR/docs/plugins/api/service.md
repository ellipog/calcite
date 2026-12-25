---
title: Serviços
description: Ofereça funções a outros plugins com um nome e uma versão e chame as que eles oferecem.
---

# Serviços

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Serviços tipados que um plugin exporta e outros chamam, sejam eles nativos ou WASM.

## service_export

Exporta um serviço para outros plugins. As chamadas chegam como chamadas `service`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 94 | 1.0 | global, somente durante o carregamento | `messaging` | `services` | independente da versão do protocolo |

```c
int32_t calcite_v1_service_export(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O nome do serviço. |
| `version` | `str` | A versão semântica do serviço, como `1.2.0`. |

Resultado: [`handle:service`](README.md#handles). O serviço.

## service_lookup

Busca o serviço de outro plugin por um requisito de versão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 95 | 1.0 | region, global, net, server, live | `messaging` | `services` | independente da versão do protocolo |

```c
int32_t calcite_v1_service_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `plugin` | `str` | O ID do plugin que exporta o serviço. |
| `name` | `str` | O nome do serviço. |
| `version` | `str` | Um requisito de versão, como `^1.2`. |

Resultado: [`handle:service`](README.md#handles). O serviço.

## service_call

Chama uma função do serviço de outro plugin no escopo do chamador. Os efeitos do serviço só persistem se a própria chamada do chamador tiver sucesso.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 96 | 1.0 | region, global, net, server, live | `messaging` | `services` | independente da versão do protocolo |

```c
int32_t calcite_v1_service_call(uint64_t ctx, uint64_t service, uint32_t function, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `service` | [`handle:service`](README.md#handles) | O serviço. |
| `function` | `u32` | O índice da função no serviço. |
| `input` | `bytes` | Os argumentos conforme definidos pelo serviço. |

Resultado: `bytes`. O resultado conforme definido pelo serviço.
