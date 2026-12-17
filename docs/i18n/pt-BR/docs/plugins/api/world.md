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

Cria ou carrega um mundo durante a execução. O identificador retornado começa pendente. Consulte seu estado com `world_open_state`. O mundo é publicado na primeira barreira de tick após a abertura bem-sucedida.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 53 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O ID da nova dimensão no namespace do plugin. |
| `settings` | `bytes` | Um composto NBT: `dimension_type` e `generator` como strings (`generator` é um ID de configuração de ruído do jogo base), `seed` como inteiro longo e `storage` como string opcional (o padrão é `anvil`, o único armazenamento compatível). |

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

## terrain_top_y

Lê uma coluna do mapa de altura de um chunk completo de um mundo publicado, inclusive fora da região da chamada. Retorna `pending` se o chunk não estiver completo. Não carrega terreno nem aceita mapas de altura de geração.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 173 | 1.0 | region, global | nenhuma | `core` | independente da versão do protocolo |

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

Enfileira um ticket temporário de carregamento para um chunk de destino após uma chamada bem-sucedida. É aplicado em um tick posterior sem mover o jogador. Consulte `terrain_top_y` ou `terrain_block_get` para saber se o chunk está pronto. Retorna `budget_exceeded` se já houver 16 tickets pendentes ou ativos no servidor.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 174 | 1.0 | region, global | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_terrain_request(uint64_t ctx, uint64_t world, int32_t x, int32_t z);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo de destino. |
| `x` | `i32` | X do bloco, dentro dos limites do mundo. |
| `z` | `i32` | Z do bloco, dentro dos limites do mundo. |

Retorna 0 se a operação for bem-sucedida.
