---
title: Serviços
description: Funções que um plugin exporta com um nome e uma versão para outros plugins chamarem, e métodos que ele adiciona ao servidor de gerenciamento.
---

# Serviços

Um serviço é um conjunto de funções que um plugin exporta para outros chamarem, seja cada plugin nativo ou WebAssembly. Um plugin exporta um serviço por nome e versão semântica enquanto carrega, e outro o procura pelo ID do plugin que o exporta, pelo nome e por um requisito de versão, e então chama as funções dele por índice. Cada chamada é bytes de entrada e bytes de saída, e os serviços tipados do SDK transformam esses bytes em uma struct de argumentos e uma resposta.

As chamadas exigem o recurso `services` e a capacidade `messaging`, que é concedida mediante solicitação.

## Serviços tipados {#typed-services}

As funções de um serviço tipado são declaradas uma vez, cada uma como uma struct com os seus argumentos, e o plugin que exporta e quem o chama guardam cada um uma cópia das declarações que usam. O SDK escreve como os argumentos e a resposta viajam como bytes, e a qual função cada chamada chega:

- `@service_fn(service:, version:, index:, answer:)` vai na struct de argumentos de uma função. `service` é o nome do serviço, `version` a versão do serviço de que a declaração é, `index` o número da função no serviço, e `answer` o nome do tipo com que ela responde: `String`, um tipo numérico, `bool` ou uma struct `@nbt`. Uma resposta que é uma lista, um mapa ou um opcional vai dentro de uma struct `@nbt`. Uma função que não responde nada omite `answer`. A struct ganha `lookup(ctx, plugin)`, que procura o serviço no plugin com esse ID em qualquer versão com a mesma versão maior da declaração, e `call(ctx, service)`, que chama a função com os campos da struct como argumentos e devolve a resposta dela.
- `@export_fn` vai na função que implementa uma: `fn(ctx, args: T) -> A`, ou `fn(ctx, caller: String, args: T) -> A` para saber o ID do plugin que chama, onde `T` é a struct `@service_fn` e `A` a sua resposta, ou sem resultado quando não responde nada. O contexto é aquele de onde quem chama chama, um `RegionCtx`, `GlobalCtx` ou `NetCtx`, e a função pode falhar com `AbiError`. A compilação falha quando o resultado não é a resposta que `T` declara.
- `@export_service(name:, version:)` vai em uma struct cujos campos são as funções do serviço, cada um a parte de um `@export_fn`: uma struct com o nome da função em UpperCamelCase, como `ServeDeposit` para `serve_deposit`. A struct `@plugin` inclui a struct `@export_service`, não as funções. A menos que o plugin nomeie a parte dele em outro lugar, o build falha em um `@export_fn` que nenhuma struct `@export_service` inclui. Uma chamada vai para a função com o seu índice, qualquer que seja a ordem dos campos.

Um plugin cujo serviço inclui duas funções no mesmo índice, ou uma função cujo `@service_fn` é de outro serviço ou de outra versão maior, não carrega, e registra no log qual.

Este banco exporta um serviço de duas funções: `deposit`, só para a loja, e `balance`.

```calx
import calcite.{AbiError, GlobalCtx, STATUS_DENIED}
import calcite.attrs.{Owner, export_fn, export_service, nbt, plugin, save, service_fn}

@plugin(id: "bank", name: "Bank", version: "1.2.0")
pub struct Bank {
    vault: Vault
    service: BankService
}

@save(per: Owner.Global)
pub struct Vault {
    pub coins: i32 = 0
    pub deposits: i32 = 0
}

// The service's declarations, which its callers copy.
@nbt
pub struct Totals {
    pub coins: i32 = 0
    pub deposits: i32 = 0
}

@service_fn(service: "bank", version: "1.2.0", index: 0, answer: "i32")
pub struct Deposit {
    pub coins: i32
    pub note: String = ""
}

@service_fn(service: "bank", version: "1.2.0", index: 1, answer: "Totals")
pub struct Balance {}

@export_service("bank", version: "1.2.0")
pub struct BankService {
    deposit: ServeDeposit
    balance: ServeBalance
}

@export_fn
pub fn serve_deposit(ctx: GlobalCtx, caller: String, d: Deposit) -> i32 ! AbiError {
    if caller != "shop" { fail AbiError { code: STATUS_DENIED } }
    var v = try Vault.of(ctx)
    v.coins += d.coins
    v.deposits += 1
    try v.put(ctx)
    return v.coins
}

@export_fn
pub fn serve_balance(ctx: GlobalCtx, _: Balance) -> Totals ! AbiError {
    let v = try Vault.of(ctx)
    return Totals { coins: v.coins, deposits: v.deposits }
}
```

A loja copia a declaração que chama e deposita 5 moedas quando um jogador executa `/sell`:

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin, service_fn}
import calcite.kit.{Source, Text}

@plugin(id: "shop", name: "Shop", version: "1.0.0")
pub struct Shop {
    sell: Sell
}

@service_fn(service: "bank", version: "1.2.0", index: 0, answer: "i32")
pub struct Deposit {
    pub coins: i32
    pub note: String = ""
}

@command("sell")
pub fn sell(ctx: GlobalCtx, src: Source) -> Text ! Text {
    _ = src
    let bank = match Deposit.lookup(ctx, String("bank")) {
        ok(s) => s,
        err(_) => fail Text.plain("The bank isn't open."),
    }
    let sale = Deposit { coins: 5, note: String("sale") }
    let total = match sale.call(ctx, bank) {
        ok(n) => n,
        err(e) => fail Text.plain("The bank refused: {e.name()}."),
    }
    return Text.plain("Sold. The bank holds {total} coins.")
}
```

### Versões {#versions}

A versão de um serviço tipado, tanto em `@service_fn` quanto em `@export_service`, é uma versão de lançamento, três números como `1.2.0`, porque uma busca por versão maior não encontra nenhuma versão de pré-lançamento. `lookup` pede a versão maior da declaração, então quem chama, compilado com uma versão menor de um serviço, chama um exportador em qualquer versão menor da mesma maior. Dentro de uma versão maior, cada mudança continua funcionando nos dois sentidos:

- O exportador ignora um campo que não conhece, então um campo que quem chama mais novo adiciona chega a um exportador mais antigo como se não tivesse sido enviado.
- Um campo que falta recebe o seu valor padrão, ou `none` quando é opcional, então um exportador mais novo lê a chamada de quem chama mais antigo com o campo adicionado no seu valor padrão. Um campo sem nenhum dos dois tem que estar presente, ou a chamada recebe `bad_argument`.
- Então um campo adicionado em uma versão menor tem um valor padrão ou é opcional.
- Uma função adicionada em uma versão menor recebe um índice próprio. Um exportador mais antigo responde a uma chamada a ela com `not_found`.

Qualquer outra mudança quebra quem chama e exige uma nova versão maior: remover, renomear ou mudar o tipo de um campo, adicionar um campo sem valor padrão, tornar obrigatório um campo opcional, mudar o índice de uma função ou o tipo da sua resposta, e remover uma função. Um plugin exporta cada nome de serviço em uma única versão, então, assim que exporta a nova maior, quem chama compilado com a anterior recebe `not_found` de `lookup`.

### Respostas e erros {#answers-and-errors}

Os argumentos viajam como um composto NBT com uma chave por campo, pelo nome do campo, e a resposta como uma tag NBT, cada um na forma em que a ABI passa NBT: o tipo da tag e depois o seu valor, sem nome. Cada valor viaja como a tag que corresponde ao seu tipo, como um int para um `i32`, um byte para um `bool`, uma lista para uma `List` e um composto para uma struct `@nbt`, e é lido dessa tag ou, quando nada se perde, de uma mais estreita: um `i16`, `i32` ou `i64` de um inteiro mais estreito, como um byte, e um `f64` de um float. Qualquer outra tag é outro tipo. Uma função que não responde nada não envia bytes. Um plugin em outra linguagem chama um serviço tipado, ou o atende, com os mesmos bytes por meio de `service_call` e das suas próprias chamadas `service`.

Uma chamada tipada falha com os status com que `service_call` falha, [abaixo](#calls), e com estes:

| Status | Quando |
| --- | --- |
| `not_found` | De `lookup`: o plugin não está carregado, ou não exporta nenhum serviço com esse nome na versão maior da declaração. De `call`: o exportador não tem nenhuma função nesse índice, como uma que uma versão menor posterior adicionou. |
| `bad_argument` | O exportador não conseguiu ler os argumentos segundo a sua declaração: eles não são um único composto sem nada depois, falta um campo sem valor padrão, ou um campo tem outro tipo. A função não foi executada. |
| `bad_layout` | A resposta não é uma única tag do tipo que a declaração de quem chama indica, ou não está vazia quando ela não indica nenhum. A função foi executada, então o que ela fez permanece, a menos que a chamada de quem chama falhe. |
| O status da função | A função falhou com `AbiError`, cujo status quem chama recebe sem mudança. Nada do que ela fez permanece. |

## Exportar {#exporting}

Tanto com `@export_fn` quanto com `@export_service`, chame um handler que declare `RegionCtx`, `GlobalCtx` ou `NetCtx` apenas desse mesmo escopo. O autor do serviço deve informar qual escopo os chamadores precisam usar. O SDK não recusa a incompatibilidade antes de executar o handler, mas o host ainda verifica cada operação no escopo real de quem chama.

`@export_service(name:, version:)` também vai em uma função com bytes de entrada e de saída, `fn(ctx, caller: String, input: List<u8>) -> List<u8>`, que também pode falhar com `AbiError`. Ele exporta o serviço quando o plugin carrega e executa a função em cada chamada, no escopo de quem chama, com o ID do plugin que chama em `caller` e os argumentos em `input`; o que ela retorna é o resultado de quem chama. O padrão de `version` é `1.0.0`. Um serviço que não precisa saber quem chama pode omitir `caller`: `fn(ctx, input: List<u8>) -> List<u8>`.

Qualquer plugin carregado pode procurar um serviço e chamá-lo. O host define `caller`, então um plugin não pode chamar como se fosse outro, e um serviço que age por quem chama, ou que confia no que recebe, verifica `caller` primeiro e recusa plugins que não conhece.

Se um serviço precisa de entradas que não são gravadas, use `@export_service("live:bank", version: "1.2.0")` ou passe `live:bank` a `service_export`. Só a exportação leva `live:`. Use `bank` em `@service_fn` e `service_lookup`. Exportar `bank` e `live:bank` no mesmo plugin retorna `conflict`. Buscar `live:bank` retorna `bad_argument`. O servidor nega essas exportações quando `record-inputs` está ativado ou durante a reprodução.

Um plugin pode exportar até 256 serviços. O nome público ocupa de 1 a 128 bytes, sem contar `live:`. Use letras minúsculas `a-z`, `0-9`, `_` e `-` em segmentos não vazios separados por pontos. A versão exportada admite até 128 bytes e o requisito de versão na busca admite até 256 bytes.

Este banco guarda um total de moedas e exporta um serviço de depósito, só para a loja, que soma ao total e responde com o novo total como texto:

```calx
import calcite.{AbiError, GlobalCtx, STATUS_BAD_ARGUMENT, STATUS_DENIED}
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
pub fn deposit(ctx: GlobalCtx, caller: String, input: List<u8>) -> List<u8> ! AbiError {
    if caller != "shop" { fail AbiError { code: STATUS_DENIED } }
    if input.len() != 1 { fail AbiError { code: STATUS_BAD_ARGUMENT } }
    var v = try Vault.of(ctx)
    v.coins += i32(input[0])
    try v.put(ctx)
    return "{v.coins}".to_bytes()
}
```

Uma chamada a um serviço exportado chega como uma chamada `service`: seu alvo é o handle do serviço, e sua entrada é o índice da função, em 4 bytes, little-endian, depois o ID de quem chama, como seu tamanho em 1 byte e essa quantidade de bytes, e então os argumentos. `service_input`, de `calcite.kit`, a divide em `function`, `caller` e `args`. `@export_service` em uma função dá ao seu serviço essa única função, no índice 0, e responde a uma chamada a qualquer outro índice com `not_found`. Um plugin que trata as chamadas `service` por conta própria pode dar várias a um serviço, como faz `@export_service` em uma struct.

## Chamar um serviço {#calling}

Procure o serviço ao carregar o plugin. Para acompanhar as alterações, use `@on("service_change")` com `GlobalCtx`, `events` e `messaging`. Confira `plugin` e `name`. A notificação descreve um registro e não fornece um identificador de serviço. Chame `service_lookup` com o requisito de versão para encontrar o serviço atual.

Use `ServiceChange.read(e)` de `calcite.services` para obter o provedor, o nome, a versão e o motivo. Confira `matches` antes de chamar `lookup`. Na recarga, `lookup` consulta o novo registro mesmo ao receber o aviso de remoção do antigo. Se o provedor não oferecer mais esse nome ou a versão não atender ao requisito, a chamada retorna `not_found`. Trate esse caso para que o servidor não o conte como uma falha.

```calx
import calcite.{AbiError, GlobalCtx, Service, STATUS_NOT_FOUND}
import calcite.services.{ServiceChange}

fn bank_service(ctx: GlobalCtx, change: ServiceChange) -> Service? ! AbiError {
    if not change.matches("bank", "bank.deposit") { return none }
    return match change.lookup(ctx, "^1.1") {
        ok(bank) => some(bank),
        err(problem) => {
            if problem.code != STATUS_NOT_FOUND { fail problem }
            none
        },
    }
}
```

`service_lookup` encontra o serviço e `service_call` chama uma das funções dele, como uma chamada tipada faz por baixo. Esta loja deposita 5 moedas no banco acima quando um jogador executa `/sell`:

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

Um serviço roda dentro da chamada de quem o chama, no escopo de quem chama, e o que ele faz passa a fazer parte dessa chamada. Quando a chamada mais externa tem sucesso, o que cada serviço alcançado por ela fez permanece junto. Quando essa chamada falha ou tem uma falha grave, tudo é desfeito, incluindo as gravações de dados, mensagens, tarefas e mudanças em jogadores dos serviços. Dentro de uma mesma chamada externa, um serviço lê o que uma chamada anterior a ele gravou. As mensagens que a chamada e os serviços dela enviam saem na ordem em que foram enviadas: quem envia uma mensagem e depois chama um serviço que envia outra entrega a sua primeiro.

Desfazer uma chamada alcança o que ela pediu ao host, não o plugin do serviço em si: a memória dele, as linhas que registrou, o que tirou do próprio fluxo aleatório e as métricas ficam. Um serviço que guarda estado em memória o deriva dos dados salvos em vez de contar chamadas, assim uma chamada desfeita o deixa certo.

Liste os nomes exportados em `service_undo = ["bank"]` no `plugin.toml` para receber `CALL_KIND_SERVICE_UNDO` uma vez por chamada desfeita. Ao terminar a chamada mais externa, o host envia a notificação no mesmo escopo com o handle e a entrada originais. A notificação não pode chamar outros serviços.

Um serviço que falha ou tem uma falha grave desfaz o próprio trabalho e o que ele chamou, e quem o chamou recebe o status e continua. Uma falha grave conta para o serviço que a teve, nunca para quem o chamou, e falhas suficientes desativam o plugin do serviço como desativariam qualquer plugin. Um serviço WebAssembly que gera um trap recebe uma [instância nova](capabilities-and-budgets.md#faults) para a próxima chamada, ou o plugin dele é iniciado de novo se pedir `hold_tick`. Depois que o plugin dele é desativado, as chamadas recebem `stale_handle`.

Uma mudança que um serviço faz em um jogador, como um prefixo, é do plugin do serviço, não de quem o chamou: esse plugin pode desfazê-la, e ela some quando esse plugin é desativado.

Um plugin não pode chamar os próprios serviços, nem um plugin que já está rodando na cadeia de chamadas, incluindo quem chamou quem o chama. Uma cadeia de chamadas tem no máximo 4 de profundidade.

Uma [recarga ao vivo](reloading.md#services) do plugin do serviço mantém o handle quando a nova versão dele exporta o serviço de novo numa versão que atende a cada requisito com que quem chama o buscou, então quem chama continua chamando a nova versão. Se não, o handle fica obsoleto.

Se o plugin mantém um recurso durante toda a vida do processo, defina `reloadable = false` no nível superior de `plugin.toml`. O valor padrão é `true`. Se qualquer uma das versões definir `false`, é preciso reiniciar para substituir o plugin. O [provedor de identidade local](providers.md#authentication) ativo sempre exige reinicialização.

Em `plugin.toml`, liste os nomes exportados em `query_services = ["lookup"]` para permitir chamadas de `sense` e `act` de `mob_ai`. Consultas podem ler e responder; alterações no host, sorteios aleatórios, chamadas aninhadas e ordens de mob retornam `wrong_phase`. WASM usa uma instância descartável com os registros da carga, não a memória ativa. Código nativo confiável não deve alterar estado persistente fora da ABI. A reprodução devolve o status e os bytes registrados, inclusive recusas por orçamento ou atrasos, sem executar o serviço.

Um serviço exportado listado em `act_services = ["write"]` também pode ser chamado por `act` de `mob_ai`, mas não por `sense`. Ele pode usar a API de consulta, gravar ou remover registros do próprio plugin e enfileirar ordens para a criatura em ação. Não pode alterar o mundo diretamente, chamar outros serviços, sortear números aleatórios nem executar E/S externa. Os registros e as ordens só são confirmados quando `act` termina com sucesso. Uma falha ou o esgotamento do orçamento os desfaz. A reprodução devolve o estado e os bytes gravados e prepara os efeitos gravados sem executar o serviço. As variáveis globais e a memória do convidado não fazem parte da transação.

## Tempo {#time}

Cada chamada a um serviço recebe o orçamento por tick do próprio serviço, o `tick_ms` inteiro, separado do tempo que o plugin do serviço gasta nas próprias chamadas no tick. Um serviço que passa dele tem uma falha grave, como qualquer chamada que passa do orçamento.

Uma chamada também roda no tempo de quem chama. O teto dela é o menor entre o orçamento do próprio serviço e o que sobra para quem chama menos 1 ms, em tempo e em combustível: esse 1 ms é a reserva de quem chama, para continuar quando a chamada volta. O combustível de quem chama em WebAssembly é o que sobra para a própria chamada dele. Quando não sobra nada além da reserva, a chamada não começa.

O serviço para no teto: um nativo quando o combustível acaba, um WebAssembly quando o combustível ou o tempo acaba, e então recebe uma instância nova para a próxima chamada. Uma chamada que para no teto ou termina depois dele é desfeita, e quem chama recebe `budget_exceeded` como status. Quando o teto era o orçamento do próprio serviço, porque sobrava mais para quem chama, um serviço que para nele ou termina mais de 2 ms depois dele recebe `service_failed`, como um serviço que esgota o próprio orçamento: quem chama consegue distinguir o orçamento do serviço acabando do seu próprio. Quem chama em WebAssembly não gera um trap, e quando uma chamada esgota o orçamento de roteamento, toda chamada de serviço seguinte dentro da mesma chamada mais externa devolve `budget_exceeded` sem começar, em qualquer profundidade.

Quem chama paga pelo tempo da chamada até o teto e nunca mais que isso, então depois de uma chamada parada ou atrasada ainda tem a reserva. Quem chama e depois continua além do próprio orçamento tem uma falha grave como sempre. Ninguém tem culpa por uma chamada que para no teto ou termina até 2 ms depois dele (18 ms para um serviço WebAssembly no Windows). Um serviço que termina mais tarde que isso tem culpa, não quem o chama, mesmo dentro do próprio orçamento: um serviço nativo que dorme, por exemplo, não para por combustível. Uma chamada em que o serviço tem uma falha grave é tempo do serviço, relatório incluído, e não é cobrada de quem chama. Isso vale tanto para o tempo decorrido quanto para o tempo de CPU.

Um serviço paga do mesmo jeito pelos serviços que chama: o tempo deles é dele, então cada nível de uma cadeia recebe menos e fica com o próprio 1 ms. Ainda assim, o tick espera um serviço até ele parar, o que pode ser depois do teto. O combustível conta voltas de laço e chamadas, não tempo, então um serviço nativo para mais tarde quanto mais devagar o código dele roda para o combustível, e um que espera, como um que dorme, só para quando retorna. Um serviço WebAssembly também para por tempo, no máximo cerca de 1 ms depois do teto, ou cerca de 16 ms no Windows, onde o temporizador do sistema anda em passos de 15,6 ms.

Uma gravação guarda o que o relógio decidiu de cada chamada, e uma reprodução decide cada chamada do mesmo jeito, qualquer que seja o próprio ritmo. Um serviço reproduzido roda com o combustível gravado, não com o próprio relógio, e quem chama não é cobrado por mais do tempo dele do que a gravação cobrou.

## Métodos RPC de gerenciamento {#management-rpc-methods}

Um plugin também pode adicionar métodos à API JSON-RPC do servidor de gerenciamento, que os clientes dele chamam com o segredo de gerenciamento. Cada um se chama `plugin:<id>/<name>`, com o ID do plugin, então não pode tomar o nome de outro plugin nem o do vanilla. Registrar um exige o recurso e a capacidade `management_rpc`. Com `require-trusted-plugins=true`, a capacidade não é concedida mediante solicitação: quem a concede é o operador, ao confiar no plugin em `trusted-plugins`, ou em `plugins/capabilities.toml`:

```toml
[plugins.clock]
grant = ["management_rpc"]
```

`@rpc_method(name, description:)` vai em `fn(ctx: GlobalCtx, params: String) -> String`, que também pode falhar com `String` ou `AbiError`. Ele registra o método quando o plugin carrega, então um plugin que não recebeu a capacidade não carrega. Cada chamada executa a função na thread do servidor, no escopo global, com o orçamento do plugin para clientes, como o comando de um jogador: a chamada tem o orçamento por tick só para ela, à parte das chamadas do próprio plugin, e quando as chamadas para clientes gastaram a parte delas de um tick, as seguintes naquele tick são puladas. `params` é o `params` da requisição como texto JSON, vazio quando ela não tem, e o que a função retorna é o resultado, como texto JSON, vazio para `null`. Uma falha com `String` responde com o erro -32603 e o texto como o `data` dele, cortado em no máximo 1 KiB na borda de um caractere. Uma falha com `AbiError` responde com o mesmo erro sem `data`. Nenhuma das duas conta como falha grave.

Este relógio responde a `plugin:clock/tick` com o tick do servidor:

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{plugin, rpc_method}

@plugin(id: "clock", name: "Clock", version: "1.0.0")
pub struct Clock {
    tick: Tick
}

@rpc_method("tick", description: "The server's tick")
pub fn tick(ctx: GlobalCtx, params: String) -> String ! String {
    if not params.is_empty() and params != "[]" { fail String("tick takes no params") }
    return match ctx.server_tick() {
        ok(t) => "{t}",
        err(e) => fail "server_tick failed: {e.name()}",
    }
}
```

Um cliente envia `{"jsonrpc":"2.0","id":1,"method":"plugin:clock/tick"}` e recebe `{"jsonrpc":"2.0","id":1,"result":1234}`.

Um panic, uma parada por orçamento, uma chamada pulada ou um resultado que não é JSON respondem com -32603 sem `data`, com os detalhes no log. Um panic ou uma parada por orçamento também escrevem um relatório de falha e contam como falha grave, como em qualquer chamada, então um método deve falhar com uma `String` diante de `params` errados em vez de fazer panic: um cliente que continua enviando uma requisição que causa panic consegue fazer o plugin ser desativado. Os métodos de plugins só respondem depois que o servidor iniciou, como os do vanilla. Um método some quando o plugin dele é desativado ou descarregado, e uma chamada a ele passa a responder com -32601, método não encontrado. Uma recarga ao vivo remove os métodos da versão antiga e a nova versão registra os seus; se a recarga falhar, a versão antiga fica com eles.

`calcite:plugins` lista os métodos de cada plugin com as descrições deles. `rpc.discover` não os lista, então o documento continua igual ao do vanilla. As chamadas aos métodos de um plugin têm uma linha própria, `rpc`, nos tempos dele. Uma gravação guarda as requisições com o resto da entrada do servidor, então uma reprodução executa cada método de novo.

## Chamadas {#calls}

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `service_export(name, version)` | Exporta um serviço e retorna seu handle. Instância global, enquanto o plugin carrega. | `bad_argument` para um nome ou versão inválidos, `conflict` quando o plugin já exporta esse nome. `denied` ao exportar um serviço ao vivo durante a gravação ou reprodução. `budget_exceeded` ao atingir o limite de serviços ou handles. |
| `plugin_services(plugin)` | Lista os serviços de um plugin ativo na ordem de exportação. A leitura não obtém um handle nem registra requisitos de versão. Durante a recarga, os serviços antigos aparecem até a nova versão assumir. Um par `name version` por linha, sem metadados de compilação. Vazio se o plugin não exportar serviços. `ServiceList` de `calcite.plugins` o lê. Região, instância global e thread de rede. | `bad_argument` para ID inválido, `not_found` se o plugin não estiver ativo. |
| `service_lookup(plugin, name, version)` | Encontra um serviço de outro plugin cuja versão atende a um requisito, como `^1.2`, e retorna seu handle. Região, instância global e thread de rede. | `not_found` quando o plugin não está carregado ou não exporta esse serviço, `bad_argument` para um ID, nome ou requisito malformado. |
| `service_call(service, function, input)` | Chama uma função de um serviço, pelo índice, no escopo de quem chama, e retorna seu resultado. O serviço define o que `input` e o resultado contêm. Região, instância global e thread de rede. | Os status abaixo. |
| `rpc_register(name, description)` | Registra um método RPC de gerenciamento, `plugin:<id>/<name>`, e retorna seu handle. Instância global, enquanto o plugin carrega. | `bad_argument` para um nome que não tenha de 1 a 64 caracteres de `a-z`, `0-9`, `_`, `-`, `.` e `/`, ou que comece ou termine com `/`, ou para uma descrição com mais de 256 bytes; `conflict` quando o plugin já registrou esse nome; `missing_capability` sem `management_rpc`. |

Com o que `service_call` falha:

| Status | Quando |
| --- | --- |
| `stale_handle` | O plugin do serviço foi desativado ou descarregado depois da busca, ou uma recarga ao vivo colocou uma versão dele que não exporta o serviço numa versão que todas as buscas dele aceitem. |
| `denied` | O serviço é do próprio chamador, o plugin dele já está rodando nesta cadeia de chamadas ou roda em um runtime diferente de nativo ou WebAssembly, a cadeia tem 4 chamadas de profundidade, ou uma chamada de `"mob_ai"` não pode acessar esse serviço. |
| `service_failed` | O serviço entrou em pânico, gerou um trap ou respondeu com mais de 1 MiB, ou o próprio orçamento acabou: sobrava mais para quem chama, e o serviço parou no orçamento dele ou terminou mais de 2 ms depois dele (18 ms para um serviço WebAssembly no Windows). Nada do que ele fez permanece. Cada um desses casos conta uma falha grave para o serviço, exceto uma resposta acima de 1 MiB, que não conta nenhuma. |
| `budget_exceeded` | Quem chama não tinha nada além da reserva de 1 ms de tempo ou de combustível quando a chamada começou, uma chamada anterior dentro da mesma chamada mais externa esgotou o orçamento de roteamento, o serviço parou no teto que o tempo ou o combustível de quem chama definiu ou terminou depois dele, um serviço no próprio orçamento terminou até 2 ms depois dele, ou o que o serviço mudou levaria as mudanças na fila de quem chama além do limite. Nada do que o serviço fez permanece. O serviço só tem culpa quando terminou mais de 2 ms depois do teto (18 ms para um serviço WebAssembly no Windows). |
| `bad_argument` | `input` passa de 1 MiB. |
| O status do próprio serviço | O serviço falhou com um status negativo, que quem chama recebe sem mudança. Nada do que ele fez permanece. |

Referência (em inglês): [service](../../../../../docs/plugins/api/service.md), [rpc](../../../../../docs/plugins/api/rpc.md).
