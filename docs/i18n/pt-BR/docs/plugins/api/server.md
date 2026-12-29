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

Envia uma mensagem do sistema a todos os jogadores online ou aos que têm uma permissão. A distribuição ocorre na barreira do mesmo tick.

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

O próximo valor do fluxo aleatório do plugin nesta região, na instância global ou nesta etapa do chunk, com semente determinística (D44).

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
| 292 | 1.20 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_online_mode(uint64_t ctx);
```

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## server_max_players

Quantos jogadores o servidor aceita, `max-players`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 293 | 1.20 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_max_players(uint64_t ctx);
```

Retorna a quantidade. O máximo de jogadores.

## server_level_name

O nome da pasta do mundo, `level-name`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 294 | 1.20 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_level_name(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. O nome, como `world`.

## server_pause_hold

Define se este plugin impede a pausa do servidor vazio. Use em `on_load`, em um comando global ou em uma tarefa global. Fora desses casos, retorna `wrong_phase`. Só vale o último pedido de uma chamada bem-sucedida. Um comando desconhecido ou que informe falha não muda nada. Desativar ou substituir o plugin remove o pedido.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 483 | 1.96 | global, server, live | `pause_hold` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_pause_hold(uint64_t ctx, uint32_t on);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `on` | `bool` | `true` mantém os ticks sem jogadores. `false` retira apenas o pedido deste plugin. |

Retorna 0 se a operação for bem-sucedida.

## server_paused

Indica a última decisão de pausa por falta de jogadores. A leitura mantém a contagem regressiva. Um pedido entra em vigor na próxima decisão. O valor independe de `/tick freeze`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 484 | 1.96 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_server_paused(uint64_t ctx);
```

Retorna 1 se a condição for verdadeira e 0 caso contrário.
