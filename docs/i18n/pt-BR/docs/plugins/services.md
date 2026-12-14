---
title: Serviços
description: Funções que um plugin exporta com um nome e uma versão para outros plugins chamarem.
---

# Serviços

Um serviço é um conjunto de funções que um plugin exporta para outros chamarem, com bytes de entrada e bytes de saída, seja cada plugin nativo ou WebAssembly. Um plugin exporta um serviço por nome e versão semântica enquanto carrega, e outro o procura pelo ID do plugin que o exporta, pelo nome e por um requisito de versão, e então chama as funções dele por índice.

As chamadas exigem o recurso `services` e a capacidade `messaging`, que é concedida mediante solicitação.

## Exportar {#exporting}

`@export_service(name:, version:)` vai em `fn(ctx, input: List<u8>) -> List<u8>`, que também pode falhar com `AbiError`. Ele exporta o serviço quando o plugin carrega e executa a função em cada chamada, no escopo de quem chama, com os argumentos em `input`; o que ela retorna é o resultado de quem chama. O padrão de `version` é `1.0.0`.

Este banco guarda um total de moedas e exporta um serviço de depósito que soma ao total e responde com o novo total como texto:

```calx
import calcite.{AbiError, GlobalCtx, STATUS_BAD_ARGUMENT}
import calcite.attrs.{Owner, export_service, plugin, save}

@plugin(id: "bank", name: "Bank", version: "1.0.0")
pub struct Bank {
    vault: Vault
    deposit: Deposit
}

@save(per: Owner.Global)
pub struct Vault {
    pub coins: i32 = 0
}

@export_service("bank.deposit", version: "1.1.0")
pub fn deposit(ctx: GlobalCtx, input: List<u8>) -> List<u8> ! AbiError {
    if input.len() != 1 { fail AbiError { code: STATUS_BAD_ARGUMENT } }
    var v = try Vault.of(ctx)
    v.coins += i32(input[0])
    try v.put(ctx)
    return "{v.coins}".to_bytes()
}
```

Uma chamada a um serviço exportado chega como uma chamada `service`: seu alvo é o handle do serviço, e sua entrada começa com o índice da função, em 4 bytes, seguido dos argumentos. `@export_service` dá a cada serviço uma função e ignora o índice. Um plugin que trata as chamadas `service` por conta própria pode dar várias a um serviço.

## Chamar um serviço {#calling}

`service_lookup` encontra o serviço e `service_call` chama uma das funções dele. Esta loja deposita 5 moedas no banco acima quando um jogador executa `/sell`:

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "shop", name: "Shop", version: "1.0.0")
pub struct Shop {
    sell: Sell
}

@command("sell")
pub fn sell(ctx: GlobalCtx, src: Source) -> Text ! Text {
    _ = src
    let bank = match ctx.service_lookup("bank", "bank.deposit", "^1.1") {
        ok(s) => s,
        err(_) => fail Text.plain("The bank isn't open."),
    }
    let total = match ctx.service_call(bank, 0, [5]) {
        ok(out) => String.from_utf8(out) ?? String("?"),
        err(e) => fail Text.plain("The bank refused: {e.name()}."),
    }
    return Text.plain("Sold. The bank holds {total} coins.")
}
```

Um serviço roda dentro da chamada de quem o chama, no escopo de quem chama, e o que ele faz passa a fazer parte dessa chamada. Quando a chamada mais externa tem sucesso, o que cada serviço alcançado por ela fez permanece junto. Quando essa chamada falha ou tem uma falha grave, tudo é desfeito, incluindo as gravações de dados, mensagens, tarefas e mudanças em jogadores dos serviços. Dentro de uma mesma chamada externa, um serviço lê o que uma chamada anterior a ele gravou.

Um serviço que falha ou tem uma falha grave desfaz o próprio trabalho e o que ele chamou, e quem o chamou recebe o status e continua. Uma falha grave conta para o serviço que a teve, nunca para quem o chamou, e falhas suficientes desativam o plugin do serviço como desativariam qualquer plugin.

Um plugin não pode chamar os próprios serviços, nem um plugin que já está rodando na cadeia de chamadas, incluindo quem chamou quem o chama.

## Chamadas {#calls}

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `service_export(name, version)` | Exporta um serviço e retorna seu handle. Instância global, enquanto o plugin carrega. | `bad_argument` para um nome ou versão inválidos, `conflict` quando o plugin já exporta esse nome. |
| `service_lookup(plugin, name, version)` | Encontra um serviço de outro plugin cuja versão atende a um requisito, como `^1.2`, e retorna seu handle. Região, instância global e thread de rede. | `not_found` quando o plugin não está carregado ou não exporta esse serviço, `bad_argument` para um ID, nome ou requisito malformado. |
| `service_call(service, function, input)` | Chama uma função de um serviço, pelo índice, no escopo de quem chama, e retorna seu resultado. O serviço define o que `input` e o resultado contêm. Região, instância global e thread de rede. | Os status abaixo. |

Com o que `service_call` falha:

| Status | Quando |
| --- | --- |
| `stale_handle` | O plugin do serviço foi desativado ou descarregado depois da busca. |
| `denied` | O serviço é do próprio chamador, ou o plugin dele já está rodando nesta cadeia de chamadas, ou a cadeia tem 8 chamadas de profundidade. |
| `service_failed` | O serviço entrou em pânico, gerou um trap, passou do próprio combustível ou tempo, ou respondeu com mais de 1 MiB. Nada do que ele fez permanece. |
| `budget_exceeded` | O que o serviço fez deixaria quem chama acima do próprio orçamento. |
| `bad_argument` | `input` passa de 1 MiB. |
| O status do próprio serviço | O serviço falhou com um status negativo, que quem chama recebe sem mudança. Nada do que ele fez permanece. |

Referência (em inglês): [service](../../../../../docs/plugins/api/service.md).
