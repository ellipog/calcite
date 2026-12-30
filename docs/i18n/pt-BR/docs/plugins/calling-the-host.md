---
title: Chamadas ao host
description: As chamadas que todo plugin usa: log, entrada e saída da chamada, tempo de jogo, aleatoriedade, IDs com namespace e texto.
---

# Chamadas ao host

Cada contexto tem só as chamadas que seu escopo aceita. As tabelas dizem quais escopos não têm uma chamada e onde ela falha em um escopo que a tem. Cada uma é um método do contexto, com o mesmo nome da função: `ctx.server_tick()`, `ctx.id_resolve(...)`.

## Exemplo {#example}

Uma vez por minuto, a instância global registra no log o tempo de jogo e o número de jogadores online e, em seguida, sorteia um deles usando o fluxo aleatório do próprio plugin.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, Player, REGISTRY_ITEM}
import calcite.attrs.{every, plugin}

@plugin(id: "census", name: "Census", version: "0.1.0")
pub struct Census {
    count: Count
}

@every(ticks: 1200)
pub fn count(ctx: GlobalCtx) ! AbiError {
    let players = try ctx.server_players()
    let tick = try ctx.server_tick()
    try ctx.log(LOG_LEVEL_INFO, "{players.len()} online at tick {tick}")
    if players.is_empty() {
        return
    }
    let pick = try ctx.random_u64()
    let lucky = players[usize.wrap(pick % u64(players.len()))].player
    let name = try ctx.player_name(Player { raw: lucky })
    let prize = try ctx.id_resolve(REGISTRY_ITEM, String("minecraft:cake"))
    let item = try ctx.id_name(prize)
    try ctx.log(LOG_LEVEL_INFO, "{name} wins {item}")
}
```

`random_u64` lê um fluxo que o host inicializa de forma determinística, então `--replay` sorteia o mesmo jogador. Use-o, e não a aleatoriedade do sistema, para tudo o que altera o jogo.

## Núcleo {#core}

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `abi_version` | A versão da ABI do host, `major << 16 \| minor`. | |
| `has_feature` | Se o host oferece um recurso, como `FEATURE_ASYNC_IO`. | |
| `has_capability` | Se o plugin recebeu uma capacidade, como `CAP_FILES`. | |
| `plugin_limits` | Quanta memória o plugin pode ter e quanto da pilha uma chamada pode usar, ambos em bytes. A pilha é 0 para um plugin nativo. | |
| `late_mark` | Faz o servidor marcar um número na memória do plugin quando uma chamada esgota o tempo dela, para que o próprio plugin possa encerrá-la. Para plugins WebAssembly feitos para o Paper com `hold_tick`. | `unsupported` para qualquer outro plugin. |
| `last_error` | Por que a última chamada que falhou neste handler falhou, por extenso, ou uma string vazia. | |
| `log` | Escreve uma linha no log do servidor com o ID do plugin, em um nível `LOG_LEVEL_*`. | `budget_exceeded` acima de 128 linhas ou 64 KiB em um handler. |
| `console_send` | Escreve uma mensagem no console como ela é, com as cores e sem o ID do plugin. O arquivo de log tem o texto. Para responder a um comando, use `command_reply`. | Como `log`, e `bad_argument` se não for um componente de texto. |
| `plugin_id` | O ID do plugin em `plugin.toml`. | |
| `invocation_input` | Os bytes que o host passou para esta chamada. Os atributos fazem a leitura por você. | |
| `invocation_output` | Define o resultado desta chamada, como a resposta de uma operação de provedor. Os atributos o definem por você. | |
| `scratch_read` | Parte do único buffer temporário do plugin, a tabela de destinos que o SDK publica ao carregar. É somente leitura e fica guardado até o plugin ser descarregado. O SDK o lê. | `bad_handle` para qualquer outro buffer. |
| `scratch_free` | Libera um buffer temporário antes do fim do handler. | |
| `take_result` | Um resultado maior que o buffer passado para a chamada. O SDK a chama e aumenta o buffer. | `not_found` quando não há nada guardado. |

## Tempo e aleatoriedade {#time-and-randomness}

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `server_tick` | Ticks desde a criação do mundo, o tempo de jogo do vanilla. | `unsupported` nas threads de trabalho de worldgen. |
| `server_now_millis` | Milissegundos desde a época Unix, lidos uma vez no início do tick e gravados, para que todas as chamadas no tick vejam o mesmo horário. Não disponível em worldgen. | |
| `server_time_zone` | O nome do fuso horário da máquina do servidor no banco de dados tz, como `Europe/Oslo`. `UTC` quando a máquina não informa. | |
| `server_players` | Um `PlayerInfo` para cada jogador online no início do tick, em uma ordem fixa. Não disponível em worldgen. | `wrong_phase` onde o host não tem diretório de jogadores, como durante o carregamento. |
| `server_broadcast` | Coloca na fila uma mensagem do sistema para todos os jogadores online ou apenas para os que têm uma permissão. Por padrão, o console recebe uma cópia. Disponível nos escopos region, global e server. | `bad_argument` se os bytes não forem um componente de texto, a mensagem tiver mais de 1 MiB ou a permissão não for um nó válido. `budget_exceeded` quando a chamada esgota os bytes de efeito. `denied` durante `plugin_broadcast`, inclusive nos serviços chamados pelos manipuladores do evento. |
| `server_protocol` | A versão de protocolo que o servidor usa. | |
| `server_game_version` | A versão do Minecraft, como `26.4.1`. | |
| `server_build` | Lê o canal de lançamento, as versões e os dados de compilação disponíveis. | |
| `server_plugins` | Os plugins ativos na ordem de carregamento, um par `id version` por linha, sem metadados de compilação. Fora da geração do mundo. Exige `messaging`. | `budget_exceeded` acima de 1 MiB. |
| `server_data_version` | O número que o jogo dá ao formato dos dados salvos, que aumenta a cada versão: 5141 para 26.4.1. | |
| `server_data_packs` | Os pacotes de dados que o servidor encontrou e quais deles estão ativados, como NBT. Com `refresh`, procura de novo antes, o que só é possível no escopo do servidor. | `wrong_scope` com `refresh` em outro escopo, `wrong_phase` enquanto o servidor não está pronto para isso. |
| `plugin_description` | Lê a versão declarada da API, o nome de exibição e as dependências com `messaging`. | Um ID inválido gera `bad_argument`. Um plugin ausente ou desativado gera `not_found`. |
| `random_u64` | 64 bits do fluxo do próprio plugin nesta região, na instância global ou neste estágio de chunk. Não disponível no escopo net. | |
| `random_bytes` | `len` bytes do mesmo fluxo. Não disponível no escopo net. | `bad_argument` acima de 65.536 bytes. |

`PluginList` em `calcite.plugins` lê uma cópia do estado atual. `entries` mantém a ordem, `enabled` verifica um ID exato e `version` retorna `none` para um plugin ausente. Em `on_load`, o próprio ID obtido com `plugin_id` ainda não tem versão ou aponta para a anterior durante uma recarga. Se a troca falhar, a versão anterior continua ativa. Leia de novo após `plugin_enabled` ou `plugin_disabled`.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.plugins.{PluginList}

pub fn enabled_version(ctx: GlobalCtx, id: String) -> String? ! AbiError {
    let active = try PluginList.decode(try ctx.server_plugins())
    return active.version(id)
}
```

`[soft-dependencies]` define a ordem de carregamento dos plugins compatíveis presentes. Um plugin na lista pode não oferecer um serviço. Consulte as versões com `plugin_services`. Ao usar um serviço, obtenha o handle com `service_lookup`.

`PluginDescription.lookup` retorna um retrato do estado atual. `reloadable` é a opção do manifesto. Uma dependência pode estar ausente, ter uma versão incompatível ou corresponder. Uma correspondência não fornece um identificador de serviço. Consulte a descrição de novo após uma alteração. Em `on_load`, um plugin ainda vê sua descrição antiga, ou nenhuma no primeiro carregamento. Versões futuras podem adicionar estados de dependência, que chegam como `DependencyState.Other`.

`ServerBuild.read` dispensa permissões. `commit_time` e `base_time` indicam as datas do commit da compilação e do último commit de main incluído. `pins_match` confere a versão principal da API declarada e a versão do Minecraft, se especificada. Verifique as permissões e o suporte a cada chamada em separado. `channel` é `release`, `nightly`, `maintenance`, `custom` ou `dev`, e versões futuras podem adicionar mais. Um servidor compilado a partir do código-fonte é `dev` e não tem tag, commit nem datas.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.plugins.{DependencyState, PluginDescription, ServerBuild}

pub fn accepts_shop(ctx: GlobalCtx, id: String) -> bool ! AbiError {
    let plugin = try PluginDescription.lookup(ctx, id)
    let server = try ServerBuild.read(ctx)
    if not plugin.pins_match(server) { return false }
    let shop = plugin.dependency("shop") else return false
    return shop.soft and shop.state == DependencyState.Matched
}
```

A descrição aceita até 128 dependências e 512 comparações de versão. O texto verificado e o resultado têm um limite de 64 KiB cada. Exceder um limite gera `budget_exceeded` e mantém `server_plugins` disponível.

## IDs e texto {#ids-and-text}

Os registros são nomeados por constantes `REGISTRY_*`, ou pelo próprio nome, como `minecraft:enchantment`, nas chamadas que alcançam qualquer registro do servidor. Um handle de `id_resolve` continua válido enquanto o servidor estiver rodando. Resolva os nomes no carregamento e guarde os handles.

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `id_resolve` | Um handle para um ID com namespace, como `minecraft:stone`, em um registro. | `not_found` |
| `id_name` | O ID com namespace de um handle. | `bad_handle` |
| `id_in_tag` | Se uma entrada está em uma tag, conforme os data packs a definem no momento. Um [callback de `"feature"`](worldgen.md#feature-types) consulta apenas blocos no instantâneo do registro do local de colocação. Uma tag ausente retorna `0`. | `bad_handle` para uma entrada inválida e `wrong_phase` durante o carregamento. No callback, `unsupported` para entradas que não sejam blocos. Fora dele, `unsupported` para `loot_table` e `dimension`, `bad_argument` para um ID de tag inválido e `not_found` para uma tag desconhecida. |
| `entity_type_flags` | Se as entidades de um tipo podem ser geradas com `/summon`, são imunes ao fogo, surgem longe dos jogadores e podem estar em um mundo no pacífico. | `not_found` |
| `registry_names` | Os IDs de qualquer registro, ou os das tags dele. | `not_found` |
| `registry_read` | O que o arquivo de um data pack diz de uma entrada, como um encantamento, em NBT. Há as entradas dos próprios data packs e as do Minecraft. | `not_found`. `unsupported` para o que o jogo define em código, como os itens. |
| `tag_entries` | Os IDs de uma tag de qualquer registro, conforme os data packs a definem no momento. | `not_found` |
| `block_state_resolve` | O ID de runtime de um estado de bloco escrito como nos comandos, como `minecraft:oak_stairs[facing=east]`. As propriedades omitidas ficam com o valor padrão. | `not_found` para um bloco que não existe. `bad_argument` para um texto que não pode ser lido. `wrong_phase` durante o carregamento para um bloco personalizado cujos estados ainda não foram dados. |
| `block_state_name` | Um estado de bloco escrito com todas as propriedades, como `minecraft:chest[facing=north,type=single,waterlogged=false]`. | `bad_argument` depois do último estado. |
| `text_parse` | Um componente de texto, em NBT, a partir de marcação como `<green>Hi <bold>{name}`. `kit.Text.parse` a envolve. | `unsupported` nas threads de trabalho de worldgen. |
| `text_plain` | O texto simples de um componente, com as traduções em inglês, como o servidor as escreve no log. Uma chave que o vanilla não tem dá o texto alternativo do componente, ou a própria chave. Enquanto os plugins carregam na inicialização, os textos do vanilla ainda não foram lidos, então uma tradução sempre dá o texto alternativo ou a chave dela. | `bad_argument` se os bytes não forem um componente de texto. `unsupported` nas threads de trabalho de worldgen. |

## Vetores e caixas {#vectors-and-boxes}

Use `calcite.geometry` para fazer cálculos com valores `Vec3`, `Location` e `Aabb` sem chamar o servidor. `rotate` recebe ângulos em radianos. `direction` lê os ângulos de rotação e inclinação em graus. Para mundos diferentes, `location_distance` retorna `none`.

```calx
import calcite.{Aabb, Location}
import calcite.geometry.{RayHit, direction, position, ray_trace}

fn aim(eyes: Location, target: Aabb) -> RayHit? {
    return ray_trace(target, position(eyes), direction(eyes), 6.0)
}
```

`contains` inclui as faces de coordenadas mínimas e exclui as de coordenadas máximas. `ray_trace` retorna a primeira face ao alcance ou a face de saída quando o raio parte de dentro da caixa. Se o raio não atingir nenhuma face ou a direção for um vetor nulo, retorna `none`. Só a caixa indicada é testada. Os blocos no caminho não interrompem o raio. `player_location` fica nos pés do jogador, então suba `y` até os olhos antes de mirar: 1,62 blocos para um jogador em pé.

`block_path(start, end, limit)` percorre blocos inteiros, incluindo os das duas pontas. Uma coordenada inválida ou um caminho com mais de `limit` blocos resulta em `none`. Percorra-o com `for` ou chame `next()` para obter cada posição. `remaining()` informa quantas faltam. Ao cruzar várias faces ao mesmo tempo, avança por Z, depois por Y e por fim por X. Um ponto sobre uma face pertence ao bloco do lado de maior coordenada. Por isso, um caminho que termina onde `live_clip` atingiu uma face leste, sul ou superior não inclui o bloco atingido. Não lê blocos nem carrega chunks.

## O mundo inteiro {#the-whole-world}

As chamadas de um plugin rodam em uma região, ou no escopo global sem nenhuma, e alcançam o resto do servidor por [mensagens](tasks-and-messages.md#messages). Código escrito para um servidor de uma só thread, como um plugin do Bukkit convertido, precisa alcançar qualquer jogador, bloco ou entidade a partir de qualquer chamada. Para isso, ele pede `whole_world` em `plugin.toml`:

```toml
api_version = "1.20"
capabilities = ["commands", "events", "world_write", "whole_world"]
```

Seus eventos, comandos, tarefas, mensagens, resultados assíncronos, diálogos, callbacks e métodos RPC passam a rodar no escopo do servidor e recebem um `ServerCtx`, que tem as chamadas de `RegionCtx` e de `GlobalCtx`. Onde a referência diz "nesta região", vale qualquer região e mundo. Carregamento, descarregamento, provedores e serviços mantêm seus escopos habituais. As chamadas rodam na thread do servidor enquanto nenhuma região é processada, e entre elas as regiões continuam sendo processadas em paralelo.

```calx
import calcite.{AbiError, Location, Player, ServerCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "visit", name: "Visit", version: "0.1.0", api: "1.20")
pub struct VisitPlugin {
    visit: Visit
}

@command("visit")
pub fn visit(ctx: ServerCtx, src: Source, target: Player) -> Text ! Text {
    let me = src.player() else fail Text.plain("Only players can visit.")
    let entity = try ctx.player_entity(target)
    let there = try ctx.entity_snapshot(entity)
    let world = try ctx.entity_world(entity)
    try ctx.player_teleport(me, Location { world: world.raw, x: there.x, y: there.y, z: there.z, yaw: there.yaw, pitch: there.pitch })
    return Text.plain("Visiting {try ctx.player_name(target)} in {try ctx.world_name(world)}.")
}
```

Uma chamada vê as próprias mudanças na hora: jogadores e entidades onde ela os moveu, blocos que colocou, entidades que criou ou removeu, e os itens, modos de jogo, habilidades, comida e experiência que definiu. Dano, cura, efeitos, dados de entidades de bloco e mapas de altura aparecem em chamadas posteriores. Já em uma chamada `whole_world`, as consultas de altura contam os blocos colocados antes. O host aplica as mudanças quando a chamada retorna, se ela teve sucesso, e move os jogadores no fim do tick, depois de carregar os chunks aonde eles chegam.

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `server_worlds` | Um `WorldInfo` para cada mundo carregado: seu identificador, menor Y e altura. Também nos escopos de região e global. | `wrong_phase` durante o carregamento. |
| `chunk_loaded` | Se um chunk está carregado, em qualquer mundo. Também nos escopos de região e global. [`terrain_request`](worlds-and-blocks.md) pede um que não está, que chega alguns ticks depois. | `bad_argument` para uma coordenada de chunk fora de -134217728 a 134217727. `stale_handle` para um mundo que não está carregado. |
| `chunk_entities_loaded` | Indica se o chunk está totalmente carregado e suas entidades estão prontas. Um chunk em pausa ou vazio também pode estar pronto. A consulta não carrega o chunk nem inicia uma leitura. Funciona em qualquer mundo, também nos escopos de região e global. Continua falso para um chunk cujas entidades salvas não podem ser lidas. As entidades também podem sair e ser lidas de novo enquanto o chunk continua carregado, então verifique e busque na mesma chamada. | `bad_argument` para uma coordenada de chunk fora de -134217728 a 134217727. `stale_handle` para um mundo que não está carregado. |
| `entity_world` | O mundo em que uma entidade está. Também no escopo de região. | `stale_handle` |
| `entity_by_uuid` | Uma entidade carregada, ou a de um jogador online, pelo UUID. Só no escopo do servidor. | `not_found` |
| `player_has_played` | Se um jogador já esteve no servidor. Também no escopo net. | |
| `players_known` | Todos que têm dados salvos no servidor, com quando foram salvos pela última vez. Ela lê os nomes dos arquivos, então não a cada tick. Só no escopo do servidor. | |
| `chunk_load` | Carrega um chunk antes de retornar, e o gera se ele não existir. O servidor espera por ele, sem contar nos orçamentos do plugin. 0 quando não pode esperar, como no meio do tick de uma entidade, ou depois que este tick esperou 15 segundos pelos [arquivos](data-and-config.md) e chunks dos plugins. O chunk pode estar lá em um tick posterior. Exige `world_write`. Só no escopo do servidor. | `stale_handle` para um mundo que não está carregado. `bad_argument` além da borda do mundo. `unsupported` em um plugin nativo, para um chunk que não está carregado. |
| `chunks_load` | Carrega até 4096 chunks como `chunk_load` carrega um, e gera os novos em paralelo. Retorna quantos deles estão carregados então. | Como `chunk_load`, mas sempre `unsupported` em um plugin nativo. `budget_exceeded` para mais. |
| `world_uuid` | O UUID próprio de um mundo, o mesmo depois de reiniciar. Vem do `uid.dat` do Bukkit na pasta do mundo, quando existe. Também nos escopos de região e global. | `wrong_phase` durante o carregamento. `stale_handle` |
| `player_op_level` | O nível de um operador pelo UUID, online ou não, e 0 para qualquer outro. Também nos escopos de região, global e net. | `wrong_phase` durante o carregamento. |
| `player_sound`, `world_sound` | Tocam um som com o nome usado em `/playsound`, em um controle `SOUND_CATEGORY_*`. Também no escopo de região. | `bad_argument` para um nome que não é um ID ou um controle desconhecido. |
| `player_sound_with`, `world_sound_with` | Acrescentam `SoundOptions` ao final da chamada de som correspondente. Disponíveis em `RegionCtx`, `ServerCtx` e `LiveCtx`. | `bad_argument` se os valores das flags, do alcance ou dos campos não utilizados forem inválidos. |
| `permission_check_default` | `permission_check`, com o padrão de quem chama para um nó que nenhum plugin registrou. Também nos escopos de região, global e net. | `bad_handle` para um handle que não é de jogador. `stale_handle` para um jogador que o servidor não conhece. `bad_argument` para um padrão acima de 6. `denied` dentro da própria verificação de um provedor de permissões. |
| `server_online_mode`, `server_max_players`, `server_level_name` | `online-mode`, `max-players` e `level-name`. Também nos escopos de região, global e net. | `wrong_phase` durante o carregamento. |
| `network_servers` | Os servidores da [rede](../guide/network.md) de que este faz parte, incluindo ele mesmo, como uma lista NBT. `servers(ctx)` do SDK a lê. Vazia para um servidor que não está em uma rede. Também nos escopos de região e global. | `wrong_phase` durante o carregamento. |

## Sons posicionais {#positional-sounds}

Use `calcite.sounds.SoundEvent` em `RegionCtx` ou `ServerCtx`. `play_to` envia a prévia a um jogador na posição `at` do mundo dele, sem que o servidor verifique a distância. `play_at` envia o som do sino aos jogadores de `world` que estejam a menos de 24 blocos. O alcance decide quem recebe o som. Depois, o cliente o atenua ao longo de `16 × max(1, volume)` blocos, a menos que o pacote defina outra `attenuation_distance`. Por isso o sino tem volume 1,5: assim ele é ouvido a essa distância.

```calx
import calcite.{AbiError, Player, RegionCtx, SOUND_CATEGORY_BLOCK, Vec3, World}
import calcite.sounds.{SoundEvent}

pub fn ring_bell(ctx: RegionCtx, world: World, at: Vec3, preview: Player? = none) ! AbiError {
    let bell = SoundEvent.Inline("minecraft:block.bell.use", some(24.0f32))
    if let player = preview {
        try bell.play_to(ctx, player, SOUND_CATEGORY_BLOCK, at, seed: some(0i64))
    } else {
        try bell.play_at(ctx, world, SOUND_CATEGORY_BLOCK, at, 1.5f32, seed: some(0i64))
    }
}
```

O raio de `SoundEvent.Named` e dos sons definidos diretamente sem alcance fixo é de `16 × max(1, volume)` blocos. Um som que o seu plugin registrou com um alcance usa esse alcance. `SoundEvent.Inline` permite fixar o raio até para sons integrados. O volume e o tom têm valor padrão 1. Uma semente `i64` explícita, inclusive zero, permite ao cliente repetir uma variante sem consumir números aleatórios do mundo. Se você omitir a semente, o servidor sorteia um número por som.

Nas chamadas diretas, combine os bits de `SoundFlag` em `SoundOptions.flags` (`u32`). Ative `1` para indicar `seed`, `2` para um som definido diretamente e `4` para fixar `range` em blocos (um `f32` finito e não negativo). O bit `4` exige `2`. Deixe em zero os campos e bits não utilizados.

Assinaturas, escopos e layouts estão na referência (em inglês): [Núcleo](../../../../../docs/plugins/api/core.md), [Servidor, tempo e aleatoriedade](../../../../../docs/plugins/api/server.md), [IDs com namespace](../../../../../docs/plugins/api/id.md) e [Texto](../../../../../docs/plugins/api/text.md).
