<img src="../../assets/logo/calcite-banner.png" alt="Calcite" width="100%">

<p align="center">
  <a href="../../README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <strong>Português</strong> · <a href="README.nb.md">Norsk</a> · <a href="README.sv.md">Svenska</a>
</p>

<p align="center">
  <a href="https://calcitemc.com/discord"><img alt="Discord" src="https://img.shields.io/badge/Discord-5865F2?logo=discord&amp;logoColor=white"></a>
</p>

Um servidor de Minecraft Java Edition 26.4.1 escrito do zero em [Calx](https://calxlang.com).

## Estado atual

**Fase 7: suporte a plugins em desenvolvimento.** Os plugins nativos em Calx e os de WebAssembly executados em ambiente isolado usam a mesma API `calcite_v1`. Já é possível salvar dados, agendar tarefas, enviar mensagens e alterar o inventário dos jogadores. O trabalho continua nos eventos do jogo, na recarga de plugins sem reiniciar o servidor e no catálogo de plugins.

**As fases 0 a 6 passaram nos testes de aceitação.** Você pode entrar com o cliente vanilla no modo online e usar o chat assinado. O [banco de testes](../../rig/README.md) compara sessões gravadas com o vanilla, incluindo IA dos mobs, redstone, fluidos, combate, itens e comandos.

**Paralelismo.** A geração do mundo, a iluminação, a E/S de chunks, a codificação de pacotes, a compressão e o salvamento rodam fora da thread de simulação. O servidor ainda simula o mundo como uma única região. A simulação de várias regiões em paralelo está em desenvolvimento.

## Desempenho

Estas [medições](../../bench/README.md) foram feitas em um i9-13900K no Linux. A geração vanilla (Calcite e Pumpkin) e a iluminação rodaram no Minecraft 26.4.1; a comparação com Terralith e Terratonic e as referências em Java usaram o 26.3.

- **A geração de mundo bate com o vanilla.** O Overworld, o Nether e o End passam nas suítes de geração de mundo na grade de seeds do rig. Com Terralith e Terratonic, cada um dos 264 chunks amostrados tem o que o vanilla deve ter; os blocos que diferem são os decididos pela ordem em que os chunks são decorados, algo que o vanilla também não fixa.
- **Os mundos vão e voltam** entre o vanilla e o Calcite, e geração de mundo, iluminação e E/S de chunks dão resultados idênticos em uma thread ou em várias a partir do mesmo log de entradas.
- **Geração:** no [benchmark de geração de mundo](../../bench/README.md#worldgen-benchmark) (Linux, mediana de 3 passadas rotativas), sem datapacks no Minecraft 26.4.1, o Calcite pré-gera 599.2 chunks por segundo com o servidor inteiro rodando em uma thread, 3,720.7 em 8 e 5,538.9 em 32 (contra 128.8, 518.9 e 1,346.2 do Pumpkin no 26.4.1, e as referências Java no 26.3: 82.8, 664.6 e 1,265.4 do C2ME, 90.1, 668.2 e 796.9 do Paper, e 63.1, 229.6 e 253.0 do vanilla). Com Terralith e Terratonic no 26.3, configurado como o próprio benchmark do C2ME, o Calcite faz 239.5, 1,398.0 e 1,771.6 (contra 57.2, 442.8 e 848.7 do C2ME, 60.9, 369.3 e 398.7 do Paper, e 40.4, 86.5 e 90.2 do vanilla).
- **Um cliente real:** o cliente da Mojang entrando em um mundo novo com distância de renderização 32 recebe todos os 3,725 chunks em 3.2 s. Voando a 25 vezes a velocidade do vanilla, 269 blocos por segundo, ele tem em média 98.4% da sua visão e nunca menos de 93.6%.
- **Memória:** o servidor usa 176 MiB em repouso, 791 MiB com um jogador parado em distância de renderização 32 e, no máximo, 1,365 MiB enquanto esse jogador voa a 25×.
- **Iluminação:** é de 2.4 a 3.7 vezes mais rápida que o motor de luz do vanilla nas cargas de terreno do rig, com a mesma luz até o último nibble.

Os números de tarefa da documentação e dos commits, como CAL-163 para o Calcite e CLX-580 para o Calx, são internos. Bugs e pedidos vão para as [issues do GitHub](https://github.com/ellipog/calcite/issues). Os gates das fases estão no [plano de desenvolvimento](../PLAN.md).

## Download

Ainda não saiu nenhuma versão. Toda noite, o commit mais recente cujos testes passaram é compilado para Windows, Linux e macOS (x86-64 e ARM64): [calcitemc.com/download](https://calcitemc.com/download) ou [GitHub Releases](https://github.com/ellipog/calcite/releases) (os últimos 30 dias de builds nightly datadas, com changelogs, além de builds de manutenção para versões mais antigas do Minecraft). São builds de desenvolvimento, então faça backup do mundo antes de abrir com uma delas. No Linux, o servidor precisa de glibc e libcurl com certificados CA, que as imagens mínimas de contêiner não trazem ([o que instalar](../guide/start.md#download-a-nightly)). [Primeiros passos](../guide/start.md) explica como iniciar uma delas ou como compilar você mesmo.

## Documentação

- [Rodando o Calcite](../guide/README.md): como compilar e iniciar um servidor, as configurações, proxies, o console, gravação e como mover mundos
- [Docker e painéis de hospedagem](pt-BR/docs/guide/docker.md): a imagem, o Docker Compose e os eggs do Pterodactyl e do Pelican
- [Plano de desenvolvimento](../PLAN.md): fases, tarefas e gates
- [Registro de decisões](../decisions.md): tudo o que está decidido e por quê
- [Pré-geração de chunks](../pregen.md): `/pregen`, o Chunky embutido
- [Crie seu primeiro plugin em Calx](pt-BR/docs/plugins/first-plugin.md) · [Empacote um plugin](pt-BR/docs/plugins/packaging.md) · [Referência da API](../plugins/api/README.md)
- [Código-fonte](../../src/README.md): os módulos do Calcite em Calx e seus testes
- [Oracle rig](../../rig/README.md): como o Calcite é conferido com o vanilla, bit a bit
- [Benchmarks](../../bench/README.md): o servidor cronometrado com 100 jogadores, por commit; a geração de um mundo, com Terralith e Terratonic ao lado de vanilla, Paper e C2ME, e sem eles ao lado de Pumpkin, vanilla, Paper e C2ME; o cliente da Mojang entrando e voando, com a memória do servidor; e o motor de luz contra o do vanilla
- [Gerador de dados e tabelas](../../oracle/datagen/README.md): as tabelas que o codegen do Calcite lê, geradas a partir do jar
- [Site](../../site/README.md): o site público e o guia da marca, gerados a partir dos arquivos acima

## Licença

O Calcite é código aberto sob a [Licença MIT](../../LICENSE).

A API de plugins e os plugins de exemplo são MIT, então os plugins podem usar qualquer licença. O Calx, a linguagem em que o Calcite é escrito, também é MIT. [NOTICE](../../NOTICE) lista tudo o que está sob outras licenças, e [CONTRIBUTING](../../CONTRIBUTING.md) explica como funcionam as contribuições.

O Calcite não contém código nem assets da Mojang. Ele lê os dados do vanilla do jar oficial do cliente da Mojang: da cópia do jogo, se estiver instalado, ou então baixando só a parte do jar que guarda os dados, na primeira vez que inicia.
