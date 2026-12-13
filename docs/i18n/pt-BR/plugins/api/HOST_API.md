---
title: Rascunho da API de host
description: O contrato único usado tanto pelos plugins nativos em Calx quanto pelos addons WASM.
---

# Rascunho da API de host

Status: rascunho v0 (`P0.5`). Este é o contrato único dos dois tipos de plugin. Os bindings nativos de Calx, os imports WASM e a documentação de referência são todos gerados a partir dele, então tudo o que está aqui precisa funcionar nos dois tipos. As chamadas aparecem como um plugin em Calx as enxerga, na sintaxe imaginada dos [addons de exemplo](../samples/README.md). A definição real sai na Fase 7 (`P7.1`).

## Regras {#rules}

Elas vêm de [`docs/decisions.md`](../../docs/decisions.md):

- **Chamadas em lote.** Uma chamada move um lote de dados, não um bloco só.
- **Instâncias.** Cada plugin roda como uma instância por região mais uma instância global, e as instâncias conversam por mensagens (D16). O código de região não guarda estado próprio (D42).
- **Views e handles.** Objetos vivos são views, que só valem dentro de um handler. Handles podem ser guardados e enviados (D24, D43). Um handle obsoleto gera um erro que o plugin precisa tratar.
- **Limites.** Plugins nativos só recebem esta API, a menos que estejam marcados como confiáveis na config do servidor (D15).
- **Determinismo.** Aleatoriedade e tempo vêm do host (D44). Os resultados de I/O dos plugins são tratados como entradas (D21).
- **Semver.** Um plugin compilado para a versão maior N carrega em qualquer Calcite com a mesma versão maior (D35).
- **Documentação obrigatória.** Toda função, tipo e evento precisa de um comentário de documentação, senão a build falha. A documentação de referência é gerada a partir desses comentários (D41).

## O que um bom desenvolvimento de plugins espera desta API {#what-great-plugin-development-needs-from-this-api}

Este é o mínimo para o rascunho. Cada item deve caber em poucas linhas.

| Necessidade | Onde é atendida |
| --- | --- |
| **Eventos tipados** com prioridades e cancelamento, executados na região onde o evento aconteceu | [Eventos](#events) |
| **Comandos** declarados como árvores no estilo Brigadier e enviados ao cliente, para que os comandos de plugins tenham o mesmo autocompletar e a mesma validação de argumentos dos comandos vanilla | [Comandos](#commands) |
| **Dados persistentes** por jogador, entidade, chunk e mundo, guardados nos arquivos próprios do Calcite ao lado do mundo (D36). Dados que precisam acompanhar um item ou uma entidade usam o componente `custom_data` do vanilla | [Dados](#persistent-and-session-data) |
| **Texto** montado a partir de componentes, com uma sintaxe curta de formatação para cores e estilos | [Texto](#text) |
| **Agendamento** por tick, na região ou na instância global | [Agendamento](#scheduling) |
| **Mensagens** entre as instâncias de um plugin, inclusive para passar um jogador de uma região para outra | [Mensagens](#messages) |
| **APIs entre plugins**: um plugin pode exportar funções tipadas e mensagens para outros plugins | [O que os plugins expõem](#plugins-expose) |
| **Permissões**: nós de permissão com padrões por nível de op | [Permissões](#permissions) |
| **Conteúdo customizado sem mods no cliente**: componentes de dados, modelos de item, diálogos e entradas de registro de datapacks | [Itens](#items-and-custom-content) |
| **Profiling**: tempo de tick por plugin e por handler, sempre ativo | [Limites e profiling](#limits-panics-and-profiling) |

## Duas camadas {#two-layers}

A API tem duas camadas, e só a de baixo é o contrato estável:

1. **A ABI.** Funções simples com argumentos simples: inteiros, floats, handles (de 64 bits), buffers de bytes e strings UTF-8 passadas como ponteiro e tamanho. Os plugins nativos recebem a ABI como uma tabela de ponteiros de função. Os addons WASM recebem as mesmas funções como imports do módulo `calcite_v1`. Ela é versionada pela versão maior da API, e as versões menores só adicionam funções. É essa camada que o semver (D35) cobre.
2. **A biblioteca `calcite`.** O que o código do plugin de fato usa: views, atributos, texto `t"..."`, eventos tipados, a árvore de comandos montada a partir das assinaturas das funções. Ela é compilada dentro do plugin e chama a ABI. Pode mudar entre versões sem quebrar plugins já compilados. Um SDK WASM para outra linguagem (`P9.6`) é uma biblioteca separada em cima da mesma ABI.

### Como a biblioteca se encaixa na ABI {#how-the-library-meets-the-abi}

- **Toda chamada carrega um contexto**: a invocação do handler de onde ela veio. É assim que o host descobre a região, confere se uma view está sendo usada no lugar certo, contabiliza o tempo para o plugin e aplica os orçamentos. Não dá para confiar que um plugin WASM trate views como cidadãs de segunda classe, então o host verifica em runtime o que o compilador do Calx já verificou.
- **Views são handles mais o contexto.** O `Player` dentro de um handler é o handle do jogador, válido só naquela invocação e só naquela região.
- **Dados salvos, dados de sessão e mensagens são bytes.** A biblioteca os codifica como um composto NBT indexado pelo nome dos campos. Dá para ler com ferramentas NBT comuns, aceita campos novos com seus valores padrão e usa o mesmo formato para salvar os dados, guardá-los para entrega posterior ou enviá-los entre regiões. Os bytes pertencem ao host, então os dados acompanham o jogador entre regiões e sobrevivem a um reload do plugin. A biblioteca decodifica o valor na primeira vez que um handler mexe nele e grava de volta no fim do handler, se ele mudou.
- **O texto atravessa como componentes de texto NBT**, a mesma codificação que o protocolo usa desde a 1.20.3, então o host pode validar e enviar sem conversão.
- **As instâncias de região são intercambiáveis.** Como o código de região não guarda estado (D42), o host não precisa de uma instância por região. Ele mantém uma por thread de trabalho e executa a região que vier a seguir. Dividir ou juntar regiões não custa nada para os plugins.

## Onde o código roda {#where-code-runs}

| Lugar | Executa | Pode usar |
| --- | --- | --- |
| `region { }` | Eventos, comandos de jogador, mensagens para um jogador ou uma posição, tarefas de um jogador | Views de qualquer coisa na região, tudo o que está em "em qualquer lugar" |
| `global { }` | Timers `@every`, mensagens para `global`, `@load` e `@unload` | Os próprios campos `@save`, o diretório de jogadores, tudo o que está em "em qualquer lugar". Sem views: a fase global só enxerga as regiões por mensagens |
| Nível superior | Tipos, config, permissões, itens e comandos que o console também pode executar | Só o que funciona nos dois: `config`, `server`, `send`, o remetente |

O comando de um jogador roda na região dele, durante a fase de pacotes. O comando do console roda na barreira (D50). Por isso, um comando que o console pode executar só tem acesso ao que existe nos dois lugares.

## O manifesto {#the-manifest}

O compilador transforma os atributos em um manifesto dentro do binário do plugin. O host lê o manifesto ao carregar, antes de executar qualquer código do plugin:

- `@plugin`: ID, nome, versão, versão maior da API, dependências
- Cada `@command`: o caminho, os tipos dos argumentos, a permissão e o contexto em que roda
- Cada `@on`: o evento e a prioridade. O host só despacha eventos em que algum plugin se inscreveu, então um evento sem inscritos não custa nada
- Cada tipo `@permission`, `@item`, `@config`, `@save`, `@session` e `@message`, com seu esquema
- Cada `@export` e cada `@event` definido pelo plugin

## Servidor e tempo {#server-and-time}

| Chamada | Onde | O que faz |
| --- | --- | --- |
| `server.tick() -> Tick` | em qualquer lugar | Ticks desde que o mundo foi criado (o tempo de jogo do vanilla) |
| `server.now() -> Instant` | em qualquer lugar | Hora do relógio, lida uma vez no início deste tick e registrada no log de entradas (D44) |
| `server.players() -> List<PlayerInfo>` | em qualquer lugar | O diretório de jogadores no início deste tick, em ordem fixa. `PlayerInfo` tem `ref`, `name()`, `uuid`, `world`, `location`, `block_position()` |
| `server.broadcast(text, permission: Permission? = none)` | em qualquer lugar | Envia para todos os jogadores online, ou só para quem tem a permissão. É entregue na barreira, no mesmo tick |
| `server.broadcast_sound(sound, volume: f32 = 1.0, pitch: f32 = 1.0)` | em qualquer lugar | Toca um som para todos os jogadores online, na posição de cada um |
| `Tick`, `Ticks`, `Instant`, `Duration` | tipos | Tempo de jogo e tempo real são tipos diferentes, então não dá para misturar os dois. `Ticks.seconds(n)` é `20 * n` ticks |

## Jogadores e handles {#players-and-handles}

| Chamada | Onde | O que faz |
| --- | --- | --- |
| `p.ref() -> PlayerRef` | região | Um handle deste jogador, que pode ser guardado e enviado |
| `p.name() -> String`, `p.uuid() -> Uuid` | região | |
| `p.send(text)` | região | Uma mensagem de sistema no chat |
| `p.location() -> Location`, `p.block_position() -> BlockPos`, `p.eye_position() -> Vec3` | região | `Location` é mundo, posição e rotação, um valor simples |
| `p.has(permission) -> bool` | região | |
| `p.heal(amount: f32)` | região | Pontos de vida, limitados à vida máxima |
| `p.teleport(to: Location)` | região | Um pedido. Dentro da região, acontece na hora. Fora dela, o jogador é repassado na barreira, depois que os chunks de destino carregam |
| `p.teleport_to(target: PlayerRef, on_fail: \|Player, TeleportError\|)` | região | Resolve a posição de `target` na barreira, então o jogador chega onde o alvo estiver naquele momento |
| `p.after(ticks: Ticks, \|Player\| { }) -> Task` | região | Veja [Agendamento](#scheduling) |
| `p.data(T) -> view of T` | região | Veja [Dados](#persistent-and-session-data) |
| `ref.name() -> String`, `ref.online() -> bool` | em qualquer lugar | Vêm do diretório. Funcionam para jogadores offline que o servidor já viu |
| `ref == other` | em qualquer lugar | Handles são comparados por jogador |

Entidades seguem o mesmo formato: uma view `Entity` com `kind`, `ref() -> EntityRef`, posição, `data(T)` e as chamadas de entidade viva (`heal`, efeitos, atributos) quando o tipo as tem.

## Mundo e blocos {#world-and-blocks}

| Chamada | Onde | O que faz |
| --- | --- | --- |
| `region.world -> World` | região | O mundo em que esta região está. Uma view |
| `world.block(pos) -> BlockState` | região | `state.is(Block.chest)` confere o tipo do bloco |
| `world.set_block(pos, state, drops: bool = false)` | região | Atualiza os vizinhos e os clientes como o `setBlock` do vanilla com as flags padrão |
| `world.blocks(box) -> BlockBuffer`, `world.set_blocks(buffer)` | região | As versões em lote: uma única chamada para uma caixa inteira de estados de bloco |
| `world.top_y(x, z, Heightmap) -> i32` | região | O bloco mais alto segundo um dos heightmaps do vanilla |
| `world.block_entity(pos, T) -> T?` | região | Um handle tipado de block entity, como `Chest`, ou none se não for uma |
| `chest.set_loot_table(key, seed: i64)` | região | O loot é sorteado na primeira abertura, como nos baús de masmorra |
| `world.chunk_at(pos) -> Chunk` | região | Uma view do chunk, para usar com `data(T)` |
| `world.play_sound(sound, at: Vec3, volume, pitch)`, `world.particles(particle, at, count, spread)` | região | Enviados aos jogadores no alcance, como o vanilla faz |
| `region.random() -> Random` | região | O gerador aleatório próprio deste plugin nesta região (D44) |
| `global.random() -> Random` | global | O gerador aleatório próprio deste plugin na instância global |

Uma posição fora dos chunks da região é um erro. Com a D47, isso só acontece quando o código tenta alcançar um espaço não carregado, e para isso é preciso mandar uma mensagem.

## Dados persistentes e de sessão {#persistent-and-session-data}

| Declaração | Fica | Salvo | Acompanha |
| --- | --- | --- | --- |
| `@save(per: Player) struct T` | Com o jogador, indexado por UUID | Ao lado do mundo (D36) | O jogador |
| `@save(per: Entity) struct T` | Com a entidade, indexado por UUID | Ao lado do mundo | A entidade |
| `@save(per: Chunk) struct T` | Com o chunk | Ao lado do mundo, junto com o chunk | O chunk, em divisões e junções |
| `@session(per: Player) struct T` | Com o jogador online | Nunca | O jogador, até ele sair |
| `@save var x` em `global { }` | A instância global | Ao lado do mundo | Nada, só existe uma |

- `x.data(T)` devolve uma view dos dados, criada com os valores padrão dos campos na primeira vez.
- Dados que precisam acompanhar um item, ou sobreviver a uma passagem pelo vanilla em uma entidade, vão no componente `custom_data` do vanilla.
- Adicionar um campo é seguro. `@was("old_name")` em um campo lê dados salvos com o nome antigo. `@migrate fn` no tipo converte dados de uma versão anterior do plugin quando os tipos dos campos mudaram.
- Os dados são salvos no autosave do mundo e ao desligar.

## Config {#config}

- `@config struct Config` é carregado de `plugins/<id>/config.toml`. Chaves ausentes assumem os valores padrão dos campos, e o host grava um arquivo completo na primeira execução.
- `config` é igual em todo lugar durante um tick. Um reload (`/calcite reload <plugin>`) só vale a partir da barreira.
- Campos `@derived` são calculados depois de cada carregamento e compartilhados somente para leitura.
- Se a config for inválida, o reload falha mostrando o erro, e a config antiga continua valendo.

## Texto {#text}

- `t"<green>Hello <white>{name}"` monta um componente de texto em tempo de compilação. As tags seguem o estilo do MiniMessage (cores, estilos, `<click:...>` e `<hover:...>`) e são verificadas pelo compilador. Strings interpoladas são escapadas. Um `Text` interpolado entra como componente.
- `text.on_click(run: String)`, `on_click(suggest: String)`, `on_click(open_url: String)`, `text.on_hover(Text)`.
- `a + b` e `Text.join(separator, list)` combinam textos.
- `Text.translatable(key, args)` usa o idioma do cliente.

## Comandos {#commands}

- `@command(path, permission:)` em uma função. As palavras do caminho são literais (`"chatfilter mute"`), e os parâmetros depois do remetente viram argumentos, em ordem. Um parâmetro com valor padrão é opcional.
- O primeiro parâmetro define quem pode executar o comando: `Player` (só jogadores, na região deles) ou `Sender` (jogadores e o console, então a função precisa ficar no nível superior).
- Os tipos de argumento vêm dos parsers do vanilla (`i32` com limites, `f64`, `bool`, `String` como uma palavra, texto entre aspas ou o resto da linha, `BlockPos`, `Vec3`, `Duration`, argumentos de item, bloco e entidade) ou de um tipo do plugin que implemente `Argument`:

```calx
interface Argument {
    const parser: Brigadier       // o que o cliente valida enquanto você digita
    fn parse(raw: String) -> Self ! Text
    fn suggest(s: Suggest, sender: Player)
}
```

- Argumentos `PlayerRef` completam com todos os jogadores que o servidor já viu, online ou offline, como o `/ban`.
- Se a função falhar com um `Text`, o remetente vê a mensagem em vermelho, como nos erros de comando do vanilla.
- O host envia os comandos de plugins aos clientes como parte da árvore de comandos do vanilla, filtrados por permissão, então o cliente só vê o que pode executar.

## Eventos {#events}

- `@on(Event, priority: early | normal | late | observe)` em uma função dentro de `region { }`.
- Os handlers rodam na região onde o evento acontece, no ponto do código do vanilla em que ele acontece, antes de o vanilla agir sobre o resultado.
- Dentro de uma mesma prioridade, os plugins rodam em ordem fixa: primeiro as dependências, depois por ID do plugin. Nada depende da ordem de carregamento.
- `early`, `normal` e `late` podem mudar o resultado. `observe` roda por último, vê o resultado final e não pode alterá-lo.
- Um evento cancelado continua cancelado, a menos que um handler posterior o descancele explicitamente.
- `event_cancel` retorna `denied` quando o evento não pode ser cancelado. Um `block_break` não pode ser cancelado quando as recompensas de progressos que ele dispara executam algo que o servidor não consegue desfazer, como um comando de plugin ou uma mudança em outro jogador: nesse ponto o bloco já foi quebrado e a função de recompensa já rodou. Seus `drops` e `xp` ainda podem ser alterados.
- Os eventos trazem views do que está na região e snapshots do que pode estar em outro lugar.

Os eventos de que os exemplos precisam:

| Evento | Campos | O que dá para mudar |
| --- | --- | --- |
| `PlayerMoveBlock` | `player`, `from`, `to: BlockPos`, `cause: MoveCause` (`Walk`, `Teleport`, `Vehicle`, `Pushed`) | cancelar (devolve o jogador ao lugar anterior) |
| `PlayerChat` | `player`, `message: String` | `cancel()`, `mask(range)` (D45) |
| `EntityDeath` | `entity`, `player_kill: PlayerRef?` (um jogador feriu a entidade nos últimos 100 ticks), `weapon: ItemStack?` (um snapshot), `drops: List<ItemStack>`, `xp: i32` | `drops`, `xp` |
| `ItemConsumed` | `player`, `item: ItemStack` | cancelar (o jogador fica com o item e não recebe a comida) |
| `ContainerOpen` | `player`, `block_position: BlockPos?`, `container` | cancelar |

O primeiro conjunto completo (Fase 7) também cobre entrar e sair do servidor, quebrar e colocar blocos, interagir com blocos e entidades, dano, cliques no inventário, largar e pegar itens, renascer, troca de mundo, explosões e portais.

## Agendamento {#scheduling}

| Chamada | Onde | O que faz |
| --- | --- | --- |
| `p.after(ticks: n) \|p\| { }` | região | Roda na região em que o jogador estiver quando disparar. É descartada se ele sair. Devolve uma `Task` |
| `e.after(ticks: n) \|e\| { }`, `chunk.after(...)` | região | O mesmo, para uma entidade ou um chunk |
| `task.cancel()` | em qualquer lugar | `Task` é um handle, então pode ser guardado nos dados de sessão ou nos dados salvos |
| `@every(ticks: n)` | global | Um timer repetido na fase global. `n` é lido de novo depois de cada execução |

A closure de uma tarefa só pode capturar valores que podem ser enviados (D43). A biblioteca codifica as capturas, então a tarefa continua valendo se o jogador for para outra região.

## Mensagens {#messages}

| Chamada | Onde | O que faz |
| --- | --- | --- |
| `send player_ref Msg { }` | em qualquer lugar | Vai para a região do jogador. Descartada se ele estiver offline |
| `send player_ref Msg { }, offline: keep` | em qualquer lugar | Fica guardada com os dados dele até ele entrar |
| `send global Msg { }` | região | Vai para a instância global deste plugin |
| `send region_at(world, pos, load: true) Msg { }` | em qualquer lugar | Vai para a região dona daquele chunk no momento da entrega. Carrega o chunk antes |
| `send region_at(world, pos, load: false) Msg { }` | em qualquer lugar | Fica guardada com o chunk até ele carregar de novo (D46) |
| `@receive fn f(p: Player, m: Msg)` | região | Uma mensagem para um jogador |
| `@receive fn f(m: Msg)` | região ou global | Uma mensagem para uma posição, ou para `global` |

- Uma mensagem é tratada na próxima vez que o destino rodar (D50).
- A entrega é ordenada primeiro pela região de origem e depois pela ordem de envio (D20).
- Tipos `@message` só contêm valores que podem ser enviados: dados simples e handles.

## Permissões {#permissions}

- `@permission("node", default: everyone | op | op(level))` declara um nó.
- `p.has(node)` confere a permissão.
- Plugins nativos e WASM com `providers` podem chamar `provider_claim(PROVIDER_PERMISSIONS, "", PROVIDER_MODE_REPLACE, priority)` durante o carregamento. Ganha o de maior prioridade e, em caso de empate, o primeiro a carregar. Para escolher um candidato pelo ID, defina `permissions = "ranks"` no nível superior de `plugins/overrides.toml`. O Calcite avisa sobre conflitos no log e no chat dos operadores.
- O destino de `CALL_KIND_PROVIDER` é o identificador da reserva. `invocation_input` contém a operação `u32` (consulta = 0) e o identificador do jogador `u64`, ambos em little-endian, seguidos do nó em UTF-8. Na região, consulte `player_uuid`, `player_location` e `world_name`. Escreva um byte com `invocation_output`: 1 permite, 0 nega e 2 herda do pai.
- Os nós do vanilla começam com `minecraft.command.<command>` e acrescentam um segmento por literal consecutivo. Os quatro modos de `gamemode` também têm nós: `minecraft.command.gamemode.creative` inclui `gmc`. `tell` e `w` usam `minecraft.command.msg`. O filho tem prioridade. Sem decisão ou sem provedor, valem os requisitos do vanilla. A permissão não muda o nível de operador nem libera seletores. `execute run` verifica o comando interno separadamente.
- As decisões expiram a cada tick. Após alterar um cargo ou grupo, o provedor ativo pode chamar `permission_invalidate()` em um callback de rede, global ou regional, mas não durante uma consulta de permissões. As decisões expiram assim que o callback termina com sucesso. O Calcite verifica as árvores dos jogadores conectados em rodízio e envia as mudanças sem exigir reconexão. Os comandos usam as decisões atuais, não a última árvore enviada. Se o plugin não tiver tempo para responder a uma consulta necessária, o comando não será executado.

## Itens e conteúdo customizado {#items-and-custom-content}

- `@item("id") const X = CustomItem { base: Item.x, components: [...] }` declara um item feito a partir de um item vanilla e de componentes de dados. O cliente não precisa de mod nem de resource pack.
- O host marca cada pilha com `{"calcite:item": "<plugin>:<id>"}` em `custom_data`. `stack.is(X)` confere essa marca, e `X.stack(count:)` cria uma pilha.
- `Component.*` cobre os componentes de dados do vanilla (nome, lore, raridade, brilho, tamanho máximo da pilha, consumível, comida, modelo de item e o resto), gerados a partir dos registros do vanilla.
- Mais adiante (`P9.7`): diálogos, modelos de item a partir de um resource pack fornecido pelo plugin e entradas de registro de datapacks (encantamentos, loot tables, tipos de dano).
- Plugins podem trazer um datapack em `plugins/<id>/data/`, carregado junto com o do mundo. A loot table do supply drop é um exemplo.

## Registros {#registries}

Constantes tipadas para tudo o que existe nos registros do vanilla, geradas a partir dos dados do vanilla (Fase 2): `Block`, `Item`, `EntityKind`, `Enchantment`, `Sound`, `Particle`, `Heightmap`, `MobEffect` e chaves como `LootTableKey`, `WorldKey`. Elas usam o ID do vanilla como nome (`Item.red_dye`). Entradas de datapacks que não são conhecidas em tempo de compilação são buscadas por chave ao carregar.

## I/O de plugins {#plugin-io}

`async_file` agora resolve os caminhos a partir de `plugins/<id>/files/` em vez de `plugins/<id>/`. Continue passando `tiles/spawn.json`, não `files/tiles/spawn.json`. O plugin `maps` agora lê `plugins/maps/files/tiles/spawn.json`.

Liste os caminhos relativos que seu plugin usa nas [instruções de atualização](../../docs/guide/configuration.md#migrating-plugin-files). Mova apenas os dados acessados pela API de arquivos. Mantenha os manifestos, os binários, a configuração e os bancos de dados SQLite nos locais de origem. Se o arquivo de destino já existir, compare as duas cópias em vez de sobrescrevê-lo.

Para operações HTTP, de arquivos e de bancos de dados:

- `http.get(url) then |response| { }` e chamadas parecidas iniciam o I/O fora das threads de tick.
- O resultado volta em um tick posterior como uma entrada, registrada no log de entradas, então um replay dá o mesmo resultado sem refazer o I/O (D21).
- Addons WASM só têm I/O por essas chamadas, e só com as capacidades que a config do servidor concede a eles. Plugins nativos confiáveis também podem chamar C diretamente (D15).

## O que os plugins expõem {#plugins-expose}

- **Ciclo de vida:** funções `@load` e `@unload` em `global { }`.
- **Hot reload:** em uma barreira, o host para de despachar para a versão antiga, mantém os dados de todos os plugins (são bytes que pertencem ao host), troca o código e executa `@load` de novo. O código de região não tem estado, então não sobra mais nada para mover. Os campos `@save` da instância global passam pela mesma codificação, com `@was` e `@migrate` para as mudanças.
- **APIs exportadas:** `@export fn` e `@export interface` deixam funções chamáveis por outros plugins, só com argumentos que podem ser enviados. Uma chamada vinda do código de região executa o código de região do outro plugin na mesma região e no mesmo contexto de handler, de forma síncrona. O manifesto lista as exportações, e o plugin declara de quais plugins depende.
- **Eventos de plugin:** `@event struct E` declara um evento no qual outros plugins podem usar `@on`. `fire E { }` o despacha na região atual, com as mesmas regras de prioridade.

## Limites, panics e profiling {#limits-panics-and-profiling}

- Um panic em um handler interrompe aquela instância do plugin, e a região dela continua rodando ticks. Um plugin que entra em panic várias vezes é desativado (D25).
- Orçamentos de tick: nos plugins nativos, o compilador insere checagens de orçamento a cada volta dos loops (`P7.3`). O WASM usa a interrupção do runtime. Um handler que estoura o orçamento é parado como se tivesse dado panic.
- Plugins nativos só recebem esta API, a menos que sejam confiáveis (D15). Addons WASM só recebem esta API, sempre.
- O host cronometra cada despacho, então o tempo de tick por plugin e por handler está sempre disponível (`P7.6`).

## Versionamento {#versioning}

- O manifesto informa a versão maior da API. Um plugin carrega em qualquer Calcite com a mesma versão maior (D35).
- Versões menores só adicionam funções. `host.has(feature)` confere em runtime se uma delas existe, para o plugin usar as chamadas novas quando estiverem disponíveis.
- Remover ou mudar uma chamada exige uma versão maior e um ciclo de depreciação. Chamadas obsoletas geram um aviso ao carregar.

## Cobertura dos exemplos (G0.3) {#coverage-of-the-samples-g03}

Cada chamada que os cinco exemplos usam e a seção que a cobre aqui:

| Exemplo | Chamadas | Seções |
| --- | --- | --- |
| Homes | `@config`, `@permission`, `@save`, `@session`, `Argument`, `Suggest.add`, `@command`, `p.data`, `p.has`, `p.location`, `p.send`, `p.teleport`, `p.after`, `Task.cancel`, `@on(PlayerMoveBlock)`, `MoveCause`, `on_click`, `on_hover`, `Text.join` | Config, Permissões, Dados, Comandos, Jogadores, Agendamento, Eventos, Texto |
| Filtro de chat | `@derived`, `@on(PlayerChat)`, `e.cancel`, `e.mask`, `server.broadcast(permission:)`, `server.now`, `Instant`, `Duration`, `Sender`, argumentos `PlayerRef`, `send ..., offline: keep`, `@receive` | Config, Eventos, Servidor, Comandos, Mensagens |
| Coração de zumbi | `@item`, `CustomItem`, `Component.*`, `@on(EntityDeath)`, `e.player_kill`, `e.weapon`, `enchantment_level`, `e.drops`, `HEART.stack`, `region.random`, `@on(ItemConsumed)`, `e.item.is`, `p.heal`, `p.eye_position`, `world.particles`, `EntityKind`, `Item`, `Enchantment`, `Particle` | Itens, Eventos, Mundo, Jogadores, Registros |
| TPA | `@message`, `send player_ref`, `@receive` com um jogador, `p.ref`, `p.name`, `ref.name`, `ref.online`, `p.teleport_to`, `TeleportError`, `p.after`, `LinkedMap` (biblioteca padrão) | Mensagens, Jogadores, Agendamento |
| Supply drop | `global { }`, `@save var`, `@every`, `server.players`, `PlayerInfo`, `global.random`, `send region_at(load:)`, `send global`, `server.broadcast`, `server.broadcast_sound`, `server.tick`, `world.top_y`, `Heightmap`, `world.set_block(drops:)`, `world.block`, `world.block_entity(_, Chest)`, `set_loot_table`, `@save(per: Chunk)`, `world.chunk_at`, `world.play_sound`, `@on(ContainerOpen)`, datapacks de plugin | Servidor, Mensagens, Dados, Mundo, Eventos, Itens |

## Perguntas em aberto {#open-questions}

- **Código assíncrono entre ticks.** Um `await` entre ticks permitiria ler de cima para baixo fluxos de vários passos, como o do TPA (README dos exemplos).
- **Caches de região.** Se um plugin real precisar de estado por região, seria um cache que o host possa descartar a qualquer divisão ou junção (D42).
- **Mensagens não entregáveis.** Se um plugin pode pedir para ser avisado quando uma mensagem for descartada.
- **Chamadas entre plugins em regiões diferentes.** Só as chamadas dentro da mesma região foram esboçadas. Todo o resto é uma mensagem.
