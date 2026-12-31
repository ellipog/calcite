---
title: Portar um mod do NeoForge ou Forge
description: Quais equivalentes os eventos, registros e capabilities do NeoForge e do Forge têm na API de plugins do Calcite, e como converter unidades de fluidos e energia.
---

# Portar um mod do NeoForge ou Forge

Leia primeiro [Portar um mod do Fabric](porting-fabric.md). Como escolher o tipo de plugin, a rede, os mixins e o que não tem equivalente são iguais aqui. Esta página traz os nomes que mudam e o [armazenamento](#items-fluids-and-energy) para os três loaders. Os nomes são os do Minecraft 26.4.

O [analisador](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx) lista as classes do NeoForge ou do Forge que um mod usa e seus equivalentes no Calcite.

## Eventos {#events}

Um handler que cancela vira um que chama `Event.cancel`, quando o [evento](events.md) pode ser cancelado. O nome do Forge fica entre parênteses quando é diferente.

| NeoForge (Forge) | Calcite |
| --- | --- |
| `ServerStartedEvent`, `ServerStoppingEvent` | `"server_started"`, `"server_stopping"` |
| `ServerTickEvent` (`TickEvent.ServerTickEvent`) | `"tick_start"`, `"tick_end"` ou [`@every`](tasks-and-messages.md#tasks) |
| `PlayerLoggedInEvent`, `PlayerLoggedOutEvent` | `"player_join"`, `"player_quit"` |
| `PlayerRespawnEvent`, `PlayerChangedDimensionEvent` | `"player_respawn"`, `"player_change_world"` |
| `ServerChatEvent` | `"player_chat"`, que não pode mudar a mensagem |
| `RightClickBlock`, `RightClickItem`, `EntityInteract` (`EntityInteractSpecific`) | `"player_interact_block"`, `"player_use_item"`, `"player_interact_entity"` |
| `LeftClickBlock`, `AttackEntityEvent` | `"player_attack_block"`, só no início de um clique, e `"player_attack_entity"` |
| `EntityPlaceEvent` | `"block_place"`, para jogadores |
| `BreakBlockEvent` (`BlockEvent.BreakEvent`) | `"player_break_check"`, que precisa de `protect_mining` |
| `BlockDropsEvent` (`setExpToDrop`) | `drops` e `xp` em `"block_break"`, para jogadores. Para não soltar nada, esvazie-os: cancelar desfaz a quebra. O que já apareceu em parte, como o conteúdo de um baú, não pode ser mudado. |
| `LivingIncomingDamageEvent` (`LivingAttackEvent`, `LivingHurtEvent`) | `"entity_damage"`, antes de escudos e armadura, então `amount` não mostra se o golpe mata. Não chega para golpes que o alvo ignora. |
| `LivingDeathEvent`, `LivingDropsEvent` | `"entity_death"`, `"player_death"` e seus `drops`. Para impedir uma morte, cancele `"entity_damage"`. |
| `EntityJoinLevelEvent` | `"entity_spawn"`, mas não para entidades que carregam com seu chunk |
| `RegisterCommandsEvent` | [`@command`](commands-and-permissions.md) |

## Conteúdo e dados {#content-and-data}

| NeoForge (Forge) | Calcite |
| --- | --- |
| `DeferredRegister` | [`@block`, `@item`, `@entity` e `@fluid`](registries.md#example), ou `registry_register` |
| `AttachmentType` (`AttachCapabilitiesEvent`) | [`@save` e `@session`](data-and-config.md) |
| Capabilities próprias | [Serviços](services.md) |
| `ModConfigSpec` (`ForgeConfigSpec`) | [`@config`](data-and-config.md#config) |
| Modificadores globais de saque | [`loot_table_add`](registries.md#loot-tables) para adicionar grupos, um [provedor de `"loot"`](providers.md#loot) para as tabelas que ele cobre, ou os `drops` acima |
| Modificadores de bioma | [`spawns`](entities.md#spawning-by-itself) para um mob próprio. Para o resto, inclua o arquivo completo do bioma em `data/`. |
| Data maps | Nenhum, exceto para `Flammable`: as chaves `ignite` e `burn` de um bloco seu |
| `RegisterPayloadHandlersEvent` (`SimpleChannel`) | [`channel_register`](raw-packets.md#custom-payload-channels) |

## Itens, fluidos e energia {#items-fluids-and-energy}

Em uma [instância live](live-instance.md#containers-and-stacks), `calcite.transfer` alcança o armazenamento de outros plugins:

| Fabric | NeoForge | Forge | Calcite |
| --- | --- | --- | --- |
| `Storage<ItemVariant>` | `ResourceHandler<ItemResource>` | `IItemHandler` | `ItemStorage` |
| `Storage<FluidVariant>` | `ResourceHandler<FluidResource>` | `IFluidHandler` | `FluidStorage` |
| `EnergyStorage` do Team Reborn | `EnergyHandler` | `IEnergyStorage` | `EnergyStorage` |
| `SlottedStorage` | `index` | `slot` | `slot(n)` |
| `ContainerItemContext` | `ItemAccess` | Capabilities de uma pilha | `HeldItems`, `HeldFluids`, `HeldEnergy` |
| `Transaction` | `Transaction` | `simulate` | `simulate`, `move_to` |
| `EntityApiLookup` | `EntityCapability` | Capabilities de uma entidade | Nenhum |

- Nada é revertido. `move_to` testa antes as duas pontas e devolve o que sobra. Não mova de novo o que está em `unconfirmed`, pois pode ter chegado.
- Cada chamada retorna o que foi movido. `insertItem` do Forge retorna o que não coube.
- `HeldItems`, `HeldFluids` e `HeldEnergy` só mudam o próprio `stack`. Coloque-o de volta no slot logo depois, ou o que foi movido se perde ou fica duplicado.
- `ItemStorage` dá `not_found` para baús, fornalhas e outros contêineres do vanilla. Use `live_container`, `live_container_read` e `live_container_set` para eles.
- Para oferecer seu próprio armazenamento, defina [`storage: 1b`](live-instance.md#containers-and-stacks) na definição. Responda a `storage_read` e `storage_move` para um bloco, ou a `item_storage_read` e `item_storage_move` para um item.

### Unidades {#units}

| | Fabric | NeoForge, Forge | Calcite |
| --- | --- | --- | --- |
| Balde | 81000 droplets | 1000 mB | 81000 droplets |
| Energia | 1 E | 1 FE | 1 |
| Quantidades | `long` | `int` para mover, `long` para ler no NeoForge | `i64` |

1 mB são 81 droplets. As quantidades do Fabric ficam como estão. Multiplique por 81 as capacidades, as quantidades das receitas e as taxas em mB, guarde droplets e divida só para mostrar mB ou enviá-los ao mod do cliente. Um tanque que conta em mB perde fluido no arredondamento: o frasco do vanilla tem 27000 droplets, que não é um número inteiro de mB.
