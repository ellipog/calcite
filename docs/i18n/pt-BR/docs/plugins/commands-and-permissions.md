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

- O primeiro é o contexto. Com `ctx: RegionCtx`, só jogadores a executam, na região em que estão. Com `ctx: GlobalCtx`, ela roda na instância global, e o console e o RCON podem executá-la, além dos jogadores. Com `ctx: ServerCtx`, em um plugin que recebeu `whole_world`, ela roda no escopo do servidor, e jogadores, console e RCON podem executá-la.
- Um `src: Source` opcional em seguida diz quem a executou: `Source.Player(p)`, `Source.Console` ou `Source.Rcon`. `src.player()` dá o jogador, se foi um jogador que a executou.
- Os demais são os argumentos do comando, em ordem. Um argumento de tipo opcional (`Player?`) ou com valor padrão pode ser omitido, e todo argumento depois dele também precisa ser opcional.
- `requires: "node"` nomeia o nó de permissão de que ela precisa, e `aliases: "a, b"` registra o mesmo comando com outros nomes.
- O nome e cada alias podem ter até oito palavras. `@command("trip show", aliases: "journey show, routes", help: "Show a trip.")` registra três caminhos com o mesmo tratador, argumentos, sugestões e permissão. `/help trip show` só mostra o texto se o remetente puder executar o comando.
- `@command` verifica o texto de ajuda durante a compilação. O servidor o verifica ao registrar o comando.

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
| `CommandInput.read(data)` | Lê a entrada de uma chamada de comando: `command` (o nome com que foi registrado), `label` (o nome como foi digitado, como `shop:balance`), `path` (todas as palavras do caminho dele), `sender` (um `Source`), `args` por nome, e `suggest`, o argumento e o texto parcial de um pedido de sugestões. |
| `arg_text(cmd, name)` | Um argumento `String`, ou o texto bruto de um argumento do plugin. |
| `arg_value<T>(cmd, name)` | Um argumento lido como `T`, como `i32`, `BlockPos` ou `Greedy`. |
| `arg_player(cmd, name)` | Um argumento `Player`. |
| `arg_parsed<T>(cmd, name)` | Um argumento do plugin, lido por `T.parse_arg`. |
| `need(value, name)` | O valor, ou a falha "missing argument" para um argumento obrigatório que falta. |
| `reply(ctx, text, failure)` | Envia `text` a quem enviou o comando, em vermelho quando `failure` é true. |
| `suggest(ctx, options)` | Responde a um pedido de sugestões. As primeiras 1000 opções são enviadas e substituem o argumento inteiro. Para completar uma palavra posterior de um `greedy`, defina a saída como um compound com `options` e `from`, as unidades UTF-16 antes dessa palavra. Ali, uma opção pode ser ela mesma um compound com seu `text`, um `tooltip`, que é um componente de texto, e um `number` pelo qual ela é ordenada. |
| `command_spec(path, args, optional_from, permission, scope, replace)` | Monta a especificação que `command_register` recebe; `replace` é opcional e, quando true, toma `/<name>` da vanilla, como a chave da especificação abaixo. `arg_spec` monta cada argumento. |
| `command_spec(path, args, optional_from, permission, scope, replace, help)` | Monta a especificação que `command_register` recebe; `replace` é opcional e, quando true, toma `/<name>` da vanilla, como a chave da especificação abaixo. `arg_spec` monta cada argumento. |

As funções `arg_` retornam `none` para um argumento que não foi dado e falham com um `Text` para um que não pode ser lido como o tipo.

### Como escolher um parser {#choosing-a-parser}

Em `@command`, use `parsers` para escolher o parser de cada parâmetro pelo nome. Separe os pares `name=parser` por vírgulas. Indique cada parâmetro no máximo uma vez e use o tipo da tabela. Os aliases usam os mesmos parsers.

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{DoubleRange, IntRange, Text}

@plugin(id: "surveyor")
pub struct Surveyor {
    measure: Measure
}

@command("measure", aliases: "sample", parsers: "delay=time, levels=int_range, size=float_range, anchor=entity_anchor")
pub fn measure(_ctx: GlobalCtx, delay: i32, levels: IntRange, size: DoubleRange, anchor: String = "feet") -> Text {
    return Text.plain("{delay} ticks {levels.contains(4)} {size.contains(1.125)} {anchor}")
}
```

O comando `/measure 1.25s 2..4 1..2 eyes` responde com `25 ticks true true eyes`. O alias `/sample 0 4 ..1.125` usa o valor padrão `feet`.

| Tipo | Parser | Entrada e resultado |
| --- | --- | --- |
| `i32` | `time` | Ticks com `t` ou sem sufixo, segundos com `s` (20 ticks) e dias com `d` (24000 ticks). |
| `IntRange` | `int_range` | Intervalo de inteiros com limites inclusivos do tipo `i32?`. |
| `DoubleRange` | `float_range` | Intervalo de decimais com limites inclusivos do tipo `f64?`. |
| `String` | `entity_anchor` | `feet`, `eyes` |
| `String` | `heightmap` | `world_surface`, `ocean_floor`, `motion_blocking`, `motion_blocking_no_leaves` |
| `String` | `template_mirror` | `none`, `left_right`, `front_back` |
| `String` | `template_rotation` | `none`, `clockwise_90`, `180`, `counterclockwise_90` |
| `String` | `objective_criteria` | Um critério como `dummy` ou uma estatística válida como `minecraft.mined:minecraft.stone`. |
| `i32` | `team_color` | Nomes das cores em ordem de ID, de 0 a 15 (`black`, `dark_blue`, `dark_green`, `dark_aqua`, `dark_red`, `dark_purple`, `gold`, `gray`, `dark_gray`, `blue`, `green`, `aqua`, `red`, `light_purple`, `yellow`, `white`) |
| `i32` | `scoreboard_slot` | `list` retorna 0, `sidebar` 1 e `below_name` 2. Para `sidebar.team.<color>`, some 3 ao ID da cor. `sidebar.team.gold` retorna 9. |

Em `CommandInput.args`, `i32` e `String` usam `Tag.Int` e `Tag.String`. Cada intervalo é um `Tag.Compound` com `min` e `max` do tipo `Tag.Int` para inteiros ou `Tag.Double` para decimais. Um único valor define os dois limites. `2..` omite o superior e `..4` omite o inferior. O limite omitido é lido como `none`. Intervalos sem limites ou com os limites invertidos causam erro.

### A especificação {#the-spec}

Use um composto NBT para definir regras mais precisas para os argumentos, como limites numéricos.

| Chave | Contém |
| --- | --- |
| `path` | Uma lista das palavras literais do comando, de 1 a 8. A primeira pode começar com uma `/`, o que dá um comando como `//set`. |
| `args` | Uma lista dos argumentos dele, até 16. |
| `optional_from` | O índice do primeiro argumento que pode ser omitido, ou o número de argumentos se nenhum puder. |
| `permission` | O nó de que ele precisa, ou uma string vazia. |
| `scope` | `"region"` só para jogadores, na região deles, `"global"` para a instância global, também com o console e o RCON, ou `"live"` para o mesmo na [instância live](live-instance.md#the-calls-it-gets) do plugin. |
| `replace` | Um bool para um plugin com `whole_world`: toma `/<name>` mesmo que o vanilla o tenha, como faz o comando de um plugin Bukkit. O do vanilla passa a ser `/minecraft:<name>`, e as funções o mantêm como era. |
| `replace_calcite` | O mesmo para um nome do próprio Calcite, como `/health`. O do Calcite passa a ser `/calcite:<name>`, e o log avisa uma vez. |
| `blocks` | Um bool: blocos de comando e carrinhos com um também executam o comando, com o escopo `"global"`. `CommandInput.block` diz qual foi, e `sender` é `Source.Console`. Se o comando toma o nome de um do jogo, os blocos de comando também executam o do plugin com esse nome, e o do jogo após `minecraft:`. Sem `blocks`, o nome continua sendo o do jogo ali. `block.name` é o nome pelo qual ele atende: o que recebeu, `@` se não tiver nenhum, ou o da entidade como a qual `execute as` executa o comando. |
| `alias` | Um bool: o nome é só outro nome de um comando. Se o comando de outro plugin se chama assim, ele fica com `/<name>`, não importa qual vem primeiro. |
| `qualified_only` | Um bool: o comando é só `/<plugin>:<name>`. `/<name>` continua com o que mais se chamar assim, ou é um comando desconhecido. Com `replace`, o comando do vanilla com esse nome é só `/minecraft:<name>`. |
| `namespace` | Uma das [pastas de dados](data-and-config.md) do plugin em minúsculas, como `shop`: o comando é então `/shop:<name>` no lugar de `/<plugin>:<name>`. Comandos com o mesmo `path` e `namespace` diferentes são comandos diferentes, e o primeiro fica com o nome curto. Exige a capacidade `data_folder`. Com `whole_world` também pode ser qualquer outra palavra, mas não `minecraft`, `calcite` nem o ID ou a pasta de outro plugin. |
| `help` | Texto simples opcional para `/help`, com até oito linhas e 2048 bytes em UTF-8. O único caractere de controle dos grupos C0 e C1 permitido é LF. Não use tabulações, DEL nem o sinal de parágrafo (`U+00A7`) que inicia os códigos de cor. |

Uma chamada de comando que retorna `COMMAND_ANSWER_UNKNOWN` diz que esse comando não existe para quem o enviou, que recebe a resposta do próprio servidor a um comando desconhecido.

Cada argumento tem um `name`, um `parser`, `props` opcional e, com `suggest: "ask_server"`, sugestões do plugin. Os parsers são os do vanilla: `angle`, `block_pos`, `block_state`, `bool`, `column_pos`, `component`, `dimension`, `double`, `entity`, `entity_anchor`, `float`, `float_range`, `game_profile`, `gamemode`, `greedy_string`, `heightmap`, `hex_color`, `int_range`, `integer`, `item_stack`, `long`, `message`, `nbt_compound_tag`, `nbt_tag`, `objective`, `objective_criteria`, `pattern`, `quoted_string`, `resource`, `resource_location`, `rotation`, `scoreboard_slot`, `swizzle`, `team`, `team_color`, `template_mirror`, `template_rotation`, `time`, `uuid`, `vec2`, `vec3` e `word`.

`props` depende do parser:

- `integer`, `long`, `float` e `double` recebem `min` e `max`, no tipo do próprio parser. Os dois devem ser finitos, e `min` não pode ser maior que `max`. O cliente recusa um número fora deles antes de enviá-lo.
- `time` converte a duração em ticks e arredonda para o inteiro mais próximo. Em caso de empate, escolhe o maior. Depois verifica os limites inclusivos `min` e `max` em `props`, ambos do tipo `i32` com sinal. Os dois devem estar em `-2147483648..2147483647`. O intervalo padrão é `0..2147483647`. Para aceitar de −20 a 200 ticks, importe `time_arg` de `calcite.kit` e passe `[time_arg("delay", -20, some(200))]` em `args` ao chamar `command_spec`.
- `entity` recebe os bytes `single` (só um resultado) e `players` (só jogadores).
- `resource` recebe `registry`, o registro em que o ID precisa estar.
- `pattern` valida `props.pattern` no cliente e no servidor. O campo opcional `props.error` aceita texto com marcação de até 256 bytes em UTF-8. A função do SDK `pattern_arg(name, pattern, error, ask_server)` recebe um `Text` ou `none` e por padrão não solicita sugestões. O cliente e o servidor mostram `props.error` quando nada corresponde no início do argumento. Se só a primeira parte corresponder, como em `vault:main!`, eles mostram a mensagem do próprio Minecraft sobre um espaço ausente. Leia a correspondência com `arg_text` ou converta-a com `arg_parsed<T>`. Responda aos pedidos de sugestões antes de analisar uma entrada parcial.

  Tanto o padrão quanto a correspondência mais longa podem ter até 128 caracteres ASCII. Use letras, dígitos, `_`, `-`, `:`, `/` e `#`. Uma classe `[...]` também aceita `.` e intervalos crescentes dentro de `a-z`, `A-Z` ou `0-9`. Coloque o hífen literal no fim da classe. Repita um caractere ou uma classe com `{n}` ou `{min,max}` usando números decimais positivos sem zeros à esquerda, com `min` menor ou igual a `max`. Depois de uma repetição variável, o próximo caractere ou classe não pode ter caracteres em comum com ela. Por exemplo, `[a-z0-9_.-]{1,16}:[a-z0-9_./-]{1,64}` aceita `vault:main/blue-2.0`.

Esta parte registra `/kit give <player> <count>`, com uma quantidade de 1 a 64:

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.kit.{Part, arg_spec, command_spec}
import std.nbt.{Tag}

pub struct KitCommand {}

impl Part for KitCommand {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        var who = LinkedMap<String, Tag>()
        who.insert(String("single"), Tag.Byte(1))
        who.insert(String("players"), Tag.Byte(1))
        var limits = LinkedMap<String, Tag>()
        limits.insert(String("min"), Tag.Int(1))
        limits.insert(String("max"), Tag.Int(64))
        let args: List<Tag> = [arg_spec("player", String("entity"), who, false), arg_spec("count", String("integer"), limits, false)]
        _ = try ctx.command_register(command_spec(["kit", "give"], args, 2, String("kits.give"), "region"))
    }
}
```

Depois, o `part_call` dela trata a chamada, como no exemplo Homes. `CommandInput.read` traz em `path` todas as palavras do caminho, o que permite distinguir comandos com a mesma primeira palavra. `command` é só a primeira. Um servidor mais antigo não envia mais do que ela, e `path` fica com uma palavra só. Nesse caso, compare o `target` da chamada com o handle que `command_register` retornou.

Um comando registrado com o caminho `["/set"]`, ou com `@command("/set")`, é `//set` no chat e `/<plugin>:/set` com o ID do plugin. O console e o RCON tiram uma `/` do início da linha, então lá também é `//set`. Uma linha de um arquivo de função não pode começar com `/`, então escreva `<plugin>:/set` ali. `command_run_console` usa a linha como está, então nela é `/set`. Um servidor mais antigo recusa um nome assim com `bad_layout`.

### Um argumento isolado {#one-argument-by-itself}

Um plugin com `whole_world` que lê seus comandos com código próprio pode pedir ao servidor que olhe um só argumento. Ele registra o comando com um `greedy_string` e pergunta a `argument_look` sobre cada parte da linha. O servidor responde com os leitores e as sugestões dos próprios comandos, então um seletor, um bloco ou um item é lido como no vanilla, com os mesmos erros. Isto encontra os jogadores que um seletor indica:

```calx
import calcite.{AbiError, Entity, ServerCtx}
import calcite.kit.{to_bytes}
import std.nbt.{Tag, decode_any}

pub fn players_at(ctx: ServerCtx, who: Entity, line: String, at: i32) -> List<Entity> ! AbiError {
    var props = LinkedMap<String, Tag>()
    props.insert(String("players"), Tag.Byte(1))
    var by = LinkedMap<String, Tag>()
    by.insert(String("entity"), Tag.Long(i64.wrap(who.raw)))
    by.insert(String("selectors"), Tag.Byte(1))
    var ask = LinkedMap<String, Tag>()
    ask.insert(String("do"), Tag.String(String("find")))
    ask.insert(String("type"), Tag.String(String("entity")))
    ask.insert(String("props"), Tag.Compound(props))
    ask.insert(String("text"), Tag.String(line.copy()))
    ask.insert(String("at"), Tag.Int(at))
    ask.insert(String("by"), Tag.Compound(by))
    let bytes = try ctx.argument_look(to_bytes(Tag.Compound(ask)))
    var start: usize = 0
    let ok(said) = decode_any(bytes, mut start) else return []
    let Tag.LongArray(found) = said.get("found") ?? Tag.End else return []
    return found.map(|raw| Entity { raw: u64.wrap(raw) })
}
```

A pergunta é um composto NBT:

| Chave | Contém |
| --- | --- |
| `do` | `read`, `suggest`, `find` ou `test`. |
| `type` | O tipo do argumento: qualquer um do vanilla, exceto `score_holder`, como `entity` ou `block_predicate`. Os textos do Brigadier são `word`, `quoted_string` e `greedy_string`. |
| `props` | O que o tipo aceita, como em uma especificação. `vec3` e `vec2` também aceitam o byte `center`, 0 para deixar os números inteiros como estão e não movê-los para o meio do bloco. `time` aceita `min`. |
| `text` | A linha, até 32.767 unidades UTF-16. |
| `at` | Onde o argumento começa em `text`, 0 se omitido. |
| `by` | Um composto com quem pergunta: `entity`, o handle de uma entidade; `world`, `pos` e `turn` (yaw e pitch), se não for onde essa entidade está; e o byte `selectors`, 1 se puder usar seletores como `@a`. O servidor não verifica nenhuma permissão para isso, então verifique antes. Sem `by` é o console, sem seletores. |
| `world`, `pos` | O bloco em que um `block_predicate` é testado. |
| `item` | A pilha em que um `item_predicate` é testado. |
| `about` | O handle da entidade a que `*` se refere nas pontuações de um `component`. |

A resposta também é um composto:

| `do` | Resposta |
| --- | --- |
| `read` | `end`, onde o argumento termina em `text`, e `value`, o que ele diz. Um argumento que indica algo a ser encontrado não tem `value`. |
| `suggest` | `options`, cada uma com seu `text`, um `tooltip` se tiver e um `number` se for um número, e `start` e `end`, a parte de `text` que elas substituem. As primeiras 16.384 são dadas. Se houver mais, `total` diz quantas. |
| `find` | `found`: os handles das entidades que um seletor escolhe, o `uuid` e o `name` de cada jogador de um `game_profile`, o lugar que as coordenadas indicam, o yaw e o pitch de uma `rotation`, o número de um `angle`, o nome de uma `function` ou os de todas as de uma tag, o texto de um `message` com os nomes que os seletores dele escolhem, ou um `component` com os seletores, as pontuações e o NBT trocados pelo que dizem. |
| `test` | `passed`: 1, 0, ou -1 para um bloco em um chunk que não está carregado. |

Se o argumento não puder ser lido, ou se a única entidade que ele deve indicar não estiver lá, a resposta só tem `error`, a mensagem do vanilla como componente de texto, e `cursor`, o lugar dela em `text`, ou -1 se não houver. Os lugares são contados em unidades UTF-16, como no Brigadier.

### O que um jogador vê {#what-a-player-is-shown}

Um cliente completa e confere um comando pela árvore de comandos que o servidor envia a ele. Um plugin que recebe um `greedy_string` e lê a linha por conta própria ainda pode mostrar ao cliente os argumentos reais do seu comando. Toda vez que o cliente de um jogador está para receber os comandos, `"commands_sent"` é disparado com `trees`, uma lista que começa vazia. Acrescente um compound para cada comando a mostrar de outra forma e mantenha o que outros plugins acrescentaram:

| Chave | Contém |
| --- | --- |
| `commands` | Uma lista dos handles que `command_register` retornou para os comandos. Uma árvore cujos nós têm `names` não precisa dela. |
| `nodes` | Uma lista dos nós da árvore, o próprio comando primeiro. Se estiver vazia, o comando não é mostrado ao jogador. |

Um nó é um compound:

| Chave | Contém |
| --- | --- |
| `name` | A palavra, ou o nome do argumento. |
| `parser`, `props` | O tipo de um argumento e o que ele aceita, como em `argument_look`. `pattern`, `score_holder` e os tipos de loot, fontes de slots e provedores de números não podem ser mostrados. Um nó sem `parser` é uma palavra. |
| `suggest` | `ask_server` para o plugin completar o argumento, como em uma especificação. |
| `runs` | O byte 1 se o comando pode terminar aqui. |
| `restricted` | O byte 1 se alguns jogadores não podem usá-lo. O cliente então pergunta antes que um clique no chat o execute. |
| `children` | Os índices em `nodes` dos nós que podem vir depois. |
| `redirect` | O índice do nó cujos filhos vêm depois deste, ou -1 para todos os comandos que existem, como depois de `execute run`. |
| `names` | Os nomes dos comandos como os quais uma palavra é mostrada, como estão no `commands` do evento. Podem ser de qualquer um. Um nome que ninguém tem também é mostrado, mas não pode ser executado. |
| `adds` | O byte 1 para pôr os `children` do nó ao lado do que esses comandos já têm, e não no lugar. |

O servidor continua lendo o comando como ele foi registrado, então isto não decide quem pode executá-lo. Uma árvore que nenhum cliente poderia usar, como uma que anda em círculo ou tem um parser que não existe, fica de fora com um aviso no log. O jogador vê então os argumentos com que o comando foi registrado. Todas as árvores de um jogador podem ter 8.192 nós juntas.

## Nós de permissão {#permission-nodes}

`@permission("node")` vai em uma struct vazia e registra o nó no carregamento. A struct ganha `node()` e `check(ctx, player)`, que chama `permission_check`. Um nó tem de 1 a 128 bytes de letras minúsculas, dígitos, `_` e `-`, em partes separadas por pontos, como `homes.use` ou `homes.admin.reload`.

Quem tem um nó por padrão é um `PermissionDefault`:

| `@permission` | `PermissionDefault` | Quem o tem |
| --- | --- | --- |
| `default: Access.Everyone` (o padrão) | `everyone` | Todos os jogadores. |
| `default: Access.Op, level: n` | `op_level_1` a `op_level_4` | Operadores de nível `n` ou mais. `level` é 1 se não for dado. |
| `default: Access.Nobody` | `nobody` | Ninguém, até que um provedor de permissões o conceda. |
| Somente `permission_register` | `not_op` | Todos os jogadores que não são operadores. |

Um plugin que reivindica o provedor de permissões pode conceder ou negar qualquer nó a qualquer jogador. Com `require-trusted-plugins=true`, o sim de um provedor de permissões a um comando do Minecraft só conta se o plugin também tiver `session_op`, e o não sempre conta. Onde ele não tem opinião, vale o padrão. Veja [Provedores](providers.md). Um nó que nenhum plugin registrou só pertence a operadores de nível 4. Um provedor que permita os comandos do Minecraft deve pedir `session_op` em seu `plugin.toml`.

Um comando com `requires` fica de fora da árvore enviada a cada jogador que não tem o nó, e esse jogador não pode executá-lo. Quando muda o que um jogador pode usar, porque um nó foi registrado, um plugin carregou ou foi descarregado, um provedor de permissões avisou com `permission_invalidate` ou o nível de operador dele mudou, o servidor envia a ele uma árvore nova. Um provedor cujas respostas dependem de onde o jogador está ou da hora também deve chamá-la quando elas mudarem. Sem isso, a árvore só é calculada de novo depois de 30 segundos. Executar ou completar um comando sempre consulta o provedor de novo. O console e o RCON podem executar todo comando global, qualquer que seja seu nó, e nenhum comando de região.

As respostas ficam em cache em cada região até o fim do tick, então verificar o mesmo nó para o mesmo jogador de novo custa pouco.

### Os comandos do Minecraft {#minecrafts-commands}

Com `player_set_permissions`, um plugin que tem `player_admin` também pode dar aos jogadores os comandos do próprio Minecraft e tirar os que todo mundo tem. Os nós têm os nomes que o Paper usa: `minecraft.command.` e o comando, como `minecraft.command.time`. Isso inclui `minecraft.command.op`: quem o recebe pode executar `/op` e se tornar operador. Só dê `player_admin` a plugins em que você confie a esse ponto. Por padrão, `player_admin` basta para todos os comandos, como no Paper. Com `require-trusted-plugins=true`, um nó de um comando do Minecraft, ou `minecraft.commandblock`, definido como true só conta se vier de um plugin que também tenha `session_op`. Para tirar um comando, `player_admin` basta também nesse caso, e o log diz uma vez qual plugin precisa da concessão.

- Um comando que exige um nível de operador é para quem tem o nível ou o nó. Tirar o nó não tira nada de um operador.
- `/me`, `/msg`, `/teammsg`, `/random`, `/trigger`, `/help` e `/list` não exigem nível. Assim que um plugin diz algo sobre o nó deles, só o nó decide, também para operadores. `/tell` e `/w` seguem `minecraft.command.msg`, e `/help` segue `bukkit.command.help`.
- Depois de `execute run`, um comando precisa do próprio nó. Seletores como `@a` precisam de `minecraft.command.selector`.
- Alguns outros nós também contam, para jogadores sem o nível: `minecraft.commandblock` para mudar e quebrar blocos de comando no modo criativo, `minecraft.debugstick` para o graveto de depuração nesse modo, `minecraft.debugstick.always` para usá-lo em qualquer modo e `minecraft.nbt.place` para colocar um gerador de monstros com os dados dele. `minecraft.nbt.copy` serve para copiar um bloco com os dados dele, o que todos podem fazer até que isso seja tirado. `minecraft.admin.command_feedback` decide sozinho quem é avisado dos comandos que os outros executam.

Um jogador de quem nenhum plugin diz nada tem os comandos que o nível de operador dele dá. O que um plugin diz vale a partir do próximo comando que ele digitar. O cliente dele não recebe os comandos de novo por isso: a [ação](entities.md#acts) `commands` faz isso.

## Chamadas {#calls}

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `command_register(spec)` | Registra um comando a partir de uma especificação em NBT: seu caminho literal, seus argumentos com os parsers, o primeiro argumento opcional, seu nó de permissão e seu escopo. Retorna o handle do comando. `@command` a chama. Instância global, só na fase de carregamento. Exige `commands`. | `bad_layout` para uma especificação que não pode ser lida, com o motivo no log do servidor: um caminho com mais de 8 palavras, uma palavra que não tem de 1 a 64 bytes ou que contém um espaço, um caractere de controle, um `:` ou uma letra de `A` a `Z`, mais de 16 argumentos, dois argumentos com o mesmo nome, um argumento `message` cujo nome passa de 16 caracteres, limites que não servem para o parser, ou um parser que o comando de um plugin não pode usar. `conflict` para um caminho que o plugin já registrou, ou um literal e um argumento com o mesmo nome no mesmo lugar. `bad_argument` para um ID de plugin com `.`, que não pode prefixar um comando. `missing_capability` quando `replace` é true em um plugin sem `whole_world`. `wrong_phase` depois do carregamento. |
| `command_reply(text, failure)` | Responde a quem executou o comando atual, em vermelho quando `failure` é true. `text` é um componente de texto em NBT. As respostas são enviadas em ordem quando a chamada retorna, e descartadas se ela falhar. Região, instância global, server e live. | `bad_argument` se `text` não for um componente de texto ou passar de 1 MiB. `budget_exceeded` quando as alterações na fila da chamada passam de 8 MiB. |
| `command_run_console(line)` | Enfileira um comando, sem a `/`, para execução como o console na barreira. Os comandos de uma chamada que falha são descartados. Pedido em `"player_quit"`, ele é executado enquanto o jogador ainda está lá, e o que faz com o jogador é salvo. Instância global, server e live. Exige `console`, que executa qualquer comando que exista, então com `require-trusted-plugins=true` um operador precisa [concedê-la](capabilities-and-budgets.md#capabilities) ou confiar no plugin. | `bad_argument` para uma linha vazia ou com quebra de linha; `budget_exceeded` se a chamada esgotar o orçamento de efeitos. |
| `command_add(spec)` | Registra um comando depois que o plugin foi carregado, com a especificação que `command_register` recebe. Os jogadores o têm no máximo no próximo tick. Uma chamada que falha não registra nenhum. Instância global. | Como `command_register`, e `budget_exceeded` acima de 4096 comandos. |
| `command_remove(command)` | Retira um comando que o plugin registrou. Instância global. | `stale_handle` se ele não o tiver. |
| `argument_look(ask)` | Lê, completa, encontra ou testa [um argumento isolado](#one-argument-by-itself), como fazem os comandos do próprio servidor. Não muda nada. Só no escopo do servidor. | `bad_argument` para uma pergunta ou um tipo que não existe, ou um `at` que não está no texto. `stale_handle` para uma entidade ou um mundo que não existe mais. `budget_exceeded` para um texto de mais de 32.767 unidades UTF-16, ou um seletor que escolhe mais de 65.536 entidades. `wrong_phase` quando o servidor está no meio de algo e não pode olhar em volta. `unsupported` para um plugin nativo que pede `find` de um `game_profile`, já que pode ser preciso perguntar à Mojang. |
| `command_names()` | Os nomes de todos os comandos, os do servidor e os dos plugins, como uma lista NBT de strings. Os de um plugin aparecem também depois do seu namespace, `<namespace>:<nome>`. Região, instância global e net. | `wrong_phase` durante o carregamento. |
| `player_run_command(player, line)` | Enfileira um comando, sem a `/`, para execução como o jogador na barreira, como se ele o tivesse digitado, mas sem `"command_preprocess"`. Ele tem as permissões que tinha quando foi pedido, mesmo que a mesma chamada as retire. Região ou instância global. Exige `player_admin`. | `bad_argument` para uma linha vazia ou com quebra de linha. `stale_handle` para um jogador que já saiu. |
| `command_run_now(from, line)` | Executa um comando antes de retornar, como o console, uma entidade ou um bloco de comando, e devolve o que resultou. Enquanto um comando roda, como em um handler de `@command` ou de um evento que o comando provocou, ele entra na fila desse comando, como no jogo, e é executado quando a chamada termina: a resposta traz então `later` com `command`. Onde não dá, como quando um plugin escuta algo que o comando provoca, ele fica na fila como acima e a resposta traz `later` com o motivo. Uma linha que não pode ser lida não é executada, e a resposta traz `fault` com o que há de errado com ela. Só no escopo do servidor. | Como `command_run_console`, e `stale_handle` se quem o executa não está mais lá. |
| `player_run_command_now(player, line)` | O mesmo como um jogador. | Como `player_run_command`. |
| `command_turn(number)` | Enquanto um comando roda, faz a fila dele chamar o plugin de volta quando chegar a vez: uma chamada de comando cujo `CommandInput.turn` é o número. Falso se nenhum comando roda. Só no escopo do servidor. | |
| `command_check(from, line)` | Se quem `from` indica tem o comando com que a linha começa, em `known`, e o que há de errado com a linha, em `fault`, se ela não puder ser lida. `from` é como em `command_run_now`, ou traz `player`. Só no escopo do servidor. | `stale_handle` se ele não está mais lá. |
| `permission_register(node, granted_to)` | Registra um nó com seu `PermissionDefault`. Registrá-lo de novo muda o padrão dele. `@permission` a chama. Instância global, só na fase de carregamento. | `bad_argument` para um nó inválido ou um padrão acima de 6. `conflict` para um nó que outro plugin registrou. `wrong_phase` depois do carregamento. |
| `permission_set_default(node, granted_to)` | O mesmo depois que o plugin carregou. Vale na hora, também para os comandos que os jogadores veem, e é desfeito se a chamada falhar. Região, instância global e rede. | Como `permission_register`, mas nunca `wrong_phase`. `budget_exceeded` quando o servidor tem 65536 nós. |
| `permission_register_namespace(prefix, granted_to)` | Define o padrão de todo nó abaixo de `prefix`, incluindo os usados pela primeira vez depois, como `homes.warp.spawn` abaixo de `homes.warp`. O prefixo em si não é coberto. Vale até o plugin ser descarregado. Instância global, só na fase de carregamento. | `bad_argument` para um prefixo que não é o ID do plugin nem fica abaixo dele, um com mais de 126 bytes ou um padrão acima de 6. `wrong_phase` depois do carregamento. |
| `permission_list(in_namespaces, after, limit)` | Lista primeiro os nós registrados e depois os espaços de nomes, com o ID do plugin e o valor padrão declarado em cada caso. A função `calcite.permissions.registrations` do SDK lê até 128 linhas por vez em uma chamada global, de servidor ou live. Comece com `false` e um nome vazio. Em seguida, passe os valores de `is_namespace` e `name` da última linha até receber uma página vazia. Enquanto os plugins são carregados, a lista contém apenas o que foi registrado até o momento. | `bad_argument` se o limite estiver fora do intervalo de 1 a 128 ou se o nome não estiver vazio e for inválido. |
| `permission_check(player, node)` | Se o jogador tem o nó: 1 para sim, 0 para não. Pergunta ao provedor de permissões, se algum foi reivindicado, e senão segue o padrão e o nível de operador do jogador. Região, instância global, net, server e live. | `bad_handle` para um handle que não é de jogador. `stale_handle` para um jogador que o servidor não conhece. `denied` dentro da própria verificação de um provedor de permissões. |
| `player_set_permissions(player, nodes)` | Dá nós a um jogador ou os tira dele, não importa o que mais diga algo sobre eles. `nodes` é um composto NBT com um byte para cada um, 1 ou 0. Ele substitui tudo o que o plugin disse do jogador antes, então um composto vazio retira isso. Quando os plugins discordam, vale o último a chamar. Dura até o jogador sair ou o plugin ser recarregado. Região ou instância global. Precisa de `player_admin`. | `bad_argument` para um nó inválido. `budget_exceeded` acima de 4096 nós. `stale_handle` para um jogador que saiu. |
| `permission_answers(on)` | Faz o servidor perguntar ao plugin sobre os nós de que ele não disse nada com `player_set_permissions`, ou parar de perguntar. O `permission_check` de outro plugin no escopo global ou server passa a esperar a resposta, que o plugin dá em uma chamada do tipo `provider` com alvo 0, do mesmo jeito que um provedor de permissões. Uma verificação em uma região nunca espera. A resposta é guardada até o plugin dizer algo desse jogador de novo. Se vários plugins chamam isto, o último é consultado. Região ou instância global. Precisa de `player_admin`. | |
| `permission_nodes(seen)` | Os nós que os plugins registraram e os que os comandos deles exigem, cada um com seu `PermissionDefault`, e uma `version`. Passada como `seen` na próxima vez, ela deixa os nós de fora se nada mudou. Região, instância global e net. | |

Quando vários se aplicam, vale primeiro o que `player_set_permissions` diz do jogador, depois a resposta do plugin que chamou `permission_answers`, depois a do provedor de permissões, depois o registro do próprio nó e por fim o prefixo mais longo.

Para encontrar a declaração de `homes.edit`, importe `PermissionLookup` de `calcite.permissions` e comece com `var lookup = try PermissionLookup.new("homes.edit")`. Nomes inválidos, inclusive os que contêm letras maiúsculas, geram `bad_argument`. Chame `lookup.add(page)` para cada página de registros no mesmo callback. Após a última página, `lookup.found()` retorna o registro correspondente ou `none`. Um espaço de nomes só se aplica a nomes em que o prefixo é seguido de um ponto. O valor padrão declarado pode ser diferente da permissão efetiva do jogador. Use `permission_check` para decidir se o jogador tem acesso.

Referência (em inglês): [command](../../../../../docs/plugins/api/command.md), [permission](../../../../../docs/plugins/api/permission.md).
