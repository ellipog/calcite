---
title: Migrar do vanilla ou do Paper
description: Leve seu mundo de Minecraft de um servidor vanilla ou Paper e de volta, veja o que usar no lugar dos plugins do Paper e como o Calcite é conferido com o vanilla.
---

# Migrar do vanilla ou do Paper

O Calcite lê e escreve o formato de mundo do vanilla: arquivos de região, `level.dat`, dados dos jogadores e o resto. Por isso, um mundo pode ir de um servidor vanilla ou Paper para o Calcite e voltar.

## Movendo um mundo {#moving-a-world}

### Para o Calcite {#to-calcite}

1. Pare o servidor antigo e copie a pasta inteira dele para um lugar seguro.
2. [Instale o Calcite](start.md) em uma pasta nova, inicie uma vez e pare.
3. Apague o mundo novo, `world` na pasta do Calcite, e copie o antigo para o lugar dele. Se ele tiver outro nome, coloque esse nome em `level-name`, no `server.properties`.
4. Para manter as configurações e as listas de jogadores, copie também `server.properties`, `ops.json`, `whitelist.json`, `banned-players.json` e `banned-ips.json`.
5. Inicie o Calcite.

Se você instalou como root no Linux, ou usa Docker, os arquivos copiados precisam pertencer ao usuário que roda o servidor: `calcite` com o instalador, uid 1000 na [imagem Docker](docker.md#data).

Vindo do Paper:

- Plugins de Bukkit, Spigot e Paper não rodam no Calcite, que também não lê os dados deles nem as configurações próprias do Paper. Veja [o que usar no lugar](#plugins-to-use-instead-of-papers).
- O que os plugins guardaram em jogadores, mobs e outras entidades, chunks e blocos como baús e placas continua salvo com eles: os `BukkitValues`, `ChunkBukkitValues` e `PublicBukkitValues` do Paper. Plugins [convertidos de Java](configuration.md#plugins-converted-from-java) leem isso. O que eles mudam fica em `plugins-data/bukkit/`, e no caso dos blocos, no mundo. Se o mundo voltar para o Paper, os plugins de lá encontram o que o Paper salvou por último.
- Um mundo do Paper 26.4.1 abre como está. O Paper guarda a semente, as regras do jogo, o clima, o horário, o vendedor ambulante e as funções agendadas na pasta de cada dimensão, e o Calcite usa os do Overworld para o mundo inteiro. Os arquivos do Paper ficam como estão.
- Um plugin [convertido de Java](configuration.md#plugins-converted-from-java) volta a encontrar o que salvou para cada mundo, como as homes. Ele recebe o UUID de cada mundo do arquivo `data/paper/metadata.dat` do Paper, na pasta da dimensão, então copie esse arquivo também.
- O Paper anterior à 26.1 guarda o Nether e o End fora da pasta do mundo. Antes de o Calcite abrir o mundo pela primeira vez, copie `world_nether/DIM-1` e `world_the_end/DIM1` para dentro da pasta do mundo, como `DIM-1` e `DIM1`. Sem eles, o Calcite cria um Nether e um End novos.
- Se o Calcite já abriu um mundo assim e ninguém entrou no Nether e no End novos, pare o servidor e copie as pastas `region`, `entities` e `poi`, as que existirem, de `world_nether/DIM-1` para `world/dimensions/minecraft/the_nether` e de `world_the_end/DIM1` para `world/dimensions/minecraft/the_end`. Assim, os chunks com carregamento forçado e as bordas do mundo não vêm junto.

### De volta ao vanilla ou ao Paper {#back-to-vanilla-or-paper}

1. Pare o Calcite com `stop`. Se ele sofreu um crash, inicie de novo e depois pare, porque é ao iniciar que ele devolve ao mundo os últimos momentos antes do crash.
2. Copie a pasta inteira dele para um lugar seguro.
3. Copie a pasta do mundo para o outro servidor, no lugar do mundo que está lá. Esse servidor precisa rodar a mesma versão do Minecraft que o Calcite ou uma mais nova.

Os blocos que os plugins do Calcite adicionaram somem lá.

Um mundo que veio do Paper 26.4.1 continua lá com as regras do jogo, a hora, o clima e as funções agendadas que o Paper salvou por último. O que mudou nisso no Calcite não vai junto.

### Mundos mais antigos {#older-worlds}

O Calcite atualiza um mundo de uma versão mais antiga como o vanilla atualiza, com as correções do vanilla a partir da 1.9; como o vanilla, ele lê qualquer coisa mais antiga como se fosse da 1.9. Um mundo ainda no formato McRegion, de antes da 1.2, não é aberto. Depois de atualizado, um mundo não abre mais na versão antiga.

## Plugins para usar no lugar dos do Paper {#plugins-to-use-instead-of-papers}

Plugins de Bukkit, Spigot e Paper não rodam no Calcite. Os da tabela fazem o mesmo trabalho, ou parte dele. Instale um com `/plugin install` e o nome da tabela, e depois use `/restart` ([Instalar plugins](installing-plugins.md)).

| No Paper | No Calcite | O que faz |
| --- | --- | --- |
| Chunky | Embutido: [`/pregen`](../pregen.md) | Gera chunks antes que os jogadores cheguem lá, com os subcomandos do Chunky |
| spark | Embutido: [`/profile`](profiling.md) | Mostra o que consome o tempo quando o servidor está com lag |
| Anti-xray do Paper, Orebfuscator | Embutido: [`hide-ores`](configuration.md#anti-xray) | Esconde minérios e baús dos jogadores até que possam vê-los |
| EssentialsX | [`calcentials`](https://calcitemc.com/pt/plugins/calcentials) | Casas, warps, spawn, `/back`, pedidos de teleporte, correio, dinheiro, kits, prisões, silenciar e AFK |
| LuckPerms | [`luxperms`](https://calcitemc.com/pt/plugins/luxperms) | Cargos, permissões, prefixos e sufixos, no jogo ou em um editor web. Importa o que o LuckPerms exporta. Precisa do Calcite 1.2 |
| WorldEdit | [`caledit`](https://calcitemc.com/pt/plugins/caledit) | Seleciona, coloca, substitui, copia, cola e desfaz, com pincéis e os arquivos `.schem` do WorldEdit. Os comandos têm uma barra só: `/set`, não `//set` |
| ViaVersion, ViaBackwards | [`refract`](https://calcitemc.com/pt/plugins/refract) | Permite a entrada de jogadores com a Java Edition 1.8 e mais novas |
| Geyser, Floodgate | [`bedrock`](https://calcitemc.com/pt/plugins/bedrock), [`bedrock_identity`](https://calcitemc.com/pt/plugins/bedrock_identity) | Permite a entrada de jogadores do Bedrock. O servidor precisa do Java 21 para isso, no Windows ou no Linux com um processador x86-64. É uma versão prévia e precisa de `hot-restart=false` em `calcite.properties` |
| dynmap, BlueMap, squaremap | [`atlas`](https://calcitemc.com/pt/plugins/atlas) | Um mapa do mundo com os jogadores, em um navegador no próprio computador do servidor |
| dynmap, BlueMap, squaremap | [`sunstone`](https://calcitemc.com/pt/plugins/sunstone) | Um mapa 3D no navegador, no endereço por onde os jogadores entram. Precisa do Calcite 1.2 |
| AuctionHouse, QuickShop | [`mercato`](https://calcitemc.com/pt/plugins/mercato) | Leilões, lojas em baús e trocas entre jogadores |
| PlaceholderAPI | [`placeholderapi`](https://calcitemc.com/pt/plugins/placeholderapi) | Marcadores como `%player_name%` para os plugins do Calcite. Expansões feitas para o Paper não funcionam |
| SkinsRestorer | [`calskins`](https://calcitemc.com/pt/plugins/calskins) | Muda as skins dos jogadores |
| Plugins que guardam em um túmulo os itens de quem morreu | [`universal_graves`](https://calcitemc.com/pt/plugins/universal_graves) | Guarda os itens e o XP em um túmulo onde o jogador morreu |
| GriefPrevention | [`chunkclaim`](https://calcitemc.com/pt/plugins/chunkclaim) | Permite que os jogadores reivindiquem chunks, para que outros não construam ali. Só no Windows |
| DecentHolograms, FancyHolograms | [`fancyholograms`](https://calcitemc.com/pt/plugins/fancyholograms) | Textos, itens e blocos flutuantes. Só no Windows |
| Citizens, FancyNpcs | [`fancynpcs`](https://calcitemc.com/pt/plugins/fancynpcs) | Personagens que ficam no mundo e executam comandos quando alguém clica neles. Só no Windows |
| InvSee++ | [`invseeplusplus`](https://calcitemc.com/pt/plugins/invseeplusplus) | Abre o inventário e o baú do Ender de outro jogador. Só no Windows |
| TAB, MiniMOTD | [`tabmotd`](https://calcitemc.com/pt/plugins/tabmotd) | Texto acima e abaixo da lista de jogadores, e o texto do servidor na lista de servidores. Só no Windows |

A loja não tem plugin para regiões protegidas (como o WorldGuard), um registro de mudanças de blocos que possa ser revertido (CoreProtect) nem mais mundos (Multiverse).

[Software para servidor de Minecraft](https://calcitemc.com/pt/minecraft-server-software) compara o Calcite com o Paper e outros servidores.

## Como é conferido {#how-its-checked}

O Calcite tem paridade completa com o vanilla, até o último bit, em tudo o que um jogador, uma farm ou um datapack consiga notar. As exceções são as [diferenças deliberadas](#deliberate-differences) abaixo, como os bugs e exploits do vanilla, que ele corrige e lista.

Um banco de testes oráculo (*oracle rig*) roda as mesmas entradas no código do servidor do vanilla e no do Calcite e compara os resultados bit a bit: floats como bits puros, então passar perto já é falha. Os resultados do vanilla são gravados uma vez e os hashes deles são commitados, e o Calcite é avaliado contra eles a cada mudança. O rig cobre, entre outras coisas:

- **Geração de mundo.** O Overworld, o Nether e o End passam nas suítes de geração de mundo na grade de seeds do rig, bloco a bloco. Com Terralith e Terratonic, cada um dos 264 chunks amostrados tem o que o vanilla deve ter; os blocos que diferem são os decididos pela ordem em que os chunks são decorados, algo que o vanilla também não fixa.
- **Iluminação.** Todo bloco recebe o mesmo nível de luz do vanilla, de 0 a 15, em qualquer carga de trabalho.
- **Simulação e jogabilidade.** Mais de mil sessões de bots de protocolo executam jogabilidade de sobrevivência, redstone, fluidos, mobs e IA, combate, crafting, trocas, encantamento, raids, chefes, conquistas, comandos e datapacks tanto no vanilla quanto no Calcite, comparando cada pacote, rastro de entidades e sorteio aleatório.
- **O protocolo.** Login, configuração e jogo batem com o vanilla pacote a pacote, e o próprio cliente da Mojang entra, anda, conversa e viaja entre dimensões.
- **Saves.** Um mundo criado pelo vanilla, carregado e salvo pelo Calcite, é lido de volta no vanilla.
- **Lockstep.** Uma sessão gravada em várias threads e reproduzida em uma dá os mesmos pacotes e linhas.

Como o rig funciona e como rodá-lo está no [README dele](../../../../../rig/README.md).

## Datapacks {#data-packs}

Os datapacks de um mundo, na pasta `datapacks` dele, são carregados como o vanilla carrega, com overlays e filtros, e datapacks de geração de mundo como Terralith e Terratonic geram como no vanilla. Os dados do vanilla vêm do jar do cliente da Mojang, lido de um jogo instalado ou baixado na primeira vez; o Calcite não contém código nem assets da Mojang.

## Diferenças deliberadas {#deliberate-differences}

O Calcite tem paridade completa com o vanilla. O que muda de propósito está na lista abaixo. Quase tudo tem a ver com segurança, falhas, salvamento, logs e o sistema em que o servidor roda, e nada na lista muda a redstone, o combate ou a IA dos mobs. Qualquer outra diferença é um bug, então [avise a gente](https://github.com/ellipog/calcite/issues/new?template=parity.yml).

### O que muda no jogo {#what-changes-in-the-game}

Estas diferenças podem mudar algo no próprio jogo:

| O que | Padrão | Para ficar como no vanilla |
| --- | --- | --- |
| A geração natural de mobs, os ticks aleatórios (como o crescimento das plantações), a chuva e a neve rodam em várias threads quando os jogadores estão longe uns dos outros. As regras são as do vanilla, mas os sorteios dão outros resultados, e cada área conta sozinha o limite de mobs durante um tick, então pode haver mais mobs do que ele permite. Veja [geração de mobs](../../../../../rig/differences/split-natural-spawning.md), [ticks aleatórios](../../../../../rig/differences/split-random-ticks.md) e [áreas cheias](../../../../../rig/differences/split-hot-regions.md) | Ligado com 3 processadores ou mais | `parallel-regions=false` |
| Os chunks [carregam e são enviados mais rápido](../../../../../rig/differences/chunk-sending.md), então um deles pode começar a funcionar antes ou depois | Ligado | `player-chunk-loads=4`, `chunk-send-cap=64`, `chunk-send-boost=1` e `chunk-send-batches=1` |
| O `/locate` encontra a [estrutura](../../../../../rig/differences/locate-nearest.md), o [bioma](../../../../../rig/differences/locate-biome-nearest.md) ou o [ponto de interesse](../../../../../rig/differences/locate-poi-anywhere.md) mais próximo a qualquer distância e em outras dimensões. Os olhos de ender e os golfinhos procuram como no vanilla | Ligado | Sem opção |
| A tampa de um baú [não fica invertida](../../../../../rig/differences/container-viewers.md) depois que um jogador com ele aberto é teletransportado | Ligado | Sem opção |
| Um jogador rápido, por exemplo com correnteza, [não é puxado de volta](../../../../../rig/differences/moves-after-hitch.md) quando seus movimentos chegam juntos depois de uma travada, e o log avisa menos sobre movimentos rápidos demais | Ligado | `late-move-ticks=0` confere os movimentos como o vanilla |
| Um jogador na 1.12.2 ou anterior que um plugin deixa entrar [tem mais tempo para responder](../../../../../rig/differences/resource-pack-load-seconds.md) enquanto carrega um pacote de recursos, antes que o servidor o desconecte | Ligado | `resource-pack-load-seconds=0` |
| Quando muita TNT explode de uma vez, [ela pode ser dividida em vários ticks](../../../../../rig/differences/tnt-max-tick-time.md) | Desligado | `tnt-max-tick-time=0`, o padrão |
| Em pilhas de carrinhos e barcos, [cada um pode empurrar menos dos outros](../../../../../rig/differences/vehicle-crowd-limit.md) | Desligado | `vehicle-crowd-limit=0`, o padrão |
| Quando muitos blocos caem de uma vez, [eles podem esperar a vez](../../../../../rig/differences/falling-block-limit.md) | Desligado | `falling-block-limit=0`, o padrão |
| Jogadores na 1.19.2 e anteriores que um plugin deixa entrar [podem usar o chat sem assinar](../../../../../rig/differences/unsigned-chat-for-older-versions.md) mesmo com o chat seguro exigido | Desligado | `unsigned-chat-for-older-versions=false`, o padrão |

As opções ficam em `calcite.properties`. Reinicie o servidor depois de mudá-las. Onde árvores, minérios ou estruturas de chunks vizinhos se sobrepõem, os blocos [também podem variar](../../../../../rig/differences/chunk-generation-pipeline.md), como entre dois servidores vanilla com a mesma seed.

### A lista completa {#the-whole-list}

Cada ponto em que o Calcite pretende ser diferente do vanilla está listado, com os casos do rig que o cobrem, para que uma correção nunca esconda uma falha e uma falha nunca passe por correção. Cada diferença é um `bug` do vanilla que o Calcite corrige, um `exploit` que ele fecha, uma `feature` em que o Calcite faz mais que o vanilla, o Calcite dizendo quem ele é (`identity`), um atalho que os jogadores não percebem, mas o rig sim (`performance`), ou o vanilla dependendo da sua JVM ou do sistema (`platform`).

<!-- differences -->

A lista, com os casos de cada diferença, está em [`rig/differences/`](../../../../../rig/differences/README.md).
