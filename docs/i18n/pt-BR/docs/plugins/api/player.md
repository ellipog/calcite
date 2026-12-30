---
title: Jogadores
description: Encontre jogadores, leia o nome e a localização deles e envie mensagens, teleporte, cure ou modifique jogadores.
---

# Jogadores

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Jogadores acessíveis por identificador: nomes, localizações, mensagens, teletransportes, modos de jogo e conexões.

## player_by_uuid

Busca por UUID um jogador que o servidor conhece, online ou não.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 25 | 1.0 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | O valor UUID. |

Resultado: [`handle:player`](README.md#handles). O jogador.

## player_by_name

Busca pelo nome um jogador que o servidor conhece, sem distinguir maiúsculas de minúsculas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 26 | 1.0 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O nome. |

Resultado: [`handle:player`](README.md#handles). O jogador.

## player_name

O nome do jogador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 27 | 1.0 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_name(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |

Resultado: `str`. O nome.

## player_uuid

O UUID do jogador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 28 | 1.0 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_uuid(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |

Resultado: [`layout:Uuid`](types.md#uuid). O valor UUID.

## player_online

Se o jogador estava online no início deste tick.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 29 | 1.0 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_online(uint64_t ctx, uint64_t player);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## player_send

Envia ao jogador uma mensagem do sistema ou uma linha acima da barra rápida.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 30 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_send(uint64_t ctx, uint64_t player, const uint8_t* text_ptr, size_t text_len, uint32_t overlay);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `text` | `bytes` | A mensagem como componente de texto NBT. |
| `overlay` | `bool` | Se aparece acima da barra rápida em vez de no chat. |

Retorna 0 se a operação for bem-sucedida.

## player_location

A posição do jogador e a direção para a qual olha.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 31 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_location(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |

Resultado: [`layout:Location`](types.md#location). A localização e orientação.

## player_teleport

Solicita o teletransporte do jogador. Na mesma região é imediato; fora dela, a transferência ocorre na barreira após o carregamento dos chunks de destino.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 32 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_teleport(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `to` | [`layout:Location`](types.md#location) | O destino. |

Retorna 0 se a operação for bem-sucedida.

## player_game_mode

O modo de jogo do jogador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 33 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_game_mode(uint64_t ctx, uint64_t player, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |

Resultado: [`enum:GameMode`](types.md#gamemode). O modo de jogo.

## player_set_game_mode

Muda o modo de jogo do jogador, como `/gamemode`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 34 | 1.0 | region, server, live | `player_admin` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_game_mode(uint64_t ctx, uint64_t player, uint32_t mode);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `mode` | [`enum:GameMode`](types.md#gamemode) | O novo modo de jogo. |

Retorna 0 se a operação for bem-sucedida.

## player_kick

Desconecta um jogador com um motivo, como o `/kick` faz. A desconexão é enfileirada: quando o manipulador ou callback que fez a chamada retorna, `player_kick` é disparado como no `/kick`, e um cancelamento mantém o jogador aqui. Quem chamou vê o resultado em seu próprio manipulador de `player_kick`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 35 | 1.0 | region, net, server, live | `player_admin` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_kick(uint64_t ctx, uint64_t player, const uint8_t* reason_ptr, size_t reason_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `reason` | `bytes` | O motivo como componente de texto NBT. |

Retorna 0 se a operação for bem-sucedida.

## player_locale

O idioma configurado no cliente do jogador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 36 | 1.0 | region, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_locale(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |

Resultado: `str`. A localidade, como `en_us`.

## player_inventory

O inventário do jogador, com 41 slots: de 0 a 8 a barra rápida, de 9 a 35 o restante, de 36 a 39 os pés, pernas, peito e cabeça, e 40 a mão secundária. As alterações são aplicadas no retorno da chamada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 37 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_inventory(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |

Resultado: [`handle:inventory`](README.md#handles). O inventário, válido nesta invocação.

## player_connection

A conexão do jogador, para payloads personalizados e pacotes brutos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 38 | 1.0 | region, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_connection(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |

Resultado: [`handle:connection`](README.md#handles). A conexão.

## player_transfer

Envia o jogador a outro servidor, como `/transfer`. O envio fica na fila. Quando o manipulador ou callback que fez a chamada retorna, `player_transfer` é disparado como em `/transfer`; se houver cancelamento, o envio é descartado. O chamador vê o resultado no próprio manipulador `player_transfer`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 39 | 1.0 | region, server, live | `player_admin` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_transfer(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len, uint32_t port);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `server` | `str` | O nome de host ou endereço do servidor. |
| `port` | `u32` | A porta do servidor. |

Retorna 0 se a operação for bem-sucedida.

## team_create

Enfileira a criação de uma equipe persistente do placar se ela não existir.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 137 | 1.0 | global, region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_team_create(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `team` | `str` | O nome da equipe: de 1 a 16 letras ASCII, dígitos, pontos, sublinhados ou hífens. |

Retorna 0 se a operação for bem-sucedida.

## team_remove

Enfileira a remoção de uma equipe real e das associações dos membros, se ela existir.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 138 | 1.0 | global, region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_team_remove(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `team` | `str` | O nome da equipe. |

Retorna 0 se a operação for bem-sucedida.

## team_format

Enfileira a formatação de uma equipe real. Ignora equipes inexistentes e mantém as outras opções.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 139 | 1.0 | global, region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_team_format(uint64_t ctx, const uint8_t* team_ptr, size_t team_len, int32_t color, const uint8_t* prefix_ptr, size_t prefix_len, const uint8_t* suffix_ptr, size_t suffix_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `team` | `str` | O nome da equipe. |
| `color` | `i32` | A cor do jogo base, de 0 a 15, ou -1 para redefinir. |
| `prefix` | `str` | Marcação antes do nome de cada membro, de até 256 bytes. |
| `suffix` | `str` | Marcação depois do nome de cada membro, de até 256 bytes. |

Retorna 0 se a operação for bem-sucedida.

## player_set_team

Enfileira uma alteração na associação a uma equipe real e substitui qualquer equipe anterior. Equipes inexistentes são ignoradas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 140 | 1.0 | global, region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_team(uint64_t ctx, uint64_t player, const uint8_t* team_ptr, size_t team_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador online. |
| `team` | `str` | O nome da equipe, ou vazio para sair. |

Retorna 0 se a operação for bem-sucedida.

## player_set_prefix

Enfileira um prefixo de sessão para o remetente do chat, a lista de jogadores e um rótulo separado acima da cabeça. Não altera equipes nem conteúdo assinado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 141 | 1.0 | global, region, server, live | `virtual` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_prefix(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador online. |
| `prefix` | `str` | Marcação de até 256 bytes, ou vazia para limpar o prefixo do plugin. |

Retorna 0 se a operação for bem-sucedida.

## player_set_op_level

Enfileira um nível de operador válido só na sessão, até a remoção, desconexão ou descarregamento. Não grava em ops.json.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 142 | 1.0 | global, region, server, live | `session_op` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_op_level(uint64_t ctx, uint64_t player, int32_t level);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador online. |
| `level` | `i32` | O nível efetivo de operador, de 0 a 4. |

Retorna 0 se a operação for bem-sucedida.

## player_clear_op_level

Enfileira a remoção da substituição do plugin, restaurando o nível de operador persistente atual.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 143 | 1.0 | global, region, server, live | `session_op` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_clear_op_level(uint64_t ctx, uint64_t player);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador online. |

Retorna 0 se a operação for bem-sucedida.

## player_entity

Retorna a entidade de um jogador local para uso com `entity_snapshot`. Renascer, mudar de mundo ou desconectar invalida o identificador. As outras chamadas de entidade também o aceitam, exceto `entity_remove`, `entity_nbt_merge` e `entity_nbt_remove`, que retornam `denied` para um jogador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 144 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_entity(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |

Resultado: [`handle:entity`](README.md#handles). A entidade do jogador.

## player_abilities

As habilidades do jogador: se pode voar, se está voando, se é invulnerável e suas velocidades de voo e caminhada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 145 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_abilities(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |

Resultado: [`layout:Abilities`](types.md#abilities). As habilidades.

## player_set_abilities

Altera as habilidades do jogador e as envia ao cliente no retorno bem-sucedido. As leituras refletem as alterações de habilidades e de modo de jogo na ordem das chamadas. A mudança de modo atualiza as flags, mas mantém as duas velocidades. Ao entrar no Criativo, o servidor verifica na confirmação se há um pouso perto do chão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 146 | 1.0 | region, server, live | `player_admin` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_abilities(uint64_t ctx, uint64_t player, const uint8_t* abilities_ptr, size_t abilities_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `abilities` | [`layout:Abilities`](types.md#abilities) | Só os bits de 0 a 3 são válidos. Voar exige que o voo seja permitido. As duas velocidades devem ser finitas e estar entre 0 e 1 inclusive. |

Retorna 0 se a operação for bem-sucedida.

## player_heal

Após uma chamada bem-sucedida, cura um jogador vivo desta região sem ultrapassar seu máximo atual de vida. O tick normal do jogador envia ao cliente qualquer mudança na vida.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 164 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_heal(uint64_t ctx, uint64_t player, float amount);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador desta região. |
| `amount` | `f32` | Pontos de vida a adicionar. O valor deve ser finito e não negativo. Não revive jogadores mortos. |

Retorna 0 se a operação for bem-sucedida.

## player_play_sound

Envia um som somente a este jogador na região que faz a chamada, sem verificar a distância no servidor.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 166 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_play_sound(uint64_t ctx, uint64_t player, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador que recebe o efeito. |
| `sound` | [`handle:registry_entry`](README.md#handles) | O evento de som. |
| `at` | [`layout:Vec3`](types.md#vec3) | A posição no mundo do jogador. |
| `volume` | `f32` | O volume, com 1 como valor normal. |
| `pitch` | `f32` | O tom, com 1 como valor normal. |

Retorna 0 se a operação for bem-sucedida.

## player_particles

Envia partículas somente a este jogador na região que faz a chamada, sem verificar a distância no servidor. Tipos de partícula com opções retornam `unsupported`: mostre-os com `particle_show`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 167 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_particles(uint64_t ctx, uint64_t player, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador que recebe o efeito. |
| `particle` | [`handle:registry_entry`](README.md#handles) | O tipo de partícula. |
| `at` | [`layout:Vec3`](types.md#vec3) | A posição no mundo do jogador. |
| `spread` | [`layout:Vec3`](types.md#vec3) | A dispersão ao longo de cada eixo. |
| `count` | `i32` | A quantidade de partículas. |
| `speed` | `f32` | A velocidade das partículas. |

Retorna 0 se a operação for bem-sucedida.

## player_prefix

Lê o prefixo efetivo no snapshot do jogador, com as camadas temporárias antes do prefixo base. Não inclui a formatação da equipe nem alterações pendentes.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 172 | 1.0 | global, region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_prefix(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Jogador conectado. |

Resultado: `bytes`. O prefixo como componente de texto NBT, ou um componente vazio quando não houver prefixo.

## player_set_prefix_layer

Enfileira uma camada temporária do plugin que faz a chamada. A última camada adicionada aparece primeiro; atualizá-la não muda sua posição. As camadas vêm antes do prefixo base e são removidas na desconexão, no descarregamento ou no recarregamento bem-sucedido do plugin.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 173 | 1.0 | global, region, server, live | `virtual` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_prefix_layer(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Jogador conectado. |
| `prefix` | `str` | Marcação de até 256 bytes, ou vazia para limpar apenas sua camada. |

Retorna 0 se a operação for bem-sucedida.

## connection_player

O jogador da conexão atual durante o jogo, como quem enviou um payload personalizado. O identificador dele tem o mesmo slot e a mesma geração da conexão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 174 | 1.0 | net | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_connection_player(uint64_t ctx, uint64_t connection, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão atual. |

Resultado: [`handle:player`](README.md#handles). O jogador.

## player_merchant

O mercador cujo menu de troca um jogador tem aberto. `not_found` quando não há nenhum aberto.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 175 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_merchant(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |

Resultado: [`layout:Merchant`](types.md#merchant). O mercador.

## player_merchant_reset

Gera novas ofertas para o aldeão cujo menu de troca um jogador tem aberto, como o vanilla gera as primeiras ofertas de um aldeão pela profissão e pelo nível, e as mostra ao jogador. Aplicado quando a chamada retorna, se o menu ainda estiver aberto. `not_found` quando não há nenhum aberto, `bad_argument` para o de um vendedor ambulante.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 176 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_merchant_reset(uint64_t ctx, uint64_t player);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |

Retorna 0 se a operação for bem-sucedida.

## player_give_experience

Após uma chamada bem-sucedida, dá pontos de experiência a um jogador vivo desta região, como `/xp add <jogador> <pontos> points`: o nível, a barra e o total são atualizados e reenviados ao cliente.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 177 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_give_experience(uint64_t ctx, uint64_t player, int32_t points);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador desta região. |
| `points` | `i32` | Pontos de experiência a adicionar. Um valor negativo remove pontos, sem passar de 0. |

Retorna 0 se a operação for bem-sucedida.

## player_send_title

Após uma chamada bem-sucedida, envia ao jogador os tempos, o subtítulo e o título.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 185 | 1.1 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_send_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len, const uint8_t* subtitle_ptr, size_t subtitle_len, int32_t fade_in, int32_t stay, int32_t fade_out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `title` | `bytes` | Título como componente de texto NBT, ou bytes vazios para mantê-lo. |
| `subtitle` | `bytes` | Subtítulo como componente de texto NBT, ou bytes vazios para mantê-lo. |
| `fade_in` | `i32` | Duração não negativa da entrada, em ticks. |
| `stay` | `i32` | Duração não negativa da exibição, em ticks. |
| `fade_out` | `i32` | Duração não negativa da saída, em ticks. |

Retorna 0 se a operação for bem-sucedida.

## player_clear_title

Limpa o título e o subtítulo do jogador após uma chamada bem-sucedida.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 186 | 1.1 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_clear_title(uint64_t ctx, uint64_t player, uint32_t reset);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `reset` | `bool` | Também restaura os tempos padrão do cliente. |

Retorna 0 se a operação for bem-sucedida.

## player_food

Lê o nível de alimento e a saturação, incluindo mudanças desta chamada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 187 | 1.1 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_food(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |

Resultado: [`layout:FoodStatus`](types.md#foodstatus). O nível de alimento e a saturação.

## player_set_food

Após uma chamada bem-sucedida, define o nível de alimento e a saturação e sincroniza o cliente. Não muda a exaustão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 188 | 1.1 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_food(uint64_t ctx, uint64_t player, int32_t food, float saturation);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `food` | `i32` | Nível de alimento de 0 a 20. |
| `saturation` | `f32` | Saturação de 0 até o nível de alimento. |

Retorna 0 se a operação for bem-sucedida.

## player_open_book

Após uma chamada bem-sucedida, abre um livro escrito para o jogador sem mudar seu inventário. O cliente não notifica mudanças de página nem o fechamento.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 189 | 1.1 | region, server, live | `virtual` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_open_book(uint64_t ctx, uint64_t player, const uint8_t* book_ptr, size_t book_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `book` | `bytes` | Um livro escrito como composto NBT sem nome com written_book_content. As páginas são enviadas como fornecidas. |

Retorna 0 se a operação for bem-sucedida.

## player_selected_slot

O slot da barra rápida que o jogador tem selecionado no momento (0 a 8, igual aos slots da barra rápida de `player_inventory`).

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 198 | 1.1 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_selected_slot(uint64_t ctx, uint64_t player, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |

Resultado: `u32`. O índice do slot selecionado na barra rápida, de 0 a 8.

## player_ban_create

Cria um banimento após um comando global ou callback agendado bem-sucedido e desconecta o jogador se ele estiver online. Um banimento ativo ou outra alteração pendente para o jogador retorna `conflict`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 202 | 1.1 | global, server, live | `moderation` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_ban_create(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, int64_t expires, const uint8_t* reason_ptr, size_t reason_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | O UUID do jogador. |
| `name` | `str` | O nome do jogador. |
| `expires` | `i64` | Vencimento em milissegundos Unix ou zero para um banimento permanente. O prazo salvo é arredondado para cima até o segundo inteiro. |
| `reason` | `str` | Motivo do banimento ou uma string vazia para usar o motivo padrão. |

Retorna 0 se a operação for bem-sucedida.

## player_ban_read

Lê o banimento ativo durante um comando global ou callback agendado, sem incluir alterações pendentes. Retorna `not_found` se não houver banimento ativo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 203 | 1.1 | global, server, live | `moderation` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_ban_read(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | O UUID do jogador. |

Resultado: `bytes`. Um composto NBT com as strings `entry`, `name` e `source`, `created` em milissegundos Unix, e os campos opcionais `expires` em milissegundos Unix e `reason`. A string `entry` só é válida até o servidor reiniciar.

## player_ban_pardon

Remove o banimento após um comando global ou callback agendado bem-sucedido apenas se a mesma entrada ainda estiver ativa. Retorna `not_found` se não houver banimento ativo e `conflict` se a entrada mudou ou houver outra alteração pendente.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 204 | 1.1 | global, server, live | `moderation` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_ban_pardon(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* entry_ptr, size_t entry_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | O UUID do jogador. |
| `entry` | `str` | A string `entry` retornada por `player_ban_read`. |

Retorna 0 se a operação for bem-sucedida.

## player_skin

Lê a propriedade de texturas visível de um jogador conectado no último instantâneo. Não inclui alterações pendentes. Use `kit.player_head` para obter uma cabeça com essa aparência ou uma cabeça comum se a propriedade estiver ausente.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 234 | 1.6 | global, region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_skin(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Jogador conectado. |

Resultado: `bytes`. Composto NBT sem nome com a string value e a string opcional signature, ou um composto vazio para a aparência padrão.

## player_set_skin

Enfileira uma camada de textura temporária para este plugin. Novas camadas têm prioridade. Atualizações mantêm a posição. Outros clientes podem rejeitar a textura ou a assinatura. Não altera a conta nem força o renascimento local. O cliente do jogador recebe a alteração ao renascer ou mudar de dimensão normalmente fora do modo espectador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 235 | 1.6 | global, region, server, live | `virtual` | `virtual` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_skin(uint64_t ctx, uint64_t player, const uint8_t* skin_ptr, size_t skin_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Jogador conectado. |
| `skin` | `bytes` | Composto NBT sem nome com value em Base64 e signature opcional em Base64. Use uma propriedade de texturas normal com URLs de texturas do Minecraft. |

Retorna 0 se a operação for bem-sucedida.

## player_reset_skin

Remove apenas a camada de textura deste plugin. As camadas também expiram ao desconectar, descarregar ou recarregar com êxito.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 236 | 1.6 | global, region, server, live | `virtual` | `virtual` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_reset_skin(uint64_t ctx, uint64_t player);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Jogador conectado. |

Retorna 0 se a operação for bem-sucedida.

## player_experience

Lê a experiência confirmada do jogador no início desta chamada. Exclui alterações pendentes.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 241 | 1.6 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_experience(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |

Resultado: [`layout:ExperienceStatus`](types.md#experiencestatus). O nível, o progresso e o total salvo.

## player_advancement_done

Verifica se o jogador concluiu um progresso. Retorna `bad_argument` se o ID for inválido e `not_found` se o progresso não existir.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 242 | 1.6 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_advancement_done(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `id` | `str` | O ID do progresso. O espaço de nomes padrão é `minecraft`. |

Resultado: `bool`. Verdadeiro se concluído e falso se existir mas estiver incompleto.

## player_teleport_cost

Enfileira um teletransporte e cobra os níveis apenas se ele ocorrer. Com custo zero, usa `player_teleport`. Com custo positivo, mudar o mundo de destino, um chunk de destino não carregado ou não ter níveis suficientes na hora da viagem cancela o teletransporte sem cobrança. As coordenadas podem mudar dentro do mundo solicitado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 243 | 1.6 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_teleport_cost(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int32_t levels);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `to` | [`layout:Location`](types.md#location) | O destino. |
| `levels` | `i32` | Níveis a cobrar. Um custo negativo retorna `bad_argument`. |

Retorna 0 se a operação for bem-sucedida.

## player_equipment_effects

Substitui os bônus passivos deste plugin no retrato atual de player_equipment_changed. Os efeitos normais do mesmo tipo têm prioridade. Entre os equipamentos, vence o maior amplificador. Os bônus não são salvos e expiram ao trocar o equipamento, morrer, desconectar, perder a permissão ou recarregar o plugin. Mudanças obsoletas na fila são descartadas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 247 | 1.7 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_equipment_effects(uint64_t ctx, uint64_t player, int64_t revision, const uint8_t* rows_ptr, size_t rows_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador deste evento de equipamento. |
| `revision` | `i64` | A revisão positiva do evento atual. |
| `rows` | `bytes` | Composto NBT com até oito IDs de efeitos do minecraft e amplificadores Int de 0 a 255. Um composto vazio remove os bônus. Efeitos aceitos (speed, haste, strength, jump_boost, resistance, fire_resistance, water_breathing, night_vision, slow_falling, dolphins_grace). |

Retorna 0 se a operação for bem-sucedida.

## player_mining_views

Leia até 32 observações de mineração recentes de um jogador conectado nesta região. Um pacote na fila não confirma recebimento, visibilidade nem intenção. Observações indisponíveis permanecem desconhecidas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 253 | 1.9 | region, server, live | `mining_observer` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_mining_views(uint64_t ctx, uint64_t player, int64_t after, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador conectado nesta região. |
| `after` | `i64` | Leia após este número de sequência. Comece em zero. Valores negativos são inválidos. |

Resultado: `bytes`. Um composto NBT sem nome com sessão, mundo, cursor, indicador de lacunas e registros em ordem. O guia de eventos descreve os campos.

## mining_visibility_settings

Leia as configurações ativas de visibilidade de minérios sem revelar sementes nem chaves de iscas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 254 | 1.9 | global, region, server, live | `mining_observer` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_mining_visibility_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Um composto NBT sem nome com as configurações.

## mining_visibility_stats

Leia os contadores agregados de visibilidade de minérios sem identidades nem posições.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 255 | 1.9 | global, region, server, live | `mining_observer` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_mining_visibility_stats(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Um composto NBT sem nome com os contadores.

## player_visibility_profile

Lê o perfil de visibilidade e as restrições disponíveis na região.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 256 | 1.9 | region, server, live | `visibility_control` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_visibility_profile(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | A sessão atual do jogador. |

Resultado: `bytes`. Composto NBT sem nome com mundo, revisão, perfil, ticks restantes, raios, iscas e disponibilidade do modo restrito.

## player_set_visibility_profile

Coloca na fila um perfil temporário mais restrito com a revisão retornada por `player_visibility_profile`. Só o plugin titular pode renovar ou remover a concessão. As configurações de mundo do operador continuam sendo o mínimo. Leia de novo no próximo ciclo para confirmar.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 257 | 1.9 | region, server, live | `visibility_control` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_visibility_profile(uint64_t ctx, uint64_t player, int64_t revision, uint32_t profile, int32_t ticks);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | A sessão atual do jogador. |
| `revision` | `i64` | Revisão atual no mundo. Divergências retornam conflict. |
| `profile` | [`enum:VisibilityProfile`](types.md#visibilityprofile) | `ordinary` remove a sua concessão. Um valor que este servidor não tenha retorna `bad_argument`, e `strict_rays` sem `hide-ores-raycast` retorna `unsupported`. |
| `ticks` | `i32` | Duração da concessão, de 1 a 1200 ticks do servidor, ou 0 para remover. |

Retorna 0 se a operação for bem-sucedida.

## player_set_time

Mostra a um jogador uma hora do dia própria, no relógio padrão do mundo em que ele estiver, após uma chamada bem-sucedida. Nada muda para o servidor nem para os outros. Dura até ser definida de novo, o jogador sair, o servidor reiniciar ou o plugin parar ou ser recarregado. Se dois plugins a definirem, vale a última.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 265 | 1.11 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_time(uint64_t ctx, uint64_t player, int32_t mode, int32_t ticks);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `mode` | `i32` | 0 para a hora do mundo, 1 para mantê-la em `ticks` ou 2 para ficar `ticks` à frente da do mundo. |
| `ticks` | `i32` | Ticks do relógio, 24.000 por dia, abaixo de zero só no modo 2. Ignorado no modo 0. |

Retorna 0 se a operação for bem-sucedida.

## player_set_weather

Mostra a um jogador um clima próprio, em mundos que têm clima, após uma chamada bem-sucedida. Nada muda para o servidor nem para os outros, e os raios continuam caindo onde caem. Dura o mesmo que `player_set_time`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 266 | 1.11 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_weather(uint64_t ctx, uint64_t player, int32_t weather);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `weather` | `i32` | 0 limpo, 1 chuva, 2 trovoada ou -1 para o do mundo. |

Retorna 0 se a operação for bem-sucedida.

## player_teleport_cost_points

`player_teleport_cost` com o preço em pontos de experiência, que valem o mesmo em qualquer nível. O jogador pode gastar os pontos até o nível dele e os da barra, não o total salvo. Os pontos só são cobrados se o teletransporte ocorrer. Com custo zero, usa `player_teleport`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 270 | 1.15 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_teleport_cost_points(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int32_t points);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `to` | [`layout:Location`](types.md#location) | O destino. |
| `points` | `i32` | Pontos a cobrar. Um custo negativo retorna `bad_argument`. |

Retorna 0 se a operação for bem-sucedida.

## player_give_levels

Após uma chamada bem-sucedida, dá níveis inteiros a um jogador vivo desta região, como `/xp add <jogador> <níveis> levels`. A barra continua preenchida na mesma proporção.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 271 | 1.15 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_give_levels(uint64_t ctx, uint64_t player, int32_t levels);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `levels` | `i32` | Níveis a adicionar. Um valor negativo remove níveis. Remover mais do que o jogador tem deixa o nível 0 e a barra vazia. |

Retorna 0 se a operação for bem-sucedida.

## player_set_experience

Após uma chamada bem-sucedida, substitui o nível, a barra e o total salvo de um jogador vivo e os envia ao cliente. O que `player_experience` leu antes é restaurado com exatidão. Não toca o som de subir de nível.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 272 | 1.15 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_experience(uint64_t ctx, uint64_t player, const uint8_t* experience_ptr, size_t experience_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `experience` | [`layout:ExperienceStatus`](types.md#experiencestatus) | Nível de 0 a 238609311, progresso a partir de 0 e menor que 1, e um total de no mínimo 0. |

Retorna 0 se a operação for bem-sucedida.

## player_show_experience

Mostra a um jogador outro nível e outra barra, como uma contagem regressiva, sem mudar a experiência dele. Permanece até o próximo envio da experiência real, como quando ela muda ou o jogador renasce. Para restaurar, mostre o que `player_experience` lê.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 273 | 1.15 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_show_experience(uint64_t ctx, uint64_t player, int32_t level, float progress);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `level` | `i32` | O nível mostrado, no mínimo 0. Com 0 nenhum número aparece. |
| `progress` | `f32` | O quanto a barra aparece preenchida, de 0 a 1. |

Retorna 0 se a operação for bem-sucedida.

## player_has_played

Informa se um jogador já esteve neste servidor, online ou não: ele tem dados salvos, ou tinha ao entrar. `player_by_name` e `player_uuid` dão o UUID de um jogador offline.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 282 | 1.20 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_has_played(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | O UUID do jogador. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## player_op_level

O nível de operador de um jogador, online ou não.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 296 | 1.20 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_op_level(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | O UUID do jogador. |

Retorna a quantidade. De 1 a 4, ou 0 para um jogador que não é operador.

## player_sound

Toca um som para um jogador, com o nome usado em `/playsound`, então um som que só existe em um pacote de recursos também funciona.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 297 | 1.20 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_sound(uint64_t ctx, uint64_t player, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `sound` | `str` | O ID do som, como `minecraft:entity.enderman.teleport`. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | O controle de volume com que ele toca. |
| `at` | [`layout:Vec3`](types.md#vec3) | Em que ponto do mundo do jogador. |
| `volume` | `f32` | Volume, 1 para o normal. |
| `pitch` | `f32` | Tom, 1 para o normal. |

Retorna 0 se a operação for bem-sucedida.

## player_move_by

Move um jogador por uma distância no mundo em que ele está, como faz `/tp @s ~100 ~ ~`. O cliente soma a distância ao ponto em que estiver naquele momento e continua andando e olhando como antes, o que `player_teleport` interrompe. No resto funciona como `player_teleport`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 424 | 1.24 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_move_by(uint64_t ctx, uint64_t player, const uint8_t* by_ptr, size_t by_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `by` | [`layout:Vec3`](types.md#vec3) | Quanto em cada eixo. |

Retorna 0 se a operação for bem-sucedida.

## player_set_suffix

Enfileira um texto com marcação para mostrar depois do nome de um jogador como remetente do chat e na lista de jogadores, depois do que uma equipe acrescenta ao nome. No rótulo acima da cabeça, que é uma linha própria sobre o nome, ele vem depois do prefixo. Equipes e mensagens assinadas ficam como estão. Só o sufixo de um plugin aparece por vez: definir um substitui o de outro plugin. Ele permanece quando o plugin é recarregado e some quando o jogador se desconecta ou o plugin é desativado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 429 | 1.29 | global, region, server, live | `virtual` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_suffix(uint64_t ctx, uint64_t player, const uint8_t* suffix_ptr, size_t suffix_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador online. |
| `suffix` | `str` | Marcação de até 256 bytes sem caracteres de controle, ou vazia para limpar o sufixo do plugin. O de outro plugin fica. |

Retorna 0 se a operação for bem-sucedida.

## player_suffix

Lê o sufixo que os plugins deram a um jogador, do snapshot do jogador. Não inclui o que uma equipe acrescenta depois do nome nem alterações pendentes.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 430 | 1.29 | global, region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_suffix(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador online. |

Resultado: `bytes`. O sufixo como componente de texto NBT, ou um componente vazio quando não houver sufixo.

## player_merchant_preview

Reserva ofertas futuras e envia a prévia se o menu do mesmo aldeão continuar aberto e o cliente tiver anunciado o canal. A carga contém 0 se estiver vazia ou 1 seguido das ofertas no formato do jogo base. As ofertas ficam salvas e são liberadas quando o aldeão sobe de nível. Sem `protocol` em `plugin.toml`, retorna `unsupported`. As ofertas usam a posição do aldeão no momento da prévia e os preços ignoram a reputação e o efeito Herói da vila. Ao reiniciar, os mapas de exploração do jogo base podem ser sorteados novamente até o nível ser desbloqueado. Nesse momento, o servidor busca destinos em segundo plano a partir da posição atual do aldeão. As ofertas aparecem quando os mapas ficam prontos. Se não encontrar um destino, o servidor tenta outra oferta ainda não usada do mesmo conjunto. Só a combinação do modificador de mapa de exploração com o filtro de descarte do jogo base é adiada. Outros formatos de pacotes de dados podem executar a busca durante o tick. Lotes com mapas já criados são mantidos. Cargas grandes demais são ignoradas sem erro. Solicite outra prévia após cada reinício ou subida de nível. `not_found` sem menu aberto ou com canal não registrado. `bad_argument` para o vendedor ambulante. `denied` se o plugin não puder usar o canal.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 444 | 1.54 | region, server, live | `world_write` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_player_merchant_preview(uint64_t ctx, uint64_t player, const uint8_t* channel_ptr, size_t channel_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Jogador com o menu de trocas aberto. |
| `channel` | `str` | Canal de jogo registrado pelo plugin. |

Retorna 0 se a operação for bem-sucedida.

## player_enchantment_seed

Lê a semente com que uma mesa de encantamentos cria as ofertas de um jogador. Ela muda a cada vez que ele encanta. Exclui as alterações pendentes.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 447 | 1.61 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_enchantment_seed(uint64_t ctx, uint64_t player, int32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |

Resultado: `i32`. A semente.

## player_set_enchantment_seed

Após uma chamada bem-sucedida, define a semente com que uma mesa de encantamentos cria as ofertas de um jogador. Uma mesa que ele tenha aberta cria as ofertas de novo no próximo tick. O mesmo item, a mesma semente e as mesmas estantes dão sempre as mesmas ofertas. A semente que ele já tinha não muda nada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 448 | 1.61 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_enchantment_seed(uint64_t ctx, uint64_t player, int32_t seed);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `seed` | `i32` | A semente. Um jogador salvo com 0 recebe uma aleatória na próxima vez que entrar. |

Retorna 0 se a operação for bem-sucedida.

## player_post_effects

Lista em ordem os efeitos de pós-processamento do jogador com as mudanças desta chamada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 457 | 1.74 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_post_effects(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador nesta região. |

Resultado: `bytes`. Uma lista NBT sem nome de strings com os IDs completos dos efeitos.

## player_set_post_effects

Substitui a lista se a chamada tiver sucesso. Mantém a primeira ocorrência de cada ID. Uma lista vazia remove todos os efeitos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 458 | 1.74 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_post_effects(uint64_t ctx, uint64_t player, const uint8_t* effects_ptr, size_t effects_len, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador nesta região. |
| `effects` | `bytes` | Uma lista NBT sem nome de até 1.024 strings. A entrada e a lista com os IDs completos devem caber em 1 MiB cada. |

Resultado: `bool`. Se a lista mudou.

## player_change_post_effect

Acrescenta ao fim um efeito ausente ou remove a primeira correspondência.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 459 | 1.74 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_change_post_effect(uint64_t ctx, uint64_t player, const uint8_t* effect_ptr, size_t effect_len, uint32_t add, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador nesta região. |
| `effect` | `str` | Um ID de efeito. Sem o namespace, usa `minecraft`. |
| `add` | `bool` | True para adicionar, false para remover. |

Resultado: `bool`. Se a lista mudou.

## player_resend_post_effects

Reenvia a lista atual quando a chamada tem sucesso, mesmo sem mudanças.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 460 | 1.74 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_resend_post_effects(uint64_t ctx, uint64_t player);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador nesta região. |

Retorna 0 se a operação for bem-sucedida.

## player_chunk_sent

Verifica o envio de um chunk no mundo do jogador sem carregá-lo. Devolve `stale_handle` para um jogador que saiu ou que morreu e não está em nenhum mundo, `out_of_region` para um em outra região, `wrong_phase` enquanto o cliente é reconfigurado ou o jogador muda de mundo, `not_found` enquanto a visão fica oculta durante a gravação ou reprodução, e `unsupported` em uma chamada que não alcança a conexão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 463 | 1.77 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_chunk_sent(uint64_t ctx, uint64_t player, int32_t chunk_x, int32_t chunk_z, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador nesta região. |
| `chunk_x` | `i32` | X do chunk. |
| `chunk_z` | `i32` | Z do chunk. |

Resultado: `bool`. Verdadeiro a partir do envio enquanto o servidor considera o chunk enviado. Não confirma o recebimento.

## player_sent_chunks

Copia os chunks que o servidor enviou ao jogador e ainda considera enviados. A chamada precisa ter acesso ao jogador. Devolve `stale_handle` para um jogador que saiu ou que morreu e não está em nenhum mundo, `out_of_region` para um em outra região, `wrong_phase` enquanto o cliente é reconfigurado ou o jogador muda de mundo, `not_found` enquanto a visão fica oculta durante a gravação ou reprodução, e `unsupported` em uma chamada que não alcança a conexão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 464 | 1.77 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_sent_chunks(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador nesta região. |

Resultado: `bytes`. Todos os valores são little-endian: o tamanho do cabeçalho como `u32` (hoje 32), a distância de visão como `i32`, o handle do mundo como `u64`, depois o centro X, o centro Z e a largura como `i32` e 4 bytes zero. Depois do cabeçalho vem um bit por chunk, primeiro o bit mais baixo de cada byte, com preenchimento até 8 bytes: linhas por X e, em cada linha, por Z, a partir do centro menos metade da largura, arredondada para baixo. Um bit ligado é um chunk enviado. Largura 0 significa que ainda não há visão. Uma versão futura pode aumentar o cabeçalho, então pule tantos bytes quanto ele indicar. `SentChunks.read` lê isso.

## player_spin_attack

Inicia o ataque giratório do jogador após uma chamada bem-sucedida, ou o encerra. O impulso, a elevação e o som do tridente são independentes. Retorna `denied` para um espectador ou um jogador montado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 474 | 1.85 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_spin_attack(uint64_t ctx, uint64_t player, int32_t ticks, float damage, const uint8_t* item_ptr, size_t item_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Um jogador vivo nesta região. |
| `ticks` | `i32` | Duração em ticks, de 1 a 1200, ou 0 para encerrar o giro atual. |
| `damage` | `f32` | Dano base finito e não negativo, antes da recarga e de outros modificadores. |
| `item` | `bytes` | Uma pilha NBT como arma separada ou uma sequência vazia de bytes para atacar sem arma. |

Retorna 0 se a operação for bem-sucedida.

## player_teleport_request

Pede o teletransporte do jogador assim que os chunks do destino estiverem prontos. Exige uma inscrição em `player_teleport_result`. A solicitação espera a barreira mesmo dentro da mesma região. Retorna `wrong_phase` fora da própria chamada ou sem inscrição e `budget_exceeded` com 8 viagens em espera para este jogador ou 256 no servidor, somando todos os plugins.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 479 | 1.89 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_teleport_request(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador nesta região. |
| `to` | [`layout:Location`](types.md#location) | O destino absoluto. |

Resultado: `i64`. Um número positivo de solicitação. Ainda não confirma a chegada.

## player_reconfigure

Solicita uma nova configuração para um jogador em jogo. Também requer `modded_clients`. Na próxima barreira do tick, vale a primeira solicitação para cada jogador. Após sincronizar os registros, apenas a tarefa selecionada deste plugin é executada. Use `config_task_finish` no callback de rede da tarefa para retomar o jogo ou recusar o cliente. O sucesso indica que a solicitação entrou na fila. Retorna `conflict` para um jogador ocupado, `unsupported` para um cliente traduzido ou via gateway e durante uma gravação, `denied` para a tarefa de outro plugin e `wrong_phase` para um jogador morto ou já em configuração.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 484 | 1.100 | region, server, live | `player_admin` | `modded_clients` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_reconfigure(uint64_t ctx, uint64_t player, uint64_t task);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `task` | [`handle:config_task`](README.md#handles) | Uma tarefa de configuração registrada por este plugin. |

Retorna 0 se a operação for bem-sucedida.

## player_ally_rules

Lê as regras temporárias de aliança deste plugin para o jogador, incluindo as alterações nesta chamada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 493 | 1.112 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_ally_rules(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |

Resultado: `bytes`. Um composto NBT no formato de rede com um composto para cada chave de regra, que contém o `team` dela. Versões futuras podem acrescentar campos.

## player_set_ally_rule

Adiciona ou substitui uma regra para um jogador. Enquanto o time indicado existir, os testes de aliança incluem as criaturas e os suportes de armadura dele. O time do jogador e o PvP permanecem iguais. Uma quinta chave entre todos os plugins retorna `budget_exceeded`. Versões futuras podem permitir mais. As regras expiram ao desconectar, desativar ou recarregar o plugin ou reiniciar o servidor.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 494 | 1.112 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_ally_rule(uint64_t ctx, uint64_t player, const uint8_t* key_ptr, size_t key_len, const uint8_t* team_ptr, size_t team_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `key` | `str` | Uma chave no espaço de nomes deste plugin, com até 128 bytes. |
| `team` | `str` | O nome do time, com até 128 bytes: letras ASCII, dígitos, pontos, sublinhados, hífens ou sinais de mais, como em `/team add`. |

Retorna 0 se a operação for bem-sucedida.

## player_remove_ally_rule

Remove uma regra deste plugin para o jogador. Uma chave ausente não tem efeito.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 495 | 1.112 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_remove_ally_rule(uint64_t ctx, uint64_t player, const uint8_t* key_ptr, size_t key_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `key` | `str` | Uma chave no espaço de nomes deste plugin, com até 128 bytes. |

Retorna 0 se a operação for bem-sucedida.

## player_change_server

Envia um jogador a outro servidor da rede pela conexão que ele já tem. O envio fica na fila. Quando o manipulador ou callback que fez a chamada retorna, `player_change_server` é disparado, e um cancelamento descarta o envio. O jogador continua jogando aqui até que o outro servidor tenha lugar para ele. Se não houver, ele fica e o chat diz o motivo. Retorna `not_found` para um servidor que não está na rede, `bad_argument` para este servidor e `denied` em um manipulador de `player_transfer` ou `player_change_server`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 511 | 1.136 | region, server, live | `player_admin` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_change_server(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `server` | `str` | O ID do servidor no `network.toml`. |

Retorna 0 se a operação for bem-sucedida.

## player_menu_view

Lê o menu confirmado durante uma chamada de região ou servidor com acesso ao inventário. Retorna `wrong_phase` no turno de uma criatura, enquanto um clique ou uma receita ocupa o menu, quando as entidades necessárias estão indisponíveis ou quando um serviço, um provedor ou `mob_ai` lê uma tela rastreada. Retorna `denied` para telas sem rastreamento ou de outro plugin, `conflict` se o contêiner perdeu a validade ou recebeu uma `LootTable`, `unsupported` para telas de instâncias ao vivo e `budget_exceeded` acima de 1 MiB.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 526 | 1.147 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_menu_view(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador nesta região. |

Resultado: `bytes`. Um composto NBT sem nome. A pilha opcional `carried` acompanha `viewer` (Long), `serial` (Long), `window` (Int), `state` (Int), `menu` (String), `size` (Int). O composto `contents` usa índices decimais e omite os espaços vazios. Os campos adicionais dependem do menu. Use `MenuView.read` para decodificar. Os campos adicionais formam um destes grupos (`view` + `revision` (Long), `furnace` (IntArray), `brewing` (IntArray), `selected` (Int) + `choices` (List<String>), `hint` + `active` (Int) + `offers` (List<Compound>)). `menu` contém o ID do menu, `mount` para uma montaria ou `inventory` para a grade de fabricação do jogador. O fabricador inclui os nove espaços de entrada e omite o resultado. Versões futuras podem acrescentar campos.

## player_sound_with

Como `player_sound` com opções de reprodução. O pacote leva o alcance fixo. O servidor o envia ao destinatário a qualquer distância.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 532 | 1.151 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_sound_with(uint64_t ctx, uint64_t player, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, const uint8_t* options_ptr, size_t options_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `sound` | `str` | O ID do som, como `minecraft:entity.enderman.teleport`. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | O controle de volume com que ele toca. |
| `at` | [`layout:Vec3`](types.md#vec3) | Em que ponto do mundo do jogador. |
| `volume` | `f32` | Volume, 1 para o normal. |
| `pitch` | `f32` | Tom, 1 para o normal. |
| `options` | [`layout:SoundOptions`](types.md#soundoptions) | Opções de variante, codificação e alcance do som. Deixe os campos não utilizados em zero. |

Retorna 0 se a operação for bem-sucedida.

## player_sky

Lê a hora e o clima definidos para um jogador, incluindo as alterações pendentes desta chamada. A hora personalizada só afeta o relógio padrão. Um jogador de outra região retorna `out_of_region`. Versões futuras podem adicionar mais valores a `mode` e `weather`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 536 | 1.153 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_sky(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador nesta região. |

Resultado: `bytes`. Um composto NBT com `mode` e `ticks` de `player_set_time`, `weather` de `player_set_weather` (inteiros) e `has_weather` (byte). Se houver um relógio padrão, `clock` contém `name`, `ticks`, `fraction` e `rate` como o servidor os enviaria.

## player_profile_by_name

Enfileira uma consulta de perfil por nome de conta. Assine `player_profile_result` primeiro. Provedores, manipuladores de serviços, sugestões de comandos e instâncias live não podem enfileirar consultas. Isso também vale em `server_stopping` e durante o descarregamento do plugin.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 557 | 1.160 | global, server, live | `net_http` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_profile_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t cache_only, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | De um a dezesseis caracteres ASCII, apenas letras, dígitos e sublinhados. A busca por nome pode ler um vínculo ainda válido com um UUID. Ela não cria identidades offline nem altera os usuários salvos ou a ordem de uso recente. |
| `cache_only` | `bool` | Consultar apenas o cache. Nunca iniciar uma solicitação de rede. |

Resultado: `i64`. O número positivo retornado pela consulta.

## player_profile_by_uuid

Enfileira uma consulta de perfil por UUID. Assine `player_profile_result` primeiro. Provedores, manipuladores de serviços, sugestões de comandos e instâncias live não podem enfileirar consultas. Isso também vale em `server_stopping` e durante o descarregamento do plugin.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 558 | 1.160 | global, server, live | `net_http` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_profile_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint32_t cache_only, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | O UUID da conta. |
| `cache_only` | `bool` | Consultar apenas o cache. Nunca iniciar uma solicitação de rede. |

Resultado: `i64`. O número positivo retornado pela consulta.

## player_advancement

Lê a situação atual do jogador em um progresso. Em uma chamada ao vivo, inclui o que a própria chamada acabou de conceder ou retirar. Retorna `bad_argument` se o ID for inválido, `not_found` se o progresso não existir, `budget_exceeded` acima de 1 MiB e `unsupported` em uma chamada sem acesso à conexão do jogador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 588 | 1.171 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_advancement(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `id` | `str` | O ID do progresso. O espaço de nomes padrão é `minecraft`. |

Resultado: `bytes`. Um composto NBT sem nome com a string `id`, o indicador do tipo byte `done` e a lista `criteria`. Cada critério é um composto com a string `name` e, se o jogador o tiver, o long `obtained` em milissegundos desde 1970 UTC. O jogo salva segundos inteiros, então os milissegundos se perdem quando a situação é carregada de novo. Versões futuras podem acrescentar campos.

## player_counters

Lê o que o servidor conta de um jogador: força do ataque, tempo inativo, coleta de experiência, exaustão da fome e avisos de emissores de sculk. As mudanças aparecem quando termina o evento ou o passo em que foram feitas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 631 | 1.177 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_counters(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |

Resultado: [`layout:PlayerCounters`](types.md#playercounters). Os contadores atuais.

## player_counters_edit

Muda os contadores escolhidos de um jogador após uma chamada bem-sucedida, todos ou nenhum, quando o evento ou o passo termina. Nada é enviado ao cliente, cujo indicador de ataque tem contagem própria.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 632 | 1.177 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_counters_edit(uint64_t ctx, uint64_t player, const uint8_t* edit_ptr, size_t edit_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `edit` | [`layout:PlayerCountersEdit`](types.md#playercountersedit) | As mudanças. |

Retorna 0 se a operação for bem-sucedida.

## player_set_last_death

Define o lugar onde um jogador morreu pela última vez, ou o esquece, após uma chamada bem-sucedida. O cliente fica sabendo na próxima vez que o jogador entrar, renascer ou mudar de mundo, e a partir daí uma bússola de retomada aponta para lá.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 633 | 1.177 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_last_death(uint64_t ctx, uint64_t player, uint64_t world, const uint8_t* pos_ptr, size_t pos_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `world` | [`handle:world`](README.md#handles) | O mundo, carregado agora, ou 0 para esquecer o lugar. Pode ser um identificador nulo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | O bloco, com Y de -2048 a 2047. Tudo zero para esquecer o lugar. |

Retorna 0 se a operação for bem-sucedida.

## player_food_rates

Lê com que frequência a comida cura um jogador e a fome causa dano a ele, incluindo o que esta chamada e os handlers anteriores definiram.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 634 | 1.177 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_food_rates(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |

Resultado: [`layout:FoodRates`](types.md#foodrates). As frequências atuais.

## player_set_food_rates

Define com que frequência a comida cura um jogador e a fome causa dano a ele após uma chamada bem-sucedida, as três frequências juntas e para mais ninguém. As leituras já as trazem na hora, e elas passam a valer quando o evento ou o passo termina. Duram até o jogador morrer ou sair, ou até um hot restart, e não são salvas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 635 | 1.177 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_food_rates(uint64_t ctx, uint64_t player, const uint8_t* rates_ptr, size_t rates_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `rates` | [`layout:FoodRates`](types.md#foodrates) | As frequências. |

Retorna 0 se a operação for bem-sucedida.

## player_set_view

Define o que o cliente de um jogador fica sabendo sobre outro jogador ou uma entidade, após uma chamada bem-sucedida. Só o cliente muda. Todos os outros continuam vendo o alvo, e ele ainda se move, colide, ataca e é atacado. Cada plugin tem sua própria visão de um alvo e o jogador recebe a que menos mostra, então um alvo volta a aparecer quando nenhum plugin o retém. Enquanto está oculto, nada que um plugin mostre dele chega, e o cliente não pode agir sobre ele pelo ID. Uma visão dura até o plugin definir outra, parar ou ser recarregado, até um dos dois jogadores sair ou até a entidade sumir ou ser descarregada. Definir uma visão do próprio jogador retorna `bad_argument`. O mesmo vale para `unlisted` em uma entidade. Uma entidade precisa estar nesta região, e outro jogador pode estar em qualquer lugar. Um plugin pode ocultar até 1024 alvos de um jogador, e mais um retorna `budget_exceeded`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 645 | 1.177 | region, server, live | `virtual` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_view(uint64_t ctx, uint64_t player, uint64_t target, uint32_t view);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador dono do cliente, nesta região. |
| `target` | `u64` | O handle de um jogador ou de uma entidade. |
| `view` | [`enum:PlayerView`](types.md#playerview) | `shown` encerra a visão deste plugin. Um valor que este servidor não tem retorna `bad_argument`. |

Retorna 0 se a operação for bem-sucedida.

## player_view

Lê como os plugins deixam um alvo para um jogador, com o que esta chamada definiu. Não diz se o alvo está perto o bastante para ser visto. Um jogador fora da lista Tab por causa de um objeto `tab_list` conta como `unlisted`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 646 | 1.177 | region, server, live | `virtual` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_view(uint64_t ctx, uint64_t player, uint64_t target, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador dono do cliente, nesta região. |
| `target` | `u64` | O handle de um jogador ou de uma entidade, como em `player_set_view`. |

Resultado: `u32`. O `PlayerView` que o jogador recebe nos bits 0 a 7 e o deste plugin nos bits 8 a 15. Ignore os outros bits.

## player_set_list_order

Define a posição de um jogador na lista Tab de todos, após uma chamada bem-sucedida. Números maiores vêm primeiro e todos começam em 0. Dura até ser definida de novo, o jogador sair ou o plugin parar ou ser recarregado. Se dois plugins a definirem, vale a última.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 647 | 1.177 | region, server, live | `virtual` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_list_order(uint64_t ctx, uint64_t player, int32_t order);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `order` | `i32` | A ordem, no mínimo 0. 0 também encerra a ordem deste plugin. |

Retorna 0 se a operação for bem-sucedida.

## player_list_order

Lê a ordem de um jogador na lista Tab, com o que esta chamada definiu.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 648 | 1.177 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_list_order(uint64_t ctx, uint64_t player, int32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |

Resultado: `i32`. A ordem, 0 a menos que um plugin tenha definido outra.

## player_show_blocks

Mostra a um jogador, uma única vez, outros blocos no lugar dos reais. Nada muda para o servidor nem para os demais. Cada um permanece até o cliente do jogador receber esse bloco de novo, como quando ele muda, o jogador o usa, o chunk é reenviado ou o jogador fica em pé sobre ele sem que haja algo ali de verdade. Quebrar um onde não há nada de verdade só o remove por um instante. Um bloco falso de um objeto no mesmo lugar continua por cima. Omite blocos acima ou abaixo do mundo e em chunks que o cliente não tem. Devolve `bad_argument` para mais de 4096 blocos, bytes que não formam linhas completas, um estado que não existe ou uma posição fora dos limites do mundo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 649 | 1.177 | region, server, live | `virtual` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_show_blocks(uint64_t ctx, uint64_t player, const uint8_t* blocks_ptr, size_t blocks_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `blocks` | `bytes` | Uma linha de 16 bytes por bloco, little-endian: X, Y e Z como `i32` e depois o estado do bloco como `u32`, ou 0xFFFFFFFF para o que o jogador veria ali sem esta chamada. De duas linhas para o mesmo lugar, vale a última. |

Retorna 0 se a operação for bem-sucedida.

## player_show_block_entity

Mostra a um jogador, uma única vez, outros dados em uma entidade de bloco, como o texto de uma placa. O cliente os ignora se não combinarem com o bloco que ele tem ali, então mostre o bloco antes. Só são enviados os campos que os clientes normalmente recebem. Eles duram até o cliente receber outros dados ou outro bloco ali, ou o jogador quebrá-lo. São omitidos onde um bloco de `player_show_blocks` seria omitido ou onde há um bloco falso de um objeto. Devolve `bad_argument` para um tipo do qual os clientes não recebem nada, como um baú, ou uma posição fora dos limites do mundo, e `bad_layout` para bytes que não são uma única tag NBT.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 650 | 1.177 | region, server, live | `virtual` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_show_block_entity(uint64_t ctx, uint64_t player, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Onde o bloco está, no mundo do jogador. |
| `nbt` | `bytes` | Os dados como composto NBT, no formato que `block_entity_nbt_read` devolve. O `id` é o tipo. |

Retorna 0 se a operação for bem-sucedida.

## player_show_destroy_progress

Mostra a um jogador, uma única vez, rachaduras em um bloco, como se algo o estivesse quebrando. O cliente as remove após 20 segundos se não as receber de novo, e as mostra em um só bloco por vez para cada causador ou número. Não faz nada acima ou abaixo do mundo nem em um chunk que o cliente não tem. Devolve `bad_argument` para um progresso fora de -1 a 9 ou uma posição fora dos limites do mundo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 651 | 1.177 | region, server, live | `virtual` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_show_destroy_progress(uint64_t ctx, uint64_t player, uint64_t breaker, int32_t number, const uint8_t* pos_ptr, size_t pos_len, int32_t progress);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `breaker` | [`handle:entity`](README.md#handles) | Quem parece quebrá-lo, nesta região, ou valor nulo para usar `number`. Pode ser um identificador nulo. |
| `number` | `i32` | De quem são as rachaduras quando não se indica quem quebra o bloco: um número do próprio plugin abaixo de 0, ou o ID de rede de uma entidade. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Onde o bloco está, no mundo do jogador. |
| `progress` | `i32` | De 0 a 9, ou -1 para removê-las. |

Retorna 0 se a operação for bem-sucedida.

## player_show_equipment

Mostra a um jogador, uma única vez, outro equipamento em uma entidade viva. A entidade mantém o que tem. Um slot continua assim até mudar o que há nele de verdade ou o cliente do jogador perder a entidade de vista. Não faz nada se o cliente não tem a entidade. Devolve `bad_argument` para algo que não é uma entidade viva, um slot desconhecido ou uma pilha que não pode ser lida, `bad_layout` para bytes que não são uma única tag NBT, `stale_handle` para um observador que saiu ou está morto, e `out_of_region` se a entidade ou o observador está fora da região.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 652 | 1.177 | region, server, live | `virtual` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_show_equipment(uint64_t ctx, uint64_t player, uint64_t entity, const uint8_t* equipment_ptr, size_t equipment_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O observador, nesta região. |
| `entity` | [`handle:entity`](README.md#handles) | De quem é o equipamento, nesta região. Pode ser o próprio observador. |
| `equipment` | `bytes` | Um composto de pilhas no formato que `item_make` devolve, por slot: `mainhand`, `offhand`, `head`, `chest`, `legs`, `feet`, `body` e `saddle`. Um composto vazio mostra o slot vazio, e um slot omitido fica como está. Sem nenhum slot, mostra de novo o que a entidade tem de verdade. |

Retorna 0 se a operação for bem-sucedida.

## player_show_effect

Mostra a um jogador, uma única vez, um efeito de status em uma entidade viva, sem aplicá-lo. O cliente não remove um efeito quando o tempo dele acaba, então mostre que ele sumiu quando terminar. Não faz nada se o cliente não tem a entidade. Devolve `bad_argument` para algo que não é uma entidade viva ou um número fora do intervalo, `bad_handle` para algo que não é um efeito de status, `stale_handle` para um observador que saiu ou está morto, e `out_of_region` se a entidade ou o observador está fora da região.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 653 | 1.177 | region, server, live | `virtual` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_show_effect(uint64_t ctx, uint64_t player, uint64_t entity, uint64_t effect, int32_t duration, int32_t amplifier, uint32_t flags);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O observador, nesta região. |
| `entity` | [`handle:entity`](README.md#handles) | Quem parece tê-lo, nesta região. Pode ser o próprio observador. |
| `effect` | [`handle:registry_entry`](README.md#handles) | O efeito de status. |
| `duration` | `i32` | A duração em ticks, no mínimo 1, -1 para não ter fim, ou 0 para mostrar que o efeito sumiu. |
| `amplifier` | `i32` | O nível menos um, de 0 a 255. |
| `flags` | `u32` | Bits aceitos: 1 ambiente, 2 exibe partículas, 4 exibe ícone. Nenhum outro bit é aceito. |

Retorna 0 se a operação for bem-sucedida.

## player_show_entity_event

Reproduz para um jogador, uma única vez, um evento de uma entidade, como 35 para o uso de um totem. Nada acontece no servidor. Não faz nada se o cliente não tem a entidade. Devolve `bad_argument` para um número acima de 127, para 21 em algo que não seja um guardião e para 63 em algo que não seja um farejador, pois o cliente perderia a conexão, `stale_handle` para um observador que saiu ou está morto, e `out_of_region` se a entidade ou o observador está fora da região.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 654 | 1.177 | region, server, live | `virtual` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_show_entity_event(uint64_t ctx, uint64_t player, uint64_t entity, uint32_t event);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O observador, nesta região. |
| `entity` | [`handle:entity`](README.md#handles) | De quem é o evento, nesta região. Pode ser o próprio observador. |
| `event` | `u32` | O número do evento, de 0 a 127. |

Retorna 0 se a operação for bem-sucedida.
