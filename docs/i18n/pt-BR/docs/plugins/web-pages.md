---
title: Páginas web
description: Publique páginas web de um programa da máquina do servidor no endereço pelo qual os jogadores entram.
---

# Páginas web

Um plugin pode ter páginas web no endereço pelo qual os jogadores entram, como `http://play.example.org:25565/`, então o dono do servidor não precisa abrir outra porta. O Calcite repassa cada solicitação a um programa da mesma máquina e devolve a resposta dele. Pode ser um programa que o plugin inicia ou um que o dono já roda.

As chamadas de um plugin são curtas demais para responder a solicitações, então as páginas sempre vêm de um programa à parte. Verifique `has_feature(FEATURE_WEB)` antes de contar com elas, já que o dono pode desativá-las.

Este plugin coloca as páginas de um programa sob `/stats/` e diz a um jogador onde elas estão:

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Part, Source, Text}

@plugin(id: "stats", name: "Stats", version: "0.1.0")
pub struct Stats {
    pages: Pages
    stats: StatsLink
}

pub struct Pages {}

impl Part for Pages {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.web_route(String("/stats/"), String("127.0.0.1:8000"))
    }
}

@command("stats")
pub fn stats_link(ctx: RegionCtx, src: Source) -> Text ! Text {
    let p = src.player() else fail Text.plain("Only players can get a link.")
    let url = try ctx.web_url(try ctx.player_connection(p), String("/stats/"))
    return Text.plain("Your stats: {url}")
}
```

O exemplo precisa das capacidades `commands` e `web`. Com `require-trusted-plugins=true`, para ter `web` o plugin precisa estar em `trusted-plugins` ou receber uma concessão, porque qualquer um que alcance o servidor passa a alcançar um programa que antes só esta máquina alcançava.

[O exemplo Web link](../../plugins/samples/README.md#web-link) pega o caminho e o endereço da configuração dele e mostra o link para o jogador clicar.

## Rotas {#routes}

`ctx.web_route(path, address)` envia, a partir de então, as solicitações sob `path` para `address`. Funciona em callbacks globais, inclusive em `part_load`.

- **O caminho** começa e termina com `/`, como `/` ou `/stats/`. Se mais de uma rota servir para uma solicitação, vale o caminho mais longo. O programa recebe o caminho inteiro, com `/stats/` incluído.
- **O endereço** é `127.0.0.1:<port>` ou `[::1]:<port>`. Nada fora desta máquina é aceito, nem um nome como `localhost`.
- **Nada de fora da rota entra.** Uma solicitação recebe um 400 e nunca chega ao programa se uma parte do caminho for `.` ou `..`. Isso vale também com `\` no lugar de `/`, escrita como `%2e`, `%2f`, `%5c` ou `%3b`, e com algo depois de um `;`. O que está codificado duas vezes, como `%252e`, segue como está, porque lido uma vez é só um nome com um `%`. Por isso, não decodifique um caminho mais de uma vez.
- **Outro plugin pode ter um caminho sob o seu.** Se você tem `/` ou `/map/`, outro plugin ainda pode ficar com `/map/admin/`, e as solicitações sob ele vão para o programa dele. Só é recusado exatamente o mesmo caminho, com `conflict`.
- **Definir o mesmo caminho de novo** muda o endereço dele. Um endereço vazio deixa o caminho.
- **Uma rota termina** quando o plugin é desativado ou descarregado. A nova versão após um recarregamento define as suas, então faça isso em `part_load`. As páginas abertas continuam abertas se o caminho e o endereço forem os mesmos.

| Erro | Motivo |
| --- | --- |
| `bad_argument` | O caminho ou o endereço não são válidos |
| `conflict` | Outro plugin tem o caminho |
| `budget_exceeded` | O plugin já tem 32 rotas |

Se nada responder no endereço, o Calcite tenta de novo por 2 segundos. Depois disso, os visitantes recebem um 503 e uma linha dizendo que a página ainda não está no ar. Um navegador que abre uma página recebe, em vez disso, uma página pequena que diz o mesmo e tenta de novo sozinha. Assim, um plugin pode definir a rota antes de o programa ficar pronto, e ninguém percebe um reinício rápido. Só são enviadas de novo as solicitações que não mudam nada: `GET`, `HEAD` e `OPTIONS` sem corpo.

Um programa que aceita uma solicitação e fecha a conexão sem responder está lá, então só aquele visitante espera. O Calcite envia a solicitação até mais 3 vezes em cerca de 1,5 segundo. Depois disso, o visitante recebe um 502, ou o mesmo que acima se o programa não respondeu a ninguém desde a última vez em que esteve fora.

O mesmo vale para quem chega quando já há tantas conexões quantas pode haver. Um `EventSource` de uma página desiste de vez ao receber um 503, então faça a página abrir outro depois de alguns segundos.

Se um programa responder com um status fora do intervalo de 100 a 599, o visitante recebe um 502 no lugar.

Os [pacotes de recursos](resource-packs.md) ficam na mesma porta e vêm primeiro. Eles são pedidos pelo SHA-1, então não atrapalham.

## O que o programa recebe {#what-the-program-gets}

O programa fala HTTP/1.1 comum. Várias solicitações podem chegar na mesma conexão, e corpos, fluxos de eventos e WebSockets funcionam. Nada disso acontece no tick do servidor, e um programa lento não deixa o jogo lento.

O Calcite mantém abertas as conexões com o programa e as compartilha entre os visitantes, então o programa não deve associar nada a uma conexão, como quem fez login. Faça com que ele também as mantenha abertas. Cada conexão nova ocupa por um tempo uma das portas de saída da máquina, de que o jogo também precisa, então o Calcite abre no máximo 100 por segundo depois das primeiras 64. As solicitações além disso esperam a vez. Um programa que fecha a conexão após cada resposta não consegue dar mais do que umas 100 por segundo.

O Calcite retira o que um cliente diz sobre a própria origem e acrescenta seus próprios cabeçalhos:

| Cabeçalho | Contém |
| --- | --- |
| `X-Forwarded-For`, `X-Real-IP` | O endereço de onde o visitante se conectou |
| `X-Forwarded-Host` | O host e a porta na barra de endereços do visitante |
| `X-Forwarded-Proto` | `http`, ou `https` se `plugin-web-url` for um endereço `https://` e o visitante tiver usado o host dele |
| `Forwarded` | O mesmo, como o RFC 7239 escreve |

Todas as solicitações que passam pelo Calcite os trazem, e um visitante não consegue falsificá-los nem omiti-los. Uma solicitação sem eles vem desta máquina, por exemplo do próprio plugin. É assim que um programa pode reservar alguns caminhos para o plugin. Use também um segredo, já que outros programas da máquina também podem enviar solicitações.

Todos os outros cabeçalhos passam como o visitante os enviou. Nunca confie em um que alguns proxies usam para o endereço do visitante, como `True-Client-IP`, `CF-Connecting-IP` ou `X-Client-IP`, porque qualquer um pode escrever nele o que quiser. Verifique qual cabeçalho o seu framework lê.

O Calcite recusa solicitações que poderiam ser lidas de mais de um jeito, como uma com dois tamanhos. Ele não repassa campos `Trailer`, `Expect` nem nenhum `Upgrade` que não seja para WebSocket. Uma solicitação com corpo chega com `Connection: close`, para que nenhuma parte do corpo possa se passar por uma solicitação.

## O endereço {#the-address}

`ctx.web_url(connection, path)` dá o endereço de uma página para um jogador. Ele traz o host que o jogador digitou para entrar, já que se sabe que ele chega ao servidor. Peça de novo para cada jogador e não o guarde. O caminho pode terminar com uma consulta e um fragmento, como `/stats/me?tab=kills#top`. Funciona em callbacks de região, globais e de rede.

Se o dono do servidor tiver configurado `plugin-web-url`, todos os endereços começam com ele.

| Erro | Motivo |
| --- | --- |
| `bad_argument` | O caminho não pode ser um caminho de página: não começa com `/`, começa com `//`, tem uma parte `.` ou `..` no caminho (mesmo escapada), passa de 2048 bytes, ou tem um caractere de controle ou não ASCII ou um caractere proibido como um espaço ou uma barra invertida |
| `not_found` | O caminho não está sob nenhuma das rotas do plugin |
| `denied` | Não dá para saber o endereço: o servidor está atrás do encaminhamento do Velocity, o cliente enviou um host que não é um nome comum nem um endereço IP, ou só esta máquina alcança o endereço em `plugin-web-bind`. O dono precisa configurar `plugin-web-url` |

As páginas na porta do jogo são enviadas por HTTP sem criptografia. Qualquer um no caminho pode lê-las, inclusive os cookies. Coloque o segredo de um jogador depois do `#`, que os navegadores não enviam, e faça com que funcione uma única vez.

## Limites {#limits}

| O quê | Limite |
| --- | --- |
| Conexões ao mesmo tempo | 1.000 no total, e `plugin-web-connections-per-address` de um mesmo endereço público |
| Novas conexões com programas | 100 por segundo para todos os plugins juntos, depois das primeiras 64. Uma solicitação espera no máximo 15 segundos por uma |
| O cabeçalho de uma solicitação | 16 KiB, em até 10 segundos |
| O corpo de uma solicitação | Pelo menos 1 KiB por segundo, medido ao longo de um minuto |
| Solicitações enviadas adiantadas | 64 KiB em uma conexão, enquanto as anteriores são respondidas |
| O começo de uma resposta | 2 minutos |
| Silêncio em um fluxo de eventos ou WebSocket | 1 hora. Envie algo de vez em quando |
| Um visitante que não recebe nada | 1 minuto |
| Visitantes atrasados | 256 ao mesmo tempo com algo esperando há mais de um segundo. Quem está atrasado há mais tempo é cortado primeiro |
| Memória para o que espera envio | 64 MiB para todas as páginas juntas, 16 MiB para um endereço público e 8 MiB para uma conexão |

Se um visitante lê devagar, o programa precisa esperar, e um download grande ainda chega inteiro. No Windows, o Calcite não consegue fazer o programa esperar: um visitante que fica mais de 8 MiB para trás é desconectado. Lá, as páginas na porta do jogo também podem ter de esperar um tick, e com `plugin-web-bind` não.

Para o que o dono do servidor pode configurar, veja [Páginas web de plugins](../guide/configuration.md#plugin-web-pages).

Referência: [páginas web](api/web.md).
