---
title: ID con espacio de nombres
description: Busca bloques, objetos y demás por nombre, como minecraft:stone, para que un plugin siga funcionando cuando cambien los ID numéricos de Minecraft.
---

# ID con espacio de nombres

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Los ID con espacio de nombres se resuelven a identificadores de ejecución durante la carga. Así, los plugins compilados no incorporan los ID numéricos de vanilla y siguen funcionando tras actualizar Minecraft sin recompilarlos.

## id_resolve

Resuelve un ID con espacio de nombres en un registro de vanilla o de un plugin.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 18 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_id_resolve(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | El registro. |
| `name` | `str` | El ID, por ejemplo `minecraft:diamond_sword`. |

Resultado: [`handle:registry_entry`](README.md#handles). La entrada del registro.

## id_name

Obtiene el ID con espacio de nombres de una entrada del registro.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 19 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_id_name(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | La entrada del registro. |

Resultado: `str`. El ID con espacio de nombres.

## id_in_tag

Comprueba si una entrada del registro pertenece a una etiqueta según la definición actual de los paquetes de datos. Los registros sin tabla de etiquetas aquí (tablas de botín y dimensiones) devuelven `unsupported`; una etiqueta que el registro no tiene devuelve `not_found`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 20 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_id_in_tag(uint64_t ctx, uint64_t entry, const uint8_t* tag_ptr, size_t tag_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | La entrada del registro. |
| `tag` | `str` | La etiqueta, por ejemplo `minecraft:logs`, sin el `#`. |

Devuelve 1 si se cumple la condición y 0 si no.

## block_state_resolve

Resuelve un estado de bloque escrito con la sintaxis de los comandos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 21 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_state_resolve(uint64_t ctx, const uint8_t* state_ptr, size_t state_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `state` | `str` | El estado, por ejemplo `minecraft:chest[facing=north]`. Las propiedades omitidas toman sus valores por defecto. |

Resultado: `u32`. El ID de ejecución del estado de bloque, válido hasta que se detenga el servidor.

## block_state_name

Devuelve el estado de bloque como texto, con el bloque y todas sus propiedades.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 22 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_state_name(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `state` | `u32` | El ID de ejecución del estado de bloque. |

Resultado: `str`. El estado, por ejemplo `minecraft:chest[facing=north,type=single,waterlogged=false]`.

## game_event_info

Consulta el alcance y la frecuencia de vibración de un evento de juego integrado. Un evento de un plugin devuelve `unsupported`. Una entrada desconocida o de otro registro devuelve `bad_handle`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 468 | 1.80 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_game_event_info(uint64_t ctx, uint64_t event, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `event` | [`handle:registry_entry`](README.md#handles) | Una entrada del registro de eventos de juego. |

Resultado: [`layout:GameEventInfo`](types.md#gameeventinfo). Alcance y frecuencia del evento.

## effect_info

Consulta la definición del efecto y su modificador de atributo para la intensidad indicada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 487 | 1.103 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_effect_info(uint64_t ctx, uint64_t effect, int32_t amplifier, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `effect` | [`handle:registry_entry`](README.md#handles) | Una entrada de `mob_effect` integrada o registrada por un plugin. |
| `amplifier` | `i32` | Amplificador de 0 a 255, con el primer nivel en 0. |

Resultado: `bytes`. Un compuesto NBT. Solo los efectos integrados tienen datos de partículas, sonido o modificadores. `id`, `category` (string), `color` (int), `instant` (byte), [`particle` (string), `tinted` (byte)], [`sound` (string)], [`modifier` (compound: `id`, `attribute`, `operation` (string), `amount` (double))].

## potion_recipe

Consulta en orden los efectos de una poción base. Una entrada sin receta integrada devuelve `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 488 | 1.103 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_potion_recipe(uint64_t ctx, uint64_t potion, float scale, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `potion` | [`handle:registry_entry`](README.md#handles) | Una entrada de `potion`. |
| `scale` | `f32` | Multiplicador de duración finito y no negativo. Usa 1 para conservar la duración original. |

Resultado: `bytes`. Una lista NBT, vacía en bases como el agua. [{`id` (string), `ticks`, `amplifier` (int)}].
