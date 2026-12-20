---
title: Protocolo e conexões
description: Funções de calcite_v1 do grupo de rede.
---

# Protocolo e conexões

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Pacotes brutos, handshake, canais de payload personalizado, tarefas de configuração, remapeamento de registros e decisões de login. As funções de pacotes brutos são vinculadas à versão do protocolo.

## packet_intercept

Intercepta um tipo de pacote enviado ou recebido pelo cliente. Os pacotes chegam como chamadas `packet` em contexto de rede. Retorna `unsupported` no login e `denied` para pacotes reservados pelo Calcite.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 122 | 1.0 | global, somente durante o carregamento | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_packet_intercept(uint64_t ctx, uint32_t state, uint32_t direction, uint32_t packet, uint32_t priority, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | O estado da conexão. |
| `direction` | [`enum:Direction`](types.md#direction) | A direção em que trafega. |
| `packet` | `u32` | O ID do pacote nesta versão do protocolo. |
| `priority` | [`enum:Priority`](types.md#priority) | Quando o manipulador é executado. |

Resultado: [`handle:subscription`](README.md#handles). A assinatura.

## packet_read

O corpo do pacote interceptado, sem comprimento nem ID.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 123 | 1.0 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_packet_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. O corpo.

## packet_replace

Substitui o corpo do pacote interceptado. Para um pacote do servidor, retorna `denied` quando o cliente responde por posições nas listas do servidor e `bad_argument` para um corpo acima de 1 MiB.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 124 | 1.0 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_packet_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `data` | `bytes` | O novo corpo. |

Retorna 0 se a operação for bem-sucedida.

## packet_cancel

Descarta o pacote interceptado. Retorna `denied` para o handshake e para pacotes enviados pelo servidor cujo conteúdo o Calcite guarda para a conexão ou para os quais espera resposta do cliente.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 125 | 1.0 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_packet_cancel(uint64_t ctx);
```

Retorna 0 se a operação for bem-sucedida.

## packet_send

Envia a uma conexão um pacote montado pelo plugin.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 126 | 1.0 | region, global, net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_packet_send(uint64_t ctx, uint64_t connection, uint32_t state, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão. |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | O estado a que o pacote se destina, que deve ser o da conexão. |
| `packet` | `u32` | O ID do pacote. |
| `data` | `bytes` | O corpo. |

Retorna 0 se a operação for bem-sucedida.

## handshake_read

O handshake da conexão atual exatamente como o cliente enviou.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 127 | 1.0 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_handshake_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. O corpo do pacote de handshake.

## handshake_replace

Substitui o handshake da conexão atual antes que o Calcite o leia, como no encaminhamento de um proxy.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 128 | 1.0 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_handshake_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `data` | `bytes` | O novo corpo. |

Retorna 0 se a operação for bem-sucedida.

## channel_register

Registra um canal de payload personalizado, anunciado em `minecraft:register`. Os payloads chegam como entrada da invocação.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 129 | 1.0 | global, somente durante o carregamento | `modded_clients` | `modded_clients` | independente da versão do protocolo |

```c
int32_t calcite_v1_channel_register(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t states);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `channel` | `str` | O ID do canal. |
| `states` | `u32` | Os estados em que fica aberto, um bit por valor de `ProtocolState`. |

Retorna 0 se a operação for bem-sucedida.

## custom_payload_send

Envia um payload personalizado por um canal registrado. Em chamadas regionais e globais, sucesso significa enfileirado, não entregue. Após uma invocação bem-sucedida, a rede descarta o payload se a conexão estiver obsoleta, o estado do protocolo passar a um que o canal não suporta ou o cliente não tiver anunciado o canal no estado de jogo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 130 | 1.0 | region, global, net | `modded_clients` | `modded_clients` | independente da versão do protocolo |

```c
int32_t calcite_v1_custom_payload_send(uint64_t ctx, uint64_t connection, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão. |
| `channel` | `str` | O ID do canal. |
| `payload` | `bytes` | O payload. |

Retorna 0 se a operação for bem-sucedida.

## config_task_register

Registra uma tarefa que cada conexão executa antes de terminar a configuração, para detectar mods, limitar versões ou sincronizar registros.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 131 | 1.0 | global, somente durante o carregamento | `modded_clients` | `modded_clients` | independente da versão do protocolo |

```c
int32_t calcite_v1_config_task_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O nome da tarefa no namespace do plugin. |

Resultado: [`handle:config_task`](README.md#handles). A tarefa.

## config_task_finish

Conclui uma tarefa de configuração da conexão, permitindo que a configuração prossiga ou desconectando o cliente.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 132 | 1.0 | net | `modded_clients` | `modded_clients` | independente da versão do protocolo |

```c
int32_t calcite_v1_config_task_finish(uint64_t ctx, uint64_t connection, uint64_t task, uint32_t accept, const uint8_t* reason_ptr, size_t reason_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão. |
| `task` | [`handle:config_task`](README.md#handles) | A tarefa. |
| `accept` | `bool` | Se permite que o cliente prossiga. |
| `reason` | `bytes` | O motivo da recusa como componente de texto NBT, ou um valor vazio. |

Retorna 0 se a operação for bem-sucedida.

## registry_remap

Remapeia os IDs de rede de um registro para uma conexão, quando os mods do cliente numeram as entradas de outra forma.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 133 | 1.0 | net | `modded_clients` | `modded_clients` | independente da versão do protocolo |

```c
int32_t calcite_v1_registry_remap(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão. |
| `registry` | [`enum:Registry`](types.md#registry) | O registro. |
| `mapping` | `bytes` | Pares `u32` little-endian: primeiro o ID do servidor, depois o do cliente. |

Retorna 0 se a operação for bem-sucedida.

## auth_complete

Decide um login tratado por um provedor de autenticação. Na chamada ao provedor, use o identificador da conexão. Em um callback global posterior, use o token de login da chamada ao provedor. A decisão só vale se o callback tiver sucesso.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 134 | 1.0 | net, global | `auth` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_auth_complete(uint64_t ctx, uint64_t connection, uint32_t accept, const uint8_t* profile_ptr, size_t profile_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão atual no escopo net ou o token de login adiado no escopo global. |
| `accept` | `bool` | Se permite a entrada. |
| `profile` | `bytes` | Composto NBT sem nome: `uuid` (array de quatro inteiros), `name` (string) e `properties` (lista de compostos com as strings `name`, `value` e `signature` opcional), ou o componente de texto da recusa em `reason`. |

Retorna 0 se a operação for bem-sucedida.

## packet_intercept_for

Ativa ou desativa uma interceptação do plugin de pacotes para o cliente em uma conexão ou em todas. Para todas vale também para conexões futuras e limpa as configurações individuais. Começa ativa para todas. Durante o carregamento, só pode ser chamada para todas e define o estado inicial. Em chamada de rede, afeta pacotes enviados após o retorno; nos outros casos, a partir do próximo tick. Retorna `bad_handle` se a assinatura não for interceptação de saída do plugin ou se a chave não for um identificador de conexão, e `stale_handle` se a conexão já tiver acabado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 160 | 1.0 | global, region, net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_packet_intercept_for(uint64_t ctx, uint64_t subscription, uint64_t connection, uint32_t on);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `subscription` | [`handle:subscription`](README.md#handles) | Uma interceptação de pacotes para o cliente retornada por `packet_intercept`. |
| `connection` | `u64` | O identificador da conexão, ou 0 para todas. |
| `on` | `bool` | Se os pacotes dessa conexão são interceptados. |

Retorna 0 se a operação for bem-sucedida.
