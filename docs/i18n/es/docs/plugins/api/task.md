---
title: Tareas
description: Ejecuta código más tarde o de forma periódica, y cancélalo.
---

# Tareas

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Tareas diferidas y recurrentes que siguen a su propietario entre regiones.

## task_schedule

Programa una tarea con un retraso, para una sola ejecución o para repetirla. Los datos capturados viajan con la tarea, así que esta sigue activa si su propietario cambia de región. Un identificador regional es provisional hasta la barrera. Si varias regiones compiten por las últimas plazas, se asignan primero por ID de región ascendente y luego por orden de envío. El anfitrión registra cada identificador rechazado, que queda obsoleto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 90 | 1.0 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_task_schedule(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | El tipo de objeto al que sigue la tarea. |
| `key` | `u64` | El identificador del propietario, o 0 para la instancia global. |
| `delay` | `u32` | Ticks de espera hasta la primera ejecución. |
| `period` | `u32` | Ticks entre ejecuciones, o 0 para ejecutar una sola vez. |
| `callback` | `u32` | El número de callback que recibe el `on_call` del plugin. |
| `captures` | `bytes` | Los datos que necesita la tarea al ejecutarse, codificados por el plugin. |

Resultado: [`handle:task`](README.md#handles). La tarea.

## task_cancel

Cancela una tarea.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 91 | 1.0 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_task_cancel(uint64_t ctx, uint64_t task);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | La tarea. |

Devuelve 0 si la operación se completa correctamente.

## task_current

Devuelve la tarea de esta función de retorno. Las demás llamadas dan `not_found`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 453 | 1.72 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_task_current(uint64_t ctx, uint64_t* out);
```

Resultado: [`handle:task`](README.md#handles). La tarea en ejecución.

## task_queued

Comprueba si la tarea de este plugin está en cola para esta llamada. Una tarea caducada o ajena da false.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 454 | 1.72 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_task_queued(uint64_t ctx, uint64_t task, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | La tarea que se comprueba. |

Resultado: `bool`. Si queda una ejecución pendiente.

## task_pending

Enumera las tareas visibles de este plugin con los cambios de esta llamada. Solo la función de retorno recibe los datos capturados.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 455 | 1.72 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_task_pending(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: [`layouts:TaskInfo`](types.md#taskinfo). Un `TaskInfo` por tarea pendiente.

## task_cancel_all

Cancela las ejecuciones pendientes visibles de este plugin, sigan a quien sigan, y también los temporizadores de `@every`. La función en curso continúa. Si falla la llamada, se descartan las cancelaciones.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 456 | 1.72 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_task_cancel_all(uint64_t ctx, uint32_t* out);
```

Resultado: `u32`. Cuántas tareas se cancelaron.

## task_schedule_until_leave

Programa una tarea de una sola ejecución o periódica para un jugador, una entidad o un chunk. El identificador regional es provisional hasta la barrera. Si el propietario se va mientras la tarea está pendiente, esta conserva su identificador y programa una única llamada global a `on_leave` para el siguiente tick de tareas. Se aplican las reglas habituales de presupuesto y cancelación. Un propietario global da `bad_argument`. Una entidad provisional que no llega a aparecer se da por desaparecida al cabo de 600 ticks. Si el chunk de una tarea de una sola ejecución no está cargado del todo cuando le toca, la tarea queda pendiente y se ejecuta más tarde, mientras que `task_schedule` la descarta.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 556 | 1.159 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_task_schedule_until_leave(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, uint32_t on_leave, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | El tipo de objeto al que sigue la tarea. |
| `key` | `u64` | El identificador del propietario. Si se indica la entidad de un jugador, la tarea sigue al jugador. |
| `delay` | `u32` | Ticks de espera hasta la primera ejecución. |
| `period` | `u32` | Ticks entre ejecuciones, o 0 para ejecutar una sola vez. |
| `callback` | `u32` | El número de callback que recibe el `on_call` del plugin. |
| `on_leave` | `u32` | El número de callback que recibe `on_call` en el ámbito global junto con los datos capturados originalmente. El callback no tiene acceso a la región. |
| `captures` | `bytes` | Los datos que necesita la tarea al ejecutarse, codificados por el plugin. |

Resultado: [`handle:task`](README.md#handles). La tarea.
