---
title: Geração de mundo
description: Como gerar uma dimensão com um plugin, de apenas o terreno até um gerador completo.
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

A reivindicação funciona como em [Provedores](providers.md): exige a capacidade `providers` e um alvo que seja um ID de dimensão, como `minecraft:overworld`, ou `*` para todas as dimensões. Também exige `replace: true`, a menos que seja um wrapper de estágios. A maior prioridade vence em uma dimensão, e o operador pode fixar uma em `plugins/overrides.toml`. Sem `stages:`, a reivindicação cobre só o estágio `terrain`, que preenche os estados de bloco, e não pode ser um wrapper.

`stages:` escolhe o que a reivindicação cobre, como uma máscara: `1 << stage` para cada [`WorldgenStage`](../../../../../docs/plugins/api/types.md#worldgenstage), 128 para o ponto de nascimento, 256 para a busca de estruturas, 512 para a de biomas e 1024 para as alturas base. `stages: 36` cobre `terrain` e `features`. Omita `replace: true` para usar um wrapper nos estágios de chunk. Com `stages:`, `@override` se registra com `worldgen_claim` em vez de `provider_claim`. `worldgen_claim` falha com `bad_argument` para uma máscara vazia, um bit desconhecido ou um alvo que não é `*` nem um ID com namespace, com `conflict` quando o plugin já reivindica um dos estágios para o alvo, e com `wrong_phase` depois do carregamento.

## Quando roda {#when-it-runs}

Provedores nativos precisam ser compilados a partir do código-fonte pelo servidor, com `compile-source-plugins=true` e o ID em `trusted-source-plugins`, não em `trusted-plugins`. Uma biblioteca nativa pré-compilada não consegue gerar terreno. Um provedor WASM não precisa de nenhuma das duas configurações. A gravação guarda o terreno aplicado; a reprodução lê esses resultados sem chamar o provedor.

Sem o recurso, `provider_claim` falha com `unsupported` e o plugin não carrega. `@override` faz sua reivindicação enquanto o plugin carrega, com ou sem o recurso, então um provedor que deve ser opcional precisa de um registro próprio. Uma forma é colocar o provedor em um plugin à parte. Outra mantém um só plugin: implemente `Part` à mão, faça seu `part_target` chamar o `part_target` do provedor gerado só quando `has_feature(FEATURE_WORLDGEN)` for verdadeiro e encaminhe `part_call` para ele.

Um wrapper de `initial_mobs` pode manter ou suprimir a geração de mobs do vanilla e adicionar entidades com `worldgen_add_entity`, mas não pode inspecionar nem alterar os mobs do vanilla. O vanilla ainda gera seus mobs depois da iluminação. As entidades do provedor usam os IDs e as seeds normais. A reprodução usa a decisão e as entidades gravadas.

Na máscara de estágios, as regras de superfície e a escavação formam um único estágio, `surface_and_carvers`, a menos que um plugin reivindique `carvers`. Nesse caso, `surface_and_carvers` aplica apenas as regras de superfície e `carvers` roda depois. Um wrapper que apenas delega ao vanilla deve gerar um chunk idêntico ao do vanilla.

O ponto de nascimento, a busca de estruturas e de biomas e as alturas base só aceitam substituições. Uma máscara de wrapper que inclua qualquer uma dessas operações retorna `bad_argument`.

Para `structure_starts`, uma substituição retorna por `invocation_output` uma lista NBT de inícios de estruturas no formato de salvamento. Um início inválido descarta todo o resultado e gera um aviso. O vanilla só é usado se for solicitado explicitamente. A reprodução usa o resultado gravado sem chamar o provedor, e os inícios são recarregados sem alterações do mundo salvo.

As chamadas rodam em várias threads de trabalho ao mesmo tempo, então o provedor não deve guardar estado entre elas. Tudo de que um chunk precisa vem do estágio, da seed e das próprias seções do chunk. Uma chamada que falha ou gera uma falha grave conta para o limite de falhas do plugin e, depois que ele é desativado, a próxima reivindicação ou o vanilla gera os chunks seguintes.

## Um gerador completo {#a-whole-generator}

`@generator` faz do plugin o gerador de uma dimensão. O vanilla não faz nada nos estágios que ele indica. Se um estágio falha, o chunk não é gerado, e o vanilla não assume o lugar dele. Ele se registra com `worldgen_generator` enquanto o plugin carrega.

```calx
import calcite.{AbiError, BlockPos, GlobalCtx, PROVIDER_WORLDGEN_OP_STAGE, VANILLA_PART_FEATURES, WORLDGEN_STAGE_FEATURES, WORLDGEN_STAGE_TERRAIN, WorldgenCtx}
import calcite.attrs.{generator, plugin}

@plugin(id: "plateau")
pub struct Plateau {
    generator: Generate
}

const STONE: u32 = 1

// The height of the land, which a world keeps from the day it's made.
pub fn settings(_ctx: GlobalCtx) -> List<u8> ! AbiError { return [80] }

// Structure starts, terrain, surface and carvers, features, and the spawn position: 1 + 4 + 8 + 32 + 128.
@generator(target: "minecraft:overworld", version: "1", stages: 173, settings: "settings")
pub fn generate(ctx: WorldgenCtx, op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let top = i32((try ctx.worldgen_config())[0])
    if op != PROVIDER_WORLDGEN_OP_STAGE { return BlockPos { x: 0, y: top, z: 0 }.encode() }
    let info = try ctx.worldgen_stage()
    if info.stage == WORLDGEN_STAGE_TERRAIN {
        for y in info.min_y / 16..top / 16 {
            var section = try ctx.worldgen_section_read(y)
            for i in 0usize..4096 { section.states[i] = STONE }
            try ctx.worldgen_section_write(y, section)
        }
    }
    if info.stage == WORLDGEN_STAGE_FEATURES { try ctx.worldgen_place_vanilla(VANILLA_PART_FEATURES) }
    return []
}
```

`stages` é a soma de `1 << stage` para cada estágio e destas operações:

| Bit | Valor | O que abrange |
| --- | --- | --- |
| 0 | 1 | `structure_starts` |
| 1 | 2 | `biomes` |
| 2 | 4 | `terrain` |
| 3 | 8 | `surface_and_carvers` |
| 5 | 32 | `features` |
| 6 | 64 | `initial_mobs` |
| 7 | 128 | O ponto de nascimento |
| 8 | 256 | `/locate structure` |
| 9 | 512 | `/locate biome` |
| 10 | 1024 | As alturas base |
| 11 | 2048 | `carvers` |

O vanilla faz os estágios que ficam fora da máscara. Se `initial_mobs` falha, o chunk é concluído sem seus primeiros mobs. Uma chamada de `/locate` que falha não encontra nada.

O vanilla ajusta ao chão as estruturas que distribui. Reivindique as alturas base quando o terreno não for o do vanilla; caso contrário, as vilas ficam na altura que o terreno do vanilla teria. `/place structure`, e `/locate structure` sem uma reivindicação, continuam usando as alturas do vanilla.

### O que um mundo lembra {#what-a-world-remembers}

Na primeira vez que um mundo abre com um gerador, ele salva o plugin do gerador, a `version`, os estágios e as configurações em `data/calcite/generator.dat`, na pasta da dimensão. Um mundo que já existia também recebe o arquivo, e os chunks antigos ficam como estão.

O servidor não inicia se o plugin faltar ou se a `version` ou os estágios forem diferentes dos do arquivo, porque os chunks novos não combinariam com os antigos. Instale a versão com que o mundo foi criado ou apague o arquivo para aceitar a nova. As configurações salvas têm prioridade sobre as do plugin. `settings` só dá configurações a um mundo que não tenha nenhuma, e uma diferença é registrada no log.

Mude `version` sempre que a mesma seed e as mesmas configurações forem gerar outros chunks.

### Trabalho que abrange muitos chunks {#work-that-covers-many-chunks}

Os chunks são gerados em qualquer ordem e em várias threads. Tudo que for maior que um chunk, como rios ou montanhas erodidas, precisa sair igual, seja qual for o chunk que peça primeiro. Calcule para uma área fixa a partir da seed e da posição da área e compartilhe com `worldgen_cache_put`. O cache serve só para ganhar velocidade e guarda 256 MiB por plugin: um valor pode sumir a qualquer momento, então chaves iguais devem dar sempre bytes iguais. A primeira chamada que não encontra uma chave calcula o valor, e as outras que a pedem esperam em `worldgen_cache_get` até que ele seja guardado ou essa chamada termine. Não peça uma chave cujo valor você não vai guardar.

Um estágio tem 500 ms, e o chunk que preenche o cache pode precisar de mais. Aumente `worldgen-budget-ms` para o plugin em [`plugins/capabilities.toml`](capabilities-and-budgets.md): por padrão, cinco chamadas que esgotem o tempo em um minuto desativam o plugin, e um mundo com o gerador desativado não cria chunks novos. Uma compilação WASM também tem só 2 milhões de instruções para cada milissegundo do orçamento, que código pesado pode esgotar várias vezes antes.

`features` também pode ler e alterar os oito chunks ao redor do seu. O terreno e as cavernas ali estão sempre prontos, mas talvez não os próprios elementos deles. Nos outros estágios, use o cache ou calcule de novo a parte do vizinho.

O módulo [`calcite.noise`](https://github.com/ellipog/calcite/blob/main/plugins/sdk/noise.calx) tem ruído Perlin, simplex e celular, oitavas com cristas e colinas arredondadas, distorção, splines, seeds e hashes, e `Grid`, um quadrado de alturas que pode ser compartilhado pelo cache. Os resultados são iguais em todas as plataformas e no WASM.

### Dados guardados com um chunk {#data-kept-with-a-chunk}

`keep_with_chunk(ctx, record)` guarda um registro `@save(per: Owner.Chunk)` enquanto o chunk é gerado, a partir de `terrain`, e `kept_with_chunk<T>(ctx, chunk_x, chunk_z)` o lê em um estágio posterior. Quando o chunk está no mundo, ele é o registro salvo do chunk, e `T.of(ctx, chunk)` o lê a partir do evento `chunk_load`. As duas funções estão em `calcite.kit`.

[Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md) (em inglês) é um gerador de todo o mundo normal que usa tudo isso.

## Cache do worker {#worker-cache}

Ative `init` (3) com `provider_claim_ops(claim, 9)` no carregamento, ou `init` e `shutdown` (4) com a máscara `25`. Isso vale apenas para reivindicações de chunks; nada muda para o ponto de nascimento e a busca de estruturas. `init` recebe a semente bruta, Y mínimo, altura e ID do mundo. Retorne até 64 KiB com `invocation_output`. As etapas leem esses bytes após o ID da operação em `invocation_input`. O host mantém o cache imutável por reivindicação e cópia do worker.

Gere os mesmos bytes para as mesmas entradas. Não guarde estado em globais nativas nem na memória WASM. Os hooks não têm chunk, RNG da etapa nem relógio do servidor. O cache pode ser reconstruído após um período ocioso. `shutdown` recebe seus bytes quando a cópia é descartada normalmente. O replay lê o terreno gravado sem executar os hooks.

## Chamadas {#calls}

Só um `WorldgenCtx` as tem. Chamadas pela ABI a partir de outro escopo, falham com `wrong_scope`. Em uma chamada de worldgen que não é um estágio de chunk, como a operação `spawn_position`, as chamadas do estágio de chunk falham com `wrong_phase`.

| Chamada | Retorna | Regras e erros |
| --- | --- | --- |
| `worldgen_stage()` | Um `StageInfo`: o handle do mundo, o tipo de dimensão, `chunk_x`, `chunk_z`, o `min_y` e a `height` do mundo, e o `stage`. | |
| `worldgen_seed()` | Uma seed `u64` feita a partir da seed do mundo, do ID do plugin, do chunk e do estágio, a mesma toda vez que o chunk é gerado. | |
| `worldgen_raw_seed()` | A seed original do mundo (`i64`). As dimensões do Vanilla a compartilham; mundos dinâmicos usam a seed de `world_create`. | |
| `worldgen_section_read(section_y)` | Uma `ChunkSection`: 4096 IDs de estado de bloco no índice `(y * 16 + z) * 16 + x`, 64 IDs de bioma e a contagem de blocos que não são ar. `section_y` é o índice da seção, o Y do bloco dividido por 16. | `bad_argument` para uma seção fora do mundo. |
| `worldgen_section_write(section_y, section)` | Nada. O host recalcula `non_air`. | `bad_argument` para uma seção fora do mundo ou um ID de estado ou de bioma desconhecido. `bad_layout` se `states` ou `biomes` tiver o tamanho errado ou `reserved` não for 0. |
| `worldgen_heightmap_write(heightmap, heights)` | Nada. | 256 alturas `i32` little-endian do primeiro bloco livre, na ordem `z * 16 + x`, de `min_y` a `min_y + height`, inclusive. |
| `worldgen_add_entity(kind, at, nbt)` | Nada. | A posição deve ficar dentro do chunk. O NBT adicional é vazio ou um composto sem nome e sem passageiros. O host define o tipo e a posição. |
| `worldgen_add_block_entity(pos, nbt)` | Nada. | Um composto sem nome com um `id` conhecido de entidade de bloco. O host usa a posição indicada e só mantém o resultado se o terreno final contiver ali um bloco compatível. |
| `worldgen_density(function, x, y, z)` | A densidade em um bloco. | Resolva a função em `REGISTRY_DENSITY_FUNCTION` com `id_resolve` durante a etapa. A amostragem usa a semente e os datapacks da dimensão em geração, sem consumir números aleatórios da etapa. |
| `worldgen_config()` | As configurações do gerador neste mundo. | `unsupported` para uma reivindicação que não é um `@generator`. |
| `worldgen_cache_get(key)`, `worldgen_cache_put(key, value)` | Bytes compartilhados pelas threads da reivindicação neste mundo. Uma chave tem até 64 bytes e um valor até 16 MiB. | `not_found` para uma chave que não existe. |
| `worldgen_block_get(pos)`, `worldgen_section_read_at(chunk_x, section_y, chunk_z)` | O estado de um bloco, ou uma seção. | `out_of_region` fora do chunk ou, em `features`, fora dos oito ao redor dele. |
| `worldgen_block_set(pos, state, flags)` | Nada. | Só funciona em `features`. |
| `worldgen_schedule_tick(pos, target, priority)` | Nada. O bloco ou fluido recebe o tick quando o chunk está carregado. | |
| `worldgen_place_vanilla(parts)` | Nada. O vanilla coloca os elementos dos biomas, as peças das estruturas ou a sua escavação sobre o resultado do estágio. | `conflict` para uma parte que já rodou. `wrong_phase` para a escavação fora de `surface_and_carvers` e para o restante fora de `features`. |
| `worldgen_place_feature(id, pos, seed)` | Nada. | Só funciona em `features`. `not_found` se não existir. |
| `worldgen_place_template(id, pos, mirror, rotation, integrity, seed, entities)` | Nada. | Só funciona em `features`. Um modelo que falta gera um aviso no log. |
| `worldgen_start_structure(structure, any_biome)` | Nada. O vanilla distribui a estrutura. | Só funciona em `structure_starts`. |
| `worldgen_data_write(key, value)`, `worldgen_data_read(chunk_x, chunk_z, key)` | Os dados do plugin guardados com um chunk, até 64 KiB cada. | `not_found` quando não há nenhum. |

Estas respondem pelo gerador do próprio vanilla na dimensão, em qualquer lugar do mundo, seja o que for que um plugin tenha gerado ali: `worldgen_height_at`, `worldgen_column_read`, `worldgen_biome_at`, `worldgen_climate` e `worldgen_sea_level`.

O que uma chamada coloca em `features` é aplicado depois que ela termina, na ordem em que foi pedido, então a mesma chamada não consegue ler de volta. Gravar uma seção inteira descarta os blocos colocados nela antes.

`worldgen_sections_read()` e `worldgen_sections_write(bytes)` transferem o estágio inteiro. O buffer contém exatamente `height / 16` registros `ChunkSection` consecutivos em ordem little-endian, de baixo para cima. Use `ChunkSection.decode_all` e `ChunkSection.encode_all` para convertê-lo. A leitura inclui as escritas pendentes; uma escrita em lote rejeitada não substitui nenhuma seção pendente.

Seções, mapas de altura e entidades só são aplicados se a chamada tiver sucesso.

`world_name` também funciona em uma chamada de worldgen, para o mundo em `StageInfo`.

Referência (em inglês): [worldgen](../../../../../docs/plugins/api/worldgen.md), [o provedor `"worldgen"`](../../../../../docs/plugins/api/providers.md).
