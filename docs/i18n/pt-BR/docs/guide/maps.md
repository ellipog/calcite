---
title: Mapas de mundos e geradores
description: Desenhe um mundo salvo ou o terreno de um gerador em um PNG, visto de cima, em corte ou em 3D, confira se um gerador cria os mesmos chunks todas as vezes e compare as imagens no CI.
---

# Mapas de mundos e geradores

Três comandos mostram terreno sem iniciar um servidor nem o jogo:

| Comando | O que faz |
| --- | --- |
| `calcite --render WORLD` | Desenha um mundo salvo. |
| `calcite --render-generator PLUGIN` | Desenha o terreno que o gerador de um plugin cria. |
| `calcite --check-generator PLUGIN` | Cria os mesmos chunks várias vezes e diz se saíram iguais. |

`vanilla` no lugar de `PLUGIN` é o gerador do próprio jogo. As imagens são arquivos PNG na pasta atual, a menos que `--out` diga outra coisa.

![Mapa de 512 × 512 blocos de terreno vanilla, visto de cima](../../../../guide/images/map.png)

```sh
./calcite --render-generator vanilla --seed 5
```

```text
1024 chunks de minecraft:overworld desenhados, de -256, -256 a 255, 255, em vanilla-blocks.png (512 × 512 pixels)
```

## Desenhar um mundo salvo {#draw-a-saved-world}

Informe a pasta do mundo:

```sh
./calcite --render world
```

Isso desenha tudo o que está salvo do Overworld, visto de cima e com o norte no topo. Só o mundo é necessário: nada de EULA, plugins ou arquivos do jogo.

- **Ele desenha o que está salvo.** Se o servidor estiver rodando, execute antes `save-all flush` no console dele. O mundo pode continuar aberto enquanto é desenhado.
- **Ele só lê.** Os chunks salvos por uma versão mais antiga são atualizados para a imagem, e nada muda no mundo.
- **O que não dá para desenhar fica transparente:** chunks que não existem ou não estão prontos, que não podem ser lidos ou que uma versão mais recente salvou. Os dois últimos são contados no que ele imprime. Um chunk que o servidor esteja escrevendo naquele momento pode ser um deles, então desenhe de novo se houver algum.

## Desenhar um gerador {#draw-a-generator}

`PLUGIN` pode ser:

- um arquivo `.calcite` pronto;
- uma pasta que `calcite --pack-plugin` aceite;
- um arquivo `.wasm` com o manifesto ao lado;
- a pasta com o código-fonte do plugin.

```sh
./calcite --render-generator my_generator --seed 5 --area -512,-512,511,511
```

O plugin é copiado antes de ser carregado, então nada muda na pasta dele. Um plugin sem WebAssembly é compilado a partir do código-fonte. Para isso é preciso ter o Calx e o SDK, que é procurado onde o `calx.toml` do plugin indicar, ao lado da pasta dele ou em `plugins/sdk`. Depois, o código do plugin roda na sua máquina sem isolamento, então só indique um em que você confie. Como em um servidor, uma biblioteca nativa já compilada não consegue gerar terreno: veja [Geração de mundo](../plugins/worldgen.md#when-it-runs).

Os chunks são criados como o `/pregen` os cria, em uma pasta temporária que é apagada no fim. Os dados do jogo vêm de `cache` na pasta atual, onde um servidor os guarda. Se não estiverem lá, `eula=true` em `eula.txt` aceita o [EULA do Minecraft](https://aka.ms/MinecraftEULA) e permite baixá-los.

## Opções {#options}

`--render` e `--render-generator` aceitam estas:

| Opção | O que faz | Sem ela |
| --- | --- | --- |
| `--view blocks` | O bloco mais alto de cada coluna. As encostas têm sombra, e a água fica mais escura quanto mais funda. | Esta visão |
| `--view biomes` | Uma cor para cada bioma. | |
| `--view heights` | A altura do chão: azul até o nível do mar e depois verde, amarelo, marrom e branco. | |
| `--area X1,Z1,X2,Z2` | Os blocos de dois cantos opostos. | Tudo o que está salvo ou, em um gerador, 512 × 512 blocos ao redor de 0, 0 |
| `--slice X1,Z1,X2,Z2` | Corta o chão ao longo de uma linha e o mostra de lado. | Um mapa visto de cima |
| `--look YAW,PITCH` | Mostra os blocos em 3D, vistos de qualquer lado. Aceita [mais opções](#look-at-it-in-3d). | Um mapa visto de cima |
| `--y LOW,HIGH` | O bloco mais baixo e o mais alto de um corte ou de uma imagem em 3D. | Toda a altura da dimensão |
| `--only BLOCKS` | Mostra só [estes blocos](#show-only-some-blocks). | Todos os blocos |
| `--without BLOCKS` | Deixa estes blocos de fora. | Todos os blocos |
| `--dimension ID` | A dimensão, como `minecraft:the_nether`. | `minecraft:overworld` |
| `--scale N` | Um pixel para cada N × N blocos, até 1024. | 1 |
| `--out FILE.png` | O arquivo da imagem. Se já existir, é substituído. | Um nome novo, como `world-the_nether-biomes.png` |

`--render-generator` também aceita estas:

| Opção | O que faz | Sem ela |
| --- | --- | --- |
| `--seed N` | A seed do mundo, um número ou um texto, como em `server.properties`. | 0 |
| `--view density` | Desenha uma função de densidade, a que `--function` indicar. | |
| `--function ID` | A função de densidade, como `minecraft:overworld/final_density`. | |
| `--y N` | A altura em que uma função de densidade é desenhada em um mapa. | 64 |

Cada bloco tem a cor do seu número de cor de mapa, e cada bioma tem uma própria. As cores são do Calcite, não do jogo. Um bloco ou bioma de um plugin ou de um datapack recebe uma cor feita a partir do nome, a mesma em todas as imagens.

## Cortar o chão {#cut-through-the-ground}

Um corte mostra as cavernas, as saliências e do que o chão é feito. A primeira ponta da linha fica à esquerda:

```sh
./calcite --render-generator vanilla --seed 5 --slice -256,0,255,0 --y -64,160
```

![Corte de 512 blocos de terreno vanilla, com cavernas abaixo do chão](../../../../guide/images/slice.png)

A linha pode ir em qualquer direção, e a imagem tem a largura do comprimento da linha. O ar é transparente. Com `--view biomes`, um bioma fica mais claro onde não há bloco. `--view heights` e `--area` não podem ser usados com um corte.

## Ver uma função de densidade {#look-at-a-density-function}

O gerador do vanilla, e datapacks como o Terralith, moldam o chão com funções de densidade: pedra onde o valor está acima de 0, ar ou água onde está abaixo. `--view density` desenha uma: marrom acima de 0, azul abaixo e branco em 0. Este é o corte anterior:

```sh
./calcite --render-generator vanilla --seed 5 --slice -256,0,255,0 --y -64,160 --view density --function minecraft:overworld/final_density
```

![Os valores da função de densidade final no mesmo corte, marrons no chão e azuis no ar](../../../../guide/images/density.png)

```text
Corte de minecraft:overworld/final_density desenhado, de -256, 0 a 255, 0 e da altura -64 à 160, em vanilla-density-slice.png (512 × 225 pixels)
Os valores vão de -0.45833334 a 0.43309215: azul abaixo de 0, marrom acima de 0 e branco em 0
```

As cores são mais fortes no valor da imagem mais distante de 0, então duas imagens podem parecer iguais com valores diferentes. A última linha mostra a diferença.

## Ver em 3D {#look-at-it-in-3d}

`--look` mostra os blocos com a forma real. Ele recebe a rotação e a inclinação em graus, os dois números depois de "Facing" na tela F3 do jogo: uma rotação de 0 olha para o sul, 90 para o oeste, 180 para o norte e -90 para o leste, e uma inclinação de 90 olha direto para baixo.

```sh
./calcite --render-generator vanilla --seed 5 --area -128,-128,127,127 --look 45,30
```

![256 × 256 blocos de terreno vanilla em 3D, com cavernas e lagos nos lados onde ele foi cortado](../../../../guide/images/3d.png)

Sozinho, ele dá uma imagem isométrica com a área toda. Estas opções acompanham:

| Opção | O que faz | Sem ela |
| --- | --- | --- |
| `--fov DEGREES` | Desenha em perspectiva, com esta quantidade de graus de cima a baixo, de 1 a 170. | Isométrica, ou 70 com `--from` |
| `--from X,Y,Z` | Onde a câmera está. | Onde cabe tudo |
| `--size W,H` | A largura e a altura da imagem em pixels. | 1280,960 |
| `--structures` | Desenha uma caixa em volta de cada estrutura e outra em volta de cada uma das peças. | Sem caixas |
| `--structure ID` | Mostra uma estrutura e nada em volta dela. | A área toda |

- **Cada bloco tem uma só cor,** a mesma de um mapa, mais clara em cima do que nos lados. Não há texturas, luz nem sombras, nem mobs ou outras entidades.
- **Água, vidro, gelo e slime são translúcidos,** tanto onde são grossos quanto onde são finos.
- **Para ver o que há no chão,** tire a parte de cima com `--y`, como `--y -64,30`.
- **Para chegar mais perto,** desenhe primeiro com `--fov`. Ele informa onde a câmera está, e `--from` recebe um ponto mais próximo.
- **Outras visões:** `--view biomes` e `--view heights` colorem as mesmas formas. `--view density`, `--slice` e `--scale` não podem ser usados com `--look`.

`--structure` procura a estrutura na área e, se houver várias, pega a mais próxima do centro:

```sh
./calcite --render-generator vanilla --seed 5 --area 0,512,511,1023 --look 45,30 --structure minecraft:village_plains
```

![Uma vila de planície sozinha em 3D, com casas, caminhos e plantações](../../../../guide/images/village.png)

Se não houver nenhuma, ele lista as estruturas que estão lá.

## Mostrar só alguns blocos {#show-only-some-blocks}

`--only` e `--without` recebem blocos e tags de blocos separados por vírgulas, em um mapa, em um corte e em 3D. Uma tag começa com `#` e precisa de aspas, porque a maioria dos shells trata o resto da linha como comentário. Isto mostra onde estão os diamantes:

```sh
./calcite --render-generator vanilla --seed 5 --area -64,-64,63,63 --look 45,30 --only "#minecraft:diamond_ores"
```

Em um mundo salvo, as tags precisam dos dados do jogo, que vêm do mesmo lugar que para um gerador. As tags que os datapacks do mundo adicionam não são conhecidas.

## Conferir um gerador {#check-a-generator}

Um gerador precisa criar o mesmo chunk todas as vezes, não importa em que ordem os chunks são pedidos nem quantas threads os criam. Se não, dois servidores com a mesma seed ficam com mundos diferentes.

```sh
./calcite --check-generator my_generator --seed 5
```

```text
O mesmo com --workers 1,4,8 e com --workers 8 na ordem inversa. Chunks: 1024 de minecraft:overworld, de -256, -256 a 255, 255
```

Ele cria os chunks com 1, 4 e 8 threads, depois com 8 de novo na ordem inversa, e compara os blocos, biomas e entidades com os da primeira rodada. `--workers 1,16` testa outros números, até 8 deles. Também aceita `--seed`, `--area` e `--dimension`.

Se um chunk for diferente, ele diz qual é e o primeiro bloco ou bioma que não bate, e termina com status 1:

```text
O chunk 3, -2 não é igual com --workers 4 e com --workers 1
O bloco em 51, 64, -27 era minecraft:granite e agora é minecraft:diorite
```

A causa mais comum é um estado que o plugin guarda entre chunks, como um contador ou um gerador aleatório próprio. Use [`worldgen_seed()`](../plugins/worldgen.md#calls) no lugar.

Uma coisa não é conferida. Em um servidor com jogadores, as árvores e os minérios são colocados na ordem em que os chunks são pedidos, como no vanilla, então onde dois chunks se encontram pode haver diferenças de uma vez para outra. A conferência os coloca pela posição, como o `/pregen`.

## Comparar imagens no CI {#compare-pictures-in-ci}

Os mesmos chunks geram o mesmo arquivo, byte por byte, então uma imagem guardada no repositório do plugin mostra quando o terreno muda. Desenhe-a com uma seed e uma área fixas, faça o commit e deixe o CI desenhá-la de novo por cima da antiga:

```sh
set -e
curl -fsSL https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz | tar xz
cd calcite
echo eula=true > eula.txt
./calcite --check-generator ../my_generator.calcite --seed 5
./calcite --render-generator ../my_generator.calcite --seed 5 --out ../maps/blocks.png
./calcite --render-generator ../my_generator.calcite --seed 5 --slice -256,0,255,0 --out ../maps/slice.png
cd ..
git diff --exit-code -- maps
```

O script para no primeiro comando que falhar, e o `git diff` falha quando uma imagem mudou. Se a mudança for intencional, faça o commit das imagens novas, e o pull request as mostra ao lado das antigas.

- Mantenha a pasta `cache` entre as execuções, e os dados do jogo são baixados uma vez só.
- Uma versão mais nova do Calcite ou do Minecraft também pode mudar uma imagem. Desenhe as imagens de novo quando trocar de versão.
- Para ver onde duas imagens são diferentes, use o [ImageMagick](https://imagemagick.org): `compare before.png after.png difference.png`.

Uma imagem mostra só o que aparece nela. `--check-generator` compara todos os blocos, mas só entre as próprias rodadas, não entre duas versões do plugin.

## Limites {#limits}

- **Tamanho:** 67.108.864 pixels, como 8.192 × 8.192. Uma imagem maior é recusada antes de desenhar qualquer coisa. Em um mapa ou um corte, a mensagem diz qual é o menor `--scale` em que ela cabe, e em 3D basta um `--size` menor.
- **Chunks que um gerador cria:** 262.144, quantos há em 8.192 × 8.192 blocos.
- **Memória:** um mundo salvo desenhado no tamanho máximo usa cerca de 700 MB. Um gerador usa cerca de 600 MB para 1.024 chunks e cerca de 1,1 GB para 16.384.
- **Tempo:** em um Intel Core i9-13900K com 32 threads, um mapa de 1.024 chunks de um gerador leva menos de um segundo, um de 16.384 chunks leva 4,5 segundos, e a conferência de 1.024 chunks leva cerca de 6 segundos.
- **Em 3D:** 4.096 chunks, quantos há em 1.024 × 1.024 blocos, em uma imagem de no máximo 16.384 pixels de cada lado. No mesmo processador, 1.024 chunks usam cerca de 600 MB e levam 1,3 segundo, e 4.096 usam cerca de 900 MB e levam 2,5 segundos, ou 1 GB e 10 segundos na maior imagem.

Um comando que não consegue fazer o que foi pedido diz por quê e termina com status 1. Ctrl+C o interrompe, e ele apaga o que tinha criado.
