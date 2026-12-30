---
title: E/S assíncrona
description: Faça requisições HTTP, leia e grave arquivos, consulte SQLite e abra sockets sem atrasar o tick.
---

# E/S assíncrona

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

E/S fora do tick. As conclusões entram no tick como entradas registradas, então `--replay` as reproduz sem depender do ambiente externo (D21).

## async_http

Inicia uma solicitação HTTP ou HTTPS fora do tick. No escopo net, somente o callback de login do provedor de autenticação e chamadas `frame` de login de um plugin tradutor (exceto `closed` e `accepted`) podem iniciá-la. Um manipulador de `player_login` também pode.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 115 | 1.0 | region, global, net, server, live | `net_http` | `async_io` | independente da versão do protocolo |

```c
int32_t calcite_v1_async_http(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `request` | `bytes` | Um composto NBT: `method`, `url`, `headers` e `body`. |
| `callback` | `u32` | O número do callback que o `on_call` do plugin recebe na conclusão. |

Resultado: [`handle:async_op`](README.md#handles). A operação.

## async_file

Inicia uma operação de arquivo em `plugins/<id>/files/` fora do tick.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 116 | 1.0 | region, global, server, live | `files` | `async_io` | independente da versão do protocolo |

```c
int32_t calcite_v1_async_file(uint64_t ctx, uint32_t op, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len, uint32_t callback, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `op` | [`enum:FileOp`](types.md#fileop) | O tipo de operação. |
| `path` | `str` | Um caminho relativo a `plugins/<id>/files/` que não pode sair desse diretório. |
| `data` | `bytes` | O conteúdo a gravar ou acrescentar, ou um valor vazio. |
| `callback` | `u32` | O número do callback. |

Resultado: [`handle:async_op`](README.md#handles). A operação.

## async_sql

Executa uma instrução no banco SQLite do plugin fora do tick. No escopo net, somente o callback de login do provedor de autenticação e chamadas `frame` de login de um plugin tradutor (exceto `closed` e `accepted`) podem iniciá-la. Um manipulador de `player_login` também pode.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 117 | 1.0 | region, global, net, server, live | `sqlite` | `async_io` | independente da versão do protocolo |

```c
int32_t calcite_v1_async_sql(uint64_t ctx, const uint8_t* sql_ptr, size_t sql_len, const uint8_t* params_ptr, size_t params_len, uint32_t callback, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `sql` | `str` | A instrução com parâmetros `?`. |
| `params` | `bytes` | Uma lista NBT dos parâmetros. |
| `callback` | `u32` | O número do callback. |

Resultado: [`handle:async_op`](README.md#handles). A operação.

## async_socket

Abre um socket fora do tick. Cada mensagem recebida conclui a operação novamente. No escopo net, só um manipulador de `player_login` pode chamá-la.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 118 | 1.0 | region, global, net, server, live | `sockets` | `async_io` | independente da versão do protocolo |

```c
int32_t calcite_v1_async_socket(uint64_t ctx, uint32_t kind, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `kind` | [`enum:SocketKind`](types.md#socketkind) | O protocolo: TCP, UDP, WebSocket ou TLS. |
| `address` | `str` | `host:port` ou uma URL `ws://` ou `wss://`. |
| `callback` | `u32` | O número do callback. |

Resultado: [`handle:async_op`](README.md#handles). O socket.

## async_send

Envia bytes por um socket aberto. No escopo net, só um manipulador de `player_login` pode chamá-la.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 119 | 1.0 | region, global, net, server, live | nenhuma | `async_io` | independente da versão do protocolo |

```c
int32_t calcite_v1_async_send(uint64_t ctx, uint64_t op, const uint8_t* data_ptr, size_t data_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | O socket. |
| `data` | `bytes` | Os bytes a enviar. |

Retorna 0 se a operação for bem-sucedida.

## async_result

O resultado de uma operação concluída, como consta no log de entrada. Antes da conclusão, retorna `pending`. No escopo net, só um manipulador de `player_login` pode chamá-la.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 120 | 1.0 | region, global, net, server, live | nenhuma | `async_io` | independente da versão do protocolo |

```c
int32_t calcite_v1_async_result(uint64_t ctx, uint64_t op, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | A operação. |

Resultado: `bytes`. Um composto NBT com `ok` e, em seguida, `status`, `headers` e `body` para HTTP, `data` para arquivos e sockets, `rows` para SQL ou `error`.

## async_cancel

Cancela uma operação ou fecha um socket. No escopo net, só um manipulador de `player_login` pode chamá-la.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 121 | 1.0 | region, global, net, server, live | nenhuma | `async_io` | independente da versão do protocolo |

```c
int32_t calcite_v1_async_cancel(uint64_t ctx, uint64_t op);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | A operação. |

Retorna 0 se a operação for bem-sucedida.

## async_udp_listen

Escuta fora do tick. O primeiro sucesso confirma a abertura da porta. Os próximos callbacks entregam lotes de datagramas para kit.udp_messages. Indisponível durante a gravação ou reprodução.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 232 | 1.6 | global, server, live | `udp_listen` | `async_io` | independente da versão do protocolo |

```c
int32_t calcite_v1_async_udp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `address` | `str` | Um IP local literal ou localhost e uma porta de 1024 a 65535. Com `from` após uma quebra de linha, cada datagrama vem com o endereço de quem o enviou (desde a 1.900): leia-os com kit.udp_messages_from. |
| `callback` | `u32` | O número do callback. |

Resultado: [`handle:async_op`](README.md#handles). O socket de escuta. Use kit.udp_reply para responder e async_cancel para fechá-lo.

## async_wait

Segura o servidor até que uma das operações do plugin tenha um resultado ou um de seus sockets uma mensagem, ou até `timeout_ms` passar. Código escrito para o Paper faz isso quando consulta a web ou um banco de dados na thread principal. Depois, `async_result` dá o resultado, e o callback não é chamado por ele. A chamada seguinte dá o próximo. Esse tempo não conta nos orçamentos do plugin. Em um tick, um plugin pode esperar tanto quanto `hold_tick` o deixa demorar em um, 5 segundos, e todos os plugins juntos 15 com seus arquivos e chunks, menos quando `crash-hang-seconds` ou `max-tick-time` equivale a menos de 25 segundos. Enquanto o servidor inicia, antes do primeiro tick, um plugin tem um minuto. Um plugin nativo recebe `unsupported`. No escopo net, só um manipulador de `player_login` pode chamá-la.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1610 | 1.900 | global, net, server, live | `hold_tick` | `async_io` | independente da versão do protocolo |

```c
int32_t calcite_v1_async_wait(uint64_t ctx, uint32_t timeout_ms, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `timeout_ms` | `u32` | O máximo que vai esperar, em milissegundos. |

Resultado: [`layout:AsyncWait`](types.md#asyncwait). O que chegou e quanto demorou.

## async_tcp_listen

Escuta conexões TCP. O primeiro resultado diz que a porta está aberta, com seu `address` e sua `port`, ou por que não está. Cada conexão que chega é um resultado com `connection`, uma operação própria com o mesmo callback, e o `address` e a `port` de onde ela vem. O que ela envia e o seu fim são resultados dessa operação, como os de um socket TCP. Cancelar a escuta fecha a porta, e as conexões dela continuam abertas. `denied` para um endereço que o `listen` do operador não permite, e durante a gravação ou reprodução. O servidor registra no log cada porta que um plugin abre.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1614 | 1.900 | global, server, live | `tcp_listen` | `async_io` | independente da versão do protocolo |

```c
int32_t calcite_v1_async_tcp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `address` | `str` | `host:porta`, com um endereço IP da máquina, `localhost`, ou `*` para todos os endereços. A porta 0 é uma que o sistema escolhe. Uma abaixo de 1024 precisa do `listen` do operador. |
| `callback` | `u32` | O número do callback. |

Resultado: [`handle:async_op`](README.md#handles). A escuta. `async_cancel` fecha a porta.

## between_ask

Pede uma chamada `between` assim que o servidor tiver tempo entre dois ticks. Pedir de novo antes de ela vir não muda nada. Retorna `unsupported` a um plugin sem `between_ticks = true` no seu `plugin.toml`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1630 | 1.900 | global, server, live | nenhuma | `async_io` | independente da versão do protocolo |

```c
int32_t calcite_v1_between_ask(uint64_t ctx);
```

Retorna 0 se a operação for bem-sucedida.

## between_left

Quanto tempo a chamada `between` ainda pode durar, como consta no registro de entradas. Um plugin com mais a fazer do que cabe olha isto entre os seus passos e depois pede outra chamada. O que ele gastar além disso é descontado das suas chamadas seguintes. Em um tick, diz por quanto tempo o plugin ainda pode continuar com trabalho que também poderia esperar pelo tempo entre os ticks: todos os plugins juntos têm 5 ms para isso em cada tick. Antes do primeiro tick, e enquanto o plugin é carregado, recarregado ou encerrado, são até 10 segundos. Em um tick que já dura um segundo, é 0.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1631 | 1.900 | global, server, live | nenhuma | `async_io` | independente da versão do protocolo |

```c
int32_t calcite_v1_between_left(uint64_t ctx);
```

Retorna a quantidade. O tempo que resta, em microssegundos.

## async_hash

Calcula o hash de uma senha fora do tick, já que guardar e conferir uma deve demorar: com Argon2, BCrypt ou PBKDF2. Alguns hashes rodam ao mesmo tempo, com 256 MiB de memória ao todo, e os outros esperam a vez. `bad_argument` para um pedido que não pode ser lido ou que pede mais do que um hash pode custar. No escopo net, somente o callback de login do provedor de autenticação e chamadas `frame` de login de um plugin tradutor (exceto `closed` e `accepted`) podem iniciá-lo. Um manipulador de `player_login` também pode.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1654 | 1.900 | region, global, net, server, live | nenhuma | `async_io` | independente da versão do protocolo |

```c
int32_t calcite_v1_async_hash(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `request` | `bytes` | Um compound NBT: `algorithm`, um de `argon2d`, `argon2i`, `argon2id`, `bcrypt`, `pbkdf2_sha1`, `pbkdf2_sha256`, `pbkdf2_sha384` e `pbkdf2_sha512`, `password` e `salt`, arrays de bytes, `rounds`, quantas vezes, e `length`, quantos bytes dar, 32 se omitido. Argon2 também tem `memory` em KiB, 65536 se omitido, `lanes`, 1 se omitido, e os arrays de bytes `secret` e `data`. |
| `callback` | `u32` | O número do callback que o `on_call` do plugin recebe ao terminar. `async_result` então tem os bytes do hash em `data`. |

Resultado: [`handle:async_op`](README.md#handles). A operação.

## async_start_tls

Continua com TLS sobre um socket TCP aberto, para um protocolo que começa sem criptografia e depois muda, quando o plugin já leu a resposta do servidor a essa mudança. O socket mantém o seu handle. O próximo resultado diz que ele está aberto de novo, com o que foi acordado, como em um socket do tipo `tls`, ou por que não, e então o socket está fechado: ele nunca volta a ficar sem criptografia. Até esse resultado, `async_send` retorna `pending` e não envia nada. O que foi enviado antes vai primeiro. `conflict` enquanto o plugin não tiver recebido algo que o servidor enviou, `pending` antes de o socket estar aberto, `bad_handle` para tudo que não seja uma conexão TCP aberta pelo plugin, e `bad_argument` para um host que não pode ser um. Se o servidor disser mais alguma coisa antes do handshake, isso é recusado, pois chegou sem criptografia, e o socket é fechado. No escopo net, só um manipulador de `player_login` pode chamá-la.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1705 | 1.900 | region, global, net, server, live | `sockets` | `async_io` | independente da versão do protocolo |

```c
int32_t calcite_v1_async_start_tls(uint64_t ctx, uint64_t op, const uint8_t* server_ptr, size_t server_len, uint32_t own_check);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | O socket. |
| `server` | `str` | Para quem o certificado do servidor precisa ser: o nome ao qual o plugin se conectou, sem a porta. Certificados em PEM depois de uma quebra de linha são confiados no lugar dos do sistema. |
| `own_check` | `bool` | Se o plugin dispensa a verificação desse certificado pelo Calcite, porque ele mesmo o verifica ou aceita qualquer um. Isso só vale para um servidor nesta máquina ou em um endereço privado, de acordo com onde o socket está realmente conectado. Nesse caso, `checked` é 0 no resultado, com o IP em `address`. Em qualquer outro lugar ele é verificado do mesmo jeito. |

Retorna 0 se a operação for bem-sucedida.
