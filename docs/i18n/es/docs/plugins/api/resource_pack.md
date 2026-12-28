---
title: Paquetes de recursos
description: Publica paquetes de recursos desde un plugin y obtén la dirección de la que cada jugador los descarga.
---

# Paquetes de recursos

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Paquetes que un plugin publica con el servidor en marcha y la dirección desde la que un jugador descarga cada uno.

## resource_pack_publish

Publica un paquete de recursos para que los jugadores lo descarguen, fuera del tick. Calcite lo lee o lo comprime, comprueba que es un zip con un `pack.mcmeta` en la raíz, calcula su hash y guarda una copia propia, así que los cambios posteriores en los archivos del plugin no alteran lo que se sirve. El paquete ya está disponible cuando se ejecuta el callback y sigue disponible hasta que se retira, se sustituye o se descarga el plugin. Una recarga en caliente y un reinicio en caliente lo conservan. Publícalo de nuevo tras un arranque normal. Si se vuelve a publicar el mismo nombre, el paquete se sustituye cuando el nuevo está listo, y si falla se mantiene el anterior. No se ofrece el paquete a ningún jugador: dales la dirección de `resource_pack_url`. Un paquete puede ocupar 250 MiB, lo máximo que descarga un cliente, y un plugin puede tener 128 paquetes de 1 GiB en total. Devuelve `denied` para una ruta fuera de la carpeta o con 256 operaciones en curso.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 249 | 1.8 | region, global, server, live | ninguna | `resource_packs` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_resource_pack_publish(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t source, const uint8_t* data_ptr, size_t data_len, const uint8_t* file_name_ptr, size_t file_name_len, uint32_t callback, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El nombre que el plugin da al paquete: de 1 a 64 caracteres entre `a` y `z`, `0` y `9`, `_`, `-` y `.`; si no, `bad_argument`. |
| `source` | [`enum:PackSource`](types.md#packsource) | A partir de qué se crea. |
| `data` | `bytes` | Para `file` y `folder`, la ruta en UTF-8 relativa a `plugins/<id>/files/`. Para `bundle`, la relativa a `assets/`. Para `zip`, el zip. Para `entries`, el compuesto. |
| `file_name` | `str` | El nombre con el que un navegador guarda el paquete, o vacío para `<name>.zip`. Los caracteres que no sean letras ASCII, dígitos, espacios ni `._-()+` pasan a ser `_`. |
| `callback` | `u32` | El número de callback que recibe el `on_call` del plugin al terminar. `async_result` da entonces un compuesto NBT sin nombre: `ok` y `name`, y después `sha1` (String, hexadecimal en minúsculas), `size` (Long) y `path` (String, `/<sha1>.zip`), o `error`. |

Resultado: [`handle:async_op`](README.md#handles). La operación. `async_cancel` la detiene antes de que termine.

## resource_pack_withdraw

Retira uno de los paquetes publicados por este plugin, o todos. Desde el ámbito de región surte efecto al final del tick. Una descarga ya iniciada termina; una petición nueva recibe un 404. Los jugadores que ya cargaron el paquete lo conservan. Un nombre sin paquete no es un error.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 250 | 1.8 | region, global, server, live | ninguna | `resource_packs` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_resource_pack_withdraw(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El nombre del paquete, o vacío para todos los paquetes de este plugin. |

Devuelve 0 si la operación se completa correctamente.

## resource_pack_list

Enumera por nombre los paquetes publicados por este plugin.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 251 | 1.8 | region, global, net, server, live | ninguna | `resource_packs` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_resource_pack_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Una lista NBT sin nombre de compuestos: las cadenas `name`, `sha1` (hexadecimal en minúsculas) y `file_name`, y `size` (Long).

## resource_pack_url

La dirección desde la que un jugador descarga uno de los paquetes de este plugin. Es `plugin-resource-pack-url` seguido de `<sha1>.zip` si el operador la ha configurado. Si no, es `http://<host>:<port>/<sha1>.zip`, con el host y el puerto a los que se conectó el cliente de ese jugador, y responde el puerto del juego. Devuelve `not_found` para un nombre sin paquete. Sin esa opción devuelve `denied` cuando no se puede conocer la dirección: tras el reenvío de Velocity, o si el cliente envió un host que no es un nombre normal ni una dirección IP.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 252 | 1.8 | region, global, net, server, live | ninguna | `resource_packs` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_resource_pack_url(uint64_t ctx, uint64_t connection, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión del jugador, o el identificador de la actual. |
| `name` | `str` | El nombre del paquete. |

Resultado: `str`. La dirección.
