---
title: Como pré-gerar chunks
description: Pré-gere os chunks de um mundo de Minecraft com /pregen antes que os jogadores o explorem, para que não esperem por terreno novo. Tem os subcomandos do mod Chunky.
---

# Como pré-gerar chunks

O Calcite pode gerar com antecedência os chunks de uma área, como o mod Chunky faz, para que os jogadores que forem explorar ali nunca esperem pela geração de mundo. Ele já vem embutido: não há nada para instalar. O comando é `/pregen`, com os subcomandos do Chunky, então o que você já conhece continua valendo. Só o console e os operadores de nível 4 podem usar, porque ele pode deixar todas as threads do gerador ocupadas por horas.

## Início rápido {#quick-start}

```
pregen radius 5000
pregen start
```

Isso gera todos os chunks em um quadrado a até 5000 blocos de 0, 0, na dimensão em que você está, ou no Overworld, se for pelo console. O console informa o andamento a cada 5 segundos, e o dashboard mostra até onde já chegou e a que velocidade:

```
Pré-geração minecraft:overworld: 36466 de 62500 chunks (58,35%), 2071 por segundo, 19 s decorridos, 13 s restantes, em 63, 30
Pré-geração de minecraft:overworld concluída: 62500 chunks em 31 s, 1956 por segundo
```

## Escolhendo o que gerar {#choosing-what-to-generate}

Cada jogador, e também o console, tem uma seleção própria. Ela começa no padrão do Chunky: um quadrado de 500 blocos ao redor de 0, 0, região por região. A de um jogador é esquecida quando ele sai. Estes comandos a alteram, e o próximo `pregen start` a usa:

| Comando | O que faz |
| --- | --- |
| `pregen dimension <dimension>` | A dimensão, como `minecraft:the_nether`. O `pregen world <dimension>` do Chunky também funciona. Enquanto não for definida, vale a dimensão em que você está. |
| `pregen center [<x> <z>]` | O centro, em blocos. Sem `x` e `z`, é onde você está. |
| `pregen spawn` | O centro no spawn do mundo. |
| `pregen radius <radius> [<radius_z>]` | O raio, em blocos. Retângulos e elipses podem ter um raio diferente ao longo de `z`. |
| `pregen shape <shape>` | `square`, `rectangle`, `circle`, `ellipse`, `diamond`, `triangle`, `pentagon`, `hexagon` ou `star`. A primeira ponta de um triângulo, pentágono, hexágono ou estrela fica no norte. |
| `pregen pattern <pattern>` | A ordem em que os chunks são gerados: `region`, os 32 × 32 chunks de um arquivo de região por vez, que escreve cada arquivo de uma só vez e é o mais rápido; `concentric`, anéis quadrados a partir do centro; `spiral`, uma espiral para fora a partir dele; ou `loop`, linha por linha. |
| `pregen worldborder` | Um quadrado do tamanho da maior borda do mundo possível, de 29,999,984 blocos ao redor de 0, 0, seja qual for a borda definida no mundo. |
| `pregen selection` | Diz qual é a seleção atual e quantos chunks ela tem. |

Um chunk faz parte da área quando o meio dele está dentro da forma.

## Tarefas em execução {#running-tasks}

| Comando | O que faz |
| --- | --- |
| `pregen start` | Começa a gerar a seleção. Cada dimensão pode ter uma tarefa por vez. |
| `pregen pause` | Pausa todas as tarefas. Os chunks em andamento terminam antes. |
| `pregen continue` | Retoma todas as tarefas pausadas. |
| `pregen cancel` | Cancela todas as tarefas. |
| `pregen progress` | Mostra como está cada tarefa. |
| `pregen quiet <seconds>` | De quanto em quanto tempo o console recebe o andamento das tarefas: a cada 5 segundos, até você definir outro valor. |
| `pregen silent` | Desliga essas linhas de progresso, ou liga de novo, e também as do chat do jogador que iniciou uma tarefa. Início, término, pausa e cancelamento continuam sendo informados. |

O jogador que iniciou uma tarefa recebe um aviso no chat a cada décimo concluído e quando ela termina. Os operadores são avisados quando uma tarefa começa, pausa, continua ou é cancelada, como o vanilla avisa sobre outros comandos.

## Como funciona {#how-it-works}

Uma tarefa segura até 1024 chunks ao mesmo tempo ou, sem ninguém online, 64 para cada thread do gerador, de 192 a 1536. Ela carrega cada um com um ticket próprio e o solta quando o chunk está totalmente gerado e iluminado. Depois o chunk é salvo e descarregado, então a memória fica estável, por maior que seja a área. Um chunk que já está salvo como totalmente gerado é lido, não gerado de novo.

As tarefas sobrevivem a reinícios e crashes. O progresso de cada uma é salvo em `data/calcite/pregen.dat`, no mundo: quando ela começa, pausa, continua, é cancelada ou termina, a cada 30 segundos enquanto roda e a cada save do mundo. Quando o servidor inicia, cada tarefa continua de onde estava, pausada se estava pausada. Os chunks em que ela trabalhava quando parou são gerados de novo ou lidos.

Se um plugin que gera os chunks de uma dimensão for desativado, a tarefa dela pausa e avisa. Corrija o plugin, reinicie o servidor e rode `pregen continue`.

Os jogadores têm prioridade. Enquanto os chunks de um jogador estão carregando na dimensão, ao entrar ou ao viajar para terreno novo, a tarefa não inicia chunks novos, e a linha de progresso dela mostra `giving way to players`. Ela continua assim que os chunks dele chegam. Na nossa máquina de testes, um cliente real entrando com distância de renderização 32 tinha 90% dos chunks aos 2.8 s sem nenhuma pré-geração rodando e entre 3.5 e 3.7 s com uma rodando.

Um chunk pré-gerado é o chunk que um jogador andando até lá teria gerado, exceto por detalhes como minérios e manchas de granito. Eles dependem da ordem em que os chunks são gerados, como no vanilla, e podem variar onde duas pré-gerações se encontram ou onde uma foi reiniciada.

Na nossa máquina de testes, com 32 threads, o Overworld de um mundo novo é pré-gerado a cerca de 2,000 chunks por segundo: um raio de 2000 blocos, 62,500 chunks, leva 31 segundos, com o servidor usando no máximo 764 MB. A pré-geração vai tão rápido quanto o Calcite gera chunks, então com mais núcleos fica mais rápida. `chunk-workers` em calcite.properties define quantas threads geram chunks.

A [calculadora de pré-geração](https://calcitemc.com/pt/pregeneration-calculator) mostra os chunks, o tempo e o espaço em disco de um raio ou de uma borda do mundo.

## Com uma placa de vídeo {#with-a-graphics-card}

Uma placa de vídeo pode calcular a maior parte do terreno de cada chunk novo: a pedra, as cavernas e a água e a lava dentro delas. O processador continua cuidando dos biomas, da superfície, dos minérios, das estruturas, das plantas e da luz. Com o servidor em quatro núcleos de um Core i9-13900K, uma RTX 4090 tirou do processador de 5 a 10% do trabalho de pré-gerar o Overworld. Ela tira mais onde o terreno é uma parte maior do trabalho. O vídeo integrado simples de um processador pode ser lento demais para ajudar.

O recurso fica desligado até que `gpu-worldgen`, em calcite.properties, diga o contrário:

| `gpu-worldgen` | Quando a placa é usada |
| --- | --- |
| `off` | Nunca. É o padrão. |
| `pregen` | Enquanto o `/pregen` está em execução. Ela é liberada um minuto depois, e os chunks voltam a ser gerados no processador. |
| `always` | Em todos os chunks novos, inclusive durante o jogo. |

Para gerar um mundo antes de abrir o servidor, defina `gpu-worldgen=pregen`, inicie o servidor e execute `pregen start` no console antes que alguém entre. Depois não é preciso mudar nada: quando a tarefa termina, o servidor deixa de usar a placa.

Os chunks são os mesmos com ou sem a placa. Antes de usar uma placa, o Calcite faz com que ela calcule alguns milhares de operações e, se algum resultado for diferente do obtido no processador, não a usa. Depois disso, a placa calcula cada chunk duas vezes, e o processador também calcula os primeiros 16 e, em seguida, um a cada 16. Se dois resultados do mesmo chunk forem diferentes, a placa só volta a ser usada depois que o servidor for reiniciado, e isso aparece no log. Assim, uma placa que erra de vez em quando é descoberta antes que um chunk errado chegue ao mundo. Uma que erra do mesmo jeito nas duas vezes só é descoberta quando o processador também calcula aquele chunk, então pode haver alguns chunks errados antes disso. Nesse caso, o log informa quais arquivos de região têm chunks feitos pela placa, para que você possa gerá-los de novo. Não use uma placa instável ou com overclock exagerado.

A placa precisa de um driver com OpenCL, que no Windows vem com o driver de vídeo comum e no Linux pode ser um pacote separado, e de precisão dupla, que as da Apple não têm. O recurso já foi testado com uma placa NVIDIA e uma AMD. Quando há mais de uma, `gpu-worldgen-device` escolhe a placa por parte do nome, como `nvidia`. Na primeira vez, o driver leva alguns segundos para compilar o que executa, e até lá os chunks são gerados pelo processador.

Nada espera pela placa. Um chunk que ela não termina a tempo é gerado no processador. Se não houver placa ou driver, o servidor diz por quê e gera tudo no processador. O driver roda em um processo próprio, então, se ele travar ou falhar, o servidor continua funcionando: tenta usar a placa de novo após alguns segundos e desiste dela depois de três falhas seguidas.

Alguns chunks são sempre gerados no processador: os que ficam ao lado de chunks de uma versão mais antiga, que são mesclados com eles, e os de uma dimensão cujo pacote de dados usa algo que a placa não consegue calcular com exatidão. Com alguns pacotes de dados, a placa faz só uma parte do terreno de uma dimensão e economiza menos. Quando uma dimensão fica de fora ou é feita só em parte, o log informa isso e o motivo.
