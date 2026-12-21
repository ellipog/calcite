---
title: Addons de exemplo
description: Homes, Filtro de chat, Pedidos de teletransporte, Coração de zumbi e Supply drop compilam com o SDK (API 1.0).
---

# Addons de exemplo

Estes cinco plugins foram escritos primeiro em uma sintaxe imaginada de Calx (`P0.1`). Os cinco compilam como bibliotecas nativas ou WebAssembly. O Calcite testa as duas versões.

| Addon | O que testa | Arquivo |
| --- | --- | --- |
| Homes | Comandos, dados persistentes por jogador, teletransporte | [`homes/homes.calx`](homes/homes.calx) |
| Filtro de chat | Eventos que podem cancelar ou alterar o que acontece, manipulação de strings | [`chatfilter/chatfilter.calx`](chatfilter/chatfilter.calx) |
| Coração de zumbi (drop customizado de mob) | Eventos de entidade e de loot, criação de um item | [`zombieheart/zombieheart.calx`](zombieheart/zombieheart.calx) |
| TPA (teletransporte entre regiões) | Mensagens entre instâncias de região, passagem de um jogador para outra região | [`tpa/tpa.calx`](tpa/tpa.calx) |
| Supply drop (evento temporizado no mundo) | Agendador, a instância global, broadcast para todas as regiões | [`supplydrop/supplydrop.calx`](supplydrop/supplydrop.calx) |

O Homes compila com o SDK, com o manifesto em [`homes/homes.toml`](homes/homes.toml) e o pacote em [`homes/calx.toml`](homes/calx.toml).

O Filtro de chat usa [`chatfilter/chatfilter.toml`](chatfilter/chatfilter.toml) e [`chatfilter/calx.toml`](chatfilter/calx.toml). Em `chatfilter/`, execute `calx build --plugin chatfilter.calx` ou `calx build --target wasm32 chatfilter.calx`. Instale o binário ao lado de `chatfilter.toml` e configure `words`, `action` (`mask`, `block` ou `strike`), `strikes_to_mute` e `mute_minutes` em `plugins/chatfilter/config.toml`. A lista de palavras começa vazia. A máscara muda o que os destinatários veem, não o texto assinado que recebem. Operadores podem usar `/chatfilter mute <player> [minutes]` e `/chatfilter unmute <player>`.

## Pedidos de teletransporte {#teleport-requests}

`/tpa <jogador>` pede para se teletransportar até outro jogador. Quem recebe pode clicar em Aceitar ou Recusar, ou usar `/tpaccept [jogador]` e `/tpdeny [jogador]`. Sem nome, esses comandos usam o pedido pendente mais recente. Os três comandos usam `tpa.use`. Os pedidos expiram após `expire_ticks` (por padrão, 1200 ticks do servidor, cerca de 60 segundos). O teletransporte usa a posição mais recente de quem aceitou quando a aceitação é entregue. Se um dos jogadores tiver saído, não ocorre.

[Manifesto](tpa/tpa.toml) · [`calx.toml`](tpa/calx.toml)

Coração de zumbi adiciona um item comestível ao saque dos zumbis mortos por jogadores. O encantamento Pilhagem na arma que o jogador segurava quando o zumbi morreu aumenta a chance. Em `zombieheart/`, execute `calx build --plugin zombieheart.calx` ou `calx build --target wasm32 zombieheart.calx`. Instale o binário ao lado de `zombieheart.toml`, conceda `registries` e `world_write` e configure `chance`, `looting_bonus` e `heal` em `plugins/zombieheart/config.toml`.

Supply drop coloca baús com saque perto de jogadores conectados e remove os que expiram sem serem abertos. Em `supplydrop/`, execute `calx build --plugin supplydrop.calx` ou `calx build --target wasm32 supplydrop.calx`. Empacote o binário com `supplydrop.toml` como `plugin.toml`. Inclua `data/` em um pacote nativo confiável ou copie a pasta para `plugins/supplydrop/data/` para qualquer uma das duas versões. Conceda `persistence` e `world_write`.

## Pack links {#pack-links}

O Pack links publica pacotes de recursos e dá aos jogadores links para baixá-los. `/pack` lista os pacotes, e um clique baixa o pacote no navegador. O comando usa `packlink.use`.

Compile [`packlink.calx`](packlink/packlink.calx) em `packlink/` com `calx build --plugin packlink.calx` ou `calx build --target wasm32 packlink.calx`. Instale o binário ao lado de [`packlink.toml`](packlink/packlink.toml). Coloque zips prontos, ou pastas com um `pack.mcmeta`, em `plugins/packlink/files/`, e escreva os nomes em `plugins/packlink/config.toml`, por exemplo `packs = ["blocks.zip", "sounds"]`. Os jogadores baixam pela própria porta do jogo. Veja [Pacotes de recursos](../../docs/plugins/resource-packs.md).

## Demonstração para clientes com mods {#modded-client-showcase}

Compile [`modded_showcase.calx`](modded_showcase/modded_showcase.calx) em `modded_showcase/` com `calx build --plugin modded_showcase.calx` ou `calx build --target wasm32 modded_showcase.calx`. Instale o binário ao lado de [`modded_showcase.toml`](modded_showcase/modded_showcase.toml). Conceda `registries` e `modded_clients` a `[plugins.modded_showcase]` em `plugins/capabilities.toml`.

Use um servidor de testes: clientes que não anunciam `modded_showcase:version` em `minecraft:register` antes de responder a Select Known Packs não podem entrar. O servidor sincroniza o tipo de dano `modded_showcase:resonance` e envia um desafio de versão de um byte (`1`) por `modded_showcase:version`. O cliente verifica a entrada no registro e responde pelo mesmo canal com um byte que indica a versão que suporta. Só a versão `1` conclui a configuração. O teste TCP simula esse cliente; não há um mod de cliente para Fabric ou NeoForge incluído.

## Demonstrações de geração de mundo e IA e combate de criaturas {#world-generation-and-mob-aicombat-showcases}

- [Geração de mundo](../../../../../plugins/samples/worldgen_showcase/README.md): Substitui o terreno do mundo normal por cristas de granito com veios de diorito definidos pela semente.
- [IA e combate de criaturas](../../../../../plugins/samples/mob_ai_showcase/README.md): Faz zumbis caçarem porcos e receberem metade do dano.

## Como um plugin é organizado {#how-a-plugin-is-laid-out}

Um plugin é um único módulo com uma declaração `@plugin(...)`. O código fica em três tipos de lugar:

- **`region { ... }`** reúne os handlers que rodam dentro de uma região: eventos, comandos de jogador e mensagens enviadas a um jogador ou a uma posição. Há uma cópia por região (D16), mas ela não tem campos. Lá dentro, `region` é a região atual.
- **`global { ... }`** reúne a instância global: timers, estado do mundo inteiro e mensagens enviadas a `global`. Existe exatamente uma. Lá dentro, `global` é a própria instância.
- **O nível superior** reúne tipos, config, permissões, itens e funções que funcionam em qualquer lugar. Um comando que o console pode executar também fica aqui, porque o comando de um jogador roda na região dele e o do console roda na instância global, então o corpo do comando só pode usar o que os dois têm.

Três nomes estão sempre disponíveis: `config` (a config do plugin, igual para todas as regiões durante um tick), `server` (o diretório de jogadores, broadcasts e tempo) e as declarações do próprio plugin.

## Sintaxe usada nos rascunhos {#syntax-used-in-the-drafts}

| Sintaxe | Significado |
| --- | --- |
| `let x = ...`, `var x = ...` | Uma variável imutável ou mutável |
| `T?`, `none`, `if let x = opt { }` | Um valor opcional. Não existe null (D23) |
| `let x = opt else <return, fail or similar>` | Desembrulha um opcional ou sai da função |
| `a ?? b` | `a` se tiver valor, senão `b` |
| `fn f() -> T ! E`, `fail e` | Uma função que pode falhar com um `E` em vez de devolver um `T` |
| `t"<green>Hi {name}"` | Um componente de texto. As tags são verificadas em tempo de compilação e as strings interpoladas são escapadas, então o nome de um jogador não consegue injetar formatação. Valores `Text` interpolados entram como componentes |
| `\|p\| { ... }`, `p.after(ticks: n) \|p\| { ... }` | Uma closure, e uma closure passada como último argumento |
| `@attribute(args)` | Um atributo ao qual a API de host dá significado, como `@command` ou `@save` |
| `send target Msg { ... }` | Envia uma mensagem a um jogador, a `global` ou a `region_at(world, pos)` |
| `struct Name(String)`, `name.0` | Um tipo wrapper de um campo só |
| `Item.red_dye`, `EntityKind.zombie` | Uma constante gerada a partir dos dados do vanilla, com o ID do vanilla como nome. Enums escritos à mão, como `MoveCause.Walk`, começam com maiúscula |

### Atributos que a API de host define {#attributes-the-host-api-defines}

| Atributo | Em | Significado |
| --- | --- | --- |
| `@plugin(id:, name:, version:, api:)` | o módulo | Metadados do plugin. `api` é a versão maior da API de host (D35) |
| `@config` | um struct | Carregado de `plugins/<id>/config.toml`, com os valores padrão dos campos preenchendo o que faltar. Um reload só vale a partir da barreira de tick |
| `@derived` | um campo de config | Calculado a partir dos outros campos toda vez que a config carrega, e depois compartilhado somente para leitura |
| `@permission(node, default:)` | um `const` | Declara um nó de permissão, com `everyone` ou `op` como padrão |
| `@save(per: Player \| Chunk \| Entity)` | um struct | Dados persistentes ligados àquele objeto, nos arquivos do Calcite ao lado do mundo (D36) |
| `@session(per: Player)` | um struct | Dados ligados a um jogador online, nunca salvos |
| `@save var` | um campo global | Estado global persistente |
| `@message` | um struct | Um tipo que pode ser enviado entre instâncias |
| `@item(id)` | um `const` | Um item customizado, feito a partir de um item vanilla e de componentes de dados |
| `@command(path, permission:)` | uma função | Um comando. O caminho e os parâmetros formam a árvore Brigadier |
| `@on(Event, priority:)` | uma função | Um handler de evento |
| `@receive` | uma função | Trata uma mensagem, escolhida pelo tipo dela |
| `@every(ticks:)` | uma função global | Um timer na fase global |

## O que os rascunhos descobriram {#what-the-drafts-found}

Estes são os resultados do design. Os que já viraram decisões estão registrados em [`../../docs/decisions.md`](../../docs/decisions.md).

1. **Regiões não guardam estado de plugin (D42).** As regiões se dividem e se juntam (D22), então um estado guardado por região obrigaria o código do plugin a dividir e juntar esse estado. Nenhum dos cinco exemplos precisou disso. O estado fica nos jogadores, chunks e entidades (e acompanha eles), na instância global ou na config, cujos valores derivados são compartilhados somente para leitura.
2. **Views e handles (D43).** `Player`, `Region`, dados de chunk e outros objetos vivos são *views*: referências que não podem ser guardadas, capturadas por uma closure nem enviadas. Elas só valem dentro do handler que as recebeu, o que transforma o escopo por região em uma checagem em tempo de compilação. `PlayerRef` e outros handles (D24) podem ser guardados e enviados, e resolver um deles só entrega uma view na região onde o objeto está. O código do plugin nunca escreve um lifetime.
3. **Closures que rodam depois capturam só valores que podem ser enviados.** Uma tarefa ou callback pode disparar depois que o jogador foi para outra região, então ela recebe o jogador de volta como uma view nova (`p.after(...) |p| { ... }`) em vez de capturar a antiga. O compilador confere as capturas.
4. **Aleatoriedade e tempo vêm do host (D44).** Cada plugin tem seu próprio gerador aleatório por região e um na instância global, nunca o do vanilla, então instalar um plugin não muda o que o vanilla sorteia depois. `server.now()` é a hora do relógio capturada uma vez no início do tick e registrada no log de entradas, para os replays darem o mesmo resultado (D21).
5. **O chat é filtrado por máscara (D45).** Alterar uma mensagem de chat assinada quebra a assinatura dela. O filtro mascara intervalos usando a própria máscara de filtro do vanilla, que o cliente mostra como `####`. O host converte intervalos de bytes UTF-8 nas posições UTF-16 que o protocolo usa.
6. **As mensagens têm regras de entrega explícitas (D46, D50).** Uma mensagem é tratada na próxima vez que o destino rodar: uma mensagem de uma região para `global`, enviada durante o tratamento de pacotes, é tratada mais tarde no mesmo tick; uma mensagem da instância global para uma região é tratada na fase de mundo dessa região, no mesmo tick; e uma mensagem entre regiões é tratada no tick seguinte. Para um jogador, ela vai para onde ele estiver, e se ele estiver offline é descartada, ou guardada até ele entrar com `offline: keep`. Para uma posição, ela vai para a região dona daquele chunk no momento da entrega, e se o chunk não estiver carregado, quem envia escolhe `load: true` (carrega e depois entrega) ou `load: false` (entrega quando ele carregar de novo).
7. **Os eventos carregam snapshots de fatos de outras regiões.** Um zumbi pode morrer por uma flecha disparada de outra região, então `EntityDeath` traz o autor como um `PlayerRef` e uma cópia da arma, em vez de o handler ter que alcançar outras regiões.
8. **Teletransportar é um pedido resolvido na barreira de tick.** `p.teleport(location)` e `p.teleport_to(player_ref)` passam o jogador para outra região ou dimensão, se preciso, carregando os chunks antes. `teleport_to` usa a posição do alvo na barreira. As falhas voltam por um callback na região do jogador.
9. **Toda região pode ler um diretório de jogadores.** Nomes, handles, mundos e posições, tirados em snapshot no início de cada tick, em ordem fixa. Os comandos usam o diretório para resolver argumentos de jogador, e a instância global usa para escolher jogadores.
10. **Eventos grossos mantêm os handlers baratos.** `PlayerMoveBlock` só dispara quando o jogador entra em um bloco novo. Handlers de movimento são a fonte mais comum de lag causado por plugins em outros servidores.
11. **Atributos precisam de um mecanismo de codegen no Calx.** Quase todo recurso da API de host aqui é um atributo (`@command`, `@save`, `@message` e os outros). O Calx precisa de um jeito de uma biblioteca definir atributos que geram código em tempo de compilação, o mesmo mecanismo de que o codegen de pacotes (`P4.1`) precisa, para a API de host não ficar embutida no compilador.
12. **Questões de paridade com o vanilla para o inventário de sistemas globais (`P0.4`).** Seletores de entidade (`@a[distance=..10]`, `@p`) e argumentos de nome de jogador precisam enxergar jogadores de todas as regiões, e os broadcasts precisam chegar a todas as regiões no mesmo tick.

## O que o Calx precisa (para a `CALX_SPEC.md` v0) {#what-calx-needs-for-calxspecmd-v0}

- Módulos e imports, funções livres, argumentos nomeados e valores padrão de parâmetros
- Structs com valores padrão nos campos, structs wrapper de um campo só, enums e `match` com padrões para enums e opcionais
- Igualdade, hash e ordenação resolvidos para tipos simples, para um `HomeName` poder ser chave de mapa
- Um jeito de um tipo dizer como aparece em texto, para `{config.mute_for}` poder ser interpolado
- Interfaces com constantes associadas (o `parser` de `Argument`) e genéricos (`List<T>`, `Map<K, V>`, `SortedMap`, `LinkedMap`)
- Opcionais com `if let`, `let ... else`, `??` e `map`/`or`, e comparação de um `T?` com um `T`
- Tipos de erro (`! E`, `fail`), para um comando poder falhar com uma mensagem
- Closures, sintaxe de closure final e uma checagem de captura para closures que rodam depois
- Views como referências de segunda classe, para o código do plugin não precisar de lifetimes
- Uma propriedade "pode ser enviado" que o compilador deduz para cada tipo: dados simples e handles sim, views e closures não
- `send` como parte dos atores de região, com os destinos fornecidos pela biblioteca
- Atributos definidos por biblioteca e codegen em tempo de compilação, e prefixos de literais de string definidos por biblioteca, como `t"..."`, verificados em tempo de compilação
- `let`/`var`, `+=`, `and`/`or`/`not`, `for ... in` e conversões numéricas explícitas como `f64(x)`

## O que a API de host precisa (para a `HOST_API.md`) {#what-the-host-api-needs-for-hostapimd}

- **Plugin e config:** metadados, config TOML com valores padrão, reload na barreira de tick, valores de config derivados
- **Permissões:** nós, padrões `everyone`/`op`, `has`
- **Dados:** dados salvos por jogador, chunk e entidade, dados de sessão por jogador, estado global salvo e adição de campos sem quebrar dados antigos
- **Comandos:** caminhos literais, argumentos tipados com valores padrão, a interface `Argument` (parser do cliente, parse, sugestões), remetentes jogador e console, mensagens de falha, argumentos `PlayerRef` para jogadores online ou offline
- **Texto:** literais com tag, ações de clique e hover, junção e concatenação
- **Jogadores:** `send`, `name`, `ref`, `location`, `block_position`, `eye_position`, `has`, `heal`, `teleport`, `teleport_to`, `after`, `data`
- **Tarefas:** tarefas atrasadas por jogador que acompanham o jogador e podem ser canceladas, e timers globais
- **Eventos:** `PlayerMoveBlock` com a causa, `PlayerChat` (cancelar, mascarar), `EntityDeath` (tipo, morte por jogador, snapshot da arma, drops), `ItemConsumed`, `ContainerOpen`, com prioridades
- **Itens:** itens customizados a partir de itens vanilla e componentes de dados, `is`, `stack`
- **Mundo:** `top_y` por heightmap, `block`, `set_block` (com ou sem drops), `block_entity` tipado, `chunk_at`, `play_sound`, `particles`
- **Loot:** loot tables e seeds em contêineres, e datapacks de plugin
- **Mensagens:** para um jogador (descartar ou guardar se estiver offline), para `global`, para uma posição (carregar ou esperar), handlers `@receive`
- **Servidor:** o diretório de jogadores, `broadcast` (opcionalmente para quem tem uma permissão), `broadcast_sound`, `now`, `tick`
- **Aleatoriedade:** `region.random()`, `global.random()`
- **Registros:** constantes tipadas para tipos de entidade, itens, blocos, encantamentos, sons, partículas e heightmaps, geradas a partir dos dados do vanilla (Fase 2)

## Perguntas em aberto {#open-questions}

- **Esperar entre ticks.** O fluxo do TPA se espalha por cinco handlers. Algo como `await` entre ticks permitiria ler tudo de cima para baixo. Vale revisitar quando a Fase 7 mostrar com que frequência os plugins precisam disso.
- **Caches de região.** Se um plugin real precisar de estado por região, adicionar um cache que o host possa descartar a qualquer divisão ou junção. Nenhum dos exemplos precisou de um.
- **Mensagens não entregáveis.** Uma mensagem para um jogador que saiu é descartada em silêncio. Um plugin pode querer saber.
- **Mensagens guardadas e atualizações de plugin.** Uma mensagem guardada para um chunk não carregado ou para um jogador offline pode durar mais que a versão do plugin que a enviou, então os tipos de mensagem precisam das mesmas regras de adição de campos que os dados salvos.
- **Renomear campos salvos.** Adicionar um campo é seguro. Renomear exige um jeito de dizer como o campo se chamava antes.
