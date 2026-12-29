---
title: Bases de datos en la carpeta de datos
description: Abre bases de datos SQLite en la carpeta de datos del plugin, y lee y cambia lo que contienen.
---

# Bases de datos en la carpeta de datos

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Bases de datos SQLite en la carpeta de datos del plugin, manejadas llamada a llamada como la propia interfaz de SQLite. Sirven para código que trae su propio controlador de base de datos, como un plugin convertido de Java. `async_sql` es más sencilla y no retrasa el tick. SQL no llega a ningún archivo fuera de la carpeta: un `ATTACH` que `database_run` recibe solo acepta una ruta de ella, y cualquier otro, igual que `VACUUM INTO`, solo una base de datos en memoria. Cada llamada devuelve una respuesta que empieza con 33 bytes en little-endian: el código de resultado de SQLite (`i32`), indicadores (`u8`: 1 si hay una transacción abierta, 2 si la llamada falló porque SQLite habría esperado un bloqueo, que puede tener otra conexión del plugin, 4 si la llamada sigue fuera del tick), `changes()`, `total_changes()` y el ID de la última fila insertada (`i64` cada uno), y la longitud de lo que dice SQLite de un error (`u32`), que va al final de la respuesta. Un error de SQLite también es una respuesta así. Una llamada fallida devuelve `bad_handle` si la base de datos o la sentencia no existe, `denied` si la ruta sale de la carpeta y `budget_exceeded` al superar los límites de la carpeta de datos. El tiempo de estas llamadas no cuenta para los presupuestos del plugin.

## database_open

Abre una base de datos o la crea. La carpeta que la contiene debe existir. Un plugin puede tener 64 abiertas, y se cierran con él.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1600 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_database_open(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint32_t flags, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `path` | `str` | El archivo, o vacío para una base de datos en memoria. |
| `flags` | `u32` | Los indicadores de SQLite: 1 para solo leer, 2 para leer y escribir, y 4 junto con 2 para crear un archivo que falta. 0 equivale a 6. |

Resultado: `bytes`. Una respuesta con el número de la base de datos (`u32`), para las demás llamadas.

## database_close

Cierra una base de datos y elimina sus sentencias. Una transacción que quede abierta se deshace.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1601 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_database_close(uint64_t ctx, uint32_t database, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `database` | `u32` | La base de datos. |

Resultado: `bytes`. Una respuesta.

## database_run

Ejecuta todas las sentencias de un texto, sin dar sus filas.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1602 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_database_run(uint64_t ctx, uint32_t database, const uint8_t* sql_ptr, size_t sql_len, uint32_t later, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `database` | `u32` | La base de datos. |
| `sql` | `bytes` | Las sentencias, en UTF-8. |
| `later` | `bool` | Si puede seguir fuera del tick cuando tarda, como un commit que espera al disco. La respuesta tiene entonces el indicador 4 y un número (`u32`) para `database_result`, y las demás llamadas a la base de datos la esperan. La llamada de un plugin nativo nunca lo hace. |

Resultado: `bytes`. Una respuesta con cuántos bytes del texto están hechos (`u32`), hasta la sentencia que falló si falló alguna.

## database_prepare

Compila la primera sentencia de un texto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1603 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_database_prepare(uint64_t ctx, uint32_t database, const uint8_t* sql_ptr, size_t sql_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `database` | `u32` | La base de datos. |
| `sql` | `bytes` | La sentencia, en UTF-8. |

Resultado: `bytes`. Una respuesta con el número de la sentencia (`u32`), 0 si el texto no tiene ninguna, y después cuántos parámetros tiene (`u32`), si solo lee (`u8`), cuántas columnas tienen sus filas (`u32`) y el nombre de cada una, con su longitud (`u32`) delante.

## database_step

Ejecuta una sentencia hasta que termina o ha dado filas suficientes. El código de la respuesta es el 100 de SQLite si puede haber más, y 101 al final.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1604 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_database_step(uint64_t ctx, uint32_t statement, uint32_t start, const uint8_t* values_ptr, size_t values_len, uint32_t most, uint32_t later, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `statement` | `u32` | La sentencia. |
| `start` | `bool` | Si empieza de nuevo, con los valores de `values`. Si no, sigue desde donde se detuvo. |
| `values` | `bytes` | Un valor para cada parámetro: un byte que dice qué es y después el valor. 0 es null, 1 un entero (`i64`), 2 un número con decimales (`f64`), y 3 un texto y 4 un blob, cada uno con su longitud (`u32`) delante. |
| `most` | `u32` | Se detiene tras la fila con la que superan esta cantidad de bytes, así que 0 es una fila. |
| `later` | `bool` | Si puede seguir fuera del tick cuando tarda, como un commit que espera al disco. La respuesta tiene entonces el indicador 4 y un número (`u32`) para `database_result`, y las demás llamadas a la base de datos la esperan. La llamada de un plugin nativo nunca lo hace. |

Resultado: `bytes`. Una respuesta con cuántas columnas tienen las filas y cuántas filas hay (`u32` cada uno), y después los valores de cada fila, como en `values`. Un número con decimales lleva detrás el texto que le da SQLite, con su longitud (`u32`) delante.

## database_reset

Hace que una sentencia vuelva a su inicio y suelte sus bloqueos, o la elimina. El código de la respuesta es el error de su último paso, o 0.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1605 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_database_reset(uint64_t ctx, uint32_t statement, uint32_t drop, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `statement` | `u32` | La sentencia. |
| `drop` | `bool` | Si se elimina. |

Resultado: `bytes`. Una respuesta.

## database_set

Cambia un ajuste de la conexión de una base de datos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1606 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_database_set(uint64_t ctx, uint32_t database, uint32_t setting, int64_t value, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `database` | `u32` | La base de datos. |
| `setting` | `u32` | 0 para cuántos milisegundos espera el bloqueo de otro programa, 1 para detener las sentencias en curso, y desde 16 para los límites de SQLite, por su número en SQLite más 16. |
| `value` | `i64` | Su valor nuevo. Uno negativo no cambia nada. |

Resultado: `bytes`. Una respuesta con lo que era antes (`i64`).

## database_columns

Dice de dónde vienen las columnas de las filas de una sentencia.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1607 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_database_columns(uint64_t ctx, uint32_t statement, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `statement` | `u32` | La sentencia. |

Resultado: `bytes`. Una respuesta con cuántas son (`u32`) y, para cada una, indicadores (`u8`: 1 si no puede ser null, 2 si es clave primaria, 4 si aumenta por sí sola), el tipo con el que se creó y la tabla, cada uno con su longitud (`u32`) delante. Están vacíos si la columna no viene directamente de una tabla.

## database_copy

Copia una base de datos en un archivo de la carpeta de datos, o un archivo así sobre la base de datos, como hace la copia de seguridad de SQLite.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1608 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_database_copy(uint64_t ctx, uint32_t database, const uint8_t* name_ptr, size_t name_len, const uint8_t* path_ptr, size_t path_len, uint32_t restore, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `database` | `u32` | La base de datos. |
| `name` | `str` | Cuál de las bases de datos de la conexión, como `main`. |
| `path` | `str` | El archivo. |
| `restore` | `bool` | Si va del archivo a la base de datos. |

Resultado: `bytes`. Una respuesta con cuántas páginas se copiaron (`u32`).

## database_result

Devuelve la respuesta de una llamada que siguió fuera del tick, una sola vez.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1609 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_database_result(uint64_t ctx, uint32_t call, uint32_t wait, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `call` | `u32` | El número de la llamada. |
| `wait` | `bool` | Si hay que esperarla, lo que retrasa el tick. |

Resultado: `bytes`. La respuesta de la llamada o, mientras está en curso, otra con el indicador 4.
