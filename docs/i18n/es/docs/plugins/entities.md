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

## Llamadas {#calls}

Todas las llamadas que reciben una entidad también pueden fallar con `stale_handle` para una que ya no existe y con `bad_handle` para un handle que no es de una entidad. Las llamadas que cambian algo requieren `world_write`, y una entidad que genera una llamada se puede cambiar más adelante en esa misma llamada.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `entity_snapshot(entity)` | Lee la entidad, como se indica arriba. | `stale_handle`, `out_of_region`. |
| `entity_weapon(entity)` | Lee el origen actual y la pila opcional. | `out_of_region`, `bad_argument` para otros tipos, `unsupported` o `wrong_phase` si la llamada carece de acceso a la vista, `budget_exceeded` por encima de 1 MiB. Si otro hilo se encarga de la entidad, la llamada devuelve `conflict`. |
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

## Para todo el servidor {#for-the-whole-server}

Un plugin con [`whole_world`](calling-the-host.md#the-whole-world) puede pedir más en sus llamadas de servidor: más sobre lo que es una entidad y casi todo lo que el juego le hace a una. Estas llamadas aceptan una entidad de cualquier mundo, también un jugador, y leen el servidor tal como está en ese momento. En cualquier otro sitio devuelven `wrong_phase`.

| Llamada | Qué hace | Errores |
| --- | --- | --- |
| `entity_body(entity)` | Lo que la entidad es y sus datos guardados no dicen, como un compuesto NBT que se describe abajo. | `stale_handle`. |
| `entity_attribute(entity, attribute)` | Un atributo como compuesto NBT: `base`, `value`, con todos los modificadores, y `modifiers`, cada uno con su `id`, `amount` y `operation`. | `not_found` para uno que la entidad no tiene. |
| `world_entities(world)` | Un `EntitySnapshot` de cada entidad cargada en el mundo: los jugadores en orden de entrada y después las demás por ID de entidad. | `stale_handle` para un mundo que no está cargado. |
| `entity_act(entity, act, with)` | Hace a la entidad una de las [acciones](#acts) de abajo. | `bad_argument` para una acción que no existe. `denied` para una entidad que protege `set_guards`. |
| `world_act(world, act, with)` | Hace una que trata de un mundo. | `bad_argument`. |

`entity_act` y `world_act` necesitan `world_write`. Este comando quita dos corazones a un jugador lleve lo que lleve, y quien lo ejecuta es el atacante:

```calx
import calcite.{Player, ServerCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text, from_bytes, to_bytes}
import std.nbt.{Tag}

@plugin(id: "strike", name: "Strike", version: "0.1.0", api: "1.900")
pub struct StrikePlugin {
    strike: Strike
}

@command("strike")
pub fn strike(ctx: ServerCtx, src: Source, target: Player) -> Text ! Text {
    let me = src.player() else fail Text.plain("Only players can strike.")
    var with = LinkedMap<String, Tag>()
    with.insert(String("type"), Tag.String(String("minecraft:player_attack")))
    with.insert(String("amount"), Tag.Float(4.0f32))
    with.insert(String("final"), Tag.Float(4.0f32))
    with.insert(String("by"), Tag.Long(i64.wrap((try ctx.player_entity(me)).raw)))
    let answer = try ctx.entity_act(try ctx.player_entity(target), String("hurt"), to_bytes(Tag.Compound(with)))
    let name = try ctx.player_name(target)
    if let Tag.Compound(said) = try from_bytes(answer) {
        if let Tag.Byte(1) = said["dead"] { return Text.plain("{name} is dead.") }
    }
    return Text.plain("{name} was struck.")
}
```

### Qué es una entidad {#what-an-entity-is}

`entity_body` tiene estas claves y omite las que no tratan de la entidad:

| Clave | Contiene |
| --- | --- |
| `number` | El ID que tiene en los paquetes. |
| `box` | Su caja de colisión: `x`, `y` y `z` de la esquina más baja y después los de la más alta. |
| `eyes` | A qué altura sobre los pies tiene los ojos. |
| `pose` | Su postura, como `standing`. |
| `ticks` | Cuánto ha vivido, en ticks. |
| `vehicle`, `passengers` | En qué va montada y qué va montado en ella, por UUID. |
| `target` | A quién persigue un mob, por UUID. |
| `killer` | El jugador que la hirió por última vez y al que se le atribuiría su muerte, por UUID. |
| `camera` | Desde qué mira un espectador, por UUID. |
| `item`, `hand`, `using`, `used` | El objeto que está usando, la mano, 0 principal y 1 secundaria, los ticks que quedan y, para un jugador, los que han pasado. |
| `last_damage`, `no_damage_ticks` | Cuánto daño recibió la última vez y durante cuántos ticks un golpe que no sea más fuerte no hace nada. |
| `attack_ticks` | Los ticks desde el último golpe de un jugador. El siguiente es más débil si son pocos. |
| `arrows`, `stingers` | Cuántas flechas o aguijones tiene clavados. |
| `flags` | Una lista de lo que se cumple de `water`, `lava`, `rain`, `snow`, `bubbles`, `climbing`, `gliding`, `swimming`, `sneaking`, `sprinting`, `jumping`, `blocking`, `glowing` e `invisible`. |

### Acciones {#acts}

Una acción es una palabra y un compuesto NBT con lo que necesita, cuyas claves se pueden omitir donde no se diga otra cosa. En él, una entidad es su handle como long, `at` y `to` son listas de tres double, `pos` es un array de tres int y un texto es el NBT de un componente.

Una acción se hace en el momento, después de lo que la llamada ya había puesto en cola para entidades, así que lo siguiente que lea la llamada incluye el resultado. Se queda hecha aunque la llamada falle después, y los plugins no reciben eventos de ella, salvo que lo que generó dispara `"entity_coming"` cuando la llamada ha terminado. Si otro plugin maneja `"entity_damage"`, `hurt` también espera a ese momento, para que pueda impedirlo. Lo mismo hace `break_block` si otro plugin maneja `"block_break"`. Con `after` en el compuesto se hace cuando la llamada ha terminado, y entonces los plugins sí los reciben.

En el manejador de un evento, el servidor está en mitad de un paso, así que ahí una acción se hace al terminar el paso y la respuesta es `{later:1b}`. `"server_started"`, `"server_stopping"`, `"restart_handoff"` y `"player_join"` son distintos: ahí las acciones se hacen en el momento. También `break_block` en un `"block_break"` que aún se puede cancelar, si ningún otro plugin escucha las roturas: ese bloque se rompe primero. Las acciones de un plugin nativo siempre esperan a que termine su llamada.

Estas son para cualquier entidad:

| Acción | Qué hace | Qué acepta |
| --- | --- | --- |
| `set` | Cambia sus datos guardados. | `patch`, un compuesto que se combina con ellos, y `remove`, una lista de claves que se quitan antes, así que una clave que está en ambos se reemplaza. Para un jugador, solo lo que el juego guarda aparte de objetos, lugares y habilidades, como `Health`, `Fire`, `Air`, `Tags` y `data`. Con `lasts` a 1, lo que `set` cambió de un jugador se conserva cuando reaparece, igual que su velocidad al andar y al volar y su espera de portal. |
| `attribute` | Cambia un atributo. | `attribute` y uno de `base`, un double, `reset`, `add`, el ID de un modificador con su `amount` y `operation`, o `remove`, el ID de un modificador. Un modificador añadido con `keep` 0 no se guarda. `register` da a la entidad uno que su tipo no tiene, con el valor por defecto del propio atributo. Uno que ya tiene empieza de nuevo. Con `resend_health` 1 el cliente de un jugador recibe de nuevo en ese tick su salud, comida y experiencia, una vez, aunque nada haya cambiado. |
| `hurt` | Causa daño. Responde `hurt` y `dead`. | `amount`, `type`, un tipo de daño, `by`, el atacante, `direct`, lo que golpeó, como una flecha, y `at`, de dónde vino. `final` es lo que se quita al final, lo proteja lo que lo proteja. Con `told`, los manejadores de `"entity_damage"` del propio plugin no se ejecutan. |
| `kill` | La mata. Con `quiet` no sufre daño antes, así que los plugins se enteran de su muerte y de ningún daño. | `type`, y `quiet`, 0 o 1. |
| `heal` | Le devuelve salud. Antes se pregunta a los demás plugins con `"entity_heal"`, que pueden cambiarlo o impedirlo. | `amount`, la salud máxima que puede tener, `most`, la que tiene, `health`, si no es criatura ni jugador, y un `reason`, que si falta es `plugin`. |
| `teleport` | Mueve algo que no es un jugador. Antes se pregunta a los demás plugins con `"entity_moved"`, que pueden enviarlo a otro sitio o impedirlo. `entity_teleport` lo mueve sin preguntar. | `to` con tres números, `world`, `yaw` y `pitch`. |
| `effect`, `remove_effect` | Da un efecto o quita uno. Responde `changed`. | `id`, `duration` en ticks, `amplifier` y `flags`, como en `entity_add_effect`. `remove_effect` sin `id` los quita todos. Con `told`, antes se pregunta a los demás plugins, que pueden impedirlo: `"player_effect_give"` para un jugador y `"effect_apply"` para una criatura. |
| `air` | Fija cuánto aire tiene. Antes se pregunta a los demás plugins con `"entity_air"`, que pueden cambiarlo o impedirlo. | `air`, en ticks. |
| `ride` | La monta en algo o la baja. Devuelve `conflict` donde no puede. | `on`, o nada para bajar. Con `told` se pregunta antes a los demás plugins con `"entity_mount"`, también por aquello en lo que monta justo después, `next`. `leaves` lo acompaña cuando un jugador se baja. Si `leaves` es el handle de lo que monta y la misma llamada lo elimina, solo desaparece cuando los demás ya se han enterado. Con `quiet` ningún plugin se entera. Con `free` solo monta quien no va montado en nada. `goes` es para un jugador al que se teletransporta justo después de bajarse. |
| `state` | Cambia lo que está haciendo. | `sneaking`, `sprinting`, `gliding`, `swimming`, `jumping`, `glowing`, `invisible` y `visual_only` de un rayo, 0 o 1, `no_physics` para atravesar bloques, un jugador hasta su siguiente tick, `no_damage_ticks`, `last_damage`, `attack_ticks`, `arrows` y `stingers`, `velocity`, su movimiento como lista de tres números, al que un golpe suma su empujón si se cambia en el evento del golpe, y las palabras de [Estados](#states). |
| `swing` | Mueve una mano. | `hand`, y `kind` y `duration` como en `entity_swing`. |
| `raid` | Marca a un asaltante para una incursión o para ninguna. No se une a ninguna oleada, así que la barra de la incursión y su lista de asaltantes no cambian. Un asaltante que está en una oleada la deja primero. Devuelve `conflict` si ahora no puede dejarla. | `raid`, el número de la incursión. Sin él, el asaltante queda sin incursión. |
| `sight_range` | Hace que se vea desde esa distancia, hasta donde llega la vista del jugador, hasta que se descargue su chunk. Sin `blocks`, vuelve a la distancia de su tipo. | `blocks`. |
| `event`, `animate`, `hurt_look` | Muestra a quienes la ven un evento de entidad, una animación o la sacudida roja del daño. | `event`, `action` o `yaw`. |
| `by_default` | Si la ven los jugadores a los que ningún plugin se la ha mostrado ni ocultado, lo que se guarda con ella. Da `changed`, los UUID de los jugadores que han pasado a verla o a no verla, en el orden en que entraron. | `on`, 0 o 1. |
| `target`, `attack` | Hace que un mob vaya a por algo o lo golpee una vez. Con `attack` también golpea un jugador, según las reglas de un clic suyo, pero desde cualquier distancia. | `to`. Sin él, con `target` el mob suelta su objetivo. |
| `shoot` | Hace que un mob que dispara o lanza lo haga contra alguien en su próximo turno. | `entity`, y `power`, cuánto se tensa el arco, 1 si se omite. |
| `blink` | Hace que un enderman se teletransporte. Devuelve `moved`. | `entity`, para quedar cerca de alguien, o nada para cualquier lugar a menos de 32 bloques. |
| `burst` | Hace que una poción lanzada salpique o que una carga de viento estalle donde está, y después desaparece. | |
| `arrows` | Fija cuántas flechas tiene clavadas una criatura o un jugador. Con `told`, antes se pregunta a los demás plugins con `"entity_act"`. Sin él, ningún plugin se entera. | `count` y `told`, 0 o 1. |
| `hit` | Hace que una flecha, algo lanzado, una bola de fuego o un anzuelo golpee a una entidad, como si hubiera volado contra ella. | `entity`, y `at`, dónde la golpea, tres números, donde está el proyectil si se omite. |
| `pull` | Tira de lo que ha enganchado un anzuelo hacia quien lo lanzó. Se rechaza si no ha enganchado nada. | |
| `retrieve` | Hace que quien lanzó un anzuelo lo recoja. Responde `wear`, cuánto gastaría eso la caña, que no se gasta por ello. | `hand`, la mano con la caña, 0 principal y 1 secundaria, 0 si se omite. |
| `explode` | Hace que una vagoneta con dinamita explote al instante. | `power`, la fuerza de la explosión, 4 si se omite. O `speed`, en bloques por tick, para la explosión que hace la propia vagoneta al chocar a esa velocidad. |
| `sleep`, `wake` | Hace que un aldeano se acueste en una cama o se levante. Devuelve `slept` o `woken`. | `pos`, el bloque de la cama. |
| `drink` | Hace que una bruja beba una poción. | `item`. |
| `swallow`, `ignite_cube` | Hace que un cubo de azufre trague un objeto, o enciende el bloque que lleva. Devuelve `did`. | `item`, o `soon`, 1 para una mecha corta. |
| `disturb` | Hace que un warden que no está enfadado con nadie vaya a mirar un bloque. | `pos`. |
| `rouse` | Hace que un creaking cobre vida contra un jugador, o que vuelva a quedarse quieto. | `entity`, o nada. |
| `school` | Hace que un bacalao, un salmón o un pez tropical nade tras otro, o que deje de hacerlo. | `entity`, o nada. |
| `walk` | Hace que un mob camine a algún sitio. | `to` y `speed`. Sin `to` se para. Responde `goes`, si hay un camino. |
| `look` | Hace que un mob mire a algún sitio. | `at`, y `turn` y `tilt`, cuántos grados gira por tick y cuánto inclina la cabeza como mucho. |
| `use` | Hace que use lo que tiene en la mano. | `do`, que es `start`, `stop` o `finish`, `hand`, y `ticks`, cuánto le queda. |
| `wear` | Desgasta lo que lleva, como al usarlo. | `amount` y `slot`: 0 mano principal, 1 mano secundaria, 2 a 5 de los pies a la cabeza, 6 cuerpo, 7 silla de montar. |
| `pickup` | Muestra cómo recoge un objeto, que se queda donde está. | `entity`, el objeto, y `amount`. |
| `shear` | Esquila a un mob, que suelta lo que soltaría. | |
| `zombify` | Convierte a un aldeano en aldeano zombi. Responde su `uuid`. | |
| `trades` | Cambia lo que vende un aldeano. Responde `added`, cuántos intercambios recibió. | `do`, que es `restock`, `demand` para solo calcular de nuevo los precios, `add` o `levels`, y `amount`, cuántos intercambios de su nivel o cuántos niveles sube. `make` hace que un aldeano o un vendedor ambulante al que nadie ha preguntado aún cree ya lo que vende, y `added` es cuántos intercambios son. |
| `memory` | Hace que el cerebro de un mob que lo tenga recuerde algo, o lo olvide. | `name`, como `minecraft:home`, `value` como lo guardan los datos, o nada para olvidar, y `ticks`, cuánto lo recuerda, para siempre si se omite. |
| `combat` | Cambia los golpes que un jugador o un mob guarda del combate en el que está, de los que sale su mensaje de muerte. | `reset`, 1 para olvidarlos todos, `entries`, los que guardará en su lugar, y `add`, uno más, cada uno como los tiene `get_combat`. |
| `goals_out` | Quita objetivos a un mob mientras esté cargado: los de un `name`, los que usan uno de los `controls`, o todos. | `name`, como en `get_goals`, y `controls`: 1 moverse, 2 mirar, 4 saltar y 8 su presa, sumados. Con `priority`, solo los de esa prioridad. |
| `goal` | Guarda un sitio entre los objetivos de un mob para uno que ejecuta el propio plugin. Mientras quiere ejecutarse (`wants`) y tiene sus controles, ningún objetivo con un número de `priority` mayor los obtiene. | `id`, un número que elige el plugin, `priority`, `controls` y `wants`. `gone` deja el sitio. `firm` impide que otros le quiten los controles mientras se ejecuta. Con un `name` es uno de los de Minecraft, como `PanicGoal`, que ejecuta el servidor, hecho con `speed`, `interval`, `chance`, `distance`, `up`, `within`, `start`, `stop`, `area`, `radius`, `of` y sí o no en `level`, `checks_idle`, `follows_unseen`, `alerts` y `must_see`. `of` es la lista de los tipos que busca, `mobs` para todos. |
| `move` | Mueve un mob al instante, hasta donde le dejen los bloques. | `by`, tres doubles. |
| `travel` | Mueve un mob como se mueve en su tick, por agua y aire y subiendo escalones, con su `speed`. | `by`, tres doubles: hacia un lado, hacia arriba y hacia delante. |
| `jump` | Hace saltar del suelo a un mob como lo hace su especie, esté donde esté. | |
| `run` | Ejecuta ahora una parte del turno de un mob, para un plugin que mantiene su IA apagada con `NoAI` y lo mueve por su cuenta, con `travel` después. | `part`: `navigation`, `moves`, `look`, `jump` o `body`. Con `as`, `moves` funciona como `walking`, `flying` (`tilt` y `hovers`) o `swimming` (`tilt`, `turn`, `in_water`, `out_of_water` y `held_up`), y `look` como `walking` o `swimming` (`turn`), en vez de como lo hace su tipo. |
| `gets_about` | Hace que un mob busque su camino de otra forma que su tipo, hasta que se vuelva a cargar. Abandona el camino que seguía. | `way`: `ground`, `flying`, `swimming`, `amphibious` o `climbing`. `costs`, lo que cuestan los tipos de camino mientras busca uno, como `{walkable: 0.0f}`. `way` también puede ser `own`, otra vez el de su tipo. |
| `path_costs` | Cambia lo que le cuestan a un mob los tipos de camino, hasta que se vuelva a cargar. | `costs`, un compound de tipos de camino, como `water_border`, y floats. Por debajo de 0 los evita. |

Estas son para jugadores:

| Acción | Qué hace | Qué acepta |
| --- | --- | --- |
| `kick` | Desconecta al jugador. | `reason`. |
| `say` | Dice algo en el chat en su nombre, así que los plugins se enteran, con `by_plugin`. Los clientes lo reciben como un mensaje sin remitente, y nunca cuenta como spam. Con `told` no se pregunta a los manejadores de `"player_chat"` del propio plugin y, si ningún otro plugin escucha, se dice antes de que siga la llamada. | `text`, hasta 16.384 caracteres, `told`, 0 o 1, y con él `shown` y `excluded_recipients` como los tiene el evento. |
| `unknown_command` | Le avisa de que el comando que se le hizo escribir no existe o está incompleto. Con `told` no se pregunta a los manejadores de `"unknown_command"` del propio plugin y antes se pregunta a los demás. | `line`, sin la `/`, `told`, 0 o 1, y `message`, un componente de texto, como lo da `command_check` en `unknown`. Sin él no se dice nada. |
| `respawn` | Hace reaparecer a un jugador muerto cuando termina la llamada. Para que ocurra durante la llamada, usa primero `ask`: busca el lugar y responde `world`, `at`, `yaw`, `pitch`, `kind` y `missing` como los tiene `player_respawn`, o `later` si tiene que esperar a que termine la llamada. Después, `go` lo hace aparecer allí. Así no se pregunta a tu propio controlador de `player_respawn`, solo a los de otros plugins. | `ask` o `go`. Con `go` también `world`, `at`, `yaw` y `pitch`, para que aparezca en otro lugar. |
| `respawn_point` | Fija dónde reaparece, o lo olvida. Con `told`, antes se pregunta a los demás plugins con `"player_spawn_set"`. | `pos`, `dimension`, `yaw`, `pitch`, `forced` y `told`. |
| `sleep`, `wake` | Lo acuesta o lo levanta. `sleep` responde `slept`. | `pos`, y `forced` para dormir a cualquier hora. |
| `sleep_ignored` | Deja que la noche pase sin contar con el jugador. | `on`. |
| `open_sign` | Abre el editor de un cartel de su mundo, cuando termina la llamada. | `pos`, y `front`, 0 para la parte de atrás. |
| `camera` | Hace que un espectador mire desde algo. | `to`, o nada para sus propios ojos. |
| `stat` | Fija una estadística. | `kind`, `value` y `count`. |
| `cooldown` | Fija cuánto tiempo no se puede usar un objeto. | `group` y `ticks`. |
| `mend` | Repara con experiencia lo que lleva puesto. Responde cuánta queda, `left`. | `amount`. |
| `active` | Cuenta como algo que hizo, para `player-idle-timeout`. | |
| `break_block` | Rompe un bloque con lo que tiene en la mano, como si lo hubiera minado. Responde `broke`. Con `told` no se pregunta a los manejadores de `"block_break"` del propio plugin y, si otros plugins escuchan, el bloque se rompe al terminar la llamada, sin respuesta. Con `holds`, lo que cae se retiene durante la llamada: la respuesta trae su número, `held`, y los objetos, `drops`, hasta `drop_held` o el final de la llamada. Si el bloque se rompe después de la llamada, se pregunta entonces a los manejadores del plugin por lo que cae, con `told` en el evento. Con `wears`, 0 o 1, también se retiene el desgaste de la herramienta: la respuesta lo trae como `wear`, antes de los encantamientos, hasta `wear_held`. | `pos`, `told`, 0 o 1, `holds`, 0 o 1, y `freed`, 1 para romperlo lleve lo que lleve en la mano, si `get_break` dice que está `refused`. `drops` y `xp` son lo que hicieron de la rotura los manejadores del propio plugin, y vienen en lugar de lo del bloque. |
| `drop_held` | Deja caer lo que retuvo `break_block`. Lo que siga retenido al terminar la llamada cae tal como era, también su experiencia. | `held`, el número, y si deben ser otros, `drops` y `drop_data` como los tiene `"block_break"`. |
| `wear_held` | Desgasta la herramienta por un bloque que `break_block` rompió con `wears`, una vez consultados los manejadores del propio plugin. A los demás plugins que escuchan el desgaste se les pregunta al terminar la llamada, y entonces se desgasta. Lo que siga retenido al final llega después. | `held`, el número, y `amount`, lo que queda del desgaste, 0 si nada. |
| `view_distance` | Fija a cuántos chunks de distancia se le envían, hasta lo que envía el servidor. | `chunks`, o 0 para tantos como tenga el servidor. |
| `simulation_distance` | Fija a cuántos chunks a su alrededor avanza el mundo, sea cual sea la distancia del servidor. | `chunks`, de 2 a 32, o 0 para tantos como tenga el servidor. |
| `save` | Guarda al jugador ahora. | |
| `commands` | Le envía otra vez sus comandos. | |
| `show_slots` | Dice enseguida a su cliente qué hay en ranuras de su inventario, como hace Paper cuando un plugin las cambia. Lo que de verdad cambió se envía otra vez tras la llamada. No hace nada para un plugin que no sigue a Paper. | `slots`, un array de int: de 0 a 40, 41 para el cuerpo, 42 para la silla de montar y -1 para el cursor. Con `open`, lo dice el menú que tiene abierto y no se envía nada otra vez. |
| `hide` | Le oculta un jugador o una entidad, o se lo muestra. Dura hasta que se va el plugin, o hasta que quien está oculto sale o se descarga. Con un nombre en `by` cuenta como de un plugin con ese nombre, y sigue así cuando se va tu plugin. Da `changed`, si eso cambió lo que ve. | `uuid`, `on` y quizá `by`. |
| `list` | Deja a un jugador fuera de su lista de jugadores, o lo pone en ella. | `uuid` y `on`. |
| `tab_name`, `tab_order` | Fija su nombre en la lista de jugadores, o su lugar. | `name` u `order`. |
| `display_name` | Fija el nombre con el que lo muestran el chat y otros plugins hasta que se vaya, o sin `name` vuelve a ser el suyo. | `name`, y `end`, los códigos `§` con los que acaba un texto. |
| `tab_text` | Fija el texto de encima y de debajo de su lista de jugadores hasta que se vaya, uno para todos los plugins. Si falta uno de los dos, ese se quita, o se queda con `keep` en 1, y un compound vacío lo quita. Con `again` solo se envía otra vez, si se ha fijado justo esas veces. Devuelve `count`, cuántas veces se ha fijado. | `header` y `footer`, `keep` y `again`. |
| `transfer` | Lo envía a otro servidor. | `host` y `port`. |
| `store_cookie` | Deja bytes en su cliente. | `key` y `value`, hasta 5120 bytes. |
| `completions` | Cambia lo que el chat le completa. | `action`, 0 añadir, 1 quitar y 2 fijar, y `words`. |
| `add_pack`, `remove_pack` | Ofrece un paquete de recursos o quita uno. | `id`, `url`, `hash`, `required` y `prompt`. Sin `id` se quitan todos. |

Estas son para los jugadores que un plugin ha creado con `player_add`, que [no tienen cliente](players.md#players-without-a-client). `bad_argument` para cualquier otro jugador. Todas salvo `leave` se hacen al terminar la llamada, en orden con lo demás que esta les pide, así que los plugins reciben los eventos de lo que resulta.

| Acción | Hace | Recibe |
| --- | --- | --- |
| `tick` | Un tick del jugador, lo que la conexión de un cliente da a los demás: se mueve, respira, come y recibe daño. Espera mientras el chunk donde está no esté cargado. | Las teclas que mantiene pulsadas: `forward` y `sideways`, floats de -1 a 1, con la izquierda por encima de 0, y `jump`, 0 o 1. |
| `place` | El jugador está en otro lugar de su mundo, o mira hacia otro lado, y sigue moviéndose como antes. Sin evento. | `at`, tres doubles, `yaw` y `pitch`. Lo que se omite se queda como está. |
| `options` | Lo que un cliente diría de sí mismo. Los chunks que mantiene cargados dependen de `view_distance`, 2 hasta que lo cambies, y de la del servidor. Un cambio dispara `"client_options"`. | `locale`, `view_distance`, `chat_visibility`: `full`, `system` o `hidden`, `chat_colors`, `skin_parts`, un bit para cada una, `main_hand`: `left` o `right`, `text_filtering`, `server_listing` y `particles`: `all`, `decreased` o `minimal`. Lo que se omite se queda como está. |
| `click` | Un clic o una tecla, como si viniera de su cliente: las mismas reglas y los mismos eventos. Un cliente prueba ambas manos con lo que tiene delante, y luego sin objetivo, hasta que una hace algo. Pídelas todas en ese orden, y las que van después de la primera que hace algo se omiten. | `do`: `use_block`, `use_item`, `use_entity`, `attack`, `punch` para el gesto que lo acompaña, `dig` para empezar con un bloque, `stop_digging`, `dug` cuando lo ha roto, `release` para soltar el objeto que usa, como un arco, `stop_using`, `swap_hands`, `drop`, `drop_all`, `stab`, o `loaded`, ya que sin él nada más cuenta en sus tres primeros segundos. `pos` y `face` para un bloque, `cursor`, el punto en que hace clic, desde la esquina del bloque o los pies de la entidad, `entity`, y `hand`, 1 para la otra mano. |
| `leave` | El jugador se va y se guarda. No se dice nada en el chat, aunque `"player_quit"` tiene el mensaje. La llamada ya no lo encuentra, y el evento llega en el siguiente tick. | |

Y estas solo cambian lo que muestra el cliente de un jugador, hasta que el servidor vuelva a enviar lo real:

| Acción | Qué muestra | Qué acepta |
| --- | --- | --- |
| `show_block`, `show_blocks` | Otros bloques. | `pos` y `state`, o `blocks`, un array de int con `x`, `y`, `z` y estado de cada uno. |
| `show_tile` | Otros datos en una entidad de bloque. | `pos`, `type` y `data`. |
| `show_sign` | El editor de un cartel que no tiene por qué existir. Lo que escribe vuelve como `"sign_written"`. | `pos`, y `front`, 0 para la parte de atrás. |
| `show_crack` | Un bloque que se rompe. | `pos`, `id`, un número para cada bloque mostrado, y `stage`, de 0 a 9. |
| `show_level_event` | Un evento de nivel. | `pos`, `event` y `data`, o `record`, el objeto del disco cuya canción toma un evento. |
| `show_map` | Lo que hay en un mapa. | `map`, `scale`, `locked`, `icons`, cada uno con `type`, `x`, `y`, `rotation` y quizá `name`, y `x`, `y`, `width`, `height` y `colors`, la parte de la imagen que cambia. |
| `show_experience` | Otra barra de experiencia. | `progress`, `level` y `total`. |
| `show_health` | Otros corazones y otra comida, o los suyos de nuevo. | `health`, `food` y `saturation`. |
| `health_scale` | La salud completa como tantos puntos, dos por corazón, hasta que se va. | `scale` y `on`. |
| `compass` | Otro lugar al que apuntan las brújulas. | `pos`, `dimension` y `yaw`. |
| `show_effect` | Un efecto, o ninguno con `gone`. | `entity`, `id`, `amplifier`, `duration` y `flags`. |
| `show_event`, `show_hurt` | Un evento de entidad o la sacudida del daño. | `entity`, y `event` o `yaw`. |
| `show_sound` | Un sonido que acompaña a una entidad. | `entity`, `sound`, su ID, y si quieres `category`, numerada como en `player_sound`, `volume`, `pitch` y `seed`. Con `at`, tres números, se queda en ese lugar. |
| `show_equipment` | Lo que una entidad sostiene y lleva puesto. | `entity` y `slots`, un compuesto de objetos. |
| `stop_sound` | Detiene sonidos. | `sound` y `category`. |
| `game_event` | Un evento de juego, como la lluvia. | `event` y `param`. |

`world_act` tiene dos que hacen algo: `explode`, con `at`, `power`, hasta 128, `fire`, `breaks`, 0 para no tocar los bloques, y `source`. Sin `source`, todos los bloques que rompe sueltan algo. Con uno, deciden las reglas del juego de la TNT o de las criaturas, y la explosión no le hace daño salvo que `hurts_source` sea 1. La otra, `save`, guarda todos los mundos como `save-all flush`, y los archivos están completos cuando termina la llamada. `forget_uuid`, con el `name` de un mundo que no está abierto, quita el UUID que Paper guardó en su carpeta. También necesita `whole_world`. `put_player`, con `player`, un UUID, y `data`, todo lo que da `get_saved`, lo guarda para un jugador que no está conectado. Va después de lo que su salida aún esté guardando. Lo que el servidor guarda en ese archivo para sí mismo, como los objetos que aún tiene que devolver, se queda como está en el archivo. Falla con `conflict` si está conectado o entrando, con `not_found` si nunca ha estado aquí, y con `bad_argument` si los datos son de otro jugador o un inicio de sesión no podría leerlos. También necesita `player_admin`.

### Consultas {#looks}

Una acción cuyo nombre empieza por `get_` solo mira y responde con lo que encontró, también en el manejador de un evento. A un plugin nativo le devuelven `wrong_phase`.

| Consulta | Qué responde | Qué acepta |
| --- | --- | --- |
| `get_data` | Los datos guardados de la entidad. | `keys`, una lista, para recibir solo esas. |
| `get_state` | Las palabras de [Estados](#states) que tiene. | `of`, una lista de palabras. |
| `get_synced` | `values`, un array de bytes por cada valor que los clientes tienen de ella: su ID, 1 si no es el valor por defecto o 0, y luego el ID de su serializador y el valor tal como van en `set_entity_data`. | |
| `get_sight_range` | Desde qué distancia se ve, en bloques: `blocks` por sí misma, y `reach` contando lo que la monta. Vacío si aún no la sigue nadie. | |
| `get_path` | El camino que sigue un mob, o el que encontraría: `nodes`, un array de enteros con `x`, `y` y `z` de cada punto, `next`, el punto al que va, y `reached`, si termina allí. Vacío si no hay ninguno. | `to` y `reach`, a cuántos bloques ya es suficiente. |
| `get_goals` | `goals`, un compound por cada objetivo de un mob: `name`, o `id` si es de un plugin, `priority`, `controls` y `running`. `targets` dice si elige a quién persigue el mob. Junto a ellos, `chooses`, si los objetivos empiezan y terminan en su próximo tick, lo que hacen en uno de cada dos. | |
| `get_dig` | De un sniffer: `can`, si puede cavar donde está, o `at`, un bloque en el que podría cavar, cada vez otro y ausente si no encuentra ninguno. | `finds`, 1 para `at`. |
| `get_memory` | `value`, lo que el cerebro de un mob recuerda con un nombre, ausente si no es nada. | `name`. |
| `get_combat` | El combate en el que está un jugador o un mob. `entries` son sus golpes, del más antiguo al más nuevo: `type`, un tipo de daño, `cause` y `direct`, los UUID de quien lo hizo y de lo que le dio, `amount`, `distance`, cuánto había caído, y `fall`, de dónde cayó: `generic`, `ladder`, `vines`, `weeping_vines`, `twisting_vines`, `scaffolding`, `other_climbable` o `water`. `significant` es el lugar de la peor caída entre ellos, `hurting` y `fighting` si el combate sigue, y si es con alguien, `duration`, cuántos ticks lleva, `last`, qué edad tenía con el último golpe, y `falling`, de dónde caería ahora. | `message`, para recibir también el `message` que tendría su muerte ahora. |
| `get_reward` | `experience`, lo que un mob soltaría ahora. Una parte se sortea cada vez. | |
| `get_hangs` | 1, o 0 si un cuadro o un marco se caería con este cambio. | `Facing` para un marco, `facing` o `variant` para un cuadro, tal como los guarda cada uno. |
| `get_viewers` | `viewers`, los UUID de los jugadores cuyos clientes la tienen, y `by_default`. | |
| `get_guards` | `guards`, lo que cada tipo de protección quitaría de un daño. | `type` y `amount`. |
| `get_sees` | 1, o 0 donde un plugin oculta algo al jugador. | `uuid`. |
| `get_client` | Lo que el servidor sabe del cliente del jugador, como `brand`, `address`, `input` e `idle_ms`. `loaded` es 1 cuando ya tiene el mundo a su alrededor. `made` está, como 1, para un jugador que ha creado un plugin, que no tiene cliente. `display_name` y `display_end` están mientras un plugin lo llame de otra forma, y con `only` en `display_name` solo responde esos dos. `header` y `footer` son los textos de su lista de jugadores y `tab_count` cuántas veces se han fijado, y con `only` en `tab_text` solo responde esos. | `only`. |
| `get_respawn` | Dónde lo harían reaparecer su cama o su nexo: `dimension`, `at`, `yaw` y `pitch`. | |
| `get_break` | Qué impediría al jugador romper un bloque, cada cosa con 1 y solo si se da: `refused`, que lo que sostiene no puede en modo creativo, como una espada; `stays`, que solo pueden los maestros del juego, y `barred`, el modo de juego en que está. Con `xp`, también cuánta experiencia da el bloque, `xp`, hallada con una prueba si nada se lo impide, puede dar alguna y el servidor no está a mitad de un paso. Con `drops`, en un `"block_break"`, también lo que da ahora el bloque del evento, `drops`, si el jugador ya sostiene otra cosa, como cuando otras roturas dentro de ese evento le gastaron la herramienta. | `pos`, y `xp` y `drops`, 0 o 1. |
| `get_stat`, `get_cooldown` | `count` o `ticks`. | `kind` y `value`, o `group`. |

Y de un mundo, con `world_act`:

| Consulta | Qué responde | Qué acepta |
| --- | --- | --- |
| `get_ray` | El primer bloque que toca una línea: `at`, `block` y `face`. | `from`, `to`, `solid`, 1 para solo lo que impide el paso, y `fluids`, 1 para fuentes y 2 para cualquiera. |
| `get_near` | `entities`, los handles de lo que hay en una caja, y `boxes`, seis double para cada uno. | `box`, seis double. |
| `get_structure` | El ID de la estructura más cercana, `found`, y dónde está, `at`, o nada. | `pos`, `of`, una lista de ID de estructuras, `radius`, hasta cuántas de las casillas en que se coloca se busca, 100 si falta, y `unexplored`, 1 para una a la que aún no haya llevado ningún mapa de explorador. |
| `get_biome` | El ID del bioma más cercano, `found`, y dónde está, `at`, o nada. | `pos`, `of`, una lista de ID de biomas, `radius` en bloques, y los pasos con que busca, `across` y `up`, 32 y 64 si faltan. |
| `get_biome` con `natural` | Lo que dice el propio generador del mundo, tengan lo que tengan sus chunks: `found`, el ID del bioma de un lugar con `biome` o una lista de todos los que puede hacer con `all`, o `climate`, la temperatura, humedad, continentalidad, erosión, profundidad y rareza de un lugar en diezmilésimas. Con `block` es cómo es un bloque sin que se cargue su chunk: su bioma como `found`, dónde empieza la celda de cuatro bloques que tiene ese bioma como `at`, `temperature` y `downfall`, y la luz del cielo, `light`. | `natural`, uno de `biome`, `all`, `climate` y `block`, `pos` para un lugar y, con `block`, también `of`, una lista con un ID de bioma, para tener el clima en ese bioma. |
| `get_poi` | Los tipos de los puntos de interés de alrededor, `found`, y dónde está cada uno, `at`. | `pos`, `of`, una lista de ID de tipos, `radius` en bloques, 4096 como mucho, y `taken`, 0 para los que tienen sitio y 1 para los que alguien ocupa. |
| `get_attributes` | `attributes`, los atributos con los que empiezan las entidades de un tipo, cada uno con su base. | `of`, el ID del tipo. |
| `get_burn` | Cuántos `ticks` arde un objeto como combustible, 0 si no arde. Un alto horno o un ahumador lo gasta más rápido. | `item`, el objeto. |
| `get_left` | Lo que era una entidad al salir del mundo: lo que guardaba en `data`, su `box`, la altura de sus `eyes` y cuántos `ticks` estuvo allí. Nada si no se conserva: el servidor conserva los últimos miles por los que preguntó un plugin, y solo mientras funciona un plugin que sigue a Paper. | `entity`, el identificador que tenía. |
| `get_synced_type` | `values`, lo que los clientes tienen de un mob de un tipo recién creado, como en `get_synced`. | `of`, el ID del tipo. |
| `get_path_type` | Qué es un lugar para un mob que camina, `type`: el nombre que le da Minecraft en minúsculas, como `walkable`. | `pos`. |
| `get_saved` | Los `data` guardados de un jugador, el `count` de una estadística, o cuándo llegó por primera vez, salió la vez anterior, entró por última vez y se le vio por última vez. No hace falta que esté conectado. Con `stored` 1, `data` es también para quien está conectado lo que hay en su archivo, con lo que aún se esté guardando, y no lo que tiene ahora. | `uuid`, y `kind` y `value`, o `times`. |
| `get_player_entity` | El `entity` de un jugador. A diferencia de `player_entity`, responde también por quien ha muerto y aún no ha reaparecido, cuyos atributos y datos aún se pueden leer. | `player`. |

### Estados {#states}

La acción `state` cambia estas palabras y la consulta `get_state` las lee. No se guardan, salvo `aware`, `burns_in_day`, `goes_in_peaceful`, `most_air`, `freeze_locked`, `friction`, `ticks_itself`, `stays_invisible`: una vez cambiada una de ellas, la entidad se guarda con ella, con el nombre que le da Paper, como `Bukkit.Aware`. Una palabra que la entidad no tiene se pasa por alto, y la consulta la omite. Un jugador que reaparece conserva `most_air`, `freeze_locked`, `collides`, `most_no_damage_ticks`, `affects_spawning`, `flying_fall_damage`, `stays_invisible`.

Sí o no es 1 o 0. Otra entidad es su handle en la acción, o 0 si no hay ninguna, y su UUID en la consulta, que omite la palabra cuando no hay ninguna.

| Para | Palabras |
| --- | --- |
| Jugadores | `ticks`, cuánto llevan aquí. `exp_ticks`, cuánto falta para que puedan recoger experiencia otra vez. `affects_spawning`, 0 para que no aparezca nada por ellos. `flying_fall_damage`, 1 para que las caídas les hagan daño aunque puedan volar, -1 hasta que un plugin lo fije. `floating_ticks`, cuánto llevan suspendidos en el aire, por lo que se les desconecta. `full_regen_every`, cuántos ticks pasan entre una curación y otra con el hambre llena, normalmente 10, `regen_every`, lo mismo para quien no está del todo lleno, normalmente 80, y `starve_every`, cuántos hasta que el hambre vuelve a dañarles, normalmente 80. `hurt_yaw`, de qué lado vino su último golpe, en grados respecto a donde miraban. Solo para leer: `view_chunks`, lo que fijó `view_distance`, y `simulation_chunks`, lo que fijó `simulation_distance`. `sent_chunks`, también solo para leer, son los chunks que tiene su cliente, cada uno como `z << 32 \| (x & 0xffffffff)`. |
| Jugadores, mobs, soportes para armaduras | `most_air`, cuántos ticks aguanta la respiración. `collides`, 0 para que otros no la empujen y los proyectiles la atraviesen. `most_no_damage_ticks`, en cuánto empieza `no_damage_ticks` tras un golpe, normalmente 20. `pose_locked` y `freeze_locked`, 1 para dejar su pose, o cuánto está congelada, como está. `stays_invisible`, 1 para que siga invisible digan lo que digan sus efectos y su modo de juego, una vez que `invisible` la hizo invisible. Solo para cambiar: `stance`, el número de su pose. `exempt`, una lista de UUID para los que `collides` vale al revés. Solo para leer: `slots`, qué ranuras de equipo puede usar ahora mismo, sumadas: mano principal 1, mano secundaria 2, pies 4, piernas 8, pecho 16, cabeza 32, cuerpo 64, silla 128. |
| Todas menos los jugadores | `ticks`, cuánto ha vivido. `saved`, 0 para dejarla fuera de los datos guardados del mundo. `no_physics`, 1 para que atraviese bloques. `incendiary`, si su explosión deja fuego, ausente hasta que un plugin la fije. `blast_power`, la fuerza de la explosión de una bola de fuego o de un cráneo de Wither, ausente hasta que un plugin la fije. `shot_from`, el dispensador del que salió, un int array de tres. `size`, su ancho y su alto, dos floats, que valen hasta que cambie algo suyo que decide su tamaño; una lista vacía le devuelve el de siempre. Solo para leer: `controller`, quién la dirige, `can_be_shot`, si un proyectil puede darle, y `lets_through`, si una bola de fuego la atraviesa de todos modos. `ticks_itself`, 0 para que el servidor no le dé ticks: se queda como está hasta que un plugin la cambie. `step_height`, qué altura sube de un paso, que lo que vive toma en cambio de su atributo. `friction`, 0 para que ni el aire ni el suelo la frenen, 1 para que siempre lo hagan, -1 como sea su tipo. Un objeto solo conserva su velocidad horizontal, y una vagoneta no le hace caso. `needs_sync`, 1 para que en este tick se diga a los clientes cómo se mueve. Solo para consultar: `was_at`, dónde estaba al empezar su último tick, tres doubles, y `collided`, con qué chocó entonces, sumado: 1 por una pared, 2 por algo encima o debajo, 4 por el suelo. También solo para consultar: `depths`, a qué profundidad está en agua y en lava, dos doubles, y `was_in_snow`, si estaba en nieve polvo en el tick anterior. |
| Criaturas | Solo para leer: `seats`, dónde van quienes la montan antes de girar, una lista de tres doubles por cada uno. `moves_to`, adónde va en línea recta y a qué velocidad, cuatro doubles, o una lista vacía para pararse. `operation`, 0 mientras espera, 1 si va hacia allí, 2 si se mueve de lado y 3 si salta a un bloque. `behaviors`, si su cerebro tiene algo que hacer, 0 para quitárselo todo. Solo para cambiar: `behaving`, 0 para terminar lo que hace su cerebro, que vuelve a empezar la próxima vez que piense, `path_next`, a qué nodo de su camino va ahora, `strafes`, cuánto se mueve hacia delante y de lado, dos floats, y `jumps`, 1 para que salte. Solo para leer: `moves` y `looks`, si va en línea recta y si mira a algún sitio, y `looks_to`, adónde. |
| Mobs, soportes para armaduras | `arrow_ticks` y `stinger_ticks`, cuánto falta para que caiga la siguiente. `body_yaw` y `head_yaw`, hacia dónde miran su cuerpo y su cabeza. `uses_portals`, 0 para mantenerla fuera de los portales. `riptiding`, si gira como con Propulsión acuática, también la de un jugador. `forwards`, `sideways` y `upwards`, cómo se dirige, y `speed`, a qué velocidad va hacia allí. `travels`, 0 para que se dirija pero no se mueva por su cuenta, para un plugin que la mueve con `travel`. `hurt_ticks`, cuánto tiempo sigue pareciendo herida. `steps_heard`, 0 para silenciar sus pasos. Solo para cambiar: `step_sound`, un sonido para sus pasos. Solo para leer: `steps`, cuántos pasos silenciosos ha dado. `fire_immune` y `fall_immune`, si el fuego y las caídas no le hacen nada. `jumps_itself`, 0 para que no se levante del suelo cuando saltaría, para un plugin que la hace saltar con `jump`, y `jumps_tried`, solo para leer, cuántas veces lo habría hecho. `eyes_in_water` y `dismounts_underwater`, si sus ojos cuentan como bajo el agua y si quienes la montan tienen que bajarse allí: 1, 0 o -1 para lo habitual. Solo para cambiar: `shown_as`, el tipo por el que la toman los jugadores que empiecen a verla desde entonces, o un texto vacío para el suyo. Una que aparece con `CalciteShownAs` en sus datos lo tiene desde el principio. Solo para consultar: `swims_from`, qué profundidad debe tener un fluido para que nade en vez de andar, un double, y en los mobs `head_turn`, cuánto gira la cabeza respecto al cuerpo, en grados. |
| Mobs | `aware`, 0 para que no haga nada por su cuenta, aunque sigue cayendo y se le puede empujar. `turns_body`, `moves_itself` y `looks_itself`, 0 para dejar al plugin cómo gira su cuerpo, cómo se mueve y adónde mira, lo que hace con `run`. `aggressive`, si parece listo para atacar. `idle_ticks`, cuánto lleva sin un jugador cerca, tras lo cual puede desaparecer. `burns_in_day`, si la luz del día lo quema. `raid_ticks_outside`, cuánto lleva lejos de su invasión. Solo para leer: `stays_in_peaceful`, y `sunlight`, la probabilidad de que el sol la queme en un tick, si fuera de las que arden. `eye_light`, también solo para leer, cuánta luz hay a la altura de sus ojos, de 0 a 1, y siempre 1 en unos pocos tipos. `floats`, `opens_doors` y `passes_doors`, si sus caminos pasan por agua, puertas cerradas y puertas abiertas. `path_reach`, hasta qué distancia se buscan sus caminos como mínimo, en bloques, cuando es más que su alcance de seguimiento. `goes_in_peaceful`, si abandona el mundo en pacífico, -1 para lo que haga su tipo. Solo para cambiar: `ambient_sound`, `hurt_sound` y `death_sound`, los ID de sonidos en lugar de los suyos, o un texto vacío para ninguno. `synced`, una lista de valores como los de `get_synced`, para los propios de su clase desde el 8 salvo la salud, pero no uno que nombre otra cosa, como una variante o un objeto. |
| Caballos y similares | `rearing`. `most_temper`, hasta dónde llega su temperamento, 100 o 30 para una llama. |
| Llamas | `caravan_head` y `caravan_tail`, a quién sigue y quién la sigue. |
| Cerdos, striders | `boost_ticks`, cuánto dura su acelerón, y `boosted_ticks`, cuánto ha pasado ya. Un strider tiene además `shivering`. |
| Lobos | `interested`, si ladea la cabeza. Solo para leer: `wet`. |
| Zorros | `interested`, `pouncing`, `faceplanted` y `defending`. |
| Gatos | `lying` y `head_up`. |
| Camellos, camellos zombi | `sitting`, 1 para sentarse y 0 para levantarse, al momento. |
| Lobos, gatos, loros, nautilus | `tame`, sea quien sea su dueño. Sin dueño no se guarda. |
| Pandas | `sitting`, `on_back`, `rolling` y `sneezing`. `unhappy`, `sneeze` y `eating`, en ticks. Solo para leer: `thunder`, si le asusta una tormenta. |
| Aldeanos, vendedores ambulantes | `unhappy`, cuántos ticks sacude la cabeza. |
| Allays | `dancing` y `can_duplicate`. `keeps_dancing`, 1 para que siga bailando sin tocadiscos. `jukebox`, dónde está el tocadiscos con el que baila, un array de int de tres. |
| Mobs que se pueden esquilar | Solo para leer: `shearable`, si ahora mismo hay algo que esquilar. |
| Slimes, cubos de magma, cubos de azufre | `wanders`, 0 para que se quede donde está mientras no persiga a nadie. |
| Vendedores ambulantes | `drinks_potions` y `drinks_milk`, 0 para que no las beba. |
| Armadillos | `pose`: 0 tranquilo, 1 enrollándose, 2 asustado, 3 desenrollándose. |
| Sniffers | `pose`: 0 tranquilo, 1 contento, 2 olfateando el aire, 3 olisqueando, 4 buscando, 5 excavando, 6 levantándose. |
| Gólems de cobre | `pose`: 0 tranquilo, 1 tomando un objeto, 2 sin encontrar ninguno, 3 dejando un objeto, 4 sin dejar ninguno. |
| Ajolotes | `playing_dead`. |
| Murciélagos | `flies_to`, un array de int de tres. |
| Abejas | `rolling`, y `sting_ticks`, cuánto hace que picó. `keeps_rolling`, 1 o 0 para que ruede o no, -1 para dejarlo en manos de la abeja. |
| Cubos de azufre | Solo para mirar: `can_explode`, si lleva algo que explota y aún no está encendido. |
| Phantoms | Solo para mirar: `came_for`, el UUID del jugador por el que vino por sí mismo. |
| Bacalaos, salmones, peces tropicales | Solo para mirar: `school_size` y `school_most`, cuántos hay en su banco y cuántos caben, y `school_leader`, tras quién nada. |
| Camellos | `dashing`. |
| Delfines | `treasure`, un array de int de tres. |
| Ranas | `tongue_target`, a quién busca su lengua. |
| Loros | Solo para leer: `ride_ticks`, cuánto lleva sin estar en un hombro. |
| Osos polares | `standing`. |
| Tortugas | `laying`. Solo para leer: `going_home`. |
| Creakings | `active`. |
| Creepers | `swell`, cuánto le falta para explotar: 0 todo, 30 nada. `igniter`, el UUID de quien lo encendió, como se guarda. |
| Endermans | `screaming` y `stared_at`. |
| Ghasts, vexes | `charging`. |
| Guardianes | `moving`, y `beam_target`, a quién apunta su rayo. `beam_ticks`, cuánto le falta a su rayo para hacer daño, de -10 a 80, o 60 en un guardián anciano. |
| Piglins | `charging_crossbow` y `dancing`. `barter_items` y `loved_items`, listas de ID de objetos por los que hace trueques y que busca además de los del juego, que se guardan con él. Solo para cambiar: `dance_ticks`, cuánto baila desde ahora. |
| Zombis | `drowning`, si tiembla mientras se convierte en ahogado. |
| Invasores | `celebrating`. |
| Evocadores, ilusionistas | `spell`: 0 ninguno, 1 vexes, 2 colmillos, 3 wololo, 4 desaparecer, 5 ceguera. Un evocador tiene además `wololo`, la oveja que quiere volver roja. |
| Brujas | `drinking`, y `using_ticks`, cuánto falta para que acabe su poción. |
| Withers | `head_0`, `head_1` y `head_2`, a quién persigue cada cabeza, primero la del medio. `boss_bar`, un compuesto con su barra de jefe, como la que tienen las `raids` de un mundo, también con `add` y `remove`. Solo para leer: `head_turns`, hacia dónde miran las dos cabezas laterales y luego cuánto hacia abajo, cuatro floats. |
| Dragones del End | `podium`, el bloque sobre el que da vueltas y se posa, un int array de tres, 0, 0, 0 si ningún plugin lo cambió. Solo para leer: `parts`, una lista con el `id`, `uuid`, `pos`, `width` y `height` de cada parte de su cuerpo, y `gone`. |
| Soportes para armaduras | `moves`, 0 para dejarlo donde está. `ticks_itself`, 0 para que no le pase nada. |
| Objetos | `mob_pickup`, 0 para que los mobs no lo recojan. |
| Bloques que caen | `expires`, 0 para que caiga todo el tiempo que haga falta. |
| Visualizaciones de bloque, objeto y texto | `start_interpolation`, los ticks hasta que empieza a moverse, que nunca se guardan. Solo de lectura: cámbialo con `start_interpolation` en sus datos. |
| Vagonetas | `damage`, cuánto le falta para romperse. `max_speed`, en bloques por tick. `slows_empty`, si frena cuando no lleva a nadie. `in_air` y `derailed`, tres double por los que se multiplica su velocidad en cada tick en el aire y fuera de los raíles. |
| Barcos | Solo para leer: `status`: 0 sobre el agua, 1 bajo el agua, 2 bajo agua que fluye, 3 en tierra, 4 en el aire. |
| Anzuelos | `hooked`, a quién ha enganchado. `wait_ticks`, cuánto falta para que venga un pez, y `bite_ticks`, para que pique. `least_wait`, `most_wait`, `least_bite` y `most_bite`, de dónde se sortean esos. `least_angle` y `most_angle`, de dónde viene el pez. `lures`, `sky` y `rain`, 0 para no contar lo que Atracción, un cielo cubierto y la lluvia hacen con la espera. Solo para leer: `hook_state`, 0 volando, 1 enganchado, 2 flotando, y `bites` y `open_water` y `angler`, el UUID de quien lo lanzó. `most_distance`, a cuántos bloques de quien lo lanzó puede estar, normalmente 32. |
| Cohetes de fuegos artificiales | `attached`, a quién arrastra. |
| Rayos | `visual_only`, `flashes`, cuántos quedan, `bolt_ticks`, cuánto dura este, y `cause`, el jugador que lo invocó. |
| Ojos de ender | `eye_ticks`, cuánto lleva volando. `drops_item`, si cae como objeto. `target_at`, tres double, adónde vuela. |
| Tridentes | `loyalty` y `glint`. |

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
