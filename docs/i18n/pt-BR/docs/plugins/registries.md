---
title: Registros do jogo
description: Como adicionar blocos, itens, tipos de entidade, receitas e outras entradas de registro enquanto um plugin carrega, e como os clientes as veem.
---

# Registros do jogo

Um plugin adiciona entradas aos registros do jogo enquanto carrega, antes de o mundo carregar: blocos com seus estados, itens, tipos de entidade e o resto. Novas entradas vão para o fim de cada registro. O ID numérico de uma entrada personalizada vem depois de todas as entradas do vanilla no seu registro, então nenhum ID do vanilla muda, e os salvamentos nomeiam as entradas pelo ID com namespace, então um mundo mantém seus blocos e itens personalizados quando uma atualização do plugin os numera de outro jeito. Depois que os plugins carregam, os registros ficam congelados, exceto que uma [recarga ao vivo](reloading.md) pode adicionar ou atualizar certas entradas conforme descrito abaixo se o operador definiu `plugin-reload-registry-policy=reconfigure`.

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
| `@item(id, base:)` | Um item cujas chaves de definição são os seus campos com os valores padrão: `max_stack` (`i32`), `components` (uma `String` com o SNBT de um compound, como `#"{'minecraft:rarity': 'rare'}"#`), `block`, `base` e `crafting_remainder` (`String`), `can_fit_inside_container` (`bool`), `creative`, `swings` e `breaks_blocks` (`bool`), `use_duration` (`i32`), `callbacks` (uma `List<String>` de literais), `storage`, `reloadable` e `retired` (`bool`). `base` pode ser o argumento em vez de um campo. Um campo com outro nome ou outro tipo, ou um valor que o servidor recusa, como um `max_stack` fora de 1 a 99 ou um `block` ou `base` que não é um ID, faz o build falhar. |
| `@entity(id)` | Um tipo de entidade, do mesmo jeito, com `template` e `display` (`String`), `width`, `height` e `eye_height` (`f32`), `category` (`String`), `tracking_range` e `update_interval` (`i32`), `fire_immune`, `summonable`, `sync_velocity`, `no_gravity`, `no_physics`, `saved`, `solo_rider`, `attached`, `pickable` e `ignore_rider_moves` (`bool`), `pick_item` (`String`), `held` (uma `String` com o SNBT de uma lista de 3 números), `mob` (uma `String` com o SNBT de um compound), `data` (uma `String` com o SNBT de uma lista de compounds de slots) e `callbacks` (`List<String>`). O servidor verifica o `codec` de um slot de `data`, e se o seu `default` cabe nele, ao carregar o plugin. |
| `@fluid(id)` | Um fluido cujas chaves de definição são seus campos com os padrões: `block` e `bucket` (`String`), `tick_rate`, `spread` e `slope_distance` (`i32`), `source_conversion` (`bool`), `turns_lava` (`List<String>`), `physics` (`String`: `none`, `water` ou `lava`), `fall_distance` (`f32`) e `translation_key` (`String`, a chave que o cliente traduz para o nome dele, por padrão a do bloco). Definições de `REGISTRY_FLUID` usam as mesmas chaves. |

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

Estas chamadas só funcionam na instância global enquanto o plugin carrega. `recipe_register` e `loot_table_add` têm seções próprias: [receitas](#recipes) e [tabelas de saque](#loot-tables).

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `registry_register(registry, name, definition)` | Adiciona uma entrada a um registro `REGISTRY_*` e retorna seu handle. `name` fica no namespace do plugin, o ID dele: `lamp` e `lamps:lamp` são a mesma coisa. `definition` é um compound NBT com as chaves abaixo. | `missing_capability` sem `registries`. `wrong_phase` depois do carregamento. `bad_argument` para um registro que não existe, um nome que não é um ID, está em outro namespace ou é reservado (em `minecraft` ou `calcite`, ou uma entrada que o vanilla tem), ou uma definição que não é um compound NBT ou não pode ser lida, para um item sem `base` sem `modded_clients`, para um bloco com um `shown` que não é um estado de bloco do vanilla, e para um bloco que um cliente vanilla preveria de outro jeito do que o servidor o tem, sem `modded_clients`. `last_error` diz o que há de errado em uma definição. `conflict` para um nome já usado. `budget_exceeded` para uma definição grande demais para a chamada. |
| `block_states_register(block, properties)` | Dá a um bloco personalizado seus estados e retorna o ID do primeiro estado. Os demais seguem em ordem de base mista, com as propriedades em ordem de nome e a última variando mais rápido. | `missing_capability`, `wrong_phase` depois do carregamento, para um bloco cujos estados já foram dados, ou quando o próximo bloco já foi registrado. `bad_handle` para um handle que não é de um bloco personalizado. `denied` para o bloco de outro plugin. `bad_argument` para propriedades que não podem ser lidas, um `shown` que não é um estado de bloco do vanilla ou, sem `modded_clients`, um estado que um cliente vanilla preveria de outro jeito do que o servidor o tem. `budget_exceeded`. |

`properties` é um compound com `properties`, a lista de valores de cada propriedade; `default`, os valores do estado padrão; e `states`, uma lista de compounds, cada um com `when`, os valores de propriedade que ele cobre, e as chaves de bloco de luz, forma e sinais que esses estados têm de próprio. Os nomes e valores das propriedades são letras ASCII, dígitos, `_`, `-`, `.` e `+`, que um comando lê sem aspas. Um bloco pode ter até 65.536 estados. Valores que sobem de um em um a partir de um `i32`, como `0`, `1` e `2`, formam uma propriedade inteira, que guarda um `i32`, então valores que começam em 2.147.483.647 ou antes e passam dele são recusados com `bad_argument`. Os estados de um bloco também podem ir na definição dele, com as mesmas chaves. Dê os estados antes de registrar o próximo bloco: um bloco sem nenhum tem um único estado.

`id_resolve` encontra as entradas personalizadas pelo nome, como encontra as do vanilla.

Um `calcite.registry_sets.RegistrySet` guarda entradas de um registro na ordem em que foram adicionadas. `add` e `add_entry` retornam false se a entrada já existir. `names` dá uma cópia dos nomes. `entries` resolve os nomes para a chamada atual.

Use `from_nbt` e `to_nbt` para predicados que aceitam um nome, uma lista de nomes ou uma tag como `#minecraft:logs`. A tag é preservada. `contains` consulta os pacotes atuais por meio de `id_in_tag`. A consulta pode falhar durante o carregamento ou se a tag for desconhecida. Para uma tag, `names` retorna `none` e `entries` retorna `unsupported`. `entries` retorna `not_found` se um recarregamento removeu um dos nomes. `contains` continua funcionando para os outros. Em uma [instância live](live-instance.md), `live_tag` lista o conteúdo de uma tag. Em um callback `"feature"` só é possível testar tags de blocos, e uma tag que não existe não contém nada.

```calx
import calcite.{AbiError, REGISTRY_BLOCK, RegionCtx, RegistryEntry}
import calcite.registry_sets.{RegistrySet}

fn accepts(ctx: RegionCtx, block: RegistryEntry) -> bool ! AbiError {
    let logs = try RegistrySet.tag(REGISTRY_BLOCK, "minecraft:logs")
    return try logs.contains(ctx, block)
}
```

Em uma instância live de um plugin nativo, `set.snapshot(ctx)` expande uma tag na ordem dos pacotes ou verifica uma lista explícita na ordem de inserção. O `RegistrySnapshot` resultante guarda cada nome uma única vez. Uma tag vazia é válida. Se a tag não existir, o resultado é `not_found`. Tabelas de saque e dimensões retornam `unsupported`. O instantâneo de uma tag ignora os itens desativados e mantém a ordem das outras entradas. Para listas explícitas, `set.explicit_snapshot(ctx)` funciona em qualquer escopo, inclusive no WebAssembly.

Consulte o tamanho com `len()`, percorra `names()` ou procure um nome salvo com `contains_name`. Use `contains(ctx, entry)` para verificar um identificador da chamada atual e `entries(ctx)` para resolver todos os nomes novamente. Se algum falhar, você não recebe uma lista parcial. Um instantâneo salvo na instância live mantém os nomes após `/reload`. Tire outro instantâneo do conjunto original para ver as mudanças. O comando `/plugin reload` substitui a instância live e descarta os instantâneos dela.

`intersection` e `difference` preservam a ordem do conjunto à esquerda. `union` acrescenta os nomes novos na ordem em que aparecem à direita. Misturar registros retorna `bad_argument`, mesmo com instantâneos vazios.

```calx
import calcite.{AbiError, LiveCtx, REGISTRY_BLOCK}
import calcite.registry_sets.{RegistrySet}

fn available_logs(ctx: LiveCtx, excluded: RegistrySet) -> List<String> ! AbiError {
    let logs = try RegistrySet.tag(REGISTRY_BLOCK, "logs")
    let all = try logs.snapshot(ctx)
    let skip = try excluded.snapshot(ctx)
    return (try all.difference(skip)).names()
}
```

## Escolha de variantes de animais {#choosing-animal-variants}

Após o carregamento do plugin, `ctx.synced_entry_name("cat_variant", "black")` retorna `minecraft:black` se a entrada estiver ativa. A busca usa o registro sincronizado vinculado à chamada. A presença de um arquivo no disco não basta para ativar a entrada. Um nome ausente ou um registro fora desse conjunto resulta em `not_found`.

Use `calcite.variants` em uma região ou com `whole_world` para escolher [variantes registradas](live-instance.md#animal-variants) de um gato, galinha, vaca, sapo, porco, lobo ou náutilo-zumbi já presente no mundo. `AnimalVariants.read` lê todo o NBT da entidade. `VariantEdit` verifica os valores de `skin` e `sound` informados para a espécie antes de colocar uma única alteração na fila com `world_write`. Sapos e náutilos-zumbis só aceitam mudanças de aparência.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.variants.{Animal, AnimalVariants, VariantEdit}

pub fn black_cat(ctx: RegionCtx, cat: Entity) ! AbiError {
    let current = try AnimalVariants.read(ctx, cat)
    if current.animal != Animal.Cat or current.skin == "minecraft:black" { return }
    try (VariantEdit { skin: some(String("black")) }).apply(ctx, cat)
}
```

Os campos omitidos mantêm seus valores. Se a chamada tiver êxito, a alteração entra na fila. Leia o animal em um callback posterior para confirmar o resultado. Um animal gerado antes na mesma chamada ainda não pode ser lido nem alterado e resulta em `stale_handle`. Nesse caso, informe a `variant` no NBT de `entity_spawn`.

## Eventos de jogo {#game-events}

Em qualquer escopo, use `ctx.id_resolve(REGISTRY_GAME_EVENT, "minecraft:step")` para obter o identificador de um passo. Passe esse identificador para `ctx.game_event_info` para ler o alcance (`range`) de 16 blocos e a frequência (`frequency`) de 1. A leitura dispensa permissões adicionais. Um plugin com instância ao vivo pode enviar o evento com `live_game_event`.

O alcance determina quais seções de chunk o servidor pesquisa. Cada ouvinte também verifica a própria distância. Use `id_in_tag` para conferir as tags atuais dos pacotes de dados. Uma frequência de 0 significa que o evento não tem frequência de vibração.

A partir da API 1.122 o plugin pode definir o alcance e a frequência dos próprios eventos. Ao carregar, passe a `registry_register` o registro `REGISTRY_GAME_EVENT`, o nome `bell` e este composto NBT.

```snbt
{notification:{radius:8,frequency:4}}
```

No espaço de nomes `camp` o ID é `camp:bell`. Para que os sensores ouçam o sino, inclua esse ID em `data/minecraft/tags/game_event/vibrations.json` de um pacote de dados. Um plugin em modo live pode chamar `live_game_event` com esse ID. Ao recarregar os pacotes, valem as tags dos novos pacotes.

Um `radius` de 16 basta para todos os ouvintes do jogo. Um sensor de sculk ouve a até 8 blocos de distância, e um sensor calibrado, um warden ou um allay a até 16. Um valor maior só dá ao servidor mais seções de chunk para percorrer. Em um plugin feito para uma API mais antiga, esse `notification` fica como dados comuns e o servidor registra um aviso.

Versões anteriores da API e definições sem `notification` reservam apenas o nome. A leitura das configurações retorna `unsupported` e o envio do evento retorna `not_found`.

## Efeitos e poções {#effects-and-potions}

Use `calcite.status_effects` em qualquer escopo. `EffectType.read(ctx, speed, 1)` (`effect_info`) retorna a cor e a categoria de Velocidade II. A lista `modifiers` indica quanto a velocidade de movimento muda. `potion_effects(ctx, potion, 0.5f32)` retorna uma `List<ItemEffect>` com as durações reduzidas à metade e arredondadas para baixo, com o mínimo de um tick. Use `effect(ctx, dose)` para consultar a definição do efeito na intensidade daquela dose. As chamadas usam identificadores do registro. Elas não aplicam efeitos nem incluem os efeitos personalizados do frasco.

## Arquivos de tags {#tag-files}

Use `calcite.tag_files` para escrever uma tag em um pacote de dados. Salve o JSON de `tools_file` no caminho retornado, `data/garden/tags/item/tools.json`. Informe `TagEntry.id` sem o prefixo `#`. Use `tag: true` para incluir outra tag do mesmo registro e `required: false` para ignorar uma referência ausente.

```calx
import calcite.{AbiError}
import calcite.pack_entries.{pack_path}
import calcite.tag_files.{TagEntry, TagFile}
import std.json.{Json}

pub fn tools_file() -> (String, Json) ! AbiError {
    let tools = TagFile {
        values: [
            TagEntry { id: "minecraft:shears" },
            TagEntry { id: "minecraft:hoes", tag: true },
            TagEntry { id: "orchard:pruner", required: false },
        ],
    }
    return (try pack_path("tags/item", "garden:tools"), try tools.json())
}
```

`TagFile.read` e `TagFile.json` preservam a ordem e as referências repetidas em um arquivo. Se você omitir o namespace, o padrão será `minecraft`. O servidor combina os pacotes em ordem, expande as tags aninhadas e mantém a primeira ocorrência de cada entrada. Use `replace: true` para descartar as entradas dos pacotes anteriores e `live_tag` para consultar os membros atuais.

## Listas de diálogos {#dialog-lists}

Use `calcite.dialog_lists` para criar um menu de um pacote de dados. Salve o JSON retornado em `data/garden/dialog/guide.json` e defina a tag em `data/garden/tags/dialog/trails.json`. Para receber a resposta no seu plugin, consulte [diálogos virtuais](virtual-objects.md#dialogs).

```calx
import calcite.{AbiError}
import calcite.dialog_lists.{DialogList, DialogRef, Dialogs}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn guide_file() -> (String, Json) ! AbiError {
    let trails = DialogList { title: Json.Str("Trails"), dialogs: Dialogs.Tag("garden:trails") }
    let guide = DialogList {
        title: Json.Str("Guide"),
        dialogs: Dialogs.Entries([
            DialogRef.Named("minecraft:server_links"),
            DialogRef.Inline(try trails.json()),
        ]),
        columns: 1,
    }
    return (try pack_path("dialog", "garden:guide"), try guide.json())
}
```

`Dialogs.Tag` recebe o ID da tag que representa a lista inteira, sem `#`. `Dialogs.Entries` preserva a ordem e as repetições dos diálogos referenciados por nome e dos definidos diretamente. `DialogList.read` também aceita uma lista vazia ou um único destino. `json` grava um destino único fora da lista. Nomes e tags sem namespace usam `minecraft`.

`columns` tem valor padrão 2 e deve ser positivo. `button_width` tem valor padrão 150 e aceita valores de 1 a 1024. Para usar `after_action` com o valor `none`, defina `pause` como false. `DialogList.live` lê pelo ID o arquivo selecionado do pacote. Ao carregar os pacotes, o servidor resolve IDs e tags e valida o texto formatado, as ações, os elementos do corpo e as entradas.

O comando `/reload` lê as tags novamente e mantém as definições de diálogo carregadas na inicialização. Quando você edita um arquivo de diálogo, `DialogList.live` pode ler a nova versão. Os jogadores continuam recebendo a versão anterior até que o servidor seja reiniciado.

Para mostrar uma lista com [`dialog_show`](virtual-objects.md#pause-screen-dialogs) ou abri-la pela tela do Esc, converta o JSON em NBT com `to_bytes(parse_snbt("{json}")!)`. `to_bytes` está em `calcite.kit` e `parse_snbt` em `std.nbt`. As duas chamadas aceitam até 64 níveis de aninhamento. Um arquivo de pacote de dados pode ter mais.

## O que pode ser registrado {#what-can-be-registered}

| Registro | Chaves da definição |
| --- | --- |
| `REGISTRY_BLOCK` | `template`, o bloco do vanilla cujo comportamento ele tem (padrão `minecraft:stone`); `shown`, o estado do vanilla que os clientes vanilla veem no lugar dele, como `minecraft:oak_slab[type=top]`; `hardness`, `resistance`, `sound`; `light` e `opacity`, de 0 a 15; `collision` e `outline`, listas de caixas `[x0, y0, z0, x1, y1, z1]` em dezesseis avos de bloco; `support`, também caixas, a forma pela qual se guia o que fica em cima dele ou pendurado nele (padrão: a da colisão dele); `ignite` e `burn`, de 0 a 255, a chance de o fogo ao lado atingi-lo e de queimá-lo por completo (padrão: a do template); `weak`, `strong` e `conductor`, seu sinal de redstone; `analog`, se um comparador o lê (padrão: o do template); `loot_table`, o que ele solta (padrão: a do seu próprio ID, `<namespace>:blocks/<path>`, onde o data pack do plugin ou o de um mundo a tem, e senão a do template; `minecraft:empty` para nada), e `tool`, se ele só solta algo com a ferramenta certa; `push`, o que um pistão faz com ele: `push_pull`, `push`, `popped`, `immoveable` ou `ignore_entity`; `bounce`, quanto de uma queda ele devolve, de 0 a 1; `replaceable`, `random_ticks`; `solid`, se ele impede o movimento, de modo que a chuva para nele e as criaturas o contam como o topo de uma coluna (padrão: se ele tem uma `collision`); `suffocates`, se quem está com a cabeça nele sufoca, `burns`, se a lava o incendeia, e `map_color`, o número da cor dele nos mapas (cada um, por padrão, o do template); `skylight`, se a luz do céu o atravessa inteira, `occludes`, `shape_occludes` e `occlusion`, as faces que ele cobre como bits na ordem das direções, que são como ele esconde a luz e os vizinhos (padrão: o do template); `fluid`, o fluido nele, e `fluid_level`, 0 para uma fonte, de 1 a 7 cada vez menos e 8 para o que cai; `air`; `fall_damage`, a parte de uma queda sobre ele que resta para ferir, de 0 a 1; `landing_particles`, se o que cai nele levanta a poeira dele (padrão true); `friction`, o quanto ele escorrega; `passes_power`, se ele passa adiante a energia ao redor onde é um `conductor` (padrão true); `wire`, os lados pelos quais o fio de redstone se conecta a ele, 1 deslocado pela direção do fio até ele (0 baixo, 1 cima, 2 norte, 3 sul, 4 oeste, 5 leste) e 64 para o fio um bloco acima ou abaixo; `pathfindable`, se os caminhos das criaturas passam por ele; `picked`, o item que se obtém ao selecioná-lo; `absorbs`, os tipos de itens arremessados, como `minecraft:egg`, que somem ao atingi-lo sem que mais nada aconteça; `no_flow`, o eixo, `x` ou `z`, ao longo do qual um fluido em cima dele não corre, ou três passos de -1 a 1 até o bloco cujo `no_flow` ele usa; `plain_rail`, se é um trilho que faz só o que todo trilho faz, seja o que for que o template faça a mais; `door`, se ele é uma porta `wooden`, uma `iron` ou um `trapdoor` para criaturas, cargas de vento e escadas de mão, que se guiam por `open`, `half`, `facing` e `powered` dele e fazem o plugin abri-lo, com o callback `open`; `collision_for`, um compound com a colisão dele para um `player`, um `item` e um `minecart`, onde ela é outra para eles; `scaffold`, se a colisão dele é só para o que está acima e não está descendo, como a do andaime, onde se agachar serve para descer; `counts_as`, a chave, nos dados salvos da entidade de bloco dele, do estado de bloco (`{id, properties}`) que vale no lugar dele para o quanto ele escorrega, a dureza, o som e a resistência a explosões, o que o escava, como ele amortece uma queda, o que os chefes quebram e se ele fortalece uma mesa de encantamentos; `turned`, `left_right` e `front_back`, [no que os estados dele se transformam](#blocks-that-turn) quando uma estrutura os gira ou espelha; `own_shape`, se o plugin dá a alguns deles caixas próprias com `live_block_boxes` (padrão false), que são só o contorno onde `collision` está vazia; `weathers`, o bloco em que ele se transforma ao acaso com o tempo, como o cobre, `age`, o quanto está desgastado, de 0 a 3, e `waxed`, o bloco em que um favo de mel o transforma; `block_entity`, e `has_block_entity`, false para estados sem ela; `container`, se funis, liberadores e fabricadores colocam pilhas nele e as tiram, conforme a instância live do plugin responde a `container_read`; `item`, o item que ele é, que um jogador que o seleciona recebe e que duplica uma laje dele (padrão: o primeiro item personalizado cujo `block` ele é; sem um, ele não tem nenhum); e seus estados. |
| `REGISTRY_ITEM` | `max_stack`, de 1 a 99 (padrão 64); `components`, os componentes de dados que toda pilha tem, a menos que ela diga outra coisa; `block`, o bloco que ele coloca quando o plugin não fica com o uso, pelas regras do `template` desse bloco: uma laje se duplica, escadas giram, um muro se conecta e uma porta ganha a metade de cima; `base`, o item do vanilla que os clientes vanilla veem no lugar dele; `creative`, se um jogador no criativo pode criá-lo (padrão true); `use_duration`, quantos ticks dura um uso dele, pelo menos 1 (padrão: o que os componentes dizem); `crafting_remainder`, o item que cada um deixa ao fabricar, ao preparar poções ou como combustível; `can_fit_inside_container`, se é permitido colocá-lo dentro de um item contêiner como uma caixa de shulker, por padrão falso quando seu bloco é uma caixa de shulker e verdadeiro caso contrário; `swings`, false se o braço do jogador que o segura fica parado; `breaks_blocks`, false se um jogador não quebra nenhum bloco com ele na mão principal; `callbacks`, uma lista de `use_tick`, `finish`, `release`, `stacked_on`, `stacked_on_me` e `dispense`. |
| `REGISTRY_DATA_COMPONENT_TYPE` | `codec`, `persistent`, `synced`; `predicate`, um predicado de item que vem com ele, para comandos e packs: `id`, o nome dele em `minecraft:data_component_predicate_type`, `field`, o campo do registro do codec que ele compara com o valor recebido, e `default`, o valor desse campo para uma pilha sem o componente. |
| `REGISTRY_BLOCK_ENTITY_TYPE` | `blocks`, os blocos em que ela pode estar; `ticks`; `sync`, se as alterações são enviadas aos jogadores do chunk. |
| `REGISTRY_ENTITY_TYPE` | `mob`, que [o torna uma criatura](entities.md#mobs); `template`, o tipo do vanilla mostrado a clientes sem o tipo personalizado; `width` e `height`, cada um finito e de 0 ou mais (0 por 0 como o `marker` do vanilla), e `eye_height`; `category`; `tracking_range` em chunks e `update_interval` em ticks; `fire_immune`, `summonable`; `sync_velocity`, se o movimento dele é enviado quando muda (padrão true); `no_gravity`; `no_physics`, se ele atravessa blocos quando o plugin o move; `held`, `[x, y, z]`, onde aquilo em que ele está montado o segura, a partir dos pés; `saved`, se ele é salvo com o chunk, junto com o que o monta (padrão true); `solo_rider`, se um jogador sozinho nele o leva junto ao sair, como com um cavalo, em vez de deixá-lo no chunk (padrão true); `attached`, se ele fica preso a um bloco como uma pintura: um pistão, um shulker ou qualquer outra coisa que o mova ou empurre chama o `hurt` dele com `minecraft:generic_kill` em vez de movê-lo, e uma explosão que não mexe nos blocos ou que vem de algo na água não o alcança (padrão false); `pickable`, se flechas e outros projéteis, anzóis e lanças o atingem, pela caixa dele, e chamam o `hurt` dele quando causam dano (padrão false); `ignore_rider_moves`, se não tem efeito o que o cliente de um jogador montado nele diz sobre onde ele está, para um veículo que cada cliente move por conta própria enquanto é o plugin que decide onde ele está: sem isso, uma posição a mais de um bloco é registrada no log e a correta é enviada de volta. Com isso, uma posição diferente da do servidor só conta como atividade do jogador, para o tempo limite de inatividade (padrão false); `pick_item`, o item que recebe um jogador que o seleciona com o botão do meio do mouse; `data`, seus próprios slots de dados sincronizados. |
| `REGISTRY_FLUID` | `block`, seu bloco de fluido, cuja propriedade `level` diz quanto dele há, 0 para uma fonte, de 1 a 7 cada vez menos e 8 para o que cai (sem ela, ele não corre); `bucket`, seu balde, que jogadores e ejetores esvaziam e enchem; `tick_rate`, os ticks entre os passos dele (padrão 5); `spread`, até onde ele corre em terreno plano, de 1 a 8 (padrão 4; as regras do vanilla não têm nenhuma das distâncias de 4 a 6, então elas dão 3; a da água é 7); `slope_distance`, até onde ele procura uma descida, de 1 a 8 (padrão 4); `source_conversion`, se duas fontes formam uma terceira (padrão true); `turns_lava`, dois estados de bloco, como `minecraft:oak_log[axis=x]`, em que uma fonte de lava e a lava corrente ao lado dele se transformam; `physics`, como se move o que está nele: `none`, como no ar (padrão), `water`, para que nade, flutue e se afogue como na água, ou `lava`, para que fique lento como em lava rasa e não queime, e os itens afundem; `translation_key`, a chave que o cliente traduz para o nome dele (padrão a do bloco, `block.<namespace>.<path>`); e `fall_distance`, a parte de uma queda que resta depois de cada movimento nele, de 0 a 1 (padrão 0 para `water`, 0.5 para `lava`, 1 para `none`). Outro fluido só toma o lugar dele se o bloco dele está na tag de blocos `minecraft:washed_away_by_fluids`, como a água e a lava, que o data pack do plugin adiciona. Há espaço para 29 fluidos, somando todos os plugins. |
| `REGISTRY_MENU` | `slots`, `screen`. |
| `REGISTRY_PARTICLE_TYPE` | `always_show`, `codec`. |
| `REGISTRY_GAME_EVENT` | O composto opcional `notification` aceita somente dois inteiros, `radius` de 0 a 128 e `frequency` de 0 a 15. Com essas configurações o ID completo pode ter até 256 bytes. |
| `REGISTRY_SOUND_EVENT` | `range`, a distância fixa em que é ouvido. |
| `REGISTRY_RECIPE_SERIALIZER` | `codec`. |
| `REGISTRY_COMMAND_ARGUMENT_TYPE` | `codec`; `fallback`, um tipo de argumento do vanilla (padrão `brigadier:string`). |
| `REGISTRY_MOB_EFFECT` | `category`, `beneficial`, `harmful` ou `neutral`; `color`, `0xRRGGBB`; `instant`. `modifiers`, uma lista do que ele altera enquanto dura, cada item com `attribute`, um atributo do vanilla que só pode aparecer uma vez, `amount`, quanto por nível, e `operation`, `add_value` (padrão), `add_multiplied_base` ou `add_multiplied_total`. Todo o resto que ele faz fica a cargo do plugin. Jogadores e mobs o mantêm ao serem salvos, e `/effect` o aplica pelo ID. Um cliente só é informado dele quando um remapeamento o inclui. |
| `REGISTRY_MAP_DECORATION_TYPE` | `asset_id`, o sprite dele no atlas `map_decorations` do cliente (padrão: o próprio ID); `show_on_item_frame`, se ele é desenhado em um mapa numa moldura (padrão false); `track_count`, se ele conta para as 256 decorações acima das quais um mapa não aceita mais estandartes (padrão false). As marcas dele são colocadas nos mapas com [`live_map_mark`](live-instance.md#marks-on-maps). Um cliente sem ele não as recebe. |

As chaves que uma entrada não tem ficam com o padrão, e as chaves que o host não conhece são mantidas. Blocos e tipos de entidade também aceitam `callbacks`, os métodos que o plugin trata por eles, abaixo. Biomas, tipos de dimensão e tipos de dano mantêm a definição recebida, que é o conteúdo da entrada em um data pack. Informe todas as chaves do arquivo do vanilla que os clientes leem, ou um cliente não consegue entrar. O host verifica os [encantamentos](#enchantments) com o mesmo codec de um data pack.

Os tipos de dano dos plugins vêm depois dos tipos dos pacotes selecionados. Um pacote pode incluir `frost:chill` em `data/minecraft/tags/damage_type/is_freezing.json`. O combate usa a tag e a definição registrada desde o primeiro golpe. Um pacote e um plugin não podem definir o mesmo tipo.

Ao empilhar itens ou verificar uma correspondência exata, o servidor compara os componentes de dados de um plugin pelos valores NBT armazenados. Por exemplo, um plugin pode distinguir `"red"` de `"#FF5555"` em um campo chamado `color`. Em `minecraft:custom_name`, os dois valores continuam representando a mesma cor de texto.

Um bloco cuja definição tem `container` também só é alcançável pela instância live de outro plugin quando a definição tem `container_shared: 1b`; sem isso, essas chamadas dão `not_found` e a instância do bloco não é consultada, enquanto funis, liberadores e fabricadores continuam alcançando-o.

Um bloco cuja definição tem `storage: 1b` permite que as instâncias de outros plugins acessem seu armazenamento de recursos com `live_storage_read` e `live_storage_move`, indicando um `StorageKind`: item, fluido ou energia. A instância dele responde `storage_read` e `storage_move`; para os tipos que não aceita, não responde nada. Sem `storage`, essas chamadas dão `not_found` e a instância do bloco não é consultada. A interface `container`, baseada em slots, continua separada, para funis e inventários. Um plugin que faz as chamadas pode usar os armazenamentos tipados de [`calcite.transfer`](live-instance.md#containers-and-stacks).

A definição de um item também pode ter `storage: 1b`. As instâncias de outros plugins podem então ler e alterar o que ele contém com `live_item_storage_read` e `live_item_storage_move`. Veja [Instâncias live](live-instance.md#containers-and-stacks).

### Biomas e tipos de dimensão {#biomes-and-dimension-types}

Os mundos conhecem as entradas de `REGISTRY_BIOME` e `REGISTRY_DIMENSION_TYPE` de um plugin como conhecem as do vanilla. [`world_create`](worlds-and-blocks.md) aceita um tipo de dimensão do plugin. Escritas de seções, edições, provedores de geração de mundo, `/fillbiome` e `/locate biome` aceitam os biomas dele, e eles são salvos com os chunks pelo nome.

```calx
_ = try ctx.registry_register(REGISTRY_BIOME, String("maze"), try nbt(#"{temperature: 0.8f, downfall: 0.4f, has_precipitation: 0b, effects: {water_color: 4159204}, attributes: {"minecraft:visual/fog_color": "#c8b45a"}}"#))
_ = try ctx.registry_register(REGISTRY_DIMENSION_TYPE, String("level"), try nbt(#"{min_y: 0, height: 128, logical_height: 128, has_skylight: 0b, has_ceiling: 1b, has_fixed_time: 1b, has_ender_dragon_fight: 0b, ambient_light: 0.5f, coordinate_scale: 1.0d, infiniburn: "#minecraft:infiniburn_overworld", monster_spawn_light_level: 0, monster_spawn_block_light_limit: 0, attributes: {}}"#))
```

- `min_y` e `height` precisam ser múltiplos de 16, e o mundo precisa ficar entre -2032 e 2032. Caso contrário, o mundo não abre.
- Os geradores do vanilla não colocam o bioma de um plugin. Quem o põe em um mundo é o próprio plugin.
- Sem o plugin, um chunk salvo com o bioma dele tem `minecraft:plains` ali.
- Não cite nenhum deles em uma tag de data pack. As tags carregam antes dessas entradas, então o servidor não inicia.

### Blocos que giram {#blocks-that-turn}

Uma estrutura colocada girada ou espelhada, por `/place`, um bloco de estrutura, um bloco de encaixe ou a geração do mundo, e `blocks_transform` giram e espelham os estados dos blocos do vanilla. O bloco de um plugin fica como está, a menos que a definição dele diga em qual dos seus estados cada um se transforma:

| Chave | Depois de |
| --- | --- |
| `turned` | Um quarto de volta no sentido horário. Meia volta são duas, e um quarto de volta no sentido anti-horário, três. |
| `left_right` | Um espelhamento da esquerda para a direita: norte e sul trocam de lugar. |
| `front_back` | Um espelhamento da frente para trás: leste e oeste trocam de lugar. |

Cada uma é um array de inteiros com um número para cada estado do bloco, na ordem em que `block_states_register` os dá, 0 para o primeiro. Um bloco virado para `north`, `east`, `south` ou `west`, nessa ordem:

```
{properties: {facing: ["north", "east", "south", "west"]}, turned: [I; 1, 2, 3, 0], left_right: [I; 2, 1, 0, 3], front_back: [I; 0, 3, 2, 1]}
```

Uma lista de outro tamanho, ou com um número que não é um dos estados do bloco, é recusada com `bad_argument`: por `registry_register` onde a definição tem as `properties`, e senão por `block_states_register`. Um bloco que nunca recebe estados não gira.

## Encantamentos {#enchantments}

Com `registries`, registre um `Enchantment` no carregamento ou passe os campos do data pack em NBT para `registry_register(REGISTRY_ENCHANTMENT, ...)`. O servidor executa os efeitos vanilla compatíveis de `effects`. Use um manipulador do plugin para aplicar um efeito de status personalizado. Neste exemplo, o plugin também usa `events` e `world_write` para conceder um ponto de experiência por nível em cada tentativa de ataque, mesmo que o alvo não sofra dano.

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchantments.{Enchantment, level_on}
import calcite.kit.{Event, Part}

@plugin(id: "runes", api: "1.42")
pub struct Runes {
    start: Start
    study: Study
}

pub struct Start {}

impl Part for Start {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        let edge = Enchantment {
            id: "runes:edge",
            title: "Edge",
            supported: ["#minecraft:swords"],
            slots: ["mainhand"],
            max_level: 3,
            exclusive: ["minecraft:sharpness"],
        }
        _ = try edge.register(ctx)
    }
}

@on("player_attack_entity")
pub fn study(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let slot = try ctx.player_selected_slot(player)
    let held = try ctx.inventory_get(try ctx.player_inventory(player), slot)
    let level = try level_on(ctx, held, "runes:edge")
    if level > 0 { try ctx.player_give_experience(player, level) }
}
```

Teste `/enchant @s runes:edge 2` com uma espada na mão. `level_on` lê os níveis ativos, `stored_in` lê os armazenados e `book` cria um livro encantado. `Levels.of` escolhe o componente de um `ItemEdit`. Em `Levels.set`, 0 remove o encantamento e de 1 a 255 define o nível sem verificar os limites normais nem os conflitos. Use `Levels.put` antes de montar a pilha.

Depois do carregamento, use `supports(ctx, id, edit.item_id())` ([`enchantment_supports`](api/inventory.md#enchantment_supports)) de `calcite.enchantments` para verificar o tipo de item. Adicione `primary: true` para verificar se o item é primário. A seleção por níveis pula essa verificação para um livro comum (`minecraft:book`). `conflicts(ctx, a, b)` ([`enchantment_conflicts`](api/inventory.md#enchantment_conflicts)) verifica as exclusões nos dois sentidos e considera que um encantamento entra em conflito consigo mesmo. Use `levels.conflicts(ctx, id)` para níveis ativos ou armazenados. Um nome desconhecido gera um erro mesmo que já exista outro conflito.

`preview(ctx, edit, 20, 42)` ([`item_enchantment_preview`](api/inventory.md#item_enchantment_preview)) retorna uma `List` independente de pares (ID completo do encantamento, nível) na ordem de seleção para o custo 20 e a semente 42. Usa o valor `enchantable` da pilha e `minecraft:in_enchanting_table`. Passe `tag: ""` para incluir todos os encantamentos. Uma tag inexistente gera um erro. A lista fica vazia se nenhum encantamento atender aos critérios. Para um livro comum, a prévia mostra os níveis que podem ser armazenados. Verifique os níveis existentes separadamente antes de combiná-los. A prévia mantém intactos o item, o inventário, a experiência e a semente do jogador. A prévia termina antes das etapas finais da mesa de encantamentos. Se a mesa selecionar vários encantamentos para um livro comum, ela descarta um deles aleatoriamente. Se restar algum, a mesa sorteia uma pista.

O cliente vanilla recebe a entrada na configuração. Inclua o ID em `#minecraft:in_enchanting_table` num data pack para oferecer o encantamento na mesa. Mantenha o mesmo ID ao reiniciar. Um ID duplicado em um pacote impede o carregamento, e uma recarga não pode remover um encantamento.

Um encantamento pode mencionar itens, blocos, tipos de entidade, sons e efeitos de status que um plugin ainda vai registrar. O servidor omite da cópia enviada ao cliente vanilla os efeitos que ele não consegue ler. Se uma referência continuar sem destino após o carregamento dos pacotes, o Calcite emite um aviso e ignora a parte afetada. A partir da API 1.56, consulte `last_error` após `bad_argument` para identificar erros na definição. Plugins anteriores, inclusive os da versão 1.0, ainda podem enviar zero bytes ou qualquer composto NBT. O Calcite mantém os campos legíveis, usa valores padrão para os demais e emite um aviso por definição afetada.

Se faltar o plugin ou o pacote na inicialização, um item conhecido mantém os níveis personalizados válidos em `calcite:inactive_enchantments`, na raiz da pilha, separado de `custom_data`. Quando a definição volta, o codec normal restaura os níveis ao ler o item salvo ou ao receber a pilha de volta do cofre de um plugin. A remoção explícita do componente tem prioridade. Caso contrário, o nível atual prevalece sobre o nível salvo com o mesmo ID.

A partir da API 1.56, `ItemEdit` e `inventory_set` podem preservar o campo ao copiar uma pilha. Uma pilha nova não inclui esse campo. Para versões anteriores da API, o Calcite oculta o campo nas leituras do inventário e nos campos de item dos eventos. Ele pode manter os níveis se o plugin ler a pilha e gravar uma edição compatível no mesmo espaço durante a mesma chamada. Copiar para outro espaço pode perder os níveis. Faça um backup antes de remover tipos de item ou voltar a um servidor mais antigo.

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
| `remove` de bloco | Quando outro bloco toma o lugar dele. | Nada. |
| `shape` de bloco | Depois do do template, quando um bloco vizinho muda de forma. | Nada. |
| `inside` de bloco | Quando a caixa de uma entidade está no espaço do bloco, uma vez por tick. | Nada. |
| `land` de bloco | Para cada movimento que uma entidade faz enquanto está de pé nele. | Nada. |
| `step_on` de bloco | A cada tick em que uma entidade está no chão em cima dele. | Nada. |
| `fall_on` de bloco | Quando uma entidade cai nele, antes que a queda a machuque ou, no caso de um carrinho, quem está nele. | 1 para que não machuque, ou nada, o que deixa isso para o `fall_damage` do bloco ou para o que ele indica em `counts_as`. Não muda nada para um bloco que cai nem para um carrinho com TNT que explode. |
| `projectile` de bloco | Quando um projétil o atinge. | Nada. |
| `minecart` de bloco | Quando um carrinho passa por ele, se ele é um trilho. | Nada. |
| `neighbor_changed_entity` de bloco | Quando muda o que um comparador lê do bloco ao lado, como as pilhas de um contêiner. | Nada. |
| `before_break` de bloco | Antes de um jogador quebrá-lo, também no modo criativo. O bloco e a entidade de bloco dele ainda estão lá. | 1 para que o bloco fique, ou nada. |
| `pick` de bloco | Quando um jogador o seleciona, no lugar do item `picked` dele. | A pilha obtida, com o comprimento antes dela como `u32` little-endian, ou nada para nenhuma. |
| `drops` de bloco | No lugar da tabela de saque dele, antes de soltar. Quando um jogador o quebra, o bloco e a entidade de bloco dele ainda estão lá. | As pilhas a soltar, cada uma com o comprimento antes dela como `u32` little-endian. |
| `use_tick` de item | A cada tick em que um jogador continua a usá-lo. | Nada. |
| `finish` de item | Quando o uso dele durou todos os ticks. | 1 quando o plugin fez o que ele faz, ou nada para consumi-lo como o `minecraft:consumable` dele diz. |
| `release` de item | Quando o jogador o solta antes disso. | 1 se isso fez algo, ou nada. |
| `stacked_on` de item | Quando um jogador clica em um slot com ele no cursor. Os cliques de jogadores no criativo no próprio inventário acontecem no cliente. | O que o slot e depois o cursor passam a conter, cada pilha com o comprimento antes dela como `u32` little-endian, ou nada para o efeito do próprio clique. |
| `stacked_on_me` de item | Quando um jogador clica no slot em que ele está, e a pilha do cursor não ficou com o clique. | Como `stacked_on`. |

Um atraso é um `u32` little-endian de 1 a 72000 ticks, depois dos quais o bloco recebe outro tick, se ainda estiver no mesmo estado. Qualquer outra resposta faz a chamada falhar, e uma chamada que falha não muda nada.

As chamadas rodam na thread de ticks, na região do bloco ou da entidade, com o orçamento de tick, e podem ler os blocos da região com `block_get`, `blocks_read` e `world_top_y`, defini-los com `block_set` e `blocks_write`, e usar as [chamadas de entidade](entities.md#calls) no que está ali. O que elas definem entra na fila atrás das chamadas que já esperam. `use`, `before_break`, `break`, `interact`, e `fall_on` e `drops` quando um jogador cai e escava, rodam quando o jogador age. O que uma entidade faz com um bloco no tick dela, `inside`, `land`, `step_on`, `fall_on` e `minecart`, é chamado depois dos ticks das entidades do mundo dela, na ordem em que os tiveram. Os outros callbacks de um bloco entram na fila do nível dele e são chamados quando termina o passo que os causou, como um tick agendado ou um pacote de um jogador, na ordem em que vieram, e as chamadas que eles causam entram na fila atrás deles. Uma cadeia com mais de 512 chamadas para ali, e o servidor registra no log o que pulou.

Em um plugin com a capacidade `live`, essas chamadas vão para a [instância live](live-instance.md#what-a-change-sets-off) dele, podem usar as funções `live_*` e não contam no orçamento de tick.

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
    pub width: f32 = 0.0f32
    pub height: f32 = 0.0f32
    pub eye_height: f32 = 0.0f32
    pub summonable: bool = true
    pub data: String = #"[{name: 'width', index: 8, serializer: 3, codec: 'float', default: 1.0f}, {name: 'height', index: 9, serializer: 3, codec: 'float', default: 1.0f}]"#
}

fn wisp_move(_ctx: RegionCtx, call: EntityPhysicsCall) -> Vec3? ! AbiError {
    return some(Vec3 { x: call.vx, y: 0.02, z: call.vz })
}

fn wisp_hurt(ctx: RegionCtx, call: EntityHurtCall) -> bool ! AbiError {
    return (try ctx.id_name(RegistryEntry { raw: call.damage_type })) == "minecraft:magic"
}
```

Um bloco personalizado indica o tipo de entidade de bloco em `block_entity`. Com `ticks: 1b` nesse tipo, o plugin que o registrou recebe uma chamada a cada tick em que a entidade pode ser atualizada, na ordem das entidades de bloco. O alvo é o identificador da entrada do tipo; a entrada é `BLOCK_CALLBACK_TICK` seguido de `BlockTickCall`, e a resposta deve estar vazia. Use `block_entity_nbt_read` e `block_entity_nbt_merge` para os dados salvos. Com `sync: 1b` (o padrão), as alterações e os dados iniciais do chunk são enviados aos clientes com um remapeamento ou uma visualização vanilla do tipo.

## Arquétipos do cubo de enxofre {#sulfur-cube-archetypes}

Use `calcite.sulfur` para descrever o efeito de um bloco quando um cubo de enxofre o engole. Grave o JSON de `cube_file` no caminho retornado dentro do pacote de dados. `Archetype.read` recebe JSON diretamente. `Archetype.live` usa `live` para ler o arquivo do pacote selecionado com a maior prioridade e retorna `not_found` se ele não existir.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.pack_entries.{pack_path}
import calcite.sulfur.{Archetype, Items, KnockbackModifiers, SoundSettings}
import std.json.{Json}

pub fn cube_file() -> (String, Json) ! AbiError {
    let cube = Archetype {
        items: Items.Entries(["minecraft:blue_wool"]),
        buoyant: true,
        knockback_modifiers: KnockbackModifiers { horizontal_power: 0.4f32, vertical_power: 0.2f32 },
        sound_settings: SoundSettings { push_sound_impulse_threshold: 0.1f32, push_sound_cooldown: 0.5f32 },
    }
    return (try pack_path("sulfur_cube_archetype", "cubes:blue"), try cube.json())
}

pub fn floats(ctx: LiveCtx) -> bool ! AbiError {
    let cube = try Archetype.live(ctx, "cubes:blue")
    return cube.buoyant
}
```

`Items.Tag` recebe o nome de uma tag sem o prefixo `#`. A tag de itens `#minecraft:sulfur_cube_swallowable` determina separadamente quais itens o cubo pode engolir. Vários arquétipos podem corresponder ao mesmo item.

`ExplosionSettings.fuse` é um número positivo de ticks. `SoundSettings.push_sound_cooldown` é expresso em segundos. Use `DamageAmount` para dano de contato constante ou com distribuição uniforme, normal limitada ou trapezoidal. `location_based_effects` preserva o JSON de cada efeito e de sua condição opcional. O servidor verifica o conteúdo e as referências ao registro ao carregar o pacote.

## Tipos de dano {#damage-types}

Use `calcite.damage_types` para preparar um pacote de dados. Salve o JSON de `frost_file` no caminho retornado, `data/bells/damage_type/frost.json`. Quando o servidor carregar o pacote, passe `bells:frost` para `live_entity_hurt`. O campo `message_id` é o sufixo da chave de tradução da mensagem de morte.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.damage_types.{DamageEffect, DamageScaling, DamageType}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn frost_file() -> (String, Json) ! AbiError {
    let frost = DamageType {
        message_id: "bells.frost",
        scaling: DamageScaling.Never,
        exhaustion: 0.25f32,
        effects: DamageEffect.Freezing,
    }
    return (try pack_path("damage_type", "bells:frost"), try frost.json())
}

pub fn frost_cost(ctx: LiveCtx) -> f32 ! AbiError {
    let frost = try DamageType.live(ctx, "bells:frost")
    return frost.exhaustion
}
```

`DamageType.read` lê JSON e `DamageType.live` lê o arquivo selecionado do pacote. Nenhuma das funções altera o registro. O valor de `exhaustion` deve ser um número finito representável em `f32`. `DamageType.json` omite `effects` e `death_message_type` quando têm os valores padrão, `hurt` e `default`. As tags de tipos de dano ficam em arquivos separados.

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

**Alterações compatíveis.** Com `reconfigure`, o mesmo plugin pode declarar o item novamente em `on_load` com outros valores para `swings` e `breaks_blocks`. Também pode adicionar, alterar ou remover estes componentes padrão do `minecraft` (`custom_name`, `item_name`, `lore`, `rarity`, `item_model`, `custom_model_data`, `dyed_color`, `enchantment_glint_override`, `tooltip_display`, `tooltip_style`, `tool`, `weapon`) e alterar a duração de `use_cooldown`. O grupo de recarga não muda. Todos os outros campos devem permanecer iguais, inclusive a base, o limite da pilha, os callbacks e os dados do plugin.

As pilhas existentes usam os novos valores padrão, exceto para componentes que a própria pilha substituiu ou removeu. Por exemplo, alterar `item_model` atualiza uma varinha que o jogador já tem na mão e mantém intacta uma varinha com modelo próprio. Se os valores forem inválidos ou a troca falhar nas threads de trabalho, a definição anterior continua em vigor.

**Substituir um item.** Com `reconfigure`, defina `ItemType.reloadable` como `true` ou declare `reloadable:1b` na nova definição. Use o mesmo plugin e o mesmo nome. As duas definições precisam ter uma base do vanilla. É possível mudar a base, o limite da pilha, os componentes e os callbacks sem alterar o ID numérico. Para itens com durabilidade, defina `max_stack` como 1. Quando o limite diminui, as pilhas maiores ficam intactas até serem divididas. Declare os itens antes das receitas que os usam.

**Desativar um item.** Omita o item recarregável ao recarregar o plugin ou declare apenas `{retired:1b}`. O nome e o ID ficam reservados. As pilhas antigas aparecem como barreiras e o item fica sem callbacks e deixa de aparecer nas consultas ao registro. Enquanto o item existir nos mundos salvos, chame `calcite.item_types.retire_item(ctx, name)` toda vez que o servidor iniciar. Para restaurar as pilhas, declare de novo o nome original com `reloadable:1b`.

O servidor recusa um item sem `base`, a menos que o plugin tenha a capacidade `modded_clients`, já que só um cliente com um mod que adicione o item consegue mostrá-lo.

Um item cujos `components` o tornam `enchantable` aceita os encantamentos que a `base` dele aceita: na mesa de encantamentos e na bigorna, com `/enchant` e em saques. Com `base: "minecraft:mace"` e `enchantable: {value: 15}` ele aceita `minecraft:density`, mas não `minecraft:sharpness`. Um pacote de dados que muda o que a base aceita muda isso também para o item. Um item sem `enchantable`, como o botão de um menu que parece uma espada, não aceita nada pela base. Um encantamento cujo `supported_items` cita um item, ou uma tag em que ele está, pode ser posto nele seja qual for a base. Só uma `minecraft:mace` faz o ataque esmagador da maça, então Densidade, que o reforça, não faz nada em um item que só tem a aparência de uma. Alcance (Sweeping Edge) só funciona em um item que está na tag de itens `minecraft:swords`, pois só esses fazem o ataque de varredura.

Um item com `max_damage` e um `max_stack` de 1 começa com um `damage` de 0, como no vanilla, a menos que os `components` dele deem outro. Assim ele pode se desgastar e quebrar, dois dele se juntam em uma bigorna, um rebolo ou uma grade de criação, e Inquebrável e Remendo funcionam nele. O que o desgasta está nos próprios `components`, não nos da base: com `weapon`, cada golpe o desgasta. Dê a ele `unbreakable: {}` se nunca deve se desgastar.

Um ejetor solta o item de um plugin, seja o que for que faça com a `base`, a menos que os `components` dele deem um `dispense_behavior`.

Se o item indicado em `bucket` não estiver registrado ou tiver sido desativado, os jogadores e os ejetores deixam a fonte do fluido intacta. Quando o item é restaurado, os jogadores podem voltar a esvaziar os baldes que tinham guardado.

No modo criativo quem escreve `custom_data` é o cliente, como no vanilla, então um jogador no criativo pode criar uma pilha de qualquer item personalizado dando a marca a uma pilha da base dele. O servidor a transforma no item personalizado, sem os componentes do próprio plugin, que nunca são enviados ao cliente. Um item com `creative` em false (padrão true) não pode ser criado assim. O servidor ignora um slot do criativo que ele preencheria, e no criativo uma pilha que é ou contém um desses itens não pode ser movida nem removida: o cliente recebe o slot de novo.

`"calcite:item"` em `custom_data` é do servidor: `registry_register` recusa uma definição de item cujos componentes o definem, e `item_make` recusa componentes que o definem.

## Padrões e pinturas {#patterns-and-paintings}

Use `calcite.artwork` para preparar entradas de um pacote de dados. Antes de empacotar, salve o JSON de `gallery_file` em `data/gallery/painting_variant/dawn.json`. Inclua a textura em um pacote de recursos. As pinturas têm de 1 a 16 blocos de largura e de altura. Tanto o título quanto o autor são opcionais.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.artwork.{PaintingVariant}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn gallery_file() -> (String, Json) ! AbiError {
    let picture = PaintingVariant {
        asset_id: "gallery:dawn",
        width: 3,
        height: 2,
        title: some(Json.Str("Dawn")),
    }
    return (try pack_path("painting_variant", "gallery:dawn"), try picture.json())
}

pub fn gallery_title(ctx: LiveCtx) -> Json? ! AbiError {
    let picture = try PaintingVariant.live(ctx, "gallery:dawn")
    return picture.title
}
```

| Pasta do pacote de dados | Criar JSON | Ler JSON | Ler com `live` |
| --- | --- | --- | --- |
| `trim_pattern` | `TrimPattern.json` | `TrimPattern.read` | `TrimPattern.live` |
| `trim_material` | `TrimMaterial.json` | `TrimMaterial.read` | `TrimMaterial.live` |
| `banner_pattern` | `BannerPattern.json` | `BannerPattern.read` | `BannerPattern.live` |
| `decorated_pot_pattern` | `DecoratedPotPattern.json` | `DecoratedPotPattern.read` | `DecoratedPotPattern.live` |
| `painting_variant` | `PaintingVariant.json` | `PaintingVariant.read` | `PaintingVariant.live` |

As chamadas em tempo real leem o arquivo do pacote selecionado de maior prioridade e retornam `not_found` se ele não existir. As descrições dos adornos de armadura, os títulos das pinturas e os nomes dos autores preservam a formatação do texto. Se `decal` for omitido, o valor será false.

Em um `ItemEdit`, `ArmorTrim.set` e `ArmorTrim.read` aceitam entradas por nome ou definidas no próprio item, assim como `set_banner_layers` e `banner_layers`. As descrições de adornos incorporadas ao item usam `Tag`. Use `TrimMaterialRef.set` para um ingrediente de ferraria. `set_painting` e `set_pottery_pattern` recebem chaves de registro. Chame `build` para verificar as referências.

### Estandartes e vasos decorados no mundo {#placed-banners-and-decorated-pots}

Leia os blocos carregados na sua região ou use `whole_world` no servidor. Faça isso antes de enfileirar alterações para o mesmo bloco. `PlacedBanner.read` obtém a cor de fundo do estado do bloco e mantém a formatação do nome e a ordem das camadas. `DecoratedPot.read` cria uma cópia dos dados sem abrir o vaso. Ambos aceitam dados salvos por meio de `decode(ctx, state, bytes)`.

Os lados `back`, `left`, `right` e `front` seguem a orientação do vaso. Cada lado aceita um modelo `ItemEdit` opcional. Um lado sem valor é diferente de um lado com um tijolo. Use `pot_decorations(ctx, item)` para ler os mesmos lados em um item. As decorações preservam os encantamentos inativos. Tanto os modelos dos lados quanto a pilha dentro do vaso mantêm as quantidades salvas de 1 a 99 mesmo quando o limite atual da pilha é menor. Valide cada pilha com `build(ctx)` antes de gravá-la.

`PotContents.Empty` indica um vaso vazio, `PotContents.Item` uma pilha guardada e `PotContents.Loot` uma tabela de saque ainda não sorteada com a respectiva semente. O leitor arredonda o valor numérico de `LootTableSeed` para baixo e usa 0 se o campo estiver ausente. Sem `LootTable`, ele ignora a semente.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.artwork.{DecoratedPot, PlacedBanner}

pub fn describe_pair(ctx: RegionCtx, world: World, flag: BlockPos, vase: BlockPos) -> String ! AbiError {
    let banner = try PlacedBanner.read(ctx, world, flag)
    let pot = try DecoratedPot.read(ctx, world, vase)
    let front = if let side = pot.decorations.front { side.item_id() } else { "-" }
    return "{banner.base_color} {banner.layers.len()} {front}"
}
```

## Receitas {#recipes}

`recipe_register(name, definition)` adiciona uma receita enquanto o plugin carrega. `definition` é um texto JSON na forma que uma receita de data pack tem, com um `type` completo. A chamada exige `registries`.

Desde a API 1.107, cada espaço de uma receita com ou sem formato pode receber uma tag como `"#minecraft:planks"`. Use a tag sozinha. Listas e verificações de componentes ainda exigem IDs de itens. Ao montar a tabela de receitas, o servidor resolve as tags usando os pacotes selecionados. Se uma tag estiver ausente ou vazia, ele ignora a receita inteira e registra isso no log. Uma tag também pode conter itens de plugins. Recarregar os pacotes pode mudar as opções ou restaurar uma receita ignorada.

Um plugin que sincroniza receitas com clientes com mods pode chamar `recipe_stream` quando a tabela estiver pronta. Passe os IDs de serializador que o cliente anunciou. A função codifica a tabela ativa, incluindo declarações de plugins compatíveis, com os codecs de rede vanilla. O plugin decide quando e em qual canal enviar os dados. Para o formato de rede de receitas vanilla, use `recipe_holders_stream`.

Registre a receita personalizada e seu exemplo calcite:example por recipe_register após registrar o serializador. Receitas de serializadores personalizados dos datapacks mantêm apenas o tipo, portanto os exemplos devem ser declarados por esta API.

Serializadores de fabricação personalizados podem incluir um exemplo finito no JSON da receita como `"calcite:example": {"type":"minecraft:crafting_shapeless","ingredients":["minecraft:feather"],"result":{"id":"minecraft:diamond"}}`. O `type` externo continua indicando o serializador do plugin, registrado com `crafting: 1b`. O servidor mantém seu matcher ativo. A sincronização valida o exemplo e o envia com o ID original usando o serializador padrão shaped ou shapeless. O autor deve garantir que o exemplo corresponda ao resultado real. Exemplos ausentes ou inválidos e ingredientes com condições de componentes são omitidos. Declarações `player_only` são incluídas, pois jogadores podem fabricá-las.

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

Use `GridIngredient` e `IngredientPart` de `calcite.ingredients` para um valor de `key` em receitas com formato definido ou uma entrada de `ingredients`. Chame `.json()` em `GridIngredient.Item("flint")` ou em `GridIngredient.Choices(set)` com um `RegistrySet` não vazio de itens ou uma tag de itens de `RegistrySet.tag`. Ar resulta em `bad_argument`. Uma tag também, em servidores anteriores à API 1.107.

Com `Json` de `std.json`, `try GridIngredient.Matching("book", [IngredientPart.CustomName(Json.Str("Notes"))]).json()` exige um livro com o nome Notes. Também é possível verificar `ItemName`, `Lore`, `ItemModel`, `CustomModelData`, `PotionContents` e `PotionDurationScale`. Informe cada componente no máximo uma vez. O valor efetivo de cada componente indicado precisa coincidir, inclusive quando vem do padrão. Componentes extras são permitidos. `recipe_register` verifica a receita completa.

`calcite.recipes` oferece quatro recursos opcionais. Em todos eles, `.json()` retorna um valor `Json`. Chame `.register(ctx)` durante o carregamento para registrar a receita por meio de `recipe_register`.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.recipes.{Cooker, CookingCategory, CookingRecipe, RecipeResult}

pub fn register_kiln(ctx: GlobalCtx) ! AbiError {
    let kiln = CookingRecipe {
        name: "blue_glass",
        cooker: Cooker.Furnace,
        input: ["lapis_lazuli"],
        result: RecipeResult { item: "blue_stained_glass", count: 2 },
        ticks: 100,
        experience: 0.25f32,
        category: CookingCategory.Blocks,
        group: "colored_glass",
    }
    try kiln.register(ctx)
}
```

`CookingRecipe` usa um `Cooker` (`Furnace`, `BlastFurnace`, `Smoker` ou `Campfire`). Defina `ticks` entre 1 e 32767 e `experience` entre 0 e 32767. Fogueiras exigem experiência zero.

Use `CraftingRecipe` com `CraftingGrid.Shaped(rows, keys)`, `Shapeless(ingredients)` ou `Transmute(input, material, count)`. Em receitas com ou sem formato definido, `GridIngredient` permite conferir uma tag de itens ou os componentes.

Use `StonecuttingRecipe` para o cortador de pedras. `SmithingRecipe` aceita `SmithingResult.Transform(RecipeResult)` ou `SmithingResult.Trim(pattern)`. Os adornos exigem os três grupos de ingredientes, `template`, `base` e `addition`. Para cozinhar, cortar pedras, trabalhar na bancada de ferraria ou transmutar, use listas não vazias de nomes de itens do Minecraft vanilla. Essas receitas não aceitam tags nos ingredientes.

`RecipeResult` contém `item`, `count` e, opcionalmente, `components` com valores de `IngredientPart`. O servidor ainda confere as entradas do registro, a propriedade, os limites de empilhamento, os padrões e o tamanho da receita. Em `Transmute`, `count` é o número de espaços de material, de 1 a 8. O resultado precisa ter quantidade 1 e nenhum componente, e a entrada, o material e o resultado não podem ter itens em comum. `SmithingResult.Transform` também exige quantidade 1. Uma lista não pode repetir um item.

Uma receita de data pack com o mesmo nome prevalece. Por padrão, o plugin deve declarar as mesmas receitas ao ser recarregado.

Com `plugin-reload-registry-policy=reconfigure`, declare a lista completa em `on_load`. Mantenha o nome para alterar uma receita, use um nome novo para adicionar outra ou omita a receita para removê-la. Se a recarga for bem-sucedida, o servidor mantém a ordem dos plugins e atualiza os livros de receitas e as prévias de fabricação nas telas abertas. Se o servidor recusar a recarga, as receitas anteriores continuam valendo.

A chamada falha com `bad_argument` para uma definição que não pode ser lida ou passa de 8192 bytes, ou um nome com mais de 256 bytes ou em outro namespace, `conflict` para um nome já usado, `budget_exceeded` acima de 256 receitas para o plugin ou 1024 para todos os plugins, e `wrong_phase` depois do carregamento.

## Mudar receitas do vanilla {#changing-vanilla-recipes}

O [data pack](#in-a-data-pack) de um plugin pode mudar ou remover receitas do vanilla sem nenhum código. Para mudar uma, inclua um arquivo no mesmo caminho. Por exemplo, `data/minecraft/recipe/torch.json` substitui a receita da tocha, e os jogadores continuam a desbloqueá-la como antes.

Para remover uma, adicione um `filter` ao `pack.mcmeta` que fica ao lado de `data/`. Oculte também o progresso que desbloqueia a receita. Ele cita a receita, e o servidor não inicia se um progresso citar uma receita que não existe.

```json
{
  "pack": {"description": "No torches", "min_format": 129, "max_format": 129},
  "calcite": {"below_world": true},
  "filter": {
    "block": [
      {"namespace": "^minecraft$", "path": "^recipe/torch\\.json$"},
      {"namespace": "^minecraft$", "path": "^advancement/recipes/decorations/torch\\.json$"}
    ]
  }
}
```

`namespace` e `path` são expressões regulares que podem corresponder a qualquer parte do texto, então `^` e `$` evitam que elas ocultem outros arquivos. O filtro oculta os arquivos correspondentes em todos os packs que carregam antes do pack do plugin. Com `below_world`, os packs do mundo carregam depois dele, então o dono do servidor pode trazer a receita de volta com um data pack. O servidor só lê `pack.mcmeta` se o plugin tiver uma pasta `data/`.

## Tabelas de saque {#loot-tables}

`loot_table_add(table, definition, flags)` adiciona grupos a uma tabela de saque enquanto o plugin carrega. A tabela pode ser do vanilla, de um pacote de dados ou do próprio plugin. Precisa de `registries` e da API 1.157.

`definition` é um texto JSON que contém só `pools`, escrito como na tabela de um pacote de dados. Os grupos são sorteados depois dos da tabela, na ordem de carregamento dos plugins. O servidor os adiciona ao carregar os pacotes de dados, na inicialização e a cada `/reload`, então nenhum código do plugin roda quando a tabela é sorteada.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "tags", name: "Tags", version: "0.1.0")
pub struct Tags {
    loot: Loot
}

pub struct Loot {}

impl Part for Loot {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        // One dungeon chest in ten gets an extra name tag.
        try ctx.loot_table_add(String("minecraft:chests/simple_dungeon"), String(#"
            {
              "pools": [{
                "rolls": 1,
                "condition": { "type": "minecraft:random_chance", "chance": 0.1 },
                "entries": [{ "type": "minecraft:item", "name": "minecraft:name_tag" }]
              }]
            }
        "#), 0)
    }
}
```

Com `flags` 0, uma tabela que vem de um dos pacotes de dados do mundo fica como o pacote a define. Passe `LOOT_ADD_DATA_PACKS` para adicionar os grupos ali também.

O servidor deixa de fora uma adição que não consegue usar e registra o motivo com o nome do plugin: a tabela não existe, os grupos não podem ser lidos ou citam algo que não está lá. Se os grupos de um plugin impedissem o carregamento dos pacotes de dados, como uma tabela que contém a si mesma, todas as adições desse plugin ficam de fora.

Por padrão, a recarga de um plugin precisa declarar as mesmas adições na mesma ordem. Com `plugin-reload-registry-policy=reconfigure`, a lista nova substitui a antiga e as tabelas mudam no próximo `/reload`.

Um servidor com adições não usa o cache de boot, então demora mais para iniciar. Uma cadeia longa de tabelas em que cada uma cita a seguinte várias vezes pode deixar o carregamento muito lento. Grupos que deixariam a tabela com mais de 512 níveis ficam de fora. Depois do próximo `/reload`, os grupos de um plugin desativado somem.

Falha com `bad_argument` se a tabela não for um ID ou passar de 256 bytes, se a definição passar de 8192 bytes ou tiver algo além de uma lista `pools` não vazia, e com outros valores de `flags`. Falha com `budget_exceeded` acima de 256 adições por plugin ou 1024 no total, e com `wrong_phase` depois do carregamento.

## Instrumentos e músicas da jukebox {#instruments-and-jukebox-songs}

Use `calcite.sounds` para criar o JSON de um pacote de dados. Antes de empacotar, salve o resultado de `song_file()` em `data/bells/jukebox_song/chime.json`. Para um instrumento, passe um `Instrument<Json>` a `Instrument.json` e use `data/bells/instrument/chime.json`. As durações são em segundos. Com `registries`, `register_sound` registra um evento sonoro durante o carregamento.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.sounds.{JukeboxSong, SoundEvent}
import std.json.{Json}

pub fn song_file() -> Json ! AbiError {
    let song = JukeboxSong {
        sound_event: SoundEvent.Named("minecraft:block.note_block.pling"),
        description: Json.Str("Bell"),
        length_in_seconds: 1.5f32,
        comparator_output: 3,
    }
    return try song.json()
}

pub fn signal(ctx: LiveCtx) -> i32 ! AbiError {
    let song = try JukeboxSong.live(ctx, "bells:chime")
    return song.comparator_output
}
```

Com `live`, `JukeboxSong.live` e `Instrument.live` leem o arquivo do pacote selecionado de maior prioridade que o contém. Se o arquivo não existir, retornam `not_found`. Use `JukeboxSong.read` ou `Instrument.read` se já tiver o JSON. Em um `ItemEdit`, `set_song` recebe a chave da música e `song_of` lê a chave em vigor. `InstrumentRef.set` e `InstrumentRef.read` também aceitam um `Instrument<Tag>` definido no próprio item. As referências são verificadas ao criar o item.

## Conjuntos de sons dos blocos {#block-sound-sets}

Um `BlockSoundSet` pode definir sons diferentes para quebrar, pisar, colocar, bater e aterrissar em um bloco. Cada som é opcional e aceita um `SoundEvent` por nome ou definido diretamente. Tanto `volume` (de 0,00001 a 10) quanto `pitch` (de 0,00001 a 2) têm valor padrão 1.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.sounds.{BlockSoundSet, SoundEvent}
import std.json.{Json}

pub fn softer_amethyst(ctx: LiveCtx) -> Json ! AbiError {
    var sounds = try BlockSoundSet.live(ctx, "minecraft:amethyst_block")
    sounds.volume = 0.75f32
    sounds.step_sound = some(SoundEvent.Named("minecraft:block.note_block.pling"))
    sounds.place_sound = some(SoundEvent.Inline("minecraft:block.glass.place", some(12.0f32)))
    return try sounds.json()
}
```

Com `live`, `BlockSoundSet.live` lê o arquivo de maior prioridade para uma chave. Se o arquivo estiver ausente, retorna `not_found`. Use `BlockSoundSet.read` para o JSON que você já tem. Salve o resultado deste exemplo como `data/minecraft/block_sound_set/amethyst_block.json` em um data pack. Editar a definição não altera o mundo em execução. Consultar o arquivo pela chave não indica qual conjunto um estado de bloco usa.

## Em um data pack {#in-a-data-pack}

Os arquivos no `data/` de um plugin, e em qualquer outro data pack, podem citar pelo ID os blocos, itens, componentes, fluidos e tipos de entidade do plugin, em receitas, tags, tabelas de saque, progressos, encantamentos e transformadores de blocos.

O data pack de um plugin carrega depois dos packs do mundo, então os arquivos dele vencem os deles. Para deixar os packs de um mundo mudarem ou removerem o que o plugin traz, como com um mod do Fabric, coloque ao lado do `data/` dele, em `plugins/<id>/` ou na raiz do pacote `.calcite`, um `pack.mcmeta` com `"calcite": {"below_world": true}` junto de `pack`. O pack então carrega logo depois do do vanilla.

Um arquivo que depende da configuração do plugin pode ser criado enquanto o plugin carrega: `data_pack_file(path, contents)` o adiciona ao data pack do plugin nesta inicialização, acima de um arquivo que o plugin traga no mesmo caminho. Crie os arquivos que mudam a geração do mundo a partir do que `worldgen_config_offer` retorna. Essa é a configuração que o mundo mantém, então os chunks novos combinam com os antigos mesmo depois que alguém muda as configurações.

O mundo mantém uma configuração oferecida para uma dimensão pelo nome, como `minecraft:overworld`, mas não uma oferecida para `*`. O plugin conta então como um que gera essa dimensão: o servidor não inicia com o mundo se o plugin faltar ou se uma atualização não citar a versão anterior em [`continues`](worldgen.md). Só um plugin que roda de forma nativa pode adicionar arquivos assim. Se o próprio pacote dele tiver um link, ou uma pasta onde o plugin adiciona um arquivo, o log avisa e o pacote inteiro é deixado de fora. Um mundo que mantém uma configuração dessas também não inicia nesse caso.

O `type` de uma receita pode ser um `recipe_serializer` que um plugin registrou. O servidor só verifica se o arquivo é um objeto com um tipo que ele conhece. Nenhum livro de receitas mostra a receita, mas progressos e tags de receitas podem citá-la. O próprio plugin lê o arquivo com `live_resource`, na [instância live](live-instance.md#data-packs) dele.

O servidor nunca faz uma receita dessas em uma fornalha ou em um cortador de pedras. Ele a faz em uma bancada de trabalho, na grade do próprio jogador e em um fabricador se a definição do serializador tem `crafting: 1b`, como com o `CustomRecipe` do Java. A instância live do plugin diz então o que uma grade produz, na chamada live `craft`:

- A entrada é a largura e a altura da grade como `u32` little-endian, sem as linhas e colunas vazias em volta do que há nela, depois o ID da receita e depois a pilha de cada slot, linha por linha, todas com quantidade 1. O ID e cada pilha têm o comprimento antes deles como `u32` little-endian.
- A resposta é a pilha que a grade produz, ou nada se ela não corresponde. Aí é a vez das receitas seguintes.
- Cada slot fica com o `crafting_remainder` do seu item.

O servidor guarda cada resposta e só pergunta de novo para outra grade, depois de `/reload` ou quando a instância live começou de novo, então uma resposta só pode depender da entrada. As chamadas vêm sem jogador, e um plugin que falha não produz nada. `live_craft` passa por cima dessas receitas para grades sobre as quais o servidor ainda não perguntou.

Blocos e entidades que guardam o estado na memória e agem a cada tick estão em [Instâncias live](live-instance.md).

## Um datapack próprio {#a-data-pack-of-its-own}

Um plugin também pode criar um datapack enquanto carrega, com tudo o que um datapack pode ter: encantamentos, tipos de dano, tags, receitas, tabelas de loot e o resto, em qualquer namespace. É um segundo datapack, ao lado do que o plugin traz, e `data_pack_put` coloca arquivos nele. Plugins nativos e WASM podem usá-lo. Já `data_pack_file` adiciona arquivos ao datapack que o plugin traz e só funciona em um plugin nativo. O segundo datapack é lido depois dos datapacks do mundo e da pasta `data` do plugin. `/datapack list` o mostra como `plugin/<id>/made`. Ele é criado de novo a cada vez que o plugin carrega, então pode seguir as configurações do plugin.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    glow: Glow
}

pub struct Glow {}

impl Part for Glow {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.data_pack_put(String("data/lamps/enchantment/glow.json"), #"{"description": "Glow", "supported_items": "minecraft:redstone_lamp", "weight": 5, "max_level": 1, "min_cost": {"base": 10, "per_level_above_first": 0}, "max_cost": {"base": 40, "per_level_above_first": 0}, "anvil_cost": 2, "slots": ["hand"]}"#.to_bytes())
        try ctx.data_pack_put(String("data/minecraft/tags/enchantment/in_enchanting_table.json"), #"{"values": ["lamps:glow"]}"#.to_bytes())
    }
}
```

Em uma tag, o que outros datapacks têm permanece, a menos que o arquivo tenha `"replace": true`.

| Chamada | O que faz | Falha com |
| --- | --- | --- |
| `data_pack_put(path, contents)` | Coloca um arquivo no datapack, ou substitui o que o plugin deu para aquele caminho. O JSON precisa ser JSON. O conteúdo é verificado quando o servidor lê seus datapacks. | `missing_capability` sem `registries`. `denied` sem `console` para funções, estruturas, geração de mundos, geradores de desafio e tags de funções, que podem executar comandos. `wrong_phase` depois do carregamento. `bad_argument` para um caminho que um datapack não pode ter, um texto que não é JSON ou um datapack grande demais, com o motivo em `last_error`. |
| `data_pack_read(folder)` | Dá os arquivos JSON de uma pasta como `tags/item`, com as pastas dentro dela: um composto NBT com uma lista para o ID de cada arquivo, com o arquivo como cada datapack o tem, primeiro o do mais baixo. Inclui os datapacks do Minecraft, os do mundo e os dos plugins carregados antes deste. | `missing_capability` sem `registries`. `wrong_phase` depois do carregamento. `bad_argument` para uma pasta que um datapack não pode ter. |

Se o datapack não puder ser lido quando o servidor iniciar, o servidor registra o motivo, desativa o plugin e inicia sem ele. Com o servidor em execução, o plugin só pode ser recarregado se der os mesmos arquivos. Caso contrário, é preciso reiniciar.

Referência (em inglês): [registry](../../../../../docs/plugins/api/registry.md).
