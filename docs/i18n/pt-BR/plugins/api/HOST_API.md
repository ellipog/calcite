---
title: API de host para plugins
description: O que os plugins do Calcite podem fazer, de blocos e mundos novos à própria IA de mobs e ao próprio combate, e a API e o SDK que eles usam.
---

# API de host para plugins

Um plugin do Calcite é uma biblioteca nativa em Calx ou um módulo WebAssembly. Os dois chamam o servidor por uma única ABI plana, a `calcite_v1`, definida em [`plugins/api/v1/calcite_v1.toml`](../../../../../plugins/api/v1/calcite_v1.toml). A [referência](../../../../../docs/plugins/api/README.md) (em inglês) é gerada a partir desse arquivo e lista cada função, evento, provedor, status e layout. Estas páginas explicam como usá-los.

## O que os plugins podem fazer {#what-plugins-can-do}

- **Adicionar coisas ao jogo:** [blocos, itens, mobs, fluidos e receitas](../../docs/plugins/registries.md) próprios.
- **Criar mundos:** [criar mundos](../../docs/plugins/worlds-and-blocks.md) enquanto o pessoal joga e [gerar o terreno deles](../../docs/plugins/worldgen.md), inteiro ou só uma etapa.
- **Mudar como o jogo funciona:** [substituir ou ajustar](../../docs/plugins/providers.md) o combate, a IA dos mobs, a busca de caminhos, a geração de mobs, o comportamento dos blocos, os fluidos, os saques, as trocas e as permissões.
- **Reagir ao que acontece:** os [eventos](../../docs/plugins/events.md) avisam o plugin, e muitos podem ser alterados ou cancelados.
- **Mostrar coisas só para alguns jogadores:** [hologramas, barras de chefe e blocos falsos](../../docs/plugins/virtual-objects.md) que não estão no mundo.
- **Conversar com os mods dos jogadores:** com [dados personalizados e pacotes brutos](../../docs/plugins/raw-packets.md).
- **Servir páginas web:** [no endereço por onde os jogadores entram](../../docs/plugins/web-pages.md).
- **Recarregar enquanto o pessoal joga:** [a nova versão assume](../../docs/plugins/reloading.md), e o que o plugin salvou continua lá.

O [Create Onward](https://calcitemc.com/pt/plugins/create), com as máquinas, os trens e as engenhocas do Create, e o [Sunstone](https://calcitemc.com/pt/plugins/sunstone), um mapa 3D ao vivo no navegador, são plugins.

## O SDK {#the-sdk}

Plugins escritos em Calx usam o SDK em [`plugins/sdk/`](../../../../../plugins/sdk/), e a maioria precisa de três dos módulos dele:

| Módulo | O que é |
| --- | --- |
| `calcite` | Gerado a partir do esquema: constantes como `LOG_LEVEL_INFO` e `CAP_FILES`, registros como `PlayerInfo`, um tipo por tipo de handle, como `Player`, e um tipo de contexto por escopo, cujos métodos são as funções que esse escopo pode chamar. |
| `calcite.attrs` | Os atributos: `@plugin`, `@on`, `@command`, `@every`, `@override` e os demais. Eles escrevem as exportações do plugin e registram cada parte no carregamento. |
| `calcite.kit` | Funções auxiliares escritas à mão que os atributos usam e os plugins chamam: `Text`, `Event`, `tell`, `reply`, registros armazenados, tarefas, mensagens e E/S assíncrona. |

Os módulos de itens, como `calcite.items`, `calcite.item_types`, `calcite.item_models` e `calcite.equipment`, editam e montam itens: veja [Inventários](../../docs/plugins/inventories.md) e [Eventos](../../docs/plugins/events.md). `calcite.abi` tem as funções brutas que os outros módulos chamam.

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

Cada chamada roda em um contexto que o host criou para ela, e toda função recebe esse contexto como primeiro argumento. O SDK entrega o contexto ao handler como um de seis tipos, e cada tipo só tem os métodos que seu escopo pode chamar, então uma chamada do escopo errado não compila.

| Escopo | Contexto | Executa |
| --- | --- | --- |
| region | `RegionCtx` | Eventos, comandos de jogador, mensagens para um jogador e tarefas de um jogador ou chunk, na região dona deles. Views de qualquer coisa na região valem até o handler retornar. |
| global | `GlobalCtx` | O carregamento e o descarregamento, os timers `@every`, as mensagens para a instância global e os comandos do console. |
| worldgen | `WorldgenCtx` | As chamadas de um provedor de worldgen: os estágios de chunk nas threads de trabalho de chunks, o ponto de nascimento e a busca de estruturas. |
| net | `NetCtx` | O tratamento de rede de uma conexão: pings de status, logins, configuração, pacotes brutos e payloads personalizados. |
| live | `LiveCtx` | As chamadas de uma [instância live](../../docs/plugins/live-instance.md), na thread do servidor, para plugins nativos com a capacidade `live`. O que as funções `live_*` dela alteram muda na hora, em qualquer lugar do servidor. |
| storage | `StorageCtx` | As chamadas de um provedor de armazenamento de mundos, na própria thread de trabalho dele. Veja [Armazenamento de mundos](../../../../../docs/plugins/STORAGE.md) (em inglês). |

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

Por padrão, um plugin recebe as capacidades que pede, exceto `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` e as listadas em `deny` em `plugins/capabilities.toml`. O proprietário precisa conceder essas seis capacidades explicitamente, mesmo a plugins confiáveis. Para elas, `deny` prevalece sobre `grant`.

Com `require-trusted-plugins=true` em `calcite.properties`, só 9 das 41 capacidades são concedidas mediante solicitação, como `files`. As outras 32, como `providers`, `console` ou `net_http`, também precisam ser concedidas pelo operador em `plugins/capabilities.toml`.

```toml
[plugins.notes]
grant = ["net_http"]
```

Nesse modo, um ID em `trusted-plugins` as recebe sem uma concessão, exceto as que sempre precisam de uma. A [referência](../../../../../docs/plugins/api/README.md#capabilities) indica quais são concedidas mediante solicitação, e [Capacidades e orçamentos](../../docs/plugins/capabilities-and-budgets.md) tem as regras. Sem o modo estrito, o servidor registra no log da inicialização quais dessas capacidades um plugin recebeu sem uma concessão.

## Versões {#versions}

A ABI está na versão 1.193. Um plugin compilado para `calcite_v1` carrega em qualquer Calcite com a versão maior 1 da ABI: o servidor verifica só a versão maior de `api_version`. A loja de plugins recusa um plugin WASM que chame uma função mais nova que o seu `api_version`, então informe a versão em que entrou a mais nova que você usa. Versões menores apenas adicionam funções, eventos e provedores, e a referência dá a versão em que cada um entrou. Em um servidor mais antigo, uma função mais nova retorna `unsupported`, então um plugin verifica `has_feature` ou `abi_version` antes de depender de uma. Os IDs são resolvidos pelo nome no carregamento, nunca compilados no código, então os plugins continuam funcionando entre atualizações do Minecraft.

A partir do Calcite 1.0, a API de plugins só recebe adições, então um plugin feito para a 1.0 continua funcionando em todas as versões 1.x do Calcite. Um plugin que fixa uma versão do Minecraft em `mc_version`, ou números de protocolo em `protocol`, ainda precisa de um servidor compatível.

## Status {#status}

As páginas descrevem a ABI 1.193, e o host tem todas as funções e todos os eventos dela. Um plugin ainda não pode assumir [as receitas nem o que é enviado a cada jogador](../../docs/plugins/providers.md#providers): reivindicar qualquer um dos dois falha com `unsupported`.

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
17. [Instâncias live](../../docs/plugins/live-instance.md)
18. [E/S assíncrona](../../docs/plugins/async-io.md)
19. [Pacotes de recursos](../../docs/plugins/resource-packs.md)
20. [Páginas web](../../docs/plugins/web-pages.md)
21. [Como empacotar um plugin nativo](../../docs/plugins/packaging.md)
22. [Como compilar um plugin WASM](../../docs/plugins/wasm.md)
23. [Recarregar ao vivo](../../docs/plugins/reloading.md)
24. [Capacidades e orçamentos](../../docs/plugins/capabilities-and-budgets.md)
25. [Testar um plugin](../../docs/plugins/testing.md)
26. [API da loja de plugins](../../docs/plugins/store-api.md)
27. [Portar um mod do Fabric](../../docs/plugins/porting-fabric.md)
28. [Portar um mod do NeoForge ou Forge](../../docs/plugins/porting-neoforge.md)
