---
title: Carpeta de datos
description: Lee, escribe, enumera, renombra y elimina archivos en una carpeta dentro de plugins/.
---

# Carpeta de datos

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Una carpeta de `plugins/` que se lee y se escribe al momento. Las rutas son relativas a ella, con `/` entre los nombres. Si `data_folder` es una lista en `plugin.toml`, una ruta empieza por el nombre de su carpeta. Una llamada fallida devuelve `not_found` si no existe el archivo o una carpeta del camino, `denied` si la ruta sale de la carpeta o el sistema la rechaza, `budget_exceeded` al superar los límites de llamadas y bytes, e `io_error` en cualquier otro caso. Después, `last_error` explica el motivo. El tiempo de estas llamadas no cuenta para los presupuestos del plugin.

## data_folder_read

Lee un archivo entero. Uno de más de 16 MiB devuelve `io_error`: `data_folder_read_part` lo lee por partes.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 283 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_folder_read(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `path` | `str` | El archivo. |

Resultado: `bytes`. El contenido del archivo.

## data_folder_write

Reemplaza un archivo entero o lo crea. Se escribe junto al archivo y luego se renombra sobre él, así que un fallo deja el archivo antiguo o el nuevo. La carpeta que lo contiene debe existir.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 284 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_folder_write(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `path` | `str` | El archivo. |
| `data` | `bytes` | Lo que debe contener, como máximo 16 MiB. |

Devuelve 0 si la operación se completa correctamente.

## data_folder_append

Añade datos al final de un archivo o lo crea. La carpeta que lo contiene debe existir.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 285 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_folder_append(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `path` | `str` | El archivo. |
| `data` | `bytes` | Lo que se añade, como máximo 16 MiB. |

Devuelve 0 si la operación se completa correctamente.

## data_folder_stat

Indica si una ruta es un archivo o una carpeta, su tamaño y cuándo cambió por última vez. Devuelve `not_found` si no hay nada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 286 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `path` | `str` | La ruta, o vacía para la propia carpeta de datos. |

Resultado: [`layout:DataFolderStat`](types.md#datafolderstat). Lo que hay en la ruta.

## data_folder_list

Enumera los nombres de una carpeta, ordenados por sus bytes.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 287 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `path` | `str` | La carpeta, o vacía para la propia carpeta de datos. |

Resultado: `str`. Los nombres separados por un byte cero, vacío si la carpeta está vacía.

## data_folder_make

Crea una carpeta y todas las que falten en el camino. Devuelve 1 si la creó y 0 si ya existía. Si hay un archivo en medio, devuelve `io_error`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 288 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_folder_make(uint64_t ctx, const uint8_t* path_ptr, size_t path_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `path` | `str` | La carpeta, o vacía para la propia carpeta de datos. |

Devuelve 1 si se cumple la condición y 0 si no.

## data_folder_remove

Elimina un archivo o una carpeta vacía. Una carpeta con contenido devuelve `io_error`, y la propia carpeta de datos, `denied`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 289 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_folder_remove(uint64_t ctx, const uint8_t* path_ptr, size_t path_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `path` | `str` | El archivo o la carpeta. |

Devuelve 0 si la operación se completa correctamente.

## data_folder_rename

Mueve un archivo o una carpeta dentro de la carpeta de datos. Un archivo reemplaza al que haya en la ruta nueva. Una carpeta solo puede ir a una ruta libre; si no, devuelve `io_error`. La carpeta de destino debe existir.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 290 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_folder_rename(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `from` | `str` | Lo que se mueve. |
| `to` | `str` | Su ruta nueva. |

Devuelve 0 si la operación se completa correctamente.

## data_folder_space

Indica el tamaño del disco en el que está un archivo o una carpeta y cuánto está libre. La propia carpeta de datos tiene respuesta antes de existir, y cualquier otra ruta devuelve `not_found` si no hay nada en ella.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1611 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_folder_space(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `path` | `str` | La ruta, o vacía para la propia carpeta de datos. |

Resultado: [`layout:DataFolderSpace`](types.md#datafolderspace). El espacio del disco.

## data_folder_set_modified

Establece cuándo cambió por última vez un archivo o una carpeta, sin cambiar su contenido. Las rutas son las que admite `data_folder_write`. Devuelve `not_found` si no hay nada ahí y `denied` si el archivo es de solo lectura.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1612 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_folder_set_modified(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, int64_t modified);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `path` | `str` | El archivo o la carpeta. |
| `modified` | `i64` | El momento, en milisegundos desde 1970. |

Devuelve 0 si la operación se completa correctamente.

## world_file_open

Abre para leer un archivo de la carpeta del mundo del servidor y devuelve su número, mayor que 0. Lo que se lee es una copia del archivo tal como está ahora, con todo lo que el servidor ya ha entregado para escribirse en él. Por eso un archivo de región está entero, tarde lo que tarde el plugin y guarde lo que guarde el servidor mientras tanto. Que varios archivos concuerden depende del plugin: `save-off`, `save-all flush`, los archivos y después `save-on`. La copia se hace fuera del tick, así que esta llamada nunca espera. Como máximo 16 archivos a la vez; al superar los límites de copias o de espacio libre en el disco devuelve `budget_exceeded`. `not_found` cuando no existe ese archivo, y `denied` para el secreto propio del mundo, `worldgen_secret.dat`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1658 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_file_open(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `path` | `str` | El archivo, tal como lo da `world_folder_list`. |

Resultado: `u32`. El número del archivo.

## world_file_read

Lee de un archivo abierto. Solo da menos bytes de los pedidos al final del archivo, y ninguno después. Mientras la copia no está lista devuelve `pending`, y `io_error` si no se puede hacer. Una grabación conserva cuántos bytes se leyeron y su suma de comprobación, no los bytes, así que una reproducción que llega a una lectura deja de ser igual desde ahí.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1659 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_file_read(uint64_t ctx, uint32_t file, uint64_t from, uint32_t length, uint32_t wait, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `file` | `u32` | El número que dio `world_file_open`. |
| `from` | `u64` | La posición del primer byte en el archivo. |
| `length` | `u32` | Cuántos bytes, como máximo 16 MiB. |
| `wait` | `bool` | Si la llamada espera a la copia, mientras el tick aún pueda esperar. El servidor se detiene entretanto, así que es mejor que un hilo propio del plugin vuelva a preguntar. |

Resultado: `bytes`. Lo que hay ahí.

## world_file_close

Suelta un archivo abierto. Todos los de un plugin se sueltan cuando termina o cuando una versión nueva lo sustituye.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1662 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_file_close(uint64_t ctx, uint32_t file);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `file` | `u32` | El número que dio `world_file_open`. |

Devuelve 0 si la operación se completa correctamente.

## world_folder_stat

Indica si una ruta de la carpeta del mundo del servidor es un archivo o una carpeta, su tamaño y cuándo cambió por última vez. Es para un plugin que busca mundos, como hacen los de Bukkit: `dimensions/minecraft/the_nether` es la carpeta del Nether. Un mundo abierto tiene sus carpetas `region`, `entities`, `poi` y `data` incluso antes de que se guarde algo en ellas, y también las tiene un mundo cerrado que creó un plugin. Fuera de `dimensions` solo indica lo que hay directamente en la carpeta. No da el contenido de los archivos. Devuelve `not_found` si no hay nada. A un plugin con `world_files` se le muestra todo lo que contiene.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1680 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `path` | `str` | La ruta, o vacía para la propia carpeta del mundo. |

Resultado: [`layout:DataFolderStat`](types.md#datafolderstat). Lo que hay en la ruta.

## world_folder_list

Enumera los nombres de una carpeta dentro de la carpeta del mundo del servidor, ordenados por sus bytes, según las reglas de `world_folder_stat`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1681 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_world_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `path` | `str` | La carpeta, o vacía para la propia carpeta del mundo. |

Resultado: `str`. Los nombres separados por un byte cero, vacío si la carpeta está vacía.

## data_folder_read_part

Lee una parte de un archivo, para uno más grande de lo que admite `data_folder_read`. Solo da menos bytes de los pedidos al final del archivo, y ninguno más allá. Cada llamada vuelve a abrir el archivo, así que si cambia entre dos llamadas, las partes pueden ser de ambas versiones. `bad_argument` si se piden más de 16 MiB de una vez.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1706 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_folder_read_part(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint64_t from, uint64_t length, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `path` | `str` | El archivo. |
| `from` | `u64` | La posición del primer byte en el archivo. |
| `length` | `u64` | Cuántos bytes, como máximo 16 MiB. |

Resultado: `bytes`. Lo que hay ahí.
