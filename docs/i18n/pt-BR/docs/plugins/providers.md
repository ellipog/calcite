---
title: Provedores
description: Como um plugin assume um sistema do jogo, como as verificações de permissão ou o terreno, para um alvo.
---

# Provedores

Um provedor é um sistema do jogo que um plugin pode assumir: verificações de permissão, geração de terreno, IA de mobs e assim por diante. Um plugin reivindica um provedor com uma função `@override`. A partir daí, o servidor chama essa função em cada operação que o sistema faz, com o ID da operação e sua entrada em bytes, e usa os bytes que ela retorna.

```calx
import calcite.{RegionCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "ranks")
pub struct Ranks {
    check: Check
}

// Builders may use builders.* nodes and nobody may use /gamemode. Every other
// node keeps its default.
@override("permissions", replace: true)
pub fn check(_ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> {
    if op != 0 or input.len() < 8 { return [2] }
    let node = String.from_utf8(input[8..]) else return [2]
    if node.starts_with("builders.") { return [1] }
    if node == "minecraft.command.gamemode" { return [0] }
    return [2]
}
```

`@override("name", target:, replace:, priority:, ops:, stages:)` vai em `fn(ctx, op: u32, input: List<u8>) -> List<u8>`, que também pode falhar com `AbiError`. `op` é o ID da operação na tabela abaixo e `input` é o restante da entrada. `target` é o que a reivindicação cobre, como `minecraft:overworld`, e o padrão é `*`, tudo. `replace: true` substitui o sistema. Sem ele, a reivindicação é um encapsulamento, que roda antes do sistema e passa cada operação adiante com `provider_call_next`. `"permissions"` e `"auth"` não aceitam encapsulamentos, e `"worldgen"` só os aceita para os estágios de chunk nomeados em `stages:`, como diz [Geração de mundo](worldgen.md). Um encapsulamento que não é permitido falha, então o plugin não carrega. `ops:` limita uma reivindicação de `"combat"`, `"block_rules"`, `"fluid_rules"`, `"loot"`, `"pathfinding"`, `"spawning"` ou `"trades"` a algumas ops, como diz [Combate](#combat).

Reivindicar um provedor exige a capacidade `providers`. Com `require-trusted-plugins=true`, o operador precisa confiar no plugin ou concedê-la:

```toml
# plugins/capabilities.toml
[plugins.ranks]
grant = ["providers"]
```

## Quem vence {#who-wins}

Quando vários plugins reivindicam o mesmo sistema e alvo, vence a maior `priority` e, em seguida, o plugin que carregou primeiro. Para `"permissions"`, `"worldgen"`, `"mob_ai"`, `"combat"` e `"block_rules"`, o operador pode escolher o vencedor em `plugins/overrides.toml`:

```toml
permissions = "ranks"

[worldgen]
"*" = "terrain"
"minecraft:overworld" = "alpine"
```

Uma fixação para uma dimensão tem precedência sobre a fixação `*`. Uma fixação que nomeia um plugin sem reivindicação é registrada no log e ignorada. Há uma exceção. Se o identificador em `permissions` for válido e nenhum plugin assumir as permissões, o Calcite aplica as mesmas restrições de um provedor desativado. Se isso ocorrer na inicialização, o Calcite registra um aviso no log. Reinicie o servidor depois de corrigir o identificador. Se houver outros candidatos, a prioridade continua valendo. O Calcite verifica essa configuração ao iniciar e quando o plugin recarregado assume, mantém ou deixa essa função.

Uma reivindicação de `"worldgen"` que já substituiu parte dos chunks de um mundo continua à frente de outra com prioridade maior. Se uma fixação escolher outro plugin ali, o servidor não inicia até que a lista de geradores do mundo seja limpa. Veja [Geração de mundo](worldgen.md).

## Chamadas {#calls}

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `provider_claim(provider, target, mode, priority)` | A reivindicação. `@override` a faz por você enquanto o plugin carrega. | `missing_capability` sem `providers`. `unsupported` para um provedor que o host não roteia, `"worldgen"` sem o recurso `worldgen`, `"feature"` sem o recurso `feature_types`, uma reivindicação de `"feature"` em um dos tipos do vanilla, uma reivindicação de `"mob_ai"` em `*` ou em um tipo sem seletor de metas nem Brain, uma reivindicação de `"pathfinding"` ou `"physics"` em `*` ou em um tipo que não é um mob, uma reivindicação de `"combat"` em um alvo que não seja `*`, `minecraft:player` nem um tipo de mob, uma reivindicação de `"block_rules"` em `*`, uma reivindicação de `"loot"` em `*` ou em uma tabela sobre a qual o servidor nunca pergunta, ou uma reivindicação de `"spawning"`, `"fluid_rules"`, `"recipes"` ou `"trades"` em um alvo que a seção dela não nomeia. `denied` para `"auth"` sem a capacidade `auth`, ou para `local:identity` de um plugin que o operador não configurou para isso. `bad_argument` para um encapsulamento de `"permissions"`, `"auth"`, `"worldgen"` ou `"feature"`, um alvo de `"feature"` que não é um ID com namespace, um alvo de `"permissions"` diferente de tudo, um alvo de `"auth"` diferente de tudo ou de `local:identity`, um alvo de `"worldgen"` ou `"combat"` que não é `*` nem um ID com namespace, ou um alvo de `"mob_ai"`, `"pathfinding"`, `"physics"`, `"block_rules"`, `"loot"` ou `"recipes"` que não é um ID com namespace. `conflict` para uma segunda reivindicação no mesmo alvo, ou para `"auth"` quando um plugin já a tem. `wrong_phase` depois do carregamento. |
| `worldgen_claim(target, mode, priority, stages)` | A reivindicação. Encapsula ou substitui os estágios de worldgen na máscara `stages`. `stages:` em `@override` a faz por você. | Veja [Geração de mundo](worldgen.md#when-it-runs). |
| `provider_call_next(provider, input)` | A saída da próxima camada para a operação atual, rodada com `input`. `provider` é a reivindicação para a qual a chamada veio. Veja [Encapsulamentos](#wraps). | `wrong_phase` fora das chamadas da própria reivindicação, em uma chamada `goal` de `"mob_ai"`, ou para uma segunda chamada em uma op. Nas ops de `"mob_ai"` e `"block_rules"`, `provider_call_next` e `provider_call_vanilla` rodam uma vez cada. Nas ops dos outros provedores, só uma das duas roda, uma vez. `stale_handle` em uma chamada para qualquer reivindicação que não seja a dela, ou para uma próxima camada cujo plugin foi desativado. `unsupported` para uma reivindicação de `"permissions"`, `"auth"` ou armazenamento. `bad_layout` para uma entrada que não seja uma entrada inteira da op. `"loot"`, `"pathfinding"`, `"recipes"`, `"spawning"`, `"trades"` e `"worldgen"` só aceitam a entrada da própria op, sem mudanças. `denied` além do limite de profundidade. `budget_exceeded` ou `service_failed` como diz [Encapsulamentos](#wraps), e o próprio erro da próxima camada. |
| `provider_call_vanilla(provider, input)` | A saída do vanilla para a operação atual, pulando o resto da cadeia. | Como `provider_call_next`, sem os erros de uma próxima camada. |
| `provider_claim_ops(provider, ops)` | Nada. Limita uma reivindicação de `"combat"`, `"block_rules"`, `"fluid_rules"`, `"loot"`, `"pathfinding"`, `"recipes"`, `"spawning"`, `"trades"` ou `"worldgen"` às ops que `ops` nomeia, `1 << op` para cada uma, como diz [Combate](#combat). `ops:` em `@override` faz a chamada por você, exceto para `"worldgen"`, em que você mesmo a faz. | `unsupported` para a reivindicação de outro provedor. `bad_handle` para um handle que não seja uma reivindicação. `bad_argument` para 0 ou para um bit de uma op que o provedor não tem. `stale_handle` para a reivindicação de outro plugin. `wrong_phase` depois do carregamento. |
| `permission_invalidate()` | Nada. Todas as respostas de permissão em cache expiram e os jogadores online recebem árvores de comandos novas. Chame-a depois que os cargos de um jogador mudarem. | `denied` a menos que este plugin seja o provedor de permissões em uso, ou quando chamada durante uma verificação de permissão. |
| `goal_remove(target, selector, goal, priority)` | Nada. Tira uma meta das metas de um tipo de mob, como diz [Metas de mobs](#mob-goals). | `missing_capability` sem `providers`. `not_found` para um nome que nenhuma meta do vanilla tem. `unsupported` para um tipo que não seja um mob guiado por metas, como um aldeão. `bad_argument` para um seletor diferente de 0 ou 1, `*` ou um alvo que não seja um ID com namespace, ou uma prioridade menor que -1. `conflict` para uma meta que uma mudança anterior cobre. `wrong_phase` depois da carga. |
| `goal_move(target, selector, goal, priority, to)` | Nada. Dá à meta a prioridade `to`. | Como `goal_remove`, e `bad_argument` para um `to` menor que 0. |
| `goal_add(target, selector, priority, flags, every_tick)` | O handle da meta, o alvo das chamadas `goal` dela. `@goal` o cria por você enquanto o plugin carrega. | Como `goal_remove` sem `not_found`, e `bad_argument` para uma prioridade menor que 0 ou flags que não sejam 1, 2, 4 e 8 somados. |
| `path_malus_set(target, path_type, malus)` | Nada. Define o malus de um tipo de mob para um tipo de caminho, como diz [Custos de caminhos](#path-costs). | `missing_capability` sem `providers`. `unsupported` para um tipo que não seja um mob. `bad_argument` para `*` ou um alvo que não seja um ID com namespace, um tipo de caminho que não exista, ou um malus que não seja finito ou seja menor que -1. `conflict` para um malus que uma mudança anterior definiu. `wrong_phase` depois da carga. |
| `path_block_type_set(state, path_type)` | Nada. Dá um tipo de caminho a um estado de bloco. | `missing_capability` sem `providers`. `bad_argument` para um estado que nenhum bloco tenha, ou um tipo de caminho que um bloco não possa ter por si mesmo. `conflict` para um estado a que uma mudança anterior deu tipo. `wrong_phase` depois da carga. |

## Autenticação {#authentication}

Um único plugin com `providers` e `auth` pode reivindicar `auth` no modo de substituição. O alvo vazio ou `*` só cobre logins diretos no modo offline. Use `local:identity` para uma ponte que autentica os jogadores na mesma máquina.

Para ativá-la, adicione o ID do plugin a `trusted-plugins` e atribua esse ID a `local-identity-provider` em `calcite.properties`. O valor vazio desativa a ponte. Mantenha `velocity-forwarding=false` em `calcite.properties`. Defina `online-mode=true` em `server.properties`. Deixe `server-ip` vazio ou use `127.0.0.1` ou `0.0.0.0`. O Calcite deve abrir a porta diretamente, sem proxy, gateway ou transferência do socket de escuta. Quando o provedor está ativo e a porta TCP do Java é conhecida, `server_started` a informa em `game_port`.

Essa via só aceita nomes que começam com ponto (`.`) e conexões de `127.0.0.1` ou do endereço IPv4 mapeado em IPv6, com porta de origem diferente de zero. Os logins comuns do Java continuam usando a autenticação da Mojang. No login local, `login` acrescenta `bridge=1`, `bridge_id` e `peer_port`. Confira o `bridge_id` de uso único, o nome e a porta de origem com uma sessão autenticada pela ponte. O endereço local por si só não comprova a identidade.

Chame [`auth_complete`](api/net.md#auth_complete) com `connection` antes de retornar ou retorne 1 e use `token` em um callback global posterior. Para aceitar, forneça um composto NBT sem nome com `name`, `uuid` (quatro inteiros) e a lista `properties`. O perfil local precisa manter o nome exato do login. Os 64 bits superiores do UUID devem valer zero e os 64 inferiores precisam ter valor diferente de zero. A recusa envia o `reason` fornecido. A falta de decisão, uma falha ou o fim do prazo impede o login nos dois casos. O login local também falha se o provedor estiver indisponível. As verificações de banimento, lista de permissões, lotação e duplicidade continuam valendo.

`plugin-auth-timeout-ticks` em `calcite.properties` tem valor padrão de 100 ticks (cinco segundos a 20 TPS). Adiar a decisão não estende o prazo normal de login.

Se a lista de permissões impedir a entrada de um jogador local verificado, o Calcite pode sugerir `/whitelist add .Guest#0123456789abcdef` no console e aos jogadores com permissão para adicionar nomes. Clique para preencher o comando, confira o nome e envie. As permissões habituais e `command_preprocess` continuam valendo. Após a aprovação, peça ao jogador que se conecte novamente.

As solicitações exigem `.` seguido de 1 a 15 letras ASCII, dígitos, sublinhados ou hífens. Até 64 solicitações ficam na memória por cinco minutos cada. O sufixo identifica uma única solicitação. `/whitelist add .Guest` também aceita uma solicitação válida e inequívoca ou um convidado conectado e verificado. Apenas um nome em cache não basta. `/whitelist remove .Guest` compara o nome completo na lista, incluindo a pontuação, sem diferenciar maiúsculas de minúsculas. Se houver várias correspondências, o comando falha.

Só uma ponte local autenticada sem sessão de chat do Java pode enviar texto literal em UTF-8 que não esteja em branco por `calcite:local_chat_v1` (1–256 unidades de código UTF-16). Ela não pode fornecer um comando, remetente ou assinatura. Valem as verificações usuais de recusa de mensagens, filtragem, `player_chat` e prevenção de spam. O chat traduzido traz a marca `[Ponte]` por padrão (defina `local-identity-chat-tag=false` em `calcite.properties` para ocultá-la) e não leva assinatura de jogador do Java.

## Verificações de permissão {#permission-checks}

Um provedor `"permissions"` responde a todo `permission_check`, vindo de plugins ou dos comandos do vanilla. A op 0, `check`, recebe o handle do jogador como um `u64` little-endian e depois o nó em UTF-8. Ela retorna um byte: 1 concedido, 0 negado, 2 sem opinião, e então vale o padrão do nó.

Durante uma verificação, o provedor só pode ler o jogador verificado: `player_location` e `player_game_mode` respondem para esse jogador, e os handles de outros jogadores são `stale_handle`. O resultado de uma verificação fica em cache na região até o fim do tick. Se o provedor já usou 90% do seu orçamento do tick, ou se a verificação falha, o nó é negado em vez de seguir o padrão. Se o provedor for desativado ou houver um ID válido sem candidatos, só operadores de nível 4 mantêm os nós disponíveis até que o servidor seja reiniciado ou outro plugin assuma a função. Com `plugin-permission-fallback=true` em `calcite.properties`, vale o padrão de cada nó. Ninguém recebe um nó cujo padrão é `nobody`.

## IA de mobs {#mob-ai}

Um provedor `"mob_ai"` substitui a IA de um tipo de mob, ou a encapsula como diz [Encapsulamentos](#wraps). O alvo é o ID do tipo, como `minecraft:zombie`. Em um mob guiado por metas, essa IA são as metas dele, e em um mob com Brain, como um aldeão ou um piglin, é o tick do Brain dele. Onde esta página diz que as metas de um mob rodam, em um mob com Brain é o Brain que roda. O vanilla continua movendo o mob, conduzindo o veículo dele e, em um mob guiado por metas, rodando os sensores dele. O dragão do End não pode ser reivindicado.

```calx
import calcite.{AbiError, ENTITY_SNAPSHOT_SIZE, Entity, EntitySnapshot, RegionCtx, Vec3}
import calcite.attrs.{override, plugin}

@plugin(id: "homing")
pub struct Homing {
    zombies: Zombies
}

// Zombies walk to the middle of the world and wait there, looking at it.
@override("mob_ai", target: "minecraft:zombie", replace: true)
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    if op != 1 or input.len() < ENTITY_SNAPSHOT_SIZE { return [] }
    let me = EntitySnapshot.read(input, 0)
    let mob = Entity { raw: me.entity }
    let dx = me.x - 0.5
    let dz = me.z - 0.5
    if dx * dx + dz * dz < 4.0 {
        try ctx.mob_stop(mob)
    } else {
        try ctx.mob_navigate(mob, Vec3 { x: 0.5, y: me.y, z: 0.5 }, 1.0)
    }
    try ctx.mob_look_at(mob, Vec3 { x: 0.5, y: me.y + 1.5, z: 0.5 })
    return []
}
```

A cada tick o provedor recebe duas chamadas para cada mob que reivindica:

- `sense`, op 0, antes de qualquer entidade se mover, com o `EntitySnapshot` do mob. Ela só lê: os mobs que ela vê estão como estavam quando as chamadas `sense` do tick começaram, e funções que mudam algo retornam `wrong_phase`. O que ela retorna, até 4 KiB, é entregue a `act`. No Wasmtime, ou compilada a partir do código-fonte no ambiente isolado, `sense` pode rodar em um worker, em uma instância ou um heap próprios criados com os registros do carregamento, não na memória em uso do plugin, então tudo o que `act` precisar dela deve estar no que ela retorna, e a aleatoriedade dela deve vir de `random_u64`, não da própria linguagem.
- `act`, op 1, no início do turno do próprio mob, com o snapshot dele como está nesse momento, seguido do que `sense` retornou. As ordens dela, abaixo, só são aplicadas se a chamada tiver sucesso, e só a última de cada tipo vale, então um `mob_stop` seguido de um `mob_navigate` no mesmo `act` vale como o `mob_navigate`.

Um mob cujo `sense` falha, é pulado ou retorna mais de 4 KiB, ou que morre depois disso, não recebe `act` naquele tick. Nas duas chamadas, `entity_snapshot` e `entities_in_box` leem mobs, e `random_u64` tira valores de um fluxo próprio do plugin, separado dos aleatórios do vanilla, então uma gravação é reproduzida igual. `[mob_ai]` em `plugins/overrides.toml` fixa um tipo em um plugin, como `"minecraft:zombie" = "homing"`. As reivindicações só mudam entre ticks: quando o plugin em uso é desativado, os mobs dele continuam reivindicados por ele, sem ordens, até o próximo tick, e então a próxima reivindicação assume o tipo, ou eles voltam às suas metas.

As duas chamadas leem blocos com `block_get`, `blocks_read` e `world_top_y`, na região que chama do mundo do mob. Em `sense` os blocos estão como estavam antes de qualquer entidade se mover; em `act`, como estão no início do turno do mob, com o que os turnos anteriores mudaram. `blocks_read` aceita no máximo 4.096 blocos, como um cubo de 16 por 16 por 16. Fora da região elas retornam `out_of_region`, e onde um chunk não está totalmente carregado, `not_found`. Veja [Mundos e blocos](worlds-and-blocks.md#blocks).

As ordens, todas no próprio mob:

| Ordem | Faz | Aplicada |
| --- | --- | --- |
| `mob_navigate` ou `mob_stop` | Anda até um ponto, ou abandona o caminho. | Onde as metas dele rodariam. |
| `mob_look_at` | Vira a cabeça para um ponto. | Onde as metas dele rodariam. |
| `entity_set_velocity` | Define o movimento dele. | Onde as metas dele rodariam. |
| `mob_set_target` | Assume um alvo, ou o larga. Um alvo que ele não pode atacar o deixa sem nenhum: uma entidade morta, um jogador no modo criativo ou espectador, um ghast, um que um golem de ferro não ataca, ou o dono de um mob domesticado. Um mob com dono só assume o que um lobo domesticado assumiria pelo dono: não o próprio dono, um creeper, um ghast, um lobo domesticado do mesmo dono, qualquer outro animal domesticado ou cavalo domado, ou um jogador que o dono não pode ferir, e nenhum jogador enquanto o dono estiver offline. Um alvo que ele não pode assumir ainda retorna `ok`, e o deixa sem nenhum. Um creeper mandado assumir uma cabra mantém o alvo que tinha, como no vanilla. | Onde as metas dele rodariam. |
| `mob_attack` | Golpeia uma entidade que ele poderia tomar como alvo, ao alcance e à vista, como uma meta corpo a corpo faz. Uma entidade que ele não pode assumir, ou fora do alcance ou da vista, ainda retorna `ok`, e nada é golpeado. O host não acrescenta espera entre golpes. Um mob cujo tipo não tem dano de ataque, como uma vaca ou um cavalo, recebe `unsupported`, assim como um slime minúsculo, que não causa dano. Um mob com dano de ataque mas sem ataque corpo a corpo no vanilla, como um guardião, um evocador, um ilusionista, uma bruxa, um wither, um papagaio ou um coelho, golpeia com esse dano, e um slime ou cubo de magma com o tamanho dele; um creeper faz o gesto e não causa dano. O golpe ordenado de um cubo de magma causa o tamanho dele, sem os 2 que o toque dele acrescenta. | Onde as metas dele rodariam. |
| `entity_damage` | Causa dano a ele como `/damage` faz, pelo mob atacante se houver um. | Quando a chamada retorna. |
| `entity_heal` | Cura o mob. | Quando a chamada retorna. |
| `entity_add_effect` ou `entity_remove_effect` | Dá a ele um efeito como `/effect give` faz, ou tira um. Cada efeito é um tipo próprio. | Quando a chamada retorna. |

As ordens aplicadas quando a chamada retorna seguem a ordem das últimas chamadas delas, e depois que uma mata o mob, nenhuma das outras ordens dele se aplica. Um alvo ou atacante é um mob ou jogador da região: um de outra região dá `out_of_region`, um que sumiu dá `stale_handle`, e o próprio mob como alvo dá `bad_argument`. Nenhum jogador recebe crédito pelo dano de um plugin nem por um golpe que ele ordena: um atacante que seja um jogador, ou um animal domesticado ou cavalo com dono, dá `bad_argument`, e um lobo domesticado cujo tipo um plugin substitui não dá nada ao dono pelo que causa. Só com encapsulamentos, apenas os golpes que as ordens dele causam não dão nada ao dono. Um mob que um jogador feriu nos últimos 100 ticks ainda conta como abate desse jogador, como com `/damage` no vanilla.

Eventos, tarefas e comandos também podem dar `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target` e `mob_attack` a um mob mesmo quando um plugin substitui a IA dele. Se as duas ordens forem do mesmo tipo, prevalece a do provedor. Veja [Ordens a mobs](entities.md#mob-orders).

Quando nenhum plugin substitui mais um tipo, ou outro plugin o assume, os mobs dele largam o alvo que o plugin deu a eles no início do próximo tick; até lá, um plugin desativado durante o tick mantém sua reivindicação, sem ordens. Uma mudança só nos encapsulamentos de um tipo não larga nada, porque as metas dele continuam rodando. Os efeitos que um plugin deu persistem, como `/effect give` os deixa.

`sense` pode chamar [serviços de consulta](services.md). `act` também pode chamar os serviços de `act_services`, cujos registros e ordens ficam pendentes até `act` terminar com sucesso.

### Encapsulamentos {#wraps}

Uma reivindicação de `"mob_ai"` sem `replace: true` encapsula a IA do tipo em vez de substituí-la. A cada tick, as reivindicações de um tipo rodam como uma só cadeia: os encapsulamentos dele, primeiro a maior `priority` e depois o plugin que carregou primeiro, depois a substituição que vence como diz [Quem vence](#who-wins), depois a IA do vanilla. Uma fixação `[mob_ai]` escolhe a substituição e não mexe nos encapsulamentos. O host chama a primeira camada, e o `sense` e o `act` de cada camada podem passar a chamada adiante:

- `provider_call_next(claim, input)` roda a mesma op da próxima camada com `input` e retorna a saída dela. `claim` é a reivindicação para a qual a chamada veio, e `input` é a entrada inteira, com a op primeiro, como a camada a recebeu ou mudou.
- `provider_call_vanilla(claim, input)` pula o resto da cadeia e roda a do vanilla.
- O `sense` do vanilla não retorna nada, e o `act` do vanilla roda as metas do mob.

O host passa a entrada e a saída como estão. Cada uma das duas funções roda uma vez em uma op: uma segunda chamada retorna `wrong_phase`. Uma camada que não chama nenhuma das duas encerra a cadeia ali.

Com `@override`, a parte da reivindicação tem as duas como funções que recebem a op e o restante da entrada como a função os recebeu:

```calx
import calcite.{AbiError, ENTITY_SNAPSHOT_SIZE, Entity, EntitySnapshot, RegionCtx, Vec3}
import calcite.attrs.{override, plugin}

@plugin(id: "watchers")
pub struct Watchers {
    zombies: Zombies
}

// Zombies keep their goals, but look at the middle of the world.
@override("mob_ai", target: "minecraft:zombie")
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let out = try Zombies.call_next(ctx, op, input)
    if op == 1 and input.len() >= ENTITY_SNAPSHOT_SIZE {
        let me = EntitySnapshot.read(input, 0)
        try ctx.mob_look_at(Entity { raw: me.entity }, Vec3 { x: 0.5, y: me.y + 1.5, z: 0.5 })
    }
    return out
}
```

As metas rodam onde a cadeia chegou ao vanilla entre as ordens das camadas. As ordens dadas antes disso se aplicam antes de as metas rodarem, e as dadas depois se aplicam depois delas: um `mob_set_target` antes de `provider_call_next` é o alvo com que a meta corpo a corpo do vanilla segue, e um `mob_look_at` depois dele vence `LookAtPlayerGoal`. Só a última de cada tipo vale de cada lado. Dano, cura e efeitos se aplicam quando o `act` da primeira camada retorna, de onde quer que tenham vindo. Onde a cadeia nunca chega ao vanilla, nenhuma meta roda naquele tick, e as metas em execução ficam como estavam, sem rodar o tick nem parar. As metas que plugins adicionaram com `goal_add` rodam com as metas do tipo.

A chamada de uma camada roda no tempo de quem chama, como a chamada de um serviço, pelas regras de [Serviços](services.md#time): ela só começa enquanto sobra para quem chama mais que a reserva de 1 ms, o teto dela é o menor entre o próprio orçamento dela e o que sobra para quem chama menos essa reserva, e uma que para ou termina atrasada é desfeita com `budget_exceeded` ou `service_failed`. A diferença é que o tempo de uma camada é dela, sai do próprio orçamento por tick dela e não é cobrado de quem chama. Só a camada que passou do tempo tem culpa: uma camada interna que terminou dentro do tempo dela não leva a culpa quando uma externa passa do tempo depois dela.

Uma camada cuja chamada falha, tem uma falha grave ou fica sem tempo passa esse status para a camada que a chamou, e as ordens dela são descartadas. Essa camada pode continuar, por exemplo com `provider_call_vanilla`. Uma cadeia de chamadas tem no máximo 4 de profundidade, como a dos serviços: em uma cadeia de mais de 5 camadas, a chamada da quinta para a seguinte retorna `denied`.

Quando o plugin de uma camada é desativado durante um tick, as chamadas que chegam a ela retornam `stale_handle`. A partir do próximo tick, a cadeia roda sem ela, como com uma substituição.

Um provedor de permissões também pode ser uma camada. Uma verificação que ele não consegue responder no momento, porque ele está rodando mais acima na cadeia ou é o plugin que pergunta de dentro do próprio `act`, recebe o padrão do nó, que fica em cache durante o tick como qualquer resposta. Um provedor que precisa das próprias respostas ali deve guardá-las no próprio estado, e não perguntar ao host.

## Agendamento de Brain {#brain-schedules}

Use `brain_sensor_edit` e `brain_behavior_edit` durante o carregamento para remover ou reordenar entradas nativas de criaturas com Brain, como aldeões. Não é preciso reivindicar a IA. A posição de um comportamento é relativa à sua atividade.

## Metas de mobs {#mob-goals}

Um plugin pode mudar as metas de um tipo de mob guiado por metas sem assumir a IA dele: tirar uma meta do vanilla com `goal_remove`, dar outra prioridade a uma com `goal_move`, ou adicionar uma meta própria com `goal_add`, que `@goal` chama por você. Elas precisam da capacidade `providers` e só funcionam enquanto o plugin carrega. Cada uma vale para todos os mobs do tipo: os criados a partir de então, e os já carregados a partir do próximo tick.

```calx
import calcite.{AbiError, Entity, EntitySnapshot, GOAL_PHASE_CAN_CONTINUE, GOAL_PHASE_CAN_USE, GOAL_PHASE_START, GOAL_SELECTOR_GOALS, GlobalCtx, RegionCtx, Vec3}
import calcite.attrs.{goal, plugin}
import calcite.kit.{Part}

@plugin(id: "homebound")
pub struct Homebound {
    edits: Edits
    go_home: GoHome
}

// Zombies don't break doors, and look around before they stroll.
pub struct Edits {}

impl Part for Edits {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.goal_remove(String("minecraft:zombie"), GOAL_SELECTOR_GOALS, String("BreakDoorGoal"), -1)
        try ctx.goal_move(String("minecraft:zombie"), GOAL_SELECTOR_GOALS, String("RandomLookAroundGoal"), 8, 6)
    }
}

// A zombie more than 32 blocks from the middle of the world walks back, unless a goal
// with a lower number, such as its attack at 2, holds its legs.
@goal("minecraft:zombie", priority: 4, flags: 1)
pub fn go_home(ctx: RegionCtx, phase: u32, me: EntitySnapshot) -> bool ! AbiError {
    let far = me.x * me.x + me.z * me.z > 1024.0
    if phase == GOAL_PHASE_CAN_USE or phase == GOAL_PHASE_CAN_CONTINUE {
        return far
    }
    if phase == GOAL_PHASE_START {
        try ctx.mob_navigate(Entity { raw: me.entity }, Vec3 { x: 0.5, y: me.y, z: 0.5 }, 1.0)
    }
    return false
}
```

As metas são nomeadas pelo nome de classe do vanilla sem o pacote, como `RandomStrollGoal`, nas metas do tipo (`GOAL_SELECTOR_GOALS`, 0) ou nas metas de alvo dele (`GOAL_SELECTOR_TARGETS`, 1), com a prioridade com que o tipo as adiciona, ou -1 para todas as prioridades.

- Um nome que nenhuma meta do vanilla tem retorna `not_found`, porque é um erro de digitação.
- Um nome que o tipo não adiciona, ou só adiciona em alguns estados, como `BreakDoorGoal`, que um zumbi só adiciona quando pode quebrar portas, é aceito. Ele vale onde quer que o tipo adicione a meta, inclusive mais tarde, quando uma arma ou a dificuldade muda e o mob adiciona a meta de novo.
- Uma mudança de uma meta que uma mudança anterior já cobre, deste plugin ou de outro, com a mesma prioridade ou com uma das duas em -1, retorna `conflict`, então o plugin que carregou primeiro fica com a meta. Duas mudanças de uma mesma meta nunca se combinam.
- Uma meta movida para uma prioridade que outra meta tem mantém o lugar dela na ordem em que o tipo adiciona suas metas, que é a ordem em que o seletor as consulta: de duas metas com a mesma prioridade, a que o tipo adiciona primeiro é consultada primeiro. Como no vanilla, uma meta só toma os controles de uma meta em execução quando o número de prioridade dela é menor, então metas de prioridade igual não substituem uma à outra.

Uma meta tirada continua na lista mas nunca começa, e não tira valores aleatórios, então as outras metas rodam como rodariam sem ela. Uma que está em execução quando a mudança vale para no próximo tick completo de metas do mob, pelo próprio `stop`.

`@goal(target, priority:, flags:, targets:, every_tick:)` vai em `fn(ctx: RegionCtx, phase: u32, me: EntitySnapshot) -> bool`, que também pode falhar com `AbiError`. Ele adiciona a meta depois das do tipo, com `priority`, 0 ou mais. `flags` são os controles que ela toma, somados: 1 movimento, 2 olhar, 4 pulo, 8 alvo. `targets: true` a adiciona às metas de alvo. `every_tick: true` a roda a cada tick, enquanto a maioria das metas do vanilla roda a cada dois ticks. As metas que vários plugins adicionam a um tipo vêm na ordem de carga.

O seletor da meta chama a função pela op 2 de `"mob_ai"`, `goal`, com o handle da meta como alvo. Não é preciso reivindicar `"mob_ai"`. `phase` é uma destas, e `me` é o mob como está na chamada:

| Fase | Valor | Consultada | Resposta |
| --- | --- | --- | --- |
| `GOAL_PHASE_CAN_USE` | 0 | A cada tick completo de metas, a cada dois ticks, enquanto ela não está em execução e cada um dos controles dela está livre ou com uma meta em execução de número maior. | Se ela começa. |
| `GOAL_PHASE_CAN_CONTINUE` | 1 | A cada tick completo de metas enquanto ela está em execução. | Se ela continua. |
| `GOAL_PHASE_START` | 2 | Quando ela começa. | Não é lida. |
| `GOAL_PHASE_STOP` | 3 | Quando ela para: ela disse que não, outra meta tomou os controles dela, ou os controles dela foram desativados, como quando o mob está montado. | Não é lida. |
| `GOAL_PHASE_TICK` | 4 | Enquanto ela está em execução, a cada dois ticks, ou a cada tick com `every_tick`. | Não é lida. |

As chamadas rodam na thread do servidor no meio do turno do mob, e o que podem fazer depende da fase:

- `can_use` e `can_continue` só leem, como `sense`. `block_get`, `blocks_read`, `world_top_y`, `entities_in_box`, `entity_snapshot` e `random_u64` funcionam. Funções que mudam algo retornam `wrong_phase`.
- `start`, `stop` e `tick` também podem conduzir o mob com `mob_navigate`, `mob_stop`, `mob_look_at`, `entity_set_velocity`, `mob_set_target` e `mob_attack`. Elas se aplicam quando a chamada retorna, só a última de cada tipo, como as ordens de um `act`. `entity_damage`, `entity_heal`, `entity_add_effect` e `entity_remove_effect` retornam `wrong_phase`.
- `mob_set_target` e `mob_attack` podem nomear qualquer mob dentro do alcance de seguimento do mob. Um mob que não seja o alvo dele, o mob que o feriu nem um dos mobs que o tipo dele caça é lido como estava antes de qualquer entidade se mover neste tick, como `entities_in_box` o mostra. `mob_set_target` com um mob fora do alcance o deixa sem alvo, e `mob_attack` com um assim não faz nada.
- Em todas as fases, os blocos são lidos como estão na chamada, com o que os turnos anteriores deste tick mudaram, enquanto `entities_in_box` e os handles de outros mobs veem os mobs como estavam antes de qualquer entidade se mover neste tick. `goal_remove`, `goal_move` e `goal_add` retornam `wrong_scope`, funções que mudam jogadores ou enviam payloads retornam `wrong_phase`, e `service_call` retorna `denied`.

Uma chamada que falha, fica sem tempo ou retorna um erro responde não em `can_use` e `can_continue`, e não faz nada nas outras fases. Um `stop` que o plugin dela não consegue responder larga o caminho do mob onde a meta tem o controle de movimento, e o alvo dele onde ela tem o controle de alvo. Um plugin desativado durante um tick não é mais consultado e responde não até o próximo tick. Então as mudanças dele são desfeitas: as metas tiradas voltam, as movidas voltam às suas prioridades, e as metas próprias dele são retiradas sem uma chamada a `stop`, e um mob em que uma estava em execução larga o caminho e o alvo como acima. Um tipo com reivindicações de `"mob_ai"` roda as metas dele, incluindo as de plugins, só onde a cadeia de reivindicações dele chega ao vanilla, como diz [Encapsulamentos](#wraps), então nunca sob uma substituição que não chama o vanilla.

Um tipo com uma meta de plugin só roda na thread do servidor, nunca em threads de trabalho, porque as metas dele chamam o plugin no meio do turno de cada mob. Uma meta de plugin custa tempo de tick: 200 zumbis com uma que responde na hora, ao lado de outros 400 mobs, somaram 3,7 ms por tick em uma região e 1,9 ms divididos em quatro. Tirar ou mover metas não tira um tipo das threads de trabalho.

## Custos de caminhos {#path-costs}

Um plugin pode mudar o que os caminhos dos mobs custam sem assumir a busca de caminhos. `path_malus_set` define o malus de um tipo de mob para um [tipo de caminho](../../../../../docs/plugins/api/types.md#pathtype), o `setPathfindingMalus` do vanilla, e `path_block_type_set` dá a um estado de bloco o tipo de caminho que a busca de caminhos dá a ele. Elas precisam da capacidade `providers` e só funcionam enquanto o plugin carrega.

```calx
import calcite.{AbiError, GlobalCtx, PATH_TYPE_DAMAGING, PATH_TYPE_WATER, REGISTRY_BLOCK, STATUS_BAD_ARGUMENT}
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "thorns")
pub struct Thorns {
    paths: Paths
}

// Zombies keep out of water, and every mob's paths keep a block away from thorns.
pub struct Paths {}

impl Part for Paths {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.path_malus_set(String("minecraft:zombie"), PATH_TYPE_WATER, -1.0f32)
        let thorns = try ctx.registry_register(REGISTRY_BLOCK, String("thorns"), try nbt(#"{template: "minecraft:dead_bush"}"#))
        let state = try ctx.block_states_register(thorns, try nbt(#"{}"#))
        try ctx.path_block_type_set(state, PATH_TYPE_DAMAGING)
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

Registrar o bloco também precisa da capacidade `registries`.

- Um malus vale para todos os mobs do tipo: os criados a partir de então, e os já carregados a partir do próximo tick. Ele prevalece sobre o malus próprio do tipo e sobre qualquer mudança que as metas ou a navegação do mob façam nele depois, como o malus de água de um lobo enquanto segue o dono. -1 mantém os caminhos fora dos blocos desse tipo de caminho, 0 não acrescenta nada, e um valor maior acrescenta isso a cada passo para um deles.
- O tipo de caminho de um estado de bloco vale para todos os mobs a partir do próximo tick. Os blocos abertos em volta tiram o tipo dele como no vanilla: ao lado de um estado `damaging` eles são `damaging_in_neighbor`, que custa 8 a menos que um malus mude isso. Um estado só pode receber um tipo que um bloco possa ter por si mesmo: `blocked`, `open`, `drop_down`, `powder_snow`, `fence`, `lava`, `water`, `rail`, `fire`, `damaging`, `door_open`, `door_wood_closed`, `door_iron_closed`, `leaves`, `sticky`, `avoid_in_air` ou `damage_cautious`.
- O ID de um estado do vanilla vem de `block_state_resolve`, como `minecraft:short_grass`, e os IDs dos estados dos blocos do próprio plugin, de `block_states_register`.
- Um segundo malus para o mesmo tipo e tipo de caminho, ou um segundo tipo de caminho para o mesmo estado, deste plugin ou de outro, retorna `conflict`, então o plugin que carregou primeiro fica com ele.
- Nenhuma busca de caminho chama o plugin, então os mobs continuam buscando em threads de trabalho, e uma gravação é reproduzida igual.
- Um mob mantém o caminho que já encontrou até buscar outro, então uma mudança, e também desfazê-la, só afeta os caminhos que os mobs encontram a partir daí.

Quando o plugin é desativado, ou recarregado para uma versão que não faz mais uma mudança, a mudança é desfeita no próximo tick: os mobs voltam aos malus do tipo deles, com o que as metas deles tiverem mudado, e os estados aos próprios tipos de caminho.

## Combate {#combat}

Um provedor de `"combat"` calcula os números de um golpe: o que a armadura, a Resistência, os encantamentos e a resistência de uma bruxa deixam do dano dele, o que ele faz contra o cooldown de dano da vítima, e como ele empurra a vítima. O alvo é o tipo da entidade atingida, como `minecraft:zombie` ou `minecraft:player`, ou `*` para todos os tipos. A reivindicação de um plugin em um tipo toma o lugar da própria reivindicação `*` dele para esse tipo.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{override, plugin}
import std.bytes.{f32_le, put_f32_le}

@plugin(id: "tough")
pub struct Tough {
    zombies: Zombies
}

// Zombies take half the damage vanilla leaves them.
@override("combat", target: "minecraft:zombie", replace: true, ops: 1)
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let vanilla = try Zombies.call_vanilla(ctx, op, input)
    var out = List<u8>()
    put_f32_le(mut out, f32_le(vanilla, 0) / 2.0f32)
    return out
}
```

Um golpe pede três ops:

- `invulnerability`, a op 2, quando o golpe encontra o cooldown de dano da vítima. Ela responde com um `CooldownOut`: o golpe é ignorado, conta pelo dano além do último golpe, ou conta inteiro e começa um novo cooldown.
- `damage`, a op 0, quando o golpe conta. Ela responde com o dano que sobra para a absorção e a vida, como um `f32` little-endian.
- `knockback`, a op 3, cada vez que o golpe empurra a vítima: o empurrão do próprio ferimento, o empurrão extra de um ataque, o de uma varredura, o de um projétil pela arma dele, e o empurrão que um jogador leva de um golpe que o escudo dele bloqueia em parte. Uma explosão também a pede, para cada entidade viva que ela empurra. O `KnockbackIn` da entrada diz qual empurrão é, com que força, quanto a vítima resiste a ele e a direção dele, com qualquer direção que o vanilla sorteia já sorteada. Ela responde com a nova velocidade da vítima, como um `Vec3`.

A operação 1, `attack_strength`, roda em ataques corpo a corpo de jogadores e criaturas antes do processamento de dano do alvo. Usa a cadeia do tipo do atacante, não a da vítima. `damage` substitui o dano base calculado; a contribuição separada dos encantamentos continua igual à do jogo original. Em jogadores, `sweep` e `critical` substituem as decisões de varredura e acerto crítico, e a varredura usa o dano base substituído. Criaturas não tomam essas decisões: os dois campos chegam zerados e são ignorados na resposta. A [referência de provedores](../../../../../docs/plugins/api/providers.md#combat) mostra os bytes de entrada e saída de cada op.

`sweep`, op 5, pode ignorar um alvo secundário ou alterar seu dano base antes dos encantamentos e do escalonamento, sem adicionar alvos nem contornar as regras de equipe ou PvP.

A operação 4, `shield`, usa a cadeia do jogador que bloqueia após as verificações de elegibilidade e antes do desgaste. Pode mudar o dano bloqueado e o tempo base de desativação. O servidor ainda aplica desgaste, reações, empurrões, recarga e sons.

Cada op roda a cadeia do tipo atingido: os encapsulamentos dele, no tipo e em `*`, primeiro a maior `priority` e depois o plugin que carregou primeiro; depois uma substituição, uma reivindicação no próprio tipo onde alguma cubra a op e, se não, uma reivindicação `*`, escolhida como diz [Quem vence](#who-wins); depois o vanilla. `[combat]` em `plugins/overrides.toml` fixa a substituição para um tipo ou para `*`, como `"minecraft:zombie" = "tough"`. A fixação de um tipo escolhe entre as reivindicações `*` onde nenhum plugin reivindica o próprio tipo, e uma fixação `*` não vale para um tipo que o plugin dela reivindica à parte. Uma camada passa a op adiante uma vez, com `call_next` ou com `call_vanilla` da parte dela mas não com os dois, e com a entrada inteira da op, mudada ou não. Uma segunda chamada recebe `wrong_phase`. A resposta do vanilla é calculada só a partir dessa entrada, então um encapsulamento pode mudar um golpe mudando o que passa adiante. `ops:` em `@override`, ou `provider_claim_ops`, limita uma reivindicação a algumas ops, `1 << op` para cada uma. Para as outras, a cadeia roda como se a reivindicação não existisse.

As ops rodam na thread do servidor no meio do golpe, e só leem: funções que mudam algo retornam `wrong_phase`, e `service_call` e `event_fire` retornam `denied`. O `EntitySnapshot` da vítima e o `DamageSource` da entrada são os do próprio golpe, ao vivo. As outras leituras de entidades não são ao vivo. `entity_snapshot`, `entities_in_box` e as leituras de jogadores veem o mundo da vítima como estava no início do tick, antes dos pacotes dele, ou, para um golpe em uma tarefa entre ticks, como a de um comando RCON, como estava no início dessa tarefa, ou, para um que mudanças de plugins entre ticks fora de uma tarefa causam, como estava quando essas mudanças são aplicadas. Um atacante que se moveu antes no tick é lido onde estava então, e um projétil não é encontrado. Um atacante que renasceu, mudou de dimensão ou entrou desde então aparece no `DamageSource` com o handle que tem agora, que `entity_snapshot` ainda não conhece, então ele dá `stale_handle`. Depois de uma recarga no tick, as entidades são lidas como estavam ao fim da recarga. As leituras de blocos são ao vivo no momento do golpe, como em [Metas de mobs](#mob-goals). `random_u64` tira valores de um fluxo próprio do plugin, separado dos aleatórios do vanilla, então uma gravação é reproduzida igual.

Quando uma chamada tem uma falha grave, fica sem tempo, retorna um erro ou responde fora do intervalo, esse golpe usa a resposta do vanilla, assim como a op quando o plugin da primeira camada dela foi desativado durante o tick. Quando uma camada posterior falha, a camada que passou a op a ela não recebe resposta, e sim um status: `service_failed` se ela teve uma falha grave, respondeu fora do intervalo ou passou do próprio tempo, `budget_exceeded` se acabou o tempo da camada que passou a op, `stale_handle` se o plugin dela foi desativado durante o tick, ou então o erro que ela retornou. Depois, a camada que passou a op responde ou falha por conta própria. Fora do intervalo é uma resposta de `damage` que não tem 4 bytes, ou é negativa, NaN ou infinita; ou uma resposta de `invulnerability` que não é um `CooldownOut`, tem um resultado desconhecido, é `full` com um cooldown fora de 0 a 1200 ticks, ou é `excess` para um dano não maior que `last_hurt`; ou uma resposta de `knockback` que não é um `Vec3`, ou tem uma parte NaN, infinita ou maior que 10 em qualquer sentido.

Um mob cujo tipo uma reivindicação cobre para `damage`, `invulnerability` ou `knockback` só roda na thread do servidor, nunca em uma thread de trabalho, porque os ferimentos dele chamam o plugin no meio do turno dele. Por isso uma reivindicação `*` que cobre essas ops mantém todos os mobs vivos na thread do servidor, exceto os dos tipos que o plugin dela reivindica à parte sem nenhuma dessas ops, e o servidor registra uma linha no carregamento para cada plugin que faz uma. Reivindique os tipos que você muda, ou limite uma reivindicação `*` com `ops:` a ops que não mantêm mobs ali. Uma reivindicação de `minecraft:player` não mantém nenhum mob ali.

Mover mobs para a thread do servidor pode ordenar os efeitos deles, como os IDs e as sementes do que eles derrubam, de outro jeito em relação aos mobs de outras regiões, então os pacotes podem diferir de uma execução sem plugin, mesmo quando cada camada passa cada op sem mudanças e cada golpe recebe a resposta do vanilla. Eles são os mesmos com uma ou várias threads de trabalho e em uma reprodução. As reivindicações de `mob_ai` movem mobs do mesmo jeito.

## Regras de blocos {#block-rules}

Um provedor de `"block_rules"` assume o que um bloco faz, do vanilla ou personalizado. O alvo é o ID do bloco, como `minecraft:redstone_lamp`, ou o de um bloco personalizado. `*` falha com `unsupported`, porque uma reivindicação em todos os blocos transformaria cada atualização de vizinhos em uma chamada a um plugin. Um plugin pode reivindicar um bloco personalizado que outro plugin adiciona, mesmo que esse plugin carregue depois. Um alvo que não nomeia nenhum bloco depois que todos os plugins carregaram não reivindica nada.

```calx
import calcite.{AbiError, BLOCK_RULE_ACTION_KEEP, BlockRuleAnswer, RegionCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "steady")
pub struct Steady {
    lamps: Lamps
}

// Redstone lamps stay as they are when a block beside them changes.
@override("block_rules", target: "minecraft:redstone_lamp", replace: true, ops: 1)
pub fn lamps(_ctx: RegionCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    return BlockRuleAnswer { action: BLOCK_RULE_ACTION_KEEP }.encode()
}
```

`neighbor_changed`, a op 0, roda onde o `neighborChanged` do vanilla rodaria: quando um bloco ao lado do bloco reivindicado muda, em qualquer tipo de atualização de vizinhos, e também em blocos como a pedra, que os caminhos rápidos do vanilla pulam. A entrada dela é um `BlockNeighborCall`, e ela responde com um `BlockRuleAnswer`:

- `vanilla`: o código do próprio bloco roda, como sem reivindicação. Em um bloco personalizado, é o código do modelo dele e depois o callback `neighbor` dele.
- `keep`: nada roda, e o bloco fica como está. O callback `neighbor` de um bloco personalizado também não roda.
- `set`: o bloco passa para o estado da resposta, como o `setBlock` faz com as flags 3, e nada mais roda, nem o callback.

`random_tick`, a op 1, recebe um `BlockTickCall` e devolve o mesmo `BlockRuleAnswer`. Só roda para estados que já recebem ticks aleatórios. Para um bloco personalizado, só `vanilla` roda o modelo e depois o callback `random_tick`. O fluido ainda recebe seu tick aleatório separado, com base no estado que recebeu o tick.

`redstone_power`, a op 2, lê o sinal fraco ou direto de um bloco reivindicado. A entrada é um `BlockPowerCall`: `face` aponta de quem lê até o bloco, e `direct` é 0 para sinal fraco ou 1 para direto. Retorne um `i32` em little-endian de 0 a 15. Uma resposta inválida usa o vanilla, que lê o sinal sem entrar na cadeia novamente. A reivindicação não muda se o bloco é fonte ou condutor e não roda durante a geração do mundo. Para reivindicar apenas essa op, passe `ops: 4` ou chame `provider_claim_ops` com a máscara 4 durante o carregamento.

A [referência de provedores](../../../../../docs/plugins/api/providers.md#block_rules) mostra os bytes de entrada e saída de cada op.

Cada op roda a cadeia do bloco: os encapsulamentos dele, primeiro a maior `priority` e depois o plugin que carregou primeiro; depois uma substituição, escolhida como diz [Quem vence](#who-wins); depois o vanilla. `[block_rules]` em `plugins/overrides.toml` fixa a substituição para um bloco, como `"minecraft:redstone_lamp" = "steady"`. Uma camada pode chamar `call_next` e `call_vanilla` da parte dela no máximo uma vez cada. Para vizinhos, a resposta do vanilla é `vanilla`, e o código do vanilla roda quando a cadeia retorna, então uma cadeia que passa todas as ops adiante não muda nada. Um tick roda as reivindicações dos plugins ativados quando ele começa.

As ops rodam na thread do servidor no meio da atualização, e só leem: funções que mudam algo retornam `wrong_phase`, e `service_call` e `event_fire` retornam `denied`. As leituras de blocos são ao vivo, como o mundo está na atualização. `random_u64` tira valores de um fluxo próprio do plugin, separado dos aleatórios do vanilla, então uma gravação é reproduzida igual.

Quando uma chamada tem uma falha grave, fica sem tempo, retorna um erro ou responde fora do intervalo, essa atualização usa a resposta do vanilla. Fora do intervalo é uma resposta que não é um `BlockRuleAnswer`, tem uma ação desconhecida, ou é `set` com um estado que o servidor não tem.

## Regras de fluidos {#fluid-rules}

Reivindique `minecraft:water` ou `minecraft:lava`, incluindo a água em blocos alagados. A máscara `1` seleciona `scheduled_tick`, `2` seleciona `spread` e `3` seleciona ambos para envolver ou substituir. As chamadas podem ler o mundo atual, mas não alterá-lo.

`scheduled_tick` só é executado se o fluido atual corresponder ao tick agendado. A resposta pode delegar ao vanilla, manter a célula intacta nesse tick ou alterar a perda por bloco, a distância da busca por desníveis, o atraso base e a formação de fontes. `spread` roda antes de cada colocação escolhida. O veto pula a colocação sem buscar outro destino.

Delegar ao vanilla retorna um marcador sem alterar o mundo. O servidor aplica a resposta final uma vez e usa o vanilla se a resposta falhar ou for inválida. Pós-processamento de chunks, colunas de bolhas, ticks aleatórios de lava e correntes de entidades não chamam este provedor.

## Busca de caminhos {#pathfinding}

Reivindique `pathfinding` para um tipo de criatura no modo de substituição ou de encapsulamento. Use `provider_claim_ops` para escolher `find_path`, `node_cost` ou ambos. `find_path` recebe um ou mais objetivos como registros `BlockPos` consecutivos sem contador; o layout de um único objetivo não muda. O caminho de substituição usa o objetivo mais próximo do seu último ponto pela distância de Manhattan; em caso de empate, usa o primeiro. `node_cost` continua limitado a buscas de um único objetivo.

`find_path` retorna pontos `BlockPos` em ordem ou uma resposta vazia se não houver caminho. Para delegar à próxima reivindicação, passe a entrada original para `provider_call_next`. `provider_call_vanilla`, ou `provider_call_next` após a última reivindicação, retorna um único byte zero como marcador do vanilla, não um caminho. O plugin pode repassar ou substituir o marcador, mas não pode inspecionar nem modificar o caminho vanilla. Quando a cadeia retorna, o servidor executa uma única busca vanilla sem custos personalizados se a resposta final for o marcador, se a chamada falhar ou se a resposta for inválida. Uma substituição válida não executa a busca. `node_cost` só atua em buscas que `find_path` não intercepta. Ele substitui a penalidade vanilla do candidato; um valor negativo bloqueia o nó.

## Provedores {#providers}

Cada provedor indica o recurso de que precisa. Um plugin pode verificar um recurso com `has_feature` antes de depender dele.

| Provedor | Recurso | Ops | O que cobre |
| --- | --- | --- | --- |
| `"worldgen"` | `worldgen` | 0 `stage`, 1 `spawn_position`, 2 `locate_structure`, 3 `init`, 4 `shutdown`, 5 `locate_biome`, 6 `base_height` | A geração de chunks de uma dimensão, inteira ou por estágio. Veja [Geração de mundo](worldgen.md). |
| `"chunk_storage"` | `dynamic_worlds` | 0 `load`, 1 `save`, 2 `flush` | As ops antigas de armazenamento de chunks inteiros, que não podem ser reivindicadas. Em vez disso, um plugin oferece o armazenamento de um mundo com `storage_claim`. Os arquivos do armazenamento aceitam `storage_file_read_at`, `storage_file_write_at` e `storage_file_size`. `storage_current_handle` retorna o identificador do armazenamento em qualquer chamada de armazenamento. Veja [armazenamento de chunks](../../../../../docs/plugins/STORAGE.md). |
| `"mob_ai"` | `providers` | 0 `sense`, 1 `act`, 2 `goal` | A IA de um tipo de mob, em uma fase somente leitura e uma fase de alteração, e as metas que os plugins adicionam. |
| `"pathfinding"` | `providers` | 0 `find_path`, 1 `node_cost` | Buscas de caminho e custos de nós para mobs. |
| `"spawning"` | `providers` | 0 `natural`, 1 `special`, 2 `spawner_block`, 3 `trial_spawner`, 4 `caps`, 5 `raid_wave`, 6 `spawner_minecart` | Spawners naturais e especiais. |
| `"combat"` | `providers` | 0 `damage`, 1 `attack_strength`, 2 `invulnerability`, 3 `knockback`, 4 `shield`, 5 `sweep` | Dano, armadura, encantamentos, knockback, ataques de varredura, escudos e o cooldown de dano. Veja [Combate](#combat). |
| `"physics"` | `providers` | 0 `move` | Deslocamento antes da colisão das criaturas controladas pelo servidor e reivindicadas pelo provedor. |
| `"block_rules"` | `providers` | 0 `neighbor_changed`, 1 `random_tick`, 2 `redstone_power` | O comportamento dos blocos, personalizados e do vanilla. Veja [Regras de blocos](#block-rules). |
| `"fluid_rules"` | `providers` | 0 `scheduled_tick`, 1 `spread` | Propagação agendada de água e lava. Veja [Regras de fluidos](#fluid-rules). |
| `"loot"` | `providers` | 0 `roll` | Sorteios de tabelas de saque. Veja [Saque](#loot). |
| `"recipes"` | `providers` | 0 `match` | Correspondência e resultados de receitas. Veja [Receitas](#recipes). |
| `"trades"` | `providers` | 0 `offers` | Ofertas de aldeões e do vendedor ambulante. |
| `"auth"` | `providers`, `auth` | 0 `login` | [Logins diretos no modo offline e identidades locais confiáveis](#authentication). |
| `"permissions"` | `providers` | 0 `check` | Verificações de permissão. |
| `"view"` | `providers` | 0 `chunk`, 1 `entity` | O que é enviado a cada jogador, para blocos e disfarces por jogador. |
| `"feature"` | `feature_types` | 0 `place` | Um tipo de característica do plugin, para as características dos data packs. Veja [Tipos de característica](worldgen.md#feature-types). |

A [referência de provedores](../../../../../docs/plugins/api/providers.md) mostra os bytes de entrada e saída de cada op.

Roteados hoje: `"auth"`, `"block_rules"`, `"combat"`, `"feature"`, `"fluid_rules"`, `"loot"`, `"mob_ai"`, `"pathfinding"`, `"permissions"`, `"physics"`, `"recipes"`, `"spawning"`, `"trades"`, `"worldgen"`. Reivindicar qualquer outro provedor falha com `unsupported`, então um plugin com um `@override` para ele não carrega. Todas as ops desses provedores são chamadas. Uma reivindicação de `"worldgen"` feita sem `stages:` cobre só o estágio `terrain`.

Reivindique uma categoria como `minecraft:monster` para `natural`, ou `minecraft:phantom`, `minecraft:patrol`, `minecraft:cat`, `minecraft:zombie_siege` ou `minecraft:wandering_trader` para `special`. Ambas as operações retornam uma lista NBT binária (vazia para suprimir) ou o byte `0` para vanilla. Use `provider_claim_ops` para ativar `caps` e alterar os limites globais, regionais ou locais de uma categoria. Reivindique `minecraft:spawner` ou `minecraft:trial_spawner` para delegar, pular ou substituir SpawnData em um ciclo ou tentativa. A geração inicial de criaturas de chunks fica de fora.

Reivindique `minecraft:spawner_minecart` separadamente para `spawner_minecart` (operação 6, API 1.126). O servidor consulta uma vez antes das tentativas de `SpawnCount` de cada ciclo. Use `cart` para distinguir os carrinhos durante a chamada, mesmo que ocupem o mesmo bloco. O identificador não dá acesso à entidade. Não o armazene. `world` indica a dimensão e `pos` o bloco onde está o carrinho. Retorne o byte `0` para usar `spawn_data`, o byte `1` para pular todas as tentativas sem reiniciar a espera ou um composto SpawnData substituto apenas para este ciclo. Se a resposta for inválida, o tipo for desconhecido ou a entidade for um jogador, o servidor usará os dados originais.

Reivindique `minecraft:raid` para `raid_wave`. A chamada ocorre uma vez após a escolha do bloco e antes do sorteio da composição. Delegar retorna o marcador do vanilla, não as criaturas. Pular conta uma onda e mantém a contagem regressiva. O servidor valida a lista inteira pelos máximos por tipo, dificuldade, onda e bônus, incluindo os cavaleiros que adiciona e monta. As posições ficam dentro do bloco na altura do vanilla. O servidor mantém o estado, a barra, o presságio, os capitães e o controle dos invasores e ondas.

Em uma patrulha de reposição, o primeiro saqueador aceito lidera a patrulha e o servidor aplica aos saqueadores a configuração original da patrulha. Para cada vendedor ambulante aceito em uma reposição de vendedor, o servidor define sua casa, procura lugares para suas duas lhamas amarradas e redefine a chance de geração do vendedor.

`"physics"` chama `move` antes da colisão no deslocamento próprio de uma criatura controlada pelo servidor cujo tipo foi reivindicado. Reivindique um tipo específico de criatura do vanilla. As camadas são executadas por prioridade e ordem de carregamento, seguidas pela substituição escolhida. A chamada somente para leitura recebe o estado atual da criatura e o deslocamento pretendido. Retorne um vetor finito de até 10 blocos por eixo ou delegue sem alterar o movimento original. Respostas inválidas usam o comportamento vanilla. Colisões, dano de queda, efeitos de blocos e movimento de jogadores, veículos e projéteis não mudam.

## Saque {#loot}

O provedor 8, operação 0 (`roll`), roda depois que o servidor sorteia uma tabela de saque reivindicada por um plugin. Reivindique uma tabela pelo ID completo, como `minecraft:gameplay/piglin_bartering` ou `minecraft:entities/blaze`. As camadas rodam em ordem decrescente de prioridade e, em caso de empate, na ordem de carregamento, antes da substituição escolhida.

O servidor sorteia a tabela antes de perguntar, então uma reivindicação nunca muda os sorteios da vanilla. Delegue uma vez com a entrada original. `provider_call_next` passa para a próxima camada ou para a vanilla, e `provider_call_vanilla` retorna as pilhas já sorteadas.

Com `import calcite.loot_roll.{LootRoll}`, use `try LootRoll.read(op, input)` em um manipulador `@override` ou `try LootRoll.from_input(input)` para o buffer completo de `invocation_input`. O registro do sorteio pode omitir a ferramenta salva em `tool` e as entidades envolvidas. Por exemplo, `attacking_player` pode estar ausente e seu perfil `player` também é opcional. Campos desconhecidos são ignorados. Uma operação incorreta, campos malformados ou bytes extras no fim resultam em `bad_layout`. Ao delegar, encaminhe os bytes originais sem alterações.

A entrada é o ID `u32` em little-endian e, em seguida, um composto NBT sem nome. Os campos que o sorteio não tem são omitidos.

| Campo | Tipo | O que é |
| --- | --- | --- |
| `table` | texto | O ID da tabela. |
| `seed` | long | A semente do próprio sorteio, ou 0 se ele usa a sequência aleatória da tabela ou o gerador aleatório do mundo. |
| `world` | long | O identificador do mundo. |
| `luck` | float | A sorte usada no sorteio. |
| `origin` | lista de três doubles | Onde o sorteio acontece. |
| `tool` | composto | A ferramenta, como pilha de itens salva. |
| `state` | int | O ID do estado do bloco, como o `block_get` retorna. |
| `damage_type` | texto | O que matou a entidade, como `minecraft:player_attack`. |
| `this`, `attacker`, `direct_attacker`, `attacking_player`, `interacting_entity`, `target_entity` | composto | As entidades, com os nomes que a vanilla dá a elas. |

Cada entidade tem um texto `type` e, quando conhecidos, `pos` (três doubles) e `entity`, seu identificador como long. Um jogador também tem `player`, seu identificador como long, e os textos `uuid` e `name`. Na morte de um mob, `this` é o mob e `attacking_player` é o jogador que recebe o crédito.

Retorne uma lista NBT sem nome de pilhas de itens salvas (`id`, `count`, `components`). Uma lista vazia não solta nada. O servidor usa as pilhas da vanilla se a chamada falhar, se alguma pilha não puder ser lida ou passar do máximo do item, ou se a lista tiver mais de 1024 pilhas. As chamadas não podem mudar o mundo, e a entrada é tudo o que elas podem ler sobre o sorteio. Use os identificadores para reconhecer entidades e jogadores dos eventos, ou guarde-os para uma chamada posterior. `random_u64` usa uma sequência própria do plugin.

O servidor pergunta sobre mortes de mobs, jogadores e suportes de armaduras, escambo com piglins, pesca, tosquia, uso do pincel, colheita de frutas silvestres, entalhe de abóboras, aragem, presentes e itens deixados por mobs, equipamento de mobs, geradores de desafio, cofres, recompensas de progressos e `/loot` com uma tabela nomeada.

Ele não pergunta sobre estes sorteios:

- O que os blocos soltam, incluindo `/loot mine`. Mude isso com `drops` no evento `block_break`.
- Baús, outros recipientes e veículos com baú.
- O que um ejetor obtém ao usar um item em um bloco, como tosquiar uma colmeia.
- Uma tabela dentro de outra. Reivindique a de fora.
- Uma tabela escrita diretamente no local e o item que um cofre mostra.
- O que uma [instância live](live-instance.md) sorteia ou mata nas próprias chamadas.

Para adicionar grupos a uma tabela, inclusive estas, use [`loot_table_add`](registries.md#loot-tables).

Reivindicar uma tabela da vanilla em `blocks/`, `chests/`, `barrels/`, `dispensers/` ou `pots/` falha com `unsupported`, exceto as recompensas de cofre `minecraft:chests/trial_chambers/reward` e `minecraft:chests/trial_chambers/reward_ominous`. O servidor não tem como saber onde um pacote de dados sorteia as próprias tabelas, então uma reivindicação sobre uma delas carrega mesmo que o servidor nunca pergunte sobre ela.

## Receitas {#recipes}

O provedor 9, operação 0 (`match`), roda quando o servidor procura a receita que corresponde a alguns itens. Reivindique um tipo de receita: `minecraft:crafting`, `minecraft:smithing`, `minecraft:smelting`, `minecraft:blasting`, `minecraft:smoking` ou `minecraft:campfire_cooking`. Qualquer outro tipo falha com `unsupported`. As camadas rodam em ordem decrescente de prioridade e, em caso de empate, na ordem de carregamento, antes da substituição escolhida.

O servidor procura a receita da vanilla antes de perguntar. Delegue uma vez com a entrada original. `provider_call_next` passa para a próxima camada ou para a vanilla, e `provider_call_vanilla` retorna a receita já encontrada.

A entrada é o ID `u32` em little-endian e, em seguida, um composto NBT sem nome.

| Campo | Tipo | O que é |
| --- | --- | --- |
| `type` | texto | O tipo de receita. |
| `world` | texto | O ID do mundo em que acontece, como `minecraft:the_nether`. |
| `inputs` | lista de compostos | Uma pilha de itens salva para cada espaço, sempre com quantidade 1, ou um composto vazio para um espaço vazio. Na ferraria são o molde, a base e a adição. No cozimento há um só item. |
| `width`, `height` | int | Só na fabricação: o tamanho da grade, sem as linhas e colunas vazias das bordas. |
| `crafter` | byte | Só na fabricação: 1 se um fabricador pergunta. |

Não retorne nenhum byte se nenhuma receita corresponder. Caso contrário, retorne um composto NBT sem nome.

| Campo | Tipo | O que é |
| --- | --- | --- |
| `recipe` | texto | O ID de uma receita que existe e é deste tipo. |
| `result` | composto | Opcional. A pilha de itens que ela faz, com qualquer componente. Sem ele, o que a própria receita faz com esses itens. |
| `remaining` | lista de compostos | Opcional, só na fabricação: o que sobra em cada espaço, na ordem de `inputs`, ou um composto vazio para nada. Sem ele, cada item deixa o que deixa na vanilla. |

Responda só com base na entrada. O servidor guarda uma resposta por mundo até as receitas ou as reivindicações mudarem, e não diz quem fabrica. Uma fornalha ou uma fogueira pergunta de novo depois de 20 ticks.

Uma receita adicionada com `recipe_add` que tem `calcite:by_claim` verdadeiro só corresponde onde uma reivindicação a nomeia.

Se uma chamada trava, passa do tempo, retorna um erro ou dá uma resposta que não pode ser lida, o log avisa e vale a receita da vanilla. Uma receita com `calcite:by_claim` não corresponde nesse caso. A próxima mudança nos itens pergunta de novo.

`recipe_match` e as tabelas de saque que fundem um item não perguntam.

## Comércio {#trades}

O provedor 10, operação 0 (`offers`), só é chamado ao gerar novas ofertas. Reivindique `minecraft:villager` ou `minecraft:wandering_trader`. As camadas rodam em ordem decrescente de prioridade e, em caso de empate, na ordem de carregamento, antes da substituição escolhida. Delegue uma vez com a entrada original: `provider_call_next` chama a próxima camada ou retorna as ofertas vanilla; `provider_call_vanilla` retorna o mesmo lote sem sortear de novo.

O ID `u32` em little-endian precede um composto NBT sem nome com `trader` e `profession` como texto e `level` como inteiro. O vendedor ambulante usa `minecraft:none` e nível 1. Retorne uma lista NBT sem nome de ofertas salvas (`buy`, `sell`, `buyB` opcional e os campos de preço, estoque e XP). A lista vazia suprime o lote; uma falha ou uma lista inválida mantém as ofertas vanilla. O servidor continua responsável por reposição, preços, pagamentos e XP.

Em um `@override`, passe `op` e `input` para `TradeDraw.read`. Para uma chamada direta, use `TradeDraw.from_input` com o identificador da operação incluído. Esta função recebe a resposta de `call_next` e acrescenta um livro às ofertas de um bibliotecário de nível 2.

```calx
import calcite.{AbiError}
import calcite.trade_offers.{TradeDraw, TradeItem, TradeOffer, read_offers, write_offers}

fn add_book(op: u32, input: List<u8>, delegated: List<u8>) -> List<u8> ! AbiError {
    let draw = try TradeDraw.read(op, input)
    if draw.profession != "minecraft:librarian" or draw.level != 2 { return delegated.copy() }
    var offers = try read_offers(delegated)
    var book = TradeOffer.new(TradeItem.new("minecraft:emerald"), TradeItem.new("minecraft:book"))
    book.buy_b = some(TradeItem.new("minecraft:leather", 2))
    book.xp = 3
    offers.push(book)
    return try write_offers(offers)
}
```

`read_offers` devolve cópias independentes na ordem do sorteio. Cada `TradeItem` aceita de 1 a 99 unidades. Os componentes indicados para o pagamento precisam coincidir exatamente. Somente o resultado permite remover um componente com uma tag composta vazia em uma chave que começa com `!`. `write_offers` verifica os valores numéricos salvos e limita a 1 MiB tanto o tamanho codificado quanto o uso de memória contabilizado. O servidor valida os nomes dos itens e componentes e calcula o preço para o cliente.

Nesta oferta, o cliente paga quatro esmeraldas por uma bússola com nome personalizado e brilho de encantamento.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{ItemEdit, new_item}
import calcite.trade_offers.{TradeCosts, TradeItem, TradeOffer}

pub fn custom_trade(ctx: RegionCtx) -> TradeOffer ! AbiError {
    var compass: ItemEdit = try new_item("minecraft:compass")
    try compass.named("North Star")
    try compass.glint(true)
    let emeralds = try new_item("minecraft:emerald", 4)
    var costs = TradeCosts.new()
    try costs.add(try TradeItem.cost(ctx, emeralds))
    return try costs.offer(try TradeItem.result(ctx, compass))
}
```

O custo exige o valor de cada componente que você definiu explicitamente, mesmo que seja o valor padrão do item. Use `reset` para excluir esse componente do preço. Use `item.edit(ctx)` para converter o custo ou o resultado de volta em um `ItemEdit`. Isso falha se a quantidade de um custo passar do limite da pilha. Custos não aceitam remoções de componentes. Depois de `remove_data`, chame também `reset("custom_data")`. As conversões rejeitam `calcite:inactive_enchantments` na raiz e campos extras nos dados salvos.

`TradeCosts.new()` começa com uma lista vazia. Para partir dos custos de uma oferta, use `offer.costs()`. `add` acrescenta um custo ao fim da lista e `replace` substitui a lista. `items()` devolve uma cópia na mesma ordem. `remove(0)` retira o primeiro e o devolve. `costs.offer(sell)` e `offer.with_costs(costs)` precisam de um ou dois custos.

`offer.adjust_item(ctx, item)` copia uma pilha válida e muda apenas a quantidade, de acordo com as condições salvas da oferta e o limite da própria pilha. O estoque e os dados do cliente permanecem iguais. Ele chama `trade_price`, disponível desde a API 1.140.

Use `offer.adjusted_buy(ctx)` para o primeiro custo com o ajuste salvo ou `offer.villager_buy(ctx, 10, some(0))` para um cliente com reputação 10 e Herói da vila I. Omita o último argumento se não houver efeito. Ambos retornam uma cópia com a demanda e o limite da pilha aplicados. Nenhum deles muda o segundo custo, verifica o estoque ou abre um menu. Ambos chamam `trade_price` com uma única oferta.

Com `offer.keep_special_price = true`, o valor de `special_price` se mantém nas trocas de cliente e reposições. A reputação e o efeito Herói da vila deixam de dar descontos ou acréscimos. A demanda ainda pode mudar o preço. Use um multiplicador zero para ignorá-la também.

Antes de usar `keep_special_price` ou `trade_price`, verifique se `ctx.abi_version()` retorna pelo menos `0x1008c` (API `1.140`). Servidores mais antigos aceitam um valor de `api_version` com a mesma versão principal. Eles descartam a marca já no sorteio da oferta, então o próximo cliente pode alterar o preço especial sem aviso. O Minecraft vanilla também ignora essa marca.

Para consultar um preço em uma região, passe o valor `i64` de `weighted()` diretamente para `villager_buy`. Este exemplo pressupõe que o cliente não tenha o efeito Herói da vila. Se faltarem as fofocas ou o registro do cliente, a reputação será zero. Os erros de leitura são propagados.

```calx
import calcite.{AbiError, Entity, RegionCtx, STATUS_UNSUPPORTED, Uuid}
import calcite.gossip.{VillagerGossip}
import calcite.trade_offers.{TradeItem, TradeOffer}

pub fn customer_quote(ctx: RegionCtx, villager: Entity, customer: Uuid, offer: TradeOffer) -> TradeItem ! AbiError {
    if (try ctx.abi_version()) < 0x1008c { fail AbiError { code: STATUS_UNSUPPORTED } }
    var reputation: i64 = 0
    if let saved = try VillagerGossip.read(ctx, villager) {
        if let points = saved.by_target.get(customer) { reputation = points.weighted() }
    }
    return try offer.villager_buy(ctx, reputation)
}
```

Referência (em inglês): [provider](../../../../../docs/plugins/api/provider.md), [providers](../../../../../docs/plugins/api/providers.md).
