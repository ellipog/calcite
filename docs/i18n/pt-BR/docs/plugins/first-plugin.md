---
title: Seu primeiro plugin nativo em Calx
description: Compile um plugin a partir do código-fonte e confira a mensagem de inicialização sem iniciar o servidor.
---

# Seu primeiro plugin nativo em Calx

No Linux, use uma versão nightly do Calx que aceite `--plugin` e esteja no `PATH`. Na raiz do repositório do Calcite, copie o código do carregador, o `calx.toml` do repositório, o pacote de que ele depende e o SDK da mesma revisão para um diretório temporário. Crie os quatro arquivos a seguir nesse diretório, não na pasta `plugins` de um servidor em uso.

```sh
work=$(mktemp -d) &&
  mkdir -p "$work/bench" "$work/plugins/hello" &&
  cp calx.toml "$work/" &&
  cp -R src "$work/src" &&
  cp -R bench/properties "$work/bench/properties" &&
  cp -R plugins/sdk "$work/plugins/sdk" &&
  cd "$work"
```

```text
calx.toml
bench/
  properties/
src/try_hello.calx
plugins/
  sdk/
  hello/
    plugin.toml
    calx.toml
    hello.calx
```

## Escreva o plugin {#write-the-plugin}

`plugins/hello/plugin.toml`

```toml
id = "hello"
version = "0.1.0"
api_version = "1.0"
```

`plugins/hello/calx.toml`

```toml
[package]
name = "hello"
version = "0.1.0"

[dependencies]
calcite = { path = "../sdk" }
```

Como o ID do plugin é `hello`, o Calcite procura `hello.calx` por padrão. Um ID de plugin tem de 1 a 64 letras minúsculas, dígitos, `_` e `-`, e começa com uma letra. Ele também é o namespace das entradas que o plugin registra, então o Calcite não carrega um plugin com o ID `minecraft`, o namespace do vanilla, nem `calcite`, o dele. Durante o carregamento, a função `abi.log` do SDK registra uma mensagem de nível 2 (informação). O carregador também exige `on_call`, mesmo que o plugin não trate nenhuma chamada.

`plugins/hello/hello.calx`

```calx
import calcite.abi

@export_c("calcite_v1_on_load")
fn on_load(ctx: u64) -> i32 {
    return abi.log(ctx, 2, String("Hello from Calx!"))
}

@export_c("calcite_v1_on_call")
fn on_call(_ctx: u64, _kind: u32, _target: u64, _input_len: u32) -> i32 {
    return 0
}
```

## Execute o carregador {#run-the-loader}

O programa define diretamente o equivalente a `compile-source-plugins=true` e `trusted-source-plugins=hello`. Isso permite compilar localmente com `--safe-only`, mas não carregar uma biblioteca pré-compilada. Deixe `trusted-plugins` vazio. O código nativo roda no processo hospedeiro, sem isolamento. Confie apenas no código que você revisou.

`src/try_hello.calx`

```calx
import plugin.loader.{Notice, PluginHost, Settings}
import plugin.notices.{why}
import server.i18n.{Locale}

fn main() {
    var host = PluginHost.start(Settings { compile_source: true, trusted_source: [String("hello")] }, [])
    for n in host.take_notices() {
        match n {
            Notice.Refused(id, problem) => panic("{id}: {why(problem, Locale.En)}"),
            Notice.Log(id, _, text) => println("{id}: {text}"),
            Notice.Loaded(id, version, _, _) => println("Loaded {id} {version}"),
            _ => {},
        }
    }
    host.shutdown()
}
```

```sh
calx src/try_hello.calx
```

Execute o comando no diretório temporário e confira as duas linhas. A primeira vem do plugin e a segunda confirma que o carregador o aceitou.

```text
hello: Hello from Calx!
Loaded hello 0.1.0
```

Para testar um plugin em um servidor de verdade, comece por `plugins/samples/template` e siga [Testar um plugin](testing.md).
