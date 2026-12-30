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
| `virtual_create(kind, spec)` | Cria um objeto de um tipo `VIRTUAL_KIND_*` a partir de um compound NBT, ainda sem mostrá-lo a ninguém. Região ou instância global. | `unsupported` para um tipo que não foi feito, `bad_layout` se `spec` não decodifica, `bad_argument` se quebra as regras do tipo, `denied` além dos 4096 objetos do plugin ou dos 128 MiB que os objetos de todos os plugins dividem, `not_found` para um mundo que o servidor não tem, `wrong_phase` em uma chamada `mob_ai`. |
| `virtual_update(object, spec)` | Altera os campos que `spec` traz e reenvia o objeto aos jogadores que o veem. Região ou instância global. | `bad_layout`, `bad_argument`, `not_found` para um mundo que o servidor não tem, `denied` além do limite de um jogador ou dos 128 MiB que os objetos de todos os plugins dividem. |
| `virtual_show(object, player)` | Mostra o objeto a um jogador na região que faz a chamada. Mostrar de novo não faz nada. | `stale_handle` se o jogador saiu, `out_of_region` para um jogador em outro lugar, `denied` além do limite dele ou dos 128 MiB que os objetos de todos os plugins dividem, ou para um diálogo que outro jogador está vendo. |
| `virtual_hide(object, player)` | Oculta o objeto de um jogador na região que faz a chamada. Ocultar de novo não faz nada. | `stale_handle` se o jogador saiu, `out_of_region` para um jogador em outro lugar. |
| `virtual_destroy(object)` | Remove o objeto de todos os jogadores que o veem. Região ou instância global. | |

Toda chamada também falha com `bad_handle` para um handle que não é um dos objetos do plugin, e com `stale_handle` para um já destruído.

Uma chamada do plugin (um handler, uma tarefa ou um comando) pode fazer no máximo 16384 mudanças nos seus objetos, e juntas elas podem tocar no máximo 1048576 blocos falsos: os blocos de um spec contam uma vez, e de novo para cada jogador a quem são enviados quando um objeto é mostrado, escondido, mudado ou destruído. Uma mudança além de qualquer um dos dois limites falha com `denied`, exceto a primeira mudança de uma chamada, que é feita não importa quantos blocos toque, então um objeto mostrado a muitos jogadores sempre pode ser mudado ou destruído.

Os objetos de todos os plugins dividem um total de 128 MiB, então os objetos de um plugin podem deixar sem espaço os de outro. Um objeto conta o que um reinício a quente leva dele: 16 bytes por bloco falso, os campos de uma entidade falsa ou holograma (os mesmos bytes que o limite de 256 KiB dele conta), os campos de uma barra de chefe, um placar, uma entrada da lista ou um diálogo, 64 bytes para uma borda, 16 bytes por jogador a quem é mostrado, e 32 bytes mais os nomes do mundo e do plugin dele. Uma criação, uma exibição ou uma atualização que faça um objeto ocupar mais falha com `denied` se passar do total, e o servidor registra um aviso com o nome do plugin, no máximo uma vez por minuto para cada plugin. Destruir ou esconder um objeto, ou uma atualização que o faça ocupar menos, devolve o espaço.

As mudanças de uma chamada valem quando ela retorna, e são enviadas aos jogadores no fim do tick. As chamadas seguintes na mesma invocação já as veem, então um objeto pode ser criado, mostrado e destruído num só comando. Se a invocação falhar, nenhuma das mudanças dela fica.

## Tipos {#kinds}

| Tipo | O que é |
| --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | [Blocos](#fake-blocks) mostrados no lugar dos reais. |
| `VIRTUAL_KIND_FAKE_ENTITY` | Uma [entidade](#fake-entities-and-holograms), incluindo entidades de exibição e [jogadores falsos](#fake-players). |
| `VIRTUAL_KIND_HOLOGRAM` | [Linhas de texto](#fake-entities-and-holograms) flutuando numa posição. |
| `VIRTUAL_KIND_BOSS_BAR` | Uma [barra de chefe](#virtual-hud). |
| `VIRTUAL_KIND_SCOREBOARD` | Uma [barra lateral, uma equipe ou pontuações](#virtual-hud) na lista de jogadores ou abaixo dos nomes. |
| `VIRTUAL_KIND_TAB_LIST` | Uma entrada, um cabeçalho e rodapé ou jogadores ocultos na [lista de jogadores](#virtual-hud). |
| `VIRTUAL_KIND_DIALOG` | Uma tela de [diálogo](#dialogs). |
| `VIRTUAL_KIND_CAMERA` | Uma posição de [câmera](#camera-and-border) de onde o jogador vê. |
| `VIRTUAL_KIND_WORLD_BORDER` | Uma [borda do mundo](#camera-and-border) que só aquele jogador vê. |

## Diálogos {#dialogs}

Crie um diálogo com `calcite.kit.Dialog.notice`, `Dialog.confirmation` ou um `Dialog` com até oito botões. Passe `dialog.spec()` para `virtual_create(VIRTUAL_KIND_DIALOG, ...)` e chame `virtual_show` para um jogador. Use `virtual_hide` antes de mostrar o mesmo objeto a outro jogador. Uma atualização substitui a especificação inteira.

O título e cada rótulo têm de 1 a 1024 bytes de texto simples. `kind` é `notice` (um botão), `confirmation` (dois) ou `multi_action`.

Um diálogo tem até 16 campos, mostrados na ordem em que você os adiciona:

| Método | Campo | Na resposta |
| --- | --- | --- |
| `text(name, label, max_length: 32, lines: 1, initial: "")` | Uma caixa de texto. | O texto dela, em `fields`. |
| `checkbox(name, label, initial: false)` | Uma caixa de seleção. | Se está marcada, em `flags`. |
| `choice(name, label, options, initial: "")` | Um botão que alterna entre até 64 opções. `options` associa o ID de cada opção ao rótulo dela. Começa em `initial` ou na primeira opção. | O ID escolhido, em `fields`. |
| `number(name, label, start, end, step: 0.0, initial: none)` | Um controle deslizante de `start` a `end`. Começa em `initial` ou em `start`, e com `step` só para em passos inteiros a partir dali. | O número dele, em `numbers`. |

Os nomes e os IDs têm de 1 a 32 letras minúsculas, dígitos e `_`, e dois campos não podem ter o mesmo nome. Uma caixa de texto tem até 64 linhas, e as caixas de texto de um diálogo comportam até 8192 caracteres no total. Em uma caixa de várias linhas, o texto que passa para a linha seguinte também conta, com cerca de 32 caracteres por linha, e um texto `initial` que precisa de mais linhas do que a caixa tem a deixa vazia. `fields` é um jeito mais curto de adicionar até oito caixas de texto de 32 caracteres: associa cada nome ao rótulo dele, e elas vêm antes dos outros campos.

O `start` de um controle deslizante é menor que o `end`, `initial` fica entre os dois e `step` não passa da distância entre eles. O controle só para em `end` se houver um número inteiro de passos até lá.

`paragraph(text)` e `item(stack, description: "", tooltip: true, decorations: true)` adicionam até 16 textos e itens abaixo da mensagem. `stack` é o que `item_make` retorna, `description` aparece ao lado e `decorations` é a quantidade e a barra de durabilidade.

Um plugin que escreve o NBT da especificação por conta própria usa `inputs`, uma lista de compostos com `kind` (`text`, `checkbox`, `choice` ou `number`), `name`, `label` e os argumentos acima com os mesmos nomes, em que `options` é uma lista de `{id, label}`. `body` é uma lista de `{text}` e `{item, description, tooltip, decorations}`. `max_length` e `lines` são int, os valores de um controle deslizante float, e o que está ligado ou não, byte. Um servidor anterior a `inputs` e `body` retorna `bad_argument` para uma especificação que tenha qualquer um dos dois. Todo servidor cujo `abi_version` é 1.18 ou mais recente aceita os dois.

Adicione `@on_dialog fn answered(ctx: GlobalCtx, answer: DialogAnswer) ! AbiError` e inclua sua parte em `@plugin`. A resposta traz o objeto, o jogador, o índice do botão a partir de zero e os valores pelo nome do campo. Os valores vêm do cliente, então não confie no texto deles: ele pode ter caracteres que ninguém consegue digitar na caixa, como `§`. Uma resposta que o diálogo não pode ter dado, por exemplo com uma opção que ele não tem ou um texto longo demais, nunca chega ao plugin. Um diálogo novo substitui o anterior, e cada exibição aceita no máximo uma resposta. O recarregamento invalida a exibição anterior e os diálogos não sobrevivem à reinicialização a quente.

`/nick` pede um apelido e o mostra antes do nome do jogador:

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx, VIRTUAL_KIND_DIALOG}
import calcite.attrs.{command, on_dialog, permission, plugin}
import calcite.kit.{Dialog, DialogAnswer, Source, Text}

@plugin(id: "nick", name: "Nicknames", version: "0.1.0")
pub struct Nicknames {
    use_nick: UseNick
    nick: Nick
    answered: Answered
}

@permission("nick.use")
pub struct UseNick {}

@command("nick", requires: "nick.use")
pub fn nick(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    var ask = Dialog { title: "Nickname", buttons: ["Save", "Cancel"] }
    ask.fields.insert("nickname", "What should people call you?")
    try ctx.virtual_show(try ctx.virtual_create(VIRTUAL_KIND_DIALOG, ask.spec()), player)
}

@on_dialog
pub fn answered(ctx: GlobalCtx, answer: DialogAnswer) ! AbiError {
    try ctx.virtual_destroy(answer.object)
    if answer.button != 0 { return }
    let given = if let text = answer.fields.find("nickname") { text.copy() } else { String() }
    // The text comes from the client, so nothing but letters gets into the markup.
    var clean = String()
    for b in given.to_bytes() {
        if (b >= 65 and b <= 90) or (b >= 97 and b <= 122) { clean.push_str(String.from_utf8([b]) ?? String()) }
    }
    try ctx.player_set_prefix(answer.player, if clean.is_empty() { String() } else { "[{clean}] " })
}
```

Este formulário pede uma cor e um número:

```calx
var form = Dialog { title: "Order wool", buttons: ["Order", "Cancel"] }
let wool = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:white_wool")
try form.item(try ctx.item_make(wool, 1, []), description: "Sheared today")
var colours = LinkedMap<String, String>()
colours.insert("white", "White")
colours.insert("red", "Red")
form.choice("colour", "Colour", colours)
form.number("count", "How many", 1.0, 64.0, step: 1.0)
form.checkbox("gift", "Wrap it")
```

### Diálogos na tela de pausa {#pause-screen-dialogs}

`pause_dialog_set(dialog)` coloca na tela do Esc dos jogadores um botão que abre um diálogo do seu plugin, e `dialog_show(player, dialog)` mostra um a um jogador na hora. As duas recebem o diálogo como ele fica em um pacote de dados, em NBT, e precisam de `virtual`. O cliente faz sozinho o que os botões dizem, como executar um comando como o jogador, então nenhum handler `@on_dialog` é chamado.

- `pause_dialog_set` vale para jogadores que entrarem dali em diante. Chame-a em `"server_started"`, antes que alguém possa entrar, e em `@on_reload`, já que uma recarga ao vivo remove o diálogo. Um valor vazio também o remove.
- O texto do botão é o `external_title` do diálogo. O `title` fica sobre o diálogo.
- As duas retornam `bad_argument` para um diálogo que o vanilla não consegue ler. `pause_dialog_set` retorna `wrong_phase` enquanto o servidor inicia.

O [exemplo Servers](../../plugins/samples/README.md#servers) usa as duas.

## Câmera e borda {#camera-and-border}

A câmera recebe `world`, `pos` (três doubles) e `rotation` (guinada e inclinação, dois floats), opcional. Funciona no mesmo mundo, ao alcance e em um chunk já enviado ao jogador. A borda aceita `center` (dois doubles), `size` (double), `warning_blocks` e `warning_time` (inteiros não negativos, tempo em segundos). Os padrões são os do vanilla. Vence o maior identificador; ao ocultá-lo, volta a próxima visualização ou a do jogo. A borda real não muda.

## Interface virtual {#virtual-hud}

As visualizações só são enviadas aos jogadores selecionados. Sair apaga a visualização do jogador; recarregar remove os objetos do plugin. Se houver sobreposição de barras laterais ou membros de equipes, o maior identificador prevalece. Ao removê-lo, volta a aparecer a próxima visualização ou o placar do mundo.

Os textos aceitam strings ou componentes. Campos inalterados podem ser omitidos, mas o modo do placar não pode mudar.

- `VIRTUAL_KIND_BOSS_BAR`: `title` é obrigatório. `progress` é um ponto flutuante de 0 a 1 (padrão 1). Os inteiros `color`, `overlay` e `flags` valem 0 por padrão e aceitam de 0 a 6, de 0 a 4 e de 0 a 7, respectivamente.
- `VIRTUAL_KIND_SCOREBOARD`: `mode: sidebar` (padrão) aceita `title` e até 15 `lines`. `mode: team` aceita `title`, `prefix` e `suffix` opcionais, `color` inteiro (-1 para nenhuma cor, ou de 0 a 15) e até 64 nomes distintos em `members` (40 bytes cada). `mode: list` e `mode: below_name` aceitam `title` e um composto `scores` com até 64 nomes (até 40 bytes cada) associados a inteiros NBT. O maior identificador prevalece em cada posição de exibição. Ao removê-lo, volta a próxima sobreposição ou o objetivo atual do mundo.
- Ao criar uma entrada (`mode: entry`) de `VIRTUAL_KIND_TAB_LIST`, o campo `label` é obrigatório. Os inteiros `latency` (milissegundos) e `order` são não negativos e valem 0 por padrão. Entradas com `order` maior vêm primeiro. `mode: header_footer` aceita `header` e `footer`. O maior identificador prevalece. Ao removê-lo, volta a próxima sobreposição ou ambos os campos são limpos.

`mode: sidebar` também aceita até 15 `entries` no lugar de `lines`. Cada composto tem um `label` de texto, um `score` inteiro NBT (que pode ser negativo) e um `number_format` opcional: `{mode:"blank"}` oculta o número, `{mode:"styled",style:{bold:1b}}` aplica um estilo e `{mode:"fixed",text:"Pontos"}` substitui o número por texto. Sem formato, o inteiro aparece sem estilo. Uma atualização que define `entries` substitui `lines`, e vice-versa.

`mode: team` também aceita `name_tag_visibility` (`always`, `never`, `hideForOtherTeams`, `hideForOwnTeam`), `collision_rule` (`always`, `never`, `pushOtherTeams`, `pushOwnTeam`) e os booleanos do tipo byte NBT `friendly_fire` e `see_friendly_invisibles` (`0b` ou `1b`). O padrão é `always` para as regras e `0b` para os dois sinalizadores. Essas opções só são enviadas ao jogador que vê a sobreposição e não mudam as colisões nem o combate no servidor.

Com a permissão `virtual`, use `calcite.boss_bars` para mostrar uma barra de chefe aos jogadores escolhidos. Defina o título com `BossBar.named` ou atribua um componente de texto a `title`. Por padrão, a barra começa cheia, rosa e sem divisões, com todos os efeitos desativados.

```calx
import calcite.{AbiError, Player, RegionCtx, VIRTUAL_KIND_BOSS_BAR, VirtualObject}
import calcite.boss_bars.{BarColor, BarFlags, BarOverlay, BossBar}

pub fn charge(ctx: RegionCtx, player: Player) -> VirtualObject ! AbiError {
    var bar = BossBar.named("Charge")
    bar.color = some(BarColor.Blue)
    bar.overlay = some(BarOverlay.Notched10)
    bar.flags = some(BarFlags { darken_screen: true })
    let handle = try ctx.virtual_create(VIRTUAL_KIND_BOSS_BAR, try bar.spec())
    try ctx.virtual_show(handle, player)
    return handle
}

pub fn halfway(ctx: RegionCtx, handle: VirtualObject) ! AbiError {
    let patch = BossBar { progress: some(0.5f32) }
    try ctx.virtual_update(handle, try patch.spec())
}
```

Ao atualizar a barra, os campos omitidos mantêm seus valores. `progress` deve ser um número finito entre 0 e 1, inclusive. Informar `flags` substitui `darken_screen`, `play_music` e `create_fog` de uma só vez. Use `some(BarFlags {})` para desativar os três efeitos. `virtual_hide` oculta a barra para um jogador e `virtual_destroy` a remove para todos.

Use `calcite.scoreboards` para montar um placar. Escolha `Sidebar.plain` para linhas simples ou `SidebarRows.Entries` para definir a pontuação e o formato numérico de cada entrada. Use `ScoreView` com `ScoreSlot.PlayerList` ou `ScoreSlot.BelowName` para exibir pontuações junto aos nomes dos jogadores.

Para criar uma equipe, comece com `var team = TeamView.named("Blue")` e defina `team.members = some(["Alex"])`. Passe `VIRTUAL_KIND_SCOREBOARD` e `try team.spec()` para `virtual_create`. Mostre a equipe a um jogador com `virtual_show`. Para ocultar as etiquetas de nome, defina `let patch = TeamView { name_tag_visibility: some(NameTagVisibility.Never) }` e passe o identificador e `try patch.spec()` para `virtual_update`. Se você omitir `members`, Alex continua na equipe. Use `members: some(List<String>())` para remover todos os membros da equipe virtual.

Com a permissão `virtual`, use `calcite.tab_list` para personalizar a lista que um jogador vê. Crie um objeto para cada modo com `VIRTUAL_KIND_TAB_LIST` e `.spec()`. Use `TabEntry` para uma entrada, `TabHeader` para o cabeçalho e o rodapé e `HiddenPlayers` para os jogadores que deseja ocultar. O modo deve ser mantido nas atualizações.

```calx
import calcite.{AbiError, Player, RegionCtx, Uuid, VIRTUAL_KIND_TAB_LIST, VirtualObject}
import calcite.tab_list.{HiddenPlayers, TabEntry, TabHeader}
import std.nbt.{Tag}

pub fn show_tab_entry(ctx: RegionCtx, viewer: Player) -> VirtualObject ! AbiError {
    var entry = TabEntry.named("Blue team")
    entry.latency = some(35)
    entry.order = some(2)
    let handle = try ctx.virtual_create(VIRTUAL_KIND_TAB_LIST, try entry.spec())
    try ctx.virtual_show(handle, viewer)
    return handle
}

pub fn clear_tab_footer(ctx: RegionCtx, handle: VirtualObject) ! AbiError {
    let patch = TabHeader { footer: some(Tag.String("")) }
    try ctx.virtual_update(handle, try patch.spec())
}

pub fn set_hidden_players(ctx: RegionCtx, handle: VirtualObject, players: own List<Uuid>) ! AbiError {
    let hidden = HiddenPlayers { players: players }
    try ctx.virtual_update(handle, try hidden.spec())
}
```

Passe o identificador de um objeto `TabHeader` para `clear_tab_footer`. Omitir `header` mantém o cabeçalho. Defina o campo que deseja limpar como `some(Tag.String(""))`. Passe para `set_hidden_players` o identificador de um objeto `HiddenPlayers` e até 64 valores distintos de `calcite.Uuid` (`most` e `least`). Cada atualização substitui a lista inteira. Uma lista vazia volta a exibir os jogadores que somente esse objeto ocultava. `hidden.spec()` grava cada UUID como texto.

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

Um objeto de entidade falsa é uma entidade de qualquer tipo que possa ser enviado a um cliente, exceto um dragão do End. Um holograma é uma entidade de exibição de texto que se vira para quem olha para ela, com o texto feito de linhas.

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
| `name` | String | Só [jogador falso](#fake-players). O nome, de 1 a 16 caracteres. Um jogador falso precisa ter um. |
| `skin` | Compound | Só [jogador falso](#fake-players). A skin, como `player_skin` a dá. Uma vazia é a skin padrão, que também vale se nenhuma for dada. |
| `equipment` | Compound | Só entidade falsa, de um tipo vivo. Os stacks que ela segura e veste, como `item_make` os dá, por slot: `mainhand`, `offhand`, `head`, `chest`, `legs`, `feet`, `body` e `saddle`. Um compound vazio esvazia o slot. Precisa da API 1.65. |
| `look_range` | Int | Só entidade falsa, de um tipo vivo. A quantos blocos um jogador pode estar para que ela olhe para ele, de 0 a 64. Cada jogador vê que ela olha para ele mesmo, e quem está mais longe a vê virada conforme a sua `rotation`. Se não for dado é 0, ou seja, nunca. Precisa da API 1.65. |
| `lines` | Lista | Só holograma. Cada linha é uma string ou um componente de texto, no máximo 256. |
| `nbt` | Compound | Valores como os dados salvos da entidade os têm, da lista abaixo. |

`nbt` pode dar `CustomName`, `CustomNameVisible`, `Silent`, `NoGravity`, `Glowing` e `TicksFrozen` para qualquer tipo. Uma entidade de exibição de bloco, item ou texto também pode dar os campos de exibição (`transformation`, `billboard`, `brightness`, `view_range`, `shadow_radius`, `shadow_strength`, `width`, `height`, `glow_color_override`, `interpolation_duration`, `start_interpolation`, `teleport_duration`) e os próprios: `block_state`; `item` e `item_display`; ou `text`, `line_width`, `text_opacity`, `background`, `shadow`, `see_through`, `default_background` e `alignment`. Uma interação pode dar `width`, `height` e `response`. Um valor é lido como o próprio carregamento da entidade o lê, então um que ele não consegue ler fica no padrão. O texto de um holograma vem das `lines`, não de `nbt`.

Uma atualização pode trazer qualquer um desses campos e mantém o resto. Os valores em `nbt` são somados aos dados antes. Um `type` novo pega o alcance desse tipo, a menos que `range` seja dado, e mantém só os valores de `nbt` que qualquer tipo pode ter. O `name` e a `skin` de um jogador falso também se perdem, assim como o `equipment` e o `look_range`. Numa atualização, `equipment` muda só os slots que ela traz. Cada jogador vê no máximo 4096 entidades falsas somando os objetos de todos os plugins. Os campos de um objeto, com suas linhas e os valores de `nbt` de todas as atualizações, ocupam no máximo 256 KiB, suas strings no máximo 65535 bytes cada em Modified UTF-8, e suas listas e compostos no máximo 512 níveis de profundidade como um reinício a quente os leva, onde uma linha fica quatro níveis dentro e um valor de `nbt` dois. Contam para os 1048576 blocos falsos de uma invocação como um, mais um a cada 16 bytes. Uma atualização que traz só `pos`, `rotation` ou os dois conta como um, mais um para cada jogador a quem ela é mostrada, então deixe os outros campos de fora ao mover uma entidade. As entidades falsas e os hologramas de um plugin ocupam no máximo 32 MiB no total, e uma criação ou atualização que passe disso dá `denied`.

Uma atualização também pode trazer `animation`, que uma entidade falsa de um tipo vivo faz uma vez: `swing_main_hand`, `swing_off_hand` ou `hurt`. A mão se move como o item que está nela, e `hurt` não faz som. Só a veem os jogadores que têm a entidade ao alcance naquele momento, e nada dela é guardado. Passe sozinha ou com `pos` e `rotation`, que juntos não contam mais que um movimento. Precisa da API 1.65.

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

Um jogador recebe uma entidade falsa que lhe é mostrada assim que ela está num chunk que o cliente dele tem, e a uma distância na horizontal não maior que o alcance dela ou a distância de visão dele, o que for menor, como uma entidade real. Ela é removida quando sai disso, e enviada de novo quando volta. Um movimento ou uma mudança nos valores é enviado como tal, e uma mudança de tipo, mundo, nome ou skin a remove e a envia de novo.

Só o cliente vê uma entidade falsa. Ela não se move, não cai nem faz sons por si mesma. O ID de rede dela é negativo, então ela nunca pega nem divide um com uma entidade real. Se o pacote bruto de um plugin faz surgir num cliente uma entidade real com o ID de uma entidade falsa, a falsa passa para outro ID nesse cliente.

Inscreva-se em `virtual_interact` para receber ataques e usos nas entidades falsas que seu plugin mostrou ao jogador. O evento traz o jogador, o identificador do objeto virtual e a ação. Em um uso, também informa a mão, o ponto atingido em relação à entidade e se o jogador estava segurando a tecla de agachar. Esses três valores vêm do cliente. Nenhuma ação do jogo original é executada, e cliques em entidades falsas removidas ao recarregar um plugin são ignorados.

## Jogadores falsos {#fake-players}

Uma entidade falsa do tipo `player` é um jogador falso, como um lojista. Precisa da API 1.65. Um servidor mais antigo responde com `bad_argument`.

`calcite.kit.FakeEntity` monta a especificação. Para uma atualização, comece com um vazio e passe só o que muda.

```calx
import calcite.{AbiError, REGISTRY_ITEM, RegionCtx, VIRTUAL_KIND_FAKE_ENTITY, VirtualObject}
import calcite.kit.{FakeEntity, Source}

// Shows the player who ran the command a guard only they see, with their own skin and a sword.
fn guard_for(ctx: RegionCtx, src: Source, x: f64, y: f64, z: f64) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var guard = FakeEntity.player("Guard")
    guard.place(x, y, z, "overworld")
    guard.look(16)
    try guard.skin(try ctx.player_skin(player))
    let sword = try ctx.item_make(try ctx.id_resolve(REGISTRY_ITEM, "minecraft:iron_sword"), 1, [])
    try guard.wear("mainhand", sword)
    let o = try ctx.virtual_create(VIRTUAL_KIND_FAKE_ENTITY, guard.bytes())
    try ctx.virtual_show(o, player)
    return o
}

// Has the guard step to a place and swing its sword.
fn strike(ctx: RegionCtx, guard: VirtualObject, x: f64, y: f64, z: f64) ! AbiError {
    var step = FakeEntity {}
    step.place(x, y, z)
    step.animate("swing_main_hand")
    try ctx.virtual_update(guard, step.bytes())
}
```

Ele funciona como qualquer outra entidade falsa, inclusive nos cliques. Não aparece na lista de jogadores, e o servidor não o conta como jogador. Mesmo assim, o cliente sugere o nome dele ao digitar no chat.

O texto acima da cabeça é o `name`, não `CustomName`. Para colorir, esconder ou completar esse texto, crie uma [equipe](#virtual-hud) com o nome em `members` e mostre-a aos mesmos jogadores. Um jogador falso com o mesmo nome de um real divide a equipe com ele, então o prefixo ou a cor de um aparece também no outro.

Os clientes só mostram uma skin assinada pela Mojang, então informe também a `signature`. Sem ela, mostram a skin padrão.

## Mostrar algo uma única vez {#showing-something-once}

Seis chamadas mudam o que um só jogador vê e não deixam nada para ocultar ou destruir depois. O mundo, a entidade e o que os demais veem continuam como estão. Elas também exigem a capacidade `virtual`.

| Chamada | Mostra | Dura até |
| --- | --- | --- |
| `player_show_blocks` | Até 4096 blocos diferentes. | O cliente receber o bloco de novo. |
| `player_show_block_entity` | Outros dados em uma entidade de bloco, como o texto de uma placa. | O cliente receber outros dados ou outro bloco ali, ou o jogador quebrá-lo. |
| `player_show_destroy_progress` | Rachaduras em um bloco. | Você removê-las ou passarem 20 segundos. |
| `player_show_equipment` | Outro equipamento em um jogador, mob ou suporte de armaduras. | Mudar o que há de verdade no slot ou o cliente perder a entidade de vista. |
| `player_show_effect` | Um efeito de status em uma entidade viva. | Você mostrar que ele sumiu. |
| `player_show_entity_event` | Um evento de uma entidade, como o uso de um totem. | Terminar de ser reproduzido. |

O servidor não guarda nada do que mostrou. Ele reenvia um bloco quando este muda, o chunk é reenviado ou o jogador o usa, e também assim que o jogador fica em pé sobre ele sem que haja algo ali de verdade, então um piso mostrado assim some sob os pés dele. Quebrar um bloco mostrado onde não há nada de verdade não o elimina, porque o cliente o coloca de volta. Para tudo o que precisa permanecer, use um [bloco falso](#fake-blocks) ou uma [entidade falsa](#fake-entities-and-holograms).

`calcite.illusions` monta o que as chamadas recebem e desfaz o que foi mostrado. Neste exemplo, a arma de um chefe se quebra em um bloco que só `viewer` vê, até `mend` mostrar o que há ali de verdade:

```calx
import calcite.{AbiError, BlockPos, Entity, Player, RegionCtx}
import calcite.equipment.{Slot}
import calcite.illusions.{ShownBlocks, ShownGear, break_event, crack_stage, restore_gear}

fn shatter(ctx: RegionCtx, viewer: Player, boss: Entity, at: BlockPos, state: u32) ! AbiError {
    var block = ShownBlocks {}
    block.put(at, state)
    try block.send(ctx, viewer)
    try ctx.player_show_destroy_progress(viewer, some(boss), 0, at, try crack_stage(0.5f32))
    var gear = ShownGear {}
    try gear.wear(Slot.MainHand, [])
    try gear.send(ctx, viewer, boss)
    try ctx.player_show_entity_event(viewer, boss, break_event(Slot.MainHand))
}

fn mend(ctx: RegionCtx, viewer: Player, boss: Entity, at: BlockPos) ! AbiError {
    var block = ShownBlocks {}
    block.restore(at)
    try block.send(ctx, viewer)
    try ctx.player_show_destroy_progress(viewer, some(boss), 0, at, -1)
    try restore_gear(ctx, viewer, boss)
}
```

O que o cliente não tem é omitido sem erro: blocos em chunks que ele não recebeu e entidades longe demais para ele ou [ocultas dele](players.md#hiding-players-and-entities). Vale saber:

- Um efeito que o jogador vê em si mesmo age no próprio cliente dele. A levitação o ergue, e o servidor o expulsa por voar.
- Um cliente nunca encerra um efeito sozinho. `hide_effect` mostra que ele sumiu, e `restore_effect` mostra aos jogadores o que eles têm de verdade.
- As rachaduras pertencem a quem as causa e só aparecem em um bloco por vez. Para rachaduras que ninguém causa, passe um número abaixo de 0 no lugar da entidade. Todos os plugins compartilham esses números.
- Uma instância live pode fazer as três primeiras chamadas, com um número para as rachaduras. As outras procuram uma entidade em uma região e falham ali com `unsupported`.

## Recargas e reinícios {#reloads-and-restarts}

Uma recarga remove os objetos da versão antiga de todo jogador assim que a nova versão carrega, e daí em diante os handles antigos estão vencidos. Se a recarga falhar, a versão antiga mantém os objetos dela. Descarregar um plugin, ou desativá-lo após uma falha, remove os objetos dele.

Um reinício a quente leva cada objeto, exceto os diálogos, com o handle dele e quem o vê. Um jogador mantido em jogo continua vendo o que via, e um que passa de novo pela configuração recebe os chunks com os blocos falsos dentro. As entidades falsas são removidas e enviadas de novo quando o jogador é assumido. Se um plugin não carregar no novo processo, os objetos dele são removidos e os blocos reais são enviados de novo. Se o que é levado passar de algum limite, como o total de 128 MiB, os objetos que não cabem, na ordem em que foram criados, são removidos do mesmo jeito.

Um jogador que sai não vê nada ao voltar. Mostre os objetos a ele de novo.

Uma tela de contêiner sem bloco por trás é `inventory_open_virtual`, em [Inventários](inventories.md). `player_set_prefix` e `player_set_suffix`, em [Jogadores](players.md), também usam a capacidade `virtual`.

Referência (em inglês): [virtual](../../../../../docs/plugins/api/virtual.md).
