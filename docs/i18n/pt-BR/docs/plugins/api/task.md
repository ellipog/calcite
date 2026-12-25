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
