---
title: Inventários
description: Como ler e alterar os inventários dos jogadores, criar itens personalizados e o que eles fazem, e abrir contêineres sem um bloco por trás.
---

# Inventários

Um plugin obtém o inventário de um jogador com `player_inventory` e o lê e escreve um slot por vez. As pilhas de itens atravessam a ABI como NBT, do jeito que o vanilla as salva: um compound com `id`, `count` e `components` opcional. Um slot vazio corresponde a bytes vazios. Uma [instância live](live-instance.md#menus) pode abrir menus cujos slots ela mesma mantém, também para clientes com um mod.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "handsfree", name: "Hands free", version: "0.1.0")
pub struct HandsFree {
    join: Join
}

const OFF_HAND: u32 = 40

// Players join with an empty off hand. What was there moves to the first
// free hotbar slot, if there is one.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let bag = try ctx.player_inventory(player)
    let held = try ctx.inventory_get(bag, OFF_HAND)
    if held.is_empty() { return }
    for slot in 0u32..9 {
        if (try ctx.inventory_get(bag, slot)).is_empty() {
            try ctx.inventory_set(bag, slot, held)
            try ctx.inventory_set(bag, OFF_HAND, [])
            return
        }
    }
}
```

O plugin solicita as capacidades `events` e `world_write` em `plugin.toml`, que são concedidas mediante solicitação.

Um manipulador de payload em jogo pode usar `crafting_transfer` para colocar conjuntos completos na bancada de trabalho aberta. O servidor usa os itens do jogador, atualiza o inventário e a grade juntos e pode informar se concluiu a transferência.

## Inventários de jogadores {#player-inventories}

O inventário de um jogador tem 41 slots: de 0 a 8 a hotbar, de 9 a 35 o restante, de 36 a 39 pés, pernas, peito e cabeça, e 40 a mão secundária. O handle de `player_inventory` vale até o fim da chamada. As escritas entram em uma fila e são aplicadas em ordem quando o handler retorna, e leituras posteriores na mesma chamada já as veem.

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `player_inventory(player)` | O inventário do jogador. | `out_of_region`, `stale_handle`. |
| `inventory_size(inventory)` | O número de slots, 41. | `stale_handle` para um handle de outra chamada ou de um jogador que saiu. `out_of_region`. `conflict` para uma [edição de menu descartada](#virtual-containers). |
| `inventory_get(inventory, slot)` | A pilha em um slot como NBT, ou bytes vazios para um slot vazio. | `bad_argument` para um slot acima de 40. `stale_handle`, `out_of_region`. `conflict` como em `inventory_size`. |
| `inventory_set(inventory, slot, item)` | Coloca uma pilha em um slot, ou o esvazia com bytes vazios. Exige `world_write`. | `bad_argument` para um slot acima de 40, uma pilha sem um `id` do tipo string, ou componentes que não correspondem aos seus codecs. `bad_layout` se `item` não for NBT. `conflict` depois de `player_drop_slot`, `player_drop_stack`, `player_grant_items` ou `player_item_transaction` na mesma chamada. `stale_handle`, `out_of_region`. |

Essas chamadas também funcionam em outros inventários: o que um handler de `"container_open"` recebe, que pode ser alterado, os somente leitura que `"inventory_click"`, `"virtual_menu"` e `"container_close"` dão (`denied` para `inventory_set`), e um [contêiner virtual](#virtual-containers) enquanto roda a chamada que o abriu. Cada um tem o próprio tamanho, então consulte `inventory_size`. Os instantâneos de `reserved_loot` são somente leitura.

## Recuperação de inventários {#inventory-recovery}

A API 1.192 exige a [concessão explícita](capabilities-and-budgets.md#capabilities) de `recovery_read` em todas essas chamadas. Verifique `available(ctx)` em `calcite.recovery`. Envie `Recovery.capabilities()` para consultar os limites e as permissões. O número de solicitação de `recovery_query` ou `recovery_apply` pertence a este plugin. Consulte `recovery_result` em um tick posterior. O SDK lê a resposta imutável em páginas de até 1 MiB. Se retornar `none`, a resposta ainda está pendente.

```calx
import calcite.{AbiError, GlobalCtx, Uuid}
import calcite.recovery.{Recovery, Reply, poll}

pub fn inspect(ctx: GlobalCtx, uuid: Uuid) -> i64 ! AbiError {
    let query = try Recovery.inventory(uuid)
    return try query.submit(ctx)
}

pub fn result(ctx: GlobalCtx, ticket: i64) -> Reply? ! AbiError {
    return try poll(ctx, ticket)
}

pub fn select_slot(ctx: GlobalCtx, reply: Reply, operation: i64, slot: i32) -> i64 ! AbiError {
    let before = try reply.inventory()
    var after = try before.contents()
    after.selected = slot
    let change = try Recovery.replace(before, operation, after)
    return try change.submit(ctx)
}
```

Use `inspect` com o UUID do jogador. Chame `select_slot` só depois da autorização da equipe e de uma resposta `ok`. Guarde o instantâneo original para comparação. Ele inclui 41 espaços, os 27 do baú do End, a seleção e os valores exatos de experiência. Espaços vazios são representados por compostos vazios. Primeiro feche o menu e esvazie o cursor e a grade de criação. Obtenha outro instantâneo após um conflito, reconexão, renascimento ou mudança de mundo. Um instantâneo pode ter até 4 MiB e uma transação de jogador, até 256 KiB.

Gravações também exigem `recovery_write`, `world_write` e `action_audit`. Uma compensação exige tanto `compensation` quanto `recovery_compensate`. Salve a solicitação exata com um número de operação novo e crescente. O número da solicitação só confirma a entrada na fila. Se a resposta se perder, consulte `Recovery.receipt(Target.Player(uuid), operation)` antes de tentar de novo. Um resultado desconhecido continua sem solução. Use `Recovery.undo` com um número novo e o resultado exato que foi confirmado. Uma resposta `unavailable` com `busy`, `prior_save` ou `backpressure` não mudou nada, então envie a mesma solicitação de novo um pouco depois. O servidor guarda todos os números para sempre, mas descarta os detalhes de resultados antigos quando precisa de espaço. `expired` significa que a solicitação já terminou e nunca será executada de novo, então salve os resultados de que precisar.

Para compensar um jogador desconectado, grave a solicitação no armazenamento persistente do plugin. `Recovery.grant_on_join` exige a última captura online confirmada sem alterações pendentes e o registro contínuo do histórico. A fila fica na memória. Em caso de `queued` ou `pending`, consulte o recibo depois que o jogador entrar. Se o servidor estiver ocupado salvando quando ele entrar, a entrega espera a próxima entrada dele.

Cada plugin pode usar a captura válida mais recente de cada um dos últimos 2048 jogadores consultados. Após uma lacuna no histórico ou o descarte da captura, `unavailable` com `checkpoint` indica que é preciso obter uma nova captura desse jogador enquanto ele estiver conectado.

### Ler o histórico do inventário {#reading-inventory-history}

Chame `begin_history` uma vez. Tanto `recovery_watch` quanto `Recovery.history()` exigem `recovery_read`, `recovery_history` e `action_audit`.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.recovery.{Recovery, watch}

pub fn begin_history(ctx: GlobalCtx) ! AbiError {
    try watch(ctx, true)
}

pub fn read_history(ctx: GlobalCtx, saved_through: i64?) -> i64 ! AbiError {
    let query = try Recovery.history(0, 64, saved_through)
    return try query.submit(ctx)
}
```

Em um tick posterior, salve uma captura sem alterações pendentes e o respectivo `cursor` para cada jogador autenticado que você acompanha. Chame `read_history(ctx, none)` e consulte o ticket até obter uma resposta. Use `reply.history()` para ler as respostas `ok` e `gap`.

Para cada jogador, reproduza as linhas posteriores ao cursor dele. Em `inventory_change`, `changes` mostra os valores `before` e `after` das alterações confirmadas, inclusive de experiência. Mantenha separadas as gravações no mesmo slot durante um tick. Relacione as transferências conhecidas por `transaction`.

`counterparts` lista os demais espaços da transferência. Se só o recipiente mudou, `inventory_peer` mantém a revisão do jogador e `changes` fica vazio. Procure o mesmo `transaction` em `inventory_drop` para obter o `item_uuid` do item solto. Em `editors`, `editor` identifica o plugin que alterou uma ação aceita. `actor` continua identificando o jogador.

- Ao encontrar `inventory_gap` ou se `row.needs_baseline` for verdadeiro, pause a reprodução para esse UUID até que seu plugin salve uma nova captura. Confira se `history_epoch` e `gap_id` das linhas seguintes coincidem com os da captura.
- Se `page.missed` for diferente de zero ou `page.epoch` mudar, faça novas capturas de todos os jogadores acompanhados, mesmo que a página esteja vazia. As capturas não permitem reconstruir as linhas perdidas.

O zero inicial retoma a leitura a partir da última confirmação do plugin. Elimine duplicatas por `row.id`. Salve a página inteira e as capturas necessárias antes de passar `some(page.through)` na próxima chamada.

O registro de uma morte por si só não comprova o que continua faltando. Apenas `committed` confirma a alteração dos dados do jogador. Em caso de `uncertain`, consulte o recibo original e não repita a entrega.

Leia todas as páginas de `Recovery.lineage` para este mundo e esta morte. Depois que o jogador renasce, a perda de um item destruído só pode ser confirmada se o salvamento completo com `save-all flush` for bem-sucedido. O salvamento automático e o comando `save-all` sozinho não bastam. Se o rastreamento foi contínuo, use `Recovery.claim` uma vez por espaço original, com os mesmos componentes e a quantidade positiva exata de `eligible`. Pare se houver uma lacuna ou mudança de época. Os itens de plugins, os recipientes e as pilhas que podem conter outros itens permanecem no histórico. O simples desaparecimento deles não permite recuperá-los. O servidor lembra um número limitado de mortes em cada mundo, portanto reivindique logo. Uma morte mais antiga retorna `gap`, e uma linha `forgotten` significa que nada mais dela pode ser creditado.

Para as recompensas imediatas pela morte de uma criatura, associe `entity_death.event_id` a `entity_death_result.death_event` na mesma época. Apenas `recorded` confirma as inserções, recusas e fusões de orbes de experiência informadas. Resultados ausentes ou com o valor `unknown` não confirmam nada. Nunca conceda itens com base nessas linhas.

## Itens personalizados {#custom-items}

Registre o tipo durante o carregamento, com a capacidade `registries`. Plugins nativos e Wasm usam o mesmo SDK. O servidor salva `smith:charm`. Sem o modelo do pacote de recursos, o cliente vanilla vê uma esmeralda. Use `creative: false` se apenas o servidor deve distribuir o item.

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{plugin}
import calcite.combat_items.{AttackRange, BlocksAttacks, DamageReduction}
import calcite.item_types.{ItemType, register_private_component}
import calcite.items.{edit_item, new_item}
import calcite.kit.{Part}
import std.nbt.{Tag}

@plugin(id: "smith", name: "Smith", version: "0.1.0")
pub struct Smith {
    content: Content
}

pub struct Content {}

impl Part for Content {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try register_private_component(ctx, "charges", Tag.String("int"))
        var charm = ItemType { base: "minecraft:emerald", max_stack: 1, creative: false }
        charm.components.insert("smith:charges", Tag.Int(7))
        _ = try charm.register(ctx, "charm")
    }
}

pub fn make_charm(ctx: RegionCtx) -> List<u8> ! AbiError {
    var item = try new_item("smith:charm")
    try item.named("Aurora")
    try item.model("smith:aurora")
    try item.glint(true)
    return try item.build(ctx)
}

pub fn spend(ctx: RegionCtx, stack: List<u8>) -> List<u8>? ! AbiError {
    if stack.is_empty() { return none }
    var item = try edit_item(ctx, stack)
    if item.item_id() != "smith:charm" { return none }
    let Tag.Int(n) = try item.component(ctx, "smith:charges") else return none
    if n < 1 { return none }
    try item.set("smith:charges", Tag.Int(n - 1))
    return some(try item.build(ctx))
}

pub fn parry(ctx: RegionCtx, stack: List<u8>) -> List<u8> ! AbiError {
    var item = try edit_item(ctx, stack)
    var reach = (try AttackRange.read(ctx, item)) ?? AttackRange()
    var guard = (try BlocksAttacks.read(ctx, item)) ?? BlocksAttacks()
    reach.max_reach = 4.0f32
    guard.damage_reductions = [DamageReduction { factor: 0.5f32 }]
    try reach.set(mut item)
    try guard.set(mut item)
    return try item.build(ctx)
}
```

Na mesma chamada de região, passe o conteúdo atual do espaço de `inventory_get` para `spend`. Chame `inventory_set` apenas se receber `some`. `build` valida a pilha inteira sem alterar o inventário. Não grave uma cópia de uma chamada anterior.

`change` consulta a alteração e `component` o valor efetivo. `unset` oculta o padrão, `reset` o restaura e `copy_component` copia um valor resolvido. Use `set` para qualquer componente persistente aceito pelo codec. As regras de `Tool` determinam velocidade e drops separadamente, em ordem. `modifier` substitui um par de atributo e ID. `on_consume` acrescenta um efeito.

A partir da API 1.142, `components(ctx)` ([`item_defaults`](api/inventory.md#item_defaults)) retorna todos os valores efetivos, inclusive os herdados. `item_defaults` retorna `wrong_phase` em `on_load` tanto na primeira carga quanto ao recarregar o plugin. `changed_keys()` lista apenas as alterações, inclusive as remoções. `overridden` verifica se o valor difere do padrão.

`with_changes` copia as alterações selecionadas para uma nova pilha e valida o resultado inteiro. O filtro recebe IDs completos. Ao selecionar `minecraft:enchantments` ou `minecraft:stored_enchantments`, você também copia os encantamentos inativos daquele componente. `matches_without` ignora os componentes listados e, se o último argumento for `true`, a quantidade. Se a lista contiver um componente desconhecido, `matches_without` retorna `not_found`. Sempre compara o tipo de item e os encantamentos inativos.

`parry` define o alcance máximo normal em quatro blocos e reduz pela metade o dano dos golpes que atendem às condições durante o bloqueio. Um item sem `attack_range` usa o `entity_interaction_range` do jogador. Depois de `parry`, ele usa os valores do componente, com uma margem de 0.3 ao redor da entidade e alcance de 5 no modo criativo. `read` inclui os valores herdados e retorna `none` se o componente estiver ausente. `set` substitui apenas esse componente. Todas as regras aplicáveis em `damage_reductions` são executadas em ordem. Uma lista vazia não bloqueia nenhum dano. Use um `RegistrySet` de `REGISTRY_DAMAGE_TYPE` para `types` ou `bypassed_by`, `BlockingWear` para o desgaste do item e `SoundEvent` para os sons.

`put_data` e `put_tag` salvam `custom_data` com namespace visível ao cliente. Não confie nesses dados para verificar cargas ou propriedade. Componentes privados ficam no servidor e podem ser lidos por outros plugins.

Vincule uma pilha com `edit.bind_to(ctx, owner)`, em que `owner` é o UUID do jogador. Consulte o vínculo com `edit.bound_to(ctx)` ou remova-o com `edit.unbind(ctx)`. Salve a pilha editada. O UUID fica visível em `minecraft:custom_data` na chave `calcite:soulbound`. Servidores antigos sem esse recurso o tratam como um dado comum.

O dono pode mover e equipar o item, mas não pode jogá-lo no chão nem guardá-lo em um baú. Um bloco vinculado não pode ser colocado. Um barco, carrinho, suporte de armadura ou quadro vinculado pode, e vira um item comum ao ser quebrado. Ele mantém o item ao morrer, mesmo com a maldição do desaparecimento. A restrição também vale para trouxas e caixas que contenham o item. Funis não podem movê-lo. O item ainda pode se desgastar ou ser consumido. Operadores e plugins com permissão de escrita podem substituí-lo ou removê-lo.

### Dicas de ferramenta e dados do modelo {#tooltips-and-model-data}

Este exemplo oculta os encantamentos na dica de ferramenta e deixa apenas `reward` na lista `strings`. Para mudar a aparência do item, o pacote de recursos precisa usar esse valor. `mark_reward` retorna uma pilha separada sem alterar o inventário.

```calx
import calcite.{RegionCtx, AbiError}
import calcite.items.{edit_item, TooltipEdit, ModelDataEdit}

pub fn mark_reward(ctx: RegionCtx, stack: List<u8>) -> List<u8> ! AbiError {
    var item = try edit_item(ctx, stack)
    _ = try item.edit_tooltip(ctx, TooltipEdit { hide: [String("enchantments")] })
    _ = try item.edit_model_data(ctx, ModelDataEdit { strings: some([String("reward")]) })
    return try item.build(ctx)
}
```

Chame `item.current_tooltip(ctx)` e use `.hides(name)` no resultado para saber se um componente está na lista de componentes ocultos, independentemente de `hide_tooltip`. Não inclua o mesmo componente em `hide` e `show`, mesmo com nomes diferentes como `enchantments` e `minecraft:enchantments`.

`hide_groups` e `show_groups` aceitam valores de `TooltipGroup` e podem ficar na mesma edição que os nomes. `TooltipGroup.Details` é o que o item contém: 17 componentes, como `potion_contents`, `banner_patterns`, `map_id` e `written_book_content`. Ele não inclui `jukebox_playable`, `ominous_bottle_amplifier` nem `suspicious_stew_effects`, que você pode ocultar pelo nome. Cada um dos outros grupos é um único componente, e `components()` lista os IDs. Para trazer de volta uma linha de um grupo oculto, informe o nome dela em `show` em uma edição posterior. `hides_group(group)` e `hidden_groups()` só contam um grupo quando ele está totalmente oculto.

Se uma edição citar um componente desconhecido ou pedir para ocultar e mostrar o mesmo, o item fica como estava. Ao mostrar algo que o item oculta por padrão, a alteração é salva na pilha. `item.reset("tooltip_display")` volta ao padrão. Uma linha oculta só some da dica de ferramenta. Os clientes continuam recebendo o componente, então guarde dados secretos em um componente privado.

`item.current_model_data(ctx)` lê os dados do modelo em vigor. Só as listas que você informar serão substituídas. Use `[]` para esvaziar um canal. Os demais mantêm os valores na mesma ordem. Informe as novas cores em RGB de 24 bits. Se a edição não mudar nenhum valor, os componentes ausentes, removidos ou herdados ficam como estavam.

### Nomes, raridade e lore {#names-rarity-and-lore}

`calcite.item_names` fornece o nome que os jogadores veem. Este exemplo envia o nome de uma pilha entre colchetes, com a dica de ferramenta ao passar o cursor.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_names.{ItemName}
import calcite.items.{edit_item}
import calcite.kit.{to_bytes}

pub fn show_name(ctx: RegionCtx, player: Player, stack: List<u8>) ! AbiError {
    let item = try edit_item(ctx, stack)
    let name = try ItemName.read(ctx, item)
    try ctx.player_send(player, to_bytes(name.label()), false)
}
```

`text()` é o nome personalizado, senão o título de um livro assinado, senão o nome do próprio item. Em poções, flechas com efeito, cabeças de jogador, bússolas com `lodestone_tracker` e escudos tingidos, ele depende do que está na pilha. Um item de plugin usa o seu `item_name` ou, se não tiver um, o ID. Se a `base` dele for um desses, os clientes podem mostrar outro nome, já que se guiam pelo que está na pilha.

`styled()` acrescenta a cor da raridade e deixa em itálico um nome personalizado. `hover` é só a dica de ferramenta, para os seus próprios textos. Ela deixa de fora os componentes de plugins e os encantamentos inativos, inclusive os de pilhas dentro do item. `custom_data` permanece, pois os clientes já o recebem com o item.

Cada cliente mostra os nomes traduzidos no próprio idioma. `translation_key()` fornece a chave do nome do próprio item. Para um texto em inglês, como em um log, chame `ctx.text_plain(to_bytes(name.text()))`. Assim como `components`, `ItemName.read` precisa da API 1.142 e retorna `wrong_phase` em `on_load`.

`Rarity.read(ctx, item)` fornece a raridade salva, e `Rarity.Epic.set(mut item)` a altera. `name.rarity` também considera os encantamentos, como a cor do nome, mas não os inativos.

Nomes personalizados e lore ficam em itálico, a menos que o texto diga o contrário. `upright(ctx, text)` transforma um `Text` em uma tag sem itálico, para `item.set("custom_name", tag)` ou `item.lore_line`. `shown_lore(ctx, item)` fornece a lore com a cor e o itálico da dica de ferramenta.

### Compostagem, ovos geradores e couro {#composting-spawn-eggs-and-leather}

`calcite.item_info` responde o que o jogo sabe sobre um item. Este exemplo diz como uma pilha se sai na compostagem.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_info.{compost_chance}
import calcite.items.{edit_item}

pub fn compost_note(ctx: RegionCtx, stack: List<u8>) -> String ! AbiError {
    let chance = try compost_chance(ctx, try edit_item(ctx, stack)) else return String("Doesn't compost")
    return "Adds a layer {i32.saturate(chance * 100.0 + 0.5)}% of the time"
}
```

`compost_chance(ctx, item, level)` é a chance, de 0 a 1, de um item acrescentar uma camada a uma composteira com `level` camadas. `none` significa que as composteiras não aceitam o item, e 0, que aceitam sem nunca ganhar uma camada. Omita `level` para perguntar sobre uma composteira com uma camada: no vanilla, uma vazia sempre ganha a primeira. A partir de 7 camadas, a chance é 0.

A chance segue o componente `compostable` da pilha e os pacotes de dados carregados, inclusive depois de `/reload`. A chamada falha com `unsupported` se um pacote de dados fizer a chance depender de mais do que a composteira, como uma pontuação. Precisa da API 1.176. Para passar um estado de bloco seu, chame [`item_compost_chance`](api/inventory.md#item_compost_chance).

`spawn_egg(ctx, "minecraft:pig")` dá o ID do ovo gerador de uma criatura, ou `none` se ela não tiver um. O ovo de um plugin é encontrado pelo ID, `brutes:brute_spawn_egg` para `brutes:brute`, e precisa gerar essa criatura por padrão. `spawned_type(ctx, item)` lê o que uma pilha gera.

`shown_color(ctx, item)` dá a cor de um item tingido em RGB. A armadura de couro do vanilla sem tintura dá `LEATHER_COLOR`, e qualquer outro item sem tintura dá `none`.

### Lore por jogador {#lore-per-viewer}

`player_item_lore(player, rows)` mostra a um jogador uma lore diferente nos itens, sem alterar os itens. No SDK, preencha um `ViewerLore` com `put(ctx, key, lines)` e use `send` na região do jogador. Cada envio substitui tudo o que o plugin mostrava antes a esse jogador, e um envio vazio remove tudo. A lore vale até o jogador desconectar ou o plugin recarregar.

`key` é o caminho de um dos itens personalizados do plugin, como `charm`. Para dar uma linha a qualquer outra pilha, ponha uma chave nela com `viewer_key`. Os outros clientes conseguem ver essa chave, então use-a só para exibição. Uma chave sem linhas oculta a lore do item. Jogadores no modo criativo veem a lore salva.

A chamada falha com `denied` para uma chave em outro namespace, e com `bad_argument` acima de 32 chaves, 16 linhas por chave, 256 bytes por linha ou 8192 bytes no total.

### Itens como texto {#items-as-text}

`calcite.item_text` escreve um item como os comandos fazem, para guardá-lo em um arquivo de configuração ou mostrar a um administrador o que há nele.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_text.{format_item, parse_item}
import calcite.items.{edit_item}

// Such as minecraft:iron_sword[minecraft:damage=5,!minecraft:tool].
pub fn describe(ctx: RegionCtx, stack: List<u8>) -> String ! AbiError {
    let item = try edit_item(ctx, stack)
    return try format_item(ctx, item)
}

pub fn three_of(ctx: RegionCtx, text: String) -> List<u8> ! AbiError {
    let item = try parse_item(ctx, text, 3)
    return try item.build(ctx)
}
```

O texto tem o ID completo e as alterações da própria pilha, sem a quantidade nem os valores padrão do item. Ao contrário de `hover`, ele tem os componentes de plugins, até os privados, então não o mostre a jogadores que não devem vê-los.

`parse_item` lê o mesmo que `/give`, como `iron_sword[damage=5,!tool]`, e verifica a pilha pronta. Retorna `not_found` para um item desconhecido e `bad_argument` para qualquer outra coisa que não consiga ler. `format_item` retorna `unsupported` se não for possível obter a mesma pilha a partir do texto. Isso acontece com encantamentos inativos, com um NaN nos dados ou com mais de 64 KiB de alterações.

### Comida, bebidas e equipamento {#food-drinks-and-equipment}

`calcite.consumables` define o que acontece quando um item é consumido. `tonic` cria uma bebida que leva meio segundo para tomar. Ela cura veneno, depois dá velocidade em metade das vezes e inicia um tempo de recarga de dez segundos.

```calx
import calcite.{AbiError, REGISTRY_MOB_EFFECT, RegionCtx}
import calcite.consumables.{Consumable, ConsumeEffect, Food, UseAnimation, UseCooldown}
import calcite.items.{ItemEffect, new_item}
import calcite.registry_sets.{RegistrySet}
import calcite.sounds.{SoundEvent}

pub fn tonic(ctx: RegionCtx) -> List<u8> ! AbiError {
    var poison = RegistrySet.empty(REGISTRY_MOB_EFFECT)
    _ = try poison.add(ctx, "poison")
    let drink = Consumable {
        seconds: 0.5f32, animation: UseAnimation.Drink, particles: false,
        sound: some(SoundEvent.Named("item.honey_bottle.drink")),
        effects: [
            ConsumeEffect.Remove(poison),
            ConsumeEffect.Apply([ItemEffect { id: "speed", ticks: 200 }], 0.5f32),
        ],
    }
    let gain = Food { nutrition: 2, saturation: 0.4f32, can_always_eat: true }
    let wait = UseCooldown { seconds: 10.0f32 }
    var item = try new_item("honey_bottle")
    try drink.set(mut item)
    try gain.set(mut item)
    try wait.set(mut item)
    return try item.build(ctx)
}
```

Um item sem `Consumable` não pode ser comido nem bebido. `Food` define o quanto ele alimenta. Sem `can_always_eat`, jogadores que não estão com fome só podem usá-lo no modo criativo. Os `effects` acontecem em ordem no fim. `Apply` dá todas as suas doses ou nenhuma com um único sorteio, e os outros são `Remove`, `ClearAll`, `Teleport` e `PlaySound`. Sem `sound`, usar o item não faz som.

`Equippable`, em `calcite.equipment`, é o componente `equippable` inteiro: o espaço, os sons, o `asset_id`, quem pode vestir o item e se ejetores e tesouras funcionam nele.

`read` e `set` funcionam como em `AttackRange`. `item.food`, `item.cooldown` e `item.equip` são formas mais curtas de definir os campos mais comuns. Para os valores padrão de um item personalizado, insira `as_tag()` em `components`. `Consumable.read` retorna `unsupported` para um efeito com `hidden_effect`, pois não consegue preservá-lo. Leia uma pilha assim com `item.component`.

### Habilidades de itens {#item-abilities}

`calcite.item_abilities` transforma um clique com um item em uma única ação. Inscreva-se com `@on` nos eventos que iniciam a habilidade: `"player_use_item"` (um clique com o botão direito), `"player_interact_block"`, `"player_interact_entity"` ou `"player_swing"`. `ability_input(ctx, e)` lê o evento, e retorna `none` para uma mão vazia ou um clique que outro handler já tratou. `claim(ctx, rule)` verifica o item, a mão e se o jogador está agachado, confere o slot de novo e marca o clique como tratado, então chame-o antes de fazer qualquer coisa.

Em `player_interact_block`, use `BlockClick.read(e)` de `calcite.item_abilities`. Chame `set_block(ctx, false)` para pular a ação do bloco e deixar o item agir, por exemplo para colocar um bloco encostado num barril. Com `set_item(ctx, false)`, a ação normal da mão principal, como abrir o barril, continua disponível sem que o bloco receba o item ou que ele seja colocado.

Com o item desativado, o bloco só executa a ação padrão da mão principal se a pilha original normalmente resultaria em `TRY_WITH_EMPTY_HAND`. Uma segunda flor deixa o vaso cheio como está. Um graveto não detona uma âncora de renascimento carregada se houver pedra luminosa na outra mão. Quando seria possível colocar uma vela em um bolo, o jogador não coloca a vela nem come o bolo.

Mesmo com o bloco desativado, a instância ativa recebe o clique e pode abrir o próprio menu. Em servidores anteriores, `BlockClick.read` usa `true` para cada opção ausente.

As duas opções começam em `true` para cada mão. Um manipulador posterior pode mudar qualquer uma delas. As verificações de agachamento, permissão e tempo de recarga continuam valendo. Cancelar interrompe ambas as ações. Um pedido separado de `player_use_item` tem sua própria decisão.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.item_abilities.{Ability, ability_input}
import calcite.kit.{Event}

@plugin(id: "mender", name: "Mender", version: "0.1.0")
pub struct Mender {
    mend: Mend
}

// Sneak and right-click with an amethyst shard to heal two hearts, every five seconds.
@on("player_use_item")
pub fn mend(ctx: RegionCtx, e: Event) ! AbiError {
    let rule = Ability { item: "minecraft:amethyst_shard", sneaking: some(true), cooldown_ticks: 100 }
    var click = (try ability_input(ctx, e)) else return
    if try click.claim(ctx, rule) {
        try ctx.player_heal(click.player, 4.0f32)
    }
}
```

- `cooldown_ticks` (0 a 72000) mostra a recarga do vanilla no item, e só funciona com `"player_use_item"`. Assumir um movimento do braço mantém a animação. Use `Event.cancel` para ocultá-la dos outros jogadores. O ataque é tratado separadamente.
- Para gastar uma carga ao iniciar a recarga, defina `after_use: some(try item.build(ctx))` na regra `Ability` enviada para `claim` em `player_use_item`. Isso propõe uma alteração. Não mexa no espaço até o fim do evento. Use `after_use: some([])` para esvaziar a mão. Omita o argumento para manter o item.
- Um clique em um bloco também pode enviar um uso. `AbilityGate`, mantido por jogador, deixa uma habilidade rodar no máximo uma vez por tick.
- Compare pelo ID do item ou por um componente privado, nunca pelo nome ou pela lore, que um jogador consegue copiar.

Outros módulos ajudam com o resto:

| Módulo | Para |
| --- | --- |
| `calcite.item_cooldowns` | Recargas e cargas que o plugin guarda, compartilhadas entre itens ou gatilhos por `group`. `Cooldowns.claim(tick, rule)` gasta uma carga e diz se havia uma, e `read` diz quantas restam. Uma tabela por jogador, com 64 grupos em cada. Ela não é salva e não aparece no cliente. |
| `calcite.item_triggers` | `first_trigger(ctx, e, rules)` dá o índice da primeira regra que corresponde a um evento, por item, mão, bloco, mundo, permissão e assim por diante. Não executa nada. |
| `calcite.item_instances` | Itens únicos. Cada um recebe um número de série e uma revisão em componentes privados e um registro salvo, e uma cópia de uma revisão antiga é recusada. Chame-o só da instância global. O cabeçalho do módulo explica como entregar um item com segurança. |
| `calcite.item_models` | Para uma ferramenta de build: gera as definições de itens, os modelos, as texturas e os arquivos de equipamento de um pacote de recursos (`ModelPack`), que vão na pasta do plugin antes de ele ser empacotado. |

### Confira as imagens antes de montar o pacote {#check-image-files-before-packing}

`TextureAsset.new` associa um ID ao seu PNG. `identifier()` retorna o ID, `texture_path()` a chave do recurso e `file()` o caminho relativo à raiz do plugin. `TextureAsset.from_file` deduz o ID usual. Uma segunda chave explícita descreve onde o cliente já procura a imagem. Ela não muda esse local.

Um caminho explícito deve indicar um PNG em `textures/`, como `smith:textures/entity/ash.png`. Use `none` como animação nas aparências dos animais e nos equipamentos vestidos. Os metadados de animação se aplicam aos sprites de um atlas, como as texturas de blocos e itens.

```calx
import calcite.{AbiError}
import calcite.item_models.{ModelPack, TextureAsset}
import calcite.variants.{SkinVariant}

pub fn check_skin(pack: mut ModelPack, skin: SkinVariant, png: List<u8>) -> List<String> ! AbiError {
    let ash = try TextureAsset.new("smith:entity/wolf/ash")
    try pack.add_texture(ash, png, none)
    return try pack.missing_textures(try skin.textures())
}
```

`SkinVariant.textures()` lista cada imagem uma única vez, começando pelos adultos. `EquipmentLayers.textures()` mantém a ordem de desenho. Partes do corpo diferentes podem usar o mesmo ID com arquivos distintos. `missing_textures` lista uma vez cada arquivo ausente neste espaço de nomes. Defina `include_external` como `true` para incluir os outros espaços. A verificação só considera os arquivos adicionados a esta compilação.

### Conjuntos de equipamento e atributos {#equipment-sets-and-stats}

`calcite.equipment` lê o que um jogador veste em um handler de `"player_equipment_changed"`. `set_count(e, pieces)` conta quantas peças de um conjunto ele está usando, e `Bonuses` reúne até oito efeitos e os envia com [`player_equipment_effects`](players.md#gear-bonuses). `calcite.item_stats` soma um número próprio do plugin, como a chance de crítico, em tudo o que o jogador veste. O plugin decide o que esse número faz.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.equipment.{Bonuses, Piece, Slot, set_count}
import calcite.kit.{Event}

@plugin(id: "goldset", name: "Gold set", version: "0.1.0")
pub struct GoldSet {
    dress: Dress
}

// Two pieces of gold armor give Haste I, all four give Haste II.
@on("player_equipment_changed")
pub fn dress(ctx: RegionCtx, e: Event) ! AbiError {
    if e.get<bool>("unavailable") ?? false { return }
    let worn = try set_count(e, [
        Piece { slot: Slot.Head, item: "minecraft:golden_helmet" },
        Piece { slot: Slot.Chest, item: "minecraft:golden_chestplate" },
        Piece { slot: Slot.Legs, item: "minecraft:golden_leggings" },
        Piece { slot: Slot.Feet, item: "minecraft:golden_boots" },
    ])
    var gains = Bonuses {}
    if worn >= 2 { try gains.offer("minecraft:haste", if worn == 4 { 1 } else { 0 }) }
    try gains.apply(ctx, e)
}
```

### Estrelas de fogo de artifício e foguetes {#firework-stars-and-rockets}

`copy_star` acrescenta o efeito de uma estrela ao fim da lista de efeitos de um foguete. Os dois espaços continuam intactos. Se algum componente estiver ausente ou mascarado, a função retorna `none`.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.fireworks.{FireworkExplosion, Fireworks}
import calcite.items.{edit_item}

pub fn copy_star(ctx: RegionCtx, star: List<u8>, rocket: List<u8>) -> List<u8>? ! AbiError {
    if star.is_empty() or rocket.is_empty() { return none }
    let source = try edit_item(ctx, star)
    var target = try edit_item(ctx, rocket)
    let effect = try FireworkExplosion.read(ctx, source) else return none
    var show = try Fireworks.read(ctx, target) else return none
    show.explosions.push(effect)
    try show.set(mut target)
    return some(try target.build(ctx))
}
```

Crie uma estrela com `FireworkExplosion` e escolha uma forma com `FireworkShape`. As listas `colors` e `fade_colors` preservam os números inteiros com sinal, as repetições e a ordem. Configure `has_trail` e `has_twinkle` separadamente. Um foguete aceita até 256 efeitos. O valor de `flight_duration` vai de 0 a 255. Um foguete comum herda o valor 1. Um componente `Fireworks` vazio usa 0.

## Salvar os slots de um contêiner {#saving-container-slots}

Passe a lista `Items` de uma única entidade de bloco para `ItemSlots.read_items`. O codec converte os valores numéricos dos slots em inteiros. Se `Slot` estiver ausente, o valor será 0. Só contam os 8 bits menos significativos, então `-1b` indica o slot 255. Para `minecraft:container`, `ItemSlots.read_container` exige um campo numérico `slot` e um `item` aninhado. Informe sempre a capacidade (0–256) para preservar os slots vazios no fim. Os dois leitores rejeitam entradas malformadas, slots duplicados e índices fora do intervalo. A lista inteira deve respeitar os limites de 2 MiB do NBT de itens.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_slots.{ItemSlots}
import calcite.items.{new_item}
import std.nbt.{Tag}

pub fn packed(ctx: RegionCtx, items: Tag) -> List<u8> ! AbiError {
    let slots = try ItemSlots.read_items(ctx, 27, items)
    var box = try new_item("shulker_box")
    try box.set("container", try slots.container(ctx))
    return try box.build(ctx)
}
```

Comece com `ItemSlots.empty(size)` ou uma lista salva. `get(slot)` retorna uma cópia ou `none`. Os dois leitores preservam as quantidades salvas de 1 a 99 mesmo quando o limite atual da pilha para o tipo de item é menor. Use `build(ctx)` para validar a pilha antes de gravá-la. `set(ctx, slot, stack)` valida a pilha antes da troca. Passe `none` para esvaziar o slot. `items(ctx)` e `container(ctx)` validam cada pilha e retornam apenas os slots ocupados em ordem crescente, sem gravar no inventário.

`edit.with_type(ctx, "iron_pickaxe")` cria uma cópia validada com a mesma quantidade, os valores explícitos e as marcações de remoção. Os outros componentes herdam os valores padrão do novo tipo. O original fica intacto mesmo se a quantidade exceder o novo limite.

### Itens nos seus próprios dados {#items-in-your-own-data}

`calcite.item_records` transforma pilhas em bytes para um registro salvo ou um arquivo, e de volta. `save_items(ctx, items)` aceita até 256 slots, com `none` para os vazios. `load_items(ctx, bytes)` devolve a mesma lista, com a ordem, o tamanho e os slots vazios. `save_item` e `load_item` fazem isso com uma única pilha. Eles preservam todos os componentes, inclusive os privados, o que está dentro de contêineres e as quantidades de 1 a 99. Isso inclui uma quantidade acima do limite do item, que `build(ctx)` recusa, então divida a pilha antes de colocá-la em um slot.

```calx
import calcite.{AbiError, DATA_OWNER_PLAYER, LIFETIME_SAVED, Player, RegionCtx}
import calcite.item_records.{load_items, save_items}
import calcite.items.{ItemEdit}

pub fn store_backpack(ctx: RegionCtx, player: Player, items: List<ItemEdit?>) ! AbiError {
    try ctx.data_write(DATA_OWNER_PLAYER, player.raw, LIFETIME_SAVED, "backpack", try save_items(ctx, items))
}

pub fn backpack(ctx: RegionCtx, player: Player) -> List<ItemEdit?> ! AbiError {
    let record = try ctx.data_read(DATA_OWNER_PLAYER, player.raw, LIFETIME_SAVED, "backpack")
    if record.is_empty() { return [] }
    return try load_items(ctx, record)
}
```

Cada chamada funciona para todas as pilhas ou falha, então você nunca recebe só parte de uma lista. Salvar falha com `bad_argument` se uma pilha não for válida ou se o registro passar de 2 MiB ou de 64 contêineres aninhados. `data_write` aceita registros de até 1 MiB. Carregar falha com `bad_layout` se os bytes não forem uma única tag NBT, com `not_found` se um item não estiver registrado, como o de um plugin ausente, e com `bad_argument` em qualquer outro problema do registro. Guarde-o se o carregamento falhar. As duas operações falham com `wrong_phase` antes de o mundo ter os registros dele, como em `on_load`.

Um registro informa a versão do jogo que o salvou, e carregá-lo em outra falha com `unsupported`. Depois de uma atualização, passe `any_version: true` para tentar mesmo assim. Nada é convertido, então uma pilha cujo formato mudou pode falhar ou sair diferente. Um registro com campos adicionados por uma versão posterior do SDK sempre falha com `unsupported`. Confira o resultado antes de substituir o registro.

## Montar pilhas sem o SDK {#building-stacks-without-the-sdk}

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `item_make(item, count, components)` | Monta uma pilha de `count` de `item`, a entrada de registro de um item, com `components`: um compound de patches de componentes de dados, como o `components` de uma pilha os guarda, em que `!` antes de um ID remove esse componente, ou bytes vazios para nenhum. Retorna a pilha como NBT, como `inventory_set` a aceita. A pilha é verificada como o vanilla verifica uma montada a partir do argumento de item de um comando: cada componente com o codec dele, e a quantidade de 1 até o tamanho máximo de pilha do item. | `bad_handle` para uma entrada que não é um item. `bad_argument` para ar, uma quantidade fora de 1 até o tamanho da pilha, um tipo de componente que não existe, um valor que o codec dele não aceita, um componente de plugin que é enviado mas nunca salvo, um `custom_data` que define `"calcite:item"`, uma pilha com mais de 2 MiB de NBT, ou `components` que não é um compound. `bad_layout` se `components` não for NBT. `wrong_phase` antes de o mundo ter os registros dele, como em `on_load`. |
| `item_component(stack, component)` | Um componente de dados de uma pilha como NBT, dada a entrada de registro do tipo de componente: o valor da própria pilha, ou senão o padrão do item dela. Bytes vazios quando nenhum dos dois o tem, ou para uma pilha vazia. | `bad_handle` para uma entrada que não é um tipo de componente. `bad_argument` para uma pilha que não é lida como uma. `bad_layout` se `stack` não for NBT. `wrong_phase` antes de o mundo ter os registros dele. |
| `item_potion(stack)` | Lê o conteúdo de poção de uma pilha, os efeitos básicos antes do uso e a cor exibida. Não aplica efeitos. Um composto NBT com o valor salvo `contents`, a lista `base_effects` e o inteiro de 32 bits `color`. Retorna zero bytes se o componente não existir ou a pilha estiver vazia. | `bad_argument`, `bad_layout`, `wrong_phase` |
| `item_crafting_remainder(item)` | Retorna o item que costuma ficar na grade de fabricação ao gastar uma unidade do ingrediente. Fica um, com os componentes padrão. | `not_found` se não sobrar nenhum item ou se ele estiver indisponível. `bad_handle` se a entrada for inválida, o item tiver sido retirado ou a entrada pertencer a outro registro. `wrong_phase` durante o carregamento ou antes de os registros de itens estarem prontos. |

Um balde de água deixa um balde vazio. Para um item personalizado, atribua a `ItemType.crafting_remainder` um valor como `some(String("minecraft:bowl"))` antes de registrá-lo. A receita pode determinar o que sobra, como na cópia de um livro. O componente `minecraft:use_remainder` se aplica ao usar um item.
| `item_parse(text)` | Um item escrito como em um comando, por exemplo `minecraft:stick[max_stack_size=5]`, como um composto NBT: `item`, uma pilha de um, e `read`, quantas unidades UTF-16 do texto ele ocupa. O que vem depois do item não é lido. Para um texto que não é um item, só `error`, que diz em inglês o que está errado. | `bad_argument` para um texto longo demais. `wrong_phase` antes de o mundo ter os registros dele. |

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

Ao editar uma poção ou flecha com efeito, mantenha os efeitos básicos separados. Incluí-los na lista de efeitos personalizados duplicaria a dose. `effects()` lista os dois grupos em ordem antes do ajuste da duração.

```calx
import calcite.potions.{potion_of}

if let info = try potion_of(ctx, stack) {
    var contents = info.contents.copy()
    contents.custom_color = some(0x3366cc)
    try contents.apply(mut edit)
}
```

## O menu atual {#the-current-menu}

Em uma chamada de região ou servidor com acesso ao inventário, `current_menu` lê os espaços superiores já confirmados em `slots` e a pilha do cursor em `carried`. Os espaços vazios mantêm a posição. Sem contêiner aberto, `inventory` traz o resultado da fabricação em 0 e os ingredientes de 1 a 4. Use `item` para editar uma cópia independente. As alterações pendentes aparecem após a confirmação. O SDK chama `player_menu_view` uma vez por captura.

`menu` contém o ID do menu. O inventário de uma montaria usa `mount` e a grade de fabricação do jogador usa `inventory`. Para o fabricador, `slots` inclui apenas os nove espaços de entrada e omite o resultado.

```calx
import calcite.menu_view.{MenuDetails, current_menu}

let screen = try current_menu(ctx, player)
if let MenuDetails.Choices(rows) = screen.details {
    if let id = rows.choice() { try ctx.log(LOG_LEVEL_INFO, id) }
}
```

`Choices` lista as receitas do cortador de pedras ou os padrões do tear na ordem dos botões. Se nenhuma linha corresponder, `choice` retorna `none`. No comércio, `hint` é a linha solicitada e `active` é a oferta que o pagamento cobre, ou -1. `Furnace` fornece o tempo de queima restante e o tempo de cozimento decorrido. `Brewing` fornece o tempo e o combustível restantes. Confira cada total antes de dividir.

`MenuDetails.Plain` não fornece dados extras. Isso inclui os custos da mesa de encantamentos e da bigorna, a página do atril, as configurações do sinalizador e os espaços desativados do fabricador. Versões futuras podem adicionar mais variantes. `Brewing` fornece `ticks_left`, `total_ticks`, `fuel` e `total_fuel`. Um comerciante pode ter até 4.096 ofertas se a resposta couber em 1 MiB. Os limites mais rígidos do provedor de trocas para custos, usos e experiência não se aplicam aqui.

O cliente pode reutilizar `window` e reiniciar o contador `state`. Use `same_opening` na mesma execução do servidor. Se o menu for substituído, `refresh` falha com `conflict`. Somente a instância proprietária do plugin recebe o ID da visualização e a revisão da edição em `Tracked`. Telas sem rastreamento e de instâncias ao vivo ficam indisponíveis.

Se receber `wrong_phase`, tente de novo em uma chamada de região posterior. Isso pode ocorrer durante o turno de uma criatura, enquanto o servidor aplica um clique ou uma receita ou quando as entidades do menu estão indisponíveis. Chamadas de serviços, provedores e `mob_ai` não podem consultar telas rastreadas, nem mesmo as próprias. Se um contêiner aberto receber uma `LootTable`, a leitura retorna `conflict`.

## Contêineres virtuais {#virtual-containers}

Um plugin pode abrir uma tela de contêiner sem nenhum bloco por trás, para um menu de botões. Os itens nela são só mostrados: um clique nunca move nada no menu nem no inventário do jogador, e fechar a tela restaura o cursor, a menos que o plugin permita mover itens nela. Essas chamadas exigem `virtual` e um jogador na região que faz a chamada.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `inventory_open_virtual(player, menu, title)` | Abre a tela depois que a chamada dá certo e retorna o inventário dela, para preencher com `inventory_set` na mesma chamada. `menu` vai de `minecraft:generic_9x1` a `minecraft:generic_9x6` (9 a 54 slots), ou é `minecraft:anvil` (3) ou `minecraft:hopper` (5). `title` é um componente de texto. | `unsupported` para outro menu. `bad_handle` para algo que não é um menu. `denied` em um handler de `"container_open"`, `"container_closing"` ou `"container_close"`. `bad_layout` ou `bad_argument` para o título. |
| `inventory_track_virtual(inventory, key)` | Na mesma chamada, pede eventos `"virtual_menu"` sobre essa tela e retorna o número de visualização dela. `key` é um número que o plugin escolhe para distinguir os menus dele. | `bad_argument` para uma chave negativa. `conflict` quando ela já é rastreada. `denied` para a tela de outro plugin. |
| `inventory_set_virtual_interactive(inventory, put, take)` | Na mesma chamada, depois que a tela é rastreada, permite que os jogadores ponham itens em alguns slots e os tirem de alguns. `put` e `take` têm um bit para cada slot, o mais baixo para o slot 0. | `conflict` quando ela não é rastreada. `unsupported` para uma bigorna. `bad_argument` para um bit além do último slot. `denied` para a tela de outro plugin ou uma que já está aberta. |
| `inventory_edit_virtual(player, view)` | Uma cópia dos slots da tela aberta para alterar com `inventory_set`. Todos mudam juntos depois que a chamada dá certo. | `stale_handle` quando essa tela não está mais aberta. `denied` para a de outro plugin. `conflict` quando há uma edição ou um fechamento esperando. |
| `inventory_set_virtual_title(inventory, title)` | Muda o título com uma dessas edições, sem fechar a tela. | `unsupported` para uma bigorna ou um funil. `denied` para um inventário que não é uma edição. |
| `inventory_close_virtual(player, view)` | Fecha a tela, se ela ainda for a que está aberta. | Como `inventory_edit_virtual`. |

Se uma escrita em uma edição falhar, a edição inteira é descartada. Para um plugin que declara a API 1.174 ou uma mais recente, `inventory_size` e `inventory_get` passam a retornar `conflict` para ela. Em um menu com páginas, mude os slots e o título na mesma edição.

`"virtual_menu"` diz quando a tela abriu, quando o jogador clicou e quando ela fechou. `/menu` abre uma linha com uma esmeralda no meio, e clicar nela fecha o menu:

```calx
import calcite.{AbiError, REGISTRY_MENU, RegionCtx, VIRTUAL_MENU_PHASE_CLICK}
import calcite.attrs.{Owner, command, on, permission, plugin, session}
import calcite.items.{new_item}
import calcite.kit.{Event, Source, Text, tell}

@plugin(id: "menus", name: "Menus", version: "0.1.0")
pub struct Menus {
    use_menu: UseMenu
    open_menu: OpenMenu
    menu: Menu
    clicked: Clicked
}

const MAIN: i64 = 1

@permission("menus.use")
pub struct UseMenu {}

// The menu the player has open, for the clicks in it.
@session(per: Owner.Player)
pub struct OpenMenu {
    pub number: i64 = 0
}

@command("menu", requires: "menus.use")
pub fn menu(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let row = try ctx.id_resolve(REGISTRY_MENU, String("minecraft:generic_9x1"))
    let screen = try ctx.inventory_open_virtual(player, row, try Text.plain("Menu").component(ctx))
    var button = try new_item("minecraft:emerald")
    try button.named("Say hello")
    try ctx.inventory_set(screen, 4, try button.build(ctx))
    try (OpenMenu { number: try ctx.inventory_track_virtual(screen, MAIN) }).put(ctx, player)
}

@on("virtual_menu")
pub fn clicked(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    if e.get<i64>("key") != some(MAIN) or e.get<u32>("phase") != some(VIRTUAL_MENU_PHASE_CLICK) { return }
    if e.get<i32>("slot") == some(4) {
        try tell(ctx, player, Text.plain("Hello!"))
        try ctx.inventory_close_virtual(player, (try OpenMenu.of(ctx, player)).number)
    }
}
```

O plugin solicita `commands`, `events`, `persistence`, `virtual` e `world_write`. [Eventos](events.md#blocks-items-and-inventories) explica melhor as fases, e como `"inventory_click"` pode barrar um clique antes. Um segundo clique enviado antes de o cliente ver o resultado do primeiro não é repassado: em vez disso, o servidor reenvia a tela. Em menus reservados que só permitem retiradas, uma sequência de cliques com Shift recebidos no mesmo tick pode atingir slots distintos ainda intactos. Com `reserved_loot_deposits = true`, essa exceção também vale para retiradas em menus reservados que aceitam depósitos. Ela nunca se aplica aos depósitos. Cada clique precisa de aprovação própria.

Para que os jogadores possam guardar itens em uma tela assim, chame `inventory_set_virtual_interactive` depois de `inventory_track_virtual`. Para as duas primeiras linhas de um baú, `put` e `take` são ambos `(1u64 << 18) - 1`, e os outros slots continuam sendo botões. Os itens se movem como em um baú, e `"virtual_menu"` vem depois de cada clique com os slots como ele os deixou. Os itens nesses slots são do plugin, então salve-os a cada clique. Ao fechar a tela, os jogadores só recebem de volta o que está no cursor, e `closed` traz os slots mais uma vez.

## Gastar itens e dar recompensas {#spending-items-and-giving-rewards}

Com `world_write`, o comando de região do remetente pode alterar espaços do inventário e dar recompensas na mesma operação. Para dar só uma recompensa, chame `reward` sem `replace`. Em `player_use_item`, apenas o primeiro manipulador que definir `handled` como true pode preparar uma transação. Ela precisa alterar o espaço usado. Só com `handled`, o jogador mantém o item.

Este exemplo requer `events` e `world_write`. Agache-se e use um fragmento de ametista para trocá-lo por uma maçã. A falta de espaço é uma recusa normal. Se o manipulador retornar `denied`, isso contará como falha do plugin. Cancele o uso e avise o jogador. O cancelamento também impede o início da recarga.

```calx
import calcite.{AbiError, RegionCtx, STATUS_DENIED}
import calcite.attrs.{on, plugin}
import calcite.item_abilities.{Ability, ability_input}
import calcite.item_transactions.{ItemTransaction}
import calcite.items.{edit_item, new_item}
import calcite.kit.{Event, Text, tell}

@plugin(id: "barter", api: "1.58")
pub struct Barter {
    trade: Trade
}

@on("player_use_item")
pub fn trade(ctx: RegionCtx, e: Event) ! AbiError {
    let rule = Ability { item: "minecraft:amethyst_shard", sneaking: some(true), cooldown_ticks: 20 }
    var click = (try ability_input(ctx, e)) else return
    if not click.matches(rule) { return }
    var stack = try edit_item(ctx, click.stack.copy())
    let left = stack.amount() - 1
    var after = List<u8>()
    if left > 0 {
        stack.set_amount(left)
        after = try stack.build(ctx)
    }
    let apple = try new_item("minecraft:apple")
    var plan = ItemTransaction.new()
    try plan.replace(click.slot, click.stack.copy(), after)
    try plan.reward(try apple.build(ctx))
    let ok(request) = plan.build() else {
        try tell(ctx, click.player, Text.plain("This stack is too large to trade."))
        return
    }
    let ok(last) = ctx.player_item_sequence(click.player) else {
        try tell(ctx, click.player, Text.plain("Your trade record is unavailable."))
        return
    }
    if last == 0x7fffffffffffffff { return }
    if not (try click.claim(ctx, rule)) { return }
    if let err(problem) = ctx.player_item_transaction(click.player, last + 1, request) {
        try Event.cancel(ctx, true)
        if problem.code == STATUS_DENIED {
            try tell(ctx, click.player, Text.plain("Make room in your inventory for an apple."))
        } else {
            try tell(ctx, click.player, Text.plain("Trade unavailable."))
        }
    }
}
```

`replace` compara a pilha inteira, incluindo a quantidade e os componentes privados. Uma sequência de bytes vazia indica um espaço vazio. Use cada espaço uma única vez. Tanto `before` quanto `after` contam para o limite de 262144 bytes por pedido. Uma só pilha grande pode excedê-lo. As recompensas vão para os espaços 0 a 35 depois das substituições, mesmo no modo criativo.

O sucesso da chamada apenas prepara o plano. Se o comando falhar, o uso for cancelado ou houver qualquer outra escrita no inventário desse jogador, o plano ainda poderá ser descartado sem aviso. Um teleporte por si só não o descarta. Quando o uso é concluído, a recarga vale para o item original.

Comece com `player_item_sequence(player)` mais um. Mantenha apenas um pedido pendente por plugin e jogador. Confira o número em outra chamada e use o mesmo número se repetir o pedido. O servidor salva o recibo com o inventário. Uma falha antes de salvar ou a restauração de um backup pode reverter os dois. O Vanilla descarta os recibos ao salvar. Os dados do plugin, os comandos e os pagamentos externos são independentes.

### Equipamento do jogador {#player-equipment}

`PlayerEquipment.read` lê o espaço selecionado na barra rápida, a mão secundária e os quatro espaços de armadura. Altere um espaço ou chame `replace_armor` com `ArmorContents`. As peças omitidas são removidas. `clear_armor` preserva as mãos. `clear_hands_and_armor` descarta as seis pilhas. O restante do inventário fica intacto. Confira o que pode ocupar cada espaço antes da troca.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.equipment.{PlayerEquipment, Slot}
import calcite.items.{new_item}

pub fn fit_armor(ctx: RegionCtx, player: Player, sequence: i64) -> bool ! AbiError {
    var gear = try PlayerEquipment.read(ctx, player)
    let armor = try gear.armor(ctx)
    if armor.feet != none or armor.head != none { return false }
    try gear.set(Slot.Feet, some(try new_item("minecraft:iron_boots")))
    try gear.set(Slot.Head, some(try new_item("minecraft:iron_helmet")))
    return try gear.stage(ctx, sequence)
}
```

Chame `stage` na mesma função com `world_write` e uma sequência positiva. Use este exemplo em um comando do jogador. Ao adaptá-lo para uma ação de uso tratada pelo plugin, defina `handled` como true e altere também a mão usada na mesma transação antes de chamar `stage`. O exemplo preenche dois espaços vazios de uma vez. Sem alterações, o retorno é `false`. Se o pedido for aceito, confira `player_item_sequence` em uma chamada posterior para confirmar a transação.

### Planejar uma transferência parcial {#planning-a-partial-transfer}

Passe a `StoragePlan.of` os dados exatos de `inventory_get` de um único jogador. Escolha espaços distintos de 0 a 35 na ordem de uso. Deixe os reservados de fora. Este exemplo tenta guardar 80 maçãs em apenas três espaços.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_transactions.{ItemTransaction}
import calcite.items.{new_item}
import calcite.storage_plan.{StoragePlan}

pub fn pack_apples(ctx: RegionCtx, player: Player) -> (u32, ItemTransaction?) ! AbiError {
    let bag = try ctx.player_inventory(player)
    var slots = List<(u32, List<u8>)>()
    for slot in [9u32, 10, 11] {
        slots.push((slot, try ctx.inventory_get(bag, slot)))
    }
    var plan = try StoragePlan.of(slots)
    let packed = try plan.insert(ctx, try new_item("apple"), 80)
    return (packed, try plan.transaction())
}
```

`insert` completa as pilhas correspondentes antes de usar espaços vazios. Vale o menor valor entre `max_stack_size` do item e o limite opcional por espaço (de 1 a 99, padrão 99). `remove` retira os itens correspondentes na ordem indicada. Ambos usam a quantidade pedida, ignoram a quantidade da amostra e devolvem quanto moveram. Os dados privados, as quantidades dos itens internos e os encantamentos inativos precisam coincidir. `stack(slot)` lê o resultado planejado.

O plano não altera o inventário. Se nada mudou, `transaction()` devolve `none`. Caso contrário, monte a solicitação e envie-a com `player_item_transaction` para o mesmo jogador. Só os espaços alterados são comparados com o estado inicial. Cada cópia do inventário selecionado admite até 262144 bytes. A solicitação completa continua sujeita ao limite acima.

### Conferir uma troca {#checking-a-trade}

Consulte o plano atual com `stock`. Para três pilhas correspondentes de 5, 2 e 5 esmeraldas, `slots` lista os números dos espaços e as quantidades na ordem escolhida. Com uma amostra de cinco, `exact` traz os números do primeiro e do terceiro espaço. `units` vale 12.

A troca custa sete esmeraldas e uma maçã. `quote` simula até 36 cobranças em ordem antes de tentar acomodar até 36 recompensas. Cada par indica a quantidade. Zero pula a entrada.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{ItemEdit, new_item}
import calcite.storage_plan.{Stock, StoragePlan, StorageQuote}

pub fn lunch(ctx: RegionCtx, plan: StoragePlan) -> (Stock, StorageQuote) ! AbiError {
    let gems = try new_item("emerald", 5)
    let stock = try plan.stock(ctx, gems)
    let costs: List<(ItemEdit, u32)> = [(gems, 7u32), (try new_item("apple"), 1u32)]
    let rewards: List<(ItemEdit, u32)> = [(try new_item("bread"), 4u32), (try new_item("carrot"), 2u32)]
    return (stock, try plan.quote(ctx, costs, rewards))
}
```

`StorageQuote.Missing` informa quanto falta para cada cobrança, na ordem, e pula as recompensas. `StorageQuote.Overflow` informa quanto sobrou de cada recompensa, na ordem. Ambos mantêm os zeros. `StorageQuote.Fits` inclui as alterações anteriores e contém `none` se não houver mudança líquida.

A consulta mantém o plano intacto e não reserva nada. Chame `build` para verificar o tamanho da solicitação. Envie para o mesmo jogador e confira `player_item_sequence` depois. A troca ainda pode falhar se um slot tiver mudado ou se uma recompensa estiver vinculada a outra pessoa.

### Editar um inventário inteiro {#editing-a-whole-inventory}

`InventoryEdit`, em `calcite.storage_plan`, planeja mudanças em todos os espaços de um inventário, e `apply` as grava na mesma chamada. Use `of_player` para os 41 espaços de um jogador e `read` para qualquer outro handle em que a chamada possa gravar, como o de `"container_open"` ou o de um contêiner virtual. Ele exige `world_write`, mas nenhum comando nem uso de item. Declare a API 1.56 ou uma mais recente: uma versão anterior oculta do plugin os encantamentos inativos, e eles podem se perder na edição. Para editar um menu monitorado, declare a API 1.174 ou uma mais recente.

```calx
import calcite.{AbiError, Inventory, Player, RegionCtx}
import calcite.items.{new_item}
import calcite.storage_plan.{InventoryEdit}

/// Takes the whole price or nothing.
pub fn charge(ctx: RegionCtx, player: Player, price: u32) -> bool ! AbiError {
    var bag = try InventoryEdit.of_player(ctx, player)
    if (try bag.take(ctx, try new_item("emerald"), price)) != price { return false }
    _ = try bag.apply(ctx)
    return true
}

/// Puts bread in a container. Returns how much went in.
pub fn restock(ctx: RegionCtx, chest: Inventory) -> u32 ! AbiError {
    var edit = try InventoryEdit.read(ctx, chest)
    let put = try edit.add(ctx, try new_item("bread"), 200)
    _ = try edit.apply(ctx)
    return put
}
```

| Método | O que faz |
| --- | --- |
| `add(ctx, item, n)` | Coloca os itens primeiro nas pilhas correspondentes e depois em espaços vazios. Devolve quantos foram colocados. |
| `take(ctx, item, n)`, `take_anywhere(ctx, item, n)` | Retira os itens correspondentes na ordem dos espaços. Devolve quantos foram retirados. Só `take_anywhere` também olha a armadura e a mão secundária. |
| `clear_type(id)`, `clear_exact(ctx, item)` | Esvazia os espaços com este item, quaisquer que sejam os dados, ou só aqueles cuja pilha inteira é igual, incluindo a quantidade. |
| `clear()`, `clear_storage()` | Esvazia todos os espaços ou todos os de armazenamento. |
| `set(slot, stack)`, `set_contents(stacks)`, `set_storage_contents(stacks)` | Substitui um espaço, todos ou só os de armazenamento. Uma lista mais curta esvazia o resto. Uma mais longa falha com `bad_argument`. |
| `stack(slot)`, `contents()`, `storage_contents()`, `stock(ctx, item)` | Lê o inventário com as mudanças planejadas. |

O armazenamento são os espaços 0 a 35 de um jogador e todos os espaços de qualquer outro inventário. `add`, `take`, `clear_type`, `clear_exact` e `stock` se limitam a ele. Os itens correspondem e se empilham como em `StoragePlan`. Uma pilha maior do que o item permite fica como está até que algo seja retirado dela. `of_player` reserva os cinco últimos espaços para equipamento. Só um plano de `of_player` pode usar `transaction()`. Por padrão, `read` trata todos os espaços como armazenamento, inclusive os 41 de um funil aberto. Passe `storage` para dizer quantos dos primeiros espaços são de armazenamento e `maximum` para limitar as pilhas que `add` forma.

`apply` grava todos os espaços alterados ou nenhum. Falha com `conflict` se esta chamada mudou algum deles desde a leitura, com `denied` para um inventário somente leitura e com `bad_argument` para um item vinculado que não pode ir para lá. Uma edição de uma chamada anterior falha com `stale_handle`. Se o servidor recusar uma gravação no inventário de um jogador depois de aceitar outra, `apply` entra em pânico. Isso interrompe o handler, descarta tudo o que ele mudou e conta como uma [falha](capabilities-and-budgets.md#faults) do plugin, então planeje um item vinculado só para o dono dele. Se precisar de um recibo, passe `transaction()` para `player_item_transaction`.

Se uma gravação em um menu monitorado falhar, o servidor descarta a edição. Nesse caso, `inventory_size` e `inventory_get` retornam `conflict` para esse handle se o plugin declarar a API 1.174 ou uma mais recente. Um plugin mais antigo continua lendo as pilhas descartadas. Inicie outra edição em uma chamada posterior.

Não mova itens entre um jogador e um contêiner em `"container_open"`. Se o contêiner não abrir, as mudanças dele são descartadas e as do jogador não. O mesmo vale para um contêiner virtual cuja tela feche antes. Para um contêiner que ninguém está abrindo, use [`Edit.set_slot`](worlds-and-blocks.md#put-items-back-into-a-container). Ele verifica e altera cada espaço separadamente, então pode ser que só parte da mudança seja aplicada.

## Arremessar itens por comando {#dropping-items-from-a-command}

Com `world_write`, um comando comum de jogador pode colocar na fila um único arremesso para quem o executa. `drop_selected` usa `player_drop_slot` no slot selecionado da hotbar (de 0 a 8).

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_drops.{WHOLE_STACK, drop_selected}

pub fn drop_hand(ctx: RegionCtx, player: Player, request: i64) ! AbiError {
    try drop_selected(ctx, player, request, WHOLE_STACK)
}
```

Para outros slots, use `drop_slot` ou `drop_equipment`. Os slots de 9 a 35 correspondem ao restante do inventário, os de 36 a 39 aos pés, pernas, peito e cabeça, e o 40 à mão secundária. `drop_stack` usa `player_drop_stack` para arremessar uma pilha fornecida pelo plugin sem retirar nada do inventário. Não é possível arremessar itens vinculados nem caixas que os contenham.

O sucesso da chamada apenas coloca o arremesso na fila. Se o comando falhar, retornar uma resposta de falha ou for desconhecido, o pedido será descartado. Tanto `item_drop` quanto `entity_spawn` precisam permitir o arremesso. Se algum deles o recusar ou o slot de origem mudar, o arremesso não retira nenhum item. O mesmo vale se, desde a chamada, quem executa o comando se moveu, mudou de mundo, de modo de jogo ou de slot selecionado, ou abriu ou fechou um menu, mesmo que pelo próprio comando. Quando o arremesso é recusado, essa pessoa vê que o comando falhou e nenhuma das respostas dele, mas as outras mudanças do comando permanecem. Editar a quantidade a arremessar só altera quantos itens aparecem no mundo.

Assine `player_drop_result` na região com `events` e `world_write`. Use `DropResult.read(e)` para consultar `.reason`, `.slot`, `.removed`, `.emitted` e `.entity`. O motivo é `Dropped`, `Denied`, `Changed` ou `Other("vanished")` se um manipulador de `item_drop` definiu `spawns` como false: a pilha saiu do inventário e nenhum item apareceu. Use um número positivo em `request` para identificar o resultado. Se o plugin for recarregado ou a sessão do jogador terminar, o resultado pode não chegar. O servidor também pode omitir o aviso se o orçamento de eventos se esgotar. Tentar de novo com o mesmo número pode causar dois arremessos.

## Menus sobre qualquer coisa {#menus-over-anything}

Uma chamada no [escopo do servidor](calling-the-host.md) pode abrir um menu sobre qualquer coisa com slots: o inventário ou o baú do Ender de um jogador, um baú no mundo, ou slots que o plugin inventar. É um menu comum, então cliques movem itens, jogadores que abrem o mesmo o compartilham, e um tratador de `"container_open"` pode impedi-lo. `/bin` abre um baú em que todos colocam coisas:

```calx
import calcite.{ServerCtx}
import calcite.attrs.{command, permission, plugin}
import calcite.kit.{Source, Text, to_bytes}
import std.nbt.{Tag}

@plugin(id: "bin", name: "Bin", version: "0.1.0")
pub struct Bin {
    use_bin: UseBin
    bin: OpenBin
}

@permission("bin.use")
pub struct UseBin {}

// A number of the plugin's own choice. Whoever opens the same one sees the same items.
const SHARED: i64 = 1

@command("bin", requires: "bin.use")
pub fn open_bin(ctx: ServerCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    var over: LinkedMap<String, Tag> = LinkedMap()
    over.insert("container", Tag.Long(SHARED))
    _ = try ctx.menu_open(player, "minecraft:generic_9x3", try Text.plain("Bin").component(ctx), to_bytes(Tag.Compound(over)), [])
}
```

Ele solicita `commands`, `world_write` e `whole_world`. O que está nele some quando o último jogador o fecha. `"container_close"` traz os slots, para um plugin que os guarde.

| Chamada | O que faz |
| --- | --- |
| `menu_open`, `menu_close` | Abre um menu quando a chamada termina, e fecha o que o jogador tiver. Uma bigorna, uma bancada de trabalho e outros menus que funcionam sozinhos não precisam estar sobre nada, e o de um comerciante recebe `offers`. |
| `menu_leave` | Fecha um menu sem avisar o cliente, que o mostra até o próximo abrir. O ponteiro do mouse fica onde está. |
| `menu_info` | O menu que um jogador tem aberto. |
| `menu_set_title`, `menu_refresh` | Muda o título, e envia de novo ao jogador tudo o que há nele. |
| `menu_property`, `menu_set_property` | Um número que ele mostra, como o custo de uma bigorna. |
| `menu_set_offers` | O que vende o menu de um comerciante que o plugin abriu. |
| `inventory_find`, `inventory_read` | O inventário de qualquer coisa que tenha um, e todos os slots dele em uma chamada. Um contêiner que a mesma chamada colocou pode ser preenchido. |
| `container_revision` | Se um contêiner do plugin mudou desde a última vez que ele olhou. |
| `player_select_slot` | Faz um jogador segurar outro slot da barra rápida. |
| `player_cooldown`, `player_set_cooldown` | Quanto falta para um jogador poder usar um item de novo. |
| `item_upgrade` | Um item salvo por uma versão mais antiga do jogo, como esta o salva. |
| `item_to_packet`, `item_from_packet` | Um item como um pacote para um cliente o tem, para plugins que escrevem ou leem pacotes por conta própria. |
| `tag_entries` | O que há em uma tag, como todos os troncos. |

Estes eventos vêm antes de algo acontecer em um menu ou com um item, e um tratador pode impedir ou mudar o que acontece:

| Evento | Quando |
| --- | --- |
| `"menu_drag"`, `"creative_slot"`, `"trade_select"` | Um jogador arrasta sobre slots, põe um item em um slot no modo criativo, ou escolhe a oferta de um comerciante. |
| `"menu_result"` | Uma grade, uma bigorna, um rebolo ou uma mesa de ferraria fez algo. |
| `"container_closing"` | Um menu está prestes a fechar com tudo ainda dentro. Um manipulador que tira algo fica com isso. |
| `"inventory_close"`, `"swap_hands"` | Um jogador fecha o próprio inventário, ou troca o que tem nas mãos. |
| `"item_damage"`, `"item_break"`, `"item_mend"` | Um item se desgasta, quebra ou é consertado com experiência. |
| `"item_move"`, `"hopper_pickup"` | Um funil, um liberador ou um fabricador move um item, ou um funil pega um do chão. |
| `"furnace_burn"`, `"furnace_start"`, `"furnace_smelt"`, `"furnace_extract"` | Uma fornalha acende o combustível, começa um item ou termina com ele, ou um jogador pega o que ela fez. |
| `"brew_fuel"` | Um suporte de poções recebe pó de blaze. |
| `"enchant_offers"`, `"enchant_item"` | Uma mesa de encantamentos mostra as ofertas, ou um jogador escolhe uma. |

## Receitas com o servidor em funcionamento {#recipes-while-the-server-runs}

Os [registros](registries.md) adicionam receitas quando um plugin carrega. Uma chamada no escopo do servidor também pode mudá-las depois, e o livro de receitas de cada jogador acompanha. Elas duram até o servidor parar ou os pacotes de dados recarregarem.

| Chamada | O que faz |
| --- | --- |
| `recipe_add`, `recipe_remove` | Adiciona uma receita, escrita como em um pacote de dados, ou tira qualquer uma. |
| `recipe_reset` | Volta às dos pacotes de dados. |
| `brew_mix_add`, `brew_mix_remove`, `brew_mix_reset` | Adiciona uma mistura para suportes de poções, remove uma ou remove todas. Uma mistura pode perguntar ao plugin sobre cada pilha, com o evento `brew_mix`. |
| `recipe_names`, `recipe_read` | O ID de todas as receitas, e uma delas. |
| `recipe_match` | O que uma grade de itens faz. |
| `recipe_book_read`, `recipe_book_change` | As receitas que um jogador conhece. |

## Entregar um kit inteiro {#giving-a-whole-kit}

`player_grant_items(player, sequence, items)` entrega várias pilhas a um jogador, ou nenhuma se não couberem todas. Só funciona em um comando que o jogador executa na própria região (`denied` em qualquer outro lugar) e exige `world_write`.

- `items` é uma lista NBT de 1 a 36 pilhas, com no máximo 262.144 bytes. Elas vão para a hotbar e os 27 slots acima dela, e nada cai no chão. Quando não cabem, a chamada falha com `denied`, no criativo também.
- `sequence` é um a mais que o número que `player_grant_sequence(player)` dá, que começa em 0. Outro número falha com `conflict`, então um comando repetido não consegue entregar um kit duas vezes. O mesmo acontece com uma entrega em uma chamada que já alterou o inventário.
- Os itens chegam depois que o comando dá certo, e só se o inventário, o lugar e o slot selecionado do jogador estiverem como estavam. Então confira em um comando posterior se o número subiu antes de registrar que o kit foi recebido.
- Os números são do próprio plugin para cada jogador, e recomeçam quando o jogador reconecta ou o servidor reinicia.

Referência (em inglês): [inventory](../../../../../docs/plugins/api/inventory.md).
