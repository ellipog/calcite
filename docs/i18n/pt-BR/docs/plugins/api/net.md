---
title: Protocol and connections
description: The calcite_v1 functions in the net group.
---

# Protocol and connections

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Raw packets, the handshake, custom payload channels, configuration tasks, registry remapping and login decisions. Raw packet functions are protocol-pinned.

## packet_intercept

Intercepts a packet type a client sends or is sent. Its packets arrive as `packet` calls in a net context. Returns `unsupported` in login, and `denied` for the packets Calcite keeps to itself.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 122 | 1.0 | global, somente durante o carregamento | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_packet_intercept(uint64_t ctx, uint32_t state, uint32_t direction, uint32_t packet, uint32_t priority, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | The connection state. |
| `direction` | [`enum:Direction`](types.md#direction) | Which way it travels. |
| `packet` | `u32` | The packet's ID in this protocol version. |
| `priority` | [`enum:Priority`](types.md#priority) | When the handler runs. |

Resultado: [`handle:subscription`](README.md#handles). The subscription.

## packet_read

The intercepted packet's body, without its length and ID.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 123 | 1.0 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_packet_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. The body.

## packet_replace

Replaces the intercepted packet's body. For a packet the server sends, returns `denied` where its client answers by places in its lists, and `bad_argument` for a body over 1 MiB.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 124 | 1.0 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_packet_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `data` | `bytes` | The new body. |

Retorna 0 se a operação for bem-sucedida.

## packet_cancel

Drops the intercepted packet. Returns `denied` for the handshake, and for a packet the server sends whose content Calcite keeps for the connection or waits on the client to answer.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 125 | 1.0 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_packet_cancel(uint64_t ctx);
```

Retorna 0 se a operação for bem-sucedida.

## packet_send

Sends a packet the plugin built to a connection.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 126 | 1.0 | region, global, net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_packet_send(uint64_t ctx, uint64_t connection, uint32_t state, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | The connection. |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | The state it's for, which must be the connection's. |
| `packet` | `u32` | The packet's ID. |
| `data` | `bytes` | The body. |

Retorna 0 se a operação for bem-sucedida.

## handshake_read

The current connection's handshake, as the client sent it.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 127 | 1.0 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_handshake_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. The handshake packet's body.

## handshake_replace

Replaces the current connection's handshake before Calcite reads it, as a proxy's forwarding does.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 128 | 1.0 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_handshake_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `data` | `bytes` | The new body. |

Retorna 0 se a operação for bem-sucedida.

## channel_register

Registers a custom payload channel, announced in `minecraft:register`. Payloads on it arrive as invocation input.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 129 | 1.0 | global, somente durante o carregamento | `modded_clients` | `modded_clients` | independente da versão do protocolo |

```c
int32_t calcite_v1_channel_register(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t states);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `channel` | `str` | The channel's ID. |
| `states` | `u32` | The states it's open in, one bit per `ProtocolState` value. |

Retorna 0 se a operação for bem-sucedida.

## custom_payload_send

Sends a custom payload on a registered channel. In region and global calls, success means queued, not delivered. After a successful invocation the network drops the payload if the connection is stale, the protocol state changed to one the channel does not support, or the client has not announced the channel in play.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 130 | 1.0 | region, global, net | `modded_clients` | `modded_clients` | independente da versão do protocolo |

```c
int32_t calcite_v1_custom_payload_send(uint64_t ctx, uint64_t connection, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | The connection. |
| `channel` | `str` | The channel's ID. |
| `payload` | `bytes` | The payload. |

Retorna 0 se a operação for bem-sucedida.

## config_task_register

Registers a configuration task, which every connection runs before configuration finishes: mod detection, version gating or registry sync.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 131 | 1.0 | global, somente durante o carregamento | `modded_clients` | `modded_clients` | independente da versão do protocolo |

```c
int32_t calcite_v1_config_task_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | The task's name, in the plugin's namespace. |

Resultado: [`handle:config_task`](README.md#handles). The task.

## config_task_finish

Finishes a configuration task for a connection, letting configuration go on or disconnecting the client.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 132 | 1.0 | net | `modded_clients` | `modded_clients` | independente da versão do protocolo |

```c
int32_t calcite_v1_config_task_finish(uint64_t ctx, uint64_t connection, uint64_t task, uint32_t accept, const uint8_t* reason_ptr, size_t reason_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | The connection. |
| `task` | [`handle:config_task`](README.md#handles) | The task. |
| `accept` | `bool` | Let the client go on. |
| `reason` | `bytes` | Why it was refused, as an NBT text component, or empty. |

Retorna 0 se a operação for bem-sucedida.

## registry_remap

Remaps a registry's network IDs for one connection, for a client whose mods number entries differently.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 133 | 1.0 | net | `modded_clients` | `modded_clients` | independente da versão do protocolo |

```c
int32_t calcite_v1_registry_remap(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | The connection. |
| `registry` | [`enum:Registry`](types.md#registry) | The registry. |
| `mapping` | `bytes` | Little-endian `u32` pairs: the server's ID, then the client's. |

Retorna 0 se a operação for bem-sucedida.

## auth_complete

Decides a login as the claimed authentication provider.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 134 | 1.0 | net | `auth` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_auth_complete(uint64_t ctx, uint64_t connection, uint32_t accept, const uint8_t* profile_ptr, size_t profile_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | The connection logging in. |
| `accept` | `bool` | Let them in. |
| `profile` | `bytes` | An NBT compound: `uuid`, `name` and `properties`, or the refusal's text component under `reason`. |

Retorna 0 se a operação for bem-sucedida.

## packet_intercept_for

Turns one of the plugin's clientbound interceptions on or off for one connection, or for every connection, those that connect later too, which also clears what was set for single connections. A clientbound interception starts on for every connection. Called while loading, only for every connection, it sets how the interception starts. In a net call it applies to the packets sent after the call returns, and elsewhere from the start of the next tick. Returns `bad_handle` for a subscription that isn't one of the plugin's clientbound interceptions or a key that isn't a connection handle, and `stale_handle` for a connection that has gone.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 160 | 1.0 | global, region, net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_packet_intercept_for(uint64_t ctx, uint64_t subscription, uint64_t connection, uint32_t on);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `subscription` | [`handle:subscription`](README.md#handles) | A clientbound interception from `packet_intercept`. |
| `connection` | `u64` | The connection's handle, or 0 for every connection. |
| `on` | `bool` | Whether its packets are intercepted. |

Retorna 0 se a operação for bem-sucedida.
