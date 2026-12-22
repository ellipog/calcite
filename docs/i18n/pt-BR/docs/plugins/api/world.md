---
title: Mundos
description: Funções de calcite_v1 do grupo de mundos.
---

# Mundos

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Mundos, mapas de altura, sons, partículas e mundos criados em tempo de execução.

## world_by_name

Obtém um mundo carregado pelo ID de sua dimensão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | A dimensão, como `minecraft:the_nether`. |

Resultado: [`handle:world`](README.md#handles). O mundo.

## world_name

O ID de dimensão de um mundo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 52 | 1.0 | region, global, worldgen | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_name(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |

Resultado: `str`. O identificador.

## world_create

Cria ou carrega um mundo durante a execução. O identificador retornado começa pendente. Consulte seu estado com `world_open_state`. O mundo é publicado na primeira barreira de tick após a abertura bem-sucedida. O mundo pode continuar pendente após o próximo tick enquanto a abertura é preparada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 53 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O ID da nova dimensão no namespace do plugin. |
| `settings` | `bytes` | Um composto NBT: strings `dimension_type` e `generator` (ID de configurações de ruído do jogo base), inteiro longo `seed`, string opcional `storage` (`anvil` por padrão, ou o nome da `storage_claim` de um plugin) e string opcional `source` (nome do modelo Anvil, usado somente com `anvil` e se o destino não existir). |

Resultado: [`handle:world`](README.md#handles). O mundo pendente.

## world_unload

Enfileira o descarregamento de um mundo criado pelo plugin na barreira de tick e retorna `pending`. Repita a chamada para consultar o resultado. `conflict` significa que o mundo está ocupado ou em uso; o plugin pode teleportar os jogadores para fora e tentar novamente. Nenhum jogador é movido, e o descarregamento só é concluído após a gravação durável dos dados.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_unload(uint64_t ctx, uint64_t world, uint32_t save);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `save` | `bool` | Deve ser `true`; descarregar sem salvar não é permitido. |

Retorna 0 se a operação for bem-sucedida.

## world_top_y

Obtém o topo de uma coluna por um dos mapas de altura do jogo base, lendo o mundo durante a chamada como `block_get`. Um chunk guarda quatro mapas, então `world_surface_wg` e `ocean_floor_wg`, que só existem durante a geração, retornam `bad_argument`. Retorna `out_of_region` para outro mundo ou uma coluna fora da região, `not_found` se o chunk não estiver totalmente carregado e `wrong_phase` em uma chamada de provedor de permissões.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 55 | 1.0 | region | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | A coordenada X do bloco nesta região. |
| `z` | `i32` | A coordenada Z do bloco nesta região. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | O mapa de altura. |

Resultado: `i32`. A coordenada Y acima do bloco correspondente mais alto.

## world_play_sound

Reproduz um som no mundo da região que faz a chamada, para os jogadores dentro do alcance do jogo base. A posição deve estar nessa região.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 56 | 1.0 | region | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_play_sound(uint64_t ctx, uint64_t world, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `sound` | [`handle:registry_entry`](README.md#handles) | O evento de som. |
| `at` | [`layout:Vec3`](types.md#vec3) | A posição do som. |
| `volume` | `f32` | O volume, com 1 como valor normal. |
| `pitch` | `f32` | O tom, com 1 como valor normal. |

Retorna 0 se a operação for bem-sucedida.

## world_particles

Mostra partículas no alcance normal de 32 blocos do jogo base. A posição deve estar na região que faz a chamada. Tipos de partícula que exigem opções retornam `unsupported`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 57 | 1.0 | region | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_particles(uint64_t ctx, uint64_t world, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `particle` | [`handle:registry_entry`](README.md#handles) | O tipo de partícula. |
| `at` | [`layout:Vec3`](types.md#vec3) | O centro. |
| `spread` | [`layout:Vec3`](types.md#vec3) | A dispersão ao longo de cada eixo. |
| `count` | `i32` | A quantidade de partículas. |
| `speed` | `f32` | A velocidade das partículas. |

Retorna 0 se a operação for bem-sucedida.

## world_open_state

Informa se o mundo solicitado está pendente, publicado ou se sua abertura falhou. Um mundo pendente ou cuja abertura falhou não pode ser consultado pelo nome.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 170 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_open_state(uint64_t ctx, uint64_t world, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Identificador retornado por `world_create`. |

Resultado: [`enum:WorldOpenState`](types.md#worldopenstate). Resultado na última barreira de tick.

## world_border

Lê a borda real de um mundo carregado, incluindo mudanças enfileiradas nesta chamada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 190 | 1.1 | global | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_border(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |

Resultado: [`layout:WorldBorderState`](types.md#worldborderstate). O estado da borda.

## world_set_border_size

Enfileira uma mudança no diâmetro da borda real para aplicação na barreira do tick após uma chamada bem-sucedida.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 191 | 1.1 | global | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_set_border_size(uint64_t ctx, uint64_t world, double diameter, int32_t ticks);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |
| `diameter` | `f64` | Diâmetro alvo em blocos, de 1 a 59999968. |
| `ticks` | `i32` | Duração em ticks, ou zero para uma mudança imediata. |

Retorna 0 se a operação for bem-sucedida.

## world_set_border_center

Enfileira uma mudança no centro da borda real para aplicação na barreira do tick após uma chamada bem-sucedida.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 192 | 1.1 | global | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_set_border_center(uint64_t ctx, uint64_t world, double x, double z);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |
| `x` | `f64` | Centro X em blocos, entre -29999984 e 29999984. |
| `z` | `f64` | Centro Z em blocos, entre -29999984 e 29999984. |

Retorna 0 se a operação for bem-sucedida.

## world_set_pvp

Enfileira a opção de combate entre jogadores no mundo selecionado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 193 | 1.1 | global | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_set_pvp(uint64_t ctx, uint64_t world, uint32_t enabled);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |
| `enabled` | `bool` | Se está ativado. |

Retorna 0 se a operação for bem-sucedida.

## world_set_spawning

Enfileira a opção de surgimento de criaturas no mundo selecionado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 194 | 1.1 | global | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_set_spawning(uint64_t ctx, uint64_t world, uint32_t enabled);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |
| `enabled` | `bool` | Se está ativado. |

Retorna 0 se a operação for bem-sucedida.

## world_set_difficulty

Define a dificuldade do mundo selecionado. Aplicado na barreira do tick.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 195 | 1.1 | global | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_set_difficulty(uint64_t ctx, uint64_t world, int32_t difficulty);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |
| `difficulty` | `i32` | 0 pacífico, 1 fácil, 2 normal ou 3 difícil. |

Retorna 0 se a operação for bem-sucedida.

## world_set_time

Define o relógio padrão do mundo selecionado. Aplicado na barreira do tick.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 196 | 1.1 | global | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_set_time(uint64_t ctx, uint64_t world, int32_t ticks);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |
| `ticks` | `i32` | Ticks decorridos não negativos. |

Retorna 0 se a operação for bem-sucedida.

## world_set_weather

Define o clima do mundo selecionado. Aplicado na barreira do tick.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 197 | 1.1 | global | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_set_weather(uint64_t ctx, uint64_t world, int32_t weather, int32_t ticks);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |
| `weather` | `i32` | 0 limpo, 1 chuva ou 2 tempestade. |
| `ticks` | `i32` | Duração positiva em ticks. |

Retorna 0 se a operação for bem-sucedida.

## world_snapshot

Descarrega um mundo Anvil dinâmico vazio com uma gravação durável e substitui seu único snapshot fora do tick. Repita a chamada após `pending`. Reabra o mundo pelo nome após a conclusão. Retorna `unsupported` enquanto `rescue-journal` estiver ativado, que é o padrão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 199 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_snapshot(uint64_t ctx, uint64_t world);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo Anvil dinâmico do plugin. |

Retorna 0 se a operação for bem-sucedida.

## world_rollback

Descarrega um mundo Anvil dinâmico vazio e restaura seu snapshot fora do tick. Repita a chamada após `pending`. Reabra o mundo pelo nome após a conclusão. Retorna `unsupported` enquanto `rescue-journal` estiver ativado, que é o padrão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 200 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_rollback(uint64_t ctx, uint64_t world);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo Anvil dinâmico do plugin. |

Retorna 0 se a operação for bem-sucedida.

## world_delete

Descarrega e exclui um mundo Anvil dinâmico vazio e seu snapshot fora do tick. Repita a chamada após `pending`. O modelo não é alterado. Retorna `unsupported` enquanto `rescue-journal` estiver ativado, que é o padrão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 201 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_delete(uint64_t ctx, uint64_t world);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo Anvil dinâmico do plugin. |

Retorna 0 se a operação for bem-sucedida.

## terrain_top_y

Lê uma coluna do mapa de altura de um chunk completo de um mundo publicado, inclusive fora da região da chamada. Retorna `pending` se o chunk não estiver completo. Não carrega terreno nem aceita mapas de altura de geração.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 225 | 1.5 | region, global | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_terrain_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo de destino. |
| `x` | `i32` | X do bloco, dentro dos limites do mundo. |
| `z` | `i32` | Z do bloco, dentro dos limites do mundo. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | O mapa de altura atual. |

Resultado: `i32`. O Y acima do bloco mais alto que atende ao critério.

## terrain_request

Enfileira um ticket temporário de carregamento para um chunk de destino após uma chamada bem-sucedida. É aplicado em um tick posterior sem mover o jogador. Consulte `terrain_top_y` ou `terrain_block_get` para saber se o chunk está pronto. Retorna `budget_exceeded` quando o total de tickets pendentes e ativos do servidor atinge o limite de `plugin-terrain-tickets`, cujo padrão é 16.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 226 | 1.5 | region, global | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_terrain_request(uint64_t ctx, uint64_t world, int32_t x, int32_t z);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo de destino. |
| `x` | `i32` | X do bloco, dentro dos limites do mundo. |
| `z` | `i32` | Z do bloco, dentro dos limites do mundo. |

Retorna 0 se a operação for bem-sucedida.

## world_restore

Enfileira uma restauração condicional de blocos, itens no chão e slots de jogadores relacionados. Também requer `action_audit` e uma inscrição em `world_restore_result`. No início do próximo tick, o servidor compara com o mundo cada bloco, item e slot esperado pelo plano e então altera tudo ou nada. Retorna `conflict` para um plano que deixaria mais de algum item do que encontra, `bad_argument` para um plano malformado ou flags que deixariam um contêiner derrubar o conteúdo, `out_of_region` para um bloco fora da região que faz a chamada, `budget_exceeded` acima de 4.096 entradas ou 1 MiB em uma chamada ou com 256 restaurações já esperando, e `wrong_phase` onde `block_set` também retornaria.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 230 | 1.5 | region | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_restore(uint64_t ctx, uint64_t world, const uint8_t* plan_ptr, size_t plan_len, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo da região que faz a chamada. |
| `plan` | `bytes` | O plano como um composto NBT. Veja o guia de mundos e blocos. |

Resultado: `i64`. Um número de solicitação local ao plugin. Só `world_restore_result` informa se algo mudou.
