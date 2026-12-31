---
title: Mensajes
description: Envía datos entre las instancias de un plugin y a otros plugins.
---

# Mensajes

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Mensajes entre instancias del mismo plugin y hacia otros plugins, entregados en la barrera en un orden fijo (D16, D50).

## message_send

Envía un mensaje a una de las instancias del propio plugin, que se entrega en la barrera. Que la llamada tenga éxito significa que el mensaje se aceptó, no que llegó: su destino aún puede desaparecer antes. Desde una llamada de red, sale cuando la llamada termina con éxito, así que un manejador de carga útil puede pasar trabajo a la región donde está su jugador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 92 | 1.0 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_message_send(uint64_t ctx, uint32_t target, uint64_t key, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `target` | [`enum:MessageTarget`](types.md#messagetarget) | El destino del mensaje. |
| `key` | `u64` | El identificador del destino, o 0 para la instancia global. |
| `channel` | `u32` | El canal que recibe el `on_call` del destinatario. |
| `payload` | `bytes` | La carga útil codificada por el plugin. |
| `flags` | `u32` | Bits: 1 conserva el mensaje para un jugador desconectado hasta que entre; 2 lo conserva para un chunk que no está cargado y carga el chunk. |

Devuelve 0 si la operación se completa correctamente.

## message_send_plugin

Envía un mensaje a la instancia global de otro plugin. Se entrega en la barrera.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 93 | 1.0 | region, global, server, live | `messaging` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_message_send_plugin(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `plugin` | `str` | El ID del plugin destinatario. |
| `channel` | `u32` | El canal. |
| `payload` | `bytes` | La carga útil. |

Devuelve 0 si la operación se completa correctamente.
