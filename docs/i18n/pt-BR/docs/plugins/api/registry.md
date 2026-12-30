---
title: Registros personalizados
description: Adicione blocos, itens, receitas e outras entradas próprias de um plugin antes de o mundo carregar.
---

# Registros personalizados

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Os plugins registram suas entradas ao carregar. Os novos IDs ficam no fim dos registros sincronizados. Consulte as regras de recarga em `registry_register` e `recipe_register`.

## registry_register

Registra uma entrada ao carregar o plugin. Os mundos salvam o ID com namespace. Com `reconfigure`, o mesmo plugin pode declarar o item novamente com alterações compatíveis nos valores padrão, em `swings` ou em `breaks_blocks` e manter o identificador de referência. Para um item com base do vanilla, use `reloadable:1b` para substituir a definição ou `{retired:1b}` para reservar o ID para as pilhas salvas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 97 | 1.0 | global, somente durante o carregamento | `registries` | `custom_registries` | independente da versão do protocolo |

```c
int32_t calcite_v1_registry_register(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | O registro. |
| `name` | `str` | O ID da entrada no namespace do plugin. |
| `definition` | `bytes` | A entrada como composto NBT, na estrutura definida pelo formato de datapack do registro ou pela documentação de referência. Um bloco ou uma entidade pode usar `display` com um ID de modelo de item do pacote de recursos servido pelo plugin. Uma entidade também precisa de `template`. |

Resultado: [`handle:registry_entry`](README.md#handles). A entrada.

## block_states_register

Define as propriedades de um bloco personalizado. As combinações recebem IDs consecutivos de estado, com formas, luz e sons para cada estado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 98 | 1.0 | global, somente durante o carregamento | `registries` | `custom_registries` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_states_register(uint64_t ctx, uint64_t block, const uint8_t* properties_ptr, size_t properties_len, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `block` | [`handle:registry_entry`](README.md#handles) | O bloco personalizado. |
| `properties` | `bytes` | Um composto NBT com as propriedades e as configurações de cada estado. |

Resultado: `u32`. O primeiro ID de estado do bloco. Os demais seguem em ordem de base mista.

## recipe_register

Registra uma receita durante o carregamento. Use o prefixo `minecraft:` com `crafting_shaped`, `crafting_shapeless`, `crafting_transmute`, `smelting`, `blasting`, `smoking`, `campfire_cooking`, `brewing`, `stonecutting`, `smithing_transform` ou `smithing_trim`. Pacotes de dados têm prioridade. Por padrão, as alterações exigem reiniciar o servidor. Com `plugin-reload-registry-policy=reconfigure`, uma recarga bem-sucedida substitui toda a lista de receitas deste plugin. As receitas omitidas são removidas. O limite é de 256 receitas por plugin e 1024 no total. Em receitas com formato, sem formato e de transmutação, defina `player_only` como true para excluir a fabricação automática e a mistura de corantes. Verifique as permissões do jogador em `craft_item`. O padrão é false. Para um ornamento, informe o identificador de `pattern` no lugar de `result`. O servidor ignora receitas cujo padrão não está disponível. Registre a receita personalizada e seu exemplo calcite:example por recipe_register após registrar o serializador. Receitas de serializadores personalizados dos datapacks mantêm apenas o tipo, portanto os exemplos devem ser declarados por esta API.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 233 | 1.6 | global, somente durante o carregamento | `registries` | `custom_registries` | independente da versão do protocolo |

```c
int32_t calcite_v1_recipe_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | ID da receita no espaço de nomes deste plugin, com até 256 bytes. |
| `definition` | `str` | JSON de pacote de dados com até 8192 bytes. Resultados e ingredientes da grade aceitam itens do jogo ou itens baseados neles que o plugin já registrou. Desde a 1.107, um espaço da grade também pode ser uma única tag de itens, como `#minecraft:planks`. Na grade, `{item, components}` exige correspondência exata de cada componente indicado, incluindo os valores padrão do item. Essas receitas ficam fora do livro de receitas. Resultados e verificações na grade aceitam nomes, descrição, modelo de item, dados de modelo personalizados, `minecraft:potion_contents` e `minecraft:potion_duration_scale` (ponto flutuante de 0 a 64). Uma poção pode combinar uma base do jogo com até 32 efeitos personalizados (1–1000000 ticks, amplificador de 0 a 255). As estações aceitam como entrada IDs do jogo ou listas não vazias de IDs. O cozimento e o cortador de pedras usam um único `ingredient`. O cozimento exige `cookingtime` (1–32767 ticks). O campo opcional `experience` aceita de 0 a 32767 e deve ser 0 em fogueiras. Na fabricação de poções, `input` e `reagent` são objetos com `item` e o filtro opcional `potion_contents.potions` para poções base. `output` gera um item por frasco compatível. A ferraria exige `base`, aceita `template` e `addition` opcionais e gera um único item em `result`. A transmutação recebe IDs do jogo ou listas sem sobreposição para `input` e `material`. Copia as alterações de componentes da entrada para um único `result` distinto do jogo, sem sobrescrever componentes. `material_count` fixa de 1 a 8 espaços, com padrão 1. Na fermentação, filtre `potion_contents.effects` com `contains`, `count` e `size`. Cada teste associa IDs de efeitos a intervalos opcionais de `duration` e `amplifier` e aos booleanos `ambient` e `visible`. Cada lista e teste aceita de 1 a 32 entradas. Se indicar `potions` e `effects`, ambos devem corresponder. |

Retorna 0 se a operação for bem-sucedida.

## recipe_stream

Codifica as receitas da tabela ativa para clientes modificados. Inclui receitas de pacotes de dados carregados e declarações de plugins que um codec de fluxo vanilla compatível consiga representar. Serializadores de fabricação personalizados podem fornecer um exemplo shaped ou shapeless validado em `calcite:example`. Receitas apenas para jogadores são incluídas. Ingredientes com condições de componentes e matchers personalizados sem exemplo são omitidos. Retorna `wrong_phase` antes de as receitas estarem prontas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 431 | 1.37 | global, region, net, server, live | `modded_clients` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_recipe_stream(uint64_t ctx, const uint8_t* serializers_ptr, size_t serializers_len, uint64_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `serializers` | `str` | IDs com namespace dos serializadores compatíveis com o cliente, separados por espaços. Limite de 32 KiB. |
| `offset` | `u64` | Primeiro byte a ler. Cada chamada retorna até 1 MiB. Avance pelo número de bytes recebidos até o resultado ficar vazio, mantendo os demais argumentos. Leia tudo em um único callback, pois as receitas podem mudar entre um e outro. |

Resultado: `bytes`. A quantidade de grupos como VarInt. Cada grupo contém o ID do serializador, a quantidade de receitas como VarInt e, para cada receita, seu ID e o corpo do codec de rede vanilla.

## recipe_holders_stream

Codifica as receitas ativas como recipe holders vanilla, incluindo os tipos de receita presentes. Serializadores de fabricação personalizados podem fornecer um exemplo shaped ou shapeless validado em `calcite:example`. Receitas apenas para jogadores são incluídas. Ingredientes com condições de componentes e matchers personalizados sem exemplo são omitidos. Retorna `wrong_phase` antes de as receitas estarem prontas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 433 | 1.37 | global, region, net, server, live | `modded_clients` | `raw_packets` | vinculada à versão do protocolo |

```c
int32_t calcite_v1_recipe_holders_stream(uint64_t ctx, uint64_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `offset` | `u64` | Primeiro byte a ler. Cada chamada retorna até 1 MiB. Avance pelo número de bytes recebidos até o resultado ficar vazio, mantendo os demais argumentos. Leia tudo em um único callback, pois as receitas podem mudar entre um e outro. |

Resultado: `bytes`. Quantidade de tipos e seus IDs de registro em VarInt, seguidos da quantidade de receitas em VarInt. Cada receita contém seu identificador, o ID do serializador em VarInt e o corpo do codec de rede vanilla.

## data_pack_file

Adiciona um arquivo ao data pack deste plugin, `plugin/<id>`, como se o plugin o trouxesse. Use para arquivos que dependem da configuração do plugin. Ele vence um arquivo que o plugin traga no mesmo caminho, e uma segunda chamada para um caminho substitui a primeira. Os arquivos valem só para esta inicialização, então adicione-os toda vez que o plugin carregar. Só para um plugin que roda de forma nativa, como o `data/` de um pacote. Um plugin WASM recebe `unsupported`. Com `require-trusted-plugins=true` eles são deixados de fora, a menos que o plugin seja confiável. Um plugin que adiciona arquivos não pode ser recarregado com o servidor no ar. `data_pack_put` cria um segundo datapack, e plugins WASM também podem usá-lo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 506 | 1.134 | global, somente durante o carregamento | `registries` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_pack_file(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* contents_ptr, size_t contents_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `path` | `str` | O caminho do arquivo no pacote, `data/<namespace>/` e mais, como `data/kettle/recipe/infusion.json`, com até 200 bytes. Cada parte tem só letras minúsculas, dígitos, `_`, `-` e `.`, no máximo 100, não começa nem termina com `.` e não é um nome que o Windows abre como dispositivo, como `con`. Qualquer outra coisa retorna `bad_argument`, assim como um arquivo onde outro adicionado precisa de uma pasta. |
| `contents` | `bytes` | Os bytes do arquivo. |

Retorna 0 se a operação for bem-sucedida.

## loot_table_add

Adiciona grupos a uma tabela de saque durante o carregamento. Eles são sorteados depois dos da tabela, na ordem de carregamento dos plugins, e adicionados de novo sempre que os pacotes de dados carregam. Nenhum código do plugin roda quando a tabela é sorteada. O servidor registra uma adição que não consegue usar e carrega a tabela sem ela. Por padrão, as alterações exigem reiniciar o servidor. Com `plugin-reload-registry-policy=reconfigure`, uma recarga substitui toda a lista deste plugin e as tabelas mudam no próximo `/reload`. O limite é de 256 adições por plugin e 1024 no total.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 548 | 1.157 | global, somente durante o carregamento | `registries` | `custom_registries` | independente da versão do protocolo |

```c
int32_t calcite_v1_loot_table_add(uint64_t ctx, const uint8_t* table_ptr, size_t table_len, const uint8_t* definition_ptr, size_t definition_len, uint32_t flags);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `table` | `str` | O ID da tabela, como `minecraft:chests/simple_dungeon` ou `minecraft:blocks/stone`, com até 256 bytes. |
| `definition` | `str` | JSON de pacote de dados com até 8192 bytes: um objeto que contém só `pools`, uma lista não vazia de grupos de saque. |
| `flags` | `u32` | Flags de `LootAdd`. Com 0, uma tabela que vem de um dos pacotes de dados do mundo não é alterada, e com `data_packs` os grupos são adicionados ali também. |

Retorna 0 se a operação for bem-sucedida.

## advancement_list

Lista os progressos que o servidor carregou, depois de aplicados todos os pacotes de dados. Leia todas as páginas em uma única chamada, pois um recarregamento pode mudar a lista. Retorna `bad_argument` se `after` for inválido, `not_found` se ele não estiver mais carregado e `unsupported` em uma chamada sem acesso aos dados do servidor. Com `whole_world`, `advancement_ids` dá todos de uma vez no escopo do servidor.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 586 | 1.171 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_advancement_list(uint64_t ctx, const uint8_t* after_ptr, size_t after_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `after` | `str` | Comece com uma string vazia. Para obter a próxima página, passe o último ID retornado. A leitura começa depois dele. |

Resultado: `str`. IDs completos na ordem do servidor, um por linha, até 1.024 deles e 1 MiB. Vazio no fim da lista.

## advancement_info

Lê um progresso carregado, depois de aplicados todos os pacotes de dados. Nunca lê um arquivo. Retorna `bad_argument` se o ID for inválido, `not_found` se o progresso não existir, `budget_exceeded` acima de 1 MiB e `unsupported` em uma chamada sem acesso aos dados do servidor.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 587 | 1.171 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_advancement_info(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `id` | `str` | O ID do progresso. O espaço de nomes padrão é `minecraft`. |

Resultado: `bytes`. Um composto NBT sem nome. `id`, `parent` e `root` são strings, `children` e `criteria` são listas de strings e `requirements` é uma lista dessas listas, em que basta um critério de cada uma. `name` é o componente de texto que o chat mostra. `display` é um composto com `title`, `description`, `icon`, `frame` (`task`, `goal` ou `challenge`), `background` e os indicadores do tipo byte `show_toast`, `announce_to_chat` e `hidden`. `parent` falta em uma raiz ou se o progresso superior não estiver carregado, `root` se algum ancestral não estiver carregado, `display` se o progresso nunca for mostrado e `background` se não houver um. Versões futuras podem acrescentar campos.

## advancement_ids

Todos os progressos que existem, inclusive os que só dão receitas, em uma única lista. `advancement_list` dá os mesmos IDs página por página como texto, também em uma chamada de região.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1518 | 1.900 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_advancement_ids(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Uma lista NBT com o ID de cada um, na ordem em que o servidor os mantém.

## advancement_read

O que é um progresso: como aparece, onde fica na árvore e o que exige. `not_found` se nenhum tiver este ID.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1519 | 1.900 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_advancement_read(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `id` | `str` | O ID dele. O espaço de nomes padrão é `minecraft`. |

Resultado: `bytes`. Um composto NBT: `id`, `name` como aparece no chat, `criteria`, uma lista com os nomes dos critérios, `requirements`, uma lista de listas deles em que basta um de cada, `parent` se tiver, `root` e `children`, por ID. Um que é exibido também tem `display` com `title`, `description`, `icon`, `frame` (`task`, `goal` ou `challenge`), `background` se tiver, `toast`, `announce`, `hidden`, `x` e `y`.

## recipe_add

Adiciona uma receita com o servidor em execução. Ela fica até `/reload`, uma reinicialização ou `recipe_remove`. `conflict` se já houver uma com esse ID e `bad_argument` se não for uma receita.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1540 | 1.900 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_recipe_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* recipe_ptr, size_t recipe_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O ID da receita, em qualquer namespace. |
| `recipe` | `bytes` | Um composto NBT com os campos que uma receita de pacote de dados tem. O resultado é uma pilha de itens completa com quaisquer componentes. Um ingrediente pode ser um composto com `calcite:exact`, uma lista de pilhas de itens, para aceitar só essas. O resultado de uma receita de ferraria também tem os componentes da base, a menos que `calcite:copies` seja falso. Uma receita de fabricação, ferraria ou cozimento com `calcite:by_claim` verdadeiro só corresponde onde uma reivindicação de `recipes` a nomeia. |

Retorna 0 se a operação for bem-sucedida.

## recipe_remove

Remove uma receita até `/reload` ou uma reinicialização, inclusive de um pacote de dados. `not_found` se essa receita não existir.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1541 | 1.900 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_recipe_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O ID da receita. |

Retorna 0 se a operação for bem-sucedida.

## recipe_reset

Volta as receitas ao que os pacotes de dados definem, ou remove todas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1542 | 1.900 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_recipe_reset(uint64_t ctx, uint32_t empty);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `empty` | `bool` | Se todas as receitas devem ser removidas. |

Retorna 0 se a operação for bem-sucedida.

## recipe_names

O ID de cada receita, na ordem em que o servidor as testa.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1543 | 1.900 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_recipe_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Uma lista NBT de strings.

## recipe_read

Uma receita, como `recipe_add` a recebe. `not_found` se essa receita não existir.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1544 | 1.900 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_recipe_read(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O ID da receita. |

Resultado: `bytes`. Um composto NBT com os campos da receita.

## recipe_match

O que uma grade de fabricação faria, sem fabricar. Usa as receitas como estavam quando a chamada começou. `not_found` se não fizer nada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1545 | 1.900 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_recipe_match(uint64_t ctx, int32_t width, int32_t height, const uint8_t* items_ptr, size_t items_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `width` | `i32` | A largura da grade, de 1 a 3. |
| `height` | `i32` | A altura da grade, de 1 a 3. |
| `items` | `bytes` | Um composto NBT com as pilhas de itens por espaço, contadas a partir de 0, linha por linha. Omita os espaços vazios. |

Resultado: `bytes`. Um composto NBT com `recipe`, o ID dela, `result`, a pilha que ela faz, e `remaining`, as pilhas que ficam na grade por espaço, como baldes vazios.

## advancement_load

Adiciona um progresso com o servidor em execução. O resto da chamada pode lê-lo e concedê-lo, e os clientes ficam sabendo quando o tick termina, com o aviso se ele tiver sido concedido até lá. `keep` diz se o mundo o guarda, no pacote de dados `bukkit`, como o Paper faz. Um que não é guardado fica até `/reload` ou uma reinicialização. `conflict` se já houver um com esse ID e `bad_argument` se não for um progresso ou, com `keep`, se o ID não puder ser o nome de um arquivo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1645 | 1.900 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_advancement_load(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* json_ptr, size_t json_len, uint32_t keep);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `id` | `str` | O ID dele. O espaço de nomes padrão é `minecraft`. |
| `json` | `str` | O progresso, como o arquivo de um pacote de dados o tem. |
| `keep` | `bool` | Se o mundo o guarda. |

Retorna 0 se a operação for bem-sucedida.

## advancement_remove

Tira um progresso do que o mundo guarda para `advancement_load`. Como no Paper, ele fica até `/reload` ou uma reinicialização, então ainda pode ser concedido a um jogador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1646 | 1.900 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_advancement_remove(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `id` | `str` | O ID dele. O espaço de nomes padrão é `minecraft`. |

Resultado: `bool`. Se o mundo o guardava.

## brew_mix_add

Adiciona uma mistura para suportes de poções com o servidor em funcionamento. Ela usa uma unidade do ingrediente e transforma cada garrafa que aceita no resultado. As misturas vêm antes das receitas, a última adicionada primeiro. Elas não ficam na lista de receitas, mas `recipe_read` e `recipe_remove` aceitam seus IDs. Permanece até uma reinicialização, `brew_mix_remove` ou o recarregamento dos plugins. `conflict` se já houver uma mistura ou uma receita com o ID, e `bad_argument` se não for uma mistura.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1700 | 1.900 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_brew_mix_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* mix_ptr, size_t mix_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O ID da mistura, em qualquer namespace. |
| `mix` | `bytes` | Um composto NBT com `input`, o que vai nos espaços das garrafas, `ingredient` e `result`, uma pilha de itens completa com quaisquer componentes. Os dois primeiros são um ingrediente como `recipe_add` aceita, ou `calcite:asks` para que o evento `brew_mix` pergunte sobre cada pilha. Os espaços deixam entrar itens e não pilhas, então com `calcite:asks` diga quais em `input_items` e `ingredient_items`, cada um também um ingrediente. Sem o segundo, a mistura nunca é preparada, a menos que outra receita aceite o item do ingrediente. |

Retorna 0 se a operação for bem-sucedida.

## brew_mix_remove

Remove uma mistura. `not_found` se essa mistura não existir.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1701 | 1.900 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_brew_mix_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O ID da mistura. |

Retorna 0 se a operação for bem-sucedida.

## brew_mix_reset

Remove todas as misturas que os plugins adicionaram.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1702 | 1.900 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_brew_mix_reset(uint64_t ctx);
```

Retorna 0 se a operação for bem-sucedida.

## data_pack_put

Coloca um arquivo em um segundo datapack do plugin, `plugin/<id>/made`, que é carregado depois dos datapacks do mundo e da pasta `data` do plugin. Plugins nativos e WASM podem usá-lo, ao contrário de `data_pack_file`, que adiciona arquivos ao datapack que o plugin traz. O datapack pode adicionar entradas a qualquer registro e tag de qualquer namespace, e mudar o que o jogo tem. O datapack é criado de novo a cada vez que o plugin é carregado, então dê todos os arquivos a cada vez. Com o servidor em execução, o plugin só pode ser recarregado se der os mesmos arquivos. Retorna `bad_argument` se o caminho ou o JSON estiver errado, com o motivo em `last_error`. Retorna `denied` sem a capacidade `console` para o que pode executar comandos: `function`, `structure`, `worldgen`, `trial_spawner` e as tags de funções. Se o datapack não puder ser lido quando o servidor iniciar, o servidor desativa o plugin e inicia sem ele.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1703 | 1.900 | global, somente durante o carregamento | `registries` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_pack_put(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* contents_ptr, size_t contents_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `path` | `str` | O caminho do arquivo no datapack, como `data/my_plugin/enchantment/zap.json`. A pasta de um overlay pode vir antes de `data`, e `pack.mcmeta` também é um arquivo. |
| `contents` | `bytes` | O conteúdo do arquivo, de no máximo 16 MiB. |

Retorna 0 se a operação for bem-sucedida.

## data_pack_read

Lê os arquivos JSON de uma pasta dos datapacks que são carregados, antes do mundo: o do próprio Minecraft, os do mundo e os dos plugins carregados antes deste. O que este plugin dá ainda não está lá. Retorna `bad_argument` se não for uma pasta que um datapack possa ter.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1704 | 1.900 | global, somente durante o carregamento | `registries` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_pack_read(uint64_t ctx, const uint8_t* folder_ptr, size_t folder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `folder` | `str` | A pasta em cada namespace, como `tags/item` ou `enchantment`. As pastas dentro dela também contam. |

Resultado: `bytes`. Um composto NBT com uma lista para o ID de cada arquivo: o arquivo como cada datapack o tem, como array de bytes, primeiro o do datapack mais baixo.
