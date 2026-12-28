---
title: Como fazer um plugin de Minecraft sem Java
description: Quatro jeitos de adicionar coisas a um servidor de Minecraft sem escrever Java, com pacotes de dados, Skript, Kotlin ou Calcite, e um primeiro plugin com um comando e uma mensagem de entrada.
---

# Como fazer um plugin de Minecraft sem Java

| Jeito | Funciona em | O que você escreve |
| --- | --- | --- |
| [Pacote de dados](#data-packs) | Qualquer servidor da Java Edition | Comandos do Minecraft e JSON |
| [Skript](#skript) | Paper | Frases em inglês |
| [Plugin do Calcite](#a-plugin-for-calcite) | Calcite | Calx, ou outra linguagem que gere WebAssembly |
| Kotlin | Paper | Kotlin, com a mesma API dos plugins em Java |

Se os próprios comandos do Minecraft dão conta, use um pacote de dados. Ele funciona em qualquer servidor e não precisa de nenhum outro programa.

## Um plugin para o Calcite {#a-plugin-for-calcite}

Este plugin muda a mensagem de quando alguém entra e adiciona um comando que rola um dado. O servidor o compila para você ao iniciar. Ele foi testado no Calcite 1.0.0 no Linux.

### Preparar tudo {#get-ready}

1. [Instale o Calcite](start.md) e inicie-o uma vez.
2. [Instale o Calx](https://calxlang.com/guide/install/), a linguagem em que o Calcite é escrito, na mesma máquina. Depois abra um novo terminal.
3. Na pasta do servidor, baixe os arquivos com que os plugins são compilados. Coloque a sua versão do Calcite no lugar de `1.0.0`, nos dois lugares:

   ```sh
   curl -L https://github.com/ellipog/calcite/archive/refs/tags/v1.0.0.tar.gz | tar xz --strip-components=1 calcite-1.0.0/plugins/sdk
   ```

4. Defina estas duas opções em `calcite.properties`:

   ```properties
   compile-source-plugins=true
   trusted-source-plugins=greeter
   ```

### Escrever {#write-it}

Crie uma pasta `plugins/greeter` com estes três arquivos.

`plugin.toml` diz o que o plugin é e o que ele pode fazer:

```toml
id = "greeter"
name = "Greeter"
version = "0.1.0"
api_version = "1.0"
capabilities = ["events", "commands"]
```

`calx.toml` diz com o que ele é compilado:

```toml
[package]
name = "greeter"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]

[dependencies]
calcite = { path = "../sdk" }
```

`greeter.calx` é o plugin:

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
    roll: Roll
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    let message = try Text.plain("{name} is here").component(ctx)
    try ctx.event_set_field(String("message"), message)
}

@command("roll")
pub fn roll(ctx: GlobalCtx) -> Text ! Text {
    let n = (try ctx.random_u64()) % 6 + 1
    return Text.plain("You rolled {n}")
}
```

### Rodar {#run-it}

Digite `restart` no console. O log diz:

```text
Loaded plugin greeter 0.1.0 (native)
```

Digite `roll` no console, ou `/roll` no jogo:

```text
You rolled 3
```

### Mudar {#change-it}

Troque `You rolled {n}` por outra coisa e salve o arquivo. Depois digite:

```text
plugin reload greeter
```

A nova versão começa a rodar cerca de um segundo depois, e os jogadores continuam conectados. Se ela não compilar, a antiga continua rodando e o log diz o que está errado.

### Continuar a partir daqui {#go-on-from-here}

- [O que um plugin pode fazer](../../plugins/api/HOST_API.md), com um guia para cada parte: [comandos](../plugins/commands-and-permissions.md), [eventos](../plugins/events.md), [dados salvos](../plugins/data-and-config.md), [menus](../plugins/inventories.md).
- [Plugins de exemplo](../../plugins/samples/README.md): casas, pedidos de teleporte, um filtro de chat e entregas de suprimentos.
- [Empacote-o](../plugins/packaging.md) para outros servidores e para a [loja de plugins](https://calcitemc.com/pt/plugins).

### Outras linguagens {#other-languages}

Um plugin do Calcite também pode ser um [módulo WebAssembly](../plugins/wasm.md), e serve qualquer linguagem que consiga gerar um e chamar funções em C. O [Ridgeline](https://github.com/nyxiereal/Ridgeline) é escrito em C. As funções estão em `plugins/sdk/include/calcite_v1.h`.

## Pacotes de dados {#data-packs}

Um pacote de dados é uma pasta de arquivos de texto na pasta `datapacks` do mundo. Ele pode adicionar receitas, saques, progressos e funções, que são listas de comandos que rodam quando algo acontece. A Minecraft Wiki tem [um guia](https://minecraft.wiki/w/Tutorial:Creating_a_data_pack). Pacotes de dados também funcionam no Calcite.

## Skript {#skript}

O [Skript](https://modrinth.com/plugin/skript) é um plugin para Paper que roda scripts escritos como frases, como `send "Hello" to player`. Coloque os scripts em `plugins/Skript/scripts` e digite `skript reload all`. Em 27 de dezembro de 2026, a versão mais nova dele era para o Minecraft 26.3.
