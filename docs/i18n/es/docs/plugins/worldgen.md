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

La reclamación funciona como en [Proveedores](providers.md): requiere la capacidad `providers`, `replace: true` y un objetivo que sea un ID de dimensión, como `minecraft:overworld`, o `*` para todas las dimensiones. La prioridad más alta gana una dimensión, y el operador puede fijar una en `plugins/overrides.toml`.

## Cuándo se ejecuta {#when-it-runs}

Un plugin obtiene la característica `worldgen`, y su reclamación funciona, cuando se cumple todo lo siguiente:

- Es un plugin nativo que Calcite compila desde el código fuente con el SDK, que exporta la tabla de workers a través de la que el host lo llama.
- Está en `trusted-source-plugins` y no en `trusted-plugins`. Un plugin de `trusted-plugins` no la obtiene, aunque se compile desde el código fuente, y tampoco las bibliotecas precompiladas ni los plugins WASM.
- El servidor no está grabando entradas ni reproduciendo una grabación.

Sin la característica, `provider_claim` falla con `unsupported` y el plugin no carga. `@override` hace su reclamación mientras el plugin carga, esté o no la característica, así que un proveedor que deba ser opcional necesita su propio registro. Una forma es poner el proveedor en un plugin aparte. Otra mantiene un solo plugin: implementa `Part` a mano, haz que su `part_target` llame al `part_target` del proveedor generado solo cuando `has_feature(FEATURE_WORLDGEN)` sea verdadero y reenvía `part_call` a él.

El proveedor reemplaza la etapa `terrain` de vanilla, que rellena los estados de bloque. Vanilla sigue ejecutando las demás etapas: los biomas antes que ella, y las reglas de superficie, los carvers, las features y los mobs después. El host aún no llama al proveedor para esas etapas.

Las llamadas se ejecutan en varios hilos de trabajo a la vez, así que el proveedor no debe conservar estado entre ellas. Todo lo que necesita un chunk sale de la etapa, la semilla y las propias secciones del chunk. Una llamada que falla o produce un fallo grave cuenta para el límite de fallos del plugin, y una vez que el plugin queda desactivado, la siguiente reclamación o vanilla generan los chunks posteriores.

## Llamadas {#calls}

Solo un `WorldgenCtx` las tiene. Llamadas a través de la ABI desde otro ámbito, fallan con `wrong_scope`. En una llamada de worldgen que no es una etapa de chunk, como la operación `spawn_position` o una operación de almacenamiento de chunks cuando el host empiece a hacer esas llamadas, `worldgen_stage`, `worldgen_seed` y las dos llamadas de secciones fallan con `wrong_phase`.

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `worldgen_stage()` | Un `StageInfo`: el handle del mundo, el tipo de dimensión, `chunk_x`, `chunk_z`, los valores `min_y` y `height` del mundo, y la `stage`. | |
| `worldgen_seed()` | Una semilla `u64` derivada de la semilla del mundo, el ID del plugin, el chunk y la etapa, igual cada vez que se genera el chunk. | |
| `worldgen_section_read(section_y)` | Una `ChunkSection`: 4096 IDs de estado de bloque en el índice `(y * 16 + z) * 16 + x`, 64 IDs de bioma y el número de bloques que no son aire. `section_y` es el índice de la sección, la Y del bloque dividida entre 16. | `bad_argument` para una sección fuera del mundo. |
| `worldgen_section_write(section_y, section)` | Nada. El host vuelve a contar `non_air`. | `bad_argument` para una sección fuera del mundo o un ID de estado o de bioma desconocido. `bad_layout` si `states` o `biomes` tienen una longitud incorrecta o `reserved` no es 0. |
| `worldgen_heightmap_write(heightmap, heights)` | Nada. | `unsupported`. |
| `worldgen_add_entity(kind, at, nbt)` | Nada. | `unsupported`. |
| `worldgen_add_block_entity(pos, nbt)` | Nada. | `unsupported`. |
| `worldgen_density(function, x, y, z)` | La densidad en un bloque. | `unsupported`. |

Aún no están en el host: `worldgen_heightmap_write`, `worldgen_add_entity`, `worldgen_add_block_entity`, `worldgen_density`. Devuelven `unsupported`.

`world_name` también funciona en una llamada de worldgen, para el mundo de `StageInfo`.

Referencia (en inglés): [worldgen](../../../../../docs/plugins/api/worldgen.md), [el proveedor `"worldgen"`](../../../../../docs/plugins/api/providers.md).
