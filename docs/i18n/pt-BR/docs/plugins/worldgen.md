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

`stages:` escolhe o que a reivindicação cobre, como uma máscara: `1 << stage` para cada [`WorldgenStage`](api/types.md#worldgenstage), 128 para o ponto de nascimento, 256 para a busca de estruturas, 4096 para a de biomas e 1024 para as alturas base. `stages: 36` cobre `terrain` e `features`. Omita `replace: true` para usar um wrapper nos estágios de chunk. Com `stages:`, `@override` se registra com `worldgen_claim` em vez de `provider_claim`. `worldgen_claim` falha com `bad_argument` para uma máscara vazia, um bit desconhecido ou um alvo que não é `*` nem um ID com namespace, com `conflict` quando o plugin já reivindica um dos estágios para o alvo, e com `wrong_phase` depois do carregamento.

**`complete` (1.132)**. Apenas `--render-generator` e `--check-generator` com um único plugin oferecem esta etapa. Ela não está disponível no servidor. Gera um chunk independente a partir de ar, com biomas e elementos do terreno. O Calcite calcula os mapas de altura. As ferramentas pulam a geração inicial de mobs do vanilla e comparam as entidades fornecidas pelo gerador. `complete` exige `complete_worldgen`, o modo de substituição, uma dimensão específica e a máscara 512 sem outros bits. Reivindicações de outras etapas de chunk para a dimensão, inclusive com curingas, e de tipos de característica retornam `conflict`. A posição de spawn (128) e a busca de estruturas (256) podem ser reivindicadas ao lado, cada uma por conta própria.

`@override("worldgen", target: "minecraft:overworld", replace: true, stages: 512)`

Em um servidor em execução essa reivindicação falha com `unsupported` e o plugin não carrega, então use-a em um plugin feito para as ferramentas. Para ver uma prévia do plugin que você publica, registre-o à mão como em [Quando roda](#when-it-runs): reivindique 512 quando `has_feature(FEATURE_COMPLETE_WORLDGEN)` for verdadeiro e as suas etapas normais caso contrário.

Retorne `calcite.complete_chunk.biome_plane(columns)` com 16 IDs de bioma registrados na ordem `4 * quart_z + quart_x` para as seções de ar omitidas. Seções gravadas usam 64 IDs próprios. Em caso de erro ou plano inválido, todas as gravações são descartadas. A ordem e as novas tentativas não devem alterar o resultado. Nunca escreva além dos limites do chunk. O chunk inteiro tem o orçamento de tempo de uma etapa, 500 ms por padrão.

## Quando roda {#when-it-runs}

Bibliotecas nativas podem gerar terreno, tanto as que você compila quanto as que o servidor compila. Uma pré-compilada precisa do mesmo que qualquer outra: com `require-trusted-plugins=true`, o ID dela em `trusted-plugins`. Para o servidor compilar a partir do código-fonte, use `compile-source-plugins=true` e coloque o ID em `trusted-source-plugins`. Um provedor WASM não precisa de nenhuma dessas configurações. No Calcite 1.0 e 1.1, uma biblioteca nativa pré-compilada não consegue gerar terreno. A gravação guarda o terreno aplicado; a reprodução lê esses resultados sem chamar o provedor.

Sem o recurso, `provider_claim` falha com `unsupported` e o plugin não carrega. `@override` faz sua reivindicação enquanto o plugin carrega, com ou sem o recurso, então um provedor que deve ser opcional precisa de um registro próprio. Uma forma é colocar o provedor em um plugin à parte. Outra mantém um só plugin: implemente `Part` à mão, faça seu `part_target` chamar o `part_target` do provedor gerado só quando `has_feature(FEATURE_WORLDGEN)` for verdadeiro e encaminhe `part_call` para ele.

Um wrapper de `initial_mobs` pode manter ou suprimir a geração de mobs do vanilla e adicionar entidades com `worldgen_add_entity`, mas não pode inspecionar nem alterar os mobs do vanilla. O vanilla ainda gera seus mobs depois da iluminação. As entidades do provedor usam os IDs e as seeds normais. A reprodução usa a decisão e as entidades gravadas.

Na máscara de estágios, as regras de superfície e a escavação formam um único estágio, `surface_and_carvers`, a menos que um plugin reivindique `carvers`. Nesse caso, `surface_and_carvers` aplica apenas as regras de superfície e `carvers` roda depois. Um wrapper que apenas delega ao vanilla deve gerar um chunk idêntico ao do vanilla.

Mundos superplanos e de depuração também executam esses estágios. Neles, um wrapper de `terrain` recebe as camadas planas, ou ar em um mundo de depuração, e o `surface_and_carvers` do vanilla não muda nada.

O ponto de nascimento, a busca de estruturas e de biomas e as alturas base só aceitam substituições. Uma máscara de wrapper que inclua qualquer uma dessas operações retorna `bad_argument`.

Para `structure_starts`, uma substituição retorna por `invocation_output` uma lista NBT de inícios de estruturas no formato de salvamento. Um início inválido descarta todo o resultado e gera um aviso. O vanilla só é usado se for solicitado explicitamente. A reprodução usa o resultado gravado sem chamar o provedor, e os inícios são recarregados sem alterações do mundo salvo.

Para remover alguns inícios antes de posicionar as estruturas, envolva apenas esta etapa com `stages: 1`. O exemplo solicita os inícios à próxima camada com `Prune.call_next` e mantém todas as estruturas exceto as minas abandonadas. Um início descreve o plano para este chunk. Ele não confirma que algum bloco já foi posicionado.

`/locate`, mapas de exploração, olhos de ender e golfinhos ignoram esse filtro. Eles podem apontar para o início de uma estrutura que nunca será gerada.

```calx
import calcite.{AbiError, STATUS_BUDGET_EXCEEDED, WorldgenCtx}
import calcite.attrs.{override, plugin}
import calcite.structure_filter.{StructureFilter}

@plugin(id: "cutstarts", api: "1.98")
pub struct Cutstarts {
    prune: Prune
}

@override("worldgen", target: "minecraft:overworld", stages: 1)
pub fn prune(ctx: WorldgenCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    let data = try Prune.call_next(ctx, op, input)
    let starts = match StructureFilter.read(stage, data.copy()) {
        ok(value) => value,
        err(e) => {
            if e.code == STATUS_BUDGET_EXCEEDED { return data }
            fail e
        },
    }
    return starts.retain(|start| start.structure != "minecraft:mineshaft")
}
```

`StructureFilter.read` espera NBT independente com IDs que incluam o namespace, as coordenadas do chunk atual e uma lista de peças com pelo menos um elemento. Cada peça precisa de seis coordenadas inteiras na ordem correta no array `BB`. O filtro rejeita entradas malformadas ou duplicadas, mais de 64 níveis de contêineres aninhados e dados que excedam 2 MiB no formato codificado ou no cálculo de tamanho do NBT pelo servidor. O servidor continua verificando as referências a registros e modelos.

Se o tamanho codificado ou o tamanho do NBT calculado pelo servidor ultrapassar 2 MiB, o SDK retornará `STATUS_BUDGET_EXCEEDED`. O mesmo código é retornado se o aninhamento passar de 64 níveis de contêineres. Nesse caso, o exemplo pula a filtragem de todo o chunk e retorna os bytes da próxima camada sem alterações. Assim, todos os inícios são preservados e a geração continua. Outros erros ainda fazem a chamada ao provedor falhar.

Com `len` e `get`, você pode ler o ID da estrutura, as coordenadas do chunk, o número de referências e as peças com seus IDs e limites inclusivos. `retain` preserva a ordem e todos os bytes de cada início mantido, inclusive os campos desconhecidos. Se você mantiver tudo, receberá os bytes originais. Se remover tudo, receberá uma lista vazia codificada. Um buffer de bytes vazio reutilizaria o resultado da próxima camada.

As chamadas rodam em várias threads de trabalho ao mesmo tempo, então o provedor não deve guardar estado entre elas. Tudo de que um chunk precisa vem do estágio, da seed e das próprias seções do chunk. Uma chamada que falha ou gera uma falha grave conta para o limite de falhas do plugin. O chunk dela não é enviado nem salvo, e o servidor o pede de novo. Isso também vale quando um wrapper ignora uma chamada que falhou abaixo dele.

Depois que o plugin é desativado, nenhum chunk novo é gerado nas dimensões em que ele gera até o servidor reiniciar com um plugin que funcione. Nem a próxima reivindicação nem o vanilla assume, porque os chunks deles não combinariam com o resto do mundo. Os chunks já salvos continuam carregando.

O mundo guarda em `data/calcite/generators.dat`, na pasta dele, quais plugins geram cada uma das dimensões, com as versões e a ordem em que são executados. O servidor salva o arquivo antes de salvar o primeiro chunk e o compara a cada início. Um plugin novo para o mundo é adicionado. Se ele fosse substituir um que já gerou parte do mundo, o antigo continua, sejam quais forem as prioridades. Um mundo em que nenhum plugin gera não tem esse arquivo.

O servidor não inicia se os chunks novos puderem não combinar com os salvos: quando um plugin do arquivo sumiu, gera menos do que antes, é executado em outra ordem ou tem uma versão que não continua a que está guardada ali, ou quando `plugins/overrides.toml` escolhe outro. Isso vale também para wrappers. Se um plugin abrir um mundo assim com o servidor em execução, só esse mundo fica fechado.

Para continuar com os plugins instalados agora, coloque um arquivo vazio chamado `clear-generators` na pasta `data/calcite/` do mundo e inicie o servidor. Ele limpa a lista de todas as dimensões, remove esse arquivo e guarda a lista antiga ao lado da nova. Você precisa disso para trocar de gerador, para tirar um wrapper e para iniciar com uma lista danificada da qual não tem cópia.

Se uma versão nova cria os mesmos chunks a partir da mesma seed, informe no `plugin.toml` quais versões ela continua:

```toml
[worldgen]
continues = ">=1.4, <2"
```

Sem isso, os mundos que a versão antiga gerou não iniciam com a nova, e `/plugin update` e `/update --plugins` a deixam de fora se algum mundo na pasta do servidor precisar da antiga. Voltar para uma versão mais antiga também conta como mudança: depois de `/plugin rollback`, a versão mais antiga precisa citar a mais nova, ou a lista precisa ser limpa.

Se o plugin tem configurações que mudam os chunks dele, deixe o mundo guardá-las. No carregamento, ofereça-as com `worldgen_config_offer(dimension, config)`, com até 64 KiB em um formato próprio, para cada dimensão em que ele gera, ou com `*` para as que você não citar. Em cada chamada de geração, leia-as com `worldgen_config()`. O mundo guarda no mesmo arquivo a configuração com a qual o plugin gera uma dimensão pela primeira vez. Somando todas as dimensões e plugins, ele guarda até 8 MiB, e um mundo aberto com o servidor em execução fica fechado se a configuração dele passar disso.

Se alguém mudar as configurações do plugin depois, esse mundo continua com as que tem, para que os chunks novos combinem, e o log avisa a cada início. Limpar a lista, como descrito acima, faz com que ele use as novas. O servidor compara os bytes, então ofereça os mesmos bytes para as mesmas configurações. Uma versão nova do plugin recebe a configuração que a antiga ofereceu, então só cite uma versão em `continues` se você conseguir ler a configuração dela.

Uma árvore pode crescer até o chunk vizinho e afetar o que crescer ali depois. Para reproduzir essas mudanças em uma ordem fixa, use `calcite.population` (API 1.46 ou posterior). Ofereça `population_config(x, z, width, depth, origins)` com `worldgen_config_offer`. Os quatro primeiros números definem uma grade de janelas que se repete, em chunks. Informe cada chunk a ser povoado (uma origem) uma vez em relação aos menores valores de X e Z da janela, incluindo as que precisar na borda de um chunk ao redor dela.

Em cada chamada, obtenha a janela com `for_stage(ctx)` e chame `window.run(terrain)` com um novo `Populator` que contenha seu terreno e seu gerador de números aleatórios. Ele chama `populate` para cada origem na ordem salva, com coordenadas absolutas de chunk. Quando terminar com sucesso, grave apenas o chunk solicitado. Forme a semente do gerador com `worldgen_raw_seed()` e com `x` e `z` da janela, pois `worldgen_seed()` varia conforme o chunk. Só com `worldgen_raw_seed()`, todas as janelas ficam iguais. Use janelas pequenas, pois cada pedido povoa a janela inteira de novo. A ordem independe do trajeto dos jogadores.

As janelas não compartilham alterações, então o que cruza a borda de uma janela pode ficar cortado ali. Para que uma origem na borda faça o mesmo que na própria janela, forme a semente de cada origem com `worldgen_raw_seed()` e com as coordenadas de chunk dela, e não a deixe depender do que outras origens gravaram.

[Mapas de mundos e geradores](../guide/maps.md) mostra como desenhar sem um servidor o que um gerador cria e como conferir se ele cria os mesmos chunks todas as vezes.

## Um gerador completo {#a-whole-generator}

`@generator` faz do plugin o gerador de uma dimensão. O vanilla não faz nada nos estágios que ele indica. Se um estágio falha, o chunk não é gerado, e o vanilla não assume o lugar dele. Ele se registra com `worldgen_generator` enquanto o plugin carrega.

```calx
import calcite.{AbiError, BlockPos, GlobalCtx, PROVIDER_WORLDGEN_OP_STAGE, VANILLA_PART_FEATURES, WORLDGEN_STAGE_FEATURES, WORLDGEN_STAGE_TERRAIN, WorldgenCtx}
import calcite.attrs.{generator, plugin}
import calcite.kit.{Part}

@plugin(id: "plateau", api: "1.190")
pub struct Plateau {
    generator: Generate
    offer: Offer
}

const STONE: u32 = 1

// The height of the land, for new worlds to keep.
pub struct Offer {}

impl Part for Offer {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try ctx.worldgen_config_offer("minecraft:overworld", [80])
    }
}

// Structure starts, terrain, surface and carvers, features, and the spawn position: 1 + 4 + 8 + 32 + 128.
@generator(target: "minecraft:overworld", stages: 173)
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

`Offer` dá a altura aos mundos novos, e cada mundo [mantém a sua](#when-it-runs).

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
| 10 | 1024 | As alturas base |
| 11 | 2048 | `carvers` |
| 12 | 4096 | `/locate biome` |

O vanilla faz os estágios que ficam fora da máscara. Uma chamada de `/locate` que falha não encontra nada.

O vanilla ajusta ao chão as estruturas que distribui. Reivindique as alturas base quando o terreno não for o do vanilla; caso contrário, as vilas ficam na altura que o terreno do vanilla teria. `/place structure`, e `/locate structure` sem uma reivindicação, continuam usando as alturas do vanilla.

### Trabalho que abrange muitos chunks {#work-that-covers-many-chunks}

Os chunks são gerados em qualquer ordem e em várias threads. Tudo que for maior que um chunk, como rios ou montanhas erodidas, precisa sair igual, seja qual for o chunk que peça primeiro. Calcule para uma área fixa a partir da seed e da posição da área e compartilhe com `worldgen_cache_put`. O cache serve só para ganhar velocidade e guarda 256 MiB por plugin: um valor pode sumir a qualquer momento, então chaves iguais devem dar sempre bytes iguais. A primeira chamada que não encontra uma chave calcula o valor, e as outras que a pedem esperam em `worldgen_cache_get` até que ele seja guardado ou essa chamada termine. Não peça uma chave cujo valor você não vai guardar.

Um estágio tem 500 ms, e o chunk que preenche o cache pode precisar de mais. Aumente `worldgen-budget-ms` para o plugin em [`plugins/capabilities.toml`](capabilities-and-budgets.md): por padrão, cinco chamadas que esgotem o tempo em um minuto desativam o plugin, e um mundo com o gerador desativado não cria chunks novos. Uma compilação WASM também tem só 2 milhões de instruções para cada milissegundo do orçamento, que código pesado pode esgotar várias vezes antes.

`features` também pode ler e alterar os oito chunks ao redor do seu. O terreno e as cavernas ali estão sempre prontos, mas talvez não os próprios elementos deles. Nos outros estágios, use o cache ou calcule de novo a parte do vizinho.

O módulo [`calcite.noise`](https://github.com/ellipog/calcite/blob/main/plugins/sdk/noise.calx) tem ruído Perlin, simplex e celular, oitavas com cristas e colinas arredondadas, distorção, splines, seeds e hashes, e `Grid`, um quadrado de alturas que pode ser compartilhado pelo cache. Os resultados são iguais em todas as plataformas e no WASM.

### Dados guardados com um chunk {#data-kept-with-a-chunk}

`keep_with_chunk(ctx, record)` guarda um registro `@save(per: Owner.Chunk)` enquanto o chunk é gerado, a partir de `terrain`, e `kept_with_chunk<T>(ctx, chunk_x, chunk_z)` o lê em um estágio posterior. Quando o chunk está no mundo, ele é o registro salvo do chunk, e `T.of(ctx, chunk)` o lê a partir do evento `chunk_load`. As duas funções estão em `calcite.kit`.

[Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md) (em inglês) é um gerador de todo o mundo normal que usa tudo isso.

## No plugin em execução {#in-the-running-plugin}

Um provedor roda em cópias do plugin, que não sabem nada do que o plugin tem na memória. Quando o gerador é um objeto do plugin em execução, como em um convertido de Java, o plugin abre seu mundo com [`world_open`](worlds-and-blocks.md) e indica em `made` as etapas que ele mesmo gera. Os workers de chunks então esperam pelo plugin.

| Chamada | Retorna | Regras e erros |
| --- | --- | --- |
| `terrain_next()` | O próximo chunk que espera, como composto NBT: seu `id`, o `name` do mundo, `x`, `z`, `stage`, `min_y`, `height`, os `biomes` que ele tem até agora e, quando o vanilla já gerou algo dele, seus `blocks`. | `not_found` quando nenhum espera. |
| `terrain_make(id, blocks, biomes, again)` | Nada. | Blocos e biomas vão seção por seção na forma que a [referência](api/world.md) dá, ou vazios para ficarem como estão. Sem `again`, o plugin não recebe o pedido desta etapa para os outros chunks do mundo. `bad_argument` para blocos ou biomas que não cabem no mundo, e então o chunk continua esperando. |

`"terrain_wanted"` avisa que há chunks esperando. Ele roda na thread do servidor e segura o tick, então gere alguns e retorne: o servidor pergunta de novo logo em seguida enquanto houver mais esperando. `without` indica o que o vanilla deixa de gerar: 1 para o ruído, 2 para a superfície, 4 para as cavernas, 8 para as features e aquilo de que as estruturas são construídas, e 16 para os mobs com que um chunk vem.

`chunk_load` não pode esperar por um chunk que espera pelo mesmo plugin, e retorna 0. Gere o que espera e carregue-o de novo. Gerá-lo também conta como espera, sem contar nos orçamentos do plugin, embora um único chunk não possa levar mais tempo do que uma chamada pode. Um tick espera 15 segundos no total. Antes do primeiro tick do servidor esse limite não se aplica.

Só plugins WASM podem fazer isso, e os nativos recebem `unsupported`. Nem `made` nem `without` são salvos, então passe-os toda vez que o mundo for aberto.

## Cache do worker {#worker-cache}

Ative `init` (3) com `provider_claim_ops(claim, 9)` no carregamento, ou `init` e `shutdown` (4) com a máscara `25`. Isso vale apenas para reivindicações de chunks; nada muda para o ponto de nascimento e a busca de estruturas. `init` recebe a semente bruta, Y mínimo, altura e ID do mundo. Retorne até 64 KiB com `invocation_output`. As etapas leem esses bytes após o ID da operação em `invocation_input`. O host mantém o cache imutável por reivindicação e cópia do worker.

Gere os mesmos bytes para as mesmas entradas. Não guarde estado em globais nativas nem na memória WASM. Os hooks não têm chunk, RNG da etapa nem relógio do servidor. O cache pode ser reconstruído após um período ocioso. `shutdown` recebe seus bytes quando a cópia é descartada normalmente. O replay lê o terreno gravado sem executar os hooks.

## Tipos de característica {#feature-types}

Um provedor `"feature"` é um tipo de característica do plugin, `Feature` no vanilla. O alvo da reivindicação é o ID do tipo. Um arquivo `worldgen/feature` no data pack do plugin, ou no de um mundo, pode então ter esse `type`, com o que mais o plugin quiser nele, e características posicionadas, biomas e `/place feature` o usam como qualquer outro.

```calx
@override("feature", target: "slab:pillar", replace: true)
pub fn pillar(ctx: WorldgenCtx, _op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let (x, y, z) = (i32_le(input, 4), i32_le(input, 8), i32_le(input, 12))
    var rows = List<u8>()
    for up in 0..1 + try ctx.worldgen_random_next(2) {
        put_i32_le(mut rows, x)
        put_i32_le(mut rows, y + up)
        put_i32_le(mut rows, z)
        put_u32_le(mut rows, STONE)
    }
    try ctx.worldgen_blocks_write(rows)
    return [1]
}
```

Ele precisa da capacidade `providers` e de `replace: true`. `provider_claim` falha com `bad_argument` para `*` ou um wrap, `unsupported` para um dos tipos do vanilla e `conflict` para uma segunda reivindicação do mesmo tipo. Um tipo que dois plugins reivindicam vai para o de maior prioridade.

A entrada é o ID da operação, X, Y e Z da origem, o Y mais baixo do mundo e a altura dele, todos números little-endian de 4 bytes, e depois o arquivo da característica como JSON. Responda um byte, 1 se a característica colocou algo. `/place feature` diz que falhou se ela não colocou.

As chamadas são `worldgen_random_next`, `worldgen_height`, `worldgen_blocks_read` e `worldgen_blocks_write`. Elas só funcionam nestas chamadas: em um estágio de chunk falham com `wrong_phase`, assim como as chamadas dos estágios de chunk aqui. Os números aleatórios são os que o vanilla daria à característica, então o que é colocado depois dela depende de quantos ela tira. Tire os mesmos para a mesma entrada. Vários chunks colocam características ao mesmo tempo, cada um na sua própria thread, então não guarde estado entre chamadas.

Uma biblioteca nativa pré-compilada também pode adicionar tipos de característica. O servidor a chama de várias threads ao mesmo tempo, então o código dela precisa estar pronto para isso. Quando uma chamada falha, o chunk dela não é feito, como em um estágio de chunk. Se um plugin com um tipo de característica for desativado, nenhuma dimensão gera chunks novos, mesmo que os biomas dela não usem o tipo.

Uma reprodução de uma gravação chama o plugin de novo.

## Chamadas {#calls}

Só um `WorldgenCtx` as tem. Chamadas pela ABI a partir de outro escopo, falham com `wrong_scope`. Em uma chamada de worldgen que não é um estágio de chunk, como a operação `spawn_position`, as chamadas do estágio de chunk falham com `wrong_phase`.

| Chamada | Retorna | Regras e erros |
| --- | --- | --- |
| `worldgen_stage()` | Um `StageInfo`: o handle do mundo, o tipo de dimensão, `chunk_x`, `chunk_z`, o `min_y` e a `height` do mundo, e o `stage`. | |
| `worldgen_seed()` | Uma seed `u64` feita a partir da seed do mundo, do ID do plugin, do chunk e do estágio, a mesma toda vez que o chunk é gerado. | |
| `worldgen_raw_seed()` | A seed original do mundo (`i64`). As dimensões do Vanilla a compartilham; mundos dinâmicos usam a seed de `world_create`. | |
| `worldgen_config()` | A configuração do plugin para o mundo em geração: a que o mundo guarda ou a de `worldgen_config_offer`. | Vazia se não houver nenhuma. |
| `worldgen_section_read(section_y)` | Uma `ChunkSection`: 4096 IDs de estado de bloco no índice `(y * 16 + z) * 16 + x`, 64 IDs de bioma e a contagem de blocos que não são ar. `section_y` é o índice da seção, o Y do bloco dividido por 16. | `bad_argument` para uma seção fora do mundo. |
| `worldgen_section_write(section_y, section)` | Nada. O host recalcula `non_air`. | `bad_argument` para uma seção fora do mundo ou um ID de estado ou de bioma desconhecido. `bad_layout` se `states` ou `biomes` tiver o tamanho errado ou `reserved` não for 0. `wrong_phase` em `initial_mobs`. |
| `worldgen_heightmap_write(heightmap, heights)` | Nada. | 256 alturas `i32` little-endian do primeiro bloco livre, na ordem `z * 16 + x`, de `min_y` a `min_y + height`, inclusive. `bad_argument` para um mapa de altura que não existe ou uma altura fora desse intervalo. `bad_layout` se `heights` não tiver 1024 bytes. `wrong_phase` em `initial_mobs`, `complete`. |
| `worldgen_add_entity(kind, at, nbt)` | Nada. | A posição deve ficar dentro do chunk. O NBT adicional é vazio ou um composto sem nome e sem passageiros. O host define o tipo e a posição. `bad_argument` se uma coordenada não for finita ou passar dos limites do mundo, o NBT não vazio não for um único composto ou o NBT tiver `Passengers`; `out_of_region` fora do chunk, ou acima ou abaixo do mundo; `bad_handle` para um handle que não é um tipo de entidade; `bad_layout` para NBT malformado. Em `features`, uma reivindicação de `worldgen_generator` também pode usar os oito chunks ao redor. Em `structure_starts` e `biomes`, ela recebe `wrong_phase`. |
| `worldgen_add_block_entity(pos, nbt)` | Nada. | Um composto sem nome com um `id` conhecido de entidade de bloco. O host usa a posição indicada e só mantém o resultado se o terreno final contiver ali um bloco compatível. `bad_layout` para NBT malformado; `bad_argument` se o NBT não for um único composto ou se `id` faltar, não for um identificador ou não nomear nenhuma entidade de bloco; `out_of_region` fora do chunk, ou acima ou abaixo do mundo; `wrong_phase` em `initial_mobs`. Em `features`, uma reivindicação de `worldgen_generator` também pode usar os oito chunks ao redor. Em `structure_starts` e `biomes`, ela recebe `wrong_phase`. |
| `worldgen_density(function, x, y, z)` | A densidade em um bloco. | Resolva a função em `REGISTRY_DENSITY_FUNCTION` com `id_resolve` durante a etapa. A amostragem usa a semente e os datapacks da dimensão em geração, sem consumir números aleatórios da etapa. `bad_handle` para um handle que não é uma entrada do registro de funções de densidade. `wrong_phase` quando a etapa não tem fonte de densidade. `bad_argument` se a amostragem falhar. |
| `worldgen_cache_get(key)`, `worldgen_cache_put(key, value)` | Bytes compartilhados pelas threads da reivindicação neste mundo. Uma chave tem até 64 bytes e um valor até 16 MiB. | `not_found` para uma chave que não existe. As chamadas de ponto de surgimento e de busca não esperam. |
| `worldgen_block_get(pos)`, `worldgen_section_read_at(chunk_x, section_y, chunk_z)` | O estado de um bloco, ou uma seção. | `out_of_region` fora do chunk ou, em `features`, fora dos oito ao redor dele. |
| `worldgen_block_set(pos, state, flags)` | Nada. | Só funciona em `features`. |
| `worldgen_schedule_tick(pos, target, priority)` | Nada. O bloco ou fluido recebe o tick quando o chunk está carregado. | |
| `worldgen_place_vanilla(parts)` | Nada. O vanilla coloca os elementos dos biomas, as peças das estruturas ou a sua escavação sobre o resultado do estágio. | `conflict` para uma parte que já rodou. `wrong_phase` para a escavação fora de `surface_and_carvers` e para o restante fora de `features`. |
| `worldgen_place_feature(id, pos, seed)` | Nada. | Só funciona em `features`. `not_found` se não existir. `budget_exceeded` quando uma etapa de um chunk já tem 256 elementos do terreno e modelos. |
| `worldgen_place_template(id, pos, mirror, rotation, integrity, seed, entities)` | Nada. | Só funciona em `features`. Um modelo que falta gera um aviso no log. `budget_exceeded` quando uma etapa de um chunk já tem 256 elementos do terreno e modelos. |
| `worldgen_start_structure(structure, any_biome)` | Nada. O vanilla distribui a estrutura. | Só funciona em `structure_starts`. |
| `worldgen_data_write(key, value)`, `worldgen_data_read(chunk_x, chunk_z, key)` | Os dados do plugin guardados com um chunk, até 64 KiB cada. | `not_found` quando não há nenhum. `bad_layout` com mais de 508 níveis de NBT e `wrong_phase` em `structure_starts`, `biomes` e `complete`. |

Estas respondem pelo gerador do próprio vanilla na dimensão, em qualquer lugar do mundo, seja o que for que um plugin tenha gerado ali: `worldgen_height_at`, `worldgen_column_read`, `worldgen_biome_at`, `worldgen_climate` e `worldgen_sea_level`.

O que uma chamada coloca em `features` é aplicado depois que ela termina, na ordem em que foi pedido, então a mesma chamada não consegue ler de volta. Gravar uma seção inteira descarta os blocos colocados nela antes.

Todos os plugins dividem os 256 elementos do terreno e modelos de uma etapa de um chunk. Se um wrap colocar alguns antes de `provider_call_next` e os plugins de dentro colocarem mais do que resta, essa chamada retorna `budget_exceeded` e o resultado deles se perde. Faça a chamada primeiro e coloque depois.

`worldgen_sections_read()` e `worldgen_sections_write(bytes)` transferem o estágio inteiro. O buffer contém exatamente `height / 16` registros `ChunkSection` consecutivos em ordem little-endian, de baixo para cima. Use `ChunkSection.decode_all` e `ChunkSection.encode_all` para convertê-lo. A leitura inclui as escritas pendentes; uma escrita em lote rejeitada não substitui nenhuma seção pendente. `bad_layout` se `bytes` não forem `height / 16` registros ou um registro tiver `reserved` diferente de 0; `bad_argument` para um ID de estado ou de bioma desconhecido; `wrong_phase` em `initial_mobs`.

Seções, mapas de altura e entidades só são aplicados se a chamada tiver sucesso.

Onde um tipo de característica coloca uma característica:

| Chamada | Retorna | Regras e erros |
| --- | --- | --- |
| `worldgen_random_next(bits)` | Os próximos `bits` bits aleatórios da característica, `BitRandomSource.next`. | `bad_argument` para um número de bits fora de 1 a 32. |
| `worldgen_height(heightmap, x, z)` | Um acima do bloco mais alto que o mapa de altura conta na coluna, `getHeight`. | `bad_argument` para um mapa de altura que não existe. `out_of_region` além dos 3 por 3 chunks em volta do que está sendo decorado. |
| `worldgen_blocks_read(x0, y0, z0, x1, y1, z1)` | Os estados de uma caixa, um `u32` little-endian cada, por Y, depois Z, depois X. O maior `u32` onde a característica não pode escrever. | `bad_argument` para uma caixa com os cantos invertidos ou com mais de 33 blocos por lado. |
| `worldgen_blocks_write(blocks)` | Nada. Põe os estados como os minérios são postos: não muda mapas de altura nem vizinhos, e nenhuma entidade de bloco é criada. | Uma linha por bloco: X, Y, Z e o estado. `bad_layout` se os bytes não forem um número inteiro de linhas de 16 bytes. `bad_argument` para uma linha com um estado de bloco desconhecido. `out_of_region` onde a característica não pode escrever. |

`world_name` também funciona em uma chamada de worldgen, para o mundo em `StageInfo`. `block_info` e `block_shape`, de [Como é um bloco](worlds-and-blocks.md#what-a-block-is-like), também, mas não em `init` nem em `shutdown`, onde retornam `wrong_phase`.

Referência (em inglês): [worldgen](../../../../../docs/plugins/api/worldgen.md), [os provedores `"worldgen"` e `"feature"`](../../../../../docs/plugins/api/providers.md).
