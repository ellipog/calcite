---
title: Objetos virtuais
description: Objetos que existem só em pacotes, como hologramas, barras de chefe e blocos falsos, mostrados aos jogadores que o plugin escolhe.
---

# Objetos virtuais

Um objeto virtual existe só nos pacotes enviados a alguns jogadores: blocos mostrados no lugar dos reais, entidades, texto flutuante, barras de chefe e assim por diante. O servidor não mantém nenhum bloco ou entidade para ele, e só os jogadores a quem ele é mostrado o veem.

Os blocos falsos funcionam. Os outros tipos ainda não foram feitos, e `virtual_create` retorna `unsupported` para eles. A tabela de [tipos](#kinds) diz qual é qual. Verifique `has_feature(FEATURE_VIRTUAL)` antes de contar com qualquer um deles.

## Chamadas {#calls}

Um objeto é criado oculto, mostrado aos jogadores um de cada vez e destruído para todos de uma vez. As chamadas exigem a capacidade `virtual`, que é concedida mediante solicitação.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `virtual_create(kind, spec)` | Cria um objeto de um tipo `VIRTUAL_KIND_*` a partir de um compound NBT, ainda sem mostrá-lo a ninguém. Região ou instância global. | `unsupported` para um tipo que não foi feito, `bad_layout` se `spec` não decodifica, `bad_argument` se quebra as regras do tipo, `denied` além dos 4096 objetos do plugin. |
| `virtual_update(object, spec)` | Altera os campos que `spec` traz e reenvia o objeto aos jogadores que o veem. Região ou instância global. | `bad_layout`, `bad_argument`, `denied` além do limite de um jogador. |
| `virtual_show(object, player)` | Mostra o objeto a um jogador na região que faz a chamada. Mostrar de novo não faz nada. | `stale_handle` se o jogador saiu, `denied` além do limite dele. |
| `virtual_hide(object, player)` | Oculta o objeto de um jogador na região que faz a chamada. Ocultar de novo não faz nada. | `stale_handle` se o jogador saiu. |
| `virtual_destroy(object)` | Remove o objeto de todos os jogadores que o veem. Região ou instância global. | |

Toda chamada também falha com `bad_handle` para um handle que não é um dos objetos do plugin, e com `stale_handle` para um já destruído.

Uma chamada do plugin (um handler, uma tarefa ou um comando) pode fazer no máximo 16384 mudanças nos seus objetos, e juntas elas podem tocar no máximo 1048576 blocos falsos: os blocos de um spec contam uma vez, e de novo para cada jogador a quem são enviados quando um objeto é mostrado, escondido, mudado ou destruído. Uma mudança além de qualquer um dos dois limites falha com `denied`, exceto a primeira mudança de uma chamada, que é feita não importa quantos blocos toque, então um objeto mostrado a muitos jogadores sempre pode ser mudado ou destruído.

Ainda não estão no host: `inventory_open_virtual`. Ela retorna `unsupported`.

As mudanças de uma chamada valem quando ela retorna, e são enviadas aos jogadores no fim do tick. As chamadas seguintes na mesma invocação já as veem, então um objeto pode ser criado, mostrado e destruído num só comando. Se a invocação falhar, nenhuma das mudanças dela fica.

## Tipos {#kinds}

| Tipo | O que é | Feito |
| --- | --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | Blocos mostrados no lugar dos reais. | Sim |
| `VIRTUAL_KIND_FAKE_ENTITY` | Uma entidade, incluindo entidades de exibição. | Não |
| `VIRTUAL_KIND_HOLOGRAM` | Linhas de texto flutuando numa posição. | Não |
| `VIRTUAL_KIND_BOSS_BAR` | Uma barra de chefe. | Não |
| `VIRTUAL_KIND_SCOREBOARD` | Um objetivo de barra lateral, abaixo do nome ou de lista. | Não |
| `VIRTUAL_KIND_TAB_LIST` | O cabeçalho, o rodapé e as entradas da lista de jogadores. | Não |
| `VIRTUAL_KIND_DIALOG` | Uma tela de diálogo. | Não |
| `VIRTUAL_KIND_CAMERA` | Uma posição de câmera de onde o jogador vê. | Não |
| `VIRTUAL_KIND_WORLD_BORDER` | Uma borda do mundo que só aquele jogador vê. | Não |

## Blocos falsos {#fake-blocks}

Um objeto de blocos falsos é um conjunto de estados de bloco num mundo:

| Campo | Tipo | O que é |
| --- | --- | --- |
| `world` | String | O mundo, como `"overworld"` ou `"minecraft:the_nether"`. Obrigatório ao criar. |
| `blocks` | Lista de compounds | Cada um com um `pos`, um `IntArray` de x, y e z, e um `state`, um `Int` com o ID do estado de bloco. |

Uma atualização pode trazer qualquer um dos campos, e mantém o que não traz. Nenhum outro campo é permitido, uma posição pode aparecer uma vez só e um estado tem de ser um que o servidor tenha. Um objeto tem no máximo 4096 blocos, um spec no máximo 256 KiB, e cada jogador vê no máximo 65536 blocos falsos somando os objetos de todos os plugins.

```calx
import calcite.{AbiError, RegionCtx, VIRTUAL_KIND_FAKE_BLOCK, VirtualObject}
import calcite.kit.{Source, to_bytes}
import std.nbt.{Tag}

// Shows the player who ran the command a row of `state` blocks only they see.
fn row_for(ctx: RegionCtx, src: Source, x: i32, y: i32, z: i32, state: i32) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var blocks = List<Tag>()
    for i in 0..5 {
        var b = LinkedMap<String, Tag>()
        b.insert(String("pos"), Tag.IntArray([x + i, y, z]))
        b.insert(String("state"), Tag.Int(state))
        blocks.push(Tag.Compound(b))
    }
    var spec = LinkedMap<String, Tag>()
    spec.insert(String("world"), Tag.String(String("overworld")))
    spec.insert(String("blocks"), Tag.List(blocks))
    let o = try ctx.virtual_create(VIRTUAL_KIND_FAKE_BLOCK, to_bytes(Tag.Compound(spec)))
    try ctx.virtual_show(o, player)
    return o
}
```

Quando dois objetos mostrados a um jogador cobrem a mesma posição, vale o criado por último. Ocultá-lo ou destruí-lo mostra o outro de novo, ou o bloco real quando não sobra nenhum.

Só o cliente vê um bloco falso. O servidor continua usando o real para tudo o que decide:

- A luz vem do bloco real. O cliente ilumina o falso como qualquer bloco que recebe.
- O cliente colide com o bloco falso e o servidor não. Um jogador em pé num piso falso sobre o ar está flutuando para o servidor, que o expulsa por voar após 80 ticks, como faria com um jogador sobre um bloco que só o cliente dele tem. Quando o cliente diz que está no chão sem nada embaixo, o servidor reenvia os blocos sob o jogador, e eles mostram o piso falso.
- Um bloco falso esconde a entidade de bloco do bloco real: os dados dela não são enviados enquanto o bloco falso é mostrado, e são enviados de novo quando ele é ocultado. Um baú ou placa falsos não têm entidade de bloco, então aparecem vazios ou em branco.

## Recargas e reinícios {#reloads-and-restarts}

Uma recarga remove os objetos da versão antiga de todo jogador assim que a nova versão carrega, e daí em diante os handles antigos estão vencidos. Se a recarga falhar, a versão antiga mantém os objetos dela. Descarregar um plugin, ou desativá-lo após uma falha, remove os objetos dele.

Um reinício a quente leva cada objeto, o handle dele e quem o vê. Um jogador mantido em jogo continua vendo o que via, e um que passa de novo pela configuração recebe os chunks com os blocos falsos dentro. Se um plugin não carregar no novo processo, os objetos dele são removidos e os blocos reais são enviados de novo.

Um jogador que sai não vê nada ao voltar. Mostre os objetos a ele de novo.

Uma tela de contêiner sem bloco por trás é `inventory_open_virtual`, em [Inventários](inventories.md). `player_set_prefix`, em [Jogadores](players.md), também usa a capacidade `virtual`.

Referência (em inglês): [virtual](../../../../../docs/plugins/api/virtual.md).
