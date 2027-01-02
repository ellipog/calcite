---
title: Provedores
description: Todos os sistemas do jogo que um plugin pode substituir, como geração de mundo, combate e saque, com as chamadas que cada um recebe.
---

# Provedores

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Um plugin reivindica um provedor com `provider_claim`, para um alvo ou para todos, para encapsulá-lo ou substituí-lo. O host chama `calcite_v1_on_call` com `CallKind.provider` e o identificador da reivindicação. A entrada começa com o ID da operação como `u32` little-endian, e o plugin define a saída com `invocation_output`. Uma camada de encapsulamento chama `provider_call_next`; uma substituição pode chamar `provider_call_vanilla`. Se dois plugins substituírem um alvo de um provedor exclusivo, vence a maior prioridade, a menos que `plugins/overrides.toml` indique outra escolha. O conflito é registrado e comunicado aos operadores pelo chat.

## worldgen

Gera chunks de uma dimensão nas threads de chunks, por inteiro ou por etapa. Substituir uma etapa mantém as demais a cargo do jogo vanilla.

| ID | Desde | Escopo | Recurso | Exclusivo |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | worldgen | `worldgen` | sim |

| Operação | ID | Descrição | Entrada | Saída |
| --- | --- | --- | --- | --- |
| `stage` | 0 | Executa uma etapa `WorldgenStage` para um chunk. | ID da operação. Leia o chunk com `worldgen_stage` e suas seções com `worldgen_section_read`. | Para `structure_starts`, retorne com `invocation_output` uma lista NBT de compostos de início no formato de salvamento. Um início inválido invalida o resultado inteiro. Para `complete`, retorne 16 IDs de bioma (u32 little-endian, X varia antes de Z) para as seções de ar omitidas. As seções gravadas usam 64 IDs próprios (X, depois Z e depois Y), um por cubo de 4 × 4 × 4 blocos. As outras etapas não retornam nada: use as funções de geração de mundos para escrever seções, mapas de altura, entidades e entidades de bloco. |
| `spawn_position` | 1 | Escolhe o ponto de nascimento do mundo. | ID da operação, seguido do identificador do mundo como `u64` little-endian. | Um `BlockPos`. |
| `locate_structure` | 2 | Busca a estrutura mais próxima para `/locate`. | O ID da operação, depois um objeto NBT: `structure`, o ID ou a tag com `#` que foi pedida, `structures`, uma lista dos IDs que ela representa, e `from` como um array de inteiros com X, Y e Z. | Um `BlockPos`, ou nada se não houver nenhuma no alcance. |
| `init` | 3 | Ative com `provider_claim_ops`. Executa no primeiro uso da reivindicação por uma cópia do worker. A entrada da etapa inclui os bytes do cache após o ID da operação. | ID da operação, semente bruta (`i64`), Y mínimo e altura (`i32`), todos em little-endian, seguidos do ID do mundo em UTF-8. | Até 64 KiB de cache imutável por `invocation_output`. |
| `shutdown` | 4 | Ative junto com `init`. Executa ao descartar uma cópia inicializada com sucesso, salvo se o provedor estiver desativado. | ID da operação seguido dos bytes do cache. | Nada. |
| `locate_biome` | 5 | Encontra o mais próximo dos biomas para `/locate biome`. | O ID da operação, depois um objeto NBT: `biomes` como uma lista de IDs e `from` como um array de inteiros com X, Y e Z. | Uma `BlockPos`, ou nada se não houver nenhum ao alcance. |
| `base_height` | 6 | Dá a altura do terreno do gerador em qualquer coluna, à qual o jogo base ajusta as estruturas. É executada nas threads de trabalho de chunks e só pode depender da semente, das configurações e da posição. | O ID da operação, depois o identificador do mundo como `u64`, o X e o Z do bloco como `i32` e o `Heightmap` como `u32`, tudo em little-endian, e por fim os bytes do cache para uma reivindicação com `init`. | O Y acima do bloco mais alto que conta, como `i32` em little-endian. |

## chunk_storage

ABI antiga para chunks inteiros. Não pode abrir um mundo vinculado a um provedor. Use `storage_claim` para oferecer um formato negociado.

| ID | Desde | Escopo | Recurso | Exclusivo |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | worldgen | `dynamic_worlds` | sim |

| Operação | ID | Descrição | Entrada | Saída |
| --- | --- | --- | --- | --- |
| `load` | 0 | Carrega um chunk. | O ID da operação, seguido de X e Z do chunk como `i32` little-endian. | O NBT do chunk como o Anvil o salva, ou nada se ele não existir. |
| `save` | 1 | Salva um chunk. | O ID da operação, X e Z do chunk como `i32` little-endian e depois seu NBT. | Nada. |
| `flush` | 2 | Persiste tudo o que foi salvo até então, antes de informar que o salvamento do mundo terminou. | O ID da operação. | Nada. |

## mob_ai

IA de um tipo de criatura em duas fases, para que regiões cheias possam executar a primeira em paralelo (CAL-1561). Substituir um tipo de criatura executa `sense` e `act` no lugar dos objetivos ou do tick do Brain em cada tick; o jogo vanilla continua cuidando do movimento e dos veículos. Uma reivindicação `wrap` encapsula sua IA, e cada camada delega com `provider_call_next` ou `provider_call_vanilla`, conforme a seção de encapsulamento do guia de provedores. Criaturas com Brain usam `brain_sensor_edit` e `brain_behavior_edit` para editar os agendamentos nativos sem reivindicar o tipo. `*`, tipos que não são criaturas e criaturas sem um agendador compatível retornam `unsupported`. `[mob_ai]` em `plugins/overrides.toml` escolhe entre plugins que reivindicam o mesmo tipo. `goal` executa, sem reivindicação, os objetivos que os plugins adicionam ao tipo com `goal_add`.

| ID | Desde | Escopo | Recurso | Exclusivo |
| --- | --- | --- | --- | --- |
| 2 | 1.0 | region | `providers` | sim |

| Operação | ID | Descrição | Entrada | Saída |
| --- | --- | --- | --- | --- |
| `sense` | 0 | Lê o mundo sem alterá-lo antes que qualquer entidade se mova no tick, para cada criatura reivindicada da região na ordem do tick. Pode rodar em várias threads ao mesmo tempo. `block_get`, `blocks_read` e `world_top_y` leem os blocos antes que qualquer entidade se mova. Funções que alteram algo retornam `wrong_phase`. `random_u64` e `random_bytes` usam um fluxo separado de toda aleatoriedade do jogo vanilla, com semente derivada da semente do mundo, do plugin, da criatura, do tempo do jogo e da operação. | ID da operação, seguido do `EntitySnapshot` da criatura. | Até 4 KiB de estado. O host guarda e passa para `act` neste tick. |
| `act` | 1 | Dá ordens no início do turno da criatura, em ordem de entidade na thread do tick. `block_get`, `blocks_read` e `world_top_y` leem os blocos como estão naquele momento, incluindo mudanças de turnos anteriores. Só se aplicam ordens se a chamada der certo, e só a última de cada tipo: a última `mob_navigate` ou `mob_stop`, a última de cada `mob_look_at`, `entity_set_velocity`, `mob_set_target`, `mob_attack`, `entity_damage` e `entity_heal`, e para cada efeito a última `entity_add_effect` ou `entity_remove_effect`. Dano, cura e efeitos são aplicados no retorno da chamada, na ordem dessas últimas chamadas; o restante, onde rodariam os objetivos. Se o dano matar a criatura, o restante não é aplicado. Quando nenhum plugin reivindica o tipo ou outro assume, as criaturas soltam o alvo dado pelo plugin anterior. Os efeitos ficam, como em `/effect give`. Funções que alteram jogadores ou enviam payloads retornam `wrong_phase`. Se `sense` falhar, for pulado, retornar mais de 4 KiB, ou a criatura morrer depois, não há `act` nem ordens nesse tick. | ID da operação, `EntitySnapshot` atual da criatura e depois o estado retornado por `sense`. | Nada. Controle a criatura com `mob_navigate`, `mob_stop`, `mob_look_at` e `entity_set_velocity`; combata com `mob_set_target` e `mob_attack`; altere seu estado com `entity_damage`, `entity_heal`, `entity_add_effect` e `entity_remove_effect`. |
| `goal` | 2 | Executa, para uma criatura, um objetivo adicionado com `goal_add` quando o seletor de objetivos o solicita, na thread do tick e no meio de seu turno. O alvo é o identificador do objetivo. `can_use` e `can_continue` são somente leitura, como `sense`: funções que alteram algo retornam `wrong_phase`. `start`, `stop` e `tick` controlam a criatura com `mob_navigate`, `mob_stop`, `mob_look_at`, `entity_set_velocity`, `mob_set_target` e `mob_attack`, aplicando no retorno só a última ordem de cada tipo. `entity_damage`, `entity_heal`, `entity_add_effect` e `entity_remove_effect` retornam `wrong_phase`. `block_get`, `blocks_read` e `world_top_y` leem os blocos atuais; `entities_in_box` e os identificadores de outras criaturas as veem como estavam antes que qualquer entidade se movesse neste tick. Se a chamada falhar, esgotar o tempo ou retornar erro, responde não em `can_use` e `can_continue` e não faz nada nas outras fases. Se `stop` não rodar, descarta o caminho e o alvo de ataque na medida em que esse objetivo os controlava. Objetivos de um plugin desabilitado não são consultados e respondem não até serem removidos no próximo tick. Um tipo cuja IA é substituída por `mob_ai` não executa objetivos, nem os de plugins. Funções que alteram jogadores ou enviam payloads retornam `wrong_phase`. | ID da operação, `GoalPhase` como `u32` little-endian e depois o `EntitySnapshot` atual da criatura. | Em `can_use` e `can_continue`, um byte: 1 para sim, qualquer outro valor para não. Nada nas demais fases. |

## pathfinding

Buscas de caminhos e custos de nós para criaturas.

| ID | Desde | Escopo | Recurso | Exclusivo |
| --- | --- | --- | --- | --- |
| 3 | 1.0 | region | `providers` | não |

| Operação | ID | Descrição | Entrada | Saída |
| --- | --- | --- | --- | --- |
| `find_path` | 0 | Substitui uma busca com um ou mais objetivos. Delegar ao vanilla retorna um marcador, não um caminho que o plugin possa inspecionar ou modificar. Quando a cadeia retorna, o servidor executa uma única busca vanilla sem custos personalizados se houver um marcador, falha ou resposta inválida. Uma substituição válida dispensa a busca. | ID da operação, identificador da criatura como `u64` little-endian e um ou mais registros `BlockPos` consecutivos sem contador. | Registros `BlockPos` em ordem, uma resposta vazia se não houver caminho ou um único byte zero para delegar ao vanilla. |
| `node_cost` | 1 | Substitui a penalidade vanilla de um nó candidato na busca com um único objetivo de uma criatura reivindicada. Só atua se `find_path` não interceptar a busca. | ID da operação, identificador da criatura como `u64` little-endian e depois um `BlockPos`. | Custo finito como `f32` little-endian. Um valor negativo bloqueia o nó. |

## spawning

Geração natural e especial: o que surge, onde e quando.

| ID | Desde | Escopo | Recurso | Exclusivo |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | `providers` | não |

| Operação | ID | Descrição | Entrada | Saída |
| --- | --- | --- | --- | --- |
| `natural` | 0 | Escolhe o que surge naturalmente no chunk durante um tick. `regional` é 1 quando `count` e `limit` são os da própria região do chunk: a categoria tem um limite regional de `caps` e o nível tem várias regiões. Caso contrário é 0, e eles são os do nível. | ID da operação, seguido de um composto NBT com `world` (long), `chunk` (array int X/Z), `category` (string) e `caps` (inteiros `count`, `limit` e bytes `regional`, `local_eligible`). | Byte `0` para o comportamento original ou uma lista NBT de até 16 compostos com `type` (string), `pos` (lista double XYZ) e `nbt` (composto). Uma lista vazia suprime a tentativa. |
| `special` | 1 | Executa um gerador especial. | ID da operação, seguido de um composto NBT com `world` (long), `spawner` (string com namespace) e `origin` opcional (lista double XYZ). | Byte `0` para o comportamento original ou uma lista NBT de até 16 compostos com `type` (string), `pos` (lista double XYZ) e `nbt` (composto). Uma lista vazia suprime a tentativa. |
| `spawner_block` | 2 | Executa uma vez por ciclo do bloco gerador, não do carrinho. O servidor mantém os atrasos, os limites de proximidade e os efeitos. Pular equivale a tentativas malsucedidas. | ID da operação em little-endian, seguido de um composto NBT sem nome: `world` (long), `pos` (array int XYZ) e `spawn_data` (composto). | Byte `0` para vanilla, byte `1` para pular ou um composto SpawnData NBT sem nome de até 16384 bytes, apenas para este ciclo. |
| `trial_spawner` | 3 | Executa uma vez por tentativa do gerador de desafio. O servidor mantém os efeitos, os atrasos e o rastreamento de UUID. Pular equivale a uma tentativa malsucedida. | Igual a `spawner_block`, com `ominous` (byte). | Byte `0` para vanilla, byte `1` para pular ou um composto SpawnData NBT sem nome de até 16384 bytes, apenas para esta tentativa. |
| `caps` | 4 | Define os limites da categoria uma vez por tick do nível, antes de filtrar chunks. `regional` é 1 enquanto o nível tiver várias regiões. Só então o limite regional se aplica, aos mobs da categoria de cada região em separado. Jogadores muito distantes uns dos outros ficam em regiões diferentes, e também é uma região à parte uma área que continua ativa longe de todos os jogadores, como a que `/forceload` mantém carregada. Selecione esta operação com `provider_claim_ops`. | ID da operação em little-endian, seguido de um composto NBT sem nome: `world` (long), `category` (string com namespace), `count`, `global`, `region` e `local` (int) e `regional` (byte). | Byte `0` para vanilla ou um composto NBT sem nome com limites int opcionais `global`, `region` e `local` de 0 a 1024. Limites omitidos mantêm o valor vanilla. |
| `raid_wave` | 5 | Reivindique `minecraft:raid`. A chamada ocorre uma vez por onda, antes de sortear a composição. Delegar retorna o marcador do vanilla. Pular conta uma onda e mantém a espera normal. O servidor valida a lista inteira, incluindo os cavaleiros que adiciona, e conserva o estado da invasão e os capitães. | ID da operação little-endian e composto NBT sem nome: `world` (long), `raid`, `wave` (a partir de um), `difficulty` e `omen` (int), `bonus` (byte), `pos` (array int XYZ) e `limits` (array int na ordem vindicador, evocador, saqueador, bruxa e devastador, incluindo cavaleiros). | Byte `0` para vanilla, `1` para pular ou `2` seguido de registros de nove bytes: índice do tipo e deslocamentos X e Z f32 little-endian em [0, 1) no bloco. A altura não muda. |
| `spawner_minecart` | 6 | Reivindique `minecraft:spawner_minecart` separadamente. A chamada ocorre uma vez antes das tentativas de cada ciclo. Ao pular, o carrinho continua pronto para tentar. A substituição vale apenas para esse ciclo. | ID da operação em little-endian seguido de um composto NBT binário sem nome com `world` e `cart` (identificadores long), `pos` (array int com as coordenadas XYZ do bloco) e `spawn_data` (composto). | Byte `0` para vanilla, byte `1` para pular ou um composto SpawnData NBT sem nome de até 16384 bytes, apenas para este ciclo. |

## combat

Fórmulas de dano, armadura, encantamento, repulsão, varredura, escudo e invulnerabilidade. O alvo é o tipo do sujeito da operação, incluindo `minecraft:player`, ou `*` para todos os tipos. Uma reivindicação por tipo substitui a de `*` do mesmo plugin para aquele tipo. Cada operação executa a cadeia do sujeito: primeiro as camadas de encapsulamento do tipo e de `*`, por prioridade decrescente e, no empate, por ordem de carregamento. Depois vem a substituição, entre reivindicações do tipo que cobrem a operação ou, na falta delas, entre as de `*`. `[combat]` em `plugins/overrides.toml` escolhe entre plugins; a escolha fixada para um tipo se aplica às reivindicações de `*` se nenhum plugin reivindicar o tipo em si. Por fim, roda o jogo vanilla. Uma camada delega uma única vez com `provider_call_next` ou `provider_call_vanilla`, nunca ambos. `provider_claim_ops` limita a reivindicação a algumas operações. Elas rodam na thread do tick durante o golpe e são somente leitura: funções que alteram algo retornam `wrong_phase`, e `service_call` e `event_fire` retornam `denied`. As leituras veem as entidades do mundo do sujeito e os jogadores conectados no início do tick, antes de seus pacotes. Num golpe causado por uma tarefa entre ticks, como um comando RCON, veem o início da tarefa; se o golpe vier de mudanças de plugins entre ticks fora de uma tarefa, veem o momento em que são aplicadas. Não são valores em tempo real: um atacante ou entidade direta que se moveu antes no tick é lido na posição anterior; se não for criatura nem jogador, como um projétil, não é encontrado. Um atacante que renasceu, mudou de dimensão ou entrou desde então usa em `DamageSource` o identificador atual. `entity_snapshot` ainda não o conhece e retorna `stale_handle`. Após um recarregamento no tick, as entidades são lidas como estavam ao fim do recarregamento. Os blocos são lidos no instante do golpe, como nas operações de objetivos. O `EntitySnapshot` do sujeito e os campos de `DamageSource` também são dados do instante do golpe. `random_u64` e `random_bytes` usam um fluxo separado de toda aleatoriedade vanilla, com semente derivada da semente do mundo, do plugin, da operação, do sujeito, do tempo do jogo e de quantas chamadas a `combat` já ocorreram nesse tempo. As entradas aleatórias do jogo vanilla são sorteadas antes da chamada; se a cadeia delegar tudo sem alterar nada, cada golpe terá a resposta vanilla. Se a chamada falhar, esgotar o tempo, retornar erro ou responder fora do intervalo, usa a resposta vanilla para aquele golpe, assim como se o primeiro plugin da operação for desabilitado durante o tick. Se uma camada posterior falhar, quem delegou recebe um status em vez de resposta: `service_failed` se a camada posterior falhou, respondeu fora do intervalo ou passou do próprio tempo; `budget_exceeded` se a camada que delegou ficou sem tempo; `stale_handle` se o plugin da camada posterior foi desabilitado durante o tick; ou o erro retornado por ela. Uma criatura cujo tipo é coberto por uma reivindicação de `damage`, `invulnerability` ou `knockback` roda na thread do tick, nunca numa thread de trabalho. Uma reivindicação de `*` para essas operações mantém todas as criaturas ali, exceto as de tipos que o mesmo plugin reivindica à parte sem cobrir nenhuma delas. Isso pode ordenar os efeitos delas de modo diferente em relação às criaturas de outras regiões, como os IDs e sementes de itens derrubados. Os pacotes podem diferir de uma execução sem plugin, mas são iguais com uma ou várias threads de trabalho e numa reprodução.

| ID | Desde | Escopo | Recurso | Exclusivo |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | `providers` | não |

| Operação | ID | Descrição | Entrada | Saída |
| --- | --- | --- | --- | --- |
| `damage` | 0 | Calcula o dano após a armadura, a Resistência, os encantamentos e a resistência de bruxa, depois do desgaste da armadura. A absorção, a vida, o registro de combate e as estatísticas usam o resultado como no jogo vanilla. | O ID da operação como `u32` little-endian, o `EntitySnapshot` da vítima, o `DamageSource` e depois um `DamageIn`. | O dano restante para absorção e vida, como `f32` little-endian não negativo. O jogo vanilla reduz na ordem de `DamageIn`: armadura, Resistência, Proteção e resistência de bruxa. |
| `attack_strength` | 1 | Substitui o dano base preparado do atacante antes que o alvo receba o golpe corpo a corpo. A contribuição separada dos encantamentos não muda. Em jogadores, também substitui as decisões de varredura e acerto crítico, e a varredura usa o dano base substituído. Em criaturas, esses dois campos chegam zerados e são ignorados na resposta. | ID da operação como `u32` little-endian, seguido de um composto NBT sem nome com `attacker` (handle Long), `weapon` (composto do item, vazio se a mão estiver vazia) e `vanilla` (composto com a resposta original). Ataques de jogador também incluem `sprint_knockback` (Byte, 0 ou 1), apenas na entrada. | Composto NBT sem nome de até 128 bytes: `damage` (Float finito e não negativo), `sweep` e `critical` (Byte 0 ou 1). |
| `invulnerability` | 2 | Decide como o golpe é tratado durante a recarga de dano da vítima, antes de `damage`. Tanto `excess` como `full` definem `last_hurt` com o dano do golpe. A proteção de surgimento e outras formas de invulnerabilidade fora dessa recarga continuam como no jogo vanilla e são verificadas primeiro. | ID da operação como `u32` little-endian, `EntitySnapshot` da vítima, `DamageSource` e depois `CooldownIn`. | Um `CooldownOut`. No jogo vanilla, se o tipo de dano não ignora a recarga e restam mais de 10 ticks, retorna `ignore` se o dano não superar `last_hurt` ou `excess` se superar; nos demais casos, `full` com 20 ticks. Ficam fora do intervalo um resultado desconhecido, `full` com recarga fora de 0 a 1200 ticks ou `excess` se o dano não superar `last_hurt`. |
| `knockback` | 3 | Calcula o empurrão de um golpe ou explosão sobre uma vítima viva onde o jogo vanilla a empurraria, mesmo que a resistência o reduza a zero. Se a explosão empurrar um jogador ou uma criatura controlada por ele, envia a mudança de velocidade produzida pela resposta para o cliente movê-los. Se um golpe empurrar o jogador, a resposta é enviada quando o dano informa seu movimento, como no jogo vanilla. A desaceleração do atacante após atacar e os suportes de armadura continuam a cargo do jogo vanilla. Um golpe não empurra um dragão do End pousado e, em um cubo de enxofre segurando um bloco, segue a direção em que se mirou; uma explosão empurra os dois e consulta o provedor, assim como uma flecha faz para o cubo. Nada empurra um rangente que não pode se mover. Explosões não empurram jogadores montados, espectadores ou voando no criativo. Empurrões que não são repulsão, como o golpe de maça que empurra quem está por perto, continuam a cargo do jogo vanilla. | ID da operação como `u32` little-endian, `EntitySnapshot` da vítima (velocidade e indicador de contato com o chão anteriores ao empurrão), `DamageSource` e depois `KnockbackIn`. | A nova velocidade da vítima como `Vec3`, com componentes finitos de valor absoluto de no máximo 10. No jogo vanilla, `p` é `strength` vezes (1 menos `resistance`). Para `hurt`, `attack`, `sweep` e `shield`, se `p` não passar de 0, a velocidade não muda; caso contrário, na horizontal vale metade da velocidade anterior menos a direção normalizada vezes `p`; no chão, a velocidade vertical é metade da anterior mais `p`, limitada a 0.4. Para `projectile`, com `p` no mínimo 0 e direção horizontal não nula, adiciona-se à velocidade a direção normalizada vezes `p` e 0.1 para cima. Para `explosion`, adiciona-se à velocidade a direção vezes `p`, se o resultado for finito. |
| `shield` | 4 | Executada para o jogador que bloqueia antes do desgaste. A ordem dos demais efeitos não muda. | ID da operação como `u32` little-endian e composto NBT sem nome com `victim`, `damage`, `angle` (radianos), `reductions`, `blocked` e `disable_seconds`. | Dois `f32` little-endian finitos: dano bloqueado entre zero e o dano recebido, e segundos de desativação de 0 a 60 ou o valor original inalterado. |
| `sweep` | 5 | Executa para cada alvo secundário elegível na ordem vanilla, na cadeia do atacante. Não adiciona nem reordena alvos. Suportes de armadura usam apenas a decisão de acertar. | Little-endian: ID da operação (`u32`), identificadores do atacante e do alvo (dois `u64`) e dano de varredura antes dos encantamentos e do escalonamento (`f32`). | Little-endian: `u32` (0 ignora o alvo, 1 acerta) e dano base finito e não negativo (`f32`). O vanilla mantém o alvo e o dano de entrada. |

## physics

Deslocamento de criaturas reivindicadas e controladas pelo servidor. Gravidade, arrasto, empuxo de fluidos e voo de projéteis não têm pontos de extensão separados aqui.

| ID | Desde | Escopo | Recurso | Exclusivo |
| --- | --- | --- | --- | --- |
| 6 | 1.0 | region | `providers` | não |

| Operação | ID | Descrição | Entrada | Saída |
| --- | --- | --- | --- | --- |
| `move` | 0 | Executa antes da colisão durante o deslocamento próprio de uma criatura reivindicada. O vanilla retorna o movimento pretendido e o host mantém as colisões e os efeitos da queda. | ID da operação, seguido do `EntitySnapshot` da entidade e do movimento desejado como `Vec3`. | O deslocamento a tentar como um `Vec3` finito de até 10 blocos por eixo, salvo se não for alterado. |

## block_rules

Comportamento de blocos do jogo vanilla e personalizados. O alvo é o ID de um único bloco, nunca `*`. É possível reivindicar um bloco personalizado antes de seu plugin registrá-lo. Se o alvo não for um bloco ao fim dos registros de todos os plugins, a reivindicação não tem efeito. Cada operação executa a cadeia onde rodaria o código vanilla: primeiro as camadas de encapsulamento por prioridade decrescente e, no empate, por ordem de carregamento; depois a substituição escolhida entre plugins por `[block_rules]` em `plugins/overrides.toml`; por último, o jogo vanilla. Valem as reivindicações dos plugins habilitados no início do tick ou, entre ticks, no início da tarefa. Este servidor executa as três operações. A resposta vanilla não executa nada dentro da chamada. O código do bloco roda após o retorno da cadeia, portanto delegar todas as operações não muda nada. Falha, tempo esgotado, erro ou resposta fora do intervalo usa a resposta vanilla.

| ID | Desde | Escopo | Recurso | Exclusivo |
| --- | --- | --- | --- | --- |
| 7 | 1.0 | region | `providers` | não |

| Operação | ID | Descrição | Entrada | Saída |
| --- | --- | --- | --- | --- |
| `neighbor_changed` | 0 | Um vizinho do bloco mudou: o `neighborChanged` do jogo vanilla, para cada atualização de vizinho. `set` define o bloco como `setBlock` com os sinalizadores 3. O modelo do bloco personalizado e depois seu callback `neighbor` só rodam com `vanilla`; com `keep` ou `set` nenhum dos dois roda. | O ID da operação como `u32` little-endian, seguido de um `BlockNeighborCall`. | Um `BlockRuleAnswer`. A resposta do jogo vanilla é `vanilla`. Uma ação desconhecida ou um `set` de um estado inexistente no servidor está fora do intervalo. |
| `random_tick` | 1 | Um estado que já recebe ticks aleatórios recebeu um. A reivindicação não faz um estado receber ticks. `set` coloca o bloco com os indicadores 3. Em blocos personalizados, o modelo e o callback `random_tick` só rodam com `vanilla`. O fluido ainda recebe seu tick aleatório separado, com base no estado selecionado para o tick. | O ID da operação como `u32` little-endian, seguido de um `BlockTickCall`. | Um `BlockRuleAnswer`. A resposta vanilla é `vanilla`. Uma ação desconhecida ou um `set` para um estado que o servidor não tem fica fora do intervalo. |
| `redstone_power` | 2 | O sinal fraco ou direto que um bloco emite por uma face. A reivindicação não altera se o bloco é uma fonte de sinal ou se conduz redstone e nunca é executada durante a geração do mundo. | O ID da operação como `u32` em ordem little-endian, seguido de um `BlockPowerCall`. | Um `i32` em ordem little-endian de 0 a 15. A resposta do vanilla lê o sinal do próprio bloco sem entrar na cadeia novamente. |

## loot

Sorteios da tabela de saque que a reivindicação nomeia.

| ID | Desde | Escopo | Recurso | Exclusivo |
| --- | --- | --- | --- | --- |
| 8 | 1.0 | region | `providers` | não |

| Operação | ID | Descrição | Entrada | Saída |
| --- | --- | --- | --- | --- |
| `roll` | 0 | Chamada depois que a vanilla sorteia a tabela. Em caso de falha, usa as pilhas da vanilla. | O ID da operação seguido de um composto NBT sem campo de nome: `table` (texto), `seed` e `world` (longs), `luck` (float) e, quando o sorteio os tem, `origin`, `tool`, `state`, `damage_type` e as entidades do contexto do saque com seus nomes da vanilla. | Uma lista NBT sem campo de nome de pilhas de itens salvas. Uma lista vazia não solta nada. |

## recipes

Correspondência e resultados de receitas. Reivindique `minecraft:crafting`, `minecraft:smithing`, `minecraft:smelting`, `minecraft:blasting`, `minecraft:smoking` ou `minecraft:campfire_cooking`.

| ID | Desde | Escopo | Recurso | Exclusivo |
| --- | --- | --- | --- | --- |
| 9 | 1.0 | region | `providers` | não |

| Operação | ID | Descrição | Entrada | Saída |
| --- | --- | --- | --- | --- |
| `match` | 0 | Chamada depois que a vanilla procura a receita. A resposta é guardada para o seu mundo até que as receitas ou as reivindicações mudem, mas uma fornalha ou uma fogueira pergunta de novo após 20 ticks. Em caso de falha, o host usa a correspondência da vanilla, e uma receita com `calcite:by_claim` não corresponde. | O ID da operação em little-endian, seguido de um composto NBT binário sem nome: `type` (string), `world`, o ID do mundo em que acontece (string), e `inputs`, uma lista com uma pilha de itens salva para cada espaço, sempre com quantidade 1, ou um composto vazio para um espaço vazio. A fabricação tem a grade sem as bordas vazias, e `width` e `height` (inteiros) e `crafter` (byte, 1 se um fabricador pergunta). A ferraria tem o molde, a base e a adição. O cozimento tem um item. | Nada se não houver correspondência, ou um composto NBT binário sem nome: `recipe`, o ID de uma receita deste tipo (string), um `result` opcional, a pilha de itens que ela faz, e para a fabricação um `remaining` opcional, uma lista do que sobra em cada espaço, com um composto vazio para nada. Sem `result`, é o que a própria receita faz com esses itens, e sem `remaining` cada item deixa o mesmo que na vanilla. |

## trades

Ofertas de aldeões e comerciantes ambulantes.

| ID | Desde | Escopo | Recurso | Exclusivo |
| --- | --- | --- | --- | --- |
| 10 | 1.0 | region | `providers` | não |

| Operação | ID | Descrição | Entrada | Saída |
| --- | --- | --- | --- | --- |
| `offers` | 0 | Gera um lote quando o comerciante precisa de novas ofertas. Em caso de falha, usa as ofertas vanilla. | O ID da operação seguido de um composto NBT sem campo de nome: `trader` e `profession` são textos e `level` é um inteiro. | Uma lista NBT sem campo de nome de ofertas salvas. Uma lista vazia omite o lote. O byte opcional `calcite:keep_special_price` com valor 1 mantém `specialPrice` quando o aldeão calcula o preço para um cliente. A demanda ainda conta. |

## auth

Um único plugin com `providers` e `auth` pode reivindicar este provedor no modo de substituição. Um alvo vazio ou `*` cobre apenas logins diretos offline. Para identidades locais, reivindique `local:identity`. O servidor deve operar no modo online sem encaminhamento do Velocity, confiar no plugin e indicar o ID dele em `local-identity-provider`. Os logins comuns do Java no modo online ainda usam a autenticação da Mojang. As verificações normais de admissão se aplicam.

| ID | Desde | Escopo | Recurso | Exclusivo |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | net | `providers` | sim |

| Operação | ID | Descrição | Entrada | Saída |
| --- | --- | --- | --- | --- |
| `login` | 0 | Login direto offline ou solicitação de identidade local. A segunda opção exige um nome que comece com um ponto e uma conexão de `127.0.0.1` ou sua forma IPv4 mapeada em IPv6. | ID da operação `u32` little-endian, seguido de um composto NBT sem nome: `connection` e `token` (long), `name` e `address` (strings). Uma solicitação local acrescenta `bridge` (byte 1), `bridge_id` (UUID da saudação como string) e `peer_port` (porta TCP de origem, int). | Decida com `auth_complete` nesta chamada ou retorne 1 e conclua depois em um callback global usando o token. Retornar sem fazer nenhuma das duas coisas recusa o login. Para uma identidade local, confira o nome, o ID da solicitação e a porta uma única vez com uma sessão ativa. Retorne o mesmo nome e um UUID estável com os 64 bits superiores zerados e um ID de conta diferente de zero nos 64 bits inferiores. |

## permissions

Responde às verificações de permissão, em cache por região durante o tick.

| ID | Desde | Escopo | Recurso | Exclusivo |
| --- | --- | --- | --- | --- |
| 12 | 1.0 | region | `providers` | sim |

| Operação | ID | Descrição | Entrada | Saída |
| --- | --- | --- | --- | --- |
| `check` | 0 | Responde a uma verificação de permissão. | ID da operação, identificador do jogador como `u64` little-endian e nó em UTF-8. | Um byte: 1 concede, 0 nega e 2 não decide, aplicando o valor padrão do nó. |

## view

O que cada jogador recebe: blocos e entidades podem ser reescritos por jogador para criar mundos virtuais e disfarces individuais.

| ID | Desde | Escopo | Recurso | Exclusivo |
| --- | --- | --- | --- | --- |
| 13 | 1.0 | region | `providers` | não |

| Operação | ID | Descrição | Entrada | Saída |
| --- | --- | --- | --- | --- |
| `chunk` | 0 | Reescreve um chunk antes de enviá-lo ao jogador. | ID da operação, identificador do jogador como `u64` little-endian e X e Z do chunk como `i32` little-endian. | Nada, ou o Y da seção mais baixa em `i32` little-endian, seguido dos registros `ChunkSection` que substituem os reais. |
| `entity` | 1 | Decide como o jogador vê uma entidade. | ID da operação, seguido dos identificadores do jogador e da entidade, ambos como `u64` little-endian. | Um byte: 0 mostra e 1 oculta. Pode vir seguido de um identificador opcional do tipo de entidade a exibir no lugar do original. |

## fluid_rules

Propagação agendada de água e lava. Reivindique `minecraft:water` ou `minecraft:lava`. Os wrappers seguem a prioridade e a ordem de carregamento, antes da substituição e do vanilla. Chamadas somente leitura; falhas usam vanilla.

| ID | Desde | Escopo | Recurso | Exclusivo |
| --- | --- | --- | --- | --- |
| 14 | 1.0 | region | `providers` | não |

| Operação | ID | Descrição | Entrada | Saída |
| --- | --- | --- | --- | --- |
| `scheduled_tick` | 0 | Após verificar o fluido atual, antes de alterações ou sorteios. | ID da operação `u32` little-endian, seguido de `FluidTickCall`. | Um `FluidTickAnswer`. O vanilla devolve a ação 0 sem executar o tick. |
| `spread` | 1 | Antes de colocar o fluido. Ignorar o destino não repete a busca de declive. | ID da operação `u32` little-endian, seguido de `FluidSpreadCall`. | `u32` little-endian: 0 coloca como no vanilla, 1 ignora o destino. |

## feature

Um tipo de característica do plugin. O alvo da reivindicação é o ID do tipo, como `create:layered_ore`, nunca um dos do vanilla. Os arquivos `worldgen/feature` dos pacotes de dados podem então ter esse `type`, e `/place feature`, características posicionadas e biomas as colocam. Executa na thread que coloca a característica, várias ao mesmo tempo, e nunca na instância live do plugin.

| ID | Desde | Escopo | Recurso | Exclusivo |
| --- | --- | --- | --- | --- |
| 15 | 1.22 | worldgen | `feature_types` | sim |

| Operação | ID | Descrição | Entrada | Saída |
| --- | --- | --- | --- | --- |
| `place` | 0 | Coloca uma característica, `Feature.place`. Lê e escreve o mundo com `worldgen_height`, `worldgen_blocks_read` e `worldgen_blocks_write`, e sorteia com `worldgen_random_next`. Uma chamada que falha não coloca mais nada, e o que ela já tinha posto fica. | O ID da operação, depois o X, Y e Z da origem, o Y mais baixo do mundo e sua altura, todos números little-endian de 4 bytes, e depois o JSON da característica em UTF-8 como seu pacote o tem. | Um byte, 1 se colocou algo. Nada ou 0 se não. |
