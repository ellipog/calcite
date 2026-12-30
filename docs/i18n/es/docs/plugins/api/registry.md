---
title: Registros personalizados
description: Añade bloques, objetos, recetas y otras entradas propias de un plugin antes de que se cargue el mundo.
---

# Registros personalizados

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Los plugins registran sus entradas al cargarse. Los identificadores nuevos se añaden al final de los registros sincronizados. Consulta las reglas de recarga en `registry_register` y `recipe_register`.

## registry_register

Registra una entrada al cargar el plugin. Los mundos guardan su ID con espacio de nombres. Con `reconfigure`, el mismo plugin puede volver a declarar un objeto con cambios compatibles en sus valores predeterminados, `swings` o `breaks_blocks` y conservar el identificador de referencia. Si el objeto tiene una base de vanilla, usa `reloadable:1b` para sustituir su definición o `{retired:1b}` para reservar su ID para las pilas guardadas.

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

## recipe_register

Registra una receta durante la carga. Usa el prefijo `minecraft:` con `crafting_shaped`, `crafting_shapeless`, `crafting_transmute`, `smelting`, `blasting`, `smoking`, `campfire_cooking`, `brewing`, `stonecutting`, `smithing_transform` o `smithing_trim`. Los paquetes de datos tienen prioridad. De forma predeterminada, los cambios requieren reiniciar el servidor. Con `plugin-reload-registry-policy=reconfigure`, una recarga correcta sustituye toda la lista de recetas del plugin. Las recetas omitidas se eliminan. Máximo de 256 recetas por plugin y 1024 en total. En recetas con forma, sin forma y de transmutación, usa `player_only` con valor true para excluirlas de la fabricación automática y de la mezcla de tintes. Comprueba los permisos del jugador en `craft_item`. El valor predeterminado es false. Para un adorno, especifica el identificador de `pattern` en lugar de `result`. El servidor omite las recetas sin un patrón disponible. Registra la receta personalizada y su ejemplo calcite:example mediante recipe_register después del serializador. Las recetas de serializadores personalizados de los datapacks conservan solo el tipo, por lo que los ejemplos deben declararse mediante esta API.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 233 | 1.6 | global, solo durante la carga | `registries` | `custom_registries` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_recipe_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | ID de receta en el espacio de nombres de este plugin, de hasta 256 bytes. |
| `definition` | `str` | JSON de paquete de datos de hasta 8192 bytes. Los resultados y los ingredientes de la cuadrícula admiten objetos del juego u objetos basados en ellos que este plugin ya haya registrado. Desde 1.107, una casilla de la cuadrícula también puede ser una sola etiqueta de objetos, como `#minecraft:planks`. En la cuadrícula, `{item, components}` exige que cada componente indicado coincida por completo, incluidos los valores predeterminados del objeto. Estas recetas no aparecen en el libro. Los resultados y las comprobaciones de la cuadrícula admiten nombres, descripción, modelo de objeto, datos de modelo personalizados, `minecraft:potion_contents` y `minecraft:potion_duration_scale` (coma flotante de 0 a 64). Una poción puede combinar una base del juego y hasta 32 efectos personalizados (1–1000000 ticks, amplificador 0–255). Las estaciones usan como entradas ID del juego o listas no vacías de ID. La cocción y el cortapiedras usan un solo `ingredient`. La cocción requiere `cookingtime` (1–32767 ticks). El campo opcional `experience` admite de 0 a 32767 y debe valer 0 para las hogueras. En alquimia, `input` y `reagent` son objetos con `item` y el filtro opcional `potion_contents.potions` para pociones base. `output` produce un objeto por cada frasco que coincida. La herrería requiere `base`, admite `template` y `addition` opcionales y produce un solo objeto en `result`. La transmutación toma ID de Minecraft o listas sin coincidencias para `input` y `material`. Copia los cambios de componentes del objeto de entrada a un único `result` de Minecraft distinto, sin sobrescribir componentes. `material_count` fija de 1 a 8 casillas, 1 por defecto. En alquimia se puede filtrar `potion_contents.effects` con `contains`, `count` y `size`. Cada prueba asocia ID de efectos con intervalos opcionales de `duration` y `amplifier` y valores booleanos `ambient` y `visible`. Cada lista y prueba admite de 1 a 32 entradas. Si se especifican `potions` y `effects`, deben cumplirse ambos filtros. |

Devuelve 0 si la operación se completa correctamente.

## recipe_stream

Codifica las recetas de la tabla activa para clientes modificados. Incluye recetas de paquetes de datos cargados y declaraciones de plugins que un códec de flujo vanilla compatible pueda representar. Los serializadores de fabricación personalizados pueden aportar un ejemplo shaped o shapeless validado en `calcite:example`. Las recetas solo para jugadores se incluyen. Se omiten los ingredientes con condiciones de componentes y los matchers personalizados sin ejemplo. Devuelve `wrong_phase` antes de que las recetas estén listas.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 431 | 1.37 | global, region, net, server, live | `modded_clients` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_recipe_stream(uint64_t ctx, const uint8_t* serializers_ptr, size_t serializers_len, uint64_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `serializers` | `str` | Identificadores con espacio de nombres de los serializadores que admite el cliente, separados por espacios. Límite de 32 KiB. |
| `offset` | `u64` | Primer byte que se lee. Cada llamada devuelve hasta 1 MiB. Avanza por la longitud recibida hasta obtener un resultado vacío, sin cambiar los demás argumentos. Léelo todo en una sola llamada del plugin, ya que las recetas pueden cambiar entre una y otra. |

Resultado: `bytes`. Número de grupos como VarInt. Cada grupo contiene un identificador de serializador, un VarInt con el número de recetas y, para cada receta, su identificador y el cuerpo del códec de red vanilla.

## recipe_holders_stream

Codifica las recetas activas como referencias de receta vanilla, incluidos los tipos de receta presentes. Los serializadores de fabricación personalizados pueden aportar un ejemplo shaped o shapeless validado en `calcite:example`. Las recetas solo para jugadores se incluyen. Se omiten los ingredientes con condiciones de componentes y los matchers personalizados sin ejemplo. Devuelve `wrong_phase` antes de que las recetas estén listas.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 433 | 1.37 | global, region, net, server, live | `modded_clients` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_recipe_holders_stream(uint64_t ctx, uint64_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `offset` | `u64` | Primer byte que se lee. Cada llamada devuelve hasta 1 MiB. Avanza por la longitud recibida hasta obtener un resultado vacío, sin cambiar los demás argumentos. Léelo todo en una sola llamada del plugin, ya que las recetas pueden cambiar entre una y otra. |

Resultado: `bytes`. Cantidad de tipos e identificadores numéricos de tipo en VarInt, seguidos de la cantidad de recetas en VarInt. Cada receta contiene su identificador, el identificador numérico de su serializador en VarInt y el cuerpo del códec vanilla.

## data_pack_file

Añade un archivo al paquete de datos de este plugin, `plugin/<id>`, como si el plugin lo trajera. Úsalo para archivos que dependen de la configuración del plugin. Gana a un archivo que el plugin traiga en la misma ruta, y una segunda llamada para una ruta reemplaza a la primera. Los archivos valen solo para este arranque, así que añádelos cada vez que el plugin carga. Solo para un plugin que se ejecuta de forma nativa, como el `data/` de un paquete. Un plugin WASM recibe `unsupported`. Con `require-trusted-plugins=true` se omiten salvo que el plugin sea de confianza. Un plugin que añade archivos no se puede recargar en vivo. `data_pack_put` crea en cambio un segundo paquete, y también pueden usarlo los plugins WASM.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 506 | 1.134 | global, solo durante la carga | `registries` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_pack_file(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* contents_ptr, size_t contents_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `path` | `str` | La ruta del archivo en el paquete, `data/<namespace>/` y más, como `data/kettle/recipe/infusion.json`, de hasta 200 bytes. Cada parte tiene solo letras minúsculas, dígitos, `_`, `-` y `.`, hasta 100, no empieza ni termina con `.` y no es un nombre que Windows abra como dispositivo, como `con`. Cualquier otra cosa devuelve `bad_argument`, igual que un archivo donde otro añadido necesita una carpeta. |
| `contents` | `bytes` | Los bytes del archivo. |

Devuelve 0 si la operación se completa correctamente.

## loot_table_add

Añade grupos a una tabla de botín durante la carga. Se tiran después de los de la tabla, en el orden de carga de los plugins, y se vuelven a añadir cada vez que se cargan los paquetes de datos. No se ejecuta código del plugin al tirar la tabla. El servidor registra una adición que no puede usar y carga la tabla sin ella. De forma predeterminada, los cambios requieren reiniciar el servidor. Con `plugin-reload-registry-policy=reconfigure`, una recarga sustituye toda la lista de este plugin y las tablas cambian en el siguiente `/reload`. Máximo de 256 adiciones por plugin y 1024 en total.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 548 | 1.157 | global, solo durante la carga | `registries` | `custom_registries` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_loot_table_add(uint64_t ctx, const uint8_t* table_ptr, size_t table_len, const uint8_t* definition_ptr, size_t definition_len, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `table` | `str` | El ID de la tabla, como `minecraft:chests/simple_dungeon` o `minecraft:blocks/stone`, de hasta 256 bytes. |
| `definition` | `str` | JSON de paquete de datos de hasta 8192 bytes: un objeto que solo contiene `pools`, una lista no vacía de grupos de botín. |
| `flags` | `u32` | Indicadores de `LootAdd`. Con 0 no se toca una tabla que viene de uno de los paquetes de datos del mundo, y con `data_packs` se añaden los grupos también ahí. |

Devuelve 0 si la operación se completa correctamente.

## advancement_list

Enumera los progresos que el servidor ha cargado, una vez aplicados todos los paquetes de datos. Lee todas las páginas en una sola llamada, ya que una recarga puede cambiar la lista. Devuelve `bad_argument` si `after` no es válido, `not_found` si ya no está cargado y `unsupported` en una llamada sin acceso a los datos del servidor. Con `whole_world`, `advancement_ids` los da todos a la vez en el ámbito del servidor.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 586 | 1.171 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_advancement_list(uint64_t ctx, const uint8_t* after_ptr, size_t after_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `after` | `str` | Empieza con una cadena vacía. Para la página siguiente, pasa el último ID recibido. La lectura comienza después de él. |

Resultado: `str`. IDs completos en el orden del servidor, uno por línea, hasta 1024 y 1 MiB. Vacío al final de la lista.

## advancement_info

Lee un progreso cargado, una vez aplicados todos los paquetes de datos. Nunca lee un archivo. Devuelve `bad_argument` si el ID no es válido, `not_found` si el progreso no existe, `budget_exceeded` si supera 1 MiB y `unsupported` en una llamada sin acceso a los datos del servidor.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 587 | 1.171 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_advancement_info(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `id` | `str` | El ID del progreso. El espacio de nombres predeterminado es `minecraft`. |

Resultado: `bytes`. Un compuesto NBT sin nombre. `id`, `parent` y `root` son cadenas, `children` y `criteria` son listas de cadenas y `requirements` es una lista de listas así, en las que basta un criterio de cada una. `name` es el componente de texto que muestra el chat. `display` es un compuesto con `title`, `description`, `icon`, `frame` (`task`, `goal` o `challenge`), `background` y los indicadores de tipo byte `show_toast`, `announce_to_chat` y `hidden`. `parent` falta en una raíz o si el progreso superior no está cargado, `root` si algún antecesor no está cargado, `display` si el progreso nunca se muestra y `background` si no hay ninguno. Las versiones posteriores pueden añadir campos.

## advancement_ids

Todos los progresos que existen, también los que solo dan recetas, en una sola lista. `advancement_list` da los mismos ID página a página como texto, también en una llamada de una región.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1518 | 1.900 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_advancement_ids(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Una lista NBT con el ID de cada uno, en el orden en que los tiene el servidor.

## advancement_read

Qué es un progreso: cómo se muestra, dónde está en su árbol y qué hace falta para completarlo. `not_found` si ninguno tiene este ID.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1519 | 1.900 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_advancement_read(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `id` | `str` | Su ID. El espacio de nombres predeterminado es `minecraft`. |

Resultado: `bytes`. Un compuesto NBT: `id`, `name` tal como aparece en el chat, `criteria`, una lista con los nombres de los criterios, `requirements`, una lista de listas de ellos en la que basta uno de cada una, `parent` si tiene, `root` y `children`, por ID. Uno que se muestra también tiene `display` con `title`, `description`, `icon`, `frame` (`task`, `goal` o `challenge`), `background` si tiene, `toast`, `announce`, `hidden`, `x` e `y`.

## recipe_add

Añade una receta mientras el servidor está en marcha. Sigue ahí hasta `/reload`, un reinicio o `recipe_remove`. `conflict` si ya hay una con ese ID y `bad_argument` si no es una receta.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1540 | 1.900 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_recipe_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* recipe_ptr, size_t recipe_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El ID de la receta, en cualquier espacio de nombres. |
| `recipe` | `bytes` | Un compuesto NBT con los campos que tiene una receta de un paquete de datos. El resultado es una pila de objetos completa con cualquier componente. Un ingrediente puede ser un compuesto con `calcite:exact`, una lista de pilas de objetos, para aceptar solo esas. El resultado de una receta de herrería tiene también los componentes de su base, salvo que `calcite:copies` sea falso. Una receta de fabricación, herrería o cocción con `calcite:by_claim` en verdadero solo corresponde donde la nombra una reclamación de `recipes`. |

Devuelve 0 si la operación se completa correctamente.

## recipe_remove

Quita una receta hasta `/reload` o un reinicio, también una de un paquete de datos. `not_found` si no existe esa receta.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1541 | 1.900 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_recipe_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El ID de la receta. |

Devuelve 0 si la operación se completa correctamente.

## recipe_reset

Devuelve las recetas a como las tienen los paquetes de datos, o las quita todas.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1542 | 1.900 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_recipe_reset(uint64_t ctx, uint32_t empty);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `empty` | `bool` | Si se quitan todas las recetas. |

Devuelve 0 si la operación se completa correctamente.

## recipe_names

El ID de cada receta, en el orden en que el servidor las prueba.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1543 | 1.900 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_recipe_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Una lista NBT de cadenas.

## recipe_read

Una receta, tal como la acepta `recipe_add`. `not_found` si no existe esa receta.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1544 | 1.900 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_recipe_read(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El ID de la receta. |

Resultado: `bytes`. Un compuesto NBT con los campos de la receta.

## recipe_match

Lo que haría una cuadrícula de fabricación, sin fabricarlo. Usa las recetas tal como estaban al empezar la llamada. `not_found` si no hace nada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1545 | 1.900 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_recipe_match(uint64_t ctx, int32_t width, int32_t height, const uint8_t* items_ptr, size_t items_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `width` | `i32` | El ancho de la cuadrícula, de 1 a 3. |
| `height` | `i32` | El alto de la cuadrícula, de 1 a 3. |
| `items` | `bytes` | Un compuesto NBT con las pilas de objetos por casilla, contadas desde 0 fila por fila. Omite las casillas vacías. |

Resultado: `bytes`. Un compuesto NBT con `recipe`, su ID, `result`, la pila que hace, y `remaining`, las pilas que quedan en la cuadrícula por casilla, como los cubos vacíos.

## advancement_load

Añade un progreso mientras el servidor está en marcha. El resto de la llamada puede leerlo y concederlo, y los clientes se enteran al terminar el tick, con el aviso si para entonces se ha concedido. `keep` indica si el mundo lo conserva, en su paquete de datos `bukkit`, como hace Paper. Uno que no se conserva sigue ahí hasta `/reload` o un reinicio. `conflict` si ya hay uno con ese ID y `bad_argument` si no es un progreso o, con `keep`, si su ID no puede ser el nombre de un archivo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1645 | 1.900 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_advancement_load(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* json_ptr, size_t json_len, uint32_t keep);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `id` | `str` | Su ID. El espacio de nombres predeterminado es `minecraft`. |
| `json` | `str` | El progreso, tal como lo tiene el archivo de un paquete de datos. |
| `keep` | `bool` | Si el mundo lo conserva. |

Devuelve 0 si la operación se completa correctamente.

## advancement_remove

Quita un progreso de lo que el mundo conserva para `advancement_load`. Como en Paper, sigue ahí hasta `/reload` o un reinicio, así que todavía se le puede conceder a un jugador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1646 | 1.900 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_advancement_remove(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `id` | `str` | Su ID. El espacio de nombres predeterminado es `minecraft`. |

Resultado: `bool`. Si el mundo lo conservaba.

## brew_mix_add

Añade una mezcla para los soportes para pociones mientras el servidor funciona. Usa una unidad del ingrediente y convierte cada botella que acepta en el resultado. Las mezclas van antes que las recetas, primero la última añadida. No están en la lista de recetas, pero `recipe_read` y `recipe_remove` aceptan sus ID. Permanece hasta un reinicio, `brew_mix_remove` o una recarga de los plugins. `conflict` si ya hay una mezcla o una receta con su ID y `bad_argument` si no es una mezcla.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1700 | 1.900 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_brew_mix_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* mix_ptr, size_t mix_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El ID de la mezcla, en cualquier espacio de nombres. |
| `mix` | `bytes` | Un compuesto NBT con `input`, lo que va en las casillas de las botellas, `ingredient` y `result`, una pila de objetos completa con cualquier componente. Los dos primeros son un ingrediente como los que acepta `recipe_add`, o `calcite:asks` para que el evento `brew_mix` pregunte por cada pila. Las casillas dejan entrar objetos y no pilas, así que con `calcite:asks` di cuáles en `input_items` e `ingredient_items`, cada uno también un ingrediente. Sin el segundo una mezcla nunca se prepara, a no ser que otra receta acepte el objeto del ingrediente. |

Devuelve 0 si la operación se completa correctamente.

## brew_mix_remove

Quita una mezcla. `not_found` si no existe esa mezcla.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1701 | 1.900 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_brew_mix_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El ID de la mezcla. |

Devuelve 0 si la operación se completa correctamente.

## brew_mix_reset

Quita todas las mezclas que añadieron los plugins.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1702 | 1.900 | server | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_brew_mix_reset(uint64_t ctx);
```

Devuelve 0 si la operación se completa correctamente.

## data_pack_put

Pone un archivo en un segundo paquete de datos del plugin, `plugin/<id>/made`, que se carga después de los paquetes del mundo y de la carpeta `data` del plugin. Pueden usarlo los plugins nativos y los WASM, a diferencia de `data_pack_file`, que añade archivos al paquete que trae el plugin. Puede añadir entradas a cualquier registro y etiqueta de cualquier espacio de nombres, y cambiar lo que tiene el juego. El paquete se crea de nuevo cada vez que se carga el plugin, así que da todos los archivos cada vez. Con el servidor en marcha, el plugin solo se puede recargar si da los mismos archivos. Devuelve `bad_argument` si la ruta o el JSON no son válidos, con el motivo en `last_error`. Devuelve `denied` sin la capacidad `console` para lo que puede ejecutar comandos: `function`, `structure`, `worldgen`, `trial_spawner` y las etiquetas de funciones. Si el paquete no se puede leer al iniciar el servidor, este desactiva el plugin y se inicia sin él.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1703 | 1.900 | global, solo durante la carga | `registries` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_pack_put(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* contents_ptr, size_t contents_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `path` | `str` | La ruta del archivo en el paquete, como `data/my_plugin/enchantment/zap.json`. La carpeta de un overlay puede ir antes de `data`, y `pack.mcmeta` también es un archivo. |
| `contents` | `bytes` | El contenido del archivo, de 16 MiB como máximo. |

Devuelve 0 si la operación se completa correctamente.

## data_pack_read

Lee los archivos JSON de una carpeta de los paquetes de datos que se cargan, antes que el mundo: el paquete propio de Minecraft, los del mundo y los de los plugins cargados antes que este. Lo que da este plugin aún no está. Devuelve `bad_argument` si no es una carpeta que pueda tener un paquete.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1704 | 1.900 | global, solo durante la carga | `registries` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_pack_read(uint64_t ctx, const uint8_t* folder_ptr, size_t folder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `folder` | `str` | La carpeta en cada espacio de nombres, como `tags/item` o `enchantment`. También cuentan las carpetas que contiene. |

Resultado: `bytes`. Un compuesto NBT con una lista para el ID de cada archivo: el archivo tal como lo tiene cada paquete, como array de bytes, primero el del paquete más bajo.
