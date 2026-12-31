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

Añade un archivo al paquete de datos de este plugin, `plugin/<id>`, como si el plugin lo trajera. Úsalo para archivos que dependen de la configuración del plugin. Gana a un archivo que el plugin traiga en la misma ruta, y una segunda llamada para una ruta reemplaza a la primera. Los archivos valen solo para este arranque, así que añádelos cada vez que el plugin carga. Solo para un plugin que se ejecuta de forma nativa, como el `data/` de un paquete. Un plugin WASM recibe `unsupported`. Con `require-trusted-plugins=true` se omiten salvo que el plugin sea de confianza. Un plugin que añade archivos no se puede recargar en vivo.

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

Enumera los progresos que el servidor ha cargado, una vez aplicados todos los paquetes de datos. Lee todas las páginas en una sola llamada, ya que una recarga puede cambiar la lista. Devuelve `bad_argument` si `after` no es válido, `not_found` si ya no está cargado y `unsupported` en una llamada sin acceso a los datos del servidor.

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
