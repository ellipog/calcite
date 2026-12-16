---
title: Messages
description: The calcite_v1 functions in the message group.
---

# Messages

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Messages between a plugin's instances and to other plugins, delivered at the barrier in a fixed order (D16, D50).

## message_send

Sends a message to one of the plugin's own instances, delivered at the barrier.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 92 | 1.0 | region, global | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_message_send(uint64_t ctx, uint32_t target, uint64_t key, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len, uint32_t flags);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `target` | [`enum:MessageTarget`](types.md#messagetarget) | Where it goes. |
| `key` | `u64` | The target's handle, or 0 for the global instance. |
| `channel` | `u32` | The channel the receiver's `on_call` gets. |
| `payload` | `bytes` | The payload, encoded by the plugin. |
| `flags` | `u32` | Bits: 1 keep it for an offline player until they join, 2 load the target's chunk if it isn't loaded. |

Retorna 0 se a operação for bem-sucedida.

## message_send_plugin

Sends a message to another plugin's global instance, delivered at the barrier.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 93 | 1.0 | region, global | `messaging` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_message_send_plugin(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `plugin` | `str` | The receiving plugin's ID. |
| `channel` | `u32` | The channel. |
| `payload` | `bytes` | The payload. |

Retorna 0 se a operação for bem-sucedida.
