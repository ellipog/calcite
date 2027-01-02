<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/logo/calcite-banner-dark.png">
    <img alt="Calcite" src="../../assets/logo/calcite-banner.png" width="100%">
  </picture>
</p>

O Calcite é um servidor para Minecraft: Java Edition 26.4.1 com paridade completa com o vanilla, escrito do zero em [Calx](https://calxlang.com). Os jogadores entram com o jogo normal, e ele roda como o servidor da própria Mojang enquanto lê e grava os mesmos mundos, datapacks e `server.properties`.

[Baixar](https://calcitemc.com/pt/download) · [Documentação](https://calcitemc.com/pt/docs) · [Plugins](https://calcitemc.com/pt/plugins) · [Estatísticas](https://calcitemc.com/pt/github) · [Discord](https://calcitemc.com/discord)

[English](../../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Español](README.es.md) · Português · [Norsk](README.nb.md) · [Svenska](README.sv.md) · [Deutsch](README.de.md) · [Polski](README.pl.md) · [Русский](README.ru.md)

## Recursos

- **Sobrevivência:** mobs, combate, redstone, plantações, comércio, encantamentos, invasões, o Nether, o End e os chefes, como no vanilla.
- **Mundos:** o mesmo terreno do vanilla a partir da mesma seed. Um mundo pode [ir do vanilla para o Calcite e voltar](https://calcitemc.com/pt/docs/vanilla#moving-a-world). Faça backup antes.
- **Comandos e datapacks:** os comandos do vanilla, e datapacks com funções, receitas, loot tables e geração de mundo.
- **Contas e chat:** modo online com contas da Mojang, chat assinado e proxies Velocity.
- **Reinícios:** os jogadores continuam conectados enquanto o servidor reinicia ou passa para uma build nova, no Linux e no macOS.
- **Crashes:** o servidor volta a iniciar sozinho, e os jogadores estão de volta no mundo [cerca de um segundo depois](https://calcitemc.com/pt/docs/hosting#what-a-crash-costs-a-player), sem precisar entrar de novo, no Linux e no macOS.
- **Plugins:** plugins nativos e plugins WebAssembly em sandbox, pela API do próprio Calcite. Eles podem adicionar blocos, itens e mundos, e [substituir o terreno, a IA dos mobs, o combate e mais](pt-BR/docs/plugins/providers.md). Podem ser recarregados com o servidor rodando, e um plugin feito para o Calcite 1.0 continua funcionando em todas as versões 1.x.
- **Hospedagem:** builds para Windows, Linux e macOS, uma imagem Docker, eggs para Pterodactyl e Pelican, pré-geração de chunks e um profiler.

## Limites

- **Uma única thread executa o tick de todas as entidades**, como no vanilla. Gerar, iluminar, carregar e salvar chunks, e codificar e comprimir pacotes, acontece em outras threads. Com três processadores ou mais, também a geração natural de mobs, os ticks aleatórios, a chuva e a neve, se os jogadores estiverem longe uns dos outros. Com [`parallel-regions=false`](https://calcitemc.com/pt/docs/configuration#multithreading), isso também fica em uma única thread.
- **Plugins e mods de outros servidores não funcionam no Calcite como estão.** Isso inclui plugins de Bukkit, Spigot e Paper, e mods de Fabric, Forge e NeoForge. Um [conversor](../../tools/jar2calcite.calx) para plugins de Bukkit e Paper está sendo criado. Poucos plugins funcionam com ele por enquanto, e com `--inspect` ele diz o que falta em cada um.
- **No Windows**, um reinício faz todos os jogadores se reconectarem, e um servidor que sofre um crash fica fora do ar até você iniciá-lo de novo.

## Rode um servidor

Um comando baixa a nightly mais recente, confere o download e configura tudo com algumas perguntas em inglês, incluindo a do EULA do Minecraft.

No Windows, no PowerShell:

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

No Linux:

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

O instalador usa as nightlies, a não ser que você escolha as versões estáveis. Uma nightly é compilada toda noite com as mudanças mais recentes. Uma versão estável é para você se prefere uma build que há algum tempo só recebe correções a ter as últimas novidades. Instale-a com o primeiro destes comandos no Windows ou com o segundo no Linux:

```powershell
irm https://calcitemc.com/install-stable.ps1 | iex
```

```sh
curl -fsSL https://calcitemc.com/install-stable.sh | sh
```

Depois dá para [trocar de uma para a outra](https://calcitemc.com/pt/docs/start#nightlies-and-stable-releases).

[Servidor de Minecraft para jogar com amigos](pt-BR/docs/guide/friends.md) explica como os outros entram. Os passos abaixo fazem o mesmo à mão.

Nestes comandos, `eula=true` significa que você concorda com o [EULA do Minecraft](https://aka.ms/MinecraftEULA).

**Linux e macOS**

```sh
curl -fsSL https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz | tar -xz
cd calcite
echo "eula=true" > eula.txt
./calcite
```

No Linux ARM64 o arquivo é `calcite-linux-arm64.tar.gz`, e em um Mac com Apple Silicon, `calcite-macos-arm64.tar.gz`. Em um sistema Linux mínimo, talvez você precise instalar antes [a libcurl e os certificados CA](https://calcitemc.com/pt/docs/start#download-a-nightly).

**Windows** (PowerShell)

```powershell
curl.exe -LO https://calcitemc.com/download/archive/calcite-windows-x64.zip
Expand-Archive calcite-windows-x64.zip .
cd calcite
Set-Content eula.txt "eula=true"
.\start.cmd
```

**Docker**

```sh
docker run -d -it --name calcite -p 25565:25565 \
  -v calcite-data:/data -e EULA=true --stop-timeout 60 \
  ghcr.io/ellipog/calcite:nightly
```

Esses comandos baixam a nightly mais recente. Para a última versão estável, baixe de `https://calcitemc.com/download/archive/release/` em vez de `https://calcitemc.com/download/archive/`, ou use a imagem Docker `ghcr.io/ellipog/calcite:latest`.

Na primeira vez, o servidor baixa da Mojang alguns megabytes de dados do jogo e cria um mundo novo. Quando está pronto, ele mostra isto, e você pode entrar em `localhost`:

```text
   calcite   Minecraft 26.4.1 · pronto em 1567.1 ms

  ›  Endereço   localhost:25565
  ›  Contas     verificadas com a Mojang
  ›  Mundo      Default, 10 chunks de visão, 10 simulados
  ›  Jogadores  até 20
```

A [página de download](https://calcitemc.com/pt/download) tem todas as builds, incluindo uma para processadores sem AVX2, e pode colocar no arquivo suas configurações, sua whitelist e seus operadores. [Primeiros passos](pt-BR/docs/guide/start.md) explica cada etapa e como compilar o Calcite a partir do código-fonte.

Uma vez por hora, o servidor avisa ao calcitemc.com que está rodando, com [um ID aleatório e nada mais](https://calcitemc.com/pt/docs/configuration#heartbeat). Para desativar isso, use `heartbeat=false` em `calcite.properties`.

## Benchmarks

<p>
  <picture>
    <source media="(min-width: 700px) and (prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-dark.png">
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-phone-dark.png">
    <source media="(max-width: 699px)" srcset="../../assets/readme/worldgen-phone.png">
    <img alt="Gráfico de barras dos chunks do terreno do vanilla gerados por segundo com 32 threads. Os números estão na tabela abaixo." src="../../assets/readme/worldgen.png" width="100%">
  </picture>
</p>

Chunks do terreno do vanilla gerados por segundo, por número de threads:

<!-- worldgen: written by `bun run readme` in site/ from bench/results -->

| Servidor | 1 thread | 8 threads | 32 threads |
| --- | ---: | ---: | ---: |
| **Calcite** | **599** | **3.721** | **5.539** |
| Pumpkin | 129 | 519 | 1.346 |
| C2ME | 83 | 665 | 1.265 |
| Paper | 90 | 668 | 797 |
| Vanilla | 63 | 230 | 253 |

<!-- /worldgen -->

Medido em um i9-13900K com Linux, a mediana de 3 execuções. O Calcite usou o Minecraft 26.4.1, o Pumpkin o 26.4 e os outros o 26.3. Com 1 e 8 threads, o processo inteiro do Pumpkin fica limitado a esse número de threads, enquanto nos outros só as threads que geram ficam.

Mais medições da mesma máquina:

| Medição | Resultado |
| --- | --- |
| O cliente da Mojang entra em um mundo novo com distância de renderização 32 (Minecraft 26.4) | Ele tem todos os 3.725 chunks depois de 3,2 s |
| Esse cliente voa a 269 blocos por segundo, 25 vezes a velocidade normal | Ele tem em média 98,4% dos chunks à vista, e nunca menos de 93,6% |
| Memória do servidor sem ninguém online, com esse jogador parado e, no máximo, enquanto ele voa | 176 MiB, 791 MiB e 1.365 MiB |
| Iluminar terreno, em comparação com o motor de luz do vanilla (Minecraft 26.4.1) | 4,6 vezes mais rápido, com a mesma luz |

O tempo que um tick leva ainda não foi comparado com o de outros servidores. [A página de benchmarks](../../bench/README.md) tem todos os resultados e explica como rodar cada um.

## Plugins

Um plugin é escrito em Calx, e o mesmo código pode ser compilado como biblioteca nativa ou como módulo WebAssembly que roda em sandbox. Este muda a mensagem de quando um jogador entra:

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    let message = try Text.plain("{name} is here").component(ctx)
    try ctx.event_set_field(String("message"), message)
}
```

Comece pelo [seu primeiro plugin](pt-BR/docs/plugins/first-plugin.md), ou leia os [plugins de exemplo](pt-BR/plugins/samples/README.md).

## Como ele é conferido com o vanilla

O [banco de testes](../../rig/README.md) dá ao vanilla e ao Calcite a mesma entrada e compara bit a bit o que sai: terreno, luz, pacotes, mobs, redstone, fluidos, combate, itens, datapacks e comandos em mais de mil sessões de jogo e suítes de verificação. Cada pull request executa as partes que pode afetar.

O Calcite tem paridade completa com o vanilla em tudo o que um jogador, uma farm ou um datapack possa perceber. Nenhuma das diferenças deliberadas muda a redstone, o combate ou a IA dos mobs; todo ponto em que ele é diferente de propósito, como bugs e exploits corrigidos, está [em uma lista](../../rig/differences/README.md), e qualquer outra coisa é um bug.

## Documentação

**Rode um servidor:** [Primeiros passos](pt-BR/docs/guide/start.md) · [Servidor de Minecraft para jogar com amigos](pt-BR/docs/guide/friends.md) · [Migrar do vanilla ou do Paper](pt-BR/docs/guide/vanilla.md) · [Configuração](pt-BR/docs/guide/configuration.md) · [Servidor de Minecraft no Docker](pt-BR/docs/guide/docker.md) · [Egg para Pterodactyl e Pelican](pt-BR/docs/guide/pterodactyl.md) · [Reinícios, crashes e hospedagem](pt-BR/docs/hosting.md) · [Como tirar o lag do servidor](pt-BR/docs/guide/lag.md) · [Analisar o lag do servidor](pt-BR/docs/guide/profiling.md) · [Como pré-gerar chunks](pt-BR/docs/pregen.md) · [Atrás de um proxy](pt-BR/docs/guide/proxies.md) · [O console](pt-BR/docs/guide/console.md) · [Gravação e replay](pt-BR/docs/guide/recording.md) · [Mapas de mundos e geradores](pt-BR/docs/guide/maps.md)

**Escreva plugins:** [Seu primeiro plugin](pt-BR/docs/plugins/first-plugin.md) · [API de plugins, com todos os guias](pt-BR/plugins/api/HOST_API.md) · [Referência da API](pt-BR/docs/plugins/api/README.md) · [Empacotamento](pt-BR/docs/plugins/packaging.md) · [WebAssembly](pt-BR/docs/plugins/wasm.md) · [Testes](pt-BR/docs/plugins/testing.md) · [Exemplos](pt-BR/plugins/samples/README.md)

**Trabalhe no Calcite** (em inglês): [Como contribuir](../../CONTRIBUTING.md) · [Código-fonte](../../src/README.md) · [Banco de testes](../../rig/README.md) · [Benchmarks](../../bench/README.md) · [Gerador de dados](../../oracle/datagen/README.md) · [Site](../../site/README.md) · [Plano de desenvolvimento](../PLAN.md) · [Registro de decisões](../decisions.md)

## Ajuda e contribuições

Relate bugs e peça recursos nas [issues do GitHub](https://github.com/ellipog/calcite/issues), e tire dúvidas no [Discord](https://calcitemc.com/discord). [CONTRIBUTING](../../CONTRIBUTING.md) explica como enviar uma mudança. Números como CAL-163 e CLX-580 na documentação e nos commits são números internos de tarefas.

## Licença

O Calcite é código aberto sob a [Licença MIT](../../LICENSE), e [NOTICE](../../NOTICE) lista o que está sob outras licenças. Um plugin pode ter qualquer licença.

O Calcite não contém código nem recursos da Mojang. Ele lê os dados do vanilla do JAR do cliente da Mojang, seja de uma cópia instalada do jogo ou baixando só essa parte do JAR.

Não é um produto oficial do Minecraft, nem é aprovado ou associado à Mojang ou à Microsoft.
