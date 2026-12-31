---
title: Inventarios y objetos
description: Lee y modifica inventarios, crea objetos y abre menús sin ningún bloque detrás.
---

# Inventarios y objetos

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Inventarios accesibles por identificador, contenedores virtuales y pilas de objetos en NBT.

## inventory_size

Obtiene el número de ranuras de un inventario. Da `conflict` para la edición de un menú con seguimiento después de que falle una escritura en ella, si el plugin declara la API 1.174 o una posterior.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 68 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_size(uint64_t ctx, uint64_t inventory);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | El inventario. |

Devuelve la cantidad. El número de ranuras.

## inventory_get

La pila de objetos de una ranura. Da `conflict` para la edición de un menú con seguimiento después de que falle una escritura en ella, si el plugin declara la API 1.174 o una posterior.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 69 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_get(uint64_t ctx, uint64_t inventory, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | El inventario. |
| `slot` | `u32` | La ranura. |

Resultado: `bytes`. La pila de objetos como NBT, vacía si la ranura está vacía.

## inventory_set

Coloca una pila de objetos en una ranura. Devuelve `denied` para una instantánea de solo lectura, como la de `inventory_click`, y `conflict` para el inventario de un jugador después de `player_drop_slot`, `player_drop_stack`, `player_grant_items` o `player_item_transaction` en la misma llamada. También devuelve `conflict` para el inventario del jugador en `item_damage`, `item_mend`, `projectile_prepare`, `projectile_launch`, `projectile_fired` y `player_advancement_awarded`, incluidos los servicios y eventos personalizados que estos invoquen. Mientras está activo un plugin con `follows = "paper"`, `item_damage` e `item_mend` lo permiten, salvo mientras el jugador termina de comer o beber. Entonces la pila ya está en la ranura antes de que el objeto se desgaste o se repare, y la que se ponga en la ranura de ese objeto se queda como está.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 70 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_set(uint64_t ctx, uint64_t inventory, uint32_t slot, const uint8_t* item_ptr, size_t item_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | El inventario. |
| `slot` | `u32` | La ranura. |
| `item` | `bytes` | La pila de objetos como NBT, o un valor vacío para vaciar la ranura. |

Devuelve 0 si la operación se completa correctamente.

## inventory_open_virtual

Pone en cola una pantalla de cofre, yunque o tolva sin bloque asociado. Los clics emiten `inventory_click` sin mover objetos. Devuelve `unsupported` para otro tipo de menú, y `denied` en un manejador de `container_open` o `container_close`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region, server, live | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_open_virtual(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `menu` | [`handle:registry_entry`](README.md#handles) | El tipo de menú. |
| `title` | `bytes` | El título como componente de texto NBT. |

Resultado: [`handle:inventory`](README.md#handles). El inventario del contenedor, modificable durante la llamada actual.

## item_make

Construye una pila de objetos y valida sus componentes de datos con sus códecs.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 72 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_item_make(uint64_t ctx, uint64_t item, int32_t count, const uint8_t* components_ptr, size_t components_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | El objeto. |
| `count` | `i32` | La cantidad de objetos en la pila. |
| `components` | `bytes` | Un compuesto NBT con los cambios de los componentes de datos, o un valor vacío. |

Resultado: `bytes`. La pila de objetos como NBT.

## item_component

Obtiene un componente de datos de una pila. Si la pila no lo modifica, se usa el valor predeterminado del objeto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 73 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_item_component(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint64_t component, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `stack` | `bytes` | La pila de objetos como NBT. |
| `component` | [`handle:registry_entry`](README.md#handles) | El tipo de componente de datos. |

Resultado: `bytes`. El valor del componente como NBT, vacío si la pila no lo tiene.

## inventory_track_virtual

Inicia el seguimiento de un menú virtual pendiente una sola vez durante la llamada que lo abre. Solo el propietario recibe notificaciones de `virtual_menu`. Espera a `opened` antes de editar o cerrar la vista.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 221 | 1.4 | region, server, live | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_track_virtual(uint64_t ctx, uint64_t inventory, int64_t key, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | El inventario devuelto por `inventory_open_virtual`. |
| `key` | `i64` | Un número mayor o igual que cero elegido por el plugin. |

Resultado: `i64`. Un número de vista positivo para este jugador, válido solo durante la ejecución actual del servidor.

## inventory_edit_virtual

Edita una copia de las ranuras visibles de tu menú abierto. Los cambios se aplican juntos si la llamada se completa correctamente y sigue abierta la misma vista.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 222 | 1.4 | region, server, live | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_edit_virtual(uint64_t ctx, uint64_t player, int64_t view, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador que está viendo el menú en esta región. |
| `view` | `i64` | El número de vista que devolvió `inventory_track_virtual`. |

Resultado: [`handle:inventory`](README.md#handles). Una copia editable válida solo durante esta llamada. Escribir con `inventory_set` requiere `world_write`.

## inventory_close_virtual

Solicita el cierre de tu menú abierto. Solo se cierra tras una llamada correcta si sigue abierta la misma vista.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 223 | 1.4 | region, server, live | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_close_virtual(uint64_t ctx, uint64_t player, int64_t view);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador que está viendo el menú en esta región. |
| `view` | `i64` | El número de vista que devolvió `inventory_track_virtual`. |

Devuelve 0 si la operación se completa correctamente.

## inventory_set_virtual_title

Cambia el título al editar un cofre virtual en seguimiento. El título y las ranuras se aplican juntos sin cerrar la vista. Si una escritura falla, se descarta la edición.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 231 | 1.6 | region, server, live | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_set_virtual_title(uint64_t ctx, uint64_t inventory, const uint8_t* title_ptr, size_t title_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | La edición devuelta por `inventory_edit_virtual` en esta llamada. |
| `title` | `bytes` | El título como componente de texto NBT. |

Devuelve 0 si la operación se completa correctamente.

## player_grant_sequence

Lee el último número de entrega confirmado para este complemento y el remitente de un comando de región. Verifica la entrega en un comando posterior. Aceptar la solicitud no confirma la entrega. Los números solo valen en la sesión y el proceso actuales.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 237 | 1.6 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_grant_sequence(uint64_t ctx, uint64_t player, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador que envió el comando. |

Resultado: `i64`. Cero antes de la primera entrega y después el último número confirmado.

## player_grant_items

Prepara una entrega indivisible en las 36 ranuras del inventario y la barra rápida. Sin espacio devuelve denied, incluso en creativo. Un número repetido o saltado o una edición incompatible devuelve conflict. No suelta objetos ni cambia el equipo. Tras ejecutar el comando y los demás cambios, solo entrega si la sesión, la posición, la selección y el inventario siguen iguales. Una respuesta de error anula la entrega. Comprueba player_grant_sequence después.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 238 | 1.6 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_grant_items(uint64_t ctx, uint64_t player, int64_t sequence, const uint8_t* items_ptr, size_t items_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador que envió el comando. |
| `sequence` | `i64` | El número siguiente, a partir de uno. Para reintentar en la misma sesión usa el mismo número. |
| `items` | `bytes` | Lista NBT sin nombre de 1 a 36 pilas válidas, hasta 262144 bytes. Cada pila debe respetar su límite. |

Devuelve 0 si la operación se completa correctamente.

## player_item_lore

Sustituye las líneas descriptivas de este plugin en el inventario y el contenedor abierto de un jugador. Busca calcite:lore en custom_data o el ID del objeto en el espacio de nombres del plugin. No modifica la pila guardada. El modo creativo muestra el original. Caduca al recargar o desconectarse.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 246 | 1.7 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_item_lore(uint64_t ctx, uint64_t player, const uint8_t* rows_ptr, size_t rows_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador de esta región. |
| `rows` | `bytes` | Compuesto NBT con hasta 32 ID y 16 líneas por ID, 256 bytes UTF-8 por línea y 8192 bytes en total. Una lista vacía oculta la descripción. Envía cero bytes para borrar los cambios. |

Devuelve 0 si la operación se completa correctamente.

## inventory_set_virtual_interactive

Permite a los jugadores mover objetos en un menú virtual en seguimiento, durante la llamada que lo abre. `put` y `take` tienen un bit por cada ranura, el más bajo para la ranura 0: una ranura puede aceptar objetos, darlos, hacer las dos cosas o quedar bloqueada como un botón, con cualquier clic que acepte un cofre. Sin ningún bit, es un menú de botones, como sin esta llamada. `inventory_click` sigue llegando antes de cada clic y puede cancelarlo. Después `virtual_menu` envía `click` cuando los objetos ya se han movido, también si el clic no movió nada, y `closed` con lo que había en las ranuras. Esos objetos son del plugin, así que debe guardarlos en cada clic: al cerrar el menú solo se devuelve lo que lleva el cursor. `conflict` para un menú sin seguimiento, `unsupported` para un yunque, `bad_argument` para un bit más allá de la última ranura y `denied` para el menú de otro plugin o uno que ya está abierto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 425 | 1.25 | region, server, live | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_set_virtual_interactive(uint64_t ctx, uint64_t inventory, uint64_t put, uint64_t take);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | El inventario devuelto por `inventory_open_virtual`. |
| `put` | `u64` | Las ranuras en las que los jugadores pueden poner objetos. |
| `take` | `u64` | Las ranuras de las que los jugadores pueden sacar objetos. |

Devuelve 0 si la operación se completa correctamente.

## crafting_transfer

Mueve los objetos del cliente a la mesa de trabajo abierta en una transacción atómica. Se llama desde un manejador de cargas en juego. Solo utiliza los nueve espacios de entrada y los 36 del inventario principal. Un traslado completo actualiza ambos inventarios y el resultado. Si se indica un canal de respuesta del plugin, la respuesta añade 1 si se aplicó o 0 si se rechazó. Antes llega `recipe_book_place`, y cancelarlo rechaza la transferencia.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 432 | 1.37 | net | `world_write` | `modded_clients` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_crafting_transfer(uint64_t ctx, const uint8_t* moves_ptr, size_t moves_len, uint32_t use_max, const uint8_t* reply_ptr, size_t reply_len, const uint8_t* reply_prefix_ptr, size_t reply_prefix_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `moves` | `bytes` | De 1 a 45 grupos de tres bytes: origen (1 a 45), destino (1 a 9) y cantidad positiva por conjunto. |
| `use_max` | `bool` | Coloca el mayor número posible de conjuntos completos. |
| `reply` | `str` | Canal de juego opcional para la respuesta. |
| `reply_prefix` | `bytes` | Hasta 128 bytes antes del resultado. Vacío si no hay canal. |

Devuelve 0 si la operación se completa correctamente.

## player_item_sequence

Lee el número de la última transacción de objetos confirmada para este plugin y jugador. Compruébalo en otra llamada. Se guarda con el inventario. Un recibo dañado devuelve bad_layout. Si ya hay 1024 ID de plugins registrados, un ID nuevo recibe budget_exceeded.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 445 | 1.58 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_item_sequence(uint64_t ctx, uint64_t player, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador cuyo inventario es accesible desde esta llamada. |

Resultado: `i64`. Cero antes de la primera transacción y después el último número confirmado.

## player_item_transaction

Prepara los reemplazos y las recompensas juntos en un comando de región del remitente o en el primer manejador de player_use_item que ponga handled en true. Otras llamadas devuelven wrong_phase. Si falta la ranura usada, no cambia o la solicitud no es válida, devuelve bad_argument. Solo la falta de espacio devuelve denied. Una pila desactualizada, un número incorrecto, una ranura repetida u otra escritura en conflicto, como after_use, devuelven conflict. Un NBT mal formado o un recibo dañado devuelven bad_layout. Superar los límites de recibos o efectos devuelve budget_exceeded. Si el comando falla, el uso se cancela o se vuelve a escribir en el inventario, el plan puede descartarse sin aviso. Consulta player_item_sequence más tarde.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 446 | 1.58 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_item_transaction(uint64_t ctx, uint64_t player, int64_t sequence, const uint8_t* request_ptr, size_t request_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El remitente del comando o el jugador que usa el objeto. |
| `sequence` | `i64` | El siguiente número, empezando por uno. Usa el mismo número al reintentar. |
| `request` | `bytes` | Un compuesto NBT sin nombre de hasta 262144 bytes, contando tanto before como after. La lista changes contiene de 1 a 41 ranuras distintas. Cada entrada tiene un Int llamado slot y las pilas opcionales before y after. Una pila ausente indica una ranura vacía. La lista opcional give añade de 1 a 36 pilas tras los reemplazos. Un comando puede enviar solo give. |

Devuelve 0 si la operación se completa correctamente.

## item_crafting_remainder

Devuelve el objeto que suele quedar en la cuadrícula de fabricación al gastar una unidad del ingrediente. Queda uno, con sus componentes por defecto. `not_found` si no queda ningún objeto o si no está disponible. `bad_handle` si la entrada no es válida, se ha retirado el objeto o la entrada es de otro registro. `wrong_phase` durante la carga o antes de que estén listos los registros de objetos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 480 | 1.90 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_item_crafting_remainder(uint64_t ctx, uint64_t item, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | La entrada del ingrediente en el registro de objetos. |

Resultado: [`handle:registry_entry`](README.md#handles). La entrada del objeto que queda en el registro.

## item_potion

Lee el contenido de poción de una pila, los efectos base antes de la aplicación y el color visible. No aplica efectos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 489 | 1.104 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_item_potion(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `stack` | `bytes` | La pila en NBT. |

Resultado: `bytes`. Un compuesto NBT con el valor guardado `contents`, la lista `base_effects` y el entero de 32 bits `color`. Cada efecto tiene un `id`. Si falta `duration`, en ticks y con -1 para que no termine, o `amplifier`, vale 0. Si falta `ambient`, es false, `show_particles` es true y `show_icon` es igual que `show_particles`. `amplifier` es un byte que se lee sin signo, de 0 a 255. Devuelve cero bytes si falta el componente o la pila está vacía.

## trade_price

Calcula el primer coste con las mismas reglas que el menú de comercio. No cambia la oferta, las existencias ni el jugador. Devuelve `wrong_phase` durante la carga o antes de que estén listos los registros de objetos y `bad_argument` si la oferta o el cliente no son válidos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 515 | 1.140 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_trade_price(uint64_t ctx, const uint8_t* offer_ptr, size_t offer_len, uint32_t villager, int32_t reputation, int32_t hero, int32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `offer` | `bytes` | Lista NBT sin nombre de un proveedor de intercambios con una sola oferta, hasta 1 MiB. |
| `villager` | `bool` | Recalcula el precio especial para el cliente de un aldeano. Con false usa el valor guardado. |
| `reputation` | `i32` | Reputación con este aldeano. Usa 0 para el precio guardado. |
| `hero` | `i32` | Amplificador de Héroe de la aldea de 0 a 255 o -1 sin efecto. Usa -1 para el precio guardado. |

Resultado: `i32`. Cantidad de objetos del primer coste, entre 1 y el límite de la pila.

## enchantment_conflicts

Indica si los encantamientos son iguales o si uno excluye al otro. Durante la carga devuelve `wrong_phase`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 517 | 1.142 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_enchantment_conflicts(uint64_t ctx, uint64_t first, uint64_t second);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `first` | [`handle:registry_entry`](README.md#handles) | El primer encantamiento. |
| `second` | [`handle:registry_entry`](README.md#handles) | El segundo encantamiento. |

Devuelve 1 si se cumple la condición y 0 si no.

## enchantment_supports

Indica si las reglas actuales permiten aplicar el encantamiento a este tipo de objeto. Durante la carga devuelve `wrong_phase`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 518 | 1.142 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_enchantment_supports(uint64_t ctx, uint64_t enchantment, uint64_t item, uint32_t primary);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `enchantment` | [`handle:registry_entry`](README.md#handles) | El encantamiento. |
| `item` | [`handle:registry_entry`](README.md#handles) | El tipo de objeto. |
| `primary` | `bool` | Exige además que sea un objeto principal para la selección por niveles. |

Devuelve 1 si se cumple la condición y 0 si no.

## item_enchantment_preview

Elige encantamientos sin aplicarlos ni usar la semilla del jugador. Omite los niveles existentes. Devuelve `wrong_phase` durante la carga y `not_found` si falta la etiqueta.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 519 | 1.142 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_item_enchantment_preview(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, int32_t cost, int64_t seed, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `stack` | `bytes` | Una pila de objetos no vacía en NBT, incluidos los cambios en `enchantable`. |
| `cost` | `i32` | El coste en niveles antes del ajuste aleatorio, de 1 a 238609311. |
| `seed` | `i64` | La semilla para un nuevo generador de números aleatorios de tipo clásico. |
| `tag` | `str` | Una etiqueta de encantamientos sin `#` o una cadena vacía para incluirlos todos. |

Resultado: `bytes`. Una lista NBT en orden de selección. Cada compuesto contiene `id` de tipo cadena y `level` de tipo Int. La lista está vacía si ningún encantamiento cumple los requisitos.

## item_defaults

Los valores predeterminados registrados para un tipo de objeto antes de aplicar las sustituciones o eliminaciones de la pila. Devuelve `wrong_phase` en `on_load`, incluso al volver a cargar el plugin.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 520 | 1.142 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_item_defaults(uint64_t ctx, uint64_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | El tipo de objeto. |

Resultado: `bytes`. Un compuesto NBT binario con los identificadores completos de los componentes como claves.

## player_drop_slot

Prepara un lanzamiento desde el inventario de quien ejecuta el comando. Devuelve `not_found` si la ranura está vacía. Un segundo lanzamiento, una entrega, una transacción de objetos o una escritura en el inventario del remitente producen `conflict` en la misma llamada, sin importar el orden. Devuelve `denied` para cualquiera que no sea quien ejecuta el comando y para un objeto vinculado, `wrong_phase` si el comando se ejecuta dentro de otro lanzamiento o cambio de inventario, `stale_handle` para un jugador que se está yendo y `budget_exceeded` para una pila demasiado grande para la llamada. Aunque el comando tenga éxito, tanto `item_drop` como `entity_spawn` deben permitir el lanzamiento. Se rechaza con `changed` si, desde la llamada, el remitente se movió, cambió de mundo, de modo de juego o de ranura seleccionada, o abrió o cerró un menú, aunque lo hiciera el propio comando. Consulta `player_drop_result`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 582 | 1.169 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_drop_slot(uint64_t ctx, uint64_t player, int64_t request, uint32_t slot, int32_t amount, uint32_t scatter);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador que ejecuta este comando. |
| `request` | `i64` | Un número positivo elegido por el plugin para asociar la solicitud con el resultado. Reutilizarlo no impide otro lanzamiento. |
| `slot` | `u32` | Una ranura del inventario de 0 a 40, incluidas las de armadura y la mano secundaria. |
| `amount` | `i32` | Cantidad que se retirará. Debe ser al menos uno y se limita a las unidades disponibles. Editar el objeto que se va a lanzar no cambia esta cantidad. |
| `scatter` | `bool` | Con true, el objeto sale en una dirección aleatoria. Con false, sale en la dirección en la que mira el jugador. |

Devuelve 0 si la operación se completa correctamente.

## player_drop_stack

Prepara una pila nueva para que la lance quien ejecuta el comando, sin sacarla de su inventario. Comparte el límite y las comprobaciones de `player_drop_slot`. Una llamada correcta solo pone la solicitud en cola.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 583 | 1.169 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_drop_stack(uint64_t ctx, uint64_t player, int64_t request, const uint8_t* stack_ptr, size_t stack_len, uint32_t scatter);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador que ejecuta este comando. |
| `request` | `i64` | Un número positivo elegido por el plugin para asociar la solicitud con el resultado. Reutilizarlo no impide otro lanzamiento. |
| `stack` | `bytes` | Una etiqueta compuesta de objeto sin nombre, de hasta 262144 bytes. La cantidad debe respetar el límite de la pila. |
| `scatter` | `bool` | Con true, el objeto sale en una dirección aleatoria. Con false, sale en la dirección en la que mira el jugador. |

Devuelve 0 si la operación se completa correctamente.

## item_compost_chance

La probabilidad, de 0 a 1, de que un objeto de una pila añada una capa a un compostador. Depende del componente `compostable` de la pila y de los paquetes de datos cargados. Un compostador con 7 capas o más no acepta nada, así que su probabilidad es 0. Devuelve `not_found` para una pila vacía o un objeto que los compostadores no aceptan, `unsupported` si un paquete de datos hace que la probabilidad dependa de algo más que el estado de bloque del compostador, `bad_argument` para una pila o un estado no válidos y `wrong_phase` durante la carga. Si el NBT está mal formado o sobran bytes al final, devuelve `bad_layout`. Solo se admiten estados de compostador. Las operaciones aritméticas y las reglas que requieren más de 256 pasos de proveedores también devuelven `unsupported`, igual que un predicado con nombre, un `uniform` o `binomial` cuyos límites o intentos se sortean a su vez y un `binomial` cuyo `p` no es un simple número.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 609 | 1.176 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_item_compost_chance(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t state, double* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `stack` | `bytes` | La pila de objetos como NBT. |
| `state` | `u32` | El estado de bloque del compostador. En vanilla, uno vacío siempre gana la primera capa. |

Resultado: `f64`. La probabilidad. 0 también indica un objeto que los compostadores aceptan sin ganar nunca una capa.

## item_parse

Lee un objeto escrito como en un comando, por ejemplo `minecraft:stick[max_stack_size=5]`. Lo que viene después no se lee.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1516 | 1.900 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_item_parse(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `text` | `str` | El texto. |

Resultado: `bytes`. Un compuesto NBT: `item`, una pila de uno, y `read`, cuántas unidades UTF-16 del texto ocupa, o si no `error`, qué tiene de malo, en inglés, como lo dice un comando.

## menu_info

El menú que un jugador tiene abierto, con lo que esta llamada haya cambiado en él. Su propio inventario también es uno, con el número 0.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1525 | 1.900 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_menu_info(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |

Resultado: `bytes`. Un compuesto NBT: `number`, otro en cada apertura, `id`, el ID de contenedor que llevan los paquetes, 0 para el suyo propio, `last_id`, el último que tuvo un menú suyo, al que sigue el próximo, de 1 a 100, `menu`, el ID del tipo de menú, `inventory` para el suyo propio o `mount` para el de un animal, `size`, las ranuras por encima de las suyas, `slots`, todas, y `title`. Las que tenga: `container`, el del propio plugin, `world` y `pos` de su bloque, `entity`, `of`, el ID del bloque o del tipo de entidad, `name`, lo escrito en un yunque, y `offers`, lo que vende un comerciante. `keeps` es 1 si lo que hay dentro se queda en el menú al cerrarse en lugar de volver al jugador.

## inventory_find

El inventario de cualquier cosa que tenga uno. Lo que se pone en él se aplica cuando termina la llamada. `not_found` si no hay ninguno.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1526 | 1.900 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_find(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `holder` | `bytes` | Un compuesto NBT con uno de estos, un identificador: `player`, `ender_chest` de un jugador, `menu` de un jugador, que tiene todas las ranuras de lo que tiene abierto y su cursor al final, o `quiet_menu`, las mismas ranuras, donde una mesa no hace nada con lo que se pone, `entity`, `equipment` de una entidad, 8 ranuras desde la mano principal hasta la silla, o `quiet_equipment`, las mismas ranuras, donde nadie oye lo que se pone. O bien `container`, el número de uno de este plugin que alguien tenga abierto, o `block`, su posición, con su `world`. |

Resultado: [`handle:inventory`](README.md#handles). El inventario, para esta llamada.

## inventory_read

Todas las ranuras de un inventario a la vez.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1527 | 1.900 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_read(uint64_t ctx, uint64_t inventory, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | El inventario. |

Resultado: `bytes`. Una lista NBT con una pila de objetos por ranura, y un compuesto vacío para la que esté vacía.

## menu_open

Abre un menú a un jugador cuando termina la llamada, salvo que un controlador de `container_open` lo cancele. Los clics mueven objetos en él como en cualquier otro. Los jugadores que abren el mismo contenedor lo comparten, y desaparece cuando el último lo cierra.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1528 | 1.900 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_menu_open(uint64_t ctx, uint64_t player, const uint8_t* menu_ptr, size_t menu_len, const uint8_t* title_ptr, size_t title_len, const uint8_t* over_ptr, size_t over_len, const uint8_t* items_ptr, size_t items_len, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `menu` | `str` | El ID del tipo de menú, o vacío para guiarse por el bloque o la entidad. |
| `title` | `bytes` | El título como componente de texto NBT, o vacío para el suyo propio. |
| `over` | `bytes` | Lo que muestra, como en `inventory_find`: `player`, `ender_chest`, `entity`, `block` o `container`, con cualquier número que elija el plugin para uno nuevo. Vacío para un menú que funciona por sí mismo, como el de un yunque. `station`, una posición en el mundo del jugador, es lo mismo en ese bloque, y se cierra al alejarse de él salvo que `stay` sea 1. Con `keep` a 1, lo que hay en sus propias ranuras sigue siendo del plugin, y el jugador no lo recupera al cerrarse. `id`, de 1 a 100, es el ID de contenedor que recibe en lugar del siguiente. `offers`, una lista como la que recibe `menu_set_offers`, es el menú de un comerciante que las vende. |
| `items` | `bytes` | Con qué empieza un contenedor nuevo o un menú que funciona por sí mismo, como lo da `inventory_read`, o vacío para nada. |

Resultado: `i64`. El número del menú, que `menu_info` tiene cuando está abierto.

## menu_close

Cierra el menú que un jugador tiene abierto cuando termina la llamada. Si no tiene ninguno abierto, cierra su propio inventario, si es lo que ve en pantalla.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1529 | 1.900 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_menu_close(uint64_t ctx, uint64_t player);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |

Devuelve 0 si la operación se completa correctamente.

## menu_set_title

Cambia el título del menú que un jugador tiene abierto, que se le envía de nuevo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1530 | 1.900 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_menu_set_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `title` | `bytes` | El título, como componente de texto NBT. |

Devuelve 0 si la operación se completa correctamente.

## menu_refresh

Envía de nuevo a un jugador todo lo de su inventario y del menú que tiene abierto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1531 | 1.900 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_menu_refresh(uint64_t ctx, uint64_t player);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |

Devuelve 0 si la operación se completa correctamente.

## menu_property

Uno de los números que un menú muestra además de sus objetos, como el avance de la flecha de un horno.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1532 | 1.900 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_menu_property(uint64_t ctx, uint64_t player, int32_t property, int32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `property` | `i32` | Su lugar, como en el protocolo. Un yunque tiene tres más: 1 es cuántos objetos gasta la reparación, 2 el menor coste que ya es demasiado y 3 si los encantamientos pueden superar su nivel máximo. |

Resultado: `i32`. El número, 0 si el menú no tiene ninguno ahí.

## menu_set_property

Cambia uno de esos números. En un menú que lo conserva, como el coste de un yunque, la página de un atril, los efectos de un faro o las ranuras de un fabricador, cuenta. En otro solo lo ve el jugador, hasta que el servidor envíe el suyo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1533 | 1.900 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_menu_set_property(uint64_t ctx, uint64_t player, int32_t property, int32_t value);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `property` | `i32` | Su lugar, como en `menu_property`. |
| `value` | `i32` | El número. |

Devuelve 0 si la operación se completa correctamente.

## container_revision

Dice si uno de los contenedores de este plugin cambió, sin leerlo. `not_found` si nadie lo tiene abierto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1537 | 1.900 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_container_revision(uint64_t ctx, int64_t container, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `container` | `i64` | Su número. |

Resultado: `i64`. Un número que crece con cada cambio.

## item_upgrade

Una pila de objetos que guardó una versión anterior de Minecraft, tal como la guarda esta. `bad_argument` para una que no se puede leer.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1538 | 1.900 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_item_upgrade(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `item` | `bytes` | La pila de objetos como NBT, con la forma que tenía en esa versión. |
| `version` | `i32` | La versión de datos de esa versión, como 3700 para 1.20.4. |

Resultado: `bytes`. La pila de objetos como NBT.

## menu_set_offers

Cambia lo que vende el menú de un comerciante, si el plugin lo abrió con `offers`. `unsupported` para cualquier otro.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1548 | 1.900 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_menu_set_offers(uint64_t ctx, uint64_t player, const uint8_t* offers_ptr, size_t offers_len, uint32_t show);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `offers` | `bytes` | Una lista NBT de ofertas, cada una como se guardan las de un aldeano. |
| `show` | `bool` | Si el jugador las ve ahora. Lo que paga se comprueba con ellas en cualquier caso. |

Devuelve 0 si la operación se completa correctamente.

## item_to_packet

Una pila de objetos tal como la lleva un paquete a un cliente, para un paquete que escribe un plugin: cuántos son y, si no es 0, el número del objeto y lo que tiene además. `bad_argument` para una que no se puede leer.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1620 | 1.900 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_item_to_packet(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `item` | `bytes` | La pila de objetos como NBT, o ningún byte para ninguna. |

Resultado: `bytes`. Sus bytes en el paquete.

## item_from_packet

La pila de objetos que un paquete a un cliente lleva en un punto. `bad_argument` donde no hay ninguna.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1621 | 1.900 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_item_from_packet(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `data` | `bytes` | Los bytes del paquete a partir de la pila de objetos. Puede haber más después. |

Resultado: `bytes`. Un compound NBT: `item`, la pila de objetos como NBT, omitida para ninguna, y `size`, cuántos de los bytes ocupó.

## menu_leave

Cierra el menú que un jugador tiene abierto cuando termina la llamada, sin avisar a su cliente. Este sigue mostrando el menú hasta que se abre otro en su lugar, así que el puntero del ratón se queda donde está, o hasta `menu_close`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1622 | 1.900 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_menu_leave(uint64_t ctx, uint64_t player);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |

Devuelve 0 si la operación se completa correctamente.
