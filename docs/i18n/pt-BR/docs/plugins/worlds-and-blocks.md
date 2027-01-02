---
title: Mundos e blocos
description: Como encontrar e criar mundos, mudar as bordas e as regras deles, ler e definir blocos, seções de chunk inteiras, sons e partículas.
---

# Mundos e blocos

Um plugin identifica um mundo por um handle `World`, um para cada dimensão carregada. As chamadas de bloco recebem um mundo e um `BlockPos` na região que faz a chamada, e os blocos são IDs de runtime de estados de bloco, como em [Geração de mundo](worldgen.md). Para máquinas cujas mudanças dependem umas das outras dentro de um tick, um plugin nativo pode ter uma [instância live](live-instance.md), que altera blocos em qualquer mundo na hora.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell}

@plugin(id: "where", name: "Where", version: "0.1.0")
pub struct Where {
    join: Join
}

// Players who log in inside the Nether are told so.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let here = try ctx.player_location(player)
    let nether = try ctx.world_by_name(String("minecraft:the_nether"))
    if here.world == nether.raw {
        let name = try ctx.world_name(nether)
        try tell(ctx, player, Text.plain("You are in {name}"))
    }
}
```

O host busca mundos, lê blocos e heightmaps nas chamadas de região, e define blocos nas chamadas de região que não são de um provedor de [IA de mobs](providers.md#mob-ai), de [combate](providers.md#combat) ou de [regras de blocos](providers.md#block-rules). Uma [verificação de permissão](providers.md#permission-checks) não faz nenhuma das duas coisas, e ali essas chamadas retornam `wrong_phase`.

## Mundos {#worlds}

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `world_by_name(name)` | O mundo carregado de um ID de dimensão, como `minecraft:the_nether`. | `not_found`. `wrong_phase` onde o host não tem lista de mundos. |
| `world_name(world)` | O ID de dimensão do mundo. Também funciona em chamadas de worldgen. | `stale_handle` para um mundo que não está carregado. |
| `world_top_y(world, x, z, heightmap)` | O Y acima do bloco mais alto de uma coluna, por um dos heightmaps do vanilla, `HEIGHTMAP_WORLD_SURFACE` e os outros, a partir dos mesmos blocos que `block_get` lê. | `bad_argument` para `HEIGHTMAP_WORLD_SURFACE_WG` e `HEIGHTMAP_OCEAN_FLOOR_WG`, que só um chunk sendo gerado guarda. `out_of_region` para outro mundo ou uma coluna fora da região que chama. `not_found` onde o chunk da coluna não está totalmente carregado. `stale_handle` para um mundo que não está carregado. `wrong_phase` na chamada de um provedor de permissões. |

## Criar mundos {#creating-worlds}

Um plugin pode criar mundos com o servidor em execução, cloná-los a partir de um modelo, e salvá-los, restaurá-los ou excluí-los. Estas chamadas rodam na instância global e exigem a capacidade `dynamic_worlds`, que é concedida quando o manifesto a pede, a menos que o operador a negue. Com `require-trusted-plugins=true`, ela precisa de um `grant`, ou do plugin em `trusted-plugins` ([capacidades](capabilities-and-budgets.md#capabilities)).

Cada chamada só enfileira o trabalho, que acontece fora do tick. Guarde o handle `World` e consulte de novo em um tick posterior.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `world_create(name, settings)` | Cria um mundo no namespace do plugin, ou abre o que já está salvo com esse nome. Retorna um handle que começa pendente. | `denied` para o namespace de outro plugin. `bad_argument` para um nome com mais de 255 bytes ou que não pode ser uma pasta, settings que não são um composto, settings com uma chave faltando ou do tipo errado, ou um `like` junto com `dimension_type`, `generator` ou `seed`. `bad_layout` para settings que não são uma única tag NBT. `not_found` para um `like` que não nomeia nenhum mundo carregado. `conflict` para um mundo que está carregado ou a caminho. `unsupported` para um `source` com outro `storage`. `wrong_phase` durante o carregamento, em uma chamada de serviço ou em um manipulador de eventos que roda durante uma [chamada live](live-instance.md). |
| `world_open_state(world)` | `WORLD_OPEN_STATE_PENDING`, `WORLD_OPEN_STATE_READY` ou `WORLD_OPEN_STATE_FAILED`, conforme o último limite de tick. O motivo de uma falha fica no log do servidor. Um mundo que não está pronto não pode ser encontrado pelo nome. | `stale_handle` para um handle que não é um desses ou um mundo que não existe mais. |
| `world_unload(world, save)` | Salva e descarrega um mundo que o plugin criou. `save` precisa ser true. Falha com `pending` até terminar: chame de novo em ticks posteriores. | `conflict` enquanto há um jogador no mundo ou ele ainda está carregando ou salvando chunks. Ninguém é movido, então teletransporte os jogadores para fora e chame de novo. `bad_argument` quando `save` é false. `denied` para o mundo de outro plugin. `io_error` quando não foi possível salvá-lo. |
| `world_snapshot(world)` | Salva e descarrega o mundo, e depois guarda uma cópia dele, no lugar da anterior. | Como `world_unload`, e veja abaixo. |
| `world_regenerate(world)` | Substitui o instantâneo antes de regenerar o mundo vazio com as mesmas configurações. Consulte como em `world_snapshot`. | Como em `world_snapshot`. Um segundo diário de recuperação causa `conflict`. Se a redefinição falhar após salvar o novo instantâneo, ele será mantido. |
| `world_rollback(world)` | Descarrega o mundo e restaura o snapshot. | O mesmo. |
| `world_delete(world)` | Descarrega o mundo e o exclui com o snapshot dele. O modelo fica. | O mesmo. |
| `world_open(name, settings)` | Abre um mundo em qualquer namespace enquanto a chamada espera e o cria se não existir. O identificador funciona na hora. | `conflict` para um mundo aberto ou em abertura. `bad_argument` como em `world_create`. `io_error` se não foi possível criá-lo ou lê-lo. `wrong_phase` durante o carregamento, em uma chamada de serviço e no meio de outro trabalho com os mundos, como em um evento de um bloco que muda sozinho. `unsupported` em um plugin nativo e enquanto a entrada é gravada ou reproduzida. |
| `world_close(world, save)` | Fecha um mundo que um plugin abriu enquanto a chamada espera. Sem `save`, o que mudou nele desde que foi salvo pela última vez é descartado. Os jogadores que a mesma chamada mandou para outro mundo saem dele antes. | `conflict` enquanto houver um jogador no mundo. `denied` para o Overworld, e para o Nether ou o End do servidor se o plugin não tiver `whole_world`. `io_error` se não foi possível salvá-lo. No mais, como `world_open`. |
| `world_remove(name)` | Exclui a pasta de um mundo que não está aberto, enquanto a chamada espera. | `conflict` para um mundo aberto ou a caminho, ou com outro mundo ou um link na pasta. `denied` para o Overworld, e para uma pasta que o servidor não criou se o plugin não tiver `whole_world`. `not_found` se não existir. `io_error` se o disco falhar. Nos outros casos, como `world_open`. |
| `world_move_out(name, path)` | Move a pasta de um mundo que não está aberto para a pasta de dados do plugin enquanto a chamada espera, para um plugin que guarda o mundo antigo ao criar um novo. | `conflict` se já houver algo no caminho. `not_found` se não houver esse mundo ou faltar a pasta acima do caminho. Nos outros casos, como `world_remove` e `data_folder_make`. |
| `world_clone(from, to)` | Copia um mundo para um nome novo enquanto a chamada espera, com os chunks, as criaturas, os dados e as configurações. `world_open` abre a cópia. Um mundo aberto é salvo antes. | `conflict` se o nome novo estiver ocupado. Nos outros casos, como `world_remove`. |

`settings` é um compound NBT:

| Chave | Contém |
| --- | --- |
| `dimension_type` | O ID de um tipo de dimensão, como `minecraft:overworld` ou [um do próprio plugin](registries.md#biomes-and-dimension-types). |
| `generator` | O ID de configurações de ruído (como `minecraft:overworld`) ou `minecraft:flat`. |
| `seed` | Um long. |
| `like` | Desde a API 1.11, no lugar das três acima. O nome de um mundo carregado. O novo é gerado como ele, sem revelar a semente ao plugin. |
| `flat` | Obrigatório para `minecraft:flat`, por exemplo `{biome:"minecraft:desert",layers:[{block:"minecraft:sandstone",height:4}]}` |
| `biome` | Bioma fixo opcional para geração por ruído, como `minecraft:desert`. |
| `structures` | Opcional. `0b` desativa as estruturas e `1b` as ativa. |
| `storage` | Opcional. `anvil`, o padrão, ou o nome da [oferta de armazenamento](../../../../../docs/plugins/STORAGE.md) de um plugin. |
| `source` | Opcional, só com `anvil`. O nome de um modelo a copiar quando o mundo ainda não existe. |
| `snapshot` | Requer a API 1.188. Servidores mais antigos ignoram este campo. Copia um instantâneo para um novo mundo Anvil no mesmo espaço de nomes com configurações iguais e sem provedores fixados. `snapshot:"vault:arena"` |
| `seamless` | Opcional. O byte 1 deixa os jogadores entrarem e saírem sem tela de carregamento quando os dois mundos têm o mesmo tipo de dimensão: o cliente não fica sabendo que é outro mundo e só recebe outros chunks e entidades. Não é salvo com o mundo, então informe-o todas as vezes. Um servidor que ainda não o conhece o ignora, e os jogadores veem a tela de carregamento. |

Omita `flat`, `biome` e `structures` com `like`. Caso contrário, use os mesmos valores sempre que abrir o mundo.

`world_open` é para código que precisa do mundo na mesma chamada, como um plugin convertido de Java, e segura o tick enquanto isso. Não aceita `storage` nem `source`, um mundo já salvo mantém suas configurações sejam quais forem as passadas, e conhece mais oito chaves. Essas configurações ficam em `data/minecraft/world_gen_settings.dat` do mundo, então vale o que um plugin mudar ali enquanto o mundo está fechado. Com `minecraft:flat` como `generator`, o composto `flat` tem o mesmo que `generator_settings` em `server.properties`, e `minecraft:debug` cria o mundo com todos os estados de bloco. `biome` é o ID do único bioma de um mundo com configurações de ruído. `stem` é um composto com o `type` e o `generator` do mundo como uma dimensão em um pacote de dados os tem, no lugar de `dimension_type`, `generator` e `flat`. `structures` é um byte, 0 para um mundo sem estruturas. `temporary` é um byte, 1 para um mundo que é apagado ao ser fechado, ou na próxima inicialização depois de uma queda do servidor, e sobre o qual `world_load` e `world_unload` não avisam. `made` e `without` são para um mundo cujo terreno [o próprio plugin gera](worldgen.md#in-the-running-plugin). `rules` é um composto com um byte, 1 ou 0, para `pvp`, `spawn_mobs` ou ambas, que um mundo novo passa a ter como próprias. Um que já existe ou foi copiado de um mais antigo mantém o que tem. `older` é o nome de um mundo que um plugin criou em um servidor Bukkit anterior à 26.1, com a pasta ao lado do mundo do servidor. Se `name` ainda não tem pasta, o servidor copia essa primeiro e nunca a altera. Exige `whole_world`. Um mundo novo recebe o spawn onde o vanilla colocaria o de um mundo novo, a menos que o plugin gere parte do terreno, e `world_look` o tem como `spawn`.

Um mundo que já está salvo só abre com o `dimension_type`, o `generator`, a `seed` e o `storage` com que foi criado. Jogadores e terreno em um mundo criado funcionam como em qualquer outro. Depois de um reinício ele some da lista até o plugin criá-lo de novo, com os chunks salvos dele.

`/duel` abre uma cópia do modelo `duel`, e quando ela fica pronta o plugin dá a ela uma borda pequena:

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN, WORLD_OPEN_STATE_FAILED, WORLD_OPEN_STATE_READY, World}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, session}
import calcite.kit.{Text, to_bytes}
import std.nbt.{Tag}

@plugin(id: "arenas", name: "Arenas", version: "0.1.0")
pub struct Arenas {
    open_arena: OpenArena
    opening: Opening
    duel: Duel
    watch: Watch
}

@permission("arenas.open", default: Access.Op, level: 2)
pub struct OpenArena {}

// The world on its way, or 0.
@session(per: Owner.Global)
pub struct Opening {
    pub world: u64 = 0
}

@command("duel", requires: "arenas.open")
pub fn duel(ctx: GlobalCtx) -> Text ! Text {
    var settings = LinkedMap<String, Tag>()
    settings.insert(String("dimension_type"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("generator"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("seed"), Tag.Long(0))
    settings.insert(String("source"), Tag.String(String("duel")))
    let world = try ctx.world_create(String("arenas:duel"), to_bytes(Tag.Compound(settings)))
    try (Opening { world: world.raw }).put(ctx)
    return Text.plain("Opening the arena.")
}

@every(ticks: 10)
pub fn watch(ctx: GlobalCtx) ! AbiError {
    let opening = try Opening.of(ctx)
    if opening.world == 0 { return }
    let world = World { raw: opening.world }
    let state = try ctx.world_open_state(world)
    if state == WORLD_OPEN_STATE_READY {
        try ctx.world_set_border_size(world, 60.0, 0)
        try ctx.log(LOG_LEVEL_INFO, String("The arena is ready."))
        try Opening.clear(ctx)
    } else if state == WORLD_OPEN_STATE_FAILED {
        try ctx.log(LOG_LEVEL_WARN, String("The arena didn't open."))
        try Opening.clear(ctx)
    }
}
```

O plugin solicita `commands`, `dynamic_worlds`, `persistence` e `world_write`.

### Modelos {#templates}

Para clonar um modelo, configure `world-templates` em `calcite.properties` com um diretório absoluto ou relativo ao universo do servidor. Coloque um mundo Anvil fechado em uma subpasta e passe o nome dela como a string NBT opcional `source` para `world_create`. Use letras ASCII minúsculas, dígitos, `_` e `-`. O Calcite copia `region`, `entities`, `poi` e `data` fora do tick e publica o mundo na barreira. Se o destino já existir, ele é reaberto sem ser sobrescrito. `level.dat` e os arquivos de jogadores não são copiados; as configurações de criação definem a dimensão e o gerador.

Para restaurar de um backup, o dono pode guardar ali cópias datadas da pasta de uma dimensão, como `daily-2026-12-30`. A partir da API 1.186, `world_template_list` dá os nomes e as datas, e `source_area` nas configurações copia só os arquivos de região da área desejada, então um backup grande abre rápido. Abra a cópia com `like` e `source`, leia a área com `copy_area`, cole-a no mundo real como uma edição que pode ser desfeita e apague a cópia com `world_delete`. Um chunk que o backup não tem é gerado, então confira se a área já tinha sido explorada. Copie primeiro com outro nome e renomeie a pasta quando estiver completa, porque uma que ainda está sendo copiada também aparece na lista. A data é de quando arquivos foram adicionados ou removidos da pasta `region` pela última vez, então um backup atualizado no lugar mantém a antiga. Se o mundo já existe, `source` e `source_area` são ignorados, então apague antes a cópia antiga ou abra a nova com outro nome.

### Snapshots, restauração e exclusão {#snapshots-rollback-and-deletion}

`world_snapshot`, `world_rollback` e `world_delete` falham com `unsupported` para um mundo no armazenamento de um plugin. O mundo precisa ser um que o servidor criou, do zero ou a partir de um modelo: uma pasta que já existia antes falha com `conflict`. Também falha assim um mundo com jogadores ou trabalho pendente, ou um com outra dessas operações ou um descarregamento esperando.

Cada uma falha com `pending` até terminar, então chame a mesma de novo em ticks posteriores. Depois disso, o handle deixa de valer. Abra o mundo de novo pelo nome com `world_create` para obter outro.

Com `io_error`, nada se perde. Um mundo que não pôde ser salvo continua aberto. Um mundo cujos arquivos não puderam ser alterados está como estava, mas fechado, então abra-o pelo nome para continuar a usá-lo. O motivo fica no log do servidor. Enquanto o servidor não conseguir gravar algo que salvou antes, como com o disco cheio, essas chamadas dão `io_error`, até que consiga. Elas também dão isso enquanto um [plugin de armazenamento](../../../../../docs/plugins/STORAGE.md) recusar um salvamento, até que o aceite.

Elas são seguras com `rescue-journal=true`, o padrão. Antes de um mundo ser excluído ou restaurado, o diário descarta o que guarda dele, então uma queda posterior não pode trazer o mundo de volta nem colocar nele chunks mais novos. Se a queda acontecer antes de os arquivos do mundo mudarem, ele fica como estava quando foi fechado. Se o servidor não conseguiu remover um arquivo mais antigo do diário, `world_delete` e `world_rollback` falham com `conflict` e deixam o mundo aberto. O próximo salvamento completo tenta remover esse arquivo de novo.

Para isso, o servidor grava o diário de novo sem esse mundo, fora do tick. Na máquina em que foi medido, isso levou até um quarto de segundo com um diário de 32 MiB, cerca de um segundo com um de 256 MiB, o tamanho a partir do qual seus arquivos são mesclados por padrão, e de dois a três segundos com um de 500 MiB, mais ou menos o máximo que ele ocupa. Com a CPU e o disco ocupados, pode levar várias vezes mais. Até terminar, descarregar outro mundo ou fazer uma dessas chamadas para ele faz o tick esperar. Se for excluir ou restaurar vários mundos, espere um terminar antes de começar o próximo.

Um snapshot também guarda quais plugins geraram o mundo, e depois de uma restauração eles continuam a gerá-lo. Se um deles não servir mais, por exemplo porque sumiu ou porque sua versão não continua a antiga, `world_rollback` falha com `conflict` e deixa o mundo aberto. O motivo fica no log do servidor. Veja [Geração de mundo](worldgen.md#when-it-runs).

Os [registros salvos](data-and-config.md) do próprio plugin não são excluídos nem restaurados com o mundo. Os do mundo e dos chunks dele são mantidos sob o nome do mundo, então um mundo novo com o mesmo nome fica com eles. Remova os que não quiser antes de excluir o mundo, ou quando o novo já estiver aberto.

### Armazenamento {#storage}

Com `rescue-journal=true`, o servidor registra os mundos Anvil dinâmicos no diário de recuperação, e recupera os arquivos deles após uma queda antes que um plugin possa abri-los de novo. Um mundo no armazenamento de um plugin precisa do diário e não abre sem ele. Os registros de entradas guardam o que cada abertura, descarregamento e operação de arquivo deu, e uma reprodução usa esses resultados sem tocar nos arquivos.

Um plugin que armazena mundos por conta própria chama `storage_claim(target, format)` enquanto carrega, com um nome e uma versão de formato acima de 0. `anvil` e `memory` já estão em uso. Um `world_create` com esse nome em `storage` usa esse armazenamento. Enquanto o servidor executa uma das chamadas de armazenamento do plugin, `storage_current_handle` dá o armazenamento aberto, e `storage_file_read`, `storage_file_read_at`, `storage_file_write_at`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove`, `storage_file_size` e `storage_file_sync` trabalham em arquivos na pasta dele e em nenhum outro lugar. O contrato está em [Provedores de armazenamento de mundos](../../../../../docs/plugins/STORAGE.md).

## Bordas reais do mundo {#real-world-borders}

Estas chamadas rodam na instância global em qualquer mundo carregado, e mudam só esse mundo. As mudanças exigem `world_write`. Elas são verificadas na hora, aplicadas na barreira do tick depois que a chamada dá certo, e descartadas se ela falhar.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `world_border(world)` | Um `WorldBorderState`: o centro, o diâmetro atual, o `target` para o qual ele está indo e os `remaining_ticks`. As mudanças enfileiradas antes na mesma chamada já aparecem nele. | `stale_handle` para um mundo que não está carregado. |
| `world_set_border_center(world, x, z)` | Move o centro. | `bad_argument` além de 29.999.984 em qualquer direção. |
| `world_set_border_size(world, diameter, ticks)` | Muda o tamanho da borda ao longo de `ticks`, ou na hora com 0. `40.0, 600` a reduz para 40 blocos em 30 segundos. | `bad_argument` para um diâmetro fora de 1 a 59.999.968 ou ticks negativos. |

Ao contrário da [borda virtual](virtual-objects.md#camera-and-border), a real barra e fere os jogadores.

## Recursos do jogo {#game-features}

`world_game_features(world)` (API 1.135)

Lista os recursos do jogo ativados em um mundo carregado. Use `calcite.worlds.game_features(ctx, world)` para ver se um experimento como `minecraft:minecart_improvements` está ativo. `has_feature` consulta os recursos do host. Os escopos e erros são os mesmos de `world_state`.

## Regras, tempo e clima {#rules-time-and-weather}

Estas leem qualquer mundo carregado, de uma região ou da instância global, e não exigem nenhuma capacidade. Elas chegaram com a API 1.23.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `world_state(world)` | Um `WorldState`: a hora (`time`) do relógio, o dia (`day`) em que está, a duração do dia (`day_length`), a fase da lua (`moon_phase`), a dificuldade (`difficulty`) e bits `WORLD_FLAG_` para chuva, trovoada, PvP, surgimento de mobs e mais. | `stale_handle` para um mundo que não está carregado, `pending` para um que ainda está abrindo e `io_error` para um que não pôde ser aberto. `bad_handle` para um handle que não é de um mundo. `wrong_phase` enquanto o plugin carrega. |
| `world_game_rule(world, rule)` | O valor da regra como `/gamerule` mostra: `true`, `false` ou um número. `pvp`, `spawn_mobs` e `natural_health_regeneration` são os do próprio mundo onde um plugin os definiu, ou `/gamerule` em um mundo criado por um plugin. | O mesmo, e `not_found` para uma regra que o servidor não tem. |

As duas já mostram o que a mesma chamada mudou com as de baixo, exceto a lua, que acompanha uma nova hora depois que ela é aplicada. `WORLD_FLAG_TIME_RUNNING` continua ativo durante `/tick freeze`. `calcite.worlds` responde às perguntas comuns a partir delas:

```calx
import calcite.{AbiError, GlobalCtx, World}
import calcite.worlds.{is_night, rule_on}

fn dark_and_dangerous(ctx: GlobalCtx, world: World) -> bool ! AbiError {
    let state = try ctx.world_state(world)
    return is_night(state) and state.difficulty != 0 and try rule_on(ctx, world, "spawn_mobs")
}
```

[`"world_state_change"` e `"game_rule_change"`](events.md#world) avisam um plugin quando algo disso muda.

As chamadas que os mudam rodam na instância global em qualquer mundo carregado, exigem `world_write` e são aplicadas na barreira do tick depois que a chamada dá certo:

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `world_set_pvp(world, enabled)` | Se os jogadores podem ferir uns aos outros ali. | `stale_handle`. |
| `world_set_game_rule(world, "natural_health_regeneration", value)` | Altera a regeneração natural. Um valor vazio restaura a herança. | `not_found`, `bad_argument` |
| `world_set_border_effects(world, distance, ticks, buffer, damage)` | Define distância e tempo de aviso, margem e dano por bloco. | `bad_argument` |
| `world_set_spawning(world, enabled)` | Se criaturas surgem ali. | `stale_handle`. |
| `world_set_difficulty(world, difficulty)` | 0 pacífica, 1 fácil, 2 normal ou 3 difícil. | `bad_argument` para outro número. |
| `world_set_time(world, ticks)` | Define o relógio padrão do mundo. A partir daí o mundo tem um horário próprio, que `/time` executado nele também muda. | `bad_argument` para ticks negativos. `unsupported` para um mundo sem relógio. |
| `world_set_weather(world, weather, ticks)` | 0 limpo, 1 chuva ou 2 tempestade, por esse tempo. Dispara `"weather_change"`. | `bad_argument` para outro número ou uma duração abaixo de 1. `unsupported` para um mundo sem clima. |
| `world_set_biome_remap(world, pairs)` | Desde a API 1.178, mostra aos jogadores outros biomas sem mudar os chunks salvos. `pairs` contém pares `u32` little-endian, o ID de um bioma e o que aparece no lugar dele, até 65.536 bytes. Uma tabela nova substitui a anterior do mundo, mesmo a de outro plugin. Precisa de `virtual`, não de `world_write`. | `bad_argument` para um tamanho errado, bytes demais ou um ID fora do intervalo. |
| `world_clear_biome_remap(world)` | Desde a API 1.178, traz de volta os biomas reais se foi este plugin que definiu a tabela. Precisa de `virtual`, não de `world_write`. | |

### Dano do vazio {#void-damage}

Na API 1.148, use `world_void_damage(world)` para ler e `world_set_void_damage(world, enabled, amount, offset)` para alterar a regra. Só a instância global ou a do mundo inteiro com `world_write` pode alterá-la. A mudança vale da barreira do tick até o mundo ser descarregado.

O limiar de dano é a altura mínima de construção somada a `offset`. Um valor negativo coloca o limiar abaixo dessa altura. O valor padrão é `-64`. Por padrão, os seres vivos sofrem 4 pontos de dano quando estão abaixo do limiar. Um golpe positivo ainda destrói o suporte de armaduras. Use valores finitos e dano maior ou igual a zero. Desativar o dano mantém os outros valores. A regra não altera quando itens ou projéteis desaparecem.

```calx
import calcite.{AbiError, GlobalCtx, World, WorldInfo}
import calcite.worlds.{void_damage_at}

fn suspend_void(ctx: GlobalCtx, world: World) ! AbiError {
    let rule = try ctx.world_void_damage(world)
    try ctx.world_set_void_damage(world, false, rule.amount, rule.offset)
}

fn base_damage(ctx: GlobalCtx, info: WorldInfo, y: f64) -> f32 ! AbiError {
    let rule = try ctx.world_void_damage(World { raw: info.world })
    return void_damage_at(rule, info, y)
}
```

### Relógios e linhas do tempo {#clocks-and-timelines}

Use `calcite.clocks` para preparar os arquivos de um pacote de dados. Salve o primeiro valor JSON em `data/market/world_clock/bell.json` e o segundo em `data/market/timeline/day.json`. O arquivo do relógio contém um objeto vazio. O servidor controla o tempo decorrido. O último argumento de `add_marker` faz `market:open` aparecer nas sugestões de comandos.

```calx
import calcite.{AbiError}
import calcite.clocks.{Timeline, WorldClock}
import std.json.{Json}

pub fn market_day() -> (Json, Json) ! AbiError {
    let clock = WorldClock { id: "market:bell" }
    var day = Timeline { clock: clock.id.copy(), period_ticks: some(1200) }
    try day.add_marker("market:open", 100, true)
    try day.add_marker("market:close", 900)
    return (try clock.json(), try day.json())
}
```

`WorldClock.live` e `Timeline.live` leem os arquivos dos pacotes selecionados. Use `Timeline.read` se já tiver o JSON. As chaves dos marcadores devem ser únicas por relógio. Os marcadores devem vir antes do fim do período, mas o último quadro-chave de uma faixa pode coincidir com esse limite. Para marcadores sem repetição, defina `period_ticks` como `none`. Passe para `occurs_at` e `resolve_to` os ticks do relógio que controla a linha do tempo. Use `WorldState.time` somente para o relógio padrão do mundo. Quando o relógio está em um marcador periódico, `resolve_to` avança um período inteiro.

Depois de carregar o pacote, passe o segundo valor JSON de `market_day()` como `file`. `Timeline.sample` lê `market:bell` neste mundo mesmo que outro relógio seja o padrão. No tick 100, o exemplo retorna 1300, o tick absoluto da próxima abertura. Pausas e mudanças de velocidade afetam quanto tempo falta para a abertura.

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.clocks.{Timeline}
import std.json.{Json}

pub fn next_market_open(ctx: RegionCtx, world: World, file: Json) -> i64 ! AbiError {
    let day = try Timeline.read(file)
    let bell = try day.sample(ctx, world)
    return try day.resolve_to("market:open", bell.ticks)
}
```

Em `RegionCtx`, `ServerCtx`, `GlobalCtx` ou `LiveCtx`, `default_clock(ctx, world)` (ABI `world_clock`) retorna `none` se o mundo não tiver um relógio padrão. `WorldClock.state` e `Timeline.sample` retornam o erro `not_found` se o relógio indicado não existir. `ClockState` contém o nome `name`, os ticks inteiros (`ticks`) e a fração de tick (`fraction`). `is_default` identifica o relógio padrão e `own_clocks` indica se o mundo tem seu próprio conjunto de relógios. `rate` é a velocidade configurada. `shown_rate()` retorna zero quando `paused` é verdadeiro ou `advance_time` é falso.

Use `PlayerSky.read(ctx, player)` (ABI `player_sky`) em `RegionCtx` para um jogador da região, ou em `ServerCtx` ou `LiveCtx`. O resultado inclui as configurações individuais já aplicadas e as alterações que esse callback já colocou na fila. `mode` e `ticks` só podem fixar ou deslocar a hora do relógio padrão. `clock` contém os valores que o servidor enviaria, ou `none` se não houver relógio padrão. O cliente controla a renderização. `weather` indica o clima definido para o jogador (`-1` segue o clima do mundo) e `has_weather` informa se o mundo tem clima.

## Olhar um lugar antes de um teletransporte {#looking-at-a-place-before-a-teleport}

`block_get` só vê a região que chama. Estas veem qualquer mundo carregado, de uma região ou da instância global, então um plugin pode encontrar um lugar seguro antes de teletransportar alguém:

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `terrain_request(world, x, z)` | Pede ao servidor que carregue o chunk com o bloco `x`, `z`, depois que a chamada dá certo. Ninguém se move. Pedir o mesmo chunk de novo não custa nada. Exige `world_write`. | `budget_exceeded` quando os plugins, somados, já seguram `plugin-terrain-tickets` chunks (16 por padrão). `wrong_phase` durante o carregamento ou em uma chamada de serviço. |
| `terrain_request_batch(world, chunks)` | Pede de 1 a 16 chunks, contando as repetições. O servidor aceita o lote inteiro ou o recusa. O carregamento pode gerar terreno. | `bad_argument` se a quantidade ou alguma coordenada for inválida. `budget_exceeded` se os novos tickets ou o lote ultrapassarem o limite. |
| `terrain_top_y(world, x, z, heightmap)` | O Y acima do bloco mais alto da coluna. | `pending` até o chunk estar totalmente carregado. `bad_argument` para os dois heightmaps que só um chunk sendo gerado tem. |
| `terrain_block_get(world, pos)` | O estado de bloco ali. | `pending` até o chunk estar totalmente carregado. `bad_argument` acima ou abaixo do mundo. |

Peça em um tick e leia em um posterior. Nunca espere dentro de uma chamada. O servidor solta um chunk `plugin-terrain-ready-ticks` ticks depois de ele carregar (100 por padrão). As duas configurações ficam em `calcite.properties`. X e Z vão de -30.000.000 até 30.000.000, sem incluir este último.

A partir da API 1.154, declare `world_write` e `events` e assine [`"terrain_result"`](events.md#world) antes de fazer o pedido. Faça o pedido durante um tick em uma chamada de região, global ou de servidor. Use **coordenadas de chunk** de `-1875000` a `1874999`, inclusive, nos dois eixos. Em `calcite.terrain`, `request` recebe uma lista de pares de coordenadas do tipo `TerrainChunk`. `request_area` inclui os dois cantos e percorre cada linha em ordem crescente de X antes de avançar em Z. Assim você pede os nove chunks em torno da origem.

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.terrain.{request_area}

pub fn request_square(ctx: RegionCtx, world: World) -> i64 ! AbiError {
    return try request_area(ctx, world, -1, -1, 1, 1)
}
```

Guarde o número positivo do pedido. Os tickets compartilham o limite com `terrain_request`. Para um ticket novo, o servidor verifica o terreno até 101 vezes. Quando o mundo está pausado, várias verificações podem ter o mesmo número de tick. Por padrão, repetir o pedido usa o tempo restante. Passe `renew: true` a `request` ou `request_area` para reiniciar `plugin-terrain-ready-ticks` nos chunks prontos. O prazo de carregamento não muda. Acima do limite de tickets, a renovação fica suspensa. Servidores antigos retornam `bad_argument` para essa opção. Até 8 lotes por plugin e 256 no servidor inteiro podem aguardar a entrega do resultado. Se o mundo ainda estiver abrindo, a chamada retorna `pending`. Se a abertura falhou, retorna `io_error`. O limite de tickets é do servidor inteiro, então um único plugin pode esgotá-lo. Peça poucos chunks por vez e tente de novo depois de `budget_exceeded`. Um chunk pronto continua carregado até o resultado ser entregue e, normalmente, por mais 20 ticks. Se o plugin for recarregado antes disso, o resultado não chega e é preciso pedir de novo.

Sem a inscrição, durante o carregamento ou o encerramento e em chamadas ao vivo, de provedor, de serviço ou de sugestões, você recebe `wrong_phase`. Se o comando indicar falha, o servidor descarta o lote mesmo que o pedido já tenha retornado um número.

## Blocos {#blocks}

As escritas recebem flags [`BlockUpdate`](../../../../../docs/plugins/api/types.md#blockupdate), como o `setBlock` do vanilla. O valor usual é `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`. As escritas exigem `world_write`.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `block_get(world, pos)` | O estado de bloco em uma posição, do mundo como ele está enquanto a chamada roda. No `sense` de `mob_ai` é como estava antes de qualquer entidade se mover neste tick, em `act` como está no início do turno do mob, com o que os turnos anteriores mudaram, e em uma chamada `combat` como está no momento do golpe. Acima e abaixo do mundo é `minecraft:void_air`. | `out_of_region` para outro mundo ou uma posição fora da região que chama. `not_found` onde o chunk dela não está totalmente carregado. `stale_handle` para um mundo que não está carregado. `wrong_phase` na chamada de um provedor de permissões. |
| `block_set(world, pos, state, flags)` | Define o estado de bloco em uma posição, como o `setBlock` do vanilla faz com `flags`, depois que a chamada dá certo. Veja [Quando os blocos são definidos](#when-blocks-are-set). | `bad_argument` para uma posição acima ou abaixo do mundo, um estado que não existe ou uma flag desconhecida. `out_of_region` para outro mundo ou uma posição fora da região que chama. `not_found` onde o chunk dela não está totalmente carregado. `budget_exceeded` ao passar de 32.768 blocos em uma chamada, contando os dos serviços dela, ou de 262.144 no escopo `server`. `stale_handle` para um mundo que não está carregado. `wrong_phase` em uma chamada `mob_ai`, `combat` ou `block_rules` ou na chamada de um provedor de permissões. |
| `block_conditions(world, pos)` | Estado do bloco, bioma, temperatura, precipitação e regra de sufocamento nesta posição. | `bad_argument`, `out_of_region`, `not_found`, `conflict`, `wrong_phase`, `stale_handle`, `unsupported`. |
| `block_decay_leaves(world, pos, state)` | Enfileira um tick natural para folhas não persistentes a distância 7. Usa as verificações, o limite e a ordem de `block_set`. O sucesso só confirma a inclusão na fila. Ignora estados alterados, outros blocos, folhas com suporte ou persistentes e posições protegidas. Valem as regras e os itens soltos de costume. Se for pedido enquanto os chunks recebem seus ticks aleatórios, ele roda depois deles. | O mesmo que `block_set`. |
| `blocks_read(world, box)` | Todos os estados em um `BlockBox`, incluindo os dois cantos, como `u32`s little-endian na ordem Y, depois Z, depois X, então X muda mais rápido. No máximo 4.096 blocos, como um cubo de 16 por 16 por 16. Cada bloco como `block_get` o lê. | `bad_argument` para mais de 4.096 blocos ou um lado invertido. `out_of_region` para outro mundo ou uma caixa que alcança um chunk fora da região que chama. `not_found`, sem ler nada, onde um chunk da caixa não está totalmente carregado. `stale_handle` para um mundo que não está carregado. `wrong_phase` na chamada de um provedor de permissões. |
| `blocks_write(world, box, states, flags)` | Define todos os estados em uma caixa, na mesma ordem, cada um como `block_set` o define. No máximo 4.096 blocos. | `bad_argument` para mais de 4.096 blocos, um lado invertido ou estados que não têm 4 bytes por bloco. Qualquer recusa que `block_set` daria a um dos blocos recusa a caixa inteira, e nada é definido. |
| `block_entity_nbt_read(world, pos)` | O NBT de uma entidade de bloco, como `/data get block` o mostra. | `out_of_region`, `not_found`. |
| `block_entity_nbt_merge(world, pos, nbt)` | Mescla NBT em uma entidade de bloco, como `/data merge block` faz, e a envia aos clientes. | `out_of_region`. `not_found` onde não há entidade de bloco. `bad_layout` para bytes que não são uma única tag NBT, `bad_argument` para uma que não é um compound. `denied` sem `console` para os blocos em que o vanilla só deixa operadores definir dados: blocos de comando, atris, placas, placas suspensas, geradores de criaturas e geradores do desafio. `budget_exceeded` acima de 1 MiB. |
| `container_set_loot_table(world, pos, table, seed)` | Define a tabela de saque ainda não gerada e a semente de um contêiner carregado nesta região, como `/data merge block`. Requer `world_write`. Chame depois de `block_set` para configurar um contêiner recém-colocado na mesma chamada. Zero usa a fonte aleatória normal. | `bad_argument` se o ID for inválido ou o bloco não aceitar uma tabela de saque. |

### Bioma, clima e sufocamento em um bloco {#biome-climate-and-suffocation-at-a-block}

A partir da API 1.144, `RegionCtx` e `ServerCtx` podem ler [`BlockConditions`](api/types.md#blockconditions) de um chunk totalmente carregado. `ChunkView.biome` coleta uma amostra a cada quatro blocos em cada eixo. `block_conditions` lê o bioma determinado para as coordenadas exatas, incluindo mudanças feitas por `fillbiome`. Uma chamada de região vê o bloco atual até que as gravações pendentes entrem em vigor.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, RegistryEntry, World}

fn biome_name(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let here = try ctx.block_conditions(world, pos)
    return try ctx.id_name(RegistryEntry { raw: here.biome })
}
```

`temperature` leva em conta o nível do mar deste mundo. `downfall` pode ser zero mesmo quando a leitura tem sucesso. A falta de dados climáticos resulta em `not_found`. `suffocating` segue a regra atual do bloco, inclusive a posição da tampa de uma caixa de shulker. O dano também depende da posição e da imunidade da entidade. Se uma chamada de servidor receber `conflict` após uma gravação, repita a leitura quando a alteração entrar em vigor.

### Estandartes colocados {#placed-banners}

`placed_banner_layers` lê em ordem a lista de `BannerLayer` de um estandarte no chão ou na parede. Um estandarte sem padrões retorna uma lista vazia. `set_placed_banner_layers` requer `world_write` e substitui apenas os padrões. Passe `[]` para removê-los. O nome, a cor de fundo e a orientação permanecem iguais.

Antes de colocar `block_entity_nbt_merge` na fila, o SDK verifica a lista inteira com o codec de itens se houver camadas, inclusive os padrões nomeados dos pacotes de dados. O inventário permanece intacto. O estandarte inteiro deve caber no limite de leitura de 1 MiB. Em uma chamada de região, as leituras ainda mostram as camadas anteriores até a chamada terminar com sucesso. Outra substituição pode sobrescrever a sua. Um estandarte colocado com `block_set` pode ser pintado a partir da próxima chamada. Sem uma entidade de bloco no lugar, você recebe `not_found`; com uma de outro tipo, `bad_argument`. Se outro estandarte ocupar o lugar antes da gravação, ele recebe os padrões.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.artwork.{BannerLayer, BannerPatternRef, placed_banner_layers, set_placed_banner_layers}

pub fn add_border(ctx: RegionCtx, world: World, pos: BlockPos) ! AbiError {
    var layers = try placed_banner_layers(ctx, world, pos)
    layers.push(BannerLayer { pattern: BannerPatternRef.Named("border"), color: "cyan" })
    try set_placed_banner_layers(ctx, world, pos, layers)
}
```

## Dados e faces dos blocos {#block-data-and-faces}

`BlockFace.relative` conta passos na grade de blocos e retorna `none` se uma coordenada sair do intervalo permitido. Apenas as seis faces do bloco têm eixo (`axis()`) e identificador (`id()`). Este exemplo enche de água a escada de carvalho acima de um bloco sem mudar a forma nem a orientação dela.

```calx
import calcite.{AbiError, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockPos, RegionCtx, World}
import calcite.block_data.{BlockData}
import calcite.blocks.{BlockFace}

fn waterlog(ctx: RegionCtx, world: World, at: BlockPos) ! AbiError {
    let above = BlockFace.Up.relative(at) else return
    let stairs = try BlockData.at(ctx, world, above)
    let dry = try BlockData.parse(ctx, "oak_stairs[waterlogged=false]")
    if not stairs.matches(dry) { return }
    let wet = try stairs.with_property(ctx, "waterlogged", "true")
    try wet.place(ctx, world, above, BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_NEIGHBORS)
}
```

Com `BlockData.parse`, o servidor preenche os valores padrão. `matches` verifica apenas as propriedades indicadas no padrão. `merge` aplica só essas propriedades e exige um padrão lido de uma string para o mesmo tipo de bloco. `text(true)` omite os valores padrão que você não especificou. Um bloco lido do mundo, editado, mesclado ou transformado deixa de ser um padrão: ele corresponde apenas ao seu estado exato, e `merge` o recusa. `transform` usa `blocks_transform` em um único estado. Só `place` altera o mundo e, assim como `block_set`, exige `world_write`.

## Sinalizadores {#beacons}

`Beacon.read` tira uma única cópia do estado na região atual ou no servidor com `whole_world`. O menu e o pagamento permanecem intactos. `tier` é o último nível medido da pirâmide, de 0 a 4. Um sinalizador recém-carregado começa em zero. Se o feixe for bloqueado, o nível anterior pode permanecer. `primary` e `secondary` contêm os valores de `BeaconPower` escolhidos, mesmo que a pirâmide tenha perdido níveis. A ausência de entidade de bloco resulta em `not_found` e outro tipo resulta em `bad_argument`.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.beacons.{Beacon}

pub fn beacon_label(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let beacon = try Beacon.read(ctx, world, pos)
    var label = "{beacon.tier}"
    for effect in beacon.pulse_effects() {
        label.push_str(" {effect.power.id()} {effect.amplifier + 1} ({effect.ticks})")
    }
    return label
}
```

`pulse_effects()` mostra os efeitos que um pulso daria. A função não informa se o feixe está livre nem quem recebeu um efeito. O nível zero ou a ausência de efeito primário resulta em uma lista vazia. A segunda escolha só conta no nível quatro. Repetir o efeito primário aumenta `amplifier` de 0 para 1. Um efeito secundário diferente aparece depois do primário. Cada efeito dura `ticks` ticks de jogo. `Beacon.decode(bytes)` lê um único composto salvo do tipo `minecraft:beacon` de até 1 MiB. Poderes ausentes ou não suportados resultam em `none`. A ausência de `Levels` equivale a zero. Um nível inválido resulta em `bad_layout`.

## Estado salvo das máquinas {#saved-machine-state}

`Machine.read` lê uma entidade de bloco salva na região atual ou no servidor com `whole_world`. O menu e o inventário ficam intactos.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.machines.{FurnaceProgress, Machine}

pub fn furnace_progress(ctx: RegionCtx, world: World, pos: BlockPos) -> FurnaceProgress? ! AbiError {
    let Machine.Furnace(furnace) = try Machine.read(ctx, world, pos) else return none
    return some(furnace.progress)
}
```

- `Furnace` cobre fornalhas, fornalhas potentes e defumadores. `progress` contém os ticks restantes de combustível, os ticks de cozimento decorridos e os dois totais. `fuel_speed` depende do combustível atual. `recipes_used` guarda a contagem por ID de receita até a retirada do resultado. Um zero salvo é diferente de uma chave ausente.
- `HopperState.cooldown` atrasa as transferências enquanto for positivo. Um funil novo pode ter o valor −1. `Crafter` fornece os ticks de animação restantes, o estado de ativação e as travas dos nove espaços na ordem das linhas. Somente o valor 1 ativa `triggered`. Índices repetidos ou fora do intervalo em `disabled_slots` não têm efeito. Espaços com itens continuam ativos.
- `Jukebox` guarda o ID do disco e a posição na lista de reprodução (−1 quando ausente). `elapsed` é a contagem de ticks salva. Zero indica o início da música. Ao parar a reprodução, o disco pode ficar na jukebox sem um contador. Sem um disco, `ticks_since_song_started` é ignorado.
- `Hive` inclui todos os ocupantes salvos de uma colmeia ou de um ninho, seus IDs de entidade e tempos, além da posição opcional da flor. O tempo mínimo de permanência sozinho não determina quando a abelha sairá. `flower_pos` aceita uma lista ou um vetor de números.

`Machine.decode(bytes)` lê um composto NBT salvo de até 1 MiB. Uma entidade de bloco sem suporte gera `bad_argument`, campos inválidos geram `bad_layout` e o excesso de tamanho gera `budget_exceeded`. Versões futuras podem acrescentar variantes de `Machine`.

## Como é um bloco {#what-a-block-is-like}

Estas dizem como é um estado de bloco onde quer que ele seja colocado, tanto para os blocos do vanilla quanto para os dos plugins. Elas chegaram com a API 1.39, não precisam de mundo nem de capacidade e funcionam em todos os escopos depois que os plugins carregam. Só uma chamada de armazenamento, o `init` e o `shutdown` de um provedor de geração do mundo e os handlers dos [eventos de registro de ações](events.md#blocks-items-and-inventories) recebem `wrong_phase`.

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `block_info(state)` | Um [`BlockInfo`](api/types.md#blockinfo): o bloco, a dureza e a resistência a explosões, a luz que ele emite e a que ele tira, o fluido e a entidade de bloco, como ele queima, as faces firmes, o que um pistão faz com ele, o item que o coloca, o quanto ele escorrega, a cor dele em um mapa e bits `BLOCK_FLAG_` como sólido, substituível, que cai ou que precisa de ferramenta. | `bad_argument` para um número que não é um estado. `wrong_phase` durante o carregamento. |
| `block_shape(state, kind)` | As caixas da colisão, com `BLOCK_SHAPE_KIND_COLLISION`, ou do contorno para o qual um jogador aponta, com `BLOCK_SHAPE_KIND_OUTLINE`. 48 bytes cada, e nenhuma para uma forma vazia. | O mesmo, e `bad_argument` para outro tipo de forma. |
| `block_traits(state)` | Desde a API 1.176, o que um bloco pede a um pistão, seus sons e quais faces sustentam um lampião ou um trilho. | O mesmo que `block_info`, e `wrong_phase` até os pacotes de dados serem lidos. |

`calcite.blocks` lê as respostas para você. `breakable`, `burns`, `waterlogged`, `pushable`, `has(info, flags)` e `sturdy(info, face)` recebem um `BlockInfo`. `collision(ctx, state)` e `outline(ctx, state)` dão uma lista de `ShapeBox`, e `top(boxes)`, até que altura elas chegam.

Fogo e lava são perguntas separadas. `catches_fire(info)` diz se o fogo pode se espalhar para um bloco, e `burns_away(info)`, se pode destruí-lo. Com um bloco alagado, nenhuma das duas coisas acontece. `lit_by_lava(info)` diz se a lava por perto pode pôr fogo nele. A lava incendeia um baú, para o qual o fogo não se espalha, mas não um fardo de feno, que queima.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.blocks.{breakable, collision, top}

fn drills(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    let state = try ctx.block_get(world, pos)
    let info = try ctx.block_info(state)
    return breakable(info) and info.hardness <= 1.5f32
}

// How high someone stands on the block there, none for one they'd fall through.
fn floor_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f64? ! AbiError {
    let high = top(try collision(ctx, try ctx.block_get(world, pos))) else return none
    return some(f64(pos.y) + high)
}
```

`BlockTraits.read(ctx, state)` lê `block_info` e `block_traits` juntos. `reaction` é o que o bloco pede a um pistão, e `info.push`, o que um pistão faz com ele. Um baú não pede nada especial e mesmo assim não sai do lugar, por causa da entidade de bloco. `supports(face, support)` diz se uma face sustenta uma alavanca, um lampião ou um trilho. `sounds` tem os sons do bloco conforme os pacotes de dados carregados.

A forma é a do próprio bloco, sem contar nada do que está em volta. No mundo, flores, bambus, espeleotemas pontiagudos e alguns outros ficam um pouco fora do centro, e caixas de shulker, pistões em movimento, andaimes e neve fofa mudam de forma conforme o que contêm ou quem pergunta. Para a forma no lugar em que está, veja [Um bloco onde ele está](#a-block-where-it-stands).

A primeira dessas chamadas faz o servidor calcular todos os estados, uma única vez. Esse tempo não conta para o orçamento de tick de nenhum plugin.

### Nomes de blocos {#block-names}

`block_name(ctx, state)`, de `calcite.item_names`, dá o nome pelo qual os jogadores conhecem um bloco, como um texto que cada cliente mostra no próprio idioma. Precisa da API 1.176.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_names.{block_name}
import calcite.kit.{to_bytes}

pub fn show_block(ctx: RegionCtx, player: Player, state: u32) ! AbiError {
    try ctx.player_send(player, to_bytes(try block_name(ctx, state)), true)
}
```

Não monte a chave de tradução a partir do ID do bloco. Uma tocha, uma placa, uma cabeça ou um estandarte em uma parede tem o nome do que fica de pé, e os clientes não têm nenhum texto para um estandarte de parede. [`id_translation_key`](api/id.md#id_translation_key) dá a chave certa de um bloco, um item ou um tipo de entidade.

O bloco de um plugin recebe uma chave no namespace do plugin, `block.smith.deco.lamp` para `smith:deco/lamp`, que o seu pacote de recursos pode traduzir. Sem tradução, os jogadores veem o caminho com iniciais maiúsculas, `Deco Lamp`.

### Pontos de interesse {#points-of-interest}

Desde a API 1.120, `point_of_interest(ctx, state)` de `calcite.blocks` retorna um `PointOfInterest` ou `none`. Na cabeceira de uma cama vermelha, `kind` vale `minecraft:home`. O pé da cama e a cama de palha não têm ponto de interesse. O bloco de um plugin não tem nenhum por enquanto, seja qual for o do modelo. Versões futuras podem permitir isso.

Para um sino, `kind` vale `minecraft:meeting`, `max_tickets` é 32 e `valid_range` é de 6 blocos. O limite permanece igual quando os mobs ocupam vagas. Uma colmeia tem um ponto de interesse com limite zero. A função converte `not_found` de `block_poi(state)` em `none` e repassa os demais erros. Assim como `block_info`, ela dispensa mundo e permissão.

### Altura do fluido {#fluid-height}

`FluidState.of(info)` lê um `BlockInfo` sem chamar o servidor. Em um bloco seco, `entry` vale `none` e `amount` vale 0. Tanto uma fonte (`source`) quanto um fluido em queda têm quantidade 8. Use `is_falling()` para verificar se o fluido está caindo.

`own_height()` expressa a quantidade em nonos de bloco. `height(above)` retorna 1 se o bloco logo acima contiver o mesmo fluido. Nos demais casos, retorna a altura do próprio fluido no bloco. A fonte e seus estados de fluxo compartilham uma entrada no registro. A água de um bloco alagado também conta como água.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, STATUS_BAD_ARGUMENT, World}
import calcite.blocks.{BlockFace, FluidState}

pub fn fluid_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f32 ! AbiError {
    let here = FluidState.of(try ctx.block_info(try ctx.block_get(world, pos)))
    if here.entry == none { return 0.0f32 }
    let up = BlockFace.Up.relative(pos) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    let above = FluidState.of(try ctx.block_info(try ctx.block_get(world, up)))
    return here.height(above)
}
```

### Corrente de um fluido {#fluid-current}

Desde a API 1.119, `block_fluid_current(world, pos, state)` dá a direção em que um fluido corre em um lugar, que é para onde ele empurra as entidades. É um vetor de comprimento 1, ou zero se o bloco estiver seco ou o fluido estiver parado, e não diz nada sobre a força do empurrão. Passe o resultado de `block_get` para a corrente atual, ou outro estado para testá-lo. Uma borda pode desviar a corrente e uma parede pode dirigir a água em queda para baixo.

Só contam as alterações já aplicadas nos vizinhos. No escopo do servidor, `block_get` mostra um bloco que a chamada acabou de colocar, mas a corrente ainda é a de antes.

Retorna `bad_argument` para estado ou altura inválidos, `out_of_region` ao cruzar o limite de uma região, `not_found` se um chunk vizinho não estiver carregado ou estiver sendo descarregado, e `wrong_phase` na chamada de um provedor ou em uma verificação de permissão.

### Um bloco onde ele está {#a-block-where-it-stands}

Desde a API 1.176, estas chamadas leem um bloco na posição dele, em uma região ou no escopo do servidor. Elas nunca carregam um chunk nem tomam por ar um que falta. Em uma verificação de permissão ou chamada de `mob_ai`, retornam `wrong_phase`.

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `block_shape_at(world, pos, state, kind)` | As caixas que `state` teria ali, no formato de `block_shape`. Flores ficam fora do centro, e uma caixa de shulker está tão aberta quanto a que está ali. | `bad_argument` para um estado, tipo ou altura que não existe. `not_found` onde o chunk não está completo ou está sendo descarregado. `out_of_region` fora da região que chama. |
| `block_ray(world, pos, from, to, blocks, fluids)` | Onde uma linha encontra este único bloco e o fluido dele, o mais próximo primeiro, e por qual lado. Blocos no caminho não a param. | O mesmo, e `conflict` para um bloco que esta chamada do servidor acabou de colocar. |
| `block_signals(world, pos)` | Os sinais de redstone nos seis lados dele, como [`BlockSignals`](api/types.md#blocksignals). | `not_found` ou `out_of_region` para qualquer chunk a até 3 blocos. `conflict` onde as `block_rules` de um plugin decidem a energia por perto. |
| `block_check(world, pos, state)` | Bits de [`BlockCheck`](api/types.md#blockcheck): se `state` poderia ficar ali e se sufocaria alguém. | `not_found` ou `out_of_region` para qualquer chunk a até 1 bloco. |

```calx
import calcite.{AbiError, BlockPos, LIVE_CLIP_OUTLINE, LiveRayHit, RegionCtx, Vec3, World}
import calcite.placed_blocks.{Signals, fit, passable}
import calcite.rays.{Ray}

pub fn has_room(ctx: RegionCtx, world: World, pos: BlockPos, state: u32) -> bool ! AbiError {
    return (try passable(ctx, world, pos)) and (try fit(ctx, world, pos, state)).survives
}

pub fn looked_at(ctx: RegionCtx, world: World, eye: Vec3, look: Vec3) -> LiveRayHit? ! AbiError {
    var ray = try Ray.directed(eye, look, 5.0)
    ray.blocks = LIVE_CLIP_OUTLINE
    return try ray.first_loaded(ctx, world, |_hit| true)
}

pub fn would_light(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    return (try Signals.read(ctx, world, pos)).powered()
}
```

`passable` segue a colisão, e `bounding_box`, o contorno. Um portão de cerca aberto tem caixa, mas não para ninguém. `collision_at` e `outline_at` dão todas as caixas em coordenadas do mundo.

Para cada lado, `Signals` tem o que o bloco dali dá a este (`received`), a energia que ele dá diretamente (`direct`), o que este dá para aquele lado (`given`) e a força do pó dali (`dust`). `power()` é o pó mais forte que dá um sinal a ele, ou 15 se só outra coisa dá. Blocos colocados antes na mesma chamada ainda não contam, nem para `block_check`.

`Ray.on_block` testa um bloco. `Ray.first_loaded` percorre até `limit` blocos, 256 por padrão, e falha no primeiro que não consegue ler, então um contato nunca fica atrás de uma lacuna. Uma linha que cruza mais de `limit` blocos falha com `bad_argument` antes de ler qualquer um. Instâncias live usam `Ray.first_block` e `Signals.live` no lugar. No escopo do servidor, o raio atravessa os blocos removidos nesta chamada. Ao encontrar um bloco que a chamada definiu como algo diferente de ar, a busca para com `conflict` até que a mudança entre em vigor.

## Leitura de placas {#reading-signs}

`Sign.read(ctx, world, pos)` lê uma placa comum ou suspensa já carregada nesta região. No escopo do servidor, exige `whole_world`. `Sign.decode(ctx, bytes)` lê uma única tag composta salva de até 1 MiB em qualquer `Ctx`. O registro inclui `hanging`, `waxed` e `allow_op_features`. A frente `front` e o verso `back` guardam a cor do corante `color`, o brilho `glowing`, as quatro linhas de `messages` e, quando presentes, as de `filtered_messages`. Cada linha mantém o componente original `component` e o texto simples `plain`.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.kit.{Event}
import calcite.signs.{SignView}

pub fn filtered_first_line(ctx: RegionCtx, e: Event) -> String? ! AbiError {
    let side = (try SignView.for_command(ctx, e)) else return none
    return some(side.filtered_lines[0].copy())
}
```

Em `player_sign_command`, `SignView.for_command` lê novamente o lado clicado antes de cada comando. Um comando anterior pode ter alterado a placa. Se ele a removeu, a chamada retorna `none` e os comandos restantes ainda podem ser executados. O evento não informa a preferência de filtragem do jogador. Os indicadores salvos não concedem permissões. Alterar o comando continua exigindo `console`.

`Sign.filtered_side(front)` fornece a mesma visão a partir de um registro salvo. `filtered_lines` sempre contém quatro linhas. `has_filtered_copy` só é verdadeiro quando esse lado tem uma lista `filtered_messages` válida. Se a lista estiver ausente ou malformada, as quatro linhas vêm de `messages` desse mesmo lado.

## Fogueiras {#campfires}

`Campfire.read` lê uma única vez uma fogueira comum ou das almas na região atual ou no servidor com `whole_world`. O codec de itens verifica cada pilha. Use `slots` para ver as quatro posições ou `slot(index)` para validar um índice de 0 a 3. Uma posição vazia tem `item == none` e pode conservar os ticks de `elapsed` e `total`. Editar um `ItemEdit` da cópia mantém o bloco intacto.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.campfires.{Campfire}

pub fn cooking(ctx: RegionCtx, world: World, pos: BlockPos, index: i32) -> String? ! AbiError {
    let fire = try Campfire.read(ctx, world, pos)
    let part = try fire.slot(index)
    let stack = part.item else return none
    return some("{stack.item_id()} {part.elapsed}/{part.total}")
}
```

`Campfire.decode(ctx, bytes)` aceita um único composto salvo do tipo `minecraft:campfire` de até 1 MiB. `Items` pode estar ausente ou conter só as posições ocupadas. Cada pilha precisa de um `Slot` distinto do tipo byte de 0 a 3. Os valores ausentes em `CookingTimes` e `CookingTotalTimes` começam em zero. Só contam os quatro primeiros inteiros de cada vetor. Outro tipo de entidade de bloco resulta em `bad_argument`. Posições ou tempos malformados resultam em `bad_layout`. Os erros do bloco e dos itens são propagados.

## Suportes de poções {#brewing-stands}

`BrewingStand.read(ctx, world, pos)` lê de uma só vez os quatro contadores do menu na região atual ou no servidor com `whole_world`. O primeiro par mostra o tempo restante e a duração total em ticks. O segundo mostra as cargas restantes e o total fornecido no último abastecimento. Ainda pode haver combustível sem uso no espaço reservado a ele.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.brewing_stands.{BrewingStand}
import calcite.kit.{Event}

pub fn brew_status(ctx: RegionCtx, event: Event) -> String ! AbiError {
    let stand = try BrewingStand.from_event(ctx, event)
    return "{stand.ticks_left}/{stand.total_ticks} {stand.fuel}/{stand.total_fuel}"
}
```

Em `brew_start` o suporte já gastou uma carga. As alterações na duração proposta entram em vigor ao fim dos manipuladores. Em `brew` falta um tick, antes de qualquer reabastecimento nesse tick e do consumo do ingrediente.

`BrewingStand.decode(bytes)` recebe uma única tag composta salva de `minecraft:brewing_stand` com até 1 MiB. Os valores ausentes de `ticks_left` (`BrewTime`), `total_ticks` (`total_brew_time`), `fuel` (`Fuel`) e `total_fuel` usam os padrões 0, 400, 0 e 20, respectivamente. Um suporte novo salva 0 nos dois totais até a primeira poção e a primeira recarga, então verifique-os antes de dividir. Um contador sem valor numérico gera `bad_layout`. Outra entidade de bloco gera `bad_argument`.

## Quando os blocos são definidos {#when-blocks-are-set}

As escritas de uma chamada não são definidas enquanto ela roda. O host confere cada uma quando a chamada a faz e a guarda com a chamada. Só uma chamada que dá certo define os blocos dela: uma que retorna um erro, falha ou fica sem tempo não define nenhum, enquanto uma chamada anterior no mesmo passo ainda define os dela.

Os blocos são definidos quando termina o passo que fez a chamada. Um passo é um comando, um pacote e os eventos que ele dispara, a resposta a uma sugestão, a saída de um jogador, ou o tick de um bloco ou de uma entidade. A entrada de um jogador é um passo próprio quando entra no jogo. Um tick roda os callbacks dos jogadores em três passos, nesta ordem: a E/S concluída, as mensagens entregues quando o tick começa, as entradas cujos callbacks ainda não rodaram e o `tick_start`; o tick global com suas mensagens e tarefas globais; e depois as demais mensagens e tarefas que vencem nesse tick. Um passo posterior vê os blocos definidos por um anterior, mas uma tarefa não vê os blocos definidos por outra tarefa que vence no mesmo passo. Os blocos são definidos na ordem em que as chamadas os fizeram, depois do que o passo enfileirou antes deles. O que definir os blocos dispara vem em seguida, rodada a rodada: atualizações de vizinhos, callbacks de blocos e as escritas que eles fazem. Uma cadeia com mais de 512 rodadas para aí, e o servidor registra quantos blocos pulou. Definir um bloco e o callback que ele dispara ocupam uma rodada cada, então um callback que define um bloco que o chama de novo se repete umas 256 vezes.

Os handlers de `tick_end` formam um passo separado após o processamento dos mundos e das conexões. As escritas na fila são aplicadas juntas quando o handler global termina.

O que os handlers de um evento sobre um bloco fazem com os blocos já está feito quando o servidor continua com o evento. São eles `block_break`, `explosion_blocks`, `sign_change`, `player_interact_block`, `player_hit_block`, `bucket_use` e `block_harvest`. Se um handler de `block_break` coloca outro bloco no lugar do que está sendo quebrado, é esse que quebra e solta itens. Se coloca ar, nada cai.

Então nem a chamada nem os handlers depois dela no mesmo passo leem as escritas dela: `block_get` logo depois de `block_set` dá o estado antigo. O host não consegue mostrar uma escrita antes de defini-la, porque o que o `setBlock` deixa pode ser diferente do estado pedido. Areia definida no ar cai, uma tocha sem nada embaixo se solta, e o `onPlace` de um bloco pode mudá-lo. Definir os blocos só depois que a chamada dá certo também faz uma chamada que falha no meio deixar o mundo como estava.

## Geradores do desafio e cofres {#trial-spawners-and-vaults}

`TrialSpawner.read` e `Vault.read` leem, cada um, um bloco carregado e a respectiva entidade de bloco salva na região atual ou no servidor com `whole_world`. O bloco fornece `phase` e `ominous`. Os dados retornados se limitam a esses dois valores, aos tempos e aos alcances. Não incluem listas de jogadores nem recompensas.

`cooldown_ends_at`, `next_mob_spawns_at` e `state_updating_resumes_at` do cofre são tempos absolutos em ticks do jogo. Zero indica que o prazo está indefinido. Passe o mesmo valor de `server_tick()` para `ticks_until` em todos os prazos. Se o prazo já venceu, o resultado é zero. O prazo por si só não permite prever a geração de uma criatura nem a entrega de uma recompensa.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.trials.{TrialPhase, TrialSpawner, Vault, ticks_until}

pub fn timers(ctx: RegionCtx, world: World, spawner: BlockPos, vault: BlockPos) -> (i64, i64) ! AbiError {
    let trial = try TrialSpawner.read(ctx, world, spawner)
    let lock = try Vault.read(ctx, world, vault)
    let now = try ctx.server_tick()
    let cooldown = if trial.phase == TrialPhase.Cooldown { ticks_until(now, trial.cooldown_ends_at) } else { 0i64 }
    return (cooldown, ticks_until(now, lock.state_updating_resumes_at))
}
```

No gerador, os valores padrão de `target_cooldown_length` e `required_player_range` são 36.000 ticks e 14 blocos (1–128). No cofre, `activation_range` e `deactivation_range` têm como padrão 4 e 4,5 blocos. Para `decode(state, bytes)`, use o `BlockData` correspondente e a tag salva completa do mesmo tick, de até 1 MiB. Tipos incompatíveis resultam em `bad_argument`. Tempos ou alcances inválidos resultam em `bad_layout`.

### Configurações do gerador {#spawner-settings}

Use `calcite.spawners` para editar uma cópia. `SpawnerSettings.read` lê um gerador de criaturas. `decode(bytes)` espera a etiqueta salva completa com o ID `minecraft:mob_spawner`. Um atraso de `-1` solicita um novo sorteio. Um alcance de jogador igual a `0` impede a ativação. Um valor negativo dispensa a verificação de distância.

`TrialSettings.read` mantém `normal` e `ominous` separados. `TrialConfig.Named` preserva a chave do registro. `TrialConfig.Inline` contém as regras de geração e as recompensas com seus pesos. `targets(additional_players)` arredonda para baixo depois de contar os jogadores além do primeiro. O exemplo prepara uma alteração apenas para a configuração sombria definida diretamente.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.spawners.{TrialConfig, TrialSettings}

pub fn wave_delay(ctx: RegionCtx, world: World, pos: BlockPos) -> List<u8>? ! AbiError {
    var settings = try TrialSettings.read(ctx, world, pos)
    let TrialConfig.Inline(current) = settings.ominous.copy() else return none
    var wave = current
    wave.ticks_between_spawn = 80
    settings.ominous = TrialConfig.Inline(wave)
    return some(try settings.patch())
}
```

A leitura verifica os tipos dos campos para que você possa corrigir valores salvos fora do comum. `patch()` valida e retorna apenas os campos que diferem da leitura original. Se nada mudou, retorna uma etiqueta composta vazia. Uma lista alterada substitui a lista inteira e preserva os campos extras das entradas que você mantiver.

No mesmo callback, use `block_entity_nbt_merge` no bloco que você leu para enfileirar a alteração. São necessárias as permissões `world_write` e `console`. O servidor verifica o bloco e aplica suas próprias regras de gravação. Depois de cada mesclagem, leia o bloco novamente antes de fazer outra alteração.

Nos dois tipos de gerador, mudar `potentials` mantém a criatura já escolhida. Uma mesclagem não pode excluir chaves. Se substituir `next_spawn` em um gerador de criaturas fizer com que se percam regras, equipamentos ou outros dados, `patch()` retorna `bad_argument`. Substitua `potentials` e defina `delay = -1` para que ocorra um novo sorteio na ativação. `SpawnPotential.of` verifica a sintaxe do ID sem consultar o registro de criaturas. No gerador do desafio, o tempo de recarga e o alcance de detecção de jogadores são somente leitura.

## Restaurar mudanças {#restoring-changes}

A API 1.5 adiciona `world_restore(world, plan)`, que desfaz um grupo de mudanças relacionadas, como um baú quebrado, os itens que ele derrubou e o que os jogadores pegaram deles. Ela só muda essas coisas se os blocos, os itens e os slots ainda tiverem o que o plano espera. Caso contrário, informa um conflito e não muda nada.

Para [recuperar com verificação do estado](inventories.md#inventory-recovery), combine `Recovery.world` com `Recovery.set_block`, `Recovery.held` com `Recovery.set_held` ou `Recovery.entity` com `Recovery.invert_entity`. Passe o instantâneo completo. O servidor pode recusar um alvo não carregado ou uma operação inversa insegura. Verifique `status` e `durability` no recibo de cada bloco. Linhas em mundos diferentes são confirmadas de forma independente.

A chamada exige `world_write` e `action_audit`, que precisa de um [`grant`](events.md#events-that-need-another-capability) do operador com `require-trusted-plugins=true`, e um handler de `"world_restore_result"`, o único lugar onde o resultado chega. Faça a chamada a partir de uma chamada de região, como um comando ou uma tarefa. Os handlers dos [eventos de registro de ações](events.md#blocks-items-and-inventories) não podem fazê-la, então guarde os registros deles com `data_write` e monte o plano a partir deles depois.

O plano é um composto NBT:

| Chave | Contém |
| --- | --- |
| `key` | Um Long opcional, devolvido no resultado. |
| `flags` | Flags `BlockUpdate` opcionais para os blocos, um Int. Precisam incluir `BLOCK_UPDATE_SUPPRESS_DROPS` e `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`, então um contêiner que o plano substitui não derruba nada. O padrão adiciona `BLOCK_UPDATE_NEIGHBORS \| BLOCK_UPDATE_CLIENTS`. |
| `blocks` | Os blocos a definir. Cada um tem `pos` (três inteiros), `expect` (o estado que precisa estar lá, como o `after` de um registro de quebra o escreve), `state` (o estado a definir, como o `before` dele o escreve), um `expect_entity` opcional (a entidade de bloco que precisa estar lá; sem ele, nenhuma) e um `entity` opcional (os dados da nova entidade de bloco, no lugar dos que ela tinha, então um contêiner fica só com os `Items` que ele dá; um `minecraft:vault` mantém o `server_data` dele se este não trouxer um). Sem `entity`, a entidade de bloco fica como definir o bloco a deixa. |
| `items` | Itens derrubados a recolher. Cada um tem `uuid` (a string UUID da entidade de item, como `spills` e os registros de coleta a dão), `expect` (a pilha que ele precisa ter, quantidade incluída) e um `take` opcional (quantos, de 1 até a quantidade da pilha; o padrão é todos). |
| `slots` | Slots de jogador a definir. Cada um tem `player` (uma string UUID), `slot` (um slot de menu de 9 a 45, numerado como os registros de coleta numeram), um `expect` opcional (a pilha que precisa estar lá; omita para um slot vazio) e um `set` opcional (a pilha a colocar; omita para esvaziá-lo). |

Um plano nomeia no máximo 4.096 entradas, e nenhuma duas vezes. O host confere o plano quando a chamada é feita:

- `bad_argument` para um plano vazio ou malformado, um estado que não pode ser interpretado, uma pilha que não é uma pilha, um `take` fora do intervalo, um slot cujo `set` é o seu `expect` ou `flags` sem `BLOCK_UPDATE_SUPPRESS_DROPS` e `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`. Também para um `entity` cujos `Items` não são cada um uma pilha com um `Slot` próprio e quantidade de 1 ou mais, ou que se encheria sozinho: um com `LootTable` ou `ejecting_loot_table`, ou com um componente `container` ou `container_loot`, com ou sem `minecraft:`.
- `conflict` para um plano que deixaria mais de algum item do que encontra. Para cada tipo de item (o ID e os componentes dele), o que as tags `entity` do plano têm acima do `expect_entity` delas, mais o que as pilhas `set` têm acima do `expect` delas, não pode passar do que os `items` recolhem. Um `entity` tem as pilhas dos seus `Items`, `Book`, `RecordItem` e `item`, e as do `server_data.items_to_eject` de um `minecraft:vault`; um bloco sem ele não conta, nem o `server_data` de um `expect_entity` quando o `entity` não traz um, porque o `minecraft:vault` o mantém. Os blocos em si não contam, nem aquilo de que são feitos, como os `sherds` de um vaso decorado, nem itens dentro de outros itens, como o conteúdo de uma caixa de shulker. Então recolha também o item que o próprio contêiner quebrado derruba, além do conteúdo dele. A verificação impede que desfazer copie itens; ela não limita o que `world_write` pode criar de outras formas.
- `out_of_region` para um bloco fora da região que chama, e `wrong_phase` e `stale_handle` onde `block_set` os daria. Os itens podem estar em qualquer lugar do mundo, e os slots podem ser de qualquer jogador online. Um plugin sem assinatura de `"world_restore_result"`, ou uma chamada que não pode fazê-la, também recebe `wrong_phase`.
- `budget_exceeded` para um plano com mais de 4.096 entradas ou 1 MiB, ou quando 256 restaurações já estão esperando.

O plano roda quando o próximo tick começa, no máximo 16 por tick na ordem em que foram feitos, e no máximo 256 esperam somando todos os plugins, contando os que rodam neste tick e os resultados ainda não entregues. Então o servidor compara cada entrada com o mundo:

- Um bloco entra em conflito se o chunk dele não está totalmente carregado (`unloaded`), se o estado ou a entidade de bloco dele não são o que o plano espera (`changed`), se ele tem um `entity` e o `state` dele não tem uma entidade de bloco que o receba (`no_block_entity`), ou se a caixa de outro plugin o recusa (`guarded`).
- Um item entra em conflito se não há nenhum item derrubado com o UUID dele naquele mundo (`missing`), se a pilha dele não é `expect` (`changed`), ou se a caixa de outro plugin o recusa (`guarded`). Um item que se juntou a outro, entrou em um funil ou sumiu está faltando.
- Um slot entra em conflito se o jogador dele não está online (`offline`), ou se o slot não tem `expect` (`changed`). Um UUID de jogador duplicado resulta em `ambiguous`.

Se algo entra em conflito, o servidor não muda nada. Caso contrário, ele recolhe os itens, define os slots e depois define os blocos em ordem, cada um com o `entity` dele. Só quando todos estão definidos, e se os `flags` têm `BLOCK_UPDATE_NEIGHBORS`, os vizinhos deles são avisados, na mesma ordem, para que a saída de um bloco não quebre outro que o plano define, como a base de um pistão depois da cabeça. As atualizações de forma ainda acontecem quando cada bloco é definido, então um plano que remove um bloco e o que está apoiado nele deve listar primeiro o que está apoiado. Nos dois casos, cada handler de `"world_restore_result"` do plugin recebe um `record` uma vez, um tick depois o handler para o qual o orçamento do plugin não tinha mais tempo, com:

| Chave | Contém |
| --- | --- |
| `schema` | Int 1. |
| `key` | O `key` do plano, se ele tinha um. |
| `tick`, `time` | O tick do servidor e o horário Unix em milissegundos. |
| `world` | O ID da dimensão. Omitido se o mundo foi descarregado. |
| `outcome` | `"applied"` ou `"conflict"`. |
| `status` | Desde a versão 1.192, `applied`, `partial`, `failed` ou `conflict`. O campo antigo `outcome` ainda pode indicar `applied` quando alguma linha falha. |
| `entries`, `failed_count`, `complete` | Total de entradas e número de entradas sem sucesso, ambos do tipo Int. `complete` vale Byte 1 apenas quando tudo dá certo. |
| `conflicts` | Um composto por conflito: `kind` (`"block"`, `"item"`, `"slot"` ou `"world"`), `index` (a posição dele na lista do plano), `reason` (`"unloaded"`, `"changed"`, `"missing"`, `"offline"`, `"ambiguous"`, `"no_block_entity"` ou `"guarded"`) e, para `changed`, `found`: o estado como texto, ou a entidade de bloco, a pilha ou o slot encontrados, um composto vazio se não havia nada. Vazio quando aplicado. |
| `op` | Quando aplicado, o número de ação local da sessão, do mesmo contador que o `op` dos registros. |
| `failed` | Quando aplicado, um composto por entrada que não teve efeito, com `kind`, `index` e `reason` `"failed"` ou `"not_applied"`: um item cuja quantidade não pôde ser definida, ou um bloco que não era o `state` dele depois que todos foram definidos, como uma TNT acesa ao ser colocada, ou cujo `entity` não carregou ou perdeu uma pilha que dava, como uma num slot que o contêiner não tem. Ausente quando todas as entradas tiveram efeito. Quando a retirada de itens falha, as linhas ignoradas recebem o motivo `not_applied`. |
| `trimmed` | Byte 1 quando o registro passaria do limite de 1 MiB dos eventos, então o `found` de cada conflito fica de fora. |

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "undo", name: "Undo", version: "0.1.0")
pub struct Undo {
    restored: Restored
}

@on("world_restore_result")
pub fn restored(ctx: GlobalCtx, e: Event) ! AbiError {
    let Tag.Compound(record) = e.fields.find("record") else return
    let Tag.String(status) = record.find("status") else return
    let Tag.Byte(complete) = record.find("complete") else return
    let Tag.Int(failures) = record.find("failed_count") else return
    let request: i64? = e.get("request")
    try ctx.log(LOG_LEVEL_INFO, "Restore {request ?? 0} {status}, complete={complete}, failed={failures}")
}
```

## Proteger, registrar e editar um mundo {#protect-log-and-edit-a-world}

A API 1.11 tem chamadas próprias para proteção de regiões, registro de mudanças e edições grandes. `calcite.world_tools` as oferece com tipos. Peça `action_audit` para ler as mudanças e `world_write` para o resto. As chamadas diretas são `world_changes_watch`, `world_changes_read`, `world_guards_set`, `world_guards_read`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_feature_preview`, `world_copy`.

`set_guards` substitui as caixas que este plugin protege num mundo. O servidor as aplica sozinho, sem chamar o plugin, a explosões, fogo, fluidos, pistões, criaturas, crescimento e às outras causas de [`world_guards_set`](api/world.md#world_guards_set). Use `deny_from_outside` para parar a água ou um pistão na borda sem afetar os de dentro. Em caixas sobrepostas, vale a de maior prioridade que menciona a causa. As caixas sobrevivem a uma recarga e a uma falha que desative o plugin, então defina-as de novo só quando mudarem. Elas são salvas com o mundo, então valem desde o primeiro tick após um reinício, e as de um plugin ausente esperam por ele. Se o arquivo em que elas ficam, `data/calcite/guards.dat` na pasta da dimensão, estiver danificado, elas não protegem nada até o plugin defini-las de novo. O log do servidor então diz qual é o mundo, e o arquivo é mantido como `guards.dat_old`.

As mesmas caixas impedem jogadores de quebrar, construir, abrir recipientes, usar portas, ferir animais e as demais ações, de `ACT_BREAK` a `ACT_WARP`; `all_player_acts` reúne as habituais. `members` escolhe qual das listas dadas a `set_guards` pode fazê-las, `exempt` lista jogadores que nenhuma caixa recusa, `message`, de no máximo 65.535 bytes, é mostrada a quem é recusado e `corners` recorta a caixa num polígono.

As caixas também podem recusar entrar (`ACT_ENTER`) e sair (`ACT_LEAVE`), soltar e pegar itens, pérolas do Ender e fruta do coro e, com `all_commanded`, o que comandos e outros plugins mudam. As caixas de um plugin nunca o impedem, e um comando ou uma edição feitos para um membro passam. Isso inclui as entidades que eles adicionam, mudam ou removem, como fazem `/summon` e `/kill`. `ACT_ARRIVE` recusa chegar pelo teletransporte de um comando, ao entrar no servidor ou ao renascer, e quem fosse entrar ou renascer ali vai para o ponto de surgimento do mundo. `ACT_HEAL` e `ACT_HUNGER` param a cura natural e a fome, também para os membros. Com `mobs`, o que uma caixa diz do surgimento trata só desses tipos de entidade. Dê um `tag` a uma caixa e `"player_boxes_changed"` avisa este plugin quando um jogador entra ou sai, seja como for. Para decidir você mesmo uma ação, cancele `"block_break"`, `"block_place"`, `"player_interact_block"`, `"player_interact_entity"` ou [`"player_attack_entity"`](events.md).

A partir da API 1.40, uma caixa pode tratar só de algumas coisas. `types` nomeia blocos, tipos de entidade e itens, ou tags deles depois de um `#`, inclusive as do próprio plugin, e tudo o que a caixa diz passa a valer para essas coisas ou, com `all_but`, para todo o resto. As caixas de prioridade menor decidem o restante. Assim, um lote que recusa construção ainda pode deixar qualquer um pôr tochas, com uma segunda caixa por cima, que `Guard.about` cria a partir da primeira. O que um mob ou uma explosão faz é julgado pela entidade por trás. O que o mundo faz, pelo bloco que cresce, se espalha, se decompõe ou derrete, ou pelo que o lugar dele vira. O que um jogador usa para construir, coloca ou muda é julgado pelo item e pelo bloco ou entidade, e basta que um deles esteja em `types`. Onde o item não participa, como ao ajustar um repetidor, girar o que está em uma moldura ou sentar em uma almofada, vale só o bloco ou a entidade, e o mesmo para quebrar, bater, abrir e usar. Uma lista vazia não trata de nada. `all_typed` tem as causas que uma caixa dessas pode nomear, e `set_guards` falha com `bad_argument` para outra. Um nome que o servidor não tem não trata de nada, e uma tag acompanha `/reload`.

Use `types` para proteger as criaturas do próprio plugin contra ataques de jogadores. Como na versão 1.0, caixas sem `types` ainda protegem objetos com `pickable` contra golpes diretos e projéteis por meio de `ACT_BREAK` e `ACT_PLACED_HURT`. Tags e nomes como `:bat` só funcionam em `types`. A lista antiga `mobs` continua usando IDs de tipos de entidade apenas para o surgimento de criaturas. Só as listas usadas por `types` contam para o limite de 65.536 nomes por chamada, e cada lista compartilhada conta uma única vez.

Algumas das flags que um plugin de regiões costuma ter, como caixas:

| Flag | Causa | `types` |
| --- | --- | --- |
| `enderman-grief` | `CAUSE_MOB` | `minecraft:enderman` |
| `snowman-trails` | `CAUSE_MOB` | `minecraft:snow_golem` |
| `snow-fall` | `CAUSE_FREEZE` | `minecraft:snow`, `minecraft:powder_snow_cauldron` |
| `ice-form` | `CAUSE_FREEZE` | `minecraft:ice` |
| `leaf-decay` | `CAUSE_DECAY` | `#minecraft:leaves` |
| `crop-growth` | `CAUSE_GROWTH` | `#minecraft:crops` |
| `sleep` | `ACT_USE` | `#minecraft:beds` |
| `lighter` | `ACT_BUILD` | `minecraft:flint_and_steel`, `minecraft:fire_charge` |
| `item-frame-rotation` | `ACT_BUILD` | `minecraft:item_frame`, `minecraft:glow_item_frame` |
| `enderpearl` | `ACT_WARP` | `minecraft:ender_pearl` |
| `chorus-fruit-teleport` | `ACT_WARP` | `minecraft:chorus_fruit` |

Uma caixa é consultada sobre o bloco que um jogador quebra ou coloca, com a outra metade dele, e não sobre o que vai junto. Uma que conserva placas, tochas ou trilhos deixa alguém cavar o bloco em que estão, o que os solta, e uma que conserva a grama baixa, a neve ou a água deixa construir dentro delas. Nomeie também aquilo sobre o que estão, ou cancele `"block_break"` e `"block_place"`. O que outro plugin faz de um bloco em `"block_place"` não é consultado de novo. Acender um creeper é `ACT_USE_ENTITY`, sobre o creeper, então `lighter` não impede isso. Golens e withers são a exceção: se uma caixa recusar a mudança de um bloco do padrão, ou o baú que um golem de cobre deixa, nada é construído e todos os blocos ficam.

Pôr um item em uma moldura e girá-lo ali são a mesma ação, e montar um mob e alimentá-lo também. Uma caixa que impede `#minecraft:logs` de crescer deixa uma árvore sem tronco, então nomeie a muda para impedi-la inteira. Camas e âncoras de renascimento explodem sem uma entidade por trás, então só uma caixa com `all_but` ou sem `types` as impede.

`joined` faz das caixas com o mesmo número um só lugar para `deny_from_outside`: água, lava e pistões passam de uma para a outra, mas continuam sem entrar de nenhum outro lugar. É para terrenos feitos de várias caixas. As caixas de outro plugin com esse número são separadas das suas.

`message` é texto simples. Para cores, traduções ou texto ao passar o cursor, dê a `text` um componente, como `try Text.parse("<red>This plot is taken").component(ctx)`. Um `translate` com um `fallback` mostra a cada jogador o idioma dele quando um pacote de recursos o tem. Ele é enviado de novo a cada clique recusado, então mantenha-o curto. `set_guards` falha com `bad_argument` para um `text` de mais de 64 KiB.

`read_guards` devolve as caixas deste plugin como `set_guards` as recebe, com a prioridade mais alta primeiro. Serve para verificar o que um mundo ainda tem depois de reiniciar, ou para um plugin que não guarda nada próprio. Dá o que vale agora, ou seja, não o que a mesma chamada acabou de definir, e lê todas as caixas a cada vez, então não o chame a cada tick.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{read_guards, set_guards}

@plugin(id: "signs", name: "Signs", version: "0.1.0", api: "1.40")
pub struct Signs {
    sign: Sign
}

@command("sign")
pub fn sign(ctx: RegionCtx) -> Text ! Text {
    let count = match repaint(ctx) { ok(n) => n, err(e) => fail Text.plain("failed {e.code}") }
    return Text.plain("{count} boxes")
}

// Puts one message on every box this plugin has in the world.
fn repaint(ctx: RegionCtx) -> usize ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    var mine = try read_guards(ctx, world)
    let text = try Text.parse("<red>This plot is taken").component(ctx)
    for i in 0..mine.guards.len() { mine.guards[i].text = text.copy() }
    try set_guards(ctx, world, mine.guards, mine.members, mine.exempt)
    return mine.guards.len()
}
```

As caixas não distinguem os tipos de dano. [`"entity_damage"`](events.md) distingue, então cancele esse evento. Este exemplo cria um terreno com duas caixas e duas exceções:

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_BUILD, ACT_USE, CAUSE_MOB, Guard, all_fluids, all_player_acts, mask_of, set_guards}

@plugin(id: "plots", name: "Plots", version: "0.1.0", api: "1.40")
pub struct Plots {
    plot: Plot
}

@command("plot")
pub fn plot(ctx: RegionCtx) ! Text {
    match lay_out(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay_out(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let house = Guard {
        min: BlockPos { x: 0, y: -64, z: 0 },
        max: BlockPos { x: 31, y: 319, z: 31 },
        deny: all_player_acts(),
        deny_from_outside: all_fluids(),
        message: "This plot is taken",
        joined: 1,
    }
    // Water may run from the house into the garden, but not in from the street.
    var garden = house.copy()
    garden.min.x = 32
    garden.max.x = 47
    // Anyone may put down torches and beds in the house, and sleep there.
    var guests = house.about(["minecraft:torch", "#minecraft:beds"], allow: mask_of([ACT_BUILD, ACT_USE]))
    guests.priority = 1
    // Endermen leave the garden alone. A snow golem still leaves its trail.
    let endermen = garden.about(["minecraft:enderman"], deny: mask_of([CAUSE_MOB]))
    try set_guards(ctx, world, [house, garden, guests, endermen])
}
```

`watch_changes` guarda cada mudança posterior de um bloco do mundo, e dos slots de recipientes e dados de entidades de bloco, a menos que `data` seja false. Cada mudança indica a causa e, quando o servidor sabe, o jogador ou a entidade, o plugin e o bloco de origem. A de um comando indica o jogador que o executou. A geração do mundo não é registrada. Com `items`, guarda também o caminho de cada item solto: solto, pego, unido a outro ou perdido, com seu UUID em `ItemIds.of`. O que um jogador arremessa tem esse jogador como causa, assim como o que cai de um bloco que ele minera ou de uma criatura que ele mata corpo a corpo. Só um item arremessado tem `thrower` no seu `ItemIds`: o jogador ou a criatura que o arremessou. Se a causa for um jogador diferente do `thrower`, foi uma criatura que o arremessou por causa dele, como um allay ou um golem de cobre pode fazer. Um que passa por um portal é perdido num mundo e surge no outro, ambos com `CAUSE_PORTAL`, e mantém seu `thrower`. Se um comando ou um plugin o leva para lá, essa é a causa. Com `entities`, guarda molduras, quadros, suportes de armadura, barcos, carrinhos e cristais do End colocados e perdidos, com os dados para repô-los.

Com `held`, a partir da API 1.42, guarda também cada slot que muda em uma moldura, um suporte de armadura, um barco com baú, um carrinho com baú ou com funil e o baú de ender de um jogador. `HeldChange.of` lê uma mudança dessas: o UUID da entidade ou o dono do baú de ender, o slot, a pilha antes e depois e quanto o item de uma moldura está girado. Também ativa `entities`, porque uma entidade colocada ou perdida com itens dentro dá uma única mudança, com tudo o que contém nos dados. Um chunk que carrega ou descarrega não muda nada. Quando uma pilha passa entre uma entidade e um bloco ou um item solto, a mudança da entidade pode vir depois da outra. A mudança de um baú de ender fica no lugar do dono, no mundo em que ele está. Burros e outros animais com baús, e o que os mobs vestem, não são guardados. Um servidor mais antigo recusa `held` com `bad_argument`.

Para repor uma pilha dessas, veja primeiro se o slot ainda tem o que a mudança deixou nele, porque nenhuma destas chamadas faz isso.

- Uma moldura: `entity_nbt_merge` com `Item` e `ItemRotation`. Um `Item` de `minecraft:air` a esvazia.
- Um barco com baú ou um carrinho: `entity_nbt_merge` com `Items`, que substitui a lista inteira. Pegue a lista de `entity_nbt_read` e mude o slot nela.
- Uma que não existe mais: `Edit.add_entity` com os dados do `CHANGE_ENTITY_GONE` dela, que tem tudo o que ela continha.
- Um baú de ender, enquanto o dono está online: `item replace entity <name> enderchest.<slot> with <item>`, executado com `command_run_console`.

Leia as páginas com `read_changes` e guarde cada uma antes de continuar a partir do seu `next`, que permite ao servidor esquecer as anteriores. Se `missed` não for 0, o plugin leu devagar demais e essas mudanças se perderam. `MISSED_UNKNOWN` não é uma quantidade, e sim indica um número de um registro anterior.

Cada mundo tem seu próprio registro de mudanças, com seus próprios números, e esse registro não é salvo em disco. Um novo começa quando o servidor inicia, inclusive num reinício a quente, quando o mundo é carregado de novo e quando um plugin começa a observar um mundo que nenhum observava. Um `next` de um registro anterior dá uma página a partir da mudança mais antiga guardada, com `missed` igual a `MISSED_UNKNOWN`, mesmo que o plugin tivesse lido tudo. Recarregar um plugin não começa um registro novo. `"server_stopping"` ainda pode ler o registro, então leia até o fim ali, e também em `"tick_end"` se nada pode se perder em um crash. `on_unload` não pode. Guarde com cada página se o `waiting` dela era 0. Depois de um reinício, isso diz se o plugin estava atrasado. O que mudou depois da última leitura, enquanto os jogadores saíam e o servidor parava, não é guardado para nenhum plugin.

`Edit` reúne blocos para `queue`, que os distribui entre ticks e carrega os chunks necessários. Defina cada bloco uma só vez, pois as partes de uma edição grande andam lado a lado. `read_edit` dá o progresso e, no fim, as linhas que a desfazem. `queue_rows` as aplica e deixa os blocos que mudaram depois. Se uma edição definiu alguns blocos duas vezes e desfazê-la ocupa mais de uma página, ponha cada página na fila quando a edição da anterior terminar, ou alguns desses blocos ficam como estão. Uma edição não sobrevive à parada do servidor. Os blocos protegidos pela caixa de outro plugin contam como conflitos. A partir da API 1.31, `refused` só conta esses conflitos com `stream: true` e fica em zero nos demais casos. `set_line` e `fill` ocupam o mesmo que um bloco para cada fileira a leste, `set_biome` define biomas, e `add_entity` e `remove_entity` adicionam e removem entidades; tudo isso volta ao desfazer. Uma célula com vários biomas só recupera o do canto mais baixo. Se a edição guarda linhas de desfazer e não consegue gravar o NBT de uma entidade de bloco, o bloco fica intacto e a edição conta uma falha em `failed`. Só com `stream: true` a edição também pula o bloco ou a entidade e conta uma falha se a linha de desfazer e o cabeçalho de página de 64 bytes juntos passarem de 1 MiB. O que quebra ao lado de uma edição não está no que se desfaz, como uma tocha em uma parede que ela tirou ou a outra metade de uma porta. Passe `flags: BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_KNOWN_SHAPE` e eles ficam como estão.

`copy_area` copia uma caixa de até 268.435.456 blocos, perto ou longe, com os dados das entidades de bloco e, se pedido, os biomas e as entidades. Leia as linhas com `read_edit` quando terminar e cole cada página com `paste`, deslocada o quanto quiser, ou passe por `rows_in` para girá-las ou filtrá-las antes. Enquanto uma edição ou cópia está em andamento num mundo, os quadros e as molduras dele não caem se faltar a parede, então podem ser colados antes dela. As cópias, edições e linhas de desfazer de um plugin ocupam no máximo 64 MiB num mundo, e a que não encontra mais espaço para ali com `EDIT_STOPPED` ou, com `stream: true`, espera que as linhas dela sejam lidas. Com `stream: true`, a cópia para antes de uma linha que, junto com o cabeçalho de página de 64 bytes, passaria de 1 MiB. Consultar as caixas leva bem menos de um microssegundo, por mais que existam, observar acrescenta um pouco a cada mudança de bloco, e nada é registrado num mundo que nenhum plugin observa.

A partir da API 1.186, `preview_feature` testa uma feature como `minecraft:oak` em uma posição sem mudar o mundo, inclusive as de pacotes de dados e plugins. Acompanhe-a com `read_edit`, cujas linhas são os blocos que ela colocaria, e coloque-as com `queue_rows`, ou com `paste` para movê-las ou girá-las. Elas respeitam as caixas de outros plugins e podem ser desfeitas como qualquer edição, e a mesma semente dá as mesmas linhas enquanto o mundo ali não mudar. `failed` conta as entidades que a feature adicionaria, que ficam fora das linhas, assim como os ticks de bloco e as atualizações de vizinhos. Uma prévia que termina com `EDIT_STOPPED` tem -1 em `failed` quando a feature não existe e -2 quando ela falhou no meio. Com 0 ou mais, faltou espaço e as linhas não estão completas. Um plugin pode ter 64 prévias esperando em um mundo.

Para cada linha de `rows_in`, use `edit.row(row)` para mantê-la ou pule a linha. Pule `ROW_ADD_ENTITY` para excluir uma entidade copiada. Em uma linha com pelo menos cinco blocos, `edit.row(try row.block_span(3, 2))` mantém o quarto e o quinto, contando para leste antes de girar. Use `edit.row(try row.block_span(3, 1, some(stone)))` para substituir o quarto. Um bloco isolado tem deslocamento 0. O resultado mantém `expect` e só descarta os dados da entidade de bloco se o estado mudar. Para girar um baú e manter os itens, coloque os dados de volta com `data: row.data.copy()`.

`tree_rows(bytes, origin)` de `calcite.world_tools` lê em ordem um resultado anterior de `live_tree`, incluindo o ar. Passe a posição da muda como `origin` para obter coordenadas do mundo ou omita essa posição para obter deslocamentos. Chamar `live_tree` avança o gerador de números aleatórios do mundo. Ler as linhas mantém o estado do gerador. As linhas contêm apenas estados de bloco, então um ninho de abelhas sai vazio.

Para devolver uma área a como foi gerada, abra um mundo temporário com `world_like`, que põe `like` nas configurações acima, e use `copy_area` nele com a mesma caixa. Cole as linhas no mundo real sem movê-las e remova o mundo temporário com `world_delete`. Isso precisa da capacidade `dynamic_worlds`.

```calx
import calcite.{AbiError, BlockPos, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_PVP, Edit, Guard, all_explosions, all_fire, all_fluids, all_player_acts, mask_of, read_changes, set_guards, watch_changes}

@plugin(id: "keeper")
pub struct Keeper {
    keep: Keep
    floor: Floor
    recent: Recent
}

@command("keep")
pub fn keep(ctx: RegionCtx) ! Text {
    match protect(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn protect(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    try watch_changes(ctx, world)
    try set_guards(ctx, world, [Guard {
        min: BlockPos { x: -64, y: -64, z: -64 },
        max: BlockPos { x: 63, y: 319, z: 63 },
        deny: all_player_acts() | all_explosions() | all_fire() | mask_of([ACT_PVP]),
        deny_from_outside: all_fluids(),
        message: "This is spawn",
    }])
}

@command("floor")
pub fn floor(ctx: RegionCtx) ! Text {
    match lay(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:stone"))
    var edit = Edit.new()
    edit.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 63, y: 80, z: 63 }, stone)
    _ = try edit.queue(ctx, world, rate: 2048)
}

@command("recent")
pub fn recent(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let page = try read_changes(ctx, world, most: 256)
    for change in page.changes {
        let cause = page.causes[change.cause].copy()
        try ctx.log(LOG_LEVEL_INFO, "{change.pos.x} {change.pos.y} {change.pos.z}: cause {cause.kind}")
    }
}
```

Este diz quem tirou o quê de barcos com baú, carrinhos, molduras, suportes e baús de ender:

```calx
import calcite.{AbiError, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{HeldChange, read_changes, watch_changes}

@plugin(id: "carts")
pub struct Carts {
    watch: Watch
    held: Held
}

@command("cartwatch")
pub fn watch(ctx: RegionCtx) ! Text {
    match start(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn start(ctx: RegionCtx) ! AbiError {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), held: true)
}

@command("carts")
pub fn held(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let page = try read_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), most: 100)
    for change in page.changes {
        let was = HeldChange.of(change) else continue
        if was.before.is_empty() { continue }
        let who = page.causes[change.cause].actor else continue
        try ctx.log(LOG_LEVEL_INFO, "{who.most} {who.least} changed slot {was.slot} of a {was.entity}")
    }
}
```

### Pôr itens de volta em um recipiente {#put-items-back-into-a-container}

`Edit.set_slot`, a partir da API 1.33, define um slot de um recipiente, perto ou longe, e deixa o resto como está. Dê em `expect` o que deveria estar no slot nesse momento, ou `none` para qualquer coisa, e um slot que alguém usou desde então fica como está e conta como conflito. `undo_slot` faz isso para uma mudança que `read_changes` deu: põe de volta o que estava no slot, ou o texto de uma placa e o disco de uma jukebox, se o que o substituiu ainda estiver lá.

- Uma pilha é NBT sem slot, como uma mudança registrada a tem, e vazio para nada.
- Os slots são os da própria entidade de bloco, então cada metade de um baú duplo tem de 0 a 26.
- O servidor lê e escreve tudo o que um recipiente contém, mesmo para um só slot. Por isso cada linha conta para `rate` como um bloco para cada slot, e mais um para cada 8 bytes dos dados do recipiente. O mesmo vale para tirar ou definir um bloco inteiro com dados, ou uma entidade. Um baú cheio de caixas de shulker cheias pode contar como mais de 10.000 blocos.
- O bloco em si fica como está, menos uma estante talhada, uma jukebox e um atril, que mostram no estado se há algo dentro.
- Um recipiente cujo loot ainda não foi sorteado recusa tudo como conflito. Um item que o servidor não consegue ler, um slot que o recipiente não tem ou uma loot table contam em `failed`, e o que estava lá fica. Assim, um baú cujo loot já foi sorteado pode ser esvaziado de novo, mas não voltar a como era antes do sorteio.
- Um menu aberto mostra a pilha nova no mesmo tick. Um jogador que pegou a pilha antes fica com ela, e a edição então encontra um conflito, então nada é duplicado.
- O que desfaz uma edição dessas é lido e posto na fila como qualquer outro.

Para conferir as alterações antes de desfazê-las, chame `row.slots()` em cada linha de `rows_in`. Cada `SlotEdit` indica o slot, a pilha a restaurar e o conteúdo esperado. O slot `-1` contém os demais dados da entidade de bloco. Se `stack` estiver vazio, o slot será esvaziado. Em `expect`, `none` aceita qualquer conteúdo e `some([])` exige que o slot esteja vazio. Linhas de outros tipos retornam uma lista vazia.

Guarde cada linha de desfazer inteira, incluindo a verificação opcional da entidade de bloco. `rows_in` separa a verificação de `EditRow.data`. Passe a linha para `Edit.row` para manter as duas partes.

`/guard_chests` começa a registrar, e `/give_back` desfaz o que foi movido desde então. Um slot que mudou várias vezes é definido uma só vez, pois as partes de uma edição grande andam lado a lado:

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{CHANGE_DATA, CHANGE_SLOT, Change, Edit, read_changes, watch_changes}

@plugin(id: "give_back", name: "Give back", version: "0.1.0")
pub struct GiveBack {
    use_it: UseIt
    guard_chests: GuardChests
    give_back: GiveBackCommand
}

@permission("give_back.use", default: Access.Op, level: 2)
pub struct UseIt {}

@command("guard_chests", requires: "give_back.use")
pub fn guard_chests(ctx: GlobalCtx) -> Text ! Text {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")))
    return Text.plain("Logging.")
}

@command("give_back", requires: "give_back.use")
pub fn give_back_command(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    // What each slot held before the first of its changes and after the last.
    var slots = LinkedMap<String, Change>()
    var from = 0i64
    loop {
        // Reading on lets the server forget the page before.
        let page = try read_changes(ctx, world, from: from)
        if page.changes.is_empty() { break }
        for change in page.changes {
            // Not what this command put back earlier, or it would take that out again.
            if page.causes[change.cause].plugin == "give_back" { continue }
            if change.kind != CHANGE_SLOT and change.kind != CHANGE_DATA { continue }
            let key = "{change.pos.x} {change.pos.y} {change.pos.z} {change.slot}"
            var whole = change.copy()
            if let first = slots.find(key) { whole.before = first.before.copy() }
            slots.insert(key, whole)
        }
        from = page.next
    }
    var edit = Edit.new()
    for (_, change) in slots { _ = try edit.undo_slot(change) }
    if edit.len() > 0 { _ = try edit.queue(ctx, world) }
    return Text.plain("Putting back {edit.len()} changes.")
}
```

Ele pede `action_audit`, `commands`, `permissions` e `world_write`.

### Colar uma cópia espelhada ou girada {#paste-a-copy-mirrored-or-turned}

Dê a `paste` um `turn`, a partir da API 1.34, e o servidor posiciona as linhas: espelhadas, depois giradas em torno do bloco `about` e então deslocadas por `by`. O plugin passa cada página como a leu, contenha o que contiver.

- `mirror` e `rotation` são os de [`blocks_transform`](#mirror-and-rotate-a-selection), inclusive `BLOCK_MIRROR_UPSIDE_DOWN`, e os blocos giram como lá. Os baús mantêm os itens, e as placas, o texto.
- Molduras e quadros giram com a parede deles, e as outras entidades, com o que está montado nelas. De cabeça para baixo, estas continuam de pé, na mesma altura dentro do bloco delas.
- As referências a outros lugares nos dados, como `hive_pos` de uma abelha ou `exit_portal` de um portal de passagem do End, mantêm as coordenadas originais.
- `Turn {}` só desloca as linhas. É mais rápido do que `paste` sem ele, que percorre cada linha no plugin.
- `Turn.place` diz aonde um bloco vai, para achar os cantos da área que uma colagem vai cobrir.
- Os biomas vêm em células de 4 blocos de lado. Eles se alinham quando o canto de uma célula girada cai no canto de outra, e senão vão para a célula em que ele cai.
- `Edit.turn` faz o mesmo com as linhas que você adiciona a um `Edit` depois dele. Um estado que elas esperam é comparado como você o deu, sem girar.
- Uma edição que poria um bloco acima ou abaixo do mundo é recusada inteira, com `bad_argument`.

`/copy_house` copia uma área, e `/paste_house` a coloca girada um quarto de volta, com o canto onde você disser:

```calx
import calcite.{BLOCK_ROTATION_CLOCKWISE_90, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, permission, plugin, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Turn, copy_area, paste, read_edit}

@plugin(id: "house", name: "House", version: "0.1.0")
pub struct House {
    use_it: UseHouse
    copied: Copied
    copy_house: CopyHouse
    paste_house: PasteHouse
}

@permission("house.use", default: Access.Op, level: 2)
pub struct UseHouse {}

@session(per: Owner.Global)
pub struct Copied {
    pub number: i64 = 0
}

@command("copy_house", requires: "house.use")
pub fn copy_house(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = try copy_area(ctx, world, BlockPos { x: 0, y: 64, z: 0 }, BlockPos { x: 15, y: 79, z: 15 }, entities: true)
    try (Copied { number: number }).put(ctx)
    return Text.plain("Copying.")
}

@command("paste_house", requires: "house.use")
pub fn paste_house(ctx: GlobalCtx, x: i32, y: i32, z: i32) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = (try Copied.of(ctx)).number
    if (try read_edit(ctx, world, number)).phase != EDIT_DONE { return Text.plain("Copy it first, and wait until that's done.") }
    let turn = Turn { rotation: BLOCK_ROTATION_CLOCKWISE_90, about: BlockPos { x: 0, y: 64, z: 0 } }
    // The corner of the house then is where its south-west one goes.
    let corner = turn.place(BlockPos { x: 0, y: 64, z: 15 })
    var next = 0i64
    loop {
        let page = try read_edit(ctx, world, number, next, 65536)
        if page.undo.is_empty() { break }
        _ = try paste(ctx, world, page.undo, BlockPos { x: x - corner.x, y: y - corner.y, z: z - corner.z }, turn: some(turn))
        next = page.next
    }
    return Text.plain("Pasting.")
}
```

Ele pede `commands`, `permissions`, `persistence` e `world_write`.

### Substituir e misturar blocos em uma área grande {#replace-and-mix-blocks-in-a-large-area}

`Edit.fill_box`, a partir da API 1.32, é uma só linha de uma edição, seja qual for o tamanho, então o plugin faz o mesmo trabalho para dez blocos e para dez milhões. `states` nomeia os blocos que ela pode substituir e `mix`, os que ela põe ali, e o servidor escolhe para cada bloco.

- `states` recebe intervalos de IDs de estado. `states_of` dá os de um bloco, não importa como esteja girado. Com `except: true`, são todos os estados menos esses.
- Os blocos que o conjunto deixa de fora ficam e não são conflitos. Juntas, as edições em um mundo mudam no máximo 65.536 blocos por tick, e cada oito blocos que uma edição deixa como estavam contam como um deles, também para o `rate` dela. Uma caixa de 100 por 100 por 100 blocos leva pelo menos 16 ticks se tudo mudar, e 2 se nada mudar.
- `mix` recebe estados com o peso de cada um. A mesma mistura e a mesma seed dão a um lugar o mesmo bloco todas as vezes, então uma área pode ser feita em partes, ou de novo.
- O que `states` e `mix` dão só vale no `Edit` em que foram chamados, para blocos, linhas e caixas adicionados depois. Uma edição tem no máximo 64 de cada.
- Uma caixa tem no máximo 268.435.456 blocos em uma linha, e `fill_box` divide uma maior.
- Desfazer uma mistura ocupa cerca de 24 bytes por bloco, então uma de mais de 2,8 milhões de blocos chega aos 64 MiB. Ponha-a na fila com `stream: true` e leia as linhas enquanto ela roda, como mostrado abaixo, ou com `undo: false`.

`/weather_walls` transforma a pedra de uma área em uma mistura que parece antiga, e deixa todo o resto:

```calx
import calcite.{BlockPos, GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{Edit, states_of}

@plugin(id: "weathering", name: "Weathering", version: "0.1.0")
pub struct Weathering {
    use_it: UseWeathering
    weather: WeatherWalls
}

@permission("weathering.use", default: Access.Op, level: 2)
pub struct UseWeathering {}

@command("weather_walls", requires: "weathering.use")
pub fn weather_walls(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let whole = try ctx.block_state_resolve(String("minecraft:stone_bricks"))
    let cracked = try ctx.block_state_resolve(String("minecraft:cracked_stone_bricks"))
    let mossy = try ctx.block_state_resolve(String("minecraft:mossy_stone_bricks"))
    var edit = Edit.new()
    let stone = try edit.states([try states_of(ctx, String("minecraft:stone")), try states_of(ctx, String("minecraft:stone_bricks"))])
    let old = try edit.mix([(whole, 6), (cracked, 3), (mossy, 1)], seed: 42)
    edit.fill_box(BlockPos { x: 0, y: 60, z: 0 }, BlockPos { x: 199, y: 99, z: 199 }, old, expect: some(stone))
    _ = try edit.queue(ctx, world, rate: 16384)
    return Text.plain("Weathering {edit.len()} blocks.")
}
```

Ele pede `commands`, `permissions` e `world_write`.

### Manter depois de um crash como desfazer uma edição {#keep-an-edits-undo-through-a-crash}

As linhas lidas quando uma edição já terminou se perdem se o servidor parar ou sofrer um crash antes disso, enquanto os blocos que ela já tinha mudado ficam. Ponha a edição na fila com `stream: true`, a partir da API 1.31, e `read_edit` dá as linhas enquanto ela roda. Leia-as a cada tick e guarde cada página com `save_rows` na mesma chamada. Os blocos mudam antes que `@every` e `tick_start` rodem, e o diário de resgate salva juntos os blocos e os registros de um tick, então um servidor encerrado à força volta com os dois ou com nenhum. Uma parada também salva os dois.

- As linhas com `stream` vêm na ordem em que os blocos mudaram. Desfaça começando pela última página, cada uma invertida com `last_first` e posta na fila quando a edição anterior terminar.
- Continuar a leitura a partir de `next` diz ao servidor que você já tem as linhas anteriores, e ele então as esquece. Isso libera a parte delas dos 64 MiB, então o que desfaz uma edição pode ter qualquer tamanho. As linhas com que ela foi posta na fila ainda contam até serem feitas. Uma leitura de antes das que ele ainda tem não dá linhas, e `next` é então a primeira que ele tem.
- As linhas que um plugin não guardou se perdem se o servidor sofrer um crash. Também as do último tick, se a chamada dele nesse tick falhou, ou foi pulada ou interrompida porque [o tempo dele acabou](capabilities-and-budgets.md). Antes de uma parada, `"server_stopping"` pode ler e guardar as últimas.
- Se o plugin fica para trás e os 64 MiB estão cheios, a edição espera que ele continue a leitura, e para depois de 1.200 ticks sem espaço. Ela para na hora se o plugin não tem mais linhas desse tipo para ler, e quando ele é desativado. Enquanto uma edição ou cópia com `stream: true` de um plugin está em andamento em um mundo, as que ele colocou na fila depois esperam assim que deixam menos de 32 MiB livres, para que ele possa lê-las uma após a outra.
- Ler e guardar uma página gasta o tempo do seu plugin, 10 ms por tick, a menos que o dono do servidor lhe dê mais. Um plugin que passa disso cinco vezes em um minuto é desativado, e as edições dele com `stream` param onde estão. Blocos diferentes dos que estão ao lado ocupam cada um uma linha própria, então mantenha uma edição assim em um `rate` de 8192 ou menos.
- Uma edição com `stream` espera enquanto o servidor está pausado sem ninguém online, porque nenhum plugin roda nesse momento.
- A ordem dos dois salvamentos vale com o diário de resgate, que vem ativado por padrão. Com `rescue-journal=false`, um crash pode deixar blocos sem as linhas deles.
- Todos os registros de um mundo são um só arquivo, escrito de novo sempre que um deles muda. Para mais do que alguns MiB de linhas, escreva cada página também em um [arquivo](async-io.md), uma de cada vez, e use `forget_rows` quando `@io` disser que está escrita, nunca antes.

O número de uma edição só vale até o servidor parar. Guarde-o em um registro `@session`, e o que é preciso para desfazê-la em registros salvos.

`/pave` põe um piso e guarda o que havia ali, e `/unpave` o põe de volta, também depois de um crash no meio de `/pave`:

```calx
import calcite.{AbiError, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, save, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Edit, forget_rows, last_first, queue_rows, read_edit, save_rows, saved_rows}

@plugin(id: "paver", name: "Paver", version: "0.1.0")
pub struct Paver {
    use_paver: UsePaver
    kept: Kept
    work: Work
    pave: Pave
    unpave: Unpave
    go_on: GoOn
}

@permission("paver.use", default: Access.Op, level: 2)
pub struct UsePaver {}

// How many pages undo the floor.
@save(per: Owner.Global)
pub struct Kept {
    pub pages: i32 = 0
}

// The edit that's running, and the next of its rows to keep.
@session(per: Owner.Global)
pub struct Work {
    pub edit: i64 = 0
    pub next: i64 = 0
    pub undoing: bool = false
}

@command("pave", requires: "paver.use")
pub fn pave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).undoing or (try Work.of(ctx)).edit != 0 or (try Kept.of(ctx)).pages > 0 { fail Text.plain("Use /unpave first.") }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:smooth_stone"))
    var floor = Edit.new()
    floor.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 255, y: 80, z: 255 }, stone)
    let numbers = try floor.queue(ctx, world, rate: 2048, stream: true)
    try (Work { edit: numbers[0] }).put(ctx)
    return Text.plain("Paving.")
}

@command("unpave", requires: "paver.use")
pub fn unpave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).edit != 0 { fail Text.plain("Wait until it's done.") }
    try (Work { undoing: true }).put(ctx)
    return Text.plain("Putting it back.")
}

@every(ticks: 1)
pub fn go_on(ctx: GlobalCtx) ! AbiError {
    var work = try Work.of(ctx)
    var kept = try Kept.of(ctx)
    if work.edit == 0 and not work.undoing { return }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    if work.undoing {
        if work.edit != 0 and (try read_edit(ctx, world, work.edit)).phase < EDIT_DONE { return }
        if work.edit != 0 {
            kept.pages -= 1
            try forget_rows(ctx, world, "floor {kept.pages}")
            try kept.put(ctx)
        }
        work.edit = 0
        if kept.pages == 0 {
            work.undoing = false
        } else {
            let rows = try saved_rows(ctx, world, "floor {kept.pages - 1}")
            work.edit = try queue_rows(ctx, world, try last_first(rows))
        }
    } else {
        let page = try read_edit(ctx, world, work.edit, work.next, 65536)
        if not page.undo.is_empty() {
            try save_rows(ctx, world, "floor {kept.pages}", page.undo)
            kept.pages += 1
            try kept.put(ctx)
            work.next = page.next
        } else if page.phase >= EDIT_DONE {
            work.edit = 0
        }
    }
    try work.put(ctx)
}
```

Ele pede `commands`, `permissions`, `persistence` e `world_write`.

## Chunks {#chunks}

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | Os estados e biomas de uma seção inteira, como uma `ChunkSection`. | `bad_argument` para uma coordenada de chunk fora de -134217728 a 134217727 ou uma seção acima ou abaixo do mundo. `out_of_region`, `not_found`. |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | Substitui uma seção inteira, recalcula a iluminação dela e a envia aos clientes. Exige `world_write`. | `bad_argument` para uma coordenada de chunk fora de -134217728 a 134217727, uma seção acima ou abaixo do mundo, ou um número de estado de bloco ou de bioma que não existe. `bad_layout` se `states` ou `biomes` tiver o tamanho errado ou `reserved` não for 0. `out_of_region`, `not_found`. |
| `chunk_at(world, chunk_x, chunk_z)` | O chunk nessas coordenadas de chunk, para o NBT, os [registros](data-and-config.md#owners-and-lifetimes) e as tarefas dele. | `bad_argument` para uma coordenada de chunk fora de -134217728 a 134217727. `out_of_region`, `not_found`. `budget_exceeded` quando acabam os handles de chunk do servidor. |
| `chunk_nbt_read(chunk)` | O NBT do chunk como o Anvil o salva, em um buffer temporário para `scratch_read`. | `out_of_region`, `not_found`. `stale_handle` para um handle de chunk que não vale mais. `budget_exceeded` com buffers temporários demais. |
| `chunk_structure_starts(chunk)` | Estruturas indexadas que começam neste chunk. | `out_of_region`, `not_found`, `stale_handle`, `budget_exceeded` acima de 65536 bytes. |

Importe `ChunkStarts` de `calcite.structure_starts`. Passe o identificador de `chunk_at` ou do evento `"chunk_load"` atual para `ChunkStarts.read(try ctx.chunk_structure_starts(chunk))`. A cópia contém as coordenadas `chunk_x` e `chunk_z` do chunk e a lista `starts` na ordem salva. Cada início tem um ID em `structure`, a contagem de referências em `references`, os limites inclusivos em `bounds` e o campo `pieces` do tipo `List<StartPiece>`. Cada peça tem um campo `kind`, vazio se o tipo estiver ausente, e limites inclusivos em `bounds` na forma de uma `BlockBox`. A chamada ignora inícios sem caixas, não carrega chunks nem segue referências. As peças podem se estender a outros chunks. O índice por si só não informa quais blocos foram colocados.

Ao gravar `ChunkSection`, cada bloco usa sua própria entrada de `states`. Cada uma das 64 entradas de `biomes` lê o bioma do canto com os menores valores de X, Y e Z de uma célula de 4×4×4. `/fillbiome` pode mudar um único bloco e deixar vários biomas na mesma célula. Ao gravar uma seção ou aplicar uma edição de biomas da fila, o servidor só preenche a célula inteira se essa amostra mudar. Nas células sem alterações ou protegidas, cada bloco mantém seu bioma. A linha que desfaz a edição da fila só guarda a amostra anterior e não recupera a mistura.

As chamadas de dados de entidades de bloco e chunks exigem uma chamada comum de região e um chunk completo nela. As escritas são aplicadas após uma chamada bem-sucedida; as leituras veem os dados confirmados. O identificador retornado por `chunk_at` pode ser guardado entre chamadas. O de um evento de chunk só é válido durante o callback. Cada leitura verifica se o chunk continua totalmente carregado na região de quem fez a chamada. Leia o NBT do Anvil sem compressão com `scratch_read` e libere com `scratch_free`.

Em uma chamada de região ou de `whole_world`, `calcite.chunk_view.ChunkView` guarda uma cópia de um chunk carregado. Use `ChunkView.section(ctx, world, cx, sy, cz)` para uma seção com `sy = y >> 4`. `ChunkView.capture(ctx, world, cx, cz)` lê todas as seções em ordem. Nenhuma das chamadas carrega terreno. Se uma leitura falhar, a captura é interrompida.

`state(x, y, z)` e `biome(x, y, z)` usam X e Z locais de 0 a 15 e o Y do mundo. Retornam `none` fora da cópia. `section_non_air(sy)` conta os blocos da seção que não são ar. `contains_state` e `contains_biome` pesquisam na cópia. Essas consultas não voltam a ler o mundo.

Para obter as alturas das colunas, passe `some(HEIGHTMAP_WORLD_SURFACE)` como último argumento de `capture`. Isso acrescenta 256 leituras. `top_y(x, z)` retorna o Y logo acima do bloco mais alto que satisfaz a condição, ou `none` se não houver mapa ou a coluna ficar fora do chunk.

## Mais sobre blocos, chunks e mundos {#more-about-blocks-chunks-and-worlds}

Desde a API 1.193. A referência de cada chamada diz o que ela recebe, o que devolve e com que falha.

| Chamada | Faz |
| --- | --- |
| [`block_table()`](api/id.md#block_table) | Todos os blocos com seus estados e as propriedades deles, para ler uma vez: com eles um plugin pode trabalhar sozinho com números de estado. |
| [`block_facts()`](api/id.md#block_facts) | Como é cada estado de bloco, onde quer que esteja, para ler uma vez. |
| [`block_look(world, pos, state)`](api/block.md#block_look) | O bioma, a luz, os sinais de redstone e o clima de um bloco, e se um estado poderia ficar ali. |
| [`block_outline(state, x, z)`](api/block.md#block_outline) | O contorno de um estado de bloco, como o vê um jogador que olha para ele. |
| [`block_drops(world, pos, state, how)`](api/block.md#block_drops) | O que um bloco soltaria se fosse quebrado, sem quebrá-lo. |
| [`block_act(world, pos, act)`](api/block.md#block_act) | Faz algo com um bloco como o jogo faz, quando termina o passo que fez a chamada, em ordem com os blocos que a chamada coloca. |
| [`block_update(world, pos, flags)`](api/block.md#block_update) | Faz o que definir um bloco que já está ali faria, sem defini-lo: avisa os vizinhos, os clientes ou os dois. |
| [`feature_look(world, pos, feature, is_placed)`](api/world.md#feature_look) | O que uma feature, como uma árvore, colocaria em um lugar, sem colocar. |
| [`structure_look(world, pos, structure, chunk_x, chunk_z)`](api/world.md#structure_look) | O que uma estrutura feita em um lugar colocaria em um chunk, sem colocar. |
| [`loot_look(world, roll)`](api/world.md#loot_look) | O que uma loot table dá, sorteado com um sorteio do próprio plugin, sem colocar em lugar nenhum. |
| [`template_read(name)`](api/world.md#template_read) | Lê um modelo de estrutura como o arquivo dele o tem: um dos pacotes de dados ou da pasta `generated` do mundo. |
| [`template_look(world, template)`](api/world.md#template_look) | O que um modelo de estrutura colocaria em um lugar, sem colocar. |
| [`data_upgrade(kind, data, version)`](api/world.md#data_upgrade) | Uma parte de um mundo antigo, como um estado de bloco ou uma entidade, como esta versão a salva. |
| [`map_look(map, part)`](api/world.md#map_look) | Lê uma parte de um mapa. |
| [`map_change(act)`](api/world.md#map_change) | Faz um mapa ou muda um, na hora. |
| [`chunk_look(world, chunk_x, chunk_z, part)`](api/world.md#chunk_look) | Lê uma parte de como um chunk está agora, sem carregá-lo. |
| [`chunk_layer(world, chunk_x, chunk_z, layer)`](api/world.md#chunk_layer) | Os blocos, os biomas ou a luz de um chunk carregado inteiro em uma só chamada. |
| [`world_look(world, part)`](api/world.md#world_look) | Lê uma parte de um mundo carregado, contando o que esta chamada e as anteriores fizeram com ele. |
| [`world_change(world, act)`](api/world.md#world_change) | Muda algo em um mundo carregado na barreira do tick, depois de uma chamada bem-sucedida. |

## Espelhar e girar uma seleção {#mirror-and-rotate-a-selection}

`blocks_transform(box, states, mirror, rotation)` recebe os bytes que `blocks_read` deu para uma caixa, os espelha e depois os gira, e devolve bytes para `blocks_write`. Escadas, portas e similares giram junto com a caixa, como nas estruturas do vanilla. A chamada não muda nenhum bloco. As entidades de bloco e as entidades não estão nos bytes, então um baú sai vazio.

- `mirror` é `BLOCK_MIRROR_NONE`, `BLOCK_MIRROR_LEFT_RIGHT` ou `BLOCK_MIRROR_FRONT_BACK`, e `rotation` é `BLOCK_ROTATION_NONE`, `BLOCK_ROTATION_CLOCKWISE_90`, `BLOCK_ROTATION_CLOCKWISE_180` ou `BLOCK_ROTATION_COUNTERCLOCKWISE_90`.
- `BLOCK_MIRROR_UPSIDE_DOWN` vira a caixa de cabeça para baixo, e `BLOCK_MIRROR_UPSIDE_DOWN_LEFT_RIGHT` e `BLOCK_MIRROR_UPSIDE_DOWN_FRONT_BACK` também a espelham de lado. Lajes, escadas, alçapões, portas e plantas altas, espeleotemas, sinos, lampiões, bancadas automáticas, blocos-quebra-cabeça, botões, alavancas e rebolos, e o que aponta para cima ou para baixo viram junto com ela, e também os lados de cima e de baixo dos blocos de cogumelo, das plantas-do-coro e de coisas como o líquen brilhante. Um bloco sem um estado assim, como um trilho, uma trepadeira, uma tocha ou um funil, mantém o dele, e um que não pode ficar onde foi parar quebra como sempre se você o escrever com atualizações de bloco. Os três são da API 1.34. Um servidor mais antigo retorna `bad_argument` para eles.
- Só o tamanho de `box` conta, com no máximo 4.096 blocos. Um quarto de volta troca os tamanhos em X e Z, então a caixa em que você escreve também precisa ter os dois trocados.
- Falha com `bad_argument` para uma caixa, um número de bytes, um estado, um espelhamento ou uma rotação que não está certa, e com `wrong_phase` fora de uma região.

`/turned` copia os 5 por 5 por 5 blocos em volta do jogador para um lugar 8 blocos a leste, girados um quarto de volta:

```calx
import calcite.{BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockBox, RegionCtx, World}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "turner", name: "Turner", version: "0.1.0")
pub struct Turner {
    use_turned: UseTurned
    turned: Turned
}

@permission("turner.use", default: Access.Op, level: 2)
pub struct UseTurned {}

@command("turned", requires: "turner.use")
pub fn turned(ctx: RegionCtx, src: Source) -> Text ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let at = try ctx.player_location(player)
    let world = World { raw: at.world }
    let (x, y, z) = (i32.saturate(at.x.floor()), i32.saturate(at.y.floor()), i32.saturate(at.z.floor()))
    let from = BlockBox { min_x: x - 2, min_y: y, min_z: z - 2, max_x: x + 2, max_y: y + 4, max_z: z + 2 }
    let to = BlockBox { min_x: x + 6, min_y: y, min_z: z - 2, max_x: x + 10, max_y: y + 4, max_z: z + 2 }
    let states = try ctx.blocks_transform(from, try ctx.blocks_read(world, from), BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90)
    try ctx.blocks_write(world, to, states, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS)
    return Text.plain("Copied.")
}
```

## Sons e partículas {#sounds-and-particles}

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `world_play_sound(world, sound, at, volume, pitch)` | Toca um evento de som para os jogadores ao alcance dele no vanilla. Volume e tom normais são 1. | `bad_argument` para um volume ou tom negativo ou não finito, ou uma posição fora do mundo. `bad_handle` para algo que não é um evento de som. `out_of_region`. |
| `world_particles(world, particle, at, spread, count, speed)` | Mostra partículas aos jogadores a até 32 blocos. | `bad_argument` para uma contagem ou velocidade negativa, ou uma posição fora do mundo. `bad_handle` para algo que não é um tipo de partícula. `out_of_region`. `unsupported` para uma partícula que precisa de opções. |
| `particle_show(world, particle, at, spread, count, speed, flags, player)` | Mostra uma partícula com as opções dela aos jogadores a até 32 blocos, ou a um só `player`. Com `PARTICLE_FLAG_FORCE` em `flags`, ela aparece a até 512 blocos e também para quem reduziu as partículas, como em `/particle` com `force`. Sem isso, um cliente não mostra as que estão a mais de 32 blocos. | `bad_argument` para um tipo ou opções que o jogo base não lê, um item que não pode ser enviado, uma partícula com mais de 1 MiB, um sinalizador desconhecido, uma contagem ou velocidade negativa, uma posição fora do mundo ou um `world` que não é o do `player`. `bad_layout` para um NBT quebrado. `out_of_region`, também para um `player` em outra região ou outro mundo. `stale_handle` para um `player` que saiu ou morreu. `unsupported` para um tipo de partícula que um plugin registrou. |

`player_play_sound(player, sound, at, volume, pitch)` e `player_particles(player, particle, at, spread, count, speed)` enviam a um só jogador, não importa a que distância o ponto esteja, e falham do mesmo jeito. A posição é no mundo do jogador.

As partículas com opções são `block`, `block_marker`, `falling_dust`, `dust_pillar`, `block_crumble`, `dust`, `dust_color_transition`, `effect`, `instant_effect`, `entity_effect`, `tinted_leaves`, `flash`, `item`, `vibration`, `trail`, `shriek`, `sculk_charge`, `dragon_breath`, `current_down`, `bubble_column_up` e as quatro `geyser`. Só `particle_show` consegue mostrá-las. `particle` é um composto NBT com o `type` e as opções dele, com os nomes usados em `/particle`, e `calcite.kit.Particle` o cria:

| Método | Partícula |
| --- | --- |
| `Particle.dust(color, scale: 1.0)` | Poeira da cor `0xRRGGBB`, em uma escala de 0.01 a 4. |
| `Particle.dust_transition(from, to, scale: 1.0)` | Poeira que passa de uma cor para outra. |
| `Particle.block(state, name: "minecraft:block")` | Pedaços de um bloco, com o estado escrito como `block_state_name` o dá. `name` escolhe outra das partículas feitas de um bloco. |
| `Particle.item(stack)` | Pedaços de um item, como `item_make` o dá. |
| `Particle.of(name)` | Qualquer tipo. `set(option, value)` dá uma opção a ele. |

Isto mostra poeira laranja em volta do jogador, para todos por perto:

```calx
@command("glow")
pub fn glow(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let here = try ctx.player_location(player)
    let at = Vec3 { x: here.x, y: here.y + 1.0, z: here.z }
    let spread = Vec3 { x: 0.3, y: 0.5, z: 0.3 }
    let dust = Particle.dust(0xff8000)
    try ctx.particle_show(World { raw: here.world }, dust.bytes(), at, spread, 20, 0.0, 0, none)
}
```

`particle_show` é da API 1.18. Um servidor mais antigo carrega o plugin mesmo assim, seja nativo ou WASM, mas lá a chamada retorna `unsupported` e não mostra nada. `unsupported` também é o que um tipo de partícula registrado por um plugin retorna, então verifique antes se `ctx.abi_version()` é pelo menos `0x10012`, que é 1.18.

Referência (em inglês): [world](../../../../../docs/plugins/api/world.md), [block](../../../../../docs/plugins/api/block.md).
