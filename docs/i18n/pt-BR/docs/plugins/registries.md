---
title: Registros do jogo
description: Como adicionar blocos, itens, tipos de entidade e outras entradas de registro enquanto um plugin carrega, e como os clientes as veem.
---

# Registros do jogo

Um plugin adiciona entradas aos registros do jogo enquanto carrega, antes de o mundo carregar: blocos com seus estados, itens, tipos de entidade e o resto. Os registros só aceitam acréscimos. O ID numérico de uma entrada personalizada vem depois de todas as entradas do vanilla no seu registro, então nenhum ID do vanilla muda, e os salvamentos nomeiam as entradas pelo ID com namespace, então um mundo mantém seus blocos e itens personalizados quando uma atualização do plugin os numera de outro jeito. Depois que os plugins carregam, os registros ficam congelados.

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

@item("lamps:lamp")
pub struct LampItem {
    pub block: String = "lamps:lamp"
}
```

| Atributo | Registra |
| --- | --- |
| `@block(id, template:)` | Um bloco que se comporta como `template` (padrão `minecraft:stone`). Cada campo é uma das suas propriedades: um `bool` tem os valores `false` e `true`, um inteiro os de `@range(min, max)`, que cabem no seu tipo, e uma `String` os de `@values("a", "b")`, escritos com letras minúsculas, dígitos e `_`. O valor padrão de cada campo é um literal, e esses valores formam o seu estado padrão. Um bloco tem no máximo 65.536 estados. |
| `@item(id)` | Um item cujas chaves de definição são os seus campos com os valores padrão: `max_stack` (`i32`), `components` (uma `String` com o SNBT de um compound, como `#"{'minecraft:rarity': 'rare'}"#`) e `block` (`String`). Um campo com outro nome ou outro tipo, ou um valor que o servidor recusa, como um `max_stack` fora de 1 a 99 ou um `block` que não é um ID, faz o build falhar. |
| `@entity(id)` | Um tipo de entidade, do mesmo jeito, com `width`, `height` e `eye_height` (`f32`), `category` (`String`), `tracking_range` e `update_interval` (`i32`), `fire_immune` e `summonable` (`bool`), `data` (uma `String` com o SNBT de uma lista de compounds de slots) e `callbacks` (`List<String>`). O servidor verifica o `codec` de um slot de `data`, e se o seu `default` cabe nele, ao carregar o plugin. |

As chaves que um campo não consegue dar, como a `hardness` de um bloco ou a luz dele em alguns estados, são registradas com `registry_register` e `block_states_register` numa parte própria. A mesma lâmpada, brilhando no nível 12 quando acesa:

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
        let lamp = try ctx.registry_register(REGISTRY_BLOCK, String("lamp"), try nbt(#"{template: "minecraft:redstone_lamp", hardness: 0.3f, item: "lamps:lamp"}"#))
        _ = try ctx.block_states_register(lamp, try nbt(#"{properties: {lit: ["false", "true"]}, states: [{when: {lit: "true"}, light: 12}]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("lamp"), try nbt(#"{block: "lamps:lamp"}"#))
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

Registrar exige a capacidade `registries`, que só o operador concede:

```toml
# plugins/capabilities.toml
[plugins.lamps]
grant = ["registries"]
```

## Chamadas {#calls}

As duas chamadas só funcionam na instância global enquanto o plugin carrega.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `registry_register(registry, name, definition)` | Adiciona uma entrada a um registro `REGISTRY_*` e retorna seu handle. `name` fica no namespace do plugin, o ID dele: `lamp` e `lamps:lamp` são a mesma coisa. `definition` é um compound NBT com as chaves abaixo. | `missing_capability` sem `registries`. `wrong_phase` depois do carregamento. `bad_argument` para um registro que não existe, um nome que não é um ID ou está em outro namespace, ou uma definição que não é um compound NBT ou não pode ser lida. `conflict` para um nome já usado. `budget_exceeded` para uma definição grande demais para a chamada. |
| `block_states_register(block, properties)` | Dá a um bloco personalizado seus estados e retorna o ID do primeiro estado. Os demais seguem em ordem de base mista, com as propriedades em ordem de nome e a última variando mais rápido. | `missing_capability`, `wrong_phase` depois do carregamento, para um bloco cujos estados já foram dados, ou quando o próximo bloco já foi registrado. `bad_handle` para um handle que não é de um bloco personalizado. `denied` para o bloco de outro plugin. `bad_argument` para propriedades que não podem ser lidas. `budget_exceeded`. |

`properties` é um compound com `properties`, a lista de valores de cada propriedade; `default`, os valores do estado padrão; e `states`, uma lista de compounds, cada um com `when`, os valores de propriedade que ele cobre, e as chaves de bloco de luz, forma e sinais que esses estados têm de próprio. Um bloco pode ter até 65.536 estados. Os estados de um bloco também podem ir na definição dele, com as mesmas chaves. Dê os estados antes de registrar o próximo bloco: um bloco sem nenhum tem um único estado.

`id_resolve` encontra as entradas personalizadas pelo nome, como encontra as do vanilla.

## O que pode ser registrado {#what-can-be-registered}

| Registro | Chaves da definição |
| --- | --- |
| `REGISTRY_BLOCK` | `template`, o bloco do vanilla cujo comportamento ele tem (padrão `minecraft:stone`); `hardness`, `resistance`, `sound`; `light` e `opacity`, de 0 a 15; `collision` e `outline`, listas de caixas `[x0, y0, z0, x1, y1, z1]` em dezesseis avos de bloco; `weak`, `strong` e `conductor`, seu sinal de redstone; `replaceable`, `random_ticks`; `block_entity`; `item`; e seus estados. |
| `REGISTRY_ITEM` | `max_stack`, de 1 a 99 (padrão 64); `components`, os componentes de dados que toda pilha tem, a menos que ela diga outra coisa; `block`, o bloco que ele coloca. |
| `REGISTRY_DATA_COMPONENT_TYPE` | `codec`, `persistent`, `synced`. |
| `REGISTRY_BLOCK_ENTITY_TYPE` | `blocks`, os blocos em que ela pode estar; `ticks`; `sync`, se as alterações são enviadas aos jogadores do chunk. |
| `REGISTRY_ENTITY_TYPE` | `width` e `height`, cada um finito e de 0 ou mais (0 por 0 como o `marker` do vanilla), e `eye_height`; `category`; `tracking_range` em chunks e `update_interval` em ticks; `fire_immune`, `summonable`; `data`, seus próprios slots de dados sincronizados. |
| `REGISTRY_FLUID` | `block`, `bucket`, `tick_rate`, `spread` (de 1 a 8), `source_conversion`. |
| `REGISTRY_MENU` | `slots`, `screen`. |
| `REGISTRY_PARTICLE_TYPE` | `always_show`, `codec`. |
| `REGISTRY_SOUND_EVENT` | `range`, a distância fixa em que é ouvido. |
| `REGISTRY_RECIPE_SERIALIZER` | `codec`. |
| `REGISTRY_COMMAND_ARGUMENT_TYPE` | `codec`; `fallback`, um tipo de argumento do vanilla (padrão `brigadier:string`). |
| `REGISTRY_MOB_EFFECT` | `category`, `beneficial`, `harmful` ou `neutral`; `color`, `0xRRGGBB`; `instant`. |

As chaves que uma entrada não tem ficam com o padrão, e as chaves que o host não conhece são mantidas. Blocos e tipos de entidade também aceitam `callbacks`, mas o host ainda não chama plugins para eles. Todos os outros registros, como biomas, encantamentos e tipos de dano, mantêm a definição como foi dada, que é o conteúdo de data pack da entrada; o host não a verifica.

## Clientes {#clients}

Biomas, tipos de dimensão, encantamentos e tipos de dano são registros sincronizados: o servidor os envia a cada cliente durante a configuração, e as entradas personalizadas são acrescentadas ao que ele envia.

Os outros registros não são enviados. Um cliente conhece as entradas deles pelos próprios mods, e o servidor envia um bloco, item ou entidade personalizado pelo ID numérico, então um cliente sem um mod que adicione as mesmas entradas não consegue mostrá-lo. O host não mostra a um cliente vanilla um bloco, item ou entidade do vanilla no lugar de um personalizado. As árvores de comandos são a exceção: elas nomeiam o `fallback` de um tipo de argumento personalizado no lugar dele. Um cliente com mods que numeram as entradas de outro jeito recebe os próprios IDs por meio de um remapeamento na conexão dele, que [Pacotes brutos e clientes com mods](raw-packets.md) explica.

Referência (em inglês): [registry](../../../../../docs/plugins/api/registry.md).
