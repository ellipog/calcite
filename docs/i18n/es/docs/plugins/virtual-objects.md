---
title: Objetos virtuales
description: Objetos que solo existen en paquetes, como hologramas, barras de jefe y bloques falsos, que se muestran a los jugadores que elige un plugin.
---

# Objetos virtuales

Un objeto virtual solo existe en los paquetes que se envían a algunos jugadores: bloques que se muestran en lugar de los reales, entidades, texto flotante, barras de jefe, etc. El servidor no guarda ningún bloque ni entidad para él, y solo lo ven los jugadores a los que se muestra.

Los bloques falsos funcionan. Los demás tipos aún no están hechos, y `virtual_create` devuelve `unsupported` para ellos. La tabla de [tipos](#kinds) dice cuál es cuál. Comprueba `has_feature(FEATURE_VIRTUAL)` antes de depender de cualquiera.

## Llamadas {#calls}

Un objeto se crea oculto, se muestra a los jugadores de uno en uno y se destruye para todos a la vez. Las llamadas requieren la capacidad `virtual`, que se concede al solicitarla.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `virtual_create(kind, spec)` | Crea un objeto de un tipo `VIRTUAL_KIND_*` a partir de un compuesto NBT, aún sin mostrar a nadie. En una región o en la instancia global. | `unsupported` para un tipo que no está hecho, `bad_layout` si `spec` no se decodifica, `bad_argument` si incumple las reglas del tipo, `denied` pasados los 4096 objetos del plugin. |
| `virtual_update(object, spec)` | Cambia los campos que da `spec` y vuelve a enviar el objeto a los jugadores que lo ven. En una región o en la instancia global. | `bad_layout`, `bad_argument`, `denied` pasado el límite de un jugador. |
| `virtual_show(object, player)` | Muestra el objeto a un jugador de la región que llama. Mostrarlo otra vez no hace nada. | `stale_handle` si el jugador se fue, `denied` pasado su límite. |
| `virtual_hide(object, player)` | Oculta el objeto a un jugador de la región que llama. Ocultarlo otra vez no hace nada. | `stale_handle` si el jugador se fue. |
| `virtual_destroy(object)` | Quita el objeto a todos los jugadores que lo ven. En una región o en la instancia global. | |

Todas las llamadas fallan además con `bad_handle` para un handle que no es uno de los objetos del plugin, y con `stale_handle` para uno ya destruido.

Una llamada al plugin (un manejador, una tarea o un comando) puede hacer como mucho 16384 cambios en sus objetos, y entre todos pueden tocar como mucho 1048576 bloques falsos: los bloques de un spec cuentan una vez, y otra más por cada jugador al que se envían al mostrar, ocultar, cambiar o destruir un objeto. Un cambio que pase cualquiera de los dos límites falla con `denied`, salvo el primer cambio de una llamada, que se hace toque los bloques que toque, así que un objeto mostrado a muchos jugadores siempre se puede cambiar o destruir.

Aún no están en el host: `inventory_open_virtual`. Devuelve `unsupported`.

Los cambios de una llamada surten efecto cuando vuelve, y se envían a los jugadores al final del tick. Las llamadas posteriores de la misma invocación ya los ven, así que un objeto se puede crear, mostrar y destruir en un solo comando. Si la invocación falla, no queda ninguno de sus cambios.

## Tipos {#kinds}

| Tipo | Es | Hecho |
| --- | --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | Bloques que se muestran en lugar de los reales. | Sí |
| `VIRTUAL_KIND_FAKE_ENTITY` | Una entidad, incluidas las entidades de visualización. | No |
| `VIRTUAL_KIND_HOLOGRAM` | Líneas de texto flotando en una posición. | No |
| `VIRTUAL_KIND_BOSS_BAR` | Una barra de jefe. | No |
| `VIRTUAL_KIND_SCOREBOARD` | Un objetivo de barra lateral, bajo el nombre o de lista. | No |
| `VIRTUAL_KIND_TAB_LIST` | La cabecera, el pie y las entradas de la lista de jugadores. | No |
| `VIRTUAL_KIND_DIALOG` | Una pantalla de diálogo. | No |
| `VIRTUAL_KIND_CAMERA` | Una posición de cámara desde la que ve el jugador. | No |
| `VIRTUAL_KIND_WORLD_BORDER` | Un borde del mundo que solo ve ese jugador. | No |

## Bloques falsos {#fake-blocks}

Un objeto de bloques falsos es un conjunto de estados de bloque en un mundo:

| Campo | Tipo | Es |
| --- | --- | --- |
| `world` | String | El mundo, como `"overworld"` o `"minecraft:the_nether"`. Obligatorio al crear. |
| `blocks` | Lista de compuestos | Cada uno con un `pos`, un `IntArray` de x, y y z, y un `state`, un `Int` con el ID del estado de bloque. |

Una actualización puede dar cualquiera de los dos campos, y conserva el que no da. No se permiten otros campos, una posición puede aparecer una sola vez y un estado debe ser uno que tenga el servidor. Un objeto tiene como mucho 4096 bloques, un spec como mucho 256 KiB, y cada jugador ve como mucho 65536 bloques falsos entre los objetos de todos los plugins.

```calx
import calcite.{AbiError, RegionCtx, VIRTUAL_KIND_FAKE_BLOCK, VirtualObject}
import calcite.kit.{Source, to_bytes}
import std.nbt.{Tag}

// Shows the player who ran the command a row of `state` blocks only they see.
fn row_for(ctx: RegionCtx, src: Source, x: i32, y: i32, z: i32, state: i32) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var blocks = List<Tag>()
    for i in 0..5 {
        var b = LinkedMap<String, Tag>()
        b.insert(String("pos"), Tag.IntArray([x + i, y, z]))
        b.insert(String("state"), Tag.Int(state))
        blocks.push(Tag.Compound(b))
    }
    var spec = LinkedMap<String, Tag>()
    spec.insert(String("world"), Tag.String(String("overworld")))
    spec.insert(String("blocks"), Tag.List(blocks))
    let o = try ctx.virtual_create(VIRTUAL_KIND_FAKE_BLOCK, to_bytes(Tag.Compound(spec)))
    try ctx.virtual_show(o, player)
    return o
}
```

Cuando dos objetos mostrados a un jugador cubren la misma posición, gana el último creado. Ocultarlo o destruirlo vuelve a mostrar el otro, o el bloque real si no queda ninguno.

Solo el cliente ve un bloque falso. El servidor sigue usando el real para todo lo que decide:

- La luz viene del bloque real. El cliente ilumina el falso como cualquier bloque que recibe.
- El cliente choca con el bloque falso y el servidor no. Un jugador de pie sobre un suelo falso encima de aire está flotando para el servidor, que lo expulsa por volar tras 80 ticks, como haría con un jugador sobre un bloque que solo tiene su cliente. Cuando el cliente dice que está en el suelo sin nada debajo, el servidor vuelve a enviar los bloques bajo el jugador, y estos muestran el suelo falso.
- Un bloque falso oculta la entidad de bloque del bloque real: sus datos no se envían mientras se muestra el bloque falso, y se vuelven a enviar cuando se oculta. Un cofre o cartel falso no tiene entidad de bloque, así que se ve vacío o en blanco.

## Recargas y reinicios {#reloads-and-restarts}

Una recarga quita los objetos de la versión antigua a todos los jugadores en cuanto la nueva versión ha cargado, y desde entonces los handles antiguos están caducados. Si la recarga falla, la versión antigua conserva sus objetos. Descargar un plugin, o desactivarlo tras un fallo, quita sus objetos.

Un reinicio en caliente conserva cada objeto, su handle y quién lo ve. Un jugador que sigue en juego sigue viendo lo que veía, y a uno que vuelve a pasar por la configuración se le envían sus chunks con los bloques falsos dentro. Si un plugin no se carga en el nuevo proceso, sus objetos se quitan y se vuelven a enviar los bloques reales.

Un jugador que se va no ve nada al volver a entrar. Muéstrale los objetos otra vez.

Una pantalla de contenedor sin ningún bloque detrás es `inventory_open_virtual`, en [Inventarios](inventories.md). `player_set_prefix`, en [Jugadores](players.md), también usa la capacidad `virtual`.

Referencia (en inglés): [virtual](../../../../../docs/plugins/api/virtual.md).
