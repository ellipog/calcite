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

Lê o alcance e a frequência de vibração. Um evento registrado sem configurações de notificação retorna `unsupported`. Uma entrada desconhecida ou de outro registro retorna `bad_handle`.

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

## synced_entry_name

Busca um nome em um registro sincronizado de pacotes de dados. Se o namespace for omitido ou estiver vazio, usa `minecraft`. Retorna `wrong_phase` durante o carregamento do plugin ou antes de vincular os registros, `bad_argument` para um ID inválido ou longo demais e `not_found` para uma entrada desconhecida ou um registro fora desse conjunto.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 492 | 1.106 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_synced_entry_name(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `registry` | `str` | O registro sincronizado, por exemplo `minecraft:cat_variant`. |
| `name` | `str` | A entrada a procurar, por exemplo `black`. |

Resultado: `str`. O ID completo, por exemplo `minecraft:black`.

## effect_info

Consulta a definição do efeito e os modificadores de atributos na intensidade indicada. Uma entrada desconhecida retorna `bad_handle`. Um amplificador fora do intervalo de 0 a 255 retorna `bad_argument`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 524 | 1.145 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_effect_info(uint64_t ctx, uint64_t effect, int32_t amplifier, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `effect` | [`handle:registry_entry`](README.md#handles) | Uma entrada de `mob_effect` nativa ou registrada por um plugin. |
| `amplifier` | `i32` | Amplificador de 0 a 255, com o primeiro nível em 0. |

Resultado: `bytes`. Um composto NBT com `id` e `category` (strings), `color` (int), `instant` (byte) e a lista `modifiers`. Cada modificador é um composto com `id`, `attribute` e `operation` (strings) e `amount` (double). Se não houver modificadores, a lista fica vazia. Um efeito também pode ter `particle` (string) com `tinted` (byte) e `sound` (string). Versões futuras podem acrescentar chaves.

## potion_effects

Consulta em ordem os efeitos de uma poção base. Uma entrada desconhecida retorna `bad_handle`. Um nome registrado sem definição nativa retorna `unsupported`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 525 | 1.145 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_potion_effects(uint64_t ctx, uint64_t potion, float scale, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `potion` | [`handle:registry_entry`](README.md#handles) | Uma entrada de `potion`. |
| `scale` | `f32` | Multiplicador de duração. Use 1 para manter a duração original. Um valor negativo, NaN ou infinito retorna `bad_argument`. Com 0, cada duração positiva cai para um tick. |

Resultado: `bytes`. Um composto NBT com a lista `effects`, vazia para a água. Cada efeito tem um `id`. Sem `duration`, em ticks e com -1 para não terminar, ou sem `amplifier`, o valor é 0. Sem `ambient`, é false, sem `show_particles`, é true, e sem `show_icon`, é igual a `show_particles`. `amplifier` é um byte lido sem sinal, de 0 a 255. Versões futuras podem acrescentar chaves.

## id_translation_key

A chave de tradução do nome de um bloco, item ou tipo de entidade, como `block.minecraft.stone`. Uma tocha, uma placa, uma cabeça ou um estandarte em uma parede tem a chave do que fica de pé. A de um item vem do valor padrão de `item_name`. A entrada de um plugin tem uma no namespace do plugin, que um pacote de recursos pode traduzir. Retorna `not_found` para um item cujo nome é texto escrito, `unsupported` para outro registro, `bad_handle` para um handle que não nomeia nada e `wrong_phase` durante o carregamento.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 610 | 1.176 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_id_translation_key(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | O bloco, o item ou o tipo de entidade. |

Resultado: `str`. A chave.

## registry_names

Os IDs de um registro, inclusive os de um pacote de dados ou plugin, ou os das tags dele como os pacotes de dados as definem agora. `not_found` se o servidor não tiver esse registro. Para receitas há `recipe_names`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1524 | 1.900 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_registry_names(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, uint32_t tags, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `registry` | `str` | O registro, como `minecraft:enchantment` ou `minecraft:worldgen/biome`. |
| `tags` | `bool` | Se deve dar as tags dele em vez disso, sem o `#`. |

Resultado: `bytes`. Uma lista NBT de strings, na ordem do registro.

## tag_entries

As entradas de uma tag, como os pacotes de dados a definem agora. `not_found` se esse registro ou essa tag não existir.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1539 | 1.900 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_tag_entries(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `registry` | `str` | O registro ao qual a tag pertence, como `minecraft:item`. |
| `tag` | `str` | A tag, como `minecraft:logs`, sem o `#`. |

Resultado: `bytes`. Uma lista NBT com o ID de cada uma, na ordem da tag.

## registry_read

Uma entrada de um registro que os pacotes de dados definem, como um encantamento, uma música ou uma pintura. Ela não muda até o servidor reiniciar. `not_found` se esse registro ou essa entrada não existir, e `unsupported` para uma da qual o servidor só tem o ID: as que o jogo define em código, como os itens, e as poucas cujo arquivo não é um objeto, como uma função de densidade que é um número. Os efeitos estão disponíveis: `category`, `color` e `instant`, e os `attribute_modifiers` no primeiro nível, como os de um item.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1549 | 1.900 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_registry_read(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `registry` | `str` | O registro, como `minecraft:enchantment`. |
| `name` | `str` | O ID da entrada, como `minecraft:sharpness`. |

Resultado: `bytes`. Um composto NBT com os campos que o arquivo dela em um pacote de dados tem.

## block_table

Todos os blocos com seus estados e as propriedades deles, para ler uma vez: com eles um plugin pode trabalhar sozinho com números de estado. O número de um estado é o primeiro do bloco mais, para cada propriedade, a posição do valor vezes quantos estados as propriedades depois dela dão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1580 | 1.900 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_table(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Um composto NBT. Por bloco, na ordem dos IDs: `blocks` tem os nomes, as listas de inteiros `first` e `default` o primeiro estado e o padrão, `class` a posição em `classes` da classe Java que o vanilla tem para eles, e `starts`, que tem um a mais, onde as propriedades deles começam na lista de inteiros `of`. Ela tem posições em `properties`, uma lista de compostos com `name` e `values`. `states` é quantos estados existem.

## block_facts

Como é cada estado de bloco, onde quer que esteja, para ler uma vez.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1581 | 1.900 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_facts(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Um composto NBT. Por estado: as listas de bytes `light`, `map_color` e `sound`, uma posição em `sounds`, a lista de inteiros `shape`, uma posição em `shapes`, e a lista de inteiros `flags`. Por bloco: `hardness`, `resistance`, `push_reaction` (0 normal, 1 é destruído, 2 bloqueia, 3 é ignorado, 4 só pode ser empurrado), `redstone` (1 dá sinal, 2 é lido por comparadores, 3 os dois), `reacts` (1 faz algo quando um bloco ao lado muda, 2 ao ser colocado, 3 os dois) e `item`. Uma forma é uma lista com o canto mais baixo e o mais alto de cada caixa, seis números por caixa. As marcas são 1 sólido, 2 substituível, 4 nada com que colidir, 8 um cubo inteiro com que colidir, 16 líquido, 32 a lava põe fogo nele, 64 conduz redstone, 128 atualizações aleatórias, 256 pode esconder as faces ao lado, 512 tem um fluido, 1024 tem uma entidade de bloco, 2048 não solta nada sem a ferramenta certa, 4096 diz ele mesmo se sufoca, e 8192 que sufoca. A partir do bit 14, seis bits cada: as faces, baixo, cima, norte, sul, oeste e leste, que seguram algo inteiro, algo no meio e algo rígido.

## entity_type_flags

O que vale para todas as entidades de um tipo, do vanilla ou de um plugin. `not_found` se esse tipo não existir.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1664 | 1.900 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_type_flags(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `kind` | `str` | O ID do tipo, como `minecraft:pig`. |

Resultado: `u32`. Os bits de `EntityTypeFlag`. Pode haver mais no futuro, então ignore os que você não conhece.
