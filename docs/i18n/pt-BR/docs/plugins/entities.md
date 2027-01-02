---
title: Entidades
description: Como ler a posição, o movimento e o estado das entidades, e criá-las, movê-las, causar dano a elas e alterá-las.
---

# Entidades

Um plugin identifica uma entidade por um handle `Entity` e a lê como um `EntitySnapshot`. As chamadas de entidade rodam em uma região e funcionam com as entidades dessa região. Uma [instância live](live-instance.md#entities) tem chamadas próprias, para qualquer entidade do servidor.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "nosprint", name: "No sprinting", version: "0.1.0")
pub struct NoSprint {
    walk: Walk
}

// Players can't sprint into a new block: the move is rejected.
@on("player_move_block")
pub fn walk(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let me = try ctx.entity_snapshot(try ctx.player_entity(player))
    if me.flags & 4 != 0 {
        try Event.cancel(ctx, true)
    }
}
```

Eventos regionais, tarefas que acompanham um jogador e comandos regionais podem consultar entidades locais e enfileirar alterações com `world_write`. A leitura não mostra alterações pendentes. As alterações são aplicadas em ordem no fim da etapa e descartadas se a chamada falhar. A [IA de mobs](providers.md#mob-ai) e o [combate](providers.md#combat) mantêm suas regras.

## Snapshots {#snapshots}

`entity_snapshot(entity)` retorna um `EntitySnapshot`:

| Campo | Contém |
| --- | --- |
| `entity` | O handle da entidade. |
| `kind` | A entrada do tipo de entidade no registro, para `id_name`. |
| `uuid_most`, `uuid_least` | O UUID. |
| `x`, `y`, `z` | A posição. |
| `vx`, `vy`, `vz` | O movimento, em blocos por tick. |
| `yaw`, `pitch` | Para onde a entidade está virada. |
| `health` | A vida, ou 0 para uma entidade que não é viva. |
| `flags` | 1 no chão, 2 agachada, 4 correndo, 8 pegando fogo, 16 invisível, 32 brilhando, 64 viva, 128 um jogador. |

A chamada falha com `stale_handle` para uma entidade que não encontra e com `out_of_region` para uma em outra região.

## Acesso a chunks e consultas de entidades {#chunk-access-and-entity-queries}

A partir da API 1.154, `ctx.region_owns_chunks(world, min_x, min_z, max_x, max_z)` verifica todos os chunks entre os dois cantos, inclusive os das extremidades. Limites invertidos, mais de 1024 chunks ou um chunk fora da faixa `i32` das coordenadas de bloco resultam em `bad_argument`. Um identificador de mundo desatualizado resulta em `stale_handle`.

Uma região só retorna verdadeiro se todos os chunks pertencerem a ela. Os emprestados a esta chamada também contam. Para uma área válida, o escopo de servidor com `whole_world` retorna verdadeiro. Os escopos global e ao vivo retornam falso. O resultado não identifica o proprietário nem garante que os chunks estejam carregados, que haja permissão de escrita ou que o acesso continue na próxima chamada.

Em `calcite.regions`, `owns_chunk`, `owns_block` e `owns_location` verificam um quadrado com raio de 0 a 15 chunks. O padrão é 0. `owns_entity` retorna falso em caso de `out_of_region` e propaga os outros erros.

`ctx.entities_in_box_filtered(world, box, filter)` recebe uma `BlockBox` e um `Filter` que o plugin registrou no carregamento atual. Mantém o teste de posição, o snapshot e a ordem de `entities_in_box` sem ampliar o acesso.

As funções `entities` e `nearest` do SDK aceitam um filtro opcional. Elas verificam as posições exatas em uma `Aabb`, incluindo os limites inferiores e excluindo os superiores. `nearest` recebe um ponto `Vec3` e escolhe a primeira entidade em caso de empate na distância. Use um comprimento positivo em cada eixo e um ponto com coordenadas finitas.

`count_in_block` retorna `none` fora da região e `some(0)` para um bloco acessível sem entidades correspondentes.

```calx
import calcite.{AbiError, BlockPos, Filter, RegionCtx, World}
import calcite.geometry.{block_bounds}
import calcite.regions.{entities, owns_block}

pub fn count_in_block(ctx: RegionCtx, world: World, at: BlockPos, wanted: Filter) -> usize? ! AbiError {
    if not (try owns_block(ctx, world, at)) { return none }
    let matches = try entities(ctx, world, block_bounds(at), filter: some(wanted))
    return some(matches.len())
}
```

## Armas de ataque {#attack-weapons}

Use `AttackWeapon.read(ctx, entity)` em uma região ou com `whole_world`. Para um jogador, passe o resultado de `ctx.player_entity(player)`. Em uma instância ao vivo, use `AttackWeapon.live(ctx, entity)` (`live_entity_weapon`). A leitura mostra a pilha atual. Alterações na fila entram em vigor após a confirmação.

O campo `source` é do tipo `WeaponSource`. Para jogadores, a prioridade é a mão da estocada, seguida pelo ataque giratório ativo e depois pela mão principal. O giro pode ocorrer sem arma mesmo com a mão ocupada. Criaturas e suportes de armaduras usam a mão principal. O campo opcional `item` é uma cópia independente do tipo `ItemEdit`. Editá-la mantém a entidade intacta.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.items.{ItemEdit}
import calcite.weapons.{AttackWeapon, SavedLauncher}

pub fn saved_crossbow(ctx: RegionCtx, arrow: Entity) -> ItemEdit? ! AbiError {
    let hit = try AttackWeapon.read(ctx, arrow)
    if let SavedLauncher.Crossbow = hit.saved_launcher() { return hit.item.copy() }
    return none
}
```

Flechas comuns e espectrais guardam a arma separadamente do item que pode ser coletado. `saved_launcher()` identifica o arco ou a besta pelo ID salvo e preserva os demais IDs como `SavedLauncher.Other(id)`. Um comando pode definir essa pilha e os impactos podem desgastar a arma até quebrá-la. Só o ID não revela como a flecha foi disparada. Tridentes, bolas de neve e bolas de gelo usam a própria pilha. O SDK preserva uma origem desconhecida como `WeaponSource.Other(name)`. Foguetes de artifício não têm espaço para arma.

## Item em uso {#active-item-use}

`ActiveUse.read(ctx, entity)` lê o item que um jogador, uma criatura viva ou um suporte de armaduras usava na última atualização. `ActiveUse.player(ctx, player)` busca a entidade com `player_entity`. Ambos usam `entity_active_item` em `RegionCtx` ou `ServerCtx`. O callback precisa ter acesso à entidade local. Não é preciso conceder outra permissão. Em `LiveCtx`, `ActiveUse.live(ctx, entity)` usa `live_entity_active_item` com a permissão `live`.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.active_items.{ActiveUse}

pub fn using_player_item(ctx: RegionCtx, player: Player) -> String? ! AbiError {
    let active = try ActiveUse.player(ctx, player) else return none
    return some("{active.item.item_id()} {active.elapsed()}/{active.duration}")
}
```

A leitura não muda nada e ignora alterações de slot pendentes. Se não houver item em uso ou pilha utilizável, o composto NBT sem nome vem vazio e o resultado é `none`. Nos demais casos, `hand` é um Int (`HAND_MAIN` = 0 ou `HAND_OFF` = 1) e `item` é um Compound lido como uma cópia do tipo `ItemEdit`. Consulte a pilha com `item_id()` e `amount()`.

`duration`, `remaining` e o campo opcional `block_delay` são valores Int com sinal em ticks. Só `remaining` pode ser negativo. `elapsed()` subtrai `remaining` de `duration` em `i64`. Só jogadores podem ter um tempo de espera para bloquear. O cálculo considera valores padrão, substituições e remoções. `blocking()` retorna true quando esse tempo existe e já passou. A leitura não prevê acertos nem danos. Nos jogadores, `duration` é a duração com que o uso começou. Nos mobs, ela é calculada a partir da pilha que eles usam agora.

A leitura falha se o identificador estiver desatualizado, a entidade não for viva, faltar o vínculo com a entidade, a região estiver errada ou a resposta passar de 1 MiB. Em `entity_land` e `mob_item_damage`, o mob do próprio evento não pode ser lido e o resultado é `wrong_phase`.

## Controles da entidade {#actor-controls}

Em `LiveCtx`, `ActorControls.read(ctx, entity)` de `calcite.actor_controls` chama `live_actor_controls` com a permissão `live`. A leitura sempre retorna `horizontal_collision` e `vertical_collision`. Se faltarem dados do terreno ou dos blocos, `climbing` será `none`. A leitura nunca solicita chunks.

Para jogadores, `source` é `ControlSource.Player` com as últimas teclas recebidas em `PlayerKeys`. Os bits de `input_flags` correspondem a `forward()` (1), `backward()` (2), `left()` (4), `right()` (8), `jump()` (16), `sneak()` (32) e `sprint()` (64). A esquerda é positiva em `sideways_axis()` e o avanço em `forward_axis()`. Teclas opostas se anulam. A leitura não deduz o ângulo de rotação do jogador nem se ele tenta subir.

Para criaturas e suportes de armaduras, `ControlSource.Mob` contém um `MobControls` com `body_yaw`, `sideways`, `upward`, `forward` e `jumping`. A leitura não mede o deslocamento nem prevê o movimento. Ela falha se o identificador estiver desatualizado, se a entidade for remota ou não for viva ou se a resposta passar de 1024 bytes.

## Itens soltos {#dropped-items}

Use `calcite.dropped_items` com um `minecraft:item` em uma região ou com `whole_world`. Os dois UUIDs opcionais têm funções diferentes. `owner` restringe a coleta a um jogador. `thrower` registra quem lançou o item. `ready_for` verifica apenas o dono e o tempo de espera. O vínculo da pilha, a proteção, os eventos e o espaço no inventário também influenciam a coleta. Funis ignoram o dono e o tempo de espera, e as criaturas ignoram o dono.

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.dropped_items.{DropEdit, DropState}

pub fn reserve(ctx: RegionCtx, item: Entity, player: Uuid) ! AbiError {
    let state = try DropState.read(ctx, item)
    if state.owner != none or state.pickup_delay != 0 { return }
    let edit = DropEdit { owner: some(player), pickup_delay: some(20) }
    try edit.apply(ctx, item)
}
```

`DropEdit.apply` coloca uma única alteração na fila com `world_write`. Os campos omitidos mantêm seus valores. `clear_owner` e `clear_thrower` removem um UUID. Um item gerado na mesma chamada ainda não pode ser alterado, então coloque os campos no NBT ao gerá-lo. A leitura obtém todo o NBT da entidade e uma alteração recarrega a pilha. Evite essas operações a cada tick.

`health` define a vida restante do item no chão entre 1 e 32767. A durabilidade da pilha permanece a mesma.

`age` aceita valores de -32768 a 32767. Aos 6000 ticks o item desaparece. `FROZEN_AGE` interrompe o envelhecimento. `pickup_delay` aceita de 0 a 32767 ticks. Algumas criaturas também verificam esse tempo de espera. `NEVER_PICKUP` interrompe a contagem regressiva. Os dois valores especiais impedem a união de pilhas. Defina o campo correspondente como 0 para reiniciar o tempo de vida ou encerrar a espera. Uma instância ao vivo pode alterar os tempos imediatamente com `live_set_age` e `live_set_pickup_delay`.

Use `DropEdit.spawn` para indicar uma posição exata com `Vec3` ou `DropEdit.scatter` para escolher um ponto aleatório no bloco indicado por `BlockPos`. A segunda opção usa `random_float` para obter três valores do gerador do plugin, escolhe um ponto na metade central de cada eixo e reduz a coordenada Y em 0.125 bloco, metade da altura do item.

```calx
import calcite.{AbiError, BlockPos, Entity, RegionCtx, Uuid, World}
import calcite.dropped_items.{DropEdit}
import calcite.items.{new_item}

pub fn drop_reward(ctx: RegionCtx, world: World, pos: BlockPos, player: Uuid) -> Entity ! AbiError {
    let item = try new_item("minecraft:emerald")
    let edit = DropEdit { owner: some(player) }
    return try edit.scatter(ctx, world, pos, item)
}
```

Defina `owner` e `thrower` se precisar. `clear_owner` e `clear_thrower` são inválidos na criação. O tempo de espera padrão para a coleta é de 10 ticks.

As duas chamadas exigem `world_write`. Antes de reservar um ID, `world_drop_item` verifica se é possível salvar a pilha fornecida e se tanto ela quanto o conteúdo estão livres de vínculos. As regras de proteção e cancelamento de `entity_spawn` continuam valendo, por isso o handle retornado é provisório. Nenhum jogador perde itens e nenhum recibo é emitido. As chamadas não disparam `item_drop` nem `player_drop_result`.

## Nuvens de efeito de área {#area-effect-clouds}

Use `CloudState.read` em uma `minecraft:area_effect_cloud` existente na região ou com `whole_world`. A chamada lê todo o NBT da entidade. Aqui o UUID do dono é somente leitura. A duração dos efeitos salvos ainda não inclui o fator de escala. `custom_color` indica apenas uma cor definida explicitamente.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.items.{ItemEffect}
import calcite.potions.{CloudEdit, CloudState}

pub fn slow_cloud(ctx: RegionCtx, cloud: Entity) ! AbiError {
    let state = try CloudState.read(ctx, cloud)
    var mix = state.contents.copy()
    let dose = ItemEffect { id: "slowness", ticks: 80 }
    if not (try mix.put_custom(dose)) { return }
    let edit = CloudEdit { radius: some(2.0f32), custom_effects: some(mix.custom_effects.copy()) }
    try edit.apply(ctx, cloud)
}
```

`duration` conta os ticks após a espera. `-1` desativa o limite de tempo. A alteração preserva a idade da nuvem. O raio deve ser finito e estar entre 0 e 32. A espera e o intervalo entre aplicações não podem ser negativos. Use apenas poções e efeitos integrados. Uma nuvem que está encolhendo e tem raio menor que `0.5` desaparece no próximo tick ativo.

`put_custom` ignora os tipos existentes por padrão. `replace: true` substitui a primeira ocorrência. `remove_custom` remove todas as ocorrências. `CloudEdit.apply` enfileira uma única mesclagem com `world_write`. Os campos omitidos permanecem iguais. `custom_effects` substitui a lista inteira, então reúna as mudanças antes de aplicá-las. Uma lista vazia apaga os efeitos personalizados. Confira o resultado em uma chamada posterior.

Em `CloudEdit`, `none` mantém o valor atual de `base` ou `custom_color`. Não é possível remover nenhum dos dois dessa forma. Se dois plugins lerem a mesma lista de efeitos e cada um adicionar um efeito, ambas as chamadas podem ter sucesso e a segunda lista substitui a primeira.

## Fofocas dos aldeões {#villager-gossip}

Leia os dados de um aldeão ou aldeão zumbi em uma região ou com `whole_world`. Uma instância ao vivo pode usar `VillagerGossip.live(ctx, entity)`. Ambas as chamadas leem o composto NBT completo da entidade uma vez. Guarde o resultado para consultar vários UUIDs.

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.gossip.{VillagerGossip}

pub fn reputation(ctx: RegionCtx, villager: Entity, subject: Uuid) -> i64 ! AbiError {
    let saved = (try VillagerGossip.read(ctx, villager)) else return 0
    let points = saved.by_target.get(subject) else return 0
    return points.weighted()
}
```

`VillagerGossip.from_nbt(tag)` aceita um composto salvo que você já leu. Se o campo `Gossips` estiver ausente, o resultado será `none`. Uma lista vazia gera um mapa `by_target` vazio. Registros malformados geram `bad_layout`. Tipos de fofoca que o seu SDK não conhece são ignorados. Acima de 1 MiB, as funções de leitura retornam `budget_exceeded`.

Cada `Reputation` contém os pontos originais. `weighted()` multiplica `major_negative` por −5, `minor_negative` por −1, `minor_positive` por 1, `major_positive` por 5 e `trading` por 1. A soma tem o tipo `i64`. Os preços também dependem da oferta e de outros efeitos.

## Conversão de criaturas {#mob-conversions}

Use `calcite.conversions` em um plugin nativo com `live`. O alvo precisa ser uma criatura local do jogo base, viva e em um chunk totalmente carregado. `live_conversion_state` lê uma conversão sem avançar o tempo nem sortear números. `live_conversion_edit` aplica a alteração na hora e só retorna `true` se algo mudou. A proteção pode impedir a alteração. Um alvo ocupado resulta em `conflict`. Quando o servidor processa as entidades em várias threads, todos os alvos ficam ocupados durante `LIVE_CALL_ENTITY_TICK`. Nesse caso, use `LIVE_CALL_TICK_END`.

Este exemplo limita a 100 ticks o tempo restante de uma cura em andamento e mantém o UUID do jogador.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.conversions.{Conversion, ConversionTrack}

pub fn adjust_conversion(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let cure = try Conversion.read(ctx, entity, ConversionTrack.Cure)
    let left = cure.remaining else return false
    if left <= 100 { return false }
    return try Conversion.retime_cure(ctx, entity, 100)
}
```

Sem contagem ativa ou durante a zumbificação, `remaining` vale `none`. O SDK aceita quantidades de ticks iguais ou superiores a zero. Quando a contagem chega a zero, o jogo tenta a conversão no próximo tick em que as condições forem atendidas. As regras normais de geração continuam valendo.

`water` verifica se `zombie`, `husk` ou `frostbite` está com os olhos debaixo d’água. `powder_snow` verifica se `skeleton`, `zombie`, `husk` ou `drowned` está na neve fofa sem equipamento que evite o congelamento. Passe `none` para parar a conversão e limpar a exposição. Desligar a IA pausa as duas conversões. Quando a exposição termina, o próximo tick da IA apaga o progresso correspondente. Isso também vale para uma conversão iniciada em um mob que não está exposto.

`cure` inicia a cura de um `zombie_villager` ou altera o tempo restante. A cura continua mesmo com a IA desligada. Só o início remove Fraqueza e aplica Força. Use `quiet` para suprimir o som inicial. Força tem duração própria. Recarregar a criatura durante a cura aplica os efeitos iniciais de novo e pode prolongar a Força.

`credit` muda o jogador responsável por uma cura em andamento. Em `cure` e `credit`, `none` remove a atribuição. Um UUID só de zeros conta como informado. `retime_cure` mantém o jogador ou inicia a cura sem atribuí-la a ninguém. `stop_cure` interrompe a cura e também remove a atribuição.

Para `piglin`, `piglin_brute` e `hoglin`, `zombification` define os ticks decorridos (de 0 a 300), a imunidade ou ambos. `running` depende do bioma aos pés da criatura, da IA e da imunidade. Ao chegar a 300, a conversão é acionada no próximo tick que atender às condições. Em um bioma seguro ou com imunidade, o contador volta a zero no próximo tick da IA.

## Temporizadores de criaturas {#mob-timers}

`calcite.mob_timers` segue as mesmas regras de acesso com `live` e de proteção das conversões. Todos os campos escolhidos são atualizados juntos, na hora. A chamada só retorna `true` se algo mudar. O exemplo apaga um pavio aceso à mão e zera o tempo decorrido.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.mob_timers.{CreeperFuse, FuseEdit}

pub fn adjust_fuse(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let fuse = try CreeperFuse.read(ctx, entity)
    if not fuse.ignited { return false }
    let edit = FuseEdit { elapsed: some(0), ignited: some(false) }
    return try edit.apply(ctx, entity)
}
```

Desativar apenas `ignited` faz o creeper começar a desinflar. A IA pode ativá-lo de novo. A contagem do pavio continua mesmo com a IA desligada. A explosão ocorre em um tick normal. `elapsed` não pode ultrapassar a nova `duration` (de 1 a 32767 ticks). O progresso e a direção não são salvos. Os clientes não recebem o progresso nem a duração, então o inchaço que eles mostram pode não corresponder a um pavio alterado. A carga dobra o raio base (de 0 a 64).

Passe `none` a `MobTimer.limit_vex` para remover o limite de vida. `age_endermite` define quantos ticks o endermite já viveu. Só a persistência pausa a contagem. Ao chegar a 2400, o próximo tick remove o endermite mesmo com persistência ou com a IA desligada. Em `cooldown_allay`, -1 suspende a duplicação e 0 a permite. `reset_allay` define uma recarga de 6000 ticks.

Para abelhas, use `BeeTimers.read` e `BeeEdit`. Definir `nectar` como `true` zera `without_nectar`. Se a abelha tiver néctar, esse valor não pode ser positivo. Zerar `anger_ticks` encerra a raiva, e uma abelha com IA larga o alvo no tick seguinte. A IA pode deixar a abelha com raiva de novo. `since_sting` não é salvo. Com a IA desligada, os contadores da picada e do tempo sem néctar param. O tempo de espera para entrar na colmeia continua diminuindo. Se a duração da raiva for positiva, o instante em que ela termina também precisa ser positivo e caber em um `i64`.

| Tipo do SDK | Leitura | Alteração |
| --- | --- | --- |
| `CreeperFuse` | `live_creeper_fuse` | `live_creeper_fuse_edit` |
| `MobTimer` | `live_mob_timer` | `live_mob_timer_set` |
| `BeeTimers` | `live_bee_timers` | `live_bee_timers_edit` |

## Estados dos mobs {#mob-states}

Desde a API 1.175, `calcite.mob_states` lê e altera o que os mobs estão fazendo. O acesso e a proteção funcionam como nos [temporizadores de criaturas](#mob-timers). Uma mudança vale na hora, como se a própria IA do mob a tivesse feito. Com a IA ligada, o tick seguinte pode mudar isso de novo. Um mob com `NoAI` mantém a pose, mas as contagens dele continuam. Neste exemplo, um panda se senta e espirra cerca de meio segundo depois.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.mob_states.{PandaEdit, PandaState}

pub fn sneeze_soon(ctx: LiveCtx, panda: Entity) ! AbiError {
    let now = try PandaState.read(ctx, panda)
    if now.rolling or now.sneezing { return }
    let edit = PandaEdit { sitting: some(true), sneezing: some(true), sneeze_ticks: some(10) }
    try edit.apply(ctx, panda)
}
```

`PandaEdit` e `FoxEdit` mudam só os campos que você escolher. Passe a `MobState` um `LIVE_FIELD_*` da tabela. Por exemplo, `MobState.turn(ctx, cat, LIVE_FIELD_LYING, true)` faz um gato se deitar. `is_on` lê se algo está ligado, e `count` lê um número.

| Mob | Ler e alterar | Só ler |
| --- | --- | --- |
| Panda | `PandaState`, `PandaEdit` | |
| Raposa | `FoxState`, `FoxEdit` | |
| Farejador | `SnifferState` | |
| Golem de cobre | `GolemState` | `LIVE_FIELD_SHEARABLE` |
| Lhama | `Caravan` | `LIVE_FIELD_MAX_TEMPER` |
| Allay | `AllayDance` | |
| Morcego | `bat_flight`, `fly_bat`, `LIVE_FIELD_RESTING` | |
| Golfinho | `dolphin_treasure`, `lead_dolphin` | |
| Sapo | `frog_tongue`, `aim_frog_tongue` | |
| Gato | `LIVE_FIELD_LYING`, `LIVE_FIELD_HEAD_UP` | |
| Lobo | `LIVE_FIELD_INTERESTED` | `LIVE_FIELD_WET` |
| Cavalo, burro, mula, cavalo morto-vivo | `LIVE_FIELD_REARING` | `LIVE_FIELD_MAX_TEMPER` |
| Urso-polar | `LIVE_FIELD_REARING` | |
| Camelo | `LIVE_FIELD_DASHING` | `LIVE_FIELD_MAX_TEMPER` |
| Náutilo | `LIVE_FIELD_DASHING` | |
| Axolote | `LIVE_FIELD_PLAYING_DEAD` | |
| Lavagante | `LIVE_FIELD_SHIVERING` | |
| Tartaruga | | `LIVE_FIELD_GOING_HOME`, `LIVE_FIELD_LAYING_EGG` |
| Bacalhau, salmão, peixe tropical | | `School` |
| Ovelha, mooshroom, pantanoso, golem de neve | | `LIVE_FIELD_SHEARABLE` |
| Cubo de enxofre | | `LIVE_FIELD_SHEARABLE`, `LIVE_FIELD_CAN_EXPLODE` |
| Qualquer mob | `LIVE_FIELD_AGGRESSIVE` | `mob_target`, `LIVE_FIELD_GONE_IN_PEACEFUL` |
| Enderman | `LIVE_FIELD_SCREAMING`, `LIVE_FIELD_STARED_AT` | |
| Guardião | `Laser` | `LIVE_FIELD_MOVING` |
| Invocador | `Spell`, `wololo_target`, `set_wololo_target` | |
| Ilusionista | `Spell` | |
| Bruxa | `LIVE_FIELD_DRINKING_TICKS` | `LIVE_FIELD_DRINKING` |
| Bruxa, illagers, devastador | `LIVE_FIELD_CELEBRATING`, `LIVE_FIELD_TICKS_OUTSIDE_RAID` | |
| Piglin | `dance_piglin`, `stop_piglin`, `LIVE_FIELD_DANCE_TICKS`, `LIVE_FIELD_CHARGING` | |
| Saqueador, vex, ghast | `LIVE_FIELD_CHARGING` | |
| Wither | `WitherHead`, `LIVE_FIELD_PORTALS` | |
| Rangente | | `LIVE_FIELD_ACTIVE` |

Um panda para de rolar depois de 32 ticks e só come enquanto está sentado e segura algo. Uma raposa com IA e sem um alvo vivo deixa de se agachar e de inclinar a cabeça no tick seguinte. Um axolote com IA se finge de morto por 200 ticks. Um cavalo fica nas patas traseiras até você desligar `LIVE_FIELD_REARING`, alguém montar nele ou ele empinar sozinho. Ligar `LIVE_FIELD_DASHING` inicia a recarga, mas não dá impulso. Para isso, use `live_entity_motion`. `SnifferState.Digging` solta uma semente depois de 120 ticks. `GolemState` só move os braços de um golem de cobre, não os itens.

Para dançar, um allay precisa da sua IA e de uma jukebox a menos de 10 blocos. A jukebox não precisa estar tocando. `AllayDance.start` resulta em `bad_argument` para qualquer outro bloco e em `conflict` para um allay sem IA ou em pânico. O allay para sozinho quando a jukebox para de tocar, é quebrada ou fica longe demais.

`Caravan.join` tira uma lhama da caravana dela e a coloca logo atrás de outra. Resulta em `conflict` se já houver uma lhama ali e em `bad_argument` se a caravana formaria um círculo. Se alguma das lhamas que mudam estiver protegida, nada muda. Entrar na caravana não faz a lhama andar. Uma que já segue uma caravana continua atrás da nova enquanto a primeira lhama estiver presa por um laço.

Um morcego costuma escolher outro bloco sozinho, então chame `fly_bat` a cada tick para guiá-lo. `aim_frog_tongue` só aponta a língua e não come nada. Um golfinho alimentado procura um novo tesouro quando parte.

O ataque de um guardião conta a partir de -10. O laser liga em 0 e acerta em 80, ou em 60 no caso de um guardião-mestre. `Laser.set_ticks` adianta ou atrasa o ataque, e `Laser.turn` só mostra ou esconde o laser. Sem um alvo, definir os ticks ou ligar o laser resulta em `conflict`. O `LIVE_FIELD_DRINKING_TICKS` de uma bruxa só pode mudar enquanto ela bebe.

`Spell.show` levanta os braços de um illager na cor do feitiço e não lança nada. `set_wololo_target` aceita uma ovelha viva e só conta enquanto o invocador lança esse feitiço. Um piglin para de dançar antes se encontrar algo para enfrentar. As cabeças laterais de um wither atiram em quem você indicar enquanto estiver à vista a até 30 blocos. A cabeça do meio volta ao alvo do próprio wither no tick seguinte.

`mob_target` retorna none para um alvo que o mob não pode mais atacar, como um jogador que mudou para o modo criativo. Um wither só atravessa portais depois que você liga `LIVE_FIELD_PORTALS`. Isso não é salvo, então volta a ficar desligado quando o wither sai do outro lado.

## Chamadas {#calls}

Toda chamada que recebe uma entidade também pode falhar com `stale_handle` para uma que não existe mais e com `bad_handle` para um handle que não é de uma entidade. As chamadas que alteram algo exigem `world_write`, e uma entidade que uma chamada cria pode ser alterada mais adiante nessa mesma chamada.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `entity_snapshot(entity)` | Lê a entidade, como acima. | `stale_handle`, `out_of_region`. |
| `entity_weapon(entity)` | Lê a origem atual e a pilha opcional. | `out_of_region`, `bad_argument` para outros tipos, `unsupported` ou `wrong_phase` se a chamada não tiver acesso à visão, `budget_exceeded` acima de 1 MiB. A chamada retorna `conflict` se outra thread estiver responsável pela entidade. |
| `entities_in_box(world, box)` | Jogadores por ordem de entrada, depois as outras entidades por ID. | `out_of_region` quando algum chunk da caixa está fora da região. `bad_argument` para uma caixa com os cantos invertidos ou com mais de 1024 chunks. `stale_handle` para um mundo que não está carregado. |
| `entity_filter(spec)` | O filtro para o que `spec` pede, um composto NBT com `types`, `type_tag` e `category`, todos opcionais. O mesmo `spec` sempre dá o mesmo filtro. [`@entity_filter`](events.md#entity-filters) a chama. | `bad_argument` para uma chave ou categoria desconhecida ou um valor do tipo errado. `bad_layout` para bytes que não são um composto NBT. `budget_exceeded` acima de 64 filtros em um plugin. `not_found` depois do carregamento para um filtro que o plugin nunca criou. |
| `entity_matches(entity, filter)` | Se uma entidade, jogador ou não, passa em um filtro. | `bad_handle` ou `stale_handle` para um filtro que não é do plugin. `out_of_region`. |
| `entity_spawn(world, kind, at, nbt)` | Enfileira a invocação na região, como `/summon` faz, e retorna seu handle. `nbt` é um composto NBT com dados extras, ou vazio. | `denied` para um tipo que não pode ser invocado, ou um que a dificuldade pacífica não permite. `bad_argument` para uma posição fora do mundo, um `nbt` com `Passengers` ou uma tag que não é um composto. `bad_layout` para bytes que não são uma única tag NBT. `bad_handle` para um `kind` que não é um tipo de entidade. `stale_handle` para um mundo que não está carregado. `out_of_region`. `wrong_phase` em uma chamada `mob_ai`, e em um handler de `"player_death"` quando a morte acontece durante o tick das entidades. |
| `entity_remove(entity)` | Remove uma entidade que não seja um jogador sem matá-la nem soltar itens. | `denied` para um jogador. `out_of_region`. |
| `entity_teleport(entity, to)` | Teletransporta uma entidade local. Se um jogador sai da região, a transferência passa pela barreira. | `bad_argument` para uma posição fora do mundo ou um ângulo que não é finito. `bad_handle` ou `stale_handle` para o mundo. `denied` em um handler de `"player_teleport"`. `out_of_region`. |
| `entity_set_velocity(entity, velocity)` | Define a velocidade, em blocos por tick. | `bad_argument` para um eixo que não é finito ou passa de 10 em qualquer sentido. `out_of_region`. |
| `entity_swing(entity, hand, kind, duration, to_self)` | Agenda o movimento sem zerar a força do ataque. Mão principal 0, secundária 1. Tipo 0 sem animação, 1 para um golpe, 2 para uma estocada. Duração em ticks. Com `to_self` o próprio jogador vê o movimento. A chamada tem sucesso sem movimento durante a primeira metade de um anterior, ou se o item na mão do jogador não permitir. Um movimento não pode ser encerrado antes, então um longo esconde os outros da entidade por metade da sua duração. | `bad_argument` para uma entidade que não é um ser vivo, mão ou tipo desconhecido ou duração negativa. `out_of_region`. |
| `projectile_hit_entity(projectile, target, use_point, at)` | Pede que um projétil atinja outra entidade. Antes de `projectile_hit`, o servidor verifica novamente ambas as entidades, seus chunks, a região e a proteção. O cancelamento deixa o projétil passar pelo alvo. Nada acontece se o projétil não pudesse atingir o alvo em voo: um item ou um marcador, um jogador que o dono não pode ferir, uma flecha presa em um bloco ou um tridente que já causou seu dano. O ponto indicado define o local do evento de jogo de pouso sem mover o projétil nem adiantar seu voo. | `bad_argument` se não for um projétil, se atingir a si mesmo ou se o ponto for inválido. `out_of_region` para mundos diferentes ou um ponto fora da região. |
| `entity_damage(entity, amount, source, attacker)` | Causa dano conforme as regras do servidor, como `/damage` faz. `source` é um tipo de dano e `attacker`, um mob desta região, ou o handle nulo para nenhum. A morte não é creditada a nenhum jogador, embora um mob que um jogador feriu nos últimos 100 ticks ainda conte como morto por ele. | `bad_argument` para uma quantidade negativa ou não finita, um `source` que não é um tipo de dano, ou um atacante que é um jogador ou um animal domesticado com dono. `out_of_region`. |
| `entity_damage_with(entity, amount, source, context)` | Enfileira um golpe com `DamageSource`. Use em `damage_type` o identificador do tipo de dano, em `direct` a entidade direta, em `attacker` o atacante e o sinalizador 512 para uma posição. Os outros sinalizadores e `reserved` devem ser zero. Envie um composto NBT de rede de até 4096 bytes. O golpe vale mesmo que `direct` ou `attacker` já não exista, como uma bola de neve depois do próprio impacto. API 1.128. | `bad_argument` para origem, valor ou tamanho inválido. `bad_layout` para NBT inválido. `out_of_region`. Indisponível no turno do próprio mob. |
| `entity_hurt_animation(entity, yaw, viewer, to_self)` | Coloca na fila um impacto visível sem causar dano nem empurrar a entidade. Escolha um destinatário por chamada ou use `none` para todos os jogadores que acompanham a entidade. Um jogador não acompanha a si mesmo, então ative `to_self` para mostrar o impacto também ao jogador atingido. `yaw` indica de onde vem o golpe, em graus no sentido horário a partir da frente. Ele inclina a câmera do jogador atingido, e os demais veem a mesma animação com qualquer ângulo. | `bad_argument` se a entidade não for um ser vivo ou o ângulo não for finito. `stale_handle` para um destinatário que saiu ou está morto. `out_of_region` se a entidade ou o destinatário estiver fora da região. |
| `entity_heal(entity, amount)` | Cura até a vida máxima. | `bad_argument` para uma quantidade negativa ou não finita. `out_of_region`. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | Aplica um efeito. `duration` é em ticks, ou -1 para não ter fim. `flags`: 1 ambiente, 2 mostra partículas, 4 mostra o ícone. | `bad_argument` para uma duração igual a 0 ou abaixo de -1, um amplificador fora de 0 a 255 ou outra flag. `out_of_region`. |
| `entity_remove_effect(entity, effect)` | Remove um efeito. | `bad_argument` para algo que não é um efeito. `out_of_region`. |
| `entity_nbt_read(entity)` | O NBT da entidade, como `/data get entity` o mostra. | `out_of_region`. `budget_exceeded` acima de 1 MiB. |
| `entity_nbt_merge(entity, nbt)` | Mescla NBT na entidade, como `/data merge entity` faz. | `denied` para um jogador. `bad_layout` para bytes que não são uma única tag NBT, `bad_argument` para uma que não é um composto. `out_of_region`. `budget_exceeded` acima de 1 MiB. |
| `entity_nbt_remove(entity, name)` | Remove um campo ao aplicar a alteração. Por exemplo, `CustomName` tira o nome. Pontos fazem parte do nome. Se o campo não existir, nada muda. A entidade pode gravar um valor padrão na próxima vez. Remover o `Item` de um item no chão faz o item desaparecer. | `denied` para um jogador ou para `id`, `UUID` ou `Pos`. `bad_argument` se o nome estiver vazio ou passar de 65535 bytes. `out_of_region`. |

As alterações também retornam `wrong_phase` onde uma chamada não pode alterar entidades, como em uma verificação de permissão. Em uma chamada `"mob_ai"`, as feitas em uma entidade que já existe só funcionam com o mob que age ([IA de mobs](providers.md#mob-ai)).

A leitura inclui o NBT de jogadores e as chaves mantidas por entidades personalizadas. A mesclagem preserva o UUID da entidade e, assim como o comando, não pode alterar jogadores. Seletores aceitam tipos registrados, por exemplo `@e[type=my_plugin:wisp]`. Uma chave mantida com o mesmo nome de um campo de dados personalizado fornece o valor do campo se for compatível com seu codec.

Este plugin faz brilhar todo mob a até 8 blocos de um sino em que um jogador clica:

```calx
import calcite.{AbiError, BlockBox, BlockPos, Entity, REGISTRY_MOB_EFFECT, RegionCtx, World}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "bellglow", name: "Bell glow", version: "0.1.0")
pub struct BellGlow {
    ring: Ring
}

const LIVING: u32 = 64
const PLAYER: u32 = 128

@on("player_interact_block")
pub fn ring(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let at = e.get<BlockPos>("pos") else return
    let here = try ctx.player_location(player)
    let world = World { raw: here.world }
    let clicked = try ctx.block_state_name(try ctx.block_get(world, at))
    if not clicked.starts_with("minecraft:bell") { return }
    let glowing = try ctx.id_resolve(REGISTRY_MOB_EFFECT, String("minecraft:glowing"))
    let box = BlockBox { min_x: at.x - 8, min_y: at.y - 8, min_z: at.z - 8, max_x: at.x + 8, max_y: at.y + 8, max_z: at.z + 8 }
    for near in try ctx.entities_in_box(world, box) {
        if near.flags & LIVING == 0 or near.flags & PLAYER != 0 { continue }
        try ctx.entity_add_effect(Entity { raw: near.entity }, glowing, 200, 0, 0)
    }
}
```

Ele precisa de `events` e `world_write`. Perto da borda de uma região, a caixa pode passar dela, e então `entities_in_box` falha com `out_of_region`.

## Modelos de entidades {#entity-templates}

`EntityTemplate.parse(ctx, text)` lê até 64 KiB de SNBT com no máximo 64 níveis de aninhamento. Se já tiver uma tag composta, use `EntityTemplate.from_nbt(ctx, tag)`. Ambos consultam a string `id` no registro de tipos de entidade. `id()` fornece o nome completo e `nbt()` retorna uma nova cópia. É possível guardar o modelo entre chamadas.

```calx
import calcite.{AbiError, Entity, RegionCtx, Vec3, World}
import calcite.entity_templates.{EntityTemplate}

pub fn pig(ctx: RegionCtx, world: World, at: Vec3) -> Entity ! AbiError {
    let pet = try EntityTemplate.parse(ctx, #"{id:pig,Tags:['pet']}"#)
    return try pet.spawn(ctx, world, at)
}
```

Informe a posição ao gerar a entidade. Os modelos rejeitam `Pos`, `leash` e `RaidId` na raiz e reservam `UUID`, `UUIDMost`, `UUIDLeast`, `Passengers`, `Riding` e `RootVehicle` em qualquer nível, inclusive nos dados personalizados. Outras referências, como o dono, a equipe ou as memórias do cérebro, são copiadas como estão.

`spawn` consulta o nome novamente e usa `entity_spawn` em uma região, ou no servidor com `whole_world`. Ele precisa de `world_write`. Se informar apenas o ID, os valores padrão serão mantidos. A leitura não verifica se o tipo pode ser invocado. Cada solicitação aceita reserva um novo identificador. O mundo ainda pode recusar a geração depois da chamada.

## Entidades de exibição e interação {#displays-and-interactions}

`calcite.displays` edita entidades salvas para todos os jogadores que as veem. Use `RegionCtx` ou `ServerCtx` com `whole_world`. Criar e editar exige `world_write` e as mudanças entram em vigor no fim da etapa. Para mostrar o objeto a apenas um jogador, use um objeto virtual.

`DisplayState.read` fornece a transformação, a iluminação e o conteúdo. A largura e a altura de uma entidade de exibição determinam quando o cliente deixa de desenhá-la. Em uma interação, essas dimensões alteram a caixa de colisão. `Interaction.read` também informa o último ataque e o último uso, cada um com o UUID do jogador e o tick do jogo, quando registrados.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.displays.{DisplayContent, DisplayEdit, DisplayState, InteractionEdit}
import calcite.kit.{Text}

pub fn label(ctx: RegionCtx, panel: Entity, button: Entity, name: String) ! AbiError {
    let current = try DisplayState.read(ctx, panel)
    let DisplayContent.Text(_, previous) = current.content else return
    var style = previous.copy()
    style.shadow = true
    try DisplayEdit { text: some(Text.plain(name)), style: some(style) }.apply(ctx, panel, 0)
    try InteractionEdit { response: some(true) }.apply(ctx, button)
}
```

O último argumento de `DisplayEdit.apply` define um novo atraso em ticks para o início da interpolação. O servidor o envia aos observadores e o omite ao salvar. `teleport_duration` aceita de 0 a 59 ticks. `Brightness` define a luz de bloco e a do céu, cada uma de 0 a 15. `clear_brightness` remove esse ajuste, e a entidade volta a usar a luz do mundo. O editor rejeita dimensões e durações negativas, transformações com valores não finitos e quatérnios de rotação de comprimento zero.

`DisplayEdit.update` usa `entity_display_update` para enfileirar as configurações de uma entidade de exibição existente sem recarregar seu conteúdo. Requer `world_write`. Este exemplo retorna o atraso inicial anterior e substitui a transformação por uma escala uniforme de 2.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.displays.{DisplayEdit, interpolation_delay}

pub fn resize_display(ctx: RegionCtx, panel: Entity) -> i32 ! AbiError {
    let previous = try interpolation_delay(ctx, panel)
    let matrix: [f32; 16] = [
        2.0, 0.0, 0.0, 0.0,
        0.0, 2.0, 0.0, 0.0,
        0.0, 0.0, 2.0, 0.0,
        0.0, 0.0, 0.0, 1.0,
    ]
    let edit = DisplayEdit { interpolation_duration: some(10) }
    try edit.update(ctx, panel, some(0), some(matrix))
    return previous
}
```

Informe pelo menos uma configuração. Omita `text`, `block`, `style` e `item_display`. Se usar `matrix`, passe 16 valores `f32` em ordem de linhas e omita `transformation`. Use `clear_brightness` para restaurar a luz do mundo e defina `glow_color_override` como `some(-1)` para remover a cor de brilho.

`interpolation_delay` chama `entity_display_delay` para ler o atraso inicial com sinal que o servidor registra em ticks. A leitura não informa quanto tempo resta no cliente. Sem `start_interpolation`, o cliente mantém o momento de início. Nesse caso, mudar `width`, `height`, `view_range`, `glow_color_override` ou `teleport_duration` não afeta uma animação em andamento. Mudar a transformação, `billboard`, `brightness`, os ajustes de sombra ou `interpolation_duration` faz a animação dar um salto. Para mudá-los no meio da animação, passe `some(0)` como atraso e defina `interpolation_duration` com os ticks que restam. `DisplayEdit.update` também aceita uma entidade de exibição gerada na mesma chamada ou a que um handler de `entity_spawn` recebe. Informar um atraso reinicia a interpolação, mesmo que você passe zero outra vez. Depois de definir `teleport_duration`, aguarde uma atualização de rastreamento antes de mover a entidade.

`entity_display_update` recebe um composto NBT sem nome de até 4096 bytes. Use os nomes dos campos salvos e, se necessário, o inteiro `start_interpolation`. `interpolation_duration`, `teleport_duration` e `glow_color_override` são inteiros. `billboard` é uma string. `view_range`, `shadow_radius`, `shadow_strength`, `width` e `height` são valores do tipo float finitos e não negativos. Para `brightness`, envie um composto com os inteiros `block` e `sky` ou o byte `0b` para remover o ajuste. `transformation` aceita uma lista de 16 valores float em ordem de linhas ou um composto com quatro listas de valores float. `translation` e `scale` têm 3 valores cada, e `left_rotation` e `right_rotation` têm 4 cada.

Use `DisplayEdit.spawn` com `DisplayKind.Item(some(stack))` para um `ItemEdit`. Depois você pode alterar `item_display` e manter a pilha. Mesclar componentes de itens não garante a substituição da pilha inteira. Para exibir um bloco, forneça um `BlockData` resolvido.

## Para o servidor inteiro {#for-the-whole-server}

Um plugin com [`whole_world`](calling-the-host.md#the-whole-world) pode pedir mais nas suas chamadas de servidor: mais sobre o que uma entidade é e quase tudo o que o jogo faz com uma. Essas chamadas aceitam uma entidade de qualquer mundo, também um jogador, e leem o servidor como ele está naquele momento. Em qualquer outro lugar elas retornam `wrong_phase`.

| Chamada | O que faz | Falha com |
| --- | --- | --- |
| `entity_body(entity)` | O que a entidade é e os dados salvos não dizem, como um composto NBT descrito abaixo. | `stale_handle`. |
| `entity_attribute(entity, attribute)` | Um atributo como composto NBT: `base`, `value`, com todos os modificadores, e `modifiers`, cada um com `id`, `amount` e `operation`. | `not_found` para um que a entidade não tem. |
| `world_entities(world)` | Um `EntitySnapshot` de cada entidade carregada no mundo: os jogadores na ordem de entrada e depois as outras por ID de entidade. | `stale_handle` para um mundo que não está carregado. |
| `entity_act(entity, act, with)` | Faz com a entidade uma das [ações](#acts) abaixo. | `bad_argument` para uma ação que não existe. `denied` para uma entidade que `set_guards` protege. |
| `world_act(world, act, with)` | Faz uma que trata de um mundo. | `bad_argument`. |

`entity_act` e `world_act` precisam de `world_write`. Este comando tira dois corações de um jogador não importa o que ele vista, e quem o executa é o atacante:

```calx
import calcite.{Player, ServerCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text, from_bytes, to_bytes}
import std.nbt.{Tag}

@plugin(id: "strike", name: "Strike", version: "0.1.0", api: "1.193")
pub struct StrikePlugin {
    strike: Strike
}

@command("strike")
pub fn strike(ctx: ServerCtx, src: Source, target: Player) -> Text ! Text {
    let me = src.player() else fail Text.plain("Only players can strike.")
    var with = LinkedMap<String, Tag>()
    with.insert(String("type"), Tag.String(String("minecraft:player_attack")))
    with.insert(String("amount"), Tag.Float(4.0f32))
    with.insert(String("final"), Tag.Float(4.0f32))
    with.insert(String("by"), Tag.Long(i64.wrap((try ctx.player_entity(me)).raw)))
    let answer = try ctx.entity_act(try ctx.player_entity(target), String("hurt"), to_bytes(Tag.Compound(with)))
    let name = try ctx.player_name(target)
    if let Tag.Compound(said) = try from_bytes(answer) {
        if let Tag.Byte(1) = said["dead"] { return Text.plain("{name} is dead.") }
    }
    return Text.plain("{name} was struck.")
}
```

### O que uma entidade é {#what-an-entity-is}

`entity_body` tem estas chaves e deixa de fora as que não tratam da entidade:

| Chave | Contém |
| --- | --- |
| `number` | O ID que ela tem nos pacotes. |
| `box` | A caixa de colisão: `x`, `y` e `z` do canto mais baixo e depois os do mais alto. |
| `eyes` | A que altura dos pés ficam os olhos. |
| `pose` | A pose, como `standing`. |
| `ticks` | Há quanto tempo ela vive, em ticks. |
| `vehicle`, `passengers` | Em que ela está montada e o que está montado nela, por UUID. |
| `target` | Quem um mob persegue, por UUID. |
| `killer` | O jogador que a feriu por último e receberia o crédito pela morte, por UUID. |
| `camera` | De onde um espectador olha, por UUID. |
| `item`, `hand`, `using`, `used` | O item que ela está usando, a mão, 0 principal e 1 secundária, os ticks que faltam e, para um jogador, os que passaram. |
| `last_damage`, `no_damage_ticks` | Quanto dano ela levou da última vez e por quantos ticks um golpe que não seja mais forte não faz nada. |
| `attack_ticks` | Os ticks desde o último golpe de um jogador. O próximo é mais fraco se forem poucos. |
| `arrows`, `stingers` | Quantas flechas ou ferrões estão presos nela. |
| `flags` | Uma lista do que vale entre `water`, `lava`, `rain`, `snow`, `bubbles`, `climbing`, `gliding`, `swimming`, `sneaking`, `sprinting`, `jumping`, `blocking`, `glowing` e `invisible`. |

### Ações {#acts}

Uma ação é uma palavra e um composto NBT com o que ela precisa, cujas chaves podem ser omitidas onde nada mais for dito. Nele, uma entidade é o handle como long, `at` e `to` são listas de três double, `pos` é um array de três int e um texto é o NBT de um componente.

Uma ação é feita na hora, depois do que a chamada já tinha posto na fila para entidades, então o que a chamada ler em seguida inclui o resultado. Ela continua feita se a chamada falhar depois, e os plugins não recebem eventos dela, exceto que o que ela gerou dispara `"entity_coming"` quando a chamada termina. Se outro plugin trata `"entity_damage"`, `hurt` também espera até lá, para que ele possa impedir. O mesmo vale para `break_block` se outro plugin trata `"block_break"`. Com `after` no composto, ela é feita quando a chamada termina, e aí os plugins recebem.

No handler de um evento, o servidor está no meio de um passo, então ali uma ação é feita quando o passo termina, e a resposta é `{later:1b}`. `"server_started"`, `"server_stopping"`, `"restart_handoff"` e `"player_join"` são diferentes: ali as ações são feitas na hora. O mesmo vale para `break_block` em um `"block_break"` que ainda pode ser cancelado, quando nenhum outro plugin escuta quebras: esse bloco vai primeiro. As ações de um plugin nativo sempre esperam o fim da chamada.

Estas são para qualquer entidade:

| Ação | O que faz | O que aceita |
| --- | --- | --- |
| `set` | Muda os dados salvos. | `patch`, um composto que é mesclado neles, e `remove`, uma lista de chaves que saem primeiro, então uma chave que está nos dois é substituída. Para um jogador, só o que o jogo salva além de itens, lugares e habilidades, como `Health`, `Fire`, `Air`, `Tags` e `data`. Com `lasts` 1, o que `set` mudou de um jogador permanece quando ele renasce, assim como as velocidades de andar e voar e a espera do portal. |
| `attribute` | Muda um atributo. | `attribute` e um de `base`, um double, `reset`, `add`, o ID de um modificador com `amount` e `operation`, ou `remove`, o ID de um modificador. Um modificador adicionado com `keep` 0 não é salvo. `register` dá à entidade um que o tipo dela não tem, com o valor padrão do próprio atributo. Um que ela já tem recomeça do zero. Com `resend_health` 1, o cliente de um jogador recebe de novo naquele tick a vida, a comida e a experiência dele, uma vez, mesmo que nada tenha mudado. |
| `hurt` | Causa dano. Responde `hurt` e `dead`. | `amount`, `type`, um tipo de dano, `by`, o atacante, `direct`, o que acertou, como uma flecha, e `at`, de onde veio. `final` é o que é tirado no fim, seja qual for a proteção. Com `told`, os manipuladores de `"entity_damage"` do próprio plugin não são executados. |
| `kill` | Mata a entidade. Com `quiet`, ela não sofre dano antes, então os plugins ficam sabendo da morte e de nenhum dano. | `type`, e `quiet`, 0 ou 1. |
| `heal` | Devolve vida a ela. Os outros plugins são consultados antes com `"entity_heal"` e podem mudar ou impedir. | `amount`, a vida máxima que ela pode ter, `most`, a vida que ela tem, `health`, quando não é criatura nem jogador, e um `reason`, que sem valor é `plugin`. |
| `teleport` | Move algo que não é um jogador. Os outros plugins são consultados antes com `"entity_moved"` e podem mandar para outro lugar ou impedir. `entity_teleport` move sem consultar. | `to` com três números, `world`, `yaw` e `pitch`. |
| `effect`, `remove_effect` | Aplica um efeito ou remove um. Responde `changed`. | `id`, `duration` em ticks, `amplifier` e `flags`, como em `entity_add_effect`. `remove_effect` sem `id` remove todos. Com `told`, os outros plugins são consultados antes e podem impedir: `"player_effect_give"` para um jogador e `"effect_apply"` para uma criatura. |
| `air` | Define quanto ar ela tem. Os outros plugins são consultados antes com `"entity_air"` e podem mudar ou impedir. | `air`, em ticks. |
| `ride` | Monta a entidade em algo ou a desmonta. Retorna `conflict` onde não dá. | `on`, ou nada para desmontar. Com `told`, os outros plugins são consultados antes com `"entity_mount"`, também sobre aquilo em que ela monta logo depois, `next`. `leaves` vai junto quando um jogador desmonta. Se `leaves` for o handle do que ele monta e a mesma chamada o remover, ele só some depois que os outros souberem. Com `quiet`, nenhum plugin fica sabendo. Com `free`, só monta quem não está montado em nada. `goes` é para um jogador que é teletransportado logo depois de desmontar. |
| `state` | Muda o que ela está fazendo. | `sneaking`, `sprinting`, `gliding`, `swimming`, `jumping`, `glowing`, `invisible` e `visual_only` de um raio, 0 ou 1, `no_physics` para atravessar blocos, um jogador até o seu próximo tick, `no_damage_ticks`, `last_damage`, `attack_ticks`, `arrows` e `stingers`, `velocity`, o seu movimento como uma lista de três números, ao qual um golpe soma o seu empurrão quando é definido no evento do golpe, e as palavras em [Estados](#states). |
| `swing` | Balança uma mão. | `hand`, e `kind` e `duration` como em `entity_swing`. |
| `raid` | Marca um invasor para uma invasão ou para nenhuma. Ele não entra em nenhuma onda, então a barra da invasão e a lista de invasores não mudam. Um invasor que está em uma onda sai dela primeiro. Retorna `conflict` se agora ele não puder sair. | `raid`, o número da invasão. Sem ele, o invasor fica sem invasão. |
| `sight_range` | Faz com que seja vista dessa distância, até onde vai a visão do jogador, até o chunk dela ser descarregado. Sem `blocks`, volta à distância do tipo. | `blocks`. |
| `event`, `animate`, `hurt_look` | Mostra a quem a vê um evento de entidade, uma animação ou o tranco vermelho do dano. | `event`, `action` ou `yaw`. |
| `by_default` | Se ela é vista pelos jogadores a quem nenhum plugin a mostrou nem escondeu, o que é salvo com ela. Dá `changed`, os UUIDs dos jogadores que passaram a vê-la ou deixaram de vê-la, na ordem em que entraram. | `on`, 0 ou 1. |
| `target`, `attack` | Faz um mob ir atrás de algo ou bater nele uma vez. Com `attack`, um jogador também bate, pelas regras de um clique dele, mas de qualquer distância. | `to`. Sem ele, com `target` o mob larga o alvo. |
| `shoot` | Faz um mob que atira ou arremessa fazer isso contra alguém no próximo turno. | `entity`, e `power`, o quanto o arco é puxado, 1 se omitido. |
| `blink` | Faz um enderman se teletransportar. Responde `moved`. | `entity`, para chegar perto de alguém, ou nada para qualquer lugar a até 32 blocos. |
| `burst` | Faz uma poção arremessada ou uma carga de vento estourar onde está, e depois ela some. | |
| `arrows` | Define quantas flechas estão cravadas em uma criatura ou em um jogador. Com `told`, os outros plugins são consultados antes com `"entity_act"`. Sem ele, nenhum plugin fica sabendo. | `count` e `told`, 0 ou 1. |
| `hit` | Faz uma flecha, algo arremessado, uma bola de fogo ou um anzol acertar uma entidade, como se tivesse voado até ela. | `entity`, e `at`, onde ela é acertada, três números, onde o projétil está se omitido. |
| `pull` | Puxa o que um anzol fisgou para perto de quem o lançou. É recusado se não fisgou nada. | |
| `retrieve` | Faz quem lançou um anzol recolhê-lo. Responde `wear`, quanto isso gastaria a vara, que não é gasta por isso. | `hand`, a mão com a vara, 0 principal e 1 secundária, 0 se omitido. |
| `explode` | Faz um carrinho com dinamite explodir na hora. | `power`, a força da explosão, 4 se omitido. Ou `speed`, em blocos por tick, para a explosão que o próprio carrinho faz ao bater em algo nessa velocidade. |
| `sleep`, `wake` | Faz um aldeão se deitar em uma cama ou se levantar. Responde `slept` ou `woken`. | `pos`, o bloco da cama. |
| `drink` | Faz uma bruxa beber uma poção. | `item`. |
| `swallow`, `ignite_cube` | Faz um cubo de enxofre engolir um item, ou acende o bloco que ele carrega. Responde `did`. | `item`, ou `soon`, 1 para um pavio curto. |
| `disturb` | Faz um warden que não está bravo com ninguém ir olhar um bloco. | `pos`. |
| `rouse` | Faz um creaking ganhar vida contra um jogador, ou ficar parado de novo. | `entity`, ou nada. |
| `school` | Faz um bacalhau, salmão ou peixe tropical nadar atrás de outro, ou parar com isso. | `entity`, ou nada. |
| `walk` | Faz um mob andar até algum lugar. | `to` e `speed`. Sem `to` ele para. Responde `goes`, se há um caminho. |
| `look` | Faz um mob olhar para algum lugar. | `at`, e `turn` e `tilt`, quantos graus ele gira por tick e o quanto inclina a cabeça no máximo. |
| `use` | Faz com que ela use o que segura. | `do`, que é `start`, `stop` ou `finish`, `hand`, e `ticks`, quanto falta. |
| `wear` | Desgasta o que ela segura ou veste, como o uso faz. | `amount` e `slot`: 0 mão principal, 1 mão secundária, 2 a 5 dos pés à cabeça, 6 corpo, 7 sela. |
| `pickup` | Mostra ela pegando um item, que fica onde está. | `entity`, o item, e `amount`. |
| `shear` | Tosquia um mob, que solta o que soltaria. | |
| `zombify` | Transforma um aldeão em aldeão zumbi. Responde o `uuid` dele. | |
| `trades` | Muda o que um aldeão vende. Responde `added`, quantas trocas ele ganhou. | `do`, que é `restock`, `demand` para só recalcular os preços, `add` ou `levels`, e `amount`, quantas trocas do nível ou quantos níveis ele sobe. `make` faz um aldeão ou um vendedor ambulante a quem ninguém perguntou ainda criar já o que vende, e `added` é quantas trocas são. |
| `memory` | Faz o cérebro de um mob que tenha um lembrar algo, ou esquecer. | `name`, como `minecraft:home`, `value` como os dados salvos têm, ou nada para esquecer, e `ticks`, por quanto tempo lembra, para sempre se omitido. |
| `combat` | Muda os danos que um jogador ou um mob guarda do combate em que está, dos quais sai a sua mensagem de morte. | `reset`, 1 para esquecer todos, `entries`, os que ficam no lugar, e `add`, mais um, cada um como `get_combat` os tem. |
| `goals_out` | Tira objetivos de um mob enquanto ele estiver carregado: os de um `name`, os que usam um dos `controls`, ou todos. | `name`, como em `get_goals`, e `controls`: 1 mover-se, 2 olhar, 4 pular e 8 o alvo, somados. Com `priority`, só os dessa prioridade. |
| `goal` | Guarda um lugar entre os objetivos de um mob para um que o próprio plugin executa. Enquanto ele quer executar (`wants`) e tem os seus controles, nenhum objetivo com número de `priority` maior os recebe. | `id`, um número escolhido pelo plugin, `priority`, `controls` e `wants`. `gone` abre mão do lugar. `firm` impede que outros peguem os controles enquanto ele executa. Com um `name`, é um dos do próprio Minecraft, como `PanicGoal`, que o servidor executa, feito com `speed`, `interval`, `chance`, `distance`, `up`, `within`, `start`, `stop`, `area`, `radius`, `of` e sim ou não em `level`, `checks_idle`, `follows_unseen`, `alerts` e `must_see`. `of` é a lista dos tipos que ele procura, `mobs` para todos. |
| `move` | Move um mob na hora, até onde os blocos no caminho deixam. | `by`, três doubles. |
| `travel` | Move um mob como ele se move no próprio tick, por água e ar e subindo degraus, com a sua `speed`. | `by`, três doubles: para o lado, para cima e para a frente. |
| `jump` | Faz um mob pular do chão como a sua espécie faz, onde quer que ele esteja. | |
| `run` | Executa agora uma parte do turno de um mob, para um plugin que mantém a IA dele desligada com `NoAI` e o move por conta própria, com `travel` em seguida. | `part`: `navigation`, `moves`, `look`, `jump` ou `body`. Com `as`, `moves` funciona como `walking`, `flying` (`tilt` e `hovers`) ou `swimming` (`tilt`, `turn`, `in_water`, `out_of_water` e `held_up`), e `look` como `walking` ou `swimming` (`turn`), em vez de como o tipo dele faz. |
| `gets_about` | Faz um mob procurar o caminho de outro jeito que não o do tipo dele, até ser carregado de novo. Ele larga o caminho em que estava. | `way`: `ground`, `flying`, `swimming`, `amphibious` ou `climbing`. `costs`, quanto custam os tipos de caminho enquanto ele procura um, como `{walkable: 0.0f}`. `way` também pode ser `own`, de novo o do tipo dela. |
| `path_costs` | Muda quanto os tipos de caminho custam a um mob, até ser carregado de novo. | `costs`, um compound de tipos de caminho, como `water_border`, e floats. Abaixo de 0 ele os evita. |

Estas são para jogadores:

| Ação | O que faz | O que aceita |
| --- | --- | --- |
| `kick` | Desconecta o jogador. | `reason`. |
| `say` | Diz algo no chat em nome dele, então os plugins ficam sabendo, com `by_plugin`. Os clientes recebem como uma mensagem sem remetente, e nunca conta como spam. Com `told`, os manipuladores de `"player_chat"` do próprio plugin não são consultados e, se nenhum outro plugin escuta, a mensagem é dita antes de a chamada continuar. | `text`, até 16.384 caracteres, `told`, 0 ou 1, e com ele `shown` e `excluded_recipients` como no evento. |
| `unknown_command` | Avisa que o comando que ele foi levado a digitar não existe ou está incompleto. Com `told`, os manipuladores de `"unknown_command"` do próprio plugin não são consultados, e os outros são consultados antes. | `line`, sem a `/`, `told`, 0 ou 1, e `message`, um componente de texto, como `command_check` o dá em `unknown`. Sem ele nada é dito. |
| `respawn` | Faz um jogador morto renascer quando a chamada termina. Para que aconteça durante a chamada, use primeiro `ask`: ele encontra o lugar e responde `world`, `at`, `yaw`, `pitch`, `kind` e `missing` como `player_respawn` os tem, ou `later` se tiver que esperar a chamada terminar. Depois, `go` coloca o jogador lá. Assim, o seu próprio manipulador de `player_respawn` não é consultado, só os de outros plugins. | `ask` ou `go`. Com `go`, também `world`, `at`, `yaw` e `pitch`, para que renasça em outro lugar. |
| `respawn_point` | Define onde ele renasce, ou esquece isso. Com `told`, os outros plugins são consultados antes com `"player_spawn_set"`. | `pos`, `dimension`, `yaw`, `pitch`, `forced` e `told`. |
| `sleep`, `wake` | Põe o jogador na cama ou o acorda. `sleep` responde `slept`. | `pos`, e `forced` para dormir a qualquer hora. |
| `sleep_ignored` | Deixa a noite passar sem contar com o jogador. | `on`. |
| `open_sign` | Abre o editor de uma placa do mundo dele, quando a chamada termina. | `pos`, e `front`, 0 para o verso. |
| `camera` | Faz um espectador olhar a partir de algo. | `to`, ou nada para os próprios olhos. |
| `stat` | Define uma estatística. | `kind`, `value` e `count`. |
| `cooldown` | Define por quanto tempo um item não pode ser usado. | `group` e `ticks`. |
| `mend` | Conserta com experiência o que ele está vestindo. Responde quanto sobra, `left`. | `amount`. |
| `active` | Conta como algo que ele fez, para `player-idle-timeout`. | |
| `break_block` | Quebra um bloco com o que ele segura, como se o tivesse minerado. Responde `broke`. Com `told`, os manipuladores de `"block_break"` do próprio plugin não são consultados e, se outros plugins escutam, o bloco quebra quando a chamada termina, sem resposta. Com `holds`, o que cai fica retido durante a chamada: a resposta traz o número, `held`, e os itens, `drops`, até `drop_held` ou o fim da chamada. Quando o bloco quebra depois da chamada, os manipuladores do plugin são consultados então sobre o que cai, com `told` no evento. Com `wears`, 0 ou 1, o desgaste da ferramenta também fica retido: a resposta o traz como `wear`, antes dos encantamentos, até `wear_held`. | `pos`, `told`, 0 ou 1, `holds`, 0 ou 1, e `freed`, 1 para quebrá-lo seja o que for que ele segure, quando `get_break` diz que está `refused`. `drops` e `xp` são o que os manipuladores do próprio plugin fizeram da quebra, e vêm no lugar do que o bloco dá. |
| `drop_held` | Deixa cair o que `break_block` reteve. O que ainda estiver retido quando a chamada termina cai como era, inclusive a experiência. | `held`, o número, e, se devem ser outros, `drops` e `drop_data` como em `"block_break"`. |
| `wear_held` | Desgasta a ferramenta por um bloco que `break_block` quebrou com `wears`, depois de consultados os manipuladores do próprio plugin. Os outros plugins que escutam o desgaste são consultados quando a chamada termina, e então ela se desgasta. O que ainda estiver retido no fim vem depois. | `held`, o número, e `amount`, o que resta do desgaste, 0 para nenhum. |
| `view_distance` | Define a quantos chunks de distância ele os recebe, até o que o servidor envia. | `chunks`, ou 0 para tantos quanto o servidor. |
| `simulation_distance` | Define a quantos chunks do jogador o mundo avança, seja qual for a distância do servidor. | `chunks`, de 2 a 32, ou 0 para tantos quanto o servidor. |
| `save` | Salva o jogador agora. | |
| `commands` | Envia os comandos a ele de novo. | |
| `show_slots` | Diz na hora ao cliente dele o que há em slots do inventário, como o Paper faz quando um plugin os altera. O que mudou de verdade é enviado mais uma vez depois da chamada. Não faz nada para um plugin que não segue o Paper. | `slots`, um array de int: de 0 a 40, 41 para o corpo, 42 para a sela e -1 para o cursor. Com `open`, quem diz é o menu que ele tem aberto, e nada é enviado de novo. |
| `hide` | Esconde dele um jogador ou uma entidade, ou mostra de novo. Isso dura até o plugin sair, ou até quem está escondido sair ou ser descarregado. Com um nome em `by`, conta como de um plugin com esse nome e continua quando o seu plugin sai. Dá `changed`, se isso mudou o que ele vê. | `uuid`, `on` e talvez `by`. |
| `list` | Deixa um jogador fora da lista de jogadores dele, ou o põe nela. | `uuid` e `on`. |
| `tab_name`, `tab_order` | Define o nome dele na lista de jogadores, ou o lugar. | `name` ou `order`. |
| `display_name` | Define o nome com que o chat e outros plugins o mostram até ele sair, ou sem `name` volta a ser o dele. | `name`, e `end`, os códigos `§` com que um texto termina. |
| `tab_text` | Define o texto acima e abaixo da lista de jogadores dele até ele sair, um só para todos os plugins. Se faltar um dos dois, esse some, ou fica com `keep` em 1, e um compound vazio o remove. Com `again` ele só é enviado mais uma vez, se foi definido exatamente esse número de vezes. Retorna `count`, quantas vezes foi definido. | `header` e `footer`, `keep` e `again`. |
| `transfer` | Envia o jogador a outro servidor. | `host` e `port`. |
| `store_cookie` | Deixa bytes no cliente dele. | `key` e `value`, até 5120 bytes. |
| `completions` | Muda o que o chat completa para ele. | `action`, 0 adicionar, 1 remover e 2 definir, e `words`. |
| `add_pack`, `remove_pack` | Oferece um pacote de recursos ou remove um. | `id`, `url`, `hash`, `required` e `prompt`. Sem `id`, todos saem. |

Estas são para os jogadores que um plugin criou com `player_add`, que [não têm cliente](players.md#players-without-a-client). `bad_argument` para qualquer outro jogador. Todas, menos `leave`, são feitas quando a chamada termina, na ordem com o que mais ela pede a eles, então os plugins recebem os eventos do que acontece.

| Ação | Faz | Recebe |
| --- | --- | --- |
| `tick` | Um tick do jogador, o que a conexão de um cliente dá aos outros: ele se move, respira, come e sofre dano. Ele espera enquanto o chunk em que está não estiver carregado. | As teclas que ele segura: `forward` e `sideways`, floats de -1 a 1, com a esquerda acima de 0, e `jump`, 0 ou 1. |
| `place` | O jogador está em outro lugar do seu mundo, ou virado para outro lado, e continua se movendo como antes. Sem evento. | `at`, três doubles, `yaw` e `pitch`. O que fica de fora não muda. |
| `options` | O que um cliente diria de si mesmo. Os chunks que ele mantém carregados dependem de `view_distance`, 2 até você definir outro valor, e da distância do servidor. Uma mudança dispara `"client_options"`. | `locale`, `view_distance`, `chat_visibility`: `full`, `system` ou `hidden`, `chat_colors`, `skin_parts`, um bit para cada, `main_hand`: `left` ou `right`, `text_filtering`, `server_listing` e `particles`: `all`, `decreased` ou `minimal`. O que fica de fora não muda. |
| `click` | Um clique ou uma tecla, como se viesse do cliente dele: as mesmas regras e os mesmos eventos. Um cliente tenta as duas mãos no que está apontando, e depois sem alvo, até que uma faça algo. Peça todas nessa ordem, e as que vêm depois da primeira que faz algo são deixadas de fora. | `do`: `use_block`, `use_item`, `use_entity`, `attack`, `punch` para o gesto que acompanha, `dig` para começar em um bloco, `stop_digging`, `dug` quando ele quebra, `release` para soltar o item em uso, como um arco, `stop_using`, `swap_hands`, `drop`, `drop_all`, `stab`, ou `loaded`, já que sem ele nada mais conta nos três primeiros segundos. `pos` e `face` para um bloco, `cursor`, o ponto clicado, a partir do canto do bloco ou dos pés da entidade, `entity`, e `hand`, 1 para a outra mão. |
| `leave` | O jogador sai e é salvo. Nada é dito no chat, embora `"player_quit"` tenha a mensagem. A chamada não o encontra mais, e o evento vem no próximo tick. | |

E estas só mudam o que o cliente de um jogador mostra, até o servidor enviar de novo o que é real:

| Ação | O que mostra | O que aceita |
| --- | --- | --- |
| `show_block`, `show_blocks` | Outros blocos. | `pos` e `state`, ou `blocks`, um array de int com `x`, `y`, `z` e estado de cada um. |
| `show_tile` | Outros dados em uma entidade de bloco. | `pos`, `type` e `data`. |
| `show_sign` | O editor de uma placa que não precisa existir. O que ele escreve volta como `"sign_written"`. | `pos`, e `front`, 0 para o verso. |
| `show_crack` | Um bloco sendo quebrado. | `pos`, `id`, um número para cada bloco mostrado, e `stage`, de 0 a 9. |
| `show_level_event` | Um evento de nível. | `pos`, `event` e `data`, ou `record`, o item do disco cuja música um evento usa. |
| `show_map` | O que está em um mapa. | `map`, `scale`, `locked`, `icons`, cada um com `type`, `x`, `y`, `rotation` e talvez `name`, e `x`, `y`, `width`, `height` e `colors`, a parte da imagem que muda. |
| `show_experience` | Outra barra de experiência. | `progress`, `level` e `total`. |
| `show_health` | Outros corações e outra comida, ou os dele de novo. | `health`, `food` e `saturation`. |
| `health_scale` | A vida cheia como tantos pontos, dois por coração, até ele sair. | `scale` e `on`. |
| `compass` | Outro lugar para onde as bússolas apontam. | `pos`, `dimension` e `yaw`. |
| `show_effect` | Um efeito, ou nenhum com `gone`. | `entity`, `id`, `amplifier`, `duration` e `flags`. |
| `show_event`, `show_hurt` | Um evento de entidade ou o tranco do dano. | `entity`, e `event` ou `yaw`. |
| `show_sound` | Um som que acompanha uma entidade. | `entity`, `sound`, o ID, e se quiser `category`, numerada como em `player_sound`, `volume`, `pitch` e `seed`. Com `at`, três números, ele fica naquele lugar. |
| `show_equipment` | O que uma entidade segura e veste. | `entity` e `slots`, um composto de itens. |
| `stop_sound` | Para sons. | `sound` e `category`. |
| `game_event` | Um evento de jogo, como a chuva. | `event` e `param`. |

`world_act` tem duas que fazem algo: `explode`, com `at`, `power`, até 128, `fire`, `breaks`, 0 para não mexer nos blocos, e `source`. Sem `source`, todos os blocos que ela quebra soltam algo. Com um, decidem as regras do jogo da TNT ou das criaturas, e a explosão não o fere, a menos que `hurts_source` seja 1. A outra, `save`, salva todos os mundos como `save-all flush`, e os arquivos estão completos quando a chamada termina. `forget_uuid`, com o `name` de um mundo que não está aberto, remove o UUID que o Paper guardou na pasta dele. Também precisa de `whole_world`. `put_player`, com `player`, um UUID, e `data`, tudo o que `get_saved` dá, salva isso para um jogador que não está online. Vem depois do que a saída dele ainda estiver salvando. O que o servidor guarda nesse arquivo para si mesmo, como itens que ainda precisa devolver, fica como está no arquivo. Falha com `conflict` se ele está online ou entrando, com `not_found` se nunca esteve aqui, e com `bad_argument` se os dados são de outro jogador ou se um login não conseguiria lê-los. Também precisa de `player_admin`.

### Consultas {#looks}

Uma ação cujo nome começa com `get_` só olha e responde com o que encontrou, também no handler de um evento. Para um plugin nativo elas retornam `wrong_phase`.

| Consulta | O que responde | O que aceita |
| --- | --- | --- |
| `get_data` | Os dados salvos da entidade. | `keys`, uma lista, para receber só essas. |
| `get_state` | As palavras em [Estados](#states) que ela tem. | `of`, uma lista de palavras. |
| `get_synced` | `values`, um array de bytes para cada valor que os clientes têm dela: o ID, 1 se não for o valor padrão ou 0, e depois o ID do serializador e o valor como vão em `set_entity_data`. | |
| `get_sight_range` | De que distância é vista, em blocos: `blocks` por si só, e `reach` contando o que está montado nela. Vazio se ainda não é rastreada. | |
| `get_path` | O caminho que um mob segue, ou o que ele encontraria: `nodes`, um array de inteiros com `x`, `y` e `z` de cada ponto, `next`, o ponto para onde ele anda, e `reached`, se termina lá. Vazio se não houver nenhum. | `to` e `reach`, a quantos blocos já é perto o bastante. |
| `get_goals` | `goals`, um compound para cada objetivo de um mob: `name`, ou `id` para um do próprio plugin, `priority`, `controls` e `running`. `targets` diz se ele escolhe quem o mob persegue. Ao lado deles, `chooses`, se os objetivos começam e param no próximo tick, o que fazem um tick sim, outro não. | |
| `get_dig` | De um sniffer: `can`, se ele pode cavar onde está, ou `at`, um bloco em que poderia cavar, outro a cada vez e ausente se não encontrar nenhum. | `finds`, 1 para `at`. |
| `get_memory` | `value`, o que o cérebro de um mob lembra com um nome, ausente se não for nada. | `name`. |
| `get_combat` | O combate em que um jogador ou um mob está. `entries` são os seus danos, do mais antigo ao mais novo: `type`, um tipo de dano, `cause` e `direct`, os UUIDs de quem o causou e do que acertou, `amount`, `distance`, quanto tinha caído, e `fall`, de onde caiu: `generic`, `ladder`, `vines`, `weeping_vines`, `twisting_vines`, `scaffolding`, `other_climbable` ou `water`. `significant` é o lugar da pior queda entre eles, `hurting` e `fighting` se o combate continua, e se é com alguém, `duration`, há quantos ticks dura, `last`, que idade tinha no último dano, e `falling`, de onde cairia agora. | `message`, para receber também a `message` que a morte teria agora. |
| `get_reward` | `experience`, o que um mob soltaria agora. Parte é sorteada a cada vez. | |
| `get_hangs` | 1, ou 0 se um quadro ou uma moldura cairia com isto mudado. | `Facing` para uma moldura, `facing` ou `variant` para um quadro, como cada um os salva. |
| `get_viewers` | `viewers`, os UUIDs dos jogadores cujos clientes a têm, e `by_default`. | |
| `get_guards` | `guards`, o que cada tipo de proteção tiraria de um dano. | `type` e `amount`. |
| `get_sees` | 1, ou 0 onde um plugin esconde algo do jogador. | `uuid`. |
| `get_client` | O que o servidor sabe do cliente do jogador, como `brand`, `address`, `input` e `idle_ms`. `loaded` é 1 quando ele já tem o mundo ao redor. `made` está lá, como 1, para um jogador criado por um plugin, que não tem cliente. `display_name` e `display_end` estão lá enquanto um plugin o chama de outra forma, e com `only` como `display_name` ele responde só esses dois. `header` e `footer` são os textos da lista de jogadores dele e `tab_count` quantas vezes foram definidos, e com `only` como `tab_text` ele responde só esses. | `only`. |
| `get_respawn` | Onde a cama ou a âncora fariam o jogador renascer: `dimension`, `at`, `yaw` e `pitch`. | |
| `get_break` | O que impediria o jogador de quebrar um bloco, cada item com 1 e só quando se aplica: `refused`, que o que ele segura não consegue no modo criativo, como uma espada, `stays`, que só mestres de jogo podem, e `barred`, o modo de jogo em que ele está. Com `xp`, também quanta experiência o bloco dá, `xp`, descoberta por um teste quando nada o impede, o bloco pode dar alguma e o servidor não está no meio de um passo. Com `drops`, em um `"block_break"`, também o que o bloco do evento dá agora, `drops`, se o jogador já segura outra coisa, como quando outras quebras dentro desse evento gastaram a ferramenta. | `pos`, e `xp` e `drops`, 0 ou 1. |
| `get_stat`, `get_cooldown` | `count` ou `ticks`. | `kind` e `value`, ou `group`. |

E de um mundo, com `world_act`:

| Consulta | O que responde | O que aceita |
| --- | --- | --- |
| `get_ray` | O primeiro bloco que uma linha encontra: `at`, `block` e `face`. | `from`, `to`, `solid`, 1 para só o que impede a passagem, e `fluids`, 1 para fontes e 2 para qualquer um. |
| `get_near` | `entities`, os handles do que está em uma caixa, e `boxes`, seis double para cada um. | `box`, seis double. |
| `get_structure` | O ID da estrutura mais próxima, `found`, e onde ela está, `at`, ou nada. | `pos`, `of`, uma lista de IDs de estruturas, `radius`, até quantas das casas em que ela é colocada procurar, 100 se faltar, e `unexplored`, 1 para uma a que nenhum mapa de explorador levou ainda. |
| `get_biome` | O ID do bioma mais próximo, `found`, e onde ele está, `at`, ou nada. | `pos`, `of`, uma lista de IDs de biomas, `radius` em blocos, e os passos da busca, `across` e `up`, 32 e 64 se faltarem. |
| `get_biome` com `natural` | O que o próprio gerador do mundo diz, seja o que for que os chunks tenham: `found`, o ID do bioma de um lugar com `biome` ou uma lista de todos os que ele pode criar com `all`, ou `climate`, a temperatura, umidade, continentalidade, erosão, profundidade e estranheza de um lugar em décimos de milésimo. Com `block` é como um bloco é sem que o chunk dele seja carregado: o bioma como `found`, onde começa a célula de quatro blocos que tem esse bioma como `at`, `temperature` e `downfall`, e a luz do céu, `light`. | `natural`, um de `biome`, `all`, `climate` e `block`, `pos` para um lugar e, com `block`, também `of`, uma lista com um ID de bioma, para ter o clima nesse bioma. |
| `get_poi` | Os tipos dos pontos de interesse em volta, `found`, e onde está cada um, `at`. | `pos`, `of`, uma lista de IDs de tipos, `radius` em blocos, no máximo 4096, e `taken`, 0 para os que têm lugar e 1 para os que alguém ocupa. |
| `get_attributes` | `attributes`, os atributos com que as entidades de um tipo começam, cada um com a sua base. | `of`, o ID do tipo. |
| `get_burn` | Quantos `ticks` um item queima como combustível, 0 se não queima. Um alto-forno ou um defumador o gasta mais rápido. | `item`, o item. |
| `get_left` | O que uma entidade era ao sair do mundo: o que salvava em `data`, sua `box`, a altura dos `eyes` e por quantos `ticks` esteve lá. Nada para uma que não foi guardada: o servidor guarda os últimos milhares sobre os quais um plugin perguntou, e só enquanto roda um plugin que segue o Paper. | `entity`, o identificador que ela tinha. |
| `get_synced_type` | `values`, o que os clientes têm de um mob de um tipo assim que é criado, como em `get_synced`. | `of`, o ID do tipo. |
| `get_path_type` | O que um lugar é para um mob que anda, `type`: o nome que o Minecraft lhe dá em minúsculas, como `walkable`. | `pos`. |
| `get_saved` | Os `data` salvos de um jogador, o `count` de uma estatística, ou quando ele chegou pela primeira vez, saiu da vez anterior, entrou pela última vez e foi visto pela última vez. Ele não precisa estar conectado. Com `stored` 1, `data` é, também para quem está online, o que está no arquivo dele, com o que ainda estiver sendo salvo, e não o que ele tem agora. | `uuid`, e `kind` e `value`, ou `times`. |
| `get_player_entity` | O `entity` de um jogador. Ao contrário de `player_entity`, responde também por quem morreu e ainda não renasceu, cujos atributos e dados ainda podem ser lidos. | `player`. |

### Estados {#states}

A ação `state` muda estas palavras e a consulta `get_state` as lê. Elas não são salvas, exceto `aware`, `burns_in_day`, `goes_in_peaceful`, `most_air`, `freeze_locked`, `friction`, `ticks_itself`, `stays_invisible`: depois que uma delas é mudada, a entidade é salva com ela, com o nome que o Paper lhe dá, como `Bukkit.Aware`. Uma palavra que a entidade não tem é ignorada, e a consulta a deixa de fora. Um jogador que renasce mantém `most_air`, `freeze_locked`, `collides`, `most_no_damage_ticks`, `affects_spawning`, `flying_fall_damage`, `stays_invisible`.

Sim ou não é 1 ou 0. Outra entidade é o seu handle na ação, ou 0 para nenhuma, e o seu UUID na consulta, que deixa a palavra de fora quando não há nenhuma.

| Para | Palavras |
| --- | --- |
| Jogadores | `ticks`, há quanto tempo estão aqui. `exp_ticks`, quanto falta para poderem pegar experiência de novo. `affects_spawning`, 0 para que nada surja por causa deles. `flying_fall_damage`, 1 para que quedas os machuquem mesmo que possam voar, -1 até um plugin definir. `floating_ticks`, há quanto tempo estão suspensos no ar, o que os desconecta. `full_regen_every`, quantos ticks passam entre uma cura e outra de quem está com a fome cheia, normalmente 10, `regen_every`, o mesmo para quem não está totalmente cheio, normalmente 80, e `starve_every`, quantos até a fome machucar de novo, normalmente 80. `hurt_yaw`, de que lado veio o último golpe, em graus a partir de onde olhavam. Só para ler: `view_chunks`, o que `view_distance` definiu, e `simulation_chunks`, o que `simulation_distance` definiu. `sent_chunks`, também só para ler, são os chunks que o cliente deles tem, cada um como `z << 32 \| (x & 0xffffffff)`. |
| Jogadores, mobs, suportes de armaduras | `most_air`, por quantos ticks prende a respiração. `collides`, 0 para que outros não a empurrem e os projéteis a atravessem. `most_no_damage_ticks`, em quanto `no_damage_ticks` começa depois de um golpe, normalmente 20. `pose_locked` e `freeze_locked`, 1 para manter a pose, ou o quanto está congelada, como está. `stays_invisible`, 1 para que continue invisível, não importa o que digam seus efeitos e modo de jogo, depois que `invisible` a deixou assim. Só para mudar: `stance`, o número da pose. `exempt`, uma lista de UUIDs para os quais `collides` vale ao contrário. Só para ler: `slots`, quais espaços de equipamento pode usar agora mesmo, somados: mão principal 1, mão secundária 2, pés 4, pernas 8, peito 16, cabeça 32, corpo 64, sela 128. |
| Todas menos jogadores | `ticks`, há quanto tempo ela vive. `saved`, 0 para deixá-la fora do salvamento do mundo. `no_physics`, 1 para que atravesse blocos. `incendiary`, se a explosão deixa fogo, ausente até um plugin definir. `blast_power`, a força da explosão de uma bola de fogo ou de um crânio de Wither, ausente até um plugin definir. `shot_from`, o ejetor de onde ela saiu, um int array de três. `size`, a largura e a altura dela, dois floats, que valem até mudar algo nela que decide o tamanho; uma lista vazia devolve o tamanho normal. Só para ler: `controller`, quem a conduz, `can_be_shot`, se um projétil pode acertá-la, e `lets_through`, se uma bola de fogo a atravessa mesmo assim. `ticks_itself`, 0 para que o servidor não dê ticks a ela: ela fica como está até um plugin mudá-la. `step_height`, que altura ela sobe num passo, o que os seres vivos têm pelo atributo. `friction`, 0 para que nem o ar nem o chão a freiem, 1 para que sempre o façam, -1 como é da espécie dela. Um item só mantém a velocidade horizontal, e um carrinho não a segue. `needs_sync`, 1 para que neste tick os clientes saibam como ela se move. Só para consultar: `was_at`, onde ela estava quando seu último tick começou, três doubles, e `collided`, no que ela bateu então, somado: 1 para uma parede, 2 para algo acima ou abaixo dela, 4 para o chão. Também só para consultar: `depths`, a que profundidade ela está na água e na lava, dois doubles, e `was_in_snow`, se ela estava em neve fofa no tick anterior. |
| Criaturas | Só para ler: `seats`, onde ficam os que a montam antes de ela virar, uma lista de três doubles para cada um. `moves_to`, para onde ela vai em linha reta e a que velocidade, quatro doubles, ou uma lista vazia para parar. `operation`, 0 enquanto espera, 1 a caminho de lá, 2 enquanto anda de lado e 3 enquanto pula para um bloco. `behaviors`, se o cérebro dela tem algo a fazer, 0 para tirar tudo. Só para mudar: `behaving`, 0 para encerrar o que o cérebro dela está fazendo, até pensar de novo, `path_next`, para qual nó do caminho ela vai agora, `strafes`, quanto ela anda para a frente e para o lado, dois floats, e `jumps`, 1 para fazê-la pular. Só para ler: `moves` e `looks`, se ela está indo em linha reta e se olha para algum lugar, e `looks_to`, para onde. |
| Mobs, suportes de armaduras | `arrow_ticks` e `stinger_ticks`, quanto falta para a próxima cair. `body_yaw` e `head_yaw`, para onde o corpo e a cabeça estão virados. `uses_portals`, 0 para mantê-la fora de portais. `riptiding`, se ela gira como a Correnteza faz, a de um jogador também. `forwards`, `sideways` e `upwards`, como ela se dirige, e `speed`, a que velocidade vai para lá. `travels`, 0 para que ela se dirija mas não se mova sozinha, para um plugin que a move com `travel`. `hurt_ticks`, por quanto tempo ela ainda parece ferida. `steps_heard`, 0 para silenciar os passos. Só para mudar: `step_sound`, um som para os passos. Só para ler: `steps`, quantos passos silenciosos ela deu. `fire_immune` e `fall_immune`, se o fogo e as quedas não fazem nada a ela. `jumps_itself`, 0 para que ela não saia do chão quando pularia, para um plugin que a faz pular com `jump`, e `jumps_tried`, só para ler, quantas vezes ela teria pulado. `eyes_in_water` e `dismounts_underwater`, se os olhos dela contam como debaixo d'água e se quem a monta precisa descer ali: 1, 0 ou -1 para o normal. Só para mudar: `shown_as`, o tipo que ela parece ser para os jogadores que passarem a vê-la dali em diante, ou texto vazio para o dela. Uma que surge com `CalciteShownAs` nos dados já começa assim. Só para consultar: `swims_from`, que profundidade um fluido precisa ter para que ela nade em vez de andar, um double, e nos mobs `head_turn`, quanto a cabeça gira em relação ao corpo, em graus. |
| Mobs | `aware`, 0 para que não faça nada por conta própria, embora ainda caia e possa ser empurrado. `turns_body`, `moves_itself` e `looks_itself`, 0 para deixar com o plugin como o corpo dele gira, como ele se move e para onde olha, o que ele faz com `run`. `aggressive`, se parece pronto para atacar. `idle_ticks`, há quanto tempo está sem um jogador por perto, depois do que pode desaparecer. `burns_in_day`, se a luz do dia o queima. `raid_ticks_outside`, há quanto tempo está longe da sua invasão. Só para ler: `stays_in_peaceful`, e `sunlight`, a chance de o sol queimá-la num tick, se fosse das que queimam. `eye_light`, também só para ler, quanta luz há na altura dos olhos, de 0 a 1, e sempre 1 em alguns poucos tipos. `floats`, `opens_doors` e `passes_doors`, se os caminhos passam por água, portas fechadas e portas abertas. `path_reach`, até que distância seus caminhos são procurados no mínimo, em blocos, quando é mais que o alcance de perseguição. `goes_in_peaceful`, se ele deixa o mundo no pacífico, -1 para como o tipo dele faz. Só para mudar: `ambient_sound`, `hurt_sound` e `death_sound`, os IDs de sons no lugar dos dele, ou um texto vazio para nenhum. `synced`, uma lista de valores como os de `get_synced`, para os próprios da espécie a partir do 8, menos a vida, mas não um que indique outra coisa, como uma variante ou um item. |
| Cavalos e parecidos | `rearing`. `most_temper`, até onde vai o temperamento, 100 ou 30 para uma lhama. |
| Lhamas | `caravan_head` e `caravan_tail`, quem ela segue e quem a segue. |
| Porcos, lavagantes | `boost_ticks`, quanto dura a arrancada, e `boosted_ticks`, quanto dela já passou. Um lavagante tem `shivering` também. |
| Lobos | `interested`, se inclina a cabeça. Só para ler: `wet`. |
| Raposas | `interested`, `pouncing`, `faceplanted` e `defending`. |
| Gatos | `lying` e `head_up`. |
| Camelos, camelos husk | `sitting`, 1 para sentar e 0 para levantar, na hora. |
| Lobos, gatos, papagaios, náutilos | `tame`, seja quem for o dono. Sem dono, não é salvo. |
| Pandas | `sitting`, `on_back`, `rolling` e `sneezing`. `unhappy`, `sneeze` e `eating`, em ticks. Só para ler: `thunder`, se tem medo de uma tempestade. |
| Aldeões, vendedores ambulantes | `unhappy`, por quantos ticks balança a cabeça. |
| Allays | `dancing` e `can_duplicate`. `keeps_dancing`, 1 para continuar dançando sem jukebox. `jukebox`, onde está a jukebox com a qual dança, um array de int de três. |
| Mobs que podem ser tosquiados | Só para ler: `shearable`, se há algo para tosquiar agora mesmo. |
| Slimes, cubos de magma, cubos de enxofre | `wanders`, 0 para ficar onde está enquanto não persegue ninguém. |
| Vendedores ambulantes | `drinks_potions` e `drinks_milk`, 0 para que não as beba. |
| Tatus | `pose`: 0 parado, 1 se enrolando, 2 assustado, 3 se desenrolando. |
| Farejadores | `pose`: 0 parado, 1 feliz, 2 sentindo o cheiro, 3 farejando, 4 procurando, 5 cavando, 6 se levantando. |
| Golens de cobre | `pose`: 0 parado, 1 pegando um item, 2 sem achar nenhum, 3 deixando um item, 4 sem deixar nenhum. |
| Axolotes | `playing_dead`. |
| Morcegos | `flies_to`, um array de int de três. |
| Abelhas | `rolling`, e `sting_ticks`, há quanto tempo picou. `keeps_rolling`, 1 ou 0 para que ela role ou não, -1 para deixar por conta da abelha. |
| Cubos de enxofre | Só para olhar: `can_explode`, se ele carrega algo que explode e ainda não está aceso. |
| Phantoms | Só para olhar: `came_for`, o UUID do jogador por quem veio por conta própria. |
| Bacalhaus, salmões, peixes tropicais | Só para olhar: `school_size` e `school_most`, quantos há no cardume e quantos cabem, e `school_leader`, atrás de quem nada. |
| Camelos | `dashing`. |
| Golfinhos | `treasure`, um array de int de três. |
| Sapos | `tongue_target`, quem a língua está buscando. |
| Papagaios | Só para ler: `ride_ticks`, há quanto tempo está fora de um ombro. |
| Ursos polares | `standing`. |
| Tartarugas | `laying`. Só para ler: `going_home`. |
| Creakings | `active`. |
| Creepers | `swell`, quão perto está de explodir: 0 nada, 30 no ponto. `igniter`, o UUID de quem o acendeu, como é salvo. |
| Endermans | `screaming` e `stared_at`. |
| Ghasts, vexes | `charging`. |
| Guardiões | `moving`, e `beam_target`, em quem está o raio. `beam_ticks`, quanto falta para o raio causar dano, de -10 a 80, ou 60 em um guardião ancião. |
| Piglins | `charging_crossbow` e `dancing`. `barter_items` e `loved_items`, listas de IDs de itens pelos quais troca e que procura além dos do jogo, salvas com ele. Só para mudar: `dance_ticks`, por quanto tempo dança a partir de agora. |
| Zumbis | `drowning`, se treme enquanto vira um afogado. |
| Invasores | `celebrating`. |
| Invocadores, ilusionistas | `spell`: 0 nenhum, 1 vexes, 2 presas, 3 wololo, 4 desaparecer, 5 cegueira. Um invocador tem `wololo` também, a ovelha que quer deixar vermelha. |
| Bruxas | `drinking`, e `using_ticks`, quanto falta para a poção acabar. |
| Withers | `head_0`, `head_1` e `head_2`, quem cada cabeça persegue, primeiro a do meio. `boss_bar`, um composto com a sua barra de chefe, como a que as `raids` de um mundo têm, também com `add` e `remove`. Só para ler: `head_turns`, para onde olham as duas cabeças laterais e depois quanto para baixo, quatro floats. |
| Dragões do End | `podium`, o bloco em volta do qual voa e onde pousa, um int array de três, 0, 0, 0 se nenhum plugin o mudou. Só para ler: `parts`, uma lista com o `id`, `uuid`, `pos`, `width` e `height` de cada parte do corpo, e `gone`. |
| Suportes de armaduras | `moves`, 0 para mantê-lo onde está. `ticks_itself`, 0 para que nada aconteça com ele. |
| Itens | `mob_pickup`, 0 para que mobs não o peguem. |
| Blocos caindo | `expires`, 0 para que caia pelo tempo que for preciso. |
| Displays de bloco, item e texto | `start_interpolation`, os ticks até começar a se mover, que nunca são salvos. Somente leitura: mude com `start_interpolation` nos dados. |
| Carrinhos de mina | `damage`, quão perto está de quebrar. `max_speed`, em blocos por tick. `slows_empty`, se freia quando não leva ninguém. `in_air` e `derailed`, três double pelos quais a velocidade é multiplicada a cada tick no ar e fora dos trilhos. |
| Barcos | Só para ler: `status`: 0 na água, 1 debaixo dela, 2 debaixo de água corrente, 3 em terra, 4 no ar. |
| Anzóis | `hooked`, quem ele fisgou. `wait_ticks`, quanto falta para vir um peixe, e `bite_ticks`, para ele morder. `least_wait`, `most_wait`, `least_bite` e `most_bite`, de onde esses são sorteados. `least_angle` e `most_angle`, de onde o peixe vem. `lures`, `sky` e `rain`, 0 para não contar o que Isca, um céu coberto e a chuva fazem com a espera. Só para ler: `hook_state`, 0 voando, 1 fisgado, 2 boiando, e `bites` e `open_water` e `angler`, o UUID de quem o lançou. `most_distance`, a quantos blocos de quem o lançou ele pode estar, normalmente 32. |
| Foguetes de fogos de artifício | `attached`, quem ele puxa junto. |
| Raios | `visual_only`, `flashes`, quantos restam, `bolt_ticks`, quanto este dura, e `cause`, o jogador que o invocou. |
| Olhos de ender | `eye_ticks`, há quanto tempo voa. `drops_item`, se cai como item. `target_at`, três double, para onde voa. |
| Tridentes | `loyalty` e `glint`. |

## Ordens a mobs {#mob-orders}

Um plugin pode dizer a um mob o que fazer sem substituir a IA dele. `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target` e `mob_attack` funcionam em qualquer mob da região a partir de eventos, tarefas e comandos, com a capacidade `providers`, em servidores a partir da 1.45. Este plugin manda golens de ferro atrás de um jogador que ataca outro:

```calx
import calcite.{AbiError, BlockBox, Entity, RegionCtx, RegistryEntry, World}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "golemguard", name: "Golem guard", version: "0.1.0", api: "1.45")
pub struct GolemGuard {
    attacked: Attacked
}

const PLAYER: u32 = 128

// Iron golems within 16 blocks go after a player who hits another player. Ones a player built don't.
@on("player_attack_entity")
pub fn attacked(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let hit = e.get<i64>("entity") else return
    let victim = try ctx.entity_snapshot(Entity { raw: u64.wrap(hit) })
    if victim.flags & PLAYER == 0 { return }
    let world = World { raw: (try ctx.player_location(player)).world }
    let (x, y, z) = (i32.saturate(victim.x), i32.saturate(victim.y), i32.saturate(victim.z))
    let box = BlockBox { min_x: x - 16, min_y: y - 16, min_z: z - 16, max_x: x + 16, max_y: y + 16, max_z: z + 16 }
    for near in try ctx.entities_in_box(world, box) {
        if near.flags & PLAYER != 0 or try ctx.id_name(RegistryEntry { raw: near.kind }) != "minecraft:iron_golem" { continue }
        try ctx.mob_set_target(Entity { raw: near.entity }, some(try ctx.player_entity(player)))
    }
}
```

O mob cumpre uma ordem uma vez, na próxima vez que pensa. As metas ou o Brain dele continuam rodando e podem mudar o caminho ou o alvo depois disso, então repita a ordem para mantê-la. Vale a última ordem de cada tipo. Se um [provedor `"mob_ai"`](providers.md#mob-ai) substitui ou encapsula o tipo, o que o `act` dele ordena vem antes de uma ordem do mesmo tipo dada aqui.

Uma ordem é descartada se o mob não pensa no próximo turno dele, como com `NoAI`, ou se o chunk dele não processa entidades. Ela espera enquanto `/tick freeze` está ativo. O que não é um mob retorna `unsupported`, assim como um dragão do End e um manequim. Um mob de outra região retorna `out_of_region`. Os alvos que um mob assume e o que `mob_attack` pode golpear são os mesmos da [IA de mobs](providers.md#mob-ai).

## Equipamento de criaturas {#mob-equipment}

`WornEquipment.read` lê o equipamento de uma entidade viva que não seja jogador, inclusive suporte de armaduras ou manequim. Use `live` na instância live. Os itens são cópias independentes. `ItemEquipment.read` inclui as alterações na pilha. Use `ItemEquipment.defaults(ctx, id)` para um item novo. Sem preferência, `preferred_slot()` escolhe a mão principal. O exemplo conta os modificadores correspondentes, inclusive os ocultos. A contagem não indica os pontos de armadura. A lista também mostra modificadores que não terão efeito: um posterior com o mesmo atributo e ID substitui o anterior, e um item quebrado não aplica nenhum.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.equipment.{ItemEquipment, Slot, WornEquipment}

pub fn boot_modifiers(ctx: RegionCtx, entity: Entity) -> usize ! AbiError {
    let gear = try WornEquipment.read(ctx, entity)
    let boots = try gear.item(ctx, Slot.Feet) else return 0
    let stats = try ItemEquipment.read(ctx, boots)
    return stats.for_attribute("minecraft:armor", some(Slot.Feet)).len()
}
```

Use `ModifierEdits` para alterar vários modificadores em uma cópia independente do tipo `ItemEdit`. Este exemplo remove um bônus de armadura antigo, se houver, e acrescenta um ponto de armadura no espaço dos pés. A edição falha se `trail:boots` já existir para `armor`. Para mudar o inventário, grave o item de volta em uma etapa separada.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.equipment.{EquipmentModifier, ModifierDisplay, ModifierEdits}
import calcite.items.{ItemEdit, Modifier}

pub fn upgrade_boot_bonus(ctx: RegionCtx, item: mut ItemEdit) -> bool ! AbiError {
    let bonus = Modifier { attribute: "armor", id: "trail:boots", amount: 1.0, slot: "feet" }
    let edits = ModifierEdits {
        remove: [(String("armor"), String("trail:old_boots"))],
        insert: [EquipmentModifier { modifier: bonus, display: ModifierDisplay.Default }],
    }
    return try edits.apply(ctx, mut item)
}
```

O atributo e o ID do modificador formam um par que identifica cada entrada. Nomes sem namespace ou iniciados por `:` usam `minecraft`. Um ID pode aparecer em atributos diferentes. `insert` acrescenta as entradas ao final na ordem indicada. `update` exige um par existente e altera a quantidade, a operação e o espaço de equipamento, preservando a exibição e a posição na lista. `ItemEdit.modifier` continua permitindo adicionar ou atualizar uma entrada.

`remove` recebe pares. `remove_slots` remove por inteiro cada entrada que se aplica a algum dos espaços selecionados. `any` abrange todos os espaços, `hand` as duas mãos e `armor` inclui o corpo e exclui a sela. As demais entradas mantêm a ordem. Edições individuais falham se houver pares duplicados, se uma entrada removida por espaço também for atualizada ou se houver um campo desconhecido em uma entrada pendente ou na sua exibição. Use `replace` sozinho para substituir a lista na ordem indicada, resolver duplicatas ou apagar todos os modificadores com `some([])`. As opções de exibição são `Default`, `Hidden` e `Override(Tag)` para texto personalizado com estilo opcional.

`apply` valida o item editado por inteiro antes de aplicar a mudança. Um erro mantém a edição original intacta. O retorno só é true quando a lista efetiva muda. Edições vazias, remoções sem correspondência e listas equivalentes retornam false e preservam os valores herdados e as alterações pendentes.

`MobEquipment.read(ctx, mob)` obtém uma captura do equipamento salvo da criatura e das chances básicas de ela soltá-lo. Use `RegionCtx` ou `ServerCtx` com `whole_world`. Os dados da entidade devem caber em 1 MiB. Jogadores, suportes de armadura e manequins não usam esse sorteio. `occupied()` lista os espaços ocupados na ordem do jogo, primeiro as mãos, depois a armadura dos pés à cabeça, a proteção do corpo e a sela. `item(ctx, slot)` retorna uma cópia independente do item ou `none`.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.equipment.{MobEquipment, Slot}

pub fn keep_sword(ctx: RegionCtx, mob: Entity) ! AbiError {
    var gear = try MobEquipment.read(ctx, mob)
    let hand = try gear.item(ctx, Slot.MainHand) else return
    if hand.item_id() != "minecraft:iron_sword" { return }
    try gear.set_drop_chance(Slot.MainHand, 2.0f32)
    try gear.apply(ctx)
}
```

Uma chance básica de `0` pula o sorteio normal de equipamento. Até `1` inclusive, a morte precisa ser atribuída a um jogador e o item pode sofrer danos. Acima de `1` não é preciso que um jogador dê o golpe e o dano original é preservado. Encantamentos, a maldição do desaparecimento e as regras de saque da criatura também podem afetar o resultado. Essa chance também determina se a criatura solta o item anterior ao pegar um melhor. Com `0`, o item anterior é destruído.

Use valores finitos e não negativos. `set_drop_chance(slot)` restaura o padrão de `0.085`. Vale a última edição de cada espaço. `apply(ctx)` coloca na fila uma única mesclagem com `world_write` apenas para as chances alteradas. Leia novamente em uma chamada posterior para ver o resultado. Em uma instância ao vivo, use `MobEquipment.live(ctx, mob)` e `apply_live(ctx)` para aplicar a alteração imediatamente.

As duas chamadas leem novamente os dados da criatura. Se o item, a quantidade ou os componentes de algum espaço editado tiverem mudado, toda a edição falha com `STATUS_CONFLICT`. Em uma região, o equipamento ainda pode mudar entre essa verificação e a execução da mesclagem na fila.

`EquipmentEdit.live(ctx, entity)` registra o mundo, o UUID, o tipo e o equipamento salvo de uma entidade viva que não seja jogador. Este exemplo equipa um guarda com capacete e espada de uma só vez.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.equipment.{EquipmentEdit, Slot}
import calcite.items.{new_item}

pub fn equip_guard(ctx: LiveCtx, guard: Entity) -> bool ! AbiError {
    var gear = try EquipmentEdit.live(ctx, guard)
    gear.set(Slot.Head, some(try new_item("minecraft:iron_helmet")))
    gear.set(Slot.MainHand, some(try new_item("minecraft:iron_sword")))
    return try gear.apply(ctx, true)
}
```

Use `set` para editar qualquer um dos oito espaços. Passe `none` para esvaziá-lo. `replace_armor` recebe um `ArmorContents` e substitui os quatro espaços dos pés à cabeça. `clear_armor()` esvazia esses quatro e `clear()` esvazia os oito.

`apply` (`live_equipment_apply`) confere se o mundo, o UUID e o tipo continuam iguais. Só compara os itens salvos nos espaços que você editou. Um conflito ou uma pilha incompatível gera um erro. Todas as mudanças entram em vigor juntas e de imediato ou nenhuma delas é aplicada. Retorna `true` se algo mudou e `false` se tudo já estava como solicitado.

Por padrão, `quiet` vale `false`. Passar `true` silencia apenas os sons de equipar itens que essa edição geraria. As regras normais dos comandos determinam o que cabe em cada espaço. A criatura pode não usar o item. As chances de ela soltá-lo permanecem iguais.

## Suportes de armaduras {#armor-stands}

`ArmorStand.read(ctx, stand)` retorna as seis rotações, incluindo os valores padrão diferentes de zero dos braços e das pernas, e os indicadores `small`, `arms`, `base_plate`, `visible` e `marker`. Use um `RegionCtx` ou um `ServerCtx` com `whole_world`. As alterações exigem `world_write`.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.armor_stands.{StandEdit, StandLock, StandRotation}
import calcite.equipment.{Slot}

pub fn raise_arm(ctx: RegionCtx, stand: Entity) ! AbiError {
    var edit = StandEdit { arms: some(true), right_arm: some(StandRotation { x: -75.0 }) }
    try edit.set_lock(Slot.MainHand, StandLock.RemoveOrReplace, true)
    try edit.apply(ctx, stand)
}
```

Informe valores finitos para os ângulos em graus. Cada parte que você definir receberá os três ângulos. Os eixos omitidos recebem o valor zero. As outras partes e os equipamentos permanecem como estavam. Use `edit.spawn(ctx, world, at)` para criar um suporte. Leia ou edite o suporte em uma chamada posterior. Voltas completas são descartadas, então 405 é lido como 45.

`state.locked(slot, lock)` verifica um bloqueio explícito de um espaço de mão ou armadura. `Disabled` ignora o espaço ao escolher onde colocar um item. `Add` impede o preenchimento de um espaço vazio e `RemoveOrReplace` protege um espaço ocupado. Braços ocultos e o modo de marcador também afetam a interação do jogador. Os comandos ainda podem alterar os equipamentos. Os ejetores verificam só `Disabled`, que não segura um item na mão principal: use `RemoveOrReplace` para isso. Passe `false` para `set_lock` para remover um bloqueio. Agrupe as mudanças de bloqueio em uma só edição porque elas são salvas no mesmo número. Uma segunda edição na mesma chamada parte dos bloqueios antigos e desfaz as mudanças de bloqueio da primeira.

## Tipos de entidade personalizados {#custom-entity-types}

Um tipo de entidade que um plugin [registra](registries.md) é criado por `entity_spawn`, e por `/summon` quando é `summonable`. A entidade dele tem uma posição, uma rotação, tags e o resto que toda entidade tem, no tamanho do tipo, que pode ser 0 por 0. Ela fica onde está, a menos que o tipo tenha um [callback `physics`](registries.md#callbacks), que a move a cada tick. Ao ser salva, ela mantém cada chave que o servidor não lê, como as do próprio plugin.

Um cliente que conhece o tipo personalizado pelo seu [remapeamento](raw-packets.md#registry-remapping) recebe esse tipo. Os demais recebem o `template` do vanilla em `add_entity`, ou não recebem a entidade se ele for omitido. Sem `modded_clients`, `width`, `height` e `eye_height` devem coincidir com os do modelo, ou o registro retorna `bad_argument`. Um slot de `data` dentro do modelo deve usar o mesmo serializador naquele índice; slots além do modelo não são enviados a clientes vanilla. Os salvamentos mantêm o ID do tipo personalizado.

### Criaturas {#mobs}

Um tipo cuja definição tem a chave `mob` é uma criatura: uma das do vanilla, com tipo, atributos e drops próprios. Ela anda, luta, se reproduz, recebe efeitos, usa armadura e é salva como a criatura em que se baseia.

```calx
import calcite.attrs.{entity, plugin}

@plugin(id: "brutes", name: "Brutes", version: "0.1.0")
pub struct Brutes {
    brute: Brute
}

@entity("brutes:brute")
pub struct Brute {
    pub mob: String = #"{base:'minecraft:zombie',attributes:{'minecraft:max_health':100.0d,'minecraft:scale':1.5d},experience:40,name:'Brute'}"#
}
```

`/summon brutes:brute` cria uma, e `entity_spawn` também. `mob` é da API 1.48. Um servidor mais antigo carrega o plugin mesmo assim, mas ignora `mob` e cria uma entidade comum. Se isso não servir para o seu plugin, verifique no carregamento se `ctx.abi_version()` é pelo menos `0x10030`, que é 1.48.

| Chave em `mob` | O que é |
| --- | --- |
| `base` | A criatura em que se baseia: `minecraft:zombie`, `minecraft:skeleton`, `minecraft:spider`, `minecraft:cow`, `minecraft:pig` ou, desde a API 1.51, `minecraft:sheep`, `minecraft:chicken`, `minecraft:wolf`, `minecraft:creeper`, `minecraft:enderman` ou `minecraft:iron_golem`. Desde a API 1.55, também `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex`, `minecraft:squid`, `minecraft:glow_squid`, `minecraft:dolphin` e `minecraft:guardian`. |
| `attributes` | Valores base por atributo (o padrão são os da base). Uma criatura começa com a vida cheia. `minecraft:scale` dá outro tamanho a ela, que os clientes vanilla mostram. Um atributo que nem a base nem uma meta de `goals` dá a ela, ou um valor fora do intervalo é recusado. |
| `experience` | O que ela dá ao ser morta por um jogador, até 1.000.000 (o padrão é o da base). |
| `name` | Como ela se chama quando um cliente não tem tradução para o tipo. |
| `goals` | O que ela faz: `'base'` (padrão), `'none'` ou uma [lista de metas](#goals-of-its-own). |
| `sounds` | Como ela soa: `ambient`, `hurt`, `death` e `step`, cada um o ID de um som ou `'none'` (o padrão são os da base), e `ambient_interval`, quantos ticks ela fica em silêncio no mínimo após um som ambiente. Um ID que não seja `minecraft:` é ouvido por jogadores cujo pacote de recursos o tenha. Desde a API 1.51. |
| `spawns` | Onde ela [surge sozinha](#spawning-by-itself) (por padrão, em lugar nenhum). Desde a API 1.53. |

Além de `mob`, um tipo assim aceita `callbacks` (só `interact`), `category`, `summonable`, os mesmos `width`, `height` e `eye_height` da base, e [`template` e `data`](#what-its-shown-as). Registrá-lo com outra chave, também dentro de `mob`, retorna `bad_argument`.

- **Pelo que ela é tomada:** pela sua base. Um golem de ferro ataca uma baseada em um zumbi, e um aldeão morto por ela pode virar um aldeão zumbi. Ela está em todas as tags de tipo de entidade em que a base está, e um pacote de dados pode adicioná-la a outras.
- **Seletores e predicados** usam o tipo dela: `@e[type=zombie]` não encontra uma baseada em um zumbi.
- **Metas, caminhos e IA:** [`goal_add`, `goal_remove`, `goal_move`](providers.md#mob-goals), [`path_malus_set`](providers.md#path-costs) e reivindicações de `"mob_ai"`, `"pathfinding"` e `"combat"` aceitam o ID dela, mas as de `"physics"` não. O tipo precisa ser registrado antes, então a parte dele vem antes das outras no seu plugin. O que muda na base não muda nela.
- **Quando um jogador a usa,** ela faz o que a base faz, a menos que o [callback `interact`](registries.md#callbacks) dela trate o uso. Um clique pode chamá-lo para a mão principal e depois para a secundária, então confira `hand`.
- **Os drops** vêm da tabela de saque `<namespace>:entities/<path>` quando o pacote de dados do plugin ou do mundo a tem; senão, da tabela da base.
- **Ela continua sendo o que é.** Água, neve fofa e raios não a transformam em outra criatura, ela não chama reforços e não surge montada em outra criatura. Só se reproduz com as do próprio tipo.
- **Os limites de criaturas** a contam na sua `category` (o padrão é a da base). Ela só surge sozinha onde [`spawns`](#spawning-by-itself) diz.
- **Os clientes** veem o [`template`](#what-its-shown-as) dela (o padrão é a base), a menos que conheçam o tipo pelo remapeamento.

As chamadas e reivindicações que aceitam o ID dela e o callback `interact` chegaram na API 1.49.

Os atributos são salvos com cada criatura, então uma definição alterada só vale para as criadas depois.

### Metas próprias {#goals-of-its-own}

`goals` pode listar metas do vanilla. A criatura passa a ter essas e nenhuma da base:

```calx
@entity("brutes:bull")
pub struct Bull {
    pub mob: String = #"{base:'minecraft:cow',goals:[
        {goal:'FloatGoal',priority:0},
        {goal:'MeleeAttackGoal',priority:1,speed:1.5d},
        {goal:'WaterAvoidingRandomStrollGoal',priority:5},
        {goal:'HurtByTargetGoal',priority:1},
        {goal:'NearestAttackableTargetGoal',priority:2}
    ]}"#
}
```

Cada uma leva uma `priority` de 0 a 1.000, a menor primeiro, e estas chaves:

| Meta | Chaves e valores padrão |
| --- | --- |
| `FloatGoal`, `RandomLookAroundGoal` | Nenhuma. Sem `FloatGoal` a criatura afunda. |
| `WaterAvoidingRandomStrollGoal` | `speed` 1; `chance` 0.001, com que frequência ela vai a qualquer lugar em vez de um em terra |
| `LookAtPlayerGoal` | `distance` 8; `chance` 0.02 |
| `PanicGoal` | `speed` 1.25 |
| `MeleeAttackGoal` | `speed` 1; `follow_unseen` false. Dá a ela `minecraft:attack_damage`, 2 se a base não tiver. Não com base em creeper, cujos golpes não fazem nada. |
| `AvoidEntityGoal` | `target` `minecraft:player`; `distance` 6; `speed` 1; `near_speed` 1.2, a velocidade a menos de 7 blocos |
| `TemptGoal` | `items`, uma tag do que as criaturas do vanilla seguem ou comem, como `#minecraft:wolf_food` (o padrão é o que a base come, se for um animal); `speed` 1.2. Dá a ela `minecraft:tempt_range`, 10 se a base não tiver. |
| `BreedGoal` | `speed` 1. Só com base em vaca, porco, ovelha, galinha ou lobo. |
| `FollowParentGoal` | `speed` 1.1. Só com base em vaca, porco, ovelha, galinha ou lobo. |
| `HurtByTargetGoal` | `alert` false, se outras do mesmo tipo ajudam |
| `NearestAttackableTargetGoal` | `target` `minecraft:player`; `interval` 10; `must_see` true |

`target` é `minecraft:player` ou uma das criaturas do vanilla, e nunca inclui o próprio tipo. As velocidades multiplicam a velocidade de movimento dela, por no máximo 3. As metas rodam sem chamar o seu plugin, e `goal_add`, `goal_remove` e `goal_move` funcionam junto com elas, pelos nomes daqui. `goals` chegou na API 1.50.

Os limites: `distance` vai de 1 a 64, `interval` de 0 a 1.200 ticks e `chance` de 0 a 1, e um tipo lista no máximo 32 metas. Um tipo que passa de um deles não é registrado: `bad_argument`.

Uma criatura baseada em um vex, phantom, ghast, lula ou lula brilhante só se move com as metas da própria base, então o `goals` dela é `'base'` ou `'none'`. Uma baseada em um golfinho ou guardião não pode listar `FloatGoal`, `WaterAvoidingRandomStrollGoal` nem `PanicGoal`, que são para criaturas que andam.

### Como os clientes a veem {#what-its-shown-as}

Um cliente que não conhece o tipo vê o `template` dela: a base ou outra criatura do vanilla que você indicar.

```calx
@entity("brutes:lurker")
pub struct Lurker {
    pub mob: String = #"{base:'minecraft:guardian'}"#
    pub template: String = "minecraft:zombie"
}
```

Para o servidor ela continua sendo a base e tem o tamanho da base, então escolha uma de tamanho parecido. O cliente vê o nome, a vida, os efeitos, o fogo, o equipamento e a morte, e que ela é um filhote quando as duas podem ser. Ele não vê o que só a base tem, como a coleira de um lobo ou o raio de um guardião. O dragão do End não pode ser o `template`, nem nada que não seja uma criatura.

`data` dá a ela valores próprios, enviados só aos clientes que conhecem o tipo. Eles são escritos como no [exemplo de um tipo simples](registries.md#callbacks), mas o `index` deles continua depois do último da base:

| Base | Primeiro `index` |
| --- | --- |
| `minecraft:skeleton`, `minecraft:spider`, `minecraft:iron_golem`, `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex` | 17 |
| `minecraft:squid`, `minecraft:guardian` | 18 |
| `minecraft:sheep`, `minecraft:creeper`, `minecraft:enderman`, `minecraft:glow_squid` | 19 |
| `minecraft:zombie`, `minecraft:cow`, `minecraft:chicken`, `minecraft:dolphin` | 20 |
| `minecraft:pig` | 21 |
| `minecraft:wolf` | 25 |

A criatura os guarda pelo nome em `calcite:data`, no NBT dela. `entity_nbt_merge` com `{"calcite:data":{"brutes:mood":2}}` muda um deles. Um valor que falta ou não serve para o codec conta como o padrão. Codecs que precisam dos registros do servidor, como `item` e `text`, são recusados.

`data` e um `template` diferente da base chegaram na API 1.55.

### Surgimento natural {#spawning-by-itself}

`spawns` lista os biomas onde a criatura surge sozinha, como as do vanilla:

```calx
@entity("brutes:boar")
pub struct Boar {
    pub mob: String = #"{base:'minecraft:pig',spawns:[
        {biomes:'#minecraft:is_forest',weight:10,min:2,max:4},
        {biomes:['minecraft:plains','minecraft:meadow'],weight:3}
    ]}"#
}
```

| Chave | O que é |
| --- | --- |
| `biomes` | Um bioma, uma tag de biomas com `#` na frente ou uma lista deles. O que não existe no mundo é ignorado. |
| `weight` | Com que frequência ela é escolhida entre as criaturas da sua `category` ali, de 1 a 10.000. O porco do vanilla tem 10 nas planícies. |
| `min`, `max` | Quantas surgem em um grupo, de 1 a 64 (o padrão é 1, e para `max` o mesmo que `min`). Fora de chunks novos, um grupo para no máximo da base, 4 na maioria. |

- **Luz, chão e espaço** são os da base: uma feita sobre um zumbi precisa de escuridão, e uma feita sobre uma vaca, de grama e luz. A `scale` dela não é considerada.
- **A `category` dela** decide com que frequência se tenta. Um `monster` pode surgir a cada tick, enquanto um `creature` surge em chunks novos e depois a cada 400 ticks. Nada em `misc`, a do golem de ferro, surge sozinho, então um tipo feito sobre ele precisa de outra `category`. Se for diferente da categoria da base, também decide se ela fica: um `creature` permanece, e qualquer outra some quando não há jogador por perto.
- **Estruturas** com criaturas próprias, como uma fortaleza do Nether, recebem só essas.

Um tipo lista no máximo 32 entradas. Um com um valor fora do intervalo, ou que não é `summonable`, não é registrado: `bad_argument`. `spawns` chegou na API 1.53.

### Ovos geradores e geradores {#spawn-eggs-and-spawners}

Ovos geradores, geradores e geradores de desafio aceitam o ID dos tipos `summonable` do seu plugin como aceitam o de um tipo vanilla, a partir do Calcite 1.2. Um que não é `summonable` não aparece.

```
/give @s pig_spawn_egg[entity_data={id:"brutes:brute"}]
/setblock ~ ~ ~ spawner{SpawnData:{entity:{id:"brutes:brute"}}}
```

- **Uma criatura** aparece onde a base apareceria: uma feita sobre um zumbi precisa de escuridão em um gerador, e o ovo dela não faz nada no pacífico. Qualquer outro tipo só precisa de espaço para o seu tamanho.
- **`MaxNearbyEntities`** conta entidades do próprio tipo, não as da base.
- **O botão do meio do mouse** dá no criativo o ovo da base com o ID da própria criatura.
- **Clientes vanilla** recebem a base ou o `template`, ou `minecraft:marker` sem nenhum dos dois. O ovo então tem o ID do tipo em `custom_data`, como `"calcite:entity"`, que é do servidor: não o defina você.
- **Sem o seu plugin,** um gerador mantém o tipo e espera, enquanto um ovo o perde e passa a ser um comum.

### Enquanto o plugin não está carregado {#while-the-plugin-isnt-loaded}

Se o seu plugin não estiver carregado, seja qual for o motivo, as entidades salvas dos tipos dele continuam no mundo salvo. Elas não ficam no mundo: os jogadores não as veem, os seletores não as encontram e os limites de criaturas não as contam. Elas voltam quando o plugin volta, com tudo o que tinham.

- **Passageiros:** o que monta uma dessas entidades volta montado nela. Se a própria entidade estava montada em outra coisa, ela volta ao lado.
- **Tipos alterados:** cada entidade vira o que o seu plugin registrar com o ID dela nesse momento. Uma criatura mantém a vida e os atributos salvos, e uma entidade simples mantém todas as chaves. As entidades de um ID que você não registra mais continuam salvas.

Referência (em inglês): [entity](../../../../../docs/plugins/api/entity.md).
