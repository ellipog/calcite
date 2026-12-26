---
title: Mundos e vanilla
description: Conferência de paridade com o vanilla, diferenças intencionais e migração de mundos.
---

# Mundos e vanilla

O Calcite quer fazer o que o vanilla faz, até o último bit, em tudo o que um jogador, uma farm ou um datapack consiga notar. As exceções são os bugs e exploits do vanilla, que ele corrige e lista.

## Como é conferido {#how-its-checked}

Um banco de testes oráculo (*oracle rig*) roda as mesmas entradas no código do servidor do vanilla e no do Calcite e compara os resultados bit a bit: floats como bits puros, então passar perto já é falha. Os resultados do vanilla são gravados uma vez e os hashes deles são commitados, e o Calcite é avaliado contra eles a cada mudança. O rig cobre, entre outras coisas:

- **Geração de mundo.** O Overworld, o Nether e o End passam nas suítes de geração de mundo na grade de seeds do rig, bloco a bloco. Com Terralith e Terratonic, cada um dos 264 chunks amostrados tem o que o vanilla deve ter; os blocos que diferem são os decididos pela ordem em que os chunks são decorados, algo que o vanilla também não fixa.
- **Iluminação.** Todo bloco recebe o mesmo nível de luz do vanilla, de 0 a 15, em qualquer carga de trabalho.
- **O protocolo.** As suítes de login e de configuração batem com o vanilla pacote a pacote, e o próprio cliente da Mojang entra, anda e conversa.
- **Saves.** Um mundo criado pelo vanilla, carregado e salvo pelo Calcite, é lido de volta no vanilla.
- **Lockstep.** Uma sessão gravada em várias threads e reproduzida em uma dá os mesmos pacotes e linhas.

Como o rig funciona e como rodá-lo está no [README dele](../../../../../rig/README.md).

## Movendo um mundo {#moving-a-world}

O Calcite lê e escreve o formato do vanilla, com os arquivos de região, o `level.dat`, os dados dos jogadores e o resto, então um mundo pode ir do vanilla ou do Paper para o Calcite e voltar.

### Para o Calcite {#to-calcite}

1. Pare o servidor antigo e copie a pasta inteira dele para um lugar seguro.
2. [Instale o Calcite](start.md) em uma pasta nova, inicie uma vez e pare.
3. Apague o mundo novo, `world` na pasta do Calcite, e copie o antigo para o lugar dele. Se ele tiver outro nome, coloque esse nome em `level-name`, no `server.properties`.
4. Para manter as configurações e as listas de jogadores, copie também `server.properties`, `ops.json`, `whitelist.json`, `banned-players.json` e `banned-ips.json`.
5. Inicie o Calcite.

Se você instalou como root no Linux, ou usa Docker, os arquivos copiados precisam pertencer ao usuário que roda o servidor: `calcite` com o instalador, uid 1000 na [imagem Docker](docker.md#data).

Vindo do Paper:

- Os plugins do Paper, os dados deles e as configurações próprias do Paper não funcionam no Calcite.
- Um mundo do Paper 26.4.1 abre como está. O Paper guarda a semente, as regras do jogo, o clima, o horário, o vendedor ambulante e as funções agendadas na pasta de cada dimensão, e o Calcite usa os do Overworld para o mundo inteiro. Os arquivos do Paper ficam como estão.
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

## Datapacks {#data-packs}

Os datapacks de um mundo, na pasta `datapacks` dele, são carregados como o vanilla carrega, com overlays e filtros, e datapacks de geração de mundo como Terralith e Terratonic geram como no vanilla. Os dados do vanilla vêm do jar do cliente da Mojang, lido de um jogo instalado ou baixado na primeira vez; o Calcite não contém código nem assets da Mojang.

## Diferenças deliberadas {#deliberate-differences}

Cada ponto em que o Calcite pretende ser diferente do vanilla está listado, com os casos do rig que o cobrem, para que uma correção nunca esconda uma falha e uma falha nunca passe por correção. Cada diferença é um `bug` do vanilla que o Calcite corrige, um `exploit` que ele fecha, uma `feature` em que o Calcite faz mais que o vanilla, o Calcite dizendo quem ele é (`identity`), um atalho que os jogadores não percebem, mas o rig sim (`performance`), ou o vanilla dependendo da sua JVM ou do sistema (`platform`).

<!-- differences -->

A lista, com os casos de cada diferença, está em [`rig/differences/`](../../../../../rig/differences/README.md).
