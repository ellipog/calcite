---
title: Objetos virtuales
description: Muestra hologramas, bloques falsos y otros objetos a los jugadores que elijas sin cambiar el mundo.
---

# Objetos virtuales

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Objetos que solo se representan mediante paquetes y se muestran a jugadores seleccionados.

## virtual_create

Crea un objeto que solo se representa mediante paquetes. Aún no se muestra a nadie. Devuelve `not_found` para un mundo que el servidor no tiene, `wrong_phase` en una llamada `mob_ai` y `denied` al pasar de los 4096 objetos del plugin o de los 128 MiB que comparten los objetos de todos los plugins.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 110 | 1.0 | region, global, server, live | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_virtual_create(uint64_t ctx, uint32_t kind, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `kind` | [`enum:VirtualKind`](types.md#virtualkind) | El tipo de objeto. |
| `spec` | `bytes` | El contenido como compuesto NBT, con la estructura que indica la guía de objetos virtuales para su tipo. |

Resultado: [`handle:virtual_object`](README.md#handles). El objeto.

## virtual_update

Modifica un objeto representado solo mediante paquetes y lo reenvía a los jugadores que lo ven. Los campos omitidos se quedan como estaban, salvo en un diálogo, cuya especificación se reemplaza entera.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 111 | 1.0 | region, global, server, live | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_virtual_update(uint64_t ctx, uint64_t object, const uint8_t* spec_ptr, size_t spec_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | El objeto. |
| `spec` | `bytes` | Los campos modificados, como compuesto NBT. |

Devuelve 0 si la operación se completa correctamente.

## virtual_show

Muestra a un jugador un objeto representado solo mediante paquetes. Volver a mostrarlo no hace nada. Devuelve `denied` al pasar de lo que puede ver un jugador, o para un diálogo que otro jugador está viendo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 112 | 1.0 | region, server, live | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_virtual_show(uint64_t ctx, uint64_t object, uint64_t player);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | El objeto. |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |

Devuelve 0 si la operación se completa correctamente.

## virtual_hide

Oculta a un jugador un objeto representado solo mediante paquetes.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 113 | 1.0 | region, server, live | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_virtual_hide(uint64_t ctx, uint64_t object, uint64_t player);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | El objeto. |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |

Devuelve 0 si la operación se completa correctamente.

## virtual_destroy

Destruye un objeto representado solo mediante paquetes y lo retira para todos los jugadores que lo ven.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 114 | 1.0 | region, global, server, live | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_virtual_destroy(uint64_t ctx, uint64_t object);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | El objeto. |

Devuelve 0 si la operación se completa correctamente.

## pause_dialog_set

Fija el diálogo que este plugin muestra desde la pantalla de pausa a los jugadores que entren a partir de ahora, o lo quita. El cliente lo abre por sí solo, con un botón que lleva el `external_title` del diálogo o con su tecla de acciones rápidas. Si hay allí otros diálogos, de paquetes de datos o de otros plugins, un solo botón lleva a todos. Fíjalo en `server_started`, antes de que nadie pueda entrar, y otra vez tras una recarga en vivo, que lo quita. Devuelve `bad_argument` para un diálogo que vanilla no puede leer, y `wrong_phase` mientras el servidor arranca, antes de que el mundo tenga sus registros.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 512 | 1.136 | global, server, live | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_pause_dialog_set(uint64_t ctx, const uint8_t* dialog_ptr, size_t dialog_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `dialog` | `bytes` | El diálogo, como un compuesto NBT sin nombre con los campos que tiene un diálogo de un paquete de datos, o vacío para ninguno. |

Devuelve 0 si la operación se completa correctamente.

## dialog_show

Muestra a un jugador un diálogo tal como los tiene vanilla, en lugar del que tenga abierto. El plugin no se entera de lo que pulsa: los botones hacen lo que dice el diálogo, como ejecutar un comando en nombre del jugador. Para recibir respuestas, usa un `dialog` de `virtual_create`. Devuelve `bad_argument` para un diálogo que vanilla no puede leer.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 513 | 1.136 | region, server, live | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_dialog_show(uint64_t ctx, uint64_t player, const uint8_t* dialog_ptr, size_t dialog_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `dialog` | `bytes` | El diálogo, como un compuesto NBT sin nombre con los campos que tiene un diálogo de un paquete de datos. |

Devuelve 0 si la operación se completa correctamente.
