---
title: Comandos
description: Funciones de calcite_v1 del grupo de comandos.
---

# Comandos

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Árboles de comandos Brigadier registrados al cargar, respuestas a los emisores y comandos de consola.

## command_register

Registra un árbol de comandos. El anfitrión lo filtra por permisos y lo envía a los clientes dentro del árbol de vanilla, para que los argumentos se completen y validen igual que en los comandos de vanilla.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 80 | 1.0 | global, solo durante la carga | `commands` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_register(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `spec` | `bytes` | Un compuesto NBT: `path`, las palabras literales, la primera de las cuales puede empezar con una `/` propia; `args`, los argumentos con sus analizadores de Brigadier; `optional_from`, el índice del primero opcional; `permission`, el nodo; y `scope`, `region` para jugadores o `global` también para la consola. Además, `replace` (un bool, para tomar un nombre que tiene vanilla, lo que requiere `whole_world`) y `namespace` (una de las carpetas de datos del plugin en minúsculas, que va delante del nombre en lugar del ID del plugin). |

Resultado: [`handle:command`](README.md#handles). El comando.

## command_reply

Responde al emisor del comando actual.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global, server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_reply(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint32_t failure);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `text` | `bytes` | La respuesta como componente de texto NBT. |
| `failure` | `bool` | Muestra la respuesta como un fallo, en rojo, igual que los errores de vanilla. |

Devuelve 0 si la operación se completa correctamente.

## command_run_console

Ejecuta un comando como la consola en la barrera.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 82 | 1.0 | global, server | `console` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `line` | `str` | El comando sin la `/`. |

Devuelve 0 si la operación se completa correctamente.

## command_add

Registra un comando, como `command_register`, cuando el plugin ya se ha cargado. Los jugadores lo tienen en los próximos comandos que reciben, como tarde en el siguiente tick. Si la llamada falla, no se registra. Un plugin puede tener 4096 comandos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 301 | 1.21 | global, server | `commands` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_add(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `spec` | `bytes` | La especificación del comando, como la recibe `command_register`. |

Resultado: [`handle:command`](README.md#handles). El comando.

## command_remove

Retira un comando que registró el plugin. Devuelve `stale_handle` si no lo tiene.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 302 | 1.21 | global, server | `commands` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_remove(uint64_t ctx, uint64_t command);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `command` | [`handle:command`](README.md#handles) | El comando. |

Devuelve 0 si la operación se completa correctamente.

## player_run_command

Ejecuta un comando como un jugador, con sus permisos, en la barrera. Es como si lo hubiera escrito, pero no se dispara `command_preprocess`. Uno que firma su mensaje, como `/msg`, no se ejecuta en un servidor que exige firmas. El jugador tiene lo que `player_set_permissions` y la lista de operadores le daban cuando se pidió, aunque la misma llamada lo retire.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 303 | 1.21 | region, global, server | `player_admin` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_run_command(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `line` | `str` | El comando, sin la `/`. |

Devuelve 0 si la operación se completa correctamente.

## command_names

Los nombres de todos los comandos que hay, los del servidor y los de los plugins. Los de un plugin están también tras su espacio de nombres, como `shop:balance`. Un comando que esta llamada ha añadido está entre ellos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 317 | 1.21 | region, global, net, server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Una lista NBT de cadenas, sin `/`.

## argument_look

Mira un solo argumento de un comando, para un plugin que lee sus comandos él mismo. `read` dice hasta dónde llega el lector de Minecraft en un punto de un texto y qué entiende, o qué está mal y dónde. `suggest` dice qué completa Minecraft ahí, `find` a qué entidades, perfiles o lugar se refiere para quien pregunta, y `test` si un predicado se cumple para un bloque o un ítem. No cambia nada. Que se puedan usar selectores lo dice quien llama, con `selectors` dentro de `by`: el servidor no comprueba ningún permiso. La guía de comandos dice qué se puede pedir y qué se recibe. Devuelve `bad_argument` para una pregunta o un tipo que no existe, `stale_handle` para una entidad o un mundo que ya no está, `budget_exceeded` para un texto de más de 32.767 unidades UTF-16 o un selector que elige más de 65.536 entidades, y `wrong_phase` cuando el servidor está en medio de algo y no puede mirar alrededor. Un plugin nativo recibe `unsupported` para `find` de un `game_profile`, que puede tener que esperar la respuesta de Mojang.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 440 | 1.21 | server | `whole_world` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_argument_look(uint64_t ctx, const uint8_t* ask_ptr, size_t ask_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `ask` | `bytes` | Qué mirar, un compound NBT. |

Resultado: `bytes`. Lo que es, un compound NBT.
