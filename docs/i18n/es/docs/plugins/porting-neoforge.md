---
title: Portar un mod de NeoForge o Forge
description: Qué equivalentes tienen los eventos, registros y capabilities de NeoForge y Forge en la API de plugins de Calcite, y cómo convertir unidades de fluidos y energía.
---

# Portar un mod de NeoForge o Forge

Lee primero [Portar un mod de Fabric](porting-fabric.md). Cómo elegir el tipo de plugin, la red, los mixins y lo que no tiene equivalente son iguales aquí. Esta página recoge los nombres que cambian y el [almacenamiento](#items-fluids-and-energy) para los tres cargadores. Los nombres son los de Minecraft 26.4.

El [analizador](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx) enumera las clases de NeoForge o Forge que usa un mod y sus equivalentes en Calcite.

## Eventos {#events}

Un manejador que cancela pasa a ser uno que llama a `Event.cancel`, si el [evento](events.md) se puede cancelar. El nombre de Forge va entre paréntesis cuando es distinto.

| NeoForge (Forge) | Calcite |
| --- | --- |
| `ServerStartedEvent`, `ServerStoppingEvent` | `"server_started"`, `"server_stopping"` |
| `ServerTickEvent` (`TickEvent.ServerTickEvent`) | `"tick_start"`, `"tick_end"` o [`@every`](tasks-and-messages.md#tasks) |
| `PlayerLoggedInEvent`, `PlayerLoggedOutEvent` | `"player_join"`, `"player_quit"` |
| `PlayerRespawnEvent`, `PlayerChangedDimensionEvent` | `"player_respawn"`, `"player_change_world"` |
| `ServerChatEvent` | `"player_chat"`, que no puede cambiar el mensaje |
| `RightClickBlock`, `RightClickItem`, `EntityInteract` (`EntityInteractSpecific`) | `"player_interact_block"`, `"player_use_item"`, `"player_interact_entity"` |
| `LeftClickBlock`, `AttackEntityEvent` | `"player_attack_block"`, solo al empezar un clic, y `"player_attack_entity"` |
| `EntityPlaceEvent` | `"block_place"`, para jugadores |
| `BreakBlockEvent` (`BlockEvent.BreakEvent`) | `"player_break_check"`, que necesita `protect_mining` |
| `BlockDropsEvent` (`setExpToDrop`) | `drops` y `xp` en `"block_break"`, para jugadores. Para que no suelte nada, vacíalos: cancelar deshace la rotura. Lo que ya ha aparecido en parte, como el contenido de un cofre, no se puede cambiar. |
| `LivingIncomingDamageEvent` (`LivingAttackEvent`, `LivingHurtEvent`) | `"entity_damage"`, antes de los escudos y la armadura, así que `amount` no indica si el golpe mata. No llega con los golpes que el objetivo ignora. |
| `LivingDeathEvent`, `LivingDropsEvent` | `"entity_death"`, `"player_death"` y sus `drops`. Para evitar una muerte, cancela `"entity_damage"`. |
| `EntityJoinLevelEvent` | `"entity_spawn"`, pero no para las entidades que se cargan con su chunk |
| `RegisterCommandsEvent` | [`@command`](commands-and-permissions.md) |

## Contenido y datos {#content-and-data}

| NeoForge (Forge) | Calcite |
| --- | --- |
| `DeferredRegister` | [`@block`, `@item`, `@entity` y `@fluid`](registries.md#example), o `registry_register` |
| `AttachmentType` (`AttachCapabilitiesEvent`) | [`@save` y `@session`](data-and-config.md) |
| Capabilities propias | [Servicios](services.md) |
| `ModConfigSpec` (`ForgeConfigSpec`) | [`@config`](data-and-config.md#config) |
| Modificadores globales de botín | [`loot_table_add`](registries.md#loot-tables) para añadir grupos, un [proveedor de `"loot"`](providers.md#loot) para las tablas que cubre, o los `drops` de arriba |
| Modificadores de biomas | [`spawns`](entities.md#spawning-by-itself) para un mob propio. Para lo demás, incluye el archivo completo del bioma en `data/`. |
| Data maps | Ninguno, salvo para `Flammable`: las claves `ignite` y `burn` de un bloque propio |
| `RegisterPayloadHandlersEvent` (`SimpleChannel`) | [`channel_register`](raw-packets.md#custom-payload-channels) |

## Objetos, fluidos y energía {#items-fluids-and-energy}

En una [instancia live](live-instance.md#containers-and-stacks), `calcite.transfer` llega al almacenamiento de otros plugins:

| Fabric | NeoForge | Forge | Calcite |
| --- | --- | --- | --- |
| `Storage<ItemVariant>` | `ResourceHandler<ItemResource>` | `IItemHandler` | `ItemStorage` |
| `Storage<FluidVariant>` | `ResourceHandler<FluidResource>` | `IFluidHandler` | `FluidStorage` |
| `EnergyStorage` de Team Reborn | `EnergyHandler` | `IEnergyStorage` | `EnergyStorage` |
| `SlottedStorage` | `index` | `slot` | `slot(n)` |
| `ContainerItemContext` | `ItemAccess` | Capabilities de una pila | `HeldItems`, `HeldFluids`, `HeldEnergy` |
| `Transaction` | `Transaction` | `simulate` | `simulate`, `move_to` |
| `EntityApiLookup` | `EntityCapability` | Capabilities de una entidad | Ninguno |

- Nada se revierte. `move_to` prueba antes ambos extremos y devuelve lo que sobra. No vuelvas a mover lo que haya en `unconfirmed`, porque puede haber llegado.
- Cada llamada devuelve lo que se movió. `insertItem` de Forge devuelve lo que no cupo.
- `HeldItems`, `HeldFluids` y `HeldEnergy` solo cambian su `stack`. Devuélvelo a su ranura justo después, o lo que se movió se pierde o queda duplicado.
- `ItemStorage` da `not_found` con los cofres, hornos y demás contenedores de vanilla. Usa para ellos `live_container`, `live_container_read` y `live_container_set`.
- Para ofrecer tu propio almacenamiento, pon [`storage: 1b`](live-instance.md#containers-and-stacks) en la definición. Responde a `storage_read` y `storage_move` para un bloque, o a `item_storage_read` y `item_storage_move` para un objeto.

### Unidades {#units}

| | Fabric | NeoForge, Forge | Calcite |
| --- | --- | --- | --- |
| Cubo | 81000 droplets | 1000 mB | 81000 droplets |
| Energía | 1 E | 1 FE | 1 |
| Cantidades | `long` | `int` para mover, `long` para leer en NeoForge | `i64` |

1 mB son 81 droplets. Las cantidades de Fabric se quedan como están. Multiplica por 81 las capacidades, las cantidades de las recetas y los ritmos en mB, guarda droplets y divide solo para mostrar mB o enviarlos al mod del cliente. Un tanque que cuenta en mB pierde fluido al redondear: el frasco de vanilla tiene 27000 droplets, que no es un número entero de mB.
