---
title: API de host para plugins
description: Como um plugin chama o Calcite pela calcite_v1, o SDK que a envolve e as páginas do guia por área.
---

# API de host para plugins

Um plugin do Calcite é uma biblioteca nativa em Calx ou um módulo WebAssembly. Os dois chamam o servidor por uma única ABI plana, a `calcite_v1`, definida em [`plugins/api/v1/calcite_v1.toml`](../../../../../plugins/api/v1/calcite_v1.toml). A [referência](../../../../../docs/plugins/api/README.md) (em inglês) é gerada a partir desse arquivo e lista cada função, evento, provedor, status e layout. Estas páginas explicam como usá-los.

## O SDK {#the-sdk}

Plugins escritos em Calx usam o SDK em [`plugins/sdk/`](../../../../../plugins/sdk/), que tem três módulos:

| Módulo | O que é |
| --- | --- |
| `calcite` | Gerado a partir do esquema: constantes como `LOG_LEVEL_INFO` e `CAP_FILES`, registros como `PlayerInfo`, um tipo por tipo de handle, como `Player`, e um tipo de contexto por escopo, cujos métodos são as funções que esse escopo pode chamar. |
| `calcite.attrs` | Os atributos: `@plugin`, `@on`, `@command`, `@every`, `@override` e os demais. Eles escrevem as exportações do plugin e registram cada parte no carregamento. |
| `calcite.kit` | Funções auxiliares escritas à mão que os atributos usam e os plugins chamam: `Text`, `Event`, `tell`, `reply`, registros armazenados, tarefas, mensagens e E/S assíncrona. |

Um plugin lista suas partes em uma única struct `@plugin`. Cada função com atributo vira uma parte com o nome dela em UpperCamelCase, então `count` vira `Count`:

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{every, plugin}

@plugin(id: "census", name: "Census", version: "0.1.0")
pub struct Census {
    count: Count
}

@every(ticks: 1200)
pub fn count(ctx: GlobalCtx) ! AbiError {
    let players = try ctx.server_players()
    try ctx.log(LOG_LEVEL_INFO, "{players.len()} players online")
}
```

Uma parte que a struct não lista nunca é executada. A menos que o plugin a nomeie em outro lugar, como nomeia a parte de uma tarefa para agendá-la, o build falha no atributo dela:

```text
`count` is an `@every` timer that no `@plugin` struct lists, so it never runs: add `count: Count` to the plugin's `@plugin` struct
```

[Seu primeiro plugin nativo em Calx](../../docs/plugins/first-plugin.md) compila e carrega um.

## Contextos e escopos {#contexts-and-scopes}

Cada chamada roda em um contexto que o host criou para ela, e toda função recebe esse contexto como primeiro argumento. O SDK entrega o contexto ao handler como um de quatro tipos, e cada tipo só tem os métodos que seu escopo pode chamar, então uma chamada do escopo errado não compila.

| Escopo | Contexto | Executa |
| --- | --- | --- |
| region | `RegionCtx` | Eventos, comandos de jogador e tarefas e mensagens de um jogador, entidade ou chunk, na região dona deles. Views de qualquer coisa na região valem até o handler retornar. |
| global | `GlobalCtx` | O carregamento e o descarregamento, os timers `@every`, as mensagens para a instância global e os comandos do console. |
| worldgen | `WorldgenCtx` | Os estágios de chunk de um provedor de worldgen, nas threads de trabalho de chunks. |
| net | `NetCtx` | Conexões fora do jogo: pings de status, logins, configuração e pacotes brutos. |

Um contexto dura o mesmo que seu handler. Handles, como `Player` ou `Task`, podem ser guardados e enviados entre regiões. Um handle cujo jogador saiu ou cuja entidade não existe mais gera `stale_handle`.

## Erros {#errors}

Uma chamada que falha gera um `AbiError`. Seu `code` é um status negativo e `name()` é o nome do status, como `not_found`. `last_error` dá o motivo por extenso, para uma linha de log. Qualquer chamada pode falhar com estes:

| Status | Quando |
| --- | --- |
| `unsupported` | O host não oferece a função ou o recurso dela. |
| `missing_capability` | O plugin não recebeu a capacidade de que a função precisa. |
| `wrong_phase` | A função só funciona enquanto o plugin carrega, e o carregamento já terminou. |
| `stale_context` | O contexto foi mantido além do seu handler. |
| `budget_exceeded` | O plugin passou do seu orçamento de tick ou registrou log demais em uma chamada. |

Cada página do guia lista os status que suas próprias chamadas geram. Todos os status estão na [referência](../../../../../docs/plugins/api/README.md#statuses).

## Recursos e capacidades {#features-and-capabilities}

Um recurso é algo que o host oferece, e `has_feature` consulta um, como `FEATURE_ASYNC_IO`. Uma capacidade é algo que o plugin tem permissão para fazer, e `has_capability` consulta uma. Um plugin solicita suas capacidades em `plugin.toml`:

```toml
id = "notes"
version = "0.1.0"
api_version = "1.0"
capabilities = ["files", "net_http"]
```

Das 21 capacidades, 9 são concedidas mediante solicitação, como `files`. As outras 12, como `providers`, `console` ou `net_http`, também precisam ser concedidas pelo operador em `plugins/capabilities.toml`:

```toml
[plugins.notes]
grant = ["net_http"]
```

A [referência](../../../../../docs/plugins/api/README.md#capabilities) indica quais são quais.

## Versões {#versions}

Um plugin compilado para `calcite_v1` carrega em qualquer Calcite com a versão maior 1 da ABI. Versões menores apenas adicionam funções, eventos e provedores, então um plugin verifica `has_feature` antes de depender de algo mais novo que sua própria compilação. Os IDs são resolvidos pelo nome no carregamento, nunca compilados no código, então os plugins continuam funcionando entre atualizações do Minecraft.

## Status {#status}

As páginas descrevem o esquema 1.0 atual, que ainda pode receber adições antes do lançamento da 1.0. O host ainda não implementa todas as funções nem dispara todos os eventos. Uma função que ele não implementa retorna `unsupported`, e cada página diz em uma linha quais de suas chamadas, eventos e provedores ainda não funcionam.

## Páginas {#pages}

1. [Seu primeiro plugin nativo em Calx](../../docs/plugins/first-plugin.md)
2. [Chamadas ao host](../../docs/plugins/calling-the-host.md)
3. [Eventos](../../docs/plugins/events.md)
4. [Jogadores](../../docs/plugins/players.md)
5. [Entidades](../../docs/plugins/entities.md)
6. [Mundos e blocos](../../docs/plugins/worlds-and-blocks.md)
7. [Inventários](../../docs/plugins/inventories.md)
8. [Objetos virtuais](../../docs/plugins/virtual-objects.md)
9. [Comandos e permissões](../../docs/plugins/commands-and-permissions.md)
10. [Dados e configuração](../../docs/plugins/data-and-config.md)
11. [Tarefas e mensagens](../../docs/plugins/tasks-and-messages.md)
12. [Serviços](../../docs/plugins/services.md)
13. [Registros do jogo](../../docs/plugins/registries.md)
14. [Provedores](../../docs/plugins/providers.md)
15. [Geração de mundo](../../docs/plugins/worldgen.md)
16. [Pacotes brutos e clientes com mods](../../docs/plugins/raw-packets.md)
17. [E/S assíncrona](../../docs/plugins/async-io.md)
18. [Pacotes de recursos](../../docs/plugins/resource-packs.md)
19. [Como empacotar um plugin nativo](../../docs/plugins/packaging.md)
20. [Como compilar um plugin WASM](../../docs/plugins/wasm.md)
21. [Recarregar ao vivo](../../docs/plugins/reloading.md)
22. [Capacidades e orçamentos](../../docs/plugins/capabilities-and-budgets.md)
23. [Testar um plugin](../../docs/plugins/testing.md)
