---
title: Funciones de proveedores
description: Sustituye o envuelve un sistema del juego, como la IA de los mobs, la comprobación de permisos o el lugar donde se guardan los chunks.
---

# Funciones de proveedores

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Reclamar sistemas de juego para envolverlos o reemplazarlos, y llamar al siguiente proveedor o a vanilla.

## provider_claim

Reclama un sistema de juego para un destino, para envolverlo o reemplazarlo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 99 | 1.0 | global, solo durante la carga | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_provider_claim(uint64_t ctx, uint32_t provider, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `provider` | `provider` | El ID del proveedor. |
| `target` | `str` | El ámbito, por ejemplo `minecraft:overworld` o `minecraft:zombie`, o vacío para todo. Un destino vacío para `auth` solo cubre inicios directos sin conexión. |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | Envolver o reemplazar. |
| `priority` | `i32` | El valor más alto se ejecuta primero entre envoltorios y gana entre reemplazos. |

Resultado: [`handle:provider`](README.md#handles). La reclamación.

## provider_call_next

Ejecuta el siguiente proveedor de la cadena para la operación actual: un envoltorio de otro plugin, un reemplazo o vanilla. Una vez por operación, y fuera de `mob_ai` y `block_rules` solo si no se ejecutó `provider_call_vanilla`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 100 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_provider_call_next(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | La reclamación asociada a la llamada actual. |
| `input` | `bytes` | La entrada de la operación, original o modificada. |

Resultado: `bytes`. La salida de la operación.

## provider_call_vanilla

Ejecuta la implementación de vanilla de la operación actual y omite el resto de la cadena. Una vez por operación, y fuera de `mob_ai` y `block_rules` solo si no se ejecutó `provider_call_next`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 101 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_provider_call_vanilla(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | La reclamación asociada a la llamada actual. |
| `input` | `bytes` | La entrada de la operación. |

Resultado: `bytes`. La salida de la operación.

## permission_invalidate

El proveedor de permisos activo lo llama fuera de una comprobación de permisos tras un cambio de jugador o grupo. Si el callback termina bien, caducan todas las decisiones sobre comandos, incluidas las del tick actual, y los jugadores conectados reciben árboles nuevos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 136 | 1.0 | global, region, net, server, live | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_permission_invalidate(uint64_t ctx);
```

Devuelve 0 si la operación se completa correctamente.

## goal_remove

Quita un objetivo normal o de selección de blanco por su clase de vanilla de los mobs de un tipo regido por objetivos. Se aplica a los mobs nuevos y, desde el próximo tick, a los ya cargados. El objetivo conserva su posición pero no arranca, y si estaba activo se detiene con su propio `stop` en el siguiente tick completo de objetivos del mob. Un nombre que no exista en vanilla devuelve `not_found`. Se acepta un objetivo que el tipo no añada o solo añada en determinadas condiciones, como `BreakDoorGoal` cuando un zombi puede romper puertas. El cambio se aplica cuando se añada, incluso tras un cambio de arma o dificultad. Si este u otro plugin activo ya lo editó con la misma prioridad o con -1 en cualquiera de los dos cambios, devuelve `conflict`. Al desactivar el plugin se recupera el objetivo en el próximo tick. Los tipos regidos por cerebro, como los aldeanos, y los que no son mobs devuelven `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 153 | 1.0 | global, solo durante la carga | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_goal_remove(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `target` | `str` | El tipo de mob, por ejemplo `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | La lista de objetivos o de selección de blanco. |
| `goal` | `str` | El nombre de clase del objetivo sin el paquete, por ejemplo `RandomStrollGoal`. El objetivo de combate cuerpo a cuerpo del esqueleto es `MeleeAttackGoal`. |
| `priority` | `i32` | La prioridad que le da el tipo al añadirlo, o -1 para todas. |

Devuelve 0 si la operación se completa correctamente.

## goal_move

Cambia por su nombre de clase de vanilla la prioridad de un objetivo normal o de selección de blanco en todos los mobs de un tipo regido por objetivos, con el mismo alcance que `goal_remove`. El selector sigue consultándolo en el orden en que lo añadió el tipo, así que si pasa a compartir prioridad con otro objetivo, manda el orden original. Como en vanilla, un objetivo solo toma los controles de otro en ejecución con un número mayor; los de igual prioridad no se reemplazan. Los nombres, conflictos y efectos de la desactivación son los de `goal_remove`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 154 | 1.0 | global, solo durante la carga | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_goal_move(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority, int32_t to);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `target` | `str` | El tipo de mob, por ejemplo `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | La lista de objetivos o de selección de blanco. |
| `goal` | `str` | El nombre de clase del objetivo sin el paquete, por ejemplo `RandomStrollGoal`. |
| `priority` | `i32` | La prioridad que le da el tipo al añadirlo, o -1 para todas. |
| `to` | `i32` | La nueva prioridad, como mínimo 0. |

Devuelve 0 si la operación se completa correctamente.

## goal_add

Añade un objetivo del plugin a la lista de objetivos o de selección de blanco de todos los mobs de un tipo regido por objetivos, después de los que añade el tipo, con el mismo alcance que `goal_remove`. El selector lo ejecuta mediante la operación `goal` de `mob_ai` y usa el identificador devuelto como blanco; no hace falta reclamar `mob_ai`. Los objetivos de varios plugins se añaden en orden de carga. Los mobs de un tipo con objetivos de plugin solo se actualizan en el hilo del servidor, nunca en los hilos de trabajo. Esto aumenta el tiempo del tick si hay muchos; quitar o cambiar la prioridad de objetivos no lo aumenta. Al desactivar el plugin, el objetivo se quita en el próximo tick sin llamar a `stop`. El mob que lo ejecutaba descarta su ruta y su blanco si estaban bajo su control. Los tipos regidos por cerebro, como los aldeanos, y los que no son mobs devuelven `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 155 | 1.0 | global, solo durante la carga | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_goal_add(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, int32_t priority, uint32_t flags, uint32_t every_tick, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `target` | `str` | El tipo de mob, por ejemplo `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | La lista de objetivos o de selección de blanco. |
| `priority` | `i32` | La prioridad, como mínimo 0. Un número menor se ejecuta primero y toma los controles de un objetivo en ejecución con un número mayor. |
| `flags` | `u32` | Los controles que ocupa: 1 movimiento, 2 mirada, 4 salto, 8 blanco. Otros bits devuelven `bad_argument`. |
| `every_tick` | `bool` | Si se actualiza cada tick, `requiresUpdateEveryTick`; de lo contrario, cada dos ticks como la mayoría de los objetivos de vanilla. |

Resultado: [`handle:provider`](README.md#handles). El objetivo, destino de sus llamadas `goal`.

## path_malus_set

Fija la penalización de un tipo de ruta para todos los mobs de un tipo, como `setPathfindingMalus` de vanilla: tanto los nuevos como los cargados desde el próximo tick. Prevalece sobre el valor propio del tipo y sobre cambios posteriores de los objetivos o la navegación, como la penalización por agua de un lobo que sigue a su dueño. -1 impide pasar por esos bloques, 0 no añade coste y un valor positivo suma ese coste por paso. Como en vanilla, un lugar donde el mob puede estar empieza como `blocked` y adopta los tipos que encuentra en su volumen si su penalización es al menos igual. Si `blocked` tiene una penalización positiva, los lugares de menor coste siguen como `blocked`. Un mob conserva la ruta hasta que busca otra. La búsqueda no llama al plugin y sigue en hilos de trabajo. Otra asignación para el mismo tipo de mob y de ruta de este u otro plugin activo devuelve `conflict`. Al desactivar el plugin vuelve la penalización original en el próximo tick. Devuelve `unsupported` si no es un mob o si es un maniquí o dragón del End, que no se mueven por búsqueda de rutas.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 158 | 1.0 | global, solo durante la carga | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_path_malus_set(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t path_type, float malus);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `target` | `str` | El tipo de mob, por ejemplo `minecraft:zombie`. |
| `path_type` | [`enum:PathType`](types.md#pathtype) | El tipo de ruta. |
| `malus` | `f32` | La penalización, finita y como mínimo -1. |

Devuelve 0 si la operación se completa correctamente.

## path_block_type_set

Sustituye el tipo de ruta que la búsqueda asigna a un estado de bloque, incluso personalizado, en lugar del que determinan el bloque y las etiquetas de bloque `pathfinding` del mundo. Se aplica a todos los mobs desde el próximo tick. Un mob conserva la ruta que ya encontró hasta que busque otra. Los bloques cercanos heredan sus tipos como en vanilla: por ejemplo, los bloques abiertos junto a un estado `damaging` pasan a ser `damaging_in_neighbor`. Solo se aceptan tipos que un bloque puede tener por sí solo: `blocked`, `open`, `drop_down`, `powder_snow`, `fence`, `lava`, `water`, `rail`, `fire`, `damaging`, `door_open`, `door_wood_closed`, `door_iron_closed`, `leaves`, `sticky`, `avoid_in_air` y `damage_cautious`. Otro tipo o un estado inexistente devuelve `bad_argument`. Una segunda asignación al mismo estado de este u otro plugin activo devuelve `conflict`. Al desactivar el plugin, los estados recuperan su tipo en el próximo tick.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 159 | 1.0 | global, solo durante la carga | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_path_block_type_set(uint64_t ctx, uint32_t state, uint32_t path_type);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `state` | `u32` | El ID del estado de bloque en ejecución, como el que da `block_states_register`. |
| `path_type` | [`enum:PathType`](types.md#pathtype) | El tipo de ruta. |

Devuelve 0 si la operación se completa correctamente.

## provider_claim_ops

Limita una reclamación compatible a las operaciones indicadas. Las demás siguen por la cadena. Una reclamación de chunks de worldgen cubre solo `stage` por defecto; incluye `stage` para activar `init`, e `init` para activar `shutdown`. La aparición y la búsqueda se seleccionan con la máscara de etapas. Los demás tipos compatibles cubren todas sus operaciones por defecto. Un proveedor no compatible devuelve `unsupported` y una reclamación ajena devuelve `stale_handle`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 161 | 1.0 | global, solo durante la carga | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_provider_claim_ops(uint64_t ctx, uint64_t provider, uint32_t ops);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | La reclamación. |
| `ops` | `u32` | Las operaciones cubiertas, con `1 << op` para cada una. Cero o un bit para una operación que no ofrece el proveedor devuelve `bad_argument`. |

Devuelve 0 si la operación se completa correctamente.

## storage_claim

Ofrece almacenamiento negociado para un destino con nombre. El host rechaza un destino vacío y los nombres reservados `anvil` y `memory`. Una declaración antigua de `chunk_storage` no puede abrir un mundo fijado a un proveedor.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 169 | 1.0 | global, solo durante la carga | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_storage_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t format, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `target` | `str` | Nombre que un mundo puede seleccionar explícitamente. |
| `format` | `u32` | Versión no nula del formato de almacenamiento registrado en la fijación. |

Resultado: [`handle:provider`](README.md#handles). Declaración que se usa al abrir una instancia de almacenamiento.

## storage_file_read

Lee un archivo regular del almacén actual. Si no existe, devuelve `not_found`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 180 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_storage_file_read(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `store` | `u64` | Identificador activo del almacén devuelto al abrirlo. |
| `name` | `str` | Nombre de archivo relativo. |

Resultado: `bytes`. Contenido del archivo.

## storage_file_replace

Reemplaza atómicamente un archivo regular del almacén actual.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 181 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_storage_file_replace(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, const uint8_t* data_ptr, size_t data_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `store` | `u64` | Identificador activo del almacén devuelto al abrirlo. |
| `name` | `str` | Nombre de archivo relativo. |
| `data` | `bytes` | Contenido de reemplazo. |

Devuelve 0 si la operación se completa correctamente.

## storage_file_rename

Mueve atómicamente un archivo regular dentro del almacén actual.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 182 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_storage_file_rename(uint64_t ctx, uint64_t store, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `store` | `u64` | Identificador activo del almacén devuelto al abrirlo. |
| `from` | `str` | Nombre de origen. |
| `to` | `str` | Nombre de destino. |

Devuelve 0 si la operación se completa correctamente.

## storage_file_remove

Elimina un archivo regular del almacén actual.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 183 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_storage_file_remove(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `store` | `u64` | Identificador activo del almacén devuelto al abrirlo. |
| `name` | `str` | Nombre de archivo relativo. |

Devuelve 0 si la operación se completa correctamente.

## storage_file_sync

Hace persistente un archivo o directorio del almacén.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 184 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_storage_file_sync(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `store` | `u64` | Identificador activo del almacén devuelto al abrirlo. |
| `name` | `str` | Nombre de archivo relativo, o vacío para sincronizar el directorio del almacén. |

Devuelve 0 si la operación se completa correctamente.

## storage_file_read_at

Lee hasta `len` bytes de un archivo regular del almacén a partir de `offset`. Si el archivo no existe, devuelve `not_found`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 218 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_storage_file_read_at(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t offset, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `store` | `u64` | Identificador activo del almacén devuelto al abrirlo. |
| `name` | `str` | Nombre de archivo relativo. |
| `offset` | `u64` | Primer byte que se lee. |
| `len` | `u32` | Número máximo de bytes que se pueden leer, hasta 16 MiB. |

Resultado: `bytes`. Bytes leídos. El resultado está vacío al final del archivo o después.

## storage_file_write_at

Escribe en `offset` sin truncar el archivo. Crea el archivo si no existe y rellena los huecos con ceros. La escritura no es atómica ni se sincroniza.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 219 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_storage_file_write_at(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t offset, const uint8_t* data_ptr, size_t data_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `store` | `u64` | Identificador activo del almacén devuelto al abrirlo. |
| `name` | `str` | Nombre de archivo relativo. |
| `offset` | `u64` | Primer byte que se escribe. |
| `data` | `bytes` | Bytes que se escriben, hasta 16 MiB. |

Devuelve 0 si la operación se completa correctamente.

## storage_file_size

Devuelve el tamaño de un archivo regular del almacén. Si el archivo no existe, devuelve `not_found`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 220 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_storage_file_size(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `store` | `u64` | Identificador activo del almacén devuelto al abrirlo. |
| `name` | `str` | Nombre de archivo relativo. |

Resultado: `u64`. Tamaño en bytes.

## brain_sensor_edit

Quita o reordena un sensor nativo por su nombre en un tipo de criatura con Brain. Aplica las ediciones en orden de registro. Si no hay coincidencia o la posición queda fuera de la lista, no cambia ese Brain. No admite tipos que usan objetivos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 228 | 1.5 | global, solo durante la carga | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_brain_sensor_edit(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, const uint8_t* sensor_ptr, size_t sensor_len, int32_t order);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `target` | `str` | El tipo de criatura, por ejemplo `minecraft:villager`. |
| `sensor` | `str` | El nombre del sensor nativo, por ejemplo `nearest_living_entities`. |
| `order` | `i32` | La posición de destino desde cero en la lista de sensores, o -1 para quitarlo. |

Devuelve 0 si la operación se completa correctamente.

## brain_behavior_edit

Quita o reordena un comportamiento nativo por su nombre dentro de una actividad de un tipo de criatura con Brain. Aplica las ediciones en orden de registro. Si no hay coincidencia o la posición queda fuera de la lista, no cambia ese Brain. No admite tipos que usan objetivos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 229 | 1.5 | global, solo durante la carga | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_brain_behavior_edit(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, const uint8_t* activity_ptr, size_t activity_len, const uint8_t* behavior_ptr, size_t behavior_len, uint32_t occurrence, int32_t order);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `target` | `str` | El tipo de criatura, por ejemplo `minecraft:villager`. |
| `activity` | `str` | El nombre de la actividad nativa, por ejemplo `core`. |
| `behavior` | `str` | El nombre del comportamiento nativo, por ejemplo `move_to_target`. |
| `occurrence` | `u32` | La aparición del nombre en la actividad, contando desde cero. |
| `order` | `i32` | La posición de destino desde cero en la actividad, o -1 para quitarlo. |

Devuelve 0 si la operación se completa correctamente.

## storage_current_handle

Devuelve el identificador activo del almacén para esta llamada de almacenamiento, el mismo que recibió `open`. Un proveedor puede usarlo en vez de conservar el identificador entre llamadas.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 248 | 1.7 | storage | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_storage_current_handle(uint64_t ctx, uint64_t* out);
```

Resultado: `u64`. El identificador activo del almacén.
