---
title: Testar um plugin
description: Teste um plugin em um servidor de verdade com jogadores, ou só no host, nos dois ambientes de execução e na reprodução.
---

# Testar um plugin

`plugins/test`, no repositório do Calcite, é um pacote para testes, e `plugins/samples/template` é um plugin pequeno que o usa. Um único comando compila o plugin nas versões nativa e WASM. Depois, cada teste roda em um servidor próprio, com seu próprio mundo e com jogadores.

## Testar em um servidor de verdade {#test-on-a-real-server}

Você precisa de:

- Uma cópia do repositório do Calcite e o Calx.
- Uma nightly do Calcite posterior a 29 de dezembro de 2026, ou o Calcite 1.2 ou mais recente, descompactado com todos os arquivos. O Wasmtime vem no pacote, ao lado do servidor.
- `wasm-ld` no `PATH` para a versão WASM. Ele vem com o `lld` no Linux e no Homebrew, e com o LLVM no Windows.

Rode os testes do modelo:

```sh
cd plugins/samples/template
calx tests/welcome.calx --server /path/to/calcite --accept-eula
```

Com `--accept-eula`, você aceita o [EULA do Minecraft](https://aka.ms/MinecraftEULA). Isso é necessário uma vez em cada computador.

| Argumento | O que faz |
| --- | --- |
| `gift` | Roda só os testes com este texto no nome |
| `--native` | Testa só a versão nativa |
| `--wasm` | Testa só a versão WASM |
| `--server` | O servidor Calcite a usar. Sem esta opção, vale o servidor da variável `CALCITE` ou o `calcite` do `PATH` |
| `--limit` | Quantos segundos um teste pode levar antes de ser encerrado e falhar, 600 por padrão |

O comando termina com status 1 se um teste falhar, então funciona em CI do jeito que está.

### Escrever um teste {#write-a-test}

Copie `plugins/samples/template` para começar seu próprio plugin. Em `calx.toml`, aponte `calcite` para `plugins/sdk` na sua cópia do repositório e, em `tests/calx.toml`, aponte `calcite_test` para `plugins/test`.

Um teste é uma função que recebe um `Game`:

```calx
import calcite_test.{Game, run_tests}

fn it_gives_one_gift(g: mut Game) {
    var bob = g.player("bob")
    bob.says("/gift")
    bob.has("bread", 3)
    bob.says("/gift")
    bob.hears("You've had your gift")
    bob.has("bread", 3)
}

fn main() {
    run_tests("..", [("gives one gift", it_gives_one_gift)])
}
```

O mundo é plano, com a grama em y -61, então os jogadores ficam em y -60. É sempre meio-dia e o tempo está limpo. Criaturas não aparecem, o fogo não se espalha e as plantações não crescem, a menos que o teste mude isso. Os jogadores estão no modo sobrevivência e não são operadores. Nos comandos, `bob` se chama `AI-bob`. Cabem no máximo 8 jogadores em um servidor.

| Para | Use |
| --- | --- |
| Rodar um comando | `g.command`, `g.command_fails`, `g.answers` |
| Deixar o tempo passar | `g.runs(200)` roda 200 ticks o mais rápido possível |
| Conferir o mundo | `g.has_block`, `g.has_entities`, `g.logs` |
| Conversar e usar comandos como jogador | `bob.says`, `bob.hears`, `bob.doesnt_hear` |
| Usar um menu | `bob.sees_menu`, `bob.clicks`, `bob.closes_menu`, `bob.sees_no_menu` |
| Conferir um jogador | `bob.has`, `bob.has_health`, `bob.is_at` |
| Andar e construir | `bob.goes_to`, `bob.breaks`, `bob.holds`, `bob.uses` |
| Usar itens e lutar | `bob.uses_item`, `bob.uses_on`, `bob.attacks` |
| Conferir outra coisa | `g.until("the shop is open", \|game\| ...)` |

Uma verificação espera até ser verdadeira, por no máximo 100 ticks. Informe outro número com `ticks`, como em `bob.hears("Time's up", ticks: 600)`. `plugins/test/calcite_test.calx` descreve todas as funções.

### Arquivos e reinícios {#files-and-restarts}

- Os arquivos de `tests/server/` são copiados para cada servidor antes de ele iniciar, por exemplo `tests/server/plugins/welcome/config.toml`.
- `g.writes` grava um arquivo com o servidor em execução. Um plugin lê suas configurações ao carregar, então chame `g.restarts()` depois. Os jogadores precisam entrar de novo com `bob.joins()`.
- `g.restarts()` mantém o mundo e os dados salvos. Use para testar o que seu plugin lembra.
- `g.logs` só encontra o que o servidor escreveu desde a última inicialização.
- O `data/` do próprio pacote do plugin só é carregado na versão nativa. Para testar um pacote de dados nas duas, coloque os namespaces dele em `tests/server/plugins/<id>/data/`, por exemplo `data/welcome/function/`.

### Quando um teste falha {#when-a-test-fails}

A saída mostra a linha do seu teste, o que era esperado e o que havia, o passo anterior e o que seu plugin registrou no log. A pasta do servidor fica, com o mundo e os logs, e a última linha diz onde ela está.

Se o plugin entrar em pânico ou estourar o tempo, o teste falha, mesmo que todas as verificações tenham passado.

## Testar só o host {#test-the-host-alone}

O resto desta página testa um plugin dentro de um programa, sem servidor. Serve para trabalhar no próprio Calcite e para o que um servidor não consegue mostrar, como a reprodução.

Comece em [Seu primeiro plugin nativo em Calx](first-plugin.md). Use o diretório temporário e o programa `src/try_hello.calx` desse guia, não o diretório `plugins` de um servidor em execução.

Um gerador de mundo também pode ser [desenhado e conferido](../guide/maps.md#check-a-generator) sem um programa de teste.

## Conferir avisos e logs {#check-notices-and-logs}

Chame `PluginHost.start` com as configurações do plugin de teste. Colete os avisos logo após a inicialização e depois de cada chamada testada. Faça o teste falhar se houver `Notice.Refused` ou `Notice.Faulted`. Confira se `Notice.Loaded` informa o plugin e a versão esperados e se `Notice.Log` traz o ID e a mensagem esperados. No caso de `hello`, espere `0.1.0` e `Hello from Calx!`. Compare esses campos, não a linha formatada do console nem o horário. Encerre o host no fim.

Uma [instância live](live-instance.md#testing) precisa de um servidor com mundos, então teste-a com comandos em um servidor de testes.

## Gravar e reproduzir {#record-and-replay}

Para testar a reprodução, inicie o host com `PluginHost.before_packs_with_inputs` e um `Link` de gravação. Passe as mesmas entradas para um host novo com um `Link` de reprodução criado a partir da gravação. Confira novamente os resultados e avisos e verifique que a reprodução consumiu as decisões gravadas. Se o comportamento depender de um limite de tempo, injete um relógio em vez de esperar que a máquina fique lenta.

## Rodar o mesmo teste nos dois ambientes {#run-the-same-test-in-both-runtimes}

Na raiz do repositório do Calcite, rode o teste de reprodução do relógio. O executor compila os plugins de teste nativos e WASM separadamente e usa um processo filho para cada ambiente. Assim o Windows pode liberar a biblioteca nativa antes da limpeza.

Baixe primeiro o JAR do servidor vanilla na versão fixada.

```sh
calx oracle/fetch.calx
calx src/test/plugin_clock_replay.calx
```

Coloque `wasm-ld` no `PATH` e configure o Wasmtime como descrito em [Compilar um plugin WASM](wasm.md). Confira que o teste rodou nos dois ambientes: procure `native ok` e `wasm ok`, sem aviso de que o Wasmtime foi pulado. O teste em `src/test/plugin_clock_replay.calx` mostra como verificar qual plugin foi carregado, fazer as chamadas e comparar os resultados do relógio na gravação e na reprodução.
