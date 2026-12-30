---
title: Instâncias live
description: Como manter a memória de um plugin nativo do início até o descarregamento, mudar mundos, entidades e jogadores na hora na thread do servidor, e no que prestar atenção.
---

# Instâncias live

Um plugin com a capacidade `live` tem uma instância live: um valor próprio do plugin que fica na memória entre as chamadas. O servidor a chama na thread do servidor, e o que ela muda com as funções `live_*` muda na hora, então a linha seguinte já lê o novo bloco, entidade ou pilha. Ela é feita para mods com máquinas, redes ou veículos próprios, em que uma mudança leva a outra dentro do mesmo tick.

Só plugins nativos compilados com o SDK 1.22 ou posterior podem ter uma: `abi.live_call` precisa da parte nativa do SDK. O servidor não carrega nenhum outro plugin ao qual `live` tenha sido concedida.

## Quando usar uma {#when-to-use-one}

| Use uma instância live para | Use a API comum para |
| --- | --- |
| Blocos e entidades cujo estado você guarda como structs e calcula a cada tick. | Comandos, chat, permissões, economia, proteção e outros plugins que reagem a um evento e terminam. |
| Mudanças que dependem do que a mudança anterior fez, como mover uma pilha por cinco contêineres em um tick. | Mudanças que podem esperar o fim da chamada, com `block_set` ou `blocks_write`. |
| Ganchos que os eventos não têm, como qualquer uso de qualquer bloco antes que o bloco faça algo. | Cancelar ou mudar o que os jogadores fazem, com os [eventos](events.md) e suas prioridades. |
| Menus com slots próprios, e clientes com o seu mod. | Menus de baú e diálogos em clientes vanilla, com os [inventários](inventories.md). |

A API comum também faz isto melhor:

- Um handler que falha não muda nada. Uma chamada live que falha já mudou o que mudou.
- Um handler tem um orçamento de tick, então um plugin lento é parado. Uma chamada live pode segurar o servidor por um minuto.
- Os registros guardados com [`@save`](data-and-config.md) são salvos para você. O que uma instância live tem na memória se perde se ela não o gravar.
- Em volta dos handlers, o resto do trabalho do tick continua onde é possível. Durante uma chamada live, o resto do tick espera.
- O plugin também pode ser compilado como [WebAssembly](wasm.md).

Um plugin com uma instância live ainda pode usar a maior parte da API comum: veja [as chamadas comuns](#the-ordinary-api).

## Exemplo {#example}

Usar um cristal faz crescer sobre ele uma coluna de vidro de até 8 blocos de altura, em uma só chamada. A instância lembra quantos blocos fez crescer desde que começou.

```calx
import calcite.{AbiError, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockUseCall, CALL_KIND_CALLBACK, CALL_KIND_LIVE, GlobalCtx, LIVE_CALL_START, LOG_LEVEL_ERROR, LOG_LEVEL_INFO, LiveCtx, REGISTRY_BLOCK, REGISTRY_ITEM, STATUS_BAD_ARGUMENT, World}
import calcite.abi
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "crystals", name: "Crystals", version: "0.1.0", api: "1.22")
pub struct Crystals {
    crystal: Crystal
}

pub struct Crystal {}

impl Part for Crystal {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try ctx.registry_register(REGISTRY_BLOCK, String("crystal"), try nbt(#"{shown: "minecraft:amethyst_block", hardness: 1.5f, item: "crystals:crystal", callbacks: ["use"]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("crystal"), try nbt(#"{block: "crystals:crystal", base: "minecraft:amethyst_block"}"#))
    }

    fn part_call(token: u64, kind: u32, target: u64, data: List<u8>) -> i32? {
        if kind != CALL_KIND_LIVE and kind != CALL_KIND_CALLBACK { return none }
        return some(abi.live_call(token, kind, target, u32.wrap(data.len()), create))
    }
}

fn create() -> dyn abi.LiveInstance { return Grower {} }

/// Stays in memory between calls.
struct Grower {
    air: u32 = 0
    glass: u32 = 0
    grown: i32 = 0
}

impl abi.LiveInstance for Grower {
    fn call(mut self, ctx: u64, kind: u32, target: u64, input_len: u32) -> i32 {
        let c = LiveCtx { token: ctx }
        var input = List<u8>()
        if input_len > 0 {
            let n = abi.invocation_input(ctx, mut input)
            if n < 0 { return n }
        }
        match self.run(c, kind, target, input) {
            ok(handled) => if handled { return abi.invocation_output(ctx, [1]) },
            // A negative status is a fault, so a failed call is only logged.
            err(e) => if let err(_) = c.log(LOG_LEVEL_ERROR, "call {kind} {target}: {e.name()}") {},
        }
        return 0
    }
}

impl Grower {
    fn run(mut self, c: LiveCtx, kind: u32, target: u64, input: List<u8>) -> bool ! AbiError {
        if kind == CALL_KIND_LIVE {
            if u32.wrap(target) == LIVE_CALL_START {
                self.air = try c.block_state_resolve("minecraft:air")
                self.glass = try c.block_state_resolve("minecraft:glass")
            }
            return false
        }
        // The crystal lists one callback, `use`. The input starts with the callback's bit.
        let u = BlockUseCall.read(input, 4)
        let world = World { raw: u.world }
        for y in u.y + 1..u.y + 9 {
            if (try c.live_block_get(world, u.x, y, u.z)) != self.air { break }
            if try c.live_block_set(world, u.x, y, u.z, self.glass, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS) { self.grown += 1 }
        }
        try c.log(LOG_LEVEL_INFO, "{self.grown} blocks grown")
        return true
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

O [exemplo live showcase](../../../../../plugins/samples/live_showcase/live_showcase.calx) vai além: um bloco com uma entidade de bloco que tem ticks, salva o seu número, passa-o aos vizinhos e o mostra aos comparadores.

## Capacidade e manifesto {#capability-and-manifest}

`plugins/<id>.toml`, ou `plugin.toml` em um pacote, pede `live`:

```toml
id = "crystals"
version = "0.1.0"
api_version = "1.22"
capabilities = ["live", "registries"]
```

`live` cobre todas as funções `live_*`. As outras funções precisam das próprias capacidades, como sempre: `registries` para registrar blocos e itens, `modded_clients` para blocos e menus que só um cliente com o seu mod conhece e para payloads para ele, `files` para `async_file`.

Com `require-trusted-plugins=true`, o operador precisa listar o plugin em `trusted-plugins` ou conceder `live` ([capacidades](capabilities-and-budgets.md#capabilities)). Sem a capacidade o plugin ainda carrega, mas o servidor nunca chama uma instância live. Para avisar o operador, consulte `has_capability(CAP_LIVE)` em `part_load`. `has_feature(FEATURE_LIVE)` diz se o servidor tem instâncias live, que chegaram com a ABI 1.22.

`calx.toml` deixa o pacote usar o módulo `calcite.abi`, que tem `LiveInstance` e `live_call`:

```toml
[package]
name = "crystals"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]
```

## As chamadas que ela recebe {#the-calls-it-gets}

`abi.live_call` passa uma chamada à instância e, na primeira, cria a instância com `create`. Não há atributos para chamadas live, então o `part_call` de uma parte escolhe quais tipos de chamada vão para lá. Ele retorna `none` para o resto, que então chega às outras partes do plugin.

| Tipo | Vem para | Funções `live_*` |
| --- | --- | --- |
| `CALL_KIND_LIVE` | O que o servidor diz a cada instância live, com um número `LIVE_CALL_*` como alvo. | Sim |
| `CALL_KIND_CALLBACK` | Os [callbacks](registries.md#callbacks) dos blocos, itens e tipos de entidade do plugin, com a entrada de registro do tipo como alvo. A entrada é o bit do callback como `u32` little-endian, seguido do layout dele. | Sim |
| `CALL_KIND_COMMAND` | Um comando registrado com o escopo `live`. | Sim |
| `CALL_KIND_EVENT`, `CALL_KIND_TASK`, `CALL_KIND_MESSAGE`, `CALL_KIND_ASYNC` e os outros | Como em qualquer plugin. A memória da instância está lá, mas a chamada está no escopo de região ou global. | Não, `wrong_scope` |

As chamadas de worldgen e os frames de pacotes brutos (`CALL_KIND_FRAME`) rodam em outro lugar e não têm acesso à instância. Não os passe adiante.

Um comando vai para a instância live com o escopo `"live"` no seu [`command_spec`](commands-and-permissions.md): `command_spec([String("crystals")], [], -1, "", "live")`. O console e os jogadores podem executá-lo. `@command` não consegue fazer isso.

### Chamadas live {#live-calls}

| Chamada | Quando | Resposta |
| --- | --- | --- |
| `LIVE_CALL_START` | Os mundos estão abertos, ou a instância começa de novo. É sempre a primeira chamada. | |
| `LIVE_CALL_RELOAD` | Os data packs foram lidos de novo. Leia de novo as tags e as receitas. | |
| `LIVE_CALL_LEVEL_TICK` | As entidades de bloco de um mundo tiveram o tick delas. | |
| `LIVE_CALL_TICK_END` | Todos os mundos tiveram o tick deles. | |
| `LIVE_CALL_CHUNK_LOAD`, `LIVE_CALL_CHUNK_UNLOAD` | Um chunk com entidades de bloco do plugin está totalmente carregado, ou deixou de estar. | |
| `LIVE_CALL_CHUNK_WATCH` | O cliente de um jogador está prestes a receber um chunk desses. | |
| `LIVE_CALL_SAVE`, `LIVE_CALL_STOP` | O servidor está prestes a salvar tudo. Depois disso vem `stop`, se o servidor para ou o plugin é recarregado. | |
| `LIVE_CALL_BLOCK_ENTITY_DATA` | O servidor pôs NBT em uma das entidades de bloco do plugin. | |
| `LIVE_CALL_BLOCK_ENTITY_READ` | O servidor está prestes a ler uma. | |
| `LIVE_CALL_BLOCK_FIT` | `/setblock`, `/fill` ou uma estrutura coloca um bloco com o callback `shape`. | O estado que ele tem ali. |
| `LIVE_CALL_USE_BLOCK`, `LIVE_CALL_ITEM_USE_ON`, `LIVE_CALL_ITEM_USE`, `LIVE_CALL_USE_ENTITY`, `LIVE_CALL_ATTACK_BLOCK`, `LIVE_CALL_ATTACK_ENTITY` | O clique de um jogador, antes de qualquer efeito. `use_block`, `item_use`, `use_entity` e os ataques vêm para qualquer bloco, item e entidade. `item_use_on` vem para os itens do próprio plugin. | O byte 1 se foi tratado. `use_block` também aceita 2, veja a referência. |
| `LIVE_CALL_BLOCK_MINED`, `LIVE_CALL_ENTITY_HIT` | Um jogador quebrou um bloco, ou acertou uma entidade viva. | |
| `LIVE_CALL_PROJECTILE_HIT` | Um projétil atingiu um bloco. Só se um dos blocos do plugin tem o callback `projectile`. | |
| `LIVE_CALL_MENU_CLICK`, `LIVE_CALL_MENU_BUTTON`, `LIVE_CALL_MENU_CLOSE` | Um jogador usou um menu do plugin. | |
| `LIVE_CALL_PLAYER_JOIN`, `LIVE_CALL_PLAYER_LEAVE` | Um jogador está no mundo, ou prestes a sair. | |
| `LIVE_CALL_PAYLOAD` | Um cliente enviou um payload em um canal do namespace do plugin. | |
| `LIVE_CALL_ENTITY_LOAD`, `LIVE_CALL_ENTITY_UNLOAD`, `LIVE_CALL_ENTITY_SAVE`, `LIVE_CALL_ENTITY_SEEN`, `LIVE_CALL_ENTITY_DISMOUNT` | Uma entidade de um dos tipos do plugin chegou, foi embora, está prestes a ser salva, entrou na visão de um jogador ou perdeu quem a montava. | Para as três últimas, veja [entidades](#entities). |
| `LIVE_CALL_ENTITY_TICK`, `LIVE_CALL_ITEM_COME` | O que `live_entity_watch` pediu. | |
| `LIVE_CALL_LIVING_DROPS` | Uma criatura morreu. | O byte 1, depois as pilhas que ela solta no lugar das suas. |
| `LIVE_CALL_CONTAINER_READ`, `LIVE_CALL_CONTAINER_MAY`, `LIVE_CALL_CONTAINER_FITS`, `LIVE_CALL_CONTAINER_SET` | Um funil, liberador ou fabricador acessa um dos blocos do plugin. | Veja [contêineres](#containers-and-stacks). |
| `LIVE_CALL_MAP_MARK_CHECK` | Um mapa foi redesenhado onde está uma das marcas do plugin. | Veja [marcas em mapas](#marks-on-maps). |
| `LIVE_CALL_CRAFT` | Uma grade de fabricação é testada com um tipo de receita do plugin. | Veja [data packs](registries.md#in-a-data-pack). |

A entrada de cada chamada está na [referência](../../../../../docs/plugins/api/types.md#livecall). As entradas com um registro no SDK, como `BlockUseCall` ou `LiveMenuCall`, são lidas com o `read(input, at)` dele. Leia as outras com `u32_le` e `u64_le` de `std.bytes`. Onde um plugin não responde nada, o servidor segue como se ele não estivesse lá, então chame `invocation_output` só onde houver uma resposta. Onde a resposta começa com se o plugin tratou a chamada, isso é um byte.

A entrada de um chunk tem 16 bytes para o mundo e o chunk, depois 16 para cada entidade de bloco:

```calx
fn places(input: List<u8>) -> List<(i32, i32, i32)> {
    var all = List<(i32, i32, i32)>()
    var at = 16usize
    while at + 16 <= input.len() {
        all.push((i32.wrap(u32_le(input, at)), i32.wrap(u32_le(input, at + 4)), i32.wrap(u32_le(input, at + 8))))
        at += 16
    }
    return all
}
```

## A vida de uma instância {#the-life-of-an-instance}

1. **Carregamento.** `part_load` roda no heap comum, antes de qualquer mundo abrir. Registre aqui blocos, itens, comandos e canais. Nada do que ele guarda na memória chega à instância.
2. **Início.** Quando os mundos estão abertos, a instância é criada e recebe `start`. Depois vêm `chunk_load` para cada chunk carregado com entidades de bloco do plugin, `entity_load` para cada entidade dos tipos dele e `player_join` para cada jogador.
3. **Funcionamento.** Ticks, callbacks e o resto.
4. **Parada.** Os menus abertos do plugin são fechados, com `menu_close` para cada um, para que o que o cursor segura ali possa voltar ao jogador. Depois vêm `save` e então `stop`, antes do último salvamento. A memória é liberada com o servidor.

Um `/restart` pré-aquecido entrega o mundo a um novo processo. A instância antiga recebe `save` antes disso, não `stop`, e o novo processo inicia a sua própria. Se a reinicialização falhar, a instância antiga continua com tudo o que tem na memória. Os jogadores continuam no jogo, e os que têm o mod do plugin mantêm os canais e IDs deles. Todos são configurados de novo, com uma breve tela de carregamento, se o que os plugins registram tiver mudado ou o que `pack_registry_send` enviou.

`/plugin reload` substitui a instância. A antiga recebe `menu_close` para os seus menus abertos, `entity_save` para as suas entidades, `save` e `stop`, como quando o servidor para. Depois `on_unload` roda no heap comum, sem a instância. A nova recebe a chamada do tipo `CALL_KIND_RELOAD` no escopo global se a parte a passar adiante, depois `start`, e `chunk_load`, `entity_load` e `player_join` para tudo o que há, como depois de um reinício.  Se a nova versão é recusada depois que a antiga parou, a memória da antiga ainda está lá, e ela recebe `start` e o resto de novo. Então limpe tudo em `start`. Um plugin que registra blocos só pode ser recarregado onde as [regras de recarga](reloading.md#when-its-refused) deixam.

### Ticks {#ticks}

`level_tick` vem para cada mundo por vez, logo depois do tick das entidades de bloco dele. Ele não vem enquanto os ticks estão congelados com `/tick freeze`, nem em um mundo que está há 300 ticks sem ninguém e sem nada que force chunks. `tick_end` vem uma vez a cada tick, congelado ou não. As máquinas ficam em `level_tick`. Enviar o que mudou e buscar resultados de leituras de arquivos ficam em `tick_end`.

Nem todo chunk carregado tem ticks. `live_chunk_state` dá bits: 1 totalmente carregado, 2 os blocos dele têm ticks, 4 as entidades dele têm ticks. Pergunte pelo 2 antes que uma entidade de bloco faça o seu trabalho, como o vanilla faz.

`live_chunk_pause` faz um chunk ficar parado, como uma arena em espera ou um terreno em que não há ninguém. Os jogadores ainda o veem, andam nele, o alteram e descem do que está parado embaixo deles. Suas entidades, entidades de bloco, ticks agendados e ticks aleatórios param. Nenhum mob surge nele, nem naturalmente nem como patrulhas, phantoms, gatos, cercos ou vendedores ambulantes. Os mobs que já estão nele não desaparecem, mas ainda contam para os limites de mobs. Vale a partir do próximo tick do mundo e, enquanto dura, `live_chunk_state` inclui o bit 8, seja qual for o plugin que o pausou. Esse bit pode estar ativo em um chunk que não está carregado, então, para saber se está, veja o bit 1, e não se o resultado é 0. Para que nada nele chegue a ter ticks, pause o chunk antes de ele carregar.

Nada em um chunk pausado, exceto jogadores, é empurrado, nem por colisões nem por explosões. Um mob mantém seu tempo de invulnerabilidade após um golpe, então, depois de um, os seguintes da mesma força não fazem nada até o chunk continuar. Um item solto ali não pode ser pego até lá. Os clientes continuam movendo por conta própria os itens que caem e as flechas, então os jogadores podem vê-los seguir voando. Um plugin pode manter pausados até 65.536 chunks de cada mundo, carregados ou não. Com mais um, `live_chunk_pause` dá `budget_exceeded`.

Quando um chunk continua, seus ticks agendados e funis têm o mesmo tempo restante de antes, então a redstone mantém a ordem e os intervalos. O que é guardado como hora do jogo segue correndo nesse meio-tempo, como os tempos de espera de geradores de desafio e cofres. As proteções de outros plugins não impedem uma pausa. As pausas continuam quando uma chamada falha e a instância começa de novo, e também após uma recarga, então retome em `stop` o que a nova versão talvez não queira pausado. Elas não são salvas, então defina-as outra vez em `start`.

### Chunks {#chunks}

`chunk_load` e `chunk_unload` só vêm para chunks que têm entidades de bloco do plugin. Em `chunk_load`, leia cada uma com `live_block_entity_read`. Defina de novo o que não é salvo: os sinais de `live_signal_set` e as caixas de `live_block_boxes`. Em `chunk_unload`, grave o que mudou e esqueça as entidades de bloco. Durante a chamada, as entidades de bloco ainda podem ser lidas e gravadas, mas os blocos do chunk já dão `not_found`.

Uma estrutura ou máquina mais comprida que um chunk pode estar carregada só em parte. `live_block_get` e `live_blocks_read` dão `not_found` para um chunk que não está totalmente carregado. Isso não é ar: pergunte de novo quando o chunk carregar.

### Salvamento {#saving}

A memória não é salva. Isto é:

| O quê | Onde |
| --- | --- |
| O estado de um bloco | Na entidade de bloco dele, com `live_block_entity_write` |
| O estado de uma entidade | Na entidade, com `live_entity_keep` |
| Uma marca em um mapa | No mapa, com `live_map_mark` |
| O que é do próprio plugin | Em um registro com `data_write`, ou em um arquivo com `async_file` |

Gravar uma entidade de bloco a cada tick é lento. Marque-a como alterada e grave-a quando for pedido: em `save`, `stop`, `chunk_unload`, `chunk_watch` e `block_entity_read`. A última é o que faz `/data get block` e `/clone` verem o estado como está agora.

Um `data_write` só vale se a chamada em que ele está não falha. O servidor cancela as operações de arquivo que ainda estão em andamento quando para, então não deixe um arquivo para ser gravado em `stop`.

### Falhas {#faults}

Uma chamada que entra em pânico ou estoura o orçamento é parada, e a memória da instância é liberada. O que ela tinha mudado no mundo com funções `live_*` fica. O que ela tinha pedido à API comum é descartado. Os menus abertos dela são fechados. A chamada seguinte cria uma nova instância e a inicia como acima, normalmente dentro do mesmo tick, ou no tick seguinte após uma chamada que estourou o orçamento. Eventos e tarefas também rodam na instância, então um deles que falhar a encerra da mesma forma, e o que ela tinha se perde sem um `save`.

Uma chamada que retorna um status negativo também é uma falha, mas a memória não é liberada: a mesma instância recebe `start`, `chunk_load` e o resto de novo. Então limpe tudo em `start`, ou cada entidade de bloco estará lá duas vezes. Melhor ainda, nunca retorne um status negativo. Registre o erro no log e retorne 0, como o exemplo faz.

Depois de 5 falhas em 60 segundos o plugin é [desativado](capabilities-and-budgets.md#faults) até o servidor reiniciar. A instância dele então não recebe `save` nem `stop`, porque as chamadas dela não rodam mais: o que ela não tinha gravado em entidades de bloco, entidades ou registros se perde. Os blocos dele ficam e não fazem nada. As entidades dele também ficam, mas as de um tipo para o qual `live_entity_spawn_data` foi usado não são mais enviadas aos clientes que têm o mod dele, a menos que já as tenham ou que o conteúdo tenha sido dado sem `when_seen` desde que a entidade foi carregada.

## O que uma mudança desencadeia {#what-a-change-sets-off}

O servidor põe os callbacks dos blocos do plugin na fila e os chama em ordem quando termina o passo que os causou: um pacote de um jogador, um comando, um tick agendado. Em uma função, cada comando é um passo. Uma chamada live não pode ser feita dentro de outra, então o que as mudanças do próprio plugin desencadeiam também espera. Há duas formas de receber isso:

- Pegar com `live_event` durante a chamada, logo depois da mudança. Ele dá o primeiro que espera: 8 bytes de alvo, depois a entrada como o callback a teria, e nada quando não resta nenhum. Os mundos vêm na ordem deles, e dentro de um, o mais antigo primeiro. Com 0 como alvo, é alguém que desmontou de uma das entidades do plugin, `LIVE_CALL_ENTITY_DISMOUNT`, seguido da entrada dele.
- Deixar. O que não foi pego vem como chamadas próprias quando a chamada termina. Um `fall_on` de uma queda que machuca sempre vem assim, porque o servidor espera a resposta dele.

`drops` vem antes do `remove` do bloco, então a instância ainda tem o que guardou da entidade de bloco, embora a do próprio servidor já tenha sumido. Pego com `live_event`, ele não é respondido: solte você mesmo as pilhas, com `live_item_spawn`. Como chamada própria, ele é respondido com elas.

Pegá-los mantém a ordem do vanilla: depois de `setBlock` no vanilla, os vizinhos já foram avisados.

```calx
/// Sets a block, then deals with what that set off among the plugin's blocks.
fn set_block(c: LiveCtx, world: World, x: i32, y: i32, z: i32, state: u32) ! AbiError {
    _ = try c.live_block_set(world, x, y, z, state, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS)
    var due = List<(u64, List<u8>)>()
    loop {
        let one = try c.live_event()
        if one.is_empty() { break }
        due.push((u64_le(one, 0), one[8..].copy()))
    }
    // Take them all before acting on any, since acting sets off more.
    for (target, input) in due { try happened(c, target, input) }
}
```

De qualquer forma, o bloco pode já ser outro, ou ter sumido, então olhe antes de agir sobre ele. Uma entidade que um callback cita pode ter ido embora no mesmo tick, e então não pode ser lida.

Uma cadeia de callbacks que desencadeiam uns aos outros para depois de 512 em um mundo, com um aviso no log.

Só vêm os callbacks que a definição do bloco lista em `callbacks`. Um bloco sem `neighbor` ali nunca é avisado sobre os vizinhos.

Estes também vêm depois da chamada que os causou: `entity_load` e `entity_unload` de entidades que ela adicionou ou removeu, `menu_close` de um menu que outra coisa fechou, e `living_drops` de uma criatura que ela matou. `live_menu_close` e o que `live_block_entity_write` grava não são informados de volta ao plugin.

## Blocos {#blocks}

As posições são três `i32` depois do handle do mundo. Os mundos vêm com a maioria das chamadas. `live_worlds` os lista, e `world_by_name("minecraft:overworld")` encontra um.

| Função | O que faz |
| --- | --- |
| `live_block_get`, `live_blocks_read` | Leem um estado, ou uma caixa de até 4.096. |
| `live_block_set` | Define um estado como o `setBlock` do vanilla, com flags `BLOCK_UPDATE_*`. Dá false onde nada mudou. |
| `live_block_break` | Quebra um bloco com as partículas, o som e, se pedido, o que ele solta. |
| `live_block_update` | Avisa os vizinhos, os comparadores ou os clientes de que um bloco mudou, por um `LIVE_UPDATE_*`. |
| `live_block_shape`, `live_survives` | No que um estado se transformaria ao lado de outro, e se ele poderia ficar em um lugar. |
| `live_block_boxes` | Dá a um bloco caixas próprias de colisão e contorno, onde a definição dele tem `own_shape`. Onde a `collision` do estado está vazia, elas são só o contorno, e as coisas ainda passam por ele. |
| `live_signal`, `live_signal_set` | Leem um sinal de redstone, e definem os que um dos blocos do plugin dá. |
| `live_tick_schedule`, `live_fluid_tick` | Agendam um tick do bloco ou do fluido de um lugar, o de um bloco com no máximo 72.000 ticks de antecedência. |
| `live_block_entity_read`, `live_block_entity_write`, `live_block_entity_client` | Os dados salvos de uma entidade de bloco, e o que os clientes recebem dela. |
| `live_sign_editor`, `live_sign_editor_set` | Consulte, reserve ou libere uma placa carregada para edição. A reserva não abre uma tela e só fica na memória. O servidor continua verificando o texto enviado. O editor abre quando o jogador clica na placa ou quando o plugin envia o pacote com `raw_packets`. |
| `live_chunk_state`, `live_chunk_watchers` | Até que ponto um chunk está carregado, e quem o vê. |
| `live_chunk_pause` | Faz um chunk ficar parado, ou continuar. |
| `live_drops`, `live_tree` | O que um bloco soltaria, e no que uma muda cresceria. |
| `live_block_projectile` | Faz um bloco do vanilla reagir a um projétil. |
| `live_block_placed` | Faz o que um bloco faz depois de colocado, como a outra metade de uma cama. Chame-a depois de `live_block_set`. |

`live_block_set` com o estado que já está lá não faz nada. Outro estado do mesmo bloco mantém a entidade de bloco e não chama `remove`, mas `place` vem, como o `onPlace` do vanilla. Então verifique em `place` se você já conhece o bloco, ou passe `BLOCK_UPDATE_SKIP_ON_PLACE`.

Quando `remove` vem com `BLOCK_PLACE_FLAG_SKIP_SIDE_EFFECTS` no `moved` da chamada, não solte nada do que a entidade de bloco continha. `/setblock`, `/fill`, `/clone` e pistões tiram blocos assim, exceto com `destroy`, e também `live_block_set` com `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`.

Os sinais de `live_signal_set` substituem os do estado do bloco. `weak` e `strong` têm 4 bits para cada lado, com o lado 0 (baixo) nos mais baixos, e `analog` é o que um comparador lê, de 0 a 15 ou -1 para nada. Para que o comparador olhe para o bloco, a definição dele precisa de `analog: 1b`. A função não avisa ninguém: chame depois `live_block_update` com `LIVE_UPDATE_NEIGHBORS` ou `LIVE_UPDATE_COMPARATORS`.

### Entidades de bloco {#block-entities}

Um bloco cita o tipo da sua entidade de bloco em `block_entity`, e o tipo cita o bloco em `blocks`. O servidor cria e remove a entidade de bloco com o bloco, então não há nada a criar. A instância guarda o seu próprio struct para cada uma, por mundo e posição.

`live_block_entity_write` recebe os dados salvos e o que os clientes recebem, cada um um compound NBT binário sem nome. Bytes vazios deixam essa parte como estava. Cada gravação substitui o compound inteiro, então grave tudo. Com `send`, todos que veem o chunk recebem a parte do cliente agora.

```calx
/// Saves a machine, and shows it to those who see it.
fn write_machine(c: LiveCtx, world: World, x: i32, y: i32, z: i32, heat: i32, lit: bool) ! AbiError {
    try c.live_block_entity_write(world, x, y, z, try nbt("\{heat: {heat}\}"), try nbt("\{lit: {lit}\}"), true)
}
```

Comandos, estruturas e itens põem NBT em uma entidade de bloco sem perguntar. `block_entity_data` avisa isso, com os dados depois de 24 bytes de mundo, posição e estado. Ele vem depois de `place`, mas `/setblock` e `/fill` com `strict` deixam `place` de fora, então aceite ali também uma entidade de bloco que você não conhece. Desde a API 1.173, o `live_block_entity_write` de outro plugin também avisa, e seu `live_block_entity_read` pergunta antes com `block_entity_read`. Assim, um plugin que move blocos leva junto o que você guarda na memória.

### Geradores de criaturas {#spawners}

A partir da API 1.158, use `LiveSpawner.read` (`live_spawner`) para ler um gerador carregado ou `read_cart` (`live_cart_spawner`) para um carrinho com gerador carregado. `player_in_range` verifica se há um jogador que atende aos requisitos. `spawner_blocks_work` informa a regra de jogo separadamente. O exemplo prolonga uma contagem regressiva curta para 200 ticks e preserva uma reinicialização pendente.

```calx
import calcite.{AbiError, BlockPos, LiveCtx, World}
import calcite.spawners.{LiveSpawner}

pub fn slow_spawner(ctx: LiveCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    var spawner = try LiveSpawner.read(ctx, world, pos)
    if spawner.settings.delay >= 0 and spawner.settings.delay < 200 {
        spawner.settings.delay = 200
    }
    return try spawner.edit(ctx, world, pos)
}
```

Use `edit` (`live_spawner_edit`) ou `edit_cart` (`live_cart_spawner_edit`) no mesmo alvo. Ambos enviam apenas os números alterados e retornam false se nada mudar. Se você mudou `next_spawn` ou `potentials`, `edit` falha com `bad_argument`.

`LiveSpawner.reset` (`live_spawner_reset`) e `reset_cart` (`live_cart_spawner_reset`) definem a espera na hora. Se algum peso for positivo, a reinicialização sorteia a próxima criatura. Ela envia o evento 1 sem tentar gerar a criatura. Se uma proteção impedir a edição ou a reinicialização, a chamada retorna `conflict`. Um carrinho que outra região processa também retorna `conflict`, mesmo só na leitura. Um alvo que não está carregado ou não é um gerador retorna `not_found`.

`LiveTrialSpawner.read` (`live_trial_spawner`) só permite ler o gerador de desafios. Tanto `normal` quanto `ominous` fornecem as regras em vigor em `rules`, a origem em `source` e a chave salva em `key`, se houver. `TrialSource.Missing` indica que um recarregamento removeu a entrada com o bloco carregado, então valem as regras alternativas. Um nome que não existia quando o bloco foi carregado aparece como `Default`. Versões futuras podem adicionar origens, que aparecem como `Other`. `can_spawn` verifica apenas a dificuldade e as regras de jogo. As três leituras retornam `budget_exceeded` com mais de 1 MiB de dados.

## Entidades {#entities}

| Função | O que faz |
| --- | --- |
| `live_entities`, `live_entity` | As entidades em uma caixa, por tipos `LIVE_ENTITIES_*`, ou uma só, como um `LiveEntity`. |
| `live_entity_by_uuid`, `live_entity_numbered` | Encontram uma pelo UUID, ou pelo ID de rede que o pacote de um cliente cita. |
| `live_player_hook`, `live_hook_pull` | Encontre o anzol do jogador e puxe a linha sem recolhê-la. Sem captura, o resultado é false. |
| `live_hook_retrieve` | Recolha a linha com a vara na mão 0 ou 1. A chamada processa a captura e retorna o custo de durabilidade. Aplique o desgaste se quiser. A chamada nunca lança outra linha. Ela não toca nenhum som. |
| `live_hook_state`, `live_hook_timer_set`, `live_hook_restart`, `live_hook_edit` | Lê um lançamento, altera quanto falta para um peixe se aproximar, morder ou escapar, faz o anzol esperar um peixe de novo ou escolhe de onde as esperas posteriores são sorteadas. Veja [os lançamentos da vara de pesca](entities.md#fishing-casts). |
| `live_projectile_state`, `live_arrow_edit`, `live_projectile_can_hit` | Lê um projétil, altera a própria flecha ou verifica um possível alvo. |
| `live_entity_spawn`, `live_item_spawn`, `live_entity_remove` | Adicionam uma, soltam uma pilha, removem uma. |
| `live_entity_place`, `live_entity_move`, `live_entity_motion`, `live_entity_level` | Colocam-na em um lugar, movem-na até onde os blocos deixam, definem a velocidade dela, levam-na para outro mundo. |
| `live_entity_set` | Define um número dela, por um `LIVE_FIELD_*`: vida em meios corações, fogo em ticks, distância de queda em blocos e assim por diante. |
| `live_entity_get` | Lê `LIVE_FIELD_FISHING_MAX_DISTANCE` de um anzol, um dos campos de movimento abaixo ou [o que um mob está fazendo](entities.md#mob-states). Para outros valores, consulte `live_entity` e `live_entity_read`. |
| `live_mob_link`, `live_mob_link_set` | A entidade à qual um mob está ligado ou que ele persegue: o alvo da língua de um sapo, a lhama da frente ou de trás em uma caravana, o peixe que um cardume segue, o alvo de um mob, quem cada cabeça de um wither persegue. |
| `live_mob_spot`, `live_mob_spot_set` | O bloco que um mob tem em mente: a jukebox de um allay, para onde um morcego voa, o tesouro de um golfinho. Há tipos para eles em [Estados dos mobs](entities.md#mob-states). |
| `live_entity_read`, `live_entity_write` | Os dados salvos dela, lidos e mesclados como `/data` faz. Mais lentas que as outras. |
| `live_entity_kept`, `live_entity_keep` | Os dados do próprio plugin em uma entidade, qualquer uma, salvos com ela. |
| `live_entity_hurt`, `live_entity_attacked`, `live_entity_effect`, `live_entity_event`, `live_entity_swing` | Machucam-na, fazem o que segue um ataque, dão ou tiram um efeito, enviam o evento dela aos clientes, balançam o braço dela. |
| `live_entity_sounds` | `EntitySounds.read(ctx, who)` em `calcite.sounds` lê a configuração mesmo se a entidade estiver silenciada. Passe o tipo de dano como último argumento para consultar o som de dano. `fall(5)` escolhe o som de queda forte. |
| `live_entity_hurt_animation` | Mostra o impacto imediatamente sem causar dano. Recebe os mesmos argumentos que `entity_hurt_animation`. |
| `live_entity_ride`, `live_entity_riders`, `live_entity_seat`, `live_entity_held` | Montar, quem monta, onde quem monta se senta. |
| `live_raider`, `live_raider_join`, `live_raider_leave` | Confira `raid_status` antes de usar o ID da invasão. Saia da invasão atual antes de entrar em outra. Passe false para `live_raider_leave` para que uma invasão próxima não pegue o invasor de volta. Uma regra de proteção na posição do invasor ou no centro da invasão pode impedir a mudança. |
| `live_raids`, `live_raid_heroes`, `live_raid_set` | As invasões de um mundo, quem lutou em uma delas e o nível de presságio ou o número de ondas dela. `Raids` em `calcite.raids` encontra uma por ID ou por lugar. Uma regra de proteção no centro da invasão pode recusar uma mudança. |
| `live_entity_stack`, `live_entity_stack_set` | O que ela segura, veste ou é, por um `LIVE_SLOT_*`. `LIVE_SLOT_ITEM` lê ou substitui a pilha inteira com seus componentes. Uma moldura ou bola de fogo pequena ou grande recebe uma unidade. Ao limpar a pilha de uma bola de fogo, a carga de fogo é restaurada. Flechas e tridentes voltam à pilha padrão de coleta. O mostrador de itens mantém os outros ajustes. Esse espaço nunca abre o inventário de um veículo. Antes de 1.93 ele só alcançava itens soltos e tipos de plugin. Os demais dão `bad_argument`, assim como outros itens arremessados. Um tridente em voo mantém a lealdade e o brilho com que foi lançado. |
| `live_entity_slot`, `live_entity_client`, `live_entity_spawn_data`, `live_entity_extra` | O que os clientes ficam sabendo dela: valores sincronizados, dados quando começam a vê-la, um pacote de spawn do próprio mod, valores sincronizados em entidades que não são do plugin. |
| `live_entity_box`, `live_entity_through`, `live_entity_block_effects` | A caixa dela, um bloco que ela atravessa, e o que os blocos em que ela está fazem com ela. |
| `live_entity_watch` | Pede `entity_load`, `entity_unload` e `entity_tick` das entidades do vanilla de um tipo, ou `item_come`. |
| `live_watchers` | Os jogadores que a veem. |
| `live_collide`, `live_clip`, `live_clip_hits` | Até onde uma caixa pode se mover, e o que uma linha encontra. |

`live_clip` continua retornando um único `LiveHit`. `live_clip_hits` retorna um `LiveRayHit` por contato, com `fluid` igual a 0 para um bloco ou 1 para um fluido. Uma célula pode ter os dois contatos, o mais próximo primeiro. Em caso de empate exato, o bloco vem primeiro. Com os fluidos desativados, os contatos com blocos continuam iguais. Os extremos permanecem fixos e as células indisponíveis são ignoradas.

`Ray.directed` recebe o início, uma direção não nula e um alcance finito em blocos. `Ray.first_block` passa cada contato com um bloco ou fluido ao filtro como `LiveRayHit` e retorna o primeiro contato aceito como `LiveRayHit?`. O exemplo `first_water` ignora blocos, inclusive paredes.

`Ray.first` também testa as caixas que `live_entities` retorna para a máscara indicada. Lê as duas listas antes de aplicar os filtros. Se a linha começar dentro de uma caixa de entidade, retorna o início sem face. Uma linha de comprimento zero não tem alvo. Use `padding` de 0 a 4096 para ampliar apenas as caixas das entidades.

O resultado pode ser `RayTarget.Block(LiveRayHit)`, `RayTarget.Fluid(LiveRayHit)` ou `RayTarget.Entity`. A entidade só tem prioridade se estiver mais de `1e-7` blocos à frente do contato aceito com o bloco ou fluido. Se o raio partir dos olhos de um jogador, exclua esse jogador como em `aim`.

`inside` vale 1 quando a forma contém o ponto a um milésimo do percurso original. O resultado mantém esse ponto. Apenas ao comparar distâncias, `Ray.first` considera a distância até esse contato como zero se o início estiver na célula atingida. A célula inclui os limites inferiores e exclui os superiores.

```calx
import calcite.{AbiError, LIVE_CLIP_FLUID_WATER, LIVE_ENTITIES_LIVING, LIVE_ENTITIES_PLAYERS, LiveCtx, LiveRayHit, Player, Vec3, World}
import calcite.rays.{Ray, RayTarget}

pub fn first_water(ctx: LiveCtx, world: World, eye: Vec3, look: Vec3) -> LiveRayHit? ! AbiError {
    var ray = try Ray.directed(eye, look, 24.0)
    ray.fluids = LIVE_CLIP_FLUID_WATER
    return try ray.first_block(ctx, world, |hit| hit.fluid == 1)
}

pub fn aim(ctx: LiveCtx, player: Player, look: Vec3) -> RayTarget? ! AbiError {
    let me = try ctx.live_player(player)
    let eye = Vec3 { x: me.x, y: me.eye_y, z: me.z }
    var ray = try Ray.directed(eye, look, 24.0)
    ray.fluids = LIVE_CLIP_FLUID_WATER
    let kinds = LIVE_ENTITIES_LIVING | LIVE_ENTITIES_PLAYERS
    return try ray.first(ctx, World { raw: me.world }, kinds, |_| true, |other| other.entity != me.entity)
}
```

`source` indica qual controle de volume de `SoundSource` se aplica. Um zumbi tem seu próprio som de passos em `step`. Se faltar `step`, consulte `step_from_block`. Para um jogador, o valor é `true` e o bloco sob os pés determina o som. Para uma abelha, é `false` e não há som de passos habitual. Só os mobs têm `volume` e `ambient_interval`. O intervalo é medido em ticks. Um manequim não tem nenhum desses campos.

`ambient` acompanha o estado atual da entidade. Um afogado na água retorna `minecraft:entity.drowned.ambient_water`. Se o jogo fosse escolher o som ao acaso, a consulta retornaria o som habitual. Ela não altera o estado nem consome números aleatórios. Um cavalo-esqueleto retorna `minecraft:entity.skeleton_horse.swim` em `swim`. Uma parte válida do dragão tem os sons básicos de nado e respingo, sem os rugidos do dragão.

Desde a API 1.130, `ctx.live_entity_get(e, LIVE_FIELD_AIR_DRAG)` informa a fração da velocidade vertical mantida no ar. `LIVE_FIELD_DEFAULT_GRAVITY` é medido em blocos por tick ao quadrado e inclui os modificadores atuais dos atributos. Um carrinho tem 0,04, ou 0,005 na água, e as lulas têm sempre 0,08. `LIVE_FIELD_GRAVITY` é o mesmo número, ou 0 enquanto a gravidade está desativada. Esses valores somente leitura vêm antes de efeitos como queda lenta e não bastam para prever a próxima velocidade.

Os três campos valem para mobs, suportes de armadura, itens soltos, orbes de experiência, TNT ativada, blocos em queda, barcos, carrinhos, flechas, tridentes e projéteis arremessados comuns, incluindo cuspe de lhama. Outras entidades, como jogadores, bolas de fogo, foguetes, anzóis e tipos personalizados, retornam `unsupported`. Após a remoção, verifique se recebeu `stale_handle`.

`live_entity_swing_animation(entity, hand, kind, duration, to_self)` recebe os mesmos argumentos de `entity_swing` e age na hora. A primeira metade do movimento impede outro. O item na mão do jogador também pode impedi-lo. `live_entity_swing` continua a usar um golpe de seis ticks.

Um tipo de entidade do plugin é [registrado](registries.md#what-can-be-registered) no carregamento. O estado dela é guardado como o de uma entidade de bloco: um struct na memória, e `live_entity_keep` para o que dura. Em `entity_unload` já é tarde para guardar algo. Guarde quando mudar, ou responda a `entity_save` com o NBT a guardar, que vem logo antes de a entidade ser salva ou lida.

```calx
/// Puts a cart of the plugin's at a place, with what it carries kept on it.
fn add_cart(c: LiveCtx, kind: RegistryEntry, world: World, x: f64, y: f64, z: f64, load: i32) -> Entity ! AbiError {
    let cart = try c.live_entity_spawn(world, kind, Location { world: world.raw, x: x, y: y, z: z, yaw: 0.0f32, pitch: 0.0f32 }, [])
    try c.live_entity_keep(cart, try nbt("\{load: {load}\}"))
    return cart
}
```

Os handles continuam válidos enquanto a entidade está no mundo dela. Uma que vai para outro mundo é outra entidade com outro handle lá, que `live_entity_level` dá. Os jogadores mantêm o deles. Quando uma entidade some, `live_entity` retorna `not_found` e `live_entity_get` retorna `stale_handle`. Isso não é um erro, só algo a verificar toda vez.

`entity_dismount` deixa o plugin escolher onde colocar quem desmonta: responda um `Vec3`, ou nada para o lugar do servidor. `entity_seen` só vem para entidades cujo `live_entity_spawn_data` pediu isso com `when_seen`, e é respondido com o payload para aquele jogador. Os clientes só recebem uma entidade dos tipos do plugin depois do `entity_load` dela, então o que é definido ali chega a eles a tempo, também para uma que `/summon` adicionou.

### Projéteis {#projectiles}

Use `calcite.projectiles` em uma instância nativa com a permissão `live`. `ProjectileState.read` retorna a família, o UUID opcional do dono e os indicadores de voo. Uma família que um servidor posterior adicionar vem como `Other` com o número dela. O UUID do dono pode ser todo zero. Campos que não se aplicam valem `none`. Contadores com sinal mantêm os valores armazenados. Em flechas e tridentes, `grounded_ticks` conta os ticks para o desaparecimento e pode ser reiniciado.

Este exemplo aumenta para 120 ticks a duração do brilho de uma flecha espectral se ela puder atingir o alvo agora. A mudança continua valendo para a flecha mesmo que ela acabe atingindo outro alvo.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.projectiles.{ArrowEdit, ProjectileState}

pub fn prepare_spectral_arrow(ctx: LiveCtx, projectile: Entity, target: Entity) -> bool ! AbiError {
    let state = try ProjectileState.read(ctx, projectile)
    let ticks = state.glow_ticks else return false
    if ticks >= 120 { return false }
    let allowed = try ProjectileState.can_hit(ctx, projectile, target)
    if not allowed { return false }
    let edit = ArrowEdit { glow_ticks: some(120) }
    return try edit.apply(ctx, projectile)
}
```

`ProjectileState.can_hit` verifica o dono, o veículo, a equipe, os contatos anteriores e as partes do dragão. Não causa impactos, dispara eventos nem concede permissões. Alcance, proteção e dano são verificados à parte. `projectile_hit_entity` continua colocando o pedido de impacto na fila.

Use `ArrowEdit` em flechas comuns e espectrais. Defina pelo menos um campo. `pickup` aceita 0 (nunca), 1 (permitida) ou 2 (só no criativo). `critical` é um booleano, `pierce` vai de 0 a 127 e `base_damage` deve ser finito e estar entre 0 e 2147483647, inclusive. Só flechas espectrais aceitam `glow_ticks`, com valor mínimo de 0.

`apply` valida todas as alterações e preserva o movimento e o histórico de contatos. Retorna true se algo mudar e false para valores equivalentes. Uma falha posterior do plugin não desfaz a alteração. Um identificador inválido gera `bad_handle`, uma entidade que não existe mais gera `stale_handle` e uma entidade remota ou de outro mundo gera `out_of_region`. Um tipo ou alteração inválida gera `bad_argument` e um contato em pausa gera `conflict`.

## Jogadores {#players}

| Função | O que faz |
| --- | --- |
| `live_player` | Posição, alcance, modo de jogo, slot selecionado, comida, níveis e flags, como um `LivePlayer`. |
| `live_player_stack`, `live_player_stacks`, `live_player_stack_set`, `live_player_give` | O inventário dele, slots de 0 a 40. |
| `live_player_cooldown`, `live_player_using` | A espera de um item, e manter o uso pressionado. |
| `live_player_stack_cooldown` | O grupo de `use_cooldown` da pilha ou, na falta de grupo, o ID do item. |
| `live_player_grant`, `live_player_stat_add`, `live_player_stat_value` | Dão um critério de um progresso, somam a uma estatística, leem uma. |
| `live_player_revoke` | Retira um critério de um progresso, ou todos. [`calcite.advancements`](players.md#advancements) os lê com seus momentos. |
| `live_player_stat_edit` | Corrige uma estatística sem alterar a pontuação. |
| `live_may_build`, `live_may_build_as`, `live_may_use` | Se a proteção do ponto de nascimento, a borda do mundo e as proteções de outros plugins deixam que ele, ou alguém que não está online, mude um bloco, e se o modo de jogo dele deixa. |
| `live_guarded` | Se as proteções de outros plugins deixam que o próprio plugin mude o que há em uma posição. |

Um jogador tem dois handles: o próprio, que `live_player` recebe, e o da entidade dele, `LivePlayer.entity`, que as funções de entidade recebem. Antes que o plugin mude um bloco por um jogador onde o vanilla já não teria perguntado, chame `live_may_build` e `live_may_use`. O servidor não verifica nenhum dos dois para `live_block_set`. Mas o que outro plugin protege contra plugins com `world_guards_set` fica como está: mudar ali um bloco, uma entidade ou um contêiner dá `conflict`, ou false em `live_block_set` e `live_block_break`, e `live_act` não faz nada. As entidades e entidades de bloco do próprio plugin ali ainda podem ser mudadas, mas não adicionadas.

Um plugin que move algo tira em uma chamada e entrega em outra, e pode ser que só a primeira seja recusada: uma máquina na beira de um lugar protegido copiaria um baú dali com tudo o que contém, ou a cada tick um item que está ali no chão. Por isso, pergunte a `live_guarded` por cada posição antes de tirar ou entregar algo, e trate o que está protegido como se não estivesse ali. Ela dá 2 onde o plugin não pode mudar nada, 1 onde só outras posições estão protegidas, e 0 onde nada no mundo está, e então basta uma pergunta.

Dos eventos de outros plugins, `"entity_damage"` e `"entity_heal"` são disparados durante uma chamada live, e os manipuladores deles podem alterar ou cancelar o que ela faz com um jogador ou uma criatura. Se cancelam um golpe, `live_entity_hurt` dá false, e não há empurrão, nem `entity_hit`, nem drops. As proteções vêm primeiro: um golpe que elas recusam não é perguntado a ninguém. Os manipuladores do próprio plugin para esses dois eventos não rodam durante as chamadas live dele, nem os de um plugin cujo serviço a chamada esteja usando ou cujo manipulador esteja tratando um evento que ela disparou. Uma entidade do tipo de um plugin nunca os dispara, e recebe o callback `hurt` como sempre. O que os manipuladores alteram vale depois da chamada live, exceto o que eles dão ao jogador atingido. Nesse momento eles não podem carregar chunks nem criar mundos, e o tempo deles conta como o da chamada live. `live_explode_with_source` e `live_explode_at` disparam `"explosion"` durante a chamada live. Os manipuladores do próprio plugin que fez a chamada não rodam. O tempo dos demais conta como parte da chamada live.

As chamadas de clique vêm antes de o servidor ter feito qualquer coisa com o clique. Responder 1 significa que está feito: nenhum bloco é usado, nenhum item é colocado, e a instância live de nenhum outro plugin é consultada. Responda isso só para cliques que são seus.

### Estatísticas do jogador {#player-statistics}

`StatisticKind.Mined` conta blocos. `Crafted`, `Used`, `Broken`, `PickedUp` e `Dropped` contam itens. `Killed` e `KilledBy` contam tipos de entidade. `from_entry` verifica o registro mesmo quando um bloco e um item têm o mesmo nome.

```calx
import calcite.{AbiError, LiveCtx, Player, RegistryEntry}
import calcite.statistics.{StatisticKind}

pub fn award_uses(ctx: LiveCtx, player: Player, item: RegistryEntry) -> i32 ! AbiError {
    let uses = try StatisticKind.Used.from_entry(ctx, item)
    try uses.award(ctx, player, 2)
    return try uses.value(ctx, player)
}
```

`named` aceita um ID curto ou com espaço de nomes. Os contadores integrados só podem ser selecionados pelo nome, como em `StatisticKind.Custom.named("jump")`. O servidor verifica o nome a cada leitura ou incremento. Um nome desconhecido retorna `not_found`. Uma estatística conhecida começa em zero.

Por padrão, `award` soma um. Se o valor for zero ou negativo, retorna `bad_argument`. O servidor limita a contagem a `2147483647` e atualiza os objetivos correspondentes do placar como de costume.

`set_count`, `increase` e `decrease` corrigem a contagem e retornam o novo valor. A contagem esperada opcional inclui os ganhos deste tick. Uma diferença resulta em `conflict`. Para somar ou subtrair, use um valor positivo. Um resultado fora de 0 a 2147483647 gera `bad_argument`. Ambos os erros preservam a contagem.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.statistics.{StatisticKind}

pub fn undo_jump(ctx: LiveCtx, player: Player, displayed: i32) -> i32 ! AbiError {
    let jumps = StatisticKind.Custom.named("jump")
    return try jumps.decrease(ctx, player, expected: some(displayed))
}
```

`add_objective` cria um objetivo no placar para uma estatística integrada. Use `none` para o título padrão. Um objetivo existente permanece intacto e a chamada retorna `false`. Conceder ou zerar afeta a pontuação. Correções preservam os pontos. Ele pode acompanhar outra estatística. Um objetivo novo continua existindo depois que o plugin é removido, então inclua o ID do plugin no nome.

## Contêineres e pilhas {#containers-and-stacks}

Uma pilha é o ID de execução do item como `u32` little-endian, a quantidade como `i32` little-endian, e depois os componentes como NBT sem nome, se houver. Nenhum byte é uma pilha vazia. O ID de execução de um item são os 32 bits baixos do handle que `id_resolve(REGISTRY_ITEM, ...)` dá.

| Função | O que faz |
| --- | --- |
| `live_container`, `live_container_read`, `live_container_set` | Um baú, fornalha ou outro contêiner em uma posição: quantos slots ele tem, o que há neles, definir um. |
| `live_container_side`, `live_container_may` | Os slots que um lado alcança, e se uma pilha pode entrar ou sair. |
| `live_storage_read`, `live_storage_move` | O armazenamento de recursos de outro plugin por um lado, como o `Storage<T>` da Transfer API do Fabric o lê: visões de itens, fluidos ou energia, e colocar ou retirar até uma quantidade, ou apenas descobrir quanto seria movido. |
| `live_stack_encode`, `live_stack_decode`, `live_stack_json` | Uma pilha como os pacotes a escrevem, lida de um pacote, ou lida do JSON de uma receita. |
| `live_item`, `live_item_info`, `live_burn_time` | Os componentes padrão de um item, o bloco que ele coloca e se cabe em itens contêineres, e por quanto tempo ele queima. |
| `live_fluid_info` | Como é um fluido em um mundo, como `calcite.fluids.FluidInfo`: sua chave de tradução, bloco, balde, fluxo e física. |
| `live_craft` | O que uma grade de fabricação produz. |
| `live_craft_preview` | Com as pilhas live organizadas por linha, `calcite.crafting.preview(ctx, world, width, height, grid)` retorna `recipe`, `result`, a grade `matrix` após uma fabricação e as sobras que não couberam em seus slots em `overflow`, cada uma com seu `slot`. Não move itens nem ativa eventos de jogador. É uma fabricação na grade de um jogador ou em uma bancada de trabalho: um fabricador ejeta tudo o que a receita devolve e nunca faz uma receita marcada com `player_only`. |
| `live_station_preview` | Em `calcite.stations`, use `cooking` com um `Cooker` de `calcite.recipes`, `brewing` para uma garrafa e um reagente, `stonecutting` para ver todas as opções na ordem do menu ou `smithing` para testar um molde, uma base e uma adição. Passe os bytes das pilhas no formato Live. Use `[]` se faltar o molde ou a adição. No cozimento, no preparo de poções e na ferraria, se nenhuma receita corresponder, o retorno será `none`. Confira também o campo `result` da correspondência. Ao aplicar o mesmo acabamento de armadura duas vezes, a receita corresponde, mas nenhum item é produzido. |
| `live_act`, `live_dispense` | Usam uma pilha como um jogador usaria, sem um jogador, ou como um ejetor usaria. |

Para que funis, liberadores e fabricadores acessem um bloco do próprio plugin, a definição dele tem `container: 1b` e a instância responde a três chamadas: `container_read` com o byte 1 e os slots que o lado alcança, `container_may` com se uma pilha pode entrar ou sair, e `container_set` recebe a nova pilha do slot. Responda também a `container_fits`, com o byte 1 e cada slot em que uma pilha pode entrar e que tem espaço para ela: é uma chamada para todos os slots no lugar de um `container_may` para cada um, e a única que um funil sobre um contêiner cheio faz. A instância live de outro plugin também só o alcança se a definição tiver `container_shared: 1b`; sem essa chave, as chamadas dela dão `not_found` e a instância não é consultada, enquanto os funis continuam funcionando.

As instâncias de outros plugins também acessam o bloco com as funções `live_container`. As chamadas delas chegam como as de um funil, com 6 como lado quando não perguntam por nenhum. Enquanto responde, a instância não pode olhar os contêineres de um terceiro plugin: isso dá `not_found`, assim como um contêiner do próprio plugin. `budget_exceeded` significa que o tempo do tick para outros plugins acabou e o dono não foi consultado, então tente de novo em um tick posterior. `service_failed` significa que ele foi consultado e falhou. Um plugin com `api_version` abaixo de 1.138 recebe `not_found` nos dois casos. Donos devem verificar primeiro e escrever por último: depois de um `service_failed` de `live_container_set`, a pilha pode ter sido guardada mesmo assim. A permissão para colocar algo depois que o tempo do tick acabou vale só para armazenamentos, não para contêineres. Alcançar contêineres de outro plugin está disponível a partir da API de plugin 1.64; um servidor mais antigo dá `not_found` ali, então quem chama e oferece suporte a servidores mais antigos deve verificar antes se `ctx.abi_version()` é pelo menos `0x10040` (1.64).

Para que a instância de outro plugin acesse o armazenamento de recursos do plugin, a definição do bloco tem `storage: 1b` e a instância responde duas chamadas, `storage_read` e `storage_move`, como a Transfer API do Fabric lê um `Storage<T>` e insere ou extrai. O tipo é um `StorageKind`: item, fluido ou energia. Uma variante fica vazia quando não há recurso, e sempre para energia; nos outros casos é o ID em tempo de execução do recurso como `u32` little-endian seguido, se houver componentes, de um composto NBT binário sem nome. Uma visão é o tamanho da variante como `u32` little-endian, a variante, e a quantidade e a capacidade como `i64` little-endian. As quantidades são unidades de itens, droplets de fluido (81000 por balde) ou unidades de energia. `storage_read` não responde nada se o bloco não tiver armazenamento desse tipo nesse lado; se tiver, responde o byte 1 e cada visão que o lado alcança, precedida do seu tamanho como `u32` little-endian. `storage_move` recebe o tipo, a quantidade máxima, `take`, `simulate` e a variante, e responde a quantidade movida, ou que seria movida, como `i64` little-endian; com `simulate` nada muda. Um bloco sem `storage` dá `not_found` e não é consultado. Compare os componentes como NBT, não byte a byte, porque as chaves podem vir em qualquer ordem. Sem componentes não há composto, e um composto vazio é inválido.

As instâncias de outros plugins acessam o armazenamento com `live_storage_read` e `live_storage_move`, com 6 como lado quando não indicam nenhum e com um `StorageKind`. Um movimento real (`simulate` falso) em um bloco protegido dá `conflict` antes de o dono ser consultado; leituras e simulações não. Enquanto responde, a instância não pode olhar o armazenamento de um terceiro plugin: isso dá `not_found`, assim como um armazenamento do próprio plugin. `budget_exceeded` significa que o tempo do tick para outros plugins acabou e o dono não foi consultado, então tente de novo em um tick posterior. `service_failed` significa que ele foi consultado e falhou. Donos devem verificar primeiro e escrever por último: depois de um `service_failed` de um movimento real com `live_storage_move`, o recurso pode ter sido movido mesmo assim, e não há transação para desfazer isso. O acesso ao armazenamento de outro plugin existe a partir da API de plugins 1.69; quem dá suporte a servidores mais antigos deve verificar antes se `abi_version()` é pelo menos `0x10045` (1.69).

Um plugin que acessa o armazenamento de outro pode usar `calcite.transfer` em vez dos bytes. `ItemStorage`, `FluidStorage` e `EnergyStorage` indicam um bloco e um lado, e `views`, `insert` e `extract` trabalham com valores tipados. Compare as variantes com `same`, pois os componentes vêm em qualquer ordem. Para mover algo de um armazenamento para outro, `move_to` testa primeiro as duas pontas e devolve o que a outra não aceita:

```calx
import calcite.{AbiError, LiveCtx}
import calcite.transfer.{FluidStorage, FluidVariant}

fn pour(ctx: LiveCtx, tank: FluidStorage, into: FluidStorage, fluid: FluidVariant, most: i64) -> i64 ! AbiError {
    let moved = try tank.move_to(ctx, into, fluid, most)
    return moved.amount
}
```

`amount` é o que chegou. `unconfirmed` é o que nenhuma das pontas confirma: se o plugin do destino falha, ele pode ter guardado o recurso, então ele não é devolvido, pois poderia ser duplicado. O recurso se perde quando retirá-lo gastou quase todo o tempo que o watchdog de travamento deixa, pois então nenhuma das pontas pode ser consultada de novo. É mais provável em `start` ou com um `crash-hang-seconds` baixo. Dá `conflict` quando outro plugin protege uma das pontas, antes de mover qualquer coisa. A simulação sozinha não verifica as proteções, então consulte `guarded` se você usa `extract` e `insert` diretamente. `calcite.energy` faz o mesmo para energia, na forma do Team Reborn Energy.

`slot(n)` restringe um armazenamento a um de seus slots ou tanques, contados a partir de 0 como `views` os lista: `tank.slot(1).move_to(...)`. Sem `calcite.transfer`, é `live_storage_slot_move`. Para isso, o dono também responde `storage_slot_move`, ou o byte 0 se o armazenamento dele não tiver slots para acessar. Nesse caso o resultado é `unsupported`, assim como ao simular quando o dono não responde nada. O que o destino acaba não aceitando volta para o mesmo slot, então, se nada puder ser colocado nele, fica em `unconfirmed`.

Itens também podem conter algo, como um tanque ou uma bateria. A definição deles tem então `storage: 1b`, e a instância responde `item_storage_read` e `item_storage_move`. Outro plugin usa `HeldItems`, `HeldFluids` ou `HeldEnergy` de `calcite.transfer` com uma pilha de um: `fill_from(ctx, tank, ...)` o enche a partir do armazenamento de um bloco, e `empty_into(ctx, tank, ...)` o esvazia nele. Quando retornam, o bloco já mudou, mas o item só em `stack`. Use-os apenas com um item que o plugin possa alterar e devolva `stack` ao slot logo em seguida: senão, o que foi movido fica duplicado ou se perde. `stack` pode então ser outro item ou estar vazia, por isso tenha onde colocar o que voltar. Os itens de uma pilha maior são tratados um a um. Disponível a partir da API de plugins 1.172.

## Menus {#menus}

`live_menu_open(player, menu, title)` abre um menu e dá o número da janela. `menu` é qualquer tipo de menu: os do vanilla, como `generic_9x1` de `REGISTRY_MENU`, funcionam para todo cliente. Um tipo do próprio plugin precisa de um cliente com o mod, e é `unsupported` para os outros. Com um título vazio o servidor não envia nada, para um plugin que abre a tela com um payload próprio.

O servidor mostra o que lhe dizem e não guarda slots:

| Função | O que faz |
| --- | --- |
| `live_menu_slots` | Diz o que há em cada slot, incluindo os 36 do próprio jogador, e no cursor. O cliente recebe o que difere. |
| `live_menu_slot` | Envia um slot. |
| `live_menu_number` | Envia um dos números do menu, como o de uma barra de progresso. |
| `live_menu_close` | Fecha-o, sem `menu_close`. |

Cada clique vem como `menu_click` com um `LiveMenuCall`: o slot, o botão e o tipo de clique, um `LIVE_MENU_INPUT_*`. O plugin move as pilhas, põe as do jogador no inventário dele com `live_player_stack_set` e envia `live_menu_slots` de novo. O servidor já verificou que o menu é o que o jogador tem aberto e que ele está vivo e não é espectador. Verifique o resto: que o slot existe, que o botão serve, que o jogador ainda está perto e que o bloco ainda está lá. Envie `live_menu_slots` também depois de um clique que você recusa, já que o cliente moveu a pilha do lado dele.

## Clientes com o mod {#clients-with-the-mod}

Um cliente diz quais canais conhece. O que ele envia em um canal do namespace do plugin, como `crystals:grow` para o plugin `crystals`, vem como `LIVE_CALL_PAYLOAD` sem registrar o canal: o handle do jogador, o canal com o comprimento antes dele, depois os dados. Os bytes vêm do cliente, então verifique cada comprimento e cada número neles, e se o jogador pode fazer o que eles pedem.

Para enviar um, registre o canal no carregamento com `channel_register`, e então:

```calx
/// Sends a payload to a player's client.
fn send(c: LiveCtx, player: Player, channel: String, data: List<u8>) ! AbiError {
    let now = try c.live_player(player)
    try c.custom_payload_send(Connection { raw: now.connection }, channel, data)
}
```

Os dois precisam de `modded_clients`. Ele sai quando a chamada termina. Se a chamada remover uma entidade depois de enviá-lo, ele sai antes da remoção, para o cliente ainda ter a entidade. Para todos que veem um bloco ou uma entidade, use `live_chunk_watchers` e `live_watchers`. [Pacotes brutos e clientes com mods](raw-packets.md) tem os IDs de registro de que um cliente com o mod precisa, e o que é mostrado aos clientes vanilla no lugar.

## O mundo ao redor {#the-world-around}

| Função | O que faz |
| --- | --- |
| `live_worlds`, `live_world` | Os mundos abertos, e a hora, o clima, a altura, a dificuldade e as flags de um. |
| `live_light`, `live_biome` | Luz e bioma em uma posição. |
| `live_environment`, `live_environment_at` | `calcite.environment.dimension(ctx, world)`, `calcite.environment.at(ctx, world, pos)`. Leia as regras da dimensão ou inclua o bioma de um bloco. Para camas, use a cabeceira. Dormir e definir o renascimento podem ter condições diferentes. A consulta não consome números aleatórios nem carrega chunks. |
| `live_sound`, `live_particles`, `live_level_event`, `live_destroy_progress` | Sons, partículas, eventos de nível e rachaduras, para os jogadores próximos. |
| `live_game_event`, `live_explode` | Avisam os sensores de sculk, causam uma explosão. |
| `live_minecart_explode` | Detona um carrinho com TNT. O dano é atribuído a `igniter` ou, com `none`, a quem acendeu o pavio. `speed` é em blocos por tick, e `-1.0` usa a velocidade horizontal do próprio carrinho. Com `tnt_explodes` desativado, a chamada retorna false e só remove carrinhos com o pavio aceso. Os manipuladores de dano podem ser executados, mas não há evento `explosion` aninhado. |
| `live_explode_with_source` | Exige uma entidade de origem e o chunk do centro carregado. Com `LIVE_EXPLODE_FLAG_INCLUDE_SOURCE` em `flags`, a explosão também pode ferir e empurrar essa entidade. Nos dois casos, outros plugins podem mudar a potência, poupar blocos ou cancelar a explosão em `explosion`. `entities` no evento lista a origem se a explosão puder atingi-la, mas não outros jogadores. A chamada retorna false se não houve explosão, normalmente porque foi cancelada. `live_explode` poupa a origem e não dispara `explosion` durante a chamada. |
| `live_explode_at` | Provoca uma explosão sem entidade de origem. O chunk do centro precisa estar carregado. Em `explosion`, `source` é uma string vazia e o campo `actor` está ausente. Outros plugins podem mudar a potência, poupar blocos ou cancelar a explosão. Retorna `false` se ela for cancelada e `true` se houve explosão, mesmo que não tenha atingido nada. |
| `live_loot` | Sorteia uma tabela de saque. |
| `live_portal_exit` | Aonde um portal do Nether leva. |
| `live_scores`, `live_score_set`, `live_objective_add` | Objetivos do placar. |
| `live_score_triggerable`, `live_score_set_triggerable` | Consulte ou permita um uso de `/trigger`. O desbloqueio cria a pontuação com valor zero se ela não existir. Uma pontuação existente mantém o valor, o nome de exibição e o formato numérico. Quando o comando é executado com sucesso, a pontuação volta a ser bloqueada. |
| `live_team`, `live_team_of`, `live_team_entry` | Consulta uma equipe pelo nome ou por uma entrada, ou obtém a entrada de uma entidade. |
| `live_team_members`, `live_team_edit`, `live_team_move` | Lista os membros, altera as configurações ou move várias entradas de uma vez. |
| `live_objective`, `live_objective_edit` | Lê ou edita um objetivo do placar principal. |
| `live_score`, `live_score_edit`, `live_score_reset` | Lê, edita ou remove a pontuação de uma entrada. |
| `live_text_resolve` | Preenche as pontuações, os seletores e o NBT em um texto. |
| `live_map`, `live_map_mark`, `live_map_unmark`, `live_map_mark_data` | O lugar e a escala de um mapa, e as marcas do plugin nele. |

Em uma chamada live, `calcite.explosions.explode(ctx, at, power, blocks)` recebe uma `Location`, uma potência de 0 a 128 como `f32` e um modo `LIVE_EXPLOSION_*` como `u32`. Retorna se houve explosão. Os demais argumentos têm os valores padrão `fire = false, source = none, include_source = false, damage = ""`. Passe `some(entity)` em `source` para usar `live_explode_with_source`. Se `include_source` for `true` e você omitir a entidade de origem, receberá `bad_argument`.

Se a origem for TNT ativada, uma flecha, um projétil arremessado ou uma bola de fogo, passe `require_owner: true` como último argumento de `explode`. O dono atual deve ser um jogador, mob ou suporte de armadura ainda vivo e carregado no mesmo mundo. O dano é atribuído ao dono e a origem direta é mantida. Se o tipo de entidade ou o mundo estiver incorreto, a chamada retorna `bad_argument`. Se faltar o dono, retorna `not_found`. Nos dois casos, a explosão é recusada sem recorrer a outro responsável. `include_source` controla separadamente se a explosão pode atingir a origem.

Em um manipulador de região de `explosion`, passe uma `List<BlockPos>` para `calcite.explosions.spare_blocks(ctx, mut event, spared)`. A função remove da lista atual de `blocks` as posições correspondentes e retorna o número de posições removidas como `usize`. Mudar `power` recalcula os blocos atingidos e descarta as alterações na lista. Outro plugin pode fazer isso antes ou depois do seu manipulador, então o número não garante que os blocos sobrevivam. Para um lugar que precise ficar intacto, use [`world_guards_set`](api/world.md#world_guards_set).

A partir da API 1.97, com `live_particles` uma vibração pode seguir uma entidade em movimento. Use `{type:'minecraft:entity',source_entity:[I;1,2,3,4]}` com o UUID dela em `destination` e um inteiro positivo em `arrival_in_ticks`. Ela vai até os pés do alvo. Use `y_offset` em `destination` para indicar uma altura a partir dos pés, como 1.62 para os olhos de um jogador em pé. O alvo precisa estar neste mundo. Mesmo com `far` ou `only`, só os jogadores que acompanham a entidade e o próprio jogador de destino podem ver a partícula.

`live_portal_exit` pode precisar carregar chunks, o que não pode acontecer durante uma chamada. Na primeira vez ele dá `conflict`, e a mesma chamada dá a resposta a partir do fim daquele tick, por 100 ticks. Então guarde o pedido e pergunte de novo no tick seguinte.

### Equipes do placar {#scoreboard-teams}

As chamadas ao vivo atuam em equipes existentes. Você pode ler as mudanças na hora. As chamadas comuns para criar, remover ou formatar uma equipe ou atribuir um jogador continuam na fila.

`LiveTeam.named` busca o nome exato. `LiveTeam.of` retorna `none` para uma entrada sem equipe. Nesse caso, a chamada direta `live_team_of` retorna zero bytes. A chave `key` reúne o nome e um número de série positivo. Obtenha outra chave depois de reiniciar o servidor ou recriar a equipe.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.teams.{LiveTeam, TeamEdit, move_members}

pub fn move_to_team(ctx: LiveCtx, holder: String, name: String) -> i32 ! AbiError {
    let target = try LiveTeam.named(ctx, name)
    let current = try LiveTeam.of(ctx, holder)
    let source = if let team = current { some(team.key.copy()) } else { none }
    return try move_members(ctx, [holder.copy()], source, some(target.key.copy()))
}

pub fn disable_friendly_fire(ctx: LiveCtx, name: String) -> bool ! AbiError {
    let team = try LiveTeam.named(ctx, name)
    return try team.key.edit(ctx, TeamEdit { friendly_fire: some(false) })
}
```

`key.members(ctx)` lê a lista completa. `key.edit` preserva as configurações omitidas e só retorna true se algum valor mudar.

`move_members` verifica todas as entradas antes de movê-las. Aceita de 1 a 256 entradas distintas. Passe `none` na origem para entradas sem equipe ou no destino para sair da equipe. Se a equipe atual ou o número de série não corresponder, a chamada retorna `conflict`.

`LiveTeam.names(ctx)` lista todas as equipes com a API 1.171. `LiveTeam.all(ctx)` lê as equipes cujos nomes não estão vazios e respeitam o limite de 128 bytes UTF-8 de `live_team`. `key.add(ctx, holders)` coloca qualquer número de entradas na equipe e as tira das equipes em que estavam. Se alguma estiver em uma equipe com nome mais longo, nenhuma é movida e o resultado é `budget_exceeded`. `key.take_off(ctx, holders)` remove as que estão nela e ignora as demais. As duas retornam quantas entradas mudaram. Elas movem até 256 por vez, então um erro pode deixar algumas já movidas. `key.all_members(ctx)` lê uma equipe de qualquer tamanho, além dos limites de `members`.

O nome aceita até 128 bytes em UTF-8 e cada entrada até 1.024. Um instantâneo ou uma alteração aceita até 256 KiB. A lista de membros aceita até 4.096 entradas. Cada lista tem limite de 1 MiB. Exceder um limite resulta em `budget_exceeded`. Uma equipe maior ainda pode ser alterada e receber membros enquanto o nome, as configurações e os membros somarem até 1 MiB.

### Efeitos de blocos {#block-effects}

`BlockCue` usa `live_level_event` para exibir um efeito sem alterar o mundo. O `BlockData` pode ser diferente do estado do bloco em `pos`.

```calx
import calcite.{AbiError, BlockPos, LiveCtx, Player, World}
import calcite.block_cues.{BlockCue}
import calcite.block_data.{BlockData}

pub fn preview_log(ctx: LiveCtx, world: World, pos: BlockPos, player: Player) ! AbiError {
    let state = try BlockData.parse(ctx, "minecraft:oak_log[axis=x]")
    try BlockCue.broken(state, silent: true).send(ctx, world, pos, some(player))
}
```

Os jogadores no mesmo mundo a menos de 64 blocos de distância veem as partículas de quebra, exceto `player`. Omita `silent` para reproduzir o som também. Omita `some(player)` para incluir todos os jogadores próximos. Envie `BlockCue.brush_complete(state)` e `BlockCue.bone_meal()` da mesma forma. Ambos também têm som. As partículas da farinha de osso dependem do bloco que o cliente tem em `pos`: precisa ser água ou um bloco em que a farinha de osso funcione. O pacote aceita valores de `pos.y` de -2048 a 2047.

### Objetivos e pontuações {#objectives-and-scores}

Use `calcite.live_scores` em um `LiveCtx` nativo com a capacidade `live` para acessar o placar principal persistente. `LiveObjective.named` retorna um instantâneo, cuja `key` lê e altera o objetivo e as pontuações dele. `score` lê uma única entrada e retorna `none` se a pontuação não existir. Leia de novo para ver as alterações. O número positivo `serial` só vale durante a execução atual do servidor. Um objetivo ausente gera `not_found`. Se outro objetivo de mesmo nome tomar o lugar dele, a chamada retorna `conflict`.

Este exemplo oculta o número no objetivo `points`, que permite gravação. `edit_score` compara o valor antes e `create_score` exige que a pontuação ainda não exista. Se o número já estiver em branco, o exemplo retorna false.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.live_scores.{LiveObjective, ScoreEdit}
import calcite.scoreboards.{ScoreFormat}

pub fn blank_score(ctx: LiveCtx, holder: String) -> bool ! AbiError {
    let points = (try LiveObjective.named(ctx, "points")).key
    let blank = ScoreEdit { format: some(ScoreFormat.Blank) }
    if let current = try points.score(ctx, holder) {
        return try points.edit_score(ctx, holder, current.value, blank)
    }
    return try points.create_score(ctx, holder, 0, blank)
}
```

`edit` recebe um `ObjectiveEdit`. `edit_score` e `create_score` recebem um `ScoreEdit`. Todos validam a edição inteira antes de aplicá-la e só retornam true se algo mudou. As alterações são imediatas e persistem mesmo que ocorra um erro mais adiante no mesmo callback. Campos omitidos mantêm seus valores. Cada edição de um objetivo ou pontuação em acompanhamento envia no máximo uma atualização. `reset` remove uma pontuação e retorna false se ela não existir. Só o valor é comparado com `expected`. Um valor diferente ou a tentativa de gravar um valor somente para leitura gera `conflict`. Uma pontuação somente para leitura pode ser removida, como faz `/scoreboard players reset`. Uma pontuação nova não tem rótulo se você não der um. Em um objetivo com `auto_update`, quando um comando, gatilho ou critério muda a pontuação, o rótulo passa a ser o nome de exibição do dono dela. Ainda é possível editar o rótulo e o formato numérico de uma pontuação existente. Novas pontuações começam bloqueadas. Alterações de exibição preservam o bloqueio de `/trigger`.

As chamadas diretas usam compostos NBT sem nome. Uma pontuação ausente retorna zero bytes. `serial`, `value` e `expected` são campos `Int`. `criterion` é uma string. `slots` lista os nomes das posições de exibição em ordem de ID. `hearts`, `auto_update`, `read_only` e `locked` são indicadores `Byte` com valor 0 ou 1. `title` e `label` são componentes de texto no formato usado para salvá-los. O campo `type` de `format` aceita `minecraft:blank`, `minecraft:fixed` com um componente em `value` ou `minecraft:styled` com campos de estilo. Versões posteriores podem adicionar campos, posições e formatos. O SDK entrega em `other_format` um formato que não conhece.

Defina `clear_label` ou `clear_format` como `Byte` 1 e omita o campo correspondente. Edições vazias, chaves desconhecidas ou repetidas, campos contraditórios e tipos incorretos geram `bad_argument`. Os nomes do objetivo e da entrada precisam ter conteúdo e respeitar os dois limites por nome, 32.767 unidades UTF-16 e 65.535 bytes em UTF-8 modificado. Uma resposta ou edição NBT acima de 256 KiB ou com mais de 64 níveis de aninhamento gera `budget_exceeded`.

A API 1.171 permite listar o placar, mudar o que suas posições de exibição mostram e remover um objetivo. Este exemplo deixa os pontos só na lista de jogadores, esvazia a barra lateral e remove os objetivos da última rodada:

```calx
import calcite.{AbiError, LiveCtx}
import calcite.live_scores.{DisplaySlot, LiveObjective, clear_slot}

pub fn end_round(ctx: LiveCtx) ! AbiError {
    let points = (try LiveObjective.named(ctx, "points")).key
    _ = try points.show_only(ctx, some(DisplaySlot.PlayerList))
    _ = try clear_slot(ctx, DisplaySlot.Sidebar)
    for o in try LiveObjective.all(ctx, some(String("dummy"))) {
        if o.key.name.starts_with("round.") { try o.key.remove(ctx) }
    }
}
```

`LiveObjective.names` e `LiveObjective.all` abrangem todos os objetivos ou só os de um critério, como o que `Statistic.criterion()` fornece. `shown_in` encontra o objetivo de uma posição. `show` coloca um objetivo em uma posição no lugar do que havia, e `show_only` também o tira das outras. `DisplaySlot.TeamSidebar(color)` é a barra lateral dos jogadores de uma equipe dessa cor. Essas chamadas retornam false se nada mudou. `remove` também remove as pontuações do objetivo. O jogo permite um objetivo com nome vazio, mas nenhuma outra chamada consegue lê-lo, então só `names` o inclui.

`score_entries` lista todas as entradas, `scores_of` lê todas as pontuações de uma e `reset_scores` remove a entrada com todas elas. Uma entrada cujo último objetivo foi removido continua na lista até ser redefinida. As chamadas diretas são `live_scoreboard_names` e `live_team_page`, com até 4.096 nomes por página, `live_display_slot`, `live_objective_remove` e `live_entry_reset`.

### Marcas em mapas {#marks-on-maps}

`live_map_mark` põe uma marca em um mapa, pelo ID do mapa, o `minecraft:map_id` da pilha dele, e uma chave do plugin. A mesma chave de novo muda essa marca. Ela tem a aparência de um `minecraft:map_decoration_type`, do vanilla ou um que o plugin [registrou](registries.md#what-can-be-registered). Ela é mostrada a até 63 pixels do meio do mapa, e a função diz se é. Os bytes em `data` são do próprio plugin, como onde está o bloco que a marca representa. Um cliente com o mod do plugin só recebe uma marca de um tipo que o plugin registrou depois que o plugin chamou `registry_remap` para `REGISTRY_MAP_DECORATION_TYPE`.

As marcas são salvas com o mapa. Enquanto o plugin não está carregado, elas são mantidas e não são mostradas. As marcas de outro plugin podem ter as mesmas chaves, e nenhum dos plugins vê ou muda as do outro. Uma cópia bloqueada do mapa também tem as marcas.

O vanilla tira um estandarte de um mapa quando o mapa é redesenhado ali e o estandarte sumiu. `map_mark_check` é o mesmo para uma marca: vem com o ID do mapa, a chave e `data` quando a coluna de blocos em que a marca foi posta foi desenhada. Olhe o bloco no mundo, e chame `live_map_unmark` ou `live_map_mark` se ele não está como estava. A entrada:

| Bytes | |
| --- | --- |
| 0 a 7 | O handle do mundo, um `u64` |
| 8 a 11 | O ID do mapa, um `i32` |
| 12 a 15 | Quantos bytes a chave tem, um `u32` |
| A partir de 16 | A chave, depois `data` |

Para que um clique com um mapa ponha ou tire uma marca, como com um estandarte, responda a `use_block` para `minecraft:filled_map`: `live_map_unmark` onde `live_map_mark_data` dá o mesmo que a marca teria, ou senão `live_map_mark`, a menos que `live_map` diga que mais de 256 estão em `counted`.

## Data packs {#data-packs}

A pasta `data/` de um plugin é um [data pack](registries.md#in-a-data-pack) com as receitas, tags, tabelas de saque e progressos dele. Um `pack.mcmeta` ao lado dela com `below_world` deixa os packs do próprio mundo mudá-los.

| Função | O que dá |
| --- | --- |
| `live_resources` | Os arquivos em uma pasta de todos os packs, como `recipe` ou `recipe/crafting`: o ID de cada um, como `create:recipe/crafting/shaft.json`. |
| `live_resource` | Um arquivo, do pack mais alto que o tem. |
| `live_tag` | O que há em uma tag, como IDs de execução. |
| `live_data_fix` | Traz uma estrutura, um texto, um estado de bloco ou uma pilha de uma versão mais antiga do jogo para a desta. |

Leia o que você precisa em `start` e de novo em `reload`, não a cada tick. As duas primeiras podem ler arquivos do próprio plugin que o vanilla não usa, como receitas das suas próprias máquinas. Um nome que não tem nada dá `not_found`, e é fácil registrar isso no log e nunca olhar, então tenha um teste que procure cada tag, som e progresso que o código cita.

Em `calcite.pack_entries`, `pack_files(ctx, "recipe")` lista cada arquivo selecionado uma vez, em ordem de ID, inclusive nas subpastas. Passe um ID completo como `probe:recipe/turning/cog.json` a `ctx.live_resource` para ler o arquivo do pack de maior prioridade que o contém.

`pack_keys(ctx, "recipe")` lista as chaves válidas das entradas JSON na mesma ordem, sem ler o conteúdo dos arquivos. O exemplo dá `probe:turning/cog`. Com `pack_keys(ctx, "recipe/turning")` a chave é `probe:cog`. Use-a em `pack_value(ctx, "recipe/turning", "probe:cog")`. Só o `.json` final é removido. Uma pasta vazia devolve uma lista vazia.

### Variantes de animais {#animal-variants}

Use `calcite.variants` para gatos, galinhas, vacas, sapos, porcos, lobos e náutilos zumbis. Sapos e náutilos zumbis só têm variantes de aparência. Lobos usam `Assets.Wolf` com texturas para os estados selvagem, domesticado e irritado. Salve o primeiro valor JSON em `Animal.Pig.skin_path("farm:reed")` e o segundo em `Animal.Pig.sound_path("farm:reed")`. Inclua a textura no pacote de recursos.

```calx
import calcite.{AbiError}
import calcite.sounds.{SoundEvent}
import calcite.variants.{Animal, Assets, Cue, Model, SkinVariant, SoundVariant}
import std.json.{Json}

pub fn pig_files() -> (Json, Json) ! AbiError {
    let skin = SkinVariant {
        animal: Animal.Pig,
        assets: Assets.Skin("farm:entity/reed"),
        model: Model.Cold,
    }
    let voice = SoundVariant {
        animal: Animal.Pig,
        adult: [(Cue.Ambient, SoundEvent.Named("minecraft:entity.pig.ambient"))],
    }
    return (try skin.json(), try voice.json())
}
```

Adicione entradas `SpawnRule` a `spawn_conditions` para o surgimento natural. Uma regra sem condição vale em qualquer lugar. Ao gerar o JSON, se você omitir um conjunto obrigatório para filhotes, os valores dos adultos serão copiados. Um conjunto de sons explicitamente vazio para filhotes permanece vazio. Vacas compartilham um único conjunto de sons. `SkinVariant.read` e `SoundVariant.read` leem JSON. Seus métodos `live` leem o arquivo do pacote selecionado de maior prioridade que o contém. A leitura exige os dois conjuntos quando o formato assim determina.

## A API comum {#the-ordinary-api}

Em uma chamada live, as funções dos escopos de região e global que não dependem de uma região também funcionam: `log`, `id_resolve`, `player_send`, `data_read` e `data_write`, `task_schedule`, `message_send`, `async_file`, `custom_payload_send` e assim por diante. Elas funcionam para qualquer jogador, onde quer que ele esteja, e precisam das mesmas capacidades que em outros lugares. O que elas mudam acontece quando a chamada termina, e não acontece se ela falha.

Estas funções comuns não estão disponíveis em uma chamada live.

| Em vez de | Que dá | Alternativa |
| --- | --- | --- |
| `block_get`, `block_set`, `blocks_read`, `blocks_write` | `out_of_region` | `live_block_get`, `live_block_set`, `live_blocks_read` |
| `block_conditions` | `out_of_region` | Chame a função no escopo de região ou de servidor. |
| `entity_spawn` e outras chamadas sobre as entidades de uma região | `wrong_phase` ou `unsupported` | `live_entity_spawn` e as outras |
| `entity_by_uuid` | `wrong_scope` | `live_entity_by_uuid` |
| `player_teleport_request` | `wrong_phase` | `live_entity_place` |

Um comando que `command_run_console` executa também vem depois da chamada, então o efeito dele não pode ser lido na mesma chamada.

O que é registrado no carregamento, como `registry_register`, `command_register` e `event_subscribe`, não tem método em `LiveCtx`.

Um plugin também pode ter [`whole_world`](calling-the-host.md#the-whole-world). Seus eventos, comandos e tarefas então alcançam o mundo inteiro com as funções comuns, com a memória da instância. Suas chamadas live continuam iguais, e nelas `chunk_load` e `player_has_played` dão `wrong_scope`. Quando o `chunk_load` de outro plugin faz chunks carregarem ou descarregarem, a instância fica sabendo assim que a chamada desse plugin termina.

## Mais tarde {#later}

- **Para um bloco**: `live_tick_schedule`, que chama o callback `tick` dele.
- **Para qualquer coisa na instância**: um número de ticks no struct, descontado em `level_tick` ou `tick_end`. É a forma habitual.
- **Com `task_schedule`**: a chamada da tarefa tem a memória da instância mas não o escopo live, então ela só pode deixar uma anotação. O mesmo vale para eventos, mensagens e os resultados de `async_file` e `async_http`.

```calx
struct Notes {
    /// Results that came in and wait for the end of the tick.
    arrived: List<List<u8>> = List<List<u8>>()
}

impl Notes {
    fn run(mut self, c: LiveCtx, kind: u32, target: u64, input: List<u8>) ! AbiError {
        if kind == CALL_KIND_ASYNC {
            // No `live_*` function works here.
            self.arrived.push(try c.async_result(AsyncOp { raw: u64_le(input, 0) }))
        } else if kind == CALL_KIND_LIVE and u32.wrap(target) == LIVE_CALL_TICK_END {
            for one in self.arrived.copy() { try use_result(c, one) }
            self.arrived.clear()
        }
    }
}
```

Para isso, `part_call` precisa passar `CALL_KIND_ASYNC` adiante, e um plugin que também usa `@io` ou `kit.file` precisa então distinguir as suas próprias operações dessas.

## Limites {#limits}

| Limite | |
| --- | --- |
| Tempo | 5 segundos para cada chamada, ou um quinto de `crash-hang-seconds` ou `max-tick-time` se for menor, à parte do orçamento de tick do plugin. O `start` tem o dobro. Se o `tick-budget-ms` em `plugins/capabilities.toml` for maior, vale ele. Isso só para uma chamada que trava. Um tick tem 50 ms para tudo, então mire em poucos. Isso vale para todas as chamadas que têm a memória da instância, eventos e tarefas também, mas não para os serviços dele nem para os handlers de eventos de outros plugins, que têm o [orçamento de tick](capabilities-and-budgets.md#budgets) para cada chamada. `hold_tick` não muda nada nisso, e as chamadas live não contam para os plugins que o têm. |
| Memória | `plugin-heap-mb`, 256 MiB por padrão, ou o `heap-mb` do próprio plugin em `plugins/capabilities.toml`, até 1024. Ela contém tudo o que a instância guarda, enquanto ela roda. |
| Log | 128 linhas ou 64 KiB em uma chamada. |
| `live_blocks_read` | 4.096 blocos. |
| `live_clip`, `live_clip_hits` | 4.096 blocos ao longo de cada eixo. |
| `live_collide`, `live_entity_move`, `live_entity_box` | 33.554.432 blocos por onde a caixa e o caminho dela passam, e um caminho de 1.000 ao longo de cada eixo. |
| `live_tick_schedule` | 72.000 ticks. |
| Posições | 30.000.000 de blocos do centro em x e z, e 20.000.000 em y. |
| NBT | 496 níveis de profundidade. |

O que passa de um dos seis últimos dá `bad_argument`.

Compile com `calx build --plugin --release`. O plugin do Create roda assim umas cinco vezes mais rápido que em uma compilação de depuração.

## Threads {#threads}

Tudo o que a instância recebe roda na thread do servidor, uma chamada por vez, e o resto do servidor espera. Ela não precisa de travas. Fora dessa thread estão:

- os estágios de worldgen, que rodam em workers sem a memória da instância,
- os frames de pacotes brutos, que têm a sua própria,
- o trabalho de arquivos, HTTP, SQL e sockets, cujos resultados voltam como chamadas.

Uma chamada live de outro plugin também não pode entrar no meio. Dois plugins com instâncias live se revezam, na ordem de carregamento.

## Armadilhas {#pitfalls}

A maioria destas apareceu enquanto o mod Create era transformado em plugin.

- **Um callback que nunca vem.** O nome dele não está nos `callbacks` da definição. Nada avisa.
- **Redstone ou caixas que somem depois de um reinício.** `live_signal_set` e `live_block_boxes` duram até o bloco ou o chunk dele sumir. Defina-os de novo em `chunk_load`.
- **Tudo em dobro depois de uma falha.** `start` não limpou o que havia. Veja [falhas](#faults).
- **Uma lista que muda durante um laço.** Definir um bloco pode trazer callbacks que adicionam e removem entidades de bloco. Percorra uma cópia, e verifique se cada uma ainda está lá.
- **Agir sobre o primeiro `live_event` antes de pegar o segundo.** O que você faz então desencadeia mais, e a ordem se perde. Pegue todos, depois aja.
- **Uma máquina cortada ao meio por um chunk descarregado.** A outra ponta dela é lida como `not_found`. Deixe-a como está, e acerte-a no `chunk_load` daquele chunk.
- **Dados enviados com frequência demais.** Um cliente recebe os dados de uma entidade de bloco com o chunk, e `chunk_watch` vem logo antes disso. Grave ali o que anda sozinho, como um ângulo, e use `send` só para mudanças que um cliente não consegue deduzir.
- **O que os clientes podem fazer o plugin lembrar.** Um payload pode citar qualquer posição, jogador ou número. Limite quanto é guardado para cada jogador, e descarte isso em `player_leave`.
- **Um handle antigo.** Uma entidade em outro mundo tem outro handle. Guarde UUIDs para o que precisa durar, e procure-os com `live_entity_by_uuid`.
- **Uma resposta a `craft` que depende de mais do que a grade.** O servidor guarda cada resposta.
- **Receitas com um manipulador `craft`.** As duas chamadas usam as respostas guardadas pelo servidor. `live_craft` pula receitas sem resposta. `live_craft_preview` para na primeira delas e retorna `pending`. A fabricação normal obtém a resposta, então pode continuar em `pending` até alguém tentar essa grade. Uma chamada live não pode iniciar outra. Pelo mesmo motivo, `entity_save` não vem durante uma chamada: `live_entity_read` dá o que foi guardado por último.
- **Uma compilação de depuração em uso.** Veja [limites](#limits).

## Testes {#testing}

Uma instância live precisa de um servidor com mundos, então [um teste só do host](testing.md#test-the-host-alone) não basta. Inicie um servidor de teste em uma pasta de mundo própria, nunca em uma que importa para você, e verifique com comandos: `/setblock`, `/data get block`, `/execute if block`, `/tick step` e `/forceload`. O que `data get block` mostra é o que é salvo, então ele também testa `block_entity_read`.

Testes que valem a pena para cada entidade de bloco:

1. Coloque-a, use-a e compare `/data get block` com o que você espera.
2. Descarregue o chunk dela e carregue-o de novo. `/forceload remove` só descarrega um chunk se nenhum chunk forçado está a até três dele e ninguém está perto.
3. Pare o servidor, inicie-o e olhe de novo.
4. `/setblock` com NBT, `/setblock` com `strict`, e `/clone`.
5. Um pânico de propósito, e que tudo continua depois dele.

No repositório do Calcite, `src/test/plugin_live*.calx` testam as funções live com um plugin pequeno e um servidor em um só processo, e `src/test/support/live_probe.calx` prepara isso. `src/test/plugin_live_showcase.calx` roda o exemplo.

Referência (em inglês): [live](../../../../../docs/plugins/api/live.md), [layouts e constantes](../../../../../docs/plugins/api/types.md).
