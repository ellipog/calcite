---
title: Comandos e permissões
description: Como registrar comandos com @command, ler seus argumentos, responder e protegê-los com nós de permissão.
---

# Comandos e permissões

Um plugin registra seus comandos enquanto carrega. O host os junta à árvore Brigadier do vanilla, então os clientes completam e verificam os argumentos deles como fazem com os do vanilla. Um comando pode exigir um nó de permissão: um jogador sem o nó não recebe o comando e não pode executá-lo. Um plugin também registra seus nós no carregamento, cada um com quem o tem por padrão.

## Exemplo {#example}

`/ping` mostra a latência de um jogador. Todos podem ver a própria, e operadores de nível 2 ou mais podem ver a de qualquer um. O console e o RCON também podem executá-lo, nomeando um jogador.

```calx
import calcite.{GlobalCtx, Player}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "pinger", name: "Pinger", version: "0.1.0")
pub struct Pinger {
    use_ping: UsePing
    others: PingOthers
    ping: Ping
}

@permission("pinger.use")
pub struct UsePing {}

@permission("pinger.others", default: Access.Op, level: 2)
pub struct PingOthers {}

@command("ping", requires: "pinger.use")
pub fn ping(ctx: GlobalCtx, src: Source, target: Player?) -> Text ! Text {
    var who = src.player()
    if let t = target {
        if let me = src.player() {
            if t.raw != me.raw and not (try PingOthers.check(ctx, me)) {
                fail Text.plain("You can only check your own ping.")
            }
        }
        who = some(t)
    }
    let p = who else fail Text.plain("Name a player.")
    let name = try ctx.player_name(p)
    for info in try ctx.server_players() {
        if info.player == p.raw {
            return Text.plain("{name}: {info.ping_ms} ms")
        }
    }
    fail Text.plain("{name} isn't online.")
}
```

O plugin solicita a capacidade `commands` em `plugin.toml`, que é concedida mediante solicitação.

## Comandos com @command {#commands-with-command}

`@command("name")` vai em uma função e a registra como `/name` quando o plugin carrega. Os parâmetros dela dizem como ela roda:

- O primeiro é o contexto. Com `ctx: RegionCtx`, só jogadores a executam, na região em que estão. Com `ctx: GlobalCtx`, ela roda na instância global, e o console e o RCON podem executá-la, além dos jogadores.
- Um `src: Source` opcional em seguida diz quem a executou: `Source.Player(p)`, `Source.Console` ou `Source.Rcon`. `src.player()` dá o jogador, se foi um jogador que a executou.
- Os demais são os argumentos do comando, em ordem. Um argumento de tipo opcional (`Player?`) ou com valor padrão pode ser omitido, e todo argumento depois dele também precisa ser opcional.
- `requires: "node"` nomeia o nó de permissão de que ela precisa, e `aliases: "a, b"` registra o mesmo comando com outros nomes.

A função não retorna nada ou retorna um `Text`, que quem enviou o comando vê como resposta. Ela falha com um `Text`, que quem enviou vê em vermelho. Uma chamada ao host que falha dentro dela, repassada com `try`, aparece como "the server refused it" com o nome do status.

Cada comando pode ser chamado como `/<plugin>:<name>`, e como `/<name>` a menos que o vanilla ou o Calcite tenha esse nome ou um plugin anterior na ordem de ID de plugin o tenha pegado.

## Argumentos {#arguments}

O tipo de cada parâmetro escolhe seu parser do Brigadier, então o cliente verifica o argumento antes de enviá-lo:

| Tipo | Parser | Lê |
| --- | --- | --- |
| `bool` | `bool` | `true` ou `false` |
| `i32`, `i64` | `integer`, `long` | Um número inteiro |
| `f32`, `f64` | `float`, `double` | Um número |
| `String` | `word` | Uma palavra |
| `Phrase` | `quoted_string` | Uma palavra, ou uma frase entre aspas |
| `Greedy` | `greedy_string` | O resto da linha |
| `Player` | `entity`, um jogador | Um nome de jogador ou seletor, entregue ao plugin como o handle do jogador. Um que não corresponde a nenhum jogador falha como os do vanilla |
| `BlockPos`, `Vec3` | `block_pos`, `vec3` | Coordenadas, com as relativas resolvidas a partir de quem enviou |
| `Uuid` | `uuid` | Um UUID |
| Um tipo com `Argument` | `word`, `quoted_string` ou `greedy_string` | Texto que o plugin interpreta, com sugestões que ele dá |

Um tipo do próprio plugin implementa `Argument`: `READS` (`"word"`, `"phrase"` ou `"greedy"`), `parse_arg(raw)`, que retorna o valor ou por que o texto não é um, e `suggest_arg(partial)`, que retorna sugestões para o que o jogador digitou até agora. Os clientes pedem essas sugestões ao servidor enquanto o jogador digita, e o comando do plugin é chamado com o pedido em vez de ser executado.

`@command` escreve o código que lê os argumentos. Um plugin que registra comandos por conta própria, como o exemplo Homes faz para sugerir as casas de cada jogador, os lê com estas funções auxiliares do SDK:

| Função auxiliar | Faz |
| --- | --- |
| `CommandInput.read(data)` | Lê a entrada de uma chamada de comando: `command` (o nome com que foi registrado), `sender` (um `Source`), `args` por nome, e `suggest`, o argumento e o texto parcial de um pedido de sugestões. |
| `arg_text(cmd, name)` | Um argumento `String`, ou o texto bruto de um argumento do plugin. |
| `arg_value<T>(cmd, name)` | Um argumento lido como `T`, como `i32`, `BlockPos` ou `Greedy`. |
| `arg_player(cmd, name)` | Um argumento `Player`. |
| `arg_parsed<T>(cmd, name)` | Um argumento do plugin, lido por `T.parse_arg`. |
| `need(value, name)` | O valor, ou a falha "missing argument" para um argumento obrigatório que falta. |
| `reply(ctx, text, failure)` | Envia `text` a quem enviou o comando, em vermelho quando `failure` é true. |
| `suggest(ctx, options)` | Responde a um pedido de sugestões. As primeiras 256 opções são enviadas. |
| `command_spec(path, args, optional_from, permission, scope)` | Monta a especificação que `command_register` recebe. `arg_spec` monta cada argumento. |

As funções `arg_` retornam `none` para um argumento que não foi dado e falham com um `Text` para um que não pode ser lido como o tipo.

## Nós de permissão {#permission-nodes}

`@permission("node")` vai em uma struct vazia e registra o nó no carregamento. A struct ganha `node()` e `check(ctx, player)`, que chama `permission_check`. Um nó tem de 1 a 128 bytes de letras minúsculas, dígitos, `_` e `-`, em partes separadas por pontos, como `homes.use` ou `homes.admin.reload`.

Quem tem um nó por padrão é um `PermissionDefault`:

| `@permission` | `PermissionDefault` | Quem o tem |
| --- | --- | --- |
| `default: Access.Everyone` (o padrão) | `everyone` | Todos os jogadores. |
| `default: Access.Op, level: n` | `op_level_1` a `op_level_4` | Operadores de nível `n` ou mais. `level` é 1 se não for dado. |
| `default: Access.Nobody` | `nobody` | Ninguém, até que um provedor de permissões o conceda. |

Um plugin que reivindica o provedor de permissões pode conceder ou negar qualquer nó a qualquer jogador. Onde ele não tem opinião, vale o padrão. Veja [Provedores](providers.md). Um nó que nenhum plugin registrou só pertence a operadores de nível 4.

Um comando com `requires` fica de fora da árvore enviada a cada jogador que não tem o nó, e esse jogador não pode executá-lo. Quando muda o que um jogador pode usar, porque um nó foi registrado, um plugin carregou ou foi descarregado, um provedor de permissões avisou com `permission_invalidate` ou o nível de operador dele mudou, o servidor envia a ele uma árvore nova. O console e o RCON podem executar todo comando global, qualquer que seja seu nó, e nenhum comando de região.

As respostas ficam em cache em cada região até o fim do tick, então verificar o mesmo nó para o mesmo jogador de novo custa pouco.

## Chamadas {#calls}

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `command_register(spec)` | Registra um comando a partir de uma especificação em NBT: seu caminho literal, seus argumentos com os parsers, o primeiro argumento opcional, seu nó de permissão e seu escopo. Retorna o handle do comando. `@command` a chama. Instância global, só na fase de carregamento. Exige `commands`. | `bad_layout` para uma especificação que não pode ser lida, com o motivo no log do servidor: um caminho com mais de 8 palavras, uma palavra que não tem de 1 a 64 letras minúsculas, dígitos, `_`, `-` ou `.`, mais de 16 argumentos, dois argumentos com o mesmo nome, ou um parser que o comando de um plugin não pode usar. `conflict` para um caminho que o plugin já registrou, ou um literal e um argumento com o mesmo nome no mesmo lugar. `bad_argument` para um ID de plugin com `.`, que não pode prefixar um comando. `wrong_phase` depois do carregamento. |
| `command_reply(text, failure)` | Responde a quem executou o comando atual, em vermelho quando `failure` é true. `text` é um componente de texto em NBT. As respostas são enviadas em ordem quando a chamada retorna, e descartadas se ela falhar. Região ou instância global. | `bad_argument` se `text` não for um componente de texto ou passar de 1 MiB. `budget_exceeded` quando as alterações na fila da chamada passam de 8 MiB. |
| `command_run_console(line)` | Enfileira um comando, sem a `/`, para execução como o console na barreira. Os comandos de uma chamada que falha são descartados. Instância global. Exige `console`, que só o operador concede. | `bad_argument` para uma linha vazia ou com quebra de linha; `budget_exceeded` se a chamada esgotar o orçamento de efeitos. |
| `permission_register(node, granted_to)` | Registra um nó com seu `PermissionDefault`. Registrá-lo de novo muda o padrão dele. `@permission` a chama. Instância global, só na fase de carregamento. | `bad_argument` para um nó inválido ou um padrão acima de 5. `conflict` para um nó que outro plugin registrou. `wrong_phase` depois do carregamento. |
| `permission_check(player, node)` | Se o jogador tem o nó: 1 para sim, 0 para não. Pergunta ao provedor de permissões, se algum foi reivindicado, e senão segue o padrão e o nível de operador do jogador. Região, instância global e net. | `bad_handle` para um handle que não é de jogador. `stale_handle` para um jogador que o servidor não conhece. `denied` dentro da própria verificação de um provedor de permissões. |

Durante o carregamento, chame `permission_register_namespace("homes.warp", granted_to)` para definir o padrão de nós de teleporte criados depois, como `homes.warp.spawn`. Use o ID do seu plugin ou um nó abaixo dele, separado por pontos. O prefixo em si não é concedido. Vale primeiro uma resposta explícita do provedor, depois um registro exato e por fim o namespace correspondente mais longo.

Referência (em inglês): [command](../../../../../docs/plugins/api/command.md), [permission](../../../../../docs/plugins/api/permission.md).
