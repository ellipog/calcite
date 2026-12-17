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

O host encontra entidades de jogadores por meio de `player_entity`, e mobs só nas chamadas de um [provedor de IA de mobs](providers.md#mob-ai) e de um [provedor de combate](providers.md#combat), que os veem como diz essa seção. Além de `entity_snapshot`, essas chamadas têm `entities_in_box`, e `act` tem `entity_set_velocity`, `entity_damage`, `entity_heal`, `entity_add_effect` e `entity_remove_effect` para o próprio mob. A chamada de um comando tem `entity_spawn`. As demais retornam `unsupported`.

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

A chamada falha com `stale_handle` para uma entidade que não encontra e com `out_of_region` para uma em outra região. O handle de um mob fora das chamadas de IA de mobs retorna `unsupported`.

## Chamadas {#calls}

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `entity_snapshot(entity)` | Lê a entidade, como acima. | `stale_handle`, `out_of_region`. |
| `entities_in_box(world, box)` | Um snapshot de cada entidade cuja posição está em um `BlockBox`, em uma ordem fixa: os jogadores e depois os mobs como estavam quando as chamadas `sense` do tick começaram, ou nas chamadas de combate como diz [Combate](providers.md#combat). Só nas chamadas de IA de mobs e de combate. | `unsupported` nos outros casos. |
| `entity_spawn(world, kind, at, nbt)` | Cria uma entidade de um tipo vanilla ou [personalizado](#custom-entity-types), como `/summon` faz, quando a chamada retorna, e a retorna. Ela recebe o ID e o UUID na chamada, na ordem em que `/summon` os receberia, e as partes de um dragão do Ender recebem os seguintes. Uma montaria ou um cavaleiro que `/summon` adiciona com ela, como os de um jóquei-aranha, recebe os seus depois das outras entidades que a chamada cria. `nbt` é NBT extra da entidade, ou vazio. Exige `world_write`. Só na chamada de um comando. Uma chamada que falha não cria nada. | `out_of_region` para uma posição em outro mundo ou fora da região da chamada; `wrong_scope` na chamada de um comando global; `denied` para um tipo que não pode ser invocado, ou, no pacífico, um que `/summon` recusa ali; `bad_argument` para uma posição fora do mundo ou um NBT que não é um compound ou tem `Passengers`; `bad_layout` para um `nbt` que não pode ser lido; `wrong_phase` fora da chamada de um comando. |
| `entity_remove(entity)` | Remove a entidade sem matá-la, então ela não deixa cair nada. Exige `world_write`. | `unsupported`. |
| `entity_teleport(entity, to)` | Move a entidade para um `Location`, passando-a para outra região se o destino estiver lá. Exige `world_write`. | `unsupported`. |
| `entity_set_velocity(entity, velocity)` | Define o movimento, em blocos por tick. Exige `world_write`. Só para o mob que age no `act` de um provedor de IA de mobs, aplicado com as outras ordens dele. | `wrong_phase` em `sense`, `denied` para outra entidade e `unsupported` fora das chamadas de IA de mobs. |
| `entity_damage(entity, amount, source, attacker)` | Causa dano à entidade pelas regras do vanilla e de qualquer provedor de combate, como `/damage` faz. `source` é um tipo de dano, `attacker` um mob ou nenhum. Exige `world_write`. Só para o mob que age no `act` de um provedor de IA de mobs, aplicado quando a chamada retorna, com `attacker` um mob da região dele ou o próprio mob. | `bad_argument` para uma quantidade abaixo de 0 ou não finita, um `source` que não é um tipo de dano, ou um atacante que é um jogador ou um animal domesticado ou cavalo com dono; `stale_handle` ou `out_of_region` para o atacante; `wrong_phase` em `sense`, `denied` para outra entidade e `unsupported` fora das chamadas de IA de mobs. |
| `entity_heal(entity, amount)` | Cura uma entidade viva, até a vida máxima dela. Exige `world_write`. Só para o mob que age no `act` de um provedor de IA de mobs, aplicado quando a chamada retorna. | `bad_argument` para uma quantidade abaixo de 0 ou não finita; `wrong_phase` em `sense`, `denied` para outra entidade e `unsupported` fora das chamadas de IA de mobs. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | Dá a uma entidade viva um efeito de mob por `duration` ticks (-1 para sempre), como `/effect give` faz. `flags`: 1 ambiente, 2 mostrar partículas, 4 mostrar ícone. Exige `world_write`. Só para o mob que age no `act` de um provedor de IA de mobs, aplicado quando a chamada retorna. | `bad_argument` para um `effect` que não é um efeito de mob, uma `duration` de 0 ou abaixo de -1, um `amplifier` fora de 0 a 255 ou outros bits em `flags`; `wrong_phase` em `sense`, `denied` para outra entidade e `unsupported` fora das chamadas de IA de mobs. |
| `entity_remove_effect(entity, effect)` | Tira um efeito de mob de uma entidade viva. Exige `world_write`. Só para o mob que age no `act` de um provedor de IA de mobs, aplicado quando a chamada retorna. | `bad_argument` para um `effect` que não é um efeito de mob; `wrong_phase` em `sense`, `denied` para outra entidade e `unsupported` fora das chamadas de IA de mobs. |
| `entity_nbt_read(entity)` | O NBT da entidade, como `/data get entity` o mostra. | `unsupported`. |
| `entity_nbt_merge(entity, nbt)` | Mescla NBT na entidade, como `/data merge entity` faz. Exige `world_write`. | `unsupported`. |

Ainda não estão no host: `entity_remove`, `entity_teleport`, `entity_nbt_read`, `entity_nbt_merge`. Elas retornam `unsupported`.

## Tipos de entidade personalizados {#custom-entity-types}

Um tipo de entidade que um plugin [registra](registries.md) é criado por `entity_spawn`, e por `/summon` quando é `summonable`. A entidade dele tem uma posição, uma rotação, tags e o resto que toda entidade tem, no tamanho do tipo, que pode ser 0 por 0. Ela ainda não se move sozinha. Ao ser salva, ela mantém cada chave que o servidor não lê, como as do próprio plugin. Uma salva cujo plugin não está carregado é descartada quando o chunk dela carrega, como o vanilla descarta uma entidade de um tipo que não conhece.

Um cliente que conhece o tipo personalizado pelo seu [remapeamento](raw-packets.md#registry-remapping) recebe esse tipo. Os demais recebem o `template` do vanilla em `add_entity`, ou não recebem a entidade se ele for omitido. Sem `modded_clients`, `width`, `height` e `eye_height` devem coincidir com os do modelo, ou o registro retorna `bad_argument`. Um slot de `data` dentro do modelo deve usar o mesmo serializador naquele índice; slots além do modelo não são enviados a clientes vanilla. Os salvamentos mantêm o ID do tipo personalizado.

Referência (em inglês): [entity](../../../../../docs/plugins/api/entity.md).
