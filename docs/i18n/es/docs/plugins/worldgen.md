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

`stages:` elige qué cubre la reclamación, como una máscara: `1 << stage` por cada [`WorldgenStage`](api/types.md#worldgenstage), 128 para el punto de aparición, 256 para la búsqueda de estructuras, 4096 para la de biomas y 1024 para las alturas base. `stages: 36` cubre `terrain` y `features`. Omite `replace: true` para envolver las etapas de chunk. Con `stages:`, `@override` registra con `worldgen_claim` en lugar de `provider_claim`. `worldgen_claim` falla con `bad_argument` para una máscara vacía, un bit desconocido o un objetivo que no sea `*` ni un ID con espacio de nombres, con `conflict` cuando el plugin ya reclama una de las etapas para el objetivo, y con `wrong_phase` después de la carga.

**`complete` (1.132)**. Solo se ofrece en `--render-generator` y `--check-generator` con un único plugin. No está disponible en el servidor. Genera un chunk independiente a partir de aire, con sus biomas y elementos del terreno. Calcite calcula los mapas de altura. Las herramientas omiten la aparición inicial de mobs de vanilla y comparan las entidades que proporciona el generador. `complete` requiere `complete_worldgen`, el modo de sustitución, una dimensión concreta y la máscara 512 sin otros bits. Las solicitudes de otras etapas de chunk para esa dimensión, incluidos los comodines, y de tipos de característica devuelven `conflict`. La posición de aparición (128) y la búsqueda de estructuras (256) se pueden solicitar aparte, cada una con su propia solicitud.

`@override("worldgen", target: "minecraft:overworld", replace: true, stages: 512)`

En un servidor en marcha esa solicitud falla con `unsupported` y el plugin no se carga, así que úsala en un plugin hecho para las herramientas. Para previsualizar el plugin que publicas, regístralo a mano como en [Cuándo se ejecuta](#when-it-runs): solicita 512 cuando `has_feature(FEATURE_COMPLETE_WORLDGEN)` sea verdadero y tus etapas habituales en caso contrario.

Devuelve `calcite.complete_chunk.biome_plane(columns)` con 16 IDs de bioma registrados en orden `4 * quart_z + quart_x` para las secciones de aire omitidas. Las secciones escritas usan 64 IDs propios. Si hay un error o el plano no es válido, se descartan todas las escrituras. El resultado debe ser independiente del orden y los reintentos. No escribas nunca fuera de los límites del chunk. Todo el chunk tiene el presupuesto de tiempo de una etapa, 500 ms de forma predeterminada.

## Cuándo se ejecuta {#when-it-runs}

Las bibliotecas nativas pueden generar terreno, tanto si las compilas tú como si lo hace el servidor. Una precompilada necesita lo mismo que cualquier otra: con `require-trusted-plugins=true`, su ID en `trusted-plugins`. Para que el servidor la compile desde el código fuente, usa `compile-source-plugins=true` y pon el ID en `trusted-source-plugins`. Un proveedor WASM no necesita ninguno de estos ajustes. En Calcite 1.0 y 1.1, una biblioteca nativa precompilada no puede generar terreno. Las grabaciones guardan el terreno aplicado; la reproducción lee esos resultados sin llamar al proveedor.

Sin la característica, `provider_claim` falla con `unsupported` y el plugin no carga. `@override` hace su reclamación mientras el plugin carga, esté o no la característica, así que un proveedor que deba ser opcional necesita su propio registro. Una forma es poner el proveedor en un plugin aparte. Otra mantiene un solo plugin: implementa `Part` a mano, haz que su `part_target` llame al `part_target` del proveedor generado solo cuando `has_feature(FEATURE_WORLDGEN)` sea verdadero y reenvía `part_call` a él.

Una envoltura de `initial_mobs` puede mantener u omitir la aparición de mobs de vanilla y añadir entidades con `worldgen_add_entity`, pero no puede inspeccionar ni modificar los mobs de vanilla. Vanilla sigue generando sus mobs después de la iluminación. Las entidades del proveedor usan los identificadores y semillas habituales. La reproducción usa la decisión y las entidades grabadas.

En la máscara de etapas, las reglas de superficie y el tallado forman una sola etapa, `surface_and_carvers`, salvo que un plugin reclame `carvers`. Entonces `surface_and_carvers` solo aplica las reglas de superficie y `carvers` se ejecuta después. Una envoltura que solo delega en vanilla debe producir exactamente el mismo chunk que vanilla.

Los mundos superplanos y de depuración también ejecutan estas etapas. Allí, una envoltura de `terrain` recibe las capas planas, o aire en un mundo de depuración, y `surface_and_carvers` de vanilla no cambia nada.

El punto de aparición, la búsqueda de estructuras y de biomas y las alturas base solo admiten reemplazos. Una máscara de envoltura que incluya cualquiera de estas operaciones devuelve `bad_argument`.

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

## Un generador completo {#a-whole-generator}

`@generator` convierte el plugin en el generador de una dimensión. Vanilla no hace nada en las etapas que indica. Si una etapa falla, el chunk no se genera y vanilla no la sustituye. Se registra con `worldgen_generator` mientras se carga el plugin.

```calx
import calcite.{AbiError, BlockPos, GlobalCtx, PROVIDER_WORLDGEN_OP_STAGE, VANILLA_PART_FEATURES, WORLDGEN_STAGE_FEATURES, WORLDGEN_STAGE_TERRAIN, WorldgenCtx}
import calcite.attrs.{generator, plugin}
import calcite.kit.{Part}

@plugin(id: "plateau", api: "1.190")
pub struct Plateau {
    generator: Generate
    offer: Offer
}

const STONE: u32 = 1

// The height of the land, for new worlds to keep.
pub struct Offer {}

impl Part for Offer {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try ctx.worldgen_config_offer("minecraft:overworld", [80])
    }
}

// Structure starts, terrain, surface and carvers, features, and the spawn position: 1 + 4 + 8 + 32 + 128.
@generator(target: "minecraft:overworld", stages: 173)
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

`Offer` da la altura a los mundos nuevos, y cada mundo [conserva la suya](#when-it-runs).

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
| 10 | 1024 | Las alturas base |
| 11 | 2048 | `carvers` |
| 12 | 4096 | `/locate biome` |

Vanilla hace las etapas que la máscara no incluye. Una llamada de `/locate` que falla no encuentra nada.

Vanilla ajusta al suelo las estructuras que dispone. Reclama las alturas base cuando el terreno no sea el de vanilla; si no, las aldeas quedan a la altura que tendría el terreno de vanilla. `/place structure`, y `/locate structure` sin una reclamación, siguen usando las alturas de vanilla.

### Trabajo que abarca muchos chunks {#work-that-covers-many-chunks}

Los chunks se generan en cualquier orden y en varios hilos. Todo lo que sea mayor que un chunk, como los ríos o las montañas erosionadas, debe salir igual sea cual sea el chunk que lo pida primero. Calcúlalo para un área fija a partir de la semilla y de la posición del área, y compártelo con `worldgen_cache_put`. La caché solo sirve para ganar velocidad y guarda 256 MiB por plugin: un valor puede desaparecer en cualquier momento, así que claves iguales deben dar siempre bytes iguales. La primera llamada que no encuentra una clave calcula su valor, y las demás que la piden esperan en `worldgen_cache_get` hasta que se guarde o esa llamada termine. No pidas una clave cuyo valor no vayas a guardar.

Una etapa dispone de 500 ms, y el chunk que llena la caché puede necesitar más. Aumenta `worldgen-budget-ms` para el plugin en [`plugins/capabilities.toml`](capabilities-and-budgets.md): de forma predeterminada, cinco llamadas que agoten su tiempo en un minuto desactivan el plugin, y un mundo con el generador desactivado no crea chunks nuevos. Una compilación WASM dispone además de solo 2 millones de instrucciones por cada milisegundo de su presupuesto, que el código pesado puede agotar varias veces antes.

`features` también puede leer y modificar los ocho chunks que rodean al suyo. Allí el terreno y las cuevas ya están siempre terminados, pero quizá no sus propios elementos. En las demás etapas, usa la caché o vuelve a calcular la parte del vecino.

El módulo [`calcite.noise`](https://github.com/ellipog/calcite/blob/main/plugins/sdk/noise.calx) tiene ruido Perlin, simplex y celular, octavas con crestas y colinas redondeadas, deformación, splines, semillas y hashes, y `Grid`, un cuadrado de alturas que se puede compartir mediante la caché. Los resultados son iguales en todas las plataformas y en WASM.

### Datos guardados con un chunk {#data-kept-with-a-chunk}

`keep_with_chunk(ctx, record)` guarda un registro `@save(per: Owner.Chunk)` mientras se genera su chunk, a partir de `terrain`, y `kept_with_chunk<T>(ctx, chunk_x, chunk_z)` lo lee en una etapa posterior. Cuando el chunk está en el mundo, es el registro guardado del chunk, y `T.of(ctx, chunk)` lo lee desde el evento `chunk_load`. Ambas funciones están en `calcite.kit`.

[Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md) (en inglés) es un generador de toda la superficie que usa todo esto.

## En el plugin en marcha {#in-the-running-plugin}

Un proveedor se ejecuta en copias del plugin, que no saben nada de lo que el plugin tiene en memoria. Cuando el generador es un objeto del plugin en marcha, como en uno convertido desde Java, el plugin abre su mundo con [`world_open`](worlds-and-blocks.md) y pone en `made` las etapas que genera él mismo. Los hilos de chunks esperan entonces al plugin.

| Llamada | Devuelve | Reglas y errores |
| --- | --- | --- |
| `terrain_next()` | El siguiente chunk que espera, como compuesto NBT: su `id`, el `name` del mundo, `x`, `z`, `stage`, `min_y`, `height`, los `biomes` que tiene hasta ahora y, cuando vanilla ya ha generado algo de él, sus `blocks`. | `not_found` cuando no espera ninguno. |
| `terrain_make(id, blocks, biomes, again)` | Nada. | Los bloques y los biomas van sección tras sección en la forma que da la [referencia](api/world.md), o vacíos para dejarlos como están. Sin `again` no se le pide al plugin esta etapa de los demás chunks del mundo. `bad_argument` para bloques o biomas que no encajan en el mundo, y entonces el chunk sigue esperando. |

`"terrain_wanted"` avisa de que hay chunks esperando. Se ejecuta en el hilo del servidor y detiene el tick, así que genera unos pocos y vuelve: el servidor pregunta de nuevo enseguida mientras esperen más. `without` indica lo que vanilla deja de generar: 1 para el ruido, 2 para la superficie, 4 para las cuevas, 8 para las features y aquello de lo que se construyen las estructuras, y 16 para los mobs con los que viene un chunk.

`chunk_load` no puede esperar un chunk que espera al mismo plugin, y devuelve 0. Genera lo que espera y vuelve a cargarlo. Generarlo también cuenta como espera, sin contar para los presupuestos del plugin, aunque un solo chunk no puede tardar más de lo que puede tardar una llamada. Un tick espera 15 segundos en total. Antes del primer tick del servidor ese límite no se aplica.

Solo los plugins WASM pueden hacerlo, y los nativos reciben `unsupported`. Ni `made` ni `without` se guardan, así que dalos cada vez que se abra el mundo.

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
| `worldgen_add_entity(kind, at, nbt)` | Nada. | La posición debe estar dentro del chunk. El NBT adicional va vacío o contiene un compuesto sin nombre ni pasajeros. El host fija el tipo y la posición. `bad_argument` si una coordenada no es finita o supera los límites del mundo, el NBT no vacío no es un solo compuesto o el NBT tiene `Passengers`; `out_of_region` fuera del chunk, o por encima o por debajo del mundo; `bad_handle` para un handle que no es un tipo de entidad; `bad_layout` para NBT mal formado. En `features`, con `worldgen_generator` también se admiten los ocho chunks de alrededor. En `structure_starts` y `biomes` da entonces `wrong_phase`. |
| `worldgen_add_block_entity(pos, nbt)` | Nada. | Un compuesto sin nombre con un `id` de entidad de bloque conocido. El host usa la posición indicada y solo conserva el resultado si el terreno final contiene allí un bloque del tipo correspondiente. `bad_layout` para NBT mal formado; `bad_argument` si el NBT no es un solo compuesto o si `id` falta, no es un identificador o no nombra ninguna entidad de bloque; `out_of_region` fuera del chunk, o por encima o por debajo del mundo; `wrong_phase` en `initial_mobs`. En `features`, con `worldgen_generator` también se admiten los ocho chunks de alrededor. En `structure_starts` y `biomes` da entonces `wrong_phase`. |
| `worldgen_density(function, x, y, z)` | La densidad en un bloque. | Resuelve la función en `REGISTRY_DENSITY_FUNCTION` con `id_resolve` durante la etapa. El muestreo usa la semilla y los paquetes de datos de la dimensión que se está generando, sin consumir números aleatorios de la etapa. `bad_handle` para un handle que no es una entrada del registro de funciones de densidad. `wrong_phase` cuando la etapa no tiene fuente de densidad. `bad_argument` si el muestreo falla. |
| `worldgen_cache_get(key)`, `worldgen_cache_put(key, value)` | Bytes que comparten los hilos de la reclamación en este mundo. Una clave tiene hasta 64 bytes y un valor hasta 16 MiB. | `not_found` para una clave que no está. Las llamadas de punto de aparición y de búsqueda no esperan. |
| `worldgen_block_get(pos)`, `worldgen_section_read_at(chunk_x, section_y, chunk_z)` | El estado de un bloque, o una sección. | `out_of_region` fuera del chunk o, en `features`, fuera de los ocho que lo rodean. |
| `worldgen_block_set(pos, state, flags)` | Nada. | Solo funciona en `features`. |
| `worldgen_schedule_tick(pos, target, priority)` | Nada. El bloque o fluido recibe el tick cuando el chunk está cargado. | |
| `worldgen_place_vanilla(parts)` | Nada. Vanilla coloca los elementos de los biomas, las piezas de las estructuras o su tallado sobre el resultado de la etapa. | `conflict` para una parte que ya se ejecutó. `wrong_phase` para el tallado fuera de `surface_and_carvers` y para lo demás fuera de `features`. |
| `worldgen_place_feature(id, pos, seed)` | Nada. | Solo funciona en `features`. `not_found` si no existe. `budget_exceeded` cuando una etapa de un chunk ya tiene 256 elementos y plantillas. |
| `worldgen_place_template(id, pos, mirror, rotation, integrity, seed, entities)` | Nada. | Solo funciona en `features`. Una plantilla que falta deja un aviso en el registro. `budget_exceeded` cuando una etapa de un chunk ya tiene 256 elementos y plantillas. |
| `worldgen_start_structure(structure, any_biome)` | Nada. Vanilla dispone la estructura. | Solo funciona en `structure_starts`. |
| `worldgen_data_write(key, value)`, `worldgen_data_read(chunk_x, chunk_z, key)` | Los datos del plugin guardados con un chunk, hasta 64 KiB cada uno. | `not_found` cuando no hay ninguno. `bad_layout` con más de 508 niveles de NBT y `wrong_phase` en `structure_starts`, `biomes` y `complete`. |

Estas responden por el generador propio de vanilla en la dimensión, en cualquier lugar del mundo, sea lo que sea lo que un plugin haya generado allí: `worldgen_height_at`, `worldgen_column_read`, `worldgen_biome_at`, `worldgen_climate` y `worldgen_sea_level`.

Lo que una llamada coloca en `features` se aplica cuando termina, en el orden en que lo pidió, así que la misma llamada no puede volver a leerlo. Escribir una sección entera descarta los bloques puestos antes en ella.

Todos los plugins comparten los 256 elementos y plantillas de una etapa de un chunk. Si un wrap coloca algunos antes de `provider_call_next` y los plugins de dentro colocan más de los que quedan, esa llamada devuelve `budget_exceeded` y su resultado se pierde. Haz primero la llamada y coloca después.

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
