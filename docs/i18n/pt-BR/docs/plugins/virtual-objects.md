---
title: Objetos virtuais
description: Objetos que existem só em pacotes, como hologramas, barras de chefe e blocos falsos, mostrados aos jogadores que o plugin escolhe.
---

# Objetos virtuais

Um objeto virtual existe só nos pacotes enviados a alguns jogadores: blocos mostrados no lugar dos reais, entidades, texto flutuante, barras de chefe e assim por diante. O servidor não mantém nenhum bloco ou entidade para ele, e só os jogadores a quem ele é mostrado o veem.

Blocos e entidades falsos, hologramas, barras de chefe, barras laterais, equipes, entradas da lista, diálogos, câmeras e bordas por jogador funcionam. Veja a tabela de [tipos](#kinds). Verifique `has_feature(FEATURE_VIRTUAL)` antes de contar com qualquer um deles.

## Chamadas {#calls}

Um objeto é criado oculto, mostrado aos jogadores um de cada vez e destruído para todos de uma vez. As chamadas exigem a capacidade `virtual`, que é concedida mediante solicitação.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `virtual_create(kind, spec)` | Cria um objeto de um tipo `VIRTUAL_KIND_*` a partir de um compound NBT, ainda sem mostrá-lo a ninguém. Região ou instância global. | `unsupported` para um tipo que não foi feito, `bad_layout` se `spec` não decodifica, `bad_argument` se quebra as regras do tipo, `denied` além dos 4096 objetos do plugin ou dos 128 MiB que os objetos de todos os plugins dividem. |
| `virtual_update(object, spec)` | Altera os campos que `spec` traz e reenvia o objeto aos jogadores que o veem. Região ou instância global. | `bad_layout`, `bad_argument`, `denied` além do limite de um jogador ou dos 128 MiB que os objetos de todos os plugins dividem. |
| `virtual_show(object, player)` | Mostra o objeto a um jogador na região que faz a chamada. Mostrar de novo não faz nada. | `stale_handle` se o jogador saiu, `denied` além do limite dele ou dos 128 MiB que os objetos de todos os plugins dividem. |
| `virtual_hide(object, player)` | Oculta o objeto de um jogador na região que faz a chamada. Ocultar de novo não faz nada. | `stale_handle` se o jogador saiu. |
| `virtual_destroy(object)` | Remove o objeto de todos os jogadores que o veem. Região ou instância global. | |

Toda chamada também falha com `bad_handle` para um handle que não é um dos objetos do plugin, e com `stale_handle` para um já destruído.

Uma chamada do plugin (um handler, uma tarefa ou um comando) pode fazer no máximo 16384 mudanças nos seus objetos, e juntas elas podem tocar no máximo 1048576 blocos falsos: os blocos de um spec contam uma vez, e de novo para cada jogador a quem são enviados quando um objeto é mostrado, escondido, mudado ou destruído. Uma mudança além de qualquer um dos dois limites falha com `denied`, exceto a primeira mudança de uma chamada, que é feita não importa quantos blocos toque, então um objeto mostrado a muitos jogadores sempre pode ser mudado ou destruído.

Os objetos de todos os plugins dividem um total de 128 MiB, então os objetos de um plugin podem deixar sem espaço os de outro. Um objeto conta o que um reinício a quente leva dele: 16 bytes por bloco falso, os campos de uma entidade falsa ou holograma (os mesmos bytes que o limite de 256 KiB dele conta), 16 bytes por jogador a quem é mostrado, e 32 bytes mais os nomes do mundo e do plugin dele. Uma criação, uma exibição ou uma atualização que faça um objeto ocupar mais falha com `denied` se passar do total, e o servidor registra um aviso com o nome do plugin, no máximo uma vez por minuto para cada plugin. Destruir ou esconder um objeto, ou uma atualização que o faça ocupar menos, devolve o espaço.

Abre menus de baú (`minecraft:generic_9x1` a `minecraft:generic_9x6`), `minecraft:anvil` e `minecraft:hopper`. Use o identificador retornado para preencher os espaços durante a chamada de abertura. `inventory_click` fornece um instantâneo somente para leitura. Os cliques não movem itens do menu nem do jogador; fechar restaura o cursor.

Em um menu virtual, `inventory_click` exige que a janela e o estado do menu sejam os atuais. Se um segundo clique chegar com o estado anterior ao primeiro clique, o Calcite reenvia o conteúdo e o item no cursor sem chamar o manipulador outra vez.

As mudanças de uma chamada valem quando ela retorna, e são enviadas aos jogadores no fim do tick. As chamadas seguintes na mesma invocação já as veem, então um objeto pode ser criado, mostrado e destruído num só comando. Se a invocação falhar, nenhuma das mudanças dela fica.

## Tipos {#kinds}

| Tipo | O que é | Feito |
| --- | --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | Blocos mostrados no lugar dos reais. | Sim |
| `VIRTUAL_KIND_FAKE_ENTITY` | Uma entidade, incluindo entidades de exibição. | Sim |
| `VIRTUAL_KIND_HOLOGRAM` | Linhas de texto flutuando numa posição. | Sim |
| `VIRTUAL_KIND_BOSS_BAR` | Uma barra de chefe. | Sim |
| `VIRTUAL_KIND_SCOREBOARD` | Uma barra lateral ou equipe. | Sim |
| `VIRTUAL_KIND_TAB_LIST` | Uma entrada na lista de jogadores. | Sim |
| `VIRTUAL_KIND_DIALOG` | Uma tela de diálogo. | Sim |
| `VIRTUAL_KIND_CAMERA` | Uma posição de câmera de onde o jogador vê. | Sim |
| `VIRTUAL_KIND_WORLD_BORDER` | Uma borda do mundo que só aquele jogador vê. | Sim |

## Diálogos {#dialogs}

Crie um diálogo com `calcite.kit.Dialog.notice`, `Dialog.confirmation` ou um `Dialog` com até oito botões e oito campos de texto. Passe `dialog.spec()` para `virtual_create(VIRTUAL_KIND_DIALOG, ...)` e chame `virtual_show` para um jogador. Use `virtual_hide` antes de mostrar o mesmo objeto a outro jogador. Uma atualização substitui a especificação inteira.

Adicione `@on_dialog fn answered(ctx: GlobalCtx, answer: DialogAnswer) ! AbiError` e inclua sua parte em `@plugin`. A resposta traz o objeto, o jogador, o índice do botão a partir de zero e valores de campos não confiáveis. Um diálogo novo substitui o anterior, e cada exibição aceita no máximo uma resposta. O recarregamento invalida a exibição anterior e os diálogos não sobrevivem à reinicialização a quente.

## Câmera e borda {#camera-and-border}

A câmera recebe `world`, `pos` (três doubles) e `rotation` (guinada e inclinação, dois floats), opcional. Funciona no mesmo mundo, ao alcance e em um chunk já enviado ao jogador. A borda aceita `center` (dois doubles), `size` (double), `warning_blocks` e `warning_time` (inteiros não negativos, tempo em segundos). Os padrões são os do vanilla. Vence o maior identificador; ao ocultá-lo, volta a próxima visualização ou a do jogo. A borda real não muda.

## Interface virtual {#virtual-hud}

As visualizações só são enviadas aos jogadores selecionados. Sair apaga a visualização do jogador; recarregar remove os objetos do plugin. Se houver sobreposição de barras laterais ou membros de equipes, o maior identificador prevalece. Ao removê-lo, volta a aparecer a próxima visualização ou o placar do mundo.

Os textos aceitam strings ou componentes. Campos inalterados podem ser omitidos, mas o modo do placar não pode mudar.

- `VIRTUAL_KIND_BOSS_BAR`: `title` é obrigatório. `progress` é um ponto flutuante de 0 a 1 (padrão 1). Os inteiros `color`, `overlay` e `flags` valem 0 por padrão e aceitam 0–6, 0–4 e 0–7.
- `VIRTUAL_KIND_SCOREBOARD`: `mode: sidebar` (padrão) aceita `title` e até 15 `lines`. `mode: team` aceita `title`, `prefix` e `suffix` opcionais, `color` inteiro (-1 para nenhuma cor, ou 0–15) e até 64 nomes distintos em `members` (40 bytes cada). `mode: list` e `mode: below_name` aceitam `title` e um composto `scores` com até 64 nomes (até 40 bytes cada) associados a inteiros NBT. O maior identificador prevalece em cada posição de exibição. Ao removê-lo, volta a próxima sobreposição ou o objetivo atual do mundo.
- `VIRTUAL_KIND_TAB_LIST`: `label` é obrigatório. Os inteiros `latency` (milissegundos) e `order` são não negativos e valem 0 por padrão. `mode: header_footer` aceita `header` e `footer`. O maior identificador prevalece. Ao removê-lo, volta a próxima sobreposição ou ambos os campos são limpos.

`mode: sidebar` também aceita até 15 `entries` no lugar de `lines`. Cada composto tem um `label` de texto, um `score` inteiro NBT (que pode ser negativo) e um `number_format` opcional: `{mode:"blank"}` oculta o número, `{mode:"styled",style:{bold:1b}}` aplica um estilo e `{mode:"fixed",text:"Pontos"}` substitui o número por texto. Sem formato, o inteiro aparece sem estilo. Uma atualização que define `entries` substitui `lines`, e vice-versa.

`mode: team` também aceita `name_tag_visibility` (`always`, `never`, `hideForOtherTeams`, `hideForOwnTeam`), `collision_rule` (`always`, `never`, `pushOtherTeams`, `pushOwnTeam`) e os booleanos do tipo byte NBT `friendly_fire` e `see_friendly_invisibles` (`0b` ou `1b`). O padrão é `always` para as regras e `0b` para os dois sinalizadores. Essas opções só são enviadas ao jogador que vê a sobreposição e não mudam as colisões nem o combate no servidor.

`mode: hidden_players` recebe `players`, uma lista de até 64 UUIDs distintos de jogadores em formato de texto. Cada UUID fica fora da lista desse jogador enquanto algum objeto visível o ocultar, mesmo se o jogador ocultado se reconectar. Isso não remove o perfil nem afeta a entidade ou a skin. A entrada volta ao ocultar ou destruir o último objeto que a esconde, ou ao recarregar seu plugin. Uma reinicialização a quente mantém as ocultações dos plugins carregados e restaura as entradas ocultas apenas por plugins que não foram carregados.

## Blocos falsos {#fake-blocks}

Um objeto de blocos falsos é um conjunto de estados de bloco num mundo:

| Campo | Tipo | O que é |
| --- | --- | --- |
| `world` | String | O mundo, como `"overworld"` ou `"minecraft:the_nether"`. Obrigatório ao criar. |
| `blocks` | Lista de compounds | Cada um com um `pos`, um `IntArray` de x, y e z, e um `state`, um `Int` com o ID do estado de bloco. |

Uma atualização pode trazer qualquer um dos campos, e mantém o que não traz. Nenhum outro campo é permitido, uma posição pode aparecer uma vez só e um estado tem de ser um que o servidor tenha. Um objeto tem no máximo 4096 blocos, um spec no máximo 256 KiB, e cada jogador vê no máximo 65536 blocos falsos somando os objetos de todos os plugins.

```calx
import calcite.{AbiError, RegionCtx, VIRTUAL_KIND_FAKE_BLOCK, VirtualObject}
import calcite.kit.{Source, to_bytes}
import std.nbt.{Tag}

// Shows the player who ran the command a row of `state` blocks only they see.
fn row_for(ctx: RegionCtx, src: Source, x: i32, y: i32, z: i32, state: i32) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var blocks = List<Tag>()
    for i in 0..5 {
        var b = LinkedMap<String, Tag>()
        b.insert(String("pos"), Tag.IntArray([x + i, y, z]))
        b.insert(String("state"), Tag.Int(state))
        blocks.push(Tag.Compound(b))
    }
    var spec = LinkedMap<String, Tag>()
    spec.insert(String("world"), Tag.String(String("overworld")))
    spec.insert(String("blocks"), Tag.List(blocks))
    let o = try ctx.virtual_create(VIRTUAL_KIND_FAKE_BLOCK, to_bytes(Tag.Compound(spec)))
    try ctx.virtual_show(o, player)
    return o
}
```

Quando dois objetos mostrados a um jogador cobrem a mesma posição, vale o criado por último. Ocultá-lo ou destruí-lo mostra o outro de novo, ou o bloco real quando não sobra nenhum.

Só o cliente vê um bloco falso. O servidor continua usando o real para tudo o que decide:

- A luz vem do bloco real. O cliente ilumina o falso como qualquer bloco que recebe.
- O cliente colide com o bloco falso e o servidor não. Um jogador em pé num piso falso sobre o ar está flutuando para o servidor, que o expulsa por voar após 80 ticks, como faria com um jogador sobre um bloco que só o cliente dele tem. Quando o cliente diz que está no chão sem nada embaixo, o servidor reenvia os blocos sob o jogador, e eles mostram o piso falso.
- Um bloco falso esconde a entidade de bloco do bloco real: os dados dela não são enviados enquanto o bloco falso é mostrado, e são enviados de novo quando ele é ocultado. Um baú ou placa falsos não têm entidade de bloco, então aparecem vazios ou em branco.

## Entidades falsas e hologramas {#fake-entities-and-holograms}

Um objeto de entidade falsa é uma entidade de qualquer tipo que possa ser enviado a um cliente, exceto um jogador ou um dragão do End. Um holograma é uma entidade de exibição de texto que se vira para quem olha para ela, com o texto feito de linhas.

| Campo | Tipo | O que é |
| --- | --- | --- |
| `world` | String | O mundo. Obrigatório ao criar. |
| `pos` | Lista de 3 doubles | Onde está: x, y e z. Obrigatório ao criar. |
| `rotation` | Lista de 2 floats | O giro horizontal e vertical, em graus. 0 e 0 se não for dado. |
| `range` | Int | De quantos blocos de distância na horizontal um jogador o vê, de 1 até o alcance do próprio tipo, que também é o padrão. |
| `type` | String | Só entidade falsa. O tipo de entidade, como `"zombie"` ou `"minecraft:block_display"`. Obrigatório ao criar. |
| `data` | Int | Só entidade falsa. O dado do pacote de surgimento, como o ID de estado de um bloco que cai, que cada cliente recebe com o número que esse cliente dá a esse estado, como com um bloco que cai de verdade. 0 se não for dado. |
| `invisible` | Byte | Só entidade falsa. 1 para invisível, 0 se não. |
| `pose` | String | Só entidade falsa. A postura, pelo nome em minúsculas, como `"crouching"` ou `"sleeping"`. |
| `lines` | Lista | Só holograma. Cada linha é uma string ou um componente de texto, no máximo 256. |
| `nbt` | Compound | Valores como os dados salvos da entidade os têm, da lista abaixo. |

`nbt` pode dar `CustomName`, `CustomNameVisible`, `Silent`, `NoGravity`, `Glowing` e `TicksFrozen` para qualquer tipo. Uma entidade de exibição de bloco, item ou texto também pode dar os campos de exibição (`transformation`, `billboard`, `brightness`, `view_range`, `shadow_radius`, `shadow_strength`, `width`, `height`, `glow_color_override`, `interpolation_duration`, `start_interpolation`, `teleport_duration`) e os próprios: `block_state`; `item` e `item_display`; ou `text`, `line_width`, `text_opacity`, `background`, `shadow`, `see_through`, `default_background` e `alignment`. Uma interação pode dar `width`, `height` e `response`. Um valor é lido como o próprio carregamento da entidade o lê, então um que ele não consegue ler fica no padrão. O texto de um holograma vem das `lines`, não de `nbt`.

Uma atualização pode trazer qualquer um desses campos e mantém o resto. Os valores em `nbt` são somados aos dados antes. Um `type` novo pega o alcance desse tipo, a menos que `range` seja dado, e mantém só os valores de `nbt` que qualquer tipo pode ter. Cada jogador vê no máximo 4096 entidades falsas somando os objetos de todos os plugins. Os campos de um objeto, com suas linhas e os valores de `nbt` de todas as atualizações, ocupam no máximo 256 KiB, suas strings no máximo 65535 bytes cada em Modified UTF-8, e suas listas e compostos no máximo 512 níveis de profundidade como um reinício a quente os leva, onde uma linha fica quatro níveis dentro e um valor de `nbt` dois. Contam para os 1048576 blocos falsos de uma invocação como um, mais um a cada 16 bytes. As entidades falsas e os hologramas de um plugin ocupam no máximo 32 MiB no total, e uma criação ou atualização que passe disso dá `denied`.

```calx
import calcite.{AbiError, RegionCtx, VIRTUAL_KIND_HOLOGRAM, VirtualObject}
import calcite.kit.{Source, to_bytes}
import std.nbt.{Tag}

// Shows the player who ran the command two lines of text only they see.
fn sign_for(ctx: RegionCtx, src: Source, x: f64, y: f64, z: f64) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var spec = LinkedMap<String, Tag>()
    spec.insert(String("world"), Tag.String(String("overworld")))
    spec.insert(String("pos"), Tag.List([Tag.Double(x), Tag.Double(y), Tag.Double(z)]))
    spec.insert(String("lines"), Tag.List([Tag.String(String("Welcome")), Tag.String(String("to the shop"))]))
    let o = try ctx.virtual_create(VIRTUAL_KIND_HOLOGRAM, to_bytes(Tag.Compound(spec)))
    try ctx.virtual_show(o, player)
    return o
}
```

Um jogador recebe uma entidade falsa que lhe é mostrada assim que ela está num chunk que o cliente dele tem, e a uma distância na horizontal não maior que o alcance dela ou a distância de visão dele, o que for menor, como uma entidade real. Ela é removida quando sai disso, e enviada de novo quando volta. Um movimento ou uma mudança nos valores é enviado como tal, e uma mudança de tipo ou de mundo a remove e a envia de novo.

Só o cliente vê uma entidade falsa. Ela não se move, não cai nem faz sons por si mesma. O ID de rede dela é negativo, então ela nunca pega nem divide um com uma entidade real. Se o pacote bruto de um plugin faz surgir num cliente uma entidade real com o ID de uma entidade falsa, a falsa passa para outro ID nesse cliente.

Inscreva-se em `virtual_interact` para receber ataques e usos nas entidades falsas que seu plugin mostrou ao jogador. O evento traz o jogador, o identificador do objeto virtual e a ação. Em um uso, também informa a mão, o ponto atingido em relação à entidade e se o jogador estava segurando a tecla de agachar. Esses três valores vêm do cliente. Nenhuma ação do jogo original é executada, e cliques em entidades falsas removidas ao recarregar um plugin são ignorados.

## Recargas e reinícios {#reloads-and-restarts}

Uma recarga remove os objetos da versão antiga de todo jogador assim que a nova versão carrega, e daí em diante os handles antigos estão vencidos. Se a recarga falhar, a versão antiga mantém os objetos dela. Descarregar um plugin, ou desativá-lo após uma falha, remove os objetos dele.

Um reinício a quente leva cada objeto, o handle dele e quem o vê. Um jogador mantido em jogo continua vendo o que via, e um que passa de novo pela configuração recebe os chunks com os blocos falsos dentro. As entidades falsas são removidas e enviadas de novo quando o jogador é assumido. Se um plugin não carregar no novo processo, os objetos dele são removidos e os blocos reais são enviados de novo. Se o que é levado passar de algum limite, como o total de 128 MiB, os objetos que não cabem, na ordem em que foram criados, são removidos do mesmo jeito.

Um jogador que sai não vê nada ao voltar. Mostre os objetos a ele de novo.

Uma tela de contêiner sem bloco por trás é `inventory_open_virtual`, em [Inventários](inventories.md). `player_set_prefix`, em [Jogadores](players.md), também usa a capacidade `virtual`.

Referência (em inglês): [virtual](../../../../../docs/plugins/api/virtual.md).
