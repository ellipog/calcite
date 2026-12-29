---
title: Configuración
description: Lee la configuración del plugin, añade valores predeterminados y solicita ajustes de minerales para el próximo inicio.
---

# Configuración

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

El archivo `config.toml` del plugin y cuatro ajustes del servidor que requieren un permiso aparte.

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

## ore_setting

Encola un ajuste desde el controlador de un comando. Si el comando termina sin errores ni respuestas de fallo, guarda todos los cambios juntos fuera del tick. El registro muestra los valores anteriores y nuevos o el error de escritura. Devuelve `wrong_phase` fuera de un comando o en uno `live`, `denied` si no se puede escribir o al grabar o reproducir entradas, `conflict` si se repite una clave o hay una escritura pendiente, `bad_argument` si la clave o el valor no son válidos y `not_found` si se desconoce el bloque.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 450 | 1.66 | region, global, server, live | `ore_settings` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_ore_setting(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `key` | `str` | Una de estas claves es válida, `hide-ores`, `hide-ores-raycast`, `hide-ores-decoys` o `hide-ores-extra-blocks`. |
| `value` | `str` | `true` o `false`. Para los señuelos, `false`, `veins` (`true`) o `full`. Para los bloques adicionales, hasta 64 IDs de bloque separados por comas o una cadena vacía para borrar la lista. Máximo de 4096 bytes. |

Devuelve 0 si la operación se completa correctamente.
