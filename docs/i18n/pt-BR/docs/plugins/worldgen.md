---
title: Geração de mundo
description: Como gerar o terreno de uma dimensão com um provedor de worldgen, uma seção de chunk por vez.
---

# Geração de mundo

Um provedor `"worldgen"` gera o terreno de uma dimensão. O servidor o chama nas suas threads de trabalho de chunks, uma vez por chunk e estágio, e o plugin lê e escreve o chunk uma seção de 16x16x16 por vez.

```calx
import calcite.{AbiError, WorldgenCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "slab")
pub struct Slab {
    terrain: Terrain
}

// Vanilla's runtime block-state ID for stone.
const STONE: u32 = 1

// The overworld is solid stone up to Y 0 and air above.
@override("worldgen", target: "minecraft:overworld", replace: true)
pub fn terrain(ctx: WorldgenCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    for y in stage.min_y / 16..0 {
        var section = try ctx.worldgen_section_read(y)
        for i in 0usize..4096 { section.states[i] = STONE }
        try ctx.worldgen_section_write(y, section)
    }
    return []
}
```

A reivindicação funciona como em [Provedores](providers.md): exige a capacidade `providers`, `replace: true` e um alvo que seja um ID de dimensão, como `minecraft:overworld`, ou `*` para todas as dimensões. A maior prioridade vence em uma dimensão, e o operador pode fixar uma em `plugins/overrides.toml`.

## Quando roda {#when-it-runs}

Um plugin recebe o recurso `worldgen`, e sua reivindicação funciona, quando todas estas condições valem:

- É um plugin nativo que o Calcite compila a partir do código-fonte com o SDK, que exporta a tabela de workers pela qual o host o chama.
- Está em `trusted-source-plugins` e não em `trusted-plugins`. Um plugin em `trusted-plugins` não o recebe, mesmo compilado a partir do código-fonte, e bibliotecas pré-compiladas e plugins WASM também não.
- O servidor não está gravando entradas nem reproduzindo uma gravação.

Sem o recurso, `provider_claim` falha com `unsupported` e o plugin não carrega. `@override` faz sua reivindicação enquanto o plugin carrega, com ou sem o recurso, então um provedor que deve ser opcional precisa de um registro próprio. Uma forma é colocar o provedor em um plugin à parte. Outra mantém um só plugin: implemente `Part` à mão, faça seu `part_target` chamar o `part_target` do provedor gerado só quando `has_feature(FEATURE_WORLDGEN)` for verdadeiro e encaminhe `part_call` para ele.

O provedor substitui o estágio `terrain` do vanilla, que preenche os estados de bloco. O vanilla ainda executa os outros estágios: os biomas antes dele e, depois dele, as regras de superfície, os carvers, as features e os mobs. O host ainda não chama o provedor nesses estágios.

As chamadas rodam em várias threads de trabalho ao mesmo tempo, então o provedor não deve guardar estado entre elas. Tudo de que um chunk precisa vem do estágio, da seed e das próprias seções do chunk. Uma chamada que falha ou gera uma falha grave conta para o limite de falhas do plugin e, depois que ele é desativado, a próxima reivindicação ou o vanilla gera os chunks seguintes.

## Chamadas {#calls}

Só um `WorldgenCtx` as tem. Chamadas pela ABI a partir de outro escopo, falham com `wrong_scope`. Em uma chamada de worldgen que não é um estágio de chunk, como a operação `spawn_position` ou uma operação de armazenamento de chunks quando o host passar a fazer essas chamadas, `worldgen_stage`, `worldgen_seed` e as duas chamadas de seção falham com `wrong_phase`.

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `worldgen_stage()` | Um `StageInfo`: o handle do mundo, o tipo de dimensão, `chunk_x`, `chunk_z`, o `min_y` e a `height` do mundo, e o `stage`. | |
| `worldgen_seed()` | Uma seed `u64` feita a partir da seed do mundo, do ID do plugin, do chunk e do estágio, a mesma toda vez que o chunk é gerado. | |
| `worldgen_section_read(section_y)` | Uma `ChunkSection`: 4096 IDs de estado de bloco no índice `(y * 16 + z) * 16 + x`, 64 IDs de bioma e a contagem de blocos que não são ar. `section_y` é o índice da seção, o Y do bloco dividido por 16. | `bad_argument` para uma seção fora do mundo. |
| `worldgen_section_write(section_y, section)` | Nada. O host recalcula `non_air`. | `bad_argument` para uma seção fora do mundo ou um ID de estado ou de bioma desconhecido. `bad_layout` se `states` ou `biomes` tiver o tamanho errado ou `reserved` não for 0. |
| `worldgen_heightmap_write(heightmap, heights)` | Nada. | `unsupported`. |
| `worldgen_add_entity(kind, at, nbt)` | Nada. | `unsupported`. |
| `worldgen_add_block_entity(pos, nbt)` | Nada. | `unsupported`. |
| `worldgen_density(function, x, y, z)` | A densidade em um bloco. | `unsupported`. |

Ainda não estão no host: `worldgen_heightmap_write`, `worldgen_add_entity`, `worldgen_add_block_entity`, `worldgen_density`. Elas retornam `unsupported`.

`world_name` também funciona em uma chamada de worldgen, para o mundo em `StageInfo`.

Referência (em inglês): [worldgen](../../../../../docs/plugins/api/worldgen.md), [o provedor `"worldgen"`](../../../../../docs/plugins/api/providers.md).
