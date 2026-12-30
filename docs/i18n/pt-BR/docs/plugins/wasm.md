---
title: Como compilar um plugin WASM
description: Compile um plugin em Calx como módulo WebAssembly, carregue-o no Wasmtime e empacote-o como plugin.wasm.
---

# Como compilar um plugin WASM

Um plugin WASM é um módulo WebAssembly que o Calcite roda isolado no Wasmtime. Ele chama as mesmas funções `calcite_v1` que um plugin nativo, com as mesmas capacidades, então o mesmo código-fonte compila das duas formas. Um só módulo roda em todos os sistemas em que o servidor roda, e é carregado sem `trusted-plugins`.

Comece no diretório temporário de [Seu primeiro plugin nativo em Calx](first-plugin.md), com os quatro arquivos dele. `calx build --target wasm32` faz a ligação com `wasm-ld`, do lld do LLVM. Se o calx não o encontrar, instale o lld ou coloque `wasm-ld` no seu `PATH`.

## Compile o módulo {#build-the-module}

```sh
cd plugins/hello &&
  calx build --target wasm32 hello.calx -o hello.wasm &&
  cd ../..
```

`hello.calx` não muda. Neste build, as funções do host do SDK são importações do módulo `calcite_v1`, e as funções `@export_c` do plugin são as exportações do módulo.

## Execute o carregador {#run-the-loader}

Um `.wasm` avulso lê o manifesto do arquivo `.toml` de mesmo nome ao lado dele. Coloque o módulo e uma cópia do manifesto em uma nova pasta `wasm`:

```sh
mkdir wasm &&
  cp plugins/hello/hello.wasm wasm/hello.wasm &&
  cp plugins/hello/plugin.toml wasm/hello.toml
```

O programa abaixo carrega a pasta `wasm` sem nenhum plugin confiável. `allow_download` permite que ele baixe para `cache/` o build do Wasmtime fixado pelo Calcite e confira o SHA-256 dele. Um servidor nunca baixa o Wasmtime.

`src/try_hello_wasm.calx`

```calx
import plugin.loader.{Notice, PluginHost, Settings}
import plugin.notices.{why}
import plugin.wasm.{WasmConfig}
import server.i18n.{Locale}

fn main() {
    var settings = Settings { dir: String("wasm") }
    settings.wasm = some(WasmConfig { allow_download: true })
    var host = PluginHost.start(settings, [])
    for n in host.take_notices() {
        match n {
            Notice.Refused(id, problem) => panic("{id}: {why(problem, Locale.En)}"),
            Notice.Log(id, _, text) => println("{id}: {text}"),
            Notice.Loaded(id, version, runtime, _) => println("Loaded {id} {version} on {runtime}"),
            _ => {},
        }
    }
    host.shutdown()
}
```

```sh
calx src/try_hello_wasm.calx
```

```text
hello: Hello from Calx!
Loaded hello 0.1.0 on wasm
```

## Empacote o plugin {#pack-the-bundle}

Um pacote guarda o módulo como `plugin.wasm` na raiz, ao lado de `plugin.toml`:

```sh
mkdir package &&
  cp plugins/hello/plugin.toml package/ &&
  cp plugins/hello/hello.wasm package/plugin.wasm &&
  path/to/calcite --pack-plugin package &&
  unzip -Z1 package.calcite
```

```text
plugin.toml
plugin.wasm
```

O mesmo pacote também pode levar builds nativos em `native/`, como mostra [Como empacotar um plugin nativo](packaging.md). Instale-o como `plugins/hello.calcite`. Durante o desenvolvimento, `hello.wasm` e `hello.toml` podem ir para `plugins/` no lugar dele. Instale só uma das duas formas: um segundo arquivo com o mesmo ID é recusado como duplicado.

## Qual build roda {#which-build-runs}

| O plugin tem | Ele roda |
| --- | --- |
| Um `.wasm` avulso, ou um pacote cujo único build é `plugin.wasm` | Em WASM |
| `plugin.wasm` e builds nativos só para outros sistemas | Em WASM |
| `plugin.wasm` e `src/`, sem build nativo | Em WASM. O código-fonte não é compilado |
| `plugin.wasm` e um build nativo para o sistema operacional e a CPU do servidor | Nativo para IDs em `trusted-plugins`, WASM por padrão para os demais. Com `require-trusted-plugins=true`, o pacote fora da lista é recusado, a menos que `wasm-plugins` selecione WASM |
| `plugin.wasm`, com o ID em `wasm-plugins`, ou `wasm-plugins=*` | Em WASM, confiável ou não |

O [guia de configuração](../guide/configuration.md#plugins) explica `trusted-plugins` e `wasm-plugins`.

## Capacidades {#capabilities}

Um plugin WASM pede capacidades em `plugin.toml` e as recebe pelas mesmas regras que um nativo (veja [Recursos e capacidades](../../plugins/api/HOST_API.md#features-and-capabilities)). Por padrão, um plugin recebe as capacidades que pede, exceto `ore_settings`, `pause_hold` e as listadas em `deny` em `plugins/capabilities.toml`. Com `require-trusted-plugins=true`, recebe as concedidas a pedido, mais o que `plugins/capabilities.toml` concede. Nesse modo, um ID em `trusted-plugins` recebe todas as capacidades que pede, exceto `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `mine_as_player` e `protect_mining`, em WASM como de forma nativa.

## Wasmtime {#wasmtime}

O servidor abre o Wasmtime, uma biblioteca compartilhada, quando o primeiro plugin WASM é carregado. Os arquivos das versões do Calcite trazem a biblioteca ao lado do executável do servidor como `libwasmtime.so`, `wasmtime.dll` ou `libwasmtime.dylib`, e `update` a substitui junto com o servidor. `CALCITE_WASMTIME` indica outro arquivo a usar. Sem a biblioteca, o servidor recusa cada plugin WASM.

## O que um plugin WASM não pode fazer {#what-a-wasm-plugin-cant-do}

- Acessar o sistema diretamente. Um build `wasm32` recusa na compilação `std.fs`, `std.net`, `std.process`, `std.thread`, `std.http`, `std.sqlite`, `std.c` e os outros módulos de sistema do Calx (veja o [alvo WebAssembly](https://calxlang.com/reference/command/#webassembly-wasm32) do Calx). Use as funções do host no lugar, como [dados e configuração](data-and-config.md) e [E/S assíncrona](async-io.md), com as capacidades delas.
- Rodar em paralelo. `parallel for` roda suas voltas uma depois da outra.
- Importar algo que não sejam as funções do host. O servidor recusa um módulo que importe de um módulo diferente de `calcite_v1`, exceto os ganchos que o próprio build do Calx adiciona.
- Carregar um pacote de dados. A pasta `data/` de um pacote só é carregada para um plugin que roda de forma nativa e, com `require-trusted-plugins=true`, só para um confiável. `data_pack_file` retorna `unsupported`. Já [`data_pack_put`](registries.md#a-data-pack-of-its-own) funciona e cria um datapack enquanto o plugin carrega.

Ele também roda de forma diferente de um build nativo: `usize` tem 32 bits, `plugin-heap-mb` limita a memória de cada uma das instâncias dele, uma chamada que passa do orçamento de tempo é parada onde estiver, e, quando uma chamada é parada ou entra em pânico, perde-se o que o módulo guardava na memória entre chamadas ([Falhas](capabilities-and-budgets.md#faults)). O [guia de configuração](../guide/configuration.md#plugins) traz os detalhes.
