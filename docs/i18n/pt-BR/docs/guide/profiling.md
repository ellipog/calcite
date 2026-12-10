---
title: Profiling
description: Profiling de um servidor Calcite com perf no Linux.
---

# Profiling

As builds nightly para Linux mantêm o frame pointer de cada função, então o `perf record -g` acompanha a pilha de chamadas inteira de cada amostra, e, como não são stripped, o perf consegue dar nome a cada função. Os frame pointers não custam tempo mensurável: seis replays da mesma sessão gravada levaram de 8.7 a 10.4 segundos com eles e de 9.2 a 10.6 segundos sem eles.

## A thread do servidor {#the-server-thread}

Os ticks rodam na primeira thread do processo, cujo id é o do processo. O comando abaixo amostra essa thread 499 vezes por segundo durante 15 segundos:

```sh
perf record -F 499 -g -t "$(pidof calcite)" -o calcite.data -- sleep 15
```

`-p` no lugar de `-t` amostra todas as threads, inclusive as dos workers do gerador de chunks e as da rede. Rode `tick query` no console enquanto ele grava, para ver os milissegundos por tick naquele momento.

Para ler o resultado:

| Comando | Mostra |
| --- | --- |
| `perf report -i calcite.data --children --sort symbol -g none` | A fatia das amostras em cada função e no que ela chama |
| `perf report -i calcite.data --no-children --sort symbol -g none` | A fatia no código próprio de cada função |
| `perf report -i calcite.data --no-children --sort symbol -g caller --symbol-filter=NAME` | As pilhas que levaram a `NAME` |

O nome de uma função é o caminho do módulo e o nome dela, unidos por `__`: `server_level__Level__structure_starts_at` é `Level.structure_starts_at` em `src/server/level.calx`.

## Não use `--call-graph dwarf` {#not---call-graph-dwarf}

`--call-graph dwarf` copia no máximo 64 KB da pilha a cada amostra e desenrola a partir dessa cópia. Algumas das funções pelas quais todo tick passa guardam mais que isso na pilha (`Network.tick_level` guarda 150 KB), então as pilhas delas terminam um ou dois frames acima da amostra. Já o `-g` segue os frame pointers.

## No Docker {#in-docker}

Para usar o perf dentro de um contêiner, é preciso iniciá-lo com `--cap-add PERFMON`. O perf no host também consegue amostrar o servidor, pelo id de processo que o host enxerga.

## Sua própria build {#your-own-build}

`CALX_PROFILE=1` mantém os frame pointers em uma build feita a partir do código-fonte:

```sh
CALX_PROFILE=1 calx build --release src/calcite.calx -o calcite
```

As builds para Windows não precisam deles: os profilers no Windows desenrolam a pilha a partir das tabelas que todo programa x64 tem.
