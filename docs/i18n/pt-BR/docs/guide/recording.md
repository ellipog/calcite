---
title: Gravação e replay
description: Gravar as entradas do servidor e reproduzir de forma determinística.
---

# Gravação e replay

O Calcite consegue gravar tudo o que entra no servidor vindo de fora e reproduzir depois. Um bug que um jogador encontrou pode ser reproduzido no mesmo tick, com os mesmos pacotes, quantas vezes você quiser, e de novo com uma correção, para ver que ele sumiu.

## Gravar {#record}

Em `calcite.properties`:

```properties
record-inputs=true
```

Cada início do servidor passa então a escrever um novo log de entradas em `recordings/`, com o nome do dia: `2026-10-28-1.inputs`, depois `-2` e assim por diante. Ele guarda o que a rede entregou ao servidor e quando, cada tick, o relógio, os bytes aleatórios sorteados, as respostas da Mojang, cada linha digitada no console e o que o servidor leu dos arquivos do mundo, na ordem em que pediu, com um hash de cada pacote enviado e de cada linha registrada.

Com plugins carregados, ele também guarda o que o relógio decidiu das chamadas deles, no tick e enquanto carregam e descarregam: quais ficaram sem tempo, quais foram puladas porque o plugin já tinha gastado o tempo dele no tick e quando aconteceu cada falha. Um replay segue isso, não o próprio relógio, então para, pula e desativa plugins nas mesmas chamadas numa máquina mais rápida ou mais lenta. Não dá para recarregar plugins em execução enquanto o servidor grava.

Um plugin com a capacidade `world_files`, como um que faz backups, lê mundos inteiros. O log guarda só quantos bytes cada uma dessas leituras deu e a soma de verificação deles. Uma reprodução não pode dar ao plugin o que eles continham, então ela avisa quando chega a uma e deixa de ser igual dali em diante.

Uma thread própria escreve o log depois de cada volta do loop, então o tick nunca espera pelo disco. Gravar custa cerca de um microssegundo para cada chunk de 7 KB enviado, só para calcular o hash; com a gravação desligada, não custa nada.

O log guarda o que os jogadores enviaram e a chave privada do servidor. Não compartilhe com ninguém.

## Replay {#replay}

Inicie o servidor na mesma pasta, com o log:

```sh
./calcite --replay recordings/2026-10-28-1.inputs
```

Ele roda sem rede, recebendo do log o que ele guarda em cada ponto em que teria consultado o mundo exterior, e confere se envia e registra o mesmo que fez antes:

```text
Replayed recordings/2026-10-28-1.inputs: 55 ticks, 8 packets and lines compared, 0 different
```

Um replay que segue outro caminho para na primeira diferença e diz onde, como `at tick 5, connection 2 was sent packet 0x02 of 40 bytes, where the recording sent connection 2 packet 0x03 of 3 bytes`.

Os arquivos que o servidor lê ao iniciar não estão no log, então faça o replay com as mesmas configurações e o mesmo mundo. O replay não escreve nada no mundo e só registra no console.

Para saber como o host de plugins faz o replay separadamente, veja [E/S assíncrona](../plugins/async-io.md).

## Por que funciona {#why-it-works}

O tick do servidor é determinístico: com as mesmas entradas, na mesma ordem, ele faz a mesma coisa, com uma thread ou com várias. Tudo o que vem de fora do servidor passa por um único ponto, que o log grava e que o replay substitui. Todo teste de rede da suíte do próprio Calcite grava seu cenário e o reproduz, então cada caminho percorrido pelos testes é conferido para ser reproduzido com exatidão.
