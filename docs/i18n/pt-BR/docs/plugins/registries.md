---
title: Registros do jogo
description: Como adicionar blocos, itens, tipos de entidade, receitas e outras entradas de registro enquanto um plugin carrega, e como os clientes as veem.
---

# Registros do jogo

Um plugin adiciona entradas aos registros do jogo enquanto carrega, antes de o mundo carregar: blocos com seus estados, itens, tipos de entidade e o resto. Os registros só aceitam acréscimos. O ID numérico de uma entrada personalizada vem depois de todas as entradas do vanilla no seu registro, então nenhum ID do vanilla muda, e os salvamentos nomeiam as entradas pelo ID com namespace, então um mundo mantém seus blocos e itens personalizados quando uma atualização do plugin os numera de outro jeito. Depois que os plugins carregam, os registros ficam congelados, exceto que uma [recarga ao vivo](reloading.md) pode adicionar entradas que não sejam receitas se o operador definiu `plugin-reload-registry-policy=reconfigure`.

## Exemplo {#example}

Um bloco de lâmpada que se comporta como uma lâmpada de redstone, com uma propriedade `lit`, e o item que o coloca.

```calx
import calcite.attrs.{block, item, plugin}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    lamp: Lamp
    lamp_item: LampItem
}

@block("lamps:lamp", template: "minecraft:redstone_lamp")
pub struct Lamp {
    pub lit: bool = false
}

@item("lamps:lamp", base: "minecraft:redstone_lamp")
pub struct LampItem {
    pub block: String = "lamps:lamp"
}
```

| Atributo | Registra |
| --- | --- |
| `@block(id, template:)` | Um bloco que se comporta como `template` (padrão `minecraft:stone`). Cada campo é uma das suas propriedades: um `bool` tem os valores `false` e `true`, um inteiro os de `@range(min, max)`, que cabem no seu tipo e, se começam dentro de um `i32`, não passam de 2.147.483.647, e uma `String` os de `@values("a", "b")`, escritos com letras minúsculas, dígitos e `_`. O valor padrão de cada campo é um literal, e esses valores formam o seu estado padrão. Um bloco tem no máximo 65.536 estados. |
| `@item(id, base:)` | Um item cujas chaves de definição são os seus campos com os valores padrão: `max_stack` (`i32`), `components` (uma `String` com o SNBT de um compound, como `#"{'minecraft:rarity': 'rare'}"#`), `block` e `base` (`String`) e `creative` (`bool`). `base` pode ser o argumento em vez de um campo. Um campo com outro nome ou outro tipo, ou um valor que o servidor recusa, como um `max_stack` fora de 1 a 99 ou um `block` ou `base` que não é um ID, faz o build falhar. |
| `@entity(id)` | Um tipo de entidade, do mesmo jeito, com `template` e `display` (`String`), `width`, `height` e `eye_height` (`f32`), `category` (`String`), `tracking_range` e `update_interval` (`i32`), `fire_immune` e `summonable` (`bool`), `data` (uma `String` com o SNBT de uma lista de compounds de slots) e `callbacks` (`List<String>`). O servidor verifica o `codec` de um slot de `data`, e se o seu `default` cabe nele, ao carregar o plugin. |

As chaves que um campo não consegue dar, como a `resistance` de um bloco ou o sinal de redstone dele em alguns estados, são registradas com `registry_register` e `block_states_register` numa parte própria. A mesma lâmpada, tão resistente a explosões quanto a pedra e dando um sinal de redstone de 15 quando acesa:

```calx
import calcite.{AbiError, GlobalCtx, REGISTRY_BLOCK, REGISTRY_ITEM, STATUS_BAD_ARGUMENT}
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    content: Content
}

pub struct Content {}

impl Part for Content {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        let lamp = try ctx.registry_register(REGISTRY_BLOCK, String("lamp"), try nbt(#"{template: "minecraft:redstone_lamp", resistance: 6.0f, item: "lamps:lamp"}"#))
        _ = try ctx.block_states_register(lamp, try nbt(#"{properties: {lit: ["false", "true"]}, states: [{when: {lit: "true"}, weak: 15}]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("lamp"), try nbt(#"{block: "lamps:lamp", base: "minecraft:redstone_lamp"}"#))
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

Registrar exige a capacidade `registries`, que o servidor concede quando o `plugin.toml` a pede, a menos que o operador a negue. Com `require-trusted-plugins=true`, o operador precisa adicionar o plugin a `trusted-plugins` ou conceder a capacidade ([capacidades](capabilities-and-budgets.md#capabilities)):

```toml
# plugins/capabilities.toml
[plugins.lamps]
grant = ["registries"]
```

## Chamadas {#calls}

Estas chamadas só funcionam na instância global enquanto o plugin carrega. `recipe_register` tem uma [seção própria](#recipes).

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `registry_register(registry, name, definition)` | Adiciona uma entrada a um registro `REGISTRY_*` e retorna seu handle. `name` fica no namespace do plugin, o ID dele: `lamp` e `lamps:lamp` são a mesma coisa. `definition` é um compound NBT com as chaves abaixo. | `missing_capability` sem `registries`. `wrong_phase` depois do carregamento. `bad_argument` para um registro que não existe, um nome que não é um ID, está em outro namespace ou é reservado (em `minecraft` ou `calcite`, ou uma entrada que o vanilla tem), ou uma definição que não é um compound NBT ou não pode ser lida, para um item sem `base` sem `modded_clients`, para um bloco com um `shown` que não é um estado de bloco do vanilla, e para um bloco que um cliente vanilla preveria de outro jeito do que o servidor o tem, sem `modded_clients`. `conflict` para um nome já usado. `budget_exceeded` para uma definição grande demais para a chamada. |
| `block_states_register(block, properties)` | Dá a um bloco personalizado seus estados e retorna o ID do primeiro estado. Os demais seguem em ordem de base mista, com as propriedades em ordem de nome e a última variando mais rápido. | `missing_capability`, `wrong_phase` depois do carregamento, para um bloco cujos estados já foram dados, ou quando o próximo bloco já foi registrado. `bad_handle` para um handle que não é de um bloco personalizado. `denied` para o bloco de outro plugin. `bad_argument` para propriedades que não podem ser lidas, um `shown` que não é um estado de bloco do vanilla ou, sem `modded_clients`, um estado que um cliente vanilla preveria de outro jeito do que o servidor o tem. `budget_exceeded`. |

`properties` é um compound com `properties`, a lista de valores de cada propriedade; `default`, os valores do estado padrão; e `states`, uma lista de compounds, cada um com `when`, os valores de propriedade que ele cobre, e as chaves de bloco de luz, forma e sinais que esses estados têm de próprio. Os nomes e valores das propriedades são letras ASCII, dígitos, `_`, `-`, `.` e `+`, que um comando lê sem aspas. Um bloco pode ter até 65.536 estados. Valores que sobem de um em um a partir de um `i32`, como `0`, `1` e `2`, formam uma propriedade inteira, que guarda um `i32`, então valores que começam em 2.147.483.647 ou antes e passam dele são recusados com `bad_argument`. Os estados de um bloco também podem ir na definição dele, com as mesmas chaves. Dê os estados antes de registrar o próximo bloco: um bloco sem nenhum tem um único estado.

`id_resolve` encontra as entradas personalizadas pelo nome, como encontra as do vanilla.

## O que pode ser registrado {#what-can-be-registered}

| Registro | Chaves da definição |
| --- | --- |
| `REGISTRY_BLOCK` | `template`, o bloco do vanilla cujo comportamento ele tem (padrão `minecraft:stone`); `shown`, o estado do vanilla que os clientes vanilla veem no lugar dele, como `minecraft:oak_slab[type=top]`; `hardness`, `resistance`, `sound`; `light` e `opacity`, de 0 a 15; `collision` e `outline`, listas de caixas `[x0, y0, z0, x1, y1, z1]` em dezesseis avos de bloco; `weak`, `strong` e `conductor`, seu sinal de redstone; `replaceable`, `random_ticks`; `block_entity`; `item`; e seus estados. |
| `REGISTRY_ITEM` | `max_stack`, de 1 a 99 (padrão 64); `components`, os componentes de dados que toda pilha tem, a menos que ela diga outra coisa; `block`, o bloco que ele coloca; `base`, o item do vanilla que os clientes vanilla veem no lugar dele; `creative`, se um jogador no criativo pode criá-lo (padrão true). |
| `REGISTRY_DATA_COMPONENT_TYPE` | `codec`, `persistent`, `synced`. |
| `REGISTRY_BLOCK_ENTITY_TYPE` | `blocks`, os blocos em que ela pode estar; `ticks`; `sync`, se as alterações são enviadas aos jogadores do chunk. |
| `REGISTRY_ENTITY_TYPE` | `template`, o tipo do vanilla mostrado a clientes sem o tipo personalizado; `width` e `height`, cada um finito e de 0 ou mais (0 por 0 como o `marker` do vanilla), e `eye_height`; `category`; `tracking_range` em chunks e `update_interval` em ticks; `fire_immune`, `summonable`; `data`, seus próprios slots de dados sincronizados. |
| `REGISTRY_FLUID` | `block`, `bucket`, `tick_rate`, `spread` (de 1 a 8), `source_conversion`. |
| `REGISTRY_MENU` | `slots`, `screen`. |
| `REGISTRY_PARTICLE_TYPE` | `always_show`, `codec`. |
| `REGISTRY_SOUND_EVENT` | `range`, a distância fixa em que é ouvido. |
| `REGISTRY_RECIPE_SERIALIZER` | `codec`. |
| `REGISTRY_COMMAND_ARGUMENT_TYPE` | `codec`; `fallback`, um tipo de argumento do vanilla (padrão `brigadier:string`). |
| `REGISTRY_MOB_EFFECT` | `category`, `beneficial`, `harmful` ou `neutral`; `color`, `0xRRGGBB`; `instant`. |

As chaves que uma entrada não tem ficam com o padrão, e as chaves que o host não conhece são mantidas. Blocos e tipos de entidade também aceitam `callbacks`, os métodos que o plugin trata por eles, abaixo. Todos os outros registros, como biomas, encantamentos e tipos de dano, mantêm a definição como foi dada, que é o conteúdo de data pack da entrada; o host não a verifica.

## Callbacks {#callbacks}

O host chama o plugin que registrou um bloco ou tipo de entidade personalizado para cada callback que o `callbacks` dele lista, com o tipo de chamada `callback`. O alvo é o handle da entrada de registro do tipo, e a entrada é o bit do callback como `u32` little-endian, seguido do layout dele.

| Callback | Quando é chamado | Resposta |
| --- | --- | --- |
| `neighbor` de bloco | Depois do do template, quando um bloco vizinho muda. | Um atraso, ou nada. |
| `tick` de bloco | Depois do do template, quando chega um tick agendado para ele. | Um atraso, ou nada. |
| `random_tick` de bloco | Depois do do template, quando recebe um tick aleatório. Os estados dele recebem ticks aleatórios, a menos que um estado diga o contrário. | Um atraso, ou nada. |
| `place` de bloco | Depois do do template, quando é colocado. | Um atraso, ou nada. |
| `use` de bloco | Antes do do template, quando um jogador o usa. | 1 quando o plugin tratou o uso, e então o uso do template não roda, ou nada. |
| `break` de bloco | Depois do do template, quando um jogador o quebra fora do modo criativo com algo que o coleta, onde o `playerDestroy` do vanilla roda. | Nada. |
| `tick` de entidade | Depois do próprio tick, quando o turno dela termina. | Nada. |
| `physics` de entidade | Depois de `tick`, com a posição e o movimento da entidade. | Um `Vec3`, o movimento a aplicar nela, com cada eixo finito e de no máximo 10 blocos. O servidor a para nos blocos. Não retornar nada a deixa parada. |
| `interact` de entidade | Antes do padrão, quando um jogador a usa. | 1 quando o plugin tratou o uso, e então o padrão não roda, ou nada. |
| `collide` de entidade | Quando outra entidade se sobrepõe a ela. Nenhuma das duas é empurrada. | Nada. |
| `hurt` de entidade | Quando ela é atingida, depois de qualquer provedor de combate, com o tipo de dano, o atacante e a quantidade. | 1 para receber o golpe. 0 ou nada o ignora, então um tipo sem este callback não pode ser ferido. |

Um atraso é um `u32` little-endian de 1 a 72000 ticks, depois dos quais o bloco recebe outro tick, se ainda estiver no mesmo estado. Qualquer outra resposta faz a chamada falhar, e uma chamada que falha não muda nada.

As chamadas rodam na thread de ticks, na região do bloco ou da entidade, com o orçamento de tick, e podem ler os blocos da região com `block_get`, `blocks_read` e `world_top_y`, defini-los com `block_set` e `blocks_write`, e usar as [chamadas de entidade](entities.md#calls) no que está ali. O que elas definem entra na fila atrás das chamadas que já esperam. `use`, `break` e `interact` rodam quando o jogador age. Os outros callbacks de um bloco entram na fila do nível dele e são chamados quando termina o passo que os causou, como um tick agendado ou um pacote de um jogador, na ordem em que vieram, e as chamadas que eles causam entram na fila atrás deles. Uma cadeia com mais de 512 chamadas para ali, e o servidor registra no log o que pulou.

Com o SDK, `@block` e `@entity` aceitam um argumento `on_` para cada callback, com o nome da função que ele chama, e adicionam o callback a `callbacks`:

```calx
import calcite.{BlockPlaceCall, BlockTickCall, BlockUseCall, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{block}

@block("lamps:lamp", template: "minecraft:redstone_lamp", on_use: "lamp_use", on_place: "lamp_place", on_tick: "lamp_tick")
pub struct Lamp {
    pub lit: bool = false
}

// A use on the lamp's top face is the plugin's; any other is the redstone lamp's.
fn lamp_use(ctx: RegionCtx, call: BlockUseCall) -> bool ! AbiError {
    if call.face != 1 {
        return false
    }
    try ctx.log(LOG_LEVEL_INFO, "lamp used at {call.x} {call.y} {call.z}")
    return true
}

// A placed lamp ticks a second later, and each tick schedules the next.
fn lamp_place(_ctx: RegionCtx, _call: BlockPlaceCall) -> u32 ! AbiError {
    return 20
}

fn lamp_tick(ctx: RegionCtx, call: BlockTickCall) -> u32 ! AbiError {
    try ctx.log(LOG_LEVEL_INFO, "lamp ticked at {call.x} {call.y} {call.z}")
    return 20
}
```

As funções `on_neighbor`, `on_tick`, `on_random_tick` e `on_place` de um bloco retornam um atraso, 0 para nenhum; `on_use` e o `on_interact` de uma entidade retornam se trataram o uso; `on_break`, e o `on_tick` e o `on_collide` de uma entidade, não retornam nada. O `on_physics` de uma entidade retorna um `Vec3?`, e o `on_hurt` dela, se ela recebe o golpe.

Um fogo-fátuo que sobe 0,02 bloco por tick e ignora tudo que não seja magia:

```calx
import calcite.{EntityHurtCall, EntityPhysicsCall, RegionCtx, RegistryEntry, Vec3}
import calcite.attrs.{entity, plugin}

@plugin(id: "wisps", name: "Wisps", version: "0.1.0")
pub struct Wisps {
    wisp: Wisp
}

@entity("wisps:wisp", on_physics: "wisp_move", on_hurt: "wisp_hurt")
pub struct Wisp {
    pub template: String = "minecraft:interaction"
    pub width: f32 = 1.0f32
    pub height: f32 = 1.0f32
    pub eye_height: f32 = 0.85f32
    pub summonable: bool = true
}

fn wisp_move(_ctx: RegionCtx, call: EntityPhysicsCall) -> Vec3? ! AbiError {
    return some(Vec3 { x: call.vx, y: 0.02, z: call.vz })
}

fn wisp_hurt(ctx: RegionCtx, call: EntityHurtCall) -> bool ! AbiError {
    return (try ctx.id_name(RegistryEntry { raw: call.damage_type })) == "minecraft:magic"
}
```

Um bloco personalizado indica o tipo de entidade de bloco em `block_entity`. Com `ticks: 1b` nesse tipo, o plugin que o registrou recebe uma chamada a cada tick em que a entidade pode ser atualizada, na ordem das entidades de bloco. O alvo é o identificador da entrada do tipo; a entrada é `BLOCK_CALLBACK_TICK` seguido de `BlockTickCall`, e a resposta deve estar vazia. Use `block_entity_nbt_read` e `block_entity_nbt_merge` para os dados salvos. Com `sync: 1b` (o padrão), as alterações e os dados iniciais do chunk são enviados aos clientes com um remapeamento ou uma visualização vanilla do tipo.

## Clientes {#clients}

Biomas, tipos de dimensão, encantamentos e tipos de dano são registros sincronizados: o servidor os envia a cada cliente durante a configuração, e as entradas personalizadas são acrescentadas ao que ele envia.

Os demais registros não são enviados durante a configuração. Blocos, itens com `base` e entidades com `template` têm uma representação vanilla. Árvores de comandos nomeiam o `fallback` do tipo de argumento personalizado. Um cliente com mods pode usar seus próprios IDs pelo [remapeamento](raw-packets.md#registry-remapping) da conexão.

### Blocos em clientes vanilla {#blocks-on-vanilla-clients}

Cada estado de um bloco personalizado é enviado como um estado do vanilla: o que o `shown` dele nomeia ou, por padrão, o estado do template dele com os mesmos valores nas propriedades que os dois têm. As propriedades que um `shown` deixa de fora recebem os valores do estado personalizado onde o bloco mostrado as tem. Uma entidade de bloco de um tipo personalizado é enviada como o tipo do vanilla do bloco com que os blocos dela são mostrados, quando todos são mostrados com o mesmo, e senão não é enviada.

Uma propriedade com o mesmo nome de uma do template dá a cada estado o comportamento do estado correspondente do template: um bloco com template `minecraft:redstone_lamp` e uma propriedade `lit` dá luz 15 quando aceso, e um com template `minecraft:oak_door` e as propriedades da porta tem a forma da porta em cada estado. Um valor que a propriedade do template não tem recebe o padrão do template. As chaves que a definição dá prevalecem sobre as do template.

Um cliente vanilla prevê parte do que um bloco faz: as formas de colisão e de contorno, a luz e a opacidade, o fluido, se ele é substituível, a dureza e o que usá-lo faz. O servidor recusa um bloco cujo estado difere do estado mostrado em qualquer um desses pontos, a menos que o plugin tenha `modded_clients`, já que um cliente vanilla colidiria com ele, o iluminaria, o mineraria ou o usaria de outro jeito que o servidor. Um bloco com um callback `use` não pode ser mostrado como um bloco cujo uso o cliente prevê, como um baú ou uma porta. Um bloco que mantém o uso do template precisa de todas as propriedades do template, com os valores do template na mesma ordem. Também é recusado um bloco mostrado como um cuja forma o cliente move conforme onde ele está ou o que está sobre ele, como uma flor, o bambu, o andaime ou a neve fofa, já que o servidor não move a forma de um bloco personalizado. Sons, sinais de redstone, resistência a explosões e ticks aleatórios não são previstos e podem diferir. Um `shown` que não é um estado de bloco do vanilla é recusado com ou sem `modded_clients`.

As tags de blocos e as estatísticas enviadas a um cliente vanilla deixam de fora os blocos personalizados. Uma conexão com o próprio remapeamento de blocos, e toda conexão enquanto um plugin remapeia blocos para o servidor, recebe os IDs remapeados no lugar. Um mundo salva os blocos personalizados por ID, e um servidor sem o plugin os lê como ar.

Defina `display` no bloco ou na entidade com um ID de modelo de item como `lamps:lamp`. Use `display: "lamps:lamp"` em `@block`; em `@entity`, use um campo `display` e um `template`. Inclua `assets/lamps/items/lamp.json` no pacote de recursos do plugin. Só os clientes vanilla que carregarem o pacote verão a exibição extra, centralizada no bloco ou acompanhando a entidade. O modelo vanilla ainda determina a colisão e as caixas de acerto. A exibição não é salva nem aceita interações.

### Itens em clientes vanilla {#items-on-vanilla-clients}

A `base` de um item é um item do vanilla que não é ar, e todo cliente recebe uma pilha do item como uma pilha da base dele: os componentes do próprio item sobre os da base, com `custom_data` contendo `"calcite:item"` com o ID do item. Assim a pilha tem o nome, o tamanho de pilha e os outros componentes do item, e tem a aparência da base. Um item sem `item_name` próprio recebe o nome pela chave de tradução, `item.<namespace>.<path>`, que um pacote de recursos pode dar, e senão pelo caminho com cada palavra em maiúscula: `lamps:lamp` é `Lamp`. As receitas, o livro de receitas e os componentes que listam itens, como `repairable`, dão a base onde dariam o item. As tags de itens deixam o item de fora, e as estatísticas dele não são enviadas.

O servidor recusa um item sem `base`, a menos que o plugin tenha a capacidade `modded_clients`, já que só um cliente com um mod que adicione o item consegue mostrá-lo.

Um item cujos `components` o tornam `enchantable` aceita os encantamentos que a `base` dele aceita: na mesa de encantamentos e na bigorna, com `/enchant` e em saques. Com `base: "minecraft:mace"` e `enchantable: {value: 15}` ele aceita `minecraft:density`, mas não `minecraft:sharpness`. Um pacote de dados que muda o que a base aceita muda isso também para o item. Um item sem `enchantable`, como o botão de um menu que parece uma espada, não aceita nada pela base. Um encantamento cujo `supported_items` cita um item, ou uma tag em que ele está, pode ser posto nele seja qual for a base. Só uma `minecraft:mace` faz o ataque esmagador da maça, então Densidade, que o reforça, não faz nada em um item que só tem a aparência de uma. Alcance (Sweeping Edge) só funciona em um item que está na tag de itens `minecraft:swords`, pois só esses fazem o ataque de varredura.

Um item com `max_damage` e um `max_stack` de 1 começa com um `damage` de 0, como no vanilla, a menos que os `components` dele deem outro. Assim ele pode se desgastar e quebrar, dois dele se juntam em uma bigorna, um rebolo ou uma grade de criação, e Inquebrável e Remendo funcionam nele. O que o desgasta está nos próprios `components`, não nos da base: com `weapon`, cada golpe o desgasta. Dê a ele `unbreakable: {}` se nunca deve se desgastar.

Um ejetor solta o item de um plugin, seja o que for que faça com a `base`, a menos que os `components` dele deem um `dispense_behavior`.

No modo criativo quem escreve `custom_data` é o cliente, como no vanilla, então um jogador no criativo pode criar uma pilha de qualquer item personalizado dando a marca a uma pilha da base dele. O servidor a transforma no item personalizado, sem os componentes do próprio plugin, que nunca são enviados ao cliente. Um item com `creative` em false (padrão true) não pode ser criado assim. O servidor ignora um slot do criativo que ele preencheria, e no criativo uma pilha que é ou contém um desses itens não pode ser movida nem removida: o cliente recebe o slot de novo.

`"calcite:item"` em `custom_data` é do servidor: `registry_register` recusa uma definição de item cujos componentes o definem, e `item_make` recusa componentes que o definem.

## Receitas {#recipes}

`recipe_register(name, definition)` adiciona uma receita enquanto o plugin carrega. `definition` é um texto JSON na forma que uma receita de data pack tem, com um `type` completo. A chamada exige `registries`.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "forge", name: "Forge", version: "0.1.0")
pub struct Forge {
    recipes: Recipes
}

pub struct Recipes {}

impl Part for Recipes {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        // Eight sticks around a coal block make 16 torches. Only players can craft it.
        try ctx.recipe_register(String("torches"), String(#"
            {
              "type": "minecraft:crafting_shaped",
              "pattern": ["///", "/C/", "///"],
              "key": { "/": "minecraft:stick", "C": "minecraft:coal_block" },
              "result": { "id": "minecraft:torch", "count": 16 },
              "player_only": true
            }
        "#))
        try ctx.recipe_register(String("glass_pane"), String(#"
            {
              "type": "minecraft:stonecutting",
              "ingredient": "minecraft:glass",
              "result": { "id": "minecraft:glass_pane", "count": 2 }
            }
        "#))
    }
}
```

| Tipo | Observações |
| --- | --- |
| `crafting_shaped`, `crafting_shapeless` | Um ingrediente pode ser `{"item": ..., "components": {...}}`, que precisa corresponder por inteiro a cada componente listado. Essas receitas não aparecem no livro de receitas. |
| `crafting_transmute` | Copia os componentes do item de `input` para um único `result`. `material_count` vai de 1 a 8. |
| `smelting`, `blasting`, `smoking`, `campfire_cooking` | Um `ingredient` e um `cookingtime` de 1 a 32767 ticks. |
| `brewing` | `input`, `reagent` e um `output` para cada garrafa. [`"brew"`](events.md#world) tem um exemplo. |
| `stonecutting` | Um `ingredient`. |
| `smithing_transform` | `base`, e `template` e `addition` opcionais. |
| `smithing_trim` | Um `pattern` em vez de um `result`. É ignorada se o servidor não tiver o padrão. |

Cada tipo começa com `minecraft:`. Nos tipos de crafting, `"player_only": true` deixa a receita só para os jogadores: as bancadas automáticas a ignoram. Para uma receita depender de quem a fabrica, verifique em [`"craft_item"`](events.md#blocks-items-and-inventories). Ingredientes fora da grade de criação são itens do vanilla. Um resultado pode ser um dos itens do próprio plugin, se ele já estiver registrado e tiver uma `base`.

Uma receita de data pack com o mesmo nome prevalece. Uma receita alterada ou nova exige reiniciar o servidor: uma recarga ao vivo é recusada.

A chamada falha com `bad_argument` para uma definição que não pode ser lida ou passa de 8192 bytes, ou um nome com mais de 256 bytes ou em outro namespace, `conflict` para um nome já usado, `budget_exceeded` acima de 256 receitas para o plugin ou 1024 para todos os plugins, e `wrong_phase` depois do carregamento.

Referência (em inglês): [registry](../../../../../docs/plugins/api/registry.md).
