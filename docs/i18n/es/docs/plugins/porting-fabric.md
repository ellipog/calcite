---
title: Portar un mod de Fabric
description: Qué partes de Fabric API tienen equivalente en la API de plugins de Calcite y cuáles no, desde los eventos y registros hasta la comunicación por red y el almacenamiento.
---

# Portar un mod de Fabric

Calcite no carga mods de Fabric. Como no está escrito en Java, no hay clases a las que pueda llamar un mod ni que pueda modificar un mixin. Para portar un mod, reescribe la parte del servidor como un plugin de Calx. Puedes reutilizar casi todos los archivos del paquete de datos y, si el plugin usa el mismo protocolo que el mod de Fabric del cliente, los jugadores pueden seguir usando ese mod.

Si ya conoces Fabric API, esta página te ayudará a encontrar los equivalentes en Calcite. Los nombres de Fabric corresponden a Fabric API para Minecraft 26.4.1. Antes de empezar, crea [tu primer plugin](first-plugin.md). Revisa también la licencia del mod, ya que el port se basa en su código.

El [analizador de Fabric](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx) enumera las llamadas a la API de Fabric que usa un mod y sus equivalentes en Calcite.

## Elige el tipo de plugin {#pick-the-kind-of-plugin}

| Si el mod… | Pórtalo como… |
| --- | --- |
| Reacciona a eventos, añade comandos o añade objetos y bloques sencillos | Un plugin normal. Los clientes de vanilla pueden entrar y también puedes compilar el plugin para [WebAssembly](wasm.md). |
| Tiene máquinas, redes, vehículos o menús con ranuras propias | Un plugin con una [instancia live](live-instance.md), que conserva su memoria y cambia el mundo al momento. Solo funciona en plugins nativos y necesita la capacidad `live`. |
| Necesita su mod de cliente | Cualquiera de los dos tipos, con la capacidad `modded_clients`. Consulta [Comunicación por red](#networking). |

Un plugin normal no conserva nada en memoria entre llamadas, así que un campo estático o un mapa del código Java pasa a ser un [registro guardado o de sesión](data-and-config.md). Los cambios de un manejador se aplican cuando retorna. Si falla, no se aplica ninguno.

## Un port sencillo {#a-small-port}

Este código de Fabric cuenta los bloques que rompe cada jugador:

```java
static final AttachmentType<Integer> MINED = AttachmentRegistry.createPersistent(
    Identifier.fromNamespaceAndPath("miner", "mined"), Codec.INT);

public void onInitialize() {
    PlayerBlockBreakEvents.AFTER.register((level, player, pos, state, blockEntity) ->
        player.setAttached(MINED, player.getAttachedOrElse(MINED, 0) + 1));
}
```

En Calcite, el attachment pasa a ser un registro `@save` y el callback, un manejador `@on`:

```calx
import calcite.{AbiError, EVENT_FLAG_CANCELLED, RegionCtx}
import calcite.attrs.{Owner, Priority, on, plugin, save}
import calcite.kit.{Event}

@plugin(id: "miner", name: "Miner", version: "0.1.0")
pub struct Miner {
    mined: Mined
    count: Count
}

@save(per: Owner.Player)
pub struct Mined {
    pub blocks: i32 = 0
}

@on("block_break", priority: Priority.Observe)
pub fn count(ctx: RegionCtx, e: Event) ! AbiError {
    if (try ctx.event_flags()) & EVENT_FLAG_CANCELLED != 0 { return }
    let player = e.player("player") else return
    var mined = try Mined.of(ctx, player)
    mined.blocks += 1
    try mined.put(ctx, player)
}
```

En `plugin.toml` se solicitan las capacidades `events` y `persistence`. Un manejador `Observe` se ejecuta después de todos los demás, así que puede comprobar si alguno impidió que se rompiera el bloque. En ese momento, el bloque suele seguir en su sitio.

El registro guardado se conserva cuando muere el jugador. En ese momento, Fabric descarta el attachment, salvo que se haya creado con `copyOnDeath()`.

## Eventos {#events}

Un callback de Fabric que devuelve `false` o `InteractionResult.FAIL` pasa a ser un manejador que llama a `Event.cancel`. A diferencia de lo que ocurre con los callbacks de Fabric, un [evento](events.md) cancelado sigue llegando a los manejadores posteriores.

| Fabric API | Calcite |
| --- | --- |
| `ServerLifecycleEvents.SERVER_STARTED`, `SERVER_STOPPING` | `"server_started"`, `"server_stopping"` |
| `ServerLifecycleEvents.END_DATA_PACK_RELOAD` | `"datapack_reload"`, solo si la recarga se completó con éxito |
| `ServerTickEvents.START_SERVER_TICK`, `END_SERVER_TICK` | `"tick_start"`, `"tick_end"`. Para ejecutar una tarea cada pocos ticks, usa [`@every`](tasks-and-messages.md#tasks). |
| `ServerPlayConnectionEvents.JOIN`, `DISCONNECT` | `"player_join"`, `"player_quit"` |
| `ServerPlayerEvents.AFTER_RESPAWN` | `"player_respawn"`, justo antes de avisar al cliente, cuando aún se puede cambiar el lugar de reaparición |
| `ServerMessageEvents.ALLOW_CHAT_MESSAGE` | `"player_chat"` |
| `UseBlockCallback`, `UseItemCallback`, `UseEntityCallback` | `"player_interact_block"`, `"player_use_item"`, `"player_interact_entity"` |
| `AttackBlockCallback`, `AttackEntityCallback` | `"player_attack_block"`, `"player_attack_entity"` |
| `PlayerBlockBreakEvents.BEFORE` | Para impedir la rotura, cancela `"player_break_check"`. Necesitas `protect_mining`. Usa `"block_break"` para cambiar los objetos que se sueltan y la experiencia. |
| `PlayerBlockBreakEvents.AFTER` | `"block_break"`, con un manejador `Observe` para `AFTER`. Si necesitas que el bloque ya no esté, usa `"block_break_committed"`, que requiere `action_audit`. |
| `ServerLivingEntityEvents.ALLOW_DAMAGE` | `"entity_damage"`, que también permite cambiar la cantidad de daño |
| `ServerLivingEntityEvents.AFTER_DEATH` | `"entity_death"` para mobs, `"player_death"` para jugadores |
| `ServerEntityLevelChangeEvents.AFTER_PLAYER_CHANGE_LEVEL` | `"player_change_world"` |
| `ServerMobEffectEvents.ALLOW_ADD` | `"effect_apply"`, solo para efectos de objetos consumidos, pociones arrojadizas, nubes de efecto y flechas con efecto |
| `ServerChunkEvents.CHUNK_LOAD`, `CHUNK_UNLOAD` | `"chunk_load"`, cuyo campo `generated` cubre el caso de `CHUNK_GENERATE`, y `"chunk_unload"` |
| `ServerEntityEvents.EQUIPMENT_CHANGE` | `"player_equipment_changed"`, solo para jugadores |

`ServerEntityEvents.ENTITY_LOAD` no tiene un equivalente exacto. `"entity_spawn"` se dispara para las entidades nuevas, pero no para las que se cargan con su chunk.

## Contenido y datos {#content-and-data}

| Fabric | Calcite |
| --- | --- |
| `Registry.register` para bloques, objetos, tipos de entidad y fluidos | [`@block`, `@item`, `@entity` y `@fluid`](registries.md#example), o `registry_register` para las demás claves y registros |
| Sobrescribir métodos de `Block`, `Item` o `Entity` | `template` o `base` para el comportamiento de vanilla y [callbacks](registries.md#callbacks) para el tuyo |
| `FlammableBlockRegistry` | Las claves `ignite` y `burn` del bloque (Solo para tus propios bloques) |
| Recetas, etiquetas, progresos y tablas de botín en `data/` | Los mismos archivos en [`data/` del plugin](registries.md#in-a-data-pack) |
| Recetas añadidas por código | [`recipe_register`](registries.md#recipes) |
| Cambiar recetas de vanilla | [`data/`, `pack.mcmeta`](registries.md#changing-vanilla-recipes) |
| `LootTableEvents.MODIFY` | Añade grupos al cargar las tablas con [`loot_table_add`](registries.md#loot-tables) |
| `LootTableEvents.MODIFY_DROPS` | `drops` en `"block_break"` y `"entity_death"`, o un [proveedor de `"loot"`](providers.md#loot) para las tablas que cubre |
| `BiomeModifications.addSpawn` para un mob propio | [`spawns`](entities.md#spawning-by-itself) en su definición |
| `CommandRegistrationCallback` | [`@command`](commands-and-permissions.md) |
| `AttachmentRegistry`, `SavedData` | [`@save` y `@session`](data-and-config.md) para un jugador, una entidad, un chunk, un mundo o el plugin |
| Datos de una entidad de bloque propia | [`BlockIdentity`](data-and-config.md#data-on-a-custom-block-entity), o `live_block_entity_write` en una instancia live |
| Un archivo o una biblioteca de configuración | [`@config`](data-and-config.md#config), con los ajustes en `plugins/<id>/config.toml` |
| `Storage<T>` de Transfer API | En una instancia live, usa [`calcite.transfer`](live-instance.md#containers-and-stacks) para acceder al almacenamiento de otro plugin y responde a `storage_read` y `storage_move` para ofrecer el tuyo. [Unidades y nombres de los otros cargadores](porting-neoforge.md#items-fluids-and-energy) |
| Una API para otros mods | [Servicios](services.md) |

Por defecto, la carpeta `data/` de un plugin se carga después de los paquetes del mundo y tiene prioridad sobre ellos. Los archivos de un mod de Fabric se cargan con menor prioridad que esos paquetes. Para mantener ese orden, configura [`below_world`](registries.md#in-a-data-pack) en el archivo `pack.mcmeta` del plugin.

Un cliente de vanilla ve un bloque personalizado como su estado `shown` o su plantilla, y un objeto personalizado como su `base`. Un objeto sin `base` necesita un cliente con el mod. Consulta [Clientes](registries.md#clients).

## Comunicación por red {#networking}

Un mod de cliente sigue funcionando si el plugin usa los mismos canales y escribe los mismos bytes. Calcite no conoce los `StreamCodec` del mod, así que el propio plugin lee y escribe cada payload.

| Fabric API | Calcite |
| --- | --- |
| Leer y escribir campos (`FriendlyByteBuf`) | [`PayloadReader`, `PayloadWriter`](raw-packets.md#reading-and-writing-fields) |
| `PayloadTypeRegistry`, `ServerPlayNetworking.registerGlobalReceiver` | [`channel_register`](raw-packets.md#custom-payload-channels) y luego una llamada de mensaje por cada payload |
| `ServerPlayNetworking.send` | `custom_payload_send` |
| `ServerConfigurationNetworking` | [`config_task_register`](raw-packets.md#configuration-tasks) |
| Sincronización de registros | Calcite no la envía automáticamente. Indica los números del cliente en [`registry_remap`](raw-packets.md#registry-remapping). |
| `DynamicRegistries.registerSynced` | [`pack_registry_send`](raw-packets.md#data-pack-registries) |

El payload llega al ámbito net, donde el plugin no puede tocar el mundo. Pásalo a la región del jugador con [`message_send`](tasks-and-messages.md#messages). Mientras se ejecuta una tarea de configuración del plugin, los payloads del plugin van a esa tarea. Durante la partida, una [instancia live](live-instance.md#clients-with-the-mod) recibe directamente los payloads de su propio espacio de nombres.

## Mixins {#mixins}

Calcite no tiene mixins. Fíjate en lo que hace el mixin y prueba estas opciones en orden:

1. Un [evento](events.md) que permita cancelar o cambiar la acción.
2. Un [proveedor](providers.md) que envuelva o sustituya un sistema completo, como el combate, la IA de mobs, las reglas de bloques, los fluidos, la aparición de criaturas, el comercio o la generación del mundo.
3. Una [instancia live](live-instance.md) a la que el servidor consulta antes de procesar los clics.

Si ninguna opción te permite hacer el cambio, [abre una incidencia](https://github.com/ellipog/calcite/issues) y explica qué cambia el mod y cuándo. Se pueden añadir eventos y funciones sin que dejen de funcionar otros plugins.

## Qué no tiene equivalente {#without-a-counterpart}

- Calcite no permite añadir elementos a biomas existentes desde el código como hace `BiomeModifications.addFeature`. Incluye el archivo completo del bioma en `data/`.
- Un plugin no puede usar una biblioteca de Java y otros mods de Fabric no pueden llamar al plugin.
