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

O host busca mundos, lê blocos e heightmaps nas chamadas de região, e define blocos nas chamadas de região que não são de um provedor de [IA de mobs](providers.md#mob-ai), de [combate](providers.md#combat) ou de [regras de blocos](providers.md#block-rules). Uma [verificação de permissão](providers.md#permission-checks) não faz nenhuma das duas coisas, e ali essas chamadas retornam `wrong_phase`.

## Mundos {#worlds}

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `world_by_name(name)` | O mundo carregado de um ID de dimensão, como `minecraft:the_nether`. | `not_found`. `wrong_phase` onde o host não tem lista de mundos. |
| `world_name(world)` | O ID de dimensão do mundo. Também funciona em chamadas de worldgen. | `stale_handle` para um mundo que não está carregado. |
| `world_top_y(world, x, z, heightmap)` | O Y acima do bloco mais alto de uma coluna, por um dos heightmaps do vanilla, `HEIGHTMAP_WORLD_SURFACE` e os outros, a partir dos mesmos blocos que `block_get` lê. | `bad_argument` para `HEIGHTMAP_WORLD_SURFACE_WG` e `HEIGHTMAP_OCEAN_FLOOR_WG`, que só um chunk sendo gerado guarda. `out_of_region` para outro mundo ou uma coluna fora da região que chama. `not_found` onde o chunk da coluna não está totalmente carregado. `stale_handle` para um mundo que não está carregado. `wrong_phase` na chamada de um provedor de permissões. |
| `world_play_sound(world, sound, at, volume, pitch)` | Toca um evento de som para os jogadores ao alcance. Volume e tom normais são 1. | |
| `world_particles(world, particle, at, spread, count, speed)` | Mostra partículas aos jogadores ao alcance, como `/particle` faz. | |
| `world_create(name, settings)` | Cria ou carrega um mundo no namespace do plugin, pronto a partir do próximo tick. `settings` é um compound NBT: `dimension_type`, `generator`, `storage` e `seed`. Só na instância global. Exige o recurso e a capacidade `dynamic_worlds`. Consulte o identificador retornado com `world_name`: `pending`, o nome do mundo pronto ou `io_error`. | `conflict` se o nome já estiver carregado ou pendente. |
| `world_open_state(world)` | Retorna `pending`, `ready` ou `failed`. O mundo é publicado no primeiro limite de tick após a abertura bem-sucedida; antes disso, não pode ser encontrado pelo nome. O identificador pode continuar pendente após o próximo tick enquanto a abertura é preparada. | `stale_handle` |
| `world_unload(world, save)` | Descarrega um mundo que o plugin criou. Recusa a operação se houver algum jogador no mundo, sem movê-lo. Teletransporte os jogadores para fora e tente novamente. Só informa sucesso após persistir as gravações de forma durável. Exige `dynamic_worlds`. Passe `true` em `save` e repita a chamada para consultar o resultado após `pending`. | `conflict` se houver jogadores ou trabalho pendente. |

Um plugin não confiável só recebe a capacidade `dynamic_worlds` se o operador a conceder em `plugins/capabilities.toml`. Um plugin confiável a recebe ao pedir. O registro de entradas guarda os resultados de abertura e descarregamento. A reprodução usa esses resultados sem abrir o armazenamento nem gravar alterações. Com `rescue-journal=true` (o padrão), o servidor registra os mundos Anvil dinâmicos no diário de recuperação e recupera o armazenamento antes que os plugins possam reabri-los.

`storage_claim(target, format)` registra, no carregamento, uma oferta de armazenamento com nome e versão de formato diferente de zero. `anvil` e `memory` são nomes reservados. A seleção negociada de provedores continua desativada; registrar uma oferta não abre o armazenamento.

No callback de um provedor fixado, `storage_file_read`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove` e `storage_file_sync` usam o identificador opaco da solicitação de abertura. Só funcionam no worker de armazenamento com o identificador ativo da instância. Os nomes são relativos ao diretório do armazenamento e seguem as regras da sandbox de arquivos do plugin.

Para clonar um modelo, configure `world-templates` em `calcite.properties` com um diretório absoluto ou relativo ao universo do servidor. Coloque um mundo Anvil fechado em uma subpasta e passe o nome dela como a string NBT opcional `source` para `world_create`. Use letras ASCII minúsculas, dígitos, `_` e `-`. O Calcite copia `region`, `entities`, `poi` e `data` fora do tick e publica o mundo na barreira. Se o destino já existir, ele é reaberto sem ser sobrescrito. `level.dat` e os arquivos de jogadores não são copiados; as configurações de criação definem a dimensão e o gerador.

`world_snapshot(world)` salva e descarrega um mundo vazio e substitui seu único snapshot. `world_rollback(world)` descarrega o mundo e restaura o snapshot. `world_delete(world)` descarrega e exclui a instância e o snapshot, sem alterar o modelo. Essas operações exigem um mundo Anvil dinâmico e `rescue-journal=false`. Só podem ser realizadas em mundos que o servidor criou do zero ou clonou de um modelo. Repita a chamada após `pending`. Uma pasta preexistente sem a marca de propriedade do servidor retorna `conflict`. Também ocorre `conflict` se houver jogadores ou trabalho pendente; ninguém é movido. Após fechar o mundo, reabra-o pelo nome com `world_create` para obter um novo identificador. A reprodução usa os resultados registrados sem realizar operações de arquivo.

## Bordas reais do mundo {#real-world-borders}

Em um contexto global, use `world_border(world)` para ler o centro, os diâmetros atual e alvo e os ticks restantes da borda real. Com `world_write`, use `world_set_border_center(world, x, z)` e `world_set_border_size(world, diameter, ticks)`. Para reduzir a borda para 40 blocos em 30 segundos, passe `40.0, 600`; use zero ticks para mudar o tamanho imediatamente. Nenhuma chamada precisa de `console`. As funções validam e enfileiram a mudança, aplicada na barreira do tick após uma chamada bem-sucedida e descartada se a chamada falhar. Apenas esse mundo muda. Ao contrário da borda virtual, a real afeta o jogo.

Com `world_write`, um plugin global também pode alterar o PvP (`world_set_pvp`), a regra de geração de criaturas (`world_set_spawning`), a dificuldade (`world_set_difficulty`), o relógio padrão (`world_set_time`) e o clima (`world_set_weather`) do mundo selecionado. As mudanças também são aplicadas na barreira do tick após uma chamada bem-sucedida.

`terrain_block_get` e `terrain_top_y` consultam destinos fora da região da chamada. Retornam `pending` até o chunk ficar completo, sem carregá-lo. Com `world_write`, `terrain_request` enfileira um ticket temporário sem mover o jogador. Consulte novamente em um tick posterior.

## Blocos {#blocks}

As escritas recebem flags [`BlockUpdate`](../../../../../docs/plugins/api/types.md#blockupdate), como o `setBlock` do vanilla. O valor usual é `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`. As escritas exigem `world_write`.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `block_get(world, pos)` | O estado de bloco em uma posição, do mundo como ele está enquanto a chamada roda. No `sense` de `mob_ai` é como estava antes de qualquer entidade se mover neste tick, em `act` como está no início do turno do mob, com o que os turnos anteriores mudaram, e em uma chamada `combat` como está no momento do golpe. Acima e abaixo do mundo é `minecraft:void_air`. | `out_of_region` para outro mundo ou uma posição fora da região que chama. `not_found` onde o chunk dela não está totalmente carregado. `stale_handle` para um mundo que não está carregado. `wrong_phase` na chamada de um provedor de permissões. |
| `block_set(world, pos, state, flags)` | Define o estado de bloco em uma posição, como o `setBlock` do vanilla faz com `flags`, depois que a chamada dá certo. Veja [Quando os blocos são definidos](#when-blocks-are-set). | `bad_argument` para uma posição acima ou abaixo do mundo, um estado que não existe ou uma flag desconhecida. `out_of_region` para outro mundo ou uma posição fora da região que chama. `not_found` onde o chunk dela não está totalmente carregado. `budget_exceeded` ao passar de 32.768 blocos em uma chamada, contando os dos serviços dela. `stale_handle` para um mundo que não está carregado. `wrong_phase` em uma chamada `mob_ai`, `combat` ou `block_rules` ou na chamada de um provedor de permissões. |
| `blocks_read(world, box)` | Todos os estados em um `BlockBox`, incluindo os dois cantos, como `u32`s little-endian na ordem Y, depois Z, depois X, então X muda mais rápido. No máximo 4.096 blocos, como um cubo de 16 por 16 por 16. Cada bloco como `block_get` o lê. | `bad_argument` para mais de 4.096 blocos ou um lado invertido. `out_of_region` para outro mundo ou uma caixa que alcança um chunk fora da região que chama. `not_found`, sem ler nada, onde um chunk da caixa não está totalmente carregado. `stale_handle` para um mundo que não está carregado. `wrong_phase` na chamada de um provedor de permissões. |
| `blocks_write(world, box, states, flags)` | Define todos os estados em uma caixa, na mesma ordem, cada um como `block_set` o define. No máximo 4.096 blocos. | `bad_argument` para mais de 4.096 blocos, um lado invertido ou estados que não têm 4 bytes por bloco. Qualquer recusa que `block_set` daria a um dos blocos recusa a caixa inteira, e nada é definido. |
| `block_entity_nbt_read(world, pos)` | O NBT de uma entidade de bloco, como `/data get block` o mostra. | `out_of_region`, `not_found`. |
| `block_entity_nbt_merge(world, pos, nbt)` | Mescla NBT em uma entidade de bloco, como `/data merge block` faz, e a envia aos clientes. | `out_of_region`, `not_found`. |
| `container_set_loot_table(world, pos, table, seed)` | Define a tabela de saque ainda não gerada e a semente de um contêiner carregado nesta região, como `/data merge block`. Requer `world_write`. Chame depois de `block_set` para configurar um contêiner recém-colocado na mesma chamada. Zero usa a fonte aleatória normal. | `bad_argument` se o ID for inválido ou o bloco não aceitar uma tabela de saque. |

## Quando os blocos são definidos {#when-blocks-are-set}

As escritas de uma chamada não são definidas enquanto ela roda. O host confere cada uma quando a chamada a faz e a guarda com a chamada. Só uma chamada que dá certo define os blocos dela: uma que retorna um erro, falha ou fica sem tempo não define nenhum, enquanto uma chamada anterior no mesmo passo ainda define os dela.

Os blocos são definidos quando termina o passo que fez a chamada. Um passo é um comando, um pacote e os eventos que ele dispara, a resposta a uma sugestão, a saída de um jogador, ou o tick de um bloco ou de uma entidade. A entrada de um jogador é um passo próprio quando entra no jogo. Um tick roda os callbacks dos jogadores em três passos, nesta ordem: a E/S concluída, as mensagens entregues quando o tick começa, as entradas cujos callbacks ainda não rodaram e o `tick_start`; o tick global com suas mensagens e tarefas globais; e depois as demais mensagens e tarefas que vencem nesse tick. Um passo posterior vê os blocos definidos por um anterior, mas uma tarefa não vê os blocos definidos por outra tarefa que vence no mesmo passo. Os blocos são definidos na ordem em que as chamadas os fizeram, depois do que o passo enfileirou antes deles. O que definir os blocos dispara vem em seguida, rodada a rodada: atualizações de vizinhos, callbacks de blocos e as escritas que eles fazem. Uma cadeia com mais de 512 rodadas para aí, e o servidor registra quantos blocos pulou. Definir um bloco e o callback que ele dispara ocupam uma rodada cada, então um callback que define um bloco que o chama de novo se repete umas 256 vezes.

Os handlers de `tick_end` formam um passo separado após o processamento dos mundos e das conexões. As escritas na fila são aplicadas juntas quando o handler global termina.

Então nem a chamada nem os handlers depois dela no mesmo passo leem as escritas dela: `block_get` logo depois de `block_set` dá o estado antigo. O host não consegue mostrar uma escrita antes de defini-la, porque o que o `setBlock` deixa pode ser diferente do estado pedido. Areia definida no ar cai, uma tocha sem nada embaixo se solta, e o `onPlace` de um bloco pode mudá-lo. Definir os blocos só depois que a chamada dá certo também faz uma chamada que falha no meio deixar o mundo como estava.

## Restaurar mudanças {#restoring-changes}

A API 1.5 adiciona `world_restore(world, plan)`, que desfaz um grupo de mudanças relacionadas, como um baú quebrado, os itens que ele derrubou e o que os jogadores pegaram deles. Ela só muda essas coisas se os blocos, os itens e os slots ainda tiverem o que o plano espera. Caso contrário, informa um conflito e não muda nada.

A chamada exige `world_write` e `action_audit`, que o operador concede em `plugins/capabilities.toml`, e um handler de `"world_restore_result"`, o único lugar onde o resultado chega. Faça a chamada a partir de uma chamada de região, como um comando ou uma tarefa. Os handlers dos [eventos de registro de ações](events.md#blocks-items-and-inventories) não podem fazê-la, então guarde os registros deles com `data_write` e monte o plano a partir deles depois.

O plano é um composto NBT:

| Chave | Contém |
| --- | --- |
| `key` | Um Long opcional, devolvido no resultado. |
| `flags` | Flags `BlockUpdate` opcionais para os blocos, um Int. Precisam incluir `BLOCK_UPDATE_SUPPRESS_DROPS` e `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`, então um contêiner que o plano substitui não derruba nada. O padrão adiciona `BLOCK_UPDATE_NEIGHBORS \| BLOCK_UPDATE_CLIENTS`. |
| `blocks` | Os blocos a definir. Cada um tem `pos` (três inteiros), `expect` (o estado que precisa estar lá, como o `after` de um registro de quebra o escreve), `state` (o estado a definir, como o `before` dele o escreve), um `expect_entity` opcional (a entidade de bloco que precisa estar lá; sem ele, nenhuma) e um `entity` opcional (os dados da nova entidade de bloco, no lugar dos que ela tinha, então um contêiner fica só com os `Items` que ele dá; um `minecraft:vault` mantém o `server_data` dele se este não trouxer um). Sem `entity`, a entidade de bloco fica como definir o bloco a deixa. |
| `items` | Itens derrubados a recolher. Cada um tem `uuid` (a string UUID da entidade de item, como `spills` e os registros de coleta a dão), `expect` (a pilha que ele precisa ter, quantidade incluída) e um `take` opcional (quantos, de 1 até a quantidade da pilha; o padrão é todos). |
| `slots` | Slots de jogador a definir. Cada um tem `player` (uma string UUID), `slot` (um slot de menu de 9 a 45, numerado como os registros de coleta numeram), um `expect` opcional (a pilha que precisa estar lá; omita para um slot vazio) e um `set` opcional (a pilha a colocar; omita para esvaziá-lo). |

Um plano nomeia no máximo 4.096 entradas, e nenhuma duas vezes. O host confere o plano quando a chamada é feita:

* `bad_argument` para um plano vazio ou malformado, um estado que não pode ser interpretado, uma pilha que não é uma pilha, um `take` fora do intervalo, um slot cujo `set` é o seu `expect` ou `flags` sem `BLOCK_UPDATE_SUPPRESS_DROPS` e `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`. Também para um `entity` cujos `Items` não são cada um uma pilha com um `Slot` próprio e quantidade de 1 ou mais, ou que se encheria sozinho: um com `LootTable` ou `ejecting_loot_table`, ou com um componente `container` ou `container_loot`, com ou sem `minecraft:`.
* `conflict` para um plano que deixaria mais de algum item do que encontra. Para cada tipo de item (o ID e os componentes dele), o que as tags `entity` do plano têm acima do `expect_entity` delas, mais o que as pilhas `set` têm acima do `expect` delas, não pode passar do que os `items` recolhem. Um `entity` tem as pilhas dos seus `Items`, `Book`, `RecordItem` e `item`, e as do `server_data.items_to_eject` de um `minecraft:vault`; um bloco sem ele não conta, nem o `server_data` de um `expect_entity` quando o `entity` não traz um, porque o `minecraft:vault` o mantém. Os blocos em si não contam, nem aquilo de que são feitos, como os `sherds` de um vaso decorado, nem itens dentro de outros itens, como o conteúdo de uma caixa de shulker. Então recolha também o item que o próprio contêiner quebrado derruba, além do conteúdo dele. A verificação impede que desfazer copie itens; ela não limita o que `world_write` pode criar de outras formas.
* `out_of_region` para um bloco fora da região que chama, e `wrong_phase` e `stale_handle` onde `block_set` os daria. Os itens podem estar em qualquer lugar do mundo, e os slots podem ser de qualquer jogador online. Um plugin sem assinatura de `"world_restore_result"`, ou uma chamada que não pode fazê-la, também recebe `wrong_phase`.
* `budget_exceeded` para um plano com mais de 4.096 entradas ou 1 MiB, ou quando 256 restaurações já estão esperando.

O plano roda quando o próximo tick começa, no máximo 16 por tick na ordem em que foram feitos, e no máximo 256 esperam somando todos os plugins, contando os que rodam neste tick e os resultados ainda não entregues. Então o servidor compara cada entrada com o mundo:

* Um bloco entra em conflito se o chunk dele não está totalmente carregado (`unloaded`), se o estado ou a entidade de bloco dele não são o que o plano espera (`changed`), se ele tem um `entity` e o `state` dele não tem uma entidade de bloco que o receba (`no_block_entity`), ou se a caixa de outro plugin o recusa (`guarded`).
* Um item entra em conflito se não há nenhum item derrubado com o UUID dele naquele mundo (`missing`), ou se a pilha dele não é `expect` (`changed`). Um item que se juntou a outro, entrou em um funil ou sumiu está faltando.
* Um slot entra em conflito se o jogador dele não está online (`offline`), ou se o slot não tem `expect` (`changed`).

Se algo entra em conflito, o servidor não muda nada. Caso contrário, ele recolhe os itens, define os slots e depois define os blocos em ordem, cada um com o `entity` dele. Só quando todos estão definidos, e se os `flags` têm `BLOCK_UPDATE_NEIGHBORS`, os vizinhos deles são avisados, na mesma ordem, para que a saída de um bloco não quebre outro que o plano define, como a base de um pistão depois da cabeça. As atualizações de forma ainda acontecem quando cada bloco é definido, então um plano que remove um bloco e o que está apoiado nele deve listar primeiro o que está apoiado. Nos dois casos, cada handler de `"world_restore_result"` do plugin recebe um `record` uma vez, um tick depois o handler para o qual o orçamento do plugin não tinha mais tempo, com:

| Chave | Contém |
| --- | --- |
| `schema` | Int 1. |
| `key` | O `key` do plano, se ele tinha um. |
| `tick`, `time` | O tick do servidor e o horário Unix em milissegundos. |
| `world` | O ID da dimensão. Omitido se o mundo foi descarregado. |
| `outcome` | `"applied"` ou `"conflict"`. |
| `conflicts` | Um composto por conflito: `kind` (`"block"`, `"item"`, `"slot"` ou `"world"`), `index` (a posição dele na lista do plano), `reason` (`"unloaded"`, `"changed"`, `"missing"`, `"offline"` ou `"no_block_entity"`) e, para `changed`, `found`: o estado como texto, ou a entidade de bloco, a pilha ou o slot encontrados, um composto vazio se não havia nada. Vazio quando aplicado. |
| `op` | Quando aplicado, o número de ação local da sessão, do mesmo contador que o `op` dos registros. |
| `failed` | Quando aplicado, um composto por entrada que não teve efeito, com `kind`, `index` e `reason` `"failed"`: um item cuja quantidade não pôde ser definida, ou um bloco que não era o `state` dele depois que todos foram definidos, como uma TNT acesa ao ser colocada, ou cujo `entity` não carregou ou perdeu uma pilha que dava, como uma num slot que o contêiner não tem. Ausente quando todas as entradas tiveram efeito. |
| `trimmed` | Byte 1 quando o registro passaria do limite de 1 MiB dos eventos, então o `found` de cada conflito fica de fora. |

```calx
@on("world_restore_result")
pub fn restored(ctx: GlobalCtx, e: Event) ! AbiError {
    let Tag.Compound(record) = e.fields["record"] else fail AbiError { code: -1 }
    let Tag.String(outcome) = record["outcome"] else fail AbiError { code: -1 }
    try ctx.log(LOG_LEVEL_INFO, "restore {outcome}")
}
```

## Proteger, registrar e editar um mundo {#protect-log-and-edit}

A API 1.8 tem chamadas próprias para proteção de regiões, registro de mudanças e edições grandes. `calcite.world_tools` as oferece com tipos. Peça `action_audit` para ler as mudanças e `world_write` para o resto. As chamadas diretas são `world_changes_watch`, `world_changes_read`, `world_guards_set`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_copy`.

`set_guards` substitui as caixas que este plugin protege num mundo. O servidor as aplica sozinho, sem chamar o plugin, a explosões, fogo, fluidos, pistões, criaturas, crescimento e às outras causas de [`world_guards_set`](api/world.md#world_guards_set). Use `deny_from_outside` para parar a água ou um pistão na borda sem afetar os de dentro. Em caixas sobrepostas, vale a de maior prioridade que menciona a causa. As caixas sobrevivem a uma recarga e a uma falha que desative o plugin, então defina-as de novo só quando mudarem. Elas são salvas com o mundo, então valem desde o primeiro tick após um reinício, e as de um plugin ausente esperam por ele.

As mesmas caixas impedem jogadores de quebrar, construir, abrir recipientes, usar portas, ferir animais e as demais ações, de `ACT_BREAK` a `ACT_WARP`; `all_player_acts` reúne as habituais. `members` escolhe qual das listas dadas a `set_guards` pode fazê-las, `exempt` lista jogadores que nenhuma caixa recusa, `message` é mostrada a quem é recusado e `corners` recorta a caixa num polígono.

As caixas também podem recusar entrar (`ACT_ENTER`) e sair (`ACT_LEAVE`), soltar e pegar itens, pérolas do Ender e fruta do coro e, com `all_commanded`, o que comandos e outros plugins mudam. As caixas de um plugin nunca o impedem, e um comando ou uma edição feitos para um membro passam. O teletransporte de um comando, entrar no servidor e renascer sempre podem pôr um jogador dentro, e `/summon` e `/kill` não são recusados. Com `mobs`, o que uma caixa diz do surgimento trata só desses tipos de entidade. Dê um `tag` a uma caixa e `"player_boxes_changed"` avisa este plugin quando um jogador entra ou sai, seja como for. Para decidir você mesmo uma ação, cancele `"block_break"`, `"block_place"`, `"player_interact_block"`, `"player_interact_entity"` ou [`"player_attack_entity"`](events.md).

`watch_changes` guarda cada mudança posterior de um bloco do mundo, e dos slots de recipientes e dados de entidades de bloco, a menos que `data` seja false. Cada mudança indica a causa e, quando o servidor sabe, o jogador ou a entidade, o plugin e o bloco de origem. A geração do mundo não é registrada. Com `items`, guarda também o caminho de cada item solto: solto, pego, unido a outro ou perdido, com seu UUID em `ItemIds.of`. Um que passa por um portal é perdido num mundo e surge no outro. Com `entities`, guarda molduras, quadros, suportes de armadura, barcos, carrinhos e cristais do End colocados e perdidos, com os dados para repô-los.

Leia as páginas com `read_changes` e guarde cada uma antes de continuar a partir do seu `next`, que permite ao servidor esquecer as anteriores. Se `missed` não for 0, o plugin leu devagar demais e essas mudanças se perderam.

`Edit` reúne blocos para `queue`, que os distribui entre ticks e carrega os chunks necessários. Defina cada bloco uma só vez, pois as partes de uma edição grande andam lado a lado. `read_edit` dá o progresso e, no fim, as linhas que a desfazem. `queue_rows` as aplica e deixa os blocos que mudaram depois. Uma edição não sobrevive à parada do servidor. As caixas de outro plugin podem impedir blocos de uma edição, que contam como conflitos. `set_line` e `fill` ocupam o mesmo que um bloco para cada fileira a leste, `set_biome` define biomas, e `add_entity` e `remove_entity` adicionam e removem entidades; tudo isso volta ao desfazer.

`copy_area` copia uma caixa de até 268.435.456 blocos, perto ou longe, com os dados das entidades de bloco e, se pedido, os biomas e as entidades. Leia as linhas com `read_edit` quando terminar e cole cada página com `paste`, deslocada o quanto quiser, ou passe por `rows_in` para girá-las ou filtrá-las antes. As cópias, edições e linhas de desfazer de um plugin ocupam no máximo 64 MiB num mundo. Consultar as caixas leva bem menos de um microssegundo, por mais que existam, observar acrescenta um pouco a cada mudança de bloco, e nada é registrado num mundo que nenhum plugin observa.

```calx
import calcite.{AbiError, BlockPos, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_PVP, Edit, Guard, all_explosions, all_fire, all_fluids, all_player_acts, mask_of, read_changes, set_guards, watch_changes}

@plugin(id: "keeper")
pub struct Keeper {
    keep: Keep
    floor: Floor
    recent: Recent
}

@command("keep")
pub fn keep(ctx: RegionCtx) ! Text {
    match protect(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn protect(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    try watch_changes(ctx, world)
    try set_guards(ctx, world, [Guard {
        min: BlockPos { x: -64, y: -64, z: -64 },
        max: BlockPos { x: 63, y: 319, z: 63 },
        deny: all_player_acts() | all_explosions() | all_fire() | mask_of([ACT_PVP]),
        deny_from_outside: all_fluids(),
        message: "This is spawn",
    }])
}

@command("floor")
pub fn floor(ctx: RegionCtx) ! Text {
    match lay(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:stone"))
    var edit = Edit.new()
    edit.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 63, y: 80, z: 63 }, stone)
    _ = try edit.queue(ctx, world, rate: 2048)
}

@command("recent")
pub fn recent(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let page = try read_changes(ctx, world, most: 256)
    for change in page.changes {
        let cause = page.causes[change.cause].copy()
        try ctx.log(LOG_LEVEL_INFO, "{change.pos.x} {change.pos.y} {change.pos.z}: cause {cause.kind}")
    }
}
```

## Chunks {#chunks}

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | Os estados e biomas de uma seção inteira, como uma `ChunkSection`. | `out_of_region`, `not_found`. |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | Substitui uma seção inteira, recalcula a iluminação dela e a envia aos clientes. Exige `world_write`. | `out_of_region`, `not_found`. |
| `chunk_at(world, chunk_x, chunk_z)` | O chunk nessas coordenadas de chunk, para ler o NBT dele. | `out_of_region`, `not_found`. |
| `chunk_nbt_read(chunk)` | O NBT do chunk como o Anvil o salva, em um buffer temporário para `scratch_read`. | `out_of_region`, `not_found`. |

`player_play_sound` e `player_particles` enviam só ao jogador escolhido, sem verificar a distância no servidor. As duas funções de partículas só aceitam tipos sem opções.

As chamadas de dados de entidades de bloco e chunks exigem uma chamada comum de região e um chunk completo nela. As escritas são aplicadas após uma chamada bem-sucedida; as leituras veem os dados confirmados. O identificador retornado por `chunk_at` pode ser guardado entre chamadas. O de um evento de chunk só é válido durante o callback. Cada leitura verifica se o chunk continua totalmente carregado na região de quem fez a chamada. Leia o NBT do Anvil sem compressão com `scratch_read` e libere com `scratch_free`.

## Espelhar e girar uma seleção

Use `blocks_transform` para espelhar um volume de estados de bloco e depois girá-lo. Confira o buffer resultante antes de gravá-lo no mundo. Trate os dados das entidades de bloco separadamente.

Referência (em inglês): [world](../../../../../docs/plugins/api/world.md), [block](../../../../../docs/plugins/api/block.md).
