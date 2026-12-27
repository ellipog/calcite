---
title: RPC de administración
description: Añade métodos a la API de administración del servidor para que los llamen otros programas.
---

# RPC de administración

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Métodos que un plugin añade a la API JSON-RPC del servidor de administración para que sus clientes los llamen.

## rpc_register

Registra un método en la API JSON-RPC del servidor de administración como `plugin:<id>/<name>`, donde `<id>` es el ID de este plugin. Las llamadas llegan como llamadas `rpc` en el ámbito global y se ejecutan en el hilo del servidor, con el presupuesto de los clientes, igual que los comandos de un jugador. Se registran junto con las solicitudes para `--replay`. `rpc.discover` no lo muestra; `calcite:plugins` lista los métodos de cada plugin con sus descripciones. Al desactivar o descargar el plugin, el método desaparece. Tras una recarga en caliente, la nueva versión registra sus propios métodos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 157 | 1.0 | global, solo durante la carga | `management_rpc` | `management_rpc` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_rpc_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* description_ptr, size_t description_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El nombre del método: de 1 a 64 caracteres entre `a` y `z`, `0` y `9`, `_`, `-`, `.` y `/`, sin empezar ni terminar con `/`. Si no cumple estas reglas, devuelve `bad_argument`. Si el plugin ya registró el nombre, devuelve `conflict`. |
| `description` | `str` | Qué hace el método, tal como aparece en `calcite:plugins`. Hasta 256 bytes; si se supera ese límite, devuelve `bad_argument`. |

Resultado: [`handle:rpc_method`](README.md#handles). El método, destino de sus llamadas `rpc`.
