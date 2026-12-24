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

Os mundos vão e voltam: o Calcite lê e escreve o formato do vanilla, com os arquivos de região, o `level.dat`, os dados dos jogadores e o resto, então um mundo pode ir do vanilla para o Calcite e voltar. Mantenha um backup mesmo assim: o Calcite ainda não tem versão final.

Um mundo do Paper 26.4.1 abre como está. O Paper guarda a semente, as regras do jogo, o clima, o horário, o vendedor ambulante e as funções agendadas na pasta de cada dimensão, e o Calcite usa os do Overworld para o mundo inteiro. Os arquivos do Paper ficam como estão.

O Calcite atualiza um mundo de uma versão mais antiga como o vanilla atualiza, com as correções do vanilla a partir da 1.9; como o vanilla, ele lê qualquer coisa mais antiga como se fosse da 1.9. Um mundo ainda no formato McRegion, de antes da 1.2, não é aberto.

## Datapacks {#data-packs}

Os datapacks de um mundo, na pasta `datapacks` dele, são carregados como o vanilla carrega, com overlays e filtros, e datapacks de geração de mundo como Terralith e Terratonic geram como no vanilla. Os dados do vanilla vêm do jar do cliente da Mojang, lido de um jogo instalado ou baixado na primeira vez; o Calcite não contém código nem assets da Mojang.

## Diferenças deliberadas {#deliberate-differences}

Cada ponto em que o Calcite pretende ser diferente do vanilla está listado, com os casos do rig que o cobrem, para que uma correção nunca esconda uma falha e uma falha nunca passe por correção. Cada diferença é um `bug` do vanilla que o Calcite corrige, um `exploit` que ele fecha, uma `feature` em que o Calcite faz mais que o vanilla, o Calcite dizendo quem ele é (`identity`), um atalho que os jogadores não percebem, mas o rig sim (`performance`), ou o vanilla dependendo da sua JVM ou do sistema (`platform`).

<!-- differences -->

A lista, com os casos de cada diferença, está em [`rig/differences/`](../../../../../rig/differences/README.md).
