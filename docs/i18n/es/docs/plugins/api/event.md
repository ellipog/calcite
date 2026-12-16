---
title: Events
description: The calcite_v1 functions in the event group.
---

# Events

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Subscribing to events, changing and cancelling the current one, and plugin-defined events.

## event_subscribe

Subscribes the plugin to an event. The host dispatches only events some plugin subscribed to, so an unused event costs nothing.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 74 | 1.0 | global, solo durante la carga | `events` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_subscribe(uint64_t ctx, uint32_t event, uint32_t priority, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `event` | `event` | The event's ID. |
| `priority` | [`enum:Priority`](types.md#priority) | When the handler runs. |

Resultado: [`handle:subscription`](README.md#handles). The subscription.

## event_cancel

Cancels or uncancels the current event. A cancelled event stays cancelled unless a later handler uncancels it. Returns `denied` in an `observe` handler, or where this event can't be cancelled, such as a `block_break` that can't be. What a handler does is committed when it returns, whether or not the event ends up cancelled.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 75 | 1.0 | region, global, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_cancel(uint64_t ctx, uint32_t cancelled);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `cancelled` | `bool` | Whether it's cancelled. |

Devuelve 0 si la operación se completa correctamente.

## event_cancelled

Whether the current event is cancelled so far.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 76 | 1.0 | region, global, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_cancelled(uint64_t ctx);
```

Devuelve 1 si se cumple la condición y 0 si no.

## event_set_field

Changes one of the current event's mutable fields, which later handlers see, and for a plugin event its firer too. Returns `denied` in an `observe` handler, for a plugin event's read-only field, or for a field that can't be changed any more, such as a `block_break`'s `drops` once some have spawned. For a plugin event, returns `not_found` for a field its schema doesn't name and `bad_argument` for a value whose NBT tag differs from the field's.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 77 | 1.0 | region, global, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_set_field(uint64_t ctx, const uint8_t* field_ptr, size_t field_len, const uint8_t* value_ptr, size_t value_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `field` | `str` | The field's name. |
| `value` | `bytes` | The new value, as the NBT tag its type uses. Empty leaves an optional field out; a plugin event's fields can't be left out. |

Devuelve 0 si la operación se completa correctamente.

## event_define

Defines a plugin event other plugins can subscribe to. An event keeps its ID across the plugin's live reloads: a new version that defines it again may add fields, and one that drops a field or changes a field's type or whether it's mutable isn't reloaded. Returns `bad_argument` for a bad name or schema, `conflict` for a name the plugin already defined in this load and `budget_exceeded` past 256 events a plugin defined in this run.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 78 | 1.0 | global, solo durante la carga | `messaging` | `plugin_events` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_define(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* schema_ptr, size_t schema_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | The event's name, in the plugin's namespace: 1 to 128 of `a-z`, `0-9`, `_`, `-` and `.`, as a service's. |
| `schema` | `bytes` | An NBT compound with an entry for each field, at most 64: a compound with `type`, a string naming the field's type to subscribers, and `mutable`, a byte, 1 where subscribers may change the field with `event_set_field`. A field without `mutable` is read-only. |

Resultado: `u32`. The event's ID, at or above `plugin_event_base`.

## event_fire

Fires a plugin event the plugin defined, running its subscribers in this scope before it returns, in the order and with the cancelling built-in events have. Each handler runs as a service call does: capped at the firer's time left, at most 4 calls deep counting service calls and fires, and kept only if the firer's call succeeds. A handler refused for time, or whose plugin is in the chain already, is skipped. Returns `denied` for another plugin's event and in a `mob_ai` call, `on_unload` or a permission provider's call, `not_found` for an unknown one, `bad_argument` for a payload without exactly the schema's fields, by name, each once and in its shortest form, or with a raw zero byte in a string, whether or not anyone subscribes, and `wrong_phase` in `on_load`. The fields' types aren't checked.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 79 | 1.0 | region, global | `messaging` | `plugin_events` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_fire(uint64_t ctx, uint32_t event, const uint8_t* payload_ptr, size_t payload_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `event` | `u32` | The ID `event_define` gave. |
| `payload` | `bytes` | The fields, as an NBT compound with each of the schema's. |

Resultado: `bytes`. One byte, 1 where the event ended cancelled and 0 where not, then its fields as the handlers left them, as an NBT compound: the payload's own bytes where no handler set one.

## event_lookup

Finds another plugin's event by its name, to subscribe to with `event_subscribe`. The plugin that defines it loads first where the caller depends on it, hard or soft. Returns `not_found` where that plugin isn't loaded or defines no such event.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 156 | 1.0 | global, solo durante la carga | `events` | `plugin_events` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `plugin` | `str` | The defining plugin's ID. |
| `name` | `str` | The event's name. |

Resultado: `u32`. The event's ID.
