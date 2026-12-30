---
title: Servidor, tempo e números aleatórios
description: Leia a hora do jogo e os jogadores online, envie uma mensagem a todos e obtenha números aleatórios que se repetem iguais em um replay.
---

# Servidor, tempo e números aleatórios

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Tempo de jogo, hora real do tick, diretório de jogadores, transmissões e fluxos aleatórios determinísticos do plugin (D44).

## server_tick

Ticks desde a criação do mundo, o tempo de jogo original.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 10 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_tick(uint64_t ctx, int64_t* out);
```

Resultado: `i64`. O tempo de jogo.

## server_now_millis

A hora real, lida uma vez no início do tick e gravada no log de entrada. Todas as chamadas do tick veem a mesma hora, e `--replay` a reproduz (D44).

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_now_millis(uint64_t ctx, int64_t* out);
```

Resultado: `i64`. Milissegundos desde a época Unix.

## server_players

O diretório de jogadores no início do tick, em ordem fixa.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 12 | 1.0 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_players(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: [`layouts:PlayerInfo`](types.md#playerinfo). Um registro por jogador online.

## server_broadcast

Envia uma mensagem do sistema a todos os jogadores online ou aos que têm uma permissão. A distribuição ocorre na barreira do mesmo tick. Retorna `denied` durante `plugin_broadcast`, inclusive em serviços chamados por um manipulador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 13 | 1.0 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_broadcast(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, const uint8_t* permission_ptr, size_t permission_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `text` | `bytes` | A mensagem como componente de texto NBT. |
| `permission` | `str` | O nó de permissão exigido, ou vazio para enviar a todos. |

Retorna 0 se a operação for bem-sucedida.

## server_protocol

A versão do protocolo que o servidor usa.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 14 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_protocol(uint64_t ctx, uint32_t* out);
```

Resultado: `u32`. O número da versão do protocolo.

## server_game_version

A versão do Minecraft que o servidor executa, como `26.4`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 15 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_game_version(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. O nome da versão.

## random_u64

O próximo valor do fluxo aleatório do plugin nesta região, na instância global ou nesta etapa do chunk, com semente determinística (D44). Em um plugin com `follows = "paper"`, vem de um segredo do sistema que ninguém consegue deduzir.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 16 | 1.0 | region, global, worldgen, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_random_u64(uint64_t ctx, uint64_t* out);
```

Resultado: `u64`. 64 bits aleatórios.

## random_bytes

Bytes do mesmo fluxo que `random_u64`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 17 | 1.0 | region, global, worldgen, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_random_bytes(uint64_t ctx, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `len` | `u32` | O número de bytes. |

Resultado: `bytes`. `len` bytes aleatórios.

## server_worlds

Todos os mundos carregados com sua altura de construção, o Overworld primeiro. `world_name` dá o nome de um mundo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 278 | 1.20 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_worlds(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: [`layouts:WorldInfo`](types.md#worldinfo). Um registro por mundo.

## server_online_mode

Se o servidor verifica as contas dos jogadores com a Mojang, `online-mode`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 292 | 1.20 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_online_mode(uint64_t ctx);
```

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## server_max_players

Quantos jogadores o servidor aceita, `max-players`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 293 | 1.20 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_max_players(uint64_t ctx);
```

Retorna a quantidade. O máximo de jogadores.

## server_level_name

O nome da pasta do mundo, `level-name`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 294 | 1.20 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_level_name(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. O nome, como `world`.

## server_plugins

Lista os plugins ativos na ordem de carregamento. Uma versão nova só aparece quando entra em operação. Se a lista passar de 1 MiB, retorna `budget_exceeded`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 487 | 1.103 | region, global, net, server, live | `messaging` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_plugins(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. Um par `id version` por linha, sem metadados de compilação. Ignore o que uma linha tiver depois deles, pois versões posteriores podem acrescentar mais. Vazio se não houver plugins ativos.

## server_ticking_worlds

Indica se esta chamada ocorre enquanto o servidor está no meio do tick de um mundo, seja qual for. Um tick congelado também conta. As chamadas aninhadas veem a mesma fase. Tanto `tick_start` quanto `tick_end` ocorrem fora dela.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 499 | 1.121 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_ticking_worlds(uint64_t ctx);
```

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## server_pause_hold

Define se este plugin impede a pausa do servidor vazio. Use em `on_load`, em um comando global ou em uma tarefa global. Fora desses casos, retorna `wrong_phase`, inclusive em um comando de um plugin `live`, que pode agendar uma tarefa global. Só vale o último pedido de uma chamada bem-sucedida. Um comando desconhecido ou que informe falha não muda nada. Desativar ou substituir o plugin remove o pedido.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 500 | 1.123 | global, server, live | `pause_hold` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_pause_hold(uint64_t ctx, uint32_t ticks);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `ticks` | `u32` | Por quantos ticks do servidor manter, ou um valor de `PauseHold`. Substitui o que resta do pedido anterior deste plugin e não afeta os de outros. |

Retorna 0 se a operação for bem-sucedida.

## server_paused

Indica a última decisão de pausa por falta de jogadores. A leitura mantém a contagem regressiva. Um pedido entra em vigor na próxima decisão. O valor independe de `/tick freeze`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 501 | 1.123 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_paused(uint64_t ctx);
```

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## network_servers

Os servidores da rede de que este servidor faz parte, incluindo ele mesmo, na ordem do `network.toml`. Vazio para um servidor que não está em uma rede.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 510 | 1.136 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_network_servers(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Uma lista NBT sem nome de compostos, um para cada servidor: as strings `id` e `name`, e os bytes `entry` e `here`, que valem 1 para o servidor em que os novos jogadores entram e para este.

## plugin_description

Lê a descrição de um plugin ativo e verifica suas dependências em relação às versões ativas. Durante uma recarga, a descrição anterior permanece visível até a nova versão assumir. Um ID inválido gera `bad_argument`. Um plugin ausente ou desativado gera `not_found`. A descrição aceita até 128 dependências e 512 comparações de versão. O texto verificado e o resultado têm um limite de 64 KiB cada. Exceder um limite gera `budget_exceeded` e mantém `server_plugins` disponível. Um plugin ainda não consegue ler a própria descrição nova em `on_load`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 540 | 1.155 | region, global, net, server, live | `messaging` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_plugin_description(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `plugin` | `str` | O ID exato do plugin. |

Resultado: `bytes`. Um composto NBT sem nome. Strings `id`, `name`, `version`. Dois valores long `api_major`, `api_minor`. String opcional `mc_version`. Indicador de um byte `reloadable`. Lista de compostos ordenada por ID `dependencies` (`id`, `soft`, `state`). `state` (um de `absent`, `mismatch`, `matched`). Versões futuras podem adicionar mais estados.

## server_build

Lê as versões do jogo, do protocolo e da API do servidor em execução e os dados públicos da versão incluídos na compilação. Uma compilação local pode omitir esses dados.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 541 | 1.155 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_build(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Um composto NBT sem nome. Strings `channel` e `game_version`, o int `protocol`, os long `api_major` e `api_minor` e as strings opcionais `tag`, `commit`, `commit_time` e `base_time`. `channel` é `release`, `nightly`, `maintenance`, `custom` ou `dev`, e versões futuras podem adicionar mais. `tag` é uma tag de lançamento como `v1.1.0`, `commit` é um hash de commit completo e os horários estão em UTC, como `2026-12-25T03:27:28Z`.

## scoreboard_read

O placar do mundo como está agora, sem o que esta chamada pediu para mudar: o composto NBT em que o jogo o salva, com `Objectives`, `PlayerScores`, `DisplaySlots` e `Teams`, cada um omitido quando vazio.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1508 | 1.900 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_scoreboard_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. O placar.

## scoreboard_change

Muda o placar do mundo quando a chamada termina, na ordem dada, como fazem `/scoreboard` e `/team`, mas sem avisar ninguém. Uma mudança que não pode ser feita, como a pontuação de um objetivo que não existe, é omitida.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1509 | 1.900 | global, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_scoreboard_change(uint64_t ctx, const uint8_t* changes_ptr, size_t changes_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `changes` | `bytes` | Uma lista NBT de compostos, cada um com um `op`, nas formas que o guia de jogadores mostra. |

Retorna 0 se a operação for bem-sucedida.

## access_read

Uma das listas que dizem quem pode entrar e o que pode fazer, sem o que esta chamada pediu para mudar.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1510 | 1.900 | region, global, net, server, live | `moderation` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_access_read(uint64_t ctx, uint32_t list, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `list` | [`enum:AccessList`](types.md#accesslist) | A lista. |

Resultado: `bytes`. Uma lista NBT de compostos. Um operador tem `uuid`, `name`, `level` e `bypass`; um jogador da lista de permissões, `uuid` e `name`; um banimento, `uuid` e `name` ou então `ip`, `created` e `source`, e `expires` e `reason` quando os tem. Os tempos são em milissegundos desde 1970.

## access_change

Muda uma dessas listas quando a chamada termina e a salva. Ninguém é avisado, e ninguém que está dentro é desconectado: isso é com `player_kick`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1511 | 1.900 | global, server, live | `moderation` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_access_change(uint64_t ctx, uint32_t list, const uint8_t* entry_ptr, size_t entry_len, uint32_t add);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `list` | [`enum:AccessList`](types.md#accesslist) | A lista. |
| `entry` | `bytes` | Um composto NBT como os que `access_read` dá. `uuid`, ou `ip`, diz de quem é, e o resto pode ser omitido. |
| `add` | `bool` | Se é adicionada, sobre a que houver, ou retirada. |

Retorna 0 se a operação for bem-sucedida.

## server_settings

As configurações com que o servidor roda agora, pelos nomes em `server.properties`. Um comando ou a API de gerenciamento pode ter mudado alguma desde que o servidor iniciou. Estão todas as que o vanilla conhece, menos senhas, chaves e afins.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1512 | 1.900 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Um composto NBT: um byte para cada uma que liga ou desliga, um int para um número e uma string para o resto. `server-port` é 0 até o servidor escutar.

## server_set_setting

Muda uma configuração e o que ela faz quando a chamada termina, e a grava em `server.properties`, como faz a API de gerenciamento. `not_found` para uma que não pode ser mudada com o servidor em execução, e `bad_argument` para um valor que ela não pode ter.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1513 | 1.900 | global, server, live | `console` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_set_setting(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* value_ptr, size_t value_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O nome em `server.properties`, como `max-players` ou `white-list`. |
| `value` | `bytes` | O valor, como `server_settings` o dá. |

Retorna 0 se a operação for bem-sucedida.

## server_data_version

O número que o jogo dá ao formato de seus dados salvos, que aumenta a cada versão: 5141 para 26.4.1.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1515 | 1.900 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_data_version(uint64_t ctx, int32_t* out);
```

Resultado: `i32`. O número.

## server_data_packs

Os pacotes de dados que o servidor encontrou e quais deles estão ativados, como o `/datapack list` os tem. Um compound NBT com duas listas. `packs` tem um compound para cada pacote, na ordem dos IDs: `id`; `title` e `description` como componentes de texto; `shown`, o texto com que esse comando o mostra; `source` (`built_in`, `feature`, `world` ou `plugin`); `compatibility` (`compatible`, `too_old`, `too_new` ou `unknown`); e `features`, os recursos de que ele precisa. `enabled` tem os IDs dos que estão ativados, na ordem em que são carregados. Para ativar ou desativar um, execute `datapack` com `command_run_console`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1641 | 1.900 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_data_packs(uint64_t ctx, uint32_t refresh, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `refresh` | `bool` | Se deve procurar os pacotes de novo antes, como o `/datapack list` faz. Só é possível no escopo do servidor; nos outros dá `wrong_scope`. Um pacote que sumiu fica desativado, e nada mais muda até a próxima recarga. |

Resultado: `bytes`. Os pacotes, um compound NBT.

## server_time_zone

O nome do fuso horário da máquina do servidor no banco de dados tz, como `Europe/Oslo`. É para um plugin que mostra uma hora do dia ou espera por uma. A diferença para o UTC muda ao longo do ano, então consulte-a para o momento em questão. É `UTC` quando a máquina não informa. Ele é lido quando o servidor inicia e gravado no log de entrada, então `--replay` dá o mesmo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1670 | 1.900 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_time_zone(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. O nome, como `Europe/Oslo`.
