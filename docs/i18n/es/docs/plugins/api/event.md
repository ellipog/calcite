---
title: Funciones de eventos
description: Suscríbete a los eventos del servidor, modifícalos o cancélalos y define eventos propios de un plugin.
---

# Funciones de eventos

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Suscripción a eventos, modificación y cancelación del evento actual y eventos definidos por plugins.

## event_subscribe

Suscribe el plugin a un evento. El anfitrión solo distribuye eventos con algún plugin suscrito, por lo que no hay coste por eventos sin suscriptores. Algunos eventos requieren otra capacidad además de `events`, y sin ella devuelven `missing_capability`: `action_audit` para `block_break_check`, `block_break_committed`, `item_pickup_committed` y `world_restore_result`, `protect_mining` para `player_break_check` con una prioridad anterior a `observe`, `mine_as_player` para `player_mined` y `player_break_result`, y `virtual` para `virtual_menu`. `player_teleport_result`, `player_drop_result` y `terrain_result` también requieren `world_write`. `plugin_broadcast` requiere `broadcast_filter`. Para suscribirse a `service_change` también hace falta `messaging`. `player_profile_result` también necesita `net_http`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 74 | 1.0 | global, solo durante la carga | `events` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_subscribe(uint64_t ctx, uint32_t event, uint32_t priority, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `event` | `event` | El ID del evento. |
| `priority` | [`enum:Priority`](types.md#priority) | Cuándo se ejecuta el manejador. |

Resultado: [`handle:subscription`](README.md#handles). La suscripción.

## event_cancel

Cancela el evento actual o revierte su cancelación. Sigue cancelado salvo que un manejador posterior la revierta. Devuelve `denied` en un manejador `observe` o si el evento no se puede cancelar, como un `block_break` no cancelable. Los efectos de un manejador se confirman al retornar, se cancele o no el evento al final. El veto de `player_break_check`, `block_break_check` o `player_sign_command` es definitivo, e intentar retirarlo devuelve `denied`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 75 | 1.0 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_cancel(uint64_t ctx, uint32_t cancelled);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `cancelled` | `bool` | Si queda cancelado. |

Devuelve 0 si la operación se completa correctamente.

## event_cancelled

Si el evento actual está cancelado hasta el momento.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 76 | 1.0 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_cancelled(uint64_t ctx);
```

Devuelve 1 si se cumple la condición y 0 si no.

## event_set_field

Cambia un campo mutable del evento actual. Los manejadores posteriores ven el cambio y, si es un evento de plugin, quien lo dispara también. Devuelve `denied` en un manejador `observe`, para un campo de solo lectura de un evento de plugin o para un campo que ya no se puede cambiar, como `drops` de `block_break` una vez aparecido algún objeto. Para un evento integrado devuelve `bad_argument` si el valor es de otro tipo o está fuera del rango del campo, y también si un objeto, solo o en una lista, no es válido o no se puede guardar, como uno sin `id`, uno desconocido o uno con datos anidados a demasiada profundidad. Los `drops` de `block_break`, `entity_death` y `player_death` tampoco pueden incluir una herramienta sin durabilidad restante. Para un evento de plugin devuelve `not_found` si el esquema no contiene el campo y `bad_argument` si la etiqueta NBT no coincide con la del campo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 77 | 1.0 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_set_field(uint64_t ctx, const uint8_t* field_ptr, size_t field_len, const uint8_t* value_ptr, size_t value_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `field` | `str` | El nombre del campo. |
| `value` | `bytes` | El nuevo valor con la etiqueta NBT de su tipo. Un valor vacío omite un campo opcional. Los campos de eventos de plugin no se pueden omitir. |

Devuelve 0 si la operación se completa correctamente.

## event_define

Define un evento al que otros plugins se pueden suscribir. El ID no cambia durante las recargas en caliente. Una nueva versión puede añadir campos al redefinirlo, pero no se recarga si elimina un campo o modifica su tipo o su mutabilidad. Devuelve `bad_argument` si el nombre o esquema no es válido, `conflict` si el plugin ya definió ese nombre en esta carga y `budget_exceeded` si el plugin supera 256 eventos definidos en esta ejecución.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 78 | 1.0 | global, solo durante la carga | `messaging` | `plugin_events` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_define(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* schema_ptr, size_t schema_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El nombre del evento en el espacio de nombres del plugin: de 1 a 128 caracteres de `a-z`, `0-9`, `_`, `-` y `.`, igual que para un servicio. |
| `schema` | `bytes` | Un compuesto NBT de hasta 64 entradas, una por campo. Cada entrada es un compuesto con `type`, la cadena que indica el tipo a los suscriptores, y `mutable`, un byte que vale 1 si pueden modificarlo con `event_set_field`. Sin `mutable`, el campo es de solo lectura. |

Resultado: `u32`. El ID del evento, igual o superior a `plugin_event_base`.

## event_fire

Dispara un evento definido por el plugin. Antes de retornar ejecuta los suscriptores en este ámbito, con el orden y la cancelación de los eventos incorporados. Cada manejador se ejecuta como una llamada a un servicio: con el tiempo restante de quien dispara el evento, hasta 4 niveles de profundidad contando llamadas a servicios y disparos, y con efectos que solo se conservan si la llamada de origen termina bien. Se omite el manejador si no hay tiempo o si su plugin ya está en la cadena. Devuelve `denied` para eventos de otro plugin o desde `mob_ai`, `on_unload` o un proveedor de permisos, y `not_found` para eventos desconocidos. Devuelve `bad_argument`, haya o no suscriptores, si la carga no contiene exactamente los campos del esquema por nombre, una sola vez y en su forma más corta, si una cadena contiene un byte cero sin codificar, si pasa de 1 MiB o si el tipo NBT de un valor no es el de su campo. En `on_load` devuelve `wrong_phase`. Un campo de un tipo que nombra el propio esquema no se comprueba más.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 79 | 1.0 | region, global, server, live | `messaging` | `plugin_events` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_fire(uint64_t ctx, uint32_t event, const uint8_t* payload_ptr, size_t payload_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `event` | `u32` | El ID que devolvió `event_define`. |
| `payload` | `bytes` | Un compuesto NBT con cada campo del esquema. |

Resultado: `bytes`. Un byte, 1 si el evento terminó cancelado o 0 en caso contrario, seguido de los campos tal como los dejaron los manejadores, como compuesto NBT. Los campos que no se cambiaron conservan los bytes de la carga original.

## event_lookup

Busca por nombre un evento de otro plugin para suscribirse con `event_subscribe`. El plugin que lo define se carga primero si es una dependencia obligatoria u opcional del llamante. Devuelve `not_found` si ese plugin no está cargado o no define el evento.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 156 | 1.0 | global, solo durante la carga | `events` | `plugin_events` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `plugin` | `str` | El ID del plugin que define el evento. |
| `name` | `str` | El nombre del evento. |

Resultado: `u32`. El ID del evento.

## event_flags

Lo que el manejador puede hacer con el evento actual: si puede cancelarlo o cambiar alguno de sus campos, y si está cancelado hasta el momento. Léelo antes de un efecto que requiera cancelar el evento, ya que algunos no siempre se pueden cancelar, como `block_break`. Un manejador `observe` no recibe ni `cancellable` ni `writable`. Devuelve `wrong_phase` fuera de un manejador de eventos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 275 | 1.17 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_flags(uint64_t ctx, uint32_t* out);
```

Resultado: [`enum:EventFlag`](types.md#eventflag). Los bits de `EventFlag`.

## event_subscribe_filtered

Suscribe el plugin a un evento para las entidades que acepta un filtro, de modo que su manejador no se llama para las demás. Funciona con `entity_death`, `entity_land`, `mob_block_contact`, `player_attack_entity`, `player_spin_contact`, `player_interact_entity`, `effect_apply`, `entity_effect_tick`, `sulfur_launch`, `projectile_hit`, `projectile_enter_liquid`, `portal_use` y `portal_exit`, y devuelve `bad_argument` para otros eventos. En ambos eventos de proyectil, el filtro se aplica al proyectil, no a aquello en lo que impacta. Un plugin puede suscribirse a un evento una vez por prioridad, con filtro o sin él: la segunda devuelve `conflict`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 439 | 1.43 | global, solo durante la carga | `events` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_subscribe_filtered(uint64_t ctx, uint32_t event, uint32_t priority, uint64_t filter, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `event` | `event` | El ID del evento. |
| `priority` | [`enum:Priority`](types.md#priority) | Cuándo se ejecuta el manejador. |
| `filter` | [`handle:filter`](README.md#handles) | El filtro, uno de este plugin. |

Resultado: [`handle:subscription`](README.md#handles). La suscripción.

## event_set_required

Indica si los jugadores pueden seguir rompiendo bloques sin el manejador de `player_break_check` de este plugin con la prioridad `priority` cuando el plugin queda desactivado. Un manejador es obligatorio salvo que esta llamada diga lo contrario: mientras su plugin esté desactivado, se deniega cada rotura hasta que se reinicie el servidor. Con `required` en false, las roturas siguen sin él. Mientras el plugin está en marcha, una llamada al manejador que falla sigue denegando esa rotura. Devuelve `unsupported` para otro evento, `bad_argument` para `observe`, que nunca impide una rotura, y `not_found` si el plugin no está suscrito con `priority`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 443 | 1.47 | global, solo durante la carga | `events` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_set_required(uint64_t ctx, uint32_t event, uint32_t priority, uint32_t required);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `event` | `event` | El ID de `player_break_check`. |
| `priority` | [`enum:Priority`](types.md#priority) | La prioridad con la que está suscrito el manejador. |
| `required` | `bool` | Si las roturas se deniegan sin el manejador. |

Devuelve 0 si la operación se completa correctamente.

## event_mend_plan

Durante `item_mend`, consulta la propuesta actual con los cambios de destino, cantidad y experiencia restante. Si se cancela o el destino no sirve, no se gasta experiencia. Fuera de este evento devuelve `wrong_phase`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 514 | 1.137 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_mend_plan(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Un compuesto NBT sin nombre con los campos Int `target`, `amount`, `spent` y `left`, y el Byte `cancelled`. La cantidad se limita al daño del objeto de destino. Los controladores posteriores pueden cambiar esta propuesta.

## event_levels

Indica en cuáles de los seis niveles de `EventLevel` oye el plugin un evento integrado al que está suscrito, en lugar de las prioridades de `event_subscribe`. Vale desde que termina la llamada, también con el servidor en marcha, y con un conjunto vacío no se llama al plugin para ese evento. Dentro de un nivel, los manejadores van en el orden en que llegaron. `early`, `normal` y `late` son los mismos que en `Priority`, y `observe` va después de los seis. Cada llamada dice para qué niveles es: su destino es el ID del evento más el conjunto por 2^40. Los niveles seguidos sin nadie más que escuche entre ellos llegan en una sola llamada. Un manejador `@on` del evento se llama para cada una de ellas.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 754 | 1.193 | region, global, net, server, live | `events` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_event_levels(uint64_t ctx, uint32_t event, uint32_t levels);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `event` | `event` | El ID del evento. Un evento propio de un plugin devuelve `bad_argument`, y uno al que el plugin no está suscrito, `not_found`. |
| `levels` | [`enum:EventLevel`](types.md#eventlevel) | Los bits de `EventLevel`, 0 para ninguno. Otros bits devuelven `bad_argument`. |

Devuelve 0 si la operación se completa correctamente.
