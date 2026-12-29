---
title: IDs com namespace
description: Procure blocos, itens e outros elementos pelo nome, como minecraft:stone, para que um plugin continue funcionando quando os IDs numéricos do Minecraft mudarem.
---

# IDs com namespace

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Os IDs com namespace são resolvidos para identificadores de execução durante o carregamento. Assim, os plugins compilados não embutem os IDs numéricos do jogo vanilla e continuam funcionando quando o Minecraft é atualizado, sem recompilação.

## id_resolve

Resolve um ID com namespace em um registro do jogo vanilla ou de um plugin.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 18 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_id_resolve(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | O registro. |
| `name` | `str` | O ID, por exemplo `minecraft:diamond_sword`. |

Resultado: [`handle:registry_entry`](README.md#handles). A entrada do registro.

## id_name

Obtém o ID com namespace de uma entrada do registro.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 19 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_id_name(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | A entrada do registro. |

Resultado: `str`. O ID com namespace.

## id_in_tag

Verifica se uma entrada do registro pertence à tag conforme a definição atual dos pacotes de dados. Registros sem tabela de tags aqui (tabelas de saque e dimensões) retornam `unsupported`; uma tag que o registro não tem retorna `not_found`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 20 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_id_in_tag(uint64_t ctx, uint64_t entry, const uint8_t* tag_ptr, size_t tag_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | A entrada do registro. |
| `tag` | `str` | A tag, por exemplo `minecraft:logs`, sem o `#`. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## block_state_resolve

Resolve um estado de bloco escrito com a sintaxe dos comandos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 21 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_state_resolve(uint64_t ctx, const uint8_t* state_ptr, size_t state_len, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `state` | `str` | O estado, por exemplo `minecraft:chest[facing=north]`. As propriedades omitidas assumem seus valores padrão. |

Resultado: `u32`. O ID de execução do estado de bloco, válido até o servidor parar.

## block_state_name

Retorna o estado de bloco em texto, com o bloco e todas as suas propriedades.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 22 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_state_name(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `state` | `u32` | O ID de execução do estado de bloco. |

Resultado: `str`. O estado, por exemplo `minecraft:chest[facing=north,type=single,waterlogged=false]`.

## game_event_info

Consulta o alcance e a frequência de vibração de um evento de jogo integrado. Um evento de um plugin retorna `unsupported`. Uma entrada desconhecida ou de outro registro retorna `bad_handle`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 468 | 1.80 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_game_event_info(uint64_t ctx, uint64_t event, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `event` | [`handle:registry_entry`](README.md#handles) | Uma entrada do registro de eventos de jogo. |

Resultado: [`layout:GameEventInfo`](types.md#gameeventinfo). Alcance e frequência do evento.

## effect_info

Consulta a definição do efeito e o modificador de atributo na intensidade indicada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 487 | 1.103 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_effect_info(uint64_t ctx, uint64_t effect, int32_t amplifier, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `effect` | [`handle:registry_entry`](README.md#handles) | Uma entrada de `mob_effect` nativa ou registrada por um plugin. |
| `amplifier` | `i32` | Amplificador de 0 a 255, com o primeiro nível em 0. |

Resultado: `bytes`. Um composto NBT. Apenas efeitos nativos têm dados de partículas, som ou modificadores. `id`, `category` (string), `color` (int), `instant` (byte), [`particle` (string), `tinted` (byte)], [`sound` (string)], [`modifier` (compound: `id`, `attribute`, `operation` (string), `amount` (double))].

## potion_recipe

Consulta em ordem os efeitos de uma poção base. Uma entrada sem receita nativa retorna `unsupported`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 488 | 1.103 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_potion_recipe(uint64_t ctx, uint64_t potion, float scale, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `potion` | [`handle:registry_entry`](README.md#handles) | Uma entrada de `potion`. |
| `scale` | `f32` | Multiplicador de duração finito e não negativo. Use 1 para manter a duração original. |

Resultado: `bytes`. Uma lista NBT, vazia para bases como água. [{`id` (string), `ticks`, `amplifier` (int)}].
