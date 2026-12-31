---
title: Tarefas
description: Execute código mais tarde ou em intervalos, e cancele-o.
---

# Tarefas

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Tarefas agendadas e recorrentes que acompanham o dono entre regiões.

## task_schedule

Agenda uma tarefa após um atraso, para executar uma vez ou de forma recorrente. Os dados capturados acompanham a tarefa, que continua válida se o dono mudar de região. Um identificador regional é provisório até a barreira. Se as regiões disputarem as últimas vagas, a ordem é pelo menor ID regional e, depois, pela ordem de envio. O host registra cada identificador rejeitado, que se torna inválido.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 90 | 1.0 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_task_schedule(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | O tipo de entidade ou instância que a tarefa acompanha. |
| `key` | `u64` | O identificador do dono, ou 0 para a instância global. |
| `delay` | `u32` | Ticks de espera até a primeira execução. |
| `period` | `u32` | Ticks entre execuções, ou 0 para executar uma única vez. |
| `callback` | `u32` | O número do callback que o `on_call` do plugin recebe. |
| `captures` | `bytes` | Os dados de que a tarefa precisa ao rodar, codificados pelo plugin. |

Resultado: [`handle:task`](README.md#handles). A tarefa.

## task_cancel

Cancela uma tarefa.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 91 | 1.0 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_task_cancel(uint64_t ctx, uint64_t task);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | A tarefa. |

Retorna 0 se a operação for bem-sucedida.

## task_current

Retorna a tarefa que executa este callback. As demais chamadas retornam `not_found`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 453 | 1.72 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_task_current(uint64_t ctx, uint64_t* out);
```

Resultado: [`handle:task`](README.md#handles). A tarefa em execução.

## task_queued

Verifica se a tarefa deste plugin está na fila conforme esta chamada. Uma tarefa expirada ou de outro plugin retorna false.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 454 | 1.72 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_task_queued(uint64_t ctx, uint64_t task, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | A tarefa a verificar. |

Resultado: `bool`. Se há uma execução pendente.

## task_pending

Lista as tarefas visíveis deste plugin com as mudanças desta chamada. Só o callback recebe os dados capturados.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 455 | 1.72 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_task_pending(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: [`layouts:TaskInfo`](types.md#taskinfo). Um `TaskInfo` por tarefa pendente.

## task_cancel_all

Cancela as execuções pendentes visíveis deste plugin, seja quem for o dono, e também os timers de `@every`. O callback atual continua. Se a chamada falhar, os cancelamentos são descartados.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 456 | 1.72 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_task_cancel_all(uint64_t ctx, uint32_t* out);
```

Resultado: `u32`. Quantas tarefas foram canceladas.

## task_schedule_until_leave

Agenda uma tarefa única ou periódica para um jogador, uma entidade ou um chunk. O identificador regional é provisório até a barreira. Se o dono sair enquanto a tarefa estiver pendente, ela mantém o identificador e agenda uma única chamada global a `on_leave` para o próximo tick de tarefas. Valem as regras normais de orçamento e cancelamento. Um dono global resulta em `bad_argument`. Uma entidade provisória que nunca aparece é considerada ausente após 600 ticks. Se o chunk de uma tarefa única não estiver totalmente carregado na hora, ela fica pendente e roda mais tarde, enquanto `task_schedule` a descarta.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 556 | 1.159 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_task_schedule_until_leave(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, uint32_t on_leave, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | O tipo de entidade ou instância que a tarefa acompanha. |
| `key` | `u64` | O identificador do dono. Ao indicar a entidade de um jogador, a tarefa acompanha o jogador. |
| `delay` | `u32` | Ticks de espera até a primeira execução. |
| `period` | `u32` | Ticks entre execuções, ou 0 para executar uma única vez. |
| `callback` | `u32` | O número do callback que o `on_call` do plugin recebe. |
| `on_leave` | `u32` | O número do callback passado a `on_call` no escopo global com os dados capturados originalmente. O callback não tem acesso à região. |
| `captures` | `bytes` | Os dados de que a tarefa precisa ao rodar, codificados pelo plugin. |

Resultado: [`handle:task`](README.md#handles). A tarefa.
