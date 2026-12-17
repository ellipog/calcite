---
title: Registros personalizados
description: Funciones de calcite_v1 del grupo de registros.
---

# Registros personalizados

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Entradas de registro personalizadas que solo se pueden añadir. Se registran al cargar el plugin, antes de cargar el mundo.

## registry_register

Añade una entrada a un registro antes de cargar el mundo. Las entradas solo se añaden y se guardan por ID con espacio de nombres, por lo que los mundos las conservan tras las actualizaciones de plugins.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 97 | 1.0 | global, solo durante la carga | `registries` | `custom_registries` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_registry_register(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | El registro. |
| `name` | `str` | El ID de la entrada en el espacio de nombres del plugin. |
| `definition` | `bytes` | La entrada como compuesto NBT, con la estructura que indique el formato de paquetes de datos del registro o la documentación de referencia. Un bloque o una entidad puede usar `display` con un ID de modelo de objeto del paquete de recursos que sirve su plugin. Una entidad también necesita `template`. |

Resultado: [`handle:registry_entry`](README.md#handles). La entrada.

## block_states_register

Asigna propiedades a un bloque personalizado. Sus combinaciones forman una serie contigua de ID de estado, cada uno con sus formas, luz y sonidos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 98 | 1.0 | global, solo durante la carga | `registries` | `custom_registries` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_states_register(uint64_t ctx, uint64_t block, const uint8_t* properties_ptr, size_t properties_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `block` | [`handle:registry_entry`](README.md#handles) | El bloque personalizado. |
| `properties` | `bytes` | Un compuesto NBT con las propiedades y la configuración por estado. |

Resultado: `u32`. El primer ID de estado del bloque. Los demás siguen en orden de base mixta.
