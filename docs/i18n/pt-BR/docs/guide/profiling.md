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

## Plugins {#plugins}

Toda chamada a um plugin é cronometrada, sempre, com ou sem um perfil em andamento. O tempo de um plugin é só o dele: quando o handler chama o serviço de outro plugin, o tempo do serviço vai para a linha do provedor, não para a de quem chamou. Isso difere de `plugin-tick-budget-ms`, que cobra de quem chama o tempo dos serviços que ele espera. Etapas em threads de trabalho, como a geração do mundo, rodam fora do tick e são contadas à parte.

Cada plugin mantém uma linha por handler (`on_load`, `command`, `task`, cada evento e o resto) com chamadas, tempo, chamada mais longa, estouros de orçamento e falhas. O tempo por tick é uma média móvel de mais ou menos o último minuto.

O heap de um plugin, que `/health`, `/profile plugins`, o relatório de um perfil e `calcite:plugins` mostram, é a maior quantidade de memória que ele ocupou de uma vez. O heap de um plugin nativo é esvaziado quando cada chamada retorna, então é o máximo que uma única chamada ocupou desde que o plugin carregou, incluindo os heaps temporários das etapas de geração de mundo. A memória de um plugin WASM só cresce, então o tamanho dela é a mesma medida. `/health` soma os heaps dos plugins, então o total pode ser maior do que o que eles ocuparam ao mesmo tempo.

- `/tps`, `/mspt` e `/health` mostram o tempo por tick dos plugins quando há algum carregado, e `/profile plugins` lista as linhas de cada plugin e os handlers que mais tomaram tempo; enquanto um perfil roda, o que cada um fez desde que ele começou.
- Um pico de lag ou uma linha de `/profile monitor` aponta o plugin que mais tomou tempo naquele tick e seu handler mais lento, quando os plugins tomaram parte dele.
- O relatório de um perfil traz uma lista `plugins` com as linhas de cada plugin durante a gravação, entre elas o tempo, os estouros de orçamento e as falhas das etapas em threads de trabalho, e o tempo de plugins de cada tick e de cada pico. No resumo, `plugin_ns` é o tempo de plugins dentro dos ticks e `plugin_between_ns` o tempo entre eles, como os eventos dos pacotes dos jogadores; os dois somam o tempo das linhas.
- Uma [recarga ao vivo](../plugins/reloading.md) mantém as linhas de um plugin, então o tempo dele conta nas duas versões, e `on_reload` tem uma linha própria.
- A barra do console mostra quantos plugins estão ativos e o tempo deles por tick.
- Com `enable-query`, a consulta completa lista os plugins ativos e suas versões, como o Bukkit faz. `query-plugins=false` no `calcite.properties` não lista nenhum, como o vanilla.
- O servidor de gerenciamento responde a `calcite:plugins` com as linhas de cada plugin em JSON, incluindo as etapas em threads de trabalho e os métodos RPC de gerenciamento que ele registrou. `rpc.discover` não o lista, então o documento continua igual ao do vanilla.

## Avisos de sobrecarga {#overload-warnings}

Assim como no vanilla, o Calcite emite um aviso quando o loop de ticks atrasa mais de `1 s + 20 * step` (2 s a 20 TPS) e pelo menos `10 s + 100 * step` de tempo de jogo (15 s, ou 300 ticks a 20 TPS) se passaram desde o aviso anterior. `logs/latest.log` e `console-style=vanilla` mantêm a linha exata do vanilla: `Can't keep up! Is the server overloaded? Running Xms or Y ticks behind`.

Por causa dessa janela de 300 ticks, uma sobrecarga contínua relata o atraso acumulado na janela inteira, e não uma travada única: com média de 85 ms/tick, 300 ticks levam cerca de 25,5 s de tempo real enquanto avançam 15 s de tempo de jogo, gerando um aviso de ~10.500 ms (~210 ticks) a cada ~25 s. Em `console-style=calcite`, o aviso mostra a duração da janela e o tempo médio por tick diretamente (por exemplo, `10500 ms de atraso acumulado nos últimos 25 s (média 85 ms/tick), pulando 210 ticks`). Use `/mspt` ou `/profile spikes` para diferenciar sobrecarga contínua de travadas isoladas.
