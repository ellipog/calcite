---
title: Generación de mundos
description: Cómo generar una dimensión con un plugin, desde solo su terreno hasta un generador completo.
---

# Generación de mundos

Un proveedor `"worldgen"` genera el terreno de una dimensión. El servidor lo llama en sus hilos de trabajo de chunks, una vez por chunk y etapa, y el plugin lee y escribe el chunk de sección en sección, cada una de 16x16x16.

```calx
import calcite.{AbiError, WorldgenCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "slab")
pub struct Slab {
    terrain: Terrain
}

// Vanilla's runtime block-state ID for stone.
const STONE: u32 = 1

// The overworld is solid stone up to Y 0 and air above.
@override("worldgen", target: "minecraft:overworld", replace: true)
pub fn terrain(ctx: WorldgenCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    for y in stage.min_y / 16..0 {
        var section = try ctx.worldgen_section_read(y)
        for i in 0usize..4096 { section.states[i] = STONE }
        try ctx.worldgen_section_write(y, section)
    }
    return []
}
```

La reclamación funciona como en [Proveedores](providers.md): requiere la capacidad `providers` y un objetivo que sea un ID de dimensión, como `minecraft:overworld`, o `*` para todas las dimensiones. También requiere `replace: true`, salvo que envuelva etapas. La prioridad más alta gana una dimensión, y el operador puede fijar una en `plugins/overrides.toml`. Sin `stages:`, la reclamación solo cubre la etapa `terrain`, que rellena los estados de bloque, y no puede envolver.

`stages:` elige qué cubre la reclamación, como una máscara: `1 << stage` por cada [`WorldgenStage`](../../../../../docs/plugins/api/types.md#worldgenstage), 128 para el punto de aparición, 256 para la búsqueda de estructuras, 512 para la de biomas y 1024 para las alturas base. `stages: 36` cubre `terrain` y `features`. Omite `replace: true` para envolver las etapas de chunk. Con `stages:`, `@override` registra con `worldgen_claim` en lugar de `provider_claim`. `worldgen_claim` falla con `bad_argument` para una máscara vacía, un bit desconocido o un objetivo que no sea `*` ni un ID con espacio de nombres, con `conflict` cuando el plugin ya reclama una de las etapas para el objetivo, y con `wrong_phase` después de la carga.

## Cuándo se ejecuta {#when-it-runs}

El servidor debe compilar los proveedores nativos desde el código fuente, con `compile-source-plugins=true` y el ID en `trusted-source-plugins`, no en `trusted-plugins`. Una biblioteca nativa precompilada no puede generar terreno. Un proveedor WASM no necesita ninguno de los dos ajustes. Las grabaciones guardan el terreno aplicado; la reproducción lee esos resultados sin llamar al proveedor.

Sin la característica, `provider_claim` falla con `unsupported` y el plugin no carga. `@override` hace su reclamación mientras el plugin carga, esté o no la característica, así que un proveedor que deba ser opcional necesita su propio registro. Una forma es poner el proveedor en un plugin aparte. Otra mantiene un solo plugin: implementa `Part` a mano, haz que su `part_target` llame al `part_target` del proveedor generado solo cuando `has_feature(FEATURE_WORLDGEN)` sea verdadero y reenvía `part_call` a él.

Una envoltura de `initial_mobs` puede mantener u omitir la aparición de mobs de vanilla y añadir entidades con `worldgen_add_entity`, pero no puede inspeccionar ni modificar los mobs de vanilla. Vanilla sigue generando sus mobs después de la iluminación. Las entidades del proveedor usan los identificadores y semillas habituales. La reproducción usa la decisión y las entidades grabadas.

En la máscara de etapas, las reglas de superficie y el tallado forman una sola etapa, `surface_and_carvers`, salvo que un plugin reclame `carvers`. Entonces `surface_and_carvers` solo aplica las reglas de superficie y `carvers` se ejecuta después. Una envoltura que solo delega en vanilla debe producir exactamente el mismo chunk que vanilla.

El punto de aparición, la búsqueda de estructuras y de biomas y las alturas base solo admiten reemplazos. Una máscara de envoltura que incluya cualquiera de estas operaciones devuelve `bad_argument`.

Para `structure_starts`, un reemplazo devuelve mediante `invocation_output` una lista NBT de inicios de estructuras en el formato de guardado. Un inicio inválido descarta el resultado completo y genera una advertencia. Solo se usa vanilla si se solicita explícitamente. La reproducción usa el resultado grabado sin llamar al proveedor, y los inicios se recargan sin cambios desde el mundo guardado.

Las llamadas se ejecutan en varios hilos de trabajo a la vez, así que el proveedor no debe conservar estado entre ellas. Todo lo que necesita un chunk sale de la etapa, la semilla y las propias secciones del chunk. Una llamada que falla o produce un fallo grave cuenta para el límite de fallos del plugin, y una vez que el plugin queda desactivado, la siguiente reclamación o vanilla generan los chunks posteriores.

## Un generador completo {#a-whole-generator}

`@generator` convierte el plugin en el generador de una dimensión. Vanilla no hace nada en las etapas que indica. Si una etapa falla, el chunk no se genera y vanilla no la sustituye. Se registra con `worldgen_generator` mientras se carga el plugin.

```calx
import calcite.{AbiError, BlockPos, GlobalCtx, PROVIDER_WORLDGEN_OP_STAGE, VANILLA_PART_FEATURES, WORLDGEN_STAGE_FEATURES, WORLDGEN_STAGE_TERRAIN, WorldgenCtx}
import calcite.attrs.{generator, plugin}

@plugin(id: "plateau")
pub struct Plateau {
    generator: Generate
}

const STONE: u32 = 1

// The height of the land, which a world keeps from the day it's made.
pub fn settings(_ctx: GlobalCtx) -> List<u8> ! AbiError { return [80] }

// Structure starts, terrain, surface and carvers, features, and the spawn position: 1 + 4 + 8 + 32 + 128.
@generator(target: "minecraft:overworld", version: "1", stages: 173, settings: "settings")
pub fn generate(ctx: WorldgenCtx, op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let top = i32((try ctx.worldgen_config())[0])
    if op != PROVIDER_WORLDGEN_OP_STAGE { return BlockPos { x: 0, y: top, z: 0 }.encode() }
    let info = try ctx.worldgen_stage()
    if info.stage == WORLDGEN_STAGE_TERRAIN {
        for y in info.min_y / 16..top / 16 {
            var section = try ctx.worldgen_section_read(y)
            for i in 0usize..4096 { section.states[i] = STONE }
            try ctx.worldgen_section_write(y, section)
        }
    }
    if info.stage == WORLDGEN_STAGE_FEATURES { try ctx.worldgen_place_vanilla(VANILLA_PART_FEATURES) }
    return []
}
```

`stages` es la suma de `1 << stage` para cada etapa y de estas operaciones:

| Bit | Valor | Qué abarca |
| --- | --- | --- |
| 0 | 1 | `structure_starts` |
| 1 | 2 | `biomes` |
| 2 | 4 | `terrain` |
| 3 | 8 | `surface_and_carvers` |
| 5 | 32 | `features` |
| 6 | 64 | `initial_mobs` |
| 7 | 128 | El punto de aparición |
| 8 | 256 | `/locate structure` |
| 9 | 512 | `/locate biome` |
| 10 | 1024 | Las alturas base |
| 11 | 2048 | `carvers` |

Vanilla hace las etapas que la máscara no incluye. Si `initial_mobs` falla, el chunk se termina sin sus primeros mobs. Una llamada de `/locate` que falla no encuentra nada.

Vanilla ajusta al suelo las estructuras que dispone. Reclama las alturas base cuando el terreno no sea el de vanilla; si no, las aldeas quedan a la altura que tendría el terreno de vanilla. `/place structure`, y `/locate structure` sin una reclamación, siguen usando las alturas de vanilla.

### Lo que recuerda un mundo {#what-a-world-remembers}

La primera vez que un mundo se abre con un generador, guarda el plugin del generador, su `version`, sus etapas y sus ajustes en `data/calcite/generator.dat`, en la carpeta de la dimensión. Un mundo que ya existía también recibe el archivo, y sus chunks antiguos quedan como están.

El servidor no arranca si falta el plugin o si su `version` o sus etapas son distintas de las del archivo, porque los chunks nuevos no encajarían con los antiguos. Instala la versión con la que se creó el mundo o borra el archivo para aceptar la nueva. Los ajustes guardados tienen prioridad sobre los del plugin. `settings` solo da ajustes a un mundo que no tenga ninguno, y si son distintos queda registrado.

Cambia `version` siempre que la misma semilla y los mismos ajustes vayan a producir otros chunks.

### Trabajo que abarca muchos chunks {#work-that-covers-many-chunks}

Los chunks se generan en cualquier orden y en varios hilos. Todo lo que sea mayor que un chunk, como los ríos o las montañas erosionadas, debe salir igual sea cual sea el chunk que lo pida primero. Calcúlalo para un área fija a partir de la semilla y de la posición del área, y compártelo con `worldgen_cache_put`. La caché solo sirve para ganar velocidad y guarda 256 MiB por plugin: un valor puede desaparecer en cualquier momento, así que claves iguales deben dar siempre bytes iguales. La primera llamada que no encuentra una clave calcula su valor, y las demás que la piden esperan en `worldgen_cache_get` hasta que se guarde o esa llamada termine. No pidas una clave cuyo valor no vayas a guardar.

Una etapa dispone de 500 ms, y el chunk que llena la caché puede necesitar más. Aumenta `worldgen-budget-ms` para el plugin en [`plugins/capabilities.toml`](capabilities-and-budgets.md): de forma predeterminada, cinco llamadas que agoten su tiempo en un minuto desactivan el plugin, y un mundo con el generador desactivado no crea chunks nuevos. Una compilación WASM dispone además de solo 2 millones de instrucciones por cada milisegundo de su presupuesto, que el código pesado puede agotar varias veces antes.

`features` también puede leer y modificar los ocho chunks que rodean al suyo. Allí el terreno y las cuevas ya están siempre terminados, pero quizá no sus propios elementos. En las demás etapas, usa la caché o vuelve a calcular la parte del vecino.

El módulo [`calcite.noise`](https://github.com/ellipog/calcite/blob/main/plugins/sdk/noise.calx) tiene ruido Perlin, simplex y celular, octavas con crestas y colinas redondeadas, deformación, splines, semillas y hashes, y `Grid`, un cuadrado de alturas que se puede compartir mediante la caché. Los resultados son iguales en todas las plataformas y en WASM.

### Datos guardados con un chunk {#data-kept-with-a-chunk}

`keep_with_chunk(ctx, record)` guarda un registro `@save(per: Owner.Chunk)` mientras se genera su chunk, a partir de `terrain`, y `kept_with_chunk<T>(ctx, chunk_x, chunk_z)` lo lee en una etapa posterior. Cuando el chunk está en el mundo, es el registro guardado del chunk, y `T.of(ctx, chunk)` lo lee desde el evento `chunk_load`. Ambas funciones están en `calcite.kit`.

[Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md) (en inglés) es un generador de toda la superficie que usa todo esto.

## Caché del trabajador {#worker-cache}

Activa `init` (3) con `provider_claim_ops(claim, 9)` durante la carga, o `init` y `shutdown` (4) con la máscara `25`. Solo se aplica a reclamaciones de chunks; las del punto de aparición y la búsqueda de estructuras no cambian. `init` recibe la semilla bruta, la Y mínima, la altura y el ID del mundo. Devuelve hasta 64 KiB mediante `invocation_output`. Las etapas leen esos bytes después del ID de operación en `invocation_input`. El host mantiene el caché inmutable por reclamación y copia del trabajador.

Produce los mismos bytes para las mismas entradas. No guardes estado en variables globales nativas ni en la memoria WASM. Los hooks no disponen de chunk, RNG de etapa ni reloj del servidor. El caché puede reconstruirse tras un periodo de inactividad. `shutdown` recibe sus bytes al retirar la copia normalmente. La reproducción lee el terreno grabado sin ejecutar los hooks.

## Llamadas {#calls}

Solo un `WorldgenCtx` las tiene. Llamadas a través de la ABI desde otro ámbito, fallan con `wrong_scope`. En una llamada de worldgen que no es una etapa de chunk, como la operación `spawn_position`, las llamadas de etapa de chunk fallan con `wrong_phase`.

| Llamada | Devuelve | Reglas y errores |
| --- | --- | --- |
| `worldgen_stage()` | Un `StageInfo`: el handle del mundo, el tipo de dimensión, `chunk_x`, `chunk_z`, los valores `min_y` y `height` del mundo, y la `stage`. | |
| `worldgen_seed()` | Una semilla `u64` derivada de la semilla del mundo, el ID del plugin, el chunk y la etapa, igual cada vez que se genera el chunk. | |
| `worldgen_raw_seed()` | La semilla original del mundo (`i64`). Las dimensiones de Vanilla la comparten; los mundos dinámicos usan la semilla de `world_create`. | |
| `worldgen_section_read(section_y)` | Una `ChunkSection`: 4096 IDs de estado de bloque en el índice `(y * 16 + z) * 16 + x`, 64 IDs de bioma y el número de bloques que no son aire. `section_y` es el índice de la sección, la Y del bloque dividida entre 16. | `bad_argument` para una sección fuera del mundo. |
| `worldgen_section_write(section_y, section)` | Nada. El host vuelve a contar `non_air`. | `bad_argument` para una sección fuera del mundo o un ID de estado o de bioma desconocido. `bad_layout` si `states` o `biomes` tienen una longitud incorrecta o `reserved` no es 0. |
| `worldgen_heightmap_write(heightmap, heights)` | Nada. | 256 alturas `i32` little-endian del primer bloque libre, en orden `z * 16 + x`, entre `min_y` y `min_y + height`, ambos incluidos. |
| `worldgen_add_entity(kind, at, nbt)` | Nada. | La posición debe estar dentro del chunk. El NBT adicional va vacío o contiene un compuesto sin nombre ni pasajeros. El host fija el tipo y la posición. |
| `worldgen_add_block_entity(pos, nbt)` | Nada. | Un compuesto sin nombre con un `id` de entidad de bloque conocido. El host usa la posición indicada y solo conserva el resultado si el terreno final contiene allí un bloque del tipo correspondiente. |
| `worldgen_density(function, x, y, z)` | La densidad en un bloque. | Resuelve la función en `REGISTRY_DENSITY_FUNCTION` con `id_resolve` durante la etapa. El muestreo usa la semilla y los paquetes de datos de la dimensión que se está generando, sin consumir números aleatorios de la etapa. |
| `worldgen_config()` | Los ajustes del generador en este mundo. | `unsupported` para una reclamación que no es un `@generator`. |
| `worldgen_cache_get(key)`, `worldgen_cache_put(key, value)` | Bytes que comparten los hilos de la reclamación en este mundo. Una clave tiene hasta 64 bytes y un valor hasta 16 MiB. | `not_found` para una clave que no está. |
| `worldgen_block_get(pos)`, `worldgen_section_read_at(chunk_x, section_y, chunk_z)` | El estado de un bloque, o una sección. | `out_of_region` fuera del chunk o, en `features`, fuera de los ocho que lo rodean. |
| `worldgen_block_set(pos, state, flags)` | Nada. | Solo funciona en `features`. |
| `worldgen_schedule_tick(pos, target, priority)` | Nada. El bloque o fluido recibe el tick cuando el chunk está cargado. | |
| `worldgen_place_vanilla(parts)` | Nada. Vanilla coloca los elementos de los biomas, las piezas de las estructuras o su tallado sobre el resultado de la etapa. | `conflict` para una parte que ya se ejecutó. `wrong_phase` para el tallado fuera de `surface_and_carvers` y para lo demás fuera de `features`. |
| `worldgen_place_feature(id, pos, seed)` | Nada. | Solo funciona en `features`. `not_found` si no existe. |
| `worldgen_place_template(id, pos, mirror, rotation, integrity, seed, entities)` | Nada. | Solo funciona en `features`. Una plantilla que falta deja un aviso en el registro. |
| `worldgen_start_structure(structure, any_biome)` | Nada. Vanilla dispone la estructura. | Solo funciona en `structure_starts`. |
| `worldgen_data_write(key, value)`, `worldgen_data_read(chunk_x, chunk_z, key)` | Los datos del plugin guardados con un chunk, hasta 64 KiB cada uno. | `not_found` cuando no hay ninguno. |

Estas responden por el generador propio de vanilla en la dimensión, en cualquier lugar del mundo, sea lo que sea lo que un plugin haya generado allí: `worldgen_height_at`, `worldgen_column_read`, `worldgen_biome_at`, `worldgen_climate` y `worldgen_sea_level`.

Lo que una llamada coloca en `features` se aplica cuando termina, en el orden en que lo pidió, así que la misma llamada no puede volver a leerlo. Escribir una sección entera descarta los bloques puestos antes en ella.

`worldgen_sections_read()` y `worldgen_sections_write(bytes)` transfieren una etapa entera. El búfer contiene exactamente `height / 16` registros `ChunkSection` consecutivos en orden little-endian, de abajo arriba. Usa `ChunkSection.decode_all` y `ChunkSection.encode_all` para convertirlo. La lectura incluye las escrituras pendientes; una escritura en bloque rechazada no sustituye ninguna sección pendiente.

Las secciones, los mapas de altura y las entidades solo se aplican si la llamada termina con éxito.

`world_name` también funciona en una llamada de worldgen, para el mundo de `StageInfo`.

Referencia (en inglés): [worldgen](../../../../../docs/plugins/api/worldgen.md), [el proveedor `"worldgen"`](../../../../../docs/plugins/api/providers.md).
