---
title: Como impedir o x-ray em um servidor de Minecraft
description: Oculte os minérios de clientes e pacotes de recursos de x-ray no Calcite, no Paper, no Fabric e no NeoForge, e impeça que os jogadores achem diamantes com a semente do mundo.
---

# Como impedir o x-ray em um servidor de Minecraft

Um servidor envia a cada jogador todos os blocos ao redor dele, inclusive os minérios enterrados. Um cliente ou pacote de recursos de x-ray tira a pedra, então só os minérios aparecem. Para impedir isso, o servidor precisa parar de enviar os minérios que ninguém consegue ver:

| Servidor | O que oculta os minérios | Configuração |
| --- | --- | --- |
| [Calcite](#calcite) | Embutido, desligado por padrão | Uma opção |
| [Paper](#paper) | Embutido, desligado por padrão | Um modo e uma lista de blocos para cada dimensão |
| [Fabric e NeoForge](#fabric-and-neoforge) | O mod AntiXray | Os mesmos modos do Paper |
| Vanilla | Nada | |

Os jogadores não instalam nada em nenhum desses casos, e quem joga limpo não percebe nada.

## Calcite {#calcite}

1. Abra `calcite.properties`, ao lado do servidor, e defina:

   ```properties
   hide-ores=true
   ```

2. Digite `restart` no console. O log então diz `Anti-xray: ligado; blocos extras: nenhum`.

Minérios, baús e spawners com blocos sólidos nos seis lados agora são enviados como a pedra ao redor deles. Quando alguém quebra um bloco ao lado de um deles, o que estava oculto é enviado como é no mesmo tick.

### Ocultar mais {#hide-more}

Todas estas precisam de `hide-ores=true`:

| Configuração | O que adiciona | O que custa |
| --- | --- | --- |
| `hide-ores-decoys=veins` | Pequenos veios de minério falso no fundo da rocha, para que o x-ray não consiga distinguir quais são verdadeiros | Um pouco de banda |
| `hide-ores-decoys=full` | Envia como minério toda rocha funda o bastante, então o x-ray mostra uma parede de minério | Cerca do dobro da banda no subsolo |
| `hide-ores-raycast=true` | Também oculta minérios e baús em paredes escuras de cavernas, até que o jogador consiga vê-los | O maior tempo de processador entre estas, em threads próprias |
| `hide-ores-extra-blocks=vault,trial_spawner` | Oculta mais blocos, por ID | Quase nada |

Com `hide-ores-raycast`, um minério em uma caverna escura pode aparecer com um instante de atraso. Com qualquer um dos dois tipos de minério falso, um `restart` envia os chunks aos jogadores de novo.

Digite `mspt` para ver quanto de cada tick o anti-xray ocupa. [Anti-xray](configuration.md#anti-xray) tem todos os detalhes.

### O que ainda aparece {#what-still-shows}

- Sem `hide-ores-raycast`, os minérios nas paredes das cavernas.
- O [Distant Horizons](distant-horizons.md) e o Voxy recebem o terreno por outro caminho. Se você usa o Ridgeline, defina `anti_xray = 1` em `plugins/ridgeline/config.toml` antes que jogadores se conectem e digite `restart`.

## Impedir que a semente entregue os minérios {#keep-the-seed-from-giving-ores-away}

Quem conhece a semente do mundo pode consultar onde ficam os diamantes e as fortalezas, sem x-ray. Alguns mods de cliente descobrem a semente a partir do que veem.

No Calcite, defina isto em `calcite.properties` antes de criar o mundo:

```properties
seed-protection=true
```

Minérios, estruturas e saques passam a ser posicionados por uma chave secreta em vez da semente. O terreno e os biomas continuam como eram. Em um mundo que você já tem, só os chunks novos são posicionados assim. Faça backup de `data/calcite/worldgen_secret.dat` junto com o mundo e deixe esse arquivo de fora quando compartilhar o mundo. Veja [Quebra da semente](configuration.md#seed-cracking).

No Paper, defina `feature-seeds` na configuração do mundo e as sementes das estruturas em `spigot.yml`. O Paper diz que essa não é uma solução completa.

## Paper {#paper}

1. Abra `config/paper-world-defaults.yml` e defina isto em `anticheat`, `anti-xray`:

   ```yaml
   enabled: true
   engine-mode: 1
   ```

2. Copie as listas de blocos do Overworld, do Nether e do End do [guia do Paper](https://docs.papermc.io/paper/anti-xray/).
3. Reinicie o servidor. `/reload` não aplica a mudança.

| Modo | O que o x-ray vê |
| --- | --- |
| `1` | Pedra no lugar dos minérios cobertos por todos os lados. O mais leve para os computadores dos jogadores |
| `2` | Minérios aleatórios por toda parte |
| `3` | Minérios aleatórios, de um só tipo em cada camada de um chunk. Usa menos banda que o `2` |

Minérios acima de `max-block-height` não são ocultados, e os que ficam ao lado do ar aparecem em todos os modos, a menos que você adicione `air` a `hidden-blocks` no modo 2 ou 3. O Paper avisa que adicionar `air` pode diminuir o FPS dos jogadores.

## Fabric e NeoForge {#fabric-and-neoforge}

O [AntiXray](https://modrinth.com/mod/anti-xray) é um port do anti-xray do Paper, com os mesmos três modos. Ele tem versões para o Minecraft 26.4.1. Coloque-o na pasta `mods` do servidor. A página dele explica as configurações e recomenda o modo 3.

## Encontrar quem ainda usa x-ray {#find-players-who-still-do-it}

Conte o minério de diamante de ardosiabissal que cada jogador minera. Isto funciona em qualquer servidor da Java Edition:

```text
scoreboard objectives add diamonds minecraft.mined:minecraft.deepslate_diamond_ore
scoreboard objectives setdisplay list diamonds
```

O número fica ao lado de cada nome na lista de jogadores e começa em 0 quando você o adiciona. Vale a pena ficar de olho em quem acha muito mais do que todos os outros no mesmo tempo. Entre no modo espectador e veja se os túneis dessa pessoa vão direto aos minérios.
