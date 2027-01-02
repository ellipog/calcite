---
title: E/S assíncrona
description: Requisições HTTP, arquivos, SQLite e sockets fora do tick, com os resultados gravados para o replay.
---

# E/S assíncrona

No início de cada tick do jogo, o servidor coleta as operações concluídas e chama `@io` na ordem dos identificadores, antes de `tick_start`. Ative `record-inputs` para reproduzir os resultados no replay.

Solicite a permissão `files` (`CAP_FILES`) exigida pela ABI com `capabilities = ["files"]` em `plugin.toml`. Escreva `hello` em `plugins/notes/files/note.txt`. Os caminhos são relativos a `plugins/<id>/files/`. A leitura não envia dados, por isso o exemplo passa `[]`.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN}
import calcite.attrs.{every, io, plugin}
import calcite.kit
import calcite.kit.{FileOp, IoResult}

@plugin(id: "notes", name: "Notes", version: "0.1.0")
pub struct Notes {
    refresh: Refresh
    loaded: Loaded
}

@every(ticks: 1200)
pub fn refresh(ctx: GlobalCtx) ! AbiError {
    _ = try kit.file(ctx, FileOp.Read, String("note.txt"), [], Loaded.callback())
}

@io
pub fn loaded(ctx: GlobalCtx, r: IoResult) ! AbiError {
    if r.ok {
        try kit.log(ctx, LOG_LEVEL_INFO, "Read {r.data.len()} bytes")
    } else {
        try kit.log(ctx, LOG_LEVEL_WARN, String("Read failed"))
    }
}
```

## Solicitação e resultado {#submission-and-completion}

`refresh` solicita uma leitura a cada 1.200 ticks. Se faltar a permissão ou o caminho for inválido (por exemplo, `../note.txt`), `try` propaga um `AbiError` imediatamente. Se o host recusar a solicitação, não haverá callback.

Quando o host aceita a solicitação, você recebe um `AsyncOp`, não os bytes. `@io` gera `Loaded.callback()` a partir de `loaded`. Inclua os dois componentes em `Notes`. Aqui, as duas funções usam `GlobalCtx`. Para uma solicitação regional, use `RegionCtx` no callback. Solicitações regionais ficam na fila até a barreira de sincronização.

Uma thread separada da thread do tick lê o arquivo. Ao concluir a leitura, verifique `r.ok` antes de usar `r.data`. Se o arquivo não existir ou tiver mais de 16 MiB, `r.ok == false` e `r.error` indica o motivo. A leitura de um arquivo vazio pode dar certo.

O callback regional acompanha a sessão do jogador que iniciou a solicitação. Se o jogador se desconectar, o callback ainda recebe o resultado, mas perde o acesso local aos jogadores da região.

Para cancelar, guarde o identificador e chame `try kit.cancel_io(ctx, op)` no mesmo plugin. Quando o cancelamento entra em vigor, o host descarta os resultados que chegam depois. Isso não desfaz o trabalho já realizado. O identificador da leitura concluída expira na próxima coleta de resultados.

## As chamadas {#the-calls}

Cada chamada que inicia um trabalho recebe um número de callback, como `Loaded.callback()`, e retorna um `AsyncOp` na hora. O resultado volta como uma chamada a esse handler `@io` no início de um tick posterior, como um compound NBT: `ok` e, depois, `status`, `headers` e `body` para HTTP, `data` para arquivos e mensagens de socket, `rows` para SQL, ou `error` quando `ok` é false. `IoResult` o lê, com o corpo em `data`. Resultados que chegam em um tick sem tempo para o plugin esperam o tick seguinte e vão antes dos mais novos. Dos sockets, até 1.024 mensagens e 8 MiB podem esperar no servidor. Além disso, elas são descartadas, e o log avisa. A tabela nomeia a função de `kit` que envolve cada chamada.

Só a instância global pode iniciar `async_udp_listen` e `async_tcp_listen`. As demais chamadas funcionam na região e na instância global. Iniciar uma delas falha com `missing_capability` sem a capacidade dela, e com `denied` enquanto o plugin tiver 256 operações em andamento. Com `require-trusted-plugins=true`, `files` e `sqlite` ainda são concedidas mediante solicitação, mas `net_http`, `sockets`, `udp_listen` e `tcp_listen` precisam da concessão do operador em `plugins/capabilities.toml`.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `async_http(request, callback)` | Envia uma requisição HTTP ou HTTPS: um compound NBT com `method` (`GET` quando omitido), `url`, `headers`, cada um um compound com `name` e `value`, e `body`. `kit.http` a monta a partir de um `Request`. `redirects`, 10 quando omitido, é o máximo que ela segue, e com 0 a resposta é o próprio redirecionamento. A requisição tem 30 segundos, ou `timeout_ms` se for menos, e um corpo de resposta com mais de 16 MiB falha. Exige `net_http`. | `bad_argument` para uma URL que não é `http://` nem `https://` ou que tem um espaço, um `CONNECT`, um corpo em um `GET` ou `HEAD`, ou um cabeçalho `Host`, `Content-Length`, `Transfer-Encoding` ou `Connection`, que o host define. |
| `async_file(op, path, data, callback)` | Lê, grava, acrescenta a, apaga ou lista (`FileOp`) um caminho em `plugins/<id>/files/`. Uma gravação substitui o arquivo inteiro. Uma gravação ou um acréscimo cria as pastas necessárias. Uma listagem dá os nomes, em ordem, um por linha. `entries` também dá uma linha para cada um, com o tamanho em bytes, ou -1 para uma pasta, e a última alteração, em milissegundos desde 1970, antes do nome: `1532 1766390400000 house.nbt`. Links ficam de fora. `kit.file` a envolve. Exige `files`. | `bad_argument` para uma op desconhecida ou dados com mais de 16 MiB. `denied` para um caminho vazio, absoluto ou com mais de 512 bytes, ou que tem uma parte vazia, uma parte que termina em `.` ou em um espaço, uma parte `.` ou `..`, um nome de dispositivo do Windows como `NUL`, um caractere NUL, uma `\` ou um `:`. Um caminho que passa por um link simbólico falha no resultado. Também falha um que tem um nome formado por `.calcite-write-` e 32 dígitos hexadecimais minúsculos: o servidor grava primeiro em um arquivo assim, e uma listagem o deixa de fora. |
| `async_sql(sql, params, callback)` | Executa uma instrução com parâmetros `?` no banco de dados do próprio plugin, `plugins/<id>/plugin.sqlite`. `params` é uma lista NBT de compounds que contêm um de `int`, `real`, `text` ou `blob`, ou nada para null. Bytes vazios ou uma tag end NBT significam nenhum parâmetro. `rows` contém os mesmos compounds, e `last_insert_id` o ID da última linha inserida. `kit.sql` recebe `SqlValue`s. Exige `sqlite`. | `bad_argument` para uma instrução vazia, uma com mais de 1 MiB, `params` com mais de 16 MiB, ou mais de 1.024 parâmetros. `bad_layout` quando `params` não é vazio, uma lista NBT nem uma tag end. |
| `async_hash(request, callback)` | Calcula o hash de uma senha com Argon2, BCrypt ou PBKDF2: um compound NBT de `algorithm` (`argon2id`, `bcrypt`, `pbkdf2_sha256` e outros), `password`, `salt`, `rounds` e `length`, e para Argon2 `memory` em KiB, `lanes`, `secret` e `data`. Os bytes vêm em `data`. `rounds` são as passadas do Argon2, as iterações do PBKDF2 e, no BCrypt, 2 elevado ao custo. BCrypt dá 24 bytes, dos quais um hash salvo guarda 23. No máximo 4 rodam ao mesmo tempo, com 256 MiB ao todo, e os outros esperam. Esperar um com `async_wait` segura o servidor até ele terminar. Não precisa de nenhuma capacidade. | `bad_argument` para um pedido que não pode ser lido, um sal com menos de 8 bytes no Argon2 ou diferente de 16 no BCrypt, mais de 256 MiB, 16 lanes ou 8 GiB em todas as passadas, um custo de BCrypt acima de 18 ou mais de 10 milhões de iterações. |
| `async_socket(kind, address, callback)` | Abre uma conexão TCP, UDP, TLS ou WebSocket (`kit.Socket`) com `host:port`, ou com uma URL `ws://` ou `wss://`. Cada mensagem que ela recebe conclui a operação de novo: dados TCP em partes de até 16 MiB, cada datagrama UDP vindo do endereço para o qual foi aberta, e cada mensagem WebSocket inteira. Uma mensagem WebSocket com mais de 16 MiB encerra o socket com uma falha. Um socket TCP também conclui uma vez quando conecta, sem dados, mas com `address`, o endereço IP ao qual se conectou. Um socket TLS é um TCP cifrado, e o certificado do servidor, seu nome e suas datas são sempre verificados. Seu primeiro resultado tem `version`, `cipher` e `certificates`, os do servidor em DER. Para confiar em certificados próprios no lugar dos do sistema, coloque-os em PEM depois de uma quebra de linha no endereço. Quando ele fecha ou falha, seu último resultado tem `ok` false. `kit.socket` a envolve. Exige `sockets`. | `bad_argument` para um endereço que não pode ser interpretado, ou um host UDP que não é um endereço IP nem `localhost`. |
| `async_udp_listen(address, callback)` | Escuta datagramas UDP, a partir de um callback global em um servidor ao vivo. Exige `udp_listen`. O primeiro sucesso confirma a abertura. Leia os lotes com `kit.udp_messages` e responda com `kit.udp_reply`. Para saber de que endereço vem cada datagrama, ponha `from` após uma quebra de linha em `address` e leia os lotes com `kit.udp_messages_from`. Quem envia pode falsificar esse endereço. A rota expira após cerca de 1200 coletas sem datagramas. Autentique os jogadores separadamente. Cada receptor mantém até 1024 pares recentes. Cada datagrama comporta até 4096 bytes. Cada coleta aceita até 256 mensagens e 262144 bytes, incluindo 10 bytes por mensagem. O excedente é descartado sem aviso. | `denied` ao gravar ou reproduzir, ou acima de 4 receptores para um plugin. `bad_argument` se não usar um IP local ou `localhost` e porta de 1024 a 65535. |
| `async_tcp_listen(address, callback)` | Escuta conexões TCP, a partir de um callback global em um servidor ao vivo. Exige `tcp_listen` e um endereço que o operador [permita](capabilities-and-budgets.md#which-ports-a-plugin-may-open). `address` é `host:porta`, com `*` para todos os endereços da máquina e a porta 0 para uma que o sistema escolhe. O primeiro resultado diz que a porta está aberta, com seu `address` e sua `port`. Cada conexão que chega completa a escuta de novo com `connection`, um `AsyncOp` próprio com o mesmo callback, e o `address` e a `port` de onde vem. O que ela envia e o seu fim são resultados dessa operação, como os de um socket TCP. Um plugin pode ter 128 abertas, e as demais esperam. Cancelar a escuta fecha a porta, e as conexões dela continuam abertas. Uma [recarga](reloading.md) passa a porta para a nova versão sem fechá-la. | `denied` para um endereço que o operador não permite, e durante a gravação ou reprodução. `bad_argument` se o endereço não for um endereço IP, `localhost` ou `*` com uma porta. Uma porta ocupada falha no resultado, e uma quinta também. |
| `async_send(op, data)` | Envia bytes em um socket aberto. `kit.send_bytes` a envolve. | `bad_handle` para uma operação que não é um socket aberto. `stale_handle` quando ela não existe mais. `not_found` para a operação de outro plugin. `bad_argument` em um receptor UDP para dados que não são uma resposta que `kit.udp_reply` poderia ter escrito. `denied` enquanto 2 MiB ainda esperam envio em uma conexão que chegou a uma escuta TCP: envie o resto em um tick posterior. |
| `async_start_tls(op, server, own_check)` | Continua com TLS sobre uma conexão TCP que o plugin tem aberta, para um protocolo que começa sem criptografia e depois muda, como o do MySQL ou `STARTTLS` no e-mail. Chame-a quando a resposta do servidor à mudança já tiver sido lida. O socket mantém o seu handle, e o próximo resultado diz que ele está aberto de novo, com `version`, `cipher`, `certificates` e `checked`, ou por que não, e então ele está fechado. Ele nunca volta a ficar sem criptografia. `server` é o nome para o qual o certificado precisa ser, seguido, após uma quebra de linha, dos certificados em que confiar no lugar dos do sistema. `own_check` diz que o plugin dispensa a verificação do Calcite, porque ele mesmo verifica o certificado ou aceita qualquer um. Isso só vale para um servidor na mesma máquina ou em um endereço privado, de acordo com onde o socket está realmente conectado. Então `checked` é 0 e `address` diz onde ele está. Precisa de `sockets`. | `pending` antes de o socket estar aberto, e enquanto ele já está a caminho: `async_send` também retorna isso então, e não envia nada. `conflict` enquanto o plugin não tiver recebido algo que o servidor enviou. `bad_handle` para tudo que não seja uma conexão TCP aberta pelo plugin. `bad_argument` para um host que não pode ser um, ou certificados que não podem ser lidos. Se o servidor disser mais alguma coisa antes do handshake, a conexão falha, pois isso chegou sem criptografia. |
| `async_result(op)` | O resultado que o log de entradas gravou. `@io` o lê por você. O de uma operação única dura até a próxima coleta, e o de um socket até a próxima mensagem dele. `kit.result` a envolve. | `pending` antes de ela ser concluída. `stale_handle` quando ela não existe mais. `not_found` para a operação de outro plugin. |
| `async_cancel(op)` | Cancela uma operação ou fecha um socket. Um resultado que chega depois é descartado. `kit.cancel_io` a envolve. | `stale_handle` quando ela não existe mais. `not_found` para a operação de outro plugin. |
| `async_wait(timeout_ms)` | Segura o servidor até que uma das operações do plugin tenha um resultado ou um de seus sockets uma mensagem, ou até o tempo acabar, e diz qual. Depois, `async_result` o lê, até o plugin esperar de novo ou até a próxima coleta. `@io` não é chamado por ele. Um resultado de outro plugin fica para a coleta. Só a instância global de um plugin WebAssembly, chamadas que alcançam o servidor inteiro e handlers de `"player_login"` podem esperar. Precisa de [`hold_tick`](capabilities-and-budgets.md#plugins-that-may-be-slow), que limita quanto. | `unsupported` em um plugin nativo. O tempo acabar não é uma falha: `end` diz isso. |
| `between_ask()` | Pede uma chamada a `@on_between` assim que houver tempo [entre dois ticks](#between-two-ticks). Pedir de novo antes que ela chegue não muda nada. | `unsupported` sem `between_ticks = true` no `plugin.toml`. |
| `between_left()` | Quantos microssegundos a vez entre dois ticks ainda pode durar. Em um tick, por quanto tempo o plugin ainda pode continuar com [trabalho que pode esperar](#work-that-can-wait). | |

Todos os plugins compartilham a thread que executa as instruções, então cada uma pode usar 500 ms de tempo de CPU e levar 5 segundos no total. A que passa de qualquer um dos limites falha com `interrupted`. Dentro de uma transação, envie `ROLLBACK` em seguida. Se o SQLite já a tiver revertido, ele falha sem causar problema.

O banco de dados de um plugin fica restrito ao seu arquivo, então `ATTACH`, `VACUUM` e pragmas falham. Só `PRAGMA journal_mode = WAL`, enviado sozinho e sem parâmetros, é aceito. Ele dá ao banco de dados um log de escrita antecipada (WAL), que deixa as escritas pequenas muito mais rápidas, e responde com uma linha, `wal`. O arquivo mantém o log daí em diante, então basta pedir uma vez. Pedir de novo não causa problema, e um plugin não pode desativá-lo. Em troca, uma queda de energia pode fazer as últimas escritas se perderem, mas não danifica o banco de dados. A instrução falha dentro de uma transação e enquanto outro programa usa o arquivo, e nesse caso o banco de dados continua como estava. Um servidor mais antigo sempre a recusa.

Com o log, as escritas mais recentes ficam em `plugin.sqlite-wal` até o SQLite passá-las para `plugin.sqlite`. Depois de uma transação grande, o log mantém esse tamanho até o plugin ser descarregado ou o servidor parar. Pare o servidor antes de copiar o banco de dados à mão ou de abri-lo em outro programa. Cópias dos dois arquivos feitas em momentos diferentes não combinam entre si, e outro programa pode remover o log enquanto o servidor ainda escreve nele. Se o servidor cair, o log pode conter as últimas escritas, então copie os dois arquivos.

`async_send`, `async_result` e `async_cancel` dão esses erros na hora, também em uma região, e as três dão `bad_handle` para um handle que não é de uma operação. O que uma região pede acontece na barreira, mas as chamadas do plugin veem isso antes: a própria chamada, e todas as seguintes depois que ela termina bem. Uma operação iniciada neste tick está em `pending`, um socket aberto neste tick aceita envios e uma operação cancelada dá `stale_handle`. Se um socket já tiver fechado quando a barreira chegar, os envios que esperavam por ele são descartados e o servidor registra um aviso no log.

## Entre dois ticks {#between-two-ticks}

Normalmente um resultado espera o início do próximo tick, então dez perguntas que precisam cada uma da resposta da anterior levam dez ticks. Com `between_ticks = true` no `plugin.toml`, um plugin recebe resultados também entre dois ticks, assim que chegam, e o que ele pede nesse momento sai na hora.

Depois das funções `@io`, o servidor chama a função `@on_between` do plugin, `fn name(ctx: GlobalCtx)`, se ele tiver uma. O plugin também pode pedir essa chamada com `between_ask`.

- Uma vez, ou seja, as funções `@io` e `@on_between` juntas, pode durar 10 ms, e `between_left` diz quanto resta. Todos os plugins juntos têm 30 ms entre dois ticks. O que uma vez dura a mais é descontado das próximas.
- O servidor trata os pacotes dos jogadores entre duas vezes, então o mundo pode ter mudado desde a última. Tarefas, datagramas para um receptor UDP e uma conexão a uma porta TCP que não tem outra aberta continuam chegando com o tick.
- Um servidor cujos ticks levam seus 50 ms inteiros não tem tempo entre eles. Os resultados chegam então no início do próximo tick, como sem a chave.

### Trabalho que pode esperar {#work-that-can-wait}

Um plugin com muito a calcular pode fazer isso em passos e olhar `between_left` depois de cada um. Entre dois ticks, é o que resta da vez. Em um tick, é o que resta dos 5 ms que todos os plugins juntos têm para esse trabalho, então ele avança um pouco mesmo em um servidor sem tempo entre os ticks. Com 0, o plugin guarda o resto para depois e pede uma vez com `between_ask`. Antes do primeiro tick, e enquanto o plugin é carregado, recarregado ou encerrado, são até 10 segundos. Em um tick que já dura um segundo, é 0.

## Gravação e replay {#recording-and-replay}

Enquanto houver operações em andamento, o `Link` em modo de gravação salva um lote `PLUGIN_IO` a cada coleta (`ServiceHost.cut`), mesmo que esteja vazio. As entradas seguem a ordem dos identificadores e contêm o identificador da operação, o resultado codificado e um indicador de fim. O replay associa as mesmas operações pelo identificador e devolve cada lote na mesma coleta sem reler o arquivo.

Mantenha as gravações em sigilo. Elas podem conter o arquivo inteiro e mensagens de erro, mesmo que o plugin registre apenas a contagem de bytes no log.

Referência (em inglês): [async](../../../../../docs/plugins/api/async.md).
