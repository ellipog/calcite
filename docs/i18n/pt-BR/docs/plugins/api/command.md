---
title: Comandos
description: Adicione comandos com argumentos, responda a quem os digitou e execute comandos do console.
---

# Comandos

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Árvores de comandos do Brigadier registradas no carregamento, respostas aos emissores e comandos do console.

## command_register

Registra uma árvore de comandos. O host a filtra por permissão e a envia aos clientes dentro da árvore do jogo base, de modo que os argumentos sejam completados e validados da mesma forma.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 80 | 1.0 | global, somente durante o carregamento | `commands` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_command_register(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `spec` | `bytes` | Um composto NBT: `path`, as palavras literais, a primeira das quais pode começar com uma `/` própria; `args`, os argumentos com seus analisadores do Brigadier; `optional_from`, o índice do primeiro opcional; `permission`, o nó; e `scope`, `region` para jogadores, `global` também para o console, ou `live` para ambos, executado pela instância live do plugin. Além disso, `replace` (um bool, para tomar um nome que o vanilla tem), `replace_calcite` (o mesmo para um do próprio Calcite; ambos exigem `whole_world`) e `namespace` (uma das pastas de dados do plugin em minúsculas, que fica antes do nome no lugar do ID do plugin). Desde 1.900 também `joins`, um bool, para uma parte de um comando que o vanilla ou outro plugin tem: com o caminho `team` e `shop`, `/team shop` é do plugin, e o resto de `/team` fica como estava, para as mesmas pessoas. Também exige `whole_world`. Também é possível incluir `help`, texto simples opcional para `/help`, com até oito linhas e 2048 bytes em UTF-8. O único caractere de controle dos grupos C0 e C1 permitido é LF. Não use tabulações, DEL nem o sinal de parágrafo (`U+00A7`) que inicia os códigos de cor. `@command` verifica o texto de ajuda durante a compilação. O servidor o verifica ao registrar o comando. |

Resultado: [`handle:command`](README.md#handles). O comando.

## command_reply

Responde ao emissor do comando atual.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_command_reply(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint32_t failure);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `text` | `bytes` | A resposta como componente de texto NBT. |
| `failure` | `bool` | Exibe a resposta como falha, em vermelho, como os erros do jogo base. |

Retorna 0 se a operação for bem-sucedida.

## command_run_console

Executa um comando como o console na barreira.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 82 | 1.0 | global, server, live | `console` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `line` | `str` | O comando sem a `/`. |

Retorna 0 se a operação for bem-sucedida.

## command_add

Registra um comando, como `command_register`, depois que o plugin foi carregado. Os jogadores o têm nos próximos comandos que recebem, no máximo no próximo tick. Se a chamada falhar, ele não é registrado. Um plugin pode ter 4096 comandos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1501 | 1.900 | global, server, live | `commands` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_command_add(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `spec` | `bytes` | A especificação do comando, como `command_register` a recebe. |

Resultado: [`handle:command`](README.md#handles). O comando.

## command_remove

Retira um comando que o plugin registrou. Retorna `stale_handle` se ele não o tiver.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1502 | 1.900 | global, server, live | `commands` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_command_remove(uint64_t ctx, uint64_t command);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `command` | [`handle:command`](README.md#handles) | O comando. |

Retorna 0 se a operação for bem-sucedida.

## player_run_command

Executa um comando como um jogador, com as permissões dele, na barreira. É como se ele o tivesse digitado, mas `command_preprocess` não é disparado. Um que assina a mensagem, como `/msg`, não é executado em um servidor que exige assinaturas. O jogador tem o que `player_set_permissions` e a lista de operadores lhe davam quando foi pedido, mesmo que a mesma chamada retire isso.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1503 | 1.900 | region, global, server, live | `player_admin` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_run_command(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `line` | `str` | O comando, sem a `/`. |

Retorna 0 se a operação for bem-sucedida.

## command_names

Os nomes de todos os comandos que existem, os do servidor e os dos plugins. Os de um plugin aparecem também depois do seu namespace, como `shop:balance`. Um comando que esta chamada adicionou está entre eles.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1517 | 1.900 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_command_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Uma lista NBT de strings, sem `/`.

## command_run_now

Executa um comando como o console, uma entidade ou um bloco de comando antes de retornar, depois de tudo o que a chamada fez até então, para que a próxima chamada leia o que resultou. Continua feito mesmo que a chamada falhe depois. `command_preprocess` não é disparado. Enquanto um comando roda, como dentro de um do próprio plugin ou de um evento que ele provocou, este entra na fila dele, como no jogo: é executado quando a chamada e o que foi dado antes terminam, `later` é `command`, e `known` diz se é um comando que ele tem. Com `hears`, não espera por isso. Nos demais casos: Se ainda não puder ser executado, fica na fila como com `command_run_console`, e `later` diz por quê: `heard`, um plugin escuta algo que o comando pode provocar, e o servidor não chama nenhum plugin enquanto a chamada de outro está em andamento; `before`, um comando dado antes ainda espera; `packets`, um plugin intercepta o que é enviado aos clientes; `busy`, o servidor está no meio de algo; `plugin`, é o comando de outro plugin; ou `native`, quem chama é um plugin nativo. Uma linha que não pode ser lida não é executada, ninguém é avisado, e `fault` diz o que há de errado com ela.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1522 | 1.900 | server | `console` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_command_run_now(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `from` | `bytes` | Quem o executa, um compound NBT. Vazio é o console. `entity`, um identificador, é uma entidade, e um carrinho com bloco de comando o executa como tal. `block`, uma posição, e `world`, um identificador, são um bloco de comando. `at`, três doubles, `yaw`, `pitch`, `world` e `level`, de 0 a 4, mudam onde o console ou uma entidade o executa e o que pode fazer. Com `hears` 1, o que ele diz volta em `said` e ninguém mais recebe. Desde 1.900, com `as_is` 1 uma linha de `/function` executa a função como o próprio código do jogo a chama: ninguém pergunta se podem usar `/function`, os comandos dela são executados independentemente do que eles mesmos podem fazer, e eles recebem o que os comandos dizem, mas um `@` só funciona se puderem usá-lo. |
| `line` | `str` | O comando, sem a `/`. |

Resultado: `bytes`. Um compound NBT. `fault` se a linha não puder ser lida, com as palavras do jogo em inglês e em que ponto, e `known` 1. `later` se ficou na fila, e com ele `known` se for `command`. Senão, `known`, se é um comando que ele tem, `success` e `result`, o que resultou, e com `hears` também `said`, uma lista de componentes de texto.

## player_run_command_now

Executa um comando como um jogador, com as permissões dele, antes de retornar, como `command_run_now` faz para o console. Se ainda não puder ser executado, fica na fila como com `player_run_command`, e `later` diz por quê.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1523 | 1.900 | server | `player_admin` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_run_command_now(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `line` | `str` | O comando, sem a `/`. |

Resultado: `bytes`. Como em `command_run_now`, sem `said`.

## argument_look

Olha um só argumento de um comando, para um plugin que lê os próprios comandos. `read` diz até onde o leitor do Minecraft chega a partir de um ponto de um texto e o que ele entende, ou o que está errado e onde. `suggest` diz o que o Minecraft completa ali, `find` a quais entidades, perfis ou lugar ele se refere para quem pergunta, e `test` se um predicado vale para um bloco ou um item. Não muda nada. Se seletores podem ser usados quem diz é quem chama, com `selectors` dentro de `by`: o servidor não verifica nenhuma permissão. O guia de comandos diz o que perguntar e o que volta. Retorna `bad_argument` para uma pergunta ou um tipo que não existe, `stale_handle` para uma entidade ou um mundo que não está mais lá, `budget_exceeded` para um texto de mais de 32.767 unidades UTF-16 ou um seletor que escolhe mais de 65.536 entidades, e `wrong_phase` quando o servidor está no meio de algo e não pode olhar em volta. Um plugin nativo recebe `unsupported` para `find` de um `game_profile`, que pode ter de esperar a resposta da Mojang.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1640 | 1.900 | server | `whole_world` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_argument_look(uint64_t ctx, const uint8_t* ask_ptr, size_t ask_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `ask` | `bytes` | O que olhar, um compound NBT. |

Resultado: `bytes`. O que é, um compound NBT.

## command_turn

Enquanto um comando roda, faz a fila dele chamar o plugin de volta quando chegar a vez, depois do que foi dado antes: uma chamada de comando cuja entrada tem `turn`, o número, e um `command` vazio. Assim, um plugin que executa um comando próprio mantém a ordem do jogo. Falso se nenhum comando roda, e então nada acontece.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1660 | 1.900 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_command_turn(uint64_t ctx, int64_t number, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `number` | `i64` | O que a chamada recebe, para o plugin reconhecê-la. |

Resultado: `bool`. Se um comando está rodando e já o tem.

## command_check

Se uma linha poderia ser executada: se quem a executaria tem o comando que a primeira palavra nomeia, e o que há de errado com o resto, como `command_run_now` veria. Nada é executado e ninguém é avisado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1661 | 1.900 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_command_check(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `from` | `bytes` | Quem o executaria, como em `command_run_now`, ou `player`, um identificador, para um jogador. |
| `line` | `str` | O comando, sem a `/`. |

Resultado: `bytes`. Um compound NBT: `known`, se ele o tem, e `fault`, o que há de errado com a linha, se ela não puder ser lida. Se o comando não existe ou está incompleto, `unknown` é o componente de texto que ele receberia.
