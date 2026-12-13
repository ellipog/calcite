---
title: Serviços
description: Funções que um plugin exporta com um nome e uma versão para outros plugins chamarem.
---

# Serviços

Um serviço é um conjunto de funções que um plugin exporta para outros chamarem, com bytes de entrada e bytes de saída, seja cada plugin nativo ou WebAssembly. Um plugin exporta um serviço por nome e versão semântica enquanto carrega, e outro o procura pelo ID do plugin que o exporta, pelo nome e por um requisito de versão, e então chama as funções dele por índice.

Nada disso funciona ainda. As chamadas exigem o recurso `services`, que o host não oferece, e cada uma retorna `unsupported`. Por isso esta página não tem exemplo. Verifique `has_feature(FEATURE_SERVICES)` antes de contar com ele.

## Exportar {#exporting}

`@export_service(name:, version:)` vai em `fn(ctx, input: List<u8>) -> List<u8>`, que também pode falhar com `AbiError`. Ele exporta o serviço quando o plugin carrega e executa a função em cada chamada, no escopo de quem chama, com os argumentos em `input`; o que ela retorna é o resultado de quem chama. O padrão de `version` é `1.0.0`. Um plugin com uma parte `@export_service` falha ao carregar com `unsupported` até que as chamadas funcionem.

Uma chamada a um serviço exportado chega como uma chamada `service`: seu alvo é o handle do serviço, e sua entrada começa com o índice da função, em 4 bytes, seguido dos argumentos.

## Chamadas {#calls}

As chamadas exigem a capacidade `messaging`, que é concedida mediante solicitação.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `service_export(name, version)` | Exporta um serviço e retorna seu handle. Instância global, enquanto o plugin carrega. | `unsupported`. |
| `service_lookup(plugin, name, version)` | Encontra um serviço de outro plugin cuja versão atende a um requisito, como `^1.2`, e retorna seu handle. Região, instância global, worldgen e thread de rede. | `unsupported`. |
| `service_call(service, function, input)` | Chama uma função de um serviço, pelo índice, no escopo de quem chama, e retorna seu resultado. O serviço define o que `input` e o resultado contêm. Região, instância global, worldgen e thread de rede. | `unsupported`. |

Ainda não estão no host: `service_export`, `service_lookup`, `service_call`. Elas retornam `unsupported`.

Referência (em inglês): [service](../../../../../docs/plugins/api/service.md).
