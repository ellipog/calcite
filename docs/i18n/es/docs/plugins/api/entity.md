---
title: Entidades
description: Genera, mueve, daña, cura y elimina entidades, lee sus datos e indica a los mobs adónde ir y qué atacar.
---

# Entidades

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Entidades accesibles por identificador e instantáneas de entidades en bloque.

## entity_snapshot

La posición, el movimiento, la salud y las banderas de una entidad. Los jugadores se pueden consultar en cualquier contexto. En `mob_ai`, el mob actuante se lee como está ahora y los demás como estaban al empezar `sense`. En `combat` rige el proveedor `combat`. Las llamadas regionales normales leen las entidades locales en la instantánea de la llamada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 40 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_snapshot(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, en esta región. |

Resultado: [`layout:EntitySnapshot`](types.md#entitysnapshot). La instantánea.

## entity_spawn

Genera una entidad al retornar, como `/summon`. Reserva el ID y el UUID durante la llamada en el mismo orden que `/summon`; las partes del dragón del End toman los siguientes. Una montura o jinete añadido por `/summon`, como en un jinete de araña, recibe los suyos después de las demás apariciones de la llamada. Los eventos, tareas y comandos regionales normales pueden generar entidades si pueden reservar IDs; si no, se devuelve `wrong_phase`. Devuelve `out_of_region` para otro mundo o fuera de la región, `wrong_scope` en un comando global y `denied` para tipos no invocables, incluidos los que `/summon` rechaza en Pacífico. Si la llamada falla, no aparece nada. Un manejador de `player_death` puede generar entidades fuera del turno de una entidad. Si la muerte ocurre durante el tick de una entidad o al entregar un efecto entre regiones, el manejador se ejecuta, pero `entity_spawn` devuelve `wrong_phase`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 41 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_spawn(uint64_t ctx, uint64_t world, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `kind` | [`handle:registry_entry`](README.md#handles) | El tipo de entidad invocable, de vanilla o personalizado. |
| `at` | [`layout:Vec3`](types.md#vec3) | La posición de aparición, en esta región. |
| `nbt` | `bytes` | NBT adicional de la entidad o un valor vacío. |

Resultado: [`handle:entity`](README.md#handles). La entidad nueva.

## entity_remove

Retira una entidad sin matarla y sin soltar objetos. Las llamadas regionales normales encolan esta operación. No se puede retirar a un jugador (`denied`).

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 42 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_remove(uint64_t ctx, uint64_t entity);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, en esta región. |

Devuelve 0 si la operación se completa correctamente.

## entity_teleport

Solicita teletransportar una entidad. Si sale de la región, se transfiere en la barrera. Las llamadas regionales normales encolan esta operación. Devuelve `denied` en un manejador de `player_teleport`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 43 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_teleport(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, en esta región. |
| `to` | [`layout:Location`](types.md#location) | El destino. |

Devuelve 0 si la operación se completa correctamente.

## entity_set_velocity

Fija la velocidad de una entidad. Se admite para el mob actuante en `act` de `mob_ai` y en `start`, `stop` y `tick` de un objetivo. Se aplica junto con sus otras órdenes antes de que se mueva. Devuelve `wrong_phase` en `sense`, `can_use` y `can_continue`, y `denied` en una llamada `mob_ai` para cualquier entidad que no sea su mob. Las llamadas regionales normales aceptan cualquier entidad de la región y encolan esta operación.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 44 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_set_velocity(uint64_t ctx, uint64_t entity, const uint8_t* velocity_ptr, size_t velocity_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, en esta región. |
| `velocity` | [`layout:Vec3`](types.md#vec3) | Bloques por tick. Cada componente debe ser finito y estar entre -10 y 10. |

Devuelve 0 si la operación se completa correctamente.

## entity_damage

Daña a una entidad según las reglas de vanilla y los proveedores de combate. En `act` de `mob_ai` se aplica al mob actuante al retornar, como `/damage`. No se atribuye el daño a un jugador: si el atacante es un jugador, o un animal domesticado o caballo con dueño, devuelve `bad_argument`. Si un jugador dañó al mob en los últimos 100 ticks, la muerte sí cuenta para ese jugador, como con `/damage` en vanilla. Devuelve `wrong_phase` en `sense` y `goal`, y `denied` en una llamada `mob_ai` para cualquier entidad que no sea su mob. Las llamadas regionales normales aceptan cualquier entidad de la región y encolan esta operación.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 45 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_damage(uint64_t ctx, uint64_t entity, float amount, uint64_t source, uint64_t attacker);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, en esta región. |
| `amount` | `f32` | El daño antes de aplicar la armadura, finito y no negativo. |
| `source` | [`handle:registry_entry`](README.md#handles) | El tipo de daño. |
| `attacker` | [`handle:entity`](README.md#handles) | El mob atacante, en esta región, o un valor nulo. No puede ser un jugador ni un animal domesticado o caballo con dueño. Puede ser un identificador nulo. |

Devuelve 0 si la operación se completa correctamente.

## entity_heal

Cura a una entidad viva hasta su salud máxima. En `act` de `mob_ai` se admite para el mob actuante y se aplica al retornar. Devuelve `wrong_phase` en `sense` y `goal`, y `denied` en una llamada `mob_ai` para cualquier entidad que no sea su mob. Las llamadas regionales normales aceptan cualquier entidad de la región y encolan esta operación.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 46 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_heal(uint64_t ctx, uint64_t entity, float amount);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, en esta región. |
| `amount` | `f32` | Puntos de salud, finitos y no negativos. |

Devuelve 0 si la operación se completa correctamente.

## entity_add_effect

Aplica un efecto de estado a una entidad viva. Se admite en `act` de `mob_ai` para el mob actuante y se aplica al retornar, como `/effect give`. Devuelve `wrong_phase` en `sense` y `goal`, y `denied` en una llamada `mob_ai` para cualquier entidad que no sea su mob. Las llamadas regionales normales aceptan cualquier entidad de la región y encolan esta operación.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 47 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_add_effect(uint64_t ctx, uint64_t entity, uint64_t effect, int32_t duration, int32_t amplifier, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, en esta región. |
| `effect` | [`handle:registry_entry`](README.md#handles) | El efecto de estado. |
| `duration` | `i32` | La duración en ticks, al menos 1, o -1 para duración infinita. |
| `amplifier` | `i32` | El nivel menos uno, de 0 a 255. |
| `flags` | `u32` | Bits admitidos: 1 ambiental, 2 muestra partículas, 4 muestra el icono. No admite otros bits. |

Devuelve 0 si la operación se completa correctamente.

## entity_nbt_read

El NBT completo de la entidad, como lo muestra `/data get entity`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 48 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_nbt_read(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, en esta región. |

Resultado: `bytes`. El compuesto NBT.

## entity_nbt_merge

Combina NBT con una entidad, como `/data merge entity`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 49 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_nbt_merge(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, en esta región. |
| `nbt` | `bytes` | El compuesto NBT que se combinará. |

Devuelve 0 si la operación se completa correctamente.

## entities_in_box

Devuelve en una llamada una instantánea de cada entidad situada dentro de la caja. En `mob_ai`, primero van los jugadores y luego los mobs en orden de actualización, tal como estaban al empezar `sense`, antes de que se moviera ninguna entidad en el tick. En llamadas `combat` rige el proveedor `combat`. Las llamadas regionales normales ordenan los jugadores por llegada y las demás entidades por ID.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 50 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entities_in_box(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | La caja, en esta región. |

Resultado: [`layouts:EntitySnapshot`](types.md#entitysnapshot). Una instantánea por entidad, en orden fijo.

## mob_navigate

Ordena a un mob que camine hacia un punto como con `moveTo`. Su navegación encuentra la ruta y lo mueve. En `act` de `mob_ai`, y en `start`, `stop` y `tick` de un objetivo, solo admite al mob actuante, y devuelve `denied` para otro. En `sense`, `can_use` y `can_continue` devuelve `wrong_phase`. Los servidores desde 1.45 también la admiten en otras llamadas de región, para cualquier mob de la región, que la cumple una vez, la próxima vez que piensa. Ahí, lo que no es un mob, un dragón del End o un maniquí devuelve `unsupported`, igual que un mob que no sigue rutas: un slime, cubo de magma, cubo de azufre, ghast, ghast feliz, fantasma, vex, murciélago, calamar, calamar luminoso o shulker. Los servidores anteriores devuelven `denied`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 147 | 1.0 | region, live | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_navigate(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len, double speed);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | El mob, en esta región. |
| `to` | [`layout:Vec3`](types.md#vec3) | El destino: coordenadas finitas, hasta 30 millones de bloques en horizontal y con Y entre -4096 y 4096. |
| `speed` | `f64` | El multiplicador de velocidad, finito y de 0 a 10 inclusive. 1 es la velocidad normal al andar. |

Devuelve 0 si la operación se completa correctamente.

## mob_stop

Ordena a un mob que abandone su ruta. En `act` de `mob_ai`, y en `start`, `stop` y `tick` de un objetivo, solo admite al mob actuante, y devuelve `denied` para otro. En `sense`, `can_use` y `can_continue` devuelve `wrong_phase`. Los servidores desde 1.45 también la admiten en otras llamadas de región, para cualquier mob de la región, que la cumple una vez, la próxima vez que piensa. Ahí, lo que no es un mob, un dragón del End o un maniquí devuelve `unsupported`. Los servidores anteriores devuelven `denied`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 148 | 1.0 | region, live | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_stop(uint64_t ctx, uint64_t entity);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | El mob, en esta región. |

Devuelve 0 si la operación se completa correctamente.

## mob_look_at

Ordena a un mob que gire la cabeza hacia un punto a su velocidad normal. En `act` de `mob_ai`, y en `start`, `stop` y `tick` de un objetivo, solo admite al mob actuante, y devuelve `denied` para otro. En `sense`, `can_use` y `can_continue` devuelve `wrong_phase`. Los servidores desde 1.45 también la admiten en otras llamadas de región, para cualquier mob de la región, que la cumple una vez, la próxima vez que piensa. Ahí, lo que no es un mob, un dragón del End o un maniquí devuelve `unsupported`. Los servidores anteriores devuelven `denied`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 149 | 1.0 | region, live | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_look_at(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | El mob, en esta región. |
| `at` | [`layout:Vec3`](types.md#vec3) | El punto: coordenadas finitas, hasta 30 millones de bloques en horizontal y 20 millones hacia arriba o abajo. |

Devuelve 0 si la operación se completa correctamente.

## mob_set_target

Ordena a un mob que fije o suelte un blanco tal como lo hace un objetivo de selección. Si no puede atacarlo, se queda sin blanco: una entidad muerta, un jugador en Creativo o Espectador, un ghast, alguien a quien no atacaría un gólem de hierro o el dueño de un mob domesticado. Un mob con dueño solo elige lo que un lobo domesticado elegiría para su dueño: no al propio dueño, un creeper, un ghast, un lobo domesticado con el mismo dueño, otro animal o caballo domesticado, ni un jugador al que su dueño no pueda dañar. Si el dueño está desconectado, no elige jugadores. Un blanco inadmisible devuelve `ok` y deja al mob sin blanco. Si se ordena a un creeper elegir una cabra, conserva el blanco anterior, como en vanilla. En `act` de `mob_ai`, y en `start`, `stop` y `tick` de un objetivo, solo admite al mob actuante, y devuelve `denied` para otro. En `sense`, `can_use` y `can_continue` devuelve `wrong_phase`. Los servidores desde 1.45 también la admiten en otras llamadas de región, para cualquier mob de la región, que la cumple una vez, la próxima vez que piensa. Ahí, lo que no es un mob, un dragón del End o un maniquí devuelve `unsupported`. Los servidores anteriores devuelven `denied`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 150 | 1.0 | region, live | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_set_target(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | El mob, en esta región. |
| `target` | [`handle:entity`](README.md#handles) | Un mob o jugador de esta región distinto del propio mob, o un valor nulo para no fijar blanco. Puede ser un identificador nulo. |

Devuelve 0 si la operación se completa correctamente.

## mob_attack

Ordena a un mob que golpee como lo haría un objetivo cuerpo a cuerpo. Cuando piensa, si la entidad está a su alcance y a la vista, golpea y aplica el daño de su ataque. Si `mob_set_target` no la admitiría, como una entidad muerta o un jugador en Creativo, o si está fuera del alcance o la vista, no golpea y devuelve `ok`. El plugin debe imponer el tiempo de espera entre ataques. Un mob con dueño solo golpea lo que `mob_set_target` le dejaría elegir. El daño de un lobo domesticado cuyo tipo reclama un plugin no se atribuye a su dueño. Un mob con daño de ataque pero sin ataque cuerpo a cuerpo en vanilla, como un guardián, evocador, ilusionista, bruja, Wither, loro o conejo, aplica ese daño; un slime o cubo de magma golpea según su tamaño y un creeper no hace daño. Devuelve `unsupported` para tipos sin daño de ataque (como vacas o caballos) y para slimes diminutos, que no hacen daño. En `act` de `mob_ai`, y en `start`, `stop` y `tick` de un objetivo, solo admite al mob actuante, y devuelve `denied` para otro. En `sense`, `can_use` y `can_continue` devuelve `wrong_phase`. Los servidores desde 1.45 también la admiten en otras llamadas de región, para cualquier mob de la región, que la cumple una vez, la próxima vez que piensa. Ahí, lo que no es un mob, un dragón del End o un maniquí devuelve `unsupported`. Los servidores anteriores devuelven `denied`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 151 | 1.0 | region, live | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_attack(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | El mob, en esta región. |
| `target` | [`handle:entity`](README.md#handles) | Un mob o jugador en esta región que no sea el propio mob. |

Devuelve 0 si la operación se completa correctamente.

## entity_remove_effect

Quita un efecto de estado de una entidad viva. En `act` de `mob_ai` se admite para el mob actuante y se aplica al retornar. Devuelve `wrong_phase` en `sense` y `goal`, y `denied` en una llamada `mob_ai` para cualquier entidad que no sea su mob. Las llamadas regionales normales aceptan cualquier entidad de la región y encolan esta operación.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 152 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_remove_effect(uint64_t ctx, uint64_t entity, uint64_t effect);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, en esta región. |
| `effect` | [`handle:registry_entry`](README.md#handles) | El efecto de estado. |

Devuelve 0 si la operación se completa correctamente.

## entity_world

El mundo en el que está una entidad. También sirve para la entidad de un jugador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 280 | 1.20 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_world(uint64_t ctx, uint64_t entity, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, en esta región. |

Resultado: [`handle:world`](README.md#handles). El mundo.

## entity_by_uuid

Busca por UUID una entidad cargada de cualquier mundo. El UUID de un jugador conectado da su entidad. Devuelve `not_found` si no hay ninguna cargada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 281 | 1.20 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | El UUID. |

Resultado: [`handle:entity`](README.md#handles). La entidad.

## entity_filter

Crea un filtro de entidades durante la carga del plugin, o encuentra el que creó entonces con el mismo `spec`. Una entidad pasa cuando cumple todas las claves dadas. `types` es una lista de ID de tipos de entidad, de los que basta uno. `type_tag` es una etiqueta de tipos de entidad, sin su `#`. `category` es una categoría de criaturas, como `monster`, `creature` o `misc`. Sin claves pasan todas. Los ID sin espacio de nombres son los de vanilla. Un tipo o una etiqueta que el servidor no tiene no coincide con nada, y se registra una vez. Las etiquetas se vuelven a leer tras `/reload`. Devuelve `bad_argument` para una clave o categoría desconocida, `budget_exceeded` a partir de 64 filtros en un plugin y, después de la carga, `not_found` para un filtro que el plugin no creó. El filtro de otro plugin da `stale_handle`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 438 | 1.43 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_filter(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `spec` | `bytes` | Un compuesto NBT con lo que se busca: `types`, `type_tag` y `category`, todos opcionales. |

Resultado: [`handle:filter`](README.md#handles). El filtro. El mismo `spec` siempre da el mismo.

## entity_matches

Si una entidad, sea o no un jugador, pasa un filtro.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 440 | 1.43 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_matches(uint64_t ctx, uint64_t entity, uint64_t filter, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, en esta región. |
| `filter` | [`handle:filter`](README.md#handles) | El filtro, uno de este plugin. |

Resultado: `bool`. Si pasa.

## entity_swing

Programa un movimiento de brazo si la llamada tiene éxito. La entidad debe ser un ser vivo. Conserva la fuerza del ataque. No ocurre nada durante la primera mitad de un movimiento anterior, ni si el objeto en la mano del jugador no permite moverla.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 461 | 1.74 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_swing(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t kind, int32_t duration, uint32_t to_self);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Un jugador, una criatura o un soporte para armaduras. |
| `hand` | `u32` | 0 para la mano principal, 1 para la secundaria. |
| `kind` | `u32` | 0 sin animación, 1 para un golpe, 2 para una estocada. |
| `duration` | `i32` | Duración base en ticks, como mínimo cero. Un movimiento no se puede terminar antes. |
| `to_self` | `bool` | Enviar la animación también al jugador que mueve el brazo. |

Devuelve 0 si la operación se completa correctamente.

## entity_hurt_animation

Si la llamada tiene éxito, encola una animación de impacto sin causar daño ni empujar a la entidad. Solo la ven los jugadores que siguen a la entidad y, si se elige expresamente, el propio jugador afectado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 466 | 1.79 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_hurt_animation(uint64_t ctx, uint64_t entity, float yaw, uint64_t viewer, uint32_t to_self);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | El jugador, mob o soporte para armaduras que parecerá recibir el golpe. |
| `yaw` | `f32` | Dirección del impacto en grados, en sentido horario desde el frente. Debe ser un valor finito. Solo la usa la cámara del jugador afectado. |
| `viewer` | [`handle:player`](README.md#handles) | Un destinatario, que puede ser el propio jugador afectado. Si se omite, lo ven todos los jugadores que siguen a la entidad salvo el afectado. Puede ser un identificador nulo. |
| `to_self` | `bool` | Mostrarlo también al jugador afectado, además del destinatario o de quienes siguen a la entidad. Se ignora para otras entidades. |

Devuelve 0 si la operación se completa correctamente.

## projectile_hit_entity

Pone en cola el impacto de un proyectil contra una entidad. Aunque se acepte la petición, `projectile_hit` puede cancelar el impacto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 475 | 1.86 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_projectile_hit_entity(uint64_t ctx, uint64_t projectile, uint64_t target, uint32_t use_point, const uint8_t* at_ptr, size_t at_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | Una flecha, un objeto lanzado, un anzuelo, una bola de fuego u otro proyectil en vuelo. |
| `target` | [`handle:entity`](README.md#handles) | Otra entidad del mismo mundo. |
| `use_point` | `bool` | Usa `at` para el evento de juego de aterrizaje. En caso contrario se usa la posición del proyectil al procesar el impacto. |
| `at` | [`layout:Vec3`](types.md#vec3) | Un punto finito dentro del mundo. Se ignora si `use_point` es falso. |

Devuelve 0 si la operación se completa correctamente.

## entity_nbt_remove

Elimina un campo NBT de primer nivel al aplicar el cambio. Si falta el campo, no hace nada. Devuelve `denied` para un jugador y para `id`, `UUID` y `Pos`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 483 | 1.98 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_nbt_remove(uint64_t ctx, uint64_t entity, const uint8_t* name_ptr, size_t name_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad de esta región. |
| `name` | `str` | Nombre literal de campo de 1 a 65535 bytes. |

Devuelve 0 si la operación se completa correctamente.

## entity_damage_with

Pone en cola un golpe con su origen y los datos de un plugin. El servidor decide las reglas de daño. El golpe se aplica aunque `direct` o `attacker` ya no exista, como una bola de nieve tras su propio impacto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 504 | 1.128 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_damage_with(uint64_t ctx, uint64_t entity, float amount, const uint8_t* source_ptr, size_t source_len, const uint8_t* context_ptr, size_t context_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad que recibe el daño. |
| `amount` | `f32` | Daño finito y no negativo antes de la armadura. |
| `source` | [`layout:DamageSource`](types.md#damagesource) | Solo se acepta el indicador 512 para una posición. Un atacante requiere una entidad directa. Ninguno puede ser un jugador ni un animal con dueño. |
| `context` | `bytes` | Un compuesto NBT de red de hasta 4096 bytes. El decodificador dispone de 16384 bytes de cuota. Los bytes vacíos cuentan como un compuesto vacío. |

Devuelve 0 si la operación se completa correctamente.

## entity_weapon

Lee la pila de objetos del ataque actual. Otros tipos de entidad devuelven `bad_argument`. Una vista restringida puede devolver `unsupported` o `wrong_phase`. Si la respuesta supera 1 MiB, devuelve `budget_exceeded`. Si otro hilo se encarga de la entidad, la llamada devuelve `conflict`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 529 | 1.148 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_weapon(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Una entidad de esta región o, con `whole_world`, cualquier entidad cargada. |

Resultado: `bytes`. Un compuesto NBT sin nombre con la cadena `source` (`main_hand`, `off_hand`, `spin`, `arrow`, `spectral_arrow`, `trident`, `snowball` o `ice_ball`) y la pila opcional `item`. `AttackWeapon.read` valida la pila.

## entities_in_box_filtered

Lee las mismas posiciones en el mismo orden que `entities_in_box` y conserva solo las entidades que pasan un filtro registrado. El filtro se aplica a las propias instantáneas.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 539 | 1.154 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entities_in_box_filtered(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint64_t filter, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Límites de bloques, ambos inclusive. |
| `filter` | [`handle:filter`](README.md#handles) | Un filtro registrado por este plugin. |

Resultado: [`layouts:EntitySnapshot`](types.md#entitysnapshot). Instantáneas que coinciden, en el orden de la consulta.

## entity_active_item

Lee el objeto en uso en la última actualización. La función debe tener acceso a la entidad local. Los cambios de ranura pendientes no afectan a la lectura.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 559 | 1.161 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_active_item(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Un jugador, una criatura viva o un soporte para armaduras. |

Resultado: `bytes`. Un compuesto NBT sin nombre de hasta 1 MiB. Está vacío si no se usa ningún objeto o si no hay una pila utilizable. En los demás casos contiene `hand` (Int, 0 para la mano principal o 1 para la secundaria), `item` (Compound), `duration` y `remaining` (Int) y, a veces, `block_delay` (Int, solo para jugadores). Los tiempos son ticks con signo. `remaining` puede ser negativo.

## entity_display_update

Cambia los ajustes de una entidad de visualización existente sin volver a cargar su contenido. La interpolación solo se reinicia si se indica explícitamente el retardo de inicio. Sin él, cambiar la transformación, la orientación, el brillo, los ajustes de sombra o la duración de la interpolación hace que una animación en curso dé un salto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 571 | 1.166 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_display_update(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, en esta región. |
| `nbt` | `bytes` | Los ajustes en un compuesto NBT. |

Devuelve 0 si la operación se completa correctamente.

## entity_display_delay

Lee el retardo de inicio que mantiene la entidad de visualización.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 572 | 1.166 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_display_delay(uint64_t ctx, uint64_t entity, int32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, en esta región. |

Resultado: `i32`. El retardo en ticks, con signo.

## entity_recovery

Lee los proyectiles clavados y la protección contra golpes sucesivos. En una vista restringida, una entidad no disponible puede dar lugar a `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 622 | 1.177 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_recovery(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Un jugador, un mob o un soporte para armaduras dentro del ámbito de la llamada. |

Resultado: [`layout:LivingRecovery`](types.md#livingrecovery). Las cantidades, los temporizadores y el umbral de daño actuales.

## entity_fishing_hook

Lee un anzuelo de pesca. No genera números aleatorios ni mira ningún bloque.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 626 | 1.177 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_fishing_hook(uint64_t ctx, uint64_t hook, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Un anzuelo de pesca de esta región. Otra entidad da `bad_argument`. |

Resultado: [`layout:FishingHook`](types.md#fishinghook). El anzuelo tal como está ahora. Un controlador de `fishing_hook_state` todavía encuentra el estado que el anzuelo está dejando.

## mob_route

Lee la ruta en la que está un mob. Devuelve `not_found` para un mob sin ruta, `unsupported` para lo que no sigue rutas, como con `mob_navigate`, y `conflict` para un mob en mitad de su turno.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 636 | 1.177 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_route(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | El mob, en esta región. |

Resultado: `bytes`. La ruta, en little-endian: el índice del siguiente nodo (`u32`), 1 si alcanza su destino (`u32`), x, y y z del destino y el alcance (`i32` cada uno), los bloques que quedan desde su último nodo hasta el destino a lo largo de los ejes (`f32`), el número de nodos (`u32`) y luego x, y y z (`i32` cada uno) de cada nodo.

## mob_find_route

Encuentra la ruta que tomaría un mob desde donde está, con su propio tamaño, sus costes de ruta y sus límites. Solo lee chunks cargados y no toca al mob ni sus números aleatorios. Si no se puede llegar al destino, la ruta termina lo más cerca que llegó la búsqueda. Devuelve `not_found` si el mob no puede buscar una ruta ahora, como en el aire, si no hay ninguna o si el destino está fuera del borde del mundo o en un chunk sin cargar. Devuelve `unsupported` para lo que no sigue rutas o para un tipo cuyo `pathfinding` ha reclamado un plugin, y puede devolver `conflict` en mitad del turno de un mob.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 637 | 1.177 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_find_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | El mob, en esta región. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | El bloque de destino, hasta 30 millones de bloques en horizontal y 4096 hacia arriba o hacia abajo. Un mob que camina se dirige al suelo de ese lugar. |
| `reach` | `i32` | A cuántos bloques del destino, a lo largo de los ejes, se considera que ha llegado, de 0 a 256. |

Resultado: `bytes`. La ruta, como la da `mob_route`, con su primer nodo como siguiente.

## mob_follow_route

Ordena a un mob seguir una ruta que se encontró para él, con las mismas reglas que `mob_navigate`. Vuelve a buscar la ruta al ponerse en marcha y la sigue solo si todavía termina en `end`. Si no, sigue como estaba. La orden ocupa el lugar de un `mob_navigate` o `mob_stop` anterior.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 638 | 1.177 | region, live | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_follow_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, const uint8_t* end_ptr, size_t end_len, double speed);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | El mob, en esta región. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | El destino de la ruta. |
| `reach` | `i32` | El alcance de la ruta, de 0 a 256. |
| `end` | [`layout:BlockPos`](types.md#blockpos) | El último nodo de la ruta. |
| `speed` | `f64` | El multiplicador de velocidad, finito y de 0 a 10 inclusive. |

Devuelve 0 si la operación se completa correctamente.

## mob_navigation

Lee cómo encuentra y sigue sus rutas un mob. Devuelve `not_found` para un mob en un chunk que no se procesa, `unsupported` para lo que no sigue rutas, y puede devolver `conflict` en mitad del turno de un mob.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 639 | 1.177 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_navigation(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | El mob, en esta región. |

Resultado: [`layout:MobNavigation`](types.md#mobnavigation). Sus ajustes y límites.

## mob_set_navigation

Fija lo que pueden hacer las rutas de un mob mientras siga cargado. Se aplica al volver la llamada, a la siguiente ruta que busque el mob. Una protección deja al mob como está. En las llamadas de un objetivo devuelve `wrong_phase`. El juego fija algunos de estos ajustes por su cuenta, como las puertas de un vindicador en un asalto, y eso reemplaza los tuyos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 640 | 1.177 | region, live | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_set_navigation(uint64_t ctx, uint64_t entity, uint32_t chosen);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | El mob, en esta región, uno que siga rutas. |
| `chosen` | `u32` | Bits 1 fijar si flota, 2 puede flotar, 4 fijar si abre puertas, 8 puede abrir puertas, 16 fijar si pasa por puertas abiertas, 32 puede pasar. |

Devuelve 0 si la operación se completa correctamente.

## mob_start_route

Manda a un mob por la ruta hasta un bloque y te dice si va. Busca como `mob_find_route`, y el mob toma la ruta al volver la llamada, antes de que sus objetivos se ejecuten de nuevo. False si no hay ruta, si el destino está fuera del borde del mundo o en un chunk sin cargar o si el mob no puede buscar una ahora o no actúa por su cuenta. Los cambios que la misma llamada hace en el mundo aún pueden detenerlo. En las llamadas de un proveedor devuelve `wrong_phase`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 641 | 1.177 | region, live | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_start_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, double speed, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | El mob, en esta región. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | El bloque de destino, como en `mob_find_route`. |
| `reach` | `i32` | A cuántos bloques del destino, a lo largo de los ejes, se considera que ha llegado, de 0 a 256. |
| `speed` | `f64` | El multiplicador de velocidad, finito y de 0 a 10 inclusive. |

Resultado: `bool`. Si el mob va.

## mob_look

Ordena a un mob girar la cabeza hacia un punto a la velocidad que elijas, con las mismas reglas que `mob_look_at`. Cuenta como el mismo tipo de orden.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 642 | 1.177 | region, live | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_look(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len, float turn, float tilt);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | El mob, en esta región. |
| `at` | [`layout:Vec3`](types.md#vec3) | El punto. |
| `turn` | `f32` | Cuántos grados gira la cabeza por tick, de 0 a 180. |
| `tilt` | `f32` | Cuántos grados mira hacia arriba o hacia abajo como máximo, de 0 a 180. |

Devuelve 0 si la operación se completa correctamente.

## mob_behavior

Lee cómo se comporta un mob por su cuenta. Devuelve `unsupported` para lo que no es un mob, un dragón del End o un maniquí, y puede devolver `conflict` en mitad del turno de un mob.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 643 | 1.177 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_behavior(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | El mob, en esta región. |

Resultado: [`layout:MobBehavior`](types.md#mobbehavior). Cómo se comporta ahora.

## mob_set_behavior

Fija cómo se comporta un mob por su cuenta. Uno que no actúa sigue moviéndose cuando lo empujan, lo golpean o cae, y flota si sus objetivos lo harían, pero no cumple órdenes. Se aplica al volver la llamada y se guarda con el mob. Una protección deja al mob como está. En las llamadas de un objetivo devuelve `wrong_phase`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 644 | 1.177 | region, live | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_set_behavior(uint64_t ctx, uint64_t entity, uint32_t chosen);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | El mob, en esta región. |
| `chosen` | `u32` | Bits 1 fijar si actúa por su cuenta, 2 lo hace, 4 fijar qué hace en pacífico, 8 desaparece, 16 se queda, ninguno de los dos para lo que hace su tipo. |

Devuelve 0 si la operación se completa correctamente.
