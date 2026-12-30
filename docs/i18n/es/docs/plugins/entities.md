---
title: Entidades
description: Cómo leer la posición, el movimiento y el estado de las entidades, y generarlas, moverlas, dañarlas y cambiarlas.
---

# Entidades

Un plugin identifica a una entidad con un handle `Entity` y la lee como un `EntitySnapshot`. Las llamadas de entidades se ejecutan en una región y funcionan con las entidades de esa región. Una [instancia live](live-instance.md#entities) tiene llamadas propias, para cualquier entidad del servidor.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "nosprint", name: "No sprinting", version: "0.1.0")
pub struct NoSprint {
    walk: Walk
}

// Players can't sprint into a new block: the move is rejected.
@on("player_move_block")
pub fn walk(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let me = try ctx.entity_snapshot(try ctx.player_entity(player))
    if me.flags & 4 != 0 {
        try Event.cancel(ctx, true)
    }
}
```

Los eventos regionales, las tareas que siguen a un jugador y los comandos regionales pueden consultar entidades locales y encolar cambios con `world_write`. Las lecturas no reflejan los cambios pendientes. Los cambios se aplican en orden al final del paso; si la llamada falla, se descartan. La [IA de mobs](providers.md#mob-ai) y el [combate](providers.md#combat) conservan sus reglas.

## Instantáneas {#snapshots}

`entity_snapshot(entity)` devuelve un `EntitySnapshot`:

| Campo | Contiene |
| --- | --- |
| `entity` | El handle de la entidad. |
| `kind` | La entrada de registro del tipo de entidad, para `id_name`. |
| `uuid_most`, `uuid_least` | El UUID. |
| `x`, `y`, `z` | La posición. |
| `vx`, `vy`, `vz` | El movimiento, en bloques por tick. |
| `yaw`, `pitch` | Hacia dónde mira. |
| `health` | La vida, o 0 para una entidad que no es un ser vivo. |
| `flags` | 1 en el suelo, 2 agachada, 4 corriendo, 8 en llamas, 16 invisible, 32 brillante, 64 ser vivo, 128 un jugador. |

Falla con `stale_handle` para una entidad que no encuentra y con `out_of_region` para una que está en otra región.

## Acceso a chunks y consultas de entidades {#chunk-access-and-entity-queries}

Desde la API 1.154, `ctx.region_owns_chunks(world, min_x, min_z, max_x, max_z)` comprueba todos los chunks entre las dos esquinas, ambas incluidas. Devuelve `bad_argument` si los límites están invertidos, hay más de 1024 chunks o algún chunk queda fuera del rango `i32` de coordenadas de bloque. Un identificador de mundo obsoleto da `stale_handle`.

Una región devuelve verdadero solo si posee todos los chunks. Los prestados para esta llamada también cuentan. Para un área válida, el ámbito de servidor con `whole_world` devuelve verdadero. Los ámbitos global y en vivo devuelven falso. El resultado no identifica al propietario ni garantiza que los chunks estén cargados, que puedas escribir o que conserves el acceso en otra llamada.

En `calcite.regions`, `owns_chunk`, `owns_block` y `owns_location` comprueban un cuadrado de radio de 0 a 15 chunks. El valor predeterminado es 0. `owns_entity` devuelve falso ante `out_of_region` y propaga los demás errores.

`ctx.entities_in_box_filtered(world, box, filter)` usa una `BlockBox` y un `Filter` que este plugin registró en la carga actual. Conserva la prueba de posición, la instantánea y el orden de `entities_in_box` sin ampliar el acceso.

Las funciones del SDK `entities` y `nearest` aceptan un filtro opcional. Comprueban posiciones exactas dentro de una `Aabb`, incluidos los límites inferiores y excluidos los superiores. `nearest` recibe un punto `Vec3` y elige la primera coincidencia si las distancias son iguales. Usa una longitud positiva en cada eje y un punto de coordenadas finitas.

`count_in_block` devuelve `none` fuera de la región y `some(0)` para un bloque accesible sin coincidencias.

```calx
import calcite.{AbiError, BlockPos, Filter, RegionCtx, World}
import calcite.geometry.{block_bounds}
import calcite.regions.{entities, owns_block}

pub fn count_in_block(ctx: RegionCtx, world: World, at: BlockPos, wanted: Filter) -> usize? ! AbiError {
    if not (try owns_block(ctx, world, at)) { return none }
    let matches = try entities(ctx, world, block_bounds(at), filter: some(wanted))
    return some(matches.len())
}
```

## Armas de ataque {#attack-weapons}

Usa `AttackWeapon.read(ctx, entity)` en una región o con `whole_world`. Para un jugador, pasa el resultado de `ctx.player_entity(player)`. En una instancia en vivo usa `AttackWeapon.live(ctx, entity)` (`live_entity_weapon`). La lectura muestra la pila actual. Los cambios en cola surten efecto al confirmarse.

El campo `source` es de tipo `WeaponSource`. Para un jugador tiene prioridad la mano con la que da la estocada, seguida del ataque giratorio activo y luego de la mano principal. El giro puede ser sin arma aunque la mano esté ocupada. Las criaturas y los soportes para armaduras usan la mano principal. El campo opcional `item` contiene una copia independiente de tipo `ItemEdit`. Editarla deja intacta la entidad.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.items.{ItemEdit}
import calcite.weapons.{AttackWeapon, SavedLauncher}

pub fn saved_crossbow(ctx: RegionCtx, arrow: Entity) -> ItemEdit? ! AbiError {
    let hit = try AttackWeapon.read(ctx, arrow)
    if let SavedLauncher.Crossbow = hit.saved_launcher() { return hit.item.copy() }
    return none
}
```

Las flechas normales y espectrales guardan el arma por separado del objeto que se recoge. `saved_launcher()` reconoce el arco o la ballesta por el ID guardado y conserva los demás ID como `SavedLauncher.Other(id)`. Un comando puede definir esa pila y los impactos pueden desgastar el arma hasta romperla. El ID por sí solo no indica cómo se disparó la flecha. Los tridentes, las bolas de nieve y las bolas de hielo usan su propia pila. El SDK conserva un origen desconocido como `WeaponSource.Other(name)`. Los cohetes de fuegos artificiales carecen de ranura de arma.

## Objeto en uso {#active-item-use}

`ActiveUse.read(ctx, entity)` lee el objeto que usaba un jugador, una criatura viva o un soporte para armaduras en la última actualización. `ActiveUse.player(ctx, player)` busca la entidad con `player_entity`. Ambos usan `entity_active_item` en `RegionCtx` o `ServerCtx`. La función debe tener acceso a la entidad local. No hace falta ningún permiso adicional. En `LiveCtx`, `ActiveUse.live(ctx, entity)` usa `live_entity_active_item` con el permiso `live`.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.active_items.{ActiveUse}

pub fn using_player_item(ctx: RegionCtx, player: Player) -> String? ! AbiError {
    let active = try ActiveUse.player(ctx, player) else return none
    return some("{active.item.item_id()} {active.elapsed()}/{active.duration}")
}
```

La lectura no cambia nada y omite los cambios de ranura pendientes. Si no hay un objeto en uso o una pila utilizable, el compuesto NBT sin nombre está vacío y se obtiene `none`. En los demás casos, `hand` es un Int (`HAND_MAIN` = 0 o `HAND_OFF` = 1) e `item` es un Compound que se lee como una copia de tipo `ItemEdit`. Usa `item_id()` y `amount()` para consultar la pila.

`duration`, `remaining` y el campo opcional `block_delay` son valores Int con signo en ticks. Solo `remaining` puede ser negativo. `elapsed()` resta `remaining` de `duration` en `i64`. Solo los jugadores pueden tener un tiempo de espera para bloquear. El cálculo tiene en cuenta los valores predeterminados, las sustituciones y las eliminaciones. `blocking()` devuelve true si existe ese tiempo de espera y ya ha transcurrido. No predice impactos ni daños. En los jugadores, `duration` es la duración con la que empezó el uso. En los mobs se calcula a partir del montón que usan ahora.

La lectura falla si el identificador ya no es válido, la entidad no es un ser vivo, falta el vínculo con la entidad, la región no corresponde o la respuesta supera 1 MiB. En `entity_land` y `mob_item_damage` no se puede leer el mob del propio evento y se obtiene `wrong_phase`.

## Controles de la entidad {#actor-controls}

En `LiveCtx`, `ActorControls.read(ctx, entity)` de `calcite.actor_controls` llama a `live_actor_controls` con el permiso `live`. Siempre devuelve `horizontal_collision` y `vertical_collision`. Si faltan datos del terreno o de los bloques, `climbing` vale `none`. La lectura nunca solicita chunks.

Para un jugador, `source` es `ControlSource.Player` con las últimas teclas recibidas en `PlayerKeys`. Los bits de `input_flags` corresponden a `forward()` (1), `backward()` (2), `left()` (4), `right()` (8), `jump()` (16), `sneak()` (32) y `sprint()` (64). La izquierda es positiva en `sideways_axis()` y el avance en `forward_axis()`. Las teclas opuestas se anulan. La lectura no deduce el ángulo de giro del jugador ni si intenta subir.

Para criaturas y soportes para armaduras, `ControlSource.Mob` contiene un `MobControls` con `body_yaw`, `sideways`, `upward`, `forward` y `jumping`. La lectura no mide el desplazamiento ni predice el movimiento. Falla si el identificador ya no es válido, la entidad es remota o no es un ser vivo, o la respuesta supera los 1024 bytes.

## Objetos soltados {#dropped-items}

Usa `calcite.dropped_items` con un `minecraft:item` en una región o con `whole_world`. Los dos UUID opcionales cumplen funciones distintas. `owner` limita la recogida a un jugador. `thrower` registra quién lanzó el objeto. `ready_for` solo comprueba el propietario y la espera. También influyen la vinculación de la pila, la protección, los eventos y el espacio del inventario. Las tolvas ignoran el propietario y la espera, y los mobs ignoran el propietario.

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.dropped_items.{DropEdit, DropState}

pub fn reserve(ctx: RegionCtx, item: Entity, player: Uuid) ! AbiError {
    let state = try DropState.read(ctx, item)
    if state.owner != none or state.pickup_delay != 0 { return }
    let edit = DropEdit { owner: some(player), pickup_delay: some(20) }
    try edit.apply(ctx, item)
}
```

`DropEdit.apply` pone en cola una única modificación con `world_write`. Los campos omitidos conservan su valor. `clear_owner` y `clear_thrower` quitan un UUID. Un objeto generado en la misma llamada todavía no se puede modificar, así que pon sus campos en el NBT al generarlo. La lectura obtiene todo el NBT de la entidad y un cambio vuelve a cargar la pila. Evita ambas operaciones en cada tick.

`health` ajusta la salud restante del objeto caído de 1 a 32767. No cambia la durabilidad de la pila.

`age` admite valores de -32768 a 32767. A los 6000 ticks el objeto desaparece. `FROZEN_AGE` detiene el envejecimiento. `pickup_delay` admite de 0 a 32767 ticks. Algunos mobs también comprueban esta espera. `NEVER_PICKUP` impide que la espera termine. Cualquiera de los dos valores especiales impide combinar las pilas. Pon el campo correspondiente a 0 para reiniciar la vida del objeto o terminar la espera. Una instancia en vivo puede cambiar los tiempos al instante con `live_set_age` y `live_set_pickup_delay`.

Usa `DropEdit.spawn` para indicar una posición exacta con `Vec3` o `DropEdit.scatter` para elegir un punto al azar en el bloque `BlockPos`. Este último obtiene tres valores del generador del plugin con `random_float`, elige un punto en la mitad central de cada eje y baja la coordenada Y en 0.125 bloques, la mitad de la altura del objeto.

```calx
import calcite.{AbiError, BlockPos, Entity, RegionCtx, Uuid, World}
import calcite.dropped_items.{DropEdit}
import calcite.items.{new_item}

pub fn drop_reward(ctx: RegionCtx, world: World, pos: BlockPos, player: Uuid) -> Entity ! AbiError {
    let item = try new_item("minecraft:emerald")
    let edit = DropEdit { owner: some(player) }
    return try edit.scatter(ctx, world, pos, item)
}
```

Puedes indicar `owner` y `thrower`. Al crear el objeto no se admiten `clear_owner` ni `clear_thrower`. La espera predeterminada para recogerlo es de 10 ticks.

Ambas llamadas requieren `world_write`. Antes de reservar un ID, `world_drop_item` comprueba que la pila se puede guardar y que ni ella ni su contenido están vinculados. Se aplican las reglas de protección y cancelación de `entity_spawn`, así que el handle devuelto es provisional. No se descuentan objetos a ningún jugador ni se emite un recibo. No se disparan `item_drop` ni `player_drop_result`.

## Nubes de efecto de área {#area-effect-clouds}

Usa `CloudState.read` con una `minecraft:area_effect_cloud` existente en una región o con `whole_world`. La llamada lee todo el NBT de la entidad. Aquí solo se puede consultar el UUID del propietario. Las duraciones guardadas aún no tienen aplicado el factor de escala. `custom_color` solo indica un color fijado explícitamente.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.items.{ItemEffect}
import calcite.potions.{CloudEdit, CloudState}

pub fn slow_cloud(ctx: RegionCtx, cloud: Entity) ! AbiError {
    let state = try CloudState.read(ctx, cloud)
    var mix = state.contents.copy()
    let dose = ItemEffect { id: "slowness", ticks: 80 }
    if not (try mix.put_custom(dose)) { return }
    let edit = CloudEdit { radius: some(2.0f32), custom_effects: some(mix.custom_effects.copy()) }
    try edit.apply(ctx, cloud)
}
```

`duration` cuenta los ticks posteriores a la espera. `-1` desactiva la caducidad por tiempo. Al cambiarla se conserva la edad. El radio debe ser finito y estar entre 0 y 32. La espera y el intervalo entre aplicaciones no pueden ser negativos. Usa solo pociones y efectos integrados. Una nube que se encoge y tiene un radio inferior a `0.5` desaparece en su siguiente tick activo.

`put_custom` omite los tipos existentes de forma predeterminada. `replace: true` sustituye la primera coincidencia. `remove_custom` elimina todas las coincidencias. `CloudEdit.apply` encola una sola combinación con `world_write`. Los campos omitidos se conservan. `custom_effects` sustituye la lista completa, así que reúne los cambios antes de aplicarlos. Una lista vacía la borra. Comprueba el resultado en una llamada posterior.

En `CloudEdit`, `none` conserva el valor actual de `base` o `custom_color`. No se puede borrar ninguno de los dos de esta forma. Si dos plugins modifican la misma lista inicial de efectos, ambas llamadas pueden tener éxito y la segunda lista sustituye a la primera.

## Rumores de los aldeanos {#villager-gossip}

Lee los datos de un aldeano o un aldeano zombi en una región o con `whole_world`. Una instancia en vivo puede usar `VillagerGossip.live(ctx, entity)`. Ambas llamadas leen una vez el compuesto NBT completo de la entidad. Guarda el resultado para consultar varios UUID.

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.gossip.{VillagerGossip}

pub fn reputation(ctx: RegionCtx, villager: Entity, subject: Uuid) -> i64 ! AbiError {
    let saved = (try VillagerGossip.read(ctx, villager)) else return 0
    let points = saved.by_target.get(subject) else return 0
    return points.weighted()
}
```

`VillagerGossip.from_nbt(tag)` acepta un compuesto guardado que ya hayas leído. Si falta el campo `Gossips`, devuelve `none`. Una lista vacía da un mapa `by_target` vacío. Los registros mal formados dan `bad_layout`. Se omiten los tipos de rumor que tu SDK no conoce. Si se supera 1 MiB, las funciones de lectura devuelven `budget_exceeded`.

Cada `Reputation` guarda los puntos originales. `weighted()` multiplica `major_negative` por −5, `minor_negative` por −1, `minor_positive` por 1, `major_positive` por 5 y `trading` por 1. Devuelve la puntuación como `i64`. Los precios también dependen de la oferta y de otros efectos.

## Conversión de criaturas {#mob-conversions}

Usa `calcite.conversions` en un plugin nativo con `live`. El objetivo debe ser una criatura local del juego base, viva y en un chunk completamente cargado. `live_conversion_state` lee una conversión sin hacer avanzar el tiempo ni generar números aleatorios. `live_conversion_edit` aplica el cambio de inmediato y devuelve `true` solo si algo cambió. La protección puede impedir el cambio. Un objetivo ocupado da `conflict`. Cuando el servidor procesa las entidades en varios hilos, todos los objetivos están ocupados durante `LIVE_CALL_ENTITY_TICK`. En ese caso, usa `LIVE_CALL_TICK_END`.

Este ejemplo limita a 100 ticks el tiempo restante de una cura en curso y conserva el UUID del jugador.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.conversions.{Conversion, ConversionTrack}

pub fn adjust_conversion(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let cure = try Conversion.read(ctx, entity, ConversionTrack.Cure)
    let left = cure.remaining else return false
    if left <= 100 { return false }
    return try Conversion.retime_cure(ctx, entity, 100)
}
```

Con la cuenta atrás inactiva o en una zombificación, `remaining` vale `none`. El SDK acepta cantidades de ticks no negativas. Una cuenta atrás a cero indica que se intentará la conversión en el siguiente tick que cumpla las condiciones. Se mantienen las comprobaciones habituales de aparición.

`water` comprueba si `zombie`, `husk` o `frostbite` tiene los ojos bajo el agua. `powder_snow` comprueba si `skeleton`, `zombie`, `husk` o `drowned` está en nieve en polvo sin equipo que impida la congelación. Pasa `none` para detener la conversión y borrar la exposición. Desactivar la IA pausa ambas conversiones. Al terminar la exposición, el siguiente tick de IA borra el progreso correspondiente. También ocurre si inicias una conversión en un mob que no está expuesto.

`cure` inicia la cura de un `zombie_villager` o ajusta el tiempo restante. La cura continúa con la IA desactivada. Solo al iniciarse elimina Debilidad y aplica Fuerza. Usa `quiet` para silenciar el inicio. Fuerza tiene su propia duración. Al volver a cargar la criatura durante la cura se aplican de nuevo los efectos iniciales y puede prolongarse Fuerza.

`credit` cambia el jugador asignado a una cura en curso. En `cure` y `credit`, `none` elimina la asignación. Un UUID de ceros cuenta como asignado. `retime_cure` conserva el jugador o inicia la cura sin asignar ninguno. `stop_cure` detiene la cura y borra la asignación.

Para `piglin`, `piglin_brute` y `hoglin`, `zombification` permite fijar los ticks transcurridos (de 0 a 300), la inmunidad o ambos. `running` depende del bioma a los pies de la criatura, de su IA y de su inmunidad. Al llegar a 300, el siguiente tick que cumpla las condiciones activa la conversión. En un bioma seguro o con inmunidad, el contador se reinicia en el siguiente tick de IA.

## Temporizadores de criaturas {#mob-timers}

`calcite.mob_timers` sigue las mismas reglas de acceso con `live` y de protección que las conversiones. Todos los campos elegidos se actualizan juntos al instante. La llamada solo devuelve `true` si algo cambia. Este ejemplo apaga una mecha encendida a mano y pone a cero el tiempo transcurrido.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.mob_timers.{CreeperFuse, FuseEdit}

pub fn adjust_fuse(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let fuse = try CreeperFuse.read(ctx, entity)
    if not fuse.ignited { return false }
    let edit = FuseEdit { elapsed: some(0), ignited: some(false) }
    return try edit.apply(ctx, entity)
}
```

Si solo desactivas `ignited`, el creeper empieza a deshincharse. La IA puede volver a activarlo. El tiempo de la mecha avanza incluso sin IA. La explosión se resuelve durante un tick normal. `elapsed` no debe superar la nueva `duration` (de 1 a 32767 ticks). El progreso y la dirección no se guardan. Los clientes no reciben el progreso ni la duración, así que la hinchazón que muestran puede no coincidir con una mecha modificada. La carga duplica el radio base (de 0 a 64).

Pasa `none` a `MobTimer.limit_vex` para quitar el límite de vida. `age_endermite` fija los ticks vividos. Solo la persistencia pausa el contador. Al llegar a 2400, el siguiente tick elimina al endermite incluso si es persistente o tiene la IA desactivada. En `cooldown_allay`, -1 suspende la duplicación y 0 la permite. `reset_allay` fija una espera de 6000 ticks.

Usa `BeeTimers.read` y `BeeEdit` con las abejas. Asignar `true` a `nectar` pone `without_nectar` a cero. Con néctar no se admite un valor positivo. Poner `anger_ticks` a cero acaba con el enfado, y una abeja con IA abandona su objetivo en el siguiente tick. La IA puede volver a enfadar a la abeja. `since_sting` no se guarda. Sin IA se pausan los contadores de la picadura y del tiempo sin néctar. La espera para entrar en la colmena sigue disminuyendo. Si la duración del enfado es positiva, el tiempo de juego en que termina también debe ser positivo y caber en un `i64`.

| Tipo del SDK | Lectura | Cambio |
| --- | --- | --- |
| `CreeperFuse` | `live_creeper_fuse` | `live_creeper_fuse_edit` |
| `MobTimer` | `live_mob_timer` | `live_mob_timer_set` |
| `BeeTimers` | `live_bee_timers` | `live_bee_timers_edit` |

## Estados de los mobs {#mob-states}

Desde la API 1.175, `calcite.mob_states` lee y cambia lo que hacen los mobs. El acceso y la protección funcionan como en los [temporizadores de criaturas](#mob-timers). Un cambio actúa al instante, como si lo hiciera la propia IA del mob. Con la IA activada, el siguiente tick puede volver a cambiarlo. Un mob con `NoAI` mantiene su postura, pero sus contadores siguen corriendo. En este ejemplo, un panda se sienta y estornuda más o menos medio segundo después.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.mob_states.{PandaEdit, PandaState}

pub fn sneeze_soon(ctx: LiveCtx, panda: Entity) ! AbiError {
    let now = try PandaState.read(ctx, panda)
    if now.rolling or now.sneezing { return }
    let edit = PandaEdit { sitting: some(true), sneezing: some(true), sneeze_ticks: some(10) }
    try edit.apply(ctx, panda)
}
```

`PandaEdit` y `FoxEdit` solo cambian los campos que elijas. Pasa a `MobState` un `LIVE_FIELD_*` de la tabla. Por ejemplo, `MobState.turn(ctx, cat, LIVE_FIELD_LYING, true)` hace que un gato se tumbe. `is_on` lee si algo está activado y `count` lee un número.

| Mob | Leer y cambiar | Solo leer |
| --- | --- | --- |
| Panda | `PandaState`, `PandaEdit` | |
| Zorro | `FoxState`, `FoxEdit` | |
| Sniffer | `SnifferState` | |
| Gólem de cobre | `GolemState` | `LIVE_FIELD_SHEARABLE` |
| Llama | `Caravan` | `LIVE_FIELD_MAX_TEMPER` |
| Allay | `AllayDance` | |
| Murciélago | `bat_flight`, `fly_bat`, `LIVE_FIELD_RESTING` | |
| Delfín | `dolphin_treasure`, `lead_dolphin` | |
| Rana | `frog_tongue`, `aim_frog_tongue` | |
| Gato | `LIVE_FIELD_LYING`, `LIVE_FIELD_HEAD_UP` | |
| Lobo | `LIVE_FIELD_INTERESTED` | `LIVE_FIELD_WET` |
| Caballo, burro, mula, caballo no muerto | `LIVE_FIELD_REARING` | `LIVE_FIELD_MAX_TEMPER` |
| Oso polar | `LIVE_FIELD_REARING` | |
| Camello | `LIVE_FIELD_DASHING` | `LIVE_FIELD_MAX_TEMPER` |
| Nautilo | `LIVE_FIELD_DASHING` | |
| Ajolote | `LIVE_FIELD_PLAYING_DEAD` | |
| Lavagante | `LIVE_FIELD_SHIVERING` | |
| Tortuga | | `LIVE_FIELD_GOING_HOME`, `LIVE_FIELD_LAYING_EGG` |
| Bacalao, salmón, pez tropical | | `School` |
| Oveja, mooshroom, ciénago, gólem de nieve | | `LIVE_FIELD_SHEARABLE` |
| Cubo de azufre | | `LIVE_FIELD_SHEARABLE`, `LIVE_FIELD_CAN_EXPLODE` |
| Cualquier mob | `LIVE_FIELD_AGGRESSIVE` | `mob_target`, `LIVE_FIELD_GONE_IN_PEACEFUL` |
| Enderman | `LIVE_FIELD_SCREAMING`, `LIVE_FIELD_STARED_AT` | |
| Guardián | `Laser` | `LIVE_FIELD_MOVING` |
| Evocador | `Spell`, `wololo_target`, `set_wololo_target` | |
| Ilusionista | `Spell` | |
| Bruja | `LIVE_FIELD_DRINKING_TICKS` | `LIVE_FIELD_DRINKING` |
| Bruja, illagers, devastador | `LIVE_FIELD_CELEBRATING`, `LIVE_FIELD_TICKS_OUTSIDE_RAID` | |
| Piglin | `dance_piglin`, `stop_piglin`, `LIVE_FIELD_DANCE_TICKS`, `LIVE_FIELD_CHARGING` | |
| Saqueador, vex, ghast | `LIVE_FIELD_CHARGING` | |
| Wither | `WitherHead`, `LIVE_FIELD_PORTALS` | |
| Crepitante | | `LIVE_FIELD_ACTIVE` |

Un panda deja de rodar a los 32 ticks y solo come mientras está sentado y sostiene algo. Un zorro con IA y sin un objetivo vivo deja de agazaparse y de ladear la cabeza en su siguiente tick. Un ajolote con IA se hace el muerto durante 200 ticks. Un caballo sigue sobre las patas traseras hasta que desactivas `LIVE_FIELD_REARING`, alguien lo monta o se encabrita por sí solo. Activar `LIVE_FIELD_DASHING` inicia el tiempo de espera, pero no da impulso. Para eso usa `live_entity_motion`. `SnifferState.Digging` suelta una semilla a los 120 ticks. `GolemState` solo mueve los brazos de un gólem de cobre, no los objetos.

Para bailar, un allay necesita su IA y un tocadiscos a menos de 10 bloques. No hace falta que el tocadiscos esté sonando. `AllayDance.start` da `bad_argument` para cualquier otro bloque y `conflict` para un allay sin IA o en pánico. El allay para por sí solo cuando el tocadiscos deja de sonar, se rompe o queda demasiado lejos.

`Caravan.join` saca a una llama de su caravana y la pone justo detrás de otra. Da `conflict` si ya hay una llama ahí y `bad_argument` si la caravana formaría un círculo. Si alguna de las llamas que cambian está protegida, no cambia nada. Unirse no pone a una llama en marcha. La que ya sigue a una caravana continúa detrás de la nueva mientras la primera llama lleve rienda.

Un murciélago suele elegir otro bloque por sí solo, así que llama a `fly_bat` en cada tick para guiarlo. `aim_frog_tongue` solo apunta la lengua y no come nada. Un delfín al que dan de comer busca otro tesoro cuando se pone en marcha.

El ataque de un guardián cuenta desde -10. Su láser se enciende en 0 y golpea en 80, o en 60 si es un guardián anciano. `Laser.set_ticks` adelanta o atrasa el ataque, y `Laser.turn` solo muestra u oculta el láser. Sin un objetivo, fijar los ticks o encender el láser da `conflict`. `LIVE_FIELD_DRINKING_TICKS` de una bruja solo puede cambiar mientras bebe.

`Spell.show` levanta los brazos de un illager con el color del hechizo y no lanza nada. `set_wololo_target` admite una oveja viva y solo cuenta mientras el evocador lanza ese hechizo. Un piglin deja de bailar antes si encuentra algo contra lo que luchar. Las cabezas laterales de un wither disparan a quien les indiques mientras esté a la vista y a 30 bloques como máximo. La cabeza central vuelve al objetivo propio del wither en el siguiente tick.

`mob_target` da none para un objetivo que el mob ya no puede atacar, como un jugador que ha pasado al modo creativo. Un wither solo atraviesa portales cuando activas `LIVE_FIELD_PORTALS`. No se guarda, así que vuelve a estar desactivado cuando el wither sale al otro lado.

## Lances de pesca {#fishing-casts}

`Cast`, en `calcite.fishing`, es una instantánea de un lance de la caña de pescar. Incluye el UUID del pescador, qué hace el anzuelo, la entidad enganchada, los ticks que faltan para que un pez se acerque, pique o se escape, si el agua cuenta como abierta, la suerte y la Atracción que tenía la caña al lanzarla y de dónde se sortean las esperas posteriores. Leerlo no comprueba el agua, no genera números aleatorios y no carga ningún chunk.

`Cast.read(ctx, hook)` funciona en una región o con `whole_world`. Úsalo con el `hook` de [`"fishing_hook_state"` y `"fishing_hook_progress"`](events.md#entities). En el primero, el anzuelo sigue en el estado que está dejando, pero ya lleva lo que acaba de enganchar. Una instancia live usa `Cast.live(ctx, hook)`, o `Cast.of(ctx, player)` para el lance del propio jugador. `of` devuelve `none` si el jugador no tiene el sedal echado en su mundo.

Un anzuelo que flota solo tiene una cuenta atrás en marcha a la vez. `timer` es `Wait` hasta que un pez empieza a acercarse, `Approach` hasta que pica y después `Bite` hasta que se escapa, cada uno con los ticks que quedan. Con `none`, el juego sortea la siguiente espera en el próximo tick en que el anzuelo esté en el agua. Fuera del agua, la cuenta atrás se detiene. La lluvia puede acelerar una espera o un acercamiento y un techo puede frenarlos, así que guíate por los avisos y no por el reloj.

Solo una instancia live puede cambiar un lance. Este ejemplo reduce a 100 ticks una espera más larga.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.fishing.{Cast, CastTimer}

pub fn hurry(ctx: LiveCtx, player: Player) -> bool ! AbiError {
    let cast = try Cast.of(ctx, player) else return false
    let CastTimer.Wait(left) = cast.timer else return false
    if left <= 100 { return false }
    return try cast.retime(ctx, 100)
}
```

`retime` deja esos ticks en la cuenta atrás y devuelve `true` solo si eso la cambió. Una espera admite cualquier número a partir de 1, un acercamiento de 1 a 80 y una picada no más de los que le quedan. `restart` termina un acercamiento o una picada y sortea una espera nueva. Ambos actúan al instante. Del resto se encargan los siguientes ticks del anzuelo, con los sonidos, las partículas y los avisos de siempre. `restart` no avisa de una picada perdida. Con Atracción, el sorteo puede dar cero o menos, y entonces `timer` se queda en `none` hasta el próximo tick en que el anzuelo esté en el agua.

Ambos comparan primero la instantánea con el anzuelo. Si ya corre otra cuenta atrás o le quedan otros ticks, no cambian nada y dan `conflict`. Vuelve a leer el lance en cada tick y después de cada cambio. El pescador debe poder pescar con ese lance: estar vivo, no ser espectador, llevar una caña en cualquiera de las manos y no alejarse más de lo que da el sedal. Un lance que ya no existe, que se ha sustituido o que quedó en otro mundo da `stale_handle`, un chunk que no está completamente cargado da `not_found` y una protección en el anzuelo o en el pescador da `conflict`. Un anzuelo ocupado también da `conflict`. Cuando el servidor procesa las entidades en varios hilos, todos los anzuelos están ocupados durante `LIVE_CALL_ENTITY_TICK`. En ese caso, usa `LIVE_CALL_TICK_END`.

`CastEdit` elige de dónde sortea un lance sus esperas y acercamientos posteriores. Aplícalo en el mismo tick del lanzamiento y también valdrá para la primera espera. En este ejemplo, cada pez de un lance empieza a acercarse tras 40 a 80 ticks en el agua, sea cual sea la caña y haga el tiempo que haga.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.fishing.{Cast, CastEdit}

pub fn steady(ctx: LiveCtx, player: Player) -> bool ! AbiError {
    let cast = try Cast.of(ctx, player) else return false
    let edit = CastEdit { wait: some((40, 80)), lure: some(false), rain: some(false), sky: some(false) }
    return try edit.apply(ctx, cast.hook)
}
```

| `CastEdit` | En `Cast` | Valor del juego | Qué elige |
| --- | --- | --- | --- |
| `wait` | `wait_range` | 100 a 600 | Los ticks hasta que un pez empieza a acercarse, antes de restar Atracción. Al menos 1. |
| `approach` | `approach_range` | 20 a 80 | Los ticks hasta que pica, de 1 a 80. |
| `angle` | `angle_range` | 0 a 360 | Dónde empieza, en grados de -360 a 360. 0 es al sur del anzuelo y 90 al este. A partir de ahí se va desviando. |
| `lure` | `lure_counts` | `true` | Si la Atracción de la caña acorta las esperas. |
| `rain` | `rain_counts` | `true` | Si la lluvia acelera a un pez. |
| `sky` | `sky_counts` | `true` | Si un techo lo frena. |

Lo que omites se queda como está. `apply` comprueba primero todo el cambio y devuelve `true` solo si algo cambió. Hace falta un pescador que pueda pescar con el lance, como arriba, pero da igual lo que esté haciendo el anzuelo. La cuenta atrás en marcha continúa, así que llama a `restart` para sortear al instante con el nuevo rango. Si la Atracción cuenta, la espera más larga debe ser mayor que `cast.lure`. Si no, nunca vendría ningún pez, y `apply` da `bad_argument`.

Estos ajustes valen para todos los peces de ese lance y lo acompañan si el anzuelo pasa a otro mundo. El siguiente lance empieza con los valores del juego. Un lance que nadie cambia genera los mismos números aleatorios que sin plugin. Ningún plugin puede iniciar un acercamiento o una picada, elegir cuánto dura una picada nueva ni poner una entidad en el anzuelo, y `"projectile_launch"` no puede elegir estos ajustes.

La tabla de botín se guía por `open_water`. El juego solo comprueba el agua mientras un pez se acerca o pica, y una comprobación fallida vale hasta que ese pez se va. El resto del tiempo es `true`, sea como sea el agua. `attached` sin `caught` significa que la entidad está en otra región o ya no existe, algo que el anzuelo nota en su siguiente tick. Ni las cuentas atrás ni los ajustes se guardan.

| SDK | Función |
| --- | --- |
| `Cast.read` | `entity_fishing_hook` |
| `Cast.live` | `live_hook_state` |
| `retime` | `live_hook_timer_set` |
| `restart` | `live_hook_restart` |
| `CastEdit.apply` | `live_hook_edit` |

Una instancia live también puede [tirar del sedal o recogerlo](live-instance.md#entities).

## Llamadas {#calls}

Todas las llamadas que reciben una entidad también pueden fallar con `stale_handle` para una que ya no existe y con `bad_handle` para un handle que no es de una entidad. Las llamadas que cambian algo requieren `world_write`, y una entidad que genera una llamada se puede cambiar más adelante en esa misma llamada.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `entity_snapshot(entity)` | Lee la entidad, como se indica arriba. | `stale_handle`, `out_of_region`. |
| `entity_weapon(entity)` | Lee el origen actual y la pila opcional. | `out_of_region`, `bad_argument` para otros tipos, `unsupported` o `wrong_phase` si la llamada carece de acceso a la vista, `budget_exceeded` por encima de 1 MiB. Si otro hilo se encarga de la entidad, la llamada devuelve `conflict`. |
| `entity_fishing_hook(hook)` | Lee un anzuelo de pesca, como [`Cast.read`](#fishing-casts). | `bad_argument` para otra entidad. `out_of_region`. |
| `entities_in_box(world, box)` | Jugadores por orden de conexión, seguidos de las demás entidades por ID. | `out_of_region` si algún chunk de la caja está fuera de la región. `bad_argument` para una caja con los extremos invertidos o de más de 1024 chunks. `stale_handle` para un mundo que no está cargado. |
| `entity_filter(spec)` | El filtro para lo que pide `spec`, un compuesto NBT con `types`, `type_tag` y `category`, todos opcionales. El mismo `spec` siempre da el mismo filtro. [`@entity_filter`](events.md#entity-filters) la llama. | `bad_argument` para una clave o categoría desconocida o un valor de otro tipo. `bad_layout` para bytes que no son un compuesto NBT. `budget_exceeded` a partir de 64 filtros en un plugin. `not_found` después de la carga para un filtro que el plugin no creó. |
| `entity_matches(entity, filter)` | Si una entidad, sea o no un jugador, pasa un filtro. | `bad_handle` o `stale_handle` para un filtro que no es del plugin. `out_of_region`. |
| `entity_spawn(world, kind, at, nbt)` | Encola una aparición en esta región, como hace `/summon`, y devuelve su handle. `nbt` es un compuesto NBT con datos adicionales, o vacío. | `denied` para un tipo que no se puede invocar, o uno que la dificultad pacífica no permite. `bad_argument` para una posición fuera del mundo, un `nbt` con `Passengers` o una etiqueta que no es un compuesto. `bad_layout` para bytes que no son una única etiqueta NBT. `bad_handle` para un `kind` que no es un tipo de entidad. `stale_handle` para un mundo que no está cargado. `out_of_region`. `wrong_phase` en una llamada `mob_ai`, y en un manejador de `"player_death"` cuando la muerte ocurre durante el tick de las entidades. |
| `entity_remove(entity)` | Elimina una entidad que no sea un jugador sin matarla ni soltar objetos. | `denied` para un jugador. `out_of_region`. |
| `entity_teleport(entity, to)` | Teletransporta una entidad local. Si un jugador sale de la región, el traslado pasa por la barrera. | `bad_argument` para una posición fuera del mundo o un ángulo que no es finito. `bad_handle` o `stale_handle` para el mundo. `denied` en un manejador de `"player_teleport"`. `out_of_region`. |
| `entity_set_velocity(entity, velocity)` | Fija la velocidad, en bloques por tick. | `bad_argument` para un eje que no es finito o que pasa de 10 en cualquiera de los dos sentidos. `out_of_region`. |
| `entity_swing(entity, hand, kind, duration, to_self)` | Programa el movimiento sin reiniciar la fuerza del ataque. Mano principal 0 y secundaria 1. Tipo 0 sin animación, 1 para un golpe y 2 para una estocada. Duración en ticks. Con `to_self` lo ve también el jugador. La llamada tiene éxito sin movimiento durante la primera mitad de uno anterior, o si el objeto en la mano del jugador no permite moverla. Un movimiento no se puede terminar antes, así que uno largo oculta los demás de la entidad durante la mitad de su duración. | `bad_argument` si la entidad no es un ser vivo, la mano o el tipo se desconocen o la duración es negativa. `out_of_region`. |
| `projectile_hit_entity(projectile, target, use_point, at)` | Pide que un proyectil golpee a otra entidad. Antes de `projectile_hit`, el servidor vuelve a comprobar ambas entidades, sus chunks, la región y la protección. Al cancelar, el proyectil pasa de largo. No ocurre nada si el proyectil no podría golpear al objetivo en vuelo: un objeto o un marcador, un jugador al que su dueño no puede dañar, una flecha clavada en un bloque o un tridente que ya hizo su daño. El punto indicado fija el lugar del evento de juego de aterrizaje sin mover el proyectil ni hacer avanzar su vuelo. | `bad_argument` si no es un proyectil, si se golpea a sí mismo o si el punto no es válido. `out_of_region` para mundos distintos o un punto fuera de la región. |
| `entity_damage(entity, amount, source, attacker)` | Daña según las reglas del servidor, como hace `/damage`. `source` es un tipo de daño y `attacker`, un mob de esta región, o el handle nulo si no hay ninguno. No se atribuye a ningún jugador, aunque un mob que un jugador hirió en los últimos 100 ticks sigue contando como muerte suya. | `bad_argument` para una cantidad negativa o que no es finita, un `source` que no es un tipo de daño, o un atacante que es un jugador o un animal domado con dueño. `out_of_region`. |
| `entity_damage_with(entity, amount, source, context)` | Encola un golpe con `DamageSource`. Usa en `damage_type` el identificador del tipo de daño. Indica la entidad directa en `direct`, el atacante en `attacker` y la posición con el indicador 512. Los demás indicadores y `reserved` deben valer cero. Envía un compuesto NBT de red de hasta 4096 bytes. El golpe se aplica aunque `direct` o `attacker` ya no exista, como una bola de nieve tras su propio impacto. API 1.128. | `bad_argument` si el origen, la cantidad o la longitud no son válidos. `bad_layout` para NBT no válido. `out_of_region`. No se admite en el turno del propio mob. |
| `entity_hurt_animation(entity, yaw, viewer, to_self)` | Encola un impacto visible sin causar daño ni empujar a la entidad. Elige un destinatario por llamada o usa `none` para todos los jugadores que siguen a la entidad. Un jugador no se sigue a sí mismo, así que activa `to_self` para mostrárselo también al afectado. `yaw` indica de dónde viene el golpe, en grados en sentido horario desde el frente. Inclina la cámara del afectado, y los demás ven la misma animación con cualquier ángulo. | `bad_argument` si la entidad no es un ser vivo o el ángulo no es finito. `stale_handle` para un destinatario que se fue o está muerto. `out_of_region` si la entidad o el destinatario están fuera de la región. |
| `entity_heal(entity, amount)` | Cura hasta la salud máxima. | `bad_argument` para una cantidad negativa o que no es finita. `out_of_region`. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | Añade un efecto. `duration` son ticks, o -1 para que no termine. `flags`: 1 ambiente, 2 mostrar partículas, 4 mostrar el icono. | `bad_argument` para una duración de 0 o menor que -1, un amplificador fuera de 0 a 255 u otro flag. `out_of_region`. |
| `entity_remove_effect(entity, effect)` | Quita un efecto. | `bad_argument` para algo que no es un efecto. `out_of_region`. |
| `entity_nbt_read(entity)` | El NBT de la entidad, tal como lo muestra `/data get entity`. | `out_of_region`. `budget_exceeded` por encima de 1 MiB. |
| `entity_nbt_merge(entity, nbt)` | Combina NBT con el de la entidad, como hace `/data merge entity`. | `denied` para un jugador. `bad_layout` para bytes que no son una única etiqueta NBT, `bad_argument` para una que no es un compuesto. `out_of_region`. `budget_exceeded` por encima de 1 MiB. |
| `entity_nbt_remove(entity, name)` | Elimina un campo al aplicar el cambio. Por ejemplo, `CustomName` quita el nombre. Los puntos forman parte del nombre. Si falta el campo, no hace nada. La entidad puede guardar un valor predeterminado la próxima vez. Si eliminas `Item` de un objeto tirado, el objeto desaparece. | `denied` para un jugador o para `id`, `UUID` o `Pos`. `bad_argument` si el nombre está vacío o supera los 65535 bytes. `out_of_region`. |

Los cambios también devuelven `wrong_phase` donde una llamada no puede cambiar entidades, como en una comprobación de permisos. En una llamada `"mob_ai"`, los que se hacen a una entidad que ya está ahí solo funcionan con el mob que actúa ([IA de mobs](providers.md#mob-ai)).

La lectura incluye el NBT de jugadores y las claves conservadas de entidades personalizadas. La combinación conserva el UUID de la entidad y, al igual que el comando, no puede cambiar jugadores. Los selectores aceptan tipos registrados, por ejemplo `@e[type=my_plugin:wisp]`. Una clave conservada con el mismo nombre que un campo de datos personalizado proporciona su valor si coincide con su códec.

Este plugin hace brillar a todos los mobs que están a 8 bloques o menos de una campana en la que un jugador hace clic:

```calx
import calcite.{AbiError, BlockBox, BlockPos, Entity, REGISTRY_MOB_EFFECT, RegionCtx, World}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "bellglow", name: "Bell glow", version: "0.1.0")
pub struct BellGlow {
    ring: Ring
}

const LIVING: u32 = 64
const PLAYER: u32 = 128

@on("player_interact_block")
pub fn ring(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let at = e.get<BlockPos>("pos") else return
    let here = try ctx.player_location(player)
    let world = World { raw: here.world }
    let clicked = try ctx.block_state_name(try ctx.block_get(world, at))
    if not clicked.starts_with("minecraft:bell") { return }
    let glowing = try ctx.id_resolve(REGISTRY_MOB_EFFECT, String("minecraft:glowing"))
    let box = BlockBox { min_x: at.x - 8, min_y: at.y - 8, min_z: at.z - 8, max_x: at.x + 8, max_y: at.y + 8, max_z: at.z + 8 }
    for near in try ctx.entities_in_box(world, box) {
        if near.flags & LIVING == 0 or near.flags & PLAYER != 0 { continue }
        try ctx.entity_add_effect(Entity { raw: near.entity }, glowing, 200, 0, 0)
    }
}
```

Necesita `events` y `world_write`. Cerca del borde de una región, la caja puede pasarse de ella, y entonces `entities_in_box` falla con `out_of_region`.

## Daño y recuperación {#damage-and-recovery}

Llama a `explain_hit` desde un manejador de `entity_damage` para examinar un golpe. El valor de `amount` del evento se calcula antes de aplicar el escudo y la armadura. Durante la espera entre daños puede incluir solo lo que supera el umbral del golpe anterior.

```calx
import calcite.{AbiError, LOG_LEVEL_DEBUG, RegionCtx}
import calcite.hits.{HitDetails}
import calcite.kit.{Event}

pub fn explain_hit(ctx: RegionCtx, e: Event) ! AbiError {
    let amount = e.get<f32>("amount") else return
    let hit = try HitDetails.read(ctx)
    try ctx.log(LOG_LEVEL_DEBUG, "amount={amount} projectile={hit.projectile()} bypasses_armor={hit.bypasses_armor()}")
}
```

`HitDetails.read(ctx)` también funciona en `entity_death` y `player_death`. La posición visible en `origin` puede proceder de la entidad directa. `explicit_origin()` solo devuelve el punto indicado expresamente para el golpe. Ambos omiten las posiciones fuera de tu región.

Para encolar un golpe con `world_write`, usa `HitRequest.queue(ctx, target, amount)` con un `damage_type` registrado. Si indicas `attacker`, debes especificar también la entidad `direct`. Ninguna de las dos puede ser un jugador ni un animal con dueño. El servidor aplica las reglas de daño y el golpe aún puede cancelarse.

Usa `Recovery.read(ctx, entity)` en una llamada de región o servidor, o `Recovery.live(ctx, entity)` en una llamada en vivo. Para jugadores, mobs y soportes para armaduras, `last_hurt` es el umbral del siguiente golpe y puede diferir de la salud perdida.

Si solo cambias la cantidad, se conserva el temporizador. Pon ambos a cero en una llamada en vivo para quitar de inmediato las flechas y los aguijones clavados. La operación deja intactos `damage_cooldown` y `last_hurt` y solo devuelve true si algo cambió.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.hits.{RecoveryEdit}

pub fn clear_marks(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let edit = RecoveryEdit {
        arrows: some(0), arrow_ticks: some(0),
        stingers: some(0), stinger_ticks: some(0),
    }
    return try edit.apply(ctx, entity)
}
```

| SDK | ABI |
|---|---|
| `HitDetails.read` | `event_damage_details` |
| `Recovery.read` | `entity_recovery` |
| `Recovery.live` | `live_entity_recovery` |
| `RecoveryEdit.apply` | `live_entity_recovery_edit` |

## Plantillas de entidades {#entity-templates}

`EntityTemplate.parse(ctx, text)` lee hasta 64 KiB de SNBT con un máximo de 64 niveles de anidamiento. Si ya tienes un compuesto, usa `EntityTemplate.from_nbt(ctx, tag)`. Ambos métodos resuelven la cadena `id` como tipo de entidad. `id()` da el nombre completo y `nbt()` devuelve una copia nueva. Puedes conservar la plantilla entre llamadas.

```calx
import calcite.{AbiError, Entity, RegionCtx, Vec3, World}
import calcite.entity_templates.{EntityTemplate}

pub fn pig(ctx: RegionCtx, world: World, at: Vec3) -> Entity ! AbiError {
    let pet = try EntityTemplate.parse(ctx, #"{id:pig,Tags:['pet']}"#)
    return try pet.spawn(ctx, world, at)
}
```

Indica la posición al generar la entidad. Las plantillas rechazan `Pos`, `leash` y `RaidId` en la raíz y reservan `UUID`, `UUIDMost`, `UUIDLeast`, `Passengers`, `Riding` y `RootVehicle` a cualquier profundidad, incluso en datos personalizados. Otras referencias, como el dueño, el equipo o los recuerdos del cerebro, se copian tal cual.

`spawn` vuelve a resolver el nombre y llama a `entity_spawn` en una región, o en el servidor con `whole_world`. Necesita `world_write`. Si solo das el ID, se usan los valores predeterminados. El análisis no comprueba si se puede invocar ese tipo. Cada solicitud aceptada reserva un identificador nuevo. El mundo aún puede rechazar la generación después de la llamada.

## Entidades de visualización e interacción {#displays-and-interactions}

`calcite.displays` modifica entidades guardadas para todos los jugadores que las ven. Usa `RegionCtx` o `ServerCtx` con `whole_world`. Crear y editar requiere `world_write` y los cambios se aplican al final del paso. Para que solo un jugador vea el objeto, usa uno virtual.

`DisplayState.read` devuelve la transformación, la iluminación y el contenido. El ancho y la altura de una entidad de visualización determinan cuándo deja de dibujarse. En una interacción cambian su zona de detección. `Interaction.read` también devuelve el último ataque y el último uso, cada uno con el UUID del jugador y el tick de juego si existe.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.displays.{DisplayContent, DisplayEdit, DisplayState, InteractionEdit}
import calcite.kit.{Text}

pub fn label(ctx: RegionCtx, panel: Entity, button: Entity, name: String) ! AbiError {
    let current = try DisplayState.read(ctx, panel)
    let DisplayContent.Text(_, previous) = current.content else return
    var style = previous.copy()
    style.shadow = true
    try DisplayEdit { text: some(Text.plain(name)), style: some(style) }.apply(ctx, panel, 0)
    try InteractionEdit { response: some(true) }.apply(ctx, button)
}
```

El último argumento de `DisplayEdit.apply` fija un nuevo retardo en ticks para iniciar la interpolación. El servidor lo envía a los espectadores y lo omite al guardar. `teleport_duration` admite de 0 a 59 ticks. `Brightness` fija la luz de bloque y la del cielo, ambas de 0 a 15. `clear_brightness` elimina el ajuste y la entidad vuelve a usar la luz del mundo. El editor rechaza dimensiones y duraciones negativas, transformaciones con valores no finitos y cuaterniones de rotación de longitud cero.

`DisplayEdit.update` usa `entity_display_update` para poner en cola los ajustes de una entidad de visualización existente sin volver a cargar su contenido. Requiere `world_write`. Este ejemplo devuelve el retardo de inicio anterior y sustituye la transformación por una escala uniforme de 2.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.displays.{DisplayEdit, interpolation_delay}

pub fn resize_display(ctx: RegionCtx, panel: Entity) -> i32 ! AbiError {
    let previous = try interpolation_delay(ctx, panel)
    let matrix: [f32; 16] = [
        2.0, 0.0, 0.0, 0.0,
        0.0, 2.0, 0.0, 0.0,
        0.0, 0.0, 2.0, 0.0,
        0.0, 0.0, 0.0, 1.0,
    ]
    let edit = DisplayEdit { interpolation_duration: some(10) }
    try edit.update(ctx, panel, some(0), some(matrix))
    return previous
}
```

Indica al menos un ajuste. Omite `text`, `block`, `style` e `item_display`. Si usas `matrix`, pasa 16 valores `f32` por filas y omite `transformation`. Usa `clear_brightness` para recuperar la luz del mundo y asigna `some(-1)` a `glow_color_override` para quitar el color de brillo.

`interpolation_delay` llama a `entity_display_delay` para leer el retardo de inicio con signo que registra el servidor en ticks. No indica cuánto tiempo queda en el cliente. Si omites `start_interpolation`, el cliente conserva su momento de inicio. En ese caso, cambiar `width`, `height`, `view_range`, `glow_color_override` o `teleport_duration` no afecta a una animación en curso. Cambiar la transformación, `billboard`, `brightness`, los ajustes de sombra o `interpolation_duration` hace que dé un salto. Para cambiarlos a mitad de la animación, pasa `some(0)` como retardo y pon en `interpolation_duration` los ticks que quedan. `DisplayEdit.update` también acepta una entidad de visualización generada en la misma llamada o la que recibe un manejador de `entity_spawn`. Cualquier retardo explícito la reinicia, incluso si vuelves a indicar cero. Tras fijar `teleport_duration`, espera una actualización de seguimiento antes de mover la entidad.

`entity_display_update` recibe un compuesto NBT sin nombre de hasta 4096 bytes. Usa los nombres de los campos guardados y, si lo necesitas, el entero `start_interpolation`. `interpolation_duration`, `teleport_duration` y `glow_color_override` son enteros. `billboard` es una cadena. `view_range`, `shadow_radius`, `shadow_strength`, `width` y `height` son valores de tipo float finitos y no negativos. Para `brightness`, envía un compuesto con los enteros `block` y `sky` o el byte `0b` para quitar el ajuste. `transformation` admite una lista de 16 valores float por filas o un compuesto con cuatro listas de valores float. `translation` y `scale` llevan 3 valores cada una, y `left_rotation` y `right_rotation`, 4 cada una.

Usa `DisplayEdit.spawn` con `DisplayKind.Item(some(stack))` para un `ItemEdit`. Las ediciones posteriores permiten cambiar `item_display` y conservar la pila. Combinar componentes de objetos no garantiza que se reemplace la pila entera. Para mostrar un bloque, proporciona un `BlockData` resuelto.

## Órdenes a mobs {#mob-orders}

Un plugin puede decirle a un mob qué hacer sin reemplazar su IA. `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target` y `mob_attack` funcionan con cualquier mob de la región desde eventos, tareas y comandos, con la capacidad `providers`, en servidores desde 1.45. Este plugin manda a los gólems de hierro contra un jugador que ataca a otro:

```calx
import calcite.{AbiError, BlockBox, Entity, RegionCtx, RegistryEntry, World}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "golemguard", name: "Golem guard", version: "0.1.0", api: "1.45")
pub struct GolemGuard {
    attacked: Attacked
}

const PLAYER: u32 = 128

// Iron golems within 16 blocks go after a player who hits another player. Ones a player built don't.
@on("player_attack_entity")
pub fn attacked(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let hit = e.get<i64>("entity") else return
    let victim = try ctx.entity_snapshot(Entity { raw: u64.wrap(hit) })
    if victim.flags & PLAYER == 0 { return }
    let world = World { raw: (try ctx.player_location(player)).world }
    let (x, y, z) = (i32.saturate(victim.x), i32.saturate(victim.y), i32.saturate(victim.z))
    let box = BlockBox { min_x: x - 16, min_y: y - 16, min_z: z - 16, max_x: x + 16, max_y: y + 16, max_z: z + 16 }
    for near in try ctx.entities_in_box(world, box) {
        if near.flags & PLAYER != 0 or try ctx.id_name(RegistryEntry { raw: near.kind }) != "minecraft:iron_golem" { continue }
        try ctx.mob_set_target(Entity { raw: near.entity }, some(try ctx.player_entity(player)))
    }
}
```

El mob cumple una orden una vez, la próxima vez que piensa. Sus propias metas o su Brain siguen ejecutándose y pueden cambiar después su ruta o su objetivo, así que repite la orden para que la mantenga. Cuenta la última orden de cada tipo. Si un [proveedor `"mob_ai"`](providers.md#mob-ai) reemplaza o envuelve el tipo, lo que ordena su `act` va antes que una orden del mismo tipo dada aquí.

Una orden se descarta si el mob no piensa en su siguiente turno, como con `NoAI`, o si su chunk no procesa entidades. Espera mientras `/tick freeze` está activo. Lo que no es un mob devuelve `unsupported`, igual que un dragón del End y un maniquí. Un mob de otra región devuelve `out_of_region`. Los objetivos que toma un mob y lo que puede golpear `mob_attack` son los mismos que en la [IA de mobs](providers.md#mob-ai).

### Rutas de mobs {#mob-routes}

`Route.find` da la ruta que un mob tomaría hasta un bloque, con su propio tamaño, sus costes de ruta y sus límites. No mueve nada. `Route.current` da la ruta en la que está el mob, y `follow` lo manda por una. Esta función manda un mob a un portón solo si puede llegar a 2 bloques de él recorriendo como máximo 24 bloques:

```calx
import calcite.{AbiError, BlockPos, Entity, RegionCtx}
import calcite.routes.{Route}

pub fn send_to_gate(ctx: RegionCtx, mob: Entity, gate: BlockPos) -> bool ! AbiError {
    let route = try Route.find(ctx, mob, gate, reach: 2) else return false
    if not route.arrives or route.nodes.len() > 24 { return false }
    try route.follow(ctx, mob, speed: 1.25)
    return true
}
```

Una búsqueda empieza donde está el mob. Uno que camina tiene que estar en el suelo, en un líquido o montado en algo. La búsqueda solo lee chunks cargados y visita como máximo `most_nodes` bloques, como las del propio mob. Si no se puede llegar al destino, `arrives` es false y la ruta termina lo más cerca que llegó la búsqueda. Obtienes `none` si no hay ruta, si el mob no puede buscar una ahora o si el destino está fuera del borde del mundo o en un chunk sin cargar. Para una ruta hasta una entidad, pasa el bloque en el que está. Cada búsqueda cuesta tanto como una del propio mob, así que no hagas una por cada mob en cada tick.

Una ruta es una instantánea. Los bloques cambian y el mob se mueve, así que vuelve a buscar la ruta al ponerse en marcha y solo va si sigue terminando en el mismo bloque. Si no, sigue como estaba. Una orden no da ningún resultado, así que lee `Route.current` en un tick posterior para ver si el mob fue. `follow` es una orden del mismo tipo que `mob_navigate` y `mob_stop`.

`Route.start` busca y pone en marcha al mob en una sola llamada, y devuelve si va. El mob toma la ruta al volver la llamada, así que la respuesta vale salvo que la misma llamada cambie también el mundo en su camino. Es false si no hay ruta, si el destino está fuera del borde del mundo o en un chunk sin cargar o si el mob no puede salir ahora, por ejemplo con `NoAI`. Después, sus propias metas pueden volver a cambiar su ruta, como tras cualquier orden.

`RouteRules.read` da cómo se desplaza el mob, sus límites y lo que pueden hacer sus rutas. `RouteEdit` cambia lo que pueden hacer. Con `floats`, las rutas cruzan por la superficie del agua en vez de por el fondo. Con `opens_doors` pasan por puertas de madera cerradas, y con `passes_doors` por puertas abiertas. Esto aleja de todas las puertas las rutas de un mob:

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.routes.{RouteEdit, RouteRules}

pub fn avoid_doors(ctx: RegionCtx, mob: Entity) -> bool ! AbiError {
    let rules = try RouteRules.read(ctx, mob)
    if not rules.passes_doors { return false }
    try RouteEdit { passes_doors: some(false) }.apply(ctx, mob)
    return true
}
```

Un cambio se aplica al volver la llamada, a la siguiente ruta que busque el mob. Una ruta que pasa por una puerta cerrada no la abre. Para eso el mob necesita una IA que lo haga, como la de un aldeano, y una vaca se queda parada delante. Los ajustes duran mientras el mob siga cargado y no se guardan. El juego fija algunos por su cuenta, como las puertas de un vindicador en un asalto, y eso reemplaza los tuyos.

| Función | SDK | Dónde funciona |
| --- | --- | --- |
| `mob_route` | `Route.current` | llamadas de `region` y `server` |
| `mob_find_route` | `Route.find` | llamadas de `region` y `server` |
| `mob_navigation` | `RouteRules.read` | llamadas de `region` y `server` |
| `mob_start_route` | `Route.start` | llamadas de `region`, con `providers` |
| `mob_follow_route` | `Route.follow` | llamadas de `region`, con `providers` |
| `mob_set_navigation` | `RouteEdit.apply` | llamadas de `region`, con `providers` |

Estas funciones llegaron en la API 1.177. Lo que no puede cumplir `mob_navigate` devuelve `unsupported`. También lo hace `mob_find_route` si un plugin [busca las rutas](providers.md#pathfinding) del tipo del mob, y un mob así tampoco sigue una ruta. En las llamadas de un proveedor, como `mob_ai`, las lecturas y `mob_start_route` devuelven `wrong_phase`. En un evento en mitad del turno de un mob, como el daño que causa, pueden devolver `conflict`. En ese caso, pregunta desde una tarea en el siguiente tick.

### Comportamiento de los mobs {#mob-behavior}

`Behavior.read` te dice si un mob actúa por su cuenta, si desaparece en pacífico, si está a la luz del día y cómo gira la cabeza. `BehaviorEdit` cambia los dos primeros. Esto deja quieto a un mob y lo conserva en pacífico:

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.mob_behavior.{Behavior, BehaviorEdit, Peaceful}

pub fn park(ctx: RegionCtx, mob: Entity) -> bool ! AbiError {
    if not (try Behavior.read(ctx, mob)).acts { return false }
    try BehaviorEdit { acts: some(false), peaceful: some(Peaceful.Stays) }.apply(ctx, mob)
    return true
}
```

Un mob que no actúa no ejecuta metas, no cumple órdenes y no busca rutas. Sigue moviéndose cuando lo empujan, lo golpean o cae, cosa que un mob con `NoAI` no hace, y flota si sus metas lo harían. Las dos elecciones se guardan con el mob y duran hasta que un plugin las retira. `Peaceful.ByType` vuelve a lo que hace su tipo.

`in_daylight` es la prueba con la que el juego prende fuego a los no muertos: luz en los ojos del mob, a cielo abierto, seco y fuera de la nieve en polvo. Omite el azar de cada tick y vale para cualquier mob que esté ahí, incluso uno que nunca arde.

`mob_look` es `mob_look_at` a tu propia velocidad. `turn` es cuántos grados gira la cabeza en cada tick y `tilt` cuántos sube o baja como máximo, ambos de 0 a 180. `head_turn` y `head_tilt` son los que usa el mob por su cuenta.

| Función | SDK | Dónde funciona |
| --- | --- | --- |
| `mob_behavior` | `Behavior.read` | llamadas de `region` y `server` |
| `mob_set_behavior` | `BehaviorEdit.apply` | llamadas de `region`, con `providers` |
| `mob_look` | `ctx.mob_look` | llamadas de `region`, con `providers` |

Estas también llegaron en la API 1.177. Lo que no es un mob devuelve `unsupported`, igual que un dragón del End y un maniquí. En las llamadas de un proveedor, `mob_behavior` devuelve `wrong_phase`.

## Equipo de criaturas {#mob-equipment}

`WornEquipment.read` lee el equipo de una entidad viva que no sea un jugador, incluidos los soportes para armaduras y los maniquíes. Usa `live` en una instancia live. Los objetos son copias independientes. `ItemEquipment.read` incluye los cambios de la pila. Usa `ItemEquipment.defaults(ctx, id)` para un objeto nuevo. A falta de una ranura preferida, `preferred_slot()` elige la mano principal. El ejemplo cuenta los modificadores que coinciden, incluso los ocultos. El número no indica los puntos de armadura. La lista también muestra modificadores que no tendrán efecto: uno posterior con el mismo atributo e ID sustituye al anterior, y un objeto roto no aplica ninguno.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.equipment.{ItemEquipment, Slot, WornEquipment}

pub fn boot_modifiers(ctx: RegionCtx, entity: Entity) -> usize ! AbiError {
    let gear = try WornEquipment.read(ctx, entity)
    let boots = try gear.item(ctx, Slot.Feet) else return 0
    let stats = try ItemEquipment.read(ctx, boots)
    return stats.for_attribute("minecraft:armor", some(Slot.Feet)).len()
}
```

Usa `ModifierEdits` para cambiar varios modificadores en una copia independiente de tipo `ItemEdit`. Este ejemplo elimina una bonificación de armadura anterior si existe y añade un punto de armadura en la ranura de los pies. Falla si `trail:boots` ya existe para `armor`. Para cambiar el inventario, guarda el objeto por separado.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.equipment.{EquipmentModifier, ModifierDisplay, ModifierEdits}
import calcite.items.{ItemEdit, Modifier}

pub fn upgrade_boot_bonus(ctx: RegionCtx, item: mut ItemEdit) -> bool ! AbiError {
    let bonus = Modifier { attribute: "armor", id: "trail:boots", amount: 1.0, slot: "feet" }
    let edits = ModifierEdits {
        remove: [(String("armor"), String("trail:old_boots"))],
        insert: [EquipmentModifier { modifier: bonus, display: ModifierDisplay.Default }],
    }
    return try edits.apply(ctx, mut item)
}
```

El atributo y el ID del modificador forman la clave de cada entrada. Los nombres sin espacio de nombres o que empiezan por `:` usan `minecraft`. Un mismo ID puede aparecer en atributos distintos. `insert` añade las entradas al final en el orden indicado. `update` exige que el par exista y cambia la cantidad, la operación y la ranura, conservando la presentación y la posición. `ItemEdit.modifier` sigue sirviendo para añadir o actualizar una entrada.

`remove` recibe pares. `remove_slots` elimina por completo cada entrada que se aplique a alguna ranura seleccionada. `any` abarca todas las ranuras, `hand` ambas manos y `armor` incluye el cuerpo y excluye la silla de montar. Las demás entradas conservan su orden. Las ediciones individuales fallan si hay pares duplicados, si se actualiza una entrada eliminada por ranura o si una entrada pendiente o su presentación contiene un campo desconocido. Usa `replace` por sí solo para sustituir la lista en el orden indicado, resolver duplicados o quitar todos los modificadores con `some([])`. Las opciones de presentación son `Default`, `Hidden` y `Override(Tag)` para texto personalizado con estilo opcional.

`apply` valida primero el objeto editado completo. Un error deja intacta la edición original. Solo devuelve true si cambia la lista efectiva. Una edición vacía, una eliminación sin coincidencias o una lista equivalente devuelven false y conservan los valores heredados y los cambios pendientes.

`MobEquipment.read(ctx, mob)` obtiene una instantánea del equipo guardado de una criatura y las probabilidades base de que lo suelte. Usa `RegionCtx` o `ServerCtx` con `whole_world`. Los datos de la entidad no pueden superar 1 MiB. Esta tirada no se aplica a jugadores, soportes para armaduras ni maniquíes. `occupied()` enumera las ranuras ocupadas en el orden del juego, primero las manos, luego la armadura de los pies a la cabeza, la protección corporal y la montura. `item(ctx, slot)` devuelve una copia independiente del objeto o `none`.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.equipment.{MobEquipment, Slot}

pub fn keep_sword(ctx: RegionCtx, mob: Entity) ! AbiError {
    var gear = try MobEquipment.read(ctx, mob)
    let hand = try gear.item(ctx, Slot.MainHand) else return
    if hand.item_id() != "minecraft:iron_sword" { return }
    try gear.set_drop_chance(Slot.MainHand, 2.0f32)
    try gear.apply(ctx)
}
```

Una probabilidad base de `0` omite la tirada normal de equipo. Hasta `1` inclusive, la muerte debe atribuirse a un jugador y el objeto puede sufrir daños. Por encima de `1` no hace falta que mate un jugador y se conserva el daño original. Los encantamientos, la maldición de desaparición y las reglas de botín de la criatura también influyen en el resultado. Esta probabilidad también decide si una criatura suelta su objeto anterior al recoger uno mejor. Con `0` el objeto anterior se destruye.

Usa valores finitos y no negativos. `set_drop_chance(slot)` restablece el valor predeterminado de `0.085`. Prevalece la última edición de cada ranura. `apply(ctx)` pone en cola una sola operación de combinación con `world_write` que incluye solo las probabilidades editadas. Vuelve a leerlas en una llamada posterior para ver el resultado. Una instancia en vivo usa `MobEquipment.live(ctx, mob)` y `apply_live(ctx)` para aplicar el cambio de inmediato.

Ambas llamadas vuelven a leer los datos de la criatura. Si ha cambiado el objeto, la cantidad o los componentes de alguna ranura editada, se rechaza toda la edición con `STATUS_CONFLICT`. En una región el equipo aún puede cambiar entre esta comprobación y la ejecución de la operación en cola.

`EquipmentEdit.live(ctx, entity)` registra el mundo, el UUID, el tipo y el equipo guardado de una entidad viva que no sea un jugador. Este ejemplo equipa a un guardia con casco y espada en una sola operación.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.equipment.{EquipmentEdit, Slot}
import calcite.items.{new_item}

pub fn equip_guard(ctx: LiveCtx, guard: Entity) -> bool ! AbiError {
    var gear = try EquipmentEdit.live(ctx, guard)
    gear.set(Slot.Head, some(try new_item("minecraft:iron_helmet")))
    gear.set(Slot.MainHand, some(try new_item("minecraft:iron_sword")))
    return try gear.apply(ctx, true)
}
```

Usa `set` para editar cualquiera de las ocho ranuras. Pasa `none` para vaciarla. `replace_armor` recibe un `ArmorContents` y reemplaza las cuatro ranuras de los pies a la cabeza. `clear_armor()` vacía esas cuatro y `clear()` vacía las ocho.

`apply` (`live_equipment_apply`) comprueba que el mundo, el UUID y el tipo sigan coincidiendo. Solo compara los objetos guardados en las ranuras que has editado. Un conflicto o una pila incompatible produce un error. Los cambios se aplican todos juntos de inmediato o no se aplica ninguno. Devuelve `true` si algo cambió y `false` si todo ya coincidía.

`quiet` vale `false` de forma predeterminada. Pasar `true` silencia solo los sonidos de equipamiento que generaría esta edición. Las reglas habituales de los comandos determinan qué cabe en cada ranura. Puede que la criatura no use el objeto. Las probabilidades de que lo suelte no cambian.

## Soportes para armaduras {#armor-stands}

`ArmorStand.read(ctx, stand)` devuelve las seis rotaciones, incluidos los valores predeterminados distintos de cero de brazos y piernas, y los indicadores `small`, `arms`, `base_plate`, `visible` y `marker`. Usa un `RegionCtx` o un `ServerCtx` con `whole_world`. Los cambios requieren `world_write`.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.armor_stands.{StandEdit, StandLock, StandRotation}
import calcite.equipment.{Slot}

pub fn raise_arm(ctx: RegionCtx, stand: Entity) ! AbiError {
    var edit = StandEdit { arms: some(true), right_arm: some(StandRotation { x: -75.0 }) }
    try edit.set_lock(Slot.MainHand, StandLock.RemoveOrReplace, true)
    try edit.apply(ctx, stand)
}
```

Indica ángulos finitos en grados. Cada parte que modifiques recibe los tres ángulos. Los ejes omitidos toman el valor cero. Las demás partes y el equipo se conservan. Usa `edit.spawn(ctx, world, at)` para crear un soporte. Léelo o edítalo en una llamada posterior. Las vueltas completas se descartan, así que 405 se lee como 45.

`state.locked(slot, lock)` comprueba un bloqueo explícito en una ranura de mano o armadura. `Disabled` excluye la ranura al elegir dónde va un objeto. `Add` impide ocupar una ranura vacía y `RemoveOrReplace` protege una ocupada. Ocultar los brazos o usar el soporte como marcador también afecta a la interacción. Los comandos aún pueden cambiar el equipo. Los dispensadores solo comprueban `Disabled`, que no retiene un objeto en la mano principal: usa `RemoveOrReplace` para eso. Pasa `false` a `set_lock` para quitar un bloqueo. Agrupa los cambios de bloqueo en una sola edición porque se guardan en el mismo número. Una segunda edición en la misma llamada parte de los bloqueos anteriores y deshace los cambios de bloqueo de la primera.

## Tipos de entidad personalizados {#custom-entity-types}

Un tipo de entidad que un plugin [registra](registries.md) se genera con `entity_spawn`, y con `/summon` cuando es `summonable`. Su entidad tiene una posición, una rotación, etiquetas y lo demás que tiene toda entidad, con el tamaño del tipo, que puede ser 0 por 0. Se queda donde está salvo que el tipo tenga un [callback `physics`](registries.md#callbacks), que la mueve en cada tick. Al guardarse, conserva cada clave que el servidor no lee, como las del propio plugin.

Un cliente que conoce el tipo personalizado por su [remapeo](raw-packets.md#registry-remapping) recibe ese tipo. Los demás reciben el `template` de vanilla en `add_entity`, o no reciben la entidad si se omite. Sin `modded_clients`, `width`, `height` y `eye_height` deben coincidir con los de la plantilla o el registro devuelve `bad_argument`. Cada ranura de `data` dentro de la plantilla debe usar el mismo serializador en ese índice; las ranuras que la exceden no se envían a clientes de vanilla. Los guardados conservan el ID personalizado.

### Criaturas {#mobs}

Un tipo cuya definición tiene la clave `mob` es una criatura: una de las de vanilla, con tipo, estadísticas y botín propios. Camina, lucha, se reproduce, recibe efectos, lleva armadura y se guarda como la criatura en la que se basa.

```calx
import calcite.attrs.{entity, plugin}

@plugin(id: "brutes", name: "Brutes", version: "0.1.0")
pub struct Brutes {
    brute: Brute
}

@entity("brutes:brute")
pub struct Brute {
    pub mob: String = #"{base:'minecraft:zombie',attributes:{'minecraft:max_health':100.0d,'minecraft:scale':1.5d},experience:40,name:'Brute'}"#
}
```

`/summon brutes:brute` crea una, y `entity_spawn` también. `mob` es de la API 1.48. Un servidor anterior carga el plugin igualmente, pero ignora `mob` y crea una entidad normal. Si eso no le sirve a tu plugin, comprueba al cargar que `ctx.abi_version()` sea al menos `0x10030`, que es 1.48.

| Clave en `mob` | Qué es |
| --- | --- |
| `base` | La criatura en la que se basa: `minecraft:zombie`, `minecraft:skeleton`, `minecraft:spider`, `minecraft:cow`, `minecraft:pig` o, desde la API 1.51, `minecraft:sheep`, `minecraft:chicken`, `minecraft:wolf`, `minecraft:creeper`, `minecraft:enderman` o `minecraft:iron_golem`. Desde la API 1.55, también `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex`, `minecraft:squid`, `minecraft:glow_squid`, `minecraft:dolphin` y `minecraft:guardian`. |
| `attributes` | Valores base por atributo (por defecto, los de la base). Una criatura empieza con toda su salud. `minecraft:scale` le da otro tamaño, que los clientes de vanilla muestran. Se rechaza un atributo que no tenga la base ni dé una meta de `goals`, o un valor fuera de su rango. |
| `experience` | Lo que da cuando la mata un jugador, hasta 1.000.000 (por defecto, lo de la base). |
| `name` | Cómo se llama cuando un cliente no tiene traducción para el tipo. |
| `goals` | Lo que hace: `'base'` (por defecto), `'none'` o una [lista de metas](#goals-of-its-own). |
| `sounds` | Cómo suena: `ambient`, `hurt`, `death` y `step`, cada uno el ID de un sonido o `'none'` (por defecto, los de la base), y `ambient_interval`, cuántos ticks calla como mínimo tras un sonido ambiental. Un ID que no sea `minecraft:` lo oyen los jugadores cuyo paquete de recursos lo tenga. Desde la API 1.51. |
| `spawns` | Dónde [aparece por sí sola](#spawning-by-itself) (por defecto, en ningún sitio). Desde la API 1.53. |

Además de `mob`, un tipo así admite `callbacks` (solo `interact`), `category`, `summonable`, los mismos `width`, `height` y `eye_height` de la base, y [`template` y `data`](#what-its-shown-as). Registrarlo con otra clave, también dentro de `mob`, devuelve `bad_argument`.

- **Por qué se la toma:** por su base. Un gólem de hierro ataca a una basada en un zombi, y un aldeano al que esta mata puede convertirse en aldeano zombi. Está en todas las etiquetas de tipos de entidad en las que está su base, y un paquete de datos puede añadirla a más.
- **Los selectores y predicados** usan su propio tipo: `@e[type=zombie]` no encuentra una basada en un zombi.
- **Metas, rutas e IA:** [`goal_add`, `goal_remove`, `goal_move`](providers.md#mob-goals), [`path_malus_set`](providers.md#path-costs) y las reclamaciones de `"mob_ai"`, `"pathfinding"` y `"combat"` aceptan su ID, pero las de `"physics"` no. El tipo debe estar registrado antes, así que su parte va delante de las demás en tu plugin. Lo que se cambia en la base no la cambia a ella.
- **Cuando un jugador la usa,** hace lo que hace su base, salvo que su [callback `interact`](registries.md#callbacks) se encargue del uso. Un clic puede llamarlo para la mano principal y luego para la secundaria, así que comprueba `hand`.
- **El botín** sale de la tabla `<namespace>:entities/<path>` si la tiene el paquete de datos del plugin o del mundo; si no, de la de su base.
- **Sigue siendo lo que es.** El agua, la nieve en polvo y los rayos no la convierten en otra criatura, no llama refuerzos y no aparece montada en otra criatura. Solo se reproduce con las de su propio tipo.
- **Los límites de criaturas** la cuentan en su `category` (por defecto, la de la base). Solo aparece por sí sola donde lo dice [`spawns`](#spawning-by-itself).
- **Los clientes** ven su [`template`](#what-its-shown-as) (por defecto, la base), salvo que conozcan el tipo por su remapeo.

Las llamadas y reclamaciones que aceptan su ID y su callback `interact` llegaron con la API 1.49.

Los atributos se guardan con cada criatura, así que una definición cambiada solo afecta a las que se crean después.

### Metas propias {#goals-of-its-own}

`goals` puede enumerar metas de vanilla. La criatura tiene entonces esas y ninguna de su base:

```calx
@entity("brutes:bull")
pub struct Bull {
    pub mob: String = #"{base:'minecraft:cow',goals:[
        {goal:'FloatGoal',priority:0},
        {goal:'MeleeAttackGoal',priority:1,speed:1.5d},
        {goal:'WaterAvoidingRandomStrollGoal',priority:5},
        {goal:'HurtByTargetGoal',priority:1},
        {goal:'NearestAttackableTargetGoal',priority:2}
    ]}"#
}
```

Cada una lleva una `priority` de 0 a 1000, la más baja primero, y estas claves:

| Meta | Claves y valores por defecto |
| --- | --- |
| `FloatGoal`, `RandomLookAroundGoal` | Ninguna. Sin `FloatGoal` la criatura se hunde. |
| `WaterAvoidingRandomStrollGoal` | `speed` 1; `chance` 0.001, con qué frecuencia va a cualquier sitio en vez de a uno en tierra |
| `LookAtPlayerGoal` | `distance` 8; `chance` 0.02 |
| `PanicGoal` | `speed` 1.25 |
| `MeleeAttackGoal` | `speed` 1; `follow_unseen` false. Le da `minecraft:attack_damage`, 2 si la base no lo tiene. No sobre un creeper, cuyos golpes no hacen nada. |
| `AvoidEntityGoal` | `target` `minecraft:player`; `distance` 6; `speed` 1; `near_speed` 1.2, su velocidad a menos de 7 bloques |
| `TemptGoal` | `items`, una etiqueta de lo que siguen o comen las criaturas de vanilla, como `#minecraft:wolf_food` (por defecto, lo que come la base, si es un animal); `speed` 1.2. Le da `minecraft:tempt_range`, 10 si la base no lo tiene. |
| `BreedGoal` | `speed` 1. Solo sobre una vaca, un cerdo, una oveja, una gallina o un lobo. |
| `FollowParentGoal` | `speed` 1.1. Solo sobre una vaca, un cerdo, una oveja, una gallina o un lobo. |
| `HurtByTargetGoal` | `alert` false, si se suman otras de su clase |
| `NearestAttackableTargetGoal` | `target` `minecraft:player`; `interval` 10; `must_see` true |

`target` es `minecraft:player` o una de las criaturas de vanilla, y nunca incluye el propio tipo. Las velocidades multiplican su velocidad de movimiento, por 3 como máximo. Las metas funcionan sin llamar a tu plugin, y `goal_add`, `goal_remove` y `goal_move` actúan junto a ellas, con los nombres de aquí. `goals` llegó con la API 1.50.

Los límites: `distance` va de 1 a 64, `interval` de 0 a 1200 ticks y `chance` de 0 a 1, y un tipo lista 32 metas como máximo. Un tipo que se pasa de alguno no se registra: `bad_argument`.

Una criatura basada en un vex, un fantasma, un ghast, un calamar o un calamar brillante solo se mueve con las metas de su base, así que su `goals` es `'base'` o `'none'`. Una basada en un delfín o un guardián no puede listar `FloatGoal`, `WaterAvoidingRandomStrollGoal` ni `PanicGoal`, que son para criaturas que caminan.

### Cómo la ven los clientes {#what-its-shown-as}

Un cliente que no conoce el tipo ve su `template`: la base u otra criatura de vanilla que indiques.

```calx
@entity("brutes:lurker")
pub struct Lurker {
    pub mob: String = #"{base:'minecraft:guardian'}"#
    pub template: String = "minecraft:zombie"
}
```

Para el servidor sigue siendo su base y tiene el tamaño de la base, así que elige una de tamaño parecido. El cliente ve su nombre, salud, efectos, fuego, equipamiento y muerte, y si es una cría cuando ambas pueden serlo. No ve lo que solo tiene la base, como el collar de un lobo o el rayo de un guardián. El dragón del End no puede ser el `template`, ni tampoco nada que no sea una criatura.

`data` le da valores propios, que solo se envían a los clientes que conocen el tipo. Se escriben como en el [ejemplo de un tipo simple](registries.md#callbacks), pero su `index` continúa después del último de la base:

| Base | Primer `index` |
| --- | --- |
| `minecraft:skeleton`, `minecraft:spider`, `minecraft:iron_golem`, `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex` | 17 |
| `minecraft:squid`, `minecraft:guardian` | 18 |
| `minecraft:sheep`, `minecraft:creeper`, `minecraft:enderman`, `minecraft:glow_squid` | 19 |
| `minecraft:zombie`, `minecraft:cow`, `minecraft:chicken`, `minecraft:dolphin` | 20 |
| `minecraft:pig` | 21 |
| `minecraft:wolf` | 25 |

La criatura los guarda por nombre en `calcite:data`, dentro de su NBT. `entity_nbt_merge` con `{"calcite:data":{"brutes:mood":2}}` cambia uno. Si un valor falta o no encaja con su códec, cuenta el valor por defecto. Se rechazan los códecs que necesitan los registros del servidor, como `item` y `text`.

`data` y un `template` distinto de la base llegaron con la API 1.55.

### Aparición natural {#spawning-by-itself}

`spawns` enumera los biomas donde la criatura aparece por sí sola, como las de vanilla:

```calx
@entity("brutes:boar")
pub struct Boar {
    pub mob: String = #"{base:'minecraft:pig',spawns:[
        {biomes:'#minecraft:is_forest',weight:10,min:2,max:4},
        {biomes:['minecraft:plains','minecraft:meadow'],weight:3}
    ]}"#
}
```

| Clave | Qué es |
| --- | --- |
| `biomes` | Un bioma, una etiqueta de biomas con `#` delante o una lista de ellos. Lo que no exista en el mundo se omite. |
| `weight` | Con qué frecuencia se elige entre las criaturas de su `category` en ese lugar, de 1 a 10 000. El cerdo de vanilla tiene 10 en las llanuras. |
| `min`, `max` | Cuántas aparecen en un grupo, de 1 a 64 (por defecto 1, y para `max` lo mismo que `min`). Fuera de los chunks nuevos, un grupo no pasa del máximo de la base, 4 en la mayoría. |

- **La luz, el suelo y el espacio** son los de su base: una hecha sobre un zombi necesita oscuridad, y una hecha sobre una vaca, hierba y luz. Su `scale` no se tiene en cuenta.
- **Su `category`** decide cada cuánto se intenta. Un `monster` puede aparecer en cualquier tick, mientras que un `creature` aparece en los chunks nuevos y después cada 400 ticks. Nada de `misc`, la del gólem de hierro, aparece por sí solo, así que un tipo hecho sobre él necesita otra `category`. Si no es la de su base, también decide si se queda: un `creature` permanece y cualquier otra desaparece cuando no hay ningún jugador cerca.
- **Las estructuras** con criaturas propias, como una fortaleza del Nether, solo reciben esas.

Un tipo enumera 32 entradas como máximo. Si un valor está fuera de su rango o el tipo no es `summonable`, no se registra: `bad_argument`. `spawns` llegó con la API 1.53.

### Huevos generadores y generadores {#spawn-eggs-and-spawners}

Los huevos generadores, los generadores y los generadores de desafíos aceptan el ID de los tipos `summonable` de tu plugin igual que el de uno de vanilla, desde Calcite 1.2. Uno que no es `summonable` no aparece.

```
/give @s pig_spawn_egg[entity_data={id:"brutes:brute"}]
/setblock ~ ~ ~ spawner{SpawnData:{entity:{id:"brutes:brute"}}}
```

- **Una criatura** aparece donde lo haría su base: una hecha sobre un zombi necesita oscuridad en un generador, y su huevo no hace nada en pacífico. Cualquier otro tipo solo necesita espacio para su tamaño.
- **`MaxNearbyEntities`** cuenta las entidades de su propio tipo, no las de su base.
- **El botón central del ratón** da en creativo el huevo de la base con el ID de la propia criatura.
- **Los clientes vanilla** reciben la base o el `template`, o `minecraft:marker` si no hay ninguno. El huevo lleva entonces el ID del tipo en `custom_data`, como `"calcite:entity"`, que es del servidor: no lo pongas tú.
- **Sin tu plugin,** un generador conserva el tipo y espera, mientras que un huevo lo pierde y queda como uno normal.

### Mientras el plugin no está cargado {#while-the-plugin-isnt-loaded}

Si tu plugin no está cargado, por el motivo que sea, las entidades guardadas de sus tipos siguen en la partida guardada del mundo. No están en el mundo: los jugadores no las ven, los selectores no las encuentran y los límites de criaturas no las cuentan. Vuelven cuando vuelve el plugin, con todo lo que tenían.

- **Pasajeros:** lo que monta una de esas entidades vuelve montado en ella. Si la propia entidad iba montada en otra cosa, vuelve a su lado.
- **Tipos cambiados:** cada entidad pasa a ser lo que tu plugin registre entonces con su ID. Una criatura conserva su salud y sus atributos guardados, y una entidad simple conserva todas sus claves. Las entidades de un ID que ya no registras siguen guardadas.

Referencia (en inglés): [entidad](../../../../../docs/plugins/api/entity.md).
