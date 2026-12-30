---
title: Núcleo
description: Verifique a versão e os recursos da API de plugins, leia a entrada de uma chamada, retorne a saída e escreva no log do servidor.
---

# Núcleo

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Versão da ABI, recursos, capacidades, erros, logs e entrada e saída da invocação atual.

## abi_version

A versão da ABI do host. Um plugin compilado para uma versão secundária mais recente verifica os recursos antes de usar funções adicionadas desde então.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 0 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_abi_version(uint64_t ctx, uint32_t* out);
```

Resultado: `u32`. A versão como `major << 16 | minor`.

## has_feature

Se o host oferece um recurso (`host.has(feature)`).

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_has_feature(uint64_t ctx, uint32_t feature);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `feature` | `u32` | O bit do recurso. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## has_capability

Se uma capacidade foi concedida a este plugin.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 2 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_has_capability(uint64_t ctx, uint32_t capability);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `capability` | `u32` | O bit da capacidade. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## last_error

O motivo da falha da última chamada nesta invocação, em texto para logs e mensagens.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 3 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_last_error(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. A mensagem, vazia se nenhuma chamada falhou.

## log

Escreve uma linha no log do servidor com o nome do plugin.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 4 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_log(uint64_t ctx, uint32_t level, const uint8_t* message_ptr, size_t message_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `level` | [`enum:LogLevel`](types.md#loglevel) | O nível de gravidade da linha. |
| `message` | `str` | A linha do log. |

Retorna 0 se a operação for bem-sucedida.

## plugin_id

O ID do plugin, de seu `plugin.toml`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 5 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_plugin_id(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. O identificador.

## invocation_input

A entrada da chamada atual do host, conforme seu `CallKind`. O plugin busca a entrada, de modo que o host nunca escreve na memória do plugin sem solicitação.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 6 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_invocation_input(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. A entrada.

## invocation_output

Define a saída da chamada atual do host: o resultado de uma operação de provedor ou chamada de serviço, ou as sugestões de um comando.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 7 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_invocation_output(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `data` | `bytes` | A saída, que substitui qualquer valor anterior. |

Retorna 0 se a operação for bem-sucedida.

## scratch_read

Lê até `len` bytes de um buffer temporário a partir de `offset`, para recuperar resultados grandes em partes.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 8 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_scratch_read(uint64_t ctx, uint64_t buffer, uint64_t offset, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | O buffer. |
| `offset` | `u64` | O primeiro byte a ler. |
| `len` | `u32` | O número máximo de bytes a ler. |

Resultado: `bytes`. Até `len` bytes a partir de `offset`, ou vazio se `offset` estiver no fim ou além dele.

## scratch_free

Libera um buffer temporário antes do fim da invocação, que o liberaria de qualquer forma.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 9 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_scratch_free(uint64_t ctx, uint64_t buffer);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | O buffer. |

Retorna 0 se a operação for bem-sucedida.

## take_result

Retorna o resultado completo da última chamada desta invocação cujo retorno `str`, `bytes` ou de layout não coube no buffer e foi guardado pelo host. Não é preciso repetir a chamada. Retorna `not_found` se não houver resultado guardado. Os bytes pertencem à invocação: são limpos quando cabem no buffer, mantidos se ele for pequeno demais e descartados ao fim da invocação.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 135 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_take_result(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Os bytes do resultado guardado.

## plugin_limits

Quanta memória e pilha este plugin pode usar aqui, o que o operador pode mudar com `heap-mb`. Um plugin com o próprio gerenciador de memória, como um convertido de Java, pergunta ao carregar e avisa do seu jeito que elas acabaram, antes que o servidor o interrompa.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 300 | 1.20 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_plugin_limits(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: [`layout:PluginLimits`](types.md#pluginlimits). Os limites.

## console_send

Envia uma mensagem ao console: uma linha no log do servidor sem o nome do plugin na frente, como as do próprio servidor. Um console que mostra cores tem as da mensagem, e o arquivo de log só o texto, com as partes traduzíveis no idioma do servidor. Cada chamada escreve uma linha, com as quebras de linha que a mensagem tiver. Conta para o que uma chamada pode registrar, assim como `log`. O que responde a um comando vai com `command_reply`, que também chega ao RCON.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1651 | 1.900 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_console_send(uint64_t ctx, const uint8_t* message_ptr, size_t message_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `message` | `bytes` | A mensagem como componente de texto NBT. |

Retorna 0 se a operação for bem-sucedida.

## part_running

Diz qual parte do plugin roda daqui em diante nesta chamada, para um plugin feito de vários, como um pacote de plugins convertidos. Se a chamada falhar ou for parada por seu tempo, combustível ou memória, o log e o relatório dizem o nome da parte que rodava, e o da que mais usou o tempo da chamada, se for outra. Um nome vazio encerra isso, e cada chamada começa sem nenhum.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1653 | 1.900 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_part_running(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O nome da parte, com no máximo 256 bytes. Uma chamada pode nomear 256 partes. |

Retorna 0 se a operação for bem-sucedida.

## guards_logins

Diz que o plugin verifica quem pode jogar, como um que pede uma senha aos jogadores, ou que não verifica mais. Quando um plugin que disse isso para, por suas falhas ou por dizer isso ele mesmo, o log e os operadores são avisados de que os logins não são verificados, ou de qual outro plugin ainda verifica. Uma versão nova diz isso de novo ao carregar.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1655 | 1.900 | global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_guards_logins(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t on);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | Como as linhas o chamam, para um plugin formado por vários, com no máximo 256 bytes. Vazio para o ID do plugin. |
| `on` | `bool` | Se ele os verifica. |

Retorna 0 se a operação for bem-sucedida.

## late_mark

Permite que o plugin encerre as próprias chamadas lentas, como faz um convertido de Java com um erro que só aquela chamada vê. Quando uma chamada esgota o tempo dela, o servidor soma `step` ao número de 32 bits em `at` na memória do plugin, e repete isso de tempos em tempos enquanto a chamada continua. O código do plugin olha esse número e encerra o que está fazendo. Uma chamada que continua até os plugins não poderem mais segurar o tick ainda é interrompida de vez. Pedido uma vez, quando o plugin carrega. Para um plugin WebAssembly feito para o Paper com `hold_tick`. `unsupported` para qualquer outro.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1707 | 1.900 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_late_mark(uint64_t ctx, uint64_t at, uint32_t step);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `at` | `u64` | O endereço do número na memória do plugin. |
| `step` | `u32` | O que é somado a cada vez. |

Retorna 0 se a operação for bem-sucedida.
