---
title: Entidades
description: Gere, mova, cause dano, cure e remova entidades, leia os dados delas e diga aos mobs aonde ir e o que atacar.
---

# Entidades

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Entidades acessíveis por identificador e instantâneos de entidades em lote.

## entity_snapshot

A posição, o movimento, a vida e as flags da entidade. Jogadores podem ser consultados em qualquer contexto. Em `mob_ai`, o mob que está agindo é lido como está agora e os outros como estavam no início de `sense`. Em `combat`, segue o provedor `combat`. Chamadas regionais normais leem entidades locais no instantâneo da chamada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 40 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_snapshot(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, nesta região. |

Resultado: [`layout:EntitySnapshot`](types.md#entitysnapshot). O instantâneo.

## entity_spawn

Gera uma entidade no retorno da chamada, como em `/summon`. Reserva o ID e o UUID na chamada na ordem de `/summon`; as partes do dragão do End usam os próximos. Uma montaria ou um cavaleiro que `/summon` inclui, como no jóquei de aranha, recebe os seus depois dos outros surgimentos da chamada. Eventos, tarefas e comandos regionais normais podem gerar entidades quando podem reservar IDs; caso contrário, retorna `wrong_phase`. Retorna `out_of_region` para outro mundo ou fora da região, `wrong_scope` em comando global e `denied` para tipos não invocáveis, inclusive os recusados por `/summon` no Pacífico. Se a chamada falhar, nada surge. Um manipulador de `player_death` pode gerar entidades fora do turno de uma entidade. Se a morte ocorrer durante o tick de uma entidade ou na entrega de um efeito entre regiões, o manipulador ainda é executado, mas `entity_spawn` retorna `wrong_phase`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 41 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_spawn(uint64_t ctx, uint64_t world, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `kind` | [`handle:registry_entry`](README.md#handles) | O tipo de entidade invocável, do jogo base ou personalizado. |
| `at` | [`layout:Vec3`](types.md#vec3) | A posição de surgimento, nesta região. |
| `nbt` | `bytes` | NBT adicional da entidade ou um valor vazio. |

Resultado: [`handle:entity`](README.md#handles). A nova entidade.

## entity_remove

Remove uma entidade sem matá-la e sem deixar itens. Chamadas regionais normais enfileiram esta operação. Não é possível remover jogadores (`denied`).

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 42 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_remove(uint64_t ctx, uint64_t entity);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, nesta região. |

Retorna 0 se a operação for bem-sucedida.

## entity_teleport

Solicita o teletransporte de uma entidade. Se sair da região, a transferência ocorre na barreira. Chamadas regionais normais enfileiram esta operação. Retorna `denied` em um manipulador de `player_teleport`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 43 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_teleport(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, nesta região. |
| `to` | [`layout:Location`](types.md#location) | O destino. |

Retorna 0 se a operação for bem-sucedida.

## entity_set_velocity

Define a velocidade de uma entidade. Disponível para o mob que está agindo em `act` de `mob_ai` e em `start`, `stop` e `tick` de um objetivo. Aplica junto com as outras ordens antes do movimento. Retorna `wrong_phase` em `sense`, `can_use` e `can_continue`, e `denied` em uma chamada `mob_ai` para qualquer entidade que não seja o mob dela. Chamadas regionais normais aceitam qualquer entidade da região e enfileiram esta operação.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 44 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_set_velocity(uint64_t ctx, uint64_t entity, const uint8_t* velocity_ptr, size_t velocity_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, nesta região. |
| `velocity` | [`layout:Vec3`](types.md#vec3) | Blocos por tick. Cada componente deve ser finito e estar entre -10 e 10. |

Retorna 0 se a operação for bem-sucedida.

## entity_damage

Causa dano a uma entidade seguindo as regras do jogo base e os provedores de combate. Em `act` de `mob_ai`, vale para o mob que está agindo e é aplicado no retorno, como em `/damage`. O dano não é atribuído a um jogador: se o atacante for um jogador ou um animal domesticado ou cavalo com dono, retorna `bad_argument`. Se um jogador feriu o mob nos últimos 100 ticks, a morte ainda conta para ele, como em `/damage` no jogo base. Retorna `wrong_phase` em `sense` e `goal`, e `denied` em uma chamada `mob_ai` para qualquer entidade que não seja o mob dela. Chamadas regionais normais aceitam qualquer entidade da região e enfileiram esta operação.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 45 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_damage(uint64_t ctx, uint64_t entity, float amount, uint64_t source, uint64_t attacker);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, nesta região. |
| `amount` | `f32` | O dano antes da armadura, finito e não negativo. |
| `source` | [`handle:registry_entry`](README.md#handles) | O tipo de dano. |
| `attacker` | [`handle:entity`](README.md#handles) | O mob atacante, nesta região, ou valor nulo. Não pode ser um jogador nem um animal domesticado ou cavalo com dono. Pode ser um identificador nulo. |

Retorna 0 se a operação for bem-sucedida.

## entity_heal

Cura uma entidade viva até sua vida máxima. Em `act` de `mob_ai`, vale para o mob que está agindo e é aplicado no retorno. Retorna `wrong_phase` em `sense` e `goal`, e `denied` em uma chamada `mob_ai` para qualquer entidade que não seja o mob dela. Chamadas regionais normais aceitam qualquer entidade da região e enfileiram esta operação.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 46 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_heal(uint64_t ctx, uint64_t entity, float amount);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, nesta região. |
| `amount` | `f32` | Pontos de vida, finitos e não negativos. |

Retorna 0 se a operação for bem-sucedida.

## entity_add_effect

Aplica um efeito de status a uma entidade viva. Disponível em `act` de `mob_ai` para o mob que está agindo, com efeito no retorno, como em `/effect give`. Retorna `wrong_phase` em `sense` e `goal`, e `denied` em uma chamada `mob_ai` para qualquer entidade que não seja o mob dela. Chamadas regionais normais aceitam qualquer entidade da região e enfileiram esta operação.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 47 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_add_effect(uint64_t ctx, uint64_t entity, uint64_t effect, int32_t duration, int32_t amplifier, uint32_t flags);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, nesta região. |
| `effect` | [`handle:registry_entry`](README.md#handles) | O efeito de status. |
| `duration` | `i32` | A duração em ticks, no mínimo 1, ou -1 para duração infinita. |
| `amplifier` | `i32` | O nível menos um, de 0 a 255. |
| `flags` | `u32` | Bits aceitos: 1 ambiente, 2 exibe partículas, 4 exibe ícone. Nenhum outro bit é aceito. |

Retorna 0 se a operação for bem-sucedida.

## entity_nbt_read

O NBT completo da entidade, como exibido por `/data get entity`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 48 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_nbt_read(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, nesta região. |

Resultado: `bytes`. O composto NBT.

## entity_nbt_merge

Mescla NBT em uma entidade, como `/data merge entity`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 49 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_nbt_merge(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, nesta região. |
| `nbt` | `bytes` | O composto NBT a mesclar. |

Retorna 0 se a operação for bem-sucedida.

## entities_in_box

Retorna em uma chamada um instantâneo de cada entidade dentro da caixa. Em `mob_ai`, primeiro vêm os jogadores e depois os mobs em ordem de atualização, como estavam no início de `sense`, antes de qualquer entidade se mover no tick. Em chamadas `combat`, segue o provedor `combat`. Chamadas regionais normais listam jogadores por ordem de entrada e as demais entidades por ID.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 50 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entities_in_box(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | A caixa, nesta região. |

Resultado: [`layouts:EntitySnapshot`](types.md#entitysnapshot). Um instantâneo por entidade, em ordem fixa.

## mob_navigate

Ordena a um mob que caminhe a um ponto como em `moveTo`. A navegação encontra o caminho e o move. Em `act` de `mob_ai`, e em `start`, `stop` e `tick` de um objetivo, só aceita o mob que está agindo, e retorna `denied` para outro. Em `sense`, `can_use` e `can_continue` retorna `wrong_phase`. Servidores a partir da 1.45 também a aceitam em outras chamadas de região, para qualquer mob da região, que a cumpre uma vez, na próxima vez que pensa. Ali, o que não é um mob, um dragão do End ou um manequim retorna `unsupported`, assim como um mob que não segue caminhos: um slime, cubo de magma, cubo de enxofre, ghast, ghast feliz, phantom, vex, morcego, lula, lula brilhante ou shulker. Servidores anteriores retornam `denied`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 147 | 1.0 | region, live | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_mob_navigate(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len, double speed);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | O mob, nesta região. |
| `to` | [`layout:Vec3`](types.md#vec3) | O destino: coordenadas finitas, até 30 milhões de blocos na horizontal e Y entre -4.096 e 4.096. |
| `speed` | `f64` | O multiplicador de velocidade, finito e entre 0 e 10 inclusive. 1 é a velocidade normal ao caminhar. |

Retorna 0 se a operação for bem-sucedida.

## mob_stop

Ordena a um mob que abandone seu caminho. Em `act` de `mob_ai`, e em `start`, `stop` e `tick` de um objetivo, só aceita o mob que está agindo, e retorna `denied` para outro. Em `sense`, `can_use` e `can_continue` retorna `wrong_phase`. Servidores a partir da 1.45 também a aceitam em outras chamadas de região, para qualquer mob da região, que a cumpre uma vez, na próxima vez que pensa. Ali, o que não é um mob, um dragão do End ou um manequim retorna `unsupported`. Servidores anteriores retornam `denied`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 148 | 1.0 | region, live | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_mob_stop(uint64_t ctx, uint64_t entity);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | O mob, nesta região. |

Retorna 0 se a operação for bem-sucedida.

## mob_look_at

Ordena a um mob que vire a cabeça para um ponto à velocidade normal. Em `act` de `mob_ai`, e em `start`, `stop` e `tick` de um objetivo, só aceita o mob que está agindo, e retorna `denied` para outro. Em `sense`, `can_use` e `can_continue` retorna `wrong_phase`. Servidores a partir da 1.45 também a aceitam em outras chamadas de região, para qualquer mob da região, que a cumpre uma vez, na próxima vez que pensa. Ali, o que não é um mob, um dragão do End ou um manequim retorna `unsupported`. Servidores anteriores retornam `denied`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 149 | 1.0 | region, live | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_mob_look_at(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | O mob, nesta região. |
| `at` | [`layout:Vec3`](types.md#vec3) | O ponto: coordenadas finitas, até 30 milhões de blocos na horizontal e 20 milhões para cima ou para baixo. |

Retorna 0 se a operação for bem-sucedida.

## mob_set_target

Ordena a um mob que escolha ou largue um alvo como em um objetivo de seleção. Se não puder atacá-lo, fica sem alvo: uma entidade morta, um jogador no Criativo ou Espectador, um ghast, um alvo que um golem de ferro não atacaria ou o dono de um mob domesticado. Mobs com dono só escolhem o que um lobo domesticado escolheria para o dono: não o próprio dono, creeper, ghast, lobo domesticado do mesmo dono, outro animal ou cavalo domesticado, nem jogador que seu dono não possa ferir. Se o dono estiver offline, não escolhem jogadores. Um alvo proibido retorna `ok` e deixa o mob sem alvo. Se ordenar a um creeper que escolha uma cabra, ele mantém o alvo anterior, como no jogo base. Em `act` de `mob_ai`, e em `start`, `stop` e `tick` de um objetivo, só aceita o mob que está agindo, e retorna `denied` para outro. Em `sense`, `can_use` e `can_continue` retorna `wrong_phase`. Servidores a partir da 1.45 também a aceitam em outras chamadas de região, para qualquer mob da região, que a cumpre uma vez, na próxima vez que pensa. Ali, o que não é um mob, um dragão do End ou um manequim retorna `unsupported`. Servidores anteriores retornam `denied`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 150 | 1.0 | region, live | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_mob_set_target(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | O mob, nesta região. |
| `target` | [`handle:entity`](README.md#handles) | Um mob ou jogador desta região que não seja o próprio mob, ou valor nulo para ficar sem alvo. Pode ser um identificador nulo. |

Retorna 0 se a operação for bem-sucedida.

## mob_attack

Ordena a um mob que acerte uma entidade como em um objetivo corpo a corpo. Quando pensa, se ela estiver ao alcance e à vista, golpeia e aplica o dano de seu ataque. Se `mob_set_target` não a aceitaria, como uma entidade morta ou um jogador no Criativo, ou se ela estiver fora de alcance ou de vista, não acerta e retorna `ok`. O plugin precisa controlar o intervalo entre golpes. Um mob com dono só acerta o que `mob_set_target` aceitaria. O dano de um lobo domesticado cujo tipo um plugin reivindica não conta para o dono. Um mob com dano de ataque mas sem golpe corpo a corpo no jogo base, como guardião, evocador, ilusionista, bruxa, Wither, papagaio ou coelho, aplica esse dano. Um slime ou cubo de magma acerta pelo tamanho; o creeper tenta mas não causa dano. Retorna `unsupported` para tipos sem dano de ataque, como vacas e cavalos, e para slimes minúsculos, que não ferem. Em `act` de `mob_ai`, e em `start`, `stop` e `tick` de um objetivo, só aceita o mob que está agindo, e retorna `denied` para outro. Em `sense`, `can_use` e `can_continue` retorna `wrong_phase`. Servidores a partir da 1.45 também a aceitam em outras chamadas de região, para qualquer mob da região, que a cumpre uma vez, na próxima vez que pensa. Ali, o que não é um mob, um dragão do End ou um manequim retorna `unsupported`. Servidores anteriores retornam `denied`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 151 | 1.0 | region, live | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_mob_attack(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | O mob, nesta região. |
| `target` | [`handle:entity`](README.md#handles) | Um mob ou jogador nesta região, exceto o próprio mob. |

Retorna 0 se a operação for bem-sucedida.

## entity_remove_effect

Retira um efeito de status de uma entidade viva. Em `act` de `mob_ai`, vale para o mob que está agindo e é aplicado no retorno. Retorna `wrong_phase` em `sense` e `goal`, e `denied` em uma chamada `mob_ai` para qualquer entidade que não seja o mob dela. Chamadas regionais normais aceitam qualquer entidade da região e enfileiram esta operação.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 152 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_remove_effect(uint64_t ctx, uint64_t entity, uint64_t effect);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, nesta região. |
| `effect` | [`handle:registry_entry`](README.md#handles) | O efeito de status. |

Retorna 0 se a operação for bem-sucedida.

## entity_world

O mundo em que uma entidade está. Também funciona com a entidade de um jogador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 280 | 1.20 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_world(uint64_t ctx, uint64_t entity, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, nesta região. |

Resultado: [`handle:world`](README.md#handles). O mundo.

## entity_by_uuid

Busca pelo UUID uma entidade carregada de qualquer mundo. O UUID de um jogador online dá a entidade dele. Retorna `not_found` quando nenhuma está carregada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 281 | 1.20 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | O UUID. |

Resultado: [`handle:entity`](README.md#handles). A entidade.

## entity_filter

Cria um filtro de entidades durante o carregamento do plugin, ou encontra o que ele criou então com o mesmo `spec`. Uma entidade passa quando atende a todas as chaves dadas. `types` é uma lista de IDs de tipos de entidade, dos quais basta um. `type_tag` é uma tag de tipos de entidade, sem o `#`. `category` é uma categoria de criaturas, como `monster`, `creature` ou `misc`. Sem chaves, todas passam. IDs sem namespace são os do vanilla. Um tipo ou uma tag que o servidor não tem não corresponde a nada e é registrado no log uma vez. As tags são lidas de novo depois de `/reload`. Retorna `bad_argument` para uma chave ou categoria desconhecida, `budget_exceeded` acima de 64 filtros em um plugin e, depois do carregamento, `not_found` para um filtro que o plugin nunca criou. O filtro de outro plugin dá `stale_handle`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 438 | 1.43 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_filter(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `spec` | `bytes` | Um composto NBT com o que procurar: `types`, `type_tag` e `category`, todos opcionais. |

Resultado: [`handle:filter`](README.md#handles). O filtro. O mesmo `spec` sempre dá o mesmo.

## entity_matches

Se uma entidade, jogador ou não, passa em um filtro.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 440 | 1.43 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_matches(uint64_t ctx, uint64_t entity, uint64_t filter, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, nesta região. |
| `filter` | [`handle:filter`](README.md#handles) | O filtro, um dos deste plugin. |

Resultado: `bool`. Se ela passa.

## entity_swing

Agenda o movimento do braço se a chamada tiver sucesso. A entidade deve ser um ser vivo. Mantém a força do ataque. Nada acontece durante a primeira metade de um movimento anterior, nem se o item na mão do jogador não permitir.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 461 | 1.74 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_swing(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t kind, int32_t duration, uint32_t to_self);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Um jogador, uma criatura ou um suporte de armaduras. |
| `hand` | `u32` | 0 para a mão principal e 1 para a secundária. |
| `kind` | `u32` | 0 sem animação, 1 para um golpe e 2 para uma estocada. |
| `duration` | `i32` | Duração básica em ticks, no mínimo zero. Um movimento não pode ser encerrado antes. |
| `to_self` | `bool` | Enviar a animação também ao jogador que move o braço. |

Retorna 0 se a operação for bem-sucedida.

## entity_hurt_animation

Se a chamada for bem-sucedida, coloca na fila uma animação de impacto sem causar dano nem empurrar a entidade. Só a veem os jogadores que acompanham a entidade e, se for escolhido, o próprio jogador atingido.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 466 | 1.79 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_hurt_animation(uint64_t ctx, uint64_t entity, float yaw, uint64_t viewer, uint32_t to_self);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | O jogador, mob ou suporte de armadura que vai parecer ter sido atingido. |
| `yaw` | `f32` | Direção do impacto em graus, no sentido horário a partir da frente. O valor precisa ser finito. Só a câmera do jogador atingido usa esse valor. |
| `viewer` | [`handle:player`](README.md#handles) | Um destinatário, que pode ser o próprio jogador atingido. Quando omitido, todos os jogadores que acompanham a entidade veem o impacto, exceto o atingido. Pode ser um identificador nulo. |
| `to_self` | `bool` | Mostrar também ao jogador atingido, além do destinatário ou dos jogadores que acompanham a entidade. É ignorado para outras entidades. |

Retorna 0 se a operação for bem-sucedida.

## projectile_hit_entity

Enfileira o impacto de um projétil em uma entidade. Mesmo após aceitar o pedido, `projectile_hit` pode cancelar o impacto.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 475 | 1.86 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_projectile_hit_entity(uint64_t ctx, uint64_t projectile, uint64_t target, uint32_t use_point, const uint8_t* at_ptr, size_t at_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | Uma flecha, um item arremessado, um anzol, uma bola de fogo ou outro projétil em voo. |
| `target` | [`handle:entity`](README.md#handles) | Outra entidade no mesmo mundo. |
| `use_point` | `bool` | Usa `at` para o evento de jogo de pouso. Caso contrário, usa a posição do projétil ao processar o impacto. |
| `at` | [`layout:Vec3`](types.md#vec3) | Um ponto finito dentro do mundo. Ignorado quando `use_point` é falso. |

Retorna 0 se a operação for bem-sucedida.

## entity_nbt_remove

Remove um campo NBT do nível superior ao aplicar a alteração. Se o campo não existir, nada muda. Retorna `denied` para um jogador e para `id`, `UUID` e `Pos`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 483 | 1.98 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_nbt_remove(uint64_t ctx, uint64_t entity, const uint8_t* name_ptr, size_t name_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade desta região. |
| `name` | `str` | Nome literal do campo, de 1 a 65535 bytes. |

Retorna 0 se a operação for bem-sucedida.

## entity_damage_with

Enfileira um golpe com uma origem e dados do plugin. O servidor determina as regras do dano. O golpe vale mesmo que `direct` ou `attacker` já não exista, como uma bola de neve depois do próprio impacto.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 504 | 1.128 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_damage_with(uint64_t ctx, uint64_t entity, float amount, const uint8_t* source_ptr, size_t source_len, const uint8_t* context_ptr, size_t context_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade que recebe o dano. |
| `amount` | `f32` | Dano finito e não negativo antes da armadura. |
| `source` | [`layout:DamageSource`](types.md#damagesource) | Só aceita o sinalizador 512 para a posição. O atacante requer uma entidade direta. Nenhum dos dois pode ser um jogador ou animal com dono. |
| `context` | `bytes` | Um composto NBT de rede de até 4096 bytes. O decodificador tem uma cota de 16384 bytes. Bytes vazios contam como um composto vazio. |

Retorna 0 se a operação for bem-sucedida.

## entity_weapon

Lê a pilha de itens do ataque atual. Outros tipos de entidade retornam `bad_argument`. Uma visão restrita pode retornar `unsupported` ou `wrong_phase`. Respostas acima de 1 MiB retornam `budget_exceeded`. A chamada retorna `conflict` se outra thread estiver responsável pela entidade.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 529 | 1.148 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_weapon(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Uma entidade desta região ou, com `whole_world`, qualquer entidade carregada. |

Resultado: `bytes`. Um composto NBT sem nome com a string `source` (`main_hand`, `off_hand`, `spin`, `arrow`, `spectral_arrow`, `trident`, `snowball` ou `ice_ball`) e a pilha opcional `item`. `AttackWeapon.read` valida a pilha.

## entities_in_box_filtered

Lê as mesmas posições na mesma ordem de `entities_in_box`, mantendo apenas as entidades que passam por um filtro registrado. O filtro é aplicado aos próprios instantâneos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 539 | 1.154 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entities_in_box_filtered(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint64_t filter, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Os limites dos blocos, inclusive. |
| `filter` | [`handle:filter`](README.md#handles) | Um filtro registrado por este plugin. |

Resultado: [`layouts:EntitySnapshot`](types.md#entitysnapshot). Instantâneos correspondentes, na ordem da consulta.

## entity_active_item

Lê o item em uso na última atualização. O callback precisa ter acesso à entidade local. Mudanças de slot pendentes não afetam a leitura.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 559 | 1.161 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_active_item(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Um jogador, uma criatura viva ou um suporte de armaduras. |

Resultado: `bytes`. Um composto NBT sem nome de até 1 MiB. Fica vazio se nenhum item estiver em uso ou se não houver uma pilha utilizável. Caso contrário, contém `hand` (Int, 0 para a mão principal ou 1 para a secundária), `item` (Compound), `duration` e `remaining` (Int) e, às vezes, `block_delay` (Int, só para jogadores). Os tempos são ticks com sinal. `remaining` pode ser negativo.

## entity_display_update

Altera as configurações de uma entidade de exibição existente sem recarregar o conteúdo. A interpolação só reinicia quando o atraso inicial é informado explicitamente. Sem ele, mudar a transformação, a orientação, o brilho, os ajustes de sombra ou a duração da interpolação faz uma animação em andamento dar um salto.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 571 | 1.166 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_display_update(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, nesta região. |
| `nbt` | `bytes` | As configurações em um composto NBT. |

Retorna 0 se a operação for bem-sucedida.

## entity_display_delay

Lê o atraso inicial registrado pela entidade de exibição.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 572 | 1.166 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_display_delay(uint64_t ctx, uint64_t entity, int32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, nesta região. |

Resultado: `i32`. O atraso em ticks, com sinal.

## entity_recovery

Lê os projéteis cravados e a proteção contra golpes consecutivos. Em uma visão restrita, a leitura de uma entidade indisponível pode retornar `unsupported`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 622 | 1.177 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_recovery(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Um jogador, uma criatura ou um suporte de armaduras no escopo da chamada. |

Resultado: [`layout:LivingRecovery`](types.md#livingrecovery). As quantidades, os temporizadores e o limite de dano atuais.

## entity_fishing_hook

Lê um anzol de pesca. Não sorteia números nem consulta nenhum bloco.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 626 | 1.177 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_entity_fishing_hook(uint64_t ctx, uint64_t hook, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Um anzol de pesca nesta região. Outra entidade retorna `bad_argument`. |

Resultado: [`layout:FishingHook`](types.md#fishinghook). O anzol como está agora. Um handler de `fishing_hook_state` ainda encontra o estado que o anzol está deixando.

## mob_route

Lê a rota em que um mob está. Retorna `not_found` para um mob sem rota, `unsupported` para o que não segue caminhos, como em `mob_navigate`, e `conflict` para um mob no meio do turno dele.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 636 | 1.177 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_mob_route(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | O mob, nesta região. |

Resultado: `bytes`. A rota, em little-endian: o índice do próximo nó (`u32`), 1 se ela alcança o destino (`u32`), x, y e z do destino e o alcance (`i32` cada), os blocos que faltam do último nó até o destino ao longo dos eixos (`f32`), o número de nós (`u32`) e depois x, y e z (`i32` cada) de cada nó.

## mob_find_route

Encontra a rota que um mob tomaria de onde está, com o próprio tamanho, os custos de caminho e os limites dele. Lê só chunks carregados e não mexe no mob nem nos números aleatórios dele. Se não dá para alcançar o destino, a rota termina o mais perto que a busca chegou. Retorna `not_found` se o mob não pode buscar uma rota agora, como no ar, se não há nenhuma ou se o destino está fora da borda do mundo ou em um chunk não carregado. Retorna `unsupported` para o que não segue caminhos ou para um tipo cujo `pathfinding` um plugin reivindicou, e pode retornar `conflict` no meio do turno de um mob.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 637 | 1.177 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_mob_find_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | O mob, nesta região. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | O bloco de destino, até 30 milhões de blocos na horizontal e 4.096 para cima ou para baixo. Um mob que anda mira no chão daquele lugar. |
| `reach` | `i32` | A quantos blocos do destino, ao longo dos eixos, conta como chegada, de 0 a 256. |

Resultado: `bytes`. A rota, como `mob_route` a dá, com o primeiro nó como próximo.

## mob_follow_route

Ordena a um mob que siga uma rota encontrada para ele, com as mesmas regras de `mob_navigate`. Ele busca a rota de novo ao partir e só a segue se ela ainda terminar em `end`. Senão, continua como estava. A ordem toma o lugar de um `mob_navigate` ou `mob_stop` anterior.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 638 | 1.177 | region, live | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_mob_follow_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, const uint8_t* end_ptr, size_t end_len, double speed);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | O mob, nesta região. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | O destino da rota. |
| `reach` | `i32` | O alcance da rota, de 0 a 256. |
| `end` | [`layout:BlockPos`](types.md#blockpos) | O último nó da rota. |
| `speed` | `f64` | O multiplicador de velocidade, finito e entre 0 e 10 inclusive. |

Retorna 0 se a operação for bem-sucedida.

## mob_navigation

Lê como um mob encontra e segue as rotas dele. Retorna `not_found` para um mob em um chunk que não é processado, `unsupported` para o que não segue caminhos, e pode retornar `conflict` no meio do turno de um mob.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 639 | 1.177 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_mob_navigation(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | O mob, nesta região. |

Resultado: [`layout:MobNavigation`](types.md#mobnavigation). Os ajustes e limites dele.

## mob_set_navigation

Define o que as rotas de um mob podem fazer enquanto ele continuar carregado. Vale quando a chamada retorna, a partir da próxima rota que o mob buscar. Uma proteção deixa o mob como está. Nas chamadas de um objetivo, retorna `wrong_phase`. O jogo define alguns destes ajustes por conta própria, como as portas de um vindicador em uma invasão, e isso substitui os seus.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 640 | 1.177 | region, live | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_mob_set_navigation(uint64_t ctx, uint64_t entity, uint32_t chosen);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | O mob, nesta região, um que siga caminhos. |
| `chosen` | `u32` | Bits 1 definir se flutua, 2 pode flutuar, 4 definir se abre portas, 8 pode abrir portas, 16 definir se passa por portas abertas, 32 pode passar. |

Retorna 0 se a operação for bem-sucedida.

## mob_start_route

Manda um mob pela rota até um bloco e diz se ele vai. Busca como `mob_find_route`, e o mob toma a rota quando a chamada retorna, antes que os objetivos dele rodem de novo. False se não há rota, se o destino está fora da borda do mundo ou em um chunk não carregado ou se o mob não pode buscar uma agora ou não age por conta própria. Mudanças que a mesma chamada faz no mundo ainda podem detê-lo. Nas chamadas de um provedor, retorna `wrong_phase`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 641 | 1.177 | region, live | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_mob_start_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, double speed, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | O mob, nesta região. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | O bloco de destino, como em `mob_find_route`. |
| `reach` | `i32` | A quantos blocos do destino, ao longo dos eixos, conta como chegada, de 0 a 256. |
| `speed` | `f64` | O multiplicador de velocidade, finito e entre 0 e 10 inclusive. |

Resultado: `bool`. Se o mob vai.

## mob_look

Ordena a um mob que vire a cabeça para um ponto na velocidade que você escolher, com as mesmas regras de `mob_look_at`. Conta como o mesmo tipo de ordem.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 642 | 1.177 | region, live | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_mob_look(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len, float turn, float tilt);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | O mob, nesta região. |
| `at` | [`layout:Vec3`](types.md#vec3) | O ponto. |
| `turn` | `f32` | Quantos graus a cabeça dele vira por tick, de 0 a 180. |
| `tilt` | `f32` | Quantos graus ele olha para cima ou para baixo no máximo, de 0 a 180. |

Retorna 0 se a operação for bem-sucedida.

## mob_behavior

Lê como um mob se comporta por conta própria. Retorna `unsupported` para o que não é um mob, um dragão do End ou um manequim, e pode retornar `conflict` no meio do turno de um mob.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 643 | 1.177 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_mob_behavior(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | O mob, nesta região. |

Resultado: [`layout:MobBehavior`](types.md#mobbehavior). Como ele se comporta agora.

## mob_set_behavior

Define como um mob se comporta por conta própria. Um que não age ainda se move quando é empurrado, atingido ou cai, e flutua se os objetivos dele flutuariam, mas não cumpre ordens. Vale quando a chamada retorna e é salvo com o mob. Uma proteção deixa o mob como está. Nas chamadas de um objetivo, retorna `wrong_phase`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 644 | 1.177 | region, live | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_mob_set_behavior(uint64_t ctx, uint64_t entity, uint32_t chosen);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | O mob, nesta região. |
| `chosen` | `u32` | Bits 1 definir se age por conta própria, 2 age, 4 definir o que faz no pacífico, 8 some, 16 fica, nenhum dos dois para o que o tipo dele faz. |

Retorna 0 se a operação for bem-sucedida.
