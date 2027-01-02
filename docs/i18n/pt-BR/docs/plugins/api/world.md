---
title: Mundos
description: Crie, copie, salve e restaure mundos, defina hora, clima, borda e dificuldade e reproduza sons e partículas.
---

# Mundos

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Mundos, mapas de altura, sons, partículas e mundos criados em tempo de execução.

## world_by_name

Obtém um mundo carregado pelo ID de sua dimensão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | A dimensão, como `minecraft:the_nether`. |

Resultado: [`handle:world`](README.md#handles). O mundo.

## world_name

O ID de dimensão de um mundo. Um mundo fechado ainda o tem no seu `world_unload` e no `player_change_world` dos jogadores que tiveram de sair dele.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 52 | 1.0 | region, global, worldgen, server, live | nenhuma | `core` | independente da versão do protocolo |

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
| 53 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O ID da nova dimensão no namespace do plugin. |
| `settings` | `bytes` | Um composto NBT: strings `dimension_type` e `generator` (ID de configurações de ruído do jogo base ou `minecraft:flat`), inteiro longo `seed`, string opcional `storage` (`anvil` por padrão, ou o nome da `storage_claim` de um plugin) e string opcional `source` (nome do modelo Anvil, usado somente com `anvil` e se o destino não existir). Desde a API 1.11, a string `like` pode nomear um mundo carregado no lugar de `dimension_type`, `generator` e `seed`. O mundo novo é então gerado como ele, sem revelar a semente ao plugin. A partir da API 1.186, `source_area`, um array de inteiros com o menor x e z e o maior x e z em blocos, copia só os arquivos de região do modelo que têm algum bloco dessa área. O resto é gerado, e os chunks forçados do modelo ficam de fora. É ignorado quando o mundo já existe, assim como `source`. A partir da API 1.188, a string opcional `snapshot` copia um snapshot para um novo mundo Anvil no mesmo namespace com configurações compatíveis e sem pins de provedor (como `vault:arena`); hosts mais antigos ignoram esse campo. Para `minecraft:flat`, forneça `flat` com `biome` e `layers`. Com ruído, `biome` fixa o bioma. Ambos aceitam `structures` (`0b` ou `1b`). Omita essas opções com `like` e mantenha os mesmos valores ao reabrir o mundo. |

Resultado: [`handle:world`](README.md#handles). O mundo pendente.

## world_unload

Enfileira o descarregamento de um mundo criado pelo plugin na barreira de tick e retorna `pending`. Repita a chamada para consultar o resultado. `conflict` significa que o mundo está ocupado ou em uso; o plugin pode teleportar os jogadores para fora e tentar novamente. Nenhum jogador é movido, e o descarregamento só é concluído após a gravação durável dos dados.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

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
| 55 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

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
| 56 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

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

Mostra partículas no alcance normal de 32 blocos do jogo base. A posição deve estar na região que faz a chamada. Tipos de partícula com opções retornam `unsupported`: mostre-os com `particle_show`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 57 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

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
| 170 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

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
| 190 | 1.1 | global, server, live | nenhuma | `core` | independente da versão do protocolo |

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
| 191 | 1.1 | global, server, live | `world_write` | `core` | independente da versão do protocolo |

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
| 192 | 1.1 | global, server, live | `world_write` | `core` | independente da versão do protocolo |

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
| 193 | 1.1 | global, server, live | `world_write` | `core` | independente da versão do protocolo |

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
| 194 | 1.1 | global, server, live | `world_write` | `core` | independente da versão do protocolo |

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
| 195 | 1.1 | global, server, live | `world_write` | `core` | independente da versão do protocolo |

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
| 196 | 1.1 | global, server, live | `world_write` | `core` | independente da versão do protocolo |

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
| 197 | 1.1 | global, server, live | `world_write` | `core` | independente da versão do protocolo |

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

Descarrega um mundo Anvil dinâmico vazio com uma gravação durável e substitui seu único snapshot fora do tick. Repita a chamada após `pending`. Reabra o mundo pelo nome após a conclusão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 199 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_snapshot(uint64_t ctx, uint64_t world);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo Anvil dinâmico do plugin. |

Retorna 0 se a operação for bem-sucedida.

## world_rollback

Descarrega um mundo Anvil dinâmico vazio e restaura seu snapshot fora do tick. Repita a chamada após `pending`. Reabra o mundo pelo nome após a conclusão. Após `io_error`, os arquivos do mundo continuam como estavam.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 200 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_rollback(uint64_t ctx, uint64_t world);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo Anvil dinâmico do plugin. |

Retorna 0 se a operação for bem-sucedida.

## world_delete

Descarrega e exclui um mundo Anvil dinâmico vazio e seu snapshot fora do tick. Repita a chamada após `pending`. O modelo não é alterado. Após `io_error`, os arquivos do mundo continuam como estavam.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 201 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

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
| 225 | 1.5 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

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
| 226 | 1.5 | region, global, server, live | `world_write` | `core` | independente da versão do protocolo |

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
| 230 | 1.5 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_restore(uint64_t ctx, uint64_t world, const uint8_t* plan_ptr, size_t plan_len, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo da região que faz a chamada. |
| `plan` | `bytes` | O plano como um composto NBT. Veja o guia de mundos e blocos. |

Resultado: `i64`. Um número de solicitação local ao plugin. Só `world_restore_result` informa se algo mudou.

## world_changes_watch

Define o que este plugin observa das mudanças de um mundo. Enquanto algum plugin observa, o servidor guarda toda mudança de bloco e, se pedido, do conteúdo de recipientes e outras entidades de bloco e do que acontece com cada item solto, seja qual for a origem, na ordem em que aconteceu. Começa no próximo tick, substitui o que o plugin observava ali, é mantido numa recarga e termina quando o plugin é descarregado ou desativado. Leia as mudanças com `world_changes_read`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 258 | 1.11 | region, global, server, live | `action_audit` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_changes_watch(uint64_t ctx, uint64_t world, uint32_t kinds);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `kinds` | `u32` | 1 para blocos, mais 2 para slots de recipientes e dados de entidades de bloco, 4 para itens soltos e 8 para molduras, quadros, suportes de armadura, barcos, carrinhos e cristais do End, ou 0 para parar. A partir da API 1.42, some 16 para cada slot do que guardam molduras, suportes de armadura, barcos com baú, carrinhos com baú e com funil e baús de ender, o que inclui 8. Um servidor mais antigo recusa 16 com `bad_argument`. |

Retorna 0 se a operação for bem-sucedida.

## world_changes_read

Lê uma página das mudanças guardadas de um mundo observado, da mais antiga para a mais nova, sem consumi-las para outros plugins. Pedir mudanças a partir de um número indica que este plugin terminou com as anteriores; o servidor as esquece quando todos os plugins que observam o mundo terminaram com elas. Guarda no máximo 262.144 mudanças ou 32 MiB de dados e descarta as mais antigas além disso, que a página conta como perdidas. Um registro novo começa quando o servidor inicia, quando o mundo é carregado de novo e quando um plugin começa a observar um mundo que nenhum observava. Um número de um registro anterior dá uma página a partir da mudança mais antiga guardada e 9.223.372.036.854.775.807 perdidas, pois ninguém contou o que mudou nesse meio-tempo. Retorna `not_found` para um mundo que este plugin ainda não observa e `wrong_phase` numa chamada que não pode ler o mundo. Uma página também traz os tipos de mudança que só outro plugin pediu, e servidores futuros podem acrescentar outros, então ignore os que você não conhece.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 259 | 1.11 | region, global, server, live | `action_audit` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_changes_read(uint64_t ctx, uint64_t world, int64_t from, int32_t most, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `from` | `i64` | O número da primeira mudança a ler, vindo da última página, ou 0 para a mais antiga guardada, sem nada perdido. |
| `most` | `i32` | O máximo de mudanças a ler, de 1 a 16.384. Uma página tem no máximo 1 MiB, ou uma única mudança maior. |

Resultado: `bytes`. Em little-endian: o número `i64` de onde continuar, o número `i64` da primeira mudança da página, a quantidade perdida (`i64`), a que ainda espera (`i64`) e as quantidades `i32` de mudanças e de causas. Cada mudança tem 56 bytes: tempo de jogo `i64`, x, y, z `i32`, estados de bloco antigo e novo `u32`, slot `i32` ou -1, tipo `i32` (0 um bloco, 1 dados de uma entidade de bloco, 2 um slot, 3 um item solto no mundo, 4 pego por um jogador, criatura ou funil, 5 unido a outro, 6 perdido, 7 uma moldura, quadro, suporte de armadura, barco, carrinho ou cristal do End colocado, 8 um que sumiu, 9 um slot do que uma entidade ou um baú de ender guarda), índice `i32` da causa, tamanhos `i32` dos dados antes e depois, e 8 bytes zero. Cada causa é a causa `i32`, sinalizadores `i32` (1 tem autor, 2 tem lugar), o UUID do autor em dois `i64`, x, y, z `i32` de origem e depois o tipo da entidade e o ID do plugin, cada um com tamanho `i32` e UTF-8. Em seguida vêm, em ordem, os dados de cada mudança antes e depois, como NBT. Em um item, os dados de depois são a pilha, e os de antes, dois UUIDs, cada um em dois `i64`: primeiro o dele e depois o do jogador ou da criatura que o arremessou no tipo 3 e o do item a que se uniu no tipo 5, ou zeros. As causas são as de `world_guards_set`, além de 0 outra coisa, 1 um jogador, 2 um plugin, 3 um comando, com o jogador que o executou como autor, 19 um funil, 28 redstone, 29 um portal e 30 um item que ficou tempo demais no chão. Os tipos 7 e 8 dão o UUID da entidade como o de um item e, como dados de depois, os da entidade. O tipo 9 tem como dados de antes o UUID de quem guarda em dois `i64`, o tipo de entidade dele como tamanho `i32` e UTF-8, e depois a pilha como NBT, vazia para nenhuma, e como dados de depois a pilha. Quem guarda um baú de ender é o jogador dele, onde ele estiver, como `minecraft:player`. Uma moldura tem o slot 0, e seus estados de bloco dizem o quanto o item estava e está girado, de 0 a 7. Os slots de um suporte de armadura são 0 mão principal, 1 mão secundária, 2 pés, 3 pernas, 4 peito e 5 cabeça. Com 16 pedido, o que uma entidade guardava ao quebrar está nos dados do seu tipo 8 e não tem mudanças próprias.

## world_guards_set

Substitui as caixas de um mundo que este plugin protege. O servidor recusa sozinho o que uma caixa nega, sem chamar o plugin, em todas as threads que processam o mundo, e continua recusando se o plugin for desativado por uma falha ou pelo orçamento. As caixas valem do próximo tick até serem substituídas ou o plugin ser descarregado. Uma recarga as mantém, e um reinício também: são salvas com o mundo e valem antes do primeiro tick dele. As de um plugin ausente esperam por ele. Entre as caixas de um plugin decide a de maior prioridade que diz algo sobre uma causa, e no empate vence a recusa; nenhuma caixa permite o que a de outro plugin recusa. As causas possíveis são 2 o que outro plugin muda, 3 o que um comando muda, 4 TNT, 5 creepers, 6 bolas de fogo, 7 o wither, 8 outras explosões, 9 fogo se espalhando, 10 fogo consumindo blocos, 11 lava ateando fogo, 12 raios, 13 água, 14 lava, 15 lava ou água virando pedra ou gelo, 16 pistões, 17 blocos caindo, 18 ejetores, 20 criaturas, 21 crescimento, também com farinha de osso, 22 grama, cogumelos e sculk se espalhando, 23 folhas, corais, grama e nílio morrendo, 24 neve e gelo se formando, 25 neve e gelo derretendo, 26 terra arada secando e 27 cobre oxidando. O código 29 controla a ativação de um portal do Nether pelo fogo. Uma proibição em qualquer ponto dentro da moldura impede a ativação do portal inteiro. O fogo é a origem. Outras quatro não são mudanças de bloco: 32 um jogador ferindo outro se qualquer um estiver na caixa, 33 criaturas surgindo sozinhas ou de um gerador, 34 qualquer dano a um jogador e 35 molduras, quadros, suportes de armadura, veículos e cristais do End atingidos por um projétil, uma criatura ou uma explosão. As demais são ações de jogadores, que uma caixa recusa a todos menos aos seus membros: 36 quebrar blocos, objetos pendurados, suportes e veículos, 37 colocá-los ou alterá-los, 38 usar portas, botões, alavancas, camas e bancadas, 39 abrir o que guarda itens, embora o livro de um atril possa ser lido, 40 usar criaturas e veículos, 41 ferir animais, 42 ferir monstros, 43 pisotear terra arada, ovos de tartaruga e gelo, 44 placas de pressão, linhas de tropeço e gotejafolhas grandes, 45 entrar na caixa e 46 sair dela, a pé, montado, por um portal ou movido por outro plugin, 47 soltar itens, 48 pegá-los e 49 uma pérola do Ender ou fruta do coro de lá ou para lá. Também 53, chegar à caixa pelo teletransporte de um comando, ao entrar no servidor ou ao renascer. Quem fosse entrar ou renascer ali vai para o ponto de surgimento do mundo, mesmo que uma caixa também recuse isso. O disparo de um jogador contra um bloco conta como ato dele, mesmo depois que ele sai, e também a passagem da montaria ou do veículo dele por algo de 44. O disparo de um ejetor ou de uma criatura e um item solto não são de ninguém. Os membros também ficam livres de 2 e 3, e nenhuma caixa impede o seu próprio plugin. As últimas são 50 um jogador ferido por uma queda, 51 um jogador ferido por uma criatura, 52 monstros surgindo onde outras criaturas podem, 54 curar-se com comida ou no pacífico e 55 ficar com fome, estas duas também para os membros. Tanto 2 quanto 3 incluem adicionar, mover, ferir e remover entidades que não sejam jogadores, e mudar os dados e itens delas. Uma explosão recusada por uma caixa também poupa as molduras, quadros, suportes, veículos e itens soltos nela. Em uma caixa com uma lista de tipos, tudo o que ela diz vale só para eles, ou para todos menos eles, e o resto fica para as caixas de prioridade menor. Ela pode nomear de 4 a 8, julgadas pela entidade que explode, embora uma cama ou uma âncora de renascimento não a tenham; 20, pela criatura; 21, 22, 23 e 25, pelo bloco que cresce, se espalha, morre ou derrete, ou pelo que o lugar dele vira; 24, pelo que se forma; 33 e 52, pela criatura; 35 e de 40 a 42, pela entidade; 36, pelo bloco ou pela entidade que é quebrada; 37, pelo bloco colocado ou alterado, pela entidade colocada ou alterada, ou pelo item usado quando ele participa, o que não acontece ao ajustar um repetidor, colher bagas ou girar o que está em uma moldura; 38, 39, 43 e 44, pelo bloco ou pela entidade que é aberta; e 49, pelo item. Um nome vale em todos os registros que o têm, um que não está em nenhum não trata de nada, e uma tag é o que ela contém no momento, também depois de `/reload`. Caixas com o mesmo número são um só lugar para o que vem de fora. Retorna `bad_argument` para uma caixa malformada, uma mensagem longa demais para ser mostrada ou listas mais longas do que o permitido, e para qualquer outra causa ou uma que não trate de nenhum tipo em uma caixa com uma lista de tipos. Uma mensagem que é um componente de texto falha como em `player_send`: com `bad_layout` se os bytes não forem NBT, `bad_argument` se ela não for um componente e `wrong_phase` antes que o servidor possa lê-la.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 260 | 1.11 | region, global, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_guards_set(uint64_t ctx, uint64_t world, const uint8_t* boxes_ptr, size_t boxes_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `boxes` | `bytes` | Em little-endian, no máximo 65.536 caixas e 8 MiB, ou nada para não proteger nada. Primeiro, as quantidades `u32` de caixas, grupos, cantos e mensagens, o grupo `u32` que nenhuma caixa recusa e a quantidade `u32` de listas. Depois, 80 bytes por caixa: x, y, z mínimos `i32`; x, y, z máximos `i32`, ambos dentro da caixa; a prioridade `i32`; o grupo `u32` dos seus membros; o índice `u32` do primeiro canto do polígono a que ela é recortada e a quantidade `u32` de cantos, de 3 a 1.024, ou 0 para a caixa inteira; a mensagem `u32` mostrada a um jogador recusado; a etiqueta `u32` que `player_boxes_changed` informa, ou 0; e três máscaras `u64` com um bit por causa, `1 << cause`: as negadas, as permitidas e as negadas só quando vêm de fora da caixa, que não podem ser 2, 3, nem 36 ou mais; a lista `u32` das criaturas de que tratam os seus 33 e 52, ou 0 para todas; a lista `u16` dos tipos de que trata tudo o que ela diz, uma das primeiras 4.096, mais 32.768 para todos menos esses, ou 0 para tudo; e o número `u16` das caixas com que ela forma um só lugar, ou 0. Esses dois últimos eram 4 bytes zero antes da 1.40. Em seguida, cada grupo: uma quantidade `u32`, 4 bytes zero e os UUIDs dos jogadores em dois `i64`; cada canto: x, z `i32`; cada mensagem: um tamanho `u32` e UTF-8, no máximo 65.535 bytes em Modified UTF-8, ou desde a 1.40, com o bit mais alto do tamanho ligado, no máximo 64 KiB do NBT de um componente de texto como `player_send` o recebe; e cada lista: uma quantidade `u32` e IDs escritos como as mensagens, de tipos de entidade para as criaturas, e de blocos, tipos de entidade e itens, ou as tags deles depois de um `#`, para os tipos. Use `types` para proteger as criaturas do próprio plugin contra ataques de jogadores. Como na versão 1.0, caixas sem `types` ainda protegem objetos com `pickable` contra golpes diretos e projéteis por meio de `ACT_BREAK` e `ACT_PLACED_HURT`. Tags e nomes como `:bat` só funcionam em `types`. A lista antiga `mobs` continua usando IDs de tipos de entidade apenas para o surgimento de criaturas. Só as listas usadas por `types` contam para o limite de 65.536 nomes por chamada, e cada lista compartilhada conta uma única vez. Grupos, mensagens e listas são contados a partir de 1, e 0 é nenhum. |

Retorna 0 se a operação for bem-sucedida.

## world_edit

Coloca na fila uma edição de qualquer número de blocos, biomas e entidades em qualquer lugar de um mundo. Começa no próximo tick, muda os blocos na ordem dada, no máximo `rate` por tick, carrega os chunks de que precisa ao chegar neles e continua mesmo se o plugin for descarregado. Os blocos substituídos não soltam nada, seja o que for que contenham. Um bloco que não é o esperado, ou que a caixa de outro plugin recusa, fica como está e conta como conflito. Acompanhe-a e obtenha as linhas que a desfazem com `world_edit_read`. As mudanças do servidor mostram o plugin e `actor` como causa. Uma edição em andamento quando o servidor para não é concluída depois, e uma cujas linhas de desfazer não cabem mais para ali. Ligue o bit 30 de `flags` para poder desfazer qualquer uma das duas até onde ela chegou. Uma edição com esse bit também para se o plugin dela for desligado. Se as linhas dela não cabem mais, ela espera até um minuto para o plugin continuar a leitura. Se a edição guarda linhas de desfazer e não consegue gravar o NBT de uma entidade de bloco, o bloco fica intacto e a edição conta uma falha. Só com o bit 30 ativado a edição também pula o bloco ou a entidade e conta uma falha se a linha de desfazer e o cabeçalho de página de 64 bytes juntos passarem de 1 MiB. Retorna `budget_exceeded` com 64 MiB de edições e linhas de desfazer deste plugin retidos no mundo, e `bad_argument` para linhas malformadas, um estado de bloco desconhecido ou uma altura fora do mundo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 261 | 1.11 | region, global, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_edit(uint64_t ctx, uint64_t world, uint32_t flags, int32_t rate, int64_t actor_most, int64_t actor_least, const uint8_t* rows_ptr, size_t rows_len, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `flags` | `u32` | Sinalizadores `BLOCK_UPDATE_*` para cada bloco, como em `block_set`. O bit 31 não guarda linhas de desfazer. O bit 30, a partir da API 1.31, permite que `world_edit_read` as dê enquanto a edição roda, e não pode ir junto com o bit 31. Um servidor mais antigo o recusa com `bad_argument`. |
| `rate` | `i32` | O máximo de blocos a mudar por tick, de 1 a 65.536. As edições de um mundo dividem 65.536. Cada oito blocos deixados como estavam contam como um. |
| `actor_most` | `i64` | A metade mais significativa do UUID do jogador para quem ela é feita, ou 0. |
| `actor_least` | `i64` | A metade menos significativa, ou 0. |
| `rows` | `bytes` | Os blocos, em little-endian: x, y, z `i32`, o estado `u32` esperado ali ou 0xFFFFFFFF para qualquer um, o estado `u32` a definir e depois o tamanho `i32` dos dados da entidade de bloco e esses dados como composto NBT. Um tamanho negativo indica outro tipo de linha: -1 define uma fileira de blocos, seguida da quantidade `i32` para leste; -2 define um bioma, cujo ID de registro é o estado, em tantas células de 4 por 4 por 4 para cima quanto diz o `i32` seguinte; -3 adiciona uma entidade, seguida do tamanho `i32` do seu NBT e do próprio NBT; e -4 remove uma entidade e tudo que a monta, exceto jogadores, seguida do seu UUID em dois `i64`. -6 define uma caixa: 12 e depois três tamanhos `i32`, para leste, para cima e para sul, de no máximo 268.435.456 blocos ao todo. Ela vai chunk por chunk e, em cada um, para leste, para sul e depois para cima. -7 nomeia um conjunto de estados e -8 uma mistura deles, para as linhas depois dela nesta chamada: um número de 0 a 63 como x, 0 como y e z, o tamanho `i32` do resto e depois 1 a 4.096 pares de `u32`. Os de um conjunto são o primeiro e o último estado de cada intervalo; seu estado esperado é 0 para esses ou 1 para todos menos esses, e seu estado é 0. Os de uma mistura são um estado e o quanto ele pesa, no mínimo 1 e 2.147.483.647 ao todo, e seu estado esperado e seu estado são a metade baixa e a metade alta de uma semente. Um bloco, uma linha ou uma caixa leva então 0xC0000000 mais o número de um conjunto como estado esperado, ou mais o de uma mistura como estado a definir, mas não com os dados de uma entidade de bloco. Um bloco que um conjunto deixa de fora é percorrido e não é um conflito. Uma mistura escolhe só pelo lugar do bloco e pela semente, do mesmo jeito em todas as versões. Nomear um conta para `rate` tantos blocos quantos pares ele tem. A partir da API 1.33, -9 define slots do contêiner que está ali e deixa os outros e o bloco, embora uma estante talhada, uma jukebox e um atril passem então a mostrar no estado o que guardam: 0 para o estado a definir, o tamanho `i32` do resto e depois, para cada um de 1 a 256 slots, nenhum deles repetido, o número `i32`, o tamanho `i32` da pilha esperada nele ou -1 para qualquer uma, o tamanho `i32` da pilha a colocar ali, e ambas como compostos NBT sem slot, como `world_changes_read` as dá, ou vazias para nenhuma. O slot -1 é o que a entidade de bloco guarda além de itens, como o texto de uma placa ou o disco de uma jukebox. Cada slot conta como um bloco. Uma tabela de loot no slot -1 falha, porque o loot tomaria o lugar de tudo o que o contêiner guarda. Um slot que não tem o esperado é um conflito, assim como todos eles quando não há entidade de bloco ali ou o loot ainda não foi sorteado, e um que não conservaria a pilha falha. Uma pilha não é um item criado nem perdido, então nenhum evento pergunta sobre ela. -5 posiciona as linhas depois dela, até o próximo -5: 0 como tamanho, e como estado esperado um `BlockMirror` e como estado um `BlockRotation`. Elas são espelhadas, depois giradas em torno do bloco em 0, 0, 0 e depois deslocadas por x, y e z. Isso vale também para os estados dos blocos e para as entidades, e uma entidade de cabeça para baixo continua em pé, exceto molduras e quadros. Os biomas vão para a célula onde cai o canto da deles. Um estado esperado é comparado como foi dado, e -4 não muda. Uma linha dessas pode vir além de 1 MiB. Um servidor mais antigo recusa com `bad_argument` uma edição com qualquer uma destas. |

Resultado: `i64`. O número da edição.

## world_edit_read

Informa até onde uma edição deste plugin chegou e, quando ela termina, as linhas que a desfazem, com o último bloco mudado primeiro. Passe essas linhas a `world_edit` para desfazê-la; cada uma espera o bloco que a edição deixou, então o que mudou depois fica. Uma edição colocada na fila com o bit 30 de `flags`, ou uma cópia com 4 em `kinds`, dá suas linhas também enquanto roda, na ordem em que as fez, então o que a desfaz são essas linhas da última à primeira. Uma linha nunca muda depois que pode ser lida, e as de um tick podem ser lidas a partir da fase de pacotes desse tick. Ler uma edição dessas a partir de um número acima de 0 diz que este plugin já tem as linhas anteriores, que o servidor esquece se a chamada der certo e que deixam de contar para os 64 MiB. Ler de antes da primeira linha ainda guardada não dá linhas, só o número a partir do qual continuar. Enquanto o servidor está pausado sem jogadores, uma edição dessas espera, porque nenhum plugin é chamado. Uma edição terminada é mantida por 12.000 ticks. Retorna `not_found` para qualquer outra edição e no tick em que ela entra na fila. Para uma cópia de `world_copy`, dá o que foi copiado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 262 | 1.11 | region, global, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_edit_read(uint64_t ctx, uint64_t world, int64_t edit, int64_t from, int32_t most, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `edit` | `i64` | O número da edição. |
| `from` | `i64` | Quantas linhas pular, vindo da última página, ou 0. |
| `most` | `i32` | O máximo de linhas de desfazer a ler, de 0 a 65.536. Uma página tem no máximo 1 MiB. Só as edições e cópias sem leitura durante a execução podem devolver uma linha maior sozinha. |

Resultado: `bytes`. Em little-endian: o estado `i32` (0 esperando, 1 em andamento, 2 concluída, 3 parada), a quantidade `u32` de conflitos que a caixa de outro plugin recusou, que para no seu máximo e vale 0 nos bytes 4 a 7, a menos que a edição tenha ativado o bit 30 (API 1.31 ou posterior), e, como `i64`, os blocos percorridos, o total, os mudados, os conflitos, os que falharam, quantas linhas pular da próxima vez e quantas existem ao todo, contando as esquecidas. Seguem as linhas de desfazer como `world_edit` as recebe.

## world_edit_end

Para uma edição deste plugin onde ela estiver no início do próximo tick, mantendo as linhas que desfazem o que foi feito, ou esquece uma já terminada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 263 | 1.11 | region, global, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_edit_end(uint64_t ctx, uint64_t world, int64_t edit);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `edit` | `i64` | O número da edição. |

Retorna 0 se a operação for bem-sucedida.

## world_copy

Coloca na fila a cópia de uma caixa em qualquer lugar de um mundo para linhas que `world_edit` aceita. Ela começa no próximo tick, lê no máximo `rate` blocos por tick e carrega os chunks necessários ao chegar a eles, um após o outro. Acompanhe-a com `world_edit_read`, que dá as linhas quando ela termina, começando pelo que foi copiado primeiro, e esqueça-a com `world_edit_end`. O que muda atrás dela enquanto avança não entra. Para colá-las em outro lugar, some o mesmo deslocamento à posição de cada linha ou, a partir da API 1.34, coloque antes delas uma linha -5, que também pode espelhá-las e girá-las. Uma cópia que ocuparia mais de 64 MiB junto com as edições deste plugin para ali, então leia uma maior enquanto ela roda, com 4 em `kinds`. Com 4 em `kinds`, a cópia para antes de uma linha que, junto com o cabeçalho de página de 64 bytes, passaria de 1 MiB. Retorna `budget_exceeded` para mais de 268.435.456 blocos ou sem espaço restante, e `bad_argument` para uma caixa com os cantos invertidos ou fora do mundo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 264 | 1.11 | region, global, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_copy(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint32_t kinds, int32_t rate, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | A caixa, com os dois cantos dentro. |
| `kinds` | `u32` | O que copiar além dos blocos e dos dados de entidades de bloco: 1 para biomas, 2 para entidades, exceto jogadores. Some 4, a partir da API 1.31, para ler as linhas enquanto ela roda, como `world_edit_read` explica. Um servidor mais antigo o recusa com `bad_argument`. |
| `rate` | `i32` | O máximo de blocos a ler por tick, de 1 a 65.536. As edições e cópias de um mundo dividem 65.536. |

Resultado: `i64`. O número da cópia, como o de uma edição.

## particle_show

Mostra partículas de qualquer tipo do jogo base, com as opções aceitas por `/particle`, como a cor de `minecraft:dust` ou o bloco de `minecraft:block`. A posição deve estar na região que faz a chamada, a menos que `player` seja informado. Retorna `bad_argument` para um tipo ou opções que o jogo base não lê ou um item que não pode ser enviado, e `unsupported` para um tipo de partícula registrado por um plugin.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 276 | 1.18 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_particle_show(uint64_t ctx, uint64_t world, const uint8_t* particle_ptr, size_t particle_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed, uint32_t flags, uint64_t player);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `particle` | `bytes` | Um compound NBT binário sem nome: `type` e as opções do tipo, como em `/particle`. Desde a 1.193 também `speeds`, três números de ponto flutuante para os eixos no lugar de `speed`, e `randomization`, que é `default`, `alternative` ou `alternative_with_speed`. |
| `at` | [`layout:Vec3`](types.md#vec3) | O centro. |
| `spread` | [`layout:Vec3`](types.md#vec3) | A dispersão ao longo de cada eixo. |
| `count` | `i32` | A quantidade de partículas. Com 0, uma única partícula que se move na direção de `spread` com a velocidade `speed`. |
| `speed` | `f32` | A velocidade das partículas. |
| `flags` | [`enum:ParticleFlag`](types.md#particleflag) | Bits de `ParticleFlag`, ou 0. Outros bits retornam `bad_argument`. |
| `player` | [`handle:player`](README.md#handles) | O único jogador que as recebe. Ele deve estar nesta região e em `world`. Nulo para todos os jogadores a até 32 blocos, ou 512 com `force`. Pode ser um identificador nulo. |

Retorna 0 se a operação for bem-sucedida.

## chunk_loaded

Informa se um chunk de qualquer mundo carregado está carregado, para que seus blocos possam ser lidos. Não carrega nada: peça um chunk com `terrain_request`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 279 | 1.20 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_chunk_loaded(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `chunk_x` | `i32` | O X do chunk. |
| `chunk_z` | `i32` | O Z do chunk. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## chunk_load

Carrega um chunk antes de retornar, e o gera se ele não existir, para que os blocos possam ser lidos. O servidor espera por ele, como o Paper faz, e esse tempo não conta nos orçamentos do plugin. Retorna 0 quando o servidor não pode esperar, como em um evento no meio do tick de uma entidade ou enquanto um chunk é carregado ou descarregado, ou depois que um tick esperou 15 segundos pelos arquivos e chunks dos plugins, menos quando `crash-hang-seconds` ou `max-tick-time` equivale a menos de 25 segundos: o chunk pode estar lá em um tick posterior. O chunk não fica retido: pode ser descarregado alguns ticks depois. Só plugins WebAssembly podem esperar por ele: um plugin nativo recebe `unsupported` para um chunk que não está carregado, e o pede com `terrain_request`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 291 | 1.20 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_chunk_load(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `chunk_x` | `i32` | O X do chunk. |
| `chunk_z` | `i32` | O Z do chunk. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## world_uuid

O UUID próprio de um mundo, o mesmo depois de reiniciar: o que o Bukkit deixou em `uid.dat` na pasta do mundo, ou um criado a partir da seed e da dimensão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 295 | 1.20 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_uuid(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |

Resultado: [`layout:Uuid`](types.md#uuid). O UUID.

## world_sound

Toca um som para todos os jogadores perto o bastante para ouvi-lo, com o mesmo tipo de nome de `player_sound`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 298 | 1.20 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_sound(uint64_t ctx, uint64_t world, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo, o desta região. |
| `sound` | `str` | O ID do som. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | O controle de volume com que ele toca. |
| `at` | [`layout:Vec3`](types.md#vec3) | Onde. |
| `volume` | `f32` | Volume, 1 para o normal. Acima de 1, chega mais longe. |
| `pitch` | `f32` | Tom, 1 para o normal. |

Retorna 0 se a operação for bem-sucedida.

## world_state

Lê a hora, o clima, a dificuldade e as configurações de um mundo carregado, contando o que esta chamada definiu com `world_set_*`. A lua acompanha uma hora definida nesta chamada depois que ela é aplicada. `server_tick` dá o tempo de jogo, que todos os mundos compartilham. Dá `stale_handle` para um mundo que não está carregado, `pending` para um que ainda está abrindo, `io_error` para um que não pôde ser aberto, `bad_handle` para um handle que não é de um mundo e `wrong_phase` enquanto o plugin carrega.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 422 | 1.23 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_state(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |

Resultado: [`layout:WorldState`](types.md#worldstate). O estado do mundo.

## world_game_rule

Lê uma regra do jogo em um mundo carregado. Os mundos compartilham as regras, mas `pvp` e `spawn_mobs` dão o que `world_set_pvp` e `world_set_spawning`, ou `/gamerule` em um mundo criado por um plugin, definiram para este mundo. Dá `not_found` para uma regra que o servidor não tem, ou uma cujo experimento está desativado, `stale_handle` para um mundo que não está carregado, `pending` para um que ainda está abrindo, `io_error` para um que não pôde ser aberto, `bad_handle` para um handle que não é de um mundo e `wrong_phase` enquanto o plugin carrega.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 423 | 1.23 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_game_rule(uint64_t ctx, uint64_t world, const uint8_t* rule_ptr, size_t rule_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |
| `rule` | `str` | O ID da regra, como `minecraft:keep_inventory`. `minecraft:` pode ser omitido. |

Resultado: `str`. `true`, `false` ou um número inteiro, como `/gamerule` mostra.

## world_guards_read

As caixas que este plugin protege em um mundo, como as que encontra lá depois de uma reinicialização. Dá o que vale agora, então não o que esta mesma chamada definiu, e nunca as de outro plugin. Junte as páginas, e `world_guards_set` as aceita como estão. As caixas vêm da maior para a menor prioridade e, com a mesma prioridade, na ordem em que foram dadas, os membros de cada grupo pelo UUID, e os nomes com seu namespace. Um plugin que não tem nenhuma lá lê um conjunto sem caixas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 437 | 1.40 | region, global, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_guards_read(uint64_t ctx, uint64_t world, int64_t from, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `from` | `i64` | Quantos bytes pular: 0 e depois tantos quantos já foram lidos. Leia todas as páginas em uma só chamada, porque cada uma é das caixas que valem naquele momento. |

Resultado: `bytes`. Em little-endian: o número `i64` de bytes que existem ao todo e depois até 1 MiB deles a partir de `from`, como `world_guards_set` os recebe, e nenhum além do fim.

## chunk_entities_loaded

Indica se o chunk está totalmente carregado e suas entidades estão prontas. Um chunk em pausa ou vazio também pode estar pronto. A consulta não carrega o chunk nem inicia uma leitura. Continua falso para um chunk cujas entidades salvas não podem ser lidas. As entidades também podem sair e ser lidas de novo enquanto o chunk continua carregado, então verifique e busque na mesma chamada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 482 | 1.94 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_chunk_entities_loaded(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `chunk_x` | `i32` | O X do chunk. |
| `chunk_z` | `i32` | O Z do chunk. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## world_game_features

Lista os recursos do jogo ativados em um mundo carregado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 507 | 1.135 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_game_features(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |

Resultado: `bytes`. Uma lista NBT dos IDs dos recursos como strings. A ordem pode mudar.

## world_void_damage

Lê a regra com as alterações enfileiradas nesta chamada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 527 | 1.148 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_void_damage(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |

Resultado: [`layout:WorldVoid`](types.md#worldvoid). Dano do vazio a seres vivos em um mundo carregado.

## world_set_void_damage

Enfileira a regra para a barreira do tick. Ela vale até o mundo ser descarregado. Dano negativo ou valores não finitos resultam em `bad_argument`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 528 | 1.148 | global, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_set_void_damage(uint64_t ctx, uint64_t world, uint32_t enabled, float amount, double offset);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |
| `enabled` | `bool` | Se o vazio deve causar dano. |
| `amount` | `f32` | Dano por golpe antes das regras normais. Zero evita o golpe. |
| `offset` | `f64` | Altura relativa ao limite inferior de construção. Valores negativos colocam o limiar de dano abaixo desse limite. O valor padrão é -64. Só há dano abaixo do limiar. |

Retorna 0 se a operação for bem-sucedida.

## world_sound_with

Como `world_sound` com opções de reprodução. Um alcance fixo, ou o que o plugin registrou para o som, substitui o raio baseado no volume. Só os jogadores a uma distância menor que o raio recebem o som, e o cliente ainda o atenua conforme o volume.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 533 | 1.151 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_sound_with(uint64_t ctx, uint64_t world, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, const uint8_t* options_ptr, size_t options_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo, o desta região. |
| `sound` | `str` | O ID do som. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | O controle de volume com que ele toca. |
| `at` | [`layout:Vec3`](types.md#vec3) | Onde. |
| `volume` | `f32` | Volume, 1 para o normal. Acima de 1, chega mais longe. |
| `pitch` | `f32` | Tom, 1 para o normal. |
| `options` | [`layout:SoundOptions`](types.md#soundoptions) | Opções de variante, codificação e alcance do som. Deixe os campos não utilizados em zero. |

Retorna 0 se a operação for bem-sucedida.

## world_clock

Lê um relógio em execução ou em pausa neste mundo. Inclui as mudanças de horário pendentes desta chamada. Uma chave inválida retorna `bad_argument` e uma desconhecida retorna `not_found`. `paused` é a pausa do próprio relógio e continua falso enquanto `/tick freeze` segura os relógios. Um mundo removido retorna `stale_handle` e um que ainda está abrindo retorna `pending`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 535 | 1.153 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_clock(uint64_t ctx, uint64_t world, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `name` | `str` | Uma chave de `world_clock` ou uma string vazia para o relógio padrão. |

Resultado: `bytes`. Um composto NBT com `name` (string), `ticks` (long), `fraction` e a `rate` configurada (float), além dos indicadores de um byte `paused`, `advance_time`, `is_default` e `own_clocks`. Vazio se nenhum relógio foi especificado e o mundo não tem relógio padrão.

## terrain_request_batch

Solicita tickets de carregamento temporários para todos os chunks ou nenhum. O carregamento pode gerar terreno. Inscreva-se primeiro em `terrain_result`. O limite de tickets é compartilhado com `terrain_request`. O limite é do servidor inteiro. Um chunk pronto continua carregado até o resultado ser entregue. Se o plugin for recarregado, o resultado é descartado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 537 | 1.154 | region, global, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_terrain_request_batch(uint64_t ctx, uint64_t world, const uint8_t* chunks_ptr, size_t chunks_len, uint32_t flags, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo de destino. |
| `chunks` | `bytes` | De um a dezesseis pares de coordenadas de chunk. Cada par contém X e depois Z como `i32` em ordem little-endian de -1875000 a 1874999, inclusive. |
| `flags` | `u32` | O bit 0 renova os tickets prontos dentro do limite do servidor. Outros bits retornam `bad_argument`. |

Resultado: `i64`. Um número positivo para este pedido, que o `terrain_result` dele repete.

## region_owns_chunks

Verifica se a chamada atual controla um retângulo de chunks, incluindo os dois cantos. Os limites devem estar ordenados, caber em coordenadas de bloco de 32 bits com sinal e abranger no máximo 1.024 chunks. Não carrega nem reserva chunks.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 538 | 1.154 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_region_owns_chunks(uint64_t ctx, uint64_t world, int32_t min_x, int32_t min_z, int32_t max_x, int32_t max_z, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `min_x` | `i32` | Menor X de chunk. |
| `min_z` | `i32` | Menor Z de chunk. |
| `max_x` | `i32` | Maior X de chunk. |
| `max_z` | `i32` | Maior Z de chunk. |

Resultado: `bool`. Verdadeiro no escopo do servidor ou quando a região controla todos os chunks, incluindo os emprestados temporariamente. Falso em chamadas globais e ao vivo.

## world_drop_item

Coloca na fila a criação de uma entidade de item com a pilha fornecida sem alterar o inventário. Antes de reservar um ID, verifica os vínculos da pilha e do conteúdo dela e se é possível salvá-la. Segue as regras de escopo, proteção e cancelamento de `entity_spawn`. Não dispara eventos de descarte de itens por jogadores.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 584 | 1.169 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_drop_item(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, const uint8_t* stack_ptr, size_t stack_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `at` | [`layout:Vec3`](types.md#vec3) | A posição na região de quem fez a chamada. |
| `stack` | `bytes` | Uma pilha não vazia em NBT, com até 262144 bytes. |
| `settings` | `bytes` | Um composto NBT opcional de até 1024 bytes. Aceita `Health`, `Age` e `PickupDelay` como inteiros curtos e `Owner` e `Thrower` como UUIDs. O tempo de espera padrão para a coleta é de dez ticks. |

Resultado: [`handle:entity`](README.md#handles). A entidade reservada. Se a criação for recusada depois, o handle poderá ficar inválido.

## world_set_biome_remap

Mostra aos jogadores outros biomas no mundo selecionado, trocando os IDs de bioma somente nos pacotes. A tabela vale a partir da barreira de tick e é enviada com `chunks_biomes` aos jogadores que têm chunks lá. Todos os pares valem ao mesmo tempo, então dá para trocar dois biomas entre si. Se um `from_id` aparece mais de uma vez, vale o último. Cada mundo tem uma só tabela: uma nova substitui a anterior, mesmo a de outro plugin, que não é avisado e não recebe a sua de volta. Os chunks salvos nunca mudam, e a tabela é removida quando o plugin dono é descarregado ou desativado. Um buffer vazio, ou um que não muda nada, remove a tabela deste plugin. Cada mudança envia a cada jogador de lá os biomas de todos os seus chunks, então não faça isso a cada tick. Chunks a mais de 33 chunks do jogador podem manter os biomas com que foram enviados até serem enviados de novo. Retorna `bad_argument` quando `pairs` passa de 65.536 bytes, não é múltiplo de 8 bytes ou contém um ID de bioma fora do intervalo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 611 | 1.178 | global, server, live | `virtual` | `virtual` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_set_biome_remap(uint64_t ctx, uint64_t world, const uint8_t* pairs_ptr, size_t pairs_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |
| `pairs` | `bytes` | Pares little-endian empacotados `[u32 from_id, u32 to_id]` de IDs de bioma em tempo de execução, no máximo 8.192. Um ID são os 32 bits baixos do handle que `id_resolve` retorna. |

Retorna 0 se a operação for bem-sucedida.

## world_clear_biome_remap

Remove na barreira de tick a tabela de biomas que este plugin definiu com `world_set_biome_remap` no mundo selecionado e envia de novo os biomas reais aos jogadores que têm chunks lá. A tabela de outro plugin permanece.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 612 | 1.178 | global, server, live | `virtual` | `virtual` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_clear_biome_remap(uint64_t ctx, uint64_t world);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |

Retorna 0 se a operação for bem-sucedida.

## world_feature_preview

Coloca na fila o teste de uma feature, como `minecraft:oak`, em qualquer posição de um mundo, sem mudar o mundo. Carrega os nove chunks ao redor da posição, e cada mundo testa uma feature por tick. Acompanhe-a com `world_edit_read`, que dá os blocos e os dados de entidades de bloco que ela colocaria como linhas que `world_edit` aceita, e esqueça-a com `world_edit_end`. Cada linha espera o bloco que estava ali, então, passadas a `world_edit`, elas respeitam as caixas de outros plugins, podem ser desfeitas e não mexem no que mudou desde então. Features de pacotes de dados e tipos de feature de plugins também funcionam. A mesma semente em um mundo sem mudanças dá as mesmas linhas. As linhas não são tudo o que `/place feature` faz: entidades não entram e são contadas como falhas, e ticks de bloco e atualizações de vizinhos também não entram. Uma feature desconhecida termina parada com -1 em `failed`, e uma que falha no meio, com -2, ambas sem linhas. Se uma parada tem 0 ou mais, faltou espaço e as linhas não estão completas. Uma que não encontra espaço termina como concluída, geralmente sem linhas. Retorna `bad_argument` para um ID sem namespace ou uma posição fora do mundo, e `budget_exceeded` se não houver mais espaço ou se 64 prévias do plugin já estiverem esperando nesse mundo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 615 | 1.186 | region, global, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_feature_preview(uint64_t ctx, uint64_t world, const uint8_t* feature_ptr, size_t feature_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `feature` | `str` | O ID da feature, como `/place feature` aceita. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Onde testá-la. |
| `seed` | `i64` | A semente de suas escolhas aleatórias. |

Resultado: `i64`. O número da prévia, como o de uma edição.

## world_template_list

Os modelos de mundo que o dono do servidor colocou em `world-templates`, que `world_create` aceita como `source`. Cada um é uma linha com o nome, um espaço e quando a pasta `region` mudou pela última vez em milissegundos Unix, o mais novo primeiro. Versões futuras podem acrescentar mais dados à linha depois de outro espaço, então leia a data só até o próximo. A data é de quando arquivos foram adicionados ou removidos dessa pasta pela última vez, então um backup atualizado no lugar mantém a antiga. O dono pode guardar backups ali para um plugin restaurar. Lê o disco a cada chamada, então não a chame em todo tick. Lista no máximo 4.096, que nem sempre são os mais novos quando há mais, e deixa de fora pastas sem uma pasta `region` ou com um nome que `source` não aceita. Retorna `unsupported` se o dono não configurou uma pasta, `io_error` se ela não puder ser lida e `budget_exceeded` se os plugins esperaram demais por arquivos neste tick.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.186 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_template_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. As linhas, vazio se não houver nenhuma.

## world_regenerate

Substitui o instantâneo antes de regenerar o mundo vazio com as mesmas configurações. Consulte como em `world_snapshot`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.188 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_regenerate(uint64_t ctx, uint64_t world);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo Anvil dinâmico do plugin. |

Retorna 0 se a operação for bem-sucedida.

## world_set_game_rule

Salva a regra ao final do tick apenas nesta dimensão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 619 | 1.189 | global, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_set_game_rule(uint64_t ctx, uint64_t world, const uint8_t* rule_ptr, size_t rule_len, const uint8_t* value_ptr, size_t value_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Mundo carregado. |
| `rule` | `str` | Apenas `minecraft:natural_health_regeneration`. |
| `value` | `str` | `true`, `false` ou vazio para herdar. |

Retorna 0 se a operação for bem-sucedida.

## world_set_border_effects

Define avisos e dano juntos. Todos os valores devem ser finitos e não negativos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 620 | 1.189 | global, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_set_border_effects(uint64_t ctx, uint64_t world, int32_t distance, int32_t ticks, double buffer, double damage);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Mundo carregado. |
| `distance` | `i32` | Distância de aviso em blocos. |
| `ticks` | `i32` | Tempo de aviso em ticks. |
| `buffer` | `f64` | Margem segura externa em blocos. |
| `damage` | `f64` | Dano por bloco adicional. |

Retorna 0 se a operação for bem-sucedida.

## recovery_watch

Inicia ou interrompe o registro do histórico de recuperação deste plugin.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 639 | 1.192 | region, global, server, live | `recovery_history` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_recovery_watch(uint64_t ctx, uint32_t enabled);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `enabled` | `bool` | true para começar a acompanhar, false para parar. |

Retorna 0 se a operação for bem-sucedida.

## recovery_query

Coloca uma consulta de recuperação na fila. Leia a resposta com `recovery_result`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 640 | 1.192 | region, global, server, live | `recovery_read` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_recovery_query(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `request` | `bytes` | Um composto NBT sem nome com `kind` e `body` da consulta. |

Resultado: `i64`. Um número de solicitação para este plugin.

## recovery_apply

Coloca na fila uma recuperação com verificação do estado atual. Também exige `world_write` e `action_audit`. Para conceder uma compensação, é preciso ter também `recovery_compensate`. Confira o resultado com `recovery_result`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 641 | 1.192 | region, global, server, live | `recovery_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_recovery_apply(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `request` | `bytes` | Um composto NBT sem nome com `kind` e `body` da operação. |

Resultado: `i64`. Um número de solicitação para este plugin. A aceitação da solicitação por si só não confirma que algo mudou.

## recovery_result

Lê um intervalo de bytes de uma resposta NBT imutável. Retorna `not_found` enquanto a resposta estiver pendente e `stale_handle` se o número da solicitação tiver expirado ou pertencer a outro plugin.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 642 | 1.192 | region, global, server, live | `recovery_read` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_recovery_result(uint64_t ctx, int64_t ticket, int32_t offset, int32_t limit, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `ticket` | `i64` | O número de solicitação que este plugin recebeu de `recovery_query` ou `recovery_apply`. |
| `offset` | `i32` | O primeiro byte a ler, contando a partir de zero. |
| `limit` | `i32` | O número de bytes a ler, de 1 a 1.048.576. |

Resultado: `bytes`. Os bytes solicitados até o fim da resposta. Uma página mais curta que o solicitado, mesmo com zero bytes, indica o fim.

## world_look

Lê uma parte de um mundo carregado, contando o que esta chamada e as anteriores fizeram com ele. `time` tem `clock`, o relógio que ele segue, se houver, `time`, os ticks desse relógio, ou 0 sem relógio, `paused` se está parado, `rate`, a velocidade dele, `game_time`, `fixed` onde o dia não avança, `bright` onde o céu está claro demais para dormir, e `burns` onde o sol põe fogo nos monstros. `weather` tem `raining`, `thundering` e quantos ticks ainda duram o tempo limpo, `clear`, a chuva, `rain`, e a trovoada, `thunder`. `rules` tem as regras de jogo do servidor, com as de sim ou não como byte. `settings` tem `dimension_type`, `seed`, `difficulty`, `hardcore`, `pvp`, `spawning`, `sea_level`, `logical_height`, `scale`, `ambient_light`, `sky_light`, `ceiling`, `flat`, `autosave`, `view_distance`, `simulation_distance`, `structures`, que é 1 onde estruturas são geradas, `weather`, que é 1 onde pode chover, e `made` e `without` como `world_open` os recebeu, ou 0. `spawning` tem `monsters` e `animals`, 1 se eles surgem sozinhos, e `limits` e `every`, quantos pode haver por jogador e de quantos em quantos ticks vêm mais, para `monster`, `creature`, `ambient`, `axolotls`, `underground_water_creature`, `water_creature` e `water_ambient`, nessa ordem. `ticks` tem o `rate` de ticks do servidor, se ele está `frozen` ou `sprinting`, quantos `steps` e quanto de um `sprint` ainda faltam, quanto levaram os últimos ticks, `times`, e a média, `average`, em nanossegundos. `raids` tem `raids`, cada uma com seu número `raid`, `started`, seu `status`, que é `ongoing`, `victory`, `loss` ou `stopped`, `ticks`, `omen`, quantas das suas ondas, `waves`, já vieram, `spawned`, `pos`, os UUIDs dos `heroes`, os handles dos `raiders` e a vida deles somada, `health`. `battle` tem, em um mundo com uma luta contra o dragão, `killed`, `previously_killed`, o UUID do `dragon`, onde fica o portal de saída, `portal`, a fase da volta dele, `stage`, de 0 a 4, quantos `gateways` ainda faltam e os UUIDs dos `crystals` que o trazem de volta. Os dois têm `bar`, a barra de chefe na tela dos jogadores: seu `title`, sua `color` e seu `style`, cada um um número, `flags`, 1 para escurecer o céu, 2 para a música e 4 para a névoa, somados, `visible`, `progress` e os UUIDs dos `players` que a veem. `border` tem `damage` por bloco além de `buffer`, `warning_distance` e `warning_time` em ticks. `spawn` tem `pos`, `yaw` e `pitch`, ou só `height`, o Y em que o gerador o colocaria, se o mundo não recebeu nenhum. `spawn` também diz com `first` se os jogadores chegam primeiro a este mundo. `generator` tem `stem`, o `type` e o `generator` do mundo como uma dimensão em um pacote de dados os tem, `seed`, `structures` e `server`, que é 1 para um mundo que o servidor cria sozinho. `chunks` tem os chunks carregados, `loaded`, e os que são mantidos carregados, `forced`, empacotados como `x & 0xFFFFFFFF | z << 32`. Retorna `bad_argument` para outra parte.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 702 | 1.193 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_look(uint64_t ctx, uint64_t world, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |
| `part` | `str` | Qual parte. |

Resultado: `bytes`. A parte, como um compound NBT.

## world_change

Muda algo em um mundo carregado na barreira do tick, depois de uma chamada bem-sucedida. `world_look` mostra na hora. Retorna `not_found` para uma regra de jogo que não existe, `unsupported` para um relógio ou clima que o mundo não tem, e `bad_argument` para qualquer outra coisa impossível.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 703 | 1.193 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_change(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |
| `act` | `bytes` | Um compound NBT cujo `act` diz o quê. `rule` define a regra de jogo `rule` do servidor como `value`, 1 ou 0 para as de sim ou não, ou a do próprio mundo se for `pvp` ou `spawn_mobs` e um plugin o criou. `time` acerta o relógio do mundo em `time` ticks. `weather` define `raining`, `thundering` e quantos ticks ainda duram o tempo limpo, `clear`, a chuva, `rain`, e a trovoada, `thunder`. `spawn` define o ponto de surgimento: `pos`, `yaw` e `pitch`. Os jogadores só surgem ali no mundo superior. Com `first` em 1, os jogadores chegam primeiro a esse mundo a partir de agora. `border` define `damage`, `buffer`, `warning_distance` e `warning_time`. `clock` para o relógio do mundo com `paused` ou dá a ele outro `rate`. `autosave` diz se o mundo é salvo sozinho. `distances` define até onde os jogadores veem nele, `view`, e até que distância deles ele roda, `simulation`, de 2 a 32 chunks, ou -1 para a do servidor. `spawning` diz se `monsters` e `animals` surgem sozinhos, e define o `limit` e o `every` de uma `category`, como `minecraft:monster`, ou -1 para os do jogo. `ticks` define o `rate` de ticks do servidor, congela ele com `frozen`, e faz ele rodar `steps` enquanto está congelado ou um `sprint` de tantos ticks, 0 para parar qualquer um dos dois. `raid` define o `omen` e as `waves` da invasão com o número `raid`. `battle` define `previously_killed`, traz o dragão de volta com `respawn`, com os `crystals` desses UUIDs ou os que estão em volta do portal, leva isso a uma fase `stage`, de 0 a 4, ou termina com -1, põe de volta os cristais das torres com `reset`, cria um `gateway`, em `pos` se houver, e cria o `portal` de saída, aberto se for 1. `bar` muda a barra de chefe da invasão com o número `raid` ou, sem ele, a da luta contra o dragão: qualquer coisa que a barra tem, e para quem ela aparece com `add` e `remove`, listas de UUIDs de jogadores. `game_event` gera o evento de jogo `event`, como `minecraft:step`, nos três doubles de `at`, feito pela entidade com o identificador `by`, se houver, para o sculk ouvir. `force` mantém carregado o chunk `x`, `z` se `forced` for 1, e o solta se for 0. `ticket` faz isso pelo plugin, com `held`, até que seja solto ou o plugin pare. `load` carrega o chunk `x`, `z` em ticks seguintes e o solta pouco depois: `chunk_loaded` diz quando ele está lá. `inhabited` define quantos ticks, `ticks`, jogadores estiveram perto dele. `resend` o envia de novo aos jogadores que o têm. `save` salva os mundos. O que for omitido em `weather` e `border` fica como está. |

Retorna 0 se a operação for bem-sucedida.

## feature_look

O que uma feature, como uma árvore, colocaria em um lugar, sem colocar. Sai diferente a cada vez. Os chunks em volta que não estão carregados contam como ar. Retorna o mesmo que `block_get` onde não pode ler o bloco, `not_found` para uma feature que não existe, e `budget_exceeded` para uma com mais blocos do que cabem. Só plugins WebAssembly podem perguntar: um plugin nativo recebe `unsupported`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 704 | 1.193 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_feature_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* feature_ptr, size_t feature_len, uint32_t is_placed, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição. |
| `feature` | `str` | O ID da feature. |
| `is_placed` | `bool` | Se é o ID de uma feature posicionada, que escolhe sozinha os lugares em volta da posição. |

Resultado: `bytes`. Um compound NBT: `placed`, 1 se ela seria colocada ali, `blocks`, o X, o Y, o Z e o estado de cada bloco, um após o outro, `data`, uma lista das entidades de bloco, cada uma com `pos` e `data`, e `entities`, os dados das entidades.

## chunk_look

Lê uma parte de como um chunk está agora, sem carregá-lo. `state` tem `loaded`, `generated`, `forced`, `inhabited`, os ticks em que jogadores estiveram por perto, `ticking`, quanto dele executa ticks: 0 nada, 1 os blocos, 2 as entidades também, e `tickets`, os IDs dos plugins que o mantêm carregado. Os chunks de um mundo plano em que nada foi colocado não são salvos, então só contam como `generated` desde que o servidor iniciou. `contents` tem `block_entities`, X, Y e Z de cada entidade de bloco, uma após a outra. `viewers` tem `players`, os identificadores dos jogadores cujos clientes o têm. `structures` tem `structures`, uma lista das estruturas que chegam até ele, cada uma com o `id`, o chunk `x`, `z` em que começa e `pieces`, o canto mais baixo e o mais alto de cada peça, seis números cada. Retorna `bad_argument` para outra parte. Um plugin nativo recebe `unsupported` para o `state` de um chunk que não está carregado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 705 | 1.193 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_chunk_look(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `chunk_x` | `i32` | O X do chunk. |
| `chunk_z` | `i32` | O Z do chunk. |
| `part` | `str` | Qual parte. |

Resultado: `bytes`. A parte, como um compound NBT.

## chunk_layer

Os blocos, os biomas ou a luz de um chunk carregado inteiro em uma só chamada. Retorna `not_found` onde o chunk não está carregado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 706 | 1.193 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_chunk_layer(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint32_t layer, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `chunk_x` | `i32` | O X do chunk. |
| `chunk_z` | `i32` | O Z do chunk. |
| `layer` | [`enum:ChunkLayer`](types.md#chunklayer) | Qual deles. |

Resultado: `bytes`. As seções do chunk a partir da mais baixa. Cada uma começa com um byte: 1 onde segue um só valor para a seção inteira, 0 onde há um para cada bloco, no índice `(y * 16 + z) * 16 + x`. Um bloco é um `u32` little-endian, o estado dele, um bioma também, o número dele no registro, e um nível de luz é um byte.

## world_open

Abre um mundo enquanto a chamada espera e o cria se não houver nenhum com esse nome. Ele fica disponível pelo resto da chamada. Um mundo que já foi aberto antes mantém as configurações com que foi criado, sejam quais forem as passadas agora: as de `data/minecraft/world_gen_settings.dat`, então vale o que um plugin tiver mudado ali enquanto ele estava fechado. Um mundo novo recebe o spawn onde o vanilla colocaria o de um mundo novo, a menos que o plugin gere parte do terreno. Retorna `conflict` se um mundo com esse nome estiver aberto, `io_error` se não for possível criá-lo ou lê-lo, com o motivo no log, e `wrong_phase` no meio de outro trabalho com os mundos, como em um evento de um bloco que muda sozinho. Plugins nativos, gravações e reproduções recebem `unsupported`: para eles, `world_create` abre um mundo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 708 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_open(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O ID do mundo, em qualquer namespace. |
| `settings` | `bytes` | Um composto NBT: string `dimension_type`, string `generator` (um ID de configurações de ruído, `minecraft:flat` ou `minecraft:debug`, o mundo com todos os estados de bloco), inteiro longo `seed`, composto `flat` com as configurações de um mundo plano, como `generator_settings` as tem em `server.properties`, string opcional `biome`, o único bioma de um mundo com configurações de ruído, e byte opcional `structures`, que é 0 para um mundo sem estruturas. A string `like` pode nomear um mundo carregado no lugar de `dimension_type`, `generator`, `seed` e `flat`. O composto `stem` pode ficar no lugar de `dimension_type`, `generator` e `flat`, mas não junto com `like`: o `type` e o `generator` do mundo, como uma dimensão em um pacote de dados os tem. O byte `temporary` é 1 para um mundo que é apagado ao ser fechado, ou na próxima inicialização depois de uma queda do servidor: com ele, um mundo já salvo com esse nome dá `io_error`, e nem `world_load` nem `world_unload` avisam sobre ele. O inteiro `made` é o que o próprio plugin gera do mundo, `1 << stage` para as etapas `biomes`, `terrain` e `surface_and_carvers` de `WorldgenStage`: `terrain_wanted` avisa dos chunks que esperam por ele. O inteiro `without` é o que o vanilla não gera: 1 para o ruído, 2 para a superfície, 4 para as cavernas, 8 para as features e aquilo de que as estruturas são construídas, e 16 para os mobs com que um chunk vem. Nenhum deles é salvo com o mundo, que é o do vanilla quando é aberto sem eles. `rules` é um composto com um byte, 1 ou 0, para `pvp`, `spawn_mobs` ou ambas, que um mundo novo passa a ter como próprias. Um que já existe ou foi copiado de um mais antigo mantém o que tem. A string `older` é o nome de um mundo que um plugin criou em um servidor Bukkit anterior à 26.1, com a pasta ao lado do mundo do servidor. Se `name` ainda não tem pasta, o servidor copia essa, na estrutura atual e com a seed, o spawn, a hora, o clima, a dificuldade, a borda e os tickets de chunks que tinha, e abre a cópia. A pasta antiga nunca muda. Uma que não possa ser copiada dá `io_error`, assim como uma que leve mais de dez segundos com jogadores conectados. Exige `whole_world`, e sem ele a resposta é `denied`. |

Resultado: [`handle:world`](README.md#handles). O mundo.

## world_close

Fecha um mundo que um plugin abriu enquanto a chamada espera. Com `whole_world`, fecha também o Nether ou o End do servidor, que voltam a abrir como estavam com `world_open` ou na próxima inicialização. Depois disso, o identificador dele deixa de existir. O que a chamada fez antes vem primeiro: os jogadores que ela mandou para outro mundo já saíram dele e, com `save`, o que ela mudou nele também é salvo. Os plugins recebem o `player_change_world` desses jogadores quando a chamada termina. Retorna `conflict` se houver um jogador nele, `denied` para o Overworld, e para o Nether ou o End sem essa capacidade, `io_error` se não for possível salvá-lo e, nos outros casos, o mesmo que `world_open`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 709 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_close(uint64_t ctx, uint64_t world, uint32_t save);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `save` | `bool` | Indica se o que mudou nele deve ser salvo. Sem isso, ao ser aberto de novo ele estará como foi salvo pela última vez, e o servidor salva os mundos sozinho a cada poucos minutos. |

Retorna 0 se a operação for bem-sucedida.

## terrain_next

O próximo chunk que espera por este plugin, de um mundo que ele abriu com `made`. Uma thread de chunks espera com ele até `terrain_make` dar a resposta. Retorna `not_found` quando nenhum espera. O evento `terrain_wanted` avisa quando há algum. `chunk_load` não pode esperar por um chunk assim e retorna 0: o plugin então gera o que espera e o carrega de novo. Plugins nativos recebem `unsupported`: para eles, um provedor `worldgen` gera o terreno.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 710 | 1.193 | region, global, server, live | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_terrain_next(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Um composto NBT: inteiro longo `id`, string `name` com o ID do mundo, inteiros `x` e `z`, inteiro `stage`, um `WorldgenStage`, inteiros `min_y` e `height`, array de bytes `biomes` e, quando o vanilla já gerou algo dele, array de bytes `blocks`, ambos como `terrain_make` os recebe.

## terrain_make

Dá a um chunk de `terrain_next` seus blocos e biomas, e deixa a geração dele continuar. Retorna `not_found` quando o chunk não espera mais, e `bad_argument` para blocos ou biomas que não são os de um chunk deste mundo, e então ele continua esperando.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 711 | 1.193 | region, global, server, live | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_terrain_make(uint64_t ctx, uint64_t id, const uint8_t* blocks_ptr, size_t blocks_len, const uint8_t* biomes_ptr, size_t biomes_len, uint32_t again);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `id` | `u64` | O `id` do chunk. |
| `blocks` | `bytes` | Os blocos do chunk, uma seção após a outra a partir da mais baixa, ou nada para deixá-los. Cada uma começa com um byte: 1 quando segue um só estado para a seção inteira, 0 quando segue um para cada bloco, no índice `(y * 16 + z) * 16 + x`. Um estado é um `u32` little-endian. |
| `biomes` | `bytes` | Os biomas na mesma forma, com 64 por seção, um para cada 4 blocos em cada direção, no índice `(y * 4 + z) * 4 + x`, ou nada para deixá-los. |
| `again` | `bool` | Se o plugin deve receber o pedido desta etapa para os outros chunks do mundo. Sem isso, eles ficam como estão daqui em diante. |

Retorna 0 se a operação for bem-sucedida.

## loot_look

O que uma loot table dá, sorteado com um sorteio do próprio plugin, sem colocar em lugar nenhum. Retorna `not_found` para uma tabela que não existe. Só plugins WebAssembly podem perguntar: um plugin nativo recebe `unsupported`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 712 | 1.193 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_loot_look(uint64_t ctx, uint64_t world, const uint8_t* roll_ptr, size_t roll_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo em que é sorteada. |
| `roll` | `bytes` | Um compound NBT com o ID da `table`, e com `pos`, três doubles, o lugar onde é sorteada. Sem `pos` só volta o `type` da tabela. `random` é o estado do sorteio que ela usa, um long, `luck` um float, `this` o handle da entidade de quem é o loot e `killer` o do jogador que a matou. `filled` espalha o loot pelos espaços de um recipiente: um byte para cada um, 1 onde o espaço tem algo. |

Resultado: `bytes`. Um compound NBT: `type`, o da tabela, `items`, os itens, `slots`, para que espaço cada um vai onde `filled` foi dado, e `over`, 1 onde eram mais do que cabem, e `random`, o estado em que fica o sorteio.

## template_read

Lê um modelo de estrutura como o arquivo dele o tem: um dos pacotes de dados ou da pasta `generated` do mundo. Retorna `not_found` para um que não existe. Só plugins WebAssembly podem perguntar: um plugin nativo recebe `unsupported`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 713 | 1.193 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_template_read(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O ID do modelo, como `minecraft:igloo/top`. |

Resultado: `bytes`. O modelo, como um compound NBT.

## template_look

O que um modelo de estrutura colocaria em um lugar, sem colocar. Os chunks que não estão carregados contam como ar. Retorna `bad_argument` para um modelo que não faz sentido. Só plugins WebAssembly podem perguntar: um plugin nativo recebe `unsupported`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 714 | 1.193 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_template_look(uint64_t ctx, uint64_t world, const uint8_t* template_ptr, size_t template_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `template` | `bytes` | Um compound NBT com o modelo e como colocá-lo. `size` tem quantos blocos ele ocupa em X, Y e Z, no máximo 96 em cada um, e `states` os estados deles ao longo de X, depois Z, depois Y, -1 onde deixa o bloco como está. `data` lista as entidades de bloco, cada uma com `at`, o lugar dela em `states`, e `data`, e `entities` as entidades, cada uma com `pos`, três doubles, `block`, três inteiros, e `data`. `pos` diz onde fica o primeiro canto, `rotation` é `none`, `clockwise_90`, `180` ou `counterclockwise_90`, `mirror` é `none`, `left_right` ou `front_back`, `integrity` é a parte dos blocos que fica, de 0 a 1, escolhida com o long `seed`, e `with_entities` é 0 para deixar as entidades de fora. |

Resultado: `bytes`. Um compound NBT: `placed`, 1 se ele seria colocado, `from` e `size`, a caixa que ele ocupa, `states`, o que cada bloco da caixa seria, na mesma ordem, -1 onde nada muda, `beside`, o X, o Y, o Z e o estado de cada bloco em volta que muda com ele, `data`, uma lista de entidades de bloco, cada uma com `pos` e `data`, `entities`, os dados das entidades com o `Pos` delas, e `random`, o estado em que fica o sorteio com que foi escolhido.

## map_look

Lê uma parte de um mapa. `view` tem o centro, `x` e `z`, `scale`, de 0 a 4, `dimension`, o ID do mundo de que ele é, `tracking` e `unlimited`, se mostra jogadores e também os que estão longe, `locked`, e `drawn`, o ID do plugin que o desenha, onde há um. `picture` tem `colors`, um byte para cada um dos seus 128 por 128 pixels, linha por linha, e `icons`, o que está nele, cada um com o seu `type`, um ID em `minecraft:map_decoration_type`, `x` e `y` de -128 a 127, `rotation`, de 0 a 15, e `name`, onde tem um. Retorna `not_found` para um mapa que não existe. Só plugins WebAssembly podem perguntar: um plugin nativo recebe `unsupported`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 715 | 1.193 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_map_look(uint64_t ctx, int32_t map, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `map` | `i32` | O número do mapa, como um item o tem em `minecraft:map_id`. |
| `part` | `str` | Qual parte. |

Resultado: `bytes`. A parte, como um compound NBT.

## map_change

Faz um mapa ou muda um, na hora. Retorna `not_found` para um mapa que não existe. Só plugins WebAssembly podem: um plugin nativo recebe `unsupported`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 716 | 1.193 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_map_change(uint64_t ctx, const uint8_t* act_ptr, size_t act_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `act` | `bytes` | Um compound NBT cujo `act` diz o quê. `make` faz um mapa de `world`, um handle, em volta de `x`, `z`, com o seu `scale`, `tracking` e `unlimited`, como `map_look` os tem. `explore` cria um que mostra os contornos do terreno, como um mapa de explorador, de `world` em volta de `x`, `z` com `scale`. `set` dá ao `map` os de `x`, `z`, `scale`, `world`, `tracking`, `unlimited` e `locked` que estiverem lá. `draw` diz se o próprio plugin desenha o `map`, `drawn`. O servidor não envia um mapa assim a ninguém: `map_wanted` o pede ao plugin, que o mostra com `show_map` de `entity_act`. |

Resultado: `bytes`. Um compound NBT com o número do `map`.

## structure_look

O que uma estrutura feita em um lugar colocaria em um chunk, sem colocar. É a estrutura que a semente do mundo dá àquele lugar, em qualquer bioma. Perguntando pelos chunks um após o outro dentro de um tick, ela é sempre a mesma, e as partes mantêm a altura que o primeiro chunk deu a elas. Os chunks que não estão carregados contam como ar. Retorna `not_found` para uma estrutura que não existe, `bad_argument` para um lugar fora do mundo, e `budget_exceeded` para um chunk com mais blocos do que cabem. Só plugins WebAssembly podem perguntar: um plugin nativo recebe `unsupported`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 735 | 1.193 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_structure_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* structure_ptr, size_t structure_len, int32_t chunk_x, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição. A estrutura começa no chunk da posição. |
| `structure` | `str` | O ID da estrutura. |
| `chunk_x` | `i32` | O X do chunk. A resposta tem `box` para qualquer chunk, também para um em que a estrutura não está. |
| `chunk_z` | `i32` | O Z do chunk. |

Resultado: `bytes`. Um compound NBT: `placed`, 1 se a estrutura pode estar ali, `box`, o canto mais baixo e o mais alto dela inteira, e o que ela colocaria no chunk: `blocks`, `data` e `entities` como `feature_look` os tem.

## data_upgrade

Uma parte de um mundo que uma versão mais antiga do Minecraft salvou, como esta a salva. `kind` é `block_state`, `block_entity`, `entity`, `chunk`, `player` ou `structure`, ou `item_name` ou `biome`, que têm o ID em `id`. Um chunk pode ter sua dimensão como `dimension` em `__context`, onde o Minecraft a coloca. Uma parte igualmente nova volta como está. Devolve `bad_argument` para um tipo que não existe e para uma parte que o Minecraft não consegue atualizar. `item_upgrade` faz isso para uma pilha de itens.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 736 | 1.193 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_upgrade(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* data_ptr, size_t data_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `kind` | `str` | O que é. |
| `data` | `bytes` | A parte, um compound NBT na forma que aquela versão tinha. |
| `version` | `i32` | A versão de dados daquela versão, como 3700 para 1.20.4. |

Resultado: `bytes`. A parte, como um compound NBT.

## chunks_load

Carrega vários chunks antes de retornar, como `chunk_load` carrega um, e gera os novos em paralelo. Retorna `budget_exceeded` para mais de 4096.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 737 | 1.193 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_chunks_load(uint64_t ctx, uint64_t world, const uint8_t* chunks_ptr, size_t chunks_len, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `chunks` | `bytes` | O X e o Z de cada chunk como `i32` little-endian. |

Resultado: `u32`. Quantos deles estão carregados agora. Menos do que o pedido quando o servidor não pode esperar, ou já esperou tudo o que pode neste tick.

## world_move_out

Move a pasta de um mundo que não está aberto para a pasta de dados do plugin, enquanto a chamada espera. É para um plugin que guarda o mundo antigo ao criar um novo com esse nome. É um só passo, então um servidor que pare nesse meio-tempo deixa o mundo em um lugar ou no outro. Se a pasta de dados estiver em outro disco, ela é primeiro copiada e depois excluída, e uma parada entre as duas coisas deixa ambas. Para uma pasta que o servidor não criou, o plugin também precisa de `whole_world`. Retorna `conflict` se já houver algo no caminho, `not_found` se não houver esse mundo ou faltar a pasta acima do caminho e, nos outros casos, o mesmo que `world_remove` e `data_folder_make`. `last_error` dá o motivo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 762 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_move_out(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* path_ptr, size_t path_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O ID do mundo, em qualquer namespace. |
| `path` | `str` | Para onde a pasta vai na pasta de dados, pelas regras de `data_folder_make`. |

Retorna 0 se a operação for bem-sucedida.

## world_remove

Exclui a pasta de um mundo que não está aberto, enquanto a chamada espera. O nome pode ser usado de novo para um mundo novo. Primeiro ela é posta de lado em um só passo, então um servidor que pare nesse meio-tempo deixa o mundo inteiro ou excluído. Para uma pasta que o servidor não criou, como uma copiada à mão, o plugin também precisa de `whole_world`. Retorna `not_found` se não houver essa pasta, `denied` sem essa capacidade ou para o Overworld, `conflict` se o mundo estiver aberto ou a caminho, se um provedor de armazenamento o guardar ou se houver outro mundo ou um link na pasta, `io_error` se o disco falhar e, nos outros casos, o mesmo que `world_open`. `last_error` dá o motivo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 767 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O ID do mundo, em qualquer namespace. |

Retorna 0 se a operação for bem-sucedida.

## world_clone

Copia a pasta de um mundo para um nome novo, enquanto a chamada espera. Os chunks, as criaturas, os pontos de interesse e os dados vão junto, assim como as configurações com que ele foi criado, e `world_open` abre a cópia. Um mundo aberto é salvo antes. A cópia é feita ao lado do seu lugar e movida inteira, então um servidor que pare nesse meio-tempo não deixa nenhuma. Para uma pasta que o servidor não criou, o plugin também precisa de `whole_world`. Retorna `not_found` se não houver esse mundo, `conflict` se o nome novo estiver ocupado ou um provedor de armazenamento guardar o mundo, `io_error` se não for possível salvá-lo ou o disco falhar e, nos outros casos, o mesmo que `world_remove`. `last_error` dá o motivo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 768 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_clone(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `from` | `str` | O ID do mundo a copiar, aberto ou não. |
| `to` | `str` | O ID da cópia, em qualquer namespace. |

Retorna 0 se a operação for bem-sucedida.
