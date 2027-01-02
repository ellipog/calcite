---
title: Addons de exemplo
description: Homes, Filtro de chat, Pedidos de teletransporte, Coração de zumbi, Supply drop e Keeper compilam com o SDK de plugins.
---

# Addons de exemplo

Estes seis plugins compilam como bibliotecas nativas ou como WebAssembly com o SDK de plugins. O Calcite testa as duas versões em um servidor de testes. A [API de host para plugins](../api/HOST_API.md) e os guias dela explicam os atributos e as chamadas que eles usam.

| Addon | O que testa | Arquivo |
| --- | --- | --- |
| Homes | Comandos, dados persistentes por jogador, teletransporte | [`homes/homes.calx`](../../../../../plugins/samples/homes/homes.calx) |
| Filtro de chat | Eventos que podem cancelar ou alterar o que acontece, manipulação de strings | [`chatfilter/chatfilter.calx`](../../../../../plugins/samples/chatfilter/chatfilter.calx) |
| Coração de zumbi (drop customizado de mob) | Eventos de entidade e de loot, criação de um item | [`zombieheart/zombieheart.calx`](../../../../../plugins/samples/zombieheart/zombieheart.calx) |
| Pedidos de teletransporte (teletransporte entre regiões) | Mensagens entre instâncias de região, passagem de um jogador para outra região | [`tpa/tpa.calx`](../../../../../plugins/samples/tpa/tpa.calx) |
| Supply drop (evento temporizado no mundo) | Agendador, a instância global, broadcast para todas as regiões | [`supplydrop/supplydrop.calx`](../../../../../plugins/samples/supplydrop/supplydrop.calx) |
| Keeper (proteção, registro e edição) | Áreas protegidas, histórico de alterações, edições do mundo em fila e como desfazê-las | [`keeper/keeper.calx`](../../../../../plugins/samples/keeper/keeper.calx) |

Por padrão, um plugin recebe as capacidades que o manifesto dele solicita. Onde um exemplo abaixo precisa de uma concessão, isso só vale com `require-trusted-plugins=true`. Veja [Capacidades e orçamentos](../../docs/plugins/capabilities-and-budgets.md).

O Homes compila com o SDK, com o manifesto em [`homes/homes.toml`](../../../../../plugins/samples/homes/homes.toml) e o pacote em [`homes/calx.toml`](../../../../../plugins/samples/homes/calx.toml).

O Filtro de chat usa [`chatfilter/chatfilter.toml`](../../../../../plugins/samples/chatfilter/chatfilter.toml) e [`chatfilter/calx.toml`](../../../../../plugins/samples/chatfilter/calx.toml). Em `chatfilter/`, execute `calx build --plugin chatfilter.calx` ou `calx build --target wasm32 chatfilter.calx`. Instale o binário ao lado de `chatfilter.toml` e configure `words`, `action` (`mask`, `block` ou `strike`), `strikes_to_mute` e `mute_minutes` em `plugins/chatfilter/config.toml`. A lista de palavras começa vazia. A máscara muda o que os destinatários veem, não o texto assinado que recebem. Operadores podem usar `/chatfilter mute <player> [minutes]` e `/chatfilter unmute <player>`.

## Pedidos de teletransporte {#teleport-requests}

`/tpa <jogador>` pede para se teletransportar até outro jogador. Quem recebe pode clicar em Aceitar ou Recusar, ou usar `/tpaccept [jogador]` e `/tpdeny [jogador]`. Sem nome, esses comandos usam o pedido pendente mais recente. Os três comandos usam `tpa.use`. Os pedidos expiram após `expire_ticks` (por padrão, 1200 ticks do servidor, cerca de 60 segundos). O teletransporte usa a posição mais recente de quem aceitou quando a aceitação é entregue. Se um dos jogadores tiver saído, não ocorre.

[Manifesto](../../../../../plugins/samples/tpa/tpa.toml) · [`calx.toml`](../../../../../plugins/samples/tpa/calx.toml)

Coração de zumbi adiciona um item comestível, feito de corante vermelho, ao saque dos zumbis mortos por jogadores. O encantamento Pilhagem na arma que o jogador segurava quando o zumbi morreu aumenta a chance. Em `zombieheart/`, execute `calx build --plugin zombieheart.calx` ou `calx build --target wasm32 zombieheart.calx`. Instale o binário ao lado de [`zombieheart.toml`](../../../../../plugins/samples/zombieheart/zombieheart.toml). Ele precisa de uma concessão para `registries`. Configure `chance`, `looting_bonus` e `heal` em `plugins/zombieheart/config.toml`.

Supply drop coloca baús com saque perto de jogadores conectados e remove os que expiram sem serem abertos. Em `supplydrop/`, execute `calx build --plugin supplydrop.calx` ou `calx build --target wasm32 supplydrop.calx`. [Empacote o binário](../../docs/plugins/packaging.md) com [`supplydrop.toml`](../../../../../plugins/samples/supplydrop/supplydrop.toml) como `plugin.toml`. Inclua a pasta `data/` fornecida em um pacote nativo ou copie-a para `plugins/supplydrop/data/` para qualquer uma das duas versões. Com `require-trusted-plugins=true`, a pasta `data/` do próprio pacote só é carregada se o plugin estiver em `trusted-plugins`. Configure `every` e `lifetime` em ticks, `min_players`, `radius` em blocos e `loot` em `plugins/supplydrop/config.toml`. Se a coluna escolhida não estiver disponível, a entrega tenta a coluna do jogador. Uma caixa expirada espera até haver um jogador em uma região que possa alterá-la.

## Keeper {#keeper}

O Keeper protege uma área configurada com `world_guards_set`. Com `world_changes_watch` e `world_changes_read`, grava no log do servidor cada alteração de bloco nesse mundo, incluindo o conteúdo de contêineres e entidades de bloco. Ele coloca na fila uma edição de um bloco com `world_edit`. O comando `/keeper undo` usa os registros de reversão para desfazer a edição. Em `keeper/`, execute `calx build --plugin keeper.calx` ou `calx build --target wasm32 keeper.calx`, instale o binário ao lado de [`keeper.toml`](../../../../../plugins/samples/keeper/keeper.toml) e defina a área em `plugins/keeper/config.toml`. Com `require-trusted-plugins=true`, conceda `action_audit` e `world_write` em `[plugins.keeper]` no arquivo `plugins/capabilities.toml`. Os comandos usam `keeper.admin`. Consulte [`keeper/README.md`](../../../../../plugins/samples/keeper/README.md) para ver a área, a linha de log e as ações que a proteção permite ou bloqueia.

## Pack links {#pack-links}

O Pack links publica pacotes de recursos e dá aos jogadores links para baixá-los. `/pack` lista os pacotes, e um clique baixa o pacote no navegador. O comando usa `packlink.use`.

Compile [`packlink.calx`](../../../../../plugins/samples/packlink/packlink.calx) em `packlink/` com `calx build --plugin packlink.calx` ou `calx build --target wasm32 packlink.calx`. Instale o binário ao lado de [`packlink.toml`](../../../../../plugins/samples/packlink/packlink.toml). Coloque zips prontos, ou pastas com um `pack.mcmeta`, em `plugins/packlink/files/`, e escreva os nomes em `plugins/packlink/config.toml`, por exemplo `packs = ["blocks.zip", "sounds"]`. Os jogadores baixam pela própria porta do jogo. Veja [Pacotes de recursos](../../docs/plugins/resource-packs.md).

## Web link {#web-link}

O Web link coloca as páginas de um programa desta máquina no endereço pelo qual os jogadores entram e dá a eles um link. `/web` mostra o link, e um clique o abre no navegador. O comando usa `weblink.use`.

Compile [`weblink.calx`](../../../../../plugins/samples/weblink/weblink.calx) em `weblink/` com `calx build --plugin weblink.calx` ou `calx build --target wasm32 weblink.calx`. Instale o binário ao lado de [`weblink.toml`](../../../../../plugins/samples/weblink/weblink.toml). Em `plugins/weblink/config.toml`, defina `path`, por exemplo `"/"`, e o endereço do programa em `address`, por exemplo `"127.0.0.1:8000"`. Com `require-trusted-plugins=true`, é preciso conceder `web` a ele. Veja [Páginas web](../../docs/plugins/web-pages.md).

## Servers {#servers}

O Servers leva jogadores de um servidor de uma [rede](../../docs/guide/network.md) para outro. A tela do Esc ganha um botão que mostra os outros servidores, `/server` mostra a mesma lista, e `/server <id>` vai direto a um deles. Os comandos usam `servers.use`.

Compile [`servers.calx`](../../../../../plugins/samples/servers/servers.calx) em `servers/` com `calx build --plugin servers.calx` ou `calx build --target wasm32 servers.calx`. Coloque o binário e o [`servers.toml`](../../../../../plugins/samples/servers/servers.toml) no `plugins/` da rede, ao lado do `network.toml`: todos os servidores os recebem dali. Em `plugins/servers/config.toml`, `button`, `title` e `icon` definem os textos e o ícone ao lado deles, `icons` dá um ícone aos servidores, por exemplo `["survival=iron_sword"]`, e `hidden` deixa servidores fora da lista. Com `require-trusted-plugins=true`, ele precisa de permissão para `player_admin` e `virtual`.

## Demonstração para clientes com mods {#modded-client-showcase}

Compile [`modded_showcase.calx`](../../../../../plugins/samples/modded_showcase/modded_showcase.calx) em `modded_showcase/` com `calx build --plugin modded_showcase.calx` ou `calx build --target wasm32 modded_showcase.calx`. Instale o binário ao lado de [`modded_showcase.toml`](../../../../../plugins/samples/modded_showcase/modded_showcase.toml). Ele precisa de concessões para `registries` e `modded_clients`, em `[plugins.modded_showcase]` no arquivo `plugins/capabilities.toml`.

Use um servidor de testes: clientes que não anunciam `modded_showcase:version` em `minecraft:register` antes de responder a Select Known Packs não podem entrar. O servidor sincroniza o tipo de dano `modded_showcase:resonance` e envia um desafio de versão de um byte (`1`) por `modded_showcase:version`. O cliente verifica a entrada no registro e responde pelo mesmo canal com um byte que indica a versão que suporta. Só a versão `1` conclui a configuração. O teste TCP simula esse cliente; não há um mod de cliente para Fabric ou NeoForge incluído.

## Demonstração de instância live {#live-showcase}

[`live_showcase.calx`](../../../../../plugins/samples/live_showcase/live_showcase.calx) adiciona um medidor com uma [instância live](../../docs/plugins/live-instance.md) por trás. Usar um aumenta em um o valor dele e de todos os medidores ligados a ele, até 15, e depois volta a 0. Eles se iluminam, diminuem um a cada segundo, e um comparador os lê. O que mostram é salvo nas entidades de bloco deles. Obtenha um com `/give @s live_showcase:gauge`.

Compile em `live_showcase/` com `calx build --plugin --release live_showcase.calx`. É só nativo. Instale a biblioteca ao lado de [`live_showcase.toml`](../../../../../plugins/samples/live_showcase/live_showcase.toml) e copie `data/` para `plugins/live_showcase/data/`, por causa da tabela de saque. Com `require-trusted-plugins=true`, ele precisa de concessões para `live` e `registries`.

## Demonstrações de geração de mundo e IA e combate de criaturas {#world-generation-and-mob-aicombat-showcases}

- [Geração de mundo](../../../../../plugins/samples/worldgen_showcase/README.md): Substitui o terreno do mundo normal por cristas de granito com veios de diorito definidos pela semente.
- [Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md): Gera todo o mundo normal, com montanhas erodidas, cavernas, biomas e vilas.
- [IA e combate de criaturas](../../../../../plugins/samples/mob_ai_showcase/README.md): Faz zumbis caçarem porcos e receberem metade do dano.

## O que os rascunhos descobriram {#what-the-drafts-found}

Os cinco exemplos foram escritos primeiro em uma sintaxe imaginada de Calx (`P0.1`), antes de o compilador e o host existirem. Estes são os resultados do design. Os nomes e a sintaxe neles são dos rascunhos, não do SDK. Os que viraram decisões estão registrados em [`../../docs/decisions.md`](../../../../decisions.md).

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
11. **Atributos precisam de um mecanismo de codegen no Calx.** Quase todo recurso da API de host aqui é um atributo (`@command`, `@save`, `@message` e os outros). O Calx precisava de um jeito de uma biblioteca definir atributos que geram código em tempo de compilação, para a API de host não ficar embutida no compilador. Agora ele tem um, e os atributos do SDK são escritos com ele.
12. **Questões de paridade com o vanilla para o inventário de sistemas globais (`P0.4`).** Seletores de entidade (`@a[distance=..10]`, `@p`) e argumentos de nome de jogador precisam enxergar jogadores de todas as regiões, e os broadcasts precisam chegar a todas as regiões no mesmo tick.
