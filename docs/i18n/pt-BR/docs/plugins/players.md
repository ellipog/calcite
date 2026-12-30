---
title: Jogadores
description: Como encontrar jogadores, ler onde estão e enviar mensagens a eles, teleportá-los e alterá-los.
---

# Jogadores

Um plugin identifica um jogador por um handle `Player`. Os handlers recebem um do evento (`e.player("player")`), e `server_players`, `player_by_name` e `player_by_uuid` buscam jogadores. Um handle representa uma sessão: depois que o jogador sai, `player_online` responde que não e as outras chamadas falham com `stale_handle`.

Um jogador na tela de morte continua online. É possível ler o inventário, a comida, a experiência e os progressos dele, mas as chamadas que os alteram ou usam a entidade do jogador falham com `stale_handle` até ele renascer. Versões mais antigas do Calcite também recusam as leituras.

Para consultar os dados de um jogador vivo, importe `calcite.player_history.{PlayerHistory}` e chame `try PlayerHistory.read(ctx, player)` em um manipulador de região, de servidor ou ao vivo. Você recebe a pontuação da tela de morte, o tempo de sono, a exaustão, o modo de jogo anterior se for conhecido, se o jogador já viu os créditos e os avisos dos emissores de gritos de sculk. O local da última morte e o ponto de renascimento escolhido podem estar ausentes. A dimensão e a posição do bloco não indicam se é seguro renascer lá.

A chamada lê todo o composto da entidade uma vez, com os mesmos limites de região e de 1 MiB de `entity_nbt_read`. Reutilize o resultado durante a chamada. Se você já tem o composto, use `PlayerHistory.from_nbt(tag)`.

```calx
import calcite.{AbiError, GAME_MODE_ADVENTURE, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell, to_bytes}
import std.nbt.{Tag}

@plugin(id: "lobby", name: "Lobby", version: "0.1.0")
pub struct Lobby {
    join: Join
}

// Everyone joins in adventure mode, on the lobby team, with bread in the
// first hotbar slot if it's empty.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    if try ctx.player_game_mode(player) != GAME_MODE_ADVENTURE {
        try ctx.player_set_game_mode(player, GAME_MODE_ADVENTURE)
    }
    try ctx.team_create(String("lobby"))
    try ctx.player_set_team(player, String("lobby"))
    let bag = try ctx.player_inventory(player)
    if (try ctx.inventory_get(bag, 0)).is_empty() {
        var bread = LinkedMap<String, Tag>()
        bread.insert(String("id"), Tag.String(String("minecraft:bread")))
        bread.insert(String("count"), Tag.Int(3))
        try ctx.inventory_set(bag, 0, to_bytes(Tag.Compound(bread)))
    }
    let name = try ctx.player_name(player)
    try tell(ctx, player, Text.plain("Welcome, {name}"))
}
```

O plugin solicita as capacidades `events`, `player_admin` e `world_write` em `plugin.toml`, que são concedidas mediante solicitação.

As alterações entram em uma fila e são aplicadas em ordem quando o handler retorna. Leituras posteriores na mesma chamada já veem a maioria delas, então `player_game_mode` retorna o novo modo logo depois de `player_set_game_mode`. As exceções, como experiência, prefixos, sufixos e skins, estão indicadas abaixo.

## Regiões {#regions}

A maioria das chamadas só funciona com um jogador na região que faz a chamada e falha com `out_of_region` para um jogador em outro lugar. O handler de um evento sobre um jogador roda na região desse jogador. As buscas (`player_by_name`, `player_by_uuid`, `player_online`, `player_name`, `player_uuid`) funcionam em qualquer região, na instância global e na thread de rede.

## Encontrar jogadores {#finding-players}

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `player_by_uuid(uuid)` | O jogador online com esse UUID ou, se não houver, um jogador que o servidor já viu antes. | `not_found`. `wrong_phase` durante o carregamento. |
| `player_by_name(name)` | O mesmo, pelo nome, sem diferenciar maiúsculas de minúsculas. | `not_found`. `wrong_phase` durante o carregamento. |
| `player_online(player)` | Se o jogador está online, no início do tick. Um handle de uma sessão anterior está offline. | `wrong_phase` durante o carregamento. |
| `player_name(player)` | O nome do jogador. | `stale_handle` para um jogador que o servidor não conhece. |
| `player_uuid(player)` | O UUID do jogador. | `stale_handle`. |
| `player_locale(player)` | O idioma configurado no cliente, como `en_us`. Também funciona na thread de rede, com qualquer jogador online. | `stale_handle`. `out_of_region` numa região ou na instância global para um jogador de outra região. |

O handle de um jogador offline que o servidor já viu antes só funciona com `player_name`, `player_uuid` e `player_online`.

## Perfis de conta {#account-profiles}

A partir da API 1.160, só é possível enfileirar consultas de `player_profile_by_name` ou `player_profile_by_uuid` em `GlobalCtx` ou em `ServerCtx` com `whole_world`. Primeiro, solicite `events` e `net_http` e assine `"player_profile_result"`. Os nomes aceitam de 1 a 16 letras ASCII, dígitos ou sublinhados.

Provedores, manipuladores de serviços, sugestões de comandos e instâncias live não podem enfileirar consultas. Isso também vale em `server_stopping` e durante o descarregamento do plugin. Se um comando responder com erro, o servidor descartará as consultas que ele enfileirou.

Cada solicitação aceita retorna um `i64` positivo que corresponde a `request` no evento. O servidor retira até 4 solicitações da fila por tick e envia no máximo 1 aos serviços de contas. Cada solicitação conta para os limites de 8 por plugin e 64 no servidor inteiro até o fim da entrega. Quando a fila está cheia, a chamada retorna `budget_exceeded`.

Recarregar ou desativar o plugin interrompe a entrega. As chamadas em andamento ocupam suas vagas até o servidor recolher as respostas.

As consultas compartilham um cache de perfis de tamanho limitado com `/fetchprofile`. A busca por nome pode ler um vínculo ainda válido com um UUID. Ela não cria identidades offline nem altera os usuários salvos ou a ordem de uso recente. Use `cache_only: true` para evitar solicitações de rede.

Leia o evento com `ProfileResult.read(e)`. Quando o status é `ok`, `profile` contém o UUID, o nome e as propriedades com assinaturas opcionais. As propriedades seguem a ordem do evento, que pode diferir da ordem na resposta do serviço. `cached` também vale para respostas negativas em cache. `not_found` significa que nenhuma conta corresponde ou, com `cache_only`, que ela não está no cache. `io_error` significa que os serviços de contas falharam, o que não diz nada sobre a conta. Quando eles recusam uma solicitação porque houve muitas, o servidor não envia consultas a eles por 60 segundos e, após três falhas seguidas, por 30 segundos. Nesse período, uma consulta que precise deles recebe `io_error` na hora. No evento, `budget_exceeded` significa que o perfil era grande demais para ser enviado.

Este exemplo também precisa de `commands`. Quem executa o comando recebe o número da solicitação. O servidor registra a quantidade de propriedades ou o status do resultado.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Text}
import calcite.profiles.{ProfileResult}

@plugin(id: "profilecheck", api: "1.160")
pub struct ProfileCheck {
    lookup: Lookup
    ready: Ready
}

@command("cachedprofile")
pub fn lookup(ctx: GlobalCtx, name: String) -> Text ! Text {
    let request = try ctx.player_profile_by_name(name, cache_only: true)
    return Text.plain("Queued request {request}")
}

@on("player_profile_result")
pub fn ready(ctx: GlobalCtx, e: Event) ! AbiError {
    let result = try ProfileResult.read(e)
    if let profile = result.profile {
        let count = profile.properties.len()
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned {count} properties")
    } else {
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned status {result.status}")
    }
}
```

## Ler um jogador {#reading-a-player}

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `player_location(player)` | Um `Location`: o handle do mundo, `x`, `y`, `z`, `yaw` e `pitch`. | `out_of_region`, `stale_handle`. |
| `player_game_mode(player)` | `GAME_MODE_SURVIVAL`, `GAME_MODE_CREATIVE`, `GAME_MODE_ADVENTURE` ou `GAME_MODE_SPECTATOR`. | `out_of_region`, `stale_handle`. |
| `player_abilities(player)` | Um `Abilities`: `flags` (1 invulnerável, 2 voando, 4 pode voar, 8 criativo: quebra blocos na hora e não gasta itens), `fly_speed` e `walk_speed`. | `out_of_region`, `stale_handle`. |
| `player_experience(player)` | Um `ExperienceStatus` com o nível `level`, a fração preenchida da barra `progress` e o total salvo `total` (`XpTotal`) no início da chamada. Exclui as alterações pendentes de `player_give_experience`. | `wrong_phase` se o retrato do jogador não estiver disponível. `out_of_region`, `stale_handle`. |
| `player_enchantment_seed(player)` | A semente com que uma mesa de encantamentos cria as ofertas deste jogador, como estava no início da chamada. | `wrong_phase` se o retrato do jogador não estiver disponível. `out_of_region`, `stale_handle`. |
| `player_advancement_done(player, id)` | Se o jogador concluiu um progresso como `minecraft:story/root`. Retorna `false` apenas se o progresso existir e estiver incompleto. | `bad_argument` se o ID for inválido e `not_found` se o progresso não existir. `wrong_phase` se o retrato do jogador não estiver disponível. `out_of_region`, `stale_handle`. |
| `player_advancement(player, id)` | A situação do jogador em um progresso, com o momento de cada critério. `AdvancementProgress.read` a interpreta: veja [Progressos](#advancements). | `bad_argument`, `not_found`, `budget_exceeded`, `unsupported`, `out_of_region`, `stale_handle`. |
| `player_entity(player)` | A `Entity` do jogador, para `entity_snapshot`. Renascer, mudar de mundo ou sair a torna obsoleta. | `unsupported` antes de a entidade do jogador existir. `out_of_region`, `stale_handle`. |
| `player_inventory(player)` | O inventário do jogador, para esta chamada. Veja [Inventários](inventories.md). | `out_of_region`, `stale_handle`. |
| `player_selected_slot(player)` | O índice do slot da barra rápida selecionado pelo jogador, de `0` a `8` (igual aos slots da barra rápida em `player_inventory`). | `out_of_region`, `stale_handle`. |
| `player_merchant(player)` | Um `Merchant` para o menu de troca que o jogador tem aberto: a `entity` do mercador, a experiência de troca (`xp`) e o nível (`level`) de um aldeão, e `flags` (1 é um aldeão, não um vendedor ambulante; 2 tem local de trabalho). Para um vendedor ambulante, `xp` e `level` são 0. | `not_found` quando não há menu de troca aberto. `out_of_region`, `stale_handle`. |

Para um chunk use `player_chunk_sent(player, chunk_x, chunk_z)`. Para vários chame `player_sent_chunks(player)` uma vez e use `contains(x, z)`, `contains_key(key)` ou `next()`. Um chunk aguardando o primeiro envio fica de fora mesmo quando o servidor já acompanha suas entidades. As chamadas não carregam chunks nem esperam pelo cliente. A cópia não muda depois de obtida. Um chunk que precisa ser enviado de novo não conta como enviado enquanto espera. No `chunk_watch` de uma instância ao vivo, os chunks prestes a sair ainda não contam.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.sent_chunks.{SentChunks}

pub fn visible(ctx: RegionCtx, p: Player) -> i32 ! AbiError {
    var chunks = try SentChunks.read(try ctx.player_sent_chunks(p))
    var count = 0
    while let chunk = chunks.next() {
        if chunk.z < 0 { count += 1 }
    }
    return count
}
```

Cada resultado de `next()` tem um mundo, X e Z. `key()` grava X nos 32 bits inferiores e Z nos superiores. Use `rewind()` para voltar ao começo. Devolve `stale_handle` para um jogador que saiu ou que morreu e não está em nenhum mundo, `out_of_region` para um em outra região, `wrong_phase` enquanto o cliente é reconfigurado ou o jogador muda de mundo, `not_found` enquanto a visão fica oculta durante a gravação ou reprodução, e `unsupported` em uma chamada que não alcança a conexão.

## Livro de receitas {#recipe-book}

Use `RecipeBook.read(ctx, player)` em uma chamada de região, de servidor ou ao vivo que possa ler a entidade do jogador. A função lê a tag composta inteira de uma vez, com o limite de 1 MiB de `entity_nbt_read`. Se já tiver a tag, use `RecipeBook.from_nbt(tag)`.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.recipe_book.{RecipeBook}

pub fn highlighted(ctx: RegionCtx, player: Player, id: String) -> bool? ! AbiError {
    let book = (try RecipeBook.read(ctx, player)) else return none
    return some(book.highlighted.contains(id))
}
```

Se `recipeBook` estiver ausente, o resultado será `none`. Um livro vazio tem dois conjuntos vazios. `known` contém as receitas que o jogador aprendeu e `highlighted` as que ainda estão marcadas para exibição. Cada conjunto preserva a ordem salva dos IDs com namespace. Após uma recarga, ambos podem manter IDs de receitas removidas. Conhecer uma receita não significa que o jogador possa fabricar o item.

Em `crafting`, `furnace`, `blast_furnace` e `smoker`, os campos `open` e `filtering` indicam se a aba está aberta e se o jogador selecionou o filtro de receitas que pode fabricar.

## Progressos {#advancements}

`calcite.advancements` lê os progressos que o servidor carregou, depois de aplicados todos os pacotes de dados, e a situação de um jogador em um deles. Use-o em uma chamada de região, de servidor ou ao vivo com a API 1.171.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.advancements.{Advancement, AdvancementProgress}

pub fn to_go(ctx: RegionCtx, player: Player) -> String ! AbiError {
    let goal = try Advancement.read(ctx, "minecraft:adventure/adventuring_time")
    let progress = try AdvancementProgress.read(ctx, player, goal.id)
    if progress.done { return String("Done") }
    return "{progress.remaining().len()} of {goal.criteria.len()} criteria to go"
}
```

`Advancement.ids(ctx)` lista os IDs de todos os progressos carregados, inclusive os das receitas. `Advancement.read` dá o `name` de um progresso como o chat o mostra, seus `criteria` e seu lugar na árvore com `parent`, `root` e os `children` diretos. `requirements` traz grupos de critérios, e o jogador precisa de um de cada grupo. `display` é `none` se o progresso nunca for mostrado. `root` é `none` se algum ancestral não estiver carregado.

`AdvancementProgress.read` informa em `done` se o jogador concluiu. `awarded()` e `remaining()` separam os critérios, e `obtained(criterion)` dá o momento em milissegundos desde 1970 UTC. O jogo salva segundos inteiros, então os milissegundos se perdem quando o jogador entra de novo ou os pacotes de dados são recarregados. Os dois resultados são cópias. Leia-os de novo depois de uma mudança.

Um progresso desconhecido retorna `not_found`, e um ID inválido, `bad_argument`. Um resultado acima de 1 MiB retorna `budget_exceeded`, e uma chamada sem acesso aos dados do servidor ou à conexão do jogador retorna `unsupported`. As chamadas por trás disso são `advancement_list`, `advancement_info` e `player_advancement`.

Um plugin nativo também pode mudar a situação em sua [instância live](live-instance.md#players). Nela, `progress.award(ctx, criterion)` dá um critério ao jogador e `progress.revoke(ctx, criterion)` o retira. As duas retornam se algo mudou. Ao retirar um critério, as recompensas são mantidas.

## Alterar um jogador {#changing-a-player}

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `player_send(player, text, overlay)` | Envia uma mensagem do sistema, ou uma linha acima da hotbar quando `overlay` é true. `text` é um componente de texto em NBT, que `Text.component` cria. `tell` a envolve. | `bad_layout` se `text` não for NBT, `bad_argument` se não for um componente de texto ou passar de 1 MiB. `stale_handle` para um jogador que está saindo. |
| `player_teleport(player, to)` | Move o jogador para um `Location`. Dentro da região, acontece na hora. Caso contrário, o jogador é passado para a região de destino depois que os chunks dela carregam. Exige `world_write`. | `bad_argument` se uma coordenada, o yaw ou o pitch não for finito, se X ou Z não estiver entre -30.000.000 e 30.000.000 (este excluído), ou se Y não estiver entre -20.000.000 e 20.000.000 (este excluído). `bad_handle` se `to.world` não for um mundo. `stale_handle` para um mundo que não está carregado, ou para um jogador que está morto, renascendo ou saindo. `denied` em um handler de `"player_teleport"`, onde se altera o próprio `to` do evento. |
| `player_teleport_request(player, to)` | Pede o teletransporte do jogador assim que os chunks do destino estiverem prontos. Exige uma inscrição em `player_teleport_result`. A solicitação espera a barreira mesmo dentro da mesma região. Retorna `wrong_phase` fora da própria chamada ou sem inscrição e `budget_exceeded` com 8 viagens em espera para este jogador ou 256 no servidor, somando todos os plugins. | As mesmas verificações de jogador e destino de `player_teleport`. Exige `world_write`. |
| `player_move_by(player, by)` | Move o jogador por uma distância no mundo em que ele está, como faz `/tp @s ~100 ~ ~`. O jogo dele soma essa distância ao ponto em que estiver naquele momento, então ele continua andando e olhando ao redor, o que `player_teleport` interrompe. Use entre dois lugares com a mesma aparência. Exige `world_write`. | Os erros de `player_teleport`, com `bad_argument` se alguma parte da distância não for finita ou se ela levar para fora desses limites. |
| `player_teleport_cost(player, to, levels)` | Enfileira uma viagem por `levels` níveis de experiência. Requer `world_write`. Com custo zero funciona como `player_teleport`. Uma viagem paga verifica novamente o saldo e só cobra na chegada. É possível alterar coordenadas no mundo solicitado. Não há cobrança se a viagem for cancelada, o mundo de destino mudar, o chunk de destino não estiver carregado ou faltarem níveis na hora da viagem. | Os erros de `player_teleport`, além de `bad_argument` para custo negativo, `denied` se faltarem níveis ao pedir a viagem e `wrong_phase` se o retrato da experiência não estiver disponível. |
| `player_teleport_cost_points(player, to, points)` | Enfileira uma viagem por `points` pontos de experiência, que valem o mesmo em qualquer nível. Contam os pontos até o nível do jogador e os da barra, não `total`. No resto funciona como `player_teleport_cost`: só cobra na chegada e requer `world_write`. | Os erros de `player_teleport_cost`, com `denied` se faltarem pontos ao pedir a viagem. |
| `player_set_game_mode(player, mode)` | Muda o modo de jogo, como `/gamemode` faz. Exige `player_admin`. | `bad_argument` para um modo desconhecido. |
| `player_heal(player, amount)` | Cura um jogador vivo desta região após uma chamada bem-sucedida, até o máximo atual. Requer `world_write`. O pacote normal de vida informa a mudança. Pode ser chamada de `item_consumed`. | `bad_argument` se o valor for negativo ou não for finito. Não revive jogadores mortos. |
| `player_spin_attack(player, ticks, damage, item)` | Inicia um ataque giratório de 1 a 1200 ticks para um jogador vivo após uma chamada bem-sucedida. Um giro novo substitui o anterior, também o de um tridente, e 0 ticks o encerra. Use um dano base finito e não negativo. Envie uma pilha NBT ou uma sequência vazia de bytes para girar sem arma. A cópia não desgasta os itens nas mãos. Um machado enviado assim não desativa um escudo, e em um giro sem arma uma espada na mão principal ainda pode causar um golpe em área. A chamada não gera impulso, elevação nem som. O giro termina no impacto, quando o tempo acaba ou quando o jogador vira espectador. Requer `world_write`. | `denied` para um espectador ou um jogador montado, exceto com 0 ticks. `bad_argument` para valores inválidos, `bad_layout` para bytes que não são NBT. `stale_handle` para um jogador morto ou de saída, `out_of_region` para um que não está aqui, `unsupported` para um sem entidade. `wrong_phase` se o servidor ainda não consegue ler uma pilha. A solicitação é descartada se a chamada falhar ou o jogador renascer ou mudar de mundo. |
| `player_give_experience(player, points)` | Dá pontos de experiência a um jogador vivo desta região após uma chamada bem-sucedida, como `/xp add <jogador> <pontos> points`: o nível, a barra e o total são atualizados e reenviados ao cliente. Um `points` negativo remove pontos, até 0. Requer `world_write`. | `stale_handle` ou `out_of_region` para um jogador que não está aqui ou não tem entidade. |
| `player_give_levels(player, levels)` | Dá níveis inteiros após uma chamada bem-sucedida, como `/xp add <jogador> <níveis> levels`. A barra continua preenchida na mesma proporção. Um `levels` negativo remove níveis, até o nível 0 com a barra vazia. Requer `world_write`. | `stale_handle` ou `out_of_region` para um jogador que não está aqui ou não tem entidade. |
| `player_set_experience(player, experience)` | Substitui o nível, a barra e o total salvo. Passe um `ExperienceStatus` lido antes para restaurá-lo com exatidão, por exemplo depois de um minijogo. Não toca o som de subir de nível. Requer `world_write`. | `bad_argument` para um nível fora de 0 a 238609311, um progresso que não seja a partir de 0 e menor que 1 ou um total negativo. |
| `player_show_experience(player, level, progress)` | Mostra outro nível e outra barra apenas no cliente do jogador, como uma contagem regressiva. A experiência dele não muda. Permanece até o próximo envio da experiência real. Mostre o que `player_experience` lê para restaurá-la. | `bad_argument` para um nível negativo ou um progresso fora de 0 a 1. |
| `player_set_enchantment_seed(player, seed)` | Define essa semente após uma chamada bem-sucedida. Uma mesa que ele tenha aberta cria as ofertas de novo no próximo tick. O mesmo item, a mesma semente e as mesmas estantes dão sempre as mesmas ofertas. Requer `world_write`. | `stale_handle` ou `out_of_region` para um jogador que não está aqui ou não tem entidade. |
| `player_merchant_reset(player)` | Gera novas ofertas para o aldeão cujo menu de troca o jogador tem aberto, como o vanilla gera as primeiras ofertas de um aldeão pela profissão e pelo nível, e as mostra ao jogador com os preços. Aplicado quando a chamada retorna, se o menu ainda estiver aberto. Precisa de `world_write`. Quais aldeões podem ser reiniciados é decisão do plugin: leia `player_merchant` antes. | `not_found` quando não há menu de troca aberto. `bad_argument` para o de um vendedor ambulante. |
| `player_merchant_preview(player, channel)` | `world_write`, `modded_clients`. Reserva ofertas futuras e envia a prévia se o menu do mesmo aldeão continuar aberto e o cliente tiver anunciado o canal. A carga contém 0 se estiver vazia ou 1 seguido das ofertas no formato do jogo base. As ofertas ficam salvas e são liberadas quando o aldeão sobe de nível. Sem `protocol` em `plugin.toml`, retorna `unsupported`. As ofertas usam a posição do aldeão no momento da prévia e os preços ignoram a reputação e o efeito Herói da vila. Ao reiniciar, os mapas de exploração do jogo base podem ser sorteados novamente até o nível ser desbloqueado. Nesse momento, o servidor busca destinos em segundo plano a partir da posição atual do aldeão. As ofertas aparecem quando os mapas ficam prontos. Se não encontrar um destino, o servidor tenta outra oferta ainda não usada do mesmo conjunto. Só a combinação do modificador de mapa de exploração com o filtro de descarte do jogo base é adiada. Outros formatos de pacotes de dados podem executar a busca durante o tick. Lotes com mapas já criados são mantidos. Cargas grandes demais são ignoradas sem erro. Solicite outra prévia após cada reinício ou subida de nível. | `not_found` sem menu aberto ou com canal não registrado. `bad_argument` para o vendedor ambulante. `denied` se o plugin não puder usar o canal. |
| `player_set_abilities(player, abilities)` | Muda as habilidades e as envia ao cliente. Exige `player_admin`. | `bad_argument` para flags acima de 15, a flag voando sem a flag pode voar, ou uma velocidade fora do intervalo de 0 a 1. |
| `player_kick(player, reason)` | Desconecta um jogador com um motivo, como o `/kick` faz. A desconexão é enfileirada: quando o manipulador ou callback que fez a chamada retorna, `player_kick` é disparado como no `/kick`, e um cancelamento mantém o jogador aqui. Quem chamou vê o resultado em seu próprio manipulador de `player_kick`. Requer `player_admin`. | `bad_argument` ou `bad_layout` se o motivo não for um componente de texto NBT. `denied` em um manipulador de `"player_kick"` ou `"player_transfer"`. `stale_handle` se o jogador estiver saindo. |
| `player_transfer(player, server, port)` | Envia o jogador para outro servidor, como `/transfer` faz. O envio fica na fila: quando o handler ou callback que fez a chamada retorna, `"player_transfer"` dispara como para `/transfer`, e um cancelamento descarta o envio. Quem chamou vê o resultado no próprio handler de `"player_transfer"`. Precisa de `player_admin`. | `bad_argument` se `server` estiver vazio ou passar de 32767 bytes, ou se a porta não estiver entre 1 e 65535. `denied` dentro de um handler de `"player_transfer"`. `stale_handle` para um jogador que está saindo. |
| `player_change_server(player, server)` | Envia o jogador para outro servidor da [rede](../guide/network.md), pelo ID no `network.toml`, na conexão que ele já tem. O envio fica na fila: quando o handler ou callback que fez a chamada retorna, `"player_change_server"` dispara, e um cancelamento descarta o envio. O jogador continua jogando aqui até que o outro servidor tenha lugar para ele. Se não houver, ele fica e o chat diz o motivo. Precisa de `player_admin`. | `not_found` para um servidor que não está na rede. `bad_argument` para este servidor. `denied` dentro de um handler de `"player_change_server"` ou `"player_transfer"`. `stale_handle` para um jogador que está saindo. |
| `player_connection(player)` | A conexão do jogador, para [payloads personalizados e pacotes brutos](raw-packets.md). Nos handlers de `player_login` e `configuration_start`, também a do jogador do evento, que ainda não está online. | `stale_handle` para um jogador que não está online ou está saindo. |
| `connection_player(connection)` | O inverso, na thread de rede: o jogador na conexão de que trata a chamada atual, como quem enviou um payload personalizado. | `wrong_phase` fora de uma chamada de rede, ou antes de a conexão estar em jogo. |

`calcite.experience` faz as contas. `spendable(xp)` dá os pontos que um jogador pode gastar, `to_reach(level)` os necessários para chegar a um nível, `needed(level)` os de um nível até o próximo e `from_points(points)` o `ExperienceStatus` que eles formam. `spend(ctx, player, points)` cobra os pontos só se o jogador puder pagar e diz se cobrou. Chame-a uma única vez por jogador em cada chamada, pois ela não vê alterações ainda pendentes. `drop_points(ctx, world, at, points)` solta orbes nesse valor.

Um teleporte dispara `"player_teleport"` com sua `cause`: um comando, uma pérola do Ender, uma fruta do coro, um portal ou um plugin.

## Contadores e última morte {#counters-and-last-death}

`player_counters(player)` lê de uma vez o que o servidor conta de um jogador. Um `CounterEdit` de `calcite.player_counters` muda isso. Os dois exigem a API 1.177.

| Campo | O que conta | Pode mudar para |
| --- | --- | --- |
| `idle_ms` | Milissegundos desde que o jogador fez algo pela última vez, como `player-idle-timeout` conta. | 0, com `mark_active`. |
| `attack_ticks`, `attack_period` | Ticks desde que a força do ataque recomeçou e ticks até um ataque completo na velocidade de ataque atual. `attack_strength(counters)` dá a parte que o próximo ataque terá, de 0 a 1. | 0 ticks, com `restart_attack`. |
| `experience_cooldown` | Ticks até poder pegar outro orbe de experiência. | Um valor negativo impede a coleta até ser mudado. Volta a 0 ao renascer (também após os créditos do End), ao entrar e depois de um hot restart. |
| `exhaustion` | Exaustão da fome. Acima de 4, o próximo tick tira 4 e gasta um ponto de saturação, ou de alimento quando ela acabar. | De 0 a 40. |
| `food_timer` | Ticks até a próxima vez que a comida cure ou a fome cause dano. | Somente leitura. |
| `warning_level`, `since_warning`, `warning_cooldown` | Avisos de emissores de sculk, ticks desde o último e ticks até o próximo poder contar. Depois de 12.000 ticks sem nenhum, o nível cai 1. | De 0 a 4 para o nível, 0 ou mais para os ticks. `warn` acrescenta um aviso como um emissor faz. |

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_counters.{CounterEdit, attack_strength}

// In `player_attack_entity`, a parry costs the attacker their attack strength and leaves them hungrier.
pub fn parried(ctx: RegionCtx, attacker: Player) -> bool ! AbiError {
    let now = try ctx.player_counters(attacker)
    if attack_strength(now) < 0.9f32 { return false }
    let tired = (now.exhaustion + 2.0f32).min(40.0f32)
    try CounterEdit { restart_attack: true, exhaustion: some(tired) }.apply(ctx, attacker)
    return true
}
```

Chame `parried` em `"player_attack_entity"`, que dispara antes do golpe. Em `"entity_damage"`, o golpe já reiniciou a força do ataque, e `parried` retorna `false`. A mudança também é aplicada antes do golpe, então `restart_attack` enfraquece esse mesmo golpe.

Uma mudança exige `world_write`. Se a chamada for bem-sucedida, o servidor a aplica inteira quando o evento ou o [passo](worlds-and-blocks.md#when-blocks-are-set) termina. Até lá, a mesma chamada e os handlers seguintes ainda leem os valores antigos, então, se dois deles somarem ao mesmo contador, só a última mudança vale. Uma mudança vazia ou com um valor fora do intervalo falha com `bad_argument`. Um jogador de outra região dá `out_of_region`, e um que saiu, ou que morreu e não está em nenhum mundo, dá `stale_handle`. O cliente não fica sabendo, e o indicador de ataque dele tem contagem própria. Sem o SDK, `player_counters_edit` recebe as mesmas mudanças como um registro com um bit para cada uma.

`player_food_rates(player)` lê com que frequência a comida cura um jogador e a fome causa dano a ele. `player_set_food_rates(player, rates)` muda isso só para esse jogador.

| Campo | Ticks entre | Normalmente |
| --- | --- | --- |
| `saturated_heal_period` | Curas com 20 de alimento enquanto houver saturação. | 10 |
| `heal_period` | As outras curas, que exigem 18 de alimento ou mais. | 80 |
| `starve_period` | Danos com 0 de alimento. | 80 |

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_counters.{normal_food_rates}

// Food heals someone resting at an inn twice as often, until they leave it.
pub fn rest(ctx: RegionCtx, player: Player, resting: bool) ! AbiError {
    var rates = normal_food_rates()
    if resting { rates.heal_period = 40 }
    try ctx.player_set_food_rates(player, rates)
}
```

Mudar as frequências exige `world_write`. Se a chamada for bem-sucedida, as três mudam juntas quando o evento ou o passo termina. A mesma chamada e os handlers seguintes já leem as novas, então leia-as primeiro para mudar uma e manter as outras. Uma menor que 1 falha com `bad_argument` e não muda nada. O que `food_timer` já contou permanece, então um período mais curto pode terminar no próximo tick. Por mais curto que seja `starve_period`, a fome causa dano a um jogador no máximo a cada 10 ticks. A cura própria da dificuldade pacífica e a regra do jogo `natural_health_regeneration` funcionam como antes.

As frequências permanecem quando o jogador muda de mundo, sai do End ou volta à configuração, e quando o plugin é desativado. Depois de uma morte, ao entrar e depois de um hot restart, o jogador volta a ter as normais, que `normal_food_rates()` fornece. Elas nunca são salvas.

Para definir de novo as frequências ou um `experience_cooldown` negativo, use `"player_join"` e `"hot_restart_adopt"`. `"player_respawn"` dispara antes de o novo jogador existir, então o que você definir ali falha com `stale_handle` ou se perde. Em vez disso, agende ali uma [tarefa para o jogador](tasks-and-messages.md#tasks) com um `delay` de 1.

`player_set_last_death(player, world, pos)` muda o lugar em `PlayerHistory` onde um jogador morreu pela última vez. Passe `none` e `BlockPos {}` para esquecê-lo. O cliente fica sabendo na próxima vez que o jogador entrar, renascer ou mudar de mundo, e a partir daí uma bússola de retomada aponta para lá. O mundo deve estar carregado e Y deve ir de -2048 a 2047. Exige `world_write`.

## Banimentos de jogadores {#player-bans}

Estas exigem `moderation` e só rodam nos comandos e callbacks agendados da instância global (`wrong_phase` em outro lugar). Elas leem e alteram os mesmos banimentos que `/ban` e `/pardon`, pelo UUID, então o jogador pode estar offline.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `player_ban_create(uuid, name, expires, reason)` | Bane um jogador assim que a chamada retorna. `expires` é em milissegundos Unix, arredondado para cima até um segundo inteiro, ou 0 para sempre. Um `reason` vazio usa o do próprio servidor. | `bad_argument` para um nome que não é um nome de jogador, um motivo com mais de 4096 bytes, ou um `expires` que já passou ou é posterior ao ano 9999. `conflict` quando o jogador já está banido ou outra alteração no banimento dele está pendente. |
| `player_ban_read(uuid)` | O banimento ativo como um composto NBT: `entry`, `name`, `source`, `created`, e `expires` e `reason` quando os tem. As alterações feitas nesta chamada não aparecem nele. | `not_found` quando o jogador não está banido. |
| `player_ban_pardon(uuid, entry)` | Remove o banimento cujo token `entry` veio de `player_ban_read`, então um plugin não consegue remover um banimento que não viu. Um token vale até o servidor reiniciar. | `not_found` quando o jogador não está banido. `conflict` para outra entrada, ou quando outra alteração está pendente. |

O primeiro login depois que um banimento temporário termina segue para as outras verificações, como a whitelist.

`/tempban` bane alguém por alguns minutos:

```calx
import calcite.{GlobalCtx, Player}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text, now_millis}

@plugin(id: "tempban", name: "Temporary bans", version: "0.1.0")
pub struct TempBan {
    use_tempban: UseTempBan
    tempban: Tempban
}

@permission("tempban.use", default: Access.Op, level: 3)
pub struct UseTempBan {}

@command("tempban", requires: "tempban.use")
pub fn tempban(ctx: GlobalCtx, who: Player, minutes: i32) -> Text ! Text {
    if minutes < 1 { fail Text.plain("Give at least one minute.") }
    let name = try ctx.player_name(who)
    let until = (try now_millis(ctx)) + i64(minutes) * 60000
    try ctx.player_ban_create(try ctx.player_uuid(who), name.copy(), until, String("Take a break."))
    return Text.plain("Banned {name} for {minutes} minutes.")
}
```

Um jogador que está online é desconectado com a mensagem de banimento do vanilla.

## Times, prefixos e níveis de operador {#teams-prefixes-and-operator-levels}

Estas funcionam em uma região ou na instância global, com qualquer jogador online.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `team_create(team)` | Cria um time do placar, salvo com o mundo, se ainda não existir. Exige `world_write`. | `bad_argument` a menos que o nome tenha de 1 a 16 letras ASCII, dígitos, pontos, sublinhados ou hifens. |
| `team_remove(team)` | Remove um time e as participações de jogadores nele. Exige `world_write`. | `bad_argument` para um nome inválido. |
| `team_format(team, color, prefix, suffix)` | Define a cor de um time (0 a 15, ou -1 para redefinir) e a marcação antes e depois do nome dos membros. As outras opções do time não mudam. Um time inexistente é ignorado. Exige `world_write`. | `bad_argument` para um nome inválido, uma cor fora do intervalo ou um prefixo ou sufixo com mais de 256 bytes. |
| `player_set_team(player, team)` | Move o jogador para um time, ou o tira do time com `""`. Um time inexistente é ignorado. Exige `world_write`. | `bad_argument` para um nome inválido. `stale_handle` para um jogador que não está online. |
| `player_set_prefix(player, prefix)` | Mostra marcação antes do nome do jogador no chat, na lista do Tab e em um rótulo acima da cabeça dele, até ser limpa com `""`. Não altera os times nem o chat assinado. Exige `virtual`. | `bad_argument` acima de 256 bytes. `stale_handle`. |
| `player_set_prefix_layer(player, prefix)` | O mesmo para um prefixo temporário como `[AFK]`, separado do prefixo base. A camada mais recente vem antes das antigas e do prefixo base. Atualizar uma camada mantém a posição dela, e `""` limpa só a deste plugin. As camadas são removidas quando o jogador se desconecta ou o plugin é descarregado ou recarregado. Exige `virtual`. | `bad_argument` acima de 256 bytes. `stale_handle`. |
| `player_prefix(player)` | O prefixo que os plugins dão ao jogador, incluindo as camadas, como um componente de texto NBT. Os times e as mudanças ainda na fila não aparecem nele. | `stale_handle`. |
| `player_set_suffix(player, suffix)` | Mostra marcação depois do nome do jogador no chat e na lista de jogadores, após o que a equipe dele acrescenta. O rótulo acima da cabeça é uma linha própria sobre o nome, então ali ele vem depois do prefixo. Não muda equipes nem o chat assinado. O sufixo de um só plugin aparece por vez: o último a definir um substitui o de outro plugin, e `""` limpa só o deste plugin. Exige `virtual`. | `bad_argument` se passar de 256 bytes ou tiver um caractere de controle, como uma quebra de linha. `stale_handle`. |
| `player_suffix(player)` | O sufixo que os plugins deram ao jogador, como componente de texto NBT. Não inclui equipes nem mudanças ainda na fila. | `stale_handle`. |
| `player_set_op_level(player, level)` | Dá ao jogador um nível de operador de 0 a 4 até que seja limpo, ele se desconecte ou o plugin seja descarregado. `ops.json` não é alterado. Exige `session_op`. | `bad_argument` fora de 0 a 4. `stale_handle`. |
| `player_clear_op_level(player)` | Remove o nível de operador do plugin, voltando ao nível salvo do jogador. Exige `session_op`. | `stale_handle`. |

`session_op` é concedida quando o manifesto a pede, a menos que o operador a negue. Com `require-trusted-plugins=true`, ela precisa de um `grant` em `plugins/capabilities.toml`, mesmo para um plugin em `trusted-plugins`. Veja [capacidades](capabilities-and-budgets.md#capabilities).

Um prefixo e um sufixo duram até serem limpos, o jogador sair ou o plugin ser desativado, e permanecem quando o plugin é recarregado. Um hot restart também acaba com eles, e `"player_join"` não dispara depois de um. Então defina os dois quando um jogador entrar, em `"hot_restart_adopt"` e sempre que o rank dele mudar. Definir o que já está lá não envia nada.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.attrs.{Access, on, permission, plugin}
import calcite.kit.{Event, has_permission}

@plugin(id: "badges", name: "Badges", version: "0.1.0", api: "1.26")
pub struct Badges {
    staff: Staff
    member: Member
    join: Join
    back: Back
}

@permission("badges.staff", default: Access.Op)
pub struct Staff {}

@permission("badges.member", default: Access.Everyone)
pub struct Member {}

// `[Staff] Steve *` in chat and the tab list. Call it again when a rank changes.
fn show(ctx: RegionCtx, player: Player) ! AbiError {
    let staff = try has_permission(ctx, player, "badges.staff")
    let member = try has_permission(ctx, player, "badges.member")
    try ctx.player_set_prefix(player, if staff { "<red>[Staff]</red> " } else { "" })
    try ctx.player_set_suffix(player, if member { " <gold>*</gold>" } else { "" })
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}

// A hot restart brought them along without a join.
@on("hot_restart_adopt")
pub fn back(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}
```

## Aliados temporários {#temporary-allies}

A partir da API 1.112, um plugin com `world_write` pode dar a um jogador da sua região uma trégua com um time do placar. Por exemplo, `ctx.player_set_ally_rule(player, "camp:visit", "keepers")` permite que o visitante passe pelos guardas. As criaturas e os suportes de armadura desse time contam como aliados nas verificações do jogo, inclusive ao escolher alvos e em ataques de varredura. A maioria dos mobs que já perseguem o jogador desiste. Eles não revidam se o jogador os ferir, e os animais de estimação do jogador não participam da trégua. O time do jogador, o PvP e as regras de dano direto continuam iguais. Se o time não existir, a regra só terá efeito quando houver um time com esse nome.

Use uma chave de até 128 bytes no espaço de nomes do plugin. Reutilizar a chave substitui a regra. Um jogador pode ter quatro regras ao mesmo tempo, somando as de todos os plugins. A quinta retorna `budget_exceeded`. Versões futuras podem permitir mais. `player_ally_rules(player)` retorna suas regras em um composto NBT no formato de rede, como `{"camp:visit": {team: "keepers"}}`, incluindo edições pendentes nesta chamada. Versões futuras podem acrescentar campos. `player_remove_ally_rule(player, key)` remove uma regra. Se a chamada falhar, as alterações serão descartadas. As regras expiram quando o jogador se desconecta, o plugin é desativado ou recarregado ou o servidor reinicia.

## Ocultar jogadores e entidades {#hiding-players-and-entities}

A partir da API 1.177, um plugin pode definir o que o cliente de um jogador mostra de outro jogador ou de uma entidade. Nada mais muda. Um jogador oculto ainda se move, colide, ataca e é atacado, e os comandos e seletores ainda o encontram.

| Chamada | Efeito | Falha com |
| --- | --- | --- |
| `player_set_view(player, target, view)` | Define um `PlayerView` para o handle de um jogador ou de uma entidade. `hidden` não mostra nada, e um jogador também fica fora da lista Tab e da barra localizadora. `unlisted` só tira um jogador da lista Tab. `shown` encerra a visão deste plugin. Exige `virtual`. | `bad_argument` para o próprio jogador ou para `unlisted` com uma entidade. `out_of_region` se o jogador ou a entidade não estiver nesta região. `budget_exceeded` acima de 1024 alvos. |
| `player_view(player, target)` | Lê a visão que o jogador recebe nos bits 0 a 7 e a deste plugin nos bits 8 a 15. Exige `virtual`. | `out_of_region`. `stale_handle`. |
| `player_set_list_order(player, order)` | Coloca um jogador em uma posição na lista Tab de todos. Números maiores vêm primeiro e todos começam em 0. Exige `virtual`. | `bad_argument` abaixo de 0. `out_of_region`. |
| `player_list_order(player)` | Lê essa posição. | `out_of_region`. `stale_handle`. |

`calcite.visibility` encapsula essas chamadas. Esta função oculta alguém ou volta a mostrá-lo, e retorna se o espectador pode vê-lo agora:

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.visibility.{hide_player, show_player, view_of_player}

pub fn toggle(ctx: RegionCtx, viewer: Player, other: Player) -> bool ! AbiError {
    if (try view_of_player(ctx, viewer, other)).can_see() {
        try hide_player(ctx, viewer, other)
    } else {
        try show_player(ctx, viewer, other)
    }
    return (try view_of_player(ctx, viewer, other)).can_see()
}
```

Em `calcite.visibility`, `hide_player` e `show_player` mudam a visibilidade no mundo. `unlist_player` e `list_player` controlam a lista de jogadores separadamente. Com as duas restrições, `ours` vale `HiddenUnlisted` e o cliente vê `Hidden`. Ao voltar a aparecer no mundo, o jogador continua fora da lista.

Cada plugin tem sua própria visão, e o jogador recebe a que menos mostra. Se você encerrar a sua, alguém continua oculto enquanto outro plugin o ocultar. Um objeto `HiddenPlayers` também conta e deixa um jogador fora da lista Tab seja qual for a visão. Uma leitura inclui o que a mesma chamada definiu.

Ocultar prevalece sobre [mostrar algo uma única vez](virtual-objects.md#showing-something-once). Enquanto um jogador ou uma entidade está oculto, o equipamento, os efeitos, os eventos e as rachaduras que qualquer plugin mostrar dele não chegam ao espectador, e o cliente do espectador não pode agir sobre ele pelo ID. Quando volta a ser mostrado, o espectador o recebe como está naquele momento.

O espectador precisa estar na região que faz a chamada, assim como uma entidade. Outro jogador pode estar em qualquer lugar. Para ocultar alguém de todos, faça isso para cada espectador a partir da região em que ele está.

Uma visão termina quando o plugin para ou é recarregado, quando um dos dois jogadores sai ou quando a entidade some ou é descarregada. Uma reinicialização a quente também volta a mostrar todos. Quem entra aparece até um plugin ocultá-lo, então oculte-o de novo em `"player_join"`. O que o espectador monta continua à vista até ele descer.

O que um jogador oculto diz no chat ainda chega, mas sem o perfil assinado. Seus sons, partículas, projéteis, mudanças em blocos e marcas em mapas compartilhados ainda podem ser notados. Não conte só com a ocultação para guardar um segredo.

## Títulos, alimento e livros {#titles-food-and-books}

Estas exigem um manifesto da API 1.1 e funcionam com um jogador na região que faz a chamada.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `player_send_title(player, title, subtitle, fade_in, stay, fade_out)` | Envia os tempos, em ticks, depois o subtítulo e o título. As linhas são componentes de texto NBT. Bytes vazios deixam uma linha como estava. | `bad_argument` para um tempo negativo, tempos que somam mais de 2.147.483.647 ou uma linha que não é um componente de texto. |
| `player_clear_title(player, reset)` | Limpa as duas linhas, e volta os tempos aos do próprio cliente quando `reset` é true. | `out_of_region`, `stale_handle`. |
| `player_set_time(player, mode, ticks)` | Mostra a este jogador uma hora do dia própria: 1 a mantém em `ticks`, 2 a mantém `ticks` à frente da do mundo e 0 volta à do mundo. Dura até ele sair, o servidor reiniciar ou o plugin ser recarregado. | `bad_argument` para outro modo, ou `ticks` abaixo de 0 no modo 1. `out_of_region`, `stale_handle`. |
| `player_set_weather(player, weather)` | Mostra a este jogador um clima próprio: 0 limpo, 1 chuva, 2 trovoada ou -1 para o do mundo. Dura o mesmo tempo. | `bad_argument` para qualquer outro. `out_of_region`, `stale_handle`. |
| `player_food(player)` | Um `FoodStatus`: `food` (0 a 20) e `saturation` (0 até `food`), com as mudanças feitas antes nesta chamada. | `out_of_region`, `stale_handle`. |
| `player_set_food(player, food, saturation)` | Define os dois e informa o cliente. A exaustão não muda. Exige `world_write`. | `bad_argument` fora desses intervalos. |
| `player_open_book(player, book)` | Abre um livro escrito na tela do jogador sem dá-lo a ele. `book` é uma pilha de itens em NBT. O cliente não informa quando uma página é virada ou o livro é fechado, então use um [diálogo](virtual-objects.md) para confirmar algo. Exige `virtual`. | `bad_argument` a menos que a pilha seja um `minecraft:written_book` com `written_book_content`, ou se passar de 1 MiB. |

Com `WritableBook` e `WrittenBook` de `calcite.books`, você edita uma cópia independente. Aqui, `.signed` cria uma cópia assinada. O rascunho mantém uma página e o jogador vê duas. Abrir o livro exige `virtual`. O cliente não avisa quando o jogador vira a página.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.books.{BookPage, BookText, WritableBook}
import calcite.kit.{Text}

pub fn show_guide(ctx: RegionCtx, player: Player) ! AbiError {
    var draft = WritableBook {}
    try draft.add_page(BookText.plain("Welcome"))
    var guide = try draft.signed(BookText.plain("Guide"), "Ridge")
    try guide.add_page(try BookPage.from_text(ctx, Text.parse("<gold>Follow the trail"), none))
    try ctx.player_open_book(player, try guide.build(ctx))
}
```

Os dois tipos usam `.read(ctx, item)` para copiar os dados do livro de um `ItemEdit`. `.write(ctx, mut item)` valida o livro antes de alterar o editor. `.build(ctx)` cria uma nova pilha de livros. Para assinar o livro e pena de um jogador, chame `.sign(ctx, mut item)` no `WrittenBook`. O item vira um livro escrito e mantém o nome, a descrição e os outros dados. `.write` em um livro e pena retorna `bad_argument`. A numeração das páginas em `.set_page` começa em 1.

`BookText` contém a string original `raw` e a string filtrada opcional `filtered`. `BookPage` usa componentes de texto NBT para os dois campos. Um livro sem assinatura aceita até 100 páginas, com no máximo 1024 unidades de código UTF-16 por página. O título de um livro assinado aceita até 32 unidades e `generation` vai de 0 a 3. O servidor valida as páginas formatadas dos livros assinados.

`player_post_effects` lê a lista ordenada de shaders que o cliente aplica ao mundo. `player_set_post_effects` recebe uma lista de IDs e `player_change_post_effect` recebe um ID e um indicador. Ambas dizem se a lista mudou. Uma lista vazia remove todos os efeitos. As mudanças normalmente chegam ao cliente no fim do tick. `player_resend_post_effects` solicita outro pacote se a chamada tiver sucesso. Alterar ou reenviar exige `world_write`.

Use uma lista NBT sem nome de strings com até 1.024 IDs e 1 MiB antes e depois de inserir os namespaces. Um ID completo pode ter até 32.767 bytes ASCII. NBT malformado dá `bad_layout`, um ID inválido ou uma lista grande demais dá `bad_argument`. Se uma lista salva ultrapassar os limites, ler, alterar uma entrada ou reenviar dá `budget_exceeded`. Ainda é possível substituir ou limpar a lista.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "titles", name: "Titles", version: "0.1.0")
pub struct Titles {
    arrive: Arrive
}

// Half a second in, three seconds on screen, one second out.
@on("player_join")
pub fn arrive(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let title = try Text.parse("<gold>Welcome</gold>").component(ctx)
    let below = try Text.plain("Type /help to get started").component(ctx)
    try ctx.player_send_title(player, title, below, 10, 60, 20)
}
```

## Sons e partículas para um jogador {#sounds-and-particles-for-one-player}

`player_play_sound(player, sound, at, volume, pitch)` e `player_particles(player, particle, at, spread, count, speed)` enviam só para esse jogador, em um ponto do mundo dele, por mais longe que esteja. `world_play_sound` e `world_particles`, em [Mundos e blocos](worlds-and-blocks.md#sounds-and-particles), enviam para todos perto de um ponto, e lá estão os erros. Para uma partícula com opções, como poeira colorida, passe o jogador a `particle_show`.

## Bônus de equipamento {#gear-bonuses}

`player_equipment_effects(player, revision, rows)` dá efeitos a um jogador pelo que ele veste. Só funciona em um handler de `"player_equipment_changed"` e exige `world_write`. `rows` é um composto NBT de IDs de efeitos e amplificadores de 0 a 255, e substitui o que o plugin deu antes. Um vazio retira os bônus.

- No máximo oito efeitos, dentre `speed`, `haste`, `strength`, `jump_boost`, `resistance`, `fire_resistance`, `water_breathing`, `night_vision`, `slow_falling` e `dolphins_grace`, cada um com `minecraft:` na frente.
- Eles terminam quando o equipamento muda, na morte ou na desconexão, e quando o plugin é recarregado. Nunca são salvos.
- `wrong_phase` em outro handler, `denied` para um jogador que não é o do evento, `conflict` para uma `revision` antiga ou quando o evento traz `unavailable`, `bad_argument` para outro efeito ou amplificador.

Os [auxiliares de equipamento](inventories.md#equipment-sets-and-stats) do SDK montam `rows` a partir dos bônus de conjunto.

## Skins temporárias {#temporary-skins}

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `player_skin(player)` | A skin que os outros veem, como um composto NBT com uma string `value` e talvez uma `signature`, ou um vazio para a skin padrão. As mudanças ainda na fila não aparecem nele. | `stale_handle`. |
| `player_set_skin(player, skin)` | Mostra outra skin, dada no mesmo formato. Cada plugin tem uma camada, e a mais recente fica por cima. Exige `virtual`. | `bad_argument` para um `value` com mais de 8192 bytes ou uma `signature` com mais de 1024, um que não é uma propriedade de texturas em base64 com um `SKIN`, ou uma textura que não está em `textures.minecraft.net`. |
| `player_reset_skin(player)` | Remove apenas a camada deste plugin. Exige `virtual`. | `stale_handle`. |

A conta não muda, e uma camada é removida quando o jogador se desconecta ou o plugin é descarregado ou recarregado. Os outros veem uma skin nova um pouco depois, porque o servidor limita a frequência com que a reenvia. O jogador a vê depois de renascer ou mudar de dimensão. Um cliente pode recusar uma textura cuja assinatura não é válida.

`kit.player_head(ctx, player)` retorna uma cabeça de jogador com a skin que os outros veem, como o NBT de uma pilha de itens.

Em uma [instância live](live-instance.md#players) essas chamadas funcionam para todos os jogadores, e `live_player` e outras agem na hora.

## Texturas e cabeças {#textures-and-heads}

`ProfileTextures`, de `calcite.profiles`, lê a skin, a capa e os élitros em uma lista de propriedades de perfil, como as de um `PlayerProfile`. Mude os campos e grave de volta com `write`. As outras propriedades ficam como estão. `read` falha com `bad_layout` se as texturas estiverem malformadas.

Uma `Texture` é o hash que a identifica no servidor de texturas do jogo, de 40 a 64 dígitos hexadecimais minúsculos. `Texture.at` aceita o endereço completo e recusa qualquer outro servidor. Nada é baixado, então um hash sem textura passa despercebido.

Uma assinatura só vale para as texturas com que veio. Depois de uma mudança, `write` cria uma propriedade sem assinatura nem horário. Os clientes passam a mostrar a skin padrão no jogador, enquanto cabeças não precisam de assinatura. As mesmas texturas deixam a propriedade como estava. O servidor repassa as assinaturas sem verificá-las, então ter uma não prova nada.

`HeadProfile` é o perfil de uma cabeça de jogador. `of_item` o lê de uma pilha e `put_on` o define, também com o que um pacote de recursos acrescenta. Só com um nome ou um ID, o jogo procura o jogador. Assim se faz uma cabeça a partir de um hash:

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{new_item}
import calcite.profiles.{HeadProfile, ProfileTextures, Skin, Texture}

fn trophy(ctx: RegionCtx, hash: String) -> List<u8> ! AbiError {
    var head = HeadProfile {}
    ProfileTextures { skin: some(Skin { texture: try Texture.of(hash) }) }.write(mut head.properties)
    var item = try new_item("player_head")
    try head.put_on(mut item)
    return try item.build(ctx)
}
```

`text()` dá a cabeça para uma linha de texto, e `item_hover(ctx, item)` o `hover_event` que mostra uma pilha. `visible_skin(ctx, player)` lê como propriedade a skin que os outros veem, e `skin()` transforma uma propriedade nos bytes para `player_set_skin`.

Referência (em inglês): [player](../../../../../docs/plugins/api/player.md).
