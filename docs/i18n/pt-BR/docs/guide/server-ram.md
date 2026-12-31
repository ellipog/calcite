---
title: De quanta RAM um servidor de Minecraft precisa?
description: Quanta memória um servidor de Minecraft usa no Calcite e no vanilla, medido com 1 a 20 jogadores, quanto o Paper recomenda e o que mais consome memória.
---

# De quanta RAM um servidor de Minecraft precisa?

Depende principalmente de quanto do mundo está carregado: até onde os jogadores enxergam e a que distância estão uns dos outros.

## Calcite {#calcite}

O Calcite não é um programa Java, então você não precisa definir quanta memória ele recebe. Ele usa a memória de que precisa e a devolve quando os jogadores saem.

Calcite 1.0.0 no Linux com 4 threads de processador, em um mundo novo e com distância de visão 10:

| Jogadores online | Memória usada | Rodou com um limite de |
| --- | --- | --- |
| 1 | 300 MiB | 512 MiB |
| 20 no mesmo lugar | 320 MiB | 512 MiB |
| 5, longe uns dos outros | 800 a 900 MiB | 1 GiB |
| 10, longe uns dos outros | 1,2 a 1,3 GiB | 2 GiB |
| 20, longe uns dos outros | 1,9 a 2,2 GiB | 3 GiB. Com 2 GiB, ficou sem memória |

Sem ninguém online, ele usou 105 MiB.

Os jogadores eram bots que andavam. Os que estavam longe uns dos outros ficaram espalhados por 6.000 blocos de terreno novo, então cada um tinha a própria parte do mundo carregada e nenhum a compartilhava. Não havia plugins, e o processador era um i9-13900K. Com todas as 32 threads dele, 20 jogadores longe uns dos outros usaram de 2,2 a 2,6 GiB.

- **Deixe memória livre para um reinício.** O servidor novo inicia antes de o antigo parar, então por alguns segundos há dois rodando. Com 10 jogadores longe uns dos outros em 32 threads, a memória subiu de 1,6 para 2,3 GiB durante um reinício.
- **Veja quanto ele usa agora** com `tps` no console.

### Usar menos enquanto ninguém está online {#use-less-while-nobody-is-online}

No Linux e no macOS, coloque isto em `calcite.properties`:

```properties
deep-sleep=true
```

O servidor desliga depois de um minuto sem ninguém online e inicia de novo quando alguém entra. Dormindo no Linux, ele usa menos de 1 MB. Enquanto isso, o mundo fica parado. Veja [Sono profundo](../hosting.md#deep-sleep).

## Paper e outros servidores Java {#paper-and-other-java-servers}

Você define quanta memória um servidor Java recebe com `-Xms` e `-Xmx`, os dois com o mesmo valor:

```sh
java -Xms6G -Xmx6G -jar paper.jar --nogui
```

Enquanto roda, o servidor ocupa toda essa memória, não a libera quando os jogadores saem e ainda precisa de mais além disso. O servidor da Mojang para a 26.4.1, com os mesmos bots nas mesmas 4 threads:

| Jogadores online | `-Xmx` | Memória usada |
| --- | --- | --- |
| 1 | `1G` | 1,4 GiB |
| 20 no mesmo lugar | `1G` | 1,4 GiB |
| 5, longe uns dos outros | `1G` | 1,6 GiB |

A [documentação do Paper](https://docs.papermc.io/paper/aikars-flags/) recomenda pelo menos 6 a 10 GB, por menos jogadores que haja. Para um modpack, veja o que a página dele diz.

- **Não dê toda a memória a ele.** O Paper recomenda deixar o `-Xmx` de 1.000 a 1.500 MB abaixo do que a sua hospedagem oferece, ou seja, `-Xmx6500M` em um servidor de 8 GB.
- **Mais nem sempre é melhor.** Quando o servidor já tem o que precisa, memória extra não ajuda em nada contra o lag.

## O que mais consome memória {#what-uses-the-most}

- **Distância de visão.** Com 10, cada jogador tem 473 chunks ao redor. Com 16, são 1.057. Comece diminuindo `view-distance` em `server.properties`.
- **Jogadores longe uns dos outros.** Cada um precisa de uma parte do mundo só para ele. 20 jogadores no mesmo lugar usaram mais ou menos o mesmo que um.
- **Mods e plugins.** Veja de quanta memória cada um diz que precisa.

Se o servidor está com lag, mas ainda tem memória livre, mais memória não vai ajudar. Use [o profiler](profiling.md) para achar a causa.
