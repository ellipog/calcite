---
title: Portar um mod do Fabric
description: Quais partes da Fabric API têm equivalente na API de plugins do Calcite e quais não têm, dos eventos e registros à comunicação em rede e ao armazenamento.
---

# Portar um mod do Fabric

O Calcite não carrega mods do Fabric. Como não foi escrito em Java, não há classes que um mod possa chamar ou que um mixin possa alterar. Para portar um mod, reescreva a parte do servidor como um plugin em Calx. Você pode reaproveitar a maioria dos arquivos do data pack, e os jogadores podem continuar usando o mod do Fabric no cliente se o plugin usar o mesmo protocolo que ele.

Se você já conhece a Fabric API, esta página ajuda a encontrar os equivalentes no Calcite. Os nomes do Fabric são os da Fabric API para Minecraft 26.4.1. Antes de começar, crie [seu primeiro plugin](first-plugin.md). Confira também a licença do mod, já que o port se baseia no código dele.

O [analisador de Fabric](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx) lista as chamadas à API do Fabric usadas pelo mod e seus equivalentes no Calcite.

## Escolha o tipo de plugin {#pick-the-kind-of-plugin}

| Se o mod… | Faça o port como… |
| --- | --- |
| Reage a eventos, adiciona comandos ou adiciona itens e blocos simples | Um plugin comum. Clientes vanilla podem entrar, e você também pode compilar o plugin para [WebAssembly](wasm.md). |
| Tem máquinas, redes, veículos ou menus com slots próprios | Um plugin com uma [instância live](live-instance.md), que mantém a memória entre chamadas e muda o mundo na hora. Só funciona em plugins nativos e exige a capacidade `live`. |
| Precisa do mod de cliente correspondente | Qualquer um dos dois tipos, com a capacidade `modded_clients`. Veja [Comunicação em rede](#networking). |

Um plugin comum não guarda nada na memória entre chamadas, então um campo estático ou um mapa do código Java vira um [registro salvo ou de sessão](data-and-config.md). As mudanças de um handler são aplicadas quando ele retorna. Se ele falhar, nenhuma delas é aplicada.

## Um port simples {#a-small-port}

Este código do Fabric conta os blocos que cada jogador quebra:

```java
static final AttachmentType<Integer> MINED = AttachmentRegistry.createPersistent(
    Identifier.fromNamespaceAndPath("miner", "mined"), Codec.INT);

public void onInitialize() {
    PlayerBlockBreakEvents.AFTER.register((level, player, pos, state, blockEntity) ->
        player.setAttached(MINED, player.getAttachedOrElse(MINED, 0) + 1));
}
```

No Calcite, o attachment vira um registro `@save` e o callback vira um handler `@on`:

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

O arquivo `plugin.toml` solicita as capacidades `events` e `persistence`. Um handler `Observe` roda depois de todos os outros, então consegue ver se algum deles cancelou a quebra do bloco. Nesse momento, o bloco costuma ainda estar no lugar.

O registro salvo é mantido quando o jogador morre. Nesse momento, o Fabric descarta o attachment, a menos que ele tenha sido criado com `copyOnDeath()`.

## Eventos {#events}

Um callback do Fabric que retorna `false` ou `InteractionResult.FAIL` vira um handler que chama `Event.cancel`. Ao contrário do que acontece com os callbacks do Fabric, um [evento](events.md) cancelado ainda chega aos handlers seguintes.

| Fabric API | Calcite |
| --- | --- |
| `ServerLifecycleEvents.SERVER_STARTED`, `SERVER_STOPPING` | `"server_started"`, `"server_stopping"` |
| `ServerLifecycleEvents.END_DATA_PACK_RELOAD` | `"datapack_reload"`, só se a recarga tiver dado certo |
| `ServerTickEvents.START_SERVER_TICK`, `END_SERVER_TICK` | `"tick_start"`, `"tick_end"`. Para executar uma tarefa a cada poucos ticks, use [`@every`](tasks-and-messages.md#tasks). |
| `ServerPlayConnectionEvents.JOIN`, `DISCONNECT` | `"player_join"`, `"player_quit"` |
| `ServerPlayerEvents.AFTER_RESPAWN` | `"player_respawn"`, logo antes de avisar o cliente, quando ainda dá para mudar o local de renascimento |
| `ServerMessageEvents.ALLOW_CHAT_MESSAGE` | `"player_chat"` |
| `UseBlockCallback`, `UseItemCallback`, `UseEntityCallback` | `"player_interact_block"`, `"player_use_item"`, `"player_interact_entity"` |
| `AttackBlockCallback`, `AttackEntityCallback` | `"player_attack_block"`, `"player_attack_entity"` |
| `PlayerBlockBreakEvents.BEFORE` | Para impedir a quebra, cancele `"player_break_check"`. Isso exige `protect_mining`. Use `"block_break"` para alterar os drops e a experiência. |
| `PlayerBlockBreakEvents.AFTER` | `"block_break"`, com um handler `Observe` para `AFTER`. Se você precisar que o bloco já tenha sido removido, use `"block_break_committed"`, que exige `action_audit`. |
| `ServerLivingEntityEvents.ALLOW_DAMAGE` | `"entity_damage"`, que também permite mudar a quantidade de dano |
| `ServerLivingEntityEvents.AFTER_DEATH` | `"entity_death"` para mobs, `"player_death"` para jogadores |
| `ServerEntityLevelChangeEvents.AFTER_PLAYER_CHANGE_LEVEL` | `"player_change_world"` |
| `ServerMobEffectEvents.ALLOW_ADD` | `"effect_apply"`, só para efeitos de itens consumidos, poções arremessáveis, nuvens de efeito e flechas com efeito |
| `ServerChunkEvents.CHUNK_LOAD`, `CHUNK_UNLOAD` | `"chunk_load"`, cujo campo `generated` cobre o caso de `CHUNK_GENERATE`, e `"chunk_unload"` |
| `ServerEntityEvents.EQUIPMENT_CHANGE` | `"player_equipment_changed"`, só para jogadores |

`ServerEntityEvents.ENTITY_LOAD` não tem equivalente exato. O evento `"entity_spawn"` é disparado para entidades novas, mas não para as que carregam junto com o chunk.

## Conteúdo e dados {#content-and-data}

| Fabric | Calcite |
| --- | --- |
| `Registry.register` para blocos, itens, tipos de entidade e fluidos | [`@block`, `@item`, `@entity` e `@fluid`](registries.md#example), ou `registry_register` para as demais chaves e registros |
| Sobrescrever métodos de `Block`, `Item` ou `Entity` | `template` ou `base` para o comportamento do vanilla e [callbacks](registries.md#callbacks) para o seu próprio comportamento |
| `FlammableBlockRegistry` | As chaves `ignite` e `burn` do bloco (Apenas para blocos próprios) |
| Receitas, tags, progressos e tabelas de saque em `data/` | Os mesmos arquivos em [`data/` do plugin](registries.md#in-a-data-pack) |
| Receitas adicionadas por código | [`recipe_register`](registries.md#recipes) |
| Mudar receitas do vanilla | [`data/`, `pack.mcmeta`](registries.md#changing-vanilla-recipes) |
| `LootTableEvents.MODIFY` | Adicione grupos ao carregar as tabelas com [`loot_table_add`](registries.md#loot-tables) |
| `LootTableEvents.MODIFY_DROPS` | `drops` em `"block_break"` e `"entity_death"`, ou um [provedor de `"loot"`](providers.md#loot) para as tabelas que ele cobre |
| `BiomeModifications.addSpawn` para um mob próprio | [`spawns`](entities.md#spawning-by-itself) na definição dele |
| `CommandRegistrationCallback` | [`@command`](commands-and-permissions.md) |
| `AttachmentRegistry`, `SavedData` | [`@save` e `@session`](data-and-config.md) para um jogador, uma entidade, um chunk, um mundo ou o plugin |
| Dados de uma entidade de bloco personalizada | [`BlockIdentity`](data-and-config.md#data-on-a-custom-block-entity), ou `live_block_entity_write` em uma instância live |
| Um arquivo ou uma biblioteca de configuração | [`@config`](data-and-config.md#config), com as configurações em `plugins/<id>/config.toml` |
| `Storage<T>` da Transfer API | Em uma instância live, use [`calcite.transfer`](live-instance.md#containers-and-stacks) para acessar o armazenamento de outro plugin e responda a `storage_read` e `storage_move` para oferecer o seu. [Unidades e nomes dos outros loaders](porting-neoforge.md#items-fluids-and-energy) |
| Uma API para outros mods | [Serviços](services.md) |

Por padrão, a pasta `data/` de um plugin carrega depois dos data packs do mundo e tem prioridade sobre eles. Os arquivos de um mod do Fabric carregam com prioridade menor que a desses data packs. Para manter essa ordem, defina [`below_world`](registries.md#in-a-data-pack) no arquivo `pack.mcmeta` do plugin.

Um cliente vanilla vê um bloco personalizado como o estado `shown` ou o modelo dele, e um item personalizado como sua `base`. Um item sem `base` exige um cliente com o mod. Veja [Clientes](registries.md#clients).

## Comunicação em rede {#networking}

Um mod de cliente continua funcionando se o plugin usar os mesmos canais e escrever os mesmos bytes. O Calcite não conhece os `StreamCodec` do mod, então o próprio plugin lê e escreve cada payload.

| Fabric API | Calcite |
| --- | --- |
| Ler e escrever campos (`FriendlyByteBuf`) | [`PayloadReader`, `PayloadWriter`](raw-packets.md#reading-and-writing-fields) |
| `PayloadTypeRegistry`, `ServerPlayNetworking.registerGlobalReceiver` | [`channel_register`](raw-packets.md#custom-payload-channels) e depois uma chamada de mensagem por payload |
| `ServerPlayNetworking.send` | `custom_payload_send` |
| `ServerConfigurationNetworking` | [`config_task_register`](raw-packets.md#configuration-tasks) |
| Sincronização de registros | O Calcite não envia esses dados automaticamente. Informe os números do cliente em [`registry_remap`](raw-packets.md#registry-remapping). |
| `DynamicRegistries.registerSynced` | [`pack_registry_send`](raw-packets.md#data-pack-registries) |

O payload chega ao escopo net, onde o plugin não pode mexer no mundo. Encaminhe o payload para a região do jogador com [`message_send`](tasks-and-messages.md#messages). Enquanto uma tarefa de configuração do plugin estiver rodando, os payloads do plugin vão para essa tarefa. Durante o jogo, uma [instância live](live-instance.md#clients-with-the-mod) recebe diretamente os payloads do próprio namespace.

## Mixins {#mixins}

O Calcite não tem mixins. Veja para que serve o mixin e tente estas opções na ordem:

1. Um [evento](events.md) que permita cancelar ou alterar a ação.
2. Um [provedor](providers.md) que encapsule ou substitua um sistema inteiro, como combate, IA de mobs, regras de blocos, fluidos, surgimento de criaturas, comércio ou geração do mundo.
3. Uma [instância live](live-instance.md) que o servidor consulta antes de processar os cliques.

Se nenhuma dessas opções permitir a mudança, [abra uma issue](https://github.com/ellipog/calcite/issues) e explique o que o mod muda e quando. É possível adicionar eventos e funções sem quebrar outros plugins.

## O que não tem equivalente {#without-a-counterpart}

- O Calcite não permite adicionar elementos a biomas existentes por código como faz `BiomeModifications.addFeature`. Inclua o arquivo completo do bioma em `data/`.
- Um plugin não pode usar uma biblioteca Java, e outros mods do Fabric não podem chamar o plugin.
