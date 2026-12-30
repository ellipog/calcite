---
title: Generación de mundos
description: Cómo generar el terreno de una dimensión con un proveedor de worldgen, sección de chunk a sección de chunk.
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

`stages:` elige qué cubre la reclamación, como una máscara: `1 << stage` por cada [`WorldgenStage`](../../../../../docs/plugins/api/types.md#worldgenstage), 128 para el punto de aparición y 256 para la búsqueda de estructuras. `stages: 36` cubre `terrain` y `features`. Omite `replace: true` para envolver las etapas de chunk. Con `stages:`, `@override` registra con `worldgen_claim` en lugar de `provider_claim`. `worldgen_claim` falla con `bad_argument` para una máscara vacía, un bit desconocido o un objetivo que no sea `*` ni un ID con espacio de nombres, con `conflict` cuando el plugin ya reclama una de las etapas para el objetivo, y con `wrong_phase` después de la carga.

**`complete` (1.132)**. Solo se ofrece en `--render-generator` y `--check-generator` con un único plugin. No está disponible en el servidor. Genera un chunk independiente a partir de aire, con sus biomas y elementos del terreno. Calcite calcula los mapas de altura. Las herramientas omiten la aparición inicial de mobs de vanilla y comparan las entidades que proporciona el generador. `complete` requiere `complete_worldgen`, el modo de sustitución, una dimensión concreta y la máscara 512 sin otros bits. Las solicitudes de otras etapas de chunk para esa dimensión, incluidos los comodines, y de tipos de característica devuelven `conflict`. La posición de aparición (128) y la búsqueda de estructuras (256) se pueden solicitar aparte, cada una con su propia solicitud.

`@override("worldgen", target: "minecraft:overworld", replace: true, stages: 512)`

En un servidor en marcha esa solicitud falla con `unsupported` y el plugin no se carga, así que úsala en un plugin hecho para las herramientas. Para previsualizar el plugin que publicas, regístralo a mano como en [Cuándo se ejecuta](#when-it-runs): solicita 512 cuando `has_feature(FEATURE_COMPLETE_WORLDGEN)` sea verdadero y tus etapas habituales en caso contrario.

Devuelve `calcite.complete_chunk.biome_plane(columns)` con 16 IDs de bioma registrados en orden `4 * quart_z + quart_x` para las secciones de aire omitidas. Las secciones escritas usan 64 IDs propios. Si hay un error o el plano no es válido, se descartan todas las escrituras. El resultado debe ser independiente del orden y los reintentos. No escribas nunca fuera de los límites del chunk. Todo el chunk tiene el presupuesto de tiempo de una etapa, 500 ms de forma predeterminada.

## Cuándo se ejecuta {#when-it-runs}

Las bibliotecas nativas pueden generar terreno, tanto si las compilas tú como si lo hace el servidor. Una precompilada necesita lo mismo que cualquier otra: con `require-trusted-plugins=true`, su ID en `trusted-plugins`. Para que el servidor la compile desde el código fuente, usa `compile-source-plugins=true` y pon el ID en `trusted-source-plugins`. Un proveedor WASM no necesita ninguno de estos ajustes. En Calcite 1.0 y 1.1, una biblioteca nativa precompilada no puede generar terreno. Las grabaciones guardan el terreno aplicado; la reproducción lee esos resultados sin llamar al proveedor.

Sin la característica, `provider_claim` falla con `unsupported` y el plugin no carga. `@override` hace su reclamación mientras el plugin carga, esté o no la característica, así que un proveedor que deba ser opcional necesita su propio registro. Una forma es poner el proveedor en un plugin aparte. Otra mantiene un solo plugin: implementa `Part` a mano, haz que su `part_target` llame al `part_target` del proveedor generado solo cuando `has_feature(FEATURE_WORLDGEN)` sea verdadero y reenvía `part_call` a él.

Una envoltura de `initial_mobs` puede mantener u omitir la aparición de mobs de vanilla y añadir entidades con `worldgen_add_entity`, pero no puede inspeccionar ni modificar los mobs de vanilla. Vanilla sigue generando sus mobs después de la iluminación. Las entidades del proveedor usan los identificadores y semillas habituales. La reproducción usa la decisión y las entidades grabadas.

En la máscara de etapas, las reglas de superficie y el tallado forman una sola etapa, `surface_and_carvers`. Vanilla intercala ambas operaciones, por lo que no se pueden reclamar por separado. Una envoltura que solo delega en vanilla debe producir exactamente el mismo chunk que vanilla.

Los mundos superplanos y de depuración también ejecutan estas etapas. Allí, una envoltura de `terrain` recibe las capas planas, o aire en un mundo de depuración, y `surface_and_carvers` de vanilla no cambia nada.

Por ahora, la selección del punto de aparición y la búsqueda de estructuras solo admiten reemplazos. Una máscara de envoltura que incluya cualquiera de estas operaciones devuelve `bad_argument`.

Para `structure_starts`, un reemplazo devuelve mediante `invocation_output` una lista NBT de inicios de estructuras en el formato de guardado. Un inicio inválido descarta el resultado completo y genera una advertencia. Solo se usa vanilla si se solicita explícitamente. La reproducción usa el resultado grabado sin llamar al proveedor, y los inicios se recargan sin cambios desde el mundo guardado.

Para quitar algunos inicios antes de colocar las estructuras, envuelve solo esta etapa con `stages: 1`. El ejemplo pide los inicios a la siguiente capa con `Prune.call_next` y conserva todas las estructuras salvo las minas abandonadas. Un inicio describe lo previsto para este chunk. No confirma que ya se hayan colocado bloques.

`/locate`, los mapas de exploración, los ojos de ender y los delfines ignoran este filtro. Pueden señalar el inicio de una estructura que nunca llega a generarse.

```calx
import calcite.{AbiError, STATUS_BUDGET_EXCEEDED, WorldgenCtx}
import calcite.attrs.{override, plugin}
import calcite.structure_filter.{StructureFilter}

@plugin(id: "cutstarts", api: "1.98")
pub struct Cutstarts {
    prune: Prune
}

@override("worldgen", target: "minecraft:overworld", stages: 1)
pub fn prune(ctx: WorldgenCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    let data = try Prune.call_next(ctx, op, input)
    let starts = match StructureFilter.read(stage, data.copy()) {
        ok(value) => value,
        err(e) => {
            if e.code == STATUS_BUDGET_EXCEEDED { return data }
            fail e
        },
    }
    return starts.retain(|start| start.structure != "minecraft:mineshaft")
}
```

`StructureFilter.read` espera NBT independiente con identificadores que incluyan el espacio de nombres, las coordenadas del chunk actual y una lista no vacía de piezas. Cada pieza debe tener seis coordenadas enteras en orden en el arreglo `BB`. El filtro rechaza entradas incorrectas o duplicadas, más de 64 contenedores anidados y datos que superen los 2 MiB por tamaño codificado o según el cálculo de NBT del servidor. El servidor sigue comprobando las referencias al registro y a las plantillas.

Si el tamaño codificado o el tamaño del NBT calculado por el servidor supera los 2 MiB, el SDK devuelve `STATUS_BUDGET_EXCEEDED`. Se devuelve el mismo estado si se superan los 64 contenedores anidados. El ejemplo omite el filtrado de todo el chunk y devuelve sin cambios los bytes de la siguiente capa. Así se conservan todos los inicios y continúa la generación. Los demás errores siguen haciendo que falle el proveedor.

Con `len` y `get` puedes leer el identificador de la estructura, las coordenadas del chunk, el número de referencias y las piezas con sus identificadores y límites inclusivos. `retain` conserva el orden y todos los bytes de cada inicio que se mantiene, incluidos los campos desconocidos. Si conservas todo, devuelve los bytes originales. Si lo quitas todo, devuelve una lista vacía codificada. Un búfer de bytes vacío reutilizaría el resultado de la siguiente capa.

Las llamadas se ejecutan en varios hilos de trabajo a la vez, así que el proveedor no debe conservar estado entre ellas. Todo lo que necesita un chunk sale de la etapa, la semilla y las propias secciones del chunk. Una llamada que falla o produce un fallo grave cuenta para el límite de fallos del plugin. Su chunk no se envía ni se guarda, y el servidor lo vuelve a pedir. Lo mismo ocurre si una envoltura ignora una llamada fallida que tiene debajo.

Cuando el plugin queda desactivado, no se generan chunks nuevos en las dimensiones en las que genera hasta que el servidor se reinicia con un plugin que funcione. Ni la siguiente reclamación ni vanilla lo sustituyen, porque sus chunks no encajarían con el resto del mundo. Los chunks ya guardados se siguen cargando.

El mundo guarda en `data/calcite/generators.dat`, dentro de su carpeta, qué plugins generan cada una de sus dimensiones, con sus versiones y el orden en que se ejecutan. El servidor lo guarda antes de guardar el primer chunk y lo compara en cada inicio. Un plugin nuevo para el mundo se añade. Si fuera a reemplazar a uno que ya generó parte del mundo, sigue el antiguo, sean cuales sean sus prioridades. Un mundo en el que no genera ningún plugin no tiene ese archivo.

El servidor no arranca si los chunks nuevos pueden no encajar con los guardados: cuando un plugin del archivo ya no está, genera menos que antes, se ejecuta en otro orden o tiene una versión que no continúa la guardada, o cuando `plugins/overrides.toml` elige otro. Esto vale también para las envolturas. Si un plugin abre un mundo así con el servidor en marcha, solo ese mundo queda cerrado.

Para seguir con los plugins instalados ahora, pon un archivo vacío llamado `clear-generators` en la carpeta `data/calcite/` del mundo e inicia el servidor. Borra la lista de todas las dimensiones, quita ese archivo y conserva la lista anterior junto a la nueva. Lo necesitas para cambiar de generador, para quitar una envoltura y para arrancar con una lista dañada de la que no tienes copia.

Si una versión nueva crea los mismos chunks a partir de la misma semilla, indica en `plugin.toml` qué versiones continúa:

```toml
[worldgen]
continues = ">=1.4, <2"
```

Sin eso, los mundos que generó la versión antigua no arrancan con la nueva, y `/plugin update` y `/update --plugins` la omiten si algún mundo de la carpeta del servidor necesita la antigua. Volver a una versión anterior también cuenta como cambio: tras `/plugin rollback`, la versión anterior tiene que nombrar la más nueva, o hay que borrar la lista.

Si el plugin tiene ajustes que cambian sus chunks, deja que el mundo los conserve. Al cargar, ofrécelos con `worldgen_config_offer(dimension, config)`, con hasta 64 KiB en un formato propio, para cada dimensión en la que genera, o con `*` para las que no nombres. En cada llamada de generación, léelos con `worldgen_config()`. El mundo conserva en el mismo archivo la configuración con la que el plugin genera una dimensión por primera vez. Entre todas las dimensiones y plugins conserva hasta 8 MiB, y un mundo que se abre con el servidor en marcha queda cerrado si su configuración superara ese límite.

Si alguien cambia después los ajustes del plugin, ese mundo sigue con los que tiene, para que los chunks nuevos encajen, y el registro lo indica en cada inicio. Al borrar la lista, como se explica arriba, toma los nuevos. El servidor compara los bytes, así que ofrece los mismos bytes para los mismos ajustes. Una versión nueva del plugin recibe la configuración que ofreció la antigua, así que nombra una versión en `continues` solo si puedes leer su configuración.

Un árbol puede crecer hasta el chunk vecino y afectar a lo que crezca allí después. Para reproducir esos cambios en un orden fijo, usa `calcite.population` (API 1.46 o posterior). Ofrece `population_config(x, z, width, depth, origins)` con `worldgen_config_offer`. Los cuatro primeros números definen una cuadrícula periódica de ventanas, en chunks. Indica cada chunk que se va a poblar (un origen) una vez con respecto a las coordenadas X y Z mínimas de la ventana, incluidos los que necesites en el borde de un chunk a su alrededor.

En cada llamada, obtén la ventana con `for_stage(ctx)` y llama a `window.run(terrain)` con un `Populator` nuevo que contenga tu terreno y tu generador de números aleatorios. Ejecuta `populate` para cada origen en el orden guardado, con coordenadas absolutas de chunk. Escribe solo el chunk solicitado cuando termine con éxito. Forma la semilla del generador a partir de `worldgen_raw_seed()` y de `x` y `z` de la ventana, porque `worldgen_seed()` cambia según el chunk. Solo con `worldgen_raw_seed()`, todas las ventanas salen iguales. Usa ventanas pequeñas porque cada petición vuelve a poblar la ventana entera. El orden es independiente del recorrido de los jugadores.

Las ventanas no comparten cambios, así que lo que cruza el borde de una ventana puede quedar cortado allí. Para que un origen del borde haga lo mismo que en su propia ventana, forma la semilla de cada origen a partir de `worldgen_raw_seed()` y de sus propias coordenadas de chunk, y no dejes que dependa de lo que escribieron otros orígenes.

[Mapas de mundos y generadores](../guide/maps.md) explica cómo dibujar sin un servidor lo que crea un generador y cómo comprobar que crea los mismos chunks cada vez.

## Ruido {#noise}

`calcite.noise` crea formas aleatorias suaves para colinas, cuevas y vetas de mineral. Este generador levanta colinas de piedra con cuatro capas de ruido simplex:

```calx
import calcite.{AbiError, WorldgenCtx}
import calcite.attrs.{override, plugin}
import calcite.noise.{Scale, Simplex}

@plugin(id: "hills")
pub struct Hills {
    terrain: Terrain
}

// Vanilla's runtime block-state ID for stone.
const STONE: u32 = 1

// Hills up to 30 blocks above or below Y 64.
@override("worldgen", target: "minecraft:overworld", replace: true)
pub fn terrain(ctx: WorldgenCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    var hills = try Simplex.octaves(try ctx.worldgen_raw_seed(), 4)
    hills.scale = Scale.all(1.0 / 200.0)
    var heights = List<i32>()
    for i in 0..256 {
        let x = f64(stage.chunk_x * 16 + i % 16)
        let z = f64(stage.chunk_z * 16 + i / 16)
        let hill = hills.at2(x, z, frequency: 2.0, amplitude: 0.5, normalized: true)
        heights.push(i32.saturate(64.0 + 30.0 * hill))
    }
    for y in stage.min_y / 16..6 {
        var section = try ctx.worldgen_section_read(y)
        for i in 0usize..4096 {
            if y * 16 + i32.wrap(i / 256) < heights[i % 256] { section.states[i] = STONE }
        }
        try ctx.worldgen_section_write(y, section)
    }
    return []
}
```

Hay dos tipos. El ruido simplex tiene formas más cerradas y empinadas, y el de Perlin, más amplias y suaves. Los valores van de -1 a 1, aunque el ruido de Perlin puede pasarse 0,04 de cada extremo. `Simplex.seeded(seed)` y `Perlin.seeded(seed)` son un solo campo cada uno. De `at1` a `at3`, los métodos leen el valor en un punto de una a tres coordenadas, y el ruido simplex tiene también `at4`.

`octaves` apila hasta 1024 campos distintos y falla con `bad_argument` si pides más. El primero cuenta por completo. Cada uno de los siguientes tiene `frequency` veces la frecuencia y `amplitude` veces el peso del anterior. `normalized` divide la suma entre los pesos y la mantiene en el rango de un solo campo. Sin esa opción, cuatro capas con `amplitude: 0.5` pueden alcanzar 1,875 veces ese rango. `scale` multiplica las coordenadas, cada una por su propio número. Con 1/200, las colinas más grandes quedan a unos 200 bloques unas de otras. Mantén las coordenadas ya escaladas a menos de dos mil millones de 0, también en la última capa, porque más allá los valores pueden ser enormes.

La misma semilla y las mismas coordenadas dan el mismo valor en todos los chunks, y no se usan los números aleatorios del servidor. Parte de `worldgen_raw_seed()`, porque `worldgen_seed()` cambia según el chunk y cortaría el terreno en cada borde de chunk. Usa otra semilla para cada forma, como `seed.wrapping_add(1)` para las cuevas. `unseeded()` es un campo fijo que no necesita semilla. Una pila también puede contener varias veces el mismo campo, como en `Octaves<Perlin> { layers: [one; 4] }`, o un tipo tuyo que implemente `Noise`. Para el ruido del propio terreno de vanilla, usa [`worldgen_density`](#calls).

## Caché del trabajador {#worker-cache}

Activa `init` (3) con `provider_claim_ops(claim, 9)` durante la carga, o `init` y `shutdown` (4) con la máscara `25`. Solo se aplica a reclamaciones de chunks; las del punto de aparición y la búsqueda de estructuras no cambian. `init` recibe la semilla bruta, la Y mínima, la altura y el ID del mundo. Devuelve hasta 64 KiB mediante `invocation_output`. Las etapas leen esos bytes después del ID de operación en `invocation_input`. El host mantiene el caché inmutable por reclamación y copia del trabajador.

Produce los mismos bytes para las mismas entradas. No guardes estado en variables globales nativas ni en la memoria WASM. Los hooks no disponen de chunk, RNG de etapa ni reloj del servidor. El caché puede reconstruirse tras un periodo de inactividad. `shutdown` recibe sus bytes al retirar la copia normalmente. La reproducción lee el terreno grabado sin ejecutar los hooks.

## Tipos de característica {#feature-types}

Un proveedor `"feature"` es un tipo de característica del plugin, `Feature` en vanilla. El destino de la reclamación es el ID del tipo. Un archivo `worldgen/feature` del paquete de datos del plugin, o del de un mundo, puede tener entonces ese `type`, con cualquier otra cosa que el plugin quiera en él, y las características colocadas, los biomas y `/place feature` lo usan como cualquier otro.

```calx
@override("feature", target: "slab:pillar", replace: true)
pub fn pillar(ctx: WorldgenCtx, _op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let (x, y, z) = (i32_le(input, 4), i32_le(input, 8), i32_le(input, 12))
    var rows = List<u8>()
    for up in 0..1 + try ctx.worldgen_random_next(2) {
        put_i32_le(mut rows, x)
        put_i32_le(mut rows, y + up)
        put_i32_le(mut rows, z)
        put_u32_le(mut rows, STONE)
    }
    try ctx.worldgen_blocks_write(rows)
    return [1]
}
```

Necesita la capacidad `providers` y `replace: true`. `provider_claim` falla con `bad_argument` para `*` o una envoltura, con `unsupported` para uno de los tipos de vanilla y con `conflict` para una segunda reclamación del mismo tipo. Un tipo que reclaman dos plugins es del que tiene la prioridad más alta.

La entrada es el ID de la operación, las X, Y y Z del origen, la Y más baja del mundo y su altura, todo números little-endian de 4 bytes, y después el archivo de la característica como JSON. Responde con un byte, 1 si la característica colocó algo. `/place feature` dice que falló si no lo hizo.

Las llamadas son `worldgen_random_next`, `worldgen_height`, `worldgen_blocks_read` y `worldgen_blocks_write`. Solo funcionan en estas llamadas: en una etapa de chunk fallan con `wrong_phase`, igual que aquí las llamadas de las etapas de chunk. Los números aleatorios son los que vanilla daría a la característica, así que lo que se coloca después de ella depende de cuántos saca. Saca los mismos con la misma entrada. Varios chunks colocan características a la vez, cada uno en su propio hilo, así que no guardes estado entre llamadas.

Una biblioteca nativa precompilada también puede añadir tipos de característica. El servidor la llama desde varios hilos a la vez, así que su código debe estar preparado para eso. Si una llamada falla, su chunk queda sin hacer, igual que en una etapa de chunk. Si se desactiva un plugin con un tipo de característica, dejan de generarse chunks nuevos en todas las dimensiones, usen o no el tipo sus biomas.

La reproducción de una grabación vuelve a llamar al plugin.

## Llamadas {#calls}

Solo un `WorldgenCtx` las tiene. Llamadas a través de la ABI desde otro ámbito, fallan con `wrong_scope`. En una llamada de worldgen que no es una etapa de chunk, como la operación `spawn_position`, las llamadas de etapa de chunk fallan con `wrong_phase`.

| Llamada | Devuelve | Reglas y errores |
| --- | --- | --- |
| `worldgen_stage()` | Un `StageInfo`: el handle del mundo, el tipo de dimensión, `chunk_x`, `chunk_z`, los valores `min_y` y `height` del mundo, y la `stage`. | |
| `worldgen_seed()` | Una semilla `u64` derivada de la semilla del mundo, el ID del plugin, el chunk y la etapa, igual cada vez que se genera el chunk. | |
| `worldgen_raw_seed()` | La semilla original del mundo (`i64`). Las dimensiones de Vanilla la comparten; los mundos dinámicos usan la semilla de `world_create`. | |
| `worldgen_config()` | La configuración del plugin para el mundo que se está generando: la que el mundo conserva o la de `worldgen_config_offer`. | Vacía si no hay ninguna. |
| `worldgen_section_read(section_y)` | Una `ChunkSection`: 4096 IDs de estado de bloque en el índice `(y * 16 + z) * 16 + x`, 64 IDs de bioma y el número de bloques que no son aire. `section_y` es el índice de la sección, la Y del bloque dividida entre 16. | `bad_argument` para una sección fuera del mundo. |
| `worldgen_section_write(section_y, section)` | Nada. El host vuelve a contar `non_air`. | `bad_argument` para una sección fuera del mundo o un ID de estado o de bioma desconocido. `bad_layout` si `states` o `biomes` tienen una longitud incorrecta o `reserved` no es 0. `wrong_phase` en `initial_mobs`. |
| `worldgen_heightmap_write(heightmap, heights)` | Nada. | 256 alturas `i32` little-endian del primer bloque libre, en orden `z * 16 + x`, entre `min_y` y `min_y + height`, ambos incluidos. `bad_argument` para un mapa de altura que no existe o una altura fuera de ese rango. `bad_layout` si `heights` no mide 1024 bytes. `wrong_phase` en `initial_mobs`, `complete`. |
| `worldgen_add_entity(kind, at, nbt)` | Nada. | La posición debe estar dentro del chunk. El NBT adicional va vacío o contiene un compuesto sin nombre ni pasajeros. El host fija el tipo y la posición. `bad_argument` si una coordenada no es finita o supera los límites del mundo, el NBT no vacío no es un solo compuesto o el NBT tiene `Passengers`; `out_of_region` fuera del chunk, o por encima o por debajo del mundo; `bad_handle` para un handle que no es un tipo de entidad; `bad_layout` para NBT mal formado. |
| `worldgen_add_block_entity(pos, nbt)` | Nada. | Un compuesto sin nombre con un `id` de entidad de bloque conocido. El host usa la posición indicada y solo conserva el resultado si el terreno final contiene allí un bloque del tipo correspondiente. `bad_layout` para NBT mal formado; `bad_argument` si el NBT no es un solo compuesto o si `id` falta, no es un identificador o no nombra ninguna entidad de bloque; `out_of_region` fuera del chunk, o por encima o por debajo del mundo; `wrong_phase` en `initial_mobs`. |
| `worldgen_density(function, x, y, z)` | La densidad en un bloque. | Resuelve la función en `REGISTRY_DENSITY_FUNCTION` con `id_resolve` durante la etapa. El muestreo usa la semilla y los paquetes de datos de la dimensión que se está generando, sin consumir números aleatorios de la etapa. `bad_handle` para un handle que no es una entrada del registro de funciones de densidad. `wrong_phase` cuando la etapa no tiene fuente de densidad. `bad_argument` si el muestreo falla. |

`worldgen_sections_read()` y `worldgen_sections_write(bytes)` transfieren una etapa entera. El búfer contiene exactamente `height / 16` registros `ChunkSection` consecutivos en orden little-endian, de abajo arriba. Usa `ChunkSection.decode_all` y `ChunkSection.encode_all` para convertirlo. La lectura incluye las escrituras pendientes; una escritura en bloque rechazada no sustituye ninguna sección pendiente. `bad_layout` si `bytes` no son `height / 16` registros o un registro tiene `reserved` distinto de 0; `bad_argument` para un ID de estado o de bioma desconocido; `wrong_phase` en `initial_mobs`.

Las secciones, los mapas de altura y las entidades solo se aplican si la llamada termina con éxito.

Donde un tipo de característica coloca una característica:

| Llamada | Devuelve | Reglas y errores |
| --- | --- | --- |
| `worldgen_random_next(bits)` | Los siguientes `bits` bits aleatorios de la característica, `BitRandomSource.next`. | `bad_argument` para un número de bits que no va de 1 a 32. |
| `worldgen_height(heightmap, x, z)` | Uno por encima del bloque más alto que cuenta el mapa de altura en la columna, `getHeight`. | `bad_argument` para un mapa de altura que no existe. `out_of_region` más allá de los 3 por 3 chunks alrededor del que se decora. |
| `worldgen_blocks_read(x0, y0, z0, x1, y1, z1)` | Los estados de una caja, un `u32` little-endian cada uno, por Y, luego Z, luego X. El `u32` más grande donde la característica no puede escribir. | `bad_argument` para una caja con las esquinas invertidas o con más de 33 bloques por lado. |
| `worldgen_blocks_write(blocks)` | Nada. Pone los estados como se ponen los minerales: no cambia mapas de altura ni vecinos, y no se crea ninguna entidad de bloque. | Una fila por bloque: X, Y, Z y el estado. `bad_layout` si los bytes no son un número entero de filas de 16 bytes. `bad_argument` para una fila con un estado de bloque desconocido. `out_of_region` donde la característica no puede escribir. |

`world_name` también funciona en una llamada de worldgen, para el mundo de `StageInfo`. También `block_info` e `block_shape`, de [Cómo es un bloque](worlds-and-blocks.md#what-a-block-is-like), aunque no en `init` ni en `shutdown`, donde devuelven `wrong_phase`.

Referencia (en inglés): [worldgen](../../../../../docs/plugins/api/worldgen.md), [los proveedores `"worldgen"` y `"feature"`](../../../../../docs/plugins/api/providers.md).
