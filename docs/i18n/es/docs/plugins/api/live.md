---
title: Instancia live
description: Cambia bloques, entidades y mundos al instante desde un plugin nativo en el hilo del servidor.
---

# Instancia live

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Lo que llama la instancia live de un plugin. Cada función actúa al instante y ve lo que hicieron las anteriores. Las posiciones pueden estar en cualquier chunk cargado de cualquier mundo. Cuando una de ellas recibe o da una pila, es el ID en ejecución de su objeto como `u32` little-endian, su cantidad como `i32` little-endian y después, si tiene alguno, sus cambios de componentes como compuesto NBT binario sin nombre, uno quitado como `!` y su ID; ningún byte es una pila vacía. Un componente que no se puede codificar se omite de una pila que se da, y un objeto que no está registrado la convierte en una vacía. Una posición a más de 30 000 000 bloques en x o z, o 20 000 000 en y, y NBT con más de 496 niveles son `bad_argument`. Lo que otro plugin protege contra plugins con `world_guards_set` da `conflict`, o false si la función indica si algo cambió. Las entidades y los bloques propios del plugin que hay ahí sí se pueden cambiar, pero no se pueden poner nuevos.

## live_event

Toma una función de retorno pendiente para los bloques del plugin, provocada por sus propios cambios: el destino como `u64` little-endian, y después la entrada. Los mundos van en su orden, y dentro de uno la más antigua primero. Para entonces el bloque puede ser otro. Da 0 bytes cuando no espera ninguna. Las que no se toman se llaman al terminar la llamada, y también un `fall_on` cuya respuesta espera el servidor. `drops` llega antes del `remove` del bloque y aquí no se responde: el plugin suelta las pilas por su cuenta. Un pasajero que se bajó de una de las entidades del plugin va primero, con 0 como destino, y después el `LiveCall` `entity_dismount` como `u32` little-endian y su entrada: `live_entity_place` lo pone en otro sitio.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 301 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_event(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. La función de retorno, o nada.

## live_block_get

El estado de bloque de una posición. Da `not_found` si su chunk no está completamente cargado, y el estado del aire por encima o por debajo del mundo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 302 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_block_get(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `u32`. El ID del estado de bloque en ejecución.

## live_blocks_read

Todos los estados de bloque de una caja de 4096 bloques como máximo. Da `not_found` si alguno de sus chunks no está completamente cargado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 303 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_blocks_read(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | La caja. |

Resultado: `bytes`. Un estado `u32` little-endian por bloque, en orden Y, después Z y por último X.

## live_block_set

Pone el estado de bloque de una posición como `setBlock` de vanilla con `flags`. Las funciones de retorno que provoca para los bloques del propio plugin esperan en `live_event`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 304 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_block_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `state` | `u32` | El ID del estado de bloque en ejecución. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Cómo se aplica. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_block_break

Rompe el bloque de una posición como `destroyBlock` de vanilla, con sus partículas y su sonido.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 305 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_block_break(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t drop);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `drop` | `bool` | Si suelta lo que da al romperlo sin herramienta. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_block_update

Avisa a los bloques de alrededor de una posición, o a los clientes, de que ha cambiado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 306 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_block_update(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t what, uint32_t side, uint32_t source);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `what` | [`enum:LiveUpdate`](types.md#liveupdate) | A quién se avisa. |
| `side` | `u32` | El lado al que se refiere `what`: 0 abajo, 1 arriba, 2 norte, 3 sur, 4 oeste, 5 este. |
| `source` | `u32` | El estado de bloque cuyo bloque cambió. |

Devuelve 0 si la operación se completa correctamente.

## live_signal

Una señal de redstone en una posición, de 0 a 15.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 307 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_signal(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t what, uint32_t side);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `what` | [`enum:LiveSignal`](types.md#livesignal) | Qué señal. |
| `side` | `u32` | El lado al que se refiere `what`: 0 abajo, 1 arriba, 2 norte, 3 sur, 4 oeste, 5 este. |

Devuelve la cantidad. La señal.

## live_signal_set

Fija las señales de redstone que da un bloque del plugin a partir de ahora, en lugar de las de su estado, hasta que el bloque desaparezca. Da `bad_argument` para cualquier otro bloque. Actualiza después los bloques de alrededor.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 308 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_signal_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t weak, uint32_t strong, int32_t analog);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `weak` | `u32` | `getSignal` de cada lado, 4 bits cada uno, con el lado 0 en los más bajos. |
| `strong` | `u32` | `getDirectSignal` de cada lado, del mismo modo. |
| `analog` | `i32` | Lo que leen de él los comparadores, de 0 a 15, o -1 para nada. |

Devuelve 0 si la operación se completa correctamente.

## live_tick_schedule

Programa un tick para el bloque de una posición, como `scheduleTick`. Si ya espera uno ahí para ese bloque, queda como está. `conflict` si lo protege otro plugin, salvo que el bloque sea del propio plugin.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 309 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_tick_schedule(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t delay, int32_t priority);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `delay` | `u32` | Dentro de cuántos ticks, 72 000 como máximo. |
| `priority` | `i32` | Su prioridad, de -3 a 3, primero la más baja. 0 es la normal. |

Devuelve 0 si la operación se completa correctamente.

## live_block_entity_read

Los datos guardados de la entidad de bloque de una posición. Da `not_found` si no hay ninguna. Desde la 1.173, si es de otro plugin, antes se le pregunta con `block_entity_read`, así que incluye lo que solo tenía en memoria. No se pregunta a uno que está en mitad de una llamada o cuya instancia no está activa, ni a ninguno mientras otro plugin está preguntando a este: entonces da lo último que se escribió. Da `budget_exceeded` cuando otros plugins ya han ocupado en un tick todo lo que permite el watchdog.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 310 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_block_entity_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `bytes`. Un compuesto NBT binario sin nombre.

## live_block_entity_write

Establece los datos de la entidad de bloque de una posición. Su tipo y su lugar no cambian. En una entidad de bloque del plugin, `client` es lo que reciben los clientes, ahora y con el chunk. En cualquier otra lo decide vanilla. Desde la 1.173, el plugin de una entidad de bloque ajena recibe el aviso con `block_entity_data`, después del `place` del bloque. Hasta entonces, las llamadas de contenedor y de almacenamiento sobre ese bloque dan `conflict`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 311 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_block_entity_write(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* saved_ptr, size_t saved_len, const uint8_t* client_ptr, size_t client_len, uint32_t send);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `saved` | `bytes` | Lo que se guarda, un compuesto NBT binario sin nombre, o nada para dejarlo como está. |
| `client` | `bytes` | Lo que reciben los clientes, un compuesto NBT binario sin nombre, o nada para dejarlo como está. |
| `send` | `bool` | Si se envía ahora a los jugadores que ven el chunk. |

Devuelve 0 si la operación se completa correctamente.

## live_chunk_state

Hasta qué punto está cargado un chunk. Bits: 1 completamente cargado, 2 sus bloques hacen tick, 4 sus entidades hacen tick. El bit 8 indica que algún plugin lo pausó con `live_chunk_pause`, desde la 1.63. También puede estar activo en un chunk sin cargar, así que para saber si está cargado mira el bit 1, no si el resultado es 0.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 312 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_chunk_state(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `chunk_x` | `i32` | La coordenada X del chunk. |
| `chunk_z` | `i32` | La coordenada Z del chunk. |

Devuelve la cantidad. Los bits.

## live_worlds

Todos los mundos abiertos, el overworld primero.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 313 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_worlds(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Sus identificadores, cada uno un `u64` little-endian.

## live_world

La hora, el tiempo y la altura de un mundo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 314 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_world(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |

Resultado: [`layout:LiveWorld`](types.md#liveworld). El mundo tal como está ahora.

## live_clip

El primer bloque o fluido con el que se topa una línea, como hace `Level.clip`. La línea mide como máximo 4096 bloques en cada eje.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 315 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_clip(uint64_t ctx, uint64_t world, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `from` | [`layout:Vec3`](types.md#vec3) | Dónde empieza. |
| `to` | [`layout:Vec3`](types.md#vec3) | Dónde termina. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Qué forma de cada bloque cuenta. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Qué fluidos cuentan. |

Resultado: [`layout:LiveHit`](types.md#livehit). Con qué se topó.

## live_collide

Cuánto puede moverse una caja, según `Entity.collideBoundingBox`: contra los bloques, el borde del mundo y las entidades sólidas, sin subir escalones. Se mueve como máximo 1000 bloques en cada eje, y la caja y su recorrido abarcan como máximo 33 554 432 bloques.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 316 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_collide(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, const uint8_t* motion_ptr, size_t motion_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `box` | [`layout:Aabb`](types.md#aabb) | La caja. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Cuánto debe moverse. |
| `entity` | [`handle:entity`](README.md#handles) | La entidad que se mueve, que no detiene a la caja, o 0. Puede ser un identificador nulo. |

Resultado: [`layout:Vec3`](types.md#vec3). Cuánto se mueve.

## live_level_event

Envía un evento de nivel, `levelEvent`, a los jugadores cercanos a una posición.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 317 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_level_event(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, int32_t event, int32_t data, uint64_t except);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `event` | `i32` | El número del evento. |
| `data` | `i32` | Sus datos. |
| `except` | [`handle:player`](README.md#handles) | Un jugador al que no se le envía, o 0. Puede ser un identificador nulo. |

Devuelve 0 si la operación se completa correctamente.

## live_destroy_progress

Muestra cuánto se ha roto un bloque, `destroyBlockProgress`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 318 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_destroy_progress(uint64_t ctx, uint64_t world, int32_t breaker, int32_t x, int32_t y, int32_t z, int32_t progress);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `breaker` | `i32` | De quién es el progreso: el ID de red de una entidad, o un número propio del plugin por debajo de 0. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `progress` | `i32` | De 0 a 9, o -1 para borrarlo. |

Devuelve 0 si la operación se completa correctamente.

## live_sound

Reproduce un sonido en una posición para los jugadores cercanos, como `Level.playSound`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 319 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_sound(uint64_t ctx, uint64_t world, uint64_t sound, uint32_t source, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, uint64_t except);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `sound` | [`handle:registry_entry`](README.md#handles) | El evento de sonido. |
| `source` | [`enum:SoundSource`](types.md#soundsource) | Qué ajuste de volumen sigue. |
| `at` | [`layout:Vec3`](types.md#vec3) | La posición del sonido. |
| `volume` | `f32` | El volumen, con 1 como valor normal. |
| `pitch` | `f32` | El tono, con 1 como valor normal. |
| `except` | [`handle:player`](README.md#handles) | Un jugador al que no se le envía, o 0. Puede ser un identificador nulo. |

Devuelve 0 si la operación se completa correctamente.

## live_particles

Muestra partículas, como `ServerLevel.sendParticles`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 320 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_particles(uint64_t ctx, uint64_t world, const uint8_t* particle_ptr, size_t particle_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, float speed, int32_t count, uint32_t far, uint64_t only);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `particle` | `bytes` | La partícula como compuesto NBT binario sin nombre: su `type` y sus opciones, como las lee `/particle`. Desde la API 1.97, el `destination` de una vibración también puede ser una entidad. Un servidor anterior lo rechaza con `bad_argument`. |
| `at` | [`layout:Vec3`](types.md#vec3) | El centro. |
| `spread` | [`layout:Vec3`](types.md#vec3) | La dispersión a lo largo de cada eje. |
| `speed` | `f32` | La velocidad de las partículas. |
| `count` | `i32` | Cuántas, o 0 para una que se mueve según `spread`. |
| `far` | `bool` | Si las ven los jugadores a 512 bloques o menos, en vez de a 32. |
| `only` | [`handle:player`](README.md#handles) | El único jugador al que se muestran, o 0 para todos los cercanos. Puede ser un identificador nulo. |

Devuelve 0 si la operación se completa correctamente.

## live_game_event

Avisa de un evento de juego, del propio juego o de un plugin, a los sensores de sculk y a otros oyentes. Devuelve `not_found` para un evento que el servidor no conoce o que no tiene ajustes de notificación, y `wrong_phase` antes de que los datos de bloques del mundo estén listos. Si el chunk no está cargado, la llamada tiene éxito y nadie lo oye.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 321 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_game_event(uint64_t ctx, uint64_t world, const uint8_t* event_ptr, size_t event_len, const uint8_t* at_ptr, size_t at_len, uint64_t entity);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `event` | `str` | El ID del evento de juego. |
| `at` | [`layout:Vec3`](types.md#vec3) | La posición del sonido. |
| `entity` | [`handle:entity`](README.md#handles) | Quién la causó, o 0. Puede ser un identificador nulo. |

Devuelve 0 si la operación se completa correctamente.

## live_explode

Provoca una explosión, como `Level.explode`. Los chunks que no están cargados cuentan como aire.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 322 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_explode(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, uint64_t source, const uint8_t* damage_ptr, size_t damage_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `at` | [`layout:Vec3`](types.md#vec3) | El centro. |
| `power` | `f32` | Su potencia, 4 para la dinamita. |
| `fire` | `bool` | Si deja fuego. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | Qué les hace a los bloques. |
| `source` | [`handle:entity`](README.md#handles) | Quién la causó, o 0. Puede ser un identificador nulo. |
| `damage` | `str` | El ID del tipo de daño, o nada para el propio de una explosión. |

Devuelve 0 si la operación se completa correctamente.

## live_drops

Lo que suelta un bloque, `Block.getDrops`, sin romperlo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 323 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_drops(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, const uint8_t* tool_ptr, size_t tool_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `state` | `u32` | El ID en ejecución del estado de bloque que se rompería ahí. |
| `tool` | `bytes` | La pila con la que se rompe, o nada. |
| `entity` | [`handle:entity`](README.md#handles) | Quién lo rompe, o 0. Puede ser un identificador nulo. |

Resultado: `bytes`. Las pilas, cada una precedida de su longitud como `u32` little-endian.

## live_loot

Sortea una tabla de botín.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 324 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_loot(uint64_t ctx, uint64_t world, const uint8_t* table_ptr, size_t table_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* tool_ptr, size_t tool_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `table` | `str` | El ID de la tabla de botín. |
| `at` | [`layout:Vec3`](types.md#vec3) | La posición del sonido. |
| `tool` | `bytes` | La herramienta de la tirada, una pila, o nada. |
| `entity` | [`handle:entity`](README.md#handles) | La entidad de la tirada, o 0. Puede ser un identificador nulo. |

Resultado: `bytes`. Las pilas, cada una precedida de su longitud como `u32` little-endian.

## live_light

La luz de una posición.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 325 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_light(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t kind);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `kind` | [`enum:LiveLight`](types.md#livelight) | Qué luz. |

Devuelve la cantidad. La luz, de 0 a 15.

## live_biome

El bioma de una posición.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 326 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_biome(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `bytes`. El ID del bioma.

## live_survives

Si un estado de bloque podría mantenerse en una posición, `canSurvive`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 327 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_survives(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `state` | `u32` | El ID del estado de bloque en ejecución. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_entities

Las entidades cuyas cajas tocan una caja, como las encuentra `Level.getEntities`, sin los espectadores. Las partes de un dragón del End van después del resto, con las `others`: las aceptan `live_entity`, `live_entity_hurt`, `live_entity_attacked` y `live_explode`, y para todas las demás funciones ya no existen.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 328 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entities(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint32_t what, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `box` | [`layout:Aabb`](types.md#aabb) | La caja. |
| `what` | [`enum:LiveEntities`](types.md#liveentities) | Qué tipos, uno o más bits. |

Resultado: [`layouts:LiveEntity`](types.md#liveentity). Las entidades.

## live_entity

Una entidad tal como está ahora. Da `not_found` cuando ya no existe.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 329 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, también la de un jugador. |

Resultado: [`layout:LiveEntity`](types.md#liveentity). La entidad.

## live_entity_by_uuid

La entidad con un UUID, también la de un jugador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 330 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | El valor UUID. |

Resultado: [`handle:entity`](README.md#handles). La entidad.

## live_entity_spawn

Añade una entidad a un mundo al instante, como `addFreshEntity`. Un tipo de entidad del plugin no necesita NBT.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 331 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_spawn(uint64_t ctx, uint64_t world, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `kind` | [`handle:registry_entry`](README.md#handles) | El tipo de entidad. |
| `at` | [`layout:Location`](types.md#location) | A dónde. Su `world` no se lee. |
| `nbt` | `bytes` | Lo que aceptaría `/summon`, un compuesto NBT binario sin nombre, o nada. |

Resultado: [`handle:entity`](README.md#handles). La entidad.

## live_item_spawn

Suelta una pila como entidad de objeto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 332 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_item_spawn(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, const uint8_t* motion_ptr, size_t motion_len, const uint8_t* stack_ptr, size_t stack_len, int32_t delay, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `at` | [`layout:Vec3`](types.md#vec3) | La posición del sonido. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Su velocidad. |
| `stack` | `bytes` | La pila de objetos. |
| `delay` | `i32` | Durante cuántos ticks no se puede recoger, o 32767 para siempre. |

Resultado: [`handle:entity`](README.md#handles). La entidad de objeto.

## live_entity_remove

Saca una entidad del mundo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 333 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_remove(uint64_t ctx, uint64_t entity, uint32_t how);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, que no puede ser la de un jugador. |
| `how` | [`enum:LiveRemove`](types.md#liveremove) | Cómo desaparece. |

Devuelve 0 si la operación se completa correctamente.

## live_entity_place

Mueve una entidad a una posición sin mirar qué hay en medio.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 334 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_place(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len, uint32_t how);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, también la de un jugador. |
| `at` | [`layout:Location`](types.md#location) | A dónde y hacia dónde mira. Su `world` tiene que ser el mundo en el que está, o 0. |
| `how` | [`enum:LivePlace`](types.md#liveplace) | Cómo llega. |

Devuelve 0 si la operación se completa correctamente.

## live_entity_move

Mueve una entidad una distancia, como `Entity.move`: la detiene lo que encuentra, con los efectos de los bloques y de la caída. Se mueve como máximo 1000 bloques en cada eje, y su caja y su recorrido abarcan como máximo 33 554 432 bloques.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 335 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_move(uint64_t ctx, uint64_t entity, uint32_t mover, const uint8_t* motion_ptr, size_t motion_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, que no puede ser la de un jugador. |
| `mover` | [`enum:LiveMover`](types.md#livemover) | Qué la mueve. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Cuánto. |

Resultado: [`layout:Vec3`](types.md#vec3). Cuánto se movió.

## live_entity_motion

Cambia la velocidad de una entidad.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 336 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_motion(uint64_t ctx, uint64_t entity, const uint8_t* motion_ptr, size_t motion_len, uint32_t sync);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, también la de un jugador. |
| `motion` | [`layout:Vec3`](types.md#vec3) | La velocidad, en bloques por tick. |
| `sync` | `bool` | Si se envía ahora a los clientes, `hurtMarked`. |

Devuelve 0 si la operación se completa correctamente.

## live_entity_set

Establece un valor numérico modificable de una entidad. Escribir en un campo de solo lectura devuelve `unsupported`. Los campos a partir de `interested` admiten 0 o 1, o un número entero de su intervalo, y actúan como lo haría la IA del propio mob, que puede volver a cambiarlos en su siguiente tick. Dan los mismos errores que en `live_entity_get`, y `conflict` si otro plugin protege al mob o si antes tiene que hacer algo, como beber.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 337 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_set(uint64_t ctx, uint64_t entity, uint32_t what, double value);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, también la de un jugador. |
| `what` | [`enum:LiveField`](types.md#livefield) | Cuál. |
| `value` | `f64` | El nuevo valor, 0 o 1 para uno que es verdadero o falso. |

Devuelve 0 si la operación se completa correctamente.

## live_entity_read

Los datos guardados de una entidad, como los muestra `/data get entity`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 338 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_read(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, también la de un jugador. |

Resultado: `bytes`. Un compuesto NBT binario sin nombre.

## live_entity_write

Combina datos con los de una entidad, como `/data merge entity`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 339 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_write(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, que no puede ser la de un jugador. |
| `nbt` | `bytes` | Un compuesto NBT binario sin nombre. |

Devuelve 0 si la operación se completa correctamente.

## live_entity_kept

Lo que conserva el plugin en una entidad. En una entidad de un tipo propio es lo que hay en el nivel superior de su NBT, también si viene de `/summon`, de estructuras o de chunks guardados, salvo lo que guarda toda entidad y los valores de sus datos sincronizados.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 340 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_kept(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, también la de un jugador. |

Resultado: `bytes`. El compuesto NBT binario sin nombre que puso `live_entity_keep`, o nada.

## live_entity_keep

Conserva datos propios del plugin en una entidad. Se guardan con ella: en el nivel superior de su NBT si es de un tipo del plugin, y en los demás casos bajo `calcite:` y el ID del plugin en sus datos personalizados, `data`. En una entidad propia, las claves que guarda toda entidad también van bajo `data`, y se omiten las que se llaman como sus datos sincronizados, porque esos los cambia `live_entity_slot`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 341 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_keep(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, también la de un jugador. |
| `nbt` | `bytes` | Un compuesto NBT binario sin nombre, o nada para no conservar nada. |

Devuelve 0 si la operación se completa correctamente.

## live_entity_client

Lo que recibe un cliente de una entidad de un tipo del plugin cuando empieza a verla, después de los paquetes de la propia entidad, a partir de ahora. No se guarda. Los jugadores que están cerca de una entidad nueva la ven en cuanto `live_entity_spawn` la añade: envía tú la carga útil a esos, `live_watchers`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 342 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_client(uint64_t ctx, uint64_t entity, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad. |
| `channel` | `str` | El canal de carga útil personalizada por el que se envía. |
| `payload` | `bytes` | La carga útil. |

Devuelve 0 si la operación se completa correctamente.

## live_entity_slot

Cambia una ranura de datos sincronizados de una entidad de un tipo del plugin.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 343 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_slot(uint64_t ctx, uint64_t entity, uint32_t slot, const uint8_t* value_ptr, size_t value_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad. |
| `slot` | `u32` | El lugar de la ranura en el `data` del tipo de entidad, desde 0. |
| `value` | `bytes` | El valor, escrito como el códec de la ranura lo escribe en la red. |

Devuelve 0 si la operación se completa correctamente.

## live_entity_hurt

Hace daño a una entidad, como `hurtServer`. Los manejadores de `entity_damage` de otros plugins pueden cambiarlo o cancelarlo, si sus protecciones no lo rechazan antes. Una entidad de un tipo de un plugin recibe en su lugar su callback `hurt`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 344 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_hurt(uint64_t ctx, uint64_t entity, const uint8_t* damage_ptr, size_t damage_len, float amount, uint64_t source, uint64_t direct);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, también la de un jugador. |
| `damage` | `str` | El ID del tipo de daño. |
| `amount` | `f32` | Cuánto daño. |
| `source` | [`handle:entity`](README.md#handles) | Quién está detrás, o 0. Puede ser un identificador nulo. |
| `direct` | [`handle:entity`](README.md#handles) | Lo que la golpeó, o 0. Puede ser un identificador nulo. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_entity_ride

Hace que una entidad monte otra, como `startRiding`. False si no lo hizo, también cuando otro plugin protege a alguna de las dos. Bajarse se puede incluso allí.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 345 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_ride(uint64_t ctx, uint64_t entity, uint64_t vehicle, uint32_t force);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, también la de un jugador. |
| `vehicle` | [`handle:entity`](README.md#handles) | Lo que monta, o 0 para bajarse. Puede ser un identificador nulo. |
| `force` | `bool` | Si puede hacerlo aunque por sí misma no pudiera. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_entity_riders

Las entidades que montan una, en su orden.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 346 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_riders(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad. |

Resultado: `bytes`. Sus identificadores, cada uno un `u64` little-endian.

## live_entity_stack

Lo que una entidad sostiene o lleva puesto, o la pila que es o muestra.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 347 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_stack(uint64_t ctx, uint64_t entity, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad. |
| `slot` | [`enum:LiveSlot`](types.md#liveslot) | Dónde está. |

Resultado: `bytes`. La pila, o nada.

## live_entity_stack_set

Cambia lo que una entidad sostiene o lleva puesto, o la pila que es o muestra. Quienes la ven lo reciben al instante.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 348 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_stack_set(uint64_t ctx, uint64_t entity, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad. |
| `slot` | [`enum:LiveSlot`](types.md#liveslot) | Dónde está. |
| `stack` | `bytes` | La pila, o nada. |

Devuelve 0 si la operación se completa correctamente.

## live_watchers

Los jugadores que ven una entidad.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 349 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_watchers(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad. Un jugador se ve a sí mismo. |

Resultado: `bytes`. Sus identificadores, cada uno un `u64` little-endian.

## live_chunk_watchers

Los jugadores que ven un chunk.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 350 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_chunk_watchers(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `chunk_x` | `i32` | La coordenada X del chunk. |
| `chunk_z` | `i32` | La coordenada Z del chunk. |

Resultado: `bytes`. Sus identificadores, cada uno un `u64` little-endian.

## live_player

Un jugador tal como está ahora.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 351 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_player(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |

Resultado: [`layout:LivePlayer`](types.md#liveplayer). El jugador.

## live_player_stack

Una pila del inventario de un jugador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 352 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_player_stack(uint64_t ctx, uint64_t player, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `slot` | `u32` | La ranura: de 0 a 35 el inventario, con la barra rápida primero, de 36 a 39 pies, piernas, pecho y cabeza, 40 la mano secundaria. |

Resultado: `bytes`. La pila, o nada.

## live_player_stack_set

Cambia una pila del inventario de un jugador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 353 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_player_stack_set(uint64_t ctx, uint64_t player, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `slot` | `u32` | La ranura, como en `live_player_stack`. |
| `stack` | `bytes` | La pila, o nada. |

Devuelve 0 si la operación se completa correctamente.

## live_player_give

Pone una pila en el inventario de un jugador, `Inventory.add`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 354 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_player_give(uint64_t ctx, uint64_t player, const uint8_t* stack_ptr, size_t stack_len, uint32_t drop, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `stack` | `bytes` | La pila de objetos. |
| `drop` | `bool` | Si lo que no cabe se suelta a sus pies. |

Resultado: `bytes`. Lo que no cupo y no se soltó, una pila, o nada.

## live_player_cooldown

Lee y cambia cuánto tiempo no puede usar un jugador un objeto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 355 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_player_cooldown(uint64_t ctx, uint64_t player, uint32_t item, int32_t ticks);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `item` | `u32` | El ID en ejecución del objeto. |
| `ticks` | `i32` | Durante cuántos ticks a partir de ahora, o -1 para dejarlo como está. `bad_argument` si el final queda fuera del rango del reloj. |

Devuelve la cantidad. Los ticks que quedaban antes de la llamada.

## live_player_grant

Concede a un jugador un criterio de un avance.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 356 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_player_grant(uint64_t ctx, uint64_t player, const uint8_t* advancement_ptr, size_t advancement_len, const uint8_t* criterion_ptr, size_t criterion_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `advancement` | `str` | El ID del avance. |
| `criterion` | `str` | El criterio, o nada para todos. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_player_stat_add

Suma a una estadística de un jugador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 357 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_player_stat_add(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len, int32_t amount);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `kind` | `str` | El tipo de la estadística, como `minecraft:used`. |
| `name` | `str` | Lo que cuenta, como `minecraft:stick`. |
| `amount` | `i32` | Cuánto se suma. |

Devuelve 0 si la operación se completa correctamente.

## live_player_using

Hace que un jugador empiece o deje de usar lo que sostiene, durante el tiempo de uso del objeto, o hasta que el plugin lo pare si el objeto no tiene un tiempo propio.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 358 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_player_using(uint64_t ctx, uint64_t player, uint32_t hand, uint32_t on);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `hand` | `u32` | 0 la mano principal, 1 la secundaria. |
| `on` | `bool` | Si empieza. |

Devuelve 0 si la operación se completa correctamente.

## live_menu_open

Abre un menú del plugin para un jugador y cierra el que tenía abierto. `unsupported` si se da un título y su cliente no conoce el tipo de menú. Lo que hace el jugador en él llega como las llamadas live `menu_click`, `menu_button` y `menu_close`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 359 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_menu_open(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `menu` | [`handle:registry_entry`](README.md#handles) | El tipo de menú. |
| `title` | `bytes` | El título, un componente de texto NBT binario sin nombre. Nada para no enviar ningún paquete, si el plugin envía el suyo. |

Devuelve la cantidad. El número de la ventana.

## live_menu_slots

Indica todo lo que hay en el menú del plugin que tiene abierto un jugador. Al cliente se le envía lo que no tiene.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 360 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_menu_slots(uint64_t ctx, uint64_t player, const uint8_t* stacks_ptr, size_t stacks_len, const uint8_t* carried_ptr, size_t carried_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `stacks` | `bytes` | La pila de cada ranura, precedida de su longitud como `u32` little-endian. |
| `carried` | `bytes` | La pila del cursor, o nada. |

Devuelve 0 si la operación se completa correctamente.

## live_menu_slot

Envía una pila del menú del plugin que tiene abierto un jugador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 361 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_menu_slot(uint64_t ctx, uint64_t player, int32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `slot` | `i32` | La ranura, o -1 para el cursor. |
| `stack` | `bytes` | La pila, o nada. |

Devuelve 0 si la operación se completa correctamente.

## live_menu_number

Envía uno de los números del menú del plugin que tiene abierto un jugador, `ContainerData`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 362 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_menu_number(uint64_t ctx, uint64_t player, uint32_t index, int32_t value);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `index` | `u32` | Cuál. |
| `value` | `i32` | El número, de -32768 a 32767. |

Devuelve 0 si la operación se completa correctamente.

## live_menu_close

Cierra el menú del plugin que tiene abierto un jugador, sin la llamada live `menu_close`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 363 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_menu_close(uint64_t ctx, uint64_t player);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |

Devuelve 0 si la operación se completa correctamente.

## live_container

El contenedor del bloque de una posición, como un cofre, con las dos mitades si es doble. Da `not_found` si no hay ninguno. También sirve para un bloque de otro plugin cuya definición tiene `container` y `container_shared`: responde la instancia de ese plugin, igual que a una tolva. Da el número de ranuras. Da `not_found` para un contenedor del propio plugin y para el de otro mientras este plugin responde a una llamada así. Llegar a los contenedores de otro plugin está disponible desde la API de plugin 1.64; quien llame y admita servidores anteriores debe comprobar primero que `abi_version()` sea al menos `0x10040` (1.64). Esta y las demás llamadas para contenedores dan `budget_exceeded` si se agotó el tiempo del tick para otros plugins, así que no se preguntó al otro, y `service_failed` si se le preguntó y falló. Un plugin con una `api_version` inferior a 1.138 recibe `not_found` en ambos casos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 364 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_container(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Devuelve la cantidad. El número de ranuras.

## live_container_read

Lo que hay en las ranuras de un contenedor.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 365 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_container_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `bytes`. Por cada ranura con una pila, su número y la longitud de la pila como `u32` little-endian, y después la pila.

## live_container_set

Cambia una ranura de un contenedor y avisa a lo que lo observa. `conflict` si otro plugin lo protege, o protege cualquiera de las mitades de un cofre doble. Da `service_failed` si el plugin dueño del contenedor no pudo recibir la pila, aunque puede haberla guardado antes de fallar.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 366 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_container_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `slot` | `u32` | La ranura. |
| `stack` | `bytes` | La pila, o nada. |

Devuelve 0 si la operación se completa correctamente.

## live_container_side

Las ranuras de un contenedor a las que se llega desde un lado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 367 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_container_side(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `side` | `u32` | El lado: 0 abajo, 1 arriba, 2 norte, 3 sur, 4 oeste, 5 este. |

Resultado: `bytes`. El número de cada ranura, como `u32` little-endian.

## live_container_may

Si una pila puede ponerse en una ranura de un contenedor o sacarse de ella.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 368 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_container_may(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len, uint32_t side, uint32_t take);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `slot` | `u32` | La ranura. |
| `stack` | `bytes` | La pila de objetos. |
| `side` | `u32` | El lado por el que pasa, o 6 si no es por ninguno. |
| `take` | `bool` | Si se saca. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_tag

Lo que contiene una etiqueta.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 369 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_tag(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `registry` | `str` | El registro, como `minecraft:item`. |
| `tag` | `str` | El ID de la etiqueta, sin `#`. |

Resultado: `bytes`. El ID en ejecución de cada entrada, como `u32` little-endian, en el orden de la etiqueta.

## live_resources

Los archivos de los paquetes de datos en una carpeta y en las que hay dentro.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 370 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_resources(uint64_t ctx, const uint8_t* folder_ptr, size_t folder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `folder` | `str` | La carpeta dentro de cada espacio de nombres, como `recipe` o `recipe/crafting`. |

Resultado: `bytes`. El ID de cada archivo con su carpeta y su extensión, como `create:recipe/crafting/shaft.json`, cada uno terminado en un byte cero, ordenados.

## live_resource

Un archivo de los paquetes de datos, como lo da el paquete de mayor prioridad que lo tiene.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 371 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_resource(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `id` | `str` | El archivo, con el nombre que le da `live_resources`. |

Resultado: `bytes`. Su contenido.

## live_item

Los componentes predeterminados de un objeto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 372 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_item(uint64_t ctx, uint32_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `item` | `u32` | El ID en ejecución del objeto. |

Resultado: `bytes`. Un compuesto NBT binario sin nombre con cada componente por su ID, como los escriben los paquetes de datos.

## live_burn_time

Cuánto arde un objeto como combustible de un horno, 0 si no arde.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 373 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_burn_time(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `stack` | `bytes` | La pila de objetos. |

Devuelve la cantidad. Los ticks.

## live_act

Hace lo que haría un jugador con una pila en la mano, sin jugador: la usa, o rompe un bloque o golpea a una entidad con ella. De los otros plugins solo se pregunta a los manejadores de `entity_damage` y `entity_heal`, y lo que sus protecciones niegan a los plugins queda como está: entonces responde 0 y la pila como estaba. No da estadísticas ni progresos, lo que mata no da experiencia y no estorba a un bloque que coloca. El bloque de un plugin que usa o rompe no recibe `use`, `before_break` ni `break`. Un uso que lleva tiempo, como comer o tensar un arco, solo empieza: responde 1 y la pila como estaba. Lo que suelta un bloque roto o una criatura muerta queda en el mundo, y `living_drops` llega después de la llamada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 374 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_act(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `act` | [`layout:LiveAct`](types.md#liveact) | Qué se hace, dónde y quién. |
| `stack` | `bytes` | La pila de la mano principal, o nada. |

Resultado: `bytes`. El resultado: 1 como `u32` little-endian si hizo algo, y si no 0, la pila que queda en la mano precedida de su longitud y, del mismo modo, cada pila que habría ido al inventario del jugador.

## live_stack_encode

Una pila como la escriben los paquetes del juego, `ItemStack.OPTIONAL_STREAM_CODEC`, para una carga útil que contiene una.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 375 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_stack_encode(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `stack` | `bytes` | La pila de objetos. |

Resultado: `bytes`. Los bytes de la pila en un paquete.

## live_stack_decode

Lee una pila como la escriben los paquetes del juego. `bad_argument` si los bytes no empiezan con una.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 376 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_stack_decode(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `data` | `bytes` | Los bytes, que pueden seguir después de la pila. |

Resultado: `bytes`. Cuántos bytes ocupó la pila como `u32` little-endian, y después la pila.

## live_stack_json

Lee una pila de JSON como la escriben los paquetes de datos, por ejemplo el resultado de una receta: `id`, `count` y `components`. `bad_argument` si no se puede leer.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 377 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_stack_json(uint64_t ctx, const uint8_t* json_ptr, size_t json_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `json` | `str` | El JSON. |

Resultado: `bytes`. La pila de objetos.

## live_may_build

Si un jugador puede cambiar el bloque de una posición del mundo en el que está, `mayInteract`: está fuera de la protección del punto de aparición, o es operador, está dentro del borde del mundo, y ningún `world_guards_set` de un plugin le impide construir o romper ahí. Su modo de juego no cuenta: para eso está `live_may_use`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 378 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_may_build(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_craft

Busca qué produce una cuadrícula de fabricación, también con las recetas especiales del juego: fuegos artificiales, tintes, reparaciones y similares. `not_found` si no produce nada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 379 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_craft(uint64_t ctx, uint64_t world, uint32_t width, uint32_t height, const uint8_t* grid_ptr, size_t grid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cuyos mapas lee la receta de un mapa. |
| `width` | `u32` | La anchura de la cuadrícula, de 1 a 16. |
| `height` | `u32` | Su altura, de 1 a 16. |
| `grid` | `bytes` | Sus pilas fila a fila, cada una precedida de su longitud como `u32` little-endian. |

Resultado: `bytes`. El ID de la receta precedido de su longitud como `u32` little-endian; después, del mismo modo, lo que produce, y después lo que deja una fabricación en cada ranura de la cuadrícula en lugar del objeto que tomó, nada si simplemente se gasta.

## live_player_stacks

Todas las pilas del inventario de un jugador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 380 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_player_stacks(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |

Resultado: `bytes`. Las pilas de las ranuras 0 a 40, con la numeración de `live_player_stack`, cada una precedida de su longitud como `u32` little-endian.

## live_block_shape

En qué se convertiría un estado de bloque en una posición cuando cambia de forma el bloque de uno de sus lados, `updateShape`. No se pone nada, aunque el estado puede programar allí un tick como lo haría de verdad.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 381 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_block_shape(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint32_t side);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `state` | `u32` | El estado de bloque. |
| `side` | `u32` | El lado en el que está el bloque vecino: 0 abajo, 1 arriba, 2 norte, 3 sur, 4 oeste, 5 este. |

Devuelve la cantidad. El estado de bloque en que se convierte.

## live_block_entity_client

Lo que reciben los clientes de cualquier entidad de bloque, `getUpdateTag`, con su `id`. `not_found` si no hay ninguna.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 382 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_block_entity_client(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `bytes`. Un compuesto NBT sin nombre.

## live_portal_exit

A dónde lleva el bloque de un portal del Nether a lo que entra por él. Para ello el servidor carga chunks y crea el portal del otro lado si no lo hay, algo que no puede hacer durante una llamada: la primera llamada responde `conflict` y hace que se busque al terminar el tick, antes de `tick_end`, y la misma llamada lo responde durante los 100 ticks siguientes. `not_found` si no lleva a ninguna parte.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 383 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_portal_exit(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo en el que está el portal. |
| `x` | `i32` | La X del bloque del portal. |
| `y` | `i32` | Su Y. |
| `z` | `i32` | Su Z. |
| `side` | `u32` | Hacia dónde mira lo que entra: 2 norte, 3 sur, 4 oeste, 5 este. |

Resultado: [`layout:LivePortalExit`](types.md#liveportalexit). Por dónde sale.

## live_entity_effect

Da un efecto a una entidad viva al instante, también a un jugador, `addEffect`, o le quita uno o todos, `removeEffect` y `removeAllEffects`: devuelve si eso cambió sus efectos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 384 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_effect(uint64_t ctx, uint64_t entity, const uint8_t* effect_ptr, size_t effect_len, int32_t ticks, int32_t amplifier, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad. |
| `effect` | `str` | El ID del efecto, o nada para todos cuando `ticks` es 0. |
| `ticks` | `i32` | Cuánto dura, -1 para siempre, o 0 para quitarlo. |
| `amplifier` | `i32` | Su nivel menos uno, de 0 a 255. |
| `flags` | `u32` | Bits: 1 ambiental, como el de un faro, 2 partículas, 4 un icono. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_fluid_tick

Programa un tick del fluido que hay en una posición, o quita los ticks de fluido que esperan ahí. No pasa nada si no hay un fluido que pueda hacer tick. `conflict` si lo protege otro plugin, salvo que el bloque que hay ahí sea del propio plugin.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 385 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_fluid_tick(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, int32_t delay);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `delay` | `i32` | Dentro de cuántos ticks, o -1 para quitar los que esperan. |

Devuelve 0 si la operación se completa correctamente.

## live_scores

Las puntuaciones de un objetivo del marcador. `not_found` si no existe ese objetivo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 386 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_scores(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `objective` | `str` | El nombre del objetivo. |

Resultado: `bytes`. Su título como componente de texto NBT sin nombre, precedido de su longitud como `u32` little-endian; después, por cada puntuación, de quién es, el nombre de un jugador o el UUID de una entidad, precedido de su longitud del mismo modo, y la puntuación como `i32` little-endian.

## live_objective_add

Añade un objetivo del marcador: false si ya hay uno con ese nombre, que queda como está. `not_found` para un criterio desconocido.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 387 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_objective_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* criterion_ptr, size_t criterion_len, const uint8_t* title_ptr, size_t title_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | Su nombre. |
| `criterion` | `str` | Lo que cuenta, `dummy` para lo que solo se cambia a mano. |
| `title` | `bytes` | Su título, un componente de texto NBT sin nombre, o nada para su nombre. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_score_set

Cambia una puntuación. `not_found` si no existe ese objetivo, `conflict` para uno cuyo criterio cuenta el propio juego, como `health`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 388 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_score_set(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len, int32_t value);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `objective` | `str` | El nombre del objetivo. |
| `holder` | `str` | De quién es la puntuación: el nombre de un jugador o cualquier otro texto. |
| `value` | `i32` | La puntuación. |

Devuelve 0 si la operación se completa correctamente.

## live_player_stat_value

Lee una estadística de un jugador, 0 para una que nunca contó. `not_found` para una desconocida.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 389 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_player_stat_value(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `kind` | `str` | El tipo de la estadística, `minecraft:custom` o `minecraft:used` por ejemplo. |
| `name` | `str` | Lo que cuenta. |

Devuelve la cantidad. Cuánto cuenta.

## live_text_resolve

Sustituye las puntuaciones, los selectores y el NBT de un componente de texto por aquello que representan, `ComponentUtils.resolve`, como haría un bloque de comandos en una posición. `bad_argument` si alguno no se puede leer.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 390 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_text_resolve(uint64_t ctx, uint64_t world, const uint8_t* text_ptr, size_t text_len, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `text` | `bytes` | El texto, un componente de texto NBT sin nombre. |
| `x` | `i32` | La X del bloque para el que es. |
| `y` | `i32` | Su Y. |
| `z` | `i32` | Su Z. |

Resultado: `bytes`. El texto, un componente de texto NBT sin nombre.

## live_entity_level

Lleva una entidad a una posición de otro mundo, `teleportTo`, también a un jugador, bajándola de lo que monta y con todo lo que la monta. Después no puede usar un portal durante un rato, `setPortalCooldown`. `not_found` si el chunk de allí no está completamente cargado, y `conflict` si un plugin rechaza el teletransporte de un jugador o la entidad ya está en ese mundo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 391 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_level(uint64_t ctx, uint64_t entity, uint64_t world, const uint8_t* at_ptr, size_t at_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad. |
| `world` | [`handle:world`](README.md#handles) | El otro mundo. |
| `at` | [`layout:Location`](types.md#location) | A dónde. Su `world` no se lee. |

Resultado: [`handle:entity`](README.md#handles). La entidad allí. No uses más el identificador que tenía: queda obsoleto, salvo el de un jugador.

## live_entity_box

Cambia la caja de una entidad de un tipo del plugin, `setBoundingBox`. Se mueve con la entidad, sin cambiar respecto a su posición, hasta que se vuelva a cambiar. Lo que busca entidades en una caja solo la encuentra si su posición está a 2 bloques o menos de las secciones de 16 bloques que toca la caja, como en vanilla. No se guarda.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 392 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_box(uint64_t ctx, uint64_t entity, const uint8_t* box_ptr, size_t box_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad. |
| `box` | [`layout:Aabb`](types.md#aabb) | La caja, en el mundo, de 33 554 432 bloques como máximo. |

Devuelve 0 si la operación se completa correctamente.

## live_entity_seat

Fija dónde están los pies de un pasajero en una entidad de un tipo del plugin, en lugar de su asiento. Uno que ya la monta está ahí al instante, y en cada tick desde entonces, hasta que se vuelva a fijar o el pasajero se baje. Fíjalo antes de `live_entity_ride` para uno que está a punto de montarla.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 393 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_seat(uint64_t ctx, uint64_t vehicle, uint64_t rider, const uint8_t* offset_ptr, size_t offset_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `vehicle` | [`handle:entity`](README.md#handles) | Lo que monta o está a punto de montar. |
| `rider` | [`handle:entity`](README.md#handles) | El pasajero, también un jugador. |
| `offset` | [`layout:Vec3`](types.md#vec3) | Desde la posición del vehículo hasta los pies del pasajero, sin girar con el vehículo y sin restar nada por la forma en que se sujeta el pasajero. |

Devuelve 0 si la operación se completa correctamente.

## live_entity_held

A qué altura sobre sus pies sujeta a una entidad aquello que monta, `getVehicleAttachmentPoint`, girado como ella: un asiento menos esto es donde están sus pies.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 394 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_held(uint64_t ctx, uint64_t rider, uint64_t vehicle, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `rider` | [`handle:entity`](README.md#handles) | El pasajero, también un jugador. |
| `vehicle` | [`handle:entity`](README.md#handles) | Lo que monta o va a montar. |

Resultado: [`layout:Vec3`](types.md#vec3). Cuánto.

## live_entity_spawn_data

Lo que reciben los clientes que conocen el tipo en lugar de `add_entity` cuando empiezan a ver una entidad de un tipo del plugin: una carga útil personalizada cuyo cuerpo es el de `add_entity`, con el ID de la entidad primero, seguido de la carga útil dada aquí. No se guarda. Los jugadores cercanos a una entidad que añade `live_entity_spawn` reciben sus paquetes al terminar la llamada live, antes de cualquier carga útil que envíe esa llamada, así que fíjalo justo después. A quienes ya la ven no se les envía nada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 395 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_spawn_data(uint64_t ctx, uint64_t entity, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len, uint32_t when_seen);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad. |
| `channel` | `str` | El canal de carga útil personalizada, o nada para volver a `add_entity`. |
| `payload` | `bytes` | Lo que sigue al cuerpo de `add_entity`. |
| `when_seen` | `bool` | Si se pide la carga útil con la llamada live `entity_seen` cada vez que un jugador empieza a verla. La que se da aquí es entonces solo para quienes empiecen antes de que termine esta llamada live, y puede ser nada. |

Devuelve 0 si la operación se completa correctamente.

## live_entity_numbered

La entidad con un ID de red en un mundo, también la de un jugador, `Level.getEntity`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 396 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_numbered(uint64_t ctx, uint64_t world, int32_t id, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `id` | `i32` | El ID de red. |

Resultado: [`handle:entity`](README.md#handles). La entidad.

## live_entity_extra

Da a una entidad que no es del plugin un valor sincronizado además de los que tiene su clase en vanilla, como el `defineId` propio de un mod, o lo vuelve a cambiar. Sale en un paquete aparte al terminar el tick, si el valor cambió, hacia quienes ven la entidad, también el jugador del que sea, y hacia quienes la vean más tarde. Solo lo reciben los clientes que tienen los tipos de entidad, objetos o bloques del plugin. No se guarda, y una entidad que va a otro mundo es otra distinta.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 397 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_extra(uint64_t ctx, uint64_t entity, uint32_t place, uint32_t serializer, const uint8_t* value_ptr, size_t value_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, también la de un jugador. |
| `place` | `u32` | Cuál: 0 es el primero después del último que tiene su clase en vanilla. |
| `serializer` | `u32` | El ID de red de su serializador, con la numeración de los clientes. |
| `value` | `bytes` | El valor como lo escribe su serializador, o nada para no enviarlo más. Quienes ya lo recibieron lo conservan. |

Devuelve 0 si la operación se completa correctamente.

## live_entity_watch

Pide más llamadas live sobre las entidades de vanilla de un tipo: de una criatura, una vagoneta o una barca, o de los objetos. Vale hasta que termina la instancia. `entity_load` llega también para las que ya están ahí, cuando termina esta llamada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 398 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_watch(uint64_t ctx, uint64_t kind, uint32_t what);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | El tipo de entidad, uno de los de vanilla. |
| `what` | `u32` | Bits de `LiveWatch`, o 0 para ninguno. |

Devuelve 0 si la operación se completa correctamente.

## live_block_projectile

Hace que un bloque de vanilla reaccione al proyectil que lo golpea, `onProjectileHit`, como una campana que suena o una flor de coro que se rompe: devuelve si el bloque es de los que reaccionan a un proyectil. Del proyectil se leen su velocidad, si arde y su tipo. No se avisa a ningún plugin, ni con `projectile_hit` ni con una función de retorno.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 399 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_block_projectile(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, const uint8_t* at_ptr, size_t at_len, uint64_t projectile, uint64_t owner);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | La X del bloque. |
| `y` | `i32` | Su Y. |
| `z` | `i32` | Su Z. |
| `side` | `u32` | El lado que golpeó: 0 abajo, 1 arriba, 2 norte, 3 sur, 4 oeste, 5 este. |
| `at` | [`layout:Vec3`](types.md#vec3) | Dónde golpeó. |
| `projectile` | [`handle:entity`](README.md#handles) | El proyectil, en ese mundo. |
| `owner` | [`handle:entity`](README.md#handles) | De quién es, `getOwner`, o 0. Puede ser un identificador nulo. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_entity_attacked

Hace lo que viene después de que una entidad viva haga daño a otra, aparte del daño: el atacante pasa a ser quien la hirió por última vez, `setLastHurtMob`, así que sus lobos domesticados van a por ella, y lo que lleva la víctima y lo que sostiene el atacante hacen lo que hacen entonces sus encantamientos, `EnchantmentHelper.doPostAttackEffects`, como las espinas que devuelven el daño. Llámala después de `live_entity_hurt` si esta respondió 1.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 400 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_attacked(uint64_t ctx, uint64_t victim, uint64_t attacker, uint64_t direct, const uint8_t* damage_ptr, size_t damage_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `victim` | [`handle:entity`](README.md#handles) | Quién recibió el daño. |
| `attacker` | [`handle:entity`](README.md#handles) | Quién está detrás, o 0. Puede ser un identificador nulo. |
| `direct` | [`handle:entity`](README.md#handles) | Lo que lo causó, como un proyectil, en el mundo de la víctima, o 0 si es el propio atacante. Puede ser un identificador nulo. |
| `damage` | `str` | El ID del tipo de daño. |

Devuelve 0 si la operación se completa correctamente.

## live_entity_event

Envía un evento de una entidad a quienes la ven, también al jugador del que sea, `broadcastEntityEvent`: 46 para las partículas de un teletransporte, por ejemplo. Solo los clientes hacen algo con él.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 401 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_event(uint64_t ctx, uint64_t entity, uint32_t event);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad. |
| `event` | `u32` | El número del evento, de 0 a 127. |

Devuelve 0 si la operación se completa correctamente.

## live_tree

En qué se convertiría un brote ahí, sin hacerlo crecer: su árbol crece en un mundo propio, con el bloque de debajo del brote (tierra para cualquiera de `#minecraft:dirt`) en todo lo que hay por debajo, con los brotes de su tipo entre los 8 de alrededor a su lado y con aire en el resto, y usa el azar del mundo, que continúa como si hubiera crecido. No se pone podzol en ninguna parte. La primera llamada en un mundo tarda más, porque crea lo que hace crecer los árboles.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 402 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_tree(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | La X del brote. |
| `y` | `i32` | Su Y. |
| `z` | `i32` | Su Z. |
| `state` | `u32` | El ID en ejecución de su estado de bloque. |

Resultado: `bytes`. Cada bloque que puso el árbol, tal como quedó: su X, Y y Z desde el brote, cada una un `i32` little-endian, y su estado, un `u32` little-endian. Aire donde estaban los brotes de los que creció. Nada si no creció ninguno.

## live_entity_through

Deja pasar a una entidad a través de un bloque, con el que entonces no choca. Es un solo bloque a la vez, y no se guarda.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 403 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_through(uint64_t ctx, uint64_t entity, int32_t x, int32_t y, int32_t z, uint32_t on);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, también la de un jugador. |
| `x` | `i32` | La X del bloque. |
| `y` | `i32` | Su Y. |
| `z` | `i32` | Su Z. |
| `on` | `bool` | False para ningún bloque, dondequiera que estuviera el anterior. |

Devuelve 0 si la operación se completa correctamente.

## live_dispense

Dispensa una unidad de una pila como lo haría allí un dispensador, según el `minecraft:dispense_behavior` del objeto, sin dispensador: con su sonido y su humo. `not_found` si los chunks de alrededor no están cargados, y `conflict` si otro plugin protege el lugar de delante. No se pregunta por los objetos del propio plugin.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 404 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_dispense(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | La X del dispensador. |
| `y` | `i32` | Su Y. |
| `z` | `i32` | Su Z. |
| `state` | `u32` | El ID en ejecución de su estado de bloque, cuyo `facing` indica la dirección. |
| `stack` | `bytes` | La pila de objetos. |

Resultado: `bytes`. La pila tal como queda: con una unidad menos, desgastada, convertida en otra cosa, o como estaba si no pasó nada. Lo que deja además, como un cubo vacío de varios, sale despedido por delante.

## live_entity_block_effects

Hace que los bloques actúen sobre una entidad propia del plugin, `applyEffectsFromBlocks`, desde donde estaba al empezar su último tick hasta donde está: portales, telarañas, columnas de burbujas, nieve polvo, miel, placas de presión, cuerdas trampa, fuego y agua, y las funciones `inside` y `step_on` de los plugins. Si la mueve el plugin, una vez por tick después del movimiento. Un portal se la lleva en su siguiente tick. A una sin física no la afecta ninguno.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 405 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_block_effects(uint64_t ctx, uint64_t entity, uint32_t alive, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad. |
| `alive` | `bool` | Si cuenta como entidad viva, sobre las que actúan las placas de presión de piedra, los arbustos de bayas, las hogueras y los bloques de magma. |

Resultado: `bytes`. Lo que le haría daño, en orden: cada elemento es el ID en ejecución de un tipo de daño, un `u32` little-endian, y cuánto, un `f32` little-endian. No recibe ese daño, y sus `fire_ticks` se ponen y se apagan pero no se descuentan: ambas cosas le corresponden al plugin.

## live_may_build_as

`live_may_build` para alguien que no tiene por qué estar en el servidor, por su UUID: si es operador, o la posición está fuera de la protección del punto de aparición, y dentro del borde y de la altura del mundo, donde ningún `world_guards_set` de un plugin le impide construir o romper.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 406 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_may_build_as(uint64_t ctx, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, int32_t x, int32_t y, int32_t z);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Su UUID. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_block_boxes

Da a un bloque del plugin cajas propias donde está, en lugar de `collision` y `outline` de su estado: lo que se mueve se detiene en ellas, los proyectiles las golpean y las líneas que siguen contornos, también las de `live_clip`, se encuentran con ellas. Si el estado tiene un `collision` vacío, son solo su `outline` y no detienen nada que se mueva, tampoco los proyectiles. Para un bloque cuya definición tiene `own_shape`; si no, `unsupported`. Desaparecen con el bloque, su entidad de bloque o su chunk, y no se guardan ni se envían a los clientes: ponlas cuando se cargue la entidad de bloque y cuando cambie lo que las decide. Lo que se apoya en el bloque o cuelga de él sigue dependiendo de su `support`. `not_found` si el chunk no está cargado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 407 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_block_boxes(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* boxes_ptr, size_t boxes_len, uint32_t set);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `boxes` | `bytes` | Hasta 64 cajas, cada una `x0`, `y0`, `z0`, `x1`, `y1`, `z1` como `f32` little-endian en dieciseisavos de bloque, de -16 a 32. Ninguna para un bloque con el que nada se encuentra. |
| `set` | `bool` | False para volver a la forma de su estado, sin cajas. |

Devuelve 0 si la operación se completa correctamente.

## live_may_use

Si el modo de juego de un jugador le permite usar una pila en un bloque o romper el bloque con ella, `mayUseItemAt` y `blockActionRestricted`: siempre si puede construir, y si no, en modo aventura, cuando el `can_place_on` o el `can_break` de la pila incluye el bloque. Un espectador no rompe nada. La protección del punto de aparición y el borde del mundo son cosa de `live_may_build`. `not_found` si el chunk no está cargado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 408 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_may_use(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z, const uint8_t* stack_ptr, size_t stack_len, uint32_t breaks);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `x` | `i32` | La X del propio bloque, no del lugar de al lado. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `stack` | `bytes` | La pila, o nada para una mano vacía. |
| `breaks` | `bool` | Si es para romper el bloque; si no, para usar la pila en él. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_entity_swing

Balancea el brazo de un jugador, una criatura o un soporte para armaduras para quienes lo ven, `swing` con `SwingAnimation.DEFAULT`. Como en vanilla, no se envía nada mientras un balanceo anterior está en su primera mitad, ni para un jugador cuyo objeto en esa mano tiene `swings` en false. La fuerza de ataque del jugador no cambia. `bad_argument` para lo que no está vivo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 409 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_swing(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t to_self);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | De quién es el brazo. |
| `hand` | `u32` | La mano: 0 la principal, 1 la secundaria. |
| `to_self` | `bool` | Si se avisa también al cliente del propio jugador, para un balanceo que no empezó por sí mismo. No se lee para los demás. |

Devuelve 0 si la operación se completa correctamente.

## live_map

Lo que tiene un mapa. `not_found` para uno sin datos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 410 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_map(uint64_t ctx, int32_t map, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `map` | `i32` | Su ID, el `minecraft:map_id` de una pila. |

Resultado: [`layout:LiveMap`](types.md#livemap). El mapa.

## live_map_mark

Pone una marca en un mapa, o cambia la del plugin con esa clave: devuelve si se muestra, lo que ocurre a 63 píxeles o menos del centro del mapa. Una más lejana también se conserva. Se guarda con el mapa, también mientras el plugin no está, y se muestra mientras el plugin está cargado. Una copia que bloquea una mesa de cartografía también la tiene; una que amplía, no. A un cliente que no tiene una entrada para el tipo del plugin no se le envía. `not_found` para un mapa sin datos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 411 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_map_mark(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len, uint64_t kind, double x, double z, const uint8_t* label_ptr, size_t label_len, const uint8_t* data_ptr, size_t data_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `map` | `i32` | El ID del mapa. |
| `key` | `str` | La clave de la marca, de 1 a 256 bytes. Las claves de otros plugins van aparte. |
| `kind` | [`handle:registry_entry`](README.md#handles) | Su aspecto, una entrada de `map_decoration_type`, del plugin o de vanilla. |
| `x` | `f64` | La X en el mundo. |
| `z` | `f64` | La Z en el mundo. |
| `label` | `bytes` | El nombre que lleva debajo, un componente de texto NBT sin nombre, o nada. |
| `data` | `bytes` | Hasta 32 768 bytes propios del plugin, que devuelven `map_mark_check` y `live_map_mark_data`. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_map_unmark

Quita de un mapa una de las marcas del plugin: devuelve si había una con esa clave. `not_found` para un mapa sin datos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 412 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_map_unmark(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `map` | `i32` | El ID del mapa. |
| `key` | `str` | La clave de la marca. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_map_mark_data

Los bytes propios del plugin de una de sus marcas. `not_found` si el mapa no tiene esa marca, o no tiene datos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 413 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_map_mark_data(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `map` | `i32` | El ID del mapa. |
| `key` | `str` | La clave de la marca. |

Resultado: `bytes`. Lo último que recibió `live_map_mark`.

## live_data_fix

Actualiza un valor de una versión anterior del juego a la de esta, como hace el servidor con sus propias partidas. `kind` es `structure` para una plantilla de estructura completa, `DataFixTypes.STRUCTURE`, `text_component` para un texto, `block_state` para un estado de bloque, `Name` y `Properties`, o `item_stack` para una pila con lo que contiene. Un valor tan nuevo como esta versión vuelve igual que estaba, y también lo que solo conoce un mod. `not_found` para otro tipo, `bad_layout` si los bytes no son NBT y `bad_argument` si el valor no se puede leer como ese tipo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 418 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_data_fix(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* nbt_ptr, size_t nbt_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `kind` | `str` | `structure`, `text_component`, `block_state` o `item_stack`. |
| `nbt` | `bytes` | El valor, NBT sin nombre. |
| `version` | `i32` | La versión de datos con la que se guardó, `DataVersion`. |

Resultado: `bytes`. El valor como lo tiene esta versión, NBT sin nombre.

## live_block_placed

Hace lo que hace el bloque de una posición una vez colocado, `Block.setPlacedBy` sin nadie que lo colocara: la otra mitad de una cama o una puerta, el wither de un patrón completo, la línea de una cuerda trampa, la energía de un bloque de comandos. Llámala después de `live_block_set`. Un bloque que no tiene nada que hacer entonces no hace nada. `conflict` si otro plugin protege la posición.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 419 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_block_placed(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* stack_ptr, size_t stack_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `stack` | `bytes` | La pila con la que se coloca, o nada. |

Devuelve 0 si la operación se completa correctamente.

## live_guarded

Si lo que otros plugins protegen con `world_guards_set` impide que este plugin cambie una posición: el bloque, lo que contiene y las entidades que hay en él, lo que allí se niega a `live_block_set`, `live_container_set`, `live_entity_remove` y similares. Un plugin que mueve algo en dos llamadas pregunta antes; si no, lo que no pudo quitar lo da de todos modos. La mitad de un cofre doble cuenta como protegida si lo está cualquiera de las dos. Las protecciones del propio plugin no cuentan. Sus propias entidades, y lo que contienen sus propios bloques, puede cambiarlos aunque esto dé 2. El chunk no tiene que estar cargado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 421 | 1.22 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_guarded(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `u32`. 0 si ninguna protección impide al plugin cambiar nada en el mundo, así que no hace falta preguntar por otras posiciones antes de su próxima llamada; 1 si alguna lo impide, pero no aquí; 2 si alguna lo impide aquí.

## live_chunk_pause

Pausa un chunk, o lo reanuda, desde el inicio del siguiente tick del mundo. Un chunk en pausa sigue cargado y los jugadores pueden verlo, recorrerlo y modificarlo, pero sus entidades, entidades de bloque, ticks programados y ticks aleatorios se detienen, como más allá de la distancia de simulación. Nada de lo que hay en él, salvo los jugadores, recibe empujones, ni de lo que choca con ello ni de explosiones. Lo que va montado en algo sigue o se detiene con lo que lo lleva, pero los jugadores siempre siguen y pueden bajarse. No aparecen mobs, ni de forma natural ni como patrullas, phantoms, gatos, asedios o comerciantes ambulantes. Los mobs que ya están en él no desaparecen, pero siguen contando para los límites de mobs. Al reanudarlo, a sus ticks programados y a los enfriamientos de sus tolvas les queda el mismo tiempo que antes, aunque se haya guardado o descargado entretanto, y un tick programado durante la pausa espera su retraso completo. También funciona con un chunk que aún no está cargado. Un plugin puede tener en pausa hasta 65.536 chunks de cada mundo, cargados o no, y uno más da `budget_exceeded`. Un chunk continúa cuando ningún plugin lo tiene en pausa. Las protecciones de `world_guards_set` no impiden una pausa. Las pausas no se guardan. Se mantienen cuando falla una llamada del plugin y cuando se recarga, así que reanuda en `stop` lo que la versión nueva quizá no quiera en pausa. Terminan cuando el plugin se desactiva o se elimina.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 449 | 1.63 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_chunk_pause(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint32_t on);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `chunk_x` | `i32` | La coordenada X del chunk. |
| `chunk_z` | `i32` | La coordenada Z del chunk. |
| `on` | `bool` | `true` para pausarlo, `false` para reanudarlo. |

Devuelve 0 si la operación se completa correctamente.

## live_storage_read

Lee a través de un lado el almacenamiento de recursos de otros plugins en una posición, como la Transfer API de Fabric lee un `Storage<T>`. Solo se accede a un bloque cuya definición tenga `storage: 1b`, y su instancia responde `storage_read`. Da `not_found` si no hay almacenamiento de ese tipo o si se llegaría al almacenamiento de un tercer plugin, `budget_exceeded` si se agotó el tiempo del tick para otros plugins, así que no se preguntó a la instancia del bloque, y `service_failed` si se le preguntó y falló o respondió algo imposible. El almacenamiento del propio plugin y los bloques vanilla también dan `not_found`. Existe desde la API de plugins 1.69; quien admita servidores más antiguos debe comprobar antes que `abi_version()` sea al menos `0x10045`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 451 | 1.69 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_storage_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | El lado: 0 abajo, 1 arriba, 2 norte, 3 sur, 4 oeste, 5 este, o 6 para ninguno. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Lo que contiene el almacenamiento. |

Resultado: `bytes`. Cada vista a la que llega el lado, en orden: su longitud como `u32` little-endian, la longitud de su variante como `u32` little-endian, la variante, y su cantidad y capacidad como `i64` little-endian.

## live_storage_move

Pone un recurso en el almacenamiento de otros plugins en una posición, o lo saca de él, como `Storage.insert` y `Storage.extract` de la Transfer API de Fabric. Solo se accede a un bloque cuya definición tenga `storage: 1b`, y su instancia responde `storage_move`. Solo se mueve el mismo recurso con los mismos componentes. Con `simulate` verdadero no cambia nada y solo se responde cuánto se movería. Da `bad_argument` si la cantidad es negativa, el lado es mayor que 6, el tipo o el recurso es desconocido, la variante está mal formada o está vacía para un objeto o un fluido; `conflict` si se pide un movimiento real y otro plugin protege el bloque; `not_found` si no existe ese almacenamiento o si se llegaría al almacenamiento de un tercer plugin; `budget_exceeded` si se agotó el tiempo del tick para otros plugins, así que no se movió nada; y `service_failed` si se preguntó a la instancia del bloque y falló: puede haber movido el recurso antes, y no hay transacción que lo deshaga. Tras una llamada que sacó algo, las dos siguientes que ponen algo no se rechazan por el tiempo del tick, para que pueda ir a otro sitio o volver. El almacenamiento del propio plugin y los bloques vanilla dan `not_found`. Existe desde la API de plugins 1.69; quien admita servidores más antiguos debe comprobar antes que `abi_version()` sea al menos `0x10045`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 452 | 1.69 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_storage_move(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint32_t simulate, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | El lado: 0 abajo, 1 arriba, 2 norte, 3 sur, 4 oeste, 5 este, o 6 para ninguno. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Lo que contiene el almacenamiento. |
| `variant` | `bytes` | La variante del recurso: vacía para la energía; para un objeto o un fluido, su ID en tiempo de ejecución como `u32` little-endian y, si tiene componentes, un compuesto NBT binario sin nombre. |
| `amount` | `i64` | La cantidad máxima que se mueve: unidades de objetos, droplets de fluido o unidades de energía. |
| `take` | `bool` | Si se saca; si no, se pone. |
| `simulate` | `bool` | Si solo se informa de cuánto se movería. |

Resultado: `i64`. La cantidad movida, o la que se movería con `simulate`: unidades de objetos, droplets de fluido o unidades de energía.

## live_entity_swing_animation

Mueve el brazo de un ser vivo al instante. Sigue las reglas de `live_entity_swing` con la animación y la duración base que elijas.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 462 | 1.74 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_swing_animation(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t kind, int32_t duration, uint32_t to_self);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Un jugador, una criatura o un soporte para armaduras. |
| `hand` | `u32` | 0 para la mano principal, 1 para la secundaria. |
| `kind` | `u32` | 0 sin animación, 1 para un golpe, 2 para una estocada. |
| `duration` | `i32` | Duración base en ticks, como mínimo cero. |
| `to_self` | `bool` | Enviar la animación también al jugador que mueve el brazo. |

Devuelve 0 si la operación se completa correctamente.

## live_entity_get

Lee `fishing_max_distance`, `air_drag`, `default_gravity` y `gravity`, y desde la 1.175 también `sitting` y lo que hace un mob, es decir, `interested` y los campos siguientes. Devuelve `unsupported` para otros campos, valores de movimiento no disponibles o `sitting` en lo que no puede sentarse, `bad_argument` para campos desconocidos o que no tiene una entidad de su tipo y `stale_handle` si falta la entidad. Lo que hace un mob también puede dar `not_found` si su chunk no está cargado del todo, y `conflict` u `out_of_region` mientras una región lo está usando.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 465 | 1.78 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_get(uint64_t ctx, uint64_t entity, uint32_t what, double* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad. |
| `what` | [`enum:LiveField`](types.md#livefield) | Cuál. |

Resultado: `f64`. El número, 0 o 1 para uno que es verdadero o falso.

## live_entity_hurt_animation

Muestra la animación de impacto de inmediato, con los mismos destinatarios y dirección que `entity_hurt_animation`. No causa daño ni empuja a la entidad.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 467 | 1.79 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_hurt_animation(uint64_t ctx, uint64_t entity, float yaw, uint64_t viewer, uint32_t to_self);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | El jugador, mob o soporte para armaduras que parecerá recibir el golpe. |
| `yaw` | `f32` | Dirección del impacto en grados, en sentido horario desde el frente. Debe ser un valor finito. Solo la usa la cámara del jugador afectado. |
| `viewer` | [`handle:player`](README.md#handles) | Un destinatario, que puede ser el propio jugador afectado. Si se omite, lo ven todos los jugadores que siguen a la entidad salvo el afectado. Puede ser un identificador nulo. |
| `to_self` | `bool` | Mostrarlo también al jugador afectado, además del destinatario o de quienes siguen a la entidad. Se ignora para otras entidades. |

Devuelve 0 si la operación se completa correctamente.

## live_minecart_explode

Hace explotar una vagoneta con TNT de inmediato. Devuelve true si explota. La vagoneta determina la potencia. Si la mecha está encendida, se conservan los raíles y los bloques que los sostienen. Con `tnt_explodes` desactivado, no hay explosión y solo se retira la vagoneta si la mecha está encendida. Da `conflict` si una regla de protección lo rechaza, si la vagoneta ya está explotando, si en este tick pertenece a otra región o si su propio movimiento o su potencia no son finitos. Da `not_found` en un chunk que no está cargado del todo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 470 | 1.83 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_minecart_explode(uint64_t ctx, uint64_t cart, uint64_t igniter, double speed);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | Una vagoneta con TNT. |
| `igniter` | [`handle:entity`](README.md#handles) | A quién se atribuye el daño, o 0 para quien encendió la mecha. Puede ser un identificador nulo. |
| `speed` | `f64` | La velocidad en bloques por tick. A más velocidad, más fuerte es la explosión, hasta 5. Pasa -1 para usar la velocidad horizontal de la propia vagoneta. Otro valor negativo, o uno que no sea finito, da `bad_argument`. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_raider

Consulta la incursión actual de un asaltante cargado. Un cambio pendiente puede dar `conflict`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 471 | 1.84 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_raider(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Una bruja, un maldeano o un devastador. |

Resultado: [`layout:LiveRaider`](types.md#liveraider). El mundo y la participación del asaltante.

## live_raider_join

Une a un asaltante a la última oleada de una incursión, como hace el juego al reclutar. Nunca pasa a dirigir la oleada. Devuelve false si la incursión ya lo cuenta. Da `not_found` si no existe la incursión o si el chunk del asaltante o el del centro no está cargado del todo. Da `conflict` si una regla de protección lo rechaza, si otra incursión cuenta al asaltante, si la incursión ha terminado, no está activa o no es la más cercana en un radio de 96 bloques, si la regla `raids` está desactivada, si el asaltante está en otro mundo, no admite el reclutamiento o lleva más de 2400 ticks inactivo, o si una región lo está usando.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 472 | 1.84 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_raider_join(uint64_t ctx, uint64_t entity, uint64_t world, int32_t raid);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Un asaltante vivo. |
| `world` | [`handle:world`](README.md#handles) | El mundo al que pertenecen el asaltante y la incursión. |
| `raid` | `i32` | El ID de la incursión. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_raider_leave

Saca a un asaltante de su incursión sin atribuirle el mérito a nadie. Devuelve false si ninguna incursión lo contaba. Da `not_found` si su chunk no está cargado del todo, y `conflict` si una regla de protección en la posición del asaltante o en el centro de la incursión lo rechaza o si una región lo está usando.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 473 | 1.84 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_raider_leave(uint64_t ctx, uint64_t entity, uint32_t may_rejoin);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Un asaltante vivo. |
| `may_rejoin` | `bool` | Si se le puede volver a reclutar. Con true, una incursión cercana puede recuperarlo en menos de un segundo. También se aplica a un asaltante que no está en una incursión. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_player_hook

Busca el anzuelo actual del jugador en este mundo. Devuelve `not_found` si no ha lanzado la caña.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 476 | 1.87 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_player_hook(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El pescador. |

Resultado: [`handle:entity`](README.md#handles). El anzuelo de este lance.

## live_hook_pull

Acerca la captura al pescador sin recoger el sedal. Devuelve false si no hay nada enganchado. Un sedal que supera su longitud máxima da `conflict`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 477 | 1.87 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_hook_pull(uint64_t ctx, uint64_t hook);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Un anzuelo activo del pescador. Una protección o una captura inaccesible da `conflict`. Un anzuelo que ya no existe da `stale_handle` y otra entidad da `bad_argument`. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_hook_retrieve

Recoge el anzuelo y devuelve el coste en durabilidad sin desgastar la caña. Si falta la caña, da `conflict`. Un sedal que supera su longitud máxima termina sin captura y devuelve 0.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 478 | 1.87 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_hook_retrieve(uint64_t ctx, uint64_t hook, uint32_t hand);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Un anzuelo activo del pescador. Una protección o una captura inaccesible da `conflict`. Un anzuelo que ya no existe da `stale_handle` y otra entidad da `bad_argument`. |
| `hand` | `u32` | La mano que lleva la caña, 0 para la principal o 1 para la secundaria. |

Devuelve la cantidad. El coste en puntos de durabilidad.

## live_craft_preview

Previsualiza una fabricación en el orden de las recetas sin modificar inventarios. Devuelve `not_found` si no hay resultado o `pending` si una receta anterior aún espera la respuesta de su plugin. No ejecuta callbacks. Es una fabricación en la cuadrícula de un jugador o en una mesa de trabajo, no en un fabricador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 481 | 1.92 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_craft_preview(uint64_t ctx, uint64_t world, uint32_t width, uint32_t height, const uint8_t* grid_ptr, size_t grid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cuyos mapas lee la receta de un mapa. |
| `width` | `u32` | La anchura de la cuadrícula, de 1 a 16. |
| `height` | `u32` | Su altura, de 1 a 16. |
| `grid` | `bytes` | Sus pilas fila a fila, cada una precedida de su longitud como `u32` little-endian. |

Resultado: `bytes`. El ID de la receta en UTF-8, la pila resultante y una pila por cada casilla original tras la fabricación. Después, cuántas devoluciones no cupieron, como `u32` little-endian, y para cada una su ranura como `u32` little-endian y su pila, en orden de ranura. El ID y cada pila empiezan por su longitud en bytes como `u32` little-endian. Es posible que versiones posteriores añadan datos al final, así que ignora lo que siga.

## live_item_info

Lee lo que no dicen los componentes predeterminados de un objeto, sea de vanilla o de un plugin: el bloque que coloca y si cabe en objetos contenedores. Una caja de shulker no cabe, ni un objeto de plugin cuya definición lo indique con `can_fit_inside_container` o cuyo bloque tenga una caja de shulker como `template`. `item_crafting_remainder` da lo que deja al fabricar. Da `bad_argument` para el aire, `not_found` para un objeto desconocido o retirado y `unsupported` mientras el servidor no esté listo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 485 | 1.101 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_item_info(uint64_t ctx, uint32_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `item` | `u32` | El ID en ejecución del objeto. |

Resultado: `bytes`. Un compuesto NBT binario sin nombre: `block` (Long), el handle `registry_entry` del bloque que coloca, ausente si no coloca ninguno, y `can_fit_inside_container` (Byte, 0 o 1), si cabe en una caja de shulker o un saco. Versiones posteriores pueden añadir claves.

## live_fluid_info

Lee cómo es un fluido: el agua, la lava o el de un plugin. Con `world`, tal como fluye en ese mundo. La lava va más rápido y llega más lejos donde la dimensión tiene lava rápida, como el Nether, y las reglas del juego dicen si dos fuentes de agua o de lava forman una tercera. Con 0, como en el Overworld con las reglas por defecto. El fluido de un plugin es igual en todos los mundos. Da `bad_argument` para `minecraft:empty`, `not_found` para un fluido desconocido o retirado, `stale_handle` para un mundo que no está cargado y `unsupported` mientras el servidor no está listo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 486 | 1.102 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_fluid_info(uint64_t ctx, uint64_t world, uint32_t fluid, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo en el que fluye, o 0 para los valores por defecto. Puede ser un identificador nulo. |
| `fluid` | `u32` | El ID de ejecución del fluido. |

Resultado: `bytes`. Un compuesto NBT binario sin nombre: `translation_key` (String), la clave que el cliente traduce para su nombre; `block` y `bucket` (Long), los manejadores `registry_entry` de su bloque y de su cubo, ausentes si no los tiene; `tick_rate` (Int), los ticks entre sus pasos; `spread` (Int), cuántos bloques fluye en terreno llano; `slope_distance` (Int), hasta dónde busca una bajada; `source_conversion` (Byte, 0 o 1), si dos fuentes forman una tercera; `physics` (String), `none`, `water` o `lava`; y `fall_distance` (Float), la parte de una caída que queda después de cada movimiento en él. Las versiones posteriores pueden añadir claves y tipos de `physics`.

## live_sign_editor

El jugador que tiene el turno para editar un cartel cargado. El servidor sigue comprobando el texto que envía. Devuelve `not_found` si no hay editor o el cartel no está cargado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 490 | 1.105 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_sign_editor(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo del cartel. |
| `x` | `i32` | X del bloque. |
| `y` | `i32` | Y del bloque. |
| `z` | `i32` | Z del bloque. |

Resultado: [`layout:Uuid`](types.md#uuid). El UUID del editor.

## live_sign_editor_set

Reserva el cartel para un jugador cercano con permiso de construcción o lo libera. Para reservarlo, ambas caras deben ser editables y estar sin encerar. Una protección u otro editor da `conflict`. El rechazo da `denied`. 0 libera el cartel lo tenga quien lo tenga, así que comprueba antes con `live_sign_editor` que es tu jugador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 491 | 1.105 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_sign_editor_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint64_t player);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo del cartel. |
| `x` | `i32` | X del bloque. |
| `y` | `i32` | Y del bloque. |
| `z` | `i32` | Z del bloque. |
| `player` | [`handle:player`](README.md#handles) | Un jugador conectado en este mundo o 0 para liberar el cartel. Puede ser un identificador nulo. |

Devuelve 0 si la operación se completa correctamente.

## live_explode_with_source

Provoca una explosión con una entidad de origen. Otros plugins pueden cancelarla, cambiar su potencia o salvar bloques. El chunk del centro debe estar cargado. Devuelve true si hubo explosión y false si no la hubo, normalmente porque se canceló.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 496 | 1.118 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_explode_with_source(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, uint64_t source, const uint8_t* damage_ptr, size_t damage_len, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `at` | [`layout:Vec3`](types.md#vec3) | El centro. |
| `power` | `f32` | Potencia de 0 a 128, 4 para la dinamita. |
| `fire` | `bool` | Si deja fuego. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | Qué les hace a los bloques. |
| `source` | [`handle:entity`](README.md#handles) | La entidad que provocó la explosión. |
| `damage` | `str` | El ID del tipo de daño, o nada para el propio de una explosión. |
| `flags` | `u32` | Bits de `LiveExplodeFlag`. Cualquier otro bit da `bad_argument`. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_score_triggerable

Comprueba si el titular puede usar `/trigger`. Devuelve false si la puntuación no existe, está bloqueada o el criterio es otro. Devuelve `not_found` si falta el objetivo y `bad_argument` si el nombre del titular está vacío o es demasiado largo para enviarlo o guardarlo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 502 | 1.124 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_score_triggerable(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `objective` | `str` | El nombre del objetivo. |
| `holder` | `str` | El nombre de un jugador u otro titular de la puntuación. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_score_set_triggerable

Devuelve true si cambia que el titular pueda usar `/trigger`. Si falta la puntuación, desbloquear la crea a cero y bloquear no hace nada. Devuelve `conflict` si el criterio no es `trigger`, `not_found` si falta el objetivo y `bad_argument` si el nombre del titular está vacío o es demasiado largo para enviarlo o guardarlo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 503 | 1.124 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_score_set_triggerable(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len, uint32_t triggerable);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `objective` | `str` | El nombre del objetivo. |
| `holder` | `str` | El nombre de un jugador u otro titular de la puntuación. |
| `triggerable` | `bool` | Usa true para permitir un uso de `/trigger` o false para bloquear la puntuación. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_player_stack_cooldown

Lee o cambia el tiempo de espera del jugador para el grupo que usa la pila.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 505 | 1.129 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_player_stack_cooldown(uint64_t ctx, uint64_t player, const uint8_t* stack_ptr, size_t stack_len, int32_t ticks);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `stack` | `bytes` | Una pila no vacía de la instancia en vivo. `bad_argument` si está vacía o no es válida. |
| `ticks` | `i32` | Ticks desde ahora, 0 para quitar la espera o -1 para consultarla. `bad_argument` si el final queda fuera del rango del reloj. |

Devuelve la cantidad. Los ticks que quedaban antes de la llamada.

## live_environment

Lee las reglas de la dimensión con su hora y clima actuales, antes de aplicar las del bioma.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 508 | 1.135 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_environment(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |

Resultado: `bytes`. Un compuesto NBT con indicadores de tipo byte y probabilidades de tipo float. `infiniburn` es el nombre opcional de una etiqueta de bloques. Las dos reglas de cama describen cuándo se puede dormir, fijar la reaparición y destruir la cama. Indicadores: `dark`, `can_start_raid`, `water_evaporates`, `respawn_anchor_works`, `nether_portal_spawns_piglin`, `fast_lava`, `increased_fire_burnout`, `piglins_zombify`, `snow_golem_melts`, `creaking_active`, `bees_stay_in_hive`, `monsters_burn`, `can_pillager_patrol_spawn`. Probabilidades: `surface_slime_spawn_chance`, `turtle_egg_hatch_chance`, `cat_waking_up_gift_chance`. Reglas de cama: `bed_rule`, `straw_bed_rule`, cada una un compuesto con las cadenas `can_sleep`, `can_set_spawn` (`always`, `when_dark`, `never`) y los bytes `sleep_now`, `set_spawn_now`, `destroy_on_use`, `destroy_on_leave`. Las versiones posteriores pueden añadir claves y condiciones, así que omite las que no conozcas.

## live_environment_at

Incluye el bioma de este bloque. Devuelve `not_found` si no hay un chunk completo. No carga chunks.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 509 | 1.135 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_environment_at(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo cargado. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `bytes`. Un compuesto con las mismas claves que da `live_environment`.

## live_entity_sounds

Consulta los sonidos incluso si la entidad está silenciada. La consulta no reproduce nada, no cambia el estado ni consume números aleatorios. `ambient` refleja el estado actual y devuelve el sonido habitual si la elección depende del azar.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 521 | 1.143 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_sounds(uint64_t ctx, uint64_t entity, const uint8_t* damage_ptr, size_t damage_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Una entidad activa. |
| `damage` | `str` | Tipo de daño para elegir el sonido del jugador herido y comprobar la armadura del lobo. Un tipo desconocido devuelve `not_found`. |

Resultado: `bytes`. Un compuesto NBT incluye siempre `source` (Int, un valor de `SoundSource`), `step_from_block` (Byte, 0 o 1) y los ID de sonido `swim`, `splash`, `fast_splash` (String). Los ID opcionales de tipo String son `small_fall`, `big_fall`, `hurt`, `death`, `step`, `ambient`, `celebrate`, `bucket`. Se omiten los sonidos no disponibles o desactivados. Si falta `step`, el valor 1 indica que el bloque bajo los pies determina el sonido y el 0 que no hay sonido de pasos habitual. Solo los mobs tienen `volume` (Float) y `ambient_interval` (Int, en ticks). Un maniquí no tiene ninguno de los dos. Ignora las claves desconocidas que se añadan más adelante.

## live_clip_hits

Recorre las celdas en el orden de `live_clip` con los extremos originales, hasta 4096 bloques por eje. Si el segmento toca un bloque y un fluido en la misma celda, devuelve ambos impactos, primero el más cercano. En un empate exacto va primero el bloque.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 523 | 1.144 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_clip_hits(uint64_t ctx, uint64_t world, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `from` | [`layout:Vec3`](types.md#vec3) | Dónde empieza. |
| `to` | [`layout:Vec3`](types.md#vec3) | Dónde termina. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Qué forma de cada bloque cuenta. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Qué fluidos cuentan. |

Resultado: [`layouts:LiveRayHit`](types.md#liverayhit). Un `LiveRayHit` por impacto. Al desactivar los fluidos solo quedan los impactos con bloques. Si no hay impacto o el segmento tiene longitud cero, la lista está vacía.

## live_entity_weapon

Lee la pila del ataque en el momento de la llamada en vivo. Incluye los cambios en vivo anteriores. Si otro hilo se encarga de la entidad, la llamada devuelve `conflict`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 530 | 1.148 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_weapon(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Una entidad de cualquier mundo cargado. |

Resultado: `bytes`. El mismo compuesto y límite de tamaño que `entity_weapon`. Se lee con `AttackWeapon.live`.

## live_player_stat_edit

Cambia una estadística de inmediato sin otorgar puntos ni reiniciar objetivos. Comprueba el contador con los cambios pendientes. Devuelve `conflict` si el total difiere o la clave es ambigua, `not_found` si se desconoce la estadística y `bad_argument` si el cambio no es válido o el resultado queda fuera de 0 a 2147483647.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 534 | 1.152 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_player_stat_edit(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len, uint32_t operation, int32_t amount, int32_t expected);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `kind` | `str` | El tipo de la estadística, `minecraft:custom` o `minecraft:used` por ejemplo. |
| `name` | `str` | Lo que cuenta. |
| `operation` | [`enum:StatisticEdit`](types.md#statisticedit) | El cambio que se aplicará. |
| `amount` | `i32` | El nuevo total o la cantidad que se sumará o restará. |
| `expected` | `i32` | El total que debe coincidir, o -1 para omitir la comparación. |

Devuelve la cantidad. El total resultante.

## live_team

Lee un equipo existente del marcador. Si falta, devuelve `not_found`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 542 | 1.156 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_team(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El nombre exacto del equipo, no vacío. Si supera los 128 bytes en UTF-8, devuelve `budget_exceeded`. |

Resultado: `bytes`. Un compuesto NBT sin nombre de hasta 256 KiB. Contiene la cadena `name` y los enteros `serial` (positivo) y `count` (número de miembros). `title`, `prefix` y `suffix` son componentes de texto. El entero `color` va de 0 a 15, o vale -1 si no hay color. `friendly_fire` y `see_friendly_invisibles` son bytes con valor 0 o 1. Las cadenas `name_tag_visibility` y `death_message_visibility` valen `always`, `never`, `hideForOtherTeams` o `hideForOwnTeam`, y `collision_rule` vale `always`, `never`, `pushOtherTeams` o `pushOwnTeam`. Las versiones posteriores pueden añadir colores y reglas.

## live_team_of

Consulta el equipo de una entrada del marcador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 543 | 1.156 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_team_of(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `holder` | `str` | La entrada exacta, no vacía. Si supera los 1.024 bytes en UTF-8, devuelve `budget_exceeded`. |

Resultado: `bytes`. La instantánea de `live_team`, o cero bytes si la entrada no tiene equipo.

## live_team_entry

Obtiene la entrada de una entidad en el marcador. Un identificador caducado da `stale_handle`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 544 | 1.156 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_team_entry(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, que puede ser un jugador. |

Resultado: `str`. El nombre del jugador o el UUID de otra entidad en forma de texto. Una parte de un dragón del Ender da el UUID del dragón.

## live_team_members

Lee todos los miembros en el orden del juego. Si falta el equipo, devuelve `not_found`. Si el número de serie no coincide, devuelve `conflict`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 545 | 1.156 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_team_members(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El nombre exacto del equipo, no vacío. Si supera los 128 bytes en UTF-8, devuelve `budget_exceeded`. |
| `serial` | `i32` | El número de serie positivo de la instantánea, válido solo durante esta ejecución del servidor. |

Resultado: `bytes`. Una lista NBT sin nombre de hasta 4.096 cadenas y 1 MiB. Si supera algún límite, devuelve `budget_exceeded`.

## live_team_edit

Modifica un equipo existente de inmediato. Conserva los ajustes omitidos. Solo devuelve true si cambia algún valor. Si falta el equipo, devuelve `not_found`. Si el número de serie no coincide, devuelve `conflict`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 546 | 1.156 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_team_edit(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, const uint8_t* changes_ptr, size_t changes_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El nombre exacto del equipo, no vacío. Si supera los 128 bytes en UTF-8, devuelve `budget_exceeded`. |
| `serial` | `i32` | El número de serie positivo de la instantánea, válido solo durante esta ejecución del servidor. |
| `changes` | `bytes` | Un compuesto NBT sin nombre, no vacío, de hasta 256 KiB. Usa los ajustes de `live_team`. Los campos `name`, `serial` y `count` son de solo lectura. Los campos desconocidos o los datos mal formados dan `bad_argument`. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_team_move

Comprueba los dos equipos y todas las entradas antes de mover ninguna, incluso si ambos equipos son el mismo. Si falta un equipo, devuelve `not_found`. Si no coincide el número de serie o el equipo de alguna entrada, devuelve `conflict`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 547 | 1.156 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_team_move(uint64_t ctx, const uint8_t* source_ptr, size_t source_len, int32_t source_serial, const uint8_t* destination_ptr, size_t destination_len, int32_t destination_serial, const uint8_t* entries_ptr, size_t entries_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `source` | `str` | El nombre exacto del equipo de origen, o una cadena vacía para exigir que las entradas no tengan equipo. |
| `source_serial` | `i32` | El número de serie positivo del equipo, o 0 si el nombre está vacío. |
| `destination` | `str` | El nombre exacto del equipo de destino, o una cadena vacía para salir del equipo. |
| `destination_serial` | `i32` | El número de serie positivo del equipo, o 0 si el nombre está vacío. |
| `entries` | `bytes` | Una lista NBT sin nombre de 1 a 256 cadenas distintas y no vacías, de hasta 1.024 bytes en UTF-8 cada una y 1 MiB en total. Los datos no válidos dan `bad_argument`. Superar un límite da `budget_exceeded`. También ocurre si, tras el movimiento, el nombre, los ajustes y los miembros del equipo de destino superaran 1 MiB en total. |

Devuelve la cantidad. El número de entradas que cambiaron de equipo.

## live_spawner

Lee los valores actuales de un generador de criaturas normal. Devuelve `not_found` si el chunk no está cargado o no hay ahí un generador de ese tipo. Una respuesta de más de 1 MiB da `budget_exceeded`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 549 | 1.158 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_spawner(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `bytes`. Un compuesto NBT sin nombre de hasta 1 MiB. Los siete contadores son enteros. Incluye `SpawnData` y `SpawnPotentials` si existen y los bytes `player_in_range` y `spawner_blocks_work`. La lectura no consume números aleatorios.

## live_cart_spawner

Lee los valores actuales de una vagoneta con generador. Devuelve `not_found` si no es una vagoneta con generador cargada y `conflict` mientras otra región la procesa. Una respuesta de más de 1 MiB da `budget_exceeded`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 550 | 1.158 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_cart_spawner(uint64_t ctx, uint64_t cart, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | La vagoneta con generador. |

Resultado: `bytes`. Un compuesto NBT sin nombre de hasta 1 MiB. Los siete contadores son enteros. Incluye `SpawnData` y `SpawnPotentials` si existen y los bytes `player_in_range` y `spawner_blocks_work`. La lectura no consume números aleatorios.

## live_spawner_edit

Edita un generador de criaturas normal. Devuelve true si hay cambios. Un rechazo deja todos los campos intactos. Si una protección impide el cambio, devuelve `conflict`. `Delay` puede bajar hasta -1, `RequiredPlayerRange` puede ser negativo y los demás empiezan en 0. Cualquier otra cosa, o una demora mínima mayor que la máxima, da `bad_argument`. Más de 512 bytes dan `budget_exceeded`. Devuelve `not_found` si el chunk no está cargado o no hay ahí un generador de ese tipo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 551 | 1.158 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_spawner_edit(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* changes_ptr, size_t changes_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `changes` | `bytes` | Un compuesto NBT sin nombre de hasta 512 bytes. Indica uno o varios de `Delay`, `MinSpawnDelay`, `MaxSpawnDelay`, `SpawnCount`, `MaxNearbyEntities`, `RequiredPlayerRange` y `SpawnRange` como valores short. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_cart_spawner_edit

Edita una vagoneta con generador. Devuelve true si hay cambios. Un rechazo deja todos los campos intactos. Si una protección impide el cambio, devuelve `conflict`. `Delay` puede bajar hasta -1, `RequiredPlayerRange` puede ser negativo y los demás empiezan en 0. Cualquier otra cosa, o una demora mínima mayor que la máxima, da `bad_argument`. Más de 512 bytes dan `budget_exceeded`. Devuelve `not_found` si no es una vagoneta con generador cargada y `conflict` mientras otra región la procesa.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 552 | 1.158 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_cart_spawner_edit(uint64_t ctx, uint64_t cart, const uint8_t* changes_ptr, size_t changes_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | La vagoneta con generador. |
| `changes` | `bytes` | Un compuesto NBT sin nombre de hasta 512 bytes. Indica uno o varios de `Delay`, `MinSpawnDelay`, `MaxSpawnDelay`, `SpawnCount`, `MaxNearbyEntities`, `RequiredPlayerRange` y `SpawnRange` como valores short. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_spawner_reset

Reinicia de inmediato un generador de criaturas normal. Establece la demora, elige el siguiente intento al azar si hay candidatos y envía el evento 1. No intenta generar criaturas. Si una protección impide el cambio, devuelve `conflict`. Devuelve `bad_argument` si las demoras o los pesos son demasiado grandes para el sorteo. Devuelve `not_found` si el chunk no está cargado o no hay ahí un generador de ese tipo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 553 | 1.158 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_spawner_reset(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Devuelve 0 si la operación se completa correctamente.

## live_cart_spawner_reset

Reinicia de inmediato una vagoneta con generador. Establece la demora, elige el siguiente intento al azar si hay candidatos y envía el evento 1. No intenta generar criaturas. Si una protección impide el cambio, devuelve `conflict`. Devuelve `bad_argument` si las demoras o los pesos son demasiado grandes para el sorteo. Devuelve `not_found` si no es una vagoneta con generador cargada y `conflict` mientras otra región la procesa.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 554 | 1.158 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_cart_spawner_reset(uint64_t ctx, uint64_t cart);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | La vagoneta con generador. |

Devuelve 0 si la operación se completa correctamente.

## live_trial_spawner

Lee las dos configuraciones del generador de pruebas con los paquetes de datos actuales de este mundo. Devuelve `not_found` si el chunk no está cargado o no hay ahí un generador de ese tipo. Una respuesta de más de 1 MiB da `budget_exceeded`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 555 | 1.158 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_trial_spawner(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `bytes`. Un compuesto NBT sin nombre de hasta 1 MiB. Cada modo indica los ajustes efectivos, el origen y la clave guardada si existe. También incluye `target_cooldown_length`, `required_player_range` y `can_spawn`. El origen es `named`, `inline`, `default` o `missing`. Versiones posteriores pueden añadir otros.

## live_entity_active_item

Lee el objeto en uso en la última actualización de la instancia en vivo. Los cambios de ranura pendientes no afectan a la lectura.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 560 | 1.161 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_active_item(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Un jugador, una criatura viva o un soporte para armaduras. |

Resultado: `bytes`. Un compuesto NBT sin nombre de hasta 1 MiB. Está vacío si no se usa ningún objeto o si no hay una pila utilizable. En los demás casos contiene `hand` (Int, 0 para la mano principal o 1 para la secundaria), `item` (Compound), `duration` y `remaining` (Int) y, a veces, `block_delay` (Int, solo para jugadores). Los tiempos son ticks con signo. `remaining` puede ser negativo.

## live_actor_controls

Lee los controles actuales y los indicadores de colisión con el permiso `live`. Omite `climbing` si faltan datos. No solicita chunks.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 561 | 1.161 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_actor_controls(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Un jugador, una criatura viva o un soporte para armaduras. |

Resultado: `bytes`. Un compuesto NBT sin nombre de hasta 1024 bytes. `horizontal_collision`, `vertical_collision` y el campo opcional `climbing` son Byte (0 o 1). Los jugadores tienen `input_flags` (Int, 0–127). Las criaturas y los soportes para armaduras tienen `body_yaw`, `sideways`, `upward`, `forward` (Float) y `jumping` (Byte, 0 o 1).

## live_projectile_state

Lee un proyectil en la instancia en vivo sin provocar impactos ni eventos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 562 | 1.162 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_projectile_state(uint64_t ctx, uint64_t projectile, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | El proyectil local. |

Resultado: [`layout:LiveProjectile`](types.md#liveprojectile). Una instantánea de la familia, el dueño, los indicadores y los campos aplicables.

## live_arrow_edit

Valida todos los cambios antes de actualizar la flecha directamente. Devuelve true si algo cambia y false si los valores son equivalentes. Un fallo posterior del plugin no revierte los cambios.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 563 | 1.162 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_arrow_edit(uint64_t ctx, uint64_t projectile, const uint8_t* patch_ptr, size_t patch_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | Una flecha local normal o espectral. |
| `patch` | [`layout:LiveArrowEdit`](types.md#livearrowedit) | Los campos que se van a cambiar. Si el contacto está en pausa, devuelve `conflict`. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_projectile_can_hit

Comprueba si el proyectil en vuelo puede impactar ahora según el dueño, el vehículo, el equipo, los contactos anteriores y las partes del dragón. No provoca impactos ni concede permisos. El alcance, la protección y el daño se evalúan aparte.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 564 | 1.162 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_projectile_can_hit(uint64_t ctx, uint64_t projectile, uint64_t target);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | El proyectil local. |
| `target` | [`handle:entity`](README.md#handles) | La entidad candidata en el mismo mundo. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_objective

Lee un objetivo del marcador principal sin enumerar las puntuaciones. Si falta el objetivo, devuelve `not_found`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 565 | 1.163 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_objective(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `objective` | `str` | El nombre del objetivo. |

Resultado: `bytes`. Un compuesto NBT sin nombre con `serial`, `criterion`, `title`, `hearts`, `auto_update`, `read_only`, `slots` y, opcionalmente, `format`. La guía de la instancia live indica sus tipos y límites. Las versiones posteriores pueden añadir campos, posiciones y formatos.

## live_objective_edit

Edita el título, la visualización, la actualización automática o el formato numérico de un objetivo. Devuelve true si hubo cambios.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 566 | 1.163 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_objective_edit(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* changes_ptr, size_t changes_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `objective` | `str` | El nombre del objetivo. |
| `serial` | `i32` | El número de serie devuelto por `live_objective` en la ejecución actual del servidor. Si se sustituyó el objetivo, devuelve `conflict`. |
| `changes` | `bytes` | Un compuesto NBT sin nombre con cualquier combinación de `title`, `hearts`, `auto_update`, `format` y `clear_format`. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_score

Lee la puntuación de una entrada. Si falta, no la crea.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 567 | 1.163 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_score(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `objective` | `str` | El nombre del objetivo. |
| `serial` | `i32` | El número de serie de `live_objective`. |
| `holder` | `str` | El nombre exacto de la entrada del marcador. |

Resultado: `bytes`. Cero bytes si falta la puntuación. Si existe, un compuesto NBT sin nombre con `value`, `locked` y los campos opcionales `label` y `format`.

## live_score_edit

Edita una puntuación si su valor aún coincide. Devuelve true si hubo cambios. Si el valor difiere o se intenta escribir un valor de solo lectura, devuelve `conflict`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 568 | 1.163 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_score_edit(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, const uint8_t* changes_ptr, size_t changes_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `objective` | `str` | El nombre del objetivo. |
| `serial` | `i32` | El número de serie de `live_objective`. |
| `holder` | `str` | El nombre exacto de la entrada del marcador. |
| `changes` | `bytes` | Un compuesto NBT sin nombre con el valor actual en `expected` y cualquier combinación de `value`, `label`, `clear_label`, `format` y `clear_format`. Omite `expected` e indica `value` para crear una puntuación que falta. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_score_reset

Elimina una puntuación si su valor aún coincide, también una de solo lectura. Devuelve false si falta la puntuación y `conflict` si el valor es distinto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 569 | 1.163 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_score_reset(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, int32_t expected);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `objective` | `str` | El nombre del objetivo. |
| `serial` | `i32` | El número de serie de `live_objective`. |
| `holder` | `str` | El nombre exacto de la entrada del marcador. |
| `expected` | `i32` | El valor que debe coincidir. El bloqueo, la etiqueta y el formato numérico quedan fuera de la comparación. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_equipment_apply

Cambia de una vez el equipo de una criatura o un soporte para armaduras. El mundo, el UUID, el tipo y todas las ranuras afectadas deben seguir coincidiendo. Si alguna ranura ha cambiado, da `conflict`, igual que si una regla de protección lo rechaza o una región está usando la entidad. Da `stale_handle` si la entidad ya no está o no es la indicada, `not_found` en un chunk que no está cargado del todo y `bad_argument` para un jugador, una entidad que no es un ser vivo o un objeto que la ranura no admite. Devuelve si hubo cambios.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 570 | 1.165 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_equipment_apply(uint64_t ctx, uint64_t entity, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t kind, const uint8_t* changes_ptr, size_t changes_len, uint32_t quiet);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | La entidad, que no puede ser la de un jugador. |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `uuid` | [`layout:Uuid`](types.md#uuid) | El UUID. |
| `kind` | [`handle:registry_entry`](README.md#handles) | El tipo de entidad. |
| `changes` | `bytes` | Lista NBT de 1 a 8 compuestos, de hasta 1 MiB tanto al enviarla como en memoria, y con 64 niveles de anidamiento como máximo. Si se supera, da `budget_exceeded`. Cada uno tiene un `slot` distinto (`LiveSlot` como entero) y las pilas guardadas `before` y `after`. Un compuesto vacío representa una ranura vacía. |
| `quiet` | `bool` | Omite los sonidos de este cambio. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_conversion_state

Lee una forma de conversión de una criatura local.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 573 | 1.167 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_conversion_state(uint64_t ctx, uint64_t entity, uint32_t track, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Una criatura viva del juego base en un chunk cargado. |
| `track` | `u32` | 1 agua, 2 nieve en polvo, 3 cura de un aldeano zombi, 4 zombificación. |

Resultado: [`layout:LiveConversion`](types.md#liveconversion). El temporizador, la exposición y los indicadores actuales.

## live_conversion_edit

Cambia la conversión de una criatura local en el acto. Devuelve si hubo cambios. El tick normal sigue decidiendo si la criatura se convierte.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 574 | 1.167 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_conversion_edit(uint64_t ctx, uint64_t entity, uint32_t track, const uint8_t* patch_ptr, size_t patch_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Una criatura viva del juego base en un chunk cargado. |
| `track` | `u32` | 1 agua, 2 nieve en polvo, 3 cura de un aldeano zombi, 4 zombificación. |
| `patch` | [`layout:LiveConversionEdit`](types.md#liveconversionedit) | Un cambio validado para esa forma de conversión. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_mob_timer

Lee un temporizador de una criatura local.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 575 | 1.167 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_mob_timer(uint64_t ctx, uint64_t entity, uint32_t timer, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Una criatura viva del juego base en un chunk cargado. |
| `timer` | `u32` | 1 límite de vida del vex, 2 tiempo vivido por el endermite, 3 espera del allay para duplicarse. |

Resultado: [`layout:LiveMobTimer`](types.md#livemobtimer). El temporizador y los indicadores de la criatura.

## live_mob_timer_set

Fija un temporizador de una criatura local. Devuelve si cambió.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 576 | 1.167 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_mob_timer_set(uint64_t ctx, uint64_t entity, uint32_t timer, int32_t ticks);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Una criatura viva del juego base en un chunk cargado. |
| `timer` | `u32` | 1 límite de vida del vex, 2 tiempo vivido por el endermite, 3 espera del allay para duplicarse. |
| `ticks` | `i32` | Ticks de cero en adelante. Los endermites admiten hasta 2400. Usa -1 para quitar el límite de vida de un vex o pausar la espera de un allay. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_creeper_fuse

Lee la mecha de un creeper local.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 577 | 1.167 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_creeper_fuse(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Un creeper vivo del juego base en un chunk cargado. |

Resultado: [`layout:LiveCreeperFuse`](types.md#livecreeperfuse). El estado actual de la mecha y los indicadores.

## live_creeper_fuse_edit

Cambia la mecha de un creeper. Devuelve si hubo cambios. La cuenta atrás y la posible explosión se procesan en el siguiente tick.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 578 | 1.167 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_creeper_fuse_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Un creeper vivo del juego base en un chunk cargado. |
| `patch` | [`layout:LiveCreeperEdit`](types.md#livecreeperedit) | Un cambio de mecha que se valida en conjunto. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_bee_timers

Lee los temporizadores de una abeja local.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 579 | 1.167 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_bee_timers(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Una abeja viva del juego base en un chunk cargado. |

Resultado: [`layout:LiveBeeTimers`](types.md#livebeetimers). Los contadores e indicadores actuales de la abeja.

## live_bee_timers_edit

Modifica los temporizadores de una abeja al instante. Devuelve si algo cambió. Darle néctar pone a cero el tiempo sin néctar.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 580 | 1.167 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_bee_timers_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Una abeja viva del juego base en un chunk cargado. |
| `patch` | [`layout:LiveBeeEdit`](types.md#livebeeedit) | Un cambio en la abeja que se valida en conjunto. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_explode_at

Provoca una explosión sin entidad de origen. Otros plugins pueden cancelarla, cambiar su potencia o salvar bloques. El chunk del centro debe estar cargado. Devuelve true si hubo explosión, aunque no alcanzara nada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 581 | 1.168 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_explode_at(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, const uint8_t* damage_ptr, size_t damage_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `at` | [`layout:Vec3`](types.md#vec3) | El centro. |
| `power` | `f32` | Potencia de 0 a 128, 4 para la dinamita. |
| `fire` | `bool` | Si deja fuego. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | Qué les hace a los bloques. |
| `damage` | `str` | El ID del tipo de daño, o nada para el propio de una explosión. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_storage_slot_move

Pone un recurso en una sola ranura o un solo tanque del almacenamiento de otros plugins en una posición, o lo saca de ahí, como `SlottedStorage.getSlot` de Fabric y los manejadores de objetos y fluidos de NeoForge y Forge. Las ranuras se cuentan desde 0 en el orden en que `live_storage_read` enumera las vistas del mismo lado. Por lo demás es igual que `live_storage_move` y da lo mismo. Da `unsupported` si no se puede llegar al almacenamiento por ranuras, y `0` para una ranura que no tiene. Con `simulate` también da `unsupported` si el plugin del almacenamiento no responde `storage_slot_move`, incluso porque el bloque no tiene almacenamiento de ese tipo en ese lado, lo que indica `live_storage_read`. Un movimiento real sin respuesta da `service_failed`, porque puede haberse hecho, así que simúlalo primero.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 585 | 1.170 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_storage_slot_move(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, uint32_t slot, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint32_t simulate, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | El lado: 0 abajo, 1 arriba, 2 norte, 3 sur, 4 oeste, 5 este, o 6 para ninguno. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Lo que contiene el almacenamiento. |
| `slot` | `u32` | La ranura o el tanque, contando desde 0 como los enumera `live_storage_read` para este lado. |
| `variant` | `bytes` | La variante del recurso: vacía para la energía; para un objeto o un fluido, su ID en tiempo de ejecución como `u32` little-endian y, si tiene componentes, un compuesto NBT binario sin nombre. |
| `amount` | `i64` | La cantidad máxima que se mueve: unidades de objetos, droplets de fluido o unidades de energía. |
| `take` | `bool` | Si se saca; si no, se pone. |
| `simulate` | `bool` | Si solo se informa de cuánto se movería. |

Resultado: `i64`. La cantidad movida, o la que se movería con `simulate`: unidades de objetos, droplets de fluido o unidades de energía.

## live_player_revoke

Retira a un jugador un criterio de un avance. Devuelve si lo tenía. Lo que el avance le dio se conserva. Devuelve `bad_argument` si el ID no es válido y `not_found` si el avance o el criterio no existe.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 589 | 1.171 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_player_revoke(uint64_t ctx, uint64_t player, const uint8_t* advancement_ptr, size_t advancement_len, const uint8_t* criterion_ptr, size_t criterion_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `advancement` | `str` | El ID del avance. |
| `criterion` | `str` | El criterio, o nada para todos. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_scoreboard_names

Enumera nombres del marcador principal en el orden del juego. Lee todas las páginas en una sola llamada. Un tipo desconocido devuelve `bad_argument`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 590 | 1.171 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_scoreboard_names(uint64_t ctx, uint32_t kind, uint32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `kind` | `u32` | 1 los objetivos, 2 los equipos, 3 las entradas cuyas puntuaciones guarda el marcador. |
| `offset` | `u32` | Cuántos nombres omitir. Empieza en 0 y suma la longitud de cada página. |

Resultado: `bytes`. Una lista NBT sin nombre de hasta 4.096 cadenas y 1 MiB. Cero bytes al final.

## live_display_slot

Muestra un objetivo en una ranura de visualización o vacía la ranura. Devuelve true si la ranura ha cambiado. Una ranura desconocida devuelve `bad_argument`, un objetivo que no existe `not_found` y uno reemplazado `conflict`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 591 | 1.171 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_display_slot(uint64_t ctx, const uint8_t* slot_ptr, size_t slot_len, const uint8_t* objective_ptr, size_t objective_len, int32_t serial);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `slot` | `str` | `list`, `sidebar`, `below_name` o `sidebar.team.` con un color de equipo, como `sidebar.team.red`. |
| `objective` | `str` | El nombre del objetivo, o una cadena vacía para vaciar la ranura. |
| `serial` | `i32` | El número de serie de `live_objective`, o 0 si el nombre está vacío. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_objective_remove

Elimina un objetivo con sus puntuaciones y lo quita de todas las ranuras de visualización. Un objetivo que no existe devuelve `not_found` y uno reemplazado `conflict`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 592 | 1.171 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_objective_remove(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `objective` | `str` | El nombre del objetivo. |
| `serial` | `i32` | El número de serie de `live_objective`. |

Devuelve 0 si la operación se completa correctamente.

## live_team_page

Lee una página de los miembros de un equipo, también si supera los límites de `live_team_members`. Un equipo que no existe devuelve `not_found` y un número de serie distinto `conflict`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 593 | 1.171 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_team_page(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, uint32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El nombre exacto del equipo, no vacío. Si supera los 128 bytes en UTF-8, devuelve `budget_exceeded`. |
| `serial` | `i32` | El número de serie positivo de la instantánea, válido solo durante esta ejecución del servidor. |
| `offset` | `u32` | Cuántos nombres omitir. Empieza en 0 y suma la longitud de cada página. |

Resultado: `bytes`. Una lista NBT sin nombre de hasta 4.096 cadenas y 1 MiB. Cero bytes al final.

## live_entry_reset

Quita una entrada del marcador principal con todas sus puntuaciones, también las de solo lectura. Devuelve true si el marcador tenía la entrada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 594 | 1.171 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entry_reset(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `holder` | `str` | El nombre exacto de la entrada del marcador. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_item_storage_read

Lo que contiene un objeto de otro plugin, como un tanque o una batería que se lleva encima, igual que lo leen `ItemStorage.ITEM` y similares en Fabric y las capacidades de objetos de NeoForge y Forge. La definición del objeto tiene `storage: 1b` y la instancia de su plugin responde `item_storage_read`. La respuesta y los fallos son como en `live_storage_read`: `not_found` para los objetos vanilla, los del propio plugin y los que no almacenan nada de ese tipo. `bad_argument` para una pila que no sea exactamente de uno.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 595 | 1.172 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_item_storage_read(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `stack` | `bytes` | La pila, de uno. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Lo que contiene el almacenamiento. |

Resultado: `bytes`. Las vistas, como las da `live_storage_read`.

## live_item_storage_move

En qué se convierte un objeto de otro plugin al poner o sacar un recurso. **Por sí sola no cambia nada**: da cuánto se movería y la pila tal como queda, y el plugin la pone en lugar de la anterior o la descarta, y entonces no ha pasado nada. Por eso no hay `simulate`. La definición del objeto tiene `storage: 1b` y la instancia de su plugin responde `item_storage_move`. Falla como `live_storage_move`, pero nunca con `conflict`; da `not_found` si su plugin no responde nada y `bad_argument` para una pila que no sea exactamente de uno.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 596 | 1.172 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_item_storage_move(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t kind, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `stack` | `bytes` | La pila, de uno. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Lo que contiene el almacenamiento. |
| `variant` | `bytes` | La variante del recurso: vacía para la energía; para un objeto o un fluido, su ID en tiempo de ejecución como `u32` little-endian y, si tiene componentes, un compuesto NBT binario sin nombre. |
| `amount` | `i64` | La cantidad máxima que se mueve: unidades de objetos, droplets de fluido o unidades de energía. |
| `take` | `bool` | Si se saca; si no, se pone. |

Resultado: `bytes`. La cantidad como `i64` little-endian y después la pila tal como queda, nada si está vacía.

## live_mob_link

Lee a qué entidad está unido un mob. Da `not_found` si no hay ninguna o ya no existe, y `bad_argument` para un mob que no tiene ese vínculo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 597 | 1.175 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_mob_link(uint64_t ctx, uint64_t entity, uint32_t link, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Un mob vivo en un chunk cargado. |
| `link` | [`enum:LiveMobLink`](types.md#livemoblink) | Qué vínculo. |

Resultado: [`handle:entity`](README.md#handles). La otra entidad.

## live_mob_link_set

Cambia a qué entidad está unido un mob. La lengua de una rana admite cualquier otra entidad de su mundo. Una llama deja su caravana y se pone detrás de otra llama a la que aún no sigue ninguna. Da `conflict` si ya la sigue una o si otro plugin protege a una llama que cambia, y `bad_argument` para una llama que ya va detrás de esta. El hechizo de un evocador admite una oveja viva, y la cabeza de un wither, un mob o jugador vivo. Un vínculo que solo se puede leer da `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 598 | 1.175 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_mob_link_set(uint64_t ctx, uint64_t entity, uint32_t link, uint64_t other);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Un mob vivo en un chunk cargado. |
| `link` | [`enum:LiveMobLink`](types.md#livemoblink) | Qué vínculo. |
| `other` | [`handle:entity`](README.md#handles) | La otra entidad, o 0 para ninguna. Puede ser un identificador nulo. |

Devuelve 0 si la operación se completa correctamente.

## live_mob_spot

Lee un bloque que un mob tiene en mente. Da `not_found` si no tiene ninguno, y `bad_argument` para un mob que nunca lo tiene.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 599 | 1.175 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_mob_spot(uint64_t ctx, uint64_t entity, uint32_t spot, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Un mob vivo en un chunk cargado. |
| `spot` | [`enum:LiveMobSpot`](types.md#livemobspot) | Cuál. |

Resultado: [`layout:BlockPos`](types.md#blockpos). La posición del bloque.

## live_mob_spot_set

Cambia un bloque que un mob tiene en mente. Un allay empieza a bailar con un tocadiscos que esté a menos de 10 bloques. Cualquier otro bloque da `bad_argument`, y un allay sin IA o en pánico da `conflict`. Si borras su tocadiscos, deja de bailar.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 600 | 1.175 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_mob_spot_set(uint64_t ctx, uint64_t entity, uint32_t spot, const uint8_t* pos_ptr, size_t pos_len, uint32_t present);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Un mob vivo en un chunk cargado. |
| `spot` | [`enum:LiveMobSpot`](types.md#livemobspot) | Cuál. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | El bloque, en el mundo del mob. |
| `present` | `bool` | True para usar `pos`, false para borrarlo. |

Devuelve 0 si la operación se completa correctamente.

## live_raids

Lee las incursiones de un mundo. No incluye una cuyo propio tick se esté ejecutando en ese momento.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 601 | 1.175 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_raids(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo. |

Resultado: [`layouts:LiveRaid`](types.md#liveraid). Las incursiones.

## live_raid_heroes

Lee quién ha luchado en una incursión y será un héroe si ganan los jugadores. Da `not_found` para una incursión que `live_raids` no da.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 602 | 1.175 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_raid_heroes(uint64_t ctx, uint64_t world, int32_t raid, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo de la incursión. |
| `raid` | `i32` | El ID de la incursión. |

Resultado: [`layouts:Uuid`](types.md#uuid). Los jugadores.

## live_raid_set

Cambia el nivel de presagio de una incursión o cuántas oleadas tiene. Da `not_found` para una incursión que `live_raids` no da, `bad_argument` para un número que no puede tener y `conflict` para una incursión terminada, para un nivel de presagio menor que 2 cuando la oleada extra ya ha llegado y si otro plugin protege su centro.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 603 | 1.175 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_raid_set(uint64_t ctx, uint64_t world, int32_t raid, uint32_t what, int32_t value);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo de la incursión. |
| `raid` | `i32` | El ID de la incursión. |
| `what` | [`enum:LiveRaidCount`](types.md#liveraidcount) | Cuál. |
| `value` | `i32` | El nuevo valor. |

Devuelve 0 si la operación se completa correctamente.

## live_player_mining

Prueba el objeto seleccionado contra un bloque del mundo del jugador. Devuelve `not_found` si el chunk no está completamente cargado. No inicia el minado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.177 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_player_mining(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `x` | `i32` | La coordenada X del bloque. |
| `y` | `i32` | La coordenada Y del bloque. |
| `z` | `i32` | La coordenada Z del bloque. |

Resultado: [`layout:MiningPreview`](types.md#miningpreview). Las reglas de la herramienta y las velocidades de minado con los atributos y efectos actuales del jugador.

## live_station_preview

Compara las pilas recibidas con las recetas actuales sin abrir un menú, modificar objetos, otorgar experiencia ni llamar a ningún plugin. Si ninguna receta coincide, devuelve una lista vacía. Una receta puede coincidir sin producir nada, por ejemplo al aplicar dos veces el mismo adorno de armadura. La solicitud y la respuesta tienen un límite de 1 MiB cada una. Se admiten hasta 256 coincidencias. Si la vista previa supera algún límite, devuelve `budget_exceeded` sin enviar una lista parcial.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.177 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_station_preview(uint64_t ctx, uint64_t world, uint32_t station, const uint8_t* inputs_ptr, size_t inputs_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Un mundo cargado. |
| `station` | [`enum:RecipeStation`](types.md#recipestation) | La estación de trabajo que se quiere probar. |
| `inputs` | `bytes` | Para la cocción o el corte de piedra, pasa una pila en formato Live. Para preparar pociones, pasa primero el frasco y después el reactivo. Para la herrería, pasa la plantilla, la base y la adición, en ese orden. Solo la plantilla y la adición pueden estar vacías. Antepon a cada pila su longitud en bytes como `u32` con el byte menos significativo primero. |

Resultado: `bytes`. Primero se indica el número de coincidencias y luego, por cada una, el ID de la receta en UTF-8, un compuesto NBT sin nombre y la pila resultante en formato Live (vacía si no se produce nada). Cada campo va precedido de su longitud en bytes. Todas las longitudes y el número de coincidencias se codifican como `u32` con el byte menos significativo primero. El compuesto contiene `type`, el ingrediente declarado en `ingredient` o los campos de herrería `template`, `base` y `addition` que estén presentes, y `result` o `pattern`. Las recetas de pociones usan `input`, `reagent` y `output` en lugar de los campos específicos de herrería o cocción. Las recetas de cocción también incluyen `cookingtime` en ticks y `experience` como número de coma flotante. Ignora los campos que aparezcan después de la lista.

## live_entity_recovery

Lee de inmediato los proyectiles clavados y la protección contra golpes sucesivos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 623 | 1.177 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_recovery(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Un jugador, un mob o un soporte para armaduras cargado. |

Resultado: [`layout:LivingRecovery`](types.md#livingrecovery). Las cantidades, los temporizadores y el umbral de daño actuales.

## live_entity_recovery_edit

Actualiza la recuperación de inmediato sin golpear, envenenar ni generar proyectiles. Devuelve true si algo cambió.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 624 | 1.177 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_entity_recovery_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Un jugador, un mob o un soporte para armaduras cargado. |
| `patch` | [`layout:RecoveryPatch`](types.md#recoverypatch) | Los campos que se van a cambiar. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_hook_state

Lee un anzuelo de pesca en la instancia live, con los cambios live hechos antes. No genera números aleatorios ni mira ningún bloque.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 627 | 1.177 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_hook_state(uint64_t ctx, uint64_t hook, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Un anzuelo de pesca local. Uno que ya no existe da `stale_handle`, uno que procesa otra región da `out_of_region` y otra entidad da `bad_argument`. |

Resultado: [`layout:FishingHook`](types.md#fishinghook). El anzuelo tal como está ahora.

## live_hook_timer_set

Cambia la cuenta atrás en marcha de un anzuelo que flota, si sigue siendo la que leyó el plugin. Devuelve false si ya le quedan esos ticks. Los ticks del propio anzuelo siguen desde ahí. No genera números aleatorios ni avisa de ningún progreso.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 628 | 1.177 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_hook_timer_set(uint64_t ctx, uint64_t hook, uint32_t timer, int32_t expected, int32_t ticks);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | El lance actual de un pescador que todavía puede pescar con él, en un chunk cargado. Un lance que ya no existe o ya no es suyo da `stale_handle`, uno que procesa otra región da `out_of_region`, un chunk sin cargar da `not_found` y otra entidad da `bad_argument`. Una protección, la falta de una caña, un sedal que supera su longitud máxima o un anzuelo en mitad de su tick da `conflict`. |
| `timer` | [`enum:FishingHookTimer`](types.md#fishinghooktimer) | La cuenta atrás en marcha. `none` da `bad_argument`. |
| `expected` | `i32` | Los ticks que le quedan. Si corre otra cuenta atrás o le quedan otros, da `conflict`. |
| `ticks` | `i32` | Los ticks que debe tener: al menos 1 para `wait`, de 1 a 80 para `approach` y de 1 a `expected` para `bite`. |

Devuelve 1 si se cumple la condición y 0 si no.

## live_hook_restart

Termina la cuenta atrás en marcha de un anzuelo que flota, con cualquier acercamiento o picada, y sortea una espera nueva del rango del lance con los números aleatorios del propio anzuelo, menos el `lure` de la caña si cuenta. Si sale cero o menos, no queda ninguna cuenta atrás, y el próximo tick del anzuelo en el agua vuelve a sortear. No se avisa de ninguna picada perdida.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 629 | 1.177 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_hook_restart(uint64_t ctx, uint64_t hook, uint32_t timer, int32_t expected);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | El lance actual, con las mismas reglas que `live_hook_timer_set`. |
| `timer` | [`enum:FishingHookTimer`](types.md#fishinghooktimer) | La cuenta atrás en marcha, o `none`. |
| `expected` | `i32` | Los ticks que le quedan, 0 para `none`. Si eso ha cambiado, da `conflict`. |

Devuelve 0 si la operación se completa correctamente.

## live_hook_edit

Elige de dónde sortea un lance sus esperas y acercamientos posteriores mientras su sedal esté echado. Comprueba todo el cambio antes de cambiar nada. Devuelve false si nada cambia. La cuenta atrás en marcha continúa, y no se generan números aleatorios.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 630 | 1.177 | live | `live` | `live` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_live_hook_edit(uint64_t ctx, uint64_t hook, const uint8_t* patch_ptr, size_t patch_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | El lance actual, con las mismas reglas que `live_hook_timer_set`. El anzuelo también puede estar en vuelo o enganchado a una entidad. |
| `patch` | [`layout:LiveHookEdit`](types.md#livehookedit) | Los ajustes que se cambian. Los valores fuera de sus límites dan `bad_argument`. |

Devuelve 1 si se cumple la condición y 0 si no.
