---
title: Entidades
description: Como ler a posição, o movimento e o estado das entidades, e criá-las, movê-las, causar dano a elas e alterá-las.
---

# Entidades

Um plugin identifica uma entidade por um handle `Entity` e a lê como um `EntitySnapshot`. As chamadas de entidade rodam em uma região e funcionam com as entidades dessa região.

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

Eventos regionais, tarefas que acompanham um jogador e comandos regionais podem consultar entidades locais e enfileirar alterações com `world_write`. A leitura não mostra alterações pendentes. As alterações são aplicadas em ordem no fim da etapa e descartadas se a chamada falhar. A [IA de mobs](providers.md#mob-ai) e o [combate](providers.md#combat) mantêm suas regras.

## Snapshots {#snapshots}

`entity_snapshot(entity)` retorna um `EntitySnapshot`:

| Campo | Contém |
| --- | --- |
| `entity` | O handle da entidade. |
| `kind` | A entrada do tipo de entidade no registro, para `id_name`. |
| `uuid_most`, `uuid_least` | O UUID. |
| `x`, `y`, `z` | A posição. |
| `vx`, `vy`, `vz` | O movimento, em blocos por tick. |
| `yaw`, `pitch` | Para onde a entidade está virada. |
| `health` | A vida, ou 0 para uma entidade que não é viva. |
| `flags` | 1 no chão, 2 agachada, 4 correndo, 8 pegando fogo, 16 invisível, 32 brilhando, 64 viva, 128 um jogador. |

A chamada falha com `stale_handle` para uma entidade que não encontra e com `out_of_region` para uma em outra região.

## Chamadas {#calls}

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `entity_snapshot(entity)` | Lê a entidade, como acima. | `stale_handle`, `out_of_region`. |
| `entities_in_box(world, box)` | Jogadores por ordem de entrada, depois as outras entidades por ID. | `out_of_region`, `bad_argument`. |
| `entity_spawn(world, kind, at, nbt)` | Enfileira a invocação na região e retorna seu handle. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_remove(entity)` | Remove uma entidade que não seja um jogador sem matá-la nem soltar itens. | `denied`, `stale_handle`, `out_of_region`. |
| `entity_teleport(entity, to)` | Teletransporta uma entidade local. Se um jogador sai da região, a transferência passa pela barreira. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_set_velocity(entity, velocity)` | Define a velocidade. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_damage(entity, amount, source, attacker)` | Causa dano conforme as regras do servidor. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_heal(entity, amount)` | Cura até a vida máxima. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | Aplica um efeito. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_remove_effect(entity, effect)` | Remove um efeito. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_nbt_read(entity)` | O NBT da entidade, como `/data get entity` o mostra. | `stale_handle`, `out_of_region`. |
| `entity_nbt_merge(entity, nbt)` | Mescla NBT na entidade, como `/data merge entity` faz. Exige `world_write`. | `stale_handle`, `out_of_region`, `denied`. |

A leitura inclui o NBT de jogadores e as chaves mantidas por entidades personalizadas. A mesclagem preserva o UUID da entidade e, assim como o comando, não pode alterar jogadores. Seletores aceitam tipos registrados, por exemplo `@e[type=my_plugin:wisp]`. Uma chave mantida com o mesmo nome de um campo de dados personalizado fornece o valor do campo se for compatível com seu codec.

## Tipos de entidade personalizados {#custom-entity-types}

Um tipo de entidade que um plugin [registra](registries.md) é criado por `entity_spawn`, e por `/summon` quando é `summonable`. A entidade dele tem uma posição, uma rotação, tags e o resto que toda entidade tem, no tamanho do tipo, que pode ser 0 por 0. Ela ainda não se move sozinha. Ao ser salva, ela mantém cada chave que o servidor não lê, como as do próprio plugin. Uma salva cujo plugin não está carregado é descartada quando o chunk dela carrega, como o vanilla descarta uma entidade de um tipo que não conhece.

Um cliente que conhece o tipo personalizado pelo seu [remapeamento](raw-packets.md#registry-remapping) recebe esse tipo. Os demais recebem o `template` do vanilla em `add_entity`, ou não recebem a entidade se ele for omitido. Sem `modded_clients`, `width`, `height` e `eye_height` devem coincidir com os do modelo, ou o registro retorna `bad_argument`. Um slot de `data` dentro do modelo deve usar o mesmo serializador naquele índice; slots além do modelo não são enviados a clientes vanilla. Os salvamentos mantêm o ID do tipo personalizado.

Referência (em inglês): [entity](../../../../../docs/plugins/api/entity.md).
