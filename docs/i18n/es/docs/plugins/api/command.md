---
title: Commands
description: The calcite_v1 functions in the command group.
---

# Commands

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Brigadier command trees registered at load, replies to senders, and console commands.

## command_register

Registers a command tree. The host sends it to clients inside vanilla's tree, filtered by permission, so it completes and checks arguments as vanilla's do.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 80 | 1.0 | global, solo durante la carga | `commands` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_register(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `spec` | `bytes` | An NBT compound: the literal path, the arguments with their Brigadier parsers, the permission node, and whether the console may run it. |

Resultado: [`handle:command`](README.md#handles). The command.

## command_reply

Replies to the sender of the current command.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_reply(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint32_t failure);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `text` | `bytes` | The reply, as an NBT text component. |
| `failure` | `bool` | Show it as a failure, in red, as vanilla's errors are. |

Devuelve 0 si la operación se completa correctamente.

## command_run_console

Runs a command as the console, at the barrier.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 82 | 1.0 | global | `console` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `line` | `str` | The command, without the `/`. |

Devuelve 0 si la operación se completa correctamente.
