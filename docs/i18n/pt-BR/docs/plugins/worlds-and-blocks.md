---
title: Mundos e blocos
description: Como encontrar mundos, ler e definir blocos e entidades de bloco, seções de chunk inteiras, sons e partículas.
---

# Mundos e blocos

Um plugin identifica um mundo por um handle `World`, um para cada dimensão carregada. As chamadas de bloco recebem um mundo e um `BlockPos` na região que faz a chamada, e os blocos são IDs de runtime de estados de bloco, como em [Geração de mundo](worldgen.md).

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell}

@plugin(id: "where", name: "Where", version: "0.1.0")
pub struct Where {
    join: Join
}

// Players who log in inside the Nether are told so.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let here = try ctx.player_location(player)
    let nether = try ctx.world_by_name(String("minecraft:the_nether"))
    if here.world == nether.raw {
        let name = try ctx.world_name(nether)
        try tell(ctx, player, Text.plain("You are in {name}"))
    }
}
```

O host busca mundos, e lê blocos e heightmaps dentro das chamadas dos provedores de [IA de mobs](providers.md#mob-ai) e de [combate](providers.md#combat) e nos [callbacks de blocos e entidades personalizados](registries.md#callbacks). Ainda não altera blocos, e todas as outras chamadas de bloco, chunk, som e partícula retornam `unsupported`.

## Mundos {#worlds}

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `world_by_name(name)` | O mundo carregado de um ID de dimensão, como `minecraft:the_nether`. | `not_found`. `wrong_phase` onde o host não tem lista de mundos. |
| `world_name(world)` | O ID de dimensão do mundo. Também funciona em chamadas de worldgen. | `stale_handle` para um mundo que não está carregado. |
| `world_top_y(world, x, z, heightmap)` | O Y acima do bloco mais alto de uma coluna, por um dos heightmaps do vanilla, `HEIGHTMAP_WORLD_SURFACE` e os outros. Dentro das chamadas `mob_ai` e `combat` e dos callbacks de blocos e entidades personalizados, a partir dos mesmos blocos que `block_get` lê. | `bad_argument` para `HEIGHTMAP_WORLD_SURFACE_WG` e `HEIGHTMAP_OCEAN_FLOOR_WG`, que só um chunk sendo gerado guarda. `out_of_region` para outro mundo ou uma coluna fora da região que chama. `not_found` onde o chunk da coluna não está totalmente carregado. `stale_handle` para um mundo que não está carregado. `unsupported` fora dessas chamadas. |
| `world_play_sound(world, sound, at, volume, pitch)` | Toca um evento de som para os jogadores ao alcance. Volume e tom normais são 1. | `unsupported`. |
| `world_particles(world, particle, at, spread, count, speed)` | Mostra partículas aos jogadores ao alcance, como `/particle` faz. | `unsupported`. |
| `world_create(name, settings)` | Cria ou carrega um mundo no namespace do plugin, pronto a partir do próximo tick. `settings` é um compound NBT: `dimension_type`, `generator`, `storage` e `seed`. Só na instância global. Exige o recurso e a capacidade `dynamic_worlds`. | `unsupported`. |
| `world_unload(world, save)` | Descarrega um mundo que o plugin criou, movendo antes os jogadores dele para o spawn do overworld. Exige `dynamic_worlds`. | `unsupported`. |

Um plugin não confiável só recebe a capacidade `dynamic_worlds` se o operador a conceder em `plugins/capabilities.toml`. Um plugin confiável a recebe ao pedir. Em qualquer caso, o host ainda não oferece o recurso.

## Blocos {#blocks}

As escritas recebem flags `BLOCK_UPDATE_*`, como o `setBlock` do vanilla. O valor usual é `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`. As escritas exigem `world_write`.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `block_get(world, pos)` | O estado de bloco em uma posição, dentro das chamadas `mob_ai` e `combat`: em `sense` como estava antes de qualquer entidade se mover neste tick, em `act` como está no início do turno do mob, com o que os turnos anteriores mudaram, e em `combat` como está no momento do golpe. Também nos callbacks de blocos e entidades personalizados, como está quando o callback roda. Acima e abaixo do mundo é `minecraft:void_air`. | `out_of_region` para outro mundo ou uma posição fora da região que chama. `not_found` onde o chunk dela não está totalmente carregado. `stale_handle` para um mundo que não está carregado. `unsupported` fora dessas chamadas. |
| `block_set(world, pos, state, flags)` | Define o estado de bloco em uma posição. | `unsupported`. |
| `blocks_read(world, box)` | Todos os estados em um `BlockBox`, incluindo os dois cantos, como `u32`s little-endian na ordem Y, depois Z, depois X, então X muda mais rápido. No máximo 4.096 blocos, como um cubo de 16 por 16 por 16. Dentro das chamadas `mob_ai` e `combat` e dos callbacks de blocos e entidades personalizados, cada bloco como `block_get` o lê. | `bad_argument` para mais de 4.096 blocos ou um lado invertido. `out_of_region` para outro mundo ou uma caixa que alcança um chunk fora da região que chama. `not_found`, sem ler nada, onde um chunk da caixa não está totalmente carregado. `stale_handle` para um mundo que não está carregado. `unsupported` fora dessas chamadas. |
| `blocks_write(world, box, states, flags)` | Define todos os estados em uma caixa, na mesma ordem. | `unsupported`. |
| `block_entity_nbt_read(world, pos)` | O NBT de uma entidade de bloco, como `/data get block` o mostra. | `unsupported`. |
| `block_entity_nbt_merge(world, pos, nbt)` | Mescla NBT em uma entidade de bloco, como `/data merge block` faz, e a envia aos clientes. | `unsupported`. |

## Chunks {#chunks}

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | Os estados e biomas de uma seção inteira, como uma `ChunkSection`. | `unsupported`. |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | Substitui uma seção inteira, recalcula a iluminação dela e a envia aos clientes. Exige `world_write`. | `unsupported`. |
| `chunk_at(world, chunk_x, chunk_z)` | O chunk nessas coordenadas de chunk, para ler o NBT dele. | `unsupported`. |
| `chunk_nbt_read(chunk)` | O NBT do chunk como o Anvil o salva, em um buffer temporário para `scratch_read`. | `unsupported`. |

Ainda não estão no host: `world_play_sound`, `world_particles`, `world_create`, `world_unload`, `block_set`, `blocks_write`, `block_entity_nbt_read`, `block_entity_nbt_merge`, `chunk_section_read`, `chunk_section_write`, `chunk_at`, `chunk_nbt_read`. Elas retornam `unsupported`.

Referência (em inglês): [world](../../../../../docs/plugins/api/world.md), [block](../../../../../docs/plugins/api/block.md).
