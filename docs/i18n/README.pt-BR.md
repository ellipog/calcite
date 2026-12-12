<img src="../../assets/logo/calcite-banner.png" alt="Calcite" width="100%">

<p align="center">
  <a href="../../README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <strong>Português</strong>
</p>

<p align="center">
  <a href="https://calcitemc.com/discord"><img alt="Discord" src="https://img.shields.io/badge/Discord-5865F2?logo=discord&amp;logoColor=white"></a>
</p>

Um servidor de Minecraft Java Edition escrito do zero em [Calx](https://calxlang.com).

Objetivos:

- **Desenvolvimento de plugins.** Plugins nativos em Calx em velocidade máxima e addons WASM em sandbox, ambos construídos sobre uma única API de host documentada.
- **Desempenho.** Geração de mundo, iluminação, E/S de chunks, codificação de pacotes, compressão e salvamento rodam em vários núcleos fora da thread de tick, com o mesmo resultado em 1 thread ou em 32. O tick de simulação ainda roda em uma única thread; regiões paralelas em sincronia estão planejadas.
- **Paridade com o vanilla.** A geração de mundo bate bloco a bloco e o comportamento é igual ao do vanilla, conferido bit a bit por um banco de testes oráculo (*oracle rig*). Bugs e exploits são corrigidos e listados.

Status: as fases 0 a 5 passaram pelos seus gates, e a fase 6, simulação, está em andamento: mobs e seus cérebros, redstone, fluidos, combate, usos de itens, os sistemas globais do mundo e os comandos do vanilla, cada um comparado com o vanilla nas sessões do rig. Antes da fase 5 vieram o design, o rig, as tabelas de dados geradas a partir do jar do vanilla, o núcleo do compilador Calx e o protocolo: o cliente oficial da Mojang entra em modo online, anda e conversa com chat assinado, as suítes de login e de configuração batem pacote a pacote com o vanilla, e uma sessão gravada é reproduzida com exatidão. O Calx roda o benchmark do loop de ticks da fase 3 em cerca de 0.7× do tempo da sua referência em Rust ([resultados](https://github.com/ellipog/calx#performance)).

A fase 5 construiu o mundo: chunks, armazenamento, regiões e geração de mundo. Na máquina de referência dos [benchmarks](../../bench/README.md), um i9-13900K:

- **A geração de mundo bate com o vanilla.** O Overworld, o Nether e o End passam nas suítes de geração de mundo na grade de seeds do rig. Com Terralith e Terratonic, cada um dos 264 chunks amostrados tem o que o vanilla deve ter; os blocos que diferem são os decididos pela ordem em que os chunks são decorados, algo que o vanilla também não fixa.
- **Os mundos vão e voltam** entre o vanilla e o Calcite, e geração de mundo, iluminação e E/S de chunks dão resultados idênticos em uma thread ou em várias a partir do mesmo log de entradas.
- **Geração:** no [benchmark de geração de mundo](../../bench/README.md#worldgen-benchmark) (Minecraft 26.3 no Linux, mediana de 3 passadas rotativas), com Terralith e Terratonic, configurado como o próprio benchmark do C2ME, o Calcite pré-gera 239.5 chunks por segundo com o servidor inteiro rodando em uma thread, 1,398.0 em 8 e 1,771.6 em 32. Na mesma máquina, o C2ME faz 57.2, 442.8 e 848.7, o Paper 60.9, 369.3 e 398.7, e o vanilla 40.4, 86.5 e 90.2. Sem os datapacks, o Calcite faz 484.9 chunks por segundo em uma thread e 3,824.4 em 32 (contra 82.8 e 1,265.4 do C2ME, 90.1 e 796.9 do Paper, e 63.1 e 253.0 do vanilla).
- **Um cliente real:** o cliente da Mojang entrando em um mundo novo com distância de renderização 32 recebe todos os 3,725 chunks em 3.2 s. Voando a 25 vezes a velocidade do vanilla, 269 blocos por segundo, ele tem em média 98.4% da sua visão e nunca menos de 93.6%.
- **Memória:** o servidor usa 176 MiB em repouso, 791 MiB com um jogador parado em distância de renderização 32 e, no máximo, 1,365 MiB enquanto esse jogador voa a 25×.
- **Iluminação:** é de 1.4 a 1.6 vezes mais rápida que o motor de luz do vanilla nas cargas de terreno do rig, com a mesma luz até o último nibble.

Quadro do Acta: aaen-studios/calcite ([abrir](https://acta.aaenz.no/aaen-studios/calcite)). O Calx tem seu próprio quadro, aaen-studios/clx ([abrir](https://acta.aaenz.no/aaen-studios/clx)). Os gates das fases ficam aqui.

## Download

Ainda não saiu nenhuma versão. Toda noite, o commit mais recente cujos testes passaram é compilado para Windows, Linux e macOS (x86-64 e ARM64): [calcitemc.com/download](https://calcitemc.com/download) ou [GitHub Releases](https://github.com/ellipog/calcite/releases) (os últimos 30 dias de builds nightly datadas, com changelogs, além de builds de manutenção para versões mais antigas do Minecraft). São builds de desenvolvimento, então faça backup do mundo antes de abrir com uma delas. No Linux, o servidor precisa de glibc e libcurl com certificados CA, que as imagens mínimas de contêiner não trazem ([o que instalar](../guide/start.md#download-a-nightly)). [Primeiros passos](../guide/start.md) explica como iniciar uma delas ou como compilar você mesmo.

## Documentação

- [Rodando o Calcite](../guide/README.md): como compilar e iniciar um servidor, as configurações, proxies, o console, gravação e como mover mundos
- [Plano de desenvolvimento](../PLAN.md): fases, tarefas e gates
- [Registro de decisões](../decisions.md): tudo o que está decidido e por quê
- [Pré-geração de chunks](../pregen.md): `/pregen`, o Chunky embutido
- [Rascunho da API de host](../../plugins/api/HOST_API.md): o contrato dos plugins
- [Código-fonte](../../src/README.md): os módulos do Calcite em Calx e seus testes
- [Oracle rig](../../rig/README.md): como o Calcite é conferido com o vanilla, bit a bit
- [Benchmarks](../../bench/README.md): o servidor cronometrado com 100 jogadores, por commit; a geração de um mundo, com Terralith e Terratonic ao lado de vanilla, Paper e C2ME, e sem eles; o cliente da Mojang entrando e voando, com a memória do servidor; e o motor de luz contra o do vanilla
- [Gerador de dados e tabelas](../../oracle/datagen/README.md): as tabelas que o codegen do Calcite lê, geradas a partir do jar
- [Site](../../site/README.md): o site público e o guia da marca, gerados a partir dos arquivos acima

## Licença

O Calcite é código aberto sob a [Licença MIT](../../LICENSE).

A API de plugins e os plugins de exemplo são MIT, então os plugins podem usar qualquer licença. O Calx, a linguagem em que o Calcite é escrito, também é MIT. [NOTICE](../../NOTICE) lista tudo o que está sob outras licenças, e [CONTRIBUTING](../../CONTRIBUTING.md) explica como funcionam as contribuições.

O Calcite não contém código nem assets da Mojang. Ele lê os dados do vanilla do jar oficial do cliente da Mojang: da cópia do jogo, se estiver instalado, ou então baixando só a parte do jar que guarda os dados, na primeira vez que inicia.
