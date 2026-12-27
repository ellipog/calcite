---
title: Configuración
description: Lee el config.toml del plugin y escribe uno con valores predeterminados si no existe.
---

# Configuración

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

El archivo `config.toml` del plugin.

## config_read

Lee la configuración del plugin para el tick actual. Las recargas se aplican en la barrera de sincronización.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 88 | 1.0 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_config_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. El texto TOML de `plugins/<id>/config.toml`.

## config_write_default

Escribe toda la configuración por defecto en la primera ejecución o añade las claves que falten en un archivo anterior.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 89 | 1.0 | global, solo durante la carga | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_config_write_default(uint64_t ctx, const uint8_t* toml_ptr, size_t toml_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `toml` | `str` | La configuración por defecto en formato TOML. |

Devuelve 0 si la operación se completa correctamente.
