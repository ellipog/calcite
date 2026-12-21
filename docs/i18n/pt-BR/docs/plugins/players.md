---
title: Jogadores
description: Como encontrar jogadores, ler onde estão e enviar mensagens a eles, teleportá-los e alterá-los.
---

# Jogadores

Um plugin identifica um jogador por um handle `Player`. Os handlers recebem um do evento (`e.player("player")`), e `server_players`, `player_by_name` e `player_by_uuid` buscam jogadores. Um handle representa uma sessão: depois que o jogador sai, `player_online` responde que não e as outras chamadas falham com `stale_handle`.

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

As alterações entram em uma fila e são aplicadas em ordem quando o handler retorna. Leituras posteriores na mesma chamada já as veem, então `player_game_mode` retorna o novo modo logo depois de `player_set_game_mode`.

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

## Ler um jogador {#reading-a-player}

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `player_location(player)` | Um `Location`: o handle do mundo, `x`, `y`, `z`, `yaw` e `pitch`. | `out_of_region`, `stale_handle`. |
| `player_game_mode(player)` | `GAME_MODE_SURVIVAL`, `GAME_MODE_CREATIVE`, `GAME_MODE_ADVENTURE` ou `GAME_MODE_SPECTATOR`. | `out_of_region`, `stale_handle`. |
| `player_abilities(player)` | Um `Abilities`: `flags` (1 invulnerável, 2 voando, 4 pode voar, 8 criativo: quebra blocos na hora e não gasta itens), `fly_speed` e `walk_speed`. | `out_of_region`, `stale_handle`. |
| `player_experience(player)` | Um `ExperienceStatus` com o nível `level`, a fração preenchida da barra `progress` e o total salvo `total` (`XpTotal`) no início da chamada. Exclui as alterações pendentes de `player_give_experience`. | `wrong_phase` se o retrato do jogador não estiver disponível. `out_of_region`, `stale_handle`. |
| `player_advancement_done(player, id)` | Se o jogador concluiu um progresso como `minecraft:story/root`. Retorna `false` apenas se o progresso existir e estiver incompleto. | `bad_argument` se o ID for inválido e `not_found` se o progresso não existir. `wrong_phase` se o retrato do jogador não estiver disponível. `out_of_region`, `stale_handle`. |
| `player_entity(player)` | A `Entity` do jogador, para `entity_snapshot`. Renascer, mudar de mundo ou sair a torna obsoleta. | `unsupported` antes de a entidade do jogador existir. `out_of_region`, `stale_handle`. |
| `player_inventory(player)` | O inventário do jogador, para esta chamada. Veja [Inventários](inventories.md). | `out_of_region`, `stale_handle`. |
| `player_selected_slot(player)` | O índice do slot da barra rápida selecionado pelo jogador, de `0` a `8` (igual aos slots da barra rápida em `player_inventory`). | `out_of_region`, `stale_handle`. |
| `player_merchant(player)` | Um `Merchant` para o menu de troca que o jogador tem aberto: a `entity` do mercador, a experiência de troca (`xp`) e o nível (`level`) de um aldeão, e `flags` (1 é um aldeão, não um vendedor ambulante; 2 tem local de trabalho). Para um vendedor ambulante, `xp` e `level` são 0. | `not_found` quando não há menu de troca aberto. `out_of_region`, `stale_handle`. |

## Alterar um jogador {#changing-a-player}

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `player_send(player, text, overlay)` | Envia uma mensagem do sistema, ou uma linha acima da hotbar quando `overlay` é true. `text` é um componente de texto em NBT, que `Text.component` cria. `tell` a envolve. | `bad_layout` se `text` não for NBT, `bad_argument` se não for um componente de texto ou passar de 1 MiB. `stale_handle` para um jogador que está saindo. |
| `player_teleport(player, to)` | Move o jogador para um `Location`. Dentro da região, acontece na hora. Caso contrário, o jogador é passado para a região de destino depois que os chunks dela carregam. Exige `world_write`. | `bad_argument` se uma coordenada, o yaw ou o pitch não for finito, se X ou Z não estiver entre -30.000.000 e 30.000.000 (este excluído), ou se Y não estiver entre -20.000.000 e 20.000.000 (este excluído). `bad_handle` se `to.world` não for um mundo. `stale_handle` para um mundo que não está carregado. |
| `player_teleport_cost(player, to, levels)` | Enfileira uma viagem por `levels` níveis de experiência. Requer `world_write`. Com custo zero funciona como `player_teleport`. Uma viagem paga verifica novamente o saldo e só cobra na chegada. É possível alterar coordenadas no mundo solicitado. Não há cobrança se a viagem for cancelada, o mundo de destino mudar, o chunk de destino não estiver carregado ou faltarem níveis na hora da viagem. | Os erros de `player_teleport`, além de `bad_argument` para custo negativo, `denied` se faltarem níveis ao pedir a viagem e `wrong_phase` se o retrato da experiência não estiver disponível. |
| `player_set_game_mode(player, mode)` | Muda o modo de jogo, como `/gamemode` faz. Exige `player_admin`. | `bad_argument` para um modo desconhecido. |
| `player_heal(player, amount)` | Cura um jogador vivo desta região após uma chamada bem-sucedida, até o máximo atual. Requer `world_write`. O pacote normal de vida informa a mudança. Pode ser chamada de `item_consumed`. | `bad_argument` se o valor for negativo ou não for finito. Não revive jogadores mortos. |
| `player_give_experience(player, points)` | Dá pontos de experiência a um jogador vivo desta região após uma chamada bem-sucedida, como `/xp add <jogador> <pontos> points`: o nível, a barra e o total são atualizados e reenviados ao cliente. Um `points` negativo remove pontos, até 0. Requer `world_write`. | `stale_handle` ou `not_found` para um jogador que não está aqui ou não tem entidade. |
| `player_merchant_reset(player)` | Gera novas ofertas para o aldeão cujo menu de troca o jogador tem aberto, como o vanilla gera as primeiras ofertas de um aldeão pela profissão e pelo nível, e as mostra ao jogador com os preços. Aplicado quando a chamada retorna, se o menu ainda estiver aberto. Precisa de `world_write`. Quais aldeões podem ser reiniciados é decisão do plugin: leia `player_merchant` antes. | `not_found` quando não há menu de troca aberto. `bad_argument` para o de um vendedor ambulante. |
| `player_set_abilities(player, abilities)` | Muda as habilidades e as envia ao cliente. Exige `player_admin`. | `bad_argument` para flags acima de 15, a flag voando sem a flag pode voar, ou uma velocidade fora do intervalo de 0 a 1. |
| `player_kick(player, reason)` | Desconecta o jogador com um motivo. | `unsupported`. |
| `player_transfer(player, server, port)` | Envia o jogador para outro servidor, como `/transfer` faz. O envio fica na fila: quando o handler ou callback que fez a chamada retorna, `"player_transfer"` dispara como para `/transfer`, e um cancelamento descarta o envio. Quem chamou vê o resultado no próprio handler de `"player_transfer"`. Precisa de `player_admin`. | `bad_argument` se `server` estiver vazio ou passar de 32767 bytes, ou se a porta não estiver entre 1 e 65535. `denied` dentro de um handler de `"player_transfer"`. `stale_handle` para um jogador que está saindo. |
| `player_connection(player)` | A conexão do jogador, para [payloads personalizados e pacotes brutos](raw-packets.md). Nos handlers de `player_login` e `configuration_start`, também a do jogador do evento, que ainda não está online. | `stale_handle` para um jogador que não está online ou está saindo. |

Ainda não estão no host: `player_kick`. Ela retorna `unsupported`.

## Banimentos de jogadores {#player-bans}

Em comandos globais e callbacks agendados, `moderation` permite usar `player_ban_create` para banir um jogador pelo UUID. Depois que um banimento temporário expira, a primeira tentativa de conexão segue para as demais verificações de acesso. Use `player_ban_read` para consultar o banimento ativo e passe o token da entrada a `player_ban_pardon` para removê-lo apenas se ainda for o mesmo banimento.

## Times, prefixos e níveis de operador {#teams-prefixes-and-operator-levels}

Estas funcionam em uma região ou na instância global, com qualquer jogador online.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `team_create(team)` | Cria um time do placar, salvo com o mundo, se ainda não existir. Exige `world_write`. | `bad_argument` a menos que o nome tenha de 1 a 16 letras ASCII, dígitos, pontos, sublinhados ou hifens. |
| `team_remove(team)` | Remove um time e as participações de jogadores nele. Exige `world_write`. | `bad_argument` para um nome inválido. |
| `team_format(team, color, prefix, suffix)` | Define a cor de um time (0 a 15, ou -1 para redefinir) e a marcação antes e depois do nome dos membros. As outras opções do time não mudam. Um time inexistente é ignorado. Exige `world_write`. | `bad_argument` para um nome inválido, uma cor fora do intervalo ou um prefixo ou sufixo com mais de 256 bytes. |
| `player_set_team(player, team)` | Move o jogador para um time, ou o tira do time com `""`. Um time inexistente é ignorado. Exige `world_write`. | `bad_argument` para um nome inválido. `stale_handle` para um jogador que não está online. |
| `player_set_prefix(player, prefix)` | Mostra marcação antes do nome do jogador no chat, na lista do Tab e em um rótulo acima da cabeça dele, até ser limpa com `""`. Não altera os times nem o chat assinado. Exige `virtual`. | `bad_argument` acima de 256 bytes. `stale_handle`. |

Use `player_prefix(player)` para ler do snapshot o prefixo efetivo dos plugins como um componente de texto NBT. Ele não inclui times do placar nem mudanças ainda na fila. Para um prefixo temporário como `[AFK]`, use `player_set_prefix_layer(player, prefix)` com `virtual`. A camada mais recente vem antes das antigas e do prefixo base. Atualizá-la mantém a posição; `""` limpa só a sua camada. As camadas são removidas na desconexão, no descarregamento do plugin ou após um recarregamento bem-sucedido.
| `player_set_op_level(player, level)` | Dá ao jogador um nível de operador de 0 a 4 até que seja limpo, ele se desconecte ou o plugin seja descarregado. `ops.json` não é alterado. Exige `session_op`. | `bad_argument` fora de 0 a 4. `stale_handle`. |
| `player_clear_op_level(player)` | Remove o nível de operador do plugin, voltando ao nível salvo do jogador. Exige `session_op`. | `stale_handle`. |

`session_op` nunca é concedida mediante solicitação, nem a um plugin confiável. O operador a concede em `plugins/capabilities.toml`.

## Títulos, alimento e livros

Na ABI 1.1, `player_send_title` envia os tempos em ticks, o subtítulo e o título. Use componentes de texto NBT; bytes vazios mantêm a linha como está. `player_clear_title` limpa as duas linhas e pode restaurar os tempos padrão.

`player_food` retorna o nível de alimento (0 a 20) e a saturação (0 até o nível de alimento), incluindo mudanças da chamada atual. `player_set_food` exige `world_write`, sincroniza o cliente e não muda a exaustão.

Com `virtual`, `player_open_book` abre um livro escrito fornecido como item NBT sem mudar o inventário. O cliente não informa quando a página muda ou o livro fecha. Use um [diálogo](virtual-objects.md) se precisar confirmar uma ação.

## Skins temporárias

Use `player_skin` para ler a textura visível no último instantâneo e `player_set_skin` para mudar a aparência temporariamente. O jogador talvez precise renascer ou mudar de dimensão para ver a alteração. `player_reset_skin` remove apenas a camada do seu plugin.

Referência (em inglês): [player](../../../../../docs/plugins/api/player.md).
