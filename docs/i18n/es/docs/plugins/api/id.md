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

Lee el alcance y la frecuencia de vibración. Un evento registrado sin ajustes de notificación devuelve `unsupported`. Una entrada desconocida o de otro registro devuelve `bad_handle`.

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

## synced_entry_name

Busca un nombre en un registro sincronizado de paquetes de datos. Si se omite el espacio de nombres o está vacío, se usa `minecraft`. Devuelve `wrong_phase` durante la carga del plugin o antes de vincular los registros, `bad_argument` si un ID tiene un formato incorrecto o es demasiado largo y `not_found` si la entrada no existe o el registro no pertenece a ese conjunto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 492 | 1.106 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_synced_entry_name(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `registry` | `str` | El registro sincronizado, por ejemplo `minecraft:cat_variant`. |
| `name` | `str` | La entrada que se busca, por ejemplo `black`. |

Resultado: `str`. El ID completo, por ejemplo `minecraft:black`.

## effect_info

Consulta la definición del efecto y los modificadores de atributos para la intensidad indicada. Una entrada desconocida devuelve `bad_handle`. Un amplificador fuera del intervalo de 0 a 255 devuelve `bad_argument`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 524 | 1.145 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_effect_info(uint64_t ctx, uint64_t effect, int32_t amplifier, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `effect` | [`handle:registry_entry`](README.md#handles) | Una entrada de `mob_effect` integrada o registrada por un plugin. |
| `amplifier` | `i32` | Amplificador de 0 a 255, con el primer nivel en 0. |

Resultado: `bytes`. Un compuesto NBT con `id` y `category` (cadenas), `color` (int), `instant` (byte) y la lista `modifiers`. Cada modificador es un compuesto con `id`, `attribute` y `operation` (cadenas) y `amount` (double). Si no hay modificadores, la lista está vacía. Un efecto también puede tener `particle` (cadena) con `tinted` (byte) y `sound` (cadena). Las versiones posteriores pueden añadir claves.

## potion_effects

Consulta en orden los efectos de una poción base. Una entrada desconocida devuelve `bad_handle`. Un nombre registrado sin definición integrada devuelve `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 525 | 1.145 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_potion_effects(uint64_t ctx, uint64_t potion, float scale, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `potion` | [`handle:registry_entry`](README.md#handles) | Una entrada de `potion`. |
| `scale` | `f32` | Multiplicador de duración. Usa 1 para mantener la duración original. Un valor negativo, NaN o infinito devuelve `bad_argument`. Con 0, cada duración positiva se reduce a un tick. |

Resultado: `bytes`. Un compuesto NBT con la lista `effects`, vacía para el agua. Cada efecto tiene un `id`. Si falta `duration`, en ticks y con -1 para que no termine, o `amplifier`, vale 0. Si falta `ambient`, es false, `show_particles` es true y `show_icon` es igual que `show_particles`. `amplifier` es un byte que se lee sin signo, de 0 a 255. Las versiones posteriores pueden añadir claves.

## id_translation_key

La clave de traducción del nombre de un bloque, un objeto o un tipo de entidad, como `block.minecraft.stone`. Una antorcha, un cartel, una cabeza o un estandarte en una pared tiene la clave del que está de pie. La de un objeto sale del valor predeterminado de `item_name`. La entrada de un plugin tiene una en el espacio de nombres del plugin, que un paquete de recursos puede traducir. Devuelve `not_found` para un objeto cuyo nombre es texto escrito, `unsupported` para otro registro, `bad_handle` para un handle que no nombra nada y `wrong_phase` durante la carga.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 610 | 1.176 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_id_translation_key(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | El bloque, el objeto o el tipo de entidad. |

Resultado: `str`. La clave.

## registry_names

Los ID de un registro, también los de un paquete de datos o un plugin, o los de sus etiquetas tal como las definen ahora los paquetes de datos. `not_found` si el servidor no tiene ese registro. Para las recetas está `recipe_names`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1524 | 1.900 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_registry_names(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, uint32_t tags, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `registry` | `str` | El registro, como `minecraft:enchantment` o `minecraft:worldgen/biome`. |
| `tags` | `bool` | Si se dan sus etiquetas en su lugar, sin el `#`. |

Resultado: `bytes`. Una lista NBT de cadenas, en el orden del registro.

## tag_entries

Las entradas de una etiqueta, tal como la definen ahora los paquetes de datos. `not_found` si no existe ese registro o esa etiqueta.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1539 | 1.900 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_tag_entries(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `registry` | `str` | El registro al que pertenece la etiqueta, como `minecraft:item`. |
| `tag` | `str` | La etiqueta, como `minecraft:logs`, sin el `#`. |

Resultado: `bytes`. Una lista NBT con el ID de cada una, en el orden de la etiqueta.

## registry_read

Una entrada de un registro que definen los paquetes de datos, como un encantamiento, una canción o un cuadro. No cambia hasta que el servidor se reinicia. `not_found` si no existe ese registro o esa entrada, y `unsupported` si el servidor solo tiene su ID: las que el juego define en su código, como los objetos, y las pocas cuyo archivo no es un objeto, como una función de densidad que es un número. Los efectos sí están: su `category`, `color` e `instant`, y sus `attribute_modifiers` en el primer nivel, como los de un objeto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1549 | 1.900 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_registry_read(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `registry` | `str` | El registro, como `minecraft:enchantment`. |
| `name` | `str` | El ID de la entrada, como `minecraft:sharpness`. |

Resultado: `bytes`. Un compuesto NBT con los campos que tiene su archivo en un paquete de datos.

## block_table

Todos los bloques con sus estados y las propiedades de estos, para leerlos una vez: con ellos un plugin puede trabajar por su cuenta con números de estado. El número de un estado es el primero de su bloque más, por cada propiedad, el lugar de su valor multiplicado por los estados que dan las propiedades siguientes.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1580 | 1.900 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_table(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Un compuesto NBT. Por bloque, en orden de ID: `blocks` tiene sus nombres, las listas de enteros `first` y `default` su primer estado y el predeterminado, `class` el lugar en `classes` de la clase de Java que vanilla tiene para ellos, y `starts`, que tiene uno más, dónde empiezan sus propiedades en la lista de enteros `of`. Esta tiene lugares en `properties`, una lista de compuestos con `name` y `values`. `states` es cuántos estados hay.

## block_facts

Cómo es cada estado de bloque, esté donde esté, para leerlo una vez.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1581 | 1.900 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_facts(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Un compuesto NBT. Por estado: las listas de bytes `light`, `map_color` y `sound`, un lugar en `sounds`, la lista de enteros `shape`, un lugar en `shapes`, y la lista de enteros `flags`. Por bloque: `hardness`, `resistance`, `push_reaction` (0 normal, 1 se destruye, 2 bloquea, 3 se ignora, 4 solo se empuja), `redstone` (1 da señal, 2 lo leen los comparadores, 3 ambas cosas), `reacts` (1 hace algo cuando cambia un bloque de al lado, 2 al colocarse, 3 ambas cosas) e `item`. Una forma es una lista con la esquina más baja y la más alta de cada caja, seis números por caja. Las marcas son 1 sólido, 2 reemplazable, 4 nada con lo que chocar, 8 un cubo entero con el que chocar, 16 líquido, 32 la lava lo prende, 64 conduce redstone, 128 actualizaciones aleatorias, 256 puede ocultar las caras de al lado, 512 tiene un fluido, 1024 tiene una entidad de bloque, 2048 no suelta nada sin la herramienta adecuada, 4096 dice él mismo si asfixia, y 8192 que lo hace. Desde el bit 14, seis bits cada una: las caras, abajo, arriba, norte, sur, oeste y este, que sostienen algo entero, algo en el centro y algo rígido.

## entity_type_flags

Lo que vale para todas las entidades de un tipo, de vanilla o de un plugin. `not_found` si no existe ese tipo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1664 | 1.900 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_type_flags(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `kind` | `str` | El ID del tipo, como `minecraft:pig`. |

Resultado: `u32`. Los bits de `EntityTypeFlag`. Puede haber más en el futuro, así que ignora los que no conozcas.
