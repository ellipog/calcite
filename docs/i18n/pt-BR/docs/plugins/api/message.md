---
title: Mensagens
description: Envie dados entre as instâncias de um plugin e para outros plugins.
---

# Mensagens

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Mensagens entre instâncias do mesmo plugin e para outros plugins, entregues na barreira em ordem fixa (D16, D50).

## message_send

Envia uma mensagem para uma das instâncias do próprio plugin, entregue na barreira. O sucesso da chamada significa que a mensagem foi aceita, não que chegou: o alvo ainda pode sumir antes disso. A partir de uma chamada de rede, ela sai quando a chamada retorna com sucesso, então um handler de payload pode passar trabalho para a região onde está o seu jogador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 92 | 1.0 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_message_send(uint64_t ctx, uint32_t target, uint64_t key, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len, uint32_t flags);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `target` | [`enum:MessageTarget`](types.md#messagetarget) | O destino da mensagem. |
| `key` | `u64` | O identificador do destino, ou 0 para a instância global. |
| `channel` | `u32` | O canal que o `on_call` do destinatário recebe. |
| `payload` | `bytes` | A carga útil codificada pelo plugin. |
| `flags` | `u32` | Bits: 1 guarda a mensagem para um jogador offline até ele entrar; 2 a guarda para um chunk que não está carregado e carrega o chunk. |

Retorna 0 se a operação for bem-sucedida.

## message_send_plugin

Envia uma mensagem à instância global de outro plugin. A entrega ocorre na barreira.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 93 | 1.0 | region, global, server, live | `messaging` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_message_send_plugin(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `plugin` | `str` | O ID do plugin destinatário. |
| `channel` | `u32` | O canal. |
| `payload` | `bytes` | A carga útil. |

Retorna 0 se a operação for bem-sucedida.
