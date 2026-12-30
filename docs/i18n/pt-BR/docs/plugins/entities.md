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

## Lançamentos da vara de pesca {#fishing-casts}

`Cast`, em `calcite.fishing`, é um instantâneo de um lançamento da vara de pesca. Ele traz o UUID do pescador, o que o anzol está fazendo, a entidade presa nele, os ticks até um peixe se aproximar, morder ou escapar, se a água conta como aberta, a sorte e a Isca que a vara tinha ao ser lançada e de onde as esperas posteriores são sorteadas. A leitura não testa a água, não sorteia números e não carrega nenhum chunk.

`Cast.read(ctx, hook)` funciona em uma região ou com `whole_world`. Use com o `hook` de [`"fishing_hook_state"` e `"fishing_hook_progress"`](events.md#entities). No primeiro, o anzol ainda está no estado que está deixando, mas já com o que acabou de fisgar. Uma instância live usa `Cast.live(ctx, hook)`, ou `Cast.of(ctx, player)` para o lançamento do próprio jogador. `of` retorna `none` se o jogador não estiver com a linha lançada no mundo dele.

Um anzol que boia tem só uma contagem regressiva por vez. `timer` é `Wait` até um peixe começar a se aproximar, `Approach` até ele morder e depois `Bite` até ele escapar, sempre com os ticks que faltam. Com `none`, o jogo sorteia a próxima espera no próximo tick em que o anzol estiver na água. Fora da água, a contagem fica parada. A chuva pode acelerar uma espera ou uma aproximação e um teto pode atrasá-las, então siga os avisos, não o relógio.

Só uma instância live pode alterar um lançamento. Este exemplo reduz para 100 ticks uma espera mais longa.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.fishing.{Cast, CastTimer}

pub fn hurry(ctx: LiveCtx, player: Player) -> bool ! AbiError {
    let cast = try Cast.of(ctx, player) else return false
    let CastTimer.Wait(left) = cast.timer else return false
    if left <= 100 { return false }
    return try cast.retime(ctx, 100)
}
```

`retime` deixa esse número de ticks na contagem e só retorna `true` se isso a mudou. Uma espera aceita qualquer número a partir de 1, uma aproximação de 1 a 80 e uma fisgada não mais do que ainda resta. `restart` encerra uma aproximação ou uma fisgada e sorteia uma nova espera. Os dois agem na hora. Os próximos ticks do anzol cuidam do resto, com os sons, as partículas e os avisos de sempre. `restart` não avisa de uma fisgada perdida. Com Isca, o sorteio pode dar zero ou menos, e aí `timer` fica em `none` até o próximo tick em que o anzol estiver na água.

Os dois comparam primeiro o instantâneo com o anzol. Se outra contagem já estiver correndo ou se restar outro número de ticks, não mudam nada e retornam `conflict`. Leia o lançamento de novo a cada tick e depois de cada alteração. O pescador precisa poder pescar com esse lançamento: estar vivo, não ser espectador, ter uma vara em uma das mãos e estar dentro do alcance da linha. Um lançamento que não existe mais, que foi substituído ou que ficou em outro mundo retorna `stale_handle`, um chunk que não está totalmente carregado retorna `not_found` e uma proteção no anzol ou no pescador retorna `conflict`. Um anzol ocupado também retorna `conflict`. Quando o servidor processa as entidades em várias threads, todos os anzóis ficam ocupados durante `LIVE_CALL_ENTITY_TICK`. Nesse caso, use `LIVE_CALL_TICK_END`.

`CastEdit` escolhe de onde um lançamento sorteia as esperas e aproximações posteriores. Aplique no mesmo tick do lançamento, e ele já vale para a primeira espera. Neste exemplo, cada peixe de um lançamento começa a se aproximar depois de 40 a 80 ticks na água, qualquer que seja a vara ou o clima.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.fishing.{Cast, CastEdit}

pub fn steady(ctx: LiveCtx, player: Player) -> bool ! AbiError {
    let cast = try Cast.of(ctx, player) else return false
    let edit = CastEdit { wait: some((40, 80)), lure: some(false), rain: some(false), sky: some(false) }
    return try edit.apply(ctx, cast.hook)
}
```

| `CastEdit` | Em `Cast` | Valor do jogo | O que escolhe |
| --- | --- | --- | --- |
| `wait` | `wait_range` | 100 a 600 | Os ticks até um peixe começar a se aproximar, antes de descontar a Isca. No mínimo 1. |
| `approach` | `approach_range` | 20 a 80 | Os ticks até ele morder, de 1 a 80. |
| `angle` | `angle_range` | 0 a 360 | Onde ele começa, em graus de -360 a 360. 0 fica ao sul do anzol e 90 a leste. Dali em diante ele vai se desviando. |
| `lure` | `lure_counts` | `true` | Se a Isca da vara encurta as esperas. |
| `rain` | `rain_counts` | `true` | Se a chuva acelera um peixe. |
| `sky` | `sky_counts` | `true` | Se um teto o atrasa. |

O que você omite fica como está. `apply` confere primeiro a alteração inteira e só retorna `true` se algo mudou. É preciso um pescador que possa pescar com o lançamento, como acima, mas funciona seja qual for o estado do anzol. A contagem em andamento continua, então chame `restart` para sortear na hora a partir do novo intervalo. Se a Isca conta, a espera mais longa precisa ser maior que `cast.lure`. Senão nenhum peixe viria, e `apply` retorna `bad_argument`.

Esses ajustes valem para todos os peixes desse lançamento e o acompanham se o anzol for para outro mundo. O próximo lançamento começa com os valores do jogo. Um lançamento que ninguém altera sorteia os mesmos números que sem plugin. Nenhum plugin pode iniciar uma aproximação ou uma fisgada, escolher quanto dura uma nova fisgada nem prender uma entidade no anzol, e `"projectile_launch"` não pode escolher esses ajustes.

A tabela de saque segue `open_water`. O jogo só testa a água enquanto um peixe se aproxima ou morde, e um teste que falha vale até esse peixe ir embora. No resto do tempo, o valor é `true`, seja como for a água. `attached` sem `caught` significa que a entidade está em outra região ou não existe mais, o que o anzol percebe no próximo tick. Nem as contagens nem os ajustes são salvos.

| SDK | Função |
| --- | --- |
| `Cast.read` | `entity_fishing_hook` |
| `Cast.live` | `live_hook_state` |
| `retime` | `live_hook_timer_set` |
| `restart` | `live_hook_restart` |
| `CastEdit.apply` | `live_hook_edit` |

Uma instância live também pode [puxar a linha ou recolhê-la](live-instance.md#entities).

## Chamadas {#calls}

Toda chamada que recebe uma entidade também pode falhar com `stale_handle` para uma que não existe mais e com `bad_handle` para um handle que não é de uma entidade. As chamadas que alteram algo exigem `world_write`, e uma entidade que uma chamada cria pode ser alterada mais adiante nessa mesma chamada.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `entity_snapshot(entity)` | Lê a entidade, como acima. | `stale_handle`, `out_of_region`. |
| `entity_weapon(entity)` | Lê a origem atual e a pilha opcional. | `out_of_region`, `bad_argument` para outros tipos, `unsupported` ou `wrong_phase` se a chamada não tiver acesso à visão, `budget_exceeded` acima de 1 MiB. A chamada retorna `conflict` se outra thread estiver responsável pela entidade. |
| `entity_fishing_hook(hook)` | Lê um anzol de pesca, como [`Cast.read`](#fishing-casts). | `bad_argument` para outra entidade. `out_of_region`. |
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

## Dano e recuperação {#damage-and-recovery}

Chame `explain_hit` em um manipulador de `entity_damage` para examinar um golpe. O valor de `amount` do evento é calculado antes de aplicar o escudo e a armadura. Durante a recarga, pode incluir apenas o dano que excede o limite do golpe anterior.

```calx
import calcite.{AbiError, LOG_LEVEL_DEBUG, RegionCtx}
import calcite.hits.{HitDetails}
import calcite.kit.{Event}

pub fn explain_hit(ctx: RegionCtx, e: Event) ! AbiError {
    let amount = e.get<f32>("amount") else return
    let hit = try HitDetails.read(ctx)
    try ctx.log(LOG_LEVEL_DEBUG, "amount={amount} projectile={hit.projectile()} bypasses_armor={hit.bypasses_armor()}")
}
```

`HitDetails.read(ctx)` também funciona em `entity_death` e `player_death`. A posição visível em `origin` pode vir da entidade direta. `explicit_origin()` retorna apenas o ponto informado explicitamente no golpe. Ambos omitem posições fora da sua região.

Para enfileirar um golpe com `world_write`, use `HitRequest.queue(ctx, target, amount)` com um `damage_type` registrado. Se informar `attacker`, indique também a entidade `direct`. Nenhuma delas pode ser um jogador ou um animal com dono. O servidor aplica as regras de dano e o golpe ainda pode ser cancelado.

Use `Recovery.read(ctx, entity)` em uma chamada de região ou servidor, ou `Recovery.live(ctx, entity)` em uma chamada ao vivo. Para jogadores, criaturas e suportes de armaduras, `last_hurt` é o limite para o próximo golpe e pode ser diferente da quantidade de vida perdida.

Alterar apenas a quantidade preserva o temporizador. Zere ambos em uma chamada ao vivo para remover imediatamente as flechas e os ferrões cravados. A operação mantém `damage_cooldown` e `last_hurt` intactos e só retorna true se algo mudou.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.hits.{RecoveryEdit}

pub fn clear_marks(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let edit = RecoveryEdit {
        arrows: some(0), arrow_ticks: some(0),
        stingers: some(0), stinger_ticks: some(0),
    }
    return try edit.apply(ctx, entity)
}
```

| SDK | ABI |
|---|---|
| `HitDetails.read` | `event_damage_details` |
| `Recovery.read` | `entity_recovery` |
| `Recovery.live` | `live_entity_recovery` |
| `RecoveryEdit.apply` | `live_entity_recovery_edit` |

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

### Rotas de mobs {#mob-routes}

`Route.find` dá a rota que um mob tomaria até um bloco, com o próprio tamanho, os custos de caminho e os limites dele. Não move nada. `Route.current` dá a rota em que o mob está, e `follow` o manda por uma. Esta função manda um mob a um portão só se ele puder chegar a 2 blocos dele percorrendo no máximo 24 blocos:

```calx
import calcite.{AbiError, BlockPos, Entity, RegionCtx}
import calcite.routes.{Route}

pub fn send_to_gate(ctx: RegionCtx, mob: Entity, gate: BlockPos) -> bool ! AbiError {
    let route = try Route.find(ctx, mob, gate, reach: 2) else return false
    if not route.arrives or route.nodes.len() > 24 { return false }
    try route.follow(ctx, mob, speed: 1.25)
    return true
}
```

Uma busca começa onde o mob está. Um mob que anda precisa estar no chão, em um líquido ou montado em algo. A busca lê só chunks carregados e visita no máximo `most_nodes` blocos, como as do próprio mob. Se não dá para alcançar o destino, `arrives` é false e a rota termina o mais perto que a busca chegou. Você recebe `none` se não há rota, se o mob não pode buscar uma agora ou se o destino está fora da borda do mundo ou em um chunk não carregado. Para uma rota até uma entidade, passe o bloco em que ela está. Cada busca custa tanto quanto uma do próprio mob, então não faça uma para cada mob em cada tick.

Uma rota é um instantâneo. Os blocos mudam e o mob se move, então ele busca a rota de novo ao partir e só vai se ela ainda terminar no mesmo bloco. Senão, continua como estava. Uma ordem não dá resultado, então leia `Route.current` em um tick posterior para ver se o mob foi. `follow` é uma ordem do mesmo tipo que `mob_navigate` e `mob_stop`.

`Route.start` busca e põe o mob a caminho em uma só chamada, e retorna se ele vai. O mob toma a rota quando a chamada retorna, então a resposta vale a menos que a mesma chamada também mude o mundo no caminho dele. É false se não há rota, se o destino está fora da borda do mundo ou em um chunk não carregado ou se o mob não pode partir agora, por exemplo com `NoAI`. Depois disso, as próprias metas dele podem mudar a rota de novo, como após qualquer ordem.

`RouteRules.read` dá como o mob se desloca, os limites dele e o que as rotas dele podem fazer. `RouteEdit` muda o que elas podem fazer. Com `floats`, as rotas passam pela superfície da água em vez do fundo. Com `opens_doors`, passam por portas de madeira fechadas, e com `passes_doors`, por portas abertas. Isto afasta de todas as portas as rotas de um mob:

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.routes.{RouteEdit, RouteRules}

pub fn avoid_doors(ctx: RegionCtx, mob: Entity) -> bool ! AbiError {
    let rules = try RouteRules.read(ctx, mob)
    if not rules.passes_doors { return false }
    try RouteEdit { passes_doors: some(false) }.apply(ctx, mob)
    return true
}
```

Uma mudança vale quando a chamada retorna, a partir da próxima rota que o mob buscar. Uma rota que passa por uma porta fechada não a abre. Para isso o mob precisa de uma IA que faça isso, como a de um aldeão, e uma vaca para na frente dela. Os ajustes duram enquanto o mob continuar carregado e não são salvos. O jogo define alguns por conta própria, como as portas de um vindicador em uma invasão, e isso substitui os seus.

| Função | SDK | Onde funciona |
| --- | --- | --- |
| `mob_route` | `Route.current` | chamadas de `region` e `server` |
| `mob_find_route` | `Route.find` | chamadas de `region` e `server` |
| `mob_navigation` | `RouteRules.read` | chamadas de `region` e `server` |
| `mob_start_route` | `Route.start` | chamadas de `region`, com `providers` |
| `mob_follow_route` | `Route.follow` | chamadas de `region`, com `providers` |
| `mob_set_navigation` | `RouteEdit.apply` | chamadas de `region`, com `providers` |

Estas funções chegaram na API 1.177. O que não pode cumprir `mob_navigate` retorna `unsupported`. O mesmo vale para `mob_find_route` se um plugin [busca os caminhos](providers.md#pathfinding) do tipo do mob, e um mob assim também não segue uma rota. Nas chamadas de um provedor, como `mob_ai`, as leituras e `mob_start_route` retornam `wrong_phase`. Em um evento no meio do turno de um mob, como o dano que ele causa, podem retornar `conflict`. Nesse caso, pergunte a partir de uma tarefa no próximo tick.

### Comportamento dos mobs {#mob-behavior}

`Behavior.read` diz se um mob age por conta própria, se some no pacífico, se está à luz do dia e como vira a cabeça. `BehaviorEdit` muda os dois primeiros. Isto deixa um mob parado e o mantém no pacífico:

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.mob_behavior.{Behavior, BehaviorEdit, Peaceful}

pub fn park(ctx: RegionCtx, mob: Entity) -> bool ! AbiError {
    if not (try Behavior.read(ctx, mob)).acts { return false }
    try BehaviorEdit { acts: some(false), peaceful: some(Peaceful.Stays) }.apply(ctx, mob)
    return true
}
```

Um mob que não age não executa metas, não cumpre ordens e não busca caminhos. Ele ainda se move quando é empurrado, atingido ou cai, o que um mob com `NoAI` não faz, e flutua se as metas dele flutuariam. As duas escolhas são salvas com o mob e duram até um plugin desfazê-las. `Peaceful.ByType` volta ao que o tipo dele faz.

`in_daylight` é o teste com que o jogo põe fogo em mortos-vivos: claro na altura dos olhos do mob, a céu aberto, seco e fora da neve fofa. Ele deixa de fora o acaso de cada tick e vale para qualquer mob ali, mesmo um que nunca queima.

`mob_look` é `mob_look_at` na sua própria velocidade. `turn` é quantos graus a cabeça vira a cada tick e `tilt` quantos ela sobe ou desce no máximo, ambos de 0 a 180. `head_turn` e `head_tilt` são os que o mob usa por conta própria.

| Função | SDK | Onde funciona |
| --- | --- | --- |
| `mob_behavior` | `Behavior.read` | chamadas de `region` e `server` |
| `mob_set_behavior` | `BehaviorEdit.apply` | chamadas de `region`, com `providers` |
| `mob_look` | `ctx.mob_look` | chamadas de `region`, com `providers` |

Estas também chegaram na API 1.177. O que não é um mob retorna `unsupported`, assim como um dragão do End e um manequim. Nas chamadas de um provedor, `mob_behavior` retorna `wrong_phase`.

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
