---
title: Comandos
description: Añade comandos con argumentos, responde a quien los escribió y ejecuta comandos de consola.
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
| `spec` | `bytes` | Un compuesto NBT: `path`, las palabras literales, la primera de las cuales puede empezar con una `/` propia; `args`, los argumentos con sus analizadores de Brigadier; `optional_from`, el índice del primero opcional; `permission`, el nodo; y `scope`, `region` para jugadores, `global` también para la consola, o `live` para ambos, ejecutado por la instancia live del plugin. Además, `replace` (un bool, para tomar un nombre que tiene vanilla, lo que requiere `whole_world`). También se puede incluir `help`, texto sin formato opcional para `/help`, de hasta ocho líneas y 2048 bytes en UTF-8. El único carácter de control de los grupos C0 y C1 permitido es LF. Se prohíben los tabuladores, DEL y el signo de sección (`U+00A7`) que introduce los códigos de color. `@command` comprueba el texto de ayuda durante la compilación. El servidor lo comprueba al registrar el comando. |

Resultado: [`handle:command`](README.md#handles). El comando.

## command_reply

Responde al emisor del comando actual.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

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
| 82 | 1.0 | global, server, live | `console` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `line` | `str` | El comando sin la `/`. |

Devuelve 0 si la operación se completa correctamente.
