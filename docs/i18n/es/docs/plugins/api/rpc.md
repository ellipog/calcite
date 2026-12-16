---
title: Management RPC
description: The calcite_v1 functions in the rpc group.
---

# Management RPC

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Methods a plugin adds to the management server's JSON-RPC API, which its clients call.

## rpc_register

Registers a method on the management server's JSON-RPC API as `plugin:<id>/<name>`, `<id>` being this plugin's ID. Its calls arrive as `rpc` calls in the global scope, on the server's thread on the budget for clients, as a player's command does, and are recorded for `--replay` with the requests. `rpc.discover` doesn't list it; `calcite:plugins` lists each plugin's methods with their descriptions. The method is gone once the plugin is disabled or unloaded, and a live reload's new version registers its own.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 157 | 1.0 | global, solo durante la carga | `management_rpc` | `management_rpc` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_rpc_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* description_ptr, size_t description_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | The method's name: 1 to 64 of `a` to `z`, `0` to `9`, `_`, `-`, `.` and `/`, not starting or ending with `/`, else `bad_argument`. One this plugin registered already gives `conflict`. |
| `description` | `str` | What it does, as `calcite:plugins` lists it, at most 256 bytes, else `bad_argument`. |

Resultado: [`handle:rpc_method`](README.md#handles). The method, the target of its `rpc` calls.
