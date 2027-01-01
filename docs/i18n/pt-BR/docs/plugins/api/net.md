---
title: Protocolo e conexões
description: Leia, altere e envie pacotes brutos, use canais de payload personalizados e decida quem pode entrar.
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

Envia a uma conexão um pacote montado pelo plugin. No escopo do servidor, ele sai na ordem com as mensagens, os títulos e os menus da mesma chamada; em uma região ou na instância global, no início do próximo tick.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 126 | 1.0 | region, global, net, server, live | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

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
| 130 | 1.0 | region, global, net, server, live | `modded_clients` | `modded_clients` | independente da versão do protocolo |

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
| 134 | 1.0 | net, global, server, live | `auth` | `providers` | independente da versão do protocolo |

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

Ativa ou desativa uma interceptação do plugin de pacotes para o cliente em uma conexão ou em todas. Para todas vale também para conexões futuras e limpa as configurações individuais. Começa ativa para todas. Durante o carregamento, só pode ser chamada para todas e define o estado inicial. Em chamada de rede, afeta pacotes enviados após o retorno; no escopo do servidor, o que é enviado depois dela na ordem da chamada; nos outros casos, a partir do próximo tick. Retorna `bad_handle` se a assinatura não for interceptação de saída do plugin ou se a chave não for um identificador de conexão, e `stale_handle` se a conexão já tiver acabado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 160 | 1.0 | global, region, net, server, live | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_packet_intercept_for(uint64_t ctx, uint64_t subscription, uint64_t connection, uint32_t on);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `subscription` | [`handle:subscription`](README.md#handles) | Uma interceptação de pacotes para o cliente retornada por `packet_intercept`. |
| `connection` | `u64` | O identificador da conexão, ou 0 para todas. |
| `on` | `bool` | Se os pacotes dessa conexão são interceptados. |

Retorna 0 se a operação for bem-sucedida.

## connection_translate

Reivindica a tradução exclusiva de quadros brutos para a conexão atual durante a chamada de pacote do handshake. Depois disso, todo quadro recebido em status, login, configuration e play vai para este plugin como chamada `frame` antes de ser decodificado, e todo quadro enviado pelo Calcite passa por `frame` após a codificação (incluindo pacotes apenas observáveis e de mudança de estado). Retorna `denied` em `PRIORITY_OBSERVE`, `wrong_phase` fora do handshake, `bad_argument` para protocolo não positivo ou flag desconhecida, `conflict` se outro plugin já reivindicou a conexão e `stale_handle` para outra conexão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 206 | 1.3 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_connection_translate(uint64_t ctx, uint64_t connection, int32_t client_protocol, uint32_t flags);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão atual. |
| `client_protocol` | `i32` | A versão de protocolo que o cliente fala (positiva). |
| `flags` | [`enum:TranslateFlag`](types.md#translateflag) | Máscara de bits de `TranslateFlag` (0 para tradução padrão). |

Retorna 0 se a operação for bem-sucedida.

## frame_replace

Substitui tanto o ID quanto o corpo do pacote na chamada `frame` atual. Substituições recebidas são decodificadas pelo Calcite com o novo ID; substituições enviadas vão direto para o cliente sem restrições de observação ou tabela de IDs do servidor. Retorna `wrong_phase` fora de uma chamada `frame` de entrada ou saída, `bad_argument` para ID acima de `0x7FFFFFFF` ou corpo acima de 2 MiB, e `budget_exceeded` acima de 8 MiB.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 207 | 1.3 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_frame_replace(uint64_t ctx, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `packet` | `u32` | O novo ID de pacote na rede. |
| `data` | `bytes` | O novo corpo do pacote, sem comprimento nem ID. |

Retorna 0 se a operação for bem-sucedida.

## frame_emit

Emite um quadro bruto de protocolo em uma conexão reivindicada por este plugin com `connection_translate`. Quadros `clientbound` vão direto ao cliente na ordem das chamadas com `connection_set_encryption` e `connection_set_compression`; quadros `serverbound` entram direto no tratador de pacotes do Calcite sem chamar `frame` novamente. Do escopo `global`, o quadro é aplicado na thread de rede. Retorna `denied` se o plugin não reivindicou a conexão ou em `PRIORITY_OBSERVE`, `wrong_phase` em `closed`, chamadas de provedor de autenticação ou `serverbound` em `accepted`, `bad_argument` para direção inválida, ID de pacote acima de `0x7FFFFFFF` ou corpo acima de 2 MiB, `stale_handle` se a conexão fechou e `budget_exceeded` acima de 8 MiB.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 208 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_frame_emit(uint64_t ctx, uint64_t connection, uint32_t direction, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão reivindicada. |
| `direction` | [`enum:Direction`](types.md#direction) | Se deve injetar para o servidor no Calcite ou enviar para o cliente. |
| `packet` | `u32` | O ID do pacote na rede. |
| `data` | `bytes` | O corpo do pacote, sem comprimento nem ID. |

Retorna 0 se a operação for bem-sucedida.

## connection_state_read

Lê o buffer privado de bytes por conexão deste plugin salvo em `connection`, ou retorna bytes vazios se nada foi gravado. O estado é isolado por plugin e liberado automaticamente ao fechar a conexão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 209 | 1.3 | net, region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_connection_state_read(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão. |

Resultado: `bytes`. Os bytes salvos, ou vazio se não definido.

## connection_state_write

Salva o buffer privado de bytes por conexão deste plugin em `connection` (até 256 KiB; vazio limpa). Fica visível imediatamente para leituras seguintes na mesma chamada e persiste entre chamadas até a desconexão. Retorna `wrong_phase` em `closed` ou chamadas de provedor de autenticação.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 210 | 1.3 | net, region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_connection_state_write(uint64_t ctx, uint64_t connection, const uint8_t* data_ptr, size_t data_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão. |
| `data` | `bytes` | Os bytes a salvar (até 256 KiB; vazio limpa). |

Retorna 0 se a operação for bem-sucedida.

## connection_protocol_set

Define a versão de protocolo do cliente registrada na conexão atual, usada por `connection_info` e na derivação de chaves X25519 no modo online. Retorna `denied` em `PRIORITY_OBSERVE` ou se outro plugin reivindicou a conexão com `connection_translate`, `bad_argument` para protocolo não positivo, `wrong_phase` em `closed`, `accepted`, chamadas de provedor de autenticação, após iniciar criptografia ou em configuration/play, e `stale_handle` para outra conexão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 211 | 1.3 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_connection_protocol_set(uint64_t ctx, uint64_t connection, int32_t protocol);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão atual. |
| `protocol` | `i32` | A versão de protocolo do cliente (positiva). |

Retorna 0 se a operação for bem-sucedida.

## connection_info

Retorna metadados de `connection` como um composto NBT binário sem nome com `handle` (Long), `protocol` (Int), `server_protocol` (Int), `server_version` (String), `state` (Int, `ProtocolState`), `online_mode` (Byte), `velocity_forwarding` (Byte), `compression_threshold` (Int, limite configurado no servidor, -1 se desativada), `encrypted` (Byte), `compressed` (Byte), `translated` (Byte), `host` (String, onde o cliente se conectou), `typed_host` (String, o que o jogador digitou, diferente de `host` quando um registro SRV o enviou a outro lugar; só clientes a partir da 26.4 informam isso e, nos demais casos, é `host`), `port` (Int), `peer_ip` (String), `peer_port` (Int) e, desde a 1.900, `transferred` (Byte), se outro servidor enviou o cliente para cá, `brand` (String), como o cliente se chama, ausente até ele dizer, `channels` (List de String), os canais de dados personalizados que o cliente anunciou, e `options` (Compound), as opções do próprio cliente: `locale` (String), `view_distance` (Int), `chat_visibility` (String: `full`, `system`, `hidden`), `chat_colors` (Byte), `skin_parts` (Int), `main_hand` (String: `left`, `right`), `text_filtering` (Byte), `server_listing` (Byte), `particles` (String: `all`, `decreased`, `minimal`) e, enquanto um plugin chama o jogador de outra forma, `display_name`, um componente de texto, e `display_end` (String), os códigos `§` com que ele termina. Quando um plugin os define, `header` e `footer`, componentes de texto, são o que fica acima e abaixo da lista do jogador, e `tab_count` (Int) quantas vezes isso foi definido.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 212 | 1.3 | net, region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_connection_info(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão. |

Resultado: `bytes`. Um composto NBT binário sem nome com os metadados da conexão e do servidor.

## connection_disconnect

Desconecta `connection` de forma limpa com `reason`, enviando o pacote de desconexão apropriado ao estado (`login_disconnect` em handshake login/transfer ou login, `disconnect` em configuration ou play, ou fecha em status ou antes do handshake). Retorna `denied` em `PRIORITY_OBSERVE` e `wrong_phase` em `closed`, chamadas de provedor de autenticação ou enquanto já traduz um pacote de desconexão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 213 | 1.3 | net, global, server, live | `raw_packets` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_connection_disconnect(uint64_t ctx, uint64_t connection, const uint8_t* reason_ptr, size_t reason_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão a desconectar. |
| `reason` | `bytes` | O motivo como componente de texto NBT, ou vazio para a mensagem padrão. |

Retorna 0 se a operação for bem-sucedida.

## connection_set_encryption

Ativa criptografia de transporte AES-128-CFB8 em uma conexão reivindicada com `connection_translate`, na ordem exata das chamadas com `frame_emit`. Passe 16 bytes para criptografia simétrica anterior a 26.4 (`in_key = in_iv = out_key = out_iv = secret`), ou 64 bytes (`in_key[16] || in_iv[16] || out_key[16] || out_iv[16]`) para criptografia com chaves separadas de 26.4+. Retorna `denied` se o plugin não reivindicou a conexão, `bad_argument` para outro tamanho e `wrong_phase` fora de login ou se já estiver ativa.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 214 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_connection_set_encryption(uint64_t ctx, uint64_t connection, const uint8_t* keys_ptr, size_t keys_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão reivindicada. |
| `keys` | `bytes` | 16 bytes (segredo simétrico) ou 64 bytes (`in_key`, `in_iv`, `out_key`, `out_iv`). |

Retorna 0 se a operação for bem-sucedida.

## connection_set_compression

Configura compressão zlib em uma conexão reivindicada com `connection_translate`, na ordem exata das chamadas com `frame_emit`. Passe um limite não negativo em bytes para ativar ou -1 para desativar. Retorna `denied` se o plugin não reivindicou a conexão e `bad_argument` para limite abaixo de -1.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 215 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_connection_set_compression(uint64_t ctx, uint64_t connection, int32_t threshold);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão reivindicada. |
| `threshold` | `i32` | Limite de compressão em bytes, ou -1 para desativar. |

Retorna 0 se a operação for bem-sucedida.

## connection_login_complete

Conclui o login de uma conexão reivindicada com `connection_translate` e `TRANSLATE_FLAG_OWN_LOGIN`. Executa as verificações normais de acesso do Calcite (`pre_auth`, banimentos, whitelist, limite de jogadores, evento `player_login` e login duplicado) sem enviar pacotes de login 26.4.1, entrando em configuration imediatamente (padrão) ou aguardando `login_acknowledged` em `ProtocolSwitching` quando `enter_configuration` for 0. Retorna `denied` se o plugin não reivindicou com `own_login` ou em `PRIORITY_OBSERVE`, `wrong_phase` fora de login, em `closed` ou se já iniciado, e `bad_argument` para composto de perfil inválido (mais de 1 MiB, nome de usuário inválido, mais de 16 propriedades, ou propriedade `name`/`value`/`signature` acima de 64/32767/1024 unidades UTF-16).

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 216 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_connection_login_complete(uint64_t ctx, uint64_t connection, const uint8_t* profile_ptr, size_t profile_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão reivindicada. |
| `profile` | `bytes` | Composto NBT binário sem nome com `name` (String, obrigatório), `uuid` opcional (String com/sem hífens ou IntArray de 4 elementos), `properties` opcional (lista de até 16 `{name, value, signature?}`) e `enter_configuration` opcional (Byte ou Int, padrão 1). |

Retorna 0 se a operação for bem-sucedida.

## registry_remap_fallback

Define um mapeamento de fallback muitos-para-um de saída para um registro na conexão atual, permitindo que vários IDs do servidor mapeiem para o mesmo ID do cliente (por exemplo, blocos novos para pedra). Substitui qualquer mapeamento bijetivo ou de fallback existente nesse registro. Para `block`, os pares são `(server_block_state_id, client_block_state_id)`; para os demais registros, `(server_id, client_id)`. Um mapeamento vazio limpa um fallback ativo sem afetar um `registry_remap` bijetivo. Retorna `denied` em `PRIORITY_OBSERVE`, `wrong_phase` em hooks de pacote fora do handshake, `closed`, `accepted` ou provedor de autenticação, `bad_argument` para registro desconhecido, comprimento não divisível por 8, ID de servidor duplicado ou ID de cliente fora do intervalo, e `stale_handle` para outra conexão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 217 | 1.3 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_registry_remap_fallback(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão atual. |
| `registry` | [`enum:Registry`](types.md#registry) | O registro. |
| `mapping` | `bytes` | Pares `u32` little-endian: ID do servidor (ou estado de bloco para `block`) e o ID de fallback do cliente. |

Retorna 0 se a operação for bem-sucedida.

## custom_payload_channel

Identifica o canal da carga útil personalizada atual. O destino numérico e os bytes da carga útil permanecem inalterados. Retorna `wrong_phase` fora de uma chamada de rede `message` para um canal deste plugin, inclusive durante uma tarefa de configuração.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 240 | 1.6 | net | `modded_clients` | `modded_clients` | independente da versão do protocolo |

```c
int32_t calcite_v1_custom_payload_channel(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. O ID completo do canal com o namespace.

## connection_server_steers

Define se o servidor move o que o jogador de `connection` conduz, para um cliente traduzido de antes de os clientes fazerem isso sozinhos. Enquanto ativo, o cavalo, camelo, porco, lavagante, náutilo, ghast feliz, barco ou jangada que ele conduz é movido pelas teclas do seu último `player_input`, pelo seu olhar e pelos seus saltos de montaria, como um cliente atual o teria movido. O movimento é enviado a ele como a todos que o veem, e o `move_vehicle` dele é ignorado nesse caso. Desativado até ser definido, e mantido até ser definido de novo ou a conexão fechar. Retorna `denied` em `PRIORITY_OBSERVE` ou se este plugin não reivindicou a conexão com `connection_translate`, `wrong_phase` fora de play e em chamadas `closed`, `accepted` e de provedor de autenticação, e `stale_handle` para outra conexão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 267 | 1.12 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_connection_server_steers(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão atual, reivindicada por este plugin. |
| `on` | `bool` | Se o servidor move o que ele conduz. |

Retorna 0 se a operação for bem-sucedida.

## connection_clicks_by_item

Define se uma pilha à qual um `container_click` em `connection` não dá componentes é comparada só pelo item e pela quantidade, para um cliente traduzido cujos componentes não podem ser descritos como os do servidor. O Calcite compara o que um clique diz que o cliente tem com o que o servidor tem, e envia o que difere. Enquanto ativo, `sem componentes` significa `não se sabe` em vez de `nenhum`, então uma pilha encantada ou com nome não é enviada de novo a cada clique. Uma pilha que recebe algum componente, definido ou removido, continua sendo comparada por completo. Nos dois casos os cliques movem as pilhas do próprio servidor, e um ID de estado antigo ainda faz com que tudo seja enviado. Desativado até ser definido, e mantido até ser definido de novo ou a conexão fechar. Retorna `denied` em `PRIORITY_OBSERVE` ou se este plugin não reivindicou a conexão com `connection_translate`, `wrong_phase` fora de play e em chamadas `closed`, `accepted` e de provedor de autenticação, e `stale_handle` para outra conexão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 268 | 1.13 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_connection_clicks_by_item(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão atual, reivindicada por este plugin. |
| `on` | `bool` | Se pilhas sem componentes são comparadas só pelo item e pela quantidade. |

Retorna 0 se a operação for bem-sucedida.

## connection_use_once

Define se um clique de um cliente traduzido usa uma coisa só. Um clique são até quatro usos, nesta ordem: a mão principal no bloco ou na entidade, a mão principal sozinha, a outra mão neles e a outra mão sozinha. Um cliente da versão do servidor para no primeiro que é aceito ou que falha em um bloco. Um mais antigo, que vê outro bloco ou item no lugar de um que não conhece, se engana e continua. Enquanto ativo, os usos seguintes de um clique que terminou não fazem nada: a sequência deles é confirmada, e o inventário e os blocos clicados são enviados de novo. Se um uso não faz nada, é a vez do próximo. Eles contam como o mesmo clique no mesmo tick ou no seguinte, sem nada no meio além de movimentos do braço, respostas a keep-alives e pings, confirmações de lotes de chunks e, antes de um `use_item`, um `move_player_pos_rot` para onde o jogador está, ou para qualquer lugar enquanto ele está montado em algo, com o `client_tick_end` dele. Depois de um uso em um bloco ou em uma entidade, eles contam por 10 ticks se não houve nem um movimento do braço no meio, já que um pacote perdido na linha é enviado de novo mais tarde. Isso vale só para um plugin compilado para a API 1.179 ou uma mais recente, seja o que for que o `plugin.toml` dele declare. Se você omitir um movimento do braço, envie um `client_tick_end` no lugar dele, pois é ele que diz que o próprio jogo do cliente aceitou o clique. Um uso cancelado por um plugin não conta como aceito. Desativado até ser definido, e mantido até ser definido de novo ou a conexão fechar. Retorna `denied` em `PRIORITY_OBSERVE` ou se este plugin não reivindicou a conexão com `connection_translate`, `wrong_phase` fora de play e em chamadas `closed`, `accepted` e de provedor de autenticação, e `stale_handle` para outra conexão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 269 | 1.14 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_connection_use_once(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão atual, reivindicada por este plugin. |
| `on` | `bool` | Se os usos depois de um que foi aceito são deixados de fora, até o clique terminar. |

Retorna 0 se a operação for bem-sucedida.

## connection_resend

Envia mais uma vez a um cliente traduzido os chunks e itens que ele já tem, para um que passa a vê-los de outra forma, por exemplo quando aceitou um pacote de recursos. Depois de uma chamada bem-sucedida, eles vão do mais próximo ao mais distante, no ritmo em que o cliente aceita chunks, no espaço que os que ainda faltam deixam. Os itens do inventário dele, e os do menu que estiver aberto, vão na hora. Cada chunk é um `level_chunk_with_light` com o que o chunk contém ao ser enviado, e chega ao plugin como um frame igual a qualquer outro. Enquanto isso o cliente mantém os chunks dele, então o que muda e se move neles é enviado como antes. Chunks a mais de 33 do jogador em qualquer um dos eixos não são enviados de novo. Uma chamada enquanto ainda faltam alguns recomeça do início. Retorna `denied` em `PRIORITY_OBSERVE` ou se este plugin não reivindicou a conexão com `connection_translate`, `wrong_phase` fora de play e em chamadas `closed`, `accepted` e de provedor de autenticação, e `stale_handle` para outra conexão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 274 | 1.16 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_connection_resend(uint64_t ctx, uint64_t connection);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão atual, reivindicada por este plugin. |

Retorna 0 se a operação for bem-sucedida.

## pack_registry_send

Envia a um cliente em configuração um registro de pacotes de dados do mod dele, que o cliente espera de qualquer servidor: um que um mod adiciona a `RegistryDataLoader.SYNCHRONIZED_REGISTRIES`. As entradas são os arquivos `.json` em `data/<namespace>/<folder>/` dos pacotes de dados ativados, e nas pastas abaixo dela. O ID de um arquivo é `<namespace>:<path>` sem `.json`. Vale o arquivo do último pacote com cada ID, e o cliente os recebe ordenados por ID, com o JSON como NBT. Os campos nulos ficam de fora. Um arquivo que não pode ser enviado é anotado no log e fica de fora: o que não é JSON, tem um nulo em uma lista ou passa de 1 MiB. Sem arquivos, o cliente recebe um registro vazio. É enviado quando a chamada termina, na ordem com os payloads personalizados dela, e uma vez por configuração, mesmo que seja chamada mais vezes. `bad_argument` para um nome ou uma pasta que não pode ser um, `wrong_phase` fora da configuração e `denied` para um registro que o próprio servidor envia.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 420 | 1.22 | net | `modded_clients` | `modded_clients` | independente da versão do protocolo |

```c
int32_t calcite_v1_pack_registry_send(uint64_t ctx, uint64_t connection, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* folder_ptr, size_t folder_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão. |
| `registry` | `str` | O nome do registro, como `mymod:gem_type`. |
| `folder` | `str` | A pasta em cada namespace, como `mymod/gem_type`. |

Retorna 0 se a operação for bem-sucedida.

## connection_resend_chunk

Envia mais uma vez a um cliente traduzido um único chunk que ele já tem, para um que fica melhor com o chunk do que com o que mudou nele. Um jogo até a 1.13.2, por exemplo, calcula sozinho a luz de cada bloco de um `section_blocks_update`, e fica parado com um piso grande muito acima do solo. Depois de uma chamada bem-sucedida, o chunk vai antes dos que `connection_resend` pôs na fila, no espaço que os que ainda faltam ao cliente deixam, assim que a luz tiver levado em conta o que mudou antes da chamada, quase sempre em poucos ticks. É um `level_chunk_with_light` com o que o chunk contém ao ser enviado, e chega ao plugin como um frame igual a qualquer outro. Enquanto isso o cliente mantém o chunk, então o que muda e se move nele é enviado como antes. Pedido de novo enquanto espera, um chunk vai no máximo duas vezes, a última com tudo o que veio antes da última chamada. Com 1.024 deles esperando, mais um faz com que todos os que o cliente tem sejam enviados, como `connection_resend` faz. Nada é enviado para um que o cliente não tem, nem para um a mais de 33 do jogador em qualquer um dos eixos. Retorna `bad_argument` para um chunk fora do mundo, `denied` em `PRIORITY_OBSERVE` ou se este plugin não reivindicou a conexão com `connection_translate`, `wrong_phase` fora de play e em chamadas `closed`, `accepted` e de provedor de autenticação, e `stale_handle` para outra conexão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 426 | 1.26 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_connection_resend_chunk(uint64_t ctx, uint64_t connection, int32_t chunk_x, int32_t chunk_z);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão atual, reivindicada por este plugin. |
| `chunk_x` | `i32` | A coordenada X do chunk, o X do bloco dividido por 16 e arredondado para baixo. |
| `chunk_z` | `i32` | A coordenada Z do chunk. |

Retorna 0 se a operação for bem-sucedida.

## connection_resend_light

Envia mais uma vez a um cliente traduzido a luz de algumas seções de um chunk que ele já tem, para um que vê outro bloco no lugar de um que não conhece. Um cliente calcula sozinho a luz em volta de um bloco que muda, a partir do bloco que lhe é mostrado, então uma lâmpada mostrada como um bloco sem luz continua apagada. Depois de uma chamada bem-sucedida, o cliente recebe um `light_update` com a luz do céu e a dos blocos dessas seções, assim que o motor de luz tiver levado em conta tudo o que mudou antes da chamada, quase sempre no tick seguinte. Ele chega ao plugin como um frame igual a qualquer outro. As chamadas para o mesmo chunk feitas até lá são enviadas como uma só, com todas as seções da mais baixa à mais alta que foram pedidas. O que for pedido enquanto a luz já trabalha na primeira vai como mais uma, depois dela. Nada é enviado para um chunk que o cliente não tem, nem para um a mais de 33 do jogador em qualquer um dos eixos. Com 1.024 chunks esperando pela luz, mais um faz com que todos os que o cliente tem sejam enviados, como `connection_resend` faz. Retorna `bad_argument` para um chunk fora do mundo ou se `highest_section` estiver abaixo de `lowest_section`, `denied` em `PRIORITY_OBSERVE` ou se este plugin não reivindicou a conexão com `connection_translate`, `wrong_phase` fora de play e em chamadas `closed`, `accepted` e de provedor de autenticação, e `stale_handle` para outra conexão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 434 | 1.38 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_connection_resend_light(uint64_t ctx, uint64_t connection, int32_t chunk_x, int32_t chunk_z, int32_t lowest_section, int32_t highest_section);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão atual, reivindicada por este plugin. |
| `chunk_x` | `i32` | A coordenada X do chunk, o X do bloco dividido por 16 e arredondado para baixo. |
| `chunk_z` | `i32` | A coordenada Z do chunk. |
| `lowest_section` | `i32` | A coordenada Y da seção mais baixa, o Y do bloco dividido por 16 e arredondado para baixo. A que fica logo abaixo do mundo também tem luz, e o que está mais abaixo é deixado de fora. |
| `highest_section` | `i32` | A coordenada Y da seção mais alta. A que fica logo acima do mundo também tem luz, e o que está mais acima é deixado de fora. |

Retorna 0 se a operação for bem-sucedida.

## net_payload_kind

Identifica a entrada da chamada atual de `config_task` ou `message`. Mantém o destino e os bytes de entrada. Retorna `wrong_phase` fora de chamadas dos canais ou das tarefas do próprio plugin.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 531 | 1.150 | net | `modded_clients` | `modded_clients` | independente da versão do protocolo |

```c
int32_t calcite_v1_net_payload_kind(uint64_t ctx, uint32_t* out);
```

Resultado: [`enum:NetPayloadKind`](types.md#netpayloadkind). O tipo de entrada desta chamada.

## frame_next

Passa ao próximo pacote que espera pelo tradutor na mesma chamada `frame`. O Calcite guarda os pacotes de jogo que envia a um cliente reivindicado com `batch_frames` e os entrega juntos, no máximo até o fim do tick, para que uma chamada possa responder a muitos deles. O que a chamada fez pelo pacote anterior continua sendo a resposta dele. A partir daí, `packet_read`, `packet_replace`, `packet_cancel`, `frame_replace` e `frame_emit` valem para o próximo, que volta a ter inteiro o limite de alterações de 8 MiB. Dá 0 quando não há mais nenhum para pegar nesta chamada: o que ainda espera vem em outra. O status é o tamanho do corpo do pacote. O `connection_frames` do SDK a chama sozinho. Retorna `wrong_phase` fora de uma chamada `frame` serverbound ou clientbound.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 613 | 1.181 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_frame_next(uint64_t ctx, uint64_t* out);
```

Resultado: `u64`. O alvo do pacote, empacotado como o de uma chamada `frame`, ou 0 se não houver nenhum.

## connection_loads_pack

Avisa que um cliente traduzido começa a carregar um pacote de recursos ou, com `on` desligado, que ele volta a responder. Serve para todo pacote que o Calcite não oferece ele mesmo, seja este plugin que o oferece ou outro com `packet_send`. Um jogo até a 1.12.2 fica parado enquanto carrega um pacote de recursos: não lê nada nem responde aos keep-alives, então um computador lento seria desconectado por isso. Depois de ligado, o cliente pode não responder nada por `resource-pack-load-seconds` de `calcite.properties`, 120 se o dono não mudou, contados a partir da chamada. Ligue quando o cliente disser que aceita o pacote e de novo quando disser que o baixou, que é quando um jogo antigo começa a carregá-lo. Ligar de novo não faz nada se nada foi lido do cliente desde a última vez. Desligue assim que o cliente voltar a responder, senão um que suma depois disso mantém o lugar até o tempo acabar. Isso encerra o tempo de todos os pacotes que ele carrega. Para um pacote que o Calcite oferece a um jogo até a 1.12.2, ele mesmo lê as respostas do cliente. Retorna `denied` em `PRIORITY_OBSERVE` ou se este plugin não reivindicou a conexão com `connection_translate`, `wrong_phase` fora da configuração e do jogo e nas chamadas `closed`, `accepted` e de provedores de autenticação, e `stale_handle` para outra conexão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 614 | 1.183 | net | `raw_packets` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_connection_loads_pack(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão atual, reivindicada por este plugin. |
| `on` | `bool` | Se o cliente começa a carregar um pacote ou volta a responder. |

Retorna 0 se a operação for bem-sucedida.

## channel_open

Abre um canal de dados personalizados em jogo, a qualquer momento, quando a chamada termina. Ao contrário de um de `channel_register`, qualquer número de plugins pode tê-lo aberto. Os clientes são avisados em `minecraft:register`, tanto os que estão no jogo quanto os que entrarem, e o que enviam por ele dispara `client_payload`. Um plugin desativado ou recarregado solta seus canais. `conflict` para um canal que um plugin registrou no carregamento, `minecraft:register`, `minecraft:unregister` e o do Velocity.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1504 | 1.900 | global, server, live | `modded_clients` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_channel_open(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `channel` | `str` | O ID do canal. |

Retorna 0 se a operação for bem-sucedida.

## channel_close

Solta um canal que o plugin abriu com `channel_open`. Os clientes são avisados quando nenhum plugin o tem aberto, a menos que algum o tenha aberto com `channel_open_quietly` e `at_join`. Também solta um canal de `channel_open_quietly`, e aí nenhum cliente é avisado. Um que ele não tenha aberto não muda nada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1505 | 1.900 | global, server, live | `modded_clients` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_channel_close(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `channel` | `str` | O ID do canal. |

Retorna 0 se a operação for bem-sucedida.

## player_send_payload

Envia a um jogador dados personalizados por um canal que o plugin abriu com `channel_open`, quando a chamada termina. São descartados se o cliente não anunciou o canal, como `connection_info` informa, ou se o plugin não o tiver aberto nesse momento.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1506 | 1.900 | region, global, server, live | `modded_clients` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_send_payload(uint64_t ctx, uint64_t player, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `channel` | `str` | O ID do canal. |
| `payload` | `bytes` | Os dados, até 1 MiB. |

Retorna 0 se a operação for bem-sucedida.

## connection_go_on

Solta uma conexão que este plugin segura desde `connection_configured` ou `login_profile`, quando o próximo tick começa. O cliente segue quando nenhum outro plugin o segura, e depois de `login_profile` o manipulador que o segurou recebe o evento de novo. Não faz nada com uma conexão que este plugin não segura.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1642 | 1.900 | region, global, net, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_connection_go_on(uint64_t ctx, uint64_t connection);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão. |

Retorna 0 se a operação for bem-sucedida.

## connection_act

Faz algo com uma conexão em configuração ou no jogo quando o próximo tick começa, na ordem das chamadas. `show_dialog` recebe `dialog`, o ID de um que o servidor tem ou um inteiro, e sem ele fecha o que estiver aberto. `store_cookie` recebe `key` e `value`, uma matriz de até 5120 bytes. `ask_cookie` recebe `key`, e a resposta chega como `cookie_answer`. `show_links` recebe `links`, cada um com um `type` de 0 a 9 ou um `name`, e uma `url`. `report_details` recebe `details`, até 32 textos pelos títulos, para os relatórios de falha do cliente. `transfer` recebe `host` e `port`, e não dispara `player_transfer`. `disconnect` recebe `reason`, um componente de texto, e não dispara `player_kick`. `payload` recebe `channel`, que o plugin abriu com `channel_open`, e `payload`, uma matriz de bytes, e é descartado se o cliente não anunciou o canal. `reset_chat` faz um cliente em configuração esquecer o chat assinado. `add_pack` recebe o `id` de um pacote de recursos, um UUID como quatro inteiros, a `url` e, se quiser, `hash`, `required` e `prompt`, e o que o cliente fizer com ele chega como `resource_pack_status`. `remove_pack` recebe um `id`, e sem ele remove todos os pacotes. `transfer` e `disconnect` precisam também de `player_admin`, e `payload` precisa de `modded_clients`. O que no fim não puder ser feito, como um diálogo que o servidor não tem, fica no log.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1643 | 1.900 | region, global, net, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_connection_act(uint64_t ctx, uint64_t connection, const uint8_t* act_ptr, size_t act_len, const uint8_t* with_ptr, size_t with_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão. |
| `act` | `str` | O que fazer. Outra palavra é `bad_argument`. |
| `with` | `bytes` | O que a ação recebe, um compound NBT. |

Retorna 0 se a operação for bem-sucedida.

## connection_mods

Retorna os mods que o cliente de `connection` diz ter, como uma lista NBT binária sem nome de compounds com `id` (String) e `properties` (Compound), cada uma uma String pelo ID. Clientes desde a 26.4 os enviam quando a configuração começa. A lista fica vazia para um cliente que não enviou nenhum, o que não significa que ele não tenha.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1644 | 1.900 | net, region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_connection_mods(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão. |

Resultado: `bytes`. Uma lista NBT binária sem nome de compounds.

## channel_open_quietly

Abre um canal como `channel_open`, mas os clientes só são avisados como no Paper. Ninguém é avisado quando ele abre ou fecha. Com `at_join`, cada cliente é avisado ao entrar: em um `minecraft:register` logo depois da marca na configuração e em outro logo depois do login em jogo. O Paper faz isso com os canais que seus plugins escutam. Sem ele, nenhum cliente é avisado, como em um canal pelo qual um plugin só envia. Uma chamada para um canal que o plugin já tem aberto, com qualquer uma das duas funções, muda como os clientes são avisados.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1663 | 1.900 | global, server, live | `modded_clients` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_channel_open_quietly(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t at_join);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `channel` | `str` | O ID do canal. |
| `at_join` | `bool` | Se os clientes são avisados dele ao entrar. |

Retorna 0 se a operação for bem-sucedida.
